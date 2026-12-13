/* ==========================================================================
   study-reader.js — Supplementary Study Reader
   Loads approved public Google Docs as plain text directly in the browser.
   Text-to-speech and reading controls remain local to the visitor's browser.
   ========================================================================== */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var select = $("doc-select"), loadBtn = $("doc-load"), source = $("doc-source");
  var content = $("doc-content"), statusEl = $("doc-status");
  var docs = [], loadedText = "";

  window.Apoc.initTextSize($("size-dec"), $("size-reset"), $("size-inc"), $("size-value"));

  var speech = window.ApocSpeech.create({
    getText: function () { return loadedText; },
    emptyMessage: "Load a study document first, then choose Read aloud.",
    els: {
      play: $("sp-play"), preview: $("sp-preview"), pause: $("sp-pause"), resume: $("sp-resume"), stop: $("sp-stop"),
      voice: $("sp-voice"), speed: $("sp-speed"), progress: $("sp-progress"), fill: $("sp-fill"), status: $("sp-speech-status")
    }
  });

  function placeholder(message) {
    content.replaceChildren(window.Apoc.el("p", "caption", message));
  }

  function currentDoc() {
    return docs.filter(function (doc) { return doc.id === select.value; })[0];
  }

  function updateSource() {
    var doc = currentDoc();
    if (doc && source) source.href = doc.url;
  }

  function loadList() {
    window.Apoc.setStatus(statusEl, "loading", "Loading the list of study documents…");
    return Promise.resolve(window.APOC_DATA && window.APOC_DATA.documents
      ? window.APOC_DATA.documents
      : Promise.reject(new Error("The document list (data/site-data.js) could not be read.")))
      .then(function (data) {
        docs = (data.documents || []).filter(function (doc) {
          return doc && /^[A-Za-z0-9_-]{20,80}$/.test(String(doc.id || "")) && doc.url;
        });
        select.replaceChildren();
        docs.forEach(function (doc) {
          var option = document.createElement("option");
          option.value = doc.id;
          option.textContent = doc.title || "Study document";
          select.appendChild(option);
        });
        if (!docs.length) {
          window.Apoc.setStatus(statusEl, "warning", "No study documents have been published yet.");
          loadBtn.disabled = true;
          return;
        }
        var wanted = new URLSearchParams(location.search).get("doc");
        if (wanted && docs.some(function (doc) { return doc.id === wanted; })) select.value = wanted;
        updateSource();
        window.Apoc.setStatus(statusEl, "", "Choose a document and select “Load document”.");
      })
      .catch(function (error) {
        window.Apoc.setStatus(statusEl, "error", error.message + " Publish the site (or run a local web server) so data files can be read.");
        loadBtn.disabled = true;
      });
  }

  function fetchDocument(documentId) {
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(String(documentId || ""))) {
      return Promise.reject(new Error("That study document link is not valid."));
    }
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, 20000);

    return fetch("https://docs.google.com/document/d/" + encodeURIComponent(documentId) + "/export?format=txt", {
      cache: "no-store",
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      if (!response.ok) {
        throw new Error("Google Docs did not allow this document to be read (status " + response.status + "). Check that it is shared as “Anyone with the link — Viewer”.");
      }
      return response.text();
    }).then(function (text) {
      if (/^\s*<(!doctype|html)/i.test(text)) {
        throw new Error("Google returned a sign-in or permission page. Check the document's viewer-sharing settings.");
      }
      return String(text || "").replace(/^\uFEFF/, "");
    }).catch(function (error) {
      if (error && error.name === "AbortError") throw new Error("The document request took too long. Please try again.");
      if (error instanceof TypeError) {
        throw new Error("The browser could not read the Google Docs text export. Check public viewer access and your connection, or open the original document.");
      }
      throw error;
    }).then(function (result) {
      window.clearTimeout(timer);
      return result;
    }, function (error) {
      window.clearTimeout(timer);
      throw error;
    });
  }

  function renderText(text) {
    content.replaceChildren();
    String(text || "").replace(/\r/g, "").split("\n").forEach(function (line) {
      var value = line.trim();
      if (!value) return;
      var paragraph = document.createElement("p");
      paragraph.textContent = value;
      content.appendChild(paragraph);
    });
  }

  function load() {
    speech.stop(false);
    loadedText = "";
    loadBtn.disabled = true;
    window.Apoc.setStatus(statusEl, "loading", "Retrieving the study document from Google Docs…");
    content.replaceChildren();
    var skeleton = window.Apoc.el("div", "skeleton");
    skeleton.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 4; i++) skeleton.appendChild(document.createElement("span"));
    content.appendChild(skeleton);

    fetchDocument(select.value).then(function (text) {
      text = String(text || "").trim();
      if (!text) throw new Error("The document is empty or contains no readable text.");
      loadedText = text;
      renderText(text);
      window.Apoc.setStatus(statusEl, "success",
        (currentDoc() && currentDoc().title || "Document") + " loaded: " + text.split(/\s+/).length + " words.");
    }).catch(function (error) {
      loadedText = "";
      placeholder("The document could not be loaded.");
      window.Apoc.setStatus(statusEl, "error", error.message + " You can still open the original Google Doc using the link above.");
    }).then(function () {
      loadBtn.disabled = false;
      loadBtn.textContent = "Reload document";
    });
  }

  select.addEventListener("change", function () {
    speech.stop(false);
    loadedText = "";
    updateSource();
    loadBtn.textContent = "Load document";
    placeholder("Select “Load document” to retrieve the chosen study document.");
    window.Apoc.setStatus(statusEl, "", "Selected “" + select.options[select.selectedIndex].text + "”.");
  });
  loadBtn.addEventListener("click", load);
  loadList();
})();
