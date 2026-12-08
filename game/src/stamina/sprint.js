// Stamina: sprint drains, everything else regens. The dock shows the meter.
import { PLAYER } from '../config.js';

export function updateStamina(p, dt, sprinting, moving) {
  if (sprinting && moving && p.stamina > 0) {
    p.stamina = Math.max(0, p.stamina - PLAYER.drain * dt);
  } else {
    p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.regen * dt);
  }
}

export function canSprint(p) {
  return p.stamina > 1;
}

export function sprintFactor(p, wantSprint) {
  return wantSprint && canSprint(p) ? PLAYER.sprintMul : 1;
}
