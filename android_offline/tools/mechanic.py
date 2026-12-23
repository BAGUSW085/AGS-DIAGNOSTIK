"""Terapkan profil mekanik setiap kali antarmuka Android dibentuk."""
import re
def profile(html):
    def block(start,end,replacement):
        nonlocal html
        i=html.index(start); j=html.index(end,i)
        html=html[:i]+replacement+html[j:]
    block('<!-- COLLAPSIBLE QUICK SAMPLE PICKER','<!-- EXPRESS SEARCH:', '')
    block('const SAMPLE_CASES = {','// STEPPER KILOMETER','const SAMPLE_CASES = {};\n    ')
    html=html.replace('/static/js/pustaka.js','js/pustaka.js').replace('/static/css/pustaka.css','css/pustaka.css')
    html=html.replace('</head>','''<script defer src="js/referensi-awal.js"></script>
<script defer src="js/pribadi.js"></script>
<style>
#case-migrate[hidden]{display:none!important}
.local-note{border-left:4px solid #14b8a6}
.local-note summary{text-decoration:none;font-weight:bold}
.local-note button{margin:6px 0}
.local-note .pilot-tag{display:flex;gap:9px;align-items:center}
.local-note details{margin-top:10px;border-top:1px solid #64748b55;padding-top:10px}
</style></head>''',1)
    html=html.replace('<label><input id="pilot-demo" type="checkbox">Mode simulasi</label>','<input id="pilot-demo" type="checkbox" hidden disabled style="display:none">')
    html=html.replace('Mode simulasi menggunakan 34 contoh. Mode bengkel hanya membandingkan kasus terverifikasi.','Hanya kasus pribadi terverifikasi dari HP ini yang digunakan sebagai pembanding.')
    html=html.replace('2. Data Kasus Kemiripan (CBR)','2. Kasus saya').replace('2. Data Kasus','2. Kasus saya').replace('Database Kasus Kerusakan Mobil (DATA_KASUS)','Riwayat perbaikan saya').replace('Memuat contoh simulasi dan riwayat bengkel…','Membaca data di HP ini…')
    html=html.replace('Kasus K001','Kasus pribadi').replace('Bengkel Umum Multi-Merek','Model lainnya')
    html=re.sub(r'subEl.textContent = `\$\{allCasesCache.length\} kasus .*?;','subEl.textContent = `${allCasesCache.length} kasus pribadi · ${verCnt} terverifikasi · ${allCasesCache.length-verCnt} draf`;',html)
    html=html.replace('id="tab-content-database" class="tab-pane space-y-5 hidden">','''id="tab-content-database" class="tab-pane space-y-5 hidden">
      <section class="pilot local-note">
        <div class="pilot-tag"><i class="fa-solid fa-mobile-screen-button"></i> Hanya di HP ini</div>
        <p>Riwayat Anda tidak dikirim ke web. Hanya kasus terverifikasi yang digunakan untuk mencari kemiripan.</p>
        <div class="pilot-actions"><button onclick="openAdminSecurityModal('Cadangan pribadi')">Cadangkan / pulihkan</button>
        <button id="case-migrate" hidden>Tinjau kasus versi lama</button></div>
        <details><summary>Perbarui indeks dari web</summary>
          <small id="ref-info"></small>
          <label>Alamat web AGOS<input id="ref-origin" type="url" placeholder="https://nama-proyek.vercel.app" autocomplete="off"></label>
          <button id="ref-update">Periksa pembaruan</button><p id="ref-status" role="status"></p>
          <small>Hanya mengunduh nomor halaman DTC. Gunakan alamat resmi pengelola.</small>
        </details>
      </section>''')
    html=html.replace('Backup &amp; Restore Database Bengkel (1-Klik)','Cadangan kasus pribadi').replace('Simpan seluruh Data Kasus &amp; Paket Manual Kustom ke file JSON cadangan, atau pulihkan kapan saja.','Simpan JSON di lokasi pribadi. Berkas tidak dienkripsi. Pulihkan hanya pada profil kosong milik Anda. Status verifikasi ikut dipulihkan.')
    html=html.replace('agos_diagnostik_backup_','agos_pribadi_').replace(' & ${data.total_custom_packs} paket manual kustom','').replace(' & ${(parsed.custom_manual_packs || []).length} paket manual','')
    html=html.replace('const blob = new Blob([JSON.stringify(data, null, 2)]',"""if(window.AgosNative?.saveDocument){
          const bytes = new TextEncoder().encode(JSON.stringify(data));
          let str='';
          for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));
          AgosNative.saveDocument('json',btoa(str));return;
        }
        const blob = new Blob([JSON.stringify(data, null, 2)]""")
    html=re.sub(r'body: JSON.stringify\(\{\s*historical_cases: parsed.historical_cases.*?\n          \}\)','body: JSON.stringify(parsed)',html,flags=re.S)
    html=html.replace("const rows = (allCasesCache || []).map(c => ({","const rows = (await AgosDataStore.getAllCases()).map(c => ({").replace("'DATA_KASUS_AGOS');","'AGOS_PRIBADI');").replace('DATA_KASUS_AGOS.xlsx','AGOS_PRIBADI.xlsx')
    html=html.replace("XLSX.writeFile(wb, 'AGOS_PRIBADI.xlsx');","""if(window.AgosNative?.saveDocument){
        AgosNative.saveDocument('xlsx',XLSX.write(wb,{type:'base64',bookType:'xlsx'}));return;
      }
      XLSX.writeFile(wb, 'AGOS_PRIBADI.xlsx');""")
    html=html.replace("const ws = wb.Sheets[wb.SheetNames[0]];","""if(wb.SheetNames[0]!=='AGOS_PRIBADI')throw Error('Gunakan Excel pribadi dari aplikasi mekanik, bukan data riset.');
        if(!confirm('Impor berkas pribadi Anda sebagai draf?'))return;
        const ws = wb.Sheets[wb.SheetNames[0]];""")
    # Tidak ada jalur alternatif ke server untuk operasi kasus mekanik.
    block('      const isOfflineMode = Boolean(window.offlineFetch);','      // Fallback / Mode 100% Offline','')
    block('      const isOfflineMode = Boolean(window.offlineFetch);','        // Mode 100% Offline memakai SheetJS lokal','      try {\n')
    html=html.replace('Kasus disimpan & tersinkron ke Excel!','Kasus tersimpan di HP ini.')
    html=html.replace("return _origFetch ? _origFetch(input, init) : Promise.reject(new Error('Offline mode'));","""const dest = new URL(url,location.href);
        if(dest.origin!==location.origin && !(dest.protocol==='https:' && dest.pathname==='/pengetahuan.json' &&
          !dest.search && !dest.hash && init?.method==='GET' && init?.credentials==='omit' && !init.body))
          return Promise.reject(new Error('Koneksi eksternal dibatasi.'));
        return _origFetch(input, init);""")
    assert 'GV01' not in html and 'id="case-migrate"' in html
    return html
