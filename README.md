# Starforge Salvage

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/h663244-gif/starforge-deckbuilder-makefun-v1/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/h663244-gif/starforge-deckbuilder-makefun-v1/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Starforge Salvage is an original sci-fi roguelike deckbuilder: a salvage pilot builds a deck, reads enemy intents, spends Reactor energy and Overcharge, and clears a branching star map to the Void Leviathan.

## How to play

Run `node serve.ts`, then open http://localhost:8080 in a desktop browser.
No network requests: the game is static files under `game/` and plays offline.

- Click a glowing room on the star map to enter it (combat, elite, rest, shop, boss).
- In combat, click a card to select it, then click an enemy to play it on that enemy. End Turn when done.
- Keyboard: `1-5` select a card, `Tab` cycles the target, `Enter` plays the selected card, `E` ends the turn, `R` restarts after victory or defeat.
- Cards: attacks deal damage, skills grant Shield, Overcharge and Scrap. Playing an attack right after another attack triggers Scrap Combo bonuses. Overcharge adds damage to your next attack, then is spent.
- Enemies declare an intent before they act: ATTACK (damage), BLOCK (shield), BUFF (strength) or DEBUFF (glitch: -2 damage). Plan around the intent badge above each enemy.
- After combat, take one reward card (or skip). Elites drop relics. Rest stops repair or reinforce the hull. Shops sell cards and relics for Scrap. Beat the boss to win; lose all Hull and the run ends.

## Layout

- `main.ts` — the make.fun program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `game/index.html` — the page; `game/src/` holds the game's own source: `config.js` (tuning, cards, enemies, relics), `random.js` (seeded RNG), `cards.js`, `enemies.js`, `mapgen.js` (branching star map), `run.js` (deck, piles, combat, rewards, shop), `render.js` (all drawing), `input.js`, `shots.js` (deterministic staged screenshots), `audio.js` (tiny WebAudio bleeps), `main.js` (boot and loop).
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `screenshots/` — four real renders of the game's own code: boss combat, combat, star map, victory.

## Screenshots

`?shot=start|play|boss|end&seed=1` stages each scene from the real rules with the autopilot, deterministically.
