const test = require("node:test");
const assert = require("node:assert");
const { bersihkanData, bersihkanNama, emailValid, bersihkanTelepon, teleponValid } = require("./pembersih");

const csvContoh = `id,nama,email,telepon
1,  budi santoso ,Budi.S@Mail.com,0812-3456-7890
2,SITI AMINAH,siti@mail,+62 857 1111 2222
3,Budi Santoso,budi.s@mail.com,081234567890
4,andi pratama,andi@mail.com,0899
5,dewi lestari,dewi@mail.com,628123456789
`;

test("contoh soal: hasil persis sama dengan output yang diharapkan", () => {
  assert.deepStrictEqual(bersihkanData(csvContoh), {
    data_bersih: [
      { id: 1, nama: "Budi Santoso", email: "budi.s@mail.com", telepon: "6281234567890" },
      { id: 5, nama: "Dewi Lestari", email: "dewi@mail.com", telepon: "628123456789" },
    ],
    data_ditolak: [
      { id: 2, alasan: "email tidak valid" },
      { id: 3, alasan: "email duplikat dengan id 1" },
      { id: 4, alasan: "nomor telepon tidak valid" },
    ],
  });
});

test("nama: spasi berlebih dan huruf acak", () => {
  assert.strictEqual(bersihkanNama("  bUDI   sANTOSO "), "Budi Santoso");
});

test("email: validasi", () => {
  assert.ok(emailValid("a@b.com"));
  assert.ok(!emailValid("a@b"));          // tidak ada titik
  assert.ok(!emailValid("a@@b.com"));     // dua @
  assert.ok(!emailValid("ab.com"));       // tanpa @
  assert.ok(!emailValid("@b.com"));       // bagian lokal kosong
  assert.ok(!emailValid("a@.com"));       // titik di awal domain
  assert.ok(!emailValid("a b@c.com"));    // ada spasi
});

test("telepon: normalisasi dan validasi", () => {
  assert.strictEqual(bersihkanTelepon("0812-3456 7890"), "6281234567890");
  assert.strictEqual(bersihkanTelepon("+62 857 1111 2222"), "6285711112222");
  assert.ok(teleponValid("62812345678"));      // 11 digit (batas bawah)
  assert.ok(teleponValid("62812345678901"));   // 14 digit (batas atas)
  assert.ok(!teleponValid("6281234567"));      // 10 digit
  assert.ok(!teleponValid("628123456789012")); // 15 digit
  assert.ok(!teleponValid("6271234567890"));   // bukan 628
  assert.ok(!teleponValid("62812abc5678"));    // ada huruf
});

test("duplikat: huruf besar/kecil email dianggap sama, hanya yang pertama dipertahankan", () => {
  const csv = "id,nama,email,telepon\n1,A,X@Mail.com,081234567890\n2,B,x@mail.com,081234567891\n3,C,x@MAIL.com,081234567892";
  const h = bersihkanData(csv);
  assert.deepStrictEqual(h.data_bersih.map((d) => d.id), [1]);
  assert.deepStrictEqual(h.data_ditolak, [
    { id: 2, alasan: "email duplikat dengan id 1" },
    { id: 3, alasan: "email duplikat dengan id 1" },
  ]);
});

test("baris yang ditolak tidak mendaftarkan emailnya (email yang sama bisa dipakai baris valid berikutnya)", () => {
  const csv = "id,nama,email,telepon\n1,A,x@mail.com,0899\n2,B,x@mail.com,081234567890";
  const h = bersihkanData(csv);
  assert.deepStrictEqual(h.data_bersih.map((d) => d.id), [2]);
  assert.deepStrictEqual(h.data_ditolak, [{ id: 1, alasan: "nomor telepon tidak valid" }]);
});

test("nama kosong ditolak, data kosong tidak membuat program crash", () => {
  const csv = "id,nama,email,telepon\n1,   ,a@b.com,081234567890\n2,,,";
  const h = bersihkanData(csv);
  assert.strictEqual(h.data_bersih.length, 0);
  assert.deepStrictEqual(h.data_ditolak, [
    { id: 1, alasan: "nama kosong" },
    { id: 2, alasan: "nama kosong" },
  ]);
});

test("CSV: kolom bertukar urutan, kutip, CRLF, dan baris kosong", () => {
  const csv = 'telepon,email,nama,id\r\n081234567890,a@b.com,"Doe, John",7\r\n\r\n';
  const h = bersihkanData(csv);
  assert.deepStrictEqual(h.data_bersih, [{ id: 7, nama: "Doe, John", email: "a@b.com", telepon: "6281234567890" }]);
});

test("error: header kurang atau file kosong", () => {
  assert.throws(() => bersihkanData("id,nama,email\n1,a,b@c.com"));
  assert.throws(() => bersihkanData(""));
});