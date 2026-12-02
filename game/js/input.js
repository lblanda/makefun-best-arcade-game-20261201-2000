// Keyboard and mouse input: arrows or A/D to glide, mouse to steer, Space or click to dash.
export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    dashQueued: false,
    mouseX: null,
    usingMouse: false,
    anyKey: false,
    onKey: null,
  };

  const keyMap = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.anyKey = true;
    const field = keyMap[event.code];
    if (field) {
      input[field] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      input.dashQueued = true;
      event.preventDefault();
      return;
    }
    if (typeof input.onKey === 'function') input.onKey(event.code);
  });

  window.addEventListener('keyup', (event) => {
    const field = keyMap[event.code];
    if (field) input[field] = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.usingMouse = true;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.usingMouse = true;
    input.dashQueued = true;
    event.preventDefault();
  });

  window.addEventListener('blur', () => {
    input.left = false;
    input.right = false;
  });

  return input;
}

/** -1, 0 or 1: which way the keeper should glide this frame. */
export function steerDirection(input, keeperX) {
  if (input.usingMouse && input.mouseX !== null) {
    const dx = input.mouseX - keeperX;
    if (Math.abs(dx) < 6) return 0;
    return dx > 0 ? 1 : -1;
  }
  if (input.left && !input.right) return -1;
  if (input.right && !input.left) return 1;
  return 0;
}
