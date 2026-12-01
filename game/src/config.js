// Nova Bloom — balance numbers. One place for every tunable value, so a wave
// can be retuned by editing this file alone.
export const STAGE_W = 1280;
export const STAGE_H = 720;
export const TICK = 1 / 60;
export const BEST_STORE_KEY = 'nova-bloom-best';

export const SHIP_RADIUS = 16;
export const SHIP_SPEED = 360;
export const SHOT_GAP = 0.14;
export const SHOT_SPEED = 660;
export const SHOT_RADIUS = 5;
export const SPINE_SPEED = 240;
export const SPINE_RADIUS = 6;
export const LIVES_AT_START = 3;
export const LIVES_AT_MOST = 5;
export const GRACE_AFTER_HIT = 1.6;
export const CHAIN_WINDOW = 2.5;

// What each pest is: health, speed, size, points, and what it costs the wave.
export const PESTS = {
  mite: { hp: 1, speed: 165, radius: 13, points: 10, cost: 1, color: '#ff5d8f' },
  pod: { hp: 3, speed: 58, radius: 23, points: 30, cost: 3, color: '#b388ff' },
  wasp: { hp: 2, speed: 105, radius: 16, points: 20, cost: 2, color: '#ffd23f' },
};

// How many spawn points a wave can spend; later waves buy more pests.
export function waveBudget(wave) {
  return 6 + wave * 4;
}

export const PALETTE = {
  skyTop: '#0b1030',
  skyBottom: '#1a0b2e',
  star: '#cfe8ff',
  ship: '#7df9d8',
  shipCore: '#eafffb',
  shot: '#ffe66d',
  nectar: '#ffd23f',
  heart: '#ff5d8f',
  bomb: '#7df9d8',
  ink: '#f4f7ff',
  faint: '#9fb2d8',
  gold: '#ffd23f',
  danger: '#ff5d5d',
};
