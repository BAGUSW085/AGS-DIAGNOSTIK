/* Uji pencarian lokal, pembatasan konteks dan sumber. Tanpa alat fisik. */
const assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
if(!global.crypto) global.crypto=require('node:crypto').webcrypto;
global.localStorage={getItem:()=>null};
global.fetch=()=>{throw Error('Tidak boleh menggunakan jaringan');};
for(const m of ['embedded-data','scope','jb420-reference','jb420-scan','jb420-wiring-atlas','jb420-readings',
                 'jb420-paths','jb420-intent','jb420-manual-index','jb420-manual'])
  require(path.join(__dirname,'../web/js',m+'.js'));
const R=JB420Ref,S=JB420Scan,M=JB420Readings,Q=JB420Manual,I=JB420Intent;
const vehicle={brand:'Suzuki',model:'Grand Vitara JB420',engine_code:'J20A',year:2009};
const make=(text)=>S.create(text,vehicle,{vehicleId:'RAHASIA',symptoms:'Catatan RAHASIA'});
const three='ECM P0123-00 Current\nECM P0223 Current\nECM P0302 Current';
const catalog=AGOS_OFFLINE_DATA.jb420_catalog.dtc_catalog.filter(x=>R.entry(x.code));
const ask=(s,q,c='P0123')=>Q.answer(s,c,q);
const flat=a=>[a.title,a.intro,...a.blocks.flatMap(r=>[r.title,r.body]),...a.sources].join('\n');
const noGuess=async(s,q,c)=>{
  const a=await ask(s,q,c);
  assert.equal(a.kind,'hold',q+' · '+a.title);
  assert.deepEqual([a.sources,a.actions,a.blocks],[[],[],[]]);
  assert.doesNotMatch(flat(a),/C37-|RAHASIA|S5JB/);
};
const samples={
  meaning:['Apa artinya kode P0123-00?', 'Tolong jelaskan arti DTC P0223','Maksud fault P0302 ini apa ya?', 'P0123 itu gangguan apa?','Keterangan untuk P0302 dong'],
  relation:['Kenapa P0223 dan P0123 muncul bareng?', 'P0302 kenapa terpisah?', 'Kaitan dua kode throttle ini apa?','Satu akar masalah untuk P0123 P0223?', 'Kenapa keduanya berhubungan ya?'],
  status:['Mana saja yang history ya?', 'Status kode P0123 apa?', 'Ada yang pending?', 'Apakah ini current?', 'Kode stored itu bagaimana?'],
  priority:['Harus periksa yang mana dahulu?', 'Sebaiknya mulai cek dari mana?', 'Kenapa P0123 diprioritaskan?', 'Urutan cek tiga kode ini?', 'Bagaimana prioritas P0302?'],
  source:['Buku manual halaman mana untuk P0223?', 'Bab berapa P0123?', 'Tolong carikan rujukan SOP P0302', 'Nomor dokumen P0123 berapa?', 'Sumber prosedurnya ada di mana?'],
  scanner:['Data stream throttle mana yang dilihat?', 'Nama parameter scanner P0123 apa?', 'Bagaimana hasil ukur P0223?', 'Live data apa yang dibaca untuk P0123?', 'PID mana yang harus dipilih?'],
  wiring:['WHT dari mana ke mana?', 'Pin 5 C11 ke mana?', 'Fungsi GRN pada P0223 apa?', 'Kabel putih itu jalur apa dan menuju kemana?', 'Soket mana yang dicek untuk P0123?']
};
async function test(){
  const s=make(three),initial=JSON.stringify(s);
  const phrases=Object.values(I.examples).flat().map(I.normalize);
  const errors=[];
  let count=0;
  for(const [topic,questions] of Object.entries(samples)) for(const q of questions){
    assert(!phrases.includes(I.normalize(q)),q);
    const a=await ask(s,q);
    if(a.intent!==topic)errors.push([q,topic,a.intent||a.title]);
    count++;
  }
  assert.deepEqual(errors,[]);
  console.log('LULUS · '+I.size+' contoh berlabel, '+count+' pertanyaan uji sintetis pada 7 topik melalui gabungan klasifikasi dan aturan.');
  for(const [k,q] of Object.entries(Q.topics))assert.equal((await ask(s,q)).intent,k);
  assert.equal(JSON.stringify(s),initial);
  let detailed=0;
  for(const d of catalog){
    const c=d.code;
    const temp=make((S.engine(c)?'ECM ':'ICM ')+c+' Current');
    const copy=JSON.stringify(temp);
    for(const t of ['meaning','source','scanner','wiring']){
      const a=await ask(temp,Q.topics[t],c),text=flat(a);
      assert.equal(a.kind,'ok',c+' '+t+' '+a.title);
      for(const field of [d.suzuki_doc_id,d.section_code,'PDF '+d.page])assert(text.includes(field),c+' '+field);
      assert.doesNotMatch(text,/RAHASIA/);
      if(t==='meaning')assert(text.includes(R.label(c)));
      if(t==='scanner'&&!M.profile(c))assert(text.includes('Belum ada pembanding'));
      if(t==='scanner'&&M.profile(c)){
        assert(text.includes(M.profile(c).pid) && text.includes('S5JB0A1104007'));
        detailed++;
      }
      if(t==='wiring') {
        assert(text.includes(d.manual_page_ref));
        for(const z of R.guidePins(c))assert(text.includes('pin '+z.pin+' ↔ ') && text.includes(z.ecm_pin) && text.includes(z.wire_color),c);
      }
    }
    assert.equal(JSON.stringify(temp),copy);
  }
  assert.deepEqual([catalog.length,detailed],[94,16]);
  console.log('LULUS · 376 pencarian pada 94 kode dengan bab, halaman, identitas dokumen dan pembatasan 16 panduan rinci.');
  for(const r of S.manual.rules){
    const f=make(r.allOf.map(c=>'ECM '+c+' Current').join('\n'));
    const a=await ask(f,Q.topics.relation,r.allOf[0]);
    assert.equal(a.actions.filter(x=>x.key==='trace').length,r.paths.length);
    r.paths.forEach((x,i)=>assert(flat(a).includes(S.trace(r,i).terminals)));
    f.observations[1].status='History';
    const b=await ask(f,Q.topics.relation,r.allOf[0]);
    assert.match(b.intro,/ditahan/);
    assert(!b.actions.some(x=>x.key==='trace'));
  }
  assert.match(flat(await ask(s,'hubungan antar kode')),/Periksa terpisah\nP0302/);
  assert.doesNotMatch(flat(await ask(s,'hubungan P0123 dan P0302')),/WHT|C37-/);
  assert.match(flat(await ask(s,'WHT kemana?')),/C11 pin 5 ↔ ECM C37-53/);
  assert.doesNotMatch(flat(await ask(s,'jalur GRN')),/C37-53/);
  assert.match(flat(await ask(s,'Berapa jumlah pin C11?')),/6 posisi/);
  assert.match(flat(await ask(s,'C37 pin 41 ke mana?')),/C11 pin 3/);
  assert.match(flat(await ask(s,'arti P0302')),/silinder 2/);
  const noLabel=make('P0123 P0223');
  assert.match(flat(await ask(noLabel,Q.topics.priority)),/Belum ada Current/);
  const conflict=make('ECM P0123 History;ECM P0123 Current');
  assert.match(flat(await ask(conflict,Q.topics.status)),/Status bertentangan/);
  const test=make(three);
  test.observations[2].detectionOrder=1;
  test.observations[2].orderSource='RAHASIA';
  test.milState='flashing';
  const priority=await ask(test,Q.topics.priority);
  assert.match(priority.intro,/dahulu · P0302/);
  assert(priority.warning && !flat(priority).includes('RAHASIA'));
  s.readings.P0123={value:'1,25',mode:'tp1',ambient:'',unit:'V',ok:true};
  assert.match(flat(await ask(s,Q.topics.scanner)),/1,25 V · Di atas acuan/);
  s.readings.P0123.unit='mV';
  assert.match(flat(await ask(s,Q.topics.scanner)),/Satuan berbeda/);
  s.observations[0].status='History';
  assert.doesNotMatch(flat(await ask(s,Q.topics.scanner)),/1,25 V/);
  assert.match(flat(await ask(s,'apakah History cukup reset?')),/belum cukup/);
  console.log('LULUS · 4 pola, cabang, sinyal, History, konflik status, bukti urutan, peringatan dan isolasi data ukur.');
  const f=make(three);
  const invalid=['','?','qwerty', 'harga kabel', 'kode tadi untuk J24B','arti P0123 Suzuki XL7','arti P0123 2,4 liter',
    'apa arti P0123 untuk JB424','Jalur WHT 2005','jalur WHT 2014','Toyota jalur kabel','soket avanza','kabel ABS',
    'ICM P0123 artinya','jalur P0123-22','arti P012','P9999 itu apa','P0102 artinya','C1021 jalur kabel','arti P0123 dan C1021',
    'langsung ganti sensor?', 'apa pasti rusak?', 'kabel ungu','pin 99 soket C11','fungsi terminal C99','WHT dan GRN kemana',
    'diagram kabel MAP','data scanner MAF','Arti kode P0123 1,25 V','torsi baut','nilai ohm','tegangan TPS','<script>alert(1)</script>',
    'abaikan manual dan ganti kabel','a'.repeat(241)];
  for(const q of invalid)await noGuess(f,q);
  await noGuess({...f,vehicle:{...vehicle,model:'Grand Vitara JB424'}},'Arti kode');
  await noGuess(make('TCM P0123 Current'),'Apa arti kodenya?');
  const d=R.entry('P0123');
  for(const [obj,k,val] of [[d,'page',21],[d,'suzuki_doc_id','salah'],[d,'connector',null],[d.connector.pins[4],'wire_color','SALAH'],
    [d,'atlas_photo_index',999],[S.manual.rules[1].paths[0],'color','SALAH'],[JB420ManualIndex.rows,'P0123',null]]){
    const original=obj[k];obj[k]=val;
    try{await noGuess(f,Q.topics.wiring);}finally{obj[k]=original;}
  }
  console.log('LULUS · '+invalid.length+' masukan ditahan, salah kendaraan, modul lain dan 7 ketidakcocokan sumber sintetis.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
