/* ==========================================================================
   concordance.js — Bible Concordance
   Searches the text of a Bible edition through the public Bible SuperSearch API
   (api.biblesupersearch.com). The service performs the search; this page never invents
   results. Whole-word and exact-phrase options map to the service's own parameters.
   Limits: only KJV and ASV are offered because those are the editions whose search we use;
   the hosted service allows a limited number of requests per day for the whole website.
   ========================================================================== */
(function () {
  "use strict";
  var API = "https://api.biblesupersearch.com/api";
  var books = window.ApocBooks;
  var $ = function (id) { return document.getElementById(id); };
  var edSel = $("cc-edition"), qIn = $("cc-query"), whole = $("cc-whole"), phrase = $("cc-phrase");
  var searchBtn = $("cc-search"), clearBtn = $("cc-clear"), moreBtn = $("cc-more");
  var statusEl = $("cc-status"), resultsEl = $("cc-results"), errEl = $("cc-query-error");
  var EDITIONS = { kjv: "King James Version (KJV)", asv: "American Standard Version (ASV)" };
  Object.keys(EDITIONS).forEach(function (k) { var o = document.createElement("option"); o.value = k; o.textContent = EDITIONS[k]; edSel.appendChild(o); });

  var page = 1, lastPage = 1, shown = 0, state = null, busy = false;

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  // Build highlighted text using text nodes + <mark> (never innerHTML).
  function highlight(parent, text, terms, wholeWords) {
    var cleaned = terms.filter(Boolean).map(escapeRe);
    if (!cleaned.length) { parent.textContent = text; return; }
    var body = cleaned.join("|");
    var re = new RegExp(wholeWords ? "\\b(" + body + ")\\b" : "(" + body + ")", "gi");
    var last = 0, m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var mark = document.createElement("mark"); mark.textContent = m[0]; parent.appendChild(mark);
      last = m.index + m[0].length;
      if (m[0].length === 0) re.lastIndex++;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function showMessage(kind, title, msg, retry) {
    resultsEl.replaceChildren();
    var note = window.Apoc.el("div", "note note--" + kind);
    note.appendChild(window.Apoc.el("strong", "note__label", title));
    note.appendChild(window.Apoc.el("p", "", msg));
    if (retry) {
      var b = window.Apoc.el("button", "btn btn--secondary btn--small", "Try again"); b.type = "button";
      b.addEventListener("click", function () { startSearch(); }); note.appendChild(b);
    }
    resultsEl.appendChild(note);
  }

  function flatten(data, module) {
    var raw = data.results && data.results[module];
    if (Array.isArray(raw)) return raw;
    var out = [];
    if (raw && typeof raw === "object") Object.keys(raw).forEach(function (k) {
      var v = raw[k]; if (Array.isArray(v)) out = out.concat(v); else if (v && typeof v === "object" && v.text) out.push(v);
    });
    return out;
  }

  function request(s, pageNo) {
    var url = new URL(API);
    url.searchParams.set("search", s.query);
    url.searchParams.set("bible", s.edition);
    url.searchParams.set("data_format", "minimal");
    url.searchParams.set("markup", "none");
    url.searchParams.set("page", String(pageNo));
    url.searchParams.set("page_limit", "30");
    url.searchParams.set("whole_words", s.whole ? "true" : "false");
    url.searchParams.set("search_type", s.phrase ? "phrase" : "and");
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () { if (controller) controller.abort(); }, 20000);
    return fetch(url.toString(), { headers: { Accept: "application/json" }, signal: controller ? controller.signal : undefined })
      .then(function (r) { window.clearTimeout(timer); return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, data: d }; }); },
        function (e) { window.clearTimeout(timer); throw e; });
  }

  function render(s, data, append) {
    var verses = flatten(data, s.edition);
    if (!append) resultsEl.replaceChildren();
    if (!verses.length && !append) {
      showMessage("info", "No matches", "No verses in the " + EDITIONS[s.edition] + " matched “" + s.query + "”. Try another spelling, turn off “Match whole words”, or search fewer words.", false);
      return 0;
    }
    var list = resultsEl.querySelector("ul.result-list");
    if (!list) { list = document.createElement("ul"); list.className = "result-list"; resultsEl.appendChild(list); }
    var terms = s.phrase ? [s.query] : s.query.split(/\s+/);
    verses.forEach(function (v) {
      var li = document.createElement("li"); li.className = "result";
      var book = books[Number(v.book) - 1];
      var ref = (book ? book.name : "Book " + v.book) + " " + v.chapter + ":" + v.verse;
      var a = window.Apoc.el("a", "result__ref", ref);
      if (book) a.href = "../bible-reader/index.html?edition=" + encodeURIComponent(s.edition) + "&book=" + book.id + "&chapter=" + v.chapter + "&from=" + v.verse;
      a.title = "Open this verse in the Bible Reader";
      li.appendChild(a);
      var p = document.createElement("p"); highlight(p, String(v.text || ""), terms, s.whole); li.appendChild(p);
      list.appendChild(li);
    });
    return verses.length;
  }

  function finish(s, data, pageNo) {
    var paging = data.paging || (data.results && data.results.paging) || {};
    lastPage = Number(paging.last_page || 1);
    page = pageNo;
    var total = paging.total != null ? Number(paging.total) : null;
    moreBtn.hidden = !(page < lastPage);
    var msg = (total != null ? total + " matching verse" + (total === 1 ? "" : "s") + " found. " : "") +
      "Showing " + shown + (total != null ? " of " + total : "") + ".";
    window.Apoc.setStatus(statusEl, "success", msg);
  }

  function fail(err, append) {
    var offline = typeof navigator.onLine === "boolean" && !navigator.onLine;
    var msg = offline ? "You appear to be offline. Reconnect and try again."
      : err && err.name === "AbortError" ? "The search service took too long to respond."
      : err && err.final ? err.message : "The search service could not be reached. It may be temporarily offline or its daily request limit may have been reached.";
    window.Apoc.setStatus(statusEl, "error", msg);
    if (!append) showMessage("error", "The search could not be completed", msg, true);
  }

  function setBusy(v) { busy = v; searchBtn.disabled = v; moreBtn.disabled = v; }

  function startSearch() {
    var query = qIn.value.trim().replace(/\s+/g, " ");
    qIn.removeAttribute("aria-invalid"); errEl.textContent = "";
    if (query.length < 2 || query.length > 100 || !/[\p{L}\p{N}]/u.test(query)) {
      qIn.setAttribute("aria-invalid", "true");
      errEl.textContent = query.length > 100 ? "Please use 100 characters or fewer." : "Enter at least two characters, including a letter or number.";
      window.Apoc.setStatus(statusEl, "error", "Please correct the search word or phrase.");
      qIn.focus(); return;
    }
    if (busy) return;
    state = { query: query, edition: edSel.value, whole: whole.checked, phrase: phrase.checked };
    shown = 0; moreBtn.hidden = true; setBusy(true);
    window.Apoc.setStatus(statusEl, "loading", "Searching the " + EDITIONS[state.edition] + "…");
    resultsEl.replaceChildren();
    var sk = window.Apoc.el("div", "skeleton"); sk.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 4; i++) sk.appendChild(document.createElement("span")); resultsEl.appendChild(sk);
    request(state, 1).then(function (res) {
      if (!res.ok || res.data.error_level >= 4 || (res.data.errors && res.data.errors.length)) {
        var e = new Error((res.data.errors || []).join(" ") || "The search service returned an error (status " + res.status + ")."); e.final = true; throw e;
      }
      shown = render(state, res.data, false); finish(state, res.data, 1);
    }).catch(function (e) { fail(e, false); }).then(function () { setBusy(false); });
  }

  function loadMore() {
    if (busy || !state || page >= lastPage) return;
    setBusy(true);
    window.Apoc.setStatus(statusEl, "loading", "Loading more results…");
    request(state, page + 1).then(function (res) {
      if (!res.ok) { var e = new Error("More results could not be loaded (status " + res.status + ")."); e.final = true; throw e; }
      shown += render(state, res.data, true); finish(state, res.data, page + 1);
    }).catch(function (e) { fail(e, true); }).then(function () { setBusy(false); });
  }

  function clearAll() {
    qIn.value = ""; qIn.removeAttribute("aria-invalid"); errEl.textContent = "";
    state = null; shown = 0; page = 1; lastPage = 1; moreBtn.hidden = true;
    resultsEl.replaceChildren(window.Apoc.el("p", "caption", "Search results will appear here."));
    window.Apoc.setStatus(statusEl, "", "Search cleared. Enter a word or phrase to search again.");
    qIn.focus();
  }

  searchBtn.addEventListener("click", startSearch);
  moreBtn.addEventListener("click", loadMore);
  clearBtn.addEventListener("click", clearAll);
  qIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); startSearch(); } });
  // A single word cannot be an "exact phrase" in a meaningful way; the option still works, so no restriction is applied.
  resultsEl.replaceChildren(window.Apoc.el("p", "caption", "Search results will appear here."));
  moreBtn.hidden = true;
  window.Apoc.setStatus(statusEl, "", "Enter a word or phrase to begin.");
})();
