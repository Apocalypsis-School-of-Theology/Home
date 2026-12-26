/* ========================================================================
   classroom.js — loads the published Classroom Google Doc as plain text.
   The full board and the homepage notice use the same Apps Script endpoint.
   ======================================================================== */
(function () {
  "use strict";

  var cfg = window.APOCALYPSIS_CONFIG || {};
  var documentId = String(cfg.classroomDocumentId || "");
  var fullBody = document.getElementById("board-body");
  var homeBody = document.getElementById("board-preview-body");
  var updatedEl = document.getElementById("board-updated");
  var refreshBtn = document.getElementById("board-refresh");
  var loading = false;

  function renderText(container, text, limit) {
    if (!container) return;
    container.replaceChildren();
    var lines = window.ApocDocs.cleanText(text).split("\n");
    var added = 0;
    lines.forEach(function (line) {
      var value = line.trim();
      if (!value || (limit && added >= limit)) return;
      var paragraph = document.createElement("p");
      paragraph.textContent = value;
      container.appendChild(paragraph);
      added++;
    });
    if (!added) container.appendChild(window.Apoc.el("p", "", "No classroom text is currently available."));
    if (limit && lines.filter(function (line) { return line.trim(); }).length > limit) {
      container.appendChild(window.Apoc.el("p", "", "…"));
    }
  }

  function showError(container, message) {
    if (!container) return;
    container.replaceChildren(window.Apoc.el("p", "note note--warn", message));
  }

  function loadBoard() {
    if (loading) return;
    if (!documentId) {
      var unavailable = "The classroom document has not been configured.";
      showError(fullBody, unavailable);
      showError(homeBody, unavailable);
      return;
    }
    loading = true;
    if (refreshBtn) refreshBtn.disabled = true;
    if (fullBody) fullBody.replaceChildren(window.Apoc.el("p", "", "Loading classroom notes…"));
    if (homeBody) homeBody.replaceChildren(window.Apoc.el("p", "", "Loading the latest classroom notice…"));

    window.ApocDocs.fetchDoc(documentId).then(function (result) {
      renderText(fullBody, result.text, 0);
      renderText(homeBody, result.text, 5);
      var now = new Date();
      if (updatedEl) {
        updatedEl.textContent = "Updated: " + now.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
        updatedEl.setAttribute("datetime", now.toISOString());
      }
    }).catch(function (error) {
      var message = "The classroom notes could not be loaded. " + error.message;
      showError(fullBody, message);
      showError(homeBody, message);
    }).then(function () {
      loading = false;
      if (refreshBtn) refreshBtn.disabled = false;
    });
  }

  if (refreshBtn) refreshBtn.addEventListener("click", loadBoard);
  loadBoard();
})();
