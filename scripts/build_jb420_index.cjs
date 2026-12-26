/* Kontrol kesesuaian katalog. Tanpa argumen hanya memeriksa.
 * --write khusus perubahan sumber yang sudah diaudit. Jangan dipakai untuk
 * melewati kesalahan dokumen, pin, diagram atau varian. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'), file='js/jb420-manual-index.js';
global.window=global;
for(const j of ['embedded-data','scope','jb420-reference','jb420-scan','jb420-readings'])
  require(path.join(root,'web/js',j+'.js'));
const hash=x=>createHash('sha256').update(JSON.stringify(x),'utf8').digest('hex');
const pack=AGOS_OFFLINE_DATA.jb420_catalog;
assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root,'web/data/jb420_catalog.json'),'utf8')),pack);
const rows=pack.dtc_catalog.filter(x=>JB420Ref.entry(x.code));
const index={rules:hash(JB420Scan.manual),rows:{}};
for(const d of rows){
  assert(!index.rows[d.code]);
  assert(d.suzuki_doc_id && d.description_id && d.manual_page_ref && d.oem_wiring_image && d.page_end>=d.page);
  assert(['1A','10C'].includes(d.section_code.split('-')[0]));
  const cfg=JB420Readings.profile(d.code);
  if(JB420Ref.hasCircuitGuide(d.code)) assert(cfg);
  index.rows[d.code]=hash([d,cfg,JB420Ref.sensorInfo(d.code)]);
}
assert.equal(rows.length,94);
const data='/* Dibuat oleh scripts/build_jb420_index.cjs dari paket JB420. */\nwindow.JB420ManualIndex='+JSON.stringify(index,null,2)+';\n';
for(const sub of ['web','android_offline/www']){
  const target=path.join(root,sub,file);
  if(process.argv.includes('--write')) fs.writeFileSync(target,data);
  if(fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n')!==data)
    throw Error('Indeks berbeda dari sumber. Tinjau perubahan pada '+sub+' sebelum membuat ulang indeks.');
}
console.log('LULUS · 94 entri dan aturan Multi-DTC cocok dengan indeks rujukan web dan salinan Android.');
