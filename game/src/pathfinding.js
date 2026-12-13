// Grid movement: Dijkstra reachability with terrain costs, path reconstruction and attack-range tiles.
import { BOARD_COLS, BOARD_ROWS, terrainAt } from './terrain-maps.js';

export const tileKey = (x, y) => x + ',' + y;
export const manhattan = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);

export function unitAt(state, x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

export function effectiveRange(state, unit) {
  const onHill = terrainAt(state.mission, unit.x, unit.y).name === 'High rock';
  return unit.range + (onHill && unit.range > 1 ? 1 : 0);
}

// Every tile a unit can end its move on, with the cheapest cost and the path that gets there.
// Friendly units may be passed through; enemies block; nobody may stop on an occupied tile.
export function reachableTiles(state, unit, movePoints = unit.move) {
  const best = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  best.set(tileKey(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const node = queue.shift();
    if (node.cost > best.get(tileKey(node.x, node.y)).cost) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = node.x + dx, ny = node.y + dy;
      if (nx < 0 || ny < 0 || nx >= BOARD_COLS || ny >= BOARD_ROWS) continue;
      const terrain = terrainAt(state.mission, nx, ny);
      if (!terrain.passable) continue;
      const occupant = unitAt(state, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = node.cost + terrain.moveCost;
      if (cost > movePoints) continue;
      const key = tileKey(nx, ny);
      if (best.has(key) && best.get(key).cost <= cost) continue;
      const entry = { x: nx, y: ny, cost, path: [...node.path, { x: nx, y: ny }] };
      best.set(key, entry);
      queue.push(entry);
    }
  }
  for (const [key, entry] of best) {
    const occupant = unitAt(state, entry.x, entry.y);
    if (occupant && occupant !== unit) best.delete(key);
  }
  return best;
}

// Tiles from which `unit` could attack `target` after moving: used by the enemy AI and previews.
export function attackPositions(state, unit, target) {
  const reach = reachableTiles(state, unit);
  const spots = [];
  for (const entry of reach.values()) {
    const hillBonus = terrainAt(state.mission, entry.x, entry.y).name === 'High rock' && unit.range > 1 ? 1 : 0;
    if (manhattan(entry.x, entry.y, target.x, target.y) <= unit.range + hillBonus)
      spots.push(entry);
  }
  return spots;
}

export function enemiesInRange(state, unit, fromX = unit.x, fromY = unit.y, range = null) {
  const reach = range ?? effectiveRange(state, unit);
  return state.units.filter((u) =>
    u.alive && u.side !== unit.side && manhattan(fromX, fromY, u.x, u.y) <= reach);
}

export function alliesInRange(state, unit, range) {
  return state.units.filter((u) =>
    u.alive && u.side === unit.side && manhattan(unit.x, unit.y, u.x, u.y) <= range);
}
