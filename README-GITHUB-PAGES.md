# Apocalypsis School of Theology — Enhanced Static Website

This package is an enhancement of the supplied original Apocalypsis School of Theology website. It retains the original site's identity, page content, existing lesson material, image assets, navigation concept, reference links, and Google Docs document list while improving interaction feedback, mobile behaviour, reader tools, and the classroom document preview.

## Static-only architecture

This website uses only HTML, CSS, vanilla JavaScript, images and local JSON files. It does **not** use a backend, database, Firebase, server-side code, Apps Script, account system, online administrator dashboard, or website login.

The website can be hosted as a static website, including GitHub Pages. The classroom board embeds the approved Google Doc using Google's own read-only preview. The document must be shared so visitors are allowed to view it (for example, “Anyone with the link — Viewer”). The website cannot bypass Google Drive permissions.

## Main files

- `index.html` — homepage
- `about.html` — school introduction and image gallery
- `programmes.html` — study pathway
- `lessons.html` — lessons catalogue
- `lesson-*.html` — complete supplied lesson pages with browser text-to-speech
- `bible-study.html` — Bible Study Centre
- `bible-reader.html` — passage reader
- `concordance.html` — Bible concordance search
- `dictionary.html` — introductory Bible dictionary
- `references.html` — reference directory
- `classroom.html` — Google Docs read-only classroom preview
- `supplementary-reader.html` — preview of the four supplementary Google Docs plus browser-only speech for pasted text or a local `.txt` file
- `research-lab.html` — research material and local text analysis
- `media.html` — YouTube player and related resources
- `reading-plan.html` — Listener's Bible resources
- `library.html` — searchable study resources
- `privacy.html`, `accessibility.html`, `admin.html`
- `styles.css`, `main.js`, `supplementary-speech.js`, and page-specific scripts
- `documents.json` — the existing four supplementary Google Docs and their links

## Classroom and supplementary documents

The Classroom board uses a restrained academic green-and-brass frame, a traditional serif typeface, and 18px typography for all text controlled by this website (including status, loading and explanatory text). The embedded Google Docs document is cross-origin; its internal font family and point size remain controlled by the Google Doc itself and cannot be overridden by this static site.

The public classroom document is embedded with this ID:

`1jaFcpsH8SJT5tbnC8gAbliI3Xo-kMCwE-bjWiIVns9s`

The supplementary reader uses the four entries in `documents.json`. The browser opens Google's `/preview` viewer directly. No website gateway is needed.

Google Docs content is hosted on Google's domain. Browser same-origin security means this static website cannot extract the text from inside the external viewer and pass that text to its own speech engine. Visitors can read the displayed document or open it in Google Docs. The local lesson pages retain their browser-native Listen/Pause/Resume/Stop text-to-speech controls.

## Interactive features

- Mobile navigation supports touch and keyboard, including Escape to close.
- Buttons receive a visible activity spinner; internal page navigation uses a progress line; external links announce that they are opening.
- Bible passage reader and concordance retrieve data directly from public external providers. English passage/concordance requests use Bible SuperSearch; Latin Vulgate reading and concordance requests use GetBible v3. Provider availability and supported editions may vary.
- Dictionary search filters the introductory entries bundled with the site.
- Lessons catalogue search filters the supplied lesson cards.
- Text-size and browser speech controls work on the local lesson pages where the browser supports speech synthesis. The Supplementary Reader also provides local text-to-speech for pasted text or a selected `.txt` file (up to 2 MB); the text is not uploaded or stored.
- Research Lab performs word, character, sentence, paragraph and term-frequency counts locally in the browser. It does not send entered text to a server.
- Media Centre validates YouTube URLs and uses the privacy-enhanced YouTube embed domain.
- Digital Library filters the existing local document list and approved external resource links.

## Publish

1. Extract this ZIP.
2. Upload the contents of this folder directly to the root of the static website repository. Keep `index.html` in the root beside `styles.css`, `main.js`, the image files and `documents.json`.
3. Enable the static hosting option for that repository.
4. Open the published homepage and test the mobile menu, all page links, Bible Reader, Concordance, lesson search, dictionary, classroom preview, supplementary reader, research analysis, video player and library search.

## Important limitations

- A Google Doc only displays if its Google Drive permissions permit the visitor to view it.
- Bible Reader and Concordance depend on public external Bible APIs and a network connection.
- YouTube playback depends on YouTube availability and the video owner's embedding permissions.
- The supplementary Google Docs viewer is cross-origin. The website cannot read its text for site-controlled speech synthesis. To use the Supplementary Reader speech controls, paste text copied from the Google Doc or load a plain-text `.txt` file.
- There is no online publishing dashboard. Website files are edited and republished by the site owner through the static host; Google Doc notes are edited by the document owner in Google Drive.
