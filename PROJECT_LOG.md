# Project log

Newest first. What changed, why, and what was tested.

## 2026-12-24: v0.19.1, your tray wraps your tiles

**What changed**
- The panel under your tiles is now as wide as a full hand, with even space at both ends. On a phone held upright the end tiles used
  to stick out past it; on its side the tiles ran far past it; on a computer it stretched across the whole screen.
- On a phone held sideways the side players' tiles are a little smaller, so two sets fit in a row.

**Why**
- Asked for by the owner.

**Decisions and findings**
- The width comes from the tiles (`--tray` in `css/style.css`), not the page layout. It keeps the width of 14 tiles when sets move up
  to the row above, so it doesn't jump about during a hand. Upright, the gaps between tiles went from 2px to 1px to keep tile size.
- The wider tray took room from Grandma's tip on a sideways phone, so the tip starts higher and shows four lines; tap it for the rest.

**Tested**
- Measured with 14 tiles at 320x568, 375x812, 402x874, 768x1024, 1024x768, 1280x800, 667x375 and 844x390: even ends, no overlaps.
  With sets called and the tip open, upright, sideways and on a computer; with four sets and flowers beside the tray, sideways.
- iPhone 18 Pro simulator, iOS 27.3, Safari, upright and sideways. Not tested: a real phone.

## 2026-12-24: v0.19.0, only the game's buttons change page

**What changed**
- The browser's back and forward (edge swipe, back button, keys) no longer move the game. Only its own buttons do.
- Holding a button no longer shows the phone's link menu. No right-click menu, no dragging, no selecting text, except in text boxes
  and on the room code.
- Added to an iPhone's Home Screen, the game fills the whole screen. There was a blank strip along the bottom.
- Typing a name or room code scrolls the box above the keyboard.
- Turning the phone in the middle of a hand keeps the board centred.

**Why**
- The owner wants it to feel like a game, not a website. The last three were found while testing that in the installed app.

**Decisions and findings**
- New `js/nav.js`. Pages replace the current history step instead of adding one, and say so with a `pagechange` event (not
  `hashchange`). The address still holds the page, so a reload stays put. Page buttons carry `data-go` and have no `href`.
- In a browser tab, five spare history steps sit behind the game so back can't leave it; one wasn't enough for fast presses. The
  installed iPhone app has none, so the swipe doesn't start at all. The way out of a tab is to close it or use the address bar.
- iPhone Safari still slid the old page into view during the swipe, so touches within 24px of the sides are claimed as they land, and
  a tap there is sent on by hand.
- In the installed app iOS leaves the status bar's height off every measure but `vh`. Use `var(--full)`, not `100dvh`.
- The board is measured with a ResizeObserver: a window resize arrives while a turning phone is still halfway.

**Tested**
- iPhone 18 Pro simulator, iOS 27.3, in Safari and added to the Home Screen: edge swipe (frames taken during it), holding menu
  buttons, Safari's own back button, taps at the very edge, the room code box, turning the phone mid-hand, Rules from the menu.
- Desktop browser: back on every page, pressed fast, and at random through a solo hand and an online hand with rematch and leaving.
  Bot games "no problems".
- Not tested: a real iPhone, or an Android phone.

## 2026-12-22: v0.18.1, no zooming on phones

**What changed**
- Pinching and double-tapping no longer zoom any part of the game. Scrolling and tapping work as before.

**Why**
- The owner had zoomed in by accident while playing.

**Decisions and findings**
- iPhone Safari ignores `user-scalable=no`, so `app.js` also stops the pinch gesture as it starts. `touch-action` covers double taps
  and Android. Text boxes must keep a font size of 16px or more, or iPhones zoom in when one is tapped.
- The catch: people who rely on pinch zoom to read can't use it here. The phone's own Zoom accessibility setting still works.

**Tested**
- iPhone 18 Pro simulator, iOS 27.3, Safari: the same pinch zoomed v0.18.0 a long way and did nothing on this version, on Play and at
  the table. Scrolling, options, typing a name and the room code box work, and the page settles back when the keyboard closes. That
  also covers the fixed-screen scrolling from v0.18.0. Double tap was tried, but the two taps may have been too slow to count as one.
- Not tested: the game added to the Home Screen, or an Android phone.

## 2026-12-22: v0.18.0, still background, and a red box that slides

**What changed**
- The page itself no longer scrolls: each view scrolls inside a fixed screen, so the background stays still. No scroll bars show.
- On the home page the title, tiles and lanterns stay put and only the boxes move, fading out under the tiles. On screens under 700px
  tall (a phone on its side) there's no room for that, so the title scrolls with them.
- The red box on every option bar slides to the new choice: 0.26 s to the next one, 0.04 s more for each further step. It also does so
  with Reduce Motion on.

**Why**
- The owner's iPhone recording showed a scroll bar, a background that moved with the page and a dark strip when it bounced.

**Decisions and findings**
- iPhones ignore `background-attachment: fixed` on a scrolling page, so the page had to stop scrolling.
- The box is the chosen button's `::before`. A tap during a slide carries on from where the box is. The online room redraws itself when
  a rule changes, so `wireSegs` remembers the slide and the new copy picks it up.

**Tested**
- In the browser with the Reduce Motion styles forced on: every page at 375x812 scrolls to its end with nothing cut off; Rules links and
  word links land in the right place; the slide on Play, in an online room and in the pause menu; home at 844x390 and 1280x800, with the
  keyboard. Bot games: no problems. Not tested on a real iPhone.

## 2026-12-22: v0.17.0, pages and games fade into each other

**What changed**
- Changing page fades the old one out (0.15 s) and the new one in (0.26 s). Starting a game, Play again and leaving a table do the same.
- Cards (results, table menu, word cards) fade away when closed; they already faded in. Story pages, and the steps of the online and
  Climb pages, fade in.
- All of it also plays with Reduce Motion on.

**Why**
- The owner wanted screens to change more smoothly, and asked for the fades even with Reduce Motion.

**Decisions and findings**
- The fades are in `js/fade.js`, run from JavaScript, because the stylesheet cuts every animation short under Reduce Motion. Only the
  opacity changes; nothing slides or zooms.
- A page can't be tapped while it fades out. A second page change during a fade just changes where it ends up.
- A closed card is out of the game's way at once and only its picture fades, so the game never waits for it.
- Links to the menu ("#") made the browser jump the old page to its top first, so the app now handles those itself.

**Tested**
- In the browser at 375x812 with the Reduce Motion styles forced on: menu, settings and back, three page changes in a row, starting,
  pausing and leaving a game, double-tapping Play again, a story page and a word card.
- Online in two tabs: a hand, the results, a rematch and leaving. No errors. Not tested on a real phone.

## 2026-12-16: v0.16.0, flowers don't count toward the minimum fan

**What changed**
- No flowers, own flower or season, and a full bouquet still pay, but a win needs the table's minimum without them.
- The minimum can be 0, 1, 2 or 3 (was 0, 1 or 3), in Settings, Play and online rooms. 0 is as before.
- The results say how much of the hand counts toward the minimum. Hints, bots, rules and the fan table follow the new rule.
- The Climb's last three tables draw 1 or 2 fan (was 1 or 3). A table already drawn keeps its minimum.
- Easy bots skip their blunders at 1 and 2 fan too, not only at 3.
- A hint no longer says the tile it suggests "would be as fast".

**Why**
- The owner asked whether 1 fan for having no flowers defeats a 1-fan minimum. Measured with Normal bots before the change: 19% of
  wins at 1 fan, and 54% at 3 fan, only qualified because of flowers.

**Decisions and findings**
- Many Hong Kong tables do count flowers toward the minimum, so this is a house rule.
- Draws with Normal bots now: 1 fan 1%, 2 fan 13%, 3 fan 45%. 2 fan plays about like 3 used to. 3 stays as the strict choice.

**Tested**
- Seven scoring cases for flowers. Bot games at 1, 2 and 3 fan: no win below the minimum, and Easy still wins less than Normal.
- Hints at 2 fan win more than hints that ignore the minimum (45 to 31 of 150 hands).
- In the browser at 375x812: the choices on Play and in a room, and an online hand at 2 fan with matching results on both screens.

## 2026-12-16: v0.15.0, you can see who deals, and Easy tables don't stall at 3 fan

**What changed**
- A gold 莊 badge on the dealer's picture, at every size. The deal opens with "Hand 2 · Mr. Ho deals".
- After every hand, not only the last, the results say who deals next and why. Same against bots and online.
- Easy bots at a 3-fan minimum: no calls that leave the hand too cheap to win, no random blunders, and the best discard about
  half the time. At 0 and 1 fan they play as before.
- The safety stop for very long matches is 100 hands for a Full game (was 40). East round keeps 40.
- The hand counts in the length descriptions match what was measured.

**Why**
- The owner reported that the dealer never seemed to change in an East round. It did change, but on a phone the label was cut
  off ("莊 東 E…"), the 東 in the middle is the round and stays put, and nothing between hands mentioned the deal.
- Checking every mode found a real problem: with Easy bots and 3 fan, 73% of hands were draws, so the deal stayed 80% of the
  time and every Full game measured was cut off at 40 hands.

**Tested**
- Bot matches at several levels, 0 to 3 fan, East and Full: the dealer was right after every hand. Easy at 3 fan now draws 29%,
  and no Full game was cut off. Easy still wins less than Normal.
- One hand, East and Full from each starting dealer, saved and resumed after every hand: rounds and dealers in order.
- In the browser: an East round against bots, and one online with two tabs plus a rematch. Dealer, winds and scores matched on
  both screens. 375x812 and 844x390.
- Not tested: a Full game played through online (same engine and messages as the East round), or on real phones.

## 2026-12-16: v0.14.8, the sound testing tools are gone

**What changed**
- Removed `soundtest.html`, the sound log and the status line from Settings, and the redirect in `index.html`. They're in git
  history (v0.14.6) if the question comes back.

**Why**
- The owner settled on playing either the game's sound or music on the iPhone, as in v0.14.7.

**Tested**
- Settings and a game in the browser, with a stand-in for the iPhone's audio controls.

## 2026-12-16: v0.14.7, the game stops taking the sound back from your music

**What changed**
- "Mix with my music" is now "Music first". The game starts its sound once. If another app takes the sound after that, the
  game stays quiet: no resuming, no replacing its audio. 🔇 on ☰ shows it, and the menu has a button to take the sound back.
- If the phone hands the sound back by itself, the game carries on.
- Removed v0.14.6's constant quiet tone. It didn't help.

**Why**
- The owner's screen recording, lined up with the v0.14.6 sound log. The music stopped three times, each as the game started
  or restarted its audio: at the first taps, when it resumed after Spotify interrupted it, and when a tap found its clock
  standing still and replaced it. While the music played, the game's clock was stopped though it said "running".

**Decisions and findings**
- On this phone (iOS 27.3, Home Screen app, Bluetooth speaker) the two never played together in the recording, though
  "ambient" should allow it. The sound test's "stopped once, then stayed on" probably meant the chime had gone silent.
- The game still starts its sound without knowing if music is on (a page can't tell), so the music still stops once.
- Not tried: a Safari tab, and the phone's own speaker.

**Tested**
- At 375x812 with stand-ins for an interruption and for a stopped clock that says "running": no resumes and no new audio while
  quiet, 🔇 shown, sound back by itself and from the menu button. No errors.
- Not tested yet: the iPhone.

## 2026-12-16: v0.14.6, the game's audio is never silent while mixing with music

**What changed**
- With "Mix with my music" on, a tone far too quiet to hear plays all the time (40 Hz at 0.0005).
- Settings on iPhones can show a log of the last 60 sound events (taps, sounds, audio stopped, resumed or replaced), to copy
  and send. It's kept in memory only.

**Why**
- On v0.14.5 the owner's iPhone: switching between Spotify and the game is fine now, but pressing the screen still stops the
  music. The status line said "ambient" and "running".

**Decisions and findings**
- In WebKit's source, going from silence to sound (exact zeros to anything else) is reported as starting to play, which can
  lead to claiming the audio session again. Sound-test method C never went silent and stopped the music only once. B did go
  silent and also stopped it only once, so this is likely, not certain. Hence the log.
- The tone keeps the phone's audio running, which may use a little more battery.

**Tested**
- With a stand-in for the iPhone's audio controls: 20 seconds of play, one audio context, 325 level checks and none silent,
  log shown at 375x812.
- Not tested yet: the iPhone.

## 2026-12-16: v0.14.5, one audio connection for the whole game while mixing with music

**What changed**
- With "Mix with my music" on, the game keeps one audio context instead of starting a new one after time in another app. It
  still replaces one that's stuck. "Ignore silent mode" and other devices work as before.
- Settings says to press play again if the music stops when the game's sound first starts.

**Why**
- The sound test on the owner's iPhone (iOS 27.3, Home Screen app, Bluetooth speaker), second run. The owner said the first
  run was done incorrectly, so it isn't used.
  - Web Audio on the default type: the music kept stopping.
  - "ambient" Web Audio, with or without a steady tone, and "transient": stopped once, then stayed on after a restart.
  - "ambient" with an audio element: kept stopping.
- The game already used "ambient" Web Audio but kept stopping the music. The likely difference: going to Spotify to press
  play made the game start a new context on the next tap.

**Decisions and findings**
- Keep "ambient". Nothing tested avoids the first stop.
- An earlier commit under this version number left the type alone, based on the first run. It was never pushed.
- Risk: new contexts were added because an iPhone can come back "running" but silent. A stopped audio clock is still caught.
- `soundtest.html` stays until the fix is confirmed in a real game.

**Tested**
- With a stand-in for the iPhone's audio controls, leaving and returning twice mid-game: one context, "ambient" set once,
  sounds before and after, speaking voice never used. "Ignore silent mode" still starts afresh.
- Not tested yet: the game itself on the iPhone.

## 2026-12-16: v0.14.4, an on-phone test for the music problem (not solved yet)

**What changed**
- `soundtest.html`, started from Settings on iPhones: tries five ways of playing sound against the player's own music, each
  on a fresh page, and ends with a summary to send back. The next launch goes straight to it, before the game touches sound.
- Undid v0.14.3's audio request at launch. It's made at the first tap again.

**Why**
- On iOS 27.3 with v0.14.3 in "ambient" mode and Mandarin on, Spotify still stops: when the app opens, and at each tile sound
  or call. That rules out both causes v0.14.3 aimed at (speech, an old copy).

**Decisions and findings**
- WebKit's published source says this setup should mix, so the phone isn't doing what the source suggests. No iPhone or
  simulator here, so the owner's phone has to say which method works, rather than another guess.
- Another developer saw music stop only in the Home Screen app, not a Safari tab. Theirs was a camera input; we have none.

**Tested**
- In the browser at 375x812: setup in Settings, the redirect at launch, all five sounds, the summary, back to the game.

## 2026-12-16: v0.14.3, nothing left that should stop your music, and updates that arrive

**What changed**
- On iPhones set to mix with music, the game no longer uses the device's speaking voice at the table (Cantonese calls, the
  silent warm-up on the first tap, and the fallback when a clip won't load). Buttons that play a voice still work.
- The audio mode is set when the app opens, not at the first tap.
- Updates: the app looks for a new version whenever it comes back to the front, and reloads into it on the home screen
  when no game is on. New files skip the browser's cache, which could have saved old ones under a new version.
- Settings ends with a line showing the version, audio mode and sound state.

**Why**
- On iOS 27.3 with v0.14.2 pushed, entering a Play game still stopped the owner's Spotify.

**Decisions and findings**
- WebKit's source: with the mode set to "ambient", Web Audio alone uses the category that mixes. Speech doesn't follow it
  and stops other audio. So the cause was probably speech (Cantonese on) or an old copy of the app. Not confirmed which.

**Tested**
- With a stand-in for the iPhone's audio controls and Cantonese on: the speaking voice was never used during a game, and once
  when a "hear" button was tapped.
- A pretend new version: downloaded on returning to the app, held back while on another page, loaded on the home screen.
- Not tested: a real iPhone.

## 2026-12-16: v0.14.2, seat winds on the results cards

**What changed**
- Every player's row on the hand results and the final card shows their seat wind (東 East and so on), in the same colours
  as the name cards. The final card shows the last hand's winds and, after more than one hand, says so.

**Why**
- The owner wants to see where everyone sat when looking at the points exchanged.

**Tested**
- An online East round of 12 hands: from the eighth hand on, checked automatically that both players' cards matched the
  winds on the table. A solo hand too. 375x812 and 844x390. No console errors.

## 2026-12-16: v0.14.1, game sounds mix with your music

**What changed**
- iPhone: the page now asks for an "ambient" audio session, which mixes with other apps, instead of "playback" (since
  v0.12.0), which pauses them. Settings has "Mix with my music" (default) or "Ignore silent mode".
- Interrupted audio is resumed by itself over the next seconds, not only on a tap. If it's still stopped at the next tap,
  it's replaced. Voice clips are decoded separately, so replacing the audio can't leave a clip stuck.
- The table menu on an iPhone says why there might be no sound.

**Why**
- The game paused the owner's Spotify, and the host phone's sound came and went. The likely link: the game and the
  music app kept interrupting each other. Not confirmed.

**Decisions and findings**
- iPhones can't both mix with music and ignore the silent switch from a web page, so it's a setting.
- WebKit has open bugs where audio stays "interrupted", or silent, after a page comes back from the background.

**Tested**
- In the browser with a stand-in for the iPhone's audio session: the right type for each setting. Audio stopped mid-game
  came back without a tap, and audio that refused to resume was replaced on a later tap and played.
- Not tested: a real iPhone, or Spotify.

## 2026-12-15: v0.14.0, online games survive dropouts and network changes

**What changed**
- A second route through two public MQTT relays (`js/broker.js`), encrypted, for when a direct link can't be made. A guest
  whose line goes quiet for about 6 seconds starts opening a new one; the host checks its own lines too.
- Anyone who dropped out or left can take their seat back mid-game by code, link or a new Rejoin button. A bot steps in
  after 20 seconds without a connection (was 10).
- The table menu shows the room code, a share button and who's disconnected, plus a Sound and calls switch.
- Fixed: v0.13.0 made action notes and win effects vanish with Reduce Motion on, in every mode. The rule for the time bar
  had become stronger than the exceptions below it.
- Sound: after time in another app the next tap starts a fresh audio context. Bot speed and note timing online now follow
  the host's bot speed setting, as in Play. Fan tallies survive a rejoin.

**Why**
- In the owner's first real game a friend was dropped and couldn't return, notes were missing, and only one phone had sound.

**Decisions and findings**
- The host used to refuse anyone without the same page's id, so a closed app or a reopened link was locked out.
- The public relays drop messages sent in bursts (one lost half of a 60-message burst), so messages are bundled,
  acknowledged and resent.
- The silent phone is most likely iOS leaving audio dead after a trip to Messages to share the code. Not confirmed.
- Not solved: if the host's page is closed, the game is gone.

**Tested**
- Real relays, two tabs: direct link silently cut mid-hand, back in about 7 seconds, then steady by relay for over a minute
  with matching scores. Host's relay lines silently killed: recovered.
- A friend gone 40 seconds (a bot played), back by code from a cleared browser with the same seat and score. Leave, then
  Rejoin. A stranger refused; a second person with a connected player's name kept out.
- With the Reduce Motion rules forced on: notes and the winner's glow show for their full time; fireworks on both screens.
- Audio rebuilt after a simulated trip away. Menu at 375x812, 844x390 and desktop. Solo play. `tools/sim.mjs`: no problems.
- Not tested: real phones, or a real Wi-Fi to mobile data switch.

## 2026-12-15: v0.13.0, play online with friends

**What changed**
- Play with friends: host a room, share a 5-character code or link, and up to three friends take seats. Bots fill the
  rest. New files `js/net.js`, `js/room.js`, `js/onlinepage.js`; `js/play.js` now runs solo, host and guest tables.

**Why**
- The owner wanted online multiplayer as simple as a friend's set game: one code, no accounts, no server of our own.

**Decisions and findings**
- Same idea as that game (a public relay for the introduction, then a direct WebRTC link), written from scratch because
  its code has no licence. It links two players; here every guest links to the host, who runs the real engine.
- Guests never receive other players' tiles. Introductions are encrypted with a key made from the room code.
- Time limits and bot stand-ins, so one person can't freeze the table.
- No voice chat yet. No TURN relay (it needs a paid or run server), so some strict networks can't connect.

**Tested**
- Tabs of one browser on one computer: a whole East round with three players and a bot. Both guests' results matched the
  host's, and neither was sent another player's tiles.
- Reload mid-hand (back at the table), a guest leaving and three dropping at once (bots took over), running out of time on
  a turn, Play again with a new friend, the host leaving, a fifth person (refused), joining mid-game (refused), junk
  messages and HTML in names.
- One room through the real ntfy.sh relay: joined in about half a second.
- 375x812 (pages), 844x390 and the desktop pane. Solo play still works. `tools/sim.mjs`: no problems.
- Found and fixed: a blank page after the host closed the room.
- Not tested: real phones, two different networks, or a wrong code's error message after the search runs out.

## 2026-12-15: v0.12.0, hints plan for the minimum fan, and iPhone sound

**What changed**
- Hints (`js/fanplan.js`): on tables with a minimum fan, each discard and call is checked against what the hand could
  realistically score (exact once it's ready). Hints avoid calls and discards that leave it too cheap, and say how it
  gets to the minimum. Nothing changes at 0 fan.
- iPhone sound: the page now asks for a "playback" audio session, since iPhones otherwise mute web sound with the silent
  switch on. Audio starts inside a tap, restarts after a call or a locked screen, and sounds that can't play on time are
  skipped instead of bursting out together later. With both sound settings off, the session is given back.

**Why**
- Hints could steer a player into a hand that can't win at a 3-fan table. The owner heard nothing on the live site on
  an iPhone.

**Decisions and findings**
- The silent switch is the likely cause, not a confirmed one: no iPhone or simulator was available here.
- The playback session pauses other apps' music. Accepted, since the owner wants to hear the game.

**Tested**
- `tools/coachsim.mjs`, one seat following every hint for 400 hands at 3 fan, before and after: against Normal 82 to 115
  wins, and 64 to 118 on other deals; Auntie 53 to 99; Easy 114 to 172. At 0 fan the results are identical.
- `tools/sim.mjs` at 3 fan: no problems.
- In the browser: audio starts on a tap, recovers when suspended, doesn't burst, and gives the session back when off (with
  a stand-in for the iPhone's audio session). A real game played a clip for every call. No console errors.

## 2026-12-15: v0.11.1, wins play in full with Reduce Motion on

**What changed**
- The winner's fireworks, sparkles, pulsing gold border, 胡 banner and fan count-up now ignore Reduce Motion. The deal,
  tile draws, dealing-in moment and everything else still respect it.
- Fixed: with Reduce Motion on, call banners and action notes finished in 0.01 ms, so they were never seen. Calls and
  notes now fade in and out without moving.
- Fixed: the winner's glow shared a name with the Win button's glow and had changed it. The button has its own back.

**Why**
- The owner wants a win to feel really good on any phone.

**Tested**
- A win at 375×812 with the page's reduced-motion rules forced on: border, fireworks, banner, note and fan count-up all
  run; no console errors. Not tested with the real setting on an iPhone.

## 2026-12-15: v0.11.0, 再来一轮！

**What changed**
- Wherever there's a Play again or Try again button (end of a game, a Climb table you didn't win, the two lesson
  games), the opponent with the highest score says 再来一轮！ and their portrait, the words and the meaning show above the
  button. It follows the spoken-calls setting. In Cantonese the device voice says 再來一輪.
- All 13 opponents have two takes, added to the end of their sound files. The voice is copied from their own calls.

**Why**
- The owner asked for it, in a voice as competitive as the calls. The top rival says it, so it's a dare if you won and
  a taunt if you lost.

**Tested**
- macOS speech recognition heard 再来一轮 in all 26 clips. All 160 clips checked for level and clean cuts.
- In the game: win and lose, Climb lose (plays) and win (doesn't), both lesson games; the right person's clip each
  time. 375×812, 844×390 and pane size; no console errors.
- Not tested: judged by ear, or on a real iPhone.

## 2026-12-15: v0.10.0, performed voices, a bigger board, and fireworks for the winner

**What changed**
- Voices: Mandarin calls are now clips performed by an AI voice model (Qwen3-TTS VoiceDesign, Apache 2.0), one voice
  per character plus a girl and a boy for the player, 134 clips in all. Each person's calls come from a single take so
  the voice stays the same; two takes of a call alternate where both came out well. Cantonese still uses the device voice.
- Mandarin is now the default, and existing players are moved to it once. Your own voice is Girl or Boy.
- Board: `js/boardfit.js` picks the largest discard tiles and wall that fit, stepping down at 10, 14, 18, 22 and 28
  discards. The top and bottom discards use the full width.
- Sideways phones: the top player's card is one line, and the tip sits under the left player's card.
- Winner: gold border, fireworks and sparkles (`js/fireworks.js`), about 2.5 seconds before the results. On a
  deal-in they come before the 出銃 moment. After a win, nobody else glows and "is thinking" goes away.
- The 莊 mark comes first on a name card, so narrow cards never hide it.

**Why**
- The owner found the device voices robotic, the tiles hard to read, and wanted wins to feel like wins.

**Decisions and findings**
- No free recordings covered every call (only flat dictionary clips of 碰, 吃 and 胡), so the calls are generated.
- The first batch said the right words, but everyone screamed at about 400 Hz, men included. Exclamation marks
  together with strong emotion words cause it; using one or the other gives natural voices.

**Tested**
- macOS speech recognition on the finished clips; two that were misheard (chan and lan, 開槓) were dropped. All 134 clips
  checked for level and clean cuts. Nobody has judged the acting by ear yet.
- A real fast game: the right person's clip played for every call seen, with no fallback to the device voice.
  Cantonese and both "Hear" buttons work.
- Board at 1280×800, 820×1180, 533×745, 375×812 and 844×390 with up to 24 discards each: no overlaps. Past about 18
  each, tiles can be smaller than in v0.9.0.
- Wins by the player and opponents at pane size, 375×812 and 844×390. No console errors.
- Not tested: sound on a real iPhone.

## 2026-12-15: v0.9.0, The Climb, voices, and clearer results

**What changed**
- The Climb (`js/climb.js`, `js/climbpage.js`, `#climb`): nine tables, from three Easy bots to the three aunties,
  mixing levels at one table (`cfg.levels`). The length is picked once; players, seats and minimum fan are rolled
  per try (0 at tables 1-3, 0 or 1 at 4-6, 1 or 3 at 7-9). Moving up needs sole first place. Bro only fills
  Normal seats, since that's his strength; the aunties only appear in Auntie seats.
- Saving: `res.next` holds the score, dealer, round and hand number between hands, and `Game` takes
  `opts.resume`. The climb saves when a hand's result appears, so closing the app there loses nothing.
- Voices: each character has a `voice` (girl or boy) and `pitch`. `speak()` looks for a matching device voice by
  name, else shifts the pitch. Apple only ships one Cantonese voice (Sinji, female), so boys are pitched down there.
  Your own voice is a setting (default: standard). Spoken calls are now on by default and get switched on once for
  existing players who have sound on.
- Tips: × or Hide hint keeps tips away for the rest of the game; Hint brings them back.
- Dealing in: a full-table 出銃 moment with the tile, a pulsing red tile in the pond, a falling chime, and a red
  box at the top of the results.
- Fan: a counter on every hand's result (draws too), and a tally per player at the end of a game.
- Game lengths are explained on the Play, Settings and Climb pages. Grandma's story is now called lessons, so it
  isn't confused with the Climb.

**Why**
- The owner's list of requests, plus a note that the game lengths were unclear.

**Tested**
- Hands per length with Normal bots: East round 4-9, median 5 (40 games); full game 19-23, median 20 (10 games).
- `node tools/sim.mjs` for 200 mixed hands at 0 fan and 60 at 3 fan: no problems. 4,500 rolled setups: no repeats.
- Browser, with staged hands: reload on the results screen kept the score; a loss and a draw kept the table; wins
  ran from table 2 to the end and the finished page. Tips hide and return. In a real game, spoken calls used the
  caller's voice (recorded, not heard). 375x812, 844x390 and desktop. No console errors.
- Not tested: winning the climb by real play, and speech on an iPhone.

## 2026-12-14: v0.8.1, random opponents from the whole cast

**What changed**
- `tableFor()` now picks three different opponents at random from all 13 characters (`OPPONENTS` in
  `js/cast.js`), Xiōngdì included, instead of a fixed trio per difficulty. The difficulty only sets how they
  play; Xiōngdì keeps his own style. The per-difficulty `TABLES` and the "Bring your bro" toggle are gone.
- Play page: the difficulty blurbs describe how everyone plays; changing difficulty keeps the same people;
  the button is now "Different players".

**Why**
- The owner wanted random opponents each game, with Bro only sometimes at the table.

**Tested**
- 13,000 draws: each character appears in about 23% of games (2,901–3,085 each), never twice at one table.
- Browser: no bro toggle; changing difficulty keeps the players; 30 presses showed all 13; the table matches
  the preview. No console errors.

## 2026-12-14: v0.8.0, shuffled seats, a smarter Bro, pixel portraits

**What changed**
- Seats: `tableFor(level, bro)` returns the opponents in a random order every new game. With Bro on he takes
  a random regular's place, in any seat (18 possible tables). The Play page shows each seat (right, across,
  left), a Shuffle seats button, and starts the game with exactly the order shown. Play again keeps the table.
- Bro: `broMood(game, seat)` decides once per hand. With 3+ pairs (or 2 pairs half the time, 1 pair 15%) he
  plays the old all-in pung style; otherwise 'broChill': Normal play with a small fondness for pairs, and he
  still calls a pung that doesn't slow his hand. On his first discard of a chill hand he sometimes says so.
- Portraits: new `js/sprites.js` builds 16×16 pixel portraits from layered maps (shared face and shoulders,
  seven hair styles, extras such as glasses, beards, earrings, a jade hairpin, a cap, Bro's headband and gold
  chain), adds an automatic dark outline, and caches the SVG. `avatar()` now shows the portrait in a rounded
  tile of the character's colour instead of a Chinese letter (the name and letter are in the hover title).
  Added to the service worker's SHELL.

**Why**
- The owner wanted different seat orders each game, to play against Bro without him always chasing pungs,
  and tiny 16-bit characters.

**Tested**
- `node tools/sim.mjs 300 bro,normal,normal,normal`: no problems; Bro 78 wins / 67 dealt in vs Normal 68–80 /
  52–56, so he's still about Normal strength. 4,000 shuffles with Bro on gave all 18 tables.
- Browser: contact sheet of all 15 portraits (fixed glasses that read as a black bar and a white mustache that
  looked like teeth); the setup page shuffles and the table matches it; portraits at desktop, 375×812,
  844×390 and on the story page. No console errors.

## 2026-12-14: v0.7.2, Cantonese or Mandarin calls

**What changed**
- Settings: under "Say calls aloud" (on/off), two linked rows, 粵 Cantonese and 普 Mandarin, each On/Off. They
  always hold opposite values (turning one on or off flips the other), saved as `voiceLang` ('yue' or 'zh').
  The rows dim when calls are off. A "Hear a call" button plays a sample win call.
- The bots' calls use the chosen language's words. Cantonese: 碰, 上, 槓, 食糊, 自摸. Mandarin: 碰, 吃, 槓, 胡了, 自摸.

**Why**
- The owner wanted to choose between Cantonese and Mandarin for the spoken calls, with one on and the other off.

**Tested**
- Browser: every toggle combination flips the other row and saves across a reload; calls off dims the rows.
  In a game with Mandarin chosen, speech received 吃/zh-CN and 碰/zh-CN (recorded, not heard). No console errors.

## 2026-12-14: v0.7.1, bigger player cards; the deal carries over

**What changed**
- Opponent cards: tiles on them (sets, bonus tiles) are larger: 23px base (was 17), 20px on phones, up to 30px
  on wide screens, 22px on sideways phones (was about 13). Bonus tiles now show at full size instead of 85%,
  with slightly bigger avatars and padding. Hover or tap a bonus tile for its name, its number, and whether it
  matches its owner's seat (worth 1 fan).
- Play again: the new game starts with the dealer the engine already picked the traditional way (dealer stays
  after a dealer win or a draw, otherwise passes to the right). `Game` takes `opts.dealer`. The final results
  sheet says who deals next and why.
- Sideways phones get the same tightened centre box as upright phones, so it stays square.

**Why**
- The owner couldn't make out opponents' bonus tiles, and wanted Play again to rotate the dealer traditionally
  instead of always starting with them.

**Tested**
- Browser: bonus tiles 32×42px on desktop cards with a correct tooltip (Summer, number 2, on South's card:
  "matches"). Two Play again rounds: you dealt, Master Chan won → Master Chan deals; Master Chan dealt, Miss Yip
  won → Miss Yip deals; seat winds rotate with the deal. Cards at 375×812 and 844×390. No console errors.

## 2026-12-14: v0.7.0, resume a game; the wall

**What changed**
- A game in progress survives leaving the table. The game lives in its own element (`.game-host`) kept in
  `live` in play.js; leaving the page pauses it (bots wait at a gate before and after each decision) instead of
  ending it, and coming back re-attaches the same element and unpauses. Opening the ☰ menu also pauses now.
- Ways back: the menu's Rules and Words open in the same tab with `?from=play`, and their back arrow returns to
  the table; Play (or the story's table link) resumes; the home screen shows a "Resume your game" card. Only
  "Leave table", "Play again" or the match ending finishes a game. Starting a different story game ends the
  old one.
- The wall: a ring of two-high tile stacks framing the centre box (12 per side, clockwise from the top left),
  showing the tiles left; draws fly out of its end. Hidden during the deal, fades in after. Phone layout keeps
  the centre square (smaller text, compass ticker hidden since the action notes cover it).

**Why**
- The owner opened the Rules mid-game, pressed Back, and landed on the home screen with the game gone. They
  also asked to see the wall the tiles come from.

**Tested**
- Browser: game → ☰ → Rules → back arrow: same hand, same tiles left, still your turn, menu closed. Left mid-turn
  for 3 s: only the move already underway happened, play continued on return via the home card. Leave table
  ends it (card gone). Story chapter 8 game resumes from the home card without its intro. Wall ring at desktop
  and 375×812. `tools/sim.mjs` clean. No console errors.

## 2026-12-14: v0.6.0, action messages and the draw

**What changed**
- Bottom-right action feed in the game: a note for each draw, discard, call (碰/吃/槓 and from whom), kong and
  flower. Up to three at once, each fades in, holds about 2 s (scaled by bot speed) and fades out. It sits just
  above your own panel so it never covers your tiles or buttons. Your own draws name the tile ("You drew 6
  Bamboo"); the others' just say they drew.
- Wind colours: East 東 jade, South 南 red, West 西 silver, North 北 blue, on the notes and on the wind character
  of every name card.
- Draw animation: a tile flies from the wall (centre) to the player who drew. Yours is face up and lands in its
  slot (the real tile stays hidden until it lands); the others' are face down and land on their tile count.
  Skipped with `prefers-reduced-motion`.
- Nothing shows during the deal; those flower swaps are covered by the held flower banners.

**Why**
- The owner asked why only Discard showed on their turn (the draw is automatic). Making every action visible,
  including the draw, answers that at the table.

**Tested**
- Browser at desktop, 375×812 and 844×390: notes for draws, discards and the wind colours per seat; newest at the
  bottom; ~2 s at full opacity then fades; the feed stays above your panel; drawn tile flies and lands.
  No console errors.

## 2026-12-14: v0.5.0, the deal

**What changed**
- Each hand (from Play and in the story's table games) starts with a deal animation: 144 face-down tiles as a
  stepped mound (8×8, 6×6, 5×5, 4×4, 3) over the centre, then 4-4-4-1 packets fly to each seat from the dealer
  around the table, plus the dealer's 14th. Tiles stay where they land (your row, the others' stacks) until the
  real hand fades in; the leftover mound fades into the wall. Timing follows the bot speed (slow ×1.35, fast
  ×0.6); a tap skips; `prefers-reduced-motion` skips it entirely.
- Engine: `handStart` is now an awaited hook, so nobody plays until the deal finishes. The headless sim has no
  hook and is unaffected.
- Flower banners from tiles swapped during the deal are held and shown after it lands.

**Why**
- The owner wanted to see the dealing: a mountain of tiles in the middle flying to the hands.

**Findings**
- First version: tile backs blended into the felt (a style rule replaced their ivory edge) and the dealt tiles
  vanished on landing, so hands looked empty during the deal. Fixed both.

**Tested**
- Browser at desktop, 375×812 and 844×390: mound, flights, hands filling, real hand after (13 each, dealer 14),
  tap to skip, story chapter 8 game. `tools/sim.mjs` no problems. No console errors.

## 2026-12-14: v0.4.4, tap again to deselect

**What changed**
- Game: tapping the lifted tile again puts it back; the Discard button throws it (a second tap used to discard).
  Prompt reads "Your turn: tap a tile, then Discard", and chapter 8's instructions say the same.
- Story "which tiles win?" and pick puzzles: selections stay changeable until the answer is right, including
  after the answer has been revealed, so the player can deselect their wrong pick and check the right one.
- Story discard puzzles: tap your discard again to take it back (Grandma's suggested tile stays highlighted)
  or tap another tile, until you've found a good one.

**Why**
- In chapter 4 the answer was explained but the player couldn't deselect their pick to try it. The owner asked
  for tap-again-to-deselect everywhere.

**Tested**
- Browser: ch4 wait puzzle (two wrong checks → answer shown → deselect → pick 6 and 9 Bamboo → correct);
  ch5 discard puzzle (wrong pick → tap again → hint still lit → pick it → "Nice discard!"); game (lift,
  tap again puts back, lift, Discard → 13 tiles). No console errors.

## 2026-12-14: v0.4.3, word cards open in place

**What changed**
- A second tap on an underlined word now opens that word's card (Chinese, pronunciation, explanation,
  animation) in a pop-up over the current page instead of jumping to Words & Sayings. ‹ Back, Escape or a tap
  outside closes it, and the player is exactly where they were: same story chapter and page, same game.
- Fixes found while testing in a game: tapping a word inside Grandma's tip box also folded the box, which
  redrew it and lost the tap; the table now ignores taps on words. Tooltips also match a word by name, so a
  redraw between the two taps (bots play while you read) doesn't reset it.
- The definition box now ends with "Tap again to see it animated".

**Why**
- The owner opened a word from chapter 3 and had to find their way back to chapter 3 afterwards.

**Tested**
- Browser: chapter 3 page 6 → word → card → Back lands on the same page. In a game at 375×812 with tips on:
  first tap shows the definition, second opens the card over the table, Back returns to the same hand.
  No console errors.

## 2026-12-14: v0.4.2, chapter 1 moves on after the suit check

**What changed**
- Chapter 1's "tap every Bamboo tile" puzzle: once the player taps Check and is right, Grandma's reply shows
  with "On to the next one…" and the next puzzle opens after 1.8 s, no Next tap needed. A wrong answer stays
  on the puzzle as before. It's a per-page flag (`autoNext: true` in storydata.js), so other puzzles can opt in.

**Why**
- The owner asked for the tutorial to carry on by itself after the suit check.

**Tested**
- Browser: wrong answer stays put; the right answer shows the reply, then "Now tap all the 5s" opens by itself.

## 2026-12-14: published

- Public repo github.com/reccleston/chillMahjong, GitHub Pages from `main` at
  https://reccleston.github.io/chillMahjong/. All paths are relative, so the `/chillMahjong/` subfolder works.
- Checked: the page loads live and every file in the offline cache list returns 200. The service worker
  couldn't register inside the app's preview browser ("unknown error when fetching the script") although the
  file serves fine; still to confirm in Safari on the iPhone.

## 2026-12-14: v0.4.1, quiet learning pages, pronunciation labels

**What changed**
- Game sounds (clack, chime, spoken calls) now play only while the game is the page on screen: not from a
  hidden tab, not after leaving the table. `sound.js` also skips sounds whenever the tab is hidden.
- Words & Sayings: pronunciations are labelled 普 (Mandarin) and 粵 (Cantonese), and hovering or tapping
  either label or its 🔊 button shows a box explaining which language it is and where it's spoken. Underlined
  word tooltips now say "Mandarin … · Cantonese …".

**Why**
- The owner heard tile clicks while watching the learning animations. The animation engine has no sound code;
  the likely source was a game still running in another tab (the in-game Rules ↗ / Words ↗ links open a new
  tab and the bots keep playing). The owner also wanted Mandarin and Cantonese told apart clearly.

**Tested**
- Browser, with audio calls counted: 18 sounds in 8 s of a game, 0 on Rules and 0 on Words after leaving it.
- Hover boxes on 普/粵 text and on the 🔊 buttons. A real hidden-tab test wasn't possible in the preview; the
  guard uses `document.hidden`.

## 2026-12-14: v0.4.0, four difficulty levels

**What changed**
- Levels are now Easy, Normal, Hard, Auntie (was Easy, Normal, Auntie "hard"). New Hard table: Master Chan 陳,
  Miss Yip 葉, Old Ng 吳.
- Hard: the old Normal's efficient play plus Auntie's defense (plays safe tiles against anyone who looks close).
- Normal: a step looser. 35% of the time it takes any discard that keeps it as close to ready, instead of the
  one that leaves the most useful tiles.
- Auntie: also keeps valuable honor pairs and chases flushes (unchanged), and now starts defending at a lower
  threat level (0.4) than Hard (0.5).
- `tools/sim.mjs` takes `SEED=n` so runs can use different deals.

**Why**
- The owner asked for a Hard level between Normal and Auntie, in that order.

**Findings while tuning**
- Points are a noisy measure: two identical Normal bots ended 1,200 points apart over 3,000 hands. Wins minus
  deal-ins and big multi-seed runs were used instead.
- Defense alone didn't make a bot stronger than the old Normal (Hard first came out level with it), and keeping
  value pairs cost Hard wins without Auntie's flush plan, so that habit stays Auntie-only.

**Tested**
- 2,000 hands (4 seeds × 500), easy,normal,hard,auntie at one table: points −6472 / +720 / +1834 / +3918;
  wins 131 / 557 / 670 / 640; dealt in 516 / 356 / 314 / 333. No problems in any run.
- Browser: level picker fits at 375×812; Hard shows its own table; a full hand at Hard plays through.

## 2026-12-14: v0.3.0, Xiōngdì

**What changed**
- New character Xiōngdì 兄弟 ("bro", red 兄 avatar). Play has a "Bring your bro" option; when on he replaces the
  across seat at any level (`tableFor(level, bro)` in cast.js).
- New bot style `bro` in bots.js: Normal's efficiency plus a pung habit. He avoids breaking pairs, calls pungs
  and kongs even when they don't speed his hand up by a step (if he has no chows yet), and only chows when it
  makes him ready.
- He shouts lines in the table log when he calls, wins, or loses to you (`BRO_LINES`).
- Words & Sayings: new entry 兄弟 "Bro" under Sayings.

**Why**
- The owner asked for another character like Lily or the Aunties, named Xiōngdì.

**Tested**
- `tools/sim.mjs 400 normal,bro,normal,normal`: wins 101/96/113/89, points about even for him, no problems;
  mixed table (easy,bro,auntie,normal) and default runs also clean.
- Browser: preview shows him across, a full hand plays through with his pung and chow lines in the log;
  no console errors.

## 2026-12-14: v0.2.0, Words & Sayings

**What changed**
- New Words & Sayings page: 39 terms (calls, hands, table words, famous wins, tile nicknames, sayings) with
  Chinese, pinyin, Cantonese, literal meaning, an explanation and a looping animation each (built on the same
  stage engine as the Rules). 🔊 buttons use the browser's speech voices (zh-HK / zh-CN) when available.
- Vocabulary words are underlined automatically in Rules, Tiles & Sets, story bubbles, coach tips and result
  notes; hover/tap shows the definition, a second click opens the word's card. Common words (draw, discard,
  wall, set, pair, ready) are left plain so text doesn't fill with underlines.
- In the game: win callouts 胡 Hu! / 自摸 Zimo! before the results, Chinese names for every fan item
  (results and Rules table), 聽牌 on the ready status, 莊 on the dealer, 流局 for a draw game, 出銃
  ("firing the gun") when you discard someone's winning tile, call words in the table log.
- Settings: "Say calls aloud" (off by default) speaks 碰, 上, 槓, 食糊, 自摸 in Cantonese.
- Story: Grandma explains 麻雀 ("sparrow", the Cantonese name for the game); Lily teaches what to say aloud
  when calling. "Pung" is noted as also spelled "Pong" everywhere it's introduced.

**Why**
- The owner asked for the classic words and sayings, used where they belong, plus a vocabulary bank with
  animated examples.

**Notes**
- Romanization: Mandarin pinyin with tones; Cantonese written the common Hong Kong way without tone numbers.
- Chow's Cantonese call is 上 "seung"; the win call is 食糊 "sik wu".

**Tested**
- Script check: every word's frames are well formed and each stage auto-sizes to fit its tiles; every fan
  item has a Chinese name. `tools/sim.mjs` still clean.
- Browser at desktop and 375×812: Words page (cards, animations, filter chips, deep link lands on the card),
  underlined terms on Rules (49 found) with hover tooltip, a full game showing 花, 碰 and 胡 callouts and the
  Chinese fan names on the results screen. No console errors. Speech output not checked (no audio here).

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
