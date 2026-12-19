(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
  const page = document.body.dataset.authPage;
  const isAuthPage = page === 'login' || page === 'register';

  // Guests must sign in before entering the platform. Keep their requested page
  // so they can continue there after a successful login.
  if (!isAuthPage) {
    fetch(API + '/api/me', { credentials: 'include' })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Could not check sign-in status.');
        if (!data.user || !data.user.username) {
          const next = window.location.pathname + window.location.search + window.location.hash;
          window.location.replace('login.html?next=' + encodeURIComponent(next));
        }
      })
      .catch(error => {
        console.error('InfinityMetaVerse access check:', error);
      });
  }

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
          const requested = new URLSearchParams(window.location.search).get('next');
          const safeNext = requested && requested.startsWith('/') && !requested.startsWith('//') &&
            !requested.includes('\\\\') ? requested : 'index.html';
          window.location.href = safeNext;
        } catch (err) {
          error.textContent = err.message || 'Something went wrong. Please try again.';
        } finally {
          button.disabled = false;
        }
      });
    }
  }

  // Keep every page's header in sync with the same server-side session.
  const signInLinks = Array.from(document.querySelectorAll(
    '#signIn, header a[href="login.html"]'
  ));

  function showSignedOut() {
    signInLinks.forEach(link => {
      link.textContent = 'Log in';
      link.href = 'login.html';
      link.removeAttribute('aria-label');
      link.removeAttribute('aria-disabled');
    });
  }

  function showSignedIn(username) {
    signInLinks.forEach(link => {
      link.textContent = 'Log out';
      link.href = '#logout';
      link.setAttribute('aria-label', 'Log out ' + username);
      link.removeAttribute('aria-disabled');
    });
  }

  signInLinks.forEach(link => {
    link.addEventListener('click', async event => {
      if (link.getAttribute('href') !== '#logout') return;
      event.preventDefault();
      signInLinks.forEach(item => {
        item.textContent = 'Logging out...';
        item.setAttribute('aria-disabled', 'true');
      });
      try {
        const response = await fetch(API + '/api/logout', {
          method: 'POST',
          credentials: 'include'
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Could not log out.');
        showSignedOut();
      } catch (error) {
        signInLinks.forEach(item => {
          item.textContent = 'Log out';
          item.removeAttribute('aria-disabled');
        });
        console.error('InfinityMetaVerse logout:', error);
        window.alert('Could not log out: ' + error.message);
      }
    });
  });

  if (signInLinks.length) {
    fetch(API + '/api/me', { credentials: 'include' })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || 'Could not check sign-in status.');
        if (data.user && data.user.username) showSignedIn(data.user.username);
        else showSignedOut();
      })
      .catch(error => {
        // Do not falsely log the user out when the session check has a network error.
        console.error('InfinityMetaVerse session check:', error);
      });
  }
})();
