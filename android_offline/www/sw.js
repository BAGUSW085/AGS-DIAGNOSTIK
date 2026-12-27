/*
 * AGOS Smart Diagnostik v4.0 - Service Worker Offline-First & Auto-Update
 * =======================================================================
 * - Cache penuh app shell + mesin JS lokal + scope.json + Pustaka PDF lokal saat install.
 * - Background warm-cache untuk 50 foto HD OEM WebP Engine & Immobilizer JB420 + pdfjs-local.js.
 * - /version.json selalu NETWORK-ONLY (tidak pernah basi).
 * - Tidak pernah menyentuh localStorage / IndexedDB (data kasus & PDF mekanik tetap aman saat update).
 */

const CACHE_NAME = 'agos-pwa-v4.0.0-m1.7.1';

const CORE_ASSETS = [
  '/',
  '/index.html',
  '/ewd_viewer.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/css/app.css',
  '/css/fontawesome.min.css',
  '/css/theme.css',
  '/css/pustaka.css',
  '/webfonts/fa-brands-400.woff2',
  '/webfonts/fa-regular-400.woff2',
  '/webfonts/fa-solid-900.woff2',
  '/data/scope.json',
  '/js/embedded-data.js',
  '/js/scope.js',
  '/js/jb420-reference.js',
  '/js/jb420-scan.js',
  '/js/jb420-paths.js',
  '/js/jb420-readings.js',
  '/js/jb420-intent.js',
  '/js/jb420-manual-index.js',
  '/js/jb420-manual.js',
  '/js/jb420-session.js',
  '/js/jb420-manual-ui.js',
  '/css/manual-ask.css',
  '/js/jb420-scan-ui.js',
  '/css/scan.css',
  '/js/data-store.js',
  '/js/engine.js',
  '/js/manual-search.js',
  '/js/offline-multi-model.js',
  '/js/offline-api.js',
  '/js/jb420-wiring-atlas.js',
  '/js/jb420-cockpit-ui.js',
  '/js/pustaka.js',
  '/js/xlsx.full.min.js',
  '/js/updater.js'
];

const WARM_ASSETS = [
  // Mesin pembaca PDF lokal (BYOD Pustaka Manual)
  '/js/pdfjs-local.js',
  // 50 Foto Wiring Asli OEM HD WebP Aktif (39 Engine + 1 Immobilizer ICM + 10 Referensi Dasar)
  '/img/jb420_wiring/v1_acpress_p0532_1a141.webp',
  '/img/jb420_wiring/v1_af_heater_p0030_1a54.webp',
  '/img/jb420_wiring/v1_af_p0131_1a94.webp',
  '/img/jb420_wiring/v1_app_p2122_1a181.webp',
  '/img/jb420_wiring/v1_brake_p0504_1a139.webp',
  '/img/jb420_wiring/v1_can_p1674_1a159.webp',
  '/img/jb420_wiring/v1_cat_p0420_1a125.webp',
  '/img/jb420_wiring/v1_ckp_p0335_1a115.webp',
  '/img/jb420_wiring/v1_cmp_p0340_1a117.webp',
  '/img/jb420_wiring/v1_ecm_io_1a15.webp',
  '/img/jb420_wiring/v1_ecm_power_1a217.webp',
  '/img/jb420_wiring/v1_ect_p0116_1a81.webp',
  '/img/jb420_wiring/v1_egr_p0401_1a120.webp',
  '/img/jb420_wiring/v1_eld_p1501_1a154.webp',
  '/img/jb420_wiring/v1_etc_p0122_1a88.webp',
  '/img/jb420_wiring/v1_evap_p0443_1a127.webp',
  '/img/jb420_wiring/v1_fan_p0480_1a133.webp',
  '/img/jb420_wiring/v1_fuellevel_p0462_1a129.webp',
  '/img/jb420_wiring/v1_fuelpump_1a222.webp',
  '/img/jb420_wiring/v1_ho2s_p0037_1a59.webp',
  '/img/jb420_wiring/v1_ho2s2_p0137_1a97.webp',
  '/img/jb420_wiring/v1_iat_p0111_1a74.webp',
  '/img/jb420_wiring/v1_ign_1h2.webp',
  '/img/jb420_wiring/v1_imtv_p0660_1a152.webp',
  '/img/jb420_wiring/v1_injector_1a220.webp',
  '/img/jb420_wiring/v1_knock_p0327_1a113.webp',
  '/img/jb420_wiring/v1_maf_p0101_1a62.webp',
  '/img/jb420_wiring/v1_map_p0106_1a68.webp',
  '/img/jb420_wiring/v1_p0171_ref_1a101.webp',
  '/img/jb420_wiring/v1_vss_p0500_1a137.webp',
  '/img/jb420_wiring/v2_a1_cranking_9a39.webp',
  '/img/jb420_wiring/v2_a2_pengisian_9a40.webp',
  '/img/jb420_wiring/v2_a3_pengapian_9a41.webp',
  '/img/jb420_wiring/v2_a4_pendingin_9a42.webp',
  '/img/jb420_wiring/v2_a5_ecm_p1_9a43.webp',
  '/img/jb420_wiring/v2_a5_ecm_p2_9a44.webp',
  '/img/jb420_wiring/v2_a5_ecm_p3_9a45.webp',
  '/img/jb420_wiring/v2_a5_ecm_p4_9a46.webp',
  '/img/jb420_wiring/v2_a5_ecm_p5_9a47.webp',
  '/img/jb420_wiring/v2_a7_icm_9a50.webp',
  '/img/jb420_wiring/v2_base_colors_9a2.webp',
  '/img/jb420_wiring/v2_base_conn_c_9a91.webp',
  '/img/jb420_wiring/v2_base_conn_e_9a93.webp',
  '/img/jb420_wiring/v2_base_conn_eng_9a13.webp',
  '/img/jb420_wiring/v2_base_fuse1_9a28.webp',
  '/img/jb420_wiring/v2_base_fuse2_9a29.webp',
  '/img/jb420_wiring/v2_base_fuse3_9a30.webp',
  '/img/jb420_wiring/v2_base_ground_9a24.webp',
  '/img/jb420_wiring/v2_base_power_9a25.webp',
  '/img/jb420_wiring/v2_base_symbols_9a3.webp'
];

// Hindari pengunduhan ganda saat aktivasi dan permintaan dari beberapa tab.
let warming;
function warmOfflineAssets() {
  if (!warming) warming = prepareAssets().finally(() => { warming = null; });
  return warming;
}

async function prepareAssets() {
  const cache = await caches.open(CACHE_NAME);
  const batchSize = 6;
  let cachedCount = 0;

  for (let i = 0; i < WARM_ASSETS.length; i += batchSize) {
    const batch = WARM_ASSETS.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (url) => {
        try {
          const hit = await cache.match(url);
          if (hit) {
            cachedCount += 1;
            return;
          }
          const resp = await fetch(new Request(url, { cache: 'reload' }));
          if (resp && resp.ok) {
            await cache.put(url, resp);
            cachedCount += 1;
          }
        } catch (_) {
          // Lewati bila sinyal terputus di tengah warm-cache; akan diulang saat online
        }
      })
    );
  }

  const coreHits = await Promise.all(CORE_ASSETS.map(url=>cache.match(url)));
  cachedCount += coreHits.filter(response=>response?.ok).length;
  const allClients = await self.clients.matchAll({ includeUncontrolled: true });
  allClients.forEach((client) => {
    client.postMessage({
      type: 'AGOS_CACHE_REPORT',
      cacheName: CACHE_NAME,
      cachedCount,
      totalAssets: WARM_ASSETS.length + CORE_ASSETS.length
    });
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith('agos-pwa-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
      await warmOfflineAssets().catch(() => {});
    })()
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (msg.type === 'WARM_OFFLINE_CACHE') {
    event.waitUntil(warmOfflineAssets().catch(() => {}));
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // /version.json wajib selalu cek server langsung agar auto-update akurat
  if (url.pathname === '/version.json') {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() => new Response('{"offline":true}', {
        // Keadaan jaringan dijawab secara eksplisit. Tidak ada versi
        // tersimpan yang dianggap sebagai versi terbaru.
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
      }))
    );
    return;
  }

  // Navigasi HTML: network-first dengan fallback cepat ke cache /index.html
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('.html')) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            cache.put(req, fresh.clone());
            return fresh;
          }
        } catch (_) {}
        const cached = await cache.match(req, { ignoreSearch: true });
        if (cached) return cached;
        return (await cache.match('/index.html')) || Response.error();
      })()
    );
    return;
  }

  // Aset statis (JS/CSS/WebP/JSON/Font): cache-first dengan pengisian latar belakang
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          cache.put(req, fresh.clone());
        }
        return fresh;
      } catch (_) {
        return new Response('', { status: 503, statusText: 'Offline' });
      }
    })()
  );
});
