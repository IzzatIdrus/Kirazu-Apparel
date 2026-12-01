/* ==========================================================================
   KIRAZU APPAREL — shared layout (navigation, footer, toasts, cart buttons)
   Injected on every page so the menu and footer stay identical everywhere.
   ========================================================================== */

const NAV_PUBLIC = [
  { href: 'index.html', label: 'Home' },
  { href: 'shop.html', label: 'Shop' },
  { href: 'about.html', label: 'About' }
];

const NAV_MANAGER = [
  { href: 'dashboard.html', label: 'Dashboard' },
  { href: 'orders.html', label: 'Orders' },
  { href: 'inventory.html', label: 'Inventory' }
];

function currentPage() {
  return location.pathname.split('/').pop() || 'index.html';
}

function navLink(link, page) {
  const active = page === link.href ? ' active' : '';
  return `<li class="nav-item"><a class="nav-link${active}" href="${link.href}">${link.label}</a></li>`;
}

/* --- navigation ----------------------------------------------------------- */
function renderNav() {
  const mount = document.getElementById('site-nav');
  if (!mount) return;

  const page = currentPage();
  const user = getSession();
  const managerLinks = user ? NAV_MANAGER.map(link => navLink(link, page)).join('') : '';

  const account = user
    ? `<div class="dropdown">
         <button class="btn-account dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
           <span class="avatar">${escapeHtml(user.name.charAt(0).toUpperCase())}</span>
           <span class="account-name">${escapeHtml(user.name.split(' ')[0])}</span>
         </button>
         <ul class="dropdown-menu dropdown-menu-end">
           <li><div class="dropdown-caption">Signed in as<br><strong>${escapeHtml(user.email)}</strong></div></li>
           <li><hr class="dropdown-divider"></li>
           <li><a class="dropdown-item" href="dashboard.html">Dashboard</a></li>
           <li><a class="dropdown-item" href="orders.html">Orders</a></li>
           <li><a class="dropdown-item" href="inventory.html">Inventory</a></li>
           <li><hr class="dropdown-divider"></li>
           <li><button class="dropdown-item" type="button" data-logout>Sign out</button></li>
         </ul>
       </div>`
    : `<a class="btn-outline-ink btn-sm" href="login.html">Sign in</a>`;

  mount.innerHTML = `
    <nav class="navbar navbar-expand-lg site-nav">
      <div class="container">
        <a class="navbar-brand" href="index.html" aria-label="Kirazu Apparel home">
          <span class="brand-word">KIRAZU</span>
          <span class="brand-kanji" aria-hidden="true">絆</span>
        </a>

        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav"
                aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation">
          <span class="toggler-bar"></span><span class="toggler-bar"></span><span class="toggler-bar"></span>
        </button>

        <div class="collapse navbar-collapse" id="mainNav">
          <ul class="navbar-nav mx-auto">
            ${NAV_PUBLIC.map(link => navLink(link, page)).join('')}
            ${managerLinks}
          </ul>
          <div class="nav-actions">
            <a class="cart-link" href="cart.html" aria-label="Shopping bag">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M6 7h12l1.2 13H4.8L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>
              </svg>
              <span class="cart-count" data-cart-count>0</span>
            </a>
            ${account}
          </div>
        </div>
      </div>
    </nav>
  `;
}

/* --- footer --------------------------------------------------------------- */
function renderFooter() {
  const mount = document.getElementById('site-footer');
  if (!mount) return;

  mount.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="navbar-brand" href="index.html">
              <span class="brand-word">KIRAZU</span><span class="brand-kanji">絆</span>
            </a>
            <p class="footer-tagline">“A bond that cannot be cut.”<br>Japanese-aesthetics apparel, drawn and printed in Malaysia.</p>
            <div class="footer-social">
              <a href="https://www.instagram.com/kirazuapparel" target="_blank" rel="noopener">Instagram</a>
              <a href="https://www.tiktok.com/@kirazuapparel" target="_blank" rel="noopener">TikTok</a>
            </div>
          </div>

          <div class="footer-col">
            <h4>Shop</h4>
            <a href="shop.html">All pieces</a>
            <a href="shop.html?category=Tees">Tees</a>
            <a href="shop.html?category=Outerwear">Outerwear</a>
            <a href="shop.html?category=Accessories">Accessories</a>
          </div>

          <div class="footer-col">
            <h4>Store</h4>
            <a href="dashboard.html">Dashboard</a>
            <a href="orders.html">Order list</a>
            <a href="inventory.html">Inventory</a>
            <a href="login.html">Sign in</a>
          </div>

          <div class="footer-col">
            <h4>Contact</h4>
            <a href="tel:+60197621269">+60 19-762 1269</a>
            <a href="mailto:hello@kirazuapparel.com">hello@kirazuapparel.com</a>
            <p class="footer-note">Kota Kinabalu, Malaysia<br>Mon–Fri · 10am–6pm</p>
          </div>
        </div>

        <div class="footer-bottom">
          <p>© 2026 Kirazu Apparel by Daniesh Suffian. All rights reserved.</p>
          <p class="footer-credit">Academic prototype · IMS566 · <span>Prices in MYR</span></p>
        </div>
      </div>
    </footer>
  `;
}

/* --- toast messages ------------------------------------------------------- */
function toast(message, tone) {
  let host = document.getElementById('toast-host');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toast-host';
    host.className = 'toast-host';
    document.body.appendChild(host);
  }

  const el = document.createElement('div');
  el.className = 'toast-msg' + (tone === 'warn' ? ' is-warn' : '');
  el.setAttribute('role', 'status');
  el.textContent = message;
  host.appendChild(el);

  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 300);
  }, 2600);
}

/* --- cart badge ----------------------------------------------------------- */
function refreshCartBadges() {
  const count = cartCount();
  document.querySelectorAll('[data-cart-count]').forEach(el => {
    el.textContent = count;
    el.classList.toggle('is-empty', count === 0);
  });
}

/* --- global interactions -------------------------------------------------- */
function initLayoutEvents() {
  document.addEventListener('click', event => {
    /* size chip selection inside a product card */
    const chip = event.target.closest('.size-chip');
    if (chip && !chip.disabled) {
      const row = chip.parentElement;
      row.querySelectorAll('.size-chip').forEach(btn => btn.classList.remove('is-active'));
      chip.classList.add('is-active');
      return;
    }

    /* add to bag */
    const addBtn = event.target.closest('[data-add]');
    if (addBtn) {
      const card = addBtn.closest('.product-card');
      const activeSize = card ? card.querySelector('.size-chip.is-active') : null;
      const result = addToCart(addBtn.dataset.add, activeSize ? activeSize.dataset.size : null, 1);
      if (result.ok) {
        toast(result.message);
        addBtn.classList.add('is-added');
        setTimeout(() => addBtn.classList.remove('is-added'), 900);
      } else {
        toast(result.message, 'warn');
      }
      return;
    }

    /* sign out */
    if (event.target.closest('[data-logout]')) {
      event.preventDefault();
      logout();
      location.href = 'index.html';
    }
  });

  document.addEventListener('cart:change', refreshCartBadges);

  /* close the mobile menu after choosing a link */
  document.addEventListener('click', event => {
    const link = event.target.closest('.navbar-collapse .nav-link, .navbar-collapse .dropdown-item');
    const collapse = document.getElementById('mainNav');
    if (link && collapse && collapse.classList.contains('show')) {
      bootstrap.Collapse.getOrCreateInstance(collapse).hide();
    }
  });
}

/* --- boot ----------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  renderNav();
  renderFooter();
  refreshCartBadges();
  initLayoutEvents();
});
