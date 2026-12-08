import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.cwd();
const entries = await readdir(root, { withFileTypes: true });
const pages = entries.filter((entry) => entry.isFile() && entry.name.endsWith(".html"));
if (pages.length === 0) {
  console.error("No HTML pages found.");
  process.exit(1);
}

let failures = 0;
let checkedScripts = 0;

for (const page of pages) {
  const html = await readFile(join(root, page.name), "utf8");
  const tags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
  let pageScripts = 0;

  for (let index = 0; index < tags.length; index += 1) {
    const attributes = tags[index][1] || "";
    const source = tags[index][2] || "";
    if (/\bsrc\s*=/.test(attributes) || !source.trim()) continue;

    pageScripts += 1;
    checkedScripts += 1;
    try {
      // Parse only; do not execute browser code in CI.
      new Function(source);
    } catch (error) {
      failures += 1;
      console.error("FAIL " + page.name + " inline script #" + pageScripts + ": " + error.message);
    }
  }
  console.log("CHECK " + page.name + ": " + pageScripts + " inline script(s)");
}

console.log("Checked " + pages.length + " HTML page(s), " + checkedScripts + " inline script(s).");
if (failures > 0) {
  console.error("Found " + failures + " JavaScript syntax error(s).");
  process.exit(1);
}
console.log("All inline JavaScript syntax checks passed.");
