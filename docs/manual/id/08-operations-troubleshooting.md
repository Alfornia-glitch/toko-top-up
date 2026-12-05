# Bab 8: Operasional, pemecahan masalah, dan glosarium

Bab ini ditujukan untuk superadmin teknis: orang yang memasang toko, menyiapkan konfigurasi server, dan memperbaiki masalah yang tidak dapat diselesaikan dari panel admin. Staf nonteknis dapat melewati bab ini.

## Dalam bab ini

- Penyiapan pertama
- Memberikan dan mencabut akses admin
- Daftar periksa operasional rutin
- Cadangan
- Pemecahan masalah
- Glosarium

---

## Penyiapan pertama

Jalankan langkah-langkah ini di folder proyek, setelah file konfigurasi server tersedia dan basis data dapat dijangkau. Jenis basis data diatur oleh `DB_PROVIDER` (`sqlite` atau `postgres`). Perintah dijalankan dengan `pnpm`.

### 1. Membuat tabel basis data

```bash
pnpm run db:push
```

Perintah ini membuat tabel untuk basis data yang dipilih. Pada basis data Postgres baru, perintah ini juga membuat skema yang digunakan aplikasi. Jalankan sekali sebelum hal lain, dan jalankan lagi setelah pembaruan yang mengubah struktur basis data.

### 2. Membuat superadmin pertama

```bash
pnpm run create-superadmin -- --email owner@example.com --name "Store Owner" --password 'use-a-long-passphrase'
```

| Flag atau variabel                      | Fungsi                                                            |
| --------------------------------------- | ----------------------------------------------------------------- |
| `--email` atau `SUPERADMIN_EMAIL`       | Wajib. Disimpan dalam huruf kecil.                                |
| `--name` atau `SUPERADMIN_NAME`         | Nama tampilan. Nilai awalnya adalah bagian email sebelum tanda @. |
| `--password` atau `SUPERADMIN_PASSWORD` | 8 sampai 128 karakter. Wajib untuk akun baru.                     |

Aturan dan perilaku:

- Flag lebih diutamakan daripada variabel lingkungan.
- Jika tidak ada kata sandi yang diberikan dan perintah dijalankan di terminal, perintah akan meminta kata sandi dengan pengetikan tersembunyi.
- Kata sandi tidak pernah dicetak.
- **Jika email sudah dimiliki pengguna**, pengguna tersebut dinaikkan menjadi superadmin, dibuka blokirnya, dan hanya diberi kata sandi baru jika Anda memasukkannya.
- Perintah ini tidak menulis entri audit dan tidak mengakhiri sesi yang ada dari pengguna yang dinaikkan.
- Perintah keluar dengan kode 1 dan mencetak alasannya saat gagal.

> **Perhatian:** Kata sandi yang diketik setelah `--password` akan tersimpan di riwayat shell Anda dan dapat terlihat di daftar proses selama perintah berjalan. Lebih baik gunakan variabel `SUPERADMIN_PASSWORD` atau prompt terminal tersembunyi. Hapus entri riwayat tersebut setelahnya.

Periksa hasilnya dari pesan yang dicetak: "Created superadmin ..." atau "Promoted existing user ... (role X -> superadmin ...)."

### 3. Opsional: memuat data demonstrasi

```bash
pnpm run seed:demo
```

Perintah ini menambahkan merek, kategori, 22 produk fiktif beserta varian, dan gambar produk yang dibaca dari folder gambar proyek. Perintah ini aman dijalankan ulang: perintah ini memperbarui baris yang dibuat sebelumnya.

Hal yang perlu diketahui:

- Perintah ini **tidak membuat akun pengguna**. Buat staf dengan langkah 2.
- Perintah ini tidak menulis entri audit.
- Perintah ini **mengganti gambar produk** setiap kali dijalankan, sehingga gambar yang Anda tambahkan ke produk demonstrasi akan tertimpa.
- File gambar yang hilang dihitung dalam ringkasan, tetapi tidak menghentikan proses.
- Jangan jalankan perintah ini di toko live yang memiliki produk asli yang ingin Anda pertahankan.

### 4. Opsional: menyiapkan penyimpanan media Supabase

```bash
pnpm run storage:setup
```

Membuat atau memperbarui bucket Supabase Storage publik yang disebutkan dalam konfigurasi, dengan batas 5 MiB dan jenis gambar yang diizinkan. Tidak melakukan apa pun jika RustFS adalah penyedia penyimpanan. Bucket RustFS harus mengizinkan pembacaan anonim, karena unggahan bersifat publik.

### 5. Memeriksa storefront dan admin

- Masuk sebagai superadmin di halaman masuk.
- Buka **Integrasi** dan pastikan setiap penyedia menampilkan status yang Anda harapkan.
- Buka **Pengaturan** dan ganti detail kontak demonstrasi.
- Buka **Metode pembayaran** dan pastikan minimal satu metode ditawarkan.

---

## Memberikan dan mencabut akses admin

### Menggunakan panel admin (disarankan)

1. Masuk sebagai superadmin.
2. Buka **Pengguna**, cari orangnya, dan buka profilnya.
3. Di kartu **Profil**, ubah **Peran** menjadi **Admin** atau **Pelanggan**. Perubahan langsung disimpan.

### Menggunakan baris perintah

Untuk akun yang tidak dapat dijangkau dari panel, atau saat panel tidak berfungsi:

```bash
pnpm run grant-role -- person@example.com admin
```

Peran harus `customer`, `admin`, atau `superadmin`. Perintah ini:

- memperbarui peran langsung di basis data;
- mencetak "Updated ... to role ..." jika berhasil;
- keluar dengan kode 1 dan mencetak "No user found with email ..." jika email tidak ada;
- **tidak** menulis entri audit, **tidak** membuka blokir, dan **tidak** mengakhiri sesi yang ada.

Setelah perubahan lewat baris perintah, periksa akun di halaman **Pengguna**. Jika akun diblokir, buka blokirnya di sana. Jika orang tersebut harus langsung kehilangan akses, cabut sesinya di halaman **Pengguna** atau blokir akunnya.

### Mencabut akses

- Ubah peran menjadi **Pelanggan** di halaman **Pengguna** (atau dengan perintah di atas menggunakan `customer`).
- Cabut sesi aktif di tabel **Sesi**, atau blokir akun untuk keluar seketika.
- Mengubah peran tidak mengakhiri sesi saat ini; peran baru berlaku saat halaman berikutnya dimuat.
- Superadmin tidak dapat mengubah peran atau memblokir akunnya sendiri dari panel. Minta superadmin lain, atau gunakan baris perintah.

---

## Daftar periksa operasional rutin

### Harian

- [ ] Buka **Pembayaran** dan kosongkan antrean **Menunggu verifikasi**. Yang paling lama dulu.
- [ ] Buka **Pesanan** dan periksa pesanan berstatus **Menunggu** dan **Diproses**.
- [ ] Periksa **Dasbor** untuk perubahan yang tidak terduga pada **Menunggu** dan **Pendapatan**.
- [ ] Periksa **Dukungan** dan **Retur** untuk item baru.
- [ ] Pastikan **Integrasi** masih menampilkan **Terkonfigurasi** untuk setiap penyedia yang digunakan.

### Mingguan

- [ ] Tinjau **Stok menipis** di dasbor dan isi ulang stok.
- [ ] Tinjau **Log audit** untuk perubahan peran, pemblokiran, penyamaran, dan perubahan pengaturan yang tidak Anda duga.
- [ ] Tinjau **Pengguna** untuk akun yang seharusnya tidak aktif, dan **Admin** untuk daftar staf.
- [ ] Uji masuk dengan akun staf dan akun pelanggan.
- [ ] Periksa total **Penyimpanan** untuk pertumbuhan yang tidak biasa.

### Bulanan

- [ ] Tinjau produk yang diarsipkan di **Produk**. Tentukan apakah akan menjalankan penghapusan Zona berbahaya (bab 7).
- [ ] Tentukan apakah penghapusan log audit yang lebih dari 90 hari diizinkan berdasarkan aturan pencatatan Anda. Jalankan hanya setelah keputusan tersebut dituliskan.
- [ ] Tinjau **Metode pembayaran**, **SEO**, dan **Konten bantuan** untuk kata-kata yang sudah usang.
- [ ] Periksa **Sistem** untuk versi Node dan memori, serta rencanakan pembaruan.
- [ ] Pastikan cadangan sedang dibuat dan satu uji pemulihan telah berhasil (lihat Cadangan di bawah).

---

## Cadangan

Proyek ini tidak memiliki perintah, jadwal, atau alat ekspor cadangan. Cadangkan tempat data disimpan, dengan menggunakan alat dari penyedia basis data dan penyimpanan Anda:

| Data                                                       | Lokasi penyimpanan                                                                                                                                                      |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Basis data (akun, pesanan, katalog, pengaturan, log audit) | File SQLite di path yang diatur oleh `SQLITE_PATH` (default `./data/ecommerce.sqlite`), atau basis data Postgres yang ditentukan oleh `DATABASE_URL` atau `DIRECT_URL`. |
| Gambar produk, merek, kategori, konten, dan toko           | Bucket Supabase Storage, atau bucket RustFS.                                                                                                                            |
| Unggahan bukti pembayaran QRIS                             | Folder yang diatur oleh `PAYMENT_PROOF_DIR`, jika Anda menggunakannya.                                                                                                  |
| Konfigurasi server (rahasia)                               | File lingkungan atau pengaturan penyedia hosting. Simpan salinannya di pengelola kata sandi yang aman, bukan di repositori proyek.                                      |

Aturan yang harus diikuti:

- Lakukan cadangan basis data pada waktu sepi. Untuk SQLite, hentikan aplikasi atau gunakan fitur cadangan bawaan basis data agar salinannya konsisten.
- Simpan cadangan di luar server yang menjalankan toko.
- Uji pemulihan di mesin terpisah sebelum Anda membutuhkannya.

---

## Pemecahan masalah

| Gejala                                                                                     | Kemungkinan penyebab                                                                                            | Solusi                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gagal masuk dengan pesan "invalid" atau kata sandi salah                                   | Email atau kata sandi salah, atau akun tidak ada                                                                | Periksa ejaan email. Gunakan **Lupa kata sandi?** di halaman masuk. Untuk superadmin, atur ulang kata sandi dengan `create-superadmin` dan email yang sama.                                              |
| Gagal masuk dan akun diblokir                                                              | Blokir yang masih aktif                                                                                         | Buka pengguna di **Pengguna** dan pilih **Buka blokir pengguna**, atau tunggu blokir berjangka berakhir.                                                                                                 |
| Halaman masuk terbuka tetapi tombolnya tidak berfungsi, atau `/api/auth` mengembalikan 404 | `BETTER_AUTH_URL` tidak sama dengan alamat yang Anda buka                                                       | Atur `BETTER_AUTH_URL` persis sama dengan alamat di browser (skema, host, dan port). Mulai ulang aplikasi.                                                                                               |
| Pengiriman formulir same-origin mengembalikan 403                                          | Pemeriksaan CSRF gagal karena alamat situs tidak cocok                                                          | Solusi sama seperti di atas.                                                                                                                                                                             |
| Halaman admin menampilkan "403 Forbidden"                                                  | Peran akun adalah customer, atau bukan admin atau superadmin                                                    | Periksa peran di **Pengguna**. Gunakan `grant-role` jika panel tidak tersedia.                                                                                                                           |
| Halaman superadmin menampilkan "403 Forbidden" atau "Akses ditolak"                        | Akun adalah admin, bukan superadmin                                                                             | Ubah peran di **Pengguna**.                                                                                                                                                                              |
| Admin terus kembali ke halaman masuk                                                       | Sesi kedaluwarsa, cookie diblokir, atau alamat tidak cocok                                                      | Masuk lagi. Izinkan cookie untuk alamat toko. Periksa `BETTER_AUTH_URL`.                                                                                                                                 |
| Unggahan ditolak: ukuran file terlalu besar                                                | File lebih dari 5 MiB                                                                                           | Ubah ukuran atau kompres gambar hingga 5 MiB atau kurang.                                                                                                                                                |
| Unggahan ditolak: jenis file tidak diizinkan (415)                                         | File bukan JPEG, PNG, WebP, AVIF, atau GIF                                                                      | Ubah gambar ke salah satu jenis tersebut. Mengganti nama file tidak mengubah jenisnya.                                                                                                                   |
| Unggahan ditolak: "not signed in" (401)                                                    | Sesi berakhir selama unggahan                                                                                   | Masuk lagi lalu coba ulang.                                                                                                                                                                              |
| Unggahan gagal dengan kesalahan penyimpanan (502)                                          | Penyimpanan menolak penulisan                                                                                   | Periksa status penyedia penyimpanan di **Integrasi**, nama bucket, dan kunci akses.                                                                                                                      |
| Logo atau gambar tidak muncul di storefront                                                | File tersimpan terhapus atau bucket tidak publik                                                                | Unggah ulang gambar. Untuk RustFS, pastikan bucket mengizinkan pembacaan publik.                                                                                                                         |
| Penyimpanan menampilkan **Belum dikonfigurasi**                                            | Alamat penyimpanan tidak ada di konfigurasi server                                                              | Tambahkan pengaturan penyimpanan di server lalu mulai ulang.                                                                                                                                             |
| Pembayaran macet di **Menunggu verifikasi**                                                | Bukti sudah diunggah tetapi belum ada admin yang memeriksanya                                                   | Buka **Pembayaran**, bandingkan jumlah dan referensi dengan mutasi bank, lalu setujui atau tolak.                                                                                                        |
| Pembayaran macet di **Menunggu pembayaran** dalam waktu lama                               | Jendela pembayaran belum berakhir                                                                               | Periksa pengaturan jendela pembayaran. Jika tugas kedaluwarsa terjadwal tidak berjalan, pembayaran yang belum dibayar tidak akan pernah ditandai kedaluwarsa. Minta tim teknis memeriksa tugas tersebut. |
| Pesanan macet di **Menunggu** setelah transfer                                             | Belum ada admin yang menyelesaikannya                                                                           | Buka pesanan dan gunakan **Tandai pembayaran diterima** dengan referensi bank.                                                                                                                           |
| iPaymu tidak ditawarkan saat checkout                                                      | Akun iPaymu belum disiapkan, atau mata uang toko tidak didukung                                                 | Lengkapi pengaturan iPaymu di server. Statusnya ada di **Integrasi** dan **Metode pembayaran**.                                                                                                          |
| Checkout diblokir: "Saat ini tidak ada metode pembayaran yang ditawarkan"                  | Semua metode pembayaran dinonaktifkan                                                                           | Aktifkan kembali minimal satu metode di **Metode pembayaran**.                                                                                                                                           |
| Penyimpanan ditolak: "Aktifkan minimal satu metode pembayaran"                             | Sama seperti di atas                                                                                            | Solusi sama.                                                                                                                                                                                             |
| Konten bantuan tidak bisa disimpan: "Terjemahan belum lengkap"                             | Artikel yang diterbitkan, halaman beranda, atau footer memiliki isian bahasa Indonesia atau Inggris yang kosong | Isi kolom yang tercantum, atau batalkan penerbitan artikel selama belum lengkap.                                                                                                                         |
| Konten bantuan "Hapus semua konten" menghapus pekerjaan yang belum disimpan                | Hapus langsung menyimpan                                                                                        | Pulihkan dari cadangan Anda, atau ketik ulang kontennya.                                                                                                                                                 |
| Storefront masih menampilkan konten lama setelah disimpan                                  | Cache storefront belum diperbarui                                                                               | Penulisan admin memicu penyegaran otomatis saat token purge Netlify diatur. Tanpa token tersebut, tunggu cache (hingga sekitar lima menit) atau periksa tokennya.                                        |
| Detail kontak tidak ada di footer                                                          | Isian sengaja dikosongkan                                                                                       | Isi kolom di **Pengaturan > Informasi kontak**. Isian kosong disembunyikan.                                                                                                                              |
| Jumlah stok menipis mencakup item yang tidak Anda jual                                     | Varian nonaktif dan produk yang diarsipkan ikut dihitung                                                        | Periksa varian di **Produk**. Hapus atau isi ulang stoknya.                                                                                                                                              |
| Angka di dasbor terlihat usang                                                             | Dasbor dimuat sekali per tampilan halaman                                                                       | Muat ulang halaman browser.                                                                                                                                                                              |
| Aksi berbahaya ditolak: konfirmasi diperlukan                                              | Teks yang diketik tidak persis DELETE                                                                           | Ketik DELETE dengan huruf kapital lalu coba lagi.                                                                                                                                                        |
| Produk yang diarsipkan tidak terhapus                                                      | Produk tersebut muncul di pesanan                                                                               | Ini disengaja. Riwayat pesanan bergantung padanya.                                                                                                                                                       |
| Log audit lebih pendek dari yang diharapkan                                                | Penghapusan 90 hari telah dijalankan                                                                            | Ini wajar. Catat tanggal penghapusan di log operasional Anda.                                                                                                                                            |
| Perintah `create-superadmin` gagal dengan "DB_PROVIDER must be"                            | Variabel tidak ada atau salah eja                                                                               | Atur `DB_PROVIDER` ke `sqlite` atau `postgres` untuk perintah tersebut.                                                                                                                                  |
| Perintah gagal dengan pesan panjang kata sandi                                             | Kata sandi kurang dari 8 atau lebih dari 128 karakter                                                           | Gunakan kata sandi dalam batas tersebut.                                                                                                                                                                 |
| Perintah melaporkan "No user found"                                                        | Email untuk `grant-role` salah                                                                                  | Periksa email di **Pengguna**.                                                                                                                                                                           |

---

## Glosarium

| Istilah                                         | Arti di toko ini                                                                                                                                                          |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin                                           | Peran staf yang dapat menjalankan toko: produk, pesanan, pembayaran, retur, pelanggan, dukungan, ulasan, dan akuntansi.                                                   |
| Jurnal akuntansi (accounting journal)           | Catatan pergerakan uang, diposting dari penjualan, pengembalian dana, atau retur. Diposting otomatis saat posting otomatis aktif.                                         |
| Produk diarsipkan (archived product)            | Produk yang dihentikan penjualannya tetapi tetap disimpan dalam catatan. Hanya dihapus permanen melalui Zona berbahaya, dan hanya jika tidak ada pesanan yang memakainya. |
| Log audit (audit log)                           | Catatan tindakan admin: siapa melakukan apa, kapan, beserta nilai sebelum dan sesudahnya.                                                                                 |
| Blokir (ban)                                    | Pemblokiran akun yang menghapus sesinya dan menghentikan proses masuk, sampai blokir dihapus atau berakhir.                                                               |
| Bagan akun (chart of accounts)                  | Daftar akun yang digunakan dalam buku besar akuntansi.                                                                                                                    |
| HPP (harga pokok penjualan, cost of goods sold) | Biaya produk yang terjual, digunakan dalam perhitungan laba.                                                                                                              |
| Pelanggan (customer)                            | Peran pembeli biasa. Dapat berbelanja dan mengelola pesanan serta akunnya sendiri.                                                                                        |
| Draf (draft)                                    | Produk atau artikel yang belum terlihat oleh pembeli.                                                                                                                     |
| Pemenuhan (fulfilment)                          | Kemajuan pengiriman pesanan kepada pembeli: belum dipenuhi, sebagian, atau sudah dipenuhi.                                                                                |
| Templat formulir (form template)                | Kumpulan pertanyaan yang dapat digunakan ulang dan dijawab pembeli sebelum membeli, dipasang pada produk.                                                                 |
| Menyamar (impersonate)                          | Superadmin masuk sebagai pelanggan untuk melihat toko seperti yang dilihat pelanggan tersebut. Dicatat di log audit.                                                      |
| Mutasi stok (inventory movement)                | Perubahan stok untuk sebuah varian, dengan alasan, misalnya pesanan yang dibatalkan.                                                                                      |
| iPaymu                                          | Gerbang pembayaran yang menawarkan virtual account, QRIS, dan dompet elektronik. Memerlukan akun dan kunci.                                                               |
| KiriminAja                                      | Layanan pemesanan kurir untuk tarif pengiriman dan penjemputan. Diatur di server.                                                                                         |
| Pembayaran manual (manual settlement)           | Pembayaran yang dikonfirmasi oleh admin, misalnya pembayaran tunai atau transfer bank.                                                                                    |
| Pesanan (order)                                 | Pembelian yang dilakukan pembeli, beserta item, pembayaran, dan pengirimannya.                                                                                            |
| Nomor pesanan (order number)                    | Kode pesanan yang mudah dibaca, misalnya SEED-1001 pada data demonstrasi.                                                                                                 |
| Bukti pembayaran (payment proof)                | Gambar atau referensi yang diunggah pembeli setelah transfer QRIS.                                                                                                        |
| QRIS                                            | Kode QR standar untuk pembayaran di Indonesia. Pembeli memindainya, membayar, lalu mengunggah bukti agar admin dapat memverifikasi.                                       |
| Pengembalian dana (refund)                      | Uang yang dikembalikan kepada pembeli. Dicatat dalam pesanan dan jurnal akuntansi. Toko tidak mengirim uang melalui gerbang pembayaran.                                   |
| Retur (return)                                  | Permintaan pembeli untuk mengirim kembali barang. Bergerak melalui status di halaman Retur dan dicatat di linimasa pesanan.                                               |
| Pembalikan (reversal)                           | Entri akuntansi yang membatalkan entri sebelumnya, digunakan saat pesanan yang sudah dibayar dibatalkan.                                                                  |
| Peran (role)                                    | Tingkat akun: pelanggan, admin, atau superadmin.                                                                                                                          |
| Sesi (session)                                  | Perangkat yang sedang masuk. Dapat dicabut secara terpisah.                                                                                                               |
| SKU (stock keeping unit)                        | Kode unik untuk produk atau varian, dipakai dalam stok dan pesanan.                                                                                                       |
| Slug                                            | Bagian alamat web yang mengidentifikasi halaman atau artikel, misalnya privacy-policy.                                                                                    |
| Superadmin                                      | Peran tertinggi. Dapat mengelola pengguna, peran, pengaturan, integrasi, dan Zona berbahaya.                                                                              |
| Varian (variant)                                | Versi produk dengan SKU, harga, dan stok sendiri, misalnya ukuran atau warna.                                                                                             |
| Verifikasi (pembayaran)                         | Pemeriksaan admin terhadap bukti QRIS dengan mutasi bank, lalu menyetujui atau menolaknya.                                                                                |
