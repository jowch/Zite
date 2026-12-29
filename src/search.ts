/** In-memory matching for the citation picker. Pure: no Obsidian or DOM APIs, so it runs in tests. */
import type { ItemRef } from "./citations.ts";
import { type CslItem, type ZoteroItem, bareDoi, decoded, linkText, year } from "./csl.ts";
import { type Segment, parseRichText, plainRichText } from "./richtext.ts";

/** Text as query words are looked for in it. Both lists are padded with spaces. */
export interface Haystack {
  /** Folded words, then those spelled out another way ("mueller") */
  words: string;
  /** Words without their apostrophes and hyphens ("obrien" for O'Brien), from each of their parts on, matched only from the start */
  joined: string;
}

export interface PickerEntry {
  ref: ItemRef;
  /** Group name, or null for the personal library */
  libraryName: string | null;
  /** Title as plain text, without Zotero's rich-text markup: what matching and highlights use */
  title: string;
  /** The title's formatted parts (italics, sub- and superscripts), whose text joins to title */
  titleSegments: Segment[];
  /** Authors · journal · year, as shown under the title */
  meta: string;
  /** Text of the citation link the picker inserts */
  linkText: string;
  /** Title, authors, editors, journal and year */
  haystack: Haystack;
  /** DOI, PMID and PMCID, as idText() writes them */
  ids: string[];
  /** ISO time from Zotero, used to break ties so recently edited items come first */
  dateModified: string;
}

/** Letters that aren't a plain letter with an accent, so NFD leaves them whole */
const PLAIN: Record<string, string> = { ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", ħ: "h", ı: "i" };

/** Letters also written as two: Müller or Mueller, Sørensen or Soerensen, Nørgård or Norgaard */
const SPELLED_OUT: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", ø: "oe", å: "aa" };

/** Which of those letters a name may be typed with spelled out. å goes on its own: Norgaard, but Angstroem. */
const SPELLINGS = ["", "å", "äöüø", "äöüøå"];

/** Apostrophes, the marks used as them in transliterated names (which Unicode calls letters), hyphens and en dashes */
const JOINERS = /['’‘`´′ʹ-ʿ\-‐‑–]/g;

/** Lowercases, strips accents and turns punctuation into spaces, so "Müller-Lee" matches "muller lee". */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[ßæœøłđðþħı]/g, (c) => PLAIN[c])
    .replace(/(?:[^\p{L}\p{N}]|[ʹ-ʿ])+/gu, " ")
    .trim();
}

/** Text in each of SPELLINGS, or just as it is without those letters. All have the same number of words. */
function spellings(text: string): string[] {
  const composed = text.normalize("NFC").toLowerCase();
  if (!/[äöüøå]/.test(composed)) return [text];
  return SPELLINGS.map((letters) => composed.replace(/[äöüøå]/g, (c) => (letters.includes(c) ? SPELLED_OUT[c] : c)));
}

export function haystack(text: string): Haystack {
  const words = fold(text);
  // Few words can be typed another way, and folding only those keeps loading a big library quick.
  const special = text.split(/\s+/).filter((w) => /['`\-\u0080-\uffff]/.test(w)).join(" ");
  if (!special) return { words: ` ${words} `, joined: "" };
  const known = new Set(words.split(" "));
  const added = (from: string) => {
    const more = [...new Set([...new Set(spellings(from))].flatMap((form) => fold(form).split(" ")))].filter((w) => !known.has(w));
    for (const w of more) known.add(w);
    return more.join(" ");
  };
  // "Smith-O'Brien" gives smithobrien and obrien. Five parts at most, so that a long chain stays small.
  const joined = special.split(" ").flatMap((w) => {
    const parts = w.split(JOINERS).filter(Boolean);
    return parts.slice(0, -1).map((_, i) => parts.slice(i, i + 5).join(""));
  });
  return { words: ` ${words} ${added(special)} `, joined: ` ${added(joined.join(" "))} ` };
}

/**
 * How well a query word, in any of its forms, matches: 2 for a whole word, 1 for the start of one,
 * 0 for a part inside one, and null for no match.
 */
export function wordScore({ words, joined }: Haystack, forms: string[]): number | null {
  // Most text doesn't match, so that is ruled out first.
  if (!forms.some((w) => words.includes(w) || joined.includes(` ${w}`))) return null;
  if (forms.some((w) => words.includes(` ${w} `) || joined.includes(` ${w} `))) return 2;
  if (forms.some((w) => words.includes(` ${w}`) || joined.includes(` ${w}`))) return 1;
  return 0;
}

/** The query's words, each with the forms any of which matches it: "Müller" is muller or mueller. */
export function queryWords(query: string): string[][] {
  const [first, ...others] = spellings(query).map((form) => fold(form).split(" "));
  const words = new Map<string, string[]>();
  for (const [i, w] of first.entries()) if (w) words.set(w, [...new Set([...(words.get(w) ?? [w]), ...others.map((form) => form[i])])]);
  return [...words.values()];
}

export function toEntry(item: Pick<ZoteroItem, "ref" | "csl">, libraryName: string | null, dateModified = ""): PickerEntry {
  const { csl } = item;
  const titleSegments = parseRichText(csl.title ?? "");
  const title = titleSegments.map((seg) => seg.text).join("") || "Untitled";
  if (!titleSegments.length) titleSegments.push({ text: title, marks: [] });
  const authors = csl.author ?? [];
  const names = authors
    .slice(0, 3)
    .map((a) => a.family ?? a.literal ?? "")
    .filter(Boolean);
  const more = authors.length > 3 ? " et al." : "";
  const container = plainRichText(csl["container-title"] ?? "");
  const meta = [names.join(", ") + more, container, year(csl)].filter(Boolean).join(" · ");
  // A surname with spaces is added with hyphens too, so that "vandijk" finds van Dijk.
  const people = [...authors, ...(csl.editor ?? [])].map((n) => [n.family, n.family?.includes(" ") && n.family.replace(/\s+/g, "-"), n.given, n.literal].filter(Boolean).join(" "));
  const fields = [
    title,
    ...people,
    container,
    plainRichText(csl["container-title-short"] ?? ""),
    plainRichText(csl.journalAbbreviation ?? ""),
    year(csl),
  ];
  return {
    ref: item.ref,
    libraryName,
    title,
    titleSegments,
    meta,
    linkText: linkText(csl),
    haystack: haystack(fields.join(" ")),
    ids: itemIds(csl),
    dateModified,
  };
}

/**
 * Text as IDs are looked for in it: lowercase (DOIs ignore case), web addresses decoded, and
 * PMIDs and PMCIDs with their usual labels and links written "pmid:13054692" and "pmc3084092".
 */
export function idText(text: string): string {
  return text
    .trim()
    .replace(/(?:%[\da-f]{2})+/gi, (codes) => decoded(codes))
    .toLowerCase()
    .replace(/\bpmc(?:id:?\s*(?:pmc)?)?(?=\d)/g, "pmc")
    .replace(/(?:\bpmid:?\s*|\bpubmed\.ncbi\.nlm\.nih\.gov\/|\bnih\.gov\/pubmed\/)(?=\d)/g, "pmid:")
    // A bare number is a PMID only from five digits up: shorter ones are years.
    .replace(/^(?=\d{5,8}[.,;]?$)/, "pmid:");
}

/** An item's DOI, PMID and PMCID, as idText() writes them. */
function itemIds(csl: CslItem): string[] {
  const doi = /10\.\d{4}[\d.]*\/\S*[^\s.,;/]/.exec(idText(bareDoi(csl)))?.[0];
  const pmid = /\d+/.exec(csl.PMID ?? "")?.[0];
  const pmcid = /\d+/.exec(csl.PMCID ?? "")?.[0];
  return [doi, pmid && `pmid:${pmid}`, pmcid && `pmc${pmcid}`].filter((id) => !!id) as string[];
}

/** What may follow a DOI in pasted text: a preprint's version, then a publisher's page name or the DOI's end. */
const AFTER_DOI = /^(?:v\d+)?(?:[./](?:full|fulltext|abs|abstract|meta|e?pdf|html?)\b|[./]?(?:[^\w./-]|$))/;

/**
 * Whether text (from idText()) holds one of the entry's IDs whole: "10.1038/nature1234" isn't in
 * "10.1038/nature12345", nor a book's DOI in its chapter's.
 */
export function hasId(entry: PickerEntry, text: string): boolean {
  return entry.ids.some((id) => text.split(id).slice(1).some((after) => (id.startsWith("10.") ? AFTER_DOI : /^(?!\d)/).test(after)));
}

/**
 * Returns entries that contain every word of the query, in any order and any field.
 * A word that is a whole word of the item scores 2, one that starts a word scores 1, and one inside
 * a word scores 0, so "li" finds Li before "cell line". Ties go to the most recently modified item.
 * Entries with a DOI, PMID or PMCID in the query come before all of these.
 */
export function search(entries: Iterable<PickerEntry>, query: string, limit = 50): PickerEntry[] {
  const words = queryWords(query);
  if (!words.length) return [];
  const pasted = idText(query);
  const hits: { entry: PickerEntry; score: number }[] = [];
  outer: for (const entry of entries) {
    if (hasId(entry, pasted)) {
      hits.push({ entry, score: 2 * words.length + 1 });
      continue;
    }
    let score = 0;
    for (const forms of words) {
      const found = wordScore(entry.haystack, forms);
      if (found === null) continue outer;
      score += found;
    }
    hits.push({ entry, score });
  }
  hits.sort(
    (a, b) =>
      b.score - a.score ||
      (a.entry.dateModified < b.entry.dateModified ? 1 : a.entry.dateModified > b.entry.dateModified ? -1 : 0),
  );
  return hits.slice(0, limit).map((h) => h.entry);
}

/** Character ranges of text that match the query's words, merged and in order, for highlighting. */
export function matchRanges(text: string, query: string): [number, number][] {
  const words = queryWords(query);
  if (!words.length) return [];
  // Fold letter by letter (with its accents), once for each way a word can be typed,
  // remembering which letter each folded character came from.
  const letters = text.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
  const different = [...new Set(letters)];
  const spelled = different.map((l) => spellings(l).map(fold));
  const forms = (spelled.some((f) => f.length > 1) ? SPELLINGS : [""]).map((_, i) => new Map(different.map((l, k) => [l, (spelled[k][i] ?? spelled[k][0]) || " "])));
  const joiners = different.filter((l) => l.replace(JOINERS, "") === "");
  const passes = forms.map((form) => ({ form, joined: false }));
  if (joiners.length) passes.push(...forms.map((form) => ({ form: new Map([...form, ...joiners.map((l) => [l, ""] as const)]), joined: true })));
  const partStarts = new Set<number>();
  let offset = 0;
  for (const [i, letter] of letters.entries()) {
    if (i === 0 || forms[0].get(letters[i - 1]) === " ") partStarts.add(offset);
    offset += letter.length;
  }
  const ranges: [number, number][] = [];
  for (const { form, joined } of passes) {
    let folded = "";
    const starts: number[] = [];
    const ends: number[] = [];
    let i = 0;
    for (const letter of letters) {
      const piece = form.get(letter)!;
      for (let k = 0; k < piece.length; k++) {
        starts.push(i);
        ends.push(i + letter.length);
      }
      folded += piece;
      i += letter.length;
    }
    for (const w of words.flat()) {
      for (let at = folded.indexOf(w); at !== -1; at = folded.indexOf(w, at + 1)) {
        // As in haystack(), joined parts match only from the start of one.
        if (joined && !partStarts.has(starts[at])) continue;
        ranges.push([starts[at], ends[at + w.length - 1]]);
      }
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const prev = merged[merged.length - 1];
    if (prev && r[0] <= prev[1]) prev[1] = Math.max(prev[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}
