// Keyboard and mouse for Amber Acres: WASD / arrows walk the farmer, 1-4 pick a tool,
// Q cycles the seed, Space or E uses the tool where the farmer stands, B sleeps, P pauses.
// Clicks carry canvas coordinates, so the renderer and the input agree on every button.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SLEEP = 4;
export const ACTION_CYCLE_SEED = 8;
export const ACTION_USE_TOOL = 16;

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const clicks = [];
  const mouse = { x: 0, y: 0, inside: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    mouse.x = point.x;
    mouse.y = point.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.inside = false; });
  canvas.addEventListener('mousedown', (event) => {
    const point = toCanvas(event);
    mouse.x = point.x;
    mouse.y = point.y;
    clicks.push(point);
  });

  /** The walk direction from the held keys, as a unit-ish vector. */
  function direction() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const move = MOVE_KEYS[code];
      if (move) {
        x += move[0];
        y += move[1];
      }
    }
    return { x, y };
  }

  /** One-shot actions pressed since the last frame (Space/Enter, P, B, Q, E). */
  function takeActions() {
    let actions = 0;
    if (pressed.has('Space') || pressed.has('Enter')) actions |= ACTION_CONFIRM;
    if (pressed.has('KeyP') || pressed.has('Escape')) actions |= ACTION_PAUSE;
    if (pressed.has('KeyB')) actions |= ACTION_SLEEP;
    if (pressed.has('KeyQ')) actions |= ACTION_CYCLE_SEED;
    if (pressed.has('KeyE')) actions |= ACTION_USE_TOOL;
    pressed.clear();
    return actions;
  }

  /** The tool key (Digit1..4) pressed since the last frame, or null. */
  function takeToolKey() {
    for (let index = 1; index <= 4; index += 1) {
      if (pressed.has(`Digit${index}`)) return index - 1;
    }
    return null;
  }

  /** The oldest unhandled click, or null when the queue is empty. */
  function takeClick() {
    return clicks.shift() ?? null;
  }

  function clearPressed() {
    pressed.clear();
  }

  return { direction, takeActions, takeToolKey, takeClick, clearPressed, mouse, held };
}
