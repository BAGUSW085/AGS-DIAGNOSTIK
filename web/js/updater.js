/**
 * AGOS Smart Diagnostik - PWA Offline Cache & Auto-Update Manager (updater.js)
 * ============================================================================
 * Menjaga web online & cangkang APK Capacitor selalu sinkron tanpa ribet:
 * 1. Meregistrasi Service Worker `/sw.js` agar aplikasi & 50 foto OEM engine jalan 100% offline.
 * 2. Mengecek `/version.json` saat online / kembali ke aplikasi.
 * 3. Menampilkan banner pembaruan 1-ketuk ("Perbarui Sekarang") bila versi baru tersedia.
 * 4. Menjamin data kasus bengkel di localStorage/IndexedDB TIDAK PERNAH terhapus saat update.
 */
(function (global) {
  'use strict';

  const APP_VERSION = '4.0.0-m1.5';
  const STORAGE_VERSION_KEY = 'agos_installed_version_v1';
  const BANNER_ID = 'agos-update-banner';

  let _registration = null;
  let _pendingVersion = null;
  let _pendingNotes = '';
  let _isReloading = false;
  let _dismissedInSession = false;
  let _offlineReady = false;

  function isSecureOrLocalHttp() {
    const p = global.location.protocol;
    const h = global.location.hostname;
    return p === 'https:' || (p === 'http:' && (h === 'localhost' || h === '127.0.0.1'));
  }

  function isCapacitorNative() {
    return Boolean(
      global.AgosNative ||
      (global.Capacitor && typeof global.Capacitor.isNativePlatform === 'function' && global.Capacitor.isNativePlatform())
    );
  }

  function updateStatusBadge(text) {
    const el = document.getElementById('server-status-text');
    if (el && text) {
      el.textContent = text;
    }
    const st = document.getElementById('settings-status-text');
    if (st && text) {
      st.textContent = text;
    }
  }

  function showUpdateBanner(newVersion, notes) {
    if (_dismissedInSession && newVersion === _pendingVersion) return;
    _pendingVersion = newVersion || 'baru';
    _pendingNotes = notes || '';

    let banner = document.getElementById(BANNER_ID);
    if (!banner) {
      banner = document.createElement('div');
      banner.id = BANNER_ID;
      banner.setAttribute('role', 'status');
      banner.setAttribute('aria-live', 'polite');
      banner.style.cssText = [
        'position:fixed',
        'left:12px',
        'right:12px',
        'bottom:76px',
        'max-width:640px',
        'margin:0 auto',
        'z-index:9999',
        'border-radius:6px',
        'padding:12px 14px',
        'display:flex',
        'flex-wrap:wrap',
        'align-items:center',
        'justify-content:space-between',
        'gap:10px',
        'border:1px solid #f59e0b',
        'background:#151b26',
        'color:#f8fafc',
        'font-size:14px',
        'line-height:1.4'
      ].join(';');
      document.body.appendChild(banner);
    }

    const isLight = document.documentElement.classList.contains('agos-light');
    if (isLight) {
      banner.style.background = '#fffdf8';
      banner.style.color = '#1c1917';
      banner.style.borderColor = '#0f766e';
    } else {
      banner.style.background = '#151b26';
      banner.style.color = '#f8fafc';
      banner.style.borderColor = '#f59e0b';
    }

    const accentBg = isLight ? '#0f766e' : '#f59e0b';
    const accentFg = isLight ? '#ffffff' : '#0c1017';
    const secBorder = isLight ? '#d6d3cb' : '#334155';
    const secFg = isLight ? '#44403c' : '#cbd5e1';

    banner.innerHTML = '';

    const textWrap = document.createElement('div');
    textWrap.style.cssText = 'flex:1 1 220px;min-width:0;';

    const title = document.createElement('div');
    title.style.cssText = 'font-weight:700;font-size:14px;';
    title.textContent = `Pembaruan AGOS v${_pendingVersion} tersedia`;

    const sub = document.createElement('div');
    sub.style.cssText = `font-size:12px;opacity:0.85;margin-top:2px;`;
    sub.textContent = _pendingNotes
      ? `${_pendingNotes} · Data kasus lokal Anda aman.`
      : 'Ketuk Perbarui untuk memuat tampilan & data terbaru. Data kasus lokal Anda aman.';

    textWrap.appendChild(title);
    textWrap.appendChild(sub);

    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;align-items:center;gap:8px;flex-shrink:0;';

    const btnNow = document.createElement('button');
    btnNow.type = 'button';
    btnNow.textContent = 'Perbarui Sekarang';
    btnNow.style.cssText = [
      'min-height:44px',
      'padding:0 14px',
      'border-radius:4px',
      'border:none',
      `background:${accentBg}`,
      `color:${accentFg}`,
      'font-weight:700',
      'font-size:13px',
      'cursor:pointer'
    ].join(';');
    btnNow.addEventListener('click', () => {
      btnNow.disabled = true;
      btnNow.textContent = 'Memperbarui...';
      applyUpdate();
    });

    const btnLater = document.createElement('button');
    btnLater.type = 'button';
    btnLater.textContent = 'Nanti';
    btnLater.style.cssText = [
      'min-height:44px',
      'padding:0 12px',
      'border-radius:4px',
      `border:1px solid ${secBorder}`,
      'background:transparent',
      `color:${secFg}`,
      'font-weight:600',
      'font-size:13px',
      'cursor:pointer'
    ].join(';');
    btnLater.addEventListener('click', () => {
      _dismissedInSession = true;
      banner.remove();
    });

    actions.appendChild(btnNow);
    actions.appendChild(btnLater);
    banner.appendChild(textWrap);
    banner.appendChild(actions);
  }

  async function applyUpdate() {
    try {
      if (_pendingVersion) {
        global.localStorage.setItem(STORAGE_VERSION_KEY, _pendingVersion);
      }
    } catch (_) {}

    if (_registration && _registration.waiting) {
      _registration.waiting.postMessage({ type: 'SKIP_WAITING' });
      // Fallback reload bila controllerchange tidak terpicu dalam 1.5 detik
      setTimeout(() => {
        if (!_isReloading) {
          _isReloading = true;
          global.location.reload();
        }
      }, 1500);
      return;
    }

    // Pertahankan versi aktif selama pembaruan masih diunduh (tidak menghapus cache lebih awal)
    if (_registration) {
      try {
        await _registration.update();
        if (_registration.waiting) return applyUpdate();
        if (_registration.installing) {
          const worker = _registration.installing;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed') worker.postMessage({ type: 'SKIP_WAITING' });
          });
          return;
        }
        if (_registration.active) {
          _registration.active.postMessage({ type: 'WARM_OFFLINE_CACHE' });
        }
      } catch (_) {
        if (typeof global.showAgosToast === 'function') {
          global.showAgosToast('Pembaruan belum selesai. Versi tersimpan tetap digunakan.');
        }
        return;
      }
    }

    _isReloading = true;
    global.location.reload();
  }

  async function checkVersionJson(manualTrigger) {
    if (isCapacitorNative()) {
      if (manualTrigger && typeof global.showAgosToast === 'function') {
        global.showAgosToast(`AGS DIAGNOSTIK APK Offline v${APP_VERSION} aktif.`);
      }
      return { updated: false, version: APP_VERSION };
    }
    if (global.location.protocol === 'file:') {
      if (manualTrigger && typeof global.showAgosToast === 'function') {
        global.showAgosToast('Mode berkas lokal. Pembaruan otomatis aktif saat terhubung web Vercel.');
      }
      return { updated: false, version: APP_VERSION };
    }
    if (!global.navigator.onLine) {
      if (manualTrigger && typeof global.showAgosToast === 'function') {
        global.showAgosToast('Sedang offline. Hanya data yang sudah tersimpan yang dapat dibuka.');
      }
      return { updated: false, offline: true, version: APP_VERSION };
    }

    try {
      const resp = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) return { updated: false, version: APP_VERSION };
      const info = await resp.json();
      if (info.offline) {
        if (manualTrigger) global.showAgosToast?.('Server belum terjangkau. Versi lokal tetap dapat digunakan.');
        return {updated:false, offline:true, version:APP_VERSION};
      }
      const remoteVer = String(info.version || '').trim();
      if (!remoteVer) return { updated: false, version: APP_VERSION };

      if (remoteVer !== APP_VERSION) {
        if (_registration) {
          _registration.update().catch(() => {});
        }
        showUpdateBanner(remoteVer, info.notes || '');
        return { updated: true, remoteVersion: remoteVer, version: APP_VERSION };
      }

      if (manualTrigger && typeof global.showAgosToast === 'function') {
        global.showAgosToast(`AGOS sudah versi terbaru (v${APP_VERSION}).`);
      }
      return { updated: false, version: APP_VERSION };
    } catch (_) {
      return { updated: false, offline: true, version: APP_VERSION };
    }
  }

  async function registerServiceWorker() {
    if (isCapacitorNative()) {
      _offlineReady = true;
      try {
        global.localStorage.setItem(STORAGE_VERSION_KEY, APP_VERSION);
      } catch (_) {}
      updateStatusBadge(`Siap Offline · APK v${APP_VERSION}`);
      return;
    }
    if (!('serviceWorker' in global.navigator) || !isSecureOrLocalHttp()) {
      updateStatusBadge(`Mode Lokal · v${APP_VERSION}`);
      return;
    }

    try {
      global.localStorage.setItem(STORAGE_VERSION_KEY, APP_VERSION);
    } catch (_) {}

    const hadControllerAtStart = Boolean(global.navigator.serviceWorker.controller);
    global.navigator.serviceWorker.addEventListener('controllerchange', () => {
      // Hanya muat ulang otomatis saat upgrade dari versi lama ke baru, bukan saat install pertama
      if (!hadControllerAtStart || _isReloading) return;
      _isReloading = true;
      global.location.reload();
    });

    global.navigator.serviceWorker.addEventListener('message', (event) => {
      const msg = event.data || {};
      if (msg.type === 'AGOS_CACHE_REPORT' && msg.cacheName === 'agos-pwa-v' + APP_VERSION) {
        _offlineReady = msg.totalAssets > 0 && msg.cachedCount === msg.totalAssets;
        updateStatusBadge(
          _offlineReady
            ? `Siap Offline · v${APP_VERSION}`
            : `Tersimpan ${msg.cachedCount}/${msg.totalAssets} aset · Sambungkan kembali untuk melengkapi`
        );

      }
    });

    try {
      const reg = await global.navigator.serviceWorker.register('/sw.js', { scope: '/' });
      _registration = reg;

      if (reg.waiting && global.navigator.serviceWorker.controller) {
        showUpdateBanner(_pendingVersion || 'terbaru', _pendingNotes);
      }

      reg.addEventListener('updatefound', () => {
        const installing = reg.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed') {
            if (global.navigator.serviceWorker.controller) {
              checkVersionJson(false).then((res) => {
                if (!res || !res.updated) {
                  showUpdateBanner('terbaru', 'Pembaruan sistem siap diterapkan.');
                }
              });
            } else {
              if (!_offlineReady) updateStatusBadge('Menyiapkan foto dan data offline…');
            }
          }
        });
      });

      // Jika sudah aktif dan mengendalikan halaman, pastikan aset warm-cache lengkap
      if (reg.active) reg.active.postMessage({ type: 'WARM_OFFLINE_CACHE' });
    } catch (_) {
      const current = global.navigator.serviceWorker.controller;
      if (current) current.postMessage({ type: 'WARM_OFFLINE_CACHE' });
      else updateStatusBadge(`Engine Siap · v${APP_VERSION} · Cache belum terkonfirmasi`);
    }
  }

  function init() {
    registerServiceWorker();
    if (isCapacitorNative()) {
      const keepApkBadge = () => updateStatusBadge(`Siap Offline · APK v${APP_VERSION}`);
      global.addEventListener('online', keepApkBadge);
      global.addEventListener('offline', keepApkBadge);
      return;
    }
    // Cek version.json setelah UI selesai dimuat agar tidak menahan render awal
    setTimeout(() => { checkVersionJson(false); }, 2500);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && global.navigator.onLine) {
        checkVersionJson(false);
        if (_registration) _registration.update().catch(() => {});
      }
    });

    global.addEventListener('online', () => {
      updateStatusBadge('Memeriksa penyimpanan offline…');
      checkVersionJson(false);
      const active = _registration?.active || global.navigator.serviceWorker?.controller;
      if (active) active.postMessage({ type: 'WARM_OFFLINE_CACHE' });
      else registerServiceWorker();
    });

    global.addEventListener('offline', () => {
      updateStatusBadge(_offlineReady ? `Siap Offline · v${APP_VERSION}` : 'Offline · Kelengkapan foto belum terkonfirmasi');
    });
  }

  global.AgosUpdater = {
    version: APP_VERSION,
    checkNow: (manual = true) => checkVersionJson(manual),
    applyUpdate,
    getStatus: () => ({
      version: APP_VERSION,
      online: global.navigator.onLine,
      offlineReady: _offlineReady,
      pendingVersion: _pendingVersion
    })
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
