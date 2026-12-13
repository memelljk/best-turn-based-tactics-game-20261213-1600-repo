// Board rendering: terrain tiles, movement/attack overlays, class silhouettes, HP bars and battle effects.
import { BOARD_COLS, BOARD_ROWS, terrainCharAt } from './terrain-maps.js';
import { tileKey } from './pathfinding.js';

export const BOARD_X = 16;
export const BOARD_Y = 128;
export const TILE = 74;
export const BOARD_W = BOARD_COLS * TILE;
export const BOARD_H = BOARD_ROWS * TILE;

export const tileCenter = (x, y) => ({
  px: BOARD_X + x * TILE + TILE / 2,
  py: BOARD_Y + y * TILE + TILE / 2,
});

function tileHash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { roundRect };

function drawTerrainTile(ctx, state, x, y, time) {
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const kind = terrainCharAt(state.mission, x, y);
  const checker = (x + y) % 2 === 0;
  const bases = {
    '.': checker ? '#7fae56' : '#74a24e',
    F: checker ? '#4e7d46' : '#477240',
    H: checker ? '#b39b63' : '#a8905a',
    S: checker ? '#5e8f7b' : '#54826e',
    B: '#9a8f7a',
    W: checker ? '#1d5f7a' : '#1a5670',
    R: '#6d7a80',
  };
  ctx.fillStyle = bases[kind];
  ctx.fillRect(px, py, TILE, TILE);

  if (kind === 'W') {
    ctx.strokeStyle = 'rgba(180,230,245,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const wy = py + 18 + i * 34 + Math.sin(time / 700 + x + i) * 2;
      ctx.beginPath();
      ctx.arc(px + 18 + tileHash(x, y, i) * 30, wy, 9, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  } else if (kind === 'F') {
    for (let i = 0; i < 3; i++) {
      const tx = px + 14 + tileHash(x, y, i) * 46;
      const ty = py + 40 + tileHash(y, x, i) * 22;
      ctx.fillStyle = '#5a4028';
      ctx.fillRect(tx - 2, ty, 4, 9);
      ctx.fillStyle = i ? '#2e5d33' : '#356b3a';
      ctx.beginPath();
      ctx.moveTo(tx, ty - 30);
      ctx.lineTo(tx - 13, ty + 2);
      ctx.lineTo(tx + 13, ty + 2);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx, ty - 40);
      ctx.lineTo(tx - 9, ty - 16);
      ctx.lineTo(tx + 9, ty - 16);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'H') {
    ctx.fillStyle = '#8a744a';
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 62);
    ctx.lineTo(px + 37, py + 14);
    ctx.lineTo(px + 66, py + 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#cbb27c';
    ctx.beginPath();
    ctx.moveTo(px + 37, py + 14);
    ctx.lineTo(px + 48, py + 34);
    ctx.lineTo(px + 37, py + 40);
    ctx.lineTo(px + 27, py + 33);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e4c2c';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲', px + 37, py + 70);
  } else if (kind === 'S') {
    ctx.fillStyle = 'rgba(46,110,120,0.65)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(px + 16 + tileHash(x, y, i) * 42, py + 16 + tileHash(y, x, i) * 42,
        13, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#3d6b4a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const rx = px + 10 + tileHash(x, y, 9 + i) * 54;
      ctx.beginPath();
      ctx.moveTo(rx, py + 66);
      ctx.lineTo(rx + 3, py + 46);
      ctx.stroke();
    }
  } else if (kind === 'B') {
    ctx.fillStyle = '#7d7260';
    roundRect(ctx, px + 6, py + 34, TILE - 12, 34, 4);
    ctx.fill();
    ctx.strokeStyle = '#5e5546';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 6, py + 34, TILE - 12, 34);
    ctx.beginPath();
    ctx.moveTo(px + 6, py + 51); ctx.lineTo(px + TILE - 6, py + 51);
    ctx.moveTo(px + 28, py + 34); ctx.lineTo(px + 28, py + 68);
    ctx.moveTo(px + 50, py + 34); ctx.lineTo(px + 50, py + 68);
    ctx.stroke();
    const glow = ctx.createRadialGradient(px + 37, py + 22, 2, px + 37, py + 22, 30);
    glow.addColorStop(0, 'rgba(255,214,120,0.95)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px + 4, py - 6, TILE - 8, 62);
    ctx.fillStyle = '#3a3428';
    ctx.fillRect(px + 33, py + 8, 8, 26);
    ctx.fillStyle = '#ffd678';
    roundRect(ctx, px + 29, py + 12, 16, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#3a3428';
    ctx.stroke();
  } else if (kind === 'R') {
    ctx.fillStyle = '#57636a';
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 64);
    ctx.lineTo(px + 22, py + 26);
    ctx.lineTo(px + 44, py + 16);
    ctx.lineTo(px + 64, py + 44);
    ctx.lineTo(px + 62, py + 64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7e8b92';
    ctx.beginPath();
    ctx.moveTo(px + 22, py + 26);
    ctx.lineTo(px + 44, py + 16);
    ctx.lineTo(px + 46, py + 44);
    ctx.lineTo(px + 28, py + 50);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255,255,230,0.35)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(px + 8 + tileHash(x, y, i) * 56, py + 8 + tileHash(y, x, i) * 56, 3, 3);
    }
  }

  ctx.strokeStyle = 'rgba(20,40,30,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawOverlays(ctx, state, ui, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time / 260);
  // Movement tiles first, translucent blue so terrain and units stay readable underneath.
  if (ui.moveTiles) {
    for (const entry of ui.moveTiles.values()) {
      if (entry.cost === 0) continue;
      const px = BOARD_X + entry.x * TILE, py = BOARD_Y + entry.y * TILE;
      ctx.fillStyle = `rgba(50,140,255,${0.20 + pulse * 0.07})`;
      roundRect(ctx, px + 4, py + 4, TILE - 8, TILE - 8, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,200,255,0.85)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Strike-range diamond on top: red wash plus a firm red border, readable over the blue.
  if (ui.attackTiles) {
    for (const t of ui.attackTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = 'rgba(230,60,50,0.15)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(255,70,58,0.9)';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  if (ui.abilityTiles) {
    for (const t of ui.abilityTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = `rgba(255,150,40,${0.28 + pulse * 0.14})`;
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  if (ui.pathPreview && ui.pathPreview.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 4;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ui.pathPreview.forEach((p, i) => {
      const { px, py } = tileCenter(p.x, p.y);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Red corner brackets on every enemy the selected hero can strike right now.
  for (const enemy of ui.strikeTargets || []) {
    const px = BOARD_X + enemy.x * TILE, py = BOARD_Y + enemy.y * TILE;
    ctx.strokeStyle = '#ff4b3e';
    ctx.lineWidth = 4;
    const c = 15, inset = 3;
    for (const [cx, cy, sx, sy] of [
      [px + inset, py + inset, 1, 1], [px + TILE - inset, py + inset, -1, 1],
      [px + inset, py + TILE - inset, 1, -1], [px + TILE - inset, py + TILE - inset, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * c, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, cy + sy * c);
      ctx.stroke();
    }
  }
  if (ui.hoverTile) {
    const px = BOARD_X + ui.hoverTile.x * TILE, py = BOARD_Y + ui.hoverTile.y * TILE;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  if (ui.cursorTile && ui.keyboardCursor) {
    const px = BOARD_X + ui.cursorTile.x * TILE, py = BOARD_Y + ui.cursorTile.y * TILE;
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
    ctx.setLineDash([]);
  }
}

// One procedural silhouette per class: hat, weapon and cloak shape all differ at a glance.
export function drawUnitFigure(ctx, unit, px, py, scale = 1, time = 0) {
  const s = scale * (unit.key === 'brute' || unit.key === 'captain' ? 1.14 : 1);
  const bob = Math.sin(time / 480 + unit.id * 1.7) * 1.6;
  ctx.save();
  ctx.translate(px, py + bob);
  ctx.scale(s, s);
  if (unit.flash > 0) ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(unit.flash * 18));

  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(0, 24, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cloak / body
  ctx.fillStyle = unit.color;
  ctx.beginPath();
  ctx.moveTo(-13, 24);
  ctx.lineTo(-9, -8);
  ctx.quadraticCurveTo(0, -14, 9, -8);
  ctx.lineTo(13, 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = unit.dark;
  ctx.beginPath();
  ctx.moveTo(-13, 24);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-2, -10);
  ctx.lineTo(-3, 24);
  ctx.closePath();
  ctx.fill();
  // Belt
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(-10, 10, 20, 4);
  ctx.fillStyle = '#ffd678';
  ctx.fillRect(-3, 10, 6, 4);

  // Head
  ctx.fillStyle = unit.side === 'hero' ? '#f2c79b' : '#c9b8a6';
  ctx.beginPath();
  ctx.arc(0, -17, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#26303a';
  ctx.fillRect(-5, -19, 3, 3);
  ctx.fillRect(3, -19, 3, 3);

  ctx.strokeStyle = '#e8e2d4';
  ctx.fillStyle = unit.dark;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  switch (unit.icon) {
    case 'shield': // Bram: helm plume + tower shield + lantern
      ctx.fillStyle = '#c8ccd2';
      ctx.beginPath(); ctx.arc(0, -20, 10, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#e4572e';
      ctx.fillRect(-2, -36, 4, 9);
      ctx.fillStyle = '#8a5416';
      roundRect(ctx, 8, -8, 16, 30, 5); ctx.fill();
      ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#ffd678';
      ctx.beginPath(); ctx.arc(16, 4, 5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'bow': // Sela: hood + tall bow
      ctx.fillStyle = unit.dark;
      ctx.beginPath();
      ctx.moveTo(-11, -12); ctx.quadraticCurveTo(0, -34, 11, -12);
      ctx.quadraticCurveTo(0, -20, -11, -12); ctx.fill();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(14, 0, 19, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = '#f4f0e2'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(14 + 19 * Math.cos(-1.25), 19 * Math.sin(-1.25));
      ctx.lineTo(14 + 19 * Math.cos(1.25), 19 * Math.sin(1.25));
      ctx.stroke();
      break;
    case 'cross': // Mira: white coif + mending staff
      ctx.fillStyle = '#f4f6f8';
      ctx.beginPath(); ctx.arc(0, -20, 10.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(15, 22); ctx.lineTo(15, -24); ctx.stroke();
      ctx.strokeStyle = '#2ec4a6'; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(15, -32); ctx.lineTo(15, -18);
      ctx.moveTo(8, -25); ctx.lineTo(22, -25);
      ctx.stroke();
      break;
    case 'dagger': // Kip: hood + twin daggers + scarf
      ctx.fillStyle = unit.dark;
      ctx.beginPath();
      ctx.moveTo(-11, -10); ctx.quadraticCurveTo(-2, -34, 12, -22);
      ctx.quadraticCurveTo(6, -14, 11, -8); ctx.quadraticCurveTo(0, -16, -11, -10); ctx.fill();
      ctx.fillStyle = '#e4572e';
      ctx.fillRect(-9, -9, 18, 5);
      ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-13, 8); ctx.lineTo(-22, -4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13, 8); ctx.lineTo(22, -4); ctx.stroke();
      break;
    case 'star': // Orin: pointed hat + star orb
      ctx.fillStyle = unit.dark;
      ctx.beginPath();
      ctx.moveTo(-13, -20); ctx.lineTo(3, -44); ctx.lineTo(13, -20); ctx.closePath(); ctx.fill();
      ctx.fillRect(-15, -22, 30, 4);
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath(); ctx.arc(3, -44, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5e3a96'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(15, 22); ctx.lineTo(15, -16); ctx.stroke();
      ctx.fillStyle = '#c9a6ff';
      ctx.beginPath(); ctx.arc(15, -22, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(13, -24, 2.4, 0, Math.PI * 2); ctx.fill();
      break;
    case 'cutlass': // deckhand: bandana + curved cutlass
      ctx.fillStyle = '#37474f';
      ctx.beginPath(); ctx.arc(0, -20, 10, Math.PI, 0); ctx.fill();
      ctx.fillRect(-10, -21, 20, 4);
      ctx.strokeStyle = '#dfe6ea'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(12, 2, 17, -1.5, 0.5); ctx.stroke();
      break;
    case 'pistol': // pistoleer: tricorn + pistol
      ctx.fillStyle = '#2e2a3a';
      ctx.beginPath(); ctx.ellipse(0, -23, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-8, -30, 16, 8);
      ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(24, -3); ctx.stroke();
      ctx.strokeStyle = '#9aa4ac'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(20, -4); ctx.lineTo(29, -6); ctx.stroke();
      break;
    case 'anchor': // brute: bald, huge anchor
      ctx.fillStyle = '#d8b08c';
      ctx.beginPath(); ctx.arc(0, -19, 10, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#37474f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(16, -20); ctx.lineTo(16, 18); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -24, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, 8, 13, 0.25, Math.PI - 0.25); ctx.stroke();
      break;
    case 'fog': // fogcaller: pale mask + mist wisps
      ctx.fillStyle = '#e8f2ee';
      ctx.beginPath(); ctx.ellipse(0, -17, 8.5, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#17352e';
      ctx.beginPath(); ctx.arc(-3.5, -18, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3.5, -18, 2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(190,235,225,0.9)'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-14 + i * 13, -30 - (i % 2) * 5, 6, Math.PI * 0.1, Math.PI * 0.9, true);
        ctx.stroke();
      }
      break;
    case 'captain': // Vex: red coat, tall hat, gale sabre
      ctx.fillStyle = '#26303a';
      ctx.fillRect(-9, -38, 18, 15);
      ctx.beginPath(); ctx.ellipse(0, -23, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd678';
      ctx.fillRect(-9, -27, 18, 4);
      ctx.strokeStyle = '#eef3f6'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(11, 6); ctx.quadraticCurveTo(26, -6, 24, -24); ctx.stroke();
      ctx.fillStyle = '#ffd678';
      ctx.fillRect(-4, -4, 8, 8);
      break;
    default:
      break;
  }
  ctx.restore();
}

function drawUnitOnBoard(ctx, state, unit, ui, time) {
  const { px, py } = tileCenter(unit.drawX, unit.drawY);
  const cx = px + unit.lungeX, cy = py + unit.lungeY;
  const isSelected = ui.selectedId === unit.id;
  const isActiveEnemy = state.activeEnemyId === unit.id;

  // Team ring under the unit: gold for heroes, red for pirates.
  ctx.strokeStyle = unit.side === 'hero' ? '#ffd24d' : '#ff5a4d';
  ctx.lineWidth = isSelected || isActiveEnemy ? 4.5 : 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 26, 24, 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (isSelected) {
    const pulse = 3 + Math.sin(time / 220) * 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 26, 28 + pulse, 10 + pulse * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 52);
    ctx.lineTo(cx + 8, cy - 52);
    ctx.lineTo(cx, cy - 40);
    ctx.closePath();
    ctx.fill();
  }

  const dimmed = unit.side === 'hero' && state.phase === 'player' && unit.hasActed;
  if (dimmed) ctx.globalAlpha = 0.55;
  drawUnitFigure(ctx, unit, cx, cy - 2, 1, time);
  ctx.globalAlpha = 1;

  // Shield bubble
  if (unit.shield > 0) {
    ctx.strokeStyle = 'rgba(110,200,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 27, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#bfe6ff';
    ctx.font = 'bold 13px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛨' + unit.shield, cx + 26, cy - 22);
  }

  // HP bar + number, big enough to read on the shrunk cover.
  const barW = 52, barX = cx - barW / 2, barY = cy + 29;
  ctx.fillStyle = 'rgba(10,18,24,0.85)';
  roundRect(ctx, barX - 2, barY - 2, barW + 4, 13, 4);
  ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#58d977' : frac > 0.28 ? '#ffb347' : '#ff5a4d';
  if (frac > 0) {
    roundRect(ctx, barX, barY, barW * frac, 9, 3);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${unit.hp}`, cx, barY + 9);

  if (dimmed) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Trebuchet MS, sans-serif';
    ctx.fillText('✓', cx + 25, cy - 26);
  }
  if (unit.cooldownLeft > 0 && unit.side === 'hero') {
    ctx.fillStyle = 'rgba(10,18,24,0.8)';
    ctx.beginPath(); ctx.arc(cx - 26, cy - 26, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd24d';
    ctx.font = 'bold 12px Trebuchet MS, sans-serif';
    ctx.fillText(String(unit.cooldownLeft), cx - 26, cy - 22);
  }
}

function drawEffects(ctx, state) {
  for (const fx of state.fx) {
    if (fx.kind === 'floater') {
      const rise = (1 - fx.t) * 44;
      ctx.globalAlpha = Math.min(1, fx.t * 2.2);
      ctx.font = `900 ${fx.big ? 34 : 25}px Trebuchet MS, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(8,14,20,0.9)';
      const { px, py } = tileCenter(fx.x, fx.y);
      ctx.strokeText(fx.text, px, py - 34 - rise);
      ctx.fillStyle = fx.color;
      ctx.fillText(fx.text, px, py - 34 - rise);
      ctx.globalAlpha = 1;
    } else if (fx.kind === 'projectile') {
      const from = tileCenter(fx.fromX, fx.fromY);
      const to = tileCenter(fx.toX, fx.toY);
      const p = 1 - fx.t;
      const px = from.px + (to.px - from.px) * p;
      const py = from.py - 18 + (to.py - from.py) * p - Math.sin(p * Math.PI) * 26;
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.arc(px, py, fx.radius || 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - (to.px - from.px) * 0.08, py - (to.py - from.py) * 0.08 + 4);
      ctx.lineTo(px, py);
      ctx.stroke();
    } else if (fx.kind === 'burst') {
      const { px, py } = tileCenter(fx.x, fx.y);
      const radius = (1 - fx.t) * (fx.radius || 46);
      ctx.globalAlpha = fx.t * 0.85;
      ctx.strokeStyle = fx.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(4, radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (fx.kind === 'tileflash') {
      const px = BOARD_X + fx.x * TILE, py = BOARD_Y + fx.y * TILE;
      ctx.globalAlpha = fx.t * 0.55;
      ctx.fillStyle = fx.color;
      ctx.fillRect(px, py, TILE, TILE);
      ctx.globalAlpha = 1;
    }
  }
}

export function drawBoard(ctx, state, ui, time) {
  // Island drop shadow so the map visibly ends at the sea.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, BOARD_X - 6, BOARD_Y - 4, BOARD_W + 12, BOARD_H + 14, 14);
  ctx.fill();
  for (let y = 0; y < BOARD_ROWS; y++)
    for (let x = 0; x < BOARD_COLS; x++)
      drawTerrainTile(ctx, state, x, y, time);
  drawOverlays(ctx, state, ui, time);
  const sorted = [...state.units].filter((u) => u.alive)
    .sort((a, b) => a.drawY - b.drawY);
  for (const unit of sorted) drawUnitOnBoard(ctx, state, unit, ui, time);
  // Fallen marker for a just-defeated unit kept on stage (victory shot).
  for (const unit of state.units) {
    if (unit.alive || !unit.fallenShown) continue;
    const { px, py } = tileCenter(unit.x, unit.y);
    ctx.save();
    ctx.translate(px, py + 16);
    ctx.rotate(-Math.PI / 2.3);
    ctx.globalAlpha = 0.75;
    drawUnitFigure(ctx, unit, 0, 0, 0.95, 0);
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕', px + 24, py - 14);
  }
  drawEffects(ctx, state);
  ctx.strokeStyle = 'rgba(255,210,120,0.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, BOARD_X - 3, BOARD_Y - 3, BOARD_W + 6, BOARD_H + 6, 10);
  ctx.stroke();
}

export { tileKey };
