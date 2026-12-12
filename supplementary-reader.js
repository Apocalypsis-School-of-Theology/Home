(() => {
  'use strict';
  const select = document.getElementById('lesson-document');
  const source = document.getElementById('reader-source');
  const openLink = document.getElementById('lesson-play');
  const load = document.getElementById('lesson-load');
  const frame = document.getElementById('supplementary-doc-frame');
  const status = document.getElementById('lesson-status');
  if (!select || !load || !frame || !status) return;
  let documents = [];
  function selectedDocument() { return documents.find(item => item.id === select.value); }
  function updateSource() {
    const doc = selectedDocument();
    if (source && doc) source.href = doc.url;
    if (source && !doc) source.removeAttribute('href');
    if (openLink && doc) openLink.href = doc.url;
    if (openLink && !doc) openLink.removeAttribute('href');
  }
  select.addEventListener('change', updateSource);
  select.disabled = true;
  status.textContent = 'Loading the list of approved study documents…';
  fetch(new URL('documents.json', document.baseURI), { cache: 'no-store' })
    .then(response => { if (!response.ok) throw new Error('Could not read the study-document list.'); return response.json(); })
    .then(data => {
      documents = Array.isArray(data.documents) ? data.documents : [];
      select.replaceChildren();
      documents.forEach(doc => {
        const option = document.createElement('option'); option.value = doc.id; option.textContent = doc.title || 'Study document'; select.append(option);
      });
      select.disabled = !documents.length;
      updateSource();
      status.textContent = documents.length ? 'Choose a document, then select Load selected document.' : 'No study documents are currently listed.';
    })
    .catch(() => { select.replaceChildren(); select.add(new Option('Document list unavailable', '')); select.disabled = true; status.textContent = 'The document list could not be loaded. Refresh the page to try again.'; });

  load.addEventListener('click', () => {
    const doc = selectedDocument();
    if (!doc) { status.textContent = 'Choose an available study document first.'; return; }
    status.textContent = 'Opening ' + (doc.title || 'the selected document') + '…';
    frame.dataset.status = '#lesson-status';
    if (!window.APOCDocPreview) { status.textContent = 'The document preview could not start. Refresh the page and try again.'; return; }
    window.APOCDocPreview.load(frame, doc.id);
  });
})();
