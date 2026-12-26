# AGOS JB420 • Hasil uji M1.2.2

26 Desember 2026 | Uji perangkat lunak lokal | Suzuki Grand Vitara JB420 J20A

Lanjutkan pengujian internal. Paket ini mengatasi tiga temuan pada pratinjau M1.2.1. Pengujian tidak mencakup produksi, APK terpasang, alat scanner, kendaraan, data pelanggan asli atau validasi ulang manual.

## 1. Ringkasan, pilihan dan kasus selesai

Masukan pembanding memakai profil baru tanpa kasus, keluhan “Lampu check engine menyala”, satu kode setiap kali, JB420 tahun 2009, 75.000 km dan nilai scanner kosong. Pemeriksaan logika menggunakan paket lokal M1.2.1 dan M1.2.2. Uji browser memeriksa teks di layar dan salinan ke papan klip di M1.2.2.

| Pemeriksaan | M1.2.1 | M1.2.2 |
|---|---:|---:|
| Kode aktif yang diperiksa | 94 | 94 |
| Ringkasan otomatis mengambil judul tindakan pertama | 70 | 0 |
| Di antaranya, saran otomatis berawalan “Ganti” | 12 | 0 |

Kedua hitungan mengukur cara aplikasi menyusun teks. Tidak ada persentase akurasi diagnosis yang dapat disimpulkan dari tabel ini. [Lihat rincian per kode](uji-m1.2.2/ringkasan-94.md).

**Contoh P0037 sebelum pemeriksaan**

> Kode P0037 berkaitan dengan rangkaian pemanas sensor oksigen belakang. Kami perlu memeriksa kendaraan untuk memastikan penyebab dan menentukan tindakan yang sesuai.

- Opsi di B.2 tersedia bagi mekanik tanpa pilihan otomatis. Mekanik bisa memilih, membatalkan semua pilihan atau memilih beberapa opsi. Untuk menyertakan usulan di ringkasan, tulis temuan dan centang konfirmasi. Konfirmasi tidak mengukur kebenaran temuan dan tidak mengubah status verifikasi kasus.
- Mengubah temuan atau pilihan membatalkan konfirmasi. Pada Multi-DTC, kembali ke kode yang sama dalam hasil tersebut mengembalikan catatannya. Setelah mengganti isian diagnosis, memulai analisis lain atau melakukan Reset, periksa kembali semua temuan. Catatan sesi tidak menjadi data kasus permanen. Data yang sudah disalin ke papan klip atau dicetak tidak dapat ditarik kembali oleh aplikasi.
- Bila rujukan manual muncul dari kata kunci gejala, ringkasan tidak mengklaim bahwa kode telah dibaca scanner. Pilihan tindakan yang berasal dari dugaan gejala tidak dimasukkan ke teks pelanggan.
- Bagian usulan pada lembar kerja menunggu konfirmasi. Lembar kerja mekanik tetap memuat informasi teknis dan langkah pemeriksaan. Di formulir kasus selesai, pemeriksaan fisik, diagnosis akhir dan tindakan yang telah dilakukan diisi mekanik. Aplikasi tidak memasukkan dugaan manual sebagai fakta.

## 2. Riwayat bengkel dan CBR

Kedua tombol CBR membuka satu dialog. Angka bersumber dari penyimpanan lokal. Pada profil baru, 14 contoh latihan tersedia terpisah dari 0 kasus mekanik. Tampilan contoh tidak memengaruhi peringkat, pencarian cepat, ekspor Excel lokal atau cadangan kasus. Kode kasus di luar cakupan JB420 tidak dijadikan pembanding bila seluruh kodenya berada di luar katalog aktif.

Rujukan manual mengikuti kode aktif di luar pemeringkatan. Riwayat mekanik yang sesuai cakupan tetap dapat dibandingkan, termasuk draf berlabel. Status terverifikasi memberi tambahan 2 poin persentase pada skor positif sampai maksimum 100%. Uji ini memeriksa perilaku antarmuka dan perhitungan contoh sintetis. Kelayakan bobot untuk penelitian, variasi kasus lapangan, pemindahan berkas pelanggan dan validasi seluruh alur impor atau pemulihan cadangan masih memerlukan uji tersendiri.

## 3. Penyaringan pencarian

Pencarian cepat memisahkan kode aktif, kode arsip dan kode tanpa entri sejak pembuatan pintasan. Kode scanner tetap dapat dilihat pada isian. Di Pustaka, pemilih beberapa DTC hanya menawarkan kode aktif dari indeks JB420. Pencarian teks pada PDF tambahan milik mekanik tetap tersedia. Sufiks scanner dua karakter dapat ditulis langsung atau setelah tanda penghubung.

| Masukan | Hasil yang diharapkan |
|---|---|
| C1021 P0302 P9999 | Hanya P0302 dapat membuka wiring. Ada keterangan untuk kode yang dilewati. |
| P030200 P0302-00 KLS-11 P0037 | P0302 dan P0037 tanpa duplikasi. |
| C1021, KLS-11, P9999 | Tidak ada hasil diagnosis aktif atau gambar lama. |
| Gejala kipas radiator | Tampak rujukan berdasarkan kata kunci. Ringkasan pelanggan tidak menyatakan bahwa scanner membaca P0480. |

## 4. Bukti uji dan batasannya

| Rangkaian uji | Hasil |
|---|---|
| [Validator katalog](uji-m1.2.2/validasi.txt) | 207 entri termasuk arsip, 0 galat dan 0 peringatan. Salinan berkas web yang diperiksa identik dengan aset Android. |
| [Penyaring dan mesin diagnosis](uji-m1.2.2/cakupan.txt) | 10.622 pasangan kode aktif dan arsip pada fungsi penyaring. Uji mesin menjalankan 113 kode arsip, 4 kode asing dan 1 alias secara tunggal serta dalam dua urutan campuran dengan P0037. |
| [Diagnosa dan Pustaka](uji-m1.2.2/diagnosa.txt) | 94/94 ringkasan awal, salin, diagram, zoom, dan tautan offline. [Hasil per DTC](uji-m1.2.2/diag-94.json). |
| [Pencarian Atlas](uji-m1.2.2/atlas.txt) | 94/94 kode, 26 modul dan 50 berkas WebP unik. Semua 113 arsip ditolak di Atlas. [Daftar foto](uji-m1.2.2/atlas-94.json). |
| [Interaksi](uji-m1.2.2/interaksi.txt) | Pemulihan satu foto yang diblokir dalam uji, pemilih koil, reset, SOP per DTC dan alur mesin tidak hidup. |
| [Tiga koreksi utama](uji-m1.2.2/koreksi.txt) | Dialog CBR pada 360, 390, 1024 dan 1366 piksel. Perubahan pilihan dan bukti, salin, dokumen cetak sebelum dikirim ke printer, pencarian campuran, draf buatan dan jumlah kasus. |
| [Pembaruan biasa](uji-m1.2.2/pembaruan.txt) | Satu alamat lokal berganti versi. Isi satu draf buatan dan preferensi latihan tidak berubah. Dua foto bisa dibuka luring. |
| [Tab pemasangan awal](uji-m1.2.2/pembaruan-tab-pertama.txt) | Saat pembaruan dipilih segera di tab pertama M1.2.1, muat ulang sekali setelah unduhan selesai. Tidak perlu menghapus penyimpanan situs. |
| [Penerapan patch](uji-m1.2.2/patch.txt) | Pada paket awal M1.2.1, hasil penerapan identik dengan berkas aplikasi dan skrip M1.2.2. |

Pengujian memakai Chromium 131 dalam profil sementara di Linux. Pengujian luring dilakukan setelah cache siap, jaringan browser dimatikan dan server lokal menolak permintaan baru. Bila server tak terjangkau, pemeriksa versi menerima status luring tanpa menyimpan nomor versi lama sebagai data terbaru. Uji tidak memuat PDF pribadi atau mengirim informasi ke pelanggan. Emulasi ukuran layar tidak menggantikan uji ponsel nyata.

## 5. Integrasi dan pengulangan tes

Basis distribusi adalah paket AGOS-JB420-v4.0.0-m1.2.1.zip dengan SHA-256 `0a1e86ab185d923ad752c31a4f85a3dc5de3fcf045222341cfb7c5b7f6b98e8a`. [Patch untuk M1.2.1](AGOS-m1.2.1-ke-m1.2.2.patch) mengubah [30 jalur](perubahan-m1.2.2.txt) pada web, aset offline dan skrip. Catatan dan hasil uji tersedia dalam paket lengkap. Jika repositori berbeda dari basis, cocokkan perubahan manual dan pertahankan pekerjaan lokal.

Perintah berikut hanya untuk cabang uji lokal **M1.2.1**. Salin berkas patch ke folder induk proyek lama, lalu jalankan dari akar proyek lama.

```shell
git status --short --branch
git apply --check ../AGOS-m1.2.1-ke-m1.2.2.patch
git apply ../AGOS-m1.2.1-ke-m1.2.2.patch
git diff --check
```

Untuk mengulang tes pada versi yang sudah diperbaiki, gunakan Python 3.9+, Playwright, Chromium, dan Node.js 18+ untuk uji logika. Jika Playwright dan Chromium belum ada, siapkan melalui `python -m pip install playwright` dan `python -m playwright install chromium`. Variabel AGOS_CHROMIUM dapat diarahkan ke berkas eksekusi Chromium yang kompatibel.

```shell
python -X utf8 scripts/validate_dtc_data.py
node scripts/test_jb420_scope.cjs
python -X utf8 scripts/test_jb420_review.py
python -X utf8 scripts/test_jb420_browser.py
python -X utf8 scripts/test_jb420_atlas.py
python -X utf8 scripts/test_jb420_interaction.py
```

Dua uji pembaruan memerlukan folder **web** dari paket lama. Sesuaikan jalur dengan lokasi ekstraksi.

```shell
python -X utf8 scripts/test_jb420_upgrade.py ../M1.2.1/AGOS-JB420/web
python -X utf8 scripts/test_jb420_upgrade.py ../M1.2.1/AGOS-JB420/web --tab-pertama
```

Dokumen uji M1.2 dan M1.2.1 yang ikut disertakan adalah arsip historis. Gunakan hanya patch dari versi yang benar.
