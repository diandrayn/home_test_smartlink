# Rekap Log Server

Program untuk membaca file log akses server dan menampilkan ringkasan kondisi server dalam format JSON.

Ringkasan yang ditampilkan:
- Jumlah baris valid dan tidak valid
- Jumlah request per kelompok status (2xx, 4xx, 5xx)
- Tiga endpoint dengan rata-rata durasi paling lambat
- Jam tersibuk (rentang jam dengan request terbanyak)

## Format log

Setiap baris yang valid memiliki format (dipisahkan spasi):

```
<tanggal> <jam> <METHOD> <endpoint> <status_code> <durasi>ms
```

Contoh:

```
2026-07-06 08:01:12 GET /api/users 200 120ms
```

## Cara menjalankan

Syarat: sudah terpasang [Node.js](https://nodejs.org).

Nama file log diberikan sebagai argumen:

```
node index.js <nama_file_log>
```

Contoh dengan file `log.txt` yang ada di folder ini:

```
node index.js log.txt
```

Jika dijalankan dari folder utama repository:

```
node backend\01-rekap-log-server\index.js backend\01-rekap-log-server\log.txt
```

Jika nama file tidak diberikan atau file tidak ditemukan, program menampilkan pesan dan berhenti.

## Contoh output

```json
{
  "baris_valid": 8,
  "baris_tidak_valid": 1,
  "status": {
    "2xx": 5,
    "4xx": 2,
    "5xx": 1
  },
  "endpoint_terlambat": [
    { "endpoint": "/api/users", "rata_rata_ms": 393.33 },
    { "endpoint": "/api/login", "rata_rata_ms": 270 },
    { "endpoint": "/api/products", "rata_rata_ms": 75 }
  ],
  "jam_tersibuk": {
    "rentang": "08:00-08:59",
    "jumlah_request": 4
  }
}
```

## Cara kerja singkat

1. Program membaca file baris demi baris.
2. Setiap baris diperiksa: harus terdiri dari 6 bagian dan formatnya benar (tanggal, jam, method huruf besar, endpoint diawali `/`, status 3 digit, durasi berakhiran `ms`).
3. Baris yang tidak sesuai dihitung sebagai tidak valid dan dilewati, sehingga program tidak berhenti atau error.
4. Baris yang valid dicatat ke penghitung: kelompok status, total dan jumlah durasi per endpoint, serta jumlah request per jam.
5. Setelah semua baris dibaca, program menghitung rata-rata, mengurutkan, mencari jam tersibuk, lalu mencetak hasil.

Karena data hanya dijumlahkan ke penghitung, urutan baris di file tidak berpengaruh pada hasil.

## Asumsi

- Baris kosong diabaikan dan tidak dihitung sebagai baris tidak valid.
- Baris dianggap tidak valid jika jumlah bagiannya bukan 6 atau ada bagian yang formatnya salah (misalnya status bukan 3 digit, durasi tanpa `ms`, atau jam di luar 00:00:00-23:59:59).
- Status selain 2xx, 4xx, dan 5xx (misalnya 3xx) tetap dihitung sebagai baris valid, tetapi tidak dimasukkan ke kelompok status.
- Jika dua jam memiliki jumlah request yang sama, dipilih jam yang lebih awal.
- Rata-rata durasi dibulatkan ke 2 angka di belakang koma.
- Jam tersibuk dihitung dari jam pada waktu log saja, tanpa memperhatikan tanggal (data contoh hanya mencakup satu hari).
- Jika endpoint yang ada kurang dari 3, yang ditampilkan hanya yang tersedia.
