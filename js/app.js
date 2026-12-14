// chillMahjong: app shell, menu, settings and the simple hash router.

import { installSprite, tileHTML } from './tiles.js';
import { settings, setSetting, applySettings, stats, resetStory } from './store.js';
import { mountPlay } from './play.js';
import { mountRules } from './rulespage.js';
import { mountTiles } from './gallery.js';
import { mountStory } from './story.js';
import { topbar, seg, wireSegs } from './ui.js';

export const APP_VERSION = '0.1.0';

const app = document.getElementById('app');
let cleanup = null;

const VIEWS = {
  '': mountMenu,
  play: mountPlay,
  story: mountStory,
  rules: mountRules,
  tiles: mountTiles,
  settings: mountSettings,
};

export function go(hash) { location.hash = hash; }

function route() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  const h = location.hash.replace(/^#/, '');
  const [path, query] = h.split('?');
  const [name, ...rest] = path.split('/');
  const params = Object.fromEntries(new URLSearchParams(query || ''));
  const view = VIEWS[name] || mountMenu;
  // A fresh element per view, so no listener outlives its screen.
  const el = document.createElement('div');
  el.className = 'view';
  app.replaceChildren(el);
  app.className = `view-${name || 'menu'}`;
  window.scrollTo(0, 0);
  cleanup = view(el, { params, rest }) || null;
}

function mountMenu(root) {
  const st = stats();
  root.innerHTML = `
  <div class="menu">
    <div class="lanterns" aria-hidden="true"><span></span><span></span></div>
    <div class="brand">
      <div class="brand-cn">麻將</div>
      <h1>chillMahjong</h1>
      <p>A quiet game of Chinese mahjong at the night tea house.</p>
      <div class="brand-tiles">${[31, 27, 9, 22, 32].map((t) => tileHTML(t)).join('')}</div>
    </div>
    <nav class="menu-cards">
      <a class="card big" href="#story"><span class="ic">茶</span><b>Learn with Grandma</b><small>Story mode: start here if you're new</small></a>
      <a class="card big" href="#play"><span class="ic">胡</span><b>Play</b><small>Against bots: Easy, Normal or Auntie</small></a>
      <a class="card" href="#rules"><span class="ic">規</span><b>Rules</b><small>How it all works, with animations</small></a>
      <a class="card" href="#tiles"><span class="ic">牌</span><b>Tiles &amp; Sets</b><small>Every tile, and the sets they make</small></a>
      <a class="card" href="#settings"><span class="ic">設</span><b>Settings</b><small>Labels, sound, rules options</small></a>
    </nav>
    ${st.hands ? `<p class="stats">Hands played ${st.hands} · won ${st.wins} · best ${st.best} fan</p>` : ''}
    <p class="ver">v${APP_VERSION}</p>
  </div>`;
}

function mountSettings(root) {
  const s = settings();
  root.innerHTML = `${topbar('Settings')}
  <div class="page narrow">
    <section class="panel">
      <h2>Bots</h2>
      <label>Difficulty</label>
      ${seg('level', [{ v: 'easy', label: 'Easy' }, { v: 'normal', label: 'Normal' }, { v: 'auntie', label: 'Auntie', sub: 'hard' }], s.level)}
      <label>Bot speed</label>
      ${seg('speed', [{ v: 'slow', label: 'Slow' }, { v: 'normal', label: 'Normal' }, { v: 'fast', label: 'Fast' }], s.speed)}
    </section>
    <section class="panel">
      <h2>Table rules</h2>
      <label>Game length</label>
      ${seg('length', [{ v: 'one', label: 'One hand' }, { v: 'east', label: 'East round', sub: '4+ hands' }, { v: 'full', label: 'Full game', sub: '16+ hands' }], s.length)}
      <label>Minimum fan to win</label>
      ${seg('minFan', [{ v: 0, label: '0', sub: 'any hand' }, { v: 1, label: '1' }, { v: 3, label: '3', sub: 'classic' }], s.minFan)}
      <p class="hint">Fan are points for special features of a hand. With 0, any complete hand wins: best for learning.</p>
    </section>
    <section class="panel">
      <h2>Help</h2>
      <label>Corner labels on tiles</label>
      ${seg('labels', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], s.labels)}
      <label>Coach tips every turn in normal games</label>
      ${seg('coach', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], s.coach)}
      <label>Sound</label>
      ${seg('sound', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], s.sound)}
    </section>
    <section class="panel">
      <h2>Story</h2>
      <button class="btn ghost" id="reset-story">Reset story progress</button>
    </section>
  </div>`;
  wireSegs(root, (k, v) => setSetting(k, v));
  root.querySelector('#reset-story').onclick = (e) => { resetStory(); e.target.textContent = 'Story progress cleared'; };
}

installSprite();
applySettings();
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
