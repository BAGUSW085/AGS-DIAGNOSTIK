"""Regresi khusus temuan Vercel M1.3 pada profil lokal sementara."""
from test_jb420_browser import preview, diagnose
from test_jb420_scan_ui import fit, capture


def selected(p, code):
    assert p.get_attribute(f'[data-multidtc="{code}"]','aria-selected')=='true'
    assert p.inner_text('#res-case-id')=='Ref MANUAL-'+code
    for sel in ('#res-diagnosis-title', '#manual-book-section-label','#res-customer-summary-text','#sc-context'):
        assert code in p.inner_text(sel), (code,sel,p.inner_text(sel))


def check(p):
    diagnose(p, 'ECM P0302 Current\nECM P0171 Current\nECM P0102 Current')
    selected(p,'P0102')
    assert 'Prioritas pertama' in p.inner_text('#sc-context')
    assert 'MAF' in p.inner_text('#manual-repair-steps')
    assert 'cleaner' not in p.inner_text('#manual-repair-steps').lower()
    p.click('[data-multidtc=P0302]')
    selected(p,'P0302')
    assert 'Buka P0102' in p.inner_text('#sc-context')
    p.locator('#sc-plan + details>summary').click()
    p.select_option('#sc-mil','on')
    selected(p,'P0302')
    p.click('#sc-context button')
    selected(p,'P0102')
    p.select_option('#sc-first','P0302')
    selected(p,'P0102')
    p.fill('#sc-source','Data waktu sintetis')
    selected(p,'P0302')
    p.fill('#sc-source','')
    selected(p,'P0102')
    print('LULUS · P0102 dibuka lebih dahulu, tab pembanding bertahan, tombol kembali dan bukti kronologi')
    for first,other in [('P0123','P0223'),('P0122','P0222')]:
        diagnose(p,f'ECM {first} Current\nECM {other} Current')
        selected(p,first)
        assert 'Prioritas setara' in p.inner_text('#sc-context')
        for code,pid in ((first,'TP SENSOR 1 VOLT'),(other,'TP SENSOR 2 VOLT')):
            p.click(f'[data-multidtc="{code}"]')
            selected(p,code)
            text=' '.join(p.inner_text(s) for s in ('#manual-cause-summary','#manual-cause-list',
                       '#manual-repair-options-list','#manual-repair-steps','#manual-relearn-steps'))
            assert pid in text and 'WHT' in text and 'C11 pin' in text and 'C37-' in text
            assert all(x not in text.lower() for x in ['p0507','kerak','bersihkan','relearn','gasket'])
            assert 'jika kerusakan terkonfirmasi' in text
            assert p.locator('[data-repair-choice][aria-checked=true]').count()==0
            assert pid in p.inner_text('#sc-sop-title')
            assert 'Ringkasan awal' in p.inner_text('#sc-sop-note')
        p.select_option('#sc-s-1','History')
        selected(p,first)
        assert 'Kaitan perlu dikonfirmasi' in p.inner_text('#sc-plan')
        p.click(f'[data-multidtc="{other}"]')
        selected(p,other)
        assert 'History' in p.inner_text('#sc-context') and 'Buka '+first in p.inner_text('#sc-context')
        p.select_option('#sc-s-0','History')
        assert 'Semua kode berstatus History' in p.inner_text('#sc-plan')
        assert not p.is_visible('#sc-context button')
        assert 'Riwayat gangguan' in p.inner_text('#sc-context')
        p.select_option('#sc-s-0','Current')
        selected(p,first)
        p.click(f'[data-multidtc="{other}"]')
        for width in (360,390,1366):
            p.set_viewport_size({'width':width,'height':830})
            fit(p,'#sc-context')
            p.locator('#multi-dtc-switcher').evaluate("e=>e.scrollIntoView({block:'start'})")
            if first=='P0123':
                capture(p,'tab-'+str(width))
    print('LULUS · 4 DTC TPS, jalur, isi B.1, B.2, SOP, History kembali ke Current, 360/390/1366 px')
    diagnose(p,'P0037 P0302')
    selected(p,'P0037')
    assert 'Baca ulang label asli' not in p.inner_text('#scan-diagnostics')
    assert not p.is_visible('#sc-context button')
    p.click('[data-multidtc=P0302]')
    selected(p,'P0302')
    assert 'silinder 2' in p.inner_text('#res-customer-summary-text')
    diagnose(p,'','kipas radiator')
    assert not p.is_visible('#sc-context')
    print('LULUS · kode tanpa label belum dianggap Current, P0302 silinder 2, tidak ada sisa status di pencarian gejala')


if __name__=='__main__':
    if not __debug__:
        raise RuntimeError('Jalankan tanpa opsi -O')
    with preview() as p:
        check(p)
