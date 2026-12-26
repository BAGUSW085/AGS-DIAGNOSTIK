# M1.4 · Menelusuri hubungan kode dan jalur kelistrikan

**AGOS Smart Diagnostik JB420 · 26 Desember 2026 · uji perangkat lunak**

[Mulai di sini](../MULAI-DI-SINI.md) · [Prompt Antigravity](../PROMPT-ANTIGRAVITY-M1.4.txt) · [Daftar perubahan](perubahan-m1.4.txt) · [Patch M1.3.1 ke M1.4](AGOS-m1.3.1-ke-m1.4.patch)

## Yang terlihat pada Vercel M1.3.1

Saya menggunakan data buatan di [cabang pratinjau pengguna](https://ags-diagnostik-git-v4-jb420-m1-3-1-test-bagusw085.vercel.app/). Situs menampilkan v4.0.0-m1.3.1. Pengujian putus jaringan, penyimpanan dan fitur baru M1.4 dijalankan di lingkungan lokal terpisah.

| Percobaan pada situs | Hasil |
|---|---|
| ECM P0302, P0171 dan P0102, semuanya Current | Panel mengurutkan P0102, P0171, P0302. Tab pertama membuka P0102. Tab P0302 menyebut silinder 2 dan menyediakan tombol kembali. |
| Pilih P0302 sebagai kode terdahulu | Tanpa sumber urutan, P0102 tetap pertama. Setelah kolom sumber diisi, prioritas dan tab berubah ke P0302. Aplikasi mengandalkan keterangan mekanik. |
| ECM P0123-00 dan P0223 Current | Dua dugaan tersedia. Kanal TP 1 dan TP 2 sesuai dengan tab. Tidak ada saran bawaan terkait P0507, kerak atau gasket pada hasil yang ditinjau. |
| P0223 menjadi History, lalu keduanya History | P0123 menjadi prioritas. Saat semua History, aplikasi meminta peninjauan riwayat tanpa reset otomatis. |
| ECM P0122 dan P0222 Current | Satu dugaan muncul. Panduan awal kedua tab mengikuti kanal masing-masing. |
| ECM P0123, P0223 dan P0302 Current | P0302 ada pada urutan prioritas. Belum ada penjelasan terpisah bahwa dugaan bersama hanya mencakup dua kode pertama. |

## Yang ditambahkan pada salinan lokal M1.4

**Kelompok dan prioritas.** Jumlah kode yang tercakup dihitung dari kode Current ECM Bab 1A yang memenuhi syarat. Kode ganda identik dihitung sekali. Kode yang belum dijelaskan tetap memiliki SOP tersendiri. Tombol tindakan membuka panduan per kode. Modul yang tidak jelas, status ganda yang bertentangan dan varian yang tidak sesuai menahan pola terkait. Urutan pemeriksaan tetap menggunakan aturan lama dan bukti kronologi.

**Dari fungsi ke jalur.** Buka kelompok untuk melihat nama sensor, tujuan kabel, kode soket, nomor terminal, parameter scanner dan sumber. Indeks pin diambil dari katalog. Buka **Lihat jalur** untuk memeriksa anotasi pada gambar A-5 yang disertakan dalam paket. Pilih cabang bila tersedia. Tombol tampilan penuh dan sorotan tidak mengubah gambar asli. Ketuk tombol **+** atau **−** untuk mengubah skala antara 100 dan 400 persen.

**Bukti per dugaan.** Isi penilaian dan catatan uji mekanik. Tulis lokasi, kondisi konektor, keadaan kendaraan serta hasil dan satuan yang benar-benar diamati. Pilihan didukung atau tidak didukung tanpa catatan tetap tertunda. Penghitung hanya memeriksa ada tidaknya teks. Mekanik masih harus menilai isi, ketepatan dan relevansinya. Dua dugaan dapat didukung sekaligus. Tidak ada persentase keyakinan, pilihan suku cadang otomatis atau pemindahan bukti ke ringkasan pelanggan.

**Catatan dan scan ulang.** Perubahan modul atau status pada anggota kelompok menghapus pilihan penilaian kelompok itu dari draf aktif. Catatan tetap dapat ditinjau. Jika kelompok muncul lagi, pilih ulang penilaian. Rekaman awal yang sudah disimpan tetap utuh. Hanya bandingkan dua pembacaan dari kendaraan dan pekerjaan yang sama. AGOS membedakan pola masih lengkap, baru lengkap, belum lengkap dan belum dapat dibandingkan. Contohnya, jika ECM belum dipindai ulang, jangan menyimpulkan gangguan sudah hilang.

## Cakupan sumber

Vol. 1 mengacu pada *manual repair suzuki grand vitara 2012.pdf*, edisi Indonesia 661 halaman. Vol. 2 mengacu pada *grand vitara 2.pdf*, 827 halaman. Nomor PDF dihitung dari halaman pertama. Angka di tabel menunjuk halaman awal atau bagian yang berisi catatan bersama.

| Semua anggota Current ECM pada scan yang sama | Peran jalur yang ditinjau | Vol. 1 · Bab 1A dan halaman PDF | Vol. 2 |
|---|---|---|---|
| P0122, P0222 | Suplai referensi sensor posisi throttle | 1A-88 dan 1A-105 · 146, 163 | 9A-47 · PDF 507 |
| P0123, P0223 | Suplai referensi dan massa sensor posisi throttle, dinilai terpisah | 1A-91 dan 1A-108 · 149, 166 | 9A-47 · PDF 507 |
| P0107, P0532, P1501 | Suplai bersama untuk tiga cabang sensor | 1A-70, 1A-141, 1A-154 · 128, 199, 212 | 9A-44 · PDF 504 |
| P0108, P0113, P0118, P0533 | Massa bersama yang mencakup empat cabang dalam pola | 1A-71 hingga 1A-72, 1A-79, 1A-85, 1A-143 · 129–130, 137, 143, 201 | 9A-44 · PDF 504 |

Keempat aturan masih **candidate / UNVERIFIED**. Label pada diagram membantu menelusuri hubungan antarterminal. Warna penanda layar tidak menentukan warna kabel fisik. Periksa sisi konektor di 9A-91 sampai 9A-93 serta diagram untuk varian yang sedang ditangani. Posisi gambar, model, kelengkapan opsional dan titik ukur harus dicocokkan oleh teknisi. Standar TPS bergantung pada kondisi dan titik ukur. Aplikasi belum menilai otomatis batas ukur tersebut.

## Pemeriksaan lokal

| Bagian | Bukti dalam paket |
|---|---|
| Data OEM dan cakupan | [Validator](uji-m1.4/validator.log) untuk 207 entri. [Penyaringan](uji-m1.4/scope.log) memisahkan 94 kode aktif dan 113 arsip. Katalog, nilai ukur dan berkas WebP tidak diedit. |
| Aturan dan panduan | [Multi-DTC](uji-m1.4/scan.log) mencakup 34 urutan lengkap dan 366 variasi yang tidak memenuhi syarat. [Panduan](uji-m1.4/guides.log) memeriksa 16 kode sensor serta opsi penggantian P0037. |
| Fungsi jalur dan bukti | [Logika](uji-m1.4/paths.log) menguji lima dugaan dan 13 perubahan data yang disengaja. [Tampilan](uji-m1.4/paths_ui.log) menguji zoom, pilihan cabang, foto tidak cocok, penilaian, History dan riwayat dalam profil terpisah. |
| Pengoperasian harian | [Prioritas](uji-m1.4/priority_ui.log), [scan](uji-m1.4/scan_ui.log), [interaksi dan pemulihan aset](uji-m1.4/interaction.log), [ringkasan, CBR dan cetak](uji-m1.4/review.log). |
| Cakupan luring | Periksa setiap kode di [Diagnosa](uji-m1.4/diag-94.json) dan [Atlas](uji-m1.4/atlas-94.json). Setiap sesi memutus jaringan setelah 50 gambar tersimpan pada profil Chromium sementara. |
| Pembaruan pada alamat yang sama | [Tab biasa](uji-m1.4/upgrade-normal.log) dan [tab instalasi pertama](uji-m1.4/upgrade-pertama.log). Tab pertama memerlukan satu kali muat ulang. Riwayat contoh dan pengaturan latihan tetap tersedia. Uji alamat yang sama tidak memindahkan riwayat antar-domain Vercel. |
| Integrasi | [Uji patch](uji-m1.4/patch.log) pada basis ZIP M1.3.1. Hasil dibandingkan dengan 241 berkas web, salinan Android dan skrip. Kesamaan aset Android belum membuktikan fungsi dalam APK. |

## Menjalankan ulang pengujian

Jalankan pada profil uji terpisah dengan Python 3.9+, Node.js 18+, Playwright dan Chromium. Bila perlu, siapkan Playwright di lingkungan virtual dengan `python -m pip install playwright` dan `python -m playwright install chromium`. Sesuaikan lokasi folder versi lama di dua perintah terakhir. Gunakan folder **web** milik M1.3.1 yang belum ditimpa patch.

```powershell
python scripts/validate_dtc_data.py
node scripts/test_jb420_scope.cjs
node scripts/test_jb420_scan.cjs
node scripts/test_jb420_guides.cjs
node scripts/test_jb420_paths.cjs
python scripts/test_jb420_paths_ui.py
python scripts/test_jb420_priority_ui.py
python scripts/test_jb420_scan_ui.py
python scripts/test_jb420_interaction.py
python scripts/test_jb420_review.py
python scripts/test_jb420_atlas.py
python scripts/test_jb420_browser.py
$lama = "..\..\M1.3.1\AGOS-JB420\web"
python scripts/test_jb420_upgrade.py "$lama"
python scripts/test_jb420_upgrade.py "$lama" --tab-pertama
```

Gunakan localhost atau HTTPS. Sorotan membutuhkan akses ke gambar paket dan pemeriksaan identitas berkas melalui Web Crypto. Jika pemeriksaan tidak bisa dilakukan, periksa foto asli melalui **Wiring & Manual**. Jangan menggunakan file HTML yang dibuka langsung sebagai uji PWA.

## Uji lapangan berikutnya

Tunjukkan pasangan kode dan satu kode lain kepada mekanik. Minta mereka menyebutkan kode mana yang masih perlu ditelusuri sendiri, fungsi kabel, kedua ujungnya dan alasan perubahan prioritas. Ubah satu status ke History. Catat bagian yang membingungkan dan waktu yang diperlukan untuk menemukan diagram. Pisahkan pengamatan kelayakan dan respons mekanik dari validasi akurasi diagnosis kendaraan.
