// Demo scenes (?scene=cover|preview|enemy|victory): deterministic mid-battle
// states reached through the game's own rules and UI, for screenshots and demos.
function place(unit, x, y, hp, extra = {}) {
  unit.x = x; unit.y = y; unit.drawX = x; unit.drawY = y;
  if (hp !== undefined) unit.hp = hp;
  Object.assign(unit, extra);
  return unit;
}

function hero(state, name) {
  return state.units.find((u) => u.side === 'hero' && u.name === name);
}

function pirates(state, key) {
  return state.units.filter((u) => u.side === 'enemy' && u.key === key);
}

function baseScene(api, missionIndex, turn, logLines) {
  const state = api.createState(missionIndex);
  state.screen = 'playing';
  state.phase = 'player';
  state.turn = turn;
  state.log = logLines;
  state.banner = null;
  api.state = state;
  api.ui.mode = 'move';
  api.ui.message = '';
  api.ui.previewTargetId = null;
  api.ui.inspectId = null;
  api.ui.dangerOn = false;
  api.ui.undoMove = null;
  return state;
}

function setupCoverScene(api) {
  const state = baseScene(api, 0, 3, [
    'Kip darts through the swamp and cuts the deckhand for 8.',
    'Bram raises Shieldwall — Bram, Sela gain 7 shield.',
    'Mist Pistoleer misses Mira (rolled 71 vs 62% — pinewood cover -20%).',
    'Sela takes aim: blue moves, purple strikes. Hover = preview.',
  ]);
  place(hero(state, 'Bram'), 4, 3, 27, { shield: 7 });
  place(hero(state, 'Sela'), 3, 2, 22, { shield: 7 });
  place(hero(state, 'Mira'), 2, 4, 18);
  place(hero(state, 'Kip'), 5, 4, 20, { hasMoved: true, hasActed: true });
  place(hero(state, 'Orin'), 3, 5, 20);
  const [deckA, deckB] = pirates(state, 'deckhand');
  const [pistA, pistB] = pirates(state, 'pistoleer');
  place(deckA, 6, 2, 13);
  place(deckB, 7, 5, 20);
  place(pistA, 8, 1, 17);
  place(pistB, 8, 6, 12);
  place(pirates(state, 'brute')[0], 7, 3, 29);
  place(pirates(state, 'fogcaller')[0], 9, 4, 19);
  api.selectHero(hero(state, 'Sela'));
  api.ui.hoverTile = { x: deckA.x, y: deckA.y };
  api.ui.previewTargetId = deckA.id;
  api.ui.message = 'Sela: strike the bracketed pirate!';
}

function setupBlastScene(api) {
  const state = baseScene(api, 1, 4, [
    'Sela’s Longshot drops the pistoleer to 2 HP.',
    'Fogcaller mends the brute for 10 HP — kill the shaman first!',
    'Bram holds the pinewood: pirate shots suffer -20% cover.',
    'Orin readies Starfall over the clustered crew…',
  ]);
  place(hero(state, 'Bram'), 4, 2, 24, { shield: 7, hasMoved: true });
  place(hero(state, 'Sela'), 3, 4, 16, { hasActed: true, cooldownLeft: 1 });
  place(hero(state, 'Mira'), 2, 3, 24);
  place(hero(state, 'Kip'), 6, 6, 19);
  place(hero(state, 'Orin'), 4, 3, 20);
  const [deckA, deckB, deckC] = pirates(state, 'deckhand');
  const [pistA, pistB] = pirates(state, 'pistoleer');
  const brute = pirates(state, 'brute')[0];
  place(deckA, 7, 2, 15);
  place(deckB, 8, 5, 20);
  place(deckC, 6, 0, 11);
  place(pistA, 9, 2, 2);
  place(pistB, 7, 6, 17);
  place(brute, 7, 3, 26);
  place(pirates(state, 'fogcaller')[0], 8, 4, 19);
  api.selectHero(hero(state, 'Orin'));
  api.ui.mode = 'ability';
  api.ui.hoverTile = { x: brute.x, y: brute.y };
  api.ui.previewTargetId = brute.id;
  api.ui.message = 'Starfall: 3 pirates in the blast!';
}

function setupPirateTurnScene(api) {
  const state = baseScene(api, 2, 5, [
    'Orin’s Starfall blasts deckhand, brute for 8.',
    'Captain Vex uses Gale Cut — Bram takes 17, shield absorbs 7.',
    'Mist Pistoleer misses Sela (rolled 88 vs 72% — high ground cover).',
    'Danger zone (D): red hatching = pirate reach next turn.',
  ]);
  // Danger zone on for this scene: hatched pirate reach under the action,
  // DANGER button lit, hover-tile threat count in the panel.
  api.ui.dangerOn = true;
  state.phase = 'enemy';
  place(hero(state, 'Bram'), 5, 3, 13, { shield: 0 });
  place(hero(state, 'Sela'), 4, 2, 15);
  place(hero(state, 'Mira'), 3, 4, 21);
  place(hero(state, 'Kip'), 6, 5, 17);
  place(hero(state, 'Orin'), 4, 5, 14);
  const [deckA, deckB, deckC] = pirates(state, 'deckhand');
  const [pistA, pistB] = pirates(state, 'pistoleer');
  const brute = pirates(state, 'brute')[0];
  place(deckA, 7, 2, 12);
  place(deckB, 8, 5, 20);
  place(deckC, 7, 6, 9);
  place(pistA, 9, 1, 17);
  place(pistB, 9, 6, 8);
  place(brute, 6, 3, 21, { hasMoved: true });
  place(pirates(state, 'fogcaller')[0], 10, 4, 19);
  place(pirates(state, 'captain')[0], 8, 4, 31);
  api.ui.selectedId = hero(state, 'Bram').id;
  api.ui.inspectId = brute.id;
  state.activeEnemyId = brute.id;
  state.banner = { text: 'PIRATE TURN', color: 'rgba(96,32,28,0.94)', t: 1.2 };
  state.fx = [
    { kind: 'floater', x: 5, y: 3, t: 1.1, text: '-12', color: '#ff6b5c', big: true },
    { kind: 'floater', x: 4, y: 2, t: 1.1, text: 'MISS', color: '#cfe8f2' },
    { kind: 'burst', x: 5, y: 3, t: 0.6, color: '#ffb3a3', radius: 44 },
    { kind: 'projectile', fromX: 9, fromY: 1, toX: 5, toY: 2, t: 0.3, color: '#c9a6ff', radius: 5 },
  ];
  api.ui.hoverTile = { x: brute.x, y: brute.y };
}

function setupVictoryScene(api) {
  const state = baseScene(api, 2, 6, [
    'Sela’s Longshot crits Captain Vex for 20 CRITICAL.',
    'Kip slips in and finishes the captain — down!',
    'The fog breaks. The great lantern burns on.',
    'Mission 3 cleared with 4 heroes standing.',
  ]);
  state.screen = 'victory';
  state.piratesSunk = 5;
  place(hero(state, 'Bram'), 6, 3, 18, { shield: 4 });
  place(hero(state, 'Sela'), 5, 2, 15);
  place(hero(state, 'Mira'), 4, 4, 0, { alive: false });
  place(hero(state, 'Kip'), 7, 4, 12);
  place(hero(state, 'Orin'), 5, 5, 17);
  const [deckA, deckB, deckC] = pirates(state, 'deckhand');
  const [pistA, pistB] = pirates(state, 'pistoleer');
  place(deckA, 7, 2, 0, { alive: false });
  place(deckB, 8, 5, 6);
  place(deckC, 7, 6, 0, { alive: false });
  place(pistA, 9, 1, 0, { alive: false });
  place(pistB, 9, 6, 5);
  place(pirates(state, 'brute')[0], 8, 3, 0, { alive: false });
  place(pirates(state, 'fogcaller')[0], 10, 4, 7);
  place(pirates(state, 'captain')[0], 8, 4, 0, { alive: false, fallenShown: true });
  api.ui.selectedId = hero(state, 'Kip').id;
  api.ui.hoverTile = null;
}

const SCENES = {
  cover: setupCoverScene,
  preview: setupBlastScene,
  enemy: setupPirateTurnScene,
  victory: setupVictoryScene,
};

export function applyDemoScene(name, api) {
  const scene = SCENES[name];
  if (scene) scene(api);
}
