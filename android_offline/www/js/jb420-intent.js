/* Klasifikasi pertanyaan lokal. Contoh buatan berlabel, tanpa data pelanggan.
 * k-NN pada vektor TF-IDF kata dan trigram. Kelas hanya menentukan jenis
 * pencarian. Nilai teknis selalu diambil terpisah dari katalog yang cocok. */
(function(g){
  'use strict';
  const examples={
    meaning:[
      'apa arti kode ini','maksudnya apa','jelaskan kode','apa artinya dtc','pengertian kode ini',
      'artinya apa ya','ini kode kerusakan apa','kode apa ini','arti dan keterangan','apa maksudnya',
      'gangguan apa yang terdeteksi','apa makna kode fault','maksud kode error','keterangan dtc','ini masalah apa'
    ],
    source:[
      'mana rujukan manual','buka sop','lihat buku manual','nomor dokumen','ada di halaman berapa',
      'bab mana','tunjukkan sumbernya','rujukan kode ini','halaman pdf','letak prosedur servis',
      'cari referensi di buku','mana dasar manualnya','cari sop pemeriksaan','bagian manual mana','di mana prosedurnya'
    ],
    relation:[
      'apa hubungan antar kode','kenapa muncul bersamaan','apakah kode ini berkaitan','apakah satu penyebab',
      'dua dtc ini berhubungan tidak','mengapa diperiksa bersama','ada hubungannya tidak','ada kaitan antar dtc',
      'kenapa terpisah','apa kesamaan kode ini','apakah satu akar masalah','apakah saling terkait',
      'apa yang dipakai bersama','kenapa dtc muncul bareng','dugaan bersama','apakah penyebabnya sama'
    ],
    priority:[
      'apa yang diperiksa dulu','dahulukan yang mana','urutkan pemeriksaan','prioritas pemeriksaan',
      'apa yang harus dicek dahulu','mulai dari mana','kode mana lebih dulu','yang mana prioritas pertama',
      'langkah awal pemeriksaan','kenapa prioritasnya setara','cek apa duluan','urutan diagnosa','kenapa didahulukan',
      'kode mana yang perlu diprioritaskan','mana yang pertama dicek'
    ],
    wiring:[
      'ke mana jalur kabel','fungsi kabel','ujung kabel yang mana','kabel menuju ke mana',
      'jalur apa dan menuju kemana','dari soket mana ke mana','tunjukkan diagram wiring','pin berapa di ecm',
      'warna kabel','fungsi terminal','ada di pin mana','pinout konektor','jalur massa','jalur suplai',
      'pin mana di soket','jalurnya dari mana','soketnya apa','jalur kelistrikan','jalur sinyal'
    ],
    scanner:[
      'parameter scanner yang mana','data stream apa yang dilihat','pilih live data','nilai scanner bagaimana',
      'apa hasil ukur scanner','cek parameter apa','hasil pengukuran di luar acuan','pembacaan scanner saya',
      'satuan scanner apa','kondisi uji untuk scanner','hasil scan dibandingkan acuan','data apa yang perlu dibaca',
      'data list di alat','apa hasil pembacaan','parameter live data yang dipilih','nama pid','hasil ukur saya'
    ],
    status:[
      'apa arti history','kalau history bagaimana','bedanya current dan history','kode current','status scanner',
      'ini statusnya apa','status belum diketahui','kenapa pending','mana kode aktif','kenapa ditahan',
      'apa maksud stored','mana kode riwayat','apa arti permanent','bagaimana kalau confirmed','status dtc sekarang'
    ]
  };
  const normalize=q=>q.toLowerCase().replace(/[^a-z0-9]+/g,' ').replace(/\s+/g,' ').trim();
  function features(q){
    const out=new Map();
    for(const word of normalize(q).split(' ')){
      if(!word || /^(ya|dong|tolong|kah|pak|bang|dan|di|ini|itu|yang|saya|untuk|bro|mohon|bisa|dtc|kode|ecm|icm|apa|siapa|apakah|mana|ada|bagaimana|gimana|kenapa|mengapa|dari|ke|coba|dengan|pada|mobil|tersebut|jelaskanlah|juga|mas)$/.test(word)) continue;
      out.set('w'+word,2);
      const s='^'+word+'$';
      for(let i=0;i+2<s.length;i++) out.set('g'+s.slice(i,i+3),1);
    }
    return out;
  }
  function train(data){
    const freq=new Map(), rows=[];
    for(const [label,lines] of Object.entries(data)){
      for(const line of lines){
        const v=features(line);
        if(!v.size) continue;
        rows.push({v,label});
        for(const t of v.keys()) freq.set(t,(freq.get(t)||0)+1);
      }
    }
    function weighted(v){
      let len=0;
      for(const [k,f] of v){
        const x=f*(1+Math.log((1+rows.length)/(1+(freq.get(k)||0))));
        len+=x*x; v.set(k,x);
      }
      if(len) for(const [k,x] of v) v.set(k,x/Math.sqrt(len));
      return v;
    }
    for(const row of rows) weighted(row.v);
    function classify(q){
      const query=weighted(features(q));
      if(!query.size) return null;
      const top=rows.map(({label,v})=>{
        let sim=0;
        for(const [k,x] of v) sim+=x*(query.get(k)||0);
        return {label,sim};
      }).sort((a,b)=>b.sim-a.sim).slice(0,5);
      if(!top.length || top[0].sim<0.23) return null;
      const votes=new Map();
      for(const r of top) votes.set(r.label,(votes.get(r.label)||0)+r.sim*r.sim);
      const [best,next]=[...votes.entries()].sort((a,b)=>b[1]-a[1]);
      if(!best || (next && best[1] < next[1]*1.22)) return null;
      return best[0];
    }
    return {classify,size:rows.length};
  }
  const model=train(examples);
  g.JB420Intent=Object.freeze({...model,normalize,examples,train});
})(window);
