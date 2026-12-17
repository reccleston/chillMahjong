// Hong Kong style fan scoring (a friendly, simplified table).

import { isWind, isDragon, isHonor, suitOf, WINDS, DRAGONS, tileName } from './tiles.js';
import { toCounts, decompose, isSevenPairs, isOrphans } from './hand.js';

export const LIMIT = 13;
/** Points for each fan count; the limit (13) is the top. */
export const POINTS = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384];
export const pointsFor = (fan) => POINTS[Math.min(fan, LIMIT)];

/**
 * Fan for flowers and seasons (or for having none) is luck, not the hand you built. It adds to the payout but doesn't
 * count toward the table's minimum.
 */
export const isFlowerFan = (name) => /flower|season/i.test(name);

/** The fan table shown in the rules. */
export const FAN_TABLE = [
  ['Chicken hand', 0, 'Any complete hand with nothing special. Wins only if the table plays 0-fan minimum.'],
  ['Self-drawn', 1, 'You drew the winning tile yourself.'],
  ['Concealed hand', 1, 'You claimed no discards before winning (concealed kongs are fine).'],
  ['No flowers', 1, 'You have no flower or season tiles. Pays, but doesn\'t count toward a minimum.'],
  ['Own flower / season', 1, 'Each flower or season whose number matches your seat (East 1, South 2, West 3, North 4). Pays, but doesn\'t count toward a minimum.'],
  ['Full bouquet', 2, 'All four flowers, or all four seasons. Pays, but doesn\'t count toward a minimum.'],
  ['All chows', 1, 'Every set is a chow.'],
  ['Dragon pung', 1, 'Each pung or kong of dragons.'],
  ['Seat wind pung', 1, 'A pung or kong of your own seat wind.'],
  ['Round wind pung', 1, 'A pung or kong of the round wind.'],
  ['Last tile', 1, 'Winning on the very last tile of the wall.'],
  ['Kong replacement', 1, 'Winning on the tile drawn after a kong.'],
  ['Robbing a kong', 1, 'Winning on the tile another player adds to a pung to make a kong.'],
  ['All pungs', 3, 'Every set is a pung or kong.'],
  ['Half flush', 3, 'One suit plus honor tiles.'],
  ['Seven pairs', 4, 'Seven different pairs, nothing else (a concealed special hand).'],
  ['Small three dragons', 5, 'Pungs of two dragons and a pair of the third.'],
  ['Full flush', 7, 'Every tile from one suit, no honors.'],
  ['Big three dragons', 8, 'Pungs of all three dragons.'],
  ['All honors', 10, 'Only winds and dragons.'],
  ['Small four winds', 10, 'Pungs of three winds and a pair of the fourth.'],
  ['Big four winds', 13, 'Pungs of all four winds. Limit hand.'],
  ['Thirteen orphans', 13, 'One of each 1, 9, wind and dragon, plus one more of any of them. Limit hand.'],
];

/**
 * Score a winning hand.
 * ctx: {
 *   concealed: tile codes in hand, including the winning tile
 *   melds: [{ type: 'chow'|'pung'|'kong', tiles: [...], concealed: bool }]
 *   winTile, selfDraw, seatWind (0-3), roundWind (0-3), flowers: [codes]
 *   lastTile, kongReplacement, robbingKong
 * }
 * Returns { fan, handFan (without flower fan: what counts toward the minimum), items: [{ name, fan }], shape } or null if the hand is not complete.
 */
export function scoreHand(ctx) {
  const c = toCounts(ctx.concealed);
  const melds = ctx.melds || [];
  const openMelds = melds.filter((m) => !m.concealed);
  const isConcealed = openMelds.length === 0;
  const base = [];
  if (ctx.selfDraw) base.push(['Self-drawn', 1]);
  if (isConcealed) base.push(['Concealed hand', 1]);
  const fl = ctx.flowers || [];
  if (fl.length === 0) base.push(['No flowers', 1]);
  else {
    const flowers = fl.filter((t) => t <= 37), seasons = fl.filter((t) => t >= 38);
    if (flowers.length === 4) base.push(['Full bouquet: flowers', 2]);
    else if (flowers.some((t) => t - 34 === ctx.seatWind)) base.push(['Own flower', 1]);
    if (seasons.length === 4) base.push(['Full bouquet: seasons', 2]);
    else if (seasons.some((t) => t - 38 === ctx.seatWind)) base.push(['Own season', 1]);
  }
  if (ctx.lastTile) base.push(['Last tile', 1]);
  if (ctx.kongReplacement) base.push(['Kong replacement', 1]);
  if (ctx.robbingKong) base.push(['Robbing a kong', 1]);

  const allTiles = ctx.concealed.concat(...melds.map((m) => m.tiles)).filter((t) => t < 34);
  const flush = flushItem(allTiles);

  const candidates = [];
  if (melds.length === 0 && isOrphans(c)) {
    candidates.push({ shape: 'orphans', items: [['Thirteen orphans', 13]] });
  }
  if (melds.length === 0 && isSevenPairs(c)) {
    const items = [['Seven pairs', 4], ...base];
    if (flush) items.push(flush);
    candidates.push({ shape: 'pairs', items });
  }
  const meldSets = melds.map((m) => ({ type: m.type === 'chow' ? 'chow' : 'pung', t: Math.min(...m.tiles) }));
  for (const d of decompose(c)) {
    const sets = meldSets.concat(d.sets);
    candidates.push({ shape: 'regular', pair: d.pair, sets, items: regularItems(sets, d.pair, ctx, flush, base) });
  }
  if (!candidates.length) return null;
  let best = null;
  for (const cand of candidates) {
    let fan = cand.items.reduce((s, [, f]) => s + f, 0);
    fan = Math.min(fan, LIMIT);
    if (!best || fan > best.fan) best = { fan, items: cand.items.map(([name, f]) => ({ name, fan: f })), shape: cand.shape, sets: cand.sets, pair: cand.pair };
  }
  best.handFan = Math.min(LIMIT, best.items.reduce((s, i) => s + (isFlowerFan(i.name) ? 0 : i.fan), 0));
  if (best.items.length === 0) best.items.push({ name: 'Chicken hand', fan: 0 });
  return best;
}

function flushItem(tiles) {
  const suits = new Set(tiles.filter((t) => t < 27).map(suitOf));
  const honors = tiles.some(isHonor);
  if (suits.size === 0) return ['All honors', 10];
  if (suits.size === 1) return honors ? ['Half flush', 3] : ['Full flush', 7];
  return null;
}

function regularItems(sets, pair, ctx, flush, base) {
  const items = base.slice();
  const pungs = sets.filter((s) => s.type === 'pung');
  if (pungs.length === 4) items.push(['All pungs', 3]);
  if (pungs.length === 0) items.push(['All chows', 1]);
  if (flush) items.push(flush);

  const dragonPungs = pungs.filter((s) => isDragon(s.t));
  if (dragonPungs.length === 3) items.push(['Big three dragons', 8]);
  else if (dragonPungs.length === 2 && isDragon(pair)) items.push(['Small three dragons', 5]);
  else for (const s of dragonPungs) items.push([`${DRAGONS[s.t - 31]} Dragon pung`, 1]);

  const windPungs = pungs.filter((s) => isWind(s.t));
  if (windPungs.length === 4) items.push(['Big four winds', 13]);
  else if (windPungs.length === 3 && isWind(pair)) items.push(['Small four winds', 10]);
  else {
    for (const s of windPungs) {
      if (s.t - 27 === ctx.seatWind) items.push([`Seat wind pung (${WINDS[ctx.seatWind]})`, 1]);
      if (s.t - 27 === ctx.roundWind) items.push([`Round wind pung (${WINDS[ctx.roundWind]})`, 1]);
    }
  }
  return items;
}

export function describeFan(result) {
  return result.items.map((i) => `${i.name} ${i.fan}`).join(', ');
}

export { tileName };
