// The Climb's page: pick a length, see the nine tables, and sit down at the next one.

import { CLIMB, startClimb, clearClimb, climbGame } from './climb.js';
import { climb, settings } from './store.js';
import { CAST, avatar } from './cast.js';
import { topbar, seg, wireSegs, LENGTHS, lengthHelp, markLength } from './ui.js';
import { fadeIn } from './fade.js';
import { liveGameInfo, endClimbGame } from './play.js';

export function mountClimb(root) {
  const c = climb();
  if (!c.length) return pickLength(root);

  const game = climbGame();
  const open = liveGameInfo();
  const t = CLIMB[c.table];
  const started = !!c.match || open?.climb === c.table;
  const seatName = ['On your right', 'Across', 'On your left'];
  const list = CLIMB.map((x, i) => {
    const state = i < c.table ? 'done' : i === c.table ? 'next' : 'locked';
    return `<li><div class="chapter ${state}" ${state === 'next' ? 'aria-current="step"' : ''}>
      <span class="ch-cn">${x.cn}</span><span class="ch-txt"><small>Table ${i + 1}</small><b>${x.title}</b><em>${mix(x.levels)}</em></span>
      <span class="ch-mark">${{ done: '✓', next: '', locked: '🔒' }[state]}</span></div></li>`;
  }).join('');

  root.innerHTML = `${topbar('The Climb')}
  <div class="page narrow story-list">
    ${c.done ? `<div class="chapter-done"><div class="seal">勝</div><h2>You bested the aunties</h2><p>Nine tables, all beaten, playing ${LENGTHS[c.length].label.toLowerCase()} at each.</p></div>`
    : `<section class="panel">
      <h2>Table ${c.table + 1}: ${t.title}</h2>
      <div class="climb-now">${game.cast.map((id, i) => `<span class="tp-seat">${avatar(id)}<small>${CAST[id].name}</small><em>${seatName[i]}</em></span>`).join('')}</div>
      <p class="climb-facts"><b>${LENGTHS[c.length].label}</b> · minimum <b>${game.minFan} fan</b> to win a hand${game.minFan ? ' (flowers don\'t count)' : ''}${c.tries ? ` · try ${c.tries + 1}` : ''}${c.match ? `<br>${c.match.handNo} hand${c.match.handNo === 1 ? '' : 's'} played, you have <b>${c.match.scores[0]}</b> points` : ''}<br>Come first, on your own, to move up.</p>
      <a class="btn primary wide" role="link" tabindex="0" data-go="#play?climb=1">${started ? 'Carry on' : 'Sit down'}</a>
      ${open && open.climb == null ? '<p class="hint">You have another game open. Sitting down here ends it.</p>' : ''}
    </section>`}
    <ol class="chapters">${list}</ol>
    <p class="climb-over"><button class="btn ghost sm" id="over">${c.done ? 'Climb again' : 'Start over'}</button></p>
  </div>`;
  // Starting over wipes the climb, so it takes a second tap.
  const over = root.querySelector('#over');
  over.onclick = () => {
    if (!c.done && !over.dataset.sure) { over.dataset.sure = 1; over.textContent = 'Lose your progress? Tap again to start over'; return; }
    endClimbGame();
    clearClimb();
    mountClimb(root);
    fadeIn(root);
  };
}

function mix(levels) {
  const n = { easy: 0, normal: 0, hard: 0, auntie: 0 };
  levels.forEach((l) => n[l]++);
  return Object.entries(n).filter(([, k]) => k).map(([l, k]) => `${k} ${l[0].toUpperCase()}${l.slice(1)}`).join(', ');
}

function pickLength(root) {
  let length = settings().length;
  root.innerHTML = `${topbar('The Climb')}
  <div class="page narrow story-list">
    <div class="story-hero">${avatar('nainai', 'xl')}<p>Nine tables stand between you and the aunties, and every one is tougher than the last. Come first to move up. Lose, and you try the same table again with new faces. Your place is saved after every hand.</p></div>
    <section class="panel">
      <h2>How long is each game?</h2>
      ${seg('length', Object.entries(LENGTHS).map(([v, l]) => ({ v, label: l.label })), length)}
      ${lengthHelp(length)}
      <p class="hint">Choose carefully: all nine tables use this length, and you can only change it by starting over. The players, seats and minimum fan are drawn at random.</p>
      <button class="btn primary wide" id="begin">Begin the climb</button>
    </section>
  </div>`;
  wireSegs(root, (k, v) => { length = v; markLength(root, v); });
  root.querySelector('#begin').onclick = () => { startClimb(length); mountClimb(root); root.scrollTop = 0; fadeIn(root); };
}
