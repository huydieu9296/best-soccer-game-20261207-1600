// Awards: Man of the Match from real stats, and the saved best result.
import { BEST_KEY } from '../config.js';

export function playerScore(p) {
  return (p.goals || 0) * 3 + (p.assists || 0) * 2 + (p.saves || 0) * 2 + (p.passes || 0) * 0.15 + (p.tackles || 0) * 0.2;
}

export function manOfTheMatch(w) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of w.players) {
    const s = playerScore(p);
    if (s > bestScore) {
      bestScore = s;
      best = p;
    }
  }
  if (!best) return null;
  const bits = [];
  if (best.goals) bits.push(`${best.goals} goal${best.goals > 1 ? 's' : ''}`);
  if (best.assists) bits.push(`${best.assists} assist${best.assists > 1 ? 's' : ''}`);
  if (best.saves) bits.push(`${best.saves} save${best.saves > 1 ? 's' : ''}`);
  if (best.passes) bits.push(`${best.passes} passes`);
  const teamShort = best.team === 0 ? 'FOX' : 'HER';
  return {
    name: best.name,
    team: teamShort,
    reason: bits.join(', ') || 'solid all-round shift',
  };
}

export function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveBest(w) {
  try {
    const cur = loadBest();
    const diff = w.scoreHome - w.scoreAway;
    if (diff < 0) return false; // a loss is never a best result
    const total = w.scoreHome + w.scoreAway;
    if (!cur || diff > cur.diff || (diff === cur.diff && total > cur.total)) {
      localStorage.setItem(
        BEST_KEY,
        JSON.stringify({ home: w.scoreHome, away: w.scoreAway, diff, total, difficulty: w.difficulty.name })
      );
      return true;
    }
  } catch {
    // storage unavailable — the match still counts.
  }
  return false;
}

export function bestLine(w) {
  const b = w.best;
  if (!b) return null;
  return `BEST: FOXES ${b.home} — ${b.away} HERONS · ${b.difficulty.toUpperCase()}`;
}
