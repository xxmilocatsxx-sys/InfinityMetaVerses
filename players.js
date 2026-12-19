(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const grid = document.getElementById('playersGrid');
  const status = document.getElementById('playersStatus');
  const form = document.getElementById('playerSearch');
  const queryInput = document.getElementById('playerQuery');
  const directory = document.getElementById('directoryView');
  const profileView = document.getElementById('profileView');

  async function api(path) {
    const response = await fetch(API + path, { credentials: 'include' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Could not load players (HTTP ' + response.status + ').');
    return data;
  }

  function safeColor(value) {
    return /^#[0-9a-f]{6}$/i.test(value || '') ? value : '#7657d9';
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function avatar(player) {
    const name = player.display_name || player.username || '?';
    return '<div class="player-avatar" style="background:' + safeColor(player.avatar_color) + '">' +
      escapeHtml(name.slice(0, 1).toUpperCase()) + '</div>';
  }

  function badges(player) {
    let html = '';
    if (Number(player.is_admin) === 1) html += '<img class="admin-badge-image" src="/assets/admin-badge.webp" alt="Administrator" title="Administrator">';
    if (Number(player.is_premium) === 1) html += '<span class="account-badge premium-badge">Premium</span>';
    return html ? '<span class="account-badges">' + html + '</span>' : '';
  }

  async function loadPlayers(query = '') {
    status.textContent = 'Loading players...';
    grid.innerHTML = '';
    try {
      const data = await api('/api/players?q=' + encodeURIComponent(query));
      const players = Array.isArray(data.players) ? data.players : [];
      status.textContent = players.length
        ? players.length + ' player' + (players.length === 1 ? '' : 's') + ' found'
        : 'No players found yet.';
      grid.innerHTML = players.map(player =>
        '<a class="player-card" href="/players.html?public_id=' + encodeURIComponent(player.public_id) + '">' +
          avatar(player) + '<div class="player-meta"><strong>' +
          escapeHtml(player.display_name || player.username) + '</strong>' + badges(player) +
          '<span>@' + escapeHtml(player.username) + '</span><span class="presence ' +
          (player.is_online ? 'online' : '') + '">' +
          (player.is_online ? 'Online' : 'Offline') + '</span></div></a>'
      ).join('');
    } catch (error) {
      status.textContent = 'Could not load players: ' + error.message;
    }
  }

  async function loadProfile(identifier, isPublicId = false) {
    directory.hidden = true;
    profileView.hidden = false;
    profileView.innerHTML = '<p class="players-status">Loading player profile...</p>';
    try {
      const data = await api(isPublicId ? '/api/users/' + encodeURIComponent(identifier) + '/profile' : '/api/players/' + encodeURIComponent(identifier));
      if (!data.player) throw new Error('The API did not return a player profile.');
      const player = data.player;
      profileView.innerHTML = '<section class="player-profile">' + avatar(player) +
        '<h2>' + escapeHtml(player.display_name || player.username) + '</h2>' +
        badges(player) + '<p>@' + escapeHtml(player.username) + '</p>' +
        '<p class="presence ' + (player.is_online ? 'online' : '') + '">' +
        (player.is_online ? 'Online' : 'Offline') + '</p>' +
        '<p>' + (player.description ? escapeHtml(player.description) :
          'This player has not written an About Me yet.') + '</p>' +
        '<a class="back-link" href="players.html">← All players</a></section>';
    } catch (error) {
      profileView.innerHTML = '<section class="player-profile"><p>Could not load profile: ' +
        escapeHtml(error.message) + '</p><a class="back-link" href="players.html">← All players</a></section>';
    }
  }

  if (!grid || !status || !form || !queryInput || !directory || !profileView) {
    console.error('InfinityMetaVerse players: required page elements are missing.');
    return;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    loadPlayers(queryInput.value.trim());
  });

  const params = new URLSearchParams(window.location.search);
  const publicId = params.get('public_id');
  const legacyUsername = params.get('username');
  if (publicId && /^\d+$/.test(publicId)) loadProfile(publicId, true);
  else if (legacyUsername) loadProfile(legacyUsername);
  else loadPlayers();
})();
