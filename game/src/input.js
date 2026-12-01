// Keyboard and pointer input. Held keys move the bed cursor; one-shot presses
// (apply tool, end day, open panels, pause) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost or counted twice.

export const ACTION_APPLY = 1;
export const ACTION_END_DAY = 2;
export const ACTION_PAUSE = 4;
export const ACTION_SHOP = 8;
export const ACTION_FEATS = 16;
export const ACTION_CONFIRM = 32;
export const ACTION_SEED_NEXT = 64;
export const ACTION_CLOSE = 128;

const TOOL_KEYS = { Digit1: 'plant', Digit2: 'water', Digit3: 'harvest', Digit4: 'clear' };

export function createInput(canvas) {
  let actions = 0;
  let tool = null;
  let seedNext = false;
  let cursorMove = { x: 0, y: 0 };
  let pointer = { x: -1, y: -1, down: false };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') cursorMove.x = -1;
    else if (event.code === 'ArrowRight' || event.code === 'KeyD') cursorMove.x = 1;
    else if (event.code === 'ArrowUp' || event.code === 'KeyW') cursorMove.y = -1;
    else if (event.code === 'ArrowDown' || event.code === 'KeyS') cursorMove.y = 1;
    else if (event.code === 'Space') { if (!event.repeat) actions |= ACTION_APPLY; }
    else if (event.code === 'Enter') { if (!event.repeat) actions |= ACTION_END_DAY; }
    else if (event.code === 'KeyP' || event.code === 'Escape') { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (event.code === 'KeyB') { if (!event.repeat) actions |= ACTION_SHOP; }
    else if (event.code === 'KeyF') { if (!event.repeat) actions |= ACTION_FEATS; }
    else if (event.code === 'KeyQ') { if (!event.repeat) seedNext = true; }
    else if (TOOL_KEYS[event.code]) { tool = TOOL_KEYS[event.code]; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft' || event.code === 'KeyA' || event.code === 'ArrowRight' || event.code === 'KeyD') cursorMove.x = 0;
    if (event.code === 'ArrowUp' || event.code === 'KeyW' || event.code === 'ArrowDown' || event.code === 'KeyS') cursorMove.y = 0;
  });
  window.addEventListener('blur', () => { cursorMove = { x: 0, y: 0 }; });

  // A click is a one-shot action, queued at pointerdown and taken once by the
  // loop: a fast click whose pointerup lands in the same frame must not be lost.
  let clickPoint = null;
  function setPointer(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
  }
  canvas.addEventListener('pointermove', setPointer);
  canvas.addEventListener('pointerdown', (event) => {
    setPointer(event);
    pointer.down = true;
    clickPoint = { x: pointer.x, y: pointer.y };
  });
  canvas.addEventListener('pointerup', () => { pointer.down = false; });

  return {
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      if (seedNext) { seedNext = false; return taken | ACTION_SEED_NEXT; }
      return taken;
    },
    /** A tool key pressed since the last call, or null. */
    takeTool() {
      const taken = tool;
      tool = null;
      return taken;
    },
    /** Cursor step held this frame: {x, y} of -1, 0 or 1. */
    cursorStep() { return cursorMove; },
    /** Pointer in canvas pixels, and whether it is held down. */
    pointer() { return pointer; },
    /** The queued click point since the last call, or null: one click, once. */
    takeClick() {
      const taken = clickPoint;
      clickPoint = null;
      return taken;
    },
  };
}
