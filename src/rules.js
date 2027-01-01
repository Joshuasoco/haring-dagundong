export const full = 8;
export const launchInterval = 0.58;
export function chargeMeter(value, last, shell) {
  return Math.min(full, value + (last === shell ? 0.65 : 1));
}
export function particleBudget(quality) {
  return [20000, 60000, 150000][quality];
}

// Require a sustained rise over room noise and a quiet interval before rearming.
export function breathGate() {
  let floor = 0.008,
    quiet = 0,
    held = 0,
    armed = false;
  return (level, dt) => {
    dt = Math.min(0.08, dt);
    const loud = level > Math.max(0.04, 3.5 * floor);
    if (!loud) {
      floor += (level - floor) * dt * 3;
      quiet += dt;
      if (quiet > 0.32) armed = true;
      held = 0;
    } else {
      quiet = 0;
      if (armed) held += dt;
    }
    if (held < 0.16) return false;
    armed = false;
    held = 0;
    return true;
  };
}
