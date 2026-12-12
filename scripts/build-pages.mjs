// Writes the plain web pages (privacy policy, terms, delete account…) into dist/
// after the app is built. See scripts/static-pages.tsx.
import { build } from "esbuild";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const tmp = "node_modules/.cache/static-pages.mjs";
await build({
  entryPoints: ["scripts/static-pages.tsx"],
  bundle: true,
  platform: "node",
  format: "esm",
  jsx: "automatic",
  packages: "external",
  outfile: tmp,
  logLevel: "error",
});
const { renderPages } = await import(pathToFileURL(tmp).href);
for (const { path, html } of renderPages()) {
  mkdirSync(`dist/${path}`, { recursive: true });
  writeFileSync(`dist/${path}/index.html`, html);
}
rmSync(tmp);
console.log("Wrote web pages: privacy, terms, medical, delete-account");
