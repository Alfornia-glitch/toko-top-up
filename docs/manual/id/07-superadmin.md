# Bab 7: Panduan superadmin

## Dalam bab ini

- Ringkasan superadmin
- Admin
- Peran
- Pengguna: daftar dan detail (ubah peran, menyamar, blokir dan buka blokir, sesi)
- Log audit
- Formulir (templat formulir akun)
- Editor konten bantuan
- Integrasi
- Metode pembayaran
- SEO
- Pengaturan (identitas toko, informasi kontak, tampilan storefront, tabel pengaturan)
- Penyimpanan
- Sistem
- Tema
- Zona berbahaya
- Pertanyaan umum

Baca bab 1 terlebih dahulu untuk mengetahui peran dan tata letak admin. Hanya superadmin yang dapat menggunakan halaman dalam bab ini.

---

## Ringkasan superadmin

**Lokasi:** Bilah samping > **Superadmin** > **Ringkasan**. URL: `/admin/super`. **Siapa:** Superadmin.

![Ringkasan superadmin dengan enam kartu statistik, aktivitas audit terbaru, dan pintasan](screenshots/super-dashboard.png)

Ringkasan menampilkan kondisi seluruh platform. Halaman ini tidak memiliki tombol yang mengubah data.

### Yang Anda lihat

- Enam kartu statistik: **Pengguna** (akun terdaftar), **Admin** (akun dengan peran admin), **Pesanan** (sepanjang waktu), **Pesanan dibayar** (lunas), **Produk** (di katalog), dan **Entri audit** (tindakan yang dicatat).
- **Aktivitas audit terbaru.** Lima tindakan admin terakhir, beserta tindakan, entitas, ID entitas, pelaku, dan waktunya. Pilih **Lihat semua** untuk membuka log audit.
- **Pintasan.** Kartu untuk Pengaturan, Formulir, Konten bantuan, Metode pembayaran, Integrasi, Penyimpanan, Sistem, dan Zona berbahaya.

Bilah samping memuat halaman superadmin lainnya. ID pelaku dalam daftar aktivitas adalah ID akun. Gunakan halaman Pengguna untuk melihat pemilik sebuah ID.

---

## Admin

**Lokasi:** Bilah samping > **Superadmin** > **Admin**. URL: `/admin/super/admins`. **Siapa:** Superadmin.

![Daftar admin dengan dua akun staf](screenshots/super-admins.png)

Halaman ini mencantumkan setiap akun yang memiliki peran admin atau superadmin, dari yang terbaru. Halaman ini hanya untuk dibaca. Untuk mengubah peran, buka orangnya di halaman **Pengguna**.

### Yang Anda lihat

- Kolom tabel: **Nama** (pilih untuk membuka pengguna), **Email**, **Peran** (Admin atau Super admin), **Status** (Aktif atau Diblokir), dan **Bergabung**.
- Keadaan kosong: "Admin tidak ditemukan."
- Daftar ini tidak dibagi per halaman. Semua akun staf tampil dalam satu halaman.

### Cara menemukan anggota staf

1. Buka **Admin**.
2. Baca kolom **Peran** untuk memeriksa tingkat setiap orang.
3. Pilih nama untuk membuka profilnya di halaman **Pengguna**.

---

## Peran

**Lokasi:** Bilah samping > **Superadmin** > **Peran**. URL: `/admin/super/roles`. **Siapa:** Superadmin.

![Halaman peran dan izin dengan jumlah akun dan matriks izin](screenshots/super-roles.png)

Halaman ini menjelaskan apa yang dapat dilakukan setiap peran. Halaman ini adalah referensi, bukan tempat untuk mengubah izin.

### Yang Anda lihat

- Tiga kartu, satu untuk setiap peran (**Pelanggan**, **Admin**, **Super admin**), masing-masing dengan jumlah akun yang memiliki peran tersebut.
- **Matriks izin** dengan baris untuk setiap kemampuan dan tanda centang atau strip di bawah setiap peran.

> **Catatan:** Matriks ini adalah teks tetap yang ditulis sebagai referensi. Mengubah matriks tidak berpengaruh apa pun, dan matriks ini bukan tampilan langsung dari apa yang diterapkan sistem. Izin tidak dapat diubah dari panel. Jika Anda memerlukan kumpulan hak yang berbeda, minta superadmin teknis (lihat bab 8).

---

## Pengguna

### Daftar pengguna

**Lokasi:** Bilah samping > **Superadmin** > **Pengguna**. URL: `/admin/super/users`. **Siapa:** Superadmin.

![Daftar pengguna dengan pencarian, filter peran, dan tabel enam akun](screenshots/super-users.png)

Gunakan halaman ini untuk mencari akun. Perubahan dilakukan di halaman detail pengguna.

#### Yang Anda lihat

- Kotak **Cari**. Mencocokkan sebagian nama atau email. Hasil diperbarui sesaat setelah Anda berhenti mengetik.
- Filter **Peran**: **Semua**, **Pelanggan**, **Admin**, atau **Super admin**.
- Kolom tabel: **Nama** (pilih untuk membuka), **Email**, **Peran**, **Diblokir** (Aktif atau Diblokir), **Terverifikasi**, dan **Bergabung**.
- Setiap halaman berisi 25 pengguna dengan tombol **Sebelumnya** dan **Berikutnya**.

#### Cara mencari pengguna

1. Buka **Pengguna**.
2. Ketik sebagian nama atau email di kolom **Cari**.
3. Opsional: pilih peran di **Peran**.
4. Pilih nama untuk membuka pengguna.

### Detail pengguna

**Lokasi:** Bilah samping > **Superadmin** > **Pengguna**, lalu pilih nama. URL: `/admin/super/users/` diikuti dengan ID pengguna. **Siapa:** Superadmin.

![Halaman detail pengguna untuk akun admin dengan tombol Menyamar dan Blokir pengguna](screenshots/super-users-detail.png)

#### Yang Anda lihat

- Header berisi nama, peran, status (Aktif atau Diblokir), dan lencana Terverifikasi, serta tombol **Menyamar** dan **Blokir pengguna** (atau **Buka blokir** untuk akun yang diblokir). Di ponsel, aksi-aksi ini berada di menu opsi lainnya (tiga titik).
- Kartu **Profil**: **ID pengguna**, **Pesanan** (jumlah), **Bergabung**, **Diperbarui**, dan **Peran**. Peran berupa dropdown.
- Kartu **Moderasi**: **Status**, **Alasan**, **Berakhir**, dan **Sesi aktif**.
- Tabel **Sesi**: ID sesi, alamat IP, user agent, dibuat, berakhir, dan tombol **Cabut** untuk setiap sesi. Teks "Tidak ada sesi aktif." muncul jika tidak ada sesi.

#### Mengubah peran pengguna

**Lokasi:** Detail pengguna > kartu **Profil** > **Peran**. **Siapa:** Superadmin.

1. Buka pengguna.
2. Buka dropdown **Peran** dan pilih **Pelanggan**, **Admin**, atau **Super admin**.
3. Perubahan langsung disimpan. Tidak ada tombol **Simpan** dan tidak ada konfirmasi.
4. Notifikasi "Peran diperbarui." muncul. Jika penyimpanan gagal, dropdown kembali ke peran lama dan kesalahan ditampilkan.

> **Perhatian:** Perubahan peran berlaku saat pengguna memuat halaman berikutnya. Pengguna tidak dikeluarkan dari sesinya. Anda tidak dapat mengubah peran Anda sendiri di halaman ini, sehingga superadmin tidak dapat mencabut aksesnya sendiri di sini. Tidak ada yang mencegah seorang superadmin menurunkan peran superadmin lain, dan superadmin terakhir tidak dilindungi. Periksa daftar Admin sebelum menurunkan peran siapa pun.

#### Memblokir pengguna

**Lokasi:** Detail pengguna > **Blokir pengguna** (header). **Siapa:** Superadmin.

1. Buka pengguna dan pilih **Blokir pengguna**. Dialog **Blokir {email}?** terbuka.
2. Ketik **Alasan**. Kolom ini wajib diisi.
3. Opsional: atur **Berakhir**. Kosongkan untuk blokir permanen.
4. Pilih **Blokir pengguna**.
5. Notifikasi "Pengguna diblokir." muncul.

| Isian    | Wajib | Aturan dan batas                                               | Catatan                                                                                   |
| -------- | ----- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Alasan   | Ya    | 1 sampai 500 karakter, setelah spasi di awal dan akhir dihapus | Disimpan pada akun dan di log audit.                                                      |
| Berakhir | Tidak | Tanggal dan waktu                                              | Kosong berarti blokir tidak berakhir. Setelah tanggal tersebut, akun dapat masuk kembali. |

Dialog menyebutkan: "Semua sesi aktif akan dicabut." Ini terjadi seketika. Pengguna yang diblokir tidak dapat masuk sampai blokir dibuka atau berakhir. Anda tidak dapat memblokir akun Anda sendiri.

#### Membuka blokir pengguna

**Lokasi:** Detail pengguna > **Buka blokir**. **Siapa:** Superadmin.

1. Buka pengguna yang diblokir dan pilih **Buka blokir**.
2. Blokir langsung dihapus. Tidak ada konfirmasi.

#### Masuk sebagai pengguna (Menyamar)

**Lokasi:** Detail pengguna > **Menyamar**. **Siapa:** Superadmin.

Menyamar memungkinkan Anda melihat toko seperti yang dilihat pengguna tersebut. Aksi ini dicatat di log audit.

1. Buka pengguna dan pilih **Menyamar**. Tombol ini nonaktif untuk akun yang diblokir.
2. Toko terbuka di tab yang sama, dalam keadaan masuk sebagai pengguna tersebut.
3. Tabel Sesi menandai sesi seperti itu sebagai disamarkan.

> **Perhatian:** Selama Anda menyamar, setiap tindakan Anda dicatat atas nama pengguna tersebut. Jangan mengubah pesanan, pembayaran, atau pengaturan saat menyamar, kecuali Anda memang bermaksud bertindak sebagai pelanggan tersebut. Panel tidak memiliki tombol **Hentikan penyamaran**. Keluar dari toko untuk mengakhiri sesi, lalu masuk kembali dengan akun Anda sendiri. Entri audit ditulis sebelum penyamaran dimulai, sehingga percobaan yang gagal tetap muncul di log.

#### Mencabut sesi

**Lokasi:** Detail pengguna > tabel **Sesi** > **Cabut** pada baris. **Siapa:** Superadmin.

1. Temukan sesinya. Alamat IP dan user agent membantu Anda mengenali perangkat.
2. Pilih **Cabut**.
3. Baca konfirmasinya: "Perangkat ini akan langsung keluar. Pengguna dapat masuk lagi."
4. Pilih **Cabut** untuk mengonfirmasi. Notifikasi "Sesi dicabut." muncul.

Mencabut sesi hanya mengeluarkan satu perangkat. Untuk mengeluarkan semua perangkat, blokir pengguna, lalu buka blokirnya jika diperlukan.

---

## Log audit

**Lokasi:** Bilah samping > **Superadmin** > **Log audit**. URL: `/admin/super/audit-logs`. **Siapa:** Superadmin.

![Halaman log audit dengan pencarian, filter entitas, dan dua entri](screenshots/super-audit-logs.png)

Log audit adalah catatan tindakan administratif: perubahan peran, pemblokiran, perubahan pengaturan, perubahan templat formulir, penyamaran, dan eksekusi di Zona berbahaya. Entri tidak dapat diubah. Satu-satunya penghapusan adalah pembersihan 90 hari di Zona berbahaya.

### Yang Anda lihat

- Kotak **Cari**: ketik sebagian nama tindakan, misalnya "ban" atau "settings".
- Filter **Entitas**: **Semua** atau satu jenis, seperti pengguna, produk, pesanan, tiket dukungan, Pengaturan situs, atau inventaris.
- Kolom tabel: **Waktu**, **Pelaku** (ID akun), **Tindakan**, **Entitas**, dan **Lihat**.
- Setiap halaman berisi 25 entri.

### Cara membaca entri

1. Temukan entrinya dan pilih **Lihat**.
2. Panel **Entri audit** menampilkan nilai **Sebelum** dan **Sesudah**, **Alamat IP**, dan **User agent**.
3. Tutup panel untuk kembali ke daftar.

> **Catatan:** Nilai **Sebelum** kosong untuk perubahan peran, sehingga peran sebelumnya tidak ditampilkan. Gunakan nilai **Sesudah** dan halaman Pengguna untuk memeriksa peran saat ini.

---

## Formulir

Formulir akun adalah pertanyaan yang dijawab pembeli sebelum membeli produk, misalnya ID akun game. Sebuah templat formulir ditulis sekali dan dapat dipasang pada berapa pun produk.

### Daftar formulir

**Lokasi:** Bilah samping > **Superadmin** > **Formulir**. URL: `/admin/super/forms`. **Siapa:** Superadmin.

![Daftar formulir dengan satu templat, jumlah kolom, dan jumlah produk](screenshots/super-forms.png)

#### Yang Anda lihat

- Kolom tabel: **Nama** (pilih untuk mengubah), **Kolom**, **Produk** (berapa produk yang memakainya), **Diperbarui**, dan tombol ubah serta hapus.
- Keadaan kosong: "Belum ada formulir. Buat formulir untuk dipasang di produk."
- Gunakan **Formulir baru** untuk membuat formulir.

#### Hapus formulir

**Lokasi:** Daftar formulir > tombol hapus pada baris. **Siapa:** Superadmin.

1. Pilih tombol hapus.
2. Baca dialognya: "Formulir "{name}" akan dihapus permanen."
3. Pilih **Hapus** untuk mengonfirmasi.

> **Perhatian:** Menghapus formulir tidak dapat diurungkan. Jika produk masih memakai formulir tersebut, penghapusan ditolak dan dialog mencantumkan produk-produk tersebut: "Formulir ini masih dipakai produk: {products}. Lepas dulu dari produk tersebut." Hapus formulir dari produk-produk tersebut di halaman ubah masing-masing, lalu hapus formulirnya.

### Formulir baru dan ubah formulir

**Lokasi:** Daftar formulir > **Formulir baru**, atau pilih nama untuk mengubah. **Siapa:** Superadmin.

![Halaman ubah formulir dengan nama formulir, deskripsi, dan dua kolom](screenshots/super-forms-detail.png)

#### Yang Anda lihat

- Kartu **Detail formulir**: **Nama formulir** dan **Deskripsi**.
- Kartu **Kolom formulir**: satu kartu untuk setiap kolom, dengan tombol naik, turun, dan hapus. Penghitung di bagian bawah menunjukkan berapa dari 20 kolom yang sudah Anda gunakan.
- Tombol **Tambah kolom**.
- **Kembali** dan **Simpan formulir** di pojok kanan atas.

![Halaman formulir baru dengan nama kosong dan daftar kolom kosong](screenshots/super-forms-new.png)

#### Cara membuat formulir

1. Buka **Formulir** dan pilih **Formulir baru**.
2. Ketik **Nama formulir**.
3. Opsional: ketik **Deskripsi**. Deskripsi ditampilkan di bawah nama formulir saat checkout.
4. Pilih **Tambah kolom** dan isi setiap kolom (lihat tabel di bawah).
5. Atur urutan kolom dengan tombol panah.
6. Pilih **Simpan formulir**. Anda akan kembali ke daftar Formulir.

| Isian                    | Wajib             | Aturan dan batas                                                                      | Catatan                                                                                                   |
| ------------------------ | ----------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Nama formulir            | Ya                | Maksimal 80 karakter. Harus unik di antara formulir.                                  | Jika nama sudah dipakai, penyimpanan ditolak dengan pesan "Nama formulir sudah dipakai. Pilih nama lain." |
| Deskripsi                | Tidak             | Maksimal 200 karakter                                                                 | Ditampilkan di bawah nama formulir saat checkout.                                                         |
| Label (per kolom)        | Ya                | Wajib untuk setiap kolom                                                              | Pertanyaan yang dilihat pembeli.                                                                          |
| ID kolom (per kolom)     | Ya                | Hanya huruf kecil, angka, dan garis bawah. Maksimal 40 karakter. Unik dalam formulir. | Digunakan untuk memisahkan jawaban dari kolom lain. Pilih nama yang jelas, misalnya server_id.            |
| Tipe (per kolom)         | Ya                | Teks, Angka, Email, Telepon, Dropdown, atau Teks panjang                              | Dropdown memerlukan pilihan.                                                                              |
| Wajib (per kolom)        | Tidak             | Aktif atau nonaktif                                                                   | Jika aktif, pembeli harus menjawab sebelum checkout.                                                      |
| Placeholder (per kolom)  | Tidak             | Teks petunjuk abu-abu di dalam kotak                                                  | Contoh: "mis. 123456789".                                                                                 |
| Teks bantuan (per kolom) | Tidak             | Baris singkat di bawah kolom                                                          | Menjelaskan di mana menemukan jawabannya.                                                                 |
| Pilihan (hanya Dropdown) | Ya untuk Dropdown | Satu pilihan per baris, maksimal 50 pilihan                                           | Diabaikan untuk tipe lain.                                                                                |

Batasan: minimal satu kolom, dan maksimal 20 kolom per formulir.

> **Catatan:** Perubahan pada formulir berlaku untuk setiap produk yang memakainya, termasuk jawaban yang akan dilihat pembeli berikutnya. Periksa produk yang memakai formulir ini sebelum Anda mengubah sebuah kolom.

---

## Konten bantuan

**Lokasi:** Bilah samping > **Superadmin** > **Konten bantuan**. URL: `/admin/super/help`. **Siapa:** Superadmin.

![Editor konten bantuan di tab Beranda dengan kolom bahasa Indonesia dan Inggris yang kosong](screenshots/super-help.png)

Editor konten bantuan mengatur pusat bantuan: halaman beranda, FAQ, artikel, dan tautan footer. Anda dapat mengubah kata-kata dalam kedua bahasa tanpa rilis baru.

### Tab

- **Beranda**: judul utama (hero), kartu topik, blok kontak, dan teks keadaan kosong.
- **FAQ**: kategori pertanyaan dan pertanyaan di setiap kategori.
- **Artikel**: setiap artikel bantuan, dengan judul, ringkasan, ikon, gambar sampul, judul dan deskripsi pencarian, serta blok kontennya.
- **Footer**: judul "Syarat & kebijakan" dan hingga delapan tautan.

### Tombol dan status

- **Lihat halaman**: membuka pusat bantuan publik.
- **Impor konten awal**: mengganti draf dengan halaman awal. Tidak ada yang disimpan sampai Anda memilih **Simpan konten bantuan**.
- **Hapus semua konten**: menghapus seluruh konten bantuan. Tombol ini meminta konfirmasi, lalu langsung menyimpan, termasuk perubahan yang belum disimpan.
- **Batalkan perubahan**: membuang perubahan yang belum disimpan.
- **Simpan konten bantuan**: menyimpan seluruh pusat bantuan sekaligus.
- Baris status menampilkan "Semua perubahan tersimpan" atau jumlah terjemahan yang belum ada.

### Aturan yang harus Anda ikuti

- **Kedua bahasa diperlukan** untuk halaman beranda, footer (setelah footer berisi teks), dan setiap artikel yang **diterbitkan**. Artikel draf boleh belum lengkap.
- Penyimpanan dengan terjemahan yang belum lengkap akan ditolak, dan halaman mencantumkannya: "Terjemahan belum lengkap: {n} Inggris, {n} Indonesia."
- Artikel hanya ditampilkan di pusat bantuan publik saat sudah diterbitkan.
- Kebijakan privasi adalah artikel dengan slug "privacy-policy". Artikel ini ditampilkan di alamat kebijakan privasi, bukan di bawah alamat bantuan.
- Slug artikel (bagian alamat webnya) hanya dapat diatur sekali. Slug terkunci setelah penyimpanan pertama.

| Item                        | Batas                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| Topik di beranda            | 12                                                                                             |
| Kategori FAQ                | 10                                                                                             |
| Pertanyaan FAQ              | 60                                                                                             |
| Artikel                     | 20                                                                                             |
| Blok konten per artikel     | 40                                                                                             |
| Item per blok daftar        | 30                                                                                             |
| Teks singkat (judul, label) | 120 karakter                                                                                   |
| Teks panjang (isi)          | 1.200 karakter                                                                                 |
| Ringkasan                   | 300 karakter                                                                                   |
| Judul pencarian             | 70 karakter                                                                                    |
| Deskripsi pencarian         | 300 karakter                                                                                   |
| Tautan footer               | 8                                                                                              |
| Slug                        | Huruf kecil, angka, dan tanda hubung, maksimal 60 karakter. Bukan "index", "new", atau "help". |

> **Perhatian:** **Hapus semua konten** menghapus semua yang ada di keempat tab dan langsung menyimpan. Perubahan yang belum disimpan juga akan hilang. Gunakan **Batalkan perubahan** dulu jika Anda hanya ingin membatalkan perubahan terbaru. Jangan pilih **Impor konten awal** pada pusat bantuan yang sedang aktif, kecuali Anda memang ingin mengganti drafnya.

Nilai kontak di beranda pusat bantuan (telepon, email, dan WhatsApp) diambil dari **Pengaturan > Informasi kontak**, bukan dari halaman ini.

---

## Integrasi

**Lokasi:** Bilah samping > **Superadmin** > **Integrasi**. URL: `/admin/super/integrations`. **Siapa:** Superadmin.

![Halaman integrasi dengan empat kartu: Basis data, Penyimpanan, Masuk dengan Google, dan Gerbang pembayaran](screenshots/super-integrations.png)

Halaman ini menunjukkan apakah setiap layanan yang terhubung sudah disiapkan. Halaman ini tidak pernah menampilkan nilai rahasia, dan tidak mengujinya. Status **Terkonfigurasi** berarti pengaturannya sudah diisi. Status ini tidak berarti layanan menerimanya.

### Yang Anda lihat

| Kartu               | Menampilkan                                                 | Status                                                |
| ------------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| Basis data          | Basis data yang digunakan toko                              | Selalu Terkonfigurasi                                 |
| Penyimpanan         | Penyimpanan file yang digunakan toko (Supabase atau RustFS) | Terkonfigurasi jika alamat penyimpanan sudah diisi    |
| Masuk dengan Google | Apakah pelanggan dapat masuk dengan Google                  | Terkonfigurasi jika kedua kunci Google sudah diisi    |
| Gerbang pembayaran  | iPaymu, beserta modenya (sandbox atau produksi)             | Terkonfigurasi jika akun dan kunci iPaymu sudah diisi |

QRIS dan KiriminAja (pengiriman kurir) tidak ada di halaman ini. QRIS menampilkan statusnya di halaman **Metode pembayaran**. KiriminAja hanya disiapkan di server.

### Kredensial yang Anda perlukan untuk setiap penyedia

Nilai-nilai ini diatur di server oleh superadmin teknis. Bab 8 menjelaskan caranya. Jangan pernah menempelkannya ke obrolan, email, atau tangkapan layar.

| Penyedia               | Yang diperlukan                                  | Uji coba atau live                                                                                                                    |
| ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Basis data             | Jenis basis data dan koneksinya                  | Tidak ada mode uji coba                                                                                                               |
| Penyimpanan (Supabase) | Alamat proyek, kunci rahasia, dan nama bucket    | Tidak ada mode uji coba. Buat bucket dengan perintah penyiapan di bab 8.                                                              |
| Penyimpanan (RustFS)   | Endpoint, bucket, kunci akses, dan alamat publik | Tidak ada mode uji coba                                                                                                               |
| Masuk dengan Google    | Client ID dan client secret dari Google          | Tidak ada mode uji coba                                                                                                               |
| iPaymu                 | Nomor virtual account dan kunci API              | Sakelar sandbox memilih uji coba atau live. Halaman menampilkan "iPaymu sandbox" atau "iPaymu production".                            |
| QRIS                   | Alamat gambar kode QR                            | Tidak ada mode uji coba. Tanpa alamat ini, pembeli melihat pesan kode QR tidak tersedia.                                              |
| KiriminAja             | Kunci API, kecamatan asal, dan detail pengirim   | Pengaturan mode memilih sandbox atau produksi. Tarif pengiriman live hanya ditampilkan jika kunci API dan kecamatan asal sudah diisi. |

> **Perhatian:** Pembayaran sandbox iPaymu bukan uang sungguhan. Ubah mode ke produksi hanya setelah akun siap menerima pembayaran sungguhan. Periksa baris status di halaman ini setelah setiap perubahan.

---

## Metode pembayaran

**Lokasi:** Bilah samping > **Superadmin** > **Metode pembayaran**. URL: `/admin/super/payment-options`. **Siapa:** Superadmin.

![Halaman metode pembayaran dengan kartu Tunai / pembayaran manual, Transfer QRIS, dan iPaymu](screenshots/super-payment-options.png)

Gunakan halaman ini untuk menentukan metode pembayaran yang dapat dipilih pembeli saat checkout. Setiap metode memiliki sakelar **Tampilkan ke pembeli**.

### Yang Anda lihat

- **Tunai / pembayaran manual.** Pembeli membayar secara tunai atau transfer bank, dan admin mengonfirmasi pembayarannya. Sakelar turunan untuk **Tunai**, **Transfer bank**, dan **Lainnya**. Lencana **Tanpa konfigurasi** berarti tidak ada lagi yang perlu diatur. Sakelar tetap menyembunyikan metode ini.
- **Transfer QRIS.** Pembeli memindai kode QR dan mengunggah bukti transfer. Lencana menampilkan **Terkonfigurasi** atau **Belum dikonfigurasi**.
- **iPaymu.** Pembeli diarahkan ke halaman iPaymu. Jika akun belum disiapkan, kartu menampilkan teks biasa "Set IPAYMU_VA and IPAYMU_API_KEY...", dan iPaymu tidak ditawarkan meskipun sakelarnya aktif. Mintalah superadmin teknis untuk melengkapi penyiapan (bab 8).
- Tombol **Simpan** di pojok kanan atas. Tombol ini abu-abu sampai Anda mengubah sakelar.

### Cara mengubah metode pembayaran

1. Buka **Metode pembayaran**.
2. Nonaktifkan metode dengan sakelar **Tampilkan ke pembeli**, atau aktifkan dan nonaktifkan sub-opsi.
3. Pilih **Simpan**.

### Aturan

- Minimal satu metode pembayaran harus ditawarkan. Jika Anda mematikan semua metode, halaman menampilkan: "Saat ini tidak ada metode pembayaran yang ditawarkan ke pembeli. Checkout diblokir sampai ada yang diaktifkan." Penyimpanan ditolak dengan pesan "Aktifkan minimal satu metode pembayaran."
- Metode hanya ditawarkan jika sakelarnya aktif. Pembayaran manual juga memerlukan setidaknya salah satu dari Tunai, Transfer bank, atau Lainnya yang aktif.
- iPaymu hanya ditawarkan jika akunnya sudah disiapkan dan mata uang toko didukung.
- Pembeli yang mencoba metode yang telah Anda nonaktifkan akan diberi tahu bahwa metode tersebut tidak tersedia.

> **Perhatian:** Mematikan semua metode akan menghentikan seluruh checkout. Periksa pratinjau langsung sebelum Anda menyimpan. Simpan perubahan pada waktu sepi, bukan saat sedang ada penjualan.

---

## SEO

**Lokasi:** Bilah samping > **Superadmin** > **SEO**. URL: `/admin/super/seo`. **Siapa:** Superadmin.

![Halaman pengaturan SEO dengan bagian umum, berbagi di media sosial, pengindeksan, dan pengaturan per halaman](screenshots/super-seo.png)

Pengaturan SEO mengatur bagaimana toko tampil di hasil pencarian dan kapan tautan dibagikan di media sosial.

### Yang Anda lihat

- Tombol **Buka robots.txt** dan **Buka sitemap.xml** di bagian atas. Keduanya membuka file yang dibaca mesin pencari.
- **Pratinjau langsung** di sebelah kanan: kartu hasil pencarian dan kartu berbagi media sosial. Keduanya diperbarui saat Anda mengetik.
- Bagian: **Umum**, **Berbagi di media sosial**, **Pengindeksan**, **Verifikasi situs**, **Data terstruktur**, **Templat judul**, dan **Pengaturan per halaman**.
- Bilah bawah: **Semua perubahan tersimpan** atau perubahan yang belum disimpan, dengan **Kembalikan ke bawaan**, **Batalkan perubahan**, dan **Simpan pengaturan SEO**.

### Isian

| Isian                                          | Wajib | Aturan dan batas                                            | Catatan                                                                                    |
| ---------------------------------------------- | ----- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Templat judul                                  | Ya    | Harus berisi penanda judul halaman. Maksimal 80 karakter.   | Nama toko dimasukkan dengan penanda nama toko.                                             |
| Judul halaman beranda                          | Tidak | Maksimal 70 karakter                                        | Kosong memakai nama toko.                                                                  |
| Deskripsi default                              | Tidak | Maksimal 300 karakter                                       | Dipakai untuk halaman yang tidak memiliki deskripsi sendiri.                               |
| Kata kunci                                     | Tidak | Maksimal 500 karakter, dipisahkan koma                      | Kebanyakan mesin pencari mengabaikan kata kunci.                                           |
| Gambar default                                 | Tidak | Disarankan 1200 x 630 piksel                                | Dipakai saat halaman tidak memiliki gambar sendiri. Dipilih dari pustaka media.            |
| Handle X / Twitter                             | Tidak | Maksimal 30 karakter, dengan atau tanpa tanda @             | Kosongkan jika tidak ada.                                                                  |
| Locale Open Graph                              | Ya    | Kode bahasa seperti id_ID atau en_US                        | Bawaan id_ID.                                                                              |
| Sembunyikan seluruh situs dari mesin pencari   | Tidak | Aktif atau nonaktif                                         | Lihat perhatian di bawah.                                                                  |
| Origin kanonis                                 | Tidak | Alamat web seperti https://toko-anda.example, tanpa path    | Kosong memakai alamat situs saat ini.                                                      |
| Path yang tidak diizinkan                      | Tidak | Setiap path harus diawali garis miring                      | Path tambahan yang diminta agar tidak dikunjungi mesin pencari.                            |
| Google Search Console dan Bing Webmaster Tools | Tidak | Hanya nilai konten, maksimal 200 karakter                   | Bukan seluruh tag verifikasi.                                                              |
| Jenis organisasi                               | Ya    | Organization, Store, atau OnlineStore                       | Menjelaskan toko kepada mesin pencari.                                                     |
| Templat judul produk                           | Ya    | Harus berisi penanda produk                                 | Dipakai di halaman produk.                                                                 |
| Templat judul kategori                         | Ya    | Harus berisi penanda kategori                               | Dipakai di halaman kategori.                                                               |
| Pengaturan per halaman                         | Tidak | Judul maksimal 70 karakter, deskripsi maksimal 300 karakter | Untuk Beranda, Produk, Kategori, dan Pusat bantuan. Mencakup opsi Sembunyikan halaman ini. |

> **Perhatian:** Mengaktifkan **Sembunyikan seluruh situs dari mesin pencari** meminta setiap mesin pencari menghapus toko dari hasilnya. Toko akan hilang dari hasil pencarian sampai Anda mematikan sakelar dan mesin pencari mengunjungi situs lagi. Aktifkan hanya untuk toko uji coba atau staging.

> **Catatan:** **Kembalikan ke bawaan** meminta konfirmasi dan tidak mengubah apa pun sampai Anda memilih **Simpan pengaturan SEO**. **Batalkan perubahan** menghapus perubahan yang belum disimpan.

---

## Pengaturan

**Lokasi:** Bilah samping > **Superadmin** > **Pengaturan**. URL: `/admin/super/settings`. **Siapa:** Superadmin.

![Halaman pengaturan dengan identitas toko, informasi kontak, tampilan storefront, dan tabel pengaturan](screenshots/super-settings.png)

Halaman ini memiliki empat bagian, dari atas ke bawah: **Identitas toko**, **Informasi kontak**, **Tampilan storefront**, dan tabel pengaturan. Setiap bagian memiliki tombol **Simpan** sendiri.

### Identitas toko

**Lokasi:** Pengaturan > **Identitas toko**. **Siapa:** Superadmin.

| Isian     | Wajib | Aturan dan batas                                 | Tampil di toko                                                                     |
| --------- | ----- | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Nama toko | Ya    | 1 sampai 80 karakter                             | Header dan footer toko, konsol admin, dan judul halaman di tab browser.            |
| Logo      | Tidak | PNG, JPEG, WebP, AVIF, atau GIF. Maksimal 2 MiB. | Header dan footer toko, serta konsol admin. Jika kosong, ditampilkan tanda bawaan. |

Untuk mengubah logo, pilih **Pilih logo**, pilih gambar dari pustaka media, lalu pilih **Simpan identitas toko**.

### Informasi kontak

**Lokasi:** Pengaturan > **Informasi kontak**. **Siapa:** Superadmin.

![Kolom informasi kontak dengan nilai demonstrasi bawaan](screenshots/super-settings.png)

Keempat nilai ini ditampilkan kepada pembeli. Kosongkan isian untuk menyembunyikannya.

| Isian          | Wajib | Aturan dan batas                                                                     | Tampil di toko                                                                                |
| -------------- | ----- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Alamat baris 1 | Tidak | Maksimal 120 karakter                                                                | Footer toko, serta halaman bantuan dan privasi.                                               |
| Alamat baris 2 | Tidak | Maksimal 120 karakter                                                                | Footer toko, serta halaman bantuan dan privasi.                                               |
| Telepon        | Tidak | Maksimal 32 karakter. Hanya angka, spasi, dan karakter + - ( ) . Minimal satu angka. | Footer toko, halaman bantuan dan privasi, serta tombol layanan pelanggan WhatsApp di beranda. |
| Email          | Tidak | Maksimal 254 karakter, dalam format name@example.com                                 | Footer toko, footer top-up, serta halaman bantuan dan privasi.                                |

> **Perhatian:** Toko dikirim dengan nilai alamat, telepon, dan email demonstrasi. Nilai-nilai ini tampil di toko yang sudah live sampai Anda mengubahnya. Ganti dengan data asli Anda sebelum membuka toko untuk pelanggan. Pilih **Simpan informasi kontak** setelah setiap perubahan.

### Tampilan storefront

**Lokasi:** Pengaturan > **Tampilan storefront**. **Siapa:** Superadmin.

Pilih salah satu dari dua tampilan untuk toko publik:

- **E-commerce reguler**: mega menu, penawaran, merek, dan produk baru di beranda.
- **Toko top-up**: header top-up game yang ringkas, kategori game, dan testimoni.

Tampilan yang dipilih berlaku setelah halaman berikutnya dimuat. Footer ikut berubah.

### Tabel pengaturan

**Lokasi:** Pengaturan > tabel di bagian bawah. **Siapa:** Superadmin.

Tabel ini menyimpan pengaturan platform sebagai pasangan key dan value. Sebagian besar dikelola oleh kartu di atas. Gunakan tabel ini hanya jika Anda sudah diberi tahu key mana yang harus diubah.

- **Pengaturan baru** menambahkan key dengan value yang ditulis dalam JSON. JSON yang tidak valid ditolak: "Nilai harus berupa JSON valid."
- Tombol pensil mengubah value. Tombol tempat sampah menghapus key.
- Beberapa key dikelola di halamannya sendiri dan tidak dapat disimpan di sini: metode pembayaran, SEO, konten bantuan, dan informasi kontak.
- Catatan di halaman berbunyi "Formulir akun sekarang dikelola sebagai templat dan dipasang per produk." Gunakan **Kelola formulir** untuk membuka halaman Formulir.

> **Perhatian:** Menghapus pengaturan tidak dapat diurungkan, dan nilai lama akan hilang. Penghapusan meminta Anda mengetik nama key dengan tepat. Jangan hapus key kecuali Anda tahu apa yang membacanya.

---

## Penyimpanan

**Lokasi:** Bilah samping > **Superadmin** > **Penyimpanan**. URL: `/admin/super/storage`. **Siapa:** Superadmin.

![Halaman penyimpanan dengan jumlah aset, ukuran total, rincian folder, dan unggahan terbaru](screenshots/super-storage.png)

Halaman ini menunjukkan jumlah media yang disimpan toko. Halaman ini hanya untuk dibaca.

### Yang Anda lihat

- **Aset**: jumlah file yang diunggah.
- **Ukuran total**: ukuran seluruh media.
- **Folder**: jumlah grup penyimpanan.
- Tabel **Rincian folder**: folder, jumlah aset, ukuran, dan porsinya, ditampilkan sebagai batang.
- **Unggahan terbaru**: file terakhir yang ditambahkan.

### Aturan unggah

Siapa pun yang mengunggah media, termasuk admin, tunduk pada aturan berikut:

- Jenis file yang diterima: JPEG, PNG, WebP, AVIF, dan GIF.
- Ukuran file maksimal: 5 MiB.
- File masuk ke salah satu folder berikut: products, categories, brands, banners, testimonials, avatars, reviews, returns, support, store, seo, atau media.

> **Catatan:** Halaman ini tidak memiliki tombol hapus. Untuk menghapus file, hapus dari halaman yang memakainya, atau minta superadmin teknis.

---

## Sistem

**Lokasi:** Bilah samping > **Superadmin** > **Sistem**. URL: `/admin/super/system`. **Siapa:** Superadmin.

![Halaman sistem dengan versi Node, waktu aktif, media tersimpan, memori, detail runtime, dan jumlah data](screenshots/super-system.png)

Halaman kondisi hanya-baca untuk lingkungan teknis toko.

### Yang Anda lihat

- Kartu: **Versi Node**, **Waktu aktif**, **Media tersimpan** (ukuran total), dan **Memori** (resident set size).
- Kartu **Runtime**: **Lingkungan** (misalnya development atau production), **Penyedia basis data**, dan **Penyedia penyimpanan**.
- Tabel **Data**: jumlah baris untuk pengguna, produk, pesanan, media, dan entri audit.

Gunakan halaman ini saat Anda melaporkan masalah kepada superadmin teknis. Sertakan nama lingkungan dan penyedia.

---

## Tema

**Lokasi:** Bilah samping > **Superadmin** > **Tema**. URL: `/admin/super/theme`. **Siapa:** Superadmin.

![Editor tema yang menampilkan preset, pratinjau langsung, dan token warna Terang](screenshots/super-theme.png)

Tema mengatur warna dan bentuk sudut seluruh toko serta konsol admin. Tidak ada yang berubah secara langsung sampai Anda memilih **Simpan tema**.

### Yang Anda lihat

- **Preset**: **Bawaan**, **Biru**, dan **Hangat**. Preset mengisi editor. Preset tidak disimpan sampai Anda memilih **Simpan tema**. Mode yang Anda pilih tetap dipertahankan.
- **Reset semua**: mengembalikan editor ke **Bawaan**. Tidak disimpan.
- Kartu **Pratinjau**: kartu produk, tombol, dan lencana status, menggunakan nilai di editor.
- Tab: **Terang**, **Gelap**, dan **Umum**.
- Setiap warna memiliki contoh, namanya, rasio kontras WCAG dengan teks di belakangnya, dan tombol reset untuk warna tersebut.

### Kontras warna

Setiap warna menampilkan rasio kontras, diberi label OK atau rendah. Kontras rendah berarti sebagian teks mungkin sulit dibaca oleh sebagian orang. Peringatan ini hanya saran. **Simpan tema** tidak diblokir oleh rasio yang rendah, jadi periksa pratinjau sebelum menyimpan.

### Tab Umum

- **Skema warna bawaan**: **Terang**, **Gelap**, atau **Sistem**. Ini adalah pilihan awal untuk pengunjung baru; setiap pengunjung tetap dapat mengubahnya.
- **Radius sudut**: penggeser dari 0 sampai 1,5 dengan langkah 0,125.

> **Perhatian:** Menyimpan tema langsung mengubah tampilan seluruh toko sekaligus. Periksa tab Terang dan Gelap serta pratinjau di ponsel sebelum Anda menyimpan.

---

## Zona berbahaya

**Lokasi:** Bilah samping > **Superadmin** > **Zona berbahaya**. URL: `/admin/super/danger`. **Siapa:** Superadmin.

![Halaman zona berbahaya dengan dua kartu aksi berwarna merah](screenshots/super-danger.png)

Zona berbahaya berisi dua aksi pembersihan. **Keduanya bersifat permanen dan tidak dapat diurungkan.**

### Aksi 1: Hapus permanen produk yang diarsipkan

- **Yang dilakukan:** Menghapus permanen setiap produk yang statusnya diarsipkan, kecuali produk tersebut dirujuk oleh pesanan.
- **Produk yang dilewati:** setiap produk yang diarsipkan dan muncul di pesanan. Riwayat pesanan tetap berfungsi karena produk tersebut dipertahankan.
- **Yang ikut dihapus bersama setiap produk:** gambarnya, opsinya, variannya, tautan formulirnya, dan riwayat mutasi stoknya.
- **Hasil:** baris "Dihapus N data." menunjukkan berapa produk yang dihapus. Hasil ini tidak disimpan di mana pun.

### Aksi 2: Hapus permanen log audit yang lebih dari 90 hari

- **Yang dilakukan:** Menghapus permanen entri log audit yang dibuat lebih dari 90 hari yang lalu.
- **Hasil:** proses ini sendiri dicatat di log audit, sehingga entri terbaru menunjukkan bahwa penghapusan telah dilakukan.

### Cara menjalankan aksi

1. Pilih **Jalankan tindakan** pada kartu.
2. Baca dialog konfirmasi berjudul **Konfirmasi tindakan**.
3. Ketik **DELETE** persis seperti itu di kotak. Tombol tetap nonaktif sampai teksnya cocok.
4. Pilih **Hapus**.

> **Perhatian:** Menghapus permanen produk yang diarsipkan akan menghapus produk tersebut beserta riwayatnya secara permanen. Sebelum menjalankannya, gunakan halaman Produk untuk memeriksa item yang diarsipkan. Ekspor atau catat hal-hal yang mungkin Anda perlukan nanti.

> **Perhatian:** Menghapus log audit akan menghilangkan catatan tindakan administratif yang lebih dari 90 hari. Setelah dihapus, tidak ada cara untuk menunjukkan siapa mengubah apa pada periode tersebut. Periksa apakah usaha Anda memerlukan catatan tersebut sebelum menjalankannya.

---

## Pertanyaan umum

**Siapa yang dapat melihat halaman Superadmin?**
Hanya akun dengan peran superadmin. Admin tidak melihatnya.

**Bisakah saya mengubah tabel izin di halaman Peran?**
Tidak. Tabel tersebut hanya referensi. Izin diatur oleh superadmin teknis.

**Saya mengubah peran seseorang. Apakah mereka dikeluarkan dari sesi?**
Tidak. Peran baru berlaku saat mereka memuat halaman berikutnya. Blokir akun jika Anda perlu langsung memblokir akses.

**Saya memblokir pengguna. Mengapa mereka masih berada di halaman?**
Pemblokiran langsung menghapus semua sesi, sehingga pengguna keluar. Jika mereka masih melihat halaman, minta mereka memuat ulang halaman tersebut. Jika masalah berlanjut, periksa tabel Sesi di profil mereka.

**Bisakah saya membatalkan pemblokiran atau perubahan peran?**
Bisa. Buka blokir akun, atau kembalikan peran. Keduanya dicatat.

**Apa fungsi Menyamar?**
Fitur ini membuka toko dalam keadaan masuk sebagai pelanggan tersebut, sehingga Anda dapat melihat apa yang mereka lihat. Tindakan Anda dicatat atas akun mereka. Keluar untuk mengakhiri.

**Mengapa ada tombol Simpan di setiap kartu pengaturan?**
Setiap kartu disimpan sendiri-sendiri. Menyimpan satu kartu tidak menyimpan kartu lainnya, jadi simpan setiap kartu yang Anda ubah.

**Storefront masih menampilkan harga atau teks lama setelah saya menyimpan.**
Perubahan muncul setelah cache storefront diperbarui, biasanya dalam beberapa menit. Jika tidak berubah, lihat bab 8.

**Bisakah saya memulihkan formulir, produk, atau pengaturan yang sudah dihapus?**
Tidak. Penghapusan di panel ini bersifat permanen. Catat apa yang Anda hapus.

**Mengapa saya tidak dapat menghapus formulir?**
Produk masih memakainya. Dialog mencantumkan produk tersebut. Lepaskan formulir dari produk-produk itu terlebih dahulu.

**Toko menampilkan detail kontak demonstrasi.**
Ganti di **Pengaturan > Informasi kontak**.

**Konten bantuan tidak bisa disimpan.**
Setiap artikel yang diterbitkan, halaman beranda, dan footer memerlukan teks dalam bahasa Indonesia dan Inggris. Halaman akan mencantumkan yang belum lengkap.
