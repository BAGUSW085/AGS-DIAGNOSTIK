# Hasil uji tahap 1 • AGOS JB420 v4.0.0-m1.2

25 Desember 2026 • Salinan lokal cabang v4-jb420 • Chromium 131.0.6778.0 melalui Playwright di Linux.

## Rangkuman hasil

| Pemeriksaan | Hasil | Batas pengujian |
|---|---|---|
| Validasi struktur katalog | 207 entri, 0 kesalahan, 0 peringatan. | Termasuk entri arsip. 94 kode aktif diuji di browser. |
| PWA setelah persiapan offline | 94 dari 94 kode dapat dibuka. Masing-masing memiliki isian penyebab, tindakan, SOP dan tabel standar. Rujukan manual memuat kode yang dicari dan nama berkas foto Atlas sama dengan foto Diagnosa. | Uji dilakukan setelah 50 WebP tersimpan. Ada 30 berkas foto berbeda yang digunakan bersama oleh 94 kode. Pustaka menguji indeks bawaan, tanpa membuka PDF pengguna. |
| Diagram | 78 kode menampilkan SVG dan pita konfirmasi. Dari jumlah ini, 57 menampilkan simulasi multimeter dan 21 hanya menyorot jalur rujukan. | Nilai di layar merupakan data aplikasi. Belum ada pemeriksaan fisik atau pengujian dengan scanner. |
| Tanpa soket | 10 immobilizer dan 6 engine parsial menampilkan kartu keterangan. Semua kode immobilizer memiliki enam baris G24 dan foto v2_a7_icm_9a50.webp. | Enam jalur yang terdokumentasi berbeda dari jumlah posisi rumah konektor. |
| Pergantian kode | Centang P0302 tetap tersimpan setelah berpindah ke P0118 dan kembali, lalu bersih setelah Reset. Pemilih koil tidak tertinggal di P1623. | Penyimpanan sementara selama sesi diagnosis. Gunakan Reset saat berpindah kendaraan. |
| Kode dan gejala | C1021, B1013, P0751 dan KLS-11 ditolak saat dicari satu per satu. P9999 tidak menghasilkan gambar soket. Alur mesin tidak mau hidup memuat lima langkah berurutan dan lima tombol Wiring. | Belum mengesahkan relevansi teknis setiap tautan gejala atau seluruh pencarian campuran. |
| Putus sambung | Satu foto sengaja dibuat gagal. Status 77/78 aset, muncul keterangan foto belum tersedia. Setelah tersambung, foto P0302 kembali tersedia saat offline. | 78 aset cache mencakup aplikasi, PDF.js dan gambar. Angka ini terpisah dari hitungan kode dengan soket. |
| Layar dan dialog | Pengaturan, riwayat, simpan kasus, zoom soket, foto dan tambah PDF dibuka dan ditutup di 360, 390, 1024 dan 1366 px. Lebar dokumen mengikuti layar. | Emulasi browser, tema gelap dan terang A+. Beberapa deret horizontal tetap perlu digeser di dalam panel. Pengujian dialog menonaktifkan service worker. Pengujian offline mengaktifkannya. |

## Keputusan berdasarkan manual yang tersedia

- **C36 dan P0030.** Kunci lama 4 posisi 2×2 tidak sesuai dengan gambar C36 yang dibaca di Vol. 2, 9A-92. Versi ini menggunakan 8 posisi 2×4, dengan 6 jalur pada 9A-43. Posisi 5 dan 6 tidak diberi kabel rekaan. Ini tidak memastikan dua rongga tersebut kosong di kendaraan. Acuan sisi komponen berada di Vol. 1, 1C-7. Periksa kecocokan edisi manual dan varian sebelum penggunaan lapangan.
- **Koil dan P0302.** Vol. 2, 9A-41 dan 9A-92 menjadi acuan C40–C43. Pemilih membandingkan empat silinder. Tabel standar, tabel terminal dan legenda membedakan massa dan pemicu. Bagian busi mengacu ke Vol. 1, 1H-6, terbatas pada tipe yang tertulis di sana.
- **CKP dan P0335.** Ada perbedaan penomoran sisi sensor pada 1C-9 dan diagram harness pada 9A-45. Acuan 1C-10 hanya ditampilkan sebagai referensi. Jangan menentukan terminal ukur dari sketsa ini.
- **G20 dan G24.** Vol. 1, 1A-159 serta Vol. 2, 9A-96 digunakan untuk membedakan jalur CAN dan rumah DLC. Untuk ICM, tabel enam jalur mengikuti 9A-50. G24 memiliki 12 posisi pada 9A-96. Aplikasi tetap tidak membuat penampang G24.
- **ECT dan P0116.** Acuan kurva diperbarui berdasarkan Vol. 1, 1C-7. **P1603** memakai halaman diagnosis 1A-157 dengan foto gambaran jaringan 1A-159. Foto tersebut hanya menunjukkan konteks jaringan.

Pengujian otomatis memeriksa tampilan dan konsistensi data. Seluruh warna kabel, nilai ukur, orientasi terminal, SOP dan perbedaan tahun produksi 2006–2015 masih memerlukan konfirmasi pada varian yang sesuai. Perbedaan sisi sensor dan harness sengaja tetap ditandai. Gambar aplikasi tidak dapat dijadikan satu-satunya dasar pengukuran.

## Perubahan CBR yang terbatas

Rujukan MANUAL tidak lagi muncul di tabel kasus terverifikasi atau menampilkan persentase kemiripan di hasil manual. Algoritma lama masih dapat memakai bobot internal untuk urutan rujukan. Audit bobot CBR, penanganan kasus latihan, migrasi IndexedDB, impor dan ekspor serta penyatuan cakupan pencarian akan dikerjakan terpisah. Data perangkat yang sudah ada tidak dimigrasikan dalam tahap ini.

## Cara mengulang pengujian

Dari folder AGOS-JB420, jalankan validator dengan Python. Dua pengujian browser memerlukan Playwright dan Chromium. Pengunduhan dependensi hanya diperlukan untuk pengujian otomatis.

```shell
python -X utf8 scripts/validate_dtc_data.py
python -m pip install playwright
python -m playwright install chromium
python -X utf8 scripts/test_jb420_browser.py
python -X utf8 scripts/test_jb420_interaction.py
```

Gunakan variabel lingkungan AGOS_CHROMIUM jika memakai Chromium yang sudah tersedia di lokasi khusus. AGOS_QA_JSON dapat diisi jalur hasil JSON baru. Pengujian memakai profil browser baru dan server lokal sementara. Skrip interaksi sengaja menyebabkan satu respons 503 untuk menguji pemulihan foto.

Lihat [hasil per DTC](QA-94-DTC.json), [validasi](uji-m1.2/validasi.txt), [interaksi](uji-m1.2/interaksi.txt), [contoh zoom P0302](uji-m1.2/u360svg.png), [C36](uji-m1.2/P0030sim-connector-svg.png) dan [tabel G24](uji-m1.2/P1623table-wiring-pinouts.png).
