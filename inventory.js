/* ==========================================================================
   KIRAZU APPAREL — inventory
   A second data view: stock levels per SKU with search, category and stock
   filters, plus restock controls that persist in localStorage.
   ========================================================================== */

const invState = { query: '', category: 'All', stock: 'All' };

function renderInventorySummary() {
  const units = PRODUCTS.reduce((sum, product) => sum + stockOf(product), 0);
  const value = PRODUCTS.reduce((sum, product) => sum + stockOf(product) * product.price, 0);
  const alerts = PRODUCTS.filter(product => stockOf(product) <= 10);
  const out = PRODUCTS.filter(product => stockOf(product) === 0).length;

  document.getElementById('inv-skus').textContent = PRODUCTS.length;
  document.getElementById('inv-skus-note').textContent =
    PRODUCTS.length + ' active SKUs · Drop 03';

  document.getElementById('inv-units').textContent = units;
  document.getElementById('inv-units-note').textContent = units
    ? (units / PRODUCTS.length).toFixed(0) + ' units per piece on average'
    : 'Stock has run out';

  document.getElementById('inv-value').textContent = money(value);
  document.getElementById('inv-alerts').textContent = alerts.length;
  document.getElementById('inv-alerts').nextElementSibling.textContent =
    out ? `${out} piece${out === 1 ? '' : 's'} completely sold out` : 'None sold out yet';
}

function inventoryRows() {
  const query = invState.query.trim().toLowerCase();

  return PRODUCTS.filter(product => {
    const stock = stockOf(product);
    const tone = stockStatus(stock).tone;

    const matchesQuery = !query ||
      [product.name, product.id, product.colour, product.category].join(' ').toLowerCase().includes(query);
    const matchesCategory = invState.category === 'All' || product.category === invState.category;
    const matchesStock = invState.stock === 'All' || tone === invState.stock;

    return matchesQuery && matchesCategory && matchesStock;
  });
}

function renderInventoryRows() {
  const rows = inventoryRows();
  const host = document.getElementById('inv-rows');
  const maxStock = Math.max(50, ...PRODUCTS.map(product => stockOf(product)));

  if (!rows.length) {
    host.innerHTML = '<tr><td colspan="7" class="cell-muted text-center py-4">No pieces match these filters.</td></tr>';
  } else {
    host.innerHTML = rows.map(product => {
      const stock = stockOf(product);
      const status = stockStatus(stock);
      const width = Math.min(100, Math.round((stock / maxStock) * 100));

      return `
        <tr data-sku="${product.id}">
          <td>
            <div class="cell-product">
              <img class="thumb" src="${product.image}" alt="${escapeHtml(product.name)}">
              <div>
                <span class="cell-strong d-block">${escapeHtml(product.name)}</span>
                <span class="cell-muted">${escapeHtml(product.id)} · ${product.sizes.length} size${product.sizes.length === 1 ? '' : 's'}</span>
              </div>
            </div>
          </td>
          <td>${escapeHtml(product.category)}</td>
          <td class="cell-muted">${escapeHtml(product.colour)}</td>
          <td class="num">${money(product.price)}</td>
          <td>
            <div class="stock-cell">
              <span class="stock-number">${stock}</span>
              <span class="stock-track">
                <span class="stock-fill ${status.tone}" style="width:${width}%"></span>
              </span>
            </div>
          </td>
          <td>
            <span class="badge-status ${status.tone === 'in' ? 'delivered' : status.tone === 'low' ? 'processing' : 'cancelled'}">${status.label}</span>
          </td>
          <td>
            <div class="row-actions">
              <button type="button" class="icon-btn" data-stock="-1" data-id="${product.id}"
                      aria-label="Remove one unit of ${escapeHtml(product.name)}"${stock === 0 ? ' disabled' : ''}>−</button>
              <button type="button" class="icon-btn" data-stock="1" data-id="${product.id}"
                      aria-label="Add one unit of ${escapeHtml(product.name)}">+</button>
              <button type="button" class="btn-link-ink ms-2" data-restock="${product.id}">Restock</button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  document.getElementById('inv-count').textContent = `Showing ${rows.length} of ${PRODUCTS.length} pieces`;

  const units = rows.reduce((sum, product) => sum + stockOf(product), 0);
  document.getElementById('inv-foot').textContent =
    `${rows.length} pieces · ${units} units · ${money(rows.reduce((sum, p) => sum + stockOf(p) * p.price, 0))} retail`;
}

function adjustStock(id, delta) {
  const product = productById(id);
  if (!product) return;

  const next = Math.max(0, stockOf(product) + delta);
  setStock(id, next);

  renderInventorySummary();
  renderInventoryRows();

  toast(`${product.name}: ${next} unit${next === 1 ? '' : 's'} in stock.`, next === 0 ? 'warn' : null);
}

document.addEventListener('DOMContentLoaded', () => {
  if (!requireAuth()) return;

  /* Category filter options come from the catalogue */
  const categorySelect = document.getElementById('inv-category');
  categorySelect.innerHTML = ['All', ...CATEGORIES.slice(1)]
    .map(category => `<option value="${category}">Category: ${category === 'All' ? 'All' : category}</option>`)
    .join('');

  renderInventorySummary();
  renderInventoryRows();

  document.getElementById('inv-search').addEventListener('input', event => {
    invState.query = event.target.value;
    renderInventoryRows();
  });

  categorySelect.addEventListener('change', event => {
    invState.category = event.target.value;
    renderInventoryRows();
  });

  document.getElementById('inv-stock').addEventListener('change', event => {
    invState.stock = event.target.value;
    renderInventoryRows();
  });

  document.getElementById('inv-rows').addEventListener('click', event => {
    const stepButton = event.target.closest('[data-stock]');
    if (stepButton) {
      adjustStock(stepButton.dataset.id, Number(stepButton.dataset.stock));
      return;
    }

    const restock = event.target.closest('[data-restock]');
    if (restock) adjustStock(restock.dataset.restock, 10);
  });
});
