# Katalog Produk dengan Pencarian dan Filter

Halaman katalog produk untuk toko online. Pengunjung bisa mencari produk berdasarkan nama, memfilter berdasarkan kategori, dan mengurutkan hasilnya. Ketiga fitur bisa dipakai bersamaan, dan kondisinya tersimpan di URL sehingga hasil pencarian bisa dibagikan.

Dibuat dengan HTML, CSS, dan JavaScript biasa. **Tidak perlu instalasi** (tanpa `npm install`, tanpa `node_modules`).

## Fitur

- **Kartu produk** berisi nama, kategori, harga dalam format rupiah (misalnya `Rp 150.000`), dan rating.
- **Pencarian** berdasarkan nama produk, tidak membedakan huruf besar/kecil, dan langsung memperbarui daftar saat mengetik.
- **Filter kategori:** Semua, Fashion, Olahraga.
- **Pengurutan:** urutan bawaan, harga termurah, harga termahal, dan rating tertinggi.
- **Pencarian, filter, dan pengurutan bisa dipakai bersamaan.**
- **Pesan informatif** jika tidak ada produk yang cocok, lengkap dengan tombol untuk menghapus pencarian dan filter.
- **Responsif:** nyaman di layar ponsel maupun desktop.
- **Bonus:** pencarian, filter, dan pengurutan tersimpan di URL (contoh: `?q=tas&kategori=fashion&urut=termurah`), jadi halaman bisa dibagikan dengan hasil yang sama.

## Struktur file

| File | Isi |
|---|---|
| `index.html` | Kerangka halaman |
| `style.css` | Tampilan dan tata letak responsif |
| `script.js` | Data produk, logika pencarian/filter/urut, dan tampilan |
| `test.js` | Tes otomatis untuk fungsi-fungsi logika |

## Cara menjalankan

Tidak ada instalasi. Pilih salah satu cara:

1. **Live Server (disarankan).** Di VS Code, pasang ekstensi *Live Server*, klik kanan `index.html`, lalu pilih *Open with Live Server*.
2. **Langsung dari file.** Buka `index.html` dengan klik dua kali. Semua fitur tetap berjalan, hanya penyimpanan ke URL yang mungkin tidak bekerja karena browser menolaknya untuk alamat `file://`.
3. **Server lokal lain**, misalnya jika Node.js terpasang:
   ```
   npx serve .
   ```

Font Inter dimuat dari Google Fonts, jadi perlu koneksi internet. Jika offline, halaman memakai font bawaan sistem dan tetap berfungsi.

Menjalankan tes otomatis (perlu [Node.js](https://nodejs.org)):

```
node --test test.js
```

## Parameter URL

| Parameter | Nilai | Contoh |
|---|---|---|
| `q` | Kata pencarian (maksimal 100 karakter) | `?q=tas` |
| `kategori` | `fashion` atau `olahraga` (kosong berarti semua) | `?kategori=olahraga` |
| `urut` | `termurah`, `termahal`, atau `rating` (kosong berarti urutan bawaan) | `?urut=termurah` |

Parameter bisa digabung:

```
index.html?q=tas&kategori=fashion&urut=termurah
```

Nilai bawaan tidak ditulis di URL supaya alamatnya tetap pendek. Nilai yang tidak dikenal diabaikan dan diganti nilai bawaan.

## Contoh hasil

**Kategori Olahraga, urutan harga termurah:**

1. Botol Minum, Rp 80.000
2. Matras Yoga, Rp 120.000
3. Sepatu Lari, Rp 450.000

**Pencarian "tas", kategori Semua:**

1. Tas Ransel, Rp 250.000

## Cara kerja singkat

1. **Satu fungsi untuk tiga fitur.** Fungsi `terapkan` menjalankan pencarian, filter kategori, lalu pengurutan dalam satu alur, sehingga ketiganya otomatis bisa dipakai bersamaan. Fungsi ini tidak mengubah array data aslinya.
2. **Satu sumber kebenaran.** Kondisi halaman (kata pencarian, kategori, urutan) disimpan dalam satu objek `state`. Setiap perubahan memperbarui URL, lalu menggambar ulang daftar produk dari `state` itu.
3. **Fungsi logika dipisah dari tampilan.** Fungsi seperti `formatRupiah`, `terapkan`, `bacaDariUrl`, dan `buatQuery` tidak menyentuh halaman, sehingga bisa diuji langsung dengan Node. Kode tampilan hanya berjalan di browser.
4. **Keamanan tampilan.** Teks produk dan kata pencarian dimasukkan lewat `textContent`, bukan `innerHTML`, sehingga tidak ada risiko penyisipan HTML dari kata pencarian atau URL.
5. **Aksesibilitas.** Kolom pencarian punya label, kategori memakai `aria-pressed`, jumlah hasil diumumkan lewat `aria-live`, dan semua tombol bisa dipakai dengan keyboard.

## Asumsi dan keputusan

- **Grid 3 kolom di layar 900px ke atas dan 2 kolom di bawahnya.** Data contoh ada 6 produk, dan 6 habis dibagi 3 maupun 2, jadi susunan awal selalu membentuk baris penuh. Hasil pencarian atau filter bisa menyisakan baris yang tidak penuh, dan itu wajar.
- **Data produk ditulis langsung di `script.js`** (array `PRODUK`) sesuai data contoh di soal. Untuk mengganti data, cukup ubah array itu.
- **Tidak ada foto produk di data soal.** Area gambar diisi kotak berwarna dengan inisial nama produk (misalnya "KF" untuk Kemeja Flanel). Jika nanti ada foto, tambahkan field `gambar` pada data dan ganti isi kotak itu dengan `<img>`.
- **Pencarian berdasarkan nama saja**, dengan pencocokan sebagian kata (kata "tas" cocok dengan "Tas Ransel"). Spasi di awal dan akhir kata pencarian diabaikan.
- **Urutan bawaan** adalah urutan data asli. Jika dua produk punya nilai yang sama pada pengurutan, urutan datanya dipertahankan.
- **Kata pencarian dibatasi 100 karakter**, baik saat mengetik maupun saat dibaca dari URL.
- **Desain terinspirasi dari gaya katalog contoh** (palet pastel, kartu membulat, judul besar di tengah). Merek, logo, dan foto dari gambar contoh tidak dipakai. Elemen yang datanya tidak ada di soal (pagination, tombol favorit, pilihan warna) sengaja tidak dibuat.
- **Tanpa framework dan tanpa library tambahan**, supaya mudah dijalankan penguji.

## Skenario uji

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Buka halaman tanpa mengubah apa pun | 6 produk tampil, tulisan "Menampilkan 6 dari 6 produk" |
| 2 | Kategori Olahraga, urutan harga termurah | Botol Minum, Matras Yoga, Sepatu Lari |
| 3 | Ketik "tas", kategori Semua | Hanya Tas Ransel |
| 4 | Ketik "TAS" atau "tAs" | Hasil sama dengan "tas" (tidak membedakan huruf besar/kecil) |
| 5 | Ketik "tas" lalu pilih kategori Olahraga | Pesan "Produk tidak ditemukan" beserta tombol hapus pencarian dan filter |
| 6 | Klik tombol "Hapus pencarian dan filter" | Semua kontrol kembali ke awal dan 6 produk tampil lagi |
| 7 | Urutan harga termahal | Sepatu Lari, Tas Ransel, Kemeja Flanel, Matras Yoga, Botol Minum, Kaos Polos |
| 8 | Urutan rating tertinggi | Sepatu Lari (4,8), Matras Yoga (4,7), Tas Ransel (4,6), Kemeja Flanel (4,5), Botol Minum (4,2), Kaos Polos (4,0) |
| 9 | Pilih filter dan urutan, lalu muat ulang halaman | Pilihan tetap sama karena tersimpan di URL |
| 10 | Buka `?kategori=asal&urut=asal` | Nilai tidak dikenal diabaikan, tampil seperti kondisi awal |
| 11 | Tekan Enter di kolom pencarian | Halaman tidak dimuat ulang |
| 12 | Ubah lebar layar (desktop, tablet, ponsel) | 3 kolom lalu 2 kolom, tanpa scroll horizontal |
| 13 | Format rupiah | 150000 tampil `Rp 150.000`, 60000 tampil `Rp 60.000` |
