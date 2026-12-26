"""PWA dalam profil uji lokal sementara. Tidak membuka riwayat atau situs pengguna."""
from test_jb420_browser import preview, diagnose
from pathlib import Path
import os

SUMMARY = "#res-customer-summary-text"
DIALOG = "#cbr-algo-info-box"
INCLUDE = "#review-include"
NOTE = "#review-evidence"
CHOICE = '[data-repair-choice="0"]'
EX = "#input-express-search"
TRAY = "#express-search-results"


def inspect_width(p, selector):
    box = p.locator(selector).bounding_box()
    assert box and box["x"] >= -1 and box["x"] + box["width"] <= p.viewport_size["width"] + 1, (selector, box)
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), selector
    assert p.locator(selector).evaluate("el => el.scrollWidth <= el.clientWidth + 2"), selector


def screen(p, name):
    if os.getenv("AGOS_REVIEW_SHOTS"):
        path = Path(os.environ["AGOS_REVIEW_SHOTS"])/name
        path.parent.mkdir(exist_ok=True, parents=True)
        p.screenshot(path=str(path))


def check_cbr(p):
    for w, light, button, tab in [(360, False, "#info-cbr-diagnosis", "diagnostic"),
                                  (390, True, "#info-cbr-cases", "database"),
                                  (1024, True, "#info-cbr-diagnosis", "diagnostic"),
                                  (1366, False, "#info-cbr-cases", "database")]:
        p.set_viewport_size({"width":w, "height":800})
        p.evaluate("""light=>{for (const cls of ['agos-light','agos-senior-text'])
                 document.documentElement.classList.toggle(cls,light)}""",light)
        p.evaluate("t=>switchTab(t)",tab)
        p.click(button)
        p.wait_for_selector(DIALOG + "[open]")
        p.wait_for_function("""()=>document.querySelector('#cbr-local-summary').innerText.includes('0 kasus mekanik · 0 terverifikasi · 14 contoh latihan')""")
        assert '34 Kasus' not in p.inner_text(DIALOG)
        inspect_width(p,DIALOG)
        screen(p, f"cbr-{w}.png")
        if light:
            p.keyboard.press("Escape")
        else:
            p.click(DIALOG+" button")
        assert not p.is_visible(DIALOG)
        assert p.locator(button).evaluate("el=>el===document.activeElement")
    p.check('#toggle-show-practice-cases')
    p.wait_for_function("()=>document.querySelectorAll('#table-all-cases tr').length===14")
    assert 'LATIHAN' in p.inner_text('#table-all-cases')
    p.click("#tab-btn-diagnostic")
    diagnose(p, "P0037")
    assert not p.is_visible("#res-score-total")
    assert not p.inner_text("#table-ranked-cases").strip()
    assert '%' not in p.inner_text("#table-system-summaries")
    print("LULUS · dua akses CBR, tema terang A+ dan gelap, 360/390/1024/1366 px, 14 latihan tanpa skor")


def check_print(p, shared):
    with p.expect_popup() as popup:
        p.locator('[onclick^="printDiagnosticWorksheet"]').evaluate('b=>b.click()')
    page = popup.value
    page.wait_for_selector('body .signature-box')
    text = page.inner_text('body')
    assert ('Usulan mekanik\n' in text or 'Usulan mekanik •' in text) == shared, text[:500]
    assert ('Belum ada usulan yang dikonfirmasi mekanik.' in text) != shared
    assert ('Catatan uji' in text) == shared
    assert ('Ganti HO2S-2' in text.split('3. STANDAR')[0]) == shared
    page.close()
    p.bring_to_front()


def check_review(p):
    p.context.grant_permissions(["clipboard-read","clipboard-write"])
    diagnose(p,"P0037 P0302")
    neutral = p.inner_text(SUMMARY)
    assert 'P0037' in neutral and 'P0302' not in neutral and 'Ganti' not in neutral
    p.locator(CHOICE).press("Space")
    assert p.inner_text(SUMMARY) == neutral and p.is_disabled(INCLUDE)
    p.fill(NOTE,"   ")
    assert p.is_disabled(INCLUDE)
    check_print(p, False)
    p.fill(NOTE,'Catatan uji <kabel> & pemeriksaan')
    assert p.inner_text(SUMMARY) == neutral
    p.check(INCLUDE)
    shared = p.inner_text(SUMMARY)
    assert "Catatan uji <kabel>" in shared and "Usulan mekanik\n• Ganti HO2S-2" in shared
    assert p.locator(SUMMARY+' *').count()==0
    p.click("[onclick='copyCustomerSummary()']")
    assert p.evaluate('navigator.clipboard.readText()').replace('\r\n', '\n') == shared
    check_print(p,True)
    p.click('[data-multidtc="P0302"]')
    assert 'P0302' in p.inner_text(SUMMARY) and 'Catatan uji' not in p.inner_text(SUMMARY)
    assert not p.is_visible('#review-panel') and not p.input_value(NOTE)
    p.click('[data-multidtc="P0037"]')
    assert p.inner_text(SUMMARY)==shared and p.is_checked(INCLUDE)
    p.fill(NOTE,"Catatan uji diedit")
    assert p.inner_text(SUMMARY)==neutral and not p.is_checked(INCLUDE)
    p.check(INCLUDE)
    p.locator('[data-repair-choice="1"]').press("Enter")
    assert not p.is_checked(INCLUDE) and p.inner_text(SUMMARY)==neutral
    p.locator('[data-repair-choice="1"]').press("Enter")
    p.locator(CHOICE).press("Enter")
    assert not p.is_visible('#review-panel') and p.inner_text(SUMMARY)==neutral
    p.click(CHOICE)
    p.check(INCLUDE)
    p.set_viewport_size({"width":360,"height":805})
    p.locator('#review-panel').scroll_into_view_if_needed()
    inspect_width(p, '#review-panel')
    inspect_width(p, SUMMARY)
    screen(p,'review-360.png')
    p.set_viewport_size({"width":1366,"height":870})
    p.evaluate("toggleModalNewCase(true,'diag')")
    for id_ in ('findings','diagnosis','action'):
        assert not p.input_value("#save-"+id_)
    assert p.input_value("#save-dtc")=="P0037, P0302"
    p.click('[aria-label="Tutup modal simpan kasus baru"]')
    diagnose(p,'P0037')
    assert not p.is_visible('#review-panel') and not p.input_value(NOTE)
    assert p.inner_text(SUMMARY)==neutral
    p.click(CHOICE)
    p.fill(NOTE,'Catatan uji sementara')
    p.check(INCLUDE)
    p.click('[onclick*="resetForm()"]')
    assert not p.input_value(NOTE) and not p.text_content(SUMMARY)
    assert not p.evaluate("JSON.stringify(localStorage).includes('Catatan uji')")
    diagnose(p,'','kipas radiator')
    assert 'P0480' not in p.inner_text(SUMMARY) and "kata kunci" in p.inner_text("#res-headline-summary")
    p.click(CHOICE)
    assert not p.is_visible('#review-panel')
    p.fill('#input-dtc','P0037')
    assert not p.is_visible('#result-container') and not p.text_content(SUMMARY)
    print('LULUS · status awal, salin aktual, cetak tanpa/dengan konfirmasi, isolasi per DTC, perubahan temuan, reset, gejala tanpa scan')


def check_search(p):
    p.click('[onclick*="resetForm()"]')
    for q in ('C1021 P0302','P0302 C1021', 'KLS-11 p030200 P0302-00 C1021 P9999'):
        p.fill(EX,q)
        assert p.locator(TRAY+' [data-wiring-code]').all_text_contents()==['P0302']
        assert 'C1021' in p.inner_text(TRAY)
        assert '8 Paket' not in p.inner_text(TRAY)
        assert p.locator(TRAY+' [data-atlas-query]').get_attribute('data-atlas-query')=='P0302'
    p.locator(TRAY+' [data-atlas-query]').click()
    assert p.input_value('#jb420-atlas-search')=='P0302'
    q='C1021/P0302-00 P9999 KLS-11 P0037 P030200'
    p.fill(EX,q)
    assert p.locator(TRAY+' [data-wiring-code]').all_text_contents()==['P0302','P0037']
    p.locator(TRAY+' button').filter(has_text='Analisa Diagnosa').click()
    p.wait_for_selector('[data-multidtc="P0037"]')
    assert p.locator('[data-multidtc]').all_text_contents()==['P0302','P0037']
    for code in ['C1021','KLS-11','P9999']:
        assert code in p.inner_text('#out-of-scope-banner') and code not in p.inner_text(SUMMARY)
    p.fill(EX, "P9999 KLS-11 C1021")
    assert not p.locator(TRAY+' [data-atlas-query], '+TRAY+' [data-wiring-code]').count()
    p.press(EX,'Enter')
    p.wait_for_selector('#result-container',state='hidden')
    assert p.is_visible('#out-of-scope-banner') and not p.text_content(SUMMARY)
    p.click('#tab-btn-manuals')
    p.fill('#bk-q',q)
    p.wait_for_selector('#bk-codes button')
    assert p.locator('#bk-codes button').all_text_contents()==['P0302','P0037']
    assert not p.is_visible('#bk-wiring')
    p.locator('#bk-codes button').filter(has_text='P0037').click()
    assert p.inner_text('#bk-wiring')=='Buka wiring P0037'
    p.click('#bk-wiring')
    assert p.input_value('#jb420-atlas-search')=='P0037'
    p.fill('#jb420-atlas-search',q)
    assert p.locator('[data-atlas-code]').all_text_contents()==['P0302','P0037']
    p.click('#tab-btn-diagnostic')
    p.click('[onclick*="resetForm()"]')
    print("LULUS · pencarian cepat, form, Pustaka, Atlas, kode arsip di awal/akhir, kode asing dan akhiran scanner")


def check_mechanic(p):
    diagnose(p,"P0037")
    p.evaluate("toggleModalNewCase(true,'diag')")
    for name,value in [('findings','Hasil ukur uji'),('diagnosis','Diagnosis uji'),('action','Tindakan uji')]:
        p.fill("#save-"+name,value)
    p.click("#form-save-case [type=submit]")
    p.wait_for_selector('#modal-new-case',state='hidden')
    p.click("#info-cbr-diagnosis")
    p.wait_for_function("()=>document.querySelector('#cbr-local-summary').innerText.includes('1 kasus mekanik · 0 terverifikasi')")
    p.keyboard.press("Escape")
    diagnose(p,"P0037")
    assert "Tindakan uji" not in p.inner_text(SUMMARY)
    assert not p.is_visible("#res-score-total")
    assert p.locator('#table-ranked-cases tr').count()==1
    assert "DRAFT" in p.inner_text("#table-ranked-cases")
    p.evaluate("""async ()=>{const [r]=await AgosDataStore.getAllCases({includePractice:false});await AgosDataStore.verifyCaseById(r.id)}""")
    p.click("#tab-btn-database")
    p.click("#info-cbr-cases")
    p.wait_for_function("()=>document.querySelector('#cbr-local-summary').innerText.includes('1 kasus mekanik · 1 terverifikasi')")
    p.keyboard.press('Escape')
    assert p.is_checked('#toggle-show-practice-cases')
    # Tangkap workbook di profil sementara. Jangan membuat berkas pengguna.
    rows=p.evaluate("""async()=>{const original=XLSX.writeFile; let out;
      XLSX.writeFile=book=>{out=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]])};
      try {await exportCasesToExcel();return out} finally {XLSX.writeFile=original}}""")
    assert len(rows)==1 and rows[0]['status_verifikasi']=='TERVERIFIKASI'
    assert p.evaluate("AgosDataStore.backup().historical_cases.length")==1
    p.reload()
    p.wait_for_function("window.AgosUpdater?.getStatus().offlineReady")
    p.click("#info-cbr-diagnosis")
    p.wait_for_function("()=>document.querySelector('#cbr-local-summary').innerText.includes('1 kasus mekanik · 1 terverifikasi')")
    print("LULUS · simpan draf sintetis, perbandingan CBR, perubahan jumlah setelah verifikasi lokal, ekspor Excel dan cadangan lokal tanpa latihan dan muat ulang")


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Jalankan tanpa opsi -O')
    with preview() as page:
        assert page.evaluate('''async () => {
          const r = await fetch('/version.json?t=offline-test', {cache:'no-store'});
          const data = await r.json();
          return r.ok && data.offline===true && !data.version && r.headers.get('Cache-Control')==='no-store';
        }''')
        check_cbr(page)
        check_review(page)
        check_search(page)
        check_mechanic(page)
