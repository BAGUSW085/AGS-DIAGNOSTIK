"""
Auto-Sync Excel (.xlsx) Service untuk Basis Pengetahuan Kasus CBR (REQ-13)
==========================================================================
Ekspor 24 kolom. Impor kasus baru sebagai draf tanpa menimpa ID yang ada.
Aman untuk lingkungan lokal (Windows/Linux) maupun serverless read-only (Vercel `/tmp`).
"""

from __future__ import annotations

from datetime import datetime, timezone
import io
import logging
import os
from pathlib import Path
import re
from typing import Any

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Alignment, Font, PatternFill
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import HistoricalCase
from app.services.case_policy import status as case_status, DEMO
import math

logger = logging.getLogger(__name__)

BACKEND_DIR = Path(__file__).resolve().parents[2]
WORKSPACE_ROOT = BACKEND_DIR.parent
LOCAL_EXCEL_PATH = WORKSPACE_ROOT / "hasil_sinkronisasi" / "DATA_KASUS_AGOS.xlsx"
TMP_EXCEL_PATH = Path("/tmp/DATA_KASUS_AGOS.xlsx")

# 16 kolom dasar, tujuh pembacaan scanner dan satu catatan pemeriksaan
EXCEL_HEADERS = [
    "id_kasus",
    "tanggal_selesai",
    "nomor_polisi",
    "merek",
    "model",
    "kode_mesin",
    "tahun",
    "kilometer",
    "keluhan",
    "kode_dtc",
    "diagnosis_akhir",
    "tindakan_perbaikan",
    "status_verifikasi",
    "gejala",
    "nama_mekanik",
    "sistem",
    'stft', 'ltft', 'rpm', 'o2_voltage', 'map_kpa', 'maf_gps', 'ect_c', 'inspection_findings',
]


def _is_readonly_env() -> bool:
    return bool(
        os.getenv("VERCEL")
        or os.getenv("VERCEL_ENV")
        or os.getenv("AWS_LAMBDA_FUNCTION_NAME")
        or not os.access(WORKSPACE_ROOT, os.W_OK)
    )


def get_excel_sync_path() -> Path:
    return TMP_EXCEL_PATH if _is_readonly_env() else LOCAL_EXCEL_PATH


def _parse_int_clean(val: Any) -> int | None:
    if val is None or val == "":
        return None
    if isinstance(val, (int, float)):
        iv = int(round(val))
        return iv if iv >= 0 else None
    digits = re.sub(r"[^\d]", "", str(val))
    return int(digits) if digits else None


def build_excel_workbook_from_cases(cases: list[HistoricalCase]) -> Workbook:
    wb = Workbook()
    ws = wb.active
    ws.title = "DATA_KASUS_AGOS"

    header_fill = PatternFill(start_color="0C4A6E", end_color="0C4A6E", fill_type="solid")
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")

    ws.append(EXCEL_HEADERS)
    for col_idx in range(1, len(EXCEL_HEADERS) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for c in cases:
        dt_str = (
            c.created_at.strftime("%Y-%m-%d")
            if getattr(c, "created_at", None) is not None
            else datetime.now(timezone.utc).strftime("%Y-%m-%d")
        )
        ws.append(
            [
                c.case_code or "",
                dt_str,
                c.license_plate or "",
                c.brand or "",
                c.model or "",
                c.engine_code or "",
                int(c.year) if c.year is not None else "",
                int(c.odometer_km) if c.odometer_km is not None else "",
                c.complaint or "",
                c.dtc or "Tidak ada",
                c.final_diagnosis or "",
                c.repair_action or "",
                case_status(c),
                c.symptom or "",
                c.mechanic_name or "",
                c.system_category or "Umum",
                c.stft, c.ltft, c.rpm, c.o2_voltage, c.map_kpa, c.maf_gps, c.ect_c, c.inspection_findings,
            ]
        )

    col_widths = [12, 14, 15, 14, 18, 13, 8, 12, 34, 16, 36, 40, 16, 32, 18, 14, 12, 12, 12, 18, 12, 12, 12, 54]
    for idx, w in enumerate(col_widths, start=1):
        col_letter = ws.cell(row=1, column=idx).column_letter
        ws.column_dimensions[col_letter].width = w

    ws.freeze_panes = "A2"
    return wb


def workbook_to_bytes(wb: Workbook) -> bytes:
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.getvalue()


async def sync_cases_to_excel(session: AsyncSession) -> Path | None:
    """Menyinkronkan seluruh baris HistoricalCase ke DATA_KASUS_AGOS.xlsx secara atomik."""
    try:
        cases = (
            await session.execute(
                select(HistoricalCase).order_by(HistoricalCase.case_code.asc())
            )
        ).scalars().all()
        wb = build_excel_workbook_from_cases(list(cases))
        target = get_excel_sync_path()
        target.parent.mkdir(parents=True, exist_ok=True)
        tmp_path = target.with_suffix(".tmp.xlsx")
        wb.save(tmp_path)
        os.replace(tmp_path, target)
        logger.info("Auto-sync Excel berhasil (%d kasus) -> %s", len(cases), target)
        return target
    except Exception as exc:
        logger.warning("Auto-sync Excel dilewati (non-fatal): %s", exc)
        return None


async def export_cases_excel_bytes(session: AsyncSession) -> bytes:
    """Menghasilkan bytes file DATA_KASUS_AGOS.xlsx langsung dari database aktif."""
    cases = (
        await session.execute(
            select(HistoricalCase).order_by(HistoricalCase.case_code.asc())
        )
    ).scalars().all()
    wb = build_excel_workbook_from_cases(list(cases))
    return workbook_to_bytes(wb)


async def import_cases_from_excel_bytes(
    session: AsyncSession, raw_bytes: bytes
) -> dict[str, Any]:
    """Mengimpor kasus dari file .xlsx (kolom lama atau 24 kolom versi uji) ke SQLite lalu auto-sync."""
    wb = load_workbook(filename=io.BytesIO(raw_bytes), data_only=True)
    ws = wb.active

    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return {"imported": 0, "updated": 0, "skipped": 0, "total_cases": 0}

    header_raw = [str(h or "").strip().lower().replace(" ", "_") for h in rows[0]]
    col_map: dict[str, int] = {h: idx for idx, h in enumerate(header_raw) if h}

    def get_val(row: tuple, *aliases: str, default: str = "") -> Any:
        for a in aliases:
            if a in col_map and col_map[a] < len(row):
                v = row[col_map[a]]
                if v is not None and str(v).strip() != "":
                    return v
        return default

    existing_rows = (await session.execute(select(HistoricalCase))).scalars().all()
    by_code: dict[str, HistoricalCase] = {
        (c.case_code or "").upper(): c for c in existing_rows
    }
    max_num = 19  # K019 dicadangkan untuk draf di buku kerja sumber.
    for code in by_code:
        m = re.match(r"^K(\d+)$", code)
        if m:
            max_num = max(max_num, int(m.group(1)))

    imported = 0
    updated = 0
    skipped = 0

    for row in rows[1:]:
        if not row or all(v is None or str(v).strip() == "" for v in row):
            continue

        merek = str(get_val(row, "merek", "brand") or "").strip()
        model = str(get_val(row, "model") or "").strip()
        keluhan = str(get_val(row, "keluhan", "complaint") or "").strip()
        diagnosis = str(get_val(row, "diagnosis_akhir", "final_diagnosis", "diagnosis") or "").strip()
        tindakan = str(get_val(row, "tindakan_perbaikan", "repair_action", "solusi") or "").strip()

        if not merek or not model or not (keluhan or diagnosis):
            skipped += 1
            continue

        raw_code = str(get_val(row, "id_kasus", "case_code", "id") or "").strip().upper()
        if not raw_code:
            max_num += 1
            raw_code = f"K{str(max_num).zfill(3)}"
            while raw_code in by_code:
                max_num += 1
                raw_code = f"K{str(max_num).zfill(3)}"

        nopol = str(get_val(row, "nomor_polisi", "license_plate", "nopol") or "").strip().upper() or None
        kode_mesin = str(get_val(row, "kode_mesin", "engine_code") or "").strip().upper() or None
        tahun = _parse_int_clean(get_val(row, "tahun", "year"))
        km = _parse_int_clean(get_val(row, "kilometer", "odometer_km", "km"))
        dtc = str(get_val(row, "kode_dtc", "dtc") or "Tidak ada").strip() or "Tidak ada"
        gejala = str(get_val(row, "gejala", "symptom") or keluhan).strip()
        status_ver = str(get_val(row, "status_verifikasi", "verification_status") or "DRAFT").strip().upper()
        if raw_code in by_code or DEMO.fullmatch(raw_code) or status_ver == "SIMULATION":
            skipped += 1
            continue
        def numeric(name):
            try:
                val = float(str(get_val(row, name)).replace(",", "."))
                return val if math.isfinite(val) else None
            except ValueError:
                return None
        status_ver = "DRAFT"
        mekanik = str(get_val(row, "nama_mekanik", "mechanic_name") or "").strip() or None
        sistem = str(get_val(row, "sistem", "system_category") or "Umum").strip() or "Umum"

        obj = HistoricalCase(
            case_code=raw_code,
            brand=merek,
            model=model,
            year=tahun,
            engine_capacity="-",
            engine_code=kode_mesin,
            odometer_km=km,
            license_plate=nopol,
            mechanic_name=mekanik,
            verification_status=status_ver,
            complaint=keluhan or diagnosis,
            symptom=gejala or keluhan or diagnosis,
            dtc=dtc,
            inspection_findings=str(get_val(row, "inspection_findings", "hasil_pemeriksaan")),
            stft=numeric("stft"), ltft=numeric("ltft"), rpm=numeric("rpm"),
            o2_voltage=str(get_val(row, "o2_voltage")).strip() or None,
            map_kpa=numeric("map_kpa"), maf_gps=numeric("maf_gps"), ect_c=numeric("ect_c"),
            final_diagnosis=diagnosis or keluhan,
            repair_action=tindakan or "Lihat catatan perbaikan Excel",
            system_category=sistem,
            group_category="Pendukung" if sistem in {"Pendingin", "Pelumasan", "Kelistrikan", "Emisi"} else "Pembakaran",
            manual_book_ref=f"Impor Excel DATA_KASUS_AGOS.xlsx ({raw_code})",
        )
        session.add(obj)
        by_code[raw_code] = obj
        imported += 1

    await session.commit()
    await sync_cases_to_excel(session)
    return {
        "status": "success",
        "imported": imported,
        "updated": updated,
        "skipped": skipped,
        "total_cases": len(by_code),
    }
