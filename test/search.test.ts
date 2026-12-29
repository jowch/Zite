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

/** Whether a query finds a paper by an author saved with this surname, and what it highlights of the name. */
function byAuthor(family: string, query: string): string | null {
  const entry = toEntry(item("LLLLLLLL", { title: "Six", author: [{ family }] }), null);
  if (!search([entry], query).length) return null;
  return matchRanges(family, query).map(([from, to]) => family.slice(from, to)).join("|");
}

test("a name with special letters is found with or without them, or spelled out", () => {
  const cases: [string, string[]][] = [
    ["Müller", ["müller", "muller", "mueller", "MÜLLER", "Mu\u0308ller"]],
    ["Mu\u0308ller", ["müller", "muller", "mueller"]],
    ["Sørensen", ["sørensen", "sorensen", "soerensen"]],
    ["Ångström", ["ångström", "angstrom", "angstroem", "aangstroem"]],
    ["Nørgård", ["nørgård", "norgard", "norgaard", "noergaard", "noergard"]],
    ["Łukasiewicz", ["łukasiewicz", "lukasiewicz"]],
    ["Weiß", ["weiß", "weiss", "WEIẞ"]],
    ["Þórðarson", ["þórðarson", "thordarson"]],
    ["Yıldız", ["yıldız", "yildiz"]],
    ["Đorđević", ["đorđević", "dordevic"]],
    ["Núñez", ["núñez", "nunez"]],
  ];
  for (const [family, queries] of cases) for (const query of queries) assert.equal(byAuthor(family, query), family, `${family}: ${query}`);
  // Saved spelled out or without the accent, and typed with it.
  assert.equal(byAuthor("Mueller", "müller"), "Mueller");
  assert.equal(byAuthor("Soerensen", "sørensen"), "Soerensen");
  assert.equal(byAuthor("Norgaard", "nørgård"), "Norgaard");
  assert.equal(byAuthor("Muller", "müller"), "Muller");
  assert.equal(byAuthor("Miller", "müller"), null);
});

test("apostrophes, hyphens and spaces in a name are optional", () => {
  for (const family of ["O'Brien", "O’Brien", "OʼBrien", "O′Brien", "O`Brien"]) {
    assert.equal(byAuthor(family, "obrien"), family);
    for (const query of ["o'brien", "o’brien", "oʼbrien", "o brien"]) assert.equal(byAuthor(family, query), `${family[0]}|Brien`, `${family}: ${query}`);
  }
  for (const query of ["o'brien", "o’brien", "o brien", "obrien"]) assert.notEqual(byAuthor("OBrien", query), null, query);
  assert.equal(byAuthor("Hawaiʻi", "hawaii"), "Hawaiʻi");
  assert.equal(byAuthor("ʿAbd", "abd"), "Abd");
  assert.equal(byAuthor("Müller-Lüdenscheidt", "muellerluedenscheidt"), "Müller-Lüdenscheidt");
  assert.equal(byAuthor("Müller-Lüdenscheidt", "luedenscheidt"), "Lüdenscheidt");
  for (const query of ["alkhalili", "al khalili", "al-khalili"]) assert.notEqual(byAuthor("al-Khalili", query), null, query);
  for (const query of ["van dijk", "van-dijk"]) assert.equal(byAuthor("van Dijk", query), "van|Dijk", query);
  // Found, but not highlighted: only haystack() joins a surname across its spaces.
  assert.equal(byAuthor("van Dijk", "vandijk"), "");
  assert.equal(byAuthor("Kramers–Kronig", "kramerskronig"), "Kramers–Kronig");
});

test("a query with a name both with and without its accent finds the spelled-out one", () => {
  for (const query of ["muller müller", "müller muller"]) assert.notEqual(byAuthor("Mueller", query), null, query);
});

test("a word joined across hyphens matches only from the start of a part", () => {
  const history = toEntry(item("PPPPPPPP", { title: "Labour history, 1920-1945" }), null);
  assert.deepEqual(search([history], "history 2019"), []);
  assert.deepEqual(matchRanges("Labour history, 1920-1945", "2019"), []);
  assert.equal(byAuthor("ʿAbd al-Raḥmān", "alrahman"), "al-Raḥmān");
  assert.equal(byAuthor("O'Brien", "obri"), "O'Bri");
  assert.equal(byAuthor("Smith-O'Brien", "obrien"), "O'Brien");
  assert.equal(byAuthor("Al-Sa'di", "al-sadi"), "Al|Sa'di");
  assert.equal(byAuthor("O'Neill-Smith", "neillsmith"), "Neill-Smith");
});

test("a name typed another way ranks as a whole word", () => {
  const mueller = toEntry(item("MMMMMMMM", { title: "Seven", author: [{ family: "Müller" }] }), null, "2020-01-01T00:00:00Z");
  const start = toEntry(item("NNNNNNNN", { title: "Muellerian ducts" }), null, "2026-01-01T00:00:00Z");
  assert.deepEqual(search([start, mueller], "mueller").map((e) => e.ref.key), ["MMMMMMMM", "NNNNNNNN"]);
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

const withIds = toEntry(item("EEEEEEEE", { title: "One", DOI: "10.1101/2020.01.02.1234", PMID: "34265844", PMCID: "PMC8371605" }), null);
const found = (query: string, ...entries: (typeof withIds)[]) => search(entries, query).map((e) => e.ref.key);

test("a DOI, PMID or PMCID finds its paper however it is pasted", () => {
  for (const query of [
    "10.1101/2020.01.02.1234",
    " doi:10.1101/2020.01.02.1234. ",
    "https://doi.org/10.1101/2020.01.02.1234",
    "www.doi.org/10.1101%2F2020.01.02.1234?utm_source=x#top",
    "https://www.biorxiv.org/content/10.1101/2020.01.02.1234v2.full",
    "https://www.biorxiv.org/content/10.1101/2020.01.02.1234.full.pdf",
    "https://example.org/doi/10.1101/2020.01.02.1234/full",
    "https://example.org/content/pdf/10.1101/2020.01.02.1234.pdf",
    "A 50% rise. https://doi.org/10.1101%2F2020.01.02.1234",
    "10.1101/2020.01.02.12345 and 10.1101/2020.01.02.1234",
    "https://journals.example.org/article?id=10.1101/2020.01.02.1234&type=printable",
    "[10.1101/2020.01.02.1234](https://doi.org/10.1101/2020.01.02.1234)",
    "Lee A. One. bioRxiv (2020). https://doi.org/10.1101/2020.01.02.1234. PMID: 1; PMCID: PMC2.",
    "10.9999/other;PMID:34265844",
    "34265844",
    "34265844.",
    "PMID: 34265844",
    "pmid 34265844",
    "https://pubmed.ncbi.nlm.nih.gov/34265844/",
    "https://www.ncbi.nlm.nih.gov/pubmed/34265844",
    "PMC8371605",
    "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8371605/figure/F1/",
    "PMCID: PMC8371605",
    "PMCID:8371605",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC8371605/",
    "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8371605/?report=reader",
  ]) {
    assert.deepEqual(found(query, withIds), ["EEEEEEEE"], query);
  }
});

test("an ID matches whole, never as part of another paper's", () => {
  for (const query of [
    "10.1101/2020.01.02.123",
    "10.1101/2020.01.02.12345",
    "10.1101/2020.01.02.1234.5",
    "10.1101/2020.01.02.1234-5",
    "10.1101/2020.01.02.1234v2a",
    "10.1101/2020.01.02.1234/chapter-3",
    "3426584",
    "PMID: 342658441",
    "PMC83716051",
  ]) {
    assert.deepEqual(found(query, withIds), [], query);
  }
});

test("a bare number of up to four digits is a year, not a PMID", () => {
  const old = toEntry(item("KKKKKKKK", { title: "Five", PMID: "2019" }), null);
  assert.deepEqual(found("2019", old), []);
  assert.deepEqual(found("PMID: 2019", old), ["KKKKKKKK"]);
});

test("DOIs keep their odd characters, and may be saved as a link", () => {
  const DOI = "10.1002/(SICI)1521-3773(19980420)37:7<988::AID-ANIE988>3.0.CO;2-#";
  for (const saved of [DOI, `doi:${DOI}`, `https://doi.org/${encodeURIComponent(DOI)}?utm_source=x`]) {
    const old = toEntry(item("FFFFFFFF", { title: "Two", DOI: saved }), null);
    for (const query of [DOI, `doi:${DOI}`, `https://doi.org/${encodeURIComponent(DOI)}`]) assert.deepEqual(found(query, old), ["FFFFFFFF"], query);
  }
});

test("a DOI is found when saved untidily, or when it looks like a PubMed link", () => {
  const tidy: [string, string][] = [["10.1088/abc., ", "10.1088/abc"], ["10.1088/abc/", "10.1088/abc"], ["10.1088/abc%2Fd", "10.1088/abc/d"], ["10.1093/pubmed/24.1.2", "10.1093/pubmed/24.1.2"]];
  for (const [DOI, query] of tidy) assert.deepEqual(found(query, toEntry(item("HHHHHHHH", { title: "Three", DOI }), null)), ["HHHHHHHH"], DOI);
});

test("a DOI cut off after its prefix matches nothing", () => {
  assert.deepEqual(found("10.1002/(SICI)1521", toEntry(item("JJJJJJJJ", { title: "Four", DOI: "10.1002/ xyz" }), null)), []);
});

test("a paper found by its ID comes before papers with that number in their text", () => {
  const inTitle = toEntry(item("GGGGGGGG", { title: "Sample 34265844" }), null, "2026-01-01T00:00:00Z");
  assert.deepEqual(found("34265844", inTitle, withIds), ["EEEEEEEE", "GGGGGGGG"]);
});
