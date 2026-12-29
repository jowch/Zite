<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/logo.svg" width="96" height="96" alt="Zite logo: an orange kite on a string">
</p>

<h1 align="center">Zite</h1>

<p align="center">Zotero citations you can copy into Google Docs or Word.</p>

Draft in Obsidian, cite as you write, and hand the draft to Google Docs or Word with live Zotero citations. Zite talks to Zotero directly, so it needs no Better BibTeX, no `.bib` export and no citekeys.

## What it does

### Cite as you type

<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/picker.png" alt="The Cite picker with one paper added as a chip, and &quot;attention&quot; typed to find the next">
</p>

Run **Cite** and type a few words from the title, authors, journal or year, or paste a DOI, PMID or PMCID. It searches all your Zotero libraries, personal and group. Press Enter to add a paper, add more if you like, and press Enter again to cite them. To change a citation later, run **Cite** with the cursor in or next to it.

### Cite a highlight

<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/hover.png" alt="Hovering a citation shows the formatted reference and the cited highlight">
</p>

**Cite highlight** searches the text and comments of your PDF highlights. Hover the citation to see the full reference and the passage you cited, and click it to open the PDF in Zotero at that spot.

### See your references in the note

Citations show as numbers, or in a citation style's own form such as APA, with a bibliography at the end of the note. Any style from [zotero.org/styles](https://www.zotero.org/styles) should work.

### Paste into Google Docs or Word

<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/docs-paste.gif" alt="Pasting a note into Google Docs, choosing Zotero → Refresh, then clicking a citation to show Edit with Zotero">
</p>

Run **Copy with citations**, paste, and choose Zotero → Refresh in the document. Your citations become live Zotero citations in the document's style. Add a bibliography there with Zotero → Add/Edit Bibliography.

For Word, you can also save the note as a file with **Export to Word**, which includes the bibliography. Choose Zotero → Refresh there too.

### Keep your notes plain Markdown

A citation is an ordinary link, such as `[Vaswani, NeurIPS, 2017](zotero://select/library/items/ABCD1234)`, and Zite writes nothing else to the note. Without the plugin, the note still reads well and the link still opens Zotero.

## Get started

You need Obsidian 1.15 or later and, on a computer, Zotero 7 or later (tested with 10 and 11). To use the citations in a document, you also need the Zotero Connector in your browser (Google Docs) or Zotero's Word add-in (Word).

1. In Obsidian, open Settings → Community plugins, click **Browse**, and install and enable [Zite](https://community.obsidian.md/plugins/zite).
2. In Zotero, open Settings → Advanced and turn on **Allow other applications on this computer to communicate with Zotero**. Keep Zotero open while you work.
3. The first time you click a citation, Obsidian asks whether to open `zotero://` links. Tick "Always open zotero:// links".

**On a phone or tablet, or with Zotero closed,** Zite can read your library from zotero.org instead, if you sync it there. Click **Sign in with Zotero** in Zite's settings, or [use your own API key](https://github.com/jowch/Zite/blob/main/docs/guide.md#reading-from-zoteroorg).

## Commands

| Command | What it does |
| --- | --- |
| **Cite** | Cite one or more papers, or change the citation at the cursor. |
| **Cite highlight** | Cite PDF highlights, notes and image annotations. |
| **Copy with citations** | Copy the note for Google Docs or Word, with live Zotero citations. |
| **Export to Word (.docx)** | Save the note as a Word document, with live Zotero citations and a bibliography. |
| **Copy Zotero item key** | Copy the key of the citation at the cursor, to paste into Zotero → Add/Edit Citation. |
| **Reload citations from Zotero** | Fetch everything again, if something looks out of date. |

The [guide](https://github.com/jowch/Zite/blob/main/docs/guide.md) has the details of each command and every setting.

## Privacy

Zite has no telemetry. It connects only to Zotero:

- **The Zotero app on your computer** (`http://localhost:23119`), to search your libraries and format citations.
- **`https://api.zotero.org`**, only if you sign in or add an API key, to read your synced library and format references when the Zotero app isn't available (always on a phone or tablet, or if you choose **Zotero web only**), and to revoke a key Zite created once you sign out or sign in again. It sends your key with each request.
- **`https://www.zotero.org`**, to create a key when you click **Sign in with Zotero**, and to download your citation style's file while reading from zotero.org.

On your device:

- **Your API key** is kept in Obsidian's secret storage, not in Zite's settings file.
- **A search copy of your libraries** (paper details and the text, comments, tags and pages of your highlights) is kept in Obsidian's own storage, outside your vault.
- **Files outside your vault:** to show image annotations, Zite reads the pictures Zotero saves in its data directory (`~/Zotero/cache/` by default). It writes nothing there. Turn off **Show image highlights** and it reads no files outside your vault.
- **On macOS, Copy with citations runs the system's `osascript`** to add the clipboard forms that Safari and Firefox read. It writes no files.
- **On a phone or tablet, Export to Word** puts the file you share in Zite's plugin folder, inside your vault, and deletes it at a later start, once it's a day old.

[Privacy in detail](https://github.com/jowch/Zite/blob/main/docs/privacy.md) says exactly what is read, sent and kept, and when.

## Limitations

- Zite is used day to day only on macOS. It's also tested automatically on Linux and Windows, and has been tried on iPhone but not on Android.
- Copy with citations hasn't been tried on a phone or tablet, and image highlights don't show there.
- Obsidian's **Export to PDF** prints citations as their link text, with no numbers or bibliography.

[Known limitations](https://github.com/jowch/Zite/blob/main/docs/known-limitations.md) has the rest, mostly about highlights and pasting into Google Docs.

## Contributing and license

Bug reports and pull requests are welcome; see [CONTRIBUTING.md](https://github.com/jowch/Zite/blob/main/CONTRIBUTING.md). Zite is [MIT licensed](https://github.com/jowch/Zite/blob/main/LICENSE).
