// Every tuning number and colour in one place. The playfield is a fixed 1280x800 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800, groundY: 700 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Pixels the world scrolls for each metre the turkey runs. */
export const PX_PER_METRE = 40;

/** The forest gate that ends the run, in metres from the start. */
export const ESCAPE_DISTANCE = 3000;

export const PLAYER = {
  x: 220,
  width: 64,
  height: 78,
  jumpVelocity: 1350,
  flapVelocity: 800,
  gravity: 3400,
  /** Extra gravity while rising with the jump key released: short hops. */
  jumpCutGravity: 3400,
  /** Seconds after leaving a ledge a jump still works. */
  coyoteTime: 0.12,
  /** Seconds a jump pressed just before landing is remembered. */
  jumpBuffer: 0.12,
  dashTime: 0.35,
  dashCooldown: 1.6,
  invulnerable: 1.6,
};

export const LIVES = 3;

/** The farmer starts this far behind the turkey, in metres; 0 means caught. */
export const FARMER = {
  startGap: 12,
  maxGap: 12,
  stumbleCost: 3.5,
  dashPush: 1.6,
  recoverPerSecond: 0.18,
};

/** How fast the run gets: metres per second at the start, gained per 100 m, and the cap. */
export const SPEED = { start: 7.2, perHundredMetres: 0.5, max: 16.5 };

export const OBSTACLE = {
  interval: 1.15,
  intervalScale: 0.9,
  minInterval: 0.5,
  /** No obstacle at all before this distance: the run opens gently. */
  firstFromMetres: 150,
  /** Only low fences and pumpkins until this distance. */
  easyUntilMetres: 500,
  ovenFromMetres: 700,
  doubleFromMetres: 1200,
};

export const PICKUP = {
  cornPoints: 10,
  piePoints: 25,
  interval: 1.1,
  intervalJitter: 0.9,
};

/** A wooden distance sign every this many metres. */
export const MARKER_EVERY_METRES = 500;

/** Particles: dust at the turkey's feet, feathers on a stumble, sparks on a pickup. */
export const PARTICLES = {
  dustEvery: 0.13,
  dustCount: 1,
  landBurst: 7,
  featherBurst: 12,
  sparkleBurst: 7,
  dashStreaks: 9,
};

export const PALETTE = {
  skyTop: '#2b1d4e',
  skyMid: '#b34a6b',
  skyLow: '#f08a4b',
  sun: '#ffd98a',
  sunGlow: 'rgba(255, 190, 110, 0.35)',
  cloud: 'rgba(255, 214, 180, 0.5)',
  hillFar: '#6b3a63',
  hillNear: '#4c2a4e',
  ground: '#7a4a28',
  groundTop: '#9c6a35',
  grass: '#5d8a3c',
  grassDark: '#4a7030',
  tree: '#3d5a2a',
  treeTrunk: '#5a3a22',
  pumpkin: '#e8722a',
  barn: '#8a2f2a',
  barnRoof: '#5f1f1c',
  farmhouse: '#e8d9b0',
  fence: '#8a6a42',
  hay: '#e8c25a',
  hayBand: '#c79a3a',
  oven: '#3a3f4a',
  ovenDoor: '#ff9a3c',
  knifeBlade: '#d7dde6',
  knifeHandle: '#4a2c14',
  turkeyBody: '#8a5230',
  turkeyWing: '#6e3f22',
  turkeyTail: ['#a0522d', '#d2691e', '#e8a33c', '#c96a2e', '#8a4a1e'],
  turkeyHead: '#e8e2d4',
  turkeyBeak: '#f2a93b',
  turkeyWattle: '#e5534b',
  turkeyLeg: '#e8a33c',
  farmerSkin: '#e8b88a',
  farmerHat: '#5a4632',
  farmerShirt: '#3f6db0',
  farmerOveralls: '#2f4a6e',
  farmerBoot: '#4a2c14',
  gate: '#3d5a2a',
  gatePost: '#5a3a22',
  panel: 'rgba(20, 12, 32, 0.72)',
  panelEdge: 'rgba(255, 220, 160, 0.35)',
  text: '#fff6e8',
  muted: '#d8bfa8',
  heart: '#ff5a6e',
  danger: '#ff3b30',
  dangerOk: '#7ddc6a',
  gold: '#ffd23c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score and best distance are kept between visits (this browser only). */
export const BEST_KEY = 'gobble-dash.best';
export const BEST_DISTANCE_KEY = 'gobble-dash.best-distance';
