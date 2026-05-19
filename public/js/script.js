// Example starter JavaScript for disabling form submissions if there are invalid fields
(() => {
  'use strict'

  // Fetch all the forms we want to apply custom Bootstrap validation styles to
  const forms = document.querySelectorAll('.needs-validation')

  // Loop over them and prevent submission
  Array.from(forms).forEach(form => {
    form.addEventListener('submit', event => {
      if (!form.checkValidity()) {
        event.preventDefault()
        event.stopPropagation()
      }

      form.classList.add('was-validated')
    }, false)
  })
})()

// Global theme toggle (works on all pages)
document.addEventListener('DOMContentLoaded', () => {
  const themeToggleBtn = document.getElementById('themeToggle');
  function setThemeGlobal(t) {
    if (t === 'dark') {
      document.body.classList.add('dark');
      localStorage.setItem('theme','dark');
      if (themeToggleBtn) themeToggleBtn.textContent = 'Light';
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme','light');
      if (themeToggleBtn) themeToggleBtn.textContent = 'Dark';
    }
    window.dispatchEvent(new CustomEvent('themechange', { detail: { theme: t } }));
  }
  const cur = localStorage.getItem('theme') || 'light';
  setThemeGlobal(cur);
  themeToggleBtn && themeToggleBtn.addEventListener('click', () => {
    const next = document.body.classList.contains('dark') ? 'light' : 'dark';
    setThemeGlobal(next);
  });
});

// Listings page client-side filtering, search, price toggle and theme
document.addEventListener('DOMContentLoaded', () => {
  const listingsGrid = document.getElementById('listingsGrid');
  if (!listingsGrid) return; // not on listings page

  const TAX_RATE = 0.18; // 18% tax

  const cards = Array.from(document.querySelectorAll('.listing-card'));

  // build tag set
  const tagSet = new Set();
  cards.forEach(c => {
    const tags = (c.dataset.tags || '').split(',').map(t => t.trim()).filter(Boolean);
    tags.forEach(t => tagSet.add(t));
  });

  const tagFiltersEl = document.getElementById('tagFilters');
  if (tagFiltersEl) {
    tagSet.forEach(tag => {
      const btn = document.createElement('button');
      btn.className = 'btn btn-sm btn-outline-primary me-1 mb-1 tag-filter-btn';
      btn.type = 'button';
      btn.textContent = tag;
      btn.dataset.tag = tag;
      tagFiltersEl.appendChild(btn);
    });
  }

  let activeTags = new Set();

  tagFiltersEl.addEventListener('click', (e) => {
    if (!e.target.classList.contains('tag-filter-btn')) return;
    const tag = e.target.dataset.tag;
    if (activeTags.has(tag)) {
      activeTags.delete(tag);
      e.target.classList.remove('active');
    } else {
      activeTags.add(tag);
      e.target.classList.add('active');
    }
    applyFilters();
  });

  const pageSearch = document.getElementById('pageSearch');
  pageSearch && pageSearch.addEventListener('input', () => applyFilters());

  const togglePriceDisplay = document.getElementById('togglePriceDisplay');
  togglePriceDisplay && togglePriceDisplay.addEventListener('change', (e) => {
    const showAfterTaxes = e.target.checked;
    cards.forEach(c => {
      const priceEl = c.querySelector('.price-value');
      const basePrice = Number(c.dataset.price || 0);
      if (showAfterTaxes) {
        const taxed = Math.round(basePrice * (1 + TAX_RATE));
        priceEl.textContent = taxed.toLocaleString('en-IN');
      } else {
        priceEl.textContent = basePrice.toLocaleString('en-IN');
      }
    });
  });

  // global search in navbar
  const globalSearch = document.getElementById('globalSearch');
  globalSearch && globalSearch.addEventListener('input', (e) => {
    if (pageSearch) pageSearch.value = e.target.value;
    applyFilters();
  });

  function applyFilters() {
    const q = (pageSearch && pageSearch.value || '').toLowerCase();
    cards.forEach(c => {
      const title = c.dataset.title || '';
      const location = c.dataset.location || '';
      const tags = (c.dataset.tags || '').toLowerCase();
      // tag filter
      let tagOk = true;
      if (activeTags.size > 0) {
        tagOk = Array.from(activeTags).every(t => tags.includes(t.toLowerCase()));
      }
      const textOk = (!q) || title.includes(q) || location.includes(q) || tags.includes(q);
      if (tagOk && textOk) {
        c.style.display = '';
      } else {
        c.style.display = 'none';
      }
    });
  }

  // end listings DOMContentLoaded

});