// عامل خدمة تطبيق إجازات مجمع الفرح (PWA)
// يخزّن هيكل الصفحات والملفات المحلية فقط. لا يخزّن أبداً طلبات API أو POST.
'use strict';

var CACHE = 'alfarah-leave-v2';
var SHELL = [
  './',
  './index.html',
  './track.html',
  './approve.html',
  './offline.html',
  './config.js',
  './pwa.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;

  // لا نتدخل أبداً في طلبات API أو أي طلب غير GET (إرسال الطلبات والقرارات)
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // الصفحات: الشبكة أولاً حتى تصل التحديثات، وعند انقطاع الإنترنت
  // نعرض النسخة المخزنة من نفس الصفحة، وإلا صفحة «لا يوجد اتصال».
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) {
          cache.put(new URL(url.pathname, self.location.origin).href, copy);
        });
        return res;
      }).catch(function () {
        return caches.match(url.pathname, { ignoreSearch: true }).then(function (cached) {
          return cached || caches.match('./offline.html');
        });
      })
    );
    return;
  }

  // الملفات المحلية (أيقونات/سكربتات/بيان): المخزن أولاً مع تحديثه في الخلفية
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});
