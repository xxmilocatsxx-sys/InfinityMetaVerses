(() => {
  'use strict';
  const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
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
  const page = document.body.dataset.authPage;
  const isAuthPage = page === 'login' || page === 'register';

  // Guests must sign in before entering the platform. Keep their requested page
  // so they can continue there after a successful login.
  if (!isAuthPage) {
    fetch(API + '/api/me', { credentials: 'include' })
      .then(async response => {
        const data = await response.json().catch(() => ({}));
        if (response.status === 401 || response.status === 403 ||
            !response.ok || !data.user || !data.user.username) {
          const next = window.location.pathname + window.location.search + window.location.hash;
          window.location.replace('login.html?next=' + encodeURIComponent(next));
          return;
        }
        if (document.body.dataset.testerOnly === 'true' &&
            Number(data.user.is_admin) !== 1 && Number(data.user.is_tester) !== 1) {
          document.body.innerHTML = '<main style="max-width:620px;margin:12vh auto;padding:28px;font-family:Arial,sans-serif;text-align:center"><h1>Tester access only</h1><p>Discovery is currently available to InfinityMetaVerse Testers and Administrators during testing.</p><a href="players.html">Back to Players</a></main>';
        }
      })
      .catch(error => {
        console.error('InfinityMetaVerse access check:', error);
        const next = window.location.pathname + window.location.search + window.location.hash;
        window.location.replace('login.html?next=' + encodeURIComponent(next));
      });
  }


  function isValidUsername(value) {
    return value.length >= 3 && value.length <= 20 && /^[A-Za-z0-9_]+$/.test(value) && (value.match(/_/g) || []).length <= 1;
  }

  if (page === 'register') {
    const usernameInput = document.querySelector('#registerForm input[name="username"]');
    let checkTimer;
    let lastChecked = '';
    if (usernameInput) {
      const message = document.createElement('p');
      message.id = 'usernameAvailability';
      message.setAttribute('role', 'status');
      message.style.cssText = 'min-height:20px;margin:6px 0 12px;font-size:13px;color:#a8adc0';
      usernameInput.insertAdjacentElement('afterend', message);
      usernameInput.addEventListener('input', () => {
        clearTimeout(checkTimer);
        const value = usernameInput.value.trim();
        lastChecked = '';
        message.textContent = '';
        message.style.color = '#a8adc0';
        if (!isValidUsername(value)) {
          message.textContent = 'Use 3–20 letters or numbers, with no more than one underscore. Symbols are not allowed.';
          message.style.color = '#e06b6b';
          return;
        }
        message.textContent = 'Checking username...';
        checkTimer = setTimeout(async () => {
          try {
            const response = await fetch(API + '/api/username-availability?username=' + encodeURIComponent(value));
            const result = await response.json();
            if (usernameInput.value.trim() !== value) return;
            lastChecked = value;
            message.textContent = result.message || (result.available ? 'Username is available' : 'Username taken by players');
            message.style.color = result.available ? '#29b879' : '#e06b6b';
          } catch {
            message.textContent = 'Could not check username right now.';
            message.style.color = '#d7a64c';
          }
        }, 350);
      });
    }
  }

  if (page === 'login' || page === 'register') {
    const form = document.getElementById(page === 'login' ? 'loginForm' : 'registerForm');
    const error = document.getElementById('authError');
    if (form && error) {
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (page === 'register') {
          const usernameInput = form.querySelector('input[name="username"]');
          const username = String(usernameInput?.value || '').trim();
          if (!isValidUsername(username)) {
            error.textContent = 'Username must be 3–20 characters, using letters and numbers with at most one underscore. Symbols are not allowed.';
            usernameInput?.focus();
            return;
          }
        }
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
    const balanceLink = document.getElementById('infBuxBalance');
    if (balanceLink) balanceLink.hidden = true;
    signInLinks.forEach(link => {
      link.textContent = 'Log in';
      link.href = 'login.html';
      link.removeAttribute('aria-label');
      link.removeAttribute('aria-disabled');
    });
  }

  function applyAccountTheme(color) {
    if (!/^#[0-9a-f]{6}$/i.test(String(color || ''))) return;
    const theme = String(color).toLowerCase();
    const channels = theme.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
    const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4));
    const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
    const text = luminance < 0.42 ? '#ffffff' : '#18202b';
    const surface = luminance < 0.42 ? 'color-mix(in srgb, #101522 88%, ' + theme + ')' : 'color-mix(in srgb, #ffffff 88%, ' + theme + ')';
    const softText = luminance < 0.42 ? '#eef2fb' : '#263244';
    let style = document.getElementById('imv-account-theme');
    if (!style) {
      style = document.createElement('style');
      style.id = 'imv-account-theme';
      document.head.appendChild(style);
    }
    // The theme is applied locally in this signed-in viewer's browser only.
    // It is never written to a shared stylesheet or broadcast to other players.
    style.textContent = `
      :root{--imv-theme:${theme};--imv-theme-text:${text};--imv-theme-soft-text:${softText};--imv-theme-surface:${surface};--purple:${theme};--cyan:${theme};--imv-theme-soft:color-mix(in srgb,${theme} 18%,transparent);--imv-theme-border:color-mix(in srgb,${theme} 58%,transparent)}
      html,body{background:${theme}!important;color:${text}!important}
      body{background-image:linear-gradient(135deg,color-mix(in srgb,${theme} 92%,#000),${theme})!important}
      body :where(h1,h2,h3,h4,h5,h6,p,span,label,small,strong,b,li,dt,dd,legend,figcaption){color:var(--imv-theme-text)}
      body :where(a){color:var(--imv-theme-text)}
      body :where(.welcome-sub,.section-sub,.muted,.avatar-help,.account-status,.premium-foot,.home-empty,.home-loading,.card-info p,.feature p,.plan p,.social-link-note){color:var(--imv-theme-soft-text)!important}
      .topbar,.sidebar,.account-card,.profile-card,.player-card,.community-card,.community-panel,.chat-panel,.plan,.feature,.game-card,.settings-menu,.auth-card,.sidebar-note,.modal,.panel,.card{background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      .topbar{border-bottom-color:var(--imv-theme-border)!important;box-shadow:0 1px 0 var(--imv-theme-soft)}
      .sidebar{border-right-color:var(--imv-theme-border)!important}
      .brand-mark,.create-link,.home-section-heading>a,.home-section-heading a,.eyebrow{color:var(--imv-theme-text)!important}
      .side-link{color:var(--imv-theme-text)!important}
      .side-link:hover,.side-link.selected{background:${theme}!important;color:#fff!important;box-shadow:inset 3px 0 color-mix(in srgb,${theme} 65%,#000)!important}
      .button,.back-top,.social-add,.filter.active,.settings-button[aria-expanded="true"],button.primary,.auth-submit{background:${theme}!important;background-image:none!important;border-color:${theme}!important;color:#fff!important}
      .button *,.back-top *,.social-add *,.filter.active *{color:#fff!important}
      input,textarea,select{background:color-mix(in srgb,var(--imv-theme-surface) 82%,#000)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      input::placeholder,textarea::placeholder{color:var(--imv-theme-soft-text)!important;opacity:.75}
      .filter{background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      .filter.active{box-shadow:0 2px 10px var(--imv-theme-soft)}
      .game-card:hover,.feature:hover{border-color:${theme}!important}
      input:focus,textarea:focus,select:focus{outline-color:${theme}!important;border-color:${theme}!important}
      .home-section-heading h2,.section-heading h2{text-decoration-color:${theme}!important}
      .premium-logo{border-color:${theme}!important}
      .topbar .button,.button:hover,.back-top:hover,.social-add:hover,.filter.active:hover{color:#fff!important;filter:brightness(1.06)}
      /* Apply the saved Premium account theme to the rebuilt Home page too. */
      html:has(body.home-rebuild),body.home-rebuild{background:${theme}!important;background-image:linear-gradient(135deg,color-mix(in srgb,${theme} 92%,#000),${theme})!important;color:${text}!important;color-scheme:${luminance < 0.42 ? 'dark' : 'light'}}
      body.home-rebuild .topbar,body.home-rebuild .mobile-bottom-nav,body.home-rebuild .settings-menu{background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      body.home-rebuild .top-search,body.home-rebuild .add-friend-icon,body.home-rebuild .home-game-art,body.home-rebuild .nav-avatar{background:color-mix(in srgb,var(--imv-theme-surface) 82%,${theme})!important;border-color:var(--imv-theme-border)!important}
      body.home-rebuild :where(.brand,.header-icon,.own-displayname,.home-section-heading h2,.home-section-heading>a,.friend-card,.add-friend-card,.friend-name,.home-game-info strong,.home-game-info span,.home-loading,.home-empty,.home-footer,.mobile-bottom-nav a,.settings-menu a,.settings-menu button,.top-search input){color:var(--imv-theme-text)!important}
      body.home-rebuild .home-game-card{background:transparent!important;border-color:var(--imv-theme-border)!important}
      body.home-rebuild .presence-dot{border-color:${theme}!important}
      body.home-rebuild .settings-button{color:var(--imv-theme-text)!important}
      body.home-rebuild .back-top{background:${theme}!important;color:#fff!important}
      /* Unify white/light sections across Search and the rest of the site with this account's Premium theme. */
      body :where(.players-wrap,.players-head,.players-grid,.player-card,.player-empty,.player-profile,.player-avatar-showcase,.player-collection-panel,.profile-big-badges,.profile-big-badge,.profile-communities,.profile-community-list a,.profile-more-content,.badge-date-panel,.players-search input,.players-search button,.search-players-page .players-wrap,.search-players-page .player-card,.search-players-page .players-search input,.search-players-page .players-search .button,.social-wrap,.social-panel,.social-player,.community-wrap,.community-form,.community-card,.community-empty,.catalog-wrap,.catalog-item,.catalog-art,.catalog-tabs button,.avatar-marketplace,.avatar-market-item,.avatar-market-art,.avatar-page-tabs button,.market-filters button,.market-head strong,.market-status,.market-pagination,.account-wrap,.social-link-editor,.social-link-row,.social-link-row input,.social-link-row select,.social-link-row button,.games-wrap,.game-grid,.game-card,.game-panel,.achievement-card,.achievement-grid,.premium-wrap,.premium-card,.premium-plan,.settings-panel,.modal,.toast){background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      body :where(.players-wrap h1,.players-wrap h2,.players-wrap h3,.players-wrap strong,.players-wrap label,.players-wrap p,.players-wrap span,.community-wrap h1,.community-wrap h2,.community-wrap h3,.community-wrap label,.community-wrap p,.community-wrap span,.catalog-wrap h1,.catalog-wrap h2,.catalog-wrap h3,.catalog-wrap p,.catalog-wrap span,.social-wrap h1,.social-wrap h2,.social-wrap p,.social-wrap span,.account-wrap h1,.account-wrap h2,.account-wrap h3,.account-wrap label,.account-wrap p,.account-wrap span){color:var(--imv-theme-text)!important}
      body :where(.welcome-sub,.community-note,.community-meta,.community-msg,.players-status,.players-search input::placeholder,.player-meta>span,.player-empty,.catalog-status,.market-status,.social-link-note,.social-link-empty,.avatar-help,.account-status,.social-message,.profile-community-list span,.profile-more-content p){color:var(--imv-theme-soft-text)!important}
      body :where(.back-link,.social-back,.search-players-page .back-link,.profile-community-list a,.market-top-button){color:var(--imv-theme-text)!important}
      body :where(.players-search input,.community-form input,.community-form textarea,.social-link-row input,.social-link-row select,.account-card input,.account-card textarea,.catalog-search,.search-players-page input){background:color-mix(in srgb,var(--imv-theme-surface) 82%,#000)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      body :where(.community-actions .secondary,.avatar-page-tabs button,.market-filters button,.catalog-tabs button,.profile-more summary,.profile-social-icon,.button-secondary){background:var(--imv-theme-soft)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      body :where(.community-actions button,.players-search .button,.search-players-page .players-search .button,.social-add,.catalog-tabs button.active,.avatar-page-tabs button.active,.market-filters button.active){background:${theme}!important;color:#fff!important;border-color:${theme}!important}
      body :where(.home-rebuild .home-player,.home-rebuild .home-section,.home-rebuild .home-footer,.home-rebuild .home-game-card){background:transparent!important}
      /* The Home page's own My Profile strip must use the signed-in Premium theme too. */
      body.home-rebuild .home-player{background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border:1px solid var(--imv-theme-border)!important;box-shadow:0 2px 8px var(--imv-theme-soft)!important;border-radius:12px!important}
      body.home-rebuild .own-player-info,body.home-rebuild .displayname-line{color:var(--imv-theme-text)!important}
      body.home-rebuild .own-displayname,body.home-rebuild .own-username{color:var(--imv-theme-text)!important}
      body.home-rebuild .own-headshot .headshot{background:var(--imv-theme-soft)!important;color:var(--imv-theme-text)!important;border:1px solid var(--imv-theme-border)!important}
      body.home-rebuild .own-headshot .presence-dot{border-color:var(--imv-theme-surface)!important}
      body.home-rebuild .name-badges{color:var(--imv-theme-text)!important}
      body.home-rebuild .mobile-bottom-nav{background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      body.home-rebuild .mobile-bottom-nav a,body.home-rebuild .mobile-bottom-nav a.active{color:var(--imv-theme-text)!important}
      body.home-rebuild .nav-avatar{background:var(--imv-theme-soft)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      /* Player profile surfaces follow this viewer's saved Premium theme. */
      .player-profile,.player-profile .player-avatar-showcase,.player-profile .player-collection-panel,.player-profile .profile-big-badges,.player-profile .profile-communities,.player-profile .profile-more-content,.player-profile .profile-big-badge,.player-profile .badge-date-panel{background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      .player-profile :where(h2,h3,p,strong,span,small,label,li,a,summary){color:var(--imv-theme-text)!important}
      .player-profile .profile-more summary,.player-profile .profile-big-badge:hover,.player-profile .profile-big-badge[aria-pressed="true"]{background:var(--imv-theme-soft)!important;border-color:var(--imv-theme-border)!important}
      .player-profile .social-counts,.player-profile .social-counts a,.player-profile .join-date,.player-profile .profile-about-row p,.player-profile .profile-more-content p,.player-profile .profile-community-list span{color:var(--imv-theme-soft-text)!important}
      .player-profile .social-counts strong{color:var(--imv-theme-text)!important}
      .player-profile .player-menu summary,.player-profile .player-menu-panel{background:var(--imv-theme-surface)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
      .player-profile .player-menu-panel button{color:var(--imv-theme-text)!important}
      .player-profile .player-menu-panel button:hover{background:var(--imv-theme-soft)!important}
      .player-profile .profile-social-icon,.player-profile .social-actions .button-secondary{background:var(--imv-theme-soft)!important;color:var(--imv-theme-text)!important;border-color:var(--imv-theme-border)!important}
    `;
  }
  window.IMVApplyAccountTheme = applyAccountTheme;

  async function showSignedIn(username) {
    signInLinks.forEach(link => {
      link.textContent = 'Log out';
      link.href = '#logout';
      link.setAttribute('aria-label', 'Log out ' + username);
      link.removeAttribute('aria-disabled');
    });
    const balanceLink = document.getElementById('infBuxBalance');
    const balanceAmount = document.getElementById('infBuxAmount');
    if (balanceLink && balanceAmount) {
      balanceLink.hidden = false;
      balanceAmount.textContent = '…';
      try {
        const response = await fetch(API + '/api/wallet', { credentials: 'include' });
        const wallet = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(wallet.error || 'Could not load balance.');
        balanceAmount.textContent = formatInfBux(wallet.balance || 0);
        balanceLink.setAttribute('aria-label', 'Your balance: ' + balanceAmount.textContent + ' InfBux');
      } catch (error) {
        balanceAmount.textContent = '—';
        console.error('InfinityMetaVerse wallet:', error);
      }
    }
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
        window.location.replace('login.html');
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
  // Load the signed-in account's own theme on each page; it is never shared with other viewers.
  // Keep the page hidden until the saved account theme has been checked/applied.
  // The tiny head bootstrap prevents a flash of the default unthemed page.
  let themeRevealTimer = setTimeout(() => {
    document.documentElement.classList.remove('imv-theme-pending');
  }, 5000);

  fetch(API + '/api/me', { credentials: 'include' })
    .then(r => r.json())
    .then(data => {
      if (!data.user || Number(data.user.is_premium) !== 1) return;
      return fetch(API + '/api/profile', { credentials: 'include' })
        .then(r => r.json())
        .then(profileData => {
          if (profileData.profile && profileData.profile.theme_color) applyAccountTheme(profileData.profile.theme_color);
        });
    })
    .catch(() => {})
    .finally(() => {
      clearTimeout(themeRevealTimer);
      document.documentElement.classList.remove('imv-theme-pending');
    });

})();
