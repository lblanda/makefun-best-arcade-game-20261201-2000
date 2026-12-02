// Screenshot scenes behind ?shot=title|play|storm|end. Each one plays the real rules forward
// from a fresh run for a fixed number of steps, steered by a simple autopilot, so the frame
// is what a real game looks like and the same seed always gives the same frame.
import { FIELD_WIDTH, KEEPER_Y, KIND_GLOOM, KIND_MOTE, KIND_SUN, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, freshState } from './state.js';
import { makeRng } from './random.js';
import { stepWorld } from './entities.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 58;
const STORM_SECONDS = 96;
const END_LIMIT_SECONDS = 600;

/** Fake input for the autopilot: it steers by setting left/right each step. */
function fakeInput() {
  return { left: false, right: false, dashQueued: false, mouseX: null, usingMouse: false };
}

/**
 * The good pilot: glide toward the light mote it can reach in time — the one whose
 * fall line is nearest, weighing how far the keeper must travel against how long
 * the mote has left to fall — but swerve away when a gloom is falling straight at
 * the keeper. The storm pilot is the same, just later.
 */
function autopilot(state, careless) {
  const keeper = state.keeper;
  let mote = null;
  let bestCost = Infinity;
  for (const m of state.motes) {
    if (m.kind !== KIND_MOTE && m.kind !== KIND_SUN) continue;
    const travel = Math.abs(m.x - keeper.x) / 560;
    const fall = Math.max(0, (KEEPER_Y - 34 - m.y) / m.vy);
    const cost = travel + 0.5 * fall;
    if (fall < travel + 0.4) continue;
    if (cost < bestCost) {
      bestCost = cost;
      mote = m;
    }
  }
  const input = fakeInput();
  let dir = 0;
  if (mote) {
    const dx = mote.x - keeper.x;
    if (Math.abs(dx) > 10) dir = Math.sign(dx);
  }
  if (!careless) {
    for (const g of state.glooms) {
      const fallingOnKeeper = g.y > KEEPER_Y - 380 && g.y < KEEPER_Y && Math.abs(g.x - keeper.x) < 130;
      if (fallingOnKeeper) {
        dir = g.x >= keeper.x ? -1 : 1;
        break;
      }
    }
  }
  if (dir < 0) input.left = true;
  if (dir > 0) input.right = true;
  return input;
}

/** Run the world forward for `seconds` of play with the autopilot at the wheel. */
function simulate(state, rng, seconds, careless) {
  const spawnState = { timer: 0.5 };
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const over = stepWorld(state, STEP, autopilot(state, careless), rng, spawnState);
    if (over) break;
  }
}

/** Set `state` to the named scene and return the screen to draw over it. */
export function stageShot(name, seed) {
  const rng = makeRng(seed);
  const state = freshState();
  state.best = 1240;

  if (name === 'title') {
    // A few motes drifting behind the title overlay, for depth.
    for (let i = 0; i < 7; i += 1) {
      state.motes.push({
        kind: i === 3 ? KIND_SUN : KIND_MOTE,
        x: 120 + i * 170,
        y: 120 + (i % 3) * 130,
        r: i === 3 ? 17 : 13,
        vy: 90,
        vx: 0,
        sway: 1,
        phase: i,
        spin: 0,
        born: 0,
      });
    }
    state.screen = SCREEN_TITLE;
    state.elapsed = 2.4;
    return state;
  }

  if (name === 'storm') {
    state.screen = SCREEN_PLAY;
    simulate(state, rng, STORM_SECONDS, false);
    // A golden sun mote and a shield gift, right where the eye lands.
    state.motes.push({ kind: KIND_SUN, x: FIELD_WIDTH / 2 + 180, y: 300, r: 17, vy: 170, vx: 0, sway: 1, phase: 1, spin: 0.5, born: 0 });
    state.pickups.push({ kind: 'shield', x: FIELD_WIDTH / 2 - 260, y: 340, r: 16, vy: 70, sway: 1, phase: 2 });
    return state;
  }

  if (name === 'end') {
    state.screen = SCREEN_PLAY;
    simulate(state, rng, END_LIMIT_SECONDS, true);
    state.screen = SCREEN_OVER;
    state.elapsed += 0.8;
    return state;
  }

  // Default: the cover — wave 3, a healthy combo, motes everywhere.
  state.screen = SCREEN_PLAY;
  simulate(state, rng, PLAY_SECONDS, false);
  state.motes.push({ kind: KIND_SUN, x: FIELD_WIDTH / 2 + 220, y: 260, r: 17, vy: 170, vx: 0, sway: 1, phase: 1, spin: 0.5, born: 0 });
  return state;
}
