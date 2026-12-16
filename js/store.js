// Settings and story progress, kept in localStorage on this device only.

const KEY = 'chillMahjong.v1';
/** The Climb (js/climb.js): the length is fixed for the run; match holds the score between hands. */
export const freshClimb = () => ({ length: null, table: 0, tries: 0, setup: null, match: null, done: false });
const DEFAULTS = {
  settings: { level: 'normal', speed: 'normal', length: 'one', minFan: 0, labels: true, sound: true, voice: true, overSilent: false, voiceLang: 'zh', myVoice: 'girl', clips: true, coach: false, onlineName: '', onlineChar: 'lily' },
  story: { done: {} },
  stats: { hands: 0, wins: 0, best: 0 },
  climb: freshClimb(),
};

let data;
function load() {
  if (data) return data;
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }
  // Spoken calls used to be off by default. Now that each character has a voice, turn them on once for
  // players who keep sound on; switching them off in Settings sticks after that.
  if (data.settings && !data.settings.myVoice) data.settings.voice = data.settings.sound !== false;
  // The performed calls (audio/calls) are Mandarin, so move everyone over once; Cantonese can be picked again.
  if (data.settings && !data.settings.clips) {
    Object.assign(data.settings, { clips: true, voiceLang: 'zh' });
    if (!['girl', 'boy'].includes(data.settings.myVoice)) data.settings.myVoice = 'girl';
  }
  for (const k of Object.keys(DEFAULTS)) data[k] = Object.assign({}, DEFAULTS[k], data[k]);
  return data;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ } }

export const settings = () => load().settings;
export function setSetting(k, v) { load().settings[k] = v; save(); applySettings(); }
export const story = () => load().story;
export function markChapter(id) { load().story.done[id] = true; save(); }
export function resetStory() { load().story.done = {}; save(); }
export const climb = () => load().climb;
export const saveClimb = () => save();
export const stats = () => load().stats;
export function recordHand(won, fan) {
  const s = load().stats;
  s.hands++;
  if (won) { s.wins++; s.best = Math.max(s.best, fan); }
  save();
}

export function applySettings() {
  document.body.classList.toggle('labels', !!settings().labels);
}
