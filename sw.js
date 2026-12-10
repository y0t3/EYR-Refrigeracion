const CACHE='eyr-refrigeracion-v3.3.0';
const ASSETS=['./','./index.html','./styles.css','./eyr-theme.css','./app.js','./pdf.js','./remitos-pdf.js','./remito-firma.js','./remitos.css','./remito-firma.css','./calendar-views.css','./calendar-views.js','./catalogo.css','./label-scan.css','./label-scan.js','./workshop.css','./workshop.js','./informe-formal.css','./informe-formal.js','./informe-formal-pdf.js','./error-codes.js','./diagnostico-duo.css','./diagnostico-duo.js','./peer-sync.js','./peer-sync.css','./quote-modern.js','./eyr-ux.css','./workshop-pdf.js','./workshop-backup.js','./catalogo-data.js','./logo-data.js','./manifest.webmanifest','./assets/logo-original.jpg','./assets/logo-marca.jpg','./assets/icon-192.jpg','./assets/icon-192.png','./assets/icon-512.png','./assets/banner-eyr.jpg','./assets/banner-mobile.jpg','./assets/eyr-backdrop.jpg','./assets/logo-pdf.jpg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
 const path=new URL(event.request.url).pathname;
 if(/\/catalogo-(?:indice|destacados)\.json$/.test(path)||/\/catalogo\/fichas\/[a-z0-9_-]+\.json$/.test(path)){
   event.respondWith(fetch(event.request,{cache:'no-store'}));return;
 }
 event.respondWith(fetch(event.request).then(resp=>{if(resp.ok){const clone=resp.clone();caches.open(CACHE).then(cache=>cache.put(event.request,clone))}return resp}).catch(()=>caches.match(event.request)))});