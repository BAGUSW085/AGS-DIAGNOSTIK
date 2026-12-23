"""Uji PWA di Chromium lokal. Perlu playwright dan Chromium."""
import os, threading, http.server as hs
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[2]

class Handler(hs.SimpleHTTPRequestHandler):
    hold=True

    def __init__(self,*a,**kw):
        super().__init__(*a,directory=str(ROOT/'web'),**kw)

    def do_GET(self):
        if self.hold and self.path.endswith('v2_f2_abs_p1_9a86.webp'):
            return self.send_error(503)
        super().do_GET()

    def log_message(self,*a):
        pass

def check(server):
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=os.environ.get('AGOS_CHROMIUM'))
        p=b.new_page(viewport={'width':360,'height':800})
        p.set_default_timeout(12000)
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
        p.wait_for_function('!!navigator.serviceWorker.controller')
        p.wait_for_function("document.getElementById('server-status-text').textContent.includes('Tersimpan ')")
        assert not p.evaluate('AgosUpdater.getStatus().offlineReady')
        print('Satu aset tertunda',p.locator('#server-status-text').text_content())
        Handler.hold=False
        p.evaluate("navigator.serviceWorker.controller.postMessage({type:'WARM_OFFLINE_CACHE'})")
        p.wait_for_function("AgosUpdater.getStatus().offlineReady")
        p.context.set_offline(True)
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function("AgosUpdater.getStatus().offlineReady")
        if (ROOT/'web/manual-lokal/indeks.js').exists():
            p.wait_for_function("document.querySelector('#bk-count').textContent.includes('1.488')")
            for n in (1,2):
                payload=p.evaluate('''async n=>{
                  const res=await fetch('/manual-lokal/vol'+n+'.pdf');
                  return [res.status, (await res.arrayBuffer()).byteLength];
                }''',n)
                assert payload==[200,(ROOT/f'web/manual-lokal/vol{n}.pdf').stat().st_size],payload
            print('Dua PDF dan indeks tersedia saat jaringan diputus.')
        assert p.locator('#modal-settings').is_hidden()
        p.locator('summary').first.click()
        p.locator("button[onclick*=GV01]").first.click()
        p.locator('#pilot-output').wait_for()
        assert "GV01" in p.locator('#pilot-output').inner_text()
        assert not p.locator('#pilot-save').count()
        for code in ['P0302','P0171','P0335','P0131','P0480','C1021','P0118']:
            p.locator('#input-dtc').fill(code)
            p.locator('#btn-search').click()
            assert code in p.locator('#pilot-guide').inner_text()
            p.locator('#pilot-atlas').click()
            p.wait_for_function('document.querySelector("dialog.picture img")?.naturalWidth>0')
            print(code,p.evaluate("document.querySelector('dialog.picture img').src.split('/').pop()"))
            p.locator('dialog.picture form button').click()
        p.locator('#pid-condition').fill('Catatan uji')
        p.locator('#input-dtc').fill('P0302, P0171')
        assert p.locator('#pid-condition').input_value()=='Catatan uji'
        assert all(c in p.locator('#pilot-guide').inner_text() for c in ('P0302','P0171'))
        assert p.locator('#pilot-output').is_hidden()
        p.locator('#pilot-demo').uncheck()
        assert p.evaluate('!Pilot.demo()&&!document.getElementById("input-dtc").value')
        assert 'belum diisi' in p.locator('#km-formatted-badge').inner_text()
        p.locator("button[onclick*=GV01]").first.click()
        p.locator('#pilot-output').wait_for()
        p.locator('#btn-km-up').click()
        assert p.locator('#pilot-output').is_hidden()
        assert not errors, errors
        b.close()
        print('Lulus. Pemulihan cache, tujuh gambar tanpa jaringan, multi-DTC dan reset.')

if __name__=='__main__':
    with hs.ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        try:
            check(server)
        finally:
            server.shutdown()
