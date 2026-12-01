# ☀ Sunpetal Hollow — a gardening game

[![Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/jinan86/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/jinan86/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

**Sunpetal Hollow** is an original 2D gardening game built for the
[Make the best gardening game](https://make.fun/c/best-gardening-game-20261201-2200)
bounty on make.fun. You are Mira, a gardener with a watering can,
tending twelve beds through four seasons of a year.

## How to play

- **Plant** — pick a seed in the left panel (or keys A–E), then click an
  empty bed. Each crop has its own schedule and sale price.
- **Water** — take the watering can (key 1) and click a bed. Watered
  plants grow overnight; dry plants wait, thirsty, but never die.
  Moisture carries between days, and rain waters every bed for free.
- **Harvest** — when a plant shows READY, take the basket (key 3) and
  click it. The fruit joins your harvest basket.
- **Sell & buy** — sell the harvest for coins, then buy more seeds in
  the Shop (key S).
- **End the day** — Space or the End Day button. Each season lasts
  7 days; a year is 4 seasons.

## The seasonal choice

Every crop loves one season: in-season crops ripen a day sooner, give
**2 fruit** at harvest instead of 1, and sell for **+50%**. Moonradish
loves Spring, Sunpetal and Dewmelon love Summer, Frostturnip loves
Autumn, Winterberry loves Winter. Planting now or waiting for the
right season is the game's real decision.

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no downloads: `game/` is plain
static files, and the sounds are synthesized with the Web Audio API.

## Layout

- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`.
- `game/index.html` + `game/src/` — the game itself:
  `crops.js` (plants & seasons), `state.js` (rules),
  `render.js` (all the drawing), `input.js` (mouse & keyboard),
  `audio.js` (synthesized sounds), `shots.js` (screenshot scenes),
  `main.js` (boot & loop).
- `screenshots/` — four real renders of the game's own code.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

MIT licensed. Built fresh for this bounty — its own name, plants,
palette and art.
