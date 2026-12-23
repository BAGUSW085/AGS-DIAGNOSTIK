# Hasil uji pemisahan kasus

Pengujian otomatis menggunakan data fiktif pada 24 Desember 2026. Ruang lingkup penelitian tetap kelayakan produk dan respons mekanik.

| Pemeriksaan | Hasil |
|---|---|
| P0302 dengan keluhan sama di profil A dan B | Setiap profil hanya menerima diagnosis akhir dari kasusnya sendiri. |
| Profil baru dan mode simulasi di Android JS | Nol kasus bawaan. Draf dan permintaan simulasi tidak menghasilkan pembanding pribadi. |
| Login admin daring pada layanan tiruan | Kunci salah ditolak. Kunci uji memuat 34 simulasi. Data admin tidak tampil di A maupun B. |
| Cadangan | Ekspor JSON dan Excel melalui browser berhasil. Status verifikasi dan nilai nol terjaga setelah pemulihan JSON. Ruang salah dan pemulihan menimpa data ditolak. |
| Migrasi lokal | Kasus lama hanya masuk atas pilihan pengguna dan menjadi draf. |
| Pembaruan indeks | Empat permintaan GET pada alamat indeks, tanpa isi kasus. Revisi baru dipasang, revisi lama, kumpulan kosong dan muatan bercampur ditolak. P0302 merujuk PDF 169. |
| API riset | Fungsi Node diuji dengan pengganti layanan penyimpanan. Permintaan tanpa konfigurasi, akses salah, konflik revisi dan data di luar cakupan ditolak. |
| Regresi | 42 skenario pada web, JS Android dan Python. Hasil teratas web dan Python sama. Perbedaan Android hanya terjadi pada skenario simulasi. |
| Katalog | 207 entri lolos pemeriksaan struktur. Sebanyak 121 konektor tetap ditahan. Validasi teknis masih diperlukan. |
| Pustaka dan PWA lokal | Impor PDF, duplikat, pemilahan berdasarkan cakupan, pemulihan cache, akses dua PDF dan tujuh gambar tanpa jaringan lulus. |

## Batas hasil

Penyimpanan Upstash dan Vercel produksi belum dihubungkan. Uji antarmuka mekanik berjalan di Chromium dengan profil berbeda. Pembuatan APK, pemilih berkas Android, uji instalasi dan pengujian pada dua HP fisik belum dilakukan. Perubahan pada templat Java dan manifest baru diperiksa melalui pembentukan berkas serta pembacaan XML. Hasil ini belum mengukur akurasi perbaikan atau respons manusia.

Koneksi web ke aplikasi pada tahap ini hanya mencakup indeks lokasi 207 DTC JB420. Tidak ada pembaruan otomatis PDF lengkap, parameter scanner, algoritma atau data kasus. Penggantian perangkat dilakukan secara manual. Aplikasi tidak menyediakan pemisahan pengguna dalam satu instalasi HP yang digunakan bersama. Ruang lokal bergantung pada kapasitas penyimpanan browser atau WebView.
