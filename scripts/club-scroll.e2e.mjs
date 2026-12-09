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
      HC: Math.round(H * 1.7),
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

  // Dots and slider.
  await page.locator("[aria-label='Go to chapter 3']").click();
  await wait(page, 1500);
  g = await geo(page);
  assert.equal(g.active, 2, "dot 3 goes to chapter 3");
  await page.locator("[data-cs=slider]").evaluate((el) => {
    el.value = "1000";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await wait(page, 1500);
  g = await geo(page);
  assert.ok(Math.abs(g.slab.top - g.card.top) <= 2, "slider at the end shows the slab");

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

  // The toggle switches the section's tokens only, never the site theme.
  const siteTheme = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.locator("[data-cs=section] button[aria-label^='Switch this section']").click();
  assert.equal(await page.locator("[data-cs=section]").getAttribute("data-theme"), "dark", "section goes dark");
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), siteTheme, "site theme untouched");

  // Review Focus 1: leave the page while pinned; nothing keeps running.
  await page.getByRole("link", { name: "Home" }).first().click();
  await wait(page, 1500);
  await wheel(page, 400, 2);
  assert.deepEqual(errors, [], `${path} engine: console errors`);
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
  await tunnelCheck();
  if (only === "tunnel") throw "tunnel only";
  if (only !== "engine") for (const [path, club] of PAGES) await staticChecks(path, club);
  for (const [path] of PAGES) await engineChecks(path);
  console.log("e2e ok");
} catch (e) {
  if (e !== "tunnel only") throw e;
  console.log("tunnel ok");
} finally {
  await browser.close();
}
