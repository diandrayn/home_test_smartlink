const fs = require("fs");
const { bersihkanData } = require("./pembersih");

// Pemakaian: node index.js <file_input.csv> [file_output.json]
const fileInput = process.argv[2];
const fileOutput = process.argv[3];

if (!fileInput) {
  console.error("Cara pakai: node index.js <file_input.csv> [file_output.json]");
  process.exit(1);
}

let teks;
try {
  teks = fs.readFileSync(fileInput, "utf-8");
} catch (err) {
  console.error(`File tidak bisa dibaca: ${fileInput}`);
  process.exit(1);
}

try {
  const json = JSON.stringify(bersihkanData(teks), null, 2);
  console.log(json);
  if (fileOutput) {
    fs.writeFileSync(fileOutput, json, "utf-8");
    console.log(`\nHasil juga disimpan di: ${fileOutput}`);
  }
} catch (err) {
  console.error("Error:", err.message);
  process.exit(1);
}