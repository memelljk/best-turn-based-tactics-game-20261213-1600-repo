// Fog-pirate AI: pathfinds to a firing tile, prefers cover and high ground, finishes wounded heroes.
import { terrainAt } from './terrain-maps.js';
import { reachableTiles, manhattan, unitAt } from './pathfinding.js';
import { forecastAttack } from './combat-preview.js';
import { livingHeroes, livingEnemies } from './turn-order.js';

// Score one candidate tile for attacking one hero: expected damage, kills, terrain safety.
function scoreAttackTile(state, pirate, hero, tile) {
  const savedX = pirate.x, savedY = pirate.y;
  pirate.x = tile.x; pirate.y = tile.y;
  const forecast = forecastAttack(state, pirate, hero);
  pirate.x = savedX; pirate.y = savedY;
  let score = (forecast.hit / 100) * forecast.damage * 10;
  if (forecast.lethal) score += 500;
  score += (hero.maxHp - hero.hp) * 1.5;               // finish the wounded
  if (hero.key === 'mender' || hero.key === 'mage') score += 25; // hunt the back line
  const terrain = terrainAt(state.mission, tile.x, tile.y);
  score += terrain.cover * 0.8;                          // stand in cover
  if (terrain.name === 'High rock') score += 18;         // take the hill
  score -= tile.cost * 0.6;                              // prefer short walks
  if (forecast.counter) score -= forecast.counter.damage * 4;
  return score;
}

// Plan one pirate's whole activation: { path, dest, action } where action is attack/heal/wait.
export function planEnemyAction(state, pirate) {
  const reach = reachableTiles(state, pirate);
  const heroes = livingHeroes(state);
  if (heroes.length === 0) {
    const stay = { x: pirate.x, y: pirate.y, cost: 0, path: [{ x: pirate.x, y: pirate.y }] };
    return { path: stay.path, dest: stay, action: { kind: 'wait' } };
  }

  // The fogcaller mends a badly wounded crewmate instead of attacking when it can.
  if (pirate.ability.kind === 'heal' && pirate.cooldownLeft <= 0) {
    const wounded = livingEnemies(state)
      .filter((u) => u !== pirate && u.hp <= u.maxHp * 0.55)
      .sort((a, b) => a.hp - b.hp)[0];
    if (wounded) {
      let bestTile = null;
      for (const tile of reach.values()) {
        if (manhattan(tile.x, tile.y, wounded.x, wounded.y) <= pirate.ability.range) {
          if (!bestTile || tile.cost < bestTile.cost) bestTile = tile;
        }
      }
      if (bestTile) return { path: bestTile.path, dest: bestTile, action: { kind: 'heal', target: wounded } };
    }
  }

  let best = null;
  for (const hero of heroes) {
    for (const tile of reach.values()) {
      const hillBonus = terrainAt(state.mission, tile.x, tile.y).name === 'High rock' && pirate.range > 1 ? 1 : 0;
      if (manhattan(tile.x, tile.y, hero.x, hero.y) > pirate.range + hillBonus) continue;
      const score = scoreAttackTile(state, pirate, hero, tile);
      if (!best || score > best.score) best = { score, tile, hero };
    }
  }
  if (best) {
    const useAbility = pirate.cooldownLeft <= 0 &&
      (pirate.ability.kind === 'lunge' || pirate.ability.kind === 'slam') &&
      (best.hero.hp <= pirate.damage + 6 || pirate.key === 'captain');
    return {
      path: best.tile.path, dest: best.tile,
      action: { kind: useAbility ? 'ability-attack' : 'attack', target: best.hero },
    };
  }

  // No shot this turn: advance toward the nearest hero, ending in cover if possible.
  let bestTile = null, bestScore = -Infinity;
  for (const tile of reach.values()) {
    const nearest = Math.min(...heroes.map((h) => manhattan(tile.x, tile.y, h.x, h.y)));
    const terrain = terrainAt(state.mission, tile.x, tile.y);
    const score = -nearest * 10 + terrain.cover * 0.7 +
      (terrain.name === 'High rock' ? 12 : 0) - tile.cost * 0.4;
    if (score > bestScore) { bestScore = score; bestTile = tile; }
  }
  return { path: bestTile.path, dest: bestTile, action: { kind: 'wait' } };
}

export function pirateAtTile(state, x, y) {
  const unit = unitAt(state, x, y);
  return unit && unit.side === 'enemy' ? unit : null;
}
