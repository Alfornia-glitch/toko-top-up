# Bab 3: Katalog dan inventaris

Bab ini membahas apa saja yang dijual toko dan berapa banyak yang tersedia di stok: produk beserta varian-variannya, level stok dan penyesuaiannya, serta merek dan kategori yang menyusun katalog.

Dalam bab ini

- Daftar produk
- Produk baru
- Ubah produk (tab Umum, Gambar, Opsi, Varian, Formulir, dan Stok)
- Inventaris: level stok, penyesuaian, dan pergerakan
- Merek
- Kategori
- Pertanyaan umum

---

## Daftar produk

**Lokasi:** Bilah samping > **Produk** · `/admin/products` · **Siapa:** Admin atau Super admin.

![Daftar produk](screenshots/admin-products.png)

Daftar produk adalah katalog Anda: setiap produk yang dijual toko, lengkap dengan harga, stok, dan statusnya.

### Yang Anda lihat

- Judul **Produk**, subjudul "Kelola katalog, harga, dan stok.", dan tombol **Produk baru**.
- Filter: **Cari** (placeholder "Cari nama, SKU, atau slug"), **Status** (**Draf**, **Aktif**, **Diarsipkan**), **Kategori** (standarnya "Semua kategori") dan **Merek** (standarnya "Semua merek"). Di ponsel, gunakan tombol **Filter**.
- Kolom: **Produk** (miniatur dan nama), **SKU**, **Status**, **Harga**, **Stok**, dan **Diperbarui**.
  - **Stok** adalah total dari semua varian produk tersebut.
  - **SKU** dan **Diperbarui** hanya muncul di layar lebar.
- Klik **Produk**, **SKU**, **Harga**, atau **Diperbarui** untuk mengurutkan.
- Di setiap baris: ikon pensil (**Ubah produk**) dan ikon arsip merah (**Arsipkan produk**). Ikon arsip disembunyikan untuk produk yang sudah diarsipkan.
- 25 produk per halaman.

### Cara mencari produk

1. Buka **Produk**.
2. Ketik sebagian nama produk, SKU, atau slug di **Cari**.
3. Persempit dengan **Status**, **Kategori**, atau **Merek** jika perlu.
4. Klik nama produk atau ikon pensil untuk membukanya.

### Cara mengarsipkan produk

Pengarsipan menyembunyikan produk dari toko tanpa menghapusnya.

1. Di baris produk, klik ikon arsip (**Arsipkan produk**).
2. Di dialog, baca "Arsipkan “[nama produk]”? Produk akan disembunyikan dari toko." lalu klik **Arsipkan**.

Untuk mengembalikannya, buka produk, atur **Status** ke **Aktif**, lalu klik **Simpan produk**.

> **Perhatian:** Pengarsipan bisa dibatalkan, tetapi produk langsung tersembunyi dari pelanggan. Pastikan tidak ada pesanan yang masih menunggu untuk dikirim sebelum Anda mengarsipkan produk.

> **Catatan:** Panel ini tidak bisa menghapus produk secara permanen. Penghapusan permanen adalah tugas Super admin.

---

## Produk baru

**Lokasi:** Produk > **Produk baru** · `/admin/products/new` · **Siapa:** Admin atau Super admin.

![Produk baru, tab Umum](screenshots/admin-products-new-tab-general.png)

Gunakan halaman ini untuk menambahkan produk ke katalog. Formulir memiliki lima tab: **Umum**, **Gambar**, **Opsi**, **Varian**, dan **Formulir**. Tab **Stok** hanya muncul saat Anda mengubah produk yang sudah ada. Anda bisa berpindah antar tab sebelum menyimpan; tidak ada yang tersimpan sampai Anda mengklik **Simpan produk**.

**Simpan produk** dan **Batal** muncul di bagian atas dan bawah formulir. **Batal** kembali ke daftar produk tanpa menyimpan.

Setelah berhasil disimpan, Anda akan kembali ke daftar produk.

Tab Umum, Gambar, Opsi, Varian, dan Formulir dijelaskan di bawah. Tab-tab tersebut sama dengan yang Anda lihat saat mengubah produk (lihat "Ubah produk").

---

## Ubah produk

**Lokasi:** Daftar produk, lalu ikon pensil (atau klik nama produk) · `/admin/products/{id}` · **Siapa:** Admin atau Super admin.

![Ubah produk, tab Stok](screenshots/admin-products-detail-tab-stock.png)

Halaman Ubah produk menggunakan formulir yang sama dengan **Produk baru**, yang sudah terisi dengan detail produk saat ini. Label tab menunjukkan berapa banyak gambar, opsi, dan varian yang dimiliki produk, misalnya "Gambar (1)", "Opsi (1)", dan "Varian (3)".

Klik **Simpan produk** di bagian atas atau bawah untuk menyimpan perubahan di tab mana pun. **Batal** membuang perubahan Anda.

### Tab Umum

Detail dasar produk.

**Cara mengubah nama, harga, atau status:**

1. Buka produk dan tetap di tab **Umum**.
2. Ubah kolom yang Anda perlukan.
3. Klik **Simpan produk**.

| Isian             | Wajib                | Aturan dan batas                          | Catatan                                                                                                                                                                                     |
| ----------------- | -------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nama              | Ya                   | Hingga 250 karakter                       | Galat: "Nama produk wajib diisi."                                                                                                                                                           |
| SKU               | Ya                   | Hingga 100 karakter, unik di semua produk | Galat: "SKU wajib diisi." Dua produk tidak boleh memakai SKU yang sama.                                                                                                                     |
| Slug              | Tidak                | Hingga 250 karakter                       | Digunakan dalam alamat web. Kosongkan untuk membuatnya dari nama. Saat Anda mengubah produk yang sudah ada, slug tetap sama ketika Anda mengganti nama, kecuali Anda mengosongkan kotaknya. |
| Deskripsi singkat | Tidak                | Hingga 1000 karakter                      | Ditampilkan di daftar produk                                                                                                                                                                |
| Deskripsi         | Tidak                | Hingga 20000 karakter                     | Deskripsi lengkap produk                                                                                                                                                                    |
| Status            | Ya                   | **Draf**, **Aktif**, atau **Diarsipkan**  | Produk baru otomatis berstatus **Draf**. Produk draf dan produk yang diarsipkan disembunyikan dari toko.                                                                                    |
| Mata uang         | Tidak                | Kode tiga huruf                           | Standarnya IDR                                                                                                                                                                              |
| Harga             | Ya                   | Bilangan bulat, 0 atau lebih              | Ditampilkan dalam rupiah. Galat: "Harga harus berupa nominal yang valid."                                                                                                                   |
| Harga pembanding  | Tidak                | Bilangan bulat, 0 atau lebih              | Kosongkan jika produk tidak sedang diskon. Galat: "Harga coret harus berupa nominal yang valid."                                                                                            |
| Merek             | Tidak                | Pilih dari merek Anda                     | Standarnya tanpa merek                                                                                                                                                                      |
| Kategori          | Tidak                | Pilih dari kategori Anda                  | Standarnya tanpa kategori                                                                                                                                                                   |
| Unggulan          | Tidak                | Aktif atau nonaktif                       | Menyorot produk di toko                                                                                                                                                                     |
| Kedatangan baru   | Tidak                | Aktif atau nonaktif                       | Menampilkan produk di bagian kedatangan baru                                                                                                                                                |
| Penawaran         | Tidak                | Aktif atau nonaktif                       | Menandai penawaran terbatas waktu. Saat diaktifkan, muncul **Promo berakhir**.                                                                                                              |
| Promo berakhir    | Jika Penawaran aktif | Tanggal dan waktu                         | Galat: "Tanggal berakhir promo tidak valid."                                                                                                                                                |
| Info pengiriman   | Tidak                | Hingga 5000 karakter                      | Ditampilkan di halaman produk                                                                                                                                                               |
| Kebijakan retur   | Tidak                | Hingga 5000 karakter                      | Ditampilkan di halaman produk                                                                                                                                                               |

### Tab Gambar

![Ubah produk, tab Gambar](screenshots/admin-products-detail-tab-images-1.png)

Foto produk. Gambar pertama menjadi miniatur di katalog.

**Cara menambah gambar:**

1. Buka tab **Gambar** dan klik **Tambah gambar**. Pustaka media akan terbuka.
2. Pilih gambar yang sudah ada, atau unggah gambar baru.
3. Opsional: ketik teks alternatif (deskripsi singkat gambar).
4. Gunakan panah atas dan bawah untuk mengubah urutan. Gambar pertama menjadi miniatur.
5. Klik **Simpan produk**.

| Aturan            | Keterangan                      |
| ----------------- | ------------------------------- |
| Jenis file        | JPEG, PNG, WebP, AVIF, atau GIF |
| Ukuran file       | Hingga 5 MiB per gambar         |
| Gambar per produk | Hingga 30                       |
| Teks alternatif   | Opsional, hingga 250 karakter   |

Untuk menghapus gambar, gunakan kontrol hapusnya. Perubahan berlaku saat Anda klik **Simpan produk**.

> **Catatan:** Tab Gambar menampilkan "Belum ada gambar. Tambahkan dari pustaka media." sampai Anda menambahkan satu gambar.

### Tab Opsi

![Ubah produk, tab Opsi](screenshots/admin-products-detail-tab-options-1.png)

Grup opsi adalah pilihan yang dipilih pelanggan, seperti Ukuran atau Warna. Tab Opsi menampilkan: "Tentukan grup opsi seperti Ukuran atau Warna beserta nilai yang bisa dipilih pelanggan."

**Cara menyiapkan opsi:**

1. Buka tab **Opsi** dan klik **Tambah opsi**.
2. Ketik nama opsi, misalnya "Ukuran".
3. Klik **Tambah nilai** dan ketik setiap nilainya, misalnya "S", "M", dan "L".
4. Untuk opsi warna, Anda bisa menambahkan kode warna untuk setiap nilai. Toko menggunakannya untuk menampilkan kotak warna.
5. Gunakan panah untuk mengurutkan ulang grup atau nilai, atau kontrol hapus untuk menghapusnya.
6. Klik **Simpan produk**.

| Isian                | Wajib | Aturan dan batas                                                     |
| -------------------- | ----- | -------------------------------------------------------------------- |
| Nama opsi            | Ya    | Hingga 100 karakter. Galat: "Setiap grup opsi harus memiliki nama."  |
| Teks nilai opsi      | Ya    | Hingga 100 karakter. Galat: "Setiap nilai opsi harus memiliki teks." |
| Kode warna (hex)     | Tidak | Hanya untuk kotak warna                                              |
| Grup opsi per produk |       | Hingga 20                                                            |
| Nilai per grup       |       | Hingga 100                                                           |

> **Perhatian:** Menyimpan akan mengganti seluruh daftar grup opsi dengan yang ada di layar. Periksa daftarnya sebelum Anda menyimpan.

### Tab Varian

![Ubah produk, tab Varian](screenshots/admin-products-detail-tab-variants-3.png)

Varian adalah versi produk yang bisa dibeli, masing-masing dengan SKU, harga, dan stoknya sendiri. Untuk kaos dengan ukuran S dan M serta warna merah dan biru, Anda akan memiliki empat varian.

**Cara menambah varian:**

1. Buka tab **Varian** dan klik **Tambah varian**. Baris baru muncul, diatur ke nilai pertama dari setiap grup opsi.
2. Isi baris: SKU, nama, harga, stok, dan status.
3. Pilih nilai di setiap pilihan opsi agar sesuai dengan kombinasinya.
4. Ulangi untuk setiap kombinasi yang Anda jual.
5. Klik **Simpan produk**.

| Isian            | Wajib | Aturan dan batas                            | Catatan                                                 |
| ---------------- | ----- | ------------------------------------------- | ------------------------------------------------------- |
| SKU              | Ya    | Hingga 100 karakter                         | Galat: "Setiap varian harus memiliki SKU dan nama."     |
| Nama             | Ya    | Hingga 200 karakter                         | Galat: "Setiap varian harus memiliki SKU dan nama."     |
| Harga            | Ya    | Bilangan bulat, 0 atau lebih                | Galat: "Setiap varian harus memiliki harga yang valid." |
| Harga pembanding | Tidak | Bilangan bulat, 0 atau lebih                | Harga pembanding opsional                               |
| Stok             | Tidak | Bilangan bulat, 0 atau lebih. Standarnya 0. | Lihat perhatian di bawah                                |
| Berat (g)        | Tidak | Bilangan bulat, 0 atau lebih                | Dalam gram                                              |
| Status           | Ya    | **Aktif** atau **Nonaktif**                 | Varian nonaktif tidak dijual                            |
| Pilihan opsi     |       | Satu untuk setiap grup opsi                 | Nilainya berasal dari tab **Opsi**                      |

Hingga 500 varian per produk.

Untuk menghapus varian, klik kontrol hapusnya lalu simpan. Varian tidak benar-benar dihapus. Varian diubah menjadi **Nonaktif** dengan stok 0 sehingga riwayatnya tetap utuh.

> **Perhatian:** Menghapus varian akan mengatur stoknya menjadi 0 dan menandainya **Nonaktif**. Varian nonaktif tetap muncul di daftar Inventaris dan dihitung sebagai stok menipis di Dasbor.

> **Perhatian:** Nilai stok di tab ini disimpan bersama produk. Jika seseorang mengubah stok varian di halaman Inventaris saat Anda membuka produk ini, menyimpan produk akan mengembalikan angka lama. Lakukan perubahan stok di tab **Stok** atau di halaman Inventaris, dan muat ulang produk sebelum Anda mengubah varian.

### Tab Formulir

![Ubah produk, tab Formulir](screenshots/admin-products-detail-tab-forms.png)

Formulir adalah detail tambahan yang harus diisi pembeli sebelum membeli, misalnya nama untuk ukiran atau permintaan tabel ukuran. Pembeli memilih salah satu formulir yang terpasang pada produk. Formulir yang ditandai **Default** akan dipilih terlebih dahulu.

Tab ini menampilkan "Pembeli memilih salah satu formulir. Formulir yang ditandai default dipilih lebih dulu." Jika belum ada formulir, tab menampilkan "Belum ada formulir. Pembeli tidak perlu mengisi data akun untuk produk ini."

**Cara menambah formulir:**

1. Buka tab **Formulir**.
2. Untuk memakai formulir siap pakai, pilih template di **Pasang template** ("Pilih template").
3. Untuk membuat formulir sendiri, klik **Formulir khusus**.
4. Masukkan **Nama formulir** dan **Deskripsi** opsional (hingga 200 karakter).
5. Tambahkan isian untuk formulir. Formulir khusus harus memiliki minimal satu isian yang valid.
6. Klik **Simpan produk**.

| Isian         | Wajib | Aturan dan batas                  | Catatan                                                                                                                                   |
| ------------- | ----- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Nama formulir | Ya    |                                   | Galat: "Setiap formulir produk perlu nama."                                                                                               |
| Deskripsi     | Tidak | Hingga 200 karakter               |                                                                                                                                           |
| Jenis         | Ya    | **Khusus** atau **Dari template** | Formulir dari template mengikuti template tersebut dan tidak bisa diubah di sini. Gunakan **Lepas & ubah** untuk membuat salinan sendiri. |

Formulir yang terhubung ke template memerlukan template tersebut tetap ada. Template yang masih dipakai produk lain tidak bisa dihapus sampai produk-produk tersebut melepasnya.

### Tab Stok

Hanya tersedia untuk produk yang sudah ada. Tab ini menampilkan varian produk beserta stok saat ini, dan memungkinkan Anda menyesuaikan setiap varian.

**Cara menyesuaikan stok dari produk:**

1. Buka produk dan klik tab **Stok**.
2. Temukan varian yang dimaksud dan klik **Sesuaikan**.
3. Dialog **Sesuaikan stok** akan terbuka. Masukkan perubahan, alasan, dan, jika perlu, referensi. Lihat "Cara menyesuaikan stok" di bagian Inventaris di bawah.

Tab ini juga menampilkan **Pergerakan terbaru**: 20 perubahan stok terakhir untuk produk ini, atau "Belum ada pergerakan stok." jika belum ada.

Petunjuknya berbunyi "Perubahan stok dicatat sebagai pergerakan. Sesuaikan varian di sini, jangan ubah dari daftar varian."

---

## Inventaris

**Lokasi:** Bilah samping > **Inventaris** · `/admin/inventory` · **Siapa:** Admin atau Super admin.

![Inventaris](screenshots/admin-inventory.png)

Inventaris menampilkan level stok setiap varian di seluruh katalog. Dari sini Anda bisa menemukan stok menipis, menyesuaikan stok, dan memeriksa riwayat perubahan stok.

### Yang Anda lihat

- Judul **Inventaris**, subjudul "Pantau level stok dan sesuaikan varian.", dan tombol **Muat ulang** yang memuat ulang kedua tabel.
- Kotak **Cari** (placeholder "Cari produk, varian, atau SKU") dengan tombol **Cari**, dan sakelar **Hanya stok menipis**.
- Tabel varian, dengan kolom:
  - **Produk**: nama dan SKU produk.
  - **Varian**: nama dan SKU varian (di layar lebar).
  - **Stok**: ditampilkan merah dan tebal jika 5 atau kurang.
  - **Status**: **Aktif** atau **Nonaktif**.
  - **Sesuaikan**: tombol untuk setiap baris.
  - 25 per halaman.
- Tabel **Pergerakan stok terbaru** di bawahnya, dengan kolom **Waktu**, **Produk**, **Varian**, **Perubahan**, **Alasan**, dan **Referensi**. Menampilkan 10 per halaman.

### Stok menipis

Stok **5 atau kurang** dihitung sebagai menipis. Aktifkan **Hanya stok menipis** untuk menampilkan varian-varian tersebut saja. Ambang yang sama juga digunakan di Dasbor.

> **Catatan:** Varian nonaktif dan varian dari produk yang diarsipkan bisa muncul di daftar stok menipis. Periksa kolom **Status** sebelum mengisi ulang stok.

### Cara menyesuaikan stok

Gunakan penyesuaian setiap kali stok fisik berubah dan sistem harus sesuai: stok yang diterima dari pemasok, barang rusak yang dihapuskan, atau hitung ulang.

1. Di halaman Inventaris, temukan varian dan klik **Sesuaikan** (atau gunakan tab **Stok** pada produk).
2. Di dialog **Sesuaikan stok**, ketik **Perubahan**. Gunakan angka positif untuk menambah stok dan angka negatif untuk mengurangi.
3. Di **Alasan**, jelaskan penyebabnya, misalnya "Stok diterima".
4. Opsional: isi **Jenis referensi** (misalnya "purchase_order") dan **ID referensi**, agar Anda bisa melacak perubahan nanti.
5. Klik **Sesuaikan stok**.

| Isian           | Wajib | Aturan dan batas          | Catatan                                                                     |
| --------------- | ----- | ------------------------- | --------------------------------------------------------------------------- |
| Perubahan       | Ya    | Bilangan bulat, tidak nol | Galat: "Masukkan bilangan bulat selain nol." Angka negatif mengurangi stok. |
| Alasan          | Ya    | 1 sampai 250 karakter     | Galat: "Alasan wajib diisi."                                                |
| Jenis referensi | Tidak | Hingga 100 karakter       |                                                                             |
| ID referensi    | Tidak | Hingga 100 karakter       |                                                                             |

Jika perubahan akan membuat stok di bawah nol, penyesuaian ditolak dengan pesan "Stok tidak boleh di bawah nol (saat ini: N)."

> **Perhatian:** Penyesuaian langsung mengubah stok yang bisa dijual toko. Penyesuaian dicatat di tabel pergerakan, tetapi tidak dicatat di log audit. Periksa angka dan tandanya (positif atau negatif) sebelum Anda klik **Sesuaikan stok**.

### Pergerakan stok terbaru

Tabel pergerakan adalah riwayat setiap perubahan stok, yang terbaru di atas.

- **Perubahan** berwarna hijau untuk penambahan dan merah untuk pengurangan.
- **Alasan** menampilkan "Pesanan" untuk stok yang dicadangkan saat pelanggan checkout, dan "Pesanan dibatalkan" saat stok dilepas kembali setelah pesanan dibatalkan atau pembayaran gagal. Alasan lain menampilkan teks yang Anda ketik.
- **Referensi** menampilkan referensi yang Anda masukkan, jika ada.

Stok dicadangkan saat pelanggan checkout dan dilepas saat pesanannya dibatalkan atau pembayarannya kedaluwarsa. Retur dan pengembalian dana tidak mengubah stok; sesuaikan sendiri saat barang kembali.

> **Catatan:** Tombol **Muat ulang** memuat ulang tabel varian dan tabel pergerakan.

---

## Merek

**Lokasi:** Bilah samping > **Merek** · `/admin/brands` · **Siapa:** Admin atau Super admin.

![Merek](screenshots/admin-brands.png)

Merek adalah produsen atau label yang menjadi milik produk. Merek ditampilkan di seluruh katalog di toko.

### Yang Anda lihat

- Judul **Merek**, subjudul "Kelola merek yang tampil di seluruh katalog." dan tombol **Merek baru**.
- Tabel dengan kolom **Logo**, **Nama**, **Slug**, **Produk** (berapa banyak produk yang memakai merek), **Status**, dan **Diperbarui**, dengan ikon ubah (**Ubah merek**) dan ikon hapus merah (**Hapus merek**) di setiap baris.
- Diurutkan berdasarkan **Nama** secara standar. Klik judul kolom untuk mengurutkan berdasarkan kolom tersebut.
- Semua merek tampil dalam satu halaman. Jika daftar kosong: "Belum ada merek."

### Cara menambah merek

1. Klik **Merek baru**.
2. Ketik **Nama**.
3. Opsional: ketik **Slug**. Kosongkan untuk membuatnya dari nama.
4. Opsional: pilih **Logo** dari pustaka media. Gunakan **Hapus** untuk melepasnya lagi.
5. Opsional: ketik **Deskripsi**.
6. Pilih **Status**: **Aktif** (standar) atau **Nonaktif**.
7. Klik **Buat merek**.

### Cara mengubah merek

1. Klik ikon ubah (**Ubah merek**) pada baris.
2. Ubah detailnya.
3. Klik **Simpan perubahan**.

| Isian     | Wajib | Aturan dan batas                             | Catatan                              |
| --------- | ----- | -------------------------------------------- | ------------------------------------ |
| Nama      | Ya    | Hingga 200 karakter                          | Galat: "Nama wajib diisi."           |
| Slug      | Tidak | Hingga 200 karakter                          | Kosongkan untuk membuatnya dari nama |
| Logo      | Tidak | JPEG, PNG, WebP, AVIF, atau GIF hingga 5 MiB | Dipilih dari pustaka media           |
| Deskripsi | Tidak | Hingga 5000 karakter                         |                                      |
| Status    | Ya    | **Aktif** atau **Nonaktif**                  | Standarnya **Aktif**                 |

### Cara menghapus merek

1. Klik ikon hapus (**Hapus merek**) pada baris.
2. Di dialog, baca "Hapus “[nama merek]”? Merek yang memiliki produk tidak bisa dihapus." lalu konfirmasi.

> **Perhatian:** Merek tidak bisa dihapus selama masih dipakai produk, apa pun statusnya. Jika muncul pesan "Pindahkan atau hapus produk yang memakai merek ini terlebih dahulu.", buka setiap produk, pilih merek lain (atau tanpa merek), simpan, lalu coba lagi.

> **Catatan:** Mengatur merek menjadi **Nonaktif** adalah cara yang lebih aman untuk menyembunyikannya jika Anda belum yakin akan membutuhkannya lagi.

---

## Kategori

**Lokasi:** Bilah samping > **Kategori** · `/admin/categories` · **Siapa:** Admin atau Super admin.

![Kategori](screenshots/admin-categories.png)

Kategori menyusun produk dalam struktur yang mudah dijelajahi, dengan kategori induk dan subkategori (misalnya "Elektronik" dengan "Ponsel" dan "Audio" di dalamnya).

### Yang Anda lihat

- Judul **Kategori**, subjudul "Susun produk dalam hierarki yang mudah dijelajahi." dan tombol **Kategori baru**.
- Tabel dengan kolom **Nama**, **Slug**, **Induk**, **Produk** (jumlah produk dalam kategori), **Urutan**, **Status**, dan **Diperbarui**, dengan ikon ubah (**Ubah kategori**) dan ikon hapus (**Hapus kategori**) di setiap baris.
- Klik judul kolom untuk mengurutkan. Semua kategori tampil dalam satu halaman. Jika daftar kosong: "Belum ada kategori."

### Cara menambah atau mengubah kategori

1. Klik **Kategori baru**, atau ikon ubah pada baris yang sudah ada.
2. Isi kolom di bawah.
3. Klik **Buat kategori** (atau **Simpan perubahan** saat mengubah).

| Isian          | Wajib | Aturan dan batas                            | Catatan                                                                                               |
| -------------- | ----- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Nama           | Ya    | Hingga 200 karakter                         | Galat: "Nama wajib diisi."                                                                            |
| Slug           | Tidak | Hingga 200 karakter                         | Kosongkan untuk membuatnya dari nama                                                                  |
| Kategori induk | Tidak | Pilih kategori, atau "Tanpa induk"          | Menjadikannya subkategori                                                                             |
| Gambar         | Tidak | Dipilih dari pustaka media                  | Ditampilkan di carousel kategori di toko                                                              |
| Deskripsi      | Tidak | Hingga 5000 karakter                        |                                                                                                       |
| Posisi         | Tidak | Bilangan bulat, 0 atau lebih. Standarnya 0. | Angka yang lebih kecil tampil lebih dulu. Galat: "Posisi harus berupa bilangan bulat nol atau lebih." |
| Status         | Ya    | **Aktif** atau **Nonaktif**                 | Standarnya **Aktif**                                                                                  |

### Aturan untuk struktur

- Kategori tidak boleh menjadi induk bagi dirinya sendiri.
- Kategori tidak boleh diletakkan di bawah salah satu subkategorinya sendiri, karena akan membentuk lingkaran.
- Kategori tidak bisa dihapus selama masih memiliki subkategori atau produk. Jumlah produk mencakup produk dengan status apa pun.

### Cara menghapus kategori

1. Klik ikon hapus (**Hapus kategori**) pada baris.
2. Di dialog, baca "Hapus “[nama kategori]”? Kategori yang memiliki produk atau subkategori tidak bisa dihapus." lalu konfirmasi.

Jika ditolak dengan pesan "Pindahkan atau hapus subkategori dan produk terlebih dahulu", pindahkan produk ke kategori lain (buka setiap produk di tab **Umum** dan ubah **Kategori**), pindahkan atau hapus subkategorinya, lalu coba lagi.

> **Perhatian:** Mengatur kategori menjadi **Nonaktif** akan menyembunyikannya di toko. Produk di dalamnya tidak dipindahkan atau disembunyikan secara otomatis.

---

## Pertanyaan umum

**Mengapa produk yang variannya saya hapus masih muncul di daftar stok menipis?**
Saat Anda menghapus varian, sistem menyimpannya dengan status **Nonaktif** dan stok 0 agar riwayatnya tidak hilang. Varian nonaktif tetap muncul di halaman Inventaris dan dihitung sebagai stok menipis. Anda bisa mengabaikannya, atau memeriksa kolom **Status** saat mengisi ulang stok.

**Saya mengubah produk dan stoknya kembali ke angka lama. Apa yang terjadi?**
Stok di tab Varian disimpan bersama bagian produk lainnya. Jika stok berubah di halaman Inventaris setelah Anda membuka produk, menyimpan produk akan menulis ulang angka yang ada saat Anda membukanya. Muat ulang produk sebelum mengubah varian, dan lakukan perubahan stok hanya dengan **Sesuaikan**.

**Bisakah saya menghapus produk?**
Tidak dari panel ini. Arsipkan saja. Produk akan hilang dari toko, dan Anda bisa mengembalikannya ke **Aktif** kapan saja. Penghapusan permanen adalah tugas Super admin.

**Mengapa saya tidak bisa menghapus merek atau kategori?**
Keduanya dilindungi selama ada yang bergantung padanya. Merek tidak bisa dihapus selama masih dipakai produk. Kategori tidak bisa dihapus selama masih memiliki produk atau subkategori. Pindahkan atau hapus dulu hal-hal tersebut, atau atur merek atau kategori menjadi **Nonaktif**.

**Apa perbedaan antara Draf, Aktif, dan Diarsipkan?**
**Draf** adalah produk yang masih Anda kerjakan: produk tidak ditampilkan kepada pelanggan. **Aktif** berarti sedang dijual. **Diarsipkan** tersembunyi dari toko tetapi tetap tersimpan, dan Anda bisa mengembalikannya ke **Aktif** kapan saja.

**Adakah cara untuk melihat apa yang berubah pada angka stok?**
Ada. Gunakan tabel **Pergerakan stok terbaru** di halaman Inventaris atau daftar **Pergerakan terbaru** di tab **Stok** produk. Setiap entri menampilkan perubahan, alasan, dan referensi yang Anda masukkan.
