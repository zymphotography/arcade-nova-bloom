// The game itself: one world, four screens, a fixed-step loop. Collisions and
// scoring live here; movement lives in entities, waves in waves, drawing in
// render.
import { BEST_STORE_KEY, CHAIN_WINDOW, LIVES_AT_START, STAGE_H, STAGE_W, TICK } from './config.js';
import { makeRandom } from './random.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import {
  burst,
  hurtShip,
  killPest,
  makeShip,
  spawnPest,
  updateFloats,
  updateParticles,
  updatePests,
  updatePickups,
  updateShip,
  updateShots,
  updateSpines,
} from './entities.js';
import { updateWaves } from './waves.js';
import { paint, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

export function makeWorld(seed, input, audio) {
  const rng = makeRandom(seed);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng.range(0, STAGE_W),
      y: rng.range(0, STAGE_H),
      size: rng.range(1, 2.6),
      twinkle: rng.odds(0.6),
      tw: rng.range(0.5, 2),
      ph: rng.range(0, Math.PI * 2),
    });
  }
  const nebulas = [];
  const nebColors = ['rgba(120, 80, 255, 0.14)', 'rgba(255, 80, 160, 0.10)', 'rgba(60, 220, 180, 0.09)'];
  for (let i = 0; i < 7; i++) {
    nebulas.push({
      x: rng.range(0, STAGE_W),
      y: rng.range(0, STAGE_H),
      r: rng.range(90, 220),
      color: nebColors[i % nebColors.length],
    });
  }
  return {
    rng,
    input,
    audio,
    seed,
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    best: 0,
    chain: 0,
    chainTimer: 0,
    multiplier: 1,
    lives: LIVES_AT_START,
    wave: 0,
    waveState: 'intro',
    waveTimer: 1,
    spawnQueue: [],
    spawnTimer: 0,
    banner: '',
    bannerTimer: 0,
    ship: makeShip(STAGE_W / 2, STAGE_H - 140),
    shots: [],
    spines: [],
    pests: [],
    pickups: [],
    particles: [],
    floats: [],
    shake: 0,
    flash: 0,
    kills: 0,
    stars,
    nebulas,
    spawnPest(kind) {
      spawnPest(this, kind);
    },
  };
}

export function makeGame(canvas, seed) {
  const input = makeInput(canvas);
  const audio = makeAudio();
  const world = makeWorld(seed, input, audio);
  try {
    world.best = Number.parseInt(window.localStorage.getItem(BEST_STORE_KEY) ?? '0', 10) || 0;
  } catch {
    world.best = 0;
  }

  function keepBest() {
    if (world.score <= world.best) return;
    world.best = world.score;
    try {
      window.localStorage.setItem(BEST_STORE_KEY, String(world.best));
    } catch {
      // Storage can be off: the best then lasts this visit only.
    }
  }

  function beginPlay() {
    const fresh = makeWorld(world.seed, input, audio);
    fresh.best = world.best;
    Object.assign(world, fresh);
    world.screen = SCREEN_PLAY;
    world.waveState = 'intro';
    world.waveTimer = 0.6;
    audio.wake();
  }

  function endGame() {
    world.screen = SCREEN_OVER;
    keepBest();
  }

  function tickChain(dt) {
    if (world.chain > 0) {
      world.chainTimer -= dt;
      if (world.chainTimer <= 0) {
        world.chain = 0;
        world.multiplier = 1;
      }
    }
  }

  function extendChain() {
    world.chain += 1;
    world.chainTimer = CHAIN_WINDOW;
    world.multiplier = 1 + Math.min(4, Math.floor(world.chain / 4));
  }

  function breakChain() {
    world.chain = 0;
    world.multiplier = 1;
  }

  function collide() {
    const s = world.ship;
    // Shots against pests.
    for (let bi = world.shots.length - 1; bi >= 0; bi--) {
      const b = world.shots[bi];
      for (let ei = world.pests.length - 1; ei >= 0; ei--) {
        const e = world.pests[ei];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        if (dx * dx + dy * dy < (b.radius + e.radius) ** 2) {
          world.shots.splice(bi, 1);
          e.hp -= 1;
          burst(world, b.x, b.y, '#ffe66d', 4, 120);
          if (e.hp <= 0) {
            extendChain();
            killPest(world, ei);
          }
          break;
        }
      }
    }
    if (!s.alive) return;
    // Pests and spines against the ship.
    for (let ei = world.pests.length - 1; ei >= 0; ei--) {
      const e = world.pests[ei];
      const dx = s.x - e.x;
      const dy = s.y - e.y;
      if (dx * dx + dy * dy < (s.radius + e.radius - 4) ** 2) {
        if (hurtShip(world)) {
          breakChain();
          world.pests.splice(ei, 1);
          burst(world, e.x, e.y, '#ff5d8f', 14, 200);
        }
        break;
      }
    }
    for (let ti = world.spines.length - 1; ti >= 0; ti--) {
      const t = world.spines[ti];
      const dx = s.x - t.x;
      const dy = s.y - t.y;
      if (dx * dx + dy * dy < (s.radius + t.radius - 2) ** 2) {
        world.spines.splice(ti, 1);
        if (hurtShip(world)) breakChain();
        break;
      }
    }
    // Pickups: nectar pays, a heart heals, a bomb clears the field.
    for (let pi = world.pickups.length - 1; pi >= 0; pi--) {
      const pk = world.pickups[pi];
      const dx = s.x - pk.x;
      const dy = s.y - pk.y;
      if (dx * dx + dy * dy < (s.radius + 16) ** 2) {
        world.pickups.splice(pi, 1);
        if (pk.kind === 'nectar') {
          world.score += 25 * world.multiplier;
          world.audio.pickup();
        } else if (pk.kind === 'heart') {
          world.lives = Math.min(5, world.lives + 1);
          world.audio.heart();
        } else {
          for (let ei = world.pests.length - 1; ei >= 0; ei--) {
            extendChain();
            killPest(world, ei);
          }
          burst(world, s.x, s.y, '#7df9d8', 40, 420);
          world.shake = 10;
        }
      }
    }
    if (!s.alive) endGame();
  }

  function step(dt) {
    world.time += dt;
    if (world.bannerTimer > 0) world.bannerTimer -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
    if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);
    if (input.justPressed('KeyM')) {
      const muted = audio.flipMute();
      world.banner = muted ? 'SOUND OFF' : 'SOUND ON';
      world.bannerTimer = 1;
    }
    if (world.screen === SCREEN_TITLE) {
      updateParticles(world, dt);
      updateFloats(world, dt);
      if (input.justPressed('Enter') || input.justTapped()) beginPlay();
      return;
    }
    if (world.screen === SCREEN_PAUSED) {
      if (input.justPressed('KeyP') || input.justPressed('Escape') || input.justTapped()) {
        world.screen = SCREEN_PLAY;
      }
      return;
    }
    if (world.screen === SCREEN_OVER) {
      updateParticles(world, dt);
      updateFloats(world, dt);
      if (input.justPressed('KeyR') || input.justPressed('Enter') || input.justTapped()) beginPlay();
      return;
    }
    // Playing.
    if (input.justPressed('KeyP') || input.justPressed('Escape')) {
      world.screen = SCREEN_PAUSED;
      return;
    }
    tickChain(dt);
    updateWaves(world, dt);
    updateShip(world, dt);
    updateShots(world, dt);
    updateSpines(world, dt);
    updatePests(world, dt);
    updatePickups(world, dt);
    updateParticles(world, dt);
    updateFloats(world, dt);
    collide();
  }

  let acc = 0;
  let last = 0;
  function frame(now) {
    const dt = Math.min(0.25, (now - last) / 1000 || 0);
    last = now;
    acc += dt;
    let steps = 0;
    while (acc >= TICK && steps < 5) {
      step(TICK);
      acc -= TICK;
      steps += 1;
    }
    if (steps === 5) acc = 0;
    const ctx = canvas.getContext('2d');
    paint(ctx, world, world.screen);
    requestAnimationFrame(frame);
  }

  return {
    world,
    run() {
      requestAnimationFrame((now) => {
        last = now;
        requestAnimationFrame(frame);
      });
    },
    // One fixed step, for tests and staged shots: no clock, no drawing loop.
    tick() {
      step(TICK);
    },
    paintNow() {
      const ctx = canvas.getContext('2d');
      paint(ctx, world, world.screen);
    },
    beginPlay,
  };
}
