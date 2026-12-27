// Lokasi.js: daftar tempat dan pilihannya. Dimuat paling awal (sebelum mutu.js), langsung jalan tanpa menunggu apa pun.
//   Urutan memilih: ?lokasi=ID di alamat, lalu pilihan tersimpan, lalu bawaan. ID tak dikenal = bawaan, tanpa galat.
//   Lokasi.p = tempat yang dimuat sekarang: judul, ket, dasar (folder paket), arah (KE matahari, x timur y atas z selatan), suasana (timpaan setelan suasana.js), ukuran (sisi peta dalam meter, bawaan 960, harus sama dengan peta.json, 960 sampai 1400), modul (berkas tambahan di aset/modul/), medan ('bukit' = tebakan untuk tanah.js, isinya tetap menurut paket).
//   uji: 1 = belum selesai, tidak ditawarkan di layar, hanya lewat alamat.
// Menambah tempat: satu butir di D dan satu folder paket (alat/paket.py, versi 2). Isi tempat ditulis di peta.json, bukan di sini.
window.Lokasi = (() => {
  const BAWAAN = 'lembah-kereta', SIMPAN = 'drone-lokasi', D = {
    'lembah-kereta': { judul: 'Tikungan Padalarang', ket: 'Tikungan rel besar, sawah, dan pabrik.', dasar: 'aset/peta/' },
    'lembah-jembatan': { judul: 'Jembatan Cikubang', ket: 'Jembatan baja panjang, tol tinggi, dan Stasiun Sasaksaat.', dasar: 'aset/lokasi/lembah-jembatan/', ukuran: 1400, medan: 'bukit', modul: ['jembatan', 'stasiun'], arah: [-.83, .52, -.19], suasana: { asli: { kabut: [.77, .80, .83], haze: .00075, matahari: [1.12, .93, .74], langit: [.33, .39, .47] } } },
    'viaduk-sawah': { judul: 'Jembatan Cimeta', ket: 'Jembatan kereta melengkung di atas sawah.', dasar: 'aset/lokasi/viaduk-sawah/', ukuran: 1280, medan: 'bukit', modul: ['jembatan', 'stasiun'], arah: [.80, .55, -.29], suasana: { asli: { arah: [.92, .30, -.33], matahari: [2.42, 1.82, 1.25], langit: [.69, .68, .69], pantul: [.23, .19, .14], kabut: [.85, .82, .85], haze: .0022 } } },
    'stasiun-lereng': { judul: 'Stasiun Cilame', ket: 'Stasiun kecil di lereng dan dua jembatan baja.', dasar: 'aset/lokasi/stasiun-lereng/', ukuran: 1280, medan: 'bukit', modul: ['jembatan', 'stasiun'], arah: [.65, .65, -.39], suasana: { asli: { kabut: [.86, .87, .87], haze: .0019, matahari: [1.16, 1.06, .92], langit: [.50, .54, .59] } } },
    'kampus': { judul: 'Kampus Tel-U', ket: 'Menara kaca, asrama, danau, dan kanopi panggung.', dasar: 'aset/lokasi/kampus/', modul: ['kampus'], lantaiUtuh: 1, lantai: [-212, -250, 84], arah: [.74, .60, .28] }
  }, punya = id => Object.prototype.hasOwnProperty.call(D, id);
  let n = null; try { n = new URLSearchParams(location.search).get('lokasi'); if (n === null) n = localStorage.getItem(SIMPAN); } catch (e) { }
  if (!punya(n)) n = BAWAAN;
  const L = { nama: n, p: D[n], ukuran: D[n].ukuran || 960, bawaan: n === BAWAAN, semua: D,
    daftar: Object.keys(D).filter(k => !D[k].uji || k === n).map(k => ({ nama: k, judul: D[k].judul, ket: D[k].ket })),          // yang boleh ditawarkan di layar
    pakai: id => punya(id) ? id : BAWAAN,
    ingat(id) { try { localStorage.setItem(SIMPAN, id); } catch (e) { } return id; },
    // alamat halaman ini dengan tempat lain. mutu diisi = layar awal dilewati (mutu.js membuang tandanya sesudah masuk)
    alamat(id, mutu) {          // bawa = sedang main bareng dan sengaja pindah tempat, jadi jangan ditarik balik ke tempat teman
      const u = new URL(location.href); u.searchParams.set('lokasi', id); if (u.searchParams.has('ruang') || u.searchParams.has('online')) u.searchParams.set('bawa', '1'); if (mutu) { u.searchParams.set('grafik', mutu); u.searchParams.set('lanjut', '1'); } return u; },
    ganti(id) { if (!punya(id) || id === n) return; let simpan = false; try { localStorage.setItem(SIMPAN, id); simpan = localStorage.getItem(SIMPAN) === id; } catch (e) { } const u = L.alamat(id); if (simpan) u.searchParams.delete('lokasi'); history.replaceState(null, '', u); location.reload(); },
    kunci: s => n === BAWAAN ? s : s + ':' + n };          // nama simpanan per tempat (bintang foto, tangga kelancaran)
  return L;
})();
