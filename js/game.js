// The game engine: wall, deal, turns, claims and scoring for four players.
// No DOM. Each seat has a controller (human UI or bot) that answers two questions:
//   decideTurn(game, seat, options)        -> { type: 'discard', tile } | { type: 'win' } | { type: 'kong', tile }
//   decideClaim(game, seat, tile, options) -> { type: 'pass'|'win'|'pung'|'kong' } | { type: 'chow', tiles: [a, b] }
// Seats go counter-clockwise: 0 is you (bottom), 1 is on your right, 2 across, 3 on your left.

import { fullSet, isBonus, sortTiles, shortName, WINDS } from './tiles.js';
import { toCounts, isWinShape, chowOptions } from './hand.js';
import { scoreHand, pointsFor } from './scoring.js';

export function shuffle(a, rnd = Math.random) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class Game {
  /**
   * opts: { minFan, length: 'one'|'east'|'full', controllers: [4], names: [4], rnd, presetWall }
   */
  constructor(opts) {
    this.opts = Object.assign({ minFan: 0, length: 'one' }, opts);
    this.controllers = opts.controllers;
    this.names = opts.names || ['You', 'Right', 'Across', 'Left'];
    this.rnd = opts.rnd || Math.random;
    this.scores = [0, 0, 0, 0];
    this.dealer = opts.dealer || 0; // who deals first (a new game carries on from the last one)
    this.roundWind = 0;
    this.handNo = 0;
    this.startDealer = this.dealer;
    // Pick a saved match back up between hands (see res.next in playMatch).
    if (opts.resume) {
      const { scores, dealer, roundWind, handNo, startDealer } = opts.resume;
      Object.assign(this, { scores: scores.slice(), dealer, roundWind, handNo, startDealer });
    }
    this.listeners = [];
    this.over = false;
    this.aborted = false;
  }

  on(fn) { this.listeners.push(fn); }
  emit(type, data = {}) { for (const fn of this.listeners) fn(type, data, this); }
  abort() { this.aborted = true; }

  seatWind(seat) { return (seat - this.dealer + 4) % 4; }
  get wallLeft() { return this.wall.length; }

  /** Tiles visible to `seat`: own hand, all discards still in ponds, all melds. */
  seenCounts(seat) {
    const c = toCounts(this.p[seat].hand);
    for (const pl of this.p) {
      for (const d of pl.discards) if (!d.claimed) c[d.tile]++;
      for (const m of pl.melds) for (const t of m.tiles) c[t]++;
    }
    return c;
  }

  async playMatch() {
    this.emit('matchStart');
    const startDealer = this.startDealer;
    for (;;) {
      const res = await this.playHand();
      if (this.aborted) return;
      this.handNo++;
      const dealerKeeps = res.drawGame || res.winner === this.dealer;
      let matchOver = this.opts.length === 'one';
      let dealer = this.dealer, round = this.roundWind;
      if (!dealerKeeps) {
        dealer = (dealer + 1) % 4;
        if (dealer === startDealer) {
          round++;
          if (this.opts.length === 'east' || round > 3) matchOver = true;
        }
      }
      if (this.handNo >= (this.opts.length === 'full' ? 100 : 40)) matchOver = true; // a safety stop for very long dealer streaks
      res.matchOver = matchOver;
      res.next = { scores: this.scores.slice(), dealer, roundWind: round, handNo: this.handNo, startDealer };
      await this.waitHook('handEnd', res);
      if (this.aborted) return;
      this.dealer = dealer;
      this.roundWind = round;
      if (matchOver) break;
    }
    this.over = true;
    this.emit('matchEnd', { scores: this.scores.slice() });
  }

  async waitHook(name, data) {
    this.emit(name, data);
    if (this.opts.hooks && this.opts.hooks[name]) await this.opts.hooks[name](data, this);
  }

  // ------------------------------------------------------------- one hand

  setupHand() {
    this.wall = this.opts.presetWall && this.handNo === 0 ? this.opts.presetWall.slice() : shuffle(fullSet(), this.rnd);
    this.p = [0, 1, 2, 3].map(() => ({ hand: [], melds: [], flowers: [], discards: [] }));
    this.turn = this.dealer;
    this.lastDiscard = null;
    this.drawn = null;
    this.log = [];
    for (let k = 0; k < 13; k++) for (let i = 0; i < 4; i++) this.p[(this.dealer + i) % 4].hand.push(this.wall.shift());
    // The dealer takes a 14th tile and opens the hand with a discard.
    let fourteenth = this.wall.shift();
    this.p[this.dealer].hand.push(fourteenth);
    // Flowers dealt in the opening hands are set aside and replaced, dealer first.
    for (let i = 0; i < 4; i++) {
      const pl = this.p[(this.dealer + i) % 4];
      for (;;) {
        const k = pl.hand.findIndex(isBonus);
        if (k < 0) break;
        const f = pl.hand.splice(k, 1)[0];
        pl.flowers.push(f);
        const r = this.wall.pop();
        pl.hand.push(r);
        if (f === fourteenth) fourteenth = r;
      }
    }
    for (const pl of this.p) pl.hand = sortTiles(pl.hand);
    // Show the dealer's 14th tile at the end, like a fresh draw.
    const dh = this.p[this.dealer].hand;
    dh.splice(dh.lastIndexOf(fourteenth), 1);
    dh.push(fourteenth);
  }

  /** Draw a tile for `seat`, setting flowers aside. Returns the tile or null if the wall is empty. */
  draw(seat, fromBack = false) {
    const pl = this.p[seat];
    for (;;) {
      if (!this.wall.length) return null;
      const t = fromBack ? this.wall.pop() : this.wall.shift();
      if (isBonus(t)) {
        pl.flowers.push(t);
        this.say(seat, `${this.names[seat]} set aside ${shortName(t)} and drew a replacement.`);
        this.emit('flower', { seat, tile: t });
        fromBack = true;
        continue;
      }
      pl.hand.push(t);
      this.drawn = { seat, tile: t, replacement: fromBack };
      return t;
    }
  }

  say(seat, text) {
    this.log.push(text);
    this.emit('log', { seat, text });
  }

  winContext(seat, extraTile, flags = {}) {
    const pl = this.p[seat];
    const concealed = extraTile == null ? pl.hand.slice() : pl.hand.concat([extraTile]);
    const c = toCounts(concealed);
    if (!isWinShape(c, pl.melds.length)) return null;
    const res = scoreHand({
      concealed, melds: pl.melds, winTile: extraTile ?? this.drawn?.tile,
      selfDraw: extraTile == null, seatWind: this.seatWind(seat), roundWind: this.roundWind,
      flowers: pl.flowers,
      lastTile: this.wall.length === 0,
      kongReplacement: extraTile == null && !!this.drawn?.replacement && this.drawn.seat === seat,
      robbingKong: !!flags.robbingKong,
    });
    if (!res) return null;
    res.allowed = res.handFan >= this.opts.minFan;
    return res;
  }

  async playHand() {
    this.setupHand();
    // Waits for the table to finish its deal animation (the headless sim has no hook, so no wait).
    await this.waitHook('handStart', { dealer: this.dealer, roundWind: this.roundWind });
    let seat = this.dealer;
    let mode = 'drawn'; // the dealer starts with 14 tiles
    // The dealer's 14th tile counts as drawn.
    this.drawn = { seat, tile: this.p[seat].hand[this.p[seat].hand.length - 1], replacement: false };
    for (;;) {
      if (this.aborted) return {};
      this.turn = seat;
      if (mode === 'draw') {
        const t = this.draw(seat);
        if (t == null) return this.finishDrawGame();
        this.emit('draw', { seat, tile: t });
      }
      const act = await this.actionPhase(seat, mode === 'claimed');
      if (this.aborted) return {};
      if (act.type === 'win') return this.finishWin(act.seat ?? seat, act);
      if (act.type === 'drawgame') return this.finishDrawGame();
      const tile = act.tile;
      const claim = await this.claimPhase(seat, tile);
      if (this.aborted) return {};
      if (!claim) { seat = (seat + 1) % 4; mode = 'draw'; continue; }
      if (claim.type === 'win') {
        return this.finishWin(claim.seat, { from: seat, tile, score: claim.score });
      }
      // Take the discard into a meld.
      const from = seat;
      const d = this.p[from].discards[this.p[from].discards.length - 1];
      d.claimed = true;
      const cl = this.p[claim.seat];
      let tiles;
      if (claim.type === 'chow') tiles = [claim.tiles[0], claim.tiles[1]];
      else tiles = new Array(claim.type === 'kong' ? 3 : 2).fill(tile);
      for (const t of tiles) cl.hand.splice(cl.hand.indexOf(t), 1);
      const meld = { type: claim.type, tiles: sortTiles(tiles.concat([tile])), concealed: false, from, claimed: tile };
      cl.melds.push(meld);
      this.say(claim.seat, `${this.names[claim.seat]}: "${{ pung: '碰 Pung', chow: '吃 Chow', kong: '槓 Kong' }[claim.type]}!" on ${shortName(tile)}.`);
      this.emit('claim', { seat: claim.seat, from, type: claim.type, tile, meld });
      seat = claim.seat;
      this.drawn = null;
      if (claim.type === 'kong') {
        const t = this.draw(seat, true);
        if (t == null) return this.finishDrawGame();
        this.emit('draw', { seat, tile: t });
        mode = 'drawn';
      } else mode = 'claimed';
    }
  }

  /** Options on your own turn: win, kongs, and discard. */
  turnOptions(seat, claimed) {
    const pl = this.p[seat];
    const opts = { win: null, kongs: [], claimed };
    if (!claimed) {
      const w = this.winContext(seat, null);
      if (w) opts.win = w;
      if (this.wall.length > 0) {
        const c = toCounts(pl.hand);
        for (let t = 0; t < 34; t++) if (c[t] === 4) opts.kongs.push({ tile: t, kind: 'concealed' });
        for (const m of pl.melds) if (m.type === 'pung' && c[m.tiles[0]]) opts.kongs.push({ tile: m.tiles[0], kind: 'added' });
      }
    }
    return opts;
  }

  async actionPhase(seat, claimed) {
    const pl = this.p[seat];
    for (;;) {
      const opts = this.turnOptions(seat, claimed);
      this.emit('turn', { seat, opts });
      const act = await this.controllers[seat].decideTurn(this, seat, opts);
      if (this.aborted) return {};
      if (act.type === 'win' && opts.win && opts.win.allowed) {
        return { type: 'win', seat, selfDraw: true, score: opts.win };
      }
      if (act.type === 'kong') {
        const k = opts.kongs.find((x) => x.tile === act.tile);
        if (k) {
          if (k.kind === 'concealed') {
            for (let i = 0; i < 4; i++) pl.hand.splice(pl.hand.indexOf(k.tile), 1);
            pl.melds.push({ type: 'kong', tiles: [k.tile, k.tile, k.tile, k.tile], concealed: true });
            this.say(seat, `${this.names[seat]} declared a concealed kong.`);
          } else {
            // Another player may rob the kong by winning on the added tile.
            const robber = await this.robKong(seat, k.tile);
            if (this.aborted) return {};
            if (robber) return { type: 'win', seat: robber.seat, from: seat, tile: k.tile, score: robber.score, robbed: true };
            pl.hand.splice(pl.hand.indexOf(k.tile), 1);
            const m = pl.melds.find((x) => x.type === 'pung' && x.tiles[0] === k.tile);
            m.type = 'kong';
            m.tiles.push(k.tile);
            this.say(seat, `${this.names[seat]} added to a pung to make a kong of ${shortName(k.tile)}.`);
          }
          this.emit('kong', { seat, tile: k.tile, kind: k.kind });
          const t = this.draw(seat, true);
          if (t == null) return { type: 'drawgame' };
          this.emit('draw', { seat, tile: t });
          claimed = false;
          continue;
        }
      }
      // Discard (fall back to the last tile if the controller gave something invalid).
      let tile = act.tile;
      if (act.type !== 'discard' || !pl.hand.includes(tile)) tile = this.drawn?.seat === seat && pl.hand.includes(this.drawn.tile) ? this.drawn.tile : pl.hand[pl.hand.length - 1];
      pl.hand.splice(pl.hand.indexOf(tile), 1);
      pl.hand = sortTiles(pl.hand);
      pl.discards.push({ tile, claimed: false });
      this.lastDiscard = { seat, tile };
      this.drawn = null;
      this.say(seat, `${this.names[seat]} discarded ${shortName(tile)}.`);
      this.emit('discard', { seat, tile });
      return { type: 'discarded', tile };
    }
  }

  claimOptionsFor(s, from, tile) {
    const pl = this.p[s];
    const c = toCounts(pl.hand);
    const o = { win: null, pung: false, kong: false, chows: [] };
    const w = this.winContext(s, tile);
    if (w && w.allowed) o.win = w;
    else if (w) o.winTooLow = w;
    if (c[tile] >= 2) o.pung = true;
    if (c[tile] >= 3 && this.wall.length > 0) o.kong = true;
    if (s === (from + 1) % 4) o.chows = chowOptions(c, tile);
    o.any = !!(o.win || o.pung || o.kong || o.chows.length);
    return o;
  }

  async claimPhase(from, tile) {
    const asks = [];
    for (let k = 1; k <= 3; k++) {
      const s = (from + k) % 4;
      const o = this.claimOptionsFor(s, from, tile);
      if (o.any) asks.push({ s, k, o });
    }
    if (!asks.length) return null;
    const answers = await Promise.all(asks.map(({ s, o }) => this.controllers[s].decideClaim(this, s, tile, o, from)));
    this.emit('claimsClosed');
    const res = asks.map((a, i) => ({ ...a, ans: answers[i] || { type: 'pass' } }));
    const valid = (r) => {
      const a = r.ans;
      if (a.type === 'win') return !!r.o.win;
      if (a.type === 'pung') return r.o.pung;
      if (a.type === 'kong') return r.o.kong;
      if (a.type === 'chow') return r.o.chows.some((c) => c[0] === a.tiles?.[0] && c[1] === a.tiles?.[1]);
      return false;
    };
    const ok = res.filter(valid);
    const win = ok.find((r) => r.ans.type === 'win'); // nearest in turn order wins
    if (win) return { type: 'win', seat: win.s, score: win.o.win };
    const pk = ok.find((r) => r.ans.type === 'pung' || r.ans.type === 'kong');
    if (pk) return { type: pk.ans.type, seat: pk.s };
    const ch = ok.find((r) => r.ans.type === 'chow');
    if (ch) return { type: 'chow', seat: ch.s, tiles: ch.ans.tiles };
    return null;
  }

  async robKong(seat, tile) {
    const asks = [];
    for (let k = 1; k <= 3; k++) {
      const s = (seat + k) % 4;
      const w = this.winContext(s, tile, { robbingKong: true });
      if (w && w.allowed) asks.push({ s, o: { win: w, pung: false, kong: false, chows: [], any: true, robbing: true } });
    }
    for (const a of asks) {
      const ans = await this.controllers[a.s].decideClaim(this, a.s, tile, a.o, seat);
      if (ans && ans.type === 'win') return { seat: a.s, score: a.o.win };
    }
    return null;
  }

  finishWin(seat, info) {
    const score = info.score;
    const pts = pointsFor(score.fan);
    const delta = [0, 0, 0, 0];
    if (info.selfDraw) {
      for (let s = 0; s < 4; s++) if (s !== seat) { delta[s] -= pts; delta[seat] += pts; }
    } else {
      delta[info.from] -= pts * 2;
      delta[seat] += pts * 2;
    }
    for (let s = 0; s < 4; s++) this.scores[s] += delta[s];
    const pl = this.p[seat];
    const hand = info.selfDraw ? pl.hand.slice() : pl.hand.concat([info.tile]);
    const whose = this.names[info.from] === 'You' ? 'your' : `${this.names[info.from]}'s`;
    const how = info.selfDraw ? 'self-drawn' : `on ${whose} ${info.robbed ? 'kong tile' : 'discard'}`;
    this.say(seat, `${this.names[seat]}: "${info.selfDraw ? '自摸 Zimo' : '胡 Hu'}!" Won ${how} with ${score.fan} fan.`);
    const res = {
      winner: seat, from: info.selfDraw ? null : info.from, selfDraw: !!info.selfDraw,
      tile: info.selfDraw ? this.drawn?.tile : info.tile,
      hand: sortTiles(hand), melds: pl.melds, flowers: pl.flowers, score, points: pts, delta,
      scores: this.scores.slice(), seatWind: this.seatWind(seat),
    };
    this.lastResult = res;
    return res;
  }

  finishDrawGame() {
    this.say(-1, '流局: the wall is empty, a draw game. The dealer stays.');
    const res = { drawGame: true, delta: [0, 0, 0, 0], scores: this.scores.slice() };
    this.lastResult = res;
    return res;
  }

  describeRound() {
    return `${WINDS[this.roundWind]} round, hand ${this.handNo + 1}`;
  }
}
