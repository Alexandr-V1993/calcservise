/* Сервис-воркер CalcService: калькуляторы работают офлайн (расчёты идут в браузере).
   Страницы — сначала сеть, при отсутствии интернета — копия из кэша; статика — из кэша с обновлением. */
const VERSION = 'cs-v1';
const STATIC = /\.(?:js|css|png|jpg|jpeg|svg|webp|ico|woff2?|ttf|json)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((c) => c.addAll(['/', '/icons/icon-192.png'])).then(() => self.skipWaiting()).catch(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // реклама, Метрика и прочее — мимо кэша
  if (url.pathname.startsWith('/api/')) return; // курсы валют всегда живые

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/'))),
    );
    return;
  }

  if (url.pathname.startsWith('/_next/static/') || STATIC.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fresh = fetch(req).then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
          return res;
        }).catch(() => cached);
        return cached || fresh;
      }),
    );
  }
});
