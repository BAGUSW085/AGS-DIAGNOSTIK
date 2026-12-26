/* Data dan penyimpanan sementara, tanpa akses kendaraan atau jaringan. */
const assert=require('node:assert/strict');
const path=require('node:path');
global.window=global;
const db=new Map();
global.localStorage={
  get length(){return db.size;},key:i=>[...db.keys()][i],setItem:(k,v)=>db.set(k,String(v)),getItem:k=>db.get(k)??null,
  removeItem:k=>db.delete(k)
};
global.fetch=async()=>{throw Error('Uji luring');};
for(const name of ['embedded-data','scope','jb420-reference','jb420-scan','data-store','engine','offline-multi-model','offline-api']) {
  require(path.resolve(__dirname,'../web/js',name+'.js'));
}
const S=JB420Scan, V={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
const take=(raw,v=V)=>S.create(raw,v,{vehicleId:'Unit-Uji'});
const make=codes=>take(codes.map(c=>'ECM '+c+' Current').join('\n'));
const read=codes=>S.analyse(make(codes));
const list=s=>S.analyse(take(s));
function* permutations(a) {
  if (!a.length) yield [];
  for(const n of a) for(const tail of permutations(a.filter(v=>v!==n))) yield [n,...tail];
}
const rules=S.manual.rules;
assert.equal(S.manual.state,'candidate');
assert.equal(rules.length,4);
let tests=0,neg=0;
for(const rule of rules) {
  for (const perm of permutations(rule.allOf)) {
    const matches=read(perm).matched;
    assert.deepEqual(matches,[rule]);
    tests++;
    for (const code of perm) {
      const raw=make(perm);
      assert.deepEqual(read(perm.filter(c=>c!==code)).matched,[]);
      const row=raw.observations.find(o=>o.baseCode===code);
      row.status='History';
      assert.deepEqual(S.analyse(raw).matched,[]);
      assert.deepEqual(S.analyse(raw).blocked[0].why,[code+' · History']);
      row.status='Current';
      row.module='TCM';
      assert.deepEqual(S.analyse(raw).matched,[]);
      neg+=3;
    }
  }
  for (let i=0;i<rule.paths.length;i++) assert.match(S.route(rule,i),/ECM C37-\d+ ↔ .+ pin \d/);
}
console.log('LULUS · 4 pola kandidat,',tests,'permutasi lengkap dan',neg,'variasi kode kurang, History atau modul berbeda');
const pair=read(['P0123','P0223']).matched[0];
assert.equal(pair.hypotheses.length,2);
assert.equal(pair.canCoexist,true);
assert.match(S.route(pair,0),/WHT · ECM C37-53 ↔ C11 pin 5/);
assert.match(S.route(pair,1),/GRN · ECM C37-41 ↔ C11 pin 3/);
assert.equal(read(['P0122','P0222']).matched[0].hypotheses.length,1);
assert.equal(read(['P0122','P0223']).matched.length,0);
let multi=read(['P0123','P0302','P0223','P0107','P0532','P1501']);
assert.deepEqual(multi.matched,[rules[1],rules[2]]);
assert.deepEqual(multi.unrelated,['P0302']);
const a=make(['P0302','P0171','P0102']);
assert.deepEqual(S.analyse(a).levels.map(l=>l.codes[0]),['P0102','P0171','P0302']);
a.observations[0].detectionOrder=1;
assert.deepEqual(S.analyse(a).first,['P0102']);
a.observations[0].orderSource='Rekaman waktu QA';
assert.deepEqual(S.analyse(a).first,['P0302']);
assert.equal(S.analyse(a).risk,false);
a.milState='flashing';
assert.equal(S.analyse(a).risk,true);
assert.deepEqual(read(['C1021','P9999','P1623','P0123']).active,['P0123']);
for(const invalid of [{engine_code:'M16A'},{model:'GV'},{year:2000},{brand:'Lain'}])
  assert.deepEqual(S.analyse(take(a.raw,{...V,...invalid})).active,[]);
console.log('LULUS · jalur kandidat, dua pola terpisah, kode lain, prioritas A/B/C, kronologi, lampu, varian, Bab 10C dan arsip');
const raw='ECM P0123-00 Current\nECM P022300 History';
const [o,p]=S.parse(raw);
assert.deepEqual([o.rawCode,o.baseCode,o.status,o.module],['P0123-00','P0123','Current','ECM']);
assert.deepEqual([p.rawCode,p.baseCode,p.status],['P022300','P0223','History']);
assert.deepEqual(list(raw).first,['P0123']);
assert.equal(list(raw).blocked.length,1);
assert.equal(list(raw.replace('Current','History')).onlyHistory,true);
assert.equal(list('P0123 Current P0223 History').active.length,0);
for(const s of ['','-','Pending','Stored','Permanent','Confirmed','Current + History','Current/Pending','tidak Current','Current?']) {
  assert.deepEqual(list('ECM P0123 '+s).active,[],s);
}
assert.deepEqual(S.parse('P0123 Current/Pending')[0].statusFlags,['Current','Pending']);
for(const s of ['','P0123','ECM P0123 P0223 Current','ECM P0123 Current\nECM P012300 History','Keluhan ECM P0123 Current']) {
  assert.deepEqual(list(s).active,[],s);
}
assert.deepEqual(list('ECM P0123 Current\nECM P0123 Current').active,['P0123']);
assert.deepEqual(list('ECM P0123 Current\nTCM P0123 History').active,['P0123']);
console.log('LULUS · sufiks, kode kosong, label asli, status ganda, teks bebas, duplikasi, konflik dan History saja');
const initial=take('ECM P0302 Current\nECM P0171 Current\nECM P0102 Current\nICM P1623 History');
initial.capturedAt='2026-12-26T07:00:00.000Z';
const later=S.create('ECM P0302 Current\nECM P0171 History\nECM P0037 Pending',V,initial);
later.capturedAt='2026-12-26T07:50:00.000Z';
later.checkedModules=['ECM'];
const labels=()=>Object.fromEntries(S.compare(initial,later).map(o=>[o.code,o.label]));
assert.deepEqual(labels(),{P0302:'Tetap terbaca', P0171:'Berubah status',P0102:'Belum terlihat', P1623:'Modul belum dipindai', P0037:'Baru tercatat'});
later.clearEvent={confirmed:true,module:'ECM',at:'2026-12-26T07:30:00.000Z'};
assert.equal(labels().P0302,'Muncul kembali');
assert.equal(labels().P0171,'Berubah status');
for(const wrong of [{vehicleId:'Lain'},{caseId:'1234'},{vehicle:{...V,year:2008}},{scanId:initial.scanId}]) {
  assert.throws(()=>S.compare(initial,{...later,...wrong}));
}
assert.equal(S.restore([initial,later]),2);
assert.equal(S.restore([initial,later]),0);
assert.throws(()=>S.restore([{...initial,notes:'Berubah'}]));
assert.equal(S.records().length,2);
assert.equal(S.records().find(s=>s.scanId===initial.scanId).notes,null);
console.log('LULUS · enam hasil perbandingan, isolasi identitas dan larangan menimpa rekaman awal');
async function backup() {
  const headers={'X-Workshop-Pin':'5432'};
  const init=()=>localStorage.setItem('agos_offline_workshop_pin_v1','5432');
  init();
  const endpoint='/api/v1/admin/';
  assert.equal((await offlineFetch(endpoint+'backup')).status,401);
  const saved=await (await offlineFetch(endpoint+'backup',{headers})).json();
  assert.equal(saved.scan_journals.length,2);
  db.clear(); // Map milik proses uji
  init();
  assert.equal(S.records().length,0);
  for (const added of [2,0]) {
    const res=await offlineFetch(endpoint+'restore',{headers,method:'POST',body:JSON.stringify(saved)});
    assert.equal(res.status,200);
    assert.equal((await res.json()).added_scans,added);
  }
  assert.deepEqual(S.records(),saved.scan_journals);
  delete saved.scan_journals;
  assert.equal((await offlineFetch(endpoint+'restore',{headers,method:'POST',body:saved})).status,200);
  assert.equal(S.records().length,2);
  console.log('LULUS · cadangan dan pemulihan lokal, kompatibilitas cadangan lama, sumber status tetap utuh');
}
backup().catch(e=>{console.error(e);process.exitCode=1;});
