// GoKarto offline support: always take the newest game when online, fall back to the saved copy when not
const CACHE='gokarto-1',THREE='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(async c=>{await c.addAll(['./','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable.png']);await c.put(THREE,await fetch(THREE,{mode:'no-cors'}))}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
const own=u.origin===location.origin,lib=/(^|\.)(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);if(!own&&!lib)return;
const save=res=>{if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(r.mode==='navigate'?'./':r,copy))}return res};
const saved=()=>caches.match(r.mode==='navigate'?'./':r,{ignoreVary:true});
if(own)e.respondWith(fetch(r.url,{cache:'no-cache'}).then(save).catch(()=>saved()));
else e.respondWith(saved().then(hit=>hit||fetch(r).then(save)))});
