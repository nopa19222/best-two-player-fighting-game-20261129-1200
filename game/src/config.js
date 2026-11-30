// Ember Clash — config.js
// One clear job: every tunable number, control binding and fighter
// definition for the game. No logic lives here.

window.EC = window.EC || {};

EC.CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  groundY: 620,
  gravity: 0.7,
  walkSpeed: 4.2,
  jumpVelocity: -13,
  roundTime: 60,          // seconds per round
  roundsToWin: 2,         // first to 2 round wins takes the match
  fighterWidth: 64,       // body width used for push-apart and hit tests
  fighterHeight: 148,
  hitstopPunch: 3,        // frozen frames on a punch landing
  hitstopKick: 5,
  hitstopSpecial: 4,
  shakePunch: 4,          // screen shake pixels
  shakeKick: 9,
  meterPerHitDealt: 8,
  meterPerHitTaken: 5,
  specialMeterCost: 40,
  projectileSpeed: 7.5,
  projectileDamage: 9,
};

// Attack data: reach in pixels, damage, and frame counts at 60 fps.
// A move with a longer reach is slower to start and slower to recover:
// that is the match-up the rounds reward reading.
EC.MOVES = {
  punch: { name: 'Ember Jab',   reach: 78,  damage: 6,  startup: 4,  active: 3,  recover: 8,  stun: 14, knockback: 3 },
  kick:  { name: 'Heavy Kick',  reach: 108, damage: 11, startup: 8,  active: 4,  recover: 14, stun: 20, knockback: 7 },
  special: { name: 'Bolt',      reach: 0,   damage: 9,  startup: 10, active: 2,  recover: 16, stun: 18, knockback: 5 },
};

// Two original fighters, distinct in silhouette and colour.
EC.FIGHTERS = [
  {
    id: 'ember',
    name: 'EMBER',
    title: 'The Spark Brawler',
    body: '#ff5a2a',   // ember orange
    dark: '#a32e12',
    accent: '#ffb347', // flame gold
    skin: '#f2c29b',
    speed: 4.6,
    punchDamage: 6,
    kickDamage: 10,
    specialName: 'Fireball',
    specialColor: '#ff7a1a',
    specialGlow: '#ffd23e',
  },
  {
    id: 'frost',
    name: 'FROST',
    title: 'The Glacier Guard',
    body: '#2f9be8',   // glacier blue
    dark: '#155a8a',
    accent: '#bfefff', // ice white
    skin: '#e8c9a8',
    speed: 3.9,
    punchDamage: 7,
    kickDamage: 12,
    specialName: 'Icebolt',
    specialColor: '#6fd2ff',
    specialGlow: '#e8fbff',
  },
];

// Keyboard bindings. P1 left side, P2 right side, mouse for the menu.
EC.CONTROLS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', crouch: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', crouch: 'ArrowDown',
    punch: 'KeyN', kick: 'KeyM', special: 'Comma',
  },
};

EC.KEY_LABELS = {
  p1: [
    ['Move', 'A / D'], ['Jump', 'W'], ['Crouch', 'S'],
    ['Punch', 'F'], ['Kick', 'G'], ['Special', 'H'],
  ],
  p2: [
    ['Move', '← / →'], ['Jump', '↑'], ['Crouch', '↓'],
    ['Punch', 'N'], ['Kick', 'M'], ['Special', ','],
  ],
};
