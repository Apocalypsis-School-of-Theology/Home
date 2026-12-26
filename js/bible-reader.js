/* ==========================================================================
   bible-reader.js — Bible Reader
   Scripture text is requested live from the public bible-api.com service, which serves only
   public-domain or freely licensed translations. Nothing is stored on this website, no API key
   is used, and no verse text is ever invented: if the service cannot be reached the page says so
   and offers a retry and working source links.
   Deep links: ../bible-reader/index.html?edition=kjv&book=JHN&chapter=3&from=16&to=18
   ========================================================================== */
(function () {
  "use strict";
  var API = "https://bible-api.com/";
  var books = window.ApocBooks;
  var $ = function (id) { return document.getElementById(id); };

  // Editions this site is willing to display (all public domain).
  var EDITIONS = {
    kjv: { label: "King James Version (KJV)", note: "King James Version (Authorized Version), public domain." },
    asv: { label: "American Standard Version (ASV)", note: "American Standard Version (1901), public domain." },
    web: { label: "World English Bible (WEB)", note: "World English Bible, public domain." },
    clementine: { label: "Latin Vulgate (Clementine)", note: "Clementine Latin Vulgate, public domain." }
  };

  var editionSel = $("rd-edition"), bookSel = $("rd-book"), chapterSel = $("rd-chapter");
  var fromIn = $("rd-from"), toIn = $("rd-to"), readBtn = $("rd-read");
  var statusEl = $("rd-status"), passageEl = $("rd-passage"), attrEl = $("rd-attribution");
  var prevBtn = $("rd-prev"), nextBtn = $("rd-next"), copyBtn = $("rd-copy"), copyMsg = $("rd-copy-msg");
  var modeChk = $("rd-mode");
  var current = null, lastPlainText = "", inflight = null;

  /* ---- Fill the controls -------------------------------------------------- */
  Object.keys(EDITIONS).forEach(function (key) {
    var o = document.createElement("option"); o.value = key; o.textContent = EDITIONS[key].label; editionSel.appendChild(o);
  });
  books.forEach(function (b, i) {
    if (i === 0) { var og = document.createElement("optgroup"); og.label = "Old Testament"; bookSel.appendChild(og); }
    if (i === 39) { var ng = document.createElement("optgroup"); ng.label = "New Testament"; bookSel.appendChild(ng); }
    var o = document.createElement("option"); o.value = b.id; o.textContent = b.name;
    bookSel.lastElementChild.appendChild(o);
  });
  function fillChapters(keep) {
    var b = books[bookSel.selectedIndex >= 0 ? indexOfBook(bookSel.value) : 0];
    var previous = keep || chapterSel.value;
    chapterSel.replaceChildren();
    for (var c = 1; c <= b.n; c++) { var o = document.createElement("option"); o.value = String(c); o.textContent = String(c); chapterSel.appendChild(o); }
    chapterSel.value = previous && Number(previous) <= b.n ? String(previous) : "1";
  }
  function indexOfBook(id) { for (var i = 0; i < books.length; i++) if (books[i].id === id) return i; return 0; }
  bookSel.addEventListener("change", function () { fillChapters("1"); fromIn.value = ""; toIn.value = ""; });
  window.Apoc.initTextSize($("size-dec"), $("size-reset"), $("size-inc"), $("size-value"));
  modeChk.addEventListener("change", function () { passageEl.classList.toggle("reading-mode", modeChk.checked); });

  /* ---- Reading ------------------------------------------------------------ */
  function showMessage(kind, title, message, withRetry) {
    passageEl.replaceChildren();
    var note = window.Apoc.el("div", "note note--" + kind);
    note.appendChild(window.Apoc.el("strong", "note__label", title));
    note.appendChild(window.Apoc.el("p", "", message));
    if (withRetry) {
      var btn = window.Apoc.el("button", "btn btn--secondary btn--small", "Try again");
      btn.type = "button"; btn.addEventListener("click", function () { if (current) read(current); });
      note.appendChild(btn);
      var p = window.Apoc.el("p", "mb-0 mt-5");
      p.append("Or read this passage at a source site: ");
      [["bible-api.com", "https://bible-api.com/"], ["BibleHub", "https://biblehub.com/"], ["Blue Letter Bible", "https://www.blueletterbible.org/"]].forEach(function (l, i) {
        if (i) p.append(" · ");
        var a = window.Apoc.el("a", "ext", l[0]); a.href = l[1]; a.target = "_blank"; a.rel = "noopener noreferrer"; p.appendChild(a);
      });
      note.appendChild(p);
    }
    passageEl.appendChild(note);
  }

  function readFromControls() {
    var chapter = Number(chapterSel.value);
    var from = fromIn.value.trim() === "" ? null : Number(fromIn.value);
    var to = toIn.value.trim() === "" ? null : Number(toIn.value);
    fromIn.removeAttribute("aria-invalid"); toIn.removeAttribute("aria-invalid");
    if (from !== null && (!Number.isInteger(from) || from < 1)) { fromIn.setAttribute("aria-invalid", "true"); window.Apoc.setStatus(statusEl, "error", "The first verse must be a whole number of 1 or more."); fromIn.focus(); return; }
    if (to !== null && from === null) { fromIn.setAttribute("aria-invalid", "true"); window.Apoc.setStatus(statusEl, "error", "Enter a first verse before a last verse, or clear both to read the whole chapter."); fromIn.focus(); return; }
    if (to !== null && (!Number.isInteger(to) || to < from)) { toIn.setAttribute("aria-invalid", "true"); window.Apoc.setStatus(statusEl, "error", "The last verse must be a whole number that is not less than the first verse."); toIn.focus(); return; }
    read({ edition: editionSel.value, book: bookSel.value, chapter: chapter, from: from, to: to });
  }

  function candidateReferences(req) {
    var b = books[indexOfBook(req.book)];
    var verses = req.from ? ":" + req.from + (req.to && req.to !== req.from ? "-" + req.to : "") : "";
    var list = [encodeURIComponent(b.name) + "%20" + req.chapter + verses];
    // The Latin edition may expect a different book spelling; fall back to the standard code.
    if (req.edition === "clementine") list.push(encodeURIComponent(b.id) + "%20" + req.chapter + verses);
    return list;
  }

  function fetchWithTimeout(url, ms) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () { if (controller) controller.abort(); }, ms);
    return fetch(url, { headers: { Accept: "application/json" }, signal: controller ? controller.signal : undefined })
      .then(function (r) { window.clearTimeout(timer); return r; }, function (e) { window.clearTimeout(timer); throw e; });
  }

  function tryReferences(req, refs, i) {
    var url = API + refs[i] + "?translation=" + encodeURIComponent(req.edition);
    return fetchWithTimeout(url, 15000).then(function (response) {
      if (response.status === 429) { var e = new Error("The Bible service is receiving too many requests. Please wait about 30 seconds and try again."); e.final = true; throw e; }
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (response.ok && Array.isArray(data.verses) && data.verses.length) return data;
        if (i + 1 < refs.length) return tryReferences(req, refs, i + 1);
        var err = new Error(response.status === 404 || data.error
          ? "That passage was not found in this edition. Check the chapter and verse numbers."
          : "The Bible service returned an unexpected response (status " + response.status + ").");
        err.final = true; throw err;
      });
    });
  }

  function read(req) {
    current = req;
    var edition = EDITIONS[req.edition];
    var b = books[indexOfBook(req.book)];
    if (!edition) { showMessage("error", "Unknown edition", "Please choose one of the listed editions.", false); return; }
    if (typeof navigator.onLine === "boolean" && !navigator.onLine) {
      window.Apoc.setStatus(statusEl, "error", "You appear to be offline.");
      showMessage("error", "Offline", "No Scripture text is stored on this website, so a connection is needed to read a passage.", true); return;
    }
    var token = (inflight = {});
    readBtn.disabled = true; prevBtn.disabled = true; nextBtn.disabled = true; copyBtn.disabled = true;
    window.Apoc.setStatus(statusEl, "loading", "Loading " + b.name + " " + req.chapter + (req.from ? ":" + req.from + (req.to ? "-" + req.to : "") : "") + "…");
    passageEl.replaceChildren();
    var sk = window.Apoc.el("div", "skeleton"); sk.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 4; i++) sk.appendChild(document.createElement("span"));
    passageEl.appendChild(sk);

    tryReferences(req, candidateReferences(req), 0).then(function (data) {
      if (token !== inflight) return;
      renderPassage(req, data, edition);
      window.Apoc.setStatus(statusEl, "success", "Passage loaded: " + (data.reference || b.name + " " + req.chapter) + ".");
      syncUrl(req);
    }).catch(function (err) {
      if (token !== inflight) return;
      var msg = err && err.name === "AbortError" ? "The Bible service took too long to respond."
        : (err && err.final ? err.message : "The Bible service could not be reached. Check your connection.");
      window.Apoc.setStatus(statusEl, "error", msg);
      showMessage("error", "The passage could not be loaded", msg, true);
      attrEl.textContent = "";
    }).then(function () {
      if (token !== inflight) return;
      readBtn.disabled = false; updateNav();
    });
  }

  function renderPassage(req, data, edition) {
    passageEl.replaceChildren();
    var title = window.Apoc.el("h3", "passage-title", (data.reference || "") + " — " + edition.label);
    passageEl.appendChild(title);
    var p = document.createElement("p");
    var plain = [(data.reference || "") + " (" + edition.label + ")", ""];
    data.verses.forEach(function (v) {
      var span = document.createElement("span"); span.className = "verse";
      var sup = window.Apoc.el("sup", "vnum", String(v.verse)); sup.setAttribute("aria-label", "verse " + v.verse);
      var text = String(v.text || "").replace(/\s+/g, " ").trim();
      span.appendChild(sup); span.appendChild(document.createTextNode(text + " "));
      p.appendChild(span);
      plain.push("[" + v.verse + "] " + text);
    });
    passageEl.appendChild(p);
    attrEl.textContent = edition.note + " Text supplied by the bible-api.com service. Verify important quotations against a printed or scholarly edition.";
    plain.push("", edition.note + " Source: bible-api.com. Apocalypsis School of Theology.");
    lastPlainText = plain.join("\n");
    copyBtn.disabled = false;
    if (copyMsg) window.Apoc.setStatus(copyMsg, "", "");
  }

  /* ---- Previous / next chapter ------------------------------------------- */
  function neighbour(step) {
    if (!current) return null;
    var bi = indexOfBook(current.book), ch = current.chapter + step;
    if (ch < 1) { if (bi === 0) return null; bi -= 1; ch = books[bi].n; }
    else if (ch > books[bi].n) { if (bi === books.length - 1) return null; bi += 1; ch = 1; }
    return { edition: current.edition, book: books[bi].id, chapter: ch, from: null, to: null };
  }
  function updateNav() { prevBtn.disabled = !neighbour(-1); nextBtn.disabled = !neighbour(1); }
  function go(step) {
    var next = neighbour(step); if (!next) return;
    bookSel.value = next.book; fillChapters(String(next.chapter)); fromIn.value = ""; toIn.value = "";
    read(next);
    passageEl.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  prevBtn.addEventListener("click", function () { go(-1); });
  nextBtn.addEventListener("click", function () { go(1); });

  /* ---- Copy ---------------------------------------------------------------- */
  copyBtn.addEventListener("click", function () {
    if (!lastPlainText) return;
    window.Apoc.copyText(lastPlainText).then(function () {
      window.Apoc.setStatus(copyMsg, "success", "Passage copied to the clipboard.");
    }, function () {
      window.Apoc.setStatus(copyMsg, "error", "Copying was blocked by the browser. Select the text and copy it manually.");
    });
  });

  /* ---- URL handling ---------------------------------------------------------- */
  function syncUrl(req) {
    if (!window.history || !history.replaceState) return;
    var q = new URLSearchParams({ edition: req.edition, book: req.book, chapter: req.chapter });
    if (req.from) q.set("from", req.from); if (req.to) q.set("to", req.to);
    try { history.replaceState(null, "", "?" + q.toString()); } catch (e) { /* ignore */ }
  }

  readBtn.addEventListener("click", readFromControls);
  [fromIn, toIn].forEach(function (n) { n.addEventListener("keydown", function (e) { if (e.key === "Enter") readFromControls(); }); });

  fillChapters("1");
  var q = new URLSearchParams(location.search);
  var qb = q.get("book"), qe = q.get("edition");
  if (qe && EDITIONS[qe]) editionSel.value = qe;
  if (qb && books.some(function (b) { return b.id === qb; })) {
    bookSel.value = qb; fillChapters(q.get("chapter") || "1");
    if (q.get("from")) fromIn.value = q.get("from");
    if (q.get("to")) toIn.value = q.get("to");
    readFromControls();
  } else {
    window.Apoc.setStatus(statusEl, "", "Choose an edition, book and chapter, then select “Read passage”.");
    passageEl.replaceChildren(window.Apoc.el("p", "caption", "Your passage will appear here."));
    copyBtn.disabled = true; updateNav();
  }
})();
