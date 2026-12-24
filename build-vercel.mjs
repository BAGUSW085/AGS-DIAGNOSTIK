// Vercel serves dist only. Never copy the repository, old backend, or local manual folders.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import examples from './lib/simulasi.mjs';
const text=file=>fs.readFileSync(path.join('web',file),'utf8');
// Templat latihan lokal hanya disajikan API setelah autentikasi admin.
const worker=text('sw.js').replace("'/js/latihan.js',",'');
assert(!worker.includes('latihan.js'));
const output=new Set(['sw.js','pengetahuan.json','version.json']);
for(const key of ['CORE_ASSETS','WARM_ASSETS']){
  const block=worker.split('const '+key+' = [')[1]?.split('];')[0];
  assert(block,'Daftar aset hilang: '+key);
  for(const [,url] of block.matchAll(/'\/([^']+)'/g))output.add(url);
}
assert(output.has('index.html') && output.has('js/embedded-data.js'));
assert.equal(examples.length,34);
assert(examples.every(c=>c.verification_status==='SIMULATION'));
const packed=JSON.parse(text('js/embedded-data.js').split(/^[^=]*=/)[1].trim().replace(/;$/,''));
assert.deepEqual(packed.historical_cases,examples);
packed.historical_cases=[];
const dir='dist';
if(fs.existsSync(dir)){
  // Only replace a directory previously created by this script.
  assert(!fs.lstatSync(dir).isSymbolicLink() && fs.existsSync(dir+'/version.json') && fs.existsSync(dir+'/sw.js'),
    'Periksa folder dist lama sebelum membangun.');
  fs.rmSync(dir,{recursive:true});
}
for(const file of output){
  assert(/^(?:(?:index|ewd_viewer)\.html|(?:manifest|version|pengetahuan)\.json|icon-(?:192|512)\.png|sw\.js|(?:js|data\/packs)\/[\w.-]+\.js|css\/[\w.-]+\.css|webfonts\/[\w.-]+\.woff2|img\/jb420_wiring\/[\w.-]+\.webp)$/.test(file),file);
  const src=path.join('web',file),dest=path.join(dir,file);
  assert(fs.lstatSync(src).isFile() && fs.realpathSync(src)===path.resolve(src),src);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  if(file==='js/embedded-data.js'){
    fs.writeFileSync(dest,'window.AGOS_OFFLINE_DATA='+JSON.stringify(packed)+';');
  }else if(file==='index.html'){
    const html=text(file);
    const clean=html.replace('<script src="js/latihan.js"></script>', '');
    assert(!clean.includes('latihan.js') && !clean.includes("'GV01': {"));
    fs.writeFileSync(dest,clean);
  }else if(file==='sw.js'){
    fs.writeFileSync(dest,worker);
  }else fs.copyFileSync(src,dest);
}
console.log('Berkas web siap:',output.size,'· 0 data kasus dalam paket klien.');
