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
  // Save each playable game to the signed-in player's local Continue list.
  fetch('https://infinitymetaverse-api.xxmilocatsxx.workers.dev/api/me',{credentials:'include'})
    .then(r=>r.ok?r.json():null).then(data=>{
      const username=String(data?.user?.username||'guest').toLowerCase();
      cards.forEach(card=>{
        const link=card.querySelector('a[href]');
        if(!link)return;
        link.addEventListener('click',()=>{
          const title=card.querySelector('h3')?.textContent?.trim()||'Game';
          const key='imv_recent_games_v1_'+username;
          let list=[];try{list=JSON.parse(localStorage.getItem(key)||'[]');}catch(_){}
          list=list.filter(item=>item.title!==title);
          list.unshift({id:card.dataset.gameId||title.toLowerCase().replace(/[^a-z0-9]+/g,'-'),title,category:card.dataset.category||'Experience',launch_path:link.getAttribute('href'),played_at:Date.now()});
          try{localStorage.setItem(key,JSON.stringify(list.slice(0,30)));}catch(_){}
        });
      });
    }).catch(()=>{});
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