/* ==========================================================================
   reading-plan.js — optional embed of Listener's Bible and a print button.
   The third-party page is only loaded when the visitor asks for it (privacy + speed).
   ========================================================================== */
(function () {
  "use strict";
  var show = document.getElementById("plan-show");
  var box = document.getElementById("plan-embed");
  var print = document.getElementById("plan-print");
  var statusEl = document.getElementById("plan-status");
  if (show && box) {
    show.addEventListener("click", function () {
      if (typeof navigator.onLine === "boolean" && !navigator.onLine) { window.Apoc.setStatus(statusEl, "error", "You appear to be offline. Reconnect and try again."); return; }
      var frame = document.createElement("iframe");
      frame.className = "embed-frame";
      frame.src = "https://listenersbible.com/devotionals/";
      frame.title = "Listener’s Bible daily readings and Bible in a Year";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.loading = "lazy";
      box.replaceChildren(frame); box.hidden = false; show.hidden = true;
      window.Apoc.setStatus(statusEl, "warning", "If the area above stays blank, Listener’s Bible does not allow its page to be shown inside other sites. Use “Open Bible reading plan” instead.");
    });
  }
  if (print) print.addEventListener("click", function () { window.print(); });
})();
