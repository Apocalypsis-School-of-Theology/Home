/* ==========================================================================
   dictionary.js — Bible Dictionary search and A–Z browsing
   Data: data/dictionary-data.js (the original site's introductory entries).
   Works as you type and also when the Search button is used (helpful on phones).
   ========================================================================== */
(function () {
  "use strict";
  var data = (window.ApocDictionary || []).map(function (e) { return { term: e[0], def: e[1] }; });
  var $ = function (id) { return document.getElementById(id); };
  var input = $("dict-search"), form = $("dict-form"), results = $("dict-results"), statusEl = $("dict-status");
  var azEl = $("dict-az"), clearBtn = $("dict-clear");
  var letter = "";

  if (!data.length) {
    results.replaceChildren(window.Apoc.el("p", "note note--error", "The dictionary data could not be loaded."));
    return;
  }

  // Build the A–Z buttons. Letters with no entries are disabled (so we never promise a full dictionary).
  var available = {};
  data.forEach(function (e) { available[e.term.charAt(0).toUpperCase()] = true; });
  function azButton(label, value) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.setAttribute("data-letter", value);
    b.setAttribute("aria-pressed", value === "" ? "true" : "false");
    if (value && !available[value]) { b.disabled = true; b.title = "No entries for " + value; }
    b.addEventListener("click", function () {
      letter = value;
      Array.prototype.forEach.call(azEl.children, function (c) { c.setAttribute("aria-pressed", c === b ? "true" : "false"); });
      render();
    });
    azEl.appendChild(b);
  }
  azButton("All", "");
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(function (l) { azButton(l, l); });

  function highlight(parent, text, q) {
    if (!q) { parent.textContent = text; return; }
    var i = text.toLowerCase().indexOf(q), last = 0;
    while (i > -1) {
      parent.appendChild(document.createTextNode(text.slice(last, i)));
      var m = document.createElement("mark"); m.textContent = text.slice(i, i + q.length); parent.appendChild(m);
      last = i + q.length; i = text.toLowerCase().indexOf(q, last);
    }
    parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function render() {
    var q = input.value.trim().toLowerCase();
    var matches = data.filter(function (e) {
      return (!letter || e.term.charAt(0).toUpperCase() === letter) && (!q || (e.term + " " + e.def).toLowerCase().indexOf(q) > -1);
    });
    results.replaceChildren();
    clearBtn.hidden = !(q || letter);
    if (!matches.length) {
      var empty = window.Apoc.el("div", "empty-state");
      empty.appendChild(window.Apoc.el("p", "", "No entry matches" + (q ? " “" + input.value.trim() + "”" : "") + (letter ? " under the letter " + letter : "") + "."));
      empty.appendChild(window.Apoc.el("p", "mb-0", "This is a short introductory dictionary, not a complete one. Try a different spelling, search for a related word, or use the Reference Library for fuller resources."));
      results.appendChild(empty);
      window.Apoc.setStatus(statusEl, "warning", "0 entries found.");
      return;
    }
    matches.forEach(function (e) {
      var art = document.createElement("article"); art.className = "dict-entry";
      var h = document.createElement("h3"); highlight(h, e.term, q); art.appendChild(h);
      var p = document.createElement("p"); p.className = "mb-0"; highlight(p, e.def, q); art.appendChild(p);
      results.appendChild(art);
    });
    window.Apoc.setStatus(statusEl, "", matches.length + " of " + data.length + " entries shown.");
  }

  input.addEventListener("input", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  clearBtn.addEventListener("click", function () {
    input.value = ""; letter = "";
    Array.prototype.forEach.call(azEl.children, function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-letter") === "" ? "true" : "false"); });
    render(); input.focus();
  });
  render();
})();
