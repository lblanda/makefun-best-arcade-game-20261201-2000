// Game state: score, lives, wave, combo and the keeper's run. One object, no globals.
export const FIELD_WIDTH = 1280;
export const FIELD_HEIGHT = 800;
export const KEEPER_Y = 700;
export const START_LIVES = 3;
export const MAX_COMBO = 8;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export const KIND_MOTE = 'mote';
export const KIND_SUN = 'sun';
export const KIND_GLOOM = 'gloom';
export const KIND_SHIELD = 'shield';
export const KIND_SLOW = 'slow';

/** A fresh run: score 0, three lantern lives, wave 1, no combo. */
export function freshState() {
  return {
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    lives: START_LIVES,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    caught: 0,
    missed: 0,
    hits: 0,
    bestCombo: 0,
    elapsed: 0,
    waveTimer: 0,
    waveClear: 0,
    keeper: {
      x: FIELD_WIDTH / 2,
      vx: 0,
      width: 96,
      height: 74,
      dash: 0,
      dashCooldown: 0,
      shield: false,
      slow: 0,
      hurt: 0,
    },
    motes: [],
    glooms: [],
    pickups: [],
    sparks: [],
    floaters: [],
    wind: 0,
    windTimer: 0,
    shake: 0,
    muted: false,
    message: '',
    messageTimer: 0,
  };
}

/** Points for catching one mote: base value times the combo multiplier. */
export function catchValue(kind, combo) {
  const base = kind === KIND_SUN ? 50 : 10;
  const mult = 1 + Math.min(combo, MAX_COMBO - 1);
  return base * mult;
}

/** Wave length in seconds: later waves last longer and fall faster. */
export function waveLength(wave) {
  return 24 + wave * 2;
}
