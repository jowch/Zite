import { browser } from "@wdio/globals";
import { obsidianPage } from "wdio-obsidian-service";
import { fakeZotero } from "../fake-zotero.ts";
import { VIEW, citations, resetAll, setMode } from "../helpers.ts";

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

  it("finds an item by title words and inserts its citation link", async function () {
    await pickerIn("insert-citation");
    await browser.keys("alphafold protein");
    await browser.waitUntil(async () => (await suggestions()).length > 0, { timeoutMsg: "no suggestions" });
    const [first] = await suggestions();
    expect(first).toContain("Highly accurate protein structure prediction with AlphaFold");
    await browser.keys("Enter");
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
    await browser.keys("Enter");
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
    await browser.keys("Enter");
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
    await browser.keys("Enter");
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toContain("(zotero://select/library/items/WATSON53)");
  });

  it("finds items in a group library", async function () {
    await pickerIn("insert-citation");
    await browser.keys("attention vaswani");
    await browser.waitUntil(async () => (await suggestions()).length > 0, { timeoutMsg: "no suggestions" });
    expect((await suggestions())[0]).toContain("Lab group");
    await browser.keys("Enter");
    await browser.waitUntil(async () => (await noteText()).includes("zotero://"));
    expect(await noteText()).toContain("(zotero://select/groups/4711/items/VASWANI7)");
  });

  it("searches highlights in the cache and cites the highlight", async function () {
    await pickerIn("insert-annotation-citation");
    await browser.keys("evoformer");
    await browser.waitUntil(async () => (await suggestions()).length > 0, { timeoutMsg: "no highlight suggestions" });
    expect((await suggestions())[0]).toContain("the Evoformer block exchanges information");
    await browser.keys("Enter");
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
});
