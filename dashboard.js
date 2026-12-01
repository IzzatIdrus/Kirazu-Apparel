/* ==========================================================================
   KIRAZU APPAREL — dashboard
   Every figure is derived from the order list, so the dashboard stays in
   sync with any order placed on the storefront.
   ========================================================================== */

const CHART_INK = '#14110D';
const CHART_MUTED = '#7A7266';
const CHART_GRID = 'rgba(20,17,13,.08)';
const CATEGORY_COLOURS = ['#14110D', '#BA3A25', '#8C7A63', '#4A5A63', '#C9A227', '#6B7F5E', '#A48E7A'];

function paidOrders(orders) {
  return orders.filter(order => order.status !== 'Cancelled');
}

/** Group paid revenue into the six most recent months that have orders. */
function revenueByMonth(orders) {
  const buckets = {};

  paidOrders(orders).forEach(order => {
    const key = order.date.slice(0, 7);       // YYYY-MM
    buckets[key] = (buckets[key] || 0) + order.total;
  });

  return Object.keys(buckets).sort().slice(-6).map(key => {
    const date = new Date(key + '-01T00:00:00');
    return {
      label: date.toLocaleDateString('en-MY', { month: 'short' }) + " '" + String(date.getFullYear()).slice(2),
      value: Math.round(buckets[key])
    };
  });
}

function revenueByCategory(orders) {
  const totals = {};

  paidOrders(orders).forEach(order => {
    order.items.forEach(item => {
      const product = productById(item.id);
      if (!product) return;
      totals[product.category] = (totals[product.category] || 0) + product.price * item.qty;
    });
  });

  return Object.keys(totals)
    .map(category => ({ category, value: totals[category] }))
    .sort((a, b) => b.value - a.value);
}

function renderKpis(orders) {
  const paid = paidOrders(orders);
  const revenue = paid.reduce((sum, order) => sum + order.total, 0);
  const aov = paid.length ? revenue / paid.length : 0;
  const units = PRODUCTS.reduce((sum, product) => sum + stockOf(product), 0);
  const lowStock = PRODUCTS.filter(product => stockOf(product) <= 10);
  const processing = orders.filter(order => order.status === 'Processing').length;

  document.getElementById('kpi-revenue').textContent = money(revenue);
  document.getElementById('kpi-revenue-note').textContent =
    `${paid.length} paid orders · ${orders.length - paid.length} cancelled excluded`;

  document.getElementById('kpi-orders').textContent = orders.length;
  document.getElementById('kpi-orders-note').innerHTML =
    `<span class="up">${processing}</span> awaiting fulfilment`;

  document.getElementById('kpi-aov').textContent = money(aov);
  document.getElementById('kpi-aov-note').textContent = 'Across paid orders';

  document.getElementById('kpi-stock').textContent = units;
  document.getElementById('kpi-stock-note').innerHTML = lowStock.length
    ? `<span class="down">${lowStock.length}</span> pieces need restocking`
    : 'All pieces well stocked';
}

function renderRecentOrders(orders) {
  const rows = orders.slice(0, 5).map(order => `
    <tr>
      <td class="cell-strong">${escapeHtml(order.id)}</td>
      <td>${escapeHtml(order.customer)}</td>
      <td class="cell-muted">${formatDate(order.date)}</td>
      <td class="num">${money(order.total)}</td>
      <td><span class="badge-status ${order.status.toLowerCase()}">${order.status}</span></td>
    </tr>`).join('');

  document.getElementById('recent-orders').innerHTML = rows ||
    '<tr><td colspan="5" class="cell-muted">No orders yet.</td></tr>';
}

function renderLowStock() {
  const low = PRODUCTS
    .map(product => ({ product, stock: stockOf(product) }))
    .filter(row => row.stock <= 10)
    .sort((a, b) => a.stock - b.stock);

  const host = document.getElementById('low-stock-list');

  if (!low.length) {
    host.innerHTML = '<p class="cell-muted mb-0">Every piece is above the low-stock threshold.</p>';
    return;
  }

  host.innerHTML = low.map(({ product, stock }) => {
    const status = stockStatus(stock);
    return `
      <div class="d-flex align-items-center gap-3 py-2" style="border-top:1px solid var(--line-soft)">
        <img class="thumb" src="${product.image}" alt="${escapeHtml(product.name)}">
        <div class="flex-grow-1">
          <p class="mb-0" style="font-size:.86rem;font-weight:600">${escapeHtml(product.name)}</p>
          <p class="mb-0 cell-muted">${escapeHtml(product.id)} · ${escapeHtml(product.category)}</p>
        </div>
        <div class="text-end">
          <span class="badge-status ${status.tone === 'in' ? 'delivered' : status.tone === 'low' ? 'processing' : 'cancelled'}">${status.label}</span>
          <p class="mb-0 cell-muted mt-1">${stock} units</p>
        </div>
      </div>`;
  }).join('');
}

function renderCharts(orders) {
  if (typeof Chart === 'undefined') return;

  Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
  Chart.defaults.font.size = 11;
  Chart.defaults.color = CHART_MUTED;

  /* --- monthly revenue --- */
  const months = revenueByMonth(orders);
  new Chart(document.getElementById('revenue-chart'), {
    type: 'bar',
    data: {
      labels: months.map(row => row.label),
      datasets: [{
        label: 'Revenue (RM)',
        data: months.map(row => row.value),
        backgroundColor: CHART_INK,
        hoverBackgroundColor: '#BA3A25',
        borderRadius: 0,
        maxBarThickness: 54
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: CHART_INK,
          padding: 10,
          displayColors: false,
          callbacks: { label: context => money(context.parsed.y) }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: CHART_GRID, drawBorder: false },
          border: { display: false },
          ticks: { callback: value => 'RM ' + Number(value).toLocaleString('en-MY') }
        },
        x: { grid: { display: false }, border: { display: false } }
      }
    }
  });

  /* --- revenue by category --- */
  const categories = revenueByCategory(orders);
  const total = categories.reduce((sum, row) => sum + row.value, 0);

  new Chart(document.getElementById('category-chart'), {
    type: 'doughnut',
    data: {
      labels: categories.map(row => row.category),
      datasets: [{
        data: categories.map(row => row.value),
        backgroundColor: CATEGORY_COLOURS,
        borderColor: '#FFFDF8',
        borderWidth: 2,
        hoverOffset: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '66%',
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: CHART_INK,
          displayColors: false,
          callbacks: { label: context => `${context.label}: ${money(context.parsed)}` }
        }
      }
    }
  });

  /* Legend list doubles as the category table */
  document.getElementById('category-legend').innerHTML = categories.map((row, index) => `
    <li>
      <span><span class="legend-dot" style="background:${CATEGORY_COLOURS[index % CATEGORY_COLOURS.length]}"></span>${escapeHtml(row.category)}</span>
      <span class="tabular">${total ? Math.round((row.value / total) * 100) : 0}% · ${money(row.value)}</span>
    </li>`).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  const session = requireAuth();
  if (!session) return;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = session.name.split(' ')[0];

  document.getElementById('dash-greeting').textContent = `${greeting}, ${firstName}.`;

  const today = new Date().toLocaleDateString('en-MY', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  document.getElementById('dash-sub').textContent =
    `${today} · Signed in as ${session.role} (${session.email})`;

  const orders = getOrders();

  renderKpis(orders);
  renderRecentOrders(orders);
  renderLowStock();
  renderCharts(orders);
});
