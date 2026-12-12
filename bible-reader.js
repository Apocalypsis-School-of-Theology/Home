(() => {
  'use strict';
  const BSS_API = 'https://api.biblesupersearch.com/api';
  const GETBIBLE_QUERY = 'https://query.getbible.net/v3';
  const editions = {
    'hebrew-en': { module: 'asv', label: 'American Standard Version — Old Testament', testament: 'old' },
    'greek-en': { module: 'asv', label: 'American Standard Version — New Testament', testament: 'new' },
    kjv: { module: 'kjv', label: 'King James Version', testament: 'all' },
    vulgate: { module: 'vulgate', label: 'Latin Vulgate', testament: 'all' }
  };
  const oldBooks = new Set('genesis|exodus|leviticus|numbers|deuteronomy|joshua|judges|ruth|1 samuel|2 samuel|1 kings|2 kings|1 chronicles|2 chronicles|ezra|nehemiah|esther|job|psalms|psalm|proverbs|ecclesiastes|song of solomon|song of songs|isaiah|jeremiah|lamentations|ezekiel|daniel|hosea|joel|amos|obadiah|jonah|micah|nahum|habakkuk|zephaniah|haggai|zechariah|malachi'.split('|'));
  const newBooks = new Set('matthew|mark|luke|john|acts|romans|1 corinthians|2 corinthians|galatians|ephesians|philippians|colossians|1 thessalonians|2 thessalonians|1 timothy|2 timothy|titus|philemon|hebrews|james|1 peter|2 peter|1 john|2 john|3 john|jude|revelation'.split('|'));
  const aliases = {
    gen:'genesis', ge:'genesis', ex:'exodus', exod:'exodus', lev:'leviticus', num:'numbers', deut:'deuteronomy',
    josh:'joshua', judg:'judges', ps:'psalms', psa:'psalms', prov:'proverbs', eccl:'ecclesiastes', song:'song of solomon',
    isa:'isaiah', jer:'jeremiah', ezek:'ezekiel', dan:'daniel', hos:'hosea', obad:'obadiah', zech:'zechariah', mal:'malachi',
    matt:'matthew', mt:'matthew', mk:'mark', lk:'luke', jn:'john', acts:'acts', rom:'romans', '1cor':'1 corinthians',
    '2cor':'2 corinthians', gal:'galatians', eph:'ephesians', phil:'philippians', col:'colossians', heb:'hebrews', rev:'revelation'
  };
  const $ = id => document.getElementById(id);
  const editionSelect = $('bible-edition');
  const reference = $('bible-reference');
  const readButton = $('bible-read-button');
  const copyButton = $('bible-copy-button');
  const previousButton = $('bible-prev-chapter');
  const nextButton = $('bible-next-chapter');
  const results = $('bible-passage-results');
  const status = $('bible-read-status');
  const attribution = $('bible-attribution');
  if (!readButton || !results || !reference || !editionSelect) return;

  let lastText = '';
  let lastReference = '';
  let lastNavigation = null;
  let activeController = null;

  function say(message) { if (status) status.textContent = message; }
  function showMessage(message) {
    results.replaceChildren();
    const p = document.createElement('p');
    p.textContent = message;
    results.appendChild(p);
  }
  function setBusy(busy) {
    readButton.disabled = busy;
    readButton.textContent = busy ? 'Loading passage…' : 'Read passage';
    if (copyButton) copyButton.disabled = busy || !lastText;
    if (previousButton) previousButton.disabled = busy || !lastNavigation?.prev_chapter;
    if (nextButton) nextButton.disabled = busy || !lastNavigation?.next_chapter;
  }
  async function fetchJson(url, signal) {
    const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
    let data;
    try { data = await response.json(); }
    catch (_) { throw new Error('The Bible provider returned an unreadable response.'); }
    if (!response.ok) throw new Error(data.detail || data.message || data.title || 'The Bible text provider could not complete the request.');
    return data;
  }
  function bookOf(ref) {
    const match = ref.trim().match(/^(.+?)\s+\d+/);
    if (!match) return '';
    const raw = match[1].toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
    return aliases[raw] || raw;
  }
  function testamentMismatch(ref, testament) {
    if (testament === 'all') return false;
    const book = bookOf(ref);
    if (oldBooks.has(book)) return testament === 'new';
    if (newBooks.has(book)) return testament === 'old';
    return false;
  }
  function verseNode(referenceLabel, text, target) {
    const article = document.createElement('article');
    article.className = 'bible-verse result-item';
    const heading = document.createElement('strong');
    heading.className = 'bible-ref';
    heading.textContent = referenceLabel;
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    article.append(heading, paragraph);
    target.appendChild(article);
    return referenceLabel + ' ' + text;
  }
  function renderBss(data, module) {
    const nodes = [];
    let navigation = null;
    const groups = Array.isArray(data.results) ? data.results : [];
    groups.forEach(group => {
      const chapters = group.verses && group.verses[module];
      if (!chapters) return;
      Object.entries(chapters).forEach(([chapter, verses]) => {
        Object.entries(verses || {}).forEach(([verseNumber, item]) => {
          if (item && item.text) nodes.push({ ref: (group.book_name || 'Bible') + ' ' + chapter + ':' + verseNumber, text: item.text });
        });
      });
      if (group.nav) navigation = group.nav;
    });
    return { nodes, navigation };
  }
  function renderGetBible(data) {
    const nodes = [];
    const chapters = Object.values(data && typeof data === 'object' ? data : {});
    chapters.forEach(chapter => {
      if (!chapter || !Array.isArray(chapter.verses)) return;
      const book = chapter.book_name || chapter.name || 'Bible';
      chapter.verses.forEach(verse => {
        if (verse && verse.text) nodes.push({ ref: book + ' ' + chapter.chapter + ':' + verse.verse, text: verse.text });
      });
    });
    return nodes;
  }

  async function loadPassage() {
    const ref = reference.value.trim();
    if (!ref) { say('Enter a Bible reference first.'); reference.focus(); return; }
    const editionKey = editionSelect.value;
    const edition = editions[editionKey];
    if (!edition) { say('Choose an available Bible text.'); return; }
    if (testamentMismatch(ref, edition.testament)) {
      say(edition.testament === 'old' ? 'That is a New Testament book. Choose the Greek New Testament option or King James Version.' : 'That is an Old Testament book. Choose the Hebrew Bible option or King James Version.');
      reference.focus();
      return;
    }

    if (activeController) activeController.abort();
    const controller = new AbortController();
    activeController = controller;
    const timeout = window.setTimeout(() => controller.abort(), 18000);
    setBusy(true);
    if (window.APOCUI) window.APOCUI.start('Loading Bible passage…');
    say('Retrieving ' + edition.label + '…');
    if (!lastText) showMessage('Loading passage…');

    try {
      let parsed;
      if (editionKey === 'vulgate') {
        const url = GETBIBLE_QUERY + '/vulgate/' + encodeURIComponent(ref);
        const payload = await fetchJson(url, controller.signal);
        parsed = { nodes: renderGetBible(payload), navigation: null };
        if (attribution) attribution.textContent = 'Latin Vulgate · getBible Query v3. Check important quotations against a scholarly edition.';
      } else {
        const url = new URL(BSS_API);
        url.searchParams.set('reference', ref);
        url.searchParams.set('bible', edition.module);
        url.searchParams.set('data_format', 'passage');
        url.searchParams.set('markup', 'none');
        const data = await fetchJson(url.toString(), controller.signal);
        if (Number(data.error_level) >= 4 || (Array.isArray(data.errors) && data.errors.length)) {
          throw new Error(Array.isArray(data.errors) ? data.errors.join(' ') : 'The Bible provider reported an error.');
        }
        parsed = renderBss(data, edition.module);
        if (attribution) attribution.textContent = 'English text: ' + edition.label + ' · Bible SuperSearch API. The ASV module is used for the Old Testament and New Testament English study selections.';
      }
      if (activeController !== controller) return;
      results.replaceChildren();
      const assembled = [];
      parsed.nodes.forEach(item => assembled.push(verseNode(item.ref, item.text, results)));
      lastText = assembled.join('\n');
      lastReference = ref;
      lastNavigation = parsed.navigation;
      if (!lastText) showMessage('No passage text was returned. Check the reference and try again.');
      say(lastText ? 'Passage loaded: ' + ref + '.' : 'No text was returned for ' + ref + '.');
    } catch (error) {
      if (activeController !== controller) return;
      const message = error.name === 'AbortError' ? 'The request timed out. Please try again.' : (error.message || 'The passage could not be loaded.');
      if (!lastText) showMessage('The passage could not be loaded. Check your connection and try again.');
      say(lastText && lastReference ? 'Could not load ' + ref + '. The previous successful passage (' + lastReference + ') remains displayed. ' + message : message);
    } finally {
      window.clearTimeout(timeout);
      if (activeController === controller) {
        activeController = null;
        setBusy(false);
        if (window.APOCUI) { window.APOCUI.finish(); window.APOCUI.finishButton(readButton); }
      }
    }
  }

  readButton.addEventListener('click', loadPassage);
  reference.addEventListener('keydown', event => { if (event.key === 'Enter') loadPassage(); });
  if (copyButton) copyButton.addEventListener('click', async () => {
    if (!lastText) return;
    try {
      await navigator.clipboard.writeText(lastText);
      say('Passage copied to clipboard.');
    } catch (_) {
      const area = document.createElement('textarea');
      area.value = lastText;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      area.remove();
      say(copied ? 'Passage copied to clipboard.' : 'Clipboard access was blocked. Select the displayed passage and copy it manually.');
    }
  });
  function navigateChapter(direction) {
    const target = direction < 0 ? lastNavigation?.prev_chapter : lastNavigation?.next_chapter;
    if (!target) return;
    reference.value = target;
    loadPassage();
  }
  if (previousButton) previousButton.addEventListener('click', () => navigateChapter(-1));
  if (nextButton) nextButton.addEventListener('click', () => navigateChapter(1));
  const clearButton = $('bible-clear-button');
  if (clearButton) clearButton.addEventListener('click', () => {
    if (activeController) activeController.abort();
    activeController = null;
    lastText = '';
    lastReference = '';
    lastNavigation = null;
    reference.value = '';
    results.replaceChildren();
    showMessage('Your selected passage will appear here after you enter a reference.');
    if (attribution) attribution.textContent = 'Attribution will be displayed after a successful retrieval.';
    setBusy(false);
    say('Selection cleared. Enter a Bible reference to begin.');
    if (window.APOCUI) { window.APOCUI.finish(); window.APOCUI.finishButton(clearButton); }
    reference.focus();
  });
  setBusy(false);
})();
