import { setIcon } from "obsidian";
import { type CitedLink, sameTarget } from "./citing.ts";

/** How far a press moves before it drags the chip */
const DRAG_START = 5;

/**
 * The picker's row of chips: the links of the citation being written, in order. The search box keeps
 * the focus, so while it's empty its arrow and delete keys act on the chips.
 */
export class ChipRow {
  /** The chip picked with the arrow keys, or -1 */
  private picked = -1;
  /** The highlights' pages on screen */
  private drawnPages = "";
  /** Ends the press on a chip that is under way, if any */
  private pressed: AbortController | null = null;

  constructor(
    readonly el: HTMLElement,
    private input: HTMLInputElement,
    readonly links: CitedLink[],
    /** The page a link's highlight is on, if known */
    private page: (link: CitedLink) => string | undefined,
    private onChange: () => void,
  ) {
    el.addClass("zite-chips");
    input.addEventListener("keydown", (e) => {
      if (e.isComposing || input.value || !this.key(e)) return;
      e.preventDefault();
      e.stopPropagation();
    });
    input.addEventListener("input", () => {
      if (input.value && this.picked >= 0) this.pick(-1);
    });
  }

  has(link: CitedLink): boolean {
    return this.links.some((l) => sameTarget(l, link));
  }

  /** Adds a link at the end; one that's already there stays where it is. */
  add(link: CitedLink): void {
    if (this.has(link)) return;
    this.links.push(link);
    this.changed(-1);
    this.el.lastElementChild?.scrollIntoView({ block: "nearest" });
  }

  /** Handles a key pressed in the empty search box; false if it isn't one for the chips. */
  private key(e: KeyboardEvent): boolean {
    const last = this.links.length - 1;
    if (last < 0 || e.ctrlKey || e.metaKey || e.altKey) return false;
    const i = this.picked;
    const right = this.isRtl() ? -1 : 1;
    const step = e.key === "ArrowLeft" ? -right : e.key === "ArrowRight" ? right : 0;
    if (step && e.shiftKey) {
      if (i >= 0 && this.links[i + step]) this.move(i, i + step);
    } else if (step) {
      if (i < 0) this.pick(step < 0 ? last : -1);
      else this.pick(i + step > last ? -1 : Math.max(0, i + step));
    } else if (e.key === "Backspace" || (e.key === "Delete" && i >= 0)) {
      // The first Backspace only picks the last chip. Holding the key, as to clear the search, does no more.
      if (e.repeat) return true;
      if (i >= 0) this.remove(i);
      else this.pick(last);
    } else {
      return false;
    }
    return true;
  }

  private move(from: number, to: number): void {
    this.links.splice(to, 0, ...this.links.splice(from, 1));
    this.changed(to);
  }

  private remove(i: number): void {
    this.links.splice(i, 1);
    this.changed(Math.min(i, this.links.length - 1));
  }

  private changed(picked: number): void {
    this.pick(picked);
    this.onChange();
  }

  private pick(i: number): void {
    this.picked = i;
    this.draw();
  }

  private isRtl(): boolean {
    return getComputedStyle(this.el).direction === "rtl";
  }

  /** Shows pages that have loaded since. Drawing only then keeps a chip from being replaced mid-click. */
  refresh(): void {
    if (this.pages() !== this.drawnPages) this.draw();
  }

  private pages(): string {
    return this.links.map((link) => this.page(link) ?? "").join("\n");
  }

  draw(): void {
    this.pressed?.abort();
    this.pressed = null;
    this.drawnPages = this.pages();
    const top = this.el.scrollTop;
    this.el.empty();
    this.el.toggle(this.links.length > 0);
    this.links.forEach((link, i) => {
      const chip = this.el.createDiv({ cls: "zite-chip" });
      chip.toggleClass("is-picked", i === this.picked);
      if (link.annotation) setIcon(chip.createSpan({ cls: "zite-chip-icon" }), "highlighter");
      chip.createSpan({ cls: "zite-chip-text", text: link.text });
      const page = this.page(link);
      if (page) chip.createSpan({ cls: "zite-chip-page", text: `p. ${page}` });
      const remove = chip.createSpan({ cls: "zite-chip-remove", attr: { "aria-label": "Remove" } });
      setIcon(remove, "x");
      remove.addEventListener("click", () => {
        this.remove(i);
        this.input.focus();
      });
      chip.addEventListener("pointerdown", (e) => {
        // Keeps the focus, and a phone's keyboard, on the search box.
        e.preventDefault();
        if (e.button === 0 && !this.pressed && !remove.contains(e.target as Node)) this.press(i, chip, e);
      });
    });
    // Many chips scroll, and then a vertical swipe has to scroll them rather than drag one.
    this.el.toggleClass("is-scrolling", this.el.scrollHeight > this.el.clientHeight);
    this.el.scrollTop = top;
    this.el.children[this.picked]?.scrollIntoView({ block: "nearest" });
  }

  /**
   * A press on a chip picks it, or drags it by mouse or touch, the other chips making room as it
   * goes. The row holds the pointer, since the chip itself moves in the page. Drawing the row again
   * ends the press.
   */
  private press(i: number, chip: HTMLElement, down: PointerEvent): void {
    const others = (Array.from(this.el.children) as HTMLElement[]).filter((c) => c !== chip);
    const rtl = this.isRtl();
    let to = i;
    let dragging = false;
    this.pressed = new AbortController();
    const { signal } = this.pressed;
    const on = (type: "pointermove" | "pointerup" | "pointercancel", act: (e: PointerEvent) => void) =>
      this.el.addEventListener(type, (e) => { if (e.pointerId === down.pointerId) act(e); }, { signal });
    this.el.setPointerCapture(down.pointerId);
    on("pointermove", (e) => {
      if (!dragging && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < DRAG_START) return;
      dragging = true;
      chip.addClass("is-dragged");
      const gap = others.filter((c) => isBefore(c, e, rtl)).length;
      if (gap === to) return;
      to = gap;
      this.el.insertBefore(chip, others[gap] ?? null);
    });
    on("pointerup", () => {
      if (to === i) this.pick(i);
      else this.move(i, to);
      this.input.focus();
    });
    // The browser took the press over to scroll the row, so leave the row as it was.
    on("pointercancel", () => {
      this.pressed?.abort();
      this.pressed = null;
      chip.removeClass("is-dragged");
      this.el.insertBefore(chip, others[i] ?? null);
    });
  }
}

/** Whether the chip comes before the pointer, in reading order across the row's lines */
function isBefore(chip: HTMLElement, pointer: PointerEvent, rtl: boolean): boolean {
  const box = chip.getBoundingClientRect();
  if (pointer.clientY < box.top) return false;
  if (pointer.clientY > box.bottom) return true;
  const middle = box.left + box.width / 2;
  return rtl ? pointer.clientX < middle : pointer.clientX > middle;
}
