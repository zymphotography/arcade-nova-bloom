// Everything the eye sees: the nebula garden, the ship and its pests, the HUD,
// and the title, pause and game-over screens. The HUD is drawn on the canvas so
// a screenshot always carries it, whatever the page around it does.
import { PALETTE, PESTS, STAGE_H, STAGE_W } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function paintGarden(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  // Nebulas are soft radial glows, never hard discs: each fades to transparent.
  for (const n of world.nebulas) {
    const glow = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    glow.addColorStop(0, n.color);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.star;
  for (const s of world.stars) {
    ctx.globalAlpha = s.twinkle ? 0.35 + 0.65 * Math.abs(Math.sin(world.time * s.tw + s.ph)) : 0.8;
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;
}

function paintShip(ctx, world) {
  const s = world.ship;
  if (!s.alive) return;
  if (s.grace > 0 && Math.floor(world.time * 12) % 2 === 0) return;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.shadowColor = PALETTE.ship;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -12);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.shipCore;
  ctx.beginPath();
  ctx.arc(2, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Petal ring: the ship's signature, three petals that spin as it flies.
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(world.time * 1.5);
  ctx.strokeStyle = 'rgba(125, 249, 216, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.ellipse(24, 0, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function paintPest(ctx, e) {
  const def = PESTS[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = def.color;
  ctx.shadowBlur = 14;
  if (e.kind === 'mite') {
    ctx.rotate(e.angle);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius + 5 : e.radius - 2;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#2b0a1a';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'pod') {
    ctx.rotate(e.angle);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#241335';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(e.angle);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-14, -13);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -13);
    ctx.lineTo(20, 0);
    ctx.lineTo(-14, 13);
    ctx.stroke();
    ctx.fillStyle = '#33240a';
    ctx.beginPath();
    ctx.arc(2, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // A wounded pest shows its remaining health as a small bar.
  if (e.hp < def.hp) {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w, 5);
    ctx.fillStyle = def.color;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, (w * e.hp) / def.hp, 5);
  }
}

function paintLives(ctx, lives) {
  ctx.font = '26px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < lives; i++) {
    ctx.fillStyle = PALETTE.heart;
    ctx.shadowColor = PALETTE.heart;
    ctx.shadowBlur = 8;
    ctx.fillText('♥', 24 + i * 32, 34);
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.faint;
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('LIVES', 24, 62);
}

function paintHud(ctx, world) {
  ctx.textBaseline = 'middle';
  // Score, dead centre at the top, with the best beneath it.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.fillText(String(world.score).padStart(6, '0'), STAGE_W / 2, 34);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.faint;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText(`BEST ${Math.max(world.best, world.score)}`, STAGE_W / 2, 60);
  // Chain bar under the score while a chain is alive.
  if (world.chain > 1) {
    const frac = Math.max(0, world.chainTimer / 2.5);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(STAGE_W / 2 - 70, 74, 140, 7);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(STAGE_W / 2 - 70, 74, 140 * frac, 7);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText(`COMBO x${world.multiplier}`, STAGE_W / 2, 96);
  }
  paintLives(ctx, world.lives);
  // Wave number, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, STAGE_W - 24, 34);
  ctx.fillStyle = PALETTE.faint;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillText(`${world.kills} BLOOMS PICKED`, STAGE_W - 24, 60);
  if (world.bannerTimer > 0) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, world.bannerTimer);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 10;
    ctx.fillText(world.banner, STAGE_W / 2, STAGE_H / 2 - 120);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}

function paintTitle(ctx, world) {
  ctx.fillStyle = 'rgba(6, 8, 28, 0.55)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 76px Arial, sans-serif';
  ctx.shadowColor = 'rgba(255, 210, 63, 0.7)';
  ctx.shadowBlur = 24;
  ctx.fillText('NOVA BLOOM', STAGE_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText('A neon garden arcade: bloom, dodge, survive the swarm', STAGE_W / 2, 262);
  ctx.fillStyle = PALETTE.faint;
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', STAGE_W / 2, 330);
  ctx.fillText('Catch nectar for bonus points. Pods split in two. Wasps shoot back.', STAGE_W / 2, 362);
  ctx.fillText('P — pause      M — mute      R — restart', STAGE_W / 2, 394);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.ship;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO BLOOM', STAGE_W / 2, 470);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = PALETTE.faint;
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText(`BEST SCORE ${world.best}`, STAGE_W / 2, 516);
  }
}

function paintPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 8, 28, 0.6)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.fillText('PAUSED', STAGE_W / 2, STAGE_H / 2 - 10);
  ctx.fillStyle = PALETTE.faint;
  ctx.font = '19px Arial, sans-serif';
  ctx.fillText('Press P or click to keep playing', STAGE_W / 2, STAGE_H / 2 + 40);
}

function paintOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 4, 18, 0.72)';
  ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = 'bold 68px Arial, sans-serif';
  ctx.shadowColor = 'rgba(255, 93, 93, 0.6)';
  ctx.shadowBlur = 20;
  ctx.fillText('GAME OVER', STAGE_W / 2, 216);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.faint;
  ctx.font = 'bold 19px Arial, sans-serif';
  ctx.fillText('FINAL SCORE', STAGE_W / 2, 300);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 84px Arial, sans-serif';
  ctx.fillText(String(world.score), STAGE_W / 2, 380);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '21px Arial, sans-serif';
  ctx.fillText(`Reached wave ${world.wave}  ·  ${world.kills} blooms picked`, STAGE_W / 2, 448);
  ctx.fillStyle = PALETTE.faint;
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText(`Best score ${Math.max(world.best, world.score)}`, STAGE_W / 2, 482);
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.ship;
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', STAGE_W / 2, 556);
  ctx.globalAlpha = 1;
}

export function paint(ctx, world, screen) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate(world.rng.range(-world.shake, world.shake) * 0.5, world.rng.range(-world.shake, world.shake) * 0.5);
  }
  paintGarden(ctx, world);
  for (const pk of world.pickups) {
    ctx.save();
    ctx.translate(pk.x, pk.y);
    ctx.shadowBlur = 12;
    if (pk.kind === 'nectar') {
      ctx.shadowColor = PALETTE.nectar;
      ctx.fillStyle = PALETTE.nectar;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5b00';
      ctx.beginPath();
      ctx.arc(-3, -3, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (pk.kind === 'heart') {
      ctx.shadowColor = PALETTE.heart;
      ctx.fillStyle = PALETTE.heart;
      ctx.font = '22px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♥', 0, 0);
    } else {
      ctx.shadowColor = PALETTE.bomb;
      ctx.fillStyle = PALETTE.bomb;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0b3b32';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }
  for (const e of world.pests) paintPest(ctx, e);
  if (screen !== SCREEN_TITLE) paintShip(ctx, world);
  ctx.fillStyle = PALETTE.shot;
  ctx.shadowColor = PALETTE.shot;
  ctx.shadowBlur = 10;
  for (const b of world.shots) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.danger;
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 10;
  for (const t of world.spines) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, f.life / 0.9);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) paintHud(ctx, world);
  if (screen === SCREEN_TITLE) paintTitle(ctx, world);
  if (screen === SCREEN_PAUSED) paintPaused(ctx);
  if (screen === SCREEN_OVER) {
    paintHud(ctx, world);
    paintOver(ctx, world);
  }
  ctx.restore();
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 60, ${Math.min(0.35, world.flash)})`;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  }
}
