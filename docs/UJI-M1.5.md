# Uji AGOS Smart Diagnostik JB420 · M1.5

**26 Desember 2026 · Pemeriksaan pratinjau M1.4 dan pengujian lokal v4.0.0-m1.5**

## Temuan pada pratinjau M1.4

Pada [pratinjau Vercel M1.4](https://ags-diagnostik-git-v4-jb420-m1-4-test-bagusw085.vercel.app/) saya menggunakan masukan buatan tanpa menyimpan kasus pelanggan. Hasil berikut berlaku untuk tampilan yang diuji saat itu.

| Skenario | Hasil pengamatan |
|---|---|
| P0123-00, P0223 dan P0302 berstatus Current pada ECM | Satu kelompok throttle dengan dua dugaan. P0302 diperiksa terpisah. Jalur WHT dan GRN bisa dipilih di diagram 9A-47 dan diperbesar sampai 150% dalam pengujian. |
| Pilih Didukung temuan dan tulis `belum diukur` | Ringkasan berubah dari nol menjadi satu dukungan. Kekeliruan ini dapat memberi kesan bahwa pemeriksaan sudah dilakukan. |
| Ubah P0302 lalu P0223 menjadi History | Perubahan P0302 mempertahankan kelompok throttle. Ketika P0223 menjadi History, pola ditahan. Saat kembali Current, catatan muncul lagi untuk ditinjau. |
| P0107, P0532, P1501, P0108, P0113, P0118 dan P0533 sebagai Current ECM | Aplikasi menampilkan dua pola berisi tiga dan empat kode. Diagram 9A-44 terbuka. Cabang C09 untuk P0118 dapat dipilih tersendiri dan semua penanda dapat ditampilkan kembali. |

Pengujian interaksi tersebut tidak membuktikan hubungan fisik antarkode. Paket lokal dikembangkan dari arsip sumber M1.4 sebelumnya. Isi repositori pengguna dan hasil kompilasi Vercel belum dibandingkan berkas demi berkas.

## Cara M1.5 membedakan pembacaan dan bukti

- **Hasil ukur scanner** menampung satu pembacaan per kode yang memenuhi syarat pada setiap scan. Salin nilai dari parameter alat yang sesuai, pilih satuan dan kondisi, lalu konfirmasikan. Perbandingan hanya berlaku untuk kode ECM Current dalam cakupan. Angka di panel awal Live Data tidak dipindahkan otomatis.
- **Pembacaan tertahan** bila sumber tidak cocok, dua kode aktif memakai kanal yang sama, satuan berbeda, kondisi belum lengkap atau belum dikonfirmasi. Nilai desimal dapat memakai koma atau titik, maksimal tiga angka desimal, tanpa pemisah ribuan. Nol berbeda dari kolom kosong.
- **Ringkasan kelompok** menyebut kode dengan nilai di luar acuan dan data yang belum bisa dinilai. Kesimpulan tentang jalur atau komponen memerlukan pemeriksaan lanjutan. Hasil scanner tidak mengubah prioritas secara otomatis. Pilihan penggantian bersyarat tetap tersedia pada kode yang mendukungnya.
- **Bukti per dugaan** memerlukan jalur yang dapat ditelusuri, penilaian, catatan temuan dan konfirmasi pemeriksaan langsung. Teks kosong, tanda hubung dan ungkapan seperti `belum diukur` tidak dihitung. Penyaring kata bisa menahan kalimat yang sah atau melewatkan ungkapan lain. Mekanik tetap bertanggung jawab atas kebenaran catatan. Catatan lama tanpa konfirmasi tersimpan sebagai bahan tinjauan.
- **Perubahan** pada temuan, status atau nilai terkait membatalkan konfirmasi yang bersangkutan. History tetap bisa dibaca. Tidak ada reset, diagnosis akhir, pemilihan komponen otomatis atau pengiriman data ke AI.
- **Scan ulang** memakai ID pekerjaan dan kendaraan yang sama. Pembacaan dibandingkan jika kedua scan memenuhi syarat, dengan kode, satuan dan kondisi yang sama, termasuk suhu sekitar untuk IAT. Memulai diagnosis baru atau mengetik ulang teks scanner dapat mengosongkan draf terkait. Simpan scan dahulu. Gunakan pilihan per kode untuk mengubah status.

## Cakupan acuan scanner

Sumber yang dicocokkan ialah `manual repair suzuki grand vitara 2012.pdf`, Vol. 1, tabel Data Scan Tool, bagian S5JB0A1104007, Bab 1A-34 hingga 1A-36, halaman PDF 92–94. Tabel berikut meringkas pilihan di aplikasi untuk JB420 J20A. Kondisi lengkap tetap mengikuti manual kendaraan.

| Kode ECM | Parameter scanner | Pilihan kondisi | Bab |
|---|---|---|---|
| P0102, P0103 | MAF | Idle panas atau 2.500 rpm tanpa beban | 1A-34 |
| P0107, P0108 | MAP | Tekanan absolut, idle panas tanpa beban | 1A-35 |
| P0112, P0113 | INTAKE AIR TEMP | Idle panas dengan suhu sekitar tercatat | 1A-34 |
| P0117, P0118 | COOLANT TEMP | Idle setelah pemanasan | 1A-34 |
| P0122, P0123 | TP SENSOR 1 VOLT | Kontak ON setelah mesin panas, pedal gas dilepas | 1A-36 |
| P0222, P0223 | TP SENSOR 2 VOLT | Kontak ON setelah mesin panas, pedal gas dilepas | 1A-36 |
| P0532, P0533 | A/C PRESSURE | Tekanan absolut refrigeran, dua kondisi A/C pada suhu sekitar 30 °C sesuai tabel | 1A-36 |
| P1501, P1502 | BATTERY CURRENT | Dua kondisi beban pada 2.000 rpm sesuai tabel J20A | 1A-35 |

Batas scanner tidak berlaku sebagai batas pengukuran terminal, suplai, hambatan atau pemicu DTC. Perbedaan acuan untuk pengukuran fisik suplai TPS di [rencana pengembangan](Rencana-Pengembangan-AGOS-JB420.md) masih perlu diperiksa. Katalog DTC, pin dan gambar bawaan tidak diubah.

## Hasil uji lokal

Pengujian otomatis memakai data sintetis, profil terpisah dan Chromium 131.0.6778.0. Angka kelulusan berikut mengukur perilaku aplikasi. Belum ada uji kendaraan, koneksi alat scanner, penilaian teknisi, kompilasi APK atau publikasi M1.5.

| Kelompok | Hasil | Bukti |
|---|---|---|
| Pembanding | Lulus 88 pemeriksaan batas untuk 16 DTC, 8 parameter dan 11 kondisi. Uji tambahan mencakup salah satuan, nol, suhu negatif, sumber berbeda dan data tidak lengkap. | [Logika](uji-m1.5/readings.log) · [Antarmuka](uji-m1.5/readings_ui.log) |
| Pemakaian | Lulus pada lebar tampilan 360, 390 dan 1366 piksel. Catatan, perubahan status dan perbandingan dua scan diuji hingga muat ulang luring. | [Scan](uji-m1.5/scan_ui.log) · [Prioritas](uji-m1.5/priority_ui.log) · [Interaksi](uji-m1.5/interaction.log) |
| Jalur dan dugaan | Empat pola kandidat dan lima dugaan diuji. Tiga belas simulasi kerusakan data menahan jalur bermasalah. | [Logika](uji-m1.5/paths.log) · [Diagram](uji-m1.5/paths_ui.log) · [Panduan](uji-m1.5/guides.log) |
| Pencarian luring | 94 dari 94 DTC melalui Diagnosa dan Atlas. Atlas membuka 59 halaman dari 26 modul dengan 50 gambar unik. | [Diagnosa](uji-m1.5/browser.log) · [Atlas](uji-m1.5/atlas.log) · [Katalog](uji-m1.5/validator.log) |
| Riwayat lokal | Lulus untuk cadangan, pemulihan, pemisahan simulasi dari kasus bengkel dan perbandingan kasus. | [Riwayat](uji-m1.5/scan.log) · [Kasus](uji-m1.5/review.log) · [Cakupan](uji-m1.5/scope.log) |
| Pembaruan | Data uji lama bertahan pada alamat yang sama. Pada tab pemasangan pertama, diperlukan satu kali muat ulang setelah pembaruan. | [Normal](uji-m1.5/upgrade-normal.log) · [Tab pertama](uji-m1.5/upgrade-pertama.log) |
| Integrasi | Patch untuk 29 berkas diterapkan pada M1.4 bersih. Semua 245 berkas di web, android_offline/www dan scripts identik dengan paket lengkap sesudah penerapan. | [Bukti](uji-m1.5/patch.log) · [Daftar](perubahan-m1.5.txt) · [Patch](AGOS-m1.4-ke-m1.5.patch) |

Uji pembaruan memakai alamat yang sama. Pada alamat Vercel lain, profil lain atau port berbeda, data lokal tidak muncul otomatis. Cadangkan melalui aplikasi dari alamat asal. Jangan menghapus data situs untuk memaksa pembaruan.

## Menjalankan ulang pengujian

Jalankan pada profil uji terpisah dengan Python 3.9+, Node.js 18+, Playwright dan Chromium. Bila perlu, siapkan Playwright di lingkungan virtual dengan `python -m pip install playwright` dan `python -m playwright install chromium`. Sesuaikan lokasi folder versi lama di dua perintah terakhir. Gunakan folder **web** milik M1.4 yang belum ditimpa patch.

```powershell
python scripts/validate_dtc_data.py
node scripts/test_jb420_scope.cjs
node scripts/test_jb420_scan.cjs
node scripts/test_jb420_guides.cjs
node scripts/test_jb420_paths.cjs
node scripts/test_jb420_readings.cjs
python scripts/test_jb420_readings_ui.py
python scripts/test_jb420_paths_ui.py
python scripts/test_jb420_priority_ui.py
python scripts/test_jb420_scan_ui.py
python scripts/test_jb420_interaction.py
python scripts/test_jb420_review.py
python scripts/test_jb420_atlas.py
python scripts/test_jb420_browser.py
$lama = "..\..\M1.4\AGOS-JB420\web"
python scripts/test_jb420_upgrade.py "$lama"
python scripts/test_jb420_upgrade.py "$lama" --tab-pertama
```

Gunakan localhost atau HTTPS. Sorotan membutuhkan akses ke gambar paket dan pemeriksaan identitas berkas melalui Web Crypto. Jika pemeriksaan tidak bisa dilakukan, periksa foto asli melalui **Wiring & Manual**. Jangan menggunakan file HTML yang dibuka langsung sebagai uji PWA.

## Uji berikutnya bersama mekanik

Gunakan [kasus simulasi](../MULAI-DI-SINI.md) di ponsel. Minta mekanik menyebutkan kanal mana yang menyimpang, kode apa yang masih perlu diperiksa terpisah dan pemeriksaan apa yang masih dibutuhkan. Ubah satu status ke History lalu minta mereka menjelaskan perubahan yang terlihat. Catat waktu, istilah yang membingungkan dan apakah mekanik bisa kembali ke scan awal. Pisahkan penilaian kelayakan dan respons mekanik untuk skripsi dari validasi diagnosis kendaraan.
