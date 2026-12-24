// AGOS • uji kelayakan. Nama sementara dari katalog lokal JB420, tanpa ambang ukur.
const Pilot = (() => {
  const el = id => document.getElementById(id);
  const read = id => el('input-'+id)?.value.trim() || '';
  const catalog = {
    P0302:['Misfire silinder 2','1A-111','Bandingkan penghitung tiap silinder pada kondisi yang sama. Periksa apakah kenaikannya terpusat di silinder 2.','m1 m2 m3 m4 stft ltft'],
    P0171:['Campuran terlalu kurus • Bank 1','1A-101','Catat kedua koreksi bahan bakar bersama status sistem. Bandingkan hanya rekaman pada kondisi yang setara.','stft ltft loop maf map af'],
    P0335:['Rangkaian sensor posisi poros engkol','1A-115','Periksa apakah scanner menangkap putaran saat starter. Bedakan dengan putaran idle.','crank'],
    P0131:['Sinyal sensor depan • Bank 1 Sensor 1','1A-94','Cocokkan tipe sensor dan satuan. Arus A/F dalam mA berbeda dari tegangan O2 dalam V.','af active loop stft ltft'],
    P0480:['Rangkaian kendali kipas 1','1A-133','Bandingkan perintah kipas dengan respons aktual yang diamati dan suhu pendingin.','fan ect'],
    C1021:['Sinyal kecepatan roda kanan depan • ABS','4E-20','Bandingkan empat roda dari satu rekaman ABS. Konfirmasi varian modul dan posisi roda pada manual. Panduan terminal ditahan.','fl fr rl rr'],
    P0118:['Sinyal tinggi pada rangkaian suhu pendingin','1A-85','Catat suhu pendingin dan udara masuk setelah mesin dingin pada waktu yang sama.','ect iat']
  };
  const images={
  "C1021": [
    "img/jb420_wiring/v2_f2_abs_p1_9a86.webp",
    "Vol 2 Bab 9A-86 s/d 9A-87 (F-2) & Vol 1 Bab 4E-4"
  ],
  "P0118": [
    "img/jb420_wiring/v1_ect_p0116_1a81.webp",
    "Vol 1 Bab 1A-81 (Fig I5JB0A110038-01) & Vol 2 Bab 9A-44"
  ],
  "P0131": [
    "img/jb420_wiring/v1_af_p0131_1a94.webp",
    "Vol 1 Bab 1A-94 (Fig I5JB0A110044-02) & Vol 2 Bab 9A-43"
  ],
  "P0171": [
    "img/jb420_wiring/v1_p0171_ref_1a101.webp",
    "Vol 1 Bab 1A-101 (Fig I5JB0A110044-02)"
  ],
  "P0302": [
    "img/jb420_wiring/v2_a3_pengapian_9a41.webp",
    "Vol 2 Bab 9A-41 (A-3) & Vol 1 Bab 1H-2"
  ],
  "P0335": [
    "img/jb420_wiring/v1_ckp_p0335_1a115.webp",
    "Vol 1 Bab 1A-115 (Fig I5JB0A110047-02) & Vol 2 Bab 9A-45"
  ],
  "P0480": [
    "img/jb420_wiring/v2_a4_pendingin_9a42.webp",
    "Vol 2 Bab 9A-42 (A-4) & Vol 1 Bab 1A-133"
  ]
};
  const assetBase=new URL('../',document.currentScript.src);
  const labels={advance:'Sudut pengapian (° BTDC)',rpm:'RPM',o2:'O₂ (V)',stft:'STFT (%)',ltft:'LTFT (%)',map:'MAP (kPa)',maf:'MAF (g/s)',ect:'ECT (°C)',af:'A/F B1 S1 (mA)',active:'Aktivasi A/F',loop:'Fuel system B1',crank:'RPM saat starter',fan:'Perintah kipas 1',iat:'IAT (°C)',fl:'FL · kiri depan (km/jam)',fr:'FR · kanan depan (km/jam)',rl:'RL · kiri belakang (km/jam)',rr:'RR · kanan belakang (km/jam)'};
  for(let i=1;i<=4;i++) labels['m'+i]='Misfire #'+i+' (count)';
  const notice='Beberapa kode memiliki tabel pin sebagai rujukan awal. Data pin dan prosedur ukur masih menunggu telaah teknis. Jangan gunakan ilustrasi untuk menentukan terminal.';
  const codes=()=>[...new Set(read('dtc').toUpperCase().split(/[,;/\s]+/).map(t=>t.replace(/^([PCBU][\dA-F]{4})-?[\dA-F]{2}$/,'$1')).filter(t=>/^(?:[PCBU][0-9A-F]{4}|KLS-\d{1,2})$/.test(t)))].sort();
  const jb=(car={brand:read('brand'),model:read('model'),engine:read('engine'),year:read('year')})=>
    /^suzuki$/i.test(car.brand) && /grand vitara|jb420/i.test(car.model) && /\bJ20A\b/i.test(car.engine) && +car.year>=2006 && +car.year<=2015;
  const personal=()=>window.AgosDataStore?.scope==='mechanic';
  const demo=()=>!personal()&&el('pilot-demo').checked;
  let revision=0,lastKey='';
  function clearResult(){
    revision++;
    lastDiagnosticData=null;
    el('pilot-output').hidden=true;
    el('pilot-output').replaceChildren();
    setDiagStatusBanner(null,'');
  }
  function update(){
    clearResult();
    const list=codes(), known=jb()?list.filter(c=>catalog[c]):[];
    const vehicle=[read('brand'),read('model'),read('year'),read('engine')];
    const key=JSON.stringify([...vehicle,list]);
    if(key===lastKey) return;
    const before=lastKey ? JSON.parse(lastKey) : [];
    const sameVehicle=before.length>0 && before.slice(0,4).every((v,i)=>v===vehicle[i]);
    const keep=sameVehicle ? Array.from(el('pilot-guide').querySelectorAll('input'),e=>[e.id,e.value]) : [];
    lastKey=key;
    const selected=[...new Set(known.flatMap(c=>catalog[c][3].split(' ')))];
    const cards=known.map(c=>{
      const [title,section,why,params]=catalog[c];
      return `<article><strong>${c} · ${title}</strong><small>${c==='C1021'?'ABS':'ECM'} · Katalog JB420 · ${section}</small><p>${why}</p><div class="pills">${params.split(' ').map(k=>`<span>${labels[k]}</span>`).join('')}</div></article>`;
    }).join('');
    if(known.some(c=>/^P030/.test(c)))selected.push('advance','loop');
    const extra=[...new Set(selected)].filter(k=>!el('input-'+k));
    const details=extra.map(k=>`<label>${labels[k]}<input id="pid-${k}" ${['loop','active','fan'].includes(k)?'type="text" maxlength="40"':'type="number" step="any"'} placeholder="Belum dibaca"></label>`).join('');
    let tip=!list.length?'Masukkan kode scanner untuk melihat panduan parameter.':!jb()?'Panduan khusus tersedia untuk Suzuki Grand Vitara JB420, 2006–2015, J20A. Pastikan identitas kendaraan sesuai.':list.filter(c=>!catalog[c]).map(c=>c+' belum memiliki panduan parameter.').join(' ');
    el('pilot-guide').innerHTML=`<div class="pilot-tag">Panduan live data</div>${cards}${tip?'<p>'+tip+'</p>':''}${known.length?'<small>Gunakan nama yang sesuai pada scanner. Kosongkan data yang tidak tersedia. Nol berarti benar-benar terbaca nol.</small><label>Kondisi pembacaan<input id="pid-condition" maxlength="120" placeholder="Contoh: mesin dingin, idle, AC mati"></label><div class="pilot-grid">'+details+'</div>':''}`;
    for(const [id,value] of keep) if(el(id))el(id).value=value;
    for(const input of el('live-panel-bensin').querySelectorAll('input')){
      const active=selected.includes(input.id.slice(6));
      input.parentElement.classList.toggle('pilot-focus',active);
      input.parentElement.style.order=active?'-1':'';
      input.parentElement.hidden=false;

    }
  }
  function notes(){
    return Array.from(el('pilot-guide').querySelectorAll('input')).filter(i=>i.value.trim()).map(i=>i.parentElement.firstChild.textContent+' = '+i.value.trim()).join(' · ');
  }
  function start(sim=false){
    if(personal())sim=false;
    el('pilot-demo').checked=sim;
    el('pilot-mode').textContent=sim?'Simulasi · contoh latihan tidak disimpan':(personal()?'Mekanik · riwayat HP ini':window.AgosResearch?.label()||'Riset lokal · administrator');
    el('pilot-mode').parentElement.classList.toggle('sim',sim);
    lastKey='';update();
  }
  // Rujukan spesifik model. Nomor terminal berasal dari diagram, bukan urutan fisik rongga.
  const part=(ids,ref,rows)=>({ids,ref,rows});
  const connectors=[
    part('P0101 P0102 P0103 P0111 P0112 P0113','Vol. 2 · 9A-44 · PDF 504 / Vol. 1 · 1A-62',[
      ['C13-1','BLU/BLK','Relai utama'],['C13-2','BLU','C37-27'],['C13-3','RED','C37-26'],['C13-4','LT GRN','C37-25'],['C13-5','GRY/GRN','C37-57']]),
    part('P0106 P0107 P0108','Vol. 2 · 9A-44 · PDF 504',[
      ['C12-1','RED/WHT','C37-55'],['C12-2','GRY/GRN','C37-57'],['C12-3','GRY/RED','C37-14']]),
    part('P0116 P0117 P0118','Vol. 2 · 9A-44 · PDF 504 / Vol. 1 · 1A-81',[
      ['C09-1','GRY/GRN','C37-57'],['C09-2','PPL/YEL','C37-24']]),
    part('P0335','Vol. 2 · 9A-45 · PDF 505 / Vol. 1 · 1A-115',[
      ['C20-1','BLK','Massa'],['C20-2','PNK','C37-36'],['C20-3','BLU','C37-51']]),
    part('P0340','Vol. 2 · 9A-45 · PDF 505',[
      ['C08-1','BLK/YEL','Massa'],['C08-2','WHT/RED','C37-52'],['C08-3','BLU/BLK','Relai utama']]),
    part('P0480','Vol. 1 · 1A-133 / Vol. 2 · 9A-44',[
      ['E23-46','RED/BLK','E29-5 · Relai 1']]),
    part('P0030 P0031 P0032 P0131 P0132 P0133 P0134 P0171 P0172 P2195 P2196','Vol. 1 · 1A-94 · PDF 152 / 9A-43 · sisi ECM saja',[
      ['C37-38','WHT','A/F depan'],['C37-37','BLK','A/F depan'],['C37-32','PNK/BLU','Pemanas A/F']]),
    part('P0037 P0038 P0137 P0138 P0140 P0420','Vol. 2 · 9A-43 · PDF 503 · sebagian jalur sensor belakang',[
      ['C15-2','RED','C37-11'],['C15-3','BLK/RED','C37-47'],['C15-4','PNK','Relai pemanas']])
  ];
  const wheel={C1021:'kanan depan',C1022:'kanan depan',C1025:'kiri depan',C1026:'kiri depan',C1031:'kanan belakang',C1032:'kanan belakang',C1035:'kiri belakang',C1036:'kiri belakang'};
  function pinSheet(code,entry) {
    if(/^P030[0-4]$/.test(code)){
      const chosen=+code.slice(-1);
      const rows=[];
      for(const n of chosen?[chosen]:[1,2,3,4]){
        const plug='C'+(39+n);
        const line=['BRN','BRN/BLK','BRN/WHT','BRN/YEL'][n-1];
        const wire='C37-'+(22-n);
        const source=entry('P030'+n)?.connector;
        if(source && (source.pin_count!==3 || source.pins?.length!==3 ||
           !source.connector_code.startsWith(plug+' ') ||
           !source.pins.every((p,i)=>p.pin===i+1 && p.wire_color===['BLK/WHT','BLK/ORN',line][i]) ||
           source.pins[2].ecm_pin!==wire)) return null;
        rows.push([plug+'-1','BLK/WHT','Suplai IG COIL'],[plug+'-2','BLK/ORN','Massa ⑤'],[plug+'-3',line,wire+' · kendali koil '+n]);
      }
      return part(code,'Vol. 2 · 9A-41 · PDF 501 / Vol. 1 · 1A-201',rows);
    }
    return connectors.find(sheet=>sheet.ids.split(' ').includes(code));
  }
  function guidance(code,d){
    if(/^P030[0-4]$/.test(code)){
      const n=+code.at(-1),target=n?'silinder '+n:'beberapa silinder';
      return ['Misfire pada '+target,[
        'Busi, koil atau kabel pengapian pada '+target+'.',
        'Injektor atau rangkaiannya, tekanan dan mutu bahan bakar.',
        'Udara masuk, EGR, kompresi, mekanisme katup atau saluran buang.'
      ],['Simpan freeze frame dan catat kapan misfire muncul. Bandingkan penghitung tiap silinder.',
         'Periksa ketersediaan dan mutu bahan bakar. Periksa busi dan sistem pengapian sesuai bab 1H.',
         'Jika pengapian baik, periksa rangkaian injektor, tekanan bahan bakar dan kondisi injektor sesuai bab 1G.',
         'Jika gangguan berlanjut, lanjutkan ke waktu pengapian, EGR, saluran buang dan kondisi mekanis.',
         'Cocokkan temuan dengan alur 1A-112 sebelum memilih komponen untuk diperbaiki. Catat hasil pemeriksaan ulang.']];
    }
    if(wheel[code])return ['Sinyal kecepatan roda '+wheel[code],['Rangkaian atau sambungan sensor kecepatan roda.','Kondisi sensor, encoder, pemasangan atau bantalan roda.'],['Cocokkan varian ABS dan posisi roda pada 4E-10. Simpan kode dan data keempat roda.','Tinjau konektor dan rangkaian sesuai 4E-20 sampai 4E-21.','Periksa kondisi sensor, encoder dan pemasangannya sebelum menentukan tindakan.']];
    const guides=[
      [/^P017[12]$/,['Kebocoran udara masuk atau gas buang.','Tekanan bahan bakar, injektor atau pembacaan sensor A/F.'],['Catat freeze frame, status loop, STFT dan LTFT pada kondisi yang sama.','Periksa jalur udara dan kebocoran gas buang.','Bandingkan tekanan bahan bakar dan sinyal A/F sesuai alur 1A-101.']],
      [/^P0335$/,['Sinyal CKP, sambungan atau kabel sensor.','Kondisi sensor dan gigi pelat pemicu.'],['Catat apakah scanner membaca putaran saat starter.','Cocokkan jalur CKP dengan 1A-115. Periksa konektor dan kondisi pelat pemicu.']],
      [/^P011[678]$/,['Sensor suhu pendingin atau sirkuit ECT.','Sambungan sinyal dan massa sensor.'],['Bandingkan ECT dan IAT saat awal mesin dingin.','Cocokkan perubahan ECT selama pemanasan dengan kondisi mesin. Tinjau rangkaian pada 1A-81.']],
      [/^P010[123]$/,['Aliran udara terhambat atau bocor.','Sensor MAF, sambungan dan rangkaian sinyal.'],['Catat MAF, RPM dan kondisi beban bersamaan.','Periksa saluran masuk dan konektor sebelum menilai sensor.']],
      [/^P013[1234]$/,['Sinyal sensor A/F depan atau rangkaiannya.'],['Identifikasi sensor B1 S1 dan satuan scanner. Bedakan dari sensor belakang B1 S2.','Catat aktivasi A/F, status loop dan koreksi bahan bakar. Cocokkan koneksi pada 1A-94.']],
      [/^P0480$/,['Rangkaian kendali kipas, relai atau sambungan kelistrikan.'],['Catat suhu ECT dan status perintah kipas. Bandingkan dengan respons aktual.','Cocokkan rangkaian relai dengan diagram 1A-133.']]
    ];
    const custom=guides.find(a=>a[0].test(code));
    const title=catalog[code]?.[0]||d?.description_id||'Kode belum ada di katalog';
    if(custom)return [title,custom[1],custom[2]];
    // Hindari menampilkan campuran potongan OCR, instruksi jumper, dan dugaan pin.
    const causes=(d?.common_causes||'').split(/\||Solusi Manual|Pinout/i)[0].split(';')
      .map(v=>v.trim()).filter(v=>v.length>4&&v.length<100&&!/\d\s*(?:V|A|Ω|rpm|kPa|°|g\/)|ganti|lepas|pasang|periksa|hubungkan|sambung[ ]?kan|[A-Z]\d{2}-\d|saat |apakah|kunci kontak|mesin hidup|langkah|menit|detik/i.test(v)).slice(0,5);
    const steps=['Catat gejala, modul dan kondisi saat kode tersimpan.'];
    if(d) steps.push('Buka diagram dan rujukan '+d.section_code+'. Ikuti urutan pemeriksaan dan cabang hasil pada manual untuk varian ini.');
    else steps.push('Cocokkan kode dengan manual untuk kendaraan dan modul ini. Jangan gunakan pin dari kode lain.');
    steps.push('Catat temuan, tindakan yang dilakukan dan hasil uji ulang.');
    return [title,causes,steps];
  }
  function table(headers,rows) {
    return '<table><thead><tr>'+headers.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(row=>'<tr>'+row.map(t=>'<td>'+esc(String(t))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }
  function scanner(code,d){
    const val=k=>read(k)||el('pid-'+k)?.value?.trim()||'—';
    if(wheel[code])return table(['Roda','Aktual','Saat berhenti'],['fr','fl','rr','rl'].map(k=>[labels[k],val(k),'0 km/jam']))+'<small>ABS · Vol. 1 · 4E-10–11. Bandingkan data dari waktu yang sama.</small>';
    if(!d?.section_code?.startsWith('1A-') && code)return '<p>Belum ada tabel scanner yang cocok untuk modul ini.</p>';
    const rows=[
      ['STFT B1 (%)',val('stft'),'−20 hingga +20','Idle panas'],
      ['LTFT B1 (%)',val('ltft'),'−20 hingga +20','Idle panas'],
      ['ECT (°C)',val('ect'),'80–100','Idle panas'],
      ['MAF (g/s)',val('maf'),'1,0–4,0','Tanpa beban¹'],
      ['MAP (kPa)',val('map'),'24–38','Tanpa beban¹'],
      ['RPM',val('rpm'),'Target idle ±50','Tanpa beban¹'],
      ['Sistem B1',val('loop'),'CLSD','Idle panas'],
      ['A/F B1 S1 (mA)',val('af'),'−0,20 hingga +0,10','Idle panas'],
      ['Pengapian (° BTDC)',val('advance'),'5–15','Tanpa beban¹'],
      ['O₂ (V)',val('o2'),'B1 S2 saja · 0,1–0,95','Panas, 2.000 rpm ≥3 menit']
    ];
    if(/^P030[0-4]$/.test(code)) rows.unshift(['Misfire #1–4',[1,2,3,4].map(n=>val('m'+n)).join(' / '),'Bandingkan silinder','Durasi sama']);
    if(code==='P0335')rows.unshift(['RPM starter',val('crank'),'Lihat respons CKP','Saat starter']);
    if(code==='P0480')rows.unshift(['Perintah kipas',val('fan'),'Bandingkan respons','Sesuai ECT']);
    const priority=(catalog[code]?.[3]||'').split(' ').map(k=>labels[k]?.split(' ')[0]).filter(Boolean);
    rows.sort((a,b)=>Number(priority.includes(b[0].split(' ')[0]))-Number(priority.includes(a[0].split(' ')[0])));
    return table(['Parameter','Aktual','Acuan','Kondisi'],rows)+
      '<small>¹ Idle setelah pemanasan, tanpa beban. Tanda — berarti belum dicatat. Bandingkan hanya saat kondisi dan satuan sesuai. Nilai tunggal tidak memastikan kerusakan.</small><small>Manual Suzuki JB420 · Vol. 1 · 1A-34–35 · PDF 92–93. Pastikan sensor O₂ yang dibaca adalah B1 S2 sebelum membandingkan.</small>';
  }
  const entries=()=>window.AGOS_OFFLINE_DATA?.jb420_catalog?.dtc_catalog||[];
  const getEntry=c=>entries().find(x=>x.code===c);
  const citation=d=>d?'Vol. '+String(d.volume).replace(/\D/g,'')+' · '+d.section_code+' · PDF hlm. '+d.page+(d.page_end>d.page?'–'+d.page_end:''):'';
  // Sediakan lokasi dalam buku tanpa menambahkan PDF ke koleksi pengguna.
  function catalogReference(code,vehicle){
    if(vehicle && (!jb(vehicle) || !/^(grandvitara(jb420)?|jb420)$/.test(
        String(vehicle.model).toLowerCase().replace(/[^a-z0-9]/g,''))))return null;
    const d=getEntry(code);
    if(!d?.volume || !d.section_code || !d.page)return null;
    const mod=window.JB420_WIRING_ATLAS?.find(m=>m.id===d.atlas_module_id);
    const page=mod?.photos?.findIndex(p=>p.img && p.img===d.oem_wiring_image);
    return {source:'Suzuki Grand Vitara JB420 · J20A',location:citation(d),
      photo:page>=0 && !d.review_required ? {module:mod.id,index:page} : null};
  }
  const rowsList=arr=>'<ul>'+arr.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
  function report(data,code,savedChecks){
    const same=jb();
    const d=same&&getEntry(code);
    const sheet=same&&code?pinSheet(code,getEntry):null;
    const hit=same&&code?guidance(code,d):[
      code?'Cocokkan manual kendaraan':'Pemeriksaan berdasarkan gejala',[],
      [code?'Periksa identitas kendaraan dan cari kode di manual yang sesuai.':'Catat kondisi terjadinya gejala dan kode jika tersedia.','Bandingkan temuan pada kendaraan dengan catatan kasus yang sesuai.']];
    const [title,causes,steps]=hit;
    const visible=!window.AgosResearch?.hosted||window.AgosResearch.active();
    const cases=visible&&data.state==='READY'?(data.ranked_matches||[]).filter(c=>!code||String(c.dtc||'').toUpperCase().split(/[^A-Z0-9-]+/).some(t=>t===code||t.replace(/^([PCBU][A-F0-9]{4})-?[A-F0-9]{2}$/,'$1')===code)):[];
    const top=cases[0];
    const tag=data.simulation?'Contoh simulasi':personal()?'Riwayat HP ini':'Kasus riset terverifikasi';
    const cite=citation(d);
    const claim=code?code+' · '+title:title;
    const copyText=[data.simulation?'SIMULASI · Latihan':'Pemeriksaan awal',claim,
      causes.length?'Kemungkinan penyebab perlu diperiksa. '+causes.join(' '):'Penyebab belum dipastikan.',steps[0],cite].filter(Boolean).join('\n');
    const sourceText=causes.length?'Kemungkinan penyebab':'Penyebab belum dapat dipastikan';
    const block=(id,title,content)=>'<section id="hasil-'+id+'" class="ag-section"><h4>'+title+'</h4>'+content+'</section>';
    const cta=top?'<div class="ag-evidence"><small>'+esc(tag)+' · '+esc(top.case_code)+' · '+esc(String(top.total_score))+'% mirip</small><b>'+esc(top.final_diagnosis||'Belum dicatat')+'</b></div>':'';
    const fix=top?.repair_action?'<div class="ag-evidence"><small>'+(data.simulation?'Tindakan dalam simulasi':'Tindakan pada kasus terverifikasi')+' · '+esc(top.case_code)+'</small><b>'+esc(top.repair_action)+'</b></div>':'';
    const tested='Skor menunjukkan kemiripan kasus. Konfirmasi penyebab pada kendaraan ini sebelum mengganti komponen.';
    const pinbody=sheet?table(['Terminal','Warna kabel','Jalur / fungsi'],sheet.rows)+
      '<small>'+esc(sheet.ref)+'. Tabel menunjukkan hubungan kabel. Cocokkan sisi konektor dan varian dengan diagram asli.</small>'+
      (/^P030[0-4]$/.test(code)?'<div class="ag-note"><b>Standar sinyal ECM saat idle panas</b><p>Pulsa kendali koil beralih antara 0–0,6 V dan 3–5 V. Gunakan bentuk gelombang sebagai acuan. Angka ini bukan tegangan suplai koil.</p><small>Vol. 1 · 1A-201 dan 1A-210–211.</small></div>':'')
      :'<p>'+(d?'Nomor terminal untuk kode dan varian ini belum dicocokkan dengan diagram yang sesuai. Lihat gambar dan identifikasi modul sebelum pengukuran.':'Belum ada pinout yang cocok untuk kendaraan dan kode ini.')+'</p>';
    const image=d?.oem_wiring_image;
    const atlas=typeof image==='string'&&/^img\/jb420_wiring\/[a-zA-Z0-9_.-]+\.webp$/.test(image)?image:((same&&images[code])?images[code][0]:null);
    const plot=atlas?'<button type="button" id="pilot-atlas">Buka gambar JB420</button><small>'+esc(d?.manual_page_ref||images[code]?.[1]||'Diagram katalog JB420')+'</small>':'';
    const tableScan=same?scanner(code,d):'<p>Pilih manual untuk mesin dan tahun kendaraan ini. Angka dari JB420 tidak diterapkan.</p>';
    const details=cases.map((m,i)=>'<details><summary>'+esc(m.case_code)+' · '+esc(m.brand)+' '+esc(m.model)+' · '+esc(String(m.total_score))+'% mirip</summary><p>'+esc(m.complaint||'')+' · '+esc(m.symptom||'')+'</p><p><b>Hasil</b> '+esc(m.final_diagnosis||'—')+'</p><p><b>Tindakan</b> '+esc(m.repair_action||'—')+'</p>'+
      (!data.simulation&&m.inspection_findings?'<p><b>Temuan terdahulu</b> '+esc(m.inspection_findings)+'</p>':'')+
      '<small>'+esc(m.system_category||'')+' · Teks '+esc(String(m.text_score??'—'))+'% · '+(m.live_score==null?'Tanpa pembanding live':'Live '+esc(String(m.live_score))+'%')+'</small></details>').join('');
    const summary=code?'Scanner merekam '+code+' ('+title+'). Penyebabnya masih perlu diperiksa.':'Keluhan kendaraan masih perlu ditelusuri.';
    const inner=`
      <h3>${esc(claim)}</h3>
      <div class="ag-sub">${esc(cite)}${data.state==='CODE_ONLY'?' · Lengkapi gejala untuk membandingkan kasus.':''}</div>
      <div class="ag-nav">${[['inti','Penyebab & tindakan'],['pin','Pinout'],['scanner','Scanner'],['sop','SOP'],['kasus','Kasus']].map(([id,name])=>'<button type="button" data-jump="'+id+'">'+name+'</button>').join('')}</div>
      <div class="ag-pair" id="hasil-inti">
        ${block('akar','Akar masalah',cta+'<p><b>'+sourceText+'</b></p>'+(causes.length?rowsList(causes):'<p>Periksa kecocokan gejala dan kode. Jangan menyimpulkan kerusakan dari skor kemiripan saja.</p>'))}
        ${block('aksi','Tindakan yang disarankan',fix+'<p><b>Langkah pemeriksaan</b></p>'+rowsList(steps.slice(0,2)))}
      </div>
      <small class="ag-alert">${top?tested:'Konfirmasi penyebab dengan hasil pengujian kendaraan.'}</small>
      <div class="ag-pair">
        ${block('pin','Pinout & wiring',pinbody+plot)}
        ${block('scanner','Standar scanner',tableScan)}
      </div>
      ${block('sop','SOP pemeriksaan', '<div class="ag-checks">'+steps.map((s,i)=>'<label><input type="checkbox" data-step="'+i+'" '+(savedChecks.has(code+'-'+i)?'checked':'')+'><span>'+esc(s)+'</span></label>').join('')+'</div><small>Daftar periksa untuk sesi ini. Ikuti prosedur lengkap dan peringatan pada manual.</small>')}
      ${block('kasus',data.simulation?'Kasus simulasi':personal()?'Riwayat pribadi':'Riwayat penelitian',details||'<p>'+(data.state==='CODE_ONLY'?'Tambahkan keluhan untuk membandingkan kasus.':!visible?'Data penelitian hanya dapat diakses administrator.':'Belum ada riwayat yang sesuai untuk pembanding.')+'</p>')}
      ${block('pelanggan','Ringkasan untuk pelanggan','<p>'+esc(summary)+'</p>')}
    `;
    return {inner,atlas,source:d?.manual_page_ref||images[code]?.[1],copyText};
  }
  function show(data){
    const out=el('pilot-output');
    const valid=['READY','CODE_ONLY'].includes(data.state);
    const list=data.codes||[];
    const saved=new Set();
    const mode=data.simulation?'SIMULASI · LATIHAN':personal()?'MEKANIK · PEMERIKSAAN AWAL':'WEB · PEMERIKSAAN AWAL';
    const condition=el('pid-condition')?.value?.trim();
    const keys=['stft','ltft','rpm','map','maf','ect','o2'];
    const values=keys.filter(k=>read(k)!=='').map(k=>(labels[k]||k.toUpperCase())+' = '+read(k));
    const observation=[...values,notes()].filter(Boolean).join(' · ');
    out.innerHTML=`<div class="pilot-tag">${mode}</div>
      <small>${esc([read('brand'),read('model'),read('engine'),read('year')].filter(Boolean).join(' · '))}</small>
      ${valid&&list.length>1?'<div class="ag-codes">'+list.map(c=>'<button type="button" data-code="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div>':''}
      <div id="ag-report">${valid?'':'<h3>'+esc(data.top_diagnosis)+'</h3>'}</div>
      ${observation?'<p class="ag-observation"><b>Catatan scanner</b> · '+esc(observation)+'</p>':''}
      <div class="pilot-actions"><button type="button" id="back-pids">Periksa data</button>
      ${valid&&!data.simulation&&(!window.AgosResearch?.hosted||window.AgosResearch.active())?'<button type="button" id="pilot-save">Catat hasil aktual</button>':''}
      ${valid?'<button type="button" id="pilot-copy">Salin ringkasan</button><button type="button" id="pilot-print">Cetak</button>':''}</div>`;
    let selected;
    function paint(c){
      selected=report(data,c,saved);
      const host=el('ag-report');
      host.innerHTML=selected.inner;
      for(const b of out.querySelectorAll('[data-code]')) b.setAttribute('aria-pressed',String(b.dataset.code===c));
      for(const b of host.querySelectorAll('[data-jump]')) b.onclick=()=>el('hasil-'+b.dataset.jump).scrollIntoView({block:'start'});
      for(const box of host.querySelectorAll('[data-step]')) box.onchange=()=>{const id=c+'-'+box.dataset.step;box.checked?saved.add(id):saved.delete(id)};
      if(condition)el('hasil-scanner').querySelector('h4').insertAdjacentHTML('afterend','<p>'+esc(condition)+'</p>');
      if(c==='P0171'&&read('stft')&&read('ltft')&&+read('stft')<0&&+read('ltft')<0)
        el('hasil-scanner').insertAdjacentHTML('beforeend','<p>Kedua koreksi saat ini negatif. Bandingkan kondisi pembacaan dengan freeze frame saat DTC tersimpan.</p>');
      if(el('pilot-atlas'))el('pilot-atlas').onclick=()=>{
        const dialog=document.createElement('dialog');
        dialog.className='pilot picture';
        dialog.innerHTML='<form method="dialog"><button>Tutup</button> <strong>'+esc(c)+'</strong></form><p>'+esc(selected.source||'Diagram JB420')+'</p><small>Cocokkan nomor komponen dan sisi konektor pada manual unit.</small><button type="button" id="pilot-zoom">Perbesar / perkecil</button><div class="frame"><img alt="Diagram wiring '+esc(c)+'"></div>';
        document.body.append(dialog);
        dialog.onclose=()=>dialog.remove();
        const img=dialog.querySelector('img');
        img.onerror=()=>dialog.querySelector('.frame').textContent='Gambar belum tersedia di perangkat ini.';
        img.src=new URL(selected.atlas,assetBase).href;
        el('pilot-zoom').onclick=()=>img.classList.toggle('large');
        dialog.showModal();
      };
    }
    if(valid){
      paint(list[0]||'');
      for(const b of out.querySelectorAll('[data-code]'))b.onclick=()=>paint(b.dataset.code);
      if(window.bukaPustaka) for(const code of list){
        const btn=document.createElement('button');
        btn.type='button';btn.textContent='Cari '+code+' di manual';
        btn.onclick=()=>window.bukaPustaka(code,{brand:read('brand'),model:read('model'),year:read('year'),engine:read('engine')});
        out.querySelector('.pilot-actions').append(btn);
      }
      if(jb()&&window.AgosReferences)window.AgosReferences.show(out,list);
      if(el('pilot-save'))el('pilot-save').onclick=openSaveCaseFromDiagnosis;
      el('pilot-copy').onclick=async()=>{const text=selected.copyText;try{await navigator.clipboard.writeText(text);showAgosToast('Ringkasan disalin.')}catch{window.prompt('Salin ringkasan',text)}};
      el('pilot-print').onclick=()=>window.print();
    }
    el('back-pids').onclick=()=>el(valid?'pilot-guide':'input-dtc').scrollIntoView({block:'center'});
    out.hidden=false;out.scrollIntoView({block:'start'});
  }
  function init(){
    el('form-diagnostic').addEventListener('input',e=>{
      if(['input-brand','input-model','input-engine','input-year'].includes(e.target.id))for(const f of el('live-panel-bensin').querySelectorAll('input')) f.value='';
      update();
    });
    el('pilot-demo').onchange=()=>{const sim=demo();resetForm();start(sim)};
    start();
  }
  document.addEventListener('DOMContentLoaded',init);
  return {update,show,start,demo,notes,clearResult,revision:()=>revision,notice,catalogReference};
})();
