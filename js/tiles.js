// Tiles: codes, names and the drawn faces.
//
// Codes
//   0-8    Characters 1-9 (萬)
//   9-17   Dots 1-9 (筒)
//   18-26  Bamboo 1-9 (條)
//   27-30  Winds: East, South, West, North
//   31-33  Dragons: Red, Green, White
//   34-37  Flowers: Plum, Orchid, Chrysanthemum, Bamboo (one each)
//   38-41  Seasons: Spring, Summer, Autumn, Winter (one each)

export const SUITS = ['Characters', 'Dots', 'Bamboo'];
export const SUIT_CN = ['萬', '筒', '條'];
export const SUIT_PY = ['wàn', 'tǒng', 'tiáo'];
export const NUM_CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
export const NUM_PY = ['yī', 'èr', 'sān', 'sì', 'wǔ', 'liù', 'qī', 'bā', 'jiǔ'];
export const WINDS = ['East', 'South', 'West', 'North'];
export const WIND_CN = ['東', '南', '西', '北'];
export const WIND_PY = ['dōng', 'nán', 'xī', 'běi'];
export const DRAGONS = ['Red', 'Green', 'White'];
export const DRAGON_CN = ['中', '發', '白'];
export const DRAGON_FULL_CN = ['紅中', '發財', '白板'];
export const DRAGON_PY = ['hóng zhōng', 'fā cái', 'bái bǎn'];
export const FLOWERS = ['Plum', 'Orchid', 'Chrysanthemum', 'Bamboo'];
export const FLOWER_CN = ['梅', '蘭', '菊', '竹'];
export const FLOWER_PY = ['méi', 'lán', 'jú', 'zhú'];
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_CN = ['春', '夏', '秋', '冬'];
export const SEASON_PY = ['chūn', 'xià', 'qiū', 'dōng'];

export const EAST = 27, SOUTH = 28, WEST = 29, NORTH = 30, RED = 31, GREEN = 32, WHITE = 33;

export const isSuited = (t) => t < 27;
export const suitOf = (t) => (t < 27 ? Math.floor(t / 9) : -1);
export const rankOf = (t) => (t < 27 ? (t % 9) + 1 : 0);
export const isHonor = (t) => t >= 27 && t < 34;
export const isWind = (t) => t >= 27 && t <= 30;
export const isDragon = (t) => t >= 31 && t <= 33;
export const isBonus = (t) => t >= 34;
export const isTerminal = (t) => t < 27 && (t % 9 === 0 || t % 9 === 8);
export const isTermOrHonor = (t) => isTerminal(t) || isHonor(t);
export const tileOf = (suit, rank) => suit * 9 + rank - 1;

/** Every tile in a full 144-tile set. */
export function fullSet() {
  const w = [];
  for (let t = 0; t < 34; t++) for (let k = 0; k < 4; k++) w.push(t);
  for (let t = 34; t < 42; t++) w.push(t);
  return w;
}

export function tileName(t) {
  if (t < 27) return `${rankOf(t)} ${SUITS[suitOf(t)]}`;
  if (t <= 30) return `${WINDS[t - 27]} Wind`;
  if (t <= 33) return `${DRAGONS[t - 31]} Dragon`;
  if (t <= 37) return `${FLOWERS[t - 34]} (Flower ${t - 33})`;
  return `${SEASONS[t - 38]} (Season ${t - 37})`;
}

/** Short name, used in the log: "3 Dots", "East", "Red Dragon". */
export function shortName(t) {
  if (t < 27) return `${rankOf(t)} ${SUITS[suitOf(t)]}`;
  if (t <= 30) return WINDS[t - 27];
  return tileName(t);
}

export function tileInfo(t) {
  if (t < 27) {
    const s = suitOf(t), r = rankOf(t);
    const notes = [
      'Characters suit (萬, "ten thousand"). The top shows the number in Chinese; the red 萬 below names the suit.',
      'Dots suit (筒, also called circles or coins). Count the circles.',
      r === 1 ? 'Bamboo suit (條). The 1 of Bamboo is drawn as a bird, a sparrow, by tradition.' : 'Bamboo suit (條, also called sticks). Count the sticks.',
    ];
    return {
      name: tileName(t), cn: NUM_CN[r - 1] + SUIT_CN[s], py: `${NUM_PY[r - 1]} ${SUIT_PY[s]}`, kind: 'Suit tile', copies: 4,
      note: notes[s] + (r === 1 || r === 9 ? ' A 1 or 9 is a "terminal": it only has neighbors on one side, so it fits in fewer chows.' : ''),
    };
  }
  if (t <= 30) {
    const w = t - 27;
    return {
      name: tileName(t), cn: WIND_CN[w] + '風', py: `${WIND_PY[w]} fēng`, kind: 'Honor tile: wind', copies: 4,
      note: 'Honor tiles make pungs, kongs and pairs, never chows. A pung of your own seat wind, or of the round wind, scores 1 fan.',
    };
  }
  if (t <= 33) {
    const d = t - 31;
    return {
      name: tileName(t), cn: DRAGON_FULL_CN[d], py: DRAGON_PY[d], kind: 'Honor tile: dragon', copies: 4,
      note: ['The Red Dragon, 中 "center".', 'The Green Dragon, 發 "prosper".', 'The White Dragon, a blank tile with a blue frame.'][d] +
        ' Any dragon pung scores 1 fan. Dragons make pungs and pairs, never chows.',
    };
  }
  if (t <= 37) {
    const f = t - 34;
    return {
      name: tileName(t), cn: FLOWER_CN[f], py: FLOWER_PY[f], kind: 'Bonus tile: flower', copies: 1,
      note: `Set it aside at once and draw a replacement. Flower ${f + 1} belongs to the ${WINDS[f]} seat: it scores 1 fan for that player.`,
    };
  }
  const s = t - 38;
  return {
    name: tileName(t), cn: SEASON_CN[s], py: SEASON_PY[s], kind: 'Bonus tile: season', copies: 1,
    note: `Set it aside at once and draw a replacement. Season ${s + 1} belongs to the ${WINDS[s]} seat: it scores 1 fan for that player.`,
  };
}

/** Sort order for a hand: suits then honors. Bonus tiles last. */
export const sortTiles = (a) => a.slice().sort((x, y) => x - y);

// ---------------------------------------------------------------- drawing

const BLUE = '#1d4e89', GREEN_C = '#1d7a4c', RED_C = '#b3261e', INK = '#1d2238', IVORY = '#f8f1df';
const FONT = `'Kaiti SC','STKaiti','KaiTi','BiauKai','Songti SC','STSong','Noto Serif SC','Noto Serif CJK SC',serif`;

function dotGlyph(x, y, r, c) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>` +
    `<circle cx="${x}" cy="${y}" r="${(r * 0.68).toFixed(2)}" fill="${IVORY}"/>` +
    `<circle cx="${x}" cy="${y}" r="${(r * 0.44).toFixed(2)}" fill="${c}"/>` +
    `<circle cx="${x}" cy="${y}" r="${(r * 0.16).toFixed(2)}" fill="${IVORY}"/>`;
}

const DOTS = {
  2: [[30, 22, GREEN_C], [30, 58, BLUE]],
  3: [[15, 17, BLUE], [30, 40, RED_C], [45, 63, GREEN_C]],
  4: [[18, 22, BLUE], [42, 22, GREEN_C], [18, 58, GREEN_C], [42, 58, BLUE]],
  5: [[16, 18, BLUE], [44, 18, GREEN_C], [30, 40, RED_C], [16, 62, GREEN_C], [44, 62, BLUE]],
  6: [[19, 16, GREEN_C], [41, 16, GREEN_C], [19, 42, RED_C], [41, 42, RED_C], [19, 64, RED_C], [41, 64, RED_C]],
  7: [[14, 12, GREEN_C], [30, 20, GREEN_C], [46, 28, GREEN_C], [19, 48, RED_C], [41, 48, RED_C], [19, 67, RED_C], [41, 67, RED_C]],
  8: [[19, 12, BLUE], [41, 12, BLUE], [19, 30, BLUE], [41, 30, BLUE], [19, 50, BLUE], [41, 50, BLUE], [19, 68, BLUE], [41, 68, BLUE]],
  9: [[15, 16, BLUE], [30, 16, BLUE], [45, 16, BLUE], [15, 40, RED_C], [30, 40, RED_C], [45, 40, RED_C], [15, 64, GREEN_C], [30, 64, GREEN_C], [45, 64, GREEN_C]],
};
const DOT_R = { 2: 12, 3: 9.5, 4: 10, 5: 9, 6: 8.5, 7: 7.2, 8: 7.4, 9: 7 };

function dotsFace(n) {
  if (n === 1) {
    let s = `<circle cx="30" cy="40" r="22" fill="${GREEN_C}"/><circle cx="30" cy="40" r="18" fill="${IVORY}"/>`;
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      s += `<circle cx="${(30 + Math.cos(a) * 13).toFixed(1)}" cy="${(40 + Math.sin(a) * 13).toFixed(1)}" r="2.6" fill="${BLUE}"/>`;
    }
    return s + `<circle cx="30" cy="40" r="8" fill="${RED_C}"/><circle cx="30" cy="40" r="4.5" fill="${IVORY}"/><circle cx="30" cy="40" r="2.2" fill="${RED_C}"/>`;
  }
  return DOTS[n].map(([x, y, c]) => dotGlyph(x, y, DOT_R[n], c)).join('');
}

function stick(x, y, h, c) {
  const w = 6.4;
  return `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="3" fill="${c}"/>` +
    `<rect x="${x - w / 2 - 0.8}" y="${y - 1.1}" width="${w + 1.6}" height="2.2" rx="1" fill="${c}"/>` +
    `<line x1="${x}" y1="${y - h / 2 + 2.5}" x2="${x}" y2="${y + h / 2 - 2.5}" stroke="${IVORY}" stroke-width="1" opacity=".55"/>`;
}

const BAM = {
  2: [[30, 21, 26, GREEN_C], [30, 59, 26, BLUE]],
  3: [[30, 21, 26, BLUE], [19, 59, 26, GREEN_C], [41, 59, 26, GREEN_C]],
  4: [[19, 21, 26, BLUE], [41, 21, 26, GREEN_C], [19, 59, 26, GREEN_C], [41, 59, 26, BLUE]],
  5: [[16, 21, 26, GREEN_C], [44, 21, 26, BLUE], [30, 40, 26, RED_C], [16, 59, 26, BLUE], [44, 59, 26, GREEN_C]],
  6: [[16, 21, 26, GREEN_C], [30, 21, 26, GREEN_C], [44, 21, 26, GREEN_C], [16, 59, 26, BLUE], [30, 59, 26, BLUE], [44, 59, 26, BLUE]],
  7: [[30, 15, 18, RED_C], [16, 40, 18, GREEN_C], [30, 40, 18, BLUE], [44, 40, 18, GREEN_C], [16, 64, 18, GREEN_C], [30, 64, 18, BLUE], [44, 64, 18, GREEN_C]],
  8: [[12, 21, 26, GREEN_C], [24, 21, 26, GREEN_C], [36, 21, 26, GREEN_C], [48, 21, 26, GREEN_C], [12, 59, 26, BLUE], [24, 59, 26, BLUE], [36, 59, 26, BLUE], [48, 59, 26, BLUE]],
  9: [[15, 16, 20, GREEN_C], [30, 16, 20, RED_C], [45, 16, 20, BLUE], [15, 40, 20, GREEN_C], [30, 40, 20, RED_C], [45, 40, 20, BLUE], [15, 64, 20, GREEN_C], [30, 64, 20, RED_C], [45, 64, 20, BLUE]],
};

function bambooFace(n) {
  if (n === 1) {
    // A little sparrow on a bamboo twig.
    return `<path d="M8 66 Q30 58 54 64" stroke="${GREEN_C}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      `<path d="M14 60 L6 50 L12 52 L8 42 L18 54 Z" fill="${BLUE}"/>` +
      `<ellipse cx="28" cy="48" rx="14" ry="10" fill="${GREEN_C}"/>` +
      `<path d="M22 46 Q30 40 38 47 Q30 52 22 46 Z" fill="${BLUE}"/>` +
      `<circle cx="40" cy="34" r="8" fill="${RED_C}"/>` +
      `<path d="M47 32 L55 35 L47 37 Z" fill="#d79a1e"/>` +
      `<circle cx="42" cy="32" r="1.8" fill="${IVORY}"/><circle cx="42.4" cy="32" r=".9" fill="${INK}"/>` +
      `<path d="M26 57 L24 64 M32 57 L33 64" stroke="${RED_C}" stroke-width="1.6"/>` +
      `<path d="M30 18 q4 -6 8 0 q-4 3 -8 0" fill="${GREEN_C}"/>`;
  }
  return BAM[n].map(([x, y, h, c]) => stick(x, y, h, c)).join('');
}

function charFace(n) {
  return `<text x="30" y="35" font-size="27" text-anchor="middle" fill="${INK}" font-family="${FONT}" font-weight="700">${NUM_CN[n - 1]}</text>` +
    `<text x="30" y="71" font-size="30" text-anchor="middle" fill="${RED_C}" font-family="${FONT}" font-weight="700">萬</text>`;
}

function bigChar(ch, color, size = 42, y = 55) {
  return `<text x="30" y="${y}" font-size="${size}" text-anchor="middle" fill="${color}" font-family="${FONT}" font-weight="700">${ch}</text>`;
}

const FLOWER_COL = ['#c2185b', '#7b3fa0', '#d17a00', GREEN_C];
const SEASON_COL = ['#2e8b57', '#c0392b', '#b5651d', '#2b5c9e'];

function bonusFace(t) {
  const isF = t <= 37, k = isF ? t - 34 : t - 38;
  const col = isF ? FLOWER_COL[k] : SEASON_COL[k];
  const ch = isF ? FLOWER_CN[k] : SEASON_CN[k];
  let deco;
  if (isF) {
    deco = '';
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 - Math.PI / 2;
      deco += `<circle cx="${(30 + Math.cos(a) * 4).toFixed(1)}" cy="${(68 + Math.sin(a) * 4).toFixed(1)}" r="3" fill="${col}" opacity=".8"/>`;
    }
    deco += `<circle cx="30" cy="68" r="2" fill="#e6b422"/>`;
  } else {
    deco = `<path d="M14 69 q4 -5 8 0 t8 0 t8 0 t8 0" stroke="${col}" stroke-width="2" fill="none" opacity=".8"/>`;
  }
  return `<text x="48" y="15" font-size="12" text-anchor="middle" fill="${RED_C}" font-family="Georgia,serif" font-weight="700">${k + 1}</text>` +
    bigChar(ch, col, 36, 50) + deco;
}

function faceSVG(t) {
  if (t < 9) return charFace(t + 1);
  if (t < 18) return dotsFace(t - 8);
  if (t < 27) return bambooFace(t - 17);
  if (t <= 30) return bigChar(WIND_CN[t - 27], INK);
  if (t === 31) return bigChar('中', RED_C, 46);
  if (t === 32) return bigChar('發', GREEN_C, 44);
  if (t === 33) return `<rect x="11" y="12" width="38" height="56" rx="4" fill="none" stroke="${BLUE}" stroke-width="4"/><rect x="17" y="18" width="26" height="44" rx="2" fill="none" stroke="${BLUE}" stroke-width="1.4"/>`;
  return bonusFace(t);
}

/** Put the tile faces into the page once, as SVG symbols. */
export function installSprite() {
  if (document.getElementById('mj-sprite')) return;
  let s = '<svg id="mj-sprite" xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">';
  for (let t = 0; t < 42; t++) s += `<symbol id="mj${t}" viewBox="0 0 60 80">${faceSVG(t)}</symbol>`;
  s += '</svg>';
  document.body.insertAdjacentHTML('afterbegin', s);
}

/** Small corner label for beginners: the number, or the wind's letter. */
export function cornerLabel(t) {
  if (t < 27) return String(rankOf(t));
  if (t <= 30) return 'ESWN'[t - 27];
  return '';
}

/**
 * HTML for one tile. t < 0 draws a face-down tile.
 * opts: cls (extra classes), attrs (extra attributes), title (aria label)
 */
export function tileHTML(t, opts = {}) {
  const cls = opts.cls || '';
  if (t < 0 || t == null) return `<div class="tile back ${cls}" ${opts.attrs || ''} aria-label="face-down tile"></div>`;
  const lab = cornerLabel(t);
  return `<div class="tile ${cls}" data-t="${t}" ${opts.attrs || ''} aria-label="${tileName(t)}">` +
    `<svg viewBox="0 0 60 80" aria-hidden="true"><use href="#mj${t}"/></svg>` +
    (lab ? `<i class="lab">${lab}</i>` : '') + '</div>';
}

export const tilesHTML = (arr, opts) => arr.map((t) => tileHTML(t, opts)).join('');
