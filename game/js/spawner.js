// Wave spawner: what falls, how fast, and in what patterns. Later waves fall faster,
// carry more glooms, and blow sideways wind so the keeper has to keep moving.
import { FIELD_WIDTH, KIND_GLOOM, KIND_MOTE, KIND_SHIELD, KIND_SLOW, KIND_SUN } from './state.js';
import { pick, range } from './random.js';

const SHOWER_PATTERNS = ['rain', 'arc', 'pair', 'zigzag'];

/** Fall speed for a wave: motes drift, sun motes dive, glooms stalk. */
export function fallSpeed(wave, kind, rng) {
  const base = 95 + wave * 14;
  if (kind === KIND_SUN) return base * 1.9 + range(rng, 0, 30);
  if (kind === KIND_GLOOM) return base * 0.85 + range(rng, 0, 25);
  return base + range(rng, 0, 40);
}

/** Spawn interval in seconds: the sky gets busier every wave. */
export function spawnInterval(wave) {
  return Math.max(0.45, 1.0 - wave * 0.05);
}

/** Chance a spawn is a gloom wisp: 1 in 8 early, 1 in 3 by wave 8. */
export function gloomChance(wave) {
  return Math.min(0.34, 0.11 + wave * 0.022);
}

/** One spawn event: pick a pattern and drop its motes into the world. */
export function spawnShower(state, rng) {
  const wave = state.wave;
  const pattern = pick(rng, SHOWER_PATTERNS);
  const cx = range(rng, 90, FIELD_WIDTH - 90);
  const speed = (kind) => fallSpeed(wave, kind, rng);

  const dropMote = (x, y, kind) => {
    const list = kind === KIND_GLOOM ? state.glooms : state.motes;
    list.push({
      kind,
      x,
      y,
      r: kind === KIND_SUN ? 17 : kind === KIND_GLOOM ? 20 : 13,
      vy: speed(kind),
      vx: 0,
      sway: range(rng, 0.4, 1.4),
      phase: range(rng, 0, Math.PI * 2),
      spin: range(rng, -1.2, 1.2),
      born: state.elapsed,
    });
  };

  if (pattern === 'arc') {
    for (let i = 0; i < 5; i += 1) {
      const x = cx + (i - 2) * 62;
      dropMote(x, -30 - Math.abs(i - 2) * 26, KIND_MOTE);
    }
    if (rng() < gloomChance(wave)) dropMote(cx + range(rng, -160, 160), -40, KIND_GLOOM);
  } else if (pattern === 'pair') {
    dropMote(cx, -30, KIND_MOTE);
    dropMote(cx + range(rng, 90, 170), -30, rng() < 0.25 ? KIND_SUN : KIND_MOTE);
    if (rng() < gloomChance(wave)) dropMote(cx + range(rng, -200, 200), -60, KIND_GLOOM);
  } else if (pattern === 'zigzag') {
    for (let i = 0; i < 4; i += 1) {
      dropMote(cx + (i % 2 === 0 ? -110 : 110), -30 - i * 44, KIND_MOTE);
    }
    if (rng() < gloomChance(wave) + 0.1) dropMote(cx, -30, KIND_GLOOM);
  } else {
    dropMote(cx, -30, rng() < 0.12 ? KIND_SUN : KIND_MOTE);
    if (rng() < gloomChance(wave)) dropMote(range(rng, 60, FIELD_WIDTH - 60), -50, KIND_GLOOM);
  }

  // A rare gift drifts down: a shield or a slow-fall, never both at once.
  if (rng() < 0.045) {
    const kind = rng() < 0.5 ? KIND_SHIELD : KIND_SLOW;
    state.pickups.push({
      kind,
      x: range(rng, 80, FIELD_WIDTH - 80),
      y: -30,
      r: 16,
      vy: 70,
      sway: 1,
      phase: range(rng, 0, Math.PI * 2),
    });
  }
}

/** Wind gusts: every few seconds the wind changes and pushes everything sideways. */
export function updateWind(state, dt, rng) {
  state.windTimer -= dt;
  if (state.windTimer <= 0) {
    state.windTimer = range(rng, 3.5, 6);
    const strength = Math.min(90, 25 + state.wave * 7);
    state.wind = range(rng, -strength, strength);
    if (Math.abs(state.wind) < 18) state.wind = 0;
  }
}
