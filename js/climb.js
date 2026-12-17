// The Climb: nine tables, each tougher than the last, ending with the three aunties.
// The player picks a game length once and keeps it for the whole climb. Who sits down and the minimum fan
// are rolled at random for each try. Progress is saved after every hand.

import { climb, saveClimb, freshClimb, settings } from './store.js';
import { BRO } from './cast.js';

export const CLIMB = [
  { cn: '窗邊', title: 'The Window Table', levels: ['easy', 'easy', 'easy'], fans: [0],
    intro: 'So you want to play the aunties? Everyone climbs the same way: nine tables, one at a time. Come first at this one and I\'ll walk you to the next.',
    win: 'First table, first place! They\'re already asking who taught you.' },
  { cn: '水滾', title: 'Kettle\'s On', levels: ['easy', 'easy', 'normal'], fans: [0],
    intro: 'Two of these three are here for the tea. The third is here to win. See if you can tell which.',
    win: 'You spotted the serious one, didn\'t you? Good eyes.' },
  { cn: '麵檔', title: 'The Noodle Break', levels: ['easy', 'normal', 'normal'], fans: [0],
    intro: 'The kitchen is on its break, and the kitchen plays fast. Don\'t let your noodles go cold thinking.',
    win: 'You won, and your noodles are still warm. Perfect timing.' },
  { cn: '雨夜', title: 'Rainy Thursday', levels: ['normal', 'normal', 'normal'], fans: [0, 1],
    intro: 'Nobody here gives tiles away. From now on, check the minimum fan before you sit down.',
    win: 'Three solid players, and you came out on top. The rain can stop now.' },
  { cn: '靜角', title: 'The Quiet Corner', levels: ['normal', 'normal', 'hard'], fans: [0, 1],
    intro: 'Hear that? Nothing. One of them is watching every tile you throw. Watch theirs too.',
    win: 'They still didn\'t say a word. But I saw an eyebrow go up.' },
  { cn: '燈籠', title: 'The Lantern Room', levels: ['normal', 'hard', 'hard'], fans: [0, 1],
    intro: 'Upstairs, by lantern light. When someone has called two or three sets, throw safe tiles: ones they\'ve thrown themselves.',
    win: 'Safe when it mattered and quick when it counted. Up we go.' },
  { cn: '高手', title: 'The Sharp Table', levels: ['hard', 'hard', 'hard'], fans: [1, 2],
    intro: 'Three sharp players, no passengers. A quick cheap hand may not be enough here, so plan your fan early.',
    win: 'I\'ve seen people try this table for years. You made it look like tea and biscuits.' },
  { cn: '後房', title: 'The Back Room', levels: ['hard', 'hard', 'auntie'], fans: [1, 2],
    intro: 'One of the aunties came down to see what the noise is about. She\'ll report back to the others. Make it a good report.',
    win: 'She\'s gone to fetch the other two. Sit up straight.' },
  { cn: '三姑', title: 'The Aunties', levels: ['auntie', 'auntie', 'auntie'], fans: [1, 2], host: 'mei',
    intro: '"So this is the one who beat the whole tea house." Auntie Mei pours you a cup. "Drink up, dear. We won\'t go easy."',
    win: 'Auntie Mei puts down her tiles and laughs. "Well! Move over, girls. We have a new regular." You bested the aunties. There is nobody left to beat.' },
];

const AUNTIES = ['mei', 'fong', 'lan'];
const REGULARS = ['lily', 'tao', 'kai', 'bao', 'wen', 'ho', 'chan', 'yip', 'ng'];

function shuffled(list, rnd) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Random players, seats and minimum fan for table i. Bro plays at about Normal, so he only fills Normal seats. */
export function rollSetup(i, rnd = Math.random) {
  const t = CLIMB[i];
  const aunties = shuffled(AUNTIES, rnd), regulars = shuffled(REGULARS, rnd);
  let bro = rnd() < 0.3;
  const seats = shuffled(t.levels, rnd).map((level) => {
    if (level === 'auntie') return { id: aunties.pop(), level };
    if (level === 'normal' && bro) { bro = false; return { id: BRO, level }; }
    return { id: regulars.pop(), level };
  });
  return { cast: seats.map((s) => s.id), levels: seats.map((s) => s.level), minFan: t.fans[Math.floor(rnd() * t.fans.length)] };
}

/** Begin a new climb with a game length that stays put until the end. */
export function startClimb(length) {
  Object.assign(climb(), freshClimb(), { length, setup: rollSetup(0) });
  saveClimb();
}
export function clearClimb() { Object.assign(climb(), freshClimb()); saveClimb(); }

/** Everything startGame needs for the table the player has reached, or null if there's none to play. */
export function climbGame() {
  const c = climb();
  if (!c.length || c.done) return null;
  if (!c.setup) { c.setup = rollSetup(c.table); saveClimb(); }
  const s = settings();
  return { climb: c.table, level: 'normal', ...c.setup, length: c.length, speed: s.speed, coach: s.coach, resume: c.match || undefined };
}

/** Keep the score between hands, so a long game survives closing the app. */
export function saveClimbMatch(match) { climb().match = match; saveClimb(); }

/** The table is over. First place moves up; anything else means a new try with new faces. */
export function settleClimb(won) {
  const c = climb();
  c.match = null;
  if (won) { c.table++; c.tries = 0; } else c.tries++;
  c.done = c.table >= CLIMB.length;
  c.setup = c.done ? null : rollSetup(c.table);
  saveClimb();
}
