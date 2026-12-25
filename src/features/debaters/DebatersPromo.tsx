import { useEffect, useRef, useState } from "react";
import { canvasDpr } from "@/lib/device";
import IntroCurtain from "@/components/IntroCurtain";
import { holdDuringFlight } from "@/components/fly/hold";
import { createSound, cuePlayer } from "@/lib/sound";
import speaker from "./promo/speaker.webp";
import mouthBW from "./promo/mouthBW.webp";
import mouthRed from "./promo/mouthRed.webp";
import stickerL from "./promo/stickerL.webp";
import stickerR from "./promo/stickerR.webp";
import podium from "./promo/podium.webp";
import halo from "./promo/halo.webp";
import "./debaters.css";

// House of Debaters collage kinetic-typography promo: a 960x540 canvas animation that ends on an interlocking
// wordmark; hovering each letter pops a debate-format sticker. The drawing code is the authored script, kept
// as written; it only finds its elements inside this component and stops its loop when the page is left. A Sound button
// turns on effects cued to it: a chattering room, a gavel, a clock, applause.
export default function DebatersPromo() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const shownRef = useRef<(shown: boolean) => void>(undefined);

  useEffect(() => {
    const root = rootRef.current!;
    const cv = root.querySelector("canvas")!;

    const IM: Record<string, HTMLImageElement> = {};
    Object.entries({ speaker, mouthBW, mouthRed, stickerL, stickerR, podium, halo }).forEach(([k, src]) => { const i = new Image(); i.src = src; IM[k] = i; });
    const SLOW = 1.5, F = 'Anton, Impact, "Arial Narrow Bold", sans-serif';
    const RD = "#C4473D", YL = "#F6B000", CR = "#EFE6D2", K = "#121110", W = 960, H = 540;
    const g = cv.getContext("2d")!;
    // The authored 960x540 stage is fitted whole and centred in the screen (scale s), never cropped; the canvas
    // is the screen's size, so each scene's background and grain run out to the edges (LW x LH stage units,
    // the stage at ox, oy). Drawn at device resolution, so it stays sharp at any size.
    let LW = W, LH = H, ox = 0, oy = 0, k = 1;
    // Upright screens: the finished wordmark is drawn larger, to fill the width (Z). Its letters are hit-tested through it.
    let Z = 1;
    const TOUCH = matchMedia("(pointer: coarse)").matches;
    const zoomed = (draw: () => void) => { g.save(); g.translate(W / 2, H / 2); g.scale(Z, Z); g.translate(-W / 2, -H / 2); draw(); g.restore(); };
    const hint = (col: string, a: number) => { const side = TOUCH && Z === 1, x = side ? 90 - ox / 2 : W / 2, y = H - (Z > 1 ? -20 : side ? 70 : 62), s = Z > 1 ? 30 : 22; word(TOUCH ? "TAP THE LETTERS" : "HOVER THE LETTERS", x, y, s, col, { a }); if (TOUCH) word("SWIPE UP TO GO IN", x, y + s * 1.5, s, col, { a }); };
    const fit = () => {
      const r = cv.getBoundingClientRect(), dpr = canvasDpr(2), s = Math.min(r.width / W, r.height / H) || 1;
      LW = r.width / s; LH = r.height / s; ox = (LW - W) / 2; oy = (LH - H) / 2; k = s * dpr; Z = LH > LW ? 1.45 : 1;
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), eo = (x: number) => 1 - Math.pow(1 - cl(x), 3), eio = (x: number) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, bk = (x: number) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const pr = (t: number, a: number, d: number) => cl((t - a) / d);
    const grains = [0, 1, 2, 3].map(() => { const c = document.createElement("canvas"); c.width = 480; c.height = 270; const x = c.getContext("2d")!, d = x.createImageData(480, 270); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 24; } x.putImageData(d, 0, 0); return c; });
    function bg(c: string) { g.fillStyle = c; g.fillRect(-ox, -oy, LW, LH); }
    function word(t: string, x: number, y: number, size: number, col: string, o: any = {}) { g.save(); g.translate(x, y); g.rotate((o.rot || 0) * Math.PI / 180); const s = o.s === undefined ? 1 : o.s; g.scale(s * (o.sx || 1), s * (o.sy || 1)); g.font = size + "px " + F; g.textAlign = o.al || "center"; g.textBaseline = "middle"; g.fillStyle = col;
      const a = o.a === undefined ? 1 : o.a, bx = o.bx || 0, by = o.by || 0; if (bx || by) { for (let i = 5; i > 0; i--) { g.globalAlpha = a * 0.13; g.fillText(t, -bx * i / 5, -by * i / 5); } } g.globalAlpha = a; g.fillText(t, 0, 0); g.restore(); }
    function wid(t: string, size: number) { g.font = size + "px " + F; return g.measureText(t).width; }
    function img(key: string, x: number, y: number, w: number, o: any = {}) { const i = IM[key]; if (!i || !i.complete || !i.naturalWidth) return; const h = w * i.naturalHeight / i.naturalWidth; g.save(); g.globalAlpha = o.a === undefined ? 1 : o.a; g.translate(x, y); g.rotate((o.rot || 0) * Math.PI / 180); g.scale((o.s || 1) * (o.fx || 1), o.s || 1);
      if (o.sh !== false) { g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 18; g.shadowOffsetY = 8; } g.drawImage(i, -w / 2, -h / 2, w, h); g.restore(); return h; }
    // Letters rise straight up into their slots (no sideways scatter, nothing from above), so they never cross
    // each other or the mouth and line above them.
    function letters(t: string, cx: number, y: number, size: number, col: string, p: number) { const w = wid(t, size); let x = cx - w / 2; [...t].forEach((ch, i) => { const cw = wid(ch, size), k = eo(cl(p * 1.6 - i * 0.05)); const oy = (1 - k) * (1 + i * 31 % 3) * 50; if (ch !== " " && k > 0) word(ch, x + cw / 2, y + oy, size, col, { a: cl(k * 2), by: (1 - k) * 30 }); x += cw; }); }
    type Ink = { l: number; w: number; a: number; h: number; sp?: number };
    function ink(ch: string, FS: number): Ink { if (ch === " ") return { l: 0, w: FS * 0.16, a: FS * 0.7, h: FS * 0.7, sp: 1 }; g.font = FS + "px " + F; const m = g.measureText(ch); const l = m.actualBoundingBoxLeft || 0, rt = m.actualBoundingBoxRight || m.width, a = m.actualBoundingBoxAscent || FS * 0.75, d = m.actualBoundingBoxDescent || 0; return { l: l, w: l + rt, a: a, h: a + d }; }
    const GEN: [string, string, string][] = [["ASIAN PARLIAMENTARY", RD, "mic"], ["BRITISH PARLIAMENTARY", YL, "gavel"], ["MUN", CR, "globe"], ["TURNCOAT", RD, "swap"], ["EXTEMPORE", YL, "clock"], ["JAM", CR, "bubble"], ["POINT OF INFO", RD, "hand"], ["REBUTTAL", YL, "swap"], ["THE MOTION", CR, "scroll"], ["GOVERNMENT", RD, "mic"], ["OPPOSITION", YL, "mic"], ["PANEL", CR, "bubble"], ["MOCK PARLIAMENT", RD, "gavel"], ["CROSSFIRE", YL, "swap"], ["VERDICT", CR, "gavel"]];
    type Rect = { i: number; x: number; y: number; w: number; h: number };
    let RECTS: Rect[] = [];
    function fitMark(col: string, p: number, hov: number, ht: number) { const L1: [string, number][] = [["H", 1], ["O", 0.66], ["U", 1], ["S", 0.7], ["E", 1], [" ", 1], ["O", 0.64], ["F", 1]], L2 = ["D", "E", "B", "A", "T", "E", "R", "S"];
      const FS = 200, TW = 600, X0 = (W - TW) / 2, T0 = 78, Bt = 452, TALL = 196, GAP = 7; RECTS = []; let idx = 0;
      const row = (ch: string[]) => { const ms = ch.map((c) => ink(c, FS)), raw = ms.reduce((s, m) => s + m.w, 0), k = (TW - GAP * (ch.length - 1)) / raw; let x = X0; return ms.map((m, i) => { const o = { m: m, ch: ch[i], x: x, w: m.w * k, sx: k, bot: 0 }; x += o.w + GAP; return o; }); };
      const put = (o: any, top: number, h: number, a: number, id: number) => { if (h <= 1 || o.m.sp) return; RECTS.push({ i: id, x: o.x, y: top, w: o.w, h: h }); const on = id === hov, q = on ? eo(cl((ht || 0) / 0.18)) : 0; const sy = h / o.m.h; g.save(); g.globalAlpha = a;
        const cx = o.x + o.w / 2, cy = top + h / 2; g.translate(cx, cy); g.rotate(on ? Math.sin(ht * 18) * 0.05 * Math.max(0, 1 - ht * 1.5) - 0.04 * q : 0); g.scale(1 + 0.08 * q, 1 + 0.08 * q); g.translate(-cx, -cy);
        g.translate(o.x + o.m.l * o.sx, top + o.m.a * sy); g.scale(o.sx, sy); g.font = FS + "px " + F; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = on ? (GEN[id][1] === CR ? "#ffffff" : GEN[id][1]) : col; g.fillText(o.ch, 0, 0); g.restore(); };
      const r1 = row(L1.map((a) => a[0])); r1.forEach((o, i) => { o.bot = o.m.sp ? T0 : T0 + TALL * L1[i][1]; const k = bk(cl(p * 2 - i * 0.08)); if (!o.m.sp) put(o, T0 - (1 - k) * 120, o.bot - T0, cl(k * 3), idx++); });
      row(L2).forEach((o, i) => { let lim = T0; r1.forEach((q) => { if (!q.m.sp && q.x < o.x + o.w + 2 && q.x + q.w > o.x - 2) lim = Math.max(lim, q.bot); }); const full = Bt - lim - GAP, k = eo(cl(p * 2 - 0.6 - i * 0.07)); put(o, Bt - full * k, full * k, 1, idx++); }); }
    function icon(kind: string, x: number, y: number, s: number, col: string) { g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round";
      if (kind === "mic") { g.beginPath(); g.roundRect(-7, -19, 14, 24, 7); g.fill(); g.beginPath(); g.arc(0, 0, 12, 0.2, Math.PI - 0.2); g.stroke(); g.beginPath(); g.moveTo(0, 12); g.lineTo(0, 19); g.moveTo(-8, 19); g.lineTo(8, 19); g.stroke(); }
      else if (kind === "gavel") { g.save(); g.rotate(-0.7); g.fillRect(-14, -16, 28, 12); g.fillRect(-3, -6, 6, 26); g.restore(); g.fillRect(-18, 14, 22, 5); }
      else if (kind === "globe") { g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, 0, 7, 16, 0, 0, 7); g.moveTo(-16, 0); g.lineTo(16, 0); g.stroke(); }
      else if (kind === "swap") { g.beginPath(); g.moveTo(-16, -6); g.lineTo(14, -6); g.moveTo(8, -13); g.lineTo(15, -6); g.lineTo(8, 1); g.moveTo(16, 8); g.lineTo(-14, 8); g.moveTo(-8, 1); g.lineTo(-15, 8); g.lineTo(-8, 15); g.stroke(); }
      else if (kind === "clock") { g.beginPath(); g.arc(0, 2, 16, 0, 7); g.stroke(); g.beginPath(); g.moveTo(0, 2); g.lineTo(0, -7); g.moveTo(0, 2); g.lineTo(7, 6); g.moveTo(-5, -19); g.lineTo(5, -19); g.stroke(); }
      else if (kind === "bubble") { g.beginPath(); g.roundRect(-18, -15, 36, 24, 8); g.fill(); g.beginPath(); g.moveTo(-6, 8); g.lineTo(-12, 18); g.lineTo(4, 8); g.fill(); }
      else if (kind === "hand") { g.beginPath(); g.roundRect(-12, -4, 24, 22, 6); g.fill(); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-12 + i * 6.5, -18 + (i === 0 ? 6 : 0), 5, 18, 2.5); g.fill(); } }
      else if (kind === "scroll") { g.strokeRect(-14, -16, 28, 32); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-8, -7 + i * 8); g.lineTo(8, -7 + i * 8); g.stroke(); } }
      g.restore(); }
    function sticker(gi: number, x: number, y: number, age: number) { const G = GEN[gi], k = bk(cl(age / 0.22)); if (k <= 0) return; const fs = 40, tw = wid(G[0], fs), w = tw + 90, h = 66; const e = w / 2 + 10 + (W - W / Z) / 2; x = Math.min(W - e, Math.max(e, x)); g.save(); g.translate(x, y); g.rotate(-0.05 + Math.sin(gi * 1.7) * 0.05); g.scale(k, k);
      g.fillStyle = "rgba(0,0,0,.4)"; g.beginPath(); g.roundRect(-w / 2 + 6, -h / 2 + 8, w, h, 12); g.fill(); g.fillStyle = G[1]; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 12); g.fill();
      const ic = G[1] === RD ? CR : K; icon(G[2], -w / 2 + 38, 0, 36, ic); word(G[0], -w / 2 + 66, 3, fs, ic, { al: "left" }); g.restore(); }
    const END = 11, TOT = END * SLOW;
    let HOV = -1, HS = 0, HT = 0;
    function frame(t: number) {
      g.setTransform(k, 0, 0, k, ox * k, oy * k);
      if (t < 1.9) { bg(K);
        const a = bk(pr(t, 0, 0.35)), bob = Math.sin(t * 14) * 0.04; img("mouthBW", 150 - (1 - a) * 500, 250, 170, { rot: -12 + (1 - a) * -40, s: 1 + (t > 1.2 ? bob : 0) });
        if (t >= 0.6) { const b = bk(pr(t, 0.6, 0.35)); img("mouthRed", W - 150 + (1 - b) * 500, 240, 160, { rot: 10 + (1 - b) * 40, s: 1 + (t > 1.2 ? -bob : 0) }); }
        if (t < 0.6) word("SO,", W / 2 + 70, 250, 170, CR, { s: bk(pr(t, 0.1, 0.25)) });
        else { const k = eio(pr(t, 0.6, 0.25)); word("SO,", (W / 2 + 70) * (1 - k) + 70 * k, 250 * (1 - k) + 60 * k, 170, CR, { s: 1 - 0.7 * k, al: k > 0.5 ? "left" : "center" });
          if (t < 1.2) word("YOU THINK", W / 2, 250, 96, YL, { s: eo(pr(t, 0.7, 0.2)), bx: (1 - eo(pr(t, 0.7, 0.2))) * 80 }); else { word("YOU THINK", W / 2, 150, 64, YL); letters("YOU'RE RIGHT?", W / 2, 410, 120, CR, pr(t, 1.25, 0.55)); } } }
      else if (t < 2.3) { bg(RD); word("OBJECTION!", W / 2 + Math.sin(t * 120) * 9, H / 2, 190, CR, { rot: -5 + Math.sin(t * 80) * 3, s: 1.15 - 0.15 * eo(pr(t, 1.9, 0.1)) }); }
      else if (t < 3.3) { bg(RD); const p = bk(pr(t, 2.3, 0.3)), z = Math.pow(eio(pr(t, 2.65, 0.6)), 2); const s = p * (1 + z * 14); g.save(); g.translate(W / 2, H / 2); img("halo", 0, 0, 380, { s: s, sh: z < 0.1 }); g.restore(); if (z > 0.85) { g.fillStyle = `rgba(18,17,16,${cl((z - 0.85) / 0.15)})`; g.fillRect(-ox, -oy, LW, LH); } }
      else if (t < 4.3) { bg(K); const L: [number, string, string, number][] = [[3.3, "HEAR", CR, 250], [3.63, "ME", YL, 300], [3.96, "OUT.", RD, 280]]; const b = L.filter((l) => t >= l[0]).pop()!, k = eo(pr(t, b[0], 0.12)); word(b[1], W / 2, H / 2, b[3], b[2], { by: (1 - k) * 60, s: 1.2 - 0.2 * k }); }
      else if (t < 6) { const flip = pr(t, 5.3, 0.35), fx = Math.cos(flip * Math.PI); bg(flip > 0.5 ? K : RD);
        const u = bk(pr(t, 4.3, 0.4)), cy = H / 2 + 8 + (1 - u) * 560, w = 360, h = w * 504 / 400; img("speaker", W / 2, cy, w, { fx: Math.abs(fx) < 0.02 ? 0.02 : fx, s: 1 });
        // The yellow bar in the speaker image spans x 20-379, y 433-487 of its 400x504: the line's capitals are
        // centred on it, sized so the longer line fills ~86% of its width, and squeezed with the picture as it flips.
        const barY = cy - h / 2 + h * 460 / 504, txt = flip < 0.5 ? "FOR THE DEBATE" : "AGAINST THE DEBATE", tp = flip < 0.5 ? pr(t, 4.75, 0.4) : pr(t, 5.6, 0.3);
        if (Math.abs(fx) > 0.3) { const fs = Math.min(34, 34 * w * 0.9 * 0.86 / wid("AGAINST THE DEBATE", 34)), tw = wid(txt, fs), cap = g.measureText("H").actualBoundingBoxAscent;
          g.save(); g.translate(W / 2, barY); g.scale(Math.abs(fx), 1); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = K; g.fillText(txt.slice(0, Math.floor(txt.length * tp)), -tw / 2, cap / 2); g.restore(); }
        if (flip > 0.5) { word("OR", 150, H / 2, 120, YL, { a: eo(pr(t, 5.6, 0.2)) }); word("OR", W - 150, H / 2, 120, YL, { a: eo(pr(t, 5.6, 0.2)) }); } }
      else if (t < 7) { bg(K); const p = pr(t, 6, 0.9), R0 = 150; g.lineWidth = 16; g.strokeStyle = "rgba(239,230,210,.15)"; g.beginPath(); g.arc(W / 2, H / 2 - 10, R0, 0, 7); g.stroke(); g.strokeStyle = YL; g.lineCap = "round"; g.beginPath(); g.arc(W / 2, H / 2 - 10, R0, -1.571, -1.571 + (1 - p) * 6.283); g.stroke(); g.lineCap = "butt";
        const sec = 60 - Math.floor(p * 6); word("0:" + String(sec === 60 ? "00" : sec).padStart(2, "0").replace("0:00", "1:00"), W / 2, H / 2 - 6, 110, CR, { s: bk(pr(t, 6, 0.2)) });
        word("ONE MINUTE", W / 2, 62, 58, RD, { a: eo(pr(t, 6.05, 0.2)) }); word("ON THE CLOCK", W / 2, H - 56, 58, RD, { a: eo(pr(t, 6.25, 0.2)) }); }
      else if (t < 8) { bg(CR); const u = bk(pr(t, 7, 0.35)), l = bk(pr(t, 7.2, 0.3)), r = bk(pr(t, 7.35, 0.3)), bob = Math.sin(t * 16);
        img("podium", W / 2, H - 150 + (1 - u) * 400, 330, {}); img("stickerL", 200 - (1 - l) * 400, 210, 190, { rot: -8 + bob * 3, s: 1 + bob * 0.03 }); img("stickerR", W - 200 + (1 - r) * 400, 210, 190, { rot: 8 - bob * 3, s: 1 - bob * 0.03 });
        word("POINT OF", W / 2, 90, 70, K, { s: bk(pr(t, 7.45, 0.2)) }); word("INFORMATION?", W / 2, 170, 84, RD, { s: bk(pr(t, 7.6, 0.22)) }); }
      else if (t < 9.2) { bg(K); const x0 = 110, a = eo(pr(t, 8, 0.2)), b = eo(pr(t, 8.25, 0.2)), c = eo(pr(t, 8.45, 0.22)), d = eo(pr(t, 8.7, 0.22)); const w1 = wid("ARGUE IT.", 170);
        word("ARGUE IT.", x0 - (1 - a) * 500, 170, 170, CR, { al: "left", bx: -(1 - a) * 150, a: cl(a * 2) }); word("THEN", x0 + w1 + 20, 128 + (1 - b) * -150, 64, YL, { al: "left", a: cl(b * 2) });
        const w2 = wid("ARGUE", 190); word("ARGUE", x0 + (1 - c) * 700, 380, 190, RD, { al: "left", bx: (1 - c) * 160, a: cl(c * 2) }); word("THE OTHER", x0 + w2 + 22, 345, 58, CR, { al: "left", a: cl(d * 2), by: (1 - d) * -60 }); word("SIDE.", x0 + w2 + 22, 410, 80, YL, { al: "left", a: cl(d * 2), by: (1 - d) * 60 }); }
      else { bg(K); const hc = HOV >= 0 ? ({ [RD]: YL, [YL]: RD, [CR]: RD } as Record<string, string>)[GEN[HOV][1]] : YL; const s = bk(pr(t, 9.25, 0.5)); zoomed(() => { g.fillStyle = hc; g.beginPath(); g.arc(W / 2, H / 2 + 6, Math.max(0, 250 * s), 0, 7); g.fill(); });
        const bob = Math.sin(t * 2); const up = Z > 1; img("mouthBW", up ? W - 190 : 66, (up ? -oy * 0.5 : 66) + bob * 6, up ? 250 : 96, { rot: up ? 14 : -14, a: eo(pr(t, 10.4, 0.4)) }); img("mouthRed", up ? 190 : W - 66, (up ? H + oy * 0.5 : TOUCH ? H * 0.55 : H - 125) - bob * 6, up ? 240 : 92, { rot: up ? -12 : 12, a: eo(pr(t, 10.55, 0.4)) });
        zoomed(() => { fitMark(CR, pr(t, 9.2, 1.6), HOV, HT);
        if (t >= END) { if (HOV < 0) hint(TOUCH ? CR : K, eo(pr(t, END, 0.5)) * (0.7 + 0.2 * Math.sin(t * 3)));
          if (HOV >= 0) { const r = RECTS.find((q) => q.i === HOV); if (r) sticker(HOV, r.x + r.w / 2, Math.max(44, r.y - 40), HT); } } }); }
      g.globalCompositeOperation = "overlay"; g.drawImage(grains[Math.abs(Math.floor(t * 16)) % 4], -ox, -oy, LW, LH); g.globalCompositeOperation = "source-over";
    }
    const SND = createSound(root.querySelector<HTMLButtonElement>(".sound-btn")!, ({ ctx, out, osc, nz }) => ({
      // a short spoken "wah": a buzz through two moving vowel bands, its pitch falling like the end of a point
      voice: (m) => { const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), d = 0.16; o.type = "sawtooth"; o.frequency.setValueAtTime(150 * m, t); o.frequency.linearRampToValueAtTime(185 * m, t + 0.05); o.frequency.linearRampToValueAtTime(120 * m, t + d);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1.7, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(out);
        [[420, 820], [1100, 1500]].forEach(([a, b]) => { const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 6; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + 0.07); f.frequency.linearRampToValueAtTime(a, t + d); o.connect(f); f.connect(g); });
        o.start(t); o.stop(t + d + 0.05); },
      gavel: () => { osc("triangle", 320, 110, 0.12, 0.95, 0.001); osc("sine", 140, 60, 0.22, 0.7, 0.001); nz("bandpass", 1300, 500, 1.4, 0.06, 0.8, 0.001); nz("lowpass", 700, 200, 0.6, 0.4, 0.12, 0.01, 0.03); },
      sting: () => [196, 233, 294, 392].forEach((f) => { osc("sawtooth", f, f * 0.98, 0.5, 0.13, 0.01); osc("square", f / 2, 0, 0.4, 0.05, 0.01); }),
      clock: (m) => { osc("square", 1500 * m, 0, 0.018, 0.16, 0.001); nz("bandpass", 3000 * m, 0, 5, 0.04, 0.6, 0.001); },
      bell: () => [1, 2.76, 5.4].forEach((r, i) => osc("sine", 830 * r, 0, 1.4 / (i + 1), 0.3 / (i + 1), 0.001)),
      claps: () => { for (let i = 0; i < 70; i++) { const w = Math.random() ** 1.4 * 2.4; nz("bandpass", 900 + Math.random() * 1500, 0, 1.6, 0.05, 0.75 * (1 - w / 2.8), 0.001, w); } },
    }), (on) => { if (on && cur < 0.2) { cur = 0; t0 = performance.now(); cues.rewind(); } });
    const CUES: [number, string, number?][] = [[0.02, "whoosh"], [0.1, "pop"], [0.6, "whoosh"], [0.72, "pop"], [1.9, "gavel"], [1.92, "sting"], [2.3, "ding", 1.2], [2.65, "big"], [3.3, "thump"], [3.63, "thump"], [3.96, "hit"], [4.3, "whoosh"], [4.42, "thump"], [5.3, "big"], [5.45, "gavel"], [6, "whoosh"], [6.92, "bell"],
      [7, "whoosh"], [7.2, "pop"], [7.2, "voice", 0.8], [7.35, "pop"], [7.35, "voice", 1.3], [7.45, "click"], [7.6, "ding"], [8, "hit"], [8.25, "pop"], [8.45, "whoosh"], [8.5, "hit"], [8.7, "pop"], [8.82, "thump"], [9.2, "big"], [10.4, "voice", 0.8], [10.55, "voice", 1.3], [10.78, "gavel"], [10.92, "gavel"], [10.98, "claps"]];
    for (let i = 0; i < 6; i++) CUES.push([0.15 + i * 0.075, "voice", 0.75 + (i * 37 % 5) * 0.06], [1.2 + i * 0.11, "voice", i % 2 ? 1.35 : 0.8], [6.03 + i * 0.15, "clock", i % 2 ? 0.75 : 1]); // two mouths arguing; the minute ticking
    for (let i = 0; i < 13; i++) CUES.push([1.27 + i * 0.024, "tick"]);
    for (let i = 0; i < 14; i++) CUES.push([4.75 + i * 0.4 / 14, "tick"], [5.6 + i * 0.3 / 14, "tick"]);
    for (let i = 0; i < 7; i++) CUES.push([9.24 + i * 0.064, "tick"]);
    for (let i = 0; i < 8; i++) CUES.push([9.72 + i * 0.056, "thump"]);
    for (let b = 4.5; b < 10.5; b += 0.5) if (b < 5.75 || b >= 7) CUES.push([b, "kick"], [b + 0.25, "hat"]);
    const cues = cuePlayer(SND, CUES);
    let cur = 0, t0 = performance.now(), raf = 0, alive = true, finished = false, held = false, heldAt = 0;
    let drawn = 0;
    function loop(n: number) { if (n - drawn < (finished && HOV < 0 ? 30 : 14)) { raf = requestAnimationFrame(loop); return; } drawn = n; try { cur = Math.max(0, (n - t0) / 1000); if (cur >= TOT && !finished) { finished = true; setDone(true); } const r = Math.min(TOT, cur); HT = (n - HS) / 1000; const tb = cur >= TOT ? END + (cur - TOT) / SLOW : r / SLOW; cues.at(tb); frame(tb); } catch (e) { console.error(e); } if (alive && !held) raf = requestAnimationFrame(loop); }
    // Pointer to stage units: through the screen-sized canvas, then back by the centred stage's offset.
    function pick(ev: MouseEvent | TouchEvent) { if (cur < TOT) return; const r = cv.getBoundingClientRect(), p = "touches" in ev ? ev.touches[0] : ev, x = ((p.clientX - r.left) / r.width * LW - ox - W / 2) / Z + W / 2, y = ((p.clientY - r.top) / r.height * LH - oy - H / 2) / Z + H / 2; const h = RECTS.find((q) => x >= q.x - 3 && x <= q.x + q.w + 3 && y >= q.y && y <= q.y + q.h); const ni = h ? h.i : -1; if (ni !== HOV) { HOV = ni; HS = performance.now(); if (ni >= 0) { SND.play("pop"); SND.play("voice", 0.7 + (ni * 5 % 8) * 0.12); } } cv.style.cursor = ni >= 0 ? "pointer" : "default"; }
    const onLeave = () => { HOV = -1; };
    // While the curtain is away the loop rests; it comes back on the finished wordmark, letters live.
    shownRef.current = (shown) => {
      SND.rest(!shown);
      if (!shown) { alive = false; cancelAnimationFrame(raf); return; }
      HOV = -1;
      if (!alive) { alive = true; raf = requestAnimationFrame(loop); }
    };
    cv.addEventListener("mousemove", pick); cv.addEventListener("touchstart", pick, { passive: true }); cv.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(loop);
    // A page-change flight is on screen: finish the frame being drawn and stop, then carry on from it (fly/hold.ts).
    const unhold = holdDuringFlight(
      () => { held = true; heldAt = performance.now(); },
      () => { held = false; t0 += performance.now() - heldAt; cancelAnimationFrame(raf); if (alive) raf = requestAnimationFrame(loop); },
    );
    // dev only: pin the promo to one moment (animation seconds) for screenshots
    if (import.meta.env.DEV) (window as unknown as { __db?: (t: number) => void }).__db = (t) => { alive = false; cancelAnimationFrame(raf); frame(t); };
    if (document.fonts && document.fonts.load) document.fonts.load("100px Anton").catch(() => {});

    return () => {
      unhold(); alive = false; cancelAnimationFrame(raf); shownRef.current = undefined;
      ro.disconnect(); SND.close();
      cv.removeEventListener("mousemove", pick); cv.removeEventListener("touchstart", pick); cv.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <IntroCurtain done={done} onShownChange={(shown) => shownRef.current?.(shown)} className="db-promo">
      <div ref={rootRef} className="relative h-full">
        <h2 className="sr-only">Animated collage-style kinetic typography promo for the House of Debaters that ends on an interlocking wordmark; hovering each letter pops a debate format sticker.</h2>
        <canvas width={960} height={540} />
        <button type="button" className="sound-btn absolute right-4 bottom-4" aria-pressed="false">Sound: off</button>
      </div>
    </IntroCurtain>
  );
}
