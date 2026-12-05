# Bab 5: Pemasaran, konten, dan laporan

Bab ini membahas halaman admin yang Anda gunakan untuk menjalankan promosi dan konten toko, serta meninjau bagaimana toko sedang menjual dan stok apa yang tersedia.

## Dalam bab ini

- [Konten](#konten): banner, pengumuman, dan testimoni yang tampil di toko
- [Pustaka media](#pustaka-media): pustaka gambar dan cara mengunggah gambar
- [Kupon](#kupon): kode diskon
- [Kartu hadiah](#kartu-hadiah): menerbitkan dan mengelola kartu hadiah
- [Buletin](#buletin): email pelanggan buletin dan ekspor CSV
- [Laporan](#laporan): tab Penjualan dan Inventaris
- [Pertanyaan umum](#pertanyaan-umum)

Sebelum mulai, baca catatan akses di setiap bagian. Admin toko dan superadmin dapat menggunakan semua halaman di bab ini. Pelanggan tidak bisa.

---

## Konten

**Lokasi:** Bilah samping, **Toko > Konten**. URL: `/admin/content`. **Siapa:** Admin toko atau superadmin.

![Halaman Konten dengan tab Banner terbuka](screenshots/admin-content.png)

Halaman Konten mengatur materi promosi yang tampil di sekitar toko. Halaman ini memiliki tiga tab: **Banner**, **Pengumuman**, dan **Testimoni**. Setiap tab memiliki daftarnya sendiri dan tombol **Baru** sendiri (**Banner baru**, **Pengumuman baru**, atau **Testimoni baru**). Halaman ini tidak memiliki pengaturan terpisah; semuanya dikelola dari ketiga daftar ini.

### Yang Anda lihat

- **Tab:** **Banner**, **Pengumuman**, **Testimoni**.
- **Daftar banner:** Gambar, Judul, Penempatan, Urutan, Aktif, Mulai, Berakhir.
- **Daftar pengumuman:** Teks, Urutan, Aktif, Mulai, Berakhir.
- **Daftar testimoni:** Gambar, Keterangan, Urutan, Aktif.
- Item diurutkan berdasarkan **Urutan** (terendah lebih dulu). Item dengan urutan yang sama ditampilkan sesuai urutan saat dibuat.
- Setiap baris memiliki ikon ubah (pensil) dan ikon hapus (tempat sampah).

### Lokasi setiap item di toko

Hanya item yang **Aktif** yang ditampilkan. Banner dan pengumuman juga harus berada dalam jangka waktu **Mulai** dan **Berakhir** (jika diatur) terhadap tanggal dan waktu saat ini. Testimoni tidak menggunakan jadwal.

| Item       | Penempatan atau jenis | Lokasi tampil                                                                                                                                  |
| ---------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Banner     | **Hero**              | Area hero besar di bagian atas beranda. Setiap banner Hero yang aktif akan ditampilkan.                                                        |
| Banner     | **Promo**             | Bagian promo di beranda dan banner di dalam daftar produk. Hanya banner Promo aktif pertama (menurut **Urutan**) yang ditampilkan.             |
| Banner     | **Ajakan bertindak**  | Strip ajakan bertindak di beranda. Hanya yang aktif pertama yang ditampilkan. Jika tidak ada, banner Promo pertama digunakan sebagai gantinya. |
| Banner     | **Kategori**          | Banner di bagian atas halaman Kategori.                                                                                                        |
| Pengumuman | (tidak ada)           | Bilah pengumuman di header situs, tampil di setiap halaman. Bilah ini bergantian menampilkan hingga enam pengumuman aktif.                     |
| Testimoni  | (tidak ada)           | Bagian testimoni pelanggan di beranda.                                                                                                         |

> **Catatan:** Banner Promo atau Ajakan bertindak tambahan disimpan tetapi tidak ditampilkan. Jika Anda ingin banner lain yang tampil, turunkan angka **Posisi**-nya atau nonaktifkan banner yang sedang tampil.

### Cara menambah banner

1. Buka **Konten** dan pilih tab **Banner**.
2. Pilih **Banner baru**.
3. Pilih **Penempatan**: **Hero**, **Promo**, **Ajakan bertindak**, atau **Kategori**.
4. Masukkan **Judul**.
5. Opsional: masukkan **Subjudul**.
6. Pilih **Pilih gambar** di bawah **Gambar**, lalu pilih gambar dari folder banner di pustaka media. Jika Anda memerlukan gambar lain, pilih **Hapus** lalu pilih lagi.
7. Opsional: pilih **Pilih gambar** di bawah **Gambar seluler** untuk versi yang ditampilkan di layar kecil.
8. Opsional: masukkan **Label CTA** (misalnya, "Belanja sekarang") dan **URL CTA** (misalnya, `/products`).
9. Atur **Posisi**. Angka yang lebih kecil tampil lebih dulu.
10. Biarkan **Aktif** menyala agar banner ditampilkan di toko.
11. Opsional: atur **Mulai pada** dan **Berakhir pada**. Kosongkan jika tidak ada batas waktu.
12. Simpan banner. Periksa toko untuk memastikan banner tampil di tempat yang Anda harapkan.

### Cara menambah pengumuman

1. Pilih tab **Pengumuman**, lalu pilih **Pengumuman baru**.
2. Masukkan **Teks** (hingga 500 karakter).
3. Opsional: masukkan **Tautan** (misalnya, `/products`).
4. Atur **Posisi**, **Aktif**, **Mulai pada**, dan **Berakhir pada** sesuai kebutuhan.
5. Simpan.

### Cara menambah testimoni

1. Pilih tab **Testimoni**, lalu pilih **Testimoni baru**.
2. Pilih **Pilih gambar** dan pilih gambar dari folder testimoni di pustaka media.
3. Opsional: masukkan **Keterangan** dan **Tautan**.
4. Atur **Posisi** dan **Aktif**. Testimoni tidak memiliki tanggal mulai dan berakhir.
5. Simpan.

### Cara menyembunyikan atau mengubah item

- Untuk menyembunyikan item tanpa menghapusnya, ubah item dan nonaktifkan **Aktif**.
- Untuk mengubah urutan, ubah item dan ubah **Posisi**.
- Untuk mengubah jadwal, ubah **Mulai pada** atau **Berakhir pada**. Kosongkan kolom untuk menghapus batas tersebut.

> **Perhatian:** Menghapus banner, pengumuman, atau testimoni akan menghapusnya secara permanen. Konfirmasinya berbunyi "Hapus item ini? Tindakan ini tidak dapat dibatalkan." Jika Anda hanya perlu menjeda item, nonaktifkan **Aktif** saja.

### Referensi isian: Banner

| Isian          | Wajib | Aturan dan batas                        | Catatan                                                 |
| -------------- | ----- | --------------------------------------- | ------------------------------------------------------- |
| Penempatan     | Ya    | Hero, Promo, Ajakan bertindak, Kategori | Menentukan lokasi banner tampil.                        |
| Judul          | Ya    | 1 sampai 200 karakter                   |                                                         |
| Subjudul       | Tidak | Hingga 500 karakter                     |                                                         |
| Gambar         | Ya    | Dipilih dari folder banner              | Gunakan **Pilih gambar** atau **Hapus**.                |
| Gambar seluler | Tidak | Dipilih dari folder banner              | Ditampilkan di layar kecil.                             |
| Label CTA      | Tidak | Hingga 100 karakter                     | Teks placeholder-nya "Belanja sekarang".                |
| URL CTA        | Tidak | Hingga 2.000 karakter                   | Placeholder-nya `/products`.                            |
| Posisi         | Ya    | Bilangan bulat, 0 atau lebih            | Nilai yang lebih kecil tampil lebih dulu. Standarnya 0. |
| Aktif          | Ya    | Aktif atau nonaktif                     | Standarnya aktif.                                       |
| Mulai pada     | Tidak | Tanggal dan waktu                       | Kosong berarti bisa tampil segera.                      |
| Berakhir pada  | Tidak | Tanggal dan waktu                       | Kosong berarti tidak pernah berakhir.                   |

### Referensi isian: Pengumuman

| Isian                      | Wajib | Aturan dan batas             | Catatan                                   |
| -------------------------- | ----- | ---------------------------- | ----------------------------------------- |
| Teks                       | Ya    | Hingga 500 karakter          | Pesan yang tampil di bilah header.        |
| Tautan                     | Tidak | Hingga 2.000 karakter        | Placeholder-nya `/products`.              |
| Posisi                     | Ya    | Bilangan bulat, 0 atau lebih | Nilai yang lebih kecil tampil lebih dulu. |
| Aktif                      | Ya    | Aktif atau nonaktif          |                                           |
| Mulai pada / Berakhir pada | Tidak | Tanggal dan waktu            | Kosong berarti tanpa batas.               |

### Referensi isian: Testimoni

| Isian      | Wajib | Aturan dan batas              | Catatan                                               |
| ---------- | ----- | ----------------------------- | ----------------------------------------------------- |
| Gambar     | Ya    | Dipilih dari folder testimoni |                                                       |
| Keterangan | Tidak | Hingga 500 karakter           |                                                       |
| Tautan     | Tidak | Hingga 2.000 karakter         |                                                       |
| Posisi     | Ya    | Bilangan bulat, 0 atau lebih  | Nilai yang lebih kecil tampil lebih dulu.             |
| Aktif      | Ya    | Aktif atau nonaktif           | Testimoni tidak memiliki tanggal mulai atau berakhir. |

> **Tips:** Jika perubahan tidak langsung tampil di toko, muat ulang halaman. Jika masih belum tampil, periksa **Aktif**, jangka waktu, dan **Posisi** dari item lain di penempatan yang sama.

---

## Pustaka media

**Lokasi:** Bilah samping, **Toko > Media**. URL: `/admin/media`. **Siapa:** Admin toko atau superadmin.

![Halaman Pustaka media](screenshots/admin-media.png)

Pustaka media menyimpan setiap gambar yang diunggah untuk toko. Produk, kategori, merek, banner, dan testimoni semuanya memilih gambar dari sini. Setiap gambar disimpan di dalam sebuah folder dan mendapatkan alamat web publik yang permanen.

### Yang Anda lihat

- **Cari:** mencocokkan jalur file atau teks alternatif.
- **Folder:** menu tarik-turun untuk menampilkan semua folder atau satu folder (Produk, Kategori, Merek, Banner, Testimoni, Avatar, Ulasan, Pengembalian, Bantuan, Media).
- Tampilan **Grid** dan **Daftar**, dengan 24 item per halaman dan tombol **Sebelumnya** / **Berikutnya**.
- Untuk setiap gambar: ukurannya, tanggal unggah, dan folder.
- Tindakan untuk setiap gambar: menyalin alamat webnya (URL) dan menghapusnya.

### Cara mengunggah gambar

1. Pilih **Unggah gambar**.
2. Pilih **Folder**. Pilih folder yang sesuai dengan kegunaannya: misalnya **Banner** untuk gambar banner atau **Produk** untuk foto produk. Folder standarnya adalah folder yang sedang Anda filter, atau Produk.
3. Pilih file. Jenis file yang diterima adalah JPEG, PNG, WebP, AVIF, dan GIF, hingga 5 MiB.
4. Tunggu hingga unggahan selesai. Gambar akan muncul di pustaka.
5. Untuk menggunakan gambar di tempat lain, salin URL-nya, atau pilih dari kolom unggah yang sesuai (misalnya, **Pilih gambar** pada banner).

### Yang terjadi pada file Anda

Sebelum diunggah, peramban mungkin memperkecil file agar toko lebih cepat dimuat:

- File JPEG, PNG, dan WebP diubah menjadi WebP. Sisi terpanjang dibatasi 1.600 piksel, dan hasil konversi hanya disimpan jika lebih kecil dari file asli.
- File yang sudah 200 KB atau kurang dan berukuran dalam 1.600 piksel diunggah apa adanya.
- File GIF dan AVIF diunggah apa adanya.

Batas 5 MiB berlaku untuk file yang benar-benar diunggah. Jika file ditolak, coba versi yang lebih kecil atau format yang berbeda.

### Cara menghapus gambar

1. Temukan gambar di pustaka (cari berdasarkan jalur jika perlu).
2. Pilih tindakan hapusnya dan konfirmasi.

> **Perhatian:** Menghapus gambar akan menghapusnya dari penyimpanan secara permanen. Konfirmasinya berbunyi "Gambar akan dihapus dari penyimpanan dan tidak dapat dipulihkan." Pustaka tidak memeriksa apakah banner, produk, atau ulasan masih menggunakan gambar tersebut, sehingga halaman-halaman itu akan menampilkan gambar rusak. Sebelum menghapus, periksa di mana gambar digunakan.

### Referensi isian: Unggah

| Isian  | Wajib | Aturan dan batas                              | Catatan                                       |
| ------ | ----- | --------------------------------------------- | --------------------------------------------- |
| File   | Ya    | JPEG, PNG, WebP, AVIF, atau GIF; hingga 5 MiB | Jenis file lain ditolak. File kosong ditolak. |
| Folder | Ya    | Salah satu folder di menu tarik-turun         | Pilih folder yang sesuai dengan kegunaannya.  |

---

## Kupon

**Lokasi:** Bilah samping, **Toko > Kupon**. URL: `/admin/coupons`. **Siapa:** Admin toko atau superadmin.

![Daftar kupon](screenshots/admin-coupons.png)

Kupon adalah kode diskon yang diketik pelanggan di keranjang belanja mereka. Halaman ini digunakan untuk membuat, mengubah, menonaktifkan, dan menghapus kupon.

### Yang Anda lihat

- **Cari:** "Cari kode kupon" mencocokkan kodenya.
- **Status:** menu tarik-turun untuk menampilkan semua kupon, kupon aktif, atau kupon yang dinonaktifkan.
- Kolom: **Kode**, **Tipe** (Persentase atau Nominal tetap), **Nilai**, **Subtotal minimum**, **Penggunaan** (berapa kali digunakan dari batas maksimal, di mana ∞ berarti tidak terbatas), **Status** (Aktif atau Dinonaktifkan), **Berakhir**, dan tindakan.

### Cara kerja diskon

- Kupon **Persentase** memotong persentase tersebut dari subtotal item, dibulatkan ke rupiah terdekat. Misalnya, 10 persen dari Rp 500.000 adalah Rp 50.000.
- Kupon **Nominal tetap** memotong sejumlah rupiah tertentu. Potongan tidak pernah bisa lebih besar dari subtotal item.
- Kupon hanya berfungsi jika semua ini benar saat checkout:
  1. Statusnya **Aktif**.
  2. Waktu saat ini sama dengan atau setelah waktu **Mulai pada** (jika diatur) dan sama dengan atau sebelum waktu **Berakhir pada** (jika diatur).
  3. Masih memiliki sisa penggunaan (jika **Maksimal penggunaan** diatur).
  4. Subtotal item di keranjang minimal sebesar **Subtotal minimum**.
- Jika kupon tidak berfungsi, pelanggan melihat pesan seperti "Kupon sudah kedaluwarsa", "Batas penggunaan kupon sudah tercapai", atau "Subtotal keranjang di bawah minimum kupon".
- Setiap pesanan yang memakai kupon menggunakan satu penggunaannya.

### Cara membuat kupon

![Dialog Kupon baru](screenshots/admin-coupons-new-dialog.png)

1. Pilih **Kupon baru**. Dialog **Kupon baru** akan terbuka.
2. Masukkan **Kode**, misalnya `SPRING20`. Kode disimpan dalam huruf kapital.
3. Pilih **Tipe**: **Persentase** atau **Nominal tetap**.
4. Masukkan **Nilai**. Untuk persentase, masukkan bilangan bulat (misalnya, 20 untuk diskon 20 persen). Untuk nominal tetap, masukkan rupiah.
5. Masukkan **Subtotal minimum (rupiah)**. Gunakan 0 jika tidak ada minimum.
6. Opsional: masukkan **Maksimal penggunaan**. Kosongkan untuk penggunaan tidak terbatas.
7. Biarkan **Aktif** menyala, atau nonaktifkan agar kupon dibuat dalam keadaan nonaktif.
8. Opsional: atur **Mulai pada** dan **Berakhir pada**. Kosongkan untuk mulai segera tanpa batas waktu.
9. Opsional: masukkan **Berlaku untuk (JSON)**. Baca peringatan di bawah sebelum menggunakan kolom ini.
10. Pilih **Buat kupon**. Daftar akan diperbarui dan menampilkan kupon baru.

### Cara mengubah atau menonaktifkan kupon

1. Temukan kupon dalam daftar dan pilih ikon ubahnya.
2. Ubah kolom yang Anda perlukan. Dialog ubah bekerja seperti dialog kupon baru. Mengubah kupon tidak pernah mengubah jumlah **Penggunaan**.
3. Pilih tombol simpan. Untuk menghentikan kupon tanpa menghapusnya, nonaktifkan **Aktif**.

### Cara menghapus kupon

1. Pilih ikon hapus pada kupon dan konfirmasi.
2. Kupon hanya dihapus jika belum pernah digunakan. Jika sudah digunakan, sistem menolak dan menampilkan "Gagal menghapus kupon". Nonaktifkan kupon tersebut sebagai gantinya.

> **Perhatian:** Menghapus kupon bersifat permanen. Hal ini hanya mungkin jika kupon belum pernah digunakan. Jika tidak, nonaktifkan **Aktif**.

> **Perhatian:** Penggunaan tidak pernah dikembalikan. Saat pesanan yang memakai kupon dibatalkan atau dana-nya dikembalikan, jumlah penggunaan kupon tidak berkurang. Setiap pesanan yang dibuat menggunakan satu penggunaan kupon secara permanen.

> **Perhatian:** Masukkan persentase tidak lebih dari 100. Formulir menerima angka yang lebih besar, dan tidak ada yang mencegah diskon yang lebih besar dari nilai pesanan.

> **Perhatian:** **Berlaku untuk (JSON)** disimpan tetapi tidak membatasi produk atau kategori mana yang berlaku untuk kupon. Setiap kupon berlaku untuk seluruh keranjang. Biarkan kolom ini kosong kecuali pengembang Anda memberi tahu lain.

> **Perhatian:** Jika Anda menurunkan **Maksimal penggunaan** di bawah jumlah penggunaan yang sudah terjadi, kupon langsung berhenti berfungsi. Sistem tidak memberi peringatan.

### Referensi isian: Kupon baru

| Isian                     | Wajib | Aturan dan batas                   | Catatan                                                                                                       |
| ------------------------- | ----- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Kode                      | Ya    | 2 sampai 64 karakter               | Disimpan dalam huruf kapital. Kode harus unik.                                                                |
| Tipe                      | Ya    | Persentase atau Nominal tetap      |                                                                                                               |
| Nilai                     | Ya    | Bilangan bulat, 1 atau lebih       | Diberi label "Nilai (potongan persen)" atau "Nilai (potongan rupiah)". Tidak ada batas atas untuk persentase. |
| Subtotal minimum (rupiah) | Ya    | Bilangan bulat, 0 atau lebih       | Standarnya 0.                                                                                                 |
| Maksimal penggunaan       | Tidak | Bilangan bulat, 1 atau lebih       | Kosong berarti tidak terbatas.                                                                                |
| Aktif                     | Ya    | Aktif atau nonaktif                | Kupon yang dinonaktifkan tidak bisa digunakan. Standarnya aktif.                                              |
| Mulai pada                | Tidak | Tanggal dan waktu                  | Kosong berarti bisa digunakan segera.                                                                         |
| Berakhir pada             | Tidak | Tanggal dan waktu                  | Kosong berarti tidak pernah berakhir.                                                                         |
| Berlaku untuk (JSON)      | Tidak | Harus berupa objek JSON yang valid | Hanya disimpan. Tidak membatasi kupon.                                                                        |

---

## Kartu hadiah

**Lokasi:** Bilah samping, **Toko > Kartu hadiah**. URL: `/admin/gift-cards`. **Siapa:** Admin toko atau superadmin.

![Daftar kartu hadiah](screenshots/admin-gift-cards.png)

Kartu hadiah menyimpan saldo dalam rupiah. Gunakan halaman ini untuk menerbitkan kartu, memeriksa saldo dan transaksi, serta mengubah statusnya.

### Yang Anda lihat

- **Cari:** mencocokkan kode, nama penerima, atau email penerima.
- **Status:** menu tarik-turun dengan pilihan Semua, Aktif, Sudah digunakan, Kedaluwarsa, dan Dinonaktifkan.
- Kolom: **Kode**, **Saldo**, **Awal** (nominal saat kartu diterbitkan), **Status**, **Penerima**, dan **Kedaluwarsa**.
- Dua tindakan per baris: lihat (ikon mata) dan ubah (ikon pensil).
- Panel lihat menampilkan saldo, nominal awal, penerima, pesan, tanggal terbit, tanggal kedaluwarsa, dan daftar transaksi. Menampilkan "Belum ada transaksi tercatat." jika kosong.

### Cara menerbitkan kartu hadiah

1. Pilih **Terbitkan kartu hadiah**.
2. Opsional: masukkan **Kode**. Jika dikosongkan, sistem akan membuatkannya untuk Anda.
3. Masukkan **Nominal awal** dalam rupiah. Nilainya harus 1 atau lebih.
4. Opsional: masukkan **Nama penerima**, **Email penerima**, dan **Pesan**.
5. Opsional: atur **Berakhir pada**. Kosongkan jika tidak ada tanggal kedaluwarsa.
6. Pilih tombol terbitkan. Kartu dibuat dengan saldo yang sama dengan nominal awal, dan transaksi "Diterbitkan" dicatat.

### Cara mengubah kartu hadiah

1. Pilih ikon pensil pada kartu.
2. Anda bisa mengubah **Status** (Aktif, Sudah digunakan, Kedaluwarsa, atau Dinonaktifkan), **Saldo**, **Nama penerima**, **Email penerima**, **Pesan**, dan **Berakhir pada**. Kode tidak bisa diubah.
3. Simpan.

> **Perhatian:** Mengubah **Saldo** langsung menetapkan jumlah baru. Sistem tidak mencatat transaksi untuk perubahan ini, sehingga daftar transaksi tidak akan menjelaskan selisihnya. Catat alasannya di catatan Anda sendiri.

> **Perhatian:** Tanggal kedaluwarsa tidak diterapkan secara otomatis. Kartu tidak berubah menjadi Kedaluwarsa saat tanggal **Berakhir pada** terlewati. Untuk membuat kartu kedaluwarsa, ubah **Status**-nya sendiri.

> **Perhatian:** Kartu hadiah tidak bisa dihapus. Untuk mencegah kartu digunakan, atur **Status**-nya ke Dinonaktifkan.

> **Catatan:** Kode toko saat ini tidak menyediakan cara bagi pelanggan untuk membelanjakan kartu hadiah saat checkout. Konfirmasikan dengan pengembang Anda sebelum Anda menjanjikan kepada pelanggan bahwa kartu hadiah bisa digunakan untuk membayar.

### Referensi isian: Terbitkan kartu hadiah

| Isian                 | Wajib | Aturan dan batas                             | Catatan                                                                           |
| --------------------- | ----- | -------------------------------------------- | --------------------------------------------------------------------------------- |
| Kode                  | Tidak | 4 sampai 64 karakter jika diisi              | Disimpan dalam huruf kapital. Kosong berarti dibuatkan otomatis. Kode harus unik. |
| Nominal awal (rupiah) | Ya    | Bilangan bulat, 1 atau lebih                 | Menetapkan saldo awal.                                                            |
| Nama penerima         | Tidak | Hingga 200 karakter                          |                                                                                   |
| Email penerima        | Tidak | Alamat email yang valid, hingga 200 karakter |                                                                                   |
| Pesan                 | Tidak | Hingga 1.000 karakter                        |                                                                                   |
| Berakhir pada         | Tidak | Tanggal dan waktu                            | Kosong berarti tidak kedaluwarsa. Tidak diterapkan secara otomatis.               |

### Referensi isian: Ubah kartu hadiah

| Isian                                               | Wajib      | Aturan dan batas                                        | Catatan                                            |
| --------------------------------------------------- | ---------- | ------------------------------------------------------- | -------------------------------------------------- |
| Kode                                                | Hanya baca |                                                         |                                                    |
| Status                                              | Ya         | Aktif, Sudah digunakan, Kedaluwarsa, atau Dinonaktifkan | Diubah secara manual saja.                         |
| Saldo (rupiah)                                      | Ya         | Bilangan bulat, 0 atau lebih                            | Diatur langsung. Tidak ada transaksi yang dicatat. |
| Nama penerima, Email penerima, Pesan, Berakhir pada | Tidak      | Sama seperti saat menerbitkan                           |                                                    |

---

## Buletin

**Lokasi:** Bilah samping, **Toko > Newsletter**. URL: `/admin/newsletter`. **Siapa:** Admin toko atau superadmin.

![Daftar pelanggan buletin](screenshots/admin-newsletter.png)

Halaman Newsletter menampilkan alamat email yang berlangganan buletin toko. Pelanggan berlangganan dari kotak pendaftaran di footer toko. Anda bisa berlangganan atau berhenti berlangganan sebuah alamat, dan mengekspor daftarnya sebagai file CSV.

### Yang Anda lihat

- **Cari:** "Cari berdasarkan email".
- **Status:** menu tarik-turun dengan pilihan Semua, **Berlangganan**, dan **Berhenti berlangganan**.
- Kolom: **Email**, **Status**, **Sumber** (menampilkan "Footer" untuk alamat yang mendaftar dari footer), **Berlangganan** (tanggal mereka mendaftar), dan tombol aksi.
- Tombol aksi bertuliskan **Berhenti berlangganan** untuk alamat yang berlangganan, dan **Langganan** untuk alamat yang tidak berlangganan.
- **Ekspor CSV** di pojok kanan atas.

### Cara mengubah status pelanggan buletin

1. Temukan alamat dengan **Cari berdasarkan email**.
2. Pilih **Berhenti berlangganan** atau **Langganan**. Statusnya langsung berubah.

Jika seseorang yang sudah berhenti berlangganan mendaftar lagi dengan alamat yang sama, data yang ada akan digunakan kembali dan diatur kembali menjadi Berlangganan.

### Cara mengekspor daftar

1. Atur filter **Cari** dan **Status** ke kelompok yang Anda inginkan.
2. Pilih **Ekspor CSV**. File diberi nama dengan tanggal hari ini, misalnya `newsletter-2026-12-02.csv`.

> **Perhatian:** Ekspor CSV berisi paling banyak 100 alamat pertama yang cocok. Jika Anda memiliki lebih dari 100 pelanggan buletin, file akan tidak lengkap. Persempit filter, atau minta pengembang Anda untuk ekspor lengkap, sebelum Anda menggunakan file untuk kampanye email.

> **Catatan:** Tidak ada opsi hapus. Untuk berhenti mengirim email ke sebuah alamat, gunakan **Berhenti berlangganan**.

### Referensi isian: Pelanggan buletin

| Isian  | Wajib                | Aturan                                                | Catatan                                                    |
| ------ | -------------------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| Email  | Diisi saat mendaftar | Alamat email yang valid                               | Ditampilkan sebagai kolom pencarian. Tidak diubah di sini. |
| Status | Ya                   | Berlangganan atau Berhenti berlangganan               | Diubah dengan tombol aksi.                                 |
| Sumber | Otomatis             | Footer, atau nilai sumber asli untuk pendaftaran lain | Tidak diubah di sini.                                      |

---

## Laporan

**Lokasi:** Bilah samping, **Toko > Laporan**. URL: `/admin/reports`. **Siapa:** Admin toko atau superadmin.

![Halaman Laporan pada tab Penjualan](screenshots/admin-reports.png)

Halaman Laporan menampilkan bagaimana toko sedang menjual dan berapa banyak stok yang tersedia. Halaman ini memiliki dua tab, **Penjualan** (standar) dan **Inventaris**. Pilih **Muat ulang** untuk memuat ulang kedua tab.

### Tab Penjualan

Gunakan pemilih tanggal **Dari** dan **Sampai** untuk menentukan periode. Standarnya adalah 30 hari terakhir. Halaman langsung diperbarui saat Anda mengubah tanggal.

**Yang Anda lihat:**

- **Pendapatan:** total dari total pesanan untuk pesanan lunas dalam periode tersebut. Pesanan lunas adalah pesanan berstatus Dibayar, Diproses, Dikirim, atau Terkirim.
- **Pesanan:** semua pesanan yang dibuat dalam periode, dengan jumlah pesanan lunas di bawahnya.
- **Rata-rata nilai pesanan:** pendapatan dibagi jumlah pesanan lunas.
- **Pesanan lunas:** jumlah pesanan lunas, termasuk Diproses, Dikirim, dan Terkirim.
- **Pesanan menurut status:** setiap status sebagai porsi dari semua pesanan yang dibuat dalam periode. Pesanan yang Dibatalkan, Menunggu, dan yang dana-nya Dikembalikan dihitung sebagai pesanan, tetapi tidak sebagai pendapatan.
- **Rangkaian harian:** untuk setiap hari, jumlah pesanan dan pendapatan dari pesanan lunas.
- **Produk terlaris:** 10 produk terlaris berdasarkan pendapatan, dengan nama, SKU, unit terjual, dan pendapatan.

> **Catatan:** Hari dihitung dalam waktu UTC. Untuk waktu Jakarta (WIB), pesanan yang dibuat antara tengah malam dan pukul 07.00 masuk ke hari sebelumnya dalam rangkaian harian. Totalnya tetap benar untuk periode secara keseluruhan.

### Tab Inventaris

**Yang Anda lihat:**

- **Nilai stok:** stok yang ada untuk setiap varian dikali harga saat ini, lalu dijumlahkan.
- **Varian:** jumlah varian produk dalam katalog.
- **Stok menipis:** varian dengan sisa 1 sampai 5 unit.
- **Stok habis:** varian dengan sisa 0 unit.
- **Daftar stok menipis:** hingga 10 varian, dengan stok terendah lebih dulu.
- **Pergerakan terbaru:** untuk 30 hari terakhir, perubahan bersih stok dan jumlah entri stok untuk setiap varian.

> **Catatan:** Ambang stok menipis tetap 5 unit. Ambang ini tidak bisa diubah di halaman ini.

> **Catatan:** Halaman Laporan tidak memiliki ekspor CSV atau cetak. Untuk menyimpan salinan, gunakan fungsi cetak atau tangkapan layar peramban Anda.

---

## Pertanyaan umum

**Mengapa banner baru saya tidak tampil di toko?**
Periksa empat hal: banner dalam keadaan **Aktif**, jangka waktu **Mulai pada** dan **Berakhir pada** mencakup hari ini, **Penempatan**-nya sesuai dengan area yang Anda harapkan, dan tidak ada banner lain di penempatan Promo atau Ajakan bertindak yang sama dengan **Posisi** lebih kecil yang menggantikan tempatnya.

**Mengapa saya tidak bisa menghapus kupon?**
Kupon hanya bisa dihapus jika belum pernah digunakan pelanggan. Jika sudah digunakan, nonaktifkan **Aktif** saja. Ini menjaga riwayat penggunaan tetap utuh.

**Mengapa ekspor buletin hanya berisi 100 alamat?**
Ekspor hanya mengambil 100 alamat pertama yang cocok. Persempit filter agar daftar kurang dari 100, atau minta pengembang Anda untuk ekspor lengkap.

**Bisakah saya menghapus gambar yang saya unggah secara tidak sengaja?**
Bisa, dari **Media**, tetapi hanya jika tidak ada yang menggunakannya. Pustaka tidak memeriksa penggunaan, jadi pastikan dulu bahwa tidak ada banner, produk, atau ulasan yang menunjuk ke gambar tersebut. Gambar yang sudah dihapus tidak bisa dipulihkan.

**Mengapa angka Penjualan saya tidak sesuai dengan yang saya harapkan untuk suatu hari?**
Rangkaian harian mengelompokkan pesanan berdasarkan tanggal UTC, sehingga pesanan yang dibuat pagi-pagi sekali waktu Jakarta muncul di hari sebelumnya. Periksa total periode, yang tidak terpengaruh.

**Bisakah pelanggan membayar dengan kartu hadiah?**
Tidak dengan kode toko saat ini. Konfirmasikan dengan pengembang Anda sebelum Anda menjanjikan hal ini kepada pelanggan.
