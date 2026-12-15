// What a hand could realistically score, so hints don't steer you into a hand too cheap for the table.

import { isHonor, isDragon, suitOf } from './tiles.js';
import { toCounts, shanten, winningTiles } from './hand.js';
import { scoreHand } from './scoring.js';

const sum = (items) => items.reduce((s, [, f]) => s + f, 0);

/** Fan for a pung of this tile in this seat: dragons 1, your own wind 1, the round wind 1. */
function honorFan(game, seat, t) {
  if (isDragon(t)) return 1;
  return (t - 27 === game.seatWind(seat) ? 1 : 0) + (t - 27 === game.roundWind ? 1 : 0);
}

function flowerItems(game, seat) {
  const fl = game.p[seat].flowers, wind = game.seatWind(seat), out = [];
  if (!fl.length) return [['no flowers', 1]];
  for (const [from, own, all] of [[34, 'own flower', 'all four flowers'], [38, 'own season', 'all four seasons']]) {
    const set = fl.filter((t) => t >= from && t < from + 4);
    if (set.length === 4) out.push([all, 2]);
    else if (set.includes(from + wind)) out.push([own, 1]);
  }
  return out;
}

/**
 * The best fan this hand can aim for when winning on a discard (drawing the tile yourself adds 1).
 * hand: the tiles held, before drawing (13 less 3 per meld) or just after a call (one more).
 * Exact when the hand is ready, otherwise a sensible guess. Returns { fan, items: [[name, fan]], exact }.
 */
export function planFan(game, seat, hand, melds) {
  if (hand.length % 3 === 2) {
    // A discard is still to come: look at the ones that keep the hand closest to ready.
    const c = toCounts(hand), opts = [];
    for (let t = 0; t < 34; t++) if (c[t]) { c[t]--; opts.push({ t, s: shanten(c, melds.length) }); c[t]++; }
    const low = Math.min(...opts.map((o) => o.s));
    return opts.filter((o) => o.s === low).map((o) => {
      const left = hand.slice(); left.splice(left.indexOf(o.t), 1);
      return planFan(game, seat, left, melds);
    }).reduce((a, b) => (b.fan > a.fan ? b : a));
  }
  const c = toCounts(hand);
  if (shanten(c, melds.length) === 0) {
    let best = null;
    for (const t of winningTiles(c, melds.length)) {
      const r = scoreHand({ concealed: hand.concat([t]), melds, winTile: t, selfDraw: false, seatWind: game.seatWind(seat), roundWind: game.roundWind, flowers: game.p[seat].flowers });
      if (r && (!best || r.fan > best.fan)) best = { fan: r.fan, items: r.items.filter((i) => i.fan).map((i) => [i.name.toLowerCase(), i.fan]), exact: true };
    }
    if (best) return best;
  }

  const base = flowerItems(game, seat);
  if (melds.every((m) => m.concealed)) base.push(['concealed hand', 1]);
  const seen = game.seenCounts(seat);
  const pungMelds = melds.filter((m) => m.type !== 'chow'), chowMelds = melds.length - pungMelds.length;
  const honors = [];
  for (const m of pungMelds) { const f = honorFan(game, seat, m.tiles[0]); if (isHonor(m.tiles[0]) && f) honors.push(['honor pung', f]); }
  for (let t = 27; t < 34; t++) {
    const f = honorFan(game, seat, t);
    if (f && (c[t] >= 3 || (c[t] === 2 && seen[t] < 4))) honors.push([c[t] >= 3 ? 'honor pung' : 'a pung from your honor pair', f]);
  }

  const routes = [honors];
  let pairs = 0, trips = 0;
  for (const n of c) { if (n >= 3) trips++; else if (n === 2) pairs++; }
  if (!pungMelds.length && !trips && pairs <= 2) routes.push([['all chows', 1]]);
  if (!chowMelds && pairs + trips + pungMelds.length >= 4) routes.push([['all pungs', 3], ...honors]);
  if (!melds.length && pairs + trips >= 5) routes.push([['seven pairs', 4]]);
  const suited = melds.flatMap((m) => m.tiles).filter((t) => t < 27).map(suitOf);
  for (let s = 0; s < 3; s++) {
    if (suited.some((x) => x !== s)) continue;
    const off = hand.filter((t) => t < 27 && suitOf(t) !== s).length;
    if (off <= 3) routes.push([['half flush', 3], ...honors]);
  }
  const best = routes.reduce((a, b) => (sum(b) > sum(a) ? b : a));
  const items = [...base, ...best];
  return { fan: sum(items), items, exact: false };
}

/** One sentence on how the hand gets to the table's minimum. */
export function planText(plan, min) {
  const merged = new Map();
  for (const [n, f] of plan.items) merged.set(n, (merged.get(n) || 0) + f);
  const what = [...merged].map(([n, f]) => `${n} +${f}`).join(', ') || 'nothing yet';
  if (plan.fan >= min) return plan.exact ? `It scores ${plan.fan} fan (${what}); this table needs ${min}.` : `Your path to the ${min} fan this table needs: ${what}.`;
  if (plan.fan + 1 >= min) return `This table needs ${min} fan and you have ${plan.fan} (${what}), so you'd have to draw the winning tile yourself for 1 more.`;
  return `Careful: this table needs ${min} fan and this hand is only heading for ${plan.fan} (${what}). Look for one suit, all pungs, or a dragon pung.`;
}
