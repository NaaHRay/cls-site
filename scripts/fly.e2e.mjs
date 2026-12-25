// Browser checks for the page-change flythrough (src/components/fly). Needs the dev server (npm run dev).
// node scripts/fly.e2e.mjs [check ...]        (BASE=http://localhost:5173 by default; no names = all checks)
// Chromium runs on the GPU: in software GL the Editorial shelf runs at 2 fps and every timing here breaks.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import sharp from "sharp";

const BASE = process.env.BASE ?? "http://localhost:5173";
const GPU = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const browser = await chromium.launch({ args: GPU });

async function open(path, { width = 1440, height = 900, reduced = false, b = browser, init } = {}) {
  const ctx = await b.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  if (init) await page.addInitScript(init);
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  page.on("pageerror", (e) => errors.push(String(e.stack ?? e).split("\n").slice(0, 6).join(" | ")));
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  // Watch the stage: did it ever show, how far did it fade, did its canvas size change.
  await page.evaluate(() => {
    const s = document.querySelector("[data-fly=stage]");
    Object.assign(window, { __seen: false, __flights: 0, __minOpacity: 1, __widths: new Set() });
    let was = "false";
    new MutationObserver(() => {
      if (s.dataset.on === "true") window.__seen = true;
      if (s.dataset.on !== was && (was = s.dataset.on) === "true") window.__flights++;
      if (s.style.opacity !== "") window.__minOpacity = Math.min(window.__minOpacity, +getComputedStyle(s).opacity);
    }).observe(s, { attributes: true });
    const tick = () => {
      if (s.dataset.on === "true") {
        window.__minOpacity = Math.min(window.__minOpacity, +getComputedStyle(s).opacity);
        const gl = s.querySelector("canvas:not([data-bg])");
        if (gl) window.__widths.add(gl.width);
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
  return { ctx, page, errors };
}

const state = (page) => page.evaluate(() => window.__fly.state());
const seen = (page) => page.evaluate(() => window.__seen);

/** Waits until a flight has finished (or none ran) and the page is interactive again. */
async function settled(page, timeout = 9000) {
  await page.waitForFunction(() => window.__fly.state() === "idle" && document.querySelector("[data-fly=stage]").dataset.on === "false" && !document.querySelector("[inert]:not(.diary-paper)"), null, { timeout });
}

/** Waits for a flight to start (the stage shows), then for it to land; re-arms the watcher for the next. */
async function landed(page, timeout = 9000) {
  await page.waitForFunction(() => window.__seen, null, { timeout: 3000 });
  await settled(page, timeout);
  await page.evaluate(() => (window.__seen = false));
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

/** The dock's Sub-clubs fly-out (desktop). */
async function dockClub(page, name) {
  await page.getByRole("button", { name: /SUB-CLUBS/ }).first().hover();
  await page.getByRole("link", { name: new RegExp(name.toUpperCase()) }).first().click();
}
const dockHome = async (page) => { await passIntro(page); await page.getByRole("button", { name: /^HOME/ }).first().click(); };


/** Share of pixels whose largest channel difference is over 24 (two same-size PNG screenshots). */
// The share of pixels that differ, below the dock's band (the dock answers the click itself: its menu closes).
const DOCK = 120;
async function diff(a, b) {
  const [x, y] = await Promise.all([a, b].map(async (p) => {
    const { data, info } = await sharp(p).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    return data.subarray(DOCK * info.width * 4);
  }));
  let bad = 0;
  for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 24) bad++;
  return bad / (x.length / 4);
}
const SEAM = 0.005; // the most a flight's first or last frame may differ from the live page
// ...except the tunnel's: it draws a frame or more after landing before the test can hold it again, and its
// static tiles are fresh noise every frame (3-10% measured). Landing on the tunnel before its posters was 33-60%.
const SEAM_AT = { "/sub-clubs/quizzers-circuit": 0.2 };
const DUMP = process.env.DUMP; // a folder: failing pixel checks save their two screenshots there
// Not the Editorial Board: its shelf is a separate app in an iframe whose loop no flight can hold, and which
// starts only on landing (so a flight lands on its skeleton). editorialHud covers its flight.
const ROUTES = ["/", "/sub-clubs/writers-guild", "/sub-clubs/quizzers-circuit", "/sub-clubs/house-of-debaters", "/sub-clubs/order-of-improv", "/join"];
const CLUB = { "/sub-clubs/writers-guild": "Writers' Guild", "/sub-clubs/quizzers-circuit": "Quizzers' Circuit", "/sub-clubs/house-of-debaters": "House of Debaters", "/sub-clubs/order-of-improv": "Order of Improv" };
/** Puts the pointer on the control that goes to `to` (so the screenshot shows its hover), returns the click. */
async function aim(page, to) {
  await passIntro(page);
  let el;
  if (to === "/") el = page.getByRole("button", { name: /^HOME/ }).first();
  else if (to === "/editorial-board") el = page.getByRole("button", { name: /EDITORIAL BOARD/ }).first();
  else if (to === "/join") el = page.getByRole("link", { name: "Join the society" }).last();
  else {
    await page.getByRole("button", { name: /SUB-CLUBS/ }).first().hover();
    el = page.getByRole("link", { name: new RegExp(CLUB[to].toUpperCase()) }).first();
  }
  await el.scrollIntoViewIfNeeded();
  await el.hover();
  await page.waitForTimeout(400); // hover transitions done
  // A raw click where the pointer already is: locator.click() may scroll first, and a person's click doesn't.
  let r = await el.boundingBox();
  for (let i = 0, still = 0; i < 40 && still < 4; i++) { // the foot of Home still moves for a moment after the jump to it
    await page.waitForTimeout(100);
    const b = await el.boundingBox();
    still = b && r && Math.abs(b.y - r.y) < 1 && b.y >= 0 && b.y + b.height <= page.viewportSize().height ? still + 1 : 0;
    if (!still) await el.scrollIntoViewIfNeeded();
    r = b;
  }
  await el.hover();
  await page.waitForTimeout(400);
  return () => page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
}
const frames = (page, n = 2) => page.evaluate((n) => new Promise((r) => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }), n);
async function pixelCheck(name, route, a, b) {
  const d = await diff(a, b), seam = SEAM_AT[route] ?? SEAM;
  if (d >= seam && DUMP) {
    const tag = `${name}${route.replaceAll("/", "_")}`;
    await Promise.all([sharp(a).toFile(`${DUMP}/${tag}-live.png`), sharp(b).toFile(`${DUMP}/${tag}-stage.png`)]);
  }
  return `${route} ${(d * 100).toFixed(2)}%${d < seam ? "" : " ✗"}`;
}

const CHECKS = {
  async offThread() {
    // The wheel turns in a worker: a page that blocks its thread for a second must not stop it.
    const { ctx, page, errors } = await open("/", { init: () => (window.__flyLog = []) });
    await page.waitForTimeout(3500);
    assert.equal(await page.evaluate(() => window.__fly.worker()), true, "the wheel is in a worker");
    await dockClub(page, "Order of Improv");
    await page.waitForFunction(() => window.__fly.state() === "travelling");
    await page.evaluate(() => new Promise((r) => setTimeout(() => { const t = performance.now(); while (performance.now() - t < 1000); r(); }, 400)));
    await landed(page);
    const log = await page.evaluate(() => window.__flyLog.find((l) => l.includes("wheel")));
    const worst = Number(/worst frame (\d+)/.exec(log)[1]);
    assert.ok(worst < 250, `a blocked page doesn't stop the wheel: ${log}`);
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async onThread() {
    // No OffscreenCanvas (older Safari): the same wheel, on the page's own thread.
    const { ctx, page, errors } = await open("/", { init: () => { delete HTMLCanvasElement.prototype.transferControlToOffscreen; } });
    await dockClub(page, "Order of Improv");
    await landed(page, 12000);
    assert.equal(await page.evaluate(() => window.__fly.worker()), false);
    await dockHome(page); // and again: nothing left over from the first
    await landed(page, 12000);
    assert.equal(new URL(page.url()).pathname, "/");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async noSnapshots() {
    // A machine too slow for snapshots: skeletons stand in, and the wheel fades in and out.
    const { ctx, page, errors } = await open("/");
    await page.evaluate(() => window.__fly.snapshots(false));
    await dockClub(page, "Quizzers' Circuit");
    await landed(page);
    assert.ok((await page.evaluate(() => window.__minOpacity)) < 1, "it fades");
    assert.equal(new URL(page.url()).pathname, "/sub-clubs/quizzers-circuit");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async skeletons() {
    const PATHS = [...ROUTES, "/sub-clubs", "/sub-clubs/quizzers-circuit/about", "/editorial-board"];
    for (const width of [1440, 390]) for (const path of PATHS) {
      // before any of the app has loaded
      const ctx = await browser.newContext({ viewport: { width, height: 844 } });
      const page = await ctx.newPage();
      await page.route(/main\.tsx|\/assets\/index-.*\.js/, (r) => r.abort());
      await page.goto(BASE + path, { waitUntil: "domcontentloaded" });
      const n = await page.evaluate(() => { const s = document.querySelector("#root > .skel"); return s && s.getBoundingClientRect().height === innerHeight ? s.querySelectorAll("i").length : 0; });
      assert.ok(n >= 2, `${path} at ${width}: a skeleton before the app loads (${n} boxes)`);
      await ctx.close();
      // and none left once the page is up
      const up = await open(path, { width, height: 844 });
      await up.page.waitForFunction(() => [...document.querySelectorAll(".skel")].every((s) => getComputedStyle(s).visibility === "hidden"), null, { timeout: 15000 });
      assert.deepEqual(up.errors, [], path);
      await up.ctx.close();
    }
    // moving to a page whose code is slow, without a flight
    const { ctx, page } = await open("/", { reduced: true });
    await page.route(/pages\/Join/, async (r) => { await new Promise((d) => setTimeout(d, 1500)); await r.continue(); });
    await page.evaluate(() => { history.pushState(null, "", "/join"); dispatchEvent(new PopStateEvent("popstate", { state: null })); });
    await page.waitForSelector(".skel[data-screen]", { timeout: 1200 });
    await page.waitForFunction(() => /Find your place/.test(document.body.innerText) && !document.querySelector(".skel[data-screen]"), null, { timeout: 8000 });
    await ctx.close();
  },

  async nav() {
    const { ctx, page, errors } = await open("/");
    await page.waitForTimeout(3500); // the idle snapshot of Home
    await dockClub(page, "Writers' Guild");
    await page.waitForTimeout(150);
    assert.notEqual(await state(page), "idle", "a flight starts on a dock click");
    await page.waitForFunction(() => document.querySelector("[data-fly=hud]").textContent === "TARGET: WRITERS' GUILD", null, { timeout: 3000 });
    await settled(page);
    assert.equal(new URL(page.url()).pathname, "/sub-clubs/writers-guild");
    assert.equal(await page.evaluate(() => scrollY), 0, "lands at the top");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async editorialHud() {
    // The shelf blocks the main thread for seconds on load (pre-existing), so this one waits longer.
    const { ctx, page, errors } = await open("/");
    await page.getByRole("button", { name: /EDITORIAL BOARD/ }).first().click();
    await page.waitForFunction(() => document.querySelector("[data-fly=hud]").textContent === "TARGET: EDITORIAL", null, { timeout: 12000 }); // past the stall
    await settled(page, 20000);
    assert.equal(new URL(page.url()).pathname, "/editorial-board");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async back() {
    const { ctx, page, errors } = await open("/");
    await dockClub(page, "House of Debaters");
    await landed(page);
    await page.goBack();
    await landed(page); // back flies
    assert.equal(new URL(page.url()).pathname, "/");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async phone() {
    const { ctx, page, errors } = await open("/", { width: 375, height: 812 });
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Order of Improv" }).click();
    await landed(page);
    assert.equal(new URL(page.url()).pathname, "/sub-clubs/order-of-improv");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async wheel() {
    const { ctx, page } = await open("/sub-clubs/house-of-debaters");
    await page.mouse.move(700, 450); await passIntro(page);
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(1200);
    assert.equal(await seen(page), false, "a wheel scroll never flies");
    assert.ok((await page.evaluate(() => scrollY)) > 0, "the wheel still scrolls");
    await ctx.close();
  },

  async keys() {
    const { ctx, page, errors } = await open("/");
    await page.keyboard.press("ArrowDown");
    await page.waitForTimeout(600);
    assert.equal(await seen(page), false, "arrows never fly");
    await page.goto(BASE + "/sub-clubs/house-of-debaters", { waitUntil: "networkidle" });
    // Fresh document: re-arm the watcher.
    await page.evaluate(() => { const s = document.querySelector("[data-fly=stage]"); window.__seen = false; new MutationObserver(() => s.dataset.on === "true" && (window.__seen = true)).observe(s, { attributes: true }); });
    await passIntro(page);
    await page.keyboard.press("End");
    await page.waitForTimeout(1500);
    await page.keyboard.press("PageDown");
    await landed(page);
    assert.equal(new URL(page.url()).pathname, "/sub-clubs/order-of-improv");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async queue() {
    const { ctx, page, errors } = await open("/");
    await dockClub(page, "Writers' Guild");
    await page.waitForURL("**/writers-guild"); // mid-flight: the target is in history now
    await page.getByRole("button", { name: /^HOME/ }).first().click({ timeout: 500 }).catch(() => {}); // inert mid-flight: ignored
    await page.goBack({ waitUntil: "commit" }); // queued, flies after the landing
    // The queued flight starts the moment the first lands, so wait for both in one go.
    await page.waitForFunction(() => window.__flights === 2 && location.pathname === "/", null, { timeout: 15000 });
    await settled(page);
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async plain() {
    const { ctx, page } = await open("/");
    await page.getByRole("button", { name: /SUB-CLUBS/ }).first().click();
    await page.waitForTimeout(800);
    assert.equal(new URL(page.url()).pathname, "/", "Sub-clubs goes nowhere; it only shows the four clubs");
    assert.equal(await page.locator("nav.site-dock-fly[data-open=true] a").count(), 4, "the four clubs show");
    assert.equal(await seen(page), false, "no flight");
    await ctx.close();
    const q = await open("/sub-clubs/quizzers-circuit/about");
    await q.page.keyboard.press("Escape");
    await q.page.waitForURL("**/sub-clubs/quizzers-circuit");
    await q.page.waitForTimeout(800);
    assert.equal(await seen(q.page), false, "moving inside one club doesn't fly");
    await q.ctx.close();
  },

  async reduced() {
    const { ctx, page, errors } = await open("/", { reduced: true });
    await dockClub(page, "Writers' Guild");
    await page.waitForURL("**/writers-guild");
    await page.waitForTimeout(800);
    assert.equal(await seen(page), false, "reduced motion: no flight");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async nowebgl() {
    const b = await chromium.launch({ args: ["--disable-webgl", "--disable-webgl2", "--disable-gpu"] });
    const { page } = await open("/", { b });
    await dockClub(page, "Writers' Guild");
    await page.waitForURL("**/writers-guild");
    await page.waitForTimeout(800);
    assert.equal(await seen(page), false, "no WebGL2: no flight");
    await b.close();
  },

  async stageFails() {
    // WebGL2 passes the probe but the wheel can't get a context, in a worker or on the page (the browser's context
    // cap): the move still happens, and the site is left usable — not inert, not frozen, still navigable.
    const { ctx, page } = await open("/", { init: () => { HTMLCanvasElement.prototype.transferControlToOffscreen = () => { throw new Error("no"); }; } });
    await page.evaluate(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...a) {
        return type === "webgl2" ? null : get.call(this, type, ...a);
      };
    });
    await dockClub(page, "Writers' Guild");
    await page.waitForURL("**/writers-guild", { timeout: 5000 });
    await page.waitForFunction(() => window.__fly.state() === "idle" && !document.querySelector("[inert]:not(.diary-paper)"), null, { timeout: 6000 });
    await dockHome(page);
    await page.waitForURL(BASE + "/", { timeout: 5000 });
    await ctx.close();
  },

  async slowTarget() {
    const { ctx, page } = await open("/");
    await page.waitForFunction(() => window.__fly.worker(), null, { timeout: 8000 }); // the wheel itself is in
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 800, downloadThroughput: -1, uploadThroughput: -1 });
    await dockClub(page, "Order of Improv");
    await page.waitForTimeout(300);
    await landed(page, 12000); // never hangs on the wheel
    assert.ok((await page.evaluate(() => window.__minOpacity)) < 1, "a late target lands with the fade");
    await page.waitForURL("**/order-of-improv", { timeout: 30000 });
    await ctx.close();
  },

  async resize() {
    const { ctx, page, errors } = await open("/");
    await dockClub(page, "Quizzers' Circuit");
    await page.waitForTimeout(500);
    await page.setViewportSize({ width: 1024, height: 768 });
    await landed(page);
    assert.equal(await page.evaluate(() => window.__widths.size), 1, "the strip keeps its size mid-flight");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async strict() {
    const { ctx, page, errors } = await open("/");
    for (let i = 0; i < 5; i++) {
      if (i % 2) await dockHome(page); else await dockClub(page, "Writers' Guild");
      await page.waitForTimeout(300);
      await landed(page);
    }
    assert.equal(await page.evaluate(() => window.__fly.textures()), 0, "no GPU textures left at rest");
    assert.deepEqual(errors, []);
    await ctx.close();
  },

  async firstFrame() {
    const out = [];
    for (const route of ROUTES) {
      const { ctx, page } = await open(route);
      await page.waitForTimeout(route === "/" ? 8000 : 3500); // Home: its button fades in once the roses are done
      const click = await aim(page, route === "/" ? "/sub-clubs/writers-guild" : "/");
      // Loops hold at the click (hold.ts); hold them now so the reference is the screen the click will capture.
      await page.evaluate(() => { window.__fly.freeze("start"); window.__fly.hold(true); });
      await page.addStyleTag({ content: "[data-fly=hud],[data-fly=list]{opacity:0!important}" }); // they come up over the page on purpose
      await frames(page);
      const live = await page.screenshot();
      await click();
      await page.waitForFunction(() => window.__seen, null, { timeout: 5000 });
      await frames(page);
      out.push(await pixelCheck("first", route, live, await page.screenshot()));
      await ctx.close();
    }
    console.log("     " + out.join("\n     "));
    assert.ok(!out.some((l) => l.endsWith("✗")), "first frames differ from the live page");
  },

  async lastFrame() {
    const out = [];
    for (const route of ROUTES) {
      const { ctx, page } = await open(route === "/" ? "/sub-clubs/writers-guild" : "/");
      await page.waitForTimeout(2500);
      const click = await aim(page, route);
      await page.evaluate(() => (window.__fly.freeze("end"), window.__fly.snapshots(true)));
      await click();
      await page.waitForFunction(() => { return window.__fly.debug()?.frozen; }, null, { timeout: 20000 });
      await frames(page);
      const stage = await page.screenshot();
      await page.evaluate(() => window.__fly.release());
      // The frame it landed on: hold the loops again as the stage goes (a moving page moves on by the screenshot).
      await page.waitForFunction(() => document.querySelector("[data-fly=stage]").dataset.on === "false" && (window.__fly.hold(true), true), null, { timeout: 5000, polling: "raf" });
      out.push(await pixelCheck("last", route, await page.screenshot(), stage));
      await ctx.close();
    }
    console.log("     " + out.join("\n     "));
    assert.ok(!out.some((l) => l.endsWith("✗")), "last frames differ from the landed page");
  },
};

const only = process.argv.slice(2);
let failed = 0;
for (const [name, run] of Object.entries(CHECKS)) {
  if (only.length && !only.includes(name)) continue;
  try {
    await run();
    console.log(`ok   ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}: ${e.message.slice(0, 900)}`);
  }
}
await browser.close();
process.exit(failed ? 1 : 0);
