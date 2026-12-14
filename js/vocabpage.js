// Words & Sayings: the vocabulary bank, with animated examples and pronunciation.

import { WORDS, CATEGORIES, speak, canSpeak } from './vocab.js';
import { makeStage } from './stage.js';
import { topbar, esc } from './ui.js';

export function mountWords(root, { params }) {
  let cat = params.cat || 'all';
  root.innerHTML = `${topbar('Words &amp; Sayings')}
  <div class="page words">
    <p class="intro">The classic words you'll hear around a mahjong table: what to shout when you take a tile, the names of famous hands, and a few sayings. Chinese, pronunciation, what it literally means, and a little animation of each. ${canSpeak() ? 'Tap <b>🔊</b> to hear it (Cantonese or Mandarin, if your device has the voice).' : ''}</p>
    <div class="word-tools">
      <input type="search" id="wsearch" placeholder="Search: pung, 胡, flush…" aria-label="Search words" autocomplete="off">
      <div class="chips" role="tablist">
        <button data-cat="all" class="${cat === 'all' ? 'on' : ''}">All</button>
        ${CATEGORIES.map((c) => `<button data-cat="${c.id}" class="${cat === c.id ? 'on' : ''}"><span class="cn">${c.cn}</span> ${c.name}</button>`).join('')}
      </div>
    </div>
    <div class="word-list">${CATEGORIES.map((c) => `
      <section class="word-cat" data-cat="${c.id}"><h2><span class="cn">${c.cn}</span>${c.name}</h2>
      <div class="word-grid">${WORDS.filter((w) => w.cat === c.id).map(cardHTML).join('')}</div></section>`).join('')}
    </div>
    <p class="empty" hidden>No words match.</p>
  </div>`;

  const stops = [];
  const made = new Set();
  const io = new IntersectionObserver((ents) => {
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      const el = e.target;
      const id = el.dataset.stage;
      if (made.has(id)) continue;
      made.add(id);
      const w = WORDS.find((x) => x.id === id);
      stops.push(makeStage(el, w.frames, { cols: w.cols, rows: w.rows, maxTile: 40 }));
    }
  }, { rootMargin: '200px' });
  root.querySelectorAll('[data-stage]').forEach((el) => io.observe(el));

  const filter = () => {
    const q = root.querySelector('#wsearch').value.trim().toLowerCase();
    let any = false;
    root.querySelectorAll('.word-card').forEach((card) => {
      const w = WORDS.find((x) => x.id === card.dataset.id);
      const hay = [w.en, w.cn, w.py, w.yue, w.lit, w.text, ...w.also].join(' ').toLowerCase();
      const ok = (cat === 'all' || w.cat === cat) && (!q || hay.includes(q));
      card.hidden = !ok;
      if (ok) any = true;
    });
    root.querySelectorAll('.word-cat').forEach((sec) => { sec.hidden = ![...sec.querySelectorAll('.word-card')].some((c) => !c.hidden); });
    root.querySelector('.empty').hidden = any;
  };
  root.querySelector('#wsearch').addEventListener('input', filter);
  root.querySelector('.chips').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    cat = b.dataset.cat;
    root.querySelectorAll('.chips button').forEach((x) => x.classList.toggle('on', x === b));
    filter();
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-say]');
    if (b) speak(b.dataset.say, b.dataset.lang);
  });
  filter();

  if (params.w) {
    const card = root.querySelector(`.word-card[data-id="${CSS.escape(params.w)}"]`);
    if (card) {
      // Animations above it size themselves as they load, so settle the scroll a few times.
      card.classList.add('flash');
      for (const ms of [60, 400, 900]) setTimeout(() => card.scrollIntoView({ block: 'start' }), ms);
    }
  }
  return () => { io.disconnect(); stops.forEach((f) => f()); };
}

function cardHTML(w) {
  const sayCn = w.cn.replace(/[^㐀-鿿]/g, '');
  return `<article class="word-card" data-id="${w.id}" id="w-${w.id}">
    <header>
      <span class="word-cn cn ${w.cn.length >= 3 ? 'long' : ''}">${w.cn}</span>
      <div class="word-name"><h3>${w.en}${w.also.length && /^[A-Z]/.test(w.also[0]) ? ` <small>(${esc(w.also.filter((a) => /^[A-Z]/.test(a)).join(', '))})</small>` : ''}</h3>
        <p class="pron"><span title="Mandarin">${w.py}</span>${w.yue ? ` · <span title="Cantonese">粵 ${w.yue}</span>` : ''}</p></div>
      ${canSpeak() ? `<div class="say"><button class="btn ghost sm" data-say="${sayCn}" data-lang="yue" aria-label="Say it in Cantonese">🔊 粵</button><button class="btn ghost sm" data-say="${sayCn}" data-lang="zh" aria-label="Say it in Mandarin">🔊 普</button></div>` : ''}
    </header>
    <p class="lit">Literally ${w.lit}</p>
    <p>${w.text}</p>
    <div class="word-stage" data-stage="${w.id}"></div>
  </article>`;
}
