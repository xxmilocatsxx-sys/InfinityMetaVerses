const API = 'https://infinitymetaverse-api.xxmilocatsxx.workers.dev';
const toast = document.getElementById('toast');
let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

const signInButton = document.getElementById('signIn');
const authPanel = document.getElementById('authPanel');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const authTitle = document.getElementById('authTitle');
const authMessage = document.getElementById('authMessage');
const authError = document.getElementById('authError');
const authSwitch = document.getElementById('authSwitch');
let authMode = 'login';

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === 'register';
  loginForm.hidden = registering;
  registerForm.hidden = !registering;
  authTitle.textContent = registering ? 'Create account' : 'Sign in';
  authMessage.textContent = registering ? 'Create your InfinityMetaVerse account.' : 'Sign in to your InfinityMetaVerse account.';
  authSwitch.innerHTML = registering
    ? 'Already have an account? <button type="button" data-auth-mode="login">Sign in</button>'
    : 'New here? <button type="button" data-auth-mode="register">Create an account</button>';
  authError.textContent = '';
}

function openAuth(mode = 'login') {
  setAuthMode(mode);
  authPanel.hidden = false;
  document.body.classList.add('auth-open');
}
function closeAuth() {
  authPanel.hidden = true;
  document.body.classList.remove('auth-open');
}

document.addEventListener('click', event => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('#signIn')) {
    openAuth('login');
    return;
  }
  const modeButton = target.closest('[data-auth-mode]');
  if (modeButton) {
    setAuthMode(modeButton.dataset.authMode);
    return;
  }
  if (target.closest('#closeAuth')) {
    closeAuth();
    return;
  }
  if (target === authPanel) closeAuth();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeAuth();
});

async function apiRequest(path, body) {
  const response = await fetch(API + path, {
    method: body ? 'POST' : 'GET',
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || data.message || 'Something went wrong. Please try again.');
  return data;
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = loginForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  authError.textContent = '';
  const form = new FormData(loginForm);
  try {
    const data = await apiRequest('/api/login', { identifier: form.get('identifier'), password: form.get('password') });
    closeAuth();
    showToast(data.user?.username ? 'Welcome back, ' + data.user.username + '!' : 'Signed in successfully!');
    signInButton.textContent = data.user?.username || 'Account';
  } catch (error) {
    authError.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

registerForm.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = registerForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  authError.textContent = '';
  const form = new FormData(registerForm);
  try {
    const data = await apiRequest('/api/register', { username: form.get('username'), password: form.get('password') });
    closeAuth();
    showToast(data.user?.username ? 'Welcome to InfinityMetaVerse, ' + data.user.username + '!' : 'Account created successfully!');
    signInButton.textContent = data.user?.username || 'Account';
  } catch (error) {
    authError.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

apiRequest('/api/me').then(data => {
  if (data.user?.username) signInButton.textContent = data.user.username;
}).catch(() => {});

const search = document.getElementById('search');
const cards = [...document.querySelectorAll('.game-card')];
const filters = [...document.querySelectorAll('.filter')];
let activeFilter = 'all';
function updateCards() {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const matchesCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
    const matchesSearch = card.textContent.toLowerCase().includes(query);
    const show = matchesCategory && matchesSearch;
    card.hidden = !show;
    if (show) visible++;
  });
  document.getElementById('emptyState').hidden = visible !== 0;
}
search.addEventListener('input', updateCards);
filters.forEach(button => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  filters.forEach(item => item.classList.toggle('active', item === button));
  updateCards();
}));
