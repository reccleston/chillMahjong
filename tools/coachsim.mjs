// How well do the hints play? Seat 0 always follows the coach, against three bots. Also checks the hints never fail.
// SEED=n varies the deals. Run: node tools/coachsim.mjs [hands=200] [level=normal] [minFan=3] [blind]   ("blind": the coach ignores the minimum)

import { Game } from '../js/game.js';
import { botController } from '../js/bots.js';
import { adviseTurn, adviseClaim } from '../js/coach.js';

const [N = 200, level = 'normal', minFan = 3, blind] = process.argv.slice(2);
function rng(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const view = (g) => (blind ? Object.create(g, { opts: { value: { ...g.opts, minFan: 0 } } }) : g);
const coach = {
  async decideTurn(g, s, o) { return adviseTurn(view(g), s, o).action; },
  async decideClaim(g, s, t, o, from) { return adviseClaim(view(g), s, t, o, from).action; },
};
let wins = 0, others = 0, draws = 0, dealt = 0, pts = 0, fan = 0;
for (let h = 0; h < +N; h++) {
  const g = new Game({ minFan: +minFan, length: 'one', dealer: h % 4, rnd: rng(+(process.env.SEED || 5000) + h), controllers: [coach, ...[1, 2, 3].map(() => botController(level, 'instant'))] });
  await g.playMatch();
  const r = g.lastResult;
  if (r.drawGame) draws++; else if (r.winner === 0) { wins++; fan += r.score.fan; } else { others++; if (!r.selfDraw && r.from === 0) dealt++; }
  pts += r.delta[0];
}
console.log(`${N} hands vs ${level}, min fan ${minFan}${blind ? ', ignoring the minimum' : ''}: coach won ${wins} (avg ${(fan / Math.max(1, wins)).toFixed(1)} fan), others ${others}, draws ${draws}, dealt in ${dealt}, points ${pts}`);
