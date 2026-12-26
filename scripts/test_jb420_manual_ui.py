"""Pengujian tanya manual M1.6 dengan data simulasi, tanpa pelanggan atau kendaraan."""
from test_jb420_browser import preview, diagnose
from test_jb420_scan_ui import fit, capture
from test_jb420_paths_ui import size, sample
from test_jb420_readings_ui import enter, field, card


def run(p):
    p.set_default_timeout(18000)
    diagnose(p, 'ECM P0123-00 Current\nECM P0223 Current\nECM P0302 Current', 'Keluhan privat untuk simulasi')
    assert p.is_visible('#manual-ask')
    p.click('#mq-panel>summary')
    assert p.input_value('#mq-code')=='P0123'
    trail=[]
    p.on('request',lambda r:trail.append(r.url))

    def has(needle):
        p.wait_for_function("s=>document.querySelector('#mq-answer').innerText.includes(s)",arg=needle)
        return p.inner_text('#mq-answer')

    def topic(t):
        p.click('[data-topic="'+t+'"]')
        p.wait_for_selector('#mq-answer h3')
        return p.inner_text('#mq-answer')

    def ask(q):
        p.fill('#mq-question',q)
        p.press('#mq-question','Enter')
        p.wait_for_selector('#mq-answer h3')
        return p.inner_text('#mq-answer')

    before=p.evaluate("JSON.stringify(AgosDataStore.backup().scan_journals)")
    s=topic('relation')
    assert 'WHT' in s and 'GRN' in s and 'Periksa terpisah' in s and 'P0302' in s
    assert 'Keluhan privat' not in s and '9A-47' in s and 'S5JB0A1104074' in s
    assert 'Prioritas setara' in topic('priority')
    assert 'TP SENSOR 1 VOLT' in topic('scanner')
    assert 'Di atas acuan' not in p.inner_text('#mq-answer')
    assert 'Arti kode' in topic('meaning')
    assert 'Status pemindaian' in topic('status')
    assert '1A-91' in topic('source')
    assert not trail, trail
    assert p.evaluate("JSON.stringify(AgosDataStore.backup().scan_journals)")==before
    print("LULUS · pertanyaan lokal tanpa permintaan jaringan, riwayat tetap, keluhan tidak disalin")
    for width in [360,390,1366]:
        size(p,width,width==390)
        s=ask('Jalur WHT menuju ke mana?')
        assert 'C11 pin 5' in s and 'C37-53' in s and 'C37-41' not in s
        fit(p,'#manual-ask')
        p.locator('#mq-answer').evaluate("e=>e.scrollIntoView({block:'start'})")
        capture(p,'manual-'+str(width))
        s=topic('relation')
        assert '1 pola uji' in s and 'P0302' in s
        fit(p,'#manual-ask')
    print('LULUS · rujukan, jalur WHT dan dua dugaan pada 360/390/1366 px, tema gelap dan terang A+')
    p.locator('#mq-answer button',has_text='Lihat WHT').click()
    p.wait_for_selector('.sc-sheet .sc-pane:visible')
    assert 'C37-53' in p.inner_text('.sc-target')
    p.click('.sc-sheet [data-act=close]')
    p.select_option('#sc-s-1','History')
    s=has('Hubungan ditahan')
    assert 'History' in s and 'C37-53' not in s
    p.select_option('#sc-s-1','Current')
    has('C37-53')
    topic('scanner')
    p.locator('#mq-answer button',has_text='Hasil ukur P0123').click()
    a=card(p,'P0123')
    enter(a,'tp1','1,25','V')
    assert '1,25 V' in has('Di atas acuan')
    field(a,'value').fill('1,1')
    assert '1,25 V' not in has('Menunggu konfirmasi')
    field(a,'ok').check()
    has('Dalam acuan')
    assert '1,25 V' not in p.inner_text('#res-customer-summary-text')
    assert not p.locator('[data-repair-choice][aria-checked=true]').count()
    print('LULUS · buka diagram dan hasil ukur, tanggapi status History, edit angka dan tinjau ulang')
    p.select_option('#mq-code','P0302')
    assert p.is_hidden('#mq-answer') and not p.input_value('#mq-question')
    assert 'silinder 2' in topic('meaning')
    assert '1A-111' in p.inner_text('#mq-answer') and 'TP SENSOR' not in p.inner_text('#mq-answer')
    p.click('[data-multidtc="P0223"]')
    assert p.is_hidden('#mq-answer') and p.input_value('#mq-code')=='P0223'
    assert 'TP SENSOR 2 VOLT' in topic('scanner')
    assert 'di luar cakupan' in ask('Jalur WHT untuk J24B?')
    for q in ('Kabel WHT pada Suzuki XL7?', 'Arti kode pada Grand Vitara 2,4 liter?', 'Soket untuk JB424?'):
        assert 'di luar cakupan' in ask(q) and not p.locator('#mq-answer button').count()
    assert 'Tahun kendaraan berbeda' in ask('Apa arti untuk tahun 2014?')
    assert 'Cocokkan nama parameter' in ask('Data scanner MAP?')
    assert 'Kode di luar katalog' in ask('Apa arti C1021?')
    assert 'Kode tidak ada' in ask('Arti P0102?')
    assert 'Perlu pemeriksaan' in ask('<img src=x onerror=alert(1)>')
    assert not p.locator('#mq-answer img').count()
    p.click('#mq-clear')
    assert not p.input_value('#mq-question') and p.is_hidden('#mq-answer')
    assert 'Perlu pemeriksaan' in ask('Bisa langsung ganti? UJI-PRIVAT-066')
    assert 'UJI-PRIVAT-066' not in p.evaluate('JSON.stringify(localStorage)')
    p.fill('#input-dtc','P0302')
    assert p.is_hidden('#manual-ask') and not p.input_value('#mq-question')
    diagnose(p,'','Mesin brebet')
    assert p.is_hidden('#manual-ask')
    sample(p,['P0107','P0532','P1501'])
    p.click('#mq-panel>summary')
    assert '9A-44' in topic('relation')
    assert '9A-47' not in p.inner_text('#mq-answer')
    diagnose(p,'ICM P1623 Current')
    p.click('#mq-panel>summary')
    assert '10C-19' in topic('meaning')
    assert 'Belum ada Current ECM' in topic('priority')
    assert 'belum ditelaah' in topic('wiring')
    p.reload()
    p.wait_for_function('window.AgosUpdater?.getStatus().offlineReady')
    assert p.is_hidden('#manual-ask') and not p.input_value('#mq-question')
    print('LULUS · ganti kode dari dua arah, keamanan tampilan, arsip, salah varian, gejala, ICM dan mulai ulang luring')


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Jalankan tanpa opsi -O')
    with preview() as page:
        run(page)
