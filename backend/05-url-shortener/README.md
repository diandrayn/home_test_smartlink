# Pencatatan Stok Gudang (FIFO)

Program untuk menghitung harga pokok penjualan (HPP) dan sisa stok gudang dengan metode **FIFO (First In First Out)**: barang yang keluar selalu diambil dari batch yang masuk paling awal. Setiap jenis barang punya stok sendiri.

## Struktur file

| File | Isi |
|---|---|
| `stok.js` | Logika utama (membaca transaksi, menghitung HPP dan stok, menyusun laporan), tanpa input/output file supaya mudah diuji |
| `index.js` | Program yang dijalankan dari terminal |
| `transaksi.csv` | Riwayat transaksi contoh dari soal (satu jenis barang) |
| `transaksi_multi.csv` | Riwayat transaksi untuk uji beberapa jenis barang |
| `test.js` | Tes otomatis |

## Cara menjalankan

Syarat: sudah terpasang [Node.js](https://nodejs.org).

Masuk ke folder ini, lalu jalankan:

```
node index.js [file_transaksi.csv]
```

Argumen boleh dikosongkan. Nilai bawaannya adalah `transaksi.csv`.

```
node index.js
node index.js transaksi_multi.csv
```

Menjalankan tes otomatis:

```
node --test test.js
```

## Format file transaksi

File CSV dengan header `barang,tipe,jumlah,harga`. Baris dibaca berurutan dari atas ke bawah. Untuk mengganti riwayat transaksi, cukup mengganti isi file CSV-nya.

```
barang,tipe,jumlah,harga
Kopi,MASUK,10,5000
Kopi,MASUK,5,6000
Kopi,KELUAR,12,
Kopi,MASUK,8,7000
Kopi,KELUAR,9,
Kopi,KELUAR,5,
```

- `tipe` berisi `MASUK` atau `KELUAR`.
- `harga` hanya wajib untuk `MASUK` (harga beli per unit). Untuk `KELUAR`, dikosongkan.
- Baris kosong dan baris yang diawali `#` diabaikan.

## Contoh output

Untuk `transaksi.csv`:

```
Transaksi 3 (KELUAR 12): HPP = 62.000   (10 x 5.000 + 2 x 6.000)
Transaksi 5 (KELUAR 9) : HPP = 60.000   (3 x 6.000 + 6 x 7.000)
Transaksi 6 (KELUAR 5) : DITOLAK, stok tersedia hanya 2 unit
Total HPP   : 122.000
Sisa stok   : 2 unit (2 x 7.000 = 14.000)
```

## Cara kerja singkat

1. **Satu barang memiliki satu antrean batch.** Tiap batch berisi `{unit, harga}`, diurutkan sesuai kedatangan. Batch yang masuk paling awal berada di depan antrean, dan itulah yang membuat FIFO. Antrean disimpan per nama barang dalam `Map`, sehingga barang yang berbeda punya stok masing-masing.
2. **MASUK:** batch baru ditambahkan di belakang antrean.
3. **KELUAR** dilakukan dalam dua tahap:
   - **Cek dulu, ubah belakangan.** Seluruh stok yang tersedia dijumlahkan. Jika permintaan lebih besar, transaksi ditolak **sebelum antrean disentuh**, sehingga stok tidak berubah.
   - **Ambil dari depan.** Selama masih ada kebutuhan, program mengambil sebanyak `min(kebutuhan, isi batch depan)`, menambahkan `unit x harga` ke HPP, dan mengurangi isi batch. Jika sebuah batch habis, batch itu dibuang dari antrean dan pengambilan berlanjut ke batch berikutnya. Dari sinilah rincian seperti `10 x 5.000 + 2 x 6.000` berasal.
4. **Uang memakai bilangan bulat**, bukan desimal, sehingga tidak ada masalah pembulatan.
5. **Logika dan tampilan dipisah.** `prosesTransaksi` hanya menghitung, `formatLaporan` hanya merapikan teks. Karena itu tes bisa memeriksa angkanya langsung.

## Asumsi

- Format input adalah CSV `barang,tipe,jumlah,harga`. Harga hanya wajib untuk `MASUK`.
- Nomor transaksi dihitung berdasarkan urutan baris data (tanpa header) dan **dihitung global** untuk semua barang. Jadi pada `transaksi_multi.csv`, nomor transaksi untuk Kopi tidak dimulai dari 1.
- Jumlah harus bilangan bulat lebih dari 0. Harga beli harus bilangan bulat 0 atau lebih (harga 0 diperbolehkan).
- Transaksi yang tidak valid (jumlah 0, negatif, desimal, bukan angka; tipe tidak dikenal; harga beli kosong; nama barang kosong) atau yang stoknya kurang **tidak menghentikan program**. Transaksi itu dicatat sebagai `DITOLAK` beserta alasannya, dan transaksi setelahnya tetap diproses.
- Transaksi `KELUAR` untuk barang yang belum pernah masuk ditolak dengan pesan "stok tersedia hanya 0 unit".
- Nama barang dibedakan huruf besar/kecilnya: `Kopi` dan `kopi` dianggap dua barang berbeda.
- Total HPP dihitung per barang. Jika ada lebih dari satu jenis barang, laporan juga menampilkan total HPP seluruh barang.
- Jika sisa stok terdiri dari lebih dari satu batch, laporan menampilkan juga nilai stok keseluruhan.

## Skenario uji

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Data contoh dari soal | HPP transaksi 3 = 62.000 (10 x 5.000 + 2 x 6.000), transaksi 5 = 60.000 (3 x 6.000 + 6 x 7.000), transaksi 6 ditolak (stok hanya 2), total HPP 122.000, sisa stok 2 unit senilai 14.000 |
| 2 | Barang masuk 5 unit, keluar 6 (ditolak), lalu keluar 5 | Penolakan tidak mengubah stok, sehingga keluar 5 berhasil dengan HPP 5 x harga |
| 3 | Keluar tepat sebesar stok | Stok habis, sisa stok kosong |
| 4 | Beberapa jenis barang (`transaksi_multi.csv`) | Stok tiap barang terpisah. Gula keluar 15 lalu 10 dengan stok 20: transaksi kedua ditolak (stok hanya 5). Teh yang belum pernah masuk ditolak (stok hanya 0) |
| 5 | Jumlah 0, negatif, desimal, atau bukan angka; tipe `JUAL`; harga beli kosong; nama barang kosong | Semuanya ditolak dengan alasan, program tidak crash |
| 6 | Harga beli 0 | Diperbolehkan, HPP bernilai 0 |
| 7 | Format rupiah | 0 menjadi `0`, 1000 menjadi `1.000`, 1234567 menjadi `1.234.567` |
| 8 | Header kurang kolom atau file kosong | Program berhenti dengan pesan error yang jelas |
