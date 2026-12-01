/* ==========================================================================
   KIRAZU APPAREL — data layer
   --------------------------------------------------------------------------
   A single place for the product catalogue, demo order history, cart logic
   and the simulated authentication used across every page.

   The site is a front-end prototype (no server), so state is kept in
   localStorage. "Authentication" is simulated with hard-coded demo accounts
   plus any accounts registered in this browser.
   ========================================================================== */

/* --- localStorage keys ---------------------------------------------------- */
const KZ_KEYS = {
  cart:    'kirazu.cart',
  session: 'kirazu.session',
  users:   'kirazu.users',
  orders:  'kirazu.orders',
  stock:   'kirazu.stock'
};

/* --- tiny storage helpers (safe if storage is blocked) -------------------- */
const KZ = {
  read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* storage full or disabled — prototype keeps running */
    }
  }
};

/* --- catalogue ------------------------------------------------------------ */
const PRODUCTS = [
  {
    id: 'KRZ-K01', name: 'Oversized Katana White Tee', category: 'Tees',
    price: 99, stock: 42, colour: 'Plain White', sold: 26, badge: 'Best seller',
    image: 'assets/Katana White Back (1).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · Black and Grey Katana print',
    description: 'Our signature drop. A heavyweight oversized tee screen-printed with a katana down the middle.'
  },
  {
    id: 'KRZ-N01', name: 'Oversized Ninja White Tee', category: 'Tees',
    price: 99, stock: 34, colour: 'Plain White', sold: 142, badge: '',
    image: 'assets/Ninja White Back (3).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · Red and Black Ninja print',
    description: 'The everyday white tee, cut boxy and dropped shoulder. A ninja on the back printed in a soft black.'
  },
  {
    id: 'KRZ-K02', name: 'Oversized Katana Black Tee', category: 'Tees',
    price: 99, stock: 28, colour: 'Plain Black', sold: 98, badge: 'Best seller',
    image: 'assets/Katana Black Back (1).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · White and Grey Katana print',
    description: 'The same heavyweight body in an undyed bone tone.'
  },

  {
    id: 'KRZ-N02', name: 'Oversized Ninja Black Tee', category: 'Tees',
    price: 99, stock: 24, colour: 'Plain Black', sold: 73, badge: '',
    image: 'assets/Ninja Black Back (1).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · White and Red Ninja print',
    description: 'The everyday black tee, cut boxy and dropped shoulder. A ninja on the back printed in a soft white.'
  }
];

const CATEGORIES = ['All', ...new Set(PRODUCTS.map(p => p.category))];
const SHIPPING_FLAT = 8;
const FREE_SHIPPING_FROM = 150;

/* --- demo accounts (simulated authentication) ----------------------------- */
const DEMO_USERS = [
  { name: 'Daniesh Suffian', email: 'admin@kirazu.com', password: 'kirazu123', role: 'Owner' },
  { name: 'Amira Zulkifli', email: 'staff@kirazu.com', password: 'staff123', role: 'Store Manager' }
];

/* --- formatting ----------------------------------------------------------- */
function money(value) {
  return 'RM ' + Number(value || 0).toLocaleString('en-MY', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

function formatDate(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-MY', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* --- products & stock ----------------------------------------------------- */
function productById(id) {
  return PRODUCTS.find(p => p.id === id) || null;
}

/** Current stock, including any restock adjustments saved in this browser. */
function stockOf(product) {
  const overrides = KZ.read(KZ_KEYS.stock, {});
  return Object.prototype.hasOwnProperty.call(overrides, product.id) ? overrides[product.id] : product.stock;
}

function setStock(id, value) {
  const overrides = KZ.read(KZ_KEYS.stock, {});
  overrides[id] = Math.max(0, Number(value) || 0);
  KZ.write(KZ_KEYS.stock, overrides);
}

function stockStatus(qty) {
  if (qty <= 0) return { label: 'Out of stock', tone: 'out' };
  if (qty <= 10) return { label: 'Low stock', tone: 'low' };
  return { label: 'In stock', tone: 'in' };
}

/* --- cart ----------------------------------------------------------------- */
function getCart() {
  return KZ.read(KZ_KEYS.cart, []);
}

function saveCart(items) {
  KZ.write(KZ_KEYS.cart, items);
  document.dispatchEvent(new CustomEvent('cart:change'));
}

/** Add a product, merging with an existing line that has the same size. */
function addToCart(id, size, qty) {
  const product = productById(id);
  if (!product) return { ok: false, message: 'Product not found.' };

  const quantity = Math.max(1, Number(qty) || 1);
  const cart = getCart();
  const chosenSize = size || product.sizes[Math.min(1, product.sizes.length - 1)];
  const line = cart.find(item => item.id === id && item.size === chosenSize);

  if (line) {
    line.qty += quantity;
  } else {
    cart.push({ id: id, size: chosenSize, qty: quantity });
  }

  saveCart(cart);
  return { ok: true, message: product.name + ' added to your bag.' };
}

function updateCartQty(index, qty) {
  const cart = getCart();
  if (!cart[index]) return;
  const next = Math.max(1, Number(qty) || 1);
  cart[index].qty = next;
  saveCart(cart);
}

function removeCartLine(index) {
  const cart = getCart();
  cart.splice(index, 1);
  saveCart(cart);
}

function cartCount() {
  return getCart().reduce((sum, item) => sum + item.qty, 0);
}

/** Cart lines joined with product details, ignoring any deleted products. */
function cartDetailed() {
  return getCart().map((item, index) => {
    const product = productById(item.id);
    return product ? {
      index: index, qty: item.qty, size: item.size, product: product,
      lineTotal: product.price * item.qty
    } : null;
  }).filter(Boolean);
}

function cartSubtotal() {
  return cartDetailed().reduce((sum, line) => sum + line.lineTotal, 0);
}

function shippingFor(subtotal) {
  if (subtotal === 0) return 0;
  return subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FLAT;
}

/* --- orders --------------------------------------------------------------- */
/* Seeded month by month so the dashboard charts have a meaningful history. */
function seedOrders() {
  const rows = [
    { id: 'KRZ-1001', date: '2026-06-04', customer: 'Nur Aisyah Rahman', email: 'aisyah@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-T01', size: 'M', qty: 2 }, { id: 'KRZ-C01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1002', date: '2026-06-17', customer: 'Faiz Harun', email: 'faiz@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-T02', size: 'L', qty: 1 }] },
    { id: 'KRZ-1003', date: '2026-07-02', customer: 'Mei Ling Tan', email: 'meiling@example.com', channel: 'Website', status: 'Delivered', items: [{ id: 'KRZ-H01', size: 'M', qty: 1 }, { id: 'KRZ-A01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1004', date: '2026-07-11', customer: 'Arif Zainal', email: 'arif@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-B01', size: 'L', qty: 1 }] },
    { id: 'KRZ-1005', date: '2026-07-26', customer: 'Hannah Lim', email: 'hannah@example.com', channel: 'Website', status: 'Cancelled', items: [{ id: 'KRZ-T03', size: 'S', qty: 1 }] },
    { id: 'KRZ-1006', date: '2026-08-03', customer: 'Syafiq Azman', email: 'syafiq@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-T01', size: 'L', qty: 1 }, { id: 'KRZ-T02', size: 'M', qty: 1 }] },
    { id: 'KRZ-1007', date: '2026-08-09', customer: 'Priya Nair', email: 'priya@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-H01', size: 'L', qty: 2 }] },
    { id: 'KRZ-1008', date: '2026-08-21', customer: 'Amirul Hakim', email: 'amirul@example.com', channel: 'Website', status: 'Delivered', items: [{ id: 'KRZ-C01', size: 'One size', qty: 2 }, { id: 'KRZ-A01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1009', date: '2026-09-02', customer: 'Devi Shankar', email: 'devi@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-T01', size: 'M', qty: 3 }] },
    { id: 'KRZ-1010', date: '2026-09-14', customer: 'Khairul Anwar', email: 'khairul@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-B01', size: 'M', qty: 1 }, { id: 'KRZ-C01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1011', date: '2026-09-27', customer: 'Jia Hui Wong', email: 'jiahui@example.com', channel: 'Website', status: 'Delivered', items: [{ id: 'KRZ-H01', size: 'M', qty: 1 }] },
    { id: 'KRZ-1012', date: '2026-10-05', customer: 'Nadia Rosli', email: 'nadia@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-T02', size: 'S', qty: 2 }, { id: 'KRZ-A01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1013', date: '2026-10-18', customer: 'Iskandar Yusof', email: 'iskandar@example.com', channel: 'Website', status: 'Shipped', items: [{ id: 'KRZ-B01', size: 'XL', qty: 1 }, { id: 'KRZ-T01', size: 'XL', qty: 1 }] },
    { id: 'KRZ-1014', date: '2026-10-29', customer: 'Sofia Hashim', email: 'sofia@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-T01', size: 'S', qty: 1 }, { id: 'KRZ-C01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1015', date: '2026-11-07', customer: 'Ravin Kumar', email: 'ravin@example.com', channel: 'Instagram', status: 'Shipped', items: [{ id: 'KRZ-H01', size: 'XL', qty: 1 }] },
    { id: 'KRZ-1016', date: '2026-11-16', customer: 'Aina Bakar', email: 'aina@example.com', channel: 'Website', status: 'Processing', items: [{ id: 'KRZ-T02', size: 'M', qty: 1 }, { id: 'KRZ-A01', size: 'One size', qty: 2 }] },
    { id: 'KRZ-1017', date: '2026-11-24', customer: 'Daniel Chua', email: 'daniel@example.com', channel: 'TikTok Shop', status: 'Processing', items: [{ id: 'KRZ-T01', size: 'L', qty: 2 }, { id: 'KRZ-C01', size: 'One size', qty: 1 }] }
  ];

  return rows.map(order => ({
    ...order,
    total: order.items.reduce((sum, item) => {
      const product = productById(item.id);
      return sum + (product ? product.price : 0) * item.qty;
    }, 0)
  }));
}

/** Order history: seeded once, then kept in localStorage so edits persist. */
function getOrders() {
  let orders = KZ.read(KZ_KEYS.orders, null);
  if (!orders || !orders.length) {
    orders = seedOrders();
    KZ.write(KZ_KEYS.orders, orders);
  }
  return orders;
}

function saveOrders(orders) {
  KZ.write(KZ_KEYS.orders, orders);
}

function nextOrderId(orders) {
  const highest = orders.reduce((max, order) => {
    const digits = parseInt(String(order.id).replace(/\D/g, ''), 10);
    return isNaN(digits) ? max : Math.max(max, digits);
  }, 1000);
  return 'KRZ-' + (highest + 1);
}

/** Create an order from the current cart contents. */
function placeOrder(details) {
  const orders = getOrders();
  const items = getCart().map(item => ({ id: item.id, size: item.size, qty: item.qty }));
  if (!items.length) return null;

  const total = items.reduce((sum, item) => {
    const product = productById(item.id);
    return sum + (product ? product.price : 0) * item.qty;
  }, 0);

  const order = {
    id: nextOrderId(orders),
    date: new Date().toISOString().slice(0, 10),
    customer: details.name,
    email: details.email,
    phone: details.phone || '',
    address: details.address || '',
    payment: details.payment || 'FPX',
    channel: 'Website',
    status: 'Processing',
    items: items,
    total: total
  };

  orders.unshift(order);
  saveOrders(orders);

  /* Reduce stock for every item sold. */
  items.forEach(item => {
    const product = productById(item.id);
    if (product) setStock(product.id, stockOf(product) - item.qty);
  });

  saveCart([]);
  return order;
}

function setOrderStatus(id, status) {
  const orders = getOrders();
  const order = orders.find(o => o.id === id);
  if (order) {
    order.status = status;
    saveOrders(orders);
  }
  return order;
}

/* --- simulated authentication -------------------------------------------- */
function getSession() {
  return KZ.read(KZ_KEYS.session, null);
}

function allUsers() {
  return DEMO_USERS.concat(KZ.read(KZ_KEYS.users, []));
}

function login(email, password) {
  const address = String(email || '').trim().toLowerCase();
  const user = allUsers().find(u =>
    u.email.toLowerCase() === address && u.password === String(password)
  );

  if (!user) return { ok: false, message: 'Incorrect email or password. Please try again.' };

  const session = { name: user.name, email: user.email, role: user.role, since: new Date().toISOString() };
  KZ.write(KZ_KEYS.session, session);
  return { ok: true, user: session };
}

function register(details) {
  const name = String(details.name || '').trim();
  const email = String(details.email || '').trim().toLowerCase();
  const password = String(details.password || '');

  if (name.length < 2) return { ok: false, message: 'Please enter your full name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Please enter a valid email address.' };
  if (password.length < 6) return { ok: false, message: 'Password must be at least 6 characters.' };
  if (allUsers().some(u => u.email.toLowerCase() === email)) {
    return { ok: false, message: 'An account with this email already exists. Try signing in instead.' };
  }

  const users = KZ.read(KZ_KEYS.users, []);
  users.push({ name: name, email: email, password: password, role: 'Customer' });
  KZ.write(KZ_KEYS.users, users);

  const session = { name: name, email: email, role: 'Customer', since: new Date().toISOString() };
  KZ.write(KZ_KEYS.session, session);
  return { ok: true, user: session };
}

function logout() {
  try { localStorage.removeItem(KZ_KEYS.session); } catch (err) { /* ignore */ }
}

/** Guard for dashboard/orders/inventory: bounce guests to the login page. */
function requireAuth() {
  const session = getSession();
  if (!session) {
    const page = location.pathname.split('/').pop() || 'index.html';
    location.replace('login.html?next=' + encodeURIComponent(page));
    return null;
  }
  return session;
}

/* --- reusable product card markup ---------------------------------------- */
function productCard(product) {
  const stock = stockOf(product);
  const soldOut = stock <= 0;
  const badge = product.badge
    ? `<span class="product-tag">${escapeHtml(product.badge)}</span>`
    : '';

  return `
    <article class="product-card" data-product="${product.id}">
      <div class="product-media">
        <img src="${product.image}" alt="${escapeHtml(product.name)} in ${escapeHtml(product.colour)}" loading="lazy">
        ${badge}
        ${soldOut ? '<span class="sold-out">Sold out</span>' : ''}
      </div>
      <div class="product-body">
        <div class="product-head">
          <h3 class="product-name">${escapeHtml(product.name)}</h3>
          <span class="product-price">${money(product.price)}</span>
        </div>
        <p class="product-meta">${escapeHtml(product.meta)}</p>
        <div class="size-row" role="group" aria-label="Choose a size">
          ${product.sizes.map((size, i) => `
            <button type="button" class="size-chip${i === Math.min(1, product.sizes.length - 1) ? ' is-active' : ''}"
                    data-size="${escapeHtml(size)}"${soldOut ? ' disabled' : ''}>${escapeHtml(size)}</button>
          `).join('')}
        </div>
        <button type="button" class="btn-ink w-100" data-add="${product.id}"${soldOut ? ' disabled' : ''}>
          ${soldOut ? 'Notify me' : 'Add to bag'}
        </button>
      </div>
    </article>
  `;
}
