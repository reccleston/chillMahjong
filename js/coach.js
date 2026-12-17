// The coach: suggests a move and explains why, in plain words.

import { tileName, shortName, isHonor, isTerminal, suitOf, rankOf, SUITS } from './tiles.js';
import { toCounts, winningTiles, rateDiscards } from './hand.js';
import { rateForBot, shantenAfterCall, isValueHonor, threat } from './bots.js';
import { shanten } from './hand.js';
import { planFan, planText } from './fanplan.js';

export function stepsText(s) {
  if (s <= -1) return 'a winning hand';
  if (s === 0) return 'ready: one tile from winning';
  if (s === 1) return '1 step from ready';
  return `${s} steps from ready`;
}

const list = (names) => (names.length <= 1 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]);

function kindsText(kinds, max = 5) {
  const names = kinds.map(shortName);
  if (names.length > max) return `${names.length} different kinds`;
  return list(names);
}

/** Why a tile is a weak keeper, in one sentence. */
export function tileRole(hand, t, game, seat) {
  const c = toCounts(hand);
  if (c[t] >= 3) return `it breaks up three of a kind, which is usually a mistake`;
  if (c[t] === 2) {
    if (t < 27) {
      const r0 = t % 9;
      for (const a of [t - 2, t - 1, t]) {
        if (a < Math.floor(t / 9) * 9 || a % 9 > 6) continue;
        if (a >= 0 && c[a] && c[a + 1] && c[a + 2] && a % 9 <= 6 && Math.floor(a / 9) === Math.floor(t / 9)) {
          return `you have two, but your ${shortName(a).split(' ')[0]}-${(a % 9) + 2}-${(a % 9) + 3} chow in ${SUITS[suitOf(t)]} only needs one. The spare ${r0 + 1} adds little`;
        }
      }
    }
    const pairs = c.filter((x) => x >= 2).length;
    if (pairs >= 3) return `you have ${pairs} pairs, but a hand needs only one pair. Breaking the weakest pair is fine`;
    return `it's half of a pair, but the tiles you keep have more ways to grow`;
  }
  if (isHonor(t)) {
    const seen = game ? game.seenCounts(seat)[t] - c[t] : 0;
    let s = `a lone ${tileName(t)}: honor tiles can only become pungs or a pair, and you have just one`;
    if (seen >= 2) s += `. ${seen} more are already out on the table, so it may never pair up`;
    else if (game && isValueHonor(game, seat, t)) s = `a lone ${tileName(t)}. It could score fan as a pung, but with only one it's slow`;
    return s;
  }
  const r = rankOf(t);
  const near = [-2, -1, 1, 2].some((d) => {
    const u = t + d;
    return r + d >= 1 && r + d <= 9 && c[u];
  });
  if (!near) {
    return isTerminal(t)
      ? `a lone ${r} of ${SUITS[suitOf(t)]}: 1s and 9s only connect on one side, and nothing in your hand is near it`
      : `it has no neighbors: nothing within two steps of it in ${SUITS[suitOf(t)]}`;
  }
  const edge = (r === 1 && c[t + 1] && !c[t + 2]) || (r === 2 && c[t - 1] && !c[t + 1])
    || (r === 9 && c[t - 1] && !c[t - 2]) || (r === 8 && c[t + 1] && !c[t - 1]);
  if (edge) {
    const lo = Math.min(r, r === 1 || r === 8 ? r + 1 : r - 1);
    const need = lo === 1 ? 3 : 7;
    return `${lo}-${lo + 1} is an "edge" shape: it can only become a chow with a ${need}. Two middle tiles side by side (like 4-5) can use either end`;
  }
  return `it's your weakest connection`;
}

/** For a story puzzle: was this discard a good one? Returns { good, text }. */
export function judgeDiscard(hand, t) {
  const ratings = rateDiscards(hand, 0);
  const best = ratings[0];
  const mine = ratings.find((r) => r.tile === t);
  const good = mine.shanten === best.shanten && mine.useful >= best.useful;
  const b = good ? mine : best;
  let text = `<b>${tileName(b.tile)}</b>: ${tileRole(hand, b.tile)}. `;
  text += b.shanten === 0
    ? `Discarding it leaves you ready, with ${b.useful} winning tiles out there.`
    : `After it goes you're ${stepsText(b.shanten)}, and ${b.useful} tiles (${kindsText(b.kinds)}) would help.`;
  if (!good) {
    text = `Hmm, not the best. Discarding ${tileName(t)} leaves ${mine.useful} helpful tiles${mine.shanten > best.shanten ? ' and puts you further from ready' : ''}. Better: ` + text;
  }
  return { good, best: best.tile, text };
}

/**
 * Suggest a discard for `seat` (who holds 14 tiles). Returns { tile, text, ratings }.
 * The coach plays like the Auntie bot but explains things for a new player.
 */
export function adviseDiscard(game, seat) {
  const pl = game.p[seat];
  const ratings = rateForBot(game, seat, 'auntie');
  const min = game.opts.minFan;
  if (min > 0) {
    // A fast hand is no use if it can't score the table's minimum.
    for (const r of ratings) {
      const left = pl.hand.slice(); left.splice(left.indexOf(r.tile), 1);
      r.plan = planFan(game, seat, left, pl.melds);
      r.raw = r.score;
      if (r.plan.fan + 1 < min) r.score -= 120; // can't get there even by drawing the winning tile
      else if (r.plan.fan < min) r.score -= 12; // only by drawing it
    }
    ratings.sort((a, b) => b.score - a.score);
  }
  const best = ratings[0];
  const now = shanten(toCounts(pl.hand), pl.melds.length);
  const parts = [];
  parts.push(`Discard <b>${tileName(best.tile)}</b>: ${tileRole(pl.hand, best.tile, game, seat)}.`);
  if (best.shanten === 0) {
    const c = toCounts(pl.hand); c[best.tile]--;
    const waits = winningTiles(c, pl.melds.length);
    parts.push(`That leaves you <b>ready</b>! You win with ${kindsText(waits)}. ${best.useful} of those are still unseen.`);
  } else {
    parts.push(`You stay ${stepsText(best.shanten)}, with ${best.useful} tiles left that would help (${kindsText(best.kinds)}).`);
  }
  if (min > 0 && (min >= 2 || best.plan.fan < min)) parts.push(planText(best.plan, min));
  const forFan = min > 0 && best.raw < Math.max(...ratings.map((r) => r.raw)) - 0.5;
  // Mention defense when it changed the pick.
  const fastest = ratings.slice().sort((a, b) => a.shanten - b.shanten || b.useful - a.useful)[0];
  if (forFan && fastest.tile !== best.tile) {
    parts.push(`${tileName(fastest.tile)} would be ${fastest.shanten < best.shanten || fastest.useful > best.useful ? 'faster' : 'as fast'}, but this keeps a better path to ${min} fan.`);
  } else if (fastest.tile !== best.tile) {
    const scary = [1, 2, 3].map((k) => (seat + k) % 4).filter((o) => threat(game, o) >= 0.5);
    if (scary.length && fastest.shanten >= best.shanten) {
      parts.push(`(${list(scary.map((o) => game.names[o]))} ${scary.length > 1 ? 'look' : 'looks'} close to winning, so this is also a safer tile to let go.)`);
    } else if (scary.length) {
      parts.push(`${tileName(fastest.tile)} would be a touch faster, but ${list(scary.map((o) => game.names[o]))} ${scary.length > 1 ? 'look' : 'looks'} close to winning: this tile is safer.`);
    } else {
      parts.push(`${tileName(fastest.tile)} is about as good; this keeps more value (fan) in your hand.`);
    }
  }
  const alts = ratings.filter((r) => r.tile !== best.tile && r.shanten === best.shanten && r.useful >= best.useful - 2).slice(0, 2);
  if (alts.length && fastest.tile === best.tile) parts.push(`Also fine: ${list(alts.map((a) => tileName(a.tile)))}.`);
  if (now === best.shanten && now > 0 && best.shanten > 0) {/* steady */}
  return { tile: best.tile, text: parts.join(' '), ratings };
}

/** Suggest what to do with a discard you could claim. Returns { action: {type, tiles?}, text }. */
export function adviseClaim(game, seat, tile, o, from) {
  const pl = game.p[seat];
  const name = tileName(tile);
  if (o.win) return { action: { type: 'win' }, text: `<b>Win!</b> ${name} completes your hand (${o.win.fan} fan).` };
  const s0 = shanten(toCounts(pl.hand), pl.melds.length);
  const value = isHonor(tile) && isValueHonor(game, seat, tile);
  const notes = [];
  let pick = null;
  // Calling opens your hand. Don't, if that would leave it too cheap to win at this table.
  const min = game.opts.minFan;
  const before = min > 0 ? planFan(game, seat, pl.hand, pl.melds) : null;
  const tooCheap = (type, used) => {
    if (!min) return false;
    const hand = pl.hand.slice();
    for (const t of used) hand.splice(hand.indexOf(t), 1);
    const after = planFan(game, seat, hand, pl.melds.concat([{ type, tiles: [...used, tile], concealed: false }]));
    return after.fan + 1 < min || (after.fan < min && before.fan >= min);
  };
  const cheapNote = (type) => `A ${type} would be faster, but it opens your hand and you'd struggle to reach the ${min} fan this table needs.`;
  if (o.kong && !tooCheap('kong', [tile, tile, tile])) {
    const s1 = shantenAfterCall(pl.hand, pl.melds, [tile, tile, tile]);
    if (s1 <= s0) { pick = { type: 'kong' }; notes.push(`<b>Kong</b>: you hold three ${name}s, so the fourth makes a kong. You then draw a bonus replacement tile and stay ${stepsText(s1)}.`); }
  }
  if (!pick && o.pung) {
    const s1 = shantenAfterCall(pl.hand, pl.melds, [tile, tile]);
    if (s1 <= s0 && (value || s1 < s0) && tooCheap('pung', [tile, tile])) notes.push(cheapNote('pung'));
    else if (value && s1 <= s0) { pick = { type: 'pung' }; notes.push(`<b>Pung</b>: a pung of ${name} scores fan, and it brings you to ${stepsText(s1)}.`); }
    else if (s1 < s0) { pick = { type: 'pung' }; notes.push(`<b>Pung</b>: your pair of ${name}s becomes a finished set, moving you from ${stepsText(s0)} to ${stepsText(s1)}.`); }
    else notes.push(`A pung is possible, but it wouldn't bring you closer (still ${stepsText(s1)}), and it opens your hand.`);
  }
  if (!pick && o.chows.length) {
    let best = null;
    for (const ch of o.chows) {
      const s1 = shantenAfterCall(pl.hand, pl.melds, ch), cheap = s1 < s0 && tooCheap('chow', ch);
      if (!best || s1 + cheap * 10 < best.s1 + best.cheap * 10) best = { ch, s1, cheap };
    }
    if (best.cheap) notes.push(cheapNote('chow'));
    else if (best.s1 < s0) {
      pick = { type: 'chow', tiles: best.ch };
      notes.push(`<b>Chow</b> ${shortName(best.ch[0])}-${shortName(tile)}-${shortName(best.ch[1])}: three in a row finishes a set, moving you from ${stepsText(s0)} to ${stepsText(best.s1)}. You can only chow from the player on your left.`);
    } else {
      notes.push(`A chow is possible, but it doesn't bring you closer to ready. Passing keeps your hand concealed (worth 1 fan).`);
    }
  }
  if (!pick) {
    pick = { type: 'pass' };
    if (o.winTooLow) notes.unshift(`This tile would complete your hand, but it only has ${o.winTooLow.handFan} fan without flowers and this table needs ${game.opts.minFan}.`);
    notes.push('<b>Pass</b> and keep building.');
  }
  return { action: pick, text: notes.join(' ') };
}

/** Advice for your own turn when you could win or kong. */
export function adviseTurn(game, seat, opts) {
  if (opts.win && opts.win.allowed) return { action: { type: 'win' }, text: `<b>Declare the win!</b> Your hand is complete: ${opts.win.items.map((i) => `${i.name} ${i.fan}`).join(', ')}.` };
  const d = adviseDiscard(game, seat);
  if (opts.win) d.text = `Your hand is complete, but it only has ${opts.win.handFan} fan without flowers and this table needs ${game.opts.minFan}, so keep going. ` + d.text;
  if (opts.kongs.length) {
    const k = opts.kongs[0];
    d.text = `You can declare a kong of ${tileName(k.tile)} (${k.kind === 'concealed' ? 'four in your hand' : 'add it to your pung'}) and draw a replacement. It usually helps. Otherwise: ` + d.text;
  }
  return { action: { type: 'discard', tile: d.tile }, text: d.text };
}
