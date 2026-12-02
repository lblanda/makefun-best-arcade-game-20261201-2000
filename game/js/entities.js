// Entities: how motes, glooms and pickups move, and what happens when the keeper meets one.
import {
  FIELD_HEIGHT,
  FIELD_WIDTH,
  KEEPER_Y,
  KIND_GLOOM,
  KIND_MOTE,
  KIND_SHIELD,
  KIND_SLOW,
  KIND_SUN,
  MAX_COMBO,
  catchValue,
  waveLength,
} from './state.js';
import { playCatch, playDash, playHurt, playShield, playSun, playWaveClear } from './audio.js';
import { spawnInterval, spawnShower, updateWind } from './spawner.js';

const KEEPER_SPEED = 560;
const DASH_SPEED = 1150;
const DASH_TIME = 0.16;
const DASH_COOLDOWN = 1.6;
const COMBO_WINDOW = 4.5;
const SLOW_TIME = 6;

function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    state.sparks.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 40,
      life: 0.5 + Math.random() * 0.3,
      max: 0.8,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function floater(state, x, y, text, color) {
  state.floaters.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

function catchMote(state, mote) {
  const value = catchValue(mote.kind, state.combo);
  state.score += value;
  state.caught += 1;
  state.combo = Math.min(state.combo + 1, MAX_COMBO);
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.comboTimer = COMBO_WINDOW;
  const color = mote.kind === KIND_SUN ? '#ffd94a' : '#ffe9a8';
  burst(state, mote.x, mote.y, color, mote.kind === KIND_SUN ? 22 : 12, 180);
  floater(state, mote.x, mote.y - 14, `+${value}`, color);
  if (state.combo >= 3) {
    floater(state, state.keeper.x, KEEPER_Y - 60, `COMBO x${state.combo}`, '#ffb347');
  }
  if (mote.kind === KIND_SUN) playSun(state.combo);
  else playCatch(state.combo);
}

function hitGloom(state, gloom) {
  state.hits += 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.shake = 14;
  burst(state, gloom.x, gloom.y, '#b06cff', 26, 240);
  if (state.keeper.shield) {
    state.keeper.shield = false;
    floater(state, state.keeper.x, KEEPER_Y - 60, 'SHIELD HELD!', '#8fd8ff');
    playShield();
    return;
  }
  state.lives -= 1;
  state.keeper.hurt = 1.2;
  floater(state, state.keeper.x, KEEPER_Y - 60, 'GLOOM HIT!', '#ff6b81');
  playHurt();
}

function takePickup(state, pickup) {
  if (pickup.kind === KIND_SHIELD) {
    state.keeper.shield = true;
    floater(state, pickup.x, pickup.y - 14, 'STARSHIELD!', '#8fd8ff');
    playShield();
  } else if (pickup.kind === KIND_SLOW) {
    state.keeper.slow = SLOW_TIME;
    floater(state, pickup.x, pickup.y - 14, 'SLOWFALL!', '#9dffb0');
    playShield();
  }
  burst(state, pickup.x, pickup.y, '#ffffff', 14, 140);
}

/** Move the keeper: keyboard or mouse steers, Space or click dashes. */
function moveKeeper(state, dt, input) {
  const keeper = state.keeper;
  keeper.dashCooldown = Math.max(0, keeper.dashCooldown - dt);
  keeper.hurt = Math.max(0, keeper.hurt - dt);
  keeper.slow = Math.max(0, keeper.slow - dt);

  if (input.dashQueued) {
    input.dashQueued = false;
    if (keeper.dashCooldown <= 0 && keeper.dash <= 0) {
      keeper.dash = DASH_TIME;
      keeper.dashCooldown = DASH_COOLDOWN;
      playDash();
    }
  }

  const dir = input.usingMouse && input.mouseX !== null
    ? Math.abs(input.mouseX - keeper.x) < 6 ? 0 : Math.sign(input.mouseX - keeper.x)
    : (input.left && !input.right ? -1 : input.right && !input.left ? 1 : 0);
  const speed = keeper.dash > 0 ? DASH_SPEED : KEEPER_SPEED;
  keeper.vx = dir * speed;
  keeper.x += keeper.vx * dt;
  keeper.x = Math.max(keeper.width / 2, Math.min(FIELD_WIDTH - keeper.width / 2, keeper.x));
  if (keeper.dash > 0) keeper.dash -= dt;
}

/** One simulation step: move everything, resolve catches and hits, advance the wave. */
export function stepWorld(state, dt, input, rng, spawnState) {
  const slowFactor = state.keeper.slow > 0 ? 0.45 : 1;
  const sdt = dt * slowFactor;
  state.elapsed += dt;
  state.waveTimer += dt;
  state.comboTimer -= dt;
  if (state.comboTimer <= 0) state.combo = 0;
  state.messageTimer = Math.max(0, state.messageTimer - dt);
  state.shake = Math.max(0, state.shake - dt * 30);

  updateWind(state, dt, rng);
  moveKeeper(state, dt, input);

  // Spawn showers on a timer that quickens with the wave.
  spawnState.timer -= sdt;
  if (spawnState.timer <= 0) {
    spawnState.timer = spawnInterval(state.wave);
    spawnShower(state, rng);
  }

  const windPush = state.wind * sdt;
  const keeper = state.keeper;
  const catchTop = KEEPER_Y - 34;
  const catchBottom = KEEPER_Y + 40;

  for (const mote of state.motes) {
    mote.y += mote.vy * sdt;
    mote.x += Math.sin(state.elapsed * mote.sway + mote.phase) * 26 * sdt + windPush * 0.5;
    if (mote.y > catchTop && mote.y < catchBottom && Math.abs(mote.x - keeper.x) < keeper.width / 2 + mote.r) {
      mote.dead = true;
      catchMote(state, mote);
    } else if (mote.y > FIELD_HEIGHT + 30) {
      mote.dead = true;
      if (mote.kind === KIND_MOTE) {
        // A mote that falls past is simply gone: the combo only fades with time
        // and breaks on a gloom hit, so the keeper is never punished for motes
        // it could never have reached.
        state.missed += 1;
      }
    }
  }

  for (const gloom of state.glooms) {
    gloom.y += gloom.vy * sdt;
    gloom.x += Math.sin(state.elapsed * gloom.sway + gloom.phase) * 34 * sdt + windPush * 0.6;
    // From wave 3 the glooms start drifting toward the keeper: the nearest threat is
    // the one to watch. Early waves let the player learn the dodge first.
    if (state.wave >= 3 && keeper.hurt <= 0) {
      gloom.x += Math.sign(keeper.x - gloom.x) * Math.min(20, 4 + state.wave * 2) * sdt;
    }
    if (keeper.hurt <= 0 && gloom.y > catchTop - 6 && gloom.y < catchBottom && Math.abs(gloom.x - keeper.x) < keeper.width / 2 + gloom.r - 6) {
      gloom.dead = true;
      hitGloom(state, gloom);
    } else if (gloom.y > FIELD_HEIGHT + 40) {
      gloom.dead = true;
    }
  }

  for (const pickup of state.pickups) {
    pickup.y += pickup.vy * sdt;
    pickup.x += Math.sin(state.elapsed * pickup.sway + pickup.phase) * 20 * sdt;
    if (pickup.y > catchTop && pickup.y < catchBottom && Math.abs(pickup.x - keeper.x) < keeper.width / 2 + pickup.r) {
      pickup.dead = true;
      takePickup(state, pickup);
    } else if (pickup.y > FIELD_HEIGHT + 30) {
      pickup.dead = true;
    }
  }

  state.motes = state.motes.filter((m) => !m.dead);
  state.glooms = state.glooms.filter((g) => !g.dead);
  state.pickups = state.pickups.filter((p) => !p.dead);

  for (const spark of state.sparks) {
    spark.life -= dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vy += 260 * dt;
  }
  state.sparks = state.sparks.filter((s) => s.life > 0);

  for (const f of state.floaters) {
    f.life -= dt;
    f.y -= 42 * dt;
  }
  state.floaters = state.floaters.filter((f) => f.life > 0);

  // Wave clear: a short breather, a bonus, then the next wave falls faster.
  if (state.waveTimer >= waveLength(state.wave)) {
    state.waveTimer = 0;
    state.wave += 1;
    state.waveClear += 1;
    const bonus = 100 * state.waveClear;
    state.score += bonus;
    state.message = `WAVE ${state.wave} — BONUS +${bonus}`;
    state.messageTimer = 2.4;
    playWaveClear();
  }

  return state.lives <= 0;
}
