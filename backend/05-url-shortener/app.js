// Mini URL Shortener: REST API tanpa library tambahan (hanya modul bawaan Node).
const http = require("http");
const crypto = require("crypto");

const HURUF = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const PANJANG_KODE = 6;
const BATAS_BODY = 100 * 1024; // 100 KB
const BATAS_URL = 2048;

// Buat kode acak 6 karakter huruf/angka.
function buatKode() {
  let kode = "";
  for (let i = 0; i < PANJANG_KODE; i++) kode += HURUF[crypto.randomInt(HURUF.length)];
  return kode;
}

// Validasi URL. Mengembalikan pesan error (string) atau null kalau valid.
function cekUrl(url) {
  if (typeof url !== "string" || url.trim() === "") {
    return 'Field "url" wajib diisi dan berupa teks';
  }
  if (!/^https?:\/\//i.test(url)) {
    return "URL tidak valid: harus diawali http:// atau https://";
  }
  if (/[\s\u0000-\u001f]/.test(url)) {
    return "URL tidak valid: tidak boleh mengandung spasi atau karakter kontrol";
  }
  if (url.length > BATAS_URL) {
    return `URL terlalu panjang (maksimal ${BATAS_URL} karakter)`;
  }
  try {
    new URL(url);
  } catch {
    return "URL tidak valid: format alamat tidak dikenali";
  }
  return null;
}

// "now" bisa diganti saat pengujian, supaya kadaluarsa bisa diuji tanpa menunggu.
function buatApp({ now = () => Date.now() } = {}) {
  const dataLink = new Map(); // kode -> data link

  function kirimJson(res, status, isi) {
    const teks = JSON.stringify(isi);
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Length": Buffer.byteLength(teks),
    });
    res.end(teks);
  }

  // Baca body request dan ubah jadi objek JSON. Melempar error {status, pesan} kalau gagal.
  function bacaBody(req) {
    return new Promise((resolve, reject) => {
      let total = 0;
      const potongan = [];
      req.on("data", (c) => {
        total += c.length;
        if (total > BATAS_BODY) {
          reject({ status: 413, pesan: "Body request terlalu besar" });
          req.destroy();
          return;
        }
        potongan.push(c);
      });
      req.on("end", () => {
        const teks = Buffer.concat(potongan).toString("utf-8");
        if (teks.trim() === "") return reject({ status: 400, pesan: "Body request kosong, kirim JSON dengan field url" });
        try {
          const obj = JSON.parse(teks);
          if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
            return reject({ status: 400, pesan: "Body harus berupa objek JSON" });
          }
          resolve(obj);
        } catch {
          reject({ status: 400, pesan: "Body bukan JSON yang valid" });
        }
      });
      req.on("error", () => reject({ status: 400, pesan: "Gagal membaca body request" }));
    });
  }

  // ---------- POST /shorten ----------
  async function buatLink(req, res) {
    let body;
    try {
      body = await bacaBody(req);
    } catch (e) {
      return kirimJson(res, e.status || 400, { error: e.pesan || "Request tidak valid" });
    }

    const errUrl = cekUrl(body.url);
    if (errUrl) return kirimJson(res, 400, { error: errUrl });

    let kadaluarsa = null;
    if (body.kadaluarsa_menit !== undefined && body.kadaluarsa_menit !== null) {
      const m = body.kadaluarsa_menit;
      if (typeof m !== "number" || !Number.isFinite(m) || m <= 0) {
        return kirimJson(res, 400, { error: '"kadaluarsa_menit" harus berupa angka lebih dari 0' });
      }
      kadaluarsa = now() + m * 60 * 1000;
    }

    let maksKlik = null;
    if (body.maks_klik !== undefined && body.maks_klik !== null) {
      const k = body.maks_klik;
      if (typeof k !== "number" || !Number.isInteger(k) || k <= 0) {
        return kirimJson(res, 400, { error: '"maks_klik" harus berupa bilangan bulat lebih dari 0' });
      }
      maksKlik = k;
    }

    // Kode harus unik: ulangi sampai ketemu yang belum dipakai.
    let kode;
    do {
      kode = buatKode();
    } while (dataLink.has(kode));

    const url = body.url.trim();
    dataLink.set(kode, {
      kode,
      urlAsli: url,
      lokasi: new URL(url).href, // bentuk aman untuk header Location
      dibuat: new Date(now()),
      kadaluarsa,
      maksKlik,
      klik: 0,
    });

    kirimJson(res, 201, { kode, url_asli: url });
  }

  // ---------- GET /{kode} ----------
  function bukaLink(res, kode) {
    const d = dataLink.get(kode);
    if (!d) return kirimJson(res, 404, { error: "Kode tidak ditemukan" });

    if (d.kadaluarsa !== null && now() >= d.kadaluarsa) {
      return kirimJson(res, 410, { error: "Link sudah kadaluarsa" });
    }
    if (d.maksKlik !== null && d.klik >= d.maksKlik) {
      return kirimJson(res, 410, { error: "Link sudah mencapai batas maksimal klik" });
    }

    d.klik++; // hanya redirect yang berhasil menambah klik
    res.writeHead(302, { Location: d.lokasi });
    res.end();
  }

  // ---------- GET /{kode}/stats ----------
  function lihatStatistik(res, kode) {
    const d = dataLink.get(kode);
    if (!d) return kirimJson(res, 404, { error: "Kode tidak ditemukan" });
    kirimJson(res, 200, {
      kode: d.kode,
      jumlah_klik: d.klik,
      dibuat_pada: d.dibuat.toISOString().slice(0, 19), // contoh: 2026-07-06T08:00:00 (UTC)
    });
  }

  // ---------- Router ----------
  return http.createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;

      if (path === "/shorten") {
        if (req.method !== "POST") {
          res.setHeader("Allow", "POST");
          return kirimJson(res, 405, { error: "Gunakan metode POST untuk /shorten" });
        }
        return await buatLink(req, res);
      }

      const cocok = /^\/([A-Za-z0-9]{6})(\/stats)?$/.exec(path);
      if (cocok && req.method === "GET") {
        return cocok[2] ? lihatStatistik(res, cocok[1]) : bukaLink(res, cocok[1]);
      }
      if (cocok) {
        res.setHeader("Allow", "GET");
        return kirimJson(res, 405, { error: "Metode tidak diizinkan" });
      }

      kirimJson(res, 404, { error: "Endpoint tidak ditemukan" });
    } catch (err) {
      console.error(err);
      if (!res.headersSent) kirimJson(res, 500, { error: "Terjadi kesalahan pada server" });
    }
  });
}

module.exports = { buatApp, buatKode, cekUrl };