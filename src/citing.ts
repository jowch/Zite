/** The links of the citation being written in the picker. Pure helpers with no Obsidian or DOM APIs. */
import { type ItemRef, escapeLinkText, indexCitations, itemUri } from "./citations.ts";

export interface CitedLink {
  item: ItemRef;
  /** Key of the Zotero annotation the link points into, if any */
  annotation?: string;
  text: string;
  /** The link as written in the note. An existing one is kept as it was, whatever its text says. */
  source: string;
}

/** A citation already in the note, open for editing */
export interface OpenCitation {
  from: number;
  to: number;
  source: string;
  links: CitedLink[];
  /** Where among the links the cursor is, so that new ones go there */
  at: number;
}

export function newLink(item: ItemRef, annotation: string | undefined, text: string): CitedLink {
  return { item, annotation, text, source: `[${escapeLinkText(text)}](${itemUri(item, annotation)})` };
}

export function sameTarget(a: CitedLink, b: CitedLink): boolean {
  return itemUri(a.item, a.annotation) === itemUri(b.item, b.annotation);
}

/**
 * The citation the cursor is in or next to: the one that a link written at the offset would join,
 * since links with only spaces or tabs between them are one citation.
 */
export function citationAt(text: string, offset: number): OpenCitation | null {
  const blank = (from: number, to: number) => /^[ \t]*$/.test(text.slice(from, to));
  const group = indexCitations(text).groups.find((g) =>
    offset < g.from ? blank(offset, g.from) : offset <= g.to || blank(g.to, offset),
  );
  if (!group) return null;
  return {
    from: group.from,
    to: group.to,
    source: text.slice(group.from, group.to),
    links: group.links.map((l) => ({ item: l.item, annotation: l.annotation, text: l.text, source: text.slice(l.from, l.to) })),
    at: group.links.filter((l) => l.from < offset).length,
  };
}

export interface TextChange {
  from: number;
  to: number;
  text: string;
}

/** The change that makes the citation hold these links, or null if it already does. */
export function citationChange(text: string, open: OpenCitation, links: CitedLink[]): TextChange | null {
  const unchanged = links.length === open.links.length && links.every((l, i) => l.source === open.links[i].source);
  if (unchanged) return null;
  let { from, to } = open;
  if (!links.length) {
    // Take one of the spaces around the citation too: "one [..] two" or "one [..].", but not "- [..]".
    const before = text[from - 1] ?? "\n";
    const after = text[to] ?? "\n";
    if (/\s/.test(before) && /[ \t]/.test(after)) to++;
    else if (/[ \t]/.test(before) && !/\s/.test(after)) from--;
  }
  return { from, to, text: links.map((l) => l.source).join(" ") };
}
