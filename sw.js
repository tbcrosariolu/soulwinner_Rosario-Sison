/* Soulwinner offline support: keeps a copy of the app on the phone.
   Online: loads the latest version. No or weak signal: opens the saved copy. */
const CACHE = 'soulwinner:' + self.registration.scope;
const PAGE = self.registration.scope;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.add(new Request(PAGE, { cache: 'reload' })))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const isApp = e.request.method === 'GET' &&
    [PAGE, PAGE + 'index.html'].includes(url.origin + url.pathname);
  if (!isApp) return;   /* maps and other requests are left alone */

  const fresh = fetch(PAGE, { cache: 'no-cache' }).then(async r => {
    if (!r.ok) throw new Error('bad reply');
    const c = await caches.open(CACHE);
    await c.put(PAGE, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));

  const slow = new Promise((_, no) => setTimeout(no, 5000));
  e.respondWith(Promise.race([fresh, slow])
    .catch(async () => (await caches.match(PAGE, { cacheName: CACHE })) || fresh));
});
