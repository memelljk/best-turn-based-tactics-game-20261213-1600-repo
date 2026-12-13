// Lanternfall Tactics entry point: game state, turn flow, animations and command handling.
import { MISSIONS, terrainAt } from './terrain-maps.js';
import { HERO_CLASSES, ENEMY_CLASSES, makeUnit, resetUnitIds } from './unit-classes.js';
import { reachableTiles, enemiesInRange, alliesInRange, unitAt, manhattan, effectiveRange, tileKey } from './pathfinding.js';
import { makeRng, forecastAttack, forecastHeal, resolveAttack, resolveAreaBlast, resolveHeal } from './combat-preview.js';
import { computeDangerZone, threatAt } from './danger-zone.js';
import { recordUndoMove, canUndoMove, applyUndoMove } from './undo-move.js';
import { beginPlayerPhase, beginEnemyPhase, checkMissionEnd, livingEnemies, livingHeroes, heroesReady } from './turn-order.js';
import { planEnemyAction } from './enemy-ai.js';
import { drawBoard } from './render-board.js';
import { drawHeader, drawTurnOrderBar, drawSidePanel, drawBottomStrip, drawPhaseBanner, drawStartOverlay, drawEndOverlay, drawHelpOverlay } from './render-panels.js';
import { attachInput, tileAtPoint, buttonAtPoint } from './input-controls.js';
import * as sfx from './sound-synth.js';
import { applyShotStage } from './shot-staging.js';

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');

let state = null;
const ui = {
  selectedId: null, hoverTile: null, hoverUnit: null, inspectId: null,
  mode: 'move', cursorTile: { x: 1, y: 3 }, keyboardCursor: false,
  fastEnemy: false, muted: false, message: '', messageUntil: 0,
  moveTiles: null, attackTiles: null, abilityTiles: null, strikeTargets: [],
  pathPreview: null, preview: null, selectedUnit: null, inspectedUnit: null,
  blastCenter: null, blastDamage: 8, blastPreview: null, healPreview: null,
  dangerOn: false, dangerTiles: null, dangerThreat: null,
  undoMove: null, undoAvailable: false,
};

function createState(missionIndex, carry = null, level = 0) {
  resetUnitIds();
  const mission = MISSIONS[missionIndex];
  const units = [];
  HERO_CLASSES.forEach((heroClass, i) => {
    const [x, y] = mission.heroes[i];
    const unit = makeUnit(heroClass, 'hero', x, y, level);
    if (carry && carry[i]) {
      const healedFrac = Math.min(1, carry[i].hpFrac + 0.5);
      unit.hp = Math.max(1, Math.round(unit.maxHp * healedFrac));
      if (!carry[i].alive) unit.hp = Math.round(unit.maxHp * 0.6);
    }
    units.push(unit);
  });
  for (const [key, x, y] of mission.enemies) {
    units.push(makeUnit(ENEMY_CLASSES[key], 'enemy', x, y, 0));
  }
  return {
    mission, missionIndex, level, units,
    phase: 'player', turn: 0, screen: 'start',
    log: [`${mission.title}`, mission.objective],
    fx: [], banner: null, activeEnemyId: null,
    rng: makeRng(seed * 7919 + missionIndex * 104729),
    piratesSunk: 0, busy: false, shotMode: Boolean(shotName),
  };
}

function startMission(missionIndex, carry = null, level = 0) {
  state = createState(missionIndex, carry, level);
  state.screen = 'playing';
  beginPlayerPhase(state);
  ui.mode = 'move';
  ui.inspectId = null;
  ui.dangerOn = false;
  ui.undoMove = null;
  selectHero(heroesReady(state)[0]);
  showBanner(`MISSION ${state.mission.id}`, 'rgba(13,42,61,0.92)');
}

function selectedUnit() {
  return state.units.find((u) => u.id === ui.selectedId && u.alive) || null;
}

function selectHero(unit) {
  if (!unit) { ui.selectedId = null; return; }
  ui.selectedId = unit.id;
  ui.inspectId = null;
  ui.mode = 'move';
  ui.cursorTile = { x: unit.x, y: unit.y };
  sfx.playSelect();
}

function showBanner(text, color) {
  state.banner = { text, color, t: 1.6 };
}

function setMessage(text) {
  ui.message = text;
  ui.messageUntil = performance.now() + 2600;
}

const wait = (ms) => new Promise((resolve) => {
  if (state.shotMode) return resolve();
  setTimeout(resolve, ui.fastEnemy && state.phase === 'enemy' ? ms / 3 : ms);
});

function tweenDraw(unit, toX, toY, ms) {
  return new Promise((resolve) => {
    if (state.shotMode) { unit.drawX = toX; unit.drawY = toY; return resolve(); }
    const fromX = unit.drawX, fromY = unit.drawY;
    const started = performance.now();
    const duration = ui.fastEnemy && state.phase === 'enemy' ? ms / 3 : ms;
    function step(now) {
      const p = Math.min(1, (now - started) / duration);
      const eased = p * p * (3 - 2 * p);
      unit.drawX = fromX + (toX - fromX) * eased;
      unit.drawY = fromY + (toY - fromY) * eased;
      if (p < 1) requestAnimationFrame(step);
      else resolve();
    }
    requestAnimationFrame(step);
  });
}

async function animatePath(unit, path) {
  for (const stepTile of path.slice(1)) {
    sfx.playStep();
    await tweenDraw(unit, stepTile.x, stepTile.y, 150);
  }
  unit.x = path[path.length - 1].x;
  unit.y = path[path.length - 1].y;
  unit.drawX = unit.x;
  unit.drawY = unit.y;
}

function spawnEventEffects(events) {
  for (const event of events) {
    const unit = event.unit;
    if (event.type === 'damage') {
      state.fx.push({
        kind: 'floater', x: unit.x, y: unit.y, t: 1.15,
        text: `-${event.amount}${event.label ? ' ' + event.label : ''}`,
        color: event.label === 'CRIT' ? '#ffd24d' : '#ff6b5c',
        big: event.label === 'CRIT',
      });
      state.fx.push({ kind: 'burst', x: unit.x, y: unit.y, t: 0.55, color: '#ffb3a3', radius: 42 });
    } else if (event.type === 'miss') {
      state.fx.push({ kind: 'floater', x: unit.x, y: unit.y, t: 1.15, text: 'MISS', color: '#cfe8f2' });
    } else if (event.type === 'heal') {
      state.fx.push({ kind: 'floater', x: unit.x, y: unit.y, t: 1.15, text: `+${event.amount} HP`, color: '#58d977' });
      state.fx.push({ kind: 'burst', x: unit.x, y: unit.y, t: 0.7, color: '#58d977', radius: 40 });
    } else if (event.type === 'shield') {
      state.fx.push({ kind: 'floater', x: unit.x, y: unit.y, t: 1, text: `⛨ -${event.amount}`, color: '#9fd8ff' });
    } else if (event.type === 'death') {
      state.fx.push({ kind: 'burst', x: unit.x, y: unit.y, t: 0.8, color: '#ffffff', radius: 56 });
      state.fx.push({ kind: 'floater', x: unit.x, y: unit.y, t: 1.3, text: 'DOWN!', color: '#ffffff', big: true });
      if (unit.side === 'enemy') state.piratesSunk += 1;
      if (unit.key === 'captain') unit.fallenShown = true;
      sfx.playDeath();
    }
  }
}

async function performAttack(attacker, defender, options = {}) {
  const distance = manhattan(attacker.x, attacker.y, defender.x, defender.y);
  if (distance > 1) {
    state.fx.push({
      kind: 'projectile', fromX: attacker.x, fromY: attacker.y,
      toX: defender.x, toY: defender.y, t: 0.42,
      color: attacker.side === 'hero' ? '#ffd24d' : '#c9a6ff', radius: 5,
    });
    await wait(300);
  } else {
    attacker.lungeX = Math.sign(defender.x - attacker.x) * 20;
    attacker.lungeY = Math.sign(defender.y - attacker.y) * 14;
    await wait(170);
    attacker.lungeX = 0;
    attacker.lungeY = 0;
  }
  const result = resolveAttack(state, attacker, defender, options);
  spawnEventEffects(result.events);
  if (result.hit) { if (result.crit) sfx.playCrit(); else sfx.playHit(); }
  else sfx.playMiss();
  defender.drawX = defender.x;
  defender.drawY = defender.y;
  await wait(430);
  return result;
}

function finishHeroActivation(hero) {
  hero.hasActed = true;
  if (ui.undoMove && ui.undoMove.heroId === hero.id) ui.undoMove = null;
  ui.mode = 'move';
  if (checkEnd()) return;
  const next = heroesReady(state)[0];
  if (next) selectHero(next);
  else setMessage('All heroes done — END TURN when ready');
}

function checkEnd() {
  const end = checkMissionEnd(state);
  if (!end) return false;
  state.screen = end;
  state.activeEnemyId = null;
  if (end === 'victory') { sfx.playVictory(); state.log.push('Victory — the lantern burns on!'); }
  else { sfx.playDefeat(); state.log.push('Defeat — the fog takes the isle.'); }
  return true;
}

async function heroAttack(hero, target, options = {}) {
  if (state.busy) return;
  // Attacking commits the move: no undo past this point.
  if (ui.undoMove && ui.undoMove.heroId === hero.id) ui.undoMove = null;
  state.busy = true;
  await performAttack(hero, target, options);
  state.busy = false;
  finishHeroActivation(hero);
}

async function heroMove(hero, entry) {
  if (state.busy) return;
  state.busy = true;
  // Remember where the hero started: UNDO MOVE (U) restores it, with full
  // movement, any time before the hero attacks, uses an ability or waits.
  ui.undoMove = recordUndoMove(hero);
  await animatePath(hero, entry.path);
  hero.hasMoved = true;
  state.log.push(`${hero.name} moves to ${terrainAt(state.mission, hero.x, hero.y).name}.`);
  state.busy = false;
  if (enemiesInRange(state, hero).length === 0 && hero.cooldownLeft > 0)
    setMessage(`${hero.name}: no target in range — WAIT, UNDO (U) or END TURN`);
  else setMessage(`${hero.name}: strike a bracketed pirate, or UNDO MOVE (U)`);
}

function undoSelectedMove() {
  const hero = selectedUnit();
  if (state.busy || state.phase !== 'player' || state.screen !== 'playing') return;
  if (!canUndoMove(state, ui.undoMove, hero)) {
    setMessage('Nothing to undo — undo works after moving, before acting');
    return;
  }
  applyUndoMove(state, ui.undoMove, hero);
  ui.undoMove = null;
  ui.mode = 'move';
  ui.cursorTile = { x: hero.x, y: hero.y };
  state.log.push(`${hero.name} steps back — move undone, full movement restored.`);
  setMessage(`${hero.name} back at start — move again`);
  sfx.playSelect();
}

function toggleDangerZone() {
  ui.dangerOn = !ui.dangerOn;
  if (ui.dangerOn) {
    const tiles = computeDangerZone(state).size;
    state.log.push(`Danger zone ON — ${tiles} tiles pirates can attack next turn.`);
    setMessage('Danger zone: hatched tiles are pirate reach (D to hide)');
  } else {
    state.log.push('Danger zone OFF.');
    setMessage('Danger zone hidden');
  }
  sfx.playSelect();
}

async function useAbility(hero, targetTile, targetUnit) {
  if (state.busy || hero.cooldownLeft > 0 || hero.hasActed) return;
  const ability = hero.ability;
  // Using an ability (including Kip's dash) commits the move: no undo.
  if (ui.undoMove && ui.undoMove.heroId === hero.id) ui.undoMove = null;
  state.busy = true;
  ui.mode = 'move';
  if (ability.kind === 'shield') {
    const allies = alliesInRange(state, hero, 1);
    for (const ally of allies) {
      ally.shield += 7;
      state.fx.push({ kind: 'burst', x: ally.x, y: ally.y, t: 0.8, color: '#6ec8ff', radius: 44 });
      state.fx.push({ kind: 'floater', x: ally.x, y: ally.y, t: 1.1, text: '⛨ +7', color: '#9fd8ff' });
    }
    state.log.push(`Bram's Shieldwall: ${allies.map((a) => a.name).join(', ')} gain 7 shield.`);
    sfx.playShield();
    await wait(480);
  } else if (ability.kind === 'heal' && targetUnit) {
    const { events } = resolveHeal(state, hero, targetUnit, 13);
    spawnEventEffects(events);
    sfx.playHeal();
    await wait(480);
  } else if (ability.kind === 'longshot' && targetUnit) {
    hero.cooldownLeft = ability.cooldown + 1;
    state.busy = false;
    await heroAttack(hero, targetUnit, {
      damageDelta: 5, accuracyDelta: -10, accuracyNote: 'longshot aim -10%',
    });
    return;
  } else if (ability.kind === 'aoe' && targetTile) {
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++)
        state.fx.push({ kind: 'tileflash', x: targetTile.x + dx, y: targetTile.y + dy, t: 0.9, color: '#ff9a3d' });
    state.fx.push({ kind: 'burst', x: targetTile.x, y: targetTile.y, t: 0.8, color: '#ffd24d', radius: 108 });
    sfx.playBlast();
    await wait(320);
    const { events } = resolveAreaBlast(state, hero, targetTile.x, targetTile.y);
    spawnEventEffects(events);
    await wait(520);
  } else if (ability.kind === 'dash' && targetTile) {
    const reach = reachableTiles(state, hero, ability.range);
    const entry = reach.get(tileKey(targetTile.x, targetTile.y));
    if (entry) {
      await animatePath(hero, entry.path);
      state.log.push(`Kip slips through the reef — Slipstream dash!`);
      hero.hasMoved = true;
    }
    hero.cooldownLeft = ability.cooldown + 1;
    state.busy = false;
    setMessage('Kip dashed — now strike!');
    return;
  }
  hero.cooldownLeft = ability.cooldown + 1;
  state.busy = false;
  finishHeroActivation(hero);
}

async function runEnemyPhase() {
  state.busy = true;
  beginEnemyPhase(state);
  showBanner('PIRATE TURN', 'rgba(96,32,28,0.94)');
  sfx.playTurn();
  await wait(750);
  const pirates = livingEnemies(state).sort((a, b) => b.speed - a.speed || a.id - b.id);
  for (const pirate of pirates) {
    if (!pirate.alive || state.screen !== 'playing') continue;
    state.activeEnemyId = pirate.id;
    ui.inspectId = pirate.id;
    const plan = planEnemyAction(state, pirate);
    if (plan.path.length > 1) await animatePath(pirate, plan.path);
    pirate.hasMoved = true;
    if (plan.action.kind === 'attack' || plan.action.kind === 'ability-attack') {
      const target = plan.action.target;
      if (target.alive) {
        let options = {};
        if (plan.action.kind === 'ability-attack') {
          pirate.cooldownLeft = pirate.ability.cooldown + 1;
          options = pirate.ability.kind === 'slam'
            ? { damageDelta: 3, knockback: true }
            : { damageDelta: pirate.key === 'captain' ? 5 : 4 };
          state.log.push(`${pirate.name} uses ${pirate.ability.name}!`);
        }
        await performAttack(pirate, target, options);
      }
    } else if (plan.action.kind === 'heal') {
      pirate.cooldownLeft = pirate.ability.cooldown + 1;
      const { events } = resolveHeal(state, pirate, plan.action.target, 10);
      spawnEventEffects(events);
      sfx.playHeal();
      await wait(460);
    } else {
      state.log.push(`${pirate.name} advances through the fog.`);
      await wait(240);
    }
    pirate.hasActed = true;
    if (checkEnd()) { state.busy = false; return; }
    await wait(190);
  }
  state.activeEnemyId = null;
  ui.inspectId = null;
  beginPlayerPhase(state);
  showBanner(`YOUR TURN · ${state.turn}`, 'rgba(20,74,44,0.94)');
  sfx.playTurn();
  state.busy = false;
  selectHero(heroesReady(state)[0]);
}

async function endTurn() {
  if (state.busy || state.phase !== 'player' || state.screen !== 'playing') return;
  ui.mode = 'move';
  ui.undoMove = null;
  const seizeEnd = checkMissionEnd(state, { endOfPlayerPhase: true });
  if (seizeEnd === 'victory') { checkEnd(); if (state.screen === 'playing') { state.screen = 'victory'; sfx.playVictory(); } return; }
  await runEnemyPhase();
}

function refreshDerived() {
  const selected = selectedUnit();
  ui.selectedUnit = selected;
  const inspected = state.units.find((u) => u.id === ui.inspectId && u.alive) || null;
  ui.hoverUnit = ui.hoverTile ? unitAt(state, ui.hoverTile.x, ui.hoverTile.y) : null;

  ui.moveTiles = null;
  ui.attackTiles = null;
  ui.abilityTiles = null;
  ui.strikeTargets = [];
  ui.pathPreview = null;
  ui.preview = null;
  ui.blastCenter = null;
  ui.blastPreview = null;
  ui.healPreview = null;
  // Danger zone is derived from live pirate positions, so it stays true
  // as heroes move, pirates fall, or the phase changes.
  ui.dangerTiles = ui.dangerOn ? computeDangerZone(state) : null;
  ui.dangerThreat = ui.dangerOn ? threatAt(ui.dangerTiles, ui.hoverTile) : null;
  ui.undoAvailable = state.phase === 'player' && state.screen === 'playing' &&
    canUndoMove(state, ui.undoMove, selected);

  const heroReady = selected && state.phase === 'player' && state.screen === 'playing' && !selected.hasActed;
  if (heroReady && ui.mode === 'move') {
    if (!selected.hasMoved) ui.moveTiles = reachableTiles(state, selected);
    const range = effectiveRange(state, selected);
    ui.attackTiles = [];
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 11; x++)
        if (manhattan(selected.x, selected.y, x, y) <= range && manhattan(selected.x, selected.y, x, y) > 0)
          ui.attackTiles.push({ x, y });
    ui.strikeTargets = enemiesInRange(state, selected);
    if (ui.hoverTile && ui.moveTiles) {
      const entry = ui.moveTiles.get(tileKey(ui.hoverTile.x, ui.hoverTile.y));
      if (entry && entry.cost > 0) ui.pathPreview = entry.path;
    }
  }
  if (heroReady && ui.mode === 'ability') {
    const ability = selected.ability;
    if (ability.kind === 'aoe') {
      ui.abilityTiles = [];
      const center = ui.hoverTile || { x: selected.x + 3, y: selected.y };
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          ui.abilityTiles.push({ x: center.x + dx, y: center.y + dy });
      ui.strikeTargets = livingEnemies(state).filter((e) =>
        Math.abs(e.x - center.x) <= 1 && Math.abs(e.y - center.y) <= 1 &&
        manhattan(selected.x, selected.y, center.x, center.y) <= ability.range);
      // Blast forecast for the board labels and side panel: fixed 8 damage,
      // exactly what resolveAreaBlast will deal to every pirate in the patch.
      ui.blastCenter = center;
      ui.blastDamage = 8;
      ui.blastPreview = {
        caster: selected,
        victims: ui.strikeTargets,
        damage: ui.blastDamage,
        inRange: manhattan(selected.x, selected.y, center.x, center.y) <= ability.range,
      };
    } else if (ability.kind === 'dash') {
      ui.moveTiles = reachableTiles(state, selected, ability.range);
      if (ui.hoverTile) {
        const entry = ui.moveTiles.get(tileKey(ui.hoverTile.x, ui.hoverTile.y));
        if (entry && entry.cost > 0) ui.pathPreview = entry.path;
      }
    } else if (ability.kind === 'heal') {
      ui.abilityTiles = alliesInRange(state, selected, ability.range)
        .map((u) => ({ x: u.x, y: u.y }));
      // Support preview: hovering an ally Mira can mend shows the exact
      // heal, HP afterwards, overheal capped at max, and cooldown after.
      if (ui.hoverUnit && ui.hoverUnit.side === 'hero' &&
          manhattan(selected.x, selected.y, ui.hoverUnit.x, ui.hoverUnit.y) <= ability.range) {
        ui.healPreview = {
          healer: selected, target: ui.hoverUnit,
          forecast: forecastHeal(selected, ui.hoverUnit, 13),
        };
      }
    } else if (ability.kind === 'longshot') {
      ui.strikeTargets = enemiesInRange(state, selected, selected.x, selected.y, ability.range);
      ui.attackTiles = [];
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 11; x++)
          if (manhattan(selected.x, selected.y, x, y) <= ability.range && manhattan(selected.x, selected.y, x, y) > 0)
            ui.attackTiles.push({ x, y });
    }
  }

  // Damage preview for the hovered pirate (or the staged preview target in screenshots).
  const previewTarget = (ui.hoverUnit && ui.hoverUnit.side === 'enemy')
    ? ui.hoverUnit
    : state.units.find((u) => u.id === ui.previewTargetId && u.alive);
  const aimingBlast = ui.mode === 'ability' && selected && selected.ability.kind === 'aoe';
  if (selected && previewTarget && state.phase === 'player' && !aimingBlast) {
    const inAbility = ui.mode === 'ability' && selected.ability.kind === 'longshot';
    const range = inAbility ? selected.ability.range : effectiveRange(state, selected);
    if (manhattan(selected.x, selected.y, previewTarget.x, previewTarget.y) <= range) {
      ui.preview = {
        attacker: selected, defender: previewTarget,
        forecast: forecastAttack(state, selected, previewTarget,
          inAbility ? { damageDelta: 5, accuracyDelta: -10, accuracyNote: 'longshot aim -10%' } : {}),
        label: inAbility ? 'LONGSHOT PREVIEW' : 'DAMAGE PREVIEW',
      };
    }
  }
  ui.inspectedUnit = (ui.preview || ui.blastPreview || ui.healPreview)
    ? selected : (inspected || ui.hoverUnit || selected);
}

function handleBoardClick(tile) {
  if (!tile || state.busy || state.screen !== 'playing' || state.phase !== 'player') return;
  ui.cursorTile = tile;
  const clicked = unitAt(state, tile.x, tile.y);
  const selected = selectedUnit();

  if (ui.mode === 'ability' && selected && !selected.hasActed) {
    const ability = selected.ability;
    if (ability.kind === 'heal' && clicked && clicked.side === 'hero' &&
        manhattan(selected.x, selected.y, clicked.x, clicked.y) <= ability.range) {
      useAbility(selected, tile, clicked); return;
    }
    if (ability.kind === 'longshot' && clicked && clicked.side === 'enemy' &&
        manhattan(selected.x, selected.y, clicked.x, clicked.y) <= ability.range) {
      useAbility(selected, tile, clicked); return;
    }
    if (ability.kind === 'aoe' &&
        manhattan(selected.x, selected.y, tile.x, tile.y) <= ability.range) {
      useAbility(selected, tile, clicked); return;
    }
    if (ability.kind === 'dash') {
      const reach = reachableTiles(state, selected, ability.range);
      if (reach.has(tileKey(tile.x, tile.y))) { useAbility(selected, tile, clicked); return; }
    }
    setMessage('Pick a highlighted target, or Esc to cancel');
    return;
  }

  if (clicked && clicked.side === 'hero') { selectHero(clicked); return; }
  if (clicked && clicked.side === 'enemy') {
    if (selected && !selected.hasActed &&
        manhattan(selected.x, selected.y, clicked.x, clicked.y) <= effectiveRange(state, selected)) {
      heroAttack(selected, clicked);
    } else {
      ui.inspectId = clicked.id;
      setMessage(selected
        ? `${clicked.name} is out of ${selected.name}'s range — move closer (blue tiles)`
        : `${clicked.name}: HP ${clicked.hp}, damage ${clicked.damage}`);
      sfx.playSelect();
    }
    return;
  }
  if (selected && !selected.hasActed && !selected.hasMoved) {
    const reach = reachableTiles(state, selected);
    const entry = reach.get(tileKey(tile.x, tile.y));
    if (entry && entry.cost > 0) { heroMove(selected, entry); return; }
  }
  ui.inspectId = null;
}

function handleClick(point) {
  if (state.screen === 'help') { state.screen = state.helpReturn || 'playing'; return; }
  const headerButton = buttonAtPoint(point, ['mute', 'help', 'restart']);
  if (headerButton === 'mute') { toggleMute(); return; }
  if (headerButton === 'help') { state.helpReturn = state.screen; state.screen = 'help'; return; }
  if (headerButton === 'restart') { startMission(state.missionIndex); return; }

  if (state.screen === 'start') {
    if (buttonAtPoint(point, ['startPrimary'])) startMission(state.missionIndex);
    return;
  }
  if (state.screen === 'victory' || state.screen === 'defeat') {
    if (buttonAtPoint(point, ['overlayPrimary'])) {
      if (state.screen === 'victory' && state.missionIndex < MISSIONS.length - 1) {
        // NEXT MISSION, heroes carried over patched up.
        const carry = state.units.filter((u) => u.side === 'hero')
          .map((u) => ({ hpFrac: u.hp / u.maxHp, alive: u.alive }));
        startMission(state.missionIndex + 1, carry, state.level + 1);
      } else {
        // REPLAY / RETRY this same mission from a fresh deployment.
        startMission(state.missionIndex);
      }
    } else if (buttonAtPoint(point, ['overlaySecondary'])) {
      // BACK TO MISSION 1: a genuinely different destination.
      startMission(0);
    }
    return;
  }

  const panelButton = buttonAtPoint(point, ['ability', 'wait', 'danger', 'undo', 'endTurn']);
  if (panelButton === 'danger') { toggleDangerZone(); return; }
  if (panelButton === 'undo') { undoSelectedMove(); return; }
  if (panelButton === 'ability' && state.phase === 'player') { toggleAbility(); return; }
  if (panelButton === 'wait' && state.phase === 'player') {
    const selected = selectedUnit();
    if (selected && !selected.hasActed && !state.busy) {
      state.log.push(`${selected.name} waits, lantern raised.`);
      finishHeroActivation(selected);
    }
    return;
  }
  if (panelButton === 'endTurn') {
    if (state.phase === 'enemy') { ui.fastEnemy = !ui.fastEnemy; setMessage(ui.fastEnemy ? 'Pirate phase ×3' : 'Pirate phase ×1'); }
    else endTurn();
    return;
  }
  // The speed toggle shares the WAIT slot during the enemy phase.
  if (state.phase === 'enemy' && buttonAtPoint(point, ['speed'])) {
    ui.fastEnemy = !ui.fastEnemy;
    return;
  }
  handleBoardClick(tileAtPoint(point));
}

function toggleAbility() {
  const selected = selectedUnit();
  if (!selected || selected.hasActed || state.busy) return;
  if (ui.mode === 'ability') { ui.mode = 'move'; return; }
  if (selected.cooldownLeft > 0) {
    setMessage(`${selected.ability.name} ready in ${selected.cooldownLeft} turns`);
    return;
  }
  if (selected.ability.kind === 'shield') { useAbility(selected, null, null); return; }
  ui.mode = 'ability';
  sfx.playSelect();
  setMessage(`${selected.ability.name}: pick a highlighted target`);
}

function toggleMute() {
  ui.muted = !ui.muted;
  sfx.setMuted(ui.muted);
  setMessage(ui.muted ? 'Sound off' : 'Sound on');
}

function handleCommand(command) {
  if (command === 'help') {
    if (state.screen === 'help') state.screen = state.helpReturn || 'playing';
    else { state.helpReturn = state.screen; state.screen = 'help'; }
    return;
  }
  if (command === 'mute') { toggleMute(); return; }
  if (state.screen === 'start' && (command === 'confirm' || command === 'end-turn')) {
    startMission(state.missionIndex); return;
  }
  if ((state.screen === 'victory' || state.screen === 'defeat') && command === 'confirm') {
    handleClick({ x: 313, y: 570 }); return;
  }
  if (state.screen !== 'playing') return;
  if (command === 'danger') { toggleDangerZone(); return; }
  if (command === 'undo') { undoSelectedMove(); return; }

  if (command.startsWith('cursor-')) {
    ui.keyboardCursor = true;
    const delta = { 'cursor-up': [0, -1], 'cursor-down': [0, 1], 'cursor-left': [-1, 0], 'cursor-right': [1, 0] }[command];
    ui.cursorTile = {
      x: Math.max(0, Math.min(10, ui.cursorTile.x + delta[0])),
      y: Math.max(0, Math.min(7, ui.cursorTile.y + delta[1])),
    };
    ui.hoverTile = ui.cursorTile;
    return;
  }
  if (command === 'confirm') { handleBoardClick(ui.cursorTile); return; }
  if (command === 'cancel') {
    if (ui.mode === 'ability') ui.mode = 'move';
    else ui.inspectId = null;
    return;
  }
  if (command === 'ability') { toggleAbility(); return; }
  if (command === 'end-turn') { endTurn(); return; }
  if (command === 'next-hero') {
    const ready = heroesReady(state);
    if (!ready.length) return;
    const index = ready.findIndex((u) => u.id === ui.selectedId);
    selectHero(ready[(index + 1) % ready.length]);
    return;
  }
  if (command.startsWith('hero-')) {
    const heroes = state.units.filter((u) => u.side === 'hero' && u.alive);
    const hero = heroes[Number(command.slice(5)) - 1];
    if (hero) selectHero(hero);
  }
}

attachInput(canvas, {
  onHover(point) {
    if (!point) { ui.hoverTile = null; return; }
    ui.hoverTile = tileAtPoint(point);
    if (ui.hoverTile) ui.cursorTile = ui.hoverTile;
  },
  onClick: handleClick,
  onCommand: handleCommand,
});

// Boot: title screen for players, staged mid-battle states for screenshots.
state = createState(0);
beginPlayerPhase(state);
selectHero(state.units[0]);
if (shotName) {
  applyShotStage(shotName, {
    get state() { return state; },
    set state(value) { state = value; },
    ui, createState, selectHero, showBanner,
  });
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  if (!state.shotMode) {
    for (const fx of state.fx) fx.t -= dt;
    state.fx = state.fx.filter((fx) => fx.t > 0);
    for (const unit of state.units) if (unit.flash > 0) unit.flash = Math.max(0, unit.flash - dt * 2.4);
    if (state.banner) state.banner.t -= dt;
    if (ui.message && now > ui.messageUntil) ui.message = '';
  }
  refreshDerived();
  const time = state.shotMode ? 1200 : now;
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, '#0a2436');
  bg.addColorStop(1, '#071a28');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  drawHeader(ctx, state, ui);
  drawTurnOrderBar(ctx, state, ui, time);
  drawBoard(ctx, state, ui, time);
  drawSidePanel(ctx, state, ui, time);
  drawBottomStrip(ctx, state, ui);
  drawPhaseBanner(ctx, state);
  if (state.screen === 'start') drawStartOverlay(ctx, state, time);
  else if (state.screen === 'victory' || state.screen === 'defeat') drawEndOverlay(ctx, state, time);
  else if (state.screen === 'help') drawHelpOverlay(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for local play-testing in the browser console; the game itself never reads it.
window.__lanternfall = { get state() { return state; }, ui, startMission, endTurn };
