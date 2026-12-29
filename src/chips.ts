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

  constructor(
    readonly el: HTMLElement,
    private input: HTMLInputElement,
    readonly links: CitedLink[],
    /** Where the next link goes */
    private at: number,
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
    this.draw();
  }

  has(link: CitedLink): boolean {
    return this.links.some((l) => sameTarget(l, link));
  }

  /** Adds a link; one that's already there stays where it is. */
  add(link: CitedLink): void {
    if (this.has(link)) return;
    this.links.splice(this.at++, 0, link);
    this.changed(-1);
  }

  /** Handles a key pressed in the empty search box; false if it isn't one for the chips. */
  private key(e: KeyboardEvent): boolean {
    const last = this.links.length - 1;
    if (last < 0 || e.ctrlKey || e.metaKey || e.altKey) return false;
    const i = this.picked;
    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (step && e.shiftKey) {
      if (i >= 0 && this.links[i + step]) this.move(i, i + step);
    } else if (step) {
      if (i < 0) this.pick(step < 0 ? last : -1);
      else this.pick(i + step > last ? -1 : Math.max(0, i + step));
    } else if (e.key === "Backspace" || (e.key === "Delete" && i >= 0)) {
      // The first Backspace only picks the last chip, so holding the key to clear the search is safe.
      if (i >= 0) this.remove(i);
      else if (!e.repeat) this.pick(last);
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
    if (i < this.at) this.at--;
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

  private draw(): void {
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
        if (e.button === 0 && !remove.contains(e.target as Node)) this.press(i, chip, e);
      });
    });
  }

  /**
   * A press on a chip picks it, or drags it by mouse or touch, the other chips making room as it
   * goes. The row holds the pointer, since the chip itself moves in the page.
   */
  private press(i: number, chip: HTMLElement, down: PointerEvent): void {
    const others = (Array.from(this.el.children) as HTMLElement[]).filter((c) => c !== chip);
    let to = i;
    let dragging = false;
    const over = new AbortController();
    const { signal } = over;
    this.el.setPointerCapture(down.pointerId);
    this.el.addEventListener("pointermove", (e) => {
      if (!dragging && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < DRAG_START) return;
      if (!dragging) chip.addClass("is-dragged");
      dragging = true;
      const gap = others.filter((c) => isBefore(c, e)).length;
      if (gap === to) return;
      to = gap;
      this.el.insertBefore(chip, others[gap] ?? null);
    }, { signal });
    this.el.addEventListener("pointerup", () => {
      over.abort();
      if (to === i) this.pick(i);
      else this.move(i, to);
      this.input.focus();
    }, { signal });
    this.el.addEventListener("pointercancel", () => {
      over.abort();
      this.draw();
    }, { signal });
  }
}

/** Whether the chip comes before the pointer, in reading order across the row's lines */
function isBefore(chip: HTMLElement, pointer: PointerEvent): boolean {
  const box = chip.getBoundingClientRect();
  if (pointer.clientY < box.top) return false;
  return pointer.clientY > box.bottom || pointer.clientX > box.left + box.width / 2;
}
