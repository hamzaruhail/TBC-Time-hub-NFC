/* The Big Carrot · Time Hub NFC — keeps a copy of the kiosk page so it opens with no internet. */
const NAME = 'tbc-nfc-kiosk-', CACHE = NAME + 'v1';
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', 'index.html'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  // only ever removes this project's own old copies (the barcode kiosk may live at the same github.io address)
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(NAME) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;                                   // punches always go straight to Time Hub
  const own = new URL(r.url).origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(new URL(r.url).hostname);
  if (!own && !font) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(r, { ignoreSearch: own });
    const net = fetch(r).then(x => { if (x.ok || x.type === 'opaque') c.put(r, x.clone()); return x; });
    if (font && hit) { net.catch(() => {}); return hit; }
    if (!hit) return net;
    return Promise.race([net, new Promise(ok => setTimeout(() => ok(null), 4000))]).then(x => x || hit).catch(() => hit);   // newest page, or the saved one
  }));
});
