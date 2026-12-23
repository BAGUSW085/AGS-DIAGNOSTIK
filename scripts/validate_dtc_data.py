#!/usr/bin/env python3
"""
AGOS Smart Diagnostik — Automated QA Gate: Validasi Data DTC, Wiring OEM & Pinout Konektor
===========================================================================================
Sesuai PRD Evaluasi DTC & Wiring v1.1 (Prompt 3 & Prompt 4 — Zero-Hallucination Policy).

Skrip ini memvalidasi seluruh 207 DTC JB420, Shared Wiring Asset Registry, Atlas Pillar 3,
UI Wiring Simulator (Web & Offline), dan paket Offline APK.

GAGAL (exit code 1) jika ditemukan:
  1. DTC dengan `wiring_ref_id` atau `oem_wiring_image` kosong/null, tidak terdaftar di
     `wiring_diagrams`, atau file gambar fisiknya tidak ada (> 0 bytes) di Web & Offline.
  2. Referensi text-only ("Lihat P0xxx" / "Sama dengan P0xxx") tanpa resolved image valid,
     atau sisa file gambar text-only lama yang masih direferensikan di kode/atlas/JSON.
  3. Ketidakcocokan antara `connector.pin_count`, `len(connector.pins)`, `len(wiring_pinout)`,
     dan konfigurasi jumlah kabel di simulator UI (`WIRING_CIRCUITS` pada `index.html`),
     atau pelanggaran kunci Opsi A (A/F Sensor-1 WAJIB 4-Pin 2x2, dilarang 6-Pin `af_6w`).
  4. Duplikasi nomor pin, nomor pin < 1, nomor pin > `pin_count`, atau pin tidak berurutan 1..N.
  5. Ketidaksinkronan antara katalog Web & Offline APK atau adanya CDN eksternal di bundle offline.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB_PWA = ROOT / "web"
WEB_STATIC = ROOT / "backend" / "app" / "static"
OFFLINE_WWW = ROOT / "android_offline" / "www"
CATALOG_PWA = WEB_PWA / "data" / "jb420_catalog.json"
CATALOG_WEB = ROOT / "backend" / "app" / "jb420_extracted_catalog.json"
CATALOG_OFFLINE = OFFLINE_WWW / "data" / "jb420_catalog.json"
ATLAS_JS = (WEB_PWA / "js" / "jb420-wiring-atlas.js") if (WEB_PWA / "js" / "jb420-wiring-atlas.js").exists() else (WEB_STATIC / "js" / "jb420-wiring-atlas.js")
PWA_INDEX = WEB_PWA / "index.html"
WEB_INDEX = WEB_STATIC / "index.html"
OFFLINE_INDEX = OFFLINE_WWW / "index.html"
DIAG_SERVICE = ROOT / "backend" / "app" / "services" / "diagnostic_service.py"
PWA_ENGINE = WEB_PWA / "js" / "engine.js"
OFFLINE_ENGINE = OFFLINE_WWW / "js" / "engine.js"

OBSOLETE_TEXT_ONLY_FILES = [
    "v1_maf_p0102_1a65.webp",
    "v1_iat_p0112_1a77.webp",
    "v1_map_p0107_1a70.webp",
    "v1_ect_p0118_1a85.webp",
    "v1_egr_p0403_1a123.webp",
]

TEXT_ONLY_REF_RE = re.compile(
    r"(?:lihat\s+(?:dtc\s+)?[PCBU]\d{4}|sama\s+dengan\s+[PCBU]\d{4}|see\s+dtc\s+[PCBU]\d{4})",
    re.IGNORECASE,
)

# Ground truth OEM kritis yang dikunci dari audit Vol 1 & Vol 2 + keputusan user (Opsi A 4-Pin A/F)
OEM_LOCKED_ASSERTIONS: dict[str, dict] = {
    "P0101": {"pin_count": 5, "layout": "1x5", "image": "img/jb420_wiring/v1_maf_p0101_1a62.webp"},
    "P0102": {"pin_count": 5, "layout": "1x5", "image": "img/jb420_wiring/v1_maf_p0101_1a62.webp"},
    "P0103": {"pin_count": 5, "layout": "1x5", "image": "img/jb420_wiring/v1_maf_p0101_1a62.webp"},
    "P0111": {"pin_count": 5, "layout": "1x5", "image": "img/jb420_wiring/v1_iat_p0111_1a74.webp"},
    "P0112": {"pin_count": 5, "layout": "1x5", "image": "img/jb420_wiring/v1_iat_p0111_1a74.webp"},
    "P0106": {"pin_count": 3, "layout": "1x3", "image": "img/jb420_wiring/v1_map_p0106_1a68.webp"},
    "P0107": {"pin_count": 3, "layout": "1x3", "image": "img/jb420_wiring/v1_map_p0106_1a68.webp"},
    "P0108": {"pin_count": 3, "layout": "1x3", "image": "img/jb420_wiring/v1_map_p0106_1a68.webp"},
    "P0116": {"pin_count": 2, "layout": "1x2", "image": "img/jb420_wiring/v1_ect_p0116_1a81.webp"},
    "P0118": {"pin_count": 2, "layout": "1x2", "image": "img/jb420_wiring/v1_ect_p0116_1a81.webp"},
    "P0030": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_af_heater_p0030_1a54.webp"},
    "P0031": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_af_heater_p0030_1a54.webp"},
    "P0032": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_af_heater_p0030_1a54.webp"},
    "P0131": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_af_p0131_1a94.webp"},
    "P0132": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_af_p0131_1a94.webp"},
    "P0133": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_af_p0131_1a94.webp"},
    "P0134": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_af_p0131_1a94.webp"},
    "P0037": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_ho2s_p0037_1a59.webp"},
    "P0137": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_ho2s2_p0137_1a97.webp"},
    "P0335": {"pin_count": 3, "layout": "1x3", "image": "img/jb420_wiring/v1_ckp_p0335_1a115.webp"},
    "P0340": {"pin_count": 3, "layout": "1x3", "image": "img/jb420_wiring/v1_cmp_p0340_1a117.webp"},
    "P0327": {"pin_count": 1, "layout": "1x1", "image": "img/jb420_wiring/v1_knock_p0327_1a113.webp"},
    "P0328": {"pin_count": 1, "layout": "1x1", "image": "img/jb420_wiring/v1_knock_p0327_1a113.webp"},
    "P0401": {"pin_count": 6, "layout": "2x3", "image": "img/jb420_wiring/v1_egr_p0401_1a120.webp"},
    "P0402": {"pin_count": 6, "layout": "2x3", "image": "img/jb420_wiring/v1_egr_p0401_1a120.webp"},
    "P0403": {"pin_count": 6, "layout": "2x3", "image": "img/jb420_wiring/v1_egr_p0401_1a120.webp"},
    "P0420": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_cat_p0420_1a125.webp"},
    "P0462": {"pin_count": 2, "layout": "1x2", "image": "img/jb420_wiring/v1_fuellevel_p0462_1a129.webp"},
    "P0504": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v1_brake_p0504_1a139.webp"},
    "P0532": {"pin_count": 3, "layout": "1x3", "image": "img/jb420_wiring/v1_acpress_p0532_1a141.webp"},
    "P0616": {"pin_count": 4, "layout": "2x2", "image": "img/jb420_wiring/v2_a1_cranking_9a39.webp"},
    "P0620": {"pin_count": 2, "layout": "1x2", "image": "img/jb420_wiring/v2_a2_pengisian_9a40.webp"},
    "P1501": {"pin_count": 3, "layout": "1x3", "image": "img/jb420_wiring/v1_eld_p1501_1a154.webp"},
    "P2122": {"pin_count": 6, "layout": "1x6", "image": "img/jb420_wiring/v1_app_p2122_1a181.webp"},
    "P2138": {"pin_count": 6, "layout": "1x6", "image": "img/jb420_wiring/v1_app_p2122_1a181.webp"},
}


def parse_ui_wiring_circuit_wire_counts(html_text: str) -> dict[str, int]:
    """Parse jumlah `wires: [...]` untuk setiap key di objek `WIRING_CIRCUITS` pada `index.html`."""
    m_start = re.search(r"const\s+WIRING_CIRCUITS\s*=\s*\{", html_text)
    if not m_start:
        return {}
    m_end = re.search(r"\n\s*let\s+dynamicAutoCircuit\s*=", html_text[m_start.start():])
    if not m_end:
        return {}
    block = html_text[m_start.start(): m_start.start() + m_end.start()]
    counts: dict[str, int] = {}

    # coil_4w dibuat lewat buildOemCoilCircuit('suzuki_jb420_builtin', 1) -> 3 pin COP J20A
    if "coil_4w: buildOemCoilCircuit('suzuki_jb420_builtin'" in block:
        counts["coil_4w"] = 3

    key_pattern = re.compile(r"^\s{6}([a-z0-9_]+):\s*\{", re.MULTILINE)
    matches = list(key_pattern.finditer(block))
    for i, km in enumerate(matches):
        key = km.group(1)
        seg_end = matches[i + 1].start() if i + 1 < len(matches) else len(block)
        seg = block[km.start():seg_end]
        wm = re.search(r"wires:\s*\[([\s\S]*?)\],\s*\n\s*steps:", seg)
        if wm:
            wire_objs = re.findall(r"\{\s*sourceType:", wm.group(1))
            counts[key] = len(wire_objs)
    return counts


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    primary_catalog = CATALOG_PWA if CATALOG_PWA.exists() else CATALOG_WEB
    if not primary_catalog.exists():
        print(f"[FATAL] Catalog tidak ditemukan: {primary_catalog}")
        return 1

    data = json.loads(primary_catalog.read_text(encoding="utf-8"))
    catalog = data.get("dtc_catalog", [])
    registry = data.get("wiring_diagrams", {})

    held = 0
    for path in (CATALOG_WEB, CATALOG_OFFLINE, CATALOG_WEB.parent / "db" / CATALOG_WEB.name):
        if json.loads(path.read_text(encoding="utf-8")) != data:
            errors.append(f"Katalog berbeda {path}")
    if data.get("module_pinouts", {}).get("ABS_E03"):
        errors.append("ABS E03 masih terbuka")
    for target in (WEB_PWA, OFFLINE_WWW):
        embedded = json.loads((target/"js/embedded-data.js").read_text(encoding="utf-8").split("=",1)[1].strip().rstrip(";"))
        for name in ("jb420_catalog","historical_cases","wiring_diagrams","dtc_codes"):
            if embedded[name] != json.loads((target/f"data/{name}.json").read_text(encoding="utf-8")):
                errors.append(f"Data tertanam berbeda {target}/{name}")
            if "E03-01" in str(embedded[name]):
                errors.append(f"Konflik E03-01 belum diisolasi {target}/{name}")
        samples = embedded["historical_cases"]
        if len(samples)!=(0 if target==OFFLINE_WWW else 34) or any(c.get("verification_status")!="SIMULATION" for c in samples):
            errors.append(f"Status simulasi tidak sesuai {target}")
    if json.loads((CATALOG_WEB.parent/"db/simulation.json").read_text(encoding="utf-8"))!=json.loads((WEB_PWA/"data/historical_cases.json").read_text(encoding="utf-8")):
        errors.append("Daftar simulasi backend dan web berbeda")
    for target in (WEB_PWA,OFFLINE_WWW,WEB_STATIC):
        html = (target/"index.html").read_text(encoding="utf-8")
        for file in ("js/pilot.js","css/pilot.css","js/pustaka.js","css/pustaka.css","js/pdfjs-local.js"):
            # PDF.js dimuat oleh pustaka ketika pengguna memilih impor.
            loader = (target/"js/pustaka.js").read_text(encoding="utf-8") if file=="js/pdfjs-local.js" else html
            if loader.count(file) != 1 or (target/file).read_bytes() != (WEB_PWA/file).read_bytes():
                errors.append(f"Aset antarmuka berbeda {target}/{file}")
    files = [target/name for target in (WEB_PWA, OFFLINE_WWW, WEB_STATIC)
             for name in ("index.html","js/jb420-cockpit-ui.js","js/jb420-wiring-atlas.js")]
    files += [target/"js/manual-search.js" for target in (WEB_PWA, OFFLINE_WWW)]
    files += [ROOT/"backend/app/services/diagnostic_service.py", ROOT/"backend/app/services/manual_wiring_service.py",
              ROOT/"backend/tools/enrich_jb420_dtc_profiles.py"]
    for file in files:
        if re.search(r"\bE03-\d+",file.read_text(encoding="utf-8")):
            errors.append(f"Nomor terminal ABS belum dikarantina di {file}")
    if len(catalog)!=207:
        errors.append("Jumlah entri katalog JB420 berubah dari 207")
    if not catalog:
        errors.append("dtc_catalog kosong!")
    if not registry:
        errors.append("wiring_diagrams (Shared Wiring Asset Registry) kosong!")

    primary_index = PWA_INDEX if PWA_INDEX.exists() else WEB_INDEX
    web_html = primary_index.read_text(encoding="utf-8") if primary_index.exists() else ""
    ui_wire_counts = parse_ui_wiring_circuit_wire_counts(web_html)
    if not ui_wire_counts:
        errors.append(f"Gagal mem-parsing WIRING_CIRCUITS dari {primary_index}!")

    # ── CHECK 1 & 2 & 3 & 4: AUDIT SELURUH 207 DTC ─────────────────────────────
    seen_codes: set[str] = set()
    by_code: dict[str, dict] = {}
    for entry in catalog:
        code = str(entry.get("code", "")).upper().strip()
        if not code:
            errors.append("Ada entri DTC tanpa kode!")
            continue
        if code in seen_codes:
            errors.append(f"[{code}] Kode DTC duplikat di katalog!")
        seen_codes.add(code)
        by_code[code] = entry

        # 1. Shared Wiring Reference & Physical Asset Check
        ref_id = entry.get("wiring_ref_id")
        img_path = entry.get("oem_wiring_image")
        if not ref_id or not isinstance(ref_id, str):
            errors.append(f"[{code}] wiring_ref_id kosong/null!")
        elif ref_id not in registry:
            errors.append(f"[{code}] wiring_ref_id '{ref_id}' tidak terdaftar di wiring_diagrams!")

        if not img_path or not isinstance(img_path, str):
            errors.append(f"[{code}] oem_wiring_image kosong/null!")
        else:
            if any(obs in img_path for obs in OBSOLETE_TEXT_ONLY_FILES):
                errors.append(f"[{code}] oem_wiring_image masih menunjuk ke halaman text-only lama: {img_path}")
            pwa_file = WEB_PWA / img_path
            web_file = WEB_STATIC / img_path
            off_file = OFFLINE_WWW / img_path
            if WEB_PWA.exists() and (not pwa_file.exists() or pwa_file.stat().st_size == 0):
                errors.append(f"[{code}] File gambar PWA (web/) tidak ditemukan/kosong: {pwa_file}")
            if WEB_STATIC.exists() and (not web_file.exists() or web_file.stat().st_size == 0):
                errors.append(f"[{code}] File gambar Web legacy tidak ditemukan/kosong: {web_file}")
            if OFFLINE_WWW.exists() and (not off_file.exists() or off_file.stat().st_size == 0):
                errors.append(f"[{code}] File gambar Offline tidak ditemukan/kosong: {off_file}")

        # 2. Text-Only Reference Check tanpa gambar valid
        cross_note = str(entry.get("wiring_cross_ref_note") or "")
        if TEXT_ONLY_REF_RE.search(cross_note) and not img_path:
            errors.append(f"[{code}] Hanya berisi teks referensi '{cross_note}' tanpa oem_wiring_image valid!")

        # 3 & 4. Connector Pin Count, Pin Number Uniqueness, Range & UI Parity
        conn = entry.get("connector")
        pinouts = entry.get("wiring_pinout") or []
        if entry.get("verification_status") != "UNVERIFIED":
            errors.append(f"[{code}] Status OEM belum disetujui untuk versi uji")
        if entry.get("sim_circuit_key") == "dynamic" or code.startswith("C10") or code in ("U1073","U1100") or entry.get("review_required") == "ABS_E03":
            held += 1
            if conn is not None or pinouts or entry.get("review_required") not in ("ABS_E03","PARTIAL_WIRING"):
                errors.append(f"[{code}] Konektor parsial atau ABS belum diisolasi")
            if entry.get("review_required")=="ABS_E03" and (entry.get("standard_specs") or entry.get("idle_standards")):
                errors.append(f"[{code}] Standar ABS belum diisolasi")
        elif not isinstance(conn, dict):
            errors.append(f"[{code}] Field 'connector' (Single Source of Truth) tidak ada!")
        else:
            pcount = conn.get("pin_count")
            pins = conn.get("pins")
            layout = str(conn.get("layout") or "")
            if not isinstance(pcount, int) or pcount < 1 or pcount > 8:
                errors.append(f"[{code}] connector.pin_count tidak valid: {pcount!r}")
            elif not isinstance(pins, list) or len(pins) != pcount:
                errors.append(f"[{code}] Mismatch connector.pin_count ({pcount}) vs len(connector.pins) ({len(pins) if isinstance(pins, list) else 'N/A'})!")
            else:
                pin_nums: list[int] = []
                for idx, p in enumerate(pins):
                    pnum = p.get("pin") if isinstance(p, dict) else None
                    if not isinstance(pnum, int):
                        errors.append(f"[{code}] connector.pins[{idx}].pin bukan integer: {pnum!r}")
                    else:
                        if pnum < 1 or pnum > pcount:
                            errors.append(f"[{code}] Nomor pin di luar rentang 1..{pcount}: pin={pnum}")
                        pin_nums.append(pnum)
                if len(set(pin_nums)) != len(pin_nums):
                    errors.append(f"[{code}] Duplikasi nomor pin terdeteksi pada connector.pins: {pin_nums}")
                elif set(pin_nums) != set(range(1, pcount + 1)):
                    errors.append(f"[{code}] Nomor pin tidak lengkap 1..{pcount}: {sorted(pin_nums)}")

            if len(pinouts) != pcount:
                errors.append(f"[{code}] Mismatch len(wiring_pinout) ({len(pinouts)}) vs connector.pin_count ({pcount})!")

            for wp in pinouts:
                if "Konektor Sirkuit" in str(wp.get("pin", "")):
                    errors.append(f"[{code}] Placeholder generik 'Konektor Sirkuit' masih ditemukan di wiring_pinout!")

            # Parity dengan WIRING_CIRCUITS di index.html
            sim_key = str(entry.get("sim_circuit_key") or "")
            if sim_key and sim_key != "dynamic":
                if sim_key not in ui_wire_counts:
                    errors.append(f"[{code}] sim_circuit_key '{sim_key}' tidak ditemukan di WIRING_CIRCUITS (index.html)!")
                elif ui_wire_counts[sim_key] != pcount:
                    errors.append(
                        f"[{code}] Mismatch UI WIRING_CIRCUITS['{sim_key}'] ({ui_wire_counts[sim_key]} wires) "
                        f"vs connector.pin_count ({pcount})!"
                    )

            if not re.match(r"^[12]x[1-8]$", layout):
                errors.append(f"[{code}] connector.layout tidak valid: '{layout}'")

    # ── CHECK 5: VERIFIKASI KUNCI OEM GROUND TRUTH & OPSI A (4-PIN A/F) ────────
    for code, expected in OEM_LOCKED_ASSERTIONS.items():
        ent = by_code.get(code)
        if not ent:
            errors.append(f"[OEM LOCK] DTC wajib {code} hilang dari katalog!")
            continue
        conn = ent.get("connector") or {}
        if conn.get("pin_count") != expected["pin_count"]:
            errors.append(f"[OEM LOCK {code}] pin_count={conn.get('pin_count')} != wajib {expected['pin_count']}!")
        if conn.get("layout") != expected["layout"]:
            errors.append(f"[OEM LOCK {code}] layout={conn.get('layout')} != wajib {expected['layout']}!")
        if ent.get("oem_wiring_image") != expected["image"]:
            errors.append(f"[OEM LOCK {code}] oem_wiring_image={ent.get('oem_wiring_image')} != wajib {expected['image']}!")

    # Cek khusus ECT tidak boleh lagi punya typo C37-56
    for ect_c in ("P0116", "P0117", "P0118"):
        ent = by_code.get(ect_c) or {}
        blob = json.dumps(ent, ensure_ascii=False)
        if "C37-56" in blob:
            errors.append(f"[OEM LOCK {ect_c}] Typo C37-56 (pin Knock!) masih ada di entri ECT — wajib C37-24!")

    # ── CHECK 6: ZERO 6-PIN A/F HALLUCINATION (`af_6w`) & ZERO OBSOLETE FILES ──
    scan_targets = [
        ("index.html (PWA web/)", PWA_INDEX),
        ("engine.js (PWA web/)", PWA_ENGINE),
        ("jb420_catalog.json (PWA web/)", CATALOG_PWA),
        ("index.html (Web legacy)", WEB_INDEX),
        ("index.html (Offline)", OFFLINE_INDEX),
        ("jb420-wiring-atlas.js", ATLAS_JS),
        ("diagnostic_service.py", DIAG_SERVICE),
        ("engine.js (Offline)", OFFLINE_ENGINE),
        ("jb420_extracted_catalog.json", CATALOG_WEB),
    ]
    for label, fpath in scan_targets:
        if not fpath.exists():
            continue
        txt = fpath.read_text(encoding="utf-8")
        if "af_6w" in txt:
            errors.append(f"[OPSI A VIOLATION] Identifier 'af_6w' masih ditemukan di {label}!")
        if re.search(r"6-Pin\s*(?:Wideband|Soket\s*A/F|JB420)|6-Kabel\s*A/F|A/F\s*\(6-Kabel", txt, re.IGNORECASE):
            errors.append(f"[OPSI A VIOLATION] Teks asumsi A/F 6-Pin masih ditemukan di {label}!")
        for obs in OBSOLETE_TEXT_ONLY_FILES:
            if obs in txt:
                errors.append(f"[TEXT-ONLY ASSET] Referensi file text-only lama '{obs}' masih ada di {label}!")

    # Pastikan 5 file text-only lama juga sudah terhapus fisik dari disk
    for folder_lbl, base_dir in [
        ("PWA web/", WEB_PWA / "img" / "jb420_wiring"),
        ("Web legacy", WEB_STATIC / "img" / "jb420_wiring"),
        ("Offline", OFFLINE_WWW / "img" / "jb420_wiring"),
    ]:
        for obs in OBSOLETE_TEXT_ONLY_FILES:
            if (base_dir / obs).exists():
                errors.append(f"[CLEANUP] File text-only lama masih ada di {folder_lbl}: {base_dir / obs}")

    # ── CHECK 7: AUDIT SEMUA FOTO DI `jb420-wiring-atlas.js` ───────────────────
    if ATLAS_JS.exists():
        atlas_txt = ATLAS_JS.read_text(encoding="utf-8")
        atlas_imgs = re.findall(r"img:\s*'([^']+)'", atlas_txt)
        if not atlas_imgs:
            errors.append("Tidak ditemukan daftar gambar pada jb420-wiring-atlas.js!")
        for rel in atlas_imgs:
            pf = WEB_PWA / rel
            wf = WEB_STATIC / rel
            of = OFFLINE_WWW / rel
            if WEB_PWA.exists() and (not pf.exists() or pf.stat().st_size == 0):
                errors.append(f"[ATLAS] Foto PWA (web/) hilang/kosong: {rel}")
            if WEB_STATIC.exists() and (not wf.exists() or wf.stat().st_size == 0):
                errors.append(f"[ATLAS] Foto Web legacy hilang/kosong: {rel}")
            if OFFLINE_WWW.exists() and (not of.exists() or of.stat().st_size == 0):
                errors.append(f"[ATLAS] Foto Offline hilang/kosong: {rel}")
        # Cek typo ECT di Atlas
        ect_block_m = re.search(r"id:\s*'gv_ect'[\s\S]*?id:\s*'gv_af_ho2s'", atlas_txt)
        if ect_block_m and "C37-56" in ect_block_m.group(0):
            errors.append("[ATLAS gv_ect] Typo pin C37-56 masih ada di jb420-wiring-atlas.js (wajib C37-24)!")

    # ── CHECK 8: PARITAS PWA WEB, ZERO-CDN, SERVICE WORKER & AUTO-UPDATER ──────
    if WEB_PWA.exists():
        # Zero-CDN di web/index.html & web/ewd_viewer.html
        for pwa_html_file in (PWA_INDEX, WEB_PWA / "ewd_viewer.html"):
            if pwa_html_file.exists():
                p_txt = pwa_html_file.read_text(encoding="utf-8")
                for forbidden in ("cdn.tailwindcss.com", "cdnjs.cloudflare.com", "fonts.googleapis.com", "api.qrserver.com"):
                    if forbidden in p_txt:
                        errors.append(f"[PWA ZERO-CDN] URL CDN eksternal terdeteksi di {pwa_html_file.name}: {forbidden}")

        # Validasi manifest.json, version.json, sw.js, updater.js sinkron 100%
        manifest_path = WEB_PWA / "manifest.json"
        version_path = WEB_PWA / "version.json"
        sw_path = WEB_PWA / "sw.js"
        updater_path = WEB_PWA / "js" / "updater.js"
        for req_file in (manifest_path, version_path, sw_path, updater_path):
            if not req_file.exists() or req_file.stat().st_size == 0:
                errors.append(f"[PWA] Berkas wajib tidak ditemukan/kosong: {req_file}")

        if manifest_path.exists():
            try:
                json.loads(manifest_path.read_text(encoding="utf-8"))
            except Exception as exc:
                errors.append(f"[PWA] web/manifest.json bukan JSON valid: {exc}")

        if version_path.exists() and sw_path.exists() and updater_path.exists():
            ver_obj = json.loads(version_path.read_text(encoding="utf-8"))
            ver_str = str(ver_obj.get("version") or "").strip()
            cache_str = str(ver_obj.get("cache_name") or "").strip()
            sw_txt = sw_path.read_text(encoding="utf-8")
            upd_txt = updater_path.read_text(encoding="utf-8")

            m_cache = re.search(r"const\s+CACHE_NAME\s*=\s*['\"]([^'\"]+)['\"]", sw_txt)
            if not m_cache or m_cache.group(1) != cache_str:
                errors.append(
                    f"[PWA VERSION] CACHE_NAME di web/sw.js ({m_cache.group(1) if m_cache else 'N/A'}) "
                    f"!= cache_name di web/version.json ({cache_str})!"
                )
            m_ver = re.search(r"const\s+APP_VERSION\s*=\s*['\"]([^'\"]+)['\"]", upd_txt)
            if not m_ver or m_ver.group(1) != ver_str:
                errors.append(
                    f"[PWA VERSION] APP_VERSION di web/js/updater.js ({m_ver.group(1) if m_ver else 'N/A'}) "
                    f"!= version di web/version.json ({ver_str})!"
                )

            # Pastikan seluruh path precache di CORE_ASSETS & WARM_ASSETS ada fisiknya di web/
            blocks = re.findall(r"const (?:CORE_ASSETS|WARM_ASSETS) = \[(.*?)\];", sw_txt, re.S)
            if len(blocks) != 2:
                errors.append("Daftar CORE_ASSETS atau WARM_ASSETS tidak ditemukan.")
            sw_paths = re.findall(r"'(/[^']+)'", "\n".join(blocks))
            local = WEB_PWA / "manual-lokal"
            if local.exists():
                for name in ("vol1.pdf","vol2.pdf","indeks.js"):
                    if not (local/name).is_file():
                        errors.append(f"Salinan privat tidak lengkap: {name}")
            checked_sw_assets = 0
            for sp in sw_paths:
                if sp in ("/", "/wiring-viewer", "/version.json"):
                    continue
                if sp.startswith("/api/"):
                    continue
                asset_file = WEB_PWA / sp.lstrip("/")
                if not asset_file.exists() or asset_file.stat().st_size == 0:
                    errors.append(f"[PWA SW ASSET] Path precache di web/sw.js tidak ditemukan di web/: {sp}")
                checked_sw_assets += 1
            if checked_sw_assets < 80:
                errors.append(f"[PWA SW ASSET] Jumlah aset precache di web/sw.js terlalu sedikit ({checked_sw_assets})!")

    if CATALOG_OFFLINE.exists():
        off_data = json.loads(CATALOG_OFFLINE.read_text(encoding="utf-8"))
        if len(off_data.get("dtc_catalog", [])) != len(catalog):
            errors.append(
                f"[OFFLINE PARITY] Jumlah DTC offline ({len(off_data.get('dtc_catalog', []))}) != web ({len(catalog)})!"
            )
        if len(off_data.get("wiring_diagrams", {})) != len(registry):
            errors.append(
                f"[OFFLINE PARITY] Jumlah wiring_diagrams offline ({len(off_data.get('wiring_diagrams', {}))}) != web ({len(registry)})!"
            )
        off_p0030 = next((d for d in off_data.get("dtc_catalog", []) if d.get("code") == "P0030"), None)
        if not off_p0030 or (off_p0030.get("connector") or {}).get("pin_count") != 4:
            errors.append("[OFFLINE PARITY] P0030 di android_offline/www/data/jb420_catalog.json belum 4-pin!")
    else:
        errors.append(f"[OFFLINE PARITY] File katalog offline tidak ditemukan: {CATALOG_OFFLINE}")

    if OFFLINE_INDEX.exists():
        off_html = OFFLINE_INDEX.read_text(encoding="utf-8")
        for forbidden in ("cdn.tailwindcss.com", "cdnjs.cloudflare.com", "fonts.googleapis.com", "api.qrserver.com"):
            if forbidden in off_html:
                errors.append(f"[OFFLINE ZERO-CDN] URL CDN eksternal terdeteksi di offline index.html: {forbidden}")

    # ── RINGKASAN LAPORAN QA GATE ──────────────────────────────────────────────
    print("=" * 72)
    print("  AGOS SMART DIAGNOSTIK — AUTOMATED DTC & WIRING OEM QA GATE REPORT")
    print("=" * 72)
    print(f"  Total DTC Diaudit          : {len(catalog)}")
    print(f"  Shared Wiring Assets       : {len(registry)}")
    print(f"  UI WIRING_CIRCUITS Parsed  : {len(ui_wire_counts)} sirkuit")
    print(f"  Aturan struktur lama       : {len(OEM_LOCKED_ASSERTIONS)} DTC kritis (termasuk P0101, P0030 4-Pin, P0106)")
    print(f"  Total Warnings             : {len(warnings)}")
    print(f"  Total Errors               : {len(errors)}")
    print("-" * 72)

    for w in warnings:
        print(f"  [WARN]  {w}")

    if errors:
        for e in errors:
            print(f"  [FAIL]  {e}")
        print("=" * 72)
        print("  STATUS QA GATE: GAGAL (EXIT CODE 1)")
        print("=" * 72)
        return 1

    print("  [PASS]  100% DTC memiliki wiring_ref_id & file gambar OEM HD fisik (Web + Offline).")
    print("  [PASS]  0 referensi text-only tanpa gambar & 0 file text-only usang tersisa.")
    print(f"  [PASS]  {held} konektor ditahan. Struktur {len(catalog)-held} sisanya diperiksa. Belum validasi OEM.")
    print("  [PASS]  0 duplikasi pin & 0 nomor pin di luar rentang 1..pin_count.")
    print("  [PASS]  Opsi A A/F Sensor-1 4-Pin (2x2) terkunci ketat (0 sisa af_6w / 6-pin).")
    print("  [PASS]  Paritas katalog Web ↔ Offline APK 100% identik & Zero-CDN terverifikasi.")
    print("=" * 72)
    print("  STATUS PEMERIKSAAN STRUKTUR LULUS (EXIT CODE 0)")
    print("=" * 72)
    return 0


if __name__ == "__main__":
    sys.exit(main())
