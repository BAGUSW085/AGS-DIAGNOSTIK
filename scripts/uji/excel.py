"""Uji putar balik Excel pada basis data sementara. Jalankan dari akar proyek."""
import asyncio
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/"backend"))
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from app.models import Base, HistoricalCase
from app.services import excel_sync_service as excel
from app.db.seed_historical_cases import seed_historical_cases

async def check():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSession(engine,expire_on_commit=False) as session:
        assert await seed_historical_cases(session)==34
        await session.commit()
        sample = await session.scalar(select(HistoricalCase).limit(1))
        assert sample.verification_status=="SIMULATION"
        example = HistoricalCase(case_code="UJI-99", brand="Suzuki", model="Grand Vitara", year=2010,
            complaint="Tes data",symptom="Uji isian",dtc="P0171",verification_status="TERVERIFIKASI",
            inspection_findings="A/F = 0,05",final_diagnosis="Tes",repair_action="Tes",
            system_category="Udara", stft=0,ltft=-1.5,rpm=0,o2_voltage="0.00",map_kpa=45,maf_gps=1.3,ect_c=None,odometer_km=0)
        wb=excel.build_excel_workbook_from_cases([sample,example])
        assert wb.active.max_column==24
        wb.active["R3"]="-1,5"
        blob=excel.workbook_to_bytes(wb)
        with tempfile.TemporaryDirectory() as tmp, patch.object(excel,"get_excel_sync_path",return_value=Path(tmp)/"test.xlsx"):
            r = await excel.import_cases_from_excel_bytes(session,blob)
            assert (r["imported"],r["skipped"])==(1,1),r
            r = await excel.import_cases_from_excel_bytes(session,blob)
            assert (r["imported"],r["skipped"])==(0,2),r
            row=await session.scalar(select(HistoricalCase).where(HistoricalCase.case_code=="UJI-99"))
            for k in ("stft","ltft","rpm","o2_voltage","map_kpa","maf_gps","ect_c","inspection_findings","odometer_km"):
                assert getattr(row,k)==getattr(example,k),k
            assert row.verification_status=="DRAFT"
    await engine.dispose()
    print("Lulus. Data pemindaian dan temuan terjaga, duplikat dilewati, impor baru menjadi draf.")

if __name__=="__main__":
    asyncio.run(check())
