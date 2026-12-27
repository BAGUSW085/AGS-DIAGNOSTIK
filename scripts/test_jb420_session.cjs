/* M1.7. Data buatan. Uji rujukan dan batas percakapan tanpa layanan eksternal. */
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
if(!global.crypto) global.crypto=require('node:crypto').webcrypto;
global.localStorage={getItem:()=>null};
global.fetch=()=>{throw Error('Permintaan jaringan tak diharapkan');};
for(const m of ['embedded-data','scope','jb420-reference','jb420-scan','jb420-wiring-atlas','jb420-readings',
                 'jb420-paths','jb420-intent','jb420-manual-index','jb420-manual','jb420-session'])
  require(path.join(__dirname,'../web/js',m+'.js'));
const R=JB420Ref,S=JB420Scan,Q=JB420Manual,F=JB420Session;
const vehicle={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
const make=text=>S.create(text,vehicle,{vehicleId:'PRIVAT',symptoms:'keluhan PRIVAT'});
const catalog=AGOS_OFFLINE_DATA.jb420_catalog.dtc_catalog.filter(x=>R.entry(x.code));
const three='ECM P0123 Current\nECM P0223 Current\nECM P0302 History';
const fmt=a=>JSON.stringify(a);
const txt=a=>[a.title,a.intro,...a.blocks.flatMap(r=>[r.title,r.body])].join('\n');
async function test(){
  assert.equal(catalog.length,94);
  let total=0,meters=0;
  for(const {code} of catalog){
    const scan=make((S.engine(code)?'ECM ':'ICM ')+code+' Current');
    const ctx=F.project(scan),original=fmt(scan);
    for(let i=0;i<4;i++){
      const a=await F.guide(ctx,code,i);
      assert.equal(a.kind,'ok',code+' '+i+' '+a.title);
      assert(a.sources.includes(Q.ref(code)));
      assert.doesNotMatch(fmt(a),/PRIVAT|undefined|\[object Object\]/);
      if(i===1){
        const meter=a.actions.some(x=>x.key==='meter');
        assert.equal(meter,!!(S.engine(code)&&R.hasCircuitGuide(code)),code);
        if(meter)meters++;
      }
      total++;
    }
    assert.equal(fmt(scan),original);
  }
  console.log('LULUS · '+total+' tampilan panduan dari 94 DTC × 4 tahap, rujukan per kode, '+meters+' pembanding tersedia dan tanpa perubahan scan.');
  const s=make(three),ob=s.observations[0];
  s.notes='PRIVAT';ob.orderSource='PRIVAT';ob.note='PRIVAT';ob.freezeFrame='PRIVAT';
  ob.detectionOrder=1;
  s.findingNotes['JB420-TP-HIGH-0']='PRIVAT';
  const c=F.project(s);
  assert.equal(S.analyse(c).chronology,'P0123');
  assert.doesNotMatch(fmt(c),/PRIVAT|caseId|vehicleId|scanId|findingNotes|symptoms/);
  const original=fmt(s);
  let focus='P0123',last=null;
  async function ask(q){
    const r=F.route(c,focus,q,last);
    assert(!r.choices&&!r.guide,q);
    const a=await Q.answer(c,focus,r.query);
    focus=F.target(a,r.query,focus);
    last=F.remember(a,r.query);
    assert.doesNotMatch(fmt(last),/PRIVAT|title|actions|query|blocks/);
    return a;
  }
  assert.match(txt(await ask('Parameter scanner apa untuk P0223?')),/TP SENSOR 2 VOLT/);
  assert.equal(focus,'P0223');
  const sub=await ask('Kalau kabel sinyalnya menuju ke mana?');
  assert.equal(sub.blocks.length,1);
  assert.match(txt(sub),/TPS SUB[\s\S]*C11 pin 4 ↔ ECM C37-40/);
  assert.doesNotMatch(txt(sub),/TPS MAIN|WHT|GRN/);
  const main=await ask('Kalau yang satunya?');
  assert.match(txt(main),/TPS MAIN/);
  assert.equal(main.blocks.length,1);
  assert.match(txt(await ask('Yang satu lagi?')),/TPS SUB/);
  assert.match(txt(await ask('Sinyal yang satunya?')),/TPS MAIN/);
  assert.equal(focus,'P0123');
  assert.match(txt(await ask('Kalau P0223?')),/TPS SUB/);
  assert.equal(focus,'P0223');
  assert.equal((await ask('Apa hubungan antarkode?')).intent,'relation');
  assert.deepEqual(F.route(c,focus,'Yang mana sinyalnya?',last).choices,['P0123','P0223','P0302']);
  const wht=await ask('Jalur WHT menuju ke mana?');
  assert.match(txt(wht),/C37-53/);
  assert.doesNotMatch(txt(wht),/C37-40|C37-41/);
  assert.deepEqual(F.route(c,focus,'Kalau kabelnya?',last).choices,['P0123','P0223']);
  assert.match(txt(await ask('Apa arti untuk tahun 2014?')),/Tahun kendaraan berbeda/);
  for(const q of ['Apa arti P0102?','Data scanner MAP?', 'Jalur untuk J24B?', 'Apa arti C1021?','Sinyal pin 99?',
                    'Bisa langsung ganti?', 'Reset History saja?', 'Apa arti ECM P0123-07?']){
    const a=await ask(q);
    assert.equal(a.kind,'hold',q);
    assert.equal(focus,'P0223');
    assert(!a.actions.length && !a.sources.length);
  }
  assert(F.route(c,focus,'Lanjut',last).guide);
  assert.equal(fmt(s),original);
  console.log('LULUS · arah sinyal, dua kanal, satu jalur bersama, konteks ambigu, pembatasan varian dan minimisasi data sesi.');
  for(const rule of S.manual.rules){
    const f=make(rule.allOf.map(k=>'ECM '+k+' Current').join(';'));
    const code=rule.allOf[0],ctx=F.project(f);
    const a=await F.guide(ctx,code,2);
    assert.equal(a.kind,'ok');
    assert(a.actions.some(x=>x.key==='trace'));
    assert.equal(F.guideState(ctx,code).group.id,rule.id);
    f.observations[1].status='History';
    const hist=F.project(f);
    assert.notEqual(F.statusKey(ctx),F.statusKey(hist));
    assert(!F.guideState(hist,code).group);
    assert(!(await F.guide(hist,code,2)).actions.some(x=>x.key==='trace'));
    assert.match(txt(await F.guide(hist,rule.allOf[1],2)),/Tidak ada reset otomatis/);
  }
  for(const text of ['P0123','ECM P0123 Pending','ECM P0123 History;ECM P0123 Current','ECM P0123']){
    const ctx=F.project(make(text));
    assert.equal(F.guideState(ctx,'P0123').start,0);
    for(let i=0;i<4;i++)assert(!(await F.guide(ctx,'P0123',i)).actions.some(x=>['trace','meter'].includes(x.key)));
  }
  const f=make(three),first=()=>F.guideState(F.project(f),'P0123').start;
  assert.equal(first(),1);
  f.readings.P0123={value:'1,25',mode:'tp1',ambient:'',unit:'V',ok:true};
  f.readings.P0223={value:'1,75',mode:'tp2',ambient:'',unit:'V',ok:true};
  assert.equal(first(),2);
  f.readings.P0223.ok=false;
  assert.equal(first(),1);
  f.milState='flashing';
  assert.equal(first(),0);
  for(let i=0;i<4;i++){
    const a=await F.guide(F.project(f),'P0123',i);
    assert.equal(a.kind,'hold');
    assert.match(txt(a),/berkedip/);
    assert(a.actions.every(x=>['status','sop'].includes(x.key)));
  }
  const ref=R.entry('P0223'),page=ref.page;
  try{
    ref.page=9999;
    for(let i=0;i<4;i++){
      const a=await F.guide(c,'P0123',i);
      assert.equal(a.kind,'hold');
      assert.equal(a.actions.length,0);
    }
  }finally{ref.page=page;}
  console.log('LULUS · 4 pola, Current berubah ke History, konflik, kesiapan hasil ukur, peringatan dan berkas sumber tidak cocok.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
