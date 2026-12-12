(() => {
  'use strict';
  const search = document.getElementById('library-search');
  const list = document.getElementById('library-items');
  const status = document.getElementById('library-status');
  const type = document.getElementById('library-type');
  const clear = document.getElementById('library-clear');
  const managed = document.getElementById('managed-doc-links');
  const external = [{"title": "Strong’s Greek Concordance", "description": "Look up Greek lemmas, Strong’s numbers, definitions and related lexical entries.", "url": "https://biblehub.com/strongs.htm", "format": "External website", "source": "Independent provider"}, {"title": "Strong’s Hebrew Concordance", "description": "Look up Hebrew lemmas, Strong’s numbers, definitions and related lexical entries.", "url": "https://biblehub.com/strongs.htm", "format": "External website", "source": "Independent provider"}, {"title": "Matthew Henry’s Complete Commentary", "description": "Consult Matthew Henry’s verse-by-verse devotional and theological commentary.", "url": "https://biblehub.com/commentaries/mhc/", "format": "External website", "source": "Independent provider"}, {"title": "Greek & Hebrew Interlinear Bible", "description": "Compare biblical-language words with transliteration, parsing and English glosses where available.", "url": "https://biblehub.com/interlinear/", "format": "External website", "source": "Independent provider"}, {"title": "Treasury of Scripture Knowledge", "description": "Explore related passages and cross-references for further biblical study.", "url": "https://biblehub.com/treasury/", "format": "External website", "source": "Independent provider"}, {"title": "STEP Bible", "description": "Use additional original-language, morphology and textual study tools.", "url": "https://www.stepbible.org/", "format": "External website", "source": "Independent provider"}, {"title": "Bible Odyssey", "description": "Read accessible introductions to biblical books, people, places and historical context.", "url": "https://www.bibleodyssey.org/", "format": "External website", "source": "Independent provider"}, {"title": "Blue Letter Bible", "description": "Study Scripture with lexicons, concordance tools and reference materials.", "url": "https://www.blueletterbible.org/", "format": "External website", "source": "Independent provider"}, {"title": "Christian Classics Ethereal Library", "description": "Explore historic Christian writings and theological texts.", "url": "https://ccel.org/", "format": "External website", "source": "Independent provider"}, {"title": "Catholic Encyclopedia", "description": "Consult a historical reference work on Christian history and theology.", "url": "https://www.newadvent.org/cathen/", "format": "External website", "source": "Independent provider"}, {"title": "Perseus Digital Library", "description": "Access classical Greek and Latin texts and language resources.", "url": "https://www.perseus.tufts.edu/", "format": "External website", "source": "Independent provider"}, {"title": "SHEBANQ Hebrew Research", "description": "Explore a digital Hebrew Bible research environment.", "url": "https://www.shebanq.ancient-data.org/", "format": "External website", "source": "Independent provider"}, {"title": "NLP in Biblical Studies", "description": "Explore natural-language-processing work related to Biblical Studies.", "url": "https://nlp.commonspaces.eu/en/lp/nlp-in-biblical-studies/", "format": "External website", "source": "Independent provider"}, {"title": "Bible Online Learner", "description": "Open the Bible Online Learner resource already referenced by the school.", "url": "https://learner.bible/", "format": "External website", "source": "Independent provider"}];
  let items = [];

  function renderManaged(docs) {
    if (!managed) return;
    managed.replaceChildren();
    docs.forEach(doc => {
      const link = document.createElement('a');
      link.className = 'resource';
      link.href = doc.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = (doc.title || 'Study document') + ' ↗';
      managed.appendChild(link);
    });
    if (!docs.length) {
      const notice = document.createElement('span');
      notice.className = 'notice';
      notice.textContent = 'No published Google Docs resources are available.';
      managed.appendChild(notice);
    }
  }

  function render() {
    if (!list) return;
    const query = search ? search.value.trim().toLocaleLowerCase() : '';
    const selectedType = type ? type.value : 'all';
    const matches = items.filter(item =>
      (selectedType === 'all' || item.format === selectedType) &&
      (item.title + ' ' + item.description + ' ' + item.format + ' ' + item.source).toLocaleLowerCase().includes(query)
    );
    list.replaceChildren();
    if (!matches.length) {
      const empty = document.createElement('p');
      empty.textContent = 'No matching library item found. Clear the filters or try another search.';
      list.appendChild(empty);
    }
    matches.forEach(item => {
      const row = document.createElement('div');
      row.className = 'doc-row';
      const info = document.createElement('div');
      const title = document.createElement('strong');
      title.textContent = item.title;
      const description = document.createElement('p');
      description.textContent = item.description + ' · ' + item.format + ' · ' + item.source;
      info.append(title, description);
      const link = document.createElement('a');
      link.className = 'btn-link light';
      link.href = item.url;
      link.textContent = 'Open resource ↗';
      if (/^https?:/i.test(item.url)) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      row.append(info, link);
      list.appendChild(row);
    });
    if (status) status.textContent = 'Showing ' + matches.length + ' of ' + items.length + ' library items.';
  }

  if (search) search.addEventListener('input', render);
  if (type) type.addEventListener('change', render);
  if (clear) clear.addEventListener('click', () => {
    if (search) search.value = '';
    if (type) type.value = 'all';
    render();
    search?.focus();
  });

  fetch(new URL('documents.json', document.baseURI), { cache: 'no-store' })
    .then(response => { if (!response.ok) throw new Error('The study-document list could not be loaded.'); return response.json(); })
    .then(data => {
      const docs = Array.isArray(data.documents) ? data.documents : [];
      renderManaged(docs);
      const schoolDocs = docs.map(doc => ({
        title: doc.title || 'Study document',
        description: 'Existing Google Docs study material',
        url: doc.url,
        format: 'Google Docs',
        source: 'School-published document'
      }));
      items = schoolDocs.concat([{
        title: 'Latin Vulgate Bible Reader',
        description: 'Read the Latin Vulgate with the website Bible Reader',
        url: 'bible-reader.html', format: 'Website tool', source: 'Apocalypsis School of Theology'
      }], external);
      render();
    })
    .catch(() => {
      renderManaged([]);
      items = [{
        title: 'Latin Vulgate Bible Reader',
        description: 'Read the Latin Vulgate with the website Bible Reader',
        url: 'bible-reader.html', format: 'Website tool', source: 'Apocalypsis School of Theology'
      }].concat(external);
      render();
      if (status) status.textContent = 'The Google Docs list could not be loaded. Showing available external resources instead.';
    });
})();
