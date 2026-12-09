# Changing the site without hunting through files

Open **Site settings** in [Shari's browser editor](https://app.pagescms.org/github/sharivaidya24-rgb/shari-explains/main/file/site). Saving updates the site after the next successful build.

## Rename a category everywhere

Under **Categories**, change the **Display name**. For example, change **World events** to **Breaking news** and keep its category ID as `world-events`. Save once to update every matching article, card, and filter. After the build finishes, refresh Pages CMS to see the new display name in the post editor too.

## Add a category

Add an item to **Categories**. Enter a **Display name**, such as `Culture`, and a unique **Category ID**, such as `culture`. Use lowercase letters, numbers, and hyphens for the ID. Save, let the build finish, then refresh the editor to use the new category on a post.

To retire a category, first reassign every post that uses it, including drafts. Then remove it from **Categories** and save.

## Change the underlying category ID

For a browser-only ID change, add the replacement category first (using a distinct display name), then move each affected article and draft to it and save. Remove the old category after all posts have moved. You can then give the replacement the original display name.

Maintainers can also migrate an ID across every affected file in one batch. Close the local Studio and run this command from the repository:

```sh
npm run category -- rename world-events breaking-news
```

This changes the ID in `content/site.json` and in **every affected post**, including drafts. It preserves the display name and article addresses, then rebuilds the site. It rejects duplicate or invalid IDs. The command prints exactly which post files changed.

Review and commit `content/site.json` and the listed `post.json` files **together**, then push using GitHub Desktop or Git. Do not publish only the settings file after an ID migration: the corresponding post changes belong in the same commit. Reopen the Studio after the migration.

## Colors and text size

Open **Site settings** and expand **Colors and type**. The settings cover the following elements.

- **Page background:** the main page color.
- **Main text:** the main text and dark-section color.
- **Accent & buttons:** highlights, category labels, and primary buttons.
- **Secondary text:** supporting copy and metadata.
- **Soft backgrounds:** quieter panels and surfaces.
- **Text size:** enter `1` for the original scale or `1.1` for 110%. The allowed range is `0.8` through `1.3`.

Save and check the homepage and one article at desktop and phone widths, especially when using larger text. Choose colors with enough contrast for easy reading.

These settings are stored in the `theme` object in `content/site.json`. The build creates `dist/theme.css`; **never edit that generated file**.

## Change a particular font, size, or spacing

For more precise design edits, use the readable, sectioned stylesheet at `src/styles.css`:

| What you want to change | Where to look |
| --- | --- |
| Body font family | `:root` → `--sans` |
| Serif/italic font family | `:root` → `--serif` |
| Main homepage headline | `.hero h1` |
| Section headings | `h2` |
| Card titles | `.post-card h3` |
| Article headline | `.article-masthead h1` |
| Article paragraphs | `.article-body` |
| Gaps between cards | `.post-grid` |
| Mobile changes | The `@media (max-width: 760px)` section |

For example, adjust the `font-size` in `.post-card h3` to change only card headings. The existing `var(--font-scale, 1)` multiplier lets that size continue following the global size control. If you change a font family, also update the Google Fonts import or choose an installed system font.

## Homepage copy and structure

The Studio lets you edit the site description, homepage introduction, and about introduction. These live in `content/site.json` and are shared by the build.

For larger structural changes, `src/index.html` contains the homepage in this order:

1. Header and navigation
2. Hero introduction
3. Explainer grid (`id="explainers"`)
4. Research room (`id="research"`)
5. About section (`id="about"`)
6. Resource links (`id="resources"`)
7. Topic request section (`id="request"`)
8. Footer

To reorder sections, move the entire `<section>…</section>` block. Keep its `id` so navigation links still work. If you remove a section, remove the matching navigation link. The article page shell lives in `scripts/build.mjs`; the actual article renderer shared by published pages and the Studio is `src/shared/article.mjs`.

After source-code edits, run `npm run check`, then `npm run build`. Refresh the local site to inspect the result. Commit and push the changed source files through GitHub Desktop or Git; the Studio’s publish buttons intentionally publish content/settings, not unrelated code changes.

## External links

The Google Form and Instagram account URLs are in `content/site.json`. Learning-resource links are in `src/index.html`. The Google Form’s own question choices are managed in Google Forms and are separate from the site’s category list.
