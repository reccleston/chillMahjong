// chillMahjong: app shell, menu, settings and the simple hash router.

import { installSprite, tileHTML } from './tiles.js';
import { settings, setSetting, applySettings, stats, resetStory, climb } from './store.js';
import { mountPlay, resumeHash, liveGameInfo } from './play.js';
import { mountRules } from './rulespage.js';
import { mountTiles } from './gallery.js';
import { mountStory } from './story.js';
import { mountClimb } from './climbpage.js';
import { mountOnline } from './onlinepage.js';
import { currentRoom } from './room.js';
import { canPickMix, soundSettingsChanged, soundStatus, soundLog } from './sound.js';
import { CLIMB } from './climb.js';
import { mountWords, openWordCard } from './vocabpage.js';
import { glossify, termTip, GLOSS_AREAS } from './vocab.js';
import { callOut } from './calls.js';
import { topbar, seg, wireSegs, wireTooltips, lengthHelp, markLength } from './ui.js';

export const APP_VERSION = '0.14.7';

const app = document.getElementById('app');
let cleanup = null;

const VIEWS = {
  '': mountMenu,
  play: mountPlay,
  story: mountStory,
  climb: mountClimb,
  online: mountOnline,
  rules: mountRules,
  tiles: mountTiles,
  words: mountWords,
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
  // Came here from a game's menu: the back arrow goes straight back to the table.
  if (params.from === 'play' && resumeHash()) el.querySelector('.topbar .back')?.setAttribute('href', resumeHash());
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
      ${(() => { const g = liveGameInfo(); return g ? `<a class="card big resume" href="${g.hash}"><span class="ic">續</span><b>Resume your game</b><small>${g.online ? 'Your friends are at the table' : g.climb != null ? `Table ${g.climb + 1} of the climb` : g.story ? 'Your table with Grandma' : 'Your hand is waiting, just as you left it'}</small></a>` : ''; })()}
      <a class="card big" href="#story"><span class="ic">茶</span><b>Learn with Grandma</b><small>Nine short lessons: start here if you're new</small></a>
      <a class="card big" href="#climb"><span class="ic">登</span><b>The Climb</b><small>${climb().done ? 'You bested the aunties!' : climb().length ? `Story mode: you're at table ${climb().table + 1} of ${CLIMB.length}` : 'Story mode: beat nine tables to reach the aunties'}</small></a>
      <a class="card big" href="#play"><span class="ic">胡</span><b>Play</b><small>Against bots: Easy, Normal, Hard or Auntie</small></a>
      <a class="card big" href="#online"><span class="ic">友</span><b>Play with friends</b><small>Online for 2 to 4: host a room and share the code</small></a>
      <a class="card" href="#rules"><span class="ic">規</span><b>Rules</b><small>How it all works, with animations</small></a>
      <a class="card" href="#tiles"><span class="ic">牌</span><b>Tiles &amp; Sets</b><small>Every tile, and the sets they make</small></a>
      <a class="card" href="#words"><span class="ic">詞</span><b>Words &amp; Sayings</b><small>碰, 吃, 槓, 胡 and more, animated</small></a>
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
      ${seg('level', [{ v: 'easy', label: 'Easy' }, { v: 'normal', label: 'Normal' }, { v: 'hard', label: 'Hard' }, { v: 'auntie', label: 'Auntie', sub: 'hardest' }], s.level)}
      <label>Bot speed</label>
      ${seg('speed', [{ v: 'slow', label: 'Slow' }, { v: 'normal', label: 'Normal' }, { v: 'fast', label: 'Fast' }], s.speed)}
    </section>
    <section class="panel">
      <h2>Table rules</h2>
      <label>Game length</label>
      ${seg('length', [{ v: 'one', label: 'One hand' }, { v: 'east', label: 'East round', sub: '4+ hands' }, { v: 'full', label: 'Full game', sub: '16+ hands' }], s.length)}
      ${lengthHelp(s.length)}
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
      <label>Say calls aloud</label>
      ${seg('voice', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], s.voice)}
      <div class="voice-langs ${s.voice ? '' : 'off'}">
        <label><span class="cn">粵</span> Cantonese: 碰! 上! 槓! 食糊! 自摸!</label>
        ${seg('lang-yue', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], s.voiceLang === 'yue')}
        <label><span class="cn">普</span> Mandarin: 碰! 吃! 槓! 胡了! 自摸!</label>
        ${seg('lang-zh', [{ v: true, label: 'On' }, { v: false, label: 'Off' }], s.voiceLang !== 'yue')}
        <label>Your own voice</label>
        ${seg('myVoice', [{ v: 'girl', label: 'Girl' }, { v: 'boy', label: 'Boy' }], s.myVoice)}
        <div class="hear"><button class="btn ghost sm" data-hear="girl">🔊 Hear a girl's call</button><button class="btn ghost sm" data-hear="boy">🔊 Hear a boy's call</button></div>
      </div>
      ${canPickMix() ? `<label>Sound on this iPhone</label>
      ${seg('overSilent', [{ v: false, label: 'Music first' }, { v: true, label: 'Ignore silent mode' }], s.overSilent)}
      <p class="hint"><b>Music first:</b> your iPhone plays either your music or the game, not both at once. Your music stops when the game's sound starts. Press play on it again and the game goes quiet and leaves it alone. 🔇 on the ☰ button means the game is quiet: open the menu to bring its sound back. Silent mode mutes the game, and Cantonese calls stay silent. <b>Ignore silent mode:</b> the game always plays and stops your music. For music with no interruptions, turn off both Sound and Say calls aloud.</p>` : ''}
      <p class="hint">Mandarin calls are performed: each character has their own voice, some cheerful, some out to win. Cantonese uses your device's own voice, which sounds plainer. One language at a time: switching one on switches the other off. See <a href="#words">Words &amp; Sayings</a> for what they mean.</p>
    </section>
    <section class="panel">
      <h2>Lessons</h2>
      <button class="btn ghost" id="reset-story">Reset lesson progress</button>
    </section>
    ${canPickMix() ? `<section class="panel">
      <h2>Does the game stop your music?</h2>
      <p>This 3-minute test tries five ways of playing sound to find one your iPhone allows alongside your music.</p>
      <button class="btn ghost" id="soundtest">Set up the sound test</button>
      <p>If it stops during a game, come straight here. The log shows what the sound was doing.</p>
      <button class="btn ghost" id="soundlog">Show the sound log</button>
    </section>` : ''}
    <p class="ver" id="status"></p>
  </div>`;
  const st = root.querySelector('#soundtest');
  if (st) st.onclick = () => {
    localStorage.setItem('chillMahjong.soundTest', '{}');
    st.parentNode.innerHTML = '<h2>Ready</h2><p><b>1.</b> Close this app fully: swipe it away in the app switcher.<br><b>2.</b> Start your music.<br><b>3.</b> Open the app again. The test starts by itself.</p>';
  };
  const sl = root.querySelector('#soundlog');
  if (sl) sl.onclick = () => {
    const text = `v${APP_VERSION} · ${soundStatus()}\n${soundLog()}`;
    const pre = document.createElement('pre');
    pre.className = 'soundlog'; pre.textContent = text;
    const copy = document.createElement('button');
    copy.className = 'btn ghost'; copy.textContent = 'Copy the log';
    copy.onclick = () => navigator.clipboard.writeText(text).then(() => { copy.textContent = 'Copied'; }, () => {});
    sl.replaceWith(copy, pre);
  };
  // For tracking down sound trouble on a phone.
  const status = () => { root.querySelector('#status').textContent = `v${APP_VERSION} · ${soundStatus()}`; };
  status();
  const ticking = setInterval(() => (root.querySelector('#status') ? status() : clearInterval(ticking)), 1000);
  // The two language rows always hold opposite values.
  const setSeg = (name, val) => root.querySelectorAll(`.seg[data-name="${name}"] button`).forEach((b) => {
    const on = b.dataset.v === String(val);
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
  });
  wireSegs(root, (k, v) => {
    if (k === 'lang-yue' || k === 'lang-zh') {
      const lang = (k === 'lang-yue') === v ? 'yue' : 'zh';
      setSetting('voiceLang', lang);
      setSeg('lang-yue', lang === 'yue');
      setSeg('lang-zh', lang === 'zh');
      return;
    }
    setSetting(k, v);
    if (k === 'length') markLength(root, v);
    if (['sound', 'voice', 'overSilent'].includes(k)) soundSettingsChanged();
    if (k === 'voice') root.querySelector('.voice-langs').classList.toggle('off', !v);
  });
  root.querySelectorAll('[data-hear]').forEach((b) => {
    b.onclick = () => callOut(b.dataset.hear, ['pung', 'chow', 'kong', 'win', 'zimo'][Math.floor(Math.random() * 5)], true);
  });
  root.querySelector('#reset-story').onclick = (e) => { resetStory(); e.target.textContent = 'Lesson progress cleared'; };
}

installSprite();
applySettings();

// Vocabulary words get a dotted underline wherever they appear; hover or tap for the meaning,
// click again to open Words & Sayings.
let glossQueued = false;
new MutationObserver(() => {
  if (glossQueued) return;
  glossQueued = true;
  requestAnimationFrame(() => { glossQueued = false; document.querySelectorAll(GLOSS_AREAS).forEach(glossify); });
}).observe(app, { childList: true, subtree: true });
wireTooltips(document.body, '.term', (el) => termTip(el.dataset.term), { key: (el) => el.dataset.term, onOpenClick: (el) => openWordCard(el.dataset.term) });
window.addEventListener('hashchange', route);
// An invite link (?join=CODE) opens the online page with the code filled in.
const invite = new URLSearchParams(location.search);
if (invite.get('join')) {
  const code = invite.get('join');
  invite.delete('join');
  history.replaceState(null, '', `${location.pathname}${invite.size ? `?${invite}` : ''}#online?join=${encodeURIComponent(code)}`);
}
route();

if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
  // An installed app can stay open for days, so look for a new version whenever it comes back to the front, and switch
  // to it once nobody is in the middle of something.
  const hadOne = !!navigator.serviceWorker.controller;
  let fresh = false;
  const swap = () => { if (fresh && !liveGameInfo() && !currentRoom() && !location.hash.replace('#', '')) location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadOne) { fresh = true; swap(); } });
  window.addEventListener('hashchange', swap);
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
}
