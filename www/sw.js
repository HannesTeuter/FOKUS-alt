/**
 * sw.js – Offline-Cache Service Worker für Einsatztablets (v2)
 * - Cacht App + lokale Leaflet-Dateien komplett auf dem Tablet
 * - Cache-First für Kartenkacheln (/tiles/...), damit die Karte auch im Funkloch sofort lädt
 * - 3,5 s Netzwerk-Timeout bei schwachem Hotspot-Signal
 */

const CACHE_NAME = 'thw-fokus-offline-v2';
const TILE_CACHE_NAME = 'thw-fokus-tiles-v1';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/app.js',
  '/hub.js',
  '/core/base.css',
  '/core/leaflet-custom.css',
  '/core/leaflet/leaflet.css',
  '/core/leaflet/leaflet.js',
  '/core/leaflet/leaflet-geoman.css',
  '/core/leaflet/leaflet-geoman.min.js',
  '/core/qrcode.min.js',
  '/core/sidebar.js',
  '/core/etb_core.js',
  '/core/etb_ui.js',
  '/core/mission_manager.js',
  '/core/offline_tiles.js',
  '/core/sync_client.js',
  '/core/bos_parser.js',
  '/core/BOS_Funkrufnamen.json',
  '/einsatzarten/einsatz/einsatz.html',
  '/einsatzarten/einsatz/einsatz.css',
  '/einsatzarten/einsatz/einsatz.js',
  '/einsatzarten/umzug/umzug.html',
  '/einsatzarten/umzug/umzug.css',
  '/einsatzarten/umzug/umzug.js',
  '/einsatzarten/br/br.html',
  '/einsatzarten/br/br.css',
  '/einsatzarten/br/br.js',
  '/fachmodule/kontakt/kontakt.html',
  '/fachmodule/kontakt/kontakt.css',
  '/fachmodule/kontakt/kontakt.js',
  '/fachmodule/agt/agt.html',
  '/fachmodule/agt/agt.css',
  '/fachmodule/agt/agt.js',
  '/fachmodule/vordrucke/vordrucke.html',
  '/fachmodule/vordrucke/vordrucke.css',
  '/fachmodule/vordrucke/vordrucke.js'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url).catch(() => null)))
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== TILE_CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

function fetchWithTimeout(request, ms = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;

  if (url.pathname.startsWith('/api/')) return;

  if (url.pathname.startsWith('/tiles/')) {
    event.respondWith(
      caches.open(TILE_CACHE_NAME).then((cache) =>
        cache.match(event.request).then((cached) => {
          if (cached) return cached;
          return fetchWithTimeout(event.request, 4000).then((resp) => {
            if (resp && resp.status === 200) {
              cache.put(event.request, resp.clone());
            }
            return resp;
          }).catch(() => new Response('', { status: 404 }));
        })
      )
    );
    return;
  }

  event.respondWith(
    fetchWithTimeout(event.request, 3500)
      .then((networkResp) => {
        if (networkResp && networkResp.status === 200) {
          const clone = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResp;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
