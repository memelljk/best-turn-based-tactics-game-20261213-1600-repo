# LANTERNFALL TACTICS: 5 heroes, terrain that bites, damage previews, danger zones and a fog-pirate crew to sink across 3 isles

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/memelljk/best-turn-based-tactics-game-20261213-1600-repo/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/memelljk/best-turn-based-tactics-game-20261213-1600-repo/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

Five lantern-keepers hold three fog-bound isles against a crew of fog-pirates.
Every tile is a decision: pinewood hides you (−20% enemy hit), high rock extends
your reach (+1 range, +2 damage, +10% hit), the lantern bastion gives cover,
tide swamp slows boots and spoils aim, and the sea ends the map. Hover any
pirate and the game shows its working — damage, hit %, crit, counterattack,
enemy HP after the hit, a ⚠ warning when the counterattack could kill your
hero, and exactly why cover changes the odds — before you commit. The
**danger zone** hatches every tile the pirates can attack next turn, so you
plan the whole turn against their real reach, not a guess.

## How to play

- **Mouse:** click a hero — blue tint + dot is movement (terrain costs apply),
  red tint + hatching is strike range, pale purple tint does both, and the
  terrain always shows through the overlay. Green rings and HP pills are
  heroes, red rings and pills are pirates. Click a blue or purple tile to
  move, click a red-bracketed pirate to attack. Hover a pirate for the damage
  preview on the board and in the panel; hover one out of range for its
  threat readout.
- **Danger zone:** the ⚠ DANGER button (or `D`) toggles red hatching on every
  tile a pirate could attack next turn — each pirate's movement (terrain
  costs, sea and reef impassable) plus its weapon range, including +1 range
  from high rock. Hover any tile to see how many pirates threaten it.
- **Undo move:** after a hero moves but before it attacks, uses an ability or
  waits, UNDO MOVE (or `U`) returns it to its starting tile with full
  movement restored. Attacking commits the move.
- **Abilities:** the ★ button (or `Q`), then click a highlighted target.
  Bram's Shieldwall shields allies, Sela's Longshot snipes at range 5, Mira
  mends 13 HP (hover an ally for the heal preview: exact heal, HP after,
  overheal capped at max, cooldown after), Kip dashes 4 extra tiles, Orin
  blasts a 3×3 Starfall. Cooldowns tick down each of your turns.
- **Keys:** `Tab` next hero · `1–5` pick hero · arrows move the cursor ·
  `Enter` confirm · `Q` ability · `D` danger zone · `U` undo move ·
  `Space` end turn · `Esc` cancel · `H` help · `M` mute.
- **Turn order:** the initiative bar always shows who acts next — heroes in any
  order on your turn, then pirates fastest-first. The fogcaller heals wounded
  crewmates, brutes knock you back a tile, pistoleers take the high ground,
  and Captain Vex hunts your back line.

## The campaign

1. **First Fog on Gullrock** — rout the landing party.
2. **Seize the Drowned Bastion** — hold the bastion lantern at end of turn, or rout them.
3. **Sink Captain Vex** — defeat the fog captain himself.

Heroes heal between missions and gain a level (+damage, +HP). Clear a mission
fast with heroes standing to earn up to three stars.

## Run it

Static files, no build step, no network: open `game/index.html` in desktop
Chrome, or serve it locally:

```sh
node serve.ts        # then open http://localhost:8080
```

Hand-in (copies `game/` + `screenshots/` to `/output` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Structure

One job per file under `game/src/`: `terrain-maps.js` (tiles + 3 missions),
`unit-classes.js` (5 heroes, 5 pirate types), `pathfinding.js` (Dijkstra
movement), `combat-preview.js` (forecast = resolver maths, heal forecast),
`danger-zone.js` (pirate reach next turn), `undo-move.js` (take back a move
before acting), `enemy-ai.js` (cover-seeking pirate planner),
`turn-order.js` (phases, objectives, stars), `render-board.js` (terrain,
translucent overlays, class silhouettes), `render-panels.js` (initiative
bar, preview panel, log, overlays), `input-controls.js`, `sound-synth.js`
(procedural WebAudio), `shot-staging.js` (deterministic screenshot states)
and `main.js` (turn flow and animation).

All art is procedural canvas drawing and all sound is synthesized — original
names, characters and maps, no libraries, no external assets.

MIT licensed.
