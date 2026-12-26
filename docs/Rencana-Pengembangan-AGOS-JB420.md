# Rencana pengembangan AGOS Smart Diagnostik JB420

**27 Desember 2026 · Suzuki Grand Vitara JB420 J20A · Paket lokal v4.0.0-m1.6**

## Status proyek

Pada [pratinjau Vercel M1.5](https://ags-diagnostik-git-v4-jb420-m1-5-test-bagusw085.vercel.app/) masukan “belum diukur” tidak menambah dukungan. Perubahan status dan pemeriksaan satuan berjalan sesuai skenario uji. [Paket lokal M1.6](UJI-M1.6.md) menambahkan Tanya Manual untuk menelusuri rujukan sesuai pertanyaan dan hasil scan. Baca [panduan paket](../MULAI-DI-SINI.md) untuk mencoba.

**Keputusan produk** — Opsi C tetap menjadi tujuan. M1.6 mengenali topik pertanyaan menggunakan model klasifikasi lokal. Jawaban disusun dari katalog dan aturan. Tahap M1.7 direncanakan menghubungkan panduan dan pertanyaan lanjutan dalam satu sesi kasus. Belum ada layanan AI eksternal.

## Uji lapangan yang masih diperlukan

- Uji Tanya Manual di ponsel mekanik. Catat topik yang dimaksud, topik yang terpilih, alasan jawaban ditahan dan kemampuan mekanik menemukan sumber tanpa arahan.
- Validasi tiap rujukan dengan ahli. Mulai dari jalur yang paling sering ditanyakan dan pisahkan hasil simulasi dari kasus bengkel.
- Periksa tampilan dan nama 8 parameter Data Scan Tool pada ThinkDiag 2 dengan Diagzone Pro. Cocokkan satuan dan kondisi untuk setiap pilihan sebelum menambah cakupan.
- Uji apakah mekanik dapat mengenali bahwa nilai TP pada scanner dan tegangan suplai di soket memiliki prosedur dan acuan berbeda. Catat jika penjelasan perlu disederhanakan.
- Uji tab P0102 pada urutan masukan P0302, P0171, P0102. Uji P0123 dan P0223 dengan Current lalu History. Pastikan petunjuk B.1, B.2 dan SOP sesuai kode yang sedang dibuka.
- Periksa kesesuaian panduan pada kode di luar 16 kode koreksi sebelum memakainya untuk panduan bengkel.
- Minta mekanik menguji satu pasangan Current, lalu mengganti salah satunya menjadi History dan menjelaskan perubahan saran dengan kata-kata sendiri.
- Cocokkan format contoh yang sudah disamarkan dengan keluaran ThinkDiag 2 dan Diagzone Pro untuk kendaraan dan modul yang sama. Jangan menganggap format tempel uji universal.
- Tinjau empat aturan kandidat bersama teknisi ahli, termasuk edisi manual, varian, titik asal dan tujuan, kondisi ukur serta konflik standar TPS. Catat aturan yang perlu ditahan.
- Uji ulang perbandingan dua sesi oleh mekanik serta cadangan lokal menggunakan data buatan. Periksa kemungkinan tertukarnya dua kendaraan dengan tipe dan tahun sama.
- Pertahankan kasus bengkel dan catatan scan hanya pada perangkat mekanik. Catat versi dan alamat saat pengambilan data skripsi.

## Tahap pengembangan

| Tahap | Hasil untuk mekanik | Cara menilai hasil |
|---|---|---|
| M1.3.1 · Pratinjau Vercel | Status per kode, dugaan bersama atau terpisah, prioritas beralasan, perbandingan scan awal dan ulang. | Ubah satu status dari Current ke History dan periksa perubahan saran. Balik urutan input tanpa mengubah bukti. |
| M1.4 · Pratinjau Vercel jalur kelistrikan | Indeks pin, penelusuran empat pola di dua diagram OEM, catatan bukti tiap dugaan dan perbandingan pola. | Mekanik dapat membedakan dua kabel berwarna sama dan menemukan kedua terminal tanpa menebak. |
| M1.5 · Pratinjau Vercel hasil scanner | Pembacaan 8 parameter untuk 16 kode, penilaian terpisah per dugaan dan perbandingan scan ulang. | Uji kondisi berbeda, salah satuan, catatan sementara dan perubahan status. Mekanik perlu bisa membedakan nilai di luar acuan dari penyebab yang telah dibuktikan. |
| M1.6 · Uji lokal Tanya Manual | Model pemilah topik dan jawaban bersumber dari katalog 94 DTC, 16 panduan rinci dan scan saat ini. | Periksa 7 topik, pertanyaan salah varian, sumber tidak cocok, perubahan status, privasi dan jawaban yang belum dikenali. |
| M1.7 · Opsi C | Panduan interaktif dan percakapan AI menggunakan satu catatan kasus. Kasus bengkel terverifikasi yang relevan dapat menjadi pembanding. | Berpindah dari panduan ke percakapan dan kembali tanpa mengetik ulang. Uji kehilangan jaringan dan pemisahan antarkasus. |

## Acuan desain Multi-DTC

- Bedakan **didukung katalog**, **Current dari scanner**, dan **kasus yang dikonfirmasi mekanik**. Jangan memasukkan kode dari keluhan sebagai hasil scan.
- Catat status asli dari ThinkDiag 2 atau Diagzone Pro per kode, modul, kendaraan dan sesi. Bila tidak jelas, biarkan mekanik memilih “Tidak diketahui”.
- Pertahankan History untuk dicocokkan dengan keluhan dan gangguan yang kadang muncul. Simpan kondisi saat gangguan tercatat bila tersedia. Tidak ada reset otomatis. Bedakan “belum muncul kembali” dari “modul belum dipindai”.
- Pisahkan peringatan risiko dari urutan diagnosis. Gunakan prosedur OEM untuk modul terkait. Bila urutan deteksi tidak diketahui, jangan menebaknya dari urutan input.
- Gunakan empat pola dalam draf Multi-DTC sebagai contoh uji sampai sumber dan varian ditinjau. Beri tempat untuk beberapa penyebab sekaligus dan kode yang belum terjelaskan. Kemiripan warna kabel atau skor CBR saja tidak membuktikan hubungan.
- Sejak M1.3, setiap dugaan jalur perlu menjelaskan fungsi, komponen asal dan tujuan sejauh sudah terverifikasi. Bila pemetaan belum lengkap, tampilkan bagian yang masih perlu diperiksa di manual. M1.4 mencakup dua halaman diagram dan empat pola kandidat. Jalur lainnya perlu audit tersendiri.

## Contoh untuk audit sebelum memakai batas ukur

Pada P0122 dan P0222, keterangan “WHT putus” terlalu singkat. Contoh penjelasan yang perlu diuji untuk JB420 J20A ialah dugaan gangguan pada suplai referensi bersama sensor posisi throttle utama dan sekunder. Diagram 9A-47 memperlihatkan kabel putih dari konektor ECM C37 pin 53 ke soket throttle body C11 pin 5. Pada halaman yang sama ada kabel putih lain di rangkaian pedal gas. Tampilkan identitas soket, orientasi gambar, dan sumber sebelum mekanik memilih titik pemeriksaan.

**Temuan terbuka** — Katalog M1.2.2 mencantumkan 4,5–5,5 V pada deskripsi suplai TPS, sedangkan prosedur P0122 dalam manual Indonesia Bab 1A-89 memakai 4–6 V dalam kondisi uji tertentu. Cocokkan titik ukur, posisi konektor, kondisi kontak, acuan ground dan varian sebelum menggunakan batas tersebut untuk penilaian otomatis. Simpan rujukan untuk tiap kondisi. Jangan mengganti semua nilai sekaligus. Acuan pengukuran fisik tersebut tidak dimasukkan ke pembanding scanner. M1.5 hanya membandingkan kanal TP dari tabel Data Scan Tool Bab 1A-36 untuk kasus ini.

Rujukan proyek meliputi manual Suzuki Indonesia Vol. 1 Bab 1A-1, 1A-5, 1A-17, 1A-34 hingga 1A-36, 1A-88 hingga 1A-90 dan 1A-105 hingga 1A-107, serta diagram Vol. 2 Bab 9A-47. Pertahankan ketentuan verifikasi dalam docs/RULES.md. Uji perangkat lunak tidak membuktikan kesesuaian pada kendaraan tertentu.

## Cara kerja opsi C yang disetujui

1. **Panduan** — Mekanik membuka kasus, memilih status tiap DTC dan melihat pemeriksaan berikutnya beserta alasan. Sediakan tombol besar “Sesuai”, “Menyimpang”, “Belum diukur” dan “Tanya AI”. Gunakan input angka bila hasil ukurnya diperlukan.
2. **Percakapan** — Mekanik bisa bertanya “Mengapa dua kode ini diperiksa bersama?” atau “Di mana ujung kabel ini?”. AI menjelaskan berdasarkan bukti yang tersedia, menautkan manual, wiring dan data scanner yang sesuai. Bila sumber tidak cukup, sebutkan yang belum diketahui.
3. **Kembali ke panduan** — Pertahankan langkah terakhir, hasil ukur, dan DTC yang sedang dipilih. AI boleh mengusulkan langkah. Mekanik yang mengonfirmasi temuan, diagnosis akhir, tindakan yang benar-benar dilakukan dan penyelesaian kasus. Jangan menjadikan percakapan sebagai bukti perbaikan.
4. **Saat internet terputus** — Panduan dasar, pencarian DTC, diagram, aturan lokal dan riwayat pribadi tetap tersedia. Tunjukkan bila percakapan daring tidak tersedia. Jangan mengirim data otomatis ketika koneksi kembali.

### Batas pengembangan

- Simpan riwayat kasus pada perangkat masing-masing mekanik. Untuk layanan AI daring, usulkan pratinjau dan persetujuan sebelum mengirim data teknis minimum yang sudah disamarkan. Jangan mengirim seluruh riwayat atau identitas pelanggan.
- Mulai dengan pencarian sumber manual sebelum menyusun jawaban AI (RAG). Pisahkan data menurut kendaraan dan edisi manual agar merek lain bisa ditambahkan kelak. Pemilihan penyedia dan pelatihan model generatif belum diputuskan. Model klasifikasi M1.6 memakai contoh buatan yang tersimpan di perangkat.
- Pertahankan aturan lokal dan data OEM sebagai acuan teknis. Jika terjadi konflik, perlihatkan rujukan dan tahan kesimpulan otomatis. Bedakan temuan, dugaan, usulan dan pekerjaan yang telah terbukti.
- Untuk skripsi, pertahankan fokus pada kelayakan dan respons mekanik. Catat versi yang benar-benar diuji. Rencana AI dan pengembangan lanjutan tidak otomatis menjadi fitur yang dinilai.
