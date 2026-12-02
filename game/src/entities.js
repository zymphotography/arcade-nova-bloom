// The things that live in the garden: the firefly ship's bullets, the three
// enemy kinds, nectar drops and explosion sparks. This file only makes them and
// moves them; the game file owns score, lives and waves.

import { ENEMY, FIELD, NECTAR, PLAYER } from './config.js';
import { range } from './random.js';

export const KIND_MITE = 'mite';
export const KIND_POD = 'pod';
export const KIND_WASP = 'wasp';

export function makePlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height - 110,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    invulnerable: 0,
    fireTimer: 0,
    wing: 0,
  };
}

export function makeBullet(x, y, angle) {
  return {
    x,
    y,
    vx: Math.cos(angle) * PLAYER.bulletSpeed,
    vy: Math.sin(angle) * PLAYER.bulletSpeed,
    radius: 4,
    life: 1.1,
  };
}

export function makeEnemy(kind, x, y, random) {
  const def = ENEMY[kind];
  const angle = range(random, 0, Math.PI * 2);
  return {
    kind,
    x,
    y,
    vx: Math.cos(angle) * def.speed * 0.4,
    vy: Math.sin(angle) * def.speed * 0.4,
    hp: def.hp,
    radius: def.radius,
    score: def.score,
    seed: random(),
    wobble: 0,
    dash: range(random, 2.5, 5),
  };
}

export function makeNectar(x, y, random) {
  return {
    x,
    y,
    vx: range(random, -24, 24),
    vy: NECTAR.fall,
    radius: NECTAR.radius,
    sway: range(random, 0, Math.PI * 2),
  };
}

export function makeParticle(x, y, color, random) {
  const angle = range(random, 0, Math.PI * 2);
  const speed = range(random, 40, 260);
  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    life: range(random, 0.3, 0.8),
    maxLife: 0.8,
    color,
    size: range(random, 2, 5),
  };
}

/** True when two circles touch. */
export function touches(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const reach = a.radius + b.radius;
  return dx * dx + dy * dy < reach * reach;
}

/**
 * Steer one enemy for a step. Mites home in on the player, pods drift down with
 * a sway, and wasps weave sideways and then dash at the player.
 */
export function steerEnemy(enemy, player, dt, random) {
  const def = ENEMY[enemy.kind];
  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const nx = dx / dist;
  const ny = dy / dist;
  enemy.wobble += dt;
  if (enemy.kind === KIND_MITE) {
    enemy.vx += (nx * def.speed - enemy.vx) * Math.min(1, def.turn * dt);
    enemy.vy += (ny * def.speed - enemy.vy) * Math.min(1, def.turn * dt);
  } else if (enemy.kind === KIND_POD) {
    const sway = Math.sin(enemy.wobble * 1.6 + enemy.seed * 6.28) * 46;
    enemy.vx += (sway - enemy.vx) * Math.min(1, def.turn * dt);
    enemy.vy += (def.speed - enemy.vy) * Math.min(1, def.turn * dt);
  } else {
    // Wasp: weave across the line to the player, dashing every few seconds.
    enemy.dash -= dt;
    const weave = Math.sin(enemy.wobble * 5 + enemy.seed * 6.28);
    const px = -ny * weave;
    const py = nx * weave;
    const speed = enemy.dash < 0.7 ? def.speed * 1.9 : def.speed;
    if (enemy.dash <= 0) enemy.dash = range(random, 2.8, 4.6);
    enemy.vx += ((nx + px) * speed - enemy.vx) * Math.min(1, def.turn * dt);
    enemy.vy += ((ny + py) * speed - enemy.vy) * Math.min(1, def.turn * dt);
  }
  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  // Pods that drift off the bottom loop back to the top instead of vanishing.
  if (enemy.kind === KIND_POD && enemy.y > FIELD.height + 40) {
    enemy.y = -40;
    enemy.x = random() * FIELD.width;
  }
  if (enemy.x < -60) enemy.x = -60;
  if (enemy.x > FIELD.width + 60) enemy.x = FIELD.width + 60;
  if (enemy.y < -80) enemy.y = -80;
}
