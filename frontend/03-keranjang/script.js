// ===================== Konstanta =====================
const KUNCI_SIMPAN = "keranjang-fe3";
const MAKS_JUMLAH = 99;
const AMBANG_DISKON = 300000;   // subtotal minimal untuk diskon
const PERSEN_DISKON = 10;
const ONGKIR = 20000;
const AMBANG_GRATIS_ONGKIR = 250000; // total setelah diskon minimal untuk gratis ongkir

const DATA_AWAL = [
  { id: 1, nama: "Kaos Polos", harga: 75000, jumlah: 2 },
  { id: 2, nama: "Topi", harga: 50000, jumlah: 1 },
  { id: 3, nama: "Tas Kecil", harga: 200000, jumlah: 1 },
];

// ===================== Fungsi murni (mudah diuji) =====================

// 360000 -> "Rp 360.000"
function formatRupiah(angka) {
  return "Rp " + String(Math.round(angka)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Aturan perhitungan dari soal. Semua nilai bilangan bulat (rupiah).
function hitungRincian(items) {
  const subtotal = items.reduce((s, b) => s + b.harga * b.jumlah, 0);
  const diskon = subtotal >= AMBANG_DISKON ? Math.round((subtotal * PERSEN_DISKON) / 100) : 0;
  const setelahDiskon = subtotal - diskon;
  const ongkir = setelahDiskon >= AMBANG_GRATIS_ONGKIR ? 0 : ONGKIR;
  return { subtotal, diskon, ongkir, total: setelahDiskon + ongkir };
}

// Petunjuk singkat agar pembeli tahu kekurangan belanja untuk mendapat gratis ongkir atau diskon.
function buatPetunjuk(rincian) {
  if (rincian.ongkir > 0) {
    // Ongkir berbayar hanya terjadi saat subtotal di bawah batas gratis ongkir (belum ada diskon).
    return `Belanja ${formatRupiah(AMBANG_GRATIS_ONGKIR - rincian.subtotal)} lagi untuk gratis ongkir.`;
  }
  if (rincian.diskon === 0) {
    return `Belanja ${formatRupiah(AMBANG_DISKON - rincian.subtotal)} lagi untuk diskon ${PERSEN_DISKON}%.`;
  }
  return "";
}

// Mengubah jumlah barang. Hasilnya dibatasi 1..MAKS_JUMLAH. Tidak mengubah array asli.
function ubahJumlah(items, id, selisih) {
  return items.map((b) =>
    b.id === id ? { ...b, jumlah: Math.min(MAKS_JUMLAH, Math.max(1, b.jumlah + selisih)) } : b
  );
}

function hapusBarang(items, id) {
  return items.filter((b) => b.id !== id);
}

// Membaca teks JSON dari penyimpanan. Mengembalikan array barang yang valid, atau null kalau rusak.
function bacaKeranjang(teks) {
  if (typeof teks !== "string") return null;
  let data;
  try {
    data = JSON.parse(teks);
  } catch {
    return null;
  }
  if (!Array.isArray(data)) return null;
  const hasil = [];
  for (const b of data) {
    const sah =
      b && typeof b === "object" &&
      Number.isInteger(b.id) &&
      typeof b.nama === "string" && b.nama.trim() !== "" &&
      Number.isInteger(b.harga) && b.harga >= 0 &&
      Number.isInteger(b.jumlah) && b.jumlah >= 1 && b.jumlah <= MAKS_JUMLAH;
    if (!sah) return null; // satu saja rusak -> seluruh data dianggap tidak bisa dipercaya
    hasil.push({ id: b.id, nama: b.nama.trim(), harga: b.harga, jumlah: b.jumlah });
  }
  return hasil;
}

// "Kaos Polos" -> "KP" (pengganti foto produk)
function inisial(nama) {
  return nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0].toUpperCase()).join("");
}

// ===================== Tampilan (hanya jalan di browser) =====================
if (typeof document !== "undefined") {
  const $ = (id) => document.getElementById(id);
  const el = {
    daftar: $("daftar"),
    kosong: $("kosong"),
    kosongJudul: $("kosong-judul"),
    judulDaftar: $("judul-daftar"),
    ringkasan: $("ringkasan"),
    status: $("status"),
    lencana: $("lencana"),
    petunjuk: $("petunjuk"),
    subtotal: $("r-subtotal"),
    diskon: $("r-diskon"),
    labelDiskon: $("l-diskon"),
    ongkir: $("r-ongkir"),
    total: $("r-total"),
    isiUlang: $("btn-isi-ulang"),
    dialog: $("konfirmasi"),
    dialogTeks: $("k-teks"),
  };

  const salinAwal = () => DATA_AWAL.map((b) => ({ ...b }));

  // ---------- penyimpanan (localStorage bisa saja diblokir, jadi selalu dibungkus try/catch) ----------
  function muat() {
    try {
      const tersimpan = bacaKeranjang(localStorage.getItem(KUNCI_SIMPAN));
      if (tersimpan !== null) return tersimpan; // termasuk [] (keranjang sengaja dikosongkan)
    } catch (e) { /* abaikan */ }
    return salinAwal();
  }

  function simpan() {
    try {
      localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(items));
    } catch (e) { /* penyimpanan tidak tersedia: keranjang tetap jalan, hanya tidak tersimpan */ }
  }

  let items = muat();
  let idMenunggu = null; // id barang yang sedang menunggu konfirmasi hapus

  // ---------- pembuat elemen ----------
  function buat(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }

  function tombolJumlah(id, aksi, simbol, label, nonaktif) {
    const b = buat("button", "", simbol);
    b.type = "button";
    b.dataset.id = id;
    b.dataset.aksi = aksi;
    b.setAttribute("aria-label", label);
    if (nonaktif) b.setAttribute("aria-disabled", "true"); // bukan "disabled", supaya fokus tidak hilang
    return b;
  }

  function buatBaris(b) {
    const li = buat("li", "barang");

    const gambar = buat("div", "gambar " + (b.id % 2 === 0 ? "gambar-b" : "gambar-a"));
    gambar.setAttribute("aria-hidden", "true");
    gambar.append(buat("span", "inisial", inisial(b.nama)));

    const info = buat("div", "info");
    info.append(buat("h3", "nama", b.nama), buat("p", "harga-satuan", formatRupiah(b.harga) + " / buah"));

    const jumlah = buat("div", "jumlah");
    jumlah.setAttribute("role", "group");
    jumlah.setAttribute("aria-label", "Jumlah " + b.nama);
    const angka = buat("span", "angka", String(b.jumlah));
    jumlah.append(
      tombolJumlah(b.id, "kurang", "−", `Kurangi jumlah ${b.nama}`, false),
      angka,
      tombolJumlah(b.id, "tambah", "+", `Tambah jumlah ${b.nama}`, b.jumlah >= MAKS_JUMLAH)
    );

    const totalBaris = buat("p", "total-baris", formatRupiah(b.harga * b.jumlah));
    totalBaris.setAttribute("aria-label", "Total " + b.nama + " " + formatRupiah(b.harga * b.jumlah));

    const hapus = buat("button", "hapus", "Hapus");
    hapus.type = "button";
    hapus.dataset.id = b.id;
    hapus.dataset.aksi = "hapus";
    hapus.setAttribute("aria-label", `Hapus ${b.nama} dari keranjang`);

    const kontrol = buat("div", "kontrol");
    kontrol.append(jumlah, totalBaris, hapus);

    li.append(gambar, info, kontrol);
    return li;
  }

  // ---------- render ----------
  function render() {
    const kosong = items.length === 0;
    el.daftar.replaceChildren(...items.map(buatBaris));
    el.daftar.hidden = kosong;
    el.kosong.hidden = !kosong;
    el.ringkasan.hidden = kosong; // keranjang kosong: rincian pembayaran disembunyikan

    const unit = items.reduce((s, b) => s + b.jumlah, 0);
    el.lencana.textContent = kosong ? "" : `${unit} barang`;
    el.lencana.hidden = kosong;

    if (kosong) return;

    const r = hitungRincian(items);
    el.subtotal.textContent = formatRupiah(r.subtotal);
    el.labelDiskon.textContent = r.diskon > 0 ? `Diskon ${PERSEN_DISKON}%` : "Diskon";
    el.diskon.textContent = formatRupiah(r.diskon);
    el.ongkir.textContent = r.ongkir === 0 ? "Gratis" : formatRupiah(r.ongkir);
    el.ongkir.classList.toggle("gratis", r.ongkir === 0);
    el.total.textContent = formatRupiah(r.total);

    const petunjuk = buatPetunjuk(r);
    el.petunjuk.textContent = petunjuk;
    el.petunjuk.hidden = petunjuk === "";
  }

  function umumkan(pesan) {
    el.status.textContent = pesan;
  }

  function fokusKe(id, aksi) {
    const t = el.daftar.querySelector(`button[data-id="${id}"][data-aksi="${aksi}"]`);
    if (t) t.focus();
  }

  // ---------- aksi ----------
  function ubah(id, selisih) {
    const sebelum = items.find((b) => b.id === id);
    if (!sebelum) return;

    if (selisih < 0 && sebelum.jumlah === 1) {
      mintaKonfirmasi(id); // mengurangi dari 1: tanya dulu, jangan langsung hapus
      return;
    }
    if (selisih > 0 && sebelum.jumlah >= MAKS_JUMLAH) {
      umumkan(`Jumlah ${sebelum.nama} sudah mencapai batas maksimal ${MAKS_JUMLAH}.`);
      return;
    }

    items = ubahJumlah(items, id, selisih);
    simpan();
    render();
    fokusKe(id, selisih > 0 ? "tambah" : "kurang");
    const sesudah = items.find((b) => b.id === id);
    umumkan(`Jumlah ${sesudah.nama} menjadi ${sesudah.jumlah}. Total bayar ${formatRupiah(hitungRincian(items).total)}.`);
  }

  function mintaKonfirmasi(id) {
    const b = items.find((x) => x.id === id);
    if (!b) return;
    idMenunggu = id;
    el.dialogTeks.textContent = `"${b.nama}" akan dihapus dari keranjang.`;
    if (typeof el.dialog.showModal === "function") {
      el.dialog.showModal();
    } else if (window.confirm(`Hapus "${b.nama}" dari keranjang?`)) { // cadangan untuk browser lama
      selesaiHapus();
    } else {
      idMenunggu = null;
    }
  }

  function selesaiHapus() {
    const b = items.find((x) => x.id === idMenunggu);
    idMenunggu = null;
    if (!b) return;
    items = hapusBarang(items, b.id);
    simpan();
    render();
    (items.length === 0 ? el.kosongJudul : el.judulDaftar).focus();
    umumkan(
      items.length === 0
        ? `${b.nama} dihapus. Keranjang sekarang kosong.`
        : `${b.nama} dihapus. Total bayar ${formatRupiah(hitungRincian(items).total)}.`
    );
  }

  // ---------- event ----------
  el.daftar.addEventListener("click", (e) => {
    const t = e.target.closest("button[data-aksi]");
    if (!t) return;
    const id = Number(t.dataset.id);
    if (t.dataset.aksi === "tambah") ubah(id, +1);
    else if (t.dataset.aksi === "kurang") ubah(id, -1);
    else if (t.dataset.aksi === "hapus") mintaKonfirmasi(id);
  });

  el.dialog.addEventListener("close", () => {
    if (el.dialog.returnValue === "hapus") selesaiHapus();
    else idMenunggu = null; // Batal atau tombol Esc
    el.dialog.returnValue = "";
  });

  el.isiUlang.addEventListener("click", () => {
    items = salinAwal();
    simpan();
    render();
    el.judulDaftar.focus();
    umumkan("Keranjang contoh dimuat kembali.");
  });

  render();
}

// Supaya fungsi murni bisa diuji dengan Node (di browser baris ini diabaikan).
if (typeof module !== "undefined") {
  module.exports = {
    DATA_AWAL, MAKS_JUMLAH, formatRupiah, hitungRincian, buatPetunjuk,
    ubahJumlah, hapusBarang, bacaKeranjang, inisial,
  };
}