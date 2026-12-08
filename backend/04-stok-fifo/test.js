const test = require("node:test");
const assert = require("node:assert");
const { parseTransaksi, prosesTransaksi, formatLaporan, rupiah } = require("./stok");

const csvContoh = `barang,tipe,jumlah,harga
Kopi,MASUK,10,5000
Kopi,MASUK,5,6000
Kopi,KELUAR,12,
Kopi,MASUK,8,7000
Kopi,KELUAR,9,
Kopi,KELUAR,5,
`;

const hitung = (csv) => prosesTransaksi(parseTransaksi(csv));

test("contoh soal: HPP, penolakan, total HPP, dan sisa stok", () => {
  const k = hitung(csvContoh).Kopi;
  const keluar = k.riwayat.filter((r) => r.tipe === "KELUAR");
  assert.strictEqual(keluar[0].hpp, 62000);
  assert.deepStrictEqual(keluar[0].rincian, [{ unit: 10, harga: 5000 }, { unit: 2, harga: 6000 }]);
  assert.strictEqual(keluar[1].hpp, 60000);
  assert.deepStrictEqual(keluar[1].rincian, [{ unit: 3, harga: 6000 }, { unit: 6, harga: 7000 }]);
  assert.strictEqual(keluar[2].ditolak, true);
  assert.strictEqual(keluar[2].alasan, "stok tersedia hanya 2 unit");
  assert.strictEqual(k.totalHpp, 122000);
  assert.deepStrictEqual(k.sisaStok, [{ unit: 2, harga: 7000, nilai: 14000 }]);
});

test("contoh soal: laporan teks sama dengan output di soal", () => {
  assert.strictEqual(
    formatLaporan(hitung(csvContoh)),
    [
      "Transaksi 3 (KELUAR 12): HPP = 62.000   (10 x 5.000 + 2 x 6.000)",
      "Transaksi 5 (KELUAR 9) : HPP = 60.000   (3 x 6.000 + 6 x 7.000)",
      "Transaksi 6 (KELUAR 5) : DITOLAK, stok tersedia hanya 2 unit",
      "Total HPP   : 122.000",
      "Sisa stok   : 2 unit (2 x 7.000 = 14.000)",
    ].join("\n")
  );
});

test("penolakan tidak mengubah stok (transaksi berikutnya tetap benar)", () => {
  const csv = `barang,tipe,jumlah,harga
A,MASUK,5,1000
A,KELUAR,6,
A,KELUAR,5,`;
  const a = hitung(csv).A;
  assert.strictEqual(a.riwayat[1].ditolak, true);
  assert.strictEqual(a.riwayat[2].hpp, 5000); // stok masih utuh 5 unit
  assert.deepStrictEqual(a.sisaStok, []);
});

test("keluar tepat sebesar stok -> stok habis", () => {
  const a = hitung("barang,tipe,jumlah,harga\nA,MASUK,3,100\nA,KELUAR,3,").A;
  assert.strictEqual(a.totalHpp, 300);
  assert.deepStrictEqual(a.sisaStok, []);
});

test("lebih dari satu jenis barang: stok terpisah", () => {
  const csv = `barang,tipe,jumlah,harga
Kopi,MASUK,10,5000
Gula,MASUK,20,12000
Kopi,MASUK,5,6000
Gula,KELUAR,15,
Kopi,KELUAR,12,
Gula,KELUAR,10,
Teh,KELUAR,1,`;
  const h = hitung(csv);
  assert.strictEqual(h.Gula.riwayat[1].hpp, 180000);
  assert.strictEqual(h.Kopi.totalHpp, 62000);
  assert.strictEqual(h.Gula.riwayat[2].ditolak, true);
  assert.strictEqual(h.Gula.riwayat[2].alasan, "stok tersedia hanya 5 unit");
  assert.strictEqual(h.Teh.riwayat[0].alasan, "stok tersedia hanya 0 unit");
});

test("input tidak valid ditolak dengan pesan, program tidak crash", () => {
  const csv = `barang,tipe,jumlah,harga
A,MASUK,0,100
A,MASUK,-5,100
A,MASUK,2.5,100
A,MASUK,5,
A,JUAL,1,
,MASUK,1,100
A,MASUK,abc,100`;
  const h = hitung(csv);
  const semuaDitolak = Object.values(h).every((b) => b.riwayat.every((r) => r.ditolak));
  assert.ok(semuaDitolak);
  assert.deepStrictEqual(h.A.sisaStok, []);
});

test("harga beli 0 diperbolehkan", () => {
  const a = hitung("barang,tipe,jumlah,harga\nA,MASUK,2,0\nA,KELUAR,2,").A;
  assert.strictEqual(a.totalHpp, 0);
});

test("format rupiah", () => {
  assert.strictEqual(rupiah(0), "0");
  assert.strictEqual(rupiah(999), "999");
  assert.strictEqual(rupiah(1000), "1.000");
  assert.strictEqual(rupiah(1234567), "1.234.567");
});

test("error: header kurang atau file kosong", () => {
  assert.throws(() => parseTransaksi(""));
  assert.throws(() => parseTransaksi("barang,tipe,jumlah\nA,MASUK,1"));
});