// Input: keys + click-to-pass. One-shot flags (shoot/pass/click) are consumed
// by the world step and cleared there, so a single press never double-fires.
import { PITCH } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    up: false, down: false, left: false, right: false, sprint: false,
    click: null, shoot: false, pass: false,
  };

  function sync() {
    input.up = keys.has('KeyW') || keys.has('ArrowUp');
    input.down = keys.has('KeyS') || keys.has('ArrowDown');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
    input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  const KEY_ACTIONS = {
    Space: () => {
      input.shoot = true;
    },
    KeyX: () => {
      input.pass = true;
    },
  };

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    sync();
    if (KEY_ACTIONS[e.code]) KEY_ACTIONS[e.code]();
    if (window.__onKey) window.__onKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    sync();
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = canvas.width / rect.width;
    const sy = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * sx;
    const y = (e.clientY - rect.top) * sy;
    if (x >= PITCH.x && x <= PITCH.x + PITCH.w && y >= PITCH.y && y <= PITCH.y + PITCH.h) {
      input.click = { x, y };
    }
  });
  return input;
}
