// Keyboard and mouse, read in stage pixels. Edge presses go through
// justPressed, which eats the press, so holding a key never restarts the game
// again and again.
export function makeInput(canvas) {
  const held = new Set();
  const fresh = new Set();
  const pointer = { x: 0, y: 0, down: false, seen: false };
  let tapped = false;

  function toStage(event) {
    const box = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - box.left) / box.width) * canvas.width,
      y: ((event.clientY - box.top) / box.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
      event.preventDefault();
    }
    if (!held.has(event.code)) fresh.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    pointer.down = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = toStage(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.seen = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toStage(event);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    tapped = true;
  });
  window.addEventListener('mouseup', () => {
    pointer.down = false;
  });

  return {
    held,
    pointer,
    down(code) {
      return held.has(code);
    },
    justPressed(code) {
      if (!fresh.has(code)) return false;
      fresh.delete(code);
      return true;
    },
    justTapped() {
      if (!tapped) return false;
      tapped = false;
      return true;
    },
    // Arrows and WASD share one -1/0/1 movement pair.
    steer() {
      let x = 0;
      let y = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) x -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) x += 1;
      if (held.has('ArrowUp') || held.has('KeyW')) y -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    shooting() {
      return pointer.down || held.has('Space');
    },
  };
}
