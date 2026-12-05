# Bab 1: Memulai

## Dalam bab ini

- Peran: pelanggan, admin, dan superadmin
- Masuk
- Tata letak admin dan bilah samping
- Dasbor
- Menggunakan panel admin di ponsel
- Mengganti bahasa
- Perbedaan antara yang dilihat admin dan superadmin
- Keluar dan tips sesi
- Pertanyaan umum

---

## Peran

Setiap akun di toko memiliki satu peran. Peran menentukan bagian situs mana yang dapat dibuka oleh akun tersebut.

| Area                                                                                                                                                                     | Pelanggan | Admin | Superadmin |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- | ----- | ---------- |
| Toko, keranjang, checkout, pesanan sendiri, halaman akun                                                                                                                 | Ya        | Ya    | Ya         |
| Membuka panel admin (bagian Toko)                                                                                                                                        | Tidak     | Ya    | Ya         |
| Produk, kategori, dan merek: lihat dan ubah                                                                                                                              | Tidak     | Ya    | Ya         |
| Inventaris: lihat dan sesuaikan stok                                                                                                                                     | Tidak     | Ya    | Ya         |
| Pesanan, pembayaran, retur, pelanggan, ulasan, dukungan                                                                                                                  | Tidak     | Ya    | Ya         |
| Akuntansi: lihat dan catat entri                                                                                                                                         | Tidak     | Ya    | Ya         |
| Dasbor dan laporan                                                                                                                                                       | Tidak     | Ya    | Ya         |
| Bagian superadmin: pengguna, admin, peran, log audit, pengaturan, formulir, konten bantuan, metode pembayaran, integrasi, penyimpanan, sistem, tema, SEO, zona berbahaya | Tidak     | Tidak | Ya         |
| Mengubah peran pengguna lain                                                                                                                                             | Tidak     | Tidak | Ya         |

Catatan:

- **Pelanggan** yang membuka alamat admin akan melihat halaman "403 Forbidden" yang dijelaskan di bawah.
- **Admin** tidak dapat membuka halaman superadmin mana pun. Grup Superadmin tidak muncul di bilah samping untuk admin.
- Peran ditetapkan oleh superadmin (lihat bab 7, Pengguna) atau oleh superadmin teknis dari server (lihat bab 8).

---

## Masuk

**Lokasi:** Dapat dibuka dari halaman mana pun. Halaman masuk: `/login` (gunakan tombol **Masuk** di bagian atas toko). **Siapa:** Siapa pun yang memiliki akun. Halaman admin memerlukan peran admin atau superadmin.

![Halaman masuk dengan Email, Kata sandi, Ingat saya, dan Masuk ke Shopix](screenshots/login.png)

Halaman masuk berupa kartu bertajuk **Selamat datang kembali**.

### Yang Anda lihat

- Kolom **Email** dan **Kata sandi**. Ikon mata pada kolom kata sandi menampilkan atau menyembunyikan kata sandi.
- Kotak centang **Ingat saya**.
- Tautan **Lupa kata sandi?**.
- Tombol **Masuk ke Shopix**.
- Tombol **Google** di bawah "Atau lanjutkan dengan". Tombol ini hanya muncul jika masuk dengan Google sudah diatur di server.
- Tautan **Buat akun** di bagian bawah. Akun admin tidak dibuat dengan cara ini; lihat bab 7.

### Cara masuk

1. Buka toko lalu pilih **Masuk**, atau buka halaman masuk secara langsung.
2. Ketik **Email** Anda.
3. Ketik **Kata sandi** Anda.
4. Centang **Ingat saya** hanya di komputer yang hanya Anda gunakan.
5. Pilih **Masuk ke Shopix**.
6. Anda akan kembali ke halaman yang Anda minta. Jika Anda membuka alamat admin terlebih dahulu, Anda akan sampai di sana setelah masuk.

Jika gagal masuk, lihat tabel pemecahan masalah di bab 8.

---

## Tata letak admin dan bilah samping

**Lokasi:** Beranda panel admin: `/admin`. Gunakan bilah samping di setiap halaman admin. **Siapa:** Admin atau superadmin.

![Dasbor admin di komputer, memperlihatkan bilah samping, header, dan kartu dasbor](screenshots/admin-dashboard.png)

### Bagian-bagian layar

- **Bilah samping (kiri).** Berisi daftar setiap bagian. Bagian yang sedang dibuka disorot. Superadmin juga melihat grup kedua bernama **Superadmin** di bawah grup toko.
- **Header (atas).** Menampilkan breadcrumb (lokasi Anda saat ini), tombol bahasa, tombol tema terang/gelap/sistem, kotak pencarian, serta nama dan avatar Anda.
- **Area utama.** Halaman yang sedang Anda kerjakan.
- **Kembali ke toko.** Berada di bagian bawah bilah samping. Membuka toko publik di tab yang sama.

### Grup Toko (dilihat oleh setiap admin)

| Item bilah samping | Fungsinya                                                                                          |
| ------------------ | -------------------------------------------------------------------------------------------------- |
| Dasbor             | Ringkasan penjualan, pesanan, pembayaran yang menunggu, produk, pelanggan, dan stok menipis.       |
| Produk             | Produk yang Anda jual: buat, ubah, dan arsipkan.                                                   |
| Kategori           | Kelompok yang dipakai untuk menata produk di toko.                                                 |
| Merek              | Nama merek yang dilekatkan pada produk.                                                            |
| Inventaris         | Jumlah stok per varian dan riwayat pergerakan stok.                                                |
| Pesanan            | Pesanan pelanggan: memeriksa pembayaran, mencatat pengiriman, memperbarui status, dan membatalkan. |
| Pembayaran         | Antrean transfer QRIS yang menunggu untuk Anda verifikasi.                                         |
| Retur              | Permintaan retur pelanggan dan kemajuannya.                                                        |
| Pelanggan          | Akun pelanggan dan riwayat pesanannya.                                                             |
| Ulasan             | Ulasan produk, termasuk persetujuan dan penolakan.                                                 |
| Kupon              | Kode diskon.                                                                                       |
| Kartu hadiah       | Kartu hadiah dan saldonya.                                                                         |
| Dukungan           | Tiket dukungan pelanggan dan balasannya.                                                           |
| Newsletter         | Pendaftar buletin.                                                                                 |
| Konten             | Konten toko seperti banner, pengumuman, dan testimoni.                                             |
| Media              | Gambar yang diunggah di pustaka media.                                                             |
| Akuntansi          | Bagan akun, entri jurnal, biaya, dan laporan keuangan.                                             |
| Laporan            | Laporan ringkasan untuk toko.                                                                      |

### Grup Superadmin (khusus superadmin)

| Item bilah samping | Fungsinya                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| Ringkasan          | Total seluruh platform, aktivitas admin terbaru, dan tautan cepat.                                  |
| Pengguna           | Mencari akun, mengubah peran, memblokir atau membuka blokir, mencabut sesi, masuk sebagai pengguna. |
| Admin              | Daftar semua akun admin dan superadmin.                                                             |
| Peran              | Jumlah akun per peran dan tabel izin.                                                               |
| Log audit          | Catatan tindakan admin.                                                                             |
| Pengaturan         | Nama dan logo toko, detail kontak, tata letak storefront, dan pengaturan umum.                      |
| Formulir           | Templat formulir akun yang diisi pembeli saat checkout.                                             |
| Tema               | Warna, skema warna, dan radius sudut.                                                               |
| SEO                | Pengaturan mesin pencari dan berbagi di media sosial.                                               |
| Konten bantuan     | Beranda pusat bantuan, FAQ, artikel, dan footer.                                                    |
| Metode pembayaran  | Mengaktifkan atau menonaktifkan metode pembayaran saat checkout.                                    |
| Integrasi          | Status layanan yang terhubung.                                                                      |
| Penyimpanan        | Penggunaan media dan unggahan terbaru.                                                              |
| Sistem             | Informasi runtime dan jumlah catatan.                                                               |
| Zona berbahaya     | Tindakan pembersihan permanen.                                                                      |

Halaman superadmin dijelaskan di bab 7.

### Keterbatasan saat ini

Kotak **Cari** di header belum terhubung. Mengetik di dalamnya tidak melakukan apa pun. Gunakan kotak pencarian di setiap halaman daftar sebagai gantinya.

### Cara berpindah halaman

1. Pilih nama bagian di bilah samping untuk membukanya.
2. Gunakan breadcrumb di bagian atas untuk kembali satu tingkat.
3. Pilih **Kembali ke toko** untuk keluar dari panel admin.

---

## Dasbor

**Lokasi:** Bilah samping > **Dasbor**. URL: `/admin`. **Siapa:** Admin atau superadmin.

![Dasbor dengan enam kartu statistik, pesanan terbaru, dan stok menipis](screenshots/admin-dashboard.png)

Dasbor memberi gambaran cepat tentang kinerja toko. Dasbor tidak memiliki tombol maupun filter.

### Yang Anda lihat

Enam kartu di bagian atas:

| Kartu        | Arti angkanya                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pendapatan   | Total semua pesanan yang sudah dibayar dan dipenuhi, sepanjang waktu. Pesanan yang dibatalkan, dikembalikan dananya, atau masih menunggu tidak dihitung. |
| Pesanan      | Jumlah semua pesanan, sepanjang waktu.                                                                                                                   |
| Menunggu     | Pesanan yang masih menunggu pembayaran.                                                                                                                  |
| Produk       | Produk di katalog. Ini termasuk draf dan produk yang diarsipkan.                                                                                         |
| Pelanggan    | Akun pelanggan yang terdaftar.                                                                                                                           |
| Stok menipis | Varian dengan 5 unit atau kurang.                                                                                                                        |

Di bawah kartu:

- **Pesanan terbaru.** Lima pesanan terbaru, dengan nomor pesanan, status, pembayaran, dan total. Pilih nomor pesanan untuk membukanya.
- **Stok menipis.** Hingga lima varian dengan sisa unit paling sedikit. Kartu menampilkan nama varian, SKU, dan sisa unit dengan warna merah.

### Hal yang perlu diketahui

- Jumlah **Stok menipis** juga mencakup varian yang tidak aktif dan varian dari produk yang diarsipkan, sehingga angkanya bisa lebih besar daripada jumlah barang yang benar-benar dapat Anda jual.
- Halaman dimuat sekali saat Anda membukanya. Untuk melihat angka terbaru, muat ulang halaman di peramban.

---

## Menggunakan panel admin di ponsel

**Lokasi:** Halaman admin mana pun di ponsel atau tablet kecil. **Siapa:** Admin atau superadmin.

![Dasbor di ponsel, dengan kartu statistik tersusun dua per baris](screenshots/admin-mobile.png)

### Yang berubah di layar kecil

- Bilah samping disembunyikan. Header hanya menampilkan tombol bilah samping, nama halaman, dan avatar Anda.
- Kartu statistik tersusun dua per baris.
- Pesanan terbaru ditampilkan sebagai daftar, dengan status di bawah total.
- Tombol bahasa dan tombol tema dipindahkan ke menu avatar.

![Bilah samping terbuka di ponsel, berisi daftar grup toko](screenshots/admin-mobile-sidebar-open.png)

### Cara membuka menu di ponsel

1. Pilih tombol bilah samping di pojok kiri atas layar.
2. Bilah samping akan meluncur dari kiri. Pilih sebuah bagian.
3. Menu akan tertutup saat Anda memilih bagian. Untuk menutupnya tanpa memilih, ketuk di luar menu.

---

## Mengganti bahasa

**Lokasi:** Header, di setiap halaman admin. **Siapa:** Siapa pun yang sudah masuk.

Panel admin dan toko tersedia dalam dua bahasa:

- **ID** Bahasa Indonesia (bawaan)
- **EN** English

### Cara mengganti di komputer

1. Di header, pilih **ID** atau **EN** pada tombol bahasa.
2. Teks halaman langsung berubah.

### Cara mengganti di ponsel

1. Pilih avatar Anda di pojok kanan atas.
2. Di bawah **Pilih bahasa**, pilih **Bahasa Indonesia** atau **English**.

Pilihan bahasa Anda diingat oleh peramban Anda. Orang lain yang menggunakan perangkat yang sama akan melihat bahasa yang Anda pilih.

---

## Perbedaan antara yang dilihat admin dan superadmin

Kedua peran membuka panel admin yang sama. Perbedaannya adalah sebagai berikut.

![Dasbor sebagai admin biasa: tidak ada grup Superadmin di bilah samping](screenshots/admin-as-admin-dashboard.png)

- Bilah samping hanya memiliki grup **Toko**. Grup **Superadmin** tidak ada.
- Header menampilkan nama admin di menu avatar.
- Jika Anda membuka halaman superadmin dengan mengetik alamatnya, Anda akan melihat galat di bawah ini.

![Halaman 403 yang ditampilkan saat admin membuka halaman superadmin](screenshots/admin-as-admin-super-denied.png)

### Halaman 403

Saat sebuah akun membuka halaman yang tidak boleh dilihatnya, server menampilkan halaman dengan angka **403** dan tulisan **Forbidden** (dalam bahasa Inggris). Halaman ini tidak memiliki bilah samping dan tidak memiliki menu.

Yang harus dilakukan:

1. Jika Anda merasa seharusnya memiliki akses, pastikan Anda masuk dengan akun yang benar (menu avatar > **Keluar**, lalu masuk lagi).
2. Jika Anda tetap tidak dapat membuka halaman tersebut, minta superadmin memeriksa peran Anda di halaman **Pengguna**.
3. Pilih tombol kembali di peramban Anda, atau ketik alamat dasbor.

### Kartu Akses ditolak

Jika sesi Anda untuk akun dengan peran yang salah, area admin menampilkan kartu bertajuk **Akses ditolak** dengan pesan "Akun Anda tidak memiliki izin untuk melihat area ini." Minta superadmin memeriksa peran Anda.

---

## Keluar

**Lokasi:** Avatar di pojok kanan atas header. **Siapa:** Siapa pun yang sudah masuk.

1. Pilih avatar Anda (nama Anda ada di sebelahnya jika Anda menggunakan komputer).
2. Pilih **Keluar**.
3. Anda akan dibawa ke halaman masuk.

---

## Tips sesi

- Keluar sebelum Anda meninggalkan komputer bersama, meskipun hanya sebentar.
- Jangan centang **Ingat saya** di komputer bersama atau komputer publik.
- Jika akun Anda mungkin pernah digunakan orang lain, ganti kata sandi Anda dan minta superadmin memeriksa **Sesi aktif** Anda di halaman **Pengguna**.
- Jika akun Anda diblokir, Anda langsung dikeluarkan dan tidak dapat masuk lagi sampai blokir dicabut atau berakhir.
- Jangan membagikan login Anda. Setiap anggota staf sebaiknya memiliki akun sendiri agar tindakannya dapat dilacak di log audit.

---

## Pertanyaan umum

**Saya tidak bisa melihat grup Superadmin. Kenapa?**
Akun Anda adalah admin, bukan superadmin. Hanya superadmin yang dapat memberi Anda peran tersebut.

**Halaman menampilkan "403 Forbidden". Apa yang harus saya lakukan?**
Akun Anda tidak memiliki akses ke halaman itu. Pastikan Anda masuk dengan akun yang benar. Jika Anda membutuhkan akses, minta superadmin.

**Mengapa dasbor menampilkan barang stok menipis yang saya kira sudah habis atau dihapus?**
Stok menipis juga menghitung varian yang tidak aktif dan varian dari produk yang diarsipkan. Periksa barang tersebut di halaman **Produk** atau **Inventaris**.

**Mengetik di pencarian header tidak melakukan apa pun.**
Pencarian header belum terhubung. Gunakan kotak pencarian di halaman daftar yang sedang Anda buka.

**Saya sudah mengganti bahasa, tetapi rekan saya melihat bahasa yang berbeda.**
Bahasa disimpan di peramban masing-masing orang. Setiap orang mengatur bahasanya sendiri.

**Saya tidak bisa masuk dengan Google.**
Masuk dengan Google hanya muncul jika superadmin teknis telah mengaturnya. Gunakan email dan kata sandi Anda, atau minta superadmin.
