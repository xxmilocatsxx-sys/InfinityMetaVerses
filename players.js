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
    return '<div class="player-avatar roblox-headshot' + (large ? ' player-avatar-large' : '') +
      (isChatGPT ? ' chatgpt-avatar' : '') +
      '" style="background:' + safeColor(player.avatar_color) + '">' +
      '<span class="avatar-fallback">' + escapeHtml(initials) + '</span>' +
      '<canvas class="imv-headshot" aria-label="Character face for ' + escapeHtml(player.username) + '"></canvas></div>';
  }

  function getAvatarConfig(player) {
    let stored = player?.avatar_config;
    if (typeof stored === 'string') {
      try { stored = JSON.parse(stored || '{}'); } catch { stored = {}; }
    }
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) stored = {};

    // Older accounts may have empty, partial, or legacy avatar settings.
    // Merge them with renderer-safe defaults so every profile can render.
    const defaults = {
      bodyStyle: 'man', skinColor: '#f2c6a0', shirtColor: '#335fff',
      pantsColor: '#26364f', clothingStyle: 'classic', pantsStyle: 'classic',
      hairStyle: 'short', hairColor: '#38251f', accessory: 'none', bodyDetail: 'classic'
    };
    const config = { ...defaults, ...stored };
    const validColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
    for (const key of ['skinColor', 'shirtColor', 'pantsColor', 'hairColor']) {
      if (!validColor(config[key])) config[key] = defaults[key];
    }
    const allowed = {
      bodyStyle: ['man', 'woman'], clothingStyle: ['classic', 'hoodie', 'jacket', 'suit', 'striped', 'graphic'],
      pantsStyle: ['classic', 'jeans', 'cargo', 'shorts', 'tights'],
      hairStyle: ['none', 'short', 'long', 'layered', 'bob', 'curly', 'braids', 'ponytail', 'buns', 'spiky', 'catgirl-long'],
      accessory: ['none', 'cap', 'crown', 'headphones'],
      bodyDetail: ['classic', 'detailed']
    };
    for (const [key, values] of Object.entries(allowed)) {
      if (!values.includes(config[key])) config[key] = defaults[key];
    }
    if (String(player?.username || '').toLowerCase() === 'chatgpt') {
      Object.assign(config, {
        bodyStyle: 'woman', hairStyle: 'catgirl-long', hairColor: '#7b4bc4',
        shirtColor: '#9b72df', pantsColor: '#7b4bc4', pantsStyle: 'shorts'
      });
    }
    if (String(player?.username || '').toLowerCase() === 'marrlow') {
      Object.assign(config, {
        hairStyle: 'catgirl-long', hairColor: '#171717',
        shirtColor: '#111111', pantsColor: '#171717',
        clothingStyle: 'classic', pantsStyle: 'classic',
        accessory: 'crown', catTail: true, collar: true
      });
    }

    return config;
  }

  function renderHeadshots(root) {
    root.querySelectorAll('.imv-headshot').forEach(canvas => {
      const player = canvas.closest('.player-card, .player-profile')?.__player;
      if (!player) return;
      import('./profile-avatar3d.js?v=20261222-old-block-character-r1')
        .then(module => module.renderHeadshot(canvas, getAvatarConfig(player), player.username))
        .catch(error => {
          console.error('Could not render character headshot:', error);
          canvas.closest('.player-avatar')?.classList.add('avatar-render-failed');
        });
    });
  }

  function badges(player) {
    let html = '';
    if (Number(player.is_admin) === 1) html += '<span class="account-badge admin-label" title="Administrator"><img src="data:image/webp;base64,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" alt="Administrator" /></span>';
    if (Number(player.is_premium) === 1) html += '<span class="account-badge premium-badge">Premium</span>';
    if (Number(player.is_verified) === 1) html += '<span class="account-badge verified-badge" title="Verified" aria-label="Verified account"><img src="/assets/verified-badge.png?v=20261222-check" alt="Verified" /></span>';
    return html ? '<span class="account-badges">' + html + '</span>' : '';
  }

  function fullAvatar(player) { return '<div class="imv-full-avatar"><canvas class="imv-profile-avatar" aria-label="3D avatar for ' + escapeHtml(player.username) + '"></canvas></div>'; }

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
      Array.from(grid.querySelectorAll('.player-card')).forEach((card, index) => { card.__player = players[index]; });
      renderHeadshots(grid);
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
      const rawJoinDate = player.joined_at ?? player.created_at ?? player.createdAt ?? player.join_date;
      const parsedJoinDate = rawJoinDate == null || rawJoinDate === ''
        ? null
        : (typeof rawJoinDate === 'number' || /^\d+(?:\.\d+)?$/.test(String(rawJoinDate).trim()))
          ? new Date(Number(rawJoinDate) < 100000000000 ? Number(rawJoinDate) * 1000 : Number(rawJoinDate))
          : new Date(rawJoinDate);
      const joinDate = Number(player.public_id) === 1
        ? 'Test Account'
        : parsedJoinDate && !Number.isNaN(parsedJoinDate.getTime())
          ? 'Joined ' + parsedJoinDate.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
          : 'Join date unavailable';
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
        '<div class="profile-about-row">' +
          '<details class="profile-more"><summary>View More</summary><div class="profile-more-content">' +
            '<p><strong>Username:</strong> @' + escapeHtml(player.username) + '</p>' +
            '<p><strong>Previous usernames:</strong> ' + previousUsernames + '</p>' +
            '<p><strong>Join Date:</strong> ' + escapeHtml(joinDate) + '</p>' +
          '</div></details>' +
          '<p class="profile-bio">' + (player.description ? escapeHtml(player.description) :
            'This player has not written an About Me yet.') + '</p>' +
        '</div>' +
        '<div class="player-avatar-showcase">' + fullAvatar(player) + '</div>' +
        '<p class="players-status" id="socialStatus" role="status"></p>' +
        '<a class="back-link" href="players.html">← All players</a></section>';
      const profileCard = profileView.querySelector('.player-profile');
      if (profileCard) profileCard.__player = player;
      renderHeadshots(profileView);
      const avatarCanvas = profileView.querySelector('.imv-profile-avatar');
      if (avatarCanvas) import('./profile-avatar3d.js?v=20261222-old-block-character-r1')
        .then(module => module.renderAvatar(avatarCanvas, getAvatarConfig(player), player.username))
        .catch(error => {
          console.error('Could not render equipped avatar:', error);
          const showcase = avatarCanvas.closest('.player-avatar-showcase');
          if (showcase) showcase.insertAdjacentHTML('beforeend', '<p class="players-status">The 3D avatar could not be rendered. Please refresh the profile.</p>');
        });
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
