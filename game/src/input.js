// Input: mouse clicks (canvas coordinates, scaled from the element) and keyboard.
// Actions are queued as small objects the game loop consumes.
export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_BACKSPACE = 1 << 2;
export const ACTION_CLEAR = 1 << 3;
export const ACTION_SHUFFLE = 1 << 4;

export function createInput(canvas) {
  let actions = 0;
  const clicks = [];
  const letters = [];

  function scaleEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(scaleEvent(event));
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === ' ' || key === 'Enter') { actions |= ACTION_CONFIRM; event.preventDefault(); }
    else if (key === 'Escape' || key === 'p' || key === 'P') actions |= ACTION_PAUSE;
    else if (key === 'Backspace') { actions |= ACTION_BACKSPACE; event.preventDefault(); }
    else if (key === 'c' || key === 'C') actions |= ACTION_CLEAR;
    else if (key === 's' || key === 'S') actions |= ACTION_SHUFFLE;
    else if (/^[a-zA-Z]$/.test(key)) letters.push(key.toUpperCase());
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
    takeLetters() {
      return letters.splice(0, letters.length);
    },
  };
}
