# DESIGN.md — AGOS Smart Diagnostik (Workshop Diagnostic Instrument)

> **Design Read:** Reading this as: Offline-first automotive ECU, DTC & OEM wiring diagnostic workbench for Indonesian mechanics, in a precision industrial diagnostic instrument style (Dark Cockpit + Workshop Daylight dual-mode), dial **ENERGY 1 / RHYTHM 2 / MOTION 1**.

## 1. Identitas & Karakter Visual (`R-20`, `R-30`, `R-37`)
- **Produk:** AGOS Smart Diagnostik (`v2.3.1`) — fokus 3 pilar inti ([RULES.md](RULES.md) Pasal 1–5): **Diagnosis Cepat**, **Data Kasus Kemiripan (Weighted CBR)**, dan **Wiring Asli OEM & Kode DTC**.
- **Referensi Karakter:** Layar alat ukur & scanner bengkel otomotif industri (panel karbon matte, garis pemisah presisi `1px`, pembacaan angka monospasi *tabular-nums*, kontras tinggi untuk tangan bersarung tangan dan mata lelah). Bukan template SaaS AI dan bukan kloning Linear/Vercel/Stripe.
- **Motif Identitas (Identity Motif):** Pembacaan telemetri berbingkai tipis dengan angka monospasi sejajar (`tabular-nums`) untuk kode DTC (`P0302`, `C1021`), nomor pin ECU (`C37-24`), tegangan (`14.15 V`), dan persentase kemiripan CBR (`96.4%`) — seragam di Dashboard 3-Pilar, Kokpit Simulasi JB420, maupun `ewd_viewer.html`.

## 2. Dial Visual (`Part 3: Liveliness Toolkit`)
- **ENERGY: 1 (Calm & Clinical)** — Mekanik bekerja di bawah kap mesin atau kolong mobil; antarmuka wajib tenang, mudah dipindai dalam 2 detik, tanpa hiasan atau efek menyolok.
- **RHYTHM: 2 (Structured with Clear Focal Breaks)** — Setiap tab memiliki tepat **satu fokus utama**: Pencarian Kilat & Form Diagnosa pada Tab 1, Tabel Kasus Terverifikasi pada Tab 2, serta Atlas Wiring OEM & Simulator Sirkuit pada Tab 3.
- **MOTION: 1 (Tactile & Functional Only)** — Transisi respons tombol/hover `150ms` dan animasi arus sinyal **khusus** pada jalur kabel simulator aktif (mematuhi `@media (prefers-reduced-motion: reduce)`). Nol pil status berkedip (`animate-pulse`) dan nol animasi dekoratif.

## 3. Palet Warna Terverifikasi WCAG AA (`R-25`, `R-29`, `R-21`)
Maksimal **2 warna inti + 1 aksen** di luar netral, seluruh pasangan lulus uji `contrast-check.py` (≥ 4.5:1 teks normal):

| Peran Token | Dark Cockpit (Default — Kolong Mobil) | Workshop Daylight (`html.agos-light` — Bengkel Terang) | Rasio Terukur (`contrast-check.py`) | Alasan 1 Baris (`R-31`) |
|---|---|---|---|---|
| **Canvas (`--agos-bg`)** | `#0b0f17` | `#f1f5f9` | 17.51:1 / 16.30:1 dgn teks utama | Latar matte rendah silau di kolong gelap maupun cahaya matahari bengkel. |
| **Panel (`--agos-surface`)** | `#111827` | `#ffffff` | 16.19:1 / 17.85:1 dgn teks utama | Memisahkan panel instrumen dari kanvas memakai garis `1px` tanpa shadow berat. |
| **Inset/Input (`--agos-inset`)** | `#080c13` | `#f8fafc` | 17.51:1 / 7.24:1 dgn teks muted | Kolom input & pembacaan sensor tampil cekung seperti layar multimeter. |
| **Teks Sekunder / Muted** | `#cbd5e1` / `#94a3b8` | `#334155` / `#475569` | 11.95:1 / 6.92:1 (Dark) · 10.35:1 / 7.58:1 (Light) | Selalu ≥ 5.7:1 di semua kartu; `text-slate-500` dilarang pada tema gelap. |
| **Warna Inti Aksi (Primary)** | `#0369a1` (`brand-600`, hover `#075985`) + teks `#ffffff` | `#0369a1` (hover `#075985`) + teks `#ffffff` | **5.93:1 / 7.56:1 PASS** | Biru instrumen industri sebagai satu-satunya warna tombol aksi utama & tab aktif. |
| **Aksen Disengaja (Signal Amber)** | `#fbbf24` teks di panel gelap, atau `#020617` di atas `#fbbf24` | `#92400e` di atas `#fef3c7` / `#ffffff`, atau `#020617` di atas `#f59e0b` | **10.63:1 / 12.08:1** (Dark) · **6.37:1–9.39:1** (Light) | Kuning-amber khas alat ukur khusus penanda DTC, mode A+, dan peringatan teknisi. |
| **Status Terverifikasi (OK)** | `#047857` + `#ffffff` atau `#34d399` pada `#111827` | `#065f46` pada `#d1fae5` atau `#047857` pada `#ffffff` | **5.48:1 / 9.23:1** (Dark) · **6.78:1 / 5.48:1** (Light) | Khusus status kasus `TERVERIFIKASI`, spesifikasi normal, dan koneksi aman. |
| **Status Fault / Bahaya HV** | `#be123c` + `#ffffff` atau `#fda4af` pada `#4c0519` | `#9f1239` pada `#ffe4e6` atau `#be123c` pada `#ffffff` | **6.29:1 / 8.27:1** (Dark) · **6.68:1 / 6.29:1** (Light) | Khusus uji putus kabel, kesalahan kritis, dan peringatan isolasi tegangan tinggi. |

## 4. Tipografi & Ergonomi Bengkel (`R-03`, `R-06`, `R-40`)
- **Font UI (Zero-CDN & 100% Identik Web/APK/EWD):** `"Segoe UI", "Roboto", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif` — nol blocking Google Fonts, nol perbedaan tampilan antara Web Vercel dan APK Offline Android.
- **Font Data Teknis:** `"JetBrains Mono", "Cascadia Mono", "Consolas", "Roboto Mono", ui-monospace, monospace` + `font-variant-numeric: tabular-nums` untuk DTC, pin ECU, Volt, Ohm, RPM, dan KM.
- **Skala Teks & Sentuh:** Minimum ukuran teks metadata `12px` (menghapus mikro `9px–11px`), body `14px`, input mobile `16px` (anti auto-zoom), mode **A+ Teks Besar** untuk mekanik senior, dan target sentuh minimum `44×44 px` untuk semua kontrol interaktif mobile + `env(safe-area-inset-bottom)` pada bottom navigation bar.

## 5. Geometri, Elevasi, Ikon & Copywriting (`R-01`, `R-02`, `R-04`, `R-09`, `R-10`, `R-11`, `R-12`, `R-16`)
- **Skala Radius Tegas:** Panel utama `8px` (`rounded-lg`), tombol/input `6px` (`rounded-md`), tag/badge teknis `4px` (`rounded`). Tidak ada pil `rounded-full` dekoratif (kecuali indikator bulat fungsional di dalam SVG konektor).
- **Elevasi Datar:** Pemisahan panel memakai border `1px` presisi; tidak ada `shadow-xl/2xl` di kartu rutin, tidak ada blur-blob dekoratif, dan tidak ada `backdrop-blur` (header/modal memakai permukaan solid kontras tinggi agar ringan di GPU Android).
- **Ikonografi:** Menggunakan **Font Awesome 6 lokal** (`/static/css/fontawesome.min.css` & `css/fontawesome.min.css`) atau SVG teknis minimal yang bermakna langsung (stetoskop/wrench/database/microchip-pin/diagram) — **nol emoji Unicode** pada navigasi/tombol/label UI dan menghapus pengulangan `fa-bolt`/`fa-brain`.
- **Bahasa Antarmuka:** Langsung, lugas, bahasa bengkel Indonesia, tanpa *em dash* (`—`), tanpa buzzword AI (`Web Bengkel AI`, `Diagnosa Cerdas`), dan seluruh angka/versi sesuai data produksi terverifikasi (`v2.3.1`, **34 Kasus Terverifikasi**).
