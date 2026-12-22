(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const byId = id => document.getElementById(id);
  const form = byId('profileForm');
  const status = byId('accountStatus');
  const avatar = byId('accountAvatar');
  let username = '';
  let savedAvatarConfig = {};
  let socialLinks = [];
  const SOCIAL_APPS = ['instagram','youtube','tiktok','x','twitch'];
  const socialLabels = {instagram:'Instagram',youtube:'YouTube',tiktok:'TikTok',x:'X',twitch:'Twitch'};
  const socialSymbols = {instagram:'◎',youtube:'▶',tiktok:'♪',x:'𝕏',twitch:'T'};

  function renderSocialLinks() {
    const root = byId('socialLinksList');
    if (!root) return;
    root.innerHTML = '';
    if (!socialLinks.length) root.innerHTML = '<p class="social-link-empty">No social links added.</p>';
    socialLinks.forEach((link, index) => {
      const row = document.createElement('div'); row.className = 'social-link-row';
      const icon = document.createElement('span'); icon.className='social-app-icon'; icon.textContent=socialSymbols[link.platform] || '•'; icon.setAttribute('aria-hidden','true');
      const select = document.createElement('select'); select.setAttribute('aria-label','Social app');
      SOCIAL_APPS.forEach(app => { const option=document.createElement('option'); option.value=app; option.textContent=socialLabels[app]; select.appendChild(option); });
      select.value = link.platform; select.addEventListener('change', () => { socialLinks[index].platform=select.value; icon.textContent=socialSymbols[select.value] || '•'; });
      const input=document.createElement('input'); input.type='text'; input.maxLength=40; input.placeholder='Username or handle'; input.setAttribute('aria-label','Social username or handle'); input.value=link.handle;
      input.addEventListener('input',()=>{socialLinks[index].handle=input.value;});
      const remove=document.createElement('button'); remove.type='button'; remove.textContent='Remove'; remove.addEventListener('click',()=>{socialLinks.splice(index,1);renderSocialLinks();});
      row.append(icon,select,input,remove); root.appendChild(row);
    });
  }

  function cleanSocialLinks() {
    return socialLinks.map(link => ({platform:String(link.platform||''),handle:String(link.handle||'').trim().replace(/^@+/, '')})).filter(link => SOCIAL_APPS.includes(link.platform) && link.handle && /^[A-Za-z0-9._-]{1,40}$/.test(link.handle)).slice(0,6);
  }

  async function request(path, options = {}) {
    const response = await fetch(API + path, {
      credentials: 'include',
      ...options
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Request failed (HTTP ' + response.status + ').');
    }
    return data;
  }

  const themeInput = byId('siteThemeColor');
  const themePresets = ['#7657d9','#e53935','#ff7043','#fb8c00','#fdd835','#7cb342','#43a047','#00897b','#00acc1','#1e88e5','#3949ab','#5e35b1','#8e24aa','#d81b60','#ec407a','#ffffff','#9e9e9e','#212121','#795548','#00e5ff'];
  function setSiteTheme(color) {
    if (!/^#[0-9a-f]{6}$/i.test(color || '')) return;
    localStorage.setItem('imv-site-theme', color);
    document.documentElement.style.setProperty('--imv-theme', color);
    if (themeInput) themeInput.value = color;
    document.querySelectorAll('.theme-swatch').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.color === color)));
  }
  function renderThemePresets() {
    const root = byId('themePresets'); if (!root) return;
    root.innerHTML = '';
    themePresets.forEach(color => {
      const button = document.createElement('button'); button.type='button'; button.className='theme-swatch'; button.dataset.color=color; button.style.background=color; button.title=color; button.setAttribute('aria-label','Set theme '+color);
      button.addEventListener('click',()=>setSiteTheme(color)); root.appendChild(button);
    });
  }
  function paintAvatar() {
    const color = byId('avatarColor').value;
    avatar.style.background = /^#[0-9a-f]{6}$/i.test(color) ? color : '#7657d9';
    avatar.innerHTML = '';
    avatar.textContent = (byId('displayName').value.trim() || username || '?')
      .slice(0, 1).toUpperCase();
  }

  async function init() {
    status.textContent = 'Loading your profile...';
    try {
      const me = await request('/api/me');
      if (!me.user) {
        status.textContent = 'You are signed out. Redirecting to log in...';
        window.location.href = 'login.html';
        return;
      }

      username = me.user.username;
      byId('accountUsername').textContent = '@' + username;

      const data = await request('/api/profile');
      const profile = data.profile || {};
      byId('displayName').value = profile.display_name || '';
      byId('description').value = profile.description || '';
      byId('avatarColor').value = profile.avatar_color || '#7657d9';
      savedAvatarConfig = profile.avatar_config || {};
      try { socialLinks = Array.isArray(profile.social_links) ? profile.social_links : JSON.parse(profile.social_links || '[]'); } catch { socialLinks = []; }
      if (!Array.isArray(socialLinks)) socialLinks = [];
      socialLinks = socialLinks.filter(link => link && SOCIAL_APPS.includes(link.platform) && typeof link.handle === 'string').slice(0,6);
      renderSocialLinks();
      paintAvatar();
      status.textContent = 'Profile loaded.';
    } catch (error) {
      status.textContent = 'Could not load your profile: ' + error.message;
      byId('accountUsername').textContent = username ? '@' + username : 'Account could not be loaded';
    }
  }

  if (!form || !status || !avatar) {
    console.error('InfinityMetaVerse account: required page elements are missing.');
    return;
  }

  byId('addSocialLink').addEventListener('click', () => { if (socialLinks.length >= 6) { status.textContent='You can add up to 6 social links.'; return; } socialLinks.push({platform:'instagram',handle:''}); renderSocialLinks(); });
  byId('displayName').addEventListener('input', paintAvatar);
  byId('avatarColor').addEventListener('input', paintAvatar);
  renderThemePresets();
  setSiteTheme(localStorage.getItem('imv-site-theme') || '#7657d9');
  themeInput?.addEventListener('input', () => setSiteTheme(themeInput.value));


  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    status.textContent = 'Saving profile...';
    try {
      await request('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: byId('displayName').value.trim(),
          description: byId('description').value.trim(),
          avatar_color: byId('avatarColor').value,
          avatar_image: null,
          avatar_config: savedAvatarConfig,
          social_links: cleanSocialLinks()
        })
      });
      status.textContent = 'Profile saved!';
      paintAvatar();
    } catch (error) {
      status.textContent = 'Could not save profile: ' + error.message;
    } finally {
      button.disabled = false;
    }
  });

  byId('logoutButton').addEventListener('click', async () => {
    const button = byId('logoutButton');
    button.disabled = true;
    try {
      await request('/api/logout', { method: 'POST' });
      window.location.href = 'index.html';
    } catch (error) {
      status.textContent = 'Could not log out: ' + error.message;
      button.disabled = false;
    }
  });

  init();
})();
