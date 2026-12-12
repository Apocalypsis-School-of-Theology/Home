/**
 * Read-only Google Docs gateway for Apocalypsis School of Theology.
 * Deploy as a Web App: Execute as Me; access Anyone.
 * Only IDs in ALLOWED_DOCUMENT_IDS can be retrieved.
 * This endpoint is for public student reading, not document editing.
 */
const ALLOWED_DOCUMENT_IDS = [
  "1wmb8S8QwENLc50tGofu8hwadj6zKmFS4z3QTEm9hgAE",
  "1BfcJERBH10cQU5rogiI-6dvFVBKYk_EygSmlI49CAsw",
  "1QIT24RHEZ-dfQ9kPM3YuJItwzeNO30Wegac8AFxlAoQ",
  "1FxRrTEQ1ScvMXgJSohYDnS6BpXTZHcr-UVw6mViWZFk"
];

function doGet(e) {
  const callback = String((e && e.parameter && e.parameter.callback) || "");
  const id = String((e && e.parameter && e.parameter.document) || "");
  let payload;
  if (!/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(callback)) {
    return ContentService.createTextOutput("Invalid callback").setMimeType(ContentService.MimeType.TEXT);
  }
  if (ALLOWED_DOCUMENT_IDS.indexOf(id) === -1) {
    payload = { error: true, message: "This document is not on the school's approved reading list." };
  } else {
    try {
      const doc = DocumentApp.openById(id);
      payload = { id: id, title: doc.getName(), text: doc.getBody().getText() };
    } catch (err) {
      payload = { error: true, message: "The document could not be opened. Check the deployment account's access to this Google Doc." };
    }
  }
  const safeJson = JSON.stringify(payload).replace(/</g, "\\u003c");
  return ContentService.createTextOutput(callback + "(" + safeJson + ");")
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
