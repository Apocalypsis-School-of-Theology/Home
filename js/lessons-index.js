/* ========================================================================
   lessons-index.js — loads lesson cards from the central Google Doc index.
   Expected entry format:
     Lesson title
     Google Docs link
     Lesson description
   The catalogue and the homepage preview use this same source.
   ======================================================================== */
(function () {
  "use strict";

  var INDEX_DOCUMENT_ID = "1NqwkKEEcZxe1N6yj5wikiB0yh8EPTOJLVO-5qZ2vTic";
  var search = document.getElementById("lesson-search");
  var clear = document.getElementById("lesson-clear");
  var grid = document.getElementById("lesson-grid");
  var statusEl = document.getElementById("lesson-count");
  var empty = document.getElementById("lesson-empty");
  var featured = document.getElementById("featured-lessons");
  var lessons = [];

  /* Lessons published as local pages on this website. They are added after the lessons loaded from the Google Doc index. */
  var LOCAL_LESSONS = [
    {
      id: "local-computational-theology-lessons",
      path: "computational-theology-lessons/index.html",
      title: "Computational Theology: Definitions, Framework and Biblical Investigations",
      description: "Four lessons: definitions, an introduction to Computational Theology, discovering God\u2019s plan, and the Ephod, the life of Jesus and the number of the Beast."
    },
    {
      id: "local-learning-pathway-modules",
      path: "learning-pathway-modules/index.html",
      title: "Learning Pathway: Build Knowledge, One Module at a Time",
      description: "Six modules that move from foundational concepts toward real research questions and practical computational methods."
    }
  ];

  function docIdFromLine(line) {
    var match = String(line || "").match(/(?:\/document\/d\/|[?&]id=)([A-Za-z0-9_-]{20,80})/i);
    return match ? match[1] : "";
  }

  function previousNonEmpty(lines, start) {
    for (var i = start; i >= 0; i--) {
      if (lines[i].trim()) return { index: i, value: lines[i].trim() };
    }
    return null;
  }

  function nextNonEmpty(lines, start) {
    for (var i = start; i < lines.length; i++) {
      if (lines[i].trim()) return { index: i, value: lines[i].trim() };
    }
    return null;
  }

  function parseTitle(lines, urlIndex) {
    var item = previousNonEmpty(lines, urlIndex - 1);
    if (!item) return "";
    if (/^(?:url|link|google\s*doc(?:ument)?\s*link)\s*:?$/i.test(item.value)) {
      item = previousNonEmpty(lines, item.index - 1);
    }
    if (!item) return "";
    if (/^title\s*:?$/i.test(item.value)) item = previousNonEmpty(lines, item.index - 1);
    if (!item) return "";
    return item.value.replace(/^title\s*:\s*/i, "").trim();
  }

  function parseDescription(lines, urlIndex) {
    var item = nextNonEmpty(lines, urlIndex + 1);
    if (!item) return "";
    if (/^lesson\s*description\s*:?$/i.test(item.value)) {
      item = nextNonEmpty(lines, item.index + 1);
    } else {
      item.value = item.value.replace(/^lesson\s*description\s*:\s*/i, "");
    }
    return item ? item.value.trim() : "";
  }

  function parseLessons(rawText) {
    var cleaned = window.ApocDocs.cleanText(rawText);
    var lines = cleaned.split("\n");
    var found = [], seen = {};

    lines.forEach(function (line, index) {
      var id = docIdFromLine(line);
      if (!id || seen[id]) return;
      var title = parseTitle(lines, index);
      var description = parseDescription(lines, index);
      if (!title) title = "Untitled lesson";
      seen[id] = true;
      found.push({ id: id, title: title, description: description });
    });
    return found;
  }

  function makeCard(lesson, number, basePath) {
    var article = document.createElement("article");
    article.className = "card lesson-card";
    article.setAttribute("data-search", (lesson.title + " " + lesson.description).toLowerCase());

    var meta = document.createElement("div");
    meta.className = "card__meta";
    var num = document.createElement("span");
    num.className = "num";
    num.textContent = "LESSON " + String(number).padStart(2, "0");
    meta.appendChild(num);
    article.appendChild(meta);

    var heading = document.createElement("h3");
    heading.textContent = lesson.title;
    article.appendChild(heading);

    if (lesson.description) {
      var desc = document.createElement("p");
      desc.textContent = lesson.description;
      article.appendChild(desc);
    }

    var foot = document.createElement("div");
    foot.className = "card__foot";
    var link = document.createElement("a");
    link.className = "btn btn--secondary btn--small";
    link.textContent = "Open lesson";
    if (lesson.path) {
      link.href = basePath + lesson.path;
    } else {
      var params = new URLSearchParams();
      params.set("docId", lesson.id);
      params.set("title", lesson.title);
      params.set("description", lesson.description || "");
      link.href = basePath + "lesson-reader/index.html?" + params.toString();
    }
    link.setAttribute("aria-label", "Open lesson: " + lesson.title);
    foot.appendChild(link);
    article.appendChild(foot);
    return article;
  }

  function renderCatalogue() {
    if (!grid) return;
    grid.replaceChildren();
    lessons.forEach(function (lesson, index) {
      grid.appendChild(makeCard(lesson, index + 1, "../"));
    });
    filterCards();
  }

  function renderFeatured() {
    if (!featured) return;
    featured.replaceChildren();
    lessons.slice(0, 3).forEach(function (lesson, index) {
      featured.appendChild(makeCard(lesson, index + 1, ""));
    });
    if (!lessons.length) {
      featured.appendChild(window.Apoc.el("p", "status", "No lessons are currently available."));
    }
  }

  function filterCards() {
    if (!grid || !search) return;
    var words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    var cards = Array.prototype.slice.call(grid.querySelectorAll(".lesson-card"));
    var shown = 0;
    cards.forEach(function (card) {
      var haystack = (card.getAttribute("data-search") || "").toLowerCase();
      var visible = words.every(function (word) { return haystack.indexOf(word) !== -1; });
      card.hidden = !visible;
      if (visible) shown++;
    });
    if (empty) empty.hidden = shown !== 0;
    if (clear) clear.hidden = words.length === 0;
    window.Apoc.setStatus(statusEl, "", "Showing " + shown + " of " + cards.length + " lessons.");
  }

  function showLoadError(error) {
    var message = "Lessons could not be loaded. " + (error && error.message ? error.message : "Please try again.");
    if (grid) grid.replaceChildren(window.Apoc.el("p", "note note--warn", message));
    if (featured) featured.replaceChildren(window.Apoc.el("p", "status", message));
    window.Apoc.setStatus(statusEl, "error", message);
  }

  if (search) search.addEventListener("input", filterCards);
  if (clear) clear.addEventListener("click", function () {
    search.value = "";
    filterCards();
    search.focus();
  });

  if (!grid && !featured) return;
  if (grid) window.Apoc.setStatus(statusEl, "loading", "Loading lessons from the lesson database…");

  window.ApocDocs.fetchDoc(INDEX_DOCUMENT_ID).then(function (result) {
    lessons = parseLessons(result.text);
    if (!lessons.length) throw new Error("The lesson index did not contain any Google Docs links in the expected title, link, description format.");
    lessons = lessons.concat(LOCAL_LESSONS);
    window.APOC_LESSONS = lessons.slice();
    if (!lessons.length) throw new Error("The lesson index did not contain any Google Docs links in the expected title, link, description format.");
    renderCatalogue();
    renderFeatured();
    window.Apoc.setStatus(statusEl, "success", lessons.length + " lessons loaded.");
  }).catch(showLoadError);
})();
