/* Customers / Invoices / Inventory — VISUAL PREVIEW ONLY.
   Fake data lives in memory; nothing is saved or sent anywhere. Reloading resets it. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const money = n => Math.round(n).toLocaleString('en-US');
  const TODAY = new Date().toISOString().slice(0, 10);

  const st = document.createElement('style');
  st.textContent = '#content input:not([type=checkbox]), #content select { background: var(--panel); color: var(--ink); border: 1px solid var(--line); border-radius: 8px; padding: 8px 10px; font: inherit; color-scheme: light dark; } #content input:disabled { opacity: .5; } #content input::placeholder { color: var(--muted); } #content option { background: var(--panel); color: var(--ink); } #content input[type=checkbox] { accent-color: var(--green); } #content .bp-scroll { container-type: inline-size; } #content .bp-compact { table-layout: auto; } #content .bp-compact th, #content .bp-compact td { padding: 9px 7px; font-size: 12.5px; white-space: nowrap; } #content .bp-compact th { font-size: 10.5px; line-height: 1.3; vertical-align: bottom; } #content .bp-compact th span { display: block; } #content .bp-compact .cell-name { display: block; max-width: 210px; overflow: hidden; text-overflow: ellipsis; } @container (max-width: 1080px) { .bp-compact .c-last, .bp-compact .c-inv, .bp-compact .c-type, .bp-compact .c-buy { display: none; } .bp-compact .cell-name { max-width: 170px; } } @container (max-width: 820px) { .bp-compact .c-phone, .bp-compact .c-place, .bp-compact .c-code { display: none; } .bp-compact .cell-name { max-width: 150px; } } .bp-pays { width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 8px; } .bp-pays th { color: #5b676a; font-weight: 600; text-align: start; padding: 3px 4px; border-bottom: 1px solid #dfe5e3; } .bp-pays td { padding: 4px; } .bp-pays .n { text-align: end; } #content .tag.cancel, .bp-paper .tag.cancel { text-decoration: line-through; opacity: .75; } @media print { .bp-noprint { display: none !important; } } .bp-paper { background: #fff; color: #1d2528; max-width: 860px; margin: 0 auto; padding: 36px; border-radius: 12px; box-shadow: var(--shadow); } .bp-paper .n { text-align: end; font-variant-numeric: tabular-nums; white-space: nowrap; } .bp-k { color: #5b676a; font-size: 12px; margin-bottom: 2px; } .bp-items { width: 100%; border-collapse: collapse; } .bp-items th { background: #117a42; color: #fff; padding: 10px 12px; font-size: 12.5px; text-align: start; } .bp-items th.n { text-align: end; } .bp-items td { padding: 11px 12px; border-bottom: 1px solid #e2e8e6; vertical-align: top; } .bp-items tbody tr { cursor: default; background: none !important; } @media print { body * { visibility: hidden; } .bp-paper, .bp-paper * { visibility: visible; } .bp-paper { position: absolute; inset: 0 auto auto 0; width: 100%; max-width: none; box-shadow: none; padding: 0; } .bp-items th { background: #117a42 !important; color: #fff !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; } }';
  document.head.appendChild(st);

  const bp = {
    ready: false, products: [], view: '', sub: '',
    ret: null, q: '', st: 'all', fc: 'all', payErr: '', payDraft: { d: '', a: '', m: 'cash' }, place: 'all', cust: null, inv: null, invDraft: null, loc: 0, locQ: '',
    customers: [], invoices: [], locations: ['Main warehouse · المخزن الرئيسي', 'Returns · المرتجعات'], stock: [{}, {}], moves: []
  };

  const PLACES = ['Cairo · القاهرة', 'Giza · الجيزة', 'Alexandria · الإسكندرية', 'Mansoura · المنصورة', 'Assiut · أسيوط', 'Tanta · طنطا'];
  const pName = p => p ? (p.nameEn || p.nameAr || p.code || '—') : '—';
  const pKey = p => p.code || p.nameEn;

  const dayAgo = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString().slice(0, 10); };
  // An invoice's paid amount is always the sum of its payments (any number, on any dates).
  const makeInv = o => Object.defineProperty({ ...o, pays: o.pays || [], returns: o.returns || [] }, 'paid', { enumerable: true, get() { return this.pays.reduce((s, p) => s + p.a, 0); } });
  const H2 = (a, b, cls = '') => `<th class="${cls}"><span>${a}</span><span>${b}</span></th>`;
  const fd = d => d ? d.split('-').reverse().join('/') : '—';
  const METHOD = { cash: 'Cash · كاش', transfer: 'Transfer · تحويل' };
  // Sample payments must never exceed the invoice total, whatever the catalog prices are.
  const capPays = i => { const t = invTotals(i); if (i.paid > t.total * 0.9) i.pays.forEach(p => { p.a = Math.max(1, Math.round(t.total * 0.4 / i.pays.length)); }); return i; };
  const pctOf = i => Math.max(0, Math.min(100, Math.round(i.paid / invTotals(i).total * 100)));
  const lastPay = i => i.pays.length ? i.pays.map(p => p.d).sort().pop() : '';

  function seed(products) {
    if (bp.ready) { bp.products = products; return; }
    bp.products = products;
    const names = [['Al-Nour Trading', 'النور للتجارة', 'Trader'], ['El-Salam Electric', 'السلام للكهرباء', 'Trader'], ['Delta Home', 'دلتا هوم', 'Trader'],
      ['Upper Egypt Market', 'سوق الصعيد', 'Trader'], ['Mr. Hassan', 'أ. حسن', 'Individual'], ['Mrs. Mona', 'مدام منى', 'Individual'], ['Tanta Electronics', 'طنطا للإلكترونيات', 'Trader']];
    bp.customers = names.map((n, i) => ({ code: 'C-' + String(i + 1).padStart(3, '0'), en: n[0], ar: n[1], type: n[2], phone: '01' + (0 + i % 3) + String(1112233 + i * 1111111).slice(0, 8), place: PLACES[[0, 2, 3, 4, 1, 1, 5][i]], note: '' }));
    const P = i => products.length ? products[i % products.length] : null;
    const mk = (id, c, d, lines, vat, disc, pays) => capPays(makeInv({ id, c, date: d, lines: lines.map(l => ({ p: P(l[0]), unit: l[1], qty: l[2], price: l[3] })), vat, disc, loc: 0, pays: (pays || []).map(([n, a], k) => ({ d: dayAgo(n), a, m: k % 2 ? 'transfer' : 'cash' })) }));
    const d = dayAgo;
    bp.invoices = [
      mk(1006, 0, d(2), [[0, 'carton', 10, 1199], [3, 'carton', 5, 1499]], 14, 0, []),
      mk(1005, 1, d(4), [[1, 'carton', 8, 1099], [4, 'piece', 30, 799]], 14, 0, [[3, 10000], [1, 10000]]),
      mk(1004, 2, d(9), [[2, 'carton', 12, 799]], 0, 5, [[8, 20000]]),
      mk(1003, 3, d(40), [[5, 'carton', 4, 1699]], 14, 0, [[35, 10000]]),
      mk(1002, 4, d(52), [[3, 'piece', 6, 1499]], 0, 0, []),
      mk(1001, 0, d(60), [[0, 'carton', 6, 1199]], 14, 0, [[55, 3000], [30, 3000], [10, 3000]])
    ];
    products.forEach((p, i) => { bp.stock[0][pKey(p)] = (i * 37 + 120) % 400 + 60; bp.stock[1][pKey(p)] = i % 3 ? 0 : 6 + i; });
    bp.moves = [{ d: d(1), t: 'Receive · استلام', p: P(0), loc: 0, q: 600, u: 'piece' }, { d: d(3), t: 'Return · مرتجع', p: P(2), loc: 1, q: 12, u: 'piece' }];
    bp.ready = true;
  }

  const ppc = p => +(p && p.piecesPerCarton) || 1;
  const unitPcs = l => (l.unit === 'carton' ? ppc(l.p) : 1);
  const lineTotal = l => (l.qty - (l.ret || 0)) * unitPcs(l) * l.price;
  const lineGross = l => l.qty * unitPcs(l) * l.price;
  const invTotals = i => { const sub = i.lines.reduce((s, l) => s + lineTotal(l), 0); const after = sub * (1 - (i.disc || 0) / 100); const vat = after * (i.vat || 0) / 100; return { sub, vat, total: after + vat }; };
  const invRem = i => i.cancelled ? 0 : Math.max(0, invTotals(i).total - i.paid);
  const refundDue = i => i.cancelled ? 0 : Math.max(0, i.paid - invTotals(i).total);
  const invGross = i => i.lines.reduce((s, l) => s + lineGross(l), 0) * (1 - (i.disc || 0) / 100) * (1 + (i.vat || 0) / 100);
  const retValue = (i, k, q) => q * unitPcs(i.lines[k]) * i.lines[k].price * (1 - (i.disc || 0) / 100) * (1 + (i.vat || 0) / 100);
  const retCalc = (i, r) => { let amt = 0, err = ''; i.lines.forEach((l, k) => { const q = +r.q[k] || 0; if (q < 0 || q % 1) err = 'Whole numbers only · أرقام صحيحة فقط'; else if (q > l.qty - (l.ret || 0)) err = `Item ${k + 1}: more than available (${l.qty - (l.ret || 0)}) · أكبر من المتاح`; amt += retValue(i, k, q); }); return { amt, err }; };
  const invStatus = i => { if (i.cancelled) return ['Cancelled · ملغاة', 'cancel']; const r = invRem(i); return r <= 0.5 ? ['Paid · مدفوعة', 'green'] : i.paid > 0 ? ['Partial · جزئي', ''] : ['Unpaid · غير مدفوعة', 'warn']; };
  const age = d => Math.floor((Date.now() - new Date(d)) / 864e5);
  const custBal = ci => bp.invoices.filter(i => i.c === ci && !i.cancelled).reduce((s, i) => s + invRem(i), 0);
  const custTotal = ci => bp.invoices.filter(i => i.c === ci && !i.cancelled).reduce((s, i) => s + invTotals(i).total, 0);
  const custStatus = ci => custBal(ci) > 0.5 ? ['Has balance · عليه رصيد', ''] : ['Clear · مسدد', 'green'];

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
    const rows = list.map(({ c, i }) => { const s = custStatus(i); return `<tr data-bp-cust="${i}"><td><span class="code">${c.code}</span></td><td><span class="cell-name" title="${esc(c.en)} · ${esc(c.ar)}">${esc(c.en)} · ${esc(c.ar)}</span></td><td class="c-type">${c.type === 'Trader' ? 'Trader · تاجر' : 'Individual · فرد'}</td><td class="c-phone">${esc(c.phone)}</td><td class="c-place">${esc(c.place)}</td><td class="c-inv">${bp.invoices.filter(v => v.c === i).length}</td><td class="price c-buy">${money(custTotal(i))}</td><td class="price">${money(custBal(i))}</td><td>${tag(s[0], s[1])}</td></tr>`; }).join('');
    return `${banner}<div class="toolbar">${search('Search name, code, phone… · ابحث')}<button class="btn primary" type="button" data-bp-newcust>+ New customer · عميل جديد</button></div>
      <div class="chips">${chips}</div>
      <div class="card">${list.length ? `<div class="bp-scroll"><table class="bp-compact"><thead><tr>${H2('Code','الكود')}${H2('Name','الاسم')}${H2('Type','النوع','c-type')}${H2('Phone','الرقم','c-phone')}${H2('Place','المكان','c-place')}${H2('Inv.','فواتير','c-inv')}${H2('Purchases','المشتريات','c-buy')}${H2('Balance','الرصيد')}${H2('Status','الحالة')}</tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty">No customers · لا يوجد عملاء</div>`}</div>`;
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
      <div class="card bp-scroll"><table class="bp-compact"><thead><tr><th>#</th><th>Date · التاريخ</th><th>Total · الإجمالي</th><th>Paid · المدفوع</th><th>Remaining · المتبقي</th><th>Status · الحالة</th></tr></thead><tbody>
      ${inv.map(x => { const st = invStatus(x); return `<tr data-bp-inv="${x.id}"><td>#${x.id}</td><td>${fd(x.date)}</td><td class="price">${money(invTotals(x).total)}</td><td class="price">${money(x.paid)}</td><td class="price">${money(invRem(x))}</td><td>${tag(st[0], st[1])}</td></tr>`; }).join('') || `<tr><td colspan="6" class="empty">No invoices yet · لا توجد فواتير</td></tr>`}</tbody></table></div>`;
  }

  // ---------- Invoices ----------
  function invoicesView() {
    if (bp.invDraft) return invoiceForm();
    if (bp.inv !== null) return invoiceDetail();
    const q = bp.q.trim().toLowerCase();
    const stKey = i => invStatus(i)[1] === 'cancel' ? 'cancel' : invStatus(i)[1] === 'green' ? 'paid' : invStatus(i)[1] === 'warn' ? 'unpaid' : 'part';
    const match = i => { const c = bp.customers[i.c]; return (bp.fc === 'all' || i.c === +bp.fc) && (!q || [String(i.id), c.en.toLowerCase(), c.ar, c.code.toLowerCase(), c.phone].some(v => v.includes(q))); };
    const list = bp.invoices.filter(i => match(i) && (bp.st === 'all' || stKey(i) === bp.st));
    const SF = [['all', 'All · الكل'], ['paid', 'Paid · مدفوعة'], ['part', 'Partial · جزئي'], ['unpaid', 'Unpaid · غير مدفوعة'], ['cancel', 'Cancelled · ملغاة']];
    const chips = SF.map(([k, n]) => `<button class="chip" type="button" data-bp-st="${k}" aria-pressed="${bp.st === k}">${n}<span class="n">${bp.invoices.filter(i => match(i) && (k === 'all' || stKey(i) === k)).length}</span></button>`).join('');
    return `${banner}<div class="toolbar">${search('Search invoice #, name, code, phone… · ابحث')}<select data-bp-fc style="min-width:230px"><option value="all">All customers · كل العملاء</option>${bp.customers.map((c, i) => `<option value="${i}" ${String(bp.fc) === String(i) ? 'selected' : ''}>${esc(c.code)} · ${esc(c.en)} · ${esc(c.phone)}</option>`).join('')}</select><button class="btn primary" type="button" data-bp-newinv="">+ New invoice · فاتورة جديدة</button></div>
      <div class="chips">${chips}</div>
      <div class="card">${list.length ? `<div class="bp-scroll"><table class="bp-compact"><thead><tr>${H2('#','')}${H2('Customer','العميل')}${H2('Code','الكود','c-code')}${H2('Phone','الرقم','c-phone')}${H2('Inv.','فواتير','c-inv')}${H2('Date','التاريخ')}${H2('Total','الإجمالي')}${H2('Paid','المدفوع')}${H2('Last pay','آخر دفعة','c-last')}${H2('Remaining','المتبقي')}${H2('Status','الحالة')}</tr></thead><tbody>
      ${list.map(x => { const st = invStatus(x), c = bp.customers[x.c], n = bp.invoices.filter(v => v.c === x.c).length; return `<tr data-bp-inv="${x.id}"><td>#${x.id}${x.returns.length ? ' <span class="tag" title="Has returns · فيها مرتجع">↩</span>' : ''}</td><td><span class="cell-name" title="${esc(c.en)} · ${esc(c.ar)}">${esc(c.en)} · ${esc(c.ar)}</span></td><td class="c-code"><span class="code">${esc(c.code)}</span></td><td class="c-phone">${esc(c.phone)}</td><td class="c-inv">${n}</td><td>${fd(x.date)}</td><td class="price">${money(invTotals(x).total)}</td><td class="price" title="${x.pays.length} payment(s) · ${x.pays.length} دفعات">${money(x.paid)}${x.pays.length > 1 ? ` <span class="tag">${x.pays.length}×</span>` : ''}<div style="height:3px;border-radius:2px;margin-top:4px;background:linear-gradient(to right,var(--green) ${pctOf(x)}%,var(--line) ${pctOf(x)}%)"></div></td><td class="c-last">${fd(lastPay(x))}</td><td class="price">${money(invRem(x))}</td><td>${tag(st[1] === '' ? st[0] + ' ' + pctOf(x) + '%' : st[0], st[1])}</td></tr>`; }).join('')}</tbody></table></div>` : `<div class="empty">No invoices match · لا توجد فواتير مطابقة</div>`}</div>`;
  }
  function invoiceForm() {
    const d = bp.invDraft, t = invTotals(d);
    const prodOpts = sel => bp.products.map((p, k) => `<option value="${k}" ${bp.products[k] === sel ? 'selected' : ''}>${esc(pName(p))}${p.code ? ' · ' + esc(p.code) : ''}</option>`).join('');
    const lines = d.lines.map((l, k) => `<tr style="cursor:default"><td><select data-bp-line="${k}" data-f="p">${prodOpts(l.p)}</select></td>
      <td><select data-bp-line="${k}" data-f="unit"><option value="carton" ${l.unit === 'carton' ? 'selected' : ''}>Carton · كرتونة</option><option value="piece" ${l.unit === 'piece' ? 'selected' : ''}>Piece · قطعة</option></select></td>
      <td><input data-bp-line="${k}" data-f="qty" type="number" min="1" value="${l.qty}" style="width:80px"></td>
      <td><input data-bp-line="${k}" data-f="price" type="number" min="0" value="${l.price}" style="width:110px"></td>
      <td class="price" data-bp-lt="${k}">${money(lineTotal(l))}</td><td><button class="btn ghost sm danger" type="button" data-bp-rmline="${k}" ${d.lines.length < 2 ? 'disabled' : ''}>✕</button></td></tr>`).join('');
    return `${banner}<div class="toolbar"><button class="btn" type="button" data-bp-back>← Back · رجوع</button><span class="spacer"></span>${d.editId ? `<b>Editing invoice #${d.editId} · تعديل فاتورة</b>` : ''}<button class="btn primary" type="button" data-bp-saveinv>${d.editId ? 'Save changes · حفظ التعديل' : 'Save invoice · حفظ الفاتورة'}</button></div>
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
        ${d.editId ? '' : `        <label style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Method · طريقة الدفع</span><select data-bp-d="pm" style="width:150px">${Object.entries(METHOD).map(([k, v]) => `<option value="${k}" ${d.pm === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Paid now · المدفوع الآن</span><input data-bp-d="paid" type="number" min="0" value="${d.paid}" style="width:130px"></label>`}
        <div data-bp-err style="color:var(--danger);font-size:13px;font-weight:600">${d.paid > t.total + 0.5 ? 'Paid is more than the total · المدفوع أكبر من الإجمالي' : ''}</div>
        <div style="display:flex;justify-content:space-between"><b>Remaining · المتبقي</b><b class="price" style="color:var(--danger)" data-bp-rem>${money(Math.max(0, t.total - d.paid))}</b></div>
      </div></div>`;
  }
  // Payment timeline: invoice issued -> each payment (dated) -> fully paid, with the running balance.
  function timeline(x, t) {
    const days = d => Math.max(0, Math.round((new Date(d) - new Date(x.date)) / 864e5));
    let left = invGross(x);
    const ev = [{ d: x.date, title: 'Invoice issued · صدرت الفاتورة', amt: money(left) + ' EGP', left, c: 'var(--muted)' }];
    let pk = 0, rk = 0;
    [...x.pays.map(y => ({ ...y, t: 'p' })), ...x.returns.map(y => ({ ...y, t: 'r' }))].sort((a, b) => a.d.localeCompare(b.d)).forEach(y => {
      if (y.t === 'p') { left -= y.a; pk++; ev.push({ d: y.d, title: `Payment ${pk} · دفعة ${pk} — ${METHOD[y.m] || ''}`, amt: '+ ' + money(y.a) + ' EGP', left, c: 'var(--green)' }); }
      else { left -= y.amount; rk++; ev.push({ d: y.d, title: `Return ${rk} · مرتجع ${rk} — ${y.items.map(it => it.q + ' × ' + it.name).join(', ')}`, amt: '− ' + money(y.amount) + ' EGP', left, c: '#b7791f' }); }
    });
    if (x.cancelled) ev.push({ d: x.cancelledAt, title: 'Invoice cancelled · أُلغيت الفاتورة (stock returned · رجع المخزون)', amt: '', left: 0, c: 'var(--danger)' });
    else if (Math.abs(left) <= 0.5 && x.pays.length) ev.push({ d: ev[ev.length - 1].d, title: 'Fully paid · اتسددت بالكامل ✓', amt: '', left: 0, c: 'var(--green)' });
    const items = ev.map(e => `<div style="display:flex;gap:14px;position:relative;padding-bottom:18px">
      <div style="display:flex;flex-direction:column;align-items:center"><span style="width:14px;height:14px;border-radius:50%;background:${e.c};flex:none"></span><span style="flex:1;width:2px;background:var(--line)"></span></div>
      <div style="flex:1;margin-top:-3px"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><b>${e.title}</b><b class="price" style="color:${e.c === 'var(--muted)' ? 'var(--ink)' : e.c}">${e.amt}</b></div>
      <div style="color:var(--muted);font-size:13px">${fd(e.d)} · ${days(e.d) ? 'after ' + days(e.d) + ' days · بعد ' + days(e.d) + ' يوم' : 'day 0 · يوم الفاتورة'}${e.amt && e.left > 0.5 ? ` · Remaining · المتبقي <b>${money(e.left)}</b>` : ''}</div></div></div>`).join('');
    return `<div class="card bp-noprint" style="max-width:860px;margin:18px auto 0;padding:18px 22px"><div class="section-head"><h3>Timeline · الخط الزمني</h3><span>every payment with its date · كل دفعة وتاريخها</span></div>${items}${left < -0.5 && !x.cancelled ? `<div style="color:#b7791f;font-weight:600">Refund due to customer · مستحق رده للعميل: ${money(-left)} EGP</div>` : ''}${left > 0.5 && !x.cancelled ? `<div style="color:var(--danger);font-weight:600">Still due · لسه مستحق: ${money(left)} EGP</div>` : ''}</div>`;
  }

  function returnCard(x) {
    const r = bp.ret, c = retCalc(x, r), net = Math.max(0, invTotals(x).total - c.amt);
    const rows = x.lines.map((l, k) => { const max = l.qty - (l.ret || 0), u = l.unit === 'carton' ? 'ctn' : 'pcs'; return `<tr style="cursor:default"><td>${k + 1}. ${esc(pName(l.p))}</td><td>${l.qty} ${u}</td><td>${l.ret || 0}</td><td>${max}</td><td><input data-bp-rq="${k}" type="number" min="0" max="${max}" step="1" value="${r.q[k] || ''}" placeholder="0" style="width:90px" ${max <= 0 ? 'disabled' : ''}></td></tr>`; }).join('');
    return `<div class="card bp-noprint" style="max-width:860px;margin:0 auto 14px;padding:16px 20px">
      <div class="section-head"><h3>Return from invoice #${x.id} · مرتجع من الفاتورة</h3><span>pick the item and the quantity · اختار الصنف والكمية</span></div>
      <table><thead><tr><th>Item · الصنف</th><th>Sold · المباع</th><th>Returned · اترجع</th><th>Available · المتاح</th><th>Return qty · كمية المرتجع</th></tr></thead><tbody>${rows}</tbody></table>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:flex-end;margin-top:14px">
        <div class="field" style="margin:0"><label>Date · التاريخ</label><input data-bp-rd="d" type="date" value="${r.d || TODAY}"></div>
        <div class="field" style="margin:0"><label>Back to · يرجع إلى</label><select data-bp-rd="loc">${bp.locations.map((n, i) => `<option value="${i}" ${r.loc === i ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        <div style="flex:1;min-width:220px;text-align:end"><div>Deducted from invoice · هتتخصم من الفاتورة: <b class="price" data-bp-ramt>${money(c.amt)}</b> EGP</div><div style="color:var(--muted)">New invoice total · إجمالي الفاتورة بعد المرتجع: <b class="price" data-bp-rnew>${money(net)}</b> EGP</div></div>
      </div>
      <div data-bp-rerr style="color:var(--danger);font-size:13px;font-weight:600;margin-top:8px">${esc(r.err || c.err)}</div>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:10px"><button class="btn" type="button" data-bp-retcancel>Cancel · إلغاء</button><button class="btn primary" type="button" data-bp-retconfirm>Confirm return · تأكيد المرتجع</button></div></div>`;
  }

  function invoiceDetail() {
    const x = bp.invoices.find(i => i.id === bp.inv), c = bp.customers[x.c], t = invTotals(x), st = invStatus(x), rem = invRem(x);
    const stColor = st[1] === 'cancel' ? '#6b7280' : st[1] === 'green' ? '#117a42' : st[1] === 'warn' ? '#b42318' : '#a15c00';
    const rows = x.lines.map((l, k) => { const pcs = (l.qty - (l.ret || 0)) * (l.unit === 'carton' ? ppc(l.p) : 1); return `<tr>
      <td>${k + 1}</td>
      <td><div style="font-weight:600">${esc(pName(l.p))}</div><div style="color:#5b676a;font-size:12.5px">${esc((l.p && l.p.nameAr) || '')}${l.p && l.p.code ? ' · <span style="font-family:ui-monospace,Menlo,monospace">' + esc(l.p.code) + '</span>' : ''}</div></td>
      <td>${l.qty - (l.ret || 0)} ${l.unit === 'carton' ? 'ctn' : 'pcs'}<div style="color:#5b676a;font-size:12.5px">${l.ret ? '−' + l.ret + ' returned · مرتجع' : (l.unit === 'carton' ? pcs + ' pcs' : '')}</div></td>
      <td class="n">${money(l.price)}</td><td class="n" style="font-weight:600">${money(lineTotal(l))}</td></tr>`; }).join('');
    const row = (a, b, extra = '') => `<div style="display:flex;justify-content:space-between;gap:20px;padding:5px 0;${extra}"><span>${a}</span><span class="n">${b}</span></div>`;
    return `${banner}<div class="toolbar bp-noprint"><button class="btn" type="button" data-bp-back>← Back · رجوع</button><span class="spacer"></span>
      ${x.cancelled ? '' : '<button class="btn" type="button" data-bp-retopen>↩ Return · مرتجع</button>'}
      ${x.cancelled ? '' : (x.pays.length || x.returns.length) ? '<span style="color:var(--muted);font-size:12.5px">Locked after first payment / return · التعديل مقفول</span>' : '<button class="btn" type="button" data-bp-editinv>✎ Edit · تعديل</button>'}
      ${x.cancelled ? '' : '<button class="btn" type="button" data-bp-cancelinv style="color:var(--danger)">✕ Cancel invoice · إلغاء الفاتورة</button>'}
      <button class="btn primary" type="button" data-bp-print>🖨 Print / PDF · طباعة</button></div>
      ${x.cancelled ? `<div class="card bp-noprint" style="max-width:860px;margin:0 auto 14px;padding:12px 16px;border-color:var(--danger)"><b style="color:var(--danger)">Cancelled · ملغاة</b> — ${fd(x.cancelledAt)} · items returned to ${esc(bp.locations[x.loc])} · الأصناف رجعت للمخزن${x.paid > 0 ? `<div style="margin-top:6px">Payments recorded on this invoice: <b>${money(x.paid)} EGP</b> — settle with the customer · فيه مدفوعات مسجلة، لازم تتسوّى مع العميل</div>` : ''}</div>` : ''}
      ${refundDue(x) > 0.5 ? `<div class="card bp-noprint" style="max-width:860px;margin:0 auto 14px;padding:12px 16px;border-color:var(--amber)"><b>Refund due to customer · مستحق رده للعميل: ${money(refundDue(x))} EGP</b> — paid is more than the invoice after returns · المدفوع أكبر من الفاتورة بعد المرتجع</div>` : ''}
      ${bp.ret ? returnCard(x) : ''}
      ${rem > 0.5 ? `<div class="card bp-noprint" style="padding:12px 16px;margin-bottom:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;max-width:860px;margin-inline:auto"><div class="field" style="margin:0"><label>Payment date · تاريخ الدفعة</label><input data-bp-pd="d" type="date" value="${bp.payDraft.d || TODAY}"></div><div class="field" style="margin:0"><label>Method · طريقة الدفع</label><select data-bp-pd="m">${Object.entries(METHOD).map(([k, v]) => `<option value="${k}" ${bp.payDraft.m === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div><div class="field" style="margin:0"><label>Amount · المبلغ (max ${money(rem)})</label><input data-bp-pd="a" type="number" min="1" placeholder="0" value="${bp.payDraft.a}" style="width:140px"></div><button class="btn primary" type="button" data-bp-addpay>+ Record payment · تسجيل دفعة</button><div data-bp-perr style="color:var(--danger);font-size:13px;font-weight:600;flex-basis:100%">${esc(bp.payErr)}</div></div>` : ''}
      <div class="bp-paper">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;flex-wrap:wrap;border-bottom:3px solid #117a42;padding-bottom:18px">
          <div><img src="../assets/logo-en.png" alt="Kimiton Electric" style="height:64px;width:auto;display:block">
            <div style="margin-top:8px;font-weight:700;font-size:15px">Kimiton Electric · كيميتون إلكتريك</div>
            <div style="color:#5b676a;font-size:13px">Middle East Agent · الوكيل في الشرق الأوسط</div></div>
          <div style="text-align:end"><div style="font-size:26px;font-weight:800;letter-spacing:1px;color:#117a42">INVOICE · فاتورة</div>
            <div style="font-size:15px;margin-top:4px"><b>No. · رقم</b> #${x.id}</div>
            <div style="color:#5b676a;font-size:13.5px">Date · التاريخ: ${fd(x.date)}</div>
            <div style="margin-top:8px"><span style="display:inline-block;border:2px solid ${stColor};color:${stColor};font-weight:700;border-radius:6px;padding:2px 12px;font-size:13px">${st[0]}</span></div></div>
        </div>
        <div style="margin:18px 0;padding:14px 16px;background:#f4f7f6;border-radius:10px;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px">
          <div style="grid-column:1/-1;color:#5b676a;font-size:12px;text-transform:uppercase;letter-spacing:.06em">Bill to · العميل</div>
          <div><div class="bp-k">Name · الاسم</div><b>${esc(c.en)}</b><div>${esc(c.ar)}</div></div>
          <div><div class="bp-k">Code · الكود</div><b style="font-family:ui-monospace,Menlo,monospace">${esc(c.code)}</b></div>
          <div><div class="bp-k">Phone · الرقم</div><b>${esc(c.phone)}</b></div>
          <div><div class="bp-k">Place · المكان</div><b>${esc(c.place)}</b></div>
        </div>
        <table class="bp-items"><thead><tr><th style="width:36px">#</th><th>Item · الصنف</th><th>Qty · الكمية</th><th class="n">Price / pc · سعر القطعة</th><th class="n">Total · الإجمالي</th></tr></thead><tbody>${rows}</tbody></table>
        <div style="display:flex;justify-content:space-between;gap:28px;flex-wrap:wrap;margin-top:20px;align-items:flex-start">
          <div style="flex:1;min-width:220px;border:2px solid ${stColor};border-radius:10px;padding:14px 16px">
            <div class="bp-k" style="margin-bottom:8px">Payment · الدفع</div>
            ${x.pays.length ? `<table class="bp-pays"><thead><tr><th style="width:26px">#</th><th>Date · التاريخ</th><th>Method · الطريقة</th><th class="n">Amount · المبلغ</th></tr></thead><tbody>${x.pays.map((y, k) => `<tr><td>${k + 1}</td><td>${fd(y.d)}</td><td>${METHOD[y.m] || ''}</td><td class="n">${money(y.a)}</td></tr>`).join('')}</tbody></table>` : '<div style="color:#5b676a;font-size:13px;margin-bottom:6px">No payments yet · لا توجد دفعات</div>'}
            <div style="display:flex;justify-content:space-between;font-size:16px;padding:3px 0;border-top:1px solid #dfe5e3"><span>Paid · دفع</span><b style="color:#117a42">${money(x.paid)} EGP</b></div>
            <div style="display:flex;justify-content:space-between;font-size:18px;padding:3px 0"><span>Remaining · المتبقي</span><b style="color:${rem > 0.5 ? '#b42318' : '#117a42'}">${money(Math.max(0, rem))} EGP</b></div></div>
          <div style="min-width:260px;flex:0 0 300px">
            ${row('Subtotal · المجموع', money(t.sub))}
            ${x.disc ? row('Discount · خصم ' + x.disc + '%', '-' + money(t.sub * x.disc / 100)) : ''}
            ${x.vat ? row('VAT · ضريبة ' + x.vat + '%', money(t.vat)) : ''}
            ${row('<b>Total · الإجمالي</b>', '<b>' + money(t.total) + ' EGP</b>', 'border-top:2px solid #1d2528;margin-top:6px;padding-top:10px;font-size:18px')}</div>
            ${x.returns.length ? row('<span style="color:#5b676a">Original total · الإجمالي الأصلي</span>', money(invGross(x))) + row('<span style="color:#5b676a">Returns · مرتجعات</span>', '−' + money(invGross(x) - t.total)) : ''}
        </div>
        <div style="margin-top:34px;padding-top:12px;border-top:1px solid #dfe5e3;text-align:center;color:#5b676a;font-size:12.5px">Thank you for your business · شكراً لتعاملكم معنا</div>
      </div>
      ${timeline(x, t)}`;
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
    if (bp.view !== view) { bp.ret = null; bp.view = view; bp.q = ''; bp.cust = null; bp.inv = null; bp.invDraft = null; }
    paint();
  };

  const content = document.addEventListener ? document : null;
  document.addEventListener('click', e => {
    if (!['customers', 'invoices', 'inventory'].includes(bp.view) || !e.target.closest('#content')) return;
    const t = e.target.closest('[data-bp-place],[data-bp-cust],[data-bp-newcust],[data-bp-back],[data-bp-savecust],[data-bp-newinv],[data-bp-inv],[data-bp-addline],[data-bp-rmline],[data-bp-saveinv],[data-bp-loc],[data-bp-addloc],[data-bp-fake],[data-bp-print],[data-bp-st],[data-bp-addpay],[data-bp-editinv],[data-bp-cancelinv],[data-bp-retopen],[data-bp-retcancel],[data-bp-retconfirm]');
    if (!t) return;
    const d = t.dataset;
    if (d.bpPlace !== undefined) bp.place = d.bpPlace;
    else if (d.bpCust !== undefined) bp.cust = +d.bpCust;
    else if (d.bpNewcust !== undefined) { bp.newCust = { code: 'C-' + String(bp.customers.length + 1).padStart(3, '0'), en: '', ar: '', phone: '', type: 'Trader', place: PLACES[0] }; bp.cust = 'new'; }
    else if (d.bpBack !== undefined) { if (bp.invDraft) bp.invDraft = null; else if (bp.inv !== null) bp.inv = null; else bp.cust = null; }
    else if (d.bpSavecust !== undefined) { if (bp.newCust.en || bp.newCust.ar) { bp.customers.push(bp.newCust); } bp.cust = null; }
    else if (d.bpNewinv !== undefined) {
      bp.view = 'invoices'; bp.cust = null; bp.inv = null;
      bp.invDraft = { c: d.bpNewinv === '' ? 0 : +d.bpNewinv, date: TODAY, loc: 0, disc: 0, vat: 0, paid: 0, pm: 'cash', lines: [{ p: bp.products[0], unit: 'carton', qty: 1, price: +(bp.products[0] && bp.products[0].unitPrice) || 0 }] };
    }
    else if (d.bpInv !== undefined) { bp.view = 'invoices'; bp.inv = +d.bpInv; }
    else if (d.bpAddline !== undefined) bp.invDraft.lines.push({ p: bp.products[0], unit: 'carton', qty: 1, price: +(bp.products[0] && bp.products[0].unitPrice) || 0 });
    else if (d.bpRmline !== undefined) bp.invDraft.lines.splice(+d.bpRmline, 1);
    else if (d.bpRetopen !== undefined) bp.ret = { d: '', loc: 1, q: {}, err: '' };
    else if (d.bpRetcancel !== undefined) bp.ret = null;
    else if (d.bpRetconfirm !== undefined) {
      const x = bp.invoices.find(i => i.id === bp.inv), r = bp.ret, c = retCalc(x, r), date = r.d || TODAY;
      if (c.err) { r.err = c.err; }
      else if (c.amt <= 0) { r.err = 'Enter a quantity to return · اكتب كمية المرتجع'; }
      else {
        const items = [];
        x.lines.forEach((l, k) => { const q = +r.q[k] || 0; if (q > 0) { l.ret = (l.ret || 0) + q; const key = pKey(l.p); bp.stock[r.loc][key] = (bp.stock[r.loc][key] || 0) + q * unitPcs(l); bp.moves.unshift({ d: date, t: 'Return invoice #' + x.id + ' · مرتجع', p: l.p, loc: r.loc, q, u: l.unit }); items.push({ q, unit: l.unit, name: pName(l.p) }); } });
        x.returns.push({ d: date, loc: r.loc, amount: c.amt, items });
        bp.ret = null;
      }
    }
    else if (d.bpEditinv !== undefined) {
      const x = bp.invoices.find(i => i.id === bp.inv);
      bp.invDraft = { editId: x.id, c: x.c, date: x.date, loc: x.loc, disc: x.disc, vat: x.vat, paid: 0, pm: 'cash', lines: x.lines.map(l => ({ ...l })) };
    }
    else if (d.bpCancelinv !== undefined) {
      const x = bp.invoices.find(i => i.id === bp.inv);
      if (!confirm(`Cancel invoice #${x.id}? Items go back to stock. · إلغاء الفاتورة؟ الأصناف هترجع للمخزن`)) return;
      x.cancelled = true; x.cancelledAt = TODAY;
      x.lines.forEach(l => { const n = l.qty - (l.ret || 0); if (n <= 0) return; const k = pKey(l.p), pcs = n * unitPcs(l); bp.stock[x.loc][k] = (bp.stock[x.loc][k] || 0) + pcs; bp.moves.unshift({ d: TODAY, t: 'Cancel invoice #' + x.id + ' · إلغاء فاتورة', p: l.p, loc: x.loc, q: n, u: l.unit }); });
    }
    else if (d.bpSaveinv !== undefined) {
      const x = bp.invDraft;
      if (x.paid > invTotals(x).total + 0.5) return;
      const pcsOf = l => l.qty * (l.unit === 'carton' ? ppc(l.p) : 1);
      if (x.editId) {
        const inv = bp.invoices.find(i => i.id === x.editId);
        inv.lines.forEach(l => { const k = pKey(l.p); bp.stock[inv.loc][k] = (bp.stock[inv.loc][k] || 0) + pcsOf(l); });
        x.lines.forEach(l => { const k = pKey(l.p); bp.stock[x.loc][k] = Math.max(0, (bp.stock[x.loc][k] || 0) - pcsOf(l)); bp.moves.unshift({ d: TODAY, t: 'Edit invoice #' + inv.id + ' · تعديل فاتورة', p: l.p, loc: x.loc, q: -l.qty, u: l.unit }); });
        Object.assign(inv, { c: x.c, date: x.date, loc: x.loc, disc: x.disc, vat: x.vat, lines: x.lines.map(l => ({ ...l })) });
        bp.invDraft = null; bp.inv = inv.id;
      } else {
        const id = Math.max(...bp.invoices.map(i => i.id)) + 1;
        bp.invoices.unshift(makeInv({ id, c: x.c, date: x.date, loc: x.loc, disc: x.disc, vat: x.vat, lines: x.lines.map(l => ({ ...l })), pays: x.paid > 0 ? [{ d: x.date, a: x.paid, m: x.pm }] : [] }));
        x.lines.forEach(l => { const k = pKey(l.p); bp.stock[x.loc][k] = Math.max(0, (bp.stock[x.loc][k] || 0) - pcsOf(l)); bp.moves.unshift({ d: x.date, t: 'Invoice #' + id + ' · فاتورة', p: l.p, loc: x.loc, q: -l.qty, u: l.unit }); });
        bp.invDraft = null; bp.inv = id;
      }
    }
    else if (d.bpLoc !== undefined) bp.loc = +d.bpLoc;
    else if (d.bpAddloc !== undefined) { const n = prompt('Location name · اسم المكان'); if (n) { bp.locations.push(n); bp.stock.push({}); bp.loc = bp.locations.length - 1; } }
    else if (d.bpSt !== undefined) bp.st = d.bpSt;
    else if (d.bpAddpay !== undefined) {
      const x = bp.invoices.find(i => i.id === bp.inv), r = invRem(x), a = +bp.payDraft.a || 0;
      if (a <= 0) bp.payErr = 'Enter the amount · اكتب المبلغ';
      else if (a > r + 0.5) bp.payErr = `Amount is more than the remaining ${money(r)} · المبلغ أكبر من المتبقي ${money(r)}`;
      else { x.pays.push({ d: bp.payDraft.d || TODAY, a: Math.min(a, r), m: bp.payDraft.m || 'cash' }); bp.payDraft = { d: '', a: '', m: bp.payDraft.m || 'cash' }; bp.payErr = ''; }
    }
    else if (d.bpPrint !== undefined) { window.print(); return; }
    else if (d.bpFake !== undefined) { alert(d.bpFake); return; }
    e.stopPropagation(); paint(); window.scrollTo(0, 0);
  }, true);

  document.addEventListener('input', e => {
    const t = e.target;
    if (!t.closest || !t.closest('#content') || !['customers', 'invoices', 'inventory'].includes(bp.view)) return;
    if (t.dataset.bpQ !== undefined) { bp.q = t.value; return paint(); }
    if (t.dataset.bpFc !== undefined) { bp.fc = t.value; return paint(); }
    if (t.dataset.bpRq !== undefined || t.dataset.bpRd) {
      const x = bp.invoices.find(i => i.id === bp.inv), r = bp.ret;
      if (t.dataset.bpRq !== undefined) r.q[t.dataset.bpRq] = t.value; else r[t.dataset.bpRd] = t.dataset.bpRd === 'loc' ? +t.value : t.value;
      const c = retCalc(x, r), set = (sel, v) => { const n = document.querySelector(sel); if (n) n.textContent = v; };
      r.err = ''; set('[data-bp-ramt]', money(c.amt)); set('[data-bp-rnew]', money(Math.max(0, invTotals(x).total - c.amt))); set('[data-bp-rerr]', c.err);
      return;
    }
    if (t.dataset.bpPd) {
      bp.payDraft[t.dataset.bpPd] = t.value;
      if (t.dataset.bpPd === 'a') { const x = bp.invoices.find(i => i.id === bp.inv), r = invRem(x); bp.payErr = (+t.value > r + 0.5) ? `Amount is more than the remaining ${money(r)} · المبلغ أكبر من المتبقي ${money(r)}` : ''; const el = document.querySelector('[data-bp-perr]'); if (el) el.textContent = bp.payErr; }
      return;
    }
    if (t.dataset.bpNc) { bp.newCust[t.dataset.bpNc] = t.value; return; }
    if (t.dataset.bpD) {
      const k = t.dataset.bpD, d = bp.invDraft;
      if (k === 'vatOn') d.vat = t.checked ? 14 : 0;
      else if (['c', 'loc'].includes(k)) d[k] = +t.value;
      else if (k === 'date') d.date = t.value;
      else if (k === 'pm') d.pm = t.value;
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
    set('[data-bp-sub]', money(t.sub)); set('[data-bp-total]', money(t.total)); set('[data-bp-rem]', money(Math.max(0, t.total - d.paid))); set('[data-bp-err]', d.paid > t.total + 0.5 ? 'Paid is more than the total · المدفوع أكبر من الإجمالي' : '');
  }
})();
