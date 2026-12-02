# Sunpetal Valley — Moonlight Market Garden

[![best-gardening-game-20261201-2200](https://make.fun/bounty/best-gardening-game-20261201-2200/badge.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/bounty/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![entries](https://make.fun/bounty/best-gardening-game-20261201-2200/entries.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/bounty/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A complete, original gardening game for the make.fun bounty
**"Make the best gardening game"** — grow a market garden through four
seasons, fill market orders, and bank enough coins before each season ends.

## How to play

- **Plant** — click a seed packet (left panel), then click a garden bed.
  Carrots and tomatoes grow in any season; pumpkins unlock in Autumn and
  glowing moonberries in Summer.
- **Water** — the watering can is your default hand (key `2`). Click a bed
  to water it; only watered crops grow, through four visible stages from
  seeds to ripe. Morning rain sometimes waters every bed for free.
- **Harvest** — switch to the basket (key `3`) and click ripe crops. A
  harvest streak builds as you pick without losing a crop.
- **Sell** — deliver harvest to the market orders (right panel) for 60%
  more coins than raw selling. A fresh order arrives every dawn.
- **Survive the seasons** — each season has a coin goal on the calendar
  (top bar). Beat it to earn a star. Aphids land on planted beds — click
  them to squash them before they eat a crop. After 28 days the year ends
  with your final tally.

Keys: `1` trowel · `2` watering can · `3` basket · `Space` pause ·
`M` mute · `R` restart. Mouse works for everything.

## What is in the screenshots

Beds with crops at all four growth stages, the watering can in hand, the
seed pouch and harvest basket, the market orders, and the four-season
calendar across the top bar.

## Run it

```sh
python3 -m http.server 8000   # then open http://localhost:8000/game/
```

No build step, no network request, no library — plain static files
(`game/index.html` + ES modules under `game/src/`). Sounds are synthesized
with WebAudio; all art is drawn procedurally on canvas.

## Hand in

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the vendored make.fun library.
It refuses to hand in a half-built tree: `game/index.html` and
`screenshots/` must exist, and neither tree may be empty.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
