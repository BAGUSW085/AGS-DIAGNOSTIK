# Tanya Manual · Hasil uji AGOS JB420 M1.6

**27 Desember 2026 · Pratinjau M1.5 dan validasi perangkat lunak lokal M1.6**

## Temuan pada M1.5

Pada 26 Desember 2026, [pratinjau M1.5](https://ags-diagnostik-git-v4-jb420-m1-5-test-bagusw085.vercel.app/) menampilkan **Siap Offline** dan versi 4.0.0-m1.5. Pengujian menggunakan P0123-00, P0223 dan P0302 berstatus Current pada ECM. Tidak ada kasus pelanggan yang disimpan.

| Langkah di Vercel | Hasil yang diamati |
|---|---|
| Analisis tiga kode | P0123 dan P0223 memiliki prioritas setara dan dua dugaan. P0302 dipisahkan. |
| Pilih Didukung temuan dan tulis `belum diukur` | Konfirmasi pemeriksaan tidak aktif dan jumlah dukungan tetap nol. Masalah yang ditemukan pada M1.4 sudah teratasi pada skenario ini. |
| Masukkan angka simulasi TP1 dalam mV | Penilaian ditahan karena satuan berbeda. |
| Gunakan TP1 1,25 V dan TP2 1,75 V dengan konfirmasi pada kondisi simulasi | Dua pembacaan dinilai. Hanya TP1 di atas acuan. Dukungan dugaan dan pilihan tindakan tetap nol. |
| Ubah P0223 ke History lalu Current | Saat History, nilai serta catatan terkait ditahan dan P0123 mendapat prioritas pertama. Saat Current kembali, TP2 masih terisi dan menunggu konfirmasi ulang. |

Keterangan ini hanya mencakup interaksi tersebut. Uji dua rekaman tersimpan dan pembaruan aplikasi menggunakan data buatan di lingkungan lokal. Basis pengembangan ialah arsip lengkap M1.5 sebelumnya. Kesesuaian seluruh isi cabang Git pengguna dengan arsip belum diperiksa.

## Cara kerja M1.6

Buka [kasus simulasi](../MULAI-DI-SINI.md) untuk mencoba. Panel muncul setelah analisis DTC yang didukung. Pencarian murni dari keluhan tidak diperlakukan sebagai hasil alat.

1. **Kenali topik.** Model k-nearest neighbors dibangun di perangkat dari 111 contoh pertanyaan sintetis berlabel. Model memakai TF-IDF kata dan potongan tiga karakter dengan lima tetangga terdekat. Aturan tambahan menangani istilah DTC, status, warna, pin, modul serta pertanyaan yang memerlukan pemeriksaan langsung. Model mengelompokkan pertanyaan menjadi arti kode, sumber SOP, hubungan DTC, prioritas, jalur, scanner dan status.
2. **Batasi konteks.** Kode pilihan berlaku untuk pertanyaan tentang satu kode. Prioritas memakai satu scan. Pertanyaan hubungan yang menyebut beberapa kode dapat membatasi kelompok yang dibahas. Mengetik kode yang tidak ada di scan tidak membuat pembacaan baru. Pengguna harus memastikan kendaraan, tahun, mesin dan modul.
3. **Cocokkan sumber.** Indeks mencakup 84 kode mesin Bab 1A dan 10 kode immobilizer Bab 10C. Identitas dokumen, tabel sumber dan aturan dibandingkan dengan indeks paket. Perubahan yang terdeteksi menahan jawaban. Pemeriksaan ini hanya membandingkan data dengan versi acuan dalam paket. Keakuratan ekstraksi manual dan kesesuaian dengan kendaraan tetap memerlukan pemeriksaan teknisi.
4. **Susun jawaban.** Bagian teknis dibentuk dari data katalog dan aturan tetap. Sumber menyertakan volume, bab, halaman PDF dan ID dokumen. Diagram yang dirujuk dapat berada pada halaman berbeda dari prosedur DTC. Pada 16 kode yang ditelaah, aplikasi dapat mengambil jalur fokus dan hasil scanner yang sesuai dengan tabel Data Scan Tool S5JB0A1104007. Lihat [cakupan parameter M1.5](UJI-M1.5.md).
5. **Tinjau keputusan.** Mekanik bisa membuka SOP, hasil ukur dan diagram yang relevan. Nilai di luar acuan, hubungan antarkode dan kesamaan warna belum membuktikan kerusakan komponen. Konfirmasi serta pilihan tindakan tetap dilakukan oleh mekanik.

Setiap topik memakai scan aktif dan satu pertanyaan. Aplikasi membersihkan jawaban saat berganti tab DTC atau diagnosis. Pilihan pertanyaan cepat menjalankan pencarian lokal. Bila pertanyaan bebas salah dipahami, periksa judul jawaban, cek kode pilihan dan gunakan tombol topik. Pertanyaan tidak ditambahkan ke riwayat, cadangan, catatan bukti, data latihan atau ringkasan pelanggan. Pemeriksaan pembaruan aplikasi dan pemuatan aset situs merupakan proses terpisah.

## Batas penggunaan

- Model hanya mengenali topik dan tidak dilatih untuk menyimpulkan kerusakan kendaraan. Versi ini tidak memiliki percakapan generatif, pencarian seluruh isi PDF yang diunggah, ingatan lintas kasus atau integrasi layanan AI eksternal.
- Penyaring bahasa memakai frasa, contoh dan pola nama kendaraan. Nama varian atau kata yang tidak dikenal dapat terlewat. Pilih satu topik per pertanyaan. Pastikan judul, model dan kode yang dicantumkan cocok sebelum menggunakan hasilnya.
- Jika lebih dari 12 kode perlu dibahas sekaligus, gunakan panel prioritas lengkap atau batasi pertanyaan ke kode tertentu. Cakupan empat pola bersifat kandidat. Penelusuran jalur fokus mencakup sinyal yang relevan, sehingga jumlah jalur yang ditampilkan dapat berbeda dari jumlah posisi konektor.
- Uji dilakukan pada Chromium di komputer dengan ukuran layar simulasi. Belum dilakukan uji langsung pada ponsel bengkel, ThinkDiag 2, Diagzone Pro, APK atau kendaraan. M1.6 belum diterbitkan ke Vercel.

## Bukti pengujian M1.6

| Bagian | Hasil | Bukti |
|---|---|---|
| Topik dan konteks | 35 pertanyaan uji masuk ke topik yang diharapkan melalui gabungan model dan aturan. 35 masukan di luar batas ditahan. Hasil ini tidak mengukur akurasi diagnosis bengkel. | [Log pengujian](uji-m1.6/manual.log) |
| Rujukan | 376 pencarian dalam 4 topik untuk 94 kode. Tujuh perubahan sumber buatan menahan jawaban teknis. | [Kecocokan indeks](uji-m1.6/index.log) · [Validasi](uji-m1.6/validator.log) |
| Antarmuka | Lulus di lebar 360, 390 dan 1366 piksel. Pertanyaan topik yang diuji tidak memicu permintaan jaringan. Pergantian kode, salah varian, sorotan, edit nilai dan muat ulang luring diuji. | [Uji Tanya Manual](uji-m1.6/manual_ui.log) |
| Diagnosis dan Atlas | 94 DTC terbuka luring, 50 gambar unik dalam 26 modul. | [Diagnosa](uji-m1.6/browser.log) · [Atlas](uji-m1.6/atlas.log) · [Interaksi](uji-m1.6/interaction.log) |
| Prioritas dan bukti | Lulus untuk pasangan throttle, tiga dan empat cabang, kronologi, History serta penyimpanan lokal. | [Pola](uji-m1.6/paths.log) · [Diagram](uji-m1.6/paths_ui.log) · [Prioritas](uji-m1.6/priority_ui.log) |
| Pembacaan | 88 uji batas, 16 kode, 8 parameter dan 11 kondisi. | [Logika](uji-m1.6/readings.log) · [Antarmuka](uji-m1.6/readings_ui.log) · [Panduan](uji-m1.6/guides.log) |
| Regresi | Lulus untuk filter, catatan, pemisahan data, scan ulang, CBR dan ringkasan pelanggan. | [Cakupan](uji-m1.6/scope.log) · [Scan](uji-m1.6/scan.log) · [Panel](uji-m1.6/scan_ui.log) · [Riwayat](uji-m1.6/review.log) |
| Pembaruan dari M1.5 | Pada alamat yang sama, scan lama termasuk angka tersimpan tetap utuh. Tab instalasi pertama memerlukan sekali muat ulang. | [Pembaruan biasa](uji-m1.6/upgrade-normal.log) · [Tab pertama](uji-m1.6/upgrade-pertama.log) |
| Patch | Berhasil diterapkan pada arsip bersih M1.5. Seluruh 258 berkas di web, android_offline/www dan scripts identik dengan paket lengkap. | [Bukti](uji-m1.6/patch.log) · [34 berkas](perubahan-m1.6.txt) · [Patch](AGOS-m1.5-ke-m1.6.patch) |

## Menjalankan ulang pengujian

Jalankan pada profil uji terpisah dengan Python 3.9+, Node.js 18+, Playwright dan Chromium. Bila perlu, siapkan Playwright di lingkungan virtual dengan `python -m pip install playwright` dan `python -m playwright install chromium`. Sesuaikan lokasi folder versi lama di dua perintah terakhir. Gunakan folder **web** milik M1.5 yang belum ditimpa patch.

```powershell
python scripts/validate_dtc_data.py
node scripts/test_jb420_scope.cjs
node scripts/test_jb420_scan.cjs
node scripts/test_jb420_guides.cjs
node scripts/test_jb420_paths.cjs
node scripts/test_jb420_readings.cjs
node scripts/build_jb420_index.cjs
node scripts/test_jb420_manual.cjs
python scripts/test_jb420_manual_ui.py
python scripts/test_jb420_readings_ui.py
python scripts/test_jb420_paths_ui.py
python scripts/test_jb420_priority_ui.py
python scripts/test_jb420_scan_ui.py
python scripts/test_jb420_interaction.py
python scripts/test_jb420_review.py
python scripts/test_jb420_atlas.py
python scripts/test_jb420_browser.py
$lama = "..\..\M1.5\AGOS-JB420\web"
python scripts/test_jb420_upgrade.py "$lama"
python scripts/test_jb420_upgrade.py "$lama" --tab-pertama
```

Gunakan localhost atau HTTPS. Sorotan membutuhkan akses ke gambar paket dan pemeriksaan identitas berkas melalui Web Crypto. Jika pemeriksaan tidak bisa dilakukan, periksa foto asli melalui **Wiring & Manual**. Jangan menggunakan file HTML yang dibuka langsung sebagai uji PWA.

Periksa indeks dengan perintah di atas tanpa opsi penulisan ulang. Jika indeks tidak cocok, tinjau perubahan data terlebih dahulu sesuai [aturan proyek](RULES.md). Jangan membuat ulang indeks hanya untuk meloloskan tes.

## Uji mekanik berikutnya

Minta mekanik mencoba kasus tiga kode tanpa arahan tambahan. Catat apakah mereka menemukan panel, dapat menyebut kedua ujung jalur, mengerti mengapa P0302 terpisah dan bisa menjelaskan perubahan saat P0223 menjadi History. Catat pertanyaan yang tidak dikenali secara anonim dengan persetujuan peserta. Untuk skripsi, pisahkan evaluasi kelayakan dan respons mekanik dari validasi akurasi diagnosis kendaraan.
