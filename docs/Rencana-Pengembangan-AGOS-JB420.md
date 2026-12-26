# Rencana pengembangan AGOS Smart Diagnostik JB420

**26 Desember 2026 · Suzuki Grand Vitara JB420 J20A · Acuan v4.0.0-M1.2.2**

**Keputusan produk** — Opsi C disetujui. Mekanik mendapat panduan langkah demi langkah dan bisa bertanya kepada AI dalam kasus yang sama. Prioritas saat ini adalah menguji integrasi M1.2.2 di proyek lokal. Fitur AI masih dalam rencana.

## Pekerjaan sekarang

Paket uji M1.2.2 sudah diuji pada salinan terpisah. Pemilik belum mengirimkannya ke Antigravity. Hasil integrasi pada komputer bengkel belum tersedia. Tahap setelah M1.2.2 di bawah ini merupakan usulan urutan pengembangan, tanpa jadwal rilis.

**Instruksi untuk Antigravity**

> Kerjakan hanya integrasi dan uji lokal M1.2.2. Baca MULAI-DI-SINI.md dan docs/KOREKSI-M1.2.2.md dari paket baru. Periksa versi pada web/version.json, status Git serta pekerjaan lokal. Gunakan cabang uji atau salinan terpisah. Jika basisnya M1.2.1, jalankan git apply --check pada patch M1.2.1 ke M1.2.2 dari paket baru. Terapkan bila cocok. Jika sudah M1.2.2, langsung verifikasi tanpa mengulang patch. Jika ada konflik atau basis berbeda, pertahankan pekerjaan lokal, laporkan selisih dan uji salinan baru secara terpisah.
>
> Sertakan dokumen rencana ini di folder docs proyek uji. Jika sudah ada rencana lain, pertahankan keduanya untuk ditinjau. Jalankan validator, tes cakupan dan uji browser sesuai dokumen koreksi. Tampilkan versi di Pengaturan. Laporkan hasil tiap tes, tes yang belum berjalan, konflik, dan tangkapan layar dengan data buatan. Jangan mengubah main, melakukan push atau deployment, membuat APK, menghapus data situs, memulai M1.3 atau menghubungkan AI.

Patch hanya memuat perubahan aplikasi dan skrip. Rencana ini disertakan secara terpisah dalam folder docs. Jangan menyalin seluruh paket di atas repositori lama.

### Daftar uji penerimaan M1.2.2

Gunakan profil uji dengan data buatan. Kolom terakhir diisi setelah pemeriksaan di komputer bengkel.

| Yang diuji | Hasil yang diharapkan | Uji di bengkel |
|---|---|---|
| Versi dan pembaruan | Pengaturan menampilkan v4.0.0-m1.2.2. Draf uji tetap ada pada alamat dan profil yang sama. Jika cache baru selesai dipasang, muat ulang sekali. | Belum diuji |
| P0037 | Ringkasan awal menunggu pemeriksaan. Pilihan tindakan tersedia. Mengubah bukti membatalkan konfirmasi sebelumnya. | Belum diuji |
| P0037 dan P0302 | Saat pindah kode, temuan dan konfirmasi tetap terpisah dalam sesi yang sama. | Belum diuji |
| Dua tombol info CBR | Pada profil baru terlihat 0 kasus mekanik dan 14 contoh latihan. Latihan tidak ikut menentukan skor kasus. | Belum diuji |
| C1021, P0302, P9999 | Hanya P0302 membuka wiring. Kode arsip dan kode asing tetap diberi keterangan. | Belum diuji |
| Luring | Setelah aset siap, buka diagram dari Diagnosa dan Atlas tanpa internet. | Belum diuji |

Untuk tinjauan jarak jauh, gunakan ringkasan hasil tes dan tangkapan layar tanpa identitas pelanggan. Alamat localhost hanya dapat diakses dari lingkungan yang menjalankan aplikasi.

## Tahap pengembangan berikutnya

| Tahap | Hasil untuk mekanik | Cara menilai hasil |
|---|---|---|
| M1.3 · Multi-DTC | Status per kode, dugaan bersama atau terpisah, prioritas beralasan, perbandingan scan awal dan ulang. | Ubah satu status dari Current ke History dan periksa perubahan saran. Balik urutan input tanpa mengubah bukti. |
| M1.4 · Jalur kelistrikan | Fungsi kabel, titik asal dan tujuan, gambar soket, jalur yang disorot, kondisi ukur dan halaman manual. | Mekanik dapat membedakan dua kabel berwarna sama dan menemukan kedua terminal tanpa menebak. |
| M1.5 · Interpretasi hasil | Mekanik mengisi hasil ukur, satuan dan kondisi uji. AGOS menunjukkan dugaan yang didukung, melemah atau masih perlu bukti. | Hasil pengukuran yang belum lengkap atau standar yang bertentangan tidak menghasilkan vonis komponen rusak. |
| M1.6 · AI berbasis manual | AI mencari bagian manual yang relevan dengan kendaraan, mesin, modul dan DTC, lalu menyebut sumber jawabannya. | Uji pertanyaan yang memiliki sumber, salah varian dan yang tidak terjawab. Pastikan pin dan nilai teknis dapat ditelusuri. |
| M1.7 · Opsi C | Panduan interaktif dan percakapan AI menggunakan satu catatan kasus. Kasus bengkel terverifikasi yang relevan dapat menjadi pembanding. | Berpindah dari panduan ke percakapan dan kembali tanpa mengetik ulang. Uji kehilangan jaringan dan pemisahan antarkasus. |

## Keputusan yang dibawa ke M1.3

- Bedakan **didukung katalog**, **Current dari scanner**, dan **kasus yang dikonfirmasi mekanik**. Jangan memasukkan kode dari keluhan sebagai hasil scan.
- Catat status asli dari ThinkDiag 2 atau Diagzone Pro per kode, modul, kendaraan dan sesi. Bila tidak jelas, biarkan mekanik memilih “Tidak diketahui”.
- Pertahankan History untuk dicocokkan dengan keluhan dan gangguan yang kadang muncul. Simpan kondisi saat gangguan tercatat bila tersedia. Tidak ada reset otomatis. Bedakan “belum muncul kembali” dari “modul belum dipindai”.
- Pisahkan peringatan risiko dari urutan diagnosis. Gunakan prosedur OEM untuk modul terkait. Bila urutan deteksi tidak diketahui, jangan menebaknya dari urutan input.
- Gunakan empat pola dalam draf Multi-DTC sebagai contoh uji sampai sumber dan varian ditinjau. Beri tempat untuk beberapa penyebab sekaligus dan kode yang belum terjelaskan. Kemiripan warna kabel atau skor CBR saja tidak membuktikan hubungan.
- Sejak M1.3, setiap dugaan jalur perlu menjelaskan fungsi, komponen asal dan tujuan sejauh sudah terverifikasi. Bila pemetaan belum lengkap, tampilkan bagian yang masih perlu diperiksa di manual. M1.4 melengkapi visualisasi dan audit seluruh jalur.

## Contoh untuk audit sebelum memakai batas ukur

Pada P0122 dan P0222, keterangan “WHT putus” terlalu singkat. Contoh penjelasan yang perlu diuji untuk JB420 J20A ialah dugaan gangguan pada suplai referensi bersama sensor posisi throttle utama dan sekunder. Diagram 9A-47 memperlihatkan kabel putih dari konektor ECM C37 pin 53 ke soket throttle body C11 pin 5. Pada halaman yang sama ada kabel putih lain di rangkaian pedal gas. Tampilkan identitas soket, orientasi gambar, dan sumber sebelum mekanik memilih titik pemeriksaan.

**Temuan terbuka** — Katalog M1.2.2 mencantumkan 4,5–5,5 V pada deskripsi suplai TPS, sedangkan prosedur P0122 dalam manual Indonesia Bab 1A-89 memakai 4–6 V dalam kondisi uji tertentu. Cocokkan titik ukur, posisi konektor, kondisi kontak, acuan ground dan varian sebelum menggunakan batas tersebut untuk penilaian otomatis. Simpan rujukan untuk tiap kondisi. Jangan mengganti semua nilai sekaligus. Data teknis dalam paket ini tidak diubah.

Rujukan proyek meliputi manual Suzuki Indonesia Vol. 1 Bab 1A-1, 1A-5, 1A-17, 1A-88 hingga 1A-90 dan 1A-105 hingga 1A-107, serta diagram Vol. 2 Bab 9A-47. Pertahankan ketentuan verifikasi dalam docs/RULES.md. Uji perangkat lunak tidak membuktikan kesesuaian pada kendaraan tertentu.

## Cara kerja opsi C yang disetujui

1. **Panduan** — Mekanik membuka kasus, memilih status tiap DTC dan melihat pemeriksaan berikutnya beserta alasan. Sediakan tombol besar “Sesuai”, “Menyimpang”, “Belum diukur” dan “Tanya AI”. Gunakan input angka bila hasil ukurnya diperlukan.
2. **Percakapan** — Mekanik bisa bertanya “Mengapa dua kode ini diperiksa bersama?” atau “Di mana ujung kabel ini?”. AI menjelaskan berdasarkan bukti yang tersedia, menautkan manual, wiring dan data scanner yang sesuai. Bila sumber tidak cukup, sebutkan yang belum diketahui.
3. **Kembali ke panduan** — Pertahankan langkah terakhir, hasil ukur, dan DTC yang sedang dipilih. AI boleh mengusulkan langkah. Mekanik yang mengonfirmasi temuan, diagnosis akhir, tindakan yang benar-benar dilakukan dan penyelesaian kasus. Jangan menjadikan percakapan sebagai bukti perbaikan.
4. **Saat internet terputus** — Panduan dasar, pencarian DTC, diagram, aturan lokal dan riwayat pribadi tetap tersedia. Tunjukkan bila percakapan daring tidak tersedia. Jangan mengirim data otomatis ketika koneksi kembali.

### Batas pengembangan

- Simpan riwayat kasus pada perangkat masing-masing mekanik. Untuk layanan AI daring, usulkan pratinjau dan persetujuan sebelum mengirim data teknis minimum yang sudah disamarkan. Jangan mengirim seluruh riwayat atau identitas pelanggan.
- Mulai dengan pencarian sumber manual sebelum menyusun jawaban AI (RAG). Pisahkan data menurut kendaraan dan edisi manual agar merek lain bisa ditambahkan kelak. Pemilihan penyedia dan pelatihan model belum diputuskan.
- Pertahankan aturan lokal dan data OEM sebagai acuan teknis. Jika terjadi konflik, perlihatkan rujukan dan tahan kesimpulan otomatis. Bedakan temuan, dugaan, usulan dan pekerjaan yang telah terbukti.
- Untuk skripsi, pertahankan fokus pada kelayakan dan respons mekanik. Catat versi yang benar-benar diuji. Rencana AI dan pengembangan lanjutan tidak otomatis menjadi fitur yang dinilai.
