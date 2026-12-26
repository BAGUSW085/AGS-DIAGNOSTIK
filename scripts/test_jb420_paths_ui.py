"""M1.4 · profil Chromium sementara, aplikasi luring, hanya contoh uji."""
from test_jb420_browser import preview, diagnose
from test_jb420_scan_ui import fit, capture, action

SHEET = 'dialog.sc-sheet'
HIGH = 'JB420-TP-HIGH'
SUPPLY = 'JB420-MAP-AC-LOAD'
GROUND = 'JB420-MAP-IAT-ECT-AC'
CASE = ['P0123','P0223','P0302']


def sample(p, codes):
    diagnose(p, '\n'.join(f'ECM {c} Current' for c in codes))


def expand(p, group):
    p.click(f'#{group}>summary')
    assert p.is_visible(f'#{group} .sc-find')


def size(p, width, large=False):
    p.set_viewport_size({'width':width, 'height':844 if width<600 else 940})
    p.evaluate("""([light,large])=>{
       document.documentElement.classList.toggle('agos-light',light);
       document.documentElement.classList.toggle('agos-senior-text',large);
    }""", [width==390,large])


def diagram(p, key, n, label, shots=False):
    p.click(f'[data-scan-action="trace/{key}"]')
    p.wait_for_selector('.sc-sheet .sc-pane:visible')
    assert label in p.inner_text('.sc-target')
    assert p.locator('.sc-pane').evaluate('e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1')
    assert p.locator('.sc-marks circle').count()==2*(1+n)
    assert p.locator('.sc-sheet image').get_attribute('href').startswith('blob:')
    fit(p,SHEET)
    if shots:
        capture(p,'diagram-'+key.replace('/','-')+'-'+str(p.viewport_size['width']))
    if n>1:
        for i in range(n):
            p.click(f'.sc-sheet [data-end="{i}"]')
            assert p.locator('.sc-marks circle').count()==4
            assert p.get_attribute(f'.sc-sheet [data-end="{i}"]','aria-pressed')=='true'
        p.click('.sc-sheet [data-end="-1"]')
    p.click('.sc-sheet [data-act=overlay]')
    assert not p.locator('.sc-marks path').count()
    p.click('.sc-sheet [data-act=overlay]')
    assert p.locator('.sc-marks path').count()==1
    p.click('.sc-sheet [data-act=plus]')
    assert p.inner_text('.sc-zoom output')=='150%'
    assert p.locator('.sc-pane').evaluate('e=>e.scrollWidth>e.clientWidth')
    p.click('.sc-sheet [data-act=minus]')
    box=p.get_attribute('.sc-sheet svg','viewBox')
    p.click('.sc-sheet [data-act=page]')
    assert p.get_attribute('.sc-sheet svg','viewBox').startswith('0 0 ')
    p.click('.sc-sheet [data-act=page]')
    assert p.get_attribute('.sc-sheet svg','viewBox')==box
    p.keyboard.press("Escape")
    p.wait_for_selector(SHEET,state='detached')


def drawings(p):
    sample(p,CASE)
    assert '2 dari 3 kode Current ECM' in p.inner_text('.sc-overview')
    assert 'Periksa terpisah · P0302' in p.inner_text('.sc-separate')
    expand(p,HIGH)
    assert p.locator('.sc-pins>*').count()==12
    assert p.locator('.sc-pins>b').all_inner_texts()==['5','3']
    assert '1A-108' in p.inner_text('.sc-group')
    p.click('.sc-refs>summary')
    assert 'TP SENSOR 2 VOLT' in p.inner_text('.sc-refs')
    p.click('.sc-refs>summary')
    for width in [1366,360,390]:
        size(p,width,width==390)
        fit(p,'#scan-diagnostics')
        fit(p,'.sc-group')
        p.locator('.sc-group').evaluate("e=>e.scrollIntoView({block:'start'})")
        capture(p,'temuan-'+str(width))
        diagram(p,HIGH+'/0',1,'C37-53 ↔ C11 pin 5',True)
    diagram(p,HIGH+'/1',1,'C37-41 ↔ C11 pin 3',True)
    print('LULUS · P0302 terpisah, jalur TPS, sorotan, lembar penuh dan zoom pada 360/390/1366 px, mode terang dan gelap')
    size(p,1366)
    sample(p,['P0107','P0532','P1501','P0108','P0113','P0118','P0533'])
    assert '2 pola bersama · 7 dari 7' in p.inner_text('.sc-overview')
    assert not p.locator('.sc-separate').count()
    for group,n,pins,label in [(SUPPLY,3,['3','3','3'],'C37-14'),(GROUND,4,['2','5','1','1'],'C37-57')]:
        expand(p,group)
        assert p.locator('#'+group+' .sc-pins>b').all_inner_texts()==pins
        diagram(p,group+'/0',n,label,True)
        size(p,360)
        fit(p,'#'+group)
        diagram(p,group+'/0',n,label,True)
        size(p,1366)
    print('LULUS · dua kelompok terpisah, pilihan masing-masing dari 3 dan 4 cabang di 9A-44')
    sample(p,['P0222','P0122'])
    expand(p,'JB420-TP-LOW')
    diagram(p,'JB420-TP-LOW/0',1,'C37-53')
    # Simulasi penggantian isi aset. Foto berbeda tidak boleh menerima penanda.
    p.evaluate("""async()=>{const c=await caches.open('agos-pwa-v'+AgosUpdater.version);
        await c.put('/img/jb420_wiring/v2_a5_ecm_p5_9a47.webp',new Response('uji foto berbeda'));}""")
    p.click('.sc-show')
    p.wait_for_function("document.querySelector('.sc-load').innerText.includes('Sorotan tidak tersedia')")
    assert not p.is_visible('.sc-pane')
    p.click('.sc-sheet [data-act=close]')
    print('LULUS · pasangan TPS rendah dan penahanan sorotan ketika isi foto berubah')


def evidence(p):
    size(p,390,True)
    sample(p,CASE)
    expand(p,HIGH)
    first='[data-finding="'+HIGH+'-0"]'
    note='[data-evidence="'+HIGH+'-0"]'
    progress='#result-'+HIGH
    value='Uji <b>mesin</b> & "kontak" · data buatan'
    p.select_option(first,'Didukung temuan')
    assert '0 didukung' in p.inner_text(progress) and 'tanpa bukti' in p.inner_text(progress)
    check='[data-reviewed="'+HIGH+'-0"]'
    p.fill(note,'belum diukur')
    assert p.is_disabled(check) and '0 didukung' in p.inner_text(progress)
    p.fill(note,value)
    assert '0 didukung' in p.inner_text(progress)
    p.check(check)
    assert '1 didukung' in p.inner_text(progress)
    p.select_option('#sc-s-2','History')
    assert '1 didukung' in p.inner_text(progress)
    p.select_option('#sc-s-1','History')
    assert not p.locator('.sc-group').count()
    p.click('#hold-'+HIGH+'>summary')
    assert value in p.inner_text('#hold-'+HIGH)
    assert 'Periksa dahulu · P0123' in p.inner_text('#sc-plan h3')
    p.select_option('#sc-s-1','Current')
    expand(p,HIGH)
    assert p.input_value(first)=='' and p.input_value(note)==value
    p.select_option(first,'Didukung temuan')
    p.select_option('[data-finding="'+HIGH+'-1"]','Tidak didukung')
    p.fill('[data-evidence="'+HIGH+'-1"]','Sampel lain')
    assert '0 didukung' in p.inner_text(progress)
    p.check(check)
    p.check('[data-reviewed="'+HIGH+'-1"]')
    assert '1 didukung · 1 tidak didukung · 0 belum tuntas' in p.inner_text(progress)
    assert 'mesin</b>' not in p.inner_text('#res-customer-summary-text')
    assert p.locator('[data-repair-choice][aria-checked=true]').count()==0
    fit(p,'#scan-diagnostics')
    p.click('#sc-store>summary')
    p.fill('#sc-alias','UNIT-UJI')
    p.click('#sc-save')
    p.click('#sc-compare')
    p.click('#sc-journal details>summary')
    assert value in p.inner_text('#sc-journal')
    p.check('#sc-same')
    p.fill('#sc-again','ECM P0123 Current\nECM P0223 History')
    action(p,'preview')
    assert 'Pola belum lengkap' in p.inner_text('#sc-diff') and 'P0223 · History' in p.inner_text('#sc-diff')
    fit(p,'#scan-dialog')
    action(p,'saveDiff')
    p.reload()
    p.wait_for_function('window.AgosUpdater?.getStatus().offlineReady')
    action(p,'history')
    p.select_option('#sc-select',index=1)
    assert 'Pola belum lengkap' in p.inner_text('#sc-journal')
    assert p.evaluate('AgosDataStore.backup().scan_journals.length')==2
    assert p.evaluate("JB420Scan.records().find(x=>x.caseId!==x.scanId).findingNotes")=={}
    print('LULUS · bukti bersyarat, status berubah, catatan aman, privasi ringkasan, simpan, scan ulang dan buka ulang luring')


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Jalankan tanpa opsi -O')
    with preview() as page:
        drawings(page)
    with preview() as page:
        evidence(page)
