// @ts-nocheck -- a verbatim port of the reference canvas animation (reff/Improv hero reference.html);
// the maths is deliberately left as written there.
// Order of Improv hero: 13 letter tiles tossed along arcs ("Yes, and..."), smoky stage-light beams, a camera that
// follows the chain, then holds at HOLD until the visitor scrolls; the exit reels the chain back and dives through
// the first O into the ink colour. Plain Canvas 2D; no dependencies.
import { canvasDpr } from "@/lib/device";

type Phase = "intro" | "scroll";
export type ImprovHero = { destroy(): void; setT(v: number): void; pause(): void; resume(): void };

export function createImprovHero(cv: HTMLCanvasElement, reduced: boolean): ImprovHero {
  const g = cv.getContext("2d")!;
  const pal = { sh: ["#9e1b2e", "#c8283c", "#141110", "#f5f1ea", "#7a1522", "#141110"], ink: "#141110" };
  // phone: the canvas is the whole screen and page scroll plays the exit (improv-hero.module.css); tall: held upright.
  // The frame is composed in S px from `top`: below the nav bar and above a phone's address bar.
  const sec = cv.parentElement!;
  let W = 0, H = 0, S = 0, top = 0, run = 0, hh = 0, dpr = 0, phone = false, tall = false;
  function size() {
    phone = getComputedStyle(cv).position === "sticky";
    cv.style.height = phone ? "" : Math.max(340, Math.min(Math.round(cv.clientWidth * 0.62), window.innerHeight - 72)) + "px"; // capped so the whole stage fits one screen (below the 72px top bar)
    const w = cv.clientWidth, h = cv.clientHeight, d = phone ? Math.min(devicePixelRatio || 1, 2) : canvasDpr(2); // weak phones too: at 1x the letters blur
    run = sec.clientHeight - h;
    top = phone ? -parseFloat(getComputedStyle(sec).marginTop) : 0;
    S = phone ? (run > 0 ? run * 2 : h) - top : h;
    tall = phone && h > w;
    hh = tall ? Math.min(w * .072, S * .045) : Math.min(w * .05, S * .092);
    if (w === W && h === H && d === dpr) return; // an address bar hiding also fires resize; keep the frame
    W = w; H = h; dpr = d;
    cv.width = W * dpr;
    cv.height = H * dpr;
  }
  size();
  function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const L = "ORDEROFIMPROV".split("");
  const POS = [[.12, .21], [.29, .27], [.46, .19], [.63, .26], [.8, .2], [.42, .52], [.58, .49], [.1, .8], [.26, .75], [.42, .82], [.58, .76], [.74, .83], [.9, .77]];
  const TILES = L.map((ch, i) => { const r = rng(i * 977 + 13); const sides = [0, 1, 2, 3].filter(() => r() > .18); if (sides.length < 3) sides.push((i + 1) % 4);
    const cH = Math.floor(r() * 6), cV = (cH + 1 + Math.floor(r() * 5)) % 6, ph = r() * 6, shards = [0, 1, 2, 3].map(k => { const side = k % 2, tl = (r() - .5) * .55, lv = 1 + (r() - .5) * .16, L0 = (side ? .9 : .7) * lv; return { k, u1: side ? -.62 : -.5, u2: side ? .62 : .5, len: L0, len2: L0 * (1 - tl * .25), sk: tl * .6, fl: .3 + r() * .08, c: side ? cH : cV, ph }; });
    return { ch, rot: (r() - .5) * .35, shards, arc: (i % 2 ? 1 : -1) * (.16 + r() * .12), spin: (i % 2 ? 1 : -1) }; });
  const N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), eo = x => 1 - Math.pow(1 - x, 3), ei = x => x * x * x, eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const elastic = x => x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -9 * x) * Math.sin((x * 8 - .75) * 2.094) + 1;
  const bm = document.createElement("canvas"), bg_ = bm.getContext("2d"), soft = document.createElement("canvas"), sg_ = soft.getContext("2d"), half = document.createElement("canvas"), hg_ = half.getContext("2d");
  const smk = document.createElement("canvas"); smk.width = 256; smk.height = 160; { const sg = smk.getContext("2d"), r = rng(4242); const im = sg.createImageData(256, 160);
    const oct = (x, y) => { let v = 0, a = .5, f = 1 / 40; for (let o = 0; o < 4; o++) { const X = x * f, Y = y * f, ix = Math.floor(X), iy = Math.floor(Y), fx = X - ix, fy = Y - iy, hsh = (a_, b_) => { const t = Math.sin(a_ * 127.1 + b_ * 311.7 + o * 17) * 43758.5453; return t - Math.floor(t); }, sm = q => q * q * (3 - 2 * q);
      const n = hsh(ix, iy) * (1 - sm(fx)) * (1 - sm(fy)) + hsh(ix + 1, iy) * sm(fx) * (1 - sm(fy)) + hsh(ix, iy + 1) * (1 - sm(fx)) * sm(fy) + hsh(ix + 1, iy + 1) * sm(fx) * sm(fy); v += n * a; a *= .5; f *= 2; } return v; };
    for (let y = 0; y < 160; y++) for (let x = 0; x < 256; x++) { const v = (oct(x, y) + oct((x + 256) % 512, y) * 0) * 1.25, k = (y * 256 + x) * 4, al = Math.max(.35, Math.min(1, .25 + v * .95)); im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = Math.round(al * 255); }
    sg.putImageData(im, 0, 0); }
  const smk2 = document.createElement("canvas"); smk2.width = smk.width * 2; smk2.height = smk.height; { const c2 = smk2.getContext("2d"); c2.drawImage(smk, 0, 0); c2.drawImage(smk, smk.width, 0); } const BJ = L.map((_, i) => rng(i * 53 + 9)() - .5);
  const T0 = i => .03 + i * .052, FLY = .085;
  // the free-running clock, read by stateOf (declared before it)
  let T = 0, target = 0, mode: Phase = "intro", last = 0, tm = 0, ty0 = null; const DUR = 13, HOLD = .8;
  const LAND = POS.map((p, i) => (i === 9 ? [.395, .82] : i === 10 ? [.605, .76] : p)); // a phone on its side: room for the cue between P and R
  // Upright: x, y, and a step down in half-tiles. Each word also drifts as it zigzags, so it reads across and not as two rows.
  const TALL = [[.145, .09, 1.2], [.325, .09, 2.7], [.5, .09, .6], [.675, .09, 2.1], [.855, .09, 0], [.37, .365, 0], [.63, .365, .5], [.142, .61, 0], [.285, .61, 2.1], [.43, .61, .6], [.574, .61, 2.7], [.718, .61, 1.2], [.858, .61, 3.3]];
  function P(i) { const p = (tall ? TALL : phone ? LAND : POS)[i]; return [p[0] * W, top + p[1] * S + (tall ? p[2] * hh : 0)]; }
  function arcPt(i, m) { const a = P(Math.max(0, i - 1)), b = P(i), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], dl = Math.hypot(dx, dy) || 1, k = TILES[i].arc * Math.max(Math.min(W, H) * .9, dl);
    const cx = mx - dy / dl * k, cy = my + dx / dl * k; const u = 1 - m; return [u * u * a[0] + 2 * u * m * cx + m * m * b[0], u * u * a[1] + 2 * u * m * cy + m * m * b[1]]; }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function drawTile(t, st, hh) { g.save(); g.translate(st.x, st.y); g.rotate(st.rot); g.scale(st.sx, st.sy);
    if (st.lit > 0.01) { const hg = g.createRadialGradient(0, 0, hh * .9, 0, 0, hh * 1.7); hg.addColorStop(0, "rgba(255,252,245," + (.32 * st.lit).toFixed(3) + ")"); hg.addColorStop(1, "rgba(255,252,245,0)"); g.globalCompositeOperation = "lighter"; g.fillStyle = hg; g.fillRect(-hh * 2.2, -hh * 2.2, hh * 4.4, hh * 4.4); g.globalCompositeOperation = "source-over"; }
    if (st.f > 0.001) for (const s of t.shards) { const f = st.f * (1 + .07 * Math.sin(st.T * 9 + s.ph) * st.breath); const [nx, ny] = N[s.k], tx = -ny, ty = nx, b = hh * .82;
      const p0 = [nx * b + tx * s.u1 * hh, ny * b + ty * s.u1 * hh], p1 = [nx * b + tx * s.u2 * hh, ny * b + ty * s.u2 * hh];
      const fl_ = s.fl || 0, o2 = [p1[0] + (nx * s.len2 * hh + tx * (s.sk * .5 + fl_) * hh) * f, p1[1] + (ny * s.len2 * hh + ty * (s.sk * .5 + fl_) * hh) * f], o1 = [p0[0] + (nx * s.len * hh + tx * (s.sk - fl_) * hh) * f, p0[1] + (ny * s.len * hh + ty * (s.sk - fl_) * hh) * f];
      g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.lineTo(o2[0], o2[1]); g.lineTo(o1[0], o1[1]); g.closePath();
      g.fillStyle = pal.sh[s.c]; g.fill();
      const bx = (p0[0] + p1[0]) / 2, by = (p0[1] + p1[1]) / 2, ox = (o1[0] + o2[0]) / 2, oy = (o1[1] + o2[1]) / 2, lg = g.createLinearGradient(bx, by, ox, oy);
      lg.addColorStop(0, "rgba(0,0,0,.32)"); lg.addColorStop(.35, "rgba(0,0,0,.08)"); lg.addColorStop(1, "rgba(255,250,240," + (.14 * st.lit).toFixed(3) + ")"); g.fillStyle = lg; g.fill();
      g.strokeStyle = "rgba(255,250,240,.28)"; g.lineWidth = Math.max(1, hh * .03); g.lineJoin = "round"; g.stroke(); }
    const d = hh * .16;
    g.fillStyle = "#141312"; rr(-hh + d * .55, -hh + d, 2 * hh, 2 * hh, hh * .14); g.fill();
    g.fillStyle = "#4a4741"; rr(-hh + d * .3, -hh + d * .55, 2 * hh, 2 * hh, hh * .14); g.fill();
    const fg = g.createRadialGradient(-hh * .15, -hh * .2, hh * .1, 0, 0, hh * 1.45), on = st.lit;
    const lc = (a, b) => { const p = x => parseInt(x, 16), A = [p(a.slice(1, 3)), p(a.slice(3, 5)), p(a.slice(5, 7))], B = [p(b.slice(1, 3)), p(b.slice(3, 5)), p(b.slice(5, 7))]; return "rgb(" + A.map((v, k) => Math.round(v + (B[k] - v) * cl(on))).join(",") + ")"; };
    fg.addColorStop(0, lc("#3a3835", "#ffffff")); fg.addColorStop(.6, lc("#302e2b", "#fbf8f2")); fg.addColorStop(1, lc("#262422", "#ddd6ca"));
    g.fillStyle = fg; rr(-hh, -hh, 2 * hh, 2 * hh, hh * .14); g.fill();
    g.strokeStyle = "rgba(255,255,255," + (.08 + .5 * on).toFixed(2) + ")"; g.lineWidth = Math.max(1, hh * .04); rr(-hh + hh * .04, -hh + hh * .04, 2 * hh - hh * .08, 2 * hh - hh * .08, hh * .12); g.stroke();
    if (st.la > 0.01) { g.globalAlpha = st.la; g.fillStyle = pal.ink; g.font = "800 " + Math.round(hh * 1.3) + "px Montserrat, \"Arial Black\", sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t.ch, 0, hh * .06); g.globalAlpha = 1; }
    g.restore(); }
  function stateOf(i, T) { const t = TILES[i], [fx, fy] = P(i), t0 = T0(i); const s = { x: fx, y: fy, rot: t.rot, sx: 1, sy: 1, f: 1, la: 1, show: true, T, breath: 0, lit: 1 };
    if (T < t0) { s.show = false; return s; }
    const fl = cl((T - t0) / FLY);
    if (i === 0) { const k = elastic(cl(T / .07)); s.sx = s.sy = k; }
    else if (fl < 1) { const m = eio(fl), p = arcPt(i, m); s.x = p[0]; s.y = p[1]; s.rot = t.rot + (1 - m) * t.spin * Math.PI * 2; const k = .35 + .65 * m; s.sx = s.sy = k; s.f = 0; s.la = 1; }
    const land = T - (t0 + (i ? FLY : 0));
    if (land >= 0 && i > 0) { const q = cl(land / .06), sq = Math.exp(-q * 5) * Math.cos(q * 14); s.sx = 1 + .28 * sq; s.sy = 1 - .24 * sq; }
    if (land >= 0) s.f = elastic(cl((land - .005) / .09)); else if (i > 0) s.f = 0;
    const nxt = i + 1 < L.length ? T0(i + 1) : 9, nod = T - nxt; if (nod > 0 && nod < .05) { const q = nod / .05; s.rot += Math.sin(q * Math.PI) * .22 * t.spin; const k = 1 + .1 * Math.sin(q * Math.PI); s.sx *= k; s.sy *= k; }
    { const lt = T - (t0 + (i ? FLY : 0)); if (lt < 0) s.lit = 0; else { const q = cl(lt / .05); s.lit = (q < 1 ? eo(q) * (1 + .35 * Math.sin(q * Math.PI)) : 1) * (.97 + .03 * Math.sin(tm * .85 + i * 2.1)); } }
    s.breath = cl((T - .72) / .04) * (1 - cl((T - .84) / .02)); if (s.breath > 0) { s.y += Math.sin(tm * 1.1 + i) * H * .004 * s.breath; s.rot += Math.sin(tm * .7 + i * 1.3) * .03 * s.breath; }
    const e0 = .845 + (L.length - 1 - i) * .007, e = cl((T - e0) / .03);
    if (i > 0 && e > 0) { s.lit *= 1 - e; const m = 1 - ei(e), p = arcPt(i, m); s.x = p[0]; s.y = p[1]; s.rot = t.rot + e * t.spin * Math.PI * 3; s.sx = s.sy = 1 - .7 * e; s.f *= 1 - e; if (e >= 1) s.show = false; }
    if (i === 0 && T > .93) { const q = cl((T - .93) / .025); s.sx = 1 + .3 * Math.sin(q * Math.PI); s.sy = 1 - .2 * Math.sin(q * Math.PI); }
    return s; }
  function word(txt, x, y, a, k) { if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k); g.fillStyle = "#fff1d6"; g.font = "800 " + Math.round(Math.min(W, H) * .045) + "px Montserrat, \"Arial Black\", sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, 0); g.restore(); g.globalAlpha = 1; }
  function textBlocks(a, hh) { if (a <= 0) return; g.globalAlpha = a; g.fillStyle = "#f4ecdc"; const fs = Math.max(phone ? 12 : 10, Math.round(hh * .3)); g.font = "800 " + fs + "px Montserrat, \"Arial Black\", sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
    if (tall) { const f = Math.max(12, Math.round(W * .036)); g.font = "800 " + f + "px Montserrat, \"Arial Black\", sans-serif";
      ["THE IMPROV SUB-CLUB OF", "CRESCENT LITERARY SOCIETY"].forEach((l, i) => g.fillText(l, W / 2, top + S * .5 + i * f * 1.4)); g.fillText("NO SCRIPT. ONLY THE NEXT LINE.", W / 2, top + S * .875); g.globalAlpha = 1; return; }
    ["THE IMPROV SUB-CLUB OF", "CRESCENT LITERARY", "SOCIETY"].forEach((l, i) => g.fillText(l, W * .18, top + S * .47 + i * fs * 1.25));
    ["NO SCRIPT.", "ONLY THE", "NEXT LINE."].forEach((l, i) => g.fillText(l, W * .8, top + S * .47 + i * fs * 1.25)); g.globalAlpha = 1; }

  // Wheel and touch stay on the canvas only. Lenis listens on the window, so a consumed wheel stops there.
  const onWheel = (e: WheelEvent) => { if (phone || mode !== "scroll") return; const nt = cl(target + e.deltaY * .00012, HOLD, 1); if (nt !== target) { e.preventDefault(); e.stopPropagation(); target = nt; } };
  const onTouchStart = (e: TouchEvent) => { ty0 = e.touches[0].clientY; };
  const onTouchMove = (e: TouchEvent) => { if (phone || mode !== "scroll" || ty0 === null) return; const y = e.touches[0].clientY, nt = cl(target + (ty0 - y) * .0004, HOLD, 1); ty0 = y; if (nt !== target) { e.preventDefault(); e.stopPropagation(); target = nt; } };

  // Phones: the page scrolls natively and its position is the exit. Scrolling mid-intro hurries the chain along.
  const onScroll = () => { if (!phone || reduced) return; const p = cl(-sec.getBoundingClientRect().top / run); if (mode === "intro" && p < .02) return; mode = "scroll"; target = HOLD + .03 * cl(p * 8) + (.97 - HOLD) * p; }; // the first touch already moves it

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#070707"; g.fillRect(0, 0, W, H);
    { const hz = g.createRadialGradient(W * .5, H * .55, 0, W * .5, H * .55, Math.max(W, H) * .75); hz.addColorStop(0, "#1a1918"); hz.addColorStop(1, "#060606"); g.fillStyle = hz; g.fillRect(0, 0, W, H); }
    let head = 0; for (let i = 0; i < L.length; i++) if (T >= T0(i)) head = i;
    const hs = stateOf(head, T);
    const zoom = 1 + .75 * (1 - eio(cl((T - .05) / .62))), pull = eio(cl((T - .22) / .5));
    let cx = hs.x + (W / 2 - hs.x) * pull, cy = hs.y + (H / 2 - hs.y) * pull, z = zoom;
    if (T > .84) { const back = eio(cl((T - .84) / .1)); const o = stateOf(0, T); cx = W / 2 + (o.x - W / 2) * back * .6; cy = H / 2 + (o.y - H / 2) * back * .6; z = 1 + back * .35;
      if (phone) { cx = W / 2 + (o.x - hh * .37 - W / 2) * back; cy = H / 2 + (o.y - H / 2) * back; z = 1 + back * .4; } } // straight to where the dive starts
    let dive = 0; if (T > .955) { dive = ei(cl((T - .955) / .045)); const o = P(0), tx = o[0] - hh * .37, ty = o[1]; cx = tx; cy = ty; z = 1.4 + dive * 60; }
    g.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cx * z), dpr * (H / 2 - cy * z));
    const SS = []; for (let i = 0; i < L.length; i++) SS.push(stateOf(i, T));
    const bs = phone ? .25 : dpr * .5; // beam buffer: pixels per CSS pixel
    const bw = Math.ceil(W * bs), bh = Math.ceil(H * bs); if (bm.width !== bw) bm.width = bw; if (bm.height !== bh) bm.height = bh; /* same result, without reallocating the buffer every frame */ bg_.setTransform(1, 0, 0, 1, 0, 0); bg_.clearRect(0, 0, bm.width, bm.height);
    const sc2 = bs; bg_.setTransform(sc2 * z, 0, 0, sc2 * z, sc2 * (W / 2 - cx * z), sc2 * (H / 2 - cy * z)); bg_.globalCompositeOperation = "lighter";
    for (let i = 0; i < SS.length; i++) { const s = SS[i]; if (!s.show || s.lit <= .01) continue;
      const out = Math.atan2(s.y - H * .5, s.x - W * .5), dn = Math.PI / 2, mix_ = .38, ang = Math.atan2(Math.sin(out) * (1 - mix_) + Math.sin(dn) * mix_, Math.cos(out) * (1 - mix_) + Math.cos(dn) * mix_) + BJ[i] * .5 + Math.sin(tm * .15 + i * 1.7) * .07;
      const len = H * 1.25, ca = Math.cos(ang), sa = Math.sin(ang), px_ = -sa, py_ = ca;
      for (const [w0, w1, al] of [[hh * .5, hh * 2.6, .13], [hh * .2, hh * 1.0, .26]]) {
        const x0 = s.x + ca * hh * .4, y0 = s.y + sa * hh * .4, x1 = s.x + ca * len, y1 = s.y + sa * len;
        const lg = bg_.createLinearGradient(x0, y0, x1, y1); const a0 = al * s.lit;
        lg.addColorStop(0, "rgba(255,250,242," + a0.toFixed(3) + ")"); lg.addColorStop(.12, "rgba(255,248,238," + (a0 * .75).toFixed(3) + ")"); lg.addColorStop(.45, "rgba(255,246,235," + (a0 * .25).toFixed(3) + ")"); lg.addColorStop(1, "rgba(255,246,235,0)");
        bg_.fillStyle = lg; bg_.beginPath(); bg_.moveTo(x0 + px_ * w0, y0 + py_ * w0); bg_.lineTo(x1 + px_ * w1, y1 + py_ * w1); bg_.lineTo(x1 - px_ * w1, y1 - py_ * w1); bg_.lineTo(x0 - px_ * w0, y0 - py_ * w0); bg_.closePath(); bg_.fill(); } }
    bg_.setTransform(1, 0, 0, 1, 0, 0); bg_.globalCompositeOperation = "destination-in"; const ox_ = (tm * 4.6) % smk.width, sw_ = bm.width, sh_ = bm.height;
    bg_.drawImage(smk2, ox_, 0, smk.width, smk.height, 0, 0, sw_, sh_); bg_.globalCompositeOperation = "source-over";
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "lighter"; soft.width = bw; soft.height = bh; sg_.globalCompositeOperation = "lighter";
    if (phone) { // no canvas filter on iPhones, and it is dear on others: shrink and stretch for the blur
      const w1 = bw >> 1, h1 = bh >> 1, w2 = bw >> 2, h2 = bh >> 2; if (half.width !== w1) half.width = w1; if (half.height !== h1) half.height = h1;
      hg_.globalCompositeOperation = "copy"; hg_.drawImage(bm, 0, 0, w1, h1); hg_.drawImage(half, 0, 0, w1, h1, 0, 0, w2, h2); hg_.drawImage(half, 0, 0, w2, h2, 0, 0, w1, h1);
      sg_.drawImage(half, 0, 0, bw, bh); sg_.drawImage(bm, 0, 0); g.imageSmoothingQuality = "high";
    } else { sg_.filter = "blur(" + 4.5 * dpr + "px)"; sg_.drawImage(bm, 0, 0); sg_.filter = "blur(" + dpr + "px)"; sg_.drawImage(bm, 0, 0); }
    g.drawImage(soft, 0, 0, W * dpr, H * dpr); g.restore(); // blurred at half size: a quarter of the pixels
    g.globalCompositeOperation = "source-over";
    textBlocks(cl((T - .7) / .06) * (1 - cl((T - .84) / .03)), hh);
    g.strokeStyle = "#f1e2c4"; g.lineWidth = 2 / z; g.setLineDash([6 / z, 6 / z]); g.lineDashOffset = -T * 400 / z; g.globalAlpha = .4 * (1 - cl((T - .72) / .1));
    if (T < .94) { g.beginPath(); let started = false;
      for (let i = 1; i < L.length; i++) { const t0 = T0(i); if (T < t0) break; const fl = cl((T - t0) / FLY); const e = cl((T - (.845 + (L.length - 1 - i) * .007)) / .03); const m = Math.min(eio(fl), 1 - ei(e)); if (m <= 0) continue;
        for (let k = 0; k <= 16; k++) { const p = arcPt(i, m * k / 16); if (!started) { g.moveTo(p[0], p[1]); started = true; } else if (k === 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]); } }
      g.stroke(); }
    g.setLineDash([]); g.globalAlpha = 1;
    for (let i = 1; i < L.length; i++) { const t0 = T0(i), q = (T - t0) / .11; if (q > 0 && q < 1) { const p = arcPt(i, .5);
      if (tall) { p[1] += hh * (i === 6 ? 2.6 : -2.2); if (P(i)[1] > P(i - 1)[1]) p[0] = Math.min(p[0] + hh * 2.1, W - hh * 1.6); } // the tosses are short here: keep the word off the tiles
      word(i % 2 ? "YES," : "AND", p[0], p[1] - hh * .2, Math.sin(q * Math.PI), .7 + .5 * eo(cl(q * 2))); } }
    for (let i = L.length - 1; i >= 0; i--) { const s = SS[i]; if (s.show && s.sx > 0.001) drawTile(TILES[i], s, hh); }
    if (dive > .6) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = pal.ink; g.globalAlpha = cl((dive - .6) / .4); g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (mode === "scroll") { const ha = (1 - cl((T - HOLD) / .015)) * (.55 + .35 * Math.sin(tm * 3)); if (ha > 0) { const cue = top + S - (phone ? 44 : 30); /* phones: above the home indicator */ g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalAlpha = ha; g.fillStyle = "#f4ecdc"; g.font = "800 11px Montserrat, \"Arial Black\", sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText("SCROLL", W / 2, cue);
      const ay = cue + 8 + Math.sin(tm * 3) * 3; g.strokeStyle = "#f4ecdc"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 - 5, ay); g.lineTo(W / 2, ay + 5); g.lineTo(W / 2 + 5, ay); g.stroke(); g.globalAlpha = 1; } }
  }

  let raf = 0, visible = true, dead = false, held = false;
  function frame(now) {
    raf = 0; if (dead || !visible) return;
    if (now - last < (mode === "scroll" && T === target ? 30 : 14)) { raf = requestAnimationFrame(frame); return; } // holding: a slow drift, 30 fps is plenty
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    tm += dt;
    if (mode === "intro") { T += dt / DUR; if (T >= HOLD) { T = target = HOLD; mode = "scroll"; } } else { T += (target - T) * Math.min(1, dt * (phone ? 12 : 6)); if (Math.abs(target - T) < 1e-4) T = target; }
    draw();
    raf = held ? 0 : requestAnimationFrame(frame); // held: keep this frame until resume()
  }
  const start = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } };
  const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };

  const onResize = () => { size(); onScroll(); if (!raf) draw(); };
  window.addEventListener("resize", onResize);
  window.addEventListener("scroll", onScroll, { passive: true });
  cv.addEventListener("wheel", onWheel, { passive: false });
  cv.addEventListener("touchstart", onTouchStart, { passive: true });
  if (!phone) cv.addEventListener("touchmove", onTouchMove, { passive: false }); // a blocking listener would hold up native scrolling
  // Reduced motion: one still frame at HOLD, no loop. Otherwise run, and pause while off screen.
  const io = reduced ? null : new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); });
  io?.observe(cv);
  if (reduced) { T = target = HOLD; mode = "scroll"; draw(); } else { onScroll(); start(); }

  return {
    destroy() { dead = true; stop(); io?.disconnect(); window.removeEventListener("resize", onResize); window.removeEventListener("scroll", onScroll); cv.removeEventListener("wheel", onWheel); cv.removeEventListener("touchstart", onTouchStart); cv.removeEventListener("touchmove", onTouchMove); },
    setT(v) { T = target = v; mode = v < HOLD ? "intro" : "scroll"; if (!raf) draw(); },
    pause() { held = true; },
    resume() { held = false; if (visible && !reduced) start(); },
  };
}
