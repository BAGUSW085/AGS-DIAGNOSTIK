/* Anotasi tampilan saja. Koordinat adalah piksel dua gambar A-5 di paket ini.
 * Angka terminal yang dilihat pengguna selalu berasal dari JB420Scan.trace().
 * Jika katalog, diagram atau edisi berbeda, jangan memindahkan anotasi. */
(function(global) {
  'use strict';
  const images={
    '9A-47':{file:'v2_a5_ecm_p5_9a47.webp',w:1186,h:1471,crop:[68,70,567,640],
      sha:'658f844abdc72dd9bb86652e35b67d8407932a28df97557c077fe9a42e2ff94c'},
    '9A-44':{file:'v2_a5_ecm_p2_9a44.webp',w:1186,h:1569,crop:[50,796,1116,600],
      sha:'e0bcc97bf337ff70bb50a000639a3b11127a4c81a0dc2c73a1f9703816ebcdb9'}
  };
  // Koordinat diukur dari sudut kiri atas area fokus. Garis bersilangan
  // tidak disambungkan. Sorotan tidak menentukan titik ukur.
  const marks={
    '9A-47|WHT|C37-53':{origin:[275,568],branches:{
      'C11/5':{at:[275,240],line:'M275 560V426 M275 394V249'}
    }},
    '9A-47|GRN|C37-41':{origin:[504,568],branches:{
      'C11/3':{at:[504,240],line:'M504 560V426 M504 394V249'}
    }},
    '9A-44|GRY/RED|C37-14':{origin:[523,87],line:'M523 94V103 M523 128V139',branches:{
      'C12/3':{at:[523,285],line:'M523 139V193 M523 221V280'},
      'E04/3':{at:[605,335],line:'M523 139H605V193 M605 221V267 M605 294V329'},
      'C38/3':{at:[970,315],line:'M523 139H646 M675 139H845 M872 139H970V193 M970 221V309'}
    }},
    '9A-44|GRY/GRN|C37-57':{origin:[1048,87],line:'M1048 94V495 M1048 523V544',branches:{
      'C12/2':{at:[460,403],line:'M1048 544H460V525 M460 494V411'},
      'C13/5':{at:[378,380],line:'M1048 544H378V525 M378 494V388'},
      'C09/1':{at:[158,485],line:'M1048 544H339 M307 544H158V524 M158 496V491'},
      'E04/1':{at:[635,398],line:'M1048 544H635V525 M635 493V440 M635 415V405'}
    }}
  };
  const branchKey=b=>b.socket+'/'+b.pin;
  function mapFor(trace) {
    if (!trace) return null;
    const image=images[trace.sheet];
    const mark=marks[[trace.sheet,trace.wire,trace.ecm].join('|')];
    if (!image || !mark || trace.ends.length!==Object.keys(mark.branches).length ||
        !trace.ends.every(b=>Object.prototype.hasOwnProperty.call(mark.branches,branchKey(b)))) return null;
    return {mark,image};
  }
  async function checkedPhoto(spec) {
    const response=await global.fetch('img/jb420_wiring/'+spec.file);
    if (!response.ok || !global.crypto?.subtle) throw Error('Foto tidak dapat diverifikasi');
    const bytes=await response.arrayBuffer();
    const hash=new Uint8Array(await global.crypto.subtle.digest('SHA-256',bytes));
    if (Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==spec.sha) throw Error('Foto berbeda');
    return URL.createObjectURL(new Blob([bytes],{type:'image/webp'}));
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function open(trace) {
    const spec=mapFor(trace);
    if (!spec || !global.document) return;
    const {image,mark}=spec, {ends,wire,sheet,ecm}=trace;
    const dlg=document.createElement('dialog');
    const [cx,cy]=image.crop;
    dlg.className='scan-ui sc-sheet'+(image.crop[2]<image.crop[3]?' sc-portrait':'');
    dlg.setAttribute('aria-labelledby','sc-diagram-title');
    const colors={WHT:'putih',GRN:'hijau','GRY/RED':'abu-abu garis merah','GRY/GRN':'abu-abu garis hijau'};
    const select=(id,title)=>'<button type="button" data-end="'+id+'">'+esc(title)+'</button>';
    dlg.innerHTML='<div class="sc-head"><h2 id="sc-diagram-title">Jalur '+esc(wire)+' · '+esc(sheet)+'</h2>'+
      '<button type="button" data-act="close" autofocus>Tutup</button></div>'+
      '<div class="sc-body"><div class="sc-target" aria-live="polite"></div>'+
      (ends.length>1?'<div class="sc-branches" role="group" aria-label="Pilih cabang">'+select(-1,'Semua')+
        ends.map((b,i)=>select(i,b.socket+' · '+b.members.map(m=>m.code).join('/'))).join('')+'</div>':'')+
      '<p class="sc-load" role="status">Memeriksa gambar OEM…</p>'+
      '<div class="sc-pane" tabindex="0" role="region" aria-label="Diagram OEM yang dapat digeser" hidden>'+
      '<svg xmlns="http://www.w3.org/2000/svg" role="img"><image x="0" y="0" width="'+image.w+'" height="'+image.h+'"></image>'+
      '<g transform="translate('+cx+' '+cy+')" class="sc-marks"></g></svg></div>'+
      '<div class="sc-branches sc-zoom" hidden><button type="button" data-act="minus" aria-label="Perkecil">−</button>'+
      '<output>100%</output><button type="button" data-act="plus" aria-label="Perbesar">+</button>'+
      '<button type="button" data-act="page">Lembar penuh</button>'+
      '<button type="button" data-act="overlay">Sembunyikan sorotan</button></div>'+
      '<small>Vol. 2 · A-5 · '+esc(sheet)+'. Geser gambar saat diperbesar. Lingkaran merah menandai ECM dan biru menandai soket. '+
      'Warna sorotan hanya penanda. Cocokkan varian dan sisi konektor pada kendaraan sebelum mengikuti prosedur manual.</small></div>';
    const q=sel=>dlg.querySelector(sel);
    const pane=q('.sc-pane'), svg=q('svg'), marksLayer=q('.sc-marks');
    let chosen=-1, zoom=1, full=false, visible=true, url;
    const ring=([x,y],fill)=>'<circle cx="'+x+'" cy="'+y+'" r="9" stroke="white" stroke-opacity=".55" stroke-width="5" fill="none"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="9" stroke="'+fill+'" stroke-width="3" fill="none"/>';
    function draw(reset) {
      const active=chosen===-1?ends:[ends[chosen]];
      const from='ECM '+ecm+' ↔ '+active.map(b=>b.socket+' pin '+b.pin).join(', ');
      const title=trace.role+' · '+colors[wire]+' · '+from;
      q('.sc-target').textContent=title;
      svg.setAttribute('aria-label',title);
      const branches=active.map(b=>mark.branches[branchKey(b)]);
      const d=[mark.line||'',...branches.map(b=>b.line)].join(' ');
      // Satu path agar bagian yang berimpit tidak semakin pekat.
      marksLayer.innerHTML=visible?'<path d="'+d+'" stroke="#f59e0b" stroke-opacity=".48" stroke-width="17" fill="none" stroke-linejoin="round"/>'+
        ring(mark.origin,'#b91c1c')+branches.map(b=>ring(b.at,'#0369a1')).join(''):'';
      const box=full?[0,0,image.w,image.h]:image.crop;
      svg.setAttribute('viewBox',box.join(' '));
      // Pada zoom dasar kedua ujung harus terlihat, juga pada layar pendek.
      pane.style.setProperty('--fit',String(box[2]/box[3]));
      svg.style.width=(100*zoom)+'%';
      svg.style.aspectRatio=box[2]+' / '+box[3];
      q('output').textContent=Math.round(zoom*100)+'%';
      q('[data-act=minus]').disabled=zoom<=1;
      q('[data-act=plus]').disabled=zoom>=4;
      q('[data-act=page]').textContent=full?'Fokus jalur':'Lembar penuh';
      q('[data-act=overlay]').textContent=visible?'Sembunyikan sorotan':'Tampilkan sorotan';
      for (const b of dlg.querySelectorAll('[data-end]')) b.setAttribute('aria-pressed',String(+b.dataset.end===chosen));
      if (reset) {
        pane.scrollLeft=0;
        pane.scrollTop=0;
      }
    }
    dlg.addEventListener('click',event=>{
      const b=event.target.closest('button');
      if(!b) return;
      const action=b.dataset.act;
      if (action==='close') return dlg.close();
      if (b.dataset.end!=null) {chosen=Number(b.dataset.end); zoom=1; full=false; visible=true; draw(true); return;}
      if (action==='page') {full=!full; zoom=1; draw(true); return;}
      if (action==='overlay') {visible=!visible; draw(false);return;}
      const prev=zoom;
      zoom=Math.max(1,Math.min(4,zoom+(action==='plus'?0.5:-0.5)));
      const x=(pane.scrollLeft+pane.clientWidth/2)/prev, y=(pane.scrollTop+pane.clientHeight/2)/prev;
      draw(false);
      pane.scrollLeft=x*zoom-pane.clientWidth/2;
      pane.scrollTop=y*zoom-pane.clientHeight/2;
    });
    dlg.addEventListener('close',()=>{
      if (url) URL.revokeObjectURL(url);
      dlg.remove();
    },{once:true});
    document.body.append(dlg);
    draw(true);
    dlg.showModal();
    const fallback=()=>{
      q('.sc-load').textContent='Sorotan tidak tersedia. Periksa gambar asli '+sheet+' di Wiring & Manual.';
      pane.hidden=true;
      q('.sc-zoom').hidden=true;
    };
    checkedPhoto(image).then(src=>{
      if (!dlg.open) {URL.revokeObjectURL(src);return;}
      url=src;
      const photo=q('image');
      photo.addEventListener('load',()=>{
        q('.sc-load').hidden=true;
        pane.hidden=false;
        q('.sc-zoom').hidden=false;
      },{once:true});
      photo.addEventListener('error',fallback,{once:true});
      photo.setAttribute('href',src);
    }).catch(fallback);
  }
  global.JB420Paths={mapFor,open};
})(window);
