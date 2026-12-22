(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const badge = (kind) => kind === 'verified' ? "<span class=\"account-badge verified-badge\" title=\"Verified\" aria-label=\"Verified account\"><img src=\"/assets/verified-badge.png?v=20261222-check\" alt=\"Verified\" /></span>" : "<span class=\"account-badge admin-label\" title=\"Administrator\" aria-label=\"Administrator\"><svg viewBox=\"0 0 64 64\" role=\"img\" aria-hidden=\"true\"><defs><filter id=\"bhGlow\"><feGaussianBlur stdDeviation=\"2.2\" result=\"blur\"/><feMerge><feMergeNode in=\"blur\"/><feMergeNode in=\"SourceGraphic\"/></feMerge></filter></defs><circle cx=\"32\" cy=\"32\" r=\"21\" fill=\"#050505\" stroke=\"#fff\" stroke-width=\"3.2\" filter=\"url(#bhGlow)\"/><ellipse cx=\"32\" cy=\"32\" rx=\"31\" ry=\"10.5\" transform=\"rotate(-24 32 32)\" fill=\"none\" stroke=\"#fff\" stroke-width=\"5.2\" filter=\"url(#bhGlow)\"/><ellipse cx=\"32\" cy=\"32\" rx=\"31\" ry=\"10.5\" transform=\"rotate(-24 32 32)\" fill=\"none\" stroke=\"#aaa\" stroke-width=\"1.2\"/></svg></span>";
  const badges = player => (Number(player?.is_verified) === 1 ? badge('verified') : '') + (Number(player?.is_admin) === 1 ? badge('admin') : '');
  const initial = name => esc((String(name || '?').trim()[0] || '?').toUpperCase());
  const statusClass = player => Number(player?.is_online) === 1 || player?.is_online === true ? 'online' : 'offline';
  const dot = player => '<span class="presence-dot ' + statusClass(player) + '" title="' + (statusClass(player) === 'online' ? 'Online' : 'Offline') + '" aria-label="' + (statusClass(player) === 'online' ? 'Online' : 'Offline') + '"></span>';
  const headshot = (player, cls='') => '<div class="headshot-wrap ' + cls + '"><span class="headshot">' + initial(player?.display_name || player?.username) + '</span>' + dot(player) + '</div>';
  async function get(path) { const response = await fetch(API + path, {credentials:'include'}); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error || 'Could not load data.'); return data; }
  async function playerByName(username) { try { const data = await get('/api/players?q=' + encodeURIComponent(username) + '&limit=50'); const list = data.players || data.results || []; return list.find(p => String(p.username).toLowerCase() === String(username).toLowerCase()) || {username}; } catch { return {username}; } }
  async function load() {
    try {
      const me = await get('/api/me'); const user = me.user || {};
      const display = user.display_name || user.username || 'Player';
      $('ownDisplayname').textContent = display; $('ownUsername').textContent = '@' + (user.username || '');
      $('ownHeadshot').textContent = initial(display);
      $('ownNameBadges').innerHTML = badges(user);
      const presence = $('ownPresence'); const isOnline = Number(user.is_online) === 1 || user.is_online === true; presence.className = 'presence-dot ' + (isOnline ? 'online' : 'offline');
      presence.title = isOnline ? 'Online' : 'Offline'; presence.setAttribute('aria-label', presence.title);
    } catch (error) { $('ownDisplayname').textContent = 'Profile unavailable'; console.error(error); }
    try {
      const data = await get('/api/friends');
      const accepted = (data.friends || []).filter(f => f.status === 'accepted');
      if (!accepted.length) { $('friendList').innerHTML = '<p class="home-empty">Your friends will appear here.</p>'; }
      else {
        const players = await Promise.all(accepted.slice(0,24).map(f => playerByName(f.other_username)));
        $('friendList').innerHTML = players.map(p => '<a class="friend-card" href="players.html' + (p.public_id ? '?public_id=' + encodeURIComponent(p.public_id) : '?username=' + encodeURIComponent(p.username || '')) + '">' + headshot(p) + '<span class="friend-name">' + esc(p.display_name || p.username || 'Player') + '<span class="name-badges">' + badges(p) + '</span></span></a>').join('');
      }
    } catch { $('friendList').innerHTML = '<p class="home-empty">Friends could not be loaded.</p>'; }
    try {
      const data = await get('/api/games'); const games = data.games || [];
      $('gameGrid').innerHTML = games.length ? games.slice(0,12).map(g => '<a class="home-game-card" href="' + esc(g.launch_path || 'play.html') + '"><div class="home-game-art">' + (g.thumbnail_url ? '<img src="' + esc(g.thumbnail_url) + '" alt="">' : '✦') + '</div><div class="home-game-info"><strong>' + esc(g.title || 'Untitled game') + '</strong><span>' + esc(g.category || 'Experience') + '</span></div></a>').join('') : '<p class="home-empty">No public games yet. New experiences will appear here.</p>';
    } catch { $('gameGrid').innerHTML = '<p class="home-empty">Games could not be loaded.</p>'; }
  }
  const settingsButton = $('settingsButton'), settingsMenu = $('settingsMenu');
  settingsButton?.addEventListener('click', () => { const open = settingsMenu.hidden; settingsMenu.hidden = !open; settingsButton.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('click', event => { if (settingsMenu && !event.target.closest('.settings-wrap')) { settingsMenu.hidden = true; settingsButton?.setAttribute('aria-expanded','false'); } });
  $('settingsLogout')?.addEventListener('click', async () => { try { const r = await fetch(API + '/api/logout', {method:'POST',credentials:'include'}); if (!r.ok) throw new Error(); location.href = 'login.html'; } catch { alert('Could not log out. Please try again.'); } });
  const search = $('search'); search?.addEventListener('input', () => { const q = search.value.trim().toLowerCase(); document.querySelectorAll('.home-game-card').forEach(card => card.hidden = !card.textContent.toLowerCase().includes(q)); });
  load();
})();