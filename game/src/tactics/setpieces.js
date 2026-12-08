// Set pieces: kick-off resets, halftime, full-time.
// The human always takes the kick-off as the forward — no cheap stolen goals.
import { PITCH, FORMATION, KICKOFF_FREEZE, KICKOFF_GRACE, HALFTIME_SECONDS } from '../config.js';

export function formationSpot(w, p) {
  const mates = w.players.filter((q) => q.team === p.team);
  const idx = mates.indexOf(p);
  const f = FORMATION[Math.min(idx, FORMATION.length - 1)];
  const flip = p.team === 0 ? 1 : -1;
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  return {
    x: cx + (f.x * PITCH.w - PITCH.w / 2) * flip,
    y: cy + (f.y * PITCH.h - PITCH.h / 2),
  };
}

export function resetPositions(w, kickoffTeam) {
  for (const p of w.players) {
    const s = formationSpot(w, p);
    p.x = s.x;
    p.y = s.y;
    p.vx = 0;
    p.vy = 0;
    p.tx = s.x;
    p.ty = s.y;
    p.faceX = p.team === 0 ? 1 : -1;
    p.faceY = 0;
    p.decideCd = 0.3 + w.rng.next() * 0.3;
    p.tackleCd = 0;
    p.stamina = 100;
    p.wantSprint = false;
    p.distributeCd = 0;
  }
  const b = w.ball;
  b.x = PITCH.x + PITCH.w / 2;
  b.y = PITCH.y + PITCH.h / 2;
  b.z = 0;
  b.vz = 0;
  b.vx = 0;
  b.vy = 0;
  b.shotTeam = -1;
  b.trail.length = 0;
  // Kick-off taker: the forward of the kicking team.
  const taker = w.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  b.holder = taker || null;
  b.lastTouch = taker || null;
  if (taker) {
    taker.x = PITCH.x + PITCH.w / 2 + (kickoffTeam === 0 ? -14 : 14);
    taker.y = PITCH.y + PITCH.h / 2;
    taker.faceX = kickoffTeam === 0 ? 1 : -1;
  }
  w.kickoffTeam = kickoffTeam;
  w.phase = 'kickoff';
  w.phaseTimer = KICKOFF_FREEZE;
  w.graceTimer = KICKOFF_GRACE;
  w.passChain = { team: kickoffTeam, count: 0, names: [] };
  w.lastShot = null;
}

export function endHalf(w) {
  if (w.half === 1) {
    w.phase = 'halftime';
    w.phaseTimer = HALFTIME_SECONDS;
    w.halftimeBestMove = bestMoveLine(w);
    w.logEvent(`Half-time: ${w.scoreHome}-${w.scoreAway}`);
    w.kickSound('whistle');
  } else {
    w.phase = 'over';
    w.phaseTimer = 0;
    w.finishMatch();
    w.kickSound('whistleLong');
  }
}

function bestMoveLine(w) {
  const c = w.bestChain || { count: 0, names: [] };
  if (c.count >= 3) {
    return `BEST MOVE — ${c.count}-pass TIKI-TAKA, ${c.names.join(' → ')}`;
  }
  return null;
}
