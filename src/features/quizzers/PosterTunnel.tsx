/**
 * PosterTunnel — endless, cursor-steered tunnel of poster screens.
 * Needs: npm i three   (and @types/three for TypeScript)
 * Assets: public/tunnel/atlas0.jpg, atlas1.jpg, atlas2.jpg
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { canvasDpr } from "@/lib/device";
import { firstFrameNeeds, holdDuringFlight } from "@/components/fly/hold";
import { useNavigate } from "react-router";
import * as THREE from "three";
import { QUIZZERS_NAME, posterTarget } from "@/content/quizzers/copy";

type Props = {
  /** Folder that holds atlas0.jpg … atlas2.jpg */
  basePath?: string;
  /** Number of posters packed in the atlases */
  posterCount?: number;
  /** Fill the whole viewport (true) or the parent box (false) */
  fullscreen?: boolean;
  /** Stop the page from scrolling while the wheel is over the tunnel */
  captureScroll?: boolean;
  title?: string;
  subtitle?: string;
  className?: string;
};

const PER = 96, TW = 170, TH = 255, AS = 2048;
const N = 16, SP = 0.55, RINGS = 110, L = RINGS - 1, R = 1, TAU = Math.PI * 2, INS = 0.075;
const hsh = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const smo = (t: number) => t * t * (3 - 2 * t);
const vn = (t: number, k: number) => { const i = Math.floor(t), f = t - i; return (hsh(i, k) * 2 - 1) * (1 - smo(f)) + (hsh(i + 1, k) * 2 - 1) * smo(f); };

export default function PosterTunnel({
  basePath = "/tunnel/",
  posterCount = 209,
  fullscreen = true,
  captureScroll = true,
  title = "Keep going.",
  subtitle = "Move to steer. Scroll to fly forward or back.",
  className,
}: Props) {
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dirText, setDirText] = useState("Drifting");
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current!, cv = canvasRef.current!;
    const NP = posterCount;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true }); } // readable, for the flythrough snapshot
    catch { setNoGL(true); return; }
    const DPR = canvasDpr(1.5);
    renderer.debug.checkShaderErrors = import.meta.env.DEV; // the check stalls on each shader compile
    renderer.setPixelRatio(DPR); renderer.setClearColor(0x000000, 1);

    /* textures */
    const blank = new THREE.DataTexture(new Uint8Array([12, 11, 10, 255]), 1, 1, THREE.RGBAFormat); blank.needsUpdate = true;
    const loaded: THREE.Texture[] = [];
    const ldr = new THREE.TextureLoader();

    /* cells */
    const CELLS = L * N + 1;
    const gPos = new Float32Array(CELLS * 16), gUV = new Float32Array(CELLS * 8), gInf = new Float32Array(CELLS * 12);
    const idx = new Uint16Array(CELLS * 6);
    for (let c = 0; c < CELLS; c++) {
      const v = c * 4; idx.set([v, v + 1, v + 2, v, v + 2, v + 3], c * 6);
      for (let q = 0; q < 4; q++) { gUV[(v + q) * 2] = q === 1 || q === 2 ? 1 : 0; gUV[(v + q) * 2 + 1] = q >= 2 ? 1 : 0; }
    }
    const geo = new THREE.BufferGeometry();
    const aPos = new THREE.BufferAttribute(gPos, 4).setUsage(THREE.DynamicDrawUsage);
    const aInf = new THREE.BufferAttribute(gInf, 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", aPos); geo.setAttribute("aUV", new THREE.BufferAttribute(gUV, 2)); geo.setAttribute("aInf", aInf);
    geo.setIndex(new THREE.BufferAttribute(idx, 1));

    const cellMat = new THREE.RawShaderMaterial({
      uniforms: { A0: { value: blank }, A1: { value: blank }, A2: { value: blank }, uT: { value: 0 } },
      vertexShader: `precision highp float;attribute vec4 position;attribute vec2 aUV;attribute vec3 aInf;varying vec2 vUV;varying vec3 vI;
 void main(){vUV=aUV;vI=aInf;gl_Position=position;}`,
      fragmentShader: `precision highp float;uniform sampler2D A0,A1,A2;uniform float uT;varying vec2 vUV;varying vec3 vI;
 #define INS ${INS}
 void main(){
  vec2 c=vUV;vec2 e=min(c,1.-c);float m=min(e.x,e.y);
  float lit=vI.y;float on=step(0.,vI.x);
  vec2 l=clamp((c-INS)/(1.-2.*INS),.012,.988);
  float tile=max(vI.x,0.);float a=floor(tile/${PER}.);float ti=tile-a*${PER}.;
  float col=mod(ti,12.),row=floor(ti/12.);
  vec2 uv=vec2((col*${TW}.+(1.-l.x)*${TW}.)/${AS}.,1.-(row*${TH}.+(1.-l.y)*${TH}.)/${AS}.);
  vec3 p0=texture2D(A0,uv).rgb,p1=texture2D(A1,uv).rgb,p2=texture2D(A2,uv).rgb;
  vec3 p=a<.5?p0:(a<1.5?p1:p2);
  vec2 q=l-.5;float cr=1.-smoothstep(.36,.62,length(q*vec2(1.,.85)));
  p*=mix(.55,1.08,cr);
  p*=.9+.1*sin(gl_FragCoord.y*1.7+uT*6.);
  p+=.06*smoothstep(.25,0.,abs(l.x+l.y*.6-.55));
  vec3 scr=mix(vec3(.025,.03,.035),p*lit,on);
  float fog=clamp(vI.z,0.,1.);
  vec3 bz=vec3(.05,.046,.042)*(.35+.65*fog);
  float rim=smoothstep(INS*.55,INS,m)*(1.-smoothstep(INS,INS*1.02,m));
  bz+=rim*.05*fog;bz*=.85+.3*smoothstep(0.,INS*.6,m);
  float s=smoothstep(INS-.004,INS+.004,m);
  gl_FragColor=vec4(mix(bz,scr,s),1.);}`,
      depthTest: true, depthWrite: true, side: THREE.DoubleSide,
    });
    const cells = new THREE.Mesh(geo, cellMat); cells.frustumCulled = false;

    [0, 1, 2].forEach((i) => firstFrameNeeds(new Promise<void>((done) => ldr.load(`${basePath}atlas${i}.jpg`, (t) => {
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.minFilter = THREE.LinearMipmapLinearFilter; loaded.push(t);
      (cellMat.uniforms as any)["A" + i].value = t;
      if (held && !raf) frame(last); // held by a flight: draw it in, clock still stopped
      done();
    }, undefined, () => done()))));

    /* the hole at the far end shows the tunnel again, turned: the loop folds into itself */
    const holeMat = new THREE.RawShaderMaterial({
      uniforms: { tP: { value: null }, uVP: { value: new THREE.Vector2() }, uHR: { value: 10 }, uSc: { value: 0.1 }, uRes: { value: new THREE.Vector2(1, 1) }, uRot: { value: 0.35 } },
      vertexShader: `precision highp float;attribute vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `precision highp float;uniform sampler2D tP;uniform vec2 uVP,uRes;uniform float uHR,uSc,uRot;
 void main(){vec2 d=gl_FragCoord.xy-uVP;float r=length(d);if(r>uHR)discard;
  float cs=cos(-uRot),sn=sin(-uRot);vec2 q=vec2(d.x*cs-d.y*sn,d.x*sn+d.y*cs)/uSc;
  vec2 uv=(q+uRes*.5)/uRes;vec3 c=texture2D(tP,uv).rgb*1.05;c*=smoothstep(uHR,uHR*.8,r)*.4+.6;gl_FragColor=vec4(c,1.);}`,
      depthTest: false, depthWrite: false,
    });
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const hole = new THREE.Mesh(quadGeo, holeMat); hole.frustumCulled = false; hole.renderOrder = -1;
    const scene = new THREE.Scene(); scene.add(hole); scene.add(cells);
    const cam = new THREE.Camera();

    /* post: speed trails, then lens (barrel, fringe, vignette, grain) */
    const vsQ = `precision highp float;attribute vec3 position;attribute vec2 uv;varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
    const compMat = new THREE.RawShaderMaterial({
      uniforms: { tS: { value: null }, tP: { value: null }, uTr: { value: 0 } }, vertexShader: vsQ,
      fragmentShader: `precision highp float;uniform sampler2D tS,tP;uniform float uTr;varying vec2 vUv;void main(){vec3 a=texture2D(tS,vUv).rgb,b=texture2D(tP,vUv).rgb;gl_FragColor=vec4(max(a,b*uTr),1.);}`,
      depthTest: false, depthWrite: false,
    });
    const blitMat = new THREE.RawShaderMaterial({
      uniforms: { t: { value: null }, uT: { value: 0 }, uAsp: { value: 1 }, uV: { value: 0 } }, vertexShader: vsQ,
      fragmentShader: `precision highp float;uniform sampler2D t;uniform float uT,uAsp,uV;varying vec2 vUv;
 float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 c=vUv-.5;float r2=dot(c*vec2(uAsp,1.),c*vec2(uAsp,1.));vec2 u=.5+c*(.93+.12*r2);
  float ca=.0025+.006*uV;vec3 col=vec3(texture2D(t,.5+(u-.5)*(1.+ca)).r,texture2D(t,u).g,texture2D(t,.5+(u-.5)*(1.-ca)).b);
  col*=mix(.4,1.,smoothstep(1.1,.3,sqrt(r2)));col+=(hs(vUv*913.+uT)-.5)*.035;gl_FragColor=vec4(col,1.);}`,
      depthTest: false, depthWrite: false,
    });
    const postScene = new THREE.Scene(), postQuad = new THREE.Mesh(quadGeo, compMat); postQuad.frustumCulled = false; postScene.add(postQuad);

    /* render targets */
    let W = 1, H = 1;
    let rtS: THREE.WebGLRenderTarget, F0: THREE.WebGLRenderTarget, F1: THREE.WebGLRenderTarget;
    const mkRT = (w: number, h: number, samples: number) =>
      new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples } as any);
    const resize = () => {
      W = wrap.clientWidth || 1; H = wrap.clientHeight || 1;
      renderer.setSize(W, H, false);
      const w = Math.floor(W * DPR), h = Math.floor(H * DPR);
      [rtS, F0, F1].forEach((r) => r && r.dispose());
      rtS = mkRT(w, h, 4); F0 = mkRT(w, h, 0); F1 = mkRT(w, h, 0);
      holeMat.uniforms.uRes.value.set(w, h); blitMat.uniforms.uAsp.value = W / H;
    };
    resize();
    const ro = new ResizeObserver(resize); ro.observe(wrap);

    /* input */
    let s = 0, v = 0, mx = 0, my = 0, inside = false, px = -1, py = -1, sx = 0, sy = 0, rl = 0, spin = 0;
    const auto = !reduce;
    const onMove = (e: PointerEvent) => { const r = wrap.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; mx = px / W * 2 - 1; my = py / H * 2 - 1; inside = true; };
    const onLeave = () => { inside = false; px = -1; };
    const onWheel = (e: WheelEvent) => { if (captureScroll) e.preventDefault(); v += Math.max(-60, Math.min(60, e.deltaY)) * 0.004; };
    let ty = 0;
    const onTS = (e: TouchEvent) => { ty = e.touches[0].clientY; };
    const onTM = (e: TouchEvent) => { if (captureScroll) e.preventDefault(); const y = e.touches[0].clientY; v += (ty - y) * 0.008; ty = y; };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") { v += e.key === "ArrowUp" ? -1.2 : 1.2; }
      // Enter opens a poster, unless a link or button has focus (Enter is theirs then).
      if (e.key === "Enter" && (document.activeElement === document.body || !document.activeElement)) navigateRef.current(posterTarget(0));
    };
    // A click or tap opens the poster under it; the next frame's hit test decides which one.
    let clickAt = false;
    const onClick = (e: MouseEvent) => { const r = wrap.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; clickAt = true; };
    wrap.addEventListener("pointermove", onMove); wrap.addEventListener("pointerleave", onLeave); wrap.addEventListener("click", onClick);
    wrap.addEventListener("wheel", onWheel, { passive: false });
    wrap.addEventListener("touchstart", onTS, { passive: true }); wrap.addEventListener("touchmove", onTM, { passive: false });
    window.addEventListener("keydown", onKey);

    /* per-frame tunnel */
    const X = new Float32Array(RINGS + 1), Y = new Float32Array(RINGS + 1), D = new Float32Array(RINGS + 1);
    const pops = new Map<string, number>(); let hov: string | null = null;
    const inQuad = (q: number[][], x: number, y: number) => {
      let sg = 0;
      for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; const c = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]); if (c === 0) continue; const n = c > 0 ? 1 : -1; if (sg === 0) sg = n; else if (n !== sg) return false; }
      return true;
    };
    let last = performance.now(), t0 = last, lastDir = "", raf = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const T = (now - t0) / 1000;
      if (auto) v += (1.15 - v) * dt * 0.8;
      s += v * dt * 3; v *= Math.exp(-dt * 1.6); if (!reduce) spin += dt * (0.1 + v * 0.07);
      const tx = inside ? mx * 0.7 : 0.4 * vn(s * 0.09, 1), tY = inside ? my * 0.55 : 0.3 * vn(s * 0.09 + 7, 2);
      const ee = 1 - Math.exp(-dt * 2.2); sx += (tx - sx) * ee; sy += (tY - sy) * ee; rl += (-sx * 0.28 - rl) * ee;
      const f = Math.min(W, H) * 0.68, i0 = Math.floor(s / SP) + 1, cr = Math.cos(rl), sr = Math.sin(rl);
      let x = 0, y = 0, vx = 0, vy = 0, dp = 0;
      for (let j = 0; j <= RINGS; j++) { const d = (i0 + j) * SP - s, st = d - dp, ramp = Math.min(1, d / 4); vx += sx * ramp * st; vy += sy * ramp * st; x += vx * st; y += vy * st; dp = d; X[j] = x; Y[j] = y; D[j] = d; }
      const ia = Math.round(5 / SP), ax = X[ia] / D[ia] * 0.35, ay = Y[ia] / D[ia] * 0.35;
      const corner = (j: number, a: number, t: number, rad: number, out: number[] | null, o: number, zk: number) => {
        const d = D[j] + (D[j + 1] - D[j]) * t, ox = X[j] + (X[j + 1] - X[j]) * t - ax * d, oy = Y[j] + (Y[j + 1] - Y[j]) * t - ay * d;
        const qx = (ox + rad * Math.cos(a)) / d, qy = (oy + rad * Math.sin(a)) / d, sxp = (qx * cr - qy * sr) * f, syp = (qx * sr + qy * cr) * f;
        const zn = Math.max(-1, Math.min(1, ((d * zk) - 0.04) / 140 * 2 - 1));
        gPos[o] = sxp / (W / 2) * d; gPos[o + 1] = -syp / (H / 2) * d; gPos[o + 2] = zn * d; gPos[o + 3] = d;
        if (out) { out[0] = sxp + W / 2; out[1] = syp + H / 2; }
      };
      /* hover test on near screens */
      let hit: string | null = null;
      if (px >= 0) {
        outer: for (let j = 0; j < L && D[j] < 12; j++) {
          if (D[j] < 0.35) continue; const ring = i0 + j, tw = ring * 0.035 + spin;
          for (let k = 0; k < N; k++) {
            const c0 = k / N * TAU + tw, c1 = (k + 1) / N * TAU + tw, q = [[0, 0], [0, 0], [0, 0], [0, 0]], tmp = CELLS * 16 - 4;
            corner(j, c0, 0, R, q[0], tmp, 1); corner(j, c1, 0, R, q[1], tmp, 1); corner(j, c1, 1, R, q[2], tmp, 1); corner(j, c0, 1, R, q[3], tmp, 1);
            if (inQuad(q, px, py)) { hit = ring + "_" + k; break outer; }
          }
        }
      }
      hov = hit;
      if (clickAt) {
        clickAt = false;
        if (hit) {
          const [rs, ks] = hit.split("_").map(Number);
          // Only screens that show a poster open (some cells are left dark).
          if (hsh(rs, ks + 40) > 0.06) navigateRef.current(posterTarget((((rs * 37 + ks * 53 + Math.floor(hsh(rs, ks) * 11)) % NP) + NP) % NP));
        }
      }
      if (hov && !pops.has(hov)) pops.set(hov, 0);
      pops.forEach((val, key) => { const tgt = key === hov ? 1 : 0, nv = val + (tgt - val) * (1 - Math.exp(-dt * 8)); if (nv < 0.01 && tgt === 0) pops.delete(key); else pops.set(key, nv); });
      let popCell: string | null = null, popAmt = 0; pops.forEach((val, key) => { if (val > popAmt) { popAmt = val; popCell = key; } });
      /* fill cells */
      for (let j = 0; j < L; j++) {
        const ring = i0 + j, d = D[j], tw = ring * 0.035 + spin, fog = 0.3 + 0.7 * Math.exp(-d * 0.035);
        const wave = 0.6 + 0.85 * Math.pow(0.5 + 0.5 * Math.sin(d * 0.55 + T * 5), 6);
        for (let k = 0; k < N; k++) {
          const c = j * N + k, o = c * 16, io = c * 12;
          if (d < 0.08) { gPos.fill(0, o, o + 16); continue; }
          const c0 = k / N * TAU + tw, c1 = (k + 1) / N * TAU + tw;
          corner(j, c0, 0, R, null, o, 1); corner(j, c1, 0, R, null, o + 4, 1); corner(j, c1, 1, R, null, o + 8, 1); corner(j, c0, 1, R, null, o + 12, 1);
          const r1 = hsh(ring, k), on = hsh(ring, k + 40) > 0.06;
          const tile = (((ring * 37 + k * 53 + Math.floor(r1 * 11)) % NP) + NP) % NP;
          const fl = 0.82 + 0.18 * Math.sin(T * 3 * (1 + r1 * 4) + r1 * 20);
          const lit = Math.min(1.5, (1.05 + 0.4 * hsh(ring, k + 9)) * fog * fl * wave);
          for (let q = 0; q < 4; q++) { gInf[io + q * 3] = on ? tile : -1; gInf[io + q * 3 + 1] = lit; gInf[io + q * 3 + 2] = fog; }
        }
      }
      /* the hovered screen pulls forward out of the wall */
      const po = (CELLS - 1) * 16, pio = (CELLS - 1) * 12;
      gPos.fill(0, po, po + 16);
      if (popCell && popAmt > 0.01) {
        const [rs, ks] = (popCell as string).split("_").map(Number), j = rs - i0;
        if (j >= 0 && j < L && D[j] > 0.2) {
          const tw = rs * 0.035 + spin, rad = R * (1 - 0.2 * popAmt), grow = 0.06 * popAmt;
          const c0 = (ks - grow) / N * TAU + tw, c1 = (ks + 1 + grow) / N * TAU + tw, ta = -grow * 1.4, tb = 1 + grow * 1.4;
          corner(j, c0, ta, rad, null, po, 0.9); corner(j, c1, ta, rad, null, po + 4, 0.9); corner(j, c1, tb, rad, null, po + 8, 0.9); corner(j, c0, tb, rad, null, po + 12, 0.9);
          const r1 = hsh(rs, ks), on = hsh(rs, ks + 40) > 0.06, tile = (((rs * 37 + ks * 53 + Math.floor(r1 * 11)) % NP) + NP) % NP;
          for (let q = 0; q < 4; q++) { gInf[pio + q * 3] = on ? tile : -1; gInf[pio + q * 3 + 1] = 1.15 + 0.25 * popAmt; gInf[pio + q * 3 + 2] = 1; }
        }
      }
      cv.style.cursor = hov ? "pointer" : "crosshair";
      aPos.needsUpdate = true; aInf.needsUpdate = true;
      /* hole */
      const dl = D[L], ox = X[L] - ax * dl, oy = Y[L] - ay * dl, qx = ox / dl, qy = oy / dl;
      const vpx = (qx * cr - qy * sr) * f + W / 2, vpy = (qx * sr + qy * cr) * f + H / 2, hr = R / dl * f * 1.04;
      holeMat.uniforms.uVP.value.set(vpx * DPR, (H - vpy) * DPR); holeMat.uniforms.uHR.value = hr * DPR; holeMat.uniforms.uSc.value = hr * 2.3 / Math.min(W, H);
      holeMat.uniforms.tP.value = F1.texture; cellMat.uniforms.uT.value = T;
      renderer.setRenderTarget(rtS); renderer.render(scene, cam);
      postQuad.material = compMat; compMat.uniforms.tS.value = rtS.texture; compMat.uniforms.tP.value = F1.texture; compMat.uniforms.uTr.value = reduce ? 0 : Math.min(0.6, Math.abs(v) * 0.22);
      renderer.setRenderTarget(F0); renderer.render(postScene, cam);
      postQuad.material = blitMat; blitMat.uniforms.t.value = F0.texture; blitMat.uniforms.uT.value = T % 50; blitMat.uniforms.uV.value = Math.min(1, Math.abs(v) / 2.5);
      renderer.setRenderTarget(null); renderer.render(postScene, cam);
      const tmp = F0; F0 = F1; F1 = tmp;
      const dir = Math.hypot(sx, sy) < 0.08 ? "Straight ahead" : (Math.abs(sx) > Math.abs(sy) ? (sx > 0 ? "Bending right" : "Bending left") : (sy > 0 ? "Bending down" : "Bending up"));
      const txt = (inside ? "Following you · " : "Drifting · ") + dir;
      if (txt !== lastDir) { lastDir = txt; setDirText(txt); }
      raf = held ? 0 : requestAnimationFrame(frame); // held: keep this frame until the flight ends
    };
    raf = requestAnimationFrame((t) => { last = t; t0 = t; frame(t); });
    // A page-change flight is on screen: hold still, then carry on with the clock moved past the pause.
    let held = false, heldAt = 0;
    const unhold = holdDuringFlight(
      () => { held = true; heldAt = performance.now(); },
      () => { held = false; if (raf) return; const now = performance.now(); t0 += now - heldAt; last = now; raf = requestAnimationFrame(frame); },
    );

    return () => {
      unhold();
      cancelAnimationFrame(raf); ro.disconnect();
      wrap.removeEventListener("pointermove", onMove); wrap.removeEventListener("pointerleave", onLeave); wrap.removeEventListener("click", onClick);
      wrap.removeEventListener("wheel", onWheel); wrap.removeEventListener("touchstart", onTS); wrap.removeEventListener("touchmove", onTM);
      window.removeEventListener("keydown", onKey);
      [rtS, F0, F1].forEach((r) => r && r.dispose());
      geo.dispose(); quadGeo.dispose(); cellMat.dispose(); holeMat.dispose(); compMat.dispose(); blitMat.dispose();
      loaded.forEach((t) => t.dispose()); blank.dispose(); renderer.dispose();
    };
  }, [basePath, posterCount, captureScroll]);

  const hud: CSSProperties = { position: "absolute", pointerEvents: "none", fontSize: 13, letterSpacing: ".04em", textShadow: "0 1px 8px #000", color: "#efe6d2" };
  return (
    <div ref={wrapRef} className={className} data-lenis-prevent
      style={{ position: fullscreen ? "fixed" : "relative", inset: fullscreen ? 0 : undefined, width: "100%", height: fullscreen ? "100dvh" : "100%", background: "#000", overflow: "hidden", touchAction: "none" }}>
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", cursor: "crosshair" }} />
      {noGL && <div style={{ ...hud, inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: "#9a9285" }}>This tunnel needs WebGL, which this browser has switched off.</div>}
      {/* below the site's NavBar (72px desktop, 56px phones) */}
      <div className="top-[88px] max-md:top-[72px]" style={{ ...hud, left: 20 }}>{QUIZZERS_NAME}</div>
      <div className="top-[88px] max-md:top-[72px]" style={{ ...hud, right: 20, color: "#9a9285" }}>{posterCount} posters, no end</div>
      <div style={{ ...hud, bottom: 18, left: 20 }}>
        <h1 style={{ font: "400 clamp(34px,5vw,64px)/1 'Handlee','Segoe Print',cursive", margin: "0 0 6px" }}>{title}</h1>
        <p style={{ margin: 0, color: "#c9bfa9", fontFamily: "'Antic Slab',Georgia,serif" }}>{subtitle}</p>
      </div>
      {/* collides with the subtitle on phones */}
      <div className="max-md:hidden" style={{ ...hud, bottom: 18, right: 20, color: "#9a9285" }}>{dirText}</div>
    </div>
  );
}
