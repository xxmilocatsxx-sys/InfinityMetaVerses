(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const byId = id => document.getElementById(id);
  const form = byId('profileForm');
  const status = byId('accountStatus');
  const avatar = byId('accountAvatar');
  let username = '';
  let avatarImage = null;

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

  function paintAvatar() {
    const color = byId('avatarColor').value;
    avatar.style.background = /^#[0-9a-f]{6}$/i.test(color) ? color : '#7657d9';
    avatar.innerHTML = avatarImage ? '<img src="' + avatarImage + '" alt="Profile picture">' : '';
    if (!avatarImage) avatar.textContent = (byId('displayName').value.trim() || username || '?')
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
      avatarImage = profile.avatar_image || null;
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

  byId('displayName').addEventListener('input', paintAvatar);
  byId('avatarColor').addEventListener('input', paintAvatar);
  byId('avatarImage').addEventListener('change', async event => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      status.textContent = 'Choose a JPG, PNG, or WebP image.';
      event.target.value = '';
      return;
    }
    try {
      const image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = reader.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const canvas = document.createElement('canvas');
      canvas.width = 256; canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const scale = Math.max(256 / image.width, 256 / image.height);
      ctx.drawImage(image, (256-image.width*scale)/2, (256-image.height*scale)/2, image.width*scale, image.height*scale);
      let encoded = canvas.toDataURL('image/jpeg', 0.82);
      let quality = 0.72;
      while (encoded.length > 290000 && quality >= 0.35) {
        encoded = canvas.toDataURL('image/jpeg', quality);
        quality -= 0.12;
      }
      if (encoded.length > 300000) throw new Error('That image is too large. Try a smaller picture.');
      avatarImage = encoded;
      paintAvatar();
      status.textContent = 'Picture selected. Save your profile to publish it.';
    } catch (error) {
      status.textContent = error.message || 'Could not read that image.';
      event.target.value = '';
    }
  });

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
          avatar_image: avatarImage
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
