// Runs the flight's engine in a worker, or on this thread where a worker can't draw (older Safari).
import { createEngine, type In, type Out } from "./engine";

export type Driver = { send: (m: In) => void; worker: boolean; dispose: () => void };

function canvases(into: HTMLElement) {
  into.querySelectorAll("canvas").forEach((c) => c.remove());
  const [back, canvas] = [document.createElement("canvas"), document.createElement("canvas")];
  back.dataset.bg = "";
  into.prepend(back, canvas); // the void, the wheel, then the list and HUD on top
  return { back, canvas };
}

export async function createDriver(into: HTMLElement, on: (m: Out) => void): Promise<Driver> {
  if (typeof Worker !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype) {
    const w = new Worker(new URL("./engine.worker.ts", import.meta.url), { type: "module" });
    const { back, canvas } = canvases(into);
    const up = await new Promise<boolean>((done) => {
      const timer = setTimeout(done, 4000, false);
      w.onmessage = (e: MessageEvent<Out>) => { clearTimeout(timer); done(e.data.type === "ready"); };
      w.onerror = () => { clearTimeout(timer); done(false); };
      const a = canvas.transferControlToOffscreen(), b = back.transferControlToOffscreen();
      w.postMessage({ type: "init", canvas: a, back: b }, [a, b]);
    });
    if (up) {
      w.onmessage = (e: MessageEvent<Out>) => on(e.data);
      w.onerror = () => on({ type: "failed", why: "the flight's worker stopped" });
      return {
        worker: true,
        send: (m) => w.postMessage(m, "bitmap" in m && m.bitmap ? [m.bitmap] : []),
        dispose: () => { w.terminate(); into.querySelectorAll("canvas").forEach((c) => c.remove()); },
      };
    }
    w.terminate();
  }
  const { back, canvas } = canvases(into);
  const engine = createEngine(canvas, back, on);
  return { worker: false, send: engine.handle, dispose: () => { engine.dispose(); canvas.remove(); back.remove(); } };
}
