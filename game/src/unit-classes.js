// The five lantern-keeper heroes and the fog-pirate crew: stats, silhouettes and one signature ability each.
export const HERO_CLASSES = [
  {
    key: 'warden', name: 'Bram', title: 'Lantern Warden', role: 'Tank · melee',
    hp: 38, move: 4, range: 1, damage: 9, accuracy: 90, speed: 5,
    color: '#f2a541', dark: '#8a5416', icon: 'shield',
    ability: { name: 'Shieldwall', cooldown: 3, kind: 'shield', range: 0,
      text: 'Bram and adjacent allies gain 7 shield.' },
  },
  {
    key: 'archer', name: 'Sela', title: 'Gull Archer', role: 'Ranged · bow',
    hp: 24, move: 5, range: 3, damage: 9, accuracy: 88, speed: 8,
    color: '#57c785', dark: '#256b43', icon: 'bow',
    ability: { name: 'Longshot', cooldown: 2, kind: 'longshot', range: 5,
      text: 'One arrow at range 5, +5 damage, -10% hit.' },
  },
  {
    key: 'mender', name: 'Mira', title: 'Tide Mender', role: 'Support · healer',
    hp: 26, move: 5, range: 2, damage: 6, accuracy: 85, speed: 7,
    color: '#6fc3df', dark: '#2b6b84', icon: 'cross',
    ability: { name: 'Mend', cooldown: 2, kind: 'heal', range: 3,
      text: 'Restore 13 HP to an ally within 3 tiles.' },
  },
  {
    key: 'scout', name: 'Kip', title: 'Reef Scout', role: 'Scout · fast blade',
    hp: 26, move: 7, range: 1, damage: 8, accuracy: 94, speed: 10,
    color: '#e8d44d', dark: '#8a7a16', icon: 'dagger',
    ability: { name: 'Slipstream', cooldown: 3, kind: 'dash', range: 4,
      text: 'Dash up to 4 more tiles, then still attack.' },
  },
  {
    key: 'mage', name: 'Orin', title: 'Star Mage', role: 'Mage · area blast',
    hp: 22, move: 4, range: 3, damage: 9, accuracy: 84, speed: 6,
    color: '#b388eb', dark: '#5e3a96', icon: 'star',
    ability: { name: 'Starfall', cooldown: 3, kind: 'aoe', range: 4,
      text: 'Blast a 3x3 patch: 8 damage to every pirate inside.' },
  },
];

export const ENEMY_CLASSES = {
  deckhand: {
    key: 'deckhand', name: 'Fog Deckhand', title: 'Cutlass pirate', role: 'Melee',
    hp: 18, move: 5, range: 1, damage: 6, accuracy: 86, speed: 6,
    color: '#5b7a8c', dark: '#2e4350', icon: 'cutlass',
    ability: { name: 'Lunge', cooldown: 3, kind: 'lunge', range: 1, text: '+4 damage lunge.' },
  },
  pistoleer: {
    key: 'pistoleer', name: 'Mist Pistoleer', title: 'Pistol pirate', role: 'Ranged',
    hp: 16, move: 4, range: 3, damage: 6, accuracy: 82, speed: 7,
    color: '#7a6a9c', dark: '#443a5e', icon: 'pistol',
    ability: { name: 'Deadeye', cooldown: 3, kind: 'longshot', range: 4, text: 'Long pistol shot.' },
  },
  brute: {
    key: 'brute', name: 'Harbour Brute', title: 'Anchor swinger', role: 'Brute · melee',
    hp: 32, move: 4, range: 1, damage: 9, accuracy: 80, speed: 4,
    color: '#9c5a4a', dark: '#5e3226', icon: 'anchor',
    ability: { name: 'Anchor Slam', cooldown: 3, kind: 'slam', range: 1, text: 'Heavy slam, knockback.' },
  },
  fogcaller: {
    key: 'fogcaller', name: 'Fogcaller', title: 'Mist shaman', role: 'Support · magic',
    hp: 18, move: 4, range: 3, damage: 5, accuracy: 84, speed: 6,
    color: '#4a9c8c', dark: '#265e52', icon: 'fog',
    ability: { name: 'Mist Mend', cooldown: 2, kind: 'heal', range: 3, text: 'Heals a wounded pirate.' },
  },
  captain: {
    key: 'captain', name: 'Captain Vex', title: 'Fog captain', role: 'Boss · melee',
    hp: 40, move: 5, range: 1, damage: 10, accuracy: 90, speed: 8,
    color: '#c9403d', dark: '#6e1f1d', icon: 'captain',
    ability: { name: 'Gale Cut', cooldown: 2, kind: 'lunge', range: 1, text: '+5 damage gale cut.' },
  },
};

let nextUnitId = 1;

export function makeUnit(classDef, side, x, y, levelBonus = 0) {
  const hp = classDef.hp + levelBonus * 2;
  return {
    id: nextUnitId++, side, key: classDef.key,
    name: classDef.name, title: classDef.title, role: classDef.role,
    icon: classDef.icon, color: classDef.color, dark: classDef.dark,
    x, y, drawX: x, drawY: y,
    maxHp: hp, hp, shield: 0,
    move: classDef.move, range: classDef.range,
    damage: classDef.damage + levelBonus, accuracy: classDef.accuracy,
    speed: classDef.speed, ability: classDef.ability,
    cooldownLeft: 0, hasMoved: false, hasActed: false, alive: true,
    flash: 0, lungeX: 0, lungeY: 0,
  };
}

export function resetUnitIds() { nextUnitId = 1; }
