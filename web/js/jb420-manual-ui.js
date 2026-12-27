/* Tanya dan panduan berbagi konteks teknis untuk satu scan aktif. Jangan gunakan input ini sebagai bukti,
 * keluhan, data latihan, bahan cetak, cadangan atau riwayat pelanggan. */
(function(g){
  'use strict';
  const Q=g.JB420Manual,S=g.JB420Scan,F=g.JB420Session,el=id=>document.getElementById(id);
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
  function draw(a){
    actions=a.actions;output.hidden=false;output.dataset.state=a.kind;
    const frag=document.createDocumentFragment();
    if(a.warning)frag.append(node('p',a.warning,'sc-danger'));
    frag.append(node('h3',a.title));
    if(a.codes?.length && a.codes.length<=6) frag.append(node('small','Acuan jawaban · '+a.codes.join(' · ')+(a.parameter?' · '+a.parameter:''),'mq-target'));
    if(a.intro)frag.append(node('p',a.intro,'mq-intro'));
    for(const row of a.blocks){
      const block=node('div','','mq-block');
      block.append(node('b',row.title),node('p',row.body));frag.append(block);
    }
    if(a.choices?.length){
      const list=node('div','','mq-list');
      const query=submitted;
      for(const {code,detail} of a.choices)
        list.append(button(code+' · '+detail,()=>run(query+' '+code,true)));
      frag.append(list);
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
  const trail=el('mq-history'),guideButton=el('mq-guide'),chatButton=el('mq-chat'),steps=el('mq-steps');
  const back=el('mq-back'),returnButton=el('mq-return');
  let guideMode=false,step=0,last=null,history=[],switching=false,stamp='',position=null;
  function button(text,fn,cls=''){
    const b=node('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;
  }
  function clearOutput(){
    serial++;actions=[];output.hidden=true;output.replaceChildren();submitted='';
    for(const b of tools.children)b.setAttribute('aria-pressed','false');
  }
  function hideReturn(){
    back.hidden=true;host.after(back);
  }
  function mode(guide){
    guideMode=guide;
    form.hidden=guide;steps.hidden=!guide;
    guideButton.setAttribute('aria-pressed',String(guide));
    chatButton.setAttribute('aria-pressed',String(!guide));
    trail.hidden=guide||!history.length;
    returnButton.textContent=guide?'Kembali ke panduan':'Kembali ke pertanyaan';
  }
  function reset(){
    clearOutput();hideReturn();last=null;history=[];trail.replaceChildren();input.value='';
    step=0;position=null;steps.replaceChildren();mode(false);
  }
  function clear(){
    reset();host.hidden=true;panel.open=false;select.replaceChildren();
    active='';stamp='';context=null;navigate=null;
  }
  function toPanel(){
    panel.open=true;
    el('mq-panel').querySelector('summary').focus({preventScroll:true});
    host.scrollIntoView({block:'start'});
  }
  function selectCode(code){
    if(code===active)return true;
    if(![...select.options].some(o=>o.value===code))return false;
    switching=true;
    try {g.selectActiveResultDtc(code);} finally {switching=false;}
    return code===active;
  }
  function trailView(){
    trail.replaceChildren();trail.hidden=guideMode||!history.length;
    if(!history.length)return;
    const box=node('details','');
    box.append(node('summary','Topik sesi ini · '+history.length));
    const items=node('div','','mq-list');
    for(const h of history){
      const title=(h.signal?'Jalur sinyal':labels[h.intent])+' · '+(h.multi?'Scan':h.code);
      items.append(button(title,()=>{
        if(!selectCode(h.code))return;
        last=null;
        run(h.query,true);
      }));
    }
    box.append(items);trail.append(box);
  }
  function keep(a){
    last=F.remember(a,submitted);
    if(a.kind!=='ok'||!a.intent)return;
    // Simpan hanya kode dan topik di memori. Ketika dipilih kembali ambil
    // jawaban baru, tanpa menyimpan pertanyaan atau hasil sebelumnya.
    const multi=a.codes.length>1;
    const query=(last.signal?F.signalQuestion:Q.topics[a.intent])+(multi && !['priority','status'].includes(a.intent)?' '+a.codes.join(' '):'');
    const item={query,multi,signal:last.signal,code:active,intent:a.intent};
    history=[item,...history.filter(x=>x.query!==query||x.code!==active)].slice(0,6);
    trailView();
  }
  function showResult(a,move){
    draw(a);
    for(const b of tools.children)b.setAttribute('aria-pressed',String(b.dataset.topic===a.intent));
    if(move && panel.open){
      output.focus({preventScroll:true});
      if(output.getBoundingClientRect().top>innerHeight*0.58)output.scrollIntoView({block:'start'});
    }
  }
  async function run(query,move=false,update=false){
    if(!context)return;
    const n=++serial;
    mode(false);submitted=query;
    if(!update)input.value=query;
    actions=[];output.hidden=false;output.replaceChildren(node('p','Mencocokkan sumber…'));
    const a=await Q.answer(context,active,query);
    if(n!==serial)return;
    const target=F.target(a,query,active);
    if(target!==active && !selectCode(target)){
      reset();output.hidden=false;
      output.append(node('p','Pilih kode yang tersedia lalu ulangi pertanyaan.'));return;
    }
    if(!update)keep(a);
    else last=F.remember(a,submitted);
    showResult(a,move);
  }
  function ask(q,quick=false){
    if(!context)return;
    const r=F.route(context,active,q,last,quick);
    hideReturn();
    if(r.guide){
      input.value='';submitted='';showGuide(F.guideState(context,active).start,true);return;
    }
    if(r.choices){
      clearOutput();output.hidden=false;
      output.append(node('h3','Pilih kode untuk melanjutkan'),
        node('p','Ada beberapa kode di sesi ini. Tentukan kode yang ingin diperiksa.'));
      const list=node('div','','mq-actions');
      for(const code of r.choices){
        list.append(button(code,()=>run(r.query+' '+code,true)));
      }
      output.append(list);return;
    }
    run(r.query,true);
  }
  function stepButtons(){
    const line=node('div','','mq-stage');
    F.steps.forEach((name,i)=>{
      const b=button('',()=>showGuide(i,true));
      b.append(node('span',String(i+1)),node('b',name));
      b.setAttribute('aria-current',i===step?'step':'false');line.append(b);
    });
    steps.replaceChildren(line);
  }
  async function showGuide(i,move=false){
    if(!context)return;
    const n=++serial;
    mode(true);step=i;position=active;actions=[];stepButtons();
    output.hidden=false;output.replaceChildren(node('p','Meninjau scan…'));
    const answer=await F.guide(context,active,step).catch(()=>({kind:'hold',title:'Panduan ditahan',intro:'Periksa kembali sumber dan status scan.',blocks:[],sources:[],actions:[]}));
    if(n!==serial)return;
    draw(answer);
    const nav=node('div','','mq-nav');
    const progress=answer.kind==='ok' && S.analyse(context).active.includes(active);
    if(progress && step>0)nav.append(button('Kembali',()=>showGuide(step-1,true)));
    nav.append(button('Tanya manual',()=>{toChat();input.focus();}));
    if(progress && step<3)nav.append(button('Lanjut ke '+F.steps[step+1].toLowerCase(),()=>showGuide(step+1,true),'sc-main'));
    output.append(nav);
    if(move)toPanel();
  }
  function toChat(){
    hideReturn();mode(false);
    if(submitted)run(submitted,false,true);else clearOutput();
  }
  function refresh(scan){
    if(!context)return;
    if(scan)context=F.project(scan);
    if(guideMode)showGuide(step);
    else if(submitted)run(submitted,false,true);
    else if(output.querySelector('button'))clearOutput();
  }
  function mount(scan,code,available,jump){
    if(!scan||!available.includes(code)||!g.JB420Ref.entry(code))return clear();
    const codes=available.filter(c=>g.JB420Ref.entry(c)&&scan.observations.some(o=>o.baseCode===c));
    if(!codes.includes(code))return clear();
    const next=F.project(scan),key=F.statusKey(next),wasGuide=guideMode;
    const changed=!!active&&active!==code;
    if(!switching&&changed){
      reset();if(wasGuide)mode(true);
    }
    if(key!==stamp){
      position=null;step=0;last=null;history=[];trailView();
    }
    if(changed && switching)position=null;
    context=next;stamp=key;host.hidden=false;active=code;navigate=jump;
    const state=c=>[...new Set(context.observations.filter(o=>o.baseCode===c).map(o=>(o.module||'?')+' '+(o.status||'?')))].join(' / ');
    select.replaceChildren(...codes.map(c=>new Option(c+' · '+state(c),c,false,c===code)));
    el('mq-active').textContent=code;
    el('mq-summary').textContent=codes.length+' kode di scan';
    if(!switching)refresh();
  }
  for(const key of ['relation','priority','wiring','scanner','meaning','status','source']){
    const b=button(labels[key],()=>{input.value=Q.topics[key];ask(input.value,true);});
    b.dataset.topic=key;b.setAttribute('aria-pressed','false');tools.append(b);
  }
  form.addEventListener('submit',e=>{e.preventDefault();ask(input.value);});
  input.addEventListener('input',()=>{clearOutput();hideReturn();});
  el('mq-clear').addEventListener('click',()=>{reset();input.focus();});
  select.addEventListener('change',()=>g.selectActiveResultDtc(select.value));
  guideButton.addEventListener('click',()=>{hideReturn();showGuide(position===active?step:0,true);});
  chatButton.addEventListener('click',()=>{if(guideMode)toChat();});
  returnButton.addEventListener('click',()=>{hideReturn();toPanel();});
  output.addEventListener('click',e=>{
    const b=e.target.closest('button[data-jump]');
    if(!b || !navigate || !context)return;
    const item=actions[Number(b.dataset.jump)];
    if(!item)return;
    const {key,arg}=item;
    if(key==='focus')return g.selectActiveResultDtc(arg);
    if(key==='atlas'||key==='sop'){
      navigate(key==='atlas'?'wiring':'sop',arg);
      if(key==='sop' && el('diag-sec-sop')) {
        el('diag-sec-sop').before(back);back.hidden=false;
      }
      return;
    }
    if(key==='trace'){
      const [id,i]=arg.split('/');
      const rule=S.analyse(context).matched.find(r=>r.id===id);
      if(rule)g.JB420Paths.open(S.trace(rule,Number(i)));
      return;
    }
    const shell=el('scan-diagnostics').querySelector('details');
    if(!shell)return;
    shell.open=true;
    let target=el('sc-plan');
    if(key==='group'&&el(arg)){target=el(arg);target.open=true;}
    if(key==='meter'&&el('sc-meters')){
      const board=el('sc-meters');board.open=true;
      target=board.querySelector('[data-meter="'+arg+'"]')||board;
    }
    if(key==='store'){
      target=el('sc-store');target.open=true;
    }
    if(key==='note'||key==='status'){
      const i=context.observations.findIndex(o=>o.baseCode===arg);
      const row=shell.querySelector('[data-row="'+i+'"]');
      if(row){target=row;if(key==='note')row.querySelector('details').open=true;}
      if(context.milState==='flashing')target=el('sc-mil').closest('label');
    }
    target.after(back);back.hidden=false;
    const focus=key==='note'?target.querySelector('[data-field=note]'):target.querySelector('summary,select,input');
    if(focus)focus.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
  });
  g.JB420ManualUI={mount,clear,refresh};
})(window);
