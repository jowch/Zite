import { test } from "node:test";
import assert from "node:assert/strict";
import { fold, matchRanges, search, toEntry } from "../src/search.ts";
import type { CslItem, ZoteroItem } from "../src/csl.ts";

function item(key: string, csl: Partial<CslItem>): ZoteroItem {
  return { ref: { groupId: null, key }, libraryPath: "users/1", csl: { id: key, ...csl }, bibHtml: "", itemType: "journalArticle" };
}

const lee = toEntry(
  item("AAAAAAAA", {
    title: "Tissue-resident macrophages in the gut",
    author: [{ family: "Lee", given: "Ana" }, { family: "Müller", given: "Jörg" }],
    "container-title": "Nature Immunology",
    journalAbbreviation: "Nat Immunol",
    issued: { "date-parts": [[2019]] },
  }),
  null,
  "2024-01-01T00:00:00Z",
);
const kim = toEntry(
  item("BBBBBBBB", {
    title: "Fleeting signals in T cells",
    author: [{ family: "Kim" }],
    "container-title": "Cell",
    issued: { "date-parts": [[2021]] },
  }),
  "Lab group",
  "2025-01-01T00:00:00Z",
);

test("fold lowercases, strips accents and splits on punctuation", () => {
  assert.equal(fold("Müller-Lee, J."), "muller lee j");
});

test("every word must appear, in any order and any field", () => {
  assert.deepEqual(search([lee, kim], "lee macrophage 2019").map((e) => e.ref.key), ["AAAAAAAA"]);
  assert.deepEqual(search([lee, kim], "2019 nat immunol").map((e) => e.ref.key), ["AAAAAAAA"]);
  assert.deepEqual(search([lee, kim], "muller").map((e) => e.ref.key), ["AAAAAAAA"]);
  assert.deepEqual(search([lee, kim], "macro tis").map((e) => e.ref.key), ["AAAAAAAA"], "prefixes match");
  assert.deepEqual(search([lee, kim], "phage").map((e) => e.ref.key), ["AAAAAAAA"], "so do parts of words");
  assert.deepEqual(search([lee, kim], "lee 2015"), []);
  assert.deepEqual(search([lee, kim], "  "), []);
});

test("whole words rank above word starts, which rank above matches inside a word", () => {
  const cellBio = toEntry(item("CCCCCCCC", { title: "Cellular stress" }), null, "2026-01-01T00:00:00Z");
  const lipid = toEntry(item("DDDDDDDD", { title: "Phospholipid cells" }), null, "2027-01-01T00:00:00Z");
  // Kim's entry has the word "cell"; the newer ones only start a word with it or contain it.
  assert.deepEqual(search([lipid, cellBio, kim], "cell").map((e) => e.ref.key), ["BBBBBBBB", "DDDDDDDD", "CCCCCCCC"]);
  // "lee" is a whole word for Lee and sits inside "Fleeting" for the newer Kim entry.
  assert.deepEqual(search([kim, lee], "lee").map((e) => e.ref.key), ["AAAAAAAA", "BBBBBBBB"]);
});

test("ties go to the most recently modified item", () => {
  assert.deepEqual(search([lee, kim], "in").map((e) => e.ref.key), ["BBBBBBBB", "AAAAAAAA"]);
});

test("entries carry the picker's display text and link text", () => {
  assert.equal(lee.meta, "Lee, Müller · Nature Immunology · 2019");
  assert.equal(lee.linkText, "Lee, Nat Immunol, 2019");
  assert.equal(kim.libraryName, "Lab group");
});

test("respects the limit", () => {
  assert.equal(search([lee, kim], "in", 1).length, 1);
});

test("match ranges point into the original text, accents included", () => {
  assert.deepEqual(matchRanges("Müller and Lee", "muller lee"), [[0, 6], [11, 14]]);
  assert.deepEqual(matchRanges("Fleeting Lee", "lee"), [[1, 4], [9, 12]]);
  assert.deepEqual(matchRanges("Cell cells", "cell"), [[0, 4], [5, 9]]);
  assert.deepEqual(matchRanges("anything", ""), []);
});

test("a pasted DOI, PMID or PMCID finds its paper only, ahead of papers with the number in their text", () => {
  const paper = toEntry(item("EEEEEEEE", { title: "One", DOI: "10.1038/nature1234", PMID: "34265844", PMCID: "PMC8371605" }), null);
  const near = toEntry(item("FFFFFFFF", { title: "Two", DOI: "10.1038/nature12345", PMID: "342658441" }), null);
  const inTitle = toEntry(item("GGGGGGGG", { title: "Sample 34265844" }), null, "2026-01-01T00:00:00Z");
  const keys = (q: string) => search([inTitle, near, paper], q).map((e) => e.ref.key);
  assert.deepEqual(keys("https://doi.org/10.1038/NATURE1234"), ["EEEEEEEE"]);
  assert.deepEqual(keys("10.1038/nature123"), [], "part of a DOI could be another paper's");
  assert.deepEqual(keys("PMC8371605"), ["EEEEEEEE"]);
  assert.deepEqual(keys("doi:10.1/other PMID: 34265844; PMCID: PMC1"), ["EEEEEEEE"], "any one of several IDs will do");
  assert.deepEqual(keys("34265844"), ["EEEEEEEE", "GGGGGGGG"]);
});
