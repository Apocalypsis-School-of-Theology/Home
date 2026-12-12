# Apocalypsis School of Theology — GitHub Pages

This is a **flat-folder** GitHub Pages package. All files, including images and configuration, sit directly beside `index.html`; there are no nested asset folders.

## Included files

- `index.html` — existing school website, retained content, gallery, classroom board, dictionary, Bible resources, research sections and speech reader.
- Seven JPEG images — including the new `advanced-christian-theology.jpg` Introduction image.
- `documents.json` — the four Google Docs already linked in the site.
- `classroom.json` — published, read-only lecture-board content.
- `config.js` — public setting for the Google Apps Script reader URL.
- `google-docs-reader.gs` — read-only Google Apps Script gateway source.
- `.nojekyll` — GitHub Pages configuration marker.

## Publish on GitHub Pages

1. Download and extract the ZIP.
2. Open the extracted folder and select **all its contents**.
3. Upload them directly into the repository folder selected in **Settings → Pages** (commonly the repository root). Do not upload the enclosing folder as a nested directory.
4. Commit the changes and wait for GitHub Pages to publish.

## New Introduction image and author-photo area

The new graduation-cap and *Advanced Christian Theology* book image appears before the existing gallery and links to the existing Introduction lesson. The author-photo uploader currently provides a local browser preview saved in that browser only. It does **not** publish the selected image to other visitors. Cross-device public photo uploads require a configured authenticated storage backend; no public credentials or private keys have been embedded in this static site.

## Administrator-only editing

GitHub Pages is static hosting; it cannot securely authenticate an administrator or write changes to the repository by itself. The website therefore does not pretend to offer a secure in-page admin password. Publishing authority is controlled by GitHub repository permissions: keep repository write/admin access limited to you. Public visitors can read the site but cannot change its files.

To update lecture notes, edit `classroom.json` in GitHub and commit. The public blackboard remains read-only. This is the secure administrator workflow available without adding a backend account or exposing a secret token in the public site. To add, remove or rename a Google Docs resource, edit `documents.json`; the corresponding ID must also be added to or removed from `ALLOWED_DOCUMENT_IDS` in `google-docs-reader.gs`, then redeploy the Apps Script as a new version. Website layout/content changes are made by editing `index.html` in the repository.

**Never put a GitHub personal access token, password, or private key in this public repository.** If you later want a private web-based admin dashboard that writes changes automatically, it needs a separate authenticated backend or a CMS with an OAuth service; GitHub Pages alone cannot provide that security.

## Activate Google Docs text-to-speech

The reader uses the browser's built-in speech engine. It can load the four approved Google Docs through the included Apps Script gateway. The speech playback code has been hardened for longer mobile readings, but Google Docs loading will not work until you deploy the included Apps Script and place its `/exec` URL in `config.js`. The gateway is intentionally read-only and returns only IDs in its allowlist. Only add documents that are meant to be available to students.

1. Sign into the Google account that can open the four study documents.
2. Visit [Google Apps Script](https://script.google.com/) and create a new project.
3. Open `google-docs-reader.gs` from this folder, copy its complete contents into the Apps Script editor (usually `Code.gs`), and save.
4. Choose **Deploy → New deployment → Web app**.
5. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Deploy and authorize the requested document-reading access.
6. Copy the Web App URL ending in `/exec`.
7. Open `config.js` and replace `PASTE_YOUR_DEPLOYED_APPS_SCRIPT_WEB_APP_URL_HERE` with that URL, keeping the quotation marks.
8. Commit the changed `config.js` to GitHub.

The four documents must be accessible to the Google account that owns the Apps Script deployment. Since the web app is public, its allowlisted documents should be considered public reading material. Do not include confidential documents.

### Controls available in the reader

- Select and load any of the four Google Docs.
- Play, pause, resume and stop speech.
- Select an installed device voice and adjust reading speed.
- View the retrieved text while listening.

Voice availability depends on the visitor's browser and device. Android Chrome generally offers better support than some in-app browsers.

## Validation checklist

- Confirm `index.html`, all six images, JSON files, `config.js`, and the `.gs` source are at the same folder level.
- Confirm the gallery images load after deployment.
- Confirm `documents.json` loads the four existing study links.
- Deploy Apps Script and set the URL in `config.js`; then test loading and speaking each document.
- Confirm the classroom board displays `classroom.json` and is not editable by visitors.

The Ark image is an educational artistic reconstruction, not an authenticated photograph of the original Ark.
