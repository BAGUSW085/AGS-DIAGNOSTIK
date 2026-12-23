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
    C1021:['Sinyal kecepatan roda • ABS','4E-20','Bandingkan empat roda dari satu rekaman ABS. Konfirmasi varian modul dan posisi roda pada manual. Panduan terminal ditahan.','fl fr rl rr'],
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
  const labels={stft:'STFT (%)',ltft:'LTFT (%)',map:'MAP (kPa)',maf:'MAF (g/s)',ect:'ECT (°C)',af:'A/F B1 S1 (mA)',active:'Aktivasi A/F',loop:'Fuel system B1',crank:'RPM saat starter',fan:'Perintah kipas 1',iat:'IAT (°C)',fl:'FL · kiri depan (km/jam)',fr:'FR · kanan depan (km/jam)',rl:'RL · kiri belakang (km/jam)',rr:'RR · kanan belakang (km/jam)'};
  for(let i=1;i<=4;i++) labels['m'+i]='Misfire #'+i+' (count)';
  const notice='Data pin dan prosedur ukur menunggu telaah teknis. Jangan gunakan ilustrasi untuk menentukan terminal.';
  const codes=()=>[...new Set(read('dtc').toUpperCase().split(/[,;/\s]+/).map(t=>t.replace(/^([PCBU][\dA-F]{4})-?[\dA-F]{2}$/,'$1')).filter(t=>/^(?:[PCBU][0-9A-F]{4}|KLS-\d{1,2})$/.test(t)))].sort();
  const jb=()=>/^suzuki$/i.test(read('brand')) && /grand vitara|jb420/i.test(read('model')) && /\bJ20A\b/i.test(read('engine')) && +read('year')>=2006 && +read('year')<=2015;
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
    const extra=selected.filter(k=>!el('input-'+k));
    const details=extra.map(k=>`<label>${labels[k]}<input id="pid-${k}" ${['loop','active','fan'].includes(k)?'type="text" maxlength="40"':'type="number" step="any"'} placeholder="Belum dibaca"></label>`).join('');
    let tip=!list.length?'Masukkan kode scanner untuk melihat panduan parameter.':!jb()?'Panduan khusus tersedia untuk Suzuki Grand Vitara JB420, 2006–2015, J20A. Pastikan identitas kendaraan sesuai.':list.filter(c=>!catalog[c]).map(c=>c+' belum memiliki panduan parameter.').join(' ');
    el('pilot-guide').innerHTML=`<div class="pilot-tag">Panduan live data</div>${cards}${tip?'<p>'+tip+'</p>':''}${known.length?'<small>Gunakan nama yang sesuai pada scanner. Kosongkan data yang tidak tersedia. Nol berarti benar-benar terbaca nol.</small><label>Kondisi pembacaan<input id="pid-condition" maxlength="120" placeholder="Contoh: mesin dingin, idle, AC mati"></label><div class="pilot-grid">'+details+'</div>':''}`;
    for(const [id,value] of keep) if(el(id))el(id).value=value;
    for(const input of el('live-panel-bensin').querySelectorAll('input')){
      const active=selected.includes(input.id.slice(6));
      input.parentElement.classList.toggle('pilot-focus',active);
      input.parentElement.style.order=active?'-1':'';
      input.parentElement.hidden=known.length>0 && !active && known.length===list.length;
      if(input.parentElement.hidden) input.value='';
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
  function show(data){
    const out=el('pilot-output');
    const matches=data.ranked_matches||[];
    const tips=[];
    if(read('stft') && read('ltft') && codes().includes('P0171') && +read('stft')<0 && +read('ltft')<0)
      tips.push('Kedua koreksi saat ini negatif. Bandingkan waktu pembacaan dan kondisi freeze frame dengan saat kode tersimpan.');
    if(!jb() && codes().length) tips.push('Panduan parameter khusus unit ini belum dicocokkan. Gunakan manual yang sesuai.');
    const live=['stft','ltft','map','maf','ect','o2','rpm'].filter(k=>read(k)!=='').map(k=>(labels[k]||k.toUpperCase())+' = '+read(k));
    const current=[...live,notes()].filter(Boolean).join(' · ');
    const valid=['READY','CODE_ONLY'].includes(data.state);
    const cards=matches.slice(0,3).map(m=>`<article><strong>${esc(m.case_code)} · ${esc(m.brand)} ${esc(m.model)} · ${m.total_score}% mirip</strong><small>${esc(m.dtc||"Tanpa DTC")} · ${data.simulation?'Contoh simulasi':'Riwayat terverifikasi'} · ${m.live_score==null?'Tanpa pembanding live':'Kemiripan live '+m.live_score+'%'}</small><p>${esc(m.final_diagnosis)}</p><details><summary>Lihat catatan kasus ini</summary><p>${esc(m.complaint)} · ${esc(m.symptom)}</p><p>${esc(m.inspection_findings)}</p><p>Tindakan terdahulu · ${esc(m.repair_action)}</p></details></article>`).join('');
    out.innerHTML=`<div class="pilot-tag">${data.simulation?'SIMULASI · LATIHAN':(personal()?'MEKANIK · PEMERIKSAAN AWAL':'WEB · PEMERIKSAAN AWAL')}</div><h3>${esc(data.top_diagnosis)}</h3>
      <small>${esc([read("brand"),read("model"),read("engine"),read("year")].filter(Boolean).join(" · "))}</small>
      ${valid?data.codes.map(c=>`<article><strong>${esc(c)} · ${jb()&&catalog[c]?catalog[c][0]:'Kode yang dimasukkan'}</strong><p>${jb()&&catalog[c]?catalog[c][2]:'Cocokkan kode dan modul dengan referensi kendaraan.'}</p></article>`).join(''):''}
      ${current?'<p>'+esc(current)+'</p>':''}${tips.map(t=>'<p>'+esc(t)+'</p>').join('')}
      ${data.state==='READY' && (!window.AgosResearch?.hosted || window.AgosResearch.active())?`<h4>${data.simulation?'Kasus simulasi':(personal()?'Riwayat pribadi':'Riwayat penelitian')}</h4>${cards||'<p>Belum ada riwayat yang sesuai. Catat hasil pemeriksaan sebelum menyimpulkan penyebab.</p>'}${cards?'<small>Persentase menunjukkan kemiripan riwayat. Penyebab pada kendaraan ini masih perlu dibuktikan.</small>':''}`:''}
      <small>${notice}</small><div class="pilot-actions"><button type="button" id="back-pids">Periksa data</button>
      ${valid&&!data.simulation?'<button type="button" id="pilot-save">Catat hasil aktual</button>':''}
      ${valid&&jb()&&data.codes.length===1&&knownAtlas(data.codes[0])?'<button type="button" id="pilot-atlas">Buka gambar JB420</button>':''}
      ${valid?'<button type="button" id="pilot-copy">Salin ringkasan</button><button type="button" id="pilot-print">Cetak</button>':''}</div>`;
    if(valid && window.bukaPustaka) {
      const actions=out.querySelector('.pilot-actions');
      for (const code of data.codes){
        const btn=document.createElement('button');
        btn.type='button';btn.textContent='Cari '+code+' di manual';
        btn.onclick=()=>window.bukaPustaka(code,{brand:read('brand'),model:read('model'),year:read('year'),engine:read('engine')});
        actions.append(btn);
      }
    }
    if(window.AgosResearch?.hosted && !window.AgosResearch.active())el('pilot-save')?.remove();
    if(valid && jb() && window.AgosReferences) window.AgosReferences.show(out,data.codes);
    el('back-pids').onclick=()=>el(valid?'pilot-guide':'input-dtc').scrollIntoView({block:'center'});
    if(el('pilot-save'))el('pilot-save').onclick=openSaveCaseFromDiagnosis;
    if(el('pilot-atlas'))el('pilot-atlas').onclick=()=>{const code=data.codes[0];
      const [path,source]=images[code];
      const img=new URL(path,assetBase);
      const dialog=document.createElement('dialog');
      dialog.className='pilot picture';
      dialog.innerHTML=`<form method="dialog"><button>Tutup</button> <strong>${code}</strong></form><p>${esc(source)}</p><small>${notice}</small><button type="button" id="pilot-zoom">Perbesar / perkecil</button><div class="frame"><img alt="Referensi ${code}" src="${img.href}"></div>`;
      document.body.append(dialog);
      dialog.onclose=()=>dialog.remove();
      dialog.querySelector('img').onerror=()=>dialog.querySelector('.frame').textContent='Gambar belum tersedia di perangkat ini.';
      el('pilot-zoom').onclick=()=>dialog.querySelector('img')?.classList.toggle('large');
      dialog.showModal();};
    if(el('pilot-copy'))el('pilot-copy').onclick=async()=>{
      const text=(data.simulation?'SIMULASI. ':'')+(data.codes.length?'Kode tercatat '+data.codes.join(', ')+'. ':'')+'Penyebab gangguan masih perlu dikonfirmasi melalui pemeriksaan kendaraan.';
      try{await navigator.clipboard.writeText(text);showAgosToast('Ringkasan disalin.')}catch{window.prompt('Salin ringkasan',text)}
    };
    if(el('pilot-print'))el('pilot-print').onclick=()=>window.print();
    out.hidden=false;out.scrollIntoView({block:'start'});
  }
  function knownAtlas(c){return Boolean(images[c])}
  function init(){
    el('form-diagnostic').addEventListener('input',update);
    el('pilot-demo').onchange=()=>{const sim=demo();resetForm();start(sim)};
    start();
  }
  document.addEventListener('DOMContentLoaded',init);
  return {update,show,start,demo,notes,clearResult,revision:()=>revision,notice};
})();
