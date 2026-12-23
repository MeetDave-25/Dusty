// Network first, so updates show up straight away. The cache is for offline use.
const CACHE = 'dusty-v3';
const FILES = [
  './index.html', './style.css', './icon.svg', './manifest.webmanifest',
  './src/app.js', './src/chores.js', './src/room.js', './src/spots.js', './src/sound.js',
  './src/care.js', './src/figure.js', './src/remind.js', './src/maker.js', './src/photo.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const old = (await caches.keys()).filter((k) => k.startsWith('dusty-') && k !== CACHE);
  await Promise.all(old.map((k) => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const [open] = await self.clients.matchAll({ type: 'window' });
    return open ? open.focus() : self.clients.openWindow('./');
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request);
      if (res.ok) await cache.put(url.pathname, res.clone());
      return res;
    } catch {
      const hit = await cache.match(url.pathname);
      return hit ?? (e.request.mode === 'navigate' ? cache.match('./index.html') : Response.error());
    }
  })());
});
