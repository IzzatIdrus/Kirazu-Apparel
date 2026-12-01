/* ==========================================================================
   KIRAZU APPAREL — authentication page
   Simulated sign in / registration with inline error feedback.
   ========================================================================== */

const AUTH_COPY = {
  signin: {
    heading: 'Welcome back',
    sub: 'Sign in to manage the drop, follow orders and check stock.'
  },
  register: {
    heading: 'Join the studio',
    sub: 'Create an account to receive drop alerts and keep your order history in one place.'
  }
};

/* Only ever redirect to pages inside this prototype. */
const SAFE_REDIRECTS = ['dashboard.html', 'orders.html', 'inventory.html', 'cart.html', 'shop.html'];

function nextPage() {
  const requested = new URLSearchParams(location.search).get('next');
  return SAFE_REDIRECTS.includes(requested) ? requested : 'dashboard.html';
}

function showAuthError(message) {
  const box = document.getElementById('auth-error');
  box.textContent = message;
  box.classList.remove('d-none');
}

function clearAuthError() {
  document.getElementById('auth-error').classList.add('d-none');
  document.querySelectorAll('#signin-form .form-control, #register-form .form-control')
    .forEach(field => field.classList.remove('is-invalid'));
}

function switchTab(tab) {
  const isSignin = tab === 'signin';

  document.querySelectorAll('.auth-tab').forEach(button => {
    const active = button.dataset.tab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', active ? 'true' : 'false');
  });

  document.getElementById('signin-form').classList.toggle('d-none', !isSignin);
  document.getElementById('register-form').classList.toggle('d-none', isSignin);
  document.getElementById('auth-heading').textContent = AUTH_COPY[tab].heading;
  document.getElementById('auth-sub').textContent = AUTH_COPY[tab].sub;

  clearAuthError();
}

function markInvalid(ids) {
  ids.forEach(id => {
    const field = document.getElementById(id);
    if (field) field.classList.add('is-invalid');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  /* If someone is already signed in, offer a shortcut instead of hiding the form */
  const session = getSession();
  if (session) {
    const note = document.getElementById('session-note');
    note.className = 'alert-ok';
    note.innerHTML = `You are already signed in as <strong>${escapeHtml(session.email)}</strong>.
      <a href="dashboard.html" class="text-decoration-underline">Open the dashboard</a>.`;
  }

  /* Tabs */
  document.querySelectorAll('.auth-tab').forEach(button => {
    button.addEventListener('click', () => switchTab(button.dataset.tab));
  });

  /* Demo credential fill */
  document.querySelectorAll('[data-email][data-password]').forEach(row => {
    row.addEventListener('click', () => {
      document.getElementById('signin-email').value = row.dataset.email;
      document.getElementById('signin-password').value = row.dataset.password;
      switchTab('signin');
      clearAuthError();
    });
  });

  /* Clear error styling as soon as the user starts typing */
  document.querySelectorAll('#signin-form .form-control, #register-form .form-control').forEach(field => {
    field.addEventListener('input', () => field.classList.remove('is-invalid'));
  });

  document.getElementById('forgot-link').addEventListener('click', () => {
    toast('Password reset is simulated — use the demo accounts below.', 'warn');
  });

  /* ---------- Sign in ---------- */
  document.getElementById('signin-form').addEventListener('submit', event => {
    event.preventDefault();
    clearAuthError();

    const email = document.getElementById('signin-email').value.trim();
    const password = document.getElementById('signin-password').value;

    if (!email && !password) {
      markInvalid(['signin-email', 'signin-password']);
      showAuthError('Please enter your email address and password.');
      return;
    }
    if (!email) {
      markInvalid(['signin-email']);
      showAuthError('Please enter your email address.');
      return;
    }
    if (!password) {
      markInvalid(['signin-password']);
      showAuthError('Please enter your password.');
      return;
    }

    const result = login(email, password);

    if (!result.ok) {
      markInvalid(['signin-email', 'signin-password']);
      showAuthError(result.message);
      return;
    }

    toast('Welcome back, ' + result.user.name.split(' ')[0] + '.');
    setTimeout(() => location.href = nextPage(), 350);
  });

  /* ---------- Register ---------- */
  document.getElementById('register-form').addEventListener('submit', event => {
    event.preventDefault();
    clearAuthError();

    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;
    const terms = document.getElementById('reg-terms').checked;

    const missing = [];
    if (!name) missing.push('reg-name');
    if (!email) missing.push('reg-email');
    if (!password) missing.push('reg-password');
    if (!confirm) missing.push('reg-confirm');

    if (missing.length) {
      markInvalid(missing);
      showAuthError('Please complete every field to create your account.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      markInvalid(['reg-email']);
      showAuthError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      markInvalid(['reg-password']);
      showAuthError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirm) {
      markInvalid(['reg-password', 'reg-confirm']);
      showAuthError('The two passwords do not match.');
      return;
    }

    if (!terms) {
      showAuthError('Please accept the store terms to continue.');
      return;
    }

    const result = register({ name, email, password });

    if (!result.ok) {
      markInvalid(['reg-email']);
      showAuthError(result.message);
      return;
    }

    toast('Account created. Welcome to Kirazu.');
    setTimeout(() => location.href = nextPage(), 350);
  });
});
