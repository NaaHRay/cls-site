# C-curve Flythrough (route transitions) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** When the user moves between the society's pages, the current page tilts back into the C-shaped strip from `CLS 3D scroll world.html`, slides along it to the target page, and flattens into it, with no visible seam at either end.

**Architecture:** One `useBlocker` in a `FlythroughProvider` (mounted inside `Layout`) catches every navigation between registered routes: dock, phone menu, `<Link>`, back and forward. The current screen is snapshotted with `modern-screenshot`. The router is let through, and the target page mounts *under* an opaque full-screen WebGL canvas, held before its entrance. It is snapshotted at scroll 0, and a GSAP timeline drives `uMorph`/`uScroll` on a curve shader. Pages in between use their snapshot from the last visit, or a generated title card. Pure maths (curve, mapping, camera, timing) lives in one dependency-free module that the shader mirrors and a node check tests.

**Tech Stack:** Vite 8, React 19, react-router 8 (`useBlocker`), three 0.165, GSAP 3 via `@/lib/gsap` `loadGsap()`, Lenis via `@/lib/smooth`, `modern-screenshot` (new, pinned exact), Playwright for e2e, `node --experimental-strip-types` checks.

**Spec:** `reff/CLS section change C-curve flythrough prompt.md` (requirements) and `reff/CLS 3D scroll world.html` (shape, camera, chrome: open it and scroll). The spec assumes one long page with `#hash` sections. **The user decided (2026-12-12) that the flight connects routes instead.** The deviations below follow from that.

## Deviations from the spec (decided, do not revisit)

| Spec | This plan | Why |
|---|---|---|
| Next.js, `app/page.tsx`, `lib/`, `components/` | Vite SPA: `src/lib/sections.ts`, `src/components/fly/*` | Real stack |
| Sections on one page, `#hash` URLs, `pushState`, `popstate` | Registered **routes**; the router owns history; `useBlocker` catches PUSH and POP alike | User decision |
| Each section captured at full height, tiled past 8192 px | Each page is **one viewport-tall tile**: the screen as seen (from), or the top screen (target, intermediates). No tiling. | A route's "section" in the strip is its screen. YAGNI. |
| Pre-capture every section on idle | Capture the current route on idle after each landing / first load; intermediates use that cache or a **title card** | Unmounted routes can't be captured |
| Hide DOM with `visibility:hidden` | DOM stays visible under an **opaque** canvas; the content wrapper gets `inert` | Hidden DOM captures blank; the target must be captured while it is under the cover |
| `pause()`/`resume()` per section | Target page entrances wait on `useLanded()`; the outgoing page unmounts on its own | The landing frame must match the held target |
| Arrow Up/Down fly to next/prev section | **Arrows never fly** (ClubScroll, PosterTunnel and QuizzersAbout own them). PageDown/PageUp fly to the next/prev route only when the page can't scroll further that way | Routes have long pages of their own |
| FPS drop → fewer segments, blur off | Motion blur skipped (optional in spec). FPS drop → `renderer.setPixelRatio(1)` | The strip is ~3k vertices; fill rate is the real cost |
| Reduced motion → 200 ms DOM crossfade | No flight; `Layout`'s existing page fade (already `reducedMotion="user"`) runs | Already exists |
| Chrome canvas *over* WebGL | Void, rings, rails, ticks, labels and top fade draw on a canvas **behind** the WebGL canvas; HUD and section list are DOM on top | That is what the reference does |
| Nav reads the registry | The nav keeps its own `NAV_LINKS` (3 links); only the flight and its list read the registry | Spec forbids restyling the nav |

## Global Constraints

- Labels, exactly: `Home`, `Writers' Guild`, `Quizzers' Circuit`, `House of Debaters`, `Order of Improv`, `Editorial`, `Contact`.
- Registry order and paths: home `/` · writers `/sub-clubs/writers-guild` · quizzers `/sub-clubs/quizzers-circuit` · debaters `/sub-clubs/house-of-debaters` · improv `/sub-clubs/order-of-improv` · editorial `/editorial-board` · contact `/join`. Chapters `01`–`05` for writers…editorial; home and contact have none.
- A path belongs to the entry whose `path` equals it or is its prefix followed by `/` (`/sub-clubs/quizzers-circuit/about` → quizzers). `/` matches only `/`. Anything else (`/sub-clubs`, `/kit`, unknown slugs) is unregistered and never flies.
- Same entry on both ends (tunnel → quizzers about) never flies.
- Shape: `HW=1.8`, `A=1.0`, `RAD=10`, `TM=40°` (`30°` when portrait), `ARC=TM*RAD`, `UPX=innerWidth/(2*HW)`, `anchor=0.75*A*UPX`.
- Curved camera: position `(0,3,1)`, target `(0,0,-2)`, near `.05`, far `100`; vertical FOV `51°` for aspect > 1.4, `59°` for 1 < aspect ≤ 1.4, `73°` for aspect ≤ 1.
- Flat camera: position `(0,0,D)`, target `(0,0,0)`, same FOV, `D=(innerHeight/UPX/2)/tan(fov/2)`.
- Timeline: tilt `0.55 s` `power3.inOut`; slide `min(2, 0.55+0.22*(d-1))` s `power2.inOut`; flatten `0.55 s` `power3.inOut`; neighbouring phases overlap `0.12 s`.
- Capture: `modern-screenshot` `domToCanvas`, scale `Math.min(devicePixelRatio, 1.5)`, budget `120 ms` (use the cache if over), hard fallback `400 ms` (plain navigation).
- Shading: darken up to 28% over `s ∈ [A+1.2, A+ARC+3.4]`; the outer 3% of each side edge darkens to 82%.
- Palette: crimson `#9e1b2e`, bright crimson `#c8283c`, ink `#141110`, paper `#f5f1ea`, tan `#c9bea6`, void `#070606`.
- HUD: bottom, 56 px + `env(safe-area-inset-bottom)` padding, background `#9e1b2e`, ruler `repeating-linear-gradient(90deg, rgba(255,255,255,.2) 0 1px, transparent 1px 40px)`, text `#f5f1ea`, tracked caps. Text `LOCATING…`, then `TARGET: ${label.toUpperCase()}`.
- Fallbacks: no WebGL2, `prefers-reduced-motion: reduce`, or no capture within 400 ms → no flight; the router navigates normally.
- Imports in `math.ts` and `sections.ts` are relative or none (node checks can't resolve `@/`).
- Never put a CSS `filter` on the DOM. Never hijack the wheel.

## Review Focus

1. **Clicking again mid-flight** (dock spam, back button during a flight): the clicks are ignored, the *last* one is queued, and it flies from the landed page once the first flight ends. Never two flights at once, never a stuck `inert`. → e2e `queue` in Task 6.
2. **Leaving to or arriving from an unregistered route** (`/sub-clubs` stub, `/kit`) and **staying inside one club** (tunnel ↔ about): plain navigation with the existing page fade, no canvas. → `flightDistance` checks in Task 1, e2e `plain` in Task 6.
3. **A slow target**: a lazy chunk not loaded yet, or images still decoding when the flatten starts. The timeline waits at most 400 ms at the flatten pause, then lands anyway and crossfades the canvas out over 150 ms. It never hangs on a frozen strip. → e2e `slow-target` in Task 6, with network throttling.
4. **A target whose intro would run during the flight** (garden growing on Home, Improv hero intro, Writers intro, tunnel intro): the last frame must match the live DOM. An ungated intro shows up as a last-frame pixel diff. → e2e `last-frame` over every registered route in Task 7.
5. **Resize or rotate mid-flight**: the flight finishes at the sizes it started with. The cache is invalidated afterwards, and the next flight captures fresh. Nothing is stretched. → e2e `resize` in Task 6.

---

## File Structure

| File | Responsibility |
|---|---|
| `src/lib/sections.ts` (create) | Registry `SECTIONS`, `sectionIndex(path)`, `flightDistance(from, to)` |
| `src/lib/sections.check.mjs` (create) | Node checks for the registry |
| `src/components/fly/math.ts` (create) | Pure: `SHAPE`, `curve`, `pageToS`, `fovFor`, `flatDistance`, `slideSeconds`, `ringRadii`, `cameraAt` |
| `src/components/fly/fly.check.mjs` (create) | Node checks for `math.ts` |
| `src/components/fly/curve.glsl.ts` (create) | Vertex shader (curve + flat + morph) and fragment shader (shading), mirroring `math.ts` |
| `src/components/fly/capture.ts` (create) | `captureScreen`, the bitmap cache, `titleCard`, `invalidateAll`, `keepOnly` |
| `src/components/fly/stage.ts` (create) | Three renderer: `createStage(canvas)` → `{ setTiles, frame, setLowPower, dispose }` |
| `src/components/fly/chrome.ts` (create) | `drawChrome(ctx, view)`: void, rings, rails, ticks, labels, top fade |
| `src/components/fly/FlythroughProvider.tsx` (create) | Blocker, state machine, timeline, keys, canvases, HUD, list; exports `useLanded()` |
| `src/components/fly/fly.module.css` (create) | Canvases, HUD, section list |
| `scripts/fly.e2e.mjs` (create) | Playwright checks |
| `src/Layout.tsx` (modify) | Wrap in the provider; skip the page fade while a flight lands |
| `src/features/writers/scene.ts:35`, `src/features/quizzers/PosterTunnel.tsx:54` (modify) | `preserveDrawingBuffer: true` |
| `src/sections/home/Hero.tsx`, `src/components/improv-hero/ImprovHero.tsx`, `src/features/writers/Intro.tsx`, `src/features/quizzers/PosterTunnel.tsx` (modify) | Start the intro on `useLanded()` |

**Before Task 1:** the `club-scroll` working tree has many uncommitted changes, including `src/Layout.tsx`. Commit or stash them, then branch `fly-c-curve` (superpowers:using-git-worktrees). Each commit below names its paths explicitly.

---

### Task 1: Section registry

**Files:**
- Create: `src/lib/sections.ts`
- Test: `src/lib/sections.check.mjs`

**Interfaces:**
- Produces:
  - `type Section = { id: string; label: string; path: string; chapter?: string }`
  - `SECTIONS: readonly Section[]` (Global Constraints order)
  - `sectionIndex(pathname: string): number`: −1 if unregistered
  - `flightDistance(from: string, to: string): number | null`: `|i−j|`, or `null` when either is unregistered or `i===j`

- [ ] **Step 1: Write the failing check**

```js
// node --experimental-strip-types src/lib/sections.check.mjs
import assert from "node:assert/strict";
import { SECTIONS, sectionIndex, flightDistance } from "./sections.ts";
assert.deepEqual(SECTIONS.map((s) => s.label), ["Home", "Writers' Guild", "Quizzers' Circuit", "House of Debaters", "Order of Improv", "Editorial", "Contact"]);
assert.deepEqual(SECTIONS.map((s) => s.chapter ?? null), [null, "01", "02", "03", "04", "05", null]);
assert.equal(sectionIndex("/"), 0);
assert.equal(sectionIndex("/sub-clubs/quizzers-circuit/about"), 2);
assert.equal(sectionIndex("/sub-clubs/writers-guild-old"), -1); // prefix must end at a "/"
assert.equal(sectionIndex("/sub-clubs"), -1);
assert.equal(sectionIndex("/kit"), -1);
assert.equal(flightDistance("/", "/join"), 6);
assert.equal(flightDistance("/join", "/sub-clubs/writers-guild"), 5);
assert.equal(flightDistance("/sub-clubs/quizzers-circuit", "/sub-clubs/quizzers-circuit/about"), null);
assert.equal(flightDistance("/", "/sub-clubs"), null);
console.log("sections ok");
```

- [ ] **Step 2: Run it and confirm it fails**: `node --experimental-strip-types src/lib/sections.check.mjs` → `ERR_MODULE_NOT_FOUND`.
- [ ] **Step 3: Implement `src/lib/sections.ts`** with the paths and labels from Global Constraints. No imports.
- [ ] **Step 4: Run it and confirm it passes**: the same command → `sections ok`.
- [ ] **Step 5: Commit**: `git add src/lib/sections.ts src/lib/sections.check.mjs && git commit -m "feat(fly): section registry for routes"`

---

### Task 2: Flight maths and shaders

**Files:**
- Create: `src/components/fly/math.ts`, `src/components/fly/curve.glsl.ts`
- Test: `src/components/fly/fly.check.mjs`

**Interfaces:**
- Produces (in `math.ts`, no imports):
  - `SHAPE = { HW: 1.8, A: 1.0, RAD: 10, TM: 40 * Math.PI / 180, TM_PORTRAIT: 30 * Math.PI / 180 }`
  - `curve(s: number, tm?: number): [x, y, z, nx, ny, nz]`: port the spec §5 function as written, with `TM` as a parameter (default `SHAPE.TM`)
  - `pageToS(py: number, scroll: number, upx: number): number` = `(scroll + 0.75*A*upx − py) / upx`
  - `fovFor(aspect: number): number` (degrees) and `tmFor(aspect: number): number`
  - `flatDistance(innerH: number, upx: number, fovDeg: number): number`
  - `slideSeconds(d: number): number`
  - `ringRadii(): number[]` = `[2.3, 2.9, 3.6, 4.5, 5.6, 7].map(r => r*HW*0.8)`
  - `cameraAt(morph: number, D: number): { pos: [n,n,n]; target: [n,n,n] }`: a linear lerp of the flat pose into the curved pose
  - `TIMING = { tilt: 0.55, flatten: 0.55, overlap: 0.12, captureBudgetMs: 120, captureFailMs: 400 }`
- Produces (in `curve.glsl.ts`): `VERT: string`, `FRAG: string`. Uniforms: `uScroll, uAnchor, uUPX, uA, uRAD, uTM, uMorph, uVH (innerHeight/UPX), uHW, uTileTop (px), uTileH (px), map`. Attributes: `aPy` (page px), `aU` (0..1). Varyings: `vS`, `vU`, `vV`.

- [ ] **Step 1: Write the failing check**

```js
// node --experimental-strip-types src/components/fly/fly.check.mjs
import assert from "node:assert/strict";
import * as M from "./math.ts";
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≉ ${b}`);
const { A, RAD, TM, HW } = M.SHAPE;
assert.deepEqual(M.curve(0.5), [0, 0, -0.5, 0, 1, 0]);
// continuous at both joints
for (const s of [A, A + TM * RAD]) { const a = M.curve(s - 1e-7), b = M.curve(s + 1e-7); for (let i = 0; i < 6; i++) near(a[i], b[i], 1e-5); }
// past the arc: straight at TM
const [, y1, z1] = M.curve(A + TM * RAD + 1), [, y0, z0] = M.curve(A + TM * RAD);
near(Math.atan2(y1 - y0, -(z1 - z0)), TM, 1e-9);
near(M.curve(A + TM * RAD + 1, M.SHAPE.TM_PORTRAIT)[1] > 0 ? 1 : 0, 1);
const upx = 1440 / (2 * HW);
near(M.pageToS(1000, 1000, upx), 0.75);
assert.equal(M.fovFor(16 / 9), 51); assert.equal(M.fovFor(1.2), 59); assert.equal(M.fovFor(0.5), 73); assert.equal(M.fovFor(1.4), 59);
assert.equal(M.tmFor(0.5), M.SHAPE.TM_PORTRAIT); assert.equal(M.tmFor(16 / 9), TM);
// flat camera maps the viewport 1:1: half-height subtends fov/2 at distance D
const D = M.flatDistance(900, upx, 51); near(Math.atan((900 / upx / 2) / D) * 2 * 180 / Math.PI, 51, 1e-9);
assert.equal(M.slideSeconds(1), 0.55); near(M.slideSeconds(3), 0.99); assert.equal(M.slideSeconds(9), 2);
near(M.ringRadii()[0], 2.3 * HW * 0.8);
assert.deepEqual(M.cameraAt(1, D), { pos: [0, 3, 1], target: [0, 0, -2] });
assert.deepEqual(M.cameraAt(0, D), { pos: [0, 0, D], target: [0, 0, 0] });
console.log("fly math ok");
```

- [ ] **Step 2: Run it and confirm it fails**: `node --experimental-strip-types src/components/fly/fly.check.mjs` → module not found.
- [ ] **Step 3: Implement `math.ts`** to the interfaces above.
- [ ] **Step 4: Run it and confirm it passes** → `fly math ok`.
- [ ] **Step 5: Write `curve.glsl.ts`**, mirroring `math.ts`. The GLSL `curve()` is a line-for-line port. Vertex: `s = (uScroll + uAnchor − aPy)/uUPX`; `curved = vec3((aU*2.−1.)*uHW, c.y, c.z)`; `flat = vec3((aU*2.−1.)*uHW, −(aPy − uScroll)/uUPX + uVH/2., 0.)`; `position = mix(flat, curved, uMorph)`; `vV = (aPy − uTileTop)/uTileH`. Fragment: `texture2D(map, vec2(vU, 1.−vV))` (the bitmap is flipped at creation, Task 3). Shading is the reference's two lines, with the smoothstep bounds as uniforms, multiplied by `uMorph` so the flat frame is unshaded. Leave a comment in both files: "keep in step with math.ts / curve.glsl.ts".
- [ ] **Step 6: Commit**: `git add src/components/fly/math.ts src/components/fly/curve.glsl.ts src/components/fly/fly.check.mjs && git commit -m "feat(fly): C-curve maths and shader"`

---

### Task 3: Capture and cache

**Files:**
- Create: `src/components/fly/capture.ts`
- Modify: `package.json` (dependency), `src/features/writers/scene.ts:35`, `src/features/quizzers/PosterTunnel.tsx:54`

**Interfaces:**
- Consumes: `SECTIONS`, `Section` (Task 1).
- Produces:
  - `captureScreen(): Promise<ImageBitmap>`: `domToCanvas(document.body, { width: innerWidth, height: innerHeight, scale: Math.min(devicePixelRatio, 1.5), style: { transform: \`translateY(${-scrollY}px)\` } })`, then `createImageBitmap(canvas, { imageOrientation: "flipY" })`. Confirm the option names with ctx7 (`modern-screenshot` "domToCanvas options width height style scale") before writing.
  - `cache: Map<string, ImageBitmap>`, keyed `` `${sectionId}@${innerWidth}x${innerHeight}` ``
  - `remember(id: string, bmp: ImageBitmap): void`: closes any bitmap it replaces
  - `cached(id: string): ImageBitmap | undefined`
  - `titleCard(s: Section): Promise<ImageBitmap>`: a viewport-sized 2D canvas in the society palette: label in Playfair italic, `CHAPTER nn` tag, and the reference's grid at 5% (copy its `grid`/`tag` look). Always `.close()`'d by the caller after the flight.
  - `invalidateAll(): void`: closes and clears everything
  - `keepOnly(ids: string[]): void`: closes the rest

- [ ] **Step 1: Install pinned**: `npm install --save-exact modern-screenshot`. Expected: `package.json` shows the version with no `^`.
- [ ] **Step 2: Make the WebGL scenes readable**: add `preserveDrawingBuffer: true` to both `WebGLRenderer` constructor options. Expected: `npm run build` passes.
- [ ] **Step 3: Implement `capture.ts`** to the interfaces above.
- [ ] **Step 4: Smoke-test in the browser**: `npm run dev`. On `/sub-clubs/writers-guild`, in the console, run `(await import("/src/components/fly/capture.ts")).captureScreen().then(b => console.log(b.width, b.height))`. Expected: `innerWidth*scale innerHeight*scale` and no `SecurityError` (taint). Repeat on `/` (garden canvas) and `/sub-clubs/quizzers-circuit`. Real pixel checks come in Task 7.
- [ ] **Step 5: Commit**: `git add package.json package-lock.json src/components/fly/capture.ts src/features/writers/scene.ts src/features/quizzers/PosterTunnel.tsx && git commit -m "feat(fly): screen capture, cache, title cards"`

---

### Task 4: Stage and chrome renderers

**Files:**
- Create: `src/components/fly/stage.ts`, `src/components/fly/chrome.ts`

**Interfaces:**
- Consumes: `math.ts` and `VERT`/`FRAG` (Task 2), `Section` (Task 1).
- Produces:
  - `type Tile = { index: number; bitmap: ImageBitmap }`: tile `i` covers page px `[index*innerHeight, (index+1)*innerHeight]`
  - `createStage(canvas: HTMLCanvasElement): { setTiles(t: Tile[]): void; frame(scroll: number, morph: number): void; setLowPower(): void; dispose(): void }`
    - Renderer `{ canvas, antialias: true, alpha: true }`, clear alpha 0, pixel ratio `min(dpr, 2)`, `outputColorSpace = SRGBColorSpace`. The bg chrome canvas sits **behind** it and paints the void `#070606`, so the pair is opaque.
    - Per tile: `BufferGeometry` with 2 columns × 200 rows along `aPy`, a `ShaderMaterial` (`DoubleSide`), and a texture from the bitmap (`colorSpace = SRGBColorSpace`, `anisotropy = capabilities.getMaxAnisotropy()`, mipmaps on, `LinearMipmapLinearFilter`).
    - `frame` sets uniforms and the camera from `cameraAt(morph, D)` with `fovFor(aspect)`, then renders. `setTiles` disposes the previous tiles' geometry, material and texture.
    - `setLowPower()` → `setPixelRatio(1)`.
  - `drawChrome(ctx: CanvasRenderingContext2D, v: { w: number; h: number; dpr: number; scroll: number; morph: number; camera: THREE.PerspectiveCamera; sections: Section[]; tm: number }): void`. Ports the reference's `drawBG`. Void `#070606` is drawn at full alpha. Everything else is drawn at `globalAlpha = morph`: rings on `y=−0.35` centred `(0,−0.35,−1.2)`, radii `ringRadii()`, stroke `rgba(245,241,234, .26−i*.03)`, ticks every `.12` rad at `.1`, `rot = scroll/UPX*0.06`; rails at `x=±HW*1.06` `.18`; depth ticks every 500 px (`HW*1.01→1.06`, number at `HW*1.14`, 10 px Montserrat `.4`); a label per section at tile top `s` (`HW*1.25`, 12 px `.75`) and `CH nn` / `·` at `−HW*1.2` (`.4`); top fade `rgba(7,6,6,.85)`→0 over 50% height.

- [ ] **Step 1: Implement `stage.ts` and `chrome.ts`.**
- [ ] **Step 2: Build a manual fixture**: add a temporary dev route (in the existing `/kit` DEV block, `src/main.tsx`) that mounts both canvases with 7 `titleCard`s and binds the wheel to `scroll`, plus a slider to `morph`. Expected at `morph=1`, side by side with `reff/CLS 3D scroll world.html` at the same window size: same C shape, camera angle, rings and rails, and no gaps between tiles. At `morph=0` the screen shows exactly one title card, edge to edge.
- [ ] **Step 3: Remove the fixture route** (it was only for Step 2). `npm run build` → passes.
- [ ] **Step 4: Commit**: `git add src/components/fly/stage.ts src/components/fly/chrome.ts && git commit -m "feat(fly): strip renderer and background chrome"`

---

### Task 5: Provider: blocker, state machine, timeline

**Files:**
- Create: `src/components/fly/FlythroughProvider.tsx`, `src/components/fly/fly.module.css`
- Modify: `src/Layout.tsx`

**Interfaces:**
- Consumes: Tasks 1–4; `loadGsap()` from `@/lib/gsap`; `lenis`, `pauseScroll`, `resumeScroll`, `resetScroll` from `@/lib/smooth`; `useBlocker`, `useLocation`, `useNavigate` from `react-router`.
- Produces:
  - `default function FlythroughProvider({ children }: { children: ReactNode })`
  - `useLanded(): boolean`: false from the moment a flight's target mounts until the swap out; true otherwise (also true with no flight, or under a fallback)
  - `useFlying(): boolean`: for `Layout`
  - `window` event `fly:landed` with `detail: { id: string }`
  - DOM hooks for the e2e: `[data-fly=stage]` (wrapper of both canvases), `[data-fly=hud]`, `[data-fly=list]`, and in DEV `window.__fly = { state(): string; freeze(at: "start" | "end"): void; release(): void; textures(): number }`. `freeze` arms the next flight to pause at t=0 or 1 frame before the swap out; `textures` returns `renderer.info.memory.textures`

**Behaviour (decisions the implementer can't make alone):**
- `canFly = !matchMedia("(prefers-reduced-motion: reduce)").matches && !!document.createElement("canvas").getContext("webgl2")`, evaluated once.
- The blocker function blocks when `state !== "idle"`, storing `nextLocation.pathname` as `pending` (last wins), **or** when `canFly && flightDistance(cur, next) !== null`. Otherwise it lets the navigation through.
- Flight (when `blocker.state === "blocked"` and the state is idle):
  1. `capturing`: race `captureScreen()` against 120 ms. On timeout use `cached(fromId)`. If neither is ready by 400 ms, `blocker.proceed()` with no flight.
  2. Build tiles for `min(from,to)−1 … max(from,to)+1` (clamped): `from` = the fresh capture, others = `cached(id) ?? titleCard(s)`. Freeze the sizes (`innerWidth`, `innerHeight`, aspect). Show the stage at `frame(fromIndex*VH, 0)`, then set `inert` on the content wrapper and call `pauseScroll()`.
  3. `blocker.proceed()`. `useLanded()` is now false, so the target holds its intro. Start the timeline (a single `gsap.timeline()`): `morph 0→1` over `tilt`, `power3.inOut`; HUD up with `LOCATING…`. At `tilt − overlap`: `scroll fromIndex*VH → toIndex*VH` over `slideSeconds(d)`, `power2.inOut`; HUD reads `TARGET: LABEL`. At slide end − overlap: `tl.addPause()`, then flatten `morph 1→0` over `flatten`, `power3.inOut`; HUD down. `onUpdate` calls `stage.frame` and `drawChrome`, and moves the list marker to `round(scroll/VH)`. The render loop runs only while the timeline is active.
  4. In parallel: after the new location renders (an effect on `location.pathname`), `resetScroll()`, `await document.fonts.ready`, decode all `img` in `#main` (`img.decode().catch(()=>{})`), wait two rAFs, then `captureScreen()` → swap the target tile's bitmap → `tl.resume()`. If 400 ms pass after the pause is reached, resume with the title card. Mark the flight `degraded`: its swap out fades the stage opacity to 0 over 150 ms instead of cutting.
  5. Swap out on complete: hide the stage, remove `inert`, `resumeScroll()`, `useLanded()` → true, dispatch `fly:landed`, `remember(toId, targetBitmap)`, `keepOnly([to−1, to, to+1])`, close the title cards, `stage.setTiles([])`, state `idle`. If `pending` is set, `navigate(pending)`. This re-enters the blocker as a fresh flight from the landed page.
- Keys (window `keydown`, ignored when not idle, when the target is in `input, textarea, [contenteditable]`, or when modified): `PageDown` with `scrollY + innerHeight >= scrollHeight − 2` → `navigate(SECTIONS[i+1].path)`; `PageUp` with `scrollY <= 2` → `[i−1]`. `preventDefault` only then.
- FPS guard: 10 consecutive frames with `dt > 25 ms` → `stage.setLowPower()` (once per flight).
- Idle capture: after first load and after each landing, `requestIdleCallback` (fallback `setTimeout 200`) → `remember(currentId, await captureScreen())` when the current route is registered. Window `resize` → debounce 400 ms → `invalidateAll()`, but only when idle. A resize mid-flight sets a flag and invalidates after landing.
- StrictMode: create the stage in an effect and dispose it in cleanup; kill the timeline in cleanup.
- Markup: `<div className="contents" inert={flying}>{children}</div>` plus a portal to `document.body` with `data-fly=stage` (bg canvas, GL canvas, `position:fixed; inset:0; z-index:50; pointer-events:none; visibility:hidden` at rest), the HUD and the list (the reference's `#nav` look: 5 px dots, active = 14 px `#c8283c` bar).
- `Layout`: wrap everything in `<FlythroughProvider>`. While `useFlying()` is true, the `motion.main` uses `initial={false}` and `exit={{ opacity: 1, transition: { duration: 0 } }}`, so the target mounts immediately and fully opaque.

- [ ] **Step 1: Implement the provider, its CSS, and the `Layout` change.**
- [ ] **Step 2: Type-check**: `npx tsc --noEmit` → no errors.
- [ ] **Step 3: Try it by hand**: `npm run dev`. Dock Home → Editorial: the page tilts, the strip shows every page between as title cards or last-visit snapshots, the HUD reads `TARGET: EDITORIAL`, and it lands on `/editorial-board`. Browser back flies back to Home.
- [ ] **Step 4: Commit**: `git add src/components/fly/FlythroughProvider.tsx src/components/fly/fly.module.css src/Layout.tsx && git commit -m "feat(fly): route flythrough provider and timeline"`

---

### Task 6: Behaviour e2e

**Files:**
- Create: `scripts/fly.e2e.mjs` (same harness shape as `scripts/club-scroll.e2e.mjs`: `open(path, {width, height, reduced})`, collects console errors)

**Interfaces:**
- Consumes: the DOM hooks and `window.__fly` from Task 5.

- [ ] **Step 1: Write the checks.** Each one fails the run with a named assertion.
  - `nav`: on `/` at 1440×900, click the dock's `EDITORIAL BOARD`. Within 200 ms `[data-fly=stage]` is visible and `__fly.state() !== "idle"`. While travelling, `[data-fly=hud]` text is `TARGET: EDITORIAL`. Within 4 s the stage is hidden, the path is `/editorial-board`, and `scrollY === 0`. No console errors.
  - `back`: after `nav`, `page.goBack()` → the stage shows, and it lands on `/`.
  - `phone`: at 375×812, open the phone menu and choose a club → it flies.
  - `wheel`: on `/`, `mouse.wheel(0, 2000)` → the stage never shows, and `scrollY > 0`.
  - `keys`: on `/editorial-board`, `End`, then `PageDown` → it flies to `/join`. On `/` at the top, `ArrowDown` → no flight.
  - `queue`: on `/`, click the dock's Editorial, then at 300 ms `page.goBack()`, then at 400 ms click Sub-clubs → Writers' Guild in the dock (in-app navigation only; `page.goto` reloads the page and skips the blocker). The end state is the last click's path after two flights, never a stuck `inert` (`document.querySelector("[inert]") === null` once idle).
  - `plain`: `/` → `/sub-clubs` and `/sub-clubs/quizzers-circuit` → `/sub-clubs/quizzers-circuit/about` → the stage never shows.
  - `reduced`: `reducedMotion: "reduce"` → the stage never shows; the navigation still completes.
  - `nowebgl`: launch with `args: ["--disable-webgl", "--disable-webgl2"]` → the stage never shows; the navigation completes.
  - `slow-target`: CDP `Network.emulateNetworkConditions` latency 800 ms, flight `/` → `/sub-clubs/writers-guild` (a lazy chunk). It lands within 4 s, and the stage's computed opacity passes through a value below 1 (the degraded fade).
  - `resize`: mid-flight `page.setViewportSize({ width: 1024, height: 768 })` → it lands; the canvas `width` attribute during the flight never changes.
  - `strict`: 5 flights back and forth → `renderer.info.memory.textures` (exposed in DEV as `__fly.textures()`) is 0 when idle.
- [ ] **Step 2: Run them**: `npm run dev` in the background, then `node --experimental-strip-types scripts/fly.e2e.mjs`. Expected: every check prints `ok`. Fix the provider (not the test) for any failure, through superpowers:systematic-debugging.
- [ ] **Step 3: Commit**: `git add scripts/fly.e2e.mjs src/components/fly && git commit -m "test(fly): behaviour e2e"`

---

### Task 7: Seamless first and last frames (entrance gating)

**Files:**
- Modify: `scripts/fly.e2e.mjs` (add pixel checks), `src/sections/home/Hero.tsx`, `src/components/improv-hero/ImprovHero.tsx`, `src/features/writers/Intro.tsx`, `src/features/quizzers/PosterTunnel.tsx`, plus any other file the last-frame check names
- Uses `sharp` (already a dev dependency) for the diff.

**Interfaces:**
- Consumes: `useLanded()` (Task 5), `__fly.freeze(at)`, `__fly.release()`.

- [ ] **Step 1: Write the pixel checks** (at 1440×900, `deviceScaleFactor: 1`): `diff(a, b)` = the share of pixels whose max channel delta is > 24, from `sharp(buf).raw()`.
  - `first-frame`: on each registered route, after `fly:landed` or load + 2 s, take screenshot A. Arm `__fly.freeze("start")`, then start a flight to a neighbour. Take screenshot B. Assert `diff(A, B) < 0.005`.
  - `last-frame`: for each registered target, arm `__fly.freeze("end")`, which pauses the timeline 1 frame before the swap out. Take B. Release, wait for `fly:landed`, then immediately take A. Assert `diff(A, B) < 0.005`.
- [ ] **Step 2: Run them and confirm `last-frame` fails** on `/` (the garden has grown under the cover) and on at least one club route.
- [ ] **Step 3: Gate each failing intro**: the intro starts in an effect that depends on `useLanded()` and returns early while it is false. On Home: `mountGarden` waits; the canvas stays at its first frame. ImprovHero: start its intro phase on landed. Writers' `Intro`: start on landed. PosterTunnel: its intro `t0` starts on landed; render loops may run, but time-driven intro progress must not advance. Re-run after each fix; follow any further file the check names.
- [ ] **Step 4: Run every check**: `node --experimental-strip-types scripts/fly.e2e.mjs` plus the two `.check.mjs` files → all `ok`. `npm run build` → passes.
- [ ] **Step 5: Commit**: `git add scripts/fly.e2e.mjs src/sections/home/Hero.tsx src/components/improv-hero/ImprovHero.tsx src/features/writers/Intro.tsx src/features/quizzers/PosterTunnel.tsx && git commit -m "feat(fly): seamless landing; intros wait for the flight"`

---

## Spec acceptance → where it's proven

| Spec §10 item | Proven by |
|---|---|
| Unchanged and interactive at rest; stage not rendering | Task 6 `wheel`, `plain`; the render loop runs only during the timeline (Task 5) |
| First and last frames pixel-match | Task 7 `first-frame`, `last-frame` |
| Same C shape, no gaps | Task 4 Step 2 (side by side with the reference) |
| Skipping shows every page between | Task 5 tile range; Task 5 Step 3 by eye; Task 6 `nav` (Home→Editorial, d=5) |
| HUD `TARGET: <LABEL>`, exact spellings | Task 1 labels; Task 6 `nav` |
| Canvas content and club sections not blank or tainted | Task 3 Step 4; Task 7 `first-frame` on `/`, Writers, Quizzers, Improv |
| Nav, back/forward, keys trigger; the wheel doesn't | Task 6 `nav`, `back`, `phone`, `keys`, `wheel` |
| 60 fps, no stuck blur, no jump or layout shift | No blur; FPS guard (Task 5); `scrollY===0` and the pixel match on landing |
| Reduced motion and no-WebGL fallbacks | Task 6 `reduced`, `nowebgl` |
| No console errors; StrictMode cleanup | Every e2e collects errors; Task 6 `strict` |
