/* Panel scanner lokal. Data mentah, penilaian mekanik dan hasil pelanggan dipisahkan. */
(function(global) {
  'use strict';
  const S=global.JB420Scan;
  const el=id=>document.getElementById(id);
  const host=el('scan-diagnostics'), log=el('scan-log'), dialog=el('scan-dialog');
  const esc=s=>String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const options=(values,current,unknown='Belum tahu')=>
    `<option value="">${esc(unknown)}</option>` + values.map(v=>
      `<option value="${esc(v)}" ${v===current?'selected':''}>${esc(v)}</option>`).join('');
  const button=(action,text,cls='')=>`<button type="button" data-scan-action="${action}" class="${cls}">${text}</button>`;
  const localTime=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
  const timeText=s=>Number.isFinite(Date.parse(s)) ? new Date(s).toLocaleString('id-ID',{dateStyle:'short',timeStyle:'short'}) : 'Tidak tersedia';
  const codeLine=a=>a.map(esc).join(' · ');
  const counts=s=>s.observations.map(o=>o.baseCode+' '+(o.status || '?')).join(', ') || 'Tanpa kode';
  let scan=null, available=[], changed=false, lastSaved='', baseline=null, second=null;
  let selectedCode='', lastRank='', planNow=null;
  const contextBox=el('sc-context');
  function contextText() {
    if (!scan || !planNow || !selectedCode) return '';
    const rows=scan.observations.filter(o=>o.baseCode===selectedCode);
    const state=[...new Set(rows.map(o=>(o.module || 'Modul ?')+' · '+(o.status || 'Status ?')))].join(' / ');
    const top=planNow.first;
    let hint='';
    const history=rows.length && rows.every(o=>o.status==='History');
    if (!rows.length) hint='Rujukan tambahan. Kode ini tidak ada pada daftar scan.';
    else if (history) hint='Riwayat gangguan. Cocokkan dengan keluhan dan bukti berulang sebelum mempertimbangkan tindakan.';
    else if (planNow.warnings[selectedCode]) hint='Di luar prioritas saat ini · '+planNow.warnings[selectedCode]+'.';
    else if (top.includes(selectedCode)) hint=top.length>1?'Prioritas setara.':'Prioritas pertama.';
    const other=top.length && !top.includes(selectedCode);
    if (other) hint+=' Prioritas pemeriksaan · '+top.join(' / ')+'.';
    return [selectedCode,state,hint.trim()].filter(Boolean).join(' · ');
  }
  function reflect(code) {
    selectedCode=code;
    global.JB420ManualUI?.mount(scan,selectedCode,available,go);
    const str=contextText();
    contextBox.hidden=!str;
    contextBox.replaceChildren();
    if (!str) return;
    const note=document.createElement('span');
    note.textContent=str;
    contextBox.append(note);
    const top=planNow.first;
    if (top.length && !top.includes(code)) {
      for (const target of top.filter(c=>available.includes(c))) {
        const jump=document.createElement('button');
        jump.type='button';
        jump.textContent='Buka '+target;
        jump.addEventListener('click',()=>global.selectActiveResultDtc(target));
        contextBox.append(jump);
      }
    }
  }
  function applyPriority(plan) {
    const token=plan.first.join(',');
    const changed=lastRank!==token;
    lastRank=token;
    planNow=plan;
    // Ikuti perubahan prioritas. Tetap izinkan tab lain dibuka untuk membandingkan bukti.
    const next=plan.first.find(c=>available.includes(c));
    if (changed && next && !plan.first.includes(selectedCode)) global.selectActiveResultDtc(next);
    reflect(selectedCode);
  }
  function clear() {
    global.JB420ManualUI?.clear();
    lastRank='';
    selectedCode='';
    planNow=null;
    contextBox.hidden=true;
    contextBox.replaceChildren();
    host.hidden=true;
    host.replaceChildren();
    scan=null;
    available=[];
    changed=false;
    lastSaved='';
  }
  function editRows(s, prefix) {
    return s.observations.map((o,i)=>{
      const c=o.baseCode;
      const sub=!global.JB420Ref.entry(c) ? 'Di luar katalog' : S.engine(c) ? 'Mesin 1A' : 'Immo 10C';
      return `<div class="sc-row" data-row="${i}">
        <div class="sc-fields">
          <span><b class="sc-code">${esc(o.rawCode)}</b><small>${sub}</small></span>
          <label>Modul<select id="${prefix}-m-${i}" data-field="module">${options(S.modules,o.module,'Modul ?')}</select></label>
          <label>Status scanner<select id="${prefix}-s-${i}" data-field="status">${options([...S.statuses,'Lain'],o.status,'Belum tahu')}</select></label>
        </div>
        <details class="sc-notes">
          <summary>Catatan &amp; freeze frame ${o.ambiguous?'· tinjau masukan':''}</summary>
          <small>Masukan awal · ${esc(o.rawLine)}</small>
          <label>Freeze frame bila tersedia<input type="text" maxlength="600" placeholder="Parameter, nilai, satuan dan kondisi" data-field="freezeFrame" value="${esc(o.freezeFrame)}"></label>
          <label>Temuan mekanik<input type="text" maxlength="600" placeholder="Kondisi saat keluhan terjadi" data-field="note" value="${esc(o.note)}"></label>
        </details>
        ${o.ambiguous?`<small class="sc-amber">Baca ulang label asli dan pastikan status per kode. ${esc(o.rawStatus)}</small>`:''}
      </div>`;
    }).join('');
  }
  function setRow(s,target) {
    const field=target.dataset.field;
    if (!field) return false;
    const row=s.observations[+target.closest('[data-row]').dataset.row];
    row[field]=target.value || null;
    if (field==='module' || field==='status') row.corrected=true;
    return true;
  }
  function links(code) {
    if (!available.includes(code) || !global.JB420Ref.entry(code)) return '';
    return `<div class="sc-tools"><strong>${esc(code)}</strong>${button('sop/'+code,'SOP')}${button('standar/'+code,'Live Data')}${button('wiring/'+code,'Wiring')}${button('catat/'+code,'Catat hasil')}</div>`;
  }
  const M=global.JB420Readings;
  function meterSummary(s,plan) {
    const a=M.overview(s,plan);
    return a.done+' / '+a.total+' dinilai'+(a.outside.length?' · '+a.outside.length+' di luar acuan':'');
  }
  function meterResult(result) {
    return `<b>${esc(result.title)}${result.ready?' · '+esc(result.range):''}</b><small>${esc(result.hint)}</small>`;
  }
  function meterCard(s,plan,code) {
    const cfg=M.profile(code), result=M.evaluate(s,code,plan), r=s.readings[code] || M.empty();
    const legend=`<h4><b>${code}</b> ${esc(cfg?.pid || 'Cek rujukan')}</h4>`;
    if (!cfg || result.state==='held') return `<section class="sc-meter">${legend}<div class="sc-reading">${meterResult(result)}</div></section>`;
    const fields=cfg.choices.map((m,i)=>`<option value="${m.id}" ${r.mode===m.id?'selected':''}>${cfg.choices.length===1?'Kondisi sesuai':i===0?'Kondisi A':'Kondisi B'}</option>`).join('');
    const number=(label,name)=>`<label>${label}<input type="text" inputmode="decimal" data-reading="${name}" autocomplete="off" maxlength="32" value="${esc(r[name])}" placeholder="Belum diukur"></label>`;
    return `<section class="sc-meter" data-meter="${code}" aria-label="Pembacaan ${code}">
      ${legend}
      <div class="sc-cases">${cfg.choices.map((m,i)=>`<div><b>${cfg.choices.length===1?'Kondisi uji':i?'B':'A'}</b> ${esc(m.label)}</div>`).join('')}</div>
      <div class="sc-meter-grid">
        <label>Kondisi pada alat<select data-reading="mode"><option value="">Cek kondisi</option>${fields}</select></label>
        ${number('Nilai scanner','value')}
        <label>Satuan<select data-reading="unit">${options(M.units,r.unit,'Pilih')}</select></label>
      </div>
      ${cfg.relative?number('Suhu sekitar (°C)','ambient'):''}
      <label class="sc-check"><input type="checkbox" data-reading="ok" ${r.ok?'checked':''} ${result.ready||result.state==='review'?'':'disabled'}>Parameter, satuan dan kondisi sudah saya cocokkan.</label>
      <div class="sc-reading" data-result="${result.state}" role="status">${meterResult(result)}</div>
      <small>Data Scan Tool · ${cfg.choices[0].chapter} · PDF ${cfg.choices[0].page} · ${M.source}</small>
    </section>`;
  }
  function meterBoard(s,plan,prefix) {
    const codes=M.order(plan);
    const paused=Object.keys(s.readings).filter(c=>!codes.includes(c) && s.readings[c].value.trim());
    const note=paused.length?`<small>Nilai ditahan · ${codeLine(paused)}. Tinjau ulang bila kode kembali Current ECM.</small>`:'';
    if (!codes.length) return note;
    return `<details class="sc-measure" id="${prefix}-meters">
      <summary>Hasil ukur scanner <span data-count>${meterSummary(s,plan)}</span></summary>
      <p>Gunakan parameter scanner di bawah. Batas ini khusus data scanner. Untuk pengukuran soket, ikuti SOP di manual.</p>
      <small>Masukkan desimal dengan koma atau titik, tanpa pemisah ribuan. Biarkan kosong jika belum diukur. Simpan scan untuk mempertahankan data.</small>
      <div class="sc-measure-list">${codes.map(c=>meterCard(s,plan,c)).join('')}</div>
      <small>Hasil pembanding tidak menentukan komponen rusak. Perbedaan waktu dan kondisi pemeriksaan dapat memengaruhi nilai.</small>
    </details>${note}`;
  }
  function syncFinding(rule,i) {
    const key=rule.id+'-'+i;
    const box=host.querySelector('[data-reviewed="'+key+'"]');
    if (!box) return;
    const result=S.assess(scan,rule,i);
    const note=el('note-'+key);
    box.checked=scan.reviewed[key]===true;
    box.disabled=!S.trace(rule,i) || !S.reviewable(scan.evidence[key],scan.findingNotes[key]);
    note.textContent=result.message;
    note.dataset.state=result.state;
    el('result-'+rule.id).innerHTML=groupStatus(rule);
  }
  function meterInput(s,t,plan) {
    const card=t.closest('[data-meter]');
    const code=card.dataset.meter;
    const key=t.dataset.reading;
    const r=s.readings[code] || M.empty();
    if (key==='ok') r.ok=t.checked;
    else {r[key]=t.value; r.ok=false;}
    s.readings[code]=r;
    const result=M.evaluate(s,code,plan);
    const check=card.querySelector('[data-reading=ok]');
    check.checked=r.ok;
    check.disabled=!result.ready && result.state!=='review';
    const output=card.querySelector('.sc-reading');
    output.dataset.result=result.state;
    output.innerHTML=meterResult(result);
    card.closest('.sc-measure').querySelector('[data-count]').textContent=meterSummary(s,plan);
    if (s===scan) {
      for (const rule of plan.matched.filter(r=>r.allOf.includes(code))) {
        el('signal-'+rule.id).textContent=M.group(s,plan,rule);
        rule.hypotheses.forEach((_,i)=>{
          const id=rule.id+'-'+i;
          if (s.reviewed[id]) {delete s.reviewed[id];syncFinding(rule,i);}
        });
      }
      global.JB420ManualUI?.refresh(scan);
    }
  }
  function meterLog(s,plan) {
    const codes=Object.keys(s.readings || {});
    if (!codes.length) return '';
    return `<div class="sc-proof"><b>Hasil ukur scanner</b>${codes.map(code=>{
      const r=s.readings[code], cfg=M.profile(code), result=M.evaluate(s,code,plan);
      const mode=cfg?.choices.find(m=>m.id===r.mode);
      const ambient=cfg?.relative?' · Sekitar '+(r.ambient || '—')+' °C':'';
      return `<p><b>${esc(code)} · ${esc(cfg?.pid)}</b> · ${esc(r.value || '—')} ${esc(r.unit)}${esc(ambient)}
        <small>${esc(mode?.label || 'Kondisi belum cocok')} · ${esc(result.title)} ${esc(result.range)} · ${esc(mode?.chapter)}</small></p>`;
    }).join('')}</div>`;
  }
  function meterComparison(before,after) {
    const rows=M.compare(before,after);
    if (!rows.length) return '';
    return `<div class="sc-changes"><h3>Perbandingan hasil scanner</h3>
      ${rows.map(r=>`<p><b>${esc(r.code)}</b> · ${esc(r.text)}</p>`).join('')}
      <small>Tinjau kondisi lapangan pada kedua rekaman. Perubahan nilai saja belum membuktikan perbaikan.</small></div>`;
  }
  function againMeters() {
    const shown=el('again-meters')?.open;
    el('sc-again-values').innerHTML=meterBoard(second,S.analyse(second),'again');
    if (shown && el('again-meters')) el('again-meters').open=true;
  }
  function pathPanel(rule,i,path) {
    if (!path) return '<p class="sc-amber">Rujukan atau pemetaan belum lengkap. Cocokkan dokumen dan diagram untuk varian ini. Sorotan ditahan.</p>';
    const positions=path.ends.map(b=>{
      const cols=Number(b.layout.split('x')[1]);
      const pins=b.order.map(n=>n===b.pin?'<b aria-current="true">'+n+'</b>':'<span>'+n+'</span>').join('');
      return `<div class="sc-socket">
        <div><b>${esc(b.socket)} · pin ${b.pin}</b>
          ${b.members.map(m=>`<small>${esc(m.code)} · ${esc(m.name)} · ${esc(m.section)}</small>`).join('')}</div>
        <div class="sc-pins" role="img" aria-label="Soket ${esc(b.socket)}, ${b.order.length} posisi, pin ${b.pin} disorot"
          style="--cols:${cols}">${pins}</div>
        </div>`;
    }).join('');
    return `<div class="sc-path">
        <b>${esc(path.role)}</b>
        <div class="sc-terminals">${esc(path.terminals)}</div>
        ${positions}
        <small>Indeks nomor pin. Pastikan sisi soket di manual.</small>
        ${global.JB420Paths.mapFor(path)?button('trace/'+rule.id+'/'+i,'Lihat jalur '+esc(path.wire)+' · '+esc(path.sheet),'sc-show'):
          '<small class="sc-amber">Sorotan ditahan. Periksa diagram asli.</small>'}
      </div>`;
  }
  function groupStatus(rule) {
    const p=S.progress(scan,rule);
    return `<b>${esc(p.summary)}</b><span>${esc(p.next)}</span>`;
  }
  function pattern(rule,opened,first) {
    const name=codeLine(rule.allOf);
    const items=rule.hypotheses.map((hypothesis,i)=>{
      const key=rule.id+'-'+i;
      const path=S.trace(rule,i);
      const result=S.assess(scan,rule,i);
      return `<div class="sc-find">
        <strong>${i+1}. ${esc(hypothesis)}</strong>
        ${pathPanel(rule,i,path)}
        <label>Penilaian mekanik<select data-finding="${key}" ${path?'':'disabled'}>
          ${options(S.assessments,scan.evidence[key],'Belum diperiksa')}</select></label>
        <label>Bukti dan kondisi uji
          <textarea data-evidence="${key}" rows="2" maxlength="600" aria-describedby="note-${key}"
            placeholder="Lokasi, kondisi, hasil dan satuan bila diukur">${esc(scan.findingNotes[key])}</textarea></label>
        <label class="sc-check"><input type="checkbox" data-reviewed="${key}" ${scan.reviewed[key]?'checked':''}
          ${path && S.reviewable(scan.evidence[key],scan.findingNotes[key])?'':'disabled'}>Saya sudah memeriksa jalur ini pada kendaraan dan meninjau catatannya.</label>
        <small id="note-${key}" data-state="${result.state}">${esc(result.message)}</small>
      </div>`;
    }).join('');
    const members=rule.allOf.map(c=>({code:c,info:global.JB420Ref.sensorInfo(c)}));
    const refs=members.map(({code,info},i)=>`<div><b>${esc(code)} · ${esc(info?.data || 'Cek dokumen')}</b>
      <small>${esc(info?.lead)}</small><small>${esc(rule.references[i])}</small></div>`).join('');
    return `<details class="sc-group" id="${rule.id}" ${opened?'open':''}>
      <summary>${name} · ${rule.hypotheses.length} dugaan untuk diperiksa</summary>
      <p class="sc-amber">Pola uji · perlu verifikasi manual dan varian. Kemunculan bersama belum membuktikan satu penyebab.</p>
      <p>${esc(rule.guide)} ${rule.canCoexist?'<b>Kedua gangguan dapat terjadi bersamaan.</b>':''}</p>
      <details class="sc-notes sc-refs" id="ref-${rule.id}">
        <summary>Parameter scanner dan rujukan per kode</summary>
        <small>Manual JB420 · bab, halaman PDF, ID dokumen</small>${refs}
      </details>
      <div class="sc-signal"><b>Pembacaan scanner</b>
        <p id="signal-${rule.id}">${esc(M.group(scan,planNow,rule))}</p>
        ${button('readings/'+rule.id,'Buka hasil ukur')}</div>
      <div class="sc-assessment" id="result-${rule.id}">${groupStatus(rule)}</div>
      <div class="sc-hypotheses">${items}</div>
      <small>Gunakan alur manual setiap kode. Penilaian di sini tidak mengubah urutan pemeriksaan atau memilih komponen pengganti.</small>
      ${rule.allOf.filter(c=>!first.includes(c)).map(links).join('')}
    </details>`;
  }
  function updateFinding(t) {
    const key=t.dataset.finding || t.dataset.evidence || t.dataset.reviewed;
    const rule=planNow.matched.find(r=>r.hypotheses.some((_,i)=>r.id+'-'+i===key));
    if (!rule) return;
    const index=rule.hypotheses.findIndex((_,i)=>rule.id+'-'+i===key);
    if (t.dataset.reviewed) {
      scan.reviewed[key]=t.checked && S.reviewable(scan.evidence[key],scan.findingNotes[key]);
    } else {
      delete scan.reviewed[key];
      if (t.dataset.finding) scan.evidence[key]=t.value || null;
      else scan.findingNotes[key]=t.value;
    }
    syncFinding(rule,index);
    global.JB420ManualUI?.refresh(scan);
  }
  // Catatan yang tidak lagi memenuhi syarat tetap dapat dibaca dalam draf.
  function pendingNotes(s,plan) {
    return S.manual.rules.filter(r=>!plan.matched.includes(r)).map(r=>{
      const notes=r.hypotheses.map((h,i)=>{
        const note=s.findingNotes?.[r.id+'-'+i];
        return note?.trim()?`<p class="sc-proof"><b>${esc(h)}</b> · ${esc(note)}</p>`:'';
      }).join('');
      return notes?`<details class="sc-notes" id="hold-${r.id}"><summary>Catatan ditahan · ${codeLine(r.allOf)}</summary>
        <small>Status atau modul berubah. Tinjau ulang bila pola lengkap kembali.</small>${notes}</details>`:'';
    }).join('');
  }
  function overview(plan) {
    if (!plan.matched.length) return '';
    const groups=plan.matched.length;
    const covered=plan.active.length-plan.separate.length;
    return `<div class="sc-overview"><h3>${groups} pola bersama · ${covered} dari ${plan.active.length} kode Current ECM</h3>
      <p>${groups>1?'Tinjau setiap kelompok secara terpisah. ':''}Buka kelompok untuk melihat fungsi kabel, jalur dan bukti tiap dugaan.</p>
      ${plan.separate.length?`<div class="sc-separate"><b>Periksa terpisah · ${codeLine(plan.separate)}</b>
        <small>Kode ini belum dijelaskan oleh pola di bawah. Urutan prioritas tetap berlaku.</small>
        ${plan.separate.filter(c=>!plan.first.includes(c)).map(links).join('')}</div>`:''}
      </div>`;
  }
  function updatePlan() {
    const a=S.analyse(scan);
    const rows=scan.observations;
    const top=el('sc-plan');
    const open=new Set([...top.querySelectorAll('details[open]')].map(n=>n.id));
    el('sc-danger').hidden=!a.risk;
    el('sc-count').textContent=rows.length+' entri · '+a.active.length+' Current ECM 1A';
    el('sc-fill-modules').hidden=!rows.some(o=>!o.module && S.engine(o.baseCode));
    const first=el('sc-first');
    const earlier=first.value;
    if (first.dataset.active!==a.active.join(',')) {
      first.dataset.active=a.active.join(',');
      first.innerHTML=options(a.active,earlier,'Urutan belum diketahui');
    }
    if (!first.value) el('sc-source').value='';
    el('sc-source').disabled=!first.value;
    for (const o of rows) {
      const lead=first.value===o.baseCode && o.module==='ECM' && el('sc-source').value.trim();
      o.detectionOrder=lead ? 1 : null;
      o.orderSource=lead || null;
    }
    const plan=S.analyse(scan);
    applyPriority(plan);
    let title, reason;
    if (!plan.ok) {
      title='Cocokkan varian kendaraan';
      reason='Prioritas ini hanya tersedia untuk Suzuki Grand Vitara JB420 J20A sesuai cakupan katalog.';
    } else if (a.onlyHistory) {
      title='Semua kode berstatus History';
      reason='Catat keluhan dan freeze frame, lalu cocokkan kondisi kejadian. Periksa gangguan sesekali bila keluhan berulang. Bandingkan dengan scan ulang sesuai SOP.';
    } else if (!plan.first.length) {
      title='Pastikan modul dan status scanner';
      reason='Belum ada Current ECM Bab 1A yang jelas. Cocokkan label pada alat. Kode yang didukung katalog tetap bisa dibuka di bawah.';
    } else {
      title=(plan.first.length>1?'Prioritas setara · ':'Periksa dahulu · ')+codeLine(plan.first);
      if (plan.chronology) reason='Pertama terdeteksi menurut bukti mekanik. Ikuti instruksi khusus DTC tersebut.';
      else if (a.active.length===1) reason='Hanya satu kode Current ECM Bab 1A yang dapat diprioritaskan. Ikuti SOP kode ini.';
      else reason='Usulan sementara menurut Bab 1A-1, sambil menunggu bukti urutan kejadian. Dahulukan instruksi khusus manual.';
    }
    const ranked=plan.levels.map(l=>`<span><b>${l.rank}</b> ${codeLine(l.codes)}</span>`).join(' <span aria-hidden="true">→</span> ');
    const blocked=plan.blocked.map(b=>`<div class="sc-blocked"><b>Kaitan perlu dikonfirmasi</b>
      <p>${codeLine(b.rule.allOf)}. Periksa kembali ${b.why.map(esc).join(', ')}. Semua anggota harus Current pada pembacaan ECM yang sama.</p></div>`).join('');
    const extras=plan.unrelated.filter(c=>!plan.active.includes(c) && !plan.blocked.some(b=>b.rule.allOf.includes(c))).map(c=>esc(c)+(a.warnings[c]?' ('+esc(a.warnings[c])+')':''));
    const extraWarnings=rows.filter(o=>o.module && o.module!=='ECM' && S.engine(o.baseCode))
      .map(o=>esc(o.baseCode)+' ('+esc(o.module)+')');
    const secondary=rows.some(o=>o.status && !['Current','History'].includes(o.status));
    top.innerHTML=`<div class="sc-priority"><small>URUTAN PEMERIKSAAN</small>
      <h3>${title}</h3><p>${reason}</p>
      ${!plan.chronology && a.levels.length>1?`<div class="sc-order">${ranked}</div>`:''}
      ${first.value && !plan.chronology?'<p class="sc-amber">Isi sumber bukti sebelum memakai urutan pilihan.</p>':''}
      ${plan.first.map(links).join('')}</div>
      ${a.history.length&&!a.onlyHistory?`<p><b>History · ${codeLine(a.history)}</b> — cocokkan dengan keluhan, kejadian berulang dan rekaman gangguan sesekali. Simpan dan pantau jika bukti belum cukup.</p>`:''}
      ${extraWarnings.length?`<p>Modul lain · ${extraWarnings.join(', ')}. Statusnya tidak dipakai dalam urutan ECM.</p>`:''}
      ${secondary?'<p>Pending, Confirmed, Stored, Permanent dan label lain dicatat terpisah. Periksa keterangan alat.</p>':''}
      ${meterBoard(scan,plan,'sc')}
      ${overview(plan)}
      ${plan.matched.map(rule=>pattern(rule,open.has(rule.id),plan.first)).join('')}
      ${blocked}
      ${pendingNotes(scan,plan)}
      ${rows.length>1 && !blocked && !plan.matched.length?'<p><b>Hubungan belum terbukti.</b> Periksa setiap kode sesuai SOP. Kesamaan warna kabel saja tidak membuktikan hubungan.</p>':''}
      ${extras.length && (rows.length>1 || !plan.first.length)?`<small>Di luar pola bersama · ${extras.join(', ')}</small>`:''}`;
    for (const node of top.querySelectorAll('details[id]')) if (open.has(node.id)) node.open=true;
  }
  function invalidate() {
    if (!scan) return;
    changed=true;
    lastSaved='';
    el('sc-saved').textContent='';
    el('sc-save').disabled=false;
    el('sc-compare').hidden=true;
    global.invalidateScanReview();
  }
  function start(payload,data,raw) {
    clear();
    if (data?.out_of_scope || data?.from_symptom || !raw) return;
    const draft=S.create(raw,payload,{symptoms:[payload.complaint,payload.symptom].filter(Boolean).join(' · ')});
    if (!draft.observations.length) return;
    scan=draft;
    available=data.active_dtc_codes || [];
    selectedCode=available[0] || "";
    const expanded=scan.observations.length>1 || scan.observations.some(o=>o.rawStatus);
    host.hidden=false;
    host.innerHTML=`<div id="sc-danger" class="sc-danger" role="alert" hidden><b>Lampu mesin dilaporkan berkedip.</b> Jika terjadi misfire, ada risiko kerusakan katalis. Utamakan prosedur keselamatan pabrikan sebelum melanjutkan pemeriksaan.</div>
      <details class="sc-box" ${expanded?'open':''}>
        <summary>Hubungan DTC dan prioritas <span id="sc-count"></span></summary>
        <div class="sc-body">
          <p>Pastikan semua kode berasal dari satu pemindaian kendaraan ini. Ubah modul dan status sesuai tampilan alat.</p>
          <div class="sc-grid">${editRows(scan,'sc')}</div>
          <div id="sc-fill-modules">${button('fill','Isi ECM untuk kode mesin tanpa modul')}</div>
          <label>Lampu check engine<select id="sc-mil"><option value="">Belum diketahui</option><option value="off">Padam</option><option value="on">Menyala tetap</option><option value="flashing">Berkedip</option></select></label>
          <div id="sc-plan" aria-live="polite"></div>
          <details class="sc-notes">
            <summary>Urutan deteksi &amp; bukti mekanik</summary>
            <p>Gunakan rekaman kejadian yang tepercaya. Urutan ketik dan letak di daftar scanner tidak menunjukkan waktu pertama terdeteksi.</p>
            <label>Kode mesin pertama terdeteksi<select id="sc-first"></select></label>
            <label>Sumber bukti<input id="sc-source" maxlength="350" placeholder="Misalnya catatan waktu kejadian pada alat"></label>
            <label>Alasan perubahan prioritas atau kondisi uji<textarea rows="2" id="sc-notes" maxlength="1000"></textarea></label>
          </details>
          <details class="sc-notes" id="sc-store">
            <summary>Simpan scan awal &amp; bandingkan scan ulang</summary>
            <p>Catat DTC, Pending dan freeze frame sebelum mempertimbangkan penghapusan sesuai manual. Rekaman alat bisa hilang. AGOS hanya mencatat masukan Anda dan tidak menghapus kode mobil.</p>
            <label>ID kendaraan / pekerjaan di bengkel<input id="sc-alias" maxlength="64" placeholder="Contoh UNIT-07 • WO-26"></label>
            <label>Waktu scan awal<input id="sc-time" type="datetime-local" value="${localTime(new Date())}"></label>
            <small>Periksa waktu sesuai scanner. Simpan di profil browser ini. Diagnosis baru akan mengosongkan draf yang belum disimpan.</small>
            <div class="sc-tools"><button type="button" id="sc-save" class="sc-main" data-scan-action="save">Simpan scan awal</button>
              <button type="button" id="sc-compare" hidden data-scan-action="compare">Bandingkan scan ulang</button></div>
            <p id="sc-saved" role="status"></p>
          </details>
        </div>
      </details>`;
    updatePlan();
  }
  function go(dest,code) {
    if (!available.includes(code) || !global.JB420Ref.entry(code)) return;
    if (dest==='catat') {
      const i=scan.observations.findIndex(o=>o.baseCode===code && o.module==='ECM');
      if (i<0) return;
      const node=host.querySelector(`[data-row="${i}"] details`);
      node.open=true;
      node.querySelector('[data-field=note]').focus();
      return;
    }
    global.selectActiveResultDtc(code);
    if (dest==='wiring') return global.openJb420AtlasByDtc(code,'photo');
    global.selectDiagResultTab(dest);
    const target=dest==='standar' ? el('table-scanner-standards') : el('diag-sec-'+dest);
    target.scrollIntoView({block:dest==='standar'?'center':'start'});
  }
  function refreshLog() {
    try {
      const count=S.records().filter(s=>s.scanId===s.caseId).length;
      log.hidden=!count;
      log.innerHTML=count ? button('history','Riwayat scan perangkat ini · '+count+' kasus') : '';
    } catch (_) {
      log.hidden=false;
      log.textContent='Penyimpanan catatan scan lokal tidak tersedia. Analisis tetap bisa dipakai.';
    }
  }
  function save() {
    const alias=el('sc-alias').value.trim();
    const time=el('sc-time').value;
    if (!alias || !time) throw Error('Isi ID kendaraan atau pekerjaan dan waktu scan awal.');
    const next=S.create(scan.raw,scan.vehicle);
    const record={...scan,scanId:next.scanId,caseId:next.caseId,vehicleId:alias,capturedAt:new Date(time).toISOString(),
      checkedModules:[...new Set(scan.observations.map(o=>o.module).filter(Boolean))]};
    if (!S.restore([record])) throw Error('Salinan belum tersimpan.');
    changed=false;
    lastSaved=record.caseId;
    el('sc-save').disabled=true;
    el('sc-compare').hidden=false;
    el('sc-saved').textContent='Scan awal tersimpan untuk '+alias+'. Perubahan berikutnya menjadi draf baru.';
    refreshLog();
  }
  host.addEventListener('input',e=>{
    if (!scan) return;
    const t=e.target;
    invalidate();
    if (t.dataset.reading) return meterInput(scan,t,planNow);
    if (t.dataset.finding || t.dataset.evidence || t.dataset.reviewed) return updateFinding(t);
    setRow(scan,t);
    if (t.id==='sc-first' || t.dataset.field==='status' || t.dataset.field==='module') {
      el('sc-source').value='';
      if (t.id!=='sc-first') el('sc-first').value='';
    }
    scan.milState=el('sc-mil').value || null;
    scan.notes=el('sc-notes').value || null;
    if (!['note','freezeFrame'].includes(t.dataset.field) && !['sc-alias','sc-time','sc-notes'].includes(t.id)) {
      if (t.dataset.field) S.reconsider(scan,[scan.observations[+t.closest('[data-row]').dataset.row].baseCode]);
      updatePlan();
    }
  });
  host.addEventListener('click',e=>{
    const act=e.target.closest('button')?.dataset.scanAction;
    if (!act || !scan) return;
    if (act.startsWith('readings/')) {
      const board=el('sc-meters');
      if (!board) return;
      board.open=true;
      const r=planNow.matched.find(x=>x.id===act.split('/')[1]);
      const card=r?.allOf.map(code=>board.querySelector('[data-meter="'+code+'"]')).find(Boolean);
      const target=card || board;
      (target.querySelector('select') || board.querySelector('summary')).focus({preventScroll:true});
      target.scrollIntoView({block:'center'});
      return;
    }
    if (act.startsWith('trace/')) {
      const [,id,index]=act.split('/');
      const rule=planNow.matched.find(r=>r.id===id);
      if (rule) global.JB420Paths.open(S.trace(rule,+index));
      return;
    }
    if (act==='fill') {
      const filled=[];
      scan.observations.forEach((o,i)=>{
        if (!o.module && S.engine(o.baseCode)) {
          filled.push(o.baseCode);
          o.module='ECM';
          o.corrected=true;
          el('sc-m-'+i).value='ECM';
        }
      });
      S.reconsider(scan,filled);
      el('sc-first').value='';
      invalidate();
      updatePlan();
    } else if (act==='save') {
      try { save(); }
      catch (err) { el('sc-saved').textContent='Belum tersimpan. '+err.message; }
    } else if (act==='compare') openLog(lastSaved);
    else go(...act.split('/'));
  });

  function showScan(s) {
    const plan=S.analyse(s);
    const findings=plan.matched.map(rule=>rule.hypotheses.map((h,i)=>{
      const key=rule.id+'-'+i, value=s.evidence?.[key], note=s.findingNotes?.[key];
      if (!value && !note?.trim()) return '';
      const message=S.assess(s,rule,i).message;
      return `<p class="sc-proof"><b>${codeLine(rule.allOf)} · ${esc(h)}</b>
        <small>${esc(S.route(rule,i) || 'Cocokkan jalur dengan manual.')}</small>
        ${esc(value || 'Belum diperiksa')} · ${esc(note || 'Tanpa catatan')}
        <small>${esc(message)}</small></p>`;
    }).join('')).join('');
    const chronology=s.observations.find(o=>o.detectionOrder===1 && o.orderSource);
    return `<details class="sc-notes">
      <summary>${esc(timeText(s.capturedAt || s.enteredAt))} · ${esc(counts(s))}</summary>
      <p>${esc(s.symptoms)} ${esc(s.notes)} ${esc(s.conditions)}</p>
      <p>Lampu mesin · ${esc(({on:'Menyala tetap',off:'Padam',flashing:'Berkedip'})[s.milState] || 'Belum diketahui')}</p>
      ${chronology?`<p>Pertama · ${esc(chronology.baseCode)} · ${esc(chronology.orderSource)}</p>`:''}
      ${s.observations.map(o=>`<p><b>${esc(o.module || '?')} ${esc(o.rawCode)} · ${esc(o.status || '?')}</b>
        <small>Masukan awal · ${esc(o.rawLine)}</small>
        ${esc(o.freezeFrame)} ${esc(o.note)}</p>`).join('')}
      ${meterLog(s,plan)}${findings}${pendingNotes(s,plan)}
      ${s.clearEvent?.confirmed?`<small>Penghapusan dilaporkan · ${esc(s.clearEvent.module)} · ${esc(timeText(s.clearEvent.at))}</small>`:''}
    </details>`;
  }
  function comparison(before,after) {
    const items=S.compare(before,after);
    const patterns=S.patternChanges(before,after);
    return `<div class="sc-priority">
      ${meterComparison(before,after)}
      ${patterns.length?`<div class="sc-changes"><h3>Perubahan pola ECM</h3>
        ${patterns.map(r=>`<p><b>${codeLine(r.codes)} · ${esc(r.label)}</b>
        <small>${r.unknown.map(esc).join(' · ')}</small></p>`).join('')}
        <small>Tinjau ulang setiap dugaan. Penilaian awal tidak disalin ke scan ulang.</small></div>`:''}
      ${items.map(r=>`<p><b>${esc(r.module)} ${esc(r.code)}</b> · ${esc(r.label)}
      <small>${esc(r.from)} → ${esc(r.to)}</small></p>`).join('')}
      <small>Bandingkan kondisi uji dan persyaratan SOP. Kode yang belum terlihat belum membuktikan perbaikan.</small></div>`;
  }
  function openLog(id) {
    const cases=S.records().filter(s=>s.caseId===s.scanId);
    dialog.innerHTML=`<div class="sc-head"><h2 id="scan-title">Riwayat scan</h2>${button('close','Tutup')}</div>
      <div class="sc-body">
        <label>Pilih pekerjaan dan scan awal<select id="sc-select">
          <option value="">Pilih kendaraan</option>
          ${cases.map(s=>`<option value="${s.scanId}">${esc(s.vehicleId)} · ${esc(timeText(s.capturedAt || s.enteredAt))} · ${s.caseId.slice(0,6)}</option>`).join('')}
        </select></label>
        <div id="sc-journal"></div>
      </div>`;
    if (id) {
      el('sc-select').value=id;
      showRecord(id);
    }
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
  }
  function showRecord(id) {
    const all=S.records();
    baseline=all.find(s=>s.caseId===id && s.scanId===id);
    second=null;
    const root=el('sc-journal');
    if (!baseline) {root.replaceChildren();return;}
    const before=baseline;
    const past=all.filter(s=>s.caseId===id && s.scanId!==id);
    const mods=[...new Set(['ECM',...before.observations.map(o=>o.module).filter(Boolean)])];
    root.innerHTML=`<h3>${esc(before.vehicleId)} · ${esc(before.vehicle.model)} ${esc(before.vehicle.year)} · ${esc(before.vehicle.engine_code)}</h3>
      <b>Scan awal</b>${showScan(before)}
      ${past.map(s=>`<div class="sc-old"><b>Scan ulang tersimpan</b>${showScan(s)}${comparison(before,s)}</div>`).join('')}
      <h3>Bandingkan scan ulang</h3>
      <label class="sc-check"><input id="sc-same" type="checkbox">Kendaraan dan pekerjaan sama dengan scan awal</label>
      <label>Waktu scan ulang<input id="sc-again-time" type="datetime-local" value="${localTime(new Date())}"></label>
      <label>Hasil scanner terbaru<textarea id="sc-again" rows="3" placeholder="ECM P0123 Current&#10;ECM P0223 History"></textarea></label>
      <small>Mengubah teks hasil scanner akan mengosongkan draf pengukuran ulang. Untuk mengubah status saja, gunakan pilihan di setiap kode.</small>
      <div class="sc-grid" id="sc-again-rows"></div>
      <div id="sc-again-values"></div>
      <label class="sc-check"><input type="checkbox" id="sc-empty">Scanner tidak menampilkan DTC</label>
      <fieldset>
        <legend>Modul yang benar-benar dipindai ulang</legend>
        <div class="sc-tools">${mods.map(m=>`<label class="sc-check"><input type="checkbox" value="${esc(m)}" name="sc-read">${esc(m)}</label>`).join('')}</div>
        <small>Centang juga modul yang dipindai tanpa kode. Modul dalam baris yang diisi ikut tercatat.</small>
      </fieldset>
      <label>Kondisi uji ulang<input id="sc-conditions" maxlength="500" placeholder="Kondisi uji atau belum tersedia"></label>
      <details class="sc-notes"><summary>Penghapusan oleh mekanik, jika sudah dilakukan</summary>
        <label>Modul dengan penghapusan terkonfirmasi<select id="sc-cleared">${options(mods,'','Tidak atau belum diketahui')}</select></label>
        <label>Waktu penghapusan<input id="sc-clear-time" type="datetime-local"></label>
        <small>AGOS tidak mengirim perintah ke kendaraan. Hanya catat kejadian yang telah dikonfirmasi.</small>
      </details>
      <div class="sc-tools">${button('preview','Bandingkan scan ulang','sc-main')}</div>
      <div id="sc-diff" role="status"></div>`;
  }
  function prepareSecond() {
    const text=el('sc-again').value.trim();
    second=S.create(text,baseline.vehicle,{caseId:baseline.caseId,vehicleId:baseline.vehicleId});
    el('sc-again-rows').innerHTML=editRows(second,'again');
    againMeters();
  }
  function showDiff() {
    if (!el('sc-same').checked) throw Error('Pastikan kendaraan dan pekerjaan yang sama.');
    if (!second) prepareSecond();
    if (second.raw && !second.observations.length) throw Error('Tidak ada kode yang dikenali. Periksa teks scanner.');
    if (el('sc-empty').checked===Boolean(second.observations.length)) throw Error('Isi DTC atau centang bahwa pemindaian tanpa DTC.');
    second.confirmedEmpty=el('sc-empty').checked;
    if (!el('sc-again-time').value) throw Error('Isi waktu scan ulang.');
    second.capturedAt=new Date(el('sc-again-time').value).toISOString();
    second.conditions=el('sc-conditions').value || null;
    const explicit=[...dialog.querySelectorAll('[name=sc-read]:checked')].map(e=>e.value);
    second.checkedModules=[...new Set([...explicit,...second.observations.map(o=>o.module).filter(Boolean)])];
    if (second.confirmedEmpty && !second.checkedModules.length) throw Error('Pilih modul yang dipindai tanpa kode.');
    const module=el('sc-cleared').value;
    second.clearEvent=null;
    if (module) {
      const at=Date.parse(el('sc-clear-time').value);
      if (!Number.isFinite(at) || at<Date.parse(baseline.capturedAt || baseline.enteredAt) || at>Date.parse(second.capturedAt)) {
        throw Error('Periksa waktu penghapusan di antara kedua pemindaian.');
      }
      second.clearEvent={module,at:new Date(at).toISOString(),confirmed:true};
    }
    el('sc-diff').innerHTML=comparison(baseline,second)+button('saveDiff','Simpan perbandingan','sc-main');
    el('sc-diff').scrollIntoView({block:'nearest'});
  }
  dialog.addEventListener('input',e=>{
    if (e.target.id==='sc-select') {showRecord(e.target.value);return;}
    if (!baseline) return;
    el('sc-diff').replaceChildren();
    if (e.target.id==='sc-again') prepareSecond();
    else if (second) {
      const t=e.target;
      if (t.dataset.reading) return meterInput(second,t,S.analyse(second));
      if (setRow(second,t) && ['status','module'].includes(t.dataset.field)) {
        const code=second.observations[+t.closest('[data-row]').dataset.row].baseCode;
        S.reconsider(second,[code]);
        againMeters();
      }
    }
  });
  dialog.addEventListener('click',e=>{
    const action=e.target.closest('button')?.dataset.scanAction;
    if (!action) return;
    if (action==='close') {dialog.close();return;}
    try {
      if (action==='preview') showDiff();
      if (action==='saveDiff' && second) {
        showDiff();
        S.restore([second]);
        if (scan && lastSaved===baseline.caseId) global.invalidateScanReview();
        showRecord(baseline.caseId);
        dialog.scrollTop=0;
        el('sc-journal').insertAdjacentHTML('afterbegin','<p role="status" class="sc-amber">Perbandingan tersimpan. Scan awal tetap utuh.</p>');
      }
    } catch (err) {
      el('sc-diff').textContent=err.message;
    }
  });
  log.addEventListener('click',()=>openLog());
  dialog.addEventListener('close',()=>{baseline=null;second=null;dialog.replaceChildren();});
  refreshLog();
  function forPrint() {
    return scan?.observations.map(o=>[o.module || 'Modul ?',o.rawCode,o.status || 'Status ?'].join(' ')).join(' · ') || '';
  }
  function saved() {
    return lastSaved ? S.records().find(r=>r.scanId===lastSaved) : null;
  }
  function linkButton(c) {
    if (c.scope!=='mechanic' || !/^[a-z0-9-]{8,76}$/i.test(c.scan_case_id || '')) return '';
    return `<button type="button" data-journal="${esc(c.scan_case_id)}" class="px-2 py-1 rounded bg-slate-700 text-white text-xs font-bold">Scan</button>`;
  }
  document.addEventListener('click',event=>{
    const id=event.target.closest('button[data-journal]')?.dataset.journal;
    if (id) openLog(id);
  });
  global.JB420ScanUI={start,clear,reflect,contextText,refreshLog,forPrint,saved,linkButton,dirty:()=>changed};
})(window);
