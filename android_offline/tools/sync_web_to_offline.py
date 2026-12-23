"""
Sinkronisasi Deterministik Web Dashboard (`backend/app/static/index.html`) ke APK Offline (`android_offline/www/index.html`)
===========================================================================================================================
Menggunakan penanda slot eksplisit (AGOS_CSS_SLOT, AGOS_VENDOR_SCRIPTS, OFFLINE_ORIENTATION_SLOT,
AGOS_OFFLINE_ENGINE_SLOT, AGOS_OFFLINE_BACK_SLOT) tanpa patching regex rapuh, sekaligus menjaga
100% paritas Zero-CDN antara Web (Vercel) dan APK Android Offline.
"""

from pathlib import Path
import re
import shutil
import sys

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
WEB_STATIC_DIR = ROOT_DIR / "backend" / "app" / "static"
WEB_HTML = WEB_STATIC_DIR / "index.html"
OFFLINE_WWW_DIR = ROOT_DIR / "android_offline" / "www"
OFFLINE_HTML = OFFLINE_WWW_DIR / "index.html"

OFFLINE_CSS_BLOCK = """  <link rel="stylesheet" href="css/app.css">
  <link rel="stylesheet" href="css/fontawesome.min.css">"""

OFFLINE_VENDOR_SCRIPTS_BLOCK = """  <script src="js/xlsx.full.min.js" defer></script>
  <script src="js/jb420-wiring-atlas.js"></script>
  <script src="js/jb420-cockpit-ui.js"></script>"""

OFFLINE_ENGINE_SCRIPTS = """  <!-- AGOS Offline Local Engine Bundle (100% Tanpa Server) -->
  <script src="js/embedded-data.js"></script>
  <script src="js/data-store.js"></script>
  <script src="js/engine.js"></script>
  <script src="js/manual-search.js"></script>
  <script src="js/offline-multi-model.js"></script>
  <script src="js/offline-api.js"></script>
  <script>
    (function () {
      const _origFetch = window.fetch ? window.fetch.bind(window) : null;
      window.fetch = function (input, init) {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        if (url.startsWith('/api/v1') || url.startsWith('/api/cases') || url === '/health' || url.endsWith('/health')) {
          return window.offlineFetch(url, init);
        }
        return _origFetch ? _origFetch(input, init) : Promise.reject(new Error('Offline mode'));
      };
    })();
  </script>"""

OFFLINE_ORIENTATION_BTN = (
    '<button type="button" id="btn-toggle-orientation" onclick="toggleAppOrientation()" '
    'class="flex items-center gap-1.5 text-xs font-semibold text-cyan-300 bg-[#080c13] '
    'hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 rounded-md shrink-0 active:scale-95 transition whitespace-nowrap" '
    'title="Putar layar Horizontal atau Vertikal" aria-label="Putar orientasi layar">'
    '<i class="fa-solid fa-mobile-screen-button rotate-90 text-cyan-300" id="icon-orientation" aria-hidden="true"></i>'
    '<span id="label-orientation" class="hidden sm:inline">Horizontal</span></button>'
)

ORIENTATION_AND_BACK_JS = """
    // ---------- TOMBOL ORIENTASI LAYAR ANDROID & HANDLER TOMBOL BACK ----------
    let isHorizontalOrientation = false;
    function syncOrientationButtonUI() {
      const isLand = window.innerWidth > window.innerHeight;
      const lbl = document.getElementById('label-orientation');
      const icon = document.getElementById('icon-orientation');
      if (isLand) {
        if (lbl) lbl.textContent = 'Vertikal';
        if (icon) icon.classList.remove('rotate-90');
      } else {
        if (lbl) lbl.textContent = 'Horizontal';
        if (icon) icon.classList.add('rotate-90');
      }
    }

    function toggleAppOrientation() {
      const targetHorizontal = !(window.innerWidth > window.innerHeight || isHorizontalOrientation);
      isHorizontalOrientation = targetHorizontal;
      const hasNative = Boolean(window.AgosNative && typeof window.AgosNative.setOrientation === 'function');
      if (targetHorizontal) {
        if (hasNative) {
          try { window.AgosNative.setOrientation('landscape'); } catch (e) {}
        } else if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {});
        }
      } else {
        if (hasNative) {
          try { window.AgosNative.setOrientation('portrait'); } catch (e) {}
        } else if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('portrait').catch(() => {});
        }
      }
      syncOrientationButtonUI();
      setTimeout(() => { renderManualComponentSimulator(); renderWiringSimulator(); }, 200);
    }

    window.addEventListener('resize', () => { syncOrientationButtonUI(); });
    window.addEventListener('orientationchange', () => { syncOrientationButtonUI(); });
    syncOrientationButtonUI();

    document.addEventListener('backbutton', (e) => {
      if (typeof closeTopmostAgosModal === 'function' && closeTopmostAgosModal()) {
        e.preventDefault();
      }
    }, false);"""


def replace_slot(html: str, start_marker: str, end_marker: str, replacement: str) -> str:
    pattern = re.escape(start_marker) + r"[\s\S]*?" + re.escape(end_marker)
    out, count = re.subn(pattern, replacement, html, count=1)
    if count != 1:
        raise RuntimeError(f"Slot wajib tidak ditemukan di index.html: {start_marker} .. {end_marker}")
    return out


def sync_static_assets() -> None:
    """Pastikan skrip JS lokal & Font Awesome identik di APK Offline."""
    js_files = ("pustaka.js", "pdfjs-local.js", "pilot.js", "jb420-wiring-atlas.js", "jb420-cockpit-ui.js", "xlsx.full.min.js")
    out_js_dir = OFFLINE_WWW_DIR / "js"
    out_js_dir.mkdir(parents=True, exist_ok=True)
    for fname in js_files:
        src = WEB_STATIC_DIR / "js" / fname
        if src.exists():
            shutil.copy2(src, out_js_dir / fname)
            print(f"[SUKSES] Sinkron JS lokal: android_offline/www/js/{fname} ({src.stat().st_size/1024:.1f} KB)")

    web_app_css = WEB_STATIC_DIR / "css" / "app.css"
    off_css_dir = OFFLINE_WWW_DIR / "css"
    off_css_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(WEB_STATIC_DIR / "css/pustaka.css", off_css_dir / "pustaka.css")
    shutil.copy2(WEB_STATIC_DIR / "css/pilot.css", off_css_dir / "pilot.css")
    if web_app_css.exists():
        shutil.copy2(web_app_css, off_css_dir / "app.css")


def sync() -> None:
    sync_static_assets()
    html = WEB_HTML.read_text(encoding="utf-8")

    # 1. Substitusi 5 slot eksplisit (zero regex patching rapuh)
    html = replace_slot(html, "<!-- AGOS_CSS_SLOT_START -->", "<!-- AGOS_CSS_SLOT_END -->", OFFLINE_CSS_BLOCK)
    html = replace_slot(html, "<!-- AGOS_VENDOR_SCRIPTS_START -->", "<!-- AGOS_VENDOR_SCRIPTS_END -->", OFFLINE_VENDOR_SCRIPTS_BLOCK)
    html = html.replace("<!-- OFFLINE_ORIENTATION_SLOT -->", OFFLINE_ORIENTATION_BTN, 1)
    html = html.replace("<!-- AGOS_OFFLINE_ENGINE_SLOT -->", OFFLINE_ENGINE_SCRIPTS, 1)
    html = html.replace("<!-- AGOS_OFFLINE_BACK_SLOT -->", ORIENTATION_AND_BACK_JS, 1)

    # 2. Normalisasi path relatif untuk file:// / Capacitor WebView
    html = html.replace('href="/static/icon-192.png"', 'href="icon-192.png"')
    html = html.replace('src="/static/icon-192.png"', 'src="icon-192.png"')
    html = html.replace('href="/wiring-viewer"', 'href="ewd_viewer.html"')
    html = html.replace('<link rel="manifest" href="/manifest.json">', '')
    html = html.replace("if ('serviceWorker' in navigator)", "if (false && 'serviceWorker' in navigator)")
    html = re.sub(r'https://api\.qrserver\.com/[^"\'`\s]+', 'icon-192.png', html)

    html = html.replace("/static/js/pilot.js", "js/pilot.js").replace("/static/css/pilot.css", "css/pilot.css")

    from mechanic import profile
    html = profile(html)
    # 3. Hard Audit 100% True Offline (gagal cepat bila ada CDN eksternal atau CSS hilang)
    errors = []
    if 'href="css/app.css"' not in html:
        errors.append('MISSING <link rel="stylesheet" href="css/app.css"> di android_offline/www/index.html')
    if 'href="css/fontawesome.min.css"' not in html:
        errors.append('MISSING <link rel="stylesheet" href="css/fontawesome.min.css"> di android_offline/www/index.html')
    for forbidden in ("cdn.tailwindcss.com", "cdnjs.cloudflare.com", "fonts.googleapis.com", "api.qrserver.com"):
        if forbidden in html:
            errors.append(f"FORBIDDEN EXTERNAL CDN TERDETEKSI di index.html offline: {forbidden}")
    if errors:
        for err in errors:
            print(f"[FATAL OFFLINE AUDIT] {err}", file=sys.stderr)
        sys.exit(1)

    OFFLINE_HTML.write_text(html, encoding="utf-8")
    print(f"[SUKSES] android_offline/www/index.html disinkronkan ({len(html)/1024:.1f} KB) · 100% ZERO-CDN TERVERIFIKASI")

    # 4. Sinkronkan ewd_viewer.html ke offline APK (path kembali ke index.html)
    web_ewd = WEB_STATIC_DIR / "ewd_viewer.html"
    off_ewd = OFFLINE_WWW_DIR / "ewd_viewer.html"
    if web_ewd.exists():
        ewd_html = web_ewd.read_text(encoding="utf-8").replace('href="/"', 'href="index.html"')
        off_ewd.write_text(ewd_html, encoding="utf-8")
        print(f"[SUKSES] android_offline/www/ewd_viewer.html disinkronkan ({len(ewd_html)/1024:.1f} KB)")


if __name__ == "__main__":
    sync()
