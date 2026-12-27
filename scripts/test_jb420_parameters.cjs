/* Pencocokan nama PID dari scanner dan nama jalur dari diagram.
 * Seluruh scan dan pembacaan adalah data simulasi. */
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
if(!global.crypto) global.crypto=require('node:crypto').webcrypto;
global.localStorage={getItem:()=>null};
global.fetch=()=>{throw Error('Permintaan jaringan tidak diharapkan');};
for(const name of ['embedded-data','scope','jb420-reference','jb420-scan','jb420-wiring-atlas','jb420-readings',
                    'jb420-paths','jb420-intent','jb420-manual-index','jb420-manual','jb420-session'])
  require(path.join(__dirname,'../web/js',name+'.js'));
const R=JB420Ref,S=JB420Scan,M=JB420Readings,Q=JB420Manual,F=JB420Session;
const vehicle={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
const scan=raw=>S.create(raw,vehicle,{vehicleId:'UJI PRIVAT',symptoms:'PRIVAT'});
const flat=a=>[a.title,a.intro,...a.blocks.flatMap(x=>[x.title,x.body])].join('\n');
const ask=(s,question,focus='P0123')=>Q.answer(F.project(s),focus,question);
const checkHold=(a,q)=>{
  assert.equal(a.kind,'hold',q+' · '+a.title);
  assert.deepEqual([a.blocks,a.actions,a.sources],[[],[],[]],q);
  assert(!a.choices,q);
  assert.doesNotMatch(flat(a),/PRIVAT|C37-|S5JB|C11 pin/);
};
async function run(){
  const all=AGOS_OFFLINE_DATA.jb420_catalog.dtc_catalog.filter(x=>R.hasCircuitGuide(x.code));
  const channels=new Map();
  let conditions=0;
  for(const {code} of all){
    const cfg=M.profile(code);
    assert(cfg);
    const list=channels.get(cfg.pid)||[];
    list.push(code);channels.set(cfg.pid,list);
    const s=scan('ECM P0302 History;ECM '+code+' Current');
    const initial=JSON.stringify(s);
    for(const q of [cfg.pid,'Berapa standar '+cfg.pid+' di scanner?']){
      const a=await ask(s,q,'P0302');
      assert.equal(a.kind,'ok',q+' '+a.title);
      assert.equal(a.intent,'scanner',q);
      assert.deepEqual(a.codes,[code],q);
      assert.equal(F.target(a,q,'P0302'),code);
      assert.equal(a.parameter,cfg.pid);
      assert(a.sources.includes(Q.ref(code)));
      assert(a.sources.some(r=>r.includes(cfg.source)));
      assert.doesNotMatch(flat(a),/PRIVAT|Di atas acuan|Di bawah acuan|Dalam acuan/);
      if(q===cfg.pid)continue;
      const ranges=a.blocks.filter(b=>b.title.startsWith('Acuan scanner'));
      assert.equal(ranges.length,cfg.choices.length);
      for(const [i,m] of cfg.choices.entries()){
        const row=ranges[i];
        assert(row.title.includes(m.chapter));
        for(const expected of [m.label,M.fmt(m.lo),M.fmt(m.hi),m.unit,'belum ada hasil ukur'])
          assert(row.body.includes(expected),code+' '+expected);
        if(m.relative)assert.match(row.body,/Suhu sekitar/);
        conditions++;
      }
    }
    assert.equal(JSON.stringify(s),initial);
  }
  assert.equal(all.length,16);
  assert.equal(channels.size,8);
  console.log('LULUS · 8 nama parameter, 16 kode dan '+conditions+' baris kondisi untuk seluruh kode memakai profil, satuan dan sumber katalog. Scan tetap utuh.');
  for(const [pid,pair] of channels){
    assert.equal(pair.length,2);
    for(const order of [pair,[...pair].reverse()]){
      const s=scan('ECM P0302 Current;ECM '+order[0]+' Current;ECM '+order[1]+' History');
      const q='Data scanner '+pid+'?';
      const a=await ask(s,q,order[0]);
      assert.equal(a.kind,'hold');
      assert.deepEqual(a.choices.map(x=>x.code),order);
      assert(a.choices[0].detail.includes('Current'));
      assert(a.choices[1].detail.includes('History'));
      assert(!a.actions.length && !a.blocks.length && !a.sources.length);
      assert.equal(F.target(a,q,order[0]),order[0]);
      const hist=await ask(s,q+' '+order[1],order[0]);
      assert.match(hist.intro,/Rujukan saja.*History/);
      assert(!hist.actions.some(x=>x.key==='meter'));
      const active=await ask(s,q+' '+order[0],order[1]);
      assert(active.actions.some(x=>x.key==='meter' && x.arg===order[0]));
    }
  }
  console.log('LULUS · 8 pasangan DTC dalam dua urutan. Pilihan menyebut status, History terpisah dan tidak membuka input ukur.');
  const s=scan('ECM P0123 Current;ECM P0223 Current;ECM P0302 History');
  const initial=JSON.stringify(s);
  for(const [c,other,aliases,terminal] of [
    ['P0223','P0123',['TP SENSOR 2','TP2','TPS2','TPS 2','TPS SUB','TPS kedua','sensor posisi throttle kedua'],'TPS SUB'],
    ['P0123','P0223',['TP SENSOR 1','TP1','TPS1','TPS 1','TPS MAIN','TPS utama','sensor posisi throttle utama'],'TPS MAIN']]){
    for(const alias of aliases){
      const q='Data scanner untuk '+alias+' yang mana?';
      const r=F.route(F.project(s),other,q,F.remember(await ask(s,Q.topics.relation)));
      assert.equal(r.query,q);
      assert(!r.choices);
      const a=await ask(s,r.query,other);
      assert.equal(a.parameter,R.sensorInfo(c).data,q);
      assert.equal(F.target(a,q,other),c);
      const t=await ask(s,'Jalur sinyal '+alias+' ke mana?',other);
      assert.equal(t.kind,'ok',alias);
      assert.equal(t.blocks.length,1);
      assert(t.blocks[0].title.endsWith(terminal),alias);
      const pin=R.guidePins(c).find(x=>x.terminal===terminal);
      assert(t.blocks[0].body.includes(pin.ecm_pin));
      checkHold(await ask(s,q+' '+other,other),q+' salah kode');
    }
  }
  const a=await ask(s,'Jalur sinyal TPS SUB ke mana?');
  assert.equal(F.target(a,'Jalur sinyal TPS SUB ke mana?','P0123'),'P0223');
  const r=F.route(F.project(s),'P0223','Kalau yang satu lagi?',F.remember(a,'Jalur sinyal TPS SUB ke mana?'));
  const other=await ask(s,r.query,'P0223');
  assert.match(flat(other),/TPS MAIN/);
  assert.doesNotMatch(flat(other),/TPS SUB|WHT|GRN/);
  const pair=await ask(s,'Data scanner TP1 dan TP2?');
  assert.deepEqual(pair.codes,['P0123','P0223']);
  assert.deepEqual((await ask(s,'Data scanner TPS?')).choices.map(x=>x.code),pair.codes);
  const q='Berapa standar TP SENSOR 2 VOLT di scanner?';
  const standards=await ask(s,q);
  assert.match(flat(standards),/Belum diukur/);
  assert.doesNotMatch(flat(standards),/TP SENSOR 1/);
  assert.equal(initial,JSON.stringify(s));
  console.log('LULUS · dua arah TPS, 14 sebutan, perpindahan kanal, pertanyaan lanjutan dan pembanding yang sesuai.');
  assert.deepEqual((await ask(s,'Status scanner TP SENSOR 2 VOLT')).codes,['P0223']);
  assert.deepEqual((await ask(s,'Apa hubungan TP1 dan TP2?')).codes,['P0123','P0223']);
  const invalid=['P0123 Current TP SENSOR 2 VOLT','Apa hubungan TPS SUB dan MAP?','TPS SUB P0123 jalur sinyal','TP SENSOR 2 VOLT P0123','Data scanner MAP','Sinyal TPS B','TP3','TPS 4','Sinyal kedua',
    'Sinyal TPS SUB P0222','P0223-00 TPS SUB','TP SENSOR 2 VOLT di soket','Nilai normal TPS SUB pada pin 4',
    'TP SENSOR 2 VOLT 1,7 V','TP SENSOR 2 VOLT 4 V','TPS 2 V','hasil 2 volt','TP2 ganti sensor?','Sinyal TPS SUB tahun 2014',
    'Data scanner TP2 J24B','Data TP SENSOR 2 VOLT Toyota','ICM TPS SUB sinyal','TPS SUB pin 99','TP SENSOR 2 VOLT hapus History'];
  for(const query of invalid){
    const held=await ask(s,query);
    checkHold(held,query);
    assert.equal(F.target(held,query,'P0123'),'P0123');
  }
  const row=R.entry('P0223').scanner_standards.find(x=>x.parameter.startsWith('TP SENSOR'));
  const saved=row.normal_range;
  try{
    row.normal_range='SIMULASI TIDAK COCOK';
    checkHold(await ask(s,q),'Sumber berubah');
  }finally{row.normal_range=saved;}
  console.log('LULUS · '+invalid.length+' masukan ditahan, termasuk salah varian, kanal, satuan, pengukuran soket, serta uji tambahan tabel diubah.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
