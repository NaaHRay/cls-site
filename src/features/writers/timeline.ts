// Pure scroll timeline: P (0..1) -> each book's phase. See the Writers Guild execution plan,
// "Scroll maths". Each book runs on its own clock s; the intro and outro pad the ends.
export const LEAVES = 4; // 4 leaves => 5 spreads
export const SPREADS = LEAVES + 1;
export const INTRO = 0.6;
export const OUTRO = 0.2;
export const END = 0.8; // after the outro: the loose pages gather, fly at the screen, white-out

const clamp = (v: number) => Math.min(1, Math.max(0, v));
export const smooth = (v: number) => {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
};

export type BookPhase = {
  s: number;
  approach: number; // 0 in the queue -> 1 at the hero spot
  angle: number; // cover and leaf fold, 0 closed -> 1 open (open x (1 - close))
  tilt: number; // tips back after the cover is open
  leaves: number[]; // turn amount per leaf, already folded back by close
  close: number;
  exit: number; // flies off to the left; always 0 for the last book
  back: number; // last book only: drifts back into the queue in the outro
  focus: number; // how much this book is the hero
  spread: number; // 1-based spread showing
};

export const trackLength = (n: number) => n + INTRO + OUTRO + END;

export function phase(P: number, i: number, n: number): BookPhase {
  const s = P * trackLength(n) - INTRO - i;
  const last = i === n - 1;
  const approach = smooth((s + 0.25) / 0.25);
  const open = smooth(s / 0.12);
  const close = last ? smooth((s - 1) / OUTRO) : smooth((s - 0.75) / 0.25);
  const turned = Array.from({ length: LEAVES }, (_, k) => smooth((s - 0.12 - 0.15 * k) / 0.15));
  const exit = last ? 0 : close;
  const back = last ? close : 0;
  return {
    s,
    approach,
    angle: open * (1 - close),
    tilt: smooth((s - 0.06) / 0.1) * (1 - close),
    leaves: turned.map((l, k) => l * (1 - close) ** (1 + 0.3 * (k + 1))), // a fan: the top page falls back first
    close,
    exit,
    back,
    focus: approach * (1 - exit) * (1 - back),
    spread: 1 + turned.filter((l) => l > 0.5).length,
  };
}

/** P at which book i shows spread j (0-based), fully settled. Used by the ticks and reduced motion. */
export function pAt(i: number, j: number, n: number) {
  const s = j === 0 ? 0.12 : 0.12 + 0.15 * j;
  return (s + INTRO + i) / trackLength(n);
}

/** 0 -> 1 across the outro. */
export const outro = (P: number, n: number) => smooth((P * trackLength(n) - INTRO - n) / OUTRO);

/** 0 -> 1 across the ending, linear (cloud.ts staggers the pages on it). */
export const ending = (P: number, n: number) => clamp((P * trackLength(n) - INTRO - n - OUTRO) / END);
