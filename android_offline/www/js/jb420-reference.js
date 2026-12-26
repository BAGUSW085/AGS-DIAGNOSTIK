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

  // Ringkasan Bab 1A, edisi Indonesia. Pasangkan kode, bagian dan ID dokumen
  // sebelum memakai panduan. Jangan mengambil tindakan berdasarkan kata kunci.
  const procedures = {
    P0102: ['maf','1A-65', 'S5JB0A1104018','rendah'],
    P0103: ['maf','1A-66', 'S5JB0A1104019','tinggi'],
    P0107: ['map','1A-70', 'S5JB0A1104021','rendah'],
    P0108: ['map','1A-71', 'S5JB0A1104022','tinggi'],
    P0112: ['iat','1A-77', 'S5JB0A1104024','rendah'],
    P0113: ['iat','1A-79', 'S5JB0A1104025','tinggi'],
    P0117: ['ect','1A-84', 'S5JB0A1104027','rendah'],
    P0118: ['ect','1A-85', 'S5JB0A1104028','tinggi'],
    P0122: ['main','1A-88','S5JB0A1104073','rendah'],
    P0123: ['main','1A-91','S5JB0A1104074','tinggi'],
    P0222: ['sub','1A-105','S5JB0A1104075','rendah'],
    P0223: ['sub','1A-108','S5JB0A1104076','tinggi'],
    P0532: ['ac','1A-141','S5JB0A1104051','rendah'],
    P0533: ['ac','1A-143','S5JB0A1104052','tinggi'],
    P1501: ['eld','1A-154','S5JB0A1104093','rendah'],
    P1502: ['eld','1A-154','S5JB0A1104093','tinggi']
  };
  const tp = {
    assembly:'unit throttle elektronik', specs:/^Suplai .*TPS|^TPS Main/i,
    stream:/^TP SENSOR 1/i, lead:'Bandingkan kanal utama dan kanal kedua dengan acuan masing-masing pada posisi pedal yang ditentukan manual. Nilai keduanya tidak harus sama.'
  };
  const sensors = {
    main:{...tp, name:'sensor posisi throttle utama', data:'TP SENSOR 1 VOLT',
      pins:['TPS MAIN','VREF +5V','TPS GND']},
    sub:{...tp, name:'sensor posisi throttle kedua', data:'TP SENSOR 2 VOLT',
      pins:['TPS SUB','VREF +5V','TPS GND']},
    maf:{name:'sensor aliran udara MAF', assembly:'unit sensor MAF dan IAT', data:'MAF',
      pins:['MAF SIG','+B 12V','MAF GND'], specs:/MAF/i, stream:/^MAF\b/i,
      lead:'Bandingkan pembacaan aliran udara pada kondisi mesin yang ditentukan dengan Data Scan Tool. Catat putaran mesin bersama hasilnya.'},
    iat:{name:'sensor suhu udara masuk IAT', assembly:'unit sensor MAF dan IAT', data:'INTAKE AIR TEMP',
      pins:['IAT SIG','SENS GND'], specs:/IAT/i, stream:/^INTAKE AIR TEMP/i,
      lead:'Cocokkan suhu udara masuk dengan kondisi udara saat pengujian. Kanal suhu berbagi soket dengan MAF. Ikuti jalur IAT.'},
    map:{name:'sensor tekanan manifold MAP', assembly:'sensor MAP', data:'MAP',
      pins:['MAP SIG','VREF +5V','SENS GND'], specs:/MAP/i, stream:/^MAP\b/i,
      lead:'Catat tekanan manifold dan kondisi mesin pada saat pengambilan data. Gunakan acuan yang sesuai dengan kondisi tersebut.'},
    ect:{name:'sensor suhu cairan pendingin ECT', assembly:'sensor ECT', data:'COOLANT TEMP',
      pins:['ECT SIG','SENS GND'], specs:/ECT|C37-24|C37-57/i, stream:/^COOLANT TEMP/i,
      lead:'Periksa kewajaran pembacaan suhu cairan pendingin terhadap kondisi mesin saat pengujian.'},
    ac:{name:'sensor tekanan refrigeran A/C', assembly:'sensor tekanan refrigeran A/C', data:'A/C PRESSURE',
      pins:['ACP SIG','VREF +5V','SENS GND'], specs:/A\/C Pressure/i, stream:/^A\/C PRESSURE/i,
      lead:'Ikuti pemeriksaan suplai sensor menurut cabang manual. Catat kondisi A/C bersama nilai tekanan jika parameter tersedia. Pembacaan sensor saja belum memastikan jumlah refrigeran.'},
    eld:{name:'sensor arus beban listrik', assembly:'sensor arus beban listrik', data:'BATTERY CURRENT',
      pins:['ELD SIG','VREF +5V','SENS GND'], specs:/ELC Sensor|ELD Sensor/i, stream:/^BATTERY CURRENT/i,
      lead:'Ikuti pemeriksaan suplai dan massa sensor sebelum menilai keluarannya. Catat beban listrik dan keadaan mesin saat membandingkan data pendukung.'}
  };
  // Keterangan cabang hanya berasal dari panduan dengan dokumen yang cocok.
  function sensorInfo(code) {
    const d=entry(code), key=procedures[code];
    if (!d || !key || key[1]!==d.section_code || key[2]!==d.suzuki_doc_id) return null;
    const {name,data,lead}=sensors[key[0]];
    return {name,data,lead};
  }
  // Gunakan daftar sinyal yang sama di panduan dan pencarian manual.
  function guidePins(code) {
    const cfg=sensorInfo(code);
    if (!cfg) return [];
    const names=sensors[procedures[code][0]].pins;
    const rows=paths(entry(code).connector);
    const matches=names.map(name=>rows.filter(p=>p.terminal===name));
    return matches.every(list=>list.length===1) ? matches.flat() : [];
  }
  function circuitGuide(d, fromSymptom) {
    const key=procedures[d.code];
    if (!key) return null;
    const [kind,section,doc,level]=key;
    const info=sensors[kind];
    if (section!==d.section_code || doc!==d.suzuki_doc_id) {
      return {
        circuit_guide:true, diagnosis_title:d.code+' · rujukan perlu dicocokkan',
        manual_book_section:d.code+' · verifikasi edisi manual dan nomor dokumen',
        cause_summary:'Kecocokan dokumen belum dipastikan. Tahan kesimpulan.',
        cause_items:[],repair_options:[],relearn_reset_steps:[],sensor_standards:[],scanner_standards:[],idle_standards:[],
        step_by_step_repair:['Cocokkan kode, varian dan edisi manual sebelum melanjutkan.']
      };
    }
    const conn=d.connector;
    const rows=paths(conn);
    const linked=info.pins.map(terminal=>rows.filter(p=>p.terminal===terminal));
    const route = linked.every(a=>a.length===1) && conn?.connector_code
      ? linked.map(([p])=>`${p.terminal} · ${p.wire_color} · ${conn.connector_code.split(' ')[0]} pin ${p.pin} ↔ ${/^C\d+-/.test(p.ecm_pin)?'ECM ':''}${p.ecm_pin}`).join(' / ')
      : 'Pemetaan belum lengkap. Cocokkan diagram untuk varian ini.';
    const chapter=`${d.code} · ${section} · PDF ${d.page}–${d.page_end} · ${doc}`;
    const stream=(d.scanner_standards || []).filter(s=>info.stream.test(s.parameter));
    const standard=(d.standard_specs || []).filter(s=>info.specs.test(s.parameter));
    const focus=`${d.code} menjelaskan sinyal ${info.name} yang ${level}. Bedakan gangguan rangkaian dari kerusakan komponen.`;
    return {
      circuit_guide:true, focus_data:info.data, diagnosis_title:label(d.code),
      system_category:kind==='ac'||kind==='eld'?'Kelistrikan':kind==='ect'?'Pendingin':'Udara',
      group_category:kind==='ac'||kind==='eld'||kind==='ect'?'Pendukung':'Pembakaran',
      manual_book_section:'Panduan AGOS · '+chapter,
      cause_summary:(fromSymptom?'Rujukan gejala. Pastikan kode dengan scanner. ':'') + focus,
      cause_items:[
        {title:'Koneksi atau jalur '+info.name,desc:route},
        {title:'Respons '+info.name,desc:info.data+' · '+info.lead},
        {title:'Gangguan sesekali atau pada sisi ECM',desc:'Jika gangguan tidak muncul saat diperiksa, cocokkan kondisi kejadian dan koneksi. Tinjau ECM hanya melalui cabang manual yang sesuai.'}
      ],
      repair_options:[
        {title:'Verifikasi rangkaian '+info.name,desc:'Catat parameter, satuan, kondisi pengujian serta hasil perbandingan dengan '+section+'.'},
        {title:'Perbaiki konektor atau jalur yang terbukti bermasalah',desc:'Catat lokasi dan bukti kerusakan. Verifikasi ulang sesudah perbaikan.'},
        {title:'Ganti '+info.assembly+' jika kerusakan terkonfirmasi',desc:'Gunakan opsi ini hanya jika hasil pengujian pada cabang manual mengarah ke unit tersebut dan gangguan jalur telah disisihkan.'}
      ],
      step_by_step_repair:[
        `Catat bukti untuk ${d.code} 1) Simpan status asli, Pending dan freeze frame yang tersedia. 2) Pastikan pemeriksaan awal sistem kontrol mesin dan emisi sesuai manual telah dilakukan.`,
        `Fokus pemeriksaan · ${info.data} 1) ${info.lead} 2) Jika alat tidak menampilkan parameter ini, catat keterbatasannya. Jangan menebak hasil.`,
        `Telusuri rangkaian sesuai ${section} 1) ${route} 2) Cocokkan sisi soket, keadaan konektor dan kondisi pengujian di manual. Ikuti cabang sesuai hasil, tanpa menyimpulkan kerusakan hanya dari warna kabel.`,
        `Tentukan tindak lanjut 1) Bila hasil menyimpang, lanjutkan pemeriksaan pembeda di ${section}. Jika gejala tidak muncul, periksa riwayat gangguan sesekali. 2) Catat bukti sebelum memilih tindakan. Bandingkan scan ulang pada kondisi uji yang sesuai.`
      ],
      relearn_reset_steps:['Ikuti ketentuan setelah perbaikan di manual untuk pekerjaan yang benar-benar dilakukan. Kode ini saja tidak menentukan perlunya reset atau kalibrasi.'],
      sensor_standards:standard, idle_standards:d.idle_standards || [],scanner_standards:stream
    };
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
    const guide=circuitGuide(d,fromSymptom);
    if (guide) Object.assign(out,guide);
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
  global.JB420Ref={entry,sensorInfo,guidePins,label,summary,hasCircuitGuide:code=>Object.prototype.hasOwnProperty.call(procedures,code),atlasCodes,atlasTarget,valid,paths,pinRows,reference,advise,apply,requiresReference:key=>groups.has(key)};
})(window);
