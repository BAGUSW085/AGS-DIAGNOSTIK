"""Uji M1.3 luring dengan data sintetis. Tidak ada akses mobil maupun profil bengkel."""
import os
from pathlib import Path
from test_jb420_browser import preview, diagnose

PAIR = 'ECM P0123-00 Current\nECM P0223 Current'
PANEL = '#scan-diagnostics'
DIALOG = '#scan-dialog'


def action(p, key):
    p.locator(f'[data-scan-action="{key}"]').first.evaluate("e=>e.click()")


def capture(p, label):
    if not os.getenv('AGOS_SCAN_SHOTS'):
        return
    root = Path(os.environ['AGOS_SCAN_SHOTS'])
    root.mkdir(exist_ok=True, parents=True)
    p.wait_for_timeout(400)
    p.screenshot(path=str(root/(label+'.png')))


def fit(p, selector):
    p.wait_for_selector(selector)
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert p.locator(selector).evaluate("e=>e.scrollWidth<=e.clientWidth+1")
    assert p.locator(selector).evaluate("""e=>[...e.querySelectorAll('input,select,button')]
      .filter(x=>x.getClientRects().length).every(x=>x.getBoundingClientRect().right<=innerWidth+1)""")


def crosscheck(p):
    diagnose(p, 'P0037 P0302')
    assert 'Kode didukung' in p.inner_text('#multi-dtc-switcher')
    for c in ('P0302', 'P0037', 'P0302'):
        p.click(f'[data-multidtc="{c}"]')
        assert p.inner_text('#res-case-id') == 'Ref MANUAL-'+c
        assert c in p.inner_text('#res-diagnosis-title')
        if c=='P0302':
            for sel in ('#res-customer-summary-text','#res-diagnosis-title'):
                assert 'silinder 2' in p.inner_text(sel) and 'Cylinder 1' not in p.inner_text(sel)
    diagnose(p, 'P0122 P0222')
    p.click('[data-multidtc=P0222]')
    assert p.inner_text('#res-case-id')=='Ref MANUAL-P0222'
    assert p.is_visible('#scan-tp-note')
    assert p.input_value('#sc-s-0')=='' and p.input_value('#sc-m-0')==''
    action(p,'fill')
    assert p.input_value('#sc-m-1')=='ECM'
    p.select_option('#sc-s-0','Current')
    p.select_option('#sc-s-1','Current')
    assert p.locator('.sc-group').count()==1
    p.locator('#JB420-TP-LOW summary').first.click()
    assert 'C11 pin 5' in p.inner_text('#sc-plan')
    diagnose(p,'P0302','ECM P0123 Current ECM P0223 Current')
    assert p.locator('#sc-plan .sc-group').count()==0 and p.locator('#scan-diagnostics [data-row]').count()==1
    diagnose(p,'','kipas radiator')
    assert not p.is_visible(PANEL)
    print('LULUS · referensi per tab, silinder 2, TPS, status kosong, pemisahan keluhan dan hasil scanner')


def priority(p):
    diagnose(p,'ECM P0302 Current\nECM P0171 Current\nECM P0102 Current')
    text=p.inner_text('.sc-order')
    assert text.index('P0102') < text.index('P0171') < text.index('P0302')
    assert 'P0102' in p.inner_text('#sc-plan h3')
    p.locator('#sc-plan + details>summary').click()
    p.select_option('#sc-first','P0302')
    assert 'P0102' in p.inner_text('#sc-plan h3')
    p.fill('#sc-source','Waktu peristiwa sintetis')
    assert 'P0302' in p.inner_text('#sc-plan h3')
    p.select_option('#sc-mil','flashing')
    assert p.is_visible('#sc-danger')
    p.select_option('#sc-mil','off')
    assert not p.is_visible('#sc-danger')
    diagnose(p,'ECM P0123 History\nECM P0223 History')
    assert 'Semua kode berstatus History' in p.inner_text('#sc-plan')
    assert not p.locator('.sc-group').count()
    print('LULUS · prioritas, sumber kejadian, lampu tanpa asumsi dan History saja')


def groups(p):
    diagnose(p,PAIR)
    assert p.input_value('#sc-s-0')=='Current'
    assert p.input_value('#sc-m-1')=='ECM'
    assert p.locator('[data-repair-choice][aria-checked=true]').count()==0
    p.locator('#JB420-TP-HIGH summary').first.click()
    assert p.locator('.sc-find').count()==2
    text=p.inner_text('#sc-plan')
    assert 'C37-53 ↔ C11 pin 5' in text and 'C37-41 ↔ C11 pin 3' in text
    assert 'Pola uji' in text and '1A-108' in text
    p.select_option('[data-finding="JB420-TP-HIGH-0"]','Tidak didukung')
    assert p.input_value('[data-finding="JB420-TP-HIGH-1"]')==''
    for width,light in ((1366,False),(360,False),(390,True)):
        p.set_viewport_size({'width':width,'height':860})
        p.evaluate("on=>document.documentElement.classList.toggle('agos-light',on)",light)
        fit(p,PANEL)
        p.locator('#JB420-TP-HIGH').evaluate("e=>e.scrollIntoView({block:'center'})")
        capture(p,'pola-'+str(width))
    p.set_viewport_size({'width':1366,'height':900})
    action(p,'sop/P0223')
    assert p.is_visible('#diag-sec-sop') and p.inner_text('#res-case-id')=='Ref MANUAL-P0223'
    action(p,'standar/P0123')
    assert p.is_visible('#diag-sec-standar') and p.inner_text('#res-case-id')=='Ref MANUAL-P0123'
    action(p,'wiring/P0223')
    assert p.input_value('#jb420-atlas-search')=='P0223'
    p.click('#tab-btn-diagnostic')
    p.evaluate("selectDiagResultTab('inti')")
    p.locator('[data-repair-choice="0"]').click()
    p.fill('#review-evidence','Pengukuran sintetis')
    p.check('#review-include')
    assert 'Pengukuran sintetis' in p.inner_text('#res-customer-summary-text')
    p.select_option('#sc-s-1','History')
    assert not p.is_checked('#review-include')
    assert 'Pengukuran sintetis' not in p.inner_text('#res-customer-summary-text')
    assert p.locator('.sc-group').count()==0 and 'Kaitan perlu dikonfirmasi' in p.inner_text('#sc-plan')
    assert 'P0123' in p.inner_text('#sc-plan h3')
    with p.expect_popup() as popup:
        p.locator('[onclick^="printDiagnosticWorksheet"]').evaluate('b=>b.click()')
    page=popup.value
    page.wait_for_selector('body .signature-box')
    assert 'ECM P0223 History' in page.inner_text('body')
    page.close()
    p.bring_to_front()
    action(p,'catat/P0123')
    p.fill('#scan-diagnostics [data-row="0"] [data-field="note"]','<b>Uji lokal</b>')
    p.fill('#scan-diagnostics [data-row="0"] [data-field="freezeFrame"]','Demo 0 km/jam')
    print('LULUS · dua dugaan, 360/390/1366 px, dua tema, SOP, Live Data, Wiring, konfirmasi batal, status cetak')


def compare(p):
    p.locator('#sc-store>summary').click()
    p.fill('#sc-alias','QA-01 <uji>')
    p.click('#sc-save')
    assert p.is_visible('#sc-compare')
    p.click('#sc-compare')
    fit(p,DIALOG)
    p.locator('#sc-journal details>summary').first.click()
    assert '<b>Uji lokal</b>' in p.inner_text('#sc-journal')
    assert 'Demo 0 km/jam' in p.inner_text('#sc-journal')
    p.locator('#sc-journal details>summary').first.click()
    action(p,'preview')
    assert 'Pastikan kendaraan' in p.inner_text('#sc-diff')
    p.check('#sc-same')
    p.fill('#sc-again','ECM P0123 History\nECM P0037 Pending')
    action(p,'preview')
    for label in ('Berubah status','Belum terlihat','Baru tercatat'):
        assert label in p.inner_text('#sc-diff')
    for width in (360,390):
        p.set_viewport_size({'width':width,'height':820})
        fit(p,DIALOG)
    capture(p,'perbandingan')
    action(p,'saveDiff')
    assert 'Perbandingan tersimpan' in p.inner_text('#sc-journal')
    p.check('#sc-same')
    p.check('#sc-empty')
    action(p,'preview')
    assert 'Pilih modul' in p.inner_text('#sc-diff')
    p.check('#scan-dialog [name=sc-read][value=ECM]')
    action(p,'preview')
    assert p.inner_text('#sc-diff').count('Belum terlihat')==2
    action(p,'close')
    p.set_viewport_size({'width':1366,'height':850})
    p.evaluate("toggleModalNewCase(true,'diag')")
    assert not p.is_checked('#sc-link-case')
    assert p.input_value('#save-dtc')=='P0123, P0223'
    for name,value in [('findings','Hasil uji'),('diagnosis','Diagnosis uji'),('action','Tindakan uji')]:
        p.fill('#save-'+name,value)
    p.check('#sc-link-case')
    p.fill('#save-year','2010')
    p.click('#form-save-case [type=submit]')
    assert p.is_visible('#modal-new-case')
    p.fill('#save-year','2009')
    p.click('#form-save-case [type=submit]')
    p.wait_for_selector('#modal-new-case',state='hidden')
    p.reload()
    p.wait_for_function("window.AgosUpdater?.getStatus().offlineReady")
    p.click('#tab-btn-database')
    p.click('#table-all-cases [data-journal]')
    assert 'QA-01 <uji>' in p.inner_text('#sc-journal') and 'Scan ulang tersimpan' in p.inner_text('#sc-journal')
    action(p,'close')
    assert p.evaluate("AgosDataStore.backup().scan_journals.length") == 2
    assert p.evaluate("AgosDataStore.getMechanicCases()[0].verification_status")== 'DRAFT'
    print('LULUS · scan awal dan ulang, masukan aman, tanpa kode, tautan kasus dipilih eksplisit, tolak beda tahun, muat ulang luring')


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError("Jalankan tanpa opsi -O")
    with preview() as p:
        crosscheck(p)
        priority(p)
        groups(p)
        compare(p)
    with preview() as p:
        assert p.evaluate('JB420Scan.records().length')==0
        assert not p.is_visible('#scan-log')
        print('LULUS · profil uji kedua kosong')
