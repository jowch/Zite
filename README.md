<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/logo.svg" width="96" height="96" alt="Zite logo: an orange kite on a string">
</p>

<h1 align="center">Zite</h1>

<p align="center">Zotero citations you can copy into Google Docs or Word.</p>

Write and cite in Obsidian, then paste into Google Docs or Word with live Zotero citations. No Better BibTeX, `.bib` files or citekeys needed. **[Get started](https://github.com/jowch/Zite#get-started)**

## What it does

### Cite as you type

<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/picker.png" alt="The Cite picker with one paper added as a chip, and &quot;attention&quot; typed to find the next">
</p>

1. In a note, press `Ctrl+P` (or `Cmd+P` on macOS) to open Obsidian's Command palette. On a phone or tablet, pull down from the top of the note.
2. Type "cite" and choose **Cite (insert citation)**.
3. Search all your Zotero libraries by title, author, journal, year, DOI, PMID or PMCID.
4. Press Enter to add each paper, then Enter again to insert them as one citation.

To edit a citation, put the cursor in or next to it and run **Cite** again.

### Cite a highlight

<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/hover.png" alt="Hovering a citation shows the formatted reference and the cited highlight">
</p>

Run **Cite highlight** to search the text and comments of your PDF highlights. Hover over the citation to see the reference and the quote. Click it to open the PDF in Zotero at that highlight.

### Format references in any style

Zite shows citations as numbers or in your citation style, such as APA, with a bibliography below the note. Any style from [zotero.org/styles](https://www.zotero.org/styles) should work.

### Paste into Google Docs or Word

<p align="center">
  <img src="https://raw.githubusercontent.com/jowch/Zite/main/docs/images/docs-paste.gif" alt="Pasting a note into Google Docs, choosing Zotero → Refresh, then clicking a citation to show Edit with Zotero">
</p>

1. In Obsidian, run **Copy with citations**.
2. Paste into your document.
3. In the document, choose Zotero → Refresh. The citations are now live and use the document's style.
4. To add a bibliography, choose Zotero → Add/Edit Bibliography.

For Word, you can run **Export to Word** instead. It saves a .docx with the bibliography included; open it and choose Zotero → Refresh.

### Keep your notes in Markdown

Each paper you cite is a normal link, such as `[Vaswani, NeurIPS, 2017](zotero://select/library/items/ABCD1234)`. Zite writes nothing else to the note, and the links still open Zotero without it.

## Get started

You need:

- Obsidian 1.15 or later.
- On a computer, Zotero 7 or later (tested with 10 on macOS and 11 on Linux). On a phone or tablet, a library synced to zotero.org.
- For Google Docs, the Zotero Connector in your browser. For Word, Zotero's Word add-in.

To set up:

1. In Obsidian, open Settings → Community plugins → **Browse**, then install and enable [Zite](https://community.obsidian.md/plugins/zite).
2. Connect Zite to Zotero.
   - **On a computer:** in Zotero, open Settings → Advanced and turn on **Allow other applications on this computer to communicate with Zotero**. Keep Zotero open while you work.
   - **On a phone or tablet:** in Zite's settings, tap **Sign in with Zotero**. Zite then reads your synced library from zotero.org.

The first time you click a citation, Obsidian asks about opening `zotero://` links. Tick "Always open zotero:// links".

To keep working on a computer while Zotero is closed, sync your library to zotero.org and click **Sign in with Zotero** in Zite's settings. You can also [use your own API key](https://github.com/jowch/Zite/blob/main/docs/guide.md#reading-from-zoteroorg).

## Commands

Run these from the Command palette (`Ctrl+P`, or `Cmd+P` on macOS).

| Command | What it does |
| --- | --- |
| **Cite** | Insert or edit a citation. |
| **Cite highlight** | Insert or edit a citation of a PDF highlight, note or image. |
| **Copy with citations** | Copy the note to paste into Google Docs or Word. |
| **Export to Word (.docx)** | Save the note as a Word document. |
| **Copy Zotero item key** | Copy the key of the citation at the cursor, to use in Zotero → Add/Edit Citation. |
| **Reload citations from Zotero** | Clear Zite's saved copy of your library and load it again. |

The [guide](https://github.com/jowch/Zite/blob/main/docs/guide.md) covers every command and setting.

## Privacy

Zite has no telemetry and connects only to Zotero:

- **`http://localhost:23119`**, the Zotero app on your computer: to search your libraries and format citations.
- **`https://api.zotero.org`**, only if you sign in or add an API key: to read your library and format references. Zite uses it when the Zotero app isn't available, and always on phones and tablets or with **Zotero web only** on. Even while the app is running, Zite asks it which account the key belongs to. Every request includes your key. If you sign out or sign in again, Zite asks it to revoke the old key.
- **`https://www.zotero.org`**: to create a key when you click **Sign in with Zotero**, and to download your citation style while reading from zotero.org.

On your device:

- **API key:** kept in Obsidian's secret storage, not in Zite's settings file.
- **Your library:** paper details and highlights (text, comments, tags and pages) are saved in Obsidian's storage, outside your vault, for searching.
- **Files outside your vault:** Zite reads the pictures for image highlights from Zotero's data directory (`~/Zotero/cache/` by default), to show them when you hover. It never writes there. To stop this, turn off **Show image highlights**.
- **macOS clipboard:** **Copy with citations** runs the system's `osascript`, so that citations also paste into Google Docs in Safari and Firefox. It writes no files.
- **Phone and tablet exports:** when **Export to Word** opens the share sheet, it saves the file in Zite's plugin folder, inside your vault. Zite deletes these files when it starts, once they're a day old.

See [Privacy in detail](https://github.com/jowch/Zite/blob/main/docs/privacy.md).

## Limitations

- **Tested on macOS and iOS.** Automated tests also run on Windows and Linux. If you use Zite there or on Android, [tell us how it goes](https://github.com/jowch/Zite/issues); feedback and contributions are welcome.
- **On phones and tablets**, Copy with citations hasn't been tested yet, and image highlights don't show.
- **Export to PDF** in Obsidian prints citations as link text, with no numbers or bibliography.

See all [known limitations](https://github.com/jowch/Zite/blob/main/docs/known-limitations.md).

## Contributing and license

Bug reports and pull requests are welcome; see [CONTRIBUTING.md](https://github.com/jowch/Zite/blob/main/CONTRIBUTING.md). Zite is [MIT licensed](https://github.com/jowch/Zite/blob/main/LICENSE).
