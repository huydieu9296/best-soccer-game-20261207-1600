// Support shape: outfielders hold a formation that shifts toward the ball,
// so the team moves as a unit instead of chasing as five individuals.
import { PITCH, FORMATION, clamp } from '../config.js';

export function baseSpot(w, p) {
  const idx = w.players.filter((q) => q.team === p.team).indexOf(p);
  const f = FORMATION[Math.min(idx, FORMATION.length - 1)];
  const flip = p.team === 0 ? 1 : -1;
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  return {
    x: cx + (f.x * PITCH.w - PITCH.w / 2) * flip,
    y: cy + (f.y * PITCH.h - PITCH.h / 2),
  };
}

export function holdShape(w, p) {
  const base = baseSpot(w, p);
  const b = w.ball;
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  const hasIt = b.holder && b.holder.team === p.team;
  let shiftX;
  let shiftY;
  if (hasIt) {
    // Our ball: push up with the attack, toward the ball — but hold width,
    // so the forward lanes stay open instead of everyone collapsing on it.
    shiftX = 0.25;
    shiftY = 0.25;
  } else {
    // Defending: stay goal-side — shift across toward the ball, but barely
    // upfield, so the line holds and forward lanes stay open.
    shiftX = 0.12;
    shiftY = 0.3;
  }
  const tx = clamp(base.x + (b.x - cx) * shiftX, PITCH.x + 24, PITCH.x + PITCH.w - 24);
  const ty = clamp(base.y + (b.y - cy) * shiftY, PITCH.y + 24, PITCH.y + PITCH.h - 24);
  p.tx = tx;
  p.ty = ty;
}

// Nearest outfielder to the ball becomes the chaser for this team.
export function chaserFor(w, team) {
  const b = w.ball;
  let best = null;
  let bestD = Infinity;
  for (const p of w.players) {
    if (p.team !== team || p.role === 'GK') continue;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
