const test = require("node:test");
const assert = require("node:assert");
const { cariBentrok, cariSlotKosong } = require("./jadwal");

const contoh = [
  { id: "B1", ruang: "A", mulai: "09:00", selesai: "10:30" },
  { id: "B2", ruang: "A", mulai: "10:00", selesai: "11:00" },
  { id: "B3", ruang: "A", mulai: "13:00", selesai: "14:00" },
  { id: "B4", ruang: "A", mulai: "14:00", selesai: "15:00" },
  { id: "B5", ruang: "B", mulai: "08:00", selesai: "09:00" },
];

test("bentrok: contoh soal", () => {
  assert.deepStrictEqual(cariBentrok(contoh), [["B1", "B2"]]);
});

test("bentrok: bersambung (B3-B4) bukan bentrok", () => {
  assert.deepStrictEqual(cariBentrok(contoh.slice(2, 4)), []);
});

test("bentrok: ruang berbeda tidak bentrok walau jam sama", () => {
  const d = [
    { id: "X1", ruang: "A", mulai: "09:00", selesai: "10:00" },
    { id: "X2", ruang: "B", mulai: "09:00", selesai: "10:00" },
  ];
  assert.deepStrictEqual(cariBentrok(d), []);
});

test("bentrok: data tidak berurutan tetap terdeteksi", () => {
  const acak = [contoh[3], contoh[1], contoh[4], contoh[0], contoh[2]];
  assert.deepStrictEqual(cariBentrok(acak), [["B2", "B1"]]);
});

test("slot: ruang A 120 menit -> 11:00-13:00 (contoh soal)", () => {
  assert.deepStrictEqual(cariSlotKosong(contoh, "A", 120), { mulai: "11:00", selesai: "13:00" });
});

test("slot: ruang A 60 menit -> 08:00-09:00 (celah paling awal)", () => {
  assert.deepStrictEqual(cariSlotKosong(contoh, "A", 60), { mulai: "08:00", selesai: "09:00" });
});

test("slot: ruang A 150 menit -> tidak ada celah cukup -> penuh", () => {
  assert.ok(cariSlotKosong(contoh, "A", 150).pesan.includes("penuh"));
});

test("slot: ruang tanpa booking -> mulai 08:00", () => {
  assert.deepStrictEqual(cariSlotKosong(contoh, "C", 90), { mulai: "08:00", selesai: "09:30" });
});

test("slot: data tidak berurutan hasilnya sama", () => {
  const acak = [contoh[3], contoh[1], contoh[4], contoh[0], contoh[2]];
  assert.deepStrictEqual(cariSlotKosong(acak, "A", 120), { mulai: "11:00", selesai: "13:00" });
});

test("slot: booking panjang menutupi booking pendek (tumpang tindih)", () => {
  const d = [
    { id: "P", ruang: "A", mulai: "08:00", selesai: "12:00" },
    { id: "Q", ruang: "A", mulai: "09:00", selesai: "10:00" },
  ];
  assert.deepStrictEqual(cariSlotKosong(d, "A", 60), { mulai: "12:00", selesai: "13:00" });
});

test("slot: ruang terisi seharian -> penuh", () => {
  const d = [{ id: "F", ruang: "A", mulai: "08:00", selesai: "17:00" }];
  assert.ok(cariSlotKosong(d, "A", 30).pesan.includes("penuh"));
});

test("error: jam tidak valid dan mulai >= selesai", () => {
  assert.throws(() => cariBentrok([{ id: "Z", ruang: "A", mulai: "25:00", selesai: "26:00" }]));
  assert.throws(() => cariBentrok([{ id: "Z", ruang: "A", mulai: "10:00", selesai: "09:00" }]));
  assert.throws(() => cariSlotKosong(contoh, "A", 0));
});
