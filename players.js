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

  function avatar(player, large = false) {
    const isChatGPT = String(player.username || '').toLowerCase() === 'chatgpt';
    const name = player.display_name || player.username || '?';
    const initials = isChatGPT ? 'GPT' : name.slice(0, 1).toUpperCase();
    return '<div class="player-avatar' + (large ? ' player-avatar-large' : '') +
      (isChatGPT ? ' chatgpt-avatar' : '') +
      '" style="background:' + safeColor(player.avatar_color) + '">' +
      escapeHtml(initials) + '</div>';
  }

  function badges(player) {
    let html = '';
    if (Number(player.is_admin) === 1) html += '<span class="account-badge admin-label">Administrator</span>';
    if (Number(player.is_premium) === 1) html += '<span class="account-badge premium-badge">Premium</span>';
    if (Number(player.is_verified) === 1) html += '<span class="account-badge verified-badge" aria-label="Verified account">Verified</span>';
    return html ? '<span class="account-badges">' + html + '</span>' : '';
  }

  function fullAvatar(player) {
    const shirt = safeColor(player.avatar_color);
    return '<div class="imv-full-avatar" role="img" aria-label="' +
      escapeHtml((player.display_name || player.username || 'Player') + ' full avatar') + '">' +
      '<svg viewBox="0 0 240 280" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="120" cy="264" rx="68" ry="9" fill="#000" opacity=".12"/>' +
      '<path d="M77 190h39v66H77zM124 190h39v66h-39z" fill="#3155a5"/>' +
      '<path d="M73 248h45v17H68q-5-8 5-17zM122 248h45q10 9 5 17h-50z" fill="#252a35"/>' +
      '<path d="M66 108h108v91H66z" rx="8" fill="' + shirt + '"/>' +
      '<path d="M66 116 42 132l-17 54 21 7 27-51M174 116l24 16 17 54-21 7-27-51" fill="' + shirt + '"/>' +
      '<path d="M25 184h22v16H25zM193 184h22v16h-22z" fill="#f0c6a2"/>' +
      '<path d="M87 84h66v78H87z" fill="#f0c6a2"/>' +
      '<path d="M83 82q-4-43 37-47 43 2 40 48l-10 5-4-20q-30 13-56 0l-2 18z" fill="#302a26"/>' +
      '<path d="M102 111h7v8h-7zM132 111h7v8h-7z" fill="#252525"/>' +
      '<path d="M108 137q12 10 24 0" fill="none" stroke="#9b5548" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M88 154h64v8H88z" fill="#e5b58f" opacity=".35"/>' +
      '</svg></div>';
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
      const social = await api('/api/social?public_id=' + encodeURIComponent(player.public_id));
      const counts = social.counts || { friends: 0, followers: 0, following: 0 };
      const isOwnProfile = social.friend_status === 'self';
      const actions = isOwnProfile ? '' :
        '<div class="social-actions">' +
        '<button class="button" id="followButton" type="button">' + (social.is_following ? 'Unfollow' : 'Follow') + '</button>' +
        '<button class="button button-secondary" id="friendButton" type="button">' +
        ({ friends: 'Friends', sent: 'Request sent', received: 'Accept friend request', none: 'Add Friend' }[social.friend_status] || 'Add Friend') +
        '</button></div>';
      const joinDate = Number(player.public_id) === 1
        ? 'Test Account'
        : player.joined_at
          ? 'Joined ' + new Date(Number(player.joined_at) * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
          : 'Not available';
      const previousUsernames = Array.isArray(player.previous_usernames) && player.previous_usernames.length
        ? player.previous_usernames.map(name => '@' + escapeHtml(name)).join(', ')
        : 'None';
      profileView.innerHTML = '<section class="player-profile">' + avatar(player) +
        '<h2>' + escapeHtml(player.display_name || player.username) + '</h2>' +
        badges(player) + '<p>@' + escapeHtml(player.username) + '</p>' +
        '<p class="presence ' + (player.is_online ? 'online' : '') + '">' +
        (player.is_online ? 'Online' : 'Offline') + '</p>' +
        '<div class="social-counts">' +
        '<a href="/social.html?public_id=' + encodeURIComponent(player.public_id) + '&type=friends"><strong>' + counts.friends + '</strong> Friends</a>' +
        '<a href="/social.html?public_id=' + encodeURIComponent(player.public_id) + '&type=followers"><strong>' + counts.followers + '</strong> Followers</a>' +
        '<a href="/social.html?public_id=' + encodeURIComponent(player.public_id) + '&type=following"><strong>' + counts.following + '</strong> Following</a></div>' +
        actions +
        '<p>' + (player.description ? escapeHtml(player.description) :
          'This player has not written an About Me yet.') + '</p>' +
        '<div class="player-avatar-showcase">' + fullAvatar(player) + '</div>' +
        '<details class="profile-more"><summary>View More</summary><div class="profile-more-content">' +
          '<p><strong>Username:</strong> @' + escapeHtml(player.username) + '</p>' +
          '<p><strong>Previous usernames:</strong> ' + previousUsernames + '</p>' +
          '<p><strong>Bio:</strong> ' + (player.description ? escapeHtml(player.description) : 'This player has not written an About Me yet.') + '</p>' +
          '<p><strong>Join Date:</strong> ' + escapeHtml(joinDate) + '</p>' +
        '</div></details>' +
        '<p class="players-status" id="socialStatus" role="status"></p>' +
        '<a class="back-link" href="players.html">← All players</a></section>';
      const followButton = document.getElementById('followButton');
      if (followButton) followButton.addEventListener('click', async () => {
        followButton.disabled = true;
        try {
          await fetch(API + (social.is_following ? '/api/unfollow' : '/api/follow'), {
            method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ public_id: player.public_id })
          }).then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Could not update follow.'); });
          loadProfile(identifier, isPublicId);
        } catch (error) { document.getElementById('socialStatus').textContent = error.message; followButton.disabled = false; }
      });
      const friendButton = document.getElementById('friendButton');
      if (friendButton) friendButton.addEventListener('click', async () => {
        friendButton.disabled = true;
        try {
          if (social.friend_status === 'received') {
            const pending = await api('/api/friends');
            const request = (pending.friends || []).find(item => item.status === 'pending' && item.other_username && item.other_username.toLowerCase() === player.username.toLowerCase() && item.addressee_id);
            if (!request) throw new Error('Could not find the pending request.');
            const response = await fetch(API + '/api/friends/accept', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requester_id: request.requester_id }) });
            const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Could not accept request.');
          } else if (social.friend_status === 'none') {
            const response = await fetch(API + '/api/friends/request', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: player.username }) });
            const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Could not send request.');
          } else return;
          loadProfile(identifier, isPublicId);
        } catch (error) { document.getElementById('socialStatus').textContent = error.message; friendButton.disabled = false; }
      });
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
