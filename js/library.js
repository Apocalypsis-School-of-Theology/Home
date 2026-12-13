/* ==========================================================================
   library.js — searchable, filterable Digital Library
   Items come from data/site-data.js (edit that file to add or change entries).
   Nothing is invented here: every title, description and link is read from that file.
   ========================================================================== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var listEl = $("lib-list"), statusEl = $("lib-status"), search = $("lib-search");
  var catSel = $("lib-category"), fmtSel = $("lib-format"), clearBtn = $("lib-clear"), emptyEl = $("lib-empty"), retryBtn = $("lib-retry");
  var items = [], nodes = [];

  function unique(key) { return items.map(function (i) { return i[key]; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).sort(); }
  function fillSelect(sel, values) {
    values.forEach(function (v) { var o = document.createElement("option"); o.value = v; o.textContent = v; sel.appendChild(o); });
  }

  function build() {
    listEl.replaceChildren(); nodes = [];
    items.forEach(function (it) {
      var art = document.createElement("article"); art.className = "lib-item";
      var info = document.createElement("div");
      var h = window.Apoc.el("h3", "", it.title); info.appendChild(h);
      var meta = window.Apoc.el("div", "card__meta");
      meta.appendChild(window.Apoc.el("span", "badge", it.category));
      meta.appendChild(window.Apoc.el("span", "badge", it.format));
      meta.appendChild(window.Apoc.el("span", "badge " + (it.location === "site" ? "badge--site" : "badge--external"), it.location === "site" ? "On this website" : "External site"));
      info.appendChild(meta);
      info.appendChild(window.Apoc.el("p", "", it.description));
      info.appendChild(window.Apoc.el("p", "help", "Source: " + it.source + " · Author: " + (it.author || "not stated")));
      art.appendChild(info);
      var a = window.Apoc.el("a", "btn btn--secondary btn--small", it.location === "site" ? "Open" : "Open in new tab");
      a.href = it.url;
      if (it.location !== "site") { a.target = "_blank"; a.rel = "noopener noreferrer"; a.classList.add("ext"); }
      a.setAttribute("aria-label", a.textContent + ": " + it.title);
      art.appendChild(a);
      art.setAttribute("data-search", [it.title, it.description, it.source, it.author, (it.tags || []).join(" "), it.category, it.format].join(" ").toLowerCase());
      listEl.appendChild(art); nodes.push({ node: art, item: it });
    });
  }

  function apply() {
    var words = search.value.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
    nodes.forEach(function (n) {
      var ok = words.every(function (w) { return n.node.getAttribute("data-search").indexOf(w) > -1; }) &&
        (!catSel.value || n.item.category === catSel.value) && (!fmtSel.value || n.item.format === fmtSel.value);
      n.node.hidden = !ok; if (ok) shown++;
    });
    emptyEl.hidden = shown !== 0;
    clearBtn.hidden = !(words.length || catSel.value || fmtSel.value);
    window.Apoc.setStatus(statusEl, "", "Showing " + shown + " of " + items.length + " items.");
  }

  function load() {
    retryBtn.hidden = true;
    window.Apoc.setStatus(statusEl, "loading", "Loading the library…");
    listEl.replaceChildren();
    var sk = window.Apoc.el("div", "skeleton"); sk.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 4; i++) sk.appendChild(document.createElement("span")); listEl.appendChild(sk);
    Promise.resolve(window.APOC_DATA && window.APOC_DATA.library ? window.APOC_DATA.library : Promise.reject(new Error("The library list (data/site-data.js) could not be read.")))
      .then(function (data) {
        items = (data.items || []).filter(function (i) { return i && i.title && /^(https?:\/\/|(?:\.\.\/)?[a-z0-9-]+\/index\.html)/i.test(i.url || ""); });
        catSel.length = 1; fmtSel.length = 1;
        fillSelect(catSel, unique("category")); fillSelect(fmtSel, unique("format"));
        build(); apply();
      })
      .catch(function (e) {
        listEl.replaceChildren(); retryBtn.hidden = false;
        window.Apoc.setStatus(statusEl, "error", e.message + "");
      });
  }
  [search, catSel, fmtSel].forEach(function (n) { n.addEventListener("input", apply); });
  clearBtn.addEventListener("click", function () { search.value = ""; catSel.value = ""; fmtSel.value = ""; apply(); search.focus(); });
  var er = $("lib-empty-reset"); if (er) er.addEventListener("click", function () { clearBtn.click(); });
  retryBtn.addEventListener("click", load);
  load();
})();
