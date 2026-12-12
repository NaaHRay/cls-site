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
