import { readFile, writeFile, rename } from "node:fs/promises";
import { createHash, randomBytes } from "node:crypto";
import path from "node:path";
import { slugPattern } from "./posts.mjs";

const fontFamilies = {
  "dm-sans": '"DM Sans", Arial, sans-serif',
  "libre-caslon": '"Libre Caslon Display", Georgia, serif',
  georgia: 'Georgia, "Times New Roman", serif',
  system: 'system-ui, -apple-system, "Segoe UI", sans-serif',
  monospace: 'ui-monospace, Menlo, Consolas, monospace',
};
const alignments = ["design", "left", "center", "right"];
const emphases = ["editorial", "upright", "italic"];
const readingWidths = { narrow: "560px", standard: "650px", wide: "780px" };
const sectionSpacing = { compact: 0.75, standard: 1, roomy: 1.25 };

function secureWebLink(value) {
  if (typeof value !== "string" || !/^https:\/\/[^\s\\]+$/i.test(value))
    return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateSettings(site) {
  if (
    !Array.isArray(site.categories) ||
    site.categories.length < 1 ||
    site.categories.length > 20
  )
    throw new Error("Keep between 1 and 20 categories.");
  const ids = new Set(),
    labels = new Set();
  for (const category of site.categories) {
    if (!slugPattern.test(category.id) || category.id.length > 50)
      throw new Error(
        "Category IDs need lowercase letters, numbers, and hyphens.",
      );
    if (
      typeof category.label !== "string" ||
      !category.label.trim() ||
      category.label.length > 40
    )
      throw new Error("Category names need 1–40 characters.");
    if (ids.has(category.id) || labels.has(category.label.trim().toLowerCase()))
      throw new Error("Each category needs a unique name and ID.");
    ids.add(category.id);
    labels.add(category.label.trim().toLowerCase());
  }
  for (const key of ["description", "heroIntro", "aboutIntro"])
    if (
      typeof site[key] !== "string" ||
      !site[key].trim() ||
      site[key].length > 1500
    )
      throw new Error("Homepage text must be between 1 and 1500 characters.");
  for (const key of ["background", "text", "accent", "muted", "soft"])
    if (!/^#[a-fA-F0-9]{6}$/.test(site.theme?.[key]))
      throw new Error("Use six-digit hex colors.");
  if (
    typeof site.theme.fontScale !== "number" ||
    site.theme.fontScale < 0.8 ||
    site.theme.fontScale > 1.3
  )
    throw new Error("Text size must be between 80% and 130%.");
  for (const [key, label] of [
    ["instagramUrl", "Instagram profile"],
    ["requestFormUrl", "Topic request form"],
  ]) {
    if (site[key] != null && site[key] !== "" && !secureWebLink(site[key]))
      throw new Error(`${label} needs a complete HTTPS link without sign-in credentials.`);
  }
  const {
    bodyFont = "dm-sans",
    headingFont = "editorial",
    headingAlign = "design",
    headingEmphasis = "editorial",
    bodyAlign = "design",
    bodyEmphasis = "editorial",
  } = site.theme;
  if (!Object.hasOwn(fontFamilies, bodyFont))
    throw new Error("Choose a body font from the font menu.");
  if (headingFont !== "editorial" && !Object.hasOwn(fontFamilies, headingFont))
    throw new Error("Choose a heading font from the font menu.");
  if (!alignments.includes(headingAlign))
    throw new Error("Choose a heading alignment from the alignment menu.");
  if (!emphases.includes(headingEmphasis))
    throw new Error("Choose a heading style from the emphasis menu.");
  if (!alignments.includes(bodyAlign))
    throw new Error("Choose a paragraph alignment from the alignment menu.");
  if (!emphases.includes(bodyEmphasis))
    throw new Error("Choose a paragraph style from the emphasis menu.");
  if (!Object.hasOwn(readingWidths, site.theme.readingWidth ?? "standard"))
    throw new Error("Choose an article width from the reading width menu.");
  if (!Object.hasOwn(sectionSpacing, site.theme.sectionSpacing ?? "standard"))
    throw new Error("Choose a spacing from the section spacing menu.");
  if (![2, 3, 4].includes(site.theme.archiveColumns ?? 3))
    throw new Error("Choose two, three, or four archive columns.");
  if (typeof site.title !== "string" || !site.title.trim() || site.title.length > 120)
    throw new Error("Enter a site name between 1 and 120 characters.");
  if (site.tagline !== undefined && (typeof site.tagline !== "string" || site.tagline.length > 240))
    throw new Error("Keep the site tagline under 241 characters.");
  return site;
}
export async function readSettings(root) {
  const content = await readFile(path.join(root, "content/site.json"), "utf8");
  return {
    ...validateSettings(JSON.parse(content)),
    revision: createHash("sha256").update(content).digest("hex"),
  };
}
export async function saveSettings(root, { settings, expectedRevision }) {
  const old = await readSettings(root);
  if (old.revision !== expectedRevision)
    throw new Error(
      "Site settings changed outside the Studio. Reopen settings before saving.",
    );
  // Existing IDs stay stable in the UI. The category command performs deliberate migrations.
  if (
    old.categories.some(
      (c) => !settings.categories?.some((next) => next.id === c.id),
    )
  )
    throw new Error(
      "Use the category rename command to change an existing ID.",
    );
  const next = {
    ...old,
    description: settings.description,
    heroIntro: settings.heroIntro,
    aboutIntro: settings.aboutIntro,
    categories: settings.categories.map((c) => ({
      id: c.id,
      label: c.label.trim(),
    })),
    theme: { ...old.theme, ...settings.theme },
  };
  delete next.revision;
  validateSettings(next);
  const file = path.join(root, "content/site.json"),
    temp = `${file}.${randomBytes(4).toString("hex")}.tmp`;
  await writeFile(temp, JSON.stringify(next, null, 2) + "\n");
  await rename(temp, file);
  return readSettings(root);
}
export function themeCSS(theme) {
  const rules = [
    `--paper:${theme.background}`,
    `--ink:${theme.text}`,
    `--orange:${theme.accent}`,
    `--muted:${theme.muted}`,
    `--soft:${theme.soft}`,
    `--font-scale:${theme.fontScale}`,
    `--body-font:${fontFamilies[theme.bodyFont || "dm-sans"]}`,
    `--reading-width:${readingWidths[theme.readingWidth ?? "standard"]}`,
    `--section-spacing:${sectionSpacing[theme.sectionSpacing ?? "standard"]}`,
    `--archive-columns:${theme.archiveColumns ?? 3}`,
  ];
  if (theme.bodyFont && theme.bodyFont !== "dm-sans")
    rules.push(`--paragraph-em-font:${fontFamilies[theme.bodyFont]}`);
  if (theme.headingFont && theme.headingFont !== "editorial") {
    rules.push(`--heading-font:${fontFamilies[theme.headingFont]}`);
    rules.push(`--heading-accent-font:${fontFamilies[theme.headingFont]}`);
  }
  if (theme.headingAlign && theme.headingAlign !== "design") {
    rules.push(`--heading-align:${theme.headingAlign}`);
    rules.push(`--heading-justify:${theme.headingAlign}`);
  }
  if (theme.headingEmphasis && theme.headingEmphasis !== "editorial") {
    const style = theme.headingEmphasis === "italic" ? "italic" : "normal";
    rules.push(`--heading-style:${style}`, `--heading-em-style:${style}`);
  }
  if (theme.bodyAlign && theme.bodyAlign !== "design")
    rules.push(`--paragraph-align:${theme.bodyAlign}`);
  if (theme.bodyEmphasis && theme.bodyEmphasis !== "editorial") {
    const style = theme.bodyEmphasis === "italic" ? "italic" : "normal";
    rules.push(`--paragraph-style:${style}`, `--paragraph-em-style:${style}`);
  }
  return `/* Generated from Site settings in Pages CMS. */\n:root{\n  ${rules.join(";\n  ")};\n}\n`;
}
