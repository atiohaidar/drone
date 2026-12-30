// Lokasi.js: daftar tempat dan pilihannya. Dimuat paling awal (sebelum mutu.js), langsung jalan tanpa menunggu apa pun.
//   Urutan memilih: ?lokasi=ID di alamat, lalu pilihan tersimpan, lalu bawaan. ID tak dikenal = bawaan, tanpa galat.
//   Lokasi.p = tempat yang dimuat sekarang. Isinya dari aset/lokasi/ID/tempat.js; arti tiap kunci dan cara menambah tempat ada di aset/lokasi/README.md
window.Lokasi = (() => {
  const BAWAAN = 'lembah-kereta',
    SIMPAN = 'drone-lokasi',
    D = Object.fromEntries(
      DaftarTempat.map(t => [t.nama, Object.assign(t, { dasar: 'aset/lokasi/' + t.nama + '/' })]),
    ),
    punya = id => Object.prototype.hasOwnProperty.call(D, id);
  let n = null;
  try {
    n = new URLSearchParams(location.search).get('lokasi');
    if (n === null) n = localStorage.getItem(SIMPAN);
  } catch (e) {}
  if (!punya(n)) n = BAWAAN;
  const L = {
    nama: n,
    p: D[n],
    ukuran: D[n].ukuran || 960,
    bawaan: n === BAWAAN,
    semua: D,
    daftar: Object.keys(D)
      .filter(k => !D[k].uji || k === n)
      .map(k => ({ nama: k, judul: D[k].judul, ket: D[k].ket })), // yang boleh ditawarkan di layar
    pakai: id => (punya(id) ? id : BAWAAN),
    ingat(id) {
      try {
        localStorage.setItem(SIMPAN, id);
      } catch (e) {}
      return id;
    },
    // alamat halaman ini dengan tempat lain. mutu diisi = layar awal dilewati (mutu.js membuang tandanya sesudah masuk)
    alamat(id, mutu) {
      // bawa = sedang main bareng dan sengaja pindah tempat, jadi jangan ditarik balik ke tempat teman
      const u = new URL(location.href);
      u.searchParams.set('lokasi', id);
      if (u.searchParams.has('ruang') || u.searchParams.has('online')) u.searchParams.set('bawa', '1');
      if (mutu) {
        u.searchParams.set('grafik', mutu);
        u.searchParams.set('lanjut', '1');
      }
      return u;
    },
    ganti(id) {
      if (!punya(id) || id === n) return;
      let simpan = false;
      try {
        localStorage.setItem(SIMPAN, id);
        simpan = localStorage.getItem(SIMPAN) === id;
      } catch (e) {}
      const u = L.alamat(id);
      if (simpan) u.searchParams.delete('lokasi');
      history.replaceState(null, '', u);
      location.reload();
    },
    kunci: s => (n === BAWAAN ? s : s + ':' + n),
  }; // nama simpanan per tempat (bintang foto, tangga kelancaran)
  return L;
})();
