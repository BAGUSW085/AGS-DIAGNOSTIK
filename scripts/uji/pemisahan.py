"""Profil mekanik A, B, HP pengganti, dan web admin. Seluruh koneksi ditangani lokal."""
from pathlib import Path
import os,json,tempfile,subprocess
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[2]
web=Path(os.getenv('AGOS_WEB',ROOT/'web')); apk=ROOT/'android_offline/www'
index=json.loads((web/'pengetahuan.json').read_text())
q={'brand':'Suzuki','model':'Grand Vitara JB420','year':2008,'engine_code':'J20A','complaint':'Mesin pincang saat idle','symptom':'getar kasar','dtc':'P0302','system_category':'Pengapian','repair_action':'Tindakan uji','stft':0}
errors=[];calls=[];data=[];revision=0
def update(route):
    r=route.request;calls.append((r.url,r.method,r.post_data,r.headers))
    if r.url!='https://uji.invalid/pengetahuan.json':
        route.abort();return
    route.fulfill(json={**index,'revision':2,**bad},headers={'Access-Control-Allow-Origin':'*'})
presets=json.loads(subprocess.check_output(
    ['node','-p',"JSON.stringify(require('./web/js/latihan.js'))"],cwd=ROOT))
def hosted(route):
    global revision,data
    r=route.request;path=r.url.split('.invalid/')[1].split('?')[0]
    if path=='api/riset':
        assert r.method in ('POST','PUT')
        if r.headers.get('authorization')!='Bearer '+('T'*36):return route.fulfill(status=403,json={})
        if r.method=='PUT':
            pay=r.post_data_json
            assert pay['scope']=='research' and pay['revision']==revision
            data=pay['rows'];revision+=1
        return route.fulfill(json={'rows':data,'revision':revision,'presets':presets,'examples':json.loads((ROOT/'backend/app/db/simulation.json').read_text())})
    f=web/(path or 'index.html')
    if f.is_file():route.fulfill(path=f)
    else:route.fulfill(status=404,body='')
def setup(mobile=True):
    p=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1260,'height':900},service_workers='block')
    p.set_default_timeout(7000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',update if mobile else hosted)
    p.goto((apk/'index.html').as_uri() if mobile else 'https://admin.invalid/')
    p.wait_for_function('typeof Pilot!=="undefined"')
    return p
def add(p,val):
    return p.evaluate("v=>AgosDataStore.addCase(v)",dict(q,final_diagnosis=val))
def verify(p,c):
    p.evaluate("id=>AgosDataStore.verifyCaseById(id)",c['id'])
def hits(p,demo=False):
    return p.evaluate("async v=>(await AgosDiagnosticEngine.searchWeightedCases(v)).ranked_matches.map(x=>x.final_diagnosis)",dict(q,simulation=demo))
def restore(p,copy):
    return p.evaluate("async x=>{try{await AgosDataStore.restore(x);return true}catch(e){return false}}",copy)
with sync_playwright() as pw,tempfile.TemporaryDirectory() as tmp:
    b=pw.chromium.launch(executable_path=os.environ.get('AGOS_CHROMIUM'))
    a=setup();b2=setup()
    for p,name in [(a,'A'),(b2,'B')]:
        assert p.evaluate('AgosDataStore.getAllCases()')==[]
        row=add(p,name)
        assert hits(p)==[]
        verify(p,row)
        assert hits(p)==[name] and hits(p,True)==[]
        p.reload()
        assert hits(p)==[name]
    print('A dan B terpisah untuk P0302, draf dan simulasi tidak masuk CBR.')
    assert not calls,calls
    ev=a.evaluate;sel=a.locator
    ev("switchTab('database')");expect(sel('#db-cases-subtitle')).to_contain_text('1 kasus pribadi')
    sel('.local-note details summary').click()
    sel('#ref-origin').fill('https://uji.invalid')
    a.on('dialog',lambda d:d.accept())
    bad={}
    sel('#ref-update').click();expect(sel('#ref-info')).to_contain_text('revisi 2')
    for bad in [{'revision':3,'historical_cases':[q]},{'revision':1},{'revision':4,'rows':[]}]:
        sel('#ref-update').click()
        expect(sel('#ref-status')).to_contain_text('tetap aktif')
        assert hits(a)==['A']
        expect(sel('#ref-info')).to_contain_text('revisi 2')
    assert len(calls)==4
    for url,method,body,h in calls:
        assert method=='GET' and not body and url=='https://uji.invalid/pengetahuan.json' and not {'cookie','authorization','referer'}.intersection(h)
    if os.getenv('AGOS_SHOTS'):a.screenshot(path=os.environ['AGOS_SHOTS']+'/mekanik.png')
    print('Empat GET indeks tanpa isi kasus. Revisi lama, kosong dan paket bercampur ditolak.')
    sel('.local-note button').first.click()
    sel('#admin-pin-input').fill('1234');sel('#admin-pin-input').press('Enter')
    with a.expect_download() as info:sel('button[onclick="downloadWorkshopBackup()"]').click()
    copy=json.loads(info.value.path().read_text())
    assert copy['scope']=='mechanic' and copy['total_cases']==1 and not restore(b2,copy)
    with a.expect_download() as x:ev('exportCasesToExcel()')
    assert x.value.suggested_filename=='AGOS_PRIBADI.xlsx'
    new=setup();assert not restore(new,{**copy,'scope':'research'})
    assert not restore(new,{**copy,'historical_cases':[{**copy['historical_cases'][0],'scope':'research'}]})
    assert restore(new,copy) and hits(new)==['A']
    assert new.evaluate('AgosDataStore.backup().historical_cases[0].stft')==0
    assert not restore(new,copy)
    new.evaluate('''async v=>{
      for(const k of ['brand','model','year','dtc','complaint','symptom'])document.getElementById('input-'+k).value=v[k];
      document.getElementById('input-engine').value=v.engine_code;
      Pilot.update();await executeSearch();
    }''',q)
    expect(new.locator('#pilot-output')).to_contain_text('PDF hlm. 169')
    old=setup()
    old.evaluate("rows=>localStorage.setItem('agos_offline_added_cases_v1',JSON.stringify(rows))",[{k:v for k,v in copy['historical_cases'][0].items() if k!='scope'}])
    old.reload();assert not hits(old)
    old.evaluate('AgosDataStore.migrate()')
    assert not hits(old) and old.evaluate('AgosDataStore.backup().historical_cases[0].verification_status')=='DRAFT'
    print('Cadangan JSON dan Excel berhasil. Pemulihan ke profil kosong, pemisahan ruang dan migrasi lama lulus.')
    w=setup(False);w.evaluate("switchTab('database')")
    expect(w.locator('#riset-login')).to_be_visible()
    assert w.evaluate('AgosDataStore.getAllCases()')==[]
    w.locator('#riset-key').fill('salah');w.locator('#riset-login button').click()
    expect(w.locator('#riset-status')).to_contain_text('ditolak')
    w.locator('#riset-key').fill('T'*36);w.locator('#riset-login button').click()
    expect(w.locator('#riset-status')).to_contain_text('aktif')
    assert len(w.evaluate('AgosDataStore.getAllCases()'))==34
    w.evaluate("switchTab('diagnostic');loadSample('GV01')")
    expect(w.locator('#pilot-output')).to_contain_text('GV01')
    expect(w.locator('#hasil-akar')).to_contain_text('92.2%')
    for field,v in [('stft','8'),('ltft','5'),('rpm','710'),('o2','0.45'),('map','42'),('maf','2.9'),('ect','90')]:
        expect(w.locator('#input-'+field)).to_have_value(v)
    w.evaluate("loadSample('GV02')")
    expect(w.locator('#input-rpm')).to_have_value('0')
    w.evaluate("switchTab('database')")
    assert not restore(w,copy)
    admin=add(w,'PENELITIAN');verify(w,admin)
    assert hits(w)==['PENELITIAN'] and hits(a)==['A'] and hits(b2)==['B']
    assert len(data)==1 and data[0]['scope']=='research'
    assert w.evaluate("!JSON.stringify(localStorage).includes('PENELITIAN')")
    w.locator('#riset-logout').click();w.wait_for_load_state()
    assert w.evaluate('AgosDataStore.getAllCases()')==[]
    assert len(calls)==4
    assert not errors,errors
    print('Admin pada layanan tiruan, akses ditolak, kasus riset terisolasi, keluar sesi lulus.')
    b.close()
