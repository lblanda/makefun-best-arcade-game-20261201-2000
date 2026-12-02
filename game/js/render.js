// Rendering: the night sky, the keeper's lantern, the falling motes and glooms,
// and the HUD — score at the top, lantern lives in the corner, wave number, game over.
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  KEEPER_Y,
  KIND_GLOOM,
  KIND_MOTE,
  KIND_SHIELD,
  KIND_SLOW,
  KIND_SUN,
  SCREEN_OVER,
  SCREEN_TITLE,
} from './state.js';

let stars = null;

function makeStars() {
  const list = [];
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 150; i += 1) {
    list.push({ x: rnd() * FIELD_WIDTH, y: rnd() * FIELD_HEIGHT * 0.7, r: 0.6 + rnd() * 1.7, tw: rnd() * Math.PI * 2 });
  }
  return list;
}

function drawSky(ctx, elapsed) {
  if (!stars) stars = makeStars();
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD_HEIGHT);
  sky.addColorStop(0, '#0a0c2a');
  sky.addColorStop(0.55, '#12153d');
  sky.addColorStop(1, '#1a1440');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  // Aurora ribbons low on the horizon.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 3; i += 1) {
    const grad = ctx.createLinearGradient(0, 520 + i * 60, 0, 700 + i * 40);
    grad.addColorStop(0, i === 1 ? '#37e0a0' : '#4a6cff');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 640 + i * 30);
    for (let x = 0; x <= FIELD_WIDTH; x += 80) {
      ctx.lineTo(x, 600 + i * 36 + Math.sin(x / 260 + elapsed * 0.25 + i * 2) * 34);
    }
    ctx.lineTo(FIELD_WIDTH, 800);
    ctx.lineTo(0, 800);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Twinkling stars.
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(elapsed * 1.4 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // A pale moon, kept clear of the wave counter in the top-right corner.
  const moon = ctx.createRadialGradient(1050, 130, 8, 1050, 130, 56);
  moon.addColorStop(0, 'rgba(240, 236, 255, 0.95)');
  moon.addColorStop(0.4, 'rgba(220, 214, 255, 0.35)');
  moon.addColorStop(1, 'rgba(220, 214, 255, 0)');
  ctx.fillStyle = moon;
  ctx.beginPath();
  ctx.arc(1050, 130, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4f1ff';
  ctx.beginPath();
  ctx.arc(1050, 130, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9d2f5';
  ctx.beginPath();
  ctx.arc(1042, 123, 5, 0, Math.PI * 2);
  ctx.arc(1058, 137, 3.5, 0, Math.PI * 2);
  ctx.arc(1051, 142, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawMote(ctx, mote, elapsed) {
  const pulse = 1 + 0.14 * Math.sin(elapsed * 5 + mote.phase);
  const r = mote.r * pulse;
  const glow = ctx.createRadialGradient(mote.x, mote.y, 1, mote.x, mote.y, r * 3.2);
  if (mote.kind === KIND_SUN) {
    glow.addColorStop(0, 'rgba(255, 214, 64, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 170, 40, 0.4)');
    glow.addColorStop(1, 'rgba(255, 170, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Sun mote: a bold eight-point star.
    ctx.fillStyle = '#ffd94a';
    ctx.save();
    ctx.translate(mote.x, mote.y);
    ctx.rotate(mote.spin * elapsed * 0.4);
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const rr = i % 2 === 0 ? r * 1.5 : r * 0.55;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else {
    glow.addColorStop(0, 'rgba(255, 233, 168, 0.95)');
    glow.addColorStop(0.4, 'rgba(255, 200, 90, 0.35)');
    glow.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbe8';
    ctx.beginPath();
    ctx.arc(mote.x - r * 0.25, mote.y - r * 0.25, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGloom(ctx, gloom, elapsed) {
  const wobble = Math.sin(elapsed * 3 + gloom.phase) * 0.08;
  const r = gloom.r;
  const glow = ctx.createRadialGradient(gloom.x, gloom.y, 2, gloom.x, gloom.y, r * 2.6);
  glow.addColorStop(0, 'rgba(150, 60, 255, 0.55)');
  glow.addColorStop(0.5, 'rgba(90, 20, 160, 0.3)');
  glow.addColorStop(1, 'rgba(90, 20, 160, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(gloom.x, gloom.y, r * 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Gloom wisp: a ragged purple blob with two glaring eyes — the threat you watch for.
  ctx.save();
  ctx.translate(gloom.x, gloom.y);
  ctx.rotate(wobble);
  ctx.fillStyle = '#2a0a4a';
  ctx.beginPath();
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    const rr = r * (0.85 + 0.25 * Math.sin(i * 2.7 + gloom.phase));
    ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8b3dff';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ff4d6d';
  ctx.beginPath();
  ctx.arc(-r * 0.32, -r * 0.18, r * 0.2, 0, Math.PI * 2);
  ctx.arc(r * 0.32, -r * 0.18, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0530';
  ctx.beginPath();
  ctx.arc(-r * 0.32, -r * 0.18, r * 0.09, 0, Math.PI * 2);
  ctx.arc(r * 0.32, -r * 0.18, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, pickup, elapsed) {
  const bob = Math.sin(elapsed * 3 + pickup.phase) * 4;
  const y = pickup.y + bob;
  const ring = pickup.kind === KIND_SHIELD ? '#8fd8ff' : '#9dffb0';
  ctx.strokeStyle = ring;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(pickup.x, y, pickup.r + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(10, 14, 40, 0.9)';
  ctx.beginPath();
  ctx.arc(pickup.x, y, pickup.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ring;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pickup.kind === KIND_SHIELD ? 'S' : 'T', pickup.x, y + 1);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText(pickup.kind === KIND_SHIELD ? 'SHIELD' : 'SLOW', pickup.x, y + pickup.r + 14);
}

function drawKeeper(ctx, state, elapsed) {
  const k = state.keeper;
  const x = k.x;
  const y = KEEPER_Y;
  const hurtFlash = k.hurt > 0 && Math.floor(elapsed * 14) % 2 === 0;

  // Warm lantern glow on the ground.
  const glow = ctx.createRadialGradient(x, y + 26, 4, x, y + 26, 150);
  glow.addColorStop(0, 'rgba(255, 190, 80, 0.5)');
  glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(x, y + 26, 150, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  if (k.shield) {
    ctx.strokeStyle = 'rgba(143, 216, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, 62 + Math.sin(elapsed * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(x, y);
  if (hurtFlash) ctx.globalAlpha = 0.35;
  // Brass lantern body.
  ctx.fillStyle = '#3a2a12';
  ctx.fillRect(-34, -30, 68, 10);
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(-30, -20, 60, 46);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(-22, -16, 44, 38);
  // Flame.
  const flick = 1 + 0.12 * Math.sin(elapsed * 9);
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.ellipse(0, 2, 9 * flick, 15 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(0, 5, 5 * flick, 9 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  // Lantern frame and handle.
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 4;
  ctx.strokeRect(-30, -20, 60, 46);
  ctx.beginPath();
  ctx.arc(0, -30, 16, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#3a2a12';
  ctx.fillRect(-26, 26, 52, 8);
  // Little feet.
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(-28, 34, 12, 6);
  ctx.fillRect(16, 34, 12, 6);
  ctx.restore();

  // Dash cooldown: a small arc under the lantern.
  if (k.dashCooldown > 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y + 44, 18, -Math.PI / 2, -Math.PI / 2 + (1 - k.dashCooldown / 1.6) * Math.PI * 2);
    ctx.stroke();
  }
}

function drawLanternIcon(ctx, x, y, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1.7, 1.7);
  if (!lit) ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#c9973f';
  ctx.fillRect(-7, -8, 14, 16);
  ctx.fillStyle = lit ? '#ffe9a8' : '#5a5340';
  ctx.fillRect(-4, -5, 8, 10);
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-7, -8, 14, 16);
  ctx.restore();
}

function drawHud(ctx, state) {
  const pad = 22;
  ctx.textBaseline = 'alphabetic';

  // Score, top centre, big and gold.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD_WIDTH / 2, 56);
  ctx.fillStyle = '#aab3e8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('S C O R E', FIELD_WIDTH / 2, 76);

  // Combo meter under the score.
  if (state.combo >= 2) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`COMBO x${state.combo}`, FIELD_WIDTH / 2, 108);
    const w = 120;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(FIELD_WIDTH / 2 - w / 2, 116, w, 6);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(FIELD_WIDTH / 2 - w / 2, 116, w * (state.comboTimer / 4.5), 6);
  }

  // Lives, top left: lantern icons, one per life.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#aab3e8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('LIVES', pad, 34);
  for (let i = 0; i < 3; i += 1) {
    drawLanternIcon(ctx, pad + 12 + i * 30, 56, i < state.lives);
  }

  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#aab3e8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD_WIDTH - pad, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(String(state.wave), FIELD_WIDTH - pad, 66);

  // Wind indicator, under the wave.
  if (state.wind !== 0) {
    ctx.fillStyle = '#8fd8ff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(state.wind > 0 ? 'WIND →' : '← WIND', FIELD_WIDTH - pad, 92);
  }

  // Slow-fall timer.
  if (state.keeper.slow > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9dffb0';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(`SLOWFALL ${state.keeper.slow.toFixed(1)}s`, FIELD_WIDTH / 2, 140);
  }

  // Centre message (wave clear bonus).
  if (state.messageTimer > 0 && state.message) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, state.messageTimer);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(state.message, FIELD_WIDTH / 2, 300);
    ctx.globalAlpha = 1;
  }

  // Bottom hint line.
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(170, 179, 232, 0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('← → or mouse to glide   •   SPACE / click to dash   •   R restart   •   M mute', FIELD_WIDTH / 2, FIELD_HEIGHT - 14);
}

function drawFloaters(ctx, state) {
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawSparks(ctx, state) {
  for (const s of state.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 5, 18, 0.62)';
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('LUMEN HARVEST', FIELD_WIDTH / 2, 250);

  ctx.fillStyle = '#dfe6ff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Catch the light. Dodge the gloom.', FIELD_WIDTH / 2, 300);

  ctx.fillStyle = '#aab3e8';
  ctx.font = '19px system-ui, sans-serif';
  ctx.fillText('Glide the lantern with ← → or the mouse. Golden sun motes pay 5× —', FIELD_WIDTH / 2, 380);
  ctx.fillText('but they fall beside the glooms. Streaks build your combo up to ×8;', FIELD_WIDTH / 2, 408);
  ctx.fillText('the streak fades if you stop catching, and a gloom breaks it outright.', FIELD_WIDTH / 2, 436);
  ctx.fillText('A gloom costs a lantern. Three lanterns, then the night takes you.', FIELD_WIDTH / 2, 464);
  ctx.fillText('SPACE dashes. R restarts instantly.', FIELD_WIDTH / 2, 492);

  const blink = 0.55 + 0.45 * Math.sin(state.elapsed * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', FIELD_WIDTH / 2, 560);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#8d94c9';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('An original arcade game for the make.fun best arcade game bounty — no copies, no network, just the night sky.', FIELD_WIDTH / 2, 640);
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 2, 20, 0.72)';
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#ff6b81';
  ctx.font = 'bold 72px system-ui, sans-serif';
  ctx.fillText('THE NIGHT TAKES YOU', FIELD_WIDTH / 2, 220);

  ctx.fillStyle = '#aab3e8';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('F I N A L   S C O R E', FIELD_WIDTH / 2, 300);
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText(String(state.score), FIELD_WIDTH / 2, 400);

  ctx.fillStyle = '#dfe6ff';
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText(`Wave ${state.wave}  •  ${state.caught} motes caught  •  best combo x${state.bestCombo}  •  ${state.hits} gloom hits`, FIELD_WIDTH / 2, 460);

  if (state.score >= state.best && state.score > 0) {
    ctx.fillStyle = '#9dffb0';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', FIELD_WIDTH / 2, 500);
  } else {
    ctx.fillStyle = '#8d94c9';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Best: ${state.best}`, FIELD_WIDTH / 2, 500);
  }

  const blink = 0.55 + 0.45 * Math.sin(state.elapsed * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('PRESS R TO PLAY AGAIN', FIELD_WIDTH / 2, 580);
  ctx.globalAlpha = 1;
}

/** Draw one frame: sky, entities, keeper, HUD, and the title or game-over overlay. */
export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state.elapsed);
  for (const mote of state.motes) drawMote(ctx, mote, state.elapsed);
  for (const gloom of state.glooms) drawGloom(ctx, gloom, state.elapsed);
  for (const pickup of state.pickups) drawPickup(ctx, pickup, state.elapsed);
  drawKeeper(ctx, state, state.elapsed);
  drawSparks(ctx, state);
  drawFloaters(ctx, state);
  drawHud(ctx, state);
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
  ctx.restore();
}
