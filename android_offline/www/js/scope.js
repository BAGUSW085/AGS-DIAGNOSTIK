/**
 * AGOS Smart Diagnostik v4.0 - Single Source of Active Scope (scope.js)
 * =====================================================================
 * Mengunci fokus aktif aplikasi ke Suzuki Grand Vitara JB420 (J20A)
 * sistem Engine / EFI (Bab 1A) + Immobilizer (Bab 10C) berdasarkan
 * konfigurasi web/data/scope.json.
 */
(function (global) {
  'use strict';

  const DEFAULT_CONFIG = {
    version: '4.0.0-m1.2.1',
    scope_label: 'JB420 Engine + Immobilizer',
    vehicle: {
      brand: 'Suzuki',
      model: 'Grand Vitara JB420',
      year_default: 2009,
      year_min: 2006,
      year_max: 2015,
      engine_code: 'J20A',
      engine_label: 'J20A 2.0L Bensin EFI',
      pack_id: 'suzuki_jb420_builtin'
    },
    active_chapters: ['1A', '10C'],
    active_atlas_modules: [
      'gv_ign_coil',
      'gv_ecm_power',
      'gv_ckp',
      'gv_cmp',
      'gv_maf_iat',
      'gv_map',
      'gv_ect',
      'gv_af_ho2s',
      'gv_etc_app',
      'gv_injector',
      'gv_fuel_pump',
      'gv_cooling_fan',
      'gv_cranking',
      'gv_charging',
      'gv_knock',
      'gv_egr_evap_imtv',
      'gv_vss_brake_ac',
      'gv_can_bus',
      'gv_nonwiring_p0171',
      'gv_nonwiring_p0420',
      'gv_ecm_full_a5',
      'gv_mod_icm',
      'gv_base_colors',
      'gv_base_fuse',
      'gv_base_ground',
      'gv_base_connectors'
    ],
    archived_chapters: {
      '4E': 'ABS / EBD (Antilock Brake System)',
      '5A': 'TCM A/T (Transmisi Otomatis)',
      '7B': 'HVAC (AC Otomatis)',
      '8B': 'SRS Air Bag (Supplemental Restraint System)',
      '10B': 'BCM (Body Electrical Control Module)',
      '10E': 'KSCM (Keyless Start System)'
    }
  };

  let _config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  let _loaded = false;

  async function loadConfig() {
    if (_loaded) return _config;
    _loaded = true;
    try {
      if (global.location && global.location.protocol !== 'file:') {
        const resp = await fetch('data/scope.json');
        if (resp && resp.ok) {
          const parsed = await resp.json();
          if (parsed && Array.isArray(parsed.active_chapters)) {
            _config = parsed;
          }
        }
      }
    } catch (_) {
      // Gunakan DEFAULT_CONFIG sinkron saat offline / file://
    }
    return _config;
  }

  function extractChapter(sectionCode) {
    const m = String(sectionCode || '').trim().toUpperCase().match(/^(\d+[A-Z])/);
    return m ? m[1] : '';
  }

  function isChapterActive(sectionCode) {
    const ch = extractChapter(sectionCode);
    if (!ch) return false;
    return (_config.active_chapters || []).includes(ch);
  }

  function getCatalogMap() {
    const raw = global.AGOS_OFFLINE_DATA && global.AGOS_OFFLINE_DATA.jb420_catalog;
    const list = (raw && Array.isArray(raw.dtc_catalog)) ? raw.dtc_catalog : [];
    const map = {};
    for (let i = 0; i < list.length; i++) {
      const c = String(list[i].code || '').trim().toUpperCase();
      if (c) map[c] = list[i];
    }
    return map;
  }

  function getModulePinouts() {
    const raw = global.AGOS_OFFLINE_DATA && global.AGOS_OFFLINE_DATA.jb420_catalog;
    return (raw && raw.module_pinouts) ? raw.module_pinouts : {};
  }

  function isDtcInScope(codeRaw, catalogMapArg) {
    const code = String(codeRaw || '').trim().toUpperCase();
    if (!code) return { inScope: true, code: '', chapter: '', systemName: '' };

    const catalogMap = catalogMapArg || getCatalogMap();
    const entry = catalogMap[code];
    if (entry) {
      const ch = extractChapter(entry.section_code);
      if (isChapterActive(ch)) {
        return {
          inScope: true,
          code,
          chapter: ch,
          systemName: String(entry.system_category || '').split(' (Vol')[0] || 'Engine Control (ECM J20A)'
        };
      }
      const sysName = (_config.archived_chapters && _config.archived_chapters[ch])
        || String(entry.system_category || '').split(' (Vol')[0]
        || 'Sistem Non-Engine';
      return {
        inScope: false,
        code,
        chapter: ch,
        systemName: sysName,
        message: `Kode ${code} di luar cakupan diagnosa engine versi ini (${sysName}, Bab ${ch || '-'}). Versi v4.0 fokus pada Sistem Engine (Bab 1A) dan Immobilizer (Bab 10C) Grand Vitara JB420.`
      };
    }

    // Deteksi heuristik kode non-engine yang tidak ada di katalog JB420
    if (/^C[0-9A-F]{4}$/.test(code)) {
      return {
        inScope: false,
        code,
        chapter: '4E',
        systemName: 'ABS / Chassis',
        message: `Kode ${code} di luar cakupan diagnosa engine versi ini (Sistem ABS / Chassis).`
      };
    }
    if (/^B[0-9A-F]{4}$/.test(code)) {
      return {
        inScope: false,
        code,
        chapter: '8B/7B/10B',
        systemName: 'Bodi / SRS Air Bag / AC',
        message: `Kode ${code} di luar cakupan diagnosa engine versi ini (Sistem Bodi / SRS Air Bag / HVAC).`
      };
    }
    if (/^P0[789][0-9A-F]{2}$|^P1[78][0-9A-F]{2}$/.test(code)) {
      return {
        inScope: false,
        code,
        chapter: '5A',
        systemName: 'Transmisi Otomatis (TCM A/T)',
        message: `Kode ${code} di luar cakupan diagnosa engine versi ini (Sistem Transmisi Otomatis / TCM).`
      };
    }
    if (/^KLS-\d{1,2}$/.test(code)) {
      return {
        inScope: false,
        code,
        chapter: '10E',
        systemName: 'Keyless Start System (KSCM)',
        message: `Kode ${code} di luar cakupan diagnosa engine versi ini (Sistem Keyless Start / KSCM).`
      };
    }
    if (/^U[0-9A-F]{4}$/.test(code)) {
      return {
        inScope: false,
        code,
        chapter: '4E/10B',
        systemName: 'Jaringan Non-Engine (ABS/BCM)',
        message: `Kode ${code} di luar cakupan diagnosa engine versi ini (Jaringan ABS / BCM). Gunakan kode CAN ECM seperti P1674 / P1676 / P1678.`
      };
    }

    return { inScope: true, code, chapter: '1A', systemName: 'Engine / OBD-II Powertrain' };
  }

  function checkQueryScope(rawText, catalogMapArg) {
    const text = String(rawText || '').trim().toUpperCase();
    const matches = Array.from(new Set(text.match(/\b(?:[PCBU][0-9A-F]{4}|KLS-\d{1,2})\b/g) || []));
    const inScopeCodes = [];
    const outOfScope = [];
    matches.forEach((c) => {
      const res = isDtcInScope(c, catalogMapArg);
      if (res.inScope) inScopeCodes.push(c);
      else outOfScope.push(res);
    });
    return { allCodes: matches, inScopeCodes, outOfScope };
  }

  function isAtlasModuleActive(mod) {
    if (!mod || !mod.id) return false;
    return (_config.active_atlas_modules || []).includes(mod.id);
  }

  function isCaseInScope(caseItem, catalogMapArg) {
    if (!caseItem) return false;
    const brand = String(caseItem.brand || '').toLowerCase();
    const model = String(caseItem.model || '').toLowerCase();
    const eng = String(caseItem.engine_code || '').toLowerCase();
    const code = String(caseItem.case_code || '').toUpperCase();
    const isJb = brand.includes('suzuki') && (model.includes('vitara') || model.includes('jb420') || eng.includes('j20a') || code.startsWith('GV'));
    if (!isJb) return false;
    const dtcCheck = checkQueryScope(caseItem.dtc || '', catalogMapArg);
    if (dtcCheck.outOfScope.length > 0 && dtcCheck.inScopeCodes.length === 0) return false;
    return true;
  }

  function getIcmG24Pinouts() {
    const mp = getModulePinouts();
    const icm = mp && mp.ICM_G24;
    if (!icm || typeof icm !== 'object') return [];
    return Object.keys(icm).sort().map((term, idx) => {
      const row = icm[term] || {};
      return {
        pin: `${term} (Pin ${idx + 1})`,
        signal: `${row.wire_color || '-'} · ${term}`,
        function: row.function || '-'
      };
    });
  }

  function isNoStartQuery(textRaw) {
    const low = String(textRaw || '').toLowerCase();
    if (!low) return false;
    return /(tidak\s*mau\s*hidup|tak\s*mau\s*hidup|susah\s*hidup|gagal\s*hidup|starter\s*muter|engkol\s*tidak\s*hidup|crank\s*no\s*start|no\s*start|tidak\s*ada\s*pengapian|api\s*koil\s*hilang|mesin\s*mati\s*total)/.test(low);
  }

  // Alur diagnosa mesin tidak mau hidup bersumber murni dari katalog & foto wiring resmi JB420
  const NO_START_FLOW = [
    {
      step: 1,
      title: 'Cek Immobilizer & Kunci Transponder',
      chapter: 'Vol. 2 Bab 10C & 9A-50',
      summary: 'Periksa lampu indikator kunci/immobilizer di speedometer saat IG ON. Jika berkedip terus atau muncul kode P1614-P1638, ECM memblokir injeksi dan pengapian.',
      dtcs: ['P1623', 'P1614', 'P1625'],
      atlasModule: 'gv_mod_icm',
      photoIndex: 0
    },
    {
      step: 2,
      title: 'Cek Suplai Daya ECM & Main Relay',
      chapter: 'Vol. 1 Bab 1A-217 & Vol. 2 Bab 9A-43',
      summary: 'Pastikan lampu Check Engine menyala saat kunci kontak IG ON dan scanner bisa terhubung ke ECM. Periksa sekring MAIN / FI, Main Relay, dan ground ECM.',
      dtcs: ['P0601', 'P1674'],
      atlasModule: 'gv_ecm_power',
      photoIndex: 0
    },
    {
      step: 3,
      title: 'Cek Pompa Bensin & Relay Fuel Pump',
      chapter: 'Vol. 1 Bab 1A-222 & Bab 1G',
      summary: 'Dengarkan dengungan pompa bensin sekitar 3 detik saat kunci kontak IG ON. Periksa sekring/relay pompa bensin dan tekanan bahan bakar di fuel rail.',
      dtcs: ['P0462'],
      atlasModule: 'gv_fuel_pump',
      photoIndex: 0
    },
    {
      step: 4,
      title: 'Cek Sensor CKP (Poros Engkol) & CMP (Noken As)',
      chapter: 'Vol. 1 Bab 1A-115 & 1A-117',
      summary: 'Pantau pembacaan RPM di scanner saat mesin distarter. Bila RPM terbaca 0 rpm saat cranking, periksa konektor 3-pin CKP (C20) dan CMP (C08).',
      dtcs: ['P0335', 'P0340'],
      atlasModule: 'gv_ckp',
      photoIndex: 0
    },
    {
      step: 5,
      title: 'Cek Pengapian Koil COP & Injektor',
      chapter: 'Vol. 1 Bab 1H-2, 1A-220 & Vol. 2 Bab 9A-41',
      summary: 'Periksa tegangan +12V pada fuse IG COIL (BLK/WHT), massa blok mesin, serta sinyal trigger dari ECM C37-18 sampai C37-21 menuju 4 koil COP.',
      dtcs: ['P0300', 'P0302'],
      atlasModule: 'gv_ign_coil',
      photoIndex: 0
    }
  ];

  // Pengganti mandiri untuk Pilot.catalogReference (digunakan oleh pustaka.js)
  function catalogReference(codeRaw, vehicleArg) {
    const code = String(codeRaw || '').trim().toUpperCase();
    if (!code) return null;
    if (vehicleArg && vehicleArg.brand) {
      const b = String(vehicleArg.brand).toLowerCase();
      const m = String(vehicleArg.model || '').toLowerCase();
      if (!b.includes('suzuki') || (!m.includes('vitara') && !m.includes('jb420'))) {
        return null;
      }
    }
    const map = getCatalogMap();
    const scopeCheck = isDtcInScope(code, map);
    if (!scopeCheck.inScope) {
      return {
        outOfScope: true,
        source: `Cakupan v4.0 (${_config.scope_label})`,
        location: scopeCheck.message,
        photo: null
      };
    }
    const entry = map[code];
    if (!entry) return null;
    const target = global.JB420Ref?.atlasTarget(code);
    const vol = entry.volume || 'Vol 1.pdf';
    const sec = entry.section_code || '-';
    const pStart = entry.page || '-';
    const pEnd = entry.page_end && entry.page_end !== entry.page ? `-${entry.page_end}` : '';
    const desc = entry.description_id ? ` · ${entry.description_id}` : '';
    return {
      outOfScope: false,
      source: 'Katalog JB420 Engine + Immobilizer (Vol. 1 & Vol. 2)',
      location: `${vol} Bab ${sec} · hlm. ${pStart}${pEnd}${desc}`,
      photo: target
        ? { module: target.module.id, index: target.index }
        : null
    };
  }

  function getActiveCounts() {
    const map = getCatalogMap();
    const all = Object.values(map);
    const active = all.filter((e) => isChapterActive(e.section_code));
    const withConnector = active.filter((e) => e.connector && Array.isArray(e.connector.pins) && e.connector.pins.length > 0);
    return {
      totalCatalog: all.length,
      activeDtcs: active.length,
      archivedDtcs: all.length - active.length,
      withConnector: withConnector.length,
      withoutConnector: active.length - withConnector.length,
      activePhotos: 50
    };
  }

  loadConfig();

  global.AgosScope = {
    get config() { return _config; },
    loadConfig,
    extractChapter,
    isChapterActive,
    isDtcInScope,
    checkQueryScope,
    isAtlasModuleActive,
    isCaseInScope,
    getIcmG24Pinouts,
    isNoStartQuery,
    NO_START_FLOW,
    catalogReference,
    getActiveCounts
  };
})(typeof window !== 'undefined' ? window : globalThis);
