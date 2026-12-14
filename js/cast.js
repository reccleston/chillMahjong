// The people at the Jade Kettle tea house.

export const CAST = {
  you: { name: 'You', cn: '你', color: '#3b6e8f' },
  nainai: { name: 'Grandma', cn: '奶', color: '#a8322a' },
  lily: { name: 'Cousin Lily', cn: '莉', color: '#7b3fa0' },
  tao: { name: 'Little Tao', cn: '淘', color: '#2f7a5f' },
  kai: { name: 'Neighbor Kai', cn: '凱', color: '#8a6d1d' },
  bao: { name: 'Uncle Bao', cn: '寶', color: '#1d6e8a' },
  wen: { name: 'Grandpa Wen', cn: '文', color: '#5a7a2a' },
  ho: { name: 'Mr. Ho', cn: '何', color: '#6b4a8a' },
  mei: { name: 'Auntie Mei', cn: '梅', color: '#b03a6a' },
  fong: { name: 'Auntie Fong', cn: '芳', color: '#b5651d' },
  lan: { name: 'Auntie Lan', cn: '蘭', color: '#2b5c9e' },
};

/** Opponents for each difficulty, seated right, across, left. */
export const TABLES = {
  easy: ['lily', 'tao', 'kai'],
  normal: ['bao', 'wen', 'ho'],
  auntie: ['mei', 'fong', 'lan'],
};

export function avatar(id, cls = '') {
  const c = CAST[id] || CAST.you;
  return `<span class="avatar ${cls}" style="--av:${c.color}" aria-hidden="true">${c.cn}</span>`;
}
