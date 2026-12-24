// Small shared UI helpers.

import { clack } from './sound.js';

export function topbar(title, back = '#') {
  return `<header class="topbar"><a class="back" role="link" tabindex="0" data-go="${back}" aria-label="Back">‹</a><h1>${title}</h1><span></span></header>`;
}

/** Segmented control: [{v, label}] */
export function seg(name, options, value) {
  return `<div class="seg" role="radiogroup" data-name="${name}">` + options.map((o) =>
    `<button type="button" role="radio" aria-checked="${o.v === value}" data-v="${o.v}" class="${o.v === value ? 'on' : ''}">${o.label}${o.sub ? `<small>${o.sub}</small>` : ''}</button>`).join('') + '</div>';
}

// The red box slides from the old choice to the new one, in about the time a page takes to fade in. It's the ::before of
// the chosen button, run from here so Reduce Motion doesn't cut it short. Some pages redraw themselves when a choice
// changes, so the slide is remembered and picked up again by the new copy of the bar.
let slide = null;
const boxAt = (b) => b.offsetLeft + (new DOMMatrix(getComputedStyle(b, '::before').transform).m41 || 0);
function runSlide(b) {
  const now = performance.now() - slide.from;
  if (now >= slide.ms || !b.animate) return;
  try {
    b.animate([{ transform: `translateX(${slide.x - b.offsetLeft}px)`, width: `${slide.w}px` }, { transform: 'none', width: `${b.offsetWidth}px` }],
      { duration: slide.ms, easing: 'cubic-bezier(0.3, 0.1, 0.2, 1)', pseudoElement: '::before' }).currentTime = now;
  } catch { /* an older browser: the box just jumps */ }
}

export function wireSegs(root, onChange) {
  root.querySelectorAll('.seg').forEach((s) => {
    const on = s.querySelector('.on');
    if (on && slide?.name === s.dataset.name) runSlide(on);
    s.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const all = [...s.children], old = s.querySelector('.on');
      if (old && old !== b) slide = { name: s.dataset.name, x: boxAt(old), w: old.offsetWidth, from: performance.now(), ms: 220 + 40 * Math.abs(all.indexOf(b) - all.indexOf(old)) };
      s.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      if (old && old !== b) runSlide(b);
      let v = b.dataset.v;
      if (v === 'true') v = true; else if (v === 'false') v = false; else if (/^\d+$/.test(v)) v = +v;
      onChange(s.dataset.name, v);
      clack(0.5);
    });
  });
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Selectors that have a tooltip, so one tooltip's click handler doesn't hide another's. */
const TIP_SELECTORS = new Set();

/**
 * A floating tooltip that follows hover on a computer and taps on a phone.
 * opts.onOpenClick(el): called when an element whose tip is already showing is clicked again.
 */
export function wireTooltips(root, selector, contentFor, opts = {}) {
  const tip = document.getElementById('tip');
  TIP_SELECTORS.add(selector);
  let current = null, currentKey = null;
  // Pages like the game table redraw often, so "the same thing" is matched by key, not by element.
  const same = (el) => current === el || (opts.key && currentKey != null && opts.key(el) === currentKey);
  const show = (el) => {
    current = el; currentKey = opts.key ? opts.key(el) : null;
    tip.innerHTML = contentFor(el);
    tip.hidden = false;
    const r = el.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left + r.width / 2 - tw / 2;
    x = Math.max(8, Math.min(window.innerWidth - tw - 8, x));
    let y = r.top - th - 10;
    if (y < 8) y = r.bottom + 10;
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    document.querySelectorAll('.tip-on').forEach((x) => x.classList.remove('tip-on'));
    el.classList.add('tip-on');
  };
  const hide = () => {
    if (!current) return;
    tip.hidden = true; current = null; currentKey = null;
    document.querySelectorAll('.tip-on').forEach((x) => x.classList.remove('tip-on'));
  };
  const over = (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest(selector); if (el && root.contains(el)) show(el); };
  const out = (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest(selector); if (el && !el.contains(e.relatedTarget) && current === el && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(selector) && same(e.relatedTarget.closest(selector)))) hide(); };
  const click = (e) => {
    const el = e.target.closest(selector);
    if (el && (root.contains(el) || (opts.key && same(el)))) {
      if (same(el) && opts.onOpenClick) { hide(); opts.onOpenClick(el); }
      else if (same(el)) hide();
      else show(el);
      return;
    }
    if (![...TIP_SELECTORS].some((sel) => e.target.closest(sel))) hide();
  };
  root.addEventListener('pointerover', over);
  root.addEventListener('pointerout', out);
  document.addEventListener('click', click);
  window.addEventListener('scroll', hide, { passive: true, capture: true });
  return () => {
    hide();
    TIP_SELECTORS.delete(selector);
    root.removeEventListener('pointerover', over);
    root.removeEventListener('pointerout', out);
    document.removeEventListener('click', click);
    window.removeEventListener('scroll', hide, { capture: true });
  };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The choices for a table's minimum fan. Flowers pay but don't count toward it (see isFlowerFan in scoring.js). */
export const MIN_FANS = [{ v: 0, label: '0', sub: 'any hand' }, { v: 1, label: '1', sub: 'light' }, { v: 2, label: '2', sub: 'medium' }, { v: 3, label: '3', sub: 'strict' }];
export const MIN_FAN_HELP = 'Fan are points for special features of a hand. With 0, any complete hand wins: best for learning. Flowers still pay, but they don\'t count toward the minimum, so 1, 2 and 3 ask for fan from the hand itself. At 3, expect a lot of draws.';

/** What each game length means. Hand counts measured with bot games. */
export const LENGTHS = {
  one: { label: 'One hand', text: 'A single deal. It ends as soon as someone wins or the wall runs out. Quickest.' },
  east: { label: 'East round', text: 'Everyone gets a turn as dealer, and points add up. At least 4 hands, usually 5 to 8, because a dealer who wins (or a draw) deals again.' },
  full: { label: 'Full game', text: 'Four rounds: East, South, West, then North. Everyone deals in each round. At least 16 hands, usually 20 to 30.' },
};
export const lengthHelp = (sel) => `<dl class="len-help">${Object.entries(LENGTHS).map(([k, l]) => `<div data-len="${k}" class="${k === sel ? 'on' : ''}"><dt>${l.label}</dt><dd>${l.text}</dd></div>`).join('')}</dl>`;
export function markLength(root, sel) { root.querySelectorAll('.len-help [data-len]').forEach((d) => d.classList.toggle('on', d.dataset.len === sel)); }
