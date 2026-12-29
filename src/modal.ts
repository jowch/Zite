import { App, Editor, Notice, SuggestModal, renderMatches, setIcon } from "obsidian";
import { type AnnotationInfo, annotationSummary, linkPage } from "./annotations.ts";
import { ChipRow } from "./chips.ts";
import { itemId } from "./citations.ts";
import { type CitedLink, type OpenCitation, citationAt, citationChange, newLink, relocate } from "./citing.ts";
import { ZoteroError } from "./csl.ts";
import { type Mark, type Segment, highlightRuns } from "./richtext.ts";
import { type PickerEntry, hasId, idText, matchRanges } from "./search.ts";
import type { ZoteroCache } from "./zoterocache.ts";

const MARK_TAG: Record<Mark, keyof HTMLElementTagNameMap> = { i: "em", b: "strong", sub: "sub", sup: "sup", sc: "span" };

/**
 * Renders a title's formatted parts as DOM nodes (never innerHTML), with the query's matches in
 * Obsidian's suggestion-highlight style, so a match can run across italic or subscript parts.
 */
function renderRichMatches(el: HTMLElement, segments: Segment[], ranges: [number, number][]): void {
  for (const run of highlightRuns(segments, ranges)) {
    let parent: HTMLElement = el;
    for (const mark of run.marks) {
      parent = parent.createEl(MARK_TAG[mark], mark === "sc" ? { cls: "zite-small-caps" } : {});
    }
    if (run.highlight) parent.createSpan({ cls: "suggestion-highlight", text: run.text });
    else parent.appendText(run.text);
  }
}


/** What the picker lists: papers, or highlights, both from the search cache. */
export type PickerMode = "items" | "annotations";

type Hit =
  | { kind: "item"; entry: PickerEntry }
  /** entry is the item the annotation's file belongs to, which the citation cites */
  | { kind: "annotation"; annotation: AnnotationInfo; entry: PickerEntry };

/** "done" is the one row an empty search lists while there are chips: Enter or a tap writes the citation. */
type Suggestion = Hit | { kind: "done" };

const PLACEHOLDER: Record<PickerMode, string> = {
  items: "Search Zotero by title, author, journal, year, DOI or PMID",
  annotations: "Search Zotero highlights and comments",
};

const HINT: Record<PickerMode, string> = {
  items: "Type to search your Zotero libraries",
  annotations: "Type to search the text and comments of your Zotero highlights",
};

const NONE: Record<PickerMode, string> = {
  items: "No matching items in Zotero",
  annotations: "No matching highlights in Zotero",
};

/**
 * Writes one citation. Opened in or next to a citation, it starts with that one's papers as chips and
 * rewrites it; anywhere else it inserts a new one.
 */
export class CitationModal extends SuggestModal<Suggestion> {
  private lastError: string | null = null;
  /** The query whose first load failed, so it is not retried on every re-render */
  private failedQuery: string | null = null;
  /** The suggestions on screen */
  private shownNow: Suggestion[] = [];
  private unsubscribe: (() => void) | null = null;
  /** The citation being edited, or null for a new one */
  private editing: OpenCitation | null;
  private chips: ChipRow;

  constructor(
    app: App,
    private index: ZoteroCache,
    private editor: Editor,
    private mode: PickerMode,
  ) {
    super(app);
    this.emptyStateText = HINT[mode];
    this.limit = 50;
    const at = (end: "from" | "to") => editor.posToOffset(editor.getCursor(end));
    this.editing = citationAt(editor.getValue(), at("from"), at("to"));
    this.chips = new ChipRow(
      createDiv(),
      this.inputEl,
      [...(this.editing?.links ?? [])],
      (link) => linkPage(link, (ref) => this.index.highlight(ref)),
      () => this.inputEl.dispatchEvent(new Event("input")),
    );
    this.modalEl.insertBefore(this.chips.el, this.resultContainerEl);
    this.applyMode();
    this.scope.register([], "Tab", () => {
      this.mode = this.mode === "items" ? "annotations" : "items";
      this.applyMode();
      this.inputEl.dispatchEvent(new Event("input"));
      return false;
    });
  }

  private applyMode(): void {
    this.setPlaceholder(PLACEHOLDER[this.mode]);
    this.showInstructions();
  }

  /** The key hints, led by how far a first fill has got while one is under way. */
  private showInstructions(): void {
    const hints = [
      { command: "↑↓", purpose: "to navigate" },
      { command: "↵", purpose: this.canFinish() ? "to finish" : "to add" },
      { command: "tab", purpose: this.mode === "items" ? "to search highlights" : "to search items" },
      { command: "esc", purpose: "to cancel" },
    ];
    const loading = this.index.loading();
    if (loading) {
      const n = (x: number) => x.toLocaleString();
      hints.unshift({ command: "", purpose: `Loading your Zotero library: ${n(loading.loaded)} of ${n(loading.total)}` });
    }
    this.setInstructions(hints);
  }

  onOpen(): void {
    void super.onOpen();
    this.chips.draw();
    // Search what is cached, and pick up anything changed in Zotero since. When the results for the
    // query on screen change (a fill going along, or the sync landing), show them, keeping the one
    // the user arrowed to selected.
    this.unsubscribe = this.index.onChange(() => {
      this.showInstructions();
      this.chips.refresh();
      const text = this.emptyStateText;
      const fresh = this.suggest(this.inputEl.value);
      // Also when the list stays empty but says something else now (loading done, an error).
      if (!sameSuggestions(this.shownNow, fresh) || (!fresh.length && this.emptyStateText !== text)) {
        this.redrawKeepingSelection();
      }
    });
    this.index.refresh().catch(() => {});
  }

  onClose(): void {
    super.onClose();
    this.unsubscribe?.();
  }

  /**
   * Redraws the results, keeping the one the user arrowed to selected. Uses the SuggestModal's
   * chooser, which Obsidian doesn't document; without it the first result is selected.
   */
  private redrawKeepingSelection(): void {
    const chooser = (this as unknown as { chooser?: Chooser }).chooser;
    const before = this.shownNow[chooser?.selectedItem ?? 0];
    this.inputEl.dispatchEvent(new Event("input"));
    if (!before || typeof chooser?.setSelectedItem !== "function") return;
    const index = this.shownNow.findIndex((s) => suggestionKey(s) === suggestionKey(before));
    if (index > 0) chooser.setSelectedItem(index, null);
  }

  /** Whether Enter writes the citation: the search is empty, and there is something to write. */
  private canFinish(): boolean {
    return !this.inputEl.value.trim() && (!!this.editing || this.chips.links.length > 0);
  }

  getSuggestions(query: string): Suggestion[] {
    this.shownNow = this.suggest(query);
    this.showInstructions();
    return this.shownNow;
  }

  /** The results for a query, setting the text shown when there are none. */
  private suggest(query: string): Suggestion[] {
    const q = query.trim();
    if (this.canFinish()) return [{ kind: "done" }];
    if (q.length < 2) {
      this.emptyStateText = HINT[this.mode];
      return [];
    }
    if (!this.index.ready) {
      // Nothing cached yet: the onChange listener shows results as the first fill brings them. A
      // failed load is reported once per query.
      if (this.failedQuery === query && this.lastError) {
        this.emptyStateText = this.lastError;
        return [];
      }
      this.emptyStateText = "Loading your Zotero libraries…";
      this.index.refresh().catch((e) => {
        const msg = e instanceof ZoteroError ? e.message : String(e);
        if (msg !== this.lastError) new Notice(msg, 8000);
        this.lastError = msg;
        this.failedQuery = this.inputEl.value;
        this.inputEl.dispatchEvent(new Event("input"));
      });
      return [];
    }
    this.lastError = null;
    // Shown only when nothing matches: say so, or why some libraries may be missing.
    this.emptyStateText = this.index.lastError ?? (this.index.loading() ? "No match yet. Still loading your Zotero libraries…" : NONE[this.mode]);
    if (this.mode === "items") return this.index.search(q, this.limit).map((entry) => ({ kind: "item", entry }));
    return this.index.searchHighlights(q, this.limit).map(({ annotation, entry }) => ({ kind: "annotation", annotation, entry }));
  }

  renderSuggestion(suggestion: Suggestion, el: HTMLElement): void {
    if (suggestion.kind === "done") {
      el.addClass("zite-suggestion-done");
      setIcon(el.createSpan(), "check");
      el.createSpan({ text: this.doneText() });
      return;
    }
    const { entry } = suggestion;
    const typed = this.inputEl.value;
    // Found by its DOI or PMID, which isn't shown: bits of the ID in other text are no match.
    const query = hasId(entry, idText(typed)) ? "" : typed;
    el.addClass("zite-suggestion");
    if (suggestion.kind === "item") {
      const titleEl = el.createDiv({ cls: "zite-suggestion-title" });
      renderRichMatches(titleEl, entry.titleSegments, matchRanges(entry.title, query));
      renderMatches(el.createDiv({ cls: "zite-suggestion-meta" }), entry.meta, matchRanges(entry.meta, query));
    } else {
      const a = suggestion.annotation;
      const summary = annotationSummary(a);
      renderMatches(el.createDiv({ cls: "zite-suggestion-title zite-suggestion-quote" }), summary, matchRanges(summary, query));
      if (a.text && a.comment) {
        renderMatches(el.createDiv({ cls: "zite-suggestion-meta" }), a.comment, matchRanges(a.comment, query));
      }
      const where = [a.pageLabel ? `p. ${a.pageLabel}` : "", entry.title].filter(Boolean).join(" · ");
      el.createDiv({ cls: "zite-suggestion-meta", text: where });
    }
    if (entry.libraryName) el.createDiv({ cls: "zite-suggestion-library", text: entry.libraryName });
    if (this.chips.has(linkTo(suggestion))) {
      el.addClass("is-added");
      setIcon(el.createDiv({ cls: "zite-suggestion-added", attr: { "aria-label": "Already in this citation" } }), "check");
    }
  }

  private doneText(): string {
    const { links } = this.chips;
    if (!links.length) return "Remove this citation";
    const n = new Set(links.map((l) => itemId(l.item))).size;
    return `${this.editing ? "Update" : "Insert"} citation (${n} ${n === 1 ? "paper" : "papers"})`;
  }

  /** A paper or highlight joins the chips and the search goes on; only the "done" row closes the picker. */
  selectSuggestion(suggestion: Suggestion, evt: MouseEvent | KeyboardEvent): void {
    if (suggestion.kind === "done") {
      // The row takes the results' place as soon as one is added, so not for a held Enter or a double click.
      if (!("repeat" in evt ? evt.repeat : evt.detail > 1)) super.selectSuggestion(suggestion, evt);
      return;
    }
    this.inputEl.value = "";
    this.chips.add(linkTo(suggestion));
    this.inputEl.dispatchEvent(new Event("input"));
    this.inputEl.focus();
  }

  /** Writes the citation. */
  onChooseSuggestion(): void {
    const { links } = this.chips;
    const { editor, editing } = this;
    if (!editing) {
      const cursor = editor.getCursor("from");
      const before = editor.getLine(cursor.line).slice(0, cursor.ch);
      const prefix = before.length && !/\s$/.test(before) ? " " : "";
      editor.replaceSelection(prefix + links.map((l) => l.source).join(" "));
      return;
    }
    const text = editor.getValue();
    const now = relocate(text, editing);
    if (!now) {
      new Notice("This citation changed in the note while you were citing, so Zite left it as it is. Run Cite again.");
      return;
    }
    const change = citationChange(text, now, links);
    if (!change) return;
    editor.replaceRange(change.text, editor.offsetToPos(change.from), editor.offsetToPos(change.to));
    editor.setCursor(editor.offsetToPos(change.from + change.text.length));
  }
}

function linkTo(hit: Hit): CitedLink {
  return newLink(hit.entry.ref, hit.kind === "annotation" ? hit.annotation.ref.key : undefined, hit.entry.linkText);
}

/** The part of SuggestModal's undocumented chooser that redrawKeepingSelection uses */
interface Chooser {
  selectedItem?: number;
  setSelectedItem?(index: number, event: Event | null): void;
}

function suggestionKey(s: Suggestion): string {
  if (s.kind === "done") return s.kind;
  const ref = s.kind === "annotation" ? s.annotation.ref : s.entry.ref;
  return `${s.kind}:${ref.groupId ?? ""}/${ref.key}`;
}

function sameSuggestions(a: Suggestion[], b: Suggestion[]): boolean {
  return a.length === b.length && a.every((s, i) => suggestionKey(s) === suggestionKey(b[i]));
}
