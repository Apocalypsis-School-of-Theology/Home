(() => {
  'use strict';
  const BSS_API = 'https://api.biblesupersearch.com/api';
  const GETBIBLE_SEARCH = 'https://search.getbible.net/v3';
  const editions = {
    'hebrew-en': { module: 'asv', label: 'Hebrew Bible — English (ASV)', testament: 'old' },
    'greek-en': { module: 'asv', label: 'Greek New Testament — English (ASV)', testament: 'new' },
    kjv: { module: 'kjv', label: 'King James Version', testament: 'all' },
    vulgate: { module: 'vulgate', label: 'Latin Vulgate', testament: 'all' }
  };
  const $ = id => document.getElementById(id);
  const query = $('concordance-query'), edition = $('concordance-edition');
  const whole = $('concordance-whole-word'), phrase = $('concordance-phrase');
  const search = $('concordance-search-button'), clear = $('concordance-clear-button');
  const more = $('concordance-more-button'), status = $('concordance-status'), results = $('concordance-results');
  if (!search || !results || !query || !edition || !more || !clear) return;
  const bookNames = ['Genesis','Exodus','Leviticus','Numbers','Deuteronomy','Joshua','Judges','Ruth','1 Samuel','2 Samuel','1 Kings','2 Kings','1 Chronicles','2 Chronicles','Ezra','Nehemiah','Esther','Job','Psalms','Proverbs','Ecclesiastes','Song of Solomon','Isaiah','Jeremiah','Lamentations','Ezekiel','Daniel','Hosea','Joel','Amos','Obadiah','Jonah','Micah','Nahum','Habakkuk','Zephaniah','Haggai','Zechariah','Malachi','Matthew','Mark','Luke','John','Acts','Romans','1 Corinthians','2 Corinthians','Galatians','Ephesians','Philippians','Colossians','1 Thessalonians','2 Thessalonians','1 Timothy','2 Timothy','Titus','Philemon','Hebrews','James','1 Peter','2 Peter','1 John','2 John','3 John','Jude','Revelation'];
  let page = 1, totalPages = 1, activeController = null, lastTerm = '';

  function say(message) { if (status) status.textContent = message; }
  function show(message) {
    results.replaceChildren();
    const p = document.createElement('p');
    p.textContent = message;
    results.appendChild(p);
  }
  function add(ref, text) {
    const item = document.createElement('article');
    item.className = 'result-item';
    const strong = document.createElement('strong');
    strong.textContent = ref;
    const p = document.createElement('p');
    p.textContent = text;
    item.append(strong, p);
    results.appendChild(item);
  }
  async function fetchJson(url, signal) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
    let data;
    try { data = await response.json(); } catch (_) { throw new Error('The concordance provider returned an unreadable response.'); }
    if (!response.ok) throw new Error(data.detail || data.message || data.title || 'The concordance provider could not complete the request.');
    return data;
  }
  function setBusy(busy, button, label) {
    search.disabled = busy;
    search.textContent = busy ? label || 'Searching…' : 'Search concordance';
    // Keep Clear enabled while searching so visitors can cancel a slow request.
    clear.disabled = false;
    more.disabled = busy || page >= totalPages;
  }
  function renderBssVerses(data, module, testament) {
    const rawResults = data && data.results;
    const raw = Array.isArray(rawResults) ? rawResults : (rawResults && rawResults[module]);
    const verseItems = [];
    if (Array.isArray(raw)) {
      raw.forEach(item => {
        if (!item || typeof item !== 'object') return;
        // Tolerate passage-style grouping if a provider or proxy returns it.
        const grouped = item.verses && item.verses[module];
        if (grouped && typeof grouped === 'object') {
          Object.entries(grouped).forEach(([chapter, verses]) => {
            Object.entries(verses || {}).forEach(([verse, detail]) => {
              if (detail && detail.text) verseItems.push({
                book: detail.book || item.book_id || item.book,
                book_name: item.book_name,
                chapter: detail.chapter || chapter,
                verse: detail.verse || verse,
                text: detail.text
              });
            });
          });
        } else if (item.text) {
          verseItems.push(item);
        }
      });
    }
    return verseItems.filter(v => {
      const book = Number(v.book || v.book_id);
      if (!book || testament === 'all') return true;
      return testament === 'old' ? book <= 39 : book >= 40;
    }).map(v => ({
      ref: (v.book_name || bookNames[Number(v.book || v.book_id) - 1] || 'Bible') + ' ' + v.chapter + ':' + v.verse,
      text: v.text || ''
    }));
  }
  function renderGetBible(data) {
    const textByKey = new Map();
    Object.values(data.results || {}).forEach(chapter => {
      (chapter.verses || []).forEach(verse => {
        textByKey.set([chapter.book_nr, chapter.chapter, verse.verse].join(':'), verse.text || '');
      });
    });
    return (data.matches || []).map(match => ({
      ref: match.reference,
      text: textByKey.get([match.book_nr, match.chapter, match.verse].join(':')) || ''
    }));
  }
  async function run(append, triggerButton = search) {
    const term = query.value.trim();
    if (!term) { say('Enter a word or phrase to search.'); query.focus(); return; }
    const selected = editions[edition.value];
    if (!selected) { say('Choose an available Bible text.'); return; }
    if (term.length > 300) { say('Keep the search to 300 characters or fewer.'); return; }

    if (activeController) activeController.abort();
    const controller = new AbortController();
    activeController = controller;
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    if (!append) { page = 1; totalPages = 1; lastTerm = term; show('Searching the selected Bible…'); }
    setBusy(true, append ? 'more' : 'search', append ? 'Loading more…' : 'Searching…');
    say(append ? 'Loading more concordance results…' : 'Searching the selected Bible…');
    if (window.APOCUI) window.APOCUI.start(append ? 'Loading more concordance results…' : 'Searching concordance…');

    try {
      let found = [], hasMore = false, total = null;
      if (selected.module === 'vulgate') {
        const url = new URL(GETBIBLE_SEARCH + '/vulgate/' + encodeURIComponent(term));
        url.searchParams.set('words', phrase.checked ? 'phrase' : 'all');
        url.searchParams.set('match', whole.checked ? 'whole_word' : 'substring');
        url.searchParams.set('limit', '30');
        url.searchParams.set('offset', String((page - 1) * 30));
        const data = await fetchJson(url.toString(), controller.signal);
        found = renderGetBible(data);
        total = typeof data.query?.total === 'number' ? data.query.total : null;
        hasMore = Boolean(data.query?.has_more);
      } else {
        const url = new URL(BSS_API);
        url.searchParams.set('search', term);
        url.searchParams.set('bible', selected.module);
        url.searchParams.set('data_format', 'minimal');
        url.searchParams.set('page', String(page));
        url.searchParams.set('page_limit', '30');
        url.searchParams.set('whole_words', whole.checked ? 'true' : 'false');
        url.searchParams.set('search_type', phrase.checked ? 'phrase' : 'or');
        url.searchParams.set('markup', 'none');
        const data = await fetchJson(url.toString(), controller.signal);
        if (Number(data.error_level) >= 4 || (Array.isArray(data.errors) && data.errors.length)) {
          throw new Error(Array.isArray(data.errors) ? data.errors.join(' ') : 'The concordance provider reported an error.');
        }
        found = renderBssVerses(data, selected.module, selected.testament);
        const paging = data.paging || {};
        totalPages = Number(paging.last_page) || 1;
        total = Number.isFinite(Number(paging.total)) ? Number(paging.total) : null;
        hasMore = page < totalPages;
      }
      if (activeController !== controller) return;
      if (!append) results.replaceChildren();
      found.forEach(item => add(item.ref, item.text));
      if (!results.children.length) show('No matching verses were returned. Try another spelling or search mode.');
      if (selected.module === 'vulgate') totalPages = hasMore ? page + 1 : page;
      else more.disabled = !hasMore;
      more.hidden = !hasMore;
      say('Search complete. ' + (total !== null ? total.toLocaleString() + ' matching verse(s).' : found.length + ' result(s) returned.') + ' Source: ' + selected.label + '.');
    } catch (error) {
      if (activeController !== controller) return;
      const message = error.name === 'AbortError' ? 'The search timed out. Please try again.' : (error.message || 'The search could not be completed.');
      if (!append) show('The concordance provider may be unavailable. Your search is still here; please retry.');
      else { const note = document.createElement('p'); note.textContent = 'Additional results could not be loaded. Please retry.'; results.appendChild(note); }
      say(message);
      if (append) page = Math.max(1, page - 1);
    } finally {
      window.clearTimeout(timeout);
      if (activeController === controller) {
        activeController = null;
        search.disabled = false;
        search.textContent = 'Search concordance';
        clear.disabled = false;
        more.disabled = page >= totalPages;
        if (window.APOCUI) { window.APOCUI.finish(); window.APOCUI.finishButton(triggerButton); }
      }
    }
  }
  search.addEventListener('click', () => run(false, search));
  more.addEventListener('click', () => { if (!more.disabled) { page += 1; run(true, more); } });
  query.addEventListener('keydown', event => { if (event.key === 'Enter') run(false); });
  whole.addEventListener('change', () => { if (whole.checked) phrase.checked = false; });
  phrase.addEventListener('change', () => { if (phrase.checked) whole.checked = false; });
  clear.addEventListener('click', () => {
    if (activeController) { activeController.abort(); activeController = null; }
    query.value = '';
    whole.checked = false;
    phrase.checked = false;
    page = 1; totalPages = 1; lastTerm = '';
    results.replaceChildren();
    show('Search results will appear here.');
    search.disabled = false; search.textContent = 'Search concordance';
    clear.disabled = false;
    more.disabled = true; more.hidden = true;
    say('Search cleared.');
    if (window.APOCUI) { window.APOCUI.finish(); window.APOCUI.finishButton(search); window.APOCUI.finishButton(more); window.APOCUI.finishButton(clear); }
    query.focus();
  });
  more.disabled = true;
  more.hidden = true;
})();
