// The site's sound effects: everything is synthesised with Web Audio, so there are no files to load. Used by the
// Quizzers' Circuit and House of Debaters promos and the poster tunnel. Off until the visitor presses the page's
// Sound button (browsers block audio before a press anyway); their choice then holds for the visit.
let wanted = false;

export type Kit = {
  ctx: AudioContext;
  out: AudioNode;
  noise: AudioBuffer;
  /** A note: from f0 gliding to f1 (0: steady) over dur seconds. */
  osc: (type: OscillatorType, f0: number, f1: number, dur: number, peak: number, a?: number, wait?: number) => void;
  /** Filtered noise, the filter sweeping from f0 to f1 (0: steady). */
  nz: (type: BiquadFilterType, f0: number, f1: number, q: number, dur: number, peak: number, a?: number, wait?: number) => void;
};
type Fx = Record<string, (m: number) => void>;

const common = ({ osc, nz }: Kit): Fx => ({
  kick: () => osc("sine", 150, 42, 0.28, 0.75),
  hat: () => nz("highpass", 7000, 0, 0.7, 0.05, 0.12),
  tick: () => { nz("bandpass", 2600, 0, 2.5, 0.035, 0.55); osc("square", 1900, 0, 0.012, 0.08); },
  pop: () => osc("sine", 520, 980, 0.09, 0.38),
  whoosh: () => nz("bandpass", 380, 3200, 1.2, 0.32, 0.32, 0.12),
  big: () => nz("bandpass", 250, 4200, 0.9, 0.55, 0.42, 0.2),
  thump: () => { osc("sine", 120, 38, 0.35, 0.95); nz("lowpass", 900, 200, 0.7, 0.12, 0.35); },
  hit: () => { osc("sine", 180, 45, 0.3, 0.9); nz("bandpass", 1600, 600, 0.8, 0.18, 0.4); },
  click: () => osc("square", 1100, 700, 0.03, 0.2),
  ding: (m) => { osc("sine", 1320 * m, 0, 1.3, 0.32, 0.002); osc("sine", 2640 * m, 0, 0.6, 0.1, 0.002); osc("triangle", 660 * m, 0, 0.9, 0.08, 0.002); },
});

/** Wires a Sound button. `extra` adds the page's own effects; it runs once, when sound is first turned on. */
export function createSound(button: HTMLButtonElement, extra: (k: Kit) => Fx = () => ({}), onToggle?: (on: boolean) => void) {
  let ctx: AudioContext | undefined, master: GainNode, fx: Fx = {}, on = false, resting = false;

  const init = () => {
    const c = (ctx = new AudioContext());
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 6;
    comp.attack.value = 0.001; // catches the gavels and thumps before they clip
    master = c.createGain();
    master.gain.value = 0.7;
    const level = c.createGain();
    level.gain.value = 0.85;
    master.connect(comp).connect(level).connect(c.destination);
    const noise = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate), d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // attack, then an exponential fade, into the master; everything stops itself
    const shape = (src: AudioScheduledSourceNode, last: AudioNode, dur: number, peak: number, a: number, wait: number) => {
      const t = c.currentTime + wait, g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
      last.connect(g).connect(master);
      src.start(t);
      src.stop(t + a + dur + 0.1);
    };
    const sweep = (p: AudioParam, f0: number, f1: number, dur: number, wait: number) => {
      p.setValueAtTime(f0, c.currentTime + wait);
      if (f1) p.exponentialRampToValueAtTime(f1, c.currentTime + wait + dur);
    };
    const kit: Kit = {
      ctx: c, out: master, noise,
      osc(type, f0, f1, dur, peak, a = 0.004, wait = 0) {
        const o = c.createOscillator();
        o.type = type;
        sweep(o.frequency, f0, f1, dur, wait);
        shape(o, o, dur, peak, a, wait);
      },
      nz(type, f0, f1, q, dur, peak, a = 0.003, wait = 0) {
        const s = c.createBufferSource(), fl = c.createBiquadFilter();
        s.buffer = noise;
        s.loop = true;
        fl.type = type;
        fl.Q.value = q;
        sweep(fl.frequency, f0, f1, dur, wait);
        s.connect(fl);
        shape(s, fl, dur, peak, a, wait);
      },
    };
    fx = { ...common(kit), ...extra(kit) };
  };
  // Silent while off, while the page asks for quiet (rest), and while the tab is hidden.
  const sync = () => { if (ctx && ctx.state !== "closed") void (on && !resting && !document.hidden ? ctx.resume() : ctx.suspend()).catch(() => {}); };
  const set = (next: boolean) => {
    on = next;
    if (on && !ctx) try { init(); } catch { on = false; } // no Web Audio here
    button.textContent = "Sound: " + (on ? "on" : "off");
    button.setAttribute("aria-pressed", String(on));
    sync();
  };
  const onClick = (e: MouseEvent) => { e.stopPropagation(); wanted = !on; set(wanted); onToggle?.(on); }; // the tunnel behind the button opens a poster on click
  button.addEventListener("click", onClick);
  document.addEventListener("visibilitychange", sync);
  if (wanted) set(true);

  return {
    get on() { return on; },
    /** Plays an effect now; `m` is its pitch. Dropped, not queued, while the audio is not running. */
    play(name: string, m = 1) { if (on && ctx?.state === "running") fx[name]?.(m); },
    rest(quiet: boolean) { resting = quiet; sync(); },
    close() {
      button.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", sync);
      if (!ctx) return;
      const c = ctx;
      master.gain.setTargetAtTime(0, c.currentTime, 0.12); // fades out as the page leaves
      setTimeout(() => void c.close(), 700);
    },
  };
}

/** Plays [time, effect] cues as an animation's clock passes them. A jump of the clock skips what it jumped over. */
export function cuePlayer(sound: ReturnType<typeof createSound>, cues: [number, string, number?][]) {
  let last = -1;
  return {
    at(t: number) {
      if (sound.on && t >= last - 0.05 && t - last <= 0.6) for (const [c, name, m] of cues) if (c > last && c <= t) sound.play(name, m);
      last = t;
    },
    rewind() { last = -1; },
  };
}
