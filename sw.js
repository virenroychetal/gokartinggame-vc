// GoKarto offline support: always take the newest game when online, fall back to the saved copy when not
const CACHE = 'gokarto-7',
  THREE = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
// every file the game is made of; add new ones here
const FILES = [
  'audio/voices.js',
  'css/style.css',
  'lib/capacitor-core.js',
  'lib/capacitor-haptics.js',
  'js/audio/brake-clip.js',
  'js/audio/music-clips.js',
  'js/audio/commentary.js',
  'js/audio/sound.js',
  'js/audio/voice.js',
  'js/core.js',
  'js/data/commentary-lines.js',
  'js/data/drivers.js',
  'js/data/teams.js',
  'js/data/tracks.js',
  'js/karts/driving.js',
  'js/karts/effects.js',
  'js/karts/kart.js',
  'js/karts/models.js',
  'js/main.js',
  'js/net/connection.js',
  'js/net/lobby.js',
  'js/race/finish.js',
  'js/race/loop.js',
  'js/race/rules.js',
  'js/race/session.js',
  'js/settings.js',
  'js/ui/controls.js',
  'js/ui/hud.js',
  'js/ui/logos.js',
  'js/ui/menu.js',
  'js/ui/showroom.js',
  'js/world/atmosphere.js',
  'js/world/build.js',
  'js/world/buildings.js',
  'js/world/crowd.js',
  'js/world/crowds.js',
  'js/world/engine.js',
  'js/world/foliage.js',
  'js/world/landmarks.js',
  'js/world/road.js',
  'js/world/scenery.js',
  'js/world/structures.js',
  'js/world/terrain.js',
  'js/world/weather.js',
  'lib/peerjs.js'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(async c => {
      await c.addAll([
        './',
        'play.html',
        'manifest.webmanifest',
        'icon-180.png',
        'icon-192.png',
        'icon-512.png',
        'icon-maskable.png',
        'launch-bg.jpg',
        'gokarto-logo.png',
        ...FILES
      ]);
      await fetch(THREE, { mode: 'no-cors' })
        .then(r => c.put(THREE, r))
        .catch(() => {});
    })
  );
});
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  )
);
self.addEventListener('fetch', e => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== 'GET') return;
  const own = u.origin === location.origin,
    lib = /(^|\.)(cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  if (!own && !lib) return;
  const key = r.mode === 'navigate' ? u.origin + u.pathname : r;
  const save = res => {
    if (res.ok || res.type === 'opaque') {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(key, copy));
    }
    return res;
  };
  const saved = () => caches.match(key, { ignoreVary: true });
  if (own)
    e.respondWith(
      fetch(r.url, { cache: 'no-cache' })
        .then(save)
        .catch(() => saved())
    );
  else e.respondWith(saved().then(hit => hit || fetch(r).then(save)));
});
