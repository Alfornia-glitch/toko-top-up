# Bab 6: Akuntansi

Bab ini menjelaskan area akuntansi toko: cara penjualan berubah menjadi entri jurnal, cara memasukkan jurnal sendiri, cara membatalkan kesalahan, dan cara membaca laporan keuangan. Bab ini diakhiri dengan daftar periksa akhir bulan.

## Dalam bab ini

- [Dasar-dasar akuntansi untuk staf toko](#dasar-dasar-akuntansi-untuk-staf-toko)
- [Ringkasan](#ringkasan)
- [Bagan akun](#bagan-akun)
- [HPP produk](#hpp-produk)
- [Jurnal](#jurnal)
- [Jurnal otomatis](#jurnal-otomatis)
- [Pengaturan akuntansi](#pengaturan-akuntansi)
- [Laporan](#laporan): Laporan laba rugi, Neraca, Arus kas, Buku besar, Neraca saldo
- [Daftar periksa akhir bulan](#daftar-periksa-akhir-bulan)
- [Pertanyaan umum](#pertanyaan-umum)

---

## Dasar-dasar akuntansi untuk staf toko

Anda tidak memerlukan latar belakang akuntansi untuk menggunakan area ini, tetapi beberapa konsep berikut membuat layar lebih mudah dibaca.

**Setiap entri memiliki dua sisi.** Setiap jurnal mencatat pergerakan uang antara minimal dua akun. Satu sisi adalah **debit** (Dr) dan sisi lainnya adalah **kredit** (Cr). Pada jurnal toko, debit dan kredit hanyalah kolom kiri dan kanan pada setiap baris.

**Debit dan kredit menambah akun yang berbeda.**

- Akun aset (hal-hal yang dimiliki usaha, seperti kas atau stok) bertambah dengan debit.
- Akun beban (biaya, seperti sewa atau gaji) bertambah dengan debit.
- Akun liabilitas (hal-hal yang menjadi kewajiban usaha), akun ekuitas (modal pemilik), dan akun pendapatan (penghasilan penjualan) bertambah dengan kredit.

**Jurnal harus seimbang.** Total kolom debit harus sama dengan total kolom kredit. Inilah yang menjaga pembukuan tetap konsisten. Jika kedua total berbeda, toko tidak akan menyimpan jurnal tersebut. Jurnal otomatis dari pesanan selalu seimbang karena alasan yang sama.

**Contoh.** Ketika pemilik menyetorkan uang pribadinya sebesar Rp 5.000.000 ke usaha:

| Akun               | Debit     | Kredit    |
| ------------------ | --------- | --------- |
| 1100 Kas           | 5.000.000 |           |
| 3100 Modal Pemilik |           | 5.000.000 |

Kas bertambah (debit) dan modal pemilik bertambah (kredit). Kedua total sama, yaitu Rp 5.000.000, sehingga jurnal seimbang.

---

## Ringkasan

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Ringkasan**. URL: `/admin/accounting`. **Siapa:** Admin toko atau superadmin mana pun. Tidak ada izin akuntansi tersendiri; setiap akun admin dapat membaca dan mengubah data akuntansi.

![Halaman Ringkasan Akuntansi](screenshots/admin-accounting.png)

Ringkasan adalah titik awal. Halaman ini menampilkan angka-angka utama untuk suatu periode, angka kas dan saldo per tanggal akhir, jurnal terbaru, serta pintasan ke setiap halaman akuntansi lainnya.

### Yang Anda lihat

- **Tab** di bagian atas: Ringkasan, Jurnal, Bagan Akun, Buku Besar, Neraca Saldo, Laba Rugi, Neraca, Arus Kas, HPP Produk, dan Pengaturan. Tab-tab ini tetap sama di setiap halaman akuntansi.
- **Sinkronisasi dari pesanan:** tombol di pojok kanan atas (lihat di bawah).
- **Periode:** tanggal **Dari tanggal** dan **Sampai tanggal**, dengan tombol **Terapkan** dan tiga tombol cepat: **Bulan ini**, **Bulan lalu**, dan **Tahun ini**.
- **Lima kartu:** **Pendapatan** dan **Laba bersih** (untuk periode yang dipilih), serta **Saldo kas**, **Persediaan**, dan **Piutang usaha** (per tanggal akhir).
- Banner peringatan muncul jika ada jurnal yang tidak seimbang. Banner ini menyebutkan jumlahnya dan mengarahkan Anda ke daftar Jurnal.
- **Jurnal terbaru:** delapan jurnal terakhir, dengan tombol **Jurnal baru** dan **Lihat semua**.
- **Pintasan cepat** ke setiap halaman akuntansi.

### Cara menyinkronkan jurnal dari pesanan

1. Pilih **Sinkronisasi dari pesanan**.
2. Tunggu pesan "Sinkronisasi selesai: {posted} jurnal dibuat, {skipped} dilewati."

Sinkronisasi memeriksa semua pesanan dan retur, lalu memposting setiap penjualan atau pengembalian dana yang belum memiliki jurnal. Menjalankannya lagi aman: sinkronisasi tidak pernah memposting peristiwa yang sama dua kali. Gunakan fitur ini setelah Anda mematikan posting otomatis, atau jika pesanan yang sudah dibayar tidak muncul di laporan.

> **Catatan:** Sinkronisasi tetap memposting jurnal meskipun **Posting jurnal otomatis dari pesanan** dimatikan di Pengaturan.

---

## Bagan akun

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Bagan Akun**. URL: `/admin/accounting/accounts`. **Siapa:** Admin toko atau superadmin mana pun.

![Halaman Bagan Akun](screenshots/admin-accounting-accounts.png)

Bagan akun adalah daftar setiap akun yang digunakan pembukuan. Toko dimulai dengan 53 akun. Nama-namanya dalam bahasa Indonesia, sesuai tampilan di aplikasi. Istilah bahasa Inggrisnya diberikan di bawah sebagai rujukan.

Layar penjualan dan pembayaran toko bergantung pada kode akun tertentu. Akun-akun tersebut ditandai **Akun sistem**. Anda dapat mengganti namanya dan mengubah apakah akun tersebut dihitung sebagai kas, tetapi Anda tidak dapat menghapus, mengubah tipenya, atau menonaktifkannya.

### Yang Anda lihat

- **Cari:** "Cari kode atau nama akun".
- **Tipe:** dropdown berisi Semua tipe, Aset, Liabilitas, Ekuitas, Pendapatan, dan Beban.
- Akun dikelompokkan menurut tipe. Kolom: **Kode**, **Nama** (dengan lencana "Akun sistem" dan "Nonaktif"), **Subtipe**, **Saldo normal**, **Kas** (Ya jika merupakan akun kas atau bank), **Saldo** (per hari ini), dan aksi.
- Aksi **Lihat buku besar** membuka buku besar untuk akun tersebut. Aksi **Ubah** membuka dialog akun.

### Akun-akun utama

| Tipe       | Kode dan nama                          | Istilah bahasa Inggris                 |
| ---------- | -------------------------------------- | -------------------------------------- |
| Aset       | 1100 Kas                               | Cash                                   |
| Aset       | 1110 Bank                              | Bank                                   |
| Aset       | 1112 Saldo Payment Gateway             | Payment gateway balance                |
| Aset       | 1120 Piutang Usaha                     | Trade receivables                      |
| Aset       | 1130 Persediaan Barang                 | Merchandise stock (inventory)          |
| Aset       | 1150 Cadangan Kerugian Piutang         | Allowance for doubtful debts (contra)  |
| Aset       | 1180 PPN Masukan (Dapat Dikreditkan)   | Input VAT (creditable)                 |
| Aset       | 1200 Peralatan                         | Equipment                              |
| Aset       | 1210 Kendaraan                         | Vehicles                               |
| Aset       | 1220 Gedung & Bangunan                 | Buildings                              |
| Aset       | 1290 Akumulasi Penyusutan              | Accumulated depreciation (contra)      |
| Liabilitas | 2100 Hutang Usaha                      | Trade payables                         |
| Liabilitas | 2110 Hutang Pajak                      | Taxes payable                          |
| Liabilitas | 2111 Hutang PPN                        | VAT payable                            |
| Liabilitas | 2120 Hutang Gaji                       | Salaries payable                       |
| Liabilitas | 2130 Pendapatan Diterima Dimuka        | Unearned revenue (gift card liability) |
| Liabilitas | 2200 Hutang Bank                       | Bank loan (long-term)                  |
| Ekuitas    | 3100 Modal Pemilik                     | Owner's capital                        |
| Ekuitas    | 3200 Laba Ditahan                      | Retained earnings                      |
| Ekuitas    | 3300 Prive / Penarikan Owner           | Owner's drawings                       |
| Pendapatan | 4100 Pendapatan Penjualan              | Sales revenue                          |
| Pendapatan | 4150 Retur Penjualan                   | Sales returns (contra)                 |
| Pendapatan | 4160 Potongan Penjualan (Diskon/Kupon) | Sales discounts and coupons (contra)   |
| Pendapatan | 4210 Pendapatan Ongkos Kirim           | Shipping income                        |
| Pendapatan | 4300 Pendapatan Lain-lain              | Other income                           |
| Beban      | 5100 Harga Pokok Penjualan             | Cost of goods sold (COGS)              |
| Beban      | 5150 Retur Pembelian                   | Purchase returns                       |
| Beban      | 5190 Koreksi Persediaan                | Inventory adjustment                   |
| Beban      | 6100 Beban Gaji                        | Salary expense                         |
| Beban      | 6110 Beban Sewa                        | Rent expense                           |
| Beban      | 6120 Beban Listrik & Air               | Electricity and water expense          |
| Beban      | 6130 Beban Penyusutan                  | Depreciation expense                   |
| Beban      | 6140 Beban Pemasaran                   | Marketing expense                      |
| Beban      | 6150 Beban Administrasi                | Administrative expense                 |
| Beban      | 6160 Beban Bunga                       | Interest expense                       |
| Beban      | 6170 Beban Pajak                       | Tax expense                            |
| Beban      | 6180 Beban Lainnya                     | Other expense                          |
| Beban      | 6190 Beban Kerugian Piutang            | Bad debt expense                       |

Akun kontra (nama yang ditandai "contra") mengurangi kelompok tempatnya berada. Misalnya, Retur Penjualan mengurangi pendapatan penjualan, dan saldonya ditampilkan sebagai angka negatif.

### Cara menambahkan akun

1. Pilih **Tambah akun**.
2. Masukkan **Kode** 3 sampai 6 digit. Kode tersebut tidak boleh sudah dipakai.
3. Masukkan **Nama**.
4. Pilih **Tipe** dan **Subtipe**. Daftar subtipe bergantung pada tipe.
5. Pilih **Saldo normal**, Debit atau Kredit. Nilai awalnya mengikuti tipe.
6. Aktifkan **Akun kas/bank (dipakai di laporan arus kas)** hanya jika akun ini menyimpan uang tunai atau uang di bank.
7. Simpan.

### Cara mengubah akun

1. Pilih ikon ubah pada akun.
2. Anda dapat mengubah **Nama**, **Subtipe**, sakelar **Akun kas/bank**, dan sakelar **Aktif**. **Kode** dan **Tipe** tidak dapat diubah.
3. Untuk akun sistem, Anda hanya dapat mengubah **Nama** dan sakelar kas.
4. Simpan.

> **Perhatian:** Kode dan tipe akun bersifat permanen setelah akun dibuat. Untuk memperbaiki kode atau tipe yang salah, buat akun baru dan pindahkan saldonya dengan jurnal.

> **Perhatian:** Mengaktifkan sakelar kas pada akun mana pun, termasuk akun sistem, akan memasukkan akun tersebut ke **Saldo kas** di Ringkasan dan ke laporan Arus Kas. Akun tersebut juga menjadi tersedia di Pengaturan.

> **Catatan:** **Saldo normal** yang Anda pilih saat membuat akun disimpan, tetapi laporan menghitung saldo normal dari tipe akun. Jangan mengandalkan pengaturan ini.

> **Catatan:** Anda tidak dapat menonaktifkan akun sistem, atau akun mana pun yang saldonya tidak nol. Akun dapat diaktifkan kembali kapan saja.

---

## HPP produk

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **HPP Produk**. URL: `/admin/accounting/costs`. **Siapa:** Admin toko atau superadmin mana pun.

![Halaman HPP Produk](screenshots/admin-accounting-costs.png)

HPP produk memberi tahu pembukuan berapa biaya yang Anda keluarkan untuk membeli atau membuat setiap produk. Saat pesanan dibayar, toko mencatat harga pokok penjualan (HPP) menggunakan biaya di halaman ini. Laba kotor bergantung pada angka-angka ini, jadi pastikan selalu diperbarui.

### Yang Anda lihat

- **Cari:** "Cari produk atau SKU".
- Daftar varian produk, 25 per halaman. Kolom: **Produk** (nama produk, dengan nama varian di bawahnya), **SKU**, **Harga jual**, **HPP (harga pokok)** (kotak isian), dan **Margin**.
- **Margin** adalah selisih antara harga jual dan biaya, sebagai persentase dari harga jual. Kolom ini menampilkan tanda strip jika biaya kosong atau harga jualnya nol.
- Baris yang diubah mendapat garis tepi yang disorot.
- **Simpan perubahan** di pojok kanan atas menunjukkan berapa baris yang telah berubah.

### Cara mengatur HPP produk

1. Cari produk, atau telusuri daftar per halaman.
2. Ketik biaya per unit dalam rupiah bulat pada kotak **HPP (harga pokok)**.
3. Ulangi untuk varian lain. Baris yang diubah akan disorot.
4. Pilih **Simpan perubahan**.

> **Perhatian:** Biaya hanya berlaku untuk penjualan yang dijurnal setelah Anda menyimpannya. Mengubah biaya tidak menyusun ulang penjualan sebelumnya. Penjualan yang sudah dijurnal sebelum biaya dimasukkan tetap memakai biaya nol.

> **Perhatian:** Varian tanpa biaya diperlakukan sebagai biaya nol. Hal ini membuat laba kotor terlihat lebih besar dari kenyataannya sampai biaya dimasukkan. Periksa kolom Margin untuk tanda strip sebelum Anda menutup bulan.

> **Catatan:** Biaya yang sudah diisi tidak dapat dikosongkan dari halaman ini. Nilai terakhir yang disimpan akan tetap ada.

---

## Jurnal

Jurnal adalah catatan bertanggal dari satu peristiwa usaha, yang terdiri dari dua baris atau lebih. Halaman Jurnal mencantumkan setiap jurnal. Format **No. jurnal** adalah JRN-YYYYMM-NNNN (misalnya, JRN-202612-0001 adalah jurnal pertama bulan Desember 2026).

Jurnal tidak pernah dihapus. Kesalahan diperbaiki dengan **membatalkan** jurnal, yang akan membuat jurnal pembalik yang sesuai. Lihat **Cara membatalkan jurnal** di bawah.

### Daftar jurnal

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Jurnal**. URL: `/admin/accounting/journals`. **Siapa:** Admin toko atau superadmin mana pun.

![Daftar Jurnal](screenshots/admin-accounting-journals.png)

**Yang Anda lihat:**

- Judul, "Jurnal", dengan dua tombol: **Saldo awal akun** dan **Jurnal baru**.
- Filter tanggal **Dari tanggal** dan **Sampai tanggal**. Keduanya opsional. Pilih **Terapkan** setelah mengubahnya.
- **Cari:** "Cari nomor, deskripsi, atau pihak terkait".
- **Jenis:** dropdown berisi Semua jenis, Manual, Penjualan, Pembalikan penjualan, Refund pesanan, Refund retur, Saldo awal, dan Pembatalan.
- Kolom: **No. jurnal**, **Tanggal**, **Deskripsi**, **Jenis**, **Total**, dan **Status** (Terposting atau Dibatalkan). Pilih nomor jurnal untuk membukanya.

### Cara mencari jurnal

1. Isi **Dari tanggal** dan **Sampai tanggal**, atau biarkan kosong untuk semua tanggal.
2. Pilih **Jenis**, atau ketik sebagian nomor, deskripsi, atau pihak terkait di kolom **Cari**.
3. Pilih **Terapkan**.

### Jurnal baru

**Lokasi:** Pada halaman **Jurnal**, pilih **Jurnal baru**. URL: `/admin/accounting/journals/new`. **Siapa:** Admin toko atau superadmin mana pun.

![Formulir Jurnal baru](screenshots/admin-accounting-journals-new.png)

Gunakan jurnal manual untuk entri yang tidak dicatat secara otomatis oleh toko, seperti setoran modal pemilik, biaya bank, sewa, atau uang yang ditarik oleh pemilik.

**Yang Anda lihat:**

- Tautan **Kembali ke jurnal** dan judul **Jurnal baru**, dengan petunjuk "Catat jurnal umum manual. Total debit harus sama dengan total kredit."
- Sakelar **Jurnal saldo awal**. Aktifkan hanya saat Anda mencatat saldo awal untuk pertama kali (lihat di bawah).
- Kolom isian untuk **Tanggal**, **Kategori arus kas**, **Pihak terkait**, dan **Deskripsi**.
- Tabel **Baris jurnal** dengan kolom **Akun**, **Debit**, **Kredit**, dan **Memo**, serta **Tambah baris** dan ikon tempat sampah untuk menghapus baris.
- Baris total dan lencana: **Selisih** dengan jumlahnya, atau **Seimbang** jika total sudah sama.
- **Batal** dan **Posting jurnal**. **Posting jurnal** tetap berwarna abu-abu sampai jurnal seimbang.

### Cara memposting jurnal manual

1. Pilih **Jurnal baru**.
2. Masukkan **Tanggal** peristiwa tersebut. Nilai awalnya adalah hari ini.
3. Pilih **Kategori arus kas**: Operasional, Investasi, atau Pendanaan. Lihat catatan di bawah.
4. Opsional: masukkan **Pihak terkait** (pihak lain, seperti pemasok atau pemilik).
5. Masukkan **Deskripsi** (wajib), misalnya "Tagihan listrik, Desember".
6. Pada baris pertama, pilih **Akun**, lalu ketik jumlahnya di **Debit** atau **Kredit**. Gunakan hanya salah satu untuk setiap baris.
7. Pilih **Tambah baris** untuk menambah baris lain. Anda memerlukan minimal dua baris.
8. Periksa lencananya. Lencana harus bertuliskan **Seimbang** sebelum Anda dapat melanjutkan.
9. Opsional: tambahkan **Memo** pada baris mana pun.
10. Pilih **Posting jurnal**. Jurnal baru akan terbuka sehingga Anda dapat memeriksanya.

> **Catatan tentang kategori arus kas:** Penjualan dan pengembalian dana otomatis selalu berkategori Operasional. Pada jurnal manual, pilih kategori yang menggambarkan uangnya: Investasi untuk membeli peralatan atau kendaraan, Pendanaan untuk setoran modal pemilik, penarikan pemilik, atau pinjaman bank, dan Operasional untuk hal lainnya. Laporan Arus Kas menggunakan pilihan ini.

> **Catatan:** Hanya akun aktif yang dapat digunakan pada jurnal. Akun nonaktif tidak muncul dalam daftar akun.

> **Perhatian:** Masukkan rupiah bulat saja. Jumlah dibaca sebagai angka bulat, sehingga bagian desimal akan dibuang tanpa peringatan. Misalnya, 1000.50 akan disimpan sebagai 1000.

### Saldo awal

Gunakan **Saldo awal akun** (atau aktifkan sakelar **Jurnal saldo awal**) saat Anda mulai menggunakan akuntansi. Masukkan saldo yang dimiliki usaha pada hari Anda mulai: kas, stok, kewajiban, dan hak milik Anda.

- Hanya satu jurnal saldo awal yang dapat ada pada satu waktu. Jika Anda perlu mengulanginya, batalkan dulu jurnal yang ada.
- Petunjuk di halaman berbunyi "Catat saldo awal akun saat mulai memakai akuntansi. Hanya satu jurnal saldo awal yang diperbolehkan."

### Detail jurnal

**Lokasi:** Buka jurnal mana pun dari daftar. URL: `/admin/accounting/journals/` diikuti dengan ID jurnal. **Siapa:** Admin toko atau superadmin mana pun.

![Halaman detail jurnal](screenshots/admin-accounting-journals-detail.png)

**Yang Anda lihat:**

- Nomor jurnal sebagai judul, dengan tombol **Batalkan jurnal** di pojok kanan atas (tidak ditampilkan untuk jurnal yang sudah dibatalkan atau jurnal pembatalan itu sendiri).
- Lencana untuk **Jenis**, **Seimbang**, dan, jika berlaku, **Dibatalkan**.
- Deskripsi, serta kolom **Tanggal**, **Kategori arus kas**, **Pihak terkait**, **Dibuat**, **Sumber** (pesanan atau retur asalnya, dengan tautan), **Membalik jurnal**, dan **Dibatalkan oleh**.
- Tabel **Baris jurnal** dengan kolom **Akun** (kode dan nama), **Debit**, **Kredit**, **Memo**, dan total.

### Cara membatalkan jurnal

Gunakan ini saat jurnal diposting karena kesalahan. Pembatalan tidak menghapus jurnal. Sistem akan membuat jurnal pembalik yang meniadakannya, dan keduanya tetap terlihat.

1. Buka jurnal dan pilih **Batalkan jurnal**.
2. Di dialog **Batalkan jurnal**, masukkan **Alasan pembatalan**. Kolom ini wajib diisi. Dialog menyebutkan: "Jurnal tidak dihapus; jurnal pembalik akan dibuat otomatis."
3. Pilih **Lanjutkan**.
4. Di dialog **Batalkan jurnal ini?**, baca pesannya lalu pilih konfirmasi.
5. Notifikasi "Jurnal dibatalkan." muncul. Jurnal menampilkan lencana **Dibatalkan**.

> **Perhatian:** Pembatalan bersifat permanen dan tidak dapat diurungkan. Jurnal pembalik diberi tanggal hari ini, bukan tanggal jurnal asli. Jurnal yang sudah dibatalkan tidak dapat dibatalkan lagi, dan jurnal pembatalan tidak dapat dibatalkan.

> **Perhatian:** Jangan membatalkan jurnal otomatis secara manual kecuali pengembang Anda sudah memastikan bahwa langkah itu aman. Pembatalan pesanan sudah memposting pembalikannya sendiri, sehingga penjualan yang dibatalkan secara manual dapat dibalik dua kali.

---

## Jurnal otomatis

Sebagian besar jurnal dibuat oleh toko secara otomatis saat pesanan dan retur berubah. Anda tidak memasukkan jurnal ini sendiri. Jurnal ini dibuat saat **Posting jurnal otomatis dari pesanan** diaktifkan di **Pengaturan**.

| Yang terjadi                                                 | Jenis jurnal         | Yang dicatat                                                                                                                                                                                                                                                        | Tanggal yang dipakai                    |
| ------------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Pesanan ditandai dibayar                                     | Penjualan            | Kas yang diterima, potongan, pendapatan penjualan, pendapatan ongkos kirim, PPN, dan pembulatan jika ada. Harga pokok penjualan dicatat dan nilai akun Persediaan (1130 Persediaan) dikurangi. Stok fisik ditangani oleh pesanan itu sendiri, bukan oleh akuntansi. | Tanggal pesanan dibayar (waktu Jakarta) |
| Pesanan yang sudah dibayar dibatalkan                        | Pembalikan penjualan | Cermin persis dari penjualan, termasuk mengembalikan biaya stok ke persediaan.                                                                                                                                                                                      | Hari ini                                |
| Pesanan dikembalikan dananya                                 | Refund pesanan       | Membalik pendapatan penjualan, potongan, ongkos kirim, dan PPN, serta mencatat kas yang dikembalikan. Harga pokok penjualan tidak dibalik.                                                                                                                          | Hari ini                                |
| Retur dikembalikan dananya, atau diselesaikan dengan nominal | Refund retur         | Mencatat retur penjualan. Sisi lainnya adalah kewajiban kartu hadiah jika retur dibayar dengan kartu hadiah, jika tidak maka akun kas dari penjualan asli.                                                                                                          | Hari ini                                |

Hal yang perlu diketahui tentang jurnal otomatis:

- Penjualan dan pengembalian dana memerlukan jurnal penjualan yang sudah ada. Jika jurnal tersebut tidak ada, pengembalian dana dilewati. Sinkronisasi dari pesanan dapat memposting jurnal tersebut nanti.
- Harga pokok penjualan menggunakan biaya produk pada saat penjualan diposting. Mengubah biaya nanti tidak mengubah jurnal sebelumnya.
- Kas masuk ke akun yang dipilih di **Pengaturan** untuk metode pembayaran: transfer manual, QRIS, iPaymu, atau default untuk metode lainnya.
- Pengembalian dana retur hanya diposting sekali. Mengubah nominalnya nanti tidak memposting ulang.
- Jika sakelar posting otomatis dimatikan, pesanan yang sudah dibayar tidak akan diposting sampai Anda memilih **Sinkronisasi dari pesanan**.

---

## Pengaturan akuntansi

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Pengaturan**. URL: `/admin/accounting/settings`. **Siapa:** Admin toko atau superadmin mana pun.

![Halaman Pengaturan Akuntansi](screenshots/admin-accounting-settings.png)

**Yang Anda lihat:**

- **Akun kas per metode pembayaran:** empat dropdown, masing-masing untuk **Transfer manual**, **QRIS**, **iPaymu**, dan **Default (lainnya)**. Setiap dropdown menampilkan akun dalam format "kode · nama". Nilai awalnya adalah 1110 Bank untuk transfer manual, QRIS, dan default, serta 1112 Saldo Payment Gateway untuk iPaymu.
- Hanya akun yang ditandai sebagai akun kas atau bank, dan aktif, yang muncul di dropdown ini.
- **Posting otomatis:** sakelar berlabel **Posting jurnal otomatis dari pesanan**. Sakelar ini aktif secara default.
- **Simpan perubahan**.

### Cara mengubah tempat pencatatan pembayaran

1. Pilih akun untuk setiap metode pembayaran di keempat dropdown.
2. Periksa sakelar posting otomatis. Biarkan aktif untuk penggunaan normal.
3. Pilih **Simpan perubahan**.

Perubahan hanya berlaku untuk posting berikutnya. Jurnal sebelumnya tidak berubah.

> **Perhatian:** Jika salah satu akun yang dipilih kehilangan tanda kasnya atau tidak aktif, **Simpan perubahan** akan gagal, meskipun Anda tidak mengubah kolom tersebut. Tandai kembali akun sebagai akun kas, atau pilih akun lain di dropdown.

> **Perhatian:** Mematikan posting otomatis akan menghentikan jurnal otomatis untuk pesanan baru. Ingat untuk menjalankan **Sinkronisasi dari pesanan** agar tertinggal jurnal tersusul, atau pembukuan akan kehilangan penjualan tersebut.

---

## Laporan

Kelima laporan keuangan berada di **Toko > Akuntansi**, pada tab berlabel Laporan Laba Rugi, Neraca, Arus Kas, Buku Besar, dan Neraca Saldo. Setiap laporan memiliki tombol **Cetak** di pojok kanan atas, yang membuka dialog cetak browser sehingga Anda dapat mencetak atau menyimpan halaman sebagai PDF.

### Laporan laba rugi

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Laba Rugi**. URL: `/admin/accounting/reports/income-statement`. **Siapa:** Admin toko atau superadmin mana pun.

![Laporan Laba Rugi](screenshots/admin-accounting-reports-income-statement.png)

**Tujuan:** menunjukkan apakah toko memperoleh laba pada suatu periode.

**Yang Anda lihat, dari atas ke bawah:**

- **Pendapatan Usaha:** pendapatan penjualan, retur penjualan, potongan dan kupon, serta pendapatan ongkos kirim.
- **Harga Pokok Penjualan (HPP):** harga pokok dari barang yang terjual.
- **Laba Kotor:** pendapatan usaha dikurangi HPP.
- **Beban Operasional:** gaji, sewa, utilitas, pemasaran, dan biaya operasional lainnya.
- **Laba Operasional:** laba kotor dikurangi beban operasional.
- **Pendapatan Lain-lain**, **Beban Penyusutan**, **Beban Bunga**, dan **Beban Pajak**.
- **Laba Bersih:** angka paling bawah.

**Cara menjalankannya:** Atur **Dari tanggal** dan **Sampai tanggal**. Halaman akan terbuka pada bulan berjalan. Gunakan tombol **Bulan ini**, **Bulan lalu**, atau **Tahun ini** untuk rentang cepat. Pilih **Terapkan**. Tanggal yang kosong dianggap tanpa batas.

**Cara membacanya:** Setiap bagian mencantumkan akun yang memiliki saldo pada periode tersebut, beserta totalnya. Laba bersih adalah angka paling berguna untuk pemeriksaan cepat, tetapi laba kotor menunjukkan apakah harga jual dan HPP produk Anda sudah tepat.

> **Catatan:** Pembulatan kecil pada penjualan dapat memindahkan angka dari satu bagian ke bagian lain, misalnya ke Pendapatan lain-lain atau ke beban operasional.

### Neraca

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Neraca**. URL: `/admin/accounting/reports/balance-sheet`. **Siapa:** Admin toko atau superadmin mana pun.

![Neraca](screenshots/admin-accounting-reports-balance-sheet.png)

**Tujuan:** menunjukkan apa yang dimiliki usaha, apa yang menjadi kewajibannya, dan bagian pemilik, pada satu tanggal.

**Yang Anda lihat:**

- Lencana **Seimbang** saat aset sama dengan liabilitas ditambah ekuitas, dan peringatan jika tidak sama.
- **Aset:** aset lancar (seperti kas dan piutang), aset tetap (seperti peralatan dan kendaraan), dan **Total Aset**.
- **Liabilitas:** liabilitas jangka pendek dan jangka panjang, serta **Total Liabilitas**.
- **Ekuitas:** modal pemilik, ditambah dua baris yang dihitung dari laba: **Laba tahun berjalan** (laba sejauh tahun ini) dan **Laba ditahan** (laba yang disimpan dari tahun-tahun sebelumnya). Kemudian **Total Ekuitas**.
- **Total Liabilitas dan Ekuitas** di bagian bawah.

**Cara menjalankannya:** Atur tanggal **Per tanggal**. Nilai awalnya adalah hari ini. Pilih **Terapkan**, atau gunakan **Hari ini** untuk kembali ke tanggal hari ini.

**Cara membacanya:** Kedua total di bagian bawah harus sama. Jika tidak, ada jurnal yang tidak seimbang di suatu tempat. Periksa daftar Jurnal untuk peringatan tidak seimbang.

> **Catatan:** Anda tidak perlu menutup tahun untuk melihat laba pada ekuitas. Neraca menghitungnya dari laporan laba rugi.

### Arus kas

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Arus Kas**. URL: `/admin/accounting/reports/cash-flow`. **Siapa:** Admin toko atau superadmin mana pun.

![Laporan Arus Kas](screenshots/admin-accounting-reports-cash-flow.png)

**Tujuan:** menunjukkan berapa banyak kas yang masuk dan keluar, serta alasannya, selama suatu periode.

**Yang Anda lihat:**

- **Kas awal periode:** saldo kas pada awal periode.
- Baris untuk **Operasional**, **Investasi**, dan **Pendanaan**, masing-masing dengan **Kas masuk**, **Kas keluar**, dan **Bersih**.
- **Kenaikan (penurunan) kas bersih** dan **Kas akhir periode**.
- Tabel **Transaksi kas** yang mencantumkan setiap jurnal yang mengubah kas pada periode tersebut, dengan tanggal, nomor jurnal, deskripsi, kategori arus kas, dan jumlah bersih. Perpindahan antara dua akun kas (misalnya, dari QRIS ke bank) saling meniadakan dan tidak dicantumkan.

**Cara menjalankannya:** Atur **Dari tanggal** dan **Sampai tanggal**, lalu pilih **Terapkan**. Halaman akan terbuka pada bulan berjalan. Kosongkan **Dari tanggal** untuk memulai dari kas awal nol.

**Cara membacanya:** Akun kas adalah akun yang ditandai sebagai akun kas atau bank (secara default, 1100 Kas, 1110 Bank, dan 1112 Saldo Payment Gateway). Kas akhir periode seharusnya sama dengan saldo kas di Ringkasan.

> **Catatan:** Kategori pada jurnal manual menentukan ke mana kas dari jurnal tersebut masuk dalam laporan ini. Jika setoran modal pemilik muncul di Operasional, kembali ke jurnal dan ubah kategorinya menjadi Pendanaan (untuk perubahan pembukuan, periksa dulu dengan akuntan Anda).

### Buku besar

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Buku Besar**. URL: `/admin/accounting/reports/ledger`. **Siapa:** Admin toko atau superadmin mana pun.

![Halaman Buku Besar](screenshots/admin-accounting-reports-ledger.png)

**Tujuan:** menunjukkan setiap mutasi pada satu akun, dengan saldo berjalan. Gunakan untuk melacak asal suatu angka.

**Yang Anda lihat:** Header berisi kode, nama, dan periode akun. Kemudian saldo awal, dan tabel setiap mutasi dengan kolom **Tanggal**, **No. jurnal**, **Deskripsi**, **Jenis**, **Memo**, **Debit**, **Kredit**, dan **Saldo berjalan**. Saldo akhir berada di bagian bawah.

**Cara menjalankannya:** Pilih **Akun** dari dropdown (wajib diisi), atur **Dari tanggal** dan **Sampai tanggal**, lalu pilih **Terapkan**. Halaman akan terbuka pada bulan berjalan. Anda juga dapat menggunakan **Bulan ini**, **Bulan lalu**, atau **Tahun ini**. Tidak ada data yang dimuat sebelum Anda memilih akun.

**Pintasan:** Pada halaman Bagan Akun, gunakan **Lihat buku besar** pada sebuah akun. Pada Neraca Saldo, pilih nama akun. Keduanya membuka buku besar untuk akun tersebut dengan tanggal yang sama.

### Neraca saldo

**Lokasi:** Bilah samping, **Toko > Akuntansi**, lalu tab **Neraca Saldo**. URL: `/admin/accounting/reports/trial-balance`. **Siapa:** Admin toko atau superadmin mana pun.

![Neraca Saldo](screenshots/admin-accounting-reports-trial-balance.png)

**Tujuan:** daftar periksa bahwa pembukuan seimbang. Laporan ini mencantumkan setiap akun yang mengalami mutasi pada periode tersebut, beserta totalnya.

**Yang Anda lihat:**

- Lencana **Seimbang** saat total debit sama dengan total kredit, dan kolom saldo sesuai.
- Kolom: **Kode**, **Nama** (tautan ke buku besar untuk akun tersebut), **Mutasi** (**Debit** dan **Kredit** pada periode), dan **Saldo** (**Debit** dan **Kredit** pada akhir periode).
- Akun tanpa mutasi pada periode tersebut tidak dicantumkan.

**Cara menjalankannya:** Atur **Dari tanggal** dan **Sampai tanggal**. **Dari tanggal** bersifat opsional; kosongkan untuk menyertakan semua data sejak awal. **Sampai tanggal** nilai awalnya adalah hari ini.

**Cara membacanya:** Jika lencananya bertuliskan **Seimbang**, pembukuan konsisten secara internal. Jika tidak, jangan tutup periode sebelum Anda menemukan jurnal yang tidak seimbang.

---

## Daftar periksa akhir bulan

Gunakan daftar ini di akhir setiap bulan. Lakukan sesuai urutan berikut.

1. **Sinkronisasi dari pesanan.** Di Ringkasan, pilih **Sinkronisasi dari pesanan**. Catat jumlah jurnal yang diposting dan dilewati.
2. **Periksa jurnal yang tidak seimbang.** Ringkasan tidak boleh menampilkan peringatan tidak seimbang.
3. **Periksa HPP produk.** Buka **HPP Produk** dan cari tanda strip di kolom Margin untuk produk yang terjual bulan ini. Masukkan biaya yang belum ada, lalu pilih **Simpan perubahan**.
4. **Posting jurnal manual.** Masukkan item manual bulan ini: tagihan, biaya bank, setoran atau penarikan modal pemilik, dan pembayaran pinjaman. Pilih kategori arus kas yang tepat untuk setiap item.
5. **Tinjau jurnal yang dibatalkan.** Di daftar Jurnal, saring berdasarkan bulan dan periksa setiap item berstatus Dibatalkan. Pastikan setiap item memiliki alasan yang jelas.
6. **Periksa pengaturan kas.** Buka **Pengaturan**. Pastikan akun kas untuk setiap metode pembayaran sudah benar dan posting otomatis aktif.
7. **Jalankan Neraca Saldo.** Atur **Dari tanggal** dan **Sampai tanggal** ke bulan tersebut. Lencana harus bertuliskan **Seimbang**.
8. **Periksa Laporan Laba Rugi.** Tinjau pendapatan, HPP, dan laba kotor. Laba kotor yang rendah dapat berarti ada HPP produk yang belum diisi.
9. **Periksa Neraca.** Atur tanggal ke hari terakhir bulan tersebut. Lencana harus bertuliskan **Seimbang**.
10. **Rekonsiliasi kas.** Bandingkan **Kas akhir periode** pada laporan Arus Kas dengan laporan bank dan payment gateway Anda.
11. **Cetak atau simpan laporan.** Gunakan **Cetak** pada setiap laporan dan simpan salinannya untuk akuntan Anda.

> **Perhatian:** Toko tidak memiliki kunci periode. Siapa pun dengan akses admin dapat memposting jurnal dengan tanggal di bulan yang sudah ditutup. Sepakati tanggal batas dengan akuntan Anda, dan jangan memposting ke bulan sebelumnya setelah laporan dibagikan.

---

## Pertanyaan umum

**Mengapa jurnal baru saya tidak bisa diposting?**
Tombol **Posting jurnal** tetap nonaktif sampai total sama. Lihat lencana di bagian bawah baris jurnal. Jika bertuliskan **Selisih** dengan suatu jumlah, sesuaikan debit atau kredit sampai bertuliskan **Seimbang**. Periksa juga apakah setiap baris memiliki akun dan jumlah, dan apakah setiap baris hanya berisi debit atau hanya kredit.

**Mengapa Neraca menyatakan tidak seimbang?**
Ada jurnal yang tidak seimbang, atau ada angka yang diubah di luar proses posting normal. Buka Neraca Saldo untuk tanggal yang sama. Laporan tersebut menunjukkan akun mana yang tidak sesuai. Kemudian periksa daftar Jurnal untuk peringatan tidak seimbang, lalu perbaiki atau batalkan jurnal yang bertanggung jawab.

**Saya salah memasukkan jumlah pada sebuah jurnal. Bagaimana cara memperbaikinya?**
Batalkan jurnal tersebut dengan alasan yang jelas, lalu posting jurnal baru dengan angka yang benar. Anda tidak dapat mengubah jurnal yang sudah diposting. Jurnal yang dibatalkan tetap ada dalam daftar.

**Mengapa laba kotor saya lebih tinggi dari yang saya perkirakan?**
Produk tanpa biaya diperlakukan sebagai biaya nol, sehingga penjualannya menambahkan nilai penuh ke laba kotor. Buka **HPP Produk**, cari produk yang memiliki tanda strip di kolom Margin, lalu masukkan biayanya. Laporan hanya diperbarui untuk penjualan baru, sehingga penjualan sebelumnya yang memakai biaya nol akan tetap seperti semula.

**Mengapa sebuah penjualan muncul pada tanggal yang berbeda dari saat pelanggan membayar?**
Penjualan diberi tanggal menurut waktu Jakarta pada saat pesanan ditandai dibayar. Pembayaran yang dilakukan mendekati tengah malam dapat jatuh pada tanggal kalender berikutnya dalam pembukuan.

**Mengapa Simpan gagal di Pengaturan?**
Salah satu akun kas yang dipilih sudah tidak lagi berstatus akun kas, atau telah dinonaktifkan. Buka **Bagan Akun**, periksa sakelar kas dan status aktif akun tersebut, lalu coba simpan lagi.
