// Wave plans: what a wave sends and when. A wave is a queue of spawn entries,
// each with a delay after the previous one; the game drains the queue while the
// wave is spawning, and the wave is cleared once the queue is empty and no
// enemy is left alive.

import { FIELD, WAVE } from './config.js';
import { KIND_MITE, KIND_POD, KIND_WASP } from './entities.js';
import { range } from './random.js';

/** The full spawn list for wave `n`, shuffled by the seeded random. */
export function planWave(n, random) {
  const entries = [];
  const add = (kind, count) => {
    for (let i = 0; i < count; i += 1) entries.push({ kind, delay: 0 });
  };
  add(KIND_MITE, WAVE.mites(n));
  add(KIND_POD, WAVE.pods(n));
  add(KIND_WASP, WAVE.wasps(n));
  // Shuffle so the kinds arrive mixed, then space them out over the wave.
  for (let i = entries.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const tmp = entries[i];
    entries[i] = entries[j];
    entries[j] = tmp;
  }
  const gap = WAVE.spawnGap(n);
  for (let i = 0; i < entries.length; i += 1) entries[i].delay = gap * (0.5 + random() * 0.8);
  return entries;
}

/** Where a fresh enemy appears: along the top edge, or the side edges on later waves. */
export function spawnPoint(n, random) {
  const side = n >= 3 && random() < 0.3;
  if (side) {
    const left = random() < 0.5;
    return { x: left ? -24 : FIELD.width + 24, y: range(random, 40, FIELD.height * 0.5) };
  }
  return { x: range(random, 40, FIELD.width - 40), y: -30 };
}

/** Points for clearing wave `n`. */
export function clearBonus(n) {
  return WAVE.clearBonus(n);
}
