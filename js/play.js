// The game table: setup screen, the table itself, claims, coach tips and results.

import { tileHTML, tileName, shortName, WINDS, WIND_CN } from './tiles.js';
import { Game } from './game.js';
import { botController, LEVELS, broMood } from './bots.js';
import { adviseTurn, adviseClaim, stepsText } from './coach.js';
import { toCounts, shanten, winningTiles } from './hand.js';
import { settings, setSetting, recordHand, markChapter } from './store.js';
import { CAST, BRO, BRO_LINES, tableFor, avatar } from './cast.js';
import { topbar, seg, wireSegs, sleep, wireTooltips, lengthHelp, markLength, MIN_FANS, MIN_FAN_HELP } from './ui.js';
import { fadeIn, fadeOut, closeCard } from './fade.js';
import { CLIMB, climbGame, saveClimbMatch, settleClimb } from './climb.js';
import { clack as clackRaw, chime as chimeRaw, canPickMix, mixing, soundSettingsChanged, soundYielded, takeSoundBack } from './sound.js';
import { callOut, loadCalls } from './calls.js';
import { celebrate } from './fireworks.js';
import { fitBoard } from './boardfit.js';
import { STORY_GAMES } from './storydata.js';
import { currentRoom, leaveRoom, watchRoom, startRound, seatControllers, shareGame, guestsReady, shareRoom, whosHere, LIMIT, RESULT_MS } from './room.js';
import { go, here } from './nav.js';
import { fanCN, primeSpeech } from './vocab.js';

const POS = ['me', 'right', 'top', 'left'];
const CALL_CN = { pung: '碰', chow: '吃', kong: '槓', win: '胡', zimo: '自摸', flower: '花' };
const CALL_EN = { pung: 'Pung!', chow: 'Chow!', kong: 'Kong!', win: 'Hu! Win', zimo: 'Zimo! Self-drawn', flower: 'Flower' };

// The game in progress, kept (paused) while the player looks at other pages.
let live = null;
// Leaving the room, from any page, ends its game.
watchRoom(() => { if (live?.cfg.online && !currentRoom()) live.destroy(); });

/** Where to send the player to pick their game back up, or null if there's none. */
export function resumeHash() {
  if (!live || live.over) return null;
  if (live.cfg.online) return `#play?online=${live.cfg.round}`;
  if (live.cfg.climb != null) return '#play?climb=1';
  return live.cfg.story ? `#play?story=${live.cfg.story}` : '#play';
}
export function liveGameInfo() {
  if (!live || live.over) return null;
  return { story: live.cfg.story || null, climb: live.cfg.climb ?? null, online: !!live.cfg.online, level: live.cfg.level, hash: resumeHash() };
}

/** Drop a climb table that's in progress (the player is starting the climb over). */
export function endClimbGame() { if (live && live.cfg.climb != null) live.destroy(); }

export function mountPlay(root, { params }) {
  if (params.online) {
    const r = currentRoom(), round = +params.online;
    if (live && live.cfg.online && live.cfg.round === round) live.attach(root);
    else if (r?.startCfg?.round === round && r.phase === 'playing') {
      if (live) live.destroy();
      startGame(root, r.startCfg);
    } else { go('#online'); return null; }
    return () => live && live.suspend();
  }
  if (params.climb) {
    if (!(live && !live.over && !live.settled && live.cfg.climb != null)) {
      const cfg = climbGame();
      if (!cfg) { go('#climb'); return null; }
      leaveRoom(); // sitting down at another table means leaving your friends'
      if (live) live.destroy();
      startGame(root, cfg);
    } else live.attach(root);
    return () => live && live.suspend();
  }
  const want = params.story && STORY_GAMES[params.story] ? params.story : null;
  if (live && !live.over && (!want || live.cfg.story === want)) {
    live.attach(root);
    return () => live && live.suspend();
  }
  if (live) live.destroy(); // a different story game: the old one ends
  if (want) {
    leaveRoom();
    const sg = STORY_GAMES[want];
    startGame(root, {
      level: sg.level, speed: settings().speed, length: 'one', minFan: 0, coach: sg.coach,
      cast: sg.cast, story: want, storyGame: sg,
    });
    return () => live && live.suspend();
  }
  const s = settings();
  root.innerHTML = `${topbar('Play')}
  <div class="page narrow">
    <section class="panel">
      <h2>Who's at the table?</h2>
      ${seg('level', [{ v: 'easy', label: 'Easy' }, { v: 'normal', label: 'Normal' }, { v: 'hard', label: 'Hard' }, { v: 'auntie', label: 'Auntie', sub: 'hardest' }], s.level)}
      <div class="table-preview" id="tp"></div>
      <label>Bot speed</label>
      ${seg('speed', [{ v: 'slow', label: 'Slow' }, { v: 'normal', label: 'Normal' }, { v: 'fast', label: 'Fast' }], s.speed)}
      <label>Game length</label>
      ${seg('length', [{ v: 'one', label: 'One hand' }, { v: 'east', label: 'East round' }, { v: 'full', label: 'Full game' }], s.length)}
      ${lengthHelp(s.length)}
      <label>Minimum fan to win</label>
      ${seg('minFan', MIN_FANS, s.minFan)}
      <p class="hint">${MIN_FAN_HELP}</p>
      <label>Coach tips every turn</label>
      ${seg('coach', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], s.coach)}
      <button class="btn primary wide" id="start">Sit down at the table</button>
      <p class="hint">You can always tap <b>Hint</b> during a game for a suggestion and the reason for it.</p>
    </section>
  </div>`;
  let order = [];
  const preview = (reshuffle = true) => {
    const lv = settings().level;
    const blurb = { easy: 'Everyone plays relaxed and makes mistakes. Good for learning.', normal: 'Everyone plays solid, efficient mahjong.', hard: 'Everyone plays sharp and fast, and stops feeding you tiles when you look close to winning.', auntie: 'Everyone plays like a tea house auntie: chasing big flush hands and spotting your hand coming early.' }[lv];
    if (reshuffle || !order.length) order = tableFor();
    const bro = order.includes(BRO);
    const seatName = ['On your right', 'Across', 'On your left'];
    root.querySelector('#tp').innerHTML = order.map((id, i) => `<span class="tp-seat">${avatar(id)}<small>${CAST[id].name}</small><em>${seatName[i]}</em></span>`).join('')
      + `<div class="tp-shuffle"><button class="btn ghost sm" id="shuffle" type="button">🔀 Different players</button></div>`
      + `<p>${blurb}${bro ? ' Except <b>Xiōngdì</b>: loud, loves a pung, and plays his own way. With a few pairs he goes all in on pungs; otherwise he plays it smart.' : ''} New players sit down every new game.</p>`;
    root.querySelector('#shuffle').onclick = () => preview();
  };
  preview();
  wireSegs(root, (k, v) => { setSetting(k, v); if (k === 'level') preview(false); if (k === 'length') markLength(root, v); });
  root.querySelector('#start').onclick = async () => {
    const st = settings();
    primeVoice();
    leaveRoom();
    await fadeOut(root);
    if (!root.isConnected) return; // went to another page meanwhile
    root.innerHTML = '';
    fadeIn(root);
    startGame(root, { level: st.level, speed: st.speed, length: st.length, minFan: st.minFan, coach: st.coach, cast: order });
  };
  return () => live && live.suspend();
}

// Some phones only let the built-in voice speak if it first did so during a tap.
function primeVoice() { if (settings().voice && settings().voiceLang === 'yue' && !mixing()) primeSpeech(); }

function startGame(viewRoot, cfg) {
  const root = document.createElement('div');
  root.className = 'game-host';
  viewRoot.appendChild(root);
  // The table only makes noise while it's the page on screen: not after leaving it, and not while
  // the player reads the Rules or Words in another tab.
  const onScreen = () => !V.dead && !document.hidden && root.isConnected && /^#play/.test(here());
  const clack = (n) => { if (onScreen()) clackRaw(n); };
  const chime = (n) => { if (onScreen()) chimeRaw(n); };
  const cast = [cfg.me || 'you', ...cfg.cast];
  const names = cast.map((id, i) => (i === 0 ? 'You' : cfg.names?.[i] || CAST[id].name));
  const V = {
    speed: cfg.speed || 'normal', coach: cfg.coach ?? settings().coach, sel: null, turn: null, claim: null,
    advice: null, ticker: '', menu: false, modal: null, dead: false,
    preDeal: true, heldFlowers: [], // flowers swapped during the deal wait until it has played
    paused: false, waiters: [],
    tipsHidden: false, // the player put the tips away; Hint brings them back
    tally: cfg.resume?.tally || cfg.tally || [0, 1, 2, 3].map(() => ({ wins: 0, fan: 0, best: 0 })),
  };
  const stage = cfg.climb != null ? CLIMB[cfg.climb] : null;
  const autoTips = () => V.coach && !V.tipsHidden;
  if (settings().voice) {
    if (settings().voiceLang === 'yue') { if (!mixing()) document.addEventListener('click', primeSpeech, { once: true }); }
    else loadCalls([cfg.online ? cast[0] : settings().myVoice, ...cfg.cast]); // ready before the first call
  }
  const human = {
    decideTurn(game, seat, opts) {
      return new Promise((res) => {
        V.turn = { opts, res };
        V.sel = null;
        V.advice = autoTips() ? adviseTurn(game, 0, opts) : null;
        if (opts.win && opts.win.allowed) chime([523, 659]);
        render();
      });
    },
    decideClaim(game, seat, tile, o, from) {
      return new Promise((res) => {
        V.claim = { tile, o, from, res };
        V.advice = autoTips() ? adviseClaim(game, 0, tile, o, from) : null;
        render();
      });
    },
  };
  // Bots wait while the game is paused (menu open, or the player is on another page).
  const gate = async () => { while (V.paused && !V.dead) await new Promise((r) => V.waiters.push(r)); };
  const gated = (c) => ({
    ...c,
    async decideTurn(...a) { await gate(); const r = await c.decideTurn(...a); await gate(); return r; },
    async decideClaim(...a) { await gate(); const r = await c.decideClaim(...a); await gate(); return r; },
  });
  // Online, nobody can keep the table waiting for ever: run out of time and the game plays it safe for you.
  const timed = {
    decideTurn: (g, s, opts) => beat(human.decideTurn(g, s, opts), LIMIT.turn, opts.win?.allowed ? { type: 'win' } : { type: 'discard', tile: -1 }),
    decideClaim: (g, s, t, o, from) => beat(human.decideClaim(g, s, t, o, from), LIMIT.claim, { type: o.win ? 'win' : 'pass' }),
  };
  function beat(answer, secs, late) {
    startClock(secs);
    return new Promise((res) => {
      const t = setTimeout(() => { cancelAsk(); res(late); }, secs * 1000);
      answer.then((a) => { clearTimeout(t); res(a); });
    });
  }
  function startClock(secs) { V.clock = { secs, from: Date.now() }; render(); }
  function cancelAsk() { V.turn = null; V.claim = null; V.advice = null; V.sel = null; render(); }
  const clockHTML = () => (V.clock && (V.turn || V.claim) ? `<div class="clock" aria-hidden="true"><i style="animation-duration:${V.clock.secs}s;animation-delay:-${((Date.now() - V.clock.from) / 1000).toFixed(2)}s"></i></div>` : '');

  const controllers = cfg.online === 'host' ? [timed, ...seatControllers(() => V.speed)] : cfg.online ? [] : [human, ...cfg.cast.map((id, i) => gated(botController(id === BRO ? 'bro' : cfg.levels?.[i] || cfg.level, () => V.speed)))];
  const broSeat = cfg.online ? 0 : cfg.cast.indexOf(BRO) + 1; // 0 when he isn't playing
  const broSay = (kind) => {
    if (!broSeat) return;
    const lines = BRO_LINES[kind];
    V.ticker = `Xiōngdì: "${lines[Math.floor(Math.random() * lines.length)]}"`;
  };
  const game = cfg.remote || new Game({
    minFan: cfg.minFan, length: cfg.length, controllers, names: cfg.names || names, dealer: cfg.dealer || 0, resume: cfg.resume,
    hooks: { handStart: () => dealAnim(), handEnd: (res) => (cfg.online ? Promise.all([showHandEnd(res), guestsReady()]) : showHandEnd(res)) },
  });
  if (cfg.remote) {
    game.bind({
      handStart: () => dealAnim(), handEnd: (res) => showHandEnd(res), closeResult: () => V.closeResult(),
      ask(m) {
        const a = m.kind === 'turn' ? human.decideTurn(game, 0, m.opts) : human.decideClaim(game, 0, m.tile, m.o, m.from);
        startClock(m.limit);
        return a;
      },
      cancel: cancelAsk,
      hostGone(why) {
        const w = overlay.querySelector('#wait');
        if (w) { w.textContent = why; return; }
        handle.over = true; cancelAsk();
        overlay.innerHTML = `<div class="modal"><div class="sheet small"><h2>The table has closed</h2><p>${why}</p><div class="row"><a class="btn primary" role="link" tabindex="0" data-go="#online">Play online again</a><a class="btn ghost" role="link" tabindex="0" data-go="#">Menu</a></div></div></div>`;
      },
    });
  }

  root.innerHTML = `<div class="table-wrap">
    <div class="table" id="table"></div>
    <div class="fx" id="fx" aria-live="polite"></div>
    <div id="overlay"></div>
  </div>`;
  const tableEl = root.querySelector('#table');
  const fxEl = root.querySelector('#fx');
  const overlay = root.querySelector('#overlay');

  V.closeResult = () => { V.skipResult = true; };
  game.on((type, d) => {
    if (V.dead) return;
    if (type === 'handStart') V.skipResult = false;
    if (type === 'sync') { Object.assign(V, { preDeal: false, heldFlowers: [], winner: null, fatal: false, skipResult: false, turn: null, claim: null, advice: null, sel: null, incoming: false }); render(); } // back after a dropout
    if (type === 'log') V.ticker = d.text;
    if (type === 'discard') {
      clack(); V.sel = null;
      // On his first discard of a hand, Bro sometimes says he isn't going for pungs this time.
      if (d.seat === broSeat && V.broHand !== game.handNo) {
        V.broHand = game.handNo;
        if (broMood(game, broSeat) === 'chill' && Math.random() < 0.6) broSay('chill');
      }
    }
    if (type === 'claim') { banner(d.seat, d.type); clack(1.2); if (d.seat === broSeat) broSay(d.type); }
    if (type === 'kong') { banner(d.seat, 'kong'); if (d.seat === broSeat) broSay('kong'); }
    if (type === 'flower') { if (V.preDeal) V.heldFlowers.push(d.seat); else banner(d.seat, 'flower'); }
    if (type === 'claimsClosed' && V.claim) { V.claim = null; V.advice = null; }
    if (type === 'draw' && d.seat === 0 && !V.preDeal) V.incoming = true; // hidden until its flight lands
    if (['log', 'discard', 'claim', 'kong', 'flower', 'draw', 'handStart', 'turn'].includes(type)) render();
    if (!V.preDeal) actionNote(type, d);
    if (type === 'draw' && !V.preDeal) flyDraw(d.seat, d.tile);
  });

  // ------------------------------------------------------------ action messages
  // A short note for every move, bottom right, coloured by the player's seat wind.
  const CALL_NAME = { pung: '碰 Pung', chow: '吃 Chow', kong: '槓 Kong' };
  function actionNote(type, d) {
    const who = (s) => (s === 0 ? 'You' : names[s]);
    let text = null;
    if (type === 'draw') text = d.seat === 0 ? `You drew <b>${shortName(d.tile)}</b>${game.drawn?.replacement ? ' (replacement)' : ''}` : `${who(d.seat)} drew a tile`;
    else if (type === 'discard') text = `${who(d.seat)} discarded <b>${shortName(d.tile)}</b>`;
    else if (type === 'claim') text = `${who(d.seat)} called ${CALL_NAME[d.type] || d.type} on <b>${shortName(d.tile)}</b> from ${d.from === 0 ? 'you' : names[d.from]}`;
    else if (type === 'kong') text = `${who(d.seat)} made a ${d.kind === 'concealed' ? 'concealed ' : ''}槓 Kong of <b>${shortName(d.tile)}</b>`;
    else if (type === 'flower') text = `${who(d.seat)} set aside <b>${shortName(d.tile)}</b>`;
    if (!text) return;
    noteHTML(d.seat, text);
  }
  function noteHTML(seat, text) {
    const wrap = root.querySelector('.table-wrap');
    if (!wrap) return;
    let feed = wrap.querySelector('.act-feed');
    if (!feed) { feed = document.createElement('div'); feed.className = 'act-feed'; feed.setAttribute('aria-hidden', 'true'); wrap.appendChild(feed); }
    // Sit just above your own panel so it never covers your tiles or buttons.
    const me = tableEl.querySelector('.me');
    if (me) feed.style.bottom = `${Math.max(8, wrap.getBoundingClientRect().bottom - me.getBoundingClientRect().top + 8)}px`;
    const w = game.seatWind(seat);
    const el = document.createElement('div');
    el.className = `act-note w${w}`;
    el.style.setProperty('--life', `${Math.round(2600 * (DEAL_SPEED[V.speed] || 1))}ms`);
    el.innerHTML = `<span class="wind">${WIND_CN[w]}</span><span>${text}</span>`;
    feed.appendChild(el);
    while (feed.children.length > 3) feed.firstChild.remove();
    el.addEventListener('animationend', () => el.remove());
  }

  // ------------------------------------------------------------ the draw
  // A tile flies from the wall in the middle to the player who drew it. Yours turns face up as it lands.
  function flyDraw(seat, tile) {
    const wrap = root.querySelector('.table-wrap');
    const ends = tableEl.querySelectorAll('.wall-ring .ws');
    const from = ends[ends.length - 1] || tableEl.querySelector('.compass');
    const to = seat === 0 ? tableEl.querySelector('.hand .tile.incoming') : tableEl.querySelector(`.opp-${POS[seat]} .opp-tiles .count`);
    const land = () => { if (seat === 0) { V.incoming = false; tableEl.querySelector('.hand .tile.incoming')?.classList.remove('incoming'); } };
    if (!wrap || !from || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) return land();
    const W = wrap.getBoundingClientRect(), f = from.getBoundingClientRect(), t = to.getBoundingClientRect();
    const tw = seat === 0 ? t.width : Math.max(12, Math.min(24, t.height * 0.7));
    const g = document.createElement('div');
    g.className = 'draw-ghost';
    g.style.setProperty('--tw', `${tw}px`);
    g.innerHTML = tileHTML(seat === 0 ? tile : -1);
    g.style.left = `${f.left + f.width / 2 - W.left - tw / 2}px`;
    g.style.top = `${f.top + f.height / 2 - W.top - tw * 0.67}px`;
    wrap.appendChild(g);
    const dx = t.left + t.width / 2 - (f.left + f.width / 2), dy = t.top + t.height / 2 - (f.top + f.height / 2);
    const k = DEAL_SPEED[V.speed] || 1;
    const a = g.animate([
      { transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
      { transform: `translate(${dx * 0.15}px, ${dy * 0.15}px) scale(0.75)`, opacity: 1, offset: 0.15 },
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1 },
    ], { duration: 420 * k, easing: 'cubic-bezier(.3,.7,.35,1)' });
    a.onfinish = a.oncancel = () => { g.remove(); land(); };
    // If the table moves on first (fast bots), don't leave the tile hidden.
    setTimeout(() => { if (g.isConnected) { g.remove(); land(); } }, 420 * k + 300);
  }

  // ------------------------------------------------------------ the deal
  // The 144 tiles sit as a mound in the middle, then fly out to the players the traditional way: from the
  // dealer around the table, four at a time three times, then one each, then the dealer's extra tile.
  const DEAL_SPEED = { slow: 1.35, normal: 1, fast: 0.6 };
  async function dealAnim() {
    const done = () => {
      V.preDeal = false;
      tableEl.classList.remove('dealing');
      tableEl.classList.add('just-dealt');
      setTimeout(() => tableEl.classList.remove('just-dealt'), 500);
      const held = V.heldFlowers.splice(0);
      held.forEach((s, i) => setTimeout(() => !V.dead && banner(s, 'flower'), i * 450));
    };
    if (V.dead) return;
    V.winner = null;
    render();
    const wrap = root.querySelector('.table-wrap');
    const compass = tableEl.querySelector('.compass');
    const targets = [tableEl.querySelector('.hand'), ...[1, 2, 3].map((s) => tableEl.querySelector(`.opp-${POS[s]} .opp-tiles`))];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !wrap || !compass || targets.some((t) => !t)) return done();

    tableEl.classList.add('dealing');
    const k = DEAL_SPEED[V.speed] || 1;
    const W = wrap.getBoundingClientRect();
    const c = compass.getBoundingClientRect();
    const cx = c.left + c.width / 2 - W.left, cy = c.top + c.height / 2 - W.top;
    const tw = Math.round(Math.max(9, Math.min(21, Math.min(W.width, W.height) / 34)));
    const th = tw * 1.33;
    const layer = document.createElement('div');
    layer.className = 'deal-layer';
    layer.style.setProperty('--tw', `${tw}px`);
    layer.innerHTML = `<p class="deal-hint">${cfg.length === 'one' ? '' : `Hand ${game.handNo + 1} · `}${game.dealer === 0 ? 'You deal' : `${names[game.dealer]} deals`}<small>tap to skip</small></p>`;
    wrap.appendChild(layer);

    // The mound: 8×8, 6×6, 5×5, 4×4 and 3 on top = 144 tiles.
    const pile = [];
    [[8, 8], [6, 6], [5, 5], [4, 4], [3, 1]].forEach(([cols, rows], li) => {
      for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
        const el = document.createElement('div');
        el.className = 'tile back deal-t';
        el.style.left = `${cx + (q - (cols - 1) / 2) * tw - tw / 2}px`;
        el.style.top = `${cy + (r - (rows - 1) / 2) * th * 0.55 - li * th * 0.42 - th / 2 + th * 0.6}px`;
        el.style.zIndex = li * 20 + r;
        layer.appendChild(el);
        pile.push(el);
      }
    });

    let skip = false, wake = null;
    const wait = (ms) => new Promise((res) => { if (skip) return res(); const t = setTimeout(res, ms); wake = () => { clearTimeout(t); res(); }; });
    layer.addEventListener('click', () => { skip = true; if (wake) wake(); });
    layer.animate([{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: 'ease-out' });
    await wait(450 * k);

    const dealt = [0, 0, 0, 0];
    const hw = targets[0].querySelector('.tile')?.offsetWidth || 40; // your hand's tile width (laid out, just hidden)
    const fly = (seat, n) => {
      const tr = targets[seat].getBoundingClientRect();
      for (let i = 0; i < n && pile.length; i++) {
        const el = pile.pop();
        const from = el.getBoundingClientRect();
        // Your tiles land along your hand, left to right; the others land on each player's tile count.
        const tx = seat === 0 ? tr.left + tr.width / 2 + (dealt[0] - 6.5) * (hw + 2) : tr.left + 14 + dealt[seat] * 3;
        const ty = tr.top + tr.height / 2;
        dealt[seat]++;
        // Tiles stay where they land, so each hand visibly fills up; the real tiles replace them at the end.
        const end = `translate(${tx - from.left - from.width / 2}px, ${ty - from.top - from.height / 2}px) rotate(${seat % 2 ? 90 : 0}deg) scale(${seat === 0 ? Math.min(2.2, hw / tw) : 1})`;
        el.style.zIndex = 500 + dealt[seat];
        el.animate([{ transform: 'none' }, { transform: end }], { duration: 430 * k, delay: i * 35 * k, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'forwards' });
      }
    };
    const order = [0, 1, 2, 3].map((i) => (game.dealer + i) % 4);
    const packets = [];
    for (let r = 0; r < 3; r++) for (const s of order) packets.push([s, 4]);
    for (const s of order) packets.push([s, 1]);
    packets.push([game.dealer, 1]);
    for (const [s, n] of packets) {
      if (skip || V.dead) break;
      fly(s, n);
      await wait(150 * k);
    }
    await wait(450 * k);
    // What's left of the mound becomes the wall.
    if (!skip && !V.dead) {
      layer.querySelector('.deal-hint').remove();
      pile.forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(0.6)' }], { duration: 380, fill: 'forwards' }));
      layer.querySelectorAll('.deal-t').forEach((el) => { if (!pile.includes(el)) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' }); });
      await wait(380);
    }
    layer.remove();
    done();
  }

  function banner(seat, type) {
    const el = document.createElement('div');
    el.className = `banner b-${POS[seat]} t-${type}`;
    el.innerHTML = `${CALL_CN[type] || ''}<small>${CALL_EN[type] || type}</small>`;
    fxEl.appendChild(el);
    if (settings().voice && onScreen()) callOut(seat === 0 && !cfg.online ? settings().myVoice : cast[seat], type);
    setTimeout(() => el.remove(), 1400);
  }

  // ----------------------------------------------------------- rendering

  function meldHTML(m, small = true) {
    const tiles = m.tiles.map((t, i) => {
      const down = m.concealed && m.type === 'kong' && (i === 0 || i === 3);
      return tileHTML(down ? -1 : t, { cls: !m.concealed && t === m.claimed && i === m.tiles.indexOf(m.claimed) ? 'called' : '' });
    }).join('');
    return `<span class="meld ${small ? '' : 'big'}" title="${m.type}">${tiles}</span>`;
  }

  function flowersHTML(fl) {
    return fl.length ? `<span class="flowers">${fl.map((t) => tileHTML(t)).join('')}</span>` : '';
  }

  // A gold 莊 on the dealer's picture, so it's plain at any size who deals.
  const dealerMark = (s) => (s === game.dealer ? '<i class="dl" title="Dealer">莊</i>' : '');

  function oppHTML(s) {
    const p = game.p[s];
    const w = game.seatWind(s);
    return `<div class="opp opp-${POS[s]} ${game.turn === s && V.winner == null ? 'active' : ''} ${V.winner === s ? 'winner' : ''}">
      <div class="who">${avatar(cast[s])}${dealerMark(s)}<div class="nm"><b>${names[s]}</b><small><span class="wind w${w}">${WIND_CN[w]}</span> ${WINDS[w]}${s === game.dealer ? '<span class="dl-word"> · dealer</span>' : ''}</small></div><span class="score">${game.scores[s]}</span></div>
      <div class="opp-tiles"><span class="count">${tileHTML(-1)}<b>×${p.hand.length}</b></span>${p.melds.map((m) => meldHTML(m)).join('')}${flowersHTML(p.flowers)}</div>
    </div>`;
  }

  function pondHTML(s) {
    const p = game.p[s];
    const ld = game.lastDiscard;
    const items = p.discards.map((d, i) => {
      if (d.claimed) return '';
      const last = ld && ld.seat === s && i === p.discards.length - 1;
      return tileHTML(d.tile, { cls: last ? (V.fatal ? 'fatal' : 'last') : '' });
    }).join('');
    return `<div class="pond pond-${POS[s]} ${game.turn === s ? 'active' : ''}">${items}</div>`;
  }

  // The wall: stacks of two face-down tiles framing the centre, running clockwise from the top left.
  // It shrinks from the end as tiles are drawn.
  function wallHTML() {
    const n = Math.ceil(game.wallLeft / 2), per = 12;
    const sides = [[], [], [], []];
    for (let i = 0; i < n; i++) {
      const one = i === n - 1 && game.wallLeft % 2 ? ' one' : '';
      sides[Math.min(3, Math.floor(i / per))].push(`<i class="ws${one}" data-i="${i}"></i>`);
    }
    return `<div class="wall-ring" aria-hidden="true">${sides.map((s, k) => `<div class="ws-side s${k}">${s.join('')}</div>`).join('')}</div>`;
  }

  function myHandHTML() {
    const p = game.p[0];
    const myTurn = !!V.turn;
    const drawnLast = myTurn && game.drawn && game.drawn.seat === 0 && p.hand[p.hand.length - 1] === game.drawn.tile;
    let hintIdx = -1;
    if (V.advice && V.advice.action?.type === 'discard' && myTurn) hintIdx = p.hand.lastIndexOf(V.advice.action.tile);
    const claimTiles = V.claim ? V.claim.tile : null;
    return p.hand.map((t, i) => {
      const cls = [
        i === V.sel ? 'sel' : '',
        i === hintIdx ? 'hint' : '',
        drawnLast && i === p.hand.length - 1 ? 'drawn' : '',
        V.incoming && i === p.hand.length - 1 ? 'incoming' : '',
        myTurn ? 'can' : '',
        claimTiles != null && t === claimTiles ? 'match' : '',
      ].join(' ');
      return tileHTML(t, { cls, attrs: `data-i="${i}" role="button" tabindex="0"` });
    }).join('');
  }

  function actionsHTML() {
    const b = [];
    if (V.turn) {
      const o = V.turn.opts;
      if (o.win && o.win.allowed) b.push(`<button class="btn win" data-act="win">胡 Win! <small>${o.win.fan} fan</small></button>`);
      for (const k of o.kongs) b.push(`<button class="btn call" data-act="kong" data-t="${k.tile}">槓 Kong ${shortName(k.tile)}</button>`);
      if (V.sel != null) b.push(`<button class="btn primary" data-act="discard">Discard ${shortName(game.p[0].hand[V.sel])}</button>`);
      else b.push(`<span class="prompt">${o.claimed ? 'Choose a tile to discard' : 'Your turn: tap a tile, then Discard'}</span>`);
      b.push(`<button class="btn ghost" data-act="hint">${V.advice ? 'Hide hint' : 'Hint'}</button>`);
    } else if (!V.claim) {
      const who = V.winner == null && game.turn != null && game.turn !== 0 ? names[game.turn] : '';
      b.push(`<span class="prompt dim">${who ? `${who} is thinking…` : ''}</span>`);
    }
    return b.join('');
  }

  function claimHTML() {
    if (!V.claim) return '';
    const { tile, o, from } = V.claim;
    const b = [];
    if (o.win) b.push(`<button class="btn win" data-claim="win">胡 Win! <small>${o.win.fan} fan</small></button>`);
    if (o.kong) b.push(`<button class="btn call" data-claim="kong">槓 Kong</button>`);
    if (o.pung) b.push(`<button class="btn call" data-claim="pung">碰 Pung</button>`);
    o.chows.forEach((ch, i) => {
      const set = [ch[0], tile, ch[1]].sort((a, b2) => a - b2);
      b.push(`<button class="btn call chow" data-claim="chow" data-i="${i}">吃 <span class="mini">${set.map((t) => tileHTML(t, { cls: t === tile ? 'called' : '' })).join('')}</span></button>`);
    });
    b.push(`<button class="btn ghost" data-claim="pass">Pass</button>`);
    const too = o.winTooLow ? `<p class="small">This tile completes your hand, but it's only ${o.winTooLow.handFan} fan without flowers (the table needs ${game.opts.minFan}).</p>` : '';
    return `<div class="claim-panel" role="dialog" aria-label="Claim the discard">
      <div class="cp-head">${tileHTML(tile)}<div><b>${names[from]}</b> discarded <b>${tileName(tile)}</b>${o.robbing ? ' to make a kong' : ''}.<br><small>${o.robbing ? 'You can rob the kong and win!' : 'Do you want it?'}</small></div><button class="btn ghost sm" data-claim="hint">${V.advice ? 'Hide hint' : 'Hint'}</button></div>
      ${too}<div class="cp-btns">${b.join('')}</div>${V.advice ? `<div class="coach in-claim">${avatar('nainai')}<div class="coach-text"><b>Grandma says</b><p>${V.advice.text}</p></div></div>` : ''}${clockHTML()}</div>`;
  }

  function coachHTML() {
    if (!V.advice || V.claim) return '';
    return `<div class="coach ${V.coachOpen ? 'open' : ''}" data-act="togglecoach">${avatar('nainai')}<div class="coach-text"><b>Grandma says</b><p>${V.advice.text}</p></div><button class="x" data-act="closecoach" aria-label="Hide tips">×</button></div>`;
  }

  function statusHTML() {
    const p = game.p[0];
    const s = shanten(toCounts(p.hand), p.melds.length);
    const n = p.hand.length % 3 === 1 ? s : null;
    let txt = '';
    if (n === 0) {
      const waits = winningTiles(toCounts(p.hand), p.melds.length);
      txt = `聽牌 Ready! Waiting on ${waits.map(shortName).join(', ')}`;
    } else if (n != null) txt = `You're ${stepsText(n)}`;
    return txt;
  }

  function render() {
    if (V.dead || !game.p) return;
    const w = game.seatWind(0);
    const me = game.p[0];
    tableEl.innerHTML = `
      <button class="menu-btn" data-act="menu" aria-label="Game menu">☰</button>
      ${[3, 2, 1].map(oppHTML).join('')}
      <div class="center">
        ${pondHTML(2)}${pondHTML(3)}
        <div class="compass">
          <div class="round"><span>${WIND_CN[game.roundWind]}</span><small>${WINDS[game.roundWind]} round</small></div>
          ${wallHTML()}<div class="wall">${game.wallLeft} <small>tiles left</small></div>
          <div class="ticker">${V.ticker}</div>
        </div>
        ${pondHTML(1)}${pondHTML(0)}
      </div>
      <div class="me ${game.turn === 0 && V.winner == null ? 'active' : ''} ${V.winner === 0 ? 'winner' : ''}">
        <div class="me-row">
          <div class="who">${avatar(cast[0])}${dealerMark(0)}<div class="nm"><b>You</b><small><span class="wind w${w}">${WIND_CN[w]}</span> ${WINDS[w]}${game.dealer === 0 ? ' · dealer' : ''}</small></div><span class="score">${game.scores[0]}</span></div>
          <div class="my-melds">${me.melds.map((m) => meldHTML(m, false)).join('')}${flowersHTML(me.flowers)}</div>
          <div class="status">${statusHTML()}</div>
        </div>
        ${coachHTML()}
        <div class="hand ${V.turn ? 'my-turn' : ''}">${myHandHTML()}</div>
        <div class="actions">${actionsHTML()}</div>${V.turn ? clockHTML() : ''}
      </div>
      ${claimHTML()}`;
    sizeBoard();
  }

  // Size the discards and the wall to the free space. Within a hand they only ever shrink (a tip opening, or an
  // unusually long hand), so the board doesn't jump about; a new hand, a resize or hiding tips starts afresh.
  let fit = null;
  function sizeBoard() {
    const box = tableEl.querySelector('.center');
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const most = Math.max(...game.p.map((p) => p.discards.filter((d) => !d.claimed).length));
    const n = [10, 14, 18, 22].find((x) => most <= x) || 28;
    const key = [innerWidth, innerHeight, game.handNo, V.tipsHidden].join();
    if (fit && fit.key === key && fit.w === w && fit.h <= h && fit.n === n) return;
    const hand = tableEl.querySelector('.hand .tile')?.offsetWidth || 40;
    const f = fitBoard(w, h, n, Math.max(34, Math.min(54, hand)));
    if (fit && fit.key === key && f.pw > fit.pw) return;
    fit = { key, w, h, n, pw: f.pw };
    const set = (k, v) => tableEl.style.setProperty(k, v);
    set('--pw', `${f.pw}px`); set('--cw', `${f.cw}px`); set('--side', f.side); set('--long', f.long);
  }
  // Watch the table itself, not the window: a phone being turned reports the change before everything has its new size.
  const onResize = new ResizeObserver(() => {
    if (V.dead || !tableEl.isConnected || !game.p || !tableEl.querySelector('.center')) return;
    fit = null;
    for (const k of ['--pw', '--cw', '--side', '--long']) tableEl.style.removeProperty(k); // or the old board pads the space
    sizeBoard();
  });
  onResize.observe(tableEl);

  // ----------------------------------------------------------- input

  function finishTurn(act) {
    if (!V.turn) return;
    const r = V.turn.res;
    V.turn = null; V.advice = null; V.sel = null;
    r(act);
  }
  function finishClaim(ans) {
    if (!V.claim) return;
    const r = V.claim.res;
    V.claim = null; V.advice = null;
    render();
    r(ans);
  }

  tableEl.addEventListener('click', (e) => {
    if (e.target.closest('.term')) return; // an underlined word: its definition handles the tap
    const tileEl = e.target.closest('.hand .tile');
    if (tileEl && V.turn) {
      const i = +tileEl.dataset.i;
      // Tap to lift a tile, tap it again to put it back; the Discard button throws it.
      if (V.sel === i) { V.sel = null; render(); }
      else { V.sel = i; clack(0.35); render(); }
      return;
    }
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      if (act === 'discard' && V.sel != null) finishTurn({ type: 'discard', tile: game.p[0].hand[V.sel] });
      if (act === 'win') finishTurn({ type: 'win' });
      if (act === 'kong') finishTurn({ type: 'kong', tile: +a.dataset.t });
      // Hiding a tip keeps tips away for the rest of the game, until Hint is tapped again.
      if (act === 'hint' && V.turn) {
        V.tipsHidden = !!V.advice;
        V.advice = V.advice ? null : adviseTurn(game, 0, V.turn.opts);
        render();
      }
      if (act === 'closecoach') { V.tipsHidden = true; V.advice = null; render(); }
      if (act === 'togglecoach') { V.coachOpen = !V.coachOpen; render(); }
      if (act === 'menu') showMenu();
      return;
    }
    const c = e.target.closest('[data-claim]');
    if (c && V.claim) {
      const k = c.dataset.claim;
      if (k === 'hint') {
        V.tipsHidden = !!V.advice;
        V.advice = V.advice ? null : adviseClaim(game, 0, V.claim.tile, V.claim.o, V.claim.from);
        render();
        return;
      }
      if (k === 'chow') finishClaim({ type: 'chow', tiles: V.claim.o.chows[+c.dataset.i] });
      else finishClaim({ type: k });
    }
  });

  // ----------------------------------------------------------- overlays

  // The room's code in the menu, so anyone who dropped out can be sent it and take their seat back.
  function roomBox() {
    const el = overlay.querySelector('#roombox'), r = currentRoom();
    if (!el || !r) return;
    const away = whosHere().filter((p) => p.off && !p.you).map((p) => p.name);
    el.innerHTML = `<label>Room code</label><p class="room-code">${r.code}</p><button class="btn call wide" id="share">Share the invite link</button>
      <p class="small">${away.length ? `<b>${away.join(' and ')}</b> ${away.length > 1 ? 'are' : 'is'} disconnected. They can take their seat back with this code.` : 'Everyone is connected. Anyone who drops out can come back with this code.'}</p>`;
    el.querySelector('#share').onclick = (e) => shareRoom(e.currentTarget);
  }
  const unwatch = cfg.online ? watchRoom(roomBox) : () => {};

  function showMenu() {
    V.paused = !cfg.online; // friends can't be paused
    overlay.innerHTML = `<div class="modal"><div class="sheet small">
      <h2>${cfg.online ? 'Table menu' : 'Paused'}</h2>
      ${cfg.online ? `<p class="small">The game carries on while this is open.${cfg.online === 'host' ? ' You\'re the host, so leaving ends it for everyone.' : ' If you leave, a bot plays your seat.'}</p>` : `<label>Bot speed</label>
      ${seg('speed', [{ v: 'slow', label: 'Slow' }, { v: 'normal', label: 'Normal' }, { v: 'fast', label: 'Fast' }], V.speed)}`}
      ${cfg.online ? '<div class="room-box" id="roombox"></div>' : ''}
      <label>Coach tips every turn</label>
      ${seg('coach', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], V.coach)}
      <label>Sound and calls</label>
      ${seg('sounds', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], settings().sound || settings().voice)}
      ${soundYielded() && (settings().sound || settings().voice) ? '<p class="hint" id="yielded">Another app has the sound, so the game is quiet. <button class="btn ghost sm" data-m="sound">🔊 Play the game\'s sound instead</button></p>' : canPickMix() && !settings().overSilent ? '<p class="hint">No sound? Turn off silent mode on your iPhone, or change this in Settings.</p>' : ''}
      <div class="row">
        <button class="btn primary" data-m="resume">${cfg.online ? 'Back to the game' : 'Resume'}</button>
        <a class="btn ghost" role="link" tabindex="0" data-go="#rules?from=play">Rules</a>
        <a class="btn ghost" role="link" tabindex="0" data-go="#words?from=play">Words</a>
        <button class="btn ghost" data-m="quit">Leave table</button>
      </div></div></div>`;
    wireSegs(overlay, (k, v) => {
      if (k === 'speed') { V.speed = v; setSetting('speed', v); }
      if (k === 'sounds') { setSetting('sound', v); setSetting('voice', v); soundSettingsChanged(); if (v) chime(); }
      if (k === 'coach') { V.coach = v; V.tipsHidden = false; if (!v) V.advice = null; if (!cfg.story) setSetting('coach', v); }
    });
    roomBox();
    const back = overlay.querySelector('[data-m=sound]');
    if (back) back.onclick = () => { takeSoundBack(); chime(); overlay.querySelector('#yielded').textContent = 'The game has the sound again.'; };
    overlay.querySelector('[data-m=resume]').onclick = () => {
      closeCard(overlay);
      unpause();
      if (autoTips() && V.turn && !V.advice) V.advice = adviseTurn(game, 0, V.turn.opts);
      render();
    };
    overlay.querySelector('[data-m=quit]').onclick = () => { handle.leaving = true; if (cfg.online) leaveRoom(); handle.destroy(); go(cfg.online ? '#online' : cfg.story ? '#story' : stage ? '#climb' : '#'); };
  }

  function handTilesHTML(res) {
    const melds = res.melds.map((m) => meldHTML(m, false)).join('');
    let groups;
    const sc = res.score;
    if (sc.shape === 'regular' && sc.sets) {
      // Show the concealed tiles split into the sets that won.
      groups = sc.sets.slice(res.melds.length).map((x) => (x.type === 'chow' ? [x.t, x.t + 1, x.t + 2] : [x.t, x.t, x.t]));
      groups.push([sc.pair, sc.pair]);
    } else groups = [res.hand.slice()];
    let marked = false;
    const html = groups.map((g) => `<span class="meld big">${g.map((t) => {
      const w = !marked && t === res.tile;
      if (w) marked = true;
      return tileHTML(t, { cls: w ? 'winning' : '' });
    }).join('')}</span>`).join('');
    return `<div class="win-hand">${melds}${html}${flowersHTML(res.flowers)}</div>`;
  }

  // over: these are the final scores, not one hand's.
  function scoresHTML(res, over = false) {
    const order = [0, 1, 2, 3].sort((a, b) => res.scores[b] - res.scores[a]);
    return `<div class="score-list">${order.map((s) => `<div class="sl-row ${s === 0 ? 'you' : ''}">${avatar(cast[s])}<span>${names[s]}${V.winds ? ` <small class="sl-wind"><span class="wind w${V.winds[s]}">${WIND_CN[V.winds[s]]}</span> ${WINDS[V.winds[s]]}</small>` : ''}</span><b>${res.scores[s]}</b>${res.delta[s] ? `<em class="${res.delta[s] > 0 ? 'up' : 'down'}">${res.delta[s] > 0 ? '+' : ''}${res.delta[s]}</em>` : '<em></em>'}</div>`).join('')}</div>${V.winds && over && game.handNo > 1 ? '<p class="hint">Winds are where everyone sat in the last hand. They move round when the deal passes.</p>' : ''}`;
  }

  const cameFirst = () => [1, 2, 3].every((s) => game.scores[0] > game.scores[s]);

  // Every hand ends with its fan count, whether or not the table asks for a minimum.
  function fanCounter(fan) {
    const min = cfg.minFan, own = game.lastResult?.score?.handFan; // own: without the flowers
    const note = fan === 0 && game.lastResult?.drawGame ? 'Nobody won, so no fan this hand.'
      : min ? `This table needs ${min} fan to win, not counting flowers. This hand had ${own}.`
      : `No minimum at this table. ${own ? `Not counting flowers it's ${own} fan, so it would also win with a minimum of ${Math.min(3, own)}.` : 'With a minimum, this hand wouldn\'t win: flowers don\'t count toward it.'}`;
    return `<div class="fan-count" aria-label="${fan} fan"><b data-fan="${fan}">${fan}</b><span><em>番 fan</em><small>${note}</small></span></div>`;
  }
  function runFanCounter() {
    const el = overlay.querySelector('.fan-count b');
    const n = +el.dataset.fan;
    if (n < 1) return;
    let i = 0;
    el.textContent = 0;
    const t = setInterval(() => {
      if (!el.isConnected) return clearInterval(t);
      el.textContent = ++i;
      el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
      if (i >= n) clearInterval(t);
    }, Math.min(260, 1500 / n));
  }

  // You threw the winning tile: stop, show the tile large, and say whose hand it finished.
  async function dealtInMoment(res) {
    await sleep(1900); // the winner's fireworks first
    if (V.dead) return;
    chime([392, 311, 233]);
    const el = document.createElement('div');
    el.className = 'dealt-in';
    el.innerHTML = `<div class="di-card"><span class="di-cn">出銃</span>${tileHTML(res.tile)}<b>Your ${tileName(res.tile)} was the winning tile!</b><p>${names[res.winner]} wins on your discard.</p></div>`;
    root.querySelector('.table-wrap').appendChild(el);
    await new Promise((r) => { const t = setTimeout(r, 2800); el.onclick = () => { clearTimeout(t); r(); }; });
    el.remove();
  }

  async function showHandEnd(res) {
    V.turn = null; V.claim = null; V.advice = null;
    V.winds = [0, 1, 2, 3].map((s) => game.seatWind(s)); // kept for the results: the deal moves on before the final card
    V.preDeal = true; // the next hand's flowers wait for its deal
    const gaveIt = !res.drawGame && res.from === 0; // you threw the tile that someone won on
    V.fatal = gaveIt;
    V.winner = res.drawGame ? null : res.winner;
    if (!res.drawGame) {
      const t = V.tally[res.winner];
      t.wins++; t.fan += res.score.fan; t.best = Math.max(t.best, res.score.fan);
    }
    // Save the climb now, before the results are tapped away, so closing the app here loses nothing.
    if (stage) {
      if (res.matchOver) { settleClimb(cameFirst()); handle.settled = true; }
      else saveClimbMatch({ ...res.next, tally: V.tally });
    }
    render();
    if (!res.drawGame) {
      banner(res.winner, res.selfDraw ? 'zimo' : 'win');
      if (res.winner === broSeat) broSay(res.selfDraw ? 'zimo' : 'win');
      else if (broSeat && res.winner === 0) broSay('lose');
      render();
      celebrate(fxEl, tableEl.querySelector('.winner'));
      if (gaveIt) await dealtInMoment(res);
      else await sleep(2500);
    }
    V.fatal = false;
    if (V.dead || V.skipResult) return;
    return new Promise((resolve) => {
      if (cfg.online) {
        const t = setTimeout(() => V.closeResult(), RESULT_MS);
        V.closeResult = () => { clearTimeout(t); V.closeResult = () => { V.skipResult = true; }; closeCard(overlay); V.ticker = 'Waiting for the others…'; render(); resolve(); };
      }
      let html;
      const sg = cfg.storyGame;
      if (res.drawGame) {
        html = `${fanCounter(0)}<h2>流局 Draw game</h2><p>The wall ran out before anyone won. No points change, and the dealer stays.</p>`;
        recordHand(false, 0);
      } else {
        const me = res.winner === 0;
        recordHand(me, res.score.fan);
        if (me) chime([523, 659, 784, 1047]);
        const how = res.selfDraw ? 'self-drawn' : `on ${res.from === 0 ? 'your' : names[res.from] + "'s"} discard`;
        const call = res.selfDraw ? '自摸 Zimo!' : '胡 Hu!';
        const gave = gaveIt ? `<div class="gave"><div class="gave-tile">${tileHTML(res.tile)}</div><div><b>You handed ${names[res.winner]} the win</b>
          <p>You discarded the ${tileName(res.tile)} and it completed their hand. That's 出銃, "firing the gun": you pay double, ${res.points * 2} points. Watching what others have called helps you spot danger.</p></div></div>` : '';
        html = `${gave}${fanCounter(res.score.fan)}<h2><span class="cn">${call.split(' ')[0]}</span> ${me ? 'You win!' : `${names[res.winner]} wins`}</h2>
          <p class="sub">${call.split(' ')[1]} ${how} · ${tileName(res.tile)}</p>
          ${handTilesHTML(res)}
          <table class="fan-table">${res.score.items.map((i) => `<tr><td>${fanCN(i.name) ? `<span class="cn fan-cn">${fanCN(i.name)}</span>` : ''}${i.name}</td><td>${i.fan}</td></tr>`).join('')}
          <tr class="total"><td>Total</td><td>${res.score.fan} 番 fan</td></tr></table>
          <p class="pay">${res.score.fan} fan = ${res.points} points${res.selfDraw ? ', paid by each player' : `, × 2 paid by ${res.from === 0 ? 'you' : names[res.from]}`}</p>`;
      }
      html += scoresHTML(res);
      if (!res.matchOver) html += `<p class="small next-deal">${nextDealText(res, res.drawGame || res.winner === game.dealer ? game.dealer : (game.dealer + 1) % 4)}</p>`;
      let btn = res.matchOver ? 'See final results' : 'Next hand';
      if (sg) {
        markChapter(cfg.story);
        const won = res.winner === 0;
        html += `<div class="story-outro">${avatar(sg.outroBy || 'nainai')}<p>${won ? sg.outroWin : sg.outroLose}</p></div>`;
        btn = 'Back to the story';
      }
      if (sg) { html += dareHTML(); dare(); }
      overlay.innerHTML = `<div class="modal"><div class="sheet">${html}<div class="row"><button class="btn primary" id="next">${btn}</button>${sg ? `<button class="btn ghost" id="again">Play again</button>` : ''}</div></div></div>`;
      runFanCounter();
      overlay.querySelector('#next').onclick = () => {
        if (cfg.online) { V.closeResult(); return; }
        if (sg) { handle.over = true; go(`#story/${cfg.story}?done=1`); return; } // the card fades with the page
        closeCard(overlay);
        resolve();
      };
      const again = overlay.querySelector('#again');
      if (again) again.onclick = () => restart(() => cfg);
    });
  }

  // Another game at the same table: this one fades out and the new one fades in.
  async function restart(next) {
    primeVoice();
    await fadeOut(root);
    const page = root.parentNode;
    if (!root.isConnected) return; // went to another page meanwhile
    handle.destroy();
    startGame(page, next());
    fadeIn(page.lastElementChild);
  }

  function nextDealText(r = game.lastResult || {}, nd = game.dealer) {
    const who = nd === 0 ? 'You' : names[nd];
    // Who dealt the last hand: the winner's seat wind tells us (East is the dealer).
    const prev = r.drawGame || r.winner == null || r.seatWind == null ? nd : (r.winner - r.seatWind + 4) % 4;
    const prevName = prev === 0 ? 'you' : names[prev];
    const why = r.drawGame ? 'the last hand was a draw, so the dealer stays'
      : prev === nd ? `${prev === 0 ? 'you' : names[nd]} won as dealer, so the deal stays`
      : `${prevName} dealt and ${r.winner === 0 ? 'you' : names[r.winner]} won, so the deal passes to the right`;
    return `<span class="cn">莊</span> Next dealer: <b>${who}</b> (${why}).`;
  }

  // Whenever there's a Play again button, your strongest rival at the table dares you to another game.
  const rival = () => [1, 2, 3].reduce((a, b) => (game.scores[b] > game.scores[a] ? b : a));
  const dareHTML = () => `<div class="dare">${avatar(cast[rival()])}<p><b>${names[rival()]}</b><span class="cn">再来一轮！</span> <small>Zài lái yì lún: one more round!</small></p></div>`;
  const dare = () => setTimeout(() => { if (!V.dead && settings().voice && onScreen()) callOut(cast[rival()], 'again'); }, 500);

  // Fan won by each player over the whole game.
  function tallyHTML() {
    const order = [0, 1, 2, 3].sort((a, b) => V.tally[b].fan - V.tally[a].fan);
    return `<table class="fan-table tally"><thead><tr><th>Fan count</th><th>Hands won</th><th>Best hand</th><th>Total fan</th></tr></thead><tbody>${order.map((s) => { const t = V.tally[s]; return `<tr class="${s === 0 ? 'you' : ''}"><td>${names[s]}</td><td>${t.wins}</td><td>${t.wins ? `${t.best} 番` : '–'}</td><td>${t.fan} 番</td></tr>`; }).join('')}</tbody></table>`;
  }

  function showClimbEnd() {
    const won = cameFirst(), last = cfg.climb === CLIMB.length - 1;
    const tied = !won && game.scores[0] === Math.max(...game.scores);
    if (won) chime([523, 659, 784, 1047]);
    overlay.innerHTML = `<div class="modal"><div class="sheet">
      <h2>${won ? (last ? '🏆 You bested the aunties!' : `Table ${cfg.climb + 1} beaten!`) : tied ? 'So close: nobody came out ahead' : 'Not this time'}</h2>
      <p class="sub">Table ${cfg.climb + 1} of ${CLIMB.length}: ${stage.title}</p>
      <div class="story-outro">${avatar(stage.host || 'nainai')}<p>${won ? stage.win : `You need first place, on your own, to move up. You keep your spot at this table, and ${last ? 'the aunties are' : 'new faces are'} ready for another game.`}</p></div>
      ${scoresHTML({ scores: game.scores, delta: [0, 0, 0, 0] }, true)}
      ${tallyHTML()}
      ${won ? '' : dareHTML()}
      <div class="row">${won ? `<a class="btn primary" role="link" tabindex="0" data-go="#climb">${last ? 'See your climb' : 'Up to the next table'}</a>` : '<button class="btn primary" id="again">Try again</button><a class="btn ghost" role="link" tabindex="0" data-go="#climb">Back to the climb</a>'}</div></div></div>`;
    if (!won) dare();
    const again = overlay.querySelector('#again');
    if (again) again.onclick = () => restart(climbGame);
  }

  function showMatchEnd() {
    if (V.dead || cfg.story) return;
    if (stage) return showClimbEnd();
    const order = [0, 1, 2, 3].sort((a, b) => game.scores[b] - game.scores[a]);
    const place = order.indexOf(0);
    overlay.innerHTML = `<div class="modal"><div class="sheet">
      <h2>${['You came first!', 'Second place', 'Third place', 'Fourth place'][place]}</h2>
      <p class="sub">${game.handNo} hand${game.handNo === 1 ? '' : 's'} ${cfg.online ? `with ${names.slice(1).join(', ')}` : `played against ${LEVELS[cfg.level].label} bots`}</p>
      ${scoresHTML({ scores: game.scores, delta: [0, 0, 0, 0] }, true)}
      ${tallyHTML()}
      <p class="small next-deal">${nextDealText()}</p>
      ${dareHTML()}
      ${cfg.online === 'guest' ? `<p class="small next-deal" id="wait">Waiting for ${cfg.host} to start the next game…</p>` : ''}
      <div class="row">${cfg.online === 'guest' ? '' : '<button class="btn primary" id="again">Play again</button>'}${cfg.online ? '<a class="btn ghost" role="link" tabindex="0" data-go="#online">Room</a><button class="btn ghost" id="leave">Leave</button>' : '<a class="btn ghost" role="link" tabindex="0" data-go="#">Menu</a>'}</div></div></div>`;
    dare();
    if (cfg.online) {
      overlay.querySelector('#leave').onclick = () => { handle.leaving = true; leaveRoom(); handle.destroy(); go('#online'); };
      const again = overlay.querySelector('#again');
      if (again) again.onclick = () => startRound({ dealer: game.dealer });
      return;
    }
    // The deal carries on the traditional way: game.dealer already holds who deals next (the same dealer
    // after a dealer win or a draw, otherwise the player on the right).
    overlay.querySelector('#again').onclick = () => restart(() => ({ ...cfg, dealer: game.dealer }));
  }

  // Story intro, then play.
  (async () => {
    const intro = cfg.storyGame || (stage && !cfg.resume ? { intro: stage.intro, introBy: stage.host } : null);
    if (intro?.intro) {
      await new Promise((r) => {
        overlay.innerHTML = `<div class="modal"><div class="sheet small"><div class="story-outro">${avatar(intro.introBy || 'nainai')}<p>${intro.intro}</p></div><div class="row"><button class="btn primary" id="go">Let's play</button></div></div></div>`;
        overlay.querySelector('#go').onclick = () => { closeCard(overlay); r(); };
      });
    }
    if (cfg.online) currentRoom().onNews = (seat, text) => { if (!V.dead && game.p) noteHTML(seat, text); };
    if (cfg.online === 'host') shareGame(game);
    await sleep(50);
    await game.playMatch();
    handle.over = true;
    showMatchEnd();
  })().catch((e) => console.error(e));

  const onKey = (e) => {
    if (!V.turn || !root.isConnected || e.target.closest('input,textarea')) return;
    const n = game.p[0].hand.length;
    if (e.key === 'ArrowRight') { V.sel = V.sel == null ? 0 : Math.min(n - 1, V.sel + 1); render(); }
    else if (e.key === 'ArrowLeft') { V.sel = V.sel == null ? n - 1 : Math.max(0, V.sel - 1); render(); }
    else if ((e.key === 'Enter' || e.key === ' ') && V.sel != null) { e.preventDefault(); finishTurn({ type: 'discard', tile: game.p[0].hand[V.sel] }); }
  };
  document.addEventListener('keydown', onKey);

  function unpause() {
    V.paused = false;
    V.waiters.splice(0).forEach((r) => r());
  }
  // Bonus tiles on the player cards say what they are on hover or tap.
  const unTipFlowers = wireTooltips(root, '.flowers .tile[data-t]', (el) => {
    const t = +el.dataset.t, n = ((t - 34) % 4) + 1, card = el.closest('.opp, .me');
    const seat = card?.classList.contains('me') ? 0 : [1, 2, 3].find((s) => card?.classList.contains(`opp-${POS[s]}`));
    const own = seat != null && game.p && game.seatWind(seat) === n - 1;
    return `<b>${tileName(t)}</b><p class="tip-kind">Bonus tile, number ${n}</p><p>Set aside and replaced when drawn. Worth 1 fan to a player whose seat is ${WINDS[n - 1]} (number ${n}).${own ? ' <b>This one matches its owner\'s seat.</b>' : ''}</p>`;
  });

  const handle = {
    cfg, over: false,
    leaving: false, // on the way to another page: the table stays in view while it fades
    suspend() { V.paused = !cfg.online; },
    attach(viewRoot) {
      viewRoot.appendChild(root);
      // Coming back from Rules or Words: close the pause menu and carry on.
      if (overlay.querySelector('[data-m=resume]')) overlay.innerHTML = '';
      unpause();
      render();
    },
    destroy() {
      V.dead = true;
      unwatch();
      unpause();
      game.abort();
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', primeSpeech);
      onResize.disconnect();
      unTipFlowers();
      if (!handle.leaving) root.remove();
      if (live === handle) live = null;
    },
  };
  live = handle;
  return handle;
}
