// AJUSTE-4380: guardar la guía ENTERA en la primera apertura. El código y los estilos
// (assets/) cambian de nombre en cada versión, así que se leen del propio index.html.
// Si falta algo imprescindible, la instalación falla, se conserva la copia anterior
// y se reintenta en la siguiente apertura con cobertura.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const res = await fetch('./index.html', { cache: 'reload' });
    if (!res.ok) throw new Error('index.html no disponible');
    const html = await res.clone().text();
    const assets = [...html.matchAll(/(?:src|href)="(\.?\/?assets\/[^"]+)"/g)].map(m => m[1]);
    if (!assets.length) throw new Error('index.html sin assets');
    await cache.addAll([...assets, './farmacos.json'].map(u => new Request(u, { cache: 'reload' })));
    await cache.put('./index.html', res.clone());
    await cache.put('./', res);
    await Promise.all(PRECACHE.filter(u => !['./', './index.html', './farmacos.json'].includes(u)).map(u =>
      cache.add(u).catch(e => console.warn('SW precache omitido:', u, e))));
    await self.skipWaiting();
  })());
});

