import { browser } from "@wdio/globals";
import { obsidianPage } from "wdio-obsidian-service";
import { fakeZotero } from "../fake-zotero.ts";
import { VIEW, citations, notices, resetAll, setMode } from "../helpers.ts";

/** Opens Draft.md with the cursor at the end of its text, then runs a Zite command there. */
async function pickerIn(command: string): Promise<void> {
  await obsidianPage.openFile("Draft.md");
  await setMode("live");
  await browser.executeObsidian(({ app, obsidian }) => {
    const editor = app.workspace.getActiveViewOfType(obsidian.MarkdownView)!.editor;
    editor.focus();
    editor.setCursor(editor.lastLine(), editor.getLine(editor.lastLine()).length);
  });
  await browser.executeObsidianCommand(`zite:${command}`);
  await $(".prompt-input").waitForDisplayed();
}

async function suggestions(): Promise<string[]> {
  return browser.execute(() => [...document.querySelectorAll(".suggestion-item")].map((el) => el.textContent ?? ""));
}

async function noteText(): Promise<string> {
  return browser.executeObsidian(({ app, obsidian }) => app.workspace.getActiveViewOfType(obsidian.MarkdownView)!.editor.getValue());
}

describe("Citation picker", function () {
  beforeEach(resetAll);
  afterEach(async function () {
    await browser.keys("Escape");
  });

  /** Adds the first result, then writes the citation. */
  async function citeFirst(): Promise<void> {
    await browser.keys("Enter");
    await browser.waitUntil(async () => (await suggestions())[0] === "Insert citation (1 paper)");
    await browser.keys("Enter");
  }

  it("finds an item by title words and inserts its citation link", async function () {
    await pickerIn("insert-citation");
    await browser.keys("alphafold protein");
    await browser.waitUntil(async () => (await suggestions()).length > 0, { timeoutMsg: "no suggestions" });
    const [first] = await suggestions();
    expect(first).toContain("Highly accurate protein structure prediction with AlphaFold");
    await citeFirst();
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toMatch(/\[[^\]]*Jumper[^\]]*\]\(zotero:\/\/select\/library\/items\/JUMPER21\)/);
    // Live preview shows the link's source while the cursor touches it; move away to see it drawn.
    await browser.executeObsidian(({ app, obsidian }) => app.workspace.getActiveViewOfType(obsidian.MarkdownView)!.editor.setCursor(0, 0));
    await browser.waitUntil(async () => (await citations("live")).includes("[1]"), { timeoutMsg: "the new citation was not rendered" });
  });

  it("finds an author by a full surname that Zotero splits, and links it whole", async function () {
    await pickerIn("insert-citation");
    await browser.keys("van dijk");
    await browser.waitUntil(async () => (await suggestions()).length > 0, { timeoutMsg: "no suggestions" });
    expect((await suggestions())[0]).toContain("van Dijk, Sharma · Cell · 2018");
    await citeFirst();
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toContain("[van Dijk, Cell, 2018](zotero://select/library/items/VANDIJK8)");
  });

  it("finds and highlights names typed without their accents and apostrophes", async function () {
    await pickerIn("insert-citation");
    for (const query of ["obrien mueller soerensen", "OBrien Muller Sorensen"]) {
      await $(".prompt-input").setValue(query);
      await browser.waitUntil(async () => (await suggestions()).length === 1, { timeoutMsg: `not one suggestion for ${query}` });
      const highlighted = await browser.execute(() => [...document.querySelectorAll(".suggestion-item .suggestion-highlight")].map((el) => el.textContent));
      expect(highlighted).toEqual(["O’Brien", "Müller", "Sørensen"]);
    }
    await citeFirst();
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toContain("[O’Brien, Cell, 2012](zotero://select/library/items/OBRIEN12)");
  });

  it("finds a paper by its DOI or PMID and cites it", async function () {
    await pickerIn("insert-citation");
    for (const id of ["PMID: 13054692", "https://doi.org/10.1038/171737A0"]) {
      await $(".prompt-input").setValue(id);
      await browser.waitUntil(async () => (await suggestions()).length === 1, { timeoutMsg: `not one suggestion for ${id}` });
      expect((await suggestions())[0]).toContain("Molecular Structure of Nucleic Acids");
      expect(await $$(".suggestion-item .suggestion-highlight")).toHaveLength(0);
    }
    await citeFirst();
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toContain("(zotero://select/library/items/WATSON53)");
  });

  it("finds items in a group library", async function () {
    await pickerIn("insert-citation");
    await browser.keys("attention vaswani");
    await browser.waitUntil(async () => (await suggestions()).length > 0, { timeoutMsg: "no suggestions" });
    expect((await suggestions())[0]).toContain("Lab group");
    await citeFirst();
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toContain("(zotero://select/groups/4711/items/VASWANI7)");
  });

  it("searches highlights in the cache and cites the highlight", async function () {
    await pickerIn("insert-annotation-citation");
    await browser.keys("evoformer");
    await browser.waitUntil(async () => (await suggestions()).length > 0, { timeoutMsg: "no highlight suggestions" });
    expect((await suggestions())[0]).toContain("the Evoformer block exchanges information");
    await citeFirst();
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toContain("(zotero://select/library/items/JUMPER21?annotation=HLFOLD02)");
    // Searched here, from the cache: Zotero was never asked to search.
    expect(fakeZotero().requests.filter((r) => r.params.q !== undefined)).toEqual([]);
  });

  it("says when nothing matches", async function () {
    await pickerIn("insert-citation");
    await browser.keys("qwertyuiop");
    await browser.waitUntil(async () => (await browser.execute(() => document.querySelector(".suggestion-empty")?.textContent ?? "")) !== "");
    expect(await $(".suggestion-empty").getText()).toBe("No matching items in Zotero");
  });

  it("leaves the note alone on Escape", async function () {
    await pickerIn("insert-citation");
    await browser.keys("alphafold");
    await browser.keys("Escape");
    await $(".prompt-input").waitForDisplayed({ reverse: true });
    expect(await noteText()).toBe("Nothing cited here yet.\n");
    expect(await $$(`${VIEW.live} .zite-cite`)).toHaveLength(0);
  });

  describe("with several papers", function () {
    const WATSON = "[Watson, Nature, 1953, p. 4](zotero://select/library/items/WATSON53)";
    const SHANNON = "[my \\[own\\] words](zotero://select/library/items/SHANNON4)";
    const HIGHLIGHT = "[Jumper, Nature, 2021](zotero://select/library/items/JUMPER21?annotation=HLFOLD02)";
    const NOTE = `Models learn structure ${WATSON} ${SHANNON} ${HIGHLIGHT}, as shown.\n`;

    let notes = 0;

    /** Opens Cite in a note with this text, with the cursor at the offset */
    async function citeAt(text: string, offset: number): Promise<void> {
      // A new note each time: writing to the open one makes Obsidian merge the two.
      const note = `Several ${++notes}.md`;
      await obsidianPage.write(note, text);
      await obsidianPage.openFile(note);
      await setMode("live");
      await browser.waitUntil(async () => (await noteText()) === text);
      await reopenAt(offset);
    }

    async function reopenAt(offset: number): Promise<void> {
      await browser.executeObsidian(({ app, obsidian }, offset) => {
        const editor = app.workspace.getActiveViewOfType(obsidian.MarkdownView)!.editor;
        editor.focus();
        editor.setCursor(editor.offsetToPos(offset));
      }, offset);
      await browser.executeObsidianCommand("zite:insert-citation");
      await $(".prompt-input").waitForDisplayed();
    }

    /** The chips' text, with a * on the picked one */
    const chips = () =>
      browser.execute(() =>
        [...document.querySelectorAll(".zite-chip")].map((el) => (el.textContent ?? "") + (el.classList.contains("is-picked") ? "*" : "")),
      );

    async function search(query: string): Promise<void> {
      await $(".prompt-input").setValue(query);
      await browser.waitUntil(async () => (await $$(".suggestion-item .zite-suggestion-title").length) > 0, { timeoutMsg: `nothing for ${query}` });
    }

    const closed = () => $(".prompt-input").waitForDisplayed({ reverse: true });

    it("adds papers with Enter or a click, and Enter in the empty search cites them as one", async function () {
      await citeAt("DNA.\n", 3);
      await search("molecular structure watson");
      await browser.keys("Enter");
      await browser.waitUntil(async () => (await chips()).length === 1);
      expect(await $(".prompt-input").getValue()).toBe("");
      expect(await suggestions()).toEqual(["Insert citation (1 paper)"]);
      // One chip fits, so there is nothing to scroll.
      expect(await browser.execute(() => { const row = document.querySelector(".zite-chips")!; return row.scrollHeight - row.clientHeight; })).toBe(0);
      expect(await $(".zite-chips.is-scrolling").isExisting()).toBe(false);
      await search("shannon communication");
      await $(".suggestion-item:first-child").click();
      await browser.waitUntil(async () => (await chips()).length === 2);
      await browser.keys("Tab");
      await search("evoformer");
      await browser.keys("Enter");
      await browser.waitUntil(async () => (await chips()).length === 3);
      // Already in the citation: marked, and not added twice.
      await search("evoformer");
      expect(await $$(".zite-suggestion-added")).toHaveLength(1);
      await browser.keys("Enter");
      await browser.waitUntil(async () => (await suggestions())[0] === "Insert citation (3 papers)");
      expect(await noteText()).toBe("DNA.\n");
      await browser.keys("Enter");
      await closed();
      expect(await noteText()).toBe(
        "DNA [Watson, Nature, 1953](zotero://select/library/items/WATSON53)" +
          " [Shannon, Bell System Technical Journal, 1948](zotero://select/library/items/SHANNON4)" +
          ` ${HIGHLIGHT}.\n`,
      );
    });

    it("opens on the citation the cursor is in or next to, and keeps what it doesn't change", async function () {
      await citeAt(NOTE, NOTE.indexOf(WATSON) + 5);
      expect(await chips()).toEqual(["Watson, Nature, 1953, p. 4", "my [own] words", "Jumper, Nature, 2021p. 585"]);
      await browser.keys("Enter");
      await closed();
      expect(await noteText()).toBe(NOTE);

      // Moves the highlight one to the left, then removes the paper after it.
      await reopenAt(NOTE.indexOf(", as"));
      await browser.keys("ArrowLeft");
      await browser.keys(["Shift", "ArrowLeft"]);
      expect(await chips()).toEqual(["Watson, Nature, 1953, p. 4", "Jumper, Nature, 2021p. 585*", "my [own] words"]);
      await browser.keys("ArrowRight");
      await browser.keys("Backspace");
      await browser.keys("Enter");
      await closed();
      expect(await noteText()).toBe(`Models learn structure ${WATSON} ${HIGHLIGHT}, as shown.\n`);
      await browser.executeObsidian(({ app, obsidian }) => app.workspace.getActiveViewOfType(obsidian.MarkdownView)!.editor.undo());
      expect(await noteText()).toBe(NOTE);

      await reopenAt(3);
      expect(await chips()).toEqual([]);
    });

    it("edits the citation when part of a link is selected, and replaces a whole one", async function () {
      const text = `See ${WATSON} here.\n`;
      const SHANNON_NEW = "[Shannon, Bell System Technical Journal, 1948](zotero://select/library/items/SHANNON4)";
      for (const [from, to, before, after] of [
        [5, 11, ["Watson, Nature, 1953, p. 4"], `See ${WATSON} ${SHANNON_NEW} here.\n`],
        [4, 4 + WATSON.length, [], `See ${SHANNON_NEW} here.\n`],
      ] as const) {
        await citeAt(text, 0);
        await browser.keys("Escape");
        await closed();
        await browser.executeObsidian(({ app, obsidian }, from, to) => {
          const editor = app.workspace.getActiveViewOfType(obsidian.MarkdownView)!.editor;
          editor.setSelection({ line: 0, ch: from }, { line: 0, ch: to });
        }, from, to);
        await browser.executeObsidianCommand("zite:insert-citation");
        await $(".prompt-input").waitForDisplayed();
        expect(await chips()).toEqual(before);
        await search("shannon communication");
        await browser.keys("Enter");
        await browser.waitUntil(async () => (await chips()).length === before.length + 1);
        await browser.keys("Enter");
        await closed();
        expect(await noteText()).toBe(after);
      }
    });

    it("moves a chip by dragging it, and removes one with its button", async function () {
      await citeAt(NOTE, NOTE.indexOf(WATSON));
      const chip = (n: number) => $(`.zite-chip:nth-child(${n})`);
      const at = async (n: number) => {
        const [{ x, y }, { width, height }] = [await chip(n).getLocation(), await chip(n).getSize()];
        return { x: Math.round(x + width / 4), y: Math.round(y + height / 2) };
      };
      const [from, to] = [await at(3), await at(1)];
      await browser.action("pointer").move(from).down().move({ ...to, duration: 100 }).up().perform();
      expect(await chips()).toEqual(["Jumper, Nature, 2021p. 585*", "Watson, Nature, 1953, p. 4", "my [own] words"]);
      await chip(2).$(".zite-chip-remove").click();
      expect(await chips()).toHaveLength(2);
      await browser.keys("Enter");
      await closed();
      expect(await noteText()).toBe(`Models learn structure ${HIGHLIGHT} ${SHANNON}, as shown.\n`);
    });

    it("keeps the selected result when a chip is removed", async function () {
      await citeAt(NOTE, NOTE.indexOf(WATSON));
      await search("nature");
      expect((await suggestions()).length).toBeGreaterThan(1);
      await browser.keys("ArrowDown");
      const selected = () => browser.execute(() => [...document.querySelectorAll(".suggestion-item")].findIndex((el) => el.classList.contains("is-selected")));
      expect(await selected()).toBe(1);
      await $(".zite-chip:nth-child(2) .zite-chip-remove").click();
      await browser.waitUntil(async () => (await chips()).length === 2);
      expect(await selected()).toBe(1);
    });

    it("drops the changes on Escape or a click outside", async function () {
      for (const leave of [() => browser.keys("Escape"), () => browser.action("pointer").move({ x: 5, y: 300 }).down().up().perform()]) {
        await citeAt(NOTE, NOTE.indexOf(WATSON));
        await browser.keys("Backspace");
        await browser.keys("Backspace");
        expect(await chips()).toHaveLength(2);
        await leave();
        await closed();
        expect(await noteText()).toBe(NOTE);
      }
    });

    it("edits a citation in a table cell in live preview", async function () {
      await obsidianPage.write("Table.md", `| Paper | Year |\n| --- | --- |\n| Text ${WATSON} | 1953 |\n\nEnd.\n`);
      await obsidianPage.openFile("Table.md");
      await setMode("live");
      await $(`${VIEW.live} .cm-table-widget td`, { strict: false }).waitForDisplayed();
      const at = await browser.execute((sel) => {
        const range = document.createRange();
        const text = document.querySelector(`${sel} .cm-table-widget td .table-cell-wrapper`)!.firstChild!;
        range.setStart(text, 0);
        range.setEnd(text, 2);
        const box = range.getBoundingClientRect();
        return { x: Math.round(box.x + 5), y: Math.round(box.y + box.height / 2) };
      }, VIEW.live);
      await browser.action("pointer").move(at).down().up().perform();
      await $(`${VIEW.live} .cm-table-widget .cm-content`).waitForExist();
      await browser.keys("End");
      await browser.executeObsidianCommand("zite:insert-citation");
      await $(".prompt-input").waitForDisplayed();
      expect(await chips()).toEqual(["Watson, Nature, 1953, p. 4"]);
      await search("shannon communication");
      await browser.keys("Enter");
      await browser.waitUntil(async () => (await chips()).length === 2);
      await browser.keys("Enter");
      await closed();
      const cell = `| Text ${WATSON} [Shannon, Bell System Technical Journal, 1948](zotero://select/library/items/SHANNON4) | 1953 |`;
      await browser.waitUntil(async () => (await noteText()).includes(cell), { timeoutMsg: "the cell didn't get the second paper" });
    });

    it("takes the citation out when every paper is removed", async function () {
      for (const [text, after] of [
        [NOTE, "Models learn structure, as shown.\n"],
        [`One **${WATSON}** two.\n`, "One two.\n"],
      ]) {
        await citeAt(text, text.indexOf(WATSON));
        const n = (await chips()).length;
        for (let i = 0; i <= n; i++) await browser.keys("Backspace");
        expect(await suggestions()).toEqual(["Remove this citation"]);
        await browser.keys("Enter");
        await closed();
        expect(await noteText()).toBe(after);
      }
    });

    it("follows a citation that moves while the picker is open, and leaves one that changes alone", async function () {
      const insert = (text: string, ch: number) =>
        browser.executeObsidian(({ app, obsidian }, text, ch) => app.workspace.getActiveViewOfType(obsidian.MarkdownView)!.editor.replaceRange(text, { line: 0, ch }), text, ch);
      for (const [text, ch, after] of [
        ["New. ", 0, `New. Models learn structure ${WATSON} ${SHANNON}, as shown.\n`],
        ["x", NOTE.indexOf(WATSON) + 1, NOTE.replace("[Watson", "[xWatson")],
      ] as const) {
        await citeAt(NOTE, NOTE.indexOf(WATSON));
        await browser.keys("Backspace");
        await browser.keys("Backspace");
        await insert(text, ch);
        await browser.keys("Enter");
        await closed();
        expect(await noteText()).toBe(after);
      }
      expect(await notices()).toContain("This citation changed in the note");
    });

    it("doesn't cite on a double click or a held key", async function () {
      await citeAt("DNA.\n", 3);
      await search("molecular structure watson");
      await $(".suggestion-item:first-child").doubleClick();
      expect(await chips()).toEqual(["Watson, Nature, 1953"]);
      const hold = (key: string, code: number) =>
        browser.sendCommand("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code: key, windowsVirtualKeyCode: code, autoRepeat: true });
      await hold("Enter", 13);
      await hold("Backspace", 8);
      expect(await chips()).toEqual(["Watson, Nature, 1953"]);
      await browser.keys("Enter");
      await closed();
    });
  });
});
