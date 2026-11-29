const CACHE = 'ShopMARKET-v10';
const ASSETS = ['./', './index.html', './store.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // لا نفشل التثبيت إذا غاب ملف واحد
  e.waitUntil(
    caches.open(CACHE).then(c => Promise.all(ASSETS.map(a => c.add(a).catch(() => null))))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;

  // لا نخزّن طلبات السيرفر (Google Apps Script)
  if (url.hostname.includes('script.google.com') || url.hostname.includes('googleusercontent.com')) return;

  // الشبكة أولاً، ثم الكاش عند انقطاع الإنترنت
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
