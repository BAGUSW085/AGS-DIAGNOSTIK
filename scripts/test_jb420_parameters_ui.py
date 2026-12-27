"""M1.7.1 · Tanya Manual luring. Reproduksi kasus kanal tertukar di M1.7."""
from test_jb420_browser import preview, diagnose
from test_jb420_scan_ui import fit, capture
from test_jb420_paths_ui import size
from test_jb420_readings_ui import enter, card


def run(p):
    def start(data):
        diagnose(p, data, 'Simulasi privat')
        p.click('#mq-panel>summary')

    def has(needle):
        p.wait_for_function("t=>document.querySelector('#mq-answer').innerText.includes(t)",arg=needle)
        return p.inner_text('#mq-answer')

    def ask(q):
        p.fill('#mq-question',q)
        p.press('#mq-question','Enter')
        p.wait_for_selector('#mq-answer h3')
        return p.inner_text('#mq-answer')

    def focus(code):
        assert p.input_value('#mq-code')==code
        assert p.inner_text('#mq-active')==code
        assert p.inner_text('#res-case-id')=='Ref MANUAL-'+code

    start('ECM P0123 Current\nECM P0223 Current\nECM P0302 History')
    trail=[]
    p.on('request',lambda r:trail.append(r.url))
    focus('P0123')
    ref='Berapa standar TP SENSOR 2 VOLT di scanner?'
    scanner='Data scanner untuk TP SENSOR 2 yang mana?'
    wiring='Jalur sinyal TPS SUB ke mana?'
    for width,q in [(360,ref),(390,scanner),(1366,wiring)]:
        size(p,width,width==390)
        p.select_option('#mq-code','P0123')
        focus('P0123')
        a=ask(q)
        focus('P0223')
        assert 'TP SENSOR 2 VOLT' in a and 'TP SENSOR 1' not in a and 'TPS MAIN' not in a
        assert 'Simulasi privat' not in a
        if q==wiring:
            assert 'TPS SUB' in a and 'C37-40' in a and 'C37-54' not in a
        else:
            assert 'Belum diukur' in a and '1A-36' in a
        if q==ref:
            assert 'Acuan scanner' in a and 'belum ada hasil ukur' in a
        fit(p,'#manual-ask')
        p.locator('#mq-answer').evaluate("e=>e.scrollIntoView({block:'start'})")
        capture(p,'parameter-'+str(width))
    assert 'TPS MAIN' in ask('Kalau yang satu lagi?')
    focus('P0123')
    assert 'TPS SUB' in ask('Jalur sinyal TPS SUB ke mana?')
    assert 'TPS SUB' in ask('Kalau kabel sinyalnya menuju ke mana?')
    focus('P0223')
    print('LULUS · 3 pertanyaan dari M1.7, pilihan dan tab hasil sinkron, dua arah dan pertanyaan lanjutan.')
    for bad in ['Sinyal TPS SUB P0123','TP SENSOR 2 VOLT di soket','TP2 1,8 V','TPS 3','TPS SUB J24B']:
        a=ask(bad)
        assert 'C37-' not in a and 'Rujukan ·' not in a and not p.locator('#mq-answer button').count()
        focus('P0223')
    ask(ref)
    p.locator('#mq-answer button',has_text='Hasil ukur P0223').click()
    enter(card(p,'P0223'),'tp2','1,75','V')
    p.click('#mq-return')
    assert '1,75 V' in has('Dalam acuan')
    assert 'belum ada hasil ukur' not in p.inner_text('#mq-answer')
    assert '1,75 V' not in ask('Data scanner TP SENSOR 1 VOLT?')
    focus('P0123')
    assert not p.locator('[data-repair-choice][aria-checked=true]').count()
    assert not trail, trail
    print('LULUS · acuan dan hasil ukur dipisahkan, permintaan yang bertentangan ditahan, tanpa perubahan tindakan atau akses jaringan.')
    start('ECM P0123 Current\nECM P0222 History\nECM P0223 Current\nECM P0302 History')
    for width in [360,390,1366]:
        size(p,width,width==390)
        a=ask(scanner)
        assert 'Pilih kode' in a and 'P0222' in a and 'P0223' in a
        assert 'History' in a and 'Current' in a and 'P0123' not in a and 'P0302' not in a
        assert p.locator('#mq-answer button').count()==2
        assert 'Rujukan ·' not in a
        focus('P0123')
        fit(p,'#manual-ask')
        p.locator('#mq-answer').evaluate("e=>e.scrollIntoView({block:'start'})")
        capture(p,'pilih-'+str(width))
    p.locator('#mq-answer button',has_text='P0222').click()
    assert 'History' in has('Rujukan saja')
    focus('P0222')
    assert not p.locator('#mq-answer button',has_text='Hasil ukur').count()
    ask(ref)
    p.locator('#mq-answer button',has_text='P0223').click()
    has('Acuan scanner')
    focus('P0223')
    p.select_option('#sc-s-2','History')
    # P0123 menjadi satu-satunya prioritas Current. Hasil lama tidak boleh
    # menetap saat aplikasi kembali ke kode ini.
    focus('P0123')
    assert p.is_hidden('#mq-answer') and not p.input_value('#mq-question')
    assert 'Rujukan saja' in ask(ref+' P0223')
    focus('P0223')
    assert 'Ditahan' in p.inner_text('#mq-answer')
    assert 'Acuan scanner ·' not in p.inner_text('#mq-answer')
    assert p.evaluate('AgosDataStore.backup().scan_journals.length')==0
    assert 'Berapa standar TP SENSOR' not in p.evaluate('JSON.stringify(localStorage)')
    print('LULUS · pilihan dua DTC dengan status, layar 360/390/1366 px, perubahan Current ke History dan riwayat lokal utuh.')


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Jalankan tanpa opsi -O')
    with preview() as page:
        run(page)
