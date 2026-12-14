// Service worker: κρατά την εφαρμογή διαθέσιμη και χωρίς σύνδεση
// και δείχνει τις ειδοποιήσεις τιμών.
const CACHE = 'fylladia-v2';
const FILES = ['./', 'index.html', 'styles.css', 'app.js', 'data.js', 'stores.json', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

// Πρώτα από το δίκτυο (για φρέσκες τιμές), αλλιώς από την αποθήκη
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

// Πάτημα σε ειδοποίηση: άνοιξε την εφαρμογή
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(list => {
    if (list.length) return list[0].focus();
    return self.clients.openWindow('./');
  }));
});
