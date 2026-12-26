/* Uji regresi lokal. Bandingkan panduan yang sampai ke antarmuka, bukan hanya judulnya. */
const assert=require('node:assert/strict');
const path=require('node:path');
global.window=global;
const mem=new Map();
global.localStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,String(v)),removeItem:k=>mem.delete(k)};
global.fetch=async()=>{throw Error('Jaringan tidak dipakai dalam pengujian');};
for (const name of ['embedded-data','scope','jb420-reference','data-store','engine','offline-multi-model','offline-api']) {
  require(path.resolve(__dirname,'../web/js',name+'.js'));
}
const vehicle={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
const expected=[
 ['P0122 P0123','TP SENSOR 1 VOLT','TPS MAIN'],
 ['P0222 P0223','TP SENSOR 2 VOLT','TPS SUB'],
 ['P0102 P0103','MAF','MAF SIG'],
 ['P0107 P0108','MAP','MAP SIG'],
 ['P0112 P0113','INTAKE AIR TEMP','IAT SIG'],
 ['P0117 P0118','COOLANT TEMP','ECT SIG'],
 ['P0532 P0533','A/C PRESSURE','ACP SIG'],
 ['P1501 P1502','BATTERY CURRENT','ELD SIG']
];
async function query(dtc) {
  const r=await offlineFetch('/api/v1/diagnostics/search-case',{method:'POST',body:{...vehicle,dtc}});
  assert.equal(r.status,200);
  return r.json();
}
function verify(a,c,pid,pin) {
  const d=JB420Ref.entry(c);
  assert.equal(a.primary_dtc_code,c);
  assert.equal(a.verification_status,'UNVERIFIED');
  assert.equal(a.is_pinout_verified,false);
  assert.ok(a.manual_book_section.includes(d.section_code) && a.manual_book_section.includes(d.suzuki_doc_id));
  assert.equal(a.focus_data,pid);
  assert.ok(a.step_by_step_repair[1].includes(pid));
  assert.ok(a.cause_items[0].desc.startsWith(pin));
  assert.ok(a.scanner_standards.length>0 && a.sensor_standards.length>0,c);
  for (const row of a.scanner_standards) assert.ok(d.scanner_standards.some(s=>JSON.stringify(row)===JSON.stringify(s)));
  for (const row of a.sensor_standards) assert.ok(d.standard_specs.some(s=>JSON.stringify(row)===JSON.stringify(s)));
  const content=JSON.stringify([a.cause_items,a.cause_summary,a.step_by_step_repair,a.repair_options,a.relearn_reset_steps]);
  assert.doesNotMatch(content,/P0507|karbon|relearn|cleaner|gasket|pembersihan|bersihkan|setel rem/i);
  assert.ok(a.repair_options.some(o=>o.title.includes('jika kerusakan terkonfirmasi')));
  assert.doesNotMatch(a.customer_summary,/ganti|kerusakan terkonfirmasi/i);
}
async function main() {
  let total=0;
  for (const [codes,pid,pin] of expected) {
    for (const c of codes.split(' ')) {
      const d=JB420Ref.entry(c);
      const old=JSON.stringify(d);
      const one=await query(c);
      const pair=await query('ECM P0302 Current\nECM '+c+'-00 Current');
      for (const a of [one.direct_manual_advice,one.per_dtc_advices[c],pair.per_dtc_advices[c],
        AgosDiagnosticEngine.getRepairManualGuidance('Throttle P0507 MAF',c)]) {
        verify(a,c,pid,pin);
        total++;
      }
      assert.equal(JSON.stringify(d),old);
      assert.ok(pair.per_dtc_advices.P0302.customer_summary.includes('silinder 2'));
    }
  }
  console.log('LULUS · 16 DTC,',total,'pemeriksaan panduan, kanal, jalur, standar, sumber dan opsi bersyarat');
  const d=JB420Ref.entry('P0123');
  const backup=d.suzuki_doc_id;
  try {
    d.suzuki_doc_id='uji-salah';
    const a=(await query('P0123')).direct_manual_advice;
    assert.equal(a.repair_options.length,0);
    assert.equal(a.scanner_standards.length,0);
    assert.match(a.cause_summary,/belum dipastikan/);
  } finally {d.suzuki_doc_id=backup;}
  const before=JSON.stringify(d.connector);
  try {
    d.connector.pins.find(p=>p.terminal==='TPS MAIN').unmapped=true;
    const a=(await query('P0123')).direct_manual_advice;
    assert.match(a.cause_items[0].desc,/Pemetaan belum lengkap/);
    assert.equal(a.connector,null);
  } finally {d.connector=JSON.parse(before);}
  console.log('LULUS · dokumen sengaja tidak cocok, konektor tidak lengkap, tanpa terminal tebakan');
  assert.match((await query('P0037')).direct_manual_advice.repair_options.map(o=>o.title).join(' '),/Ganti HO2S/);
  console.log('LULUS · pilihan penggantian P0037 tetap tersedia');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
