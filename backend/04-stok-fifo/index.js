const fs = require("fs");
const { parseTransaksi, prosesTransaksi, formatLaporan } = require("./stok");

// Pemakaian: node index.js [file_transaksi.csv]   (default: transaksi.csv)
const fileInput = process.argv[2] || "transaksi.csv";

let teks;
try {
  teks = fs.readFileSync(fileInput, "utf-8");
} catch (err) {
  console.error(`File tidak bisa dibaca: ${fileInput}`);
  process.exit(1);
}

try {
  console.log(formatLaporan(prosesTransaksi(parseTransaksi(teks))));
} catch (err) {
  console.error("Error:", err.message);
  process.exit(1);
}