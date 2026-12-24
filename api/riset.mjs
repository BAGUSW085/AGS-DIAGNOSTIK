// Fungsi khusus data penelitian admin. Tidak ada rute untuk kasus mekanik.
import { timingSafeEqual } from 'node:crypto';
import examples from '../lib/simulasi.mjs';
import presets from '../web/js/latihan.js';
const table='agos:research:v1';
const cas=`local current = redis.call('GET',KEYS[1])
local version = 0
if current then version = cjson.decode(current).revision end
if version ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET',KEYS[1],ARGV[2])
return 1`;
function valid(rows){
  if(!Array.isArray(rows)||rows.length>5000||JSON.stringify(rows).length>1500000)return false;
  const ids=new Set(),codes=new Set();
  for(const c of rows){
    if(!c||c.scope!=='research'||!Number.isSafeInteger(c.id)||c.id<=0||ids.has(c.id)||
       !['TERVERIFIKASI','DRAFT'].includes(c.verification_status)||
       typeof c.case_code!=='string'||!/^[A-Z0-9_.-]{1,48}$/.test(c.case_code)||codes.has(c.case_code)||
       examples.some(x=>x.case_code===c.case_code)||c.license_plate||c.mechanic_name||
       !['brand','model','complaint','symptom','final_diagnosis','repair_action'].every(k=>typeof c[k]==='string')||
       Object.values(c).some(v=>v!==null&&!['string','number','boolean'].includes(typeof v)))return false;
    ids.add(c.id);codes.add(c.case_code);
  }
  return true;
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  const reply=(status,data={})=>res.status(status).json(data);
  const {AGOS_ADMIN_KEY:secret,UPSTASH_REDIS_REST_URL:url,UPSTASH_REDIS_REST_TOKEN:token}=process.env;
  if(!secret||secret.length<32||!url?.startsWith('https://')||!token)return reply(503);
  const received=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bearer '+secret);
  if(received.length!==expected.length||!timingSafeEqual(received,expected))return reply(403);
  async function run(command){
    const response=await fetch(url,{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(command)});
    if(!response.ok)throw Error();
    const parsed=await response.json();
    if(parsed.error||!('result' in parsed))throw Error();
    return parsed.result;
  }
  try{
    if(req.method==='POST'){
      const data=await run(['GET',table]);
      const snapshot=data===null?{rows:[],revision:0}:JSON.parse(data);
      if(!Number.isSafeInteger(snapshot.revision)||!valid(snapshot.rows))return reply(503);
      return reply(200,{rows:snapshot.rows,revision:snapshot.revision,examples,presets});
    }
    if(req.method!=='PUT')return reply(405);
    const {scope,revision,rows}=req.body||{};
    if(scope!=='research'||!Number.isSafeInteger(revision)||revision<0||!valid(rows))return reply(400);
    const next={revision:revision+1,rows};
    const written=await run(['EVAL',cas,1,table,revision,JSON.stringify(next)]);
    return written===1?reply(200,{revision:next.revision}):reply(409);
  }catch{return reply(503)}
}
