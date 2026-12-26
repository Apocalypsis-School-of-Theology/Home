/* ========================================================================
   lesson-reader.js — loads one lesson using the Google Doc ID in the URL.
   The content is displayed as safe text paragraphs and is read by the
   existing browser speech controls in lesson.js.
   ======================================================================== */
(function () {
  "use strict";

  var params = new URLSearchParams(window.location.search);
  var docId = params.get("docId") || params.get("id") || "";
  var title = window.ApocDocs.cleanText(params.get("title") || "Lesson");
  var description = window.ApocDocs.cleanText(params.get("description") || "");
  var titleEl = document.getElementById("lesson-title");
  var descriptionEl = document.getElementById("lesson-description");
  var article = document.getElementById("lesson-article");
  var statusEl = document.getElementById("lesson-load-status");

  if (titleEl) titleEl.textContent = title;
  if (descriptionEl) descriptionEl.textContent = description;
  document.title = title + " | Apocalypsis School of Theology";

  function renderText(text) {
    article.replaceChildren();
    var lines = window.ApocDocs.cleanText(text).split("\n");
    lines.forEach(function (line) {
      var value = line.trim();
      if (!value) return;
      var paragraph = document.createElement("p");
      paragraph.textContent = value;
      article.appendChild(paragraph);
    });
  }

  if (!docId) {
    window.Apoc.setStatus(statusEl, "error", "The lesson document ID is missing. Return to the Lessons page and select a lesson.");
    article.appendChild(window.Apoc.el("p", "note note--warn", "No lesson document was selected."));
    return;
  }

  window.Apoc.setStatus(statusEl, "loading", "Loading lesson text…");
  window.ApocDocs.fetchDoc(docId).then(function (result) {
    if (result.title && (!title || title === "Lesson")) {
      title = result.title;
      if (titleEl) titleEl.textContent = title;
      document.title = title + " | Apocalypsis School of Theology";
    }
    renderText(result.text);
    window.Apoc.setStatus(statusEl, "success", "Lesson loaded.");
  }).catch(function (error) {
    article.replaceChildren(window.Apoc.el("p", "note note--warn", "The lesson could not be loaded. " + error.message));
    window.Apoc.setStatus(statusEl, "error", error.message);
  });
})();
