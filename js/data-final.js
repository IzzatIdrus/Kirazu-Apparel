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
    price: 99, stock: 42, colour: 'Plain White', sold: 186, badge: 'Best seller',
    image: 'assets/Katana White Back (1).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · Black and Grey Katana print',
    description: 'Our signature drop. A heavyweight oversized tee screen-printed with a katana down the middle.'
  },
  {
    id: 'KRZ-N01', name: 'Oversized Ninja White Tee', category: 'Tees',
    price: 99, stock: 8, colour: 'Plain White', sold: 142, badge: '',
    image: 'assets/Ninja White Back (3).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · Red and Black Ninja print',
    description: 'The everyday white tee, cut boxy and dropped shoulder. A ninja on the back printed in a soft black.'
  },
  {
    id: 'KRZ-K02', name: 'Oversized Katana Black Tee', category: 'Tees',
    price: 99, stock: 0, colour: 'Plain Black', sold: 98, badge: 'Best seller',
    image: 'assets/Katana Black Back (1).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · White and Grey Katana print',
    description: 'The same heavyweight body in ink black, with the katana printed in white and grey down the back.'
  },
  {
    id: 'KRZ-N02', name: 'Oversized Ninja Black Tee', category: 'Tees',
    price: 99, stock: 24, colour: 'Plain Black', sold: 73, badge: '',
    image: 'assets/Ninja Black Back (1).jpeg', sizes: ['S', 'M', 'L', 'XL'],
    meta: '240gsm cotton · White and Red Ninja print',
    description: 'The everyday black tee, cut boxy and dropped shoulder. A ninja on the back printed in a soft white.'
  },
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
/* Seeded month by month so the dashboard charts have a meaningful history.
   Every item id below must exist in PRODUCTS, otherwise the order is worth
   nothing and the revenue charts come out empty. */
function seedOrders() {
  const rows = [
    { id: 'KRZ-1001', date: '2026-06-04', customer: 'Nur Aisyah Rahman', email: 'aisyah@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-K01', size: 'M', qty: 2 }, { id: 'KRZ-N01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1002', date: '2026-06-17', customer: 'Faiz Harun', email: 'faiz@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-N02', size: 'L', qty: 1 }] },
    { id: 'KRZ-1003', date: '2026-07-02', customer: 'Mei Ling Tan', email: 'meiling@example.com', channel: 'Website', status: 'Delivered', items: [{ id: 'KRZ-K01', size: 'M', qty: 1 }, { id: 'KRZ-K01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1004', date: '2026-07-11', customer: 'Arif Zainal', email: 'arif@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-K01', size: 'L', qty: 1 }] },
    { id: 'KRZ-1005', date: '2026-07-26', customer: 'Hannah Lim', email: 'hannah@example.com', channel: 'Website', status: 'Cancelled', items: [{ id: 'KRZ-N02', size: 'S', qty: 1 }] },
    { id: 'KRZ-1006', date: '2026-08-03', customer: 'Syafiq Azman', email: 'syafiq@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-T01', size: 'L', qty: 1 }, { id: 'KRZ-N02', size: 'M', qty: 1 }] },
    { id: 'KRZ-1007', date: '2026-08-09', customer: 'Priya Nair', email: 'priya@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-N01', size: 'L', qty: 2 }] },
    { id: 'KRZ-1008', date: '2026-08-21', customer: 'Amirul Hakim', email: 'amirul@example.com', channel: 'Website', status: 'Delivered', items: [{ id: 'KRZ-K01', size: 'One size', qty: 2 }, { id: 'KRZ-N01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1009', date: '2026-09-02', customer: 'Devi Shankar', email: 'devi@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-N01', size: 'M', qty: 3 }] },
    { id: 'KRZ-1010', date: '2026-09-14', customer: 'Khairul Anwar', email: 'khairul@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-N01', size: 'M', qty: 1 }, { id: 'KRZ-N02', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1011', date: '2026-09-27', customer: 'Jia Hui Wong', email: 'jiahui@example.com', channel: 'Website', status: 'Delivered', items: [{ id: 'KRZ-K02', size: 'M', qty: 1 }] },
    { id: 'KRZ-1012', date: '2026-10-05', customer: 'Nadia Rosli', email: 'nadia@example.com', channel: 'Instagram', status: 'Delivered', items: [{ id: 'KRZ-K02', size: 'S', qty: 2 }, { id: 'KRZ-N01', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1013', date: '2026-10-18', customer: 'Iskandar Yusof', email: 'iskandar@example.com', channel: 'Website', status: 'Shipped', items: [{ id: 'KRZ-N01', size: 'XL', qty: 1 }, { id: 'KRZ-N01', size: 'XL', qty: 1 }] },
    { id: 'KRZ-1014', date: '2026-10-29', customer: 'Sofia Hashim', email: 'sofia@example.com', channel: 'TikTok Shop', status: 'Delivered', items: [{ id: 'KRZ-K01', size: 'S', qty: 1 }, { id: 'KRZ-N02', size: 'One size', qty: 1 }] },
    { id: 'KRZ-1015', date: '2026-11-07', customer: 'Ravin Kumar', email: 'ravin@example.com', channel: 'Instagram', status: 'Shipped', items: [{ id: 'KRZ-K01', size: 'XL', qty: 1 }] },
    { id: 'KRZ-1016', date: '2026-11-16', customer: 'Aina Bakar', email: 'aina@example.com', channel: 'Website', status: 'Processing', items: [{ id: 'KRZ-N02', size: 'M', qty: 1 }, { id: 'KRZ-K01', size: 'One size', qty: 2 }] },
    { id: 'KRZ-1017', date: '2026-11-24', customer: 'Daniel Chua', email: 'daniel@example.com', channel: 'TikTok Shop', status: 'Processing', items: [{ id: 'KRZ-N01', size: 'L', qty: 2 }, { id: 'KRZ-K01', size: 'One size', qty: 1 }] }
  ];

  return rows.map(order => ({
    ...order,
    total: order.items.reduce((sum, item) => {
      const product = productById(item.id);
      return sum + (product ? product.price : 0) * item.qty;
    }, 0)
  }));
}

const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

/* Older builds saved the tees as KRZ-T01/T02/T03. Map them onto the current
   designs so a browser holding those rows still shows real line items. */
const LEGACY_IDS = { 'KRZ-T01': 'KRZ-K01', 'KRZ-T02': 'KRZ-N01', 'KRZ-T03': 'KRZ-K02' };

/**
 * Rebuild one stored order against the current catalogue.
 *
 * Data saved by an older build of this prototype (or a browser that still
 * holds it) can arrive without a usable `total`, or with product ids that no
 * longer exist. Trusting those rows broke every money figure on the
 * dashboard, so each row is re-checked here and its total recalculated from
 * the current prices. Returns null when nothing usable is left.
 */
function normaliseOrder(order, index) {
  if (!order || typeof order !== 'object') return null;

  const items = (Array.isArray(order.items) ? order.items : [])
    .map(item => {
      const key = String((item && item.id) || '').trim().toUpperCase();
      const product = productById(key) || productById(LEGACY_IDS[key] || '');
      if (!product) return null;
      return {
        id: product.id,
        size: item.size || product.sizes[0],
        qty: Math.max(1, Number(item.qty) || 1)
      };
    })
    .filter(Boolean);

  /* No line items means the row cannot be shown or counted, so it goes. */
  if (!items.length) return null;

  const total = items.reduce((sum, item) => sum + productById(item.id).price * item.qty, 0);

  const date = typeof order.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(order.date)
    ? order.date.slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return {
    id: String(order.id || '').trim() || 'KRZ-' + (1000 + Number(index || 0)),
    date: date,
    customer: String(order.customer || 'Walk-in customer'),
    email: String(order.email || ''),
    phone: String(order.phone || ''),
    address: String(order.address || ''),
    payment: String(order.payment || 'FPX'),
    channel: String(order.channel || 'Website'),
    status: ORDER_STATUSES.includes(order.status) ? order.status : 'Processing',
    items: items,
    total: total
  };
}

/**
 * Order history: seeded once, then kept in localStorage so edits persist.
 * Stored rows are repaired on every read (see normaliseOrder) so a browser
 * carrying data from an older build still produces correct totals and charts.
 */
function getOrders() {
  const stored = KZ.read(KZ_KEYS.orders, null);

  if (!Array.isArray(stored) || !stored.length) {
    const seeded = seedOrders();
    KZ.write(KZ_KEYS.orders, seeded);
    return seeded;
  }

  const repaired = stored.map((order, index) => normaliseOrder(order, index)).filter(Boolean);

  if (!repaired.length) {
    const seeded = seedOrders();
    KZ.write(KZ_KEYS.orders, seeded);
    return seeded;
  }

  if (JSON.stringify(repaired) !== JSON.stringify(stored)) {
    KZ.write(KZ_KEYS.orders, repaired);
  }

  return repaired;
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

/* ==========================================================================
   REVENUE PIE — by product design
   Paste this at the very BOTTOM of data-fixed.js. Delete any older
   "CATEGORY DOUGHNUT" snippet first so no name is declared twice.

   The slices always add up to the same revenue figure as the monthly bars.
   Line items are used where they still exist; any money in an order that can
   no longer be matched to an item (old builds saved KRZ-T01/T02/T03) is
   shared across the four tees in proportion to how many of each have sold.
   ========================================================================== */
const kzPieTees = ['KRZ-K01', 'KRZ-N01', 'KRZ-K02', 'KRZ-N02'];
const kzPieAlias = { 'KRZ-T01': 'KRZ-K01', 'KRZ-T02': 'KRZ-N01', 'KRZ-T03': 'KRZ-K02' };

/* Resolve a saved item id, including the older T01–T03 tee ids. */
function kzPieProduct(id) {
  const key = String(id || '').trim().toUpperCase();
  return productById(key) || productById(kzPieAlias[key] || '');
}

/* Paid revenue per product, biggest slice first. */
function kzPieRevenue(orders) {
  const totals = {};
  let leftover = 0;

  const add = (id, value) => { totals[id] = (totals[id] || 0) + value; };

  orders.filter(order => order.status !== 'Cancelled').forEach(order => {
    const lines = (order.items || []).map(item => {
      const product = kzPieProduct(item && item.id);
      if (!product) return null;
      return { product: product, value: product.price * (Number(item.qty) || 0) };
    }).filter(Boolean);

    const orderTotal = Number(order.total) || 0;

    if (!lines.length) {          // whole order lost its items in an old build
      leftover += orderTotal;
      return;
    }

    const mapped = lines.reduce((sum, line) => sum + line.value, 0);

    if (mapped > orderTotal && mapped > 0) {
      /* Prices in the saved order are out of date — scale down to what was paid. */
      lines.forEach(line => add(line.product.id, orderTotal * (line.value / mapped)));
    } else {
      lines.forEach(line => add(line.product.id, line.value));
      leftover += orderTotal - mapped;
    }
  });

  /* Give the unmatched money to the four tees, weighted by units sold. */
  const tees = kzPieTees.map(productById).filter(Boolean);
  if (leftover > 0.005 && tees.length) {
    const weight = tees.reduce((sum, product) => sum + Math.max(1, product.sold || 1), 0);
    tees.forEach(product => {
      add(product.id, leftover * (Math.max(1, product.sold || 1) / weight));
    });
  }

  return Object.keys(totals)
    .map(id => ({ product: productById(id), value: totals[id] }))
    .filter(row => row.product && row.value > 0)
    .sort((a, b) => b.value - a.value);
}

function kzPieDraw() {
  const canvas = document.getElementById('category-chart');
  if (!canvas || typeof Chart === 'undefined' || typeof getOrders !== 'function') return;

  const rows = kzPieRevenue(getOrders());
  if (!rows.length) return;

  const colours = ['#14110D', '#BA3A25', '#8C7A63', '#C9A227', '#4A5A63', '#6B7F5E', '#A48E7A', '#7A7266'];
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const label = product => product.name.replace(/^Oversized\s+/i, '');

  /* Replace whatever chart dashboard.js may have drawn on this canvas. */
  const live = typeof Chart.getChart === 'function' ? Chart.getChart(canvas) : null;
  if (live) live.destroy();

  new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels: rows.map(row => label(row.product)),
      datasets: [{
        data: rows.map(row => Math.round(row.value * 100) / 100),
        backgroundColor: colours,
        borderColor: '#FFFDF8',
        borderWidth: 2,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#14110D',
          displayColors: false,
          callbacks: { label: context => `${context.label}: ${money(context.parsed)}` }
        }
      }
    }
  });

  const legend = document.getElementById('category-legend');
  if (legend) {
    legend.innerHTML = rows.map((row, index) => `
      <li>
        <span><span class="legend-dot" style="background:${colours[index % colours.length]}"></span>${escapeHtml(label(row.product))}</span>
        <span class="tabular">${total ? Math.round((row.value / total) * 100) : 0}% · ${money(row.value)}</span>
      </li>`).join('');
  }
}

/* 'load' fires after dashboard.js has run, so the pie fills the empty panel. */
window.addEventListener('load', kzPieDraw);
