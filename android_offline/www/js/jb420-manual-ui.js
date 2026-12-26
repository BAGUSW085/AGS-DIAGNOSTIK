/* Satu pertanyaan per sesi aktif. Jangan gunakan input ini sebagai bukti,
 * keluhan, data latihan, bahan cetak, cadangan atau riwayat pelanggan. */
(function(g){
  'use strict';
  const Q=g.JB420Manual,S=g.JB420Scan,el=id=>document.getElementById(id);
  const host=el('manual-ask'), panel=el('mq-panel'), output=el('mq-answer'), input=el('mq-question');
  const tools=el('mq-topics'), form=el('mq-form'), select=el('mq-code');
  const labels={meaning:'Arti kode',relation:'Hubungan DTC',priority:'Prioritas',wiring:'Jalur kabel',scanner:'Data scanner',status:'Status',source:'Sumber SOP'};
  let active='', serial=0, submitted='', actions=[], context=null, navigate=null;
  function node(tag,str,cls=''){
    const item=document.createElement(tag);
    if(cls) item.className=cls;
    // Tahan nomor terminal pada satu baris, termasuk layar ponsel.
    const parts=String(str).split(/(\b(?:[CEG]\d{2}-\d+|[CEG]\d{2} pin \d+|9A-\d+)\b)/g);
    parts.forEach((t,i)=>{
      if(i%2===0)item.append(document.createTextNode(t));
      else { const span=document.createElement('span');span.style.whiteSpace='nowrap';span.textContent=t;item.append(span); }
    });
    return item;
  }
  function reset(){
    serial++;submitted='';actions=[];output.hidden=true;
    output.replaceChildren();input.value='';
    for(const b of tools.children)b.setAttribute('aria-pressed','false');
  }
  function clear(){
    reset();host.hidden=true;panel.open=false;select.replaceChildren();active='';context=null;navigate=null;
  }
  function draw(a){
    actions=a.actions;output.hidden=false;output.dataset.state=a.kind;
    const frag=document.createDocumentFragment();
    if(a.warning)frag.append(node('p',a.warning,'sc-danger'));
    frag.append(node('h3',a.title));
    if(a.intro)frag.append(node('p',a.intro,'mq-intro'));
    for(const row of a.blocks){
      const block=node('div','','mq-block');
      block.append(node('b',row.title),node('p',row.body));frag.append(block);
    }
    if(actions.length){
      const list=node('div','','mq-actions');
      actions.forEach((item,i)=>{
        const b=node('button',item.label);b.type='button';b.dataset.jump=String(i);list.append(b);
      });
      frag.append(list);
    }
    if(a.sources.length){
      const refs=node('div','','mq-refs');
      refs.append(node('b','Rujukan · Suzuki Grand Vitara JB420 J20A'));
      for(const line of a.sources)refs.append(node('div',line));
      refs.append(node('div','Cocokkan edisi manual dan varian kendaraan. Rujukan katalog masih perlu verifikasi lapangan.','mq-caution'));
      frag.append(refs);
    }
    output.replaceChildren(frag);
  }
  async function ask(question,move=false){
    const n=++serial;
    actions=[];submitted=question;
    for(const b of tools.children)b.setAttribute('aria-pressed','false');
    output.hidden=false;output.replaceChildren(node('p','Mencocokkan sumber…'));
    const a=await Q.answer(context,active,question);
    if(n!==serial) return;
    draw(a);
    for(const b of tools.children)b.setAttribute('aria-pressed',String(b.dataset.topic===a.intent));
    if(move && panel.open){
      output.focus({preventScroll:true});
      if(output.getBoundingClientRect().top>innerHeight*0.56)output.scrollIntoView({block:'start'});
    }
  }
  function mount(scan,code,available,jump){
    if(!scan||!available.includes(code)||!g.JB420Ref.entry(code))return clear();
    const codes=available.filter(c=>g.JB420Ref.entry(c)&&scan.observations.some(o=>o.baseCode===c));
    if(!codes.includes(code))return clear();
    // Hanya salin data teknis. Catatan bebas dan identitas ditinggal.
    const observations=scan.observations.map(o=>({baseCode:o.baseCode,rawCode:o.rawCode,module:o.module,status:o.status,
      detectionOrder:o.detectionOrder,orderSource:o.orderSource?.trim()?'ada sumber':null}));
    const v=scan.vehicle;
    context={vehicle:{brand:v.brand,model:v.model,engine_code:v.engine_code,year:v.year},
      milState:scan.milState,observations,readings:scan.readings};
    if(active!==code)reset();
    host.hidden=false;active=code;navigate=jump;
    const state=c=>[...new Set(observations.filter(o=>o.baseCode===c).map(o=>(o.module||'?')+' '+(o.status||'?')))].join(' / ');
    select.replaceChildren(...codes.map(c=>new Option(c+' · '+state(c),c,false,c===code)));
    el('mq-active').textContent=code;
    el('mq-summary').textContent=codes.length>1?codes.length+' kode di scan':'1 kode di scan';
    if(submitted)ask(submitted);
  }
  for(const key of ['relation','priority','wiring','scanner','meaning','status','source']){
    const b=node('button',labels[key]);
    b.type='button';b.dataset.topic=key;b.setAttribute('aria-pressed','false');
    b.addEventListener('click',()=>{input.value=Q.topics[key];ask(input.value,true);});
    tools.append(b);
  }
  form.addEventListener('submit',e=>{e.preventDefault();ask(input.value,true);});
  input.addEventListener('input',()=>{
    const text=input.value;
    if(submitted){reset();input.value=text;}
  });
  el('mq-clear').addEventListener('click',()=>{reset();input.focus();});
  select.addEventListener('change',()=>g.selectActiveResultDtc(select.value));
  output.addEventListener('click',e=>{
    const b=e.target.closest('button[data-jump]');
    if(!b || !navigate || !context) return;
    const item=actions[Number(b.dataset.jump)];
    if(!item)return;
    const {key,arg}=item;
    if(key==='atlas'||key==='sop')return navigate(key==='atlas'?'wiring':'sop',arg);
    if(key==='trace'){
      const [id,i]=arg.split('/');
      const rule=S.analyse(context).matched.find(r=>r.id===id);
      if(rule)g.JB420Paths.open(S.trace(rule,Number(i)));
      return;
    }
    const shell=el('scan-diagnostics').querySelector('details');
    if(!shell)return;
    shell.open=true;
    const group=key==='group' && el(arg);
    let target=el('sc-plan');
    if(group){group.open=true;target=group;}
    if(key==='meter'&&el('sc-meters')){
      const board=el('sc-meters');board.open=true;
      target=board.querySelector('[data-meter="'+arg+'"]')||board;
    }
    const focus=target.querySelector('summary,select')||target;
    if(focus===target)focus.tabIndex=-1;
    focus.focus({preventScroll:true});target.scrollIntoView({block:'start'});
  });
  g.JB420ManualUI={mount,clear,refresh(){if(context&&submitted)ask(submitted);}};
})(window);
