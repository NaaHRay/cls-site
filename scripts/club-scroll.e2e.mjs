// Browser checks for the "Inside the club" section. Needs the dev server (npm run dev).
// node --experimental-strip-types scripts/club-scroll.e2e.mjs        (BASE=http://localhost:5173 by default)
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { writers } from "../src/content/clubs/writers.ts";
import { quizzers } from "../src/content/clubs/quizzers.ts";
import { debaters } from "../src/content/clubs/debaters.ts";
import { improv } from "../src/content/clubs/improv.ts";

const BASE = process.env.BASE ?? "http://localhost:5173";
const PAGES = [
  ["/sub-clubs/writers-guild", writers],
  ["/sub-clubs/quizzers-circuit/about", quizzers],
  ["/sub-clubs/house-of-debaters", debaters],
  ["/sub-clubs/order-of-improv", improv],
];

const browser = await chromium.launch();

async function open(path, { width = 1440, height = 900, reduced = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-cs=section]");
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errors };
}

/** Scrolls a club's intro curtain away, as a visitor does once it has played (it covers the dock). No curtain: returns at once. */
async function passIntro(page) {
  // These pages mount their curtain once their chunk has loaded.
  if (/writers-guild|debaters|circuit\/about/.test(page.url())) await page.waitForSelector('[class*="_curtain_"]', { state: "attached", timeout: 5000 });
  const up = () => page.evaluate(() => [...document.querySelectorAll('[class*="_curtain_"]')].some((e) => !e.hidden));
  for (let i = 0; i < 160 && (await up()); i++) {
    await page.mouse.wheel(0, 10);
    await page.waitForTimeout(250);
  }
  assert.equal(await up(), false, "the intro curtain leaves on scroll");
}

async function staticChecks(path, club) {
  for (const width of [375, 768, 1440]) {
    const { ctx, page, errors } = await open(path, { width });
    const text = await page.locator("[data-cs=section]").textContent();
    for (const s of [club.eyebrow, club.slab.heading, club.slab.cta, ...club.chapters.map((c) => c.title)]) assert.ok(text.includes(s), `${path}: "${s}" missing`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `${path} @${width}: horizontal overflow ${overflow}px`);
    assert.equal(await page.locator('[data-cs=section] [aria-current="page"]').textContent(), `0${PAGES.findIndex((p) => p[1] === club) + 1} ${club.navLabel}`,`${path}: current label`);
    const bar = await page.locator("[data-cs=section] [aria-current='page']").locator("..").textContent();
    for (const [, other] of PAGES.filter((p) => p[1] !== club)) assert.ok(!bar.includes(other.navLabel), `${path}: top bar names only this club, found ${other.navLabel}`);
    assert.deepEqual(errors, [], `${path} @${width}: console errors`);
    await ctx.close();
  }
  const { ctx, page, errors } = await open(path, { reduced: true });
  assert.equal(await page.locator("[data-cs=frame]").evaluate((el) => getComputedStyle(el).position), "static", `${path}: reduced motion frame`);
  const tops = await page.locator("[data-cs=chapter], [data-cs=slab]").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  assert.equal(tops.length, club.chapters.length + 1);
  for (let i = 1; i < tops.length; i++) assert.ok(tops[i] > tops[i - 1] + 50, `${path}: reduced motion stacks in flow ${tops}`);
  assert.deepEqual(errors, [], `${path} reduced: console errors`);
  await ctx.close();
}

// Geometry of the section, all in viewport px except start (document px).
const geo = (page) =>
  page.evaluate(() => {
    const q = (s) => [...document.querySelectorAll(`[data-cs=${s}]`)].map((el) => el.getBoundingClientRect());
    const cardEl = document.querySelector("[data-cs=card]");
    const card = cardEl.getBoundingClientRect();
    const H = cardEl.clientHeight;
    return {
      start: document.querySelector("[data-cs=section]").getBoundingClientRect().top + scrollY,
      scrollY,
      card,
      H,
      HC: Math.round(q("chapter")[0].height),
      head: parseFloat(getComputedStyle(cardEl).getPropertyValue("--head")),
      chapters: q("chapter"),
      numerals: q("numeral"),
      slab: q("slab")[0],
      section: q("section")[0],
      active: [...document.querySelectorAll("[data-cs=section] [aria-label^='Go to chapter']")].findIndex((b) => b.hasAttribute("aria-current")),
    };
  });
// Jump the page; repeat while a Lenis glide from an earlier wheel is still landing.
const to = async (page, y) => {
  for (let i = 0; i < 20; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(100);
    if (Math.abs((await page.evaluate(() => scrollY)) - y) < 2) return;
  }
};
const wait = (page, ms = 900) => page.waitForTimeout(ms);
// Wait (up to 3 s) for the active dot to become i: glides and React renders finish on their own time.
const activeBecomes = async (page, i) => {
  for (let t = 0; t < 30; t++) {
    if ((await geo(page)).active === i) return;
    await page.waitForTimeout(100);
  }
};
const wheel = async (page, dy, n = 4) => {
  await page.mouse.move(400, 300);
  for (let i = 0; i < n; i++) {
    await page.mouse.wheel(0, dy);
    await wait(page, 120);
  }
  await wait(page, 900);
};

async function numeralChecks(path, width, height) {
  const { ctx, page, errors } = await open(path, { width, height });
  let g = await geo(page);
  const MAX = g.chapters.length * g.HC;
  for (let y = 0; y <= MAX; y += Math.round(g.H / 3)) {
    await to(page, g.start + y);
    await wait(page, 700);
    g = await geo(page);
    g.chapters.forEach((ch, i) => {
      const nu = g.numerals[i];
      assert.ok(nu.bottom <= ch.bottom - 29, `${width}x${height} y=${y} ch${i + 1}: numeral leaves its chapter (${nu.bottom} > ${ch.bottom - 30})`);
      const pinTop = g.card.top + g.head;
      if (ch.top <= g.card.top && ch.bottom - 30 - (pinTop + nu.height) > 2)
        assert.ok(Math.abs(nu.top - pinTop) <= 2, `${width}x${height} y=${y} ch${i + 1}: numeral not held (${nu.top} vs ${pinTop})`);
    });
  }
  assert.deepEqual(errors, [], `${path} ${width}x${height}: console errors`);
  await ctx.close();
}

async function engineChecks(path) {
  for (const [w, h] of [[1440, 700], [1440, 900], [1440, 1200], [375, 812]]) await numeralChecks(path, w, h);

  const { ctx, page, errors } = await open(path);
  await passIntro(page);
  let g = await geo(page);
  const MAX = g.chapters.length * g.HC;

  // Slab covers the card at the end, then the page carries on below.
  await to(page, g.start + MAX);
  await wait(page, 1500);
  g = await geo(page);
  assert.ok(Math.abs(g.slab.top - g.card.top) <= 2, `slab at card top (${g.slab.top} vs ${g.card.top})`);
  await wheel(page, 500);
  g = await geo(page);
  // Pages that end with the section can only reach their bottom; the others scroll on past it.
  const docMax = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  assert.ok(g.scrollY >= Math.min(g.start + MAX + 200, docMax - 2), `page continues after the slab (scrollY ${g.scrollY}, docMax ${docMax})`);

  // Not trapped going back up either.
  await to(page, g.start + 100);
  await wait(page);
  await wheel(page, -500);
  g = await geo(page);
  assert.ok(g.scrollY < g.start, `leaves upward (scrollY ${g.scrollY}, start ${g.start})`);

  // Keyboard: ArrowDown steps a chapter; at the slab it belongs to the page.
  await to(page, g.start + 10);
  await wait(page);
  await page.evaluate(() => document.activeElement?.blur());
  await activeBecomes(page, 0);
  await page.keyboard.press("ArrowDown");
  await activeBecomes(page, 1);
  g = await geo(page);
  assert.equal(g.active, 1, `ArrowDown goes to chapter 2 (scrollY-start ${g.scrollY - g.start}, HC ${g.HC})`);
  await to(page, g.start + MAX);
  await wait(page, 1500);
  // Registered after the section's listener, so it sees whether the section kept the key.
  await page.evaluate(() => addEventListener("keydown", (e) => (window.__kept = e.defaultPrevented), { once: true }));
  await page.keyboard.press("ArrowDown");
  await wait(page, 600);
  assert.equal(await page.evaluate(() => window.__kept), false, "ArrowDown at the slab is left to the page");

  // Snap: within 0.22H after idle settles on the stop; further away it stays put.
  await to(page, g.start + g.HC + Math.round(0.1 * g.H));
  await wait(page, 1600);
  g = await geo(page);
  assert.ok(Math.abs(g.scrollY - (g.start + g.HC)) <= 2, `snaps to chapter 2 (${g.scrollY - g.start} vs ${g.HC})`);
  const far = g.start + g.HC + Math.round(0.4 * g.H);
  await to(page, far);
  await wait(page, 1600);
  g = await geo(page);
  assert.ok(Math.abs(g.scrollY - far) <= 2, `no snap at 0.4H (${g.scrollY} vs ${far})`);

  // No blur on the text, even mid-glide.
  await page.locator("[aria-label='Go to chapter 1']").click();
  await wait(page, 150);
  const filters = await page.evaluate(() => [...document.querySelectorAll("[data-cs=chapter] *")].map((el) => getComputedStyle(el).filter).filter((f) => f !== "none"));
  assert.deepEqual(filters, [], "no blur while scrolling");
  await wait(page, 1200);

  // Dots.
  await page.locator("[aria-label='Go to chapter 3']").click();
  await wait(page, 1500);
  g = await geo(page);
  assert.equal(g.active, 2, "dot 3 goes to chapter 3");
  assert.equal(await page.locator("[data-cs=slider]").count(), 0, "no progress bar along the bottom");

  // Review Focus 3: Space on a focused dot presses the dot, it does not step a chapter.
  await to(page, g.start + 10);
  await wait(page, 1200);
  await activeBecomes(page, 0);
  await page.locator("[aria-label='Go to chapter 3']").focus();
  await page.keyboard.press("Space");
  await activeBecomes(page, 2);
  g = await geo(page);
  assert.equal(g.active, 2, `Space on dot 3 activates dot 3 (scrollY-start ${g.scrollY - g.start}, HC ${g.HC})`);

  // Review Focus 2: resize at chapter 2 keeps chapter 2.
  await to(page, g.start + g.HC);
  await wait(page, 1200);
  await page.setViewportSize({ width: 1024, height: 700 });
  await wait(page, 1200);
  g = await geo(page);
  assert.equal(g.active, 1, "chapter 2 still active after resize");

  assert.equal(await page.locator("[data-cs=section] button[aria-label^='Switch this section']").count(), 0, "no theme toggle in the section");

  // Review Focus 1: leave the page while pinned; nothing keeps running.
  await page.getByRole("link", { name: "Home" }).first().click();
  await wait(page, 1500);
  await wheel(page, 400, 2);
  assert.deepEqual(errors, [], `${path} engine: console errors`);
  await ctx.close();
}

// What each club page says besides the scroll section, the spellings, and the always-visible meta lines.
async function contentChecks(path, club) {
  const { ctx, page, errors } = await open(path);
  const body = await page.locator("body").innerText();
  // No club page has an info block: the intro runs straight into the scroll section.
  const infoPart = [["identity", club.page.identity], ["areasHeading", club.page.areasHeading], ["first area", club.page.areas[0].area], ["skills", club.page.skills.slice(0, 40)], ["purpose", club.page.purpose]];
  for (const [k, v] of infoPart) assert.equal(body.includes(v), false, `${path}: info block ${k} removed`);
  if (club.page.subtitle && club.slug !== "order-of-improv") assert.ok(body.includes(club.page.subtitle), `${path}: subtitle`);
  assert.ok(!/Writers Guild|Quizzers Circuit|Quizzer's/.test(body), `${path}: apostrophe spellings`);
  // Each chapter fills its screen: steps, a "so far" list and the "You get" line, all showing without hovering.
  const ch0 = page.locator("[data-cs=chapter]").first();
  const t0 = await ch0.innerText();
  for (const t of [...club.chapters[0].steps, ...club.chapters[0].seen.items, club.chapters[0].youGet, club.chapters[0].format]) assert.ok(t0.includes(t), `${path}: chapter 1 shows "${t}"`);
  for (const t of [...club.chapters[0].story, ...club.chapters[0].tips]) assert.ok(t0.includes(t.slice(0, 40)), `${path}: chapter 1 shows its full description`);
  // The chapter's content fills its box: the sections add up to most of its height, and the type is large.
  const fill = await ch0.evaluate((el) => {
    const cols = el.querySelector("[data-cs=cols]");
    const box = cols.getBoundingClientRect();
    const spans = [...cols.children].map((k) => k.getBoundingClientRect()).map((r) => [r.top - box.top, r.bottom - box.top]).sort((a, b) => a[0] - b[0]);
    let reach = 0, gap = 0;
    for (const [t, b] of spans) { gap = Math.max(gap, t - reach); reach = Math.max(reach, b); }
    return { gap, tail: box.height - reach, box: box.height, body: parseFloat(getComputedStyle(el.querySelector("[data-cs=body]")).fontSize) };
  });
  assert.ok(fill.gap <= fill.box * 0.15 && fill.tail <= fill.box * 0.15, `${path}: no big empty stretch in the chapter (gap ${Math.round(fill.gap)}, tail ${Math.round(fill.tail)} of ${Math.round(fill.box)})`);
  assert.ok(fill.body >= 26, `${path}: main paragraph ${fill.body}px is big`);
  assert.deepEqual(errors, [], `${path}: console errors`);
  await ctx.close();
}

async function joinCheck() {
  const { ctx, page, errors } = await open("/join", {}).catch(async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(BASE + "/join", { waitUntil: "networkidle" });
    return { ctx, page, errors };
  });
  const body = await page.locator("body").innerText();
  for (const t of ["Find your place", "[join form link or email]", "[recruitment dates]", "[email address]", "@crescentlitsociety"]) assert.ok(body.includes(t), `/join shows ${t}`);
  assert.deepEqual(errors, [], "/join: console errors");
  await ctx.close();
}

// The Writers' hero: the pencil-title wall on one canvas, with no cards on it, and no console errors.
// The Improv hero: one canvas, no dev controls, holds then dives into the ink colour, no trapped scroll.
async function improvHero() {
  const px = (page) => page.locator("canvas[role=img]").evaluate((c) => { const d = c.getContext("2d").getImageData(c.width / 2, c.height / 2, 1, 1).data; return [d[0], d[1], d[2]]; });
  const { ctx, page, errors } = await open("/sub-clubs/order-of-improv");
  const cv = page.locator("canvas[role=img]");
  assert.equal(await cv.count(), 1, "one hero canvas");
  assert.match(await cv.getAttribute("aria-label"), /O R D E R O F I M P R O V/);
  assert.equal((await page.locator("h1").allInnerTexts()).join("|"), "Order of Improv", "one h1");
  assert.equal(await page.getByRole("button", { name: "Replay" }).count(), 0, "no dev controls");
  await page.waitForFunction(() => window.__improv);
  await page.evaluate(() => window.__improv.setT(0.8));
  await page.waitForTimeout(300);
  await cv.hover();
  const y0 = await page.evaluate(() => scrollY);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => scrollY), y0, "wheel drives the exit, not the page");
  await page.evaluate(() => window.__improv.setT(1));
  await page.waitForTimeout(200);
  assert.deepEqual(await px(page), [20, 17, 16], "the dive ends in the ink colour #141110");
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(900);
  assert.ok((await page.evaluate(() => scrollY)) > y0, "after the exit the page scrolls on");
  for (const w of [375, 768, 1440]) {
    await page.setViewportSize({ width: w, height: 800 });
    assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `no overflow at ${w}`);
  }
  assert.deepEqual(errors, [], "console errors");
  await ctx.close();
  const r = await open("/sub-clubs/order-of-improv", { reduced: true });
  const lit = await r.page.locator("canvas[role=img]").evaluate((c) => { const t = document.createElement("canvas"); t.width = 64; t.height = 40; t.getContext("2d").drawImage(c, 0, 0, 64, 40); const d = t.getContext("2d").getImageData(0, 0, 64, 40).data; const s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(`${d[i] >> 5}-${d[i + 1] >> 5}-${d[i + 2] >> 5}`); return s.size; });
  assert.ok(lit > 10, `reduced motion draws one lit still frame (${lit})`);
  await r.ctx.close();
  const d = await open("/sub-clubs/house-of-debaters");
  assert.equal(await d.page.locator("canvas[role=img]").count(), 0, "Debaters keeps its text hero");
  await d.ctx.close();
}

async function writersHero() {
  const { ctx, page, errors } = await open("/sub-clubs/writers-guild");
  const hero = page.locator("section[aria-label=\"Writers' Guild\"]");
  assert.equal(await hero.count(), 1, "one hero section");
  assert.equal(await hero.locator("canvas").count(), 1, "the wall is one canvas");
  assert.equal((await hero.locator("h1").innerText()).trim(), "Writers' Guild", "h1 names the Guild");
  assert.equal(await hero.locator("[data-pin-note]").count(), 0, "no separate DOM notes");
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__pb && window.__pb(240)); // dev: jump to the last frame
  await page.waitForTimeout(500);
  // The finished frame is drawn (not blank).
  const colours = await hero.locator("canvas").evaluate((c) => {
    const t = document.createElement("canvas");
    t.width = 64; t.height = 40;
    t.getContext("2d").drawImage(c, 0, 0, 64, 40);
    const d = t.getContext("2d").getImageData(0, 0, 64, 40).data;
    const seen = new Set();
    for (let i = 0; i < d.length; i += 4) seen.add(`${d[i] >> 5}-${d[i + 1] >> 5}-${d[i + 2] >> 5}`);
    return seen.size;
  });
  assert.ok(colours > 12, `the finished frame is not blank (${colours} colour buckets)`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 0, `no horizontal overflow (${overflow})`);
  assert.deepEqual(errors, [], "console errors");
  await ctx.close();
}

// The footer: Home and every club page get one, with the page's own name as its elastic wordmark; the
// full-screen tunnel has none. Hovering the wordmark stretches the letter under the pointer.
async function footerChecks() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const cases = [["/", "Crescent Literary Society"], ...PAGES.map(([path, club]) => [path, club.name])];
  for (const [path, name] of cases) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    const f = page.locator("footer[data-sf]");
    assert.equal(await f.count(), 1, `${path}: one footer`);
    assert.equal(await f.getAttribute("data-sf"), name, `${path}: wordmark names the page`);
    const text = await f.innerText();
    for (const t of ["With Inclusion comes Strength.", "JOIN THE SOCIETY"]) assert.ok(text.includes(t), `${path}: footer shows ${t}`);
    assert.equal(await f.locator("nav").count(), 0, `${path}: no link row or fine print`);
  }
  await page.goto(BASE + "/sub-clubs/order-of-improv", { waitUntil: "networkidle" });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(1200);
  const wm = await page.locator("footer[data-sf] [aria-hidden=true]").first().boundingBox();
  await page.mouse.move(wm.x + wm.width / 2, wm.y + wm.height / 2, { steps: 5 });
  await page.waitForTimeout(800);
  const stretched = await page.evaluate(() => [...document.querySelectorAll("footer [data-l]")].filter((l) => l.style.transform.startsWith("scaleY")).length);
  assert.ok(stretched > 0, "hovering the wordmark stretches letters");
  await page.goto(BASE + "/sub-clubs/quizzers-circuit", { waitUntil: "networkidle" });
  assert.equal(await page.locator("footer[data-sf]").count(), 0, "no footer on the full-screen tunnel");
  await ctx.close();
}

// The quizzers tunnel: clicking a poster on the wall opens the about page, where the section lives.
async function tunnelCheck() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/sub-clubs/quizzers-circuit", { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  // Walls sit around the centre; try points on a ring until one lands on a lit poster.
  for (let a = 0; a < 24 && !page.url().endsWith("/about"); a++) {
    const x = 720 + Math.cos(a) * 420, y = 450 + Math.sin(a) * 300;
    await page.mouse.move(x, y);
    await page.waitForTimeout(150);
    await page.mouse.click(x, y);
    await page.waitForTimeout(400);
  }
  assert.ok(page.url().endsWith("/sub-clubs/quizzers-circuit/about"), `tunnel click opens the about page (${page.url()})`);
  await page.waitForSelector("[data-cs=section]");
  await ctx.close();
}

const only = process.env.ONLY; // "engine" to skip the static pass while iterating
try {
  await improvHero();
  if (only === "improv") throw "improv only";
  await writersHero();
  if (only === "hero") throw "hero only";
  await footerChecks();
  if (only === "footer") throw "footer only";
  await tunnelCheck();
  await joinCheck();
  for (const [path, club] of PAGES) await contentChecks(path, club);
  if (only === "tunnel") throw "tunnel only";
  if (only !== "engine") for (const [path, club] of PAGES) await staticChecks(path, club);
  for (const [path] of PAGES) if (!process.env.PAGE || path.includes(process.env.PAGE)) await engineChecks(path);
  console.log("e2e ok");
} catch (e) {
  if (e !== "tunnel only" && e !== "footer only" && e !== "hero only" && e !== "improv only") throw e;
  console.log(e === "footer only" ? "footer ok" : e === "improv only" ? "improv ok" : e === "hero only" ? "hero ok" : "tunnel ok");
} finally {
  await browser.close();
}
