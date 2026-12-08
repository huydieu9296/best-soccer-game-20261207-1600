// Staged shots: deterministic scenes driven by the REAL rules from seed 1.
// cover = a goalmouth attack in flight, title = title over a living demo,
// goal = the instant a goal lands, end = a full match played out.
import { resetPositions } from './tactics/setpieces.js';
import { step } from './world.js';

const STEP = 1 / 60;

function fastForward(w, cond, maxSteps) {
  for (let i = 0; i < maxSteps; i++) {
    if (cond(w)) return true;
    step(w, STEP);
  }
  return cond(w);
}

export function stageShot(w, name) {
  w.demo = true;
  w.demoBehind = false;

  if (name === 'title') {
    w.phase = 'title';
    w.demoBehind = true;
    for (let i = 0; i < 240; i++) step(w, STEP); // 4 s of living demo
    return;
  }

  resetPositions(w, 0);
  w.phase = 'play';
  w.graceTimer = 0;

  if (name === 'cover') {
    // Goalmouth attack in the AWAY third: a Foxes ball flying right at the
    // goal — a pass or a shot mid-flight, trail visible, both teams + GK
    // in frame, the goal in frame.
    fastForward(
      w,
      (ww) => {
        const bb = ww.ball;
        return (
          !bb.holder &&
          bb.x > 950 &&
          bb.vx > 150 &&
          bb.lastTouch &&
          bb.lastTouch.team === 0
        );
      },
      30000
    );
    for (let i = 0; i < 8; i++) step(w, STEP); // 0.13 s of flight for the trail
    return;
  }

  if (name === 'goal') {
    const ok = fastForward(w, (ww) => ww.phase === 'goal', 60000);
    if (!ok) {
      // Fallback: freeze on a shot flying at the goal.
      fastForward(
        w,
        (ww) => !ww.ball.holder && ww.ball.shotTeam === 0 && ww.ball.x > 1000,
        20000
      );
    } else {
      for (let i = 0; i < 36; i++) step(w, STEP); // 0.6 s: banner + roar + confetti
    }
    return;
  }

  if (name === 'end') {
    fastForward(w, (ww) => ww.phase === 'over', 25000);
    return;
  }

  // Unknown scene: just play a little.
  for (let i = 0; i < 120; i++) step(w, STEP);
}
