// Golden fireworks and sparkles around the winner's card.

const GOLD = ['#fff3c4', '#ffd86b', '#f0b93a', '#ffe9a0', '#ffb347'];
const any = (a) => a[Math.floor(Math.random() * a.length)];

/** layer: a positioned element covering the table. card: the winner's card. Runs for about two and a half seconds. */
export function celebrate(layer, card) {
  // Plays in full even with Reduce Motion on: the owner wants every win to feel good.
  if (!layer || !card) return;
  const L = layer.getBoundingClientRect(), c = card.getBoundingClientRect();
  const box = document.createElement('div');
  box.className = 'fireworks';
  box.setAttribute('aria-hidden', 'true');
  layer.appendChild(box);
  const inside = (v, max) => Math.max(14, Math.min(max - 14, v));
  // A point on the card's edge, t from 0 to 1 going clockwise from the top left.
  const edge = (t) => {
    let d = t * 2 * (c.width + c.height);
    const x0 = c.left - L.left, y0 = c.top - L.top;
    if (d < c.width) return [x0 + d, y0];
    if ((d -= c.width) < c.height) return [x0 + c.width, y0 + d];
    if ((d -= c.height) < c.width) return [x0 + c.width - d, y0 + c.height];
    return [x0, y0 + c.height - (d - c.width)];
  };
  const dot = (cls, x, y, frames, opts) => {
    const el = document.createElement('i');
    el.className = cls;
    el.style.left = `${x}px`; el.style.top = `${y}px`;
    el.style.setProperty('--c', any(GOLD));
    box.appendChild(el);
    el.animate(frames, { fill: 'both', ...opts });
  };
  const reach = Math.max(34, Math.min(80, Math.min(L.width, L.height) * 0.12));

  const bursts = 8, start = Math.random();
  for (let b = 0; b < bursts; b++) {
    // Jump around the card rather than running along it.
    const [ex, ey] = edge((start + (b * 3) / bursts + Math.random() * 0.06) % 1);
    const x = inside(ex, L.width), y = inside(ey, L.height), delay = b * 210;
    dot('fw-flash', x, y, [{ opacity: 0, transform: 'scale(0.2)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 0, transform: 'scale(1.5)' }], { duration: 380, delay });
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2, r = reach * (0.65 + Math.random() * 0.5);
      const dx = Math.cos(a) * r, dy = Math.sin(a) * r;
      dot('fw-dot', x, y, [
        { opacity: 0, transform: 'translate(0, 0) scale(1)' },
        { opacity: 1, transform: `translate(${dx * 0.3}px, ${dy * 0.3}px) scale(1.2)`, offset: 0.12 },
        { opacity: 1, transform: `translate(${dx * 0.9}px, ${dy * 0.9}px) scale(0.9)`, offset: 0.55 },
        { opacity: 0, transform: `translate(${dx}px, ${dy + reach * 0.3}px) scale(0.2)` },
      ], { duration: 900 + Math.random() * 250, delay, easing: 'cubic-bezier(.15,.7,.4,1)' });
    }
  }
  for (let i = 0; i < 20; i++) {
    const [ex, ey] = edge(Math.random());
    dot('fw-star', inside(ex + (Math.random() - 0.5) * 16, L.width), inside(ey + (Math.random() - 0.5) * 16, L.height), [
      { opacity: 0, transform: 'scale(0) rotate(0deg)' },
      { opacity: 1, transform: 'scale(1) rotate(45deg)', offset: 0.5 },
      { opacity: 0, transform: 'scale(0) rotate(90deg)' },
    ], { duration: 600 + Math.random() * 300, delay: Math.random() * 1900 });
  }
  setTimeout(() => box.remove(), 3000);
}
