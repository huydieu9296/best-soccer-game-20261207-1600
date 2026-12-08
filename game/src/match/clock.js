// Match clock: 2 halves x 90 real seconds, clock 1'-45' / 46'-90'.
import { HALF_SECONDS, MIN_PER_SECOND } from '../config.js';
import { endHalf } from '../tactics/setpieces.js';

export function matchMinute(w) {
  const m = Math.floor(w.elapsed * MIN_PER_SECOND) + 1;
  if (w.half === 1) return Math.min(45, m);
  return 46 + Math.min(44, m - 1);
}

export function clockText(w) {
  return `${matchMinute(w)}'`;
}

export function stepClock(w, dt) {
  w.elapsed += dt;
  w.matchElapsed += dt;
  // Possession: whoever holds the ball owns the second.
  const holder = w.ball.holder;
  if (holder) {
    if (holder.team === 0) w.stats.possHome += dt;
    else w.stats.possAway += dt;
  }
  if (w.elapsed >= HALF_SECONDS) {
    endHalf(w);
  }
}
