/* Renders the bilingual product catalog and keeps browser edits local to this device. */
(() => {
  const catalog = window.KIMITON_CATALOG;
  const storageKey = 'kimiton-catalog-edits-v2';
  const coverImages = [
    ['assets/kettle-reference.jpg', 'Kimiton kettle'],
    ['assets/blender-reference.jpg', 'Kimiton blender'],
    ['assets/iron-reference.jpg', 'Kimiton iron'],
    ['assets/hand-blender-set.png', 'Hand blender with grinder attachment'],
    ['assets/hand-mixer.png', 'Kimiton hand mixer']
  ];

  const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const editable = (key, value, extra='') => `<span data-edit-key="${esc(key)}" contenteditable="true" ${extra}>${esc(value)}</span>`;

  document.getElementById('cover-grid').innerHTML = coverImages.map(([src, alt], i) =>
    `<figure><img src="${src}" alt="${esc(alt)}" loading="${i ? 'lazy' : 'eager'}"></figure>`
  ).join('');

  const nav = document.getElementById('category-nav');
  const container = document.getElementById('catalog');
  nav.innerHTML = catalog.categories.map(cat =>
    `<a href="#${esc(cat.id)}">${esc(cat.en)} · ${esc(cat.ar)}</a>`
  ).join('');

  container.innerHTML = catalog.categories.map((cat, catIndex) => `
    <section class="group" id="${esc(cat.id)}">
      <div class="group-title">
        <h2>${editable(`category-${cat.id}-en`, cat.en)}</h2>
        ${editable(`category-${cat.id}-ar`, cat.ar, 'class="arabic-title" dir="rtl"')}
        <small>${cat.products.length} ${cat.products.length === 1 ? 'model' : 'models'} · ${cat.products.length === 1 ? 'موديل' : 'موديلات'}</small>
      </div>
      ${cat.note ? `<div class="group-note">${editable(`category-${cat.id}-note`, cat.note)}</div>` : ''}
      <div class="products">${cat.products.map((product, productIndex) => renderProduct(product, cat.id, productIndex)).join('')}</div>
    </section>
  `).join('');

  function renderProduct(product, categoryId, productIndex) {
    const baseKey = `${categoryId}-${product.code}`;
    const specs = product.specs.map(([label, value], i) => `
      <li><b>${editable(`${baseKey}-label-${i}`, label)}</b>${editable(`${baseKey}-spec-${i}`, value)}</li>
    `).join('');
    return `
      <article class="product-card">
        <div class="photo"><img src="${esc(product.image)}" alt="${esc(product.imageAlt)}" loading="lazy"></div>
        <div class="product-info">
          <h3 class="product-name">${editable(`${baseKey}-name-en`, product.nameEn)}${editable(`${baseKey}-name-ar`, product.nameAr, 'class="arabic-title" dir="rtl"')}</h3>
          ${editable(`${baseKey}-code`, product.code, 'class="model-code"')}
          ${product.subtitle ? `<p class="subtitle">${editable(`${baseKey}-subtitle`, product.subtitle)}</p>` : ''}
          <ul class="specs">${specs}</ul>
          <div class="commercial-fields">
            <div class="field"><label for="price-${esc(product.code)}">Unit wholesale price · سعر الوحدة بالجملة</label><input id="price-${esc(product.code)}" data-edit-key="${esc(baseKey)}-price" aria-label="Unit wholesale price"></div>
            <div class="field"><label for="carton-${esc(product.code)}">Pieces / carton · العدد في الكرتون</label><input id="carton-${esc(product.code)}" data-edit-key="${esc(baseKey)}-carton" aria-label="Pieces per carton"></div>
          </div>
        </div>
      </article>`;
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

  restoreEdits();
  document.addEventListener('input', event => {
    if (event.target.matches('[data-edit-key]')) saveEdits();
  });
})();
