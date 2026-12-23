// Caches the portal files. Google Apps Script pages always load live.
const CACHE = 'shwari-portal-v1';
const FILES = ['./', 'index.html', 'manifest.json', 'images/logo.png'];

self.addEventListener('install', function (event) {
    event.waitUntil(caches.open(CACHE).then(function (cache) {
        // A missing file does not stop the others being saved
        return Promise.all(FILES.map(function (file) {
            return cache.add(file).catch(function () {});
        }));
    }));
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(caches.keys().then(function (keys) {
        return Promise.all(keys.filter(function (key) { return key !== CACHE; })
            .map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); }));
});

// Serve the saved copy at once, then refresh it in the background
self.addEventListener('fetch', function (event) {
    const request = event.request;
    if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
    event.respondWith(caches.open(CACHE).then(function (cache) {
        return cache.match(request, { ignoreSearch: true }).then(function (saved) {
            const fresh = fetch(request).then(function (response) {
                if (response.ok) { return cache.put(request, response.clone()).then(function () { return response; }); }
                return response;
            });
            if (saved) {
                event.waitUntil(fresh.catch(function () {}));
                return saved;
            }
            return fresh;
        });
    }));
});
