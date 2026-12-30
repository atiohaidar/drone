// Suasana.js: SATU patokan cahaya dan udara untuk semua modul. Dimuat paling awal. Ganti waktu = simpan pilihan lalu muat ulang, karena bayangan, warna sawah, dan butiran tanah dipanggang sekali saat muat.
//   arah = KE matahari (x timur, y atas, z selatan). matahari, langit, pantul = kuat cahaya (1 = tanah mendatar pada siang biasa). kabut, haze, fogD, fogK = rumus kabut KONTRAK.
//   Warna langit dan awan per suasana ada di tanah/index.js, warna akhir per suasana ada di lensa.js; keduanya memilih menurut Suasana.nama.
window.Suasana = (() => {
  const n3 = a => {
    const l = Math.hypot(...a);
    return a.map(v => v / l);
  };
  const D = {
    siang: {
      judul: 'Siang cerah',
      arah: n3([0.622, 0.75, -0.225]),
      matahari: [1.02, 0.93, 0.81],
      langit: [0.37, 0.43, 0.51],
      pantul: [0.21, 0.2, 0.165],
      kabut: [0.76, 0.82, 0.875],
      haze: 0.0005,
      fogD: 0.00022,
      fogK: 0.022,
    },
    sore: {
      judul: 'Sore keemasan',
      arah: n3([-0.905, 0.285, -0.325]),
      matahari: [2.02, 1.55, 1.08],
      langit: [0.43, 0.48, 0.58],
      pantul: [0.29, 0.27, 0.24],
      kabut: [0.86, 0.8, 0.74],
      haze: 0.0007,
      fogD: 0.0003,
      fogK: 0.022,
    },
    asli: {
      judul: 'Berkabut, seperti rekaman',
      arah: n3([0.622, 0.75, -0.225]),
      matahari: [0.88, 0.787, 0.707],
      langit: [0.34, 0.41, 0.47],
      pantul: [0.135, 0.122, 0.105],
      kabut: [0.78, 0.81, 0.84],
      haze: 0.00105,
      fogD: 0.0001,
      fogK: 0.03,
    },
  };
  // tempat lain membawa arah matahari dan udara rekamannya sendiri (lokasi.js). Sore tetap, supaya sorenya sama di mana pun
  const L = window.Lokasi,
    P = (L && L.p) || {};
  if (P.arah) D.siang.arah = D.asli.arah = n3(P.arah);
  for (const k in P.suasana || {}) if (D[k]) Object.assign(D[k], P.suasana[k]);
  let n = null;
  try {
    n = new URLSearchParams(location.search).get('suasana') || localStorage.getItem('drone-suasana');
  } catch (e) {}
  if (!D[n]) n = 'siang'; // bawaan semua tempat: siang cerah. 'asli' = seperti rekamannya
  return {
    nama: n,
    daftar: Object.keys(D).map(k => ({ nama: k, judul: D[k].judul })),
    semua: D,
    ...D[n],
    ganti(k) {
      if (!D[k] || k === n) return;
      try {
        localStorage.setItem('drone-suasana', k);
      } catch (e) {}
      const u = new URL(location.href);
      u.searchParams.delete('suasana');
      history.replaceState(null, '', u);
      location.reload();
    },
  };
})();
