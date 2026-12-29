# Zite guide

The details behind the [README](../README.md).

## Finding papers

- Search by any words from the title, authors, journal and year, such as `vaswani attention 2017`.
- Or paste a DOI, PMID or PMCID. Zite doesn't look IDs up: it finds the paper in your library whose Zotero item has that ID.
- Each paper you pick becomes a chip. Drag chips to reorder them, or click × to remove one. Enter in the empty search writes the citation.
- To change a citation, run **Cite** with the cursor in or next to it, and its papers come back as chips.
- To cite by typing `/cite`, turn on Obsidian's Slash commands core plugin.

## Commands

| Command | What it does |
| --- | --- |
| **Cite (insert citation)** | Search your libraries and insert a citation of one or more papers at the cursor, or change the citation the cursor is in or next to. Press Tab in the picker to search highlights instead. |
| **Cite highlight (insert citation of a Zotero annotation)** | Search your PDF highlights, notes and image annotations, and cite one or more, or change the citation the cursor is in or next to. |
| **Copy with citations** | Copy the note for Google Docs or Word, with live Zotero citations. Then choose Zotero → Refresh in the document. The copy has no bibliography; add one with Zotero → Add/Edit Bibliography if the document doesn't have one. |
| **Export to Word (.docx)** | Save the note as a Word document next to it, with live Zotero citations and a bibliography. Open it in Word on a computer, then choose Zotero → Refresh. On iPhone and iPad, and on Android with Obsidian 1.16 or later, the share sheet opens instead, so you can save or send the file. An earlier export is kept, not replaced. Images, PDFs, audio, video and web pages are left out. |
| **Copy Zotero item key** | Copy the key of the citation at the cursor, to paste into Zotero → Add/Edit Citation in a document that already uses Zotero. |
| **Reload citations from Zotero** | Clear the search copy and every reference, and fetch them again. Edits made in Zotero normally arrive on their own; use this if something looks out of date. |

Citation links separated only by spaces form one citation, such as `[1, 2]`. Right-click a citation number for its item key and, for highlights, each highlight it cites. Each entry in the bibliography has buttons to copy its formatted reference and its item key.

Hovering a highlight's citation shows the quote or, for an image annotation, the picture once Zotero has drawn it.

## Settings

| Setting | Default | |
| --- | --- | --- |
| Citation display | Brackets | `[1]`, `(1)`, superscript ¹, or **Match citation style**: the style's own form, such as `(Vaswani et al., 2017)` in APA or a superscript number in Nature. |
| Citation style | Nature | A list of common styles, or **Custom…** for any style ID from [zotero.org/styles](https://www.zotero.org/styles). |
| Bibliography heading | References | |
| Include bibliography in export | On | For **Export to Word**. |
| Page numbers from highlights | Off | Citations of a highlight show its page, such as `[1, p. 12]`, and pass it to Zotero when you copy or export. |
| Show image highlights | On | Show an image annotation's picture on hover. Off means Zite reads no files outside your vault. |
| Zotero data directory | `~/Zotero` | Where image annotations are read from. Match Zotero's Settings → Advanced → Files and Folders. |
| Read Zotero from | Zotero app, else the web | The Zotero app on this computer, your synced library on zotero.org, or the app with the web as a fallback when it's closed. The web needs an API key. |
| Sign in with Zotero | | Opens zotero.org to create a read-only key for this device. A key you pick in **Zotero API key** takes its place. |
| Zotero API key | None | A read-only key from **Sign in with Zotero** or [zotero.org/settings/keys](https://www.zotero.org/settings/keys), kept in Obsidian's secret storage. |

## When Zotero is closed

"Zotero offline" appears in Obsidian's status bar. Citations still show their numbers, and hover cards and the bibliography show short references saved on this device until Zotero is running again. To keep working with full references, let Zite read from zotero.org.

## Reading from zotero.org

If you sync your library with zotero.org, Zite can read it through Zotero's web API whenever the Zotero app isn't running. The easiest way is **Sign in with Zotero** in Zite's settings: approve Zite on zotero.org, and your browser sends the new read-only key back to Obsidian.

Or [create an API key](https://www.zotero.org/settings/keys/new) with **Allow library access** on (read-only is enough) and read access to any groups you cite from, and paste it into **Zotero API key** in Zite's settings.

Either way, Obsidian keeps it in its secret storage on this device, not in Zite's settings file. When the app isn't running and Zite reads from the web instead, "Zotero web" shows in the status bar. Zite goes back to the app once it's running. Changes you make in Zotero show up only after Zotero syncs. To always read from the web, set **Read Zotero from** to **Zotero web only**.
