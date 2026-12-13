(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const page = document.body.dataset.authPage;
  if (page === 'login' || page === 'register') {
    const form = document.getElementById(page === 'login' ? 'loginForm' : 'registerForm');
    const error = document.getElementById('authError');
    if (!form || !error) return;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;
      error.textContent = '';
      const values = new FormData(form);
      const payload = page === 'login'
        ? { identifier: values.get('identifier'), password: values.get('password') }
        : { username: values.get('username'), password: values.get('password') };
      try {
        const response = await fetch(API + (page === 'login' ? '/api/login' : '/api/register'), {
          method: 'POST', credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || data.message || 'Please try again.');
        form.reset();
        window.location.href = 'index.html';
      } catch (err) {
        error.textContent = err.message || 'Something went wrong. Please try again.';
      } finally {
        button.disabled = false;
      }
    });
    return;
  }
})();
(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const byId = id => document.getElementById(id);
  const panel = byId('authPanel');
  const loginForm = byId('loginForm');
  const registerForm = byId('registerForm');
  const title = byId('authTitle');
  const message = byId('authMessage');
  const switchArea = byId('authSwitch');
  const errorArea = byId('authError');
  const signIn = byId('signIn');
  const toast = byId('toast');

  function notify(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add('show');
    window.setTimeout(() => toast.classList.remove('show'), 2600);
  }
  function setMode(mode) {
    const registering = mode === 'register';
    loginForm.hidden = registering;
    registerForm.hidden = !registering;
    title.textContent = registering ? 'Create account' : 'Sign in';
    message.textContent = registering ? 'Create your InfinityMetaVerse account.' : 'Sign in to your InfinityMetaVerse account.';
    switchArea.innerHTML = registering
      ? 'Already have an account? <button type="button" data-auth-mode="login">Sign in</button>'
      : 'New here? <button type="button" data-auth-mode="register">Create an account</button>';
    errorArea.textContent = '';
  }
  function open(mode) {
    setMode(mode || 'login');
    panel.hidden = false;
    document.body.classList.add('auth-open');
  }
  function close() {
    panel.hidden = true;
    document.body.classList.remove('auth-open');
  }
  async function request(path, payload) {
    const response = await fetch(API + path, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || data.message || 'Request failed. Please try again.');
    return data;
  }
  async function submit(form, path, makePayload, successText) {
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    errorArea.textContent = '';
    try {
      const data = await request(path, makePayload(new FormData(form)));
      close();
      const username = data.user && data.user.username;
      signIn.textContent = username || 'Account';
      notify(username ? successText(username) : 'Success!');
      form.reset();
    } catch (error) {
      errorArea.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  if (!panel || !loginForm || !registerForm || !signIn || !switchArea) {
    console.error('InfinityMetaVerse auth: required page elements are missing.');
    return;
  }

  signIn.addEventListener('click', () => open('login'));
  switchArea.addEventListener('click', event => {
    const button = event.target.closest('[data-auth-mode]');
    if (button) setMode(button.dataset.authMode);
  });
  byId('closeAuth').addEventListener('click', close);
  panel.addEventListener('click', event => { if (event.target === panel) close(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });

  loginForm.addEventListener('submit', event => {
    event.preventDefault();
    submit(loginForm, '/api/login', form => ({
      identifier: form.get('identifier'),
      password: form.get('password')
    }), username => 'Welcome back, ' + username + '!');
  });
  registerForm.addEventListener('submit', event => {
    event.preventDefault();
    submit(registerForm, '/api/register', form => ({
      username: form.get('username'),
      password: form.get('password')
    }), username => 'Welcome to InfinityMetaVerse, ' + username + '!');
  });

  fetch(API + '/api/me', { credentials: 'include' })
    .then(response => response.ok ? response.json() : null)
    .then(data => { if (data && data.user && data.user.username) signIn.textContent = data.user.username; })
    .catch(() => {});
  window.IMVAuth = { open, close, setMode };
})();
