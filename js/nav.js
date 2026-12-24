// Moving between pages. Only the game's own buttons do it: the browser's back and forward (a swipe, a key, a mouse
// button) do nothing. Pages never add to the browser's history; the address only keeps the place for a reload.
//
// Buttons that change page carry data-go="#page" instead of being links, so holding one down shows no link menu.

/** Opened from an iPhone's Home Screen rather than in a browser tab. */
const homeScreen = navigator.standalone === true;
document.documentElement.classList.toggle('homescreen', homeScreen);

const tidy = (hash) => (hash === '#' ? '' : hash);
const root = () => `${location.pathname}${location.search}`;

// An invite link (?join=CODE) opens the online page with the code filled in.
const invite = new URLSearchParams(location.search);
if (invite.get('join')) {
  const code = invite.get('join');
  invite.delete('join');
  history.replaceState(history.state, '', `${location.pathname}${invite.size ? `?${invite}` : ''}#online?join=${encodeURIComponent(code)}`);
}

let current = tidy(location.hash);
let away = false; // the browser has just gone back, and is on its way forward again

const save = (state = history.state) => { if (!away) history.replaceState(state, '', root() + (current || '#')); };
const tell = () => setTimeout(() => dispatchEvent(new Event('pagechange')));

/** The page we're on, as '#name?options' ('' is the home page). */
export const here = () => current;

/** Go to a page. Everyone who cares hears 'pagechange'. force: even if we're already there. */
export function go(hash, force = false) {
  if (tidy(hash) === current && !force) return;
  current = tidy(hash);
  save();
  tell();
}

/** Attributes for a button that goes to a page. */
export const goTo = (hash, role = 'link') => `role="${role}" tabindex="0" data-go="${hash}"`;

document.addEventListener('click', (e) => {
  const el = e.target.closest?.('[data-go]');
  if (el && !e.defaultPrevented) go(el.dataset.go);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.repeat && e.target.matches?.('[data-go], [data-jump]')) { e.preventDefault(); e.target.click(); }
});

// In a browser tab, back would leave the game for whatever was open before. So keep a few spare steps behind this one:
// back lands on one, and we step straight forward again. A few, so that pressing it fast doesn't get past them. Browsers
// skip steps added before the first tap, so wait for one. Added to an iPhone's Home Screen there is nothing behind the
// game, and with no spare steps the swipe doesn't even start.
const TOP = 5; // history.state.nav counts up from 0; this one is the game's
if (!homeScreen && history.state?.nav !== TOP) {
  const arm = () => {
    for (const t of ['click', 'keydown']) removeEventListener(t, arm, true);
    save({ nav: 0 });
    for (let nav = 1; nav <= TOP; nav++) history.pushState({ nav }, '', location.href);
  };
  for (const t of ['click', 'keydown']) addEventListener(t, arm, true);
}
let unstick;
const settle = () => { clearTimeout(unstick); if (away) { away = false; save({ nav: TOP }); } };
addEventListener('popstate', (e) => {
  const nav = e.state?.nav;
  if (nav === TOP && away) { settle(); return; }
  if (nav != null) { // a spare step, or the page from before someone typed a new address
    away = true;
    history.go(Math.max(1, TOP - nav));
    clearTimeout(unstick); unstick = setTimeout(settle, 1000);
    return;
  }
  // Someone typed a new #page into the address bar.
  current = tidy(location.hash); save({ nav: TOP }); tell();
});

// iPhone Safari slides the page before along under a swipe from the edge, even though it then comes straight back. A touch
// that is claimed as it lands can't start that swipe. Claiming it also cancels the tap, so a touch that stays put is
// tapped by hand. (The thin strip can't start a scroll either.)
const EDGE = 24;
if ('ongesturestart' in window && navigator.maxTouchPoints > 0 && !homeScreen) {
  let held = null;
  document.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    held = null;
    if (e.touches.length > 1 || (t.clientX > EDGE && t.clientX < innerWidth - EDGE) || editable(e.target)) return;
    if (!e.cancelable) return;
    e.preventDefault();
    held = { x: t.clientX, y: t.clientY, at: e.timeStamp, el: e.target };
  }, { passive: false });
  document.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], h = held;
    held = null;
    if (h && e.timeStamp - h.at < 500 && Math.hypot(t.clientX - h.x, t.clientY - h.y) < 10) h.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY }));
  });
}

// No menus from holding or right-clicking, and nothing to drag, except where there's text to edit or a room code to copy.
const editable = (el) => el.closest?.('input, textarea, .room-code');
document.addEventListener('contextmenu', (e) => { if (!editable(e.target)) e.preventDefault(); });
document.addEventListener('dragstart', (e) => { if (!editable(e.target)) e.preventDefault(); });
