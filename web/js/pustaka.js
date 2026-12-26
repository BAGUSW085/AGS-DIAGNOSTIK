// Buku merupakan sumber terpisah dari mesin pemeringkatan dan katalog latihan.
(() => {
  'use strict';
  const base = new URL('../', document.currentScript.src);
  const $ = id => document.getElementById(id);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g,'');
  const load = path => new Promise((resolve,reject)=>{
    const s=document.createElement('script');
    s.src=new URL(path,base); s.onload=resolve; s.onerror=()=>reject(Error('Berkas lokal belum tersedia.'));
    document.head.append(s);
  });
  const root=$('pustaka');
  if(!root) return;
  const local=base.pathname.endsWith('/web/') && base.protocol==='file:' ||
     (['localhost','127.0.0.1','[::1]'].includes(base.hostname) && base.pathname==='/');
  let db,books=[], builtins=[], selection='', vehicle=null, offset=0, timer, engine, editing, busy=false;
  const urls=new Map();
  const keys=['brand','model','variant','engine','start','end','edition','title'];
  const vehicleLabel=b=>[b.brand,b.model,b.variant,b.engine,b.start && b.start+'–'+b.end].filter(Boolean).join(' · ');
  const state=b=>b.off?'Nonaktif':b.review?'Cakupan ditinjau':b.src?'Indeks awal':'Draf';
  function connect(){
    return new Promise((resolve,reject)=>{
      const r=indexedDB.open('agos-manual-v1',1);
      r.onupgradeneeded=()=>{r.result.createObjectStore('books',{keyPath:'id'});r.result.createObjectStore('files')};
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
  }
  function read(store,key){
    return new Promise((resolve,reject)=>{
      const s=db.transaction(store).objectStore(store),q=key?s.get(key):s.getAll();
      q.onsuccess=()=>resolve(q.result); q.onerror=()=>reject(q.error);
    });
  }
  function write(book,file,remove=false){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(['books','files'],'readwrite');
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error);
      const meta=tx.objectStore('books'),pdf=tx.objectStore('files');
      if(remove){meta.delete(book.id);pdf.delete(book.id);return}
      if(file){pdf.add(file,book.id);meta.add(book)}
      else meta.put(book.src?{id:book.id,seed:true,off:book.off,review:book.review,engine:book.engine,start:book.start,end:book.end}:book);
    });
  }
  async function refresh(){
    const saved=db?await read('books'):[];
    books=[...builtins.map(b=>({...b,...saved.find(x=>x.seed&&x.id===b.id)})),...saved.filter(b=>!b.seed&&!builtins.some(x=>x.id===b.id))];
    if(selection&&!books.some(b=>b.id===selection&&!b.off)) selection='';
    draw();
  }
  function msg(t){$('bk-msg').textContent=t}
  function matches(b,v){
    const model=norm(v.model),name=norm(b.model),variant=norm(b.variant);
    if (!model || !name || !norm(b.brand) || (b.review && model!==name+variant && model!==variant)) return false;
    return norm(v.brand)===norm(b.brand) && (model===name || model===name+variant || (!!variant && model===variant)) &&
      (!b.engine || norm(v.engine)===norm(b.engine)) && (!b.start || +v.year>=+b.start && +v.year<=+b.end);
  }
  function draw(){
    const active=books.filter(b=>!b.off&&(!vehicle||((b.review||b.src)&&matches(b,vehicle))));
    $('bk-count').textContent=active.length+' manual aktif · '+active.reduce((n,b)=>n+b.pages.length,0).toLocaleString('id-ID')+' halaman';
    $('bk-list').innerHTML=books.map((b,i)=>`<article class="bk-card ${b.off?'bk-off':''}">
      <div class="bk-book" aria-hidden="true"><i class="fa-solid fa-book-open"></i><span>PDF</span></div>
      <div class="bk-copy"><small>${safe(vehicleLabel(b))}</small><h3>${safe(b.title)}</h3>
      <p>${safe(b.description||b.fileName)}</p><p>Edisi ${safe(b.edition)} · ${b.pages.length} halaman · ${b.src?Object.keys(b.refs).length+' rujukan DTC':b.pages.filter(Boolean).length+' halaman berteks'}</p>
      <div class="bk-row"><span class="bk-tag">${state(b)}</span>${b.off?'':`<button data-open="${i}">Buka PDF <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></button>`}<button data-edit="${i}">Kelola</button></div></div></article>`).join('')||'<p>Belum ada buku di perangkat ini. Tambahkan PDF untuk mulai mencari.</p>';
    $('bk-filter').innerHTML='<option value="">Semua manual aktif</option>'+active.map(b=>`<option value="${b.id}">${safe(b.brand+' '+b.model+' · '+b.title+' · '+b.edition)}</option>`).join('');
    $('bk-filter').value=selection;
    search();
  }
  // Buka rujukan yang sama dengan Diagnosa dan kolom pencarian Atlas.
  const atlasBtn = $('bk-atlas');
  if (atlasBtn) atlasBtn.onclick = () => {
    const q = $('bk-q').value.trim();
    if (q) return window.openJb420AtlasByDtc(q, 'photo');
    $('bk-reset').click();
    $('jb420-cockpit-atlas').scrollIntoView({block:'start'});
    $('jb420-atlas-search').focus({preventScroll:true});
  };
  function showReference(code,scope){
    const codes=$('bk-codes');
    codes.replaceChildren();
    codes.hidden=true;
    const multi=scope && scope.allCodes.length>1 && !selection;

    const ref = code && !selection && window.AgosScope && typeof window.AgosScope.catalogReference === 'function'
      ? window.AgosScope.catalogReference(code, vehicle)
      : null;
    const card=$('bk-reference'),button=$('bk-wiring');
    card.hidden=!ref&&!multi;
    button.hidden=true;
    button.onclick=null;
    if(multi){
      $('bk-source').textContent='Indeks bawaan JB420';
      const other=scope.outOfScope.map(item=>item.code);
      $('bk-location').textContent=[scope.inScopeCodes.length?'Pilih satu kode untuk membuka rujukan.':'',
        other.length?'Tanpa rujukan aktif di JB420 · '+other.join(', '):''].filter(Boolean).join(' ');
      for(const c of scope.inScopeCodes) {
        const link=document.createElement('button');
        link.type='button';
        link.textContent=c;
        link.onclick=()=>{$('bk-q').value=c;offset=0;search()};
        codes.appendChild(link);
      }
      codes.hidden=!codes.childElementCount;
      return;
    }
    if(!ref)return;
    $('bk-source').textContent='Indeks bawaan · '+ref.source;
    $('bk-location').textContent=ref.outOfScope ? ref.location : (code+' · '+ref.location);
    if(!ref.outOfScope && ref.photo && typeof window.openJb420AtlasByDtc==='function'){
      button.textContent='Buka wiring '+code;
      button.onclick=()=>window.openJb420AtlasByDtc(code,'photo');
      button.hidden=false;
    }
  }
  function search(){
    const query=$('bk-q').value.trim().toUpperCase(),results=[];
    const scope=window.AgosScope.checkQueryScope(query);
    const code=scope.allCodes.length===1 ? scope.allCodes[0] : '';
    const dtc=!!code && code===query;
    $('bk-scope').hidden=!vehicle;
    $('bk-car').textContent=vehicle?[vehicle.brand,vehicle.model,vehicle.engine,vehicle.year].filter(Boolean).join(' · '):'';
    $('bk-list').hidden=!!query||!!vehicle;
    root.classList.toggle('bk-searching',!!vehicle||!!query);
    for(const [i,card] of [...$('bk-list').children].entries()){
      card.hidden=!!selection&&books[i]?.id!==selection;
    }
    $('bk-hit').innerHTML='';
    $('bk-more').hidden=true;
    showReference(code,scope);
    if(!query){$('bk-note').textContent=vehicle?'Ketik kode atau kata kunci.':'';return}
    for(const [i,b] of books.entries()){
      if(b.off || (selection&&selection!==b.id) || (vehicle && (!matches(b,vehicle)||(!b.src&&!b.review)))) continue;
      const ref=b.refs?.[query];
      b.pages.forEach((text,j)=>{
        const primary=ref?.[0]===j+1;
        let at=text.toUpperCase().indexOf(query);
        if(!primary && (at===-1 || (dtc&&!new RegExp('\\b'+query+'\\b','i').test(text))))return;
        if(at<0)at=0;
        const left=Math.max(0,at-60),right=at+110;
        const snippet=safe((left?'…':'')+text.slice(left,at))+(text.slice(at,at+query.length).toUpperCase()===query?'<mark>'+safe(text.slice(at,at+query.length))+'</mark>'+safe(text.slice(at+query.length,right)):safe(text.slice(at,right)))+(text.length>right?'…':'');
        results.push({i,b,n:j+1,ref:primary?ref:null,snippet,rank:primary?0:dtc&&/DTC/i.test(text.slice(Math.max(0,at-50),at))?1:2});
      });
    }
    results.sort((a,b)=>a.rank-b.rank);
    const noPdf=!books.length?'Tidak ada halaman PDF di browser ini. Pilih Tambah manual untuk mencari dalam buku Anda.':
      vehicle && $('bk-filter').options.length===1?'Tidak ada halaman dari PDF aktif untuk kendaraan ini. Pilih Semua buku untuk memeriksa cakupan dan status draf.':
      'Tidak ada halaman PDF yang sesuai. Cek cakupan, status buku, atau kata kunci.';
    $('bk-note').textContent=results.length?results.length+' halaman PDF ditemukan. Periksa edisi dan varian pada PDF asli.':noPdf;
    const editions=new Set(results.map(r=>r.b.edition));
    if(editions.size>1)$('bk-note').textContent+=' Ada beberapa edisi. Bandingkan dokumen sebelum memilih rujukan.';
    $('bk-hit').innerHTML=results.slice(0,offset+8).map(({i,b,n,ref,snippet})=>`<article class="bk-result">
      <small>${safe(vehicleLabel(b))} · Edisi ${safe(b.edition)} · ${state(b)}</small>
      <div class="bk-row"><h3>${safe(b.title)} · PDF hlm. ${n}</h3><button data-open="${i}" data-page="${n}">Buka hlm. ${n} <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></button></div>
      ${ref?`<strong>Bagian ${safe(ref[1])} · ${safe(ref[2])} · Lokasi cocok</strong>`:''}
      <p>${snippet}</p>${!b.start||!b.engine||!b.review?'<p class="bk-warn">Cakupan kendaraan belum dikonfirmasi. Hanya untuk penelusuran.</p>':''}</article>`).join('');
    $('bk-more').hidden=results.length<=offset+8;
  }
  async function openPDF(b,n){
    if(b.src) return window.open(new URL('manual-lokal/'+b.src+'#page='+n,base).href,'_blank','noopener');
    if(!urls.has(b.id)){
      const f=await read('files',b.id);
      if(!f)throw Error('PDF tidak tersedia. Muat ulang pustaka.');
      urls.set(b.id,URL.createObjectURL(f));
    }
    window.open(urls.get(b.id)+'#page='+n,'_blank','noopener');
  }
  async function pdfEngine(){
    if(engine)return engine;
    if(!window.AGOS_PDF_MODULES)await load('js/pdfjs-local.js');
    const [main,worker]=window.AGOS_PDF_MODULES.map(s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'})));
    engine=await import(main);engine.GlobalWorkerOptions.workerSrc=worker;
    return engine;
  }
  async function extract(file){
    if(!file||file.size>150*1024*1024)throw Error('Pilih satu PDF hingga 150 MB.');
    status('Memeriksa PDF…');
    const data=new Uint8Array(await file.arrayBuffer());
    if(!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))throw Error('Isi berkas bukan PDF.');
    if(!window.crypto?.subtle)throw Error('Buka melalui file lokal, localhost atau HTTPS untuk mengimpor PDF.');
    const id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
    if(books.some(b=>b.id===id))throw Error('PDF ini sudah ada. Pilih Kelola pada buku yang sama.');
    const pdf=await pdfEngine(),pages=[];
    const job=pdf.getDocument({data,isEvalSupported:false,useWorkerFetch:false,disableFontFace:true,stopAtErrors:false});
    try{
      const doc=await job.promise;
      for(let n=1;n<=doc.numPages;n++){
        if(n===1||n%5===0)status('Membaca halaman '+n+' dari '+doc.numPages+'…');
        const page=await doc.getPage(n);
        const content=await page.getTextContent();
        pages.push(content.items.map(x=>x.str||'').join(' ').replace(/\s+/g,' ').trim());
        page.cleanup();
      }
    }catch(e){console.error(e);throw Error('PDF gagal dibaca. Periksa berkas dan pastikan PDF tidak terkunci.')}
    finally{await job.destroy()}
    return {id,pages,fileName:file.name};
  }
  const dialog=$('bk-dialog'),form=$('bk-form');
  function status(t){$('bk-status').textContent=t}
  function edit(b){
    editing=b;form.reset();
    $('bk-heading').textContent=b?'Kelola manual':'Tambah manual';
    $('bk-filebox').hidden=!!b;$('bk-file').required=!b;
    for(const k of keys){
      const input=form.elements[k];input.value=b?.[k]||'';
      input.readOnly=!!b?.src&&!['engine','start','end'].includes(k);
    }
    $('bk-review').hidden=!b;
    $('bk-approved').checked=!!b?.review;
    $('bk-author').value=b?.review?.by||'';
    $('bk-toggle').hidden=!b;$('bk-toggle').textContent=b?.off?'Aktifkan':'Nonaktifkan';
    $('bk-remove').hidden=!b||!!b.src;
    $('bk-save').textContent=b?'Simpan perubahan':'Simpan draf';
    status(b?.review?'Ditinjau pada '+new Date(b.review.at).toLocaleDateString('id-ID'):b?.src?'Tahun 2006 adalah edisi buku. Isi tahun kendaraan hanya jika ada bukti kesesuaian.':'');
    dialog.showModal();
  }
  async function work(action){
    if(busy)return;
    busy=true;form.querySelectorAll('button, input').forEach(x=>x.disabled=true);
    try{await action();dialog.close();vehicle=null;selection='';$('bk-q').value='';await refresh()}
    catch(e){console.error(e);status(e.name==='QuotaExceededError'?'Ruang penyimpanan browser tidak cukup.':e.message||'Gagal menyimpan.')}
    finally{busy=false;form.querySelectorAll('button, input').forEach(x=>x.disabled=false)}
  }
  dialog.oncancel=e=>{if(busy)e.preventDefault()};
  form.onsubmit=e=>{
    e.preventDefault();
    const meta=Object.fromEntries(keys.map(k=>[k,form.elements[k].value.trim()]));
    const file=$('bk-file').files[0],by=$('bk-author').value.trim(),approve=editing&&$('bk-approved').checked;
    if(!norm(meta.brand)||!norm(meta.model)||!meta.title||!meta.edition)return status('Lengkapi merek, model, judul dan edisi.');
    if(!!meta.start!==!!meta.end||+meta.end<+meta.start)return status('Isi kedua tahun secara berurutan atau kosongkan keduanya.');
    if(approve&&(!by||!meta.start||!norm(meta.engine)||!norm(meta.variant)))return status('Untuk meninjau cakupan, lengkapi kode model, mesin, tahun dan nama penelaah.');
    work(async()=>{
      const b={...(editing||await extract(file)),...meta,review:approve?{by,at:Date.now()}:null};
      await write(b,editing?null:new Blob([file],{type:'application/pdf'}));
      msg((editing?'Perubahan disimpan.':'Draf tersimpan. Buka PDF dan tinjau cakupannya lewat Kelola.')+' '+b.pages.filter(Boolean).length+' dari '+b.pages.length+' halaman berteks. Halaman gambar perlu dibaca di PDF.');
    });
  };
  $('bk-toggle').onclick=()=>work(async()=>{await write({...editing,off:!editing.off});msg(editing.off?'Manual aktif kembali.':'Manual dinonaktifkan dari pencarian.')});
  $('bk-remove').onclick=()=>{
    if(confirm('Hapus salinan lokal “'+editing.title+'” beserta indeksnya dari browser ini?'))work(async()=>{
      await write(editing,null,true);
      if(urls.has(editing.id)){URL.revokeObjectURL(urls.get(editing.id));urls.delete(editing.id)}
      msg('Salinan lokal dihapus.');
    });
  };
  $('bk-cancel').onclick=()=>dialog.close();
  $('bk-new').onclick=()=>edit(null);
  root.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    if(btn.dataset.open!==undefined)openPDF(books[+btn.dataset.open],+btn.dataset.page||1).catch(err=>msg(err.message));
    if(btn.dataset.edit!==undefined)db?edit(books[+btn.dataset.edit]):msg('Penyimpanan lokal tidak tersedia.');
  });
  $('bk-filter').onchange=e=>{selection=e.target.value;offset=0;search()};
  $('bk-more').onclick=()=>{offset+=8;search()};
  $('bk-q').oninput=()=>{
    clearTimeout(timer);
    $('bk-reference').hidden=true;
    timer=setTimeout(()=>{offset=0;search()},160);
  };
  $('bk-reset').onclick=()=>{vehicle=null;selection='';offset=0;$('bk-q').value='';msg('');draw()};
  form.addEventListener('input',e=>{
    if(keys.includes(e.target.name))$('bk-approved').checked=false;
  });
  const ready=(async()=>{
    builtins = Array.isArray(window.AGOS_LOCAL_BOOKS) ? window.AGOS_LOCAL_BOOKS : [];
    try{db=await connect();await refresh();$('bk-new').disabled=false}catch{db=null;msg('Penyimpanan lokal browser tidak tersedia.');await refresh()}
  })();
  window.bukaPustaka=async(code='',car=null)=>{
    await ready;switchTab('manuals');selection='';vehicle=car;offset=0;$('bk-q').value=code;draw();
    root.scrollIntoView({block:'start'});$('bk-q').focus({preventScroll:true});
  };
})();
