(() => {
  'use strict';
  const DOC_ID = '1jaFcpsH8SJT5tbnC8gAbliI3Xo-kMCwE-bjWiIVns9s';
  const frame = document.getElementById('classroom-doc-frame');
  const viewer = document.getElementById('classroom-viewer');
  const loading = document.getElementById('classroom-loading');
  const status = document.getElementById('classroom-status');
  const updated = document.getElementById('classroom-updated');
  const refresh = document.getElementById('classroom-refresh');
  const list = document.getElementById('classroom-documents');
  if (!frame || !viewer || !loading || !status || !refresh) return;

  let timeoutId = null;
  let generation = 0;
  let settled = false;
  let activeButton = null;
  const frameError = document.getElementById('classroom-frame-error');

  function setBusy(busy, message) {
    viewer.setAttribute('aria-busy', String(busy));
    loading.hidden = !busy;
    refresh.disabled = busy;
    refresh.textContent = busy ? 'Refreshing…' : 'Refresh board';
    if (busy && frameError) frameError.hidden = true;
    if (message) {
      const detail = loading.querySelector('span:last-child');
      if (detail) detail.textContent = message;
    }
  }

  function finish(token, message, failed = false) {
    if (token !== generation || settled) return;
    settled = true;
    window.clearTimeout(timeoutId);
    setBusy(false);
    status.textContent = message;
    if (frameError) frameError.hidden = !failed;
    if (window.APOCUI && activeButton) window.APOCUI.finishButton(activeButton);
    activeButton = null;
    if (failed) {
      const fallback = document.getElementById('classroom-open-fallback');
      if (fallback) fallback.hidden = false;
    } else {
      if (updated) updated.textContent = 'Preview opened: ' + new Date().toLocaleString();
      const fallback = document.getElementById('classroom-open-fallback');
      if (fallback) fallback.hidden = true;
    }
  }

  function loadDocument(isRefresh = false) {
    const token = ++generation;
    settled = false;
    window.clearTimeout(timeoutId);
    activeButton = isRefresh ? refresh : null;
    setBusy(true, isRefresh ? 'Refreshing the official lecture document…' : 'Opening the published lecture document…');
    status.textContent = isRefresh ? 'Refreshing the read-only classroom preview…' : 'Opening the read-only classroom preview…';
    const url = new URL(`https://docs.google.com/document/d/${DOC_ID}/preview`);
    url.searchParams.set('embedded', 'true');
    if (isRefresh) url.searchParams.set('refresh', String(Date.now()));
    timeoutId = window.setTimeout(() => {
      finish(token, 'The preview has not responded yet. Check the document sharing settings or open the original Google Doc.', true);
    }, 20000);
    // Bind each iframe event to this exact navigation. A late event from an
    // earlier preview must not complete a newer refresh request.
    frame.onload = () => finish(token, 'Google Docs returned a preview response. If the notes are not visible, open the original document and check viewer permissions.');
    frame.onerror = () => finish(token, 'The Google Docs preview could not be opened. Check your connection or open the original document.', true);
    frame.src = url.toString();
  }

  refresh.addEventListener('click', () => loadDocument(true));

  // Keep an external fallback visible at all times; iframe load events cannot
  // inspect Google's cross-origin document contents or its permission screen.
  loadDocument(false);

  if (list) {
    list.setAttribute('aria-busy', 'true');
    const controller = new AbortController();
    const listTimeout = window.setTimeout(() => controller.abort(), 12000);
    fetch(new URL('documents.json', document.baseURI), { cache: 'no-store', signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('The published document list could not be opened.');
        return response.json();
      })
      .then(data => {
        list.replaceChildren();
        const docs = Array.isArray(data.documents) ? data.documents : [];
        docs.forEach(doc => {
          if (!doc || !/^[A-Za-z0-9_-]{20,}$/.test(String(doc.id || ''))) return;
          const row = document.createElement('div'); row.className = 'doc-row';
          const info = document.createElement('div');
          const title = document.createElement('strong'); title.textContent = doc.title || 'Study document';
          const meta = document.createElement('p'); meta.textContent = 'Google Docs · external read-only document';
          info.append(title, meta);
          const link = document.createElement('a'); link.className = 'btn-link light';
          link.href = `https://docs.google.com/document/d/${encodeURIComponent(doc.id)}/edit`;
          link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = 'Open document ↗';
          row.append(info, link); list.append(row);
        });
        if (!list.children.length) list.textContent = 'No published study documents are currently listed.';
      })
      .catch(error => {
        list.textContent = error.name === 'AbortError' ? 'The document list took too long to load. Refresh the page to try again.' : 'The published document list is unavailable. You can still open the original Classroom Google Doc above.';
      })
      .finally(() => { window.clearTimeout(listTimeout); list.setAttribute('aria-busy', 'false'); });
  }
})();
