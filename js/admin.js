const { esc, rs } = Store;
const $ = s => document.querySelector(s);
const main = $('#main'), dlg = $('#edit');
const TABS = { home: 'Overview', brand: 'Name and logo', sections: 'Sections', products: 'Products', combos: 'Combo packs', offers: 'Offers', orders: 'Orders', publish: 'Publish and backup' };
let tab = 'home', find = '', draft = null, timer;
const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const catName = id => Store.data.categories.find(c => c.id === id)?.name || 'No category';
const orders = () => Store.read('shop.orders', []);
function toast(t) { const e = $('#toast'); e.textContent = t; if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); clearTimeout(timer); timer = setTimeout(() => e.hidePopover(), 3500); }

// Every change goes through here, so a full browser store is always reported.
function change(fn, done = 'Saved') {
  const d = Store.copy(Store.data);
  fn(d);
  if (!Store.save(d)) { toast('Not saved: browser storage is full. Use smaller photos, or image paths such as images/lipstick.jpg'); return false; }
  toast(done); return true;
}
const field = (label, name, value, o = {}) => `<label class="${o.full ? 'full' : ''}">${label}${o.hint ? ` <small>${o.hint}</small>` : ''}${o.rows ? `<textarea id="f_${name}" name="${name}" rows="${o.rows}" ${o.req ? 'required' : ''}>${esc(value)}</textarea>` : `<input id="f_${name}" name="${name}" type="${o.type || 'text'}" value="${esc(value)}" ${o.req ? 'required' : ''} ${o.type === 'number' ? `min="${o.min ?? 0}" step="1" ${o.max ? `max="${o.max}"` : ''}` : ''}>`}</label>`;
const pick = (label, name, value, list) => `<label>${label}<select id="f_${name}" name="${name}">${list.map(([v, t]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const secOptions = on => Store.data.sections.map(s => `<option value="${esc(s.id)}" ${s.id === on ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
const catOptions = () => Store.data.sections.flatMap(s => Store.data.categories.filter(c => c.section === s.id).map(c => [c.id, `${s.name}: ${c.name}`]));
const scopeName = v => v === 'all' ? 'all products' : v === 'combos' ? 'combo packs' : Store.section(v.slice(4))?.name || catName(v);
const tick = (label, name, on) => `<label class="tick"><input type="checkbox" id="f_${name}" name="${name}" ${on ? 'checked' : ''}> ${label}</label>`;
const photo = (label, name, value, fallback = '') => `<div class="photo full" data-photo="${name}"><div class="see">${value ? `<img src="${esc(value)}" alt="">` : fallback}</div><div><label>${label}<input type="file" id="file_${name}" accept="image/*" data-file="${name}"></label><label><small>or a path or link, such as images/photo.jpg</small><input id="f_${name}" name="${name}" value="${esc(value.startsWith('data:') ? '' : value)}" data-path="${name}"></label><button type="button" class="link" data-act="noPhoto" data-name="${name}">Remove image</button></div></div>`;

/* ---------- Tabs ---------- */
const views = {
  home() {
    const o = orders(), live = o.filter(x => x.status !== 'Cancelled'), low = Store.products().filter(p => p.stock <= 5), s = Store.data.settings;
    const todo = [!s.logo && ['Add the logo', 'brand'], !s.whatsapp && ['Add a WhatsApp number, so orders can reach you', 'brand'], ['Publish, after you change anything', 'publish']].filter(Boolean);
    return `<h1>Overview</h1><div class="stats"><div><b>${Store.products().length}</b>products on sale</div><div><b>${Store.combos().length}</b>combo packs</div><div><b>${Store.liveOffers().length}</b>offers running</div><div><b>${live.length}</b>orders here, ${rs(live.reduce((t, x) => t + x.total, 0))}</div></div>
      <h2>To do</h2><ul class="items plain">${todo.map(([t, k]) => `<li><b>${t}</b><span class="tools"><button type="button" data-act="tab" data-tab="${k}">Open</button></span></li>`).join('')}</ul>
      <h2>Low stock</h2>${low.length ? `<ul class="items plain">${low.map(p => `<li><span>${esc(p.name)} <span class="tag red">${p.stock} left</span></span><span class="tools"><button type="button" data-act="editProduct" data-id="${esc(p.id)}">Edit</button></span></li>`).join('')}</ul>` : '<p>Every product has more than 5 in stock.</p>'}`;
  },
  brand() {
    const s = Store.data.settings;
    draft = { logo: s.logo, payQr: s.payQr };
    return `<h1>Name and logo</h1><form class="form" id="brandForm">${field('Company name', 'name', s.name, { req: 1 })}${field('Short line under the name', 'tagline', s.tagline)}${photo('Logo', 'logo', s.logo, '<span class="hint">No logo yet</span>')}
      <label>Main colour<input type="color" name="color" id="f_color" value="${Store.hex(s.color)}"></label>${field('Top notice', 'announcement', s.announcement, { hint: 'leave empty to hide' })}
      <h2>Home page</h2>${field('Big heading', 'heroTitle', s.heroTitle, { req: 1 })}${pick('Combo shown at the top', 'heroCombo', s.heroCombo, Store.data.combos.map(c => [c.id, c.name]))}${field('Text under the heading', 'heroText', s.heroText, { rows: 2, full: 1 })}
      <h2>Contact</h2>${field('WhatsApp number', 'whatsapp', s.whatsapp, { hint: 'orders go here' })}${field('Phone', 'phone', s.phone)}${field('Email', 'email', s.email, { type: 'email' })}${field('Address', 'address', s.address)}${field('Facebook link', 'facebook', s.facebook)}${field('Instagram link', 'instagram', s.instagram)}${field('TikTok link', 'tiktok', s.tiktok)}${field('Small note at the bottom', 'footerNote', s.footerNote)}
      <h2>Delivery and payment</h2>${field('Delivery fee (Rs.)', 'deliveryFee', s.deliveryFee, { type: 'number' })}${field('Free delivery from (Rs.)', 'freeOver', s.freeOver, { type: 'number', hint: '0 means never free' })}${photo('Payment QR (eSewa, Khalti or bank)', 'payQr', s.payQr, '<span class="hint">No QR yet</span>')}
      <div class="acts"><button class="btn" type="submit">Save changes</button></div></form>`;
  },
  sections() {
    return `<h1>Sections</h1><p class="lead">The big parts of the site. They lead the menu and the home page.</p>${Store.data.sections.map(s => `<form class="form sec" data-section="${esc(s.id)}"><label>Name<input name="name" id="sn_${esc(s.id)}" value="${esc(s.name)}" required></label><label>Short line<input name="text" id="st_${esc(s.id)}" value="${esc(s.text)}"></label><label>Colour<input type="color" name="color" id="sc_${esc(s.id)}" value="${Store.hex(s.color)}"></label><div class="acts"><button class="btn" type="submit">Save</button><button class="btn line" type="button" data-act="dropSection" data-id="${esc(s.id)}">Delete</button></div><p class="full hint">Categories: ${Store.data.categories.filter(c => c.section === s.id).map(c => esc(c.name)).join(', ') || 'none yet. Add one in the Products tab.'}</p></form>`).join('')}<button class="btn line" type="button" data-act="addSection">Add a section</button>`;
  },
  products() {
    const list = Store.data.products.filter(p => (p.name + ' ' + catName(p.cat) + ' ' + Store.section(Store.sectionOf(p))?.name).toLowerCase().includes(find.toLowerCase()));
    return `<div class="row"><h1>Products</h1><button class="btn" type="button" data-act="editProduct">Add a product</button></div><input id="find" type="search" placeholder="Find a product" aria-label="Find a product" value="${esc(find)}">
      <ul class="items">${list.map(p => { const pr = Store.price(p); return `<li><span class="thumb ${p.active ? '' : 'off'}">${Store.pic(p)}</span><div><b>${esc(p.name)}</b>${p.active ? '' : '<span class="tag">Hidden</span>'}${p.stock <= 5 ? `<span class="tag red">${p.stock} left</span>` : ''}<small>${esc(Store.section(Store.sectionOf(p))?.name)}, ${esc(catName(p.cat))}, ${rs(pr.now)}${pr.was ? ` (was ${rs(pr.was)})` : ''}, stock ${p.stock}</small></div><span class="tools"><button type="button" data-act="editProduct" data-id="${esc(p.id)}">Edit</button><button type="button" data-act="toggle" data-list="products" data-id="${esc(p.id)}">${p.active ? 'Hide' : 'Show'}</button><button type="button" data-act="askDelete" data-list="products" data-id="${esc(p.id)}">Delete</button></span></li>`; }).join('') || '<li class="none">No product matches.</li>'}</ul>
      <h2>Categories</h2><ul class="items plain">${Store.data.categories.map(c => `<li><input value="${esc(c.name)}" aria-label="Category name" data-cat="${esc(c.id)}" id="cat_${esc(c.id)}"><span class="tools"><select data-catsec="${esc(c.id)}" id="cs_${esc(c.id)}" aria-label="Section">${secOptions(c.section)}</select><button type="button" data-act="dropCat" data-id="${esc(c.id)}">Delete</button></span></li>`).join('')}</ul><form id="catForm" class="photo"><input id="newCat" placeholder="New category" aria-label="New category" required style="max-width:300px"><select id="newCatSec" aria-label="Section" style="max-width:220px">${secOptions()}</select><button class="btn line" type="submit">Add category</button></form>`;
  },
  combos() {
    const s = Store.data.settings, ok = Store.combos().map(c => c.id);
    return `<div class="row"><h1>Combo packs</h1><button class="btn" type="button" data-act="editCombo">Add a combo</button></div>
      <ul class="items">${Store.data.combos.map(c => { const all = Store.comboItems(c).every(Boolean) && c.items.length, w = all ? Store.comboPrice(c) : null; return `<li><span class="thumb ${c.active ? '' : 'off'}">${Store.comboPic(c)}</span><div><b>${esc(c.name)}</b>${!c.active ? '<span class="tag">Hidden</span>' : !ok.includes(c.id) ? '<span class="tag red">Not on sale: a product is hidden or missing</span>' : ''}<small>${c.items.length} products, ${rs(w ? w.now : c.price)}${w?.save ? `, customer saves ${rs(w.save)}` : ''}</small></div><span class="tools"><button type="button" data-act="editCombo" data-id="${esc(c.id)}">Edit</button><button type="button" data-act="toggle" data-list="combos" data-id="${esc(c.id)}">${c.active ? 'Hide' : 'Show'}</button><button type="button" data-act="askDelete" data-list="combos" data-id="${esc(c.id)}">Delete</button></span></li>`; }).join('') || '<li>No combos yet.</li>'}</ul>
      <h2>Customer makes their own combo</h2><form class="form" id="builderForm"><div class="full">${tick('Let customers pick their own products', 'builderOn', s.builderOn)}</div>${field('First step: products', 'tier1n', s.tier1n, { type: 'number', min: 2 })}${field('First step: % off', 'tier1p', s.tier1p, { type: 'number', max: 90 })}${field('Second step: products', 'tier2n', s.tier2n, { type: 'number', min: 2 })}${field('Second step: % off', 'tier2p', s.tier2p, { type: 'number', max: 90 })}<div class="acts"><button class="btn" type="submit">Save</button></div></form>`;
  },
  offers() {
    return `<div class="row"><h1>Offers</h1><button class="btn" type="button" data-act="editOffer">Add an offer</button></div><p class="lead">A sale lowers the price by itself. A coupon needs a code in the cart.</p>
      <ul class="items plain">${Store.data.offers.map(o => { const t = Store.today(), st = !o.active ? ['Off', ''] : o.end && o.end < t ? ['Ended', 'red'] : o.start && o.start > t ? ['Starts ' + o.start, ''] : ['Running', 'green']; return `<li><div><b>${esc(o.title)}</b><span class="tag ${st[1]}">${esc(st[0])}</span><small>${o.kind === 'sale' ? 'Sale' : 'Coupon ' + esc(o.code)}, ${o.type === 'flat' ? rs(o.value) : esc(o.value) + '%'} off${o.kind === 'sale' ? ` on ${esc(scopeName(o.scope))}` : o.min ? ` from ${rs(o.min)}` : ''}${o.end ? `, until ${esc(o.end)}` : ''}</small></div><span class="tools"><button type="button" data-act="editOffer" data-id="${esc(o.id)}">Edit</button><button type="button" data-act="toggle" data-list="offers" data-id="${esc(o.id)}">${o.active ? 'Turn off' : 'Turn on'}</button><button type="button" data-act="askDelete" data-list="offers" data-id="${esc(o.id)}">Delete</button></span></li>`; }).join('') || '<li>No offers yet.</li>'}</ul>`;
  },
  orders() {
    const o = orders();
    return `<div class="row"><h1>Orders</h1>${o.length ? '<button class="btn line" type="button" data-act="csv">Download as CSV</button>' : ''}</div><p class="tell">Only orders placed in this same browser show here. Customers' orders from other phones and computers reach you on WhatsApp. To see them here, the shop needs a server.</p>
      ${o.map(x => `<article class="order"><div><b>${esc(x.id)}</b>, ${esc(new Date(x.at).toLocaleString())}<ul>${x.lines.map(l => `<li>${esc(l.qty)} × ${esc(l.name)} <small>${esc(l.detail)}</small></li>`).join('')}</ul><p>${esc(x.name)}, ${esc(x.phone)}<br>${esc(x.address)}, ${esc(x.city)}${x.note ? `<br>Note: ${esc(x.note)}` : ''}</p></div><div><b>${rs(x.total)}</b><p>${esc(x.pay)}</p><label>Status<select data-order="${esc(x.id)}" id="st_${esc(x.id)}">${['New', 'Confirmed', 'Sent', 'Delivered', 'Cancelled'].map(s => `<option ${s === x.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div></article>`).join('') || '<p>No orders yet.</p>'}${o.length ? '<p class="hint">Stock goes down when an order is confirmed, and comes back if it is cancelled.</p>' : ''}`;
  },
  publish() {
    return `<h1>Publish and backup</h1><p class="tell">Your changes are saved in this browser only. Visitors see them after you publish.</p><h2>Publish</h2><ol class="steps"><li>Download the shop data file.</li><li>Put it in the website's <b>data</b> folder, in place of the old <b>store-data.js</b>.</li><li>If the site is already online, upload that same file to the hosting.</li></ol><p><button class="btn" type="button" data-act="publish">Download store-data.js</button></p>
      <h2 class="gap">Bring back a backup</h2><p class="hint">Any store-data.js you downloaded before works as a backup. This replaces what is in the admin panel now.</p><input type="file" id="restore" accept=".js,.json" aria-label="Backup file">
      <h2 class="gap">Start again</h2><p class="hint">Removes the changes in this browser and goes back to the published data file.</p><p><button class="btn line" type="button" data-act="askReset">Remove my changes</button></p>`;
  }
};
function show(focus) {
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, t]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  main.innerHTML = views[tab](); Store.brand(); document.title = TABS[tab] + ' | Shop admin';
  if (focus) $(focus)?.focus();
}

/* ---------- Edit boxes ---------- */
const buttons = '<div class="acts"><button class="btn" type="submit">Save</button><button class="btn line" type="button" data-act="cancel">Cancel</button></div>';
const shadeRow = s => `<div class="shade-row"><input type="color" value="${Store.hex(s.hex)}" aria-label="Shade colour"><input value="${esc(s.name)}" placeholder="Shade name" aria-label="Shade name"><button type="button" class="mini-btn" data-act="dropShade">Remove</button></div>`;
const box = html => { dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; };
const acts = {
  tab(d) { location.hash = d.tab; },
  cancel() { dlg.close(); },
  editProduct(d) {
    const p = Store.data.products.find(x => x.id === d.id) || { id: '', name: '', cat: Store.data.categories[0]?.id, kind: 'lipstick', color: '#e0446e', price: '', mrp: 0, stock: 10, size: '', best: false, active: true, img: '', text: '', use: '', ingredients: '', shades: [] };
    draft = { id: p.id, img: p.img };
    box(`<h2>${p.id ? 'Edit product' : 'Add a product'}</h2><form class="form" id="productForm">${field('Name', 'name', p.name, { req: 1 })}${pick('Category', 'cat', p.cat, catOptions())}${field('Price (Rs.)', 'price', p.price, { type: 'number', req: 1, min: 1 })}${field('Old price (Rs.)', 'mrp', p.mrp || '', { type: 'number', hint: 'shown crossed out' })}${field('Stock', 'stock', p.stock, { type: 'number', req: 1 })}${field('Size', 'size', p.size, { hint: 'such as 50 ml' })}
      ${photo('Product photo', 'img', p.img, Store.art(p.kind, p.color))}${pick('Drawing, used when there is no photo', 'kind', p.kind, Object.entries(Store.KINDS))}<label>Product colour<input type="color" name="color" id="f_color" value="${Store.hex(p.color)}"></label>
      ${field('Short description', 'text', p.text, { rows: 2, full: 1 })}${field('How to use', 'use', p.use, { rows: 2, full: 1 })}${field('Ingredients', 'ingredients', p.ingredients, { rows: 2, full: 1 })}
      <div class="full"><b>Colours or shades</b><div id="shadeRows">${(p.shades || []).map(shadeRow).join('')}</div><button type="button" class="mini-btn" data-act="addShade">Add a colour</button></div>${tick('Show in best sellers', 'best', p.best)}${tick('Show in the shop', 'active', p.active)}${buttons}</form>`);
  },
  addShade() { $('#shadeRows').insertAdjacentHTML('beforeend', shadeRow({ name: '', hex: '#d0406a' })); $('#shadeRows').lastElementChild.children[1].focus(); },
  dropShade(d, b) { b.parentElement.remove(); },
  editCombo(d) {
    const c = Store.data.combos.find(x => x.id === d.id) || { id: '', name: '', text: '', items: [], price: '', img: '', active: true };
    draft = { id: c.id, img: c.img };
    box(`<h2>${c.id ? 'Edit combo' : 'Add a combo'}</h2><form class="form" id="comboForm">${field('Combo name', 'name', c.name, { req: 1 })}${field('Combo price (Rs.)', 'price', c.price, { type: 'number', req: 1, min: 1 })}${field('Short description', 'text', c.text, { full: 1 })}
      <div class="full"><b>Products in this combo</b><div class="choose">${Store.data.products.map(p => `<label class="tick"><input type="checkbox" name="items" value="${esc(p.id)}" ${c.items.includes(p.id) ? 'checked' : ''}><span>${esc(p.name)} <small>${rs(Store.price(p).now)}${p.active ? '' : ', hidden'}</small></span></label>`).join('')}</div></div><p class="full good" id="worth"></p>
      ${photo('Combo photo', 'img', c.img, '<span class="hint">Product pictures are used</span>')}${tick('Show in the shop', 'active', c.active)}${buttons}</form>`);
    worth();
  },
  editOffer(d) {
    const o = Store.data.offers.find(x => x.id === d.id) || { id: '', kind: 'sale', title: '', text: '', scope: 'all', type: 'percent', value: 10, code: '', min: 0, start: '', end: '', active: true };
    draft = { id: o.id };
    box(`<h2>${o.id ? 'Edit offer' : 'Add an offer'}</h2><form class="form" id="offerForm">${field('Offer title', 'title', o.title, { req: 1 })}${pick('Kind', 'kind', o.kind, [['sale', 'Sale, price drops by itself'], ['coupon', 'Coupon, customer types a code']])}${field('Short text', 'text', o.text, { full: 1 })}
      ${pick('Works on', 'scope', o.scope, [['all', 'All products'], ['combos', 'Combo packs'], ...Store.data.sections.map(s => ['sec:' + s.id, 'All of ' + s.name]), ...catOptions()])}${field('Code', 'code', o.code)}${pick('Discount in', 'type', o.type, [['percent', '%'], ['flat', 'Rs.']])}${field('Discount amount', 'value', o.value, { type: 'number', min: 1, req: 1 })}${field('Smallest order (Rs.)', 'min', o.min, { type: 'number' })}${field('Start date', 'start', o.start, { type: 'date', hint: 'empty means now' })}${field('Last date', 'end', o.end, { type: 'date', hint: 'empty means no end' })}${tick('Offer is on', 'active', o.active)}${buttons}</form>`);
    offerFields();
  },
  toggle(d) { change(x => { const i = x[d.list].find(y => y.id === d.id); i.active = !i.active; }); show(`[data-act=toggle][data-id="${CSS.escape(d.id)}"]`); },
  askDelete(d) {
    const x = Store.data[d.list].find(y => y.id === d.id), used = d.list === 'products' ? Store.data.combos.filter(c => c.items.includes(d.id)) : [];
    box(`<h2>Delete ${esc(x.name || x.title)}?</h2><p>${used.length ? `It is part of ${used.map(c => esc(c.name)).join(', ')}. It will be taken out there, and ${used.length > 1 ? 'those combos' : 'that combo'} will be hidden until you check the price.` : 'This cannot be undone, unless you have a backup.'}</p><p class="acts gap"><button class="btn" type="button" data-act="reallyDelete" data-list="${d.list}" data-id="${esc(d.id)}">Delete</button><button class="btn line" type="button" data-act="cancel">Keep it</button></p>`);
  },
  reallyDelete(d) { change(x => { x[d.list] = x[d.list].filter(y => y.id !== d.id); if (d.list === 'products') x.combos.forEach(c => { if (c.items.includes(d.id)) { c.items = c.items.filter(i => i !== d.id); c.active = false; } }); }, 'Deleted'); dlg.close(); show(); },
  addSection() { change(x => { x.sections.push({ id: newId('s'), name: 'New section', text: '', color: '#7a4fb0' }); }, 'Section added'); show(); [...document.querySelectorAll('.sec [name=name]')].pop().select(); },
  dropSection(d) {
    if (Store.data.sections.length < 2) return toast('The site needs at least one section');
    if (Store.data.categories.some(c => c.section === d.id)) return toast('Move its categories to another section first, in the Products tab');
    if (Store.data.offers.some(o => o.scope === 'sec:' + d.id)) return toast('An offer uses this section. Change the offer first.');
    change(x => { x.sections = x.sections.filter(s => s.id !== d.id); }, 'Section deleted'); show();
  },
  dropCat(d) {
    const n = Store.data.products.filter(p => p.cat === d.id).length;
    if (n) return toast(`${n} products use this category. Move them first.`);
    if (Store.data.offers.some(o => o.scope === d.id)) return toast('An offer uses this category. Change the offer first.');
    change(x => { x.categories = x.categories.filter(c => c.id !== d.id); }, 'Category deleted'); show();
  },
  noPhoto(d) { draft[d.name] = ''; const w = $(`[data-photo="${d.name}"]`); w.querySelector('.see').innerHTML = '<span class="hint">No image</span>'; w.querySelectorAll('input').forEach(i => { i.value = ''; }); },
  publish() { download('store-data.js', '// Made by admin.html. Put this file in the data folder.\nwindow.STORE_DATA = ' + JSON.stringify(Store.data, null, 1).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ') + ';\n', 'text/javascript'); toast('Now put this file in the data folder'); },
  csv() {
    const q = v => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    download('orders.csv', '\ufeff' + [['Order', 'Date', 'Name', 'Phone', 'Address', 'City', 'Products', 'Discount', 'Delivery', 'Total', 'Payment', 'Status'], ...orders().map(o => [o.id, new Date(o.at).toLocaleString(), o.name, o.phone, o.address, o.city, o.lines.map(l => `${l.qty} x ${l.name} ${l.detail}`).join('; '), o.discount, o.delivery, o.total, o.pay, o.status])].map(r => r.map(q).join(',')).join('\r\n'), 'text/csv');
  },
  askReset() { box('<h2>Remove your changes?</h2><p>The admin panel goes back to the published data file. Download a backup first if you may need these changes.</p><p class="acts gap"><button class="btn" type="button" data-act="reset">Remove my changes</button><button class="btn line" type="button" data-act="cancel">Keep them</button></p>'); },
  reset() { Store.reset(); dlg.close(); show(); toast('Back to the published data'); }
};
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function worth() {
  const f = $('#comboForm'), ids = [...f.querySelectorAll('[name=items]:checked')].map(i => i.value), sum = ids.reduce((t, id) => t + Store.price(Store.data.products.find(p => p.id === id)).now, 0), price = +f.elements.price.value, w = $('#worth');
  w.className = 'full ' + (price && price >= sum ? 'low' : 'good');
  w.textContent = !ids.length ? 'Pick at least two products.' : `Bought one by one: ${rs(sum)}. ` + (!price ? `A price near ${rs(sum * .88)} gives 12% off.` : price < sum ? `Customer saves ${rs(sum - price)} (${Math.round((1 - price / sum) * 100)}%).` : 'The combo price is not lower than that.');
}
function offerFields() {
  const e = $('#offerForm').elements, sale = e.kind.value === 'sale';
  const row = (n, on) => { e[n].closest('label').hidden = !on; };
  row('scope', sale); row('code', !sale); row('min', !sale); row('type', !sale); e.code.required = !sale;
  if (sale) e.type.value = 'percent';
  e.value.max = e.type.value === 'percent' ? 100 : '';
}
// Photos are made smaller before saving, because the browser keeps only about 5 MB.
function shrink(file, max) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)) || 1, c = document.createElement('canvas'); c.width = Math.max(1, Math.round((im.width || max) * k)); c.height = Math.max(1, Math.round((im.height || max) * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/webp', .82)); };
    im.onerror = () => { URL.revokeObjectURL(url); no(new Error('bad image')); };
    im.src = url;
  });
}
function setPhoto(name, src) { draft[name] = src; const see = $(`[data-photo="${name}"] .see`), im = new Image(); im.alt = ''; im.src = src; see.replaceChildren(...(src ? [im] : [])); }

/* ---------- Events ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) acts[b.dataset.act](b.dataset, b); });
document.addEventListener('input', e => {
  if (e.target.id === 'find') { find = e.target.value; const at = e.target.selectionStart; show('#find'); $('#find').setSelectionRange(at, at); }
  if (e.target.closest('#comboForm')) worth();
  if (e.target.closest('#offerForm')) offerFields();
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.file && t.files[0]) { try { setPhoto(t.dataset.file, await shrink(t.files[0], t.dataset.file === 'logo' ? 400 : 700)); $(`[data-path="${t.dataset.file}"]`).value = ''; } catch { toast('That file is not an image this browser can open'); } }
  if (t.dataset.path) setPhoto(t.dataset.path, t.value.trim());
  if (t.dataset.cat) { if (t.value.trim()) change(d => { d.categories.find(c => c.id === t.dataset.cat).name = t.value.trim(); }); else { t.value = catName(t.dataset.cat); toast('A category needs a name'); } }
  if (t.dataset.catsec) change(d => { d.categories.find(c => c.id === t.dataset.catsec).section = t.value; }, 'Category moved');
  if (t.dataset.order) {
    const list = orders(), o = list.find(x => x.id === t.dataset.order), takes = !['New', 'Cancelled'].includes(t.value);
    if (takes !== !!o.stocked) { if (!change(d => o.lines.forEach(l => l.items.forEach(id => { const p = d.products.find(x => x.id === id); if (p) p.stock = Math.max(0, p.stock + (takes ? -l.qty : l.qty)); })), takes ? 'Order updated, stock reduced' : 'Order updated, stock returned')) return show(); o.stocked = takes; } else toast('Order updated');
    o.status = t.value; Store.write('shop.orders', list);
  }
  if (t.id === 'restore' && t.files[0]) {
    try {
      const s = await t.files[0].text(), d = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1));
      if (!d.settings || !['products', 'combos', 'offers', 'categories'].every(k => Array.isArray(d[k]))) throw 0;
      if (Store.save(d)) { show(); toast('Backup is back'); } else toast('Not restored: browser storage is full');
    } catch { toast('This is not a file downloaded from this admin panel'); }
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, v = Object.fromEntries([...new FormData(f)].map(([k, x]) => [k, typeof x === 'string' ? x.trim() : x])), num = (...k) => k.forEach(n => { v[n] = Math.max(0, Math.round(+v[n] || 0)); });
  const put = (list, item, prefix) => change(d => { const i = d[list].findIndex(x => x.id === draft.id); if (i < 0) d[list].unshift({ id: newId(prefix), ...item }); else d[list][i] = { ...d[list][i], ...item }; });
  let ok = false;
  if (f.id === 'brandForm') { num('deliveryFee', 'freeOver'); if (change(d => { Object.assign(d.settings, v, { logo: draft.logo, payQr: draft.payQr }); })) { const y = scrollY; show(); scrollTo(0, y); } return; }
  if (f.dataset.section) { if (!v.name) return toast('A section needs a name'); change(d => { Object.assign(d.sections.find(s => s.id === f.dataset.section), v); }); return; }
  if (f.id === 'builderForm') { num('tier1n', 'tier1p', 'tier2n', 'tier2p'); v.builderOn = f.elements.builderOn.checked; change(d => { Object.assign(d.settings, v); }); return; }
  if (f.id === 'catForm') { change(d => { d.categories.push({ id: newId('cat'), name: $('#newCat').value.trim(), section: $('#newCatSec').value }); }, 'Category added'); return show('#newCat'); }
  if (f.id === 'productForm') {
    num('price', 'mrp', 'stock');
    const shades = [...document.querySelectorAll('.shade-row')].map(r => ({ hex: r.children[0].value, name: r.children[1].value.trim() })).filter(s => s.name);
    if (new Set(shades.map(s => s.name)).size < shades.length) return toast('Two shades have the same name');
    ok = put('products', { ...v, img: draft.img, shades, best: f.elements.best.checked, active: f.elements.active.checked }, 'p');
  }
  if (f.id === 'comboForm') {
    num('price'); const items = [...f.querySelectorAll('[name=items]:checked')].map(i => i.value);
    if (items.length < 2) return toast('Pick at least two products');
    ok = put('combos', { ...v, items, img: draft.img, active: f.elements.active.checked }, 'c');
  }
  if (f.id === 'offerForm') {
    num('value', 'min'); v.code = v.code.toUpperCase().replace(/\s/g, '');
    if (v.kind === 'coupon') { v.scope = 'all'; if (!v.code) return toast('Type a code'); if (Store.data.offers.some(o => o.id !== draft.id && o.kind === 'coupon' && o.code === v.code)) return toast('Another coupon already uses this code'); } else { v.code = ''; v.min = 0; }
    if (v.start && v.end && v.end < v.start) return toast('The last date is before the start date');
    ok = put('offers', { ...v, active: f.elements.active.checked }, 'o');
  }
  if (ok) { dlg.close(); show(); }
});
const route = () => { const k = location.hash.slice(1); tab = TABS[k] ? k : 'home'; show(); scrollTo(0, 0); };
addEventListener('hashchange', route);
addEventListener('storage', e => { if (e.key === 'shop.data') { Store.reload(); if (tab !== 'brand' && !dlg.open) show(); } if (e.key === 'shop.orders' && ['orders', 'home'].includes(tab) && !dlg.open) show(); });
route();
