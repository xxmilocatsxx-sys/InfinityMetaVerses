(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const page = document.body.dataset.authPage;

  if (page === 'login' || page === 'register') {
    const form = document.getElementById(page === 'login' ? 'loginForm' : 'registerForm');
    const error = document.getElementById('authError');
    if (form && error) {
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
            method: 'POST',
            credentials: 'include',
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
    }
  }

  // Update the homepage navigation based on the real server session.
  const signIn = document.getElementById('signIn');
  if (!signIn) return;

  function showSignedOut() {
    signIn.textContent = 'Log in';
    signIn.href = 'login.html';
    signIn.removeAttribute('aria-label');
  }

  function showSignedIn(username) {
    signIn.textContent = 'Log out';
    signIn.href = '#logout';
    signIn.setAttribute('aria-label', 'Log out ' + username);
  }

  signIn.addEventListener('click', async event => {
    if (signIn.getAttribute('href') !== '#logout') return;
    event.preventDefault();
    signIn.textContent = 'Logging out...';
    signIn.setAttribute('aria-disabled', 'true');
    try {
      const response = await fetch(API + '/api/logout', {
        method: 'POST',
        credentials: 'include'
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not log out.');
      showSignedOut();
    } catch (error) {
      signIn.textContent = 'Log out';
      signIn.removeAttribute('aria-disabled');
      console.error('InfinityMetaVerse logout:', error);
      window.alert('Could not log out: ' + error.message);
    }
  });

  fetch(API + '/api/me', { credentials: 'include' })
    .then(async response => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'Could not check sign-in status.');
      if (data.user && data.user.username) showSignedIn(data.user.username);
      else showSignedOut();
    })
    .catch(error => {
      console.error('InfinityMetaVerse session check:', error);
      showSignedOut();
    });
})();
