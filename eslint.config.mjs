import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";

/** Zite's lint setup around one version of eslint-plugin-obsidianmd's recommended rules. */
export const configFor = (plugin) => defineConfig([
  // Build output, the Node build and release scripts, the test suites and their config are not plugin code.
  globalIgnores(["node_modules", "dist", "main.js", "esbuild.config.mjs", ".github", "test", "wdio.conf.mts", ".obsidian-cache"]),
  ...plugin.configs.recommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ["eslint.config.mjs", "eslint.scan.config.mjs"],
        },
      },
    },
  },
]);

// Obsidian's ESLint rules (eslint-plugin-obsidianmd), the plugin its directory review uses.
// Run from the repo root so manifest.json, package.json and LICENSE are checked too.
export default configFor(obsidianmd);
