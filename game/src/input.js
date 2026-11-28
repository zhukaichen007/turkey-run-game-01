// Keyboard and mouse input, read once a frame. Space / ArrowUp / W / click / tap
// jumps; ArrowDown / S slides under the swinging knife; P pauses; M mutes.
// A click also starts the game and restarts it, so the whole game is playable
// with the mouse alone.

export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_SLIDE = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const SLIDE_KEYS = new Set(['ArrowDown', 'KeyS']);

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let slideHeld = false;

  function press(code) {
    if (JUMP_KEYS.has(code)) queued |= ACTION_JUMP | ACTION_CONFIRM;
    else if (code === 'Enter') queued |= ACTION_CONFIRM;
    else if (code === 'KeyP' || code === 'Escape') queued |= ACTION_PAUSE;
    else if (code === 'KeyM') queued |= ACTION_MUTE;
    if (SLIDE_KEYS.has(code)) slideHeld = true;
    held.add(code);
  }

  function release(code) {
    held.delete(code);
    if (SLIDE_KEYS.has(code)) slideHeld = [...held].some((key) => SLIDE_KEYS.has(key));
  }

  function onKeyDown(event) {
    // Space and arrows would scroll the page: keep them for the game.
    if ([...JUMP_KEYS, ...SLIDE_KEYS].includes(event.code)) event.preventDefault();
    if (!event.repeat) press(event.code);
  }

  function onKeyUp(event) {
    release(event.code);
  }

  function onPointerDown(event) {
    event.preventDefault();
    queued |= ACTION_JUMP | ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Actions pressed since the last call (edge-triggered). */
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** True while a slide key is held down. */
    sliding() {
      return slideHeld;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
