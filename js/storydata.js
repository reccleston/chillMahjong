// Story mode: "Grandma's Tea House". Chapters teach the game step by step.
//
// Page types
//   talk     { who, text, rows?: [{ label, tiles, groups? }] }
//   pick     { who, text, tiles, check: (pickedTiles) => bool, need?, right, wrong }  tap tiles, then Check
//   choose   { who, text, rows?, options: [{ label, correct, why }] }
//   discard  { who, text, hand }                       pick the best discard; the coach explains
//   claim    { who, text, hand, tile, from: 'left'|'across'|'right', options, answer, why }
//   waits    { who, text, hand, candidates }           tap every tile that would win
//   game     { id }                                     play a real hand

const m = (n) => n - 1, p = (n) => 8 + n, s = (n) => 17 + n;
const E = 27, S = 28, W = 29, N = 30, R = 31, G = 32, Wh = 33;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const CHAPTERS = [
  {
    id: 'ch1', cn: '雨夜', title: 'A Rainy Evening', blurb: 'Meet Grandma and the three suits.',
    pages: [
      { type: 'talk', who: 'nainai', text: "There you are! Come in out of the rain. Welcome to the <b>Jade Kettle</b>, my little tea house. Tonight I'll teach you mahjong, the way my grandmother taught me." },
      { type: 'talk', who: 'nainai', text: 'A mahjong set has <b>144 tiles</b>. Most of them belong to <b>three suits</b>, numbered 1 to 9.',
        rows: [{ label: 'Dots 筒', tiles: range(9, 17) }, { label: 'Bamboo 條', tiles: range(18, 26) }, { label: 'Characters 萬', tiles: range(0, 8) }] },
      { type: 'talk', who: 'nainai', text: 'There are <b>four copies</b> of every tile. So the suits make 3 suits × 9 numbers × 4 copies = <b>108 tiles</b>.',
        rows: [{ label: 'Four copies of 3 Dots', tiles: [p(3), p(3), p(3), p(3)] }] },
      { type: 'talk', who: 'nainai', text: "Dots and Bamboo you can count. <b>Characters</b> show a Chinese number on top, with 萬 below. Can't read them yet? Look at the little number in the corner. I put it there for you.",
        rows: [{ label: '一 二 三 四 五 六 七 八 九', tiles: range(0, 8) }] },
      { type: 'talk', who: 'nainai', text: 'One more thing: the <b>1 of Bamboo</b> is drawn as a little bird, not a stick. People forget that one! In Cantonese we even call the whole game 麻雀, "ma jeuk": the <b>sparrow</b>. Listen to the tiles clatter and you\'ll hear why.',
        rows: [{ label: '1 Bamboo', tiles: [s(1)] }] },
      { type: 'pick', who: 'nainai', text: 'Your turn. Tap <b>every Bamboo tile</b>, then press Check.',
        tiles: [p(4), s(3), m(7), s(1), p(9), s(8), m(2), Wh, s(5), p(1)],
        check: (sel, tiles) => sameSet(sel, tiles.filter((t) => t >= 18 && t <= 26)),
        autoNext: true, // a correct answer moves straight on to the next puzzle
        right: 'Lovely. And you spotted the bird!', wrong: 'Not quite. Bamboo tiles have green and blue sticks, and the 1 is the bird.' },
      { type: 'pick', who: 'nainai', text: 'Now tap <b>all the 5s</b>, in any suit.',
        tiles: [m(5), p(6), s(5), m(3), p(5), s(4), E, m(8), p(2)],
        check: (sel, tiles) => sameSet(sel, tiles.filter((t) => t < 27 && t % 9 === 4)),
        right: "Good eyes. 五 is five in Chinese.", wrong: 'Look for five dots, five sticks, and the character 五.' },
    ],
  },
  {
    id: 'ch2', cn: '風與龍', title: 'Winds, Dragons, Flowers', blurb: 'The honor tiles and the bonus tiles.',
    pages: [
      { type: 'talk', who: 'nainai', text: 'The rest of the tiles are <b>honors</b>. First the four <b>winds</b>: East, South, West and North.',
        rows: [{ label: '東 East · 南 South · 西 West · 北 North', tiles: [E, S, W, N] }] },
      { type: 'talk', who: 'nainai', text: 'Then the three <b>dragons</b>: Red 中, Green 發, and White, a blank tile with a blue frame.',
        rows: [{ label: 'Red · Green · White', tiles: [R, G, Wh] }] },
      { type: 'talk', who: 'nainai', text: 'Four copies of each honor too: 7 honors × 4 = <b>28 tiles</b>. Honors have no numbers, so they can never go in a row. They only make matching groups.' },
      { type: 'talk', who: 'nainai', text: "Last, the <b>bonus tiles</b>: four flowers and four seasons, only one of each. When you draw one, set it aside face up and draw another. They're little gifts that can add to your score.",
        rows: [{ label: 'Flowers: plum, orchid, chrysanthemum, bamboo', tiles: [34, 35, 36, 37] }, { label: 'Seasons: spring, summer, autumn, winter', tiles: [38, 39, 40, 41] }] },
      { type: 'talk', who: 'nainai', text: 'So all together: <b>108</b> suit tiles + <b>28</b> honors + <b>8</b> bonus tiles = <b>144</b>. That\'s the whole set!' },
      { type: 'pick', who: 'nainai', text: 'Tap <b>the dragons</b>.',
        tiles: [E, R, p(1), Wh, N, s(2), G, m(9)],
        check: (sel, tiles) => sameSet(sel, tiles.filter((t) => t >= 31 && t <= 33)),
        right: "That's it. Don't forget the White Dragon: it looks empty, but it counts!", wrong: 'Dragons are 中, 發 and the blue-framed blank tile.' },
      { type: 'choose', who: 'nainai', text: 'A little quiz. How many <b>East Wind</b> tiles are in a set?',
        rows: [{ label: '', tiles: [E] }],
        options: [{ label: '1', why: 'Only the flowers and seasons come one of each.' }, { label: '2', why: 'There are more than that.' }, { label: '4', correct: true, why: 'Yes: every suit and honor tile comes in fours.' }] },
    ],
  },
  {
    id: 'ch3', cn: '組合', title: 'Making Sets', blurb: 'Cousin Lily shows chows, pungs, kongs and pairs.',
    pages: [
      { type: 'talk', who: 'lily', text: "Hi cousin! Grandma asked me to show you <b>sets</b>. A winning hand is built from sets, so this is the important bit." },
      { type: 'talk', who: 'lily', text: 'A <b>chow</b> (吃) is three tiles <b>in a row</b>, all in the <b>same suit</b>.',
        rows: [{ label: 'Chow: 3-4-5 of Dots', tiles: [p(3), p(4), p(5)] }, { label: 'Chow: 7-8-9 of Characters', tiles: [m(7), m(8), m(9)] }] },
      { type: 'talk', who: 'lily', text: 'A <b>pung</b> (碰) is <b>three identical tiles</b>. Any tile can make a pung, honors too.',
        rows: [{ label: 'Pung of 6 Bamboo', tiles: [s(6), s(6), s(6)] }, { label: 'Pung of Red Dragons', tiles: [R, R, R] }] },
      { type: 'talk', who: 'lily', text: 'A <b>kong</b> (槓) is <b>four identical tiles</b>. It counts as one set, like a pung, but you draw an extra tile after you make one.',
        rows: [{ label: 'Kong of North Wind', tiles: [N, N, N, N] }] },
      { type: 'talk', who: 'lily', text: 'And a <b>pair</b>: two identical tiles. Every normal winning hand needs exactly one pair. People call it the "eyes" (眼).',
        rows: [{ label: 'Pair of 2 Characters', tiles: [m(2), m(2)] }] },
      { type: 'pick', who: 'lily', text: 'Find a <b>chow</b>: tap the three tiles that make one.',
        tiles: [m(2), p(4), s(7), p(6), R, p(5), m(9)], need: 3,
        check: (sel) => isChow(sel),
        right: '4-5-6 of Dots. Three in a row, one suit.', wrong: 'A chow needs three numbers in a row, all from the same suit.' },
      { type: 'pick', who: 'lily', text: 'Now find a <b>pung</b>.',
        tiles: [G, s(3), G, m(4), s(4), G, s(5)], need: 3,
        check: (sel) => sel.length === 3 && sel.every((t) => t === sel[0]),
        right: 'Three Green Dragons. Dragon pungs even score points!', wrong: 'A pung is three of exactly the same tile. (3-4-5 of Bamboo is a chow, not a pung.)' },
      { type: 'choose', who: 'lily', text: 'Is this a chow?', rows: [{ label: '', tiles: [E, S, W] }],
        options: [{ label: 'Yes', why: 'Tricky! Winds have no numbers, so honors can never make a chow.' }, { label: 'No', correct: true, why: 'Right. Honors only make pungs, kongs and pairs.' }] },
      { type: 'choose', who: 'lily', text: 'And this one?', rows: [{ label: '', tiles: [m(3), p(4), s(5)] }],
        options: [{ label: 'Yes', why: 'The numbers are in a row, but a chow must be one suit.' }, { label: 'No', correct: true, why: 'Right: three different suits.' }] },
      { type: 'choose', who: 'lily', text: 'Last one.', rows: [{ label: '', tiles: [s(7), s(8), s(9)] }],
        options: [{ label: 'Yes', correct: true, why: '7-8-9 of Bamboo is a chow.' }, { label: 'No', why: 'Look again: same suit, in a row.' }] },
    ],
  },
  {
    id: 'ch4', cn: '胡牌', title: 'The Winning Shape', blurb: 'Four sets and a pair.',
    pages: [
      { type: 'talk', who: 'nainai', text: 'Now the heart of mahjong. You hold <b>13 tiles</b>. You win when a tile makes <b>14 tiles</b> that split into <b>four sets plus one pair</b>.' },
      { type: 'talk', who: 'nainai', text: "Here's a winning hand. Two chows, two pungs and a pair: 3 + 3 + 3 + 3 + 2 = 14.",
        rows: [{ label: 'chow · chow · pung · pung · pair', groups: [[m(1), m(2), m(3)], [p(4), p(5), p(6)], [s(8), s(8), s(8)], [R, R, R], [E, E]] }] },
      { type: 'talk', who: 'nainai', text: "When you're one tile away from winning, you are <b>ready</b>. Then you watch for your tile: from the wall, or from anyone's discard." },
      { type: 'waits', who: 'nainai', text: 'This hand is ready. <b>Tap every tile that would win</b>, then Check.',
        hand: [m(1), m(2), m(3), p(4), p(5), p(6), s(7), s(8), R, R, R, E, E],
        candidates: [s(5), s(6), s(9), E, p(7), R],
        right: '6 or 9 of Bamboo finishes the 7-8 chow. Waiting on both ends is a good wait.', },
      { type: 'waits', who: 'nainai', text: 'Another one. Which tiles win here?',
        hand: [p(2), p(3), p(4), p(5), p(5), p(5), m(7), m(8), m(9), s(3), s(3), G, G],
        candidates: [s(3), G, p(5), s(4), p(1)],
        right: 'Two pairs: either one can become a pung, and the other stays as your pair. So 3 Bamboo or Green Dragon wins.' },
      { type: 'waits', who: 'nainai', text: 'A harder one. Look closely at the Bamboo.',
        hand: [s(2), s(3), s(4), s(5), m(6), m(7), m(8), p(1), p(1), p(1), Wh, Wh, Wh],
        candidates: [s(1), s(2), s(5), s(6), s(3)],
        right: '2-3-4-5 of Bamboo: a 2 makes 2-2 (pair) + 3-4-5, and a 5 makes 2-3-4 + 5-5. Splitting tiles different ways is the trick of mahjong.' },
      { type: 'talk', who: 'nainai', text: 'Two <b>special hands</b> also win, without the four-sets shape. <b>Seven pairs</b>, and the rare <b>Thirteen Orphans</b>: one of every 1, 9, wind and dragon, plus one extra.',
        rows: [{ label: 'Seven pairs', groups: [[m(1), m(1)], [m(5), m(5)], [p(3), p(3)], [p(8), p(8)], [s(2), s(2)], [N, N], [G, G]] },
          { label: 'Thirteen orphans', tiles: [m(1), m(9), p(1), p(9), s(1), s(9), E, S, W, N, R, G, Wh, Wh] }] },
    ],
  },
  {
    id: 'ch5', cn: '摸打', title: 'Draw, Then Discard', blurb: 'Uncle Bao teaches what to throw away.',
    pages: [
      { type: 'talk', who: 'bao', text: "Ha! So you're Grandma's new student. Let me show you a <b>turn</b>. Draw one tile from the wall, then discard one. You always end your turn with 13." },
      { type: 'talk', who: 'bao', text: 'Turns go <b>counter-clockwise</b>: after you, the player on your <b>right</b> plays. So the player on your <b>left</b> plays just before you. Remember that, it matters soon.' },
      { type: 'talk', who: 'bao', text: 'What to throw away? Keep tiles that <b>work together</b>. Let go of <b>lonely</b> ones: a single honor, or a 1 or 9 with nothing near it, is usually first to go.' },
      { type: 'discard', who: 'bao', text: "You just drew. <b>Tap the tile you'd discard.</b>",
        hand: [m(1), m(2), m(3), p(3), p(4), p(7), p(8), p(9), s(5), s(5), s(6), s(7), s(8), N] },
      { type: 'discard', who: 'bao', text: 'Next turn. What goes this time?',
        hand: [m(2), m(3), m(4), p(9), p(5), p(6), s(3), s(4), s(5), s(7), s(7), m(6), m(7), m(8)] },
      { type: 'discard', who: 'bao', text: 'A thinking one. Nothing is completely alone. Which tile helps you least?',
        hand: [m(1), m(2), p(4), p(5), s(6), s(7), s(8), m(7), m(7), m(7), Wh, Wh, p(9), p(9)] },
      { type: 'talk', who: 'bao', text: "That's the secret: <b>two tiles in the middle</b> like 4-5 can become a chow with a 3 or a 6. An <b>edge</b> like 1-2 only takes a 3. More ways to improve means you get ready sooner." },
    ],
  },
  {
    id: 'ch6', cn: '吃碰槓', title: 'Calling Tiles', blurb: 'Pung, chow and kong from other players.',
    pages: [
      { type: 'talk', who: 'lily', text: "You don't only get tiles from the wall. When someone discards a tile you need, you can <b>call</b> it!" },
      { type: 'talk', who: 'lily', text: '<b>Pung</b> 碰: hold two of the tile, and you can take it from <b>anyone</b>. <b>Kong</b> 槓: hold three. You show the set face up, then discard (after a kong, draw a replacement first).' },
      { type: 'talk', who: 'lily', text: '<b>Chow</b> 吃: only from the player on your <b>left</b>, the one who plays just before you.' },
      { type: 'talk', who: 'lily', text: "And you <b>say it out loud</b>, so everyone knows! 碰 \"pung\" (some say \"pong\"), 吃 \"chow\" (around here we shout 上, \"seung\"), 槓 \"kong\". And when you win: 食糊, \"sik wu\"! Or 自摸, \"zimo\", if you drew the winning tile yourself. Every word is in <b>Words &amp; Sayings</b> on the main menu.",
        rows: [{ label: '碰 pung · 吃 chow · 槓 kong', groups: [[R, R, R], [p(3), p(4), p(5)], [N, N, N, N]] }] },
      { type: 'talk', who: 'lily', text: 'If two people want the same tile: <b>a win beats everything</b>, and a pung or kong beats a chow. Calling skips everyone in between, so play jumps to you.' },
      { type: 'talk', who: 'lily', text: "Calling makes your hand <b>open</b>. That's fine! But a hand with no calls is <b>concealed</b> and earns an extra fan, so don't call everything." },
      { type: 'claim', who: 'lily', text: 'Uncle Bao (across from you) discards a <b>Red Dragon</b>. What do you do?',
        hand: [m(2), m(3), m(4), p(6), p(7), s(2), s(2), s(5), s(6), s(7), R, R, N], tile: R, from: 'across',
        options: ['pung', 'pass'], answer: 'pung',
        why: 'Pung! You hold two Red Dragons, so you can take it from anyone. A dragon pung scores 1 fan, and it finishes a set.' },
      { type: 'claim', who: 'lily', text: 'The player on your <b>right</b> discards <b>5 Dots</b>. You have 4 and 6 of Dots.',
        hand: [m(1), m(2), m(3), p(4), p(6), s(3), s(4), s(5), s(8), s(8), W, W, G], tile: p(5), from: 'right',
        options: ['chow', 'pass'], answer: 'pass',
        why: "Pass. It would make a chow, but you can only chow from the player on your <b>left</b>. The player on your right plays after you." },
      { type: 'claim', who: 'lily', text: 'Now the player on your <b>left</b> discards <b>3 Bamboo</b>.',
        hand: [m(5), m(6), m(7), p(2), p(2), p(2), s(4), s(5), s(9), m(9), m(9), E, p(8)], tile: s(3), from: 'left',
        options: ['chow', 'pass'], answer: 'chow',
        why: 'Chow! It comes from your left, and 3-4-5 of Bamboo finishes a set. That brings you a step closer to ready.' },
      { type: 'claim', who: 'lily', text: "You're ready and waiting. The player on your <b>left</b> discards <b>9 Characters</b>.",
        hand: [m(7), m(8), p(1), p(2), p(3), s(4), s(4), s(4), G, G, G, E, E], tile: m(9), from: 'left',
        options: ['win', 'chow', 'pass'], answer: 'win',
        why: "Win! 7-8-9 of Characters completes your hand. A win beats every other call. Always check for a win before a chow!" },
    ],
  },
  {
    id: 'ch7', cn: '算番', title: 'Counting Fan', blurb: 'Grandpa Wen explains scoring.',
    pages: [
      { type: 'talk', who: 'wen', text: "Mm. When you win, you count <b>fan</b> (番): points for special features of your hand. More fan, more points. Each fan roughly doubles the payout." },
      { type: 'talk', who: 'wen', text: 'Easy fan to aim for: <b>self-drawn</b> win (1), <b>concealed</b> hand with no calls (1), a <b>dragon pung</b> (1 each), a pung of <b>your seat wind</b> or the <b>round wind</b> (1), <b>no flowers</b> (1).',
        rows: [{ label: 'A dragon pung: 1 fan', tiles: [G, G, G] }] },
      { type: 'talk', who: 'wen', text: 'Bigger ones: <b>All pungs</b> (3), <b>Half flush</b>: one suit plus honors (3), <b>Full flush</b>: one suit only (7). And a few rare limit hands.',
        rows: [{ label: 'Half flush: Bamboo + honors', groups: [[s(1), s(2), s(3)], [s(5), s(5), s(5)], [s(7), s(8), s(9)], [E, E, E], [R, R]] }] },
      { type: 'talk', who: 'wen', text: 'Who pays? Win on a discard: <b>the discarder pays double</b>. Win by drawing it yourself: <b>everyone pays</b>. Here we play with <b>no minimum</b>, so any complete hand wins. Many tables require 3 fan: you can set that in Settings when you feel ready.' },
      { type: 'choose', who: 'wen', text: 'Which hand scores <b>more fan</b>?',
        rows: [{ label: 'Hand A', groups: [[m(2), m(2), m(2)], [p(7), p(7), p(7)], [s(4), s(4), s(4)], [R, R, R], [N, N]] }, { label: 'Hand B', groups: [[m(1), m(2), m(3)], [p(3), p(4), p(5)], [s(6), s(7), s(8)], [m(5), m(6), m(7)], [p(9), p(9)]] }],
        options: [{ label: 'Hand A', correct: true, why: 'All pungs (3) plus a dragon pung (1): at least 4 fan. Hand B is all chows: 1 fan.' }, { label: 'Hand B', why: 'Hand B is all chows, worth 1 fan. Hand A is all pungs (3) with a dragon pung (1).' }] },
      { type: 'choose', who: 'wen', text: 'All Dots, plus a pung of East Wind. What is this called?',
        rows: [{ label: '', groups: [[p(1), p(2), p(3)], [p(4), p(4), p(4)], [p(6), p(7), p(8)], [E, E, E], [p(9), p(9)]] }],
        options: [{ label: 'Full flush', why: 'Full flush is one suit with no honors. The East Winds make it a half flush.' }, { label: 'Half flush', correct: true, why: 'Yes: one suit plus honors is a half flush, 3 fan.' }, { label: 'All pungs', why: 'It has chows in it, so not all pungs.' }] },
    ],
  },
  {
    id: 'ch8', cn: '家庭夜', title: 'Family Game Night', blurb: 'Your first real hand, with Grandma at your shoulder.',
    pages: [
      { type: 'talk', who: 'nainai', text: "That's everything you need. Lily, Little Tao and Uncle Bao are setting up the table. I'll sit right behind you and whisper tips." },
      { type: 'talk', who: 'nainai', text: "Tap a tile to lift it, then press <b>Discard</b>. Changed your mind? Tap it again to put it back. When someone discards something you can use, buttons appear: <b>Pung</b>, <b>Chow</b>, <b>Win</b>, or <b>Pass</b>. Stuck? Press <b>Hint</b>." },
      { type: 'game', id: 'ch8' },
    ],
  },
  {
    id: 'ch9', cn: '梅姨', title: 'Auntie Mei Arrives', blurb: 'The tea house regulars want a game.',
    pages: [
      { type: 'talk', who: 'mei', text: "Oh? Grandma's grandchild is learning mahjong? How sweet. Sit, sit. <b>We</b> don't play gently, dear." },
      { type: 'talk', who: 'nainai', text: "The aunties chase big hands, and they notice when you're getting close. Watch their calls. If someone has three sets face up, discard tiles they've already thrown away: those are safer. No tips from me this time, but you can still press <b>Hint</b>." },
      { type: 'game', id: 'ch9' },
    ],
  },
];

export const STORY_GAMES = {
  ch8: {
    level: 'easy', cast: ['lily', 'tao', 'bao'], coach: true,
    intro: "Here we go! Remember: lonely tiles out, tiles that work together stay. I'll suggest a move each turn and tell you why.",
    outroWin: "You won your very first hand! I knew it. Your great-grandmother would be proud.",
    outroLose: "That's mahjong: luck and skill take turns. You played well. Try again, or go meet the aunties when you're ready.",
  },
  ch9: {
    level: 'auntie', cast: ['mei', 'fong', 'lan'], coach: false,
    intro: 'Auntie Mei shuffles the tiles with a clatter. "Let\'s see what Grandma taught you."',
    introBy: 'mei', outroBy: 'mei',
    outroWin: 'Auntie Mei sets down her tea. "Well! Beaten by a beginner. Come back on Thursday. We\'ll have a seat for you." You are a tea house regular now.',
    outroLose: '"Not bad for a first night, dear." Auntie Mei pats your hand. "Come back on Thursday. We\'ll have a seat for you." The Play menu has the aunties any time you want a rematch.',
  },
};

function sameSet(a, b) {
  if (a.length !== b.length) return false;
  const x = a.slice().sort((p1, p2) => p1 - p2), y = b.slice().sort((p1, p2) => p1 - p2);
  return x.every((v, i) => v === y[i]);
}

function isChow(sel) {
  if (sel.length !== 3) return false;
  const t = sel.slice().sort((a, b) => a - b);
  return t[0] < 27 && Math.floor(t[0] / 9) === Math.floor(t[2] / 9) && t[1] === t[0] + 1 && t[2] === t[0] + 2;
}
