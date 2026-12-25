// 43.80 SVA-E · service worker
// La página principal se pide primero a la red (así las actualizaciones llegan solas al abrir con cobertura)
// y, si no hay red, se sirve la copia guardada. Si cambias iconos o manifest, sube el número de VERSION.
const VERSION = 'sva4380-v21';
const BASE = ['./', 'index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png', 'vendor/supabase.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js'];
const CDN = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sva4380-v') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Los datos del servidor (Supabase) nunca se guardan aquí: la app guarda su propia copia.
  // Los PDF de procedimientos los guarda la app en su propia caché (sva4380-pdf), que no se borra al actualizar.
  if (url.hostname.endsWith('supabase.co')) return;
  // La Guía de Perfusión (perfusion/) y el curso de ventilación (ventilacion/) tienen su propio service worker y su propia caché.
  if (url.origin === location.origin && /\/(perfusion|ventilacion)\//.test(url.pathname)) return;
  if (req.mode === 'navigate' || (url.origin === location.origin && (url.pathname.endsWith('index.html') || url.pathname.includes('/fichas/')))) {
    e.respondWith(fetch(req).then(r => { if (!r.ok) return caches.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true }).then(c => c || r); const copy = r.clone(); const key = req.mode === 'navigate' ? 'index.html' : req; caches.open(VERSION).then(c => c.put(key, copy)); return r; })
      .catch(() => caches.match(req.mode === 'navigate' ? 'index.html' : req, { ignoreSearch: true })));
    return;
  }
  if (url.origin === location.origin || CDN.includes(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return r;
    })));
  }
});

// Notificaciones push (avisos e incidencias para el relevo)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || '43.80 SVA-E', {
    body: d.body || 'Tienes avisos nuevos para tu guardia.',
    icon: 'icons/icon-192.png', badge: 'icons/icon-192.png',
    tag: 'sva4380-relevo', renotify: true, data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    const w = ws.find(c => c.url.startsWith(self.registration.scope) && !/\/(perfusion|ventilacion)\//.test(c.url));
    if (w) return w.focus().then(c => c.navigate ? c.navigate(url) : c);
    return clients.openWindow(url);
  }));
});
