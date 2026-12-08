const test = require("node:test");
const assert = require("node:assert");
const {
  DATA_AWAL, MAKS_JUMLAH, formatRupiah, hitungRincian, buatPetunjuk,
  ubahJumlah, hapusBarang, bacaKeranjang, inisial,
} = require("./script");

const barang = (harga, jumlah, id = 1) => ({ id, nama: "X", harga, jumlah });

test("contoh soal: keranjang awal -> subtotal 400.000, diskon 40.000, gratis ongkir, total 360.000", () => {
  assert.deepStrictEqual(hitungRincian(DATA_AWAL), { subtotal: 400000, diskon: 40000, ongkir: 0, total: 360000 });
});

test("contoh soal: hanya tersisa 1 Topi -> subtotal 50.000, diskon 0, ongkir 20.000, total 70.000", () => {
  const topi = DATA_AWAL.filter((b) => b.nama === "Topi");
  assert.deepStrictEqual(hitungRincian(topi), { subtotal: 50000, diskon: 0, ongkir: 20000, total: 70000 });
});

test("batas diskon: 299.999 tanpa diskon, 300.000 dapat diskon 10%", () => {
  assert.strictEqual(hitungRincian([barang(299999, 1)]).diskon, 0);
  const r = hitungRincian([barang(300000, 1)]);
  assert.strictEqual(r.diskon, 30000);
  assert.strictEqual(r.total, 270000); // 300.000 - 30.000, setelah diskon masih >= 250.000 -> gratis ongkir
  assert.strictEqual(r.ongkir, 0);
});

test("batas gratis ongkir: 249.999 bayar ongkir, 250.000 gratis", () => {
  assert.strictEqual(hitungRincian([barang(249999, 1)]).ongkir, 20000);
  assert.strictEqual(hitungRincian([barang(250000, 1)]).ongkir, 0);
});

test("ongkir dinilai dari total SETELAH diskon, bukan sebelum", () => {
  // Dengan diskon 10%, subtotal 300.000 menjadi 270.000 (masih >= 250.000). Tidak ada kasus di mana
  // diskon membuat total jatuh di bawah 250.000, karena diskon baru berlaku mulai 300.000.
  for (const sub of [300000, 305000, 400000, 1000000]) {
    assert.strictEqual(hitungRincian([barang(sub, 1)]).ongkir, 0, "subtotal " + sub);
  }
});

test("rumus total = subtotal - diskon + ongkir", () => {
  for (const sub of [0, 1, 50000, 249999, 250000, 299999, 300000, 123457, 999999]) {
    const r = hitungRincian([barang(sub, 1)]);
    assert.strictEqual(r.total, r.subtotal - r.diskon + r.ongkir, "subtotal " + sub);
  }
});

test("diskon dibulatkan ke bilangan bulat", () => {
  const r = hitungRincian([barang(300005, 1)]); // 10% = 30000,5
  assert.ok(Number.isInteger(r.diskon));
  assert.ok(Number.isInteger(r.total));
});

test("keranjang kosong: semua nol (rincian disembunyikan di tampilan)", () => {
  assert.deepStrictEqual(hitungRincian([]), { subtotal: 0, diskon: 0, ongkir: 20000, total: 20000 });
});

test("format rupiah", () => {
  assert.strictEqual(formatRupiah(0), "Rp 0");
  assert.strictEqual(formatRupiah(20000), "Rp 20.000");
  assert.strictEqual(formatRupiah(360000), "Rp 360.000");
  assert.strictEqual(formatRupiah(1234567), "Rp 1.234.567");
});

test("ubahJumlah: tambah, kurang, minimal 1, maksimal, tidak mengubah array asli", () => {
  const awal = [{ id: 1, nama: "A", harga: 10, jumlah: 2 }, { id: 2, nama: "B", harga: 10, jumlah: 1 }];
  assert.strictEqual(ubahJumlah(awal, 1, +1)[0].jumlah, 3);
  assert.strictEqual(ubahJumlah(awal, 1, -1)[0].jumlah, 1);
  assert.strictEqual(ubahJumlah(awal, 2, -1)[1].jumlah, 1); // tidak pernah di bawah 1
  const penuh = [{ id: 1, nama: "A", harga: 10, jumlah: MAKS_JUMLAH }];
  assert.strictEqual(ubahJumlah(penuh, 1, +1)[0].jumlah, MAKS_JUMLAH);
  assert.strictEqual(awal[0].jumlah, 2); // array asli utuh
  assert.strictEqual(ubahJumlah(awal, 1, +1)[1].jumlah, 1); // barang lain tidak berubah
});

test("hapusBarang: hanya menghapus id yang dipilih", () => {
  assert.deepStrictEqual(hapusBarang(DATA_AWAL, 2).map((b) => b.id), [1, 3]);
  assert.strictEqual(hapusBarang(DATA_AWAL, 99).length, 3);
});

test("bacaKeranjang: data valid dibaca, termasuk keranjang kosong", () => {
  assert.deepStrictEqual(bacaKeranjang(JSON.stringify(DATA_AWAL)), DATA_AWAL);
  assert.deepStrictEqual(bacaKeranjang("[]"), []);
});

test("bacaKeranjang: data rusak menghasilkan null (bukan error)", () => {
  for (const teks of [null, undefined, "", "bukan json", "{}", "123", '"teks"',
    '[{"id":1,"nama":"A","harga":10}]',                       // tanpa jumlah
    '[{"id":1,"nama":"A","harga":10,"jumlah":0}]',            // jumlah 0
    '[{"id":1,"nama":"A","harga":10,"jumlah":-1}]',           // jumlah negatif
    '[{"id":1,"nama":"A","harga":10,"jumlah":1.5}]',          // desimal
    '[{"id":1,"nama":"A","harga":10,"jumlah":"2"}]',          // teks
    '[{"id":1,"nama":"A","harga":-5,"jumlah":1}]',            // harga negatif
    '[{"id":1,"nama":"","harga":10,"jumlah":1}]',             // nama kosong
    `[{"id":1,"nama":"A","harga":10,"jumlah":${MAKS_JUMLAH + 1}}]`,
    "[null]"]) {
    assert.strictEqual(bacaKeranjang(teks), null, String(teks));
  }
});

test("petunjuk: kekurangan belanja untuk gratis ongkir atau diskon", () => {
  assert.strictEqual(buatPetunjuk(hitungRincian([barang(50000, 1)])), "Belanja Rp 200.000 lagi untuk gratis ongkir.");
  assert.strictEqual(buatPetunjuk(hitungRincian([barang(260000, 1)])), "Belanja Rp 40.000 lagi untuk diskon 10%.");
  assert.strictEqual(buatPetunjuk(hitungRincian(DATA_AWAL)), ""); // sudah dapat keduanya
});

test("inisial", () => {
  assert.strictEqual(inisial("Kaos Polos"), "KP");
  assert.strictEqual(inisial("Topi"), "T");
});