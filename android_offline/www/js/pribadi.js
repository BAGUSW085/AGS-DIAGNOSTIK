(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const slot='agos_jb420_location_v1';
  const base=window.AGOS_START_INDEX;
  let installed=base;
  function validate(data){
    if(!data||Object.keys(data).sort().join(',')!=='kind,revision,rows'||data.kind!==base.kind||
        !Number.isSafeInteger(data.revision)||data.revision<base.revision||
        !Array.isArray(data.rows)||data.rows.length!==base.rows.length)throw Error('Format atau versi indeks tidak sesuai.');
    const codes=new Set(base.rows.map(r=>r[0]));
    for(const row of data.rows){
      if(!Array.isArray(row)||row.length!==4||!codes.delete(row[0])||![1,2].includes(row[1])||
         !Number.isSafeInteger(row[2])||row[2]<1||row[2]>(row[1]===1?661:827)||
         typeof row[3]!=='string'||!/^\d{1,2}[A-Z]-\d{1,3}$/.test(row[3]))throw Error('Rujukan halaman tidak valid.');
    }
    return data;
  }
  try{installed=validate(JSON.parse(localStorage.getItem(slot)))}catch{}
  function refresh(){
    $('ref-info').textContent='JB420 · '+installed.rows.length+' kode · revisi '+installed.revision;
  }
  function show(out,codes){
    for(const code of codes){
      const hit=installed.rows.find(row=>row[0]===code);
      if(!hit)continue;
      const line=document.createElement('small');
      line.textContent=code+' · JB420 edisi 2006 · Vol. '+hit[1]+' · PDF hlm. '+hit[2]+' · Bagian '+hit[3]+' · Cek kesesuaian varian.';
      out.querySelector('.pilot-actions').before(line);
    }
  }
  window.AgosReferences=Object.freeze({show});
  async function update(){
    const button=$('ref-update'),note=$('ref-status');
    button.disabled=true;note.textContent='Memeriksa indeks…';
    try{
      const url=new URL($('ref-origin').value.trim());
      if(url.protocol!=='https:'||url.pathname!=='/'||url.search||url.hash||url.username||url.password)throw Error('Gunakan alamat utama HTTPS milik AGOS.');
      const res=await fetch(url.origin+'/pengetahuan.json',{method:'GET',cache:'no-store',credentials:'omit',
        redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});
      if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error('Indeks tidak tersedia.');
      const raw=await res.text();
      if(raw.length>65536)throw Error('Berkas melebihi batas indeks.');
      const next=validate(JSON.parse(raw));
      if(next.revision<installed.revision)throw Error('Revisi dari web lebih lama.');
      if(next.revision===installed.revision){note.textContent='Indeks sudah mutakhir.';return}
      if(!confirm('Pasang indeks JB420 revisi '+next.revision+' dari '+url.hostname+'?')){note.textContent='Pemasangan dibatalkan.';return}
      localStorage.setItem(slot,JSON.stringify(next));installed=next;
      refresh();Pilot.clearResult();note.textContent='Indeks diperbarui. Tinjau ulang diagnosis untuk melihat rujukan baru.';
    }catch(e){note.textContent='Indeks sebelumnya tetap aktif. '+e.message}
    finally{button.disabled=false}
  }
  document.addEventListener('DOMContentLoaded',()=>{
    refresh();$('ref-origin').value='https://ags-diagnostik.vercel.app';$('ref-update').onclick=update;
    const migrate=$('case-migrate');
    try{migrate.hidden=!AgosDataStore.legacy().length||AgosDataStore.backup().total_cases>0}catch{}
    migrate.onclick=async()=>{
      if(!confirm('Pastikan data lama di perangkat ini milik Anda sendiri. Salin sebagai draf untuk ditinjau ulang?'))return;
      try{await AgosDataStore.migrate();await loadAllCases();migrate.hidden=true;showAgosToast('Kasus lama disalin sebagai draf.')}
      catch(e){alert(e.message)}
    };
  });
})();
