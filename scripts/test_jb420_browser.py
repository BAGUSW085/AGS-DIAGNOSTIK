"""Uji lokal PWA JB420. Python 3.9+, Playwright dan Chromium. Profil baru setiap kali."""
import json
import os
import shutil
import threading
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

WEB = Path(__file__).resolve().parents[1] / "web"
REFERENCE = {"af_c36", "ckp_3w", "coil_4w", "can_g20"}
PARTIAL = {"P0500", "P0601", "P0602", "P0607", "P1510", "P1603"}


class LocalServer(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True
    allow_reuse_address = False


class Preview(SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    disconnected = False
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webp": "image/webp",
                      ".js": "text/javascript", ".woff2": "font/woff2"}

    def __init__(self, *args, **kw):
        super().__init__(*args, directory=str(WEB), **kw)

    def copyfile(self, source, outputfile):
        shutil.copyfileobj(source, outputfile, 16384)
        outputfile.flush()

    def do_GET(self):
        if self.disconnected:
            self.close_connection = True
            return
        super().do_GET()

    def log_message(self, *args):
        pass


@contextmanager
def preview():
    with LocalServer(("127.0.0.1", 0), Preview) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("AGOS_CHROMIUM"))
        try:
            page = browser.new_page(viewport={"width": 1366, "height": 870})
            page.set_default_timeout(12000)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("response", lambda r: errors.append([r.status, r.url]) if r.status >= 400 else None)
            page.goto(f"http://127.0.0.1:{server.server_port}/", timeout=30000)
            page.wait_for_function("!!navigator.serviceWorker.controller", timeout=30000)
            page.wait_for_function("window.AgosUpdater?.getStatus().offlineReady", timeout=60000)
            cached = page.evaluate("""async () => {
              const c=await caches.open('agos-pwa-v'+AgosUpdater.version);
              return (await c.keys()).filter(r=>r.url.endsWith('.webp')).length;
            }""")
            assert cached == 50, cached
            print("Chromium", browser.version, "· 50 WebP tersimpan")
            page.context.set_offline(True)
            Preview.disconnected = True
            page.reload(wait_until="load")
            page.wait_for_selector("#btn-search")
            page.wait_for_function("window.AgosUpdater?.getStatus().offlineReady")
            yield page
            assert not errors, errors
        finally:
            browser.close()
            server.shutdown()
            Preview.disconnected = False


def diagnose(p, code, complaint="Mesin bermasalah"):
    p.fill("#input-complaint", complaint)
    p.fill("#input-dtc", code)
    p.click("#btn-search")
    p.wait_for_function("!document.querySelector('#btn-search').disabled")
    if p.is_visible("[data-diagtab=all]"):
        p.click("[data-diagtab=all]")


def image_width(p, selector, photo):
    p.wait_for_function("""([sel,name])=>{
      const img=document.querySelector(sel);
      return img && img.getClientRects().length && img.src.endsWith('/'+name)
        && img.complete && img.naturalWidth>0;
    }""", arg=[selector, photo])
    return p.locator(selector).evaluate("e=>e.naturalWidth")


def inspect_code(p, item):
    code = item["code"]
    diagnose(p, code)
    summary = p.inner_text("#res-customer-summary-text")
    assert code in summary and "Kami perlu memeriksa kendaraan" in summary
    assert not any(term in summary.lower() for term in ("ganti ", "lakukan uji jalan", "usulan mekanik", "disarankan bengkel"))
    assert p.locator('[data-repair-choice][aria-checked="true"]').count() == 0
    assert not p.is_visible('#review-panel')
    assert p.inner_text('#manual-proven-action') == 'Belum ada pilihan.'
    p.locator('[onclick="copyCustomerSummary()"]').evaluate("el=>el.click()")
    assert p.evaluate("() => navigator.clipboard.readText()").replace("\r\n", "\n") == summary
    photo = Path(item["oem_wiring_image"]).name
    width = image_width(p, "#diag-oem-wiring-img", photo)
    assert p.is_visible("#result-container")
    assert not p.is_visible("#res-score-total"), "Skor manual"
    assert "MANUAL-" not in p.inner_text("#table-ranked-cases")
    for section in ["manual-repair-options-list", "manual-repair-steps", "table-sensor-standards",
                    "table-idle-standards", "table-scanner-standards"]:
        assert p.inner_text("#"+section).strip(), section
    assert p.inner_text("#manual-cause-list").strip() or p.inner_text("#manual-cause-summary").strip()
    count = p.locator("#manual-repair-steps [data-num]").count()
    assert count > 0
    conn = item.get("connector")
    positions = p.locator("#sim-connector-svg g[data-pin-index]").count()
    assert positions == (conn["pin_count"] if conn else 0), positions
    assert p.is_visible("#sim-unverified-banner") == (not conn)
    assert p.is_visible("#sim-orientation-caution") == bool(conn)
    assert p.is_visible("#sim-connector-svg") == bool(conn)
    assert p.is_visible("#sim-wiring-svg") == bool(conn)
    ref = item["sim_circuit_key"] in REFERENCE
    pins = p.inner_text("#table-wiring-pinouts")
    if conn:
        lines = [pin for pin in conn["pins"] if not pin.get("unmapped")]
        assert p.locator("#table-wiring-pinouts tr").count() == len(lines)
        assert p.locator("#sim-connector-svg [data-unmapped]").count() == positions - len(lines)
        if ref:
            assert p.inner_text("#sim-dmm-value").strip() == "—"
            assert not p.is_visible("#sim-btn-fault-mode")
            assert p.locator("#sim-wiring-svg .probe-transition").count() == 0
            assert p.locator("#sim-step-buttons button").count() == len(lines)
        else:
            assert p.inner_text("#sim-dmm-value").strip() not in ("", "—")
    elif item["section_code"].startswith("10C-"):
        assert all(f"G24-0{i}" in pins for i in range(1, 7))
        assert p.locator("#table-wiring-pinouts tr").count() == 6
        assert photo == "v2_a7_icm_9a50.webp"
    else:
        assert code in PARTIAL
    # Layar penuh dibuka dari Diagnosa, sementara Atlas masih mengingat
    # pilihan sebelumnya. Zoom dan perubahan tema harus menjaga foto ini.
    p.locator("#diag-oem-wiring-img-wrap").evaluate("b=>b.click()")
    assert image_width(p, "#fs-jb420-photo-img", photo) == width
    p.locator('button[aria-label="Perbesar foto wiring"]').evaluate("b=>b.click()")
    assert p.inner_text("#fs-jb420-zoom-label") == "125%"
    assert image_width(p, "#fs-jb420-photo-img", photo) == width
    assert code in p.inner_text("#fs-jb420-photo-title")
    p.locator(".jb420-close").evaluate("b=>b.click()")
    p.locator("#diag-oem-wiring-card [onclick='openActiveDiagOemPhoto()']").evaluate("b=>b.click()")
    assert p.input_value("#jb420-atlas-search") == code
    assert p.input_value("#jb420-module-select") == item["atlas_module_id"]
    assert image_width(p, "#jb420-oem-photo-img", photo) == width
    p.locator("#tab-btn-diagnostic").evaluate("b=>b.click()")
    p.locator("#btn-cari-manual-dtc").evaluate("b=>b.click()")
    p.wait_for_function("c => document.querySelector('#bk-location').innerText.includes(c)", arg=code)
    link = p.inner_text("#bk-location")
    p.locator("#bk-wiring").evaluate("b=>b.click()")
    assert p.input_value("#jb420-atlas-search") == code
    assert image_width(p, "#jb420-oem-photo-img", photo) == width
    p.locator("#tab-btn-diagnostic").evaluate("b=>b.click()")
    return dict(kode=code, ringkasan=summary, salin_cocok=True, pilihan_otomatis=0, posisi=positions, referensi_saja=ref, sop=count,
                foto=photo, lebar_px=width, rujukan=link, atlas_cocok=True,
                zoom_diagnosa_cocok=True, tombol_atlas_cocok=True)


def main():
    if not __debug__:
        raise RuntimeError("Jalankan tanpa opsi -O")
    catalog = json.loads((WEB/"data/jb420_catalog.json").read_text(encoding="utf-8"))
    entries = [e for e in catalog["dtc_catalog"] if e["section_code"].startswith(("1A-", "10C-"))]
    assert len(entries) == len({e["code"] for e in entries}) == 94
    assert sum(bool(e.get("connector")) for e in entries) == 78
    assert sum(e["sim_circuit_key"] in REFERENCE for e in entries) == 21
    results = []
    errors = []
    with preview() as p:
        p.context.grant_permissions(["clipboard-read", "clipboard-write"])
        for item in entries:
            try:
                results.append(inspect_code(p, item))
            except Exception as exc:
                import traceback
                errors.append(item["code"])
                print(item["code"], traceback.format_exc()[:490], str(exc)[:180])
                p.reload()
            if len(errors) >= 3:
                break
            if (len(results)+len(errors)) % 10 == 0:
                print("Sesuai", len(results), "· gagal", len(errors))
    assert not errors, errors
    if os.getenv("AGOS_QA_JSON"):
        Path(os.environ["AGOS_QA_JSON"]).write_text(
            json.dumps(results, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print("LULUS · 94 DTC offline melalui Diagnosa, zoom 125%, Atlas Pilar 3 dan Pustaka")


if __name__ == "__main__":
    main()
