// All sound is synthesised with WebAudio at play time: no audio files ship with the game.
let ctx = null;
let master = null;

function ensureContext() {
  if (ctx !== null) return ctx;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.35;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

/** Unlock audio on the first user gesture; browsers block sound before one. */
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume();
}

/** A bright chime that climbs with the combo: catching feels better the longer the streak runs. */
export function playCatch(combo) {
  if (!ensureContext()) return;
  const base = 523 * Math.pow(1.059463, Math.min(combo, 12));
  tone(base, 0.16, 'sine', 0.5);
  tone(base * 1.5, 0.2, 'sine', 0.28, 0.03);
}

/** A golden arpeggio for a sun mote: the risky catch pays loud. */
export function playSun(combo) {
  if (!ensureContext()) return;
  const base = 659 * Math.pow(1.059463, Math.min(combo, 12));
  tone(base, 0.14, 'triangle', 0.5);
  tone(base * 1.25, 0.14, 'triangle', 0.45, 0.07);
  tone(base * 1.5, 0.22, 'triangle', 0.45, 0.14);
}

/** A low thud: a gloom wisp hit the keeper. */
export function playHurt() {
  if (!ensureContext()) return;
  tone(160, 0.3, 'sawtooth', 0.5, 0, 55);
  tone(90, 0.35, 'square', 0.3, 0.02, 40);
}

/** A soft shimmer when the starshield absorbs a hit. */
export function playShield() {
  if (!ensureContext()) return;
  tone(880, 0.12, 'sine', 0.4);
  tone(1174, 0.2, 'sine', 0.35, 0.06);
}

/** A rising fanfare when a wave clears. */
export function playWaveClear() {
  if (!ensureContext()) return;
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.4, i * 0.09));
}

/** A short whoosh for the dash. */
export function playDash() {
  if (!ensureContext()) return;
  tone(300, 0.18, 'sine', 0.35, 0, 900);
}

/** Three descending notes: the run is over. */
export function playGameOver() {
  if (!ensureContext()) return;
  [392, 311, 233].forEach((f, i) => tone(f, 0.4, 'triangle', 0.4, i * 0.18));
}

export function setMuted(muted) {
  if (master) master.gain.value = muted ? 0 : 0.35;
}
