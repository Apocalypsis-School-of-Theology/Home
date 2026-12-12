# Website Verification Report — Mature Classroom Board and Functional Repair

## Scope

This update refines the current Apocalypsis School of Theology static website. It retains the restored homepage, the original page set and image assets, the existing Classroom Google Docs preview, and the browser-only feature approach. The Classroom board now uses a restrained academic green-and-brass frame, a traditional serif font stack, and 18px text for all typography controlled by this website, including status, loading, toolbar, and explanatory text.

The embedded Google Docs viewer is hosted on Google's domain. Browser same-origin protections prevent this static website from overriding the document's internal font family or text size. The board frame and the website-controlled text are styled locally; the typography inside the actual Google document remains controlled by the document itself.

The website remains static-only. It does not require a backend, database, Firebase, Apps Script, server-side code, or a website login.

## Source-level and local-server checks performed

- All 22 HTML pages parsed successfully.
- All 14 JavaScript files passed `node --check`.
- Both JSON files parsed successfully.
- All seven original JPG image assets are present.
- All 48 project files (excluding the empty `.nojekyll` marker) returned HTTP 200 from a local static HTTP server.
- Local page, script, stylesheet, image, CSS URL and data paths were checked; no missing local paths were found.
- Duplicate HTML IDs were checked; none were found.
- Image elements without `alt` attributes were checked; none were found.
- Placeholder `href="#"` and `javascript:` links were checked; none were found.
- External links using `target="_blank"` were checked for `rel="noopener noreferrer"`; no omissions were found.
- The CSS stylesheet parsed with zero reported syntax errors.
- Responsive navigation styles, reduced-motion fallbacks, and the 18px classroom board text rules were checked.
- The restored homepage was checked for its hero, introduction feature, six learning destinations, six study modules, Bible study tools, image gallery, Classroom preview, supplementary reader, media centre, reading plan, and closing call to action.
- The Classroom Google Doc ID and all four supplementary Google Doc IDs were checked against the bundled document list.
- No backend-specific configuration or Apps Script gateway is required by the website source.

## Feature repairs included

- Shared action feedback now exposes a clear completion method to asynchronous page tools. This prevents a spinner from remaining visible when a control stays disabled after an operation, such as when there are no more concordance results.
- Google Docs preview handlers use request generations and replace old iframe handlers so stale frame events cannot mark a newer document selection as completed.
- Supplementary Reader loading disables its Load button while the selected document preview is being opened, then re-enables it on success, timeout, or error.
- Classroom refresh shows its own loading state and retains a permanent link to the original Google Doc.
- Bible Reader clear and retry behaviour was strengthened, with safe verse rendering, request cancellation, timeout handling, and copy feedback.
- Concordance search parsing now accepts the documented Bible SuperSearch result variants; Clear remains available during a search so a visitor can cancel it.
- Concordance phrase and whole-word options remain mutually exclusive and pagination is shown only when more results are available.
- Media player load, timeout, failure and clear actions explicitly release their busy indicators.
- Supplementary Reader speech controls remain browser-only and support pasted text or a local `.txt` file; the file is not uploaded.

## External provider implementation notes

- English Bible passages use Bible SuperSearch with its documented passage response format.
- The Latin Vulgate reader uses getBible Query v3.
- Concordance requests use documented Bible SuperSearch search parameters for ASV/KJV; the Latin Vulgate option uses GetBible Search v3 and its documented response format. The GetBible translation catalog identifies the `vulgate` module as the Clementine Vulgate.
- These remote APIs depend on a live internet connection, provider availability and the applicable public request limits. Their live responses were not exercised in this restricted browser environment.

## Browser and service limitations

- Full interactive desktop/mobile browser testing could not be completed because Chromium navigation to the local site is blocked by the environment (`ERR_BLOCKED_BY_ADMINISTRATOR`).
- The live Google Docs iframe could not be visually verified in this environment. A Google Docs `load` event only confirms that Google returned a frame response; it cannot prove that the viewer permission screen is absent. If a visitor is asked to sign in or request access, the document owner must grant the intended audience viewer access.
- The website cannot read text from inside the cross-origin Google Docs viewer. The Supplementary Reader's speech controls therefore work with pasted text or a local `.txt` file rather than claiming to extract content from the Google Docs iframe.
- Bible Reader and Concordance depend on the external providers and network availability. Documentation was checked, but live API requests could not be fully exercised here.
- YouTube playback depends on YouTube availability and the video owner's embedding permissions.
- Browser speech playback depends on the speech synthesis capability and voices available on the visitor's device.

## Deployment

Upload the contents of this ZIP directly to the root of the static website repository. Keep `index.html`, `styles.css`, `main.js`, page HTML files, JavaScript, image files and `documents.json` together at the repository root. The ZIP has no enclosing project folder.
