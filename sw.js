/* オフライン対応（Service Worker）
   ・ページ本体（HTML）は「ネット優先」。つながるときは、いつも最新版が出ます。
   ・画像・A-Frame・フォントなどは「保存優先」。いちど見たあとは、電波が弱い会場でも読みこみが速くなります。
   ・天気（api.open-meteo.com）は保存しません。 */
const VER = 'v1';
const CORE = 'war-core-' + VER, RT = 'war-rt-' + VER;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CORE).then((c) => Promise.all(['./', 'manifest.webmanifest', 'icons/icon-192.png'].map((u) => c.add(u).catch(() => {})))));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CORE && k !== RT).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', (e) => {
  const d = e.data || {};
  if (d.type !== 'precache' || !Array.isArray(d.urls)) return;
  e.waitUntil(caches.open(RT).then((c) => Promise.all(d.urls.map((u) => {
    const cross = new URL(u, self.location.href).origin !== self.location.origin;
    return c.match(u).then((hit) => hit || fetch(new Request(u, cross ? { mode: 'no-cors' } : {})).then((r) => c.put(u, r))).catch(() => {});
  }))));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'api.open-meteo.com') return;                       // 天気は、いつもネットから
  if (req.headers.has('range')) return;
  const isPage = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isPage) {
    e.respondWith(fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CORE).then((c) => c.put(req, cp)); } return r; })
      .catch(() => caches.match(req).then((h) => h || caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(RT).then((c) => c.put(req, cp)); }
    return r;
  })));
});
