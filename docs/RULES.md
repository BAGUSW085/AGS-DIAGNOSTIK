# ATURAN WAJIB PROYEK DIAGNOSA DTC & WIRING OEM (ZERO-HALLUCINATION)

Dokumen ini adalah aturan permanen proyek **AGOS Smart Diagnostik (Suzuki Grand Vitara JB420 / Multi-Model)** yang wajib dipatuhi oleh seluruh pengembang dan asisten AI pada setiap perubahan data DTC, pinout ECM, diagram wiring, maupun simulator soket.

---

## 1. SINGLE SOURCE OF TRUTH (REPAIR MANUAL OEM)

- **Dilarang keras menebak** jumlah pin soket, tata letak pin (`layout`), warna kabel, sumber relay/sekring, atau fungsi terminal dari pengetahuan umum/internet.
  - A/F depan C36 memiliki 8 posisi (2×4, 9A-92). Hanya 6 jalur ditunjukkan pada 9A-43. G20 memiliki 16 posisi (9A-96). Pasangan CAN tidak mewakili seluruh konektor. Posisi yang tidak dicakup diagram diberi unmapped dan tidak boleh diberi kabel atau titik ukur.
- Semua data konektor (`connector.connector_code`, `connector.pin_count`, `connector.layout`, `connector.pins[]`) **wajib berasal dari Repair Manual OEM** kendaraan target yang tersimpan di direktori referensi proyek (`manual repair suzuki grand vitara 2012.pdf` Vol 1 & `grand vitara 2.pdf` Vol 2, atau manual OEM resmi model target lain).
- Tabel `wiring_pinout` wajib diturunkan langsung dari `connector.pins[]` sebagai satu sumber kebenaran (*Single Source of Truth*) agar tidak pernah terjadi ketidaksinkronan antara tabel pinout, gambar skematik, dan penampang fisik soket.

---

## 2. SHARED WIRING INHERITANCE (ANTI TEXT-ONLY CROSS-REFERENCE)

- Jika suatu kode DTC pada buku manual merujuk ke halaman kode DTC induk lain (misal: `P0102` → lihat `P0101` Hal. `1A-62`, `P0107` → lihat `P0106` Hal. `1A-68`, `P0112` → lihat `P0111` Hal. `1A-74`, `P0118` → lihat `P0116` Hal. `1A-81`, `P0403` → lihat `P0401` Hal. `1A-120`), sistem **WAJIB** menautkan dan menampilkan gambar diagram wiring OEM induk dari grup sensor terkait melalui `wiring_ref_id` pada Shared Wiring Asset Registry (`wiring_diagrams`).
- **Dilarang** me-render halaman manual yang hanya berisi teks instruksi rujukan (*"Lihat DTC P0xxx"*) sebagai gambar wiring diagram.
- UI wajib menyertakan keterangan keterkaitan lintas-kode (`wiring_cross_ref_note` & `manual_page_ref`) di bawah/atas pratinjau gambar wiring OEM agar mekanik memahami bahwa diagram tersebut dipakai bersama oleh grup sensor terkait.

---

## 3. STRICT DATA-DRIVEN SOCKET SIMULATION

- Komponen **Simulasi Jalur Wiring & Soket** (`backend/app/static/index.html` & `android_offline/www/index.html`) **WAJIB** me-render jalur yang dipetakan, titik probe yang telah ditelaah, dan rongga pin konektor secara 100% dinamis dari `advice.connector.pins` dan `advice.connector.layout` (`1x1`, `1x2`, `1x3`, `1x4`, `2x2`, `1x5`, `2x3`, `1x6`, `2x4`, `2x8`).
- **Dilarang** meng-hardcode override jumlah pin di layer UI (seperti memaksa semua A/F ke 6-pin atau memaksa 1-pin ditambah dummy pin kedua).
- Jumlah pin visual yang dirender di SVG **tidak boleh pernah berbeda** dari `connector.pin_count`.
- Apabila `connector.pin_count !== connector.pins.length` atau terdapat duplikasi / nomor pin di luar rentang `1..pin_count`, UI wajib memblokir gambar soket perkiraan dan menampilkan banner peringatan keselamatan (**FR-05 Fallback**).

---

## 4. MANDATORY QA CHECK (AUTOMATED GATE)

- Setiap penambahan, pembaruan, atau refactoring data DTC, wiring diagram, foto OEM, maupun simulator soket **WAJIB** menjalankan dan lulus 100% (exit code `0`) skrip validasi otomatis sebelum dianggap selesai:

```bash
python scripts/validate_dtc_data.py
```

- Skrip ini juga terdaftar sebagai gerbang otomatis di CI/CD build APK (`.github/workflows/build_apk_offline.yml`).
- Jika data manual OEM untuk suatu kode DTC baru belum tersedia atau belum terverifikasi secara fisik, **WAJIB** tandai `verification_status: "UNVERIFIED"` dan tampilkan peringatan di UI — **jangan pernah mengisi data tebakan**.

---

## 5. SCOPE GUARDRAIL & ANTI-SCOPE-CREEP (FOKUS INTI PRODUK)

Fokus utama **AGOS Smart Diagnostik** adalah membantu mekanik **memahami wiring diagram & kode DTC** serta **mendiagnosa kerusakan kendaraan secara cepat** (100% *offline-first* di lapangan). Setiap asisten AI **WAJIB mengingatkan dan menahan pengguna** sebelum mengeksekusi ide/pembaruan yang keluar dari batas berikut:

- **Di Dalam Batas (*IN-SCOPE* — Prioritas Utama):**
  1. **Wiring & Pinout OEM:** Diagram wiring HD, Wiring Viewer alur sinyal berantai, Simulator Soket *Data-Driven* (SSoT), serta peta sekring/relay (*fuse box*) yang terkait langsung dengan jalur kelistrikan.
  2. **Kode DTC & Spesifikasi Sensor:** Arti DTC Bahasa Indonesia, SOP pengecekan kelistrikan maupun mekanis (mis. `P0171`), standar ukur multitester/sensor, dan pencarian cepat Multi-DTC.
  3. **Kecepatan & Kemudahan Diagnosa Lapangan:** *Weighted CBR* (memori kasus historis bengkel + sinkronisasi Excel lokal), kenyamanan UI di area bengkel (100% Offline, *Senior Zoom*, *Light Mode*), serta integrasi pembacaan DTC/Live Data (mis. Bluetooth OBD-II) untuk mempercepat input diagnosa.
  4. **Penunjang Rilis Komersial Ringan:** Proteksi lisensi (*Device ID Lock*, *Soft Lock*, *Grace Period*, *OTA Update*) yang tidak mengganggu operasional harian offline maupun prinsip BYOD.

- **Melewati Batas (*OUT-OF-SCOPE* — Wajib Diingatkan & Ditolak/Dipisah):**
  1. **Administrasi & Transaksi Bengkel:** POS Kasir, perhitungan PPN 11%, cetak nota/invoice, manajemen stok gudang/sparepart, pembukuan omzet, atau laporan keuangan bengkel.
  2. **Ekosistem Non-Diagnostik:** CRM pelanggan, booking antrean servis, forum/chat sosial antar-bengkel, atau marketplace jual-beli suku cadang.
  3. **Ketergantungan Cloud Berat:** Fitur yang memaksa koneksi internet stabil untuk membuka diagnosa/wiring inti di kolong mobil.
  4. **Pelanggaran Zero-Hallucination:** Penambahan data pinout/wiring/tegangan sensor tanpa sumber manual OEM yang terverifikasi (melanggar Pasal 1–4).

- **Protokol Pengingat AI:** Apabila pengguna mengusulkan fitur *out-of-scope*, asisten AI wajib berhenti sejenak, menyebutkan alasan pelanggaran batas Pasal 5, dan menawarkan opsi: *(a) tetap fokus pada inti diagnosa/wiring/DTC*, atau *(b) memisahkan ide tersebut ke proyek terpisah*.
