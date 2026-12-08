# Lantern Cup — 5-a-side soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/huydieu9296/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/huydieu9296/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![license](https://img.shields.io/github/license/huydieu9296/best-soccer-game-20261207-1600)](./LICENSE)

**Lantern Cup — 5-a-side soccer: 12 named players, 3 difficulties, 2 halves, pass chains, stamina sprints, set pieces, full match stats.**

Ember Foxes (red) vs Azure Herons (blue) under the lanterns at Lanternfall Arena. Two 90-second halves, a living crowd, and a match that can end in a win, a loss, or a draw — with the full story told on screen: pass chains, shot quality, the nearest press, and the last whistle.

## How to play

You are the ringed Fox. The game auto-switches control to the Fox nearest the ball; the human always takes the kick-off as the forward.

| Input | Action |
|---|---|
| WASD / arrows | Move |
| SPACE | Shoot (shot quality is named: ONE-ON-ONE, INSIDE THE BOX, LONG RANGE) |
| CLICK a pitch spot | Driven pass to that exact spot |
| X | Pass forward to the best-aligned teammate |
| SHIFT | Sprint (drains stamina, shown in the SPRINT panel) |
| 1 / 2 / 3 | Difficulty: Amateur / Pro / Legend |
| P | Pause · R — restart · M — mute · H — help · ENTER — kick off / play again |

## What the screen tells you

- **Scoreboard** — score, match minute, half, difficulty.
- **Bottom dock, four panels** — THE MOVE (pass-chain counter and shot quality), SPRINT (active player's stamina), NEAREST PRESS (pressing defender and distance), LAST WHISTLE (newest event first).
- **Ticker** — the event feed: goals, saves, tackles, counter-attacks.
- **The pitch** — the ball carrier is named, a pass in flight names its receiver, the ball leaves a trail and rises on shots, the crowd roars and confetti falls when the ball crosses the line.

## Depth

- Passing, pressing, shooting and stamina reward shaping a move over chasing the ball: pass chains build TIKI-TAKA counts, tackles pop the ball loose for scrambles, keepers catch slow balls and parry fast ones, kick-off grace stops cheap stolen goals.
- Counter-attacks trigger when possession flips in the attacking half; halftime names the best move; full-time names the Man of the Match and keeps your best result.
- 12 named players across the two squads, 3 difficulties (AI speed, reaction, aim error), 2 halves, set pieces and restarts.

## Tech

- Canvas 2D, all art drawn in code, sounds via WebAudio. No images, no audio files, no network requests.
- Deterministic: staged screenshots run the real rules from seed 1.
- `node serve.ts` serves the game; `?shot=cover|title|goal|end&seed=1` stages the four screenshots.

## License

MIT — see [LICENSE](./LICENSE).
