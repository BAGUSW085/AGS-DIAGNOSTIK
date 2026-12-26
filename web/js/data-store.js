/**
 * AGOS Smart Diagnostik v4.0 - Offline Data Store (data-store.js)
 * ===============================================================
 * Memisahkan kasus nyata mekanik dari contoh latihan bawaan:
 * - Profil mekanik baru dimulai bersih (0 kasus pribadi).
 * - Sakelar opsional "Tampilkan Contoh Latihan JB420" menampilkan kasus
 *   simulasi JB420 engine saja (berlabel SIMULATION) tanpa mencampur ke
 *   riwayat bengkel asli.
 * - ID kasus baru memakai format anti-tabrakan: K-YYYYMMDD-XXXX.
 * - Migrasi otomatis satu kali dari key lama agos_offline_added_cases_v1.
 */
(function (global) {
  'use strict';

  const STORAGE_KEY_CASES = 'agos_mechanic_cases_v2';
  const STORAGE_KEY_LEGACY = 'agos_offline_added_cases_v1';
  const STORAGE_KEY_MIGRATED = 'agos_mechanic_cases_migrated_v2';
  const STORAGE_KEY_PRACTICE = 'agos_show_practice_v4';

  let _cache = null;

  function randomCode4() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
  }

  function generateCollisionFreeCode(existingCodes) {
    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    for (let tries = 0; tries < 20; tries++) {
      const candidate = `K-${today}-${randomCode4()}`;
      if (!existingCodes.has(candidate.toUpperCase())) return candidate;
    }
    return `K-${today}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  function isPracticeVisible() {
    try {
      return global.localStorage.getItem(STORAGE_KEY_PRACTICE) === '1';
    } catch (_) {
      return false;
    }
  }

  function setPracticeVisible(flag) {
    try {
      global.localStorage.setItem(STORAGE_KEY_PRACTICE, flag ? '1' : '0');
    } catch (_) {}
  }

  function isSimulationCase(c) {
    if (!c) return false;
    return String(c.verification_status || '').toUpperCase() === 'SIMULATION' || c.is_practice === true;
  }

  function migrateLegacyIfNeeded() {
    try {
      if (global.localStorage.getItem(STORAGE_KEY_MIGRATED) === '1') return;
      const currentRaw = global.localStorage.getItem(STORAGE_KEY_CASES);
      const legacyRaw = global.localStorage.getItem(STORAGE_KEY_LEGACY);
      if ((!currentRaw || currentRaw === '[]') && legacyRaw) {
        const oldList = JSON.parse(legacyRaw);
        if (Array.isArray(oldList) && oldList.length > 0) {
          const cleaned = oldList
            .filter((c) => c && !isSimulationCase(c))
            .map((c) => ({
              ...c,
              scope: 'mechanic',
              verification_status: String(c.verification_status || '').toUpperCase() === 'TERVERIFIKASI' ? 'TERVERIFIKASI' : 'DRAFT'
            }));
          if (cleaned.length > 0) {
            global.localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(cleaned));
          }
        }
      }
      global.localStorage.setItem(STORAGE_KEY_MIGRATED, '1');
    } catch (_) {}
  }

  function getMechanicCases() {
    migrateLegacyIfNeeded();
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY_CASES);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((c) => c && !isSimulationCase(c)) : [];
    } catch (_) {
      return [];
    }
  }

  function saveMechanicCases(list) {
    try {
      global.localStorage.setItem(STORAGE_KEY_CASES, JSON.stringify(list));
    } catch (_) {
      throw new Error('Ruang penyimpanan browser tidak cukup. Data sebelumnya tetap aman.');
    }
  }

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

    // Contoh latihan disaring ketat ke Suzuki Grand Vitara JB420 Engine/Immobilizer
    const scope = global.AgosScope;
    const practiceCases = (Array.isArray(historical_cases) ? historical_cases : [])
      .filter((c) => isSimulationCase(c) && (!scope || scope.isCaseInScope(c, dtcCatalogMap)))
      .map((c) => ({ ...c, verification_status: 'SIMULATION', is_practice: true }));

    _cache = {
      baseCases: practiceCases,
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

  async function getAllCases(options = {}) {
    const data = await ensureLoaded();
    const mechanic = getMechanicCases();
    const includePractice = options.includePractice != null ? Boolean(options.includePractice) : isPracticeVisible();
    const combined = includePractice ? [...mechanic, ...data.baseCases] : [...mechanic];
    combined.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')) || String(a.case_code || '').localeCompare(String(b.case_code || '')));
    return combined;
  }

  async function addCase(payload) {
    const data = await ensureLoaded();
    const added = getMechanicCases();
    const existingCodes = new Set([...added, ...data.baseCases].map((c) => String(c.case_code || '').toUpperCase()));

    let caseCode = String(payload.case_code || '').trim().toUpperCase();
    if (!caseCode) {
      caseCode = generateCollisionFreeCode(existingCodes);
    }

    const existingIdx = added.findIndex((c) => String(c.case_code || '').toUpperCase() === caseCode);
    let nextId = existingIdx >= 0 ? added[existingIdx].id : Date.now();
    if (existingIdx < 0) {
      while (added.some((c) => Number(c.id) === nextId)) nextId++;
    }

    const sysCategory = payload.system_category || 'Udara';
    const pembakaranSet = new Set(['Udara', 'Bahan Bakar', 'Pengapian', 'Mekanis']);
    const groupCategory = pembakaranSet.has(sysCategory) ? 'Pembakaran' : 'Pendukung';
    const verStatus = String(payload.verification_status || 'DRAFT').trim().toUpperCase();

    const newCase = {
      scope: 'mechanic',
      id: nextId,
      case_code: caseCode,
      brand: (payload.brand || 'Suzuki').trim(),
      model: (payload.model || 'Grand Vitara JB420').trim(),
      year: payload.year != null && payload.year !== '' ? Number(payload.year) : 2009,
      engine_capacity: payload.engine_capacity || '2.0L',
      engine_code: String(payload.engine_code || 'J20A').trim().toUpperCase(),
      odometer_km: payload.odometer_km != null && payload.odometer_km !== '' ? Number(payload.odometer_km) : null,
      license_plate: String(payload.license_plate || '').trim().toUpperCase(),
      mechanic_name: String(payload.mechanic_name || '').trim(),
      verification_status: verStatus === 'TERVERIFIKASI' ? 'TERVERIFIKASI' : 'DRAFT',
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
        'Manual Repair Suzuki Grand Vitara JB420 - Tindakan: ' +
        (payload.repair_action || '-'),
      created_at: new Date().toISOString().slice(0, 10)
    };

    if (payload.scan_case_id && global.JB420Scan) {
      const log = global.JB420Scan.records().find(x => x.caseId === payload.scan_case_id && x.caseId === x.scanId);
      if (global.JB420Scan.matchesCase(log,newCase)) newCase.scan_case_id = log.caseId;
    }
    if (existingIdx >= 0) added[existingIdx] = newCase;
    else added.push(newCase);
    saveMechanicCases(added);
    return {
      status: 'success',
      id: newCase.id,
      case_code: caseCode,
      verification_status: newCase.verification_status,
      message: `Kasus ${caseCode} (${newCase.brand} ${newCase.model} · Status: ${newCase.verification_status}) tersimpan di perangkat.`,
      case: newCase
    };
  }

  async function verifyCaseById(id) {
    const numId = Number(id);
    const added = getMechanicCases();
    const idx = added.findIndex((c) => Number(c.id) === numId);
    if (idx < 0) {
      throw new Error('Contoh latihan tidak dapat diverifikasi. Hanya kasus nyata bengkel yang bisa diverifikasi.');
    }
    added[idx].verification_status = 'TERVERIFIKASI';
    const code = added[idx].case_code || String(id);
    saveMechanicCases(added);
    return {
      status: 'verified',
      id: numId,
      case_code: code,
      verification_status: 'TERVERIFIKASI',
      message: `Kasus ${code} resmi TERVERIFIKASI Standar Bengkel.`
    };
  }

  async function deleteCaseById(id) {
    const numId = Number(id);
    const added = getMechanicCases();
    const idx = added.findIndex((c) => Number(c.id) === numId);
    if (idx < 0) {
      throw new Error('Contoh latihan bawaan dilindungi dan tidak dapat dihapus.');
    }
    added.splice(idx, 1);
    saveMechanicCases(added);
    return { message: 'Kasus berhasil dihapus.' };
  }

  function backup() {
    const rows = getMechanicCases();
    return {
      backup_format: 'agos-cases-v2',
      scope: 'mechanic',
      exported_at: new Date().toISOString(),
      total_cases: rows.length,
      historical_cases: rows,
      scan_journals: global.JB420Scan?.records() || [],
      total_custom_packs: 0,
      custom_manual_packs: []
    };
  }

  function getPracticeCount() {
    if (_cache && Array.isArray(_cache.baseCases)) return _cache.baseCases.length;
    return 0;
  }

  global.AgosDataStore = {
    ensureLoaded,
    getAllCases,
    getMechanicCases,
    getPracticeCount,
    addCase,
    verifyCaseById,
    deleteCaseById,
    isPracticeVisible,
    setPracticeVisible,
    isSimulationCase,
    backup
  };
})(typeof window !== 'undefined' ? window : globalThis);
