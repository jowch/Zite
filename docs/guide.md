# Zite guide

Every command and setting. To install Zite and connect it to Zotero, see [Get started](../README.md#get-started).

## Cite papers

1. Put the cursor where you want the citation and run **Cite (insert citation)**.
2. Search by words from the title, authors, journal or year, such as `vaswani attention 2017`. Or paste a DOI, PMID or PMCID: Zite finds the paper in your library whose Zotero item has that ID.
3. Press Enter to add the paper. It appears as a chip above the results.
4. Search for more papers to add. Drag chips to reorder them, or click × to remove one.
5. With the search box empty, press Enter to insert the citation.

**To edit a citation,** run **Cite** with the cursor in it or next to it. Its papers appear as chips.

**To cite by typing `/cite`,** turn on Obsidian's Slash commands core plugin.

## Cite highlights

Run **Cite highlight (insert citation of a Zotero annotation)**, or press Tab in the **Cite** search. It searches PDF highlights, notes and image annotations, and adds them the same way.

Hover over the citation to see the quote. For an image annotation, you see the picture once Zotero has drawn it.

## Copy into Google Docs or Word

1. Run **Copy with citations** and paste into the document.
2. In the document, choose Zotero → Refresh.
3. The copy has no bibliography. If the document has none yet, choose Zotero → Add/Edit Bibliography.

To add one citation to a document that already uses Zotero, put the cursor on the citation in your note, run **Copy Zotero item key**, and paste the key into Zotero → Add/Edit Citation.

## Export to Word

Run **Export to Word (.docx)**. Then open the file in Word on a computer and choose Zotero → Refresh.

- **On iPhone and iPad, and on Android with Obsidian 1.16 or later,** the share sheet opens, so you can save or send the file.
- **Everywhere else,** the file is saved next to the note. Zite never replaces an earlier export.
- Images, PDFs, audio, video and web pages are left out.

## Work with citations in a note

- Links with only spaces between them show as one citation, such as `[1, 2]`.
- Right-click a citation number to copy its item key or open a highlight it cites.
- Each bibliography entry has buttons to copy its formatted reference and its item key.
- Edits made in Zotero show up on their own. If something looks out of date, run **Reload citations from Zotero**, which clears Zite's saved copy of your library and every reference, and loads them again.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Citation display | Brackets | Shows citations as `[1]`, `(1)` or superscript ¹. **Match citation style** uses the style's own form, such as `(Vaswani et al., 2017)` in APA. |
| Citation style | Nature | Lists common styles. For any other, choose **Custom…** and enter its ID from [zotero.org/styles](https://www.zotero.org/styles). |
| Bibliography heading | References | Sets the heading above the bibliography. |
| Include bibliography in export | On | Adds the bibliography in **Export to Word**. |
| Page numbers from highlights | Off | Shows a cited highlight's page, such as `[1, p. 12]`, and passes it to Zotero when you copy or export. |
| Show image highlights | On | Shows an image annotation's picture when you hover. When off, Zite reads no files outside your vault. |
| Zotero data directory | `~/Zotero` | Says where to find those pictures. Use the folder shown in Zotero under Settings → Advanced → Files and Folders. |
| Read Zotero from | Zotero app, else the web | Chooses the Zotero app, zotero.org, or the app with zotero.org as the fallback when it's closed. zotero.org needs you to sign in or add an API key. |
| Sign in with Zotero | | Creates a read-only key for this device on zotero.org. |
| Zotero API key | None | Uses a key you created yourself, instead of signing in. |

## When Zotero is closed

If you've signed in or added an API key, Zite reads from zotero.org instead, unless **Read Zotero from** is set to **Zotero app only**.

If Zite can't read from zotero.org either, "Zotero offline" appears in the status bar. Citations keep their numbers, and hover cards and the bibliography show short references saved on this device. Full references return once Zite can reach Zotero or zotero.org.

## Reading from zotero.org

Zite can read your library from zotero.org if you sync it there. Connect it in one of two ways:

- **Sign in (easiest):** in Zite's settings, click **Sign in with Zotero** and approve Zite on zotero.org. Your browser sends a new read-only key back to Obsidian.
- **Use your own key:** [create an API key](https://www.zotero.org/settings/keys/new) with **Allow library access** on, and read access to any groups you cite from. Read-only is enough. Add it under **Zotero API key** in Zite's settings.

On a computer, Zite reads your library there only while the Zotero app isn't running, and shows "Zotero web" in the status bar. To read from zotero.org all the time, set **Read Zotero from** to **Zotero web only**.

Changes you make in Zotero show up after Zotero syncs. See [what else differs](known-limitations.md#reading-from-zoteroorg).
