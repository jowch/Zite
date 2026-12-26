import scan from "eslint-plugin-obsidianmd-scan";
import { configFor } from "./eslint.config.mjs";

// The community directory's scan runs an older eslint-plugin-obsidianmd than `npm run lint`, and it
// warns about code the newer one accepts. Of the versions tried, only 0.5.0 gives the same
// findings as the scans of 2026-12-21 and 2026-12-26, so all of its rules run here, and any finding fails.
// If a scan ever warns about something this passes, look for the version that matches it.
export default [
  ...configFor(scan),
  // The scan also warns about a deprecated call in each of these, which Zite needs; `npm run lint` lists them.
  { files: ["src/clipboard.ts", "src/render.ts"], rules: { "@typescript-eslint/no-deprecated": "off" } },
];
