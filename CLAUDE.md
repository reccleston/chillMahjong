# chillMahjong: working notes

Hong Kong style Chinese mahjong in the browser (computer and iPhone PWA). Plain ES modules, no build step.
Read `README.md` (what it does) and `PROJECT_LOG.md` (decisions and tests, newest first).

## Run and check

- `node serve.mjs`, then http://localhost:5180 (it also prints a Wi-Fi address for a phone).
- `node tools/sim.mjs [hands] [levels] [minFan]`: headless bot games; must print "no problems". Run it after
  any change to `game.js`, `hand.js`, `scoring.js` or `bots.js`.
- The engine, hand analysis, scoring, bots and coach have no DOM, so they can be tested in Node directly.

## Every release

- Bump `APP_VERSION` in `js/app.js` and `VERSION` in `sw.js` together. Add any new file to `SHELL` in `sw.js`.
- Update `README.md` and add a `PROJECT_LOG.md` entry: what changed, why, and what was tested.
- Commits use the GitHub noreply address set in this repo's git config.

## Conventions

- Tiles are numbers 0-41 (see the top of `js/tiles.js`). Tile art is drawn in SVG; don't copy art from other games.
- Story text lives in `js/storydata.js`; puzzles are checked against the real hand analysis, so verify a new
  puzzle's answer with a quick Node script.
- Keep the app working at 375×812, 844×390 and desktop sizes.
