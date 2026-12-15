// An online room: who's in it, and how the host's game reaches everyone else.
// The host's device runs the real game (js/game.js). Each guest has a RemoteGame, a copy that only knows what that
// player may see; the host asks it for moves the same way it asks a bot.

import { botController } from './bots.js';
import { CAST, OPPONENTS, BRO } from './cast.js';
import { toCounts } from './hand.js';
import { hostRoom, joinRoom, randomCode, randomId } from './net.js';

/** Seconds to act before the game moves on without you. */
export const LIMIT = { turn: 60, claim: 25 };
const RESULT_LIMIT = 60; // and to tap away a hand's result
const AWAY = 10; // a bot steps in after this long without a connection

let room = null;
export const currentRoom = () => room;
const watchers = new Set();
/** Run fn whenever the room changes. Returns a function that stops it. */
export function watchRoom(fn) { watchers.add(fn); return () => watchers.delete(fn); }
const changed = () => watchers.forEach((fn) => fn(room));

export const cleanName = (s) => String(s || '').replace(/[^\p{L}\p{N} .-]/gu, '').trim().slice(0, 12);
const safeChar = (c) => (OPPONENTS.includes(c) ? c : 'lily');
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// A strip at the top of the page for connection news, whichever page you're on.
let barTimer = null;
function bar(text, ms = 0) {
  let el = document.getElementById('netbar');
  if (!el) { el = document.createElement('div'); el.id = 'netbar'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  clearTimeout(barTimer);
  el.textContent = text || ''; el.hidden = !text;
  if (text && ms) barTimer = setTimeout(() => { el.hidden = true; }, ms);
}

// Keep the screen on during an online game: a sleeping phone drops its connection.
let lock = null;
async function stayAwake() {
  if (room?.phase !== 'playing') { lock?.release().catch(() => {}); lock = null; return; }
  if (document.hidden || (lock && !lock.released)) return;
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed, for example on low battery */ }
}
document.addEventListener('visibilitychange', stayAwake);

// ------------------------------------------------------------ host

export async function openRoom({ name, char, opts }) {
  leaveRoom();
  const r = room = {
    role: 'host', code: randomCode(), phase: 'opening', opts, round: 0, seats: null, game: null, startCfg: null, relay: 'up',
    me: { id: randomId(), name: cleanName(name) || 'Host', char: safeChar(char), host: true },
    guests: [], // { id, name, char, peer, offSince, left, ready, ask }
    players() { return [this.me, ...this.guests.filter((g) => !g.left)]; },
    setOpts(o) { Object.assign(this.opts, o); this.tellLobby(); },
    tellLobby() {
      for (const g of this.guests) g.peer?.send({ t: 'lobby', phase: this.phase, opts: this.opts, players: this.players().map((p) => ({ name: p.name, char: p.char, host: !!p.host, off: !p.host && !p.peer, you: p === g })) });
      changed();
    },
    leave() { this.guests.forEach((g) => { g.peer?.send({ t: 'bye' }); g.peer?.close(); }); this.net?.close(); },
  };
  changed();
  const net = await hostRoom(r.code, {
    id: r.me.id,
    check(id) {
      if (room !== r) return 'The room has closed.';
      if (r.guests.some((g) => g.id === id && !g.left)) return null; // coming back
      if (r.phase === 'playing') return 'That game has already started. Ask the host to let you in after this one.';
      return r.players().length >= 4 ? 'That room is full.' : null;
    },
    onPeer: (id, peer) => admit(r, id, peer),
    onState(s) { r.relay = s; changed(); },
  });
  if (room !== r) { net.close(); return; }
  r.net = net; r.phase = 'lobby';
  changed();
}

function admit(r, id, peer) {
  if (room !== r) { peer.close(); return; }
  let g = r.guests.find((x) => x.id === id && !x.left);
  if (!g && (r.phase === 'playing' || r.players().length >= 4)) { peer.send({ t: 'bye' }); peer.close(); return; }
  if (!g) { g = { id, name: 'Friend', char: 'lily', peer: null, left: false, ready: true, ask: null }; r.guests.push(g); }
  const back = r.phase === 'playing';
  if (g.peer) { g.peer.onclose = () => {}; g.peer.close(); }
  g.peer = peer; g.offSince = 0;
  peer.onclose = () => {
    if (g.peer !== peer) return;
    g.peer = null; g.offSince = Date.now();
    if (r.phase === 'playing') r.news(g, `${g.name} lost connection`);
    // Someone who drops out of the lobby gives up the seat if they don't come back.
    else setTimeout(() => { if (!g.peer && r.phase !== 'playing') { g.left = true; r.tellLobby(); } }, 45000);
    r.tellLobby();
  };
  peer.onmsg = (m) => {
    if (m.t === 'hi' && r.phase !== 'playing') {
      const taken = (n, c) => r.players().some((p) => p !== g && (n ? p.name === n : p.char === c));
      g.name = cleanName(m.name) || 'Friend';
      if (taken(g.name)) g.name = `${g.name.slice(0, 10)} ${r.guests.indexOf(g) + 2}`;
      g.char = safeChar(m.char);
      if (taken(null, g.char)) g.char = OPPONENTS.find((c) => !taken(null, c));
      r.tellLobby();
    }
    if (m.t === 'act' && g.ask && m.id === g.ask.msg.id) g.ask.answer(m.act);
    if (m.t === 'ready') { g.ready = true; r.checkReady?.(); }
    if (m.t === 'bye') {
      g.left = true; g.peer = null; peer.close();
      if (r.phase === 'playing') r.news(g, `${g.name} left, so a bot is playing for them`);
      r.checkReady?.();
      r.tellLobby();
    }
  };
  if (back) {
    g.ready = true;
    peer.send(startMsg(r, g, true));
    if (r.game?.p) peer.send({ t: 'ev', type: 'sync', d: {}, s: viewFor(r.game, r.seats.indexOf(g)) });
    if (g.ask) peer.send(g.ask.msg);
    r.news(g, `${g.name} is back`);
  }
  r.tellLobby();
}

const rot = (seat, me) => (seat == null || seat < 0 ? seat : (seat - me + 4) % 4);
const turnTo = (arr, me) => [0, 1, 2, 3].map((i) => arr[(me + i) % 4]);

function startMsg(r, g, resume = false) {
  const me = r.seats.indexOf(g);
  return { t: 'start', round: r.round, resume, opts: r.opts, host: r.me.name, cast: turnTo(r.seats, me).map((p) => p.char), names: turnTo(r.seats, me).map((p) => p.name) };
}

/** Start a game with everyone in the room, filling empty chairs with bots. again: same seats if nobody came or went. */
export function startRound(again = null) {
  const r = room;
  if (!r || r.role !== 'host' || r.phase === 'playing') return;
  r.guests = r.guests.filter((g) => !g.left);
  const friends = r.guests;
  const humans = (r.seats || []).filter((p) => !p.bot);
  const same = again && humans.length === friends.length + 1 && friends.every((g) => humans.includes(g));
  let dealer = again?.dealer ?? 0;
  if (!same) {
    const used = new Set(r.players().map((p) => p.char));
    const spare = shuffle(OPPONENTS.filter((c) => c !== BRO && !used.has(c)));
    const bots = spare.slice(0, 3 - friends.length).map((char) => ({ bot: true, char, name: CAST[char].name }));
    r.seats = [r.me, ...shuffle([...friends, ...bots])];
    dealer = Math.floor(Math.random() * 4);
  }
  r.round++; r.phase = 'playing'; r.game = null;
  friends.forEach((g) => { g.ready = true; g.ask = null; g.peer?.send(startMsg(r, g)); });
  r.startCfg = { online: 'host', round: r.round, me: r.me.char, cast: r.seats.slice(1).map((p) => p.char), names: r.seats.map((p) => p.name), dealer, level: r.opts.level, length: r.opts.length, minFan: r.opts.minFan };
  r.news = (g, text) => { r.onNews?.(r.seats.indexOf(g), text); r.guests.forEach((x) => x !== g && x.peer?.send({ t: 'news', seat: rot(r.seats.indexOf(g), r.seats.indexOf(x)), text })); };
  r.tellLobby();
  stayAwake();
  location.hash = `#play?online=${r.round}`;
}

/** Controllers for seats 1-3 of the host's game. */
export function seatControllers(speed) {
  const r = room;
  return r.seats.slice(1).map((p) => {
    const bot = botController(r.opts.level, speed);
    return p.bot ? bot : guestController(r, p, bot);
  });
}

let askId = 0;
function guestController(r, g, bot) {
  const me = () => r.seats.indexOf(g);
  // Ask the player. A bot answers instead if they've gone; if they're just slow, the game plays it safe.
  const ask = (kind, data, sane, late, fallback) => new Promise((resolve) => {
    const began = Date.now(), limit = LIMIT[kind];
    const finish = (act) => { clearInterval(timer); if (g.ask?.msg === msg) g.ask = null; resolve(act); };
    const msg = { t: 'ask', id: ++askId, kind, limit, ...data };
    g.ask = { msg, answer: (a) => finish(sane(a || {})) };
    g.peer?.send(msg);
    const timer = setInterval(() => {
      if (room !== r) return finish(late);
      if (g.left || (!g.peer && Date.now() - g.offSince > AWAY * 1000)) { clearInterval(timer); g.ask = null; fallback().then(resolve); } else if (Date.now() - began > (limit + 2) * 1000) { g.peer?.send({ t: 'cancel' }); finish(late); }
    }, 500);
  });
  const tiles = (a) => (Array.isArray(a) ? a.slice(0, 2).map(Number) : []);
  return {
    decideTurn(game, seat, opts) {
      const sane = (a) => ({ type: ['win', 'kong'].includes(a.type) ? a.type : 'discard', tile: Number(a.tile) });
      const win = opts.win && opts.win.allowed;
      return ask('turn', { opts }, sane, win ? { type: 'win' } : { type: 'discard', tile: -1 }, () => bot.decideTurn(game, seat, opts));
    },
    decideClaim(game, seat, tile, o, from) {
      const sane = (a) => (a.type === 'chow' ? { type: 'chow', tiles: tiles(a.tiles) } : { type: ['win', 'pung', 'kong'].includes(a.type) ? a.type : 'pass' });
      return ask('claim', { tile, o, from: rot(from, me()) }, sane, { type: o.win ? 'win' : 'pass' }, () => bot.decideClaim(game, seat, tile, o, from));
    },
  };
}

/** Send every event of the host's game to the guests, each seen from their own chair. */
export function shareGame(game) {
  const r = room;
  r.game = game;
  game.on((type, d) => {
    if (room !== r) return;
    if (type === 'handEnd') r.guests.forEach((g) => { g.ready = !g.peer; });
    r.guests.forEach((g) => { if (g.peer) { const me = r.seats.indexOf(g); g.peer.send({ t: 'ev', type, d: eventFor(type, d, me), s: viewFor(game, me) }); } });
    if (type === 'matchEnd') { r.phase = 'over'; r.guests = r.guests.filter((g) => !g.left); r.tellLobby(); stayAwake(); }
  });
}

/** Resolves once every connected guest has tapped past the hand's result (or had long enough). */
export function guestsReady() {
  const r = room;
  return new Promise((resolve) => {
    const t = setTimeout(done, RESULT_LIMIT * 1000);
    function done() { clearTimeout(t); r.checkReady = null; resolve(); }
    r.checkReady = () => { if (r.guests.every((g) => g.ready || !g.peer || g.left)) done(); };
    r.checkReady();
    const poll = setInterval(() => { if (!r.checkReady) clearInterval(poll); else r.checkReady(); }, 1000);
  });
}
export const RESULT_MS = RESULT_LIMIT * 1000;

/** The table as the player in chair `me` sees it: their own hand, and only a count of everyone else's. */
export function viewFor(game, me) {
  if (!game.p) return null;
  const meld = (m) => ({ type: m.type, tiles: m.tiles, concealed: m.concealed, claimed: m.claimed, from: rot(m.from, me) });
  return {
    p: turnTo(game.p, me).map((p, i) => ({ hand: i === 0 ? p.hand : p.hand.length, melds: p.melds.map(meld), flowers: p.flowers, discards: p.discards })),
    dealer: rot(game.dealer, me), turn: rot(game.turn, me), roundWind: game.roundWind, handNo: game.handNo, wallLeft: game.wallLeft,
    scores: turnTo(game.scores, me),
    lastDiscard: game.lastDiscard && { seat: rot(game.lastDiscard.seat, me), tile: game.lastDiscard.tile },
    drawn: game.drawn && { seat: rot(game.drawn.seat, me), tile: game.drawn.seat === me ? game.drawn.tile : -1, replacement: game.drawn.replacement },
  };
}

function eventFor(type, d, me) {
  if (type === 'turn') return { seat: rot(d.seat, me) };
  if (type === 'draw') return { seat: rot(d.seat, me), tile: d.seat === me ? d.tile : -1 };
  if (type === 'handEnd') {
    const { next, ...res } = d;
    return { ...res, winner: rot(d.winner, me), from: rot(d.from, me), delta: turnTo(d.delta, me), scores: turnTo(d.scores, me) };
  }
  if (type === 'matchEnd') return { scores: turnTo(d.scores, me) };
  if (type === 'handStart') return { dealer: rot(d.dealer, me), roundWind: d.roundWind };
  const out = { ...d };
  if ('seat' in d) out.seat = rot(d.seat, me);
  if ('from' in d) out.from = rot(d.from, me);
  delete out.meld;
  return out;
}

// ------------------------------------------------------------ guest

const SEAT_KEY = 'chillMahjong.seat'; // lets a reloaded page take its chair back
export function savedSeat() { try { return JSON.parse(sessionStorage.getItem(SEAT_KEY)); } catch { return null; } }
const saveSeat = (s) => { try { if (s) sessionStorage.setItem(SEAT_KEY, JSON.stringify(s)); else sessionStorage.removeItem(SEAT_KEY); } catch { /* private mode */ } };

export function enterRoom({ code, name, char, id = randomId() }) {
  leaveRoom();
  const r = room = {
    role: 'guest', code, phase: 'joining', state: 'looking', id, list: [], opts: null, game: null, startCfg: null, error: '',
    name: cleanName(name) || 'Friend', char: safeChar(char),
    players() { return this.list; },
    leave() { this.gone = true; this.peer?.send({ t: 'bye' }); this.peer?.close(); this.net?.cancel(); saveSeat(null); },
  };
  connect(r, false);
  changed();
}

function connect(r, again) {
  r.net = joinRoom(r.code, {
    id: r.id, patience: again ? 20 : 10,
    onState(s) { r.state = s; changed(); },
    onFail(why) {
      if (room !== r) return;
      r.error = why === 'nobody' ? (again ? 'Couldn\'t reach the host again. The game has ended.' : `No room found with the code ${r.code}. Check the code, and ask the host to keep the game open on their screen.`)
        : why === 'blocked' ? 'Found the room, but the two networks wouldn\'t connect. Try again with both devices on the same Wi-Fi, or with one on mobile data.' : why;
      end(r);
    },
    onPeer(peer) {
      if (room !== r) { peer.close(); return; }
      r.peer = peer; r.error = '';
      saveSeat({ code: r.code, id: r.id, name: r.name, char: r.char });
      bar('');
      peer.onmsg = (m) => heard(r, m);
      peer.onclose = () => { if (room !== r || r.gone) return; r.peer = null; bar('Lost the connection. Getting you back to the table…'); connect(r, true); };
      peer.send({ t: 'hi', name: r.name, char: r.char });
    },
  });
}

function end(r) {
  r.phase = 'ended'; r.gone = true; r.peer?.close();
  saveSeat(null); bar(''); stayAwake();
  if (r.game) r.game.hostGone(r.error);
  changed();
}

function heard(r, m) {
  if (m.t === 'lobby') {
    r.list = m.players.map((p) => ({ ...p, char: safeChar(p.char) })); r.opts = m.opts;
    if (r.phase !== 'playing' || m.phase !== 'playing') r.phase = m.phase;
    stayAwake(); changed();
  } else if (m.t === 'start') {
    if (m.resume && r.game && !r.game.aborted && r.round === m.round) return; // still at the table: a sync follows
    r.round = m.round; r.phase = 'playing';
    const cast = m.cast.map(safeChar);
    r.game = new RemoteGame(r, m);
    r.startCfg = { online: 'guest', round: m.round, resumed: m.resume, host: m.host, me: cast[0], cast: cast.slice(1), names: m.names, level: m.opts.level, length: m.opts.length, minFan: m.opts.minFan, remote: r.game };
    stayAwake(); changed();
    const hash = `#play?online=${m.round}`;
    if (location.hash === hash) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = hash;
  } else if (m.t === 'bye') { r.error = 'The host closed the room.'; end(r); } else if (m.t === 'news') r.onNews?.(m.seat, m.text);
  else r.game?.receive(m);
}

/** The guest's stand-in for Game: same shape, but the host decides everything that happens. */
class RemoteGame {
  constructor(r, m) {
    this.r = r; this.names = m.names; this.opts = { minFan: m.opts.minFan, length: m.opts.length };
    this.listeners = []; this.scores = [0, 0, 0, 0]; this.dealer = 0; this.roundWind = 0; this.handNo = 0;
    this.aborted = false; this.queue = Promise.resolve(); this.early = []; this.hooks = null;
    this.ended = new Promise((res) => { this.finish = res; });
  }
  on(fn) { this.listeners.push(fn); }
  emit(type, data = {}) { for (const fn of this.listeners) fn(type, data, this); }
  abort() { this.aborted = true; this.finish(); }
  seatWind(seat) { return (seat - this.dealer + 4) % 4; }
  seenCounts(seat) {
    const c = toCounts(this.p[seat].hand);
    for (const pl of this.p) {
      for (const d of pl.discards) if (!d.claimed) c[d.tile]++;
      for (const m of pl.melds) for (const t of m.tiles) c[t]++;
    }
    return c;
  }
  /** hooks: { handStart, handEnd, closeResult, ask, cancel, hostGone } from the table screen. */
  bind(hooks) { this.hooks = hooks; }
  playMatch() { this.early.splice(0).forEach((m) => this.receive(m)); return this.ended; }
  hostGone(why) { if (!this.aborted) this.hooks?.hostGone(why); }

  receive(m) {
    if (this.aborted) return;
    if (!this.hooks) { this.early.push(m); return; }
    // The host has moved on, so don't hold things up on the last result.
    if (m.t === 'ev' && ['handStart', 'matchEnd', 'sync'].includes(m.type)) this.hooks.closeResult();
    this.queue = this.queue.then(() => this.handle(m)).catch((e) => console.error(e));
  }
  async handle(m) {
    if (this.aborted) return;
    if (m.t === 'ask') { this.hooks.ask(m).then((act) => this.r.peer?.send({ t: 'act', id: m.id, act })); return; }
    if (m.t === 'cancel') { this.hooks.cancel(); return; }
    if (m.t !== 'ev') return;
    if (m.s) {
      m.s.p.forEach((p, i) => { if (i) p.hand = new Array(Math.min(20, p.hand | 0)).fill(-1); });
      Object.assign(this, m.s);
    }
    if (m.type === 'handEnd') this.lastResult = m.d;
    this.emit(m.type, m.d);
    if (m.type === 'handStart') await this.hooks.handStart();
    if (m.type === 'handEnd') { await this.hooks.handEnd(m.d); this.r.peer?.send({ t: 'ready' }); }
    if (m.type === 'matchEnd') this.finish();
  }
}

// ------------------------------------------------------------ both

export function leaveRoom() {
  if (!room) return;
  const r = room;
  room = null;
  r.leave();
  r.game = null;
  bar(''); stayAwake(); changed();
}
// Closing the host's page ends the room, so tell everyone instead of leaving them waiting.
addEventListener('pagehide', (e) => { if (room?.role === 'host' && !e.persisted) room.leave(); });
