import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { readSettings } from "./site-config.mjs";

// Pages CMS select fields require their choices in .pages.yml. Keep the
// display names and IDs in content/site.json as the single source of truth.
const root = fileURLToPath(new URL("../", import.meta.url));
const schemaFile = new URL("../.pages.yml", import.meta.url);
const schema = await readFile(schemaFile, "utf8");
const start = "            # Categories from content/site.json (automatically updated).\n";
const end = "            # End of categories.";
const startIndex = schema.indexOf(start);
const endIndex = schema.indexOf(end);
if (startIndex === -1 || endIndex < startIndex + start.length) {
  throw new Error("Cannot find the category choices in .pages.yml.");
}
const settings = await readSettings(root);
const choices = settings.categories.map(({ id, label }) =>
  `            - { value: ${JSON.stringify(id)}, label: ${JSON.stringify(label)} }`,
);
const next = schema.slice(0, startIndex + start.length)
  + choices.join("\n") + "\n" + schema.slice(endIndex);
if (next !== schema) await writeFile(schemaFile, next);
