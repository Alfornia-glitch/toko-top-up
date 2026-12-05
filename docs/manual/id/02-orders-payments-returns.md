# Bab 2: Pesanan, pembayaran, dan retur

Bab ini membahas pekerjaan harian dalam menangani apa yang dibeli pelanggan: mencari pesanan, memindahkannya melalui pemenuhan, memeriksa pembayaran transfer bank dan QRIS, serta menangani retur.

Dalam bab ini

- Daftar pesanan
- Detail pesanan: pemenuhan, pengiriman, pembayaran, pembatalan, dan pengembalian dana
- Pembayaran: memverifikasi bukti pembayaran QRIS
- Daftar retur dan detail retur
- Pertanyaan umum

---

## Daftar pesanan

**Lokasi:** Bilah samping > **Pesanan** · `/admin/orders` · **Siapa:** Admin atau Superadmin.

![Daftar pesanan](screenshots/admin-orders.png)

Daftar pesanan menampilkan setiap pesanan di toko, dari yang terbaru. Gunakan daftar ini untuk mencari pesanan, memeriksa apakah sudah dibayar, dan melihat sejauh mana pemenuhannya.

### Yang Anda lihat

- Judul **Pesanan** dan jumlah total yang berjalan (misalnya "3 total").
- Filter: **Cari**, **Status**, **Pembayaran**, dan **Pemenuhan**.
- Kolom: **Pesanan**, **Pelanggan**, **Status**, **Pembayaran**, **Pemenuhan**, **Total**, dan **Dibuat**.
  - **Pembayaran** dan **Pemenuhan** hanya muncul di layar lebar. Di ponsel, buka tombol filter.
- Nama dan email pelanggan. Pesanan yang dibuat tanpa akun ditampilkan sebagai "Tamu".
- Klik **Pesanan**, **Total**, atau **Dibuat** untuk mengurutkan. Klik header yang sama lagi untuk membalik urutan.
- 25 pesanan per halaman.

> **Tips:** Kotak pencarian di bagian atas layar (di samping nama Anda) belum terhubung ke apa pun. Gunakan kotak **Cari** di setiap halaman sebagai gantinya.

### Cara mencari pesanan

1. Buka **Pesanan** di bilah samping.
2. Ketik sebagian nomor pesanan, nama pelanggan, atau email pelanggan di **Cari** (placeholder "Nomor pesanan, nama, atau email"). Daftar akan diperbarui setelah jeda singkat.
3. Untuk mempersempit daftar, pilih nilai di **Status**, **Pembayaran**, atau **Pemenuhan**.
4. Klik nomor pesanan untuk membuka pesanan.

Pilihan filter:

| Filter     | Pilihan                                                                       |
| ---------- | ----------------------------------------------------------------------------- |
| Status     | Menunggu, Dibayar, Diproses, Dikirim, Terkirim, Dibatalkan, Dana dikembalikan |
| Pembayaran | Menunggu, Dibayar, Dana dikembalikan                                          |
| Pemenuhan  | Belum dipenuhi, Sebagian, Terpenuhi                                           |

> **Catatan:** Filter **Pembayaran** tidak memiliki pilihan "Gagal". Pesanan yang dibatalkan sebelum uang apa pun dibayarkan menampilkan pembayaran gagal dan tidak dapat ditemukan dengan filter Pembayaran. Untuk menemukannya, gunakan **Status** dengan nilai **Dibatalkan**.

---

## Detail pesanan

**Lokasi:** Bilah samping > **Pesanan**, lalu klik nomor pesanan · `/admin/orders/{id}` · **Siapa:** Admin atau Superadmin.

![Detail pesanan](screenshots/admin-orders-detail.png)

Halaman pesanan adalah satu-satunya tempat untuk melihat semua hal tentang satu pesanan: siapa yang membeli, apa yang dibeli, bagaimana pembayarannya, bagaimana pengirimannya, dan apa yang sudah terjadi sejauh ini.

### Yang Anda lihat

Header halaman menampilkan nomor pesanan, lencana status (status pesanan, pembayaran, dan pemenuhan), serta tanggal pesanan dibuat. Dua tombol berada di bagian atas: **Kembali ke pesanan** dan **Kirim pesanan**.

Dari atas ke bawah:

1. **Pelanggan**: nama, email, dan ID akun. Untuk pesanan tamu, judulnya berbunyi "Pesanan tamu".
2. **Alamat pengiriman** dan **Alamat penagihan**.
3. **Item**: setiap produk dengan SKU, jumlah, harga satuan, total baris, dan status item.
4. **Ringkasan biaya**: subtotal, diskon (hanya jika ada), pengiriman, pajak, dan total akhir.
5. **Pemenuhan**: formulir untuk mengubah status pesanan, kurir, nomor resi, dan perkiraan tiba.
6. **Linimasa**: setiap kejadian pada pesanan, yang terbaru di atas, dengan **Tambah catatan** di sebelahnya.
7. **Penjemputan KiriminAja**: hanya ditampilkan jika pembeli memilih KiriminAja untuk pengiriman.
8. **Tandai pembayaran diterima**: hanya ditampilkan jika pesanan memiliki pembayaran transfer bank atau iPaymu yang menunggu untuk ditandai.
9. **Pengiriman**: setiap pengiriman dengan riwayat statusnya, dan tombol **Perbarui status** untuk pengiriman yang belum selesai.
10. **Pembayaran**: percobaan pembayaran yang tercatat untuk pesanan ini.
11. **Catatan pesanan**: catatan yang ditulis pelanggan saat checkout, jika ada.

### Status pesanan dan perubahan yang diizinkan

Anda hanya dapat memindahkan pesanan mengikuti jalur di bawah ini. Daftar **Status pesanan** hanya menawarkan opsi yang diizinkan dari status saat ini.

| Dari              | Status berikutnya yang diizinkan        |
| ----------------- | --------------------------------------- |
| Menunggu          | Dibayar, Dibatalkan                     |
| Dibayar           | Diproses, Dibatalkan, Dana dikembalikan |
| Diproses          | Dikirim, Dibatalkan, Dana dikembalikan  |
| Dikirim           | Terkirim, Dana dikembalikan             |
| Terkirim          | Dana dikembalikan                       |
| Dibatalkan        | tidak ada (final)                       |
| Dana dikembalikan | tidak ada (final)                       |

Tombol **Kirim pesanan** tidak aktif (abu-abu) selama pesanan berstatus **Menunggu**, **Dibatalkan**, atau **Dana dikembalikan**. Tombol ini menampilkan pesan "Pengiriman tidak dapat dibuat selama pesanan berstatus ...".

> **Catatan:** Menyimpan perubahan status tidak meminta konfirmasi. Baca akibatnya di bagian-bagian di bawah sebelum Anda menyimpan.

### Cara memperbarui status, kurir, dan nomor resi

Gunakan ini saat Anda mengubah status pesanan secara manual, misalnya untuk menandai pesanan sebagai **Diproses** atau **Terkirim**.

1. Buka pesanan.
2. Di **Pemenuhan**, pilih nilai baru di **Status pesanan**.
3. Jika ada, ketik **Kurir** dan **Nomor resi**.
4. Untuk mengatur perkiraan pengiriman, pilih tanggal dan waktu di **Estimasi tiba**. Biarkan kosong untuk menghapus perkiraan.
5. Klik **Simpan pemenuhan**.

Linimasa mencatat "Status berubah dari X menjadi Y". Tombol tetap tidak aktif selama perubahan yang dipilih tidak diizinkan.

| Kolom isian    | Wajib | Aturan dan batas                                             | Catatan                                                                                                                                                                                    |
| -------------- | ----- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status pesanan | Ya    | Hanya status berikutnya yang diizinkan (lihat tabel di atas) | Memilih **Dibayar** pada pesanan Menunggu hanya mungkin jika pesanan memiliki pembayaran transfer bank atau iPaymu yang perlu ditandai. Pesanan QRIS diverifikasi dari halaman Pembayaran. |
| Kurir          | Tidak | Hingga 150 karakter                                          | Ditampilkan di header pesanan                                                                                                                                                              |
| Nomor resi     | Tidak | Hingga 200 karakter                                          | Ditampilkan di header pesanan                                                                                                                                                              |
| Estimasi tiba  | Tidak | Tanggal dan waktu                                            | Kosong berarti menghapus perkiraan                                                                                                                                                         |

> **Perhatian:** Memilih **Dibatalkan** atau **Dana dikembalikan** di sini memiliki efek samping. Lihat "Cara membatalkan pesanan" dan "Cara menandai pesanan sebagai dana dikembalikan" di bawah.

### Cara mengirim pesanan

Gunakan **Kirim pesanan** untuk mencatat bahwa paket telah meninggalkan gudang, atau bahwa paket sudah dikemas dan menunggu penjemputan.

![Dialog Kirim pesanan](screenshots/admin-orders-detail-ship-dialog.png)

1. Buka pesanan dan klik **Kirim pesanan**.
2. Di dialog **Kirim pesanan**, ketik **Kurir** (misalnya "FedEx").
3. Pilih **Status**: **Sudah dikirim** (bawaan) atau **Sudah dikemas**.
4. Opsional, ketik **Nomor resi (opsional)**.
5. Klik **Buat pengiriman**. Klik **Batal** untuk menutup dialog tanpa menyimpan.

| Kolom isian           | Wajib | Aturan dan batas                         | Catatan                                                                                              |
| --------------------- | ----- | ---------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Kurir                 | Ya    | 1 sampai 150 karakter                    | Dialog menampilkan "Kurir wajib diisi." jika kosong                                                  |
| Status                | Ya    | **Sudah dikirim** atau **Sudah dikemas** | **Sudah dikirim** menandai pesanan sebagai terpenuhi. **Sudah dikemas** berarti paket siap dijemput. |
| Nomor resi (opsional) | Tidak | Hingga 200 karakter                      | Biarkan kosong jika kurir belum menerbitkannya                                                       |

> **Perhatian:** Membuat pengiriman **Sudah dikirim** langsung memindahkan pesanan ke **Dikirim**, termasuk saat pesanan masih **Dibayar**. Kurir dan nomor resi yang Anda masukkan juga menggantikan nilai yang sudah ditampilkan di header pesanan. Periksa keduanya sebelum Anda klik **Buat pengiriman**.

### Cara memperbarui pengiriman

Gunakan ini untuk mencatat setiap tahap perjalanan paket setelah dikirim secara manual.

1. Buka pesanan dan temukan pengiriman di kartu **Pengiriman**.
2. Klik **Perbarui status** pada pengiriman tersebut. (Tombol tidak ditampilkan untuk pengiriman yang sudah selesai.)
3. Di dialog **Perbarui status pengiriman**, pilih **Status**.
4. Opsional, atur **Tanggal dan waktu** (biarkan kosong untuk memakai waktu saat ini), **Lokasi**, **Nomor resi (opsional)**, dan **Catatan**.
5. Klik **Simpan pembaruan**.

Status yang dapat dipilih: **Diproses**, **Dikirim**, **Dalam perjalanan**, **Sedang diantar**, **Terkirim**, **Dikembalikan**, **Bermasalah**, dan **Dibatalkan**.

| Kolom isian           | Wajib | Aturan dan batas                         | Catatan                                      |
| --------------------- | ----- | ---------------------------------------- | -------------------------------------------- |
| Status                | Ya    | Salah satu status yang tercantum di atas |                                              |
| Tanggal dan waktu     | Tidak | Bawaan waktu saat ini                    |                                              |
| Lokasi                | Tidak | Hingga 200 karakter                      |                                              |
| Nomor resi (opsional) | Tidak |                                          | Memperbarui nomor resi jika Anda mengubahnya |
| Catatan               | Tidak | Hingga 2000 karakter                     |                                              |

Cara pesanan mengikuti pengiriman:

- **Diproses**, **Dikirim**, **Dalam perjalanan**, dan **Sedang diantar** memindahkan pesanan maju ke **Dikirim** (atau **Diproses**). Status ini tidak pernah memindahkan pesanan mundur.
- **Terkirim** memindahkan pesanan ke **Terkirim**.
- **Dikembalikan**, **Bermasalah**, dan **Dibatalkan** dicatat pada pengiriman, tetapi status pesanan tidak berubah.
- Setelah pengiriman berstatus **Terkirim**, **Dikembalikan**, atau **Dibatalkan**, statusnya final dan tidak dapat diperbarui lagi.
- Pengiriman yang dipesan melalui integrasi kurir (KiriminAja) diperbarui oleh kurir, bukan secara manual.

### Cara menandai pembayaran transfer bank diterima

Gunakan ini saat pelanggan sudah membayar melalui transfer bank atau iPaymu dan Anda sudah memastikan uangnya masuk. Kartu **Tandai pembayaran diterima** hanya muncul jika pesanan memiliki pembayaran seperti itu yang menunggu.

1. Buka pesanan dan temukan kartu **Tandai pembayaran diterima**. Kartu ini menampilkan metode yang dipilih pembeli.
2. Di **Referensi**, ketik referensi transfer bank atau nomor kwitansi.
3. Opsional, ketik **Catatan** internal.
4. Klik **Tandai dibayar**.

Efeknya:

- Pembayaran menjadi **Berhasil**.
- Jika pesanan berstatus **Menunggu**, pesanan menjadi **Dibayar**. Linimasa menampilkan "Pembayaran diselesaikan melalui ... (ref ...)".
- Menandai pembayaran pada pesanan yang sudah **Dibatalkan** atau **Dana dikembalikan** akan ditolak.
- Pembayaran QRIS tidak dapat ditandai di sini. Verifikasi di halaman Pembayaran (lihat di bawah).

| Kolom isian | Wajib      | Aturan dan batas     | Catatan                                                                                          |
| ----------- | ---------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| Referensi   | Dianjurkan | Hingga 200 karakter  | Referensi transfer bank atau nomor kwitansi. Placeholder: "No. referensi transfer atau kwitansi" |
| Catatan     | Tidak      | Hingga 2000 karakter | Hanya internal. Placeholder: "Catatan internal (opsional)"                                       |

> **Perhatian:** **Tandai dibayar** tidak memiliki langkah konfirmasi. Tekan hanya setelah Anda memeriksa uangnya di rekening bank Anda. Jika penjualan dicatat di akuntansi (posting otomatis aktif), menandai pembayaran juga mencatat penjualan tersebut.

### Cara menambahkan catatan internal

Gunakan catatan untuk mencatat panggilan telepon, permintaan khusus, atau hal apa pun yang perlu diketahui tim tentang pesanan ini.

1. Buka pesanan dan gulir ke **Linimasa**.
2. Ketik di kotak **Tulis catatan internal**.
3. Klik **Tambah catatan**.

Catatan akan ditambahkan ke linimasa. Catatan tidak mengubah status pesanan. Catatan bersifat internal dan tidak ditampilkan kepada pelanggan.

| Kolom isian | Wajib | Aturan dan batas     |
| ----------- | ----- | -------------------- |
| Catatan     | Ya    | Hingga 2000 karakter |

### Cara membatalkan pesanan

Batalkan pesanan saat pelanggan memintanya, saat stok tidak dapat dipasok, atau saat pembayaran tidak pernah masuk dan memang tidak akan masuk.

1. Buka pesanan.
2. Di **Pemenuhan**, pilih **Dibatalkan** pada **Status pesanan**.
3. Klik **Simpan pemenuhan**.

Yang terjadi:

- Pesanan menjadi **Dibatalkan**. Ini bersifat final.
- Status pembayaran menjadi **Dana dikembalikan** jika uang sudah dibayarkan, jika tidak maka menjadi **Gagal**.
- Pembayaran apa pun yang masih menunggu ditandai **Gagal**.
- Stok dikembalikan untuk setiap item dalam pesanan.
- Linimasa menampilkan "Pesanan dibatalkan: Dibatalkan oleh admin".

> **Perhatian:** Membatalkan pesanan tidak mengirim uang kembali kepada pelanggan. Jika pelanggan sudah membayar, kembalikan dananya sendiri dan catat pengembaliannya (lihat bagian berikutnya). Tidak ada langkah konfirmasi.

> **Perhatian:** Pesanan yang dibatalkan tidak dapat dibuka kembali dari panel ini. Rencanakan pembatalan sebelum Anda menyimpannya.

### Cara menandai pesanan sebagai dana dikembalikan

Gunakan **Dana dikembalikan** saat Anda sudah mengembalikan uang pelanggan di luar sistem.

1. Buka pesanan.
2. Di **Pemenuhan**, pilih **Dana dikembalikan** pada **Status pesanan**.
3. Klik **Simpan pemenuhan**.

Yang terjadi:

- Pesanan menjadi **Dana dikembalikan**. Ini bersifat final.
- Status pembayaran menjadi **Dana dikembalikan**.
- Linimasa mencatat perubahan tersebut, dan penjualan dibalik di akuntansi jika posting otomatis aktif.

> **Perhatian:** Panel ini tidak mengirim uang kepada pelanggan. Bayarkan pengembalian dana melalui bank atau penyedia pembayaran Anda terlebih dahulu, lalu tandai pesanan sebagai **Dana dikembalikan** agar catatan tetap benar.

> **Perhatian:** Mengembalikan dana pesanan tidak mengembalikan stoknya. Jika barang kembali ke gudang, tambahkan stok dengan penyesuaian di halaman Inventaris (lihat Bab 3).

### Penjemputan KiriminAja

Kartu ini hanya muncul jika pembeli memilih layanan pengiriman KiriminAja saat checkout.

1. Di kartu **Penjemputan KiriminAja**, buka **Jadwal penjemputan** dan pilih slot. Hanya slot yang terbuka yang ditampilkan.
2. Klik **Pesan penjemputan**. Jika Anda tidak memilih slot, sistem memakai slot terbuka pertama.
3. Untuk membatalkan penjemputan yang sudah dipesan, klik **Batalkan penjemputan**, ketik **Alasan pembatalan** (5 sampai 200 karakter) di dialog **Batalkan penjemputan KiriminAja**, lalu konfirmasi.

Jika kartu bertuliskan "Tidak ada jadwal tersedia", saat ini tidak ada slot penjemputan yang terbuka. Coba lagi nanti.

### Linimasa dan catatan

Linimasa mencantumkan kejadian pesanan, yang terbaru di atas: perubahan status, pengiriman, pembayaran, pembayaran yang diverifikasi, catatan, dan pembaruan retur. Ini adalah riwayat utama sebuah pesanan.

Perubahan pada pesanan, pembayaran, retur, produk, stok, dan pelanggan dicatat di linimasa atau riwayat pembayaran, bukan di log audit. Log audit mencakup balasan dan perubahan tiket dukungan, serta keputusan ulasan. Superadmin dapat melihat log audit.

---

## Pembayaran

**Lokasi:** Bilah samping > **Pembayaran** · `/admin/payments` · **Siapa:** Admin atau Superadmin.

![Antrean pembayaran](screenshots/admin-payments.png)

Pembayaran adalah antrean untuk pembayaran **QRIS**. Pembayaran QRIS menggunakan jumlah unik (total pesanan ditambah kode kecil), sehingga transfer bank dapat dicocokkan dengan pesanan yang tepat. Pelanggan mengunggah tangkapan layar transfer, yang disebut bukti. Anda membandingkan bukti dengan mutasi rekening bank Anda, lalu menyetujui atau menolaknya.

Antrean ini terpisah dari pembayaran yang ditampilkan di halaman pesanan. Pembayaran transfer bank dan iPaymu ditandai dari pesanan (lihat "Cara menandai pembayaran transfer bank diterima" di atas).

### Yang Anda lihat

- Judul **Pembayaran**, jumlah total yang berjalan, dan deskripsi "Cocokkan bukti pembayaran QRIS dengan mutasi bank, mulai dari yang terlama."
- Filter **Status**. Secara bawaan menampilkan **Menunggu verifikasi**. Pilihan: **Menunggu verifikasi**, **Menunggu pembayaran**, **Ditolak**, **Dibayar**, **Kedaluwarsa**, dan **Semua status**.
- Kolom: **Pesanan**, **Pelanggan**, **Total** (dalam IDR), **Status**, **Diunggah** (kapan bukti terbaru tiba), dan **Usia** (waktu sejak unggahan, atau sejak pembayaran dibuat jika belum ada bukti yang masuk). **Diunggah** dan **Usia** hanya muncul di layar lebar.
- Urutan terlama di atas, sehingga pembayaran yang paling lama menunggu berada paling atas. 25 per halaman.

### Status pembayaran QRIS

| Status yang ditampilkan di UI | Artinya                                                                | Langkah selanjutnya                                                                                                             |
| ----------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Menunggu pembayaran           | Pelanggan telah diberi jumlah untuk dibayar dan jendela waktu 30 menit | Pelanggan mengunggah bukti (berpindah ke **Menunggu verifikasi**), atau waktunya habis (berpindah ke **Kedaluwarsa**)           |
| Menunggu verifikasi           | Bukti telah diunggah dan perlu Anda periksa                            | Anda menyetujui (berpindah ke **Dibayar**) atau menolak (berpindah ke **Ditolak**). Tidak pernah kedaluwarsa dengan sendirinya. |
| Ditolak                       | Anda menolak bukti                                                     | Pelanggan dapat mengunggah bukti baru (kembali ke **Menunggu verifikasi**) atau waktunya habis (berpindah ke **Kedaluwarsa**)   |
| Dibayar                       | Anda menyetujui pembayaran                                             | Final                                                                                                                           |
| Kedaluwarsa                   | Jendela waktu habis sebelum bukti diterima                             | Final. Pesanan dibatalkan.                                                                                                      |

| Dari                             | Ke                  | Yang memicu                                       |
| -------------------------------- | ------------------- | ------------------------------------------------- |
| Menunggu pembayaran              | Menunggu verifikasi | Pelanggan mengunggah bukti                        |
| Ditolak                          | Menunggu verifikasi | Pelanggan mengunggah bukti baru                   |
| Menunggu verifikasi              | Dibayar             | Anda, dengan **Setujui pembayaran**               |
| Menunggu verifikasi              | Ditolak             | Anda, dengan **Tolak bukti**                      |
| Menunggu pembayaran atau Ditolak | Kedaluwarsa         | Waktu habis (sistem memeriksanya secara otomatis) |

> **Perhatian:** Saat pembayaran kedaluwarsa, sistem membatalkan pesanan dengan alasan "Batas waktu pembayaran habis" dan mengembalikan stoknya. Ini terjadi secara otomatis, tanpa pemberitahuan kepada Anda.

### Cara menyetujui pembayaran QRIS

![Tinjauan pembayaran](screenshots/admin-payments-detail.png)

1. Di daftar, klik **Pesanan** dari pembayaran yang ingin Anda periksa. Halaman **Tinjauan pembayaran** akan terbuka.
2. Lihat gambar **Bukti** di sebelah kiri. Jika gambar tidak dapat dimuat, halaman menampilkan "Gambar bukti tidak dapat dimuat."
3. Di sebelah kanan, baca kartu **Pesanan**. Kartu ini menampilkan total beserta kode unik, misalnya "Dasar Rp 1.000.000 + kode 123".
4. Buka mutasi (rekening koran) bank Anda dan temukan kredit untuk jumlah yang persis sama.
5. Centang **Saya sudah memeriksa mutasi bank untuk jumlah persis ini (Rp ...)**. Tombol **Setujui pembayaran** tidak aktif sampai Anda melakukannya.
6. Klik **Setujui pembayaran**.

Efeknya:

- Pembayaran menjadi **Dibayar**.
- Bukti ditandai disetujui.
- Pesanan menjadi **Dibayar** (jika sebelumnya **Menunggu**), dan linimasa menampilkan "Pembayaran diselesaikan melalui ... ".
- Tindakan ini aman untuk diulang. Menyetujui pembayaran yang sudah dibayar tidak melakukan apa-apa lagi.

### Cara menolak pembayaran QRIS

Tolak bukti saat jumlahnya tidak cocok, gambarnya tidak dapat dibaca, atau transfernya tidak dapat Anda temukan di mutasi bank.

1. Buka pembayaran di halaman **Tinjauan pembayaran**.
2. Di **Alasan penolakan**, pilih salah satu: **Jumlah salah**, **Bukti tidak terbaca**, **Tidak ada mutasi yang cocok**, atau **Lainnya**.
3. Opsional, ketik **Catatan (opsional, ditampilkan ke pelanggan)**, hingga 500 karakter.
4. Klik **Tolak bukti**.

Efeknya:

- Pembayaran menjadi **Ditolak** dan bukti ditandai ditolak.
- Linimasa pesanan menampilkan "Bukti pembayaran ditolak (alasan). Silakan unggah bukti baru."
- Pelanggan dapat mengunggah bukti baru, hingga 5 kali per jam, sebelum jendela waktu habis.

> **Perhatian:** **Tolak bukti** tidak memiliki kotak centang dan tidak ada konfirmasi. Periksa mutasi bank sebelum Anda menekannya.

### Log audit tinjauan pembayaran

Di bagian bawah halaman **Tinjauan pembayaran**, **Log audit** mencantumkan setiap langkah: **Dibuat**, **Bukti diunggah**, **Disetujui**, **Ditolak**, dan **Kedaluwarsa**, beserta catatan dan alasan penolakan. Halaman menampilkan "Belum ada aktivitas." sampai ada sesuatu yang terjadi.

### Kesalahan umum

- "Status pembayaran berubah. Muat ulang lalu coba lagi.": orang lain mengubah pembayaran pada waktu yang sama. Muat ulang halaman dan periksa statusnya lagi.
- "Pembayaran berstatus ... tidak dapat disetujui." atau "Pembayaran berstatus ... tidak dapat ditolak.": pembayaran tidak lagi berada dalam status yang memungkinkan tindakan ini (misalnya sudah kedaluwarsa).

---

## Daftar retur

**Lokasi:** Bilah samping > **Retur** · `/admin/returns` · **Siapa:** Admin atau Superadmin.

![Daftar retur](screenshots/admin-returns.png)

Retur menampilkan permintaan retur dan penukaran yang dibuat pelanggan. Pelanggan membuat permintaan ini dari akun mereka. Anda tidak dapat membuat permintaan dari panel ini.

### Yang Anda lihat

- Judul **Pengembalian**, jumlah total yang berjalan, dan deskripsi "Lacak permintaan pengembalian dan penukaran hingga selesai."
- Filter: **Cari** (placeholder "Nomor pesanan, email, atau produk"), **Status** (**Diajukan**, **Disetujui**, **Ditolak**, **Diterima**, **Dana dikembalikan**, **Selesai**), dan **Jenis** (**Semua jenis**, **Pengembalian**, **Penukaran**).
- Kolom: **Pengembalian** (`#` diikuti 8 karakter pertama ID permintaan), **Pesanan**, **Produk** (layar lebar), **Pelanggan** (email, atau "Tamu"), **Jenis** (layar lebar), **Status**, **Pengembalian dana** (jumlah, atau tanda strip), dan **Dibuat** (layar lebar).
- Terbaru di atas. 25 per halaman. Daftar ini tidak memiliki kontrol urutan.

### Cara membuka retur

1. Gunakan **Status** atau **Jenis** untuk mempersempit daftar, atau ketik di **Cari**.
2. Klik nomor retur. Halaman detail retur akan terbuka.

---

## Detail retur

**Lokasi:** Bilah samping > **Retur**, lalu klik nomor retur · `/admin/returns/{id}` · **Siapa:** Admin atau Superadmin.

![Detail retur](screenshots/admin-returns-detail.png)

Halaman detail retur menampilkan apa yang diminta pelanggan, alasannya, dan keputusan Anda. Halaman ini juga memuat penyelesaian (cara pelanggan dipulihkan haknya) dan tombol-tombol untuk memajukan permintaan.

### Yang Anda lihat

- Judul "Pengembalian #" atau "Penukaran #" dengan ID permintaan, status, dan jenisnya.
- **Permintaan**: status saat ini, jenis, penyelesaian, jumlah pengembalian dana, tanggal dan waktu penyelesaian, siapa yang menyelesaikan, serta kapan terakhir diperbarui.
- **Pelanggan** dan **Pesanan**: siapa yang meminta, nomor pesanan, item pesanan, dan kapan diminta.
- **Item**: produk, SKU, jumlah, dan harga satuan.
- **Alasan**: alasan yang diberikan pelanggan beserta catatannya. Untuk penukaran, varian pengganti juga ditampilkan di sini.
- **Bukti**: foto yang dilampirkan pelanggan. Klik salah satu untuk melihatnya dalam ukuran penuh.
- **Alamat penjemputan**, jika pelanggan memberikannya.
- **Penyelesaian**: formulir untuk penyelesaian, jumlah pengembalian dana, dan catatan internal.
- **Tindakan**: tombol untuk langkah berikutnya.

### Status retur dan perubahan yang diizinkan

| Dari              | Status berikutnya yang diizinkan |
| ----------------- | -------------------------------- |
| Diajukan          | Disetujui, Ditolak               |
| Disetujui         | Diterima, Ditolak                |
| Diterima          | Dana dikembalikan, Selesai       |
| Dana dikembalikan | Selesai                          |
| Ditolak           | tidak ada (final)                |
| Selesai           | tidak ada (final)                |

Kartu **Tindakan** hanya menampilkan tombol yang diizinkan dari status saat ini:

| Status saat ini      | Tombol                                                                   |
| -------------------- | ------------------------------------------------------------------------ |
| Diajukan             | **Setujui**, **Tolak**                                                   |
| Disetujui            | **Tandai diterima**, **Tolak**                                           |
| Diterima             | **Kembalikan dana**, **Selesaikan**                                      |
| Dana dikembalikan    | **Selesaikan**                                                           |
| Ditolak atau Selesai | tidak ada. Halaman menampilkan "Pengembalian ini sudah berstatus final." |

### Cara meninjau dan menyetujui permintaan retur

1. Buka retur dari daftar.
2. Baca **Alasan** dan catatan pelanggan.
3. Lihat **Item** dan foto **Bukti** apa pun.
4. Jika permintaan valid, klik **Setujui**. Status menjadi **Disetujui**.
5. Jika tidak valid, klik **Tolak**. Status menjadi **Ditolak** dan permintaan ditutup.

> **Perhatian:** Kedua tombol tidak meminta konfirmasi. **Tolak** menutup permintaan untuk selamanya.

### Cara mencatat retur yang diterima

1. Setelah barang pelanggan sampai ke Anda, buka retur.
2. Klik **Tandai diterima**. Status menjadi **Diterima**.

Menerima barang tidak mengubah stok. Tambahkan barang kembali ke stok di halaman Inventaris jika barang tersebut layak dijual kembali (lihat Bab 3).

### Cara mengatur penyelesaian dan pengembalian dana

Gunakan formulir **Penyelesaian** untuk mencatat bagaimana pelanggan akan dikompensasi. Formulir ini tidak mengirim uang dengan sendirinya.

1. Pilih nilai di **Penyelesaian**: **Belum ada penyelesaian**, **Metode pembayaran awal**, **Kartu hadiah**, atau **Kartu**.
2. Di **Jumlah pengembalian dana**, ketik jumlahnya. Teks bantuan menampilkan "Jumlah dalam mata uang pesanan." untuk retur dan "Jumlah dalam mata uang toko." untuk penukaran. Masukkan angka yang valid saja.
3. Untuk penukaran, ketik **ID varian penukaran** (placeholder "ID varian") dari produk pengganti. Ketik persis seperti yang tertulis di katalog.
4. Opsional, ketik **Catatan internal** (hingga 2000 karakter).
5. Klik **Simpan detail** untuk menyimpan nilai ini. Menyimpan tidak mengubah status. Teks bantuan menampilkan "Menyimpan detail tidak mengubah status pengembalian."

Untuk menyelesaikan pengembalian dana, klik **Kembalikan dana**. Jika kolom jumlah masih kosong, halaman akan meminta Anda mengisinya terlebih dahulu ("Masukkan jumlah pengembalian dana sebelum menandai pengembalian ini sebagai dana dikembalikan."). Klik **Selesaikan** saat kasus sudah ditutup. **Selesaikan** tidak meminta jumlah; tombol ini memakai jumlah yang sudah disimpan.

### Tabel referensi status retur

| Status            | Artinya                                        |
| ----------------- | ---------------------------------------------- |
| Diajukan          | Pelanggan telah meminta retur atau penukaran   |
| Disetujui         | Anda telah menerima permintaan                 |
| Ditolak           | Anda telah menolak permintaan (final)          |
| Diterima          | Barang sudah kembali ke Anda                   |
| Dana dikembalikan | Anda telah mengembalikan dana kepada pelanggan |
| Selesai           | Kasus telah ditutup (final)                    |

> **Perhatian:** Pengembalian dana tidak mengirim uang kembali melalui penyedia pembayaran. Bayarkan pelanggan sendiri, lalu catat di sini.

> **Perhatian:** **Diterima**, **Dana dikembalikan**, dan **Selesai** tidak mengubah stok. Restok barang di halaman Inventaris jika seharusnya dijual kembali.

> **Perhatian:** Saat posting otomatis diaktifkan di akuntansi, jurnal pengembalian dana dicatat pada **Dana dikembalikan** atau **Selesai**, tetapi hanya jika jumlah pengembalian dana sudah disimpan. Menekan **Selesaikan** setelah menyimpan jumlah juga memposting jurnal tersebut. Periksa jumlahnya sebelum Anda menyelesaikan retur.

> **Catatan:** Setiap perubahan status dicatat di linimasa pesanan ("Retur ... berubah dari X menjadi Y").

---

## Pertanyaan umum

**Mengapa filter Pembayaran tidak memiliki "Gagal"?**
Pesanan yang dibatalkan sebelum uang apa pun dibayarkan dicatat dengan pembayaran gagal, tetapi filter Pembayaran hanya menawarkan **Menunggu**, **Dibayar**, dan **Dana dikembalikan**. Untuk menemukan pesanan tersebut, atur **Status** ke **Dibatalkan**.

**Mengapa tombol Kirim pesanan tidak aktif?**
Pengiriman tidak dapat dibuat saat pesanan berstatus **Menunggu**, **Dibatalkan**, atau **Dana dikembalikan**. Untuk pesanan **Menunggu**, selesaikan atau verifikasi pembayaran terlebih dahulu agar pesanan menjadi **Dibayar**.

**Pelanggan mengatakan sudah membayar lewat transfer bank, tetapi pesanannya masih Menunggu. Apa yang harus saya lakukan?**
Periksa rekening koran bank Anda. Jika uangnya sudah masuk, buka pesanan dan gunakan kartu **Tandai pembayaran diterima** dengan nomor referensi dari bank. Untuk pembayaran QRIS, periksa halaman **Pembayaran** sebagai gantinya.

**Bisakah saya membatalkan pembatalan atau pengembalian dana?**
Tidak. **Dibatalkan** dan **Dana dikembalikan** adalah status final, dan panel ini tidak dapat membukanya kembali. Jika pesanan seharusnya tetap berjalan, bicarakan dengan superadmin sebelum Anda membatalkannya. Jika pelanggan masih menginginkan barangnya, minta mereka membuat pesanan baru.

**Mengapa pesanan langsung melompat ke Dikirim?**
Pengiriman **Sudah dikirim** langsung memindahkan pesanan ke **Dikirim**, bahkan dari **Dibayar**. Sistem tidak mewajibkan langkah **Diproses** terlebih dahulu. Pastikan pesanan benar-benar sedang dalam perjalanan sebelum Anda membuat pengiriman **Sudah dikirim**, karena pesanan langsung ditandai terpenuhi.
