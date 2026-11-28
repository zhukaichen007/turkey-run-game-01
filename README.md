# Gobble Run — A Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zhukaichen007/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zhukaichen007/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, the farmer is hungry, and you are the turkey. **Gobble Run** is a
side-scrolling escape game: outrun the farmer through the farmyard, the barn and the kitchen,
and reach the woods at 1000 metres — or end up as dinner.

- **Jump** the fences, hay bales, pumpkins and the oven (Space / ↑ / W / click / tap).
- **Slide** under the swinging carving knife (↓ / S) — jumping into it is a bad idea.
- **Grab corn** for points, golden corn for a feast of points, and a feather to block one hit.
- **Three lives**, a farmer who closes in every time you stumble, and a run that gets
  faster the further you get. Escape and the woods are yours; get caught three times
  and dinner is served.

Everything is original: the turkey, the farmer, the farm and the kitchen are drawn in
canvas code, and the gobbles, jingles and fanfare are synthesized with WebAudio — no
copied assets, no network requests, no build step.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` directly from the files on disk — the game loads nothing
from the network.

## How it is put together

| File | Job |
| --- | --- |
| `game/index.html` + `game/style.css` | Page shell and the canvas |
| `game/src/config.js` | Every tuning number and colour |
| `game/src/random.js` | Seeded RNG, so a seed always plays the same run |
| `game/src/world.js` | Physics, spawning, collisions, stages, the farmer |
| `game/src/render.js` | All the canvas art, the HUD and the menus |
| `game/src/input.js` | Keyboard and mouse |
| `game/src/audio.js` | Synthesized sounds and music (WebAudio) |
| `game/src/shots.js` | The autopilot that stages the screenshots |
| `game/src/main.js` | Boot and the game loop |
| `main.ts` | Hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` |

## Screenshots

The four shots in `screenshots/` are real renders of the game in a browser:
the title screen, a farmyard run, a kitchen run with the oven and the swinging
knife, and the end screen after the farmer catches the turkey.

---

Made for the make.fun bounty [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01?ref=keen-badger-89-8798).
