const KEY = 'suki-pos-v1';
const $ = id => document.getElementById(id);
const r2 = n => Math.round(n * 100) / 100;
const peso = n => '₱' + r2(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const when = iso => new Date(iso).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });

const seed = () => ({
  products: [
    { id: 1, name: 'Pandesal (piece)', cat: 'Bakery', price: 5, stock: 100 },
    { id: 2, name: 'Loaf bread 400 g', cat: 'Bakery', price: 55, stock: 20 },
    { id: 3, name: 'Iced coffee sachet', cat: 'Drinks', price: 12, stock: 60 },
    { id: 4, name: 'Bottled water 500 mL', cat: 'Drinks', price: 20, stock: 48 },
    { id: 5, name: 'Soft drink 355 mL', cat: 'Drinks', price: 35, stock: 36 },
    { id: 6, name: 'Instant noodles', cat: 'Pantry', price: 18, stock: 40 },
    { id: 7, name: 'Canned sardines 155 g', cat: 'Pantry', price: 28, stock: 30 },
    { id: 8, name: 'Egg (per piece)', cat: 'Pantry', price: 9, stock: 90 },
    { id: 9, name: 'Cooking oil 1 L', cat: 'Pantry', price: 120, stock: 12 },
    { id: 10, name: 'Bar soap', cat: 'Household', price: 25, stock: 24 }
  ],
  sales: [],
  nextNo: 1001,
  nextId: 11
});

let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }

let cart = [], tab = 'sell', cat = 'All', q = '', method = 'Cash', disc = 0, tendered = '';

const prod = id => S.products.find(p => p.id === id);
const inCart = id => (cart.find(c => c.id === id) || { qty: 0 }).qty;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

function totals() {
  const sub = r2(cart.reduce((s, c) => s + c.qty * prod(c.id).price, 0));
  const d = r2(sub * disc / 100);
  const total = r2(sub - d);
  return { sub, d, total, vat: r2(total - total / 1.12) };
}

function canCheckout(t) {
  return cart.length > 0 && (method !== 'Cash' || (tendered !== '' && +tendered >= t.total));
}

function renderCats() {
  const cats = ['All', ...new Set(S.products.map(p => p.cat))];
  $('cats').innerHTML = cats.map(c =>
    `<button class="chip" aria-pressed="${c === cat}" data-act="cat" data-v="${esc(c)}">${esc(c)}</button>`
  ).join('');
}

function renderGrid() {
  const term = q.trim().toLowerCase();
  const list = S.products.filter(p => (cat === 'All' || p.cat === cat) && p.name.toLowerCase().includes(term));
  $('grid').innerHTML = list.length ? list.map(p => {
    const left = p.stock - inCart(p.id);
    return `<button class="item" data-act="add" data-id="${p.id}" ${left <= 0 ? 'disabled' : ''}><b>${esc(p.name)}</b><small>${left > 0 ? left + ' left' : 'Out of stock'}</small><span class="p">${peso(p.price)}</span></button>`;
  }).join('') : '<p class="muted">No items match. Try another search, or add one under Products.</p>';
}

function renderTicket() {
  $('rno').textContent = '#' + S.nextNo;
  $('lines').innerHTML = cart.length ? cart.map(c => {
    const p = prod(c.id);
    return `<div class="line"><div class="row"><span>${esc(p.name)}</span><span>${peso(c.qty * p.price)}</span></div><div class="row"><span class="ctrl"><button data-act="dec" data-id="${c.id}" aria-label="Decrease quantity">−</button>${c.qty} × ${peso(p.price)}<button data-act="inc" data-id="${c.id}" aria-label="Increase quantity">+</button></span><button class="link" data-act="rm" data-id="${c.id}">Remove</button></div></div>`;
  }).join('') : '<p class="muted c">No items yet. Tap an item to add it.</p>';
  renderPay();
  renderTotals();
}

function renderPay() {
  $('pay').innerHTML = `
    <label class="field">Discount (%)<input id="disc" type="number" min="0" max="100" step="1" value="${disc}"></label>
    <div class="seg" role="group" aria-label="Payment method">${['Cash', 'E-wallet', 'Card'].map(m => `<button class="chip" aria-pressed="${m === method}" data-act="method" data-v="${m}">${m}</button>`).join('')}</div>
    ${method === 'Cash'
      ? `<label class="field">Cash received<input id="cash" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00" value="${tendered}"></label>`
      : `<p class="muted">Confirm the ${method} payment on your device, then complete the sale.</p>`}
    <button id="checkout" class="primary" data-act="checkout">Complete sale</button>
    <button class="ghost" data-act="clear">Clear sale</button>`;
}

function renderTotals() {
  const t = totals();
  const diff = r2((+tendered || 0) - t.total);
  $('totals').innerHTML = `<div class="row"><span>Subtotal</span><span>${peso(t.sub)}</span></div>
    ${disc ? `<div class="row"><span>Discount (${disc}%)</span><span>−${peso(t.d)}</span></div>` : ''}
    <div class="row big"><span>Total</span><span>${peso(t.total)}</span></div>
    <div class="row small"><span>VAT included (12%)</span><span>${peso(t.vat)}</span></div>
    ${method === 'Cash' && tendered !== '' ? `<div class="row"><span>${diff < 0 ? 'Still needed' : 'Change'}</span><span>${peso(Math.abs(diff))}</span></div>` : ''}`;
  const b = $('checkout');
  if (b) b.disabled = !canCheckout(t);
}

function renderProducts() {
  $('plist').innerHTML = S.products.length ? S.products.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.cat)}</td><td class="n">${peso(p.price)}</td><td class="n"><input class="narrow" type="number" min="0" step="1" value="${p.stock}" data-stock="${p.id}" aria-label="Stock for ${esc(p.name)}"></td><td class="n"><button class="link" data-act="del" data-id="${p.id}">Remove</button></td></tr>`).join('') : '<tr><td colspan="5" class="muted">No items yet.</td></tr>';
}

function renderSales() {
  const today = new Date().toDateString();
  const todays = S.sales.filter(s => new Date(s.at).toDateString() === today);
  $('sCount').textContent = todays.length;
  $('sTotal').textContent = peso(todays.reduce((a, s) => a + s.total, 0));
  $('slist').innerHTML = S.sales.length ? S.sales.slice(0, 50).map(s => `<tr><td>#${s.no}</td><td>${when(s.at)}</td><td>${s.items.reduce((a, i) => a + i.qty, 0)} items</td><td>${s.method}</td><td class="n">${peso(s.total)}</td><td class="n"><button class="link" data-act="view" data-no="${s.no}">View</button></td></tr>`).join('') : '<tr><td colspan="6" class="muted">No sales yet. Completed sales appear here.</td></tr>';
}

function renderAll() {
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  ['sell', 'products', 'sales'].forEach(t => $('tab-' + t).hidden = t !== tab);
  renderCats(); renderGrid(); renderTicket(); renderProducts(); renderSales();
}

function receiptHTML(s) {
  const lines = s.items.map(i => `<div class="row"><span>${i.qty} × ${esc(i.name)}</span><span>${peso(i.amount)}</span></div>`).join('');
  return `<h3>Suki Store</h3>
    <p class="c small">Sales receipt<br>No. ${s.no}<br>${when(s.at)}</p>
    <hr>${lines}<hr>
    <div class="row"><span>Subtotal</span><span>${peso(s.sub)}</span></div>
    ${s.d ? `<div class="row"><span>Discount (${s.disc}%)</span><span>−${peso(s.d)}</span></div>` : ''}
    <div class="row big"><span>Total</span><span>${peso(s.total)}</span></div>
    <div class="row small"><span>VAT included (12%)</span><span>${peso(s.vat)}</span></div>
    <hr>
    <div class="row"><span>Paid by</span><span>${s.method}</span></div>
    ${s.method === 'Cash' ? `<div class="row"><span>Cash</span><span>${peso(s.tendered)}</span></div><div class="row"><span>Change</span><span>${peso(s.change)}</span></div>` : ''}
    <p class="c" style="margin-top:14px">Thank you, suki!<br><span class="small">Demo receipt. Not an official BIR invoice.</span></p>`;
}

function showReceipt(s) {
  $('sheet').innerHTML = receiptHTML(s);
  $('modal').hidden = false;
}

function checkout() {
  const t = totals();
  if (!canCheckout(t)) return;
  const cash = method === 'Cash';
  const sale = {
    no: S.nextNo++,
    at: new Date().toISOString(),
    method,
    items: cart.map(c => {
      const p = prod(c.id);
      return { name: p.name, qty: c.qty, amount: r2(c.qty * p.price) };
    }),
    sub: t.sub, disc, d: t.d, total: t.total, vat: t.vat,
    tendered: cash ? r2(+tendered) : null,
    change: cash ? r2(+tendered - t.total) : null
  };
  cart.forEach(c => { prod(c.id).stock -= c.qty; });
  S.sales.unshift(sale);
  save();
  cart = []; disc = 0; tendered = '';
  renderAll();
  showReceipt(sale);
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const a = el.dataset.act, id = +el.dataset.id, v = el.dataset.v;
  if (a === 'tab') { tab = el.dataset.tab; renderAll(); }
  else if (a === 'cat') { cat = v; renderCats(); renderGrid(); }
  else if (a === 'add') {
    if (prod(id).stock - inCart(id) > 0) {
      const c = cart.find(x => x.id === id);
      if (c) c.qty++; else cart.push({ id, qty: 1 });
      renderGrid(); renderTicket();
    }
  }
  else if (a === 'inc' || a === 'dec') {
    const c = cart.find(x => x.id === id);
    if (c) {
      if (a === 'inc' && prod(id).stock - inCart(id) > 0) c.qty++;
      if (a === 'dec') c.qty--;
      cart = cart.filter(x => x.qty > 0);
      renderGrid(); renderTicket();
    }
  }
  else if (a === 'rm') { cart = cart.filter(c => c.id !== id); renderGrid(); renderTicket(); }
  else if (a === 'method') { method = v; renderPay(); renderTotals(); }
  else if (a === 'checkout') checkout();
  else if (a === 'clear') { cart = []; disc = 0; tendered = ''; renderGrid(); renderTicket(); }
  else if (a === 'view') { const s = S.sales.find(x => x.no === +el.dataset.no); if (s) showReceipt(s); }
  else if (a === 'del') {
    S.products = S.products.filter(p => p.id !== id);
    cart = cart.filter(c => c.id !== id);
    save(); renderAll();
  }
  else if (a === 'close') $('modal').hidden = true;
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'search') { q = t.value; renderGrid(); }
  else if (t.id === 'disc') { disc = Math.min(100, Math.max(0, Math.floor(+t.value || 0))); renderTotals(); }
  else if (t.id === 'cash') { tendered = t.value; renderTotals(); }
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.stock) {
    const p = prod(+t.dataset.stock);
    p.stock = Math.max(0, Math.floor(+t.value || 0));
    save(); renderGrid();
  }
});

document.addEventListener('keydown', e => { if (e.key === 'Escape') $('modal').hidden = true; });

$('addForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const name = String(f.get('name')).trim(), price = +f.get('price'), stock = +f.get('stock');
  if (!name || !(price > 0) || stock < 0) return;
  S.products.push({
    id: S.nextId++,
    name,
    cat: String(f.get('cat')).trim() || 'General',
    price: r2(price),
    stock: Math.floor(stock)
  });
  save();
  e.target.reset();
  renderAll();
});

renderAll();
