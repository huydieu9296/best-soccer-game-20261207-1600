// Goalkeepers: track the ball along the line, rush out when it is close,
// catch slow balls, parry fast ones, and never let a >740 rocket be "saved".
import { GK, PITCH, GOAL, BALL, dist, clamp, ownGoalCenter } from '../config.js';
import { ballSpeed, kickBall } from '../shooting/ball.js';

export function keeperThink(w, gk, dt) {
  const b = w.ball;
  const own = ownGoalCenter(gk.team);
  const lineX = own.x + (gk.team === 0 ? GK.lineX : -GK.lineX);
  // Tracking error refreshes twice a second: the keeper guesses, he doesn't
  // glue to the ball — a well-placed shot to the far corner beats him.
  gk.trackCd = (gk.trackCd || 0) - dt;
  if (gk.trackCd <= 0) {
    gk.trackCd = 0.5;
    gk.trackErr = w.rng.range(-45, 45);
  }
  const d = dist(gk.x, gk.y, b.x, b.y);
  const isShot = b.shotTeam >= 0 && b.shotTeam !== gk.team;
  if ((isShot && d < 200) || (!b.holder && d < 180)) {
    // Rush out toward the ball.
    gk.tx = clamp(b.x, PITCH.x + 20, PITCH.x + PITCH.w - 20);
    gk.ty = b.y;
    gk.wantSprint = false;
  } else {
    // Track the ball along the line, clamped to the mouth.
    gk.tx = lineX;
    gk.ty = clamp(b.y + (gk.trackErr || 0), own.y - GOAL.mouth / 2 + 6, own.y + GOAL.mouth / 2 - 6);
    gk.wantSprint = false;
  }
}

// Called when a loose ball is near the keeper. Returns true if touched.
export function keeperTouch(w, gk) {
  const b = w.ball;
  if (b.holder) return false;
  if (w.time < b.noTrapUntil) return false;
  const d = dist(gk.x, gk.y, b.x, b.y);
  if (d > 26) return false; // out of reach — a placed shot beats him
  const sp = ballSpeed(b);
  if (sp > GK.parryMax) return false; // too fast to stop
  const wasShot = b.shotTeam >= 0 && b.shotTeam !== gk.team;
  if (sp < GK.catchSpeed && d < 22) {
    b.holder = gk;
    b.lastTouch = gk;
    b.shotTeam = -1;
    gk.saves = (gk.saves || 0) + 1;
    if (wasShot) {
      w.stats[gk.team === 0 ? 'savesHome' : 'savesAway'] += 1;
      w.stats[gk.team === 0 ? 'onAway' : 'onHome'] += 1;
      w.logEvent(`${gk.name} claims it!`);
    }
    w.kickSound('catch');
    return true;
  }
  // Parry: clear WIDE to the wing, not back to the shooter's feet — the
  // rebound lands near the touchline where either defence can win it.
  const gx = ownGoalCenter(gk.team).x;
  const dir = gk.team === 0 ? 1 : -1; // away from the goal being defended
  const side = b.y < PITCH.y + PITCH.h / 2 ? -1 : 1; // toward the nearest touchline
  const awayX = b.x + dir * 200;
  const awayY = clamp(b.y + side * 130, PITCH.y + 30, PITCH.y + PITCH.h - 30);
  kickBall(w, b, awayX, awayY, Math.max(300, sp * BALL.deflectMul), 60);
  b.lastTouch = gk;
  b.noTrapUntil = w.time + BALL.deflectClear;
  gk.saves = (gk.saves || 0) + 1;
  if (wasShot) {
    w.stats[gk.team === 0 ? 'savesHome' : 'savesAway'] += 1;
    w.stats[gk.team === 0 ? 'onAway' : 'onHome'] += 1;
    w.logEvent(`${gk.name} parries it away!`);
  }
  w.kickSound('parry');
  return true;
}

// After a catch, distribute to the nearest defender upfield.
export function keeperDistribute(w, gk) {
  const b = w.ball;
  if (b.holder !== gk) return;
  let best = null;
  let bestD = Infinity;
  for (const m of w.players) {
    if (m.team !== gk.team || m.role === 'GK') continue;
    const d = dist(gk.x, gk.y, m.x, m.y);
    if (d < bestD) {
      bestD = d;
      best = m;
    }
  }
  if (!best) return;
  const d = dist(gk.x, gk.y, best.x, best.y);
  const speed = Math.min(BALL.passMax, Math.max(BALL.passMin, d * 1.7));
  kickBall(w, b, best.x, best.y, speed, 40);
  b.lastTouch = gk;
  b.intendedReceiver = best;
  gk.distributeCd = 1.2;
}
