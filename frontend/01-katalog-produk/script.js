// ===================== Data =====================
const PRODUK = [
  { id: 1, nama: "Kemeja Flanel", kategori: "fashion", harga: 150000, rating: 4.5 },
  { id: 2, nama: "Sepatu Lari", kategori: "olahraga", harga: 450000, rating: 4.8 },
  { id: 3, nama: "Botol Minum", kategori: "olahraga", harga: 80000, rating: 4.2 },
  { id: 4, nama: "Kaos Polos", kategori: "fashion", harga: 60000, rating: 4.0 },
  { id: 5, nama: "Tas Ransel", kategori: "fashion", harga: 250000, rating: 4.6 },
  { id: 6, nama: "Matras Yoga", kategori: "olahraga", harga: 120000, rating: 4.7 },
];

const KATEGORI = ["semua", "fashion", "olahraga"];
const URUTAN = ["", "termurah", "termahal", "rating"]; // "" = urutan bawaan
const LABEL_KATEGORI = { semua: "Semua", fashion: "Fashion", olahraga: "Olahraga" };
const BATAS_KATA_CARI = 100;

// ===================== Fungsi murni (mudah diuji) =====================

// 150000 -> "Rp 150.000"
function formatRupiah(angka) {
  return "Rp " + String(Math.round(angka)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Pencarian + filter kategori + pengurutan dalam satu alur, jadi ketiganya otomatis bisa dipakai bersamaan.
// Tidak mengubah array asli.
function terapkan(produk, { q = "", kategori = "semua", urut = "" } = {}) {
  const kata = q.trim().toLowerCase();
  const hasil = produk.filter(
    (p) => (kategori === "semua" || p.kategori === kategori) && p.nama.toLowerCase().includes(kata)
  );
  if (urut === "termurah") hasil.sort((a, b) => a.harga - b.harga);
  else if (urut === "termahal") hasil.sort((a, b) => b.harga - a.harga);
  else if (urut === "rating") hasil.sort((a, b) => b.rating - a.rating);
  return hasil;
}

// "?q=tas&kategori=fashion&urut=termurah" -> { q, kategori, urut }. Nilai yang tidak dikenal diabaikan.
function bacaDariUrl(search) {
  const p = new URLSearchParams(search);
  const kategori = p.get("kategori");
  const urut = p.get("urut");
  return {
    q: (p.get("q") || "").slice(0, BATAS_KATA_CARI),
    kategori: KATEGORI.includes(kategori) ? kategori : "semua",
    urut: URUTAN.includes(urut) ? urut : "",
  };
}

// { q, kategori, urut } -> "q=tas&kategori=fashion" (nilai bawaan tidak ditulis supaya URL tetap pendek)
function buatQuery({ q, kategori, urut }) {
  const p = new URLSearchParams();
  if (q.trim() !== "") p.set("q", q.trim());
  if (kategori !== "semua") p.set("kategori", kategori);
  if (urut !== "") p.set("urut", urut);
  return p.toString();
}

// "Kemeja Flanel" -> "KF" (dipakai sebagai pengganti foto produk)
function inisial(nama) {
  return nama.split(/\s+/).filter(Boolean).slice(0, 2).map((k) => k[0].toUpperCase()).join("");
}

// ===================== Tampilan (hanya jalan di browser) =====================
if (typeof document !== "undefined") {
  const state = bacaDariUrl(location.search);

  const el = {
    form: document.getElementById("form"),
    cari: document.getElementById("cari"),
    kategori: document.getElementById("kategori"),
    urut: document.getElementById("urut"),
    jejak: document.getElementById("jejak-kategori"),
    status: document.getElementById("status"),
    daftar: document.getElementById("produk"),
    kosong: document.getElementById("kosong"),
    kosongTeks: document.getElementById("kosong-teks"),
    reset: document.getElementById("btn-reset"),
  };

  function buat(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }

  function buatKartu(p) {
    const li = buat("li");
    const kartu = buat("article", "kartu");

    // Tidak ada foto di data soal -> kotak pastel dengan inisial (dekoratif, disembunyikan dari pembaca layar)
    const gambar = buat("div", "gambar gambar-" + p.kategori);
    gambar.setAttribute("aria-hidden", "true");
    gambar.append(buat("span", "inisial", inisial(p.nama)));

    const baris = buat("div", "baris");
    baris.append(buat("h2", "nama", p.nama), buat("p", "harga", formatRupiah(p.harga)));

    const meta = buat("p", "meta");
    const bintang = buat("span", "bintang", "★");
    bintang.setAttribute("aria-hidden", "true");
    const titik = buat("span", "titik");
    titik.setAttribute("aria-hidden", "true");
    meta.append(
      buat("span", "", LABEL_KATEGORI[p.kategori] || p.kategori),
      titik,
      bintang,
      buat("span", "", p.rating.toFixed(1)),
      buat("span", "sr-only", " (rating dari 5)")
    );

    kartu.append(gambar, baris, meta);
    li.append(kartu);
    return li;
  }

  function perbaruiUrl() {
    try {
      const qs = buatQuery(state);
      history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
    } catch (e) {
      /* beberapa lingkungan (mis. file://) menolak replaceState; fitur lain tetap jalan */
    }
  }

  function render() {
    const hasil = terapkan(PRODUK, state);

    el.daftar.replaceChildren(...hasil.map(buatKartu));
    el.jejak.textContent = LABEL_KATEGORI[state.kategori];
    const kosong = hasil.length === 0;
    el.kosong.hidden = !kosong;
    el.daftar.hidden = kosong;

    if (kosong) {
      const bagian = [];
      if (state.q.trim() !== "") bagian.push(`kata kunci "${state.q.trim()}"`);
      if (state.kategori !== "semua") bagian.push(`kategori ${LABEL_KATEGORI[state.kategori]}`);
      el.kosongTeks.textContent = bagian.length
        ? `Tidak ada produk yang cocok dengan ${bagian.join(" pada ")}. Coba kata kunci lain atau hapus filter.`
        : "Belum ada produk untuk ditampilkan.";
      el.status.textContent = "Tidak ada produk yang cocok.";
    } else {
      el.status.textContent = `Menampilkan ${hasil.length} dari ${PRODUK.length} produk`;
    }
  }

  function sinkronkanKontrol() {
    el.cari.value = state.q;
    el.urut.value = state.urut;
    for (const b of el.kategori.querySelectorAll("button")) {
      b.setAttribute("aria-pressed", String(b.dataset.kategori === state.kategori));
    }
  }

  function perbarui() {
    perbaruiUrl();
    render();
  }

  // ---------- event ----------
  el.cari.addEventListener("input", () => {
    state.q = el.cari.value;
    perbarui(); // langsung memperbarui daftar saat mengetik
  });

  el.kategori.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-kategori]");
    if (!b) return;
    state.kategori = b.dataset.kategori;
    sinkronkanKontrol();
    perbarui();
  });

  el.urut.addEventListener("change", () => {
    state.urut = el.urut.value;
    perbarui();
  });

  el.form.addEventListener("submit", (e) => e.preventDefault()); // Enter tidak memuat ulang halaman

  el.reset.addEventListener("click", () => {
    state.q = "";
    state.kategori = "semua";
    state.urut = "";
    sinkronkanKontrol();
    perbarui();
    el.cari.focus();
  });

  sinkronkanKontrol();
  render();
}

// Supaya fungsi murni bisa diuji dengan Node (di browser baris ini diabaikan).
if (typeof module !== "undefined") {
  module.exports = { PRODUK, formatRupiah, terapkan, bacaDariUrl, buatQuery, inisial };
}