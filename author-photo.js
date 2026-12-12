(() => {
  'use strict';
  const input = document.getElementById('author-photo-input');
  const preview = document.getElementById('author-photo-preview');
  const clear = document.getElementById('author-photo-clear');
  const status = document.getElementById('author-photo-status');
  if (!input || !preview) return;

  const STORAGE_KEY = 'apoc-author-photo-preview';
  const say = (message) => { if (status) status.textContent = message; };
  function clearPreview(message = 'Local preview cleared.') {
    preview.removeAttribute('src');
    preview.style.display = 'none';
    input.value = '';
    try { localStorage.removeItem(STORAGE_KEY); } catch (_) { /* local preview still clears */ }
    say(message);
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && /^data:image\/(jpeg|png|webp);base64,/i.test(saved)) {
      preview.src = saved;
      preview.style.display = 'block';
      say('Previously saved local preview restored on this device.');
    }
  } catch (_) {
    say('Local preview storage is unavailable in this browser. You can still preview a selected image during this visit.');
  }

  input.addEventListener('change', () => {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      input.value = '';
      say('Please choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      input.value = '';
      say('Please choose an image smaller than 2 MB.');
      return;
    }
    const reader = new FileReader();
    say('Loading image preview…');
    reader.onload = () => {
      const value = String(reader.result || '');
      if (!/^data:image\/(jpeg|png|webp);base64,/i.test(value)) {
        say('The selected image could not be previewed.');
        return;
      }
      preview.src = value;
      preview.style.display = 'block';
      try {
        localStorage.setItem(STORAGE_KEY, value);
        say('Image preview saved on this device only. It has not been published to the website.');
      } catch (_) {
        say('Image preview is visible for this visit, but could not be saved on this device.');
      }
    };
    reader.onerror = () => say('The selected image could not be read. Try another file.');
    reader.readAsDataURL(file);
  });

  if (clear) clear.addEventListener('click', () => clearPreview());
})();
