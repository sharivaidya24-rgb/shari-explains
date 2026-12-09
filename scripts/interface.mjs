import path from "node:path";
import { readFile } from "node:fs/promises";
import { escapeHTML } from "../src/shared/article.mjs";
import { copySiteImage } from "./site-media.mjs";

export async function readInterface(root) {
  const location = path.join(root, "content/interface.json");
  let text;
  try {
    text = await readFile(location, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    text = await readFile(new URL("../content/interface.json", import.meta.url), "utf8");
  }
  return JSON.parse(text);
}

export function editorBase(config) {
  const repository = process.env.GITHUB_REPOSITORY ||
    /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+?)\/?$/.exec(config.repositoryUrl || "")?.[1];
  if (!repository) return "https://app.pagescms.org";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository)) throw new Error("Invalid repository name.");
  return "https://app.pagescms.org/github/" + repository + "/main";
}

export async function siteIdentity(root, out, config, copy) {
  const logo = await copySiteImage(root, out, copy.brand.logo);
  const icon = await copySiteImage(root, out, copy.brand.icon) || "assets/favicon.svg";
  function wordmark(prefix = "") {
    if (logo) return `<img class="brand-logo" src="${escapeHTML(prefix + logo)}" alt="${escapeHTML(config.title)}">`;
    const { wordmarkStart, wordmarkEnd } = copy.brand;
    if (!wordmarkStart && !wordmarkEnd) return escapeHTML(config.title);
    return escapeHTML(wordmarkStart) + "<span>" + escapeHTML(wordmarkEnd) + "</span>";
  }
  return { wordmark, icon, editor: editorBase(config) };
}

export function pageLabels(config, copy, identity, prefix = "") {
  const {nav, archive} = copy;
  const text = {
    SITE_TITLE:config.title, PAGE_TITLE:[config.title, config.tagline].filter(Boolean).join(" — "),
    MENU_LABEL:nav.menu, NAV_LABEL:nav.label, SKIP_LABEL:nav.skip, TOP_LABEL:nav.top,
    HEADER_REQUEST_LABEL:nav.request, SOCIAL_LABEL:nav.social, CONTACT_LABEL:nav.contact, STUDIO_LABEL:nav.studio,
    ALL_TOPICS:archive.all, FILTER_LABEL:archive.filter, SEARCH_LABEL:archive.search,
    SEARCH_PLACEHOLDER:archive.placeholder, LOADING:archive.loading, EMPTY_HEADING:archive.emptyHeading,
    EMPTY_TEXT:archive.emptyText, CLEAR_LABEL:archive.clear, NOSCRIPT:archive.noScript, BROWSE_LABEL:archive.browse,
    FAVICON:prefix + identity.icon, CMS:identity.editor
  };
  return {
    ...Object.fromEntries(Object.entries(text).map(([key,value]) => [key,escapeHTML(value)])),
    WORDMARK:identity.wordmark(prefix),
    ARCHIVE_LABELS:`data-labels="${escapeHTML(JSON.stringify({...archive,minutes:copy.article.minutes}))}"`,
    MENU_LABELS:`data-open="${escapeHTML(nav.open)}" data-close="${escapeHTML(nav.close)}" aria-label="${escapeHTML(nav.open)}"`
  };
}

// Replace only known tokens, in one pass, so editor-entered text stays literal.
export function fillTemplate(template, values) {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (original, key) => Object.hasOwn(values,key) ? values[key] : original);
}
