# DESIGN.md — AGOS Smart Diagnostik (Perpaduan Industrial Dark Tool + OEM Service Manual Modern)

> **Design Read:** Reading this as: Offline-first automotive ECU, DTC & OEM wiring diagnostic workbench for Indonesian workshop mechanics, combining **Industrial Dark Tool** (matte carbon bench instrument + Signal Amber + green LED digital meter) as Dark default with **OEM Service Manual Modern** (warm ivory factory repair book + double-ruled editorial header + OEM Teal tables + yellow technician notes) as Light toggle, dial **ENERGY 1 / RHYTHM 3 / MOTION 1**.

## 1. Identitas & Karakter Visual (`R-20`, `R-30`, `R-37`)
- **Produk:** AGOS Smart Diagnostik (`v2.3.1`) — fokus 3 pilar inti ([RULES.md](RULES.md) Pasal 1–5): **Diagnosis Cepat**, **Data Kasus Kemiripan (Weighted CBR)**, dan **Wiring Asli OEM & Kode DTC**.
- **Perpaduan Konsep Pilihan Pengguna (Konsep 1 + Konsep 3):**
  1. **Mode Gelap Default — Industrial Dark Tool (Konsep 1):** Terinspirasi scanner Snap-on & multimeter Fluke. Kanvas karbon matte `#0c1017`, panel `#151b26`, layar ukur cekung `#080b10`, tombol aksi tunggal **Signal Amber (`#f59e0b`)** bertinta gelap `#0c1017`, dan angka telemetri LED hijau (`#4ade80`).
  2. **Mode Terang — OEM Service Manual Modern (Konsep 3, `html.agos-light`):** Terinspirasi buku pedoman reparasi pabrik Suzuki / Toyota TIS modern. Kertas hangat **Warm Ivory (`#f7f4ec`)**, lembaran `#fffdf8`, garis ganda hitam `#1c1917` di header & tabel spesifikasi, aksen **Teal OEM (`#0f766e`)**, cap stempel `TERVERIFIKASI OEM` (`#ccfbf1` / `#115e59`), dan pita catatan teknisi kuning (`#fef08a` / `#713f12`).
- **Motif Identitas Bersama (Identity Motif):** Kode indeks teknis (`SEC 1A · JB420-J20A`), angka ukur monospasi sejajar (`tabular-nums`), sudut presisi tajam (`4px–6px`), dan garis batas `1px` tanpa efek shadow/blur dekoratif.

## 2. Dial Visual (`Part 3: Liveliness Toolkit`)
- **ENERGY: 1 (Calm & Clinical)** — Tenang, tegas, anti-silau; mekanik memindai DTC, pin ECU, dan tegangan dalam hitungan detik.
- **RHYTHM: 3 (Editorial Bench Structure)** — Variasi komposisi nyata antara strip pencarian kilat, panel input 7:5, header hasil diagnosis bergaris kiri tebal + layar meter digital, tabel spesifikasi pinout OEM, dan kanvas wiring interaktif.
- **MOTION: 1 (Tactile & Functional Only)** — Transisi `150ms` untuk tombol & animasi arus kabel khusus pada simulator aktif (mematuhi `@media (prefers-reduced-motion: reduce)`). Nol pil berkedip (`animate-pulse`) dan nol animasi dekoratif.

## 3. Palet Warna Terverifikasi WCAG AA (`R-25`, `R-29`, `R-21`)
Seluruh 17 pasangan inti telah diuji langsung via `contrast-check.py` (0 FAIL, rasio 4.98:1 hingga 17.31:1):

| Peran Token | Mode Gelap: Industrial Dark Tool (Konsep 1) | Mode Terang: OEM Service Manual (Konsep 3) | Rasio Terukur (`contrast-check.py`) | Alasan 1 Baris (`R-31`) |
|---|---|---|---|---|
| **Canvas (`--agos-bg`)** | `#0c1017` (Matte Carbon) | `#f7f4ec` (Warm Ivory Paper) | **17.31:1** (Dark) · **15.91:1** (Light) | Anti-silau di kolong mobil (Dark) dan nyaman seperti kertas manual cetak di bengkel terang (Light). |
| **Panel (`--agos-surface`)** | `#151b26` · border `#293548` | `#fffdf8` · border `#d6d3cb` (header `#1c1917`) | **15.68:1** (Dark) · **17.20:1** (Light) | Memisahkan modul instrumen dengan garis cetak presisi `1px` tanpa shadow melayang. |
| **Inset / Meter (`--agos-inset`)** | `#080b10` | `#f0ece1` | **11.80:1** (Dark) · **14.82:1** (Light) | Menonjolkan kolom input, pita indeks bab, dan layar digital multimeter. |
| **Aksi Utama (Primary CTA)** | `#f59e0b` (hover `#fbbf24`) + tinta `#0c1017` | `#0f766e` (hover `#115e59`) + tinta `#ffffff` | **8.87:1 / 11.41:1** (Dark) · **5.47:1 / 7.58:1** (Light) | Signal Amber khas instrumen bengkel di Dark; Teal OEM berwibawa di Mode Manual Terang. |
| **Highlight & Teks Aksen** | `#fbbf24` (Signal Amber) | `#0f766e` (OEM Teal) | **10.34:1** (Dark) · **5.38:1** (Light) | Menandai nomor pin, kode DTC aktif, dan navigasi sekunder tanpa warna pelangi. |
| **Pembacaan Meter / Terverifikasi** | `#4ade80` pada `#080b10` (LED Green) | `#115e59` pada `#ccfbf1` (Stempel OEM) | **11.31:1** (Dark) · **6.73:1** (Light) | Angka ukur & status `TERVERIFIKASI OEM` langsung terbaca dari jarak lengan mekanik. |
| **Catatan Teknisi / Peringatan** | `#fbbf24` pada `#292211` border `#f59e0b` | `#713f12` pada `#fef08a` border kiri `#713f12` | **10.34:1** (Dark) · **7.45:1** (Light) | Gaya kotak catatan kuning buku pedoman pabrik untuk peringatan keselamatan Ohm/HV. |
| **Status Fault / Bahaya HV** | `#fda4af` pada `#4c0519` | `#991b1b` pada `#fee2e2` | **8.27:1** (Dark) · **6.80:1** (Light) | Khusus uji putus kabel, nilai OL, dan isolasi tegangan tinggi berbahaya. |

## 4. Tipografi, Geometri & Ergonomi Bengkel (`R-03`, `R-06`, `R-11`, `R-39`, `R-40`)
- **Tipografi Zero-CDN:** `"Segoe UI", Roboto, -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif` + monospasi `tabular-nums` (`Consolas`, `"Roboto Mono"`, `ui-monospace`) untuk seluruh DTC, pin ECU, Volt, Ohm, RPM, KM, dan skor CBR.
- **Geometri Presisi:** Panel `6px` (`rounded-lg`), tombol & input `4px` (`rounded-md`), tag indeks `3px` (`rounded`). Nol `rounded-full` dekoratif, nol `backdrop-blur`, nol `shadow-xl/2xl` kartu, nol emoji Unicode, dan nol em dash (`—`).
- **Ergonomi Bengkel:** Target sentuh mobile ≥ `44×44 px`, ukuran teks minimum `12px`, mode **A+ Teks Besar**, `env(safe-area-inset-bottom)`, navigasi keyboard `:focus-visible` + `Escape`, dan 100% Zero-CDN identik di Web Vercel & APK Offline.
