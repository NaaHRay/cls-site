// Shared by every layout of the Club Diary (3D stage, phone, reduced-motion stack).

/** The six beats, by name (the rail and its labels). */
export const BEAT_NAMES = ["Founding", "Evolution", "The four clubs", "Events", "Member writing", "Close"] as const;

/** Timeline of the 3D stage, in "screens" of scroll (1 = 100svh): where each beat starts, and the whole length. */
export const BEATS = [0, 2.9, 4.8, 6.3, 7.9, 9.3];
export const LENGTH = 10.8;

/** Where each beat is fully on screen and settled: the rail and the arrow keys scroll here. */
export const SETTLE = [2.2, 3.9, 5.5, 7.0, 8.6, 10.75]; // Close: after the tape line and "keep scrolling" (10.7)

/**
 * Depth of field: each focus group (`data-focus` in the book) sits soft and dim, resolves while the camera
 * dollies to it, and softens again when the camera leaves. [resolve from, resolve for, soften from, soften for],
 * in screens. A group is sharp from the end of its resolve to the start of its soften; the Tab key scrolls there.
 */
export const FOCUS: Record<string, [number, number, number, number]> = {
  title: [1.5, 0.5, 2.35, 0.25],
  body: [2.25, 0.25, 2.8, 0.15],
  years: [3.6, 0.3, 4.2, 0.3],
  tag: [4.2, 0.3, 4.8, 0.2],
  clubs: [5.25, 0.25, 5.7, 0.25],
  card: [5.25, 0.25, 5.7, 0.25],
  tabs: [5.75, 0.3, 6.3, 0.2],
  polas: [6.75, 0.25, 7.25, 0.25],
  stats: [7.3, 0.3, 7.9, 0.2],
  torn: [8.35, 0.25, 8.85, 0.25],
  more: [8.85, 0.3, 9.3, 0.2],
};

/** How many leaves are turned (lying on the left) while each beat is on screen, in the flat phone book. */
export const TURNED = [1, 4, 5, 6, 7, 0];

/** Which beat the timeline is at, at time t (in screens). */
export function beatAt(t: number) {
  let beat = 0;
  while (beat < BEATS.length - 1 && t >= BEATS[beat + 1]) beat++;
  return beat;
}
