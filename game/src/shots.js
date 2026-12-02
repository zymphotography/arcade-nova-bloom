// The screenshot scenes behind ?shot=title|action|swarm|over. Each one plays the
// real rules forward from a fresh game for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a short game really looks like and the
// same seed always gives the same frame.

import { STEP } from './config.js';
import { EVENT_OVER } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const ACTION_SECONDS = 24;
const SWARM_SETTLE_SECONDS = 1.0;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const SWARM_WAVE = 5;

/** The nearest thing worth chasing: a nectar drop first, else the closest enemy. */
function nearestTarget(state) {
  let best = null;
  let bestDist = Infinity;
  for (const drop of state.drops) {
    const d = Math.hypot(drop.x - state.player.x, drop.y - state.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = { x: drop.x, y: drop.y, nectar: true };
    }
  }
  if (best !== null && bestDist < 320) return best;
  for (const enemy of state.enemies) {
    const d = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
    if (d < bestDist) {
      bestDist = d;
      best = { x: enemy.x, y: enemy.y, nectar: false };
    }
  }
  return best;
}

/**
 * Steer toward the target but keep a little distance from enemies: approach to
 * about 180 pixels, then strafe sideways so the ship keeps firing without
 * ramming anything. Returns the input object the game step takes.
 */
function autopilot(state) {
  const player = state.player;
  const target = nearestTarget(state);
  let mx = 0;
  let my = 0;
  let ax = player.x;
  let ay = player.y - 200;
  if (target !== null) {
    ax = target.x;
    ay = target.y;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (target.nectar || dist > 200) {
      mx = dx / dist;
      my = dy / dist;
    } else {
      // Strafe around the enemy at firing range.
      mx = -dy / dist;
      my = dx / dist;
    }
  } else {
    // Nothing to chase: drift back toward the middle of the garden.
    const dx = 640 - player.x;
    const dy = 420 - player.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > 60) {
      mx = dx / dist;
      my = dy / dist;
    }
  }
  return { mx, my, ax, ay, fire: target !== null };
}

/** The idle input the title backdrop uses: the ship hovers near the bottom. */
function idleInput(state) {
  const player = state.player;
  const dx = 640 - player.x;
  const dy = 600 - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  return {
    mx: dist > 40 ? dx / dist : 0,
    my: dist > 40 ? dy / dist : 0,
    ax: player.x,
    ay: player.y - 200,
    fire: false,
  };
}

/**
 * Set `game` to the named scene (title, action, swarm or over) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, game) {
  if (name === 'action') {
    game.reset();
    for (let t = 0; t < ACTION_SECONDS; t += STEP) {
      game.step(STEP, autopilot(game.state), false);
      if (game.state.over) break;
    }
    // Keep playing a little longer until the frame is busy: several enemies
    // on screen and shots in flight, so the cover shows the fight, not the lull.
    for (let t = 0; t < 6 && (game.state.enemies.length < 8 || game.state.bullets.length < 2); t += STEP) {
      game.step(STEP, autopilot(game.state), false);
      if (game.state.over) break;
    }
    // Then fly the ship back toward the middle of the garden (still firing),
    // so the cover frames the fight instead of a ship pinned to a corner.
    for (let t = 0; t < 4; t += STEP) {
      const s = game.state;
      const d = Math.hypot(640 - s.player.x, 400 - s.player.y);
      if (d < 250) break;
      const input = autopilot(s);
      input.mx = (640 - s.player.x) / d;
      input.my = (400 - s.player.y) / d;
      game.step(STEP, input, false);
      if (s.over) break;
    }
    return { screen: SCREEN_PLAY, best: game.state.score };
  }
  if (name === 'swarm') {
    game.burstWave(SWARM_WAVE);
    for (let t = 0; t < SWARM_SETTLE_SECONDS; t += STEP) {
      game.step(STEP, autopilot(game.state), false);
    }
    return { screen: SCREEN_PLAY, best: game.state.score };
  }
  if (name === 'over') {
    // A brave but clumsy pilot: it fires at the nearest enemy and scores, but
    // never dodges, so the mites catch up and end the run.
    game.reset();
    for (let t = 0; t < OVER_LIMIT_SECONDS; t += STEP) {
      const pilot = autopilot(game.state);
      pilot.mx = 0.12;
      pilot.my = 0;
      if (game.step(STEP, pilot, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: game.state.score };
  }
  game.reset();
  for (let t = 0; t < TITLE_SECONDS; t += STEP) {
    game.step(STEP, idleInput(game.state), true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
