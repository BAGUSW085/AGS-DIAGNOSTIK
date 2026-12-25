"""Regresi pergantian diagnosis, interaksi HP dan unduhan foto terputus."""
import os
import threading
from http.server import ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from test_jb420_browser import LocalServer, Preview, preview, diagnose, image_width


def partial_cache():
    class MissingPhoto(Preview):
        missing = True

        def do_GET(self):
            if self.missing and self.path.endswith("v2_a3_pengapian_9a41.webp"):
                return self.send_error(503)
            super().do_GET()

    with LocalServer(("127.0.0.1", 0), MissingPhoto) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("AGOS_CHROMIUM"))
        try:
            p = browser.new_page()
            p.set_default_timeout(30000)
            p.goto(f"http://127.0.0.1:{server.server_port}/")
            p.wait_for_function("document.querySelector('#server-status-text').innerText.includes('Tersimpan')")
            assert not p.evaluate("AgosUpdater.getStatus().offlineReady")
            print("Terputus", p.inner_text("#server-status-text"))
            p.context.set_offline(True)
            diagnose(p, "P0302")
            p.wait_for_function("document.querySelector('#diag-oem-wiring-fallback').innerText.includes('belum tersedia')")
            assert not p.is_visible("#diag-oem-wiring-img")
            p.locator("#sim-btn-oem-photo").evaluate("b=>b.click()")
            p.wait_for_selector("#jb420-photo-missing")
            assert not p.is_visible("#jb420-oem-photo-img")
            assert p.is_disabled('#jb420-stage-host button[onclick="openJb420PhotoFullscreen()"]')
            p.fill("#jb420-atlas-search","P1623")
            assert image_width(p, "#jb420-oem-photo-img", "v2_a7_icm_9a50.webp") > 0
            assert not p.is_visible("#jb420-photo-missing")
            MissingPhoto.missing = False
            p.context.set_offline(False)
            p.wait_for_function("AgosUpdater.getStatus().offlineReady")
            p.context.set_offline(True)
            p.reload()
            diagnose(p, "P0302")
            assert image_width(p, "#diag-oem-wiring-img", "v2_a3_pengapian_9a41.webp") > 0
            p.locator("#sim-btn-oem-photo").evaluate("b=>b.click()")
            assert image_width(p, "#jb420-oem-photo-img", "v2_a3_pengapian_9a41.webp") > 0
            print("LULUS · pemulihan foto yang gagal di Diagnosa dan Atlas, dibuka ulang luring")
        finally:
            browser.close()
            server.shutdown()


def check_interactions(p):
    assert p.evaluate("""() => {
      const c = structuredClone(JB420Ref.entry('P0030').connector);
      if (!JB420Ref.valid(c)) return false;
      c.pins[0].pin=2;
      if (JB420Ref.valid(c)) return false;
      c.pins.pop();
      return !JB420Ref.valid(c);
    }""")
    diagnose(p, "P0302 P0118")
    step = p.locator("#manual-repair-steps [data-num]").first
    for code, checked in [("P0302", False), ("P0118", False), ("P0302", True)]:
        p.click(f"[data-multidtc={code}]")
        assert (step.get_attribute("data-done") == "1") == checked
        if code == "P0302" and not checked:
            step.click()
            assert step.get_attribute("data-done") == "1"
    p.click('[onclick*="resetForm()"]')
    diagnose(p, "P0302")
    assert step.get_attribute("data-done") != "1"
    print("LULUS · SOP terpisah dan reset kendaraan")
    for width, cyl in [(360, 1), (390, 2), (1024, 3), (1366, 4)]:
        p.set_viewport_size({"width":width, "height":800})
        p.locator("#sim-cyl-switcher button").nth(cyl-1).click()
        trigger = f"C37-{22-cyl}"
        assert trigger in p.inner_text("#table-wiring-pinouts")
        assert "GND BLOK (Pin 2)" in p.inner_text("#table-wiring-pinouts")
        assert "Massa koil • pin 2" in p.inner_text("#table-sensor-standards")
        assert trigger in p.locator("#sim-wiring-svg").text_content()
        p.click("#btn-zoom-sim-connector-fs")
        assert trigger in p.inner_text("#modal-svg-zoom-legend")
        assert p.evaluate("""() => {
          const el=document.querySelector('#modal-svg-zoom-host svg');
          const r=el.getBoundingClientRect();
          return r.left>=-1 && r.right<=innerWidth+1 && document.documentElement.scrollWidth<=innerWidth;
        }"""), width
        p.click("#modal-svg-zoom button[onclick*=closeAgosSvgZoomModal]")
        assert not p.is_visible("#modal-svg-zoom")
    print("LULUS · empat koil, tabel, skema, zoom dan tutup di empat lebar layar")
    diagnose(p, "P1623")
    assert not p.is_visible("#sim-cyl-switcher")
    assert not p.is_visible("#sim-connector-svg")
    assert p.locator("#sim-cyl-switcher button").count() == 0
    for code in ("C1021", "B1013", "P0751", "KLS-11"):
        diagnose(p, code)
        assert not p.is_visible("#result-container")
        assert p.is_visible("#out-of-scope-banner")
    diagnose(p, "P9999")
    assert not p.is_visible("#sim-connector-svg")
    diagnose(p, "", "mesin tidak mau hidup")
    flow = p.inner_text("#no-start-flow-card")
    order = [flow.index(k) for k in ("Cek Immobilizer", "Cek Suplai", "Cek Pompa", "Cek Sensor CKP", "Cek Pengapian")]
    assert order == sorted(order)
    assert not p.is_visible("#sim-connector-svg")
    assert p.locator("#no-start-flow-card button:text-is('Wiring')").count() == 5
    print("LULUS · tanpa sisa koil, kode arsip, kode asing dan urutan lima langkah")


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Jalankan tanpa opsi -O")
    partial_cache()
    with preview() as page:
        check_interactions(page)
