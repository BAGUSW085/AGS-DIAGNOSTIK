// Kunci admin dan data penelitian daring hanya berada dalam memori tab.
(() => {
  'use strict';
  const hosted=location.protocol!=='file:' && !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const $=id=>document.getElementById(id);
  let current=[],key='',revision=0,writing=false;
  const active=()=>!hosted||!!key;
  const label=()=>hosted?(key?'Riset · administrator':'Web · referensi umum'):'Riset lokal · administrator';
  async function request(auth,body){
    const res=await fetch('/api/riset',{method:body?'PUT':'POST',cache:'no-store',redirect:'error',credentials:'omit',
      headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},
      body:body?JSON.stringify(body):'{}'});
    if(res.status===403)throw Error('Akses admin ditolak.');
    if(res.status===409)throw Error('Data riset berubah di tab lain. Masuk ulang untuk memuat versi baru.');
    if(!res.ok)throw Error('Ruang riset belum tersedia. Periksa konfigurasi server.');
    return res.json();
  }
  async function save(rows){
    if(!key)throw Error('Masuk sebagai administrator terlebih dahulu.');
    if(writing)throw Error('Penyimpanan masih berlangsung. Coba lagi.');
    writing=true;
    try{
      const result=await request(key,{scope:'research',revision,rows});
      current=rows;revision=result.revision;
    } finally {writing=false;}
  }
  function paint(){
    document.documentElement.classList.toggle('riset-locked',!active());
    $('riset-login').hidden=active();$('riset-logout').hidden=!key;
    $('riset-status').textContent=key?'Sesi admin aktif. Keluar setelah selesai.':hosted?
     'Data penelitian hanya tersedia setelah admin masuk.':'Mode lokal pribadi. Data penelitian disimpan di browser ini.';
  }
  window.AgosResearch=Object.freeze({hosted,active,label,rows:()=>current.map(c=>({...c})),save});
  if(hosted)document.documentElement.classList.add('riset-locked');
  document.addEventListener('DOMContentLoaded',()=>{
    paint();
    if(hosted){
      for(const id of ['save-nopol','save-mechanic']){
        $(id).disabled=true;$(id).placeholder='Tidak dipakai dalam riset';
      }
    }
    $('riset-logout').onclick=()=>{key='';current=[];location.reload()};
    $('riset-login').onsubmit=async e=>{
      e.preventDefault();const auth=$('riset-key').value.trim();$('riset-key').value='';
      const btn=e.target.querySelector('button');btn.disabled=true;
      $('riset-status').textContent='Memeriksa akses…';
      try{
        const r=await request(auth);
        if(!Array.isArray(r.rows)||!Number.isSafeInteger(r.revision))throw Error('Respons riset tidak valid.');
        const catalog=await AgosDataStore.ensureLoaded();
        if(Array.isArray(r.examples))catalog.baseCases=r.examples.filter(c=>c.verification_status==='SIMULATION');
        // Data pembanding tidak boleh dijadikan pertanyaan latihan itu sendiri.
        for(const c of catalog.baseCases){
          const input=r.presets?.[c.case_code];
          if(input && typeof input==='object')SAMPLE_CASES[c.case_code]=input;
        }
        key=auth;current=r.rows;revision=r.revision;paint();Pilot.start(false);await loadAllCases();
      }catch(err){$('riset-status').textContent=err.message}
      finally{btn.disabled=false}
    };
  });
})();
