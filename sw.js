/* おうちストック Service Worker
 * 方針：「ネット優先」
 *   ・電波があるときは毎回GitHubから最新のファイルを取る（更新がすぐ反映される）
 *   ・取れたものは保存しておき、圏外のときだけ保存版を表示する
 * ※データ(Apps Scriptへの通信)は一切触らない（常に最新を取得）。
 */
var CACHE = 'pantry-cache-v4';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // cache:'reload' でブラウザ/GitHub側の古いキャッシュを使わず必ず取り直す
      return Promise.all(ASSETS.map(function (u) {
        return fetch(new Request(u, { cache: 'reload' })).then(function (res) {
          if (res.ok) return c.put(u, res);
        }).catch(function () {});
      }));
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = req.url;
  // Apps Scriptへの通信はそのまま通す
  if (url.indexOf('script.google.com') >= 0 || url.indexOf('googleusercontent.com') >= 0) {
    return;
  }
  // ネット優先 → 失敗(圏外)したら保存版
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (cached) {
        return cached || caches.match('./index.html');
      });
    })
  );
});
