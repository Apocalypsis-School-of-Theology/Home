/* ==========================================================================
   lesson.js — tools on the dynamic lesson reader: text size and "Listen to this lesson".
   The text that is read aloud is the lesson article itself (illustration briefs are skipped).
   ========================================================================== */
(function () {
  "use strict";
  var articles = Array.prototype.slice.call(document.querySelectorAll("article.article"));
  if (!articles.length) return;
  var $ = function (id) { return document.getElementById(id); };

  window.Apoc.initTextSize($("size-dec"), $("size-reset"), $("size-inc"), $("size-value"));

  function lessonText() {
    return articles.map(function (article) {
      var clone = article.cloneNode(true);
      clone.querySelectorAll(".no-speech").forEach(function (n) { n.remove(); });
      // Put a pause (full stop) after headings so they are not run into the next sentence.
      clone.querySelectorAll("h2, h3, h4").forEach(function (h) { if (!/[.!?:]$/.test(h.textContent.trim())) h.textContent = h.textContent.trim() + "."; });
      return clone.innerText || clone.textContent;
    }).join("\n");
  }

  window.ApocSpeech.create({
    getText: lessonText,
    els: {
      play: $("sp-play"), preview: $("sp-preview"), pause: $("sp-pause"), resume: $("sp-resume"), stop: $("sp-stop"),
      voice: $("sp-voice"), speed: $("sp-speed"), progress: $("sp-progress"), progressLabel: $("sp-progress-label"), status: $("sp-status")
    }
  });
})();
