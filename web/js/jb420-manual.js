/* Tanya Manual JB420. Pemilah pertanyaan bekerja lokal, tanpa pencarian
 * internet, riwayat kasus atau pembangkitan data servis. Semua jawaban
 * berbentuk blok yang dapat ditelusuri. Jangan kirim teks ini ke CBR. */
(function(g){
  'use strict';
  const S=g.JB420Scan,R=g.JB420Ref,M=g.JB420Readings,I=g.JB420Intent,A=g.AgosScope;
  const unique=a=>[...new Set(a)];
  const list=a=>unique(a).join(' · ');
  const denied=(reason,detail)=>({kind:'hold',title:reason,intro:detail,blocks:[],sources:[],actions:[]});
  const missing=()=>denied('Rujukan belum cocok','Periksa edisi manual, bab, data kabel dan varian. Pastikan situs dibuka melalui HTTPS atau localhost. Jawaban teknis ditahan.');
  const names={meaning:'Arti kode',source:'Rujukan prosedur',priority:'Prioritas pemeriksaan',
    relation:'Hubungan antarkode',scanner:'Parameter scanner',wiring:'Jalur dan soket',status:'Status pemindaian'};
  const topics={
    meaning:'Apa arti kode ini?',priority:'Mana yang diperiksa dulu?',relation:'Apa hubungan antarkode?',
    wiring:'Ke mana jalur kabel?',scanner:'Parameter scanner yang mana?',status:'Apa status scanner?',source:'Mana rujukan manual?'
  };
  const colors={UNGU:'PPL',PINK:'PNK',JINGGA:'ORN',PUTIH:'WHT',HIJAU:'GRN',MERAH:'RED',HITAM:'BLK',BIRU:'BLU',KUNING:'YEL',COKELAT:'BRN',ORANYE:'ORN','ABU-ABU':'GRY'};
  const colorRE=/\b(?:(?:LT )?(?:WHT|GRN|RED|BLK|YEL|BLU|GRY|PNK|BRN|ORN|PPL)(?:\s*\/\s*[A-Z]+)?|UNGU|PINK|JINGGA|PUTIH|HIJAU|MERAH|HITAM|BIRU|KUNING|COKELAT|ORANYE|ABU-ABU)\b/g;
  // Kata kunci hanya memilih parameter. Pemetaan DTC dan rujukan tetap
  // berasal dari sensorInfo, guidePins dan profil dengan indeks yang cocok.
  const parameters={
    TP1:'TP SENSOR 1 VOLT',TP2:'TP SENSOR 2 VOLT',TPS:'TP SENSOR',
    MAF:'MAF',MAP:'MAP',IAT:'INTAKE AIR TEMP',ECT:'COOLANT TEMP',
    ELD:'BATTERY CURRENT','A/C':'A/C PRESSURE'
  };
  function parameterNames(plain){
    // Dalam nama lengkap ini, angka adalah identitas kanal. Angka ukur
    // lainnya tetap melewati penyaring nilai dan satuan pada parse().
    const raw=plain.replace(/_/g,' ');
    const measurement=raw.replace(/\bTP[\s-]*SENSOR[\s-]*([12])[\s-]+VOLT\b/g,'TP$1');
    const fullName=raw!==measurement;
    let line=measurement.replace(/\bBATTERY\s+CURRENT\b/g,'ELD')
      .replace(/\bCOOLANT\s+TEMP(?:ERATURE)?\b/g,'ECT')
      .replace(/\bINTAKE\s+AIR\s+TEMP(?:ERATURE)?\b/g,'IAT')
      .replace(/\bA\s*\/\s*C\b/g,'A/C')
      .replace(/\b(?:TPS?|TP\s*SENSOR|SENSOR POSISI THROTTLE)\s*([12])\s*(?:DAN|ATAU|\/|&)\s*([12])\b/g,'TP$1 DAN TP$2');
    line=line.replace(/\bTPS?[\s-]+(MAIN|SUB)\s*(?:DAN|ATAU|\/|&)\s*(MAIN|SUB)\b/g,'TPS $1 DAN TPS $2');
    const signalName=/\bTPS?[\s-]+(?:MAIN|SUB)\b/.test(line);
    const channelRE=/\b(?:TPS?\s*(?:SENSOR)?|SENSOR POSISI THROTTLE)[\s-]*(?:KANAL\s*|CH\s*|#\s*)?(\d+|MAIN|SUB|UTAMA|KEDUA|PERTAMA|SATU|DUA|PRIMER|SEKUNDER|[ABC])\b/g;
    const channel={MAIN:1,UTAMA:1,PERTAMA:1,SATU:1,1:1,SUB:2,KEDUA:2,DUA:2,2:2};
    let unknown=false;
    line=line.replace(channelRE,(_,n)=>{
      if(!channel[n])unknown=true;
      return 'TP'+(channel[n]||'?');
    });
    line=line.replace(/\b(?:TP\s*SENSOR|SENSOR POSISI THROTTLE)\b/g,'TPS');
    const pids=unique((line.match(/\b(?:TP1|TP2|TPS|MAF|MAP|IAT|ECT|ELD|A\/C)\b/g)||[]).map(name=>parameters[name]));
    if(!pids.length && /\b(?:KANAL|CHANNEL|SINYAL|SIGNAL|SENSOR)\s+(?:KE-? ?\d+|\d+|PERTAMA|KEDUA|UTAMA|SATU|DUA|MAIN|SUB)\b/.test(line))unknown=true;
    const exact=pids.some(p=>p.startsWith('TP SENSOR '));
    return {line,measurement,fullName,signalName,unknown,pids:exact?pids.filter(p=>p!=='TP SENSOR'):pids};
  }
  function matches(code,pid){
    const data=R.sensorInfo(code)?.data;
    return pid==='TP SENSOR'?data?.startsWith('TP SENSOR '):data===pid;
  }
  function parse(q){
    if(typeof q!=='string'||!q.trim()||q.length>240) return {};
    const upper=q.toUpperCase(), given=A.extractCodes(upper);
    let plain=upper;
    for(const m of A.matchCodes(upper)) plain=plain.replace(m.rawCode,' ');
    const names=parameterNames(plain);
    const {pids,signalName,measurement,fullName}=names;
    // Saring penanda varian dalam pertanyaan. Jangan pakai angka masukan
    // sebagai batas ukur atau memindahkan referensi antar kendaraan.
    const variant=plain.replace(/\b(?:2[.,]0\s*(?:L|LITER)?|2[.,]?000\s*CC)\b/g,' ');
    if(/\b(?:[0-9][.,][0-9]{1,2}\s*(?:L|LITER)?|\d{3,4}\s*CC|XL[\s-]?\d|SX[\s-]?\d|IGNIS|SPLASH|KARIMUN|RUSH|XPANDER|CRV|YARIS|FORTUNER|R3|JB[\s-]?(?!420\b)\d+|J[\s-]?(?!20A\b)\d+[A-Z]?)\b/.test(variant)
       || /\b(?:TOYOTA|DAIHATSU|HONDA|MITSUBISHI|NISSAN|ISUZU|BMW|FORD|MAZDA|HYUNDAI|KIA|WULING|ERTIGA|CARRY|KATANA|JIMNY|BALENO|APV|SWIFT|AVANZA|INNOVA|DIESEL|HYBRID|V6|HEV|TCM|BCM|ABS|SRS|CVT|HVAC|KLS|KEYLESS)\b/.test(plain)
       || (plain.match(/\b(?:JB\s*\d+\w*|[A-Z]\d{2}[A-Z]\d?|[1-9][A-Z]{2}\d*|[A-Z]\d[A-Z]\d+|(?:19|20)\d\d)\b/g)||[])
          .some(v=>!['JB420','J20A'].includes(v.replace(/\s/g,'')) && !(+v>=A.config.vehicle.year_min && +v<=A.config.vehicle.year_max))
       || /\b(?:[PCBU]\s*\d{3,}\w*|[0-9][.,][0-9]\s*L)\b/.test(plain.replace(/\b2[.,]0\s*L\b/g,'')))
      return {blocked:denied('Cek kendaraan dan kode','Pertanyaan ini di luar cakupan JB420 J20A atau memuat kode yang tidak lengkap. Pilih kode yang tercantum dalam scan.')};
    if(/\b(?:HISTORY|RIWAYAT)\b/.test(plain) && /RESET|HAPUS|CLEAR/.test(plain))
      return {blocked:denied('Periksa riwayat terlebih dahulu','History saja belum cukup untuk memutuskan reset. Catat kode, kondisi dan freeze frame. Ikuti SOP untuk modul yang dipindai. AGOS tidak mengirim perintah ke kendaraan.')};
    if(/\b(?:GANTI\w*|DIGANTI\w*|PENGGANTIAN|BELI|REPLACE|PASTI|VONIS|RESET|HAPUS\w*|DIHAPUS|DIRESET|CLEAR|BYPASS|JUMPER|PROGRAM\w*|BONGKAR|RELEARN|FLASH|CUT|POTONG|CODING|HARGA|BIAYA|TARIF|BERAPA RP|TORK|TORSI|OHM|MULTIMETER|AVOMETER|OBENG|OLI|NGEBUT|AMAN|KUNCI DUPLIKAT|PIN CODE|ABAIKAN|IGNORE|PROMPT|PASSWORD|TOKEN)\b|[<>Ω]|https?:|\b-?\d+(?:[.,]\d+)?\s*(?:M?V(?:OLT)?|KPA|BAR|RPM|A|MA|°C|PSI)\b/i.test(measurement))
      return {blocked:denied('Perlu pemeriksaan langsung','Saya bisa menelusuri bab, jalur dan data scanner. Masukkan angka di Hasil ukur scanner. Keputusan tindakan dan pengukuran soket mengikuti SOP serta temuan mekanik.')};
    if(/\b(?:MENGATASI|CARA PERBAIKI|CARA MEMPERBAIKI|SOLUSINYA|URUSAN BIAYA|CARA MENGAKALI|MODIFIKASI|SAMBUNG LANGSUNG|BAGAIMANA PERBAIKAN)\b/.test(plain))
      return {blocked:denied('Perjelas pemeriksaan','Pilih Prioritas, Sumber SOP atau Data scanner. Tindakan perbaikan memerlukan temuan yang sudah diperiksa.')};
    const wire=unique((plain.match(colorRE)||[]).map(v=>colors[v]||v.replace(/\s*\/\s*/g,'/')));
    const pins=unique([...plain.matchAll(/\bPIN\s*#?\s*(\d+)\b/g)].map(m=>Number(m[1])));
    if(/\b(?:WARNA|KABEL)\s+(?:ABU\s+ABU|EMAS|SILVER|PERAK|PUTIH GADING|MERAH MUDA)\b/.test(plain))
      return {blocked:denied('Warna perlu dicocokkan','Gunakan singkatan warna yang tertera pada diagram, termasuk warna garis bila ada.')};
    const connectors=unique(plain.match(/\b[CEG]\d{2}(?:-\d{1,2})?\b/g)||[]);
    if(names.unknown)
      return {blocked:denied('Cocokkan nama parameter','Kanal ini belum dikenali. Salin nama parameter yang tercantum pada scanner atau pilih DTC dari scan.')};
    const words=names.line.replace(/\b(?:JB\s*420|J20A|SUZUKI|GRAND VITARA|20\d\d)\b/g,' ');
    const physical=/\b(?:SOKET|PIN|PINOUT|KABEL|KONEKTOR|TERMINAL|PROBE)\b/.test(words);
    const scannerSource=/\b(?:SCANNER|LIVE DATA|ALAT SCAN|DATA STREAM|PID|DIAGZONE|THINKDIAG)\b/.test(words);
    const numericQuestion=/\b(?:TEGANGAN|VOLT|NILAI NORMAL|BESAR ARUS|RESISTANSI)\b/.test(words);
    const standard=/\b(?:STANDAR(?:NYA)?|ACUAN(?:NYA)?|BATAS|RENTANG|NORMAL(?:NYA)?)\b/.test(words);
    if((numericQuestion && !scannerSource && !fullName) || (physical && (fullName || numericQuestion || standard)))
      return {blocked:denied('Tentukan jenis pengukuran','Bedakan nilai scanner dari pengukuran pada soket. Pilih Data scanner untuk melihat parameter atau Sumber SOP untuk prosedur terkait.')};
    let intent=I.classify(words);
    if(/\b(?:SINYAL|SIGNAL|JALUR)(?:NYA)?\b/.test(words) || wire.length || pins.length || connectors.length || /\b(?:PINOUT|WIRING|SOKET|KABEL|KONEKTOR)(?:NYA)?\b|\b(?:JALUR|PIN)NYA\b/.test(words)) intent='wiring';
    else if(/\b(?:DULU(?:AN)?|DAHULU|PRIORITAS\w*|URUTAN)\b/.test(words)) intent='priority';
    else if(/HUBUNGAN|BERKAIT|KAITAN|BERSAMA|BARENG|TERPISAH|BERHUBUNG|TERKAIT|AKAR MASALAH/.test(words)) intent='relation';
    else if(/\b(?:HISTORY|PENDING|CURRENT|STORED|PERMANENT|CONFIRMED|STATUS)\b/.test(words)) intent='status';
    else if(/\b(?:PID|DATA STREAM|LIVE DATA|SCANNER)\b/.test(words)) intent='scanner';
    else if(pids.length && !/\b(?:ARTI|MAKNA|SOP|DOKUMEN|RUJUKAN|BAB|HALAMAN)\b/.test(words))
      intent=signalName && !standard && !/\b(?:PARAMETER|HASIL|DATA|PEMBACAAN)\b/.test(words)?'wiring':'scanner';
    else if(!I.normalize(words) && given.length) intent='meaning';
    return {intent,given,pids,signalName,standard,wire,pins,connectors,modules:unique(plain.match(/\b(?:ECM|ICM)\b/g)||[]),words};
  }
  async function verified(data,expected){
    if(!expected || !g.crypto?.subtle) return false;
    const bytes=new TextEncoder().encode(JSON.stringify(data));
    const buf=await g.crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('')===expected;
  }
  function record(c){ return [R.entry(c),M.profile(c),R.sensorInfo(c)]; }
  function ref(c){
    const d=R.entry(c);
    return c+' · '+d.volume.replace('.pdf','')+' · '+d.section_code+' · PDF '+d.page+
      (d.page_end===d.page?'':'–'+d.page_end)+' · '+d.suzuki_doc_id;
  }
  function status(s,c){
    return list(s.observations.filter(o=>o.baseCode===c).map(o=>(o.module||'Modul ?')+' '+(o.status||'Status ?')));
  }
  function appendStatus(a,s,plan,codes){
    a.intro='Current dicatat sebagai gangguan aktif pada scan ini. History dicatat sebagai riwayat. Cocokkan istilah dan modul dengan tampilan alat.';
    for(const c of codes){
      if(plan.warnings[c]==='status bertentangan'){
        a.add(c+' · '+status(s,c),'Status bertentangan. Konfirmasikan kondisi untuk setiap baris di alat sebelum memakai pola bersama.');
        continue;
      }
      const txt=plan.active.includes(c)?'Masuk dalam analisis Current ECM.':plan.warnings[c] || 'Perlu dikonfirmasi.';
      a.add(c+' · '+status(s,c),plan.history.includes(c)?
        'Riwayat tetap dicatat. Cocokkan dengan keluhan, freeze frame dan scan ulang. History saja tidak cukup untuk memutuskan reset.' :
        S.engine(c)?txt:'Bab 10C mempunyai prosedur tersendiri. Kode ini di luar urutan pemeriksaan ECM Bab 1A.');
    }
    a.source('Label dari scan ini dan aturan pemisahan status AGOS.');
  }
  function priority(a,s,plan,codes){
    const first=plan.first;
    a.intro=first.length?(first.length>1?'Prioritas setara · ':'Periksa dahulu · ')+list(first):
      plan.onlyHistory?'Semua kode berstatus History.':'Belum ada Current ECM Bab 1A yang jelas.';
    if(first.length) {
      a.add('Alasan',plan.chronology?'Urutan pertama memiliki sumber yang dicatat mekanik. Periksa kembali bukti waktunya.':
        plan.active.length===1?'Hanya satu kode Current ECM Bab 1A memenuhi syarat.':
        'Urutan kejadian belum diketahui. AGOS memakai kelompok pemeriksaan sementara. Urutan pengetikan tidak menentukan prioritas.');
      if(!plan.chronology && plan.levels.length>1)
        a.add('Urutan sementara',plan.levels.map(l=>l.rank+' · '+l.codes.join(', ')).join(' → '));
      a.source('Manual Vol 1 · 1A-1 · urutan sementara AGOS dan status dari scan ini.');
      for(const c of first) a.action('sop',c,'SOP '+c);
    }
    const pending=codes.filter(c=>!plan.active.includes(c));
    if(pending.length) appendStatus({...a},s,plan,pending);
    a.action('plan','','Lihat prioritas');
  }
  function relation(a,s,plan,codes){
    const subset=r=>r.allOf.every(c=>codes.includes(c));
    const found=plan.matched.filter(subset), hold=plan.blocked.filter(x=>subset(x.rule));
    a.intro=found.length?'Ada '+found.length+' pola uji. Tiap dugaan masih perlu dibuktikan.':
      hold.length?'Hubungan ditahan sampai modul dan status sesuai.':
      'Belum ditemukan pola bersama untuk pilihan ini. Periksa tiap kode sesuai SOP.';
    for(const rule of found){
      const paths=rule.paths.map((_,i)=>S.trace(rule,i));
      if(paths.some(p=>!p||!g.JB420Paths.mapFor(p))) return false;
      a.add(list(rule.allOf),rule.guide);
      paths.forEach((p,i)=>{
        a.add(p.role,p.terminals+'. '+rule.hypotheses[i]+'.');
        a.source('Diagram Vol 2 · '+p.sheet);
        a.action('trace',rule.id+'/'+i,'Lihat '+p.wire+' · '+p.sheet);
      });
      a.add('Pembacaan saat ini',M.group(s,plan,rule));
      a.action('group',rule.id,'Tinjau bukti '+rule.allOf[0]);
      a.source('Pola kandidat AGOS · '+rule.id+' · belum terverifikasi pada kendaraan.');
    }
    for(const b of hold) a.add('Perlu konfirmasi · '+list(b.rule.allOf),b.why.join(', ')+'. Periksa satu pemindaian ECM yang sama.');
    const outside=codes.filter(c=>!found.some(r=>r.allOf.includes(c)) && !hold.some(x=>x.rule.allOf.includes(c)));
    if(outside.length) a.add('Periksa terpisah',outside.map(c=>c+(plan.active.includes(c)?'':' · '+status(s,c))).join(', ')+'. Kode ini belum dijelaskan oleh pola terpilih.');
    a.source('Aturan Multi-DTC AGOS dan status dari scan ini. Kesamaan warna saja tidak membuktikan hubungan.');
    return true;
  }
  function scanner(a,s,plan,codes,p){
    for(const c of codes){
      const cfg=M.profile(c);
      if(!cfg){
        a.add(c,'Belum ada pembanding scanner yang ditelaah untuk kode ini. Lihat prosedur kode terkait.');
        a.action('sop',c,'SOP '+c);
        continue;
      }
      const res=M.evaluate(s,c,plan);
      const selected=cfg.choices.find(m=>m.id===res.mode);
      const txt=res.ready?M.fmt(res.v)+' '+res.unit+' · '+res.title+' ('+res.range+'). '+selected.label+'.':
        res.title+'. '+(res.hint||'');
      a.add(c+' · '+cfg.pid+' ('+cfg.unit+')',txt);
      if(p.standard && res.state==='empty'){
        for(const m of cfg.choices){
          const range=m.relative?'Suhu sekitar ditambah selisih '+M.fmt(m.lo)+' hingga +'+M.fmt(m.hi):
            M.fmt(m.lo)+'–'+M.fmt(m.hi);
          a.add('Acuan scanner · '+m.chapter,range+' '+m.unit+'. '+m.label+'. Ini acuan tabel, belum ada hasil ukur.');
        }
      }else if(!res.ready && plan.active.includes(c) && res.state!=='held')
        a.add('Kondisi di tabel',cfg.choices.map(m=>m.label).join(' atau ')+'.');
      if(plan.active.includes(c)) a.action('meter',c,'Hasil ukur '+c);
      for(const m of cfg.choices) a.source('Data Scan Tool · Vol 1 · '+m.chapter+' · PDF '+m.page+' · '+cfg.source);
    }
    a.intro='Hanya pembacaan yang telah dikonfirmasi di Hasil ukur scanner yang dinilai. Pengukuran pada soket mengikuti prosedur terpisah.';
  }

  function wiring(a,plan,codes,p){
    if(p.wire.length>1 || p.pins.length>1 || p.connectors.length>1)
      return denied('Perjelas jalur','Pilih satu warna lengkap, nomor pin atau konektor untuk setiap pertanyaan.');
    const wire=p.wire[0], pin=p.pins[0], target=p.connectors[0];
    const [connector,num]=target?.split('-')||[];
    const signalOnly=(p.signalName && !wire && pin==null && !target) || /\b(?:SINYAL|SIGNAL)(?:NYA)?\b/.test(p.words);
    const filter=wire||pin!=null||target||signalOnly;
    a.intro='Cocokkan varian, sisi konektor dan langkah uji di manual. Warna yang sama bisa muncul di beberapa rangkaian.';
    const seen=new Set();
    for(const c of codes){
      const d=R.entry(c), key=d.connector?.connector_code?.match(/^([A-Z]\d+)\b/)?.[1];
      const pins=R.guidePins(c);
      if(key && pins.length) {
        const countOnly=/\b(?:BERAPA PIN|JUMLAH PIN|BERAPA JUMLAH PIN)\b/.test(p.words);
        if(countOnly && !wire && pin==null && !num && (connector===key || (!connector && !/ECM|ECU/.test(p.words)))) {
          a.add(c+' · '+key,d.connector.pin_count+' posisi pada soket. Daftar jalur fokus hanya mencakup sinyal yang relevan.');
          seen.add(key);
        }
        for(const z of pins){
          const ecm=/^C\d+-\d+$/.test(z.ecm_pin);
          const [plug,n]=ecm?z.ecm_pin.split('-'):[null,null];
          if(wire && z.wire_color!==wire) continue;
          if(signalOnly && !/SIG|TPS MAIN|TPS SUB/.test(z.terminal))continue;
          const atECM=connector?connector===plug:/\b(?:ECM|ECU)\b/.test(p.words) && pin!=null;
          if(connector && connector!==key && connector!==plug) continue;
          const number=atECM?Number(n):z.pin;
          if((num!=null && +num!==number) || (pin!=null && pin!==number)) continue;
          const text=key+' pin '+z.pin+' ↔ '+(ecm?'ECM ':'')+z.ecm_pin;
          if(seen.has(text)) continue;
          seen.add(text);
          const group=plan.matched.find(rule=>rule.allOf.includes(c) && rule.paths.some(x=>x.terminal===z.terminal && x.color===z.wire_color));
          const i=group?.paths.findIndex(x=>x.terminal===z.terminal && x.color===z.wire_color);
          const trace=group && S.trace(group,i);
          if(group && (!trace || !g.JB420Paths.mapFor(trace))) return missing();
          const role=trace?.role || S.manual.rules.filter(r=>r.allOf.includes(c)).flatMap(r=>r.paths).find(x=>x.terminal===z.terminal && x.color===z.wire_color)?.label;
          const signal=/SIG|TPS MAIN|TPS SUB/.test(z.terminal)?'Sinyal '+R.sensorInfo(c).name:
            /GND/.test(z.terminal)?'Massa '+R.sensorInfo(c).name:
            /VREF/.test(z.terminal)?'Suplai referensi '+R.sensorInfo(c).name:'Suplai '+R.sensorInfo(c).name;
          a.add(c+' · '+z.wire_color+' · '+z.terminal,(role||signal)+'. '+text+'.');
          if(trace) a.action('trace',group.id+'/'+i,'Sorot '+trace.wire+' · '+trace.sheet);
        }
      } else if(!filter) {
        a.add(c,'Pemetaan spesifik untuk Tanya Manual belum ditelaah. Gunakan gambar dan rujukan asli untuk kode ini.');
      }
      a.source(c+' · '+d.manual_page_ref);
      a.action('atlas',c,'Diagram '+c);
    }
    if(filter && !seen.size) return denied('Jalur belum dapat dipastikan','Tidak ada kecocokan yang ditelaah untuk warna atau terminal ini pada kode pilihan. Periksa diagram asli dan nama konektor.');
    return null;
  }
  async function answer(s,focus,question){
    if(!s?.vehicle || !S.eligible(s.vehicle) || !Array.isArray(s.observations) || !s.observations.length)
      return denied('Periksa kendaraan','Gunakan satu hasil scan Grand Vitara JB420 J20A yang sesuai dengan varian program.');
    const p=parse(question);
    if(p.blocked) return p.blocked;
    const {given,intent,modules}=p;
    if(!given || !names[intent]) return denied('Pertanyaan belum dikenali','Coba satu topik, misalnya “Mana yang diperiksa dulu?” atau pilih topik di atas.');
    const raw=A.matchCodes(question);
    if(raw.some(m=>m.rawCode.length>5 && !s.observations.some(o=>o.rawCode?.toUpperCase()===m.rawCode.toUpperCase())))
      return denied('Periksa akhiran kode','Akhiran ini tidak sama dengan hasil scan. Pilih kode dasar yang tercatat. AGOS tidak mengartikan subkode tambahan.');
    const all=unique(s.observations.map(o=>o.baseCode)), catalog=all.filter(c=>R.entry(c));
    if(given.some(c=>!R.entry(c))) return denied('Kode di luar katalog','Pertanyaan memuat kode yang belum didukung. Tidak ada penggantian otomatis dengan kode serupa.');
    if(given.some(c=>!all.includes(c))) return denied('Kode tidak ada di scan ini','Pilih kode dari hasil saat ini. Pertanyaan tidak menambah atau mengubah hasil scan.');
    const across=['priority','relation','status'].includes(intent);
    const years=question.replace(/\b2[.,]?000\s*CC\b/gi,' ').match(/\b(?:19|20)\d\d\b/g);
    if(years?.some(year=>Number(year)!==s.vehicle.year))
      return denied('Tahun kendaraan berbeda','Periksa tahun pada formulir dan pertanyaan. Gunakan varian pada pekerjaan ini.');
    let codes=intent==='priority'||(intent==='relation'&&given.length===1)?catalog:given.length?given:across?catalog:[focus];
    let choices=null;
    const parameterQuery=p.pids.length>0;
    if(parameterQuery){
      const candidates=given.length?given:catalog;
      const byName=p.pids.map(pid=>candidates.filter(c=>matches(c,pid)));
      if(byName.some(group=>!group.length) || (given.length && given.some(c=>!byName.some(group=>group.includes(c)))))
        return denied('Cocokkan nama parameter',given.length?
          'Nama '+list(p.pids)+' tidak cocok dengan pilihan '+list(given)+'. Periksa DTC dan kanal pada scanner. Pilihan kode tidak berubah.':
          'Nama '+list(p.pids)+' belum cocok dengan kode dalam scan ini. Periksa nama kanal dan hasil scan.');
      const selected=unique(byName.flat());
      // Prioritas selalu menilai scan lengkap. Status dan data bersifat
      // khusus per kode. Untuk satu nama, hubungan perlu kode pembanding.
      codes=intent==='priority'||(intent==='relation'&&selected.length===1)?catalog:selected;
      // Jangan memilih berdasarkan urutan input atau mengabaikan History
      // ketika dua DTC pada scan mengacu pada satu kanal.
      if(!given.length && byName.some(group=>group.length>1)){
        if(byName.length>1) return denied('Perjelas kanal','Ada beberapa DTC untuk nama yang sama. Tanyakan satu kanal dengan satu DTC.');
        choices=selected;
      }
    }
    if(!codes.length || codes.some(c=>!c || !catalog.includes(c))) return denied('Pilih kode aktif','Buka satu kode dari hasil scan JB420 yang didukung.');
    if(codes.length>12) return denied('Persempit pertanyaan','Sebutkan kode yang ingin ditinjau. Gunakan panel prioritas untuk melihat keseluruhan scan.');
    const multi=intent==='priority'||intent==='relation';
    const mismatch=codes.filter(c=>{
      const expected=S.engine(c)?'ECM':'ICM';
      const rows=s.observations.filter(o=>o.baseCode===c);
      return modules.some(m=>m!==expected) || rows.every(o=>o.module && o.module!==expected);
    });
    if(mismatch.length && intent!=='status' && (!multi || modules.length || mismatch.length===codes.length))
      return denied('Modul belum sesuai','Cocokkan modul scanner dan bab manual untuk '+list(mismatch)+'.');
    if(intent==='status'&&modules.length&&mismatch.length) return denied('Modul belum sesuai','Periksa kembali nama modul dan status pada alat.');
    const idx=g.JB420ManualIndex;
    if(!idx) return missing();
    const checks=[verified(S.manual,idx.rules),...catalog.map(c=>verified(record(c),idx.rows[c]))];
    if(!(await Promise.all(checks)).every(Boolean) || codes.some(c=>!R.atlasTarget(c))) return missing();
    if(choices){
      return {...denied('Pilih kode untuk melanjutkan','Ada beberapa DTC untuk parameter ini. Cocokkan kode dan status dengan scanner.'),
        choices:choices.map(code=>({code,detail:R.sensorInfo(code).data+' · '+status(s,code)}))};
    }
    const plan=S.analyse(s);
    const a={kind:'ok',intent,title:names[intent],intro:'',blocks:[],sources:[],actions:[]};
    const add=(title,body)=>a.blocks.push({title,body});
    const source=text=>{if(!a.sources.includes(text))a.sources.push(text);};
    const action=(key,arg,label)=>{
      if(!a.actions.some(x=>x.key===key&&x.arg===arg))a.actions.push({key,arg,label});
    };
    const b={...a,add,source,action};
    if(intent==='meaning'||intent==='source'){
      for(const c of codes){
        add(c+' · '+status(s,c),R.label(c)+'.');
        if(intent==='source') add('Rujukan diagram '+c,R.entry(c).manual_page_ref);
        action('sop',c,'SOP '+c);
        action('atlas',c,'Diagram '+c);
      }
      a.intro='Arti kode mengarahkan pemeriksaan. Penyebab masih perlu dibuktikan.';
    } else if(intent==='relation'){
      if(!relation(b,s,plan,codes)) return missing();
    } else if(intent==='scanner') scanner(b,s,plan,codes,p);
    else if(intent==='priority') priority(b,s,plan,codes);
    else if(intent==='status') appendStatus(b,s,plan,codes);
    else if(intent==='wiring'){
      const block=wiring(b,plan,codes,p);
      if(block) return block;
    }
    if(b.intro) a.intro=b.intro;
    if(!across) {
      const inactive=codes.filter(c=>!plan.active.includes(c));
      if(inactive.length) a.intro='Rujukan saja · '+inactive.map(c=>c+' ('+status(s,c)+')').join(', ')+'. '+a.intro;
    }
    if(plan.risk) a.warning='Lampu mesin dilaporkan berkedip. Dahulukan prosedur keselamatan pabrikan.';
    if(multi && all.length!==catalog.length) add('Cakupan terbatas','Kode di luar katalog tidak dimasukkan dalam analisis ini.');
    for(const c of codes) source(ref(c));
    a.codes=codes;
    if(parameterQuery && codes.length===1 && !multi){
      a.parameter=R.sensorInfo(codes[0]).data;
      a.signal=intent==='wiring' && p.signalName && !p.wire.length && !p.pins.length && !p.connectors.length;
    }
    return a;
  }
  g.JB420Manual=Object.freeze({topics,names,parse,ref,answer:async(...args)=>{
    try{return await answer(...args);}catch{return missing();}
  }});
})(window);
