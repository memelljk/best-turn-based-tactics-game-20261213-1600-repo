// Undo move: after a hero moves but before it attacks, uses an ability or
// waits, the move can be taken back — hero returns to its starting tile
// with its full movement restored. Any committing action clears the record.
import { unitAt } from './pathfinding.js';

export function recordUndoMove(hero) {
  return { heroId: hero.id, x: hero.x, y: hero.y };
}

export function canUndoMove(state, undo, hero) {
  if (!undo || !hero || undo.heroId !== hero.id) return false;
  if (!hero.alive || hero.hasActed || !hero.hasMoved) return false;
  if (hero.x === undo.x && hero.y === undo.y) return false;
  // Another unit may have taken the starting tile in the meantime.
  const occupant = unitAt(state, undo.x, undo.y);
  return !occupant || occupant === hero;
}

export function applyUndoMove(state, undo, hero) {
  if (!canUndoMove(state, undo, hero)) return false;
  hero.x = undo.x;
  hero.y = undo.y;
  hero.drawX = undo.x;
  hero.drawY = undo.y;
  hero.hasMoved = false;
  return true;
}
