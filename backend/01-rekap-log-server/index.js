const fs = require("fs");

// ---------- 1. Ambil nama file dari argumen ----------
const namaFile = process.argv[2];
if (!namaFile) {
  console.error("Cara pakai: node index.js <nama_file_log>");
  process.exit(1);
}

let isi;
try {
  isi = fs.readFileSync(namaFile, "utf-8");
} catch (err) {
  console.error(`File tidak bisa dibaca: ${namaFile}`);
  process.exit(1);
}

// ---------- 2. Parsing satu baris ----------
// Mengembalikan objek data kalau valid, atau null kalau baris rusak.
function parseBaris(baris) {
  const bagian = baris.trim().split(/\s+/);
  if (bagian.length !== 6) return null;

  const [tanggal, jam, method, endpoint, statusStr, durasiStr] = bagian;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return null;

  const mJam = /^(\d{2}):(\d{2}):(\d{2})$/.exec(jam);
  if (!mJam || Number(mJam[1]) > 23 || Number(mJam[2]) > 59 || Number(mJam[3]) > 59) return null;

  if (!/^[A-Z]+$/.test(method)) return null;
  if (!endpoint.startsWith("/")) return null;
  if (!/^\d{3}$/.test(statusStr)) return null;

  const mDurasi = /^(\d+)ms$/.exec(durasiStr);
  if (!mDurasi) return null;

  return {
    jam: Number(mJam[1]),
    endpoint,
    status: Number(statusStr),
    durasi: Number(mDurasi[1]),
  };
}

// ---------- 3. Satu kali lewat data, isi semua penghitung ----------
let barisValid = 0;
let barisTidakValid = 0;
const status = { "2xx": 0, "4xx": 0, "5xx": 0 };
const perEndpoint = new Map(); // endpoint -> { total, jumlah }
const perJam = new Map();      // jam (0-23) -> jumlah request

for (const baris of isi.split(/\r?\n/)) {
  if (baris.trim() === "") continue; // baris kosong diabaikan

  const data = parseBaris(baris);
  if (data === null) {
    barisTidakValid++;
    continue;
  }
  barisValid++;

  const kelompok = Math.floor(data.status / 100) + "xx";
  if (kelompok in status) status[kelompok]++;

  const e = perEndpoint.get(data.endpoint) || { total: 0, jumlah: 0 };
  e.total += data.durasi;
  e.jumlah++;
  perEndpoint.set(data.endpoint, e);

  perJam.set(data.jam, (perJam.get(data.jam) || 0) + 1);
}

//hitung hasil akhir
const endpointTerlambat = [...perEndpoint.entries()]
  .map(([endpoint, e]) => ({
    endpoint,
    rata_rata_ms: Math.round((e.total / e.jumlah) * 100) / 100,
  }))
  .sort((a, b) => b.rata_rata_ms - a.rata_rata_ms)
  .slice(0, 3);

let jamTersibuk = null;
for (const [jam, jumlah] of perJam) {
  if (jamTersibuk === null || jumlah > jamTersibuk.jumlah || (jumlah === jamTersibuk.jumlah && jam < jamTersibuk.jam)) {
    jamTersibuk = { jam, jumlah };
  }
}
const pad = (n) => String(n).padStart(2, "0");

const hasil = {
  baris_valid: barisValid,
  baris_tidak_valid: barisTidakValid,
  status,
  endpoint_terlambat: endpointTerlambat,
  jam_tersibuk: jamTersibuk && {
    rentang: `${pad(jamTersibuk.jam)}:00-${pad(jamTersibuk.jam)}:59`,
    jumlah_request: jamTersibuk.jumlah,
  },
};

console.log(JSON.stringify(hasil, null, 2));