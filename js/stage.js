// A tiny animation stage: tiles and labels glide between keyframes.
//
// frames: [{ cap, ms, t: [[key, tile, x, y, opts]], l: [[key, x, y, text, cls]] }]
//   x, y are in tile units; opts: { d: face down, hl: 'gold'|'red'|'jade', r: degrees, s: scale, o: opacity }
// Tiles or labels missing from a frame fade out; new ones fade in where they first appear.

import { tileHTML } from './tiles.js';

export function makeStage(el, frames, { cols, rows, maxTile = 46 } = {}) {
  el.classList.add('stage');
  el.innerHTML = '<div class="stage-area"></div><p class="stage-cap"></p><button class="stage-btn" aria-label="Pause animation">❚❚</button>';
  const area = el.querySelector('.stage-area');
  const cap = el.querySelector('.stage-cap');
  const btn = el.querySelector('.stage-btn');
  const nodes = new Map();
  let u = 40, uv = 56, offX = 0;
  let i = -1, timer = null, playing = false, visible = false, paused = false;

  function measure() {
    const w = area.clientWidth || 300;
    u = Math.min(w / cols, maxTile / 0.9);
    const tw = u * 0.9;
    uv = tw * 1.34 * 1.12;
    offX = (w - u * cols) / 2;
    area.style.height = `${rows * uv}px`;
    area.style.setProperty('--tw', `${tw}px`);
  }

  function place(node, x, y, o = {}) {
    const tr = `translate(${offX + x * u}px, ${y * uv}px) rotate(${o.r || 0}deg) scale(${o.s || 1})`;
    node.style.transform = tr;
    node.style.opacity = o.o ?? 1;
  }

  function show(k) {
    const f = frames[k];
    cap.innerHTML = f.cap || '';
    const keep = new Set();
    for (const [key, tile, x, y, o = {}] of f.t || []) {
      keep.add(key);
      let n = nodes.get(key);
      const html = tileHTML(o.d ? -1 : tile, { cls: `st ${o.hl ? 'hl-' + o.hl : ''}` });
      if (!n) {
        const w = document.createElement('div');
        w.innerHTML = html;
        n = w.firstChild;
        n.style.opacity = 0;
        place(n, x, y - 0.3, { ...o, o: 0 });
        area.appendChild(n);
        nodes.set(key, n);
        n.dataset.k = key;
        n.dataset.html = html;
        n.getBoundingClientRect(); // start the fade from here
      } else if (n.dataset.html !== html) {
        const w = document.createElement('div');
        w.innerHTML = html;
        const fresh = w.firstChild;
        fresh.style.transform = n.style.transform;
        fresh.style.opacity = n.style.opacity;
        fresh.dataset.k = key;
        fresh.dataset.html = html;
        n.replaceWith(fresh);
        nodes.set(key, fresh);
        n = fresh;
        n.getBoundingClientRect();
      }
      place(n, x, y, o);
    }
    for (const [key, x, y, text, cls = ''] of f.l || []) {
      const k = 'L:' + key;
      keep.add(k);
      let n = nodes.get(k);
      if (!n) {
        n = document.createElement('div');
        n.className = `st-label ${cls}`;
        n.style.opacity = 0;
        area.appendChild(n);
        nodes.set(k, n);
        place(n, x, y, { o: 0 });
        n.getBoundingClientRect();
      }
      n.className = `st-label ${cls}`;
      n.innerHTML = text;
      place(n, x, y);
    }
    for (const [key, n] of nodes) {
      if (!keep.has(key)) {
        n.style.opacity = 0;
        nodes.delete(key);
        setTimeout(() => n.remove(), 600);
      }
    }
  }

  function step() {
    i = (i + 1) % frames.length;
    if (i === 0) {
      // Clear everything for a fresh loop.
      for (const n of nodes.values()) n.remove();
      nodes.clear();
    }
    show(i);
    const hold = (frames[i].ms || 1700) + (i === frames.length - 1 ? 1800 : 0);
    timer = setTimeout(() => { if (playing) step(); }, hold);
  }

  function play() { if (playing || paused || !visible) return; playing = true; step(); }
  function stop() { playing = false; clearTimeout(timer); }

  btn.onclick = () => {
    paused = !paused;
    btn.textContent = paused ? '▶' : '❚❚';
    btn.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    if (paused) stop(); else play();
  };

  measure();
  // Draw the first frame right away, even before it scrolls into view.
  show(0); i = 0;
  const io = new IntersectionObserver((ents) => {
    visible = ents[0].isIntersecting;
    if (visible) { if (!playing && !paused) { playing = true; timer = setTimeout(step, frames[0].ms || 1700); } } else stop();
  }, { threshold: 0.3 });
  io.observe(el);
  const ro = new ResizeObserver(() => { measure(); if (i >= 0) show(i); });
  ro.observe(area);
  return () => { stop(); io.disconnect(); ro.disconnect(); };
}
