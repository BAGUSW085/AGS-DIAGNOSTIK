/* Bukti dan pemetaan empat kelompok, hanya data uji. Jalankan dengan Node 18+. */
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), {createHash}=require('node:crypto');
global.window=global;
const db=new Map();
global.localStorage={
  get length(){return db.size;},key:i=>[...db.keys()][i],setItem:(k,v)=>db.set(k,String(v)),getItem:k=>db.get(k)??null
};
for (const name of ['embedded-data','scope','jb420-reference','jb420-scan','jb420-paths'])
  require(path.join(__dirname,'../web/js',name+'.js'));
const S=JB420Scan, rules=S.manual.rules, map=JB420Paths.mapFor;
const V={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
const make=(codes,source={vehicleId:'QA-4'})=>S.create(codes.map(c=>'ECM '+c+' Current').join('\n'),V,source);
const expected=[
  ['WHT','C37-53','C11/5'], ['WHT','C37-53','C11/5'], ['GRN','C37-41','C11/3'],
  ['GRY/RED','C37-14','C12/3,E04/3,C38/3'], ['GRY/GRN','C37-57','C12/2,C13/5,C09/1,E04/1']
];
let checks=0;
for (const r of rules) for(let i=0;i<r.paths.length;i++) {
  const a=S.trace(r,i), diagram=map(a);
  assert.deepEqual([a.wire,a.ecm,a.ends.map(b=>b.socket+'/'+b.pin).join(',')],expected[checks++]);
  assert.deepEqual(a.ends.flatMap(b=>b.members.map(m=>m.code)),r.allOf);
  for (const b of a.ends) {
    const d=JB420Ref.entry(b.members[0].code);
    assert.equal(b.order.length,d.connector.pin_count);
    assert.ok(b.order.includes(b.pin));
  }
  for(const dir of ['web','android_offline/www']) {
    const bytes=fs.readFileSync(path.join(__dirname,'..',dir,'img/jb420_wiring',diagram.image.file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),diagram.image.sha);
    assert.ok(fs.readFileSync(path.join(__dirname,'..',dir,'sw.js'),'utf8').includes(diagram.image.file));
  }
  assert.equal(map({...a,ecm:'C00-0'}),null);
  assert.equal(map({...a,ends:[{...a.ends[0],pin:42}]}),null);
  assert.equal(S.trace(r,45),null);
}
assert.equal(checks,5);
console.log('LULUS · 4 pola, 5 dugaan, ujung dan jumlah pin dari katalog, sidik kedua gambar web dan Android');
const high=rules[1], other=rules[2], bad=JB420Ref.entry('P0223');
const original=structuredClone(bad);
for (const change of [
  d=>d.connector.pins.pop(), d=>d.connector.pins[4].pin=1, d=>d.connector.pins[4].wire_color='?',
  d=>d.connector.pins[4].terminal='?', d=>d.connector.pins[4].ecm_pin='C99-1',
  d=>d.connector.layout='3x4', d=>d.connector.face_order=[1,1,3,4,5,6],
  d=>d.suzuki_doc_id='MISMATCH', d=>d.section_code='1A-000', d=>d.page=1,
  d=>d.manual_page_ref='Vol 2 Bab 9A-44', d=>d.connector.connector_code='',
  d=>Object.assign(d.connector.pins[3],d.connector.pins[4],{pin:4})
]) {
  change(bad);
  try {
    assert.equal(S.trace(high,0),null);
    assert.equal(S.route(high,0),null);
    assert.equal(S.assess(make(high.allOf),high,0).state,'hold');
  } finally {Object.assign(bad,structuredClone(original));}
}
console.log('LULUS · 13 kerusakan data sintetis menahan jalur bermasalah');
const first=make([...high.allOf,...other.allOf,'P0302','P0302']);
const key=high.id+'-0', key2=high.id+'-1', key3=other.id+'-0';
const plan=S.analyse(first);
assert.deepEqual(plan.separate,['P0302']);
assert.equal(plan.matched.length,2);
assert.equal(S.progress(first,high).left,2);
first.evidence[key]='Didukung temuan';
first.findingNotes[key]='  ';
assert.equal(S.assess(first,high,0).state,'pending');
assert.equal(S.progress(first,high).yes,0);
first.findingNotes[key]='Sampel A';
first.evidence[key2]='Tidak didukung';
first.findingNotes[key2]='Sampel B';
first.evidence[key3]='Belum cukup data';
assert.equal(S.progress(first,high).pending,2);
first.reviewed[key]=true;
first.reviewed[key2]=true;
const p=S.progress(first,high);
assert.deepEqual([p.yes,p.no,p.left],[1,1,0]);
assert.equal(S.progress(first,other).left,1);
first.evidence[key2]='Didukung temuan';
assert.equal(S.progress(first,high).yes,2);
assert.deepEqual(S.analyse(first).first,plan.first);
assert.equal(S.restore([first]),1);
S.reconsider(first,['P0123']);
assert.deepEqual(first.evidence,{[key3]:'Belum cukup data'});
assert.equal(first.findingNotes[key],'Sampel A');
assert.equal(S.progress(first,high).yes,0);
const saved=S.records()[0];
assert.equal(S.progress(saved,high).yes,2);
assert.equal(S.progress({...saved,findingNotes:undefined},high).pending,2);
const plain=make(high.allOf);
delete plain.findingNotes;
delete plain.readings;
delete plain.reviewed;
assert.equal(S.restore([plain]),1);
assert.throws(()=>S.restore([{...make(high.allOf),findingNotes:{[key]:42}}]));
assert.throws(()=>S.restore([{...make(high.allOf),findingNotes:{[key]:'z'.repeat(601)}}]));
console.log('LULUS · dugaan ganda, bukti kosong, peninjauan per kelompok, pemulihan catatan lama dan baru');
const again=make([...high.allOf,...rules[0].allOf],saved);
again.checkedModules=['ECM'];
const outcomes=()=>S.patternChanges(saved,again).map(x=>x.label);
assert.deepEqual(outcomes(),['Pola baru lengkap','Pola masih lengkap','Pola belum lengkap']);
again.observations[1].status='History';
assert.equal(S.patternChanges(saved,again)[1].unknown[0],'P0223 · History');
again.observations[1].module=null;
assert.equal(S.patternChanges(saved,again)[1].unknown[0],'P0223 · pastikan modul');
assert.equal(S.patternChanges(saved,make([],saved))[0].label,'Pola belum dapat dibandingkan');
assert.throws(()=>S.patternChanges(saved,make(high.allOf)));
assert.deepEqual(again.evidence,{});
assert.deepEqual(again.findingNotes,{});
console.log('LULUS · perbandingan pola lengkap, berubah, tanpa pemindaian ECM, pekerjaan berbeda dan isolasi catatan');
