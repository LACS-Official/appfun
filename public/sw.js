/**
 * APPFUN Service Worker
 * 缓存静态资源与已访问页面，支持基础离线访问。
 * 采用 Network First（页面）与 Cache First（静态资源）策略。
 */

const CACHE_NAME = 'appfun-v1';
const STATIC_EXTENSIONS = /\.(js|css|png|webp|jpg|jpeg|svg|ico|woff2?)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['/', '/software', '/manifest.webmanifest']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // 不缓存 API 请求（数据实时性要求高）
  if (url.hostname.includes('api-g.lacs.cc') || url.pathname.startsWith('/api/')) return;

  if (STATIC_EXTENSIONS.test(url.pathname)) {
    // 静态资源：Cache First
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        });
      })
    );
  } else {
    // 页面：Network First，失败时回退缓存
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match('/')))
    );
  }
});
