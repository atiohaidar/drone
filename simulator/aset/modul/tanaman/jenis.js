// JENIS: daftar pohon, ukuran, dan gambarnya. Menambah atau mengatur jenis pohon di sini.
import { ATLAS } from './data.js';

// ---------- jenis ----------
// rupa: model pohon di atlas (s_ samping, a_ serong dari atas) dan di POLA (dahan + letak gugus daun untuk pohon dekat, dari model yang sama). atas: gambar dari atas. k: pengali ukuran.
// Ukuran meter tiap gambar ada di ATLAS.m = [lebar, tinggi pusat gambar, tinggi pohon]. Warna semua rupa satu jenis disamakan ke rata-ratanya (J.rata), beda antar pohon diatur warna tiap pohon.
const JENIS = {
  mangga: {
    rupa: ['mangga1', 'mangga2', 'campur2'],
    atas: 'mangga1',
    tajuk: { bentuk: 'kubah', g: ['g_lebat1', 'g_lebat2', 'g_daun1'] },
    batang: [0.34],
  },
  gelap: {
    rupa: ['campur1', 'mangga2', 'campur4'],
    atas: 'campur1',
    tajuk: { bentuk: 'kubah', g: ['g_daun1', 'g_lebat2', 'g_daun1'] },
    batang: [0.36],
  },
  lebat: {
    rupa: ['campur2', 'campur3', 'mangga1'],
    atas: 'campur2',
    k: 1.08,
    tajuk: { bentuk: 'kubah', g: ['g_lebat2', 'g_daun1', 'g_lebat1'] },
    batang: [0.4],
  },
  terang: {
    rupa: ['campur4', 'campur1', 'campur3'],
    atas: 'campur1',
    k: 0.77,
    tajuk: { bentuk: 'kubah', g: ['g_daun2', 'g_daun1', 'g_daun2'] },
    batang: [0.24],
  },
  rindang: {
    rupa: ['campur3', 'campur2', 'campur4', 'campur1'],
    atas: 'campur2',
    tajuk: { bentuk: 'kubah', g: ['g_daun2', 'g_daun1', 'g_daun2'] },
    batang: [0.32],
  },
  trembesi: {
    rupa: ['trembesi1', 'trembesi2'],
    atas: 'trembesi1',
    tajuk: { bentuk: 'payung', g: ['g_sengon1'] },
    batang: [0.42],
  },
  tinggi: {
    rupa: ['tinggi1', 'tinggi2'],
    atas: 'tinggi1',
    tajuk: { bentuk: 'kolom', g: ['g_daun1', 'g_lebat2', 'g_daun2'] },
    batang: [0.32],
  },
  muda: {
    utuh: 1,
    rupa: ['muda1', 'muda2'],
    tajuk: { bentuk: 'tunas', g: ['g_daun1', 'g_daun2', 'g_daun2'] },
    batang: [0.075],
  },
  sengon: {
    utuh: 1,
    rupa: ['sengon1', 'sengon2'],
    atas: 'sengon1',
    tajuk: { bentuk: 'lapis', g: ['g_sengon1'] },
    batang: [0.24],
  },
  bambu: {
    rupa: ['bambu1', 'bambu2'],
    atas: 'bambu1',
    tajuk: { bentuk: 'bambu', g: ['g_bambu'] },
    batang: [0.05],
  },
  pisang: { w: [0.72, 0.85, 0.64], sel: ['a_pisang', 'a_pisang', 't_pisang'], l: [7, 7.2, 7], pisang: 1 },
  kelapa: { utuh: 1, w: [0.86, 0.92, 0.92], rupa: ['kelapa1', 'kelapa2'], atas: 'kelapa1', kelapa: 1 },
  kering: { w: [0.95, 1.04, 0.98], rupa: ['kering1', 'kering2'], polos: 1 }, // gundul: dahan sampai ranting terkecil
  semak: {
    rupa: ['semak1', 'semak2', 'semak3'],
    tajuk: { bentuk: 'semak', g: ['g_daun1', 'g_daun2', 'g_daun1', 'g_daun2'] },
  },
  semakkering: {
    w: [0.98, 1.08, 0.92],
    rupa: ['semakkering'],
    tajuk: { bentuk: 'semak', g: ['g_daun2', 'g_daun2', 'g_daun1'] },
  },
  ranggas: { rupa: ['ranggas1'], polos: 1 }, // tinggal sebagian daun, cokelat kusam
  ilalang: { w: [0.8, 0.88, 0.84], rupa: ['alang3', 'alang1', 'alang2'], k: 1.15, polos: 1, rumpun: 1.1 },
  belukar: {
    w: [0.92, 0.92, 0.9],
    rendah: 1,
    utuh: 1,
    k: 1.2,
    rupa: ['semak2', 'semak1', 'semak3'],
    tajuk: { bentuk: 'semak', g: ['g_daun2', 'g_daun1', 'g_daun2', 'g_daun1'] },
  }, // semak bawah lebar untuk kaki sabuk pohon
  alang: { w: [0.7, 0.86, 0.74], rupa: ['alang2', 'alang1', 'alang3'], k: 1.25, polos: 1, rumpun: 0.8 },
};
// RUPA = satu baris per gambar pohon; IDX[jenis] = baris pertama jenis itu, varian(t) = selisihnya untuk satu pohon
const NAMA = Object.keys(JENIS),
  IDX = {},
  RUPA = [];
NAMA.forEach(n => {
  const J = JENIS[n],
    k = J.k || 1,
    ada = q => ATLAS[q];
  IDX[n] = RUPA.length;
  J.nv = J.rupa ? J.rupa.length : 1;
  for (let v = 0; v < J.nv; v++) {
    const r = J.rupa && J.rupa[v],
      sel = r
        ? [
            's_' + r,
            ada('a_' + r) ? 'a_' + r : 's_' + r,
            J.atas ? 't_' + J.atas : ada('a_' + r) ? 'a_' + r : 's_' + r,
          ]
        : J.sel,
      l = r ? sel.map(q => ATLAS[q].m[0] * k) : J.l;
    RUPA.push({ jenis: n, r, sel, l });
    if (!v) {
      J.sel = sel;
      J.l = l;
    }
  }
});
// Sebutan pohon untuk paket (kolom ke-8 tiap pohon, paket.jenisPohon, atau tanaman.isi). j = model yang dipakai, warna = warna tajuk rata-rata menurut rekaman, lb = kali lebar, sendiri = tidak digabung jadi gerombol di jauh.
// Nama di JENIS (pisang, kelapa, trembesi, semak, alang, ...) juga boleh dipakai langsung
const SEBUTAN = {
  bambu: {
    j: ['bambu'],
    warna: [
      [0.265, 0.31, 0.13],
      [0.29, 0.325, 0.14],
      [0.24, 0.29, 0.125],
      [0.32, 0.335, 0.15],
    ],
    rumpun: 1,
    lb: 1.12,
  },
  bulat: {
    j: ['mangga', 'lebat', 'gelap', 'mangga'],
    warna: [
      [0.225, 0.275, 0.125],
      [0.205, 0.26, 0.12],
      [0.25, 0.29, 0.14],
    ],
    lb: 1.08,
  },
  bulatMuda: {
    j: ['mangga', 'lebat', 'mangga'],
    warna: [
      [0.255, 0.375, 0.105],
      [0.27, 0.37, 0.115],
      [0.235, 0.345, 0.1],
    ],
    lb: 1.08,
  },
  kayu: {
    j: ['tinggi', 'gelap', 'tinggi', 'sengon', 'rindang'],
    warna: [
      [0.215, 0.255, 0.145],
      [0.235, 0.265, 0.16],
      [0.2, 0.24, 0.14],
      [0.255, 0.28, 0.165],
    ],
    lb: 0.92,
  },
  karet: {
    j: ['sengon', 'kering', 'sengon', 'ranggas', 'tinggi', 'sengon', 'kering', 'tinggi'],
    warna: [
      [0.265, 0.3, 0.2],
      [0.25, 0.275, 0.19],
      [0.285, 0.3, 0.215],
    ],
    kayu: [0.43, 0.41, 0.36],
    lb: 0.7,
    sendiri: 1,
  },
  sengon: {
    j: ['sengon', 'trembesi', 'sengon'],
    warna: [
      [0.27, 0.33, 0.15],
      [0.29, 0.335, 0.165],
    ],
    lb: 1,
  },
  payung: { j: ['trembesi'], warna: [[0.265, 0.315, 0.145]], lb: 1.1 },
  gundul: { j: ['kering'], warna: [[0.56, 0.52, 0.47]], kayu: [0.56, 0.52, 0.47], lb: 0.8 },
};

export { JENIS, IDX, NAMA, RUPA, SEBUTAN };
