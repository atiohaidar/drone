// Ukuran peta, corak tiap suasana, dan pembantu angka.

const UK = window.Lokasi ? Lokasi.ukuran : 960,
  LB = UK / 2 - 480,
  N = 1024,
  SEL = UK / N,
  SG = Number.isInteger(SEL) ? SEL + '.' : SEL,
  B = BABYLON,
  TK = 5,
  LUAR = [760 + LB, 1500 + LB, 1190 + LB],
  JAUH = [850 + LB, 1150 + LB],
  TEPI = [545 + LB, 660 + LB]; // UK = sisi peta (lokasi.js). LB = lebihnya dari peta 960: semua jarak di luar peta mundur sejauh itu
const DT = 3072; // satu ulangan gambar dataran (m)
const BARIS = 0.27; // jarak antar baris padi (m); garis tengah baris di kelipatannya dari titik (0,0)
const PETAK_PADI = [6.4, 24],
  RUMPUN = 32; // satu ulangan tekstur padi: panjang searah baris (m), jumlah baris; rumpun per baris (tiap 20 cm)
// Warna langit per suasana (warna layar). kaki = cakrawala: membelakangi matahari, ke arah matahari (di samping = kabut dari Suasana). tipis = kabut tipis di depan benda dekat, lebih biru.
//   tengah dan puncak langit: [membelakangi, ke arah matahari]. cahaya = lingkar di sekitar matahari. awan: sisi terang, sisi teduh, dan alas.
const RUPA = {
    siang: {
      kaki: [
        [0.755, 0.82, 0.875],
        [0.87, 0.895, 0.915],
      ],
      tipis: [
        [0.52, 0.625, 0.745],
        [0.66, 0.725, 0.79],
      ],
      tengah: [
        [0.52, 0.68, 0.83],
        [0.62, 0.745, 0.865],
      ],
      puncak: [
        [0.23, 0.4, 0.62],
        [0.3, 0.47, 0.68],
      ],
      naik: [0.15, 0.05, 0.72],
      cahaya: [1, 0.985, 0.94],
      lingkar: [0.3, 0.5],
      awan: [
        [1, 0.99, 0.965],
        [0.665, 0.725, 0.81],
        [0.5, 0.565, 0.665],
      ],
      bukit: [0.17, 0.25, 0.16],
      dataran: [0.36, 0.42, 0.24],
    },
    sore: {
      kaki: [
        [0.74, 0.715, 0.715],
        [0.95, 0.84, 0.71],
      ],
      tipis: [
        [0.52, 0.55, 0.62],
        [0.8, 0.68, 0.54],
      ],
      tengah: [
        [0.58, 0.645, 0.735],
        [0.9, 0.775, 0.63],
      ],
      puncak: [
        [0.25, 0.375, 0.56],
        [0.38, 0.48, 0.62],
      ],
      naik: [0.2, 0.1, 0.7],
      cahaya: [1, 0.93, 0.76],
      lingkar: [0.26, 0.58],
      awan: [
        [1, 0.89, 0.74],
        [0.6, 0.575, 0.615],
        [0.43, 0.44, 0.51],
      ],
      bukit: [0.21, 0.19, 0.19],
      dataran: [0.4, 0.36, 0.22],
    },
  },
  NAMA = window.Suasana ? Suasana.nama : 'asli',
  RP = RUPA[NAMA] || null,
  BUKIT = !!(window.Lokasi && Lokasi.p && Lokasi.p.medan === 'bukit'); // BUKIT: tanah aslinya sudah sampai 1,5 km, jadi punggung bukit di belakangnya harus lebih pudar dari tanah itu

// ---------- bahan yang dihitung sekali saat pasang ----------
const acak = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
function kemas(A, kanal, data, sebar) {
  // rata-rata tepat .5 dan sebaran tetap, supaya warna foto dari jauh tidak berubah
  let m = 0,
    s = 0;
  for (const v of A) m += v;
  m /= A.length;
  for (const v of A) s += (v - m) ** 2;
  s = Math.sqrt(s / A.length) || 1;
  let e = 0;
  for (let i = 0; i < A.length; i++) {
    A[i] = Math.max(0, Math.min(1, 0.5 + ((A[i] - m) / s) * sebar));
    e += A[i] - 0.5;
  }
  e /= A.length;
  for (let i = 0, j = kanal; i < A.length; i++, j += 4)
    data[j] = Math.max(0, Math.min(255, Math.round((A[i] - e) * 255)));
}
function halus(A, n, kali = 1) {
  // saring 1-2-1 dua arah
  const t = new Float32Array(n * n);
  while (kali--) {
    for (let y = 0; y < n; y++) {
      const o = y * n;
      for (let x = 0; x < n; x++)
        t[o + x] = (A[o + (x ? x - 1 : 0)] + 2 * A[o + x] + A[o + (x < n - 1 ? x + 1 : x)]) * 0.25;
    }
    for (let y = 0; y < n; y++) {
      const o = y * n,
        a = (y ? y - 1 : 0) * n,
        b = (y < n - 1 ? y + 1 : y) * n;
      for (let x = 0; x < n; x++) A[o + x] = (t[a + x] + 2 * t[o + x] + t[b + x]) * 0.25;
    }
  }
  return A;
}

export {
  LB,
  RP,
  UK,
  SG,
  N,
  DT,
  BUKIT,
  TK,
  JAUH,
  TEPI,
  BARIS,
  PETAK_PADI,
  acak,
  kemas,
  B,
  SEL,
  halus,
  NAMA,
  LUAR,
  RUMPUN,
};
