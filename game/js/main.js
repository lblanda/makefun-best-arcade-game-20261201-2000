// Lumen Harvest — boot, the game loop, and the title / play / game-over flow.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, freshState } from './state.js';
import { createInput } from './input.js';
import { stepWorld } from './entities.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { makeRng } from './random.js';
import { playGameOver, setMuted, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
// The game draws its own hint line on the canvas: drop the HTML fallback text.
document.getElementById('fallback')?.remove();
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;

const input = createInput(canvas);
let state;
let rng;
let spawnState;
let lastTime = 0;
let paused = false;

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('lumen-harvest-best') || '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem('lumen-harvest-best', String(score));
  } catch {
    // Storage may be unavailable (private mode, sandbox): the game plays on regardless.
  }
}

function startRun() {
  state = freshState();
  state.best = readBest();
  rng = makeRng((Date.now() % 2147483647) || 1);
  spawnState = { timer: 0.6 };
  state.screen = SCREEN_PLAY;
  lastTime = performance.now();
}

function endRun() {
  state.screen = SCREEN_OVER;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.score);
  }
  playGameOver();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
  lastTime = now;
  if (!paused && state.screen === SCREEN_PLAY) {
    state.elapsed += 0;
    const over = stepWorld(state, dt, input, rng, spawnState);
    if (over) endRun();
  } else {
    state.elapsed += dt;
  }
  render(ctx, state);
  window.requestAnimationFrame(frame);
}

input.onKey = (code) => {
  unlockAudio();
  if (code === 'KeyM') {
    state.muted = !state.muted;
    setMuted(state.muted);
    return;
  }
  if (code === 'KeyP' && state.screen === SCREEN_PLAY) {
    paused = !paused;
    return;
  }
  if (code === 'KeyR') {
    startRun();
    return;
  }
  if (code === 'Enter' || code === 'Space') {
    if (state.screen === SCREEN_TITLE) startRun();
    else if (state.screen === SCREEN_OVER) startRun();
  }
};

canvas.addEventListener('pointerdown', () => {
  unlockAudio();
  if (state.screen === SCREEN_TITLE || state.screen === SCREEN_OVER) startRun();
});

if (shotName) {
  // Screenshot mode: stage a real game deterministically and hold the frame still.
  state = stageShot(shotName, seed);
  spawnState = { timer: 0.6 };
  render(ctx, state);
  // Keep repainting the same frozen frame so a slow screenshot still catches it.
  window.requestAnimationFrame(function hold() {
    render(ctx, state);
    window.requestAnimationFrame(hold);
  });
} else {
  state = freshState();
  state.best = readBest();
  rng = makeRng((Date.now() % 2147483647) || 1);
  spawnState = { timer: 0.6 };
  state.screen = SCREEN_TITLE;
  window.requestAnimationFrame(frame);
}
