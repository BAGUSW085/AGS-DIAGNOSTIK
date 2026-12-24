/*
 * AGOS Smart Diagnostik — Service Worker Offline-First & Auto-Update
 * ==================================================================
 * - Cache penuh app shell + mesin JS lokal saat install.
 * - Background warm-cache untuk 7 paket manual multi-model & 61 foto HD OEM WebP.
 * - `/version.json` selalu NETWORK-ONLY (tidak pernah basi).
 * - Tidak pernah menyentuh localStorage (data kasus bengkel tetap aman saat update).
 */

const CACHE_NAME = 'agos-pwa-v3.3.0-uji2.2';

const CORE_ASSETS = [
  '/js/latihan.js',
  '/js/pustaka.js', '/css/pustaka.css', '/js/pdfjs-local.js',
  '/js/pilot.js', '/css/pilot.css',
  '/',
  '/index.html',
  '/ewd_viewer.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
  '/css/app.css',
  '/css/fontawesome.min.css',
  '/css/theme.css',
  '/webfonts/fa-brands-400.woff2',
  '/webfonts/fa-regular-400.woff2',
  '/webfonts/fa-solid-900.woff2',
  '/js/embedded-data.js',
  '/js/riset.js', '/js/data-store.js',
  '/js/engine.js',
  '/js/manual-search.js',
  '/js/offline-multi-model.js',
  '/js/offline-api.js',
  '/js/jb420-wiring-atlas.js',
  '/js/jb420-cockpit-ui.js',
  '/js/xlsx.full.min.js',
  '/js/updater.js'
];

const WARM_ASSETS = [
  // 7 Paket Manual Multi-Model
  '/data/packs/suzuki_ertiga_gen1_2012_2017.js',
  '/data/packs/toyota_avanza_xenia_2004_2015.js',
  '/data/packs/toyota_corolla_camry_alphard_2004_2015.js',
  '/data/packs/toyota_fortuner_gen1_2005_2015.js',
  '/data/packs/toyota_hilux_hiace_2005_2015.js',
  '/data/packs/toyota_innova_gen1_2004_2015.js',
  '/data/packs/toyota_yaris_vios_1nzfe_2003_2016.js',
  // 61 Foto Wiring Asli OEM HD WebP (JB420 Vol 1 & Vol 2)
  '/img/jb420_wiring/v1_abs_4e4.webp',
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
  '/img/jb420_wiring/v2_a6_tcm_p1_9a48.webp',
  '/img/jb420_wiring/v2_a6_tcm_p2_9a49.webp',
  '/img/jb420_wiring/v2_a7_icm_9a50.webp',
  '/img/jb420_wiring/v2_a8_bcm_p1_9a51.webp',
  '/img/jb420_wiring/v2_a8_bcm_p2_9a52.webp',
  '/img/jb420_wiring/v2_b9_kscm_9a66.webp',
  '/img/jb420_wiring/v2_base_colors_9a2.webp',
  '/img/jb420_wiring/v2_base_conn_c_9a91.webp',
  '/img/jb420_wiring/v2_base_conn_e_9a93.webp',
  '/img/jb420_wiring/v2_base_conn_eng_9a13.webp',
  '/img/jb420_wiring/v2_base_fuse1_9a28.webp',
  '/img/jb420_wiring/v2_base_fuse2_9a29.webp',
  '/img/jb420_wiring/v2_base_fuse3_9a30.webp',
  '/img/jb420_wiring/v2_base_ground_9a24.webp',
  '/img/jb420_wiring/v2_base_power_9a25.webp',
  '/img/jb420_wiring/v2_base_symbols_9a3.webp',
  '/img/jb420_wiring/v2_e2_hvac_p1_9a83.webp',
  '/img/jb420_wiring/v2_e2_hvac_p2_9a84.webp',
  '/img/jb420_wiring/v2_f1_srs_9a85.webp',
  '/img/jb420_wiring/v2_f2_abs_p1_9a86.webp',
  '/img/jb420_wiring/v2_f2_abs_p2_9a87.webp'
];

const localOnly = ['127.0.0.1','localhost','[::1]'].includes(self.location.hostname);
const localFiles = ['/manual-lokal/indeks.js','/manual-lokal/vol1.pdf','/manual-lokal/vol2.pdf'];
let inProgress;
function warmOfflineAssets() {
  if (!inProgress) inProgress=fillOfflineCache().finally(()=>{inProgress=null});
  return inProgress;
}

async function fillOfflineCache() {
  const cache = await caches.open(CACHE_NAME);
  const batchSize = 6;
  let cachedCount = 0;

  const assets = [...new Set([...CORE_ASSETS, ...WARM_ASSETS])];
  if(localOnly){
    const index=localFiles[0];
    if(!await cache.match(index)){
      try{
        const resp=await fetch(index);
        if(resp.ok && resp.headers.get('content-type')?.includes('javascript'))await cache.put(index,resp);
      }catch{}
    }
    if(await cache.match(index))assets.push(...localFiles);
  }
  for (let i = 0; i < assets.length; i += batchSize) {
    const batch = assets.slice(i, i + batchSize);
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

  const allClients = await self.clients.matchAll({ includeUncontrolled: true });
  allClients.forEach((client) => {
    client.postMessage({
      type: 'AGOS_CACHE_REPORT',
      cacheName: CACHE_NAME,
      cachedCount,
      totalAssets: assets.length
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
        keys.filter((k) => (k.startsWith('agos-pwa-') || k.startsWith('agos-smart-diagnostik-v2.')) && k !== CACHE_NAME).map((k) => caches.delete(k))
      );
      await self.clients.claim();
      // Hangatkan aset berat (paket manual & foto OEM) di latar belakang
      await warmOfflineAssets();
    })()
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (msg.type === 'WARM_OFFLINE_CACHE') {
    event.waitUntil(warmOfflineAssets());
  } else if (msg.type === 'CLEAR_CACHE_ONLY') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.filter(k=>k.startsWith('agos-pwa-')).map((k) => caches.delete(k))))
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname==='/pengetahuan.json') return;
  // PDF pribadi dibuka langsung oleh pembaca PDF browser. Jangan timpa dengan index.html.
  if (url.pathname.startsWith('/manual-lokal/')) {
    if(localOnly && localFiles.includes(url.pathname)){
      event.respondWith(caches.open(CACHE_NAME).then(async c=>await c.match(url.pathname)||fetch(req)));
    }
    return;
  }

  // version.json selalu network-only agar deteksi update tidak pernah basi
  if (url.pathname === '/version.json') {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() => new Response('{}', { status: 503 }))
    );
    return;
  }

  // Navigasi halaman: dukungan route lama /wiring-viewer -> /ewd_viewer.html
  if (req.mode === 'navigate') {
    const targetPath = url.pathname === '/wiring-viewer' ? '/ewd_viewer.html' : url.pathname;
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached =
          (await cache.match(targetPath)) ||
          (await cache.match('/index.html')) ||
          (await cache.match('/'));
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            cache.put(targetPath, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch (_) {
          return (await cache.match('/index.html')) || new Response('Offline', { status: 503 });
        }
      })
    );
    return;
  }

  // Aset statis (CSS, JS, WebFonts, Data Packs, Foto WebP): Cache-First lalu Network
  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: false });
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.status === 200) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (_) {
        const fallback = await cache.match(url.pathname);
        if (fallback) return fallback;
        return new Response('Aset belum tersimpan untuk mode offline.', { status: 503 });
      }
    })
  );
});
