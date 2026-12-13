// ΔΟΚΙΜΑΣΤΙΚΑ ΔΕΔΟΜΕΝΑ
// Οι τιμές και τα καταστήματα εδώ είναι φτιαχτά, για να δοκιμάσουμε την εφαρμογή.
// Θα αντικατασταθούν από τα πραγματικά δεδομένα (posokanei.gr + φυλλάδια).

const CHAINS = [
  { id: 'ab',  name: 'ΑΒ Βασιλόπουλος', color: '#d32f2f', factor: 1.06 },
  { id: 'skl', name: 'Σκλαβενίτης',     color: '#1565c0', factor: 0.98 },
  { id: 'lidl',name: 'Lidl',            color: '#f9a825', factor: 0.93 },
  { id: 'mas', name: 'Μασούτης',        color: '#2e7d32', factor: 1.00 },
  { id: 'mym', name: 'My Market',       color: '#6a1b9a', factor: 1.03 },
  { id: 'kri', name: 'Κρητικός',        color: '#ef6c00', factor: 1.01 },
];

// Καταστήματα (Αθήνα, φτιαχτές θέσεις)
const STORES = [
  { id: 's1',  chain: 'ab',   area: 'Κέντρο',    address: 'Πατησίων 40',          lat: 37.9930, lng: 23.7310 },
  { id: 's2',  chain: 'skl',  area: 'Κέντρο',    address: 'Αχαρνών 85',           lat: 37.9985, lng: 23.7275 },
  { id: 's3',  chain: 'lidl', area: 'Κέντρο',    address: 'Λιοσίων 120',          lat: 38.0030, lng: 23.7190 },
  { id: 's4',  chain: 'mym',  area: 'Κέντρο',    address: 'Αλεξάνδρας 60',        lat: 37.9905, lng: 23.7420 },
  { id: 's5',  chain: 'mas',  area: 'Κυψέλη',    address: 'Φωκίωνος Νέγρη 20',    lat: 38.0010, lng: 23.7415 },
  { id: 's6',  chain: 'kri',  area: 'Κυψέλη',    address: 'Αγίας Ζώνης 30',       lat: 38.0050, lng: 23.7380 },
  { id: 's7',  chain: 'ab',   area: 'Μαρούσι',   address: 'Κηφισίας 210',         lat: 38.0480, lng: 23.8060 },
  { id: 's8',  chain: 'skl',  area: 'Μαρούσι',   address: 'Βασ. Σοφίας 12',       lat: 38.0520, lng: 23.8000 },
  { id: 's9',  chain: 'lidl', area: 'Μαρούσι',   address: 'Αγ. Κωνσταντίνου 5',   lat: 38.0560, lng: 23.8120 },
  { id: 's10', chain: 'mas',  area: 'Μαρούσι',   address: 'Ερμού 30',             lat: 38.0450, lng: 23.8100 },
  { id: 's11', chain: 'skl',  area: 'Πειραιάς',  address: 'Γρ. Λαμπράκη 100',     lat: 37.9470, lng: 23.6440 },
  { id: 's12', chain: 'lidl', area: 'Πειραιάς',  address: 'Θηβών 150',            lat: 37.9600, lng: 23.6560 },
  { id: 's13', chain: 'ab',   area: 'Πειραιάς',  address: 'Ηρώων Πολυτεχνείου 8', lat: 37.9420, lng: 23.6480 },
  { id: 's14', chain: 'kri',  area: 'Πειραιάς',  address: 'Καραΐσκου 70',         lat: 37.9450, lng: 23.6400 },
  { id: 's15', chain: 'mym',  area: 'Πειραιάς',  address: 'Πραξιτέλους 40',       lat: 37.9500, lng: 23.6500 },
];

// Περιοχές για όσους δεν δίνουν GPS
const AREAS = [
  { name: 'Κέντρο Αθήνας', lat: 37.9960, lng: 23.7320 },
  { name: 'Μαρούσι',       lat: 38.0500, lng: 23.8050 },
  { name: 'Πειραιάς',      lat: 37.9480, lng: 23.6470 },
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
function priceAt(chainId, productId, day) {
  if ((NOT_AVAILABLE[chainId] || []).includes(productId)) return null;
  const chain = CHAINS.find(c => c.id === chainId);
  const product = PRODUCTS.find(p => p.id === productId);
  // Μικρή σταθερή διαφορά ανά αλυσίδα/προϊόν
  const fixed = (hash01(chainId + productId) - 0.5) * 0.16;
  // Μικρή διακύμανση ανά εβδομάδα
  const week = Math.floor(day / 7);
  const drift = (hash01(chainId + productId + 'w' + week) - 0.5) * 0.08;
  let price = product.base * chain.factor * (1 + fixed + drift);
  // Προσφορά φυλλαδίου: κάποιες εβδομάδες, μερικά προϊόντα έχουν -15% έως -35%
  let offer = false;
  if (hash01(chainId + productId + 'o' + week) < 0.12) {
    offer = true;
    price *= 1 - (0.15 + hash01(chainId + productId + 'd' + week) * 0.2);
  }
  return { price: Math.round(price * 100) / 100, offer };
}
