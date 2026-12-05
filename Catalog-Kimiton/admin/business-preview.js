/* Customers / Invoices / Inventory — VISUAL PREVIEW ONLY.
   Fake data lives in memory; nothing is saved or sent anywhere. Reloading resets it. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => Math.round(n).toLocaleString('en-US');
  const TODAY = new Date().toISOString().slice(0, 10);

  const st = document.createElement('style');
  st.textContent = '#content input:not([type=checkbox]), #content select { background: var(--panel); color: var(--ink); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; font: inherit; color-scheme: light dark; } #content input:disabled { opacity: .5; } #content input::placeholder { color: var(--muted); } #content option { background: var(--panel); color: var(--ink); } #content input[type=checkbox] { accent-color: var(--green); }';
  document.head.appendChild(st);

  const bp = {
    ready: false, products: [], view: '', sub: '',
    q: '', place: 'all', cust: null, inv: null, invDraft: null, loc: 0, locQ: '',
    customers: [], invoices: [], locations: ['Main warehouse · المخزن الرئيسي', 'Returns · المرتجعات'], stock: [{}, {}], moves: []
  };

  const PLACES = ['Cairo · القاهرة', 'Giza · الجيزة', 'Alexandria · الإسكندرية', 'Mansoura · المنصورة', 'Assiut · أسيوط', 'Tanta · طنطا'];
  const pName = p => p ? (p.nameEn || p.nameAr || p.code || '—') : '—';
  const pKey = p => p.code || p.nameEn;

  function seed(products) {
    if (bp.ready) { bp.products = products; return; }
    bp.products = products;
    const names = [['Al-Nour Trading', 'النور للتجارة', 'Trader'], ['El-Salam Electric', 'السلام للكهرباء', 'Trader'], ['Delta Home', 'دلتا هوم', 'Trader'],
      ['Upper Egypt Market', 'سوق الصعيد', 'Trader'], ['Mr. Hassan', 'أ. حسن', 'Individual'], ['Mrs. Mona', 'مدام منى', 'Individual'], ['Tanta Electronics', 'طنطا للإلكترونيات', 'Trader']];
    bp.customers = names.map((n, i) => ({ code: 'C-' + String(i + 1).padStart(3, '0'), en: n[0], ar: n[1], type: n[2], phone: '01' + (0 + i % 3) + String(1112233 + i * 1111111).slice(0, 8), place: PLACES[[0, 2, 3, 4, 1, 1, 5][i]], note: '' }));
    const P = i => products.length ? products[i % products.length] : null;
    const mk = (id, c, d, lines, vat, disc, paid) => ({ id, c, date: d, lines: lines.map(l => ({ p: P(l[0]), unit: l[1], qty: l[2], price: l[3] })), vat, disc, paid, loc: 0 });
    const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
    bp.invoices = [
      mk(1006, 0, d(2), [[0, 'carton', 10, 1199], [3, 'carton', 5, 1499]], 14, 0, 0),
      mk(1005, 1, d(4), [[1, 'carton', 8, 1099], [4, 'piece', 30, 799]], 14, 0, 20000),
      mk(1004, 2, d(9), [[2, 'carton', 12, 799]], 0, 5, 20000),
      mk(1003, 3, d(40), [[5, 'carton', 4, 1699]], 14, 0, 10000),
      mk(1002, 4, d(52), [[3, 'piece', 6, 1499]], 0, 0, 0),
      mk(1001, 0, d(60), [[0, 'carton', 6, 1199]], 14, 0, 9000)
    ];
    products.forEach((p, i) => { bp.stock[0][pKey(p)] = (i * 37 + 120) % 400 + 60; bp.stock[1][pKey(p)] = i % 3 ? 0 : 6 + i; });
    bp.moves = [{ d: d(1), t: 'Receive · استلام', p: P(0), loc: 0, q: 600, u: 'piece' }, { d: d(3), t: 'Return · مرتجع', p: P(2), loc: 1, q: 12, u: 'piece' }];
    bp.ready = true;
  }

  const ppc = p => +(p && p.piecesPerCarton) || 1;
  const lineTotal = l => l.qty * (l.unit === 'carton' ? ppc(l.p) : 1) * l.price;
  const invTotals = i => { const sub = i.lines.reduce((s, l) => s + lineTotal(l), 0); const after = sub * (1 - (i.disc || 0) / 100); const vat = after * (i.vat || 0) / 100; return { sub, vat, total: after + vat }; };
  const invRem = i => invTotals(i).total - i.paid;
  const invStatus = i => { const r = invRem(i); return r <= 0.5 ? ['Paid · مدفوعة', 'green'] : i.paid > 0 ? ['Partial · جزئي', ''] : ['Unpaid · غير مدفوعة', 'warn']; };
  const age = d => Math.floor((Date.now() - new Date(d)) / 864e5);
  const custBal = ci => bp.invoices.filter(i => i.c === ci).reduce((s, i) => s + invRem(i), 0);
  const custTotal = ci => bp.invoices.filter(i => i.c === ci).reduce((s, i) => s + invTotals(i).total, 0);
  const custStatus = ci => {
    const late = bp.invoices.some(i => i.c === ci && invRem(i) > 0.5 && age(i.date) > 30);
    const b = custBal(ci);
    return late ? ['Overdue · متأخر', 'warn'] : b > 0.5 ? ['Has balance · عليه رصيد', ''] : ['Clear · مسدد', 'green'];
  };
  const stockPieces = (li, p) => (bp.stock[li] && bp.stock[li][pKey(p)]) || 0;
  const fmtStock = (p, pcs) => { const c = ppc(p); return c > 1 ? `${Math.floor(pcs / c)} ctn + ${pcs % c} pcs` : `${pcs} pcs`; };

  const banner = `<div class="checklist" style="margin:0 0 14px"><strong>Preview only · معاينة فقط</strong>Sample data — nothing here is saved or sent. · بيانات تجريبية، لا يتم حفظ أي شيء.</div>`;
  const search = ph => `<label class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input data-bp-q type="search" placeholder="${ph}" value="${esc(bp.q)}"></label>`;
  const field = (label, html) => `<div class="field"><label>${label}</label>${html}</div>`;
  const tag = (t, c) => `<span class="tag ${c}">${t}</span>`;

  // ---------- Customers ----------
  function customersView() {
    if (bp.cust !== null) return customerDetail();
    const q = bp.q.trim().toLowerCase();
    const list = bp.customers.map((c, i) => ({ c, i })).filter(({ c }) =>
      (bp.place === 'all' || c.place === bp.place) && (!q || [c.code, c.en, c.ar, c.phone].some(v => String(v).toLowerCase().includes(q))));
    const chips = ['all', ...PLACES].map(p => `<button class="chip" type="button" data-bp-place="${esc(p)}" aria-pressed="${bp.place === p}">${p === 'all' ? 'All places · كل الأماكن' : esc(p)}<span class="n">${p === 'all' ? bp.customers.length : bp.customers.filter(c => c.place === p).length}</span></button>`).join('');
    const rows = list.map(({ c, i }) => { const s = custStatus(i); return `<tr data-bp-cust="${i}"><td><span class="code">${c.code}</span></td><td><div class="name-en">${esc(c.en)}</div><div class="name-ar">${esc(c.ar)}</div></td><td>${c.type === 'Trader' ? 'Trader · تاجر' : 'Individual · فرد'}</td><td>${esc(c.phone)}</td><td>${esc(c.place)}</td><td class="price">${money(custTotal(i))}</td><td class="price">${money(custBal(i))}</td><td>${tag(s[0], s[1])}</td></tr>`; }).join('');
    return `${banner}<div class="toolbar">${search('Search name, code, phone… · ابحث')}<button class="btn primary" type="button" data-bp-newcust>+ New customer · عميل جديد</button></div>
      <div class="chips">${chips}</div>
      <div class="card">${list.length ? `<table><thead><tr><th>Code · الكود</th><th>Name · الاسم</th><th>Type · النوع</th><th>Phone · الرقم</th><th>Place · المكان</th><th>Purchases · المشتريات</th><th>Balance · الرصيد</th><th>Status · الحالة</th></tr></thead><tbody>${rows}</tbody></table>` : `<div class="empty">No customers · لا يوجد عملاء</div>`}</div>`;
  }
  function customerDetail() {
    const i = bp.cust, c = i === 'new' ? bp.newCust : bp.customers[i];
    if (i === 'new') return `${banner}<div class="toolbar"><button class="btn" type="button" data-bp-back>← Back · رجوع</button><span class="spacer"></span><button class="btn primary" type="button" data-bp-savecust>Save · حفظ</button></div>
      <div class="card" style="padding:18px"><div class="grid-2">
        ${field('Name (English) · الاسم', `<input data-bp-nc="en" value="${esc(c.en)}">`)}${field('Name (Arabic) · الاسم بالعربي', `<input data-bp-nc="ar" dir="rtl" value="${esc(c.ar)}">`)}
        ${field('Code · الكود', `<input data-bp-nc="code" value="${esc(c.code)}">`)}${field('Phone · الرقم', `<input data-bp-nc="phone" value="${esc(c.phone)}">`)}
        ${field('Type · النوع', `<select data-bp-nc="type"><option value="Trader" ${c.type === 'Trader' ? 'selected' : ''}>Trader · تاجر</option><option value="Individual" ${c.type === 'Individual' ? 'selected' : ''}>Individual · فرد</option></select>`)}
        ${field('Place · المكان', `<select data-bp-nc="place">${PLACES.map(p => `<option ${p === c.place ? 'selected' : ''}>${p}</option>`).join('')}</select>`)}
      </div></div>`;
    const s = custStatus(i), inv = bp.invoices.filter(x => x.c === i);
    return `${banner}<div class="toolbar"><button class="btn" type="button" data-bp-back>← Back · رجوع</button><span class="spacer"></span><button class="btn primary" type="button" data-bp-newinv="${i}">+ New invoice · فاتورة جديدة</button></div>
      <div class="card" style="padding:18px;margin-bottom:16px"><div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">
        <div><div class="name-en" style="font-size:18px">${esc(c.en)}</div><div class="name-ar">${esc(c.ar)}</div></div>
        <span class="code">${c.code}</span><span>${esc(c.phone)}</span><span>${esc(c.place)}</span><span>${c.type === 'Trader' ? 'Trader · تاجر' : 'Individual · فرد'}</span>
        <span class="spacer" style="flex:1"></span>${tag(s[0], s[1])}<div><div class="name-ar">Balance · الرصيد</div><div class="price" style="font-size:20px">${money(custBal(i))} EGP</div></div></div></div>
      <div class="card"><table><thead><tr><th>#</th><th>Date · التاريخ</th><th>Total · الإجمالي</th><th>Paid · المدفوع</th><th>Remaining · المتبقي</th><th>Status · الحالة</th></tr></thead><tbody>
      ${inv.map(x => { const st = invStatus(x); return `<tr data-bp-inv="${x.id}"><td>#${x.id}</td><td>${x.date}</td><td class="price">${money(invTotals(x).total)}</td><td class="price">${money(x.paid)}</td><td class="price">${money(invRem(x))}</td><td>${tag(st[0], st[1])}</td></tr>`; }).join('') || `<tr><td colspan="6" class="empty">No invoices yet · لا توجد فواتير</td></tr>`}</tbody></table></div>`;
  }

  // ---------- Invoices ----------
  function invoicesView() {
    if (bp.invDraft) return invoiceForm();
    if (bp.inv !== null) return invoiceDetail();
    const q = bp.q.trim().toLowerCase();
    const list = bp.invoices.filter(i => !q || String(i.id).includes(q) || bp.customers[i.c].en.toLowerCase().includes(q) || bp.customers[i.c].ar.includes(q));
    return `${banner}<div class="toolbar">${search('Search invoice # or customer · ابحث')}<button class="btn primary" type="button" data-bp-newinv="">+ New invoice · فاتورة جديدة</button></div>
      <div class="card"><table><thead><tr><th>#</th><th>Customer · العميل</th><th>Date · التاريخ</th><th>Total · الإجمالي</th><th>Paid · المدفوع</th><th>Remaining · المتبقي</th><th>Status · الحالة</th></tr></thead><tbody>
      ${list.map(x => { const st = invStatus(x), c = bp.customers[x.c]; return `<tr data-bp-inv="${x.id}"><td>#${x.id}</td><td><div class="name-en">${esc(c.en)}</div><div class="name-ar">${esc(c.ar)}</div></td><td>${x.date}</td><td class="price">${money(invTotals(x).total)}</td><td class="price">${money(x.paid)}</td><td class="price">${money(invRem(x))}</td><td>${tag(st[0], st[1])}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function invoiceForm() {
    const d = bp.invDraft, t = invTotals(d);
    const prodOpts = sel => bp.products.map((p, k) => `<option value="${k}" ${bp.products[k] === sel ? 'selected' : ''}>${esc(pName(p))}${p.code ? ' · ' + esc(p.code) : ''}</option>`).join('');
    const lines = d.lines.map((l, k) => `<tr style="cursor:default"><td><select data-bp-line="${k}" data-f="p">${prodOpts(l.p)}</select></td>
      <td><select data-bp-line="${k}" data-f="unit"><option value="carton" ${l.unit === 'carton' ? 'selected' : ''}>Carton · كرتونة</option><option value="piece" ${l.unit === 'piece' ? 'selected' : ''}>Piece · قطعة</option></select></td>
      <td><input data-bp-line="${k}" data-f="qty" type="number" min="1" value="${l.qty}" style="width:80px"></td>
      <td><input data-bp-line="${k}" data-f="price" type="number" min="0" value="${l.price}" style="width:110px"></td>
      <td class="price" data-bp-lt="${k}">${money(lineTotal(l))}</td><td><button class="btn ghost sm danger" type="button" data-bp-rmline="${k}" ${d.lines.length < 2 ? 'disabled' : ''}>✕</button></td></tr>`).join('');
    return `${banner}<div class="toolbar"><button class="btn" type="button" data-bp-back>← Back · رجوع</button><span class="spacer"></span><button class="btn primary" type="button" data-bp-saveinv>Save invoice · حفظ الفاتورة</button></div>
      <div class="card" style="padding:18px"><div class="grid-2">
        ${field('Customer · العميل', `<select data-bp-d="c">${bp.customers.map((c, i) => `<option value="${i}" ${d.c === i ? 'selected' : ''}>${esc(c.en)} · ${esc(c.ar)}</option>`).join('')}</select>`)}
        ${field('Invoice date · تاريخ الفاتورة', `<input data-bp-d="date" type="date" value="${d.date}">`)}
        ${field('Take stock from · السحب من', `<select data-bp-d="loc">${bp.locations.map((n, i) => `<option value="${i}" ${d.loc === i ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`)}
      </div>
      <table style="margin-top:14px"><thead><tr><th>Product · المنتج</th><th>Unit · الوحدة</th><th>Qty · الكمية</th><th>Price / piece · سعر القطعة (قابل للتعديل)</th><th>Total · الإجمالي</th><th></th></tr></thead><tbody>${lines}</tbody></table>
      <button class="btn sm" type="button" data-bp-addline style="margin-top:10px">+ Add product · إضافة منتج</button>
      <div style="margin-inline-start:auto;max-width:360px;margin-top:18px;display:grid;gap:8px">
        <div style="display:flex;justify-content:space-between"><span>Subtotal · المجموع</span><b class="price" data-bp-sub>${money(t.sub)}</b></div>
        <label style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Discount % · خصم</span><input data-bp-d="disc" type="number" min="0" max="100" value="${d.disc}" style="width:90px"></label>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><label style="display:flex;align-items:center;gap:6px"><input data-bp-d="vatOn" type="checkbox" ${d.vat > 0 ? 'checked' : ''}> VAT · ضريبة %</label><input data-bp-d="vat" type="number" min="0" max="100" value="${d.vat}" style="width:90px" ${d.vat > 0 ? '' : 'disabled'}></div>
        <div style="display:flex;justify-content:space-between;font-size:18px"><b>Total · الإجمالي</b><b class="price"><span data-bp-total>${money(t.total)}</span> EGP</b></div>
        <label style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Paid now · المدفوع الآن</span><input data-bp-d="paid" type="number" min="0" value="${d.paid}" style="width:130px"></label>
        <div style="display:flex;justify-content:space-between"><b>Remaining · المتبقي</b><b class="price" style="color:var(--danger)" data-bp-rem>${money(Math.max(0, t.total - d.paid))}</b></div>
      </div></div>`;
  }
  function invoiceDetail() {
    const x = bp.invoices.find(i => i.id === bp.inv), c = bp.customers[x.c], t = invTotals(x), st = invStatus(x);
    return `${banner}<div class="toolbar"><button class="btn" type="button" data-bp-back>← Back · رجوع</button><span class="spacer"></span><button class="btn" type="button" data-bp-fake="Payment recording will be added · تسجيل دفعة هيتضاف">+ Record payment · تسجيل دفعة</button><button class="btn" type="button" data-bp-fake="PDF / WhatsApp will be added · PDF وواتساب هيتضافوا">PDF / WhatsApp</button></div>
      <div class="card" style="padding:22px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:3px solid var(--green);padding-bottom:12px;margin-bottom:14px">
        <div><div style="font-size:24px;font-weight:700;letter-spacing:2px">KIMITON</div><div class="name-ar">Kimiton Electric · Middle East Agent</div></div>
        <div style="text-align:end"><b>Invoice · فاتورة #${x.id}</b><div class="name-ar">${x.date}</div>${tag(st[0], st[1])}</div></div>
        <div style="margin-bottom:12px"><div class="name-ar">Bill to · الفاتورة إلى</div><b>${esc(c.en)} · ${esc(c.ar)}</b><div>${esc(c.phone)} · ${esc(c.place)}</div></div>
        <table><thead><tr><th>Product · المنتج</th><th>Qty · الكمية</th><th>Price · السعر</th><th>Total · الإجمالي</th></tr></thead><tbody>
        ${x.lines.map(l => `<tr style="cursor:default"><td>${esc(pName(l.p))}</td><td>${l.qty} ${l.unit === 'carton' ? 'ctn × ' + ppc(l.p) : 'pcs'}</td><td class="price">${money(l.price)}</td><td class="price">${money(lineTotal(l))}</td></tr>`).join('')}</tbody></table>
        <div style="margin-inline-start:auto;max-width:300px;margin-top:14px;display:grid;gap:6px">
          <div style="display:flex;justify-content:space-between"><span>Subtotal</span><span class="price">${money(t.sub)}</span></div>
          ${x.disc ? `<div style="display:flex;justify-content:space-between"><span>Discount ${x.disc}%</span><span class="price">-${money(t.sub * x.disc / 100)}</span></div>` : ''}
          ${x.vat ? `<div style="display:flex;justify-content:space-between"><span>VAT ${x.vat}%</span><span class="price">${money(t.vat)}</span></div>` : ''}
          <div style="display:flex;justify-content:space-between;font-size:18px"><b>Total · الإجمالي</b><b class="price">${money(t.total)} EGP</b></div>
          <div style="display:flex;justify-content:space-between"><span>Paid · المدفوع</span><span class="price">${money(x.paid)}</span></div>
          <div style="display:flex;justify-content:space-between"><b>Remaining · المتبقي</b><b class="price" style="color:var(--danger)">${money(invRem(x))}</b></div></div></div>`;
  }

  // ---------- Inventory ----------
  function inventoryView() {
    const q = bp.q.trim().toLowerCase();
    const tabs = bp.locations.map((n, i) => `<button class="chip" type="button" data-bp-loc="${i}" aria-pressed="${bp.loc === i}">${esc(n)}</button>`).join('') + `<button class="chip" type="button" data-bp-addloc>+ Add location · مكان جديد</button>`;
    const list = bp.products.filter(p => !q || [p.code, p.nameEn, p.nameAr].some(v => String(v || '').toLowerCase().includes(q)));
    const rows = list.map(p => { const pcs = stockPieces(bp.loc, p), low = pcs < 60; return `<tr style="cursor:default"><td><div class="name-en">${esc(pName(p))}</div><div class="name-ar">${esc(p.nameAr || '')}</div></td><td><span class="code">${esc(p.code || '—')}</span></td><td class="price">${pcs}</td><td>${esc(fmtStock(p, pcs))}</td><td>${bp.loc === 0 ? (pcs === 0 ? tag('Out · نفد', 'warn') : low ? tag('Low · قليل', 'warn') : tag('OK · متاح', 'green')) : tag('—', '')}</td></tr>`; }).join('');
    return `${banner}<div class="toolbar">${search('Search product · ابحث')}<button class="btn primary" type="button" data-bp-fake="Receive stock form will be added · نموذج استلام بضاعة هيتضاف">+ Receive stock · استلام بضاعة</button><button class="btn" type="button" data-bp-fake="Return form will be added · نموذج مرتجع هيتضاف">↩ Return · مرتجع</button></div>
      <div class="chips">${tabs}</div>
      <div class="card"><table><thead><tr><th>Product · المنتج</th><th>Code · الكود</th><th>Pieces · قطعة</th><th>Cartons · كراتين</th><th>Status · الحالة</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="empty">No products · لا توجد منتجات</td></tr>`}</tbody></table></div>
      <div class="section" style="margin-top:18px"><div class="section-head"><h3>Recent movements · آخر الحركات</h3><span>Invoices deduct stock automatically · الفاتورة بتنقص المخزون تلقائياً</span></div>
      <div class="card"><table><thead><tr><th>Date</th><th>Type · النوع</th><th>Product</th><th>Location</th><th>Qty</th></tr></thead><tbody>${bp.moves.map(m => `<tr style="cursor:default"><td>${m.d}</td><td>${m.t}</td><td>${esc(pName(m.p))}</td><td>${esc(bp.locations[m.loc])}</td><td class="price">${m.q} ${m.u === 'carton' ? 'ctn' : 'pcs'}</td></tr>`).join('')}</tbody></table></div></div>`;
  }

  // ---------- wiring ----------
  const TITLES = {
    customers: ['Customers · العملاء', 'Names, places and account status · الأسماء والأماكن وحالة الحساب'],
    invoices: ['Invoices · الفواتير', 'Create invoices from your catalog · فواتير من الكتالوج'],
    inventory: ['Inventory · المخزن', 'Stock by location, in pieces and cartons · المخزون بالقطعة والكرتونة']
  };
  function paint() {
    const v = bp.view;
    $('#page-title').textContent = TITLES[v][0];
    $('#page-sub').textContent = TITLES[v][1];
    const html = v === 'customers' ? customersView() : v === 'invoices' ? invoicesView() : inventoryView();
    const y = window.scrollY, c = $('#content'), a = document.activeElement, tag0 = a && a.dataset && (a.dataset.bpQ !== undefined);
    c.innerHTML = html;
    if (tag0) { const el = c.querySelector('[data-bp-q]'); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
    window.scrollTo(0, y);
  }
  window.renderBusiness = function (view, products) {
    seed(products || []);
    if (bp.view !== view) { bp.view = view; bp.q = ''; bp.cust = null; bp.inv = null; bp.invDraft = null; }
    paint();
  };

  const content = document.addEventListener ? document : null;
  document.addEventListener('click', e => {
    if (!['customers', 'invoices', 'inventory'].includes(bp.view) || !e.target.closest('#content')) return;
    const t = e.target.closest('[data-bp-place],[data-bp-cust],[data-bp-newcust],[data-bp-back],[data-bp-savecust],[data-bp-newinv],[data-bp-inv],[data-bp-addline],[data-bp-rmline],[data-bp-saveinv],[data-bp-loc],[data-bp-addloc],[data-bp-fake]');
    if (!t) return;
    const d = t.dataset;
    if (d.bpPlace !== undefined) bp.place = d.bpPlace;
    else if (d.bpCust !== undefined) bp.cust = +d.bpCust;
    else if (d.bpNewcust !== undefined) { bp.newCust = { code: 'C-' + String(bp.customers.length + 1).padStart(3, '0'), en: '', ar: '', phone: '', type: 'Trader', place: PLACES[0] }; bp.cust = 'new'; }
    else if (d.bpBack !== undefined) { if (bp.invDraft) bp.invDraft = null; else if (bp.inv !== null) bp.inv = null; else bp.cust = null; }
    else if (d.bpSavecust !== undefined) { if (bp.newCust.en || bp.newCust.ar) { bp.customers.push(bp.newCust); } bp.cust = null; }
    else if (d.bpNewinv !== undefined) {
      bp.view = 'invoices'; bp.cust = null; bp.inv = null;
      bp.invDraft = { c: d.bpNewinv === '' ? 0 : +d.bpNewinv, date: TODAY, loc: 0, disc: 0, vat: 0, paid: 0, lines: [{ p: bp.products[0], unit: 'carton', qty: 1, price: +(bp.products[0] && bp.products[0].unitPrice) || 0 }] };
    }
    else if (d.bpInv !== undefined) { bp.view = 'invoices'; bp.inv = +d.bpInv; }
    else if (d.bpAddline !== undefined) bp.invDraft.lines.push({ p: bp.products[0], unit: 'carton', qty: 1, price: +(bp.products[0] && bp.products[0].unitPrice) || 0 });
    else if (d.bpRmline !== undefined) bp.invDraft.lines.splice(+d.bpRmline, 1);
    else if (d.bpSaveinv !== undefined) {
      const x = bp.invDraft, id = Math.max(...bp.invoices.map(i => i.id)) + 1;
      bp.invoices.unshift({ ...x, id, lines: x.lines.map(l => ({ ...l })) });
      x.lines.forEach(l => { const k = pKey(l.p), pcs = l.qty * (l.unit === 'carton' ? ppc(l.p) : 1); bp.stock[x.loc][k] = Math.max(0, (bp.stock[x.loc][k] || 0) - pcs); bp.moves.unshift({ d: x.date, t: 'Invoice #' + id + ' · فاتورة', p: l.p, loc: x.loc, q: -l.qty, u: l.unit }); });
      bp.invDraft = null; bp.inv = id;
    }
    else if (d.bpLoc !== undefined) bp.loc = +d.bpLoc;
    else if (d.bpAddloc !== undefined) { const n = prompt('Location name · اسم المكان'); if (n) { bp.locations.push(n); bp.stock.push({}); bp.loc = bp.locations.length - 1; } }
    else if (d.bpFake !== undefined) { alert(d.bpFake); return; }
    e.stopPropagation(); paint(); window.scrollTo(0, 0);
  }, true);

  document.addEventListener('input', e => {
    const t = e.target;
    if (!t.closest || !t.closest('#content') || !['customers', 'invoices', 'inventory'].includes(bp.view)) return;
    if (t.dataset.bpQ !== undefined) { bp.q = t.value; return paint(); }
    if (t.dataset.bpNc) { bp.newCust[t.dataset.bpNc] = t.value; return; }
    if (t.dataset.bpD) {
      const k = t.dataset.bpD, d = bp.invDraft;
      if (k === 'vatOn') d.vat = t.checked ? 14 : 0;
      else if (['c', 'loc'].includes(k)) d[k] = +t.value;
      else if (k === 'date') d.date = t.value;
      else d[k] = +t.value || 0;
      if (t.type === 'checkbox' || t.tagName === 'SELECT') return paint();
      return liveTotals();
    }
    if (t.dataset.bpLine !== undefined) {
      const l = bp.invDraft.lines[+t.dataset.bpLine], f = t.dataset.f;
      if (f === 'p') { l.p = bp.products[+t.value]; l.price = +(l.p && l.p.unitPrice) || l.price; }
      else if (f === 'unit') l.unit = t.value;
      else l[f] = +t.value || 0;
      if (t.tagName === 'SELECT') return paint();
      liveTotals();
    }
  }, true);
  // Update numbers in place while typing so the input keeps focus and caret.
  function liveTotals() {
    const d = bp.invDraft, t = invTotals(d), set = (sel, v) => { const n = document.querySelector(sel); if (n) n.textContent = v; };
    d.lines.forEach((l, k) => set(`[data-bp-lt="${k}"]`, money(lineTotal(l))));
    set('[data-bp-sub]', money(t.sub)); set('[data-bp-total]', money(t.total)); set('[data-bp-rem]', money(Math.max(0, t.total - d.paid)));
  }
})();
