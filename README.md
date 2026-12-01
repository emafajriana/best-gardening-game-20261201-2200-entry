[![Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/emafajriana/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/emafajriana/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# Sunnybank Terraces — 8 Seasons, 20 Crops, 18 Upgrades, 22 Feats

A gardening game entry for the [make.fun best-gardening-game bounty](https://make.fun/c/best-gardening-game-20261201-2200).

Tend a hillside terrace garden above the village of Marrowbrook. Plant seeds,
keep the soil moist from one day to the next, sell the harvest, and play through
all eight seasons — Spring, Summer, Autumn and Winter, twice over. Every crop
pays off on its own schedule: radishes in two days, pumpkins in eight. The
season decides what pays best: leafy crops in Spring, fruit in Summer, roots in
Autumn, hardy crops in Winter. Rain waters your beds for free; heatwaves dry
them out; aphids and weeds arrive overnight and cost you hearts if you let them
stay.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play in desktop Chrome with keyboard and mouse.

- **Click a bed** to use your tool on it. **1–4** choose the tool: Plant, Water,
  Harvest, Clear. **Q** cycles your seeds.
- **Arrow keys / WASD** move the bed cursor; **Space** uses the tool on it.
- **Enter** ends the day: crops grow on moist beds, weather rolls, pests arrive.
- **B** opens the shop (seeds and 18 upgrades), **F** shows your 22 feats,
  **P** pauses.
- You have 3 hearts and 16 energy a day. A crop left dry for two days withers
  and costs a heart. Finish all 8 seasons to see your final score.

## What is inside

- 8 seasons (7 days each) with a season calendar on screen and a bonus family
  per season
- 20 crops with different growth times, prices and multi-harvest behaviour
- 18 upgrades: better cans, sprinklers, drip lines, compost, extra bed rows,
  a greenhouse, a market stall and more
- 22 feats tracked and shown in game
- Weather (sun, cloud, rain, heatwave, storm), pests, weeds, withering —
  water and soil moisture carry between days
- Score at the top, hearts and energy in the corner, season and day in the
  middle, seed and harvest inventories beside the beds, and a game-over
  screen with your final score

The game is plain static files under `game/` — no build step, no network
requests, no libraries. `main.ts` copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the vendored make.fun library.
