(() => {
  'use strict';
  const search = document.getElementById('gameSearch');
  const cards = [...document.querySelectorAll('#gameCatalog .game-card')];
  const filters = [...document.querySelectorAll('#gameFilters [data-filter]')];
  const empty = document.getElementById('gamesEmpty');
  if (!search || !empty) return;
  let category = 'all';
  function update() {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach(card => {
      const categoryMatch = category === 'all' || card.dataset.category === category;
      const text = (card.dataset.search || card.textContent).toLowerCase();
      const searchMatch = text.includes(query);
      card.hidden = !(categoryMatch && searchMatch);
      if (!card.hidden) shown++;
    });
    empty.hidden = shown !== 0;
  }
  search.addEventListener('input', update);
  filters.forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    filters.forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    update();
  }));
})();