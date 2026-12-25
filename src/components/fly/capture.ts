// Snapshots for the flythrough: the screen as the user sees it.
import { domToCanvas } from "modern-screenshot";
import { canvasDpr } from "@/lib/device";

const captureScale = () => canvasDpr(1.5);

// Cloning is most of a capture's cost (Home at the top: 1150 ms whole, 340 ms cut; at the foot, uncut: 1055 ms),
// so what's off screen goes in as empty boxes: an off-screen element keeps its own computed size and margins
// but not its children. Where a child's margin could collapse through it (a plain block with no padding or
// border on that side), its children are kept and judged the same way instead. Fixed elements always stay.
const offScreen = (r: DOMRect) => r.bottom <= 0 || r.top >= innerHeight;
let boxed = new WeakMap<Element, boolean>(); // reset by each capture
function emptiable(el: Element) {
  let v = boxed.get(el);
  if (v !== undefined) return v;
  const cs = getComputedStyle(el), d = cs.display;
  const px = (k: string) => parseFloat(cs.getPropertyValue(k)) || 0;
  v =
    offScreen(el.getBoundingClientRect()) &&
    cs.position !== "fixed" &&
    !d.startsWith("inline") && d !== "contents" &&
    (!/^(block|list-item)$/.test(d) || cs.overflow !== "visible" || cs.float !== "none" || /absolute|fixed/.test(cs.position) ||
      (px("padding-top") + px("border-top-width") > 0 && px("padding-bottom") + px("border-bottom-width") > 0));
  boxed.set(el, v);
  return v;
}
const onScreen = (n: Node) => {
  if (n instanceof Element && (n.hasAttribute("data-fly") || n.tagName === "IFRAME")) return false; // iframes: their canvases are painted in after
  const p = n.parentElement;
  return !p || !emptiable(p) || (n instanceof Element && getComputedStyle(n).position === "fixed");
};

/** The viewport, exactly as shown: the whole body, shifted by the scroll and cut to one screen. */
export async function captureScreen(): Promise<ImageBitmap> {
  boxed = new WeakMap();
  const html = document.documentElement;
  const canvas = await domToCanvas(document.body, {
    width: innerWidth,
    height: innerHeight,
    scale: captureScale(),
    backgroundColor: getComputedStyle(document.body).backgroundColor || getComputedStyle(html).backgroundColor,
    style: { transform: `translateY(${-scrollY}px)`, margin: "0" },
    filter: onScreen,
  });
  paintFrames(canvas);
  return createImageBitmap(canvas);
}

// A same-origin iframe (the Editorial shelf) costs seconds to clone, so it's skipped above and its
// canvases are drawn straight into its place. Its DOM text overlay is not drawn.
// ponytail: canvases only; capture the frame's own DOM if a frame's overlay ever matters on landing.
function paintFrames(out: HTMLCanvasElement) {
  const g = out.getContext("2d")!, k = out.width / innerWidth;
  for (const f of document.querySelectorAll("iframe")) {
    const fr = f.getBoundingClientRect();
    if (fr.bottom <= 0 || fr.top >= innerHeight) continue;
    let doc: Document | null = null;
    try { doc = f.contentDocument; } catch { /* cross-origin */ }
    for (const c of doc?.querySelectorAll("canvas") ?? []) {
      const r = c.getBoundingClientRect();
      if (r.width && r.height) g.drawImage(c, (fr.left + r.left) * k, (fr.top + r.top) * k, r.width * k, r.height * k);
    }
  }
}
