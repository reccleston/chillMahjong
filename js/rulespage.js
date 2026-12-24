// Rules: each key rule with a small looping animation.

import { makeStage } from './stage.js';
import { FAN_TABLE, POINTS } from './scoring.js';
import { topbar } from './ui.js';
import { fanCN } from './vocab.js';

const m = (n) => n - 1, p = (n) => 8 + n, s = (n) => 17 + n;
const E = 27, S = 28, W = 29, N = 30, R = 31, G = 32, Wh = 33;

/** Place a row of tiles: keyPrefix, tiles, x0, y, opts per tile (fn or object). */
const row = (k, tiles, x0, y, o = {}, gap = 1) => tiles.map((t, i) => [`${k}${i}`, t, x0 + i * gap, y, typeof o === 'function' ? o(i, t) : o]);

const RULES = [
  {
    id: 'tiles', title: 'The tiles', cn: '牌',
    text: '<p>A set has <b>144 tiles</b>: three suits (Dots, Bamboo, Characters) numbered 1-9, four copies each (108); four winds and three dragons, four copies each (28); and eight one-of-a-kind flowers and seasons (8).</p><p>See every tile on the <a role="link" tabindex="0" data-go="#tiles">Tiles &amp; Sets</a> page.</p>',
    cols: 9, rows: 4,
    frames: [
      { cap: 'Dots: 1 to 9', t: row('d', [9, 10, 11, 12, 13, 14, 15, 16, 17], 0, 0) },
      { cap: 'Bamboo: 1 to 9', t: [...row('d', [9, 10, 11, 12, 13, 14, 15, 16, 17], 0, 0), ...row('b', [18, 19, 20, 21, 22, 23, 24, 25, 26], 0, 1)] },
      { cap: 'Characters: 1 to 9. Four copies of each suit tile.', t: [...row('d', [9, 10, 11, 12, 13, 14, 15, 16, 17], 0, 0), ...row('b', [18, 19, 20, 21, 22, 23, 24, 25, 26], 0, 1), ...row('c', [0, 1, 2, 3, 4, 5, 6, 7, 8], 0, 2)] },
      { cap: 'Honors: 4 winds and 3 dragons, four of each. Plus 8 bonus tiles.', ms: 2600, t: [...row('d', [9, 10, 11, 12, 13, 14, 15, 16, 17], 0, 0), ...row('b', [18, 19, 20, 21, 22, 23, 24, 25, 26], 0, 1), ...row('c', [0, 1, 2, 3, 4, 5, 6, 7, 8], 0, 2), ...row('h', [E, S, W, N, R, G, Wh], 0, 3), ['f', 34, 7.5, 3, { s: 0.85 }], ['g', 38, 8.3, 3, { s: 0.85 }]] },
    ],
  },
  {
    id: 'deal', title: 'Setting up', cn: '開局',
    text: '<p>Shuffle the tiles face down and build a wall. Each player takes <b>13 tiles</b>. The dealer, who sits in the <b>East</b> seat, takes a 14th tile and starts by discarding.</p><p>Flowers and seasons in your starting hand are set aside and replaced right away.</p>',
    cols: 9, rows: 5,
    frames: (() => {
      const wall = (n) => Array.from({ length: n }, (_, i) => [`w${i}`, 0, 2.5 + (i % 4), 1.5 + Math.floor(i / 4) * 0.5, { d: true }]);
      const seat = (k, x0, y, dx, dy, n, d) => Array.from({ length: n }, (_, i) => [`w${k + i}`, 0, x0 + i * dx, y + i * dy, { d }]);
      return [
        { cap: 'The wall, face down', t: wall(12) },
        { cap: 'Each player takes tiles...', t: [...seat(0, 3, 4, 1, 0, 3, false).map((x, i) => { x[1] = [p(2), s(5), R][i]; x[4] = {}; return x; }), ...seat(3, 3, 0, 1, 0, 3, true), ...seat(6, 0, 1, 0, 1, 3, true), ...seat(9, 8, 1, 0, 1, 3, true)] },
        { cap: '...13 each. The dealer (East) takes a 14th and goes first.', ms: 2400, t: [...seat(0, 3, 4, 1, 0, 3, false).map((x, i) => { x[1] = [p(2), s(5), R][i]; x[4] = {}; return x; }), ['w12', E, 6.4, 4, { hl: 'gold' }], ...seat(3, 3, 0, 1, 0, 3, true), ...seat(6, 0, 1, 0, 1, 3, true), ...seat(9, 8, 1, 0, 1, 3, true)],
          l: [['you', 4, 3.15, 'You (dealer)', 'gold']] },
      ];
    })(),
  },
  {
    id: 'turn', title: 'A turn: draw, then discard', cn: '摸打',
    text: '<p>On your turn, <b>draw</b> a tile from the wall, then <b>discard</b> one face up in front of you. You always end with 13 tiles.</p><p>Play goes <b>counter-clockwise</b>: the player on your right goes next.</p>',
    cols: 9, rows: 3,
    frames: (() => {
      const hand = [m(2), m(3), p(5), p(6), s(7), s(8), N];
      const base = row('h', hand, 0, 2);
      return [
        { cap: 'Your hand', t: [...base, ['w', 0, 0, 0, { d: true }]] },
        { cap: 'Draw a tile from the wall', t: [...base, ['w', p(7), 7.6, 2, { hl: 'jade' }]] },
        { cap: 'Pick a tile that does not help: the lonely North Wind', t: [...base.slice(0, 6), ['h6', N, 6, 1.6, { hl: 'red' }], ['w', p(7), 7.6, 2]] },
        { cap: 'Discard it face up', t: [...base.slice(0, 6), ['h6', N, 4, 0.2, { r: -4 }], ['w', p(7), 7.6, 2]] },
        { cap: 'Back to 13 tiles. Next player!', t: [...row('h', [m(2), m(3), p(5), p(6)], 0, 2), ['w', p(7), 4, 2], ['h4', s(7), 5, 2], ['h5', s(8), 6, 2], ['h6', N, 4, 0.2, { r: -4 }]] },
      ];
    })(),
  },
  {
    id: 'chow', title: 'Chow 吃: three in a row', cn: '吃',
    text: '<p>A <b>chow</b> is three tiles in sequence in <b>one suit</b>, like 4-5-6 of Dots. Honors can never make a chow.</p><p>You can claim a discard to make a chow <b>only from the player on your left</b> (the one who plays just before you). Lay the chow face up, then discard.</p>',
    cols: 8, rows: 3,
    frames: [
      { cap: 'You hold 4 and 5 of Dots', t: row('h', [p(4), p(5), s(2), m(8), E], 2, 2), l: [['left', 0, 0.2, 'Left player']] },
      { cap: 'The player on your left discards 6 of Dots', t: [...row('h', [p(4), p(5), s(2), m(8), E], 2, 2), ['x', p(6), 0.3, 0.8, { hl: 'gold' }]], l: [['left', 0, 0.2, 'Left player']] },
      { cap: '吃 Chow! Show 4-5-6 face up', ms: 2400, t: [['h0', p(4), 5, 0.4], ['h1', p(5), 6, 0.4], ['x', p(6), 7, 0.4, { hl: 'gold' }], ...row('h', [s(2), m(8), E], 2, 2).map((x, i) => [`h${i + 2}`, x[1], x[2], x[3]])], l: [['left', 0, 0.2, 'Left player'], ['c', 5.3, 1.75, '吃 Chow', 'big']] },
    ],
  },
  {
    id: 'pung', title: 'Pung 碰 (Pong): three of a kind', cn: '碰',
    text: '<p>A <b>pung</b> (also spelled <b>pong</b>) is three identical tiles. Any tile can make one.</p><p>If you hold a pair, you can claim the third from <b>any player</b>. A pung call beats a chow call. Calling jumps the turn to you, skipping anyone in between.</p>',
    cols: 8, rows: 3,
    frames: [
      { cap: 'You hold two Red Dragons', t: row('h', [R, R, p(3), s(6), m(1)], 1.5, 2, (i) => (i < 2 ? { hl: 'gold' } : {})), l: [['across', 3, 0.1, 'Across']] },
      { cap: 'The player across discards a Red Dragon', t: [...row('h', [R, R, p(3), s(6), m(1)], 1.5, 2), ['x', R, 3.5, 0.6, { hl: 'gold' }]], l: [['across', 3, 0.1, 'Across']] },
      { cap: '碰 Pung! Any player\'s discard works', ms: 2400, t: [['h0', R, 5, 0.6], ['h1', R, 6, 0.6], ['x', R, 7, 0.6, { hl: 'gold' }], ...row('h', [p(3), s(6), m(1)], 1.5, 2).map((x, i) => [`h${i + 2}`, x[1], x[2], x[3]])], l: [['across', 3, 0.1, 'Across'], ['c', 5.3, 1.9, '碰 Pung', 'big']] },
    ],
  },
  {
    id: 'kong', title: 'Kong 槓: four of a kind', cn: '槓',
    text: '<p>A <b>kong</b> is four identical tiles. It counts as one set, so you draw a <b>replacement tile</b> from the back of the wall to keep your hand the right size.</p><ul><li>Hold three and claim the fourth from anyone (exposed kong).</li><li>Draw the fourth yourself (concealed kong: shown with the ends face down).</li><li>Add a drawn tile to a pung you already showed. Careful: someone may <b>rob the kong</b> if that tile wins for them.</li></ul>',
    cols: 8, rows: 3,
    frames: [
      { cap: 'You hold three 8 Bamboo', t: [...row('h', [s(8), s(8), s(8)], 0, 2), ...row('o', [m(4), m(5), W], 4, 2), ['bw', 0, 7, 0, { d: true }]] },
      { cap: 'Someone discards the fourth', t: [...row('h', [s(8), s(8), s(8)], 0, 2), ...row('o', [m(4), m(5), W], 4, 2), ['x', s(8), 3, 0.4, { hl: 'gold' }], ['bw', 0, 7, 0, { d: true }]] },
      { cap: '槓 Kong! Four tiles laid down as one set', t: [...row('h', [s(8), s(8), s(8)], 0, 0.4), ['x', s(8), 3, 0.4, { hl: 'gold' }], ...row('o', [m(4), m(5), W], 4, 2), ['bw', 0, 7, 0, { d: true }]] },
      { cap: 'Draw a replacement from the back of the wall, then discard', ms: 2400, t: [...row('h', [s(8), s(8), s(8)], 0, 0.4), ['x', s(8), 3, 0.4], ...row('o', [m(4), m(5), W], 4, 2), ['bw', m(6), 7, 2, { hl: 'jade' }]] },
    ],
  },
  {
    id: 'win', title: 'Winning: four sets and a pair', cn: '胡',
    text: '<p>You win (胡, "hu") when your 14 tiles form <b>four sets</b> (chows, pungs or kongs) <b>plus one pair</b>. The winning tile can be your own draw or anyone\'s discard.</p><p>When you\'re one tile away, you are <b>ready</b>. A win beats every other call on a discard.</p>',
    cols: 10, rows: 3,
    frames: (() => {
      const tiles = [m(1), E, p(5), s(8), m(3), p(4), R, s(8), E, m(2), R, p(6), s(8), R];
      const messy = tiles.map((t, i) => [`t${i}`, t, (i % 7) * 1.4 + 0.2, Math.floor(i / 7) * 1.1 + 0.3, { r: ((i * 37) % 13) - 6 }]);
      // m1 m2 m3 | p4 p5 p6 | s8 s8 s8 | R R R | E E
      const pos = { 0: [0, 0], 9: [1, 0], 4: [2, 0], 5: [3.5, 0], 2: [4.5, 0], 11: [5.5, 0], 3: [7, 0], 7: [8, 0], 12: [9, 0], 6: [0, 1.6], 10: [1, 1.6], 13: [2, 1.6], 1: [3.5, 1.6], 8: [4.5, 1.6] };
      const sorted = tiles.map((t, i) => [`t${i}`, t, pos[i][0], pos[i][1], {}]);
      return [
        { cap: '14 tiles...', t: messy },
        { cap: '...sorted into four sets and a pair', ms: 3200, t: sorted, l: [['a', 0.6, 1.05, 'chow'], ['b', 4.1, 1.05, 'chow'], ['c', 7.6, 1.05, 'pung'], ['d', 0.6, 2.65, 'pung'], ['e', 3.6, 2.65, 'pair'], ['w', 6.3, 1.9, '胡 Win!', 'big']] },
      ];
    })(),
  },
  {
    id: 'priority', title: 'Who gets the discard?', cn: '優先',
    text: '<p>When more than one player wants the same discard:</p><ol><li><b>Win</b> beats everything (if two can win, the next in turn order takes it).</li><li><b>Pung or kong</b> beats chow.</li><li><b>Chow</b> only from the player on your left, and only if nobody else calls.</li></ol>',
    cols: 8, rows: 4,
    frames: [
      { cap: 'A 5 of Characters is discarded', t: [['x', m(5), 3.5, 1.4, { hl: 'gold' }]], l: [['l', 0, 1.7, 'Left'], ['t', 3.2, 0, 'Across'], ['r', 6.8, 1.7, 'Right']] },
      { cap: 'Everyone wants it!', t: [['x', m(5), 3.5, 1.4, { hl: 'gold' }]], l: [['l', 0, 1.7, 'Left: 吃 chow?'], ['t', 2.6, 0, 'Across: 胡 win!', 'gold'], ['r', 5.4, 1.7, 'Right: 碰 pung?']] },
      { cap: 'Win beats pung, pung beats chow', ms: 2600, t: [['x', m(5), 3.5, 0.6, { hl: 'gold', s: 1.15 }]], l: [['l', 0, 1.7, 'Left: 吃 chow?', 'dim'], ['t', 2.6, 0, 'Across: 胡 win!', 'gold'], ['r', 5.4, 1.7, 'Right: 碰 pung?', 'dim']] },
    ],
  },
  {
    id: 'flowers', title: 'Flowers and seasons', cn: '花',
    text: '<p>When you draw a flower or season, <b>set it aside</b> face up and draw a <b>replacement</b> from the back of the wall. They are never part of your sets.</p><p>Each has a number 1-4. A flower or season matching your seat (East 1, South 2, West 3, North 4) earns 1 fan. Having none at all also earns 1 fan. These pay, but never count toward the minimum fan of a table.</p>',
    cols: 8, rows: 3,
    frames: [
      { cap: 'You draw a tile...', t: [...row('h', [p(2), p(3), s(5), s(5), W], 0, 2), ['d', 35, 6, 2, { hl: 'gold' }], ['bw', 0, 7, 0, { d: true }]] },
      { cap: "It's a flower (Orchid, number 2)", t: [...row('h', [p(2), p(3), s(5), s(5), W], 0, 2), ['d', 35, 6, 1.6, { hl: 'gold', s: 1.1 }], ['bw', 0, 7, 0, { d: true }]] },
      { cap: 'Set it aside, and draw a replacement', ms: 2400, t: [...row('h', [p(2), p(3), s(5), s(5), W], 0, 2), ['d', 35, 0, 0.2], ['bw', m(7), 6, 2, { hl: 'jade' }]], l: [['f', 1.1, 0.5, 'bonus']] },
    ],
  },
  {
    id: 'payout', title: 'Self-drawn or on a discard', cn: '自摸',
    text: '<p>Winning on a tile you drew yourself is <b>self-drawn</b> (自摸): it earns 1 fan and <b>all three players pay</b>.</p><p>Winning on someone\'s discard: <b>the discarder pays double</b>, nobody else pays. So watch what you throw when others look ready.</p>',
    cols: 8, rows: 3,
    frames: [
      { cap: 'Ready, waiting on 3 or 6 of Bamboo', t: row('h', [s(4), s(5), E, E], 2, 2) },
      { cap: 'Self-drawn: you draw it yourself. Everyone pays.', ms: 2200, t: [...row('h', [s(4), s(5), E, E], 2, 2), ['w', s(6), 6.2, 2, { hl: 'gold' }]], l: [['a', 0, 0.2, '−pts'], ['b', 3.4, 0.2, '−pts'], ['c', 6.6, 0.2, '−pts']] },
      { cap: 'Ready again...', t: row('h', [s(4), s(5), E, E], 2, 2) },
      { cap: 'On a discard: only the discarder pays, double.', ms: 2200, t: [...row('h', [s(4), s(5), E, E], 2, 2), ['w2', s(3), 0.3, 0.6, { hl: 'gold' }]], l: [['a', 0, 0.1, '−pts ×2', 'red']] },
    ],
  },
  {
    id: 'winds', title: 'Seats, winds and the dealer', cn: '風',
    text: '<p>Each seat has a <b>wind</b>. The dealer is always <b>East</b>, and the others follow counter-clockwise: South on the dealer\'s right, then West, then North.</p><p>If the dealer wins (or nobody wins), they deal again. Otherwise the deal passes to the right and everyone\'s seat wind shifts. Once every player has dealt, the <b>round wind</b> moves on (East round, then South...).</p><p>A pung of your seat wind, or of the round wind, scores 1 fan.</p>',
    cols: 7, rows: 4,
    frames: [
      { cap: 'You are the dealer: East', t: [['e', E, 3, 3, { hl: 'gold' }], ['s', S, 6, 1.5], ['w', W, 3, 0], ['n', N, 0, 1.5]], l: [['y', 2.6, 2.6, 'You']] },
      { cap: 'The deal passes to the right: winds move with it', ms: 2400, t: [['e', E, 6, 1.5, { hl: 'gold' }], ['s', S, 3, 0], ['w', W, 0, 1.5], ['n', N, 3, 3]], l: [['y', 2.6, 2.6, 'You (now North)']] },
    ],
  },
  {
    id: 'special', title: 'Special hands', cn: '特',
    text: '<p>Two hands win without the four-sets shape (both must be fully concealed):</p><ul><li><b>Seven pairs</b>: seven different pairs. 4 fan.</li><li><b>Thirteen orphans</b>: one of each 1 and 9 in every suit, every wind and every dragon, plus one extra of any of them. A limit hand!</li></ul>',
    cols: 14, rows: 2,
    frames: [
      { cap: 'Seven pairs', ms: 2400, t: [m(1), m(1), m(5), m(5), p(3), p(3), p(8), p(8), s(2), s(2), N, N, G, G].map((t, i) => [`a${i}`, t, i + Math.floor(i / 2) * 0, 0.5]) },
      { cap: 'Thirteen orphans', ms: 2600, t: [m(1), m(9), p(1), p(9), s(1), s(9), E, S, W, N, R, G, Wh, Wh].map((t, i) => [`b${i}`, t, i, 0.5, i === 13 ? { hl: 'gold' } : {}]) },
    ],
  },
  {
    id: 'drawgame', title: 'Draw game', cn: '流局',
    text: '<p>If the wall runs out before anyone wins, the hand is a <b>draw</b>. No points change and the dealer stays.</p>',
    cols: 9, rows: 2,
    frames: [
      { cap: 'Tiles left in the wall...', t: Array.from({ length: 9 }, (_, i) => [`w${i}`, 0, i, 0.4, { d: true }]) },
      { cap: '...fewer...', t: Array.from({ length: 4 }, (_, i) => [`w${i}`, 0, i, 0.4, { d: true }]) },
      { cap: 'Empty! Nobody won: a draw game.', ms: 2200, t: [], l: [['d', 3, 0.7, '流局 Draw', 'big']] },
    ],
  },
];

export function mountRules(root) {
  root.innerHTML = `${topbar('Rules')}
  <div class="page rules">
    <p class="intro">New words? Every underlined word explains itself when you hover or tap it, and <a role="link" tabindex="0" data-go="#words">Words &amp; Sayings</a> has them all with animations. These are <b>Hong Kong style</b> rules, the most common kind of Chinese mahjong. Four players, 144 tiles. Build a hand of four sets and a pair before anyone else does.</p>
    <nav class="toc">${RULES.map((r) => `<a role="link" tabindex="0" data-jump="${r.id}">${r.title.replace(/ [^\x00-\x7F].*$/, '')}</a>`).join('')}<a role="link" tabindex="0" data-jump="fan">Scoring (fan)</a></nav>
    ${RULES.map((r, i) => `<section class="rule" id="r-${r.id}">
      <div class="rule-text"><h2><span class="cn">${r.cn}</span>${i + 1}. ${r.title}</h2>${r.text}</div>
      <div class="rule-stage" data-rule="${i}"></div>
    </section>`).join('')}
    <section class="rule" id="r-fan"><div class="rule-text wide">
      <h2><span class="cn">番</span>${RULES.length + 1}. Scoring: fan</h2>
      <p>When you win, add up the <b>fan</b> (番) for your hand. Fan turn into points: each one roughly doubles the payout, up to a limit of 13. Some tables only allow a win with a minimum number of fan. Here you choose 0 to 3, and 0 means any complete hand wins. Fan for flowers, or for having none, are luck: they pay, but <b>don't count toward the minimum</b>.</p>
      <table class="fan-table big">${FAN_TABLE.map(([n, f, d]) => `<tr><td>${fanCN(n) ? `<span class="cn fan-cn">${fanCN(n)}</span>` : ''}<b>${n}</b><small>${d}</small></td><td>${f}</td></tr>`).join('')}</table>
      <p class="small">Points by fan: ${POINTS.map((pt, f) => `${f}→${pt}`).join(' · ')}. Self-drawn: each player pays the points. On a discard: the discarder pays double.</p>
    </div></section>
  </div>`;
  const stops = [];
  root.querySelectorAll('.rule-stage').forEach((el) => {
    const r = RULES[+el.dataset.rule];
    stops.push(makeStage(el, r.frames, { cols: r.cols, rows: r.rows }));
  });
  root.querySelector('.toc').addEventListener('click', (e) => {
    const a = e.target.closest('[data-jump]');
    if (!a) return;
    e.preventDefault();
    document.getElementById(`r-${a.dataset.jump}`).scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  return () => stops.forEach((f) => f());
}
