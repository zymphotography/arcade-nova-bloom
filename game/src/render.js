// Drawing only: the game's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Neon glow comes from layered radial gradients and
// additive sparks; canvas text carries the HUD and the panels.

import { FIELD, FONT, LIVES, PALETTE } from './config.js';
import { KIND_MITE, KIND_POD, KIND_WASP } from './entities.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines. */
const PANEL = { width: 640, top: 150, line: 34, bottom: 78 };
const LIFE_R = 9;
const LIFE_GAP = 10;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Map a client point to playfield coordinates, for mouse aiming. */
  function clientToField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - view.x / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
      y: (clientY - rect.top - view.y / (window.devicePixelRatio || 1)) / (view.scale / (window.devicePixelRatio || 1)),
    };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? 400}:${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? 400} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function glowCircle(x, y, r, color, alpha) {
    const g = context.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    context.globalAlpha = alpha;
    context.fillStyle = g;
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
  }

  function drawBackdrop(state) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const bloom of state.blooms) {
      glowCircle(bloom.x, bloom.y, bloom.r, bloom.color, bloom.alpha);
    }
    for (const star of state.stars) {
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(state.elapsed * 1.4 + star.phase));
      context.globalAlpha = twinkle;
      context.fillStyle = PALETTE.star;
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
    // A faint vine of petals along the bottom edge, the garden floor.
    context.strokeStyle = 'rgba(34,230,200,0.16)';
    context.lineWidth = 3;
    context.beginPath();
    for (let x = 0; x <= FIELD.width; x += 16) {
      const y = FIELD.height - 26 + Math.sin(x * 0.008 + 1.2) * 10;
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }

  function drawPlayer(state) {
    const p = state.player;
    if (p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0) return;
    const flap = Math.sin(p.wing) * 0.5;
    glowCircle(p.x, p.y, 54, PALETTE.playerGlow, 0.5);
    context.save();
    context.translate(p.x, p.y);
    context.rotate(p.angle);
    // Wings, beating.
    context.fillStyle = 'rgba(214,244,255,0.75)';
    context.beginPath();
    context.ellipse(-2, -14 - flap * 4, 12, 5 + flap * 2, -0.5, 0, Math.PI * 2);
    context.ellipse(-2, 14 + flap * 4, 12, 5 + flap * 2, 0.5, 0, Math.PI * 2);
    context.fill();
    // Body: a glowing firefly teardrop.
    const body = context.createLinearGradient(-14, 0, 18, 0);
    body.addColorStop(0, PALETTE.playerGlow);
    body.addColorStop(1, PALETTE.player);
    context.fillStyle = body;
    context.beginPath();
    context.moveTo(20, 0);
    context.quadraticCurveTo(6, -11, -12, -6);
    context.quadraticCurveTo(-18, 0, -12, 6);
    context.quadraticCurveTo(6, 11, 20, 0);
    context.fill();
    context.fillStyle = '#fff8d0';
    context.beginPath();
    context.arc(8, 0, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawEnemy(enemy, elapsed) {
    const pulse = 1 + Math.sin(elapsed * 4 + enemy.seed * 6.28) * 0.08;
    const r = enemy.radius * pulse;
    if (enemy.kind === KIND_MITE) {
      glowCircle(enemy.x, enemy.y, r * 2.2, PALETTE.mite, 0.35);
      context.strokeStyle = PALETTE.mite;
      context.lineWidth = 3;
      context.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 + enemy.seed;
        context.moveTo(enemy.x + Math.cos(a) * r * 0.7, enemy.y + Math.sin(a) * r * 0.7);
        context.lineTo(enemy.x + Math.cos(a) * r * 1.5, enemy.y + Math.sin(a) * r * 1.5);
      }
      context.stroke();
      context.fillStyle = PALETTE.miteCore;
      context.beginPath();
      context.arc(enemy.x, enemy.y, r * 0.75, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#ffd7e2';
      context.beginPath();
      context.arc(enemy.x - r * 0.2, enemy.y - r * 0.2, r * 0.2, 0, Math.PI * 2);
      context.fill();
    } else if (enemy.kind === KIND_POD) {
      glowCircle(enemy.x, enemy.y, r * 2.4, PALETTE.pod, 0.3);
      context.fillStyle = PALETTE.pod;
      context.beginPath();
      context.arc(enemy.x, enemy.y, r, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.podCore;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + enemy.seed * 3;
        context.beginPath();
        context.arc(enemy.x + Math.cos(a) * r * 0.5, enemy.y + Math.sin(a) * r * 0.5, r * 0.16, 0, Math.PI * 2);
        context.fill();
      }
      context.strokeStyle = 'rgba(182,255,94,0.8)';
      context.lineWidth = 2;
      context.beginPath();
      context.arc(enemy.x, enemy.y, r * 1.08, 0, Math.PI * 2);
      context.stroke();
    } else if (enemy.kind === KIND_WASP) {
      glowCircle(enemy.x, enemy.y, r * 2, PALETTE.wasp, 0.3);
      context.save();
      context.translate(enemy.x, enemy.y);
      context.rotate(Math.atan2(enemy.vy, enemy.vx));
      context.fillStyle = 'rgba(214,244,255,0.6)';
      context.beginPath();
      context.ellipse(-2, -r * 0.9, r * 0.7, r * 0.3, -0.4, 0, Math.PI * 2);
      context.ellipse(-2, r * 0.9, r * 0.7, r * 0.3, 0.4, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.wasp;
      context.beginPath();
      context.ellipse(0, 0, r * 1.15, r * 0.75, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.waspStripe;
      for (let i = -1; i <= 1; i += 1) {
        context.fillRect(i * r * 0.55 - r * 0.12, -r * 0.72, r * 0.24, r * 1.44);
      }
      context.restore();
    }
  }

  function drawField(state) {
    drawBackdrop(state);
    context.save();
    if (state.shake > 0) {
      const s = state.shake * 22;
      context.translate(Math.sin(state.elapsed * 91) * s * 0.5, Math.cos(state.elapsed * 113) * s * 0.5);
    }
    for (const drop of state.drops) {
      glowCircle(drop.x, drop.y, 26, PALETTE.nectar, 0.55);
      context.fillStyle = PALETTE.nectar;
      context.beginPath();
      context.moveTo(drop.x, drop.y - drop.radius - 3);
      context.quadraticCurveTo(drop.x + drop.radius, drop.y + drop.radius * 0.4, drop.x, drop.y + drop.radius);
      context.quadraticCurveTo(drop.x - drop.radius, drop.y + drop.radius * 0.4, drop.x, drop.y - drop.radius - 3);
      context.fill();
    }
    for (const b of state.bullets) {
      glowCircle(b.x, b.y, 12, PALETTE.bullet, 0.8);
      context.fillStyle = '#eafcff';
      context.beginPath();
      context.arc(b.x, b.y, 3, 0, Math.PI * 2);
      context.fill();
    }
    for (const enemy of state.enemies) drawEnemy(enemy, state.elapsed);
    drawPlayer(state);
    for (const p of state.particles) {
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.restore();
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(waveLabel(state.wave), 24, 18, 26, PALETTE.text, 'left', 700);
    text(scoreLabel(state.score), FIELD.width / 2, 14, 34, PALETTE.text, 'center', 800);
    const firstLife = FIELD.width - 24 - LIVES * (LIFE_R * 2 + LIFE_GAP) + LIFE_GAP;
    text('LIVES', firstLife - 14, 22, 22, PALETTE.muted, 'right', 700);
    for (let life = 0; life < LIVES; life += 1) {
      const cx = firstLife + life * (LIFE_R * 2 + LIFE_GAP) + LIFE_R;
      if (life < state.lives) {
        glowCircle(cx, 30, LIFE_R * 2, PALETTE.playerGlow, 0.5);
        context.fillStyle = PALETTE.player;
        context.beginPath();
        context.arc(cx, 30, LIFE_R, 0, Math.PI * 2);
        context.fill();
      } else {
        context.strokeStyle = PALETTE.muted;
        context.lineWidth = 2;
        context.beginPath();
        context.arc(cx, 30, LIFE_R, 0, Math.PI * 2);
        context.stroke();
      }
    }
    if (state.combo > 1) {
      context.textBaseline = 'top';
      text(`COMBO x${state.combo}`, FIELD.width / 2, 56, 22, PALETTE.nectar, 'center', 800);
    }
    if (state.flash && state.wavePhase === 'clear') {
      text(state.flash, FIELD.width / 2, FIELD.height / 2 - 120, 30, PALETTE.nectar, 'center', 800);
    }
  }

  function drawPanel(title, lines, prompt, accent) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.beginPath();
    context.roundRect(x, y, PANEL.width, height, 18);
    context.fill();
    context.strokeStyle = accent ?? PALETTE.nebulaTeal;
    context.lineWidth = 2;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 82, 52, PALETTE.text, 'center', 800);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center', 400);
    }
    text(prompt, FIELD.width / 2, y + height - 38, 24, PALETTE.nectar, 'center', 700);
  }

  const TITLE_LINES = [
    'Pilot your firefly through the blooming nebula.',
    'Blast thorn mites, spore pods and wasp blooms.',
    'Chain kills into combos. Catch nectar for bonus points.',
    'WASD or arrows to fly · mouse to aim',
    'Hold click or Space to fire',
    'P pauses · M mutes · R restarts',
    '',
  ];
  const PAUSED_LINES = ['The garden waits for you.'];
  const OVER_LINES = ['', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[5] = bestLabel(best);
      drawPanel('NOVA BLOOM', TITLE_LINES, 'Press Space or click to start', PALETTE.nebulaPink);
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume', PALETTE.nebulaTeal);
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = bestLabel(best);
      drawPanel('Game over', OVER_LINES, 'Press R or Space to play again', PALETTE.danger);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, clientToField };
}
