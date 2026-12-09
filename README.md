# Shari Explains

A static editorial website for law, politics, and world-event explainers, with a browser-based editor powered by Pages CMS. The public website has **no backend, database, login system, or npm dependencies**. Topic requests go to Google Forms.

## Write and publish

Open [Shari’s post editor](https://app.pagescms.org/github/sharivaidya24-rgb/shari-explains/main/collection/posts) in a browser. Choose **New post**, enter the story, select a cover and save it as **Draft** or **Published**. The website’s **Post Studio** link also opens the writing tools. See [Shari’s publishing guide](docs/HOW-TO-POST.md).

Open [Post Studio](https://sharivaidya24-rgb.github.io/shari-explains/studio/) for the homepage, design, branding, article and standalone page forms. The [site editing guide](docs/EDITING-THE-SITE.md) explains how to edit body text, change fonts, align a heading, reorder sections and publish a page.

## Repository layout

```text
posts/                         One folder per article
  article-address/
    post.json                  Headline, date, text, category, sources
    cover.jpg                  Original, per-article cover (when present)
    editorial-notes.md         Editorial context excluded from the built site
src/                           Public website HTML, CSS, JavaScript
  shared/article.mjs           Article renderer used by both site and Studio
  studio/                      Links to Shari’s Pages CMS writing tools
studio/                        Optional local editing interface
.pages.yml                     Browser editor configuration
content/media/                 Uploaded covers
content/site.json              Site-wide links, categories and theme
content/homepage.json          Homepage sections, artwork, body text and links
content/interface.json         Logo, search, navigation and article labels
content/pages/                 Standalone page records
scripts/                       Build, local Studio server, validation
docs/                          Plain-language publishing guide
.github/workflows/pages.yml    Automatic build and GitHub Pages deployment
dist/                          Generated output; do not edit or commit
```

## Developer commands

Local development requires Node.js 22 or newer.

| Command          | Purpose                                                     |
| ---------------- | ----------------------------------------------------------- |
| `npm run studio` | Build, preview, write, save, and publish posts locally      |
| `npm run dev`    | Same local server, with the site at its root                |
| `npm run build`  | Generate the static site in `dist/`                         |
| `npm run check`  | Verify content, safe rendering, direct saves, and the build |

## Publishing setup

The repository uses `main` and GitHub Pages with **GitHub Actions** as its publishing source. Posts appear on [Shari’s website](https://sharivaidya24-rgb.github.io/shari-explains/) after a successful deployment. The local Publish button expects `origin` to match the GitHub repository in `content/site.json`, a normal authenticated Git setup, and no unrelated staged files. It never force-pushes. It preserves a local commit if the network push fails, so Publish can be retried after sign-in or synchronization.

For local development on a new computer, clone this repository, install Node.js, and sign in through GitHub CLI (`gh auth login`, then `gh auth setup-git`) or use GitHub Desktop. The Studio runs only on `127.0.0.1`; its write endpoints are absent from the deployed static website. No GitHub token is stored in the website or browser.

## Article format

`post.json` holds the article data. Pages CMS saves its formatted article text as Markdown. `body` is plain text: blank lines make paragraphs, `## Heading` makes section headings, `### Heading` makes smaller headings, `**text**` adds emphasis, and `- item` makes a list. Raw HTML is escaped. `sources` is an array of `{ "title": "…", "url": "https://…" }` objects. `status: "draft"` keeps a post out of the generated public site. The article’s folder name sets its address. Older records also store that name in `id`.

Keep article addresses unchanged after publishing to preserve readers’ bookmarks. Changes to titles do not change existing addresses in the Studio.

## Initial archive and editorial review

Nine Instagram posts were reproduced as locally hosted cover images and transcribed article text, with their original captions and dates. They are marked as archival reproductions. They are not embeds, and the article UI does not redirect readers to Instagram.

The source text is retained as supplied, including dated claims and source errors. Per-post `editorial-notes.md` files record known transcription/source caveats for Shari to review. These notes and original-source URLs are excluded from the generated public article data. The South Park post’s original video clip is not included; its still-image text is reproduced. No professional credentials or contact email have been invented.

Design references: [Shari’s Instagram](https://www.instagram.com/shari_explainslaw/), [Rotten Mango’s episode archive](https://www.rottenmangopodcast.com/allepisodes), and [Leeja Miller’s about page](https://www.leejamiller.com/about-1), alongside the supplied sketches. Research-room links are general starting points, not claims that those sources substantiate every archived article.

## Google Form

The topic-request form is linked from `content/site.json` and the public page. It asks for a topic, optional context, and category; it does not collect email addresses or require a Google account. Responses stay in the owner’s Google Form. Form editing and response access belong to the Google account that created it; the website does not expose the editor link.
