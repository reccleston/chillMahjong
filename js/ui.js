// Small shared UI helpers.

import { clack } from './sound.js';

export function topbar(title, back = '#') {
  return `<header class="topbar"><a class="back" href="${back}" aria-label="Back">‹</a><h1>${title}</h1><span></span></header>`;
}

/** Segmented control: [{v, label}] */
export function seg(name, options, value) {
  return `<div class="seg" role="radiogroup" data-name="${name}">` + options.map((o) =>
    `<button type="button" role="radio" aria-checked="${o.v === value}" data-v="${o.v}" class="${o.v === value ? 'on' : ''}">${o.label}${o.sub ? `<small>${o.sub}</small>` : ''}</button>`).join('') + '</div>';
}

export function wireSegs(root, onChange) {
  root.querySelectorAll('.seg').forEach((s) => {
    s.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      s.querySelectorAll('button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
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

/** A floating tooltip that follows hover on a computer and taps on a phone. */
export function wireTooltips(root, selector, contentFor) {
  const tip = document.getElementById('tip');
  let current = null;
  const show = (el) => {
    current = el;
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
    root.querySelectorAll('.tip-on').forEach((x) => x.classList.remove('tip-on'));
    el.classList.add('tip-on');
  };
  const hide = () => { tip.hidden = true; current = null; root.querySelectorAll('.tip-on').forEach((x) => x.classList.remove('tip-on')); };
  const over = (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest(selector); if (el && root.contains(el)) show(el); };
  const out = (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest(selector); if (el && !el.contains(e.relatedTarget)) hide(); };
  const click = (e) => { const el = e.target.closest(selector); if (el && root.contains(el)) { if (current === el) hide(); else show(el); } else hide(); };
  root.addEventListener('pointerover', over);
  root.addEventListener('pointerout', out);
  document.addEventListener('click', click);
  window.addEventListener('scroll', hide, { passive: true });
  return () => { hide(); document.removeEventListener('click', click); window.removeEventListener('scroll', hide); };
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
