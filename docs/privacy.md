# Privacy in detail

What Zite sends, saves and reads. Zite has no telemetry and sends nothing over the internet beyond what's listed here.

## What Zite connects to

- **The Zotero app** (`http://localhost:23119`, on your own computer), to search your libraries and format citations.
- **Zotero's web API** (`https://api.zotero.org`), only if you sign in or add an API key. Every request includes your key. Zite uses it:
  - to read your library when the Zotero app isn't running, or always on a phone or tablet or with **Zotero web only**.
  - to format references at those times, and for a short while after the Zotero app starts or stalls.
  - to check which account the key belongs to, even while the Zotero app is running, so that it knows whether the app is signed in to the same one.
  - to revoke a key it created, when you sign out or sign in again.
- **`https://www.zotero.org/oauth`**, only when you click **Sign in with Zotero**, to create your key.
- **`https://www.zotero.org/styles/`**, while reading from zotero.org. Zite downloads your citation style's file once per session, to tell whether it's a footnote style.

Two related connections aren't made by Zite:

- Your browser opens a bibliography entry's Article link (its DOI or URL) when you click it.
- The Zotero app downloads citation styles it doesn't have from zotero.org. Zotero 10 installs each one. Zotero 11 keeps a temporary copy and downloads it again as needed.

## What Zite saves on your device

- **Your API key,** in Obsidian's secret storage, not in Zite's settings file.
- **A copy of your library, for searching,** in Obsidian's own storage (IndexedDB). It holds each paper's title, authors, journal, year, DOI, PMID and PMCID, and each highlight's text, comment, tags and page. It's outside your vault, so syncing the vault doesn't carry it. **Reload citations from Zotero** clears it and loads it again.
- **Exports from the share sheet.** When **Export to Word** opens the share sheet on a phone or tablet, the file is saved in Zite's plugin folder, inside your vault. Zite deletes it when it starts, once the file is a day old.

## What Zite reads outside your vault

To show image annotations, Zite reads the pictures Zotero saves in its data directory (`~/Zotero/cache/` by default), because Zotero's local API doesn't provide them. It reads nothing else there and never writes there. If you turn off **Show image highlights**, Zite reads no files outside your vault.

## The macOS clipboard

Safari and Firefox need citations in forms that Obsidian can't put on the clipboard. So on macOS, **Copy with citations** runs the system's `osascript` to add them. Zite passes it the data directly and writes no files. If the clipboard's text has changed since Zite's copy, it leaves the clipboard alone.
