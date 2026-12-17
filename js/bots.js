// Bots: easy, normal, hard and auntie (hardest).
//   easy    plays loosely: some random discards, calls tiles on a whim.
//   normal  plays efficiently: fewest tiles from ready, usually (not always) keeping the most useful tiles.
//   hard    plays efficiently and defends: throws safe tiles when someone looks close to winning.
//   auntie  plays efficiently, aims for valuable hands (flushes, dragon and wind pungs)
//           and defends: when someone looks close to winning she throws safe tiles.
//   bro     Xiōngdì: about Normal strength, and loves pungs. Each hand he looks at his tiles first: with
//           plenty of pairs he goes all in on pungs (keeps pairs, calls every pung that doesn't hurt,
//           hardly ever chows); otherwise he plays a normal hand, still happy to take a free pung.

import { isHonor, isDragon, isWind, suitOf, rankOf, isTerminal } from './tiles.js';
import { toCounts, shanten, usefulTiles } from './hand.js';

export const LEVELS = {
  easy: { label: 'Easy' },
  normal: { label: 'Normal' },
  hard: { label: 'Hard' },
  auntie: { label: 'Auntie' },
  bro: { label: 'Xiōngdì' },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Xiōngdì's plan for this hand: 'pungs' (all in) or 'chill' (a normal hand). Decided once per hand. */
export function broMood(game, seat) {
  game._broMood ||= {};
  const key = `${game.handNo}:${seat}`;
  if (!game._broMood[key]) {
    const pl = game.p[seat];
    const c = toCounts(pl.hand);
    const pairs = c.filter((x) => x >= 2).length + pl.melds.filter((m) => m.type !== 'chow').length;
    const pungy = pairs >= 3 || (pairs === 2 && game.rnd() < 0.5) || (pairs === 1 && game.rnd() < 0.15);
    game._broMood[key] = pungy ? 'pungs' : 'chill';
  }
  return game._broMood[key];
}

/** Value honors for this seat: dragons, own seat wind, round wind. */
export function isValueHonor(game, seat, t) {
  return isDragon(t) || t - 27 === game.seatWind(seat) || t - 27 === game.roundWind;
}

/** Which suit (if any) the hand leans toward for a flush. */
export function flushPlan(hand, melds) {
  const all = hand.concat(...melds.map((m) => m.tiles));
  const per = [0, 0, 0];
  for (const t of all) if (t < 27) per[suitOf(t)]++;
  const meldSuits = new Set(melds.flatMap((m) => m.tiles).filter((t) => t < 27).map(suitOf));
  if (meldSuits.size > 1) return null;
  let best = 0;
  for (let s = 1; s < 3; s++) if (per[s] > per[best]) best = s;
  if (meldSuits.size === 1 && !meldSuits.has(best)) return null;
  const honors = all.filter(isHonor).length;
  const off = all.length - per[best] - honors;
  if (per[best] + honors >= 9 && off <= 4) return { suit: best, off };
  return null;
}

/** How dangerous is a tile against one opponent (0 safe .. ~1.5 risky). */
export function danger(game, seat, opp, t, seen) {
  const op = game.p[opp];
  if (op.discards.some((d) => d.tile === t)) return 0.1;
  let d;
  if (isHonor(t)) d = seen[t] >= 3 ? 0.03 : seen[t] === 2 ? 0.25 : 0.55;
  else {
    const r = rankOf(t);
    d = isTerminal(t) ? 0.55 : r === 2 || r === 8 ? 0.75 : 1.0;
    const s = suitOf(t);
    if ((r >= 4 && op.discards.some((x) => x.tile === t - 3)) || (r <= 6 && op.discards.some((x) => x.tile === t + 3))) d *= 0.6;
    if (seen[t] >= 3) d *= 0.5;
    const meldTiles = op.melds.flatMap((m) => m.tiles);
    const meldSuits = new Set(meldTiles.filter((x) => x < 27).map(suitOf));
    if (op.melds.length >= 2 && meldSuits.size === 1) d *= meldSuits.has(s) ? 1.8 : 0.25;
  }
  return d;
}

/** How likely an opponent is close to winning (0..1). */
export function threat(game, opp) {
  const n = game.p[opp].melds.filter((m) => !m.concealed).length;
  const left = game.wallLeft;
  let t = [0.08, 0.25, 0.55, 0.85, 1][n];
  if (left < 40) t += 0.1;
  if (left < 20) t += 0.15;
  return Math.min(1, t);
}

/** Rate each distinct discard from `seat`'s 14-tile hand. Higher score is better. */
export function rateForBot(game, seat, level) {
  const pl = game.p[seat];
  const exposed = pl.melds.length;
  const seen = game.seenCounts(seat);
  const c = toCounts(pl.hand);
  const plan = level === 'auntie' ? flushPlan(pl.hand, pl.melds) : null;
  const opps = [1, 2, 3].map((k) => (seat + k) % 4);
  const threats = opps.map((o) => threat(game, o));
  const out = [];
  for (let t = 0; t < 34; t++) {
    if (!c[t]) continue;
    c[t]--;
    const s = shanten(c, exposed);
    const u = usefulTiles(c, exposed, seen, s);
    c[t]++;
    let score = -s * 100 + u.total;
    if (level === 'hard' || level === 'auntie') {
      if (level === 'auntie' && isHonor(t) && isValueHonor(game, seat, t) && c[t] >= 2) score -= 12; // keep value pairs
      if (isHonor(t) && !isValueHonor(game, seat, t) && c[t] === 1) score += 2;
      if (plan && plan.off <= 3) {
        if (t < 27 && suitOf(t) !== plan.suit) score += 8;
        else if (t < 27 && suitOf(t) === plan.suit) score -= 3;
      }
      // Defense: only against a player who looks close, and harder when her own hand is slow.
      const own = s;
      // Auntie notices danger sooner than Hard does.
      const fold = (own >= 3 ? 90 : own === 2 ? 45 : own === 1 ? 14 : 4) ;
      const watch = level === 'auntie' ? 0.4 : 0.5;
      let risk = 0;
      opps.forEach((o, i) => { if (threats[i] >= watch) risk += threats[i] * danger(game, seat, o, t, seen); });
      score -= risk * fold;
    }
    if (level === 'broChill' && c[t] >= 2) score -= 2; // still a little fond of pairs
    if (level === 'bro') {
      // Pairs and triplets are the bro's whole plan; runs are what he throws.
      const pairs = c.filter((x) => x >= 2).length;
      if (c[t] >= 2) score -= pairs >= 3 ? 14 : 6;
      if (c[t] === 1 && t < 27) score += 3;
      if (isHonor(t) && isValueHonor(game, seat, t) && c[t] >= 2) score -= 10;
    }
    out.push({ tile: t, shanten: s, useful: u.total, kinds: u.kinds, score });
  }
  out.sort((a, b) => b.score - a.score);
  return out;
}

function pick(arr, rnd) { return arr[Math.floor(rnd() * arr.length)]; }

export function botTurn(game, seat, opts, level) {
  const rnd = game.rnd;
  if (level === 'bro' && broMood(game, seat) === 'chill') level = 'broChill';
  if (opts.win && opts.win.allowed) return { type: 'win' };
  const pl = game.p[seat];
  if (opts.kongs.length) {
    const k = opts.kongs[0];
    if (level === 'easy' ? rnd() < 0.7 : kongKeepsShape(pl, k)) return { type: 'kong', tile: k.tile };
  }
  if (level === 'easy') {
    // A 3-fan hand is slow to build and one blunder ruins it: with them, most hands ended in a draw and the deal got stuck.
    const steady = game.opts.minFan >= 3;
    if (!steady && rnd() < 0.12) return { type: 'discard', tile: pick(pl.hand, rnd) };
    const r = rateForBot(game, seat, 'normal');
    if (steady && rnd() < 0.5) return { type: 'discard', tile: r[0].tile };
    const minS = Math.min(...r.map((x) => x.shanten));
    return { type: 'discard', tile: pick(r.filter((x) => x.shanten === minS), rnd).tile };
  }
  const r = rateForBot(game, seat, level);
  if ((level === 'normal' || level === 'broChill') && rnd() < 0.35) {
    // Normal sometimes settles for any discard that keeps it as close to ready, not the one with the most chances.
    const minS = Math.min(...r.map((x) => x.shanten));
    return { type: 'discard', tile: pick(r.filter((x) => x.shanten === minS), rnd).tile };
  }
  // A little variety among equally good discards.
  const top = r.filter((x) => x.score >= r[0].score - 0.5);
  return { type: 'discard', tile: pick(top, rnd).tile };
}

function kongKeepsShape(pl, k) {
  const c = toCounts(pl.hand);
  const before = shanten(c, pl.melds.length);
  const n = k.kind === 'concealed' ? 4 : 1;
  c[k.tile] -= n;
  // After a kong we draw again, so compare the 13-tile equivalent.
  const after = shanten(c, pl.melds.length + (k.kind === 'concealed' ? 1 : 0));
  return after <= before;
}

/** Shanten of the best hand left after calling: remove `used` tiles, add a set, then discard once. */
export function shantenAfterCall(hand, melds, used, extraSet = 1) {
  const c = toCounts(hand);
  for (const t of used) c[t]--;
  const m = melds.length + extraSet;
  let best = 9;
  const total = c.reduce((a, b) => a + b, 0);
  if (total % 3 === 1) return shanten(c, m); // a kong: we will draw a replacement
  for (let t = 0; t < 34; t++) {
    if (!c[t]) continue;
    c[t]--;
    best = Math.min(best, shanten(c, m));
    c[t]++;
  }
  return best;
}

/** Rough guess whether an opened hand can still reach the table's minimum fan. */
function fanPathOK(game, seat, tile, kind) {
  const min = game.opts.minFan;
  if (min <= 1) return true; // self-draw or "no flowers" usually covers 1 fan
  const pl = game.p[seat];
  let fan = pl.flowers.length === 0 ? 1 : pl.flowers.filter((f) => (f - 34) % 4 === game.seatWind(seat)).length;
  const c = toCounts(pl.hand);
  for (const m of pl.melds) if (m.type !== 'chow' && isHonor(m.tiles[0]) && isValueHonor(game, seat, m.tiles[0])) fan++;
  if (kind !== 'chow' && isHonor(tile) && isValueHonor(game, seat, tile)) fan++;
  for (let t = 27; t < 34; t++) if (c[t] >= 2 && isValueHonor(game, seat, t) && t !== tile) fan += 0.5;
  if (flushPlan(pl.hand.concat([tile]), pl.melds)) fan += 3;
  return fan >= min;
}

export function botClaim(game, seat, tile, o, level) {
  const rnd = game.rnd;
  if (o.win) return { type: 'win' };
  if (o.robbing) return { type: 'pass' };
  const pl = game.p[seat];
  const s0 = shanten(toCounts(pl.hand), pl.melds.length);
  if (level === 'bro' && broMood(game, seat) === 'chill') level = 'broChill';
  if (level === 'easy') {
    // Calls on a whim, but not one that leaves the hand too cheap to win at this table.
    if (o.kong && rnd() < 0.6 && fanPathOK(game, seat, tile, 'kong')) return { type: 'kong' };
    if (o.pung && rnd() < 0.55 && fanPathOK(game, seat, tile, 'pung')) return { type: 'pung' };
    if (o.chows.length && rnd() < 0.35 && fanPathOK(game, seat, tile, 'chow')) return { type: 'chow', tiles: pick(o.chows, rnd) };
    return { type: 'pass' };
  }
  const plan = level === 'auntie' ? flushPlan(pl.hand.concat([tile]), pl.melds) : null;
  const value = isHonor(tile) && isValueHonor(game, seat, tile);
  if (level === 'bro') {
    const noChows = pl.melds.every((m) => m.type !== 'chow');
    if (o.kong && shantenAfterCall(pl.hand, pl.melds, [tile, tile, tile]) <= s0 + 1 && fanPathOK(game, seat, tile, 'kong')) return { type: 'kong' };
    if (o.pung && shantenAfterCall(pl.hand, pl.melds, [tile, tile]) <= s0 + (noChows ? 1 : 0) && fanPathOK(game, seat, tile, 'pung')) return { type: 'pung' };
    if (o.chows.length && s0 <= 1) {
      // Only a chow that makes him ready.
      for (const ch of o.chows) if (shantenAfterCall(pl.hand, pl.melds, ch) === 0 && fanPathOK(game, seat, tile, 'chow')) return { type: 'chow', tiles: ch };
    }
    return { type: 'pass' };
  }
  if (o.kong) {
    const s1 = shantenAfterCall(pl.hand, pl.melds, [tile, tile, tile]);
    if (s1 <= s0 && fanPathOK(game, seat, tile, 'kong')) return { type: 'kong' };
  }
  if (o.pung) {
    const s1 = shantenAfterCall(pl.hand, pl.melds, [tile, tile]);
    if (fanPathOK(game, seat, tile, 'pung')) {
      if (value && s1 <= s0) return { type: 'pung' };
      if (level === 'broChill' && s1 <= s0) return { type: 'pung' }; // a free pung is still a pung
      if (s1 < s0) {
        if (level === 'normal' || level === 'broChill') return { type: 'pung' };
        const offPlan = plan && plan.off <= 3 && tile < 27 && suitOf(tile) !== plan.suit;
        if (!offPlan) return { type: 'pung' };
      }
    }
  }
  if (o.chows.length) {
    let best = null;
    for (const ch of o.chows) {
      const s1 = shantenAfterCall(pl.hand, pl.melds, ch);
      if (!best || s1 < best.s1) best = { ch, s1 };
    }
    if (best.s1 < s0 && fanPathOK(game, seat, tile, 'chow')) {
      if (level === 'normal' || level === 'broChill') return { type: 'chow', tiles: best.ch };
      const offPlan = plan && plan.off <= 3 && suitOf(tile) !== plan.suit;
      if (!offPlan) return { type: 'chow', tiles: best.ch };
    }
  }
  return { type: 'pass' };
}

export const SPEEDS = {
  slow: { think: 1300, claim: 700 },
  normal: { think: 650, claim: 350 },
  fast: { think: 220, claim: 120 },
};

/** A controller for a bot seat. speed: 'slow'|'normal'|'fast'|'instant' */
export function botController(level, speed = 'normal') {
  const spd = () => SPEEDS[typeof speed === 'function' ? speed() : speed] || { think: 0, claim: 0 };
  return {
    level,
    async decideTurn(game, seat, opts) {
      const sp = spd();
      if (sp.think) await sleep(sp.think * (0.75 + game.rnd() * 0.5));
      return botTurn(game, seat, opts, level);
    },
    async decideClaim(game, seat, tile, o) {
      const sp = spd();
      if (sp.claim) await sleep(sp.claim);
      return botClaim(game, seat, tile, o, level);
    },
  };
}
