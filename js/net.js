// Connecting devices for online games. There's no game server: every guest is connected to the host.
//
// The best route is a direct one, browser to browser over WebRTC. Networks don't always allow that (mobile data often
// doesn't), so the same messages can also go through a free public relay. A phone that changes network, from Wi-Fi to
// mobile data say, loses its route; the guest notices within seconds and opens a new one while the game waits.
//
// Devices find each other with a few short messages sent through ntfy.sh and two public MQTT brokers at once, so one
// being down doesn't matter. Everything sent through any of them is encrypted with a key made from the room code.
//
// For testing: ?signal=local swaps messages between tabs of one browser instead, and &direct=off skips WebRTC.

import { openBroker } from './broker.js';

const RELAY = 'https://ntfy.sh';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const flags = new URLSearchParams(location.search);
const LOCAL = flags.get('signal') === 'local', NO_DIRECT = flags.get('direct') === 'off';

const PING = 2000; // each side says it's there this often
const QUIET = 6500; // this long without hearing anything: look for another route
const LOST = 15000; // and this long: the route is gone

export const CODE_LEN = 5;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1: they're easy to mix up
const pick = (n, from) => [...crypto.getRandomValues(new Uint32Array(n))].map((x) => from[x % from.length]).join('');
export const randomCode = () => pick(CODE_LEN, LETTERS);
export const randomId = () => pick(16, LETTERS);
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);

/** Online play needs WebRTC and encryption, which browsers only offer on https pages (and localhost). */
export const canGoOnline = () => typeof RTCPeerConnection !== 'undefined' && !!window.crypto?.subtle;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// The device changed network or the app came back to the front: check the routes now rather than waiting.
const shaky = new Set();
const shake = () => shaky.forEach((fn) => fn());
addEventListener('online', shake);
navigator.connection?.addEventListener?.('change', shake);
document.addEventListener('visibilitychange', () => { if (!document.hidden) shake(); });

// ------------------------------------------------------------ finding each other

/**
 * A private channel for everyone who knows the code. onMsg gets each message meant for `me`.
 * send(msg, how): 'all' uses every service, 'broker' leaves out ntfy, which limits how much each person may send.
 */
async function openSignal(code, me, isHost, onMsg, onState = () => {}) {
  const te = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('chillMahjong room'), iterations: 200000 }, base, 384));
  const topic = `chillmj-${[...bits.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  const key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
  // On the brokers each guest has a topic of their own, so nobody is sent messages meant for someone else.
  const box = (to) => `${topic}/${to || 'host'}`;

  let closed = false, ws = null, bc = null, wsUp = false, wsOpened = 0, retry = null, up = () => {};
  const ready = new Promise((r) => { up = r; });

  const parts = new Map(), seen = new Set();
  let reading = Promise.resolve(), writing = Promise.resolve(); // one at a time, so messages stay in order
  function receive(text) {
    // id.index.count.data: ntfy takes at most 4 KB at a time, so there long messages come in pieces.
    const [id, i, n, data] = String(text).split('.');
    if (!data || seen.has(id) || !(+n >= 1 && +n <= 8) || !(+i >= 0 && +i < +n)) return;
    const got = parts.get(id) || [];
    got[+i] = data; parts.set(id, got);
    if (Object.keys(got).length < +n) return;
    parts.delete(id); seen.add(id); // the same message also arrives by the other services
    if (seen.size > 600) seen.delete(seen.values().next().value);
    reading = reading.then(async () => {
      try {
        const raw = Uint8Array.from(atob(got.join('')), (c) => c.charCodeAt(0));
        const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12))));
        if (!closed && msg.from !== me && (!msg.to || msg.to === me)) onMsg(msg);
      } catch { /* not one of ours */ }
    });
  }

  let brokers = [];
  const state = () => { const ok = !!bc || wsUp || brokers.some((b) => b.up); if (ok) up(); onState(ok ? 'up' : 'down'); };
  function connect() {
    if (closed) return;
    clearTimeout(retry);
    if (ws) { ws.onopen = ws.onmessage = ws.onclose = null; ws.close(); }
    wsUp = false; wsOpened = Date.now();
    ws = new WebSocket(`${RELAY.replace('https', 'wss')}/${topic}/ws`);
    ws.onopen = () => { wsUp = true; state(); };
    ws.onmessage = (e) => { try { const m = JSON.parse(e.data); if (m.event === 'message') receive(m.message); } catch { /* ignore */ } };
    ws.onclose = () => { wsUp = false; state(); retry = setTimeout(connect, 4000); };
  }
  if (LOCAL) { bc = new BroadcastChannel(topic); bc.onmessage = (e) => receive(e.data); state(); } else {
    connect();
    brokers = BROKERS.map((u) => openBroker(u, box(isHost ? null : me), receive, () => state()));
  }
  const sig = {
    get relay() { return !!bc || brokers.some((b) => b.up); },
    send(msg, how = 'all') {
      writing = writing.then(async () => {
        if (closed) return;
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify({ ...msg, from: me }))));
        let bin = '';
        for (const b of iv) bin += String.fromCharCode(b);
        for (const b of ct) bin += String.fromCharCode(b);
        const b64 = btoa(bin), id = pick(10, LETTERS);
        if (bc) { bc.postMessage(`${id}.0.1.${b64}`); return; }
        brokers.forEach((b) => b.send(box(isHost ? msg.to : null), `${id}.0.1.${b64}`));
        if (how !== 'all') return;
        const n = Math.ceil(b64.length / 3800);
        for (let i = 0; i < n; i++) fetch(`${RELAY}/${topic}?cache=no&firebase=no`, { method: 'POST', body: `${id}.${i}.${n}.${b64.slice(i * 3800, (i + 1) * 3800)}` }).catch(() => {});
      }).catch(() => {});
    },
    /** The network may have changed under us: replace any line that's gone dead. */
    check() {
      if (closed || bc) return;
      brokers.forEach((b) => b.check());
      if (Date.now() - wsOpened > 8000) connect(); // ntfy gives no way to ask, so start afresh
    },
    close() {
      writing.then(() => { // let a last goodbye out first
        closed = true; shaky.delete(sig.check); clearTimeout(retry);
        if (ws) { ws.onopen = ws.onmessage = ws.onclose = null; ws.close(); }
        brokers.forEach((b) => b.close());
        if (bc) bc.close();
      });
    },
  };
  shaky.add(sig.check);
  await Promise.race([ready, wait(8000)]);
  return sig;
}

// ------------------------------------------------------------ one connection

/**
 * A connection, whatever route it takes: JSON messages, and a heartbeat that notices silence.
 * onquiet runs when it goes silent, onback if it recovers, onclose once it's gone.
 */
function makePeer(route, transmit, shut) {
  let heard = Date.now(), ticked = Date.now(), quiet = false, early = [];
  const peer = {
    route, onmsg: null, onclose: () => {}, onquiet: () => {}, onback: () => {}, closed: false,
    get silence() { return Date.now() - heard; },
    send(msg) { if (!peer.closed) transmit(msg); },
    close() { if (!peer.closed) { peer.closed = true; clearInterval(beat); shaky.delete(nudge); shut(); } },
    /** Hand over anything that came before onmsg was set. */
    flush() { const q = early; early = []; q.forEach((m) => peer.onmsg(m)); },
    take(msg) {
      if (peer.closed) return;
      heard = Date.now();
      if (quiet) { quiet = false; peer.onback(); }
      const m = clean(msg);
      if (!m || m.t === 'ping') return;
      if (peer.onmsg && !early.length) peer.onmsg(m); else early.push(m);
    },
    lost() { if (!peer.closed) { peer.close(); peer.onclose(); } },
  };
  // Don't wait out the full silence when there's a reason to doubt the line.
  const nudge = () => { heard = Math.min(heard, Date.now() - (QUIET - PING - 1000)); peer.send({ t: 'ping' }); };
  shaky.add(nudge); peer.nudge = nudge;
  const beat = setInterval(() => {
    const now = Date.now();
    if (now - ticked > 7000) heard = Math.max(heard, now - QUIET); // this device was asleep, so give them a moment
    ticked = now;
    peer.send({ t: 'ping' });
    if (now - heard >= LOST) peer.lost();
    else if (now - heard >= QUIET && !quiet) { quiet = true; peer.onquiet(); }
  }, PING);
  return peer;
}

function directPeer(pc, dc) {
  const peer = makePeer('direct', (m) => { try { if (dc.readyState === 'open') dc.send(JSON.stringify(m)); } catch { /* closing */ } }, () => setTimeout(() => pc.close(), 300));
  dc.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } peer.take(m); };
  dc.onclose = peer.lost;
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'disconnected') peer.nudge();
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') peer.lost();
  };
  return peer;
}

/**
 * The same thing through the relays. They drop messages when many come at once, so here messages are numbered, sent in
 * bundles a few times a second, and sent again until the other side says it has them.
 */
const BUNDLE = 250, RESEND = 1200;
function relayPeer(sig, to, nonce, shut = () => {}) {
  let out = 0, next = 0, sent = 0, due = null, box = [];
  const held = new Map();
  const flush = () => {
    due = null; sent = Date.now();
    const x = [];
    let size = 0;
    for (const b of box) {
      if (b.at && sent - b.at < RESEND) continue;
      size += b.size;
      if (x.length && size > 40000) break;
      b.at = sent; x.push([b.q, b.m]);
    }
    sig.send({ t: 'd', to, nonce, a: next, x }, 'broker');
  };
  const soon = () => { due ||= setTimeout(flush, Math.max(0, sent + BUNDLE - Date.now())); };
  const again = setInterval(() => { if (box.some((b) => b.at && Date.now() - b.at >= RESEND)) soon(); }, 400);
  const peer = makePeer('relay', (m) => {
    if (m.t !== 'ping') box.push({ q: out++, m, at: 0, size: JSON.stringify(m).length });
    if (box.length > 400) setTimeout(peer.lost); else soon();
  }, () => { clearInterval(again); clearTimeout(due); if (box.some((b) => !b.at)) flush(); shut(); });
  peer.packet = (d) => {
    box = box.filter((b) => b.q >= d.a);
    peer.take({ t: 'ping' });
    if (!Array.isArray(d.x) || !d.x.length) return;
    for (const [q, m] of d.x) if (q >= next && q < next + 500) held.set(q, m);
    while (held.has(next)) { const m = held.get(next); held.delete(next++); peer.take(m); }
    if (!peer.closed) soon(); // say what has arrived
  };
  return peer;
}

/** What friends send ends up on the page, so take out anything that could act as HTML. */
function clean(v, depth = 0) {
  if (depth > 12) return null;
  if (typeof v === 'string') return v.slice(0, 400).replace(/[<>&]/g, '').replace(/"/g, '”');
  if (Array.isArray(v)) return v.slice(0, 200).map((x) => clean(x, depth + 1));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x, depth + 1)]));
  return v;
}

/** Wait until the browser knows its own addresses, so one message can carry them all. */
async function describe(pc) {
  if (pc.iceGatheringState !== 'complete') {
    await Promise.race([new Promise((r) => pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && r())), wait(2500)]);
  }
  return pc.localDescription.sdp.split('\r\n').filter((l) => !/^a=candidate.* tcp /i.test(l)).join('\r\n');
}

// ------------------------------------------------------------ host and guest

/**
 * Open a room. check(id, info) returns null to let someone in, 'hold' to have them keep trying, or why they can't come
 * in. onPeer(id, peer, info) hands over each new connection.
 */
export async function hostRoom(code, { id, check, onPeer, onState }) {
  const tries = new Map();
  const sig = await openSignal(code, id, true, async (m) => {
    const t = tries.get(m.from);
    if (m.t === 'd') { if (t?.nonce === m.nonce) t.peer?.packet?.(m); return; }
    if (m.t === 'hello') {
      const info = { name: String(m.name || ''), inst: String(m.inst || '') };
      const why = check(m.from, info);
      if (why === 'hold') return;
      if (why) { sig.send({ t: 'no', to: m.from, nonce: m.nonce, why }); return; }
      if (t && t.nonce === m.nonce) { if (t.offer && !t.peer) sig.send(t.offer); return; }
      if (t && !t.peer) t.pc?.close();
      const now = { nonce: m.nonce, pc: null, offer: null, peer: null };
      tries.set(m.from, now);
      if (m.relay && sig.relay) {
        now.peer = relayPeer(sig, m.from, m.nonce);
        now.peer.send({ t: 'ping' });
        onPeer(m.from, now.peer, info); now.peer.flush();
        return;
      }
      const pc = now.pc = new RTCPeerConnection({ iceServers: ICE });
      const dc = pc.createDataChannel('mahjong');
      dc.onopen = () => { if (tries.get(m.from) !== now) { pc.close(); return; } now.peer = directPeer(pc, dc); onPeer(m.from, now.peer, info); now.peer.flush(); };
      await pc.setLocalDescription(await pc.createOffer());
      now.offer = { t: 'offer', to: m.from, nonce: m.nonce, sdp: await describe(pc) };
      sig.send(now.offer);
    } else if (m.t === 'answer' && t && t.nonce === m.nonce && t.pc?.signalingState === 'have-local-offer') {
      await t.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
    }
  }, onState);
  return { check: sig.check, close() { tries.forEach((t) => { if (!t.peer) t.pc?.close(); }); sig.close(); } };
}

/**
 * Join a room, or get back into one (again: true, which tries for longer and goes by relay first because it's quicker).
 * Calls onState('looking' | 'waiting' | 'connecting'), then onPeer(peer) once or onFail(reason) once.
 * Reasons: 'nobody' (no host answered), 'blocked' (found, but no route works), or the host's own words.
 */
export function joinRoom(code, { id, info, again = false, onState, onPeer, onFail }) {
  let stop = false, sig = null, hear = () => {};
  const until = Date.now() + (again ? 10 * 60000 : 75000);
  (async () => {
    sig = await openSignal(code, id, false, (m) => hear(m));
    // The brokers take a second longer than ntfy to answer, and getting back in quickly depends on them.
    for (let i = 0; again && !sig.relay && !stop && i < 30; i++) await wait(100);
    if (stop) { sig.close(); return; }
    let quiet = 0, found = 0, fails = 0;
    for (let n = 0; !stop; n++) {
      if (Date.now() > until) return end(found ? 'blocked' : 'nobody');
      onState(quiet > 1 ? 'waiting' : 'looking');
      const relay = sig.relay && (NO_DIRECT || (again ? n % 3 !== 2 : fails % 2 === 1));
      const nonce = pick(8, LETTERS);
      let link = null, reply;
      const first = new Promise((r) => { reply = r; });
      hear = (m) => {
        if (m.nonce !== nonce) return;
        if (m.t === 'd') { link ||= relayPeer(sig, m.from, nonce, () => sig.close()); link.packet(m); reply(m); } else if (m.t === 'offer' || m.t === 'no') reply(m);
      };
      // ntfy only takes so many messages a day, so after the first few tries mostly use the brokers.
      sig.send({ t: 'hello', nonce, relay, ...info }, !sig.relay || n < 4 || n % 6 === 0 ? 'all' : 'broker');
      const m = await Promise.race([first, wait(n < 8 ? 4000 : n < 20 ? 8000 : 15000)]);
      if (stop) { link?.close(); return; }
      if (!m) { quiet++; if (quiet % 3 === 0) sig.check(); continue; }
      found++;
      if (m.t === 'no') return end(String(m.why).slice(0, 120).replace(/[<>&"]/g, ''));
      if (m.t === 'd') { stop = true; onPeer(link); link.flush(); return; } // the relay stays open for as long as it's used
      onState('connecting');
      if (NO_DIRECT) { fails++; continue; }
      const pc = new RTCPeerConnection({ iceServers: ICE });
      const opened = new Promise((r) => {
        pc.ondatachannel = (e) => { const dc = e.channel; if (dc.readyState === 'open') r(dc); else dc.onopen = () => r(dc); };
        pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') r(null); };
      });
      try {
        await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        sig.send({ t: 'answer', to: m.from, nonce, sdp: await describe(pc) });
      } catch { /* try again below */ }
      const dc = await Promise.race([opened, wait(9000)]);
      if (stop) { pc.close(); return; }
      if (dc) { stop = true; sig.close(); const p = directPeer(pc, dc); onPeer(p); p.flush(); return; }
      pc.close();
      fails++;
    }
  })().catch(() => end('nobody'));
  function end(why) { if (stop) return; stop = true; sig?.close(); onFail(why); }
  return { cancel() { if (!stop) { stop = true; sig?.close(); } } };
}
