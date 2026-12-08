// Pressing + tackling: the chaser hunts the ball, a tackle is one attempt
// per 0.5 s and a won ball pops TOWARD the tackler (never an instant re-trap).
import { PLAYER, BALL, dist } from '../config.js';
import { chaserFor } from './shape.js';

export function pressThink(w, team, dt) {
  const b = w.ball;
  const chaser = chaserFor(w, team);
  if (!chaser) return null;
  const d = dist(chaser.x, chaser.y, b.x, b.y);
  const loose = !b.holder;
  // Sprint when the ball is loose and far; hold off 80 px during kick-off grace.
  if (w.graceTimer > 0 && b.holder && b.holder.team !== team) {
    const hx = b.holder.x;
    const hy = b.holder.y;
    const hd = Math.hypot(chaser.x - hx, chaser.y - hy) || 1;
    const hold = 80;
    chaser.tx = hx + ((chaser.x - hx) / hd) * hold;
    chaser.ty = hy + ((chaser.y - hy) / hd) * hold;
    chaser.wantSprint = false;
  } else {
    chaser.tx = b.x;
    chaser.ty = b.y;
    chaser.wantSprint = loose && d > 220;
  }
  return chaser;
}

export function stealStep(w, dt) {
  const b = w.ball;
  if (!b.holder || w.graceTimer > 0) return;
  const carrier = b.holder;
  for (const p of w.players) {
    if (p.team === carrier.team) continue;
    if (p.tackleCd > 0) continue;
    const d = dist(p.x, p.y, carrier.x, carrier.y);
    if (d > PLAYER.tackleRange) continue;
    p.tackleCd = PLAYER.tackleCd;
    if (w.rng.chance(PLAYER.tackleChance)) {
      // Won: ball pops toward the tackler at 300, loose for a scramble.
      const dx = p.x - carrier.x;
      const dy = p.y - carrier.y;
      const len = Math.hypot(dx, dy) || 1;
      b.holder = null;
      b.vx = (dx / len) * 300;
      b.vy = (dy / len) * 300;
      b.vz = 20;
      b.lastTouch = p;
      b.shotTeam = -1;
      b.noTrapUntil = w.time + BALL.deflectClear;
      p.tackles = (p.tackles || 0) + 1;
      w.onTurnover(carrier.team, p.team);
      w.logEvent(`${p.name} wins it back!`);
      w.kickSound('tackle');
    }
  }
}
