# Pembersihan Data Pelanggan

Program untuk membersihkan data pelanggan lama (file CSV) sebelum diimpor ke sistem baru. Data yang rapi dan valid masuk ke `data_bersih`. Data yang melanggar aturan **tidak dibuang diam-diam**, tetapi dicatat di `data_ditolak` beserta alasannya.

## Struktur file

| File | Isi |
|---|---|
| `pembersih.js` | Logika utama (membaca CSV, membersihkan, memvalidasi), tanpa input/output file supaya mudah diuji |
| `index.js` | Program yang dijalankan dari terminal |
| `pelanggan.csv` | Data mentah contoh |
| `test.js` | Tes otomatis |

## Cara menjalankan

Syarat: sudah terpasang [Node.js](https://nodejs.org).

Masuk ke folder ini, lalu jalankan:

```
node index.js <file_input.csv> [file_output.json]
```

Nama file input diberikan sebagai argumen. File output bersifat opsional.

Contoh:

```
node index.js pelanggan.csv
node index.js pelanggan.csv hasil.json
```

- Argumen pertama saja: hasil ditampilkan di layar.
- Dengan argumen kedua: hasil ditampilkan di layar dan juga disimpan ke file tersebut.

Menjalankan tes otomatis:

```
node --test test.js
```

## Contoh output

Untuk `pelanggan.csv`:

```json
{
  "data_bersih": [
    { "id": 1, "nama": "Budi Santoso", "email": "budi.s@mail.com", "telepon": "6281234567890" },
    { "id": 5, "nama": "Dewi Lestari", "email": "dewi@mail.com", "telepon": "628123456789" }
  ],
  "data_ditolak": [
    { "id": 2, "alasan": "email tidak valid" },
    { "id": 3, "alasan": "email duplikat dengan id 1" },
    { "id": 4, "alasan": "nomor telepon tidak valid" }
  ]
}
```

## Aturan pembersihan

| Kolom | Pembersihan | Valid jika |
|---|---|---|
| Nama | Buang spasi di awal/akhir dan spasi berlebih di tengah, huruf pertama tiap kata dijadikan kapital | Tidak kosong |
| Email | Buang spasi di awal/akhir, ubah ke huruf kecil | Tepat satu `@`, ada teks sebelum `@`, bagian setelah `@` punya titik (bukan di awal atau akhir), dan tanpa spasi |
| Telepon | Buang spasi, `-`, dan `+`, lalu awalan `0` diganti `62` | Hanya angka, diawali `628`, panjang 11-14 digit |
| Duplikat | Dilihat dari email setelah dibersihkan | Hanya data pertama yang lolos yang dipertahankan |

## Cara kerja singkat

1. **Baca CSV.** Kolom dipetakan berdasarkan nama header, jadi urutan kolom tidak masalah. Parser CSV ditulis sendiri supaya bisa menangani koma di dalam tanda kutip, misalnya `"Doe, John"`.
2. **Bersihkan dulu, baru validasi.** Tiap kolom dibersihkan lewat fungsi kecil yang bisa diuji sendiri-sendiri.
3. **Validasi berurutan** dan berhenti pada alasan pertama yang ditemukan: nama, lalu email, lalu telepon, lalu duplikat.
4. **Deteksi duplikat** memakai `Map` berisi email dan id data pertama yang diterima. Pesan "email duplikat dengan id 1" diambil dari sana.
5. **Setiap baris pasti masuk ke salah satu dari dua daftar**, `data_bersih` atau `data_ditolak`. Tidak ada yang hilang diam-diam.

## Keputusan untuk kasus yang tidak diatur di soal

- **Urutan validasi** adalah nama, email, telepon, lalu duplikat. Hanya alasan pertama yang dicatat. Contohnya, baris dengan email dan telepon yang sama-sama salah dicatat sebagai "email tidak valid".
- **Nama kosong ditolak** dengan alasan "nama kosong". Soal hanya mengatur format nama, jadi ini keputusan saya.
- **Duplikat dihitung setelah email dibersihkan**, sehingga `X@Mail.com` dan `x@mail.com` dianggap sama.
- **Baris yang ditolak tidak mendaftarkan emailnya.** Jika baris pertama ditolak karena telepon salah, baris kedua dengan email yang sama masih bisa diterima. Alasannya, "data pertama yang dipertahankan" saya artikan sebagai data pertama yang lolos validasi.
- **Telepon hanya dibersihkan dari spasi, `-`, dan `+`**, sesuai soal. Karakter lain (huruf, tanda kurung) membuat nomor tidak valid.
- **Kapitalisasi nama sederhana:** huruf pertama tiap kata kapital dan sisanya huruf kecil. Nama seperti "McDonald" menjadi "Mcdonald".
- **Baris CSV kosong diabaikan.**
- **Header yang kurang** (salah satu dari `id`, `nama`, `email`, `telepon` tidak ada) atau file kosong menghasilkan pesan error yang jelas, bukan crash.
- **Id berupa angka** ditulis sebagai angka di output (`1`, bukan `"1"`).
- **Output** berupa JSON di layar, dan bisa disimpan ke file lewat argumen kedua.

## Skenario uji

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Data contoh dari soal | Persis sama dengan contoh output di atas |
| 2 | Nama `"  bUDI   sANTOSO "` | `Budi Santoso` |
| 3 | Email tanpa titik di domain (`a@b`), dua `@`, tanpa `@`, bagian depan kosong, atau mengandung spasi | Tidak valid |
| 4 | Telepon `0812-3456 7890` dan `+62 857 1111 2222` | `6281234567890` dan `6285711112222` |
| 5 | Telepon 11 digit dan 14 digit | Valid (batas bawah dan atas) |
| 6 | Telepon 10 digit, 15 digit, tidak diawali `628`, atau mengandung huruf | Tidak valid |
| 7 | Email yang sama dengan huruf besar/kecil berbeda | Hanya yang pertama dipertahankan, sisanya ditolak sebagai duplikat |
| 8 | Baris pertama ditolak (telepon salah), baris kedua memakai email yang sama dan valid | Baris kedua diterima |
| 9 | Nama kosong atau baris yang hampir kosong | Ditolak dengan alasan "nama kosong", program tidak crash |
| 10 | Kolom CSV bertukar urutan, nama bertanda kutip berisi koma, akhir baris CRLF, ada baris kosong | Tetap terbaca dengan benar |
| 11 | Header kurang kolom, atau file kosong | Program berhenti dengan pesan error yang jelas |
