import path from "node:path";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { escapeHTML, renderBody } from "../src/shared/article.mjs";
import { readerDocument } from "./reader-document.mjs";
import { validPostId } from "./posts.mjs";

export async function readPages(root) {
  const directory = path.join(root, "content/pages");
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
  const pages = [];
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const slug = entry.name.slice(0, -".json".length);
    const data = JSON.parse(await readFile(path.join(directory, entry.name), "utf8"));
    if (data.status === "draft" || data.status == null) continue;
    if (data.status !== "published") throw new Error(`Choose a valid status for page ${entry.name}.`);
    if (!validPostId(slug)) throw new Error(`Invalid page address in ${entry.name}.`);
    if (typeof data.title !== "string" || !data.title.trim() || data.title.length > 240)
      throw new Error(`Enter a title of up to 240 characters for page ${slug}.`);
    if (typeof data.body !== "string" || !data.body.trim())
      throw new Error(`The published page ${slug} needs body text.`);
    pages.push({
      slug,
      title: data.title.trim(),
      intro: data.intro ?? "",
      body: data.body,
      navLabel: data.navLabel?.trim() || data.title.trim(),
      showInNav: data.showInNav === true,
      showInFooter: data.showInFooter !== false,
    });
  }
  return pages.sort((a, b) => a.title.localeCompare(b.title) || a.slug.localeCompare(b.slug));
}

export function pageLinks(pages, placement, prefix = "") {
  const flag = { nav: "showInNav", footer: "showInFooter" }[placement];
  return pages.filter(page => page[flag]).map(page =>
    `<a href="${escapeHTML(prefix)}pages/${encodeURIComponent(page.slug)}/">${escapeHTML(page.navLabel)}</a>`
  ).join("");
}

export async function writePages(out, pages, { config, homepage, identity, copy }) {
  // A page switched to Draft or removed from the repository loses its old public route.
  const directory = path.join(out, "pages");
  await rm(directory, { recursive: true, force: true });
  if (!pages.length) return;
  const prefix = "../../";
  const navigation = pageLinks(pages, "nav", prefix);
  const footerLinks = pageLinks(pages, "footer", prefix);
  for (const page of pages) {
    const introduction = page.intro.trim().split(/(?:\r?\n)[\t ]*(?:\r?\n)+/).filter(Boolean)
      .map(paragraph => `<p class="article-deck">${escapeHTML(paragraph).replace(/\r?\n/g, "<br>")}</p>`).join("");
    const main = `<main id="main" class="wrap section">
      <article>
        <header class="article-masthead"><h1>${escapeHTML(page.title)}</h1>${introduction}</header>
        <div class="article-body">${renderBody(page.body)}</div>
      </article>
    </main>`;
    const html = readerDocument({
      title: page.title, description: page.intro || config.description, main, prefix,
      config, homepage, identity, copy, navigation, footerLinks,
    });
    const destination = path.join(directory, page.slug);
    await mkdir(destination, { recursive: true });
    await writeFile(path.join(destination, "index.html"), html);
  }
}
