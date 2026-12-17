// Headless check of the engine and bots: plays many hands bot against bot.
// Run: node tools/sim.mjs [hands=300] [levels=easy,normal,auntie,normal] [minFan=0]

import { Game } from '../js/game.js';
import { botController } from '../js/bots.js';
import { toCounts } from '../js/hand.js';

const N = +(process.argv[2] || 300);
const levels = (process.argv[3] || 'easy,normal,auntie,normal').split(',');
const minFan = +(process.argv[4] || 0);
const SEED = +(process.env.SEED || 1000); // SEED=… to replay or vary runs

// Seeded random, so a failure can be replayed.
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const wins = [0, 0, 0, 0], dealIns = [0, 0, 0, 0], pts = [0, 0, 0, 0];
let draws = 0, selfDraws = 0, totalFan = 0, problems = 0;
const fanNames = {};
const t0 = Date.now();

for (let h = 0; h < N; h++) {
  // Rotate seats so no level always sits in the same place.
  const rot = h % 4;
  const seatLevels = [0, 1, 2, 3].map((s) => levels[(s + rot) % 4]);
  const g = new Game({ minFan, length: 'one', rnd: mulberry32(SEED + h), controllers: seatLevels.map((l) => botController(l, 'instant')) });
  g.on((type, d, game) => {
    if (type === 'discard' || type === 'claim') {
      // Tile conservation: 144 tiles at all times.
      let n = game.wall.length;
      for (const p of game.p) n += p.hand.length + p.flowers.length + p.discards.filter((x) => !x.claimed).length + p.melds.reduce((s, m) => s + m.tiles.length, 0);
      if (n !== 144) { problems++; console.log('tile count', n, 'hand', h); }
      const counts = toCounts(game.p.flatMap((p) => p.hand));
      if (counts.some((x) => x > 4)) { problems++; console.log('more than 4 copies', h); }
    }
  });
  await g.playMatch();
  const r = g.lastResult;
  if (r.drawGame) draws++;
  else {
        wins[(r.winner + rot) % 4]++;
    if (r.selfDraw) selfDraws++; else dealIns[(r.from + rot) % 4]++;
    totalFan += r.score.fan;
    for (const i of r.score.items) fanNames[i.name.replace(/ \(.*\)/, '')] = (fanNames[i.name.replace(/ \(.*\)/, '')] || 0) + 1;
    if (r.score.handFan < minFan) { problems++; console.log('won below min fan', h); }
  }
  for (let s = 0; s < 4; s++) pts[(s + rot) % 4] += r.delta[s];
}

console.log(`${N} hands in ${((Date.now() - t0) / 1000).toFixed(1)}s, min fan ${minFan}`);
console.log('levels        ', levels.join('  '));
console.log('wins          ', wins.join('  '), ` draws ${draws}, self-drawn ${selfDraws}`);
console.log('dealt in      ', dealIns.join('  '));
console.log('points        ', pts.join('  '));
console.log('average fan   ', (totalFan / Math.max(1, N - draws)).toFixed(2));
console.log('fan patterns  ', Object.entries(fanNames).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(', '));
console.log(problems ? `PROBLEMS: ${problems}` : 'no problems');
process.exit(problems ? 1 : 0);
