// Guarda a pagina no aparelho para ela abrir na hora. Sempre prefere a versao nova quando ha internet.
const CASA='lastcoin-1'
self.addEventListener('install',e=>{self.skipWaiting()})
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k!==CASA).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url)
  if(e.request.method!=='GET'||u.origin!==location.origin)return
  const guarda=r=>{if(r.ok){const c=r.clone();caches.open(CASA).then(x=>x.put(e.request,c))}return r}
  if(/\.(webp|png|woff2)$/.test(u.pathname))e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(guarda)))
  else e.respondWith(fetch(e.request).then(guarda).catch(()=>caches.match(e.request)))
})
