// Turn structure: heroes act in any order, then pirates act fastest-first; the bar always shows who is next.

// The initiative bar order: the acting side first (fastest first), then the waiting side.
export function initiativeOrder(state) {
  const bySpeed = (a, b) => b.speed - a.speed || a.id - b.id;
  const heroes = state.units.filter((u) => u.side === 'hero').sort(bySpeed);
  const pirates = state.units.filter((u) => u.side === 'enemy').sort(bySpeed);
  return state.phase === 'enemy' ? [...pirates, ...heroes] : [...heroes, ...pirates];
}

export function livingHeroes(state) {
  return state.units.filter((u) => u.alive && u.side === 'hero');
}

export function livingEnemies(state) {
  return state.units.filter((u) => u.alive && u.side === 'enemy');
}

export function heroesReady(state) {
  return livingHeroes(state).filter((u) => !u.hasActed);
}

export function beginPlayerPhase(state) {
  state.phase = 'player';
  state.turn += 1;
  for (const unit of state.units) {
    unit.hasMoved = false;
    unit.hasActed = false;
    if (unit.cooldownLeft > 0) unit.cooldownLeft -= 1;
  }
  state.log.push(`— Turn ${state.turn}: lantern-keepers to move. —`);
}

export function beginEnemyPhase(state) {
  state.phase = 'enemy';
  for (const unit of livingEnemies(state)) {
    unit.hasMoved = false;
    unit.hasActed = false;
  }
  state.log.push('— Fog-pirates surge through the mist… —');
}

// Returns 'victory', 'defeat' or null for the mission objective being checked.
export function checkMissionEnd(state, { endOfPlayerPhase = false } = {}) {
  if (livingHeroes(state).length === 0) return 'defeat';
  const kind = state.mission.objectiveKind;
  if (kind === 'rout' && livingEnemies(state).length === 0) return 'victory';
  if (kind === 'captain' && !state.units.some((u) => u.key === 'captain' && u.alive)) return 'victory';
  if (kind === 'seize') {
    if (livingEnemies(state).length === 0) return 'victory';
    if (endOfPlayerPhase) {
      const holder = livingHeroes(state).find((u) =>
        state.mission.map[u.y][u.x] === 'B');
      if (holder) {
        state.log.push(`${holder.name} lights the bastion lantern — the fog breaks!`);
        return 'victory';
      }
    }
  }
  return null;
}

export function missionStars(state) {
  const heroesStanding = livingHeroes(state).length;
  let stars = 1;
  if (state.turn <= state.mission.parTurns + 2) stars += 1;
  if (heroesStanding >= 4 && state.turn <= state.mission.parTurns) stars += 1;
  return Math.min(3, stars);
}
