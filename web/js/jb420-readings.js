/* Data Scan Tool JB420 J20A, S5JB0A1104007, 1A-34 sampai 1A-36.
 * Hanya nilai dari parameter scanner yang sesuai dengan kondisi di tabel.
 * Jangan memakai hasil probe kabel, nilai simulasi atau batas pemicu DTC.
 */
(function(global) {
  'use strict';
  const S=global.JB420Scan, R=global.JB420Ref;
  const source='S5JB0A1104007';
  const units=['V','mV','kPa','bar','psi','°C','°F','A','mA','g/s','kg/h','%','Lain'];
  // Setiap entri mengunci baris scanner_standards ke edisi yang telah ditelaah.
  // Ambil angka dari baris katalog. Tahan jika nama, satuan atau isi berubah.
  const rows={
    mafIdle:['1A-34','g/s','MAF (Mass Air Flow Rate · Bab 1A-34 Idle Panas)','1.0 – 4.0 g/s'],
    mafRun:['1A-34','g/s','MAF pada 2.500 RPM Tanpa Beban (Bab 1A-34)','4.0 – 12.0 g/s'],
    map:['1A-35','kPa','MAP (Intake Manifold Absolute Pressure · Bab 1A-35 Idle)','24 – 38 kPa (7.1 – 11.2 in.Hg)'],
    iat:['1A-34','°C','INTAKE AIR TEMP (Bab 1A-34 · Idle Panas)','Suhu ruang + (–5°C s/d +40°C)'],
    ect:['1A-34','°C','COOLANT TEMP (Bab 1A-34 · Idle Setelah Pemanasan)','80 – 100 °C (176 – 212 °F)'],
    tp:['1A-36','V','TP SENSOR 1 / 2 VOLT (Bab 1A-36 · Pedal Dilepas)','0.7–1.2 V (TP1) · 1.6–2.0 V (TP2)'],
    ac:['1A-36','kPa','A/C PRESSURE J20A (Bab 1A-36 · 30°C)','600–1000 kPa (OFF) · 1300–1480 kPa (ON)'],
    battery:['1A-35','A','BATTERY CURRENT J20A (Bab 1A-35 · 2.000 RPM)','10–16 A (Tanpa Beban) · 35–45 A (Beban HI)']
  };
  const idle='Mesin panas, idle tanpa beban';
  const temp='Mesin panas, putaran idle';
  const tp='Kontak ON setelah mesin panas, pedal gas dilepas';
  const profiles={
    'TP SENSOR 1 VOLT':[['tp1','tp',0,tp]],
    'TP SENSOR 2 VOLT':[['tp2','tp',1,tp]],
    'MAP':[['map','map',0,idle+' · tekanan absolut']],
    'MAF':[['mafIdle','mafIdle',0,idle],['mafRun','mafRun',0,'Mesin panas, 2.500 rpm tanpa beban']],
    'INTAKE AIR TEMP':[['iat','iat',0,temp+' · suhu sekitar tercatat']],
    'COOLANT TEMP':[['ect','ect',0,temp]],
    'BATTERY CURRENT':[['noLoad','battery',0,'J20A panas, 2.000 rpm tanpa beban'],
      ['loaded','battery',1,'J20A panas, 2.000 rpm, lampu besar ON dan blower HI']],
    'A/C PRESSURE':[['acOff','ac',0,'Tekanan absolut refrigeran, mesin hidup, A/C OFF lebih dari 10 menit, lingkungan 30 °C, ECT 90–100 °C'],
      ['acOn','ac',1,'Tekanan absolut refrigeran, mesin hidup, A/C bekerja, lingkungan 30 °C, kelembapan 50%']]
  };
  function profile(code) {
    const d=R.entry(code), pid=R.sensorInfo(code)?.data, cfg=profiles[pid];
    if (!d || !cfg || !Array.isArray(d.scanner_standards)) return null;
    const choices=[];
    for (const [id,key,index,label] of cfg) {
      const [chapter,unit,name,expected]=rows[key];
      const found=d.scanner_standards.filter(r=>r?.parameter===name);
      if (found.length!==1 || found[0].unit!==unit || found[0].normal_range!==expected) return null;
      const part=found[0].normal_range.split(' · ')[index];
      const numbers=part.match(/\d+(?:\.\d+)?/g)?.map(Number);
      if (!numbers || numbers.length<2) return null;
      const lo=key==='iat'?-numbers[0]:numbers[0], hi=numbers[1];
      choices.push({id,label,unit,lo,hi,chapter,relative:key==='iat',page:58+Number(chapter.slice(3))});
    }
    return {pid,choices,source,section:d.section_code,unit:choices[0].unit,relative:choices[0].relative};
  }
  const empty=()=>({value:'',ambient:'',unit:'',mode:'',ok:false});
  const keys=Object.keys(empty());
  const modes=new Set(Object.values(profiles).flat().map(r=>r[0]));
  function valid(s) {
    const data=s.readings;
    if (!data || typeof data!=='object' || Array.isArray(data) || !Array.isArray(s.observations)) return false;
    return Object.entries(data).every(([code,r])=>R.hasCircuitGuide(code) &&
      s.observations.some(o=>o?.baseCode===code) && r && typeof r==='object' && !Array.isArray(r) &&
      Object.keys(r).length===keys.length && keys.every(k=>Object.prototype.hasOwnProperty.call(r,k)) &&
      [r.value,r.ambient].every(v=>typeof v==='string' && v.length<=32) &&
      (r.unit==='' || units.includes(r.unit)) && (r.mode==='' || modes.has(r.mode)) && typeof r.ok==='boolean');
  }
  // Tiga angka di belakang koma, tanpa pemisah ribuan. Nol bukan kolom kosong.
  function numeric(raw) {
    if (typeof raw!=='string') return null;
    const t=raw.trim();
    if (!/^[+-]?\d{1,7}(?:[.,]\d{1,3})?$/.test(t)) return null;
    return Number(t.replace(',','.'));
  }
  const fmt=n=>String(Math.round(n*1000)/1000).replace('.',',');
  const milli=n=>Math.round(n*1000);
  const basic=(state,title,hint)=>({state,title,hint,ready:false});
  function evaluate(s,code,plan=S.analyse(s)) {
    if (!plan.active.includes(code)) return basic('held','Ditahan','Periksa varian, modul dan status Current ECM.');
    const config=profile(code);
    if (!config) return basic('held','Acuan ditahan','Cocokkan kode, tabel scanner dan dokumen manual.');
    const duplicate=plan.active.find(c=>c!==code && R.sensorInfo(c)?.data===config.pid);
    if (duplicate) return basic('held','Kanal yang sama',duplicate+' juga mengacu ke parameter ini. Tinjau urutan dan rekaman masing-masing kejadian.');
    const r=s.readings?.[code] || empty();
    if (!r.value.trim()) return basic('empty','Belum diukur','Gunakan nilai parameter scanner pada kondisi yang dipilih.');
    const v=numeric(r.value);
    if (v===null || (v<0 && !['°C','A'].includes(config.unit))) return basic('invalid','Periksa angka','Masukkan angka desimal yang sesuai dengan parameter, tanpa satuan atau pemisah ribuan.');
    if (r.unit!==config.unit) return basic(r.unit?'mismatch':'missing',r.unit?'Satuan berbeda':'Pilih satuan','Acuan ini memakai '+config.unit+'. Periksa unit pada alat. Tidak ada konversi otomatis.');
    const mode=config.choices.find(x=>x.id===r.mode);
    if (!mode) return basic('missing','Pastikan kondisi','Pilih kondisi yang benar-benar terekam. Jika berbeda, biarkan tanpa perbandingan.');
    const ambient=mode.relative?numeric(r.ambient):null;
    if (mode.relative && ambient===null) return basic('missing','Periksa suhu sekitar','Masukkan suhu sekitar saat pembacaan dalam °C.');
    if (!r.ok) return basic('review','Menunggu konfirmasi','Pastikan nama parameter, satuan dan seluruh kondisi cocok sebelum membandingkan.');
    const offset=ambient===null?0:milli(ambient), low=milli(mode.lo)+offset, high=milli(mode.hi)+offset;
    const state=milli(v)<low?'low':milli(v)>high?'high':'inside';
    const title={low:'Di bawah acuan',high:'Di atas acuan',inside:'Dalam acuan'}[state];
    const range=fmt(low/1000)+'–'+fmt(high/1000)+' '+mode.unit;
    const hint=state==='inside'?'Pembacaan ini belum menyingkirkan gangguan sesekali. Cocokkan dengan freeze frame dan SOP.':
      'Tinjau kondisi dan pembacaan ulang sesuai '+config.section+'. Nilai ini belum memastikan kerusakan sensor atau kabel.';
    return {state,title,ready:true,v,unit:mode.unit,ambient,mode:mode.id,range,hint};
  }
  function order(plan) {
    return [...new Set([...plan.first,...plan.levels.flatMap(l=>l.codes)])].filter(c=>R.hasCircuitGuide(c));
  }
  function overview(s,plan,codes=order(plan)) {
    const checked=codes.map(code=>({code,...evaluate(s,code,plan)}));
    const done=checked.filter(x=>x.ready), outside=done.filter(x=>x.state!=='inside').map(x=>x.code);
    const missing=checked.filter(x=>!x.ready).map(x=>x.code);
    return {done:done.length,total:codes.length,outside,missing};
  }
  function group(s,plan,rule) {
    const a=overview(s,plan,rule.allOf);
    if (!a.done) return 'Belum ada pembacaan yang dapat dibandingkan. Buka Hasil ukur scanner untuk meninjau parameter tiap kode.';
    let summary=a.done+' dari '+a.total+' pembacaan dinilai. ';
    if (a.outside.length) summary+='Di luar acuan · '+a.outside.join(', ')+'. ';
    if (a.missing.length) return summary+'Belum dapat dinilai · '+a.missing.join(', ')+'. Tahan kesimpulan bersama.';
    if (!a.outside.length) return summary+'Semua dalam acuan saat dicatat. Tinjau rekaman gangguan sesekali.';
    if (a.outside.length===1) return summary+'Cocokkan kanal ini dengan SOP kodenya. Belum cukup untuk menunjukkan kerusakan bersama.';
    return summary+'Tinjau jalur bersama dan setiap cabang sesuai SOP. Kondisi tiap parameter bisa berbeda. Nilai scanner saja tidak membuktikan kerusakan jalur.';
  }
  function compare(a,b) {
    S.compare(a,b);
    const before=S.analyse(a), after=S.analyse(b);
    return [...new Set([...Object.keys(a.readings||{}),...Object.keys(b.readings||{})])].map(code=>{
      const x=evaluate(a,code,before), y=evaluate(b,code,after);
      if (!x.ready || !y.ready) return {code,matched:false,text:'Belum dapat dibandingkan. Periksa status dan kelengkapan kedua pembacaan.'};
      if (x.unit!==y.unit || x.mode!==y.mode || x.ambient!==y.ambient)
        return {code,matched:false,text:'Kondisi berbeda. Bandingkan hanya pada kondisi yang sama.'};
      return {code,matched:true,text:fmt(x.v)+' '+x.unit+' ('+x.title+') → '+fmt(y.v)+' '+y.unit+' ('+y.title+')'};
    });
  }
  global.JB420Readings={units,source,profile,empty,valid,numeric,fmt,evaluate,order,overview,group,compare};
})(window);
