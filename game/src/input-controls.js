// Mouse and keyboard input: converts raw events into board tiles, buttons and command intents.
import { BOARD_X, BOARD_Y, TILE } from './render-board.js';
import { BOARD_COLS, BOARD_ROWS } from './terrain-maps.js';
import { buttonRects } from './render-panels.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (800 / rect.height),
  };
}

export function tileAtPoint(point) {
  const x = Math.floor((point.x - BOARD_X) / TILE);
  const y = Math.floor((point.y - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= BOARD_COLS || y >= BOARD_ROWS) return null;
  return { x, y };
}

export function buttonAtPoint(point, names) {
  const rects = buttonRects();
  for (const name of names) {
    const r = rects[name];
    if (r && point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h)
      return name;
  }
  return null;
}

const KEY_COMMANDS = {
  Tab: 'next-hero',
  ' ': 'end-turn',
  Enter: 'confirm',
  Escape: 'cancel',
  q: 'ability', Q: 'ability',
  h: 'help', H: 'help',
  m: 'mute', M: 'mute',
  w: 'cursor-up', W: 'cursor-up', ArrowUp: 'cursor-up',
  s: 'cursor-down', S: 'cursor-down', ArrowDown: 'cursor-down',
  a: 'cursor-left', A: 'cursor-left', ArrowLeft: 'cursor-left',
  d: 'cursor-right', D: 'cursor-right', ArrowRight: 'cursor-right',
  1: 'hero-1', 2: 'hero-2', 3: 'hero-3', 4: 'hero-4', 5: 'hero-5',
};

export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointermove', (event) => {
    handlers.onHover(canvasPoint(canvas, event));
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    handlers.onClick(canvasPoint(canvas, event));
  });
  canvas.addEventListener('pointerleave', () => handlers.onHover(null));
  window.addEventListener('keydown', (event) => {
    const command = KEY_COMMANDS[event.key];
    if (!command) return;
    event.preventDefault();
    handlers.onCommand(command);
  });
}
