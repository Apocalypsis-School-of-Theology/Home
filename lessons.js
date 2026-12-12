(() => {
  'use strict';
  const input = document.getElementById('lesson-filter');
  const grid = document.getElementById('lesson-catalogue');
  const status = document.getElementById('lesson-filter-status');
  if (!input || !grid) return;
  const cards = Array.from(grid.children);
  const empty = document.getElementById('lesson-empty');
  const clear = document.getElementById('lesson-filter-clear');
  function filter() {
    const q = input.value.trim().toLocaleLowerCase();
    let count = 0;
    cards.forEach(card => { const match = card.textContent.toLocaleLowerCase().includes(q); card.hidden = !match; if (match) count++; });
    if (status) status.textContent = `Showing ${count} of ${cards.length} lessons.`;
    if (empty) empty.hidden = count !== 0;
  }
  input.addEventListener('input', filter);
  clear?.addEventListener('click', () => { input.value = ''; filter(); input.focus(); });
  input.addEventListener('keydown', event => { if (event.key === 'Escape') { input.value = ''; filter(); } });
  filter();
})();
