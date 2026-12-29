# Known limitations

The short list is in the [README](../README.md#limitations).

## Platforms and Zotero versions

- **Tested by hand on macOS and iPhone.** Automated tests also run on Windows and Linux. Android hasn't been tried.
- **Copy with citations is tested by hand on macOS only,** with Word and with Google Docs in Chrome, Safari and Firefox. On Windows and Linux, automated tests check that the whole copy reaches Chromium, so Google Docs in Chrome and Word on Windows should work. It hasn't been tried on a phone or tablet.
- **On Windows and Linux, citations don't link in Google Docs in Firefox.** Only the text and formatting arrive. Use Chrome there.
- **Zotero 7 is the oldest version that can work,** because it introduced the local API Zite uses. Zotero 10 is tested on macOS and Linux, and Zotero 11 only on Linux.
- **In Zotero 11, a style you haven't installed needs the internet.** Zotero 11 keeps a downloaded style for only about 15 minutes. After that, with no connection, Zite shows short references. Styles that come with Zotero, such as Nature, APA and IEEE, always work. Install any other, such as Science, Cell or PNAS, in Zotero under Settings → Cite → Get additional styles.

## Without the Zotero app or zotero.org

When Zite can't read from either, it shows short references, not ones in your citation style, because it doesn't save formatted references. A paper missing from its saved copy of your library shows its link text. Everything fills in once Zite can reach one of them.

## Reading from zotero.org

- **Only synced changes show up.** A new paper or highlight appears after Zotero syncs it.
- **Styles installed only in the Zotero app aren't available.** Use one from [zotero.org/styles](https://www.zotero.org/styles).
- **Image highlights come from the Zotero app's files,** so they don't show on a phone or tablet.
- **Some edits from other devices wait for the Zotero app.** This happens on a computer the first time Zite switches from the app to zotero.org (or the first time after a reload), if the app hadn't synced recently. It also happens whenever the other device's clock is behind. They appear once the app runs and syncs.
- **Using two Zotero accounts:** if the app is signed in to a different account than your key, My Library comes only from the app. Until Zite has checked this, when the app first runs with the key or after a reload, papers from the key's My Library can briefly show too.
- **Reloading empties search until it finishes.** A big library takes about 10 seconds from the app, or a minute or two from zotero.org.
- **On iPhone, a citation opens in the Zotero app** if it's installed. Links to group libraries haven't been tried.

## Copying into Google Docs and Word

- **Google could break the Google Docs copy.** Zite writes Google Docs' own clipboard format, which is undocumented and can change at any time. If citations stop linking when you paste, update Zite or [report it](https://github.com/jowch/Zite/issues). Meanwhile, you can add citations one at a time: run **Copy Zotero item key**, then paste the key into Zotero → Add/Edit Citation. **Export to Word** isn't affected.
- **Copy again before you paste a second time.** If you paste one copy twice into the same Google Doc, Zotero may ask at the next Refresh whether to keep your modifications, once per citation. Answer No.
- **Citations from a group library you can't read are left out.** Zite names them after copying.
- **The copy has no bibliography.** Add one with Zotero → Add/Edit Bibliography, or use **Export to Word**, which includes one.
- **Some formatting is lost when you paste.** Google Docs turns tables into separate lines. Google Docs and Word both drop highlight colors. Word renumbers a line that starts with a very large number, such as `20241225.`, from 1. **Export to Word** has none of these problems.
- **Images, PDFs, audio, video and web pages are left out** of copies and exports, and a message says how many. The exception is images from the web, which do paste into Word.

## Export to Word

- **Don't open the file in Google Docs.** Its citations stay plain text there, and Zotero can't refresh them ("You must insert a citation before performing this operation"). Use **Copy with citations** for Google Docs.
- **Some content changes.** Equations become their TeX, such as `$k_1$`. Merged cells in HTML tables come apart. Tables wider than Word's 63 columns become plain paragraphs.
- **Footnote styles need one more step.** With a style such as Chicago notes, citations first appear in the text. After Zotero → Refresh, choose Zotero → Document Preferences and click OK to move them into footnotes.
- **Tested in Word on macOS only.**

## Highlights

- **Clicking a highlight does nothing if its PDF isn't on this computer.** Right-click the citation, choose **Show item in Zotero**, and open the PDF once. The link works from then on.
- **An image highlight shows only after Zotero has drawn it on this computer,** such as when you create it or open its PDF. Until then, the hover card says "Image will load after opening the PDF in Zotero."
- **Highlights in a PDF with no parent item don't show in the search,** because the bibliography would have nothing to list. In Zotero, right-click the PDF and choose **Retrieve Metadata for PDF** or **Create Parent Item…**.

## Display in Obsidian

- **Export to PDF** prints citations as link text, with no numbers or bibliography. For a formatted PDF, use **Copy with citations** and export from Google Docs or Word.
- **Embedded notes and page previews** show citations as link text. In a page preview, numbers appear once you click into it to edit.
- **Tables in live preview** show citations as link text, because a number drawn in a cell could overwrite the citation. Reading view shows the numbers.
- **Citing in a table cell right after typing a space can damage the table.** This is [a bug in Obsidian's table editor](https://forum.obsidian.md/t/live-preview-table-editor-deletes-text-from-other-rows-after-an-arrow-key-or-app-switch-trailing-space-in-the-longest-cell/119877). It happens in live preview when the cell is the longest in its column, ends in a space, and a search box such as **Cite** or the Command palette opens. Your next change can then land in the wrong cell.
  - **To avoid it,** don't type the space. Zite adds one before the citation.
  - **To recover,** undo until the table looks right, then open another note and come back before you edit the table again.
