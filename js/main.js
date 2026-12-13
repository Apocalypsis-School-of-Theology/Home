/* ==========================================================================
   main.js — behaviour shared by every page
   - first-visit loader (hidden as soon as the page is ready)
   - mobile navigation toggle
   - current year in the footer
   - back-to-top button
   - small helpers used by the page scripts (window.Apoc)
   ========================================================================== */
(function () {
  "use strict";

  /* ---- Helpers shared by other scripts ---------------------------------- */
  var Apoc = (window.Apoc = window.Apoc || {});

  // localStorage can throw (private mode, blocked storage). Never let it break a page.
  Apoc.store = {
    get: function (key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set: function (key, value) { try { window.localStorage.setItem(key, value); return true; } catch (e) { return false; } }
  };

  // Update a status element. state: loading | success | error | warning | "" (neutral)
  Apoc.setStatus = function (el, state, message) {
    if (!el) return;
    if (state) el.setAttribute("data-state", state); else el.removeAttribute("data-state");
    el.textContent = message || "";
  };

  // Copy text to the clipboard with a fallback for older or restricted browsers.
  Apoc.copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(new Error("copy failed")); }
      catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  };

  // Create an element with optional class and text (always textContent, never HTML).
  Apoc.el = function (tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };

  Apoc.formatBytes = function (bytes) {
    var n = Number(bytes);
    if (!isFinite(n) || n <= 0) return "";
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(0) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  };

  // Reading text size shared by lessons, Bible reader and the study reader (saved on this device only).
  Apoc.initTextSize = function (decBtn, resetBtn, incBtn, outputEl) {
    var KEY = "apoc-text-size", MIN = 16, MAX = 28, DEFAULT = 18;
    var size = parseInt(Apoc.store.get(KEY), 10);
    if (!(size >= MIN && size <= MAX)) size = DEFAULT;
    function apply() {
      document.documentElement.style.setProperty("--reading-size", size / 16 + "rem");
      if (outputEl) outputEl.textContent = size + " px";
      if (decBtn) decBtn.disabled = size <= MIN;
      if (incBtn) incBtn.disabled = size >= MAX;
      Apoc.store.set(KEY, String(size));
    }
    if (decBtn) decBtn.addEventListener("click", function () { size = Math.max(MIN, size - 2); apply(); });
    if (incBtn) incBtn.addEventListener("click", function () { size = Math.min(MAX, size + 2); apply(); });
    if (resetBtn) resetBtn.addEventListener("click", function () { size = DEFAULT; apply(); });
    apply();
  };

  /* ---- Loader ------------------------------------------------------------ */
  var root = document.documentElement;
  var loader = document.getElementById("page-loader");
  function hideLoader() {
    if (!loader) return;
    loader.classList.add("is-hidden");
    root.classList.remove("show-loader");
    try { window.sessionStorage.setItem("apoc-seen", "1"); } catch (e) { /* ignore */ }
  }
  if (loader && root.classList.contains("show-loader")) {
    // Short minimum display so it does not flash, then always hide (never waits on remote services).
    window.setTimeout(hideLoader, 500);
  } else if (loader) {
    hideLoader();
  }

  /* ---- Footer year ------------------------------------------------------- */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---- Mobile navigation ------------------------------------------------- */
  var toggle = document.getElementById("nav-toggle");
  var nav = document.getElementById("primary-nav");
  if (toggle && nav) {
    var label = toggle.querySelector(".nav-toggle__label");
    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      if (label) label.textContent = open ? "Close" : "Menu";
    }
    toggle.addEventListener("click", function () { setOpen(toggle.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") { setOpen(false); toggle.focus(); }
    });
    document.addEventListener("click", function (e) {
      if (toggle.getAttribute("aria-expanded") === "true" && !nav.contains(e.target) && !toggle.contains(e.target)) setOpen(false);
    });
    // Reset when the window grows into the desktop layout
    window.addEventListener("resize", function () { if (window.innerWidth >= 1180) setOpen(false); });
  }

  /* ---- Back to top ------------------------------------------------------- */
  var toTop = document.getElementById("to-top");
  if (toTop) {
    window.addEventListener("scroll", function () {
      toTop.classList.toggle("is-visible", window.scrollY > 900);
    }, { passive: true });
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      var skip = document.querySelector(".skip-link"); if (skip) skip.focus({ preventScroll: true });
    });
  }
})();
