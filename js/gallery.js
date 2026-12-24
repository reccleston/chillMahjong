// Tiles & Sets: every tile by type with a floating info box, and the sets they make.

import { tileHTML, tileInfo } from './tiles.js';
import { topbar, wireTooltips } from './ui.js';
import { goTo } from './nav.js';

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const m = (n) => n - 1, p = (n) => 8 + n, s = (n) => 17 + n;
const E = 27, S = 28, W = 29, N = 30, R = 31, G = 32, Wh = 33;

const GROUPS = [
  { title: 'Dots', cn: '筒', note: 'Suit tiles 1-9, four of each (36). Count the circles.', tiles: range(9, 17) },
  { title: 'Bamboo', cn: '條', note: 'Suit tiles 1-9, four of each (36). Count the sticks; the 1 is a bird.', tiles: range(18, 26) },
  { title: 'Characters', cn: '萬', note: 'Suit tiles 1-9, four of each (36). Chinese numeral on top, 萬 below.', tiles: range(0, 8) },
  { title: 'Winds', cn: '風', note: 'Honor tiles, four of each (16). Pungs and pairs only.', tiles: [E, S, W, N] },
  { title: 'Dragons', cn: '龍', note: 'Honor tiles, four of each (12). A dragon pung is worth 1 fan.', tiles: [R, G, Wh] },
  { title: 'Flowers', cn: '花', note: 'Bonus tiles, one of each (4). Set aside and replace.', tiles: [34, 35, 36, 37] },
  { title: 'Seasons', cn: '季', note: 'Bonus tiles, one of each (4). Set aside and replace.', tiles: [38, 39, 40, 41] },
];

const SETS = [
  { name: 'Chow', cn: '吃', tiles: [[p(3), p(4), p(5)], [s(7), s(8), s(9)]], text: 'Three tiles in a row, one suit. Suits only, never honors. You can claim one only from the player on your left.' },
  { name: 'Pung', cn: '碰', tiles: [[m(6), m(6), m(6)], [G, G, G]], text: 'Three identical tiles. Any suit or honor. Claim the third from anyone.' },
  { name: 'Kong', cn: '槓', tiles: [[N, N, N, N]], text: 'Four identical tiles. Counts as one set; draw a replacement tile after making it.' },
  { name: 'Concealed kong', cn: '暗槓', tiles: [[-1, s(2), s(2), -1]], text: 'A kong you drew all four of yourself. Shown with the two ends face down. Your hand still counts as concealed.' },
  { name: 'Pair (eyes)', cn: '眼', tiles: [[p(9), p(9)], [R, R]], text: 'Two identical tiles. A normal winning hand has exactly one.' },
];

const NOT_SETS = [
  { tiles: [E, S, W], text: 'Not a chow: honors have no numbers.' },
  { tiles: [m(3), p(4), s(5)], text: 'Not a chow: three different suits.' },
  { tiles: [s(8), s(9), s(1)], text: 'Not a chow: 9 doesn\'t wrap around to 1.' },
  { tiles: [p(2), p(4), p(6)], text: 'Not a chow: the numbers must be consecutive.' },
];

export function mountTiles(root, { params }) {
  const tab = params.tab === 'sets' ? 'sets' : 'tiles';
  root.innerHTML = `${topbar('Tiles & Sets')}
  <div class="page gallery">
    <div class="tabs" role="tablist">
      <a ${goTo('#tiles', 'tab')} aria-selected="${tab === 'tiles'}" class="${tab === 'tiles' ? 'on' : ''}">All tiles</a>
      <a ${goTo('#tiles?tab=sets', 'tab')} aria-selected="${tab === 'sets'}" class="${tab === 'sets' ? 'on' : ''}">Sets</a>
    </div>
    ${tab === 'tiles' ? tilesTab() : setsTab()}
  </div>`;
  return wireTooltips(root, '.gallery .tile[data-t]', (el) => {
    const i = tileInfo(+el.dataset.t);
    return `<div class="tip-head">${tileHTML(+el.dataset.t)}<div><b>${i.name}</b><span class="cn">${i.cn}</span><em>${i.py}</em></div></div>
      <p class="tip-kind">${i.kind} · ${i.copies === 1 ? 'only 1 in the set' : `${i.copies} copies in the set`}</p><p>${i.note}</p>`;
  });
}

function tilesTab() {
  return `<p class="intro">Hover over a tile (or tap it on a phone) to see what it is. <b>144 tiles</b> in all.</p>
  ${GROUPS.map((g) => `<section class="tile-group"><h2><span class="cn">${g.cn}</span>${g.title}</h2><p>${g.note}</p>
    <div class="tile-grid">${g.tiles.map((t) => tileHTML(t, { attrs: 'tabindex="0"' })).join('')}</div></section>`).join('')}`;
}

function setsTab() {
  return `<p class="intro">A winning hand is <b>four sets and a pair</b>. Hover or tap any tile for its name.</p>
  <div class="set-cards">${SETS.map((x) => `<section class="set-card"><h2><span class="cn">${x.cn}</span>${x.name}</h2>
    <div class="set-tiles">${x.tiles.map((g) => `<span class="meld big">${g.map((t) => tileHTML(t)).join('')}</span>`).join('')}</div><p>${x.text}</p></section>`).join('')}</div>
  <h2 class="sub-h">Not sets</h2>
  <div class="set-cards not">${NOT_SETS.map((x) => `<section class="set-card"><div class="set-tiles"><span class="meld big">${x.tiles.map((t) => tileHTML(t)).join('')}</span><span class="cross">✕</span></div><p>${x.text}</p></section>`).join('')}</div>
  <h2 class="sub-h">A whole winning hand</h2>
  <div class="set-card wide"><div class="set-tiles">${[[m(1), m(2), m(3)], [p(4), p(5), p(6)], [s(8), s(8), s(8)], [R, R, R], [E, E]].map((g) => `<span class="meld big">${g.map((t) => tileHTML(t)).join('')}</span>`).join('')}</div>
  <p>Chow + chow + pung + pung + pair = 14 tiles.</p></div>`;
}
