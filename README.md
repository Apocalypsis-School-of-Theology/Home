# Apocalypsis School of Theology — website

A static multi-page website built with HTML5, CSS3 and vanilla JavaScript. The website has no framework or build step. Lessons and Classroom notes are retrieved as plain text from Google Docs through the school’s published Google Apps Script web app.

## Publish the website

Upload all contents of this website root folder to the root of a GitHub repository and enable GitHub Pages:

**Settings → Pages → Deploy from branch → `main` / root**

Keep the home `index.html` in the published root beside the named page folders and the `css`, `js`, `data` and `images` folders. All paths are relative.

## Main contents

| Path | Purpose |
|---|---|
| `index.html`, `404.html`, `*/index.html` | Home page, 404 page and named school pages |
| `lessons/index.html` | Searchable lesson catalogue loaded from the central Google Doc index |
| `lesson-reader/index.html` | Reusable reader for an individual Google Doc lesson |
| `classroom/index.html` | Classroom blackboard loaded from its configured Google Doc |
| `css/styles.css` | Shared visual design, layout, components and print styles |
| `js/` | Browser-only navigation, Google Docs loading, lessons, Classroom, Bible tools and other features |
| `js/config.js` | Classroom Google Doc ID and share URL |
| `data/dictionary-data.js` | Local introductory dictionary entries |
| `images/` | Website image assets |

The header and footer are repeated in each page so the site works without a framework or build process.

## Lesson catalogue and reader

The lesson catalogue reads the Google Doc with ID `1NqwkKEEcZxe1N6yj5wikiB0yh8EPTOJLVO-5qZ2vTic`. Each lesson entry should contain three parts in order: lesson title, Google Docs link, and lesson description. The website extracts the document ID from each link and creates a lesson card. Selecting a card opens `lesson-reader/index.html`, which requests that lesson document through the same Apps Script service and displays its text with text-size and speech controls. Asterisks and hash symbols are removed from retrieved text.

The homepage preview uses the same lesson index. The search field on the Lessons page searches lesson titles and descriptions. The former local lesson pages and category filters are no longer used.

## Classroom blackboard

The Classroom page requests the configured Classroom Google Doc through the Apps Script service and displays the returned text in the blackboard. The homepage also shows a short preview of the same document. The Refresh notes button requests the document again. The “Open original Google Doc” link opens the source document directly.

## Google Apps Script access

The Google Apps Script web app URL is configured in `js/google-docs.js`. The supplied `/exec/exec` endpoint is tried first, followed by the standard `/exec` URL form. The Apps Script deployment and source Google Docs must permit the website visitor to view the requested text. The site does not bypass Google Drive permissions.

## Other features

The site retains the Bible Reader, Concordance, Bible Dictionary, Reference Library, Research Lab, Media Centre, Reading Plan, About, Programmes, Contact, Privacy and Accessibility pages. The Digital Library, supplementary Study Reader, old static lesson pages and classroom supplementary-document list have been removed.

## External services

Bible Reader, Concordance, YouTube embeds, the Apps Script lesson feed, and external resource links require a network connection. Browser speech depends on voices supplied by the visitor’s device and browser.
