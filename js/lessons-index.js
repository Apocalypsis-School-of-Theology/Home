/* ==========================================================================
   lessons-index.js — search and category filter for the lessons catalogue.
   The lesson cards are written in the HTML (so the catalogue works without JavaScript);
   this script only hides cards that do not match the search words or the chosen category.
   ========================================================================== */
(function () {
  "use strict";
  var search = document.getElementById("lesson-search");
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-category-chip]"));
  var cards = Array.prototype.slice.call(document.querySelectorAll(".lesson-card"));
  var statusEl = document.getElementById("lesson-count");
  var empty = document.getElementById("lesson-empty");
  var clear = document.getElementById("lesson-clear");
  if (!search || !cards.length) return;

  var category = "all";

  function apply() {
    var words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    var shown = 0;
    cards.forEach(function (card) {
      var haystack = (card.getAttribute("data-search") || card.textContent).toLowerCase();
      var matchesText = words.every(function (w) { return haystack.indexOf(w) > -1; });
      var matchesCat = category === "all" || card.getAttribute("data-category") === category;
      var visible = matchesText && matchesCat;
      card.hidden = !visible;
      if (visible) shown++;
    });
    empty.hidden = shown !== 0;
    clear.hidden = !(words.length || category !== "all");
    window.Apoc.setStatus(statusEl, "", "Showing " + shown + " of " + cards.length + " lessons.");
  }

  search.addEventListener("input", apply);
  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      category = chip.getAttribute("data-category-chip");
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c === chip ? "true" : "false"); });
      apply();
    });
  });
  function reset() {
    search.value = ""; category = "all";
    chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-category-chip") === "all" ? "true" : "false"); });
    apply(); search.focus();
  }
  clear.addEventListener("click", reset);
  var emptyReset = document.getElementById("lesson-empty-reset");
  if (emptyReset) emptyReset.addEventListener("click", reset);
  apply();
})();
