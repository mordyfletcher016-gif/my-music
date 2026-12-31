// Change VERSION whenever any file changes, so installed copies update.
const VERSION = 'my-music-25';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'press.woff2', 'vt323.woff2', 'scene.js', 'app.js', 'base.css', 'runner-180.png', 'runner-192.png', 'runner-512.png',
  ...[0, 1, 2].flatMap(p => Array.from({ length: 12 }, (_, i) => `art/${p}-${i}.jpg`))];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('my-music-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
