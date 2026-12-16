// What players shout at the table. Mandarin calls are performed clips, one file per person in audio/calls
// (how they were made: tools/voices/README.md). Cantonese falls back to the device's own Chinese voice.

import { settings } from './store.js';
import { CAST } from './cast.js';
import { speak } from './vocab.js';
import { loadClip, playClip, mixing } from './sound.js';
import { CLIPS } from './callclips.js';

// Cantonese: 上 "seung" for a chow, 食糊 "sik wu" for a win. Mandarin: 吃 "chī" and 胡了 "hú le".
const SAY = {
  yue: { pung: '碰', chow: '上', kong: '槓', win: '食糊', zimo: '自摸', again: '再來一輪' },
  zh: { pung: '碰', chow: '吃', kong: '槓', win: '胡了', zimo: '自摸', again: '再来一轮' },
};
const url = (who) => `audio/calls/${who}.m4a`;
const last = {};

/** Get these people's voices ready, so the first call isn't late. */
export function loadCalls(people) { people.forEach((who) => CLIPS[who] && loadClip(url(who))); }

/**
 * who: a cast id, or 'girl' / 'boy' for the player. type: pung, chow, kong, win, zimo or again (opponents only).
 * asked: the player tapped a button to hear it, so it may use the device's voice even if that stops their music.
 */
export async function callOut(who, type, asked = false) {
  const lang = settings().voiceLang === 'yue' ? 'yue' : 'zh';
  const text = SAY[lang][type];
  if (!text) return;
  const takes = lang === 'zh' && CLIPS[who]?.[type];
  if (takes) {
    // Two ways of saying each call: don't repeat the one just used.
    const key = `${who}-${type}`;
    last[key] = last[key] == null ? Math.floor(Math.random() * takes.length) : (last[key] + 1) % takes.length;
    if (await playClip(url(who), ...takes[last[key]])) return;
  }
  if (mixing() && !asked) return;
  speak(text, lang, CAST[who] || { voice: who });
}
