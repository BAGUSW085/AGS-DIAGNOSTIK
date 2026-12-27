"""Uji pembaruan dari folder web versi sebelumnya pada satu alamat localhost."""
import argparse
import json
import os
import shutil
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import TimeoutError as BrowserTimeout, sync_playwright
from test_jb420_browser import LocalServer, WEB, image_width


def wait_for_worker(page, expression, arg=None):
    # Evaluasi Promise sampai hasil boolean benar. Worker yang masih mengunduh
    # berkas belum siap untuk diaktifkan.
    deadline = time.monotonic() + 60
    while time.monotonic() < deadline:
        if page.evaluate(expression, arg) is True:
            return
        time.sleep(0.2)
    raise AssertionError("Perubahan status service worker tidak terdeteksi")


def main():
    if not __debug__:
        raise RuntimeError("Jalankan tanpa opsi -O")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("old_web", type=Path, help="Folder web/ dari paket M1.2 hingga M1.7")
    parser.add_argument("--tab-pertama", action="store_true", help="Uji tab saat instalasi pertama versi lama")
    args = parser.parse_args()
    old_web = args.old_web.resolve()
    old = json.loads((old_web/"version.json").read_text(encoding="utf-8"))
    new = json.loads((WEB/"version.json").read_text(encoding="utf-8"))
    assert old["version"] in {"4.0.0-m1.2","4.0.0-m1.2.1","4.0.0-m1.2.2","4.0.0-m1.3","4.0.0-m1.3.1","4.0.0-m1.4","4.0.0-m1.5","4.0.0-m1.6","4.0.0-m1.7"} and new["cache_name"] != old["cache_name"]

    class Upgrading(SimpleHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        root = old_web
        extensions_map = {**SimpleHTTPRequestHandler.extensions_map, ".webp": "image/webp",
                          ".js": "text/javascript", ".woff2": "font/woff2"}

        def __init__(self, *args, **kw):
            super().__init__(*args, directory=str(self.root), **kw)

        def copyfile(self, source, outputfile):
            shutil.copyfileobj(source, outputfile, 16384)
            outputfile.flush()

        def do_GET(self):
            self.directory = str(self.root)
            super().do_GET()

        def log_message(self, *args):
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-cache")
            super().end_headers()

    with LocalServer(("127.0.0.1", 0), Upgrading) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv("AGOS_CHROMIUM"))
        try:
            p = browser.new_page()
            p.set_default_timeout(45000)
            errors = []
            p.on("pageerror", lambda e: errors.append(str(e)))
            p.goto(f"http://127.0.0.1:{server.server_port}/")
            p.wait_for_function("window.AgosUpdater?.getStatus().offlineReady", timeout=60000)
            if not args.tab_pertama:
                p.reload()
                p.wait_for_function("window.AgosUpdater?.getStatus().offlineReady")
            assert p.evaluate("AgosUpdater.version") == old["version"]
            print("Versi awal", old["version"], "· cache lengkap")
            p.evaluate("localStorage.setItem('jb420_uji_pembaruan','tetap')")
            # Tanpa data pengguna. Tambah satu draf dan aktifkan latihan di profil uji.
            before = p.evaluate('''async () => {
                await AgosDataStore.addCase({brand:'Suzuki',model:'Grand Vitara JB420',dtc:'P0037',
                  complaint:'Kasus sintetis',inspection_findings:'Catatan sintetis',repair_action:'Pekerjaan uji',
                  final_diagnosis:'Hasil sintetis',case_code:'K-UJI-M122'});
                AgosDataStore.setPracticeVisible(true);
                return AgosDataStore.getMechanicCases();
            }''')
            assert len(before)==1
            legacy=None
            if old['version'].startswith(('4.0.0-m1.3','4.0.0-m1.4','4.0.0-m1.5','4.0.0-m1.6','4.0.0-m1.7')):
                legacy=p.evaluate('''() => {
                    const v={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
                    const s=JB420Scan.create('ECM P0123 Current; ECM P0223 Current',v,{vehicleId:'UNIT-QA'});
                    s.evidence['JB420-TP-HIGH-0']='Didukung temuan';
                    if (s.findingNotes) s.findingNotes['JB420-TP-HIGH-0']='belum diukur';
                    if (s.readings) s.readings.P0123={mode:'tp1',value:'1,25',ambient:'',unit:'V',ok:true};
                    JB420Scan.restore([s]);
                    return s;
                }''')
            Upgrading.root = WEB
            p.evaluate("AgosUpdater.checkNow()")
            # Uji klik segera pada tab pertama atau tunggu unduhan di tab yang dibuka kembali.
            if not args.tab_pertama:
                wait_for_worker(p, "async () => (await navigator.serviceWorker.getRegistration()).waiting?.state === 'installed'")
            p.get_by_role("button", name="Perbarui Sekarang").click()
            changed = "version => window.AgosUpdater?.version === version"
            try:
                p.wait_for_function(changed, arg=new["version"], timeout=15000 if args.tab_pertama else 45000)
                print("Versi berganti otomatis setelah tombol pembaruan ditekan.")
            except BrowserTimeout:
                if not args.tab_pertama:
                    raise
                wait_for_worker(p, """async key => {
                    const reg = await navigator.serviceWorker.getRegistration();
                    return !reg.waiting && reg.active?.state === 'activated' && !(await caches.has(key));
                }""", old["cache_name"])
                print("Tab pemasangan pertama masih menampilkan versi lama. Muat ulang satu kali.")
                p.reload()
                p.wait_for_function(changed, arg=new["version"])
            p.wait_for_function("AgosUpdater.getStatus().offlineReady",timeout=60000)
            keys = p.evaluate("caches.keys()")
            assert new["cache_name"] in keys and old["cache_name"] not in keys, keys
            p.context.set_offline(True)
            p.reload()
            p.wait_for_function("window.AgosUpdater?.getStatus().offlineReady")
            assert p.evaluate("localStorage.getItem('jb420_uji_pembaruan')") == "tetap"
            assert p.evaluate("AgosUpdater.version") == new["version"]
            assert p.evaluate("AgosDataStore.getMechanicCases()") == before
            assert p.evaluate("AgosDataStore.isPracticeVisible()")
            if legacy:
                assert p.evaluate("JB420Scan.records()")==[legacy]
                assert p.evaluate("JB420Scan.progress(JB420Scan.records()[0],JB420Scan.manual.rules[1]).pending")==1
                print("LULUS · scan lama utuh dan penilaian tanpa bukti spesifik masih perlu tinjauan")
            p.click("#info-cbr-diagnosis")
            p.wait_for_function("()=>document.querySelector('#cbr-local-summary').innerText.includes('1 kasus mekanik · 0 terverifikasi')")
            p.keyboard.press('Escape')
            print('LULUS · satu draf sintetis tidak berubah dan pengaturan latihan tetap aktif.')
            p.click("#tab-btn-manuals")
            p.fill("#jb420-atlas-search","P0037")
            image_width(p,"#jb420-oem-photo-img","v1_ho2s_p0037_1a59.webp")
            p.fill("#jb420-atlas-search","P1623")
            image_width(p,"#jb420-oem-photo-img","v2_a7_icm_9a50.webp")
            assert not errors, errors
            print("LULUS ·",new["version"],"· cache berganti, data penanda lokal tetap, foto P0037 dan P1623 terbuka luring")
        finally:
            browser.close()
            server.shutdown()


if __name__ == "__main__":
    main()
