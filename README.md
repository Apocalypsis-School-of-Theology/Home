# Apocalypsis School of Theology — website

A static multi-page website built with HTML5, CSS3 and vanilla JavaScript. There is no build step, database, Firebase project, Apps Script deployment or server-side code.

## Publish the website

Upload all contents of this website root folder to the root of a GitHub repository and enable GitHub Pages:

**Settings → Pages → Deploy from branch → `main` / root**

Keep the home `index.html` in the published root beside the named page folders and the `css`, `js`, `data` and `images` folders. Each named page is stored as `page-name/index.html`. All paths are relative.

## Main contents

| Path | Purpose |
|---|---|
| `index.html`, `404.html`, `*/index.html` | Home page, 404 page, and each named page (About, Programmes, Lessons, individual lessons, Bible Study, Classroom, Research Lab, Media Centre, Library, Study Reader, Reading Plan, Privacy and Accessibility) |
| `css/styles.css` | Shared visual design, layout, components and print styles |
| `js/` | Browser-only scripts for navigation, lessons, Bible tools, Classroom, Study Reader and other features |
| `data/site-data.js` | Local Library entries, approved study-document links and Classroom data |
| `data/dictionary-data.js` | Local introductory dictionary entries |
| `images/` | Website image assets |

The header and footer are repeated in each page so the site works without a framework or build process.

## Classroom blackboard and Study Reader

The homepage classroom notice and the full Classroom blackboard both embed the same Google Doc using Google Docs' read-only preview. The document ID and original link are listed in `js/config.js`. Visitors can read the published document but cannot edit it from the website. The Classroom page retains its Refresh notes button and original-document link.

The Google Doc must be shared with the intended audience (for example, **Anyone with the link — Viewer**). The website does not bypass Google Drive permissions. The Study Reader remains separate: it retrieves a selected document’s plain-text export and keeps its reading controls and browser text-to-speech feature.

## Published study documents

The Classroom page's published-document list and the Study Reader's selection list use the local `documents` entries in `data/site-data.js`. To add or remove a document, update that file with its document ID, title and share link, then republish the website.

## Website updates

Edit the relevant HTML, CSS, JavaScript, data or image files in the source folder and republish the static site. To update Classroom notes, edit the original Google Doc itself.

## Feature status

**Works without backend setup:** all pages and navigation, 16 lessons, lesson search and filters, dictionary, local Library, Research Lab text analysis, Media Centre links and embeds, reading controls, browser speech where supported, and print styles.

**Depends on external services and a network connection:** Google Docs preview and Study Reader document export, Bible Reader, Concordance, YouTube embeds and external resource links. External service availability and document sharing permissions may vary.

## Changing content

- Update Library entries, approved study-document links and Classroom data in `data/site-data.js`.
- Update dictionary entries in `data/dictionary-data.js`.
- Edit the corresponding HTML page to change lesson content or other page text.
- Keep original relative file paths consistent when adding or replacing assets.
