"""Paket referensi publik dengan daftar kolom terbatas. Tidak membaca riwayat mekanik."""
import csv,json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
with (root/'docs/rujukan-JB420.csv').open(encoding='utf-8-sig') as f:
    rows=[[r['DTC AGOS'],int(r['Volume']),int(r['Halaman PDF']),r['Bagian']] for r in csv.DictReader(f) if r['Lokasi']=='Cocok']
assert len(rows)==207==len(set(r[0] for r in rows))
for code,vol,n,section in rows:
    assert re.fullmatch(r'[PCUB][0-9A-F]{4}|KLS-\d{1,2}',code) and re.fullmatch(r'\d{1,2}[A-Z]-\d+',section)
    assert vol in [1,2] and 0<n<=[661,827][vol-1]
package={'kind':'agos-jb420-index','revision':1,'rows':rows}
raw=json.dumps(package,separators=(',',':'))
(root/'web/pengetahuan.json').write_text(raw)
(root/'android_offline/www/js/referensi-awal.js').write_text('window.AGOS_START_INDEX='+raw+';')
examples=json.loads((root/'backend/app/db/simulation.json').read_text())
assert len(examples)==34 and all(c['verification_status']=='SIMULATION' for c in examples)
(root/'lib/simulasi.mjs').write_text('export default '+json.dumps(examples,separators=(',',':'))+';')
