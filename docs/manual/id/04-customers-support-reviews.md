# Bab 4: Pelanggan, dukungan, dan ulasan

Bab ini membahas sisi pelanggan di toko: mencari pelanggan dan pesanan mereka, menjawab tiket dukungan, serta memoderasi ulasan produk sebelum tampil di toko.

Dalam bab ini

- Daftar pelanggan
- Detail pelanggan
- Daftar tiket dukungan
- Detail tiket dukungan: balasan, status, prioritas, dan penugasan
- Moderasi ulasan
- Pertanyaan umum

---

## Daftar pelanggan

**Lokasi:** Bilah samping > **Pelanggan** · `/admin/customers` · **Siapa:** Admin atau Super admin.

![Daftar pelanggan](screenshots/admin-customers.png)

Daftar pelanggan menampilkan orang-orang yang sudah mendaftarkan akun di toko. Gunakan daftar ini untuk mencari seseorang dan melihat berapa banyak yang sudah mereka belanjakan.

Hanya akun pelanggan yang muncul di sini. Akun Admin dan Super admin tidak ditampilkan.

### Yang Anda lihat

- Judul **Pelanggan**, subjudul "Lihat pelanggan terdaftar beserta aktivitasnya." dan tombol **Muat ulang**.
- Kotak **Cari** (placeholder "Cari berdasarkan nama atau email") dengan tombol **Cari**.
- Kolom: **Pelanggan** (avatar dan nama), **Email**, **Pesanan** (jumlah pesanan), **Total belanja**, dan **Bergabung** (tanggal mendaftar). Setiap baris memiliki tombol **Lihat**.
- Klik **Pelanggan**, **Email**, atau **Bergabung** untuk mengurutkan.
- 25 pelanggan per halaman. Jika tidak ada yang cocok, halaman menampilkan "Tidak ada pelanggan yang sesuai dengan pencarian."

> **Perhatian:** **Pesanan** dan **Total belanja** menghitung setiap pesanan, termasuk pesanan yang dibatalkan, dana yang dikembalikan, atau yang masih **Menunggu**. Pesanan tamu (yang dibuat tanpa akun) sama sekali tidak dihitung. Jangan gunakan angka ini sebagai total penjualan tanpa memeriksa daftar pesanan.

### Cara mencari pelanggan

1. Buka **Pelanggan**.
2. Ketik sebagian nama atau alamat email di **Cari**, lalu klik **Cari**.
3. Klik **Lihat** pada baris untuk membuka halaman pelanggan.

---

## Detail pelanggan

**Lokasi:** Daftar pelanggan, lalu **Lihat** · `/admin/customers/{id}` · **Siapa:** Admin atau Super admin.

![Detail pelanggan](screenshots/admin-customers-detail.png)

Halaman pelanggan menggabungkan akun, pesanan, dan alamat tersimpan. Halaman ini hanya untuk dibaca: Anda tidak bisa mengubah, memblokir, atau mengganti peran pelanggan dari halaman ini.

### Yang Anda lihat

- Header berisi nama pelanggan (atau "Pelanggan tanpa nama"), lencana **Terverifikasi** atau **Belum terverifikasi** (menunjukkan apakah alamat email sudah dikonfirmasi), dan tanggal mendaftar ("Bergabung ...").
- Dua kartu ringkasan:
  - **Pesanan**: jumlah pesanan, "Sepanjang waktu".
  - **Total belanja seumur hidup**: jumlah total semua pesanan, "Dari semua pesanan". Termasuk pesanan yang dibatalkan, dana yang dikembalikan, dan yang masih menunggu.
- **Pesanan**: tabel setiap pesanan yang dibuat pelanggan, dengan kolom **Pesanan** (nomor, tautan ke pesanan), **Status**, **Pembayaran**, **Total**, dan **Dipesan**. Menampilkan "Pelanggan ini belum pernah membuat pesanan." jika kosong.
- **Alamat**: alamat tersimpan, masing-masing dengan labelnya. Lencana **Alamat pengiriman utama** dan **Alamat penagihan utama** ditampilkan. Menampilkan "Belum ada alamat tersimpan." jika kosong.

Jika pelanggan tidak ditemukan, halaman menampilkan "Pelanggan ini tidak ditemukan."

### Cara melihat pesanan pelanggan

1. Di tabel **Pesanan**, klik nomor pesanan.
2. Halaman pesanan akan terbuka (lihat Bab 2).

> **Catatan:** **Total belanja seumur hidup** dan jumlah pesanan adalah total dari setiap pesanan, sehingga angka yang besar bisa mencakup pesanan yang dibatalkan atau dana yang dikembalikan. Buka daftar pesanan untuk melihat status asli setiap pesanan.

---

## Daftar tiket dukungan

**Lokasi:** Bilah samping > **Dukungan** · `/admin/support` · **Siapa:** Admin atau Super admin.

![Daftar tiket dukungan](screenshots/admin-support.png)

Dukungan adalah kotak masuk untuk pesan yang dikirim pelanggan tentang pesanan, retur, dan pertanyaan lainnya. Pelanggan membuka tiket dari toko. Anda menjawabnya di sini.

### Yang Anda lihat

- Judul **Dukungan**, subjudul "Kelola tiket pelanggan dan balas percakapan."
- Filter: **Cari** (placeholder "Cari tiket, subjek, atau email"), **Status** (**Terbuka**, **Menunggu**, **Terselesaikan**, **Ditutup**), dan **Prioritas** (**Semua prioritas**, **Rendah**, **Normal**, **Tinggi**, **Mendesak**).
- Kolom: **Tiket** (nomor, tautan ke tiket), **Subjek**, **Pelanggan** (nama dan email), **Prioritas**, **Status**, dan **Diperbarui**.
- Tiket yang paling baru diperbarui tampil lebih dulu. 25 per halaman. Jika kosong: "Tidak ada tiket yang sesuai dengan filter."

### Cara mencari tiket yang perlu Anda tangani

1. Atur **Status** ke **Terbuka**, yaitu antrean tiket yang menunggu jawaban pertama.
2. Atur **Prioritas** ke **Mendesak** atau **Tinggi** untuk melihat tiket terpenting lebih dulu.
3. Klik nomor tiket untuk membukanya.

---

## Detail tiket dukungan: balasan, status, prioritas, dan penugasan

**Lokasi:** Daftar dukungan, lalu nomor tiket · `/admin/support/{id}` · **Siapa:** Admin atau Super admin.

![Detail tiket dukungan](screenshots/admin-support-detail.png)

Halaman tiket memuat seluruh percakapan dengan pelanggan, status, prioritas, dan penugasan tiket, serta detail pesanan pelanggan.

### Yang Anda lihat

- Subjek tiket sebagai judul, dengan lencana **Status** dan **Prioritas**.
- Baris yang menampilkan nomor tiket, kategori, dan waktu pembaruan terakhir.
- **Percakapan**: setiap pesan dengan nama dan waktu pengirim, serta jumlah seperti "2 pesan". Menampilkan "Belum ada pesan pada tiket ini." jika kosong.
- **Balasan**: kotak untuk balasan Anda, dengan tombol **Kirim balasan**.
- **Pengaturan tiket**: pilihan **Status** dan **Prioritas** serta tombol **Simpan perubahan**. Juga bagian **Penugasan**.
- **Pelanggan dan pesanan**: nama dan email pelanggan, tautan **Lihat pesanan** jika tiket terhubung ke pesanan, atau "Tidak ada pesanan terkait."

### Cara membalas pelanggan

1. Buka tiket.
2. Baca percakapannya.
3. Ketik jawaban Anda di **Balasan** (placeholder "Tulis balasan untuk pelanggan"). Hingga 5000 karakter.
4. Klik **Kirim balasan**. Pesan Anda ditambahkan ke percakapan.

Balasan hanya berupa teks. Anda tidak bisa melampirkan file dari halaman ini. Balasan tidak mengubah status tiket; gunakan **Simpan perubahan** untuk itu. Mengirim balasan tidak mengirim email dari panel ini, jadi pastikan pelanggan tahu di mana mereka bisa menemukan jawaban Anda.

> **Perhatian:** Setiap balasan dan setiap perubahan status, prioritas, atau penugasan tiket dicatat di log audit, yang dapat dilihat oleh Super admin.

### Cara mengubah status atau prioritas

1. Buka tiket.
2. Di **Pengaturan tiket**, pilih **Status**: **Terbuka**, **Menunggu**, **Terselesaikan**, atau **Ditutup**.
3. Pilih **Prioritas**: **Rendah**, **Normal**, **Tinggi**, atau **Mendesak**.
4. Klik **Simpan perubahan**.

| Status        | Saran penggunaan                                     |
| ------------- | ---------------------------------------------------- |
| Terbuka       | Menunggu jawaban pertama atau jawaban baru dari Anda |
| Menunggu      | Menunggu pelanggan atau tim lain                     |
| Terselesaikan | Sudah dijawab; Anda berharap pelanggan puas          |
| Ditutup       | Selesai                                              |

Ini hanya saran. Sistem tidak memblokir perubahan apa pun: Anda bisa memindahkan tiket dari status mana pun ke status lain, termasuk membuka kembali tiket yang **Ditutup**.

> **Catatan:** **Simpan perubahan** hanya menyimpan status dan prioritas. Penugasan memiliki tombolnya sendiri (lihat di bawah).

### Cara menugaskan tiket

Penugasan menunjukkan siapa yang menangani tiket. Kartu **Penugasan** menampilkan salah satu dari: "Ditugaskan kepada Anda", "Ditugaskan kepada admin lain", atau "Belum ditugaskan".

- Klik **Tugaskan ke saya** untuk mengambil tiket. Baris status berubah menjadi "Ditugaskan kepada Anda".
- Klik **Batalkan penugasan** untuk menghapus penugasan. Baris status berubah menjadi "Belum ditugaskan".

Gunakan penugasan agar dua orang tidak menjawab pelanggan yang sama.

> **Perhatian:** Penugasan tidak diperiksa terhadap tim admin. Hanya gunakan **Tugaskan ke saya** dan **Batalkan penugasan** dari halaman ini, agar nama-nama tetap benar.

### Referensi status tiket

| Isian     | Pilihan                                                                |
| --------- | ---------------------------------------------------------------------- |
| Status    | Terbuka, Menunggu, Terselesaikan, Ditutup                              |
| Prioritas | Rendah, Normal, Tinggi, Mendesak                                       |
| Penugasan | Ditugaskan kepada Anda, Ditugaskan kepada admin lain, Belum ditugaskan |

---

## Moderasi ulasan

**Lokasi:** Bilah samping > **Ulasan** · `/admin/reviews` · **Siapa:** Admin atau Super admin.

![Ulasan](screenshots/admin-reviews.png)

Pelanggan menulis ulasan untuk produk yang pernah mereka beli. Ulasan menunggu persetujuan Anda sebelum tampil di toko. Gunakan halaman ini untuk menyetujui ulasan yang baik dan menolak ulasan yang melanggar aturan.

### Yang Anda lihat

- Judul **Ulasan**, subjudul "Moderasi ulasan pelanggan sebelum ditayangkan." dan tombol **Muat ulang**.
- Filter: **Cari** (placeholder "Cari judul atau isi ulasan"), **Status** (**semua**, **Menunggu**, **Disetujui**, **Ditolak**), dan **Rating** (**Semua rating**, atau 1 sampai 5 bintang). Klik **Cari** untuk menerapkan pencarian.
- Kolom: **Produk**, **Pelanggan** (nama dan email, atau "Tamu"), **Rating** (bintang), **Ulasan** (judul dan pratinjau singkat teksnya), **Status**, **Dibuat**, dan tombol aksi.
- Ulasan terbaru tampil lebih dulu. 25 per halaman. Jika kosong: "Tidak ada ulasan yang cocok dengan filter."

### Cara menyetujui ulasan

1. Temukan ulasan, gunakan filter jika perlu.
2. Baca judul dan teks **Ulasan**.
3. Klik tombol setujui (**Setujui ulasan**) pada barisnya.

Ulasan langsung disetujui. Tidak ada konfirmasi. Statusnya berubah menjadi **Disetujui** dan ulasan tersebut dapat tampil di toko.

### Cara menolak ulasan

1. Temukan ulasan dan klik tombol tolak (**Tolak ulasan**) pada barisnya.
2. Di dialog, baca "Tolak “[judul ulasan]”? Ulasan akan disembunyikan dari toko." lalu klik **Tolak**.

Statusnya berubah menjadi **Ditolak** dan ulasan disembunyikan dari toko.

> **Perhatian:** Menyetujui ulasan langsung membuatnya tampil secara publik. Periksa teksnya dari data pribadi, konten yang menyinggung, dan hal yang tidak berkaitan dengan produk sebelum Anda menyetujuinya.

### Status ulasan

| Status    | Ditampilkan di toko? | Tombol aksi pada baris       |
| --------- | -------------------- | ---------------------------- |
| Menunggu  | Tidak                | Setujui ulasan, Tolak ulasan |
| Disetujui | Ya                   | Tolak ulasan                 |
| Ditolak   | Tidak                | Setujui ulasan               |

Tidak ada aturan tetap antar status. Ulasan yang ditolak bisa disetujui nanti, dan ulasan yang disetujui bisa ditolak lagi. Setiap perubahan dicatat di log audit.

> **Catatan:** Hanya ulasan yang disetujui yang tampil di toko.

---

## Pertanyaan umum

**Seorang pelanggan mengatakan akun mereka tidak ada di daftar. Mengapa?**
Daftar pelanggan hanya menampilkan akun pelanggan. Akun Admin dan Super admin tidak ditampilkan. Jika pelanggan sudah mendaftar tetapi tidak ditemukan, coba cari dengan alamat email yang mereka gunakan saat mendaftar.

**Mengapa total belanja pelanggan terlihat terlalu tinggi?**
Totalnya mencakup setiap pesanan, termasuk yang dibatalkan, dana yang dikembalikan, dan yang masih menunggu. Buka tabel **Pesanan** di halaman pelanggan untuk melihat status setiap pesanan.

**Balasan pelanggan tidak tampak sebagai terkirim. Apa yang harus saya periksa?**
Balasan ditambahkan ke percakapan tiket. Periksa percakapan di halaman tiket, dan pastikan pesan Anda muncul di sana. Balasan tidak mengirim email dari panel ini, jadi jika pelanggan membutuhkan jawaban segera, minta mereka memeriksa tiket dukungan mereka di toko.

**Bisakah saya mengubah detail pelanggan atau memblokir pelanggan dari panel ini?**
Tidak. Halaman pelanggan hanya untuk dibaca dan tidak bisa mengubah detail atau memblokir pelanggan. Jika perlu perubahan, minta Super admin.

**Saya menolak ulasan secara tidak sengaja. Bisakah saya memulihkannya?**
Bisa. Temukan ulasan dengan filter **Status** diatur ke **Ditolak**, lalu klik **Setujui ulasan**. Ulasan langsung kembali tampil di toko.

**Siapa yang bisa melihat riwayat dukungan dan ulasan?**
Setiap balasan dan perubahan tiket dicatat di log audit, dan setiap keputusan ulasan juga. Super admin dapat melihat log audit.
