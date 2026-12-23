"""Jalankan python uji.py /lokasi/AGOS-Smart-Diagnostik dengan dependensi proyek dan Node.js."""
from pathlib import Path
import sys, json, subprocess, asyncio, csv
from sqlalchemy import delete, select
HERE=Path(__file__).resolve().parent
ROOT=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(ROOT/'backend'))
sys.dont_write_bytecode=True
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from app.models import Base,HistoricalCase,DTCCode,WiringDiagram,SensorSpec
from app.services.diagnostic_service import WeightedCaseSearchRequest, WeightedDiagnosticEngine
def read(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))
tests=read(HERE/'skenario.json')
def offline(folder):
    return json.loads(subprocess.check_output(['node',str(HERE/'offline.cjs'),str(ROOT/folder)]))
def data(name):
    return read(ROOT/'web/data'/(name+'.json'))
async def backend():
    engine=create_async_engine('sqlite+aiosqlite:///:memory:')
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    table={}
    async with AsyncSession(engine, expire_on_commit=False) as s:
        for cls,filename in [(HistoricalCase,'historical_cases'),(WiringDiagram,'wiring_diagrams'),(SensorSpec,'sensor_specs'),(DTCCode,'dtc_codes')]:
            for row in data(filename):
                kwargs={k:v for k,v in row.items() if k in cls.__table__.columns and k!='created_at'}
                s.add(cls(**kwargs))
        await s.flush()
        for key,q in tests.items():
            # Semua penulisan hanya ke SQLite sementara dalam memori.
            if key.startswith('TANPA_'):
                savepoint=await s.begin_nested()
                await s.execute(delete(HistoricalCase).where(HistoricalCase.case_code==key[6:]))
            if key=='DRAF':
                s.add(HistoricalCase(**q,case_code='UJI99',verification_status='DRAFT',final_diagnosis='Data uji belum dikonfirmasi',repair_action='Menunggu',system_category='Pengapian',group_category='Pembakaran',engine_capacity='2.0L',dtc='Tidak ada',inspection_findings='Simulasi',manual_book_ref='Uji'))
                await s.flush()
            if key=='VERIFIKASI':
                case = await s.scalar(select(HistoricalCase).where(HistoricalCase.case_code=='UJI99'))
                case.verification_status='TERVERIFIKASI'
                await s.flush()
            r=await WeightedDiagnosticEngine.search_weighted_cases(s,WeightedCaseSearchRequest(**q))
            a=r.direct_manual_advice.model_dump() if r.direct_manual_advice else {}
            top=r.ranked_matches[0].model_dump() if r.ranked_matches else {}
            hist=next((m.model_dump() for m in r.ranked_matches if not m.case_code.startswith("MANUAL-")),{})
            table[key]=[r.top_case_code,r.top_score_percent,top.get('live_score'),top.get('case_code'),a.get('is_pinout_verified'),a.get('active_pack_id'),'|'.join(str(x.get('pin')) for x in (a.get('wiring_pinout') or [])[:3]),r.top_diagnosis,hist.get('case_code'),hist.get('total_score'),top.get('total_score')]
            if key.startswith('TANPA_'):
                await savepoint.rollback()
    await engine.dispose()
    return table
if __name__=='__main__':
    runs={'Web':offline('web'),'Android JS':offline('android_offline/www'),'Python':asyncio.run(backend())}
    header=['skenario','mesin','referensi','skor','live_peringkat_1','peringkat_1','pin_terverifikasi','paket','label_3_pin_awal_untuk_audit','judul','riwayat_teratas','skor_riwayat','skor_peringkat_1']
    outfile=Path(sys.argv[2]) if len(sys.argv)>2 else Path('hasil_uji.csv')
    with outfile.open('x',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(header)
        for key in tests:
            for version,table in runs.items():
                writer.writerow([key,version,*table[key]])
            print(key,' / '.join(str(r[key][:3]) for r in runs.values()))
    print('Perbedaan Web vs Android JS (simulasi tidak dimuat di HP)', [k for k in tests if runs['Web'][k]!=runs['Android JS'][k]])
    print('Perbedaan Web vs Python pada referensi dan skor total', [k for k in tests if runs['Web'][k][:2]!=runs['Python'][k][:2]])
    for name,run in runs.items():
        assert run.keys()==tests.keys()
        for key,row in run.items():
            if name=='Android JS' and tests[key].get('simulation'):
                # Simulasi sengaja tidak tersedia di distribusi mekanik.
                assert row[:3]==['-',None,None] and not row[4] and not row[6],(key,row)
                continue
            assert row[:3]==runs['Web'][key][:3],(name,key,row[:3])
            assert row[4] is False and not row[6],(name,key,row[4:7])
            assert not row[0].startswith("MANUAL-")
            if key in ('IDENTITAS','TAHUN','P03','P0302','KILAT','DUA','BALIK','MESIN','TAHUN_LUAR','GEJALA','DRAF','BENGKEL') or key.startswith('TANPA_GV'):
                assert row[:2]==['-',None],(name,key,row[:2])
            if key.startswith(('GV','K00')):
                assert row[0]==key.split('_')[0],(name,key,row[:2])
            if key.startswith('GV'):
                assert row[2] is None
        for key in ['DTC_ASING','MEREK_ASING','MESIN_ASING','TAHUN_ASING','KODE_SAJA','PARSIAL','IDENTITAS_SIM','KILAT_SIM']:
            assert run[key][:2]==['-',None],(name,key,run[key][:2])
        assert run['DUA_SIM'][:3]==run['BALIK_SIM'][:3]
        if name=='Android JS':
            assert run['VERIFIKASI'][0]=='UJI99'
            continue
        assert run['SUFIKS'][:3]==run['GV01'][:3]
        assert run['VERIFIKASI'][0]=='UJI99'
        assert run['K001'][1]>run['K001_MIN'][1]
        assert run['GV09'][:3]==run['GV09_MIN'][:3]
    print(f"Lulus. {len(tests)} skenario, {len(runs)} implementasi.")
