const NAMA_CACHE = 'db-karyawan-pwa-v1';
const ASET_STATIS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './icon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(NAMA_CACHE).then(function (cache) {
      return cache.addAll(ASET_STATIS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (daftarCache) {
      return Promise.all(
        daftarCache.map(function (nama) {
          if (nama !== NAMA_CACHE) {
            return caches.delete(nama);
          }
          return Promise.resolve();
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;

  // Jangan cache permintaan POST ke Google Apps Script /exec
  if (req.method !== 'GET') {
    return;
  }

  // Untuk navigasi halaman, gunakan Network-First dengan fallback cache
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(function (networkRes) {
          var clone = networkRes.clone();
          caches.open(NAMA_CACHE).then(function (cache) {
            cache.put(req, clone);
          });
          return networkRes;
        })
        .catch(function () {
          return caches.match('./index.html');
        })
    );
    return;
  }

  // Untuk aset statis lokal, gunakan Cache-First lalu perbarui di latar belakang
  event.respondWith(
    caches.match(req).then(function (cached) {
      var networkFetch = fetch(req)
        .then(function (networkRes) {
          if (networkRes && networkRes.status === 200 && req.url.startsWith(self.location.origin)) {
            var clone = networkRes.clone();
            caches.open(NAMA_CACHE).then(function (cache) {
              cache.put(req, clone);
            });
          }
          return networkRes;
        })
        .catch(function () {
          return cached;
        });

      return cached || networkFetch;
    })
  );
});
