// Sounds: a synthesized tile click and chime, and playing the spoken calls' files.

import { settings } from './store.js';

let ctx;
// The last things that happened to the sound, for Settings to show. Kept on the device, in memory only.
const events = [];
function note(what) {
  const last = events.at(-1);
  if (last && last.what === what && Date.now() - last.at < 400) return; // one tap arrives as several events
  events.push({ at: Date.now(), what });
  if (events.length > 60) events.shift();
}
/** The sound log as text, oldest first. */
export const soundLog = () => events.map((e) => `${new Date(e.at).toTimeString().slice(0, 8)} ${e.what}`).join('\n');
// After a trip to another app (to send an invite, say), an iPhone can hand the page back with audio that claims to be
// running and plays nothing. So after time away, the next tap starts a fresh one. Not when music is the
// first choice, though: each new one stops the music.
let stale = false, lastSeen = { ctx: null, at: 0, t: -1 };
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { note(document.hidden ? 'left the app' : 'came back'); if (!document.hidden) revive(); else if (!mixing()) stale = true; });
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
    const a = ctx = new C();
    // Another app's sound, a call or Siri can interrupt ours. Pick it up again without waiting for a tap.
    note('new audio');
    a.onstatechange = () => {
      note(`audio is ${a.state}`);
      if (a !== ctx) return;
      if (a.state === 'running') { hasRun = true; setYielded(false); } else if (mayAsk()) revive(); else if (a.state !== 'closed') setYielded(true);
    };
  }
  return ctx;
}

// On iOS 27.3 the game and the player's music take turns, even in the mode meant for mixing: whichever starts last stops
// the other (measured on the owner's phone, see PROJECT_LOG.md). So when music is the first choice, the game asks for the
// sound once. If another app takes it after that, the game stays quiet until the player asks for it back.
let hasRun = false, yielded = false;
const mayAsk = () => !mixing() || !hasRun;
function setYielded(v) {
  if (yielded === v) return;
  yielded = v;
  note(v ? 'another app has the sound' : 'the game has the sound');
  document.body?.classList.toggle('sound-yielded', v);
}
/** Is the game quiet because another app has the sound? */
export const soundYielded = () => yielded;
/** The player asked for the game's sound back. Call it from a tap. This stops their music. */
export function takeSoundBack() { hasRun = false; setYielded(false); stale = true; unlock(); }
// Losing the sound doesn't always change the state: it can say "running" while its clock stands still.
let clock = { ctx: null, t: -1, still: 0 };
if (typeof document !== 'undefined') {
  setInterval(() => {
    if (!ctx || document.hidden || !mixing() || !hasRun) { clock.ctx = null; return; }
    const moved = clock.ctx !== ctx || ctx.currentTime !== clock.t;
    const known = clock.ctx === ctx;
    clock = { ctx, t: ctx.currentTime, still: moved ? 0 : clock.still + 1 };
    if (clock.still >= 2) setYielded(true);
    else if (known && moved && ctx.state === 'running') setYielded(false);
  }, 1000);
}

let reviving = [];
/** Try to get interrupted audio going, now and a few times over the next seconds. */
function revive() {
  reviving.forEach(clearTimeout);
  reviving = [0, 400, 1500, 4000, 9000].map((ms) => setTimeout(() => {
    if (ctx && !document.hidden && ctx.state !== 'running' && ctx.state !== 'closed' && wanted() && mayAsk()) { note('asked to resume'); ctx.resume().catch(() => {}); }
  }, ms));
}

const wanted = () => settings().sound || settings().voice;

/** Is this a device that lets the player choose between their music and sound in silent mode? */
export const canPickMix = () => typeof navigator !== 'undefined' && !!navigator.audioSession;
function claimSession() {
  if (!canPickMix()) return;
  const want = !wanted() ? 'auto' : settings().overSilent ? 'playback' : 'ambient';
  try { if (navigator.audioSession.type !== want) { note(`mode ${want}`); navigator.audioSession.type = want; } } catch { /* older Safari */ }
}
/** Does the player's music come first? Then the device's speaking voice is out: it stops their music. */
export const mixing = () => canPickMix() && !settings().overSilent;
/** What the sound is doing, for the line in Settings. */
export const soundStatus = () => `${canPickMix() ? `mode ${navigator.audioSession.type}, session ${navigator.audioSession.state || 'unknown'}` : 'standard mode'}, sound ${yielded ? 'given to another app' : ctx ? ctx.state : 'not started'}`;
/** The sound settings changed: use them from this tap on. */
export function soundSettingsChanged() {
  const was = canPickMix() && navigator.audioSession.type;
  claimSession();
  if (!mixing() || navigator.audioSession.type !== was) { stale = true; hasRun = false; setYielded(false); }
  unlock();
}

let askedAt = 0; // when a tap last asked stopped audio to start
/** Start (or, after a call or a locked screen, restart) audio. Phones only allow this during a tap. */
function unlock(e) {
  if (e) note(`tap (${ctx ? ctx.state : 'no audio'})`);
  claimSession();
  if (!wanted()) return;
  // Start afresh if it may be dead: after time away, standing still, or still stopped since an earlier tap.
  const stuck = ctx && ctx.state !== 'running' && askedAt && Date.now() - askedAt > 700;
  if (!mayAsk() && !stale && ctx) return;
  const still = ctx && !mixing() && frozen(ctx);
  if (ctx && (stale || stuck || still)) { note(`replacing audio: ${stale ? 'been away' : stuck ? 'stuck' : 'clock stopped'}`); const old = ctx; ctx = null; voiceSrc = null; old.close().catch(() => {}); }
  stale = false;
  const a = ac();
  if (!a || a.state === 'running') { askedAt = 0; return; }
  if (!askedAt || stuck) askedAt = Date.now();
  a.resume().then(() => { if (a === ctx) askedAt = 0; }, () => {});
  const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, 22050); s.connect(a.destination); s.start(0);
}
if (typeof document !== 'undefined') {
  for (const type of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(type, unlock, { capture: true, passive: true });
}

/** Run play(context) once audio is going. If it isn't soon, skip it: late sounds would all burst out together. */
async function whenReady(play) {
  const a = ac();
  if (!a) return false;
  if (yielded) return false;
  if (a.state !== 'running') {
    if (!mayAsk()) return false;
    const ok = await Promise.race([a.resume().then(() => true, () => false), new Promise((r) => setTimeout(r, 400, false))]);
    if (!ok || a.state !== 'running') return false;
  }
  note('sound');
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
      .then((b) => new Promise((ok, no) => {
        // Decoded apart from the live audio, which may be replaced halfway through and never answer.
        const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        new C(1, 1, 44100).decodeAudioData(b, ok, no);
      }))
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
