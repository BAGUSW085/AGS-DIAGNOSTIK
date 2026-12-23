# AGOS Smart Diagnostik

Aplikasi diagnostik otomotif **3 Pilar Inti** (offline-first, Zero-Hallucination OEM) untuk mekanik bengkel Indonesia — deploy utama di **Vercel** dan cangkang Android **Capacitor**.

## 3 Pilar Inti

1. **Diagnosa Cepat** — Input gejala, kode DTC (termasuk multi-DTC), model kendaraan, dan KM untuk menemukan penyebab terkuat.
2. **Data Kasus Kemiripan (Weighted CBR)** — Memori kasus bengkel lokal dengan skor kemiripan terbobot serta impor/ekspor Excel (`DATA_KASUS_AGOS.xlsx`).
3. **Wiring Asli OEM & Kode DTC** — Arti DTC Bahasa Indonesia, SOP pemeriksaan, spesifikasi sensor, foto wiring diagram OEM HD, dan simulator soket *data-driven*.

> Fitur administrasi bengkel/POS berada di luar ruang lingkup produk (lihat [docs/RULES.md](docs/RULES.md) Pasal 5) dan telah dihapus.

## Struktur Proyek (Fase 1 — Branch `revolusi`)

```text
.
├─ api/                 # Entrypoint Vercel (aktif hingga migrasi statis di Fase 2)
├─ backend/             # Backend & aset web saat ini (disederhanakan di Fase 2)
├─ android_offline/     # Sumber Capacitor Android (akan jadi cangkang web di Fase 5)
├─ scripts/             # QA Gate wajib: validate_dtc_data.py
├─ docs/                # Dokumentasi proyek
│  ├─ RULES.md          # Aturan Zero-Hallucination & Scope Guardrail
│  ├─ DESIGN.md         # Sistem desain Industrial Dark Tool + OEM Service Manual
│  ├─ skripsi/          # Materi & template skripsi (tracked)
│  ├─ bisnis/           # Proposal & presentasi bisnis/PKM (tracked)
│  ├─ audits/           # Catatan audit UI/anti-slop
│  └─ archive/          # Catatan progres & prompt versi sebelumnya
├─ vercel.json          # Konfigurasi deployment Vercel
└─ README.md
```

## Validasi Wajib (QA Gate Pasal 4)

Setiap perubahan data DTC, pinout, wiring, atau UI wajib lulus:

```bash
python scripts/validate_dtc_data.py
```

## Roadmap Revolusi

- [x] **Fase 1:** Branch `revolusi`, rapikan `docs/`, hapus POS, Flutter legacy, dan konfigurasi non-Vercel.
- [ ] **Fase 2:** Web PWA statis 1 sumber di `web/` (Service Worker + `version.json` + deploy statis Vercel).
- [ ] **Fase 3:** Desain ulang tampilan & menu (bar pencarian atas + navigasi bawah 3 pilar + `theme.css`).
- [ ] **Fase 4:** Modularisasi `index.html` per pilar dan pembersihan kode ganda.
- [ ] **Fase 5:** Cangkang APK Capacitor (`server.url`) tersambung web online dengan auto-update.
- [ ] **Fase 6:** Fitur lanjutan opsional (share WhatsApp bahasa awam, foto kasus, lisensi ringan).
