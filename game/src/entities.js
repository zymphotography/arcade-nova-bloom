// The garden's living things: the firefly ship, its shots, three pest kinds,
// pickups, particles and floating score text. Factories make them, updaters move
// them; collisions and scoring live in game.js.
import {
  CHAIN_WINDOW,
  GRACE_AFTER_HIT,
  LIVES_AT_MOST,
  PALETTE,
  PESTS,
  SHIP_RADIUS,
  SHIP_SPEED,
  SHOT_GAP,
  SHOT_RADIUS,
  SHOT_SPEED,
  SPINE_RADIUS,
  SPINE_SPEED,
  STAGE_H,
  STAGE_W,
} from './config.js';

export function makeShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: SHIP_RADIUS,
    shotCd: 0,
    grace: 0,
    alive: true,
  };
}

export function spawnPest(world, kind, x, y) {
  const def = PESTS[kind];
  const edge = world.rng.choose(['top', 'left', 'right']);
  if (x === undefined || y === undefined) {
    if (edge === 'top') {
      x = world.rng.range(40, STAGE_W - 40);
      y = -30;
    } else if (edge === 'left') {
      x = -30;
      y = world.rng.range(60, STAGE_H - 60);
    } else {
      x = STAGE_W + 30;
      y = world.rng.range(60, STAGE_H - 60);
    }
  }
  world.pests.push({
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    radius: def.radius,
    speed: def.speed * world.rng.range(0.9, 1.15),
    angle: world.rng.range(0, Math.PI * 2),
    shotCd: world.rng.range(1.2, 2.4),
    wobble: world.rng.range(0, Math.PI * 2),
  });
}

export function closestPest(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const e of world.pests) {
    const d = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

export function fireShot(world) {
  const s = world.ship;
  const dx = world.input.pointer.x - s.x;
  const dy = world.input.pointer.y - s.y;
  const len = Math.hypot(dx, dy) || 1;
  // Keyboard only, no mouse yet: aim at the nearest pest, else straight up.
  let ax = dx / len;
  let ay = dy / len;
  if (!world.input.pointer.down && !world.input.pointer.seen) {
    const near = closestPest(world, s.x, s.y);
    if (near) {
      const nx = near.x - s.x;
      const ny = near.y - s.y;
      const nl = Math.hypot(nx, ny) || 1;
      ax = nx / nl;
      ay = ny / nl;
    } else {
      ax = 0;
      ay = -1;
    }
  }
  s.angle = Math.atan2(ay, ax);
  world.shots.push({
    x: s.x + ax * (s.radius + 6),
    y: s.y + ay * (s.radius + 6),
    vx: ax * SHOT_SPEED,
    vy: ay * SHOT_SPEED,
    radius: SHOT_RADIUS,
    life: 1.4,
  });
}

export function updateShip(world, dt) {
  const s = world.ship;
  if (!s.alive) return;
  const mv = world.input.steer();
  s.vx = mv.x * SHIP_SPEED;
  s.vy = mv.y * SHIP_SPEED;
  s.x = Math.max(s.radius, Math.min(STAGE_W - s.radius, s.x + s.vx * dt));
  s.y = Math.max(s.radius, Math.min(STAGE_H - s.radius, s.y + s.vy * dt));
  if (s.grace > 0) s.grace -= dt;
  s.shotCd -= dt;
  if (world.input.shooting() && s.shotCd <= 0) {
    s.shotCd = SHOT_GAP;
    fireShot(world);
    world.audio.shoot();
  }
  const dx = world.input.pointer.x - s.x;
  const dy = world.input.pointer.y - s.y;
  if (Math.hypot(dx, dy) > 4) s.angle = Math.atan2(dy, dx);
}

export function updateShots(world, dt) {
  for (let i = world.shots.length - 1; i >= 0; i--) {
    const b = world.shots[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < -20 || b.x > STAGE_W + 20 || b.y < -20 || b.y > STAGE_H + 20) {
      world.shots.splice(i, 1);
    }
  }
}

export function updateSpines(world, dt) {
  for (let i = world.spines.length - 1; i >= 0; i--) {
    const t = world.spines[i];
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.life -= dt;
    if (t.life <= 0 || t.x < -20 || t.x > STAGE_W + 20 || t.y < -20 || t.y > STAGE_H + 20) {
      world.spines.splice(i, 1);
    }
  }
}

// Each kind steers its own way: mites chase, pods drift and wobble, wasps hold a
// firing distance and spit spines.
export function updatePests(world, dt) {
  const s = world.ship;
  for (const e of world.pests) {
    e.wobble += dt * 2;
    if (e.kind === 'mite') {
      const dx = s.x - e.x;
      const dy = s.y - e.y;
      const len = Math.hypot(dx, dy) || 1;
      e.vx = (dx / len) * e.speed;
      e.vy = (dy / len) * e.speed;
      e.angle = Math.atan2(dy, dx);
    } else if (e.kind === 'pod') {
      e.vx = Math.cos(e.wobble * 0.6) * e.speed * 0.7;
      e.vy = e.speed * 0.8 + Math.sin(e.wobble) * 12;
      e.angle += dt * 0.8;
    } else {
      const dx = s.x - e.x;
      const dy = s.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const want = 260;
      const toward = dist > want + 30 ? 1 : dist < want - 30 ? -1 : 0;
      e.vx = (dx / dist) * e.speed * toward + Math.cos(e.wobble) * 30;
      e.vy = (dy / dist) * e.speed * toward + Math.sin(e.wobble) * 30;
      e.angle = Math.atan2(dy, dx);
      e.shotCd -= dt;
      if (e.shotCd <= 0 && s.alive && dist < 520) {
        e.shotCd = world.rng.range(1.8, 2.6);
        world.spines.push({
          x: e.x,
          y: e.y,
          vx: (dx / dist) * SPINE_SPEED,
          vy: (dy / dist) * SPINE_SPEED,
          radius: SPINE_RADIUS,
          life: 3,
        });
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.x = Math.max(-40, Math.min(STAGE_W + 40, e.x));
    e.y = Math.max(-40, Math.min(STAGE_H + 40, e.y));
  }
}

export function updatePickups(world, dt) {
  for (let i = world.pickups.length - 1; i >= 0; i--) {
    const pk = world.pickups[i];
    pk.y += pk.vy * dt;
    pk.life -= dt;
    if (pk.life <= 0 || pk.y > STAGE_H + 20) world.pickups.splice(i, 1);
  }
}

export function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: world.rng.range(0.3, 0.8),
      maxLife: 0.8,
      size: world.rng.range(2, 5),
      color,
    });
  }
}

export function updateParticles(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const pt = world.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
    if (pt.life <= 0) world.particles.splice(i, 1);
  }
}

export function updateFloats(world, dt) {
  for (let i = world.floats.length - 1; i >= 0; i--) {
    const f = world.floats[i];
    f.y -= 42 * dt;
    f.life -= dt;
    if (f.life <= 0) world.floats.splice(i, 1);
  }
}

export function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, life: 0.9, color: color ?? PALETTE.gold });
}

// A kill pays points times the chain multiplier, bursts petals, and may drop a
// pickup; a pod splits into two mites, so clearing one costs more than one shot.
export function killPest(world, index) {
  const e = world.pests[index];
  const def = PESTS[e.kind];
  const gained = def.points * world.multiplier;
  world.score += gained;
  world.kills += 1;
  addFloat(world, e.x, e.y - 10, `+${gained}`, def.color);
  burst(world, e.x, e.y, def.color, e.kind === 'pod' ? 22 : 12, 220);
  world.audio.kill();
  const roll = world.rng.next();
  if (roll < 0.1) {
    world.pickups.push({ kind: 'nectar', x: e.x, y: e.y, vy: 46, life: 9 });
  } else if (roll < 0.125 && world.lives < LIVES_AT_MOST) {
    world.pickups.push({ kind: 'heart', x: e.x, y: e.y, vy: 46, life: 9 });
  } else if (roll < 0.14) {
    world.pickups.push({ kind: 'bomb', x: e.x, y: e.y, vy: 46, life: 9 });
  }
  if (e.kind === 'pod') {
    spawnPest(world, 'mite', e.x - 14, e.y);
    spawnPest(world, 'mite', e.x + 14, e.y);
  }
  world.pests.splice(index, 1);
}

// The ship takes a hit: one life, a shake and a flash, brief grace, and the
// chain breaks. A hit inside the grace window never lands twice.
export function hurtShip(world) {
  const s = world.ship;
  if (!s.alive || s.grace > 0) return false;
  world.lives -= 1;
  world.chain = 0;
  world.multiplier = 1;
  world.shake = 14;
  world.flash = 0.35;
  s.grace = GRACE_AFTER_HIT;
  burst(world, s.x, s.y, PALETTE.danger, 26, 300);
  addFloat(world, s.x, s.y - 26, 'HIT!', PALETTE.danger);
  world.audio.hit();
  if (world.lives <= 0) {
    s.alive = false;
    burst(world, s.x, s.y, PALETTE.ship, 60, 380);
    world.audio.over();
  }
  return true;
}
