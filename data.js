// ΔΕΔΟΜΕΝΑ
// Τα καταστήματα είναι ΠΡΑΓΜΑΤΙΚΑ: φορτώνονται από το stores.json (OpenStreetMap, βλ. tools/build_stores.py).
// Οι τιμές είναι ακόμη ΔΟΚΙΜΑΣΤΙΚΕΣ: θα αντικατασταθούν από τα πραγματικά δεδομένα (posokanei.gr + φυλλάδια).

// demo: το γράμμα που δείχνουμε («Αλυσίδα Α») όσο η αλυσίδα δεν έχει αληθινές τιμές,
// ώστε καμία φτιαχτή τιμή να μη φαίνεται δίπλα σε πραγματικό όνομα.
const CHAINS = [
  { id: 'ab',   name: 'ΑΒ Βασιλόπουλος', color: '#d32f2f', demo: 'Ζ' },
  { id: 'skl',  name: 'Σκλαβενίτης',     color: '#1565c0', demo: 'Δ' },
  { id: 'lidl', name: 'Lidl',            color: '#c79100', demo: 'Θ' },
  { id: 'mas',  name: 'Μασούτης',        color: '#2e7d32', demo: 'Α' },
  { id: 'mym',  name: 'My Market',       color: '#6a1b9a', demo: 'Ι' },
  { id: 'kri',  name: 'Κρητικός',        color: '#ef6c00', demo: 'Β' },
  { id: 'gal',  name: 'Γαλαξίας',        color: '#0277bd', demo: 'Η' },
  { id: 'mkin', name: 'Market In',       color: '#00897b', demo: 'Ε' },
  { id: 'baz',  name: 'Bazaar',          color: '#ad1457', demo: 'Κ' },
  { id: 'chal', name: 'Χαλκιαδάκης',     color: '#5d4037', demo: 'Γ' },
];

// Πραγματικά καταστήματα: γεμίζει από το stores.json όταν ανοίγει η εφαρμογή
let STORES = [];

// Περιοχές για όσους δεν δίνουν GPS ή διεύθυνση
const AREAS = [
  { name: 'Αθήνα (κέντρο)', lat: 37.9838, lng: 23.7275 },
  { name: 'Πειραιάς',       lat: 37.9420, lng: 23.6465 },
  { name: 'Μαρούσι',        lat: 38.0500, lng: 23.8050 },
  { name: 'Θεσσαλονίκη',    lat: 40.6401, lng: 22.9444 },
  { name: 'Πάτρα',          lat: 38.2466, lng: 21.7346 },
  { name: 'Ηράκλειο',       lat: 35.3387, lng: 25.1442 },
  { name: 'Λάρισα',         lat: 39.6390, lng: 22.4191 },
  { name: 'Βόλος',          lat: 39.3622, lng: 22.9420 },
  { name: 'Ιωάννινα',       lat: 39.6650, lng: 20.8537 },
  { name: 'Χανιά',          lat: 35.5138, lng: 24.0180 },
];

// Προϊόντα: base = μέση τιμή σε €
const PRODUCTS = [
  { id: 'p1',  name: 'Γάλα φρέσκο πλήρες 1L',        cat: 'Γαλακτοκομικά', base: 1.65 },
  { id: 'p2',  name: 'Γιαούρτι στραγγιστό 1kg',       cat: 'Γαλακτοκομικά', base: 4.20 },
  { id: 'p3',  name: 'Φέτα ΠΟΠ 400g',                 cat: 'Γαλακτοκομικά', base: 5.10 },
  { id: 'p4',  name: 'Βούτυρο 250g',                  cat: 'Γαλακτοκομικά', base: 3.40 },
  { id: 'p5',  name: 'Αυγά μεσαία 10 τεμ.',           cat: 'Γαλακτοκομικά', base: 3.60 },
  { id: 'p6',  name: 'Ψωμί του τοστ 700g',            cat: 'Αρτοποιία',     base: 2.10 },
  { id: 'p7',  name: 'Φρυγανιές ολικής 250g',         cat: 'Αρτοποιία',     base: 1.90 },
  { id: 'p8',  name: 'Μακαρόνια Νο10 500g',           cat: 'Τρόφιμα',       base: 1.30 },
  { id: 'p9',  name: 'Ρύζι Καρολίνα 1kg',             cat: 'Τρόφιμα',       base: 2.40 },
  { id: 'p10', name: 'Φακές ψιλές 500g',              cat: 'Τρόφιμα',       base: 2.20 },
  { id: 'p11', name: 'Ελαιόλαδο έξτρα παρθένο 1L',    cat: 'Τρόφιμα',       base: 9.50 },
  { id: 'p12', name: 'Ζάχαρη λευκή 1kg',              cat: 'Τρόφιμα',       base: 1.35 },
  { id: 'p13', name: 'Αλεύρι για όλες τις χρήσεις 1kg',cat: 'Τρόφιμα',      base: 1.25 },
  { id: 'p14', name: 'Τοματοπολτός 500g',             cat: 'Τρόφιμα',       base: 1.15 },
  { id: 'p15', name: 'Καφές ελληνικός 194g',          cat: 'Ροφήματα',      base: 3.20 },
  { id: 'p16', name: 'Καφές φίλτρου 500g',            cat: 'Ροφήματα',      base: 6.90 },
  { id: 'p17', name: 'Χυμός πορτοκάλι 1L',            cat: 'Ροφήματα',      base: 2.30 },
  { id: 'p18', name: 'Νερό 6x1,5L',                   cat: 'Ροφήματα',      base: 2.10 },
  { id: 'p19', name: 'Κοτόπουλο φιλέτο 1kg',          cat: 'Κρέας',         base: 8.90 },
  { id: 'p20', name: 'Κιμάς μοσχαρίσιος 500g',        cat: 'Κρέας',         base: 6.20 },
  { id: 'p21', name: 'Μπανάνες 1kg',                  cat: 'Φρούτα-Λαχανικά', base: 1.80 },
  { id: 'p22', name: 'Ντομάτες 1kg',                  cat: 'Φρούτα-Λαχανικά', base: 2.30 },
  { id: 'p23', name: 'Πατάτες 2kg',                   cat: 'Φρούτα-Λαχανικά', base: 2.60 },
  { id: 'p24', name: 'Μήλα 1kg',                      cat: 'Φρούτα-Λαχανικά', base: 2.10 },
  { id: 'p25', name: 'Χαρτί υγείας 10 ρολά',          cat: 'Σπίτι',         base: 5.40 },
  { id: 'p26', name: 'Απορρυπαντικό ρούχων 40 μεζ.',  cat: 'Σπίτι',         base: 11.90 },
  { id: 'p27', name: 'Υγρό πιάτων 1L',                cat: 'Σπίτι',         base: 2.70 },
  { id: 'p28', name: 'Οδοντόκρεμα 75ml',              cat: 'Προσωπική φροντίδα', base: 2.90 },
  { id: 'p29', name: 'Σαμπουάν 400ml',                cat: 'Προσωπική φροντίδα', base: 4.30 },
  { id: 'p30', name: 'Πάνες βρεφικές 40 τεμ.',        cat: 'Προσωπική φροντίδα', base: 12.50 },
];

// Μερικά προϊόντα δεν υπάρχουν σε κάποιες αλυσίδες
const NOT_AVAILABLE = {
  lidl: ['p15', 'p30', 'p26'],
  kri:  ['p30'],
  chal: ['p30'],
};

// Σταθερός ψευδοτυχαίος αριθμός 0..1 από ένα κείμενο
function hash01(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

// Τιμή ενός προϊόντος σε μια αλυσίδα σε μια μέρα.
// Επιστρέφει { price, offer } ή null αν το προϊόν δεν υπάρχει.
// Αληθινές τιμές (prices.json), όταν υπάρχουν για μια αλυσίδα
let REAL_PRICES = null;

// Κατάλογος όλων των προϊόντων (catalog.json, μόνο τοπικά): id της μορφής "c:skl:1644870"
let CATALOG = null;
const CAT_INDEX = new Map();

function loadCatalog(data) {
  CATALOG = data;
  for (const [chain, c] of Object.entries(data.chains)) {
    for (const it of c.items) {
      if (!it.ok) continue;
      const id = `c:${chain}:${it.id}`;
      CAT_INDEX.set(id, { ...it, id, chain, name: it.n, key: it.n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase() });
    }
  }
}

// Έχει η αλυσίδα αληθινές τιμές; Μόνο τότε δείχνουμε το όνομα και τις διευθύνσεις της.
const hasRealPrices = chainId => !!(REAL_PRICES?.prices[chainId] || CATALOG?.chains[chainId]);

function priceAt(chainId, productId, day) {
  if (productId.startsWith('c:')) {
    const it = CAT_INDEX.get(productId);
    if (!it) return null;
    // Προς το παρόν: μόνο στην αλυσίδα του (η αντιστοίχιση με άλλες αλυσίδες έρχεται μετά)
    const m = it.chain === chainId ? it : (it.eq && CAT_INDEX.get(it.eq[chainId]));
    return m ? { price: m.p, offer: m.off, real: true, name: m.n, url: m.url } : null;
  }
  const real = REAL_PRICES && REAL_PRICES.prices[chainId];
  if (real) {
    const r = real[productId];
    return r ? { price: r.price, offer: false, real: true, name: r.name, url: r.url } : null;
  }
  if ((NOT_AVAILABLE[chainId] || []).includes(productId)) return null;
  const product = PRODUCTS.find(p => p.id === productId);
  // Μικρή σταθερή διαφορά ανά αλυσίδα/προϊόν
  const fixed = (hash01(chainId + productId) - 0.5) * 0.16;
  // Μικρή διακύμανση ανά εβδομάδα
  const week = Math.floor(day / 7);
  const drift = (hash01(chainId + productId + 'w' + week) - 0.5) * 0.08;
  let price = product.base * (0.94 + hash01('factor' + chainId) * 0.12) * (1 + fixed + drift);
  // Προσφορά φυλλαδίου: κάποιες εβδομάδες, μερικά προϊόντα έχουν -15% έως -35%
  let offer = false;
  if (hash01(chainId + productId + 'o' + week) < 0.12) {
    offer = true;
    price *= 1 - (0.15 + hash01(chainId + productId + 'd' + week) * 0.2);
  }
  return { price: Math.round(price * 100) / 100, offer };
}
