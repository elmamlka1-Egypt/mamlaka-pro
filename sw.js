const CACHE_NAME = 'mamlaka-pro-fast-v2';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json'
];

// 1. تثبيت الكاش الجديد فوراً وتخطي الانتظار
self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
});

// 2. حذف أي كاش قديم (مثل v1) والسيطرة الفورية على التطبيق
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// 3. استراتيجية الشبكة أولاً (Network First) لضمان وصول التحديثات فوراً + دعم الأوفلاين
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('supabase.co')) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, responseClone));
        }
        return networkResponse;
      })
      .catch(async () => {
        // في حالة عدم وجود إنترنت (أوفلاين)، اجلب النسخة المحفوظة في الكاش
        const cached = await caches.match(event.request, { ignoreSearch: true });
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          return (await caches.match('./index.html')) || (await caches.match('./'));
        }
      })
  );
});
