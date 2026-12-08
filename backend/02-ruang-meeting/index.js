const fs = require("fs");
const { cariBentrok, cariSlotKosong } = require("./jadwal");

// Pemakaian: node index.js [file_data.json] [ruang] [durasi_menit]
const fileData = process.argv[2] || "data.json";
const ruang = process.argv[3] || "A";
const durasi = Number(process.argv[4] || 120);

let data;
try {
  data = JSON.parse(fs.readFileSync(fileData, "utf-8"));
} catch (err) {
  console.error(`Gagal membaca ${fileData}: ${err.message}`);
  process.exit(1);
}

try {
  console.log("Bentrok :", JSON.stringify(cariBentrok(data)));
  console.log(`Slot kosong ruang ${ruang}, ${durasi} menit :`, JSON.stringify(cariSlotKosong(data, ruang, durasi)));
} catch (err) {
  console.error("Error:", err.message);
  process.exit(1);
}