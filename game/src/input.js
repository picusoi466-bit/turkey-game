// Keyboard and pointer input. Jumps and dashes are one-shot presses, queued as bit flags
// and taken once by the loop, so a press between two frames is never lost and never counted
// twice. Confirm starts or restarts; pause toggles the pause screen.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_JUMP = 4;
export const ACTION_DASH = 8;

const JUMP = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH = new Set(['ShiftLeft', 'ShiftRight', 'ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let actions = 0;
  /** Jump keys currently held down: holding the key is a full jump, tapping is a hop. */
  const heldJump = new Set();

  window.addEventListener('keydown', (event) => {
    if (JUMP.has(event.code)) {
      heldJump.add(event.code);
      if (!event.repeat) actions |= ACTION_JUMP | ACTION_CONFIRM;
    } else if (DASH.has(event.code)) {
      if (!event.repeat) actions |= ACTION_DASH;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (JUMP.has(event.code)) heldJump.delete(event.code);
  });
  window.addEventListener('blur', () => heldJump.clear());
  // A key released while the tab is hidden never sends keyup: nothing held is tracked here,
  // so there is nothing stale to clear on blur.
  target.addEventListener('pointerdown', () => {
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** True while any jump key is held down. */
    jumpHeld() {
      return heldJump.size > 0;
    },
  };
}
