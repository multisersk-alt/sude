/* Shared by the shop and the admin panel: data, prices, drawings. */
const Store = (() => {
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const copy = o => JSON.parse(JSON.stringify(o));

  // The admin's saved copy wins in this browser until a newer store-data.js is published.
  function load() {
    const file = window.STORE_DATA, draft = read('shop.data', null);
    return upgrade(copy(draft && draft.savedAt >= (file.savedAt || 0) ? draft : file));
  }
  // Data saved before the shop had sections: keep every edit, add what is missing.
  function upgrade(d) {
    if (!d.sections?.length) {
      const f = copy(window.STORE_DATA), main = 'beauty', cats = f.categories.filter(c => c.section !== main), ids = f.products.filter(p => cats.some(c => c.id === p.cat)).map(p => p.id);
      const add = (list, items) => d[list].push(...items.filter(x => !d[list].some(y => y.id === x.id)));
      d.sections = f.sections;
      d.categories.forEach(c => { c.section = c.section || main; });
      add('categories', cats); add('products', f.products.filter(p => ids.includes(p.id))); add('combos', f.combos.filter(c => c.items.every(i => ids.includes(i))));
      if (d.settings.name === 'Your Brand') d.settings.name = f.settings.name;
      if (d.settings.tagline === 'Makeup, skin and hair care') d.settings.tagline = f.settings.tagline;
    }
    d.categories.forEach(c => { if (!d.sections.some(s => s.id === c.section)) c.section = d.sections[0].id; });
    return d;
  }
  let data = load();
  const api = {
    get data() { return data; },
    reload() { data = load(); },
    save(next) {
      const d = upgrade(copy(next)); d.savedAt = Date.now();
      if (!write('shop.data', d)) return false;
      data = d; return true;
    },
    reset() { localStorage.removeItem('shop.data'); data = load(); },
    read, write, copy
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hex = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#d9778c';
  const rs = n => 'Rs. ' + Math.round(n).toLocaleString('en-IN');
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };

  const product = id => data.products.find(p => p.id === id && p.active);
  const products = () => data.products.filter(p => p.active);
  const section = id => data.sections.find(s => s.id === id);
  const sectionOf = p => data.categories.find(c => c.id === p.cat)?.section;
  const offerLive = o => o.active && (!o.start || o.start <= today()) && (!o.end || o.end >= today());
  const liveOffers = () => data.offers.filter(offerLive);

  function price(p) {
    const pct = Math.max(0, ...liveOffers().filter(o => o.kind === 'sale' && (o.scope === 'all' || o.scope === p.cat || o.scope === 'sec:' + sectionOf(p))).map(o => +o.value || 0));
    const now = Math.round(p.price * (1 - Math.min(pct, 100) / 100));
    const was = Math.max(p.mrp || 0, p.price);
    return { now, was: was > now ? was : 0, off: was > now ? Math.round((1 - now / was) * 100) : 0 };
  }
  // A combo is on sale only while every product in it is available.
  const comboItems = c => c.items.map(product);
  const combos = () => data.combos.filter(c => c.active && c.items.length && comboItems(c).every(Boolean));
  const combo = id => combos().find(c => c.id === id);
  function comboPrice(c) {
    const pct = Math.max(0, ...liveOffers().filter(o => o.kind === 'sale' && o.scope === 'combos').map(o => +o.value || 0));
    const now = Math.round(c.price * (1 - Math.min(pct, 100) / 100));
    const worth = comboItems(c).reduce((s, p) => s + price(p).now, 0);
    return { now, was: worth > now ? worth : 0, save: Math.max(0, worth - now) };
  }
  function tier(n) {
    const s = data.settings;
    return [[s.tier1n, s.tier1p], [s.tier2n, s.tier2p]].reduce((best, [k, p]) => k > 0 && n >= k ? Math.max(best, +p || 0) : best, 0);
  }
  function customPrice(ids) {
    const was = ids.reduce((s, id) => s + price(product(id)).now, 0);
    const pct = tier(ids.length), now = Math.round(was * (1 - pct / 100));
    return { now, was: was > now ? was : 0, save: was - now, pct };
  }

  /* ---------- Cart ---------- */
  // line: { type: 'product' | 'combo' | 'custom', id, items: [ids], shades: { id: name }, qty }
  const lineItems = l => l.type === 'combo' ? (combo(l.id)?.items || []) : l.items;
  const lineOk = l => l.qty > 0 && (l.type === 'combo' ? !!combo(l.id) : l.items.length > 0 && l.items.every(product) && (l.type !== 'custom' || (data.settings.builderOn && tier(l.items.length) >= 0)));
  const linePrice = l => l.type === 'combo' ? comboPrice(combo(l.id)) : l.type === 'custom' ? customPrice(l.items) : price(product(l.items[0]));
  const lineName = l => l.type === 'combo' ? combo(l.id).name : l.type === 'custom' ? 'Your own combo' : product(l.items[0]).name;
  const lineDetail = l => l.items && l.type === 'product'
    ? [product(l.items[0]).size, l.shades?.[l.items[0]]].filter(Boolean).join(', ')
    : lineItems(l).map(id => product(id).name + (l.shades?.[id] ? ` (${l.shades[id]})` : '')).join(', ');
  const lineKey = l => JSON.stringify([l.type, l.id || '', [...(l.items || [])].sort(), Object.entries(l.shades || {}).sort()]);
  const cart = () => read('shop.cart', []).filter(lineOk);
  function demand(lines) {
    const d = {};
    for (const l of lines) for (const id of lineItems(l)) d[id] = (d[id] || 0) + l.qty;
    return d;
  }
  const short = lines => { const d = demand(lines); return Object.keys(d).filter(id => d[id] > product(id).stock).map(product); };
  function findCoupon(code) {
    return liveOffers().find(o => o.kind === 'coupon' && o.code && o.code.toUpperCase() === String(code).trim().toUpperCase());
  }
  function totals(lines, code) {
    const s = data.settings, subtotal = lines.reduce((t, l) => t + linePrice(l).now * l.qty, 0);
    const c = code ? findCoupon(code) : null;
    let discount = 0, note = '';
    if (code && !c) note = 'This code is not valid now.';
    else if (c && subtotal < c.min) note = `This code needs an order of ${rs(c.min)} or more.`;
    else if (c) discount = Math.min(subtotal, Math.round(c.type === 'flat' ? +c.value : subtotal * c.value / 100));
    const after = subtotal - discount;
    const delivery = !lines.length || (s.freeOver > 0 && after >= s.freeOver) ? 0 : +s.deliveryFee || 0;
    return { subtotal, discount, note, delivery, total: after + delivery, toFree: s.freeOver > 0 ? Math.max(0, s.freeOver - after) : 0 };
  }

  /* ---------- Drawings, used until a product has a photo ---------- */
  let uid = 0;
  const KINDS = { lipstick: 'Lipstick', compact: 'Compact powder', mascara: 'Mascara', palette: 'Eye palette', serum: 'Dropper bottle', tube: 'Tube', jar: 'Jar', pump: 'Pump bottle', polish: 'Nail polish', perfume: 'Perfume', tee: 'T-shirt', teddy: 'Teddy', blocks: 'Toy blocks', sipper: 'Sipper bottle', tote: 'Tote bag', candle: 'Candle', mug: 'Mug', glasses: 'Sunglasses' };
  function art(kind, color) {
    const c = hex(color), ink = '#2b1220', gold = '#e9b44c', mix = (a, n, b) => `color-mix(in srgb, ${a} ${n}%, ${b})`;
    const shape = (tag, x, y, w, h, fill) => {
      const id = 'k' + (++uid);
      return `<clipPath id="${id}">${tag}</clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" style="fill:${fill}"/><rect x="${x + w * .66}" y="${y}" width="${w * .34}" height="${h}" fill="#2b0014" opacity=".17"/><rect x="${x + w * .13}" y="${y}" width="${w * .1}" height="${h}" fill="#fff" opacity=".45"/></g>`;
    };
    const box = (x, y, w, h, r, fill) => shape(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`, x, y, w, h, fill);
    const path = (d, x, y, w, h, fill) => shape(`<path d="${d}"/>`, x, y, w, h, fill);
    const label = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="34" rx="2" fill="#fff" opacity=".92"/><rect x="${x + 7}" y="${y + 9}" width="${w - 14}" height="4" fill="${ink}"/><rect x="${x + 7}" y="${y + 19}" width="${(w - 14) * .6}" height="3" fill="${ink}" opacity=".5"/>`;
    const draw = {
      lipstick: () => box(126, 122, 48, 98, 5, ink) + box(126, 122, 48, 9, 2, gold) + path('M58 118V56Q60 36 96 24V118Z', 58, 24, 38, 94, c) + box(52, 104, 50, 40, 3, gold) + box(46, 142, 62, 78, 5, ink),
      compact: () => box(60, 206, 80, 14, 6, ink) + `<circle cx="100" cy="92" r="66" fill="${ink}"/><circle cx="100" cy="92" r="55" fill="#cfe6ee"/><path d="M62 118 118 40 136 50 78 134Z" fill="#fff" opacity=".6"/><ellipse cx="100" cy="188" rx="76" ry="29" fill="${ink}"/><ellipse cx="100" cy="184" rx="76" ry="27" fill="${gold}"/><ellipse cx="100" cy="184" rx="62" ry="20" style="fill:${mix(c, 80, ink)}"/><ellipse cx="100" cy="187" rx="60" ry="17" fill="${c}"/><path d="M62 184q18-10 40-10" stroke="#fff" stroke-width="4" opacity=".5" fill="none" stroke-linecap="round"/>`,
      mascara: () => box(48, 78, 38, 142, 8, c) + box(52, 62, 30, 18, 3, gold) + box(116, 118, 38, 102, 8, c) + box(118, 110, 34, 10, 2, gold) + `<rect x="132" y="82" width="6" height="30" fill="${ink}"/>` + Array.from({ length: 11 }, (_, i) => `<rect x="${123 - Math.sin(i / 10 * 3.1) * 4}" y="${22 + i * 6}" width="${24 + Math.sin(i / 10 * 3.1) * 8}" height="3.4" rx="1.7" fill="${ink}"/>`).join(''),
      palette: () => box(18, 52, 164, 86, 8, ink) + `<rect x="28" y="62" width="144" height="68" rx="3" fill="#cfe6ee"/><path d="M58 130 108 62h26l-50 68Z" fill="#fff" opacity=".6"/>` + box(18, 136, 164, 84, 8, ink) + [mix(c, 35, '#fff'), mix(c, 70, '#ffcf70'), c, mix(c, 60, '#fff'), mix(c, 75, ink), mix(c, 45, ink)].map((f, i) => `<rect x="${29 + i % 3 * 49}" y="${146 + (i / 3 | 0) * 34}" width="44" height="29" rx="4" style="fill:${f}"/><path d="M${34 + i % 3 * 49} ${152 + (i / 3 | 0) * 34}h16" stroke="#fff" stroke-width="3" opacity=".45" stroke-linecap="round"/>`).join(''),
      serum: () => path('M84 72V40Q84 22 100 22T116 40V72Z', 84, 22, 32, 50, ink) + box(78, 66, 44, 26, 3, gold) + path('M82 90H118V100Q142 106 142 126V208Q142 220 130 220H70Q58 220 58 208V126Q58 106 82 100Z', 58, 90, 84, 130, c) + label(68, 146, 64),
      tube: () => path('M58 30H142L132 192H68Z', 58, 30, 84, 162, c) + `<path d="M56 24H144V42H56Z" style="fill:${mix(c, 78, ink)}"/>` + label(74, 86, 52) + box(66, 188, 68, 32, 5, '#fff'),
      jar: () => box(30, 128, 140, 92, 18, c) + label(62, 162, 76) + box(24, 90, 152, 44, 7, gold),
      pump: () => box(94, 46, 12, 34, 1, gold) + path('M52 34Q54 24 68 24H122Q130 24 130 32V48H78V42H52Z', 52, 24, 78, 24, ink) + box(80, 72, 40, 20, 3, ink) + box(52, 88, 96, 132, 20, c) + label(66, 136, 68),
      polish: () => path('M80 30Q80 22 88 22H112Q120 22 120 30L124 132H76Z', 76, 22, 48, 110, ink) + box(80, 126, 40, 12, 2, gold) + box(54, 136, 92, 84, 22, c) + `<path d="M70 200q8 8 20 8" stroke="#fff" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>`,
      perfume: () => box(74, 34, 52, 48, 6, ink) + box(84, 80, 32, 16, 2, gold) + box(36, 94, 128, 126, 12, mix(c, 45, '#fff')) + `<path d="M46 134H154V204Q154 210 148 210H52Q46 210 46 204Z" fill="${c}"/>` + label(66, 146, 68),
      tee: () => path('M66 62Q100 88 134 62L184 92 166 132 146 122V220H54V122L34 132 16 92Z', 16, 62, 168, 158, c) + `<path d="M66 62Q100 88 134 62L126 58Q100 76 74 58Z" style="fill:${mix(c, 70, ink)}"/><circle cx="96" cy="142" r="20" fill="#fff" opacity=".9"/><path d="M88 142q8 10 16 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="90" cy="136" r="2.500" fill="${ink}"/><circle cx="102" cy="136" r="2.500" fill="${ink}"/>`,
      teddy: () => { const dk = mix(c, 72, ink), lt = mix(c, 45, '#fff'); return `<g style="fill:${dk}"><circle cx="58" cy="48" r="20"/><circle cx="142" cy="48" r="20"/><ellipse cx="42" cy="158" rx="17" ry="32" transform="rotate(24 42 158)"/><ellipse cx="158" cy="158" rx="17" ry="32" transform="rotate(-24 158 158)"/></g><g style="fill:${lt}"><circle cx="58" cy="48" r="10"/><circle cx="142" cy="48" r="10"/></g>` + shape('<ellipse cx="100" cy="168" rx="54" ry="52"/>', 46, 116, 108, 104, c) + `<ellipse cx="96" cy="172" rx="29" ry="31" style="fill:${lt}"/>` + shape('<ellipse cx="100" cy="82" rx="58" ry="50"/>', 42, 32, 116, 100, c) + `<g style="fill:${dk}"><ellipse cx="60" cy="208" rx="26" ry="16"/><ellipse cx="140" cy="208" rx="26" ry="16"/></g><g style="fill:${lt}"><ellipse cx="60" cy="208" rx="13" ry="8"/><ellipse cx="140" cy="208" rx="13" ry="8"/><ellipse cx="100" cy="98" rx="24" ry="18"/></g><g fill="${ink}"><circle cx="78" cy="76" r="5"/><circle cx="122" cy="76" r="5"/><ellipse cx="100" cy="90" rx="8" ry="5.500"/></g><path d="M92 102q8 7 16 0" stroke="${ink}" stroke-width="3" fill="none" stroke-linecap="round"/>`; },
      blocks: () => { const f = (x, y, col, mark) => box(x, y, 66, 66, 8, col) + `<g fill="#fff" opacity=".92" transform="translate(${x + 33} ${y + 33})">${mark}</g>`; return f(32, 154, '#5cc1ea', '<circle r="15"/>') + f(102, 154, '#ffb526', '<path d="M0-17 17 13H-17Z"/>') + f(67, 86, c, '<rect x="-13" y="-13" width="26" height="26" rx="3"/>') + f(76, 18, '#46b6a4', '<path d="M0-18 5-6 18-5 8 4 11 17 0 10-11 17-8 4-18-5-5-6Z"/>'); },
      sipper: () => `<g fill="none" stroke-width="13" style="stroke:${mix(c, 70, ink)}"><path d="M60 118Q22 118 24 152T60 186"/><path d="M140 118Q178 118 176 152T140 186"/></g>` + path('M86 58V36Q86 26 96 26H106Q114 26 114 36V58Z', 86, 26, 28, 32, '#fff') + box(52, 54, 96, 34, 10, mix(c, 70, ink)) + path('M56 86H144L136 208Q135 220 124 220H76Q65 220 64 208Z', 56, 86, 88, 134, c) + `<g fill="#fff"><circle cx="86" cy="132" r="9"/><circle cx="114" cy="156" r="9"/><circle cx="86" cy="182" r="9"/></g>`,
      tote: () => `<path d="M68 104V62Q68 28 100 28T132 62V104" fill="none" stroke-width="10" style="stroke:${mix(c, 65, ink)}"/>` + path('M36 86H164L172 220H28Z', 28, 86, 144, 134, c) + `<path d="M36 86H164L165 98H35Z" style="fill:${mix(c, 75, ink)}"/>` + label(62, 140, 72),
      candle: () => `<path d="M100 28Q120 56 100 72 80 56 100 28Z" fill="${gold}"/><path d="M100 46Q109 60 100 70 91 60 100 46Z" fill="#fff"/><rect x="98" y="68" width="4" height="26" fill="${ink}"/>` + box(44, 90, 112, 130, 12, mix(c, 30, '#fff')) + box(52, 112, 96, 100, 6, c) + label(64, 142, 72),
      mug: () => `<path d="M140 122Q184 116 180 156T136 190" fill="none" stroke-width="14" style="stroke:${mix(c, 72, ink)}"/>` + path('M38 96H146V198Q146 220 124 220H60Q38 220 38 198Z', 38, 96, 108, 124, c) + `<ellipse cx="92" cy="96" rx="54" ry="13" style="fill:${mix(c, 60, '#fff')}"/><ellipse cx="92" cy="98" rx="45" ry="9" fill="#5a2f1c"/><path d="M76 74q-9-13 0-24t0-22M106 74q-9-13 0-24t0-22" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>`,
      glasses: () => `<path d="M26 168 58 100M174 168 142 100" stroke-width="8" stroke-linecap="round" style="stroke:${mix(c, 70, ink)}"/><path d="M86 172q14-13 28 0" fill="none" stroke="${c}" stroke-width="8"/>` + [54, 146].map(x => `<circle cx="${x}" cy="178" r="38" fill="#3a3142"/><path d="M${x - 24} 188 ${x + 4} 152h14L${x - 14} 202Z" fill="#fff" opacity=".3"/><circle cx="${x}" cy="178" r="36" fill="none" stroke="${c}" stroke-width="9"/>`).join('')
    };
    return `<svg class="art" viewBox="0 0 200 240" aria-hidden="true"><path d="M44 214H176L198 228H60Z" fill="#2b0014" opacity=".16"/>${(draw[kind] || draw.jar)()}</svg>`;
  }
  const shadeHex = (p, name) => p.shades?.find(s => s.name === name)?.hex || p.color;
  const pic = (p, shade) => p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : art(p.kind, shadeHex(p, shade));
  const comboPic = (c, shades = {}) => c.img ? `<img src="${esc(c.img)}" alt="" loading="lazy">` : `<div class="group">${comboItems(c).filter(Boolean).map(p => `<span>${pic(p, shades[p.id])}</span>`).join('')}</div>`;

  function lumOf(color) {
    const v = [1, 3, 5].map(i => parseInt(hex(color).substr(i, 2), 16) / 255).map(x => x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4);
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2];
  }
  const inkOn = color => lumOf(color) > .2 ? '#240a17' : '#ffffff';
  function brand(root = document) {
    const s = data.settings, c = hex(s.color), lum = lumOf(c);
    document.documentElement.style.setProperty('--brand', c);
    document.documentElement.style.setProperty('--on-brand', inkOn(c));
    // Brand colour used as text on white: darkened when the chosen colour is light.
    document.documentElement.style.setProperty('--brand-text', lum > .18 ? `color-mix(in srgb, ${c} 45%, #240a17)` : c);
    root.querySelectorAll('[data-logo]').forEach(e => {
      e.innerHTML = (s.logo ? `<img src="${esc(s.logo)}" alt="${esc(s.name)}">` : `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="var(--brand)"/><text x="20" y="28.500" text-anchor="middle" font-size="24" style="font-family:var(--head)" fill="var(--on-brand)">${esc([...s.name][0] || '')}</text></svg>`) + `<b>${esc(s.name)}</b>`;
    });
  }
  const waNumber = n => { const d = String(n || '').replace(/\D/g, '').replace(/^00/, ''); return /^9\d{9}$/.test(d) ? '977' + d : d; };

  return Object.assign(api, { section, sectionOf, inkOn, esc, hex, rs, today, product, products, liveOffers, offerLive, price, combos, combo, comboItems, comboPrice, customPrice, tier, cart, lineItems, linePrice, lineName, lineDetail, lineKey, short, findCoupon, totals, art, pic, comboPic, KINDS, brand, waNumber });
})();
