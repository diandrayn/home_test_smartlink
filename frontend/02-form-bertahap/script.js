// ===================== Aturan validasi (fungsi murni, mudah diuji) =====================
// Setiap fungsi mengembalikan pesan error (string), atau "" kalau isiannya valid.

function hitungKarakter(teks) {
  return Array.from(teks).length; // menghitung karakter sebenarnya (bukan unit UTF-16)
}

function validasiNama(nilai) {
  const t = nilai.trim();
  if (t === "") return "Nama lengkap wajib diisi.";
  if (hitungKarakter(t) < 3) return "Nama lengkap minimal 3 karakter.";
  return "";
}

function validasiEmail(nilai) {
  const t = nilai.trim();
  if (t === "") return "Email wajib diisi.";
  // satu "@", ada bagian sebelum "@", domain berupa label-label yang dipisah titik, TLD minimal 2 huruf
  if (!/^[^\s@]+@([^\s@.]+\.)+[^\s@.]{2,}$/.test(t)) return "Format email tidak valid. Contoh: budi@mail.com";
  return "";
}

function validasiTelepon(nilai) {
  const t = nilai.trim();
  if (t === "") return "Nomor telepon wajib diisi.";
  if (!/^\d+$/.test(t)) return "Nomor telepon hanya boleh berisi angka (tanpa spasi, tanda hubung, atau +).";
  if (!t.startsWith("08")) return "Nomor telepon harus diawali 08.";
  if (t.length < 10 || t.length > 13) return `Nomor telepon harus 10-13 digit (sekarang ${t.length} digit).`;
  return "";
}

function validasiKota(nilai) {
  return nilai.trim() === "" ? "Kota wajib diisi." : "";
}

function validasiKodePos(nilai) {
  const t = nilai.trim();
  if (t === "") return "Kode pos wajib diisi.";
  if (!/^\d+$/.test(t)) return "Kode pos hanya boleh berisi angka.";
  if (t.length !== 5) return `Kode pos harus tepat 5 digit (sekarang ${t.length} digit).`;
  return "";
}

const VALIDATOR = {
  nama: validasiNama,
  email: validasiEmail,
  telepon: validasiTelepon,
  kota: validasiKota,
  kode_pos: validasiKodePos,
};

const BIDANG_PER_LANGKAH = { 1: ["nama", "email", "telepon"], 2: ["kota", "kode_pos"] };

// Validasi satu langkah. Hasil: { namaBidang: pesan } (kosong kalau semua valid).
function validasiLangkah(langkah, data) {
  const galat = {};
  for (const f of BIDANG_PER_LANGKAH[langkah] || []) {
    const pesan = VALIDATOR[f](data[f] ?? "");
    if (pesan) galat[f] = pesan;
  }
  return galat;
}

// Jaring pengaman sebelum Kirim: cari langkah pertama yang masih punya error, atau null kalau semua valid.
function validasiSemua(data) {
  for (const langkah of [1, 2]) {
    const galat = validasiLangkah(langkah, data);
    if (Object.keys(galat).length > 0) return { langkah, galat };
  }
  return null;
}

// Data yang dikirim: spasi di awal/akhir dibuang, nama kunci sesuai soal.
function buatPayload(data) {
  return {
    nama: data.nama.trim(),
    email: data.email.trim(),
    telepon: data.telepon.trim(),
    kota: data.kota.trim(),
    kode_pos: data.kode_pos.trim(),
  };
}

// ===================== Tampilan (hanya jalan di browser) =====================
if (typeof document !== "undefined") {
  const BIDANG = ["nama", "email", "telepon", "kota", "kode_pos"];
  const $ = (id) => document.getElementById(id);

  const input = {};
  const galatEl = {};
  for (const f of BIDANG) {
    input[f] = $(f);
    galatEl[f] = $("galat-" + f);
  }

  const form = $("form");
  const btnKembali = $("btn-kembali");
  const btnLanjut = $("btn-lanjut");
  const stepper = document.querySelectorAll(".stepper li");
  const seksi = { 1: $("langkah-1"), 2: $("langkah-2"), 3: $("langkah-3") };
  const judulLangkah = { 1: $("h-1"), 2: $("h-2"), 3: $("h-3") };

  const data = { nama: "", email: "", telepon: "", kota: "", kode_pos: "" };
  let langkah = 1;

  // ---------- error ----------
  function tampilkanGalat(f, pesan) {
    if (pesan) {
      galatEl[f].textContent = pesan;
      galatEl[f].hidden = false;
      input[f].setAttribute("aria-invalid", "true");
    } else {
      galatEl[f].textContent = "";
      galatEl[f].hidden = true;
      input[f].removeAttribute("aria-invalid");
    }
  }

  // Validasi langkah aktif. true kalau lolos; kalau tidak, error ditampilkan dan fokus pindah ke isian pertama yang salah.
  function periksaLangkah() {
    for (const f of BIDANG_PER_LANGKAH[langkah]) {
      data[f] = input[f].value.trim(); // buang spasi di tepi
      input[f].value = data[f];
    }
    const galat = validasiLangkah(langkah, data);
    for (const f of BIDANG_PER_LANGKAH[langkah]) tampilkanGalat(f, galat[f] || "");
    const pertama = BIDANG_PER_LANGKAH[langkah].find((f) => galat[f]);
    if (pertama) {
      input[pertama].focus();
      return false;
    }
    return true;
  }

  // ---------- pindah langkah ----------
  function tampilkanLangkah(n, { fokus = true } = {}) {
    langkah = n;
    for (const k of [1, 2, 3]) seksi[k].hidden = k !== n;

    stepper.forEach((li) => {
      const no = Number(li.dataset.langkah);
      li.classList.toggle("aktif", no === n);
      li.classList.toggle("selesai", no < n);
      if (no === n) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });

    btnKembali.hidden = n === 1;
    btnLanjut.textContent = n === 3 ? "Kirim" : "Lanjut";
    if (n === 3) isiRingkasan();
    if (fokus) judulLangkah[n].focus();
  }

  function isiRingkasan() {
    for (const f of BIDANG) $("r-" + f).textContent = data[f]; // textContent: aman dari injeksi HTML
  }

  // ---------- kirim ----------
  function kirim() {
    for (const f of BIDANG) data[f] = input[f].value.trim();

    // Jaring pengaman: pastikan semua langkah masih valid sebelum dikirim.
    const masalah = validasiSemua(data);
    if (masalah) {
      tampilkanLangkah(masalah.langkah, { fokus: false });
      for (const f of BIDANG_PER_LANGKAH[masalah.langkah]) tampilkanGalat(f, masalah.galat[f] || "");
      input[BIDANG_PER_LANGKAH[masalah.langkah].find((f) => masalah.galat[f])].focus();
      return;
    }

    $("json").textContent = JSON.stringify(buatPayload(data), null, 2);
    form.hidden = true;
    $("sukses").hidden = false;
    stepper.forEach((li) => {
      li.classList.remove("aktif");
      li.classList.add("selesai");
      li.removeAttribute("aria-current");
    });
    $("h-sukses").focus();
  }

  function ulang() {
    for (const f of BIDANG) {
      data[f] = "";
      input[f].value = "";
      tampilkanGalat(f, "");
    }
    $("sukses").hidden = true;
    form.hidden = false;
    tampilkanLangkah(1);
  }

  // ---------- event ----------
  for (const f of BIDANG) {
    input[f].addEventListener("input", () => {
      data[f] = input[f].value;
      // Kalau error sedang tampil, perbarui langsung supaya hilang begitu isian diperbaiki.
      if (!galatEl[f].hidden) tampilkanGalat(f, VALIDATOR[f](data[f]));
    });
  }

  // Satu pintu untuk tombol Lanjut/Kirim dan tombol Enter di dalam isian.
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (langkah < 3) {
      if (periksaLangkah()) tampilkanLangkah(langkah + 1);
    } else {
      kirim();
    }
  });

  btnKembali.addEventListener("click", () => {
    if (langkah > 1) tampilkanLangkah(langkah - 1); // isian tidak dihapus, jadi data tetap ada
  });

  document.querySelectorAll("[data-ke]").forEach((b) => {
    b.addEventListener("click", () => tampilkanLangkah(Number(b.dataset.ke)));
  });

  $("btn-ulang").addEventListener("click", ulang);

  tampilkanLangkah(1, { fokus: false });
}

// Supaya fungsi murni bisa diuji dengan Node (di browser baris ini diabaikan).
if (typeof module !== "undefined") {
  module.exports = {
    validasiNama, validasiEmail, validasiTelepon, validasiKota, validasiKodePos,
    validasiLangkah, validasiSemua, buatPayload,
  };
}