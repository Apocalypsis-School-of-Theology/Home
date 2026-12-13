/* ==========================================================================
   classroom.js — public, read-only Google Docs Classroom preview
   Both the homepage classroom notice and the full Classroom board embed the
   same published Google Doc in read-only preview mode.
   ========================================================================== */
(function () {
  "use strict";

  var cfg = window.APOCALYPSIS_CONFIG || {};
  var documentId = String(cfg.classroomDocumentId || "");
  var previewUrl = /^[A-Za-z0-9_-]{20,80}$/.test(documentId)
    ? "https://docs.google.com/document/d/" + encodeURIComponent(documentId) + "/preview?embedded=true"
    : "";

  var fullBody = document.getElementById("board-body");
  var homeBody = document.getElementById("board-preview-body");
  var updatedEl = document.getElementById("board-updated");
  var refreshBtn = document.getElementById("board-refresh");

  function showUnavailable(container, message) {
    if (!container) return;
    container.replaceChildren();
    var note = document.createElement("p");
    note.className = "note note--warn";
    note.textContent = message;
    container.appendChild(note);
  }

  function createPreview(container, title, frameClass, height) {
    if (!container) return null;
    if (!previewUrl) {
      showUnavailable(container, "The classroom board is currently unavailable.");
      return null;
    }

    var frame = document.createElement("iframe");
    frame.className = frameClass;
    frame.title = title;
    frame.loading = container === homeBody ? "lazy" : "eager";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.setAttribute("allowfullscreen", "");
    frame.src = previewUrl;
    if (height) frame.style.height = height;

    frame.addEventListener("load", function () {
      var now = new Date();
      if (updatedEl) {
        updatedEl.textContent = "Preview opened: " + now.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
        updatedEl.setAttribute("datetime", now.toISOString());
      }
    });

    container.replaceChildren(frame);
    return frame;
  }

  function loadPreviews() {
    if (fullBody) {
      createPreview(fullBody, "Official Apocalypsis School of Theology classroom document", "classroom-preview-frame", "70vh");
    }
    if (homeBody) {
      createPreview(homeBody, "Read-only classroom document preview", "home-classroom-preview-frame", "500px");
    }
  }

  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      loadPreviews();
    });
  }

  loadPreviews();
})();
