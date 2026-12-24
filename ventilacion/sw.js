// Solo gestiona su carpeta y sus cachés (t60-): comparte dominio con la app de la 43.80.
// Sube este número cada vez que cambies index.html
const V='t60-v2';
const F=['./','index.html'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('t60-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
 const font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(u.origin!==location.origin&&!font)return;
 e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:!font})).then(r=>r||fetch(e.request).then(n=>{const c=n.clone();caches.open(V).then(x=>x.put(e.request,c));return n}).catch(()=>e.request.mode==='navigate'?caches.open(V).then(c=>c.match('index.html')):Response.error())))});
