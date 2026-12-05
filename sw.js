var CACHE = 'amw-v5';
var ASSETS = [
  './', './index.html', './styles.css', './manifest.webmanifest',
  './js/storage.js', './js/cloud.js', './js/audio.js', './js/items.js', './js/avatar.js',
  './js/engine.js', './js/ui.js', './js/app.js',
  './js/screens/onboarding.js', './js/screens/hub.js', './js/screens/school.js',
  './js/screens/icecream.js', './js/screens/shop.js', './js/screens/home.js',
  './js/screens/rewards.js', './js/screens/parents.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      return cached || fetch(e.request).then(function (res) {
        if (res && res.status === 200 && res.type === 'basic') {
          var clone = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, clone); });
        }
        return res;
      }).catch(function () { return cached; });
    })
  );
});
