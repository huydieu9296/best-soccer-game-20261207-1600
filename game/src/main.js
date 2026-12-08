// Lantern Cup — entry point. Fixed-timestep loop, screens, probe hooks.
import { createWorld, startMatch, step } from './world.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { stageShot } from './shots.js';
import { DIFFICULTY } from './config.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shotName = params.get('shot') || '';

const world = createWorld(seed, 1); // Pro by default
const audio = createAudio();
world.sounds = (n) => audio.play(n);
const input = createInput(canvas);
world.input = input;
const renderer = createRenderer(canvas);

window.__world = world;
window.__input = input;
Object.defineProperty(window, '__screen', {
  get() {
    if (world.help) return 'help';
    if (world.paused) return 'paused';
    return world.phase;
  },
});

window.__onKey = (code) => {
  if (code === 'Enter') {
    if (world.phase === 'title' || world.phase === 'over') startMatch(world);
    return;
  }
  if (code === 'KeyM') {
    audio.toggleMute();
    return;
  }
  if (code === 'KeyH') {
    world.help = !world.help;
    return;
  }
  if (code === 'KeyR') {
    if (world.phase !== 'title') startMatch(world);
    return;
  }
  if (code === 'KeyP') {
    if (world.phase === 'play' || world.phase === 'kickoff' || world.phase === 'goal') {
      world.paused = !world.paused;
    }
    return;
  }
  if (world.phase === 'title' && (code === 'Digit1' || code === 'Digit2' || code === 'Digit3')) {
    world.difficulty = DIFFICULTY[parseInt(code.slice(-1), 10) - 1];
  }
};

// Staged screenshot mode: freeze the staged frame and signal readiness.
if (shotName) {
  world.frozen = true;
  stageShot(world, shotName);
  renderer.render(world);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!world.paused && !world.help) {
      acc += dt;
      while (acc >= STEP) {
        step(world, STEP);
        acc -= STEP;
      }
    }
    renderer.render(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
