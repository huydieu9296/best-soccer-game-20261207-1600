// The stands: ~900 seeded crowd dots, a roar wave on goals, a dip on near
// misses, and a confetti burst when the ball crosses the line.
import { PITCH, W } from '../config.js';

const CROWD_COLORS = ['#f2ede4', '#ffd166', '#e8402f', '#2f7fe0', '#7fb069', '#f4a259'];

export function createCrowd(rng) {
  const dots = [];
  // Top stand band + both side strips.
  for (let i = 0; i < 900; i++) {
    const zone = rng.next();
    let x;
    let y;
    if (zone < 0.62) {
      x = 20 + rng.next() * (W - 40);
      y = 8 + rng.next() * 88;
    } else if (zone < 0.81) {
      x = 6 + rng.next() * 40;
      y = PITCH.y + rng.next() * PITCH.h;
    } else {
      x = W - 46 + rng.next() * 40;
      y = PITCH.y + rng.next() * PITCH.h;
    }
    dots.push({
      x,
      y,
      baseY: y,
      color: CROWD_COLORS[Math.floor(rng.next() * CROWD_COLORS.length)],
      phase: rng.next() * Math.PI * 2,
      size: 2 + rng.next() * 2.2,
    });
  }
  return dots;
}

export function spawnConfetti(w) {
  const cy = PITCH.y + PITCH.h / 2;
  for (let i = 0; i < 140; i++) {
    w.confetti.push({
      x: PITCH.x + PITCH.w / 2 + (w.rng.next() - 0.5) * 700,
      y: 60 + w.rng.next() * 300,
      vx: (w.rng.next() - 0.5) * 60,
      vy: 40 + w.rng.next() * 120,
      color: CROWD_COLORS[Math.floor(w.rng.next() * CROWD_COLORS.length)],
      size: 2 + w.rng.next() * 3,
      life: 1.6 + w.rng.next() * 0.8,
    });
  }
}

export function stepCrowd(w, dt) {
  // Roar decays; confetti falls and fades.
  w.roar = Math.max(0, (w.roar || 0) - dt * 0.45);
  w.crowdDip = Math.max(0, (w.crowdDip || 0) - dt * 0.8);
  for (const c of w.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt;
  }
  w.confetti = w.confetti.filter((c) => c.life > 0);
}

export function crowdLift(w, dot) {
  // Roar wave travels from the goal end across the stands; dip sinks on "OOH".
  const wave = w.roar > 0 ? Math.sin(dot.x * 0.02 - w.time * 9) * 7 * w.roar : 0;
  const dip = w.crowdDip > 0 ? 3 * w.crowdDip : 0;
  return wave - dip;
}
