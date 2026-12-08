// World: creates the match state and steps it. Phases: title, kickoff, play,
// goal (banner), halftime, over. The human takes the kick-off as the forward.
import {
  PITCH, GOAL, PLAYER, GK, TEAMS, DIFFICULTY, HALF_SECONDS, GOAL_BANNER,
  KICKOFF_GRACE, dist, goalCenter, clamp,
} from './config.js';
import { makeRng } from './random.js';
import { createBall, stepBall, ballSpeed } from './shooting/ball.js';
import { shoot, passTo, drivePass, bestForwardMate, bestMate } from './shooting/shoot.js';
import { holdShape, chaserFor } from './tactics/shape.js';
import { pressThink, stealStep } from './tactics/press.js';
import { keeperThink, keeperTouch, keeperDistribute } from './tactics/keeper.js';
import { resetPositions } from './tactics/setpieces.js';
import { updateStamina, sprintFactor } from './stamina/sprint.js';
import { logEvent } from './commentary/ticker.js';
import { createCrowd, spawnConfetti, stepCrowd } from './crowd/stands.js';
import { matchMinute, stepClock } from './match/clock.js';
import { manOfTheMatch, loadBest, saveBest } from './match/awards.js';

export function createWorld(seed = 1, diffIdx = 1) {
  const rng = makeRng(seed);
  const players = [];
  TEAMS.forEach((t, ti) => {
    t.players.slice(0, 5).forEach((def, i) => {
      players.push({
        id: ti * 10 + i,
        name: def.name,
        num: def.num,
        role: def.role,
        team: ti,
        x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
        faceX: ti === 0 ? 1 : -1, faceY: 0,
        stamina: 100, decideCd: 0, tackleCd: 0, distributeCd: 0,
        wantSprint: false, goals: 0, assists: 0, saves: 0,
        passes: 0, tackles: 0, shots: 0,
      });
    });
  });

  const w = {
    seed,
    rng,
    difficulty: DIFFICULTY[diffIdx],
    phase: 'title',
    paused: false,
    help: false,
    half: 1,
    elapsed: 0,
    matchElapsed: 0,
    time: 0,
    scoreHome: 0,
    scoreAway: 0,
    players,
    ball: createBall(),
    events: [],
    stats: {
      shotsHome: 0, shotsAway: 0, onHome: 0, onAway: 0,
      savesHome: 0, savesAway: 0, possHome: 0, possAway: 0,
      passesHome: 0, passesAway: 0,
    },
    passChain: { team: 0, count: 0, names: [] },
    bestChain: { count: 0, names: [] },
    lastShot: null,
    lastPasser: null,
    goalScorer: null,
    goalTeam: -1,
    goalTimer: 0,
    kickoffTeam: 0,
    phaseTimer: 0,
    graceTimer: 0,
    halftimeBestMove: null,
    demo: true, // title screen runs a living demo behind it
    demoBehind: true,
    crowd: createCrowd(rng),
    confetti: [],
    roar: 0,
    crowdDip: 0,
    netRipple: 0,
    motm: null,
    best: loadBest(),
    humanPlayer: null,
    switchCd: 0,
    input: null,
    sounds: null,
    frozen: false,
  };

  // Hooks the sub-modules call back into.
  w.minute = () => matchMinute(w);
  w.logEvent = (t) => logEvent(w, t);
  w.kickSound = (n) => {
    if (w.sounds) w.sounds(n);
  };
  w.goalScored = (team) => goalScored(w, team);
  w.clearShot = (kind) => clearShot(w, kind);
  w.onTurnover = (from, to) => onTurnover(w, from, to);
  w.finishMatch = () => finishMatch(w);

  resetPositions(w, 0);
  w.phase = 'title';
  w.demoBehind = true;
  return w;
}

export function startMatch(w) {
  w.half = 1;
  w.elapsed = 0;
  w.matchElapsed = 0;
  w.scoreHome = 0;
  w.scoreAway = 0;
  w.events.length = 0;
  w.stats = {
    shotsHome: 0, shotsAway: 0, onHome: 0, onAway: 0,
    savesHome: 0, savesAway: 0, possHome: 0, possAway: 0,
    passesHome: 0, passesAway: 0,
  };
  w.passChain = { team: 0, count: 0, names: [] };
  w.bestChain = { count: 0, names: [] };
  w.motm = null;
  w.demo = false;
  w.demoBehind = false;
  resetPositions(w, 0);
}

function goalScored(w, team) {
  const scorer = w.ball.lastTouch;
  const b = w.ball;
  if (w.phase === 'title') {
    // Living demo behind the title screen: reset silently, no banner.
    resetPositions(w, 1 - team);
    w.phase = 'title';
    return;
  }
  if (team === 0) w.scoreHome += 1;
  else w.scoreAway += 1;
  if (b.shotTeam >= 0) {
    w.stats[b.shotTeam === 0 ? 'onHome' : 'onAway'] += 1;
  }
  if (scorer && scorer.team === team) {
    scorer.goals = (scorer.goals || 0) + 1;
    if (w.lastPasser && w.lastPasser !== scorer && w.lastPasser.team === team) {
      w.lastPasser.assists = (w.lastPasser.assists || 0) + 1;
    }
  }
  w.goalScorer = scorer ? scorer.name : 'Unknown';
  w.goalTeam = team;
  w.phase = 'goal';
  w.goalTimer = GOAL_BANNER;
  w.roar = 1;
  w.netRipple = 1;
  spawnConfetti(w);
  w.logEvent(`GOAL! ${w.goalScorer} — ${w.scoreHome}-${w.scoreAway}`);
  w.kickSound('goal');
}

function clearShot(w, kind) {
  const b = w.ball;
  if (b.shotTeam < 0) return;
  b.shotTeam = -1;
  if (kind === 'wide') {
    w.crowdDip = 1;
    w.logEvent('Wide! The crowd groans — OOH!');
  }
}

function onTurnover(w, fromTeam, toTeam) {
  const c = w.passChain;
  if (c.count >= 3 && c.count > w.bestChain.count) {
    w.bestChain = { count: c.count, names: [...c.names] };
  }
  w.passChain = { team: toTeam, count: 0, names: [] };
  // Counter-attack: possession flips in the attacking half.
  const b = w.ball;
  const attacking = toTeam === 0 ? b.x > PITCH.x + PITCH.w / 2 : b.x < PITCH.x + PITCH.w / 2;
  if (attacking) {
    w.logEvent(`COUNTER-ATTACK! ${toTeam === 0 ? 'Foxes' : 'Herons'} break!`);
  }
}

function finishMatch(w) {
  w.motm = manOfTheMatch(w);
  saveBest(w);
  w.best = loadBest();
  w.logEvent(`Full-time: Foxes ${w.scoreHome}-${w.scoreAway} Herons`);
}

export function step(w, dt) {
  w.time += dt;
  stepCrowd(w, dt);
  w.netRipple = Math.max(0, w.netRipple - dt * 0.8);

  if (w.phase === 'title') {
    if (w.demoBehind) playStep(w, dt, true);
    return;
  }
  if (w.phase === 'kickoff') {
    w.phaseTimer -= dt;
    if (w.phaseTimer <= 0) w.phase = 'play';
    return;
  }
  if (w.phase === 'goal') {
    w.goalTimer -= dt;
    if (w.goalTimer <= 0) resetPositions(w, 1 - w.goalTeam);
    return;
  }
  if (w.phase === 'halftime') {
    w.phaseTimer -= dt;
    if (w.phaseTimer <= 0) {
      w.half = 2;
      w.elapsed = 0;
      resetPositions(w, 1); // away kick off the second half
    }
    return;
  }
  if (w.phase === 'over') return;

  // phase === 'play'
  if (w.graceTimer > 0) w.graceTimer -= dt;
  const before = w.phase;
  stepClock(w, dt);
  if (w.phase !== before) return; // half ended
  playStep(w, dt, false);
}

function playStep(w, dt, silent) {
  const b = w.ball;
  const inp = w.input;

  // --- human control (skipped in demo) ---
  if (!w.demo) {
    w.switchCd -= dt;
    const holder = b.holder;
    if (holder && holder.team === 0 && holder.role !== 'GK' && holder !== w.humanPlayer) {
      w.humanPlayer = holder; // take the carrier
      w.switchCd = 0.4;
    } else if ((!holder || holder.team !== 0) && w.switchCd <= 0) {
      w.humanPlayer = nearestHomeOutfielder(w);
      w.switchCd = 0.4;
    }
    const hp = w.humanPlayer;
    if (hp) {
      let mx = 0;
      let my = 0;
      if (inp) {
        if (inp.up) my -= 1;
        if (inp.down) my += 1;
        if (inp.left) mx -= 1;
        if (inp.right) mx += 1;
        if (inp.click) {
          if (b.holder === hp) drivePass(w, hp, inp.click.x, inp.click.y);
          inp.click = null;
        }
        if (inp.shoot && b.holder === hp) {
          shoot(w, hp);
          inp.shoot = false;
        }
        if (inp.pass && b.holder === hp) {
          const mate = bestForwardMate(w, hp);
          if (mate) passTo(w, hp, mate);
          inp.pass = false;
        }
        hp.wantSprint = !!inp.sprint;
      }
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        hp.tx = hp.x + (mx / len) * 60;
        hp.ty = hp.y + (my / len) * 60;
      } else {
        hp.tx = hp.x;
        hp.ty = hp.y;
      }
    }
  }

  // --- AI brains ---
  for (const p of w.players) {
    if (!w.demo && p === w.humanPlayer) continue;
    if (p.role === 'GK') {
      keeperThink(w, p, dt);
      continue;
    }
    if (b.holder === p) {
      carrierThink(w, p, dt);
    } else if (chaserFor(w, p.team) === p) {
      pressThink(w, p.team, dt);
    } else {
      holdShape(w, p);
    }
  }
  // The intended receiver comes to meet a pass in flight — passes complete
  // instead of dying in the lane.
  if (!b.holder && b.intendedReceiver) {
    b.intendedReceiver.tx = b.x;
    b.intendedReceiver.ty = b.y;
  }

  // --- movement ---
  for (const p of w.players) {
    movePlayer(w, p, dt);
  }
  separatePlayers(w);

  // --- ball ---
  const prevHolder = b.holder;
  stepBall(w, b, dt);
  if (w.phase === 'goal') return; // a goal was scored inside stepBall
  if (!b.holder) {
    // Keeper first (catch <430, parry 430-740), then outfield trap <260.
    const gks = w.players.filter((p) => p.role === 'GK');
    let touched = false;
    for (const gk of gks) {
      if (keeperTouch(w, gk)) {
        touched = true;
        break;
      }
    }
    if (!touched && w.time > b.noTrapUntil) trapBall(w);
  }
  // Keeper with the ball distributes after a beat.
  for (const p of w.players) {
    if (p.role === 'GK' && b.holder === p) {
      p.distributeCd -= dt;
      if (p.distributeCd <= 0) {
        keeperDistribute(w, p);
        p.distributeCd = 1.2;
      }
    }
  }

  stealStep(w, dt);
  void prevHolder;
}

function carrierThink(w, p, dt) {
  p.decideCd -= dt;
  if (p.decideCd > 0) {
    // Keep dribbling toward the goal while deciding.
    const g = goalCenter(p.team);
    p.tx = p.x + (g.x - p.x) * 0.2;
    p.ty = p.y + (g.y - p.y) * 0.2;
    return;
  }
  const interval = 0.45 * (w.difficulty.react / 0.25);
  p.decideCd = interval;
  const b = w.ball;
  const g = goalCenter(p.team);
  const dGoal = dist(p.x, p.y, g.x, g.y);
  // Nearest opponent.
  let nearest = Infinity;
  for (const q of w.players) {
    if (q.team === p.team) continue;
    nearest = Math.min(nearest, dist(p.x, p.y, q.x, q.y));
  }
  // Kick-off: lay it off to a teammate instead of running into the press.
  if (w.graceTimer > 0.5) {
    const mate = bestMate(w, p);
    if (mate && w.rng.chance(0.7)) {
      passTo(w, p, mate);
      return;
    }
  }
  // Shoot: the chance grows as the carrier gets in, but range shots happen
  // too — a forward who never shoots from 25 m is not a forward.
  const shootCh = dGoal < 150 ? 0.7 : dGoal < 230 ? 0.45 : dGoal < 320 ? 0.25 : 0;
  if (shootCh > 0 && w.rng.chance(shootCh)) {
    shoot(w, p);
    return;
  }
  // In the danger zone, keep the ball and shoot/dribble rather than passing back.
  const passCh = dGoal < 230 ? 0.35 : 0.45;
  if (nearest < 46 && w.rng.chance(passCh)) {
    // Prefer the forward pass; only go sideways when the forward is marked tight.
    let mate = bestForwardMate(w, p);
    if (mate) {
      let mark = Infinity;
      for (const q of w.players) {
        if (q.team !== p.team) mark = Math.min(mark, dist(mate.x, mate.y, q.x, q.y));
      }
      if (mark < 35) mate = bestMate(w, p);
    } else {
      mate = bestMate(w, p);
    }
    if (mate) {
      passTo(w, p, mate);
      return;
    }
  }
  // Unpressured and far from goal: progress by passing forward.
  if (progressPass(w, p)) return;
  // Dribble: toward goal, veering away from the nearest defender so the run
  // finds space instead of running straight into the press.
  let dx = g.x - p.x;
  let dy = g.y - p.y;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  let nearestQ = null;
  let nearestD = Infinity;
  for (const q of w.players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < nearestD) {
      nearestD = d;
      nearestQ = q;
    }
  }
  if (nearestQ && nearestD < 120) {
    const ax = (p.x - nearestQ.x) / nearestD;
    const ay = (p.y - nearestQ.y) / nearestD;
    dx = dx * 0.7 + ax * 0.3;
    dy = dy * 0.7 + ay * 0.3;
    const dl = Math.hypot(dx, dy) || 1;
    dx /= dl;
    dy /= dl;
  }
  p.tx = p.x + dx * 120;
  p.ty = p.y + dy * 120;
  void b;
}

// Progress by passing: when unpressured and far from goal, play it forward
// into space instead of dribbling into the press.
function progressPass(w, p) {
  const g = goalCenter(p.team);
  const dGoal = dist(p.x, p.y, g.x, g.y);
  if (dGoal < 230) return false;
  let nearest = Infinity;
  for (const q of w.players) {
    if (q.team !== p.team) nearest = Math.min(nearest, dist(p.x, p.y, q.x, q.y));
  }
  if (nearest < 46) return false; // pressured — the caller handles that
  if (!w.rng.chance(0.35)) return false;
  const mate = bestForwardMate(w, p) || bestMate(w, p);
  if (!mate) return false;
  passTo(w, p, mate);
  return true;
}

function movePlayer(w, p, dt) {
  const dx = p.tx - p.x;
  const dy = p.ty - p.y;
  const d = Math.hypot(dx, dy);
  const base = p.role === 'GK' ? 135 : PLAYER.speed;
  const teamMul = p.team === 1 ? w.difficulty.aiSpeed : 1;
  const sprinting = p.wantSprint && d > 4;
  // The dribbler runs at the same pace as the press: no free escape.
  const dribbleMul = 1;
  const speed = base * teamMul * sprintFactor(p, sprinting) * dribbleMul;
  updateStamina(p, dt, sprinting, d > 4);
  if (d > 2) {
    const stepLen = Math.min(d, speed * dt);
    p.vx = (dx / d) * speed;
    p.vy = (dy / d) * speed;
    p.x += (dx / d) * stepLen;
    p.y += (dy / d) * stepLen;
    p.faceX = dx / d;
    p.faceY = dy / d;
  } else {
    p.vx = 0;
    p.vy = 0;
  }
  p.x = clamp(p.x, PITCH.x + 8, PITCH.x + PITCH.w - 8);
  p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.h - 8);
  if (p.decideCd > 0) p.decideCd -= dt;
  if (p.tackleCd > 0) p.tackleCd -= dt;
}

function separatePlayers(w) {
  const ps = w.players;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = ps[i];
      const c = ps[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = 24;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        c.x += nx * push;
        c.y += ny * push;
      }
    }
  }
}

function trapBall(w) {
  const b = w.ball;
  if (ballSpeed(b) >= 260) return;
  const intended = b.intendedReceiver;
  // The intended receiver gets first claim (20 px); anyone else needs to be
  // right on the ball (12 px), so passes are not free interceptions.
  const order = [...w.players].sort((a, c) => {
    if (a === intended) return -1;
    if (c === intended) return 1;
    return 0;
  });
  for (const p of order) {
    if (p.role === 'GK') continue;
    const radius = p === intended ? 20 : 12;
    if (dist(p.x, p.y, b.x, b.y) > radius) continue;
    const prevTeam = b.lastTouch ? b.lastTouch.team : -1;
    const passer = b.lastTouch;
    b.holder = p;
    b.lastTouch = p;
    b.shotTeam = -1;
    if (intended === p) {
      // Completed pass: extend the chain; the passer is the assist candidate.
      if (w.passChain.team !== p.team) w.passChain = { team: p.team, count: 0, names: [] };
      w.passChain.count += 1;
      w.passChain.names.push(p.name);
      if (w.passChain.names.length > 3) w.passChain.names.shift();
      if (w.passChain.count > w.bestChain.count) {
        w.bestChain = { count: w.passChain.count, names: [...w.passChain.names] };
      }
      w.lastPasser = passer;
    } else if (intended) {
      // Intercepted.
      w.onTurnover(prevTeam, p.team);
      w.logEvent(`${p.name} intercepts!`);
    } else if (prevTeam !== -1 && prevTeam !== p.team) {
      w.onTurnover(prevTeam, p.team);
    }
    b.intendedReceiver = null;
    return;
  }
}

// The player before the receiver in the chain is the assist candidate.
function passChainPasser(w, receiver) {
  const names = w.passChain.names;
  if (names.length < 2) return w.lastPasser;
  const prevName = names[names.length - 2];
  return w.players.find((p) => p.name === prevName) || w.lastPasser;
}
void passChainPasser;

function nearestHomeOutfielder(w) {
  const b = w.ball;
  let best = null;
  let bestD = Infinity;
  for (const p of w.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = dist(p.x, p.y, b.x, b.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
