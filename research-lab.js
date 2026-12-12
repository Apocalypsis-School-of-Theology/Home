(() => {
  'use strict';
  const input = document.getElementById('passage');
  const output = document.getElementById('analysis-output');
  const status = document.getElementById('analysis-status');
  const analyse = document.getElementById('analyse-text');
  const clear = document.getElementById('clear-text');
  const copy = document.getElementById('copy-analysis');
  const example = document.getElementById('load-example');
  if (!input || !output || !analyse || !status) return;
  const MAX_CHARS = 100000;
  const sample = 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.\n\nThis example is used to demonstrate word frequency and basic text statistics. Computational analysis can organize textual evidence, but it does not establish theological meaning.';
  let latest = '';
  input.setAttribute('maxlength', String(MAX_CHARS));
  const wordsIn = text => text.match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) || [];
  function showRows(rows) {
    output.replaceChildren();
    const table = document.createElement('table');
    const head = document.createElement('thead');
    const headRow = document.createElement('tr');
    ['Measurement', 'Result'].forEach(label => { const th = document.createElement('th'); th.textContent = label; headRow.append(th); });
    head.append(headRow); table.append(head);
    const body = document.createElement('tbody');
    rows.forEach(([label, value]) => { const tr = document.createElement('tr'); const a = document.createElement('th'); a.scope = 'row'; a.textContent = label; const b = document.createElement('td'); b.textContent = String(value); tr.append(a, b); body.append(tr); });
    table.append(body); output.append(table);
  }
  function run() {
    const text = input.value;
    const words = wordsIn(text);
    const frequencies = new Map();
    words.forEach(word => { const key = word.toLocaleLowerCase(); frequencies.set(key, (frequencies.get(key) || 0) + 1); });
    const sentences = text.trim() ? (text.match(/[^.!?]+(?:[.!?]+|$)/g) || []).filter(part => part.trim()).length : 0;
    const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).filter(part => part.trim()).length : 0;
    const common = [...frequencies.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
    const topText = common.map(([word, count]) => `${word} (${count})`);
    const rows = [
      ['Words', words.length],
      ['Characters including spaces', text.length],
      ['Characters excluding whitespace', text.replace(/\s/g, '').length],
      ['Sentences (simple punctuation heuristic)', sentences],
      ['Paragraphs (blank-line separated)', paragraphs],
      ['Unique words (case-insensitive)', frequencies.size],
      ['Most frequent words', topText.join(', ') || '—']
    ];
    latest = rows.map(([label, value]) => `${label}: ${value}`).join('\n');
    showRows(rows);
    status.textContent = 'Analysis completed in this browser. Your text was not sent to a server. Sentence and paragraph counts use the simple rules described above.';
    if (copy) copy.disabled = false;
  }
  analyse.addEventListener('click', () => {
    if (!input.value.trim()) { output.textContent = 'Enter or load text before analysing.'; status.textContent = 'No text to analyse.'; latest = ''; if (copy) copy.disabled = true; return; }
    if (input.value.length > MAX_CHARS) { status.textContent = `Please keep the text below ${MAX_CHARS.toLocaleString()} characters.`; return; }
    run();
  });
  clear?.addEventListener('click', () => { input.value = ''; output.textContent = 'Your results will appear here after analysis.'; status.textContent = 'Text and results cleared.'; latest = ''; if (copy) copy.disabled = true; input.focus(); });
  example?.addEventListener('click', () => { input.value = sample; status.textContent = 'Example text loaded. Select Analyse text to calculate its statistics.'; });
  copy?.addEventListener('click', async () => {
    if (!latest) { status.textContent = 'Analyse a passage before copying results.'; return; }
    try { await navigator.clipboard.writeText(latest); status.textContent = 'Analysis results copied.'; }
    catch (_) { const area = document.createElement('textarea'); area.value = latest; document.body.append(area); area.select(); const ok = document.execCommand('copy'); area.remove(); status.textContent = ok ? 'Analysis results copied.' : 'Clipboard access was blocked by this browser.'; }
  });
  if (copy) copy.disabled = true;
  input.addEventListener('input', () => { if (input.value.length >= MAX_CHARS) status.textContent = `The text limit is ${MAX_CHARS.toLocaleString()} characters.`; });
})();
