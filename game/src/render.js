// Renderer: stands + boards + pitch + players + ball + scoreboard + dock +
// ticker + all panels. Everything is drawn in code; no images, no network.
import { W, H, PITCH, GOAL, PALETTE, TEAMS, DIFFICULTY, clamp } from './config.js';
import { drawBoards } from './crowd/boards.js';
import { crowdLift } from './crowd/stands.js';
import { dockModel } from './commentary/dock.js';
import { clockText } from './match/clock.js';
import { bestLine } from './match/awards.js';

const FONT = 'system-ui, -apple-system, sans-serif';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return { render: (w) => renderWorld(ctx, w) };
}

function renderWorld(ctx, w) {
  ctx.clearRect(0, 0, W, H);
  drawStands(ctx, w);
  drawBoards(ctx, w);
  drawPitch(ctx, w);
  drawGoals(ctx, w);
  drawPlayers(ctx, w);
  drawBall(ctx, w);
  drawConfetti(ctx, w);
  drawScoreboard(ctx, w);
  if (w.phase === 'play' || w.phase === 'kickoff' || w.phase === 'goal') {
    drawDock(ctx, w);
    drawTicker(ctx, w);
  }
  if (w.phase === 'goal') drawGoalBanner(ctx, w);
  if (w.phase === 'title') drawTitle(ctx, w);
  if (w.phase === 'halftime') drawHalftime(ctx, w);
  if (w.phase === 'over') drawFullTime(ctx, w);
  if (w.paused) drawPaused(ctx, w);
  if (w.help) drawHelp(ctx, w);
}

function drawStands(ctx, w) {
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, W, H);
  // Subtle stand rows.
  ctx.fillStyle = PALETTE.standEdge;
  for (let y = 20; y < 96; y += 16) ctx.fillRect(0, y, W, 2);
  for (const d of w.crowd) {
    const lift = crowdLift(w, d);
    ctx.fillStyle = d.color;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(d.x, d.baseY + lift, d.size, d.size);
  }
  ctx.globalAlpha = 1;
}

function drawPitch(ctx, w) {
  const p = PITCH;
  // Mow stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(p.x + (i * p.w) / stripes, p.y, p.w / stripes, p.h);
  }
  ctx.strokeStyle = PALETTE.chalk;
  ctx.lineWidth = 2;
  ctx.strokeRect(p.x, p.y, p.w, p.h);
  // Halfway line + centre circle.
  ctx.beginPath();
  ctx.moveTo(p.x + p.w / 2, p.y);
  ctx.lineTo(p.x + p.w / 2, p.y + p.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.chalk;
  ctx.beginPath();
  ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 3, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes + D arcs + goal areas, both ends.
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x : p.x + p.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(
      side === 0 ? p.x : p.x + p.w - GOAL.boxDepth,
      p.y + p.h / 2 - GOAL.boxHalf,
      GOAL.boxDepth,
      GOAL.boxHalf * 2
    );
    ctx.strokeRect(
      side === 0 ? p.x : p.x + p.w - 70,
      p.y + p.h / 2 - 110,
      70,
      220
    );
    // D arc.
    ctx.beginPath();
    ctx.arc(gx + dir * GOAL.boxDepth, p.y + p.h / 2, 78, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    // Penalty spot.
    ctx.beginPath();
    ctx.arc(gx + dir * 108, p.y + p.h / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0, a1] of [
    [p.x, p.y, 0, Math.PI / 2],
    [p.x + p.w, p.y, Math.PI / 2, Math.PI],
    [p.x + p.w, p.y + p.h, Math.PI, (3 * Math.PI) / 2],
    [p.x, p.y + p.h, (3 * Math.PI) / 2, Math.PI * 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a1);
    ctx.stroke();
  }
}

function drawGoals(ctx, w) {
  const p = PITCH;
  const cy = p.y + p.h / 2;
  const ripple = w.netRipple || 0;
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x : p.x + p.w;
    const x0 = side === 0 ? gx - GOAL.depth : gx;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1;
    // Net: crosshatch with a ripple offset while the net shakes.
    const off = (x) => Math.sin(x * 0.35 + w.time * 11) * 3 * ripple;
    ctx.beginPath();
    for (let y = cy - GOAL.mouth / 2; y <= cy + GOAL.mouth / 2; y += 10) {
      ctx.moveTo(x0 + off(y), y);
      ctx.lineTo(x0 + (side === 0 ? -GOAL.depth : GOAL.depth) + off(y), y);
    }
    for (let x = 0; x <= GOAL.depth; x += 8) {
      const nx = side === 0 ? x0 - x : x0 + x;
      ctx.moveTo(nx, cy - GOAL.mouth / 2);
      ctx.lineTo(nx, cy + GOAL.mouth / 2);
    }
    ctx.stroke();
    // Posts.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, cy - GOAL.mouth / 2);
    ctx.lineTo(gx, cy + GOAL.mouth / 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlayers(ctx, w) {
  const b = w.ball;
  // Receiver hint: arrow + name while a pass is in flight.
  if (!b.holder && b.intendedReceiver) {
    const r = b.intendedReceiver;
    ctx.save();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(r.x, r.y);
    ctx.stroke();
    ctx.setLineDash([]);
    pill(ctx, r.x, r.y - 30, `→ ${r.name.toUpperCase()}`, '#ffd166', '#1a1a1a');
    ctx.restore();
  }
  for (const p of w.players) {
    const t = TEAMS[p.team];
    const isHuman = !w.demo && p === w.humanPlayer;
    const isCarrier = b.holder === p;
    // Active ring + marker for the controlled player.
    if (isHuman) {
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30);
      ctx.lineTo(p.x - 6, p.y - 40);
      ctx.lineTo(p.x + 6, p.y - 40);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.save();
    ctx.fillStyle = t.color;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + (p.faceX || 1) * 13, p.y + (p.faceY || 0) * 13);
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    ctx.restore();
    // Carrier name tag.
    if (isCarrier) {
      pill(ctx, p.x, p.y - 30, `${p.name.toUpperCase()} · ${p.num}`, t.color, '#ffffff');
    }
  }
}

function drawBall(ctx, w) {
  const b = w.ball;
  // Trail: a pass that travels.
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    const a = (1 - t.age / 0.3) * 0.35;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 5 - (i / b.trail.length) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Shadow stays on the ground; the ball rises above it.
  const z = b.z || 0;
  ctx.save();
  ctx.globalAlpha = z > 0 ? 0.35 : 0.45;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 4, 8 - Math.min(3, z * 0.01), 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const by = b.y - z * 0.85;
  const r = 7 + z * 0.015;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, by, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(b.x, by, r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawConfetti(ctx, w) {
  for (const c of w.confetti) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, c.size, c.size);
    ctx.restore();
  }
}

function drawScoreboard(ctx, w) {
  const cx = W / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,10,0.85)';
  roundRect(ctx, cx - 210, 8, 420, 40, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  roundRect(ctx, cx - 210, 8, 420, 40, 8);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`FOX ${w.scoreHome} — ${w.scoreAway} HER`, cx, 24);
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  ctx.textAlign = 'left';
  ctx.fillText(`${clockText(w)}`, cx - 198, 24);
  ctx.textAlign = 'right';
  ctx.fillText(w.half === 1 ? '1ST HALF' : '2ND HALF', cx + 198, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.fillText(`${w.difficulty.name.toUpperCase()} · LANTERN CUP`, cx, 54);
  ctx.restore();
}

function drawDock(ctx, w) {
  const d = dockModel(w);
  const panels = [d.move, d.sprint, d.press, d.last];
  const y = 622;
  const h = 58;
  const gap = 8;
  const pw = (W - 24 - gap * 3) / 4;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const x = 12 + i * (pw + gap);
    const p = panels[i];
    ctx.fillStyle = PALETTE.dock;
    roundRect(ctx, x, y, pw, h, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.dockEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, x, y, pw, h, 8);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PALETTE.panelLabel;
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillText(p.label, x + 10, y + 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 15px ${FONT}`;
    const line = i === 1 ? `${p.name}  ${p.pct}%` : p.line;
    ctx.fillText(line, x + 10, y + 38, pw - 20);
    if (i === 1) {
      // Stamina bar under the SPRINT line.
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x + 10, y + 44, pw - 20, 6);
      ctx.fillStyle = p.pct > 30 ? '#7fb069' : '#e8402f';
      ctx.fillRect(x + 10, y + 44, (pw - 20) * (p.pct / 100), 6);
    }
  }
  ctx.restore();
}

function drawTicker(ctx, w) {
  const ev = w.events[0];
  ctx.save();
  ctx.fillStyle = 'rgba(8,14,10,0.8)';
  ctx.fillRect(0, 686, W, 34);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold 13px ${FONT}`;
  const line = ev ? `${ev.minute}' ${ev.text}` : 'Kick-off — Foxes to start';
  ctx.fillText(line, 14, 703, 700);
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('WASD move · SPACE shoot · CLICK pass · X forward pass · SHIFT sprint · P pause · H help', W - 14, 703);
  ctx.restore();
}

function drawGoalBanner(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('GOAL!', W / 2, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText(`${w.goalScorer}  ·  FOX ${w.scoreHome} — ${w.scoreAway} HER`, W / 2, 375);
  ctx.restore();
}

function drawTitle(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,7,0.72)';
  ctx.fillRect(0, 0, W, H);
  const px = W / 2 - 330;
  const py = 96;
  ctx.fillStyle = 'rgba(10,18,12,0.95)';
  roundRect(ctx, px, py, 660, 528, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, 660, 528, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText('★ THE LANTERN CUP ★', W / 2, py + 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText('LANTERN CUP', W / 2, py + 86);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  ctx.fillText('5-a-side soccer · 12 named players · 3 difficulties · 2 halves', W / 2, py + 116);
  ctx.fillText('pass chains · stamina sprints · set pieces · full match stats', W / 2, py + 138);
  // Squads.
  ctx.textAlign = 'left';
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillStyle = '#e8402f';
  ctx.fillText('EMBER FOXES', px + 40, py + 176);
  ctx.fillStyle = '#2f7fe0';
  ctx.fillText('AZURE HERONS', px + 360, py + 176);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  TEAMS[0].players.forEach((p, i) => ctx.fillText(`${p.num}  ${p.name}  ·  ${p.role}${i === 5 ? '  (SUB)' : ''}`, px + 40, py + 200 + i * 20));
  TEAMS[1].players.forEach((p, i) => ctx.fillText(`${p.num}  ${p.name}  ·  ${p.role}${i === 5 ? '  (SUB)' : ''}`, px + 360, py + 200 + i * 20));
  // Difficulty select.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.panelLabel;
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText('DIFFICULTY — PRESS 1 / 2 / 3', W / 2, py + 348);
  DIFFICULTY.forEach((d, i) => {
    const x = W / 2 + (i - 1) * 170;
    const cur = w.difficulty.name === d.name;
    ctx.fillStyle = cur ? '#ffd166' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x - 72, py + 360, 144, 34, 8);
    ctx.fill();
    ctx.fillStyle = cur ? '#1a1a1a' : '#ffffff';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`${i + 1}  ${d.name.toUpperCase()}`, x, py + 382);
  });
  const bl = bestLine(w);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(bl || 'NO BEST RESULT YET — WIN THE CUP', W / 2, py + 424);
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('ENTER — KICK OFF', W / 2, py + 462);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('WASD move · SPACE shoot · CLICK a spot to pass · X forward pass · SHIFT sprint', W / 2, py + 492);
  ctx.restore();
}

function drawHalftime(ctx, w) {
  panel(ctx, 'HALF-TIME', `FOX ${w.scoreHome} — ${w.scoreAway} HER`, [
    w.halftimeBestMove || 'No long move yet — build a TIKI-TAKA chain in the second half.',
    'Second half kicks off with the Herons.',
  ]);
}

function drawFullTime(ctx, w) {
  const s = w.stats;
  const possTotal = Math.max(1, s.possHome + s.possAway);
  const possH = Math.round((s.possHome / possTotal) * 100);
  const lines = [
    `SHOTS  ${s.shotsHome} — ${s.shotsAway}    ON TARGET  ${s.onHome} — ${s.onAway}`,
    `SAVES  ${s.savesHome} — ${s.savesAway}    POSSESSION  ${possH}% — ${100 - possH}%`,
  ];
  if (w.motm) {
    lines.push(`MAN OF THE MATCH — ${w.motm.name} (${w.motm.team}): ${w.motm.reason}`);
  }
  const bl = bestLine(w);
  if (bl) lines.push(bl);
  lines.push('ENTER — PLAY AGAIN');
  panel(ctx, 'FULL-TIME', `FOXES ${w.scoreHome} — ${w.scoreAway} HERONS`, lines);
}

function drawPaused(ctx, w) {
  panel(ctx, 'PAUSED', 'Take a breath.', ['P — resume', 'R — restart', 'M — mute', 'H — help']);
}

function drawHelp(ctx, w) {
  panel(ctx, 'HOW TO PLAY', 'You are the ringed Fox. The game auto-switches to the Fox nearest the ball.', [
    'WASD / ARROWS — move    SPACE — shoot    CLICK a pitch spot — driven pass',
    'X — pass forward to the best-aligned teammate    SHIFT — sprint (stamina)',
    '1 / 2 / 3 — difficulty    P — pause    R — restart    M — mute    ENTER — start',
    'Shape the move: pass chains (TIKI-TAKA) beat chasing the ball.',
  ]);
}

function panel(ctx, title, sub, lines) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,7,0.72)';
  ctx.fillRect(0, 0, W, H);
  const px = W / 2 - 330;
  const py = 190;
  const ph = 150 + lines.length * 30;
  ctx.fillStyle = 'rgba(10,18,12,0.95)';
  roundRect(ctx, px, py, 660, ph, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, px, py, 660, ph, 14);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(title, W / 2, py + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(sub, W / 2, py + 92);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, py + 128 + i * 30));
  ctx.restore();
}

function pill(ctx, x, y, text, bg, fg) {
  ctx.save();
  ctx.font = `bold 11px ${FONT}`;
  const wdt = ctx.measureText(text).width + 14;
  ctx.fillStyle = bg;
  roundRect(ctx, x - wdt / 2, y - 10, wdt, 20, 10);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
