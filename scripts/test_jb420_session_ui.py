"""Uji M1.7 pada profil peramban sementara. Seluruh data buatan."""
from test_jb420_browser import preview, diagnose
from test_jb420_scan_ui import fit, capture
from test_jb420_paths_ui import size, HIGH
from test_jb420_readings_ui import enter, field, card


def run(p):
    p.set_default_timeout(12500)
    diagnose(p,'ECM P0123 Current\nECM P0223 Current\nECM P0302 History','Simulasi privat')
    p.click('#mq-panel>summary')
    requests=[]
    p.on('request',lambda req:requests.append(req.url))

    def has(needle):
        p.wait_for_function("s=>document.querySelector('#mq-answer').innerText.includes(s)",arg=needle)
        return p.inner_text('#mq-answer')

    def ask(q):
        p.fill('#mq-question',q)
        p.press('#mq-question','Enter')
        p.wait_for_selector('#mq-answer h3')
        return p.inner_text('#mq-answer')

    def step(i):
        p.locator('#mq-steps button').nth(i).click()
        assert p.locator('#mq-steps button').nth(i).get_attribute('aria-current')=='step'

    def focus(code):
        assert p.input_value('#mq-code')==code
        assert p.inner_text('#mq-active')==code
        assert p.inner_text('#res-case-id')=='Ref MANUAL-'+code

    def button(text):
        p.locator('#mq-answer').get_by_role('button',name=text,exact=True).click()

    focus('P0123')
    assert 'TP SENSOR 2 VOLT' in ask('Parameter scanner apa untuk P0223?')
    focus('P0223')
    a=ask('Kalau kabel sinyalnya menuju ke mana?')
    assert 'TPS SUB' in a and 'C37-40' in a and 'TPS MAIN' not in a and 'WHT' not in a
    a=ask('Kalau yang satunya?')
    assert 'TPS MAIN' in a and 'WHT' not in a
    focus('P0123')
    assert 'TPS SUB' in ask('Kalau P0223?')
    focus('P0223')
    assert 'Kode tidak ada' in ask('Apa arti P0102?')
    focus('P0223')
    assert 'Pilih kode' in ask('Kalau kabelnya?')
    assert 'WHT' in ask('Apa hubungan antarkode?')
    assert 'Pilih kode untuk melanjutkan' in ask('Yang mana sinyalnya?')
    assert 'C37-' not in p.inner_text('#mq-answer')
    button('P0223')
    assert 'TPS MAIN' not in has('TPS SUB')
    focus('P0223')
    p.click('#mq-history summary')
    p.locator('#mq-history button',has_text='Data scanner').first.click()
    has('TP SENSOR 2 VOLT')
    assert 'Simulasi privat' not in p.inner_text('#manual-ask')
    print('LULUS · fokus P0223, pertanyaan lanjutan, kanal lain, kode asing, pilihan sesudah multi-DTC dan topik sesi')
    p.select_option('#mq-code','P0123')
    assert p.is_hidden('#mq-answer') and p.is_hidden('#mq-history')
    p.click('#mq-guide')
    assert 'P0302' in has('Prioritas setara')
    button('Lanjut ke data')
    has('0 dari 2 pembacaan')
    button('Hasil ukur P0123')
    a=card(p,'P0123')
    enter(a,'tp1','1,25','V')
    p.click('#mq-return')
    has('1 dari 2 pembacaan')
    p.click('#mq-chat')
    assert 'TP SENSOR 1 VOLT' in ask('Hasilnya bagaimana?')
    p.click('#mq-guide')
    has('1 dari 2 pembacaan')
    button('Hasil ukur P0223')
    enter(card(p,'P0223'),'tp2','1,75','V')
    p.click('#mq-return')
    has('2 dari 2 pembacaan')
    for width in [360,390,1366]:
        size(p,width,width==390)
        fit(p,'#manual-ask')
        p.locator('#manual-ask').evaluate("e=>e.scrollIntoView({block:'start'})")
        capture(p,'guide-'+str(width))
    print('LULUS · panduan, 2 hasil ukur, pergantian mode dan kembali pada 360/390/1366 px')
    p.click('#mq-chat')
    assert '0 didukung' in ask('Lanjut')
    button('Tinjau bukti P0123')
    key=HIGH+'-0'
    note='[data-evidence="'+key+'"]'
    check='[data-reviewed="'+key+'"]'
    p.select_option('[data-finding="'+key+'"]','Didukung temuan')
    p.fill(note,'belum diukur')
    assert p.is_disabled(check)
    p.fill(note,'Temuan sintetis privat di meja')
    p.check(check)
    p.click('#mq-return')
    assert 'Temuan sintetis' not in has('1 didukung')
    step(3)
    assert '1 didukung' in has('Tinjauan sementara')
    button('Simpan atau bandingkan scan')
    assert p.is_visible('#sc-store>summary') and p.is_visible('#mq-return')
    p.click('#mq-return')
    field(a,'value').fill('1,1')
    assert '1 dari 2 pembacaan' in has('0 didukung')
    assert not p.is_checked(check)
    assert not p.locator('[data-repair-choice][aria-checked=true]').count()
    assert not requests, requests
    assert p.evaluate('AgosDataStore.backup().scan_journals.length')==0
    assert 'Kalau kabel sinyalnya' not in p.evaluate('JSON.stringify(localStorage)')
    print('LULUS · bukti dan tinjauan dihitung ulang, tanpa autosimpan, pilihan tindakan otomatis atau permintaan jaringan')
    p.select_option('#sc-s-1','History')
    assert 'Kelompok yang perlu diuji' not in has('P0123 · ECM Current')
    assert p.locator('#mq-steps button').first.get_attribute('aria-current')=='step'
    p.select_option('#sc-mil','flashing')
    has('Tinjau peringatan')
    step(1)
    assert 'TP SENSOR' not in has('Tinjau peringatan')
    p.select_option('#sc-mil','off')
    p.select_option('#mq-code','P0302')
    assert 'Tidak ada reset otomatis' in has('Gunakan riwayat')
    p.click('#mq-chat')
    ask('Apa arti kode ini?')
    p.click('#mq-clear')
    assert p.is_hidden('#mq-history') and p.is_hidden('#mq-answer')
    diagnose(p,'ECM P0302 History')
    p.click('#mq-panel>summary')
    focus('P0302')
    assert not p.input_value('#mq-question') and p.is_hidden('#mq-history')
    assert 'P0123' not in ask('Lanjut')
    print('LULUS · status berubah, lampu berkedip, History, hapus sesi dan pergantian pekerjaan')


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Jalankan tanpa opsi -O')
    with preview() as page:
        run(page)
