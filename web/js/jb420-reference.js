/* JB420. Keep service data separate from simulation and from historical cases.
 * Catalog is embedded in the PWA. A missing entry must not select a similar part.
 */
(function(global) {
  'use strict';
  const source = global.AGOS_OFFLINE_DATA?.jb420_catalog?.dtc_catalog || [];
  const catalog = new Map(source.filter(d => global.AgosScope.isChapterActive(d.section_code)).map(d => [d.code,d]));
  const groups = new Set(['coil_4w', 'ckp_3w', 'can_g20', 'af_c36']);
  const entry = code => catalog.get(String(code || '').trim().toUpperCase());

  // Satu kode aktif memiliki tepat satu modul dan halaman rujukan. Jika
  // daftar foto diurutkan ulang, jangan menggantinya dengan halaman pertama.
  function atlasCodes(id) {
    return Array.from(catalog.values()).filter(d => d.atlas_module_id === id).map(d => d.code);
  }
  function atlasTarget(code) {
    const d = entry(code);
    if (!d || !global.AgosScope.isChapterActive(d.section_code)) return null;
    const module = global.JB420_WIRING_ATLAS?.find(m => m.id === d.atlas_module_id);
    if (!global.AgosScope.isAtlasModuleActive(module)) return null;
    const index = d.atlas_photo_index;
    if (!Number.isInteger(index) || index < 0 || !d.oem_wiring_image ||
        module.photos?.[index]?.img !== d.oem_wiring_image) return null;
    return {entry: d, module, index};
  }
  function valid(c) {
    if (!c || !Array.isArray(c.pins)) return false;
    const n=c.pin_count, layout=/^([12])x([1-8])$/.exec(c.layout);
    if (!layout || +layout[1] * +layout[2] !== n || c.pins.length !== n) return false;
    const permutation = a => Array.isArray(a) && a.length===n && new Set(a).size===n &&
      a.every(i=> Number.isInteger(i) && i>=1 && i<=n);
    if (!permutation(c.pins.map(p=>p?.pin)) || (c.face_order && !permutation(c.face_order))) return false;
    return c.pins.some(p=>!p.unmapped) && c.pins.every(p => p.unmapped
      ? !p.wire_color && !p.ecm_pin && !p.terminal
      : Boolean(p.wire_color && p.terminal && p.ecm_pin && p.function));
  }
  function paths(conn) {
    return !valid(conn) ? [] : conn.pins.filter(p=>!p.unmapped).sort((a,b)=>a.pin-b.pin);
  }
  function pinRows(conn) {
    return paths(conn).map(p=>({
      pin: p.ecm_pin+' (Pin '+p.pin+')',
      signal: p.wire_color+' — '+p.terminal, function:p.function
    }));
  }
  // Ringkasan awal hanya memuat arti kode. Tidak boleh menarik tindakan
  // pertama atau hasil perbaikan kendaraan yang berbeda ke teks pelanggan.
  function label(code) {
    const d = entry(code);
    if (!d) return '';
    if (d.code === 'P0300') return 'Gangguan pembakaran (misfire) acak atau pada beberapa silinder';
    if (/^P030[1-4]$/.test(d.code)) return 'Gangguan pembakaran (misfire) pada silinder ' + d.code.slice(-1);
    return d.description_id;
  }
  function summary(code, fromSymptom=false) {
    const d=entry(code);
    if (!d || fromSymptom) {
      return 'Keluhan sudah dicatat. Kami perlu memeriksa kendaraan dan membaca kode gangguan untuk mengetahui penyebabnya.';
    }
    const subject = ['P0037','P0038'].includes(d.code)
      ? 'rangkaian pemanas sensor oksigen belakang'
      : String(label(d.code)).replace(/^Gangguan pembakaran/, 'gangguan pembakaran').replace(/[.\s]+$/, '');
    return `Kode ${d.code} berkaitan dengan ${subject}. Kami perlu memeriksa kendaraan untuk memastikan penyebab dan menentukan tindakan yang sesuai.`;
  }

  function advise(a,code,fromSymptom=false) {
    if (!a) return a;
    const d=entry(code);
    const out={...a, is_pinout_verified:false, verification_status:'UNVERIFIED'};
    if (!d) {
      return {...out, primary_dtc_code:'', connector:null, wiring_pinout:[], sensor_standards:[],
        idle_standards:[],scanner_standards:[],oem_wiring_image:'',atlas_module_id:'',
        sim_circuit_key:'dynamic',manual_page_ref:'',section_code:'',manual_book_section:'Pemeriksaan awal · belum ada rujukan DTC aktif',
        customer_summary:summary(''),
        cause_summary:'Belum ada bukti untuk menentukan penyebab.',cause_items:[],
        repair_options:[{tag:'Pemeriksaan awal',title:'Catat hasil pemeriksaan',desc:'Identifikasi sistem dan kode sebelum memilih prosedur khusus.'}],
        step_by_step_repair:['Catat kondisi saat keluhan muncul dan baca kode scanner bila tersedia.','Gunakan diagram yang sesuai kendaraan setelah komponen teridentifikasi.'],
        relearn_reset_steps:['Jangan lakukan reset tanpa prosedur yang sesuai.']};
    }
    Object.assign(out,{primary_dtc_code:d.code,customer_summary:summary(d.code,fromSymptom),active_pack_id:'suzuki_jb420_builtin',
      section_code:d.section_code,sim_circuit_key:d.sim_circuit_key,manual_page_ref:d.manual_page_ref,
      wiring_cross_ref_note:d.wiring_cross_ref_note,wiring_ref_id:d.wiring_ref_id,shared_with_dtcs:d.shared_with_dtcs,
      oem_wiring_image:d.oem_wiring_image,atlas_module_id:d.atlas_module_id,atlas_photo_index:d.atlas_photo_index,
      connector:valid(d.connector)?d.connector:null,
      wiring_pinout:d.section_code.startsWith('10C-') ? global.AgosScope.getIcmG24Pinouts() : pinRows(d.connector)
    });
    if (groups.has(d.sim_circuit_key) || d.sim_circuit_key==='ect_2w') {
      out.sensor_standards=d.standard_specs;
      out.idle_standards=d.idle_standards;
      out.scanner_standards=d.scanner_standards;
    }
    if (groups.has(d.sim_circuit_key)) {
      out.step_by_step_repair=d.repair_steps;
      out.repair_options=d.curated_repair_options;
      out.relearn_reset_steps=['Simpan hasil pemeriksaan. Ikuti ketentuan reset khusus '+d.section_code+' hanya setelah penyebab terkonfirmasi.'];
    }
    return out;
  }
  function apply(result) {
    if (!result || result.out_of_scope) return result;
    // A book lookup has no case similarity or repair verification status.
    if (String(result.top_case_code || '').startsWith('MANUAL-')) {
      result.top_score_percent=null;
      result.top_category_label='Rujukan manual';
      result.top_headline='Kode ditemukan di manual. Penyebab kerusakan masih perlu dibuktikan pada kendaraan.';
    }
    if (result.from_symptom && String(result.top_case_code || '').startsWith('MANUAL-')) {
      result.top_category_label='Panduan gejala';
      result.top_headline='Rujukan dari kata kunci keluhan. Kode pada panduan belum dibaca dari scanner.';
    }
    if (!result.ranked_matches?.length && !String(result.top_case_code || '').startsWith('MANUAL-')) {
      result.top_score_percent=null;
      result.top_headline='Belum ada kasus bengkel yang dapat dibandingkan. Catat temuan pemeriksaan terlebih dahulu.';
    }
    const codes=result.active_dtc_codes || [];
    const code=codes[0];
    result.direct_manual_advice=advise(result.direct_manual_advice,code,result.from_symptom);
    for (const key of Object.keys(result.per_dtc_advices || {})) {
      result.per_dtc_advices[key]=advise(result.per_dtc_advices[key],key,result.from_symptom);
    }
    return result;
  }
  const cautions={
    af_c36:'C36 memiliki 8 posisi. Hanya 6 jalur ditampilkan di 9A-43. Cocokkan sisi konektor pada 9A-92 dan sisi komponen pada 1C-7.',
    can_g20:'G20 dilihat dari sisi terminal (1A-159, gambar D). Hanya jalur CAN yang disorot. Posisi lain dapat terhubung ke sistem lain.',
    ckp_3w:'9A-45 menunjukkan jalur harness. Penomoran pengujian sensor di 1C-9 berbeda. Titik probe ditahan sampai sisi dan varian sensor dipastikan.',
    coil_4w:'Gambar mengikuti 9A-41 dan 9A-92 untuk J20A. Pastikan silinder, sisi konektor dan kondisi kelistrikan pada unit.'
  };
  // Each highlighted line refers to a catalog terminal, never a guessed pair of probes.
  function reference(code) {
    const d=entry(code);
    if (!d || !groups.has(d.sim_circuit_key)) return null;
    const isCoil=d.sim_circuit_key==='coil_4w';
    const cyl=isCoil ? Number(code.slice(-1)) || 1 : null;
    const conn=isCoil ? entry('P030'+cyl)?.connector : d.connector;
    if (!valid(conn) || !valid(d.connector)) return null;
    const pins=paths(conn), caution=cautions[d.sim_circuit_key];
    const label=isCoil?'Koil #'+cyl+' · C4'+(cyl-1)+' · J20A':conn.connector_code;
    const wires=pins.map((p,i)=>({
      sourceType:p.source_type,ecmPin:p.ecm_pin,sensorPin:'Pin '+p.pin,pinNumber:p.pin,ecmFunc:p.terminal,
      label:p.wire_color+' · '+p.terminal,color:global.wireHexFromLabel(p.wire_color,i)
    }));
    const steps=pins.map((p,i)=>({
      activeWires:[i],faultWire:i,posWire:-1,negWire:-1,
      title:'Pin '+p.pin+' · '+p.terminal,sub:p.ecm_pin+' · '+p.wire_color,
      mode:'REFERENSI DIAGRAM',probePosLabel:'Pin '+p.pin+' · '+p.wire_color,
      probeNegLabel:p.ecm_pin,spec:d.manual_page_ref,instruction:p.function,
      normalVal:'—',normalVerdict:caution
    }));
    return {referenceOnly:true, connector:conn, connectorLabel:label,connectorLayout:conn.layout,
      pinCount:conn.pin_count, badge:conn.pin_count+' POSISI · '+wires.length+' JALUR',
      sensorTitle:isCoil?'KOIL #'+cyl:label.split(' ')[0],sensorSub:conn.layout+' · J20A',
      sensorHeader:label,ecmHeader:d.sim_circuit_key==='can_g20'?'JARINGAN CAN':'JALUR JB420',
      manualSourceLabel:'Rujukan diagram · titik ukur ditahan', manualSourceSubtitle:caution,
      manualSourceVerified:false, needsPhysicalConfirm:true, isCoilCircuit:isCoil,
      coilArchKey:isCoil?'suzuki_jb420_builtin':null,coilCyl:cyl,wires,steps};
  }
  global.JB420Ref={entry,label,summary,atlasCodes,atlasTarget,valid,paths,pinRows,reference,advise,apply,requiresReference:key=>groups.has(key)};
})(window);
