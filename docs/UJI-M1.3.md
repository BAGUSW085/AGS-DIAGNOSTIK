# Uji lokal Multi-DTC · AGOS JB420 v4.0.0-m1.3

**26 Desember 2026 · Suzuki Grand Vitara JB420 J20A · Kandidat uji internal**

Paket ini melanjutkan salinan **AGOS-JB420-v4.0.0-m1.2.2-Antigravity.zip**. Alamat [pratinjau yang diperiksa](https://ags-diagnostik-git-v4-jb420-m1-2-2-test-bagusw085.vercel.app/) adalah versi M1.2.2. Pengujian M1.3 berjalan pada server lokal dan profil sementara. Tidak ada perubahan pada pratinjau, main, atau produksi.

## Dari temuan ke perbaikan

| Temuan di M1.2.2 | Perilaku yang diuji di M1.3 |
|---|---|
| Setelah berpindah P0037 ke P0302, label Ref masih P0037. Hal yang sama terjadi pada P0122 ke P0222. | Label manual, judul dan kategori mengikuti tab. Referensi kasus CBR tetap mengacu ke kasus terkait. |
| Ringkasan P0302 menyebut silinder 1 sampai 4. | Judul dan ringkasan P0301 sampai P0304 mengacu ke silinder masing-masing. P0300 mencakup gangguan acak atau beberapa silinder. |
| Kode dalam ruang lingkup disebut aktif sehingga bisa disangka Current. | Pemilih memakai “Kode didukung”. Status scanner dan verifikasi kasus memiliki kontrol terpisah. |
| Deskripsi kabel hanya menyebut warna, misalnya WHT. | Dalam pola uji, fungsi dan terminal dirangkai dari pin katalog. Pemetaan harus konsisten pada semua anggota pola. Periksa kembali kecocokannya di unit. |
| Standar ringkas TPS berpotensi disamakan dengan syarat salah satu langkah SOP. | Ada pengingat di Standar dan lembar cetak untuk mencocokkan titik ukur, sisi dan status konektor. Tidak ada perubahan nilai ukur atau keputusan otomatis. |

## Skenario mekanik

Setiap baris merupakan satu pemindaian ECM dengan data buatan. Masukkan satu kode per baris dengan format `ECM P0123 Current`. Modul dan status dapat diperbaiki langsung di panel. Kode yang hanya ada di keluhan tidak ikut menjadi observasi scanner.

| Masukan | Hasil yang diharapkan dan diamati |
|---|---|
| P0123 dan P0223 keduanya Current | Satu kelompok, dua dugaan yang dapat terjadi bersamaan. Mekanik dapat membuka jalur, SOP per kode dan Live Data. Tidak ada tindakan yang otomatis dikonfirmasi. |
| P0123 Current dan P0223 History | P0123 didahulukan. P0223 tetap terlihat. Panel meminta konfirmasi hubungan dan menyembunyikan dugaan kelompok. |
| P0302, P0171, P0102 semuanya Current | Tanpa bukti kronologi, urutan sementara P0102 → P0171 → P0302. P0302 didahulukan bila mekanik memilihnya sebagai kejadian pertama serta mengisi sumber. Peringatan lampu berkedip bergantung pada laporan mekanik. |
| P0123 dan P0223 keduanya History | Cocokkan dengan keluhan dan kejadian berulang. Simpan lalu bandingkan pemindaian sesuai SOP. Aplikasi tidak menghapus DTC dan tidak menyimpulkan kendaraan normal. |
| P0122 dan P0223 keduanya Current | Hubungan belum terbukti. Perbedaan kombinasi tidak diabaikan meskipun sama-sama terkait throttle. |
| Dua pola lengkap disertai P0302 | Muncul dua kelompok terpisah dan P0302 tetap di luar kedua kelompok. |

## Aturan kandidat dan batas pemakaian

Acuan proyek ialah *manual repair suzuki grand vitara 2012.pdf*, Bab 1A, edisi Indonesia 661 halaman. Rujukan halaman PDF dihitung dari 1. Cocokkan edisi dan diagram varian bersama teknisi ahli sebelum pemakaian lapangan. Keempat pola **candidate / UNVERIFIED**. Referensi pin berasal dari `connector.pins` di katalog JB420, tanpa penambahan terminal atau perubahan data OEM. Sumber diagram TPS terkait tercantum dalam rencana pengembangan, Bab 9A-47.

| Pola uji | Semua anggota | Bab dan halaman PDF | ID dokumen |
|---|---|---|---|
| JB420-TP-LOW | P0122, P0222 | 1A-88 (146), 1A-105 (163) | S5JB0A1104073, S5JB0A1104075 |
| JB420-TP-HIGH | P0123, P0223 | 1A-91 (149), 1A-108 (166) | S5JB0A1104074, S5JB0A1104076 |
| JB420-MAP-AC-LOAD | P0107, P0532, P1501 | 1A-70 (128), 1A-141 (199), 1A-154 (212) | S5JB0A1104021, S5JB0A1104051, S5JB0A1104093 |
| JB420-MAP-IAT-ECT-AC | P0108, P0113, P0118, P0533 | 1A-71 dan 1A-72 (129–130), 1A-79 (137), 1A-85 (143), 1A-143 (201) | S5JB0A1104022, S5JB0A1104025, S5JB0A1104028, S5JB0A1104052 |

- **Kebijakan uji AGOS** — Semua anggota harus Current pada satu pembacaan ECM JB420 J20A yang sama. Ini syarat konservatif aplikasi. Kesamaan warna, waktu tampilan atau urutan ketik tidak membuktikan penyebab. Jika alat melaporkan beberapa label, periksa data asli. Pilihan mekanik dapat memperjelas status tanpa menghapus teks masukan.
- **Prioritas sementara** — Bab 1A-1 halaman PDF 59. Bila bukti kronologi belum ada, kelompok A memuat kode mesin lain, B memuat P0171, P0172, P0401 dan P0402, C memuat P0300 sampai P0304. Anggota satu tingkat setara. Mekanik meninjau sumber kejadian dan instruksi khusus di SOP. Tidak ada penafsiran otomatis seluruh pengecualian manual. Aturan ini tidak berlaku untuk Bab 10C.
- **Sumber scan** — Mekanik memasukkan atau menempelkan hasil. Baris standar terbaca otomatis. Singkatan asing, kode yang tidak dikenali atau label gabungan perlu diperiksa. Kolom catatan menampung nilai, satuan dan kondisi sebagai teks. Belum diuji dengan berkas ekspor Diagzone Pro atau sambungan ThinkDiag 2.
- **Perbandingan** — Rekaman tersimpan berisi ID internal, identitas pekerjaan yang dimasukkan mekanik, kendaraan, waktu, data mentah dan observasi. Setiap scan ulang dibandingkan dengan scan awal yang dipilih. Hasil “muncul kembali” mensyaratkan penghapusan terkonfirmasi oleh mekanik pada modul itu dalam rentang waktu kedua scan dan kode kembali Current. Pencatatan penghapusan pada formulir perbandingan ini berlaku untuk satu modul per perbandingan. AGOS tidak berkomunikasi dengan ECU.
- **Penyimpanan** — Data berada di penyimpanan lokal profil browser dan alamat yang sama. Orang yang berbagi profil pada perangkat yang sama juga berbagi catatan. Gunakan profil berbeda untuk mekanik berbeda. Hasil perbandingan disimpan hanya jika dipilih. Riwayat scan terkait tetap berdiri sendiri bila kasus bengkel dihapus. Tautan bersifat pilihan saat menyimpan kasus dari diagnosis yang sama. Gunakan cadangan JSON untuk riwayat scan. Excel tetap untuk tabel kasus.
- **Batas hasil** — Pengujian ini menilai fungsi aplikasi. Kelayakan mekanis, pin fisik, nilai ambang, diagnosis kendaraan, Android WebView, APK, integrasi di PC bengkel dan Vercel M1.3 belum diuji. AI opsi C belum dihubungkan.

## Hasil uji perangkat lunak

Uji browser memakai Chromium 131 pada Linux, Playwright dan profil baru. Setelah pemasangan aset, koneksi browser diputus dan server lokal tidak melayani permintaan berikutnya pada pengujian luring. Data simulasi tidak berasal dari pelanggan.

| Pemeriksaan | Hasil | Bukti |
|---|---|---|
| Integritas data | 207 kode diperiksa, 0 peringatan dan 0 kesalahan. Salinan web dan aset Android yang diperiksa sinkron. | [Validator](uji-m1.3/validator.log) |
| Batas katalog | 84 mesin, 10 immobilizer, 113 arsip. Pengujian penyaring mencakup 10.622 pasangan. | [Cakupan](uji-m1.3/scope.log) |
| Empat pola | 34 permutasi lengkap cocok. Pada 366 variasi dengan satu anggota hilang, History atau modul lain, pola lengkap tidak aktif. Perbandingan, duplikasi, pemisahan sesi, cadangan dan pemulihan lulus. | [Logika](uji-m1.3/scan.log) |
| Panel Multi-DTC | Status, prioritas, pintasan, pembatalan konfirmasi, cetak, dua tema, 360/390/1366 piksel, tautan kasus, muat ulang dan profil kedua lulus. | [Antarmuka](uji-m1.3/scan_ui.log) |
| Alur per DTC | 94 kode lulus, tidak ada opsi tindakan otomatis. | [Diagnosa](uji-m1.3/diag-94.json) |
| Atlas | 94 pencarian dan foto layar penuh, 26 modul, 59 halaman, 50 WebP unik lulus. | [Atlas](uji-m1.3/atlas-94.json) |
| Ringkasan dan CBR | Salin, cetak, reset, latihan, draf, verifikasi dan ekspor lulus. | [Ringkasan](uji-m1.3/review.log) |
| Pemulihan aset | Kegagalan satu foto disimulasikan, foto dipulihkan dan dibuka luring. | [Interaksi](uji-m1.3/interaction.log) |
| Pembaruan lokal | Dari M1.2.2 pada alamat sama, draf dan pilihan latihan tetap tersimpan. Tab instalasi pertama bisa memerlukan sekali muat ulang. | [Tab lama](uji-m1.3/upgrade-lama.log) · [Tab pertama](uji-m1.3/upgrade-baru.log) |
| Integrasi | Patch lulus pemeriksaan Git. Setelah diterapkan, 235 berkas web, salinan Android dan skrip sama dengan paket mandiri. | [Pemeriksaan patch](uji-m1.3/patch.log) |

Tangkapan layar data sintetis tersedia untuk [360 piksel](uji-m1.3/pola-360.png), [390 piksel](uji-m1.3/pola-390.png), [1366 piksel](uji-m1.3/pola-1366.png) dan [perbandingan](uji-m1.3/perbandingan.png).

## Mengulang uji dan mengintegrasikan perubahan

Paket mandiri sudah versi M1.3. Patch hanya untuk salinan M1.2.2 yang sesuai. Bandingkan [33 berkas yang diubah](perubahan-m1.3.txt) sebelum integrasi. Dari akar cabang uji yang bersih, ganti nilai `$paket` sesuai lokasi ekstrak. Jalankan di PowerShell.

```powershell
$paket = "D:\AGOS-PENGEMBANGAN\02-HASIL-EKSTRAK\M1.3\AGOS-JB420"
$patch = Join-Path $paket "docs\AGOS-m1.2.2-ke-m1.3.patch"
git status --short
Get-Content .\web\version.json
git apply --check --whitespace=error "$patch"
```

Jika basis tepat dan pemeriksaan sukses, terapkan satu kali dengan `git apply --whitespace=error "$patch"`. Jika berbeda, pertahankan pekerjaan lokal. Uji paket mandiri sambil meninjau perbedaan. Simpan dokumen proyek lama bila ada perubahan khusus bengkel.

Gunakan Python 3.9+, Node.js 18+, Playwright dan Chromium. Jika alat uji belum tersedia gunakan `python -m pip install playwright` dan `python -m playwright install chromium` di lingkungan uji. Jalankan dari folder utama AGOS-JB420.

```powershell
python scripts/validate_dtc_data.py
node scripts/test_jb420_scope.cjs
node scripts/test_jb420_scan.cjs
python scripts/test_jb420_scan_ui.py
python scripts/test_jb420_review.py
python scripts/test_jb420_interaction.py
python scripts/test_jb420_browser.py
python scripts/test_jb420_atlas.py
$lama = "D:\AGOS-PENGEMBANGAN\02-HASIL-EKSTRAK\M1.2.2\AGOS-JB420\web"
python scripts/test_jb420_upgrade.py "$lama"
python scripts/test_jb420_upgrade.py "$lama" --tab-pertama
```

## Uji kelayakan dan respons mekanik

Berikan skenario buatan tanpa memberi tahu hasil yang diharapkan. Minta mekanik menjelaskan kode mana yang didahulukan, fungsi dan tujuan jalur, arti History, serta alasan kode yang belum terlihat belum memastikan perbaikan. Catat waktu menemukan SOP, kesalahan memilih kode, bagian yang memerlukan bantuan, dan komentar mekanik. Nilai kemudahan serta kejelasan dengan instrumen yang disepakati untuk skripsi. Jumlah tes perangkat lunak yang lulus tidak menyatakan akurasi diagnosis.

