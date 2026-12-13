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
    ability: { x: PANEL_X, y: 506, w: 252, h: 42 },
    wait: { x: PANEL_X + 262, y: 506, w: 156, h: 42 },
    danger: { x: PANEL_X, y: 552, w: 205, h: 40 },
    undo: { x: PANEL_X + 213, y: 552, w: 205, h: 40 },
    endTurn: { x: PANEL_X, y: 596, w: PANEL_W, h: 40 },
    speed: { x: PANEL_X + 262, y: 506, w: 156, h: 42 },
    startPrimary: { x: 470, y: 560, w: 340, h: 62 },
    // Victory/defeat card sits in the middle of the board area only
    // (board centre x=423), so the right panel stays fully visible.
    overlayPrimary: { x: 207, y: 548, w: 212, h: 44 },
    overlaySecondary: { x: 427, y: 548, w: 212, h: 44 },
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
    ctx.font = '900 18px Trebuchet MS, sans-serif';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 - 2, rect.w - 10);
    ctx.font = 'bold 11.5px Trebuchet MS, sans-serif';
    ctx.fillText(sublabel, rect.x + rect.w / 2, rect.y + rect.h / 2 + 14, rect.w - 10);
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
  const ended = state.screen === 'victory' || state.screen === 'defeat';
  ctx.fillStyle = ended
    ? (state.screen === 'victory' ? '#58d977' : '#ff7a6b')
    : state.phase === 'player' ? '#58d977' : '#ff8a5c';
  ctx.font = '900 17px Trebuchet MS, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(ended
    ? (state.screen === 'victory' ? '✓ MISSION COMPLETE' : '✕ MISSION FAILED')
    : state.phase === 'player' ? '● YOUR TURN' : '● PIRATE TURN', 1046, 37);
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
  const areaX = 92, areaW = 1264 - areaX;
  const chipW = Math.min(108, (areaW - (order.length - 1) * 5) / order.length);
  order.forEach((unit, i) => {
    const x = areaX + i * (chipW + 5), y = 70, h = 44;
    const isSelected = ui.selectedId === unit.id;
    const isActive = state.activeEnemyId === unit.id;
    const waiting = (state.phase === 'player') !== (unit.side === 'hero');
    ctx.globalAlpha = !unit.alive ? 0.45 : waiting ? 0.68 : 1;
    ctx.fillStyle = unit.side === 'hero' ? 'rgba(30,82,48,0.97)' : 'rgba(96,36,38,0.97)';
    roundRect(ctx, x, y, chipW, h, 8);
    ctx.fill();
    ctx.strokeStyle = isSelected || isActive ? '#ffffff' : unit.side === 'hero' ? '#2fe673' : '#ff5a4d';
    ctx.lineWidth = isSelected || isActive ? 3.5 : 2.2;
    ctx.stroke();
    // Side stripe: green hero, red pirate, same language as the board rings.
    ctx.fillStyle = unit.side === 'hero' ? '#2fe673' : '#ff3527';
    roundRect(ctx, x + 2, y + 5, 5, h - 10, 2.5);
    ctx.fill();
    drawUnitFigure(ctx, unit, x + 16, y + 25, 0.48, time);
    // Name + HP only, set large enough to read at contact-sheet size;
    // speed lives in the unit panel, not on the chip.
    const textX = x + 31, textW = chipW - 36;
    const showBadge = !unit.alive || (unit.hasActed && !waiting);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15.5px Trebuchet MS, sans-serif';
    const shortNames = {
      'Fog Deckhand': 'Deckhand', 'Mist Pistoleer': 'Pistol',
      'Harbour Brute': 'Brute', 'Captain Vex': 'Capt. Vex',
    };
    ctx.fillText(shortNames[unit.name] || unit.name, textX, y + 18, textW);
    // HP number rides inside its bar; the bar stops short of the badge.
    const barW = textW - (showBadge ? 20 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    roundRect(ctx, textX, y + 23, barW, 15, 4);
    ctx.fill();
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58d977' : frac > 0.28 ? '#ffb347' : '#ff5a4d';
    if (frac > 0) {
      roundRect(ctx, textX, y + 23, Math.max(8, barW * frac), 15, 4);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(8,14,20,0.85)';
    ctx.strokeText(`${unit.hp} HP`, textX + barW / 2, y + 35);
    ctx.fillText(`${unit.hp} HP`, textX + barW / 2, y + 35);
    ctx.globalAlpha = 1;
    if (showBadge) {
      ctx.fillStyle = unit.alive ? '#2e9e57' : '#b02020';
      ctx.beginPath(); ctx.arc(x + chipW - 11.5, y + 30.5, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2; ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 14px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(unit.alive ? '✓' : '✕', x + chipW - 11.5, y + 35.5);
    }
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
  const ended = state.screen === 'victory' || state.screen === 'defeat';
  const victory = state.screen === 'victory';
  // Objective strip — once the mission ends it reports the result, not a
  // live pirate count, and the action buttons below all stand down.
  panelBox(ctx, x, BOARD_Y, PANEL_W, 66);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 15px Trebuchet MS, sans-serif';
  ctx.fillText(`OBJECTIVE · TURN ${state.turn}`, x + 14, BOARD_Y + 22);
  if (ended) {
    ctx.fillStyle = victory ? '#58d977' : '#ff7a6b';
    ctx.font = '900 17px Trebuchet MS, sans-serif';
    ctx.fillText(victory ? '✓ OBJECTIVE COMPLETE' : '✕ OBJECTIVE FAILED', x + 14, BOARD_Y + 44, 268);
    ctx.fillStyle = '#9fc6d8';
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.fillText(state.mission.objective, x + 14, BOARD_Y + 60, 246);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    wrapText(ctx, state.mission.objective, x + 14, BOARD_Y + 43, 268, 17, 2);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = ended ? (victory ? '#58d977' : '#ff7a6b') : '#ff8a7a';
  ctx.font = '900 30px Trebuchet MS, sans-serif';
  ctx.fillText(ended ? (victory ? '✓' : '✕') : String(livingEnemies(state).length),
    x + PANEL_W - 48, BOARD_Y + 34);
  ctx.fillStyle = '#d8ecf4';
  ctx.font = 'bold 11px Trebuchet MS, sans-serif';
  ctx.fillText(ended ? (victory ? 'COMPLETE' : 'FAILED') : 'PIRATES LEFT',
    x + PANEL_W - 48, BOARD_Y + 52);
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
    roundRect(ctx, x + 10, 210, 94, 112, 10);
    ctx.fill();
    ctx.strokeStyle = unit.side === 'hero' ? '#2fe673' : '#ff3527';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.strokeStyle = unit.side === 'hero' ? '#2fe673' : '#ff3527';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(x + 52, 306, 32, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawUnitFigure(ctx, unit, x + 52, 272, 1.38, time);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 27px Trebuchet MS, sans-serif';
    ctx.fillText(unit.name, x + 116, 234);
    ctx.fillStyle = '#ffd24d';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.fillText(`${unit.title} · ${unit.role} · SPD ${unit.speed}`, x + 116, 255, PANEL_W - 130);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, x + 116, 264, 196, 19, 5);
    ctx.fill();
    const frac = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = frac > 0.5 ? '#58d977' : frac > 0.28 ? '#ffb347' : '#ff5a4d';
    if (frac > 0) { roundRect(ctx, x + 116, 264, 196 * frac, 19, 5); ctx.fill(); }
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`HP ${unit.hp} / ${unit.maxHp}${unit.shield ? `  ⛨ ${unit.shield}` : ''}`, x + 214, 279);
    statCell(ctx, x + 116, 290, 'MOVE', unit.move);
    statCell(ctx, x + 198, 290, 'RANGE', unit.range);
    statCell(ctx, x + 280, 290, 'DAMAGE', unit.damage);
    // Ability line under the portrait
    ctx.textAlign = 'left';
    ctx.fillStyle = ended || unit.cooldownLeft > 0 ? '#8aa4b2' : '#8fe6a8';
    ctx.font = '900 16px Trebuchet MS, sans-serif';
    ctx.fillText(`★ ${unit.ability.name}${ended ? '' : unit.cooldownLeft > 0 ? ` (ready in ${unit.cooldownLeft})` : ' — READY'}`, x + 14, 344);
    ctx.fillStyle = '#d8ecf4';
    ctx.font = '14px Trebuchet MS, sans-serif';
    wrapText(ctx, unit.ability.text, x + 14, 361, PANEL_W - 28, 16, 1);
    if (unit.side === 'hero' && state.phase === 'player' && !ended) {
      ctx.textAlign = 'right';
      ctx.fillStyle = unit.hasActed ? '#8aa4b2' : '#58d977';
      ctx.font = '900 14px Trebuchet MS, sans-serif';
      ctx.fillText(unit.hasActed ? 'DONE ✓' : unit.hasMoved ? 'MOVED — ATTACK!' : 'READY', x + PANEL_W - 14, 234);
    }
  }

  // Damage forecast / blast forecast / mend forecast / pirate threat readout
  panelBox(ctx, x, 374, PANEL_W, 126,
    ended ? (victory ? 'rgba(16,58,36,0.95)' : 'rgba(66,26,24,0.95)')
      : ui.blastPreview ? 'rgba(80,40,10,0.95)'
        : ui.healPreview ? 'rgba(16,58,36,0.95)'
          : ui.preview ? 'rgba(66,26,24,0.95)' : 'rgba(13,32,44,0.92)');
  ctx.textAlign = 'left';
  if (ended) {
    ctx.fillStyle = victory ? '#8fe6a8' : '#ffb3a3';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText('MISSION REPORT', x + 14, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Trebuchet MS, sans-serif';
    ctx.fillText(victory ? 'The light holds!' : 'The fog wins…', x + 14, 414);
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    ctx.fillText(
      `Turns ${state.turn} (par ${state.mission.parTurns}) · Heroes standing ` +
      `${livingHeroes(state).length}/5 · Pirates sunk ${state.piratesSunk}`,
      x + 14, 440, PANEL_W - 28);
    ctx.fillText(victory
      ? 'No further orders — replay this isle or head back to Mission 1.'
      : 'No further orders — retry this isle or head back to Mission 1.',
      x + 14, 464, PANEL_W - 28);
    ctx.fillStyle = '#a8d4e6';
    ctx.font = '13px Trebuchet MS, sans-serif';
    ctx.fillText('Use the buttons on the mission card.', x + 14, 488);
  } else if (ui.healPreview) {
    const { healer, target, forecast } = ui.healPreview;
    ctx.fillStyle = '#8fe6a8';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText('MEND PREVIEW', x + 14, 386);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#d8f4e2';
    ctx.fillText(`${target.name} HP ${target.hp} → ${forecast.hpAfter} / ${target.maxHp}`,
      x + PANEL_W - 14, 386);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px Trebuchet MS, sans-serif';
    ctx.fillText(`${healer.name}  ✚  ${target.name}`, x + 14, 412);
    ctx.font = '900 40px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#58d977';
    ctx.fillText(`+${forecast.amount}`, x + 14, 456);
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    ctx.fillText('HP RESTORED', x + 16, 472);
    ctx.font = 'bold 15.5px Trebuchet MS, sans-serif';
    ctx.fillStyle = forecast.overheal > 0 ? '#ffb347' : '#8fe6a8';
    ctx.fillText(forecast.overheal > 0
      ? `Overheal capped: ${forecast.overheal} HP wasted at max`
      : 'No overheal — every point lands', x + 150, 430, PANEL_W - 164);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Cooldown after: ${forecast.cooldownAfter} turns`, x + 150, 454);
    ctx.fillStyle = '#a8d4e6';
    ctx.font = '13px Trebuchet MS, sans-serif';
    ctx.fillText('Click the ally to mend · Esc cancels', x + 14, 492);
  } else if (ui.blastPreview) {
    const { caster, victims, damage, inRange } = ui.blastPreview;
    ctx.fillStyle = '#ffcf9e';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText('STARFALL BLAST PREVIEW', x + 14, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 24px Trebuchet MS, sans-serif';
    ctx.fillText(inRange
      ? `3×3 patch · −${damage} to ${victims.length} pirate${victims.length === 1 ? '' : 's'}`
      : '3×3 patch · out of range!', x + 14, 416);
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    if (victims.length) {
      const shortNames = {
        'Fog Deckhand': 'Deckhand', 'Mist Pistoleer': 'Pistoleer',
        'Harbour Brute': 'Brute', 'Captain Vex': 'Capt. Vex',
      };
      victims.forEach((victim, i) => {
        const after = Math.max(0, victim.hp + victim.shield - damage);
        ctx.fillStyle = after === 0 ? '#ff8a7a' : '#ffe2c4';
        ctx.fillText(
          `${shortNames[victim.name] || victim.name}: ${victim.hp} → ${after} HP${after === 0 ? ' ☠' : ''}`,
          x + 14 + (i % 2) * 205, 444 + Math.floor(i / 2) * 24, 198);
      });
    } else {
      ctx.fillStyle = '#ffe2c4';
      ctx.fillText('No pirates in the patch — move the blast onto the crew.', x + 14, 444);
    }
    ctx.fillStyle = '#ffcf9e';
    ctx.font = 'bold 13.5px Trebuchet MS, sans-serif';
    ctx.fillText(`Click the patch to cast · ${caster.name} range ${caster.ability.range} · Esc cancels`,
      x + 14, 492);
  } else if (ui.preview) {
    const { attacker, defender, forecast, label } = ui.preview;
    ctx.fillStyle = '#ffb3a3';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText(label || 'DAMAGE PREVIEW', x + 14, 386);
    // Enemy HP after the hit, on the title row so it is always visible.
    ctx.textAlign = 'right';
    ctx.fillStyle = forecast.lethal ? '#ff8a7a' : '#ffe2c4';
    ctx.fillText(`${defender.name} HP ${defender.hp} → ${forecast.defenderHpAfter}${forecast.lethal ? ' ☠' : ''}`,
      x + PANEL_W - 14, 386);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 21px Trebuchet MS, sans-serif';
    ctx.fillText(`${attacker.name}  →  ${defender.name}`, x + 14, 410);
    ctx.font = '900 38px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd24d';
    ctx.fillText(`${forecast.damage}`, x + 14, 448);
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    ctx.fillText('DAMAGE', x + 16, 462);
    ctx.font = '900 38px Trebuchet MS, sans-serif';
    ctx.fillStyle = forecast.hit >= 75 ? '#58d977' : forecast.hit >= 55 ? '#ffb347' : '#ff7a6b';
    ctx.fillText(`${forecast.hit}%`, x + 118, 448);
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    ctx.fillText('HIT CHANCE', x + 120, 462);
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Crit ${forecast.critChance}% → ${forecast.critDamage}`, x + 238, 426);
    ctx.fillStyle = forecast.counter ? '#ffb3a3' : '#8fe6a8';
    ctx.fillText(forecast.counter
      ? `Counter: ${forecast.counter.damage} dmg · ${forecast.counter.hit}%`
      : 'No counterattack', x + 238, 446);
    if (forecast.lethal) {
      ctx.fillStyle = '#ff5a4d';
      ctx.font = '900 16px Trebuchet MS, sans-serif';
      ctx.fillText('☠ LETHAL!', x + 238, 462);
    }
    const why = forecast.reasons.length ? forecast.reasons.join(' · ') : 'clear shot, no cover';
    if (forecast.counterCanKill) {
      // Full-width alarm strip: the counterattack would kill the hero.
      ctx.fillStyle = '#b02020';
      roundRect(ctx, x + 8, 466, PANEL_W - 16, 20, 6);
      ctx.fill();
      ctx.strokeStyle = '#ffd24d';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 14.5px Trebuchet MS, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `⚠ COUNTER CAN KILL — ${forecast.counter.damage} dmg vs ${attacker.hp} HP`,
        x + PANEL_W / 2, 480);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#a8d4e6';
      ctx.font = '12px Trebuchet MS, sans-serif';
      wrapText(ctx, `Why: ${why} · target on ${forecast.defenderTerrain}`, x + 14, 496, PANEL_W - 28, 13, 1);
    } else {
      ctx.fillStyle = '#a8d4e6';
      ctx.font = '13px Trebuchet MS, sans-serif';
      wrapText(ctx, `Why: ${why} · target on ${forecast.defenderTerrain}`, x + 14, 486, PANEL_W - 28, 15, 1);
    }
  } else if (ui.hoverUnit && ui.hoverUnit.side === 'enemy') {
    // Pirate threat readout: not a copy of the unit card above — what this
    // pirate can reach, who the AI will hunt, and how to answer it.
    const u = ui.hoverUnit;
    const reach = u.move + u.range;
    const heroes = livingHeroes(state);
    const inDanger = heroes.filter(
      (h) => Math.abs(h.x - u.x) + Math.abs(h.y - u.y) <= reach);
    // The AI finishes the wounded and hunts Mira/Orin in the back line.
    const likely = [...inDanger].sort((a, b) =>
      ((b.maxHp - b.hp) * 1.5 + (b.key === 'mender' || b.key === 'mage' ? 25 : 0)) -
      ((a.maxHp - a.hp) * 1.5 + (a.key === 'mender' || a.key === 'mage' ? 25 : 0)))[0];
    const terrain = terrainAt(state.mission, u.x, u.y);
    const tips = {
      fogcaller: 'Kill it first — it mends the crew for 10 HP.',
      brute: 'Keep heroes off its knockback line; shield the front.',
      captain: 'Boss: Gale Cut +5 — shield whoever it charges.',
      pistoleer: 'Pinewood cover cuts its hit chance by 20%.',
      deckhand: 'Melee only — kite it with Sela, Orin and Mira.',
    };
    ctx.fillStyle = '#ff8a7a';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText(state.activeEnemyId === u.id ? 'PIRATE THREAT · ACTING NOW' : 'PIRATE THREAT', x + 14, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Trebuchet MS, sans-serif';
    ctx.fillText(`${u.name} — ${u.title}`, x + 14, 410);
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#ffd9d2';
    ctx.fillText(
      `Threat reach ${reach} tiles (move ${u.move} + range ${u.range}) · hits for ${u.damage}` +
      `${u.cooldownLeft > 0 ? '' : ` · ★ ${u.ability.name} READY`}`,
      x + 14, 432, PANEL_W - 28);
    ctx.fillStyle = inDanger.length ? '#ffb3a3' : '#8fe6a8';
    ctx.fillText(inDanger.length
      ? `In danger: ${inDanger.map((h) => h.name).join(', ')} — AI hunts ${likely.name} (${likely.hp} HP)`
      : 'No hero inside its reach this turn.',
      x + 14, 452, PANEL_W - 28);
    ctx.fillStyle = '#d8ecf4';
    ctx.fillText(`On ${terrain.name} (${terrain.note}). ${tips[u.key] || ''}`,
      x + 14, 472, PANEL_W - 28);
    if (ui.dangerOn && ui.dangerThreat) {
      ctx.fillStyle = '#ff8a7a';
      ctx.font = '900 13.5px Trebuchet MS, sans-serif';
      ctx.fillText(
        `⚠ Danger zone: hover tile threatened by ${ui.dangerThreat.count} pirate${ui.dangerThreat.count === 1 ? '' : 's'} next turn`,
        x + 14, 491, PANEL_W - 28);
    }
  } else if (ui.hoverUnit) {
    const u = ui.hoverUnit;
    ctx.fillStyle = '#8fe6a8';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText('HERO READY', x + 14, 386);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Trebuchet MS, sans-serif';
    ctx.fillText(`${u.name} — ${u.title}`, x + 14, 414);
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    ctx.fillStyle = '#d8ecf4';
    const terrain = terrainAt(state.mission, u.x, u.y);
    wrapText(ctx,
      `Standing on ${terrain.name} (${terrain.note}). ` +
      `★ ${u.ability.name}: ${u.ability.text} Click ${u.name} to command.`,
      x + 14, 438, PANEL_W - 28, 19, 2);
    if (ui.dangerOn && ui.dangerThreat) {
      ctx.fillStyle = ui.dangerThreat.count ? '#ff8a7a' : '#8fe6a8';
      ctx.font = '900 14.5px Trebuchet MS, sans-serif';
      ctx.fillText(ui.dangerThreat.count
        ? `⚠ ${u.name}'s tile: threatened by ${ui.dangerThreat.count} pirate${ui.dangerThreat.count === 1 ? '' : 's'} next turn`
        : `✓ ${u.name}'s tile is outside every pirate's reach`,
        x + 14, 484, PANEL_W - 28);
    }
  } else {
    ctx.fillStyle = '#ffd24d';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText('HOW TO COMMAND', x + 14, 386);
    ctx.fillStyle = '#e8f4f8';
    ctx.font = 'bold 16px Trebuchet MS, sans-serif';
    const lines = [
      '1 · Click a hero — blue tint moves, red strikes, purple both.',
      '2 · Hover a pirate in range to preview damage & counter.',
      '3 · Click the pirate to attack, or ★ ability, then a target.',
      'Pinewood & bastion give cover. High rock adds range!',
    ];
    lines.forEach((line, i) => ctx.fillText(line, x + 14, 412 + i * 21, PANEL_W - 24));
    if (ui.dangerOn && ui.dangerThreat) {
      ctx.fillStyle = ui.dangerThreat.count ? '#ff8a7a' : '#8fe6a8';
      ctx.font = '900 14px Trebuchet MS, sans-serif';
      ctx.fillText(
        `⚠ Danger zone ON: hover tile threatened by ${ui.dangerThreat.count} pirate${ui.dangerThreat.count === 1 ? '' : 's'}`,
        x + 14, 492, PANEL_W - 24);
    }
  }

  // Action buttons: ability/wait, then danger-zone toggle + undo move,
  // then end turn. Danger stays live during the pirate phase too.
  const buttons = buttonRects();
  const selected = ui.selectedUnit;
  if (ended) {
    // Mission over: every action button stands down, greyed and inert —
    // the only live choices are on the mission card.
    drawButton(ctx, buttons.ability, victory ? '✓ MISSION COMPLETE' : '✕ MISSION FAILED',
      'no further orders', false);
    drawButton(ctx, buttons.wait, 'STAND DOWN', '—', false);
  } else if (state.phase === 'enemy') {
    drawButton(ctx, buttons.ability, 'PIRATES MOVING…', 'watch the fog', false, '#7a3b2e');
    drawButton(ctx, buttons.speed, ui.fastEnemy ? 'SPEED ×3' : 'SPEED ×1', 'click to toggle', true, '#2b5a73');
  } else {
    const abilityReady = selected && !selected.hasActed && selected.cooldownLeft <= 0;
    drawButton(ctx, buttons.ability,
      ui.mode === 'ability' ? '✕ CANCEL ABILITY' : selected ? `★ ${selected.ability.name.toUpperCase()}` : '★ ABILITY',
      selected ? (selected.cooldownLeft > 0 ? `ready in ${selected.cooldownLeft} turns` : 'click, then pick a target') : 'select a hero first',
      Boolean(abilityReady || ui.mode === 'ability'), '#7a4a9c');
    drawButton(ctx, buttons.wait, 'WAIT', selected && !selected.hasActed ? 'end this hero' : '—',
      Boolean(selected && !selected.hasActed), '#2b5a73');
  }
  drawButton(ctx, buttons.danger,
    !ended && ui.dangerOn ? '⚠ DANGER: ON' : '⚠ DANGER ZONE',
    ended ? 'mission over' : 'pirate reach next turn · D',
    !ended, ui.dangerOn ? '#b02020' : '#5a3a3a');
  drawButton(ctx, buttons.undo, '↩ UNDO MOVE',
    ended ? 'mission over'
      : ui.undoAvailable && selected ? `${selected.name} back to start · U` : 'after moving, before acting · U',
    Boolean(!ended && ui.undoAvailable), '#2b5a73');
  if (ended) {
    drawButton(ctx, buttons.endTurn,
      victory ? '✓ OBJECTIVE COMPLETE' : '✕ OBJECTIVE FAILED',
      'pick replay or Mission 1 on the card', false);
  } else if (state.phase === 'enemy') {
    drawButton(ctx, buttons.endTurn, 'ENEMY TURN', 'your heroes brace…', false, '#7a3b2e');
  } else {
    const readyCount = livingHeroes(state).filter((u) => !u.hasActed).length;
    drawButton(ctx, buttons.endTurn, 'END TURN  ⏎',
      readyCount ? `${readyCount} hero${readyCount > 1 ? 'es' : ''} still ready` : 'all heroes done — send the pirates in',
      true, readyCount ? '#c75b28' : '#2e9e57');
  }

  // Battle log
  panelBox(ctx, x, 642, PANEL_W, 78, 'rgba(8,20,30,0.92)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 13px Trebuchet MS, sans-serif';
  ctx.fillText('BATTLE LOG', x + 14, 659);
  ctx.font = '13px Trebuchet MS, sans-serif';
  const lines = state.log.slice(-4);
  lines.forEach((line, i) => {
    ctx.fillStyle = i === lines.length - 1 ? '#ffffff' : '#a9c6d4';
    wrapText(ctx, line, x + 14, 675 + i * 14.5, PANEL_W - 28, 14, 1);
  });
}

export function drawBottomStrip(ctx, state, ui) {
  panelBox(ctx, 16, 728, 1248, 60, 'rgba(10,26,38,0.92)');
  // Swatches match the board exactly: terrain hues, then the translucent
  // overlay tints (drawn over a meadow chip, as on the board) with their
  // hatching, so the legend teaches the same language.
  const legend = [
    ['#2e5c39', 'Pine −20%', null],
    ['#c8a869', 'Rock +rng·dmg', null],
    ['#4e7268', 'Swamp slow', null],
    ['#8d9299', 'Bastion −15%', null],
    ['#1d5f7a', 'Sea ✕', null],
    ['rgba(30,120,255,0.55)', 'Move ·', null],
    ['rgba(235,45,35,0.5)', 'Strike', 'strike'],
    ['rgba(170,95,240,0.55)', 'Both ·', null],
    ['rgba(255,105,0,0.6)', '3×3 blast', null],
    ['rgba(230,50,40,0.14)', 'Danger D', 'danger'],
  ];
  ctx.textAlign = 'left';
  let lx = 28;
  ctx.font = 'bold 12.5px Trebuchet MS, sans-serif';
  for (const [color, label, hatch] of legend) {
    ctx.fillStyle = '#8ab856';
    roundRect(ctx, lx, 740, 16, 16, 4);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(ctx, lx, 740, 16, 16, 4);
    ctx.fill();
    if (hatch) {
      ctx.save();
      roundRect(ctx, lx, 740, 16, 16, 4);
      ctx.clip();
      ctx.strokeStyle = hatch === 'danger' ? 'rgba(255,72,52,0.55)' : 'rgba(255,92,72,0.95)';
      ctx.lineWidth = hatch === 'danger' ? 1.4 : 1.8;
      ctx.beginPath();
      for (let d = -16; d < 32; d += hatch === 'danger' ? 8 : 6) {
        if (hatch === 'strike') { ctx.moveTo(lx + d, 740); ctx.lineTo(lx + d + 16, 756); }
        else { ctx.moveTo(lx + d + 16, 740); ctx.lineTo(lx + d, 756); }
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    roundRect(ctx, lx, 740, 16, 16, 4);
    ctx.stroke();
    ctx.fillStyle = '#e8f4f8';
    ctx.fillText(label, lx + 21, 753);
    lx += 26 + ctx.measureText(label).width + 10;
  }
  ctx.fillStyle = '#9fc6d8';
  ctx.font = 'bold 13.5px Trebuchet MS, sans-serif';
  ctx.fillText(
    'Mouse: click hero → blue tint moves · purple tint moves or strikes · red-bracket pirate attacks · hover = preview    ' +
    'Keys: Tab next hero · arrows cursor · Enter confirm · 1–5 hero · Q ability · D danger · U undo · Space end turn · Esc · H help · M mute',
    30, 778, 1220);
  if (ui.message) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd24d';
    ctx.font = '900 14px Trebuchet MS, sans-serif';
    ctx.fillText(ui.message, 1250, 753);
  }
}

export function drawPhaseBanner(ctx, state) {
  if (!state.banner || state.banner.t <= 0) return;
  const alpha = Math.min(1, state.banner.t * 2);
  ctx.globalAlpha = alpha;
  // Slim strip hugging the board's top edge — announces the phase without
  // covering the top two rows or any unit standing in them.
  const w = 380, x = BOARD_X + (BOARD_W - w) / 2, y = BOARD_Y - 3;
  ctx.fillStyle = state.banner.color || 'rgba(13,42,61,0.92)';
  roundRect(ctx, x, y, w, 34, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd24d';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 17px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('▶', x + 24, y + 24);
  ctx.fillText('◀', x + w - 24, y + 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 23px Trebuchet MS, sans-serif';
  ctx.fillText(state.banner.text, x + w / 2, y + 25);
  ctx.globalAlpha = 1;
}

function overlayCard(ctx, w, h, dim = 0.62, cx = 640, cy = 400) {
  ctx.fillStyle = `rgba(4,12,20,${dim})`;
  ctx.fillRect(0, 0, 1280, 800);
  const x = cx - w / 2, y = cy - h / 2;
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
    drawUnitFigure(ctx, hero, hx, y + 198, 1.45, time);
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
    'Click a hero: blue tint moves, red tint strikes, purple does both.',
    'Hover any pirate to preview damage, hit % and counterattack — then commit.',
    '⚠ Danger zone (D) hatches every tile pirates can hit next turn. U undoes a move.',
    'Rout the fog-pirates across 3 missions. Every hero, every tile, matters.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, y + 352 + i * 27));
  const buttons = buttonRects();
  drawButton(ctx, buttons.startPrimary, `▶  START ${state.mission.title.split('—')[0].toUpperCase()}`, null, true, '#2e9e57');
}

export function drawEndOverlay(ctx, state, time) {
  const victory = state.screen === 'victory';
  // Compact card centred on the board area only, dimming just the board:
  // the right panel stays fully visible and the board's edge tiles and
  // units around the card remain in view.
  const cx = BOARD_X + BOARD_W / 2, cy = BOARD_Y + BOARD_H / 2 + 12;
  const w = 460, h = 360, x = cx - w / 2, y = cy - h / 2;
  ctx.fillStyle = 'rgba(4,12,20,0.28)';
  ctx.fillRect(BOARD_X - 4, BOARD_Y - 4, BOARD_W + 8, BOARD_H + 8);
  panelBox(ctx, x, y, w, h, 'rgba(10,30,44,0.97)');
  ctx.strokeStyle = '#ffd24d';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = victory ? '#ffd24d' : '#ff7a6b';
  ctx.font = '900 40px Trebuchet MS, sans-serif';
  ctx.fillText(victory ? 'THE LIGHT HOLDS!' : 'THE FOG WINS…', cx, y + 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  ctx.fillText(victory
    ? `${state.mission.title} — cleared!`
    : 'Every lantern-keeper has fallen… this time.', cx, y + 74, w - 24);
  if (victory) {
    const stars = missionStars(state);
    ctx.font = '48px Trebuchet MS, sans-serif';
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < stars ? '#ffd24d' : 'rgba(255,255,255,0.22)';
      ctx.fillText('★', cx + (i - 1) * 64, y + 122);
    }
  }
  // Mission report: turns vs par, heroes standing, pirates sunk, star rules.
  const standing = livingHeroes(state).length;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 16.5px Trebuchet MS, sans-serif';
  ctx.fillText(
    `Turns ${state.turn} (par ${state.mission.parTurns})  ·  Heroes standing ${standing}/5  ·  ` +
    `Pirates sunk ${state.piratesSunk}`,
    cx, y + (victory ? 150 : 110), w - 20);
  ctx.fillStyle = '#a8d4e6';
  ctx.font = 'bold 13px Trebuchet MS, sans-serif';
  ctx.fillText(
    `★ clear   ★★ within par+2 turns   ★★★ 4+ heroes within par`,
    cx, y + (victory ? 170 : 132));
  const heroes = state.units.filter((u) => u.side === 'hero');
  heroes.forEach((hero, i) => {
    const hx = x + 50 + i * 90;
    ctx.globalAlpha = hero.alive ? 1 : 0.35;
    ctx.strokeStyle = hero.alive ? '#2fe673' : '#ff3527';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(hx, y + 248, 24, 7.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawUnitFigure(ctx, hero, hx, y + 230, 1.0, time);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 14.5px Trebuchet MS, sans-serif';
    ctx.fillText(hero.alive ? `${hero.name} ${hero.hp} HP` : `${hero.name} ✕`, hx, y + 274);
    ctx.globalAlpha = 1;
  });
  // Two buttons, two genuinely different destinations.
  const buttons = buttonRects();
  const lastMission = state.mission.id >= 3;
  drawButton(ctx, buttons.overlayPrimary,
    victory
      ? (lastMission ? `↻  REPLAY MISSION ${state.mission.id}` : `▶  NEXT: MISSION ${state.mission.id + 1}`)
      : `↻  RETRY MISSION ${state.mission.id}`,
    null, true, victory ? '#2e9e57' : '#c75b28');
  drawButton(ctx, buttons.overlaySecondary, 'BACK TO MISSION 1', null, true, '#2b5a73');
}

export function drawHelpOverlay(ctx) {
  const { x, y } = overlayCard(ctx, 820, 560);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 36px Trebuchet MS, sans-serif';
  ctx.fillText('COMMANDER’S HANDBOOK', x + 40, y + 58);
  ctx.fillStyle = '#e8f4f8';
  ctx.font = 'bold 16px Trebuchet MS, sans-serif';
  const lines = [
    'MOUSE — Click a hero: blue tint + dot is movement (terrain costs apply), red tint',
    '+ hatching is strike range, purple tint does both — terrain shows through every',
    'overlay. Click a blue tile to move, a red-bracketed pirate to attack. Hover any',
    'pirate for the damage preview: damage, hit %, crit, counterattack, enemy HP after',
    'the hit, and exactly why cover changes the odds. ⚠ warns if the counter can kill.',
    '',
    'DANGER ZONE — ⚠ DANGER button (or D) hatches every tile pirates can attack next',
    'turn (their move + range, terrain and sea respected). Hover a tile to see how',
    'many pirates threaten it. UNDO MOVE (or U) takes back a move before you attack,',
    'use an ability or wait — full movement restored.',
    '',
    'ABILITIES — ★ button (or Q), then click a target. Bram shields, Sela snipes at',
    'range 5, Mira mends 13 HP (hover an ally for the heal preview, overheal capped),',
    'Kip dashes 4 extra tiles, Orin blasts a 3×3 Starfall. Cooldowns tick down per turn.',
    '',
    'TERRAIN — Pinewood: cover −20% hit, costs 2. High rock: +1 range, +2 damage,',
    '+10% hit. Bastion: cover −15%. Swamp: costs 2, −8% hit. Sea and reef: impassable.',
    '',
    'KEYS — Tab next hero · 1–5 pick hero · arrows move cursor · Enter confirm · Q ability',
    'D danger zone · U undo move · Space end turn · Esc cancel · H help · M mute.',
    'Pirates act fastest-first; the fogcaller heals, brutes knock you back, Vex hunts.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x + 40, y + 92 + i * 21));
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd24d';
  ctx.font = '900 18px Trebuchet MS, sans-serif';
  ctx.fillText('Press H or click anywhere to close', 640, y + 534);
}
