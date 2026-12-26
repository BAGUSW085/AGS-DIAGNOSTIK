# AGOS JB420 · Pemeriksaan Vercel M1.3 dan koreksi lokal M1.3.1

**26 Desember 2026 · Grand Vitara JB420 J20A**

Koreksi ini disiapkan dari arsip M1.3 dan diuji pada salinan lokal. Tidak ada perubahan pada situs Vercel atau repositori pemilik. Gunakan [petunjuk paket](../MULAI-DI-SINI.md) dan [prompt Antigravity](../PROMPT-ANTIGRAVITY-M1.3.1.txt) untuk menguji integrasi dengan kode yang ada di PC.

## Hasil pemeriksaan pada Vercel

Pengamatan berikut dilakukan lewat formulir [pratinjau M1.3](https://ags-diagnostik-git-v4-jb420-m1-3-test-bagusw085.vercel.app/) dengan data sintetis. Tidak ada penyimpanan kasus pelanggan.

| Skenario di M1.3 | Yang terlihat |
|---|---|
| ECM P0123-00 dan P0223, keduanya Current | Kedua entri dikenali. Muncul dua dugaan, fungsi jalur, soket dan rujukan. Di B.1, teks justru menyebut kerak karbon dan P0507. Opsi pertama B.2 dan SOP P0223 mengarah ke pembersihan throttle. Tidak ada pilihan otomatis. |
| Ubah P0223 ke History | Panel memprioritaskan P0123, tetap memperlihatkan P0223 dan meminta konfirmasi kaitannya. |
| P0302, P0171 dan P0102 Current | Urutan sementara yang ditampilkan P0102, P0171, P0302. Tab awal tetap P0302. Pintasan SOP P0102 memindahkan tab, tetapi langkahnya berfokus pada pembersihan. Memilih kode pertama tanpa sumber belum mengubah urutan. Setelah bukti P0302 diisi, panel ikut berubah dan tab masih P0102. Peringatan berkedip muncul setelah kondisi lampu dipilih. |
| P0122 dan P0222 History, lalu Current | Saat History, tampil panduan verifikasi keluhan. Setelah keduanya Current, tampil satu dugaan. Referensi tab sudah mengikuti P0222. Masalah saran umum P0507 juga terlihat pada pasangan ini. |
| P0037 P0302 tanpa status | Keduanya belum dianggap Current. Label, judul dan ringkasan berpindah ke P0302 dan menyebut silinder 2. Opsi penggantian P0037 tetap tersedia. |
| C1021 P0302 P9999 | C1021 dikenali sebagai ABS di luar cakupan, P9999 belum terdaftar, dan rujukan diagnosis mengarah ke P0302. |

Indikator **Siap Offline** terlihat di Vercel. Pengujian putus jaringan, riwayat scan, pergantian cache dan pemeriksaan menyeluruh 94 kode dilakukan di lingkungan lokal.

## Perubahan M1.3.1

**Pemilihan tab.** Saat hasil muncul atau urutan berubah, panduan mengikuti prioritas ECM yang didukung. Jika dua kode setara, tab yang sudah berada dalam kelompok itu tetap dipertahankan. Bila mekanik sengaja membuka kode lain, aplikasi menunjukkan status dan tombol untuk kembali ke prioritas. Mengisi catatan biasa tidak memindahkan tab. Kode tanpa label tidak diberi status rekaan.

**Panduan per kode.** Pemilih lama mengandalkan kata dalam uraian gejala. Entri spesifik sekarang diperiksa menurut kode, bab dan ID dokumen sebelum memilih panduan. B.1, B.2, langkah awal, parameter scanner dan tindak lanjut memakai rujukan yang sama. Jalur diturunkan dari pin katalog bila lengkap. Jika nomor dokumen tidak sesuai, panduan menahan opsi penggantian. Angka di simulator diberi keterangan sebagai contoh.

**Cakupan.** Tabel berikut mengacu pada manual pengguna *manual repair suzuki grand vitara 2012.pdf*, edisi Indonesia, 661 halaman. Nomor PDF dihitung mulai 1. Urutan ID di setiap baris mengikuti urutan DTC. Nama parameter dapat berbeda di alat. Konfirmasi kondisi uji dan langkah lanjutan di edisi serta varian yang cocok.

| DTC | Fokus data | Bab | Halaman awal PDF | ID dokumen |
|---|---|---|---|---|
| P0102, P0103 | MAF | 1A-65, 1A-66 | 123, 124 | S5JB0A1104018, S5JB0A1104019 |
| P0107, P0108 | MAP | 1A-70, 1A-71 | 128, 129 | S5JB0A1104021, S5JB0A1104022 |
| P0112, P0113 | INTAKE AIR TEMP | 1A-77, 1A-79 | 135, 137 | S5JB0A1104024, S5JB0A1104025 |
| P0117, P0118 | COOLANT TEMP | 1A-84, 1A-85 | 142, 143 | S5JB0A1104027, S5JB0A1104028 |
| P0122, P0123 | TP SENSOR 1 VOLT | 1A-88, 1A-91 | 146, 149 | S5JB0A1104073, S5JB0A1104074 |
| P0222, P0223 | TP SENSOR 2 VOLT | 1A-105, 1A-108 | 163, 166 | S5JB0A1104075, S5JB0A1104076 |
| P0532, P0533 | A/C PRESSURE | 1A-141, 1A-143 | 199, 201 | S5JB0A1104051, S5JB0A1104052 |
| P1501, P1502 | BATTERY CURRENT sebagai data pendukung | 1A-154 | 212 | S5JB0A1104093 |

[Baca perbandingan hasil 16 DTC](uji-m1.3.1/perbandingan-16.md). Nilai ukur, diagram dan data pin sumber tidak diubah. Perbedaan kondisi ukur TPS yang tercatat pada [rencana pengembangan](Rencana-Pengembangan-AGOS-JB420.md) tetap memerlukan pemeriksaan teknisi. Prioritas A/B/C hanya untuk ECM mesin pada konteks yang sesuai.

## Bukti pengujian lokal

| Uji | Hasil yang diperiksa |
|---|---|
| [Integritas data](uji-m1.3.1/validator.log) | 207 kode, 0 kesalahan dan 0 peringatan. |
| [Panduan khusus](uji-m1.3.1/guides.log) | 64 pemeriksaan pada 16 kode. Termasuk panggilan langsung, pencarian tunggal dan gabungan. Uji tambahan dengan dokumen yang sengaja tidak cocok dan pin yang tidak lengkap. |
| [Tab dan tombol kembali](uji-m1.3.1/priority_ui.log) | Sinkronisasi P0102, kronologi P0302, kedua pasangan TPS, tampilan History, penggantian kode dan gejala tanpa scan. Lebar 360, 390 dan 1366 piksel. |
| [Cakupan](uji-m1.3.1/scope.log) | Pemisahan 94 kode didukung dan 113 arsip. |
| [Logika Multi-DTC](uji-m1.3.1/scan.log) | 34 permutasi lengkap, 366 variasi dengan satu anggota hilang, History atau modul lain. Uji cadangan dan pemulihan. |
| [Panel scan](uji-m1.3.1/scan_ui.log) | Dua tema, dua profil sementara, konfirmasi mekanik, cetak, dua pemindaian, pembatasan tautan kasus dan muat ulang luring. |
| [Ringkasan pelanggan](uji-m1.3.1/review.log) dan [interaksi](uji-m1.3.1/interaction.log) | Pemisahan kasus latihan, salin, cetak, centang SOP, simulasi dan pemulihan foto. |
| [Diagnosa](uji-m1.3.1/diag-94.json) dan [Atlas](uji-m1.3.1/atlas-94.json) | Regresi 94 kode pada Chromium lokal, jaringan browser terputus setelah penyimpanan aset. |
| [Pembaruan biasa](uji-m1.3.1/upgrade-normal.log) dan [tab instalasi pertama](uji-m1.3.1/upgrade-pertama.log) | Draf sintetis dan pengaturan latihan tetap ada. Tab pertama memerlukan satu kali muat ulang pada pengujian ini. |
| [Patch dari M1.3](uji-m1.3.1/patch.log) | Pemeriksaan Git lulus. Setelah patch, 237 berkas web, salinan Android dan skrip identik dengan paket lengkap. |

### Menjalankan pengujian di komputer pengembangan

Gunakan Python 3.9+, Node.js 18+, Playwright dan Chromium. Jika diperlukan di lingkungan uji, jalankan `python -m pip install playwright` dan `python -m playwright install chromium`. Sesuaikan jalur folder basis M1.3. Jalankan dari folder utama M1.3.1.

```powershell
python scripts/validate_dtc_data.py
node scripts/test_jb420_scope.cjs
node scripts/test_jb420_scan.cjs
node scripts/test_jb420_guides.cjs
python scripts/test_jb420_priority_ui.py
python scripts/test_jb420_scan_ui.py
python scripts/test_jb420_review.py
python scripts/test_jb420_interaction.py
python scripts/test_jb420_browser.py
python scripts/test_jb420_atlas.py
$lama = "D:\AGOS-PENGEMBANGAN\02-HASIL-EKSTRAK\M1.3\AGOS-JB420\web"
python scripts/test_jb420_upgrade.py "$lama"
python scripts/test_jb420_upgrade.py "$lama" --tab-pertama
```

### Patch untuk salinan uji dengan basis M1.3

Paket mandiri sudah siap diuji. Untuk repositori lain, periksa [daftar perubahan](perubahan-m1.3.1.txt) terlebih dahulu. Dari akar salinan atau cabang uji yang sesuai, gunakan perintah berikut.

```powershell
$paket = "D:\AGOS-PENGEMBANGAN\02-HASIL-EKSTRAK\M1.3.1\AGOS-JB420"
$patch = Join-Path $paket "docs\AGOS-m1.3-ke-m1.3.1.patch"
git status --short
Get-Content .\web\version.json
git apply --check --whitespace=error "$patch"
```

Jika basis sesuai, pekerjaan lokal terlindungi dan pemeriksaan berhasil, jalankan `git apply --whitespace=error "$patch"` sekali saja. Dokumen, prompt dan log disertakan di luar patch untuk menghindari penimpaan catatan pengembangan.

**Batas hasil.** Empat pola hubungan tetap kandidat. Panduan awal merangkum bagian yang relevan dan tidak memuat seluruh cabang manual. Koreksi khusus hanya mencakup 16 kode yang tercantum di atas. Kelulusan uji tampilan 94 kode tidak membuktikan akurasi diagnosis kendaraan. Uji fisik, ekspor asli Diagzone, APK, integrasi PC bengkel dan deployment M1.3.1 belum dilakukan. AI opsi C tetap dalam rencana.
