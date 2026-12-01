// Staged scenes for screenshots: each one builds a fixed, readable moment of
// the game — title, mid-wave action, a late-wave swarm, game over — paints it
// twice and sets window.__shotReady so the screenshot lands on a settled frame.
import { STAGE_H, STAGE_W } from './config.js';
import { burst, makeShip, spawnPest } from './entities.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function scatterPests(world, kinds, rng) {
  for (const kind of kinds) {
    spawnPest(world, kind, rng.range(80, STAGE_W - 80), rng.range(90, STAGE_H - 220));
  }
}

function scatterShots(world, count, rng) {
  const s = world.ship;
  for (let i = 0; i < count; i++) {
    const a = rng.range(-Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
    world.shots.push({
      x: s.x + Math.cos(a) * rng.range(40, 200),
      y: s.y + Math.sin(a) * rng.range(40, 200),
      vx: Math.cos(a) * 660,
      vy: Math.sin(a) * 660,
      radius: 5,
      life: 1.2,
    });
  }
}

export function stageShot(name, world, best) {
  const rng = world.rng;
  world.best = best;
  world.shots = [];
  world.spines = [];
  world.pests = [];
  world.pickups = [];
  world.particles = [];
  world.floats = [];
  world.bannerTimer = 0;
  world.shake = 0;
  world.flash = 0;
  if (name === 'title') {
    world.screen = SCREEN_TITLE;
    world.score = 0;
    world.lives = 3;
    world.wave = 0;
    scatterPests(world, ['mite', 'mite', 'pod', 'wasp', 'mite'], rng);
    return { screen: SCREEN_TITLE, best };
  }
  if (name === 'action') {
    world.screen = SCREEN_PLAY;
    world.score = 1240;
    world.lives = 3;
    world.wave = 3;
    world.chain = 9;
    world.multiplier = 3;
    world.chainTimer = 1.8;
    world.kills = 41;
    world.ship = makeShip(STAGE_W / 2, STAGE_H - 160);
    world.ship.angle = -Math.PI / 2 - 0.3;
    scatterPests(world, ['mite', 'mite', 'mite', 'pod', 'wasp', 'mite', 'wasp'], rng);
    scatterShots(world, 6, rng);
    world.spines.push({ x: 700, y: 300, vx: -120, vy: 200, radius: 6, life: 2 });
    world.spines.push({ x: 500, y: 260, vx: 90, vy: 210, radius: 6, life: 2 });
    world.pickups.push({ kind: 'nectar', x: 820, y: 420, vy: 46, life: 9 });
    burst(world, 420, 240, '#ff5d8f', 12, 200);
    burst(world, 880, 300, '#b388ff', 14, 200);
    world.floats.push({ x: 420, y: 210, text: '+30', life: 0.8, color: '#ff5d8f' });
    world.floats.push({ x: 880, y: 270, text: '+60', life: 0.8, color: '#b388ff' });
    return { screen: SCREEN_PLAY, best };
  }
  if (name === 'swarm') {
    world.screen = SCREEN_PLAY;
    world.score = 3120;
    world.lives = 2;
    world.wave = 6;
    world.chain = 17;
    world.multiplier = 5;
    world.chainTimer = 2.1;
    world.kills = 103;
    world.banner = 'WAVE 6';
    world.bannerTimer = 1.2;
    world.ship = makeShip(STAGE_W / 2 - 120, STAGE_H - 150);
    world.ship.angle = -Math.PI / 2 + 0.4;
    scatterPests(
      world,
      ['mite', 'mite', 'mite', 'mite', 'pod', 'pod', 'wasp', 'wasp', 'mite', 'mite', 'wasp', 'pod'],
      rng,
    );
    scatterShots(world, 9, rng);
    world.spines.push({ x: 640, y: 320, vx: -100, vy: 210, radius: 6, life: 2 });
    world.spines.push({ x: 760, y: 280, vx: 60, vy: 220, radius: 6, life: 2 });
    world.spines.push({ x: 420, y: 350, vx: 140, vy: 180, radius: 6, life: 2 });
    world.pickups.push({ kind: 'nectar', x: 900, y: 460, vy: 46, life: 9 });
    world.pickups.push({ kind: 'heart', x: 300, y: 500, vy: 46, life: 9 });
    burst(world, 500, 260, '#ffd23f', 14, 220);
    burst(world, 940, 320, '#ff5d8f', 12, 200);
    world.floats.push({ x: 500, y: 230, text: '+100', life: 0.8, color: '#ffd23f' });
    return { screen: SCREEN_PLAY, best };
  }
  // 'over'
  world.screen = SCREEN_OVER;
  world.score = 2480;
  world.lives = 0;
  world.wave = 5;
  world.kills = 86;
  world.ship = makeShip(STAGE_W / 2, STAGE_H - 160);
  world.ship.alive = false;
  scatterPests(world, ['mite', 'pod', 'wasp'], rng);
  burst(world, STAGE_W / 2, STAGE_H - 160, '#7df9d8', 30, 320);
  return { screen: SCREEN_OVER, best };
}
