# Edit Shari Explains in a browser

Open **Post Studio** in the website footer and choose the editing screen for the change you want to make. After you choose **Save**, GitHub Pages rebuilds Shari’s site. Refresh the public page when the build finishes.

| To change | Open |
| --- | --- |
| A published article’s headline, article text, cover or sources | **Posts** |
| Standalone pages with their own address, such as an FAQ or a glossary | **Pages** |
| The main headline, section headings and body text, navigation labels, homepage sections, research links, reading cards or footer | **Homepage** |
| Fonts, colors, text size, categories, site description, introductory paragraphs, Instagram link or Google Form link | **Site settings** |
| The wordmark, logo, browser icon, archive search messages, article labels or buttons | **Branding and labels** |

## Edit body text

- **An article.** Open **Posts**, choose its headline, and scroll to **Article text**. Click in the text to make a correction or paste new paragraphs. The toolbar adds links, headings, bold or italics. Choose **Save**. [How to publish a new post](HOW-TO-POST.md)
- **A homepage section.** Open **Homepage → Page sections** and expand its heading. Its **Section body text** field holds the introduction beside its heading. For example, expand “Consider this explained.” to change “Start with a headline.” Separate paragraphs with a blank line.
- **The opening introduction or Shari’s biography.** Open **Site settings → Homepage introduction** or **About Shari introduction**. For the About section’s opening lines, quote card and sign-off, use **Homepage → About Shari**.
- **A reading card or research link.** Open **Homepage → Further reading cards** or **Research links** and expand a title. You can edit its descriptive text, label and destination, add a new item, or move it higher in the list.

## Change the site’s appearance

Open **Site settings → Colors and type**. Choose a **Body font** for regular text and a **Heading font** for titles. **Original editorial pairing** restores the original mix of heading fonts. **Text size** scales the site together. Enter `1` for the original scale or `1.1` for 10% larger. The supported range is `0.8` through `1.3`.

**Heading alignment** and **Heading emphasis** set defaults across the site. For example, select **Center** and **All upright** for centered headings with no italic words. **Paragraph alignment** and **Paragraph emphasis** control the appearance of body text.

Use **Article reading width** to narrow or widen the text column and **Spacing between homepage sections** to give sections more or less room. **Article cards per row** sets the desktop archive to two, three or four cards across. The grid adapts for smaller screens.

For a single homepage heading, go to **Homepage → Page sections**, expand the section and change **Heading alignment** or **Heading italics**. For the main headline, use the same controls in **Top of page**. Choose **Use site setting** to follow the global default again. To italicize only part of a headline, choose **Italicize marked words** and mark the words with asterisks, as in `Consider this *explained.*`.

The five color fields control the page background, main text, accents and buttons, secondary text, and panel backgrounds. Enter a six-digit color such as `#242a29`. After saving, check the homepage and an article on your phone to see how your chosen fonts and colors read.

## Change the homepage artwork

In **Homepage → Top of page → Opening illustration**, choose **Replacement image** to use a photo or your own artwork. Enter a short description for readers who use screen readers. To keep the original paper illustration, leave the image blank and edit the wording on its cards, stamp and handwritten note. Turn off **Show the opening illustration** for a text-only opening. The **About Shari** group has similar controls for its quote card or photo and lets you edit the quote and signature.

## Reorder, hide or rename a homepage section

In **Homepage → Page sections**, move a section up or down in the list. This sets its order below the opening headline and category strip. Expand a section and turn off **Show this section** to hide it while keeping its content for later.

Edit **Navigation label** to change a menu item. An empty label leaves the section accessible on the page and removes its menu item. A hidden section also disappears from the menu. The **Section heading** field controls the title readers see on the page.

To add a new section for an announcement or a few paragraphs, use **Add** in **Page sections** and choose **Custom text**. Give it a unique **Custom section address**, such as `events`, and fill in the heading and body. Set **Navigation label** if you want a menu item. You can add several custom sections, each with its own address and heading style.

## Create a standalone page

Open **Pages → New page** for a longer piece such as an FAQ, glossary, or contact page. Enter its title, optional introduction and page text. Use the text toolbar to format headings, lists and links. Choose **Show in the main menu**, **Show in the footer**, or both. A short menu label such as “FAQ” can point to a longer title such as “Frequently asked questions.”

Set the status to **Published** and choose **Create entry**. A page first titled “Reading group” appears under `pages/reading-group/`. Changing its title later keeps the original address. To edit it, open its row under **Pages** and choose **Save** after making changes. Switching it to **Draft** removes its public page and menu links after the next build. You can share the direct address of a published page even when both menu switches are off.

## Change categories

- **Rename a category everywhere.** Open **Site settings → Categories**. Change the **Display name** from “World events” to “Breaking news” and keep the ID `world-events`. One save updates the category on article pages, cards and filters. After the build finishes, refresh Pages CMS for the post editor’s updated dropdown.
- **Add a category.** Add a new item. Give it a display name and a unique ID using lowercase letters, numbers and hyphens, such as “Civil rights” and `civil-rights`. Save and refresh the editor after the build finishes.
- **Change an existing ID in your browser.** Add the replacement category with a temporary, distinct display name. After it appears in the post editor, move each affected post and draft to the new category and save. Return to **Categories**, remove the old entry, then give the replacement its final display name. For a wording change alone, edit the display name.
- **Retire a category.** Reassign the articles and drafts that use it before removing the category.

## Change the publication name, logo or button labels

Edit **Site name** and **Site tagline** in **Site settings**. Open **Branding and labels** to change the two parts of the wordmark, upload a logo, or set the browser icon. This screen also holds search prompts, navigation and footer buttons, the default byline, and the words around article content.

## Change where contact buttons go

In **Site settings**, update **Instagram profile link** or **Topic request form link** and save. For Google Forms, use the public responder link. Edit the button text and small caption under **Homepage → Topic request button**. To edit the form’s questions or read responses, open the form in its owner’s Google account.

## For maintainers

Pages CMS stores the theme, categories and shared settings in `content/site.json`. The homepage form writes to `content/homepage.json`. Brand assets and interface wording are configured in `content/interface.json`. The field names and options are in `.pages.yml`. The site generates `dist/` when it builds.

For a bulk category ID migration, run `npm run category -- rename world-events breaking-news` from the repository root. This updates the site settings and every affected post together. Include all modified source files in the same commit. For layout changes beyond the CMS controls, edit the templates and stylesheet under `src/`, then run `npm run check` and `npm run build`.
