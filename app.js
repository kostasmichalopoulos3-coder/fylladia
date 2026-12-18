// ===== Κατάσταση εφαρμογής (αποθηκεύεται στη συσκευή) =====
const FUEL_DEFAULTS = { petrol: 1.85, diesel: 1.60, lpg: 0.95 };
const ROAD_FACTOR = 1.3; // η διαδρομή στον δρόμο είναι ~30% μεγαλύτερη από την ευθεία

const defaultState = {
  list: [],            // [{ id, qty }]
  favs: {},            // { productId: { threshold: number|null, alerted: bool } }
  alerts: [],          // [{ text, day }]
  loc: null,           // { lat, lng, label }
  includeTravel: true,
  day: 0,
  settings: { fuelType: 'petrol', fuelPrice: 1.85, consumption: 7, maxKm: 5, maxStores: 3 },
};

let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem('fylladia'));
    if (s) return { ...defaultState, ...s, settings: { ...defaultState.settings, ...s.settings } };
  } catch (e) { /* αγνόησε χαλασμένα δεδομένα */ }
  return structuredClone(defaultState);
}
function save() { localStorage.setItem('fylladia', JSON.stringify(state)); }

// ===== Βοηθητικά =====
const $ = sel => document.querySelector(sel);
const euro = n => n.toLocaleString('el-GR', { style: 'currency', currency: 'EUR' });
const km = n => n.toLocaleString('el-GR', { maximumFractionDigits: 1 }) + ' χλμ.';
const chainOf = id => {
  const c = CHAINS.find(c => c.id === id);
  return hasRealPrices(id) ? c : { ...c, name: 'Αλυσίδα ' + c.demo, color: '#546e7a' };
};
const addressOf = s => hasRealPrices(s.chain) ? (s.address || 'Χωρίς καταχωρημένη διεύθυνση') : 'Παράδειγμα καταστήματος';
const productOf = id => id.startsWith('c:')
  ? (CAT_INDEX.get(id) || { id, name: 'Προϊόν που δεν βρέθηκε στον κατάλογο', cat: '' })
  : PRODUCTS.find(p => p.id === id);
const unitPrice = it => it.up ? `${euro(it.up)}/${it.uu}` : '';
const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function distanceKm(a, b) {
  const R = 6371, toRad = d => d * Math.PI / 180;
  const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 3500);
}

// Φθηνότερη τιμή ενός προϊόντος σε όλες τις αλυσίδες, μια συγκεκριμένη μέρα
function cheapest(productId, day = state.day) {
  let best = null;
  for (const c of CHAINS) {
    const p = priceAt(c.id, productId, day);
    if (p && (!best || p.price < best.price)) best = { ...p, chain: c.id };
  }
  return best;
}

// ===== Καρτέλες =====
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => showTab(btn.dataset.tab));
});
function showTab(name) {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
  if (name === 'results') renderResults();
  if (name === 'favs') renderFavs();
  window.scrollTo(0, 0);
}

// ===== Αναζήτηση και λίστα =====
$('#search').addEventListener('input', renderSearch);

function renderSearch() {
  const q = norm($('#search').value.trim());
  const ul = $('#search-results');
  if (!q) { ul.innerHTML = ''; return; }
  const found = PRODUCTS.filter(p => norm(p.name).includes(q) || norm(p.cat).includes(q)).slice(0, CATALOG ? 3 : 8);
  const catFound = searchCatalog(q);
  if (!found.length && !catFound.length) { ul.innerHTML = '<li class="sub">Δεν βρέθηκε προϊόν.</li>'; return; }
  ul.innerHTML = catFound.map(it => `<li>
      <div class="info"><span class="name">${esc(it.n)}</span>
        <span class="sub">${euro(it.p)}${it.off ? ' <span class="offer">προσφορά</span>' : ''} · ${esc(chainOf(it.chain).name)}${it.up ? ' · ' + unitPrice(it) : ''}</span></div>
      <button class="icon star ${state.favs[it.id] ? 'on' : ''}" data-fav="${it.id}" title="Αγαπημένο">${state.favs[it.id] ? '★' : '☆'}</button>
      <button class="icon add" data-add="${it.id}" title="Προσθήκη στη λίστα">＋</button>
    </li>`).join('') + found.map(p => {
    const c = cheapest(p.id);
    return `<li>
      <div class="info"><span class="name">${esc(p.name)}</span>
        <span class="sub">από ${euro(c.price)} · ${esc(chainOf(c.chain).name)}</span></div>
      <button class="icon star ${state.favs[p.id] ? 'on' : ''}" data-fav="${p.id}" title="Αγαπημένο">${state.favs[p.id] ? '★' : '☆'}</button>
      <button class="icon add" data-add="${p.id}" title="Προσθήκη στη λίστα">＋</button>
    </li>`;
  }).join('');
}

// Κάθε λέξη της αναζήτησης πρέπει να είναι αρχή κάποιας λέξης του ονόματος.
// Ταξινόμηση: πρώτα όσα ταιριάζουν στην αρχή του ονόματος, μετά φθηνότερη τιμή ανά κιλό/λίτρο.
function searchCatalog(q) {
  if (!CATALOG || q.length < 2) return [];
  const words = q.split(/\s+/).filter(Boolean);
  const out = [];
  for (const it of CAT_INDEX.values()) {
    const toks = it.key.split(/[^a-z0-9α-ω%]+/);
    if (words.every(w => toks.some(t => t.startsWith(w)))) out.push(it);
  }
  const first = it => it.key.split(/[^a-z0-9α-ω]+/).slice(0, 3).some(t => t.startsWith(words[0])) ? 0 : 1;
  out.sort((a, b) => first(a) - first(b) || (a.up ?? a.p) - (b.up ?? b.p));
  return out.slice(0, 15);
}

$('#search-results').addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  const fav = e.target.closest('[data-fav]');
  if (add) {
    addToList(add.dataset.add);
    $('#search').value = '';
    renderSearch();
    $('#search').focus();
  }
  if (fav) { toggleFav(fav.dataset.fav); renderSearch(); }
});

function addToList(id) {
  const item = state.list.find(i => i.id === id);
  if (item) item.qty++; else state.list.push({ id, qty: 1 });
  save(); renderList();
  toast('Προστέθηκε: ' + productOf(id).name);
}

function renderList() {
  const ul = $('#shopping-list');
  ul.innerHTML = state.list.map(i => {
    const p = productOf(i.id);
    return `<li>
      <div class="info"><span class="name">${esc(p.name)}</span><span class="sub">${p.chain ? `${esc(chainOf(p.chain).name)} · ${euro(p.p)}${p.up ? ' · ' + unitPrice(p) : ''}` : esc(p.cat)}</span></div>
      <div class="qty">
        <button class="icon" data-dec="${i.id}" aria-label="Λιγότερα">−</button>
        <span>${i.qty}</span>
        <button class="icon" data-inc="${i.id}" aria-label="Περισσότερα">＋</button>
      </div>
      <button class="icon star ${state.favs[i.id] ? 'on' : ''}" data-fav="${i.id}" title="Αγαπημένο">${state.favs[i.id] ? '★' : '☆'}</button>
      <button class="icon del" data-del="${i.id}" title="Αφαίρεση">✕</button>
    </li>`;
  }).join('');
  $('#list-empty').style.display = state.list.length ? 'none' : '';
  $('#go-results').disabled = !state.list.length;
}

$('#shopping-list').addEventListener('click', e => {
  const t = e.target.closest('button');
  if (!t) return;
  const { inc, dec, del, fav } = t.dataset;
  if (inc) state.list.find(i => i.id === inc).qty++;
  if (dec) {
    const it = state.list.find(i => i.id === dec);
    if (--it.qty <= 0) state.list = state.list.filter(i => i.id !== dec);
  }
  if (del) state.list = state.list.filter(i => i.id !== del);
  if (fav) toggleFav(fav);
  save(); renderList();
});

$('#clear-list').addEventListener('click', () => {
  if (!state.list.length || !confirm('Να αδειάσει η λίστα;')) return;
  state.list = []; save(); renderList();
});
$('#go-results').addEventListener('click', () => showTab('results'));

// ===== Τοποθεσία =====
function initLocation() {
  const sel = $('#area-select');
  sel.innerHTML = '<option value="">Ή διάλεξε περιοχή…</option>' +
    AREAS.map((a, i) => `<option value="${i}">${esc(a.name)}</option>`).join('');
  sel.addEventListener('change', () => {
    if (sel.value === '') return;
    const a = AREAS[sel.value];
    setLocation({ lat: a.lat, lng: a.lng, label: a.name });
  });
  $('#use-gps').addEventListener('click', () => {
    if (!navigator.geolocation) return toast('Η συσκευή δεν υποστηρίζει GPS.');
    toast('Εντοπισμός θέσης…');
    navigator.geolocation.getCurrentPosition(
      pos => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, label: 'Η θέση μου (GPS)' }),
      () => toast('Δεν δόθηκε πρόσβαση στη θέση. Διάλεξε περιοχή από τη λίστα.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });
  $('#addr-form').addEventListener('submit', async e => {
    e.preventDefault();
    const q = $('#addr-input').value.trim();
    if (!q) return;
    toast('Αναζήτηση διεύθυνσης…');
    try {
      const url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=gr&accept-language=el&q=' + encodeURIComponent(q);
      const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
      const [hit] = await res.json();
      if (!hit) return toast('Δεν βρέθηκε η διεύθυνση. Δοκίμασε να γράψεις και την πόλη.');
      setLocation({ lat: +hit.lat, lng: +hit.lon, label: hit.display_name.split(',').slice(0, 3).join(',') });
      $('#area-select').value = '';
    } catch {
      toast('Δεν ήταν δυνατή η αναζήτηση. Έλεγξε τη σύνδεση στο internet.');
    }
  });
  if (!state.loc) state.loc = { lat: AREAS[0].lat, lng: AREAS[0].lng, label: AREAS[0].name };
}

// Φορτώνει τα πραγματικά καταστήματα (OpenStreetMap)
let storesReady = false;
async function loadStores() {
  try {
    const rows = await (await fetch('stores.json')).json();
    STORES = rows.map(([id, chain, lat, lng, address]) => ({ id, chain, lat, lng, address }));
  } catch {
    toast('Δεν φορτώθηκαν τα καταστήματα. Έλεγξε τη σύνδεση στο internet.');
  }
  try {
    const res = await fetch('prices.json', { cache: 'no-cache' });
    if (res.ok) REAL_PRICES = await res.json();
  } catch { /* χωρίς αρχείο τιμών: μένουν οι δοκιμαστικές */ }
  try {
    const res = await fetch('catalog.json', { cache: 'no-cache' });
    if (res.ok) { loadCatalog(await res.json()); renderList(); }
  } catch { /* χωρίς κατάλογο: μόνο τα 30 βασικά προϊόντα */ }
  updateBanner();
  storesReady = true;
  renderFavs();
  if ($('#tab-results').classList.contains('active')) renderResults();
}

function updateBanner() {
  const b = $('.demo-banner');
  if (!b || !REAL_PRICES) return;
  const real = Object.keys(REAL_PRICES.prices).map(id => CHAINS.find(c => c.id === id)?.name).filter(Boolean);
  const when = new Date(REAL_PRICES.updated).toLocaleDateString('el-GR');
  b.textContent = `Δοκιμαστική έκδοση: αληθινές τιμές από τα site των αλυσίδων για ${real.length > 1 ? real.slice(0, -1).join(', ') + ' και ' + real.at(-1) : real[0]} (${when}). ` +
    'Οι άλλες αλυσίδες φαίνονται ως «Αλυσίδα Α, Β, Γ…» και έχουν φτιαχτές τιμές.';
}

function directionsLink(s) {
  if (!hasRealPrices(s.chain)) return '';
  return `<a class="dir" href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" rel="noopener">🧭 Οδηγίες</a>`;
}
function setLocation(loc) {
  state.loc = loc; save(); renderResults();
}

$('#include-travel').addEventListener('change', e => {
  state.includeTravel = e.target.checked; save(); renderResults();
});

// ===== Υπολογισμός: πού συμφέρει =====
function combinations(arr, k, start = 0, cur = [], out = []) {
  if (cur.length === k) { out.push([...cur]); return out; }
  for (let i = start; i < arr.length; i++) { cur.push(arr[i]); combinations(arr, k, i + 1, cur, out); cur.pop(); }
  return out;
}
function permutations(arr) {
  if (arr.length <= 1) return [arr];
  return arr.flatMap((x, i) => permutations([...arr.slice(0, i), ...arr.slice(i + 1)]).map(p => [x, ...p]));
}

// Συντομότερη διαδρομή: σπίτι → καταστήματα → σπίτι
function bestRoute(home, stores) {
  let best = null;
  for (const order of permutations(stores)) {
    let d = 0, prev = home;
    for (const s of order) { d += distanceKm(prev, s); prev = s; }
    d += distanceKm(prev, home);
    if (!best || d < best.km) best = { km: d, order };
  }
  best.km *= ROAD_FACTOR;
  return best;
}

function optimize() {
  const { settings } = state;
  const home = state.loc;
  // Κοντινά καταστήματα, μόνο το πιο κοντινό από κάθε αλυσίδα
  const nearby = STORES
    .map(s => ({ ...s, dist: distanceKm(home, s) }))
    .filter(s => s.dist <= settings.maxKm)
    .sort((a, b) => a.dist - b.dist);
  const candidates = [];
  for (const s of nearby) if (!candidates.some(c => c.chain === s.chain)) candidates.push(s);
  if (!candidates.length) return { candidates };

  const fuelPerKm = settings.consumption / 100 * settings.fuelPrice;
  const evaluate = combo => {
    const assign = combo.map(s => ({ store: s, items: [], subtotal: 0 }));
    const missing = [];
    let goods = 0;
    for (const item of state.list) {
      let best = null;
      combo.forEach((s, idx) => {
        const p = priceAt(s.chain, item.id, state.day);
        if (p && (!best || p.price < best.p.price)) best = { idx, p };
      });
      if (!best) { missing.push(item); continue; }
      const line = best.p.price * item.qty;
      assign[best.idx].items.push({ ...item, price: best.p.price, offer: best.p.offer, real: best.p.real, url: best.p.url, realName: best.p.name, line });
      assign[best.idx].subtotal += line;
      goods += line;
    }
    // Αν ένα κατάστημα του συνδυασμού δεν χρειάζεται, ο συνδυασμός δεν έχει νόημα
    if (combo.length > 1 && assign.some(a => !a.items.length)) return null;
    const route = bestRoute(home, combo);
    const travel = route.km * fuelPerKm;
    const total = goods + (state.includeTravel ? travel : 0);
    return { combo, assign, missing, goods, routeKm: route.km, order: route.order, travel, total };
  };
  const better = (a, b) => !b || a.missing.length < b.missing.length ||
    (a.missing.length === b.missing.length && a.total < b.total);

  const bestByK = {};
  const singles = [];
  for (let k = 1; k <= Math.min(settings.maxStores, candidates.length); k++) {
    for (const combo of combinations(candidates, k)) {
      const r = evaluate(combo);
      if (!r) continue;
      if (k === 1) singles.push(r);
      if (better(r, bestByK[k])) bestByK[k] = r;
    }
  }
  singles.sort((a, b) => a.missing.length - b.missing.length || a.total - b.total);
  let overall = null;
  for (const k in bestByK) if (better(bestByK[k], overall)) overall = bestByK[k];
  return { candidates, bestByK, singles, overall };
}

function renderResults() {
  $('#loc-label').textContent = state.loc ? state.loc.label : '—';
  $('#include-travel').checked = state.includeTravel;
  const box = $('#results');
  if (!state.list.length) {
    box.innerHTML = '<p class="empty">Πρόσθεσε προϊόντα στη λίστα για να δεις πού συμφέρει.</p>';
    return;
  }
  if (!storesReady) {
    box.innerHTML = '<p class="empty">Φόρτωση καταστημάτων…</p>';
    return;
  }
  const r = optimize();
  if (!r.candidates.length) {
    box.innerHTML = `<p class="empty">Δεν βρέθηκαν καταστήματα σε απόσταση ${km(state.settings.maxKm)}. Μεγάλωσε την απόσταση στις Ρυθμίσεις ή διάλεξε άλλη περιοχή.</p>`;
    return;
  }
  const single = r.bestByK[1];
  const worst = r.singles.filter(s => !s.missing.length).at(-1);
  const o = r.overall;
  const savedVsSingle = single.total - o.total;
  const savedVsWorst = worst ? worst.total - o.total : 0;

  let html = `<div class="card highlight">
    <div class="label">Καλύτερη επιλογή</div>
    <div class="big">${o.combo.length === 1 ? '1 κατάστημα' : o.combo.length + ' καταστήματα'} · ${euro(o.total)}</div>
    <div class="stores-inline">${o.order.map(storeBadge).join(' → ')}</div>
    ${o.combo.length > 1 && savedVsSingle > 0.005
      ? `<p class="save">Γλιτώνεις <strong>${euro(savedVsSingle)}</strong> σε σχέση με το φθηνότερο ένα κατάστημα${state.includeTravel ? ', αφού μετρήσεις και τη βενζίνη' : ''}.</p>`
      : ''}
    ${savedVsWorst > 0.005 ? `<p class="save-sub">Σε σχέση με το ακριβότερο κοντινό κατάστημα γλιτώνεις ${euro(savedVsWorst)}.</p>` : ''}
  </div>`;

  // Σύγκριση 1 / 2 / 3 καταστημάτων
  html += '<h2>Σύγκριση</h2><div class="compare">';
  for (const k of [1, 2, 3]) {
    const b = r.bestByK[k];
    if (!b) continue;
    const diff = b.total - single.total;
    html += `<div class="card option ${b === o ? 'best' : ''}">
      <div class="label">${k === 1 ? 'Σε 1 κατάστημα' : `Σε ${k} καταστήματα`}${b === o ? ' · ✔ καλύτερο' : ''}</div>
      <div class="big">${euro(b.total)}</div>
      <table class="mini">
        <tr><td>Προϊόντα</td><td>${euro(b.goods)}</td></tr>
        <tr><td>Διαδρομή</td><td>${km(b.routeKm)}</td></tr>
        <tr><td>Καύσιμο</td><td>${euro(b.travel)}${state.includeTravel ? '' : ' (δεν μετράει)'}</td></tr>
        ${k > 1 ? `<tr><td>Διαφορά από 1 κατάστημα</td><td class="${diff < 0 ? 'good' : 'bad'}">${diff < 0 ? '−' : '+'}${euro(Math.abs(diff))}</td></tr>` : ''}
      </table>
      ${b.missing.length ? `<p class="warn">Λείπουν: ${b.missing.map(m => esc(productOf(m.id).name)).join(', ')}</p>` : ''}
      <details ${b === o ? 'open' : ''}><summary>Τι παίρνω από πού</summary>
        ${b.assign.map(a => `<div class="store-block">
          <div class="store-head">${storeBadge(a.store)} <span class="sub">${esc(addressOf(a.store))} · ${km(a.store.dist)}</span> ${directionsLink(a.store)}</div>
          <ul class="lines">${a.items.map(it => `<li><span>${it.qty > 1 ? it.qty + ' × ' : ''}${esc(productOf(it.id).name)}${it.offer ? ' <span class="offer">φυλλάδιο</span>' : ''}${it.real ? ` <a class="real" href="${esc(it.url)}" target="_blank" rel="noopener" title="${esc(it.realName)}">site</a>` : ''}</span><span>${euro(it.line)}</span></li>`).join('')}</ul>
          <div class="subtotal">Σύνολο: ${euro(a.subtotal)}</div>
        </div>`).join('')}
      </details>
    </div>`;
  }
  html += '</div>';

  // Όλα τα κοντινά καταστήματα
  html += `<h2>Όλα τα κοντινά καταστήματα</h2><div class="card"><table class="all">
    <tr><th>Κατάστημα</th><th>Απόσταση</th><th>Προϊόντα</th><th>Σύνολο</th></tr>
    ${r.singles.map(s => `<tr>
      <td>${storeBadge(s.combo[0])}<div class="sub">${esc(addressOf(s.combo[0]))}</div>${directionsLink(s.combo[0])}</td>
      <td>${km(s.combo[0].dist)}</td>
      <td>${euro(s.goods)}${s.missing.length ? `<div class="warn">λείπουν ${s.missing.length}</div>` : ''}</td>
      <td><strong>${euro(s.total)}</strong></td></tr>`).join('')}
  </table></div>`;

  box.innerHTML = html;
}

function storeBadge(s) {
  const c = chainOf(s.chain);
  return `<span class="badge" style="--c:${c.color}">${esc(c.name)}</span>`;
}

// ===== Αγαπημένα και ειδοποιήσεις =====
function toggleFav(id) {
  if (state.favs[id]) { delete state.favs[id]; toast('Αφαιρέθηκε από τα αγαπημένα'); }
  else { state.favs[id] = { threshold: null, alerted: false }; toast('Προστέθηκε στα αγαπημένα ⭐'); }
  save(); renderList(); renderFavs();
}

function sparkline(values) {
  const w = 160, h = 40, min = Math.min(...values), max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 4 - ((v - min) / span) * (h - 8)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
}

function renderFavs() {
  const ids = Object.keys(state.favs);
  $('#favs-empty').style.display = ids.length ? 'none' : '';
  $('#favs-list').innerHTML = ids.map(id => {
    const p = productOf(id);
    const now = cheapest(id);
    const history = [];
    for (let d = state.day - 29; d <= state.day; d++) history.push(cheapest(id, d).price);
    const weekAgo = history[history.length - 8];
    const change = now.price - weekAgo;
    const fav = state.favs[id];
    const below = fav.threshold != null && now.price <= fav.threshold;
    return `<li class="card fav ${below ? 'below' : ''}">
      <div class="fav-top">
        <div class="info"><span class="name">${esc(p.name)}</span>
          <span class="sub">Φθηνότερα τώρα: <strong>${euro(now.price)}</strong> · ${storeBadge({ chain: now.chain })}${now.offer ? ' <span class="offer">φυλλάδιο</span>' : ''}</span>
          <span class="sub trend ${change < 0 ? 'good' : change > 0 ? 'bad' : ''}">${change < 0 ? '▼' : change > 0 ? '▲' : '■'} ${euro(Math.abs(change))} σε σχέση με πριν 7 μέρες</span>
        </div>
        ${sparkline(history)}
      </div>
      <div class="fav-bottom">
        <label>Ειδοποίησέ με κάτω από
          <input type="number" step="0.01" min="0" value="${fav.threshold ?? ''}" placeholder="€" data-threshold="${id}">
        </label>
        <button class="ghost" data-unfav="${id}">Αφαίρεση</button>
      </div>
      ${below ? `<p class="save">✔ Είναι κάτω από το όριο σου (${euro(fav.threshold)})!</p>` : ''}
    </li>`;
  }).join('');
  $('#alerts').innerHTML = state.alerts.slice(-5).reverse().map(a => `<li>🔔 ${esc(a.text)}</li>`).join('');
  renderNotifStatus();
}

$('#favs-list').addEventListener('change', e => {
  const id = e.target.dataset.threshold;
  if (!id) return;
  const v = parseFloat(e.target.value);
  state.favs[id].threshold = isNaN(v) ? null : v;
  state.favs[id].alerted = false;
  save(); checkAlerts(); renderFavs();
});
$('#favs-list').addEventListener('click', e => {
  const id = e.target.closest('[data-unfav]')?.dataset.unfav;
  if (id) toggleFav(id);
});

function renderNotifStatus() {
  const s = $('#notif-status'), b = $('#enable-notif');
  if (!('Notification' in window)) { s.textContent = 'Αυτός ο browser δεν υποστηρίζει ειδοποιήσεις. Θα βλέπεις τις ειδοποιήσεις μέσα στην εφαρμογή.'; b.hidden = true; return; }
  if (Notification.permission === 'granted') { s.textContent = '🔔 Οι ειδοποιήσεις είναι ενεργές.'; b.hidden = true; }
  else if (Notification.permission === 'denied') { s.textContent = 'Οι ειδοποιήσεις είναι μπλοκαρισμένες από τις ρυθμίσεις του browser.'; b.hidden = true; }
  else { s.textContent = 'Οι ειδοποιήσεις είναι κλειστές.'; b.hidden = false; }
}
$('#enable-notif').addEventListener('click', async () => {
  await Notification.requestPermission();
  renderNotifStatus();
});

async function notify(text) {
  state.alerts.push({ text, day: state.day });
  toast('🔔 ' + text);
  if ('Notification' in window && Notification.permission === 'granted') {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) reg.showNotification('Φυλλάδια: έπεσε η τιμή!', { body: text, icon: 'icon-192.png' });
    else new Notification('Φυλλάδια: έπεσε η τιμή!', { body: text });
  }
}

// Ελέγχει αν κάποιο αγαπημένο έπεσε κάτω από το όριο
function checkAlerts() {
  for (const [id, fav] of Object.entries(state.favs)) {
    if (fav.threshold == null) continue;
    const now = cheapest(id);
    if (now.price <= fav.threshold && !fav.alerted) {
      fav.alerted = true;
      notify(`${productOf(id).name}: ${euro(now.price)} · ${chainOf(now.chain).name} (όριο ${euro(fav.threshold)})`);
    } else if (now.price > fav.threshold) {
      fav.alerted = false; // ξαναειδοποίησε την επόμενη φορά που θα πέσει
    }
  }
  save();
}

// ===== Ρυθμίσεις =====
function initSettings() {
  const s = state.settings;
  const bind = (sel, key, parse) => {
    const el = $(sel);
    el.value = s[key];
    el.addEventListener('change', () => {
      const v = parse(el.value);
      if (v === null || Number.isNaN(v)) { el.value = s[key]; return; }
      s[key] = v; save();
    });
  };
  bind('#fuel-price', 'fuelPrice', parseFloat);
  bind('#consumption', 'consumption', parseFloat);
  bind('#max-km', 'maxKm', parseFloat);
  bind('#max-stores', 'maxStores', v => parseInt(v, 10));
  const ft = $('#fuel-type');
  ft.value = s.fuelType;
  ft.addEventListener('change', () => {
    s.fuelType = ft.value;
    s.fuelPrice = FUEL_DEFAULTS[ft.value];
    $('#fuel-price').value = s.fuelPrice;
    save();
  });
  const advance = days => {
    state.day += days; save();
    $('#sim-day').textContent = state.day;
    checkAlerts();
    renderSearch(); renderFavs();
    toast(`Οι τιμές προχώρησαν στη μέρα ${state.day}.`);
  };
  $('#next-day').addEventListener('click', () => advance(1));
  $('#next-week').addEventListener('click', () => advance(7));
  $('#sim-day').textContent = state.day;
}

// ===== Εκκίνηση =====
initLocation();
initSettings();
loadStores();
renderList();
renderFavs();
checkAlerts();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
