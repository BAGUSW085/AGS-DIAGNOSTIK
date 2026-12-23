"""Data simulasi untuk latihan, hanya pada tabel kosong."""
import asyncio
import logging
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings
from app.models import HistoricalCase

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

from pathlib import Path
import json

HISTORICAL_CASES_DATA = json.loads(Path(__file__).with_name("simulation.json").read_text(encoding="utf-8"))


async def seed_historical_cases(session: AsyncSession) -> int:
    """Isi data kasus historis jika belum ada."""
    existing_count = (await session.execute(select(HistoricalCase.id).limit(1))).scalar_one_or_none()
    if existing_count is not None:
        logger.info("Tabel historical_cases sudah berisi data. Seeder kasus dilewati.")
        return 0

    inserted = 0
    for case_dict in HISTORICAL_CASES_DATA:
        fields = {k:v for k,v in case_dict.items() if k in HistoricalCase.__table__.columns and k not in ("id", "created_at")}
        fields["verification_status"] = "SIMULATION"
        case_obj = HistoricalCase(**fields)
        session.add(case_obj)
        inserted += 1

    await session.flush()
    logger.info("Berhasil mengimpor %d kasus simulasi.", inserted)
    return inserted


async def main() -> None:
    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    async_session = async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)
    async with async_session() as session:
        async with session.begin():
            await seed_historical_cases(session)
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
