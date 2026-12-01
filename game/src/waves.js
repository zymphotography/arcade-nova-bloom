// The wave director: buys a queue of pests from the wave's budget, trickles
// them in, and calls the wave cleared once the queue and the field are both empty.
import { PESTS, waveBudget } from './config.js';

export function buildQueue(world, wave) {
  let budget = waveBudget(wave);
  const queue = [];
  const kinds = ['mite', 'mite', 'mite', 'wasp', 'pod'];
  // Later waves may field wasps and pods; the first wave is mites only.
  const pool = wave === 1 ? ['mite'] : wave === 2 ? ['mite', 'mite', 'wasp'] : kinds;
  while (budget > 0) {
    const kind = world.rng.choose(pool);
    const cost = PESTS[kind].cost;
    if (cost > budget && queue.length > 0) {
      queue.push('mite');
      budget -= 1;
    } else {
      queue.push(kind);
      budget -= cost;
    }
  }
  // Shuffle the queue so the wave never arrives in kind order.
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(world.rng.next() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}

export function startWave(world, wave) {
  world.wave = wave;
  world.waveState = 'active';
  world.spawnQueue = buildQueue(world, wave);
  world.spawnTimer = 0.5;
  world.banner = `WAVE ${wave}`;
  world.bannerTimer = 1.6;
  world.audio.wave();
}

export function updateWaves(world, dt) {
  if (world.waveState === 'intro') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) startWave(world, world.wave + 1);
    return;
  }
  if (world.waveState !== 'active') return;
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = Math.max(0.25, 0.9 - world.wave * 0.05);
      const kind = world.spawnQueue.shift();
      world.spawnPest(kind);
    }
  } else if (world.pests.length === 0) {
    world.waveState = 'cleared';
    world.waveTimer = 2.2;
    const bonus = 50 * world.wave;
    world.score += bonus;
    world.banner = `WAVE ${world.wave} CLEARED  +${bonus}`;
    world.bannerTimer = 2.0;
  }
  if (world.waveState === 'cleared') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) {
      world.waveState = 'intro';
      world.waveTimer = 0.8;
    }
  }
}
