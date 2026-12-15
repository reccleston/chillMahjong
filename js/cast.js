// The people at the Jade Kettle tea house.

import { spriteSVG } from './sprites.js';

export const CAST = {
  you: { name: 'You', cn: '你', color: '#3b6e8f' },
  nainai: { name: 'Grandma', cn: '奶', color: '#a8322a' },
  lily: { name: 'Cousin Lily', cn: '莉', color: '#7b3fa0' },
  tao: { name: 'Little Tao', cn: '淘', color: '#2f7a5f' },
  kai: { name: 'Neighbor Kai', cn: '凱', color: '#8a6d1d' },
  bao: { name: 'Uncle Bao', cn: '寶', color: '#1d6e8a' },
  wen: { name: 'Grandpa Wen', cn: '文', color: '#5a7a2a' },
  ho: { name: 'Mr. Ho', cn: '何', color: '#6b4a8a' },
  chan: { name: 'Master Chan', cn: '陳', color: '#4a6b3a' },
  yip: { name: 'Miss Yip', cn: '葉', color: '#8a3b5a' },
  ng: { name: 'Old Ng', cn: '吳', color: '#5b5f6e' },
  mei: { name: 'Auntie Mei', cn: '梅', color: '#b03a6a' },
  fong: { name: 'Auntie Fong', cn: '芳', color: '#b5651d' },
  lan: { name: 'Auntie Lan', cn: '蘭', color: '#2b5c9e' },
  xiongdi: { name: 'Xiōngdì', cn: '兄', color: '#c0392b' },
};

/** Opponents for each difficulty, seated right, across, left. */
export const TABLES = {
  easy: ['lily', 'tao', 'kai'],
  normal: ['bao', 'wen', 'ho'],
  hard: ['chan', 'yip', 'ng'],
  auntie: ['mei', 'fong', 'lan'],
};

/** Xiōngdì 兄弟, "bro": can join any table, taking one of the three seats. */
export const BRO = 'xiongdi';

/** The three opponents (right, across, left), in a fresh random order each new game. */
export function tableFor(level, bro, rnd = Math.random) {
  const t = TABLES[level].slice();
  if (bro) t.splice(Math.floor(rnd() * 3), 1); // Bro takes a random regular's place
  const seats = bro ? [...t, BRO] : t;
  for (let i = seats.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [seats[i], seats[j]] = [seats[j], seats[i]];
  }
  return seats;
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
