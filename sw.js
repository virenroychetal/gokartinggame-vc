// GoKarto offline support: always take the newest game when online, fall back to the saved copy when not
const CACHE='gokarto-2',THREE='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(async c=>{await c.addAll(['./','play.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','icon-maskable.png']);await fetch(THREE,{mode:'no-cors'}).then(r=>c.put(THREE,r)).catch(()=>{})}))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
const own=u.origin===location.origin,lib=/(^|\.)(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);if(!own&&!lib)return;
const key=r.mode==='navigate'?u.origin+u.pathname:r;
const save=res=>{if(res.ok||res.type==='opaque'){const copy=res.clone();caches.open(CACHE).then(c=>c.put(key,copy))}return res};
const saved=()=>caches.match(key,{ignoreVary:true});
if(own)e.respondWith(fetch(r.url,{cache:'no-cache'}).then(save).catch(()=>saved()));
else e.respondWith(saved().then(hit=>hit||fetch(r).then(save)))});
