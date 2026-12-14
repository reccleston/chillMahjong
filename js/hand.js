// Hand analysis: winning shapes, "shanten" (how many tiles from ready), waits and useful tiles.
// No DOM; used by the game, the bots, the coach and the tests.

import { isHonor, isTermOrHonor } from './tiles.js';

export function toCounts(tiles) {
  const c = new Array(34).fill(0);
  for (const t of tiles) if (t < 34) c[t]++;
  return c;
}

const canChowAt = (i) => i < 27 && i % 9 <= 6;

/**
 * Regular shanten: 8 - 2*sets - partials - pair, with sets + partials capped at 4.
 * -1 means a complete hand, 0 means ready (one tile from winning).
 */
export function shantenRegular(counts, exposedSets = 0) {
  const c = counts.slice();
  let best = 8;
  function rec(i, m, t, p) {
    while (i < 34 && c[i] === 0) i++;
    if (i >= 34) {
      const s = 8 - 2 * m - Math.min(t, 4 - m) - p;
      if (s < best) best = s;
      return;
    }
    if (c[i] >= 3) { c[i] -= 3; rec(i, m + 1, t, p); c[i] += 3; }
    if (canChowAt(i) && c[i + 1] && c[i + 2]) {
      c[i]--; c[i + 1]--; c[i + 2]--; rec(i, m + 1, t, p); c[i]++; c[i + 1]++; c[i + 2]++;
    }
    if (!p && c[i] >= 2) { c[i] -= 2; rec(i, m, t, 1); c[i] += 2; }
    if (m + t < 4) {
      if (c[i] >= 2) { c[i] -= 2; rec(i, m, t + 1, p); c[i] += 2; }
      if (i < 27 && i % 9 <= 7 && c[i + 1]) { c[i]--; c[i + 1]--; rec(i, m, t + 1, p); c[i]++; c[i + 1]++; }
      if (canChowAt(i) && c[i + 2]) { c[i]--; c[i + 2]--; rec(i, m, t + 1, p); c[i]++; c[i + 2]++; }
    }
    c[i]--; rec(i, m, t, p); c[i]++;
  }
  rec(0, exposedSets, 0, 0);
  return best;
}

export function shantenSevenPairs(c) {
  let pairs = 0, kinds = 0;
  for (let i = 0; i < 34; i++) { if (c[i] >= 1) kinds++; if (c[i] >= 2) pairs++; }
  return 6 - pairs + Math.max(0, 7 - kinds);
}

export const ORPHANS = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

export function shantenOrphans(c) {
  let kinds = 0, pair = 0;
  for (const i of ORPHANS) { if (c[i]) kinds++; if (c[i] >= 2) pair = 1; }
  return 13 - kinds - pair;
}

/** Best shanten over the regular shape and the two special hands. */
export function shanten(counts, exposedSets = 0) {
  let s = shantenRegular(counts, exposedSets);
  if (exposedSets === 0) {
    s = Math.min(s, shantenSevenPairs(counts), shantenOrphans(counts));
  }
  return s;
}

/** Every way to split a complete hand (3n+2 tiles) into a pair and sets. */
export function decompose(counts) {
  const c = counts.slice();
  const out = [];
  const sets = [];
  function rec(i, pair) {
    while (i < 34 && c[i] === 0) i++;
    if (i >= 34) { out.push({ pair, sets: sets.slice() }); return; }
    if (c[i] >= 3) { c[i] -= 3; sets.push({ type: 'pung', t: i }); rec(i, pair); sets.pop(); c[i] += 3; }
    if (canChowAt(i) && c[i + 1] && c[i + 2]) {
      c[i]--; c[i + 1]--; c[i + 2]--; sets.push({ type: 'chow', t: i }); rec(i, pair); sets.pop(); c[i]++; c[i + 1]++; c[i + 2]++;
    }
  }
  for (let p = 0; p < 34; p++) {
    if (c[p] >= 2) { c[p] -= 2; rec(0, p); c[p] += 2; }
  }
  return out;
}

export function isSevenPairs(c) {
  let pairs = 0;
  for (let i = 0; i < 34; i++) { if (c[i] === 2) pairs++; else if (c[i] !== 0) return false; }
  return pairs === 7;
}

export function isOrphans(c) {
  let total = 0;
  for (let i = 0; i < 34; i++) total += c[i];
  if (total !== 14) return false;
  for (const i of ORPHANS) if (!c[i]) return false;
  return ORPHANS.reduce((s, i) => s + c[i], 0) === 14;
}

/** Is this concealed part (with `exposedSets` melds already down) a winning shape? */
export function isWinShape(counts, exposedSets = 0) {
  if (exposedSets === 0 && (isSevenPairs(counts) || isOrphans(counts))) return true;
  return decompose(counts).length > 0;
}

/** Tiles that would complete a hand of 3n+1 tiles. */
export function winningTiles(counts, exposedSets = 0) {
  const out = [];
  for (let t = 0; t < 34; t++) {
    if (counts[t] >= 4) continue;
    counts[t]++;
    if (isWinShape(counts, exposedSets)) out.push(t);
    counts[t]--;
  }
  return out;
}

/**
 * Useful tiles for a hand of 3n+1 tiles: the kinds that lower shanten, and how many of
 * them are still unseen. `seen` is a 34-count of tiles visible to this player (including own hand).
 */
export function usefulTiles(counts, exposedSets = 0, seen = null, base = null) {
  const s0 = base ?? shanten(counts, exposedSets);
  const kinds = [];
  let total = 0;
  for (let t = 0; t < 34; t++) {
    if (counts[t] >= 4) continue;
    if (!nearby(counts, t)) continue;
    counts[t]++;
    const s = shanten(counts, exposedSets);
    counts[t]--;
    if (s < s0) {
      const left = Math.max(0, 4 - (seen ? seen[t] : counts[t]));
      kinds.push(t);
      total += left;
    }
  }
  return { kinds, total, shanten: s0 };
}

// A tile can only help if the hand has it or a neighbor (or for the 13 orphans / 7 pairs shapes, anything).
function nearby(c, t) {
  if (c[t]) return true;
  if (isTermOrHonor(t)) return true; // orphans
  if (isHonor(t)) return false;
  const r = t % 9;
  if (r >= 1 && c[t - 1]) return true;
  if (r >= 2 && c[t - 2]) return true;
  if (r <= 7 && c[t + 1]) return true;
  if (r <= 6 && c[t + 2]) return true;
  return false;
}

/**
 * For a hand of 3n+2 tiles, rate each distinct discard: shanten after it and useful tiles after it.
 */
export function rateDiscards(tiles, exposedSets = 0, seen = null) {
  const c = toCounts(tiles);
  const out = [];
  for (let t = 0; t < 34; t++) {
    if (!c[t]) continue;
    c[t]--;
    const s = shanten(c, exposedSets);
    const u = usefulTiles(c, exposedSets, seen, s);
    c[t]++;
    out.push({ tile: t, shanten: s, useful: u.total, kinds: u.kinds });
  }
  out.sort((a, b) => a.shanten - b.shanten || b.useful - a.useful);
  return out;
}

/** Possible chows using discard `t`: arrays of the two hand tiles needed. */
export function chowOptions(handCounts, t) {
  if (t >= 27) return [];
  const r = t % 9, out = [];
  if (r >= 2 && handCounts[t - 2] && handCounts[t - 1]) out.push([t - 2, t - 1]);
  if (r >= 1 && r <= 7 && handCounts[t - 1] && handCounts[t + 1]) out.push([t - 1, t + 1]);
  if (r <= 6 && handCounts[t + 1] && handCounts[t + 2]) out.push([t + 1, t + 2]);
  return out;
}
