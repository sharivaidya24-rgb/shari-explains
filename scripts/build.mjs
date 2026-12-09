import {
  cp,
  mkdir,
  readdir,
  readFile,
  writeFile,
  rm,
} from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  escapeHTML,
  renderArticle,
  readingTime,
} from "../src/shared/article.mjs";
import { validatePost } from "./posts.mjs";
import { coverFile, readPostFile } from "./post-files.mjs";
import { readSettings, themeCSS } from "./site-config.mjs";
import { readHomepage, renderHomepage, archiveHref } from "./homepage.mjs";
import { readInterface, siteIdentity, pageLabels, fillTemplate } from "./interface.mjs";
import { copySiteImage } from "./site-media.mjs";
import { readPages, pageLinks, writePages } from "./extra-pages.mjs";
import { readerDocument } from "./reader-document.mjs";

export const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
export async function build(projectRoot = root) {
  const out = path.join(projectRoot, "dist");
  await mkdir(out, { recursive: true });
  // Remove the old locally served editor assets from incremental public builds.
  await rm(path.join(out, "studio"), { recursive: true, force: true });
  await rm(path.join(out, "assets/media"), { recursive: true, force: true });
  await cp(path.join(projectRoot, "src"), out, { recursive: true });
  const config = await readSettings(projectRoot);
  const page = await readHomepage(projectRoot);
  const copy = await readInterface(projectRoot);
  const identity = await siteIdentity(projectRoot, out, config, copy);
  const pages = await readPages(projectRoot);
  const labels = {
    ...pageLabels(config, copy, identity),
    PAGE_NAV_LINKS: pageLinks(pages, "nav", ""),
    PAGE_FOOTER_LINKS: pageLinks(pages, "footer", ""),
  };
  for (const [file, prefix] of [["guide.html", ""], ["studio/index.html", "../"]]) {
    const source = await readFile(path.join(projectRoot, "src", file), "utf8");
    await writeFile(path.join(out, file), fillTemplate(source, pageLabels(config, copy, identity, prefix)));
  }
  const context = { config, homepage: page, identity, copy };
  await writePages(out, pages, context);
  function documentAt(prefix, document) {
    return readerDocument({
      ...context, ...document, prefix, navigation: pageLinks(pages, "nav", prefix),
      footerLinks: pageLinks(pages, "footer", prefix),
    });
  }
  const heroImage = page.hero.artwork?.visible !== false
    ? await copySiteImage(projectRoot, out, page.hero.artwork?.image) : "";
  const showAbout = page.sections?.some(section => section.id === "about" && section.visible !== false);
  const aboutImage = showAbout && page.about?.showNote !== false
    ? await copySiteImage(projectRoot, out, page.about?.image) : "";
  const template = await readFile(path.join(projectRoot, "src/index.html"), "utf8");
  await writeFile(path.join(out, "index.html"), renderHomepage(template, config, page, { heroImage, aboutImage, labels }));
  await writeFile(path.join(out, "theme.css"), themeCSS(config.theme));
  await writeFile(path.join(out, "site.json"), JSON.stringify(config));
  const entries = await readdir(path.join(projectRoot, "posts"), {
    withFileTypes: true,
  });
  const posts = [];
  // Rebuild only generated article output; never alter source post folders.
  await rm(path.join(out, "posts"), { recursive: true, force: true });
  await mkdir(path.join(out, "posts"), { recursive: true });
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const { post } = await readPostFile(projectRoot, entry.name);
    if (post.status === "draft") continue;
    validatePost(post);
    const category = config.categories.find((c) => c.id === post.category);
    if (!category)
      throw new Error(`Unknown category ${post.category} in ${post.id}`);
    post.categoryLabel = category.label;
    const dest = path.join(out, "posts", post.id);
    await mkdir(dest);
    await cp(await coverFile(projectRoot, post), path.join(dest, post.cover));
    const article = renderArticle(post, post.cover, copy.article);
    const archive = archiveHref(page, "../../");
    const text = copy.article;
    const closingHeading = escapeHTML(text.nextHeading).replace(/\*([^*]+)\*/g, "<em>$1</em>");
    const html = documentAt("../../", {
      title: post.title, description: post.excerpt || post.title,
      main: `<main class="wrap" id="main"><div class="article-header"><a class="back-link" href="${archive}">← ${escapeHTML(text.back)}</a></div>
        <article>${article}</article></main><aside class="article-bottom"><p class="eyebrow">${escapeHTML(text.nextLabel)}</p>
        <h2>${closingHeading}</h2><a class="button" href="${archive}">${escapeHTML(text.more)} ↗</a></aside>`,
    });
    await writeFile(path.join(dest, "index.html"), html);
    posts.push({ ...post, readingMinutes: readingTime(post) });
  }
  posts.sort(
    (a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title),
  );
  await writeFile(
    path.join(out, "posts.json"),
    JSON.stringify(
      posts.map(({ originalUrl, sourceNote, importNotes, coverUpload, ...post }) => post),
      null,
      2,
    ),
  );
  await writeFile(
    path.join(out, "posts/index.html"),
    documentAt("../", {
      title: copy.archive.index, description: config.description,
      main: `<main id="main" class="wrap section"><h1>${escapeHTML(copy.archive.index)}</h1>
        <ul>${posts.map(p => `<li><a href="${encodeURIComponent(p.id)}/">${escapeHTML(p.title)}</a></li>`).join("")}</ul></main>`,
    }),
  );
  console.log(`Built ${posts.length} articles → dist/`);
  return posts;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await build();
