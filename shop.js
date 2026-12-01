/* ==========================================================================
   KIRAZU APPAREL — shop page
   Category filter, keyword search and sorting, all rendered client-side.
   ========================================================================== */

const shopState = {
  category: 'All',
  query: '',
  sort: 'featured'
};

/** Read ?category=Tees from the URL so footer links can pre-filter the grid. */
function initialCategory() {
  const params = new URLSearchParams(location.search);
  const requested = params.get('category');
  return CATEGORIES.includes(requested) ? requested : 'All';
}

function renderCategoryChips() {
  const host = document.getElementById('category-chips');
  host.innerHTML = CATEGORIES.map(category => {
    const count = category === 'All'
      ? PRODUCTS.length
      : PRODUCTS.filter(p => p.category === category).length;
    return `
      <button type="button" class="chip${shopState.category === category ? ' is-active' : ''}"
              data-category="${category}">
        ${category}<span class="chip-count">${count}</span>
      </button>`;
  }).join('');
}

function visibleProducts() {
  const query = shopState.query.trim().toLowerCase();

  let list = PRODUCTS.filter(product => {
    const inCategory = shopState.category === 'All' || product.category === shopState.category;
    const inSearch = !query || [product.name, product.category, product.colour, product.meta]
      .join(' ').toLowerCase().includes(query);
    return inCategory && inSearch;
  });

  switch (shopState.sort) {
    case 'price-asc': list = list.slice().sort((a, b) => a.price - b.price); break;
    case 'price-desc': list = list.slice().sort((a, b) => b.price - a.price); break;
    case 'name': list = list.slice().sort((a, b) => a.name.localeCompare(b.name)); break;
    default: /* featured: catalogue order */ break;
  }

  return list;
}

function renderShop() {
  const list = visibleProducts();
  const grid = document.getElementById('shop-grid');
  const empty = document.getElementById('shop-empty');
  const count = document.getElementById('result-count');

  grid.innerHTML = list.map(productCard).join('');
  empty.classList.toggle('d-none', list.length !== 0);

  const label = shopState.category === 'All' ? 'all categories' : shopState.category.toLowerCase();
  count.textContent = `Showing ${list.length} of ${PRODUCTS.length} pieces · ${label}`;

  renderCategoryChips();
}

document.addEventListener('DOMContentLoaded', () => {
  shopState.category = initialCategory();

  renderShop();

  document.getElementById('category-chips').addEventListener('click', event => {
    const chip = event.target.closest('[data-category]');
    if (!chip) return;

    shopState.category = chip.dataset.category;

    /* Keep the URL shareable without reloading the page */
    const url = new URL(location.href);
    if (shopState.category === 'All') url.searchParams.delete('category');
    else url.searchParams.set('category', shopState.category);
    history.replaceState({}, '', url);

    renderShop();
  });

  document.getElementById('shop-search').addEventListener('input', event => {
    shopState.query = event.target.value;
    renderShop();
  });

  document.getElementById('shop-sort').addEventListener('change', event => {
    shopState.sort = event.target.value;
    renderShop();
  });

  document.getElementById('clear-filters').addEventListener('click', () => {
    shopState.category = 'All';
    shopState.query = '';
    shopState.sort = 'featured';
    document.getElementById('shop-search').value = '';
    document.getElementById('shop-sort').value = 'featured';
    history.replaceState({}, '', location.pathname);
    renderShop();
  });
});
