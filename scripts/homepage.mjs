import path from "node:path";
import { readFile } from "node:fs/promises";
import { escapeHTML, validURL } from "../src/shared/article.mjs";
import { fillTemplate } from "./interface.mjs";

const sectionIds = ["explainers", "research", "about", "resources", "request"];
const alignments = ["inherit", "left", "center", "right"];
const emphases = ["inherit", "editorial", "italic", "upright"];

function validateHeading(item, field) {
  if (typeof item?.[field] !== "string" || !item[field].trim())
    throw new Error("Enter a headline for each homepage section.");
  if (!alignments.includes(item.align ?? "inherit") || !emphases.includes(item.emphasis ?? "inherit"))
    throw new Error("Choose one of the alignment and emphasis options in the homepage editor.");
}

export async function readHomepage(root) {
  let source;
  try {
    source = await readFile(path.join(root, "content/homepage.json"), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    source = await readFile(new URL("../content/homepage.json", import.meta.url), "utf8");
  }
  const page = JSON.parse(source);
  validateHeading(page.hero, "headline");
  const sections = new Set();
  const reserved = new Set([...sectionIds, "main", "navigation", "hero-title", "explainers-title",
    "research-title", "about-title", "post-grid", "search", "clear-search", "year", "result-count", "empty-state"]);
  for (const section of page.sections ?? []) {
    const custom = section?.id === "text";
    const anchor = custom ? section.anchor : section?.id;
    if (custom && (typeof anchor !== "string" || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(anchor) || reserved.has(anchor)))
      throw new Error("Give custom sections unique anchors starting with a letter, using lowercase letters, numbers and hyphens.");
    if ((!custom && !sectionIds.includes(anchor)) || sections.has(anchor))
      throw new Error("Each homepage section needs a distinct, supported anchor.");
    sections.add(anchor);
    validateHeading(section, "heading");
  }
  for (const link of [...(page.resourceLinks ?? []), ...(page.researchLinks ?? [])]) {
    if (typeof link?.title !== "string" || !link.title.trim() || !validURL(link.url))
      throw new Error("Give each homepage link a title and a full http or https address.");
  }
  return page;
}

function hasSection(page, id) {
  return (page.sections ?? []).some(section => section.id === id && section.visible !== false);
}

export function archiveHref(page, prefix = "") {
  return prefix + (hasSection(page, "explainers") ? "#explainers" : "posts/");
}

export function sectionLinks(page, prefix = "", allowedIds) {
  return (page.sections ?? [])
    .filter(section => section.visible !== false && section.navLabel?.trim() &&
      (!allowedIds || allowedIds.includes(section.id)))
    .map(section => `<a href="${prefix}#${escapeHTML(section.id === "text" ? section.anchor : section.id)}">${escapeHTML(section.navLabel)}</a>`)
    .join("");
}

const lines = (value = "") => escapeHTML(value ?? "").replace(/\r\n?|\n/g, "<br />");
const styledLines = (value = "") => lines(value).replace(/\*([^*]+)\*/g, "<em>$1</em>");

function paragraphs(value, className = "", styled = false) {
  const formatter = styled ? styledLines : lines;
  return String(value ?? "").trim().split(/(?:\r?\n)[\t ]*(?:\r?\n)+/).filter(Boolean)
    .map(text => `<p${className ? ` class="${className}"` : ""}>${formatter(text)}</p>`)
    .join("\n");
}

function headingStyle(section) {
  return `data-align="${escapeHTML(section.align ?? "inherit")}" data-emphasis="${escapeHTML(section.emphasis ?? "inherit")}"`;
}

function linkCards(links, resource) {
  return (links ?? []).map((link, i) => {
    const label = link.label ? `<span class="eyebrow">${escapeHTML(link.label)}</span>` : "";
    const title = escapeHTML(link.title);
    const body = paragraphs(link.description);
    const opening = `<a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer">`;
    if (resource)
      return `${opening}${resourceBadge(link.badge)}${label}<h3>${title} <span>↗</span></h3>${body}</a>`;
    return `${opening}<span class="index-number">${String(i + 1).padStart(2, "0")}</span><div>${label}<h3>${title}</h3>${body}</div><span class="arrow">↗</span></a>`;
  }).join("\n");
}

function resourceBadge(badge) {
  if (!badge) return "";
  const styles = new Map([["pbs", "pbs"], ["npr", "npr"], ["politico", "politico"], ["crash course", "crash"]]);
  const style = styles.get(badge.trim().toLowerCase());
  const value = style === "npr"
    ? [...badge.trim()].map(letter => `<i>${escapeHTML(letter)}</i>`).join("")
    : escapeHTML(badge);
  return `<span class="resource-icon${style ? " " + style : ""}" aria-hidden="true">${value}</span>`;
}

function artImage(url, alt, className) {
  return `<div class="${className}"><img src="${escapeHTML(url)}" alt="${escapeHTML(alt)}"></div>`;
}

const textSection = `<section id="{{ANCHOR}}" class="section wrap homepage-text-section">
  <p class="eyebrow">{{EYEBROW}}</p>
  <h2 {{SECTION_STYLE}}>{{HEADING}}</h2>
  <div class="homepage-text-body">{{SECTION_INTRO}}</div>
</section>`;

export function renderHomepage(template, site, page, { heroImage = "", aboutImage = "", labels = {} } = {}) {
  const { hero, about = {}, request = {}, footer = {} } = page;
  const artwork = hero.artwork ?? {};
  const nav = sectionLinks(page);
  const hasRequest = hasSection(page, "request");
  const hasForm = Boolean(site.requestFormUrl);
  const hasInstagram = Boolean(site.instagramUrl);
  if ((hasForm && !validURL(site.requestFormUrl)) || (hasInstagram && !validURL(site.instagramUrl)))
    throw new Error("Set a full http or https address for the topic form and social profile.");

  // Resolve template structure first. Editor text enters HTML only in the final substitution.
  const blocks = {
    navigation: Boolean(nav || labels.PAGE_NAV_LINKS),
    "request link": hasForm,
    "instagram link": hasInstagram,
    "contact link": hasRequest || hasForm,
    "hero button": Boolean(hero.button),
    "hero artwork": artwork.visible !== false && (heroImage ? "{{HERO_IMAGE}}" : true),
    "about artwork": about.showNote !== false && (aboutImage ? "{{ABOUT_IMAGE}}" : true),
  };
  template = template.replace(/<!-- ([a-z ]+) -->([\s\S]*?)<!-- \/\1 -->/g, (whole, name, contents) => {
    if (!Object.hasOwn(blocks, name)) return whole;
    const setting = blocks[name];
    return setting === true ? contents : setting || "";
  });

  const values = {
    ...labels,
    SITE_DESCRIPTION: escapeHTML(site.description), THEME_COLOR: escapeHTML(site.theme.background),
    HERO_EYEBROW: escapeHTML(hero.eyebrow), HERO_HEADLINE: styledLines(hero.headline),
    HERO_STYLE: headingStyle(hero), HERO_INTRO: paragraphs(site.heroIntro, "hero-intro"),
    HERO_BUTTON: escapeHTML(hero.button), HERO_ASIDE: lines(hero.aside), RIBBON: lines(hero.ribbon),
    HERO_LAYOUT: artwork.visible === false ? "single-column" : "",
    HERO_IMAGE: artImage(heroImage, artwork.alt, "homepage-image hero-photo"),
    BACK_LABEL: escapeHTML(artwork.backLabel), BACK_TEXT: lines(artwork.backText),
    FRONT_LABEL: escapeHTML(artwork.frontLabel), FRONT_TEXT: lines(artwork.frontText),
    ART_CREDIT: escapeHTML(artwork.credit), ART_ESTABLISHED: escapeHTML(artwork.established),
    STAMP_TOP: escapeHTML(artwork.stampTop), STAMP_BOTTOM: escapeHTML(artwork.stampBottom),
    ANNOTATION: lines(artwork.annotation), NAV_LINKS: nav, ARCHIVE_HREF: archiveHref(page),
    CATEGORY_FILTERS: site.categories.map(c => `<button data-category="${escapeHTML(c.id)}" aria-pressed="false">${escapeHTML(c.label)}</button>`).join(""),
    CATEGORY_RIBBON: site.categories.map(c => escapeHTML(c.label.toUpperCase())).join(" <b>✳</b> "),
    RESEARCH_ASIDE: lines(page.researchAside), RESEARCH_LINKS: linkCards(page.researchLinks, false),
    RESOURCE_LINKS: linkCards(page.resourceLinks, true),
    ABOUT_LAYOUT: about.showNote === false ? "single-column" : "",
    ABOUT_IMAGE: artImage(aboutImage, about.alt, "homepage-image about-photo"),
    NOTE_LABEL: escapeHTML(about.noteLabel), ABOUT_NOTE: styledLines(about.note),
    ABOUT_SIGNATURE: lines(about.signature), ABOUT_LEAD: paragraphs(about.lead, "large-copy", true),
    ABOUT_INTRO: paragraphs(site.aboutIntro), ABOUT_SIGNOFF: lines(about.signoff),
    ABOUT_INSTAGRAM_LABEL: escapeHTML(about.instagramLabel),
    REQUEST_BUTTON: escapeHTML(request.button), REQUEST_CAPTION: lines(request.caption),
    REQUEST_FORM_URL: escapeHTML(site.requestFormUrl), INSTAGRAM_URL: escapeHTML(site.instagramUrl),
    CONTACT_HREF: hasRequest ? "#request" : escapeHTML(site.requestFormUrl),
    FOOTER_TAGLINE: styledLines(footer.tagline), FOOTER_NOTICE: lines(footer.notice), YEAR: new Date().getFullYear(),
    PAGE_NAV_LINKS: labels.PAGE_NAV_LINKS ?? "", PAGE_FOOTER_LINKS: labels.PAGE_FOOTER_LINKS ?? "",
  };

  const sections = new Map();
  template = template.replace(/<!-- section ([a-z]+) -->([\s\S]*?)<!-- \/section -->/g, (_whole, id, body) => {
    sections.set(id, body.trim());
    return sections.size === 1 ? "{{SECTIONS}}" : "";
  });
  values.SECTIONS = (page.sections ?? []).filter(section => section.visible !== false).map(section => {
    const intro = paragraphs(section.intro);
    // The reading list and resources place their introductions alongside the title.
    const grouped = ["explainers", "resources"].includes(section.id) && intro.includes("</p>\n<p>");
    return fillTemplate(section.id === "text" ? textSection : sections.get(section.id), {
      ...values, ANCHOR: escapeHTML(section.anchor), EYEBROW: escapeHTML(section.eyebrow), HEADING: styledLines(section.heading),
      SECTION_STYLE: headingStyle(section),
      SECTION_INTRO: grouped ? `<div class="section-description">${intro}</div>` : intro,
    });
  }).join("\n");
  return fillTemplate(template, values);
}
