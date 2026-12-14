/* おうちストック Service Worker
 * アプリの「見た目部分」だけをキャッシュしてオフラインでも起動できるようにします。
 * ※データ(Apps Scriptへの通信)はキャッシュしません（常に最新を取得）。
 */
var CACHE = 'pantry-cache-v3';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var url = e.request.url;
  // Apps Scriptへの通信はキャッシュせずそのまま通す（常に最新データ）
  if (url.indexOf('script.google.com') >= 0 || url.indexOf('googleusercontent.com') >= 0) {
    return;
  }
  // それ以外(アプリ本体)はキャッシュ優先
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      return cached || fetch(e.request).catch(function () {
        return caches.match('./index.html');
      });
    })
  );
});
