// Logika pembersihan data pelanggan (tanpa input/output file, supaya mudah diuji).

// ---------- Parser CSV sederhana (mendukung tanda kutip dan koma di dalam kutip) ----------
function parseCsv(teks) {
  const rows = [];
  let row = [];
  let sel = "";
  let dalamKutip = false;

  const s = teks.replace(/^\uFEFF/, ""); // buang BOM kalau ada
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (dalamKutip) {
      if (c === '"' && s[i + 1] === '"') { sel += '"'; i++; }
      else if (c === '"') dalamKutip = false;
      else sel += c;
    } else if (c === '"') {
      dalamKutip = true;
    } else if (c === ",") {
      row.push(sel); sel = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      row.push(sel); sel = "";
      rows.push(row); row = [];
    } else {
      sel += c;
    }
  }
  if (sel !== "" || row.length > 0) { row.push(sel); rows.push(row); }

  // buang baris yang benar-benar kosong
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

// ---------- Fungsi pembersih per kolom ----------
function bersihkanNama(nama) {
  return String(nama ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((k) => k.charAt(0).toUpperCase() + k.slice(1).toLowerCase())
    .join(" ");
}

function bersihkanEmail(email) {
  return String(email ?? "").trim().toLowerCase();
}

// Valid: tepat satu "@", ada bagian sebelum "@", bagian setelah "@" punya titik
// (titik tidak di awal/akhir), dan tanpa spasi.
function emailValid(email) {
  if (/\s/.test(email)) return false;
  const bagian = email.split("@");
  if (bagian.length !== 2) return false;
  const [lokal, domain] = bagian;
  if (lokal === "") return false;
  return domain.includes(".") && !domain.startsWith(".") && !domain.endsWith(".");
}

// Hapus spasi, "-", dan "+"; awalan 0 diganti 62.
function bersihkanTelepon(telepon) {
  let t = String(telepon ?? "").replace(/[\s\-+]/g, "");
  if (t.startsWith("0")) t = "62" + t.slice(1);
  return t;
}

// Valid: hanya angka, diawali 628, panjang 11-14 digit.
function teleponValid(telepon) {
  return /^628\d+$/.test(telepon) && telepon.length >= 11 && telepon.length <= 14;
}

// ---------- Proses utama ----------
function bersihkanData(teksCsv) {
  const rows = parseCsv(teksCsv);
  if (rows.length === 0) throw new Error("File CSV kosong");

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const kolom = {};
  for (const nama of ["id", "nama", "email", "telepon"]) {
    kolom[nama] = header.indexOf(nama);
    if (kolom[nama] === -1) throw new Error(`Kolom "${nama}" tidak ditemukan di header CSV`);
  }

  const dataBersih = [];
  const dataDitolak = [];
  const emailTerdaftar = new Map(); // email -> id data pertama yang diterima

  for (const r of rows.slice(1)) {
    const idMentah = (r[kolom.id] ?? "").trim();
    const id = /^\d+$/.test(idMentah) ? Number(idMentah) : idMentah;

    const nama = bersihkanNama(r[kolom.nama]);
    const email = bersihkanEmail(r[kolom.email]);
    const telepon = bersihkanTelepon(r[kolom.telepon]);

    // Urutan pengecekan: nama -> email -> telepon -> duplikat
    // Yang dicatat adalah alasan PERTAMA yang ditemukan.
    let alasan = null;
    if (nama === "") alasan = "nama kosong";
    else if (!emailValid(email)) alasan = "email tidak valid";
    else if (!teleponValid(telepon)) alasan = "nomor telepon tidak valid";
    else if (emailTerdaftar.has(email)) alasan = `email duplikat dengan id ${emailTerdaftar.get(email)}`;

    if (alasan) {
      dataDitolak.push({ id, alasan });
    } else {
      emailTerdaftar.set(email, id);
      dataBersih.push({ id, nama, email, telepon });
    }
  }

  return { data_bersih: dataBersih, data_ditolak: dataDitolak };
}

module.exports = { bersihkanData, parseCsv, bersihkanNama, bersihkanEmail, emailValid, bersihkanTelepon, teleponValid };