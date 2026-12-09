# "Inside the club" Scroll Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One data-fed `<ClubScroll club={…} />` section (three numbered chapters plus a dark CTA slab, scrolled inside a pinned paper card) on all four sub-club pages.

**Architecture:** Pure scroll maths in `engine.ts` (no DOM, checked with node). A hook `useClubScroll.ts` runs it on GSAP's ticker inside the repo's `useGsap` and writes transforms through refs; React renders static markup once and re-renders only when the active dot changes. The pin follows the repo's existing pattern (`features/writers/Stage.tsx`): a tall section with a `position: sticky` frame and one ScrollTrigger reading progress. It does not use ScrollTrigger `pin`.

**Tech Stack:** Vite 8, React 19, React Router 8, TypeScript, GSAP 3.15 + ScrollTrigger (loaded lazily via `src/lib/gsap.ts`), Lenis (`src/lib/smooth.ts`), CSS Modules, Playwright (already a devDependency) for browser checks.

**Spec:** `CLS club scroll section prompt.md` (repo root). Read it alongside this plan; copy in its §5 is used verbatim.

## Where the repo differs from the brief (decided here, report these at the end)

| Brief says | Repo reality | Decision |
|---|---|---|
| Next.js App Router, `next/font` | Vite + React Router; fonts via `<link>` in `index.html` | Add `Lora` to the existing Google Fonts link; stack `"Lora", Georgia, serif`. Handlee is already loaded. |
| `/content/clubs/…`, `/components/club-scroll/…` | Source lives under `src/`; `src/content/clubs.ts` already exists (7 importers of `@/content/clubs`) | `git mv src/content/clubs.ts src/content/clubs/index.ts` (importers unchanged), add the new files beside it. Components in `src/components/club-scroll/`. |
| Slugs `writers`/`quizzers`/`debaters`/`improv` | Routes are `/sub-clubs/writers-guild`, `quizzers-circuit`, `house-of-debaters`, `order-of-improv` | `Club.slug` uses the repo slugs; links are `/sub-clubs/${slug}`. |
| ScrollTrigger `pin: true` | Repo pins with sticky frames; `motion.main` carries a transform, which breaks `position: fixed` pins | Sticky frame, section height = frame height + `MAX`, ScrollTrigger `start "top top" end "bottom bottom"`. Scroll px map 1:1 to virtual px. |
| Wheel `preventDefault` rules | Native scroll (through Lenis) drives everything | No wheel listener at all, so nothing can trap. |
| `/join` | No such route | Add `{ path: "/join", lazy: stub("Join CLS") }` in `src/main.tsx`. |
| Quizzers page: section "below the hero" | `/sub-clubs/quizzers-circuit` is a fullscreen fixed WebGL tunnel | Put it on `/sub-clubs/quizzers-circuit/about` (`QuizzersAbout.tsx`), after the description. |
| Debaters and improv "already have a hero" | Both are `Stub.tsx` placeholders | Render `<ClubScroll>` under the stub heading when the slug has data. |
| Numeral offset `96` | The header band (top bar and eyebrow) is taller than 96px, so a 96px numeral would overlap the eyebrow | `NUM_TOP` = the header band height, read from CSS var `--head` (desktop 136px, mobile 112px). Formula otherwise as spec. |
| Light `--mut:#7d786e` | 3.5:1 on `#e9e6df`, which fails the 4.5:1 acceptance rule for the second paragraph | Light `--mut:#5f5b53` (5.4:1). Dark `--mut` passes (5.8:1) and is kept. |
| Slab text "paper-coloured" | In dark tokens `--bg` is dark, so it would vanish on the slab | Slab text and the CTA background use the fixed `#e9e6df`; CTA text `#171614`; hover `#6b1f2a` with `#e9e6df` text. |
| Dark/Light toggle | The site has a global theme in `src/lib/theme.ts` | The section toggle is local state that sets `data-theme` on the section root only. Default `"light"`. |

## Global Constraints

- Copy comes only from `src/content/clubs/*.ts`; no strings in components except UI chrome ("SCROLL", "Join", "Go to chapter N", "Dark"/"Light", "Section progress").
- No exclamation marks in any copy.
- Tokens: light `--bg:#e9e6df; --ink:#171614; --mut:#5f5b53; --line:#bdb8ac; --acc:#6b1f2a; --slab:#141312`; dark `--bg:#1c1b19; --ink:#ece8df; --mut:#9a9587; --line:#3a3833; --acc:#d08a94; --slab:#0c0c0b`.
- Card: border 1px `var(--line)`, radius 24px, overflow hidden, max-width 1280px, height `clamp(480px, calc(100svh - 96px), 760px)`.
- `HC = round(H * 1.7)`, `top[i] = i * HC`, `MAX = 3 * HC`; lerp `min(1, dt * 8)`; blur `min(5, |vel/H| * 26)` px; snap after 220 ms idle within `0.22 * H`, duration 0.6, power2.out; active dot at `cur + 0.4H`.
- Breakpoint: mobile is `max-width: 767px`.
- No new dependencies.
- Branch `club-scroll`. The working tree has unrelated uncommitted changes, so stage only the files each task lists.
- Checks follow the repo's pattern (`src/features/writers/timeline.check.mjs`): plain `node` scripts with `node:assert/strict`. Run `.ts` imports with `node --experimental-strip-types` (Node 24 is installed) and only on files whose imports are `import type` or relative `.ts`.

## Review Focus

1. **Route change while pinned** (Layout cross-fades `main`; `resetScroll` jumps to top): the ticker and ScrollTrigger must die with the component, with no console errors after navigating away mid-section. Test in Task 4 (Step 1, item 7).
2. **Resize or rotate mid-section:** after a resize at chapter 2, chapter 2 must still be active (H, HC, MAX and the section height are recomputed, then `ScrollTrigger.refresh()`). Test in Task 4 (Step 1, item 8).
3. **Space or Enter on a focused button inside the section** (dot, CTA, toggle, top-bar link) must activate that control and must not jump a chapter. Test in Task 4 (Step 1, item 9).
4. **Handlee loading late or failing** changes the numeral height. Re-measure `numH` on `document.fonts.ready` and on resize, or the numeral overshoots its chapter. Test in Task 4 (Step 1, item 1, run after `document.fonts.ready` at three heights).
5. **Touch momentum:** a snap `scrollTo` while a finger is down or iOS momentum is running fights the user. Snap is gated on `!touching` (touchstart/touchend) as well as idle time. Manual check on a phone in Task 6.

---

### Task 1: Branch, baseline and club data

**Files:**
- Move: `src/content/clubs.ts` → `src/content/clubs/index.ts`
- Create: `src/content/clubs/types.ts`, `writers.ts`, `quizzers.ts`, `debaters.ts`, `improv.ts`, `clubs.check.mjs`
- Modify: `src/content/placeholders.ts:3` (comment path only)

**Interfaces:**
- Produces: `type Chapter = { n: "01"|"02"|"03"; title; cadence; body; body2; format; youGet }` (all `string` except `n`); `type Club = { slug: "writers-guild"|"quizzers-circuit"|"house-of-debaters"|"order-of-improv"; name; navLabel; eyebrow; chapters: [Chapter, Chapter, Chapter]; slab: { heading; cta; href } }`. Named exports `writers`, `quizzers`, `debaters`, `improv` (each `Club`) from their files; `CLUB_PAGES = [writers, quizzers, debaters, improv] as const` from `index.ts`, alongside the existing `CLUBS` unchanged.

- [ ] **Step 1: Branch and record the Lighthouse baseline**

Run: `git switch -c club-scroll`, then `npm run build && npx vite preview --port 4173` (background), then
`npx -y lighthouse http://localhost:4173/sub-clubs/writers-guild --only-categories=performance --quiet --chrome-flags="--headless" --output=json --output-path=C:/Users/Admin/AppData/Local/Temp/claude/s/732325456376/scratchpad/lh-before.json`.
Do the same for `/sub-clubs/quizzers-circuit/about`. Note both scores.

- [ ] **Step 2: Write the failing check** `src/content/clubs/clubs.check.mjs`

```js
// node --experimental-strip-types src/content/clubs/clubs.check.mjs
import assert from "node:assert/strict";
import { writers } from "./writers.ts";
import { quizzers } from "./quizzers.ts";
import { debaters } from "./debaters.ts";
import { improv } from "./improv.ts";

const all = [writers, quizzers, debaters, improv];
assert.deepEqual(all.map((c) => c.slug), ["writers-guild", "quizzers-circuit", "house-of-debaters", "order-of-improv"]);
assert.deepEqual(all.map((c) => c.navLabel), ["Writers", "Quizzers", "House", "Order"]);
for (const c of all) {
  assert.deepEqual(c.chapters.map((ch) => ch.n), ["01", "02", "03"], c.slug);
  assert.equal(c.slab.href, "/join");
  const strings = JSON.stringify(c).match(/"(?:[^"\\]|\\.)*"/g);
  for (const s of strings) assert.ok(!s.includes("!"), `no exclamation marks: ${s}`);
  for (const ch of c.chapters) for (const [k, v] of Object.entries(ch)) assert.ok(v.trim(), `${c.slug} ${ch.n} ${k} empty`);
}
assert.equal(writers.chapters[2].title, "Orivelle and the long form");
assert.equal(improv.slab.heading, "Step into the Order of Improv.");
console.log("clubs ok");
```

- [ ] **Step 3: Run it to confirm it fails**

Run: `node --experimental-strip-types src/content/clubs/clubs.check.mjs`
Expected: FAIL, `Cannot find module …/writers.ts`.

- [ ] **Step 4: Move and create the data**

`git mv src/content/clubs.ts src/content/clubs/index.ts`; append the `CLUB_PAGES` export and `export type { Club, Chapter } from "./types"`. Write `types.ts` from the Interfaces block. Write the four club files with `import type { Club } from "./types";` and copy spec §5 verbatim (names: `Writers' Guild`, `Quizzers' Circuit`, `House of Debaters`, `Order of Improv`). Update the path in the `placeholders.ts` comment.

- [ ] **Step 5: Run the check and the type-check**

Run: `node --experimental-strip-types src/content/clubs/clubs.check.mjs && npx tsc --noEmit`
Expected: `clubs ok`, and no tsc errors (the 7 `@/content/clubs` importers still resolve).

- [ ] **Step 6: Commit**

`git add src/content/clubs src/content/placeholders.ts && git commit -m "Club scroll: club data for the four sub-clubs"`

---

### Task 2: Scroll engine maths

**Files:**
- Create: `src/components/club-scroll/engine.ts`, `src/components/club-scroll/club-scroll.check.mjs`

**Interfaces:**
- Produces (all pure, from `engine.ts`):
  - `type Layout = { H: number; HC: number; tops: [number, number, number]; MAX: number; stops: [number, number, number, number] }`
  - `layout(H: number): Layout`
  - `lerpStep(cur: number, tgt: number, dt: number): number`, which returns `cur + (tgt - cur) * Math.min(1, dt * 8)`
  - `numeralPin(rel: number, HC: number, numH: number, numTop: number): number`, which returns `clamp(-rel, 0, HC - numH - numTop - 30)`
  - `blurPx(velNorm: number): number`
  - `fadeOpacity(rel: number, HC: number, H: number): number`, which returns `1 - 0.75 * min(1, |rel + HC/2 - H/2| / HC)`
  - `activeIndex(cur: number, L: Layout): 0 | 1 | 2`
  - `snapTarget(cur: number, L: Layout): number | null`, which returns the nearest stop when `1 <= |d| <= 0.22H`, else `null`
  - `stepTarget(cur: number, L: Layout, dir: 1 | -1 | "first" | "last"): number | null`, which returns `null` when there is nowhere to go (that is the pass-through to the page)
  - `contrast(hexA: string, hexB: string): number` (WCAG ratio, used by the check only)

- [ ] **Step 1: Write the failing check** `club-scroll.check.mjs`

```js
// node --experimental-strip-types src/components/club-scroll/club-scroll.check.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as E from "./engine.ts";

const L = E.layout(1000);
assert.deepEqual([L.HC, L.tops, L.MAX, L.stops], [1700, [0, 1700, 3400], 5100, [0, 1700, 3400, 5100]]);
assert.equal(E.layout(707).HC, 1202); // round(707 * 1.7)

assert.equal(E.numeralPin(100, 1700, 200, 136), 0);
assert.equal(E.numeralPin(-500, 1700, 200, 136), 500);
assert.equal(E.numeralPin(-2000, 1700, 200, 136), 1334); // HC - numH - numTop - 30

assert.equal(E.blurPx(0), 0);
assert.ok(Math.abs(E.blurPx(0.1) - 2.6) < 1e-9);
assert.equal(E.blurPx(-1), 5);

const centred = 500 - 850; // chapter centre on card centre
assert.equal(E.fadeOpacity(centred, 1700, 1000), 1);
assert.ok(Math.abs(E.fadeOpacity(centred + 1700, 1700, 1000) - 0.25) < 1e-9);
assert.equal(E.fadeOpacity(centred + 5000, 1700, 1000), 0.25);

assert.equal(E.activeIndex(0, L), 0);
assert.equal(E.activeIndex(1299, L), 0);
assert.equal(E.activeIndex(1300, L), 1);
assert.equal(E.activeIndex(5100, L), 2);

assert.equal(E.snapTarget(1700 + 219, L), 1700);
assert.equal(E.snapTarget(1700 + 221, L), null);
assert.equal(E.snapTarget(1700, L), null);
assert.equal(E.snapTarget(4900, L), 5100);

assert.equal(E.stepTarget(0, L, 1), 1700);
assert.equal(E.stepTarget(1800, L, -1), 1700);
assert.equal(E.stepTarget(5100, L, 1), null);
assert.equal(E.stepTarget(0, L, -1), null);
assert.equal(E.stepTarget(2000, L, "first"), 0);
assert.equal(E.stepTarget(0, L, "last"), 5100);
assert.equal(E.stepTarget(5100, L, "last"), null);

assert.ok(Math.abs(E.lerpStep(0, 100, 1 / 60) - 100 * (8 / 60)) < 1e-9);
assert.equal(E.lerpStep(0, 100, 1), 100);

// Body text contrast >= 4.5 in both themes, read from the stylesheet.
const css = readFileSync(new URL("./club-scroll.module.css", import.meta.url), "utf8");
const tok = (block) => Object.fromEntries([...block.matchAll(/--(\w+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const [light, dark] = [...css.matchAll(/\.root(?:\[data-theme="dark"\])?\s*\{([^}]*)\}/g)].map((m) => tok(m[1]));
for (const t of [light, dark]) for (const fg of ["ink", "mut", "acc"]) assert.ok(E.contrast(t[fg], t.bg) >= 4.5, `${fg} on bg: ${E.contrast(t[fg], t.bg)}`);
console.log("club-scroll ok");
```

The contrast part reads the CSS file from Task 3. Until then, stub `club-scroll.module.css` with only the two token blocks (`.root{…}` and `.root[data-theme="dark"]{…}`) from Global Constraints.

- [ ] **Step 2: Run it to confirm it fails**

Run: `node --experimental-strip-types src/components/club-scroll/club-scroll.check.mjs`
Expected: FAIL, `Cannot find module …/engine.ts`.

- [ ] **Step 3: Implement `engine.ts`** with the signatures above. In `activeIndex`, the index is the last `i` with `tops[i] <= cur + 0.4H`, clamped to 0..2. In `stepTarget`, `1` returns the first stop `> cur + 1`, `-1` returns the last stop `< cur - 1`, and `"first"`/`"last"` return `0`/`MAX` unless already within 1px.

- [ ] **Step 4: Run the check**

Expected: `club-scroll ok`.

- [ ] **Step 5: Commit** `engine.ts`, `club-scroll.check.mjs` and the token stub CSS.

---

### Task 3: Static section, wired into the four pages

Markup and CSS only. With no engine running, the card must show chapter 1 and the header exactly as it will once the engine starts, so nothing shifts when GSAP loads.

**Files:**
- Create: `src/components/club-scroll/ClubScroll.tsx`, `ChapterBlock.tsx`, `TopBar.tsx`, `Dots.tsx`, `Slab.tsx`, `ThemeToggle.tsx`; fill `club-scroll.module.css`
- Create: `scripts/club-scroll.e2e.mjs`
- Modify: `index.html:18` (add `&family=Lora:ital,wght@0,400;0,600;1,400` to the font link), `src/main.tsx` (add `/join` stub route), `src/features/writers/WritersGuild.tsx` (after the hidden list `div`), `src/features/quizzers/QuizzersAbout.tsx` (after the `C.description` section), `src/pages/Stub.tsx` (under the paragraph: `{page && <ClubScroll club={page} />}` with `page = CLUB_PAGES.find(c => c.slug === slug)`)

**Interfaces:**
- Consumes: `Club`, `CLUB_PAGES` (Task 1).
- Produces: `export default function ClubScroll({ club }: { club: Club })`. The DOM hooks Task 4 needs, as `data-cs` attributes (on the single elements unless noted): `section`, `frame` (sticky), `card`, `chapter` (×3, also `data-i`), `numeral` (×3), `cols` (×3, the B+C wrapper that gets blur), `fade` (×6, the cadence label and body2), `slab`, `cue`, `slider` (`<input type="range" min=0 max=1000>`). `Dots` takes `{ active: number; onGo: (i: number) => void }`. `ClubScroll` holds `const [active, setActive]` and `const [theme, setTheme]` and passes `onGo` through to the hook in Task 4 (no-op for now).

- [ ] **Step 1: Write the failing browser check** `scripts/club-scroll.e2e.mjs`

Plain Playwright (`import { chromium } from "playwright"`), `BASE = process.env.BASE ?? "http://localhost:5173"`. For each path in `["/sub-clubs/writers-guild", "/sub-clubs/quizzers-circuit/about", "/sub-clubs/house-of-debaters", "/sub-clubs/order-of-improv"]`, it collects `console` errors and `pageerror`s, then asserts:
- `[data-cs=section]` exists, contains the club's `slab.heading`, and shows the club's eyebrow and three titles (import the club files the same way `clubs.check.mjs` does).
- At widths 375, 768 and 1440 (height 900): `document.documentElement.scrollWidth <= innerWidth`.
- The current club's top-bar label has `aria-current="page"`, and the other three are links to `/sub-clubs/<slug>`.
- With `reducedMotion: "reduce"` on the context: `[data-cs=frame]` has computed `position` `static`, and all three chapters and the slab are visible in document flow (their bounding tops increase in order).
- No console errors.

Print `e2e ok` at the end. If Chromium is missing, run `npx playwright install chromium`.

- [ ] **Step 2: Run it to confirm it fails**

Run: `npm run dev` (background), then `node scripts/club-scroll.e2e.mjs`
Expected: FAIL, `[data-cs=section]` not found.

- [ ] **Step 3: Build the markup and CSS**

Layout decisions the spec leaves open:
- The section is `.root` (tokens) with class-driven `height: calc(100svh + 5.1 * var(--card-h))` and `--card-h: clamp(480px, calc(100svh - 96px), 760px)`. The frame is `position: sticky; top: 0; height: 100svh; padding: 24px 28px` (16px on mobile). The card is centred with `height: var(--card-h)`, and below it sits a 48px row with the slider (left, flex 1) and the toggle (right).
- Card internals are absolute layers. The rail is 90px wide (44px on mobile): a ring 52px, 2.5px `var(--ink)` border, at top 24, centred in the rail (28px on mobile), and a 1px rule at `left: 90px` the full height. The header band is `height: var(--head)` (136px desktop, 112px mobile), `z-index: 2`, `background: var(--bg)`, holding the top-bar box (1px border, labels `01 Writers` … in Handlee, current label with a 3px ink underline, `Join` plus a 40px `var(--slab)` circle with a `→` linking to `/join`) and the eyebrow (small caps, `letter-spacing: .14em`, `var(--mut)`). Dots sit at the right edge, vertically centred, 10px circles, active `var(--acc)`, else `var(--line)`, as `<button aria-label="Go to chapter N" aria-current>` with a 44px hit area. The cue "SCROLL" is bottom-left, small caps, `var(--mut)`.
- Each chapter is `position: absolute; inset: 0 0 auto 90px; height: 170%` (of the card) with initial `transform: translateY(calc(var(--i) * 100%))`. That equals `i * HC` before the engine runs, so nothing shifts. Inside is a 12-column grid with a 24px gap: the numeral spans columns 1–3, B spans 4–7, C spans 8–12. A 6px `var(--ink)` rule spans 4–13 at `top: var(--head)`, and B/C get `padding-top: calc(var(--head) + 24px)`. The numeral is Handlee, `font-size: max(160px, 22vw)`, line-height .8, `position: absolute; top: var(--head)`. Title: Handlee, 700, 38px, 2-line clamp. Cadence: `var(--acc)`. Body: Lora 22px/1.55. Body2: `var(--mut)`, pushed to the bottom with `margin-top: auto` (C is a flex column whose height is the chapter's minus `--head` and 30px). `format`/`youGet` are a `<dl>` under body2 in `t-caption` size, visually shown on `:hover`/`:focus-within` of the chapter (always present for screen readers).
- Mobile (`max-width: 767px`): one column; numeral `30vw` with `background: var(--bg); z-index: 1` so text slides under it; body 18px; slider hidden.
- The slab is `position: absolute; inset: 0; z-index: 3; background: var(--slab); transform: translateY(510%)` (= `MAX`). It holds the heading in Handlee `clamp(40px, 6vw, 88px)` in `#e9e6df` and the CTA as a `<Link>` styled per the decision table.
- `@media (prefers-reduced-motion: reduce)`: the section height becomes `auto`, the frame `position: static; height: auto`, the card `height: auto`, chapters and slab `position: relative; inset: auto; height: auto; transform: none`, the numeral `position: static`. Dots, cue and slider are hidden.
- The slider is a native range input: thin 2px `var(--line)` track and a 14px `var(--ink)` thumb (style `::-webkit-slider-*` and `::-moz-range-*`), `aria-label="Section progress"`.
- `ThemeToggle` follows `src/components/ThemeToggle.tsx` (the label shows the theme it switches to), but it calls `onToggle` instead of `setTheme` from `@/lib/theme`.

- [ ] **Step 4: Run the checks**

Run: `node scripts/club-scroll.e2e.mjs && node --experimental-strip-types src/components/club-scroll/club-scroll.check.mjs && npx tsc --noEmit`
Expected: `e2e ok`, `club-scroll ok`, no tsc errors. Then look at all four pages at 1440×900 and 375×812 in the browser against spec §2.

- [ ] **Step 5: Commit** the listed files.

---

### Task 4: The engine hook

**Files:**
- Create: `src/components/club-scroll/useClubScroll.ts`
- Modify: `src/lib/gsap.ts` (`useGsap`'s `setup` return type becomes `void | (() => void)`; the arrow already returns it into `gsap.context`, which calls a returned function on `revert()`), `ClubScroll.tsx` (call the hook)
- Modify: `scripts/club-scroll.e2e.mjs`

**Interfaces:**
- Consumes: everything in `engine.ts` (Task 2) and the `data-cs` hooks (Task 3); `useGsap` from `@/lib/gsap`; `lenis` from `@/lib/smooth`.
- Produces: `useClubScroll(root: RefObject<HTMLElement | null>, onActive: (i: number) => void): { go: (i: number) => void }`. `go(0..2)` scrolls to a chapter and `go(3)` to the slab. Under reduced motion `go` is a no-op and nothing runs.

- [ ] **Step 1: Extend the e2e check (failing)**

Add a `run(width, height)` pass on `/sub-clubs/writers-guild` for heights 700, 900 and 1200 at width 1440, plus 375×812. It scrolls with `page.mouse.wheel`, waits on `document.fonts.ready`, and samples via `page.evaluate` after each step:
1. **Sticky numeral:** for every sample, each `numeral`'s bottom ≤ its `chapter`'s bottom − 30, and while a chapter's top is above the card's top and its bottom is below the card's bottom, the numeral's top is ≥ the card top + `--head` − 1. (Numerals stay in view and inside their chapter.)
2. **Slab and release:** after wheeling to the end of the section, the slab's top equals the card's top (±2px). Further wheeling increases `scrollY` and brings the next element after the section into view.
3. **Not trapped (both ways):** from inside chapter 1, wheeling up decreases `scrollY` back past the section start.
4. **Keyboard:** with the section pinned at chapter 1, `ArrowDown` makes dot 2 `aria-current`. At the slab, `ArrowDown` increases `scrollY` beyond the section (pass-through).
5. **Snap:** stop 0.1H past chapter 2's start and wait 400ms; `scrollY` lands on its stop (±2). Stop 0.4H past and wait 400ms; `scrollY` does not move.
6. **Dots and slider:** clicking dot 3 makes dot 3 current. Setting the slider to 1000 brings the slab to the card top.
7. **Review Focus 1:** while pinned, click the nav "Home" link, wheel twice, and expect no console errors.
8. **Review Focus 2:** at chapter 2, resize the viewport from 1440×900 to 1024×700 and wait 300ms; dot 2 is still current.
9. **Review Focus 3:** focus the CTA or a dot and press `Space`; `scrollY` is unchanged by the key and the button activated (dot: its chapter becomes current).

- [ ] **Step 2: Run it to confirm it fails**

Expected: FAIL at the sticky-numeral or keyboard assertions (no engine yet).

- [ ] **Step 3: Implement `useClubScroll`**

Inside one `useGsap(root, ({ gsap, ScrollTrigger }, el) => { …; return cleanup })`:
- **measure()**: `H = card.clientHeight`, `L = layout(H)`, `numTop = parseFloat(getComputedStyle(card).getPropertyValue("--head"))`, `numH = numeral[0].offsetHeight`, `mobile = matchMedia("(max-width: 767px)").matches`. Set each chapter's height to `HC`px, then `section.style.height = frame.offsetHeight + L.MAX + "px"`, then `ScrollTrigger.refresh()`. It runs once, then from a `ResizeObserver` on the card and from `document.fonts.ready`.
- **One ScrollTrigger** `{ trigger: section, start: "top top", end: "bottom bottom", onUpdate: s => { tgt = s.progress * L.MAX; lastMove = now } }`, plus `gsap.delayedCall(0.65, () => ScrollTrigger.refresh())` as `Stage.tsx` does.
- **Visibility ScrollTrigger** `{ trigger: section, start: "top bottom", end: "bottom top", onToggle: s => s.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick) }`, plus one `render(0)` on setup.
- **tick(time, deltaMs)**: `dt = Math.min(deltaMs, 100) / 1000`; `cur = lerpStep(cur, tgt, dt)`; `vel = (cur - prev) / dt / H`; `render(vel)`; then snap: if `now - lastMove > 220 && !touching && !snapping`, take `t = snapTarget(cur, L)`; if not null, `scrollTo(t, 0.6)` and set `snapping` until Lenis `onComplete` (or 700ms without Lenis).
- **render(vel)**: for each chapter, `rel = tops[i] - cur`; set the chapter's `transform` to `translate3d(0, rel px, 0)`, the numeral's to `translateY(numeralPin(…)px)` (its CSS `top` already gives the `--head` offset), the `cols` filter to `blur(blurPx(vel)px)` only if not mobile and the value moved by more than 0.05 (write `none` below 0.1), and the two `fade` opacities to `fadeOpacity(rel, HC, H)`. The slab gets `translateY(MAX - cur)`; the slider `value = round(cur / MAX * 1000)`. Call `onActive(activeIndex(cur, L))` only when it changes, and hide the cue (`opacity: 0`) once `cur > 4`, permanently.
- **scrollTo(px, duration)**: `y = st.start + px`; `lenis ? lenis.scrollTo(y, { duration, easing: t => 1 - (1 - t) ** 2, onComplete }) : window.scrollTo({ top: y, behavior: "smooth" })`.
- **keydown on window**: return if `!(st.isActive || el.contains(document.activeElement))`, if any modifier key is held (Shift included, so Shift+Space stays native), or if `e.target` is inside `a, button, input, textarea, select, [contenteditable]`. Map ArrowDown/PageDown/Space to `1`, ArrowUp/PageUp to `-1`, Home to `"first"`, End to `"last"`; `t = stepTarget(cur, L, dir)`; if `t === null` return without `preventDefault` (pass-through), else `preventDefault()` and `scrollTo(t, 0.6)`.
- **Slider `input` event**: `scrollTo(value / 1000 * MAX, 0)` with Lenis `immediate: true`. `go(i)` = `scrollTo(L.stops[i], 0.6)`.
- **Touch**: `touching` is set on `touchstart` and cleared on `touchend`/`touchcancel` (passive listeners on the section).
- **Cleanup** (the function returned from setup): remove the ticker callback, the keydown/touch/slider listeners and the ResizeObserver. The ScrollTriggers and the delayed call die with the context.

- [ ] **Step 4: Run the checks**

Run: `node scripts/club-scroll.e2e.mjs && node --experimental-strip-types src/components/club-scroll/club-scroll.check.mjs && npx tsc --noEmit`
Expected: all ok.

- [ ] **Step 5: Commit** `useClubScroll.ts`, `ClubScroll.tsx`, `src/lib/gsap.ts`, `scripts/club-scroll.e2e.mjs`.

---

### Task 5: Full acceptance pass

**Files:**
- Modify: `scripts/club-scroll.e2e.mjs` (only if a gap shows up)

- [ ] **Step 1: Run every check against all four pages**

Parametrise Task 4's `run()` over the four paths. Run: `node scripts/club-scroll.e2e.mjs`
Expected: `e2e ok`, covering all of spec §7 except Lighthouse and the phone check.

- [ ] **Step 2: Dark theme pass**

Click the toggle on each page and screenshot `[data-cs=card]` at 1440×900 (scratchpad). Check by eye that the slab text and CTA are readable and that only the section changed (`<html data-theme>` is untouched; add the assertion to the e2e).

- [ ] **Step 3: Production build and Lighthouse after**

Run `npm run build`, restart preview, and repeat Task 1 Step 1's two Lighthouse runs to `lh-after.json`.
Expected: each score is within 3 points of its baseline. If not, check the extra Lora weights first (drop italic) and confirm the ticker is off when off-screen.

- [ ] **Step 4: Commit** any e2e additions.

---

### Task 6: Phone check and report

- [ ] **Step 1: Real touch device** (or Chrome DevTools touch emulation if no device). Flick through the section on `/sub-clubs/order-of-improv`. Momentum must never be yanked by a snap (Review Focus 5), the numeral band must cover text sliding under it, and leaving the section downward and upward must work.
- [ ] **Step 2: Report** to the user: what was built, the files changed (from `git diff --stat main`), the "Where the repo differs" table as the list of guesses, the Lighthouse before/after numbers, and how to run it (`npm run dev`, the page URLs, the two check commands).
