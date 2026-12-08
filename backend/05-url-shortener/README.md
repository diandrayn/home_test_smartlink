# Mini URL Shortener API

Layanan pemendek link berbentuk REST API. Pengguna mengirim link panjang, lalu mendapat kode pendek (6 karakter) yang bisa dipakai untuk membuka link aslinya. Link bisa diberi batas waktu (kadaluarsa) dan batas jumlah klik.

Dibuat hanya dengan modul bawaan Node.js (`http` dan `crypto`), jadi **tidak perlu instalasi apa pun** (tanpa `npm install`).

## Struktur file

| File | Isi |
|---|---|
| `app.js` | Seluruh logika API (validasi, penyimpanan, router) |
| `server.js` | Menyalakan server |
| `test.js` | Tes otomatis |

## Cara menjalankan

Syarat: sudah terpasang [Node.js](https://nodejs.org) (versi 18 atau lebih baru).

Masuk ke folder ini, lalu jalankan server:

```
node server.js
```

Server berjalan di `http://localhost:3000`. Biarkan terminal tetap terbuka, dan tekan `Ctrl + C` untuk berhenti.

Port bisa diganti lewat variabel `PORT`:

```
# Windows (cmd)
set PORT=4000
node server.js

# Windows (PowerShell)
$env:PORT=4000
node server.js

# Linux / macOS
PORT=4000 node server.js
```

Menjalankan tes otomatis (server dinyalakan sendiri oleh tes):

```
node --test test.js
```

## Endpoint

### 1. `POST /shorten` : membuat link pendek

Request body (JSON):

| Field | Wajib | Aturan |
|---|---|---|
| `url` | ya | Teks, diawali `http://` atau `https://`, tanpa spasi, maksimal 2048 karakter |
| `kadaluarsa_menit` | tidak | Angka lebih dari 0 |
| `maks_klik` | tidak | Bilangan bulat lebih dari 0 |

Response sukses, `201 Created`:

```json
{ "kode": "aB3xY9", "url_asli": "https://contoh.com/artikel/panjang-sekali" }
```

### 2. `GET /{kode}` : membuka link pendek

Response sukses: `302` dengan header `Location` berisi URL asli.

### 3. `GET /{kode}/stats` : melihat statistik

```json
{ "kode": "aB3xY9", "jumlah_klik": 12, "dibuat_pada": "2026-07-06T08:00:00" }
```

`dibuat_pada` memakai waktu UTC.

### Kode status

| Status | Kapan |
|---|---|
| `201` | Link berhasil dibuat |
| `302` | Redirect berhasil |
| `200` | Statistik berhasil ditampilkan |
| `400` | Body bukan JSON yang valid, URL tidak valid, atau opsi (`kadaluarsa_menit`, `maks_klik`) tidak valid. Pesan error dijelaskan di field `error` |
| `404` | Kode tidak ditemukan, atau endpoint tidak dikenal |
| `405` | Metode HTTP salah (misalnya `GET /shorten`) |
| `410` | Link sudah kadaluarsa atau sudah mencapai batas `maks_klik`. Tidak ada redirect |
| `413` | Body request lebih dari 100 KB |
| `500` | Kesalahan tak terduga pada server |

## Contoh curl

Buka **terminal kedua**, karena terminal pertama dipakai server.

> **Catatan untuk Windows:** tulis `curl.exe`, bukan `curl`. Di PowerShell, `curl` adalah alias untuk perintah lain. Di Linux/macOS, pakai `curl` seperti biasa dan tanda kutip tunggal untuk body (contoh di bawah memakai gaya Windows, yaitu tanda kutip ganda dengan `\"`).

**1. Buat link pendek** (`-i` untuk menampilkan status HTTP):

```
curl.exe -i -X POST http://localhost:3000/shorten -H "Content-Type: application/json" -d "{\"url\":\"https://contoh.com/artikel/panjang-sekali\"}"
```

Dengan opsi kadaluarsa dan batas klik:

```
curl.exe -i -X POST http://localhost:3000/shorten -H "Content-Type: application/json" -d "{\"url\":\"https://contoh.com\",\"kadaluarsa_menit\":60,\"maks_klik\":2}"
```

Hasil: `201 Created` dengan `{"kode":"...","url_asli":"..."}`. Salin kodenya. Pada contoh di bawah, kode itu ditulis sebagai `KODE`.

**2. Buka link pendek** (`-i` supaya status 302 dan header `Location` terlihat. Redirect tidak diikuti otomatis):

```
curl.exe -i http://localhost:3000/KODE
```

**3. Lihat statistik:**

```
curl.exe http://localhost:3000/KODE/stats
```

### Skenario error yang bisa dicoba

| Perintah / langkah | Hasil yang diharapkan |
|---|---|
| `curl.exe -i -X POST http://localhost:3000/shorten -H "Content-Type: application/json" -d "{\"url\":\"contoh.com\"}"` | `400`, pesan "URL tidak valid: harus diawali http:// atau https://" |
| `curl.exe -i http://localhost:3000/zzzzzz` | `404`, pesan "Kode tidak ditemukan" |
| Buat link dengan `maks_klik: 2`, lalu buka `KODE` 3 kali | Klik 1 dan 2 mendapat `302`, klik ke-3 mendapat `410` |
| Buat link dengan `kadaluarsa_menit: 1`, tunggu 1 menit, lalu buka | `410`, pesan "Link sudah kadaluarsa" |
| `curl.exe -i http://localhost:3000/shorten` | `405`, harus memakai POST |

## Cara kerja singkat

1. **Penyimpanan di memori.** Satu `Map` dari kode ke data link (URL, waktu dibuat, batas kadaluarsa, batas klik, jumlah klik).
2. **Kode unik.** Dibuat acak 6 karakter dari 62 huruf dan angka memakai `crypto.randomInt`. Jika kode sudah ada di `Map`, pembuatan diulang sampai ketemu kode yang belum dipakai.
3. **Validasi di `POST /shorten`**, dari yang paling dasar: body harus JSON objek yang valid, lalu URL diawali `http(s)://` dan tidak berisi spasi, lalu `kadaluarsa_menit` angka lebih dari 0, lalu `maks_klik` bilangan bulat lebih dari 0. Setiap kegagalan menghasilkan `400` dengan pesan yang jelas.
4. **Urutan pengecekan di `GET /{kode}`:** kode tidak ada menghasilkan `404`. Jika link kadaluarsa atau klik sudah mencapai batas, hasilnya `410`. Selain itu, jumlah klik ditambah satu lalu redirect `302`. Klik hanya bertambah saat redirect berhasil.
5. **Router sederhana.** Pola `^/([A-Za-z0-9]{6})(/stats)?$` menangkap kode dan statistik sekaligus. Hanya path dengan 6 karakter yang dianggap kode, jadi `/shorten` (7 karakter) tidak bentrok.
6. **Waktu bisa disuntik** (`now`), supaya tes kadaluarsa tidak perlu menunggu sungguhan. Tes cukup memajukan jam palsu.

## Asumsi

- Data disimpan di memori dan **hilang saat server dihentikan**. Soal membolehkan penyimpanan bebas.
- `dibuat_pada` memakai waktu **UTC** dengan format `2026-07-06T08:00:00`, sesuai contoh di soal.
- Link dengan `maks_klik` bernilai `N` bisa dibuka tepat `N` kali. Percobaan ke-`N+1` mendapat `410`.
- Link kadaluarsa tepat saat waktu kadaluarsa tercapai.
- Statistik tetap bisa dilihat setelah link kadaluarsa atau habis klik. Jika kodenya tidak ada, hasilnya `404`.
- `kadaluarsa_menit` dan `maks_klik` bersifat opsional, tetapi jika dikirim harus berupa angka yang valid (lebih dari 0). Jika tidak, hasilnya `400`.
- URL yang sama dikirim dua kali menghasilkan dua kode yang berbeda.
- Metode HTTP yang salah menghasilkan `405`, dan path yang tidak dikenal menghasilkan `404`. Kode yang bukan 6 karakter huruf/angka dianggap tidak ditemukan.
- Tanpa autentikasi dan tanpa antarmuka, sesuai soal.

## Skenario uji

| # | Skenario | Hasil yang diharapkan |
|---|---|---|
| 1 | Buat link dengan URL valid | `201`, kode 6 huruf/angka, `url_asli` sama dengan yang dikirim |
| 2 | URL tidak valid (`contoh.com`, `ftp://...`, `javascript:...`, `http://`, ada spasi, kosong, bukan teks), tanpa field `url`, body bukan JSON, body kosong, body bukan objek | `400` dengan pesan error |
| 3 | `kadaluarsa_menit` 0, negatif, atau berupa teks; `maks_klik` 0, desimal, atau berupa teks | `400` |
| 4 | Buka kode yang valid, dua kali | `302` ke URL asli dan jumlah klik menjadi 2 |
| 5 | Kode tidak ada, statistik kode tidak ada, path pendek atau panjang yang aneh | `404` |
| 6 | `maks_klik: 2`, dibuka 3 kali | Klik 1 dan 2 `302`, klik ke-3 `410` tanpa redirect, jumlah klik tetap 2 |
| 7 | `kadaluarsa_menit: 60`, dibuka pada menit ke-59 lalu menit ke-60 | Menit ke-59 `302`, menit ke-60 `410` |
| 8 | Statistik setelah link kadaluarsa | Tetap `200`, format `{ kode, jumlah_klik, dibuat_pada }` |
| 9 | Membuat 2000 link | Tidak ada kode yang kembar |
| 10 | `GET /shorten`, `DELETE /abc123`, dan `GET /` | `405`, `405`, dan `404` |
| 11 | URL dengan karakter non-ASCII (misalnya `café`) | `201`, redirect tetap berjalan, server tidak crash |
| 12 | Fungsi kecil `buatKode` dan `cekUrl` | Kode 6 karakter, URL valid lolos (huruf besar `HTTP://` juga), URL tanpa skema ditolak |
