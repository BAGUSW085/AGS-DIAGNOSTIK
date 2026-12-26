"""Uji penggunaan scanner M1.5 tanpa alat fisik. Semuanya di profil sementara."""
from test_jb420_browser import preview, diagnose
from test_jb420_scan_ui import fit, capture, action
from test_jb420_paths_ui import size, sample, expand, HIGH


def card(p,code,scope='sc'):
    return p.locator(f'#{scope}-meters [data-meter="{code}"]')


def field(c,name):
    return c.locator('[data-reading="'+name+'"]')


def result(c):
    return c.locator('.sc-reading').inner_text()


def enter(c,mode,value,unit,ambient=None):
    field(c,'mode').select_option(mode)
    field(c,'value').fill(value)
    field(c,'unit').select_option(unit)
    if ambient is not None:
        field(c,'ambient').fill(ambient)
    assert 'Menunggu konfirmasi' in result(c)
    field(c,'ok').check()


def run(p):
    p.click('[aria-label="Penjelasan parameter ECT"]')
    assert 'ECT menunjukkan suhu cairan pendingin' in p.inner_text('#live-tooltip-text')
    assert 'berarti kabel' not in p.inner_text('#live-tooltip-text')
    p.click('[aria-label="Penjelasan parameter MAP"]')
    assert 'Hasil ukur scanner' in p.inner_text('#live-tooltip-text')
    assert '±' not in p.inner_text('#live-panel-bensin')
    sample(p,['P0123','P0223','P0302'])
    assert p.locator('#sc-meters .sc-meter').count()==2
    assert 'Periksa terpisah · P0302' in p.inner_text('.sc-separate')
    expand(p,HIGH)
    p.click('[data-scan-action="readings/'+HIGH+'"]')
    a,b=card(p,'P0123'),card(p,'P0223')
    assert a.is_visible() and 'Belum diukur' in result(a)
    assert 'TP SENSOR 1 VOLT' in a.inner_text() and 'TP SENSOR 2 VOLT' in b.inner_text()
    field(a,'value').fill('12V')
    assert 'Periksa angka' in result(a)
    field(a,'value').fill('1,25')
    field(a,'unit').select_option('mV')
    assert 'Satuan berbeda' in result(a) and field(a,'ok').is_disabled()
    field(a,'unit').select_option('V')
    assert 'Pastikan kondisi' in result(a)
    enter(a,'tp1','1,25','V')
    assert 'Di atas acuan' in result(a) and '0,7–1,2 V' in result(a)
    assert 'Belum dapat dinilai · P0223' in p.inner_text('#signal-'+HIGH)
    enter(b,'tp2','1.75','V')
    assert 'Dalam acuan' in result(b) and '1,6–2 V' in result(b)
    assert '2 / 2 dinilai · 1 di luar acuan' in p.inner_text('#sc-meters>summary')
    assert '0 didukung' in p.inner_text('#result-'+HIGH)
    field(b,'value').fill('2,1')
    assert not field(b,'ok').is_checked()
    field(b,'ok').check()
    assert 'Tinjau jalur bersama' in p.inner_text('#signal-'+HIGH)
    assert not p.locator('[data-repair-choice][aria-checked=true]').count()
    assert '1,25' not in p.inner_text('#res-customer-summary-text')
    for width in [1366,360,390]:
        size(p,width,width==390)
        fit(p,'#sc-meters')
        fit(p,'#scan-diagnostics')
        p.locator('#sc-meters').evaluate("e=>e.scrollIntoView({block:'start'})")
        capture(p,'ukur-'+str(width))
    print('LULUS · dua kanal, data tak lengkap, satuan salah, konfirmasi, ringkasan grup dan lebar 360/390/1366 px')
    key=HIGH+'-0'
    note='[data-evidence="'+key+'"]'
    check='[data-reviewed="'+key+'"]'
    report='#result-'+HIGH
    p.select_option('[data-finding="'+key+'"]','Didukung temuan')
    for v in ['belum diukur','-','N/A']:
        p.fill(note,v)
        assert p.is_disabled(check) and '0 didukung' in p.inner_text(report)
    p.fill(note,'Kondisi dan temuan uji buatan')
    assert '0 didukung' in p.inner_text(report)
    p.check(check)
    assert '1 didukung' in p.inner_text(report)
    p.fill(note,'Pemeriksaan uji buatan kedua')
    assert not p.is_checked(check)
    p.check(check)
    field(a,'value').fill('1,26')
    assert not p.is_checked(check) and '0 didukung' in p.inner_text(report)
    field(a,'ok').check()
    p.select_option('#sc-s-2','History')
    assert field(a,'ok').is_checked()
    p.select_option('#sc-s-1','History')
    assert not b.count() and 'Nilai ditahan' in p.inner_text('#sc-plan')
    assert not p.locator('.sc-group').count()
    p.select_option('#sc-s-1','Current')
    assert field(b,'value').input_value()=='2,1' and not field(b,'ok').is_checked()
    field(b,'ok').check()
    assert field(a,'ok').is_checked()
    print('LULUS · teks belum diukur ditahan, perubahan bukti dan status membatalkan konfirmasi yang sesuai')
    p.click('#sc-store>summary')
    p.fill('#sc-alias','UJI-SCAN-M15')
    p.click('#sc-save')
    p.click('#sc-compare')
    p.click('#sc-journal details>summary')
    assert '1,26 V' in p.inner_text('#sc-journal')
    p.check('#sc-same')
    p.fill('#sc-again','ECM P0123 Current\nECM P0223 History')
    p.click('#again-meters>summary')
    again=card(p,'P0123','again')
    assert 'Belum diukur' in result(again)
    enter(again,'tp1','1.12','V')
    fit(p,'#scan-dialog')
    action(p,'preview')
    assert '1,26 V (Di atas acuan) → 1,12 V (Dalam acuan)' in p.inner_text('#sc-diff')
    assert 'Belum dapat dibandingkan' in p.inner_text('#sc-diff')
    p.select_option('#again-s-0','History')
    assert not p.is_visible('#sc-diff button') and not again.count()
    p.select_option('#again-s-0','Current')
    p.click('#again-meters>summary')
    assert not field(again,'ok').is_checked()
    field(again,'ok').check()
    action(p,'preview')
    action(p,'saveDiff')
    assert 'Perbandingan tersimpan' in p.inner_text('#sc-journal')
    p.reload()
    p.wait_for_function('window.AgosUpdater?.getStatus().offlineReady')
    action(p,'history')
    p.select_option('#sc-select',index=1)
    assert '1,12 V (Dalam acuan)' in p.inner_text('#sc-journal')
    assert p.evaluate('AgosDataStore.backup().scan_journals.length')==2
    assert p.evaluate("JB420Scan.records().find(r=>r.caseId===r.scanId).readings.P0123.value")=='1,26'
    action(p,'close')
    print('LULUS · simpan dan bandingkan scan, penahanan History, pengukuran awal utuh setelah muat ulang luring')
    size(p,360)
    sample(p,['P0107','P0532','P1501'])
    p.click('#sc-meters>summary')
    for c,m,v,u in [('P0107','map','32','kPa'),('P0532','acOn','1400','kPa'),('P1501','loaded','37','A')]:
        enter(card(p,c),m,v,u)
    fit(p,'#sc-meters')
    assert 'Tekanan absolut refrigeran' in card(p,'P0532').inner_text()
    assert '3 / 3 dinilai' in p.inner_text('#sc-meters>summary')
    sample(p,['P0113','P0118'])
    p.click('#sc-meters>summary')
    enter(card(p,'P0113'),'iat','30','°C','25')
    assert '20–65 °C' in result(card(p,'P0113'))
    enter(card(p,'P0118'),'ect','90','°C')
    sample(p,['P0102'])
    p.click('#sc-meters>summary')
    enter(card(p,'P0102'),'mafIdle','3','g/s')
    field(card(p,'P0102'),'mode').select_option('mafRun')
    assert 'Menunggu konfirmasi' in result(card(p,'P0102'))
    sample(p,['P0302'])
    assert not p.locator('#sc-meters').count()
    diagnose(p,'ECM P0123 History\nECM P0223 History')
    assert not p.locator('#sc-meters').count()
    diagnose(p,'P0123 P0223')
    assert not p.locator('#sc-meters').count()
    print('LULUS · MAP, A/C, arus beban, IAT, ECT dan MAF. Tanpa kode layak tidak ada pembanding otomatis.')


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Jalankan tanpa opsi -O')
    with preview() as page:
        run(page)
