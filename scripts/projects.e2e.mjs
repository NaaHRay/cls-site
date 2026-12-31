// Browser checks for the project cards on Home and the Writers' Guild page. Needs the dev server (npm run dev).
// node scripts/projects.e2e.mjs        (BASE=http://localhost:5173 by default; SHOTS=<folder> saves screenshots)
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:5173";
const dir = new URL("../content/projects/", import.meta.url);
const all = readdirSync(dir).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")))
  .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).map((p) => p.title);

const browser = await chromium.launch();
async function check(path, titles, width, height, reduced) {
  const at = `${path} ${width}x${height}${reduced ? " reduced" : ""}`;
  const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + path);
  const sec = page.locator("[data-projects]");
  await sec.waitFor({ timeout: 20000 });
  if (path !== "/") { // the title curtain covers the page until it has played and a scroll sends it away
    const curtain = page.locator('[class*="_curtain_"]');
    await curtain.waitFor({ state: "attached" });
    for (let i = 0; i < 60 && (await curtain.isVisible()); i++) { await page.mouse.wheel(0, 10); await page.waitForTimeout(250); }
    assert.equal(await curtain.isVisible(), false, `${at}: the intro curtain leaves on scroll`);
  }
  await page.waitForTimeout(2500); // the scroll scenes above set their heights
  assert.deepEqual(await sec.locator("h3").allTextContents(), titles, `${at}: every project, newest first`);
  const cards = sec.locator("article");
  for (let i = 0; i < titles.length; i++) {
    // bring card i's slot to the top of the screen; again, in case the page above changed height
    for (let k = 0; k < 3; k++) {
      await page.evaluate(([i, reduced]) => {
        const s = document.querySelector("[data-projects] article").parentElement.parentElement.parentElement;
        const top = reduced ? s.children[i].getBoundingClientRect().top : s.getBoundingClientRect().top + i * innerHeight;
        window.scrollTo(0, scrollY + top);
      }, [i, reduced]);
      await page.waitForTimeout(250);
    }
    const c = await cards.nth(i).evaluate((el) => {
      const r = el.getBoundingClientRect(), t = el.querySelector("h3").parentElement.getBoundingClientRect(), img = el.querySelector("img");
      return { top: r.top, bottom: r.bottom, textBottom: t.bottom, textTop: t.top, vh: innerHeight, img: !img || img.naturalWidth > 0, hit: el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) };
    });
    if (!reduced) assert.ok(c.top >= 0 && c.bottom <= c.vh, `${at} card ${i}: on screen ${JSON.stringify(c)}`);
    if (!reduced) assert.ok(c.hit, `${at} card ${i}: on top of the stack`);
    assert.ok(c.textTop >= c.top && c.textBottom <= c.bottom, `${at} card ${i}: text fits ${JSON.stringify(c)}`);
    assert.ok(c.img, `${at} card ${i}: picture loads`);
    if (process.env.SHOTS && (i === 0 || i === titles.length - 1)) await page.screenshot({ path: `${process.env.SHOTS}/${path === "/" ? "home" : "writers"}-${width}${reduced ? "-still" : ""}-${i}.png` });
  }
  assert.ok((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${at}: no sideways scroll`);
  assert.deepEqual(errors, [], `${at}: console errors`);
  await ctx.close();
}
try {
  const results = await Promise.allSettled(["/", "/sub-clubs/writers-guild"].flatMap((p) => {
    const t = p === "/" ? all.slice(0, 4) : all;
    return [check(p, t, 1440, 900, false), check(p, t, 375, 667, false), check(p, t, 1440, 900, true)];
  }));
  const bad = results.filter((r) => r.status === "rejected");
  bad.forEach((r) => console.error(r.reason.message));
  if (bad.length) process.exitCode = 1;
  else console.log("projects ok");
} finally {
  await browser.close();
}
