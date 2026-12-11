const CACHE_NAME = 'quotevault-app-v23';
const APP_SHELL = [
    './',
    './index.html',
    './css/styles.css',
    './js/config.js',
    './js/app.js',
    './js/studio.js',
    './manifest.webmanifest?v=2',
    './icons/favicon/favicon.ico?v=2',
    './icons/favicon/favicon-32.png?v=2',
    './icons/apple/apple-touch-icon.png?v=2',
    './icons/logo-only/logo-128.png?v=2',
    './icons/logo-only/logo-256.png?v=2',
    './icons/pwa/icon-192.png?v=2',
    './icons/pwa/icon-512.png?v=2',
    './icons/pwa/maskable-192.png?v=2'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => Promise.all(
                APP_SHELL.map((url) => cache.add(new Request(url, { cache: 'reload' })))
            ))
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

    // Network-first for external APIs
    if (url.origin !== self.location.origin) {
        event.respondWith(
            fetch(req).catch(() => caches.match(req))
        );
        return;
    }

    // Network-first for all same-origin files (including updated icons) with cache fallback offline
    event.respondWith(
        fetch(req).then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
                const copy = networkRes.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return networkRes;
        }).catch(() => caches.match(req))
    );
});
