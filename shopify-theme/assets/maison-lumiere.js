(function () {
  function calculateBundlePricing(qty, unitPriceCents) {
    const safeQty = Math.max(1, Math.floor(qty));
    const regular = safeQty * unitPriceCents;
    const trioCount = Math.floor(safeQty / 3);
    const rem = safeQty % 3;
    const discount = trioCount * 1500 + (rem === 2 ? 700 : 0);
    return {
      qty: safeQty,
      regular,
      discount,
      final: regular - discount,
    };
  }

  function formatUsd(cents) {
    return '$' + (cents / 100).toFixed(2) + ' USD';
  }

  // Product Page Bundle & Quantity Logic
  const pdp = document.querySelector('[data-ml-pdp]');
  if (pdp) {
    const unitPrice = parseInt(pdp.getAttribute('data-unit-price') || '2599', 10);
    const variantId = pdp.getAttribute('data-variant-id');
    const qtyInput = pdp.querySelector('[data-ml-qty-input]');
    const finalEl = pdp.querySelector('[data-ml-final-price]');
    const regEl = pdp.querySelector('[data-ml-regular-price]');
    const saveEl = pdp.querySelector('[data-ml-savings-label]');
    const bundleButtons = pdp.querySelectorAll('[data-ml-bundle-qty]');

    function syncQuantity(nextQty) {
      const pricing = calculateBundlePricing(nextQty, unitPrice);
      if (qtyInput) qtyInput.value = String(pricing.qty);
      if (finalEl) finalEl.textContent = formatUsd(pricing.final);
      if (regEl) {
        regEl.hidden = pricing.discount <= 0;
        regEl.textContent = formatUsd(pricing.regular);
      }
      if (saveEl) {
        saveEl.hidden = pricing.discount <= 0;
        saveEl.textContent = 'Save ' + formatUsd(pricing.discount);
      }
      bundleButtons.forEach((btn) => {
        const bQty = parseInt(btn.getAttribute('data-ml-bundle-qty') || '1', 10);
        btn.classList.toggle('is-active', bQty === pricing.qty);
      });
    }

    bundleButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const qty = parseInt(btn.getAttribute('data-ml-bundle-qty') || '1', 10);
        syncQuantity(qty);
      });
    });

    pdp.querySelector('[data-ml-qty-dec]')?.addEventListener('click', () => {
      const current = parseInt(qtyInput?.value || '1', 10);
      syncQuantity(Math.max(1, current - 1));
    });

    pdp.querySelector('[data-ml-qty-inc]')?.addEventListener('click', () => {
      const current = parseInt(qtyInput?.value || '1', 10);
      syncQuantity(current + 1);
    });

    pdp.querySelectorAll('[data-ml-thumb]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        const src = thumb.getAttribute('data-ml-thumb');
        const mainImg = document.getElementById('ml-main-product-img');
        if (src && mainImg) mainImg.setAttribute('src', src);
      });
    });

    pdp.querySelector('[data-ml-add-to-cart]')?.addEventListener('click', async () => {
      const qty = parseInt(qtyInput?.value || '1', 10);
      if (!variantId) return;
      await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ id: variantId, quantity: qty }] }),
      });
      await refreshCartDrawer();
      openCartDrawer();
    });

    pdp.querySelector('[data-ml-buy-now]')?.addEventListener('click', () => {
      const qty = parseInt(qtyInput?.value || '1', 10);
      if (!variantId) return;
      window.location.href = '/cart/' + variantId + ':' + qty;
    });

    syncQuantity(parseInt(qtyInput?.value || '3', 10));
  }

  // Cart Drawer Ajax API
  const drawer = document.querySelector('[data-ml-cart-drawer]');
  function openCartDrawer() {
    if (drawer) drawer.hidden = false;
  }
  function closeCartDrawer() {
    if (drawer) drawer.hidden = true;
  }
  document.querySelectorAll('[data-ml-cart-close]').forEach((el) => {
    el.addEventListener('click', closeCartDrawer);
  });

  async function refreshCartDrawer() {
    if (!drawer) return;
    const res = await fetch('/cart.js');
    const cart = await res.json();
    const itemsEl = drawer.querySelector('[data-ml-cart-items]');
    const summaryEl = drawer.querySelector('[data-ml-cart-summary]');
    if (!itemsEl || !summaryEl) return;

    if (!cart.items || cart.items.length === 0) {
      itemsEl.innerHTML = '<p>Your bag is currently empty.</p>';
      summaryEl.innerHTML = '';
      return;
    }

    itemsEl.innerHTML = cart.items
      .map(
        (item) =>
          '<div style="display:flex;justify-content:space-between;margin-bottom:16px;">' +
          '<div><strong>' + item.product_title + '</strong><div>Qty: ' + item.quantity + '</div></div>' +
          '<div>' + formatUsd(item.final_line_price) + '</div>' +
          '</div>'
      )
      .join('');

    summaryEl.innerHTML =
      '<div style="display:flex;justify-content:space-between;margin-bottom:12px;">' +
      '<span>Total</span><strong>' + formatUsd(cart.total_price) + '</strong>' +
      '</div>';
  }

  // Predictive Search Overlay
  const searchOverlay = document.querySelector('[data-ml-search-overlay]');
  const searchInput = document.querySelector('[data-ml-search-input]');
  const searchResults = document.querySelector('[data-ml-search-results]');

  document.querySelector('[data-ml-search-open]')?.addEventListener('click', () => {
    if (searchOverlay) {
      searchOverlay.hidden = false;
      searchInput?.focus();
    }
  });

  document.querySelector('[data-ml-search-close]')?.addEventListener('click', () => {
    if (searchOverlay) searchOverlay.hidden = true;
  });

  searchInput?.addEventListener('input', async (e) => {
    const q = e.target.value.trim();
    if (!searchResults) return;
    if (!q) {
      searchResults.innerHTML = '';
      return;
    }
    const res = await fetch('/search/suggest.json?q=' + encodeURIComponent(q) + '&resources[type]=product');
    const data = await res.json();
    const products = data?.resources?.results?.products || [];
    searchResults.innerHTML = products
      .map(
        (p) =>
          '<a href="' + p.url + '" style="display:block;padding:10px 0;color:#111;text-decoration:none;border-bottom:1px solid #e6e1d8;">' +
          p.title +
          '</a>'
      )
      .join('');
  });
})();
