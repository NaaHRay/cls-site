// The void around the strip, drawn on a 2D canvas behind the WebGL one (as `reff/CLS 3D scroll world.html`
// does): orbit rings, edge rails, depth ticks, section labels and the top fade. All but the void fade with morph.
import * as THREE from "three";
import type { Section } from "@/lib/sections";
import { SHAPE, curve, ringRadii } from "./math";
import type { View } from "./stage";

const PAPER = (a: number) => `rgba(245,241,234,${a})`;
const SANS = "Montserrat, system-ui, sans-serif";
const v = new THREE.Vector3();

export function drawChrome(ctx: CanvasRenderingContext2D, view: View, dpr: number, scroll: number, morph: number, sections: readonly Section[]) {
  const { w, h, upx, tm, camera } = view, { HW, A, RAD } = SHAPE;
  const anchor = 0.75 * A * upx, SMIN = -1.4, SMAX = A + tm * RAD + 5;
  const proj = (x: number, y: number, z: number) => { v.set(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * w, (-v.y * 0.5 + 0.5) * h, v.z]; };
  // A point beside the strip at arc length s, placed as the shader places the strip (flat ↔ curved).
  const at = (x: number, s: number) => {
    const c = curve(s, tm), py = scroll + anchor - s * upx, fy = -(py - scroll) / upx + h / upx / 2;
    return proj(x, fy + (c[1] - fy) * morph, c[2] * morph);
  };

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#070606";
  ctx.fillRect(0, 0, w, h);
  if (morph <= 0.001) return;
  ctx.globalAlpha = morph;
  ctx.lineWidth = 1;

  // Orbit rings on y = -0.35 around (0, -0.35, -1.2), turning slowly with the scroll.
  const rot = (scroll / upx) * 0.06;
  ringRadii().forEach((r, i) => {
    ctx.beginPath();
    let on = false;
    for (let a = 0; a <= 6.3; a += 0.02) {
      const p = proj(Math.cos(a + rot * (i % 2 ? 1 : -1) * 0.2) * r, -0.35, -1.2 + Math.sin(a) * r);
      if (p[2] > 1 || p[2] < -1) { on = false; continue; }
      if (on) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); on = true; }
    }
    ctx.strokeStyle = PAPER(0.26 - i * 0.03);
    ctx.stroke();
    ctx.strokeStyle = PAPER(0.1);
    ctx.beginPath();
    for (let a = 0; a < 6.3; a += 0.12) {
      const x = Math.cos(a + rot) * r, z = Math.sin(a) * r, p = proj(x, -0.35, -1.2 + z), q = proj(x * 1.02, -0.35, -1.2 + z * 1.02);
      if (p[2] > 1) continue;
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
    }
    ctx.stroke();
  });

  // Edge rails, just outside the strip.
  ctx.strokeStyle = PAPER(0.18);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    let on = false;
    for (let s = 0.2; s < SMAX; s += 0.05) {
      const p = at(side * HW * 1.06, s);
      if (p[2] > 1) continue;
      if (on) ctx.lineTo(p[0], p[1]); else { ctx.moveTo(p[0], p[1]); on = true; }
    }
    ctx.stroke();
  }

  // Depth ticks every 500 page px, with the number.
  ctx.font = `500 10px ${SANS}`;
  ctx.textAlign = "center";
  const first = Math.max(0, Math.floor((scroll + anchor - SMAX * upx) / 500) * 500);
  for (let n = first; n < scroll + anchor - SMIN * upx; n += 500) {
    const s = (scroll + anchor - n) / upx;
    if (s < SMIN || s > SMAX) continue;
    const a = at(HW * 1.01, s), b = at(HW * 1.06, s), t = at(HW * 1.14, s);
    ctx.strokeStyle = PAPER(0.35);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.fillStyle = PAPER(0.4);
    ctx.fillText(String(n), t[0], t[1]);
  }

  // Each page's name at its top edge, its chapter on the other side.
  ctx.font = `500 12px ${SANS}`;
  sections.forEach((sec, i) => {
    const s = (scroll + anchor - i * h) / upx;
    if (s < SMIN || s > SMAX) return;
    const r = at(HW * 1.25, s), l = at(-HW * 1.2, s);
    ctx.textAlign = "left";
    ctx.fillStyle = PAPER(0.75);
    ctx.fillText(sec.label, r[0], r[1]);
    ctx.textAlign = "right";
    ctx.fillStyle = PAPER(0.4);
    ctx.fillText(sec.chapter ? `CH ${sec.chapter}` : "·", l[0], l[1]);
  });

  // The far end fades into the void.
  const fade = ctx.createLinearGradient(0, 0, 0, h * 0.5);
  fade.addColorStop(0, "rgba(7,6,6,.85)");
  fade.addColorStop(1, "rgba(7,6,6,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h * 0.5);
  ctx.globalAlpha = 1;
}
