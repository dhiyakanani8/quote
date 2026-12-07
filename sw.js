const CACHE_NAME = 'quotevault-app-v4';
const APP_SHELL = [
    './',
    './index.html',
    './css/styles.css',
    './js/config.js',
    './js/app.js',
    './js/studio.js',
    './manifest.webmanifest',
    './icons/favicon/favicon.ico',
    './icons/favicon/favicon-32.png',
    './icons/apple/apple-touch-icon.png',
    './icons/logo-only/logo-128.png',
    './icons/logo-only/logo-256.png',
    './icons/pwa/icon-192.png',
    './icons/pwa/icon-512.png',
    './icons/pwa/maskable-192.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(APP_SHELL))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Network-first for Google Apps Script API and external requests
    if (url.origin !== self.location.origin) {
        event.respondWith(
            fetch(req).catch(() => caches.match(req))
        );
        return;
    }

    // Stale-while-revalidate for local app shell files
    event.respondWith(
        caches.match(req).then((cached) => {
            const fetchPromise = fetch(req).then((networkRes) => {
                if (networkRes && networkRes.status === 200) {
                    const copy = networkRes.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                }
                return networkRes;
            }).catch(() => cached);
            return cached || fetchPromise;
        })
    );
});
