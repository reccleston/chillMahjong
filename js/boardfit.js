// Works out the largest discard tiles (and wall) that fit the middle of the table on this screen.

const GAP = 2, PAD = 6;
const TALL = 1.33 + 0.09; // tile height plus its lower edge, as a share of its width

/**
 * w, h: the free space in pixels. n: discards each pond must hold. max: largest tile width allowed.
 * Returns { pw, cw, side, long }: tile width, centre size, columns in the side ponds and in the top and bottom ones.
 */
export function fitBoard(w, h, n, max) {
  const short = h < 220; // a phone held sideways: one long row each, above and below the wall
  const SPACE = short ? 6 : 12;
  const ratio = w < 500 || short ? 3.3 : 4.6; // the centre, with its wall, grows along with the tiles
  for (let pw = max; pw >= 10; pw -= 0.5) {
    const cw = Math.max(78, Math.round(pw * ratio));
    const tw = pw + GAP, th = pw * TALL + GAP;
    const long = Math.min(short ? 24 : 12, Math.floor((w - PAD) / tw));
    const side = Math.min(short ? 10 : 6, Math.floor((w - cw - SPACE - PAD * 2) / 2 / tw));
    if (long < 1 || side < 1) continue;
    const rows = (cols) => Math.ceil(n / cols) * th + PAD;
    if (rows(long) * 2 + Math.max(cw, rows(side)) + SPACE > h) continue;
    // Same size with fewer columns keeps the top and bottom discards closer to the middle.
    let l = long;
    while (l > 6 && rows(l - 1) * 2 + Math.max(cw, rows(side)) + SPACE <= h) l--;
    return { pw, cw, side, long: l };
  }
  return { pw: 10, cw: 78, side: 5, long: 10 };
}
