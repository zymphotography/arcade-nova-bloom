// Nova Bloom tuning: every number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 16,
  accel: 2400,
  maxSpeed: 430,
  drag: 3.2,
  fireInterval: 0.14,
  invulnerable: 2.0,
  bulletSpeed: 780,
};

export const LIVES = 3;

/** Seconds a kill chain stays alive; each kill inside the window raises the combo. */
export const COMBO_WINDOW = 2.5;

/** Enemy kinds, each with its own shape, motion and worth. */
export const ENEMY = {
  mite: { hp: 1, radius: 14, speed: 95, score: 10, turn: 2.4 },
  pod: { hp: 3, radius: 23, speed: 52, score: 25, turn: 1.2 },
  wasp: { hp: 2, radius: 15, speed: 185, score: 20, turn: 3.6 },
};

export const NECTAR = {
  radius: 9,
  fall: 64,
  magnet: 150,
  collect: 30,
  score: 50,
  /** Chance a slain enemy leaves a nectar drop; pods always leave one. */
  dropChance: 0.35,
};

/** How many of each enemy a wave plans, and how fast they arrive. */
export const WAVE = {
  mites: (n) => 4 + 2 * n,
  pods: (n) => 1 + Math.floor(n / 2),
  wasps: (n) => Math.floor(n * 0.8),
  spawnGap: (n) => Math.max(0.28, 0.85 - n * 0.05),
  clearBonus: (n) => 100 * n,
  intermission: 2.5,
};

export const POOL = { bullets: 96, enemies: 64, nectar: 32, particles: 256 };

export const PALETTE = {
  backdrop: '#070412',
  skyTop: '#160a33',
  skyBottom: '#04202b',
  nebulaPink: '#ff4fd8',
  nebulaTeal: '#22e6c8',
  nebulaViolet: '#7b5cff',
  star: '#d8f4ff',
  player: '#ffe45e',
  playerGlow: '#ffb52e',
  bullet: '#8ef6ff',
  mite: '#ff4f7e',
  miteCore: '#c2144a',
  pod: '#b6ff5e',
  podCore: '#3f9e2e',
  wasp: '#ffd23e',
  waspStripe: '#2b1a05',
  nectar: '#ffc93e',
  text: '#f2f7ff',
  muted: '#9fb4d8',
  panel: '#120a2ef2',
  danger: '#ff5e6e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'nova-bloom.best';
