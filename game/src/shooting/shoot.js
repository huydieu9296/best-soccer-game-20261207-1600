// Shooting + passing: shoot, pass to a teammate, driven pass to a spot.
// Every kick names its quality so the dock can show it.
import { BALL, PLAYER, GOAL, PITCH, goalCenter, pxToM, dist } from '../config.js';
import { kickBall } from './ball.js';

export function shotQuality(w, p) {
  const g = goalCenter(p.team);
  const d = dist(p.x, p.y, g.x, g.y);
  const m = pxToM(d);
  const boxLine = p.team === 0 ? PITCH.x + PITCH.w - GOAL.boxDepth : PITCH.x + GOAL.boxDepth;
  const insideBox = p.team === 0 ? p.x > boxLine : p.x < boxLine;
  if (d < 120) return 'ONE-ON-ONE';
  if (insideBox) return 'INSIDE THE BOX';
  return `LONG RANGE ${m}m`;
}

export function shoot(w, p) {
  const b = w.ball;
  const diff = w.difficulty;
  const g = goalCenter(p.team);
  // Aim at the goal mouth with a difficulty-based error; never aim outside it.
  // The spread is wide enough that a corner-placed shot can beat the keeper.
  const aimY = g.y + (w.rng.next() * 2 - 1) * (GOAL.mouth / 2 - 12) * diff.aimErr * 6;
  const aimX = g.x + (p.team === 0 ? 6 : -6);
  const d = dist(p.x, p.y, g.x, g.y);
  const speed = BALL.shootSpeed * (d < 200 ? 0.92 : 1);
  kickBall(w, b, aimX, aimY, speed, 130 + w.rng.next() * 90); // shots rise
  b.lastTouch = p;
  b.shotTeam = p.team;
  p.shots = (p.shots || 0) + 1;
  w.stats[p.team === 0 ? 'shotsHome' : 'shotsAway'] += 1;
  w.lastShot = { quality: shotQuality(w, p), shooter: p.name, minute: w.minute() };
  w.kickSound('shoot');
}

export function passTo(w, p, mate) {
  const b = w.ball;
  const d = dist(p.x, p.y, mate.x, mate.y);
  const speed = Math.min(BALL.passMax, Math.max(BALL.passMin, d * 1.7));
  // Lead the receiver slightly along their motion.
  const tx = mate.x + (mate.vx || 0) * 0.12;
  const ty = mate.y + (mate.vy || 0) * 0.12;
  kickBall(w, b, tx, ty, speed, 30 + w.rng.next() * 30);
  b.lastTouch = p;
  b.shotTeam = -1;
  b.intendedReceiver = mate;
  p.passes = (p.passes || 0) + 1;
  w.stats[p.team === 0 ? 'passesHome' : 'passesAway'] += 1;
  w.kickSound('pass');
}

// Driven pass: the ball goes to the clicked spot, not to the least-bad teammate.
export function drivePass(w, p, x, y) {
  const b = w.ball;
  kickBall(w, b, x, y, BALL.driveSpeed, 25);
  b.lastTouch = p;
  b.shotTeam = -1;
  b.intendedReceiver = null;
  p.passes = (p.passes || 0) + 1;
  w.stats[p.team === 0 ? 'passesHome' : 'passesAway'] += 1;
  w.kickSound('pass');
}

// Best-aligned teammate ahead of the carrier (for the X key).
export function bestForwardMate(w, p) {
  const dir = p.team === 0 ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of w.players) {
    if (m.team !== p.team || m === p || m.role === 'GK') continue;
    const ahead = (m.x - p.x) * dir;
    if (ahead < 0) continue;
    const score = ahead * 2 - Math.abs(m.y - p.y) * 0.5 - dist(p.x, p.y, m.x, m.y) * 0.2;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

// Best teammate full stop: the one with the most space, preferring forward.
// Used when nobody is ahead to pass to.
export function bestMate(w, p) {
  const dir = p.team === 0 ? 1 : -1;
  let best = null;
  let bestScore = -Infinity;
  for (const m of w.players) {
    if (m.team !== p.team || m === p || m.role === 'GK') continue;
    let nearestOpp = Infinity;
    for (const q of w.players) {
      if (q.team !== p.team) nearestOpp = Math.min(nearestOpp, dist(m.x, m.y, q.x, q.y));
    }
    const ahead = (m.x - p.x) * dir;
    const score = nearestOpp + ahead * 0.5;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}
