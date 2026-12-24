// Play with friends: host a room or join one with a code, then wait in the room until the host starts.

import { settings, setSetting } from './store.js';
import { OPPONENTS, CAST, avatar } from './cast.js';
import { topbar, seg, wireSegs, LENGTHS, esc, MIN_FANS } from './ui.js';
import { fadeIn } from './fade.js';
import { LEVELS } from './bots.js';
import { canGoOnline, cleanCode, CODE_LEN } from './net.js';
import { currentRoom, watchRoom, openRoom, enterRoom, leaveRoom, startRound, cleanName, savedSeat, lastRoom, shareRoom, whosHere } from './room.js';
import { callOut } from './calls.js';

export function mountOnline(root, { params }) {
  let error = '', shown = null;
  // The page was reloaded mid-game: take the same chair back.
  const seat = savedSeat();
  if (!currentRoom() && seat && !params.join && canGoOnline()) enterRoom(seat);

  const draw = () => {
    let r = currentRoom();
    if (r?.phase === 'ended') { error = r.error; leaveRoom(); r = null; }
    if (!r) front(root, params, error);
    else inRoom(root, r);
    // Fade when the page turns into something else, not each time a name or a rule on it changes.
    const now = !r ? 'front' : root.querySelector('.wait-dots') ? 'waiting' : 'room';
    if (shown && now !== shown) fadeIn(root);
    shown = now;
  };
  draw();
  return watchRoom(draw);
}

function front(root, params, error) {
  const s = settings();
  const code = cleanCode(root.querySelector('#code')?.value || params.join);
  const last = lastRoom();
  if (!canGoOnline()) {
    root.innerHTML = `${topbar('Play with friends')}<div class="page narrow online"><section class="panel"><h2>Not available here</h2><p>Online games need a secure (https) page. Open the published version of the game on this device, then try again.</p></section></div>`;
    return;
  }
  const you = `<section class="panel"><h2>You</h2>
      <label for="name">Your name, as your friends will see it</label>
      <input id="name" maxlength="12" autocomplete="off" placeholder="Name" value="${esc(s.onlineName)}">
      <label>Your look and voice: <b id="who">${CAST[s.onlineChar].name}</b></label>
      <div class="faces" role="radiogroup" aria-label="Your character">${OPPONENTS.map((id) => `<button type="button" role="radio" data-char="${id}" aria-label="${CAST[id].name}" aria-checked="${id === s.onlineChar}" class="${id === s.onlineChar ? 'on' : ''}">${avatar(id)}</button>`).join('')}</div></section>`;
  const join = `<section class="panel"><h2>${params.join ? 'You\'re invited' : 'Join a room'}</h2>
      <label for="code">Room code</label>
      <div class="code-row"><input id="code" maxlength="${CODE_LEN}" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="${'·'.repeat(CODE_LEN)}" value="${code}"><button class="btn ${params.join ? 'primary' : 'call'}" id="join">Join</button></div></section>`;
  const host = `<section class="panel"><h2>Host a room</h2><p class="small">You get a code to share with up to three friends. Empty chairs are filled by bots.</p><button class="btn ${params.join ? 'ghost' : 'primary'} wide" id="host">Host a room</button></section>`;
  root.innerHTML = `${topbar('Play with friends')}
  <div class="page narrow online">
    ${error ? `<section class="panel"><p class="err" role="alert">${esc(error)}</p></section>` : ''}
    ${last && !params.join ? `<section class="panel"><h2>Rejoin your game</h2><p class="small">If room <b>${esc(last.code)}</b> is still going, you can take your seat back.</p><button class="btn primary wide" id="rejoin">Rejoin room ${esc(last.code)}</button></section>` : ''}
    ${you}${params.join ? join + host : host + join}
    <p class="hint">Devices usually connect directly to each other, so the others in your room could work out your internet address. Only share codes with people you know.</p>
  </div>`;
  const name = () => {
    const el = root.querySelector('#name'), n = cleanName(el.value);
    if (!n) { el.focus(); el.placeholder = 'Type your name first'; return null; }
    setSetting('onlineName', n);
    return n;
  };
  root.querySelector('#name').onchange = (e) => setSetting('onlineName', cleanName(e.target.value));
  root.querySelectorAll('[data-char]').forEach((b) => {
    b.onclick = () => {
      setSetting('onlineChar', b.dataset.char);
      root.querySelectorAll('[data-char]').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      root.querySelector('#who').textContent = CAST[b.dataset.char].name;
      if (settings().voice) callOut(b.dataset.char, 'pung');
    };
  });
  const codeEl = root.querySelector('#code');
  const doJoin = () => {
    const c = cleanCode(codeEl.value);
    if (c.length < CODE_LEN) { codeEl.focus(); return; }
    const n = name();
    if (n) enterRoom({ code: c, name: n, char: settings().onlineChar, id: last?.code === c ? last.id : undefined });
  };
  const re = root.querySelector('#rejoin');
  if (re) re.onclick = () => enterRoom(last);
  root.querySelector('#join').onclick = doJoin;
  codeEl.onkeydown = (e) => { if (e.key === 'Enter') doJoin(); };
  root.querySelector('#host').onclick = () => {
    const n = name();
    if (n) openRoom({ name: n, char: settings().onlineChar, opts: { level: settings().level, length: settings().length, minFan: settings().minFan, speed: settings().speed } });
  };
}

function inRoom(root, r) {
  const host = r.role === 'host';
  if (r.phase === 'opening' || (!host && !r.list.length)) {
    const text = host ? 'Opening your room…' : { looking: `Looking for room ${r.code}…`, waiting: `Still looking for room ${r.code}. Ask the host to have the game open on their screen.`, connecting: 'Found it! Connecting…' }[r.state];
    root.innerHTML = `${topbar('Play with friends')}<div class="page narrow online"><section class="panel"><p class="wait-dots" role="status">${text}</p><button class="btn ghost wide" id="leave">Cancel</button></section></div>`;
    root.querySelector('#leave').onclick = () => leaveRoom();
    return;
  }
  const people = whosHere(), playing = r.phase === 'playing';
  const seats = [0, 1, 2, 3].map((i) => {
    const p = people[i];
    return p ? `<span class="tp-seat ${p.off ? 'off' : ''}">${avatar(p.char)}<small>${esc(p.name)}</small><em>${p.off ? (p.left ? 'left' : 'reconnecting…') : p.you ? (p.host ? 'you, host' : 'you') : p.host ? 'host' : 'ready'}</em></span>`
      : `<span class="tp-seat empty">${avatar('you')}<small>Open</small><em>or a bot</em></span>`;
  }).join('');
  const o = r.opts, friends = people.length - 1, bots = 4 - people.length;
  root.innerHTML = `${topbar('Your room')}
  <div class="page narrow online">
    <section class="panel">
      <label style="text-align:center">Room code</label>
      <p class="room-code">${r.code}</p>
      ${host || playing ? '<button class="btn call wide" id="share">Share the invite link</button>' : ''}
      ${host && r.relay === 'down' ? '<p class="err small" role="alert">Can\'t reach the service that helps friends find you. Check your internet; it keeps trying.</p>' : ''}
      <div class="room-seats">${seats}</div>
      ${playing ? `<a class="btn primary wide" role="link" tabindex="0" data-go="#play?online=${r.round}">Back to the table</a>`
    : host ? `<button class="btn primary wide" id="start" ${friends ? '' : 'disabled'}>${friends ? `Start: ${people.length} players${bots ? ` and ${bots} bot${bots > 1 ? 's' : ''}` : ''}` : 'Waiting for a friend to join…'}</button>
      <p class="hint">Keep this page open while friends join: the game runs on your device.</p>`
      : '<p class="wait-dots" role="status">Waiting for the host to start…</p>'}
    </section>
    <section class="panel"><h2>Table rules</h2>
      ${host && !playing ? `<label>Game length</label>${seg('length', Object.entries(LENGTHS).map(([v, l]) => ({ v, label: l.label })), o.length)}
      <label>Minimum fan to win</label>${seg('minFan', MIN_FANS, o.minFan)}
      <label>How well the bots play</label>${seg('level', ['easy', 'normal', 'hard', 'auntie'].map((v) => ({ v, label: LEVELS[v].label })), o.level)}`
    : `<p>${LENGTHS[o.length]?.label || ''} · minimum ${+o.minFan} fan${+o.minFan ? ', not counting flowers' : ''} · ${LEVELS[o.level]?.label || ''} bots</p>`}
      ${host && !playing ? '<p class="hint">Flowers pay, but don\'t count toward the minimum.</p>' : ''}
      <p class="hint">You get 60 seconds for a turn and 25 to claim a discard. After that the game moves on for you.</p>
    </section>
    <button class="btn ghost wide" id="leave">${host ? 'Close the room' : 'Leave the room'}</button>
  </div>`;
  if (host) {
    wireSegs(root, (k, v) => { if (['length', 'minFan', 'level'].includes(k)) r.setOpts({ [k]: v }); });
    const go = root.querySelector('#start');
    if (go) go.onclick = () => startRound(r.round ? { dealer: r.game?.dealer } : null);
  }
  const share = root.querySelector('#share');
  if (share) share.onclick = () => shareRoom(share);
  root.querySelector('#leave').onclick = () => leaveRoom();
}
