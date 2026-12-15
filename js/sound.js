// Small synthesized sounds: a tile click and a soft chime. No audio files.

import { settings } from './store.js';

let ctx;
function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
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
/** Play part of a sound file (seconds), cutting off the clip before it. Resolves to false if it couldn't play. */
export async function playClip(url, start, length) {
  if (document.hidden) return true;
  const buf = await loadClip(url);
  const a = ac();
  if (!buf || !a) return false;
  try { voiceSrc?.stop(); } catch { /* already over */ }
  const src = a.createBufferSource(); src.buffer = buf;
  const g = a.createGain(); g.gain.value = 0.9;
  src.connect(g).connect(a.destination);
  src.start(0, start, length);
  voiceSrc = src;
  return true;
}

export function clack(strength = 1) {
  if (quiet()) return;
  const a = ac(); if (!a) return;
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
  if (quiet()) return;
  const a = ac(); if (!a) return;
  notes.forEach((f, i) => {
    const t = a.currentTime + i * 0.12;
    const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f;
    const g = a.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1.3);
  });
}
