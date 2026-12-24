import handler from '../../api/riset.mjs';
import assert from 'node:assert/strict';
const secret='T'.repeat(36);
const request = async (method, body, auth=secret)=>{
  const res={setHeader(k,v){assert.equal(k,'Cache-Control');assert(v.includes('no-store'))},status(n){this.n=n;return this},json(data){return {status:this.n,...data}}};
  return handler({method,body,headers:{authorization:'Bearer '+auth}},res);
};
delete process.env.AGOS_ADMIN_KEY;
assert.equal((await request('POST')).status,503);
Object.assign(process.env,{AGOS_ADMIN_KEY:secret,UPSTASH_REDIS_REST_URL:'https://store.invalid',UPSTASH_REDIS_REST_TOKEN:'example'});
let saved=null;
global.fetch=async(url,opts)=>{
  assert.equal(url,'https://store.invalid');const cmd=JSON.parse(opts.body);
  if(cmd[0]==='GET')return Response.json({result:saved});
  assert.equal(cmd[0],'EVAL');
  if(cmd[4] !== (saved?JSON.parse(saved).revision:0))return Response.json({result:0});
  saved=cmd[5];return Response.json({result:1});
};
const denied=await request('POST',null,'salah');
assert.equal(denied.status,403);
assert(!denied.presets && !denied.examples);
assert.equal((await request('GET')).status,405);
const initial=await request('POST');assert.equal(initial.examples.length,34);
assert.equal(initial.rows.length,0);
assert.equal(initial.presets.GV01.stft,8);
assert.equal(initial.presets.GV01.map,42);
assert.equal(initial.presets.GV02.rpm,0);
assert.notEqual(initial.presets.GV01.complaint,initial.examples.find(x=>x.case_code==='GV01').complaint);
for(const [id,input] of Object.entries(initial.presets)){
  assert(initial.examples.some(r=>r.case_code===id));
  assert(!('final_diagnosis' in input || 'repair_action' in input));
}
const sample={scope:'research',case_code:'R150',id:5500,verification_status:'DRAFT',brand:'Suzuki',model:'Grand Vitara',complaint:'contoh',symptom:'uji',final_diagnosis:'uji',repair_action:'uji'};
const put=(rows)=>request('PUT',{scope:'research',revision:0,rows});
for(const change of [{scope:'mechanic'},{license_plate:'contoh'},{case_code:'GV01'},{verification_status:'SIMULATION'}])
  assert.equal((await put([{...sample,...change}])).status,400);
assert.equal((await put([sample])).status,200);
assert.equal((await put([])).status,409);
assert.deepEqual((await request('POST')).rows,[sample]);
console.log('Fungsi riset lulus dengan penyimpanan tiruan. Konfigurasi, akses, batas data dan konflik revisi diperiksa.');
