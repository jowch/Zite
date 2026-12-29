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
  /** Whether the note held this source just once, so that it can be found again if it moves */
  only: boolean;
  links: CitedLink[];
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
  const source = text.slice(group.from, group.to);
  return {
    from: group.from,
    to: group.to,
    source,
    only: count(text, source) === 1,
    links: group.links.map((l) => ({ item: l.item, annotation: l.annotation, text: l.text, source: text.slice(l.from, l.to) })),
  };
}

export interface TextChange {
  from: number;
  to: number;
  text: string;
}

function count(text: string, part: string): number {
  return text.split(part).length - 1;
}

/**
 * The same citation in a note that may have changed since, such as by Sync, or null if it isn't there
 * as it was, or can't be told from another like it.
 */
export function relocate(text: string, open: OpenCitation): OpenCitation | null {
  if (text.slice(open.from, open.to) === open.source) return open;
  if (!open.only || count(text, open.source) !== 1) return null;
  const from = text.indexOf(open.source);
  return { ...open, from, to: from + open.source.length };
}

/** Quote marks, and a list, task or heading marker, which need the space after them */
const BLOCK_MARKERS = /^[ \t>]*(?:(?:[-+*]|\d{1,9}[.)])(?:[ \t]+\[.\])?|#{1,6})?[ \t]*$/;

/** What a space doesn't belong before: the end of the line, closing punctuation, or the end of bold and the like */
const NO_SPACE_BEFORE = /^[*_~=|]*(?:$|[\n\r.,;:!?)\]}'"’”»…])|^[*_~=|]+[ \t]/;

/** The change that makes the citation hold these links, or null if it already does. */
export function citationChange(text: string, open: OpenCitation, links: CitedLink[]): TextChange | null {
  const unchanged = links.length === open.links.length && links.every((l, i) => l.source === open.links[i].source);
  if (unchanged) return null;
  let { from, to } = open;
  if (!links.length) {
    // Take one of the spaces around the citation too: "one [..] two" or "one [..]."
    const line = text.slice(text.lastIndexOf("\n", from - 1) + 1, from);
    const after = text.slice(to);
    if (/^$|[ \t]$/.test(line) && /^[ \t]/.test(after)) to++;
    else if (/[ \t]$/.test(line) && NO_SPACE_BEFORE.test(after) && !BLOCK_MARKERS.test(line)) from--;
  }
  return { from, to, text: links.map((l) => l.source).join(" ") };
}
