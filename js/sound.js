// Sounds: a synthesized tile click and chime, and playing the spoken calls' files.

import { settings } from './store.js';

let ctx;
// After a trip to another app (to send an invite, say), an iPhone can hand the page back with audio that claims to be
// running and plays nothing. So after time away, the next tap starts a fresh one.
let stale = false, lastSeen = { ctx: null, at: 0, t: -1 };
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden) stale = true; });
  addEventListener('pageshow', (e) => { if (e.persisted) stale = true; });
}
/** Is the audio clock standing still although it says it's running? */
function frozen(a) {
  const now = performance.now(), was = lastSeen;
  if (was.ctx !== a || now - was.at > 250) lastSeen = { ctx: a, at: now, t: a.currentTime };
  return a.state === 'running' && was.ctx === a && now - was.at > 250 && a.currentTime === was.t;
}
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  return ctx;
}

// iPhones mute web sounds while the silent switch is on, unless the page says it's playing media. That also pauses
// other apps' music, so only ask for it while the game's sounds are on.
function claimSession() {
  if (!navigator.audioSession) return;
  const want = settings().sound || settings().voice ? 'playback' : 'auto';
  try { if (navigator.audioSession.type !== want) navigator.audioSession.type = want; } catch { /* older Safari */ }
}

/** Start (or, after a call or a locked screen, restart) audio. Phones only allow this during a tap. */
function unlock() {
  claimSession();
  if (!settings().sound && !settings().voice) return;
  if (ctx && (stale || frozen(ctx))) { ctx.close().catch(() => {}); ctx = null; voiceSrc = null; }
  stale = false;
  const a = ac();
  if (!a || a.state === 'running') return;
  a.resume().catch(() => {});
  const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0);
}
if (typeof document !== 'undefined') {
  for (const type of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(type, unlock, { capture: true, passive: true });
}

/** Run play(context) once audio is going. If it isn't soon, skip it: late sounds would all burst out together. */
async function whenReady(play) {
  const a = ac();
  if (!a) return false;
  if (a.state !== 'running') {
    const ok = await Promise.race([a.resume().then(() => true, () => false), new Promise((r) => setTimeout(r, 400, false))]);
    if (!ok || a.state !== 'running') return false;
  }
  play(a);
  return true;
}

// Sounds only play in the tab the player is looking at.
const quiet = () => !settings().sound || document.hidden;

const buffers = new Map();
/** Fetch and decode a sound file once. Resolves to null if it can't be played. */
export function loadClip(url) {
  if (!buffers.has(url)) {
    buffers.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, no) => { const a = ac(); if (!a) no(new Error('no audio')); else a.decodeAudioData(b, ok, no); }))
      .catch(() => { buffers.delete(url); return null; }));
  }
  return buffers.get(url);
}
let voiceSrc = null;
/** Play part of a sound file (seconds), cutting off the clip before it. Resolves to false if the file is unusable. */
export async function playClip(url, start, length) {
  if (document.hidden) return true;
  const buf = await loadClip(url);
  if (!buf) return false;
  await whenReady((a) => {
    try { voiceSrc?.stop(); } catch { /* already over */ }
    const src = a.createBufferSource(); src.buffer = buf;
    const g = a.createGain(); g.gain.value = 0.9;
    src.connect(g).connect(a.destination);
    src.start(0, start, length);
    voiceSrc = src;
  });
  return true;
}

export function clack(strength = 1) {
  if (!quiet()) whenReady((a) => playClack(a, strength));
}
function playClack(a, strength) {
  const t = a.currentTime;
  const len = 0.06;
  const buf = a.createBuffer(1, Math.floor(a.sampleRate * len), a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
  const src = a.createBufferSource(); src.buffer = buf;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400 + Math.random() * 600; bp.Q.value = 3;
  const g = a.createGain(); g.gain.value = 0.5 * strength;
  src.connect(bp).connect(g).connect(a.destination);
  src.start(t);
}

export function chime(notes = [659, 784, 988]) {
  if (!quiet()) whenReady((a) => playChime(a, notes));
}
function playChime(a, notes) {
  notes.forEach((f, i) => {
    const t = a.currentTime + i * 0.12;
    const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = a.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.3);
  });
}
