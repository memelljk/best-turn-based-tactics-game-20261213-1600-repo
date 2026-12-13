// Terrain definitions and the three mission maps: every tile type changes movement, accuracy or damage.
export const BOARD_COLS = 11;
export const BOARD_ROWS = 8;

export const TERRAIN = {
  '.': { name: 'Meadow', moveCost: 1, cover: 0, passable: true, note: 'open ground' },
  F: { name: 'Pinewood', moveCost: 2, cover: 20, passable: true, note: 'cover: attackers -20% hit' },
  H: { name: 'High rock', moveCost: 2, cover: 0, passable: true, note: '+1 range, +2 damage from here' },
  S: { name: 'Tide swamp', moveCost: 2, cover: 0, passable: true, note: 'slow: costs 2 to enter' },
  B: { name: 'Lantern bastion', moveCost: 1, cover: 15, passable: true, note: 'cover -15% hit, seize it in mission 2' },
  W: { name: 'Sea', moveCost: 99, cover: 0, passable: false, note: 'impassable water' },
  R: { name: 'Reef rock', moveCost: 99, cover: 0, passable: false, note: 'impassable rock' },
};

export const MISSIONS = [
  {
    id: 1,
    title: 'Mission 1 — First Fog on Gullrock',
    objective: 'Rout every fog-pirate on Gullrock Isle.',
    objectiveKind: 'rout',
    parTurns: 6,
    map: [
      'WW..F...F.W',
      'W...FF.H..W',
      '..S....F...',
      '.F..HH...F.',
      '....SS..R..',
      '.H..S...FF.',
      'W..F....H.W',
      'WW...F...WW',
    ],
    heroes: [[1, 3], [1, 2], [0, 4], [2, 4], [1, 5]],
    enemies: [
      ['deckhand', 8, 2], ['deckhand', 9, 4], ['pistoleer', 9, 1],
      ['pistoleer', 8, 6], ['brute', 9, 3], ['fogcaller', 10, 5],
    ],
  },
  {
    id: 2,
    title: 'Mission 2 — Seize the Drowned Bastion',
    objective: 'Hold the lantern bastion at end of your turn, or rout the crew.',
    objectiveKind: 'seize',
    parTurns: 7,
    map: [
      'WW.F..B..FW',
      'W...S....WW',
      '..FF.SS.H..',
      '.H...SS..F.',
      '....WW...R.',
      '.F..WW.F...',
      'W..S....H.W',
      'WW..F.F..WW',
    ],
    heroes: [[1, 3], [1, 2], [0, 4], [2, 5], [1, 6]],
    enemies: [
      ['deckhand', 7, 2], ['deckhand', 8, 4], ['pistoleer', 9, 2],
      ['pistoleer', 7, 6], ['brute', 8, 1], ['fogcaller', 9, 5], ['deckhand', 6, 0],
    ],
  },
  {
    id: 3,
    title: 'Mission 3 — Sink Captain Vex',
    objective: 'Defeat Captain Vex before the fog swallows the light.',
    objectiveKind: 'captain',
    parTurns: 8,
    map: [
      'WWF..H..F.W',
      'W..FF...R.W',
      '..S...FF...',
      '.H..B....H.',
      '...SS.WW.F.',
      '.F...WW..S.',
      'W..H....F.W',
      'WW.F..H..WW',
    ],
    heroes: [[1, 3], [1, 2], [0, 4], [2, 4], [1, 5]],
    enemies: [
      ['deckhand', 7, 2], ['deckhand', 8, 5], ['pistoleer', 9, 1],
      ['pistoleer', 9, 6], ['brute', 8, 3], ['fogcaller', 10, 4],
      ['captain', 9, 4], ['deckhand', 7, 6],
    ],
  },
];

export function terrainAt(mission, x, y) {
  if (x < 0 || y < 0 || x >= BOARD_COLS || y >= BOARD_ROWS) return TERRAIN.W;
  return TERRAIN[mission.map[y][x]] || TERRAIN['.'];
}

export function terrainCharAt(mission, x, y) {
  if (x < 0 || y < 0 || x >= BOARD_COLS || y >= BOARD_ROWS) return 'W';
  return mission.map[y][x];
}

export function bastionTile(mission) {
  for (let y = 0; y < BOARD_ROWS; y++)
    for (let x = 0; x < BOARD_COLS; x++)
      if (mission.map[y][x] === 'B') return { x, y };
  return null;
}
