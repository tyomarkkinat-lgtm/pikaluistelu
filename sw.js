// Välimuisti, jotta peli toimii myös ilman verkkoa. Nosta VERSION aina julkaisun yhteydessä.
const VERSION = 'pikaluistelu-v3.6.0';
const SHELL = ['./', 'index.html', 'style.css', 'i18n.js', 'config.js', 'leaderboard.js', 'game.js', 'manifest.webmanifest',
  'assets/poster.webp', 'assets/poster-en.webp', 'assets/skater2-glide.webp', 'assets/skater2-set.webp', 'assets/skater2-push.webp', 'assets/skater2-recover.webp', 'assets/skater2-crossA.webp', 'assets/skater2-crossB.webp', 'assets/skater2-backhands.webp', 'assets/skater2-marks.webp', 'assets/skater2-run.webp', 'assets/skater2-lunge.webp', 'assets/arena-day.webp', 'assets/arena-night.webp', 'assets/stadium.svg', 'assets/icon-192.png', 'assets/icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // tulostaulu kulkee aina verkon kautta
  // Verkko ensin, välimuisti varalla: päivitykset näkyvät heti, ja peli toimii myös offline-tilassa.
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(VERSION).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
