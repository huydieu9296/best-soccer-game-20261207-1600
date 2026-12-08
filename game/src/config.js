// Lantern Cup — tuning, teams, formations. Every number is this entry's own design.
export const W = 1280;
export const H = 720;
export const PITCH = { x: 52, y: 104, w: 1176, h: 512 };
export const GOAL = { mouth: 150, depth: 26, boxDepth: 150, boxHalf: 210 };
export const HALF_SECONDS = 90;
export const MIN_PER_SECOND = 0.5; // clock runs 1' every 2 real seconds
export const PX_PER_M = 11.2; // 1176 px pitch ~= 105 m
export const KICKOFF_GRACE = 2; // seconds: no tackles, defender holds off 80 px
export const KICKOFF_FREEZE = 0.8;
export const HALFTIME_SECONDS = 3.5;
export const GOAL_BANNER = 2.4;

export const BALL = {
  r: 7,
  friction: 1.2, // exponential decay per second
  shootSpeed: 820,
  passMin: 360,
  passMax: 620,
  driveSpeed: 480,
  trapSpeed: 260,
  dribbleGap: 15,
  gravity: 900,
  deflectMul: 0.6,
  deflectClear: 0.2, // seconds the ball cannot be trapped after a deflect
};

export const PLAYER = {
  r: 13,
  speed: 165,
  sprintMul: 1.35,
  staminaMax: 100,
  drain: 30, // per second while sprinting
  regen: 20, // per second otherwise
  tackleRange: 18,
  tackleChance: 0.35,
  tackleCd: 0.7,
  decideCd: 0.45,
  switchCd: 0.5,
};

export const GK = {
  catchSpeed: 430,
  parryMin: 430,
  parryMax: 740,
  rushDist: 300,
  lineX: 26, // how far off the goal line the keeper stands
};

export const BEST_KEY = 'lantern-cup.best';

export const DIFFICULTY = [
  { name: 'Amateur', aiSpeed: 0.8, react: 0.5, aimErr: 0.22 },
  { name: 'Pro', aiSpeed: 1.0, react: 0.25, aimErr: 0.12 },
  { name: 'Legend', aiSpeed: 1.12, react: 0.12, aimErr: 0.05 },
];

// 12 named players, 6 per side (5 start in a 1-1-2-1, 1 substitute named
// on the title screen). Order matters: the first 5 are the starters.
export const TEAMS = [
  {
    name: 'Ember Foxes', short: 'FOX', color: '#e8402f', dark: '#a92a1e', trim: '#ffd166',
    players: [
      { name: 'Bramble Fox', num: 1, role: 'GK' },
      { name: 'Rowan Flint', num: 4, role: 'DF' },
      { name: 'Ember Vale', num: 7, role: 'MF' },
      { name: 'Kai Tide', num: 8, role: 'MF' },
      { name: 'Ash Rook', num: 10, role: 'FW' },
      { name: 'Sable Quinn', num: 2, role: 'DF' },
    ],
  },
  {
    name: 'Azure Herons', short: 'HER', color: '#2f7fe0', dark: '#1d5aa8', trim: '#9fd8ff',
    players: [
      { name: 'Wren Gale', num: 1, role: 'GK' },
      { name: 'Reed Marsh', num: 3, role: 'DF' },
      { name: 'Teal Brook', num: 9, role: 'MF' },
      { name: 'Ibis Crane', num: 6, role: 'MF' },
      { name: 'Azure Swift', num: 11, role: 'FW' },
      { name: 'Loon Calloway', num: 5, role: 'DF' },
    ],
  },
];

// Base spots as fractions of the pitch; home attacks right, away is mirrored.
// 1-1-2-1: GK, DF, MF, MF, FW.
export const FORMATION = [
  { x: 0.07, y: 0.5 }, // GK
  { x: 0.26, y: 0.5 }, // DF
  { x: 0.42, y: 0.3 }, // MF
  { x: 0.42, y: 0.7 }, // MF
  { x: 0.6, y: 0.5 }, // FW
];

export const PALETTE = {
  grassA: '#2f9e4f',
  grassB: '#2a8f47',
  chalk: 'rgba(255,255,255,0.9)',
  stand: '#17301f',
  standEdge: '#0f2416',
  boardA: '#12233d',
  boardB: '#3d1220',
  dock: 'rgba(10,18,12,0.88)',
  dockEdge: 'rgba(255,255,255,0.16)',
  panelLabel: '#ffd166',
  text: '#f4f6f2',
  muted: '#b8c4b8',
};

export function pxToM(px) {
  return Math.max(1, Math.round(px / PX_PER_M));
}
export function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}
export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
export function goalCenter(team) {
  // team 0 (Foxes) attacks the right goal, team 1 attacks the left goal.
  const cx = team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  return { x: cx, y: PITCH.y + PITCH.h / 2 };
}
export function ownGoalCenter(team) {
  const cx = team === 0 ? PITCH.x : PITCH.x + PITCH.w;
  return { x: cx, y: PITCH.y + PITCH.h / 2 };
}
