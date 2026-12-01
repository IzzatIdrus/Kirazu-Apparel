/* ==========================================================================
   KIRAZU APPAREL — cart & checkout
   Renders the bag, updates totals live, validates the delivery form and
   saves a simulated order (which then appears on the Orders page).
   ========================================================================== */

const MY_STATES = [
  'W.P. Kuala Lumpur', 'Selangor', 'Johor', 'Penang', 'Perak', 'Negeri Sembilan',
  'Melaka', 'Pahang', 'Kelantan', 'Terengganu', 'Kedah', 'Perlis',
  'Sabah', 'Sarawak', 'W.P. Labuan', 'W.P. Putrajaya'
];

function emptyBagMarkup() {
  return `
    <div class="empty-state">
      <span class="kanji">空</span>
      <h2>Your bag is empty</h2>
      <p>Drop 03 is still available — heavyweight tees, the Kizuna hoodie and the Koi No.1.</p>
      <a class="btn-ink mt-3" href="shop.html">Browse the collection</a>
    </div>`;
}

function cartLineMarkup(line) {
  const product = line.product;
  return `
    <div class="cart-line" data-line="${line.index}">
      <img src="${product.image}" alt="${escapeHtml(product.name)}">
      <div>
        <h3 class="cart-line-name">${escapeHtml(product.name)}</h3>
        <p class="cart-line-meta">Size ${escapeHtml(line.size)} · ${escapeHtml(product.colour)}</p>
        <div class="qty-stepper" aria-label="Quantity">
          <button type="button" data-qty="-1" data-line="${line.index}" aria-label="Decrease quantity">−</button>
          <span>${line.qty}</span>
          <button type="button" data-qty="1" data-line="${line.index}" aria-label="Increase quantity">+</button>
        </div>
      </div>
      <div class="cart-line-end">
        <span class="cart-line-price">${money(line.lineTotal)}</span>
        <button type="button" class="remove-link" data-remove="${line.index}">Remove</button>
      </div>
    </div>`;
}

function renderCartPage() {
  const host = document.getElementById('cart-view');
  const lines = cartDetailed();

  if (!lines.length) {
    host.innerHTML = emptyBagMarkup();
    return;
  }

  host.innerHTML = `
    <div class="cart-layout">
      <div>
        <div class="d-flex justify-content-between align-items-baseline mb-1">
          <h2 class="small-caps">01 — Items in bag (<span id="line-count">${cartCount()}</span>)</h2>
          <a class="btn-link-ink" href="shop.html">Continue shopping</a>
        </div>

        <div id="cart-lines"></div>

        <!-- Checkout form -->
        <div class="mt-5" id="checkout-panel">
          <h2 class="small-caps mb-3">02 — Delivery details</h2>
          <div id="checkout-feedback" class="d-none" aria-live="polite"></div>

          <form id="checkout-form" class="row g-3" novalidate>
            <div class="col-md-6">
              <label class="form-label" for="cf-name">Full name</label>
              <input class="form-control" id="cf-name" name="name" autocomplete="name" required>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="cf-email">Email</label>
              <input class="form-control" id="cf-email" name="email" type="email" autocomplete="email" required>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="cf-phone">Phone</label>
              <input class="form-control" id="cf-phone" name="phone" inputmode="tel" placeholder="01X-XXX XXXX" required>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="cf-postcode">Postcode</label>
              <input class="form-control" id="cf-postcode" name="postcode" inputmode="numeric" maxlength="5" placeholder="50000" required>
            </div>
            <div class="col-12">
              <label class="form-label" for="cf-address">Address</label>
              <input class="form-control" id="cf-address" name="address" autocomplete="street-address" placeholder="Unit, street, area" required>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="cf-city">City</label>
              <input class="form-control" id="cf-city" name="city" autocomplete="address-level2" required>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="cf-state">State</label>
              <select class="form-select" id="cf-state" name="state" required>
                <option value="">Select a state</option>
                ${MY_STATES.map(state => `<option>${state}</option>`).join('')}
              </select>
            </div>
            <div class="col-12">
              <p class="form-label mb-2">Payment method</p>
              <div class="d-flex flex-wrap gap-4">
                <div class="form-check">
                  <input class="form-check-input" type="radio" name="payment" id="pay-fpx" value="FPX" checked>
                  <label class="form-check-label" for="pay-fpx">FPX online banking</label>
                </div>
                <div class="form-check">
                  <input class="form-check-input" type="radio" name="payment" id="pay-card" value="Card">
                  <label class="form-check-label" for="pay-card">Credit / debit card</label>
                </div>
                <div class="form-check">
                  <input class="form-check-input" type="radio" name="payment" id="pay-cod" value="Cash on delivery">
                  <label class="form-check-label" for="pay-cod">Cash on delivery</label>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      <!-- Order summary -->
      <aside>
        <div class="summary-card">
          <h2>Order summary</h2>
          <div class="summary-row"><span>Subtotal</span><span id="sum-subtotal">RM 0.00</span></div>
          <div class="summary-row"><span>Shipping</span><span id="sum-shipping">RM 0.00</span></div>
          <div class="summary-row total"><span>Total</span><span id="sum-total">RM 0.00</span></div>

          <div class="ship-progress">
            <div class="ship-bar"><span id="ship-fill" style="width:0%"></span></div>
            <p class="ship-text" id="ship-text"></p>
          </div>

          <button class="btn-ink w-100 mt-2" type="submit" form="checkout-form">Place order</button>
          <p class="field-hint text-center mt-2 mb-0">Demo store · no payment is taken.</p>

          <ul class="legend-list">
            <li><span>Delivery</span><span>2–4 working days</span></li>
            <li><span>Exchange</span><span>30 days</span></li>
            <li><span>Packed by</span><span>Kirazu Studio</span></li>
          </ul>
        </div>
      </aside>
    </div>`;

  renderCartLines();
  updateSummary();
  bindCartEvents();
  bindCheckoutForm();
}

function renderCartLines() {
  const host = document.getElementById('cart-lines');
  if (!host) return;

  const lines = cartDetailed();
  if (!lines.length) {
    location.reload();
    return;
  }

  host.innerHTML = lines.map(cartLineMarkup).join('');
  const count = document.getElementById('line-count');
  if (count) count.textContent = cartCount();
}

function updateSummary() {
  const subtotal = cartSubtotal();
  const shipping = shippingFor(subtotal);

  document.getElementById('sum-subtotal').textContent = money(subtotal);
  document.getElementById('sum-shipping').textContent = shipping === 0 ? 'Free' : money(shipping);
  document.getElementById('sum-total').textContent = money(subtotal + shipping);

  const remaining = Math.max(0, FREE_SHIPPING_FROM - subtotal);
  const progress = Math.min(100, (subtotal / FREE_SHIPPING_FROM) * 100);
  document.getElementById('ship-fill').style.width = progress + '%';
  document.getElementById('ship-text').textContent = remaining === 0
    ? 'You have unlocked free shipping.'
    : `Spend ${money(remaining)} more for free shipping.`;
}

function bindCartEvents() {
  const host = document.getElementById('cart-view');

  host.addEventListener('click', event => {
    /* quantity stepper */
    const qtyBtn = event.target.closest('[data-qty]');
    if (qtyBtn) {
      const index = Number(qtyBtn.dataset.line);
      const change = Number(qtyBtn.dataset.qty);
      const line = cartDetailed().find(item => item.index === index);
      if (line) {
        updateCartQty(index, line.qty + change);
        renderCartLines();
        updateSummary();
      }
      return;
    }

    /* remove a line */
    const removeBtn = event.target.closest('[data-remove]');
    if (removeBtn) {
      removeCartLine(Number(removeBtn.dataset.remove));
      renderCartPage();
      toast('Item removed from your bag.');
    }
  });
}

function showCheckoutError(message, fieldIds) {
  const box = document.getElementById('checkout-feedback');
  box.className = 'alert-ink';
  box.textContent = message;
  box.classList.remove('d-none');

  (fieldIds || []).forEach(id => {
    const field = document.getElementById(id);
    if (field) field.classList.add('is-invalid');
  });
}

function bindCheckoutForm() {
  const form = document.getElementById('checkout-form');
  if (!form) return;

  form.querySelectorAll('.form-control, .form-select').forEach(field => {
    field.addEventListener('input', () => field.classList.remove('is-invalid'));
  });

  form.addEventListener('submit', event => {
    event.preventDefault();

    const fields = {
      name: document.getElementById('cf-name'),
      email: document.getElementById('cf-email'),
      phone: document.getElementById('cf-phone'),
      postcode: document.getElementById('cf-postcode'),
      address: document.getElementById('cf-address'),
      city: document.getElementById('cf-city'),
      state: document.getElementById('cf-state')
    };

    const missing = Object.keys(fields).filter(key => !fields[key].value.trim());
    if (missing.length) {
      showCheckoutError('Please complete the highlighted delivery details.', missing.map(key => fields[key].id));
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.value.trim())) {
      showCheckoutError('That email address does not look right.', ['cf-email']);
      return;
    }

    if (!/^\d{5}$/.test(fields.postcode.value.trim())) {
      showCheckoutError('A Malaysian postcode has 5 digits.', ['cf-postcode']);
      return;
    }

    if (fields.phone.value.replace(/\D/g, '').length < 9) {
      showCheckoutError('Please enter a valid phone number.', ['cf-phone']);
      return;
    }

    const payment = form.querySelector('input[name="payment"]:checked');

    const order = placeOrder({
      name: fields.name.value.trim(),
      email: fields.email.value.trim(),
      phone: fields.phone.value.trim(),
      address: `${fields.address.value.trim()}, ${fields.postcode.value.trim()} ${fields.city.value.trim()}, ${fields.state.value}`,
      payment: payment ? payment.value : 'FPX'
    });

    if (!order) {
      showCheckoutError('Your bag is empty. Add a piece before checking out.');
      return;
    }

    renderOrderConfirmation(order);
    toast('Order ' + order.id + ' placed. Thank you!');
  });
}

function renderOrderConfirmation(order) {
  const session = getSession();
  const itemCount = order.items.reduce((sum, item) => sum + item.qty, 0);

  document.getElementById('cart-view').innerHTML = `
    <div class="row g-4">
      <div class="col-lg-7">
        <div class="alert-ok">Payment simulated successfully — this is an academic prototype.</div>
        <p class="eyebrow">Order confirmed</p>
        <h2 class="section-title mb-3">${order.id}</h2>
        <p class="section-note mb-4">
          Thank you, ${escapeHtml(order.customer)}. A confirmation would normally be sent to
          <strong>${escapeHtml(order.email)}</strong>. Your order is now marked
          <span class="badge-status processing">Processing</span> in the store dashboard.
        </p>

        <div class="table-shell mb-4">
          <div class="table-scroll">
            <table class="data-table">
              <thead><tr><th>Piece</th><th>Size</th><th class="num">Qty</th><th class="num">Amount</th></tr></thead>
              <tbody>
                ${order.items.map(item => {
                  const product = productById(item.id);
                  return `<tr>
                    <td class="cell-strong">${product ? escapeHtml(product.name) : item.id}</td>
                    <td>${escapeHtml(item.size)}</td>
                    <td class="num">${item.qty}</td>
                    <td class="num">${money(product ? product.price * item.qty : 0)}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <a class="btn-ink" href="shop.html">Keep shopping</a>
          ${session
            ? '<a class="btn-outline-ink" href="orders.html">View order list</a>'
            : '<a class="btn-outline-ink" href="login.html?next=orders.html">Sign in to track</a>'}
        </div>
      </div>

      <div class="col-lg-5">
        <div class="summary-card" style="position:static">
          <h2>Receipt</h2>
          <div class="summary-row"><span>Order</span><span>${order.id}</span></div>
          <div class="summary-row"><span>Date</span><span>${formatDate(order.date)}</span></div>
          <div class="summary-row"><span>Items</span><span>${itemCount}</span></div>
          <div class="summary-row"><span>Payment</span><span>${escapeHtml(order.payment)}</span></div>
          <div class="summary-row"><span>Ship to</span><span class="text-end" style="max-width: 60%;">${escapeHtml(order.address)}</span></div>
          <div class="summary-row total"><span>Total</span><span>${money(order.total)}</span></div>
        </div>
      </div>
    </div>`;
}

document.addEventListener('DOMContentLoaded', renderCartPage);
