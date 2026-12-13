/* ==========================================================================
   materials.js — public, read-only list of study documents.
   The list is stored locally in data/site-data.js; no database is required.
   ========================================================================== */
(function () {
  "use strict";
  var list = document.getElementById("materials-list");
  if (!list) return;
  var statusEl = document.getElementById("materials-status");
  var retryBtn = document.getElementById("materials-retry");

  function render(items) {
    list.replaceChildren();
    if (!items.length) {
      list.appendChild(window.Apoc.el("li", "empty-state", "No study documents have been published yet."));
      window.Apoc.setStatus(statusEl, "warning", "No published study documents are listed.");
      if (retryBtn) retryBtn.hidden = true;
      return;
    }

    items.forEach(function (doc) {
      var item = window.Apoc.el("li", "material");
      var info = window.Apoc.el("div");
      info.appendChild(window.Apoc.el("h3", "", doc.title || "Study document"));
      info.appendChild(window.Apoc.el("small", "", "Google Docs · read-only study document"));
      item.appendChild(info);

      if (doc.url && /^https:\/\//i.test(doc.url)) {
        var link = window.Apoc.el("a", "btn btn--secondary btn--small", "Open document");
        link.href = doc.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        item.appendChild(link);
      }
      list.appendChild(item);
    });

    window.Apoc.setStatus(statusEl, "success",
      items.length + " published study document" + (items.length === 1 ? "" : "s") + ".");
    if (retryBtn) retryBtn.hidden = true;
  }

  function load() {
    var data = window.APOC_DATA && window.APOC_DATA.documents;
    var items = data && Array.isArray(data.documents) ? data.documents.filter(function (doc) {
      return doc && /^[A-Za-z0-9_-]{20,80}$/.test(String(doc.id || "")) && /^https:\/\//i.test(String(doc.url || ""));
    }) : [];
    render(items);
  }

  if (retryBtn) retryBtn.addEventListener("click", load);
  load();
})();
