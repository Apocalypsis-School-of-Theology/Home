/* ========================================================================
   google-docs.js — shared read-only Google Docs text loader.
   Uses the school's published Apps Script web app. No credentials are stored
   in this public website; the source Google Docs must be shared for viewing.
   ======================================================================== */
(function () {
  "use strict";

  var SCRIPT_ID = "AKfycbxFIuAwNsss2B6S64P2jBDgFa2iCOsKrCEDej2MxGj61-fxfh6a2PsyotNnqws85_Dy";
  // The first URL preserves the endpoint supplied for this website. The
  // standard /exec form is retained as a fallback for normal Apps Script URLs.
  var ENDPOINTS = [
    "https://script.google.com/macros/s/" + SCRIPT_ID + "/exec/exec?docId=",
    "https://script.google.com/macros/s/" + SCRIPT_ID + "/exec?docId="
  ];

  function cleanText(value) {
    return String(value == null ? "" : value)
      .replace(/^\uFEFF/, "")
      .replace(/\r/g, "")
      .replace(/[\*#_\-–—><]/g, "")
      .trim();
  }

  function findText(value, depth) {
    if (depth > 5 || value == null) return "";
    if (typeof value === "string") return cleanText(value);
    if (Array.isArray(value)) {
      var parts = value.map(function (item) { return findText(item, depth + 1); }).filter(Boolean);
      return parts.join("\n");
    }
    if (typeof value !== "object") return "";

    var preferred = ["text", "content", "plainText", "documentText", "body", "output", "data", "result", "value"];
    for (var i = 0; i < preferred.length; i++) {
      var key = preferred[i];
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        var found = findText(value[key], depth + 1);
        if (found) return found;
      }
    }
    return "";
  }

  function getTitle(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return "";
    var direct = value.title || value.name || value.documentTitle;
    if (direct) return cleanText(direct);
    return getTitle(value.data) || getTitle(value.result) || getTitle(value.document);
  }

  function parseResponse(raw) {
    var payload;
    try {
      payload = JSON.parse(raw);
    } catch (e) {
      if (/^\s*<(?:!doctype|html)/i.test(raw)) {
        throw new Error("The Apps Script returned a web page instead of document text. Check that the web app is deployed for public access.");
      }
      return { text: cleanText(raw), title: "" };
    }

    if (typeof payload === "string") return { text: cleanText(payload), title: "" };
    var text = findText(payload, 0);
    if (!text) {
      var message = payload && (payload.error || payload.message);
      throw new Error(message ? String(message) : "The Apps Script response did not contain a readable text field.");
    }
    return { text: text, title: getTitle(payload) };
  }

  function request(endpoint, docId) {
    return fetch(endpoint + encodeURIComponent(docId), {
      method: "GET",
      cache: "no-store",
      mode: "cors"
    }).then(function (response) {
      if (!response.ok) throw new Error("The document service returned status " + response.status + ".");
      return response.text();
    }).then(parseResponse);
  }

  function fetchDoc(docId) {
    docId = String(docId || "").trim();
    if (!/^[A-Za-z0-9_-]{20,80}$/.test(docId)) {
      return Promise.reject(new Error("The Google Doc ID is missing or invalid."));
    }

    return request(ENDPOINTS[0], docId).catch(function (firstError) {
      return request(ENDPOINTS[1], docId).catch(function (secondError) {
        if (secondError && secondError.message) throw secondError;
        throw firstError;
      });
    }).then(function (result) {
      if (!result.text) throw new Error("The Google Doc is empty or has no readable text.");
      return result;
    }).catch(function (error) {
      if (error && error.name === "TypeError") {
        throw new Error("The browser could not contact the Apps Script. Check the deployment access, internet connection, and that the web app allows browser requests.");
      }
      throw error;
    });
  }

  window.ApocDocs = {
    fetchDoc: fetchDoc,
    cleanText: cleanText
  };
})();
