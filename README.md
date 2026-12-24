# chillMahjong 麻將

A quiet game of Hong Kong style Chinese mahjong, set in a night tea house. It runs in the browser on a computer
or an iPhone (add it to the Home Screen and it works offline). Plain ES modules, no build step, no dependencies.

**Play it:** https://reccleston.github.io/chillMahjong/ (GitHub Pages, published from `main`). On iPhone, open it
in Safari, then Share → Add to Home Screen.

## What's in it

- **Learn with Grandma** (the lessons): nine short chapters at the Jade Kettle tea house. Grandma, Cousin Lily,
  Uncle Bao and Grandpa Wen teach the tiles (144: suits, honors, bonus), the sets (chow, pung, kong, pair),
  the winning shape, what to discard, when to call a tile, and fan scoring. Each lesson has small exercises
  (tap the tiles, pick a discard, call or pass), with an explanation for every answer. Chapter 8 is a real
  hand with Grandma's tip every turn; chapter 9 is a hand against the aunties.
- **The Climb** (story mode): nine tables, each tougher than the last, from three Easy players up to the three
  aunties. You pick a game length once and it stays for the whole climb; the players, seats and minimum fan are
  drawn at random for each try. Finish first, on your own, to move up; otherwise you retry the table with new
  faces. Progress is saved after every hand, so a long game survives closing the app (an unfinished hand is
  dealt again).
- **Play**: you against three bots.
  - Difficulty, from easiest: **Easy** (relaxed, makes mistakes), **Normal** (efficient), **Hard** (efficient, and
    plays safe tiles when someone looks close to winning), **Auntie** (all of Hard, plus keeps valuable
    honor pairs, chases flush hands, and starts playing safe sooner).
  - The deal: every hand opens with all 144 tiles stacked as a mound in the middle, flying out to the players
    the traditional way (from the dealer around the table, 4 at a time three times, then 1 each, then the
    dealer's extra tile). The rest becomes the wall. Follows the bot speed; tap to skip.
  - Action messages: every draw, discard, call, kong and flower shows a short note in the bottom-right corner
    that fades in and out, coloured by seat wind (東 East jade, 南 South red, 西 West silver, 北 North blue; the
    same colours mark the winds on the name cards). Each draw flies a tile from the wall to that player; yours
    turns face up as it lands.
  - Player cards show each opponent's sets and bonus tiles at a readable size; hover or tap a bonus tile for its
    name and whether it matches its owner's seat.
  - Wherever a game ends with a Play again (or Try again) button, your top-scoring rival dares you out loud:
    再来一轮！ (Zài lái yì lún, "one more round!").
  - Play again keeps the traditional deal: the dealer stays after a dealer win or a draw, otherwise the deal
    passes to the player on the right. The results after every hand say who deals
    next and why, and a gold 莊 marks the dealer's picture at the table.
  - The wall: the tiles left to draw ring the centre as stacks of two, clockwise from the top left, shrinking as
    tiles are drawn; each draw flies out of its end.
  - Leaving and coming back: a game in progress is paused, not ended, when you go to another page (Rules and Words
    from the ☰ menu, the home screen, the story). The Back arrow from the menu's Rules/Words returns to the table,
    Play resumes it, and the home screen shows a "Resume your game" card. Only "Leave table" or finishing ends it.
  - Discarding: tap a tile to lift it, tap it again to put it back, press **Discard** to throw it (or arrow keys
    and Enter on a keyboard). Every story puzzle works the same way: tap a chosen tile again to deselect it.
  - Bot speed: slow, normal, fast (can be changed mid-game from the ☰ menu).
  - Length (explained on the Play page): **One hand** is a single deal; **East round** gives everyone a turn as
    dealer (4+ hands, usually 5 to 8); **Full game** is four rounds (16+ hands, usually 20 to 30).
  - The board fills the space: discards and the wall are sized to the largest that fits the screen, and shrink only
    when a long hand or an open tip needs the room.
  - A win lights up the winner's card with a pulsing gold border, golden fireworks and sparkles. This always
    plays in full, even with the device's Reduce Motion on; so do the fades between pages and the sliding red box. Everything else that moves respects that setting.
  - Throwing the winning tile stops the game for a moment: your tile is shown large with 出銃, and the results
    open with a red "You handed … the win" box.
  - Minimum fan: 0 (any hand), 1, 2 or 3. Fan for flowers, or for having none, pay but don't count toward it.
  - Pages, games and cards fade into each other, also with Reduce Motion on (`js/fade.js`).
  - Pinching or double-tapping doesn't zoom the game on a phone.
  - Only the game's own buttons change page: the browser's back and forward do nothing, and holding a button shows no link menu.
  - The background stays still while a page's contents scroll, with no scroll bar. The red box on option bars slides between
    choices, also with Reduce Motion on.
  - Every hand ends with a fan counter, even with no minimum, and every game with a fan tally per player.
    Each player's row shows the seat wind they played from (on the final card, in the last hand).
  - **Hint** at any time: the coach suggests a discard or a call and says why (lonely tiles, edge shapes,
    spare tiles, how many tiles would help, which tiles you're waiting on, danger from other players).
    Hints are the same at every difficulty. On a table with a minimum fan they also plan for it: they show the path
    to the minimum and advise against calls that would leave the hand too cheap to win.
  - Coach tips every turn can be switched on. The × on a tip, or **Hide hint**, puts tips away for the rest of
    the game; **Hint** brings them back.
- **Play with friends** (online, 2 to 4 people): one person hosts a room and shares its 5-character code or invite link;
  up to three friends join, and bots fill any empty chairs.
  - The host picks the game length, minimum fan and bot level. Everyone picks a name, and a character whose portrait
    and voice the others see and hear.
  - The game runs on the host's device, so the host has to keep it open. Guests are only sent their own tiles, plus a
    count of everyone else's. The host's own browser does hold every hand, so play with people you trust.
  - 60 seconds for a turn, 25 to claim a discard. Out of time, a winning hand is declared, otherwise the game throws the
    drawn tile or passes. Online games can't be paused.
  - Lose the connection, or switch between Wi-Fi and mobile data, and the game finds a new route by itself, usually in
    under 10 seconds. After 20 seconds without a connection a bot plays the seat until its owner is back.
  - Anyone who dropped out or left can take their seat back during the game: with **Rejoin room** on the Play with
    friends page, or with the code or link, even from another browser. Seats are matched by name; if the name is new,
    they get the seat that's been empty the longest. The ☰ menu shows the code, a share button and who's disconnected.
  - If the host leaves or closes the page, the game ends for everyone.
  - How it connects: browsers talk directly to the host over WebRTC when the networks allow it, and otherwise through two
    free public MQTT relays (EMQX and HiveMQ). To find each other they swap a few messages through those and
    [ntfy.sh](https://ntfy.sh), and use Google's and Cloudflare's public STUN servers. Everything sent through a relay is
    encrypted with a key made from the room code. People in a room could work out each other's internet address.
  - It needs an https page (or localhost). For testing, `?signal=local` finds rooms between tabs of one browser, and
    `&direct=off` skips the direct route.
- **Rules**: each key rule with a looping animation (the tiles, setup, a turn, chow, pung, kong, the winning
  hand, claim priority, flowers, payment, winds and the dealer, special hands, draw game) and the fan table.
- **Tiles & Sets**: every tile by type; hover (computer) or tap (phone) for its name, Chinese name, pinyin,
  how many are in a set and how it's used. A Sets tab shows each set, some "not a set" examples and a whole
  winning hand.
- **Opponents**: every new game, three of the 13 characters sit down at random (Lily, Tao, Kai, Bao, Wen, Ho,
  Chan, Yip, Ng, the three aunties and Xiōngdì). The difficulty decides how well they all play. The Play page
  shows who sits where, with a Different players button; Play again keeps the same table.
- **Xiōngdì 兄弟 ("bro")**: turns up in about one game in four and plays his own way at any difficulty, about as
  well as Normal, shouting about it in the table log. Each hand he sizes up his tiles: with a few pairs he goes
  all in on pungs (keeps pairs, calls every pung he can, rarely chows); otherwise he plays a normal hand and
  still grabs a free pung.
- **Portraits**: every character has a tiny 16-bit style portrait, drawn as 16×16 pixel SVG in `js/sprites.js`
  from layered pixel maps (face, hair style, extras like glasses, a jade hairpin or Bro's headband).
- **Words & Sayings**: 39 classic terms in six groups (calls you say aloud, hands and shapes, at the table,
  scoring and famous wins, tile nicknames, sayings). Each has the Chinese, Mandarin pinyin, Cantonese, the
  literal meaning, when you'd use it, an animated example, and 🔊 buttons that use the device's Cantonese or
  Mandarin voice. Hover or tap 普 (Mandarin) and 粵 (Cantonese) to see which is which. Search and filter by
  group; `#words?w=<id>` opens one word.
- **The words in the game**: vocabulary words are underlined on the Rules, Tiles & Sets, story and coach
  text. Hover or tap for the meaning; click or tap again to open its card and animation in a pop-up over the
  page, and ‹ Back closes it right where you were (same story page, same game). Calls show as
  碰 Pung!, 吃 Chow!, 槓 Kong!, 胡 Hu! and 自摸 Zimo!; the ready status says 聽牌; the fan list on the
  results screen and in the Rules shows each item's Chinese name. Calls are spoken aloud
  (Settings turns this off). Mandarin, the default, has a performed voice for each character, some happy and hopeful,
  some cocky and competitive, plus a girl's or boy's voice for you. Cantonese uses the device's own voice. Settings
  has a toggle for each; switching one on switches the other off (Cantonese says 上 and 食糊, Mandarin 吃 and 胡了).
- **Voice credit**: the Mandarin calls are AI-performed, not recordings of people, made with Qwen3-TTS (Apache 2.0).
  See `tools/voices/README.md`.
- **Sound**: tile clicks and chimes come only from a game on screen. The learning animations are silent, and a
  game left open in another tab stays quiet. On an iPhone (iOS 16.4 or
  later) music from Spotify and other apps comes first. The iPhone plays one or the other: the music stops when the game's
  sound starts, and if you press play on it again the game goes quiet, shows 🔇 on ☰ and leaves it alone. The ☰ menu brings
  the game's sound back. Silent mode mutes the game, and Cantonese calls stay silent. "Ignore silent mode" in Settings
  always plays the game and stops the music.
- **Settings**: corner labels on tiles (helpful while learning Chinese numerals), sound, defaults.

## Rules used

Hong Kong style, simplified for learning:

- 144 tiles, 4 players, 13 tiles each; the dealer (East) starts with 14. Flowers are set aside and replaced.
- Claims: win beats pung/kong beats chow; chow only from the player on your left. Robbing a kong is allowed.
- Win: four sets and a pair, or seven pairs, or thirteen orphans.
- Fan: self-drawn, concealed hand, no flowers, own flower/season, full bouquet, all chows, dragon pungs,
  seat and round wind pungs, last tile, kong replacement, robbing a kong, all pungs, half flush, seven pairs,
  small/big three dragons, full flush, all honors, small/big four winds, thirteen orphans. Limit 13.
- Points: 1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384 for 0-13 fan. Self-drawn: each player pays.
  On a discard: the discarder pays double.
- The dealer keeps the deal after a win or a draw game; otherwise it passes to the right.

## Run it

```
node serve.mjs
```

Then open http://localhost:5180. The server also prints an address for a phone on the same Wi-Fi.

## Check it

```
node tools/sim.mjs [hands] [levels] [minFan]
```

Plays bot-only hands headlessly (default 300 hands, `easy,normal,auntie,normal`; `SEED=n` varies the deals), checks that all 144 tiles
are accounted for after every move and that no win is below the minimum fan, and prints wins, deal-ins and
points per level.

## Files

| File | What it does |
| --- | --- |
| `js/tiles.js` | Tile codes, names, info and the drawn SVG faces |
| `js/hand.js` | Shanten (steps from ready), winning shapes, waits, useful tiles, discard ratings |
| `js/scoring.js` | Fan scoring and the fan table |
| `js/game.js` | The engine: wall, deal, turns, claims, kongs, flowers, payment, rounds |
| `js/bots.js` | Easy, Normal, Hard, Auntie and Xiōngdì bots |
| `js/climb.js`, `js/climbpage.js` | The Climb: its nine tables, random setups and saved progress, and its page |
| `js/cast.js`, `js/sprites.js` | The characters, table seating, and their pixel portraits |
| `js/coach.js` | Suggestions with explanations (game hints and story puzzles) |
| `js/fanplan.js` | What a hand could realistically score, for hints on minimum-fan tables |
| `js/play.js` | The table screen |
| `js/net.js` | Online: room codes, finding each other, the direct and relay routes |
| `js/broker.js` | Online: a tiny MQTT client for the public relays |
| `js/room.js` | Online: who's in the room, the host's game shared with guests, time limits, dropouts |
| `js/onlinepage.js` | The Play with friends page and the room |
| `js/boardfit.js` | Works out the largest discard tiles and wall that fit |
| `js/fireworks.js` | The winner's golden fireworks and sparkles |
| `js/calls.js`, `js/callclips.js`, `audio/calls/` | Spoken calls: who says what, where each call sits in a sound file, and the files |
| `js/story.js`, `js/storydata.js` | The lessons: runner and chapters (a puzzle with `autoNext: true` moves on by itself once solved) |
| `js/rulespage.js`, `js/stage.js` | Rules page and the little animation engine |
| `js/gallery.js` | Tiles & Sets |
| `js/vocab.js`, `js/vocabpage.js` | Vocabulary data and animations, underlined definitions, speech; Words & Sayings page |
| `js/app.js`, `js/ui.js`, `js/fade.js`, `js/nav.js`, `js/store.js`, `js/sound.js`, `js/cast.js` | Shell, helpers, saved settings, sounds, characters |
| `sw.js`, `manifest.webmanifest` | Offline support and Home Screen install |
| `tools/sim.mjs` | Headless bot-vs-bot test |
| `tools/coachsim.mjs` | How well the hints play: one seat follows every hint against three bots |
| `tools/voices/` | How the Mandarin calls were made (not needed to play) |

Settings and story progress are saved in the browser on this device only.
