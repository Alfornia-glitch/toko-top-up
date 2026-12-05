# Buku Panduan Admin & Superadmin

Buku panduan ini menjelaskan cara mengelola toko dari panel admin (`/admin`). Panduan ditulis untuk dua kelompok pembaca:

- **Admin**: staf toko yang menangani pesanan, pembayaran, katalog, pelanggan, pemasaran, dan akuntansi. Baca bab 1 sampai 6.
- **Superadmin**: orang yang mengelola akun staf, pengaturan toko secara menyeluruh, integrasi, dan pemeliharaan. Baca semua bab, terutama 7 dan 8.

Tangkapan layar dalam buku ini menggunakan antarmuka Bahasa Indonesia dan data demo. Nama, angka, dan produk toko Anda akan berbeda. Antarmuka secara default sudah berbahasa Indonesia, sehingga tidak perlu diganti.

## Daftar isi

| Bab                                                                                  | Topik                                                                                                                       | Untuk             |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| [1. Memulai](01-getting-started.md)                                                  | Peran, masuk, tata letak admin, dasbor, penggunaan di ponsel, bahasa                                                        | Semua orang       |
| [2. Pesanan, pembayaran, dan retur](02-orders-payments-returns.md)                   | Status pesanan dan pemenuhan, pengiriman, pemeriksaan bukti QRIS, retur dan pengembalian dana                               | Admin             |
| [3. Katalog dan inventaris](03-catalog-inventory.md)                                 | Produk dan tab-tabnya, penyesuaian stok, merek, kategori                                                                    | Admin             |
| [4. Pelanggan, dukungan, dan ulasan](04-customers-support-reviews.md)                | Data pelanggan, tiket dukungan, moderasi ulasan                                                                             | Admin             |
| [5. Pemasaran, konten, dan laporan](05-marketing-content-reports.md)                 | Banner dan pengumuman, media, kupon, kartu hadiah, buletin, laporan penjualan                                               | Admin             |
| [6. Akuntansi](06-accounting.md)                                                     | Bagan akun, biaya produk, jurnal, posting otomatis, laporan keuangan, daftar periksa akhir bulan                            | Admin             |
| [7. Panduan superadmin](07-superadmin.md)                                            | Pengguna dan peran, log audit, formulir, pusat bantuan, integrasi, metode pembayaran, SEO, pengaturan, tema, zona berbahaya | Superadmin        |
| [8. Operasional, pemecahan masalah, dan glosarium](08-operations-troubleshooting.md) | Pengaturan awal, daftar periksa rutin, memperbaiki masalah umum, glosarium                                                  | Superadmin teknis |

## Konvensi yang digunakan dalam buku ini

- **Teks tebal** adalah label yang tampil persis seperti di layar, seperti tombol, tab, atau kolom isian.
- **Lokasi:** menunjukkan cara membuka halaman dari bilah samping, beserta alamat webnya.
- **Siapa:** menunjukkan peran yang boleh menggunakan halaman tersebut.
- **Perhatian:** kotak ini menandai tindakan yang tidak dapat dibatalkan, atau yang juga mengubah stok, uang, atau notifikasi pelanggan.

## Ringkasan cepat: siapa boleh melakukan apa

| Area                                                              | Admin | Superadmin |
| ----------------------------------------------------------------- | ----- | ---------- |
| Pesanan, pembayaran, retur, pelanggan, dukungan, ulasan           | Ya    | Ya         |
| Produk, inventaris, merek, kategori                               | Ya    | Ya         |
| Konten, media, kupon, kartu hadiah, buletin, laporan              | Ya    | Ya         |
| Akuntansi                                                         | Ya    | Ya         |
| Pengguna, peran, pengaturan, integrasi, tema, SEO, zona berbahaya | Tidak | Ya         |

## Memperbarui tangkapan layar

Tangkapan layar di `screenshots/` diambil dari salinan lokal aplikasi yang berjalan dengan basis data SQLite terpisah, yang diisi dengan `pnpm run seed:demo` dan `pnpm run seed`. Versi Bahasa Indonesia dari tangkapan layar berada di `docs/manual/id/screenshots/` dan diambil dengan locale `id`. Untuk mengambil ulang, ikuti langkah pengaturan di bab 8 dengan basis data yang **terpisah**, jangan pernah basis data produksi.
