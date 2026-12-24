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


  function characterName(value) {
    const name = String(value || '?');
    const first = name.slice(0, 1);
    const rest = name.slice(1);
    return '<span class="imv-character-name"><span class="imv-character-initial">' + escapeHtml(first.toUpperCase()) + '</span><span class="imv-character-rest">' + escapeHtml(rest) + '</span></span>';
  }

  function avatar(player, large = false) {
    const isPrivate = String(player.username || '').toLowerCase() === 'marrlow';
    if (isPrivate) return '<div class="player-avatar' + (large ? ' player-avatar-large' : '') + ' avatar-private" aria-label="Avatar private"><span aria-hidden="true">🔒</span></div>';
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
      if (!player || String(player.username || '').toLowerCase() === 'marrlow') return;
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
    if (Number(player.is_admin) === 1) html += '<span class="account-badge admin-label" title="Administrator" aria-label="Administrator"><svg viewBox="0 0 64 64" role="img" aria-hidden="true"><defs><filter id="bhGlow"><feGaussianBlur stdDeviation="2.2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><circle cx="32" cy="32" r="21" fill="#050505" stroke="#fff" stroke-width="3.2" filter="url(#bhGlow)"/><ellipse cx="32" cy="32" rx="31" ry="10.5" transform="rotate(-24 32 32)" fill="none" stroke="#fff" stroke-width="5.2" filter="url(#bhGlow)"/><ellipse cx="32" cy="32" rx="31" ry="10.5" transform="rotate(-24 32 32)" fill="none" stroke="#aaa" stroke-width="1.2"/></svg></span>';
    if (Number(player.is_premium) === 1) html += '<span class="account-badge premium-badge" title="Premium" aria-label="Premium"><svg viewBox="0 0 40 40" role="img" aria-hidden="true"><path d="M11 2.8h18L38 20 29 37.2H11L2 20z" fill="none" stroke="#d6b35f" stroke-width="1.8"/><path d="M14 10h8.2c5 0 8 2.5 8 6.8s-3 6.9-8 6.9h-3v6.3H14zm5.2 4.4v5h2.7c2 0 3.1-.8 3.1-2.5s-1.1-2.5-3.1-2.5z" fill="#f4d58a"/></svg></span>';
    if (Number(player.is_verified) === 1) { const redVerified = String(player.username || '').toLowerCase() === 'hacker'; html += '<span class="account-badge verified-badge' + (redVerified ? ' verified-badge-red' : '') + '" title="Verified" aria-label="Verified account"><img src="/assets/verified-badge.png?v=20261222-check" alt="Verified"' + (redVerified ? ' style="filter:hue-rotate(145deg) saturate(1.5)"' : '') + '></span>'; }
    // Tester is displayed separately as a compact blue role label, not as a large account badge.
    return html ? '<span class="account-badges">' + html + '</span>' : '';
  }

  function fullAvatar(player) {
    if (String(player.username || '').toLowerCase() === 'marrlow') {
      return '<div class="imv-full-avatar avatar-private-showcase" role="status"><span aria-hidden="true">🔒</span><strong>Avatar private</strong><p>Only Marrlow can view this avatar.</p></div>';
    }
    return '<div class="imv-full-avatar"><canvas class="imv-profile-avatar" aria-label="3D avatar for ' + escapeHtml(player.username) + '"></canvas></div>';
  }

  function bigBadges(player) {
    const dates = player.badge_received_dates || {};
    const items = [];
    if (Number(player.is_admin) === 1) items.push({ key: 'administrator', name: 'Administrator', icon: '<span class="big-badge-admin">◎</span>' });
    if (Number(player.is_admin) === 1 && Number(player.has_account_terminator) === 1) items.push({ key: 'account_terminator', name: 'Account Terminator', icon: '<svg viewBox="0 0 100 100" role="img" aria-label="Ban hammer"><circle cx="50" cy="50" r="46" fill="#500707" stroke="#ed1717" stroke-width="7"/><path d="M25 29 37 17 78 58 66 70Z" fill="#25252b" stroke="#aaa" stroke-width="3"/><path d="m17 17 17-10 18 18-10 17Z" fill="#34343b" stroke="#ddd" stroke-width="3"/><path d="M24 76 76 24" stroke="#ff2929" stroke-width="5" opacity=".8"/></svg>' });
    if (Number(player.is_verified) === 1) { const redVerified = String(player.username || '').toLowerCase() === 'hacker'; items.push({ key: 'verified', name: 'Verified', icon: '<img src="/assets/verified-badge.png?v=20261222-check" alt=""' + (redVerified ? ' style="filter:hue-rotate(145deg) saturate(1.5)"' : '') + '>' }); }
    if (Number(player.is_premium) === 1) items.push({ key: 'premium', name: 'Premium', icon: '<span class="big-badge-premium">P</span>' });
    if (Number(player.is_roblox_plus) === 1 || Number(player.has_roblox_plus) === 1) items.push({ key: 'roblox_plus', name: 'Roblox Plus', icon: '<span class="big-badge-plus">＋</span>' });
    if (Number(player.is_forever_premium) === 1 || Number(player.has_forever_premium) === 1) items.push({ key: 'forever_premium', name: 'Forever Premium', icon: '<span class="big-badge-forever">P</span>' });
    if (Number(player.is_admin) === 1 && ['marrlow', 'buildercat'].includes(String(player.username || '').toLowerCase())) items.push({ key: 'infinity_metaverse', name: 'InfinityMetaVerse', icon: '<svg viewBox="0 0 100 100" role="img" aria-label="InfinityMetaVerse emblem"><circle cx="50" cy="50" r="47" fill="#07102c" stroke="#dce8ff" stroke-width="3"/><circle cx="50" cy="50" r="40" fill="#0758d9" stroke="#43d7ff" stroke-width="2"/><path d="M24 66 39 22 76 35 61 79Z" fill="#a9f1ff" stroke="#fff" stroke-width="2"/><path d="M31 63 43 31 68 40 57 71Z" fill="#0647c8" stroke="#8cecff" stroke-width="2"/><ellipse cx="50" cy="52" rx="40" ry="13" transform="rotate(-18 50 52)" fill="none" stroke="#fff" stroke-width="3"/><path d="m14 50 5-3 5 3-5 3zM75 18l3-7 3 7 7 3-7 3-3 7-3-7-7-3z" fill="#fff"/></svg>' });
    if (!items.length) return '';
    return '<section class="profile-big-badges" aria-label="Player badges"><h3>Platform Achievements</h3><div class="profile-big-badge-grid">' +
      items.map(item => '<button class="profile-big-badge" type="button" data-badge-key="' + item.key + '">' +
        '<span class="profile-big-badge-art">' + item.icon + '</span><span class="profile-big-badge-name">' + item.name + '</span></button>').join('') +
      '</div><div class="badge-date-panel" id="badgeDatePanel" hidden role="status"></div><a class="achievements-see-more" href="/achievements.html?public_id=' + encodeURIComponent(player.public_id) + '">See More →</a></section>';
  }

  function formatBadgeDate(value) {
    if (value == null || value === '') return 'Received date not recorded';
    const numeric = Number(value);
    const date = new Date(Number.isFinite(numeric) ? (numeric < 100000000000 ? numeric * 1000 : numeric) : value);
    return Number.isNaN(date.getTime()) ? 'Received date not recorded' :
      date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  async function loadPlayers(query = '') {
    profileView.hidden = true;
    directory.hidden = false;
    status.textContent = 'Loading players...';
    grid.innerHTML = '';
    try {
      const data = await api('/api/players?q=' + encodeURIComponent(query));
      const players = Array.isArray(data.players) ? data.players : [];
      status.textContent = players.length
        ? players.length + ' player' + (players.length === 1 ? '' : 's') + ' found'
        : 'No players found yet.';
      grid.innerHTML = players.map(player => {
        if (Number(player.is_permanently_banned) === 1) {
          return '<div class="player-card permanently-banned-player" aria-disabled="true" ' +
            'style="background:#e5e5e5;color:#777;filter:grayscale(1);opacity:.78;cursor:not-allowed">' +
            '<span class="player-avatar" aria-hidden="true" style="background:#aaa;color:#666;display:flex;align-items:center;justify-content:center">●</span>' +
            '<div class="player-meta"><strong>Permanently banned account</strong>' +
            '<span>@' + escapeHtml(player.username) + '</span></div></div>';
        }
        return '<a class="player-card" href="/user/' + encodeURIComponent(player.public_id) + '/profile">' +
          avatar(player) + '<div class="player-meta"><strong>' +
          characterName(player.display_name || player.username) + badges(player) +
          (Number(player.is_tester) === 1 ? ' <span class="tester-role-label" title="InfinityMetaVerse Tester" style="display:inline-block;margin-left:5px;padding:3px 8px;border-radius:4px;background:#e8f3ff;color:#1766b1;font-size:12px;font-weight:700;vertical-align:middle">Tester</span>' : '') + '</strong>' +
          '<span>@' + escapeHtml(player.username) + '</span><span class="presence ' +
          (player.is_online ? 'online' : '') + '">' +
          (player.is_online ? 'Online' : 'Offline') + '</span></div></a>';
      }).join('');
      Array.from(grid.querySelectorAll('.player-card')).forEach((card, index) => {
        if (Number(players[index]?.is_permanently_banned) !== 1) card.__player = players[index];
      });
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
      const viewerData = await api('/api/me');
      const viewer = viewerData.user;
      if (viewer && Number(viewer.public_id) !== Number(player.public_id)) {
        fetch(API + '/api/profile-view', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ public_id: player.public_id }) }).catch(() => {});
      }
      const isAdminViewer = Number(viewer?.is_admin) === 1;
      const counts = social.counts || { friends: 0, followers: 0, following: 0 };
      const isOwnProfile = social.friend_status === 'self';
      const actions = isOwnProfile ? '' :
        '<div class="social-actions">' +
        '<button class="button" id="followButton" type="button">' + (social.is_following ? 'Unfollow' : 'Follow') + '</button>' +
        '<button class="button button-secondary" id="friendButton" type="button">' +
        ({ friends: 'Friends', sent: 'Request sent', received: 'Accept friend request', none: 'Add Friend' }[social.friend_status] || 'Add Friend') +
        '</button>' +
        (social.friend_status === 'friends' ? '<button class="button button-secondary" id="unfriendButton" type="button">Unfriend</button>' : '') +
        '</div>';
      const rawJoinDate = player.joined_at ?? player.created_at ?? player.createdAt ?? player.join_date;
      const parsedJoinDate = rawJoinDate == null || rawJoinDate === ''
        ? null
        : (typeof rawJoinDate === 'number' || /^\d+(?:\.\d+)?$/.test(String(rawJoinDate).trim()))
          ? new Date(Number(rawJoinDate) < 100000000000 ? Number(rawJoinDate) * 1000 : Number(rawJoinDate))
          : new Date(rawJoinDate);
      const joinDate = String(player.username || '').trim().toLowerCase() === 'lol'
        ? 'Test Account'
        : 'Joined 01/01/2026';
      let socialLinks = player.social_links || [];
      if (typeof socialLinks === 'string') { try { socialLinks = JSON.parse(socialLinks || '[]'); } catch { socialLinks = []; } }
      const socialApps = { instagram:{label:'Instagram',base:'https://www.instagram.com/'}, youtube:{label:'YouTube',base:'https://www.youtube.com/@'}, tiktok:{label:'TikTok',base:'https://www.tiktok.com/@'}, x:{label:'X',base:'https://x.com/'}, twitch:{label:'Twitch',base:'https://www.twitch.tv/'} };
      const socialIcons = Array.isArray(socialLinks) ? socialLinks.filter(link => link && socialApps[link.platform] && /^[A-Za-z0-9._-]{1,40}$/.test(String(link.handle || '').replace(/^@+/, ''))).slice(0,6).map(link => { const app=socialApps[link.platform], handle=String(link.handle).replace(/^@+/, ''); return '<a class=\"profile-social-icon\" href=\"' + app.base + encodeURIComponent(handle) + '\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"' + app.label + ' profile\" title=\"' + app.label + '\">' + app.label + '</a>'; }).join('') : '';
      const previousUsernames = Array.isArray(player.previous_usernames) && player.previous_usernames.length
        ? player.previous_usernames.map(name => '@' + escapeHtml(name)).join(', ')
        : 'None';
      profileView.innerHTML = '<section class="player-profile">' + avatar(player) +
        '<div class="profile-name-row"><h2>' + characterName(player.display_name || player.username) + badges(player) + (Number(player.is_tester) === 1 ? ' <span class="tester-role-label" style="display:inline-block;margin-left:7px;padding:3px 8px;border-radius:4px;background:#e8f3ff;color:#1766b1;font-size:12px;font-weight:700;vertical-align:middle">Tester</span>' : '') + '</h2>' +
        '<details class="player-menu"><summary aria-label="Player options" title="Player options">•••</summary><div class="player-menu-panel">' +
        '<button type="button" data-player-view="inventory">Inventory</button>' +
        '<button type="button" data-player-view="favourites">Favourites</button>' +
        (isOwnProfile && Number(player.is_verified) === 1 ? '<button type="button" data-self-action="unverify">Remove My Verified Badge</button>' : '') +
        (isOwnProfile ? '<button type="button" data-self-action="change_username">Change Username</button>' : '') +
        (isAdminViewer ? '<hr><button type="button" data-admin-action="toggle_tester">' + (Number(player.is_tester) === 1 ? 'Remove Tester' : 'Grant Tester') + '</button><button type="button" data-admin-action="grant_infbux">Grant InfBux</button><button type="button" data-admin-action="make_admin">Make Administrator</button><button type="button" data-admin-action="verify">Verify Account</button><button type="button" data-admin-action="unverify">Unverify Account</button><button type="button" data-admin-action="ban">Ban</button><button type="button" data-admin-action="terminate">Terminate</button><button type="button" class="danger-action" data-admin-action="permanently_terminate">Permanently Terminate</button><button type="button" class="danger-action" data-admin-action="permanently_ban">Permanently Ban</button><button type="button" data-admin-action="warn">Warn</button><button type="button" data-admin-action="reset_username">Reset Username</button>' : '') +
        '</div></details></div>' +
        '<p>@' + escapeHtml(player.username) + '</p>' +
        (String(player.status || '').trim() ? '<p class="profile-public-status' + (String(player.username || '').toLowerCase() === 'hacker' ? ' hacker-glitch-status' : '') + '">&quot;' + escapeHtml(player.status) + '&quot;</p>' : '') +
        '<p class="presence ' + (player.is_online ? 'online' : '') + '">' +
        (player.is_online ? 'Online' : 'Offline') + '</p>' +
        (isOwnProfile ? '<button class="button button-secondary" id="profileViewersButton" type="button" style="font-size:12px;padding:5px 10px;margin:4px 0">Viewers</button><section id="profileViewersPanel" hidden style="border:1px solid #d5dbea;border-radius:8px;padding:10px;margin:6px 0;max-width:420px;background:var(--card,#fff)"><h3 style="margin:0 0 8px;font-size:14px">Profile viewers</h3><div id="profileViewersList">Loading...</div></section>' : '') +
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
          '<p class="profile-bio">' + (player.description ? escapeHtml(player.description) : 'This player has not written an About Me yet.') + '</p>' +
        '</div>' +
        (socialIcons ? '<div class="profile-social-links">' + socialIcons + '</div>' : '') +
        '<div class="player-avatar-showcase">' + fullAvatar(player) + '</div>' +
        '<section class="profile-communities" id="profileCommunities"><h3>Communities</h3><p>Loading communities...</p></section>' +
        bigBadges(player) +
        '<div class="player-collection-panel" id="playerCollectionPanel" hidden></div>' +
        '<p class="players-status" id="socialStatus" role="status"></p>' +
        '<a class="back-link" href="players.html">← All players</a></section>';
      const profileCard = profileView.querySelector('.player-profile');
      if (profileCard) profileCard.__player = player;
      renderHeadshots(profileView);
      const communitySection = document.getElementById('profileCommunities');
      if (communitySection) api('/api/users/' + encodeURIComponent(player.public_id) + '/communities')
        .then(data => {
          const items = data.communities || [];
          communitySection.innerHTML = '<h3>Communities</h3>' + (items.length
            ? '<div class="profile-community-list">' + items.map(c => '<a href="community.html?id=' + encodeURIComponent(c.id) + '">' + escapeHtml(c.name) + '<span>' + Number(c.member_count || 0).toLocaleString() + ' members</span></a>').join('') + '</div>'
            : '<p>This player has not joined any communities yet.</p>');
        }).catch(() => { communitySection.innerHTML = '<h3>Communities</h3><p>Communities are available to Testers during private testing.</p>'; });

      const avatarCanvas = profileView.querySelector('.imv-profile-avatar');
      if (avatarCanvas) import('./profile-avatar3d.js?v=20261222-old-block-character-r1')
        .then(module => module.renderAvatar(avatarCanvas, getAvatarConfig(player), player.username))
        .catch(error => {
          console.error('Could not render equipped avatar:', error);
          const showcase = avatarCanvas.closest('.player-avatar-showcase');
          if (showcase) showcase.insertAdjacentHTML('beforeend', '<p class="players-status">The 3D avatar could not be rendered. Please refresh the profile.</p>');
        });
      const viewersButton = document.getElementById('profileViewersButton');
      if (viewersButton) viewersButton.addEventListener('click', async () => {
        const panel = document.getElementById('profileViewersPanel');
        const list = document.getElementById('profileViewersList');
        if (!panel || !list) return;
        panel.hidden = !panel.hidden;
        if (panel.hidden) return;
        list.textContent = 'Loading viewers...';
        try {
          const result = await api('/api/profile-viewers');
          const viewers = result.viewers || [];
          list.innerHTML = viewers.length ? viewers.map(item =>
            '<div style="padding:7px 0;border-top:1px solid #e5e8ef">' +
              '<strong>' + characterName(item.display_name || item.username) + '</strong>' + badges(item) +
              '<div style="font-size:12px;color:var(--muted,#666)">@' + escapeHtml(item.username) + '</div>' +
              '<div style="font-size:12px">Viewed your profile</div>' +
            '</div>'
          ).join('') : '<p style="font-size:12px;margin:4px 0">No profile views yet.</p>';
        } catch (error) { list.textContent = error.message; }
      });

      const badgePanel = document.getElementById('badgeDatePanel');
      profileView.querySelectorAll('[data-badge-key]').forEach(button => button.addEventListener('click', () => {
        const key = button.dataset.badgeKey;
        const labels = { administrator: 'Administrator', account_terminator: 'Account Terminator', verified: 'Verified', premium: 'Premium', roblox_plus: 'Roblox Plus', forever_premium: 'Forever Premium' };
        if (!badgePanel) return;
        badgePanel.hidden = false;
        badgePanel.innerHTML = '<strong>' + escapeHtml(labels[key] || 'Badge') + '</strong><span>Received date: ' + escapeHtml(formatBadgeDate(player.badge_received_dates?.[key])) + '</span>';
        profileView.querySelectorAll('[data-badge-key]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      }));
      const menu = profileView.querySelector('.player-menu');
      const collectionPanel = document.getElementById('playerCollectionPanel');
      if (menu) menu.addEventListener('click', async event => {
        const viewButton = event.target.closest('[data-player-view]');
        const adminButton = event.target.closest('[data-admin-action]');
        const selfButton = event.target.closest('[data-self-action]');
        if (selfButton) {
          const selfAction = selfButton.dataset.selfAction;
          selfButton.disabled = true;
          try {
            if (selfAction === 'change_username') {
              const nextName = window.prompt('New username (3–20 letters, numbers, or underscores). Cost: ' + (Number(viewer?.is_admin) === 1 ? '200' : '10,000') + ' InfBux:', player.username);
              if (nextName === null) { selfButton.disabled = false; return; }
              const response = await fetch(API + '/api/username', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ username:nextName }) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || 'Could not change username.');
              window.alert('Username changed to @' + result.username + '. Charged ' + formatInfBux(result.charged || 0) + ' InfBux. Balance: ' + formatInfBux(result.balance || 0) + ' InfBux.');
              window.location.href = '/user/' + encodeURIComponent(player.public_id) + '/profile';
            } else {
              const response = await fetch(API + '/api/verification/self', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({}) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || 'Could not remove your Verified badge.');
              await loadProfile(identifier, isPublicId);
            }
          } catch (error) {
            const status = document.getElementById('socialStatus');
            if (status) status.textContent = error.message;
            selfButton.disabled = false;
          }
          menu.open = false;
          return;
        }
        if (viewButton) {
          const kind = viewButton.dataset.playerView;
          collectionPanel.hidden = false;
          collectionPanel.innerHTML = '<p>Loading ' + escapeHtml(kind) + '...</p>';
          try {
            const result = await api('/api/users/' + encodeURIComponent(player.public_id) + '/' + kind);
            const items = kind === 'inventory' ? (result.items || []) : (result.favourites || []);
            collectionPanel.innerHTML = '<h3>' + (kind === 'inventory' ? 'Inventory' : 'Favourites') + '</h3>' +
              (items.length ? '<ul>' + items.map(item => '<li>' + escapeHtml(item.name || item.title || 'Untitled') + (item.item_type ? ' <span>· ' + escapeHtml(item.item_type) + '</span>' : '') + '</li>').join('') + '</ul>' : '<p>Nothing here yet.</p>');
          } catch (error) { collectionPanel.innerHTML = '<p>' + escapeHtml(error.message) + '</p>'; }
          menu.open = false;
        }
        if (adminButton) {
          if (!isAdminViewer) return;
          const action = adminButton.dataset.adminAction;
          if (action === 'toggle_roblox_plus' || action === 'toggle_forever_premium') {
            if (!isPremiumManager) return;
            const badgeKey = action === 'toggle_roblox_plus' ? 'roblox_plus' : 'forever_premium';
            const grant = Number(action === 'toggle_roblox_plus' ? player.is_roblox_plus : player.is_forever_premium) !== 1;
            const badgeName = badgeKey === 'roblox_plus' ? 'Roblox Plus' : 'Forever Premium';
            if (!window.confirm((grant ? 'Grant ' : 'Revoke ') + badgeName + ' for @' + player.username + '?')) return;
            adminButton.disabled = true;
            try {
              const response = await fetch(API + '/api/admin/testing-badges', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ public_id:Number(player.public_id), badge_key:badgeKey, grant }) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || 'Could not update ' + badgeName + '.');
              await loadProfile(identifier, isPublicId);
            } catch (error) {
              const status = document.getElementById('socialStatus');
              if (status) status.textContent = error.message;
              adminButton.disabled = false;
            }
            menu.open = false;
            return;
          }
          if (action === 'toggle_premium') {
            if (!isPremiumManager) return;
            const grant = Number(player.is_premium) !== 1;
            if (!window.confirm((grant ? 'Grant Premium to ' : 'Revoke Premium from ') + '@' + player.username + '?')) return;
            adminButton.disabled = true;
            try {
              const response = await fetch(API + '/api/admin/premium-test', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ public_id:Number(player.public_id), is_premium:grant }) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || 'Could not update Premium.');
              await loadProfile(identifier, isPublicId);
            } catch (error) {
              const status = document.getElementById('socialStatus');
              if (status) status.textContent = error.message;
              adminButton.disabled = false;
            }
            menu.open = false;
            return;
          }
          if (action === 'toggle_tester') {
            const grant = Number(player.is_tester) !== 1;
            if (!window.confirm((grant ? 'Grant Tester role to ' : 'Remove Tester role from ') + '@' + player.username + '?')) return;
            adminButton.disabled = true;
            try {
              const response = await fetch(API + '/api/admin/tester-role', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ public_id:Number(player.public_id), grant }) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || 'Could not update Tester role.');
              await loadProfile(identifier, isPublicId);
            } catch (error) {
              const status = document.getElementById('socialStatus');
              if (status) status.textContent = error.message;
              adminButton.disabled = false;
            }
            menu.open = false;
            return;
          }
          if (action === 'grant_infbux') {
            const rawAmount = window.prompt('How many InfBux should be granted to @' + player.username + '? Enter any amount, including millions, billions, or trillions:', '1000000');
            if (rawAmount === null) return;
            const amount = rawAmount.trim();
            if (!/^\d{1,47}$/.test(amount) || BigInt(amount) < 1n || BigInt(amount) > 10n ** 46n) {
              window.alert('Enter a whole number between 1 and 10^46.');
              return;
            }
            if (!window.confirm('Grant ' + formatInfBux(amount) + ' InfBux to @' + player.username + '?')) return;
            adminButton.disabled = true;
            try {
              const response = await fetch(API + '/api/admin/grant-infbux', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ public_id:player.public_id, amount }) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || 'Could not grant InfBux.');
              window.alert(formatInfBux(amount) + ' InfBux granted to @' + player.username + '. New balance: ' + formatInfBux(result.balance) + ' InfBux.');
            } catch (error) { window.alert(error.message); }
            finally { adminButton.disabled = false; }
            menu.open = false;
            return;
          }
          if (action === 'reset_username') {
            if (!window.confirm('Reset @' + player.username + ' to an automatically generated InfinityMetaVerse_User username? The old username will be saved in username history, the Verified badge will be removed, and the account, friends, followers, and posts will stay.')) return;
            adminButton.disabled = true;
            try {
              const response = await fetch(API + '/api/admin/reset-username', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ public_id:Number(player.public_id) }) });
              const result = await response.json();
              if (!response.ok) throw new Error(result.error || 'Could not reset username.');
              window.alert('Username reset to @' + result.username + '. The account and its content were preserved.');
              await loadProfile(result.public_id, true);
            } catch (error) {
              const status = document.getElementById('socialStatus');
              if (status) status.textContent = error.message;
              adminButton.disabled = false;
            }
            menu.open = false;
            return;
          }
          const labels = { make_admin:'make this player an Administrator', verify:'verify this account', unverify:'remove verification from this account', ban:'ban this player', terminate:'terminate this account', permanently_terminate:'permanently delete this account', permanently_ban:'permanently ban this player', warn:'send a warning to this player' };
          if (!window.confirm('Are you sure you want to ' + labels[action] + '?')) return;
          let reason = '';
          if (action === 'warn' || action === 'ban' || action === 'permanently_ban' || action === 'terminate' || action === 'permanently_terminate') {
            reason = window.prompt(action === 'warn' ? 'Enter the warning message:' : 'Reason (optional):', '') || '';
            if (action === 'warn' && !reason.trim()) return;
          }
          if (action === 'permanently_terminate' && !window.confirm('FINAL CONFIRMATION: This permanently deletes the account and its inventory/favourites. The username is reserved for 30 days, then becomes claimable. This cannot be undone. Continue?')) return;
          adminButton.disabled = true;
          try {
            const response = await fetch(API + '/api/admin/player-action', { method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ public_id:player.public_id, action, reason }) });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || 'Action failed.');
            if (action === 'permanently_terminate' || action === 'terminate') {
              profileView.innerHTML = '<section class="player-profile"><p>Account action completed.</p><a class="back-link" href="players.html">← All players</a></section>';
            } else {
              await loadProfile(identifier, isPublicId);
            }
          } catch (error) {
            const status = document.getElementById('socialStatus');
            if (status) status.textContent = error.message;
            adminButton.disabled = false;
          }
          menu.open = false;
        }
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
      const unfriendButton = document.getElementById('unfriendButton');
      if (unfriendButton) unfriendButton.addEventListener('click', async () => {
        if (!confirm('Unfriend ' + player.username + '?')) return;
        unfriendButton.disabled = true;
        try {
          const response = await fetch(API + '/api/friends/remove', {
            method: 'POST', credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ public_id: player.public_id })
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || 'Could not unfriend player.');
          loadProfile(identifier, isPublicId);
        } catch (error) {
          document.getElementById('socialStatus').textContent = error.message;
          unfriendButton.disabled = false;
        }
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

  // Handle profile clicks inside the directory without a full page reload.
  // This keeps the profile view transition reliable even if edge routing is stale.
  grid.addEventListener('click', event => {
    const link = event.target.closest('a.player-card[href]');
    if (!link) return;
    const match = new URL(link.href, window.location.origin).pathname.match(/^\/user\/(\d+)\/profile\/?$/i);
    if (!match) return;
    event.preventDefault();
    window.history.pushState({}, '', link.href);
    loadProfile(match[1], true);
  });

  window.addEventListener('popstate', () => {
    const route = window.location.pathname.replace(/\/+$/, '');
    const match = route.match(/^\/(?:user|users)\/(\d+)\/profile$/i);
    if (match) {
      loadProfile(match[1], true);
    } else {
      loadPlayers();
    }
  });

  // Hide the directory until the URL has been classified. This prevents a
  // profile URL from briefly displaying the Players directory while loading.
  directory.hidden = true;
  profileView.hidden = true;

  // Canonical public profile route: /user/<public_id>/profile.
  // Legacy /users/<public_id>/profile and query-string links remain supported.
  const params = new URLSearchParams(window.location.search);
  const route = window.location.pathname.replace(/\/+$/, '');
  const pathProfileMatch = route.match(/^\/(?:user|users)\/(\d+)\/profile$/i);
  const publicId = params.get('public_id') ?? pathProfileMatch?.[1] ?? null;
  const legacyUsername = params.get('username');
  if (publicId !== null && /^\d+$/.test(publicId)) {
    loadProfile(publicId, true);
  } else if (legacyUsername) {
    loadProfile(legacyUsername);
  } else {
    loadPlayers();
  }
})();
