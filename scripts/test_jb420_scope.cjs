// Uji logika paket tanpa browser. Semua kasus dan penyimpanan di memori proses.
const path = require('node:path');
const assert = require('node:assert/strict');
const folder = path.resolve(__dirname, '../web/js');
const mem = new Map();
global.window = global;
global.localStorage = {
  getItem: key => mem.get(key) ?? null,
  setItem: (key, value) => mem.set(key, String(value)),
  removeItem: key => mem.delete(key)
};
global.fetch = async () => { throw Error('Jaringan dinonaktifkan dalam uji ini'); };
for (const file of ['embedded-data','scope','jb420-reference','data-store','engine','offline-multi-model','offline-api']) {
  require(path.join(folder, file + '.js'));
}

const input = {
  brand:'Suzuki', model:'Grand Vitara JB420', year:2009, engine_code:'J20A',
  odometer_km:75000, complaint:'Lampu check engine menyala', symptom:'', system_filter:null,
  stft:null, ltft:null, rpm:null, o2:null, map_kpa:null, maf_gps:null, ect_c:null
};
async function query(dtc, extra={}) {
  const resp = await offlineFetch('/api/v1/diagnostics/search-case', {method:'POST',body:{...input,dtc,...extra}});
  const result = await resp.json();
  assert.equal(resp.status, 200, result.detail);
  return result;
}
async function main() {
  const store = await AgosDataStore.ensureLoaded();
  const catalog = Object.values(store.dtcCatalogMap);
  const active = catalog.filter(d => /^(1A|10C)-/.test(d.section_code)).map(d=>d.code);
  const archived = catalog.map(d=>d.code).filter(c=>!active.includes(c));
  assert.equal(active.length, 94);
  assert.equal(archived.length, 113);
  assert.equal((await AgosDataStore.getAllCases()).length, 0);
  for (const dtc of active) {
    const data = await query(dtc);
    assert.deepEqual(data.active_dtc_codes,[dtc]);
    const adv = data.direct_manual_advice;
    const text = adv.customer_summary;
    assert.equal(text, data.per_dtc_advices[dtc].customer_summary);
    assert.ok(text.includes(dtc) && text.includes('Kami perlu memeriksa kendaraan'), dtc);
    assert.doesNotMatch(text,/Ganti |uji jalan|disarankan bengkel|Usulan mekanik/i);
    assert.ok(!text.includes(adv.repair_options[0].title));
    assert.equal(data.ranked_matches.length, 0);
    assert.equal(data.top_score_percent, null);
    assert.equal(data.top_case_code,'MANUAL-'+dtc);
    for (const old of archived) {
      const mixed = AgosScope.checkQueryScope(old+' '+dtc+'00 '+old+' '+dtc, store.dtcCatalogMap);
      assert.deepEqual(mixed.inScopeCodes,[dtc]);
      assert.deepEqual(mixed.outOfScope.map(r=>r.code),[old]);
    }
  }
  console.log('LULUS · 94 ringkasan awal dan 10.622 pasangan aktif/arsip di fungsi penyaring');
  for (const dtc of [...archived,'P9999','P0336','B1561','U9999','DTC NO. 11']) {
    const blocked = await query(dtc);
    assert.ok(blocked.out_of_scope, dtc);
    assert.equal(blocked.direct_manual_advice,null);
    assert.deepEqual(blocked.active_dtc_codes,[]);
    for (const mix of [dtc+' P003700','P0037-00 '+dtc]) {
      const result = await query(mix);
      assert.deepEqual(result.active_dtc_codes,['P0037']);
      assert.equal(result.out_of_scope_warnings.length,1);
      assert.equal(result.top_case_code,'MANUAL-P0037');
      assert.deepEqual(Object.keys(result.per_dtc_advices),['P0037']);
    }
  }
  console.log('LULUS · 113 kode arsip, 4 kode di luar katalog dan 1 alias, tunggal serta dua urutan campuran di mesin diagnosis');
  AgosDataStore.setPracticeVisible(true);
  assert.equal((await AgosDataStore.getAllCases()).length,14);
  assert.equal((await query('P0302')).ranked_matches.length,0);
  const example = { ...input, dtc:'P0037', system_category:'Bahan Bakar', final_diagnosis:'Hasil uji',repair_action:'Tindakan riwayat uji',inspection_findings:'Temuan uji' };
  const row = await AgosDataStore.addCase(example);
  await AgosDataStore.addCase({...example,dtc:'C1021'});
  await AgosDataStore.addCase({...example,model:'Contoh model lain',brand:'Uji',engine_code:'X'});
  let matched = await query('P0037');
  assert.equal(matched.ranked_matches.length,1);
  assert.equal(matched.ranked_matches[0].verification_status,'DRAFT');
  assert.equal(matched.top_score_percent,null);
  assert.equal(matched.top_case_code,'MANUAL-P0037');
  assert.ok(!matched.direct_manual_advice.customer_summary.includes(example.repair_action));
  const mix = await query('C1021 P0037');
  assert.equal(matched.ranked_matches[0].total_score,mix.ranked_matches[0].total_score);
  const low = await query('P0037',{complaint:'Gejala berbeda'});
  await AgosDataStore.verifyCaseById(row.id);
  const verified = await query('P0037',{complaint:'Gejala berbeda'});
  assert.equal(verified.ranked_matches[0].verification_status,'TERVERIFIKASI');
  assert.equal(verified.ranked_matches[0].total_score,Math.min(100, low.ranked_matches[0].total_score+2));
  const noCode = await query('',{complaint:'Kipas radiator'});
  assert.equal(noCode.from_symptom,true);
  assert.ok(!noCode.direct_manual_advice.customer_summary.includes('P0480'));
  assert.equal(AgosDataStore.backup().historical_cases.length,3);
  console.log('LULUS · pemisahan latihan, draf, kasus terverifikasi, kendaraan lain, kasus arsip, rujukan gejala dan masukan scanner');
}
main().catch(e=>{console.error(e);process.exitCode=1});
