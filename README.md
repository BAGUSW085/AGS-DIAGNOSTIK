# AGOS Smart Diagnostik

Aplikasi diagnostik otomotif **3 Pilar Inti** (offline-first, Zero-Hallucination OEM) untuk mekanik bengkel Indonesia — deploy utama di **Vercel** dan cangkang Android **Capacitor**.

## 3 Pilar Inti

1. **Diagnosa Cepat** — Input gejala, kode DTC (termasuk multi-DTC), model kendaraan, dan KM untuk menemukan penyebab terkuat.
2. **Data Kasus Kemiripan (Weighted CBR)** — Memori kasus bengkel lokal dengan skor kemiripan terbobot serta impor/ekspor Excel (`DATA_KASUS_AGOS.xlsx`).
3. **Wiring Asli OEM & Kode DTC** — Arti DTC Bahasa Indonesia, SOP pemeriksaan, spesifikasi sensor, foto wiring diagram OEM HD, dan simulator soket *data-driven*.

> Fitur administrasi bengkel/POS berada di luar ruang lingkup produk (lihat [docs/RULES.md](docs/RULES.md) Pasal 5) dan telah dihapus.

## Struktur Proyek (Fase 2 — Branch `revolusi`)

```text
.
├─ web/                 # SATU-SATUNYA sumber aplikasi PWA statis (Vercel + APK Capacitor)
│  ├─ index.html        # Aplikasi 3 Pilar (Zero-Backend, Zero-CDN)
│  ├─ ewd_viewer.html   # Wiring Viewer alur sinyal & BYOD lokal
│  ├─ manifest.json     # Web App Manifest (3 Pilar shortcuts)
│  ├─ sw.js             # Service Worker cache offline penuh (app shell + 61 foto OEM + 7 packs)
│  ├─ version.json      # Penanda versi untuk auto-update tanpa ribet
│  ├─ css/ & webfonts/  # Tailwind compiled + Font Awesome lokal
│  ├─ js/               # Mesin diagnosa CBR, manual search, multi-model, updater.js
│  ├─ data/             # Katalog OEM & 7 paket manual multi-model
│  └─ img/jb420_wiring/ # 61 foto HD wiring asli OEM (WebP)
├─ android_offline/     # Persiapan cangkang APK Capacitor (disambungkan ke web di Fase 5)
├─ backend/ & api/      # Referensi legacy (diabaikan Vercel, dibersihkan setelah Fase 4)
├─ scripts/             # QA Gate wajib: validate_dtc_data.py
├─ docs/                # RULES.md, DESIGN.md, skripsi, bisnis, audits, archive
├─ vercel.json          # Deploy statis murni ke Vercel dari folder `web/`
└─ README.md
```

## Cara Menjalankan Lokal & Validasi Wajib

Jalankan web statis secara lokal tanpa Python backend:

```bash
python -m http.server 8080 --directory web
```

Validasi wajib sebelum commit/deploy (QA Gate Pasal 4):

```bash
python scripts/validate_dtc_data.py
```

## Roadmap Revolusi

- [x] **Fase 1:** Branch `revolusi`, rapikan `docs/`, hapus POS, Flutter legacy, dan konfigurasi non-Vercel.
- [x] **Fase 2:** Web PWA statis 1 sumber di `web/` (Service Worker + `version.json` + banner auto-update + deploy statis Vercel).
- [x] **Fase 3:** Desain ulang tampilan & menu (bar pencarian atas Multi-DTC + riwayat, navigasi bawah 3 pilar / rail kiri tablet, `theme.css`, dan Pengaturan terpusat).
- [ ] **Fase 4:** Modularisasi `index.html` per pilar dan pembersihan kode ganda/legacy.
- [ ] **Fase 5:** Cangkang APK Capacitor (`server.url`) tersambung web online dengan auto-update.
- [ ] **Fase 6:** Fitur lanjutan opsional (share WhatsApp bahasa awam, foto kasus, lisensi ringan).
