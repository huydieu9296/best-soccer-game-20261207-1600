// Ball physics: friction, height arc, trail, wall bounces, goal detection.
// A pass travels (trail), a shot rises (z arc + shadow separation).
import { PITCH, GOAL, BALL, clamp } from '../config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    z: 0, vz: 0,
    vx: 0, vy: 0,
    holder: null, // player object or null
    lastTouch: null, // last player to touch the ball
    shotTeam: -1, // team that took the last shot, -1 = none (drives on-target stats)
    trail: [], // [{x, y, age}] fading positions while the ball flies
    noTrapUntil: 0,
  };
}

export function ballSpeed(b) {
  return Math.hypot(b.vx, b.vy);
}

export function kickBall(w, b, tx, ty, speed, vz) {
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = vz || 0;
  b.holder = null;
  b.trail.length = 0;
}

export function stepBall(w, b, dt) {
  const now = w.time;
  if (b.holder) {
    // Dribble: glued to the carrier, a step ahead of them.
    const h = b.holder;
    const fx = h.faceX || 1;
    const fy = h.faceY || 0;
    b.x = h.x + fx * BALL.dribbleGap;
    b.y = h.y + fy * BALL.dribbleGap;
    b.z = 0;
    b.vz = 0;
    b.vx = 0;
    b.vy = 0;
    b.trail.length = 0;
    return;
  }

  // Height arc.
  if (b.z > 0 || b.vz !== 0) {
    b.vz -= BALL.gravity * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = Math.abs(b.vz) > 120 ? -b.vz * 0.25 : 0; // small bounce, then rest
    }
  }

  // Friction (exponential) + travel.
  const damp = Math.exp(-BALL.friction * dt);
  b.vx *= damp;
  b.vy *= damp;
  b.x += b.vx * dt;
  b.y += b.vy * dt;

  // Trail while the ball really travels.
  if (ballSpeed(b) > 150) {
    b.trail.push({ x: b.x, y: b.y, age: 0 });
    if (b.trail.length > 10) b.trail.shift();
  }
  for (const t of b.trail) t.age += dt;
  while (b.trail.length && b.trail[0].age > 0.3) b.trail.shift();
  if (ballSpeed(b) < 40) {
    b.vx = 0;
    b.vy = 0;
  }

  const cy = PITCH.y + PITCH.h / 2;
  const mouthTop = cy - GOAL.mouth / 2;
  const mouthBot = cy + GOAL.mouth / 2;
  const left = PITCH.x;
  const right = PITCH.x + PITCH.w;
  const top = PITCH.y;
  const bot = PITCH.y + PITCH.h;

  // Goal lines: inside the mouth scores, outside it bounces (behind the goal).
  if (b.x < left) {
    if (b.y > mouthTop && b.y < mouthBot) {
      w.goalScored(1); // away team attacks the left goal
      return;
    }
    b.x = left;
    b.vx = Math.abs(b.vx) * BALL.deflectMul;
    if (b.shotTeam >= 0) w.clearShot('wide');
  } else if (b.x > right) {
    if (b.y > mouthTop && b.y < mouthBot) {
      w.goalScored(0); // home team attacks the right goal
      return;
    }
    b.x = right;
    b.vx = -Math.abs(b.vx) * BALL.deflectMul;
    if (b.shotTeam >= 0) w.clearShot('wide');
  }

  // Touchlines bounce — indoor boards, the ball never leaves play sideways.
  if (b.y < top) {
    b.y = top;
    b.vy = Math.abs(b.vy) * BALL.deflectMul;
    if (b.shotTeam >= 0) w.clearShot('wide');
  } else if (b.y > bot) {
    b.y = bot;
    b.vy = -Math.abs(b.vy) * BALL.deflectMul;
    if (b.shotTeam >= 0) w.clearShot('wide');
  }

  b.x = clamp(b.x, left - 4, right + 4);
  b.y = clamp(b.y, top - 4, bot + 4);
}
