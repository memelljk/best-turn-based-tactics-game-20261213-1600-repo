// Danger zone: every passable tile a pirate could attack next turn —
// its real movement reach (terrain costs, sea and reef impassable, heroes
// blocking the path) plus its weapon range from each tile it can end on,
// including the +1 range a ranged pirate gains by ending on high rock.
import { BOARD_COLS, BOARD_ROWS, terrainAt } from './terrain-maps.js';
import { reachableTiles, manhattan, tileKey } from './pathfinding.js';

// Returns a Map of tileKey -> { x, y, count, pirates } where count is how
// many distinct pirates threaten the tile. Each pirate counts once per
// tile however many firing positions it has.
export function computeDangerZone(state) {
  const zone = new Map();
  for (const pirate of state.units) {
    if (!pirate.alive || pirate.side !== 'enemy') continue;
    const threatened = new Set();
    for (const dest of reachableTiles(state, pirate).values()) {
      const hillBonus =
        terrainAt(state.mission, dest.x, dest.y).name === 'High rock' && pirate.range > 1
          ? 1 : 0;
      const reach = pirate.range + hillBonus;
      for (let y = Math.max(0, dest.y - reach); y <= Math.min(BOARD_ROWS - 1, dest.y + reach); y++)
        for (let x = Math.max(0, dest.x - reach); x <= Math.min(BOARD_COLS - 1, dest.x + reach); x++) {
          if (manhattan(dest.x, dest.y, x, y) > reach) continue;
          // Only tiles a hero could actually stand on are danger: no sea, no reef.
          if (!terrainAt(state.mission, x, y).passable) continue;
          threatened.add(tileKey(x, y));
        }
    }
    for (const key of threatened) {
      const [x, y] = key.split(',').map(Number);
      const entry = zone.get(key) || { x, y, count: 0, pirates: [] };
      entry.count += 1;
      entry.pirates.push(pirate.name);
      zone.set(key, entry);
    }
  }
  return zone;
}

export function threatAt(zone, tile) {
  if (!zone || !tile) return null;
  return zone.get(tileKey(tile.x, tile.y)) || { x: tile.x, y: tile.y, count: 0, pirates: [] };
}
