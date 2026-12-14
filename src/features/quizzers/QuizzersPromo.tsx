import { useEffect, useRef, useState } from "react";
import { canvasDpr } from "@/lib/device";
import IntroCurtain from "@/components/IntroCurtain";

// Quizzers' Circuit kinetic-typography promo: a 960x540 canvas animation that ends on the wordmark; hovering
// each letter pops a quiz-genre sticker. The drawing code is the authored script, kept as written; it only
// finds its elements inside this component and stops its loop when the page is left. A Sound button turns
// on its cued effects.
export default function QuizzersPromo() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  const shownRef = useRef<(shown: boolean) => void>(undefined);

  useEffect(() => {
    const root = rootRef.current!;
    const cv = root.querySelector("canvas")!;

    const SLOW = 1.5, F = 'Anton, Impact, "Arial Narrow Bold", sans-serif';
    const R = "#D9432F", M = "#E3A83A", T = "#4F9E8E", C = "#E8D7A8", K = "#121110", W = 960, H = 540;
    const g = cv.getContext("2d")!;
    // The authored 960x540 stage is fitted whole and centred in the screen (scale s), never cropped; the canvas
    // is the screen's size, so each scene's background and grain run out to the edges (LW x LH stage units,
    // the stage at ox, oy). Drawn at device resolution, so it stays sharp at any size.
    let LW = W, LH = H, ox = 0, oy = 0, k = 1;
    const fit = () => {
      const r = cv.getBoundingClientRect(), dpr = canvasDpr(2), s = Math.min(r.width / W, r.height / H) || 1;
      LW = r.width / s; LH = r.height / s; ox = (LW - W) / 2; oy = (LH - H) / 2; k = s * dpr;
      cv.width = Math.max(1, Math.round(r.width * dpr)); cv.height = Math.max(1, Math.round(r.height * dpr));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(cv);
    const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), eo = (x: number) => 1 - Math.pow(1 - cl(x), 3), eio = (x: number) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, bk = (x: number) => { x = cl(x); const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
    const pr = (t: number, a: number, d: number) => cl((t - a) / d);
    const grains = [0, 1, 2, 3].map(() => { const c = document.createElement("canvas"); c.width = 480; c.height = 270; const x = c.getContext("2d")!, d = x.createImageData(480, 270); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 22; } x.putImageData(d, 0, 0); return c; });
    function bg(c: string) { g.fillStyle = c; g.fillRect(-ox, -oy, LW, LH); }
    function word(t: string, x: number, y: number, size: number, col: string, o: any = {}) { g.save(); g.translate(x, y); g.rotate((o.rot || 0) * Math.PI / 180); const s = o.s === undefined ? 1 : o.s; g.scale(s * (o.sx || 1), s * (o.sy || 1)); g.font = size + "px " + F; g.textAlign = o.al || "center"; g.textBaseline = "middle"; g.fillStyle = col;
      const a = o.a === undefined ? 1 : o.a, bx = o.bx || 0, by = o.by || 0; if (bx || by) { for (let i = 5; i > 0; i--) { g.globalAlpha = a * 0.13; g.fillText(t, -bx * i / 5, -by * i / 5); } } g.globalAlpha = a; g.fillText(t, 0, 0); g.restore(); }
    function wid(t: string, size: number) { g.font = size + "px " + F; return g.measureText(t).width; }
    function blob(col: string, cx: number, cy: number, r: number, seed: number) { if (r <= 0) return; g.fillStyle = col; g.beginPath(); const n = 9, pts: number[][] = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, rr = r * (1 + 0.18 * Math.sin(seed + i * 2.1)); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      g.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } g.fill(); }
    function letters(t: string, cx: number, y: number, size: number, col: string, p: number) { const w = wid(t, size); let x = cx - w / 2; [...t].forEach((ch, i) => { const cw = wid(ch, size), k = eo(cl(p * 1.6 - i * 0.06)); const oy = (1 - k) * ((i * 31 % 5) - 2) * 60; if (ch !== " " && k > 0) word(ch, x + cw / 2, y + oy, size, col, { a: cl(k * 2), by: (1 - k) * 30 }); x += cw; }); }
    function typeOn(t: string, cx: number, y: number, size: number, col: string, p: number) { const n = Math.floor(t.length * cl(p)); word(t.slice(0, n), cx - wid(t, size) / 2, y, size, col, { al: "left" }); }
    function ink(ch: string, FS: number) { g.font = FS + "px " + F; const m = g.measureText(ch); const l = m.actualBoundingBoxLeft || 0, rt = m.actualBoundingBoxRight || m.width, a = m.actualBoundingBoxAscent || FS * 0.75, d = m.actualBoundingBoxDescent || 0; return { l: l, w: l + rt, a: a, h: a + d }; }
    type Rect = { i: number; x: number; y: number; w: number; h: number };
    let RECTS: Rect[] = [];
    function fitMark(col: string, scl: number, yo: number, p: number, hov: number, ht: number) { const L1: [string, number][] = [["Q", 1], ["U", 0.62], ["I", 1], ["Z", 0.7], ["Z", 1], ["E", 0.62], ["R", 1], ["S", 0.7], ["'", 0.28]], L2 = ["C", "I", "R", "C", "U", "I", "T"];
      const FS = 200, TW = 640 * scl, X0 = (W - TW) / 2, T0 = 70 + yo, Bt = 440 + yo, TALL = 200 * scl, GAP = 7; RECTS = [];
      const row = (ch: string[]) => { const ms = ch.map((c) => ink(c, FS)), raw = ms.reduce((s, m) => s + m.w, 0), k = (TW - GAP * (ch.length - 1)) / raw; let x = X0; return ms.map((m, i) => { const o = { m: m, ch: ch[i], x: x, w: m.w * k, sx: k, bot: 0 }; x += o.w + GAP; return o; }); };
      const put = (o: any, top: number, h: number, a: number, idx: number) => { if (h <= 1) return; RECTS.push({ i: idx, x: o.x, y: top, w: o.w, h: h }); const on = idx === hov, q = on ? eo(cl((ht || 0) / 0.18)) : 0; const sy = h / o.m.h; g.save(); g.globalAlpha = a;
        const cx = o.x + o.w / 2, cy = top + h / 2; g.translate(cx, cy); g.rotate(on ? Math.sin(ht * 18) * 0.05 * Math.max(0, 1 - ht * 1.5) + (-0.04 * q) : 0); g.scale(1 + 0.08 * q, 1 + 0.08 * q); g.translate(-cx, -cy);
        g.translate(o.x + o.m.l * o.sx, top + o.m.a * sy); g.scale(o.sx, sy); g.font = FS + "px " + F; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = on ? GEN[idx % GEN.length][1] : col; g.fillText(o.ch, 0, 0); g.restore(); };
      const r1 = row(L1.map((a) => a[0])); r1.forEach((o, i) => { o.bot = T0 + TALL * L1[i][1]; const k = bk(cl(p * 2 - i * 0.08)); put(o, T0 - (1 - k) * 120, o.bot - T0, cl(k * 3), i); });
      row(L2).forEach((o, i) => { let lim = T0; r1.forEach((q) => { if (q.x < o.x + o.w + 2 && q.x + q.w > o.x - 2) lim = Math.max(lim, q.bot); }); const full = Bt - lim - GAP, k = eo(cl(p * 2 - 0.6 - i * 0.07)); put(o, Bt - full * k, full * k, 1, 9 + i); }); }
    const GEN: [string, string, string][] = [["MUSIC", "#D9432F", "note"], ["POP CULTURE", "#4F9E8E", "star"], ["GAMES", "#E3A83A", "pad"], ["ANIME", "#D9432F", "eye"], ["MOVIES", "#4F9E8E", "film"], ["SPORTS", "#E3A83A", "ball"], ["SCIENCE", "#D9432F", "flask"], ["HISTORY", "#4F9E8E", "scroll"], ["?", "#E3A83A", "q"], ["CRICKET", "#D9432F", "ball"], ["MYTHOLOGY", "#4F9E8E", "star"], ["BOOKS", "#E3A83A", "book"], ["TECH", "#D9432F", "chip"], ["GEOGRAPHY", "#4F9E8E", "globe"], ["F1", "#E3A83A", "flag"], ["ART", "#D9432F", "brush"]];
    function icon(kind: string, x: number, y: number, s: number, col: string) { g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round";
      if (kind === "note") { g.beginPath(); g.ellipse(-8, 12, 9, 7, -0.4, 0, 7); g.fill(); g.fillRect(-1, -18, 5, 30); g.beginPath(); g.moveTo(2, -18); g.quadraticCurveTo(16, -12, 14, 0); g.stroke(); }
      else if (kind === "star") { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 : 18, a = i / 10 * 6.283 - 1.571; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); }
      else if (kind === "pad") { g.beginPath(); g.roundRect(-20, -10, 40, 22, 11); g.fill(); g.fillStyle = "#121110"; g.fillRect(-14, -1, 10, 3); g.fillRect(-10.5, -4.5, 3, 10); g.beginPath(); g.arc(8, -1, 2.5, 0, 7); g.arc(13, 3, 2.5, 0, 7); g.fill(); }
      else if (kind === "eye") { g.beginPath(); g.ellipse(0, 0, 19, 12, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(2, -3, 2.5, 0, 7); g.fill(); }
      else if (kind === "film") { g.fillRect(-18, -14, 36, 28); g.fillStyle = "#121110"; for (let i = 0; i < 4; i++) { g.fillRect(-15 + i * 9, -11, 5, 4); g.fillRect(-15 + i * 9, 7, 5, 4); } }
      else if (kind === "ball") { g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(0, -8, 16, 0); g.moveTo(-16, 0); g.quadraticCurveTo(0, 8, 16, 0); g.stroke(); }
      else if (kind === "flask") { g.beginPath(); g.moveTo(-5, -18); g.lineTo(-5, -4); g.lineTo(-16, 16); g.lineTo(16, 16); g.lineTo(5, -4); g.lineTo(5, -18); g.closePath(); g.stroke(); g.beginPath(); g.moveTo(-11, 7); g.lineTo(11, 7); g.lineTo(16, 16); g.lineTo(-16, 16); g.fill(); }
      else if (kind === "scroll") { g.strokeRect(-14, -16, 28, 32); for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-8, -7 + i * 8); g.lineTo(8, -7 + i * 8); g.stroke(); } }
      else if (kind === "book") { g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(-10, -16, -19, -12); g.lineTo(-19, 14); g.quadraticCurveTo(-10, 10, 0, 14); g.quadraticCurveTo(10, 10, 19, 14); g.lineTo(19, -12); g.quadraticCurveTo(10, -16, 0, -12); g.lineTo(0, 14); g.stroke(); }
      else if (kind === "chip") { g.strokeRect(-12, -12, 24, 24); for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 7, -12); g.lineTo(i * 7, -18); g.moveTo(i * 7, 12); g.lineTo(i * 7, 18); g.moveTo(-12, i * 7); g.lineTo(-18, i * 7); g.moveTo(12, i * 7); g.lineTo(18, i * 7); g.stroke(); } }
      else if (kind === "globe") { g.beginPath(); g.arc(0, 0, 16, 0, 7); g.stroke(); g.beginPath(); g.ellipse(0, 0, 7, 16, 0, 0, 7); g.moveTo(-16, 0); g.lineTo(16, 0); g.stroke(); }
      else if (kind === "flag") { g.beginPath(); g.moveTo(-14, 18); g.lineTo(-14, -16); g.stroke(); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { if ((r + c) % 2 == 0) g.fillRect(-12 + c * 7, -16 + r * 7, 7, 7); } g.strokeRect(-12, -16, 28, 21); }
      else if (kind === "brush") { g.beginPath(); g.moveTo(14, -16); g.lineTo(-4, 6); g.stroke(); g.beginPath(); g.ellipse(-9, 11, 7, 5, -0.7, 0, 7); g.fill(); }
      else { g.font = "40px " + F; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", 0, 2); }
      g.restore(); }
    function sticker(gi: number, x: number, y: number, age: number) { const G = GEN[gi], k = bk(cl(age / 0.22)); if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(-0.06 + Math.sin(gi * 1.7) * 0.05); g.scale(k, k);
      const lbl = G[0], fs = 46, tw = wid(lbl, fs), w = tw + 96, h = 74; g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.roundRect(-w / 2 + 6, -h / 2 + 8, w, h, 14); g.fill();
      g.fillStyle = G[1]; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 14); g.fill(); const ic = G[1] === "#E3A83A" ? "#121110" : "#E8D7A8"; icon(G[2], -w / 2 + 40, 0, 40, ic);
      word(lbl, -w / 2 + 72, 3, fs, ic, { al: "left" }); g.restore(); }
    const END = 13.4, TOT = END * SLOW;
    let HOV = -1, HS = 0, HT = 0;
    function frame(t: number) {
      g.setTransform(k, 0, 0, k, ox * k, oy * k);
      if (t < 0.5) { bg(K); const k = bk(pr(t, 0, 0.25)); word("I", W / 2, H / 2, 200, R, { s: 0.6 + 0.4 * k }); }
      else if (t < 1) { bg(K); const k = eo(pr(t, 0.5, 0.3)); word("I", W / 2 - (W / 2 - 300) * k, H / 2, 200, R); word("KNOW", 590 + (1 - k) * 520, H / 2, 200, R, { bx: -(1 - k) * 160 }); }
      else if (t < 1.75) { bg(K); const k = eio(pr(t, 1, 0.25)); word("I KNOW", (W / 2 - 20) * (1 - k) + 110 * k, H / 2 * (1 - k) + 110 * k, 200, R, { s: 1 - 0.65 * k, al: k > 0.5 ? "left" : "center" }); letters("THE ANSWER", W / 2, 330, 140, C, pr(t, 1.25, 0.5)); }
      else if (t < 2) { bg(K); const k = eo(pr(t, 1.75, 0.15)); word("IT'S", W / 2, H / 2, 260, T, { s: 1.5 - 0.5 * k, by: (1 - k) * 40 }); }
      else if (t < 2.5) { bg(K); const a = eo(pr(t, 2, 0.3)), b = eo(pr(t, 2.12, 0.38)); blob(T, -40, H + 40, 380 * a, 1); blob(M, W + 80, H / 2, 420 * b, 3); const z = eo(pr(t, 2.05, 0.4)); word("TIP", W / 2, 390, 500, C, { s: 0.5 + 0.65 * z, bx: (1 - z) * 60 }); word("ON THE", W / 2, 62, 64, C, { a: cl(z * 2) }); }
      else if (t < 2.75) { bg(K); blob(M, W + 80, H / 2, 420 + 900 * eio(pr(t, 2.5, 0.25)), 3); }
      else if (t < 4) { bg(M); const a = bk(pr(t, 2.75, 0.2)), b = eo(pr(t, 2.9, 0.3)), c = eo(pr(t, 3.1, 0.3)); word("OF MY", 220, 190, 120, K, { s: a }); word("TON", 520 + (1 - b) * 500, 300, 170, R, { bx: (1 - b) * 200, a: cl(b * 3) }); word("GUE", 790, 380 + (1 - c) * 260, 170, R, { by: (1 - c) * 120, a: cl(c * 3) }); }
      else if (t < 5) { bg(M); const z = eio(pr(t, 4, 0.45)); const ox = 520 - wid("TON", 170) / 2 + wid("T", 170) + wid("O", 170) / 2, oy = 300; g.save(); g.translate(ox, oy); g.scale(1 + z * 7, 1 + z * 7); g.translate(-ox, -oy + z * 30); const fa = 1 - eo(pr(t, 4.3, 0.3)); word("OF MY", 220, 190, 120, K, { a: fa }); word("TON", 520, 300, 170, R, { a: fa }); word("GUE", 790, 380, 170, R, { a: fa }); g.restore(); if (t > 4.4) typeOn("BUT THE BUZZER...", W / 2, 120, 84, K, pr(t, 4.4, 0.45)); }
      else if (t < 5.25) { bg(R); word("BZZT!", W / 2 + Math.sin(t * 120) * 10, H / 2, 300, C, { rot: -4 + Math.sin(t * 90) * 3, s: 1.1 - 0.1 * eo(pr(t, 5, 0.1)) }); }
      else if (t < 5.75) { bg(K); const z = eio(pr(t, 5.37, 0.35)); const mw = wid("MAKES", 210), kx = W / 2 - mw / 2 + wid("MA", 210) + wid("K", 210) / 2; g.save(); g.translate(kx, H / 2); g.scale(1 + z * 3, 1 + z * 3); g.translate(-kx, -H / 2); word("MAKES", W / 2, H / 2, 210, T, { s: bk(pr(t, 5.25, 0.12)) }); g.restore(); if (z > 0.5) { const ia = cl((z - 0.5) * 3), ix = kx + wid("K", 210) * 0.18, iy = H / 2 - 10; for (let a = 0; a < 8; a++) { const an = a / 8 * 6.283; word("IT", ix + Math.cos(an) * 7, iy + Math.sin(an) * 7, 180, K, { a: ia, s: 0.7 + 0.3 * ia }); } word("IT", ix, iy, 180, C, { a: ia, s: 0.7 + 0.3 * ia }); } }
      else if (t < 6.75) { bg(K); const z = 1 - eio(pr(t, 5.75, 0.25)), mw = wid("MAKES", 210), x0 = 120, kx = x0 + wid("MA", 210) + wid("K", 210) / 2; g.save(); g.translate(kx, 180); g.scale(1 + z * 3, 1 + z * 3); g.translate(-kx, -180); word("MAKES", x0, 180, 210, T, { al: "left" }); g.restore();
        const a = eo(pr(t, 5.95, 0.2)), b = eo(pr(t, 6.1, 0.2)), c = eo(pr(t, 6.25, 0.25)); word("IT", x0 + mw + 18, 140, 80, C, { al: "left", a: a, s: 0.5 + 0.5 * a }); const hw = wid("HARD TO", 64); word("HARD TO", x0 - (1 - b) * 300, 420, 64, M, { al: "left", bx: -(1 - b) * 120, a: cl(b * 2) }); word("THINK", x0 + hw + 22, 400 + (1 - c) * 300, 190, R, { al: "left", by: (1 - c) * 140, a: cl(c * 3) }); }
      else if (t < 7.5) { bg(K); const L: [number, string, string, number][] = [[6.75, "WHAT'S", C, 220], [7, "THE", T, 240], [7.25, "QUESTION", M, 200]]; const b = L.filter((l) => t >= l[0]).pop()!, k = eo(pr(t, b[0], 0.1)); word(b[1], W / 2, H / 2, b[3], b[2], { bx: (1 - k) * 90, s: 1.15 - 0.15 * k }); }
      else if (t < 8) { bg(K); const d = eio(pr(t, 7.72, 0.28)); word("AGAIN?", W / 2, H / 2 + d * 420, 220, R, { by: d * 120, s: 1.1 - 0.1 * eo(pr(t, 7.5, 0.1)) }); }
      else if (t < 8.5) { bg(R); word("NOT", W / 2, H / 2, 260, C, { rot: -7 + Math.sin(t * 22) * 4, s: bk(pr(t, 8, 0.15)) }); }
      else if (t < 8.75) { bg(M); word("HERE.", W / 2, H / 2, 240, T, { s: 1.2 - 0.2 * eo(pr(t, 8.5, 0.1)) }); }
      else if (t < 9.5) { bg(T); const k = eo(pr(t, 8.75, 0.4)); word("HERE, YOU'RE", W / 2, H / 2, 150, M, { rot: -9 * k, s: 0.85 + 0.15 * k }); }
      else if (t < 10.25) { bg(K); const k = bk(pr(t, 9.5, 0.35)); word("QUICK", W / 2, H / 2, 230, R, { rot: -60 + 54 * k, s: 2.2 - 1.2 * eo(pr(t, 9.5, 0.35)) }); }
      else if (t < 11.5) { bg(K); const f1 = wid("FASTEST", 160), f2 = wid("LONGEST", 160); const a = eo(pr(t, 10.25, 0.2)), b = eo(pr(t, 10.45, 0.2)), c = eo(pr(t, 10.75, 0.2)), d = eo(pr(t, 10.95, 0.2));
        word("FASTEST", 100 - (1 - a) * 400, 160, 160, C, { al: "left", bx: -(1 - a) * 150, a: cl(a * 2) }); word("FINGER", 100 + f1 + 20, 190 + (1 - b) * 200, 90, T, { al: "left", a: cl(b * 2) }); word("LONGEST", 100 + (1 - c) * 700, 380, 160, M, { al: "left", bx: (1 - c) * 150, a: cl(c * 2) }); word("MEMORY", 100 + f2 + 20, 410 + (1 - d) * 200, 90, R, { al: "left", a: cl(d * 2) }); }
      else { bg(K); const w = eio(pr(t, 11.6, 0.6)); const bc = HOV >= 0 ? GEN[HOV % GEN.length][1] : M; g.save(); g.beginPath(); g.rect(-ox, -oy, LW * w + 1, LH); g.clip(); const next: Record<string, string> = { "#D9432F": "#4F9E8E", "#4F9E8E": "#E3A83A", "#E3A83A": "#D9432F" }; blob(HOV < 0 ? M : next[bc], W / 2, H + 280 + Math.sin(t * 1.2) * 6, 620, 5); g.restore();
        fitMark(C, 0.82, 0, pr(t, 11.5, 1.6), HOV, HT);
        if (t >= END) { const ha = eo(pr(t, END, 0.5)); if (HOV < 0) word("HOVER THE LETTERS", W / 2, H - 24, 22, C, { a: ha * (0.55 + 0.25 * Math.sin(t * 3)) });
          if (HOV >= 0) { const r = RECTS.find((q) => q.i === HOV); if (r) { const sx = Math.min(W - 160, Math.max(160, r.x + r.w / 2)), sy = Math.max(48, r.y - 44); sticker(HOV % GEN.length, sx, sy, HT); } } } }
      g.globalCompositeOperation = "overlay"; g.drawImage(grains[Math.abs(Math.floor(t * 16)) % 4], -ox, -oy, LW, LH); g.globalCompositeOperation = "source-over";
    }
    // Sound, from the authored script: Web Audio effects cued to the beats, plus a pop and a pitched ding on
    // each letter hovered. Off until the visitor turns it on (browsers block audio before a click).
    const SND = (function () { let ctx: AudioContext | null = null, master: GainNode, noise: AudioBuffer, on = false;
      function init() { if (ctx) return; const AC = window.AudioContext || (window as any).webkitAudioContext; ctx = new AC() as AudioContext; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; master = ctx.createGain(); master.gain.value = 0.7; master.connect(comp); comp.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const now = () => ctx!.currentTime;
      function env(g: GainNode, t: number, a: number, peak: number, dec: number) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
      function osc(type: OscillatorType, f0: number, f1: number, dur: number, peak: number, a?: number) { const t = now(), o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, a || 0.004, peak, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.1); }
      function nz(type: BiquadFilterType, f0: number, f1: number, q: number, dur: number, peak: number, a?: number) { const t = now(), s = ctx!.createBufferSource(), fl = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = noise; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); env(g, t, a || 0.003, peak, dur); s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.1); }
      const fx: Record<string, (m?: number) => void> = {
        kick: () => osc("sine", 150, 42, 0.28, 0.75),
        hat: () => nz("highpass", 7000, 0, 0.7, 0.05, 0.12),
        tick: () => { nz("bandpass", 2600, 0, 2.5, 0.035, 0.55); osc("square", 1900, 0, 0.012, 0.08); },
        pop: () => osc("sine", 520, 980, 0.09, 0.38),
        whoosh: () => nz("bandpass", 380, 3200, 1.2, 0.32, 0.32, 0.12),
        big: () => nz("bandpass", 250, 4200, 0.9, 0.55, 0.42, 0.2),
        thump: () => { osc("sine", 120, 38, 0.35, 0.95); nz("lowpass", 900, 200, 0.7, 0.12, 0.35); },
        hit: () => { osc("sine", 180, 45, 0.3, 0.9); nz("bandpass", 1600, 600, 0.8, 0.18, 0.4); },
        hum: () => { const t = now(), o = ctx!.createOscillator(), o2 = ctx!.createOscillator(), fl = ctx!.createBiquadFilter(), g = ctx!.createGain(); o.type = "sawtooth"; o2.type = "sawtooth"; o.frequency.setValueAtTime(55, t); o.frequency.exponentialRampToValueAtTime(110, t + 1.4); o2.frequency.setValueAtTime(55.8, t); o2.frequency.exponentialRampToValueAtTime(111, t + 1.4); fl.type = "lowpass"; fl.frequency.setValueAtTime(300, t); fl.frequency.exponentialRampToValueAtTime(1400, t + 1.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 1.3); g.gain.linearRampToValueAtTime(0.0001, t + 1.5); o.connect(fl); o2.connect(fl); fl.connect(g); g.connect(master); o.start(t); o2.start(t); o.stop(t + 1.6); o2.stop(t + 1.6); },
        buzzer: () => { const t = now(), fl = ctx!.createBiquadFilter(), g = ctx!.createGain(); fl.type = "lowpass"; fl.frequency.value = 2200; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42, t + 0.01); g.gain.setValueAtTime(0.42, t + 0.36); g.gain.linearRampToValueAtTime(0.0001, t + 0.42); ([[110, "sawtooth"], [116, "square"], [220, "sawtooth"]] as [number, OscillatorType][]).forEach(([f, ty]) => { const o = ctx!.createOscillator(); o.type = ty; o.frequency.value = f; o.connect(fl); o.start(t); o.stop(t + 0.45); }); fl.connect(g); g.connect(master); },
        click: () => osc("square", 1100, 700, 0.03, 0.2),
        scratch: () => { const t = now(), s = ctx!.createBufferSource(), fl = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = noise; fl.type = "bandpass"; fl.Q.value = 3; [0, 0.07, 0.14, 0.21, 0.28].forEach((d, i) => fl.frequency.setValueAtTime(i % 2 ? 450 : 1700, t + d)); env(g, t, 0.01, 0.45, 0.34); s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + 0.4); },
        ding: (m) => { m = m || 1; osc("sine", 1320 * m, 0, 1.3, 0.32, 0.002); osc("sine", 2640 * m, 0, 0.6, 0.1, 0.002); osc("triangle", 660 * m, 0, 0.9, 0.08, 0.002); },
      };
      return { toggle() { init(); on = !on; if (on && ctx!.state === "suspended") ctx!.resume(); return on; }, play(n: string, a?: number) { if (!on || !ctx) return; try { fx[n](a); } catch { /* a dropped sound is fine */ } }, get on() { return on; }, close() { ctx?.close(); } }; })();
    const CUES: [number, string][] = [[0, "pop"], [0.5, "whoosh"], [1.0, "click"], [1.75, "thump"], [2, "whoosh"], [2.12, "whoosh"], [2.5, "big"], [2.75, "pop"], [2.9, "whoosh"], [3.1, "whoosh"], [4, "hum"], [5, "buzzer"], [5.25, "pop"], [5.37, "whoosh"], [5.95, "pop"], [6.1, "whoosh"], [6.25, "hit"], [6.75, "click"], [7, "click"], [7.25, "click"], [7.5, "click"], [7.72, "scratch"], [8, "thump"], [8.5, "pop"], [8.75, "whoosh"], [9.5, "big"], [9.75, "ding"], [10.25, "hit"], [10.45, "pop"], [10.75, "hit"], [10.95, "pop"], [11.5, "big"], [12.95, "ding"]];
    for (let i = 0; i < 10; i++) CUES.push([1.12 + 0.6 * (i * 0.06) / 1.6 + 0.02, "tick"]);
    for (let i = 0; i < 17; i++) CUES.push([4.4 + 0.45 * i / 17, "tick"]);
    for (let i = 0; i < 9; i++) CUES.push([11.5 + 1.6 * (i * 0.08) / 2 + 0.08, "tick"]);
    for (let i = 0; i < 7; i++) CUES.push([11.5 + 1.6 * (0.6 + i * 0.07) / 2 + 0.1, "thump"]);
    for (let b = 0; b < 26; b++) { if (b === 10) continue; CUES.push([b * 0.5, "kick"]); CUES.push([b * 0.5 + 0.25, "hat"]); }
    CUES.sort((a, b) => a[0] - b[0]);
    let lastTB = -1;
    function fire(tb: number) { if (!SND.on) { lastTB = tb; return; } if (tb < lastTB - 0.05 || tb - lastTB > 0.6) { lastTB = tb; return; } CUES.forEach((c) => { if (c[0] > lastTB && c[0] <= tb && c[0] < END) SND.play(c[1]); }); lastTB = tb; }
    let cur = 0, t0 = performance.now(), raf = 0, alive = true, finished = false;
    function loop(n: number) { try { cur = Math.max(0, (n - t0) / 1000); if (cur >= TOT && !finished) { finished = true; setDone(true); } const r = Math.min(TOT, cur); HT = (n - HS) / 1000; const tb = cur >= TOT ? END + (cur - TOT) / SLOW : r / SLOW; fire(tb); frame(tb); } catch (e) { console.error(e); } if (alive) raf = requestAnimationFrame(loop); }
    // Pointer to stage units: through the screen-sized canvas, then back by the centred stage's offset.
    function pick(ev: MouseEvent | TouchEvent) { if (cur < TOT) return; const r = cv.getBoundingClientRect(), p = "touches" in ev ? ev.touches[0] : ev, x = (p.clientX - r.left) / r.width * LW - ox, y = (p.clientY - r.top) / r.height * LH - oy; const h = RECTS.find((q) => x >= q.x - 3 && x <= q.x + q.w + 3 && y >= q.y && y <= q.y + q.h); const ni = h ? h.i : -1; if (ni !== HOV) { HOV = ni; HS = performance.now(); if (ni >= 0) { SND.play("pop"); SND.play("ding", [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2][ni % 8]); } } cv.style.cursor = ni >= 0 ? "pointer" : "default"; }
    const onLeave = () => { HOV = -1; };
    // While the curtain is away the loop rests; it comes back on the finished wordmark (the clock is past the
    // end), letters live.
    shownRef.current = (shown) => {
      if (!shown) { alive = false; cancelAnimationFrame(raf); return; }
      HOV = -1;
      if (!alive) { alive = true; raf = requestAnimationFrame(loop); }
    };
    const sb = root.querySelector<HTMLButtonElement>(".qz-sound")!;
    const onSound = () => { const o = SND.toggle(); sb.textContent = "Sound: " + (o ? "on" : "off"); sb.setAttribute("aria-pressed", String(o)); if (o && cur < 0.2) { cur = 0; t0 = performance.now(); lastTB = -1; } };
    sb.addEventListener("click", onSound);
    cv.addEventListener("mousemove", pick); cv.addEventListener("touchstart", pick, { passive: true }); cv.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(loop);
    // dev only: pin the promo to one moment (animation seconds) for screenshots
    if (import.meta.env.DEV) (window as unknown as { __qz?: (t: number) => void }).__qz = (t) => { alive = false; cancelAnimationFrame(raf); frame(t); };
    if (document.fonts && document.fonts.load) document.fonts.load("100px Anton").catch(() => {});

    return () => {
      alive = false; cancelAnimationFrame(raf); shownRef.current = undefined;
      ro.disconnect();
      sb.removeEventListener("click", onSound); SND.close();
      cv.removeEventListener("mousemove", pick); cv.removeEventListener("touchstart", pick); cv.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <IntroCurtain done={done} onShownChange={(shown) => shownRef.current?.(shown)} className="qz-promo">
      <div ref={rootRef} className="relative h-full">
        <h2 className="sr-only">Animated kinetic typography promo for Quizzers' Circuit that ends on the wordmark; hovering each letter pops a quiz genre sticker.</h2>
        <canvas width={960} height={540} />
        <button type="button" className="qz-sound" aria-pressed="false">Sound: off</button>
      </div>
    </IntroCurtain>
  );
}
