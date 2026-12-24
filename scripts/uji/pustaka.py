"""Pengujian pustaka pada salinan paket pribadi, Chromium, Playwright, reportlab."""
from pathlib import Path
import os,tempfile
from reportlab.pdfgen.canvas import Canvas
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2]
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    pdf=Path(tmp)/'tambahan.pdf'
    c=Canvas(str(pdf))
    c.drawString(50,745,'UJI P0302 Teks Pustaka Mereku');c.showPage()
    c.drawString(50,745,'Halaman pengujian P9012');c.save()
    b=pw.chromium.launch(executable_path=os.environ.get('AGOS_CHROMIUM'))
    p=b.new_page(viewport={'width':1366,'height':900})
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('console',lambda x: print('console',x.text[:220]) if x.type in ('warning','error') else None)
    q=p.locator
    def shot(name):
        if os.getenv('AGOS_SHOTS'):p.screenshot(path=os.environ['AGOS_SHOTS']+'/'+name+'.png')
    def lookup(term):
        q('#bk-q').fill(term);p.wait_for_timeout(320)
    def add():
        q('#bk-new').click()
        q('#bk-file').set_input_files(pdf)
        for field,val in dict(title='Buku simulasi',brand='Mereku',model='Model Uji',variant='ABC',engine='XX',start='2010',end='2015',edition='2014').items():
            q('#bk-form [name='+field+']').fill(val)
        q('#bk-save').click()
        p.wait_for_function("!document.getElementById('bk-dialog').open||!document.getElementById('bk-save').disabled")
        print('Simpan',q('#bk-status').text_content())
    p.goto((ROOT/'web/index.html').as_uri())
    p.wait_for_timeout(400)
    q('.modebar button[onclick*=bukaPustaka]').click()
    private=(ROOT/'web/manual-lokal/indeks.js').exists()
    if private:
        expect(q('#bk-count')).to_contain_text('1.488')
        p.wait_for_timeout(500)
        shot('pustaka')
        for code,n in [('P0302',169),('C1021',640),('KLS-11',812),('P0131',152),('P0118',143),('P0335',173),('P0171',159),('P0480',191)]:
            lookup(code)
            expect(q('.bk-result').first).to_contain_text('hlm. '+str(n))
            if code=='P0302':shot('lokasi')
        print('Lokasi tujuh DTC dan alias KLS cocok')
        q('#bk-reset').click()
        q('[data-edit="0"]').click();q('#bk-toggle').click()
        lookup('P0302');expect(q('#bk-hit')).not_to_contain_text('Volume 1')
        q('#bk-reset').click();q('[data-edit="0"]').click();q('#bk-toggle').click()
    else:
        expect(q('#bk-count')).to_contain_text('0 manual')
    add()
    expect(q('#bk-list')).to_contain_text('Buku simulasi')
    add();expect(q('#bk-status')).to_contain_text('sudah ada');q('#bk-cancel').click()
    v=dict(brand='Mereku',model='Model Uji ABC',engine='XX',year='2011')
    def car(data):p.evaluate("v=>bukaPustaka('P0302',v)",data)
    car(v);expect(q('.bk-result')).to_have_count(0)
    q('#bk-reset').click();q('[data-edit]').last.click()
    q('#bk-approved').check();q('#bk-author').fill('Penelaah uji');q('#bk-save').click()
    expect(q('#bk-list')).to_contain_text('Cakupan ditinjau')
    p.reload();car(v);expect(q('.bk-result')).to_have_count(1)
    for k,x in [('brand','Suzuki'),('model','Model Uji DEF'),('engine','XY'),('year','2020')]:
        car({**v,k:x});expect(q('.bk-result')).to_have_count(0)
    print('Impor, duplikat, draf, telaah, muat ulang dan pemisahan kendaraan lulus')
    q('#bk-reset').click();lookup('P9012')
    expect(q('.bk-result').first).to_contain_text('hlm. 2')
    q('#bk-reset').click();q('[data-edit]').last.click()
    p.once('dialog',lambda d:d.accept());q('#bk-remove').click()
    expect(q('#bk-count')).to_contain_text('2 manual' if private else '0 manual')
    p.set_viewport_size(dict(width=390,height=844))
    p.evaluate("bukaPustaka()");p.wait_for_timeout(500);shot('mobile')
    assert p.evaluate('document.querySelector("#pustaka").getBoundingClientRect().right <= innerWidth')
    p.evaluate("switchTab('diagnostic');loadSample('GV01');executeSearch()")
    q('#pilot-output button:has-text("Cari P0302")').click()
    if private:expect(q('.bk-result').first).to_contain_text('hlm. 169')
    else:expect(q('#bk-note')).to_contain_text('Tidak ada halaman')
    for code,chapter,page,photo in [
        ('P0302','1A-111','169–170','v2_a3_pengapian_9a41.webp'),
        ('P0118','1A-85','143–145','v1_ect_p0116_1a81.webp')
    ]:
        unit=dict(brand='Suzuki',model='Grand Vitara JB420',engine='J20A',year=2008)
        p.evaluate("([code,unit])=>bukaPustaka(code,unit)",[code,unit])
        expect(q('#bk-location')).to_contain_text(chapter+' · PDF hlm. '+page)
        expect(q('#bk-wiring')).to_be_visible()
        q('#bk-wiring').click()
        expect(q('#jb420-cockpit-atlas')).to_be_visible()
        img=q('#jb420-oem-photo-img')
        expect(img).to_be_visible()
        p.wait_for_function("document.querySelector('#jb420-oem-photo-img')?.naturalWidth>0")
        assert img.get_attribute('src').endswith(photo)
        q('#jb420-atlas-search').fill('koil')
    car(unit)
    lookup('C1021')
    expect(q('#bk-location')).to_contain_text('4E-20')
    expect(q('#bk-wiring')).to_be_hidden()
    lookup('P9999')
    expect(q('#bk-reference')).to_be_hidden()
    for k,x in [('brand','Mereku'),('engine','XX'),('model','Test'),('model','Grand Vitara JB424'),('year',2024)]:
        car({**unit,k:x})
        expect(q('#bk-reference')).to_be_hidden()
    q('#bk-atlas').click()
    expect(q('#jb420-cockpit-atlas')).to_be_visible()
    expect(q('#bk-q')).to_have_value('')
    print('Rujukan, pindah modul, foto wiring, batas kendaraan dan navigasi atlas lulus.')
    assert not errors,errors
    print('Hapus, seluler dan pencarian dari hasil diagnosis lulus.')
    b.close()
