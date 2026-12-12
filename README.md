# The Ninth Observatory

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/zzztthtx-prog/ninth-observatory-roguelike/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/zzztthtx-prog/ninth-observatory-roguelike/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

An original roguelike deckbuilder for the
[make.fun "best roguelike deckbuilder game" bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600).

Eight stars have gone out. You are the cartographer who charts the way
back up: climb a branching star chart of nine floors — battles, elites,
shops, rest landings and strange events — building a deck of
constellations as you go, until the dome at the top and the Ninth
Astronomer who guards the last dark star.

## How to play

- **The climb** — pick a road up the star chart. Every road ends at the
  dome; what differs is what you carry when you arrive.
- **Combat** — each turn you draw 5 cards and gain 3 Energy. Click a
  card to play it; single-target cards then ask you to click their
  target (an arrow shows the aim). The badge above each keeper
  telegraphs its next move — sword for damage, shield for Block,
  chevrons for buffs and debuffs — so every turn is a small puzzle.
- **Statuses** — Vulnerable takes +50% damage, Weak deals −25%,
  Star-rot poisons at the start of the victim's turn, Thorns bites back,
  Strength makes every hit heavier. Cards combine: brand a keeper
  Vulnerable, then drop a Gravity Well on the whole room.
- **Build** — win a card after every fight, buy and remove cards in the
  Brass Emporium, upgrade at rest landings, and take brass relics from
  elites. 33 cards, 10 relics, 11 kinds of keeper, 4 events.
- **Keys** — `1`–`9` play cards, `E` or `Space` ends the turn, `D`
  views the deck, `M` peeks at the chart, `Esc` cancels. Mouse works
  for everything. `?seed=12345` in the address deals a fixed run.

Everything is drawn and sounded in code: hand-plotted canvas art for the
cartographer, the keepers and each card's own constellation, and a
WebAudio synth for bells, card-plucks and hits. No assets, no network.

## Run it

The game is static files under `game/` with no build step. Either serve
the folder with any static server, or use the bundled one (Node 22):

```sh
node serve.ts          # then open http://localhost:8080
```

`game/index.html` also opens directly from disk in a desktop browser.

## Layout

- `game/index.html` — the page; loads `game/src/main.js`
- `game/src/cards.js` — the 33-card pool and its rules text
- `game/src/enemies.js` — keepers and their intent machines
- `game/src/relics.js` — the 10 brass relics
- `game/src/state.js` — run state and star-chart generation
- `game/src/battle.js` — the combat engine (pure rules, event-driven)
- `game/src/art.js` — all canvas artwork: hall, figures, cards, icons
- `game/src/screens.js` — title, map, reward, shop, rest, event, deck
- `game/src/battle-view.js` — battle rendering, hand fan, intents, fx
- `game/src/audio.js` — synthesised sound and ambience
- `game/src/shots.js` — deterministic scenes behind `?shot=…` for screenshots
- `main.ts` — hands the entry in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — four real renders of the game (battle, chart, reward, boss)

## License

MIT — see `LICENSE`.
