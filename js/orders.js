/* ==========================================================================
   KIRAZU APPAREL — order list
   Search, filter and sort the order history; open an order in a modal and
   update its fulfilment status (persisted to localStorage).
   ========================================================================== */

const orderState = { query: '', status: 'All', sort: 'newest' };
let activeOrderId = null;

function orderUnitCount(order) {
  return order.items.reduce((sum, item) => sum + item.qty, 0);
}

function statusBadge(status) {
  return `<span class="badge-status ${status.toLowerCase()}">${status}</span>`;
}

function filteredOrders() {
  const query = orderState.query.trim().toLowerCase();

  let list = getOrders().filter(order => {
    const matchesQuery = !query ||
      order.id.toLowerCase().includes(query) ||
      order.customer.toLowerCase().includes(query) ||
      order.email.toLowerCase().includes(query);
    const matchesStatus = orderState.status === 'All' || order.status === orderState.status;
    return matchesQuery && matchesStatus;
  });

  if (orderState.sort === 'oldest') list = list.slice().sort((a, b) => a.date.localeCompare(b.date));
  else if (orderState.sort === 'value') list = list.slice().sort((a, b) => b.total - a.total);
  else list = list.slice().sort((a, b) => b.date.localeCompare(a.date));

  return list;
}

function renderOrderSummary() {
  const orders = getOrders();
  const paid = orders.filter(order => order.status !== 'Cancelled');
  const delivered = orders.filter(order => order.status === 'Delivered').length;
  const processing = orders.filter(order => order.status === 'Processing').length;
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);

  document.getElementById('ord-total').textContent = orders.length;
  document.getElementById('ord-total-note').textContent =
    `${paid.length} paid · ${orders.length - paid.length} cancelled`;

  document.getElementById('ord-processing').textContent = processing;
  document.getElementById('ord-delivered').textContent = delivered;
  document.getElementById('ord-delivered-note').textContent =
    orders.length ? Math.round((delivered / orders.length) * 100) + '% of all orders' : '—';

  document.getElementById('ord-revenue').textContent = money(revenue);
}

function renderOrderRows() {
  const list = filteredOrders();
  const host = document.getElementById('order-rows');

  if (!list.length) {
    host.innerHTML = '<tr><td colspan="8" class="cell-muted text-center py-4">No orders match this filter.</td></tr>';
  } else {
    host.innerHTML = list.map(order => `
      <tr data-order="${order.id}" style="cursor:pointer">
        <td class="cell-strong">${escapeHtml(order.id)}</td>
        <td>
          <span class="d-block">${escapeHtml(order.customer)}</span>
          <span class="cell-muted">${escapeHtml(order.email)}</span>
        </td>
        <td class="cell-muted">${formatDate(order.date)}</td>
        <td class="num">${orderUnitCount(order)}</td>
        <td class="cell-muted">${escapeHtml(order.channel)}</td>
        <td class="num">${money(order.total)}</td>
        <td>${statusBadge(order.status)}</td>
        <td class="num"><button type="button" class="btn-link-ink" data-open="${order.id}">View</button></td>
      </tr>`).join('');
  }

  document.getElementById('order-count').textContent =
    `Showing ${list.length} of ${getOrders().length} orders`;

  document.getElementById('order-foot').textContent =
    orderState.status === 'All'
      ? `${getOrders().length} orders in total`
      : `${list.length} order${list.length === 1 ? '' : 's'} marked ${orderState.status.toLowerCase()}`;
}

function openOrder(id) {
  const order = getOrders().find(row => row.id === id);
  if (!order) return;

  activeOrderId = id;
  document.getElementById('order-modal-title').textContent = order.id;

  const items = order.items.map(item => {
    const product = productById(item.id);
    return `
      <tr>
        <td>
          <div class="cell-product">
            ${product ? `<img class="thumb" src="${product.image}" alt="${escapeHtml(product.name)}">` : ''}
            <div>
              <span class="cell-strong d-block">${product ? escapeHtml(product.name) : item.id}</span>
              <span class="cell-muted">${product ? escapeHtml(product.id) : ''}</span>
            </div>
          </div>
        </td>
        <td>${escapeHtml(item.size)}</td>
        <td class="num">${item.qty}</td>
        <td class="num">${money(product ? product.price * item.qty : 0)}</td>
      </tr>`;
  }).join('');

  document.getElementById('order-modal-body').innerHTML = `
    <div class="row g-3 mb-3">
      <div class="col-sm-6">
        <p class="form-label mb-1">Customer</p>
        <p class="mb-0">${escapeHtml(order.customer)}</p>
        <p class="cell-muted mb-0">${escapeHtml(order.email)}${order.phone ? ' · ' + escapeHtml(order.phone) : ''}</p>
      </div>
      <div class="col-sm-3">
        <p class="form-label mb-1">Placed</p>
        <p class="mb-0">${formatDate(order.date)}</p>
      </div>
      <div class="col-sm-3">
        <p class="form-label mb-1">Channel</p>
        <p class="mb-0">${escapeHtml(order.channel)}</p>
      </div>
      <div class="col-12">
        <p class="form-label mb-1">Delivery address</p>
        <p class="mb-0">${escapeHtml(order.address || 'Collected in store · Kuala Lumpur')}</p>
      </div>
    </div>

    <div class="table-shell">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Piece</th><th>Size</th><th class="num">Qty</th><th class="num">Amount</th></tr></thead>
          <tbody>${items}</tbody>
        </table>
      </div>
      <div class="table-foot">
        <span>${escapeHtml(order.payment || 'FPX')}</span>
        <span class="cell-strong">Total ${money(order.total)}</span>
      </div>
    </div>`;

  document.getElementById('modal-status').value = order.status;

  bootstrap.Modal.getOrCreateInstance(document.getElementById('order-modal')).show();
}

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;

  renderOrderSummary();
  renderOrderRows();

  document.getElementById('order-search').addEventListener('input', event => {
    orderState.query = event.target.value;
    renderOrderRows();
  });

  document.getElementById('order-status').addEventListener('change', event => {
    orderState.status = event.target.value;
    renderOrderRows();
  });

  document.getElementById('order-sort').addEventListener('change', event => {
    orderState.sort = event.target.value;
    renderOrderRows();
  });

  document.getElementById('order-rows').addEventListener('click', event => {
    const button = event.target.closest('[data-open]');
    const row = event.target.closest('[data-order]');
    const id = button ? button.dataset.open : row ? row.dataset.order : null;
    if (id) openOrder(id);
  });

  document.getElementById('modal-save').addEventListener('click', () => {
    if (!activeOrderId) return;

    const status = document.getElementById('modal-status').value;
    setOrderStatus(activeOrderId, status);

    bootstrap.Modal.getInstance(document.getElementById('order-modal')).hide();
    renderOrderSummary();
    renderOrderRows();
    toast(activeOrderId + ' marked as ' + status + '.');
  });
});
