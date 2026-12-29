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
  /** The note's text when it was opened, to find the citation again if the note changes */
  note: string;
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
 * since links with only spaces or tabs between them are one citation. With a selection, up to `end`,
 * the citation it cuts through a link of, if any: replacing part of a link would break it.
 */
export function citationAt(text: string, offset: number, end = offset): OpenCitation | null {
  const blank = (from: number, to: number) => /^[ \t]*$/.test(text.slice(from, to));
  const { groups } = indexCitations(text);
  const group =
    end === offset
      ? groups.find((g) => (offset < g.from ? blank(offset, g.from) : offset <= g.to || blank(g.to, offset)))
      : groups.find((g) => g.links.some((l) => [offset, end].some((at) => l.from < at && at < l.to)));
  if (!group) return null;
  return {
    from: group.from,
    to: group.to,
    note: text,
    links: group.links.map((l) => ({ item: l.item, annotation: l.annotation, text: l.text, source: text.slice(l.from, l.to) })),
  };
}

export interface TextChange {
  from: number;
  to: number;
  text: string;
}

/**
 * The same citation in a note that may have changed since, such as by Sync, or null if it can't be
 * told which one it is now. It is the same if its text, or else its whole line, was in the note once
 * and still is.
 */
export function relocate(text: string, open: OpenCitation): OpenCitation | null {
  const { from, to, note } = open;
  if (text === note) return open;
  // With a line break at both ends, so that the first and last lines are like the others
  const [was, now] = [`\n${note}\n`, `\n${text}\n`];
  const line = [was.lastIndexOf("\n", from), was.indexOf("\n", to + 1) + 1];
  for (const [start, end] of [[from + 1, to + 1], line]) {
    const part = was.slice(start, end);
    if (!isOnce(was, part) || !isOnce(now, part)) continue;
    // Unless it gained a link at either end
    const found = citationAt(text, from + now.indexOf(part) - start + 1);
    return found && text.slice(found.from, found.to) === note.slice(from, to) ? found : null;
  }
  return null;
}

function isOnce(text: string, part: string): boolean {
  const at = text.indexOf(part);
  return at >= 0 && text.indexOf(part, at + 1) < 0;
}

/** Quote marks, and a list, task or heading marker, which need the space after them */
const BLOCK_MARKERS = /^[ \t>]*(?:(?:[-+*]|\d{1,9}[.)])(?:[ \t]+\[.\])?|#{1,6})?[ \t]*$/;

/** What a space doesn't belong after: the start of the line, another space, or an opening bracket, quote mark or "**" */
const NO_SPACE_AFTER = /(?:^|[\s([{|])[*_~=([{"'“‘«]*$/;

/** What a space doesn't belong before: the end of the line, closing punctuation, or the end of bold and the like */
const NO_SPACE_BEFORE = /^[*_~=|]*(?:$|[\n\r.,;:!?)\]}'"’”»…])|^[*_~=|]+[ \t]/;

/**
 * The range with the brackets, inline footnote, bold and the like that hold only it, such as
 * "(**[..]**)" or "^[[..]]". Marks with a letter or digit on their other side are no pair, by
 * Markdown's own rule: in "**a**[..]**b**", they belong to the text next to the link.
 */
function withWrappers(text: string, from: number, to: number): [number, number] {
  for (;;) {
    const [before, after] = [text.slice(0, from), text.slice(to)];
    if ((before.endsWith("(") && after.startsWith(")")) || (before.endsWith("^[") && after.startsWith("]"))) {
      from -= before.endsWith("(") ? 1 : 2;
      to++;
      continue;
    }
    let n = 0;
    if (/(?:^|[^\p{L}\p{N}*_~=])[*_~=]+$/u.test(before) && /^[*_~=]+(?:$|[^\p{L}\p{N}*_~=])/u.test(after)) {
      while (/[*_~=]/.test(before.charAt(from - n - 1)) && before[from - n - 1] === after[n]) n++;
    }
    if (!n) return [from, to];
    from -= n;
    to += n;
  }
}

/** The change that makes the citation hold these links, or null if it already does. */
export function citationChange(text: string, open: OpenCitation, links: CitedLink[]): TextChange | null {
  const unchanged = links.length === open.links.length && links.every((l, i) => l.source === open.links[i].source);
  if (unchanged) return null;
  let { from, to } = open;
  if (!links.length) {
    [from, to] = withWrappers(text, from, to);
    // Take one of the spaces around it too: "one [..] two" or "one [..]."
    const line = text.slice(text.lastIndexOf("\n", from - 1) + 1, from);
    const after = text.slice(to);
    if (NO_SPACE_AFTER.test(line) && /^[ \t]/.test(after)) to++;
    else if (/[ \t]$/.test(line) && NO_SPACE_BEFORE.test(after) && !BLOCK_MARKERS.test(line)) from--;
  }
  return { from, to, text: links.map((l) => l.source).join(" ") };
}
