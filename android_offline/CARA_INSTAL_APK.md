# Pembuatan APK mekanik 3.3.0-uji1

Paket ini berisi sumber Capacitor. Untuk mencoba alur tanpa membuat APK, buka www/index.html dari komputer. Pengujian browser tidak mencakup izin dan pemilih dokumen Android.

## Pembuatan paket uji

Sumber berisi alur GitHub Actions manual di .github/workflows/build_apk_offline.yml. Untuk repositori pengembangan privat yang sudah disiapkan, keluarkan dahulu web/manual-lokal, dokumen pelanggan, cadangan, dan rahasia dari unggahan. Gunakan data contoh bawaan yang dibutuhkan generator. Jalankan alur Build Android APK Offline dari Actions. Hasilnya berupa artefak debug yang perlu diunduh dan diekstrak. Alur ini tidak menerbitkan rilis.

Sebagai alternatif, dari akar proyek dengan Python 3.12, Pillow, Node 20, JDK dan Android SDK yang sesuai, jalankan langkah berikut. Jika folder android sudah ada, lewati perintah penambahan platform.

```bash
python scripts/referensi.py
python android_offline/tools/export_data.py
python android_offline/tools/sync_web_to_offline.py
python scripts/validate_dtc_data.py
cd android_offline
npm install
npx cap add android
npx cap sync android
python tools/patch_android_project.py
cd android
./gradlew assembleDebug
```

Di Windows, gunakan gradlew.bat assembleDebug. Hasil berada di android_offline/android/app/build/outputs/apk/debug/app-debug.apk. Uji pada HP khusus pengembangan. Jangan menghapus aplikasi lama yang berisi kasus sebelum membuat serta memeriksa cadangan. Pembaruan di tempat memerlukan identitas aplikasi dan kunci penandatanganan yang sama. Kunci debug hasil build berbeda dapat menghalangi pemasangan sebagai pembaruan. Rilis sungguhan memerlukan pengelolaan kunci tersendiri.

## Pemeriksaan perangkat

1. Buka Kasus saya. Pastikan tidak ada contoh penelitian. Ganti PIN tindakan awal 1234. Profil mekanik menggunakan penyimpanan WebView lokal untuk satu mekanik per instalasi. Orang yang berbagi profil HP juga berbagi kasus.
2. Coba simpan draf, verifikasi hasil, cari ulang dengan kode serta keluhan yang sama lalu buka aplikasi tanpa koneksi. Jangan memakai data pelanggan untuk pengujian.
3. Uji ekspor Excel dan cadangan JSON lewat pemilih berkas. Pilih lokasi pribadi. Cadangan tidak dienkripsi. Excel hanya untuk dokumentasi dan impor draf dari lembar AGOS_PRIBADI. Pulihkan JSON pribadi pada HP uji kosong untuk menjaga status dan rincian kasus. Jangan menggabungkan cadangan dua mekanik. Format lama tidak otomatis dipulihkan. Jika data lama masih berada dalam penyimpanan aplikasi lama yang sama, gunakan Tinjau kasus versi lama untuk menyalinnya sebagai draf pada ruang kosong.
4. Periksa pembaruan indeks melalui alamat HTTPS tepercaya. Coba pula dalam mode pesawat dan pastikan indeks terakhir serta riwayat pribadi tetap tersedia.
5. Bandingkan dua HP. Pastikan kasus pertama tidak pernah muncul pada HP kedua atau di ruang riset. Uji juga pembaruan APK dengan kunci yang sama. Penghapusan data aplikasi, penghapusan instalasi, dan kehilangan perangkat berpotensi menghapus riwayat lokal.
