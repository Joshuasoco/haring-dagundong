export const full = 8;
export const launchInterval = 0.58;
export function chargeMeter(value, last, shell) {
  return Math.min(full, value + (last === shell ? 0.65 : 1));
}
export function particleBudget(quality) {
  return [20000, 60000, 150000][quality];
}
