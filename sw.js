/* 「お片づけ用」Service Worker
   前のバージョンで入れたオフライン用の保存データ（キャッシュ）を、端末から消して、自分自身も外れます。
   今のバージョンは、オフライン用の先読みをしません（その分、読みこみが軽くなります）。 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    try { for (const k of await caches.keys()) await caches.delete(k); } catch (err) {}
    try { await self.registration.unregister(); } catch (err) {}
  })());
});
