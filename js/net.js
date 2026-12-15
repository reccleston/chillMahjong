// Connecting devices for online games. There's no game server: the browsers talk straight to each other over WebRTC,
// and every guest is connected to the host.
//
// To find each other they first swap a few short messages through ntfy.sh, a free public relay. Those messages hold
// network addresses, so they're encrypted with a key made from the room code, and the relay is asked not to store them.
// Open the page with ?signal=local to swap them between tabs of one browser instead (for testing).

const RELAY = 'https://ntfy.sh';
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const LOCAL = new URLSearchParams(location.search).get('signal') === 'local';

export const CODE_LEN = 5;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1: they're easy to mix up
const pick = (n, from) => [...crypto.getRandomValues(new Uint32Array(n))].map((x) => from[x % from.length]).join('');
export const randomCode = () => pick(CODE_LEN, LETTERS);
export const randomId = () => pick(16, LETTERS);
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);

/** Online play needs WebRTC and encryption, which browsers only offer on https pages (and localhost). */
export const canGoOnline = () => typeof RTCPeerConnection !== 'undefined' && !!window.crypto?.subtle;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------ finding each other

/** A private channel for everyone who knows the code. onMsg gets each message; send() publishes one. */
async function openSignal(code, me, onMsg, onState = () => {}) {
  const te = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', te.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('chillMahjong room'), iterations: 200000 }, base, 384));
  const topic = `chillmj-${[...bits.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('')}`;
  const key = await crypto.subtle.importKey('raw', bits.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);

  const parts = new Map();
  async function receive(text) {
    // id.index.count.data: the relay takes at most 4 KB at a time, so long messages come in pieces.
    const [id, i, n, data] = String(text).split('.');
    if (!data || !(+n >= 1 && +n <= 8)) return;
    const got = parts.get(id) || [];
    got[+i] = data; parts.set(id, got);
    if (Object.keys(got).length < +n) return;
    parts.delete(id);
    try {
      const raw = Uint8Array.from(atob(got.join('')), (c) => c.charCodeAt(0));
      const msg = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, key, raw.slice(12))));
      if (!closed && msg.from !== me && (!msg.to || msg.to === me)) onMsg(msg);
    } catch { /* not one of ours */ }
  }

  let closed = false, ws = null, bc = null, up = () => {};
  const ready = new Promise((r) => { up = r; });
  function connect() {
    if (closed) return;
    ws = new WebSocket(`${RELAY.replace('https', 'wss')}/${topic}/ws`);
    ws.onopen = () => { onState('up'); up(); };
    ws.onmessage = (e) => { try { const m = JSON.parse(e.data); if (m.event === 'message') receive(m.message); } catch { /* ignore */ } };
    ws.onclose = () => { if (!closed) { onState('down'); setTimeout(connect, 3000); } };
  }
  // Phones cut the line while the app is in the background: reconnect as soon as it's back.
  const onShow = () => { if (!document.hidden && ws && ws.readyState > 1) connect(); };
  if (LOCAL) { bc = new BroadcastChannel(topic); bc.onmessage = (e) => receive(e.data); up(); } else { connect(); document.addEventListener('visibilitychange', onShow); }
  await Promise.race([ready, wait(8000)]);

  return {
    async send(msg) {
      if (closed) return;
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify({ ...msg, from: me }))));
      const b64 = btoa(String.fromCharCode(...iv, ...ct));
      const id = pick(6, LETTERS), n = Math.ceil(b64.length / 3800);
      for (let i = 0; i < n; i++) {
        const text = `${id}.${i}.${n}.${b64.slice(i * 3800, (i + 1) * 3800)}`;
        if (bc) bc.postMessage(text);
        else await fetch(`${RELAY}/${topic}?cache=no&firebase=no`, { method: 'POST', body: text }).catch(() => onState('down'));
      }
    },
    close() {
      closed = true;
      document.removeEventListener('visibilitychange', onShow);
      if (ws) { ws.onclose = null; ws.close(); }
      if (bc) bc.close();
    },
  };
}

// ------------------------------------------------------------ one connection

/** Wraps an open data channel: JSON messages, plus a heartbeat that notices when the other side has gone quiet. */
function makePeer(pc, dc) {
  const peer = {
    onmsg: () => {}, onclose: () => {}, closed: false,
    send(msg) { try { if (dc.readyState === 'open') dc.send(JSON.stringify(msg)); } catch { /* closing */ } },
    close() { if (!this.closed) { this.closed = true; clearInterval(beat); setTimeout(() => pc.close(), 300); } },
  };
  const lost = () => { if (!peer.closed) { peer.close(); peer.onclose(); } };
  let heard = Date.now(), ticked = Date.now();
  const beat = setInterval(() => {
    const now = Date.now();
    if (now - ticked > 7000) heard = now; // this device was asleep, so the silence isn't their fault
    ticked = now;
    if (now - heard > 14000) lost(); else peer.send({ t: 'ping' });
  }, 3000);
  dc.onmessage = (e) => {
    heard = Date.now();
    let m; try { m = clean(JSON.parse(e.data)); } catch { return; }
    if (m && m.t !== 'ping' && !peer.closed) peer.onmsg(m);
  };
  dc.onclose = lost;
  pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') lost(); };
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

/** Open a room. check(id) says why someone can't come in (or null); onPeer(id, peer) hands over each new connection. */
export async function hostRoom(code, { id, check, onPeer, onState }) {
  const tries = new Map();
  const sig = await openSignal(code, id, async (m) => {
    if (m.t === 'hello') {
      const why = check(m.from);
      if (why) return sig.send({ t: 'no', to: m.from, nonce: m.nonce, why });
      const old = tries.get(m.from);
      if (old && old.nonce === m.nonce) { if (old.offer && !old.open) sig.send(old.offer); return; }
      if (old && !old.open) old.pc.close();
      const pc = new RTCPeerConnection({ iceServers: ICE });
      const dc = pc.createDataChannel('mahjong');
      const t = { pc, nonce: m.nonce, offer: null, open: false };
      tries.set(m.from, t);
      dc.onopen = () => { t.open = true; onPeer(m.from, makePeer(pc, dc)); };
      await pc.setLocalDescription(await pc.createOffer());
      t.offer = { t: 'offer', to: m.from, nonce: m.nonce, sdp: await describe(pc) };
      sig.send(t.offer);
    } else if (m.t === 'answer') {
      const t = tries.get(m.from);
      if (t && t.nonce === m.nonce && t.pc.signalingState === 'have-local-offer') await t.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(() => {});
    }
  }, onState);
  return { close() { sig.close(); tries.forEach((t) => { if (!t.open) t.pc.close(); }); } };
}

/**
 * Join a room. Calls onState('looking' | 'connecting'), then onPeer(peer) once or onFail(reason) once.
 * Reasons: 'nobody' (no host answered), 'blocked' (found, but the networks won't connect), or the host's own words.
 */
export function joinRoom(code, { id, onState, onPeer, onFail, patience = 15 }) {
  let stop = false, sig = null, hear = () => {};
  const inbox = (nonce, ms) => new Promise((r) => {
    const t = setTimeout(r, ms, null);
    hear = (m) => { if (m.nonce === nonce && (m.t === 'offer' || m.t === 'no')) { clearTimeout(t); r(m); } };
  });
  (async () => {
    sig = await openSignal(code, id, (m) => hear(m));
    let quiet = 0, failed = 0, nonce = pick(8, LETTERS);
    while (!stop) {
      onState(quiet ? 'waiting' : 'looking');
      const reply = inbox(nonce, 6000);
      sig.send({ t: 'hello', nonce });
      const m = await reply;
      if (stop) return;
      if (!m) { if (++quiet >= patience) return end('nobody'); continue; }
      if (m.t === 'no') return end(String(m.why).slice(0, 120).replace(/[<>&"]/g, ''));
      onState('connecting');
      const pc = new RTCPeerConnection({ iceServers: ICE });
      const opened = new Promise((r) => { pc.ondatachannel = (e) => { const dc = e.channel; if (dc.readyState === 'open') r(dc); else dc.onopen = () => r(dc); }; });
      try {
        await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        sig.send({ t: 'answer', to: m.from, nonce, sdp: await describe(pc) });
      } catch { /* try again below */ }
      const dc = await Promise.race([opened, wait(15000)]);
      if (stop) { pc.close(); return; }
      if (dc) { sig.close(); stop = true; onPeer(makePeer(pc, dc)); return; }
      pc.close();
      if (++failed >= 3) return end('blocked');
      nonce = pick(8, LETTERS);
    }
  })().catch(() => end('nobody'));
  function end(why) { if (stop) return; stop = true; sig?.close(); onFail(why); }
  return { cancel() { stop = true; sig?.close(); } };
}
