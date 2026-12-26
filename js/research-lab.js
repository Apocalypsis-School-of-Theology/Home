/* ==========================================================================
   research-lab.js — simple text-analysis exercise
   Everything happens in the visitor's browser. The text is never uploaded or stored.
   What it does: counts characters, words, unique words, sentences and paragraphs; lists the most
   frequent words; finds Scripture references written with full book names; lists numbers; and shows
   a term in context. What it cannot do: it does not understand meaning, doctrine or intent.
   ========================================================================== */
(function () {
  "use strict";
  var MAX_CHARS = 200000;
  var STOP = ("the and of to a in that is was he for it with as his on be at by i this had not are but from or have an they which you were her all she there would their we him been has when who will more no if out so said what up its about into than them can only other thou thee thy thine ye unto shall hath doth shalt art hast wilt saith then also my me your our us do did does").split(" ");
  var stopSet = {}; STOP.forEach(function (w) { stopSet[w] = true; });

  // --- Pure analysis function (also used by the automated tests) -------------
  function analyze(text, opts) {
    opts = opts || {};
    var wordRe = /[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
    var words = (text.match(wordRe) || []).map(function (w) { return w.toLowerCase(); });
    var freq = {}; words.forEach(function (w) { freq[w] = (freq[w] || 0) + 1; });
    var unique = Object.keys(freq);
    var chars = text.length, charsNoSpace = text.replace(/\s/g, "").length;
    var sentences = text.split(/[.!?]+(?=\s|$)/).filter(function (s) { return /[\p{L}\p{N}]/u.test(s); }).length;
    var paragraphs = text.split(/\n\s*\n/).filter(function (s) { return s.trim(); }).length;
    var counted = unique.filter(function (w) { return !(opts.ignoreCommon && stopSet[w]); })
      .map(function (w) { return { word: w, count: freq[w] }; })
      .sort(function (a, b) { return b.count - a.count || a.word.localeCompare(b.word); });
    var longest = unique.slice().sort(function (a, b) { return b.length - a.length || a.localeCompare(b); })[0] || "";
    var totalLetters = words.reduce(function (s, w) { return s + w.length; }, 0);

    // Scripture references: full book names only (e.g. "John 3:16", "1 Corinthians 13:4-7").
    var refs = [];
    if (window.ApocBooks) {
      var names = window.ApocBooks.map(function (b) { return b.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"); });
      names.push("Psalm", "Song\\s+of\\s+Songs");
      var refRe = new RegExp("\\b(?:" + names.join("|") + ")\\s+\\d{1,3}(?::\\d{1,3}(?:\\s?[-–]\\s?\\d{1,3})?)?", "gi");
      var seen = {}, m;
      while ((m = refRe.exec(text)) !== null) { var r = m[0].replace(/\s+/g, " "); if (!seen[r.toLowerCase()]) { seen[r.toLowerCase()] = 1; refs.push(r); } }
    }
    var numbers = []; var nseen = {};
    (text.match(/\b\d+\b/g) || []).forEach(function (n) { if (!nseen[n]) { nseen[n] = 1; numbers.push(n); } });

    var contexts = [], termCount = 0;
    if (opts.term) {
      var t = opts.term.trim().toLowerCase();
      if (t) {
        var lower = text.toLowerCase(), i = lower.indexOf(t);
        while (i > -1) {
          termCount++;
          if (contexts.length < 10) contexts.push((i > 40 ? "…" : "") + text.slice(Math.max(0, i - 40), i + t.length + 40).replace(/\s+/g, " ") + (i + t.length + 40 < text.length ? "…" : ""));
          i = lower.indexOf(t, i + t.length);
        }
      }
    }
    return {
      chars: chars, charsNoSpace: charsNoSpace, words: words.length, unique: unique.length, sentences: sentences, paragraphs: paragraphs,
      avgWord: words.length ? totalLetters / words.length : 0, avgSentence: sentences ? words.length / sentences : 0,
      longest: longest, readingMinutes: words.length / 200, top: counted.slice(0, 10), refs: refs, numbers: numbers,
      term: opts.term ? opts.term.trim() : "", termCount: termCount, contexts: contexts
    };
  }
  window.ApocAnalysis = { analyze: analyze };

  var $ = function (id) { return document.getElementById(id); };
  var input = $("lab-input"); if (!input) return;
  var statusEl = $("lab-status"), out = $("lab-output"), countEl = $("lab-count");
  var analyseBtn = $("lab-analyse"), clearBtn = $("lab-clear"), copyBtn = $("lab-copy"), exSel = $("lab-example"), exBtn = $("lab-load");
  var ignore = $("lab-ignore"), termIn = $("lab-term");
  var summary = "";

  var EXAMPLES = {
    john: "John 3:16 (KJV): For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
    study: "Isaiah 28:10 (KJV): For precept must be upon precept, precept upon precept; line upon line, line upon line; here a little, and there a little.\n\nActs 17:11 (KJV): They received the word with all readiness of mind, and searched the scriptures daily, whether those things were so.\n\n2 Timothy 2:15 (KJV): Study to shew thyself approved unto God, a workman that needeth not to be ashamed, rightly dividing the word of truth.",
    beast: "Revelation 13:18 (KJV): Here is wisdom. Let him that hath understanding count the number of the beast: for it is the number of a man; and his number is Six hundred threescore and six."
  };

  function updateCount() {
    var n = input.value.length;
    countEl.textContent = n.toLocaleString() + " / " + MAX_CHARS.toLocaleString() + " characters";
    countEl.style.fontWeight = n > MAX_CHARS ? "700" : "400";
  }
  input.addEventListener("input", updateCount);

  exBtn.addEventListener("click", function () {
    if (!exSel.value) { window.Apoc.setStatus(statusEl, "warning", "Choose an example first."); exSel.focus(); return; }
    input.value = EXAMPLES[exSel.value]; updateCount(); out.replaceChildren();
    window.Apoc.setStatus(statusEl, "success", "Example loaded. Select “Analyse text”.");
  });

  clearBtn.addEventListener("click", function () {
    input.value = ""; termIn.value = ""; updateCount(); summary = ""; copyBtn.disabled = true;
    out.replaceChildren(window.Apoc.el("p", "caption", "Your analysis will appear here."));
    window.Apoc.setStatus(statusEl, "", "Cleared. Nothing was stored.");
    input.focus();
  });

  function h3(t) { return window.Apoc.el("h3", "", t); }

  function run() {
    var text = input.value;
    input.removeAttribute("aria-invalid");
    if (!text.trim()) {
      input.setAttribute("aria-invalid", "true");
      window.Apoc.setStatus(statusEl, "error", "There is no text to analyse. Type or paste some text, or load an example.");
      input.focus(); return;
    }
    if (text.length > MAX_CHARS) {
      input.setAttribute("aria-invalid", "true");
      window.Apoc.setStatus(statusEl, "error", "This text is " + text.length.toLocaleString() + " characters long. Please analyse no more than " + MAX_CHARS.toLocaleString() + " characters at a time.");
      return;
    }
    window.Apoc.setStatus(statusEl, "loading", "Analysing…");
    window.setTimeout(function () {
      var r;
      try { r = analyze(text, { ignoreCommon: ignore.checked, term: termIn.value }); }
      catch (e) { window.Apoc.setStatus(statusEl, "error", "The analysis failed: " + e.message); return; }
      render(r);
      window.Apoc.setStatus(statusEl, "success", "Analysis complete. " + r.words.toLocaleString() + " words analysed in your browser.");
    }, 20);
  }

  function render(r) {
    out.replaceChildren();
    var lines = ["Text analysis — Apocalypsis School of Theology Research Lab", ""];
    out.appendChild(h3("Counts"));
    var dl = window.Apoc.el("dl", "stats");
    [["Words", r.words], ["Unique words", r.unique], ["Sentences", r.sentences], ["Paragraphs", r.paragraphs],
     ["Characters", r.chars], ["Characters (no spaces)", r.charsNoSpace], ["Avg. word length", r.avgWord.toFixed(1)], ["Avg. words per sentence", r.avgSentence.toFixed(1)]]
      .forEach(function (s) {
        var d = window.Apoc.el("div", "stat"); d.appendChild(window.Apoc.el("dt", "", s[0])); d.appendChild(window.Apoc.el("dd", "", typeof s[1] === "number" ? s[1].toLocaleString() : s[1])); dl.appendChild(d);
        lines.push(s[0] + ": " + s[1]);
      });
    out.appendChild(dl);
    out.appendChild(window.Apoc.el("p", "", "Longest word: " + (r.longest || "—") + " · Approximate reading time: " + (r.readingMinutes < 1 ? "under 1 minute" : Math.round(r.readingMinutes) + " min") + " (at 200 words per minute)."));

    out.appendChild(h3("Most frequent words" + (ignore.checked ? " (common words ignored)" : "")));
    lines.push("", "Most frequent words:");
    if (r.top.length) {
      var wrap = window.Apoc.el("div", "table-wrap"); var table = document.createElement("table");
      table.innerHTML = ""; var cap = document.createElement("caption"); cap.className = "visually-hidden"; cap.textContent = "Most frequent words"; table.appendChild(cap);
      var head = document.createElement("thead"), hr = document.createElement("tr");
      ["Word", "Count", "Share of all words"].forEach(function (t) { var th = document.createElement("th"); th.scope = "col"; th.textContent = t; hr.appendChild(th); });
      head.appendChild(hr); table.appendChild(head);
      var tb = document.createElement("tbody");
      r.top.forEach(function (w) {
        var tr = document.createElement("tr");
        var pct = (w.count / r.words * 100).toFixed(1) + "%";
        [w.word, String(w.count), pct].forEach(function (t) { var td = document.createElement("td"); td.textContent = t; tr.appendChild(td); });
        tb.appendChild(tr); lines.push("  " + w.word + " — " + w.count + " (" + pct + ")");
      });
      table.appendChild(tb); wrap.appendChild(table); out.appendChild(wrap);
    } else { out.appendChild(window.Apoc.el("p", "", "No words left after ignoring common words.")); lines.push("  (none)"); }

    out.appendChild(h3("Scripture references found"));
    out.appendChild(window.Apoc.el("p", "", r.refs.length ? r.refs.join("; ") : "None found. Only full book names followed by a chapter (and optional verse) are recognised, e.g. “John 3:16”."));
    lines.push("", "Scripture references: " + (r.refs.length ? r.refs.join("; ") : "none found"));

    out.appendChild(h3("Numbers in the text"));
    out.appendChild(window.Apoc.el("p", "", r.numbers.length ? r.numbers.join(", ") + " (digits only; numbers written as words are not detected)." : "No numerals found."));
    lines.push("Numbers: " + (r.numbers.length ? r.numbers.join(", ") : "none"));

    if (r.term) {
      out.appendChild(h3("“" + r.term + "” in context"));
      out.appendChild(window.Apoc.el("p", "", r.termCount + " occurrence" + (r.termCount === 1 ? "" : "s") + " (case-insensitive, counts the letters wherever they appear, including inside longer words)."));
      lines.push("", "Term “" + r.term + "”: " + r.termCount + " occurrence(s)");
      if (r.contexts.length) {
        var ul = document.createElement("ul");
        r.contexts.forEach(function (c) { ul.appendChild(window.Apoc.el("li", "", c)); lines.push("  " + c); });
        out.appendChild(ul);
        if (r.termCount > r.contexts.length) out.appendChild(window.Apoc.el("p", "caption", "First " + r.contexts.length + " shown."));
      }
    }
    lines.push("", "Reminder: counts describe the text only. They do not establish meaning. Verify every result.");
    summary = lines.join("\n"); copyBtn.disabled = false;
  }

  copyBtn.addEventListener("click", function () {
    if (!summary) return;
    window.Apoc.copyText(summary).then(function () { window.Apoc.setStatus(statusEl, "success", "Result copied to the clipboard."); },
      function () { window.Apoc.setStatus(statusEl, "error", "Copying was blocked by the browser. Select the results and copy them manually."); });
  });
  analyseBtn.addEventListener("click", run);
  copyBtn.disabled = true; updateCount();
  out.replaceChildren(window.Apoc.el("p", "caption", "Your analysis will appear here."));
})();
