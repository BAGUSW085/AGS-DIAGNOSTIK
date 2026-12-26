/* Profil uji lokal. Kondisi dan angka hasil sintetis, tanpa akses ke ECU. */
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
const db=new Map();
global.localStorage={get length(){return db.size;},key:i=>[...db.keys()][i],
  setItem:(k,v)=>db.set(k,String(v)),getItem:k=>db.get(k)??null};
for (const m of ['embedded-data','scope','jb420-reference','jb420-scan','jb420-readings'])
  require(path.resolve(__dirname,'../web/js',m+'.js'));
const S=JB420Scan,M=JB420Readings,R=JB420Ref;
const V={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
const make=(codes,meta={vehicleId:'QA-UJI'})=>S.create(codes.map(c=>'ECM '+c+' Current').join('\n'),V,meta);
const data=(mode,value,unit,ambient='')=>({mode,value,unit,ambient,ok:true});
const entries=[
  ['P0102 P0103','mafIdle','g/s',1,4],['P0102 P0103','mafRun','g/s',4,12],
  ['P0107 P0108','map','kPa',24,38],['P0112 P0113','iat','°C',22.3,67.3,'27,3'],
  ['P0117 P0118','ect','°C',80,100],['P0122 P0123','tp1','V',0.7,1.2],
  ['P0222 P0223','tp2','V',1.6,2],['P1501 P1502','noLoad','A',10,16],
  ['P1501 P1502','loaded','A',35,45],['P0532 P0533','acOff','kPa',600,1000],
  ['P0532 P0533','acOn','kPa',1300,1480]
];
const pids=new Set(),codes=new Set();
let boundary=0;
for (const [group,mode,unit,lo,hi,ambient] of entries) for(const code of group.split(' ')){
  const s=make([code]), cfg=M.profile(code);
  codes.add(code); pids.add(cfg.pid);
  assert.equal(cfg.unit,unit);
  assert.equal(M.evaluate(s,code).state,'empty');
  for (const [x,state] of [[lo-0.001,'low'],[lo,'inside'],[hi,'inside'],[hi+0.001,'high']]) {
    s.readings[code]=data(mode,M.fmt(x),unit,ambient);
    assert.equal(M.evaluate(s,code).state,state,code+' '+x);
    boundary++;
  }
  const r=s.readings[code];
  r.ok=false;
  assert.equal(M.evaluate(s,code).state,'review');
  r.ok=true;
  r.unit='Lain';
  assert.equal(M.evaluate(s,code).state,'mismatch');
  r.unit=unit; r.mode='';
  assert.equal(M.evaluate(s,code).state,'missing');
  r.mode=mode;
  const c=R.entry(code), match=c.scanner_standards.find(x=>x.unit===unit);
  const original=match.normal_range;
  match.normal_range='acuan berbeda';
  try {
    assert.equal(M.profile(code),null);
    assert.equal(M.evaluate(s,code).state,'held');
  } finally {match.normal_range=original;}
}
assert.equal(pids.size,8);assert.equal(codes.size,16);assert.equal(boundary,88);
console.log('LULUS · 16 DTC, 8 parameter, 11 kondisi dan 88 pemeriksaan batas. Ketidakcocokan tabel menahan hasil.');
const tp=make(['P0123','P0223','P0302']);
assert.deepEqual(M.order(S.analyse(tp)),['P0123','P0223']);
const a=tp.readings.P0123=data('tp1','0','V');
assert.equal(M.evaluate(tp,'P0123').state,'low');
for(const v of ['','  ','0,','1,2.3','12 V','-2','1e3','+','&lt;', '1 300','1.0000','??','NaN','Infinity','1,200,000']) {
  a.value=v;
  assert.equal(M.evaluate(tp,'P0123').ready,false);
}
a.value='1,2';a.mode='tp2';
assert.equal(M.evaluate(tp,'P0123').ready,false);
a.mode='tp1';
const original=R.entry('P0123').suzuki_doc_id;
R.entry('P0123').suzuki_doc_id='UNKNOWN';
try {assert.equal(M.profile('P0123'),null);} finally {R.entry('P0123').suzuki_doc_id=original;}
const iat=make(['P0113']);
iat.readings.P0113=data('iat','-15,2','°C');
assert.equal(M.evaluate(iat,'P0113').state,'missing');
iat.readings.P0113.ambient='-10,2';
assert.equal(M.evaluate(iat,'P0113').state,'inside');
assert.equal(M.evaluate(iat,'P0113').range,'-15,2–29,8 °C');
const conflict=make(['P0123','P0122']);
conflict.readings.P0123={...a};
assert.equal(M.evaluate(conflict,'P0123').state,'held');
assert.equal(M.evaluate({...tp,vehicle:{...V,year:1990}},'P0123').state,'held');
for(const label of ['History','Pending','Permanent','Confirmed','Stored',null]){
  const t=structuredClone(tp);t.observations[0].status=label;
  assert.equal(M.evaluate(t,'P0123').state,'held');
}
console.log('LULUS · koma, nol, suhu negatif, satuan, data tidak lengkap, kanal ganda, dokumen, status dan varian.');
const high=S.manual.rules[1], key=high.id+'-0',plan=S.analyse(tp);
assert.match(M.group(tp,plan,high),/P0223.*Tahan/);
const b=tp.readings.P0223=data('tp2','2.001','V');
assert.match(M.group(tp,plan,high),/P0223.*kanal/);
a.value='1,205';
assert.match(M.group(tp,plan,high),/jalur bersama/);
assert.equal(S.progress(tp,high).yes,0);
a.value='1.00';b.value='1,75';
assert.match(M.group(tp,plan,high),/Semua dalam acuan/);
tp.evidence[key]='Didukung temuan';
tp.reviewed[key]=true;
for(const note of ['',' ','—','?','belum diukur','Belum diukur.','N/A','BLM cek','tidak ada data','belum dicek','belum diuji','...','-','123']){
  tp.findingNotes[key]=note;
  assert.equal(S.progress(tp,high).yes,0,note);
}
tp.findingNotes[key]='Pemeriksaan jalur sintetis A';
assert.equal(S.progress({...tp,reviewed:undefined},high).yes,0);
assert.equal(S.progress(tp,high).yes,1);
assert.deepEqual(S.analyse(tp).first,plan.first);
assert.equal(S.restore([tp]),1);
S.reconsider(tp,['P0123']);
assert.equal(a.ok,false);
assert.equal(S.progress(tp,high).yes,0);
assert.equal(M.evaluate(tp,'P0123').ready,false);
const saved=S.records()[0];
assert.equal(S.progress(saved,high).yes,1);
assert.equal(M.evaluate(saved,'P0123').ready,true);
console.log('LULUS · dukungan mekanik terpisah dari nilai, catatan kosong dan belum diukur ditahan, perubahan status dan privasi draf.');
const later=make(['P0123','P0223'],saved);
later.readings.P0123=data('tp1','1,35','V');
assert.deepEqual(M.compare(saved,later).map(x=>x.matched),[true,false]);
later.observations[0].status='History';
assert.equal(M.compare(saved,later)[0].matched,false);
assert.throws(()=>M.compare(saved,make(['P0123'])));
const nextIat=make(['P0113'],iat);
nextIat.readings.P0113=data('iat','5','°C','2');
assert.equal(M.compare(iat,nextIat)[0].matched,false);
const maf=make(['P0102']),maf2=make(['P0102'],maf);
maf.readings.P0102=data('mafIdle','3','g/s');maf2.readings.P0102=data('mafRun','5','g/s');
assert.equal(M.compare(maf,maf2)[0].matched,false);
const old=make(['P0123']);delete old.readings;delete old.reviewed;
assert.equal(S.restore([old]),1);
for(const r of [{...a,value:42},{...a,value:'x'.repeat(33)},{...a,unit:'abc'},{...a,ok:'true'},{...a,other:'hidden'},{...a,mode:'version-unknown'}]){
  assert.throws(()=>S.restore([{...make(['P0123']),readings:{P0123:r}}]));
}
assert.throws(()=>S.restore([{...make(['P0123']),readings:{P0223:b}}]));
assert.throws(()=>S.restore([{...make(['P0123']),reviewed:{[key]:'yes'}}]));
console.log('LULUS · scan ulang sebanding, kondisi dan unit, kendaraan berbeda, kompatibilitas lama, penolakan catatan rusak.');
