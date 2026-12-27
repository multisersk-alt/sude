const { esc, rs } = Store;
const $ = s => document.querySelector(s);
const main = $('#main');
let saved = Store.read('shop.saved', []), coupon = Store.read('shop.coupon', '');
let filter = { sort: 'best', offer: false }, shades = {}, qty = 1, pack = [], packShades = {}, lastOrder = null, page = '', timer;

const go = h => { location.hash = h; };
const catName = id => Store.data.categories.find(c => c.id === id)?.name || '';
const tint = (c, n = 24) => `background:color-mix(in srgb, ${Store.hex(c)} ${n}%, #fff)`;
const priceHtml = p => `<p class="price"><b>${rs(p.now)}</b>${p.was ? ` <s>${rs(p.was)}</s>` : ''}</p>`;
const firstShade = p => p.shades?.[0]?.name;
const shadesFor = (ids, chosen) => Object.fromEntries(ids.map(id => [id, chosen[id] || firstShade(Store.product(id))]).filter(x => x[1]));

/* ---------- Pieces ---------- */
function card(p) {
  const pr = Store.price(p), out = p.stock < 1;
  return `<article class="card">
    <a class="tile" href="#/product/${esc(p.id)}" style="${tint(p.color)}" aria-label="${esc(p.name)}">${Store.pic(p, firstShade(p))}${out ? '<em class="flag out">Sold out</em>' : pr.off ? `<em class="flag">${pr.off}% off</em>` : ''}</a>
    <button class="heart" type="button" data-act="save" data-id="${esc(p.id)}" aria-pressed="${saved.includes(p.id)}" aria-label="Save ${esc(p.name)}"><svg viewBox="0 0 24 24"><path d="M12 20S4 14.5 4 9a4.3 4.3 0 0 1 8-2.200A4.300 4.300 0 0 1 20 9c0 5.500-8 11-8 11Z"/></svg></button>
    <h3><a href="#/product/${esc(p.id)}">${esc(p.name)}</a></h3>
    <p class="meta">${esc([catName(p.cat), p.size].filter(Boolean).join(', '))}</p>
    ${p.shades?.length ? `<p class="dots" aria-label="${p.shades.length} colours">${p.shades.slice(0, 5).map(s => `<i style="background:${Store.hex(s.hex)}"></i>`).join('')}</p>` : ''}
    ${priceHtml(pr)}
    ${out ? '<button class="btn line" disabled>Sold out</button>' : p.shades?.length > 1 ? `<a class="btn line" href="#/product/${esc(p.id)}">Choose colour</a>` : `<button class="btn line" type="button" data-act="add" data-id="${esc(p.id)}">Add to cart</button>`}
  </article>`;
}
function comboCard(c) {
  const pr = Store.comboPrice(c), items = Store.comboItems(c), out = items.some(p => p.stock < 1);
  return `<article class="combo">
    <a class="tile" href="#/combo/${esc(c.id)}" style="${tint(items[0].color, 30)}" aria-label="${esc(c.name)}">${Store.comboPic(c)}${out ? '<em class="flag out">Sold out</em>' : pr.save ? `<em class="flag">Save ${rs(pr.save)}</em>` : ''}</a>
    <div><h3><a href="#/combo/${esc(c.id)}">${esc(c.name)}</a></h3>
    <p class="meta">${items.map(p => esc(p.name)).join(' + ')}</p>${priceHtml(pr)}
    <a class="btn" href="#/combo/${esc(c.id)}">See the combo</a></div>
  </article>`;
}
const shadePick = (p, chosen, act) => p.shades?.length ? `<fieldset class="shades"><legend>Colour: <b>${esc(chosen)}</b></legend>${p.shades.map(s => `<button type="button" data-act="${act}" data-id="${esc(p.id)}" data-shade="${esc(s.name)}" aria-pressed="${s.name === chosen}" aria-label="${esc(s.name)}" title="${esc(s.name)}" style="background:${Store.hex(s.hex)}"></button>`).join('')}</fieldset>` : '';
const grid = list => `<div class="grid">${list.map(card).join('')}</div>`;
function offerCard(o) {
  const big = o.type === 'flat' ? rs(o.value) : o.value + '%';
  const where = o.scope === 'all' ? '' : o.scope === 'combos' ? 'combo packs' : Store.section(o.scope.slice(4))?.name || catName(o.scope);
  return `<article class="offer"><p class="big">${big} <small>off</small></p><div><h3>${esc(o.title)}</h3><p>${esc(o.text)}</p>
    ${o.end ? `<p class="left" data-end="${esc(o.end)}"></p>` : ''}
    ${o.kind === 'coupon' ? `<button class="code" type="button" data-act="useCode" data-code="${esc(o.code)}"><b>${esc(o.code)}</b> Use code</button>` : `<a class="code" href="${o.scope === 'combos' ? '#/combos' : o.scope === 'all' ? '#/shop' : o.scope.startsWith('sec:') ? '#/section/' + esc(o.scope.slice(4)) : '#/shop/' + esc(o.scope)}">Shop ${esc(where || 'all products')}</a>`}</div></article>`;
}
const empty = (h, t, link = '#/shop', label = 'See all products') => `<section class="band empty"><h1>${h}</h1><p>${t}</p><a class="btn" href="${link}">${label}</a></section>`;

/* ---------- Pages ---------- */
const field = s => `background:${Store.hex(s.color)};color:${Store.inkOn(s.color)}`;
const trio = s => { const all = Store.products().filter(p => inSection(p, s.id)), kinds = all.filter((p, i) => all.findIndex(x => x.cat === p.cat) === i); return `<div class="trio" aria-hidden="true">${[...new Set([...kinds, ...all])].slice(0, 3).map(p => `<span>${Store.pic(p, firstShade(p))}</span>`).join('')}</div>`; };
const panel = s => `<article class="panel" style="${field(s)}"><h2><a href="#/section/${esc(s.id)}">${esc(s.name)}</a></h2><p>${esc(s.text)}</p><p class="cats">${Store.data.categories.filter(c => c.section === s.id).map(c => `<a href="#/shop/${esc(c.id)}">${esc(c.name)}</a>`).join('')}</p>${trio(s)}</article>`;
// One best seller from each section in turn, so no section is pushed off the page.
function mixed(list) {
  const rows = Store.data.sections.map(s => list.filter(p => inSection(p, s.id))), out = [];
  for (let i = 0; out.length < list.length && i < list.length; i++) rows.forEach(r => { if (r[i]) out.push(r[i]); });
  return out;
}
function home() {
  const s = Store.data.settings, all = Store.products(), hero = Store.combo(s.heroCombo) || Store.combos()[0], best = all.filter(p => p.best), offers = Store.liveOffers();
  const hp = hero && Store.comboPrice(hero);
  return `<h1 class="sr">${esc(s.name)}</h1><section class="panels">${Store.data.sections.map(panel).join('')}</section>
    ${offers.length ? `<section class="band offers"><h2>Offers running now</h2><div class="tickets">${offers.map(offerCard).join('')}</div></section>` : ''}
    <section class="hero"><div class="say"><h2>${esc(s.heroTitle)}</h2><p>${esc(s.heroText)}</p>
      ${hero ? `<p class="deal"><b>${rs(hp.now)}</b>${hp.was ? ` <s>${rs(hp.was)}</s>` : ''}<span>${esc(hero.name)}</span></p><p class="acts"><a class="btn" href="#/combo/${esc(hero.id)}">Shop this combo</a><a class="btn ghost" href="#/shop">All products</a></p>` : '<p class="acts"><a class="btn" href="#/shop">All products</a></p>'}</div>
      <div class="stage" aria-hidden="true">${hero ? hero.img ? Store.comboPic(hero) : Store.comboItems(hero).slice(0, 4).map(p => `<span>${Store.pic(p, firstShade(p))}<i></i></span>`).join('') : ''}</div></section>
    ${best.length ? `<section class="band"><div class="row"><h2>Best sellers</h2><a href="#/shop">See all ${all.length} products</a></div>${grid(mixed(best).slice(0, 8))}</section>` : ''}
    ${Store.combos().length ? `<section class="band blush"><div class="row"><h2>Combo packs cost less</h2><a href="#/combos">See all combos</a></div><div class="combos">${Store.combos().slice(0, 4).map(comboCard).join('')}</div></section>` : ''}
    ${s.builderOn ? `<section class="band make"><div><h2>Make your own combo</h2><p>${tierText()}</p></div><a class="btn" href="#/build">Start picking</a></section>` : ''}`;
}
const tierText = () => { const s = Store.data.settings; return `Pick any ${s.tier1n} products for ${s.tier1p}% off${s.tier2n > s.tier1n ? `, or ${s.tier2n} for ${s.tier2p}% off` : ''}.`; };

const shop = cat => listing(Store.data.categories.find(c => c.id === cat)?.section, cat);
const sectionPage = id => Store.section(id) ? listing(id) : empty('Page not found', 'Try the product list instead.');
const inSection = (p, id) => Store.sectionOf(p) === id;
function listing(sec, cat = 'all') {
  const q = $('#search').value.trim().toLowerCase(), hit = (...t) => t.join(' ').toLowerCase().includes(q), S = Store.section(sec), landing = S && cat === 'all';
  const list = Store.products().filter(p => (!sec || inSection(p, sec)) && (cat === 'all' || p.cat === cat) && (!filter.offer || Store.price(p).off) && (!q || hit(p.name, p.text, catName(p.cat), Store.section(Store.sectionOf(p)).name, ...(p.shades || []).map(s => s.name))));
  const by = { best: (a, b) => (b.best ? 1 : 0) - (a.best ? 1 : 0), low: (a, b) => Store.price(a).now - Store.price(b).now, high: (a, b) => Store.price(b).now - Store.price(a).now, off: (a, b) => Store.price(b).off - Store.price(a).off };
  list.sort(by[filter.sort]);
  const packs = q ? Store.combos().filter(c => hit(c.name, c.text, ...Store.comboItems(c).map(p => p.name))) : landing ? Store.combos().filter(c => Store.comboItems(c).some(p => inSection(p, sec))) : [];
  const chips = S ? [['#/section/' + S.id, 'All', cat === 'all'], ...Store.data.categories.filter(c => c.section === sec).map(c => ['#/shop/' + c.id, c.name, c.id === cat])] : [['#/shop', 'All', true], ...Store.data.sections.map(s => ['#/section/' + s.id, s.name, false])];
  return `${landing ? `<section class="banner" style="${field(S)}"><div><h1>${esc(S.name)}</h1><p>${esc(S.text)}</p></div>${trio(S)}</section>` : ''}<section class="band">${landing ? '' : `<h1>${q ? `Results for “${esc($('#search').value.trim())}”` : esc(catName(cat) || 'All products')}</h1>`}
    <div class="filters"><div class="chips">${chips.map(([h, n, on]) => `<a href="${esc(h)}" ${on ? 'aria-current="page"' : ''}>${esc(n)}</a>`).join('')}</div>
    <label class="tick"><input type="checkbox" id="onlyOffer" ${filter.offer ? 'checked' : ''}> On offer</label>
    <label>Sort <select id="sort">${[['best', 'Best sellers'], ['low', 'Price, low to high'], ['high', 'Price, high to low'], ['off', 'Biggest discount']].map(([v, t]) => `<option value="${v}" ${v === filter.sort ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
    ${list.length ? grid(list) : `<p class="none">No products here. ${q ? 'Try a shorter word' : 'Try another category'} or <button type="button" class="link" data-act="clear">clear the filters</button>.</p>`}</section>
    ${packs.length ? `<section class="band blush"><h2>${landing ? 'Combo packs' : 'Combos that match'}</h2><div class="combos">${packs.map(comboCard).join('')}</div></section>` : ''}`;
}
function productPage(id) {
  const p = Store.product(id);
  if (!p) return empty('This product is not available', 'It may have been removed from the shop.');
  const pr = Store.price(p), sh = shades[id] || firstShade(p), inPacks = Store.combos().filter(c => c.items.includes(id)), more = Store.products().filter(x => x.id !== id && x.cat === p.cat);
  return `<section class="detail"><div class="show" style="${tint(Store.data.products && (p.shades?.find(s => s.name === sh)?.hex || p.color), 32)}">${Store.pic(p, sh)}</div>
    <div class="info"><p class="crumb"><a href="#/section/${esc(Store.sectionOf(p))}">${esc(Store.section(Store.sectionOf(p))?.name)}</a> / <a href="#/shop/${esc(p.cat)}">${esc(catName(p.cat))}</a></p><h1>${esc(p.name)}</h1><p class="lead">${esc(p.text)}</p>
    ${priceHtml(pr)}${pr.off ? `<p class="good">You save ${rs(pr.was - pr.now)} (${pr.off}%)</p>` : ''}
    ${shadePick(p, sh, 'shade')}
    ${p.stock > 0 ? `<div class="buy"><div class="qty"><button type="button" data-act="qty" data-by="-1" aria-label="One less">−</button><output>${qty}</output><button type="button" data-act="qty" data-by="1" aria-label="One more">+</button></div><button class="btn" type="button" data-act="add" data-id="${esc(id)}">Add to cart</button><button class="btn line" type="button" data-act="save" data-id="${esc(id)}" aria-pressed="${saved.includes(id)}">${saved.includes(id) ? 'Saved' : 'Save'}</button></div>${p.stock <= 5 ? `<p class="low">Only ${p.stock} left</p>` : ''}` : '<p class="low">Sold out right now</p>'}
    <dl>${[['Size', p.size], ['How to use', p.use], ['Ingredients', p.ingredients]].filter(x => x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl></div></section>
    ${inPacks.length ? `<section class="band blush"><h2>Cheaper in a combo</h2><div class="combos">${inPacks.map(comboCard).join('')}</div></section>` : ''}
    ${more.length ? `<section class="band"><h2>More in ${esc(catName(p.cat))}</h2>${grid(more.slice(0, 4))}</section>` : ''}`;
}
function comboPage(id) {
  const c = Store.combo(id);
  if (!c) return empty('This combo is not available', 'One of its products may be out of the shop.', '#/combos', 'See other combos');
  const pr = Store.comboPrice(c), items = Store.comboItems(c), sh = shadesFor(c.items, shades), out = items.some(p => p.stock < 1);
  return `<section class="detail"><div class="show" style="${tint(items[0].color, 32)}">${Store.comboPic(c, sh)}</div>
    <div class="info"><p class="crumb"><a href="#/combos">Combo packs</a></p><h1>${esc(c.name)}</h1><p class="lead">${esc(c.text)}</p>${priceHtml(pr)}${pr.save ? `<p class="good">You save ${rs(pr.save)} compared with buying them one by one</p>` : ''}
    <h2 class="small">In this combo</h2><ul class="inside">${items.map(p => `<li><span style="${tint(p.color)}">${Store.pic(p, sh[p.id])}</span><div><a href="#/product/${esc(p.id)}">${esc(p.name)}</a> <small>${rs(Store.price(p).now)}</small>${shadePick(p, sh[p.id], 'shade')}</div></li>`).join('')}</ul>
    ${out ? '<p class="low">Sold out right now</p>' : `<button class="btn wide" type="button" data-act="addCombo" data-id="${esc(id)}">Add combo to cart</button>`}</div></section>`;
}
const combosPage = () => `<section class="band"><h1>Combo packs</h1><p class="lead">Each pack costs less than its products bought one by one.</p>${Store.combos().length ? `<div class="combos">${Store.combos().map(comboCard).join('')}</div>` : '<p class="none">No combo packs right now.</p>'}</section>${Store.data.settings.builderOn ? `<section class="band make"><div><h2>Make your own combo</h2><p>${tierText()}</p></div><a class="btn" href="#/build">Start picking</a></section>` : ''}`;
function offersPage() {
  const o = Store.liveOffers(), sale = Store.products().filter(p => Store.price(p).off);
  return `<section class="band offers"><h1>Offers</h1>${o.length ? `<div class="tickets">${o.map(offerCard).join('')}</div>` : '<p>No offers are running right now.</p>'}</section>${sale.length ? `<section class="band"><h2>Products at a lower price</h2>${grid(sale)}</section>` : ''}`;
}
function build() {
  const s = Store.data.settings;
  if (!s.builderOn) return empty('Ready-made combos', 'Making your own combo is not open right now.', '#/combos', 'See combo packs');
  pack = pack.filter(id => Store.product(id)?.stock > 0);
  const pr = Store.customPrice(pack), next = [s.tier1n, s.tier2n].map(Number).filter(n => n > pack.length).sort((a, b) => a - b)[0];
  const msg = next ? `Add ${next - pack.length} more for ${Store.tier(next)}% off` : `${pr.pct}% off is applied`;
  return `<section class="band builder"><h1>Make your own combo</h1><p class="lead">${tierText()}</p>
    ${Store.data.sections.map(s => [s, Store.products().filter(p => p.stock > 0 && inSection(p, s.id))]).filter(x => x[1].length).map(([s, list]) => `<h2 class="gap">${esc(s.name)}</h2><div class="grid pick">${list.map(p => { const on = pack.includes(p.id), sh = packShades[p.id] || firstShade(p); return `<article class="card ${on ? 'on' : ''}"><button class="tile" type="button" data-act="pick" data-id="${esc(p.id)}" aria-pressed="${on}" aria-label="${esc(p.name)}" style="${tint(p.color)}">${Store.pic(p, sh)}<em class="flag">${on ? 'Added' : 'Add'}</em></button><h3>${esc(p.name)}</h3>${priceHtml(Store.price(p))}${on ? shadePick(p, sh, 'packShade') : ''}</article>`; }).join('')}</div>`).join('')}
    <div class="tray"><div class="mini">${pack.length ? pack.map(id => `<span>${Store.pic(Store.product(id), packShades[id])}</span>`).join('') : ''}</div><p><b>${pack.length} picked${pack.length ? `, ${rs(pr.now)}` : ''}</b>${pr.was ? ` <s>${rs(pr.was)}</s>` : ''}<br>${msg}</p><button class="btn" type="button" data-act="addPack" ${pack.length < s.tier1n ? 'disabled' : ''}>Add to cart</button></div></section>`;
}
function savedPage() {
  const list = saved.map(Store.product).filter(Boolean);
  return list.length ? `<section class="band"><h1>Saved products</h1>${grid(list)}</section>` : empty('Nothing saved yet', 'Tap the heart on a product to keep it here.');
}
function sums(t) {
  return `<dl class="sums"><dt>Products</dt><dd>${rs(t.subtotal)}</dd>${t.discount ? `<dt>Code ${esc(coupon)}</dt><dd>−${rs(t.discount)}</dd>` : ''}<dt>Delivery</dt><dd>${t.delivery ? rs(t.delivery) : 'Free'}</dd><dt class="total">Total</dt><dd class="total">${rs(t.total)}</dd></dl>`;
}
function checkout() {
  const lines = Store.cart(), s = Store.data.settings;
  if (!lines.length) return empty('Your cart is empty', 'Add a product or a combo first.');
  const t = Store.totals(lines, coupon);
  return `<section class="band check"><h1>Checkout</h1><form id="order"><h2 class="small">Delivery details</h2>
    <label>Full name <input name="name" id="cName" autocomplete="name" required maxlength="80"></label>
    <label>Phone <input name="phone" id="cPhone" type="tel" autocomplete="tel" required pattern="[0-9+ \\-]{7,16}" title="7 to 16 digits"></label>
    <label>City or district <input name="city" id="cCity" autocomplete="address-level2" required maxlength="60"></label>
    <label>Street, tole or landmark <input name="address" id="cAddress" autocomplete="street-address" required maxlength="140"></label>
    <label>Note for the shop, if any <textarea name="note" id="cNote" rows="2" maxlength="300"></textarea></label>
    <fieldset class="pay"><legend>Payment</legend><label><input type="radio" name="pay" value="Cash on delivery" checked> Cash on delivery</label>${s.payQr ? `<label><input type="radio" name="pay" value="QR payment"> Pay by QR</label><img src="${esc(s.payQr)}" alt="Payment QR code">` : ''}</fieldset>
    <button class="btn wide" type="submit">Place order, ${rs(t.total)}</button></form>
    <aside><h2 class="small">Your order</h2><ul class="recap">${lines.map(l => `<li><span>${l.qty} × ${esc(Store.lineName(l))}<small>${esc(Store.lineDetail(l))}</small></span><b>${rs(Store.linePrice(l).now * l.qty)}</b></li>`).join('')}</ul>${sums(t)}</aside></section>`;
}
function donePage() {
  const o = lastOrder;
  if (!o) return empty('No recent order', 'Orders you place show here.');
  const wa = Store.waNumber(Store.data.settings.whatsapp);
  const msg = [`New order ${o.id}`, ...o.lines.map(l => `${l.qty} x ${l.name}${l.detail ? ` [${l.detail}]` : ''} = ${rs(l.price * l.qty)}`), o.discount ? `Discount (${o.code}): -${rs(o.discount)}` : '', `Delivery: ${o.delivery ? rs(o.delivery) : 'Free'}`, `Total: ${rs(o.total)}`, `Payment: ${o.pay}`, '', o.name, o.phone, `${o.address}, ${o.city}`, o.note ? `Note: ${o.note}` : ''].filter((x, i, a) => x || a[i + 1]).join('\n');
  return `<section class="band done"><h1>${wa ? 'One step left' : 'Order saved'}</h1><p class="lead">${wa ? `Send order ${esc(o.id)} to the shop on WhatsApp. The shop gets it only after you send that message.` : `Order ${esc(o.id)} is saved in this browser only. The shop has not added a WhatsApp number yet, so nobody has received it.`}</p>
    ${wa ? `<p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}">Send order on WhatsApp</a></p>` : ''}<pre>${esc(msg)}</pre><a href="#/shop">Keep shopping</a></section>`;
}

/* ---------- Cart ---------- */
function drawCart() {
  const lines = Store.cart(), t = Store.totals(lines, coupon), s = Store.data.settings, missing = Store.short(lines);
  $('#cart').innerHTML = `<div class="row"><h2>Your cart</h2><button class="tool" type="button" data-act="close">Close</button></div>
    ${lines.length ? `${s.freeOver > 0 ? `<div class="free"><p>${t.toFree ? `Add ${rs(t.toFree)} more for free delivery` : 'You have free delivery'}</p><i style="width:${Math.min(100, 100 - t.toFree / s.freeOver * 100)}%"></i></div>` : ''}
    <ul class="lines">${lines.map((l, i) => { const ids = Store.lineItems(l), p = Store.product(ids[0]); return `<li><span class="thumb" style="${tint(p.color)}">${l.type === 'product' ? Store.pic(p, l.shades?.[p.id]) : `<span class="group">${ids.slice(0, 3).map(id => `<span>${Store.pic(Store.product(id), l.shades?.[id])}</span>`).join('')}</span>`}</span><div><b>${esc(Store.lineName(l))}</b><small>${esc(Store.lineDetail(l))}</small><div class="qty"><button type="button" data-act="line" data-i="${i}" data-by="-1" aria-label="One less">−</button><output>${l.qty}</output><button type="button" data-act="line" data-i="${i}" data-by="1" aria-label="One more">+</button><button type="button" class="link" data-act="drop" data-i="${i}">Remove</button></div></div><b>${rs(Store.linePrice(l).now * l.qty)}</b></li>`; }).join('')}</ul>
    <form id="codeForm"><input id="code" value="${esc(coupon)}" placeholder="Offer code" aria-label="Offer code" autocomplete="off"><button class="btn line" type="submit">Apply</button></form>${t.note ? `<p class="low">${esc(t.note)}</p>` : t.discount ? `<p class="good">Code applied. <button type="button" class="link" data-act="noCode">Remove code</button></p>` : ''}
    ${sums(t)}${missing.length ? `<p class="low">Not enough stock: ${missing.map(p => `${esc(p.name)} (${p.stock} left)`).join(', ')}</p>` : ''}<button class="btn wide" type="button" data-act="checkout" ${missing.length ? 'disabled' : ''}>Go to checkout</button>` : '<p class="none">Your cart is empty.</p><button class="btn" type="button" data-act="toShop">See all products</button>'}`;
  counts();
}
function counts() {
  $('#cartCount').textContent = Store.cart().reduce((n, l) => n + l.qty, 0);
  $('#savedCount').textContent = saved.filter(Store.product).length;
}
function putCart(lines) { Store.write('shop.cart', lines); drawCart(); }
function addLine(line) {
  const lines = Store.cart(), same = lines.find(l => Store.lineKey(l) === Store.lineKey(line));
  if (same) same.qty += line.qty; else lines.push(line);
  const missing = Store.short(lines);
  if (missing.length) return toast(`Only ${missing[0].stock} of ${missing[0].name} in stock`), false;
  putCart(lines); if (!$('#cart').open) $('#cart').showModal(); return true;
}
function toast(t) { const e = $('#toast'); e.textContent = t; if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); clearTimeout(timer); timer = setTimeout(() => e.hidePopover(), 2600); }

const acts = {
  add(d) { const p = Store.product(d.id), here = page === 'product/' + d.id, sh = shadesFor([d.id], here ? shades : {}); addLine({ type: 'product', items: [p.id], shades: sh, qty: here ? qty : 1 }); },
  addCombo(d) { const c = Store.combo(d.id); addLine({ type: 'combo', id: c.id, shades: shadesFor(c.items, shades), qty: 1 }); },
  addPack() { if (addLine({ type: 'custom', items: [...pack], shades: shadesFor(pack, packShades), qty: 1 })) { pack = []; render(); } },
  pick(d) { pack = pack.includes(d.id) ? pack.filter(x => x !== d.id) : [...pack, d.id]; render(); },
  shade(d) { shades[d.id] = d.shade; render(); },
  packShade(d) { packShades[d.id] = d.shade; render(); },
  qty(d) { qty = Math.max(1, Math.min(Store.product(page.split('/')[1]).stock, qty + +d.by)); render(); },
  save(d) { saved = saved.includes(d.id) ? saved.filter(x => x !== d.id) : [...saved, d.id]; Store.write('shop.saved', saved); counts(); render(); },
  line(d) { const l = Store.cart(); l[d.i].qty += +d.by; if (+d.by > 0 && Store.short(l).length) return toast('No more in stock'); putCart(l.filter(x => x.qty > 0)); },
  drop(d) { const l = Store.cart(); l.splice(d.i, 1); putCart(l); },
  useCode(d) { setCode(d.code); const t = Store.totals(Store.cart(), coupon); toast(!Store.cart().length ? 'Code saved for your cart' : t.note || 'Code applied to your cart'); },
  noCode() { setCode(''); },
  close() { $('#cart').close(); },
  toShop() { $('#cart').close(); go('#/shop'); },
  checkout() { $('#cart').close(); go('#/checkout'); },
  clear() { filter = { sort: 'best', offer: false }; $('#search').value = ''; location.hash === '#/shop' ? render() : go('#/shop'); }
};
function setCode(c) { coupon = c.trim().toUpperCase(); Store.write('shop.coupon', coupon); drawCart(); if (page === 'checkout') render(); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) {
    const key = ['act', 'id', 'shade', 'i', 'by'].map(k => b.dataset[k] === undefined ? '' : `[data-${k}="${CSS.escape(b.dataset[k])}"]`).join(''), box = b.closest('main') ? main : $('#cart');
    acts[b.dataset.act](b.dataset);
    if (!b.isConnected && (box === main ? !$('#cart').open : $('#cart').open)) box.querySelector(key)?.focus({ preventScroll: true }); // keep keyboard place after a redraw
  }
  if (e.target === $('#cart')) $('#cart').close();
});
document.addEventListener('change', e => { if (e.target.id === 'sort') filter.sort = e.target.value; else if (e.target.id === 'onlyOffer') filter.offer = e.target.checked; else return; const id = e.target.id; render(); $('#' + id).focus(); });
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'codeForm') setCode($('#code').value);
  if (e.target.id === 'searchForm') location.hash === '#/shop' ? render() : go('#/shop');
  if (e.target.id === 'order') {
    const lines = Store.cart(), t = Store.totals(lines, coupon), missing = Store.short(lines);
    if (!lines.length || missing.length) { toast('Please check your cart first'); $('#cart').showModal(); return; }
    const f = Object.fromEntries(new FormData(e.target));
    lastOrder = { id: 'ORD-' + Date.now().toString(36).toUpperCase(), at: Date.now(), ...f, code: t.discount ? coupon : '', discount: t.discount, delivery: t.delivery, total: t.total, status: 'New',
      lines: lines.map(l => ({ name: Store.lineName(l), detail: Store.lineDetail(l), qty: l.qty, price: Store.linePrice(l).now, items: Store.lineItems(l) })) };
    if (!Store.write('shop.orders', [lastOrder, ...Store.read('shop.orders', [])])) toast('This browser could not save the order');
    coupon = ''; Store.write('shop.coupon', ''); putCart([]); go('#/done');
  }
});
$('#search').addEventListener('input', () => { if (/^#\/shop(\/all)?$/.test(location.hash)) render(); else go('#/shop'); });
$('#cartBtn').addEventListener('click', () => { drawCart(); $('#cart').showModal(); });
function menu(open) { $('#nav').classList.toggle('open', open); $('#menuBtn').setAttribute('aria-expanded', open); $('#menuBtn').textContent = open ? 'Close' : 'Menu'; }
$('#menuBtn').addEventListener('click', () => menu(!$('#nav').classList.contains('open')));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#nav').classList.contains('open')) { menu(false); $('#menuBtn').focus(); } });
document.addEventListener('click', e => { if (!e.target.closest('.top') || e.target.closest('#nav a')) menu(false); });
$('#skip').addEventListener('click', e => { e.preventDefault(); main.focus(); });

/* ---------- Frame ---------- */
function tick() {
  document.querySelectorAll('[data-end]').forEach(e => {
    const m = Math.max(0, Math.floor((new Date(e.dataset.end + 'T23:59:59') - Date.now()) / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
    e.textContent = d ? `Ends in ${d} ${d === 1 ? 'day' : 'days'} ${h} h` : `Ends in ${h} h ${m % 60} min`;
  });
}
function frame() {
  const s = Store.data.settings;
  Store.brand(); $('#notice').textContent = s.announcement; $('#notice').hidden = !s.announcement;
  const [kind, id] = page.split('/'), at = kind === 'product' ? Store.product(id)?.cat : kind === 'shop' ? id : '', here = at ? '#/section/' + Store.sectionOf({ cat: at }) : '';
  $('#nav').innerHTML = [...Store.data.sections.map(s => ['#/section/' + s.id, s.name]), ['#/shop', 'All products'], ['#/combos', 'Combo packs'], ['#/offers', 'Offers'], ...(s.builderOn ? [['#/build', 'Make a combo']] : [])].map(([h, t]) => `<a href="${h}" ${location.hash === h || h === here ? 'aria-current="page"' : ''}>${t}</a>`).join('');
  const web = u => /^https?:\/\//i.test(u) ? u : 'https://' + u, links = [['Facebook', s.facebook], ['Instagram', s.instagram], ['TikTok', s.tiktok]].filter(x => x[1]);
  $('#foot').innerHTML = `<div><p class="logo" data-logo></p><p>${esc(s.tagline)}</p></div>${Store.data.sections.map(s => `<div><h2><a href="#/section/${esc(s.id)}">${esc(s.name)}</a></h2>${Store.data.categories.filter(c => c.section === s.id).map(c => `<a href="#/shop/${esc(c.id)}">${esc(c.name)}</a>`).join('')}</div>`).join('')}
    <div><h2>Contact</h2>${[s.address && esc(s.address), s.phone && `<a href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">${esc(s.phone)}</a>`, s.email && `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>`, s.whatsapp && `<a href="https://wa.me/${Store.waNumber(s.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>`, ...links.map(([n, u]) => `<a href="${esc(web(u))}" target="_blank" rel="noopener">${n}</a>`)].filter(Boolean).join('') || '<p>Phone, address and social links are added in the admin panel.</p>'}</div>
    ${s.footerNote ? `<p class="note">${esc(s.footerNote)}</p>` : ''}`;
  Store.brand();
}
function render() {
  const [name = '', arg = ''] = location.hash.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  const pages = { '': home, shop, section: sectionPage, product: productPage, combo: comboPage, combos: combosPage, offers: offersPage, build, saved: savedPage, checkout, done: donePage };
  const next = name + (arg ? '/' + arg : ''), moved = next !== page;
  if (moved) { qty = 1; page = next; if (name !== 'shop') $('#search').value = ''; }
  main.innerHTML = (pages[name] || (() => empty('Page not found', 'Try the product list instead.')))(arg);
  frame(); tick(); counts();
  document.title = [name && main.querySelector('h1')?.textContent, Store.data.settings.name].filter(Boolean).join(' | ');
  return moved;
}
addEventListener('hashchange', () => { $('#cart').close(); if (render()) { scrollTo(0, 0); if (document.activeElement !== $('#search')) main.focus({ preventScroll: true }); } });
addEventListener('storage', e => { if (e.key === 'shop.data' || e.key === null) { Store.reload(); if (page !== 'checkout') render(); else frame(); drawCart(); } else if (e.key === 'shop.cart') drawCart(); });
setInterval(tick, 30000);
render(); drawCart();
