(() => {
  'use strict';
  const DOC_URL = (id, refreshed = false) => {
    const url = new URL(`https://docs.google.com/document/d/${encodeURIComponent(id)}/preview`);
    url.searchParams.set('embedded', 'true');
    if (refreshed) url.searchParams.set('refresh', String(Date.now()));
    return url.toString();
  };
  const validId = id => /^[A-Za-z0-9_-]{20,}$/.test(String(id || ''));
  const generations = new WeakMap();
  const timers = new WeakMap();

  function activate(frame, requestedId, refreshed = false) {
    const id = requestedId || frame.dataset.googleDoc;
    const shell = frame.closest('.doc-frame-shell') || frame.parentElement;
    const loading = shell?.querySelector('[data-frame-loading]');
    const error = shell?.querySelector('[data-frame-error]');
    const statusSelector = frame.dataset.status;
    const status = statusSelector ? document.querySelector(statusSelector) : null;
    const updatedSelector = frame.dataset.updated;
    const updated = updatedSelector ? document.querySelector(updatedSelector) : null;
    const loadingButtonSelector = frame.dataset.loadingButton;
    const loadingButton = loadingButtonSelector ? document.querySelector(loadingButtonSelector) : null;
    const finishButton = () => { if (window.APOCUI) window.APOCUI.finishButton(loadingButton); };
    const token = (generations.get(frame) || 0) + 1;
    generations.set(frame, token);
    window.clearTimeout(timers.get(frame));
    if (frame) { frame.onload = null; frame.onerror = null; }
    if (!validId(id)) {
      if (loading) loading.hidden = true;
      if (error) { error.hidden = false; error.textContent = 'The Google Docs document link is not valid.'; }
      if (status) status.textContent = 'The document link is invalid.';
      finishButton();
      return;
    }
    frame.dataset.googleDoc = id;
    let finished = false;
    if (loading) loading.hidden = false;
    if (error) error.hidden = true;
    if (loadingButton) loadingButton.disabled = true;
    shell?.classList.remove('is-loaded');
    if (status) status.textContent = 'Opening the read-only Google Docs preview…';

    const timeout = window.setTimeout(() => {
      if (finished || generations.get(frame) !== token) return;
      finished = true;
      if (loading) loading.hidden = true;
      if (error) error.hidden = false;
      if (loadingButton) loadingButton.disabled = false;
      if (status) status.textContent = 'The document preview is taking too long to respond. Use the Open Original Document link.';
      finishButton();
    }, 18000);
    timers.set(frame, timeout);

    const onLoad = () => {
      if (finished || generations.get(frame) !== token) return;
      finished = true;
      window.clearTimeout(timeout);
      timers.delete(frame);
      if (loading) loading.hidden = true;
      if (error) error.hidden = true;
      if (loadingButton) loadingButton.disabled = false;
      shell?.classList.add('is-loaded');
      if (status) status.textContent = 'Google Docs preview loaded. If the page asks you to sign in or request access, change the document sharing setting to “Anyone with the link — Viewer”.';
      if (updated) updated.textContent = 'Last preview response: ' + new Date().toLocaleString();
      finishButton();
    };
    frame.onload = onLoad;
    frame.onerror = () => {
      if (finished || generations.get(frame) !== token) return;
      finished = true;
      window.clearTimeout(timeout);
      timers.delete(frame);
      if (loading) loading.hidden = true;
      if (error) error.hidden = false;
      if (loadingButton) loadingButton.disabled = false;
      if (status) status.textContent = 'The document preview could not be opened. Use the original Google Doc link.';
      finishButton();
    };
    frame.src = DOC_URL(id, refreshed);
  }

  window.APOCDocPreview = {
    load(frame, id) { if (frame) activate(frame, id); },
    refresh(frame) {
      if (!frame) return;
      const id = frame.dataset.googleDoc;
      activate(frame, id, true);
    }
  };

  document.querySelectorAll('iframe[data-google-doc]').forEach(frame => activate(frame));
})();
