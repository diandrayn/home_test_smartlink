# Keranjang Belanja

Halaman keranjang belanja sederhana. Pengguna dapat mengatur jumlah barang, menghapus barang, dan melihat rincian pembayaran yang dihitung otomatis. Isi keranjang tetap tersimpan setelah halaman dimuat ulang.

Dibuat dengan HTML, CSS, dan JavaScript biasa. **Tidak perlu instalasi** (tanpa `npm install`, tanpa `node_modules`) dan tidak butuh backend.

## Fitur

- **Tombol tambah (+), kurang (-), dan hapus** pada setiap barang.
- **Jumlah minimal 1.** Mengurangi dari 1 menampilkan **dialog konfirmasi** sebelum barang dihapus.
- **Rincian pembayaran** (subtotal, diskon, ongkir, total bayar) berubah seketika saat keranjang berubah.
- **Keadaan kosong yang jelas**: pesan "Keranjangmu masih kosong", rincian pembayaran disembunyikan, dan ada tombol untuk mengisi ulang dengan keranjang contoh.
- **Tersimpan setelah muat ulang** lewat `localStorage`.
- **Semua nominal berformat rupiah** (contoh: `Rp 360.000`).
- **Petunjuk belanja**: memberi tahu kekurangan belanja untuk mendapat gratis ongkir atau diskon.
- **Bisa dipakai hanya dengan keyboard**, dan nyaman di layar ponsel maupun desktop.

## Aturan perhitungan

| Komponen | Aturan |
|---|---|
| Subtotal | Jumlah seluruh (harga x jumlah) tiap barang |
| Diskon | 10% dari subtotal jika subtotal mencapai Rp 300.000 atau lebih, jika tidak Rp 0 |
| Ongkir | Rp 20.000, gratis jika total setelah diskon mencapai Rp 250.000 atau lebih |
| Total bayar | Subtotal - diskon + ongkir |

## Struktur file

| File | Isi |
|---|---|
| `index.html` | Kerangka halaman dan dialog konfirmasi |
| `style.css` | Tampilan dan tata letak responsif |
| `script.js` | Data awal, aturan perhitungan, penyimpanan, dan tampilan |
| `test.js` | Tes otomatis untuk fungsi-fungsi logika |

## Cara menjalankan

Tidak ada instalasi. Pilih salah satu cara:

1. **Live Server (disarankan).** Di VS Code, pasang ekstensi *Live Server*, klik kanan `index.html`, lalu pilih *Open with Live Server*.
2. **Langsung dari file.** Klik dua kali `index.html`. Semua fitur berjalan karena tidak ada yang butuh server.

Font Inter dimuat dari Google Fonts, jadi perlu koneksi internet. Jika offline, halaman memakai font bawaan sistem dan tetap berfungsi.

Menjalankan tes otomatis (perlu [Node.js](https://nodejs.org)):

```
node --test test.js
```

Untuk mengulang dari data awal, hapus data situs di browser (DevTools, tab Application, Local Storage, hapus `keranjang-fe3`), atau kosongkan keranjang lalu klik "Isi ulang dengan keranjang contoh".

## Contoh hasil

**Keranjang awal** (2 Kaos Polos, 1 Topi, 1 Tas Kecil):

```
Subtotal    : Rp 400.000
Diskon 10%  : Rp 40.000
Ongkir      : Gratis
Total bayar : Rp 360.000
```

**Jika hanya tersisa 1 Topi:**

```
Subtotal    : Rp 50.000
Diskon      : Rp 0
Ongkir      : Rp 20.000
Total bayar : Rp 70.000
```

## Cara kerja singkat

1. **Satu sumber kebenaran.** Isi keranjang disimpan dalam satu array `items`. Setiap perubahan (tambah, kurang, hapus) menghasilkan array baru, menyimpannya, lalu menggambar ulang seluruh halaman dari array itu. Karena itu daftar barang dan rincian pembayaran selalu sinkron.
2. **Perhitungan dipisah dari tampilan.** `hitungRincian`, `ubahJumlah`, `hapusBarang`, dan `bacaKeranjang` adalah fungsi murni yang tidak menyentuh halaman, sehingga bisa diuji langsung dengan Node.
3. **Konfirmasi memakai elemen `<dialog>` bawaan browser.** Fokus otomatis terkunci di dalam dialog, tombol Esc membatalkan, dan fokus kembali ke tombol semula. Tombol "Batal" mendapat fokus awal supaya tidak terhapus tanpa sengaja.
4. **Penyimpanan yang tahan error.** Data dari `localStorage` divalidasi sebelum dipakai. Jika rusak atau tidak valid, keranjang kembali ke data awal tanpa error. Semua akses ke `localStorage` dibungkus `try/catch`, sehingga jika penyimpanan diblokir, keranjang tetap berjalan (hanya tidak tersimpan).
5. **Fokus dijaga.** Setelah menekan + atau -, daftar digambar ulang tetapi fokus dikembalikan ke tombol yang sama, sehingga pengguna keyboard bisa menekan berulang kali. Setelah barang dihapus, fokus pindah ke judul daftar (atau ke pesan kosong).
6. **Aksesibilitas.** Setiap tombol punya label yang menyebut nama barang (misalnya "Tambah jumlah Kaos Polos"). Perubahan jumlah dan total diumumkan lewat area `aria-live`. Tombol + yang sudah mencapai batas memakai `aria-disabled`, bukan `disabled`, supaya fokus tidak hilang.
7. **Keamanan tampilan.** Teks dimasukkan lewat `textContent`, bukan `innerHTML`.

## Asumsi dan keputusan

- **Ongkir dinilai dari total setelah diskon**, sesuai soal. Karena diskon baru berlaku mulai subtotal Rp 300.000, total setelah diskon tidak pernah turun di bawah Rp 250.000 saat diskon berlaku (Rp 300.000 menjadi Rp 270.000), jadi ongkir gratis selalu menyertai diskon.
- **Batas berlaku "mencapai atau lebih"**: subtotal tepat Rp 300.000 mendapat diskon, total setelah diskon tepat Rp 250.000 mendapat gratis ongkir.
- **Diskon dibulatkan ke bilangan bulat rupiah** jika hasilnya pecahan.
- **Tombol Hapus juga meminta konfirmasi**, sama seperti mengurangi dari 1, agar perilakunya konsisten dan tidak ada barang yang terhapus tanpa sengaja. Soal hanya mensyaratkan konfirmasi untuk pengurangan dari 1.
- **Jumlah maksimal 99 per barang.** Soal tidak menyebut batas atas, jadi ini keputusan saya agar angka tidak membengkak tanpa batas. Tombol + ditandai nonaktif saat mencapai 99.
- **Keranjang yang sengaja dikosongkan tetap kosong** setelah muat ulang. Data awal hanya dipakai saat belum ada data tersimpan (atau data tersimpan rusak). Tombol "Isi ulang dengan keranjang contoh" tersedia di keadaan kosong.
- **Tidak ada foto produk di data soal.** Area gambar diisi kotak berwarna dengan inisial nama barang (misalnya "KP" untuk Kaos Polos).
- **Tidak ada tombol "Bayar".** Soal tidak memintanya dan tidak ada alur pembayaran yang perlu dibuat.
- **Data barang ditulis langsung di `script.js`** (`DATA_AWAL`) sesuai data contoh di soal. Mengubah data cukup dengan mengubah array itu.
- **Tanpa framework dan tanpa library tambahan**, supaya mudah dijalankan penguji.
- **Tampilan** memakai palet dan font yang sama dengan halaman katalog (FE1) dan form pendaftaran (FE2), supaya seluruh proyek terlihat konsisten.

## Skenario uji

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Buka halaman pertama kali | Subtotal Rp 400.000, Diskon 10% Rp 40.000, Ongkir Gratis, Total Rp 360.000 |
| 2 | Hanya tersisa 1 Topi | Subtotal Rp 50.000, Diskon Rp 0, Ongkir Rp 20.000, Total Rp 70.000 |
| 3 | Klik + pada Topi | Jumlah menjadi 2, subtotal Rp 450.000, total Rp 405.000, rincian berubah seketika |
| 4 | Kurangi jumlah yang sudah 1 | Dialog konfirmasi muncul dan barang belum terhapus |
| 5 | Pada dialog, tekan Batal atau Esc | Dialog tertutup, barang tetap ada, fokus kembali ke tombol - |
| 6 | Pada dialog, tekan "Ya, hapus" | Barang terhapus dan rincian dihitung ulang |
| 7 | Klik Hapus pada sebuah barang | Dialog konfirmasi muncul lebih dulu |
| 8 | Ubah keranjang lalu muat ulang halaman | Keranjang sama persis seperti sebelum dimuat ulang |
| 9 | Hapus semua barang | Pesan keranjang kosong tampil, rincian pembayaran dan daftar disembunyikan |
| 10 | Muat ulang saat keranjang kosong | Tetap kosong, tidak diisi ulang otomatis |
| 11 | Klik "Isi ulang dengan keranjang contoh" | Tiga barang awal kembali dan total Rp 360.000 |
| 12 | Isi `localStorage` dengan data rusak, lalu muat ulang | Halaman kembali ke data awal tanpa error |
| 13 | Tambah jumlah sampai 99 | Berhenti di 99 dan tombol + ditandai nonaktif |
| 14 | Hanya keyboard: Tab ke tombol, Enter untuk +, dialog dengan Tab dan Enter | Semua aksi bisa dilakukan tanpa mouse |
| 15 | Subtotal 299.999, 300.000, 249.999, 250.000 | Diskon dan ongkir sesuai batas (diuji di `test.js`) |
| 16 | Ubah lebar layar 1100px, 768px, 375px, 320px | Tata letak menyesuaikan, tanpa scroll horizontal |