/* Pendamping satu scan JB420. Tidak menyimpan teks atau mengubah kasus.
 * Rujukan teknis tetap melewati pemeriksaan sumber JB420Manual.answer. */
(function(g){
  'use strict';
  const Q=g.JB420Manual,S=g.JB420Scan,R=g.JB420Ref,M=g.JB420Readings;
  const uniq=xs=>[...new Set(xs)];
  const topics=Q.topics;
  const byScan=new Set(['relation','priority','status']);
  const steps=['Status','Data','Bukti','Tinjauan'];
  function project(s){
    const {brand,model,engine_code,year}=s.vehicle;
    const observations=s.observations.map(o=>({baseCode:o.baseCode,rawCode:o.rawCode,module:o.module,
      status:o.status,detectionOrder:o.detectionOrder,orderSource:o.orderSource?.trim()?'ada sumber':null}));
    const proofs={},readings={};
    for(const c of codesOf(s)){
      if(!s.readings?.[c])continue;
      const {value,ambient,mode,unit,ok}=s.readings[c];
      readings[c]={value,ambient,mode,unit,ok};
    }
    for(const r of S.analyse(s).matched) proofs[r.id]=S.progress(s,r);
    return {vehicle:{brand,model,engine_code,year},observations,milState:s.milState,
      readings,proofs};
  }
  function codesOf(s){return uniq(s.observations.map(o=>o.baseCode)).filter(c=>R.entry(c));}
  function statusKey(s){
    return JSON.stringify([s.vehicle,s.milState,s.observations.map(o=>[o.baseCode,o.module,o.status,o.detectionOrder,o.orderSource])]);
  }
  function short(q){return g.JB420Intent.normalize(q);}
  const signalQuestion='Ke mana jalur sinyal?';
  // Jawab pertanyaan pendek hanya jika topik dan acuannya cukup jelas.
  // Jangan meneruskan hasil ukur, warna, pin, maupun duplikat dari giliran lalu.
  function route(s,focus,q,last,quick=false){
    const text=short(q), p=Q.parse(q);
    const all=codesOf(s);
    if(!s.vehicle || !S.eligible(s.vehicle)||!all.includes(focus)||p.blocked||!text||q.length>240)
      return {query:q};
    const named=p.given||[];
    const scope=last?.codes?.filter(c=>all.includes(c))||[];
    const choose=(choices,query,other=false)=>({choices:uniq(choices),query,other});
    if(/^(?:lalu|terus|lanjut|lanjutkan|selanjutnya|apa langkah selanjutnya|lanjut kemana|lalu bagaimana|lalu apa|habis ini apa|langkah berikutnya|buka panduan|berikutnya apa|setelah itu apa|apa selanjutnya|terus bagaimana|terus gimana)$/.test(text))
      return {guide:true};
    if(!quick && /^(?:dan |bagaimana |kalau |bagaimana dengan |lalu )?(?:kode |kanal |sensor |(?:kabel )?sinyal(?:nya)? )?(?:yang )?(?:satunya|lainnya|sebelahnya|lain|satu lagi)(?: bagaimana| gimana)?$/.test(text)){
      const same=last?.intent && !byScan.has(last.intent)?last.intent:'meaning';
      const detail=text.includes('sinyal') || last?.signal?signalQuestion:topics[same];
      const pair=S.analyse(s).matched.find(r=>r.allOf.includes(focus)&&r.allOf.length===2);
      if(pair && last?.kind==='ok' && scope.length===1 && scope[0]===focus){
        const other=pair.allOf.find(c=>c!==focus);
        return {query:detail+' '+other,other};
      }
      return choose(all,detail,true);
    }
    if(!quick && named.length===1 && last?.kind==='ok' && last.intent && !byScan.has(last.intent)){
      const rest=short(g.AgosScope.removeUnlisted(q,[]));
      if(/^(?:dan|kalau|lalu|bagaimana|bagaimana dengan|terus|untuk|yang|kalau gimana|kalau bagaimana)$/.test(rest))
        return {query:(last.signal?signalQuestion:topics[last.intent])+' '+q};
    }
    if(quick || named.length || p.pids?.length || !all.length || /\b(?:19|20)\d\d\b/.test(q)) return {query:q};
    const repeat=/^(?:bagaimana |kalau |lalu )?(?:hasilnya|hasil ukurnya|hasil scannernya|kondisinya|pembacaannya)(?: bagaimana| gimana)?$/.test(text);
    const purpose=repeat?'scanner':p.intent;
    const query=repeat?topics.scanner:q;
    if(!purpose || byScan.has(purpose)) return {query};
    if(last?.kind==='hold' && all.length>1 && /\b(?:sinyalnya|jalurnya|kabelnya|soketnya|tersebut|itu)\b/.test(text)) return choose(all,query);
    if(scope.length>1){
      // Satu jalur bersama bisa ditampilkan jika semua anggota pola menunjuk
      // terminal yang sama. Permintaan sinyal per kanal tetap perlu pilihan.
      const wire=p.wire?.[0];
      if(wire && p.wire.length===1 && !p.pins.length && !p.connectors.length && !/sinyal|signal/.test(text)){
        const matches=S.analyse(s).matched.filter(r=>r.allOf.every(c=>scope.includes(c)) &&
          r.paths.some((x,i)=>x.color===wire && S.trace(r,i)));
        if(matches.length===1) return {query:q+' '+matches[0].allOf.join(' ')};
      }
      return choose(scope,query);
    }
    return {query};
  }
  function remember(result,query=''){
    const signal=!!result.signal || result.kind==='ok' && result.intent==='wiring' && /\b(?:sinyal|signal)(?:nya)?\b/.test(short(query));
    return {kind:result.kind,intent:result.intent||'',signal,codes:[...(result.codes||[])]};
  }
  function target(result,question,focus){
    if(result.kind!=='ok') return focus;
    if(result.parameter && result.codes?.length===1)return result.codes[0];
    const codes=g.AgosScope.extractCodes(question);
    return codes.length===1 && result.codes?.includes(codes[0])?codes[0]:focus;
  }
  function guideState(s,focus){
    const plan=S.analyse(s);
    const group=plan.matched.find(r=>r.allOf.includes(focus));
    const active=plan.active.includes(focus);
    const members=group?.allOf || [focus];
    const meters=active?members.filter(c=>R.hasCircuitGuide(c)):[];
    const values=meters.map(code=>({code,result:M.evaluate(s,code,plan)}));
    const count=values.filter(x=>x.result.ready).length;
    const outside=values.filter(x=>x.result.ready && x.result.state!=='inside').map(x=>x.code);
    const proofs=s.proofs?.[group?.id]||null;
    const start=plan.risk || !active?0:count<values.length?1:!proofs || proofs.left?2:3;
    return {plan,group,active,members,meters,values,count,outside,proofs,start};
  }
  function empty(reason){
    return {kind:'hold',title:'Periksa kembali',intro:reason,blocks:[],sources:[],actions:[]};
  }
  async function guide(s,focus,step){
    if(!s || !codesOf(s).includes(focus) || !Number.isInteger(step) || step<0 || step>=steps.length)
      return empty('Pilih satu kode yang tersedia di scan.');
    const base=await Q.answer(s,focus,topics.meaning);
    if(base.kind!=='ok') return base;
    const st=guideState(s,focus);
    const {plan,group,proofs,active,meters,values,count,outside}=st;
    const answer={kind:'ok',title:'',intro:'',blocks:[],sources:[...base.sources],actions:[],step};
    const row=(title,body)=>answer.blocks.push({title,body});
    const jump=(key,arg,label)=>answer.actions.push({key,arg,label});
    const cite=a=>{answer.sources=uniq([...answer.sources,...a.sources]);};
    const seen=uniq(s.observations.filter(o=>o.baseCode===focus).map(o=>(o.module||'Modul ?')+' '+(o.status||'Status ?'))).join(' / ');
    const top=plan.first.join(' · ');
    const status=focus+' · '+seen;
    const ready=values.length?count+' dari '+values.length+' pembacaan dikonfirmasi':'Belum ada pembanding untuk kode pilihan';
    const unconfirmed=values.filter(x=>!x.result.ready).map(x=>x.code);
    const proofInfo=proofs?proofs.summary:'Belum ada pola bersama untuk kode ini.';
    if(plan.risk){
      answer.kind='hold';answer.title='Tinjau peringatan lampu mesin';
      answer.intro='Lampu dilaporkan berkedip. Dahulukan prosedur keselamatan pada manual kendaraan. Tindak lanjuti peringatan sebelum melanjutkan panduan.';
      jump('status',focus,'Lihat status');jump('sop',focus,'SOP '+focus);return answer;
    }
    if(!active){
      answer.title=status;
      answer.intro=!S.engine(focus)?'Gunakan prosedur immobilizer Bab 10C. Prioritas mesin 1A tidak berlaku di sini.':
        plan.warnings[focus]==='History'?'Gunakan riwayat sebagai petunjuk. Cocokkan keluhan, freeze frame dan scan ulang. Tidak ada reset otomatis.':
        'Tinjau modul dan status di alat. '+(plan.warnings[focus]||'Belum ada Current ECM yang dapat dipakai')+'.';
      if(top) row('Prioritas pada scan ini',top+'. Kode pilihan tidak dihitung sebagai Current ECM.');
      jump('status',focus,'Periksa status');jump('sop',focus,'SOP '+focus);jump('store','','Buka penyimpanan');
      return answer;
    }
    if(step===0){
      const priority=await Q.answer(s,focus,topics.priority);
      if(priority.kind!=='ok')return priority;
      answer.title=status;answer.intro=priority.intro+'.';
      cite(priority);
      row('Mengapa urutannya demikian?',priority.blocks[0]?.body||'Tinjau status di alat.');
      if(group)row('Kelompok yang perlu diuji',group.allOf.join(' · ')+'. Kemunculan bersama belum membuktikan satu penyebab.');
      else row('Kode pilihan','Periksa terpisah sesuai SOP. Belum ada pola bersama yang lengkap untuk '+focus+'.');
      if(plan.history.length)row('Riwayat pada scan',plan.history.join(' · ')+'. Cocokkan dengan keluhan dan kondisi saat gangguan terekam.');
      jump('status',focus,'Periksa status');jump('plan','','Lihat prioritas');
      if(!plan.first.includes(focus))jump('focus',plan.first[0],'Buka '+plan.first[0]);
    }else if(step===1){
      if(!meters.length){
        answer.title='Buka SOP '+focus;
        answer.intro='Pembanding scanner belum tersedia untuk kode ini. Ikuti prosedur kode terkait.';
        jump('sop',focus,'SOP '+focus);
      }else{
        const data=await Q.answer(s,focus,topics.scanner+' '+meters.join(' '));
        if(data.kind!=='ok')return data;
        answer.title=ready;answer.intro=data.intro;
        answer.blocks=data.blocks;answer.actions=data.actions;cite(data);
        if(unconfirmed.length)row('Belum dapat dinilai',unconfirmed.join(' · ')+'. Gunakan hasil dari alat dan periksa kondisi serta satuan.');
        if(outside.length)row('Di luar acuan',outside.join(' · ')+'. Hasil ini saja belum memastikan kerusakan.');
      }
    }else if(step===2){
      if(group){
        const rel=await Q.answer(s,focus,topics.relation+' '+group.allOf.join(' '));
        if(rel.kind!=='ok')return rel;
        answer.title='Tinjau dugaan · '+group.allOf.join(' · ');
        answer.intro=proofInfo;cite(rel);
        if(unconfirmed.length)row('Data yang masih terbuka',unconfirmed.join(' · ')+'. Tahan kesimpulan bersama.');
        answer.blocks.push(...rel.blocks);
        answer.actions.push(...rel.actions);
      }else{
        answer.title='Periksa '+focus+' sesuai SOP';
        answer.intro='Tinjau diagram dan prosedur kode ini. Catat kondisi dan apa yang benar-benar ditemukan.';
        jump('sop',focus,'SOP '+focus);jump('atlas',focus,'Diagram '+focus);jump('note',focus,'Catat temuan');
      }
    }else{
      answer.title='Tinjauan sementara · '+focus;
      answer.intro='Periksa kelengkapan data sebelum menyimpan scan. Tidak ada tindakan yang dipilih otomatis.';
      row('Prioritas pemeriksaan',top||'Tinjau label scanner.');
      row(ready,unconfirmed.length?'Masih perlu ditinjau · '+unconfirmed.join(' · '):outside.length?
        'Di luar acuan · '+outside.join(' · '):count?'Semua pembacaan terkonfirmasi dalam acuan saat dicatat.':'Gunakan SOP kode pilihan.');
      row('Penilaian mekanik',proofInfo+(proofs?' '+proofs.next:''));
      if(group)row('Kode dalam kelompok',group.allOf.join(' · ')+'. Setiap dugaan tetap memerlukan bukti.');
      const others=codesOf(s).filter(c=>!st.members.includes(c));
      if(others.length)row('Di luar tinjauan pilihan',others.join(' · ')+'. Tinjau status masing-masing di panel scan.');
      jump('store','','Simpan atau bandingkan scan');jump('sop',focus,'SOP '+focus);
    }
    answer.sources=uniq([...answer.sources,...st.members.flatMap(c=>c===focus?[]:[Q.ref(c)])]);
    return answer;
  }
  g.JB420Session=Object.freeze({project,codesOf,statusKey,route,remember,target,guideState,guide,steps,signalQuestion});
})(window);
