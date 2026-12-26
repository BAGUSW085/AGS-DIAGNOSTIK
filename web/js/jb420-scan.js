/* Catatan scanner JB420. Semua keputusan memakai SATU pembacaan eksplisit.
 * Tidak ada perintah ke ECU, penggabungan dengan CBR, atau ambang ukur baru. */
(function (global) {
  'use strict';
  const scope = global.AgosScope;
  const ref = global.JB420Ref;
  const manual = {
    "vehicle": "Suzuki Grand Vitara JB420",
    "engine": "J20A",
    "module": "ECM",
    "chapter": "1A",
    "state": "candidate",
    "verification_status": "UNVERIFIED",
    "source": "manual repair suzuki grand vitara 2012.pdf",
    "rules": [
      {
        "id": "JB420-TP-LOW",
        "allOf": [
          "P0122",
          "P0222"
        ],
        "hypotheses": [
          "Kemungkinan rangkaian WHT terputus"
        ],
        "references": [
          "1A-88 | 146 | S5JB0A1104073",
          "1A-105 | 163 | S5JB0A1104075"
        ],
        "paths": [
          {
            "color": "WHT",
            "terminal": "VREF +5V",
            "label": "Suplai referensi sensor posisi throttle, soket throttle body"
          }
        ],
        "guide": "Bandingkan TP SENSOR 1 VOLT dan TP SENSOR 2 VOLT dengan ketentuan masing-masing di 1A-36 dan SOP per kode. Periksa kondisi konektor sesuai langkah manual."
      },
      {
        "id": "JB420-TP-HIGH",
        "allOf": [
          "P0123",
          "P0223"
        ],
        "hypotheses": [
          "Kemungkinan WHT terhubung singkat ke suplai",
          "Kemungkinan jalur GRN terputus"
        ],
        "canCoexist": true,
        "references": [
          "1A-91 | 149 | S5JB0A1104074",
          "1A-108 | 166 | S5JB0A1104076"
        ],
        "paths": [
          {
            "color": "WHT",
            "terminal": "VREF +5V",
            "label": "Suplai referensi sensor posisi throttle, soket throttle body"
          },
          {
            "color": "GRN",
            "terminal": "TPS GND",
            "label": "Massa sensor posisi throttle, soket throttle body"
          }
        ],
        "guide": "Bandingkan TP SENSOR 1 VOLT dan TP SENSOR 2 VOLT dengan ketentuan masing-masing di 1A-36 dan SOP per kode. Periksa kondisi konektor sesuai langkah manual."
      },
      {
        "id": "JB420-MAP-AC-LOAD",
        "allOf": [
          "P0107",
          "P0532",
          "P1501"
        ],
        "hypotheses": [
          "Kemungkinan rangkaian GRY/RED terputus"
        ],
        "references": [
          "1A-70 | 128 | S5JB0A1104021",
          "1A-141 | 199 | S5JB0A1104051",
          "1A-154 | 212 | S5JB0A1104093"
        ],
        "paths": [
          {
            "color": "GRY/RED",
            "terminal": "VREF +5V",
            "label": "Suplai referensi sensor MAP, tekanan A/C dan arus beban listrik"
          }
        ],
        "guide": "Catat data MAP, tekanan A/C dan beban listrik pada kondisi yang ditentukan SOP masing-masing. Bedakan gangguan suplai bersama dari gangguan cabang sensor."
      },
      {
        "id": "JB420-MAP-IAT-ECT-AC",
        "allOf": [
          "P0108",
          "P0113",
          "P0118",
          "P0533"
        ],
        "hypotheses": [
          "Kemungkinan rangkaian GRY/GRN terputus"
        ],
        "references": [
          "1A-71 dan 1A-72 | 129–130 | S5JB0A1104022",
          "1A-79 | 137 | S5JB0A1104025",
          "1A-85 | 143 | S5JB0A1104028",
          "1A-143 | 201 | S5JB0A1104052"
        ],
        "paths": [
          {
            "color": "GRY/GRN",
            "terminal": "SENS GND",
            "label": "Massa sensor MAP, suhu udara masuk, suhu cairan pendingin dan tekanan A/C"
          }
        ],
        "guide": "Catat data MAP, IAT, ECT dan tekanan A/C sesuai kondisi dalam SOP. Bedakan gangguan massa bersama dari gangguan pada masing-masing cabang."
      }
    ]
  };
  const statuses = ['Current', 'History', 'Pending', 'Confirmed', 'Stored', 'Permanent'];
  const modules = ['ECM', 'ICM', 'TCM', 'ABS', 'SRS', 'BCM', 'Lain'];
  const flags = /\b(Current|History|Pending|Confirmed|Stored|Permanent)\b/ig;
  const names = /\b(ECM|ICM|TCM|ABS|SRS|BCM)\b/ig;
  const unique = a => [...new Set(a)];
  const uid = () => global.crypto?.randomUUID?.() ||
    Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const engine = code => ref.entry(code)?.section_code?.startsWith('1A-') === true;
  const same = (a,b) => String(a).trim().toUpperCase() === String(b).trim().toUpperCase();
  function eligible(v) {
    const m = scope.config.vehicle;
    return same(v.brand,m.brand) && same(v.model,m.model) && same(v.engine_code,m.engine_code) &&
      Number.isInteger(v.year) && v.year >= m.year_min && v.year <= m.year_max;
  }
  function parse(raw) {
    const list = [];
    for (const line of String(raw || '').split(/[\n;\r]+/)) {
      const matches = scope.matchCodes(line);
      const parts = matches.map((m,i) => line.slice(m.index+m.rawCode.length,matches[i+1]?.index).trim());
      const prefix = line.slice(0,matches[0]?.index);
      // Jangan menyebarkan satu label di akhir daftar atau label dalam teks bebas.
      const many = matches.length > 1;
      const ambiguous = many && (prefix.match(flags) || (parts.some(s=>s.match(flags)) && parts.some(s=>!s.match(flags))));
      matches.forEach((m,i) => {
        const text = ((i === 0 ? prefix : '') + ' ' + parts[i]).trim();
        const rawFlags = text.match(flags) || [];
        const statusFlags = unique(rawFlags.map(s=>statuses.find(f=>same(s,f))));
        const reported = unique((text.match(names) || []).map(n=>n.toUpperCase()));
        const unknown = text.replace(flags,'').replace(names,'').replace(/[\s,:+|/()[\].-]/g,'');
        const uncertain = Boolean(ambiguous || unknown || (many && parts[i].match(names)));
        const module = reported.length===1 && !unknown && (!many || (i===0 && !parts[i].match(names))) ? reported[0] : null;
        list.push({
          baseCode:m.baseCode, rawCode:m.rawCode, rawLine:line.trim(), module,
          rawStatus:rawFlags.join(' ') || null, statusFlags,
          status:!uncertain && statusFlags.length===1 ? statusFlags[0] : null,
          source:'input-mekanik', corrected:false, ambiguous:uncertain || statusFlags.length>1,
          detectionOrder:null, orderSource:null, freezeFrame:null, note:null
        });
      });
    }
    return list;
  }
  function create(raw, vehicle, meta={}) {
    const {brand,model,engine_code,year} = vehicle;
    const scanId=uid();
    return {
      scanId, caseId:meta.caseId || scanId, vehicleId:meta.vehicleId || null,
      vehicle:{brand,model,engine_code,year}, capturedAt:null, enteredAt:new Date().toISOString(),
      symptoms:meta.symptoms || null, milState:null, dtc:scope.extractCodes(raw).join(', '),
      raw, observations:parse(raw), evidence:{}, findingNotes:{}, reviewed:{}, readings:{}, notes:null, checkedModules:[],
      clearEvent:null, conditions:null, confirmedEmpty:false
    };
  }
  function bucket(code) {
    if (['P0171','P0172','P0401','P0402'].includes(code)) return 'B';
    return /^P030[0-4]$/.test(code) ? 'C' : 'A';
  }
  function analyse(scan) {
    const rows=scan.observations;
    const codes=unique(rows.map(o=>o.baseCode)).sort();
    const ok=eligible(scan.vehicle);
    const warnings = {};
    const active=[];
    for (const code of codes) {
      const relevant=rows.filter(o=>o.baseCode===code && (!o.module || o.module==='ECM'));
      const labels=unique(relevant.map(o=>o.status));
      if (!ok) warnings[code]='varian belum sesuai';
      else if (!engine(code)) warnings[code]='di luar mesin 1A';
      else if (!relevant.length) warnings[code]='modul lain';
      else if (relevant.some(o=>!o.module)) warnings[code]='pastikan modul';
      else if (labels.length>1) warnings[code]='status bertentangan';
      else if (!labels[0]) warnings[code]='pastikan status';
      else if (labels[0]!=='Current') warnings[code]=labels[0];
      else active.push(code);
    }
    const matched=[], blocked=[];
    const assigned=new Set();
    for (const rule of manual.rules) {
      if (!ok || !rule.allOf.every(c=>codes.includes(c))) continue;
      const missing=rule.allOf.filter(c=>!active.includes(c));
      if (missing.length) {
        blocked.push({rule,why:missing.map(c=>c+' · '+warnings[c])});
      } else {
        matched.push(rule);
        rule.allOf.forEach(code=>assigned.add(code));
      }
    }
    const first=unique(rows.filter(o=>o.module==='ECM' && active.includes(o.baseCode) &&
      o.detectionOrder===1 && o.orderSource?.trim()).map(o=>o.baseCode));
    const chronology=first.length===1 ? first[0] : null;
    const levels=['A','B','C'].map(rank=>({rank,codes:active.filter(c=>bucket(c)===rank)}))
      .filter(r=>r.codes.length);
    return {
      ok, warnings, matched, blocked, active, levels, chronology,
      separate:active.filter(c=>!assigned.has(c)),
      first:chronology ? [chronology] : (levels[0]?.codes || []),
      unrelated:codes.filter(c=>!assigned.has(c)),
      history:unique(rows.filter(o=>o.status==='History').map(o=>o.baseCode)),
      onlyHistory:!!rows.length && rows.every(o=>o.status==='History'),
      risk:scan.milState==='flashing'
    };
  }
  // Hanya rujukan yang menunjuk dokumen, bagian, halaman dan terminal yang
  // sama yang boleh menghasilkan peta. Warna saja tidak menghubungkan dua DTC.
  function trace(rule,index) {
    const hint=rule?.paths?.[index];
    if (!hint || !rule.allOf?.length || rule.allOf.length!==rule.references?.length) return null;
    const branches=new Map();
    let ecm=null, sheet=null;
    for (const [i,code] of rule.allOf.entries()) {
      const d=ref.entry(code), info=ref.sensorInfo(code);
      const [section,page,id]=String(rule.references[i]).split(' | ');
      if (!d || d.code!==code || !info || id!==d.suzuki_doc_id ||
          section.split(' dan ')[0]!==d.section_code || Number(page?.split('–')[0])!==d.page) return null;
      const diagram=d.manual_page_ref?.match(/Vol 2 Bab (9A-\d+)\b/)?.[1];
      if (!diagram || (sheet && sheet!==diagram)) return null;
      sheet=diagram;
      const conn=d.connector;
      const pins=ref.paths(conn).filter(p=>p.wire_color===hint.color && p.terminal===hint.terminal);
      const socket=conn?.connector_code?.match?.(/^([A-Z]\d+)\b/)?.[1];
      if (pins.length!==1 || !socket || !/^C\d+-\d+$/.test(pins[0].ecm_pin)) return null;
      const pin=pins[0];
      if (ecm && ecm!==pin.ecm_pin) return null;
      ecm=pin.ecm_pin;
      // Urutan nomor untuk indeks visual. Tidak menyatakan sisi pengamatan.
      const order=conn.face_order || conn.pins.map(p=>p.pin).sort((a,b)=>a-b);
      const b=branches.get(socket);
      if (b && (b.pin!==pin.pin || b.layout!==conn.layout || b.order.join()!==order.join())) return null;
      if (!b) branches.set(socket,{socket,pin:pin.pin,layout:conn.layout,order:[...order],members:[]});
      branches.get(socket).members.push({code,...info,section:d.section_code});
    }
    const ends=[...branches.values()];
    const terminals=hint.color+' · ECM '+ecm+' ↔ '+ends.map(b=>b.socket+' pin '+b.pin).join(', ');
    const label=hint.label+' · '+terminals;
    return {ecm,ends,wire:hint.color,terminal:hint.terminal,role:hint.label,sheet,label,terminals};
  }
  const route=(rule,index)=>trace(rule,index)?.label || null;

  const assessments=['Didukung temuan','Tidak didukung','Belum cukup data'];
  const keys=rule=>rule.hypotheses.map((_,i)=>rule.id+'-'+i);
  const evidenceKeys=new Set(manual.rules.flatMap(keys));
  // Penilaian tanpa catatan tidak mendapat bobot. Tidak ada skor probabilitas.
  function reviewable(value,note) {
    if (value!==assessments[0] && value!==assessments[1]) return false;
    const clean=String(note || '').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    if (!/[a-z]/.test(clean) || /^(n a|na|ok|oke|tes|test|nihil|kosong|unknown|belum|tidak|pending|tanpa bukti)$/.test(clean)) return false;
    // Penanda penundaan yang eksplisit. Teks bebas tidak cukup untuk
    // mengonfirmasi apa pun, mekanik tetap perlu memeriksa sendiri.
    return !/\b(belum|blm|belom|blum|belumdiukur|tidak diukur|tidak diuji|tidak diperiksa|tidak ada (data|bukti|hasil)|tanpa (data|hasil|pengukuran)|not (measured|tested|checked))\b/.test(clean);
  }
  function assess(s,rule,i) {
    const key=keys(rule)[i], value=s.evidence?.[key];
    const note=s.findingNotes?.[key]?.trim() || '';
    if (!trace(rule,i)) return {state:'hold',message:'Tahan penilaian. Cocokkan data soket dan dokumen terlebih dahulu.'};
    if (value===assessments[2]) return {state:'unknown',message:'Lengkapi bukti pada kondisi uji yang diminta manual.'};
    if (!assessments.includes(value)) return {state:'new',message:note?
      'Catatan tersedia. Tinjau kembali sebelum memilih penilaian.':'Belum dinilai. Simpan hasil yang dapat diperiksa kembali.'};
    if (!note) return {state:'pending',message:'Isi bukti dan kondisi uji agar penilaian ini masuk ringkasan.'};
    if (!reviewable(value,note)) return {state:'pending',message:'Catatan belum menjelaskan hasil pemeriksaan. Gunakan Belum cukup data atau lengkapi hasil yang diamati.'};
    if (s.reviewed?.[key]!==true) return {state:'pending',message:'Tinjau catatan dan konfirmasikan pemeriksaan langsung pada jalur ini.'};
    if (value===assessments[1]) return {state:'weak',message:'Temuan belum mendukung jalur ini. Tinjau cabang lain sesuai SOP.'};
    return {state:'supported',message:'Mekanik mencatat bukti pendukung. Verifikasi sesuai SOP sebelum menentukan tindakan.'};
  }
  function progress(s,rule) {
    const states=rule.hypotheses.map((_,i)=>assess(s,rule,i).state);
    const count=state=>states.filter(x=>x===state).length;
    const yes=count('supported'), no=count('weak'), pending=count('pending');
    const left=states.length-yes-no;
    const summary=[yes+' didukung',no+' tidak didukung',left+' belum tuntas'].join(' · ');
    let next;
    if (count('hold')) next='Ada rujukan yang perlu dicocokkan. Tahan kesimpulan.';
    else if (pending) next='Penilaian tanpa bukti atau konfirmasi masih menunggu tinjauan.';
    else if (yes>1) next='Beberapa dugaan didukung mekanik. Verifikasi masing-masing, keduanya bisa terjadi bersama.';
    else if (yes && left) next='Periksa juga dugaan yang masih terbuka. Satu temuan belum menjelaskan semua kode.';
    else if (yes) next='Cocokkan temuan dengan alur manual setiap kode dan hasil scan ulang.';
    else if (!left) next='Bukti belum mendukung dugaan bersama. Lanjutkan SOP masing-masing kode.';
    else next='Bandingkan data tiap kode sebelum menyimpulkan adanya gangguan bersama.';
    return {yes,no,left,pending,summary,next};
  }
  // Pertahankan catatan asli ketika status berubah. Hanya penilaian kelompok
  // yang terpengaruh yang harus ditinjau ulang, termasuk saat kembali Current.
  function reconsider(s,codes) {
    for (const code of codes) if (s.readings?.[code]) s.readings[code].ok=false;
    for (const rule of manual.rules) if (codes.some(c=>rule.allOf.includes(c))) {
      for (const key of keys(rule)) {delete s.evidence[key]; if (s.reviewed) delete s.reviewed[key];}
    }
  }
  function patternChanges(before,after) {
    compare(before,after); // periksa kendaraan, pekerjaan dan urutan waktu
    const start=analyse(before), end=analyse(after);
    return manual.rules.filter(r=>start.matched.includes(r)||end.matched.includes(r)).map(r=>{
      const now=end.matched.includes(r);
      const unknown=r.allOf.filter(c=>!end.active.includes(c)).map(code=>{
        const entries=after.observations.filter(o=>o.baseCode===code);
        if (entries.some(o=>!o.module)) return code+' · pastikan modul';
        if (entries.some(o=>o.module==='ECM')) return code+' · '+end.warnings[code];
        return code+(after.checkedModules.includes('ECM')?' · belum terlihat di ECM':' · ECM belum dipindai');
      });
      const label=now ? (start.matched.includes(r)?'Pola masih lengkap':'Pola baru lengkap') :
        (!after.checkedModules.includes('ECM') && !after.observations.some(o=>o.module==='ECM')
          ? 'Pola belum dapat dibandingkan':'Pola belum lengkap');
      return {codes:r.allOf,label,unknown};
    });
  }
  function validFindings(s) {
    const dict=d=>d && typeof d==='object' && !Array.isArray(d);
    if (s.reviewed!=null && (!dict(s.reviewed) || !Object.entries(s.reviewed).every(
      ([k,v])=>evidenceKeys.has(k) && typeof v==='boolean'))) return false;
    if (s.readings!=null && (!dict(s.readings) || (Object.keys(s.readings).length &&
      !global.JB420Readings?.valid(s)))) return false;
    if (s.findingNotes!=null && (!dict(s.findingNotes) || !Object.entries(s.findingNotes).every(
      ([k,v])=>evidenceKeys.has(k) && typeof v==='string' && v.length<=600))) return false;
    return s.evidence==null || (dict(s.evidence) && Object.entries(s.evidence).every(
      ([k,v])=>evidenceKeys.has(k) && (v==null || assessments.includes(v))));
  }
  function groupModule(scan) {
    const byKey=new Map();
    for (const o of scan.observations) {
      const id=(o.module || '?')+'/'+o.baseCode;
      if (!byKey.has(id)) byKey.set(id,new Set());
      byKey.get(id).add(o.status || '?');
    }
    return byKey;
  }
  function matchesCase(s,c) {
    return !!s && s.scanId===s.caseId && ['brand','model','engine_code','year'].every(k=>same(s.vehicle[k],c[k])) &&
      scope.extractCodes(s.dtc).sort().join(',')===scope.extractCodes(c.dtc).sort().join(',');
  }
  function compare(before, after) {
    if (!before.vehicleId || before.vehicleId!==after.vehicleId || before.caseId!==after.caseId ||
        before.scanId===after.scanId || !['brand','model','engine_code','year'].every(k=>same(before.vehicle[k],after.vehicle[k]))) {
      throw Error('Pastikan dua scan berbeda untuk kasus, kendaraan dan varian yang sama.');
    }
    const a=groupModule(before), b=groupModule(after);
    const results=[];
    const historyTime = Date.parse(before.capturedAt || before.enteredAt);
    const secondTime = Date.parse(after.capturedAt || after.enteredAt);
    if (secondTime<historyTime) throw Error('Waktu scan ulang mendahului scan awal.');
    const event=after.clearEvent;
    for (const key of unique([...a.keys(),...b.keys()]).sort()) {
      const [module,code]=key.split('/');
      const x=a.get(key), y=b.get(key);
      const from=x ? [...x].sort().join(' + ') : '—', to=y ? [...y].sort().join(' + ') : '—';
      const wasRead=after.checkedModules.includes(module);
      const cleared=event?.module===module && Date.parse(event.at)>=historyTime &&
        Date.parse(event.at)<=secondTime && event.confirmed;
      let label;
      if (module==='?' || module==='Lain' || (!y && b.has('?/'+code)) || (!x && a.has('?/'+code))) label='Pastikan modul';
      else if (!x) label='Baru tercatat';
      else if (!y) label=wasRead ? 'Belum terlihat' : 'Modul belum dipindai';
      else if (x.size>1 || y.size>1 || x.has('?') || y.has('?')) label='Terbaca lagi · periksa status';
      else if (cleared && y.has('Current')) label='Muncul kembali'+(from!==to?' · berubah status':'');
      else label=from===to ? 'Tetap terbaca' : 'Berubah status';
      results.push({code,module,from,to,label});
    }
    return results;
  }
  // Pisahkan kunci penyimpanan setiap pembacaan, termasuk jika dua tab terbuka.
  const prefix='agos_jb420_scan_v1_';
  const validId=id=>typeof id==='string' && /^[a-z0-9-]{8,76}$/i.test(id);
  function valid(s) {
    const str=x=>x==null || typeof x==='string';
    return s && validId(s.scanId) && validId(s.caseId) && typeof s.vehicleId==='string' &&
      s.vehicleId.trim() && s.vehicle && typeof s.raw==='string' && Number.isFinite(Date.parse(s.enteredAt)) &&
      validFindings(s) && str(s.capturedAt) && str(s.notes) && str(s.conditions) && Array.isArray(s.checkedModules) &&
      s.checkedModules.every(m=>modules.includes(m)) && Array.isArray(s.observations) &&
      s.observations.every(o=>o && typeof o.rawCode==='string' && o.baseCode===scope.extractCodes(o.rawCode)[0] &&
        !!o.baseCode && str(o.rawLine) && (o.module==null || modules.includes(o.module)) &&
        (o.status==null || statuses.includes(o.status) || o.status==='Lain') &&
        str(o.rawStatus) && str(o.note) && str(o.freezeFrame) && str(o.orderSource));
  }
  function records() {
    const list=[];
    const db=global.localStorage;
    for(let i=0;i<db.length;i++) {
      const k=db.key(i);
      if (!k?.startsWith(prefix)) continue;
      try {
        const s=JSON.parse(db.getItem(k));
        if (valid(s) && k===prefix+s.scanId) list.push(s);
      } catch (_) { /* Jangan ubah data yang tidak terbaca. */ }
    }
    return list.sort((a,b)=>Date.parse(b.enteredAt)-Date.parse(a.enteredAt));
  }
  function restore(input) {
    if (!Array.isArray(input) || input.some(s=>!valid(s))) throw Error('Format catatan scan tidak valid.');
    const index=new Map(records().map(s=>[s.scanId,s]));
    const fresh=new Map();
    for (const s of input) {
      const existing=index.get(s.scanId);
      if (existing && JSON.stringify(existing)!==JSON.stringify(s)) throw Error('ID scan sama dengan isi berbeda. Periksa berkas cadangan.');
      if (!existing) fresh.set(s.scanId,s);
      index.set(s.scanId,s);
    }
    for (const s of fresh.values()) {
      if (s.caseId!==s.scanId) {
        const root=index.get(s.caseId);
        if (!root || root.caseId!==root.scanId) throw Error('Rekaman awal belum tersedia.');
        compare(root,s);
      }
      if (global.localStorage.getItem(prefix+s.scanId) !== null) throw Error('ID scan tersimpan. Rekaman lama dipertahankan.');
    }
    // Jika kuota penyimpanan habis, pembacaan ulang tidak boleh menjadi yatim.
    const ordered=[...fresh.values()].sort((a,b)=>Number(a.caseId!==a.scanId)-Number(b.caseId!==b.scanId));
    for (const s of ordered) global.localStorage.setItem(prefix+s.scanId,JSON.stringify(s));
    return fresh.size;
  }
  global.JB420Scan={manual,statuses,modules,parse,create,engine,eligible,analyse,route,trace,assessments,reviewable,assess,progress,reconsider,patternChanges,compare,matchesCase,records,restore};
})(window);
