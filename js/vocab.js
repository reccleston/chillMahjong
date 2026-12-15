// Words & Sayings: the classic mahjong vocabulary, each with a small animated example.
// Also: tap/hover definitions for these words anywhere in the app, and spoken pronunciation.
//
// Romanization: py = Mandarin pinyin. yue = Cantonese as it's commonly written in Hong Kong (no tone numbers).

const m = (n) => n - 1, p = (n) => 8 + n, s = (n) => 17 + n;
const E = 27, S = 28, W = 29, N = 30, R = 31, G = 32, Wh = 33;

// ------------------------------------------------------------ animation helpers

const row = (k, tiles, x0, y, o = {}) => tiles.map((t, i) => [`${k}${i}`, t, x0 + i, y, typeof o === 'function' ? o(i, t) : o]);
const SEAT = { left: [0, 0.75, 'Left player'], across: [3.6, 0.15, 'Across'], right: [7.2, 0.75, 'Right player'] };
const SEAT_LABEL = { left: [0, 0], across: [3.1, -0.05], right: [5.4, 0] };

/**
 * A call on a discard: hand at the bottom, a discard comes from `from`, then the set is laid down.
 * use: indexes of hand tiles that join the discard.
 */
function callFrames({ hand, use, tile, from, word, caps }) {
  const [fx, fy, label] = SEAT[from];
  const [lx, ly] = SEAT_LABEL[from];
  const lab = ['seat', lx, ly, label];
  const base = hand.map((t, i) => [`h${i}`, t, 0.5 + i, 2.2, use.includes(i) ? { hl: 'jade' } : {}]);
  const meld = use.map((i) => hand[i]).concat([tile]).sort((a, b) => a - b);
  const left = hand.map((t, i) => i).filter((i) => !use.includes(i));
  let calledPlaced = false;
  const taken = [];
  const meldPos = meld.map((t, j) => {
    // Slot j holds either the discard or one of the hand tiles that joins it.
    if (t === tile && !calledPlaced) { calledPlaced = true; return ['x', t, 4 + j, 0.95, { hl: 'gold' }]; }
    const i = use.find((u) => hand[u] === t && !taken.includes(u));
    taken.push(i);
    return [`h${i}`, t, 4 + j, 0.95, {}];
  });
  return [
    { cap: caps[0], t: base, l: [lab] },
    { cap: caps[1], t: [...base, ['x', tile, fx, fy, { hl: 'gold' }]], l: [lab] },
    { cap: caps[2], ms: 2600, t: [...meldPos, ...left.map((i, k) => [`h${i}`, hand[i], 0.5 + k, 2.2, {}])], l: [lab, ['w', 0.3, 1.35, word, 'big']] },
  ];
}

/** Show a set of groups appearing, then a caption. */
function groupsFrames(groups, caps, { y = 0.6, label } = {}) {
  let x = 0;
  const all = [];
  groups.forEach((g, gi) => {
    g.forEach((t, ti) => all.push([`g${gi}_${ti}`, t, x + ti, y, {}]));
    x += g.length + 0.4;
  });
  const messy = all.map(([k, t], i) => [k, t, (i * 3) % Math.max(4, x - 1), y + ((i % 2) ? 0.9 : -0.1), { r: ((i * 29) % 15) - 7 }]);
  return [
    { cap: caps[0], t: messy },
    { cap: caps[1], ms: 2600, t: all.map(([k, t, xx, yy]) => [k, t, xx, yy, { hl: 'gold' }]), l: label ? [['lab', 0, y + 1.25, label, 'big']] : [] },
  ];
}

const width = (groups) => Math.ceil(groups.reduce((a, g) => a + g.length + 0.4, 0));

// ------------------------------------------------------------ the words

export const CATEGORIES = [
  { id: 'calls', name: 'Calls you say aloud', cn: '叫' },
  { id: 'hands', name: 'Hands and shapes', cn: '牌型' },
  { id: 'table', name: 'At the table', cn: '桌' },
  { id: 'scoring', name: 'Scoring and famous wins', cn: '番' },
  { id: 'tiles', name: 'Tile nicknames', cn: '牌' },
  { id: 'sayings', name: 'Sayings', cn: '話' },
];

export const WORDS = [
  // ---------------- calls
  {
    id: 'chow', cat: 'calls', cn: '吃', en: 'Chow', also: ['Chi'], py: 'chī', yue: 'the call is 上 "seung"', lit: '"eat"',
    text: 'Say it to take the discard from the player on your left and make three in a row. In Hong Kong you\'ll often hear 上 ("seung", "up") for the same call.',
    cols: 8, rows: 3,
    frames: callFrames({ hand: [p(4), p(5), s(2), m(8), E], use: [0, 1], tile: p(6), from: 'left', word: '吃 Chow!', caps: ['You hold 4 and 5 of Dots', 'The player on your left discards 6 of Dots', '"Chow!" 4-5-6 goes face up'] }),
  },
  {
    id: 'pung', cat: 'calls', cn: '碰', en: 'Pung', also: ['Pong', 'Peng'], py: 'pèng', yue: 'pung', lit: '"bump"',
    text: 'Also spelled <b>Pong</b>. Say it to take any player\'s discard when you hold a pair of it, making three of a kind. A pong beats a chow.',
    cols: 8, rows: 3,
    frames: callFrames({ hand: [R, R, p(3), s(6), m(1)], use: [0, 1], tile: R, from: 'across', word: '碰 Pung!', caps: ['You hold two Red Dragons', 'The player across discards a third', '"Pung!" Three of a kind, from anyone'] }),
  },
  {
    id: 'kong', cat: 'calls', cn: '槓', en: 'Kong', also: ['Gang'], py: 'gàng', yue: 'gong', lit: '"bar"',
    text: 'Four of a kind. Say it when you hold three and someone discards the fourth, or when you draw the fourth yourself. Then draw a replacement tile.',
    cols: 8, rows: 3,
    frames: callFrames({ hand: [s(8), s(8), s(8), m(4), W], use: [0, 1, 2], tile: s(8), from: 'right', word: '槓 Kong!', caps: ['You hold three 8 Bamboo', 'The player on your right discards the fourth', '"Kong!" Four tiles, then a replacement draw'] }),
  },
  {
    id: 'hu', cat: 'calls', cn: '胡', en: 'Hu', also: ['Sik wu'], py: 'hú', yue: 'wu (食糊 "sik wu", "eat the win")', lit: '"complete"',
    text: 'The winning call. In Hong Kong players say 食糊 "sik wu". In English, many people just shout "Mahjong!" It beats every other call.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'Ready: waiting on 3 or 6 of Bamboo', t: [...row('a', [m(1), m(2), m(3)], 0, 2.2), ...row('b', [E, E, E], 3.3, 2.2), ...row('c', [s(4), s(5)], 6.6, 2.2)], l: [['seat', 0, 0, 'Left player']] },
      { cap: 'Someone discards 6 of Bamboo...', t: [...row('a', [m(1), m(2), m(3)], 0, 2.2), ...row('b', [E, E, E], 3.3, 2.2), ...row('c', [s(4), s(5)], 6.6, 2.2), ['x', s(6), 0, 0.75, { hl: 'gold' }]], l: [['seat', 0, 0, 'Left player']] },
      { cap: '"Hu!" The hand is complete', ms: 2600, t: [...row('a', [m(1), m(2), m(3)], 0, 2.2, { hl: 'gold' }), ...row('b', [E, E, E], 3.3, 2.2, { hl: 'gold' }), ...row('c', [s(4), s(5)], 6.6, 2.2, { hl: 'gold' }), ['x', s(6), 8.6, 2.2, { hl: 'gold' }]], l: [['w', 2.8, 0.6, '胡 Hu! 食糊', 'big']] },
    ],
  },
  {
    id: 'zimo', cat: 'calls', cn: '自摸', en: 'Zimo', also: ['Self-drawn', 'self-draw'], py: 'zì mō', yue: 'ji mo', lit: '"touched it myself"',
    text: 'Winning on a tile you drew yourself. Worth 1 fan, and all three other players pay.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'Ready and waiting', t: [...row('a', [p(2), p(3), p(4)], 0, 2.2), ...row('b', [G, G], 3.3, 2.2), ['wall', 0, 7.5, 0.3, { d: true }]] },
      { cap: 'You draw from the wall...', t: [...row('a', [p(2), p(3), p(4)], 0, 2.2), ...row('b', [G, G], 3.3, 2.2), ['wall', G, 5.5, 2.2, { hl: 'gold' }]] },
      { cap: '"Zimo!" Everyone pays', ms: 2600, t: [...row('a', [p(2), p(3), p(4)], 0, 2.2, { hl: 'gold' }), ...row('b', [G, G], 3.3, 2.2, { hl: 'gold' }), ['wall', G, 5.3, 2.2, { hl: 'gold' }]], l: [['w', 1.5, 0.5, '自摸 Zimo!', 'big'], ['p1', 6.5, 0.2, '−pts'], ['p2', 6.5, 0.8, '−pts'], ['p3', 6.5, 1.4, '−pts']] },
    ],
  },
  {
    id: 'ting', cat: 'calls', cn: '聽牌', en: 'Ready', also: ['Ting', 'Tenpai'], py: 'tīng pái', yue: 'teng pai', lit: '"listening"',
    text: 'One tile away from winning: you are "listening" for your tile. The tiles that would complete you are your "waits". (Japanese players call it tenpai.)',
    cols: 9, rows: 3,
    frames: [
      { cap: '13 tiles: four sets almost done', t: [...row('a', [m(1), m(2), m(3)], 0, 1.8), ...row('b', [p(5), p(5), p(5)], 3.3, 1.8), ...row('c', [s(7), s(8)], 6.6, 1.8)] },
      { cap: '聽牌: listening for 6 or 9 of Bamboo', ms: 2600, t: [...row('a', [m(1), m(2), m(3)], 0, 1.8), ...row('b', [p(5), p(5), p(5)], 3.3, 1.8), ...row('c', [s(7), s(8)], 6.6, 1.8, { hl: 'jade' }), ['w1', s(6), 6.1, 0.2, { hl: 'gold', s: 0.9 }], ['w2', s(9), 7.6, 0.2, { hl: 'gold', s: 0.9 }]], l: [['l', 0.3, 0.45, '聽 waits →', 'gold']] },
    ],
  },

  // ---------------- hands and shapes
  {
    id: 'eyes', cat: 'hands', cn: '眼', en: 'Eyes', also: ['pair'], py: 'yǎn (also 將 jiàng)', yue: 'ngaan', lit: '"eyes"',
    text: 'The pair in a winning hand. Every normal winning hand has exactly one: four sets and a pair of eyes.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'A winning hand...', t: [...row('a', [m(4), m(5), m(6)], 0, 0.6), ...row('b', [s(2), s(2), s(2)], 3.3, 0.6), ...row('c', [N, N], 6.6, 0.6)] },
      { cap: '...the pair is the "eyes"', ms: 2600, t: [...row('a', [m(4), m(5), m(6)], 0, 0.6, { o: 0.45 }), ...row('b', [s(2), s(2), s(2)], 3.3, 0.6, { o: 0.45 }), ...row('c', [N, N], 6.6, 0.6, { hl: 'gold', s: 1.1 })], l: [['l', 6.3, 1.9, '眼 eyes', 'big']] },
    ],
  },
  {
    id: 'meld', cat: 'hands', cn: '面子', en: 'Set', also: ['meld', 'sets', 'melds'], py: 'miàn zi', yue: 'min ji', lit: '"face"',
    text: 'A chow, pung or kong. A set you called from a discard is laid face up ("exposed"); a set you built yourself stays hidden in your hand.',
    cols: 10, rows: 3,
    frames: groupsFrames([[p(1), p(2), p(3)], [m(9), m(9), m(9)], [W, W, W, W]], ['Loose tiles...', 'Three kinds of set: chow, pung, kong'], { label: 'chow · pung · kong' }),
  },
  {
    id: 'concealed', cat: 'hands', cn: '門前清', en: 'Concealed hand', also: ['concealed'], py: 'mén qián qīng', yue: 'mun chin ching', lit: '"clean in front of the door"',
    text: 'A hand that called no discards: nothing is face up "in front of your door". Worth 1 fan. (A concealed kong still counts.)',
    cols: 9, rows: 3,
    frames: [
      { cap: 'Nothing called: the space in front of you is "clean"', t: row('h', [m(2), m(3), m(4), p(6), p(7), p(8), s(3), s(3)], 0.5, 2.2), l: [['door', 2.5, 0.6, '門前 · empty', 'gold']] },
      { cap: 'Win like this for +1 fan', ms: 2400, t: [...row('h', [m(2), m(3), m(4), p(6), p(7), p(8), s(3), s(3)], 0.5, 2.2, { hl: 'jade' })], l: [['door', 2.5, 0.6, '門前清 +1 fan', 'big']] },
    ],
  },
  {
    id: 'chicken', cat: 'hands', cn: '雞糊', en: 'Chicken hand', also: [], py: 'jī hú', yue: 'gai wu', lit: '"chicken win"',
    text: 'A winning hand worth 0 fan: a mix of chows and pungs with nothing special. Many tables don\'t allow it; here it\'s allowed when the minimum fan is 0.',
    cols: 11, rows: 3,
    frames: groupsFrames([[m(1), m(2), m(3)], [p(7), p(7), p(7)], [s(4), s(5), s(6)], [p(2), p(2)]], ['A plain mix of sets...', '雞糊: it wins, but scores nothing extra'], { label: '0 fan' }),
  },
  {
    id: 'sevenpairs', cat: 'hands', cn: '七對子', en: 'Seven pairs', also: [], py: 'qī duì zi', yue: 'chat deui ji', lit: '"seven pairs"',
    text: 'Seven different pairs instead of four sets and a pair. A house rule in many Hong Kong games (4 fan here).',
    cols: 14, rows: 2,
    frames: groupsFrames([[m(1), m(1)], [m(5), m(5)], [p(3), p(3)], [p(8), p(8)], [s(2), s(2)], [N, N], [G, G]], ['14 tiles...', '...as seven pairs']),
  },
  {
    id: 'orphans', cat: 'hands', cn: '十三么', en: 'Thirteen orphans', also: [], py: 'shí sān yāo', yue: 'sap saam yiu', lit: '"thirteen ones"',
    text: 'One of every 1, 9, wind and dragon, plus one extra of any of them. A rare limit hand.',
    cols: 14, rows: 2,
    frames: [
      { cap: 'Every 1 and 9...', t: row('a', [m(1), m(9), p(1), p(9), s(1), s(9)], 0, 0.5, { hl: 'gold' }) },
      { cap: '...every wind and dragon, plus one extra', ms: 2600, t: [...row('a', [m(1), m(9), p(1), p(9), s(1), s(9)], 0, 0.5), ...row('b', [E, S, W, N, R, G, Wh, Wh], 6, 0.5, (i) => (i === 7 ? { hl: 'gold' } : {}))] },
    ],
  },
  {
    id: 'allpungs', cat: 'hands', cn: '對對糊', en: 'All pungs', also: [], py: 'duì duì hú', yue: 'deui deui wu', lit: '"pairs-pairs win"',
    text: 'Every set is a pung (or kong), plus the eyes. 3 fan.',
    cols: 15, rows: 2,
    frames: groupsFrames([[m(3), m(3), m(3)], [p(9), p(9), p(9)], [s(5), s(5), s(5)], [R, R, R], [E, E]], ['Lots of matching tiles...', '對對糊: all pungs, 3 fan']),
  },
  {
    id: 'halfflush', cat: 'hands', cn: '混一色', en: 'Half flush', also: [], py: 'hùn yī sè', yue: 'wan yat sik', lit: '"mixed one color"',
    text: 'One suit plus honor tiles. 3 fan.',
    cols: 15, rows: 2,
    frames: groupsFrames([[s(1), s(2), s(3)], [s(5), s(5), s(5)], [s(7), s(8), s(9)], [E, E, E], [R, R]], ['Bamboo and honors...', '混一色: one suit + honors, 3 fan']),
  },
  {
    id: 'fullflush', cat: 'hands', cn: '清一色', en: 'Full flush', also: [], py: 'qīng yī sè', yue: 'ching yat sik', lit: '"pure one color"',
    text: 'Every tile from one suit, no honors. 7 fan: one of the best common hands.',
    cols: 15, rows: 2,
    frames: groupsFrames([[p(1), p(1), p(1)], [p(2), p(3), p(4)], [p(5), p(6), p(7)], [p(8), p(8), p(8)], [p(9), p(9)]], ['All Dots...', '清一色: one pure suit, 7 fan']),
  },
  {
    id: 'dragons3', cat: 'hands', cn: '大三元', en: 'Big three dragons', also: ['Small three dragons'], py: 'dà sān yuán', yue: 'daai saam yuen', lit: '"big three firsts"',
    text: 'Pungs of all three dragons (8 fan). With two dragon pungs and a pair of the third it\'s 小三元, small three dragons (5 fan).',
    cols: 13, rows: 2,
    frames: groupsFrames([[R, R, R], [G, G, G], [Wh, Wh, Wh]], ['Three dragons...', '大三元: big three dragons']),
  },
  {
    id: 'winds4', cat: 'hands', cn: '大四喜', en: 'Big four winds', also: ['Small four winds'], py: 'dà sì xǐ', yue: 'daai sei hei', lit: '"big four joys"',
    text: 'Pungs of all four winds: a limit hand. With three wind pungs and a pair of the fourth it\'s 小四喜, small four winds (10 fan).',
    cols: 15, rows: 2,
    frames: groupsFrames([[E, E, E], [S, S, S], [W, W, W], [N, N, N]], ['All four winds...', '大四喜: four joys, a limit hand']),
  },

  // ---------------- at the table
  {
    id: 'washing', cat: 'table', cn: '洗牌', en: 'Washing the tiles', also: ['shuffle', 'shuffling'], py: 'xǐ pái', yue: 'sai pai', lit: '"wash the tiles"',
    text: 'Shuffling: all tiles face down, swirled around the table by everyone\'s hands. The clatter is part of the fun.',
    cols: 9, rows: 3,
    frames: (() => {
      const f = (seed) => Array.from({ length: 12 }, (_, i) => [`t${i}`, 0, ((i * 7 + seed * 3) % 9) * 0.95, ((i * 5 + seed) % 3) * 0.75 + 0.2, { d: true, r: ((i * 41 + seed * 17) % 50) - 25 }]);
      return [{ cap: 'Tiles face down...', t: f(0) }, { cap: 'Swirl...', t: f(1), ms: 1100 }, { cap: 'Swirl...', t: f(2), ms: 1100 }, { cap: '洗牌: "washing" the tiles', t: f(3) }];
    })(),
  },
  {
    id: 'wall', cat: 'table', cn: '牌牆', en: 'Wall', also: [], py: 'pái qiáng', yue: 'pai cheung', lit: '"tile wall"',
    text: 'The tiles stacked face down in a square. You draw from the wall on every turn; replacements after a kong or flower come from the other end.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'Washed tiles...', t: Array.from({ length: 9 }, (_, i) => [`t${i}`, 0, (i * 4) % 9, (i % 3) * 0.7, { d: true, r: (i * 13 % 20) - 10 }]) },
      { cap: '...stacked into a wall', ms: 2400, t: Array.from({ length: 9 }, (_, i) => [`t${i}`, 0, i, 1, { d: true }]), l: [['l', 3, 2.1, '牌牆 the wall', 'gold']] },
    ],
  },
  {
    id: 'draw', cat: 'table', cn: '摸牌', en: 'Draw', also: [], py: 'mō pái', yue: 'mo pai', lit: '"touch a tile"',
    text: 'Taking a tile from the wall at the start of your turn. Experienced players feel the tile\'s face with a thumb before looking.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'Your turn', t: [...row('h', [m(2), m(3), p(5), p(6), s(7)], 0.5, 2.2), ['w', 0, 7.5, 0.2, { d: true }]] },
      { cap: '摸牌: take a tile from the wall', ms: 2200, t: [...row('h', [m(2), m(3), p(5), p(6), s(7)], 0.5, 2.2), ['w', s(8), 6.3, 2.2, { hl: 'jade' }]] },
    ],
  },
  {
    id: 'discard', cat: 'table', cn: '打牌', en: 'Discard', also: [], py: 'dǎ pái', yue: 'da pai', lit: '"hit a tile"',
    text: 'Throwing a tile face up into the middle to end your turn. 打 ("hit") is also the verb for playing: 打麻將, "to play mahjong".',
    cols: 9, rows: 3,
    frames: [
      { cap: 'Pick a tile you don\'t need', t: [...row('h', [m(2), m(3), p(5), p(6), s(7), s(8)], 0.5, 2.2), ['n', N, 6.5, 1.8, { hl: 'red' }]] },
      { cap: '打牌: "hit" it into the middle', ms: 2200, t: [...row('h', [m(2), m(3), p(5), p(6), s(7), s(8)], 0.5, 2.2), ['n', N, 4, 0.3, { r: -6 }]] },
    ],
  },
  {
    id: 'dealer', cat: 'table', cn: '莊家', en: 'Dealer', also: ['banker'], py: 'zhuāng jiā', yue: 'jong ga', lit: '"the house"',
    text: 'The player in the East seat: starts with 14 tiles and discards first. If the dealer wins or nobody wins, they deal again.',
    cols: 7, rows: 4,
    frames: [
      { cap: 'Four seats', t: [['e', E, 3, 2.7], ['s', S, 6, 1.4], ['w', W, 3, 0], ['n', N, 0, 1.4]] },
      { cap: '莊家: the dealer always sits East', ms: 2400, t: [['e', E, 3, 2.7, { hl: 'gold', s: 1.15 }], ['s', S, 6, 1.4, { o: 0.5 }], ['w', W, 3, 0, { o: 0.5 }], ['n', N, 0, 1.4, { o: 0.5 }]], l: [['l', 2.2, 1.6, '莊 dealer', 'big']] },
    ],
  },
  {
    id: 'seatwind', cat: 'table', cn: '門風', en: 'Seat wind', also: ['Round wind'], py: 'mén fēng (round wind: 圈風 quān fēng)', yue: 'mun fung', lit: '"door wind"',
    text: 'Your seat\'s wind (East for the dealer, then South, West, North going right). The round wind (圈風) is the same for everyone. A pung of either scores 1 fan.',
    cols: 7, rows: 4,
    frames: [
      { cap: 'Your seat wind: East', t: [['e', E, 3, 2.7, { hl: 'gold' }], ['s', S, 6, 1.4], ['w', W, 3, 0], ['n', N, 0, 1.4]], l: [['y', 2.3, 2.2, 'You']] },
      { cap: 'The deal moves on: your seat wind changes', ms: 2400, t: [['e', E, 6, 1.4], ['s', S, 3, 0], ['w', W, 0, 1.4], ['n', N, 3, 2.7, { hl: 'gold' }]], l: [['y', 2.3, 2.2, 'You (North now)']] },
    ],
  },
  {
    id: 'drawgame', cat: 'table', cn: '流局', en: 'Draw game', also: [], py: 'liú jú', yue: 'lau guk', lit: '"the game flows away"',
    text: 'The wall runs out and nobody has won. No points change and the dealer stays.',
    cols: 9, rows: 2,
    frames: [
      { cap: 'The wall gets shorter...', t: Array.from({ length: 8 }, (_, i) => [`w${i}`, 0, i, 0.4, { d: true }]) },
      { cap: '...shorter...', t: Array.from({ length: 3 }, (_, i) => [`w${i}`, 0, i, 0.4, { d: true }]) },
      { cap: 'Empty: 流局', ms: 2200, t: [], l: [['d', 3, 0.6, '流局 draw', 'big']] },
    ],
  },
  {
    id: 'firegun', cat: 'table', cn: '出銃', en: 'Firing the gun', also: ['deal in', 'dealt in'], py: 'fàng pào (放炮)', yue: 'chut chung', lit: '"fire the gun"',
    text: 'Discarding the tile someone else wins on. The discarder pays double. Mandarin speakers say 放炮, "set off a firecracker".',
    cols: 9, rows: 3,
    frames: [
      { cap: 'You discard 6 of Dots...', t: [...row('h', [m(1), m(2), p(2), p(3), s(5)], 0.5, 2.2), ['x', p(6), 3.5, 1.2, { hl: 'red' }]], l: [['o', 3, 0, 'Across: ready']] },
      { cap: '"Hu!" It was their winning tile', ms: 2400, t: [...row('h', [m(1), m(2), p(2), p(3), s(5)], 0.5, 2.2), ['x', p(6), 3.5, 0.2, { hl: 'red', s: 1.1 }]], l: [['o', 2.4, 1.2, '出銃! You pay ×2', 'red']] },
    ],
  },
  {
    id: 'robkong', cat: 'scoring', cn: '搶槓', en: 'Robbing the kong', also: ['Robbing a kong', 'rob the kong', 'rob a kong'], py: 'qiǎng gàng', yue: 'cheung gong', lit: '"snatch the kong"',
    text: 'Someone adds a fourth tile to their pung to make a kong, and that tile is exactly what you need: you can win on it. 1 fan.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'Across shows a pung of 5 Characters', t: row('p', [m(5), m(5), m(5)], 3, 0.2), l: [['you', 0, 2.3, 'You: waiting on 5 Characters', 'gold']] },
      { cap: 'They add the fourth to make a kong...', t: [...row('p', [m(5), m(5), m(5)], 3, 0.2), ['x', m(5), 6.3, 0.2, { hl: 'gold' }]], l: [['you', 0, 2.3, 'You: waiting on 5 Characters', 'gold']] },
      { cap: '...and you snatch it: 搶槓!', ms: 2400, t: [...row('p', [m(5), m(5), m(5)], 3, 0.2), ['x', m(5), 3.8, 1.7, { hl: 'gold', s: 1.15 }]], l: [['you', 0.5, 2.3, '搶槓 Hu!', 'big']] },
    ],
  },

  // ---------------- scoring and famous wins
  {
    id: 'fan', cat: 'scoring', cn: '番', en: 'Fan', also: ['faan'], py: 'fān', yue: 'faan', lit: '"times / doublings"',
    text: 'Points for special features of a winning hand. Each fan roughly doubles the payout. Add them up after you win.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'A winning hand...', t: [...row('a', [R, R, R], 0, 0.3), ...row('b', [p(1), p(2), p(3)], 3.3, 0.3), ...row('c', [p(7), p(7)], 6.6, 0.3)] },
      { cap: 'Count its fan', t: [...row('a', [R, R, R], 0, 0.3, { hl: 'gold' }), ...row('b', [p(1), p(2), p(3)], 3.3, 0.3), ...row('c', [p(7), p(7)], 6.6, 0.3)], l: [['f1', 0, 1.8, 'Dragon pung +1']] },
      { cap: '2 fan = 4 points', ms: 2400, t: [...row('a', [R, R, R], 0, 0.3, { hl: 'gold' }), ...row('b', [p(1), p(2), p(3)], 3.3, 0.3), ...row('c', [p(7), p(7)], 6.6, 0.3)], l: [['f1', 0, 1.8, 'Dragon pung +1'], ['f2', 3.6, 1.8, 'Self-drawn +1'], ['t', 6.6, 1.8, '= 2 番', 'gold']] },
    ],
  },
  {
    id: 'limit', cat: 'scoring', cn: '滿貫', en: 'Limit hand', also: ['limit'], py: 'mǎn guàn', yue: 'mun gun', lit: '"full string of coins"',
    text: 'The top score (13 fan here). Rare hands like thirteen orphans or big four winds go straight to the limit.',
    cols: 9, rows: 2,
    frames: [
      { cap: 'Fan add up...', t: [], l: [['a', 0, 0.4, '3'], ['b', 1.2, 0.4, '+ 7'], ['c', 2.8, 0.4, '+ 3'], ['d', 4.4, 0.4, '+ ...']] },
      { cap: '...until the cap: 滿貫, a "full string of coins"', ms: 2400, t: [], l: [['a', 1.5, 0.4, '滿貫 = 13 番', 'big']] },
    ],
  },
  {
    id: 'kongbloom', cat: 'scoring', cn: '槓上開花', en: 'Kong replacement', also: ['flower on the kong'], py: 'gàng shàng kāi huā', yue: 'gong seung hoi fa', lit: '"a flower blooms on the kong"',
    text: 'You make a kong, draw the replacement tile, and it wins. 1 fan, and one of the prettiest names in the game.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'You declare a kong...', t: [...row('k', [s(8), s(8), s(8), s(8)], 0, 0.3), ...row('h', [p(4), p(5), E, E], 0, 2.2), ['w', 0, 8, 0.3, { d: true }]], l: [['k', 0.3, 1.55, '槓']] },
      { cap: '...draw the replacement...', t: [...row('k', [s(8), s(8), s(8), s(8)], 0, 0.3), ...row('h', [p(4), p(5), E, E], 0, 2.2), ['w', p(6), 4.4, 2.2, { hl: 'gold' }]], l: [['k', 0.3, 1.55, '槓']] },
      { cap: '...and it wins: a flower blooms!', ms: 2600, t: [...row('k', [s(8), s(8), s(8), s(8)], 0, 0.3, { hl: 'gold' }), ...row('h', [p(4), p(5), E, E], 0, 2.2, { hl: 'gold' }), ['w', p(6), 4.4, 2.2, { hl: 'gold' }]], l: [['k', 4.6, 0.6, '槓上開花 ✿', 'big']] },
    ],
  },
  {
    id: 'moon', cat: 'scoring', cn: '海底撈月', en: 'Last tile', also: ['last tile', 'moon from the sea'], py: 'hǎi dǐ lāo yuè', yue: 'hoi dai lo yuet', lit: '"fishing the moon from the bottom of the sea"',
    text: 'Winning on the very last tile of the wall. 1 fan. The poetic name pictures the moon\'s reflection at the bottom of the sea.',
    cols: 9, rows: 3,
    frames: [
      { cap: 'One tile left in the wall...', t: [['w', 0, 4, 0.2, { d: true }], ...row('h', [m(7), m(8), Wh, Wh], 2.5, 2.2)] },
      { cap: '...the very last one...', t: [['w', m(9), 4, 1.1, { hl: 'gold', s: 1.15 }], ...row('h', [m(7), m(8), Wh, Wh], 2.5, 2.2)] },
      { cap: '...wins! 海底撈月', ms: 2600, t: [['w', m(9), 6.5, 2.2, { hl: 'gold' }], ...row('h', [m(7), m(8), Wh, Wh], 2.5, 2.2, { hl: 'gold' })], l: [['m', 1.5, 0.5, '海底撈月 ☾', 'big']] },
    ],
  },

  // ---------------- tile nicknames
  {
    id: 'honors', cat: 'tiles', cn: '字牌', en: 'Honors', also: ['honor tiles', 'honor tile'], py: 'zì pái', yue: 'ji pai', lit: '"word tiles"',
    text: 'The winds and dragons: tiles with words instead of numbers. They make pungs and pairs, never chows.',
    cols: 8, rows: 2,
    frames: [
      { cap: 'Winds...', t: row('w', [E, S, W, N], 0.5, 0.5) },
      { cap: '...and dragons: 字牌, "word tiles"', ms: 2400, t: [...row('w', [E, S, W, N], 0.5, 0.5, { hl: 'gold' }), ...row('d', [R, G, Wh], 4.5, 0.5, { hl: 'gold' })] },
    ],
  },
  {
    id: 'terminals', cat: 'tiles', cn: '么九', en: 'Terminals', also: ['terminal'], py: 'yāo jiǔ', yue: 'yiu gau', lit: '"ones and nines"',
    text: 'The 1s and 9s of each suit. They sit at the edges, so they fit in fewer chows than middle tiles.',
    cols: 9, rows: 2,
    frames: [
      { cap: 'A suit from 1 to 9...', t: row('d', [9, 10, 11, 12, 13, 14, 15, 16, 17], 0, 0.5) },
      { cap: '...the ends are 么九, terminals', ms: 2400, t: row('d', [9, 10, 11, 12, 13, 14, 15, 16, 17], 0, 0.5, (i) => (i === 0 || i === 8 ? { hl: 'gold', s: 1.08 } : { o: 0.4 })) },
    ],
  },
  {
    id: 'bird', cat: 'tiles', cn: '么雞', en: 'The bird', also: ['1 Bamboo'], py: 'yāo jī', yue: 'yiu gai', lit: '"little one chicken"',
    text: 'The 1 of Bamboo, drawn as a bird. Players call it "the chicken" or "the sparrow".',
    cols: 7, rows: 2,
    frames: [
      { cap: 'Bamboo tiles show sticks...', t: row('b', [s(2), s(3), s(4)], 2, 0.4) },
      { cap: '...but the 1 is a bird: 么雞', ms: 2400, t: [...row('b', [s(2), s(3), s(4)], 3.2, 0.4, { o: 0.5 }), ['one', s(1), 1.5, 0.3, { hl: 'gold', s: 1.25 }]] },
    ],
  },
  {
    id: 'redgreenwhite', cat: 'tiles', cn: '中發白', en: 'Red, Green, White', also: ['dragons', 'dragon'], py: 'zhōng, fā, bái', yue: 'jung, faat, baak', lit: '"center, prosper, white"',
    text: 'The three dragons. 紅中 "red center", 發財 "get rich", 白板 "white board" (the blank tile with a frame).',
    cols: 7, rows: 2,
    frames: [
      { cap: '紅中 center · 發財 get rich · 白板 white board', ms: 2600, t: [['r', R, 1, 0.4, { hl: 'red' }], ['g', G, 3, 0.4, { hl: 'jade' }], ['w', Wh, 5, 0.4]] },
      { cap: 'Any dragon pung scores 1 fan', ms: 2200, t: [['r', R, 1, 0.4, { hl: 'gold' }], ['r2', R, 2, 0.4, { hl: 'gold' }], ['r3', R, 3, 0.4, { hl: 'gold' }], ['g', G, 5, 0.4, { o: 0.4 }], ['w', Wh, 6, 0.4, { o: 0.4 }]] },
    ],
  },
  {
    id: 'flowers', cat: 'tiles', cn: '花', en: 'Flowers', also: ['flower', 'seasons', 'season'], py: 'huā', yue: 'fa', lit: '"flowers"',
    text: 'The eight bonus tiles: plum, orchid, chrysanthemum, bamboo, and the four seasons. Set aside and replaced; yours (matching your seat number) score 1 fan.',
    cols: 8, rows: 2,
    frames: [
      { cap: '梅 蘭 菊 竹: plum, orchid, chrysanthemum, bamboo', t: row('f', [34, 35, 36, 37], 0, 0.5) },
      { cap: '春 夏 秋 冬: spring, summer, autumn, winter', ms: 2400, t: [...row('f', [34, 35, 36, 37], 0, 0.5, { o: 0.5 }), ...row('s', [38, 39, 40, 41], 4, 0.5, { hl: 'gold' })] },
    ],
  },

  // ---------------- sayings
  {
    id: 'sparrow', cat: 'sayings', cn: '麻雀', en: 'Sparrow', also: [], py: 'má què', yue: 'ma jeuk', lit: '"sparrow"',
    text: 'The Cantonese name for the game itself. People say the clatter of tiles sounds like chattering sparrows, which may be why the 1 of Bamboo is a bird. (Mandarin says 麻將, má jiàng.)',
    cols: 8, rows: 2,
    frames: [
      { cap: 'Clatter, clatter...', t: Array.from({ length: 6 }, (_, i) => [`t${i}`, 0, i * 1.2 + 0.4, (i % 2) * 0.3 + 0.3, { d: true, r: (i * 23 % 30) - 15 }]) },
      { cap: '麻雀: "sparrow", the Cantonese name for mahjong', ms: 2600, t: [['bird', s(1), 3.5, 0.3, { hl: 'gold', s: 1.3 }]], l: [['l', 0.2, 0.7, '麻雀'], ['r', 5.2, 0.7, 'ma jeuk']] },
    ],
  },
  {
    id: 'playmj', cat: 'sayings', cn: '打麻將', en: 'Play mahjong', also: [], py: 'dǎ má jiàng', yue: 'da ma jeuk (打麻雀)', lit: '"hit mahjong"',
    text: 'You don\'t "play" mahjong in Chinese, you "hit" it: 打 is the same verb as discarding a tile. "Let\'s 打牌!" means let\'s play.',
    cols: 8, rows: 2,
    frames: [
      { cap: '打: "hit"', t: [['x', 0, 3.5, 0, { d: true, r: -10 }]] },
      { cap: '打麻將: "hitting" mahjong, the click of tiles', ms: 2400, t: [['x', R, 3.5, 0.6, { hl: 'gold', r: 0 }]], l: [['l', 0.3, 0.8, '打!', 'big'], ['r', 5, 0.8, 'clack!', 'gold']] },
    ],
  },
  {
    id: 'gongxi', cat: 'sayings', cn: '恭喜發財', en: 'Gong hei fat choy', also: [], py: 'gōng xǐ fā cái', yue: 'gung hei fat choi', lit: '"congratulations, get rich"',
    text: 'A New Year greeting you\'ll hear around the table, often with a grin at someone holding Green Dragons: 發財, "get rich", is the Green Dragon\'s full name.',
    cols: 8, rows: 2,
    frames: [
      { cap: 'The Green Dragon is 發財, "get rich"', t: [['g', G, 3.5, 0.4, { hl: 'jade', s: 1.2 }]] },
      { cap: '恭喜發財! Wishing you prosperity', ms: 2600, t: [['g', G, 2.5, 0.4, { hl: 'gold' }], ['g2', G, 3.5, 0.4, { hl: 'gold' }], ['g3', G, 4.5, 0.4, { hl: 'gold' }]], l: [['l', 1.5, 1.75, '恭喜發財!', 'big']] },
    ],
  },
  {
    id: 'xiongdi', cat: 'sayings', cn: '兄弟', en: 'Bro', also: ['Xiōngdì', 'Xiongdi', 'Brother'], py: 'xiōng dì', yue: 'hing dai', lit: '"older brother, younger brother"',
    text: 'Brothers, and what friends call each other: "bro". You\'ll hear it across the table when someone takes your tile or wins. It\'s also the name of your friend Xiōngdì, who you can bring to any table. His one plan: pungs.',
    frames: [
      { cap: '兄弟 means "brothers"...', t: row('h', [E, E, E], 0, 0.3), l: [['l', 3.6, 0.5, '兄弟', 'big']] },
      { cap: '...and Xiōngdì only wants pungs', ms: 2600, t: row('h', [E, E, E], 0, 0.3).concat(row('k', [m(9), m(9), m(9)], 0, 1.7, { hl: true })), l: [['l', 3.6, 1.9, '碰! Bro!', 'big']] },
    ],
  },
  {
    id: 'xianggong', cat: 'sayings', cn: '相公', en: 'Dead hand', also: [], py: 'xiàng gōng', yue: 'seung gung', lit: '"the gentleman"',
    text: 'A hand with the wrong number of tiles (forgot to draw, or drew twice). It can never win. Teasing name: you\'re just "the gentleman" watching. The app keeps your count right, so this can\'t happen here.',
    cols: 9, rows: 2,
    frames: [
      { cap: 'Count: 1, 2, 3 ... 12?', t: row('h', [m(1), m(2), m(3), p(4), p(5), p(6), s(7), s(8), s(9), E, E, G], 0, 0.4, { s: 0.7 }).map((x, i) => [x[0], x[1], i * 0.7, x[3], x[4]]) },
      { cap: '相公: a tile short, so it can never win', ms: 2400, t: row('h', [m(1), m(2), m(3), p(4), p(5), p(6), s(7), s(8), s(9), E, E, G], 0, 0.4, { s: 0.7, o: 0.45 }).map((x, i) => [x[0], x[1], i * 0.7, x[3], x[4]]), l: [['l', 2.5, 0.5, '相公 ✕', 'big']] },
    ],
  },
];

// Size each stage to fit everything its frames show.
for (const w of WORDS) {
  let mx = 0, my = 0;
  for (const f of w.frames) {
    for (const t of f.t || []) { mx = Math.max(mx, t[2] + 1); my = Math.max(my, t[3] + 1.15); }
    for (const l of f.l || []) my = Math.max(my, l[2] + 0.5);
  }
  w.cols = Math.max(w.cols || 0, Math.ceil(mx));
  w.rows = Math.max(w.rows || 0, Math.round(my * 10) / 10);
}

export const WORD_BY_ID = Object.fromEntries(WORDS.map((w) => [w.id, w]));

// ------------------------------------------------------------ fan names in Chinese

const FAN_CN = [
  ['Chicken hand', '雞糊'], ['Self-drawn', '自摸'], ['Concealed hand', '門前清'], ['No flowers', '無花'],
  ['Own flower', '正花'], ['Own season', '正花'], ['Full bouquet', '一台花'], ['All chows', '平糊'],
  ['Red Dragon pung', '紅中'], ['Green Dragon pung', '發財'], ['White Dragon pung', '白板'], ['Dragon pung', '三元牌'],
  ['Seat wind pung', '門風'], ['Round wind pung', '圈風'], ['Last tile', '海底撈月'], ['Kong replacement', '槓上開花'],
  ['Robbing a kong', '搶槓'], ['All pungs', '對對糊'], ['Half flush', '混一色'], ['Seven pairs', '七對子'],
  ['Small three dragons', '小三元'], ['Full flush', '清一色'], ['Big three dragons', '大三元'], ['All honors', '字一色'],
  ['Small four winds', '小四喜'], ['Big four winds', '大四喜'], ['Thirteen orphans', '十三么'],
];
export function fanCN(name) {
  const hit = FAN_CN.find(([en]) => name.startsWith(en));
  return hit ? hit[1] : '';
}

// ------------------------------------------------------------ pronunciation

let voices = [];
function loadVoices() { voices = window.speechSynthesis ? speechSynthesis.getVoices() : []; }
if (typeof window !== 'undefined' && window.speechSynthesis) {
  loadVoices();
  speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
}
export const canSpeak = () => typeof window !== 'undefined' && !!window.speechSynthesis;

// Devices don't say whether a voice is male or female, so go by the names Apple, Microsoft and Google use.
const VOICE_NAMES = {
  girl: /female|sin-?ji|ting-?ting|mei-?jia|yu-?shu|shanshan|lili|hiugaai|hiumaan|tracy|huihui|yaoyao|xiao(?!dong)|hanhan|yating|flo\b|sandy|shelley|grandma|google/i,
  boy: /\bmale|aasing|li-?mu|binbin|bobo|han\b|wanlung|danny|kangkang|yun(xi|yang|jian|jhe|feng|hao|ze|xia)|zhiwei|eddy|reed|rocko|grandpa/i,
};

/**
 * Say Chinese text. lang: 'yue' (Cantonese) or 'zh' (Mandarin).
 * who: { voice: 'girl' | 'boy', pitch } picks a matching voice; if the device has none, the pitch is moved instead.
 */
export function speak(text, lang = 'yue', who = {}) {
  if (!canSpeak()) return false;
  if (!voices.length) loadVoices();
  const want = lang === 'yue' ? ['zh-HK', 'yue'] : ['zh-CN', 'zh-TW', 'cmn'];
  // Apple's novelty voices (Eddy, Flo and friends) sound robotic, so they come last.
  const novelty = (x) => /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i.test(x.name);
  const all = voices.filter((x) => want.some((w) => x.lang.replace('_', '-').startsWith(w))).sort((a, b) => novelty(a) - novelty(b));
  const match = VOICE_NAMES[who.voice] && all.find((x) => VOICE_NAMES[who.voice].test(x.name));
  const v = match || all[0];
  const u = new SpeechSynthesisUtterance(text);
  u.lang = v ? v.lang : want[0];
  if (v) u.voice = v;
  u.rate = 0.85;
  // Chinese voices are mostly female: without a male one, a low pitch stands in for a boy's voice.
  const shift = match || !who.voice ? 1 : who.voice === 'boy' ? 0.55 : 1.2;
  u.pitch = Math.max(0.1, Math.min(2, shift * (who.pitch || 1)));
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
  return true;
}

/** iPhones only allow speech after a tap has started some, so the first tap says nothing, quietly. */
export function primeSpeech() {
  if (!canSpeak()) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  speechSynthesis.speak(u);
}

// ------------------------------------------------------------ definitions on hover/tap

const MATCH = [];
for (const w of WORDS) {
  for (const name of [w.en, ...w.also]) {
    if (name.length < 3) continue;
    MATCH.push({ id: w.id, re: new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}s?\\b`, 'i') });
  }
}
MATCH.sort((a, b) => b.re.source.length - a.re.source.length); // longer phrases first

// Plain words that are too common in sentences to underline.
const SKIP = new Set(['set', 'draw', 'discard', 'wall', 'sets', 'meld', 'pair', 'ready', 'dragon', 'dragons', 'flower', 'flowers', 'season', 'seasons', 'limit', 'honor tile', 'terminal', 'shuffle']);
const ACTIVE = MATCH.filter((x) => !SKIP.has(x.re.source.replace(/\\b|s\?/g, '').toLowerCase()));

/** Underline vocabulary words (first time each appears) inside `el`. */
export function glossify(el) {
  if (!el || el.dataset.gl) return;
  el.dataset.gl = '1';
  const seen = new Set();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('a, button, .term, .tile, .cn, svg') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (let node of nodes) {
    for (const { id, re } of ACTIVE) {
      if (seen.has(id)) continue;
      const mt = re.exec(node.nodeValue);
      if (!mt) continue;
      seen.add(id);
      const after = node.splitText(mt.index);
      const rest = after.splitText(mt[0].length);
      const span = document.createElement('span');
      span.className = 'term';
      span.dataset.term = id;
      span.tabIndex = 0;
      span.textContent = after.nodeValue;
      after.replaceWith(span);
      node = rest;
    }
  }
}

export function termTip(id) {
  const w = WORD_BY_ID[id];
  if (!w) return '';
  return `<div class="tip-term"><span class="cn big">${w.cn}</span><div><b>${w.en}</b><em>Mandarin ${w.py}${w.yue ? ` · Cantonese ${w.yue}` : ''}</em></div></div>
    <p class="tip-kind">Literally ${w.lit}</p><p>${w.text}</p><p class="tip-more">Tap again to see it animated</p>`;
}

/** Areas of the app where words get underlined. */
export const GLOSS_AREAS = '.rule-text, .bubble p, .coach-text p, .feedback, .tile-group > p, .set-card > p, .intro, .story-outro p, .sheet p.small';
