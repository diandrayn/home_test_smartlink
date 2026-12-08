// Logika penjadwalan ruang meeting (tanpa input/output, supaya mudah diuji).

const JAM_BUKA = 8 * 60;   // 08:00 dalam menit
const JAM_TUTUP = 17 * 60; // 17:00 dalam menit

// "09:30" -> 570 (menit sejak tengah malam). Melempar error kalau format salah.
function keMenit(teks) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(teks).trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) {
    throw new Error(`Format jam tidak valid: "${teks}" (harus HH:MM)`);
  }
  return Number(m[1]) * 60 + Number(m[2]);
}

// 660 -> "11:00"
function keJam(menit) {
  const h = String(Math.floor(menit / 60)).padStart(2, "0");
  const m = String(menit % 60).padStart(2, "0");
  return `${h}:${m}`;
}

// Ubah data mentah jadi data dengan waktu dalam menit, sekaligus validasi.
function siapkan(data) {
  return data.map((b) => {
    const mulai = keMenit(b.mulai);
    const selesai = keMenit(b.selesai);
    if (mulai >= selesai) {
      throw new Error(`Pemesanan ${b.id}: jam mulai harus lebih awal dari jam selesai`);
    }
    return { id: b.id, ruang: b.ruang, mulai, selesai };
  });
}

// ---------- Bagian 1: deteksi bentrok ----------
// Bentrok = ruang sama DAN saling tumpang tindih.
// Pakai "<" (bukan "<=") supaya yang hanya bersambung tidak dianggap bentrok.
function cariBentrok(data) {
  const list = siapkan(data);
  const hasil = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (a.ruang === b.ruang && a.mulai < b.selesai && b.mulai < a.selesai) {
        hasil.push([a.id, b.id]);
      }
    }
  }
  return hasil;
}

// ---------- Bagian 2: cari jadwal kosong paling awal ----------
function cariSlotKosong(data, ruang, durasi) {
  if (!Number.isInteger(durasi) || durasi <= 0) {
    throw new Error("Durasi harus berupa bilangan bulat positif (menit)");
  }

  // Ambil booking ruang itu saja, urutkan berdasarkan jam mulai.
  const list = siapkan(data)
    .filter((b) => b.ruang === ruang)
    .sort((a, b) => a.mulai - b.mulai);

  // "cursor" = titik paling awal yang masih mungkin kosong.
  let cursor = JAM_BUKA;
  for (const b of list) {
    if (b.mulai - cursor >= durasi) break; // celah sebelum booking ini cukup
    cursor = Math.max(cursor, b.selesai);  // max: menangani booking yang tumpang tindih
  }

  if (cursor + durasi <= JAM_TUTUP) {
    return { mulai: keJam(cursor), selesai: keJam(cursor + durasi) };
  }
  return { pesan: `Ruangan ${ruang} penuh, tidak ada slot ${durasi} menit pada 08:00-17:00` };
}

module.exports = { cariBentrok, cariSlotKosong, keMenit, keJam };