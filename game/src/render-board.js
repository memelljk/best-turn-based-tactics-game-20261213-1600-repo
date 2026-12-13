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
  // Each terrain owns a hue family so it reads at a glance, even shrunk:
  // meadow = light yellow-green, pinewood = deep forest green, swamp = muddy
  // blue-teal, high rock = warm tan, bastion = grey stone, sea = deep blue.
  const bases = {
    '.': checker ? '#96c45f' : '#8ab856',
    F: checker ? '#2e5c39' : '#274f31',
    H: checker ? '#c8a869' : '#bb9c5c',
    S: checker ? '#4e7268' : '#45665e',
    B: checker ? '#8d9299' : '#7e858d',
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
    // Dense dark pines: five layered trees, near-black green against the meadow.
    for (let i = 0; i < 5; i++) {
      const tx = px + 11 + tileHash(x, y, i) * 52;
      const ty = py + 38 + tileHash(y, x, i) * 26;
      const tall = 34 + tileHash(x, y, 20 + i) * 14;
      ctx.fillStyle = '#4a3220';
      ctx.fillRect(tx - 2.5, ty, 5, 10);
      ctx.fillStyle = i % 2 ? '#173d24' : '#1e4d2c';
      ctx.beginPath();
      ctx.moveTo(tx, ty - tall);
      ctx.lineTo(tx - 15, ty + 3);
      ctx.lineTo(tx + 15, ty + 3);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx, ty - tall - 12);
      ctx.lineTo(tx - 10, ty - tall * 0.45);
      ctx.lineTo(tx + 10, ty - tall * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(150,220,150,0.5)';
      ctx.beginPath();
      ctx.arc(tx, ty - tall - 12, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'H') {
    // Warm crag with a bright sunlit peak — the +range tile you spot instantly.
    ctx.fillStyle = '#8a6c3c';
    ctx.beginPath();
    ctx.moveTo(px + 5, py + 66);
    ctx.lineTo(px + 37, py + 8);
    ctx.lineTo(px + 69, py + 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8844e';
    ctx.beginPath();
    ctx.moveTo(px + 37, py + 8);
    ctx.lineTo(px + 69, py + 66);
    ctx.lineTo(px + 37, py + 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4e3b2';
    ctx.beginPath();
    ctx.moveTo(px + 37, py + 8);
    ctx.lineTo(px + 50, py + 32);
    ctx.lineTo(px + 41, py + 38);
    ctx.lineTo(px + 34, py + 30);
    ctx.lineTo(px + 25, py + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff8e2';
    ctx.beginPath();
    ctx.moveTo(px + 37, py + 8);
    ctx.lineTo(px + 44, py + 22);
    ctx.lineTo(px + 37, py + 26);
    ctx.lineTo(px + 31, py + 21);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5e4c2c';
    ctx.font = '900 16px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲', px + 37, py + 72);
  } else if (kind === 'S') {
    // Glossy standing pools, lily pads and tall cattail reeds on muddy teal.
    ctx.fillStyle = 'rgba(64,52,34,0.45)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(px + 15 + tileHash(x, y, 30 + i) * 44, py + 18 + tileHash(y, x, 30 + i) * 40,
        16, 8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
      const cxp = px + 16 + tileHash(x, y, i) * 42;
      const cyp = py + 16 + tileHash(y, x, i) * 42;
      ctx.fillStyle = 'rgba(46,143,163,0.88)';
      ctx.beginPath();
      ctx.ellipse(cxp, cyp, 13, 6.5, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(210,245,250,0.7)';
      ctx.beginPath();
      ctx.ellipse(cxp - 4, cyp - 2, 5, 1.9, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3f9e57';
      ctx.beginPath();
      ctx.arc(cxp + 7, cyp + 2, 4.5, 0.4, Math.PI * 1.85);
      ctx.lineTo(cxp + 7, cyp + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const rx = px + 8 + tileHash(x, y, 9 + i) * 58;
      const top = py + 30 + tileHash(y, x, 9 + i) * 14;
      ctx.strokeStyle = '#7fae4e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rx, py + 70);
      ctx.quadraticCurveTo(rx + 2, (top + py + 70) / 2, rx + 5, top);
      ctx.stroke();
      if (i % 2 === 0) {
        ctx.fillStyle = '#6e4a26';
        roundRect(ctx, rx + 3, top - 11, 5, 13, 2.5);
        ctx.fill();
      }
    }
  } else if (kind === 'B') {
    // Grey stone bastion: brick courses across the whole tile, battlements,
    // and one big burning lantern you can see from across the board.
    ctx.strokeStyle = 'rgba(52,58,64,0.75)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      const by = py + 18 + row * 15;
      ctx.beginPath();
      ctx.moveTo(px + 2, by); ctx.lineTo(px + TILE - 2, by);
      ctx.stroke();
      for (let col = 0; col < 3; col++) {
        const bx = px + 14 + col * 24 + (row % 2) * 12;
        ctx.beginPath();
        ctx.moveTo(bx, by); ctx.lineTo(bx, by + 15);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#6b727a';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 4 + i * 18, py + 2, 11, 12);
    ctx.fillStyle = '#565e66';
    ctx.fillRect(px + 2, py + 12, TILE - 4, 6);
    const glow = ctx.createRadialGradient(px + 37, py + 40, 3, px + 37, py + 40, 42);
    glow.addColorStop(0, 'rgba(255,205,90,0.95)');
    glow.addColorStop(0.55, 'rgba(255,170,60,0.45)');
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(px - 6, py - 2, TILE + 12, TILE + 6);
    ctx.fillStyle = '#33302a';
    ctx.fillRect(px + 34, py + 52, 6, 18);
    ctx.fillRect(px + 26, py + 68, 22, 4);
    ctx.beginPath();
    ctx.moveTo(px + 22, py + 26);
    ctx.lineTo(px + 37, py + 15);
    ctx.lineTo(px + 52, py + 26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd24d';
    roundRect(ctx, px + 25, py + 26, 24, 27, 4);
    ctx.fill();
    ctx.strokeStyle = '#33302a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(px + 37, py + 40, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(51,48,42,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 37, py + 26); ctx.lineTo(px + 37, py + 53);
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
    // Open meadow: pale grass flecks and a flower or two, nothing to hide behind.
    ctx.fillStyle = 'rgba(240,255,205,0.38)';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(px + 8 + tileHash(x, y, i) * 56, py + 8 + tileHash(y, x, i) * 56, 4, 3);
    }
    if (tileHash(x, y, 40) > 0.45) {
      ctx.fillStyle = 'rgba(255,240,150,0.85)';
      ctx.beginPath();
      ctx.arc(px + 12 + tileHash(x, y, 41) * 50, py + 12 + tileHash(y, x, 41) * 50,
        2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = 'rgba(20,40,30,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

// Thin diagonal hatching clipped to one tile: strike tiles lean one way,
// danger-zone tiles the other, so the two reds never read as the same thing.
function hatchTile(ctx, px, py, color, slope, spacing = 15, width = 2) {
  ctx.save();
  roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  for (let d = -TILE; d < TILE * 2; d += spacing) {
    if (slope > 0) { ctx.moveTo(px + d, py); ctx.lineTo(px + d + TILE, py + TILE); }
    else { ctx.moveTo(px + d + TILE, py); ctx.lineTo(px + d, py + TILE); }
  }
  ctx.stroke();
  ctx.restore();
}

function drawOverlays(ctx, state, ui, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time / 260);
  // Danger zone first, underneath everything: pale red tint + diagonal
  // hatching on every tile pirates can attack next turn. It never covers
  // the hero's own move/strike overlay drawn over it.
  if (ui.dangerOn && ui.dangerTiles) {
    for (const tile of ui.dangerTiles.values()) {
      const px = BOARD_X + tile.x * TILE, py = BOARD_Y + tile.y * TILE;
      ctx.fillStyle = 'rgba(230,50,40,0.06)';
      roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9);
      ctx.fill();
      // Sparse, faint hatching: the zone reads as a warning wash while the
      // terrain and units underneath stay fully legible.
      hatchTile(ctx, px, py, 'rgba(255,72,52,0.30)', -1, 24, 1.6);
    }
  }
  // Range overlays are translucent tints (alpha ~0.3) with firm borders:
  // the terrain and any unit under them stay readable — the overlay
  // annotates the board, it never hides it.
  // Blue tint + centre dot = can move there, red tint + hatching = can
  // strike there, pale purple tint + dot = both.
  const moveKeys = new Set();
  if (ui.moveTiles) {
    for (const entry of ui.moveTiles.values())
      if (entry.cost > 0) moveKeys.add(tileKey(entry.x, entry.y));
  }
  const strikeKeys = new Set((ui.attackTiles || []).map((t) => tileKey(t.x, t.y)));
  if (ui.moveTiles) {
    for (const entry of ui.moveTiles.values()) {
      if (entry.cost === 0 || strikeKeys.has(tileKey(entry.x, entry.y))) continue;
      const px = BOARD_X + entry.x * TILE, py = BOARD_Y + entry.y * TILE;
      ctx.fillStyle = `rgba(30,120,255,${0.30 + pulse * 0.06})`;
      roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9);
      ctx.fill();
      ctx.strokeStyle = '#7cc4ff';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(16,60,110,0.8)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  if (ui.attackTiles) {
    for (const t of ui.attackTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      const both = moveKeys.has(tileKey(t.x, t.y));
      ctx.fillStyle = both
        ? `rgba(170,95,240,${0.32 + pulse * 0.06})`
        : `rgba(235,45,35,${0.28 + pulse * 0.06})`;
      roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9);
      ctx.fill();
      if (!both) hatchTile(ctx, px, py, 'rgba(255,92,72,0.62)', 1, 14, 2.2);
      ctx.strokeStyle = both ? '#d9a5ff' : '#ff4638';
      ctx.lineWidth = 3.5;
      roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9);
      ctx.stroke();
      if (both) {
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.beginPath();
        ctx.arc(px + TILE / 2, py + TILE / 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(70,25,110,0.8)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }
  }
  // Mend targets: green tint + ring on each ally Mira can reach.
  if (ui.abilityTiles && ui.abilityTiles.length && !ui.blastCenter) {
    for (const t of ui.abilityTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = `rgba(46,200,110,${0.26 + pulse * 0.06})`;
      roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 9);
      ctx.fill();
      ctx.strokeStyle = '#58d977';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  }
  // Ability patch (Starfall 3x3): translucent orange tint — terrain still
  // reads through it — heavy border, one frame around the whole patch so
  // its shape reads as a single blast.
  if (ui.abilityTiles && ui.abilityTiles.length && ui.blastCenter) {
    for (const t of ui.abilityTiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = `rgba(255,105,0,${0.34 + pulse * 0.08})`;
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(255,170,60,0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
    const xs = ui.abilityTiles.map((t) => t.x), ys = ui.abilityTiles.map((t) => t.y);
    const bx = BOARD_X + Math.min(...xs) * TILE, by = BOARD_Y + Math.min(...ys) * TILE;
    const bw = (Math.max(...xs) - Math.min(...xs) + 1) * TILE;
    const bh = (Math.max(...ys) - Math.min(...ys) + 1) * TILE;
    ctx.strokeStyle = '#ff7a00';
    ctx.lineWidth = 6;
    roundRect(ctx, bx + 3, by + 3, bw - 6, bh - 6, 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    roundRect(ctx, bx + 8, by + 8, bw - 16, bh - 16, 9);
    ctx.stroke();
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
  // Big red corner brackets + crosshair ticks on every enemy in strike range.
  for (const enemy of ui.strikeTargets || []) {
    const px = BOARD_X + enemy.x * TILE, py = BOARD_Y + enemy.y * TILE;
    const c = 24, inset = 2;
    for (const [stroke, width] of [['rgba(20,8,8,0.85)', 9], ['#ff2d20', 6]]) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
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
    // Crosshair diamond above the target's head.
    const hx = px + TILE / 2, hy = py - 13;
    ctx.fillStyle = '#ff2d20';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 9); ctx.lineTo(hx + 8, hy); ctx.lineTo(hx, hy + 9); ctx.lineTo(hx - 8, hy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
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

  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 24, 20, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cloak / body with a dark outline so the silhouette pops off any terrain.
  ctx.fillStyle = unit.color;
  ctx.beginPath();
  ctx.moveTo(-14, 24);
  ctx.lineTo(-10, -8);
  ctx.quadraticCurveTo(0, -15, 10, -8);
  ctx.lineTo(14, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,24,30,0.75)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = unit.dark;
  ctx.beginPath();
  ctx.moveTo(-14, 24);
  ctx.lineTo(-10, -8);
  ctx.lineTo(-2, -11);
  ctx.lineTo(-3, 24);
  ctx.closePath();
  ctx.fill();
  // Belt
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(-11, 10, 22, 4.5);
  ctx.fillStyle = '#ffd678';
  ctx.fillRect(-3.5, 10, 7, 4.5);

  // Head
  ctx.fillStyle = unit.side === 'hero' ? '#f2c79b' : '#c9b8a6';
  ctx.beginPath();
  ctx.arc(0, -17, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,24,30,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#26303a';
  ctx.fillRect(-5.5, -19, 3.4, 3.4);
  ctx.fillRect(2.5, -19, 3.4, 3.4);

  ctx.strokeStyle = '#e8e2d4';
  ctx.fillStyle = unit.dark;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  switch (unit.icon) {
    case 'shield': // Bram: plumed helm + huge tower shield with a lit lantern
      ctx.fillStyle = '#d6dbe0';
      ctx.beginPath(); ctx.arc(0, -20, 11, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(18,24,30,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = '#e4572e';
      ctx.beginPath();
      ctx.moveTo(-3, -28); ctx.quadraticCurveTo(0, -44, 5, -30);
      ctx.quadraticCurveTo(1, -34, -3, -28); ctx.fill();
      ctx.fillStyle = '#8a5416';
      roundRect(ctx, 7, -12, 21, 37, 6); ctx.fill();
      ctx.strokeStyle = '#ffd678'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.fillStyle = '#ffd24d';
      roundRect(ctx, 12, -4, 11, 15, 3); ctx.fill();
      ctx.strokeStyle = '#5e3a10'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.ellipse(17.5, 3.5, 3, 5, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'bow': // Sela: hood + bow taller than she is, arrow nocked
      ctx.fillStyle = unit.dark;
      ctx.beginPath();
      ctx.moveTo(-12, -11); ctx.quadraticCurveTo(0, -37, 12, -11);
      ctx.quadraticCurveTo(0, -21, -12, -11); ctx.fill();
      ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(13, -2, 25, -1.3, 1.3); ctx.stroke();
      ctx.strokeStyle = '#f4f0e2'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(13 + 25 * Math.cos(-1.3), -2 + 25 * Math.sin(-1.3));
      ctx.lineTo(13 + 25 * Math.cos(1.3), -2 + 25 * Math.sin(1.3));
      ctx.stroke();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(34, -2); ctx.stroke();
      ctx.fillStyle = '#dfe6ea';
      ctx.beginPath();
      ctx.moveTo(34, -2); ctx.lineTo(27, -6); ctx.lineTo(27, 2); ctx.closePath(); ctx.fill();
      break;
    case 'cross': // Mira: white coif + tall mending staff, glowing cross
      ctx.fillStyle = '#f4f6f8';
      ctx.beginPath(); ctx.arc(0, -20, 11.5, Math.PI * 0.92, Math.PI * 2.08); ctx.fill();
      ctx.strokeStyle = 'rgba(18,24,30,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(16, -26); ctx.stroke();
      ctx.strokeStyle = 'rgba(46,196,166,0.45)'; ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(16, -38); ctx.lineTo(16, -19);
      ctx.moveTo(6.5, -28.5); ctx.lineTo(25.5, -28.5);
      ctx.stroke();
      ctx.strokeStyle = '#2ec4a6'; ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(16, -38); ctx.lineTo(16, -19);
      ctx.moveTo(6.5, -28.5); ctx.lineTo(25.5, -28.5);
      ctx.stroke();
      break;
    case 'dagger': // Kip: hood + twin long daggers + orange scarf
      ctx.fillStyle = unit.dark;
      ctx.beginPath();
      ctx.moveTo(-12, -9); ctx.quadraticCurveTo(-2, -38, 13, -24);
      ctx.quadraticCurveTo(6, -14, 12, -7); ctx.quadraticCurveTo(0, -17, -12, -9); ctx.fill();
      ctx.fillStyle = '#e4572e';
      ctx.fillRect(-10, -9, 20, 6);
      ctx.beginPath();
      ctx.moveTo(8, -3); ctx.lineTo(16, 8); ctx.lineTo(10, 10); ctx.lineTo(4, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#eef3f6'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-13, 10); ctx.lineTo(-26, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(13, 10); ctx.lineTo(26, -6); ctx.stroke();
      break;
    case 'star': // Orin: tall pointed mage hat + glowing star orb
      ctx.fillStyle = unit.dark;
      ctx.beginPath();
      ctx.moveTo(-14, -20); ctx.quadraticCurveTo(-2, -40, 6, -52);
      ctx.quadraticCurveTo(10, -36, 14, -20); ctx.closePath(); ctx.fill();
      ctx.fillRect(-17, -23, 34, 5);
      ctx.fillStyle = '#ffe14d';
      ctx.beginPath(); ctx.arc(6, -52, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5e3a96'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(16, 24); ctx.lineTo(16, -18); ctx.stroke();
      ctx.fillStyle = 'rgba(201,166,255,0.4)';
      ctx.beginPath(); ctx.arc(16, -26, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c9a6ff';
      ctx.beginPath(); ctx.arc(16, -26, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(13, -29, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'cutlass': // deckhand: red bandana + big curved cutlass
      ctx.fillStyle = '#b03030';
      ctx.beginPath(); ctx.arc(0, -20, 11, Math.PI, 0); ctx.fill();
      ctx.fillRect(-11, -22, 22, 5);
      ctx.beginPath();
      ctx.moveTo(-10, -18); ctx.lineTo(-17, -6); ctx.lineTo(-11, -5); ctx.lineTo(-7, -15);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#eef3f6'; ctx.lineWidth = 5.5;
      ctx.beginPath(); ctx.arc(11, 0, 22, -1.55, 0.55); ctx.stroke();
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(9, 12); ctx.lineTo(15, 18); ctx.stroke();
      break;
    case 'pistol': // pistoleer: wide tricorn + long pistol, smoke wisp
      ctx.fillStyle = '#2e2a3a';
      ctx.beginPath(); ctx.ellipse(0, -23, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-9, -33, 18, 10);
      ctx.fillStyle = '#ffd678';
      ctx.fillRect(-9, -25, 18, 3);
      ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(9, 4); ctx.lineTo(22, -2); ctx.stroke();
      ctx.strokeStyle = '#c8d2d8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(19, -3); ctx.lineTo(33, -7); ctx.stroke();
      ctx.strokeStyle = 'rgba(220,235,240,0.8)'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(35, -13, 5, Math.PI * 0.1, Math.PI * 1.1, true); ctx.stroke();
      break;
    case 'anchor': // brute: bald, anchor nearly as tall as he is
      ctx.fillStyle = '#d8b08c';
      ctx.beginPath(); ctx.arc(0, -19, 11, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#37474f';
      ctx.fillRect(-11, -21, 22, 4);
      ctx.strokeStyle = '#2e3a42'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(17, -24); ctx.lineTo(17, 20); ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(17, -29, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(28, -14); ctx.stroke();
      ctx.lineWidth = 6.5;
      ctx.beginPath(); ctx.arc(17, 6, 16, 0.2, Math.PI - 0.2); ctx.stroke();
      ctx.fillStyle = '#2e3a42';
      ctx.beginPath();
      ctx.moveTo(1, 12); ctx.lineTo(-3, 2); ctx.lineTo(7, 6); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(33, 12); ctx.lineTo(37, 2); ctx.lineTo(27, 6); ctx.closePath(); ctx.fill();
      break;
    case 'fog': // fogcaller: pale mask, horned hood, mist wisps
      ctx.fillStyle = unit.dark;
      ctx.beginPath();
      ctx.moveTo(-13, -8); ctx.quadraticCurveTo(-14, -34, 0, -36);
      ctx.quadraticCurveTo(14, -34, 13, -8); ctx.quadraticCurveTo(0, -15, -13, -8);
      ctx.fill();
      ctx.fillStyle = '#e8f2ee';
      ctx.beginPath(); ctx.ellipse(0, -17, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#17352e';
      ctx.beginPath(); ctx.arc(-3.8, -18, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(3.8, -18, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -10, 2.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(190,235,225,0.95)'; ctx.lineWidth = 4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-16 + i * 15, -38 - (i % 2) * 6, 7.5, Math.PI * 0.1, Math.PI * 0.9, true);
        ctx.stroke();
      }
      break;
    case 'captain': // Vex: tall captain hat, gold epaulettes, gale sabre
      ctx.fillStyle = '#26303a';
      ctx.fillRect(-10, -44, 20, 19);
      ctx.beginPath(); ctx.ellipse(0, -25, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd678';
      ctx.fillRect(-10, -30, 20, 5);
      ctx.beginPath(); ctx.arc(0, -37, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(-16, -11, 9, 5);
      ctx.fillRect(7, -11, 9, 5);
      ctx.strokeStyle = '#eef3f6'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(12, 8); ctx.quadraticCurveTo(30, -6, 27, -30); ctx.stroke();
      ctx.fillStyle = '#ffd678';
      ctx.fillRect(-4.5, -4, 9, 9);
      break;
    default:
      break;
  }
  ctx.restore();
}

const BOARD_UNIT_SCALE = 1.28;

function drawUnitOnBoard(ctx, state, unit, ui, time) {
  const { px, py } = tileCenter(unit.drawX, unit.drawY);
  const cx = px + unit.lungeX, cy = py + unit.lungeY;
  const isSelected = ui.selectedId === unit.id;
  const isActiveEnemy = state.activeEnemyId === unit.id;

  // Team ring under the unit: bright green heroes, bright red pirates,
  // thick with a dark under-stroke so the side reads before the sprite does.
  ctx.strokeStyle = 'rgba(10,16,20,0.65)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 25, 29, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = unit.side === 'hero' ? '#2fe673' : '#ff3527';
  ctx.lineWidth = isSelected || isActiveEnemy ? 7 : 5.5;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 25, 29, 10, 0, 0, Math.PI * 2);
  ctx.stroke();
  if (isSelected || isActiveEnemy) {
    const pulse = 3 + Math.sin(time / 220) * 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 25, 34 + pulse, 12 + pulse * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const dimmed = unit.side === 'hero' && state.phase === 'player' && unit.hasActed;
  if (dimmed) ctx.globalAlpha = 0.55;
  drawUnitFigure(ctx, unit, cx, cy - 5, BOARD_UNIT_SCALE, time);
  ctx.globalAlpha = 1;

  // Shield bubble
  if (unit.shield > 0) {
    ctx.strokeStyle = 'rgba(110,200,255,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 8, 34, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// HP pills and badges draw in their own pass after every figure, so a tall
// sprite in the row below can never cover the pill of the unit above it.
function drawUnitPill(ctx, state, unit, ui) {
  const { px, py } = tileCenter(unit.drawX, unit.drawY);
  const cx = px + unit.lungeX, cy = py + unit.lungeY;
  const isSelected = ui.selectedId === unit.id;

  if (isSelected) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(10,16,20,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 11, cy - 72);
    ctx.lineTo(cx + 11, cy - 72);
    ctx.lineTo(cx, cy - 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (unit.shield > 0) {
    ctx.fillStyle = 'rgba(10,30,44,0.92)';
    roundRect(ctx, cx + 18, cy - 52, 34, 20, 6);
    ctx.fill();
    ctx.strokeStyle = '#6ec8ff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#bfe6ff';
    ctx.font = '900 14px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛨' + unit.shield, cx + 35, cy - 37);
  }

  // HP pill: wide bar, bold number with a dark outline, readable at 768px.
  const barW = 62, barX = cx - barW / 2, barY = cy + 28;
  ctx.fillStyle = 'rgba(8,14,20,0.92)';
  roundRect(ctx, barX - 3, barY - 3, barW + 6, 21, 7);
  ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? 'rgba(47,230,115,0.9)' : 'rgba(255,53,39,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Pill fill is side colour only — heroes always green, pirates always
  // red, matching the base ring. Class colour lives on the sprite and
  // portrait, never on the HP pill, so the side reads at a glance.
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = unit.side === 'hero' ? '#2fbf5a' : '#d93a30';
  if (frac > 0) {
    roundRect(ctx, barX, barY, Math.max(10, barW * frac), 15, 5);
    ctx.fill();
  }
  ctx.font = '900 16px Trebuchet MS, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(8,14,20,0.9)';
  ctx.strokeText(`${unit.hp}`, cx, barY + 13);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${unit.hp}`, cx, barY + 13);

  const dimmed = unit.side === 'hero' && state.phase === 'player' && unit.hasActed;
  if (dimmed) {
    ctx.fillStyle = '#2e9e57';
    ctx.beginPath(); ctx.arc(cx + 30, cy - 38, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 16px Trebuchet MS, sans-serif';
    ctx.fillText('✓', cx + 30, cy - 32);
  }
  if (unit.cooldownLeft > 0 && unit.side === 'hero') {
    ctx.fillStyle = 'rgba(10,18,24,0.92)';
    ctx.beginPath(); ctx.arc(cx - 31, cy - 38, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffd24d';
    ctx.font = '900 15px Trebuchet MS, sans-serif';
    ctx.fillText(String(unit.cooldownLeft), cx - 31, cy - 32);
  }
}

// Blast preview labels: "3x3" tag on the patch plus the exact damage over
// every pirate inside it, skull when the blast would sink them.
function drawBlastPreview(ctx, ui) {
  if (!ui.blastCenter || !ui.abilityTiles || !ui.abilityTiles.length) return;
  const xs = ui.abilityTiles.map((t) => t.x), ys = ui.abilityTiles.map((t) => t.y);
  const bx = BOARD_X + Math.min(...xs) * TILE, by = BOARD_Y + Math.min(...ys) * TILE;
  const bw = (Math.max(...xs) - Math.min(...xs) + 1) * TILE;
  const bh = (Math.max(...ys) - Math.min(...ys) + 1) * TILE;
  const label = `★ 3×3 BLAST −${ui.blastDamage}`;
  ctx.font = '900 19px Trebuchet MS, sans-serif';
  const labelW = ctx.measureText(label).width + 26;
  // Tag straddles the patch's bottom edge, clear of the per-pirate pills.
  const lx = bx + bw / 2 - labelW / 2, ly = by + bh - 15;
  ctx.fillStyle = '#c75100';
  roundRect(ctx, lx, ly, labelW, 30, 9);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(label, bx + bw / 2, ly + 22);
  for (const pirate of ui.strikeTargets || []) {
    const { px, py } = tileCenter(pirate.x, pirate.y);
    const lethal = ui.blastDamage >= pirate.hp + pirate.shield;
    const text = lethal ? `−${ui.blastDamage} ☠` : `−${ui.blastDamage}`;
    ctx.font = '900 21px Trebuchet MS, sans-serif';
    const w = ctx.measureText(text).width + 20;
    ctx.fillStyle = lethal ? '#b02020' : '#e05e00';
    roundRect(ctx, px - w / 2, py - 66, w, 30, 9);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, px, py - 44);
  }
}

// Damage-preview pill over the hovered strike target: damage and hit chance
// on the board itself, mirroring the side panel forecast.
function drawPreviewPill(ctx, ui) {
  if (!ui.preview || ui.blastCenter) return;
  const { defender, forecast } = ui.preview;
  const { px, py } = tileCenter(defender.x, defender.y);
  const text = forecast.lethal
    ? `−${forecast.damage} ☠ · ${forecast.hit}%`
    : `−${forecast.damage} · ${forecast.hit}%`;
  ctx.font = '900 19px Trebuchet MS, sans-serif';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = forecast.lethal ? '#b02020' : 'rgba(90,24,20,0.95)';
  roundRect(ctx, px - w / 2, py - 68, w, 30, 9);
  ctx.fill();
  ctx.strokeStyle = '#ffb3a3';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, px, py - 46);
}

// Mend-preview pill over the hovered ally: exact heal that will land,
// after the max-HP cap, mirroring the side panel forecast.
function drawHealPreviewPill(ctx, ui) {
  if (!ui.healPreview) return;
  const { target, forecast } = ui.healPreview;
  const { px, py } = tileCenter(target.x, target.y);
  const text = `+${forecast.amount} HP`;
  ctx.font = '900 19px Trebuchet MS, sans-serif';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(18,84,44,0.96)';
  roundRect(ctx, px - w / 2, py - 68, w, 30, 9);
  ctx.fill();
  ctx.strokeStyle = '#58d977';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(text, px, py - 46);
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
  for (const unit of sorted) drawUnitPill(ctx, state, unit, ui);
  drawBlastPreview(ctx, ui);
  drawPreviewPill(ctx, ui);
  drawHealPreviewPill(ctx, ui);
  // Fallen marker for a just-defeated unit kept on the board (victory scene).
  for (const unit of state.units) {
    if (unit.alive || !unit.fallenShown) continue;
    const { px, py } = tileCenter(unit.x, unit.y);
    ctx.save();
    ctx.translate(px, py + 18);
    ctx.rotate(-Math.PI / 2.3);
    ctx.globalAlpha = 0.8;
    drawUnitFigure(ctx, unit, 0, 0, 1.2, 0);
    ctx.restore();
    ctx.fillStyle = '#b02020';
    ctx.beginPath(); ctx.arc(px + 27, py - 18, 14, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 19px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕', px + 27, py - 11);
  }
  drawEffects(ctx, state);
  ctx.strokeStyle = 'rgba(255,210,120,0.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, BOARD_X - 3, BOARD_Y - 3, BOARD_W + 6, BOARD_H + 6, 10);
  ctx.stroke();
}

export { tileKey };
