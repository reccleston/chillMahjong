// Tiny 16-bit style portraits, 16×16 pixels, drawn as SVG rectangles.
// Each portrait is built from layers of 16-character rows: '.' leaves the pixel below alone.
// A dark outline is added around the figure automatically.

// The face and shoulders everyone shares.
//   s skin  S skin shade  e eye  m mouth  C cheek  n neck  b clothes  B clothes shade  w collar
const BASE = {
  4: '.....ssssss.....',
  5: '....sssssssS....',
  6: '....sssssssS....',
  7: '...sssesseSSS...',
  8: '...ssssssssSS...',
  9: '....sCssssCS....',
  10: '....sssmmssS....',
  11: '.....ssssSS.....',
  12: '.......nn.......',
  13: '....bbbwwbbb....',
  14: '...bbbbbbbbbB...',
  15: '..bbbbbbbbbbbB..',
};

// Hair styles: h hair, H highlight. `back` is drawn behind the face.
const HAIR = {
  short: {
    front: {
      2: '......hhhh......',
      3: '....hhHHhhhh....',
      4: '...hhhhhhhhhh...',
      5: '...hhhhh.hhhh...',
      6: '...h........h...',
    },
  },
  spiky: {
    front: {
      0: '....h..h..h.....',
      1: '....hh.hh.hh.h..',
      2: '...hhhhhhhhhhh..',
      3: '...hhHHhhhhhhh..',
      4: '...hhhhhhhhhhh..',
      5: '...h.hh.hh.hh...',
      6: '...h........h...',
    },
  },
  bun: {
    front: {
      0: '......hhhh......',
      1: '.....hHhhhh.....',
      2: '......hhhh......',
      3: '....hhhhhhhh....',
      4: '...hhHhhhhhhh...',
      5: '...hhh....hhh...',
      6: '...hh......hh...',
    },
  },
  long: {
    back: {
      5: '..hhh......hhh..', 6: '..hhh......hhh..', 7: '..hhh......hhh..', 8: '..hhh......hhh..',
      9: '..hhh......hhh..', 10: '..hhh......hhh..', 11: '..hhh......hhh..', 12: '..hhh......hhh..',
      13: '..hh........hh..',
    },
    front: {
      2: '.....hhhhhh.....',
      3: '....hhHHhhhh....',
      4: '...hhhhhhhhhh...',
      5: '...hhhhhhh.hh...',
      6: '...hh......hh...',
      7: '...h........h...',
      8: '...h........h...',
    },
  },
  bob: {
    front: {
      2: '.....hhhhhh.....',
      3: '....hHHhhhhh....',
      4: '...hhhhhhhhhh...',
      5: '...hhhhhhhhhh...',
      6: '...hh......hh...',
      7: '...hh......hh...',
      8: '...hh......hh...',
      9: '...hh......hh...',
    },
  },
  curly: {
    front: {
      1: '.....h.hh.h.....',
      2: '....hhhhhhhh....',
      3: '...hhHhhHhhhh...',
      4: '..hhhhhhhhhhhh..',
      5: '..hhh.h..h.hhh..',
      6: '..hh........hh..',
      7: '..h..........h..',
    },
  },
  bald: {
    front: {
      3: '......ssss......',
      4: '.....sLssss.....',
      5: '...hh......hh...',
      6: '...h........h...',
    },
  },
};

// Extras drawn on top. g glasses frame, R headband, Y gold, J jade, F flower, P flower centre, k cap, K cap shade.
const EXTRA = {
  glasses: { 6: '....gggggggg....', 7: '....gGeggeGg....', 8: '....ggg..ggg....' },
  mustache: { 9: '......hhhh......' },
  beard: { 9: '......hhhh......', 10: '.....hsmmsh.....', 11: '.....hhhhhh.....', 12: '......hhhh......' },
  goatee: { 11: '.......hh.......', 12: '.......hh.......' },
  earrings: { 9: '...Y........Y...' },
  jadePin: { 1: '..........JJ....' },
  flower: { 2: '...FF...........', 3: '..FPF...........', 4: '...F............' },
  clip: { 4: '.........YY.....' },
  headband: { 4: '...RRRRRRRRRRR..' },
  chain: { 13: '....bYYYYYYb....' },
  cap: { 2: '.....kkkkkk.....', 3: '....kkKkkkkk....', 4: '...kkkkkkkkkkkk.' },
  freckles: { 9: '....sCsoosCS....' },
};

const SKIN = { light: ['#f4cfa6', '#dba97e'], warm: ['#e9b98c', '#c98f62'], tan: ['#d39a6a', '#a8714a'] };
const HAIR_COL = {
  black: ['#2a2320', '#4a3f3a'], brown: ['#5a3a22', '#86593a'], grey: ['#a9a9b2', '#d0d0d8'],
  white: ['#e4e4ea', '#ffffff'], blackblue: ['#1f2433', '#3d4760'],
};

/** Who looks like what. Clothes use each person's colour from the cast. */
export const LOOKS = {
  you: { skin: 'light', hair: 'short', hairCol: 'brown' },
  nainai: { skin: 'light', hair: 'bun', hairCol: 'grey', extras: ['jadePin', 'glasses'] },
  lily: { skin: 'light', hair: 'long', hairCol: 'black', extras: ['clip'] },
  tao: { skin: 'warm', hair: 'short', hairCol: 'black', extras: ['cap', 'freckles'] },
  kai: { skin: 'tan', hair: 'spiky', hairCol: 'brown' },
  bao: { skin: 'warm', hair: 'short', hairCol: 'black', extras: ['mustache'] },
  wen: { skin: 'light', hair: 'bald', hairCol: 'white', extras: ['beard'] },
  ho: { skin: 'light', hair: 'short', hairCol: 'black', extras: ['glasses'] },
  chan: { skin: 'warm', hair: 'bald', hairCol: 'grey', extras: ['goatee', 'glasses'] },
  yip: { skin: 'light', hair: 'bob', hairCol: 'blackblue', extras: ['earrings'] },
  ng: { skin: 'tan', hair: 'bald', hairCol: 'grey', extras: ['mustache'] },
  mei: { skin: 'light', hair: 'bun', hairCol: 'black', extras: ['flower', 'earrings'] },
  fong: { skin: 'warm', hair: 'curly', hairCol: 'brown', extras: ['earrings'] },
  lan: { skin: 'light', hair: 'bob', hairCol: 'grey', extras: ['glasses'] },
  xiongdi: { skin: 'tan', hair: 'spiky', hairCol: 'black', extras: ['headband', 'chain'] },
};

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [16, 8, 0].map((s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))));
  return `#${ch.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

function grid(look, color) {
  const g = Array.from({ length: 16 }, () => Array(16).fill(null));
  const [sk, skS] = SKIN[look.skin] || SKIN.light;
  const [hc, hcH] = HAIR_COL[look.hairCol] || HAIR_COL.black;
  const pal = {
    s: sk, S: skS, L: shade(sk, 1.12), e: '#231a17', m: '#a3463b', C: '#e8978a', n: skS, o: shade(skS, 0.85),
    b: color, B: shade(color, 0.7), w: '#f3ead8', h: hc, H: hcH, g: '#b8913f', G: '#d6e6ec',
    R: '#e8443a', Y: '#e8c15a', J: '#3fae7a', F: '#f29bbf', P: '#f7e27a', k: shade(color, 1.15), K: shade(color, 1.4),
  };
  const paint = (layer) => {
    if (!layer) return;
    for (const [y, row] of Object.entries(layer)) {
      for (let x = 0; x < 16; x++) if (row[x] !== '.') g[y][x] = pal[row[x]];
    }
  };
  const hair = HAIR[look.hair] || HAIR.short;
  paint(hair.back);
  paint(BASE);
  paint(hair.front);
  (look.extras || []).forEach((e) => paint(EXTRA[e]));
  // Outline: any empty pixel touching the figure.
  const out = '#1a120e';
  const edge = g.map((row, y) => row.map((c, x) => !c && [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== out)));
  edge.forEach((row, y) => row.forEach((on, x) => { if (on) g[y][x] = out; }));
  return g;
}

const cache = new Map();

/** The portrait as an SVG string (16×16 viewBox, crisp pixels). */
export function spriteSVG(id, color) {
  const key = `${id}|${color}`;
  if (cache.has(key)) return cache.get(key);
  const g = grid(LOOKS[id] || LOOKS.you, color);
  let rects = '';
  g.forEach((row, y) => {
    for (let x = 0; x < 16;) {
      const c = row[x];
      let w = 1;
      while (c && row[x + w] === c) w++;
      if (c) rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`;
      x += w;
    }
  });
  const svg = `<svg class="sprite" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  cache.set(key, svg);
  return svg;
}
