// Ad boards around the pitch. They flash GOAL! on a goal, then rotate back.
import { PITCH, W } from '../config.js';

const ADS = ['LANTERN CUP', 'EMBER FOXES', 'AZURE HERONS', 'MAKE.FUN', 'LANTERNFALL ARENA', 'FOXES 4 HERONS'];

export function boardTexts(w) {
  if (w.phase === 'goal' && w.goalTimer > 0) return ['GOAL!', 'GOAL!', 'GOAL!', 'GOAL!'];
  const n = ADS.length;
  const shift = Math.floor(w.time / 6) % n;
  return [0, 1, 2, 3].map((i) => ADS[(i + shift) % n]);
}

export function drawBoards(ctx, w) {
  const texts = boardTexts(w);
  const flash = w.phase === 'goal';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px system-ui, sans-serif';
  const boards = [
    { x: PITCH.x, y: PITCH.y - 14, w: PITCH.w / 4, label: texts[0] },
    { x: PITCH.x + PITCH.w / 4, y: PITCH.y - 14, w: PITCH.w / 4, label: texts[1] },
    { x: PITCH.x + PITCH.w / 2, y: PITCH.y - 14, w: PITCH.w / 4, label: texts[2] },
    { x: PITCH.x + (3 * PITCH.w) / 4, y: PITCH.y - 14, w: PITCH.w / 4, label: texts[3] },
  ];
  for (const b of boards) {
    ctx.fillStyle = flash ? '#e8402f' : '#12233d';
    ctx.fillRect(b.x + 2, b.y - 11, b.w - 4, 22);
    ctx.fillStyle = flash ? '#ffffff' : '#ffd166';
    ctx.fillText(b.label, b.x + b.w / 2, b.y, b.w - 12);
  }
  ctx.restore();
}
