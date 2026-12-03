# Syllable Splice — snap the word together

[![Bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Hasanrdp/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Hasanrdp/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) on make.fun.

## The game

Every word is broken into pieces. You never see the word itself — only its
clue and a tray of scattered syllables, with one or two fakes mixed in. Read
the clue, hear the word in your head, then snap its pieces together in order
before the 120-second clock runs out.

- **10 words, 120 seconds.** A clean word is worth 100 points, plus 10 per
  streak. Finish with time to spare and the leftover seconds are a bonus.
- **The twist:** you play by ear as much as by eye. The pieces only make
  sense once you have guessed the word from its clue — a fake piece, or the
  right piece at the wrong time, costs 3 seconds.
- **Help when you are stuck:** 3 hints per game (each snaps the next piece in
  for −25 points), undo, and skip (−50 points).
- **Controls:** click a tile, or use keys `1`–`9` to pick a tile,
  `Backspace` to undo, `H` for a hint, `Enter` to start or play again.
- **Sound:** tiny blips made by the browser itself — no audio files.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 — no install, no network, just static files
under `game/`.

## How it is built

- `game/index.html` — the page shell.
- `game/src/main.js` — wires the game to the page, the keyboard and the clock.
- `game/src/game.js` — the rules: rounds, scoring, streaks, hints, the timer.
- `game/src/words.js` — the word bank: 50 words, split into pieces, each with its clue.
- `game/src/render.js` — the title, play and end screens.
- `game/src/random.js` — a seeded random source, so a game replays the same way.
- `game/src/audio.js` — small sounds from the Web Audio API, no files.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|end`).
- `game/src/style.css` — warm paper, ink navy, chunky letter tiles.
- `main.ts` — the make.fun hand-in program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — three real renders of the game in a browser.

## Screenshots

The three shots are staged by playing the real game forward with an
autopilot (`shots.json`): the title screen with the rules, a round in
progress, and the end of a game.
