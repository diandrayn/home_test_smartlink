const test = require("node:test");
const assert = require("node:assert");
const { buatApp, buatKode, cekUrl } = require("./app");

// Jalankan server di port acak, dengan jam palsu yang bisa dimajukan.
async function siapkan() {
  let waktu = Date.parse("2026-07-06T08:00:00Z");
  const server = buatApp({ now: () => waktu });
  await new Promise((r) => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  return {
    base,
    majukanMenit: (m) => { waktu += m * 60 * 1000; },
    tutup: () => new Promise((r) => server.close(r)),
    buat: (body) => fetch(`${base}/shorten`, { method: "POST", headers: { "Content-Type": "application/json" }, body: typeof body === "string" ? body : JSON.stringify(body) }),
    buka: (kode) => fetch(`${base}/${kode}`, { redirect: "manual" }),
    stats: (kode) => fetch(`${base}/${kode}/stats`),
  };
}

test("POST /shorten: sukses -> 201, kode 6 huruf/angka", async () => {
  const s = await siapkan();
  const res = await s.buat({ url: "https://contoh.com/artikel/panjang-sekali" });
  assert.strictEqual(res.status, 201);
  const j = await res.json();
  assert.match(j.kode, /^[A-Za-z0-9]{6}$/);
  assert.strictEqual(j.url_asli, "https://contoh.com/artikel/panjang-sekali");
  await s.tutup();
});

test("POST /shorten: URL tidak valid -> 400 dengan pesan jelas", async () => {
  const s = await siapkan();
  for (const url of ["contoh.com", "ftp://contoh.com", "javascript:alert(1)", "http://", "https://a b.com", "", 123, null]) {
    const res = await s.buat({ url });
    assert.strictEqual(res.status, 400, `url ${JSON.stringify(url)} seharusnya 400`);
    assert.ok((await res.json()).error.length > 5);
  }
  assert.strictEqual((await s.buat({})).status, 400);          // tanpa url
  assert.strictEqual((await s.buat("bukan json")).status, 400); // body rusak
  assert.strictEqual((await s.buat("")).status, 400);           // body kosong
  assert.strictEqual((await s.buat("[1,2]")).status, 400);      // bukan objek
  await s.tutup();
});

test("POST /shorten: opsi tidak valid -> 400", async () => {
  const s = await siapkan();
  const u = "https://contoh.com";
  for (const extra of [{ kadaluarsa_menit: 0 }, { kadaluarsa_menit: -5 }, { kadaluarsa_menit: "60" }, { maks_klik: 0 }, { maks_klik: 1.5 }, { maks_klik: "9" }]) {
    assert.strictEqual((await s.buat({ url: u, ...extra })).status, 400, JSON.stringify(extra));
  }
  await s.tutup();
});

test("GET /{kode}: 302 ke URL asli dan menambah klik", async () => {
  const s = await siapkan();
  const { kode } = await (await s.buat({ url: "https://contoh.com/a?x=1" })).json();
  const res = await s.buka(kode);
  assert.strictEqual(res.status, 302);
  assert.strictEqual(res.headers.get("location"), "https://contoh.com/a?x=1");
  await s.buka(kode);
  const st = await (await s.stats(kode)).json();
  assert.strictEqual(st.jumlah_klik, 2);
  await s.tutup();
});

test("GET /{kode}: tidak ditemukan -> 404 (juga untuk stats dan path aneh)", async () => {
  const s = await siapkan();
  assert.strictEqual((await s.buka("zzzzzz")).status, 404);
  assert.strictEqual((await s.stats("zzzzzz")).status, 404);
  assert.strictEqual((await fetch(`${s.base}/abc`)).status, 404);
  assert.strictEqual((await fetch(`${s.base}/a/b/c`)).status, 404);
  await s.tutup();
});

test("maks_klik: klik ke-N berhasil, klik ke-(N+1) -> 410 dan tidak menambah klik", async () => {
  const s = await siapkan();
  const { kode } = await (await s.buat({ url: "https://contoh.com", maks_klik: 2 })).json();
  assert.strictEqual((await s.buka(kode)).status, 302);
  assert.strictEqual((await s.buka(kode)).status, 302);
  const res = await s.buka(kode);
  assert.strictEqual(res.status, 410);
  assert.strictEqual(res.headers.get("location"), null); // tidak redirect
  assert.strictEqual((await (await s.stats(kode)).json()).jumlah_klik, 2);
  await s.tutup();
});

test("kadaluarsa_menit: sebelum waktunya 302, sesudahnya 410", async () => {
  const s = await siapkan();
  const { kode } = await (await s.buat({ url: "https://contoh.com", kadaluarsa_menit: 60 })).json();
  s.majukanMenit(59);
  assert.strictEqual((await s.buka(kode)).status, 302);
  s.majukanMenit(1); // tepat 60 menit
  assert.strictEqual((await s.buka(kode)).status, 410);
  await s.tutup();
});

test("stats: format sesuai soal dan tetap bisa dilihat setelah link kadaluarsa", async () => {
  const s = await siapkan();
  const { kode } = await (await s.buat({ url: "https://contoh.com", kadaluarsa_menit: 1 })).json();
  s.majukanMenit(5);
  const res = await s.stats(kode);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { kode, jumlah_klik: 0, dibuat_pada: "2026-07-06T08:00:00" });
  await s.tutup();
});

test("kode unik: 2000 link, tidak ada kode kembar", async () => {
  const s = await siapkan();
  const kodeSet = new Set();
  for (let i = 0; i < 2000; i++) {
    const { kode } = await (await s.buat({ url: "https://contoh.com/" + i })).json();
    kodeSet.add(kode);
  }
  assert.strictEqual(kodeSet.size, 2000);
  await s.tutup();
});

test("metode yang salah -> 405, endpoint tak dikenal -> 404", async () => {
  const s = await siapkan();
  assert.strictEqual((await fetch(`${s.base}/shorten`)).status, 405);
  assert.strictEqual((await fetch(`${s.base}/abc123`, { method: "DELETE" })).status, 405);
  assert.strictEqual((await fetch(`${s.base}/`)).status, 404);
  await s.tutup();
});

test("URL dengan karakter non-ASCII tidak membuat server crash", async () => {
  const s = await siapkan();
  const res = await s.buat({ url: "https://contoh.com/artikel/café" });
  assert.strictEqual(res.status, 201);
  const { kode } = await res.json();
  const r2 = await s.buka(kode);
  assert.strictEqual(r2.status, 302);
  assert.ok(r2.headers.get("location").startsWith("https://contoh.com/artikel/caf"));
  await s.tutup();
});

test("fungsi kecil: buatKode dan cekUrl", () => {
  assert.match(buatKode(), /^[A-Za-z0-9]{6}$/);
  assert.strictEqual(cekUrl("https://a.com"), null);
  assert.strictEqual(cekUrl("HTTP://A.COM/x"), null);
  assert.notStrictEqual(cekUrl("a.com"), null);
});