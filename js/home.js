/* ==========================================================================
   KIRAZU APPAREL — home page
   Renders the featured products and handles the newsletter sign-up.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  /* Featured grid: first four pieces of the catalogue */
  const grid = document.getElementById('featured-grid');
  if (grid) {
    grid.innerHTML = PRODUCTS.slice(0, 4).map(productCard).join('');
  }

  /* Newsletter: front-end only confirmation */
  const form = document.getElementById('newsletter-form');
  if (form) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const input = document.getElementById('newsletter-email');
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());

      if (!valid) {
        input.classList.add('is-invalid');
        toast('Please enter a valid email address.', 'warn');
        return;
      }

      input.classList.remove('is-invalid');
      form.reset();
      toast('You are on the list. Watch your inbox for Drop 04.');
    });
  }
});
