// Animation loops hold still while a flight is on screen: the page being left freezes at the click (so its
// snapshot is the screen), and the page being landed on keeps its first frame until the landing (so the last
// frame of the flight is the page). A loop that holds should finish the frame it's drawing and not ask for
// another; on resume it starts again (shifting any clock it keeps by the time it was held).

type Loop = { pause: () => void; resume: () => void };
const loops = new Set<Loop>();
let held = false;

/** Called by the flythrough: true from the click to the landing. */
export function setHeld(on: boolean) {
  if (held === on) return;
  held = on;
  loops.forEach((l) => (on ? l.pause() : l.resume()));
}

/** Register an animation loop. If a flight is already on, `pause` runs at once. Returns the unregister. */
export function holdDuringFlight(pause: () => void, resume: () => void) {
  const l = { pause, resume };
  loops.add(l);
  if (held) pause();
  return () => void loops.delete(l);
}

/** Resolves once no flight is on screen: for heavy set-up nobody can see yet, which would make the flight stutter. */
export const landed = () =>
  new Promise<void>((done) => {
    if (!held) return done();
    const off = holdDuringFlight(() => {}, () => (off(), done()));
  });

// Loads a page's first frame needs that the flythrough can't see (a texture, say): the landing snapshot waits
// for them (a little: the flight caps the wait), so a held page can draw them in before it's taken.
const loading = new Set<Promise<unknown>>();
export function firstFrameNeeds<T>(p: Promise<T>) {
  loading.add(p);
  const done = () => void loading.delete(p);
  p.then(done, done);
  return p;
}
export const firstFrameLoads = () => Promise.allSettled([...loading]);
