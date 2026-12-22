// Quick fades between pages, games and cards. They're run from here, not from the stylesheet, so they also play with
// Reduce Motion on: only the opacity changes and nothing moves.

export const FADE_OUT = 150, FADE_IN = 260;
const outs = new WeakMap();

/** Fade `el` in. If it was faded out before, this brings it back. */
export function fadeIn(el, ms = FADE_IN) {
  if (!el) return;
  outs.get(el)?.cancel();
  outs.delete(el);
  el.inert = false;
  el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
}

/** Fade `el` out and leave it invisible and untappable. Resolves when it's gone (a timer, so a hidden page can't stall it). */
export function fadeOut(el, ms = FADE_OUT) {
  if (!el || !el.animate || document.hidden) return Promise.resolve();
  el.inert = true;
  outs.set(el, el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' }));
  return new Promise((r) => setTimeout(r, ms));
}

/** Clear the card in `overlay` at once as far as the game is concerned, while its picture fades away on top. */
export function closeCard(overlay) {
  const card = overlay.querySelector('.modal');
  if (!card) { overlay.innerHTML = ''; return; }
  const sheet = card.querySelector('.sheet'), top = sheet?.scrollTop;
  overlay.parentNode.append(card); // out of the overlay, so nothing finds its buttons
  overlay.innerHTML = '';
  if (sheet) sheet.scrollTop = top;
  card.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
  fadeOut(card).then(() => card.remove());
}
