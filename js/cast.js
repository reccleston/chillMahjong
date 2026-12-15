// The people at the Jade Kettle tea house.

import { spriteSVG } from './sprites.js';

// voice and pitch: how each person sounds when calls are spoken aloud.
export const CAST = {
  you: { name: 'You', cn: '你', color: '#3b6e8f' },
  nainai: { name: 'Grandma', cn: '奶', color: '#a8322a', voice: 'girl', pitch: 0.9 },
  lily: { name: 'Cousin Lily', cn: '莉', color: '#7b3fa0', voice: 'girl', pitch: 1.12 },
  tao: { name: 'Little Tao', cn: '淘', color: '#2f7a5f', voice: 'boy', pitch: 1.35 },
  kai: { name: 'Neighbor Kai', cn: '凱', color: '#8a6d1d', voice: 'boy', pitch: 1.05 },
  bao: { name: 'Uncle Bao', cn: '寶', color: '#1d6e8a', voice: 'boy', pitch: 0.9 },
  wen: { name: 'Grandpa Wen', cn: '文', color: '#5a7a2a', voice: 'boy', pitch: 0.78 },
  ho: { name: 'Mr. Ho', cn: '何', color: '#6b4a8a', voice: 'boy', pitch: 0.95 },
  chan: { name: 'Master Chan', cn: '陳', color: '#4a6b3a', voice: 'boy', pitch: 0.85 },
  yip: { name: 'Miss Yip', cn: '葉', color: '#8a3b5a', voice: 'girl', pitch: 1.05 },
  ng: { name: 'Old Ng', cn: '吳', color: '#5b5f6e', voice: 'boy', pitch: 0.75 },
  mei: { name: 'Auntie Mei', cn: '梅', color: '#b03a6a', voice: 'girl', pitch: 1 },
  fong: { name: 'Auntie Fong', cn: '芳', color: '#b5651d', voice: 'girl', pitch: 0.93 },
  lan: { name: 'Auntie Lan', cn: '蘭', color: '#2b5c9e', voice: 'girl', pitch: 0.88 },
  xiongdi: { name: 'Xiōngdì', cn: '兄', color: '#c0392b', voice: 'boy', pitch: 1 },
};

/** Xiōngdì 兄弟, "bro": plays his own pung-loving way, whatever the difficulty. */
export const BRO = 'xiongdi';

/** Everyone who can sit down against you. The difficulty decides how well they play. */
export const OPPONENTS = ['lily', 'tao', 'kai', 'bao', 'wen', 'ho', 'chan', 'yip', 'ng', 'mei', 'fong', 'lan', BRO];

/** Three different opponents (right, across, left), picked at random for each new game. */
export function tableFor(rnd = Math.random) {
  const pool = OPPONENTS.slice();
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

/** Things Xiōngdì shouts when he calls. */
export const BRO_LINES = {
  chill: ['Not feeling the pungs this hand, bro. Playing it smart.', 'Big brain mode, bro.', 'Runs this time. Don\'t get used to it.'],
  pung: ['碰! Let\'s gooo!', '碰! Bro, that\'s mine.', '碰! Pungs only, bro.', '碰! Three of a kind, baby!'],
  kong: ['槓! FOUR of them, bro!', '槓! Did you see that?!', '槓! Built different.'],
  chow: ['上... fine, one chow. Don\'t tell anyone.'],
  win: ['食糊! GG, bro!', '食糊! Too easy.', '食糊! Pungs never let me down.'],
  zimo: ['自摸! Drew it MYSELF, bro!', '自摸! Called it.'],
  lose: ['Bro... how?', 'Respect. Run it back.', 'Nice one, 兄弟.'],
};

export function avatar(id, cls = '') {
  const c = CAST[id] || CAST.you;
  return `<span class="avatar px ${cls}" style="--av:${c.color}" title="${c.name} ${c.cn}" aria-hidden="true">${spriteSVG(id in CAST ? id : 'you', c.color)}</span>`;
}
