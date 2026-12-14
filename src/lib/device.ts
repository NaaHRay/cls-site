// Weak machines (4 cores or fewer, or 4 GB or less) get every effect at a lower cost: fewer pixels and
// softer blurs. Add ?lowpower to any URL to force it, for testing.
export const lowPower =
  /[?&]lowpower\b/.test(location.search) ||
  navigator.hardwareConcurrency <= 4 ||
  ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4;

/** Canvas pixel ratio: the screen's, capped at `max`; 1 on weak machines. */
export const canvasDpr = (max: number) => (lowPower ? 1 : Math.min(devicePixelRatio || 1, max));
