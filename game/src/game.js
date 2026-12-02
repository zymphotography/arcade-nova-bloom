// The game's rules and state, with no drawing and no browser in it: the firefly
// ship, its bullets, the enemies, nectar drops, combo chains, lives and waves.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (sounds, announcements) without the game knowing about
// screens or audio. Nothing here allocates after createGame returns, except the
// short arrays the wave plan builds.

import { COMBO_WINDOW, FIELD, LIVES, NECTAR, PALETTE, PLAYER, POOL, WAVE } from './config.js';
import { KIND_MITE, KIND_POD, KIND_WASP, makeBullet, makeEnemy, makeNectar, makeParticle, makePlayer, steerEnemy, touches } from './entities.js';
import { clearBonus, planWave, spawnPoint } from './waves.js';
import { range } from './random.js';

export const EVENT_SHOOT = 1;
export const EVENT_KILL = 2;
export const EVENT_HIT = 4;
export const EVENT_NECTAR = 8;
export const EVENT_WAVE = 16;
export const EVENT_OVER = 32;

export function createGame(random) {
  const player = makePlayer();
  const bullets = [];
  const enemies = [];
  const drops = [];
  const particles = [];
  const stars = [];
  const blooms = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, size: range(random, 0.6, 2.2), phase: random() * 6.28 });
  }
  for (let i = 0; i < 7; i += 1) {
    blooms.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: range(random, 120, 260),
      color: [PALETTE.nebulaPink, PALETTE.nebulaTeal, PALETTE.nebulaViolet][i % 3],
      alpha: range(random, 0.05, 0.12),
    });
  }

  const state = {
    player,
    bullets,
    enemies,
    drops,
    particles,
    stars,
    blooms,
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    elapsed: 0,
    over: false,
    wavePhase: 'spawning',
    intermission: 0,
    spawnQueue: [],
    spawnTimer: 0,
    shake: 0,
    flash: '',
  };

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      if (particles.length >= POOL.particles) particles.shift();
      particles.push(makeParticle(x, y, color, random));
    }
  }

  function startWave(n) {
    state.wave = n;
    state.spawnQueue = planWave(n, random);
    state.spawnTimer = 0.6;
    state.wavePhase = 'spawning';
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height - 110;
    player.vx = 0;
    player.vy = 0;
    player.angle = -Math.PI / 2;
    player.invulnerable = 0;
    player.fireTimer = 0;
    bullets.length = 0;
    enemies.length = 0;
    drops.length = 0;
    particles.length = 0;
    state.score = 0;
    state.lives = LIVES;
    state.combo = 0;
    state.comboTimer = 0;
    state.kills = 0;
    state.elapsed = 0;
    state.over = false;
    state.intermission = 0;
    state.shake = 0;
    state.flash = '';
    startWave(1);
  }

  /** Drop the whole of wave `n` at once, scattered across the garden, for the late-wave screenshot scene. */
  function burstWave(n) {
    reset();
    state.wave = n;
    state.spawnQueue = [];
    const entries = planWave(n, random);
    for (const entry of entries) {
      enemies.push(makeEnemy(entry.kind, range(random, 50, FIELD.width - 50), range(random, 40, FIELD.height - 220), random));
    }
    state.wavePhase = 'fighting';
  }

  function killEnemy(index) {
    const enemy = enemies[index];
    enemies.splice(index, 1);
    state.kills += 1;
    if (state.comboTimer > 0) state.combo += 1;
    else state.combo = 1;
    state.comboTimer = COMBO_WINDOW;
    state.score += enemy.score + 5 * (state.combo - 1);
    const color = enemy.kind === KIND_POD ? PALETTE.pod : enemy.kind === KIND_WASP ? PALETTE.wasp : PALETTE.mite;
    burst(enemy.x, enemy.y, color, enemy.kind === KIND_POD ? 18 : 10);
    if (enemy.kind === KIND_POD) {
      drops.push(makeNectar(enemy.x, enemy.y, random));
      // A burst pod spills two mites.
      for (let i = 0; i < 2; i += 1) {
        if (enemies.length < POOL.enemies) enemies.push(makeEnemy(KIND_MITE, enemy.x + range(random, -20, 20), enemy.y + range(random, -10, 10), random));
      }
    } else if (random() < NECTAR.dropChance) {
      drops.push(makeNectar(enemy.x, enemy.y, random));
    }
  }

  function hurtPlayer() {
    state.lives -= 1;
    state.combo = 0;
    state.comboTimer = 0;
    player.invulnerable = PLAYER.invulnerable;
    player.vx = -player.vx * 0.6;
    player.vy = -player.vy * 0.6;
    state.shake = 0.35;
    burst(player.x, player.y, PALETTE.playerGlow, 22);
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /**
   * One fixed step. `input` is { mx, my, ax, ay, fire }: the steering vector,
   * the aim point in field coordinates, and whether fire is held. With
   * `harmless` set (the title screen's backdrop) things move but nothing
   * touches the player and nothing scores.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);

    // --- player ---
    player.vx += input.mx * PLAYER.accel * dt;
    player.vy += input.my * PLAYER.accel * dt;
    const drag = Math.max(0, 1 - PLAYER.drag * dt);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
    player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + player.vx * dt));
    player.y = Math.min(FIELD.height - player.radius, Math.max(player.radius, player.y + player.vy * dt));
    player.angle = Math.atan2(input.ay - player.y, input.ax - player.x);
    player.wing += dt * 26;
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // --- firing ---
    player.fireTimer -= dt;
    if (input.fire && player.fireTimer <= 0 && !harmless) {
      player.fireTimer = PLAYER.fireInterval;
      const tip = player.radius + 6;
      bullets.push(makeBullet(player.x + Math.cos(player.angle) * tip, player.y + Math.sin(player.angle) * tip, player.angle + range(random, -0.03, 0.03)));
      if (bullets.length > POOL.bullets) bullets.shift();
      events |= EVENT_SHOOT;
    }

    // --- spawning ---
    if (state.wavePhase === 'spawning') {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.spawnQueue.length > 0) {
        const entry = state.spawnQueue.shift();
        const at = spawnPoint(state.wave, random);
        enemies.push(makeEnemy(entry.kind, at.x, at.y, random));
        state.spawnTimer = entry.delay;
      }
      if (state.spawnQueue.length === 0) state.wavePhase = 'fighting';
    } else if (state.wavePhase === 'clear') {
      state.intermission -= dt;
      if (state.intermission <= 0) startWave(state.wave + 1);
    }

    // --- bullets ---
    for (let i = bullets.length - 1; i >= 0; i -= 1) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > FIELD.width + 20 || b.y < -20 || b.y > FIELD.height + 20) {
        bullets.splice(i, 1);
      }
    }

    // --- enemies ---
    for (let i = enemies.length - 1; i >= 0; i -= 1) {
      const enemy = enemies[i];
      steerEnemy(enemy, player, dt, random);
      if (harmless) continue;
      if (player.invulnerable === 0 && touches(enemy, player)) {
        enemies.splice(i, 1);
        burst(enemy.x, enemy.y, PALETTE.mite, 12);
        events |= hurtPlayer();
        if (state.over) {
          events |= EVENT_OVER;
          return events;
        }
        continue;
      }
      for (let j = bullets.length - 1; j >= 0; j -= 1) {
        const b = bullets[j];
        if (!touches(b, enemy)) continue;
        bullets.splice(j, 1);
        enemy.hp -= 1;
        burst(b.x, b.y, PALETTE.bullet, 3);
        if (enemy.hp <= 0) {
          killEnemy(i);
          events |= EVENT_KILL;
        }
        break;
      }
    }

    // --- nectar ---
    for (let i = drops.length - 1; i >= 0; i -= 1) {
      const drop = drops[i];
      drop.sway += dt * 2;
      const dx = player.x - drop.x;
      const dy = player.y - drop.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (!harmless && dist < NECTAR.magnet) {
        drop.vx += (dx / dist) * 900 * dt;
        drop.vy += (dy / dist) * 900 * dt;
      } else {
        drop.vx += Math.sin(drop.sway) * 30 * dt;
        drop.vy += (NECTAR.fall - drop.vy) * dt;
      }
      drop.x += drop.vx * dt;
      drop.y += drop.vy * dt;
      if (drop.y > FIELD.height + 20 || drop.x < -20 || drop.x > FIELD.width + 20) {
        drops.splice(i, 1);
        continue;
      }
      if (!harmless && dist < NECTAR.collect + player.radius) {
        drops.splice(i, 1);
        state.score += NECTAR.score;
        burst(drop.x, drop.y, PALETTE.nectar, 8);
        events |= EVENT_NECTAR;
      }
    }

    // --- particles ---
    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
    }

    // --- combo and wave clear ---
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    if (!harmless && state.wavePhase === 'fighting' && enemies.length === 0) {
      state.score += clearBonus(state.wave);
      state.wavePhase = 'clear';
      state.intermission = WAVE.intermission;
      state.flash = `WAVE ${state.wave} CLEAR  +${clearBonus(state.wave)}`;
      events |= EVENT_WAVE;
    }
    return events;
  }

  reset();
  return { state, reset, step, burstWave };
}
