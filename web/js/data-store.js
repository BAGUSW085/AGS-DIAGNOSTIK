/**
 * AGOS Smart Diagnostik — Offline Data Store (data-store.js)
 * ==========================================================
 * Memuat data bawaan (historical_cases, dtc_codes, wiring_diagrams,
 * sensor_specs, repair_manuals, jb420_catalog) dari bundle offline
 * serta mengelola penambahan/penghapusan kasus di localStorage HP
 * tanpa merusak data bawaan.
 */
(function (global) {
  'use strict';

  const personal = false;
  const scope = personal ? 'mechanic' : 'research';
  const storageKey = 'agos_' + scope + '_cases_v2';
  const remote = !personal && global.AgosResearch?.hosted;
  const validCode = c => typeof c==='string' && /^[A-Z0-9_.-]{1,48}$/i.test(c);
  const eligible = c => c && c.scope===scope && validCode(c.case_code)
    && Number.isSafeInteger(c.id) && c.id>0 && !global.AgosDiagnosticEngine.isDemo(c);
  function checked(rows) {
    if (!Array.isArray(rows) || rows.some(c=>!eligible(c) || !['DRAFT','TERVERIFIKASI'].includes(c.verification_status)
        || !['brand','model','complaint','symptom','final_diagnosis','repair_action'].every(k=>typeof c[k]==='string')
        || Object.values(c).some(v=>v!==null&&!['string','number','boolean'].includes(typeof v)))
        || new Set(rows.map(c=>c.id)).size!==rows.length
        || new Set(rows.map(c=>c.case_code.toUpperCase())).size!==rows.length)
      throw Error('Data kasus tidak valid atau bukan milik ruang ini. Data lama dipertahankan.');
    return rows;
  }
  let _cache = null;

  async function loadJsonAsset(filename, fallbackKey) {
    if (global.AGOS_OFFLINE_DATA && global.AGOS_OFFLINE_DATA[fallbackKey]) {
      return global.AGOS_OFFLINE_DATA[fallbackKey];
    }
    const resp = await fetch('data/' + filename);
    if (!resp.ok) {
      throw new Error('Gagal memuat ' + filename);
    }
    return await resp.json();
  }

  async function ensureLoaded() {
    if (_cache) return _cache;
    const [
      historical_cases,
      dtc_codes,
      wiring_diagrams,
      sensor_specs,
      repair_manuals,
      jb420_catalog
    ] = await Promise.all([
      loadJsonAsset('historical_cases.json', 'historical_cases'),
      loadJsonAsset('dtc_codes.json', 'dtc_codes'),
      loadJsonAsset('wiring_diagrams.json', 'wiring_diagrams'),
      loadJsonAsset('sensor_specs.json', 'sensor_specs'),
      loadJsonAsset('repair_manuals.json', 'repair_manuals'),
      loadJsonAsset('jb420_catalog.json', 'jb420_catalog')
    ]);

    const dtcCatalogMap = {};
    if (jb420_catalog && Array.isArray(jb420_catalog.dtc_catalog)) {
      jb420_catalog.dtc_catalog.forEach((item) => {
        const c = String(item.code || '').trim().toUpperCase();
        if (c) dtcCatalogMap[c] = item;
      });
    }

    const dtcCodeMap = {};
    (dtc_codes || []).forEach((row) => {
      const c = String(row.code || '').trim().toUpperCase();
      if (c) dtcCodeMap[c] = row;
    });

    _cache = {
      baseCases: personal ? [] : historical_cases.filter(c=>c.verification_status==="SIMULATION"),
      dtcCodes: Array.isArray(dtc_codes) ? dtc_codes : [],
      dtcCodeMap,
      wiringDiagrams: Array.isArray(wiring_diagrams) ? wiring_diagrams : [],
      sensorSpecs: Array.isArray(sensor_specs) ? sensor_specs : [],
      repairManuals: Array.isArray(repair_manuals) ? repair_manuals : [],
      jb420Catalog: jb420_catalog || {},
      dtcCatalogMap
    };
    return _cache;
  }

  function getAddedCases(){
    if(remote) return global.AgosResearch.rows();
    return checked(JSON.parse(global.localStorage.getItem(storageKey) ?? '[]'));
  }
  async function saveAddedCases(rows){
    checked(rows);
    if(remote){
      if(rows.some(c=>c.license_plate||c.mechanic_name))throw Error('Kosongkan nomor polisi dan nama mekanik untuk riset daring.');
      return global.AgosResearch.save(rows);
    }
    try {global.localStorage.setItem(storageKey,JSON.stringify(rows))}
    catch {throw Error('Ruang penyimpanan tidak cukup. Data sebelumnya dipertahankan.')}
  }
  async function getAllCases(){
    const data=await ensureLoaded();
    const samples=personal || (remote&&!global.AgosResearch.active()) ? [] :
        data.baseCases.filter(c=>c.verification_status==='SIMULATION');
    return [...samples,...getAddedCases()].sort((a,b)=>a.case_code.localeCompare(b.case_code));
  }
  function backup(){
    const rows=getAddedCases();
    return {backup_format:'agos-cases-v2',scope,exported_at:new Date().toISOString(),total_cases:rows.length,
      historical_cases:rows,total_custom_packs:0,custom_manual_packs:[]};
  }
  async function restore(data){
    if(data?.scope!==scope||data.backup_format!=='agos-cases-v2')throw Error('Pilih cadangan AGOS dari ruang yang sama.');
    const incoming=checked(data.historical_cases);
    if(!incoming.length||incoming.length!==data.total_cases)throw Error('Cadangan kosong atau tidak lengkap.');
    const current=getAddedCases();
    if(current.length)throw Error('Pemulihan hanya untuk penyimpanan kosong agar riwayat tidak tercampur. Tidak ada data yang diubah.');
    await saveAddedCases(incoming);
    return {message:incoming.length+' kasus dipulihkan beserta status verifikasinya.',added_cases:incoming.length};
  }
  function legacy(){
    if(!personal)return [];
    const old=JSON.parse(global.localStorage.getItem('agos_offline_added_cases_v1')||'[]');
    if(!Array.isArray(old))throw Error('Periksa data lama.');
    return old.filter(c=>c&&!c.scope&&!global.AgosDiagnosticEngine.isDemo(c))
      .map(c=>({...c,scope,verification_status:'DRAFT'}));
  }
  async function migrate(){
    const rows=legacy();
    return restore({scope,backup_format:'agos-cases-v2',total_cases:rows.length,historical_cases:rows});
  }

  async function addCase(payload) {
    const data = await ensureLoaded();
    if(payload.scope && payload.scope!==scope)throw Error("Asal kasus tidak cocok.");
    const added = getAddedCases();

    let caseCode = String(payload.case_code || '').trim().toUpperCase();
    if (!caseCode) {
      let maxNum = 19; // K019 dicadangkan untuk draf di buku kerja sumber.
      [...data.baseCases, ...added].forEach((c) => {
        const m = String(c.case_code || '').match(/^K0*(\d+)$/i);
        if (m) {
          const n = parseInt(m[1], 10);
          if (n > maxNum) maxNum = n;
        }
      });
      caseCode = 'K' + String(maxNum + 1).padStart(3, '0');
    }

    if (!validCode(caseCode))throw Error("ID kasus tidak valid.");
    if (global.AgosDiagnosticEngine.isDemo({...payload,case_code:caseCode})) throw new Error('ID simulasi tidak dapat digunakan untuk kasus lapangan.');
    const existingIdx = added.findIndex((c) => String(c.case_code || '').toUpperCase() === caseCode);
    if (existingIdx>=0) throw new Error('ID sudah tersimpan. Data lama dipertahankan.');
    let nextId = Date.now();
    while(added.some(c=>c.id===nextId)) nextId++;

    const sysCategory = payload.system_category || 'Udara';
    const pembakaranSet = new Set(['Udara', 'Bahan Bakar', 'Pengapian', 'Mekanis']);
    const groupCategory = pembakaranSet.has(sysCategory) ? 'Pembakaran' : 'Pendukung';
    

    const newCase = {
      scope, id: nextId,
      case_code: caseCode,
      brand: (payload.brand || 'Umum').trim(),
      model: (payload.model || '-').trim(),
      year: payload.year || null,
      engine_capacity: payload.engine_capacity || '-',
      engine_code: String(payload.engine_code || '').trim().toUpperCase(),
      odometer_km: payload.odometer_km != null && payload.odometer_km !== '' ? Number(payload.odometer_km) : null,
      license_plate: remote ? '' : String(payload.license_plate || '').trim().toUpperCase(),
      mechanic_name: remote ? '' : String(payload.mechanic_name || '').trim(),
      verification_status: 'DRAFT',
      complaint: (payload.complaint || '').trim(),
      symptom: (payload.symptom || '').trim(),
      dtc: (payload.dtc || 'Tidak ada').trim() || 'Tidak ada',
      stft: payload.stft ?? null,
      ltft: payload.ltft ?? null,
      rpm: payload.rpm ?? null,
      o2_voltage: payload.o2_voltage ?? null,
      map_kpa: payload.map_kpa ?? null,
      maf_gps: payload.maf_gps ?? null,
      ect_c: payload.ect_c ?? null,
      inspection_findings: (payload.inspection_findings || '').trim(),
      final_diagnosis: (payload.final_diagnosis || '').trim(),
      repair_action: (payload.repair_action || '').trim(),
      system_category: sysCategory,
      affected_system: payload.affected_system || null,
      group_category: groupCategory,
      manual_book_ref:
        'Buku Pedoman Perbaikan Workshop Manual - Prosedur Servis Standar. Tindakan: ' +
        (payload.repair_action || '-'),
      created_at: new Date().toISOString().slice(0, 10)
    };

    added.push(newCase);
    await saveAddedCases(added);
    return {
      status: 'success',
      id: newCase.id,
      case_code: caseCode,
      verification_status: newCase.verification_status,
      message: `Kasus ${caseCode} (${newCase.brand} ${newCase.model} · Status: ${newCase.verification_status}) ${remote?'tersimpan di ruang riset.':'tersimpan di perangkat.'}`,
      case: newCase
    };
  }

  async function verifyCaseById(id) {
    const numId = Number(id);
    const added = getAddedCases();
    const idx = added.findIndex((c) => Number(c.id) === numId);
    let code = String(id);
    if (idx < 0 || global.AgosDiagnosticEngine.isDemo(added[idx])) throw new Error('Simulasi tidak dapat diverifikasi.');
    if (idx !== -1) {
      added[idx].verification_status = 'TERVERIFIKASI';
      code = added[idx].case_code || code;
      await saveAddedCases(added);
    }
    return {
      status: 'verified',
      id: numId,
      case_code: code,
      verification_status: 'TERVERIFIKASI',
      message: `Kasus ${code} resmi TERVERIFIKASI Standar Bengkel!`
    };
  }

  async function deleteCaseById(id) {
    const numId = Number(id);
    const added = getAddedCases();
    const idx = added.findIndex((c) => Number(c.id) === numId);
    if (idx < 0 || global.AgosDiagnosticEngine.isDemo(added[idx])) throw new Error('Contoh bawaan dilindungi.');
    added.splice(idx,1);
    await saveAddedCases(added);
    return { message: 'Kasus berhasil dihapus.' };
  }

  global.AgosDataStore = Object.freeze({
    scope,backup,restore,legacy,migrate,
    ensureLoaded,
    getAllCases,
    addCase,
    verifyCaseById,
    deleteCaseById
  });
})(typeof window !== 'undefined' ? window : globalThis);
