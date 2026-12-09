import MarkdownIt from "./vendor/markdown-it-15.0.3.mjs";

export const escapeHTML = (value = "") =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const validURL = (value) => {
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};
// Pages CMS stores its rich-text field as Markdown. Use the same formatter in
// the published article and the local preview, with author HTML shown as text.
const markdown = new MarkdownIt({ html: false }).disable("image");
markdown.validateLink = validURL;
markdown.renderer.rules.link_open = (tokens, index, options, env, renderer) => {
  tokens[index].attrSet("target", "_blank");
  tokens[index].attrSet("rel", "noopener noreferrer");
  return renderer.renderToken(tokens, index, options);
};
export function renderBody(body = "") {
  return markdown.render(String(body));
}
export const readingTime = (post) =>
  Math.max(
    1,
    Math.ceil(
      [post.body, post.caption].filter(Boolean).join(" ").split(/\s+/).length /
        220,
    ),
  );
export function renderArticle(post, imageURL, labels = {}) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(post.date)
    ? new Intl.DateTimeFormat("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(post.date + "T12:00:00Z"))
    : "Draft";
  return `<header class="article-masthead"><p class="eyebrow">${escapeHTML(post.categoryLabel || post.category || "Explainer")}</p><h1>${escapeHTML(post.title || "Your headline goes here")}</h1>${post.excerpt ? `<p class="article-deck">${escapeHTML(post.excerpt)}</p>` : ""}<div class="byline"><span>${escapeHTML(labels.by ?? "By")} ${escapeHTML(post.author || labels.author || "")}</span><span>${date}</span><span>${readingTime(post)} ${escapeHTML(labels.minutes ?? "min read")}</span></div></header>
  ${imageURL ? `<figure class="article-cover"><img src="${escapeHTML(imageURL)}" alt="${escapeHTML(post.coverAlt || post.title)}"></figure>` : ""}
  <div class="article-body">${post.archived ? `<p class="archive-note">${escapeHTML(labels.archiveNotice ?? "From the archive. This article reflects its original publication date.")}</p>` : ""}
  ${post.caption ? `<div class="article-caption">${renderBody(post.caption)}</div>` : ""}
  ${renderBody(post.body || "")}
  ${
    post.sources?.length
      ? `<section class="article-sources"><p class="eyebrow">${escapeHTML(labels.sourcesLabel ?? "The paper trail")}</p><h2>${escapeHTML(labels.sourcesTitle ?? "Sources & further reading")}</h2><ul>${post.sources
          .filter((s) => validURL(s.url))
          .map(
            (s) =>
              `<li><a href="${escapeHTML(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(s.title || s.url)} ↗</a></li>`,
          )
          .join("")}</ul></section>`
      : ""
  }</div>`;
}
