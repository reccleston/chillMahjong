// Story mode runner: chapter list and the page-by-page lessons.

import { tileHTML, tileName, shortName } from './tiles.js';
import { toCounts, winningTiles } from './hand.js';
import { judgeDiscard } from './coach.js';
import { CHAPTERS } from './storydata.js';
import { story, markChapter } from './store.js';
import { CAST, avatar } from './cast.js';
import { topbar } from './ui.js';
import { fadeIn } from './fade.js';
import { clack, chime } from './sound.js';

export function mountStory(root, { rest, params }) {
  const id = rest[0];
  const ch = CHAPTERS.find((c) => c.id === id);
  if (!ch) return chapterList(root);
  return runChapter(root, ch, params);
}

function chapterList(root) {
  const done = story().done;
  const next = CHAPTERS.find((c) => !done[c.id]);
  root.innerHTML = `${topbar("Grandma's Tea House")}
  <div class="page narrow story-list">
    <div class="story-hero">${avatar('nainai', 'xl')}<p>Rain taps on the windows of the <b>Jade Kettle</b>. Inside it's warm, the tea is hot, and Grandma has the tiles out. Nine short chapters take you from "what's a tile?" to your first game with the aunties.</p></div>
    ${next ? `<a class="btn primary wide" role="link" tabindex="0" data-go="#story/${next.id}">${Object.keys(done).length ? 'Continue' : 'Begin'}: ${next.title}</a>` : '<p class="center-text">You finished the story! Any chapter can be replayed.</p>'}
    <ol class="chapters">
      ${CHAPTERS.map((c, i) => `<li><a role="link" tabindex="0" data-go="#story/${c.id}" class="chapter ${done[c.id] ? 'done' : ''} ${next === c ? 'next' : ''}">
        <span class="ch-cn">${c.cn}</span><span class="ch-txt"><small>Chapter ${i + 1}</small><b>${c.title}</b><em>${c.blurb}</em></span><span class="ch-mark">${done[c.id] ? '✓' : ''}</span></a></li>`).join('')}
    </ol>
  </div>`;
}

function rowsHTML(rows) {
  if (!rows) return '';
  return `<div class="lesson-rows">${rows.map((r) => `<div class="lesson-row">
    ${r.groups ? `<div class="groups">${r.groups.map((g) => `<span class="meld big">${g.map((t) => tileHTML(t)).join('')}</span>`).join('')}</div>`
    : `<div class="tiles-line">${r.tiles.map((t) => tileHTML(t)).join('')}</div>`}
    ${r.label ? `<small>${r.label}</small>` : ''}</div>`).join('')}</div>`;
}

function seatLabel(from) {
  return { left: 'Player on your left', across: 'Player across', right: 'Player on your right' }[from];
}

function runChapter(root, ch, params) {
  const idx = CHAPTERS.indexOf(ch);
  let page = 0;
  if (params.done) page = ch.pages.length; // back from a story game
  let state = {};

  function bubble(who, text) {
    const c = CAST[who] || CAST.nainai;
    return `<div class="bubble-row">${avatar(who, 'lg')}<div class="bubble"><b class="speaker">${c.name}</b><p>${text}</p></div></div>`;
  }

  function render() {
    const total = ch.pages.length;
    const dots = ch.pages.map((_, i) => `<i class="${i < page ? 'past' : i === page ? 'now' : ''}"></i>`).join('');
    let body = '', canNext = true, nextLabel = 'Next';
    if (page >= total) {
      markChapter(ch.id);
      const nxt = CHAPTERS[idx + 1];
      body = `<div class="chapter-done"><div class="seal">完</div><h2>Chapter ${idx + 1} complete</h2><p>${ch.title}</p>
        ${nxt ? `<a class="btn primary" role="link" tabindex="0" data-go="#story/${nxt.id}">Next: ${nxt.title}</a>` : `<p>That's the whole story. Grandma would love a rematch any time.</p><a class="btn primary" role="link" tabindex="0" data-go="#play">Play a game</a>`}
        <a class="btn ghost" role="link" tabindex="0" data-go="#story">All chapters</a></div>`;
      root.innerHTML = `${topbar(ch.title, '#story')}<div class="page narrow lesson">${body}</div>`;
      chime();
      return;
    }
    const pg = ch.pages[page];
    if (pg.type === 'talk') {
      body = bubble(pg.who, pg.text) + rowsHTML(pg.rows);
    } else if (pg.type === 'pick' || pg.type === 'waits') {
      const tiles = pg.type === 'waits' ? pg.candidates : pg.tiles;
      const sel = state.sel || new Set();
      body = bubble(pg.who, pg.text) +
        (pg.type === 'waits' ? `<div class="lesson-rows"><div class="lesson-row"><div class="tiles-line">${pg.hand.map((t) => tileHTML(t)).join('')}</div><small>Your hand (13 tiles)</small></div></div><p class="ask">Which of these would win?</p>` : '') +
        `<div class="pick-line">${tiles.map((t, i) => tileHTML(t, { cls: `pickable ${sel.has(i) ? 'sel' : ''} ${state.reveal && state.reveal.has(i) ? 'answer' : ''}`, attrs: `data-i="${i}" role="button" tabindex="0"` })).join('')}</div>` +
        feedback() + `<div class="row"><button class="btn primary" data-a="check" ${sel.size ? '' : 'disabled'}>Check</button></div>`;
      canNext = !!state.solved;
    } else if (pg.type === 'choose') {
      body = bubble(pg.who, pg.text) + rowsHTML(pg.rows) +
        `<div class="choices">${pg.options.map((o, i) => `<button class="btn choice ${state.picked === i ? (o.correct ? 'right' : 'wrong') : ''}" data-choice="${i}">${o.label}</button>`).join('')}</div>` + feedback();
      canNext = !!state.solved;
    } else if (pg.type === 'discard') {
      const hand = pg.hand;
      body = bubble(pg.who, pg.text) +
        `<div class="pick-line hand-like">${hand.map((t, i) => tileHTML(t, { cls: `pickable ${state.choice === i ? (state.good ? 'answer' : 'wrongpick') : ''} ${state.bestIdx === i && !state.good ? 'answer' : ''}`, attrs: `data-d="${i}" role="button" tabindex="0"` })).join('')}</div>` + feedback();
      canNext = state.choice != null;
    } else if (pg.type === 'claim') {
      body = bubble(pg.who, pg.text) +
        `<div class="claim-demo"><div class="cd-from"><small>${seatLabel(pg.from)} discards</small>${tileHTML(pg.tile, { cls: 'last' })}</div>
        <div class="lesson-row"><div class="tiles-line">${pg.hand.map((t) => tileHTML(t, { cls: t === pg.tile ? 'match' : '' })).join('')}</div><small>Your hand</small></div></div>
        <div class="choices">${pg.options.map((o) => `<button class="btn choice call ${state.picked === o ? (o === pg.answer ? 'right' : 'wrong') : ''}" data-claim="${o}">${{ win: '胡 Win', pung: '碰 Pung', chow: '吃 Chow', kong: '槓 Kong', pass: 'Pass' }[o]}</button>`).join('')}</div>` + feedback();
      canNext = !!state.solved;
    } else if (pg.type === 'game') {
      const done = story().done[ch.id];
      body = `<div class="game-call">${avatar('nainai', 'xl')}<p>${done ? 'You played this hand already. Play it again, or carry on.' : 'Time to play a real hand.'}</p>
        <a class="btn primary wide" role="link" tabindex="0" data-go="#play?story=${pg.id}">Sit down at the table</a></div>`;
      canNext = !!done;
      nextLabel = 'Finish chapter';
    }
    root.innerHTML = `${topbar(`${idx + 1}. ${ch.title}`, '#story')}
      <div class="page narrow lesson">
        <div class="progress">${dots}</div>
        <div class="lesson-body">${body}</div>
        <div class="lesson-nav">
          <button class="btn ghost" data-a="prev" ${page === 0 ? 'disabled' : ''}>Back</button>
          ${canNext ? `<button class="btn primary" data-a="next">${page === total - 1 ? (pg.type === 'game' ? nextLabel : 'Finish chapter') : nextLabel}</button>`
          : `<button class="btn ghost" data-a="skip" title="Skip this exercise">Skip</button>`}
        </div>
      </div>`;
  }

  function feedback() {
    if (!state.msg) return '';
    return `<div class="feedback ${state.ok ? 'ok' : 'no'}">${state.msg}${state.auto ? ' <span class="moving-on">On to the next one…</span>' : ''}</div>`;
  }

  root.addEventListener('click', (e) => {
    const pg = ch.pages[page];
    const a = e.target.closest('[data-a]');
    if (a) {
      const act = a.dataset.a;
      if (act === 'next' || act === 'skip') goNext();
      if (act === 'prev') { page = Math.max(0, page - 1); state = {}; render(); turned(); }
      if (act === 'check') checkPick(pg);
      return;
    }
    const pk = e.target.closest('[data-i]');
    if (pk && (pg.type === 'pick' || pg.type === 'waits') && !state.ok) {
      const i = +pk.dataset.i;
      state.sel = state.sel || new Set();
      if (state.sel.has(i)) state.sel.delete(i);
      else {
        if (pg.need && state.sel.size >= pg.need) state.sel.delete(state.sel.values().next().value);
        state.sel.add(i);
      }
      state.msg = null;
      clack(0.35);
      render();
      return;
    }
    const ch2 = e.target.closest('[data-choice]');
    if (ch2 && !state.solved) {
      const o = pg.options[+ch2.dataset.choice];
      state.picked = +ch2.dataset.choice;
      state.ok = !!o.correct;
      state.solved = state.ok;
      state.msg = o.why;
      if (state.ok) chime([659, 784]);
      render();
      return;
    }
    const d = e.target.closest('[data-d]');
    if (d && pg.type === 'discard' && !state.good) {
      const i = +d.dataset.d;
      if (state.choice === i) { state = { tries: state.tries, bestIdx: state.bestIdx }; render(); return; } // tap again: take it back (the hint stays lit)
      const j = judgeDiscard(pg.hand, pg.hand[i]);
      state.tries = (state.tries || 0) + 1;
      state.choice = i;
      state.good = j.good;
      state.ok = j.good;
      state.bestIdx = pg.hand.lastIndexOf(j.best);
      state.msg = (j.good ? 'Nice discard! ' : '') + j.text;
      clack();
      if (j.good) chime([659, 784]);
      render();
      return;
    }
    const c = e.target.closest('[data-claim]');
    if (c && pg.type === 'claim' && !state.solved) {
      const o = c.dataset.claim;
      state.picked = o;
      state.ok = o === pg.answer;
      state.solved = state.ok;
      state.msg = state.ok ? pg.why : wrongClaim(pg, o);
      if (state.ok) chime([659, 784]);
      render();
    }
  });

  function goNext() { page++; state = {}; clack(0.4); render(); root.scrollTop = 0; turned(); }
  const turned = () => fadeIn(root.querySelector('.lesson-body, .chapter-done'));

  function checkPick(pg) {
    const tiles = pg.type === 'waits' ? pg.candidates : pg.tiles;
    const picked = [...(state.sel || [])].map((i) => tiles[i]);
    let ok;
    if (pg.type === 'waits') {
      const wins = winningTiles(toCounts(pg.hand), 0);
      const want = tiles.map((t, i) => (wins.includes(t) ? i : -1)).filter((i) => i >= 0);
      ok = picked.length === want.length && picked.every((t) => wins.includes(t));
      if (!ok) state.reveal = state.tries ? new Set(want) : null;
      state.msg = ok ? pg.right : (state.tries ? `The winning tiles are ${want.map((i) => shortName(tiles[i])).join(' and ')}. ${pg.right}` : 'Not quite. Try adding each tile to the hand in your head: can you make four sets and a pair?');
    } else {
      ok = pg.check(picked, tiles);
      state.msg = ok ? pg.right : pg.wrong;
    }
    state.tries = (state.tries || 0) + 1;
    state.ok = ok;
    state.solved = ok || (pg.type === 'waits' && state.tries >= 2); // Next shows; the picks stay changeable until right
    if (ok) chime([659, 784]);
    if (ok && pg.autoNext) {
      // Let Grandma's reply show for a moment, then carry on without a Next tap.
      state.auto = true;
      const here = page;
      const mine = state;
      setTimeout(() => { if (page === here && state === mine && root.isConnected) goNext(); }, 1800);
    }
    render();
  }

  function wrongClaim(pg, o) {
    if (o === 'pass') return "You could take it! Look at your hand again: which tiles match the discard?";
    if (o === 'chow' && pg.from !== 'left') return 'Careful: you can only chow from the player on your <b>left</b>.';
    if (o === 'chow' && pg.answer === 'win') return 'A chow is possible, but look closer: this tile completes your hand!';
    if (o === 'pung' && pg.answer !== 'pung') return 'A pung needs two matching tiles in your hand.';
    return 'Not this time. Try another option.';
  }

  render();
}

export { tileName };
