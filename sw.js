const CACHE_NAME = 'mamlaka-pro-fast-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// 1. حفظ الملفات الأساسية فوراً عند التثبيت
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// 2. حذف الكاش القديم والسيطرة الفورية
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 3. الفتح الفوري من الكاش + التحديث التلقائي في الخلفية (أسرع استراتيجية)
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  // لا تخزن طلبات قاعدة البيانات Supabase في الكاش
  if (event.request.url.includes('supabase.co')) return;

  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      // إذا كانت النسخة محفوظة: افتحها فوراً في 0.1 ثانية وحدّث في الخلفية
      // إذا لم تكن محفوظة (أول مرة): انتظر الشبكة
      return cachedResponse || fetchPromise;
    }).catch(async () => {
      if (event.request.mode === 'navigate') {
        return (await caches.match('./index.html')) || (await caches.match('./'));
      }
    })
  );
});
