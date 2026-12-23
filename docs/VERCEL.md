# AGOS 3.3 · Uji web dan akses riset

Gunakan akar paket Vercel yang memuat vercel.json, web, api dan lib. Jalankan dahulu sebagai pratinjau terpisah dari produksi. Pilih framework Other dan direktori keluaran dist. Pertahankan api dan lib di luar web. Perintah node build-vercel.mjs membangun dist dari daftar aset yang disetujui. Folder web berisi aset aplikasi, katalog latihan, gambar serta indeks nomor halaman publik. Periksa hak penggunaan materi tersebut sebelum dipublikasikan. Dua buku PDF pribadi dan indeks teks lengkap tidak disertakan.

## Konfigurasi admin uji

Server menggunakan satu kunci admin dan layanan Upstash Redis REST. Buat penyimpanan terpisah untuk pratinjau. Atur tiga variabel lingkungan pada server Vercel dan buat deployment pratinjau baru.

| Variabel | Isi |
|---|---|
| AGOS_ADMIN_KEY | Nilai acak unik minimal 32 karakter. Simpan di pengelola kata sandi. |
| UPSTASH_REDIS_REST_URL | URL HTTPS REST yang diberikan penyedia untuk basis data uji |
| UPSTASH_REDIS_REST_TOKEN | Token REST baca dan tulis milik basis data uji |

Jangan taruh rahasia di berkas web, APK, repositori, maupun percakapan. Hindari awalan publik pada nama variabel. Jika variabel tidak lengkap, permintaan riset ditolak. Kunci admin hanya dimasukkan lewat menu Riset pada domain HTTPS milik Anda. PIN tindakan lokal AGOS tidak menggantikan kunci server. Data riset disimpan sebagai satu kumpulan dengan nomor revisi. Bila dua tab mengubah revisi sama, tab kedua harus masuk ulang. Batas versi uji 5.000 baris atau 1,5 juta karakter per kumpulan. Gunakan data fiktif dan hindari identitas dalam teks bebas. Tombol Keluar dari riset menghapus sesi di tab itu. Versi uji ini belum memiliki akun per orang atau audit akses lengkap.

## Uji sebelum digunakan

1. Tanpa masuk, cek bahwa isi riset tidak muncul. Uji kunci salah dan benar. Dengan kunci benar, buat satu draf fiktif dan cek kembali setelah keluar lalu masuk.
2. Periksa /pengetahuan.json dari alamat web. Isinya harus berupa indeks JB420 dengan 207 kode, volume, halaman dan bagian. Endpoint ini harus dapat dibaca HP tanpa mengirim kunci. Jika pratinjau dilindungi login Vercel, biarkan akses riset tetap terlindungi dan gunakan salinan indeks di alamat uji terpisah untuk tes perangkat.
3. Di aplikasi mekanik, buka Kasus saya, lalu Perbarui indeks dari web. Masukkan alamat utama HTTPS. Tekan Periksa pembaruan. Jika versi sama, indeks yang terpasang dipertahankan.
4. Pastikan penambahan kasus di HP tidak mengubah data riset. Uji di dua HP sebelum melibatkan mekanik.

Untuk merevisi nomor halaman, ubah CSV rujukan pada proyek sumber setelah meninjau PDF yang sesuai. Naikkan nomor revision pada scripts/referensi.py, jalankan generator dan buat ulang paket Vercel. Paket web hanya memperbarui indeks lokasi. Distribusi algoritma, manual lengkap atau aturan diagnosis memerlukan rilis tersendiri.

## Peralihan dari v2.3.1

Cabang uji memakai `node build-vercel.mjs` dari akar repositori. Hasil web ada di `dist`, dengan fungsi riset di `api/riset.mjs`. Periksa pengaturan proyek agar tidak menimpa konfigurasi di `vercel.json`. Folder manual pribadi dan database lokal tidak diperlukan untuk build.

Versi ini tidak menyediakan rute FastAPI lama `/api/v1` di Vercel. Kode Python tetap ada di `backend`. Sebelum rilis, periksa klien lama yang mengandalkan rute itu dan pertahankan layanannya secara terpisah atau migrasikan klien jika masih dipakai. Periksa juga kebutuhan pemindahan data riset lama. Tidak ada migrasi otomatis ke Redis.

Alur GitHub Actions untuk APK dijalankan secara manual dan menyimpan hasil sebagai artefak uji. Uji APK pada dua perangkat terpisah. Gunakan alamat Preview saat menguji pembaruan indeks supaya pengujian tidak bergantung pada versi produksi.

Uji pratinjau dengan kasus fiktif. Contoh simulasi tersedia di kode sumber. Jangan masukkan data pelanggan, PDF pribadi atau indeks teks lengkap manual ke Git. Jika uji gagal, pertahankan versi produksi yang sedang aktif.
