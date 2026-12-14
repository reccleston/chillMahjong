# Project log

Newest first. What changed, why, and what was tested.

## 2026-12-14: v0.1.0, first version

**Decisions**
- Rules: Hong Kong style (most common Chinese style, easiest to learn). Official Chinese (MCR, 81 fan, 8-point
  minimum) was considered and set aside as too much for a beginner; it could be added later as an option.
- Look: "night tea house": lacquer red, gold, jade felt, ivory tiles drawn as SVG (no image files, no
  copied art). Corner labels on tiles (numbers, wind letters) for players who can't read the numerals yet.
- Story: "Grandma's tea house" (the Jade Kettle). Nine chapters; Auntie Mei and friends are the final table.
- Plain ES modules + a tiny Node dev server, same approach as the other projectS apps. PWA for the iPhone.
- No dead wall: the hand is a draw when the wall is empty. Minimum fan defaults to 0 so any complete hand wins.
- Payment: points table 1-384 by fan; self-drawn, everyone pays; on a discard, the discarder pays double.

**Bots**
- Normal: lowest shanten, then most useful tiles; calls when a call moves it closer to ready.
- Auntie: Normal plus a half/full-flush plan, keeping value-honor pairs, and defense (threat per opponent from
  open sets and wall size; tile danger from their discards, suit patterns and visible copies).
- Easy: 12% random discards, otherwise shanten only; calls at random.
- Tuning with `tools/sim.mjs` (seeded, seats rotated):
  - 800 hands, Auntie vs 3 Normal: wins 195 vs 185/210/209, dealt in 143 vs 172/147/145,
    points +1060 vs -734/-114/-212. Auntie wins about as often but scores the most and deals in least.
  - 200 hands, easy/normal/auntie/normal: Easy won 17, the others 49-69.
  - An earlier Auntie (heavier defense, stricter calls) did worse than Normal; loosened her calls and made
    defense apply only against opponents who look close.

**Bugs found while testing**
- The dealer was dealt 13 tiles instead of 14. Fixed; the bot test had not caught it because tile totals
  still balanced. The 144-tile check stays in `tools/sim.mjs`.
- Seat winds moved before the results screen showed; dealer rotation now happens after it.
- "You's discard" wording; claim panel tile too big and covering the coach on phones; coach tip too tall on a
  phone held sideways (now 2 lines, tap to expand).

**Tested**
- `node tools/sim.mjs` runs clean (tile conservation, minimum fan).
- Every story puzzle checked by script: waits match the expected tiles, the best discards are the intended
  lonely tiles / edge shape, claim answers move the hand closer to ready.
- In the browser at desktop (1024×768), iPhone portrait (375×812) and iPhone sideways (844×390): menu,
  tiles gallery tooltip, a full hand with coach tips to the results screen, the claim panel, story chapters
  (pick, discard puzzle with feedback), the story game (won following the coach) and chapter completion,
  rules animations. No console errors.
- Not yet tested on a real iPhone.
