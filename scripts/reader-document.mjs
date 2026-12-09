import { escapeHTML } from "../src/shared/article.mjs";
import { sectionLinks } from "./homepage.mjs";

export function readerDocument({ title, description, main, prefix, config, homepage, identity, copy, navigation = "", footerLinks = "" }) {
  const e = escapeHTML;
  const { nav } = copy;
  const links = sectionLinks(homepage, prefix) + navigation;
  const menu = links ? `<button class="menu-toggle" data-open="${e(nav.open)}" data-close="${e(nav.close)}" aria-label="${e(nav.open)}" aria-controls="navigation" aria-expanded="false">${e(nav.menu)} <span>＋</span></button>
    <nav id="navigation" aria-label="${e(nav.label)}">${links}</nav>` : "";
  const request = config.requestFormUrl
    ? `<a class="button button-small header-request" href="${e(config.requestFormUrl)}" target="_blank" rel="noopener noreferrer">${e(nav.request)} ↗</a>` : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)} — ${e(config.title)}</title><meta name="description" content="${e(description)}">
<meta name="theme-color" content="${e(config.theme.background)}">
<link rel="stylesheet" href="${prefix}styles.css"><link rel="stylesheet" href="${prefix}theme.css">
<link rel="icon" href="${prefix}${e(identity.icon)}"><script type="module" src="${prefix}app.js"></script></head>
<body><a class="skip-link" href="#main">${e(nav.skip)}</a>
<header class="site-header wrap"><a class="wordmark" aria-label="${e(config.title)}" href="${prefix}">${identity.wordmark(prefix)}</a>${menu}${request}</header>
${main}
<footer class="site-footer"><div class="wrap footer-bottom"><span>© <span id="year">${new Date().getFullYear()}</span> ${e(config.title)}</span>
<span>${e(homepage.footer?.notice)}</span>${footerLinks}<a href="${prefix}studio/">${e(nav.studio)} ↗</a></div></footer></body></html>`;
}
