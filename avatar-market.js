(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  function formatInfBux(value) {
  let n;
  try { n = BigInt(String(value ?? '0')); } catch { return '0'; }
  if (n < 0n) return '0';
  if (n >= 10n ** 24n) {
    const digits = n.toString();
    const fraction = digits.slice(1, 3).replace(/0+$/, '');
    return digits[0] + (fraction ? '.' + fraction : '') + 'e' + (digits.length - 1);
  }
  const units = [
    [10n ** 3n, 'k'], [10n ** 6n, 'm'], [10n ** 9n, 'b'],
    [10n ** 12n, 't'], [10n ** 15n, 'qa'], [10n ** 18n, 'qi'],
    [10n ** 21n, 'sx']
  ];
  for (let i = units.length - 1; i >= 0; i--) {
    let [size, suffix] = units[i];
    if (n < size) continue;
    let precision = n / size >= 100n ? 0 : n / size >= 10n ? 1 : 2;
    let factor = 10n ** BigInt(precision);
    let rounded = (n * factor + size / 2n) / size;
    if (rounded >= 1000n * factor && i < units.length - 1) {
      [size, suffix] = units[i + 1];
      precision = n / size >= 100n ? 0 : n / size >= 10n ? 1 : 2;
      factor = 10n ** BigInt(precision);
      rounded = (n * factor + size / 2n) / size;
    }
    const whole = rounded / factor;
    const fraction = (rounded % factor).toString().padStart(precision, '0').replace(/0+$/, '');
    return whole.toString() + (fraction ? '.' + fraction : '') + suffix;
  }
  return n.toLocaleString('en-US');
}
  const tabs = [...document.querySelectorAll('[data-avatar-page]')];
  const customize = document.getElementById('customizePage');
  const marketplace = document.getElementById('marketplacePage');
  const grid = document.getElementById('avatarMarketGrid');
  const status = document.getElementById('avatarMarketStatus');
  const balance = document.getElementById('avatarMarketBalance');
  const pageLabel = document.getElementById('avatarMarketPageLabel');
  const prev = document.getElementById('avatarMarketPrev');
  const next = document.getElementById('avatarMarketNext');
  const icons = { hat: '🧢', hair: '💇', clothing: '👕', accessory: '🎒' };
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let items = [], category = 'all', page = 1, balanceValue = null;
  const pageSize = 12;

  function showPage(name) {
    const showMarket = name === 'marketplace';
    customize.hidden = showMarket;
    marketplace.hidden = !showMarket;
    tabs.forEach(tab => {
      const active = tab.dataset.avatarPage === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-current', active ? 'page' : 'false');
    });
    if (showMarket) loadMarket();
    else document.getElementById('avatarTop')?.scrollIntoView({behavior:'smooth',block:'start'});
  }
  tabs.forEach(tab => tab.addEventListener('click', () => showPage(tab.dataset.avatarPage)));

  async function loadBalance() {
    try {
      const response = await fetch(API + '/api/wallet', {credentials:'include'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Sign in to view your balance.');
      balanceValue = String(data.balance || '0');
      balance.textContent = 'InfBux: ' + formatInfBux(balanceValue);
    } catch (error) {
      balance.textContent = error.message;
    }
  }
  function filteredItems() {
    return items.filter(item => category === 'all' || item.item_type === category);
  }
  function render() {
    const visible = filteredItems();
    const pages = Math.max(1, Math.ceil(visible.length / pageSize));
    page = Math.min(page, pages);
    const shown = visible.slice((page - 1) * pageSize, page * pageSize);
    status.textContent = visible.length ? visible.length + ' item' + (visible.length === 1 ? '' : 's') : 'No items in this category yet.';
    grid.innerHTML = shown.map(item => {
      const price = Number(item.price || 0);
      return '<article class="avatar-market-item"><div class="avatar-market-art" aria-hidden="true">' + (icons[item.item_type] || '✦') + '</div><h3>' + escapeHTML(item.name) + '</h3><p>' + escapeHTML(item.item_type || 'Avatar item') + '</p><div class="avatar-market-price">' + formatInfBux(price) + ' InfBux</div><button class="button" type="button" data-market-buy="' + escapeHTML(item.id) + '">Buy</button></article>';
    }).join('');
    pageLabel.textContent = 'Page ' + page + ' of ' + pages;
    prev.disabled = page <= 1;
    next.disabled = page >= pages;
  }
  async function loadMarket() {
    if (marketplace.dataset.loaded === 'yes') return;
    status.textContent = 'Loading marketplace items…';
    await loadBalance();
    try {
      const response = await fetch(API + '/api/catalog', {credentials:'include'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load marketplace items.');
      items = Array.isArray(data.items) ? data.items : [];
      marketplace.dataset.loaded = 'yes';
      render();
    } catch (error) {
      status.textContent = error.message;
    }
  }
  document.getElementById('avatarMarketFilters').addEventListener('click', event => {
    const button = event.target.closest('button[data-kind]');
    if (!button) return;
    category = button.dataset.kind;
    page = 1;
    document.querySelectorAll('#avatarMarketFilters button').forEach(item => item.classList.toggle('active', item === button));
    render();
  });
  prev.addEventListener('click', () => { if (page > 1) { page--; render(); } });
  next.addEventListener('click', () => { page++; render(); });
  grid.addEventListener('click', async event => {
    const button = event.target.closest('[data-market-buy]');
    if (!button) return;
    const item = items.find(entry => String(entry.id) === button.dataset.marketBuy);
    if (!item) return;
    if (!confirm('Buy ' + item.name + ' for ' + formatInfBux(item.price || 0) + ' InfBux?')) return;
    button.disabled = true;
    button.textContent = 'Buying…';
    try {
      const response = await fetch(API + '/api/catalog/purchase', {
        method:'POST', credentials:'include',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({item_id:item.id})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Purchase failed.');
      if (data.balance !== undefined && data.balance !== null) {
        balanceValue = String(data.balance);
        balance.textContent = 'InfBux: ' + formatInfBux(balanceValue);
      } else await loadBalance();
      button.textContent = 'Owned';
      status.textContent = 'Purchased ' + (data.item || item.name) + '.';
    } catch (error) {
      button.disabled = false;
      button.textContent = 'Buy';
      status.textContent = error.message;
    }
  });
  document.getElementById('avatarMarketTop').addEventListener('click', () => {
    document.getElementById('avatarTop')?.scrollIntoView({behavior:'smooth',block:'start'});
  });
  showPage('marketplace');
})();