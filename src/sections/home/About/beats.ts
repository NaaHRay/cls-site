// The Club Diary's score, shared by its layouts: which chapter starts when, when each page is in focus, and how far the
// thread has got. Every chapter turns its pages in its own way, because the way a page turns is part of the story:
//
//   1 First page       the cover opens, slowly, on 2006: the thread starts here
//   2 Years turning    a riffle: three leaves over each other, faster and faster, falling open at 2018 | 2020
//   3 The courtyard    one slow, heavy turn seen from table height, onto a photo across both pages; then the rooms
//   4 New hands        an ordinary turn
//   5 Unapologetic     the page lifts and loses its nerve, lifts again, then goes: the thread snags, and pulls free
//   6 Twenty years     LitRapture '26, everyone in it, and the next ones
//   7 Four clubs       a still camera, and a page of words for each club, by its bookmark
//   8 Your page        no turn: a loose end
//   9 Close            twenty years turn back in handfuls, the cover shuts, and the thread ties it

export const BEAT_NAMES = ["First page", "Years turning", "The courtyard", "New hands", "Unapologetic", "Twenty years", "Four clubs", "Your page", "Close"] as const;

/** Where each chapter starts on the timeline, and the timeline's whole length. The section's height sets how much scroll that is. */
export const BEATS = [0, 3.9, 7.5, 13.1, 15.9, 19.7, 23.8, 28.05, 29.95];
export const LENGTH = 31.95;

/** Where each chapter is on screen and settled: the rail and the arrow keys scroll here. */
export const SETTLE = [2.75, 6, 9.7, 14.55, 18.45, 21.05, 24.6, 29.65, 31.9];

/** When each club's page can be read. */
export const CLUBS_AT = [24.6, 25.65, 26.45, 27.6];

/**
 * The thread: when each page's length of it is drawn, [from, to]. It never runs ahead or jumps: the scroll pays it out at
 * an even pace for as long as a page is open, and it goes on from one page to the next. The ids are in DiaryBook.
 */
export const THREAD: Record<string, [number, number]> = {
  first: [1.7, 2.95], who: [2.95, 4],
  year0: [4.2, 4.35], year1: [4.35, 4.48], year2: [4.48, 4.6], year3: [4.6, 4.7],
  magazine: [4.7, 6.2], four: [6.2, 7.65],
  court: [8.45, 9.2], court2: [9.2, 10.2], rooms: [10.6, 11.95], rooms2: [11.95, 13.2],
  hands: [13.6, 14.7], hands2: [14.7, 16],
  struck: [17.25, 18.6], quote: [18.6, 19.8],
  hall: [20.15, 21.2], hall2: [21.2, 22.25], after: [22.6, 23.8],
  club0: [23.8, 24.95], club1: [25.3, 25.95], club2: [25.95, 26.75], club3: [27.1, 28.1],
  yours: [28.1, 29.8],
  tie: [30.9, 31.3], bow: [31.3, 31.85],
};

/**
 * Depth of field: a page of writing (`data-focus` in the book) sits soft and dim until the camera reaches it, and
 * softens again when the camera leaves. [resolve from, resolve for, soften from, soften for]. The Tab key scrolls to
 * the moment a page is sharp.
 */
export const FOCUS: Record<string, [number, number, number, number]> = {
  first: [1.5, 0.5, 2.8, 0.25],
  who: [2.85, 0.4, 3.75, 0.2],
  magazine: [4.95, 0.4, 6.05, 0.25],
  four: [6.15, 0.4, 7.35, 0.2],
  rooms: [10.65, 0.4, 11.9, 0.25],
  rooms2: [12, 0.4, 13, 0.2],
  hands: [13.65, 0.4, 14.65, 0.25],
  hands2: [14.75, 0.4, 15.8, 0.2],
  struck: [17.4, 0.4, 18.55, 0.25],
  quote: [18.65, 0.4, 19.6, 0.2],
  hall: [20.3, 0.4, 21.15, 0.25],
  hall2: [21.25, 0.4, 22.1, 0.2],
  after: [22.7, 0.4, 23.75, 0.25],
  yours: [28.05, 0.4, 29.85, 0.2],
};

/** Which chapter the timeline is at, at time t. */
export function beatAt(t: number, starts = BEATS) {
  let beat = 0;
  while (beat < starts.length - 1 && t >= starts[beat + 1]) beat++;
  return beat;
}
