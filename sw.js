const CACHE_NAME = 'quotevault-app-v6';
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

    // Network-first for external APIs
    if (url.origin !== self.location.origin) {
        event.respondWith(
            fetch(req).catch(() => caches.match(req))
        );
        return;
    }

    // Cache-first for static icon images
    if (url.pathname.includes('/icons/')) {
        event.respondWith(
            caches.match(req).then((cached) => cached || fetch(req).then((res) => {
                if (res && res.status === 200) {
                    const copy = res.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
                }
                return res;
            }))
        );
        return;
    }

    // Network-first for HTML, CSS, JS, and manifest so updates always apply immediately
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
