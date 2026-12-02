/* Renders the bilingual product catalog and keeps browser edits local to this device. */
(async () => {
  const [categories, products] = await Promise.all([
    fetch('data/categories.json').then(response => response.json()).then(data => data.items),
    fetch('data/products.json').then(response => response.json()).then(data => data.items)
  ]);
  const catalog = {
    categories: categories.map(category => ({
      ...category,
      products: products.filter(product => product.categoryId === category.id)
    }))
  };
  const storageKey = 'kimiton-catalog-edits-v2';
  const coverImages = catalog.categories.flatMap(category =>
    category.products.flatMap(product => product.images)
  );

  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const editable = (key, value, extra='') => `<span data-edit-key="${esc(key)}" contenteditable="true" ${extra}>${esc(value)}</span>`;

  document.getElementById('cover-grid').innerHTML = coverImages.map((image, i) =>
    `<figure><img src="${esc(image.src)}" alt="${esc(image.alt)}" loading="${i < 3 ? 'eager' : 'lazy'}"></figure>`
  ).join('');

  const nav = document.getElementById('category-nav');
  const container = document.getElementById('catalog');
  nav.innerHTML = catalog.categories.map(cat =>
    `<a href="#${esc(cat.id)}">${esc(cat.en)} · ${esc(cat.ar)}</a>`
  ).join('');

  container.innerHTML = catalog.categories.map(cat => `
    <section class="group" id="${esc(cat.id)}">
      <div class="group-title">
        <h2>${editable(`category-${cat.id}-en`, cat.en)}</h2>
        ${editable(`category-${cat.id}-ar`, cat.ar, 'class="arabic-title" dir="rtl"')}
        <small>${cat.products.length} ${cat.products.length === 1 ? 'model' : 'models'} · ${cat.products.length === 1 ? 'موديل' : 'موديلات'}</small>
      </div>
      ${cat.note ? `<div class="group-note">${editable(`category-${cat.id}-note`, cat.note)}</div>` : ''}
      <div class="products">${cat.products.map(product => renderProduct(product, cat.id)).join('')}</div>
    </section>
  `).join('');

  function renderProduct(product, categoryId) {
    const baseKey = `${categoryId}-${product.code}`;
    const specs = product.specs.map(({ label, value }, i) => `
      <li><b>${editable(`${baseKey}-label-${i}`, label)}</b>${editable(`${baseKey}-spec-${i}`, value)}</li>
    `).join('');
    return `
      <article class="product-card">
        <div class="product-gallery${product.images.length > 1 ? ' has-variants' : ''}"${product.images.length > 1 ? ' role="region" tabindex="0" aria-label="Product color images · صور ألوان المنتج، اسحب أفقيًا للتصفح"' : ''}>
          ${product.images.map(image => `
            <figure class="product-image">
              <img src="${esc(image.src)}" alt="${esc(image.alt)}" loading="lazy">
            </figure>
          `).join('')}
        </div>
        ${product.images.length > 1 ? '<div class="gallery-hint" aria-hidden="true">Swipe to view more · اسحب أفقيًا لعرض باقي الصور <span>↔</span></div>' : ''}
        <div class="product-info">
          <h3 class="product-name">${editable(`${baseKey}-name-en`, product.nameEn)}${editable(`${baseKey}-name-ar`, product.nameAr, 'class="arabic-title" dir="rtl"')}</h3>
          ${editable(`${baseKey}-code`, product.code, 'class="model-code"')}
          ${product.subtitle ? `<p class="subtitle">${editable(`${baseKey}-subtitle`, product.subtitle)}</p>` : ''}
          ${renderColors(product.images)}
          <ul class="specs">${specs}</ul>
          <div class="commercial-fields">
            <div class="field"><label for="price-${esc(product.code)}">Unit wholesale price · سعر الوحدة بالجملة</label><input id="price-${esc(product.code)}" data-edit-key="${esc(baseKey)}-price" aria-label="Unit wholesale price" value="${esc(product.unitPrice ?? '')}"></div>
            <div class="field"><label for="carton-${esc(product.code)}">Pieces / carton · العدد في الكرتون</label><input id="carton-${esc(product.code)}" data-edit-key="${esc(baseKey)}-carton" aria-label="Pieces per carton" value="${esc(product.piecesPerCarton ?? '')}"></div>
          </div>
        </div>
      </article>`;
  }

  const toolbar = document.querySelector('.toolbar');
  const sections = catalog.categories.map(category => document.getElementById(category.id));
  const categoryLinks = [...nav.querySelectorAll('a')];
  let scrollFrame = 0;

  function syncStickyOffset() {
    document.documentElement.style.setProperty('--toolbar-height', `${toolbar.offsetHeight}px`);
  }

  function updateActiveCategory() {
    const activationLine = toolbar.offsetHeight + nav.offsetHeight + 20;
    let activeIndex = 0;

    sections.forEach((section, index) => {
      if (section.getBoundingClientRect().top <= activationLine) activeIndex = index;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      activeIndex = sections.length - 1;
    }

    categoryLinks.forEach((link, index) => {
      const isActive = index === activeIndex;
      link.classList.toggle('is-active', isActive);
      if (isActive) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });

    const activeLink = categoryLinks[activeIndex];
    if (activeLink && nav.scrollWidth > nav.clientWidth) {
      const linkRect = activeLink.getBoundingClientRect();
      const navRect = nav.getBoundingClientRect();
      if (linkRect.left < navRect.left || linkRect.right > navRect.right) {
        nav.scrollBy({ left: linkRect.left - navRect.left - 16, behavior: 'smooth' });
      }
    }
  }

  function scheduleActiveCategoryUpdate() {
    if (scrollFrame) return;
    scrollFrame = window.requestAnimationFrame(() => {
      scrollFrame = 0;
      updateActiveCategory();
    });
  }

  function renderColors(images) {
    const colors = images
      .map((image, index) => ({ ...image, index }))
      .filter(image => image.color);
    if (!colors.length) return '';

    return `
      <section class="color-section" aria-label="Available colors · الألوان المتاحة">
        <div class="color-heading"><span>Colors</span><span dir="rtl">الألوان</span></div>
        <div class="color-options">
          ${colors.map((image, index) => `
            <button class="color-option${index === 0 ? ' is-selected' : ''}" type="button"
              data-image-index="${image.index}" aria-pressed="${index === 0 ? 'true' : 'false'}">
              <span class="color-swatch" style="--swatch:${esc(image.swatch || '#b8c2bb')}"></span>
              <span>${esc(image.color)}</span>
            </button>
          `).join('')}
        </div>
      </section>`;
  }

  function wireColorOptions() {
    document.querySelectorAll('.product-card').forEach(card => {
      const gallery = card.querySelector('.product-gallery');
      const images = [...gallery.querySelectorAll('.product-image')];
      const options = [...card.querySelectorAll('.color-option')];
      if (!options.length || !images.length) return;

      const selectOption = index => options.forEach(option => {
        const selected = Number(option.dataset.imageIndex) === index;
        option.classList.toggle('is-selected', selected);
        option.setAttribute('aria-pressed', String(selected));
      });

      options.forEach(option => option.addEventListener('click', () => {
        const image = images[Number(option.dataset.imageIndex)];
        if (!image) return;
        gallery.scrollTo({ left: image.offsetLeft - gallery.clientLeft, behavior: 'smooth' });
        selectOption(Number(option.dataset.imageIndex));
      }));

      let frame = 0;
      gallery.addEventListener('scroll', () => {
        if (frame) return;
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          const center = gallery.scrollLeft + gallery.clientWidth / 2;
          let nearestIndex = 0;
          let nearestDistance = Infinity;
          images.forEach((image, index) => {
            const distance = Math.abs(image.offsetLeft + image.offsetWidth / 2 - center);
            if (distance < nearestDistance) {
              nearestIndex = index;
              nearestDistance = distance;
            }
          });
          selectOption(nearestIndex);
        });
      }, { passive: true });
    });
  }

  function restoreEdits() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      document.querySelectorAll('[data-edit-key]').forEach(element => {
        const value = saved[element.dataset.editKey];
        if (value === undefined) return;
        if (element.matches('input')) element.value = value;
        else element.innerHTML = value;
      });
    } catch (error) {
      console.warn('Saved catalog edits could not be restored.', error);
    }
  }

  function saveEdits() {
    const values = {};
    document.querySelectorAll('[data-edit-key]').forEach(element => {
      values[element.dataset.editKey] = element.matches('input') ? element.value : element.innerHTML;
    });
    try { localStorage.setItem(storageKey, JSON.stringify(values)); }
    catch (error) { console.warn('Catalog edits could not be saved in this browser.', error); }
  }

  syncStickyOffset();
  wireColorOptions();
  restoreEdits();
  updateActiveCategory();
  window.addEventListener('resize', () => {
    syncStickyOffset();
    scheduleActiveCategoryUpdate();
  });
  window.addEventListener('scroll', scheduleActiveCategoryUpdate, { passive: true });
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) scheduleActiveCategoryUpdate();
  });
  document.addEventListener('input', event => {
    if (event.target.matches('[data-edit-key]')) saveEdits();
  });
})();
