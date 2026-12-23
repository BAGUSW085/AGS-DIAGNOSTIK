// Pengujian modul produksi tanpa perangkat atau koneksi ke API.
const fs = require('node:fs'), path = require('node:path');
const base = path.resolve(process.argv[2]);
const tests = JSON.parse(fs.readFileSync(path.join(__dirname,'skenario.json'),'utf8'));
const mem = new Map();
global.window=globalThis;
Object.defineProperty(global,'localStorage',{value:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}});
for(const mod of ['embedded-data','data-store','engine','manual-search','offline-multi-model','offline-api']) require(path.join(base,'js',mod+'.js'));
const packs=path.join(base,'data/packs');
for(const file of fs.readdirSync(packs).filter(k=>k.endsWith('.js'))) require(path.join(packs,file));
(async()=>{
 const out={};
 const store = await AgosDataStore.ensureLoaded();
 const original = store.baseCases;

 for(const [key,query] of Object.entries(tests)){
   // Hanya mengubah salinan dalam memori proses Node.
   store.baseCases=key.startsWith('TANPA_')?original.filter(c=>c.case_code!==key.slice(6)):original;
   if(key==='DRAF') await AgosDataStore.addCase({...query,case_code:'UJI99',verification_status:'DRAFT',final_diagnosis:'Data uji belum dikonfirmasi',repair_action:'Menunggu',system_category:'Pengapian'});
   if(key==='VERIFIKASI'){
     const sample=(await AgosDataStore.getAllCases()).find(c=>c.case_code==='UJI99');
     await AgosDataStore.verifyCaseById(sample.id);
   }
   const res=await offlineFetch('/api/v1/diagnostics/search-case',{method:'POST',body:JSON.stringify(query)});
   const r=await res.json();
   if(!res.ok)throw new Error(key+' '+r.detail);
   const a=r.direct_manual_advice||{}, top=r.ranked_matches[0]||{};
   const hist = r.ranked_matches.find(x=>!x.case_code.startsWith("MANUAL-"))||{};
   out[key]=[r.top_case_code,r.top_score_percent,top.live_score??null,top.case_code??null,a.is_pinout_verified??null,a.active_pack_id??null,(a.wiring_pinout||[]).slice(0,3).map(x=>x.pin).join('|'),r.top_diagnosis,hist.case_code??null,hist.total_score??null,top.total_score??null];
 }
 console.log(JSON.stringify(out));
})().catch(e=>{console.error(e);process.exitCode=1});
