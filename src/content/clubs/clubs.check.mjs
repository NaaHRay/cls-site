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
  assert.ok(c.chapters.length >= 1, `${c.slug}: at least one chapter`);
  assert.equal(c.slab.href, "/join");
  assert.ok(!JSON.stringify(c).includes("!"), `no exclamation marks in ${c.slug}`);
  for (const ch of c.chapters) for (const k of ["title", "body"]) assert.ok(ch[k]?.trim(), `${c.slug} ${ch.n} ${k} empty`);
}
// Copy from "Crescent Literary Society Website Content.md", the scroll chapters of each club page.
assert.deepEqual(writers.chapters.map((c) => c.title), ["Phrase of the Week", "Story Writing", "Obverse", "Poetry Dump"]);
assert.deepEqual(quizzers.chapters.map((c) => c.title), ["Quick Quiz", "Answer reveals", "The Circuit"]);
assert.deepEqual(debaters.chapters.map((c) => c.title), ["Motion Monday", "One Line Debate", "The House"]);
assert.deepEqual(improv.chapters.map((c) => c.title), ["Crescently Speaks", "Yes, and", "Behind the scenes"]);
assert.equal(writers.eyebrow, "The page comes first.");
assert.equal(writers.chapters[3].cadence, "Every two months");
assert.equal(writers.chapters[0].body, "Introduces an interesting word or phrase every week.");
assert.deepEqual(improv.slab, { heading: "You don't need a script. You need a partner.", cta: "Join the Order", href: "/join" });
console.log("clubs ok");
