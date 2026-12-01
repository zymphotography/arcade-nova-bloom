// Boot: a plain page runs the loop; ?shot=title|action|swarm|over (with &seed=N)
// stages that scene instead, paints it twice and sets window.__shotReady.
import { makeGame } from './game.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = makeGame(canvas, seed);
// A handle for live play-testing in a browser console; it changes nothing in play.
window.__nova = game;

function loadBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('nova-bloom-best') ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

if (shot) {
  // A staged shot fills the frame with the game alone: no page footer, the canvas
  // at exactly its 1280 by 720 pixels.
  const note = document.querySelector('p');
  if (note) note.style.display = 'none';
  canvas.style.width = '1280px';
  canvas.style.height = '720px';
  const scene = stageShot(shot, game.world, loadBest());
  let painted = 0;
  (function paint() {
    game.paintNow();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  game.run();
}
