// Keyboard and pointer input: held keys are read per frame, one-shot presses
// (confirm, end turn, target cycle, help) queue as flags, and pointer clicks
// queue their logical 1280x720 coordinates for main.js to hit-test.
export const ACTION_CONFIRM = 1;
export const ACTION_END_TURN = 2;
export const ACTION_CYCLE = 4;
export const ACTION_HELP = 8;

export function createInput(canvas) {
  let actions = 0;
  let clicks = [];
  let digit = 0;
  const keys = new Set();

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') actions |= ACTION_CONFIRM;
    else if (event.code === 'KeyE') actions |= ACTION_END_TURN;
    else if (event.code === 'Tab') { actions |= ACTION_CYCLE; event.preventDefault(); }
    else if (event.code === 'KeyH') actions |= ACTION_HELP;
    else if (event.code.startsWith('Digit')) {
      const n = Number(event.code.slice(5));
      if (n >= 1 && n <= 5) digit = n;
    } else return;
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => { keys.delete(event.code); });
  window.addEventListener('blur', () => { keys.clear(); });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    const scale = Math.min(scaleX, scaleY);
    // The renderer letterboxes the 1280x720 field centred in the window.
    const drawnW = 1280 * scale, drawnH = 720 * scale;
    const offX = (rect.width - drawnW) / 2, offY = (rect.height - drawnH) / 2;
    const x = (event.clientX - rect.left - offX) / scale;
    const y = (event.clientY - rect.top - offY) / scale;
    clicks.push({ x, y });
  });

  return {
    keys,
    takeActions() { const t = actions; actions = 0; return t; },
    takeClicks() { const t = clicks; clicks = []; return t; },
    digitPressed() {
      const d = digit; digit = 0; return d;
    },
  };
}
