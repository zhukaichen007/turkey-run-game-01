// Gobble Run: every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. The turkey runs from the farmyard, through the barn,
// to the kitchen, and escapes into the woods at 1000 metres.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Metres to freedom: reaching this distance wins the run. */
export const ESCAPE_DISTANCE = 1000;

export const TURKEY = {
  x: 220,
  width: 62,
  height: 84,
  slideHeight: 38,
  /** A floaty jump: 0.85 s in the air, 233 px high, so an obstacle passes
      under the turkey near the apex of the jump. */
  jumpVelocity: -1100,
  gravity: 2600,
  /** Seconds of mercy after a hit, during which the turkey flashes and cannot be hit again. */
  invulnerable: 1.6,
};

export const LIVES = 3;

/** How far, in pixels, the farmer trails behind the turkey. A hit drags him 100 px closer. */
export const FARMER = {
  gapStart: 150,
  gapMin: 34,
  gapMax: 170,
  hitDrag: 100,
  recoverPerSecond: 7,
};

export const SPEED = {
  start: 380,
  perMetre: 0.24,
  max: 660,
  /** Metres the turkey covers per pixel scrolled. */
  metresPerPixel: 0.03,
};

/** Obstacle kinds. jump: clear it by jumping. knife: slide under the swinging blade. */
export const OBSTACLES = {
  fence: { width: 48, height: 56, kind: 'jump' },
  hay: { width: 74, height: 88, kind: 'jump' },
  pumpkin: { width: 46, height: 38, kind: 'jump' },
  oven: { width: 118, height: 102, kind: 'jump' },
  knife: { width: 60, height: 60, kind: 'knife', chain: 470, pivotY: 40, radius: 34 },
};

export const SPAWN = {
  /** Seconds between obstacle spawns at the start of a stage, shrinking as the run goes on. */
  intervalStart: 1.25,
  intervalMin: 0.62,
  intervalPerMetre: 0.00045,
  /** Corn spawns roughly this often, in little arcs the turkey can hop through. */
  cornInterval: 1.9,
  cornChance: 0.75,
  goldenChance: 0.12,
  featherChance: 0.1,
};

export const SCORE = {
  corn: 10,
  goldenCorn: 50,
  perMetre: 1,
  dodge: 2,
};

export const STAGES = [
  { name: 'THE FARMYARD', from: 0, sky: ['#f7c873', '#f2a65a'], ground: '#8a6b3f', grass: '#7da05c' },
  { name: 'THE BARN', from: 300, sky: ['#e8956b', '#d96f4e'], ground: '#7d5a38', grass: '#6f8f4e' },
  { name: 'THE KITCHEN', from: 650, sky: ['#c96a5e', '#a34a52'], ground: '#6b4a3a', grass: '#5f7a48' },
];

export const PALETTE = {
  turkeyBody: '#8a5230',
  turkeyDark: '#6b3d22',
  turkeyLight: '#b07a45',
  tail: ['#a0522d', '#d2691e', '#e8a33c', '#c94f38'],
  head: '#e8e0d0',
  beak: '#e8a33c',
  wattle: '#e5534b',
  farmerShirt: '#b8452f',
  farmerOveralls: '#3f5a7a',
  farmerHat: '#d9b96a',
  farmerSkin: '#e8b98a',
  ovenBody: '#5a5f6b',
  ovenGlow: '#ff9a3c',
  knifeBlade: '#dfe5ec',
  knifeHandle: '#7a4a26',
  corn: '#f2c94c',
  cornHusk: '#5f9e4d',
  hay: '#d9a441',
  fence: '#7a5230',
  pumpkin: '#e07830',
  text: '#fff8ec',
  textDark: '#3a2415',
  panel: 'rgba(58, 36, 21, 0.82)',
  heart: '#e5534b',
  heartEmpty: 'rgba(255, 248, 236, 0.35)',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
