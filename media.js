(() => {
  'use strict';
  const topic = document.getElementById('study-video-topic');
  const input = document.getElementById('study-video-url');
  const play = document.getElementById('study-video-play');
  const clear = document.getElementById('study-video-clear');
  const status = document.getElementById('study-video-status');
  const wrap = document.getElementById('study-video-frame-wrap');
  const frame = document.getElementById('study-video-frame');
  if (!topic || !input || !play || !clear || !status || !wrap || !frame) return;
  const statusText = message => { status.textContent = message; };
  let videoLoadTimer = null;
  let videoLoadFinish = null;
  function videoId(raw) {
    let url; try { url = new URL(raw.trim()); } catch (_) { return ''; }
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    let id = '';
    if (host === 'youtu.be') id = url.pathname.split('/').filter(Boolean)[0] || '';
    else if (['youtube.com', 'm.youtube.com', 'youtube-nocookie.com'].includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
      else { const parts = url.pathname.split('/').filter(Boolean); if (['embed', 'shorts', 'live', 'v'].includes(parts[0])) id = parts[1] || ''; }
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : '';
  }
  play.addEventListener('click', () => {
    if (!topic.value) { statusText('Choose a video topic first.'); topic.focus(); return; }
    const id = videoId(input.value);
    if (!id) { statusText('Enter a valid YouTube link. Supported formats include youtube.com/watch and youtu.be links.'); input.focus(); return; }
    const watchUrl = `https://www.youtube.com/watch?v=${id}`;
    play.disabled = true;
    let settled = false;
    const finishLoad = message => { if (settled) return; settled = true; window.clearTimeout(loadTimeout); videoLoadTimer = null; videoLoadFinish = null; play.disabled = false; statusText(message); if (window.APOCUI) window.APOCUI.finishButton(play); };
    videoLoadFinish = finishLoad;
    frame.onload = () => finishLoad('YouTube player loaded. Press Play in the player to start.');
    frame.onerror = () => finishLoad('The video could not be embedded. Use the Open on YouTube link below.');
    const loadTimeout = window.setTimeout(() => finishLoad('The YouTube player is taking too long to load. Use the Open on YouTube link below.'), 15000);
    videoLoadTimer = loadTimeout;
    frame.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    frame.title = `YouTube video — ${topic.value}`;
    wrap.classList.add('visible');
    statusText('Loading video player…');
    let fallback = document.getElementById('study-video-fallback');
    if (!fallback) { fallback = document.createElement('a'); fallback.id = 'study-video-fallback'; fallback.className = 'inline-link'; fallback.target = '_blank'; fallback.rel = 'noopener noreferrer'; fallback.textContent = 'Open on YouTube ↗'; wrap.insertAdjacentElement('afterend', fallback); }
    fallback.href = watchUrl;
  });
  clear.addEventListener('click', () => {
    if (videoLoadTimer) window.clearTimeout(videoLoadTimer);
    videoLoadTimer = null; videoLoadFinish = null;
    frame.onload = null; frame.onerror = null; frame.src = 'about:blank'; wrap.classList.remove('visible'); input.value = ''; topic.value = ''; play.disabled = false;
    const fallback = document.getElementById('study-video-fallback'); fallback?.remove();
    if (window.APOCUI) { window.APOCUI.finishButton(play); window.APOCUI.finishButton(clear); }
    statusText('Player cleared. Choose a topic and paste another YouTube link.');
  });
  input.addEventListener('keydown', event => { if (event.key === 'Enter') play.click(); });
})();
