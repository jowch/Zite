# Contributing

Bug reports and pull requests are welcome at [github.com/jowch/Zite](https://github.com/jowch/Zite). Reports from Windows, Linux and Android help most, since Zite is tested by hand only on macOS and iPhone.

## Build from source

You need Node.js 22.6 or later.

```bash
npm install
npm run dev       # rebuild dist/ on every change
npm run build     # type-check and build dist/ once
npm test          # unit tests
npm run test:e2e  # end-to-end tests in Obsidian (see below)
npm run lint      # Obsidian's ESLint rules (eslint-plugin-obsidianmd)
npm run lint:scan # the older version of those rules that the directory review runs
npm run lint:css  # Obsidian's Stylelint rules for styles.css
```

To try a build, link or copy `dist/` to `<vault>/.obsidian/plugins/zite/`.

`lint:scan` and `lint:css` fail on warnings too. Two settings in `.stylelintrc.json` need explaining:

- It checks browser support from Electron 37, older than Obsidian's default, because the directory review checks against an older Obsidian (1.11.4).
- It allows `css-text-indent`, which gives author-date bibliographies their hanging indent. caniuse calls it partial only because of two keywords that `styles.css` doesn't use, `hanging` and `each-line`. The directory review still lists it as a warning.

## End-to-end tests

`npm run test:e2e` runs Zite in a real Obsidian against a fake Zotero, using [wdio-obsidian-service](https://github.com/jesse-r-s-hines/wdio-obsidian-service).

1. Run `npm run build`, because the tests load `dist/`.
2. For the copy tests, run `npx playwright install chromium firefox`, and add `webkit` on macOS.
3. Run `npm run test:e2e`. On Linux without a display, use `xvfb-run -a npm run test:e2e`. The first run downloads Obsidian into `.obsidian-cache/`.

**The copy tests open browser windows and replace what's on your clipboard.**

### Obsidian versions

CI runs the tests on Linux, macOS and Windows, each on two versions: the `minAppVersion` from `manifest.json`, on the oldest installer that runs it, and the latest release. To try others, set `OBSIDIAN_VERSIONS`, such as `OBSIDIAN_VERSIONS=latest-beta/latest`.

The `e2e-beta` job tests the current Obsidian beta on every push and weekly. It needs the `OBSIDIAN_EMAIL` and `OBSIDIAN_PASSWORD` secrets, from an Obsidian Insiders account with two-factor sign-in off, and is skipped without them. Its failures don't block merging.

### What's in the tests

- **Fake Zotero** (`test/e2e/fake-zotero.ts`): answers on Zotero's port, 23119, like Zotero 10's local API. Its formatting is a simplified Nature and APA, not real CSL. Tests can read its request log and take it offline. When Zite starts using more of Zotero's API, add it here and check its shape against Zotero's `server_localAPI.js`.
- **Library** (`test/e2e/fixtures.ts`): a few well-known papers, a group library, two highlights and 3,000 generated items.
- **Notes** (`test/e2e/vault/`): each test first resets the vault, the fake Zotero and Zite's caches.
- **Performance** (`test/e2e/specs/performance.e2e.ts`): mostly counts requests to Zotero and citations redrawn while typing, which don't depend on the machine. Time limits are several times what CI needs, so only a large slowdown fails. CI lists the timings in the job summary.
- **Copy and paste** (`test/e2e/specs/copy.e2e.ts`): runs **Copy with citations**, pastes into a test page in Chromium, Firefox and, on macOS, WebKit (Safari's engine), and checks the citations.

### What to check by hand

The tests don't cover the real Zotero app, Safari itself, or pasting into Google Docs or Word. If Google changes the clipboard format that Docs reads, the tests still pass.

## Changelog

If your pull request changes what users see or do, add a line for them under **Unreleased** in [CHANGELOG.md](CHANGELOG.md).

## Releasing

1. Set the new version in `manifest.json` and `package.json`.
2. Add it to `versions.json` with its `minAppVersion`.
3. In CHANGELOG.md, move the Unreleased entries under the new version.
4. Push a tag with exactly that version and no `v`, such as `0.1.0`.
5. The release workflow creates a draft GitHub release with `main.js`, `manifest.json` and `styles.css`. Publish the draft to make it installable.

The workflow also signs a build provenance attestation for the three files. To check that a download was built from this repository, run `gh attestation verify main.js --repo jowch/Zite`.

### Betas

To release a beta for [BRAT](https://github.com/TfTHacker/obsidian42-brat), push a tag with a hyphen, such as `0.2.0-beta.1`, on a commit at or after the latest stable release. **It's published at once, not as a draft.** It's a GitHub prerelease, which Obsidian's directory doesn't offer.

- Don't change `manifest.json`, and never add a beta to `versions.json`. The workflow writes the beta's version into the released `manifest.json`.
- The part before the hyphen must be higher than the version in that commit's `manifest.json`, because BRAT installs the highest version. The workflow checks this.
