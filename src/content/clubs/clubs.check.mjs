// node --experimental-strip-types src/content/clubs/clubs.check.mjs
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { writers } from "./writers.ts";
import { quizzers } from "./quizzers.ts";
import { debaters } from "./debaters.ts";
import { improv } from "./improv.ts";

const all = [writers, quizzers, debaters, improv];
assert.deepEqual(all.map((c) => c.slug), ["writers-guild", "quizzers-circuit", "house-of-debaters", "order-of-improv"]);
assert.deepEqual(all.map((c) => c.navLabel), ["Writers", "Quizzers", "House", "Order"]);
assert.deepEqual(all.map((c) => c.name), ["Writers' Guild", "Quizzers' Circuit", "House of Debaters", "Order of Improv"]);

// Chapter copy from the pasted content (section 2): 12 chapters, every one complete.
const titles = (c) => c.chapters.map((ch) => ch.title);
assert.deepEqual(titles(writers), ["Writer's Nook", "Obverse", "Phrase of the Week"]);
assert.deepEqual(titles(quizzers), ["Quick Quiz", "Would You Rather", "Quiz Nights"]);
assert.deepEqual(titles(debaters), ["Motion Monday", "One-Line Debate", "Spin the Wheel"]);
assert.deepEqual(titles(improv), ["Crescently Speaking", "Yes, and...", "On stage"]);
assert.deepEqual(all.map((c) => c.chapters.map((ch) => ch.cadence)), [
  ["Stories", "Essays", "Weekly"], ["Weekly", "Polls", "Live"], ["Bi-weekly", "Bi-weekly", "Live"], ["Series", "Sessions", "Events"],
]);
for (const c of all) {
  assert.equal(c.chapters.length, 3, c.slug);
  assert.equal(c.slab.href, "/join");
  assert.ok(!JSON.stringify(c).includes("!"), `no exclamation marks in ${c.slug}`);
  for (const ch of c.chapters) for (const k of ["title", "cadence", "body", "body2", "format", "youGet"]) assert.ok(ch[k]?.trim(), `${c.slug} ${ch.title}: ${k} missing`);
  // What fills each chapter: how it works (three steps) and what has run so far.
  for (const ch of c.chapters) {
    assert.equal(ch.steps?.length, 3, `${c.slug} ${ch.title}: three steps`);
    for (const t of ch.steps) assert.ok(t.trim().length > 8, `${c.slug} ${ch.title}: step text`);
    // The long description: two or three paragraphs, and three tips.
    assert.ok(ch.story?.length >= 2 && ch.story.length <= 3, `${c.slug} ${ch.title}: 2-3 story paragraphs`);
    for (const t of ch.story) assert.ok(t.trim().split(/\s+/).length >= 60, `${c.slug} ${ch.title}: story paragraph under 60 words`);
    assert.equal(ch.tips?.length, 3, `${c.slug} ${ch.title}: three tips`);
    for (const t of ch.tips) assert.ok(t.trim().length > 12, `${c.slug} ${ch.title}: tip text`);
    assert.ok(ch.seen?.label.trim(), `${c.slug} ${ch.title}: seen label`);
    assert.ok(ch.seen.items.length >= 2 && ch.seen.items.every((t) => t.trim()), `${c.slug} ${ch.title}: seen items`);
  }
  // The info block every club page shows.
  for (const k of ["identity", "areasHeading", "intro", "skills", "purpose"]) assert.ok(c.page[k]?.trim(), `${c.slug} page.${k}`);
  assert.ok(c.page.areas.length >= 8, `${c.slug}: areas table`);
  for (const a of c.page.areas) assert.ok(a.area.trim() && a.what.trim(), `${c.slug}: area row`);
  assert.ok(c.page.secondary.label.trim() && c.page.secondary.to.trim(), `${c.slug}: secondary link`);
}
assert.equal(writers.chapters[2].body, "One phrase, picked apart every week: where it comes from, what it really means, and how to use it without sounding rehearsed. Short enough to read between lectures.");
assert.equal(improv.chapters[2].youGet, "A real audience");
// "So far" lists come from what the club has posted (content brief), not from new claims.
assert.ok(writers.chapters[2].seen.items.includes("Catch-22"), "phrases so far");
assert.deepEqual(debaters.chapters[0].seen.items, ["01: Unpaid internships", "02: Is AI dulling our minds?", "03: Physical versus digital media", "04: Indian college dress codes"]);
assert.equal(improv.page.subtitle, "Improv & Theatre");
assert.equal(writers.eyebrow, "The page comes first.");
assert.equal(improv.slab.heading, "You don't need a script. You need a partner.");

// Spelling and privacy rules from the content brief, across everything under src/content.
const files = (d) => readdirSync(d).flatMap((f) => (statSync(`${d}/${f}`).isDirectory() ? files(`${d}/${f}`) : [`${d}/${f}`]));
for (const f of files("src/content").filter((f) => /\.(ts|json)$/.test(f))) {
  const text = readFileSync(f, "utf8");
  assert.ok(!/Quizzer's Circuit/.test(text), `${f}: write Quizzers' Circuit`);
  for (const n of ["Bharath", "Samah Hafeez", "Sumaaya Azzad", "G Nikitha", "Ramin Shaik", "Sumaiya Afreen", "Nafeel"]) assert.ok(!text.includes(n), `${f}: no office-bearer names (${n})`);
}
console.log("clubs ok");
