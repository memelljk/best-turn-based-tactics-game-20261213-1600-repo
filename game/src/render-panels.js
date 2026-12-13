// Screen furniture: header, initiative bar, unit/preview panels, buttons, log, legend and overlays.
import { BOARD_X, BOARD_Y, BOARD_W, BOARD_H, roundRect, drawUnitFigure } from './render-board.js';
import { initiativeOrder, livingEnemies, livingHeroes, missionStars } from './turn-order.js';
import { terrainAt } from './terrain-maps.js';

export const PANEL_X = 846;
export const PANEL_W = 418;

export function buttonRects() {
  return {
    mute: { x: 1058, y: 10, w: 78, h: 38 },
    help: { x: 1142, y: 10, w: 62, h: 38 },
    restart: { x: 1212, y: 10, w: 56, h: 38 },
    ability: { x: PANEL_X, y: 508, w: 252, h: 46 },
    wait: { x: PANEL_X + 262, y: 508, w: 156, h: 46 },
    endTurn: { x: PANEL_X, y: 562, w: PANEL_W, h: 54 },
    speed: { x: PANEL_X + 262, y: 508, w: 156, h: 46 },
    overlayPrimary: { x: 470, y: 560, w: 340, h: 62 },
    overlaySecondary: { x: 470, y: 632, w: 340, h: 46 },
  };
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 3) {
  const words = String(text).split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = trial;
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y + lines * lineHeight); lines++; }
  return lines;
}

function panelBox(ctx, x, y, w, h, fill = 'rgba(13,32,44,0.92)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,120,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawButton(ctx, rect, label, sublabel, enabled, accent = '#e4572e') {
  ctx.fillStyle = enabled ? accent : 'rgba(70,84,94,0.85)';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  ctx.strokeStyle = enabled ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = enabled ? '#ffffff' : 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'center';
  if (sublabel) {
    ctx.font = '900 19px Trebuchet MS, sans-serif';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + 24);
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.fillText(sublabel, rect.x + rect.w / 2, rect.y + 40);
  } else {
    ctx.font = '900 19px Trebuchet MS, sans-serif';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 7);
  }
}

export function drawHeader(ctx, state, ui) {
  const grad = ctx.createLinearGradient(0, 0, 1280, 58);
  grad.addColorStop(0, '#0d2a3d');
  grad.addColorStop(1, '#123a4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 58);
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.arc(30, 29, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5416';
  ctx.fillRect(24, 14, 12, 5);
  ctx.fillRect(24, 39, 12, 5);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px Trebuchet MS, sans-serif';
  ctx.fillText('LANTERNFALL TACTICS', 54, 38);
  ctx.fillStyle = '#a8d4e6';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  ctx.fillText(state.mission.title, 430, 37);
  const buttons = buttonRects();
  drawButton(ctx, buttons.mute, ui.muted ? 'MUTE' : 'SOUND', null, true, '#2b5a73');
  drawButton(ctx, buttons.help, 'HELP', null, true, '#2b5a73');
  drawButton(ctx, buttons.restart, '↻', null, true, '#2b5a73');
  ctx.fillStyle = state.phase === 'player' ? '#58d977' : '#ff8a5c';
  ctx.font = '900 17px Trebuchet MS, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(state.phase === 'player' ? '● YOUR TURN' : '● PIRATE TURN', 1046, 37);
}

// Initiative chips: acting side first, fastest first; selected/active ringed, spent units ticked.
export function drawTurnOrderBar(ctx, state, ui, time) {
  panelBox(ctx, 16, 64, 1248, 56, 'rgba(10,26,38,0.92)');
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 14px Trebuchet MS, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('TURN', 28, 88);
  ctx.fillText('ORDER ▶', 28, 107);
  const order = initiativeOrder(state);
  const areaX = 104, areaW = 1248 - 96;
  const chipW = Math.min(106, (areaW - (order.length - 1) * 6) / order.length);
  order.forEach((unit, i) => {
    const x = areaX + i * (chipW + 6), y = 70, h = 44;
    const isSelected = ui.selectedId === unit.id;
    const isActive = state.activeEnemyId === unit.id;
    const waiting = (state.phase === 'player') !== (unit.side === 'hero');
    ctx.globalAlpha = !unit.alive ? 0.38 : waiting ? 0.62 : 1;
    ctx.fillStyle = unit.side === 'hero' ? 'rgba(38,74,52,0.95)' : 'rgba(84,42,46,0.95)';
    roundRect(ctx, x, y, chipW, h, 8);
    ctx.fill();
    ctx.strokeStyle = isSelected || isActive ? '#ffffff' : unit.side === 'hero' ? '#ffd24d' : '#ff7a6b';
    ctx.lineWidth = isSelected || isActive ? 3.5 : 1.8;
    ctx.stroke();
    drawUnitFigure(ctx, unit, x + 19, y + 24, 0.46, time);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12.5px Trebuchet MS, sans-serif';
    const shortName = unit.name.replace('Fog ', '').replace('Mist ', '')
      .replace('Harbour ', '').replace('Captain ', 'Capt. ');
    ctx.fillText(shortName, x + 36, y + 18, chipW - 40);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x + 36, y + 24, chipW - 42, 7);
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58d977' : frac > 0.28 ? '#ffb347' : '#ff5a4d';
    ctx.fillRect(x + 36, y + 24, (chipW - 42) * frac, 7);
    ctx.fillStyle = '#d8ecf4';
    ctx.font = 'bold 10.5px Trebuchet MS, sans-serif';
    ctx.fillText(`${unit.hp}HP · SPD${unit.speed}`, x + 36, y + 42, chipW - 40);
    if (!unit.alive) {
      ctx.fillStyle = '#ff5a4d';
      ctx.font = '900 24px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✕', x + chipW / 2, y + 32);
    } else if (unit.hasActed && !waiting) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 16px Trebuchet MS, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('✓', x + chipW - 5, y + 17);
    }
    ctx.globalAlpha = 1;
  });
}

function statCell(ctx, x, y, label, value) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, x, y, 76, 44, 7);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fc6d8';
  ctx.font = '900 11px Trebuchet MS, sans-serif';
  ctx.fillText(label, x + 38, y + 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 21px Trebuchet MS, sans-serif';
  ctx.fillText(String(value), x + 38, y + 38);
}

export function drawSidePanel(ctx, state, ui, time) {
  const x = PANEL_X;
  // Objective strip
  panelBox(ctx, x, BOARD_Y, PANEL_W, 66);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 15px Trebuchet MS, sans-serif';
  ctx.fillText(`OBJECTIVE · TURN ${state.turn}`, x + 14, BOARD_Y + 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  wrapText(ctx, state.mission.objective, x + 14, BOARD_Y + 43, 268, 17, 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = '900 30px Trebuchet MS, sans-serif';
  ctx.fillText(String(livingEnemies(state).length), x + PANEL_W - 48, BOARD_Y + 34);
  ctx.fillStyle = '#d8ecf4';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.fillText('PIRATES LEFT', x + PANEL_W - 48, BOARD_Y + 52);
  ctx.fillStyle = '#8fe6a8';
  ctx.font = '900 22px Trebuchet MS, sans-serif';
  ctx.fillText(`${livingHeroes(state).length}/5`, x + PANEL_W - 128, BOARD_Y + 34);
  ctx.fillStyle = '#d8ecf4';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.fillText('HEROES', x + PANEL_W - 128, BOARD_Y + 52);

  // Selected / inspected unit card
  const unit = ui.inspectedUnit;
  panelBox(ctx, x, 202, PANEL_W, 164);
  if (unit) {
    ctx.fillStyle = unit.color;
    roundRect(ctx, x + 10, 212, 84, 96, 10);
    ctx.fill();
    drawUnitFigure(ctx, unit, x + 52, 266, 1.25, time);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px Trebuchet MS, sans-serif';
    ctx.fillText(unit.name, x + 106, 234);
    ctx.fillStyle = '#ffd24d';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.fillText(`${unit.title} · ${unit.role}`, x + 106, 255);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x + 106, 264, 196, 18, 5);
    ctx.fill();
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58d977' : frac > 0.28 ? '#ffb347' : '#ff5a4d';
    if (frac > 0) { roundRect(ctx, x + 106, 264, 196 * frac, 18, 5); ctx.fill(); }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${unit.hp} / ${unit.maxHp}${unit.shield ? `  ⛨ ${unit.shield}` : ''}`, x + 204, 278);
    statCell(ctx, x + 106, 290, 'MOVE', unit.move);
    statCell(ctx, x + 188, 290, 'RANGE', unit.range);
    statCell(ctx, x + 270, 290, 'DAMAGE', unit.damage);
    // Ability line under the portrait
    ctx.textAlign = 'left';
    ctx.fillStyle = unit.cooldownLeft > 0 ? '#8aa4b2' : '#8fe6a8';
    ctx.font = '900 16px Trebuchet MS, sans-serif';
    ctx.fillText(`★ ${unit.ability.name}${unit.cooldownLeft > 0 ? ` (ready in ${unit.cooldownLeft})` : ' — READY'}`, x + 14, 344);
    ctx.fillStyle = '#d8ecf4';
    ctx.font = '14px Trebuchet MS, sans-serif';
    wrapText(ctx, unit.ability.text, x + 14, 361, PANEL_W - 28, 16, 1);
    if (unit.side === 'hero' && state.phase === 'player') {
      ctx.textAlign = 'right';
      ctx.fillStyle = unit.hasActed ? '#8aa4b2' : '#58d977';
      ctx.font = '900 14px Trebuchet MS, sans-serif';
      ctx.fillText(unit.hasActed ? 'DONE ✓' : unit.hasMoved ? 'MOVED — ATTACK!' : 'READY', x + PANEL_W - 14, 234);
    }
  }

  // Damage forecast / hover readout
  panelBox(ctx, x, 374, PANEL_W, 126, ui.preview ? 'rgba(66,26,24,0.95)' : 'rgba(13,32,44,0.92)');
  ctx.textAlign = 'left';
  if (ui.preview) {
    const { attacker, defender, forecast, label } = ui.preview;
    ctx.fillStyle = '#ffb3a3';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText(label || 'DAMAGE PREVIEW', x + 14, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px Trebuchet MS, sans-serif';
    ctx.fillText(`${attacker.name}  →  ${defender.name}`, x + 14, 412);
    ctx.font = '900 40px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd24d';
    ctx.fillText(`${forecast.damage}`, x + 14, 456);
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    ctx.fillText('DAMAGE', x + 16, 472);
    ctx.font = '900 40px Trebuchet MS, sans-serif';
    ctx.fillStyle = forecast.hit >= 75 ? '#58d977' : forecast.hit >= 55 ? '#ffb347' : '#ff7a6b';
    ctx.fillText(`${forecast.hit}%`, x + 118, 456);
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    ctx.fillText('HIT CHANCE', x + 120, 472);
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Crit ${forecast.critChance}% → ${forecast.critDamage}`, x + 238, 430);
    ctx.fillStyle = forecast.counter ? '#ffb3a3' : '#8fe6a8';
    ctx.fillText(forecast.counter
      ? `Counter: ${forecast.counter.damage} dmg · ${forecast.counter.hit}%`
      : 'No counterattack', x + 238, 452);
    if (forecast.lethal) {
      ctx.fillStyle = '#ff5a4d';
      ctx.font = '900 16px Trebuchet MS, sans-serif';
      ctx.fillText('☠ LETHAL!', x + 238, 474);
    }
    ctx.fillStyle = '#a8d4e6';
    ctx.font = '13px Trebuchet MS, sans-serif';
    const why = forecast.reasons.length ? forecast.reasons.join(' · ') : 'clear shot, no cover';
    wrapText(ctx, `Why: ${why} · target on ${forecast.defenderTerrain}`, x + 14, 492, PANEL_W - 28, 15, 1);
  } else if (ui.hoverUnit) {
    const u = ui.hoverUnit;
    ctx.fillStyle = '#ffd24d';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText('SCOUTING', x + 14, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Trebuchet MS, sans-serif';
    ctx.fillText(`${u.name} — ${u.title}`, x + 14, 414);
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    const terrain = terrainAt(state.mission, u.x, u.y);
    wrapText(ctx,
      `HP ${u.hp}/${u.maxHp} · Move ${u.move} · Range ${u.range} · Damage ${u.damage} · ` +
      `standing on ${terrain.name} (${terrain.note}). Ability: ${u.ability.name}.`,
      x + 14, 440, PANEL_W - 28, 20, 3);
  } else {
    ctx.fillStyle = '#ffd24d';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText('HOW TO COMMAND', x + 14, 386);
    ctx.fillStyle = '#e8f4f8';
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    const lines = [
      '1 · Click a hero — blue tiles = move, red = strike range.',
      '2 · Hover a pirate in range to preview damage & counter.',
      '3 · Click the pirate to attack, or ★ ability, then a target.',
      'Forest & bastion give cover. Hills add range and damage!',
    ];
    lines.forEach((line, i) => ctx.fillText(line, x + 14, 414 + i * 22, PANEL_W - 24));
  }

  // Action buttons
  const buttons = buttonRects();
  const selected = ui.selectedUnit;
  if (state.phase === 'enemy') {
    drawButton(ctx, buttons.ability, 'PIRATES MOVING…', 'watch the fog', false, '#7a3b2e');
    drawButton(ctx, buttons.speed, ui.fastEnemy ? 'SPEED ×3' : 'SPEED ×1', 'click to toggle', true, '#2b5a73');
    drawButton(ctx, buttons.endTurn, 'ENEMY TURN', 'your heroes brace…', false, '#7a3b2e');
  } else {
    const abilityReady = selected && !selected.hasActed && selected.cooldownLeft <= 0;
    drawButton(ctx, buttons.ability,
      ui.mode === 'ability' ? '✕ CANCEL ABILITY' : selected ? `★ ${selected.ability.name.toUpperCase()}` : '★ ABILITY',
      selected ? (selected.cooldownLeft > 0 ? `ready in ${selected.cooldownLeft} turns` : 'click, then pick a target') : 'select a hero first',
      Boolean(abilityReady || ui.mode === 'ability'), '#7a4a9c');
    drawButton(ctx, buttons.wait, 'WAIT', selected && !selected.hasActed ? 'end this hero' : '—',
      Boolean(selected && !selected.hasActed), '#2b5a73');
    const readyCount = livingHeroes(state).filter((u) => !u.hasActed).length;
    drawButton(ctx, buttons.endTurn, 'END TURN  ⏎',
      readyCount ? `${readyCount} hero${readyCount > 1 ? 'es' : ''} still ready` : 'all heroes done — send the pirates in',
      true, readyCount ? '#c75b28' : '#2e9e57');
  }

  // Battle log
  panelBox(ctx, x, 624, PANEL_W, 96, 'rgba(8,20,30,0.92)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 13px Trebuchet MS, sans-serif';
  ctx.fillText('BATTLE LOG', x + 14, 644);
  ctx.font = '13.5px Trebuchet MS, sans-serif';
  const lines = state.log.slice(-4);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#ffffff' : '#a9c6d4';
    wrapText(ctx, line, x + 14, 664 + i * 17, PANEL_W - 28, 15, 1);
  });
}

export function drawBottomStrip(ctx, state, ui) {
  panelBox(ctx, 16, 728, 1248, 60, 'rgba(10,26,38,0.92)');
  const legend = [
    ['#4e7d46', 'Pinewood −20% hit'],
    ['#b39b63', 'High rock +range/dmg'],
    ['#5e8f7b', 'Swamp slow'],
    ['#9a8f7a', 'Bastion −15%'],
    ['#1d5f7a', 'Sea blocked'],
    ['#3c96ff', 'Blue = move'],
    ['#e63c32', 'Red = strike'],
  ];
  ctx.textAlign = 'left';
  let lx = 30;
  ctx.font = 'bold 13.5px Trebuchet MS, sans-serif';
  for (const [color, label] of legend) {
    ctx.fillStyle = color;
    roundRect(ctx, lx, 740, 18, 18, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.stroke();
    ctx.fillStyle = '#e8f4f8';
    ctx.fillText(label, lx + 24, 754);
    lx += 30 + ctx.measureText(label).width + 16;
  }
  ctx.fillStyle = '#9fc6d8';
  ctx.font = 'bold 13.5px Trebuchet MS, sans-serif';
  ctx.fillText(
    'Mouse: click hero → blue tile moves · red-bracket pirate attacks · hover = damage preview    ' +
    'Keys: Tab next hero · WASD/arrows cursor · Enter confirm · 1–5 hero · Space end turn · Esc cancel · H help · M mute',
    30, 778, 1220);
  if (ui.message) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd24d';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText(ui.message, 1250, 754);
  }
}

export function drawPhaseBanner(ctx, state) {
  if (!state.banner || state.banner.t <= 0) return;
  const alpha = Math.min(1, state.banner.t * 2);
  ctx.globalAlpha = alpha;
  const w = 440, x = BOARD_X + (BOARD_W - w) / 2, y = BOARD_Y + 12;
  ctx.fillStyle = state.banner.color || 'rgba(13,42,61,0.92)';
  roundRect(ctx, x, y, w, 62, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd24d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner.text, x + w / 2, y + 42);
  ctx.globalAlpha = 1;
}

function overlayCard(ctx, w, h) {
  ctx.fillStyle = 'rgba(4,12,20,0.62)';
  ctx.fillRect(0, 0, 1280, 800);
  const x = (1280 - w) / 2, y = (800 - h) / 2;
  panelBox(ctx, x, y, w, h, 'rgba(10,30,44,0.97)');
  ctx.strokeStyle = '#ffd24d';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  return { x, y };
}

export function drawStartOverlay(ctx, state, time) {
  const { x, y } = overlayCard(ctx, 860, 600);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 52px Trebuchet MS, sans-serif';
  ctx.fillText('LANTERNFALL TACTICS', 640, y + 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Trebuchet MS, sans-serif';
  ctx.fillText('Five lantern-keepers. Three fog-bound isles. Terrain that bites back.', 640, y + 108);
  const heroes = state.units.filter((u) => u.side === 'hero');
  heroes.forEach((hero, i) => {
    const hx = x + 96 + i * 168;
    ctx.fillStyle = hero.color;
    roundRect(ctx, hx - 62, y + 132, 124, 118, 12);
    ctx.fill();
    drawUnitFigure(ctx, hero, hx, y + 196, 1.35, time);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px Trebuchet MS, sans-serif';
    ctx.fillText(hero.name, hx, y + 276);
    ctx.fillStyle = '#a8d4e6';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText(hero.role, hx, y + 294);
    ctx.fillStyle = '#8fe6a8';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillText('★ ' + hero.ability.name, hx, y + 312);
  });
  ctx.fillStyle = '#e8f4f8';
  ctx.font = 'bold 18px Trebuchet MS, sans-serif';
  const lines = [
    'Click a hero: blue tiles move, red tiles are strike range.',
    'Hover any pirate to preview damage, hit % and counterattack — then commit.',
    'Pinewood hides you, high rock extends your reach, swamp slows boots.',
    'Rout the fog-pirates across 3 missions. Every hero, every tile, matters.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, y + 352 + i * 27));
  const buttons = buttonRects();
  drawButton(ctx, buttons.overlayPrimary, `▶  START ${state.mission.title.split('—')[0].toUpperCase()}`, null, true, '#2e9e57');
}

export function drawEndOverlay(ctx, state, time) {
  const victory = state.screen === 'victory';
  const { x, y } = overlayCard(ctx, 720, 566);
  ctx.textAlign = 'center';
  ctx.fillStyle = victory ? '#ffd24d' : '#ff7a6b';
  ctx.font = '900 54px Trebuchet MS, sans-serif';
  ctx.fillText(victory ? 'THE LIGHT HOLDS!' : 'THE FOG WINS…', 640, y + 84);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Trebuchet MS, sans-serif';
  ctx.fillText(victory
    ? `${state.mission.title} — cleared in ${state.turn} turns`
    : 'Every lantern-keeper has fallen. The isles go dark… this time.', 640, y + 120);
  if (victory) {
    const stars = missionStars(state);
    ctx.font = '64px Trebuchet MS, sans-serif';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < stars ? '#ffd24d' : 'rgba(255,255,255,0.22)';
      ctx.fillText('★', 640 + (i - 1) * 84, y + 196);
    }
    ctx.fillStyle = '#d8ecf4';
    ctx.font = 'bold 18px Trebuchet MS, sans-serif';
    ctx.fillText(
      `${livingHeroes(state).length}/5 heroes standing · par ${state.mission.parTurns} turns · ` +
      `pirates sunk ${state.piratesSunk}`, 640, y + 236);
    const heroes = state.units.filter((u) => u.side === 'hero');
    heroes.forEach((hero, i) => {
      const hx = x + 96 + i * 132;
      ctx.globalAlpha = hero.alive ? 1 : 0.35;
      drawUnitFigure(ctx, hero, hx, y + 308, 1.15, time);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 15px Trebuchet MS, sans-serif';
      ctx.fillText(hero.alive ? `${hero.name} ${hero.hp}HP` : `${hero.name} ✕`, hx, y + 352);
      ctx.globalAlpha = 1;
    });
  }
  const buttons = buttonRects();
  const lastMission = state.mission.id >= 3;
  drawButton(ctx, buttons.overlayPrimary,
    victory ? (lastMission ? '↻  PLAY AGAIN — MISSION 1' : `▶  NEXT: MISSION ${state.mission.id + 1}`) : '↻  RETRY MISSION',
    null, true, victory ? '#2e9e57' : '#c75b28');
  drawButton(ctx, buttons.overlaySecondary, 'RESTART FROM MISSION 1', null, true, '#2b5a73');
}

export function drawHelpOverlay(ctx) {
  const { x, y } = overlayCard(ctx, 820, 560);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 36px Trebuchet MS, sans-serif';
  ctx.fillText('COMMANDER’S HANDBOOK', x + 40, y + 58);
  ctx.fillStyle = '#e8f4f8';
  ctx.font = 'bold 17px Trebuchet MS, sans-serif';
  const lines = [
    'MOUSE — Click a hero to select: blue tiles are movement (terrain costs apply),',
    'red tiles are strike range from where the hero stands. Click a blue tile to move,',
    'click a red-bracketed pirate to attack. Hover any pirate for the damage preview:',
    'damage, hit %, crit, counterattack and exactly why cover changes the odds.',
    '',
    'ABILITIES — ★ button (or Q), then click a target. Bram shields, Sela snipes at',
    'range 5, Mira mends 13 HP, Kip dashes 4 extra tiles, Orin blasts a 3×3 Starfall.',
    'Cooldowns tick down each of your turns.',
    '',
    'TERRAIN — Pinewood: cover −20% hit, costs 2. High rock: +1 range, +2 damage,',
    '+10% hit. Bastion: cover −15%. Swamp: costs 2, −8% hit. Sea and reef: impassable.',
    '',
    'KEYS — Tab next hero · 1–5 pick hero · WASD/arrows move cursor · Enter confirm',
    'Space end turn · Q ability · Esc cancel · H help · M mute. Pirates act fastest-first;',
    'the fogcaller heals, brutes knock you back, and Captain Vex hunts your back line.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 40, y + 98 + i * 25));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 18px Trebuchet MS, sans-serif';
  ctx.fillText('Press H or click anywhere to close', 640, y + 524);
}
