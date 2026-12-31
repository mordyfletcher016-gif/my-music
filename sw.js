// Change VERSION whenever any file changes, so installed copies update.
const VERSION = 'my-music-17';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'dela.woff2', 'figtree.woff2', 'runner-180.png', 'runner-192.png', 'runner-512.png', 'tune-0.mp3', 'tune-1.mp3', 'tune-2.mp3', 'tune-3.mp3', 'tune-4.mp3', 'tune-5.mp3',
  ...[0, 1, 2].flatMap(p => Array.from({ length: 12 }, (_, i) => `art/${p}-${i}.jpg`))];
self.addEventListener('install', e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('my-music-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
