// Suasana.js: SATU patokan cahaya dan udara untuk semua modul. Dimuat paling awal. Ganti waktu = simpan pilihan lalu muat ulang, karena bayangan, warna sawah, dan butiran tanah dipanggang sekali saat muat.
//   arah = KE matahari (x timur, y atas, z selatan). matahari, langit, pantul = kuat cahaya (1 = tanah mendatar pada siang biasa). kabut, haze, fogD, fogK = rumus kabut KONTRAK.
//   Warna langit dan awan per suasana ada di tanah.js, warna akhir per suasana ada di lensa.js; keduanya memilih menurut Suasana.nama.
window.Suasana = (() => {
  const n3 = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const D = {
    siang: { judul: 'Siang cerah', arah: n3([.622, .750, -.225]), matahari: [1.02, .93, .81], langit: [.37, .43, .51], pantul: [.21, .20, .165], kabut: [.76, .82, .875], haze: .00050, fogD: .00022, fogK: .022 },
    sore: { judul: 'Sore keemasan', arah: n3([-.905, .285, -.325]), matahari: [2.02, 1.55, 1.08], langit: [.43, .48, .58], pantul: [.29, .27, .24], kabut: [.86, .80, .74], haze: .00070, fogD: .00030, fogK: .022 },
    asli: { judul: 'Berkabut, seperti rekaman', arah: n3([.622, .750, -.225]), matahari: [.880, .787, .707], langit: [.34, .41, .47], pantul: [.135, .122, .105], kabut: [.78, .81, .84], haze: .00105, fogD: .0001, fogK: .03 }
  };
  // tempat lain membawa arah matahari dan udara rekamannya sendiri (lokasi.js). Sore tetap, supaya sorenya sama di mana pun
  const L = window.Lokasi, P = L && L.p || {}; if (P.arah) D.siang.arah = D.asli.arah = n3(P.arah); for (const k in P.suasana || {}) if (D[k]) Object.assign(D[k], P.suasana[k]);
  let n = null; try { n = new URLSearchParams(location.search).get('suasana') || localStorage.getItem('drone-suasana'); } catch (e) { }
  if (!D[n]) n = 'siang';          // bawaan semua tempat: siang cerah. 'asli' = seperti rekamannya
  return { nama: n, daftar: Object.keys(D).map(k => ({ nama: k, judul: D[k].judul })), semua: D, ...D[n], ganti(k) { if (!D[k] || k === n) return; try { localStorage.setItem('drone-suasana', k); } catch (e) { } const u = new URL(location.href); u.searchParams.delete('suasana'); history.replaceState(null, '', u); location.reload(); } };
})();
