# Penjadwalan Ruang Meeting

Program untuk membantu mengelola pemesanan ruang meeting:

1. **Deteksi bentrok:** menampilkan semua pasangan pemesanan yang bentrok.
2. **Cari jadwal kosong:** mencari slot kosong paling awal untuk sebuah ruang dan durasi tertentu, pada jam operasional 08:00-17:00.

## Struktur file

| File | Isi |
|---|---|
| `jadwal.js` | Logika utama (deteksi bentrok dan pencarian slot kosong), tanpa input/output supaya mudah diuji |
| `index.js` | Program yang dijalankan dari terminal |
| `data.json` | Data pemesanan contoh |
| `test.js` | Tes otomatis |

## Cara menjalankan

Syarat: sudah terpasang [Node.js](https://nodejs.org).

Masuk ke folder ini, lalu jalankan:

```
node index.js [file_data.json] [ruang] [durasi_menit]
```

Ketiga argumen boleh dikosongkan. Nilai bawaannya: `data.json`, ruang `A`, durasi `120` menit.

Contoh:

```
node index.js
node index.js data.json A 60
node index.js data.json B 90
```

Output untuk `node index.js`:

```
Bentrok : [["B1","B2"]]
Slot kosong ruang A, 120 menit : {"mulai":"11:00","selesai":"13:00"}
```

Menjalankan tes otomatis:

```
node --test test.js
```

## Cara kerja singkat

1. **Jam diubah menjadi menit** sejak tengah malam (`"09:30"` menjadi `570`), karena membandingkan angka lebih mudah dan aman daripada membandingkan teks jam.
2. **Bentrok.** Dua pemesanan bentrok jika ruangnya sama **dan** `a.mulai < b.selesai` **dan** `b.mulai < a.selesai`. Karena memakai `<` (bukan `<=`), pemesanan yang hanya bersambung (selesai 14:00 dan mulai 14:00) tidak dianggap bentrok. Setiap pasangan diperiksa satu kali.
3. **Slot kosong.** Pemesanan pada ruang yang diminta diurutkan berdasarkan jam mulai. Sebuah penanda (`cursor`) dimulai dari 08:00, lalu digeser:
   - Jika jarak dari `cursor` ke awal pemesanan berikutnya cukup untuk durasi yang diminta, itulah slotnya.
   - Jika tidak, `cursor` digeser ke akhir pemesanan tersebut, dengan `Math.max` supaya `cursor` tidak pernah mundur. Ini yang menangani pemesanan yang saling bentrok atau saling menutupi, misalnya B1 (09:00-10:30) dan B2 (10:00-11:00): `cursor` berakhir di 11:00, bukan 10:30.
   - Setelah semua pemesanan, program memeriksa apakah sisa waktu sampai 17:00 cukup. Jika tidak, program mengembalikan pesan ruangan penuh.

Data tidak harus berurutan, karena program mengurutkan sendiri sebelum mencari slot.

## Skenario uji

Semua skenario memakai data contoh dari soal, kecuali disebutkan lain.

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Deteksi bentrok pada data contoh | `[["B1","B2"]]` |
| 2 | B3 dan B4 yang hanya bersambung (14:00) | Bukan bentrok, hasilnya `[]` |
| 3 | Dua pemesanan pada jam yang sama tetapi ruang berbeda | Bukan bentrok, hasilnya `[]` |
| 4 | Ruang A, durasi 120 menit | `{ "mulai": "11:00", "selesai": "13:00" }` |
| 5 | Ruang A, durasi 60 menit | `{ "mulai": "08:00", "selesai": "09:00" }` (celah paling awal) |
| 6 | Ruang A, durasi 150 menit | Pesan ruangan A penuh (celah terbesar hanya 120 menit) |
| 7 | Ruang C yang belum punya pemesanan, durasi 90 menit | `{ "mulai": "08:00", "selesai": "09:30" }` |
| 8 | Data dalam urutan acak | Hasil sama dengan data yang berurutan |
| 9 | Pemesanan panjang 08:00-12:00 menutupi pemesanan 09:00-10:00, ruang A, durasi 60 menit | `{ "mulai": "12:00", "selesai": "13:00" }` |
| 10 | Ruang A terisi penuh 08:00-17:00, durasi 30 menit | Pesan ruangan A penuh |
| 11 | Jam tidak valid (`25:00`), jam mulai lebih akhir dari jam selesai, atau durasi 0 | Program menolak dengan pesan error |

## Asumsi

- Jam operasional adalah 08:00-17:00, dan durasi berupa bilangan bulat positif dalam menit.
- Pemesanan dengan jam mulai sama atau lebih akhir dari jam selesai, atau dengan format jam yang salah (harus `HH:MM`), dianggap input tidak valid dan ditolak dengan pesan error.
- Ruang yang belum punya pemesanan dianggap kosong seharian.
- Pemesanan yang melewati jam operasional tidak dipotong. Perhitungan tetap berjalan, dan slot kosong hanya dicari di dalam 08:00-17:00.
- Pasangan bentrok ditampilkan sesuai urutan data input.
- Pemesanan yang bentrok tetap dihitung sebagai waktu terpakai saat mencari slot kosong.
