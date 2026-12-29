// Offline support: pages and lessons come from the network first, then from the last saved copy. Audio is not stored.
const C = 'learnit-5', F = ['./', 'index.html', 'style.css', 'course.js', 'index.js', 'content/dsl.js', 'engine.js', 'sheet.js', 'sqlpad.js', 'player.js', 'cert.js', 'app.js', 'fonts/figtree.woff2', 'fonts/charm.woff2', 'signature.png', 'icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('learnit-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/audio/')) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
