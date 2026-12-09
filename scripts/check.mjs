import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, readFile, writeFile, symlink, cp, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { validatePost } from "./posts.mjs";
import { savePost, readPost } from "./studio-store.mjs";
import { renderArticle, renderBody } from "../src/shared/article.mjs";
import { build, root } from "./build.mjs";
import { readSettings, saveSettings, themeCSS } from "./site-config.mjs";
import { readHomepage } from "./homepage.mjs";
import { readInterface } from "./interface.mjs";
import { renameCategory } from "./category.mjs";
const temp = await mkdtemp(path.join(os.tmpdir(), "shari-post-check-"));
const post = {
  id: "test-explainer",
  title: "A clear headline",
  excerpt: "A short introduction.",
  date: "2026-11-05",
  category: "law-rights",
  cover: "cover.png",
  body: "First paragraph.\n\n## A useful heading\n\nA second paragraph.",
  status: "published",
  sources: [{ title: "Congress", url: "https://www.congress.gov/" }],
};
const coverData = {
  name: "cover.png",
  data: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
};
let checks = 0;
function check(name, fn) {
  fn();
  checks++;
  console.log(`✓ ${name}`);
}
try {
  await mkdir(path.join(temp, "posts"));
  await mkdir(path.join(temp, "content"));
  const site = await readSettings(root);
  const testSettings = {
    ...site,
    categories: [
      { id: "law-rights", label: "Law & rights" },
      { id: "world-events", label: "World events" },
    ],
  };
  await writeFile(path.join(temp, "content/site.json"), JSON.stringify(testSettings));
  check("Post validation rejects traversal and bad dates", () => {
    assert.throws(() => validatePost({ ...post, id: "../outside" }));
    assert.throws(() => validatePost({ ...post, cover: "../cover.png" }));
    assert.throws(() => validatePost({ ...post, date: "2026-02-31" }));
  });
  check("Article rendering escapes pasted HTML", () => {
    const html = renderArticle(
      {
        ...post,
        title: "<script>alert(1)</script>",
        body: "<img src=x onerror=alert(1)>",
      },
      "cover.png",
    );
    assert(!html.includes("<script>"));
    assert(!html.includes("<img src=x"));
    assert(html.includes("&lt;script&gt;"));
  });
  check(
    "The same renderer formats headings, paragraphs, and safe source links",
    () => {
      assert(renderBody(post.body).includes("<h2>A useful heading</h2>"));
      const formatted = renderBody("**Bold** and *italic*.\n\n1. First\n2. Second\n\n> Quoted");
      for (const tag of ["strong", "em", "ol", "li", "blockquote"])
        assert(formatted.includes(`<${tag}>`));
      assert(renderBody("[bad](javascript:alert(1))").includes("javascript:"));
      assert(!renderBody("[bad](javascript:alert(1))").includes("<a"));
      assert(
        renderArticle(post, "cover.png").includes('rel="noopener noreferrer"'),
      );
    },
  );
  let saved = await savePost(temp, { post, coverData, existing: false });
  checks++;
  console.log("✓ Save creates the correct post folder and cover");
  assert.equal((await readPost(temp, post.id)).title, post.title);
  await assert.rejects(
    () => savePost(temp, { post, coverData, existing: false }),
    /already uses/,
  );
  checks++;
  console.log("✓ Duplicate addresses cannot overwrite existing posts");
  await assert.rejects(
    () => savePost(temp, { post, existing: true, expectedRevision: "stale" }),
    /changed outside/,
  );
  checks++;
  console.log("✓ Stale edits cannot overwrite newer work");
  saved = await savePost(temp, {
    post: { ...post, title: "Revised title" },
    existing: true,
    expectedRevision: saved.revision,
  });
  assert.equal(saved.title, "Revised title");
  checks++;
  console.log("✓ Editing preserves the cover and updates the existing post");
  let config = await readSettings(temp);
  const settings = {
    ...config,
    categories: config.categories.map((c) =>
      c.id === "world-events" ? { ...c, label: "Breaking news" } : c,
    ),
    theme: { ...config.theme, fontScale: 1.1 },
  };
  config = await saveSettings(temp, {
    settings,
    expectedRevision: config.revision,
  });
  assert.equal(
    config.categories.find((c) => c.id === "world-events").label,
    "Breaking news",
  );
  assert(themeCSS(config.theme).includes("--font-scale:1.1"));
  checks++;
  console.log(
    "✓ Global category labels and theme settings are saved centrally",
  );
  config = await saveSettings(temp, {
    settings: {
      ...config,
      categories: [...config.categories, { id: "culture", label: "Culture" }],
    },
    expectedRevision: config.revision,
  });
  assert(config.categories.some((c) => c.id === "culture"));
  checks++;
  console.log("✓ New categories can be added without changing code");
  const migrated = await renameCategory(temp, "law-rights", "legal-basics");
  assert.deepEqual(migrated, [post.id]);
  assert.equal((await readPost(temp, post.id)).category, "legal-basics");
  assert(
    (await readSettings(temp)).categories.some((c) => c.id === "legal-basics"),
  );
  checks++;
  console.log("✓ Category ID migration updates every affected post");
  await renameCategory(temp, "legal-basics", "law-rights");
  await assert.rejects(
    () =>
      savePost(temp, {
        post: { ...post, id: "bad-image" },
        coverData: {
          name: "cover.png",
          data: "data:image/png;base64,PHNjcmlwdD4=",
        },
      }),
    /not a valid image/,
  );
  checks++;
  console.log("✓ Disguised non-image files are rejected");
  await symlink(temp, path.join(temp, "posts", "linked-folder"));
  await assert.rejects(
    () => savePost(temp, { post: { ...post, id: "linked-folder" }, coverData }),
    /symbolic links/,
  );
  checks++;
  console.log("✓ Saves cannot follow a post-folder symlink");
  await cp(path.join(root, "src"), path.join(temp, "src"), { recursive: true });
  const media = path.join(temp, "content/media");
  await mkdir(media);
  const publicImage = Buffer.from(coverData.data.split(",")[1], "base64");
  await writeFile(path.join(media, "selected.png"), publicImage);
  await writeFile(path.join(media, "unpublished.png"), "draft image");
  const articleId = "法院-news";
  const articleFolder = path.join(temp, "posts", articleId);
  await mkdir(articleFolder);
  const { id, cover, ...cmsFields } = post;
  const cmsPost = { ...cmsFields, coverUpload: "/uploads/selected.png" };
  const cmsFile = path.join(articleFolder, "post.json");
  await writeFile(cmsFile, JSON.stringify(cmsPost));
  await writeFile(path.join(articleFolder, "private-notes.txt"), "Research notes");
  const draftFolder = path.join(temp, "posts", "partial-draft");
  await mkdir(draftFolder);
  await writeFile(path.join(draftFolder, "post.json"), JSON.stringify({
    title: "An unfinished draft", status: "draft", coverUpload: "/uploads/unpublished.png",
  }));
  const defaultFolder = path.join(temp, "posts", "default-image");
  await mkdir(defaultFolder);
  await writeFile(path.join(defaultFolder, "post.json"), JSON.stringify(cmsFields));
  const built = await build(temp);
  assert.equal(built.length, 3);
  const output = path.join(temp, "dist");
  const publishedFolder = path.join(output, "posts", articleId);
  assert.deepEqual(await readFile(path.join(publishedFolder, "cover.png")), publicImage);
  assert.deepEqual((await readdir(publishedFolder)).sort(), ["cover.png", "index.html"]);
  assert.match(await readFile(path.join(output, "posts/default-image/shari-explains.svg"), "utf8"), /<svg/);
  const publishedIndex = await readFile(path.join(output, "posts.json"), "utf8");
  assert(!publishedIndex.includes("coverUpload"));
  assert(!publishedIndex.includes("unfinished draft"));
  await assert.rejects(readdir(path.join(output, "posts/partial-draft")), { code: "ENOENT" });
  await assert.rejects(readdir(path.join(output, "uploads")), { code: "ENOENT" });
  checks++;
  console.log("✓ CMS posts use their selected or default cover and publish only finished article files");
  const imported = await readPost(temp, articleId);
  await savePost(temp, {
    post: { ...imported, title: "A revised headline" },
    existing: true,
    expectedRevision: imported.revision,
  });
  const edited = JSON.parse(await readFile(cmsFile, "utf8"));
  assert.equal(edited.coverUpload, cmsPost.coverUpload);
  assert.equal(edited.cover, undefined);
  assert.equal(edited.id, articleId);
  await writeFile(cmsFile, JSON.stringify({ ...edited, status: "draft" }));
  await build(temp);
  await assert.rejects(readdir(publishedFolder), { code: "ENOENT" });
  checks++;
  console.log("✓ Editing preserves CMS uploads and article URLs, and unpublishing removes old output");
  // Exercise the same file formats the browser editor commits, without publishing fixtures.
  const homepage = await readHomepage(root);
  const libraryPage = {
    id: "text", anchor: "editors-note", heading: "Editor’s *note*", navLabel: "Notes",
    intro: "First paragraph.\n\nSecond paragraph.", align: "center", emphasis: "upright",
  };
  const changedHome = { ...homepage, sections: [libraryPage], hero: { ...homepage.hero, headline: "Headline <test>" } };
  await writeFile(path.join(temp, "content/homepage.json"), JSON.stringify(changedHome));
  const labels = await readInterface(root);
  labels.brand.logo = "/uploads/selected.png";
  labels.article.nextLabel = "Next in the series";
  await writeFile(path.join(temp, "content/interface.json"), JSON.stringify(labels));
  const customDir = path.join(temp, "content/pages");
  await mkdir(customDir);
  const extra = { title: "Our mission", body: "First.\n\n**Second** paragraph.", showInNav: true, status: "published" };
  const customFile = path.join(customDir, "mission.json");
  await writeFile(customFile, JSON.stringify(extra));
  await build(temp);
  const homeHTML = await readFile(path.join(output, "index.html"), "utf8");
  check("Homepage body, section controls, selected logo and custom-page links reach readers", () => {
    assert.match(homeHTML, /Headline &lt;test&gt;/);
    assert.match(homeHTML, /id="editors-note"/);
    assert.match(homeHTML, /data-align="center" data-emphasis="upright"/);
    assert.match(homeHTML, /<p>First paragraph\.<\/p>\s*<p>Second paragraph\.<\/p>/);
    assert.match(homeHTML, /href="pages\/mission\/"/);
    assert.match(homeHTML, /assets\/media\/selected.png/);
    assert.doesNotMatch(homeHTML, /id="explainers"/);
  });
  const pageFile = path.join(output, "pages/mission/index.html");
  assert.match(await readFile(pageFile, "utf8"), /<strong>Second<\/strong>/);
  assert.match(await readFile(path.join(output, "posts/default-image/index.html"), "utf8"), /Next in the series/);
  await writeFile(customFile, JSON.stringify({ ...extra, title: "Renamed page" }));
  await build(temp);
  assert.match(await readFile(pageFile, "utf8"), /<h1>Renamed page<\/h1>/);
  await writeFile(customFile, JSON.stringify({ ...extra, status: "draft" }));
  labels.brand.logo = "";
  await writeFile(path.join(temp, "content/interface.json"), JSON.stringify(labels));
  await build(temp);
  await assert.rejects(readFile(pageFile), { code: "ENOENT" });
  await assert.rejects(readFile(path.join(output, "assets/media/selected.png")), { code: "ENOENT" });
  checks++;
  console.log("✓ Renaming preserves a page URL, and unpublishing removes the page and navigation entry");
  assert.doesNotMatch(await readFile(path.join(output, "index.html"), "utf8"), /href="pages\/mission\/"/);
  const posts = await build();
  for (const article of posts) {
    const html = await readFile(
      path.join(root, "dist/posts", article.id, "index.html"),
      "utf8",
    );
    assert(html.includes("<article>"));
    assert(!html.includes("<iframe"));
    if (article.originalUrl) assert(!html.includes(`href="${article.originalUrl}"`));
    assert(html.includes(article.cover));
  }
  checks++;
  console.log(
    `✓ ${posts.length} complete article pages build without Instagram embeds or post links`,
  );
  const index = await readFile(path.join(root, "dist/index.html"), "utf8");
  if (site.requestFormUrl) assert(index.includes(site.requestFormUrl.replaceAll("&", "&amp;").replaceAll("\"", "&quot;").replaceAll("'", "&#39;")));
  const showArchive = homepage.sections.some(section => section.id === "explainers" && section.visible !== false);
  assert.equal(index.includes('id="explainers"'), showArchive);
  checks++;
  console.log("✓ Site includes the live Google Form and explainer archive");
  console.log(`\n${checks} checks passed.`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
