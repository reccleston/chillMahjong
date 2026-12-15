// Settings and story progress, kept in localStorage on this device only.

const KEY = 'chillMahjong.v1';
const DEFAULTS = {
  settings: { level: 'normal', speed: 'normal', length: 'one', minFan: 0, labels: true, sound: true, voice: false, voiceLang: 'yue', coach: false, bro: false },
  story: { done: {} },
  stats: { hands: 0, wins: 0, best: 0 },
};

let data;
function load() {
  if (data) return data;
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }
  for (const k of Object.keys(DEFAULTS)) data[k] = Object.assign({}, DEFAULTS[k], data[k]);
  return data;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode */ } }

export const settings = () => load().settings;
export function setSetting(k, v) { load().settings[k] = v; save(); applySettings(); }
export const story = () => load().story;
export function markChapter(id) { load().story.done[id] = true; save(); }
export function resetStory() { load().story.done = {}; save(); }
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
