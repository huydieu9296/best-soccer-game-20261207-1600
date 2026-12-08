// The bottom dock: four labelled panels that explain the game in one frame —
// THE MOVE, SPRINT, NEAREST PRESS, LAST WHISTLE. (Pattern A, LONGTHROW.)
import { PITCH, dist } from '../config.js';

export function dockModel(w) {
  const carrier = w.ball.holder;
  // Active player: the human, else the carrier, else whoever is nearest the
  // ball (so the SPRINT panel is never anonymous, even in a demo).
  let active = w.humanPlayer || carrier;
  if (!active) {
    let bestD = Infinity;
    for (const p of w.players) {
      const d = dist(p.x, p.y, w.ball.x, w.ball.y);
      if (d < bestD) {
        bestD = d;
        active = p;
      }
    }
  }
  // THE MOVE — pass chain + shot quality.
  let moveLine = 'BUILD FROM THE BACK';
  if (w.lastShot) {
    moveLine = `${w.lastShot.quality} — ${w.lastShot.shooter}`;
  } else if (w.passChain && w.passChain.count >= 2) {
    moveLine = `TIKI-TAKA x${w.passChain.count} — ${w.passChain.names.join(' → ')}`;
  } else if (carrier) {
    moveLine = `${carrier.name} ON THE BALL`;
  }
  // SPRINT — active player's stamina.
  const sprint = active
    ? { name: active.name.toUpperCase(), pct: Math.round(active.stamina) }
    : { name: '—', pct: 100 };
  // NEAREST PRESS — closest pressing defender + distance in metres.
  let pressLine = 'NO PRESS — TIME ON THE BALL';
  if (carrier) {
    let best = null;
    let bestD = Infinity;
    for (const p of w.players) {
      if (p.team === carrier.team) continue;
      const d = dist(p.x, p.y, carrier.x, carrier.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best && bestD < 260) {
      const m = Math.max(1, Math.round(bestD / 11.2));
      pressLine = `${best.name.toUpperCase()} CLOSING — ${m}m`;
    }
  }
  // LAST WHISTLE — newest event, newest first.
  const ev = w.events[0];
  const lastLine = ev ? `${ev.minute}' ${ev.text.toUpperCase()}` : 'KICK-OFF — FOXES TO START';
  return {
    move: { label: 'THE MOVE', line: moveLine },
    sprint: { label: 'SPRINT', ...sprint },
    press: { label: 'NEAREST PRESS', line: pressLine },
    last: { label: 'LAST WHISTLE', line: lastLine },
  };
}
