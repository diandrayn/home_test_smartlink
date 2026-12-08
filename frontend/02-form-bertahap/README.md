# Form Pendaftaran Bertahap

Form pendaftaran pengguna baru yang dibagi menjadi tiga langkah supaya tidak terasa panjang:

1. **Data Diri:** nama lengkap, email, nomor telepon
2. **Alamat:** kota, kode pos
3. **Ringkasan:** menampilkan semua data, lalu tombol Kirim

Dibuat dengan HTML, CSS, dan JavaScript biasa. **Tidak perlu instalasi** (tanpa `npm install`, tanpa `node_modules`) dan tidak butuh backend.

## Fitur

- **Validasi per langkah.** Pengguna tidak bisa lanjut selama masih ada isian yang tidak valid pada langkah saat ini.
- **Pesan error tepat di bawah isian** yang bermasalah, dengan kalimat yang jelas. Semua error pada langkah itu muncul sekaligus, dan kursor pindah ke isian pertama yang salah.
- **Data tidak hilang** saat menekan tombol Kembali.
- **Indikator langkah** selalu menunjukkan posisi pengguna: teks "Langkah 1/3" pada judul tiap langkah, serta deretan lingkaran 1-2-3 di atas form (langkah aktif berwarna hitam, langkah selesai bertanda centang).
- **Ringkasan dengan tombol Ubah** untuk kembali ke langkah terkait dan mengubah data.
- **Pesan sukses dan data JSON** setelah menekan Kirim.
- **Bisa dipakai hanya dengan keyboard** (Tab untuk pindah isian, Enter untuk lanjut).
- **Label terhubung dengan benar** ke setiap isian.
- **Responsif:** nyaman di layar ponsel maupun desktop.

## Aturan validasi

| Isian | Aturan |
|---|---|
| Nama lengkap | Wajib diisi, minimal 3 karakter (spasi di awal dan akhir tidak dihitung) |
| Email | Wajib diisi, berformat `nama@domain.tld` (bagian akhir domain minimal 2 huruf) |
| Nomor telepon | Wajib diisi, hanya angka, diawali `08`, panjang 10-13 digit |
| Kota | Wajib diisi |
| Kode pos | Wajib diisi, tepat 5 digit angka |

## Struktur file

| File | Isi |
|---|---|
| `index.html` | Kerangka halaman dan ketiga langkah form |
| `style.css` | Tampilan dan tata letak responsif |
| `script.js` | Aturan validasi dan perilaku form |
| `test.js` | Tes otomatis untuk aturan validasi |

## Cara menjalankan

Tidak ada instalasi. Pilih salah satu cara:

1. **Live Server (disarankan).** Di VS Code, pasang ekstensi *Live Server*, klik kanan `index.html`, lalu pilih *Open with Live Server*.
2. **Langsung dari file.** Klik dua kali `index.html`. Semua fitur tetap berjalan karena tidak ada yang butuh server.

Font Inter dimuat dari Google Fonts, jadi perlu koneksi internet. Jika offline, halaman memakai font bawaan sistem dan tetap berfungsi.

Menjalankan tes validasi (perlu [Node.js](https://nodejs.org)):

```
node --test test.js
```

## Contoh data yang dikirim

Setelah menekan Kirim, halaman menampilkan pesan sukses dan data berikut:

```json
{
  "nama": "Budi Santoso",
  "email": "budi@mail.com",
  "telepon": "081234567890",
  "kota": "Malang",
  "kode_pos": "65145"
}
```

## Cara kerja singkat

1. **Satu form, tiga seksi.** Hanya seksi aktif yang tampil (atribut `hidden`), dan isian di seksi tersembunyi tidak ikut urutan Tab. Nilai isian tetap tersimpan di elemennya, sehingga **tombol Kembali tidak menghilangkan data**.
2. **Validasi dipisah dari tampilan.** Setiap aturan adalah fungsi kecil yang mengembalikan pesan error atau teks kosong jika valid. Karena itu aturan bisa diuji dengan Node tanpa browser.
3. **Urutan pengecekan** dari yang paling dasar ke yang paling spesifik, supaya pesannya jelas. Contoh telepon: kosong, lalu ada karakter bukan angka, lalu bukan awalan 08, lalu panjang salah.
4. **Satu pintu `submit`.** Tombol Lanjut/Kirim bertipe `submit`, sehingga klik mouse dan tombol Enter di dalam isian memakai kode yang sama.
5. **Tidak bisa lanjut jika ada yang salah.** Langkah aktif divalidasi, semua error ditampilkan sekaligus, dan kursor dipindah ke isian pertama yang salah. Setelah error muncul, setiap ketikan memvalidasi ulang isian itu, sehingga pesan hilang begitu perbaikannya benar.
6. **Jaring pengaman saat Kirim.** Semua langkah diperiksa ulang sebelum data dikirim. Jika ada yang tidak valid, pengguna dikembalikan ke langkah tersebut.
7. **Aksesibilitas.** Pesan error dihubungkan dengan isian lewat `aria-describedby` dan `aria-invalid`, sehingga pembaca layar membacakannya. Posisi langkah aktif ditandai `aria-current="step"`, dan fokus dipindah ke judul langkah setiap pindah seksi.
8. **Keamanan tampilan.** Data pengguna dimasukkan ke halaman lewat `textContent`, bukan `innerHTML`, sehingga aman dari penyisipan HTML.

## Asumsi dan keputusan

- **Spasi di awal dan akhir** semua isian dibuang. Spasi **di tengah** nomor telepon (misalnya `0812 3456`) dianggap tidak valid karena soal meminta "hanya angka". Begitu juga tanda hubung dan `+`.
- **Pesan error baru muncul setelah pengguna menekan Lanjut atau Kirim**, bukan saat berpindah isian. Setelah muncul, pesan diperbarui langsung saat pengguna mengetik. Ini mencegah tampilan bergeser saat pengguna baru mengklik sebuah tombol.
- **Email hanya dicek formatnya** (`nama@domain.tld`), tidak dicek apakah alamatnya benar-benar ada. Email tidak diubah ke huruf kecil dan dikirim persis seperti yang diketik (setelah spasi tepinya dibuang).
- **Nama dihitung per karakter sebenarnya**, jadi nama non-latin seperti `李明` dihitung 2 karakter, bukan lebih.
- **Tombol Ubah di ringkasan** membawa pengguna ke langkah terkait. Setelah mengubah, pengguna menekan Lanjut lagi supaya setiap perubahan tetap divalidasi.
- **Hasil Kirim hanya ditampilkan di layar** sebagai JSON, tanpa backend, sesuai soal. Tombol "Daftar lagi" mengosongkan form dan kembali ke langkah 1.
- **Tanpa framework dan tanpa library tambahan**, supaya mudah dijalankan penguji.

## Skenario uji

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Klik Lanjut dengan langkah 1 masih kosong | Tiga pesan error muncul tepat di bawah masing-masing isian, kursor pindah ke Nama, form tidak lanjut |
| 2 | Nama `Bu` | "Nama lengkap minimal 3 karakter." Pesan hilang begitu ditambah huruf |
| 3 | Nama `Bud` atau `  Budi  ` | Valid |
| 4 | Email `budi`, `budi@mail`, `@mail.com`, `budi@@mail.com` | Ditolak, "Format email tidak valid" |
| 5 | Email `budi@mail.com` atau `budi.s@mail.co.id` | Valid |
| 6 | Telepon `0812-3456-7890`, `+628123456789`, atau `0812 3456 7890` | Ditolak, hanya boleh berisi angka |
| 7 | Telepon `628123456789` atau `0712345678` | Ditolak, harus diawali 08 |
| 8 | Telepon 9 digit atau 14 digit | Ditolak, harus 10-13 digit |
| 9 | Telepon 10, 12, atau 13 digit diawali 08 | Valid |
| 10 | Kode pos `6514`, `651455`, `6514a`, atau `65 145` | Ditolak |
| 11 | Kode pos `65145` atau `00123` | Valid |
| 12 | Isi langkah 1 dengan benar, lanjut ke langkah 2, lalu klik Kembali | Isian langkah 1 masih ada |
| 13 | Di langkah 3, klik Ubah, ganti nama, lanjut lagi | Ringkasan ikut berubah |
| 14 | Isi semua dengan benar lalu klik Kirim | Pesan sukses dan JSON sama dengan contoh di atas |
| 15 | Isi seluruh form tanpa mouse (Tab dan Enter saja) | Semua langkah bisa dilalui sampai Kirim |
| 16 | Klik Daftar lagi setelah sukses | Form kosong dan kembali ke langkah 1 |
