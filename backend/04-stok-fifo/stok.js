// Logika stok gudang dengan metode FIFO (tanpa input/output file, supaya mudah diuji).

// 62000 -> "62.000"
function rupiah(angka) {
  return String(angka).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Parsing teks CSV: barang,tipe,jumlah,harga
// Baris kosong dan baris berawalan "#" diabaikan. Baris pertama (header) dilewati.
function parseTransaksi(teks) {
  const baris = teks.split(/\r?\n/).filter((b) => b.trim() !== "" && !b.trim().startsWith("#"));
  if (baris.length === 0) throw new Error("File transaksi kosong");

  const header = baris[0].split(",").map((h) => h.trim().toLowerCase());
  const idx = {};
  for (const k of ["barang", "tipe", "jumlah", "harga"]) {
    idx[k] = header.indexOf(k);
    if (idx[k] === -1) throw new Error(`Kolom "${k}" tidak ditemukan di header`);
  }

  return baris.slice(1).map((b) => {
    const c = b.split(",").map((x) => x.trim());
    return {
      barang: c[idx.barang] ?? "",
      tipe: (c[idx.tipe] ?? "").toUpperCase(),
      jumlah: c[idx.jumlah] ?? "",
      harga: c[idx.harga] ?? "",
    };
  });
}

// Proses semua transaksi berurutan. Hasil dikelompokkan per barang.
function prosesTransaksi(daftar) {
  const gudang = new Map(); // nama barang -> { batch: [{unit, harga}], riwayat: [], totalHpp }

  daftar.forEach((t, i) => {
    const nomor = i + 1;
    const nama = String(t.barang ?? "").trim();
    if (nama === "") {
      // tidak tahu masuk ke barang mana -> kelompok khusus
      catatDitolak(ambil(gudang, "(tanpa nama)"), nomor, t, "nama barang kosong");
      return;
    }
    const g = ambil(gudang, nama);

    const jumlah = Number(t.jumlah);
    if (t.tipe !== "MASUK" && t.tipe !== "KELUAR") {
      return catatDitolak(g, nomor, t, `tipe transaksi tidak dikenal "${t.tipe}"`);
    }
    if (String(t.jumlah).trim() === "" || !Number.isInteger(jumlah) || jumlah <= 0) {
      return catatDitolak(g, nomor, t, "jumlah harus bilangan bulat lebih dari 0");
    }

    if (t.tipe === "MASUK") {
      const harga = Number(t.harga);
      if (String(t.harga).trim() === "" || !Number.isInteger(harga) || harga < 0) {
        return catatDitolak(g, nomor, t, "harga beli harus bilangan bulat 0 atau lebih");
      }
      g.batch.push({ unit: jumlah, harga });
      g.riwayat.push({ nomor, tipe: "MASUK", jumlah, harga });
      return;
    }

    // KELUAR: cek stok DULU sebelum mengubah apa pun, supaya penolakan tidak merusak stok.
    const tersedia = g.batch.reduce((s, b) => s + b.unit, 0);
    if (jumlah > tersedia) {
      return catatDitolak(g, nomor, t, `stok tersedia hanya ${tersedia} unit`);
    }

    let sisa = jumlah;
    let hpp = 0;
    const rincian = [];
    while (sisa > 0) {
      const depan = g.batch[0]; // batch paling awal
      const ambilUnit = Math.min(sisa, depan.unit);
      hpp += ambilUnit * depan.harga;
      rincian.push({ unit: ambilUnit, harga: depan.harga });
      depan.unit -= ambilUnit;
      sisa -= ambilUnit;
      if (depan.unit === 0) g.batch.shift(); // batch habis -> buang
    }
    g.totalHpp += hpp;
    g.riwayat.push({ nomor, tipe: "KELUAR", jumlah, hpp, rincian });
  });

  const hasil = {};
  for (const [nama, g] of gudang) {
    hasil[nama] = {
      riwayat: g.riwayat,
      totalHpp: g.totalHpp,
      sisaStok: g.batch.map((b) => ({ unit: b.unit, harga: b.harga, nilai: b.unit * b.harga })),
    };
  }
  return hasil;
}

function ambil(gudang, nama) {
  if (!gudang.has(nama)) gudang.set(nama, { batch: [], riwayat: [], totalHpp: 0 });
  return gudang.get(nama);
}

function catatDitolak(g, nomor, t, alasan) {
  g.riwayat.push({ nomor, tipe: t.tipe || "?", jumlah: t.jumlah, ditolak: true, alasan });
}

// Susun laporan teks seperti contoh di soal.
function formatLaporan(hasil) {
  const baris = [];
  const namaList = Object.keys(hasil);
  const banyak = namaList.length > 1;
  let totalSemua = 0;

  for (const nama of namaList) {
    const h = hasil[nama];
    if (banyak || nama !== namaList[0]) baris.push("");
    if (banyak) baris.push(`=== ${nama} ===`);

    const tampil = h.riwayat.filter((r) => r.tipe === "KELUAR" || r.ditolak);
    const label = (r) => `Transaksi ${r.nomor} (${r.tipe} ${r.jumlah})`;
    const lebar = Math.max(0, ...tampil.map((r) => label(r).length));

    for (const r of tampil) {
      if (r.ditolak) {
        baris.push(`${label(r).padEnd(lebar)}: DITOLAK, ${r.alasan}`);
      } else {
        const rincian = r.rincian.map((x) => `${x.unit} x ${rupiah(x.harga)}`).join(" + ");
        baris.push(`${label(r).padEnd(lebar)}: HPP = ${rupiah(r.hpp)}   (${rincian})`);
      }
    }

    baris.push(`Total HPP   : ${rupiah(h.totalHpp)}`);
    if (h.sisaStok.length === 0) {
      baris.push("Sisa stok   : 0 unit (habis)");
    } else {
      const unit = h.sisaStok.reduce((s, b) => s + b.unit, 0);
      const nilai = h.sisaStok.reduce((s, b) => s + b.nilai, 0);
      const perBatch = h.sisaStok.map((b) => `${b.unit} x ${rupiah(b.harga)} = ${rupiah(b.nilai)}`);
      baris.push(`Sisa stok   : ${unit} unit (${perBatch.join(" ; ")})`);
      if (h.sisaStok.length > 1) baris.push(`Nilai stok  : ${rupiah(nilai)}`);
    }
    totalSemua += h.totalHpp;
  }

  if (banyak) {
    baris.push("");
    baris.push(`TOTAL HPP SEMUA BARANG : ${rupiah(totalSemua)}`);
  }
  return baris.join("\n");
}

module.exports = { parseTransaksi, prosesTransaksi, formatLaporan, rupiah };