const test = require("node:test");
const assert = require("node:assert");
const {
  validasiNama, validasiEmail, validasiTelepon, validasiKota, validasiKodePos,
  validasiLangkah, validasiSemua, buatPayload,
} = require("./script");

const ok = (s) => assert.strictEqual(s, "");
const salah = (s, potongan) => {
  assert.notStrictEqual(s, "", "seharusnya ada pesan error");
  if (potongan) assert.ok(s.includes(potongan), `pesan "${s}" seharusnya memuat "${potongan}"`);
};

test("nama: wajib, minimal 3 karakter (spasi di tepi tidak dihitung)", () => {
  salah(validasiNama(""), "wajib");
  salah(validasiNama("   "), "wajib");
  salah(validasiNama("Bu"), "minimal 3");
  salah(validasiNama("  Bu  "), "minimal 3");
  ok(validasiNama("Bud"));
  ok(validasiNama("Budi Santoso"));
  ok(validasiNama("  Budi  "));
});

test("nama: karakter non-latin dihitung per karakter", () => {
  salah(validasiNama("李明"), "minimal 3");
  ok(validasiNama("李明明"));
});

test("email: wajib dan format valid", () => {
  salah(validasiEmail(""), "wajib");
  for (const e of ["budi", "budi@", "@mail.com", "budi@mail", "budi@mail.", "budi@.com", "bu di@mail.com", "budi@@mail.com", "budi@mail.c", "budi@mail..com"]) {
    salah(validasiEmail(e), "tidak valid");
  }
  for (const e of ["budi@mail.com", "budi.s@mail.co.id", "budi+tes@sub.mail.com", "  budi@mail.com "]) ok(validasiEmail(e));
});

test("telepon: batas 10 dan 13 digit, awalan 08, hanya angka", () => {
  salah(validasiTelepon(""), "wajib");
  salah(validasiTelepon("081234567"), "10-13");     // 9 digit
  ok(validasiTelepon("0812345678"));                // 10 digit
  ok(validasiTelepon("081234567890"));              // 12 digit (contoh soal)
  ok(validasiTelepon("0812345678901"));             // 13 digit
  salah(validasiTelepon("08123456789012"), "10-13"); // 14 digit
});

test("telepon: aturan awalan dan karakter", () => {
  salah(validasiTelepon("628123456789"), "diawali 08");
  salah(validasiTelepon("0712345678"), "diawali 08");
  salah(validasiTelepon("0812 3456 7890"), "hanya boleh berisi angka");
  salah(validasiTelepon("0812-3456-7890"), "hanya boleh berisi angka");
  salah(validasiTelepon("+628123456789"), "hanya boleh berisi angka");
  salah(validasiTelepon("08123abc456"), "hanya boleh berisi angka");
  salah(validasiTelepon("٠٨١٢٣٤٥٦٧٨٩٠"), "hanya boleh berisi angka"); // angka Arab bukan 0-9
});

test("kota: wajib", () => {
  salah(validasiKota(""), "wajib");
  salah(validasiKota("   "), "wajib");
  ok(validasiKota("Malang"));
});

test("kode pos: tepat 5 digit angka", () => {
  salah(validasiKodePos(""), "wajib");
  salah(validasiKodePos("6514"), "tepat 5");
  salah(validasiKodePos("651455"), "tepat 5");
  salah(validasiKodePos("6514a"), "hanya boleh berisi angka");
  salah(validasiKodePos("65 145"), "hanya boleh berisi angka");
  ok(validasiKodePos("65145"));
  ok(validasiKodePos("00123"));
});

test("validasiLangkah: mengembalikan semua error pada langkah itu", () => {
  assert.deepStrictEqual(Object.keys(validasiLangkah(1, { nama: "", email: "x", telepon: "1", kota: "", kode_pos: "" })), ["nama", "email", "telepon"]);
  assert.deepStrictEqual(Object.keys(validasiLangkah(2, { nama: "", email: "", telepon: "", kota: "", kode_pos: "1" })), ["kota", "kode_pos"]);
  assert.deepStrictEqual(validasiLangkah(1, { nama: "Budi", email: "b@mail.com", telepon: "081234567890" }), {});
});

test("validasiSemua: temukan langkah pertama yang bermasalah", () => {
  const bagus = { nama: "Budi Santoso", email: "budi@mail.com", telepon: "081234567890", kota: "Malang", kode_pos: "65145" };
  assert.strictEqual(validasiSemua(bagus), null);
  assert.strictEqual(validasiSemua({ ...bagus, kode_pos: "1" }).langkah, 2);
  assert.strictEqual(validasiSemua({ ...bagus, nama: "B", kode_pos: "1" }).langkah, 1);
});

test("buatPayload: sama persis dengan contoh di soal", () => {
  assert.deepStrictEqual(
    buatPayload({ nama: " Budi Santoso ", email: "budi@mail.com", telepon: "081234567890", kota: "Malang ", kode_pos: "65145" }),
    { nama: "Budi Santoso", email: "budi@mail.com", telepon: "081234567890", kota: "Malang", kode_pos: "65145" }
  );
});