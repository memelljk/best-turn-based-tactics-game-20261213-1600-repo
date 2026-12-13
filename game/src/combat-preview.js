// Combat maths and resolution: hit chance from terrain, crits, shields, counters and miss reasons.
import { terrainAt } from './terrain-maps.js';
import { manhattan, effectiveRange } from './pathfinding.js';

// Deterministic seeded random so staged screenshots and replays resolve the same way.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// The forecast panel and the resolver share this one calculation, so the preview never lies.
export function forecastAttack(state, attacker, defender, options = {}) {
  const attackerTerrain = terrainAt(state.mission, attacker.x, attacker.y);
  const defenderTerrain = terrainAt(state.mission, defender.x, defender.y);
  const reasons = [];
  let hit = attacker.accuracy;
  if (options.accuracyDelta) { hit += options.accuracyDelta; reasons.push(options.accuracyNote || 'ability aim'); }
  if (defenderTerrain.cover > 0) {
    hit -= defenderTerrain.cover;
    reasons.push(`${defenderTerrain.name} cover -${defenderTerrain.cover}%`);
  }
  if (attackerTerrain.name === 'High rock') { hit += 10; reasons.push('high ground +10%'); }
  if (attackerTerrain.name === 'Tide swamp') { hit -= 8; reasons.push('footing in swamp -8%'); }
  hit = Math.max(30, Math.min(97, hit));

  let damage = attacker.damage + (options.damageDelta || 0);
  if (attackerTerrain.name === 'High rock') damage += 2;
  const critChance = 12;
  const critDamage = Math.round(damage * 1.5);

  const distance = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  const canCounter = defender.alive && distance <= effectiveRange(state, defender);
  let counter = null;
  if (canCounter) {
    let counterHit = defender.accuracy;
    if (attackerTerrain.cover > 0) counterHit -= attackerTerrain.cover;
    counter = {
      damage: Math.max(1, Math.round(defender.damage * 0.5)),
      hit: Math.max(30, Math.min(97, counterHit)),
    };
  }
  const lethal = damage >= defender.hp + defender.shield;
  // HP the defender is left on if the hit lands (shield absorbs first),
  // and whether the counterattack — which only fires if the defender
  // survives — would kill the attacker outright.
  const defenderHpAfter = Math.max(0, defender.hp - Math.max(0, damage - defender.shield));
  const counterCanKill = Boolean(
    counter && !lethal && counter.damage >= attacker.hp + attacker.shield);
  return {
    hit, damage, critChance, critDamage, reasons, counter,
    defenderTerrain: defenderTerrain.name,
    lethal, defenderHpAfter, counterCanKill,
  };
}

// Mend forecast: the same cap resolveHeal applies, shown before committing —
// how much actually lands, HP afterwards, overheal wasted at the cap, and
// the cooldown the ability will be on after casting.
export function forecastHeal(healer, target, amount = 13) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  return {
    amount: healed,
    overheal: amount - healed,
    hpAfter: target.hp + healed,
    cooldownAfter: healer.ability.cooldown,
  };
}

function applyDamage(state, target, amount, events, label) {
  let remaining = amount;
  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;
    if (absorbed > 0) events.push({ type: 'shield', unit: target, amount: absorbed });
  }
  target.hp = Math.max(0, target.hp - remaining);
  target.flash = 1;
  events.push({ type: 'damage', unit: target, amount, label });
  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    events.push({ type: 'death', unit: target });
  }
}

// Resolve one attack (and a possible counter). Returns events for animation, sound and the log.
export function resolveAttack(state, attacker, defender, options = {}) {
  const forecast = forecastAttack(state, attacker, defender, options);
  const events = [];
  const roll = Math.floor(state.rng() * 100) + 1;
  if (roll > forecast.hit) {
    const why = forecast.reasons.length ? ` (${forecast.reasons.join(', ')})` : '';
    events.push({ type: 'miss', unit: defender, attacker });
    state.log.push(`${attacker.name} misses ${defender.name} — rolled ${roll} vs ${forecast.hit}%${why}.`);
    return { forecast, events, hit: false };
  }
  const crit = state.rng() * 100 < forecast.critChance;
  const damage = crit ? forecast.critDamage : forecast.damage;
  applyDamage(state, defender, damage, events, crit ? 'CRIT' : '');
  state.log.push(
    `${attacker.name} hits ${defender.name} for ${damage}${crit ? ' CRITICAL' : ''}` +
    (defender.alive ? ` (${defender.hp} HP left).` : ' — down!'));
  if (options.knockback && defender.alive) {
    const dx = Math.sign(defender.x - attacker.x), dy = Math.sign(defender.y - attacker.y);
    const nx = defender.x + dx, ny = defender.y + dy;
    const blocked = state.units.some((u) => u.alive && u.x === nx && u.y === ny);
    if (!blocked && terrainAt(state.mission, nx, ny).passable) {
      defender.x = nx; defender.y = ny;
      events.push({ type: 'knockback', unit: defender });
      state.log.push(`${defender.name} is knocked back a tile.`);
    }
  }
  if (forecast.counter && defender.alive && attacker.alive) {
    const counterRoll = Math.floor(state.rng() * 100) + 1;
    if (counterRoll <= forecast.counter.hit) {
      applyDamage(state, attacker, forecast.counter.damage, events, 'counter');
      state.log.push(`${defender.name} counters ${attacker.name} for ${forecast.counter.damage}.`);
    } else {
      events.push({ type: 'miss', unit: attacker, attacker: defender });
      state.log.push(`${defender.name}'s counterattack misses (rolled ${counterRoll} vs ${forecast.counter.hit}%).`);
    }
  }
  return { forecast, events, hit: true, crit };
}

export function resolveAreaBlast(state, caster, centerX, centerY) {
  const events = [];
  const victims = state.units.filter((u) =>
    u.alive && u.side !== caster.side &&
    Math.abs(u.x - centerX) <= 1 && Math.abs(u.y - centerY) <= 1);
  for (const victim of victims) applyDamage(state, victim, 8, events, 'Starfall');
  state.log.push(victims.length
    ? `Orin's Starfall blasts ${victims.map((v) => v.name).join(', ')} for 8.`
    : 'Starfall scorches empty ground.');
  return { events, victims };
}

export function resolveHeal(state, healer, target, amount) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  state.log.push(`${healer.name} mends ${target.name} for ${healed} HP (${target.hp}/${target.maxHp}).`);
  return { events: [{ type: 'heal', unit: target, amount: healed }], healed };
}
