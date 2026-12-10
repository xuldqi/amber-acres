# Amber Acres

![Amber Acres](https://make.fun/badge/best-farming-game-20261210-0800.svg)
![Rank](https://make.fun/badge/best-farming-game-20261210-0800/xuldqi/amber-acres/rank.svg)
![Reward](https://make.fun/badge/best-farming-game-20261210-0800/xuldqi/amber-acres/reward.svg)

A little farm game for the make.fun best-farming-game bounty
(`best-farming-game-20261210-0800`). Plain 2D canvas, static files, no network requests:
open `game/index.html` in a desktop browser and play.

## How to play

You inherit a small farm in the valley of Amber Acres. Your goal: earn **500 gold**
before the year ends (28 days, four seasons of seven days each).

- **Till** grass into soil with the hoe (tool 1), **plant** seeds (tool 3),
  **water** them (tool 2) and **harvest** when ripe with the sickle (tool 4).
  Click a plot, or walk the farmer with WASD / arrows and press Space.
- **Seeds**: five original crops — Sunpetal, Moonberry, Ember Pepper, Golden Pumpkin
  and Frost Turnip — each with its own growth time, price and favourite season.
  A crop out of season grows slowly, so plan around the calendar.
- **Hens** live in the coop and lay one egg each morning; eggs sell for 6g.
  Buy more hens, up to five.
- **Upgrades**: an Extra Field (+16 plots), a Golden Hoe (tills 3 plots at once)
  and a Sprinkler (waters every plot each morning).
- **Sell** your harvest from the panel, then **sleep** (B) to end the day:
  watered crops grow overnight and the hens lay.
- A day lasts about 75 seconds; sleep any time to move on.

## Screenshots

1. `1-start.jpg` — the first morning of spring, title over a young farm.
2. `2-play.jpg` — summer, Day 5: crops at every stage, hens in the coop.
3. `3-harvest.jpg` — autumn, Day 12: golden pumpkins ripe for the sickle.
4. `4-seasons.jpg` — winter, Day 23: frost turnips in the snow.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

## Layout

- `game/index.html` — the page; `game/src/main.js` — boot and game loop.
- `game/src/config.js` — numbers, crops, seasons and the screen layout.
- `game/src/world.js` — plots, crops, hens, shop, day clock and the goal.
- `game/src/render.js` — everything painted on the canvas.
- `game/src/input.js` — keyboard and mouse. `game/src/audio.js` — tiny synth sounds.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `game/src/random.js` — the seeded random source.
- `main.ts` — the hand-in program; `serve.ts` — the local static server.

## License

MIT — see `LICENSE`.
