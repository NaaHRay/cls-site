// The flight's own thread: see engine.ts.
import { createEngine, type In, type Out } from "./engine";

const post = (m: Out) => (self as unknown as Worker).postMessage(m);
let engine: ReturnType<typeof createEngine> | undefined;
self.onmessage = (e: MessageEvent<In | { type: "init"; canvas: OffscreenCanvas; back: OffscreenCanvas }>) => {
  try {
    if (e.data.type === "init") {
      engine = createEngine(e.data.canvas, e.data.back, post);
      post({ type: "ready" });
    } else engine?.handle(e.data);
  } catch (err) {
    post({ type: "failed", why: String(err) });
  }
};
