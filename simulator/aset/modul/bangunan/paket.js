// dariPaket: menyusun semua bangunan satu tempat dari peta.json.
import { Geo, searah } from './geo.js';
import {
  gabungTempat,
  rumahBesar,
  pondok,
  warungSeng,
  kiosHijau,
  atapAbu,
  rng,
  dindingnya,
  badan,
  bubung,
  pelana,
  pelanaZ,
  limas,
  kanopi,
  toren,
  pilih,
  LIS,
  TIPE,
  gaya,
  BAJA,
} from './rumah.js';
import { pelataran, gudangAbu, barak, petiKemas, pabrik, PUTAR, halamanPabrik } from './pabrik.js';
import { RATA, GENTENG, TUA, SENG, KUSEN } from './dasar.js';
import {
  menara,
  gudangUmum,
  PLASTIK,
  tong,
  BENDA,
  tiangListrik,
  contoh,
  tanam,
  gubuk,
  LENGAN,
  jemuran,
  tumpukBata,
  antena,
  pagarBambu,
  parabola,
  jemurGabah,
  LUAS,
  SET,
  cermin,
} from './benda.js';
import {
  sampel,
  ukuran,
  jalanTol,
  ekorTol,
  kulit,
  lalulintas,
  tingkatUntuk,
  hitungLod,
  tepiJalan,
} from './jalan.js';
import { KETAT, bentuk, KOTOR, susunanJaring, bahan, atlas, bahanAlfa } from './bahan.js';

// Seluruh gugus rumah besar pada denah hasil ukur; titik 0 = tengah dinding depan. Hasil: daftar kendaraan terparkir [x, y, z, putar, jenis, warna, skala]
const RUMAH = [
    ['rumahBesar', 0, 0, 0, 0],
    ['pelataran', 0, 0, 0, 0],
    ['pondok', -5.6, -1.3, 20.8, 0.05],
    ['warungSeng', 14.6, -2.8, 34.2, -0.06],
    ['gudangAbu', -18.4, 0, -14.4, 0.04],
    ['kiosHijau', 43.8, 0, -6.6, 0.03],
  ],
  BARAK = [
    [55.2, 0, 2.5, 1.4, 25.6, 1],
    [50.6, -1.2, 22.4, 1.1, 9, 1],
    [93.6, 0, 13.8, 1.43, 36, 2],
    [107.6, 0, 4.4, 1.41, 35, 2],
  ];
const PARKIR = [
  [28.8, 0, -0.4, 1.15, 4, [0.38, 0.55, 0.66], 0.8],
  [36, 0, 9.2, 1.22, 7, [0.7, 0.38, 0.17], 0.95],
  [40.9, 0, 10.6, 1.21, 7, [0.7, 0.38, 0.17], 1.04],
  [42, 0, -2.2, 0.05, 0, [0.95, 0.95, 0.95], 1],
  [43.5, 0, 2, -0.12, 0, [0.68, 0.7, 0.72], 1],
  [47, 0, 9.2, 0.5, 0, [0.95, 0.95, 0.94], 1],
];
function gugusRumah(g = new Geo(), pos = [0, 0, 0, 0]) {
  const F = { rumahBesar, pelataran, pondok, warungSeng, gudangAbu, kiosHijau },
    [X, Y, Z, R = 0] = pos,
    c = Math.cos(R),
    s = Math.sin(R);
  for (const [k, x, y, z, r] of RUMAH) {
    gabungTempat(g, pos, [x, y, z, r]);
    F[k](g);
  }
  for (const [x, y, z, r, L, n] of BARAK) {
    gabungTempat(g, pos, [x, y, z, r]);
    barak(g, L, n);
  }
  atapAbu(g, [X + c * -17.6 - s * 14, Y, Z + s * -17.6 + c * 14, R + 0.1]);
  g.tempat();
  return PARKIR.map(([x, y, z, r, j, w, k]) => {
    const a = X + c * x - s * z,
      b = Z + s * x + c * z;
    return [a, g.tanahAsli ? g.tanahAsli(a, b) : Y + y, b, R + r, j, w, k];
  });
}

// Alat bentuk untuk berkas benda (stasiun.js, jembatan.js)
const BENTUK = {
  badan,
  pelana,
  pelanaZ,
  limas,
  kanopi,
  toren,
  bubung,
  tiangListrik,
  menara,
  petiKemas,
  gudangUmum,
  kotakSeng: SENG,
  TUA,
  GENTENG,
  RATA,
  KUSEN,
  PLASTIK,
  benda: BENDA,
  tong,
  pilih,
  rng,
  dindingnya,
};

// ---------- semua bangunan dari paket peta ----------
const larik = s => (s.asArray ? s.asArray() : s.x === undefined ? s : [s.x, s.y, s.z]);
// Atap yang rata-ratanya paling dekat dengan warna paket, dipilih acak dari empat terdekat; pengalinya setengah jalan supaya tidak jenuh
function atapDari(w, R) {
  const N = Object.keys(RATA).filter(n =>
      (w[0] - w[2] > 0.1 ? /^(g\d+|m0)$/ : /^(z[0-8]|d0|g7|g8)$/).test(n),
    ),
    abu = w.reduce((a, b) => a + b) / 3,
    q = w.map(v => (abu + (v - abu) * 0.95) * 1.06),
    j = n => Math.hypot(...RATA[n].map((v, i) => (v - q[i]) * (i ? 1 : 1.3))),
    n = N.sort((a, b) => j(a) - j(b))[(R() * 4) | 0],
    m = RATA[n];
  return [n, q.map((v, i) => Math.max(0.72, Math.min(1.42, 1 + (v / m[i] - 1) * 0.8)))];
}
// Benda tambahan dari berkas lain: Bangunan.pembangun['jenis'] = (g, b, alat) => menambah segitiga ke Geo g. Kait: lihat 'benda baru' di dariPaket
//   b = butir J.benda atau satu bagian jalur; b.garis = titik tiap 1 m {x, y, z, tx, tz, s} (dari b.titik, atau b.jalur + dari, sampai, geser). f.denah(b) -> [x0, x1, z0, z1] = petak yang tidak boleh ditempati rumah dan barang
const pembangun = {};
// Tabung lintasan tiap 1 m. titik = [x, y, z] atau [x, z]; siku = sudut dibiarkan tajam (pagar)
function lintasan(titik, tinggi, siku) {
  const L = titik.map(p => (p.length > 2 ? [p[0], p[2], p[1]] : [p[0], p[1], 1e9])),
    tanpaY = L[0][2] > 1e8;
  if (tanpaY) for (const p of L) p[2] = 0;
  let O = [];
  if (siku) {
    let s = 0;
    for (let i = 1; i < L.length; i++) {
      const Q = sampel([L[i - 1], L[i]], 1);
      Q.forEach((q, k) => O.push({ ...q, s: q.s + s, sudut: k === 0 || k === Q.length - 1 }));
      s += Q.total;
    }
    O.total = s;
  } else {
    const Q = sampel(L, 1);
    O = Q;
  }
  if (tanpaY) for (const q of O) q.y = tinggi(q.x, q.z);
  return O;
}
const sepotong = (G, a = 0, b = 1e9) => {
  const O = G.filter(q => q.s >= a - 0.5 && q.s <= b + 0.5);
  O.total = O.length ? O[O.length - 1].s - O[0].s : 0;
  return O;
};
// paket = isi peta.json. opsi: tinggi(x,z) wajib; tertutup(x,z) = true di rel, tol, dan ruang gerbang (rumah dan benda lepas tidak ditaruh di sana); udara = {kabut, haze, fogD, fogK, sunDir, udaraArah}; dasar = folder atlas.jpg
// Hasil: { mesh, bahan, perbarui(waktu, mata), atur(udara), halangan(x, z, y?) -> y puncak atap atau undefined, segitiga(), gambar(), buang(), hitung }
function dariPaket(
  scene,
  paket,
  {
    tinggi,
    tertutup = () => false,
    udara = {},
    sunDir,
    dasar = 'aset/modul/',
    tekstur,
    uji = false,
    petak = 16,
    mobil = 400,
    rel: relJ = () => null,
    tabrak,
  } = {},
) {
  const g = new Geo(),
    kabel = new Geo(),
    B = paket.bangunan || [],
    J = paket.jalur || [],
    TOLNYA = J.filter(j => j.jenis === 'tol' && j.titik.length > 1),
    RELNYA = J.filter(j => j.jenis === 'rel'),
    hitung = { rumah: 0, lewat: 0 },
    parkir = [],
    sibuk = [],
    ATUR = paket.aturan || {},
    SGJ = new Map(),
    BB = paket.benda || [];
  const dudukan = (x, z, r = 4) => {
    const a = [tinggi(x, z), tinggi(x + r, z), tinggi(x - r, z), tinggi(x, z + r), tinggi(x, z - r)],
      lo = Math.min(...a),
      hi = Math.max(...a);
    return Math.min(lo + 1.4, lo + (hi - lo) * 0.7);
  };
  g.tanah = dudukan;
  g.tanahAsli = tinggi;
  // Arah putar tidak tertulis di paket.py, dan dua pembuat paket memakai tanda berbeda. Tanah di bawah rumah didatarkan, jadi tanda yang benar = tanah paling rata; kalau seri dipakai cara bangunan/index.js
  const rata = sg => {
      let j = 0;
      for (const b of B)
        if (b.jenis === 'rumah') {
          const c = Math.cos(b.putar),
            s = Math.sin(b.putar) * sg;
          let lo = 1e9,
            hi = -1e9;
          for (const u of [-0.48, 0, 0.48])
            for (const v of [-0.48, 0, 0.48]) {
              const p = u * b.lebar,
                q = v * b.panjang,
                y = tinggi(b.x + c * p - s * q, b.z + s * p + c * q);
              lo = Math.min(lo, y);
              hi = Math.max(hi, y);
            }
          j += hi - lo;
        }
      return j;
    },
    tanda = ATUR.putar || (rata(-1) < rata(1) * 0.8 ? -1 : 1);
  hitung.tanda = tanda;
  const lokal = (b, x, z) => {
      const c = Math.cos(b.r),
        s = Math.sin(b.r);
      return [c * (x - b.x) + s * (z - b.z), -s * (x - b.x) + c * (z - b.z)];
    },
    terpakai = (x, z, m = 0) =>
      sibuk.some(b => {
        const [u, v] = lokal(b, x, z);
        return u > b.a - m && u < b.b + m && v > b.c - m && v < b.d + m;
      });
  // 1. pabrik dan gugus rumah merah: letak dan putaran dari paket, bentuk dari model. x,z = titik 0 model, kecuali ukurannya cocok satu balai saja
  const pab = B.filter(b => b.jenis === 'pabrik').sort(
    (a, b) => b.lebar * b.panjang - a.lebar * a.panjang,
  )[0];
  if (pab) {
    let r = pab.putar * tanda,
      x = pab.x,
      z = pab.z;
    if (pab.lebar < 60 && pab.panjang > 50 && pab.panjang < 95) {
      const c = Math.cos(r),
        s = Math.sin(r),
        u = pab.lebar < 34 ? 12.7 : 21.35,
        v = -35.6;
      x -= c * u - s * v;
      z -= s * u + c * v;
    }
    const pos = [x, pab.y, z, r];
    pabrik(g, pos);
    g.posPabrik = pos;
    const a0 = g.k.length;
    parkir.push(...halamanPabrik(g, pos, (a, b) => !tertutup(a, b)));
    g.alatDiam = [a0, g.k.length];
    sibuk.push({ x, z, r, a: -4, b: 207, c: -166, d: 17 });
    hitung.pabrik = 1;
  }
  g.hias = new Geo();
  for (const b of B)
    if (b.jenis === 'gugusRumah') {
      const pos = [b.x, b.y, b.z, b.putar * tanda];
      parkir.push(...gugusRumah(g, pos));
      sibuk.push({ x: b.x, z: b.z, r: pos[3], a: -46, b: 114, c: -34, d: 36 });
      hitung.gugus = (hitung.gugus || 0) + 1;
    }
  for (const b of BB) {
    const f = pembangun[b.jenis],
      d = b.denah || (f && f.denah && f.denah(b));
    if (d && b.x !== undefined)
      sibuk.push({ x: b.x, z: b.z, r: b.putar || 0, a: d[0], b: d[1], c: d[2], d: d[3] });
  } // tempat benda baru dikosongkan dulu
  const urai = {},
    catat = n => {
      urai[n] = g.k.length - (urai._ || 0);
      urai._ = g.k.length;
    };
  catat('pabrik');
  // 2. rumah, gudang, gubuk, menara. Kampung aslinya berimpit: tiap rumah dibesarkan sampai hampir menyentuh tetangganya, lalu celah yang masih lebar diisi rumah kecil dan dapur
  const R2 = rng(4242),
    JL = J.filter(j => j.jenis === 'jalan'),
    jauhJalan = (x, z, m) =>
      !JL.some(j =>
        j.titik.some((p, i, L) => {
          const q = L[i + 1];
          if (!q || Math.abs(p[0] - x) + Math.abs(p[2] - z) > 60) return 0;
          const dx = q[0] - p[0],
            dz = q[2] - p[2],
            t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1)));
          return Math.hypot(p[0] + dx * t - x, p[2] + dz * t - z) < m + (j.lebar || 5.5) / 2;
        }),
      );
  const RM = B.map((b, i) => ({ ...b, i })),
    KP = RM.filter(b => b.jenis === 'rumah' && b.lebar * b.panjang <= 420),
    tindih = (a, b, m) => {
      const X = b.x - a.x,
        Z = b.z - a.z,
        r = (a.lebar + a.panjang + b.lebar + b.panjang) / 2;
      if (X * X + Z * Z > r * r) return false;
      for (const [p, q] of [
        [a, b],
        [b, a],
      ]) {
        const c = Math.cos(p.putar * tanda),
          s = Math.sin(p.putar * tanda),
          e = Math.cos(q.putar * tanda - p.putar * tanda),
          f = Math.sin(q.putar * tanda - p.putar * tanda),
          lu = (q.lebar / 2) * Math.abs(e) + (q.panjang / 2) * Math.abs(f),
          lv = (q.lebar / 2) * Math.abs(f) + (q.panjang / 2) * Math.abs(e);
        if (
          Math.abs(c * X + s * Z) > p.lebar / 2 + lu + m ||
          Math.abs(-s * X + c * Z) > p.panjang / 2 + lv + m
        )
          return false;
      }
      return true;
    };
  const muat = (b, m) => {
    const c = Math.cos(b.putar * tanda),
      s = Math.sin(b.putar * tanda);
    for (const u of [-0.5, 0, 0.5])
      for (const v of [-0.5, 0, 0.5]) {
        const x = b.x + c * u * b.lebar - s * v * b.panjang,
          z = b.z + s * u * b.lebar + c * v * b.panjang;
        if (tertutup(x, z) || terpakai(x, z) || !jauhJalan(x, z, 0.8)) return false;
      }
    return !KP.some(q => q !== b && tindih(b, q, m));
  };
  if (ATUR.rapatkan ?? 1)
    for (const sisi of ['lebar', 'panjang', 'lebar'])
      for (const b of KP) {
        const l = b[sisi],
          t = 1.12 + R2() * 0.3;
        for (let f = t; f > 1.02; f -= 0.07) {
          b[sisi] = l * f;
          if (muat(b, 0.25)) break;
          b[sisi] = l;
        }
      }
  const asal = KP.slice();
  hitung.sisipan = 0;
  for (const b of asal)
    for (let k = 0; k < 9 && hitung.sisipan < (ATUR.sisipan ?? 130); k++) {
      const r = b.putar * tanda,
        a = R2() * 6.283,
        d = 7.5 + R2() * 6,
        q = {
          jenis: 'rumah',
          x: b.x + Math.cos(a) * d,
          z: b.z + Math.sin(a) * d,
          lebar: 4.6 + R2() * 3,
          panjang: 4.8 + R2() * 3.4,
          tinggi: 3 + R2() * 1.7,
          putar: (r + (R2() - 0.5) * 0.3) * tanda,
          warna: R2() < 0.2 ? [0.6, 0.59, 0.57] : b.warna.map(v => v * (0.88 + R2() * 0.22)),
          i: 5000 + hitung.sisipan,
        };
      if (
        asal.filter(p => Math.hypot(p.x - q.x, p.z - q.z) < 26).length < 4 ||
        Math.abs(tinggi(q.x + 3, q.z) - tinggi(q.x - 3, q.z)) +
          Math.abs(tinggi(q.x, q.z + 3) - tinggi(q.x, q.z - 3)) >
          2.6 ||
        !muat(q, 0.35)
      )
        continue;
      KP.push(q);
      RM.push(q);
      hitung.sisipan++;
      break;
    }
  const rumahnya = [],
    duduknya = [],
    menaranya = [],
    JT = TIPE.map((t, i) => [t, i]);
  RM.forEach(b => {
    const i = b.i,
      r = b.putar * tanda,
      R = rng(i * 7717 + 3 + ((b.x * 13) | 0)),
      jn = b.jenis;
    if (jn === 'pabrik' || jn === 'gugusRumah') return;
    if (jn !== 'menara' && (tertutup(b.x, b.z) || terpakai(b.x, b.z))) {
      hitung.lewat++;
      return;
    }
    const c = Math.cos(r),
      s = Math.sin(r),
      H = [-0.5, 0, 0.5].flatMap(u =>
        [-0.5, 0, 0.5].map(v => {
          const p = u * b.lebar,
            q = v * b.panjang;
          return tinggi(b.x + c * p - s * q, b.z + s * p + c * q);
        }),
      ),
      lo = Math.min(...H),
      hi = Math.max(...H),
      duduk = dalam => Math.min(lo + dalam, lo + (hi - lo) * 0.75);
    if (jn === 'menara') {
      g.tempat(b.x, lo, b.z, r);
      menara(g, b.tinggi, b.lebar);
      menaranya.push({ ...b, y: lo, r });
    } else if (jn === 'gubuk') {
      g.tempat(b.x, duduk(0.9), b.z, r);
      gubuk(g, Math.max(2.2, b.lebar), Math.max(2.4, b.panjang), Math.max(2.3, Math.min(3.6, b.tinggi)), i);
    } else if (jn === 'gudang' || b.lebar * b.panjang > 420) {
      const [w, d, k] = b.lebar < b.panjang ? [b.lebar, b.panjang, 0] : [b.panjang, b.lebar, 1.5707963];
      g.tempat(b.x, duduk(2.6), b.z, r + k);
      gudangUmum(g, w, d, Math.max(3.4, b.tinggi), b.warna);
    } else {
      if (R() < 0.13) b.warna = [0.6, 0.59, 0.57];
      const merah = b.warna[0] - b.warna[2] >= 0.1;
      let m = 1e9,
        pl = 0,
        pr = 0;
      for (const [T, j] of JT)
        for (const k of [0, 1]) {
          const [w, d] = k ? [T.u[1], T.u[0]] : T.u,
            n =
              1.4 * Math.abs(Math.log(b.lebar / w)) +
              1.4 * Math.abs(Math.log(b.panjang / d)) +
              Math.abs(Math.log(b.tinggi / T.h)) +
              R() * 0.34 +
              (merah && (T.nama === 'gudangAsbes' || T.nama === 'kotakSeng') ? 0.9 : 0);
          if (n < m) {
            m = n;
            pl = j;
            pr = k;
          }
        }
      const T = TIPE[pl],
        J1 = (v, a, z) => Math.max(a, Math.min(z, v)),
        [w, d] = pr ? [b.panjang, b.lebar] : [b.lebar, b.panjang],
        sx = J1(w / T.u[0], 0.7, 1.5),
        sz = J1(d / T.u[1], 0.7, 1.5),
        sy = J1(b.tinggi / T.h, 0.74, 1.25),
        [atap, ta] = atapDari(b.warna, R),
        G = gaya(1 + ((R() * 99991) | 0)),
        abu = b.warna[0] - b.warna[2] < 0.1;
      const lt = duduk(2.2 * sy - 0.35);
      duduknya.push([lt - lo, hi - lt, 2.2 * sy]);
      g.tempat(b.x, lt, b.z, r + pr * 1.5707963 + (R() < 0.5 ? 3.14159265 : 0), sx, sy, sz);
      T.f(g, {
        ...G,
        atap,
        ta,
        ta2: ta.map(v => v * 0.88),
        atap2: R() < 0.72 ? atap : G.atap2,
        seng: abu ? atap : G.seng,
        lis: G.lis && G.lis !== LIS ? ta.map((v, q) => v * RATA[atap][q] * 0.7) : G.lis,
      });
      // rincian yang membuat rumah tidak seragam: dapur beratap seng di belakang, toren air
      if (R() < 0.34 && !tertutup(b.x, b.z)) {
        const q = 1.6 + R() * 1.2,
          l = T.u[0] * (0.35 + R() * 0.3),
          x = (R() - 0.5) * (T.u[0] - l) * 0.8,
          z = -T.u[1] / 2 - q / 2 + 0.54;
        badan(g, x, z, l, q, 2, { ...G, muka: 0 });
        kanopi(g, x, z + q / 2 + 0.1, l + 0.5, -q - 0.5, 2.55, 2.05, pilih(R, SENG), { t: G.ts, bibir: 0 });
      }
      if (R() < 0.22) {
        const x = T.u[0] / 2 + 0.9,
          z = (R() - 0.5) * 3;
        for (const [u, v] of [
          [-0.45, -0.45],
          [0.45, -0.45],
          [0.45, 0.45],
          [-0.45, 0.45],
        ])
          g.batang([x + u, -1.5, z + v], [x + u * 0.9, 3, z + v * 0.9], 0.1, BAJA, 3, 0.6);
        g.kotak(x, 2.95, z, 1.2, 0.1, 1.2, 'px', { t: [0.45, 0.43, 0.4], uk: 0.5 });
        toren(g, x, 3.05, z, G.wt);
      }
      rumahnya.push([b, i, r + pr * 1.5707963, w / 2, d / 2, lt + b.tinggi, T.nama, lt]);
      hitung.rumah++;
    }
  });
  const HIAS = g.hias;
  g.hias = null;
  catat('rumah');
  // halaman rumah: jemuran, bata, gerobak, motor. Hanya di tempat kosong, tiap benda duduk di tanahnya sendiri
  hitung.benda = 0;
  const kosong = (x, z, m, bebas, lewati) =>
    !tertutup(x, z) &&
    (bebas || !terpakai(x, z, m)) &&
    jauhJalan(x, z, m) &&
    !rumahnya.some(([q, , r, a, c], no) => {
      if (no === lewati) return 0;
      const X = x - q.x,
        Z = z - q.z;
      if (X * X + Z * Z > 225) return 0;
      const co = Math.cos(r),
        si = Math.sin(r);
      return Math.abs(co * X + si * Z) < a + m && Math.abs(-si * X + co * Z) < c + m;
    });
  (g.kotakRumah || []).forEach(([x, z, r, a, c, h], i) =>
    rumahnya.push([{ x, z }, 9000 + i, r, a, c, tinggi(x, z) + h, 'gugus', tinggi(x, z)]),
  );
  const JENISB = Object.keys(BENDA);
  rumahnya.forEach(([b, i, r, a, c, y, nama, lt], no) => {
    const R = rng(i * 977 + 5),
      co = Math.cos(r),
      si = Math.sin(r),
      di = (u, v) => [b.x + co * u - si * v, b.z + si * u + co * v],
      taruh = (p, m, f) => {
        if (R() > p) return;
        for (let k = 0; k < 5; k++) {
          const q = (R() * 4) | 0,
            l = m + 0.5 + R() * 0.8,
            [u, v] =
              q < 2
                ? [(q ? 1 : -1) * (a + l), (R() * 2 - 1) * c]
                : [(R() * 2 - 1) * a, (q > 2 ? 1 : -1) * (c + l)],
            [x, z] = di(u, v);
          if (!kosong(x, z, m, nama === 'gugus')) continue;
          f(x, tinggi(x, z), z, r + (q < 2 ? 1.5707963 : 0) + (R() - 0.5) * 0.5);
          hitung.benda++;
          return;
        }
      };
    // menempel dinding: 2 sampai 4 kumpulan barang di bawah tritisan
    for (let k = 0, ada = 0; k < 12 && ada < 1 + (i % 3); k++) {
      const q = (R() * 4) | 0,
        l = nama === 'gugus' ? 0.1 : -0.45,
        [u, v, h] =
          q === 0
            ? [a + l, (R() * 1.5 - 0.75) * c, -1.5708]
            : q === 1
              ? [-a - l, (R() * 1.5 - 0.75) * c, 1.5708]
              : q === 2
                ? [(R() * 1.5 - 0.75) * a, c + l, 0]
                : [(R() * 1.5 - 0.75) * a, -c - l, 3.14159],
        [x, z] = di(u + (q === 0 ? 0.9 : q === 1 ? -0.9 : 0), v + (q === 2 ? 0.9 : q === 3 ? -0.9 : 0));
      if (!kosong(x, z, 0.1, nama === 'gugus', no)) continue;
      const [X, Z] = di(u, v),
        Y = tinggi(X, Z);
      if (Y < lt - 1.6) continue;
      g.tempat(X, Math.max(Y, tinggi(x, z) - 0.1), Z, r + h);
      BENDA[JENISB[(R() * JENISB.length) | 0]](g, R);
      ada++;
      hitung.benda++;
    }
    if (R() < 0.25) {
      const [x, z] = di((R() - 0.5) * a, c * 0.5);
      g.tempat(x, 0, z, R() * 0.6);
      parabola(g, 0, y - 0.9, 0, R);
    }
    taruh(0.2, 0.5, (x, y, z, q) => {
      g.tempat(x, y, z, q);
      pagarBambu(g, 2.6 + R() * 2.4, R);
    });
    if (R() < 0.22 && nama !== 'gudangAsbes') {
      const [x, z] = di((R() - 0.5) * a, 0);
      g.tempat(x, 0, z, 0);
      antena(g, y - 0.3, R);
    }
    taruh(0.42, 0.9, (x, y, z, q) => {
      g.tempat(x, y, z, q);
      jemuran(g, R);
    });
    taruh(0.16, 0.8, (x, y, z, q) => {
      g.tempat(x, y, z, q);
      tumpukBata(g, R);
    });
    taruh(0.22, 0.7, (x, y, z, q) =>
      parkir.push([
        x,
        y,
        z,
        q,
        13,
        pilih(R, [
          [0.5, 0.1, 0.1],
          [0.15, 0.16, 0.2],
          [0.7, 0.7, 0.7],
          [0.2, 0.3, 0.5],
        ]),
      ]),
    );
    taruh(0.1, 1, (x, y, z, q) =>
      parkir.push([
        x,
        y,
        z,
        q,
        14,
        pilih(R, [
          [0.3, 0.5, 0.6],
          [0.7, 0.62, 0.45],
          [0.5, 0.62, 0.4],
        ]),
      ]),
    );
  });
  g.tempat();
  // tiang listrik kampung: tiap tiang dekat sekumpulan rumah, tersambung ke tiang terdekat dengan tiga kabel melendut, lalu kabel tipis ke rumah
  if (ATUR.tiangListrik ?? 1) {
    const R = rng(808),
      TL = [],
      kawat = (p, q, turun, t, n = 7) => {
        const P = f => [
          p[0] + (q[0] - p[0]) * f,
          p[1] + (q[1] - p[1]) * f - 4 * turun * f * (1 - f),
          p[2] + (q[2] - p[2]) * f,
        ];
        for (let k = 0; k < n; k++) kabel.batang(P(k / n), P((k + 1) / n), t, [0.1, 0.1, 0.11], 3, 9);
      };
    kabel.tempat();
    hitung.tiang = 0;
    const t0 = g.k.length;
    rumahnya.forEach(([b, , r, a, c, , nama], no) => {
      if (TL.length > 90 || TL.some(t => Math.hypot(t.x - b.x, t.z - b.z) < 27)) return;
      if (rumahnya.filter(q => Math.hypot(q[0].x - b.x, q[0].z - b.z) < 34).length < 3) return;
      const co = Math.cos(r),
        si = Math.sin(r);
      for (let k = 0; k < 10; k++) {
        const u = (k & 1 ? 1 : -1) * (a + 0.7 + k * 0.08),
          v = (k & 2 ? 1 : -1) * (c + 0.7 + k * 0.08),
          x = b.x + co * u - si * v,
          z = b.z + si * u + co * v;
        if (!kosong(x, z, 0.3, nama === 'gugus')) continue;
        TL.push({ x, z, y: tinggi(x, z), r: 0, s: [] });
        break;
      }
      void no;
    });
    const sb = [];
    TL.forEach((t, i) => {
      if (!i) return;
      const D = TL.map((q, j) => [Math.hypot(q.x - t.x, q.z - t.z), j])
        .filter(q => q[1] < i && q[0] < 75)
        .sort((p, q) => p[0] - q[0])
        .slice(0, i % 4 ? 1 : 2);
      for (const [, j] of D) {
        sb.push([i, j]);
        t.s.push(j);
        TL[j].s.push(i);
      }
    });
    TL.forEach((t, i) => {
      if (t.s.length) {
        const q = TL[t.s[0]];
        t.r = Math.atan2(q.z - t.z, q.x - t.x) + 1.5708;
      }
      g.tempat(t.x, t.y, t.z, t.r);
      tiangListrik(g, i % 7 === 3);
      hitung.tiang++;
    });
    for (const [i, j] of sb) {
      const p = TL[i],
        q = TL[j],
        d = Math.hypot(p.x - q.x, p.z - q.z),
        tn = Math.cos(p.r - q.r) < 0 ? -1 : 1;
      for (const e of [-0.7, 0, 0.7])
        kawat(
          [p.x + Math.cos(p.r) * e, p.y + 8.3, p.z + Math.sin(p.r) * e],
          [q.x + Math.cos(q.r) * e * tn, q.y + 8.3, q.z + Math.sin(q.r) * e * tn],
          (d * d) / 2600,
          0.013,
        );
      kawat([p.x, p.y + 7.2, p.z], [q.x, q.y + 7.2, q.z], (d * d) / 2000, 0.022);
    }
    rumahnya.forEach(([b, , r, a, , y]) => {
      let m = 26,
        k = -1;
      TL.forEach((t, j) => {
        const d = Math.hypot(t.x - b.x, t.z - b.z);
        if (d < m) {
          m = d;
          k = j;
        }
      });
      if (k < 0) return;
      const t = TL[k],
        s = Math.cos(r) * (t.x - b.x) + Math.sin(r) * (t.z - b.z) > 0 ? 1 : -1;
      kawat(
        [t.x, t.y + 7.1, t.z],
        [b.x + Math.cos(r) * a * 0.8 * s, y - (y - tinggi(b.x, b.z)) * 0.3, b.z + Math.sin(r) * a * 0.8 * s],
        (m * m) / 900,
        0.009,
        5,
      );
    });
    void R;
    g.tempat();
    hitung.tiang0 = [t0, g.k.length];
  }
  // pelataran depan rumah besar: gabah dijemur, jemuran, kursi, pot, motor, dan satu truk
  for (const b of B)
    if (b.jenis === 'gugusRumah' && g.yPelataran) {
      const r = b.putar * tanda,
        co = Math.cos(r),
        si = Math.sin(r),
        R = rng(515),
        [ya, yb] = g.yPelataran,
        W = (x, z, y, q = 0) => g.tempat(b.x + co * x - si * z, y, b.z + si * x + co * z, r + q);
      for (const [x, z, y, q, w, d] of [
        [-4.6, 9, ya, 0.06, 3.4, 5.2],
        [-0.6, 10.2, ya, -0.05, 3.2, 5],
        [19.5, 24, yb, 0.9, 5, 3.4],
        [14.5, 22.5, yb, 1.0, 5, 3.2],
      ]) {
        W(x, z, y, q);
        jemurGabah(g, w, d, R);
      }
      for (const [x, z, y, q, n] of [
        [-8.4, 0.75, ya, 0, 'pot'],
        [-2.6, 0.6, ya, 0, 'pot'],
        [2.5, 0.55, ya, 0, 'kursi'],
        [4.7, 0.6, ya, 0, 'pot'],
        [8.4, 0.55, ya, 0, 'gas'],
        [-6.6, 0.6, ya, 0, 'meja'],
        [0.6, 0.5, ya, 0, 'ember'],
        [-9.7, 5, ya, 1.57, 'kayu'],
        [-9.3, 10, ya, 1.57, 'karung'],
        [6.6, 10.3, ya, 2.1, 'kursi'],
      ]) {
        W(x, z, y, q);
        BENDA[n](g, R);
      }
      W(4.2, 6.2, ya, -0.5);
      jemuran(g, R);
      W(6.6, 4.4, ya, -0.4);
      jemuran(g, R);
      W(9, 24, yb, 0.3);
      jemuran(g, R);
      const pk = (x, z, y, q, ...s) =>
        parkir.push([b.x + co * x - si * z, y, b.z + si * x + co * z, r + q, ...s]);
      pk(24, 17, yb, 1.75, 3, [0.2, 0.34, 0.52]);
      pk(6.6, 1.7, ya, 1.9, 13, [0.5, 0.1, 0.1]);
      pk(7.5, 1.9, ya, 1.7, 13, [0.15, 0.16, 0.2]);
      pk(13, 27, yb, 0.4, 14, [0.3, 0.5, 0.6]);
      g.tempat();
    }
  catat('benda');
  // 3. kabel menara: tiga pasang + kawat tanah, menggantung, diteruskan lurus dengan tiga menara lagi di kedua ujung sampai hilang di kabut
  // 'saluran' di paket: kabel hanya antar menara sesaluran, menurut urutan di paket. menaraUjung: 0 = tanpa menara tambahan di luar
  const SAL = new Map();
  if (menaranya.some(m => m.saluran !== undefined))
    for (const m of menaranya) SAL.set(m.saluran, [...(SAL.get(m.saluran) || []), m]);
  else if (menaranya.length) SAL.set(0, menaranya);
  for (const K of SAL.values()) {
    if (K === menaranya) K.sort((a, b) => a.z - b.z || a.x - b.x);
    const ujung = (a, b) => {
        const l = Math.hypot(a.x - b.x, a.z - b.z) || 1,
          L = Math.max(240, Math.min(330, l));
        return [1, 2, 3].map(k => {
          const x = a.x + ((a.x - b.x) / l) * L * k,
            z = a.z + ((a.z - b.z) / l) * L * k,
            y = Math.min(tinggi(x, z), tinggi(x + 3, z + 3), tinggi(x - 3, z - 3));
          g.tempat(x, y, z, a.r);
          menara(g, a.tinggi, a.lebar, 1);
          return { ...a, x, z, y };
        });
      },
      D =
        K.length > 1 && !(ATUR.menaraUjung ?? 1)
          ? K
          : K.length > 1
            ? [...ujung(K[0], K[1]).reverse(), ...K, ...ujung(K[K.length - 1], K[K.length - 2])]
            : [];
    g.tempat();
    const titik = (m, f, x) => [m.x + Math.cos(m.r) * x, m.y + f * m.tinggi, m.z + Math.sin(m.r) * x];
    for (let i = 0; i < D.length - 1; i++) {
      const a = D[i],
        b = D[i + 1],
        ab = [b.x - a.x, b.z - a.z],
        L = Math.hypot(...ab),
        tanda2 =
          Math.sign(
            (Math.cos(a.r) * -ab[1] + Math.sin(a.r) * ab[0]) *
              (Math.cos(b.r) * -ab[1] + Math.sin(b.r) * ab[0]),
          ) || 1;
      if (L > 700) continue;
      for (const [f, r] of [
        ...LENGAN.flatMap(([f, r]) => [
          [f - 0.035, r],
          [f - 0.035, -r],
        ]),
        [1, 0],
      ]) {
        const p = titik(a, f, r * a.tinggi),
          q = titik(b, f, r * b.tinggi * tanda2),
          n = 18,
          lk = (L * L) / 11000,
          P = t => [
            p[0] + (q[0] - p[0]) * t,
            p[1] + (q[1] - p[1]) * t - 4 * lk * t * (1 - t),
            p[2] + (q[2] - p[2]) * t,
          ];
        for (let k = 0; k < n; k++)
          kabel.batang(P(k / n), P((k + 1) / n), f === 1 ? 0.03 : 0.05, [0.3, 0.32, 0.34], 3, 9);
      }
    }
  }
  catat('menaraJauh');
  // 4. jalan tol, tepi sempit menghadap pabrik (atau pusat peta), pagar tinggi di dekat rel
  // Di luar peta tolnya diteruskan dalam bentuk sederhana: membelok dan turun landai sampai masuk tanah, atau ikut cermin tanahnya kalau yang lurus terkubur bukit. Kendaraan ikut hilang di ujungnya
  const tol = [],
    alur = [],
    JAUH = 450,
    sambung = (L, BT = 30.8, ekor = 1) => {
      if (!ekor) {
        const Q = sampel(L, BT).map(q => [q.x, q.z, q.y]);
        return { inti: Q, awal: [], akhir: [], lintas: Q };
      }
      const terus = (a, b, turun) => {
          const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
            X = (a[0] - b[0]) / l,
            Z = (a[1] - b[1]) / l,
            S = [];
          for (let d = 60, n = 0; d < 2600 && n < 3; d += 80) {
            const m = turun ? (d * d) / 5200 : 0,
              p = [
                a[0] + X * d + Z * m,
                a[1] + Z * d - X * m,
                a[2] - (turun ? (Math.max(0, d - 140) ** 2 / (d + 260)) * 0.034 : 0),
              ];
            S.push(p);
            if (turun && p[2] < tinggi(p[0], p[1]) - 3) n++;
          }
          return S;
        },
        kubur = E => sampel(E, 20).filter(q => q.s < 900 && tinggi(q.x, q.z) > q.y + 1.5).length,
        M = cermin(L, 1400),
        i = M.indexOf(L.find(p => Math.abs(p[0]) <= SET && Math.abs(p[1]) <= SET)),
        akhir = [...L].reverse().find(p => Math.abs(p[0]) <= SET && Math.abs(p[1]) <= SET),
        j = M.indexOf(akhir);
      const satu = (a, b, kiri) => {
          const S = terus(a, b),
            C = i < 0 ? [] : kiri ? M.slice(0, i).reverse() : M.slice(j + 1);
          return C.length > 3 && kubur([kiri ? M[i] : akhir, ...C]) < kubur([a, ...S])
            ? [1, C]
            : [0, terus(a, b, 1)];
        },
        [c0, A] = satu(L[0], L[1], 1),
        [c1, Z] = satu(L[L.length - 1], L[L.length - 2], 0),
        T = L.slice(c0 ? L.indexOf(M[i]) : 0, c1 ? L.indexOf(akhir) + 1 : L.length);
      const Q = sampel([...A.reverse(), ...T, ...Z], BT),
        p = q => [q.x, q.z, q.y];
      const dekat = t =>
          Q.reduce(
            (m, q, k) =>
              Math.hypot(q.x - t[0], q.z - t[1]) < Math.hypot(Q[m].x - t[0], Q[m].z - t[1]) ? k : m,
            0,
          ),
        a = Math.max(0, dekat(T[0]) - (c0 ? 4 : 0)),
        b = Math.min(Q.length - 1, dekat(T[T.length - 1]) + (c1 ? 4 : 0)),
        n = Math.round(JAUH / BT);
      return {
        inti: Q.slice(a, b + 1).map(p),
        awal: Q.slice(0, a + 1).map(p),
        akhir: Q.slice(b).map(p),
        lintas: Q.slice(Math.max(0, a - n), b + n + 1).map(p),
      };
    };
  for (const j of TOLNYA) {
    const tinggiT = j.tiang === 'tinggi' && pembangun['tol-tinggi'],
      Y = sambung(
        j.titik.map(p => [p[0], p[2], p[1]]),
        j.bentang,
        j.ekor,
      ),
      L = Y.inti,
      P = pab ? [pab.x, pab.z] : [0, 0];
    let k = 0,
      m = 1e9;
    L.forEach((p, i) => {
      const d = Math.hypot(p[0] - P[0], p[1] - P[1]);
      if (d < m && i < L.length - 1) {
        m = d;
        k = i;
      }
    });
    const a = L[k],
      b = L[k + 1],
      kanan = -(b[1] - a[1]) * (P[0] - a[0]) + (b[0] - a[0]) * (P[1] - a[1]) > 0,
      Q = sampel(L, 8),
      pagar = [];
    for (const q of Q)
      if (RELNYA.some(l => l.titik.some(p => Math.hypot(p[0] - q.x, p[2] - q.z) < 34))) {
        const u = pagar[pagar.length - 1];
        if (u && q.s - u[1] < 40) u[1] = q.s;
        else pagar.push([q.s, q.s]);
      }
    const n0 = g.k.length,
      hanya = tinggiT
        ? { jalur: sampel(L, 15), sg: kanan ? 1 : -1 }
        : jalanTol(
            {
              jalur: L,
              tanah: tinggi,
              balik: !kanan,
              pagar: pagar.map(([p, q]) => [p - 40, q + 40]),
              bentang: j.bentang,
              lampu: j.lampu,
              muka: j.muka,
              geserTiang: j.geserTiang,
            },
            g,
          );
    const T = { jalur: hanya.jalur, sg: hanya.sg, dari: n0 };
    SGJ.set(j, T.sg);
    for (const E of [Y.awal, Y.akhir])
      if (E.length > 1) ekorTol(g, E, { tanah: tinggi, balik: !kanan, bentang: j.bentang, muka: j.muka });
    T.sampai = g.k.length;
    tol.push(T);
    const lintas = sampel(Y.lintas, 15);
    alur.push({
      jalur: lintas,
      sg: T.sg,
      jenis: 'tol',
      n: j.kendaraan ?? Math.round(lintas.total / 6.2),
      lajur: j.lajur || (tinggiT && tinggiT.lajur),
    });
  }
  if (pab) {
    const r = pab.putar * tanda,
      p0 = g.posPabrik,
      c = Math.cos(p0[3]),
      s = Math.sin(p0[3]);
    void r;
    const Q = sampel(
      PUTAR.map(([x, z]) => [p0[0] + c * x - s * z, p0[2] + s * x + c * z]),
      2.5,
    );
    for (const q of Q) q.y = tinggi(q.x, q.z) + 0.05;
    if (!Q.some(q => tertutup(q.x, q.z))) alur.push({ jalur: Q, sg: 1, jenis: 'pabrik', n: 5 });
    for (const a of g.ayun || []) alur.push(a);
  }
  catat('tol');
  // 4b. benda baru: jalan berkelas atau ber-y sendiri, butir J.benda, dan bagian jalur. Semuanya kosong untuk paket versi 1
  // relJ(j) = jalur rel/index.js milik jalur paket itu (dari tempat.js); garisnya menurut meter paket
  const jumlahkan = G => {
      G.total = G.length ? G[G.length - 1].s : 0;
      return G;
    },
    garisBagian = (j, q) => {
      const R = j.jenis === 'rel' && relJ(j),
        k = R && R.bagian ? R.bagian[(j.bagian || []).indexOf(q)] : null;
      return k && k.garis && k.garis.length > 1 ? jumlahkan(k.garis.map(p => ({ ...p }))) : undefined;
    },
    relHalus = j => {
      const R = j.jenis === 'rel' && relJ(j);
      if (!R || !R.garis) return null;
      const a = j.titik[0],
        b = j.titik[j.titik.length - 1],
        s0 = Math.max(0, R.terdekat(a[0], a[2]).s),
        s1 = Math.min(R.panjang, R.terdekat(b[0], b[2]).s);
      return s1 - s0 > 3 ? jumlahkan(R.garis(s0, s1)) : null;
    };
  const JLB = J.filter(j => j.jenis === 'jalan' && j.titik.length > 1 && (j.pakaiY || j.kelas)),
    jalurnya = q => (typeof q === 'object' ? q : J.find((j, i) => j.nama === q || i === q)),
    GRS = new Map(),
    garisJ = j => {
      if (!GRS.has(j))
        GRS.set(
          j,
          relHalus(j) ||
            lintasan(j.jenis === 'jalan' && !j.pakaiY ? j.titik.map(p => [p[0], p[2]]) : j.titik, tinggi),
        );
      return GRS.get(j);
    };
  {
    const D = BB.map(b => ({ ...b })),
      PORT = { rel: 'jembatan-baja', cepat: 'viaduk-cepat', tol: 'tol-tinggi', jalan: 'jalan-lintas' };
    for (const j of J) {
      const dasarB = {
          ...j,
          titik: undefined,
          bagian: undefined,
          benda: undefined,
          geser: undefined,
          jalur: j,
          rel: j.jenis === 'rel' || j.jenis === 'cepat',
          sg: SGJ.get(j),
          balik: SGJ.get(j) === -1,
        },
        BG = j.bagian || [],
        di = (jenis, a, b, q = {}) =>
          D.push({ ...dasarB, ...q, jenis, gaya: q.gaya, dari: a, sampai: b, garis: garisBagian(j, q) });
      for (const q of BG)
        if (q.jenis === 'terowongan') di('portal', q.dari, q.sampai, q);
        else if (q.jenis === 'jembatan') {
          if (j.jenis !== 'tol' || j.tiang !== 'tinggi')
            di(
              q.benda ||
                (pembangun[q.gaya] ? q.gaya : /pilar/.test(q.gaya || '') ? 'jembatan-pilar' : PORT[j.jenis]),
              q.dari,
              q.sampai,
              q,
            );
        } else if (q.benda) di(q.benda, q.dari, q.sampai, q);
      if (j.jenis === 'tol' && j.tiang === 'tinggi' && pembangun['tol-tinggi']) di('tol-tinggi', 0, 1e9);
      if (j.jenis === 'cepat' && !BG.some(q => q.jenis === 'jembatan')) {
        let a = 0;
        const T = garisJ(j).total;
        for (const q of [...BG].sort((p, q) => (p.dari || 0) - (q.dari || 0))) {
          if ((q.dari || 0) - a > 3) di('viaduk-cepat', a, q.dari, { awalBuntu: a > 0 });
          a = Math.max(a, q.sampai ?? T);
        }
        if (T - a > 3) di('viaduk-cepat', a, T, { awalBuntu: a > 0 });
      }
      if (JLB.includes(j)) for (const q of tepiJalan(j, garisJ(j), tinggi)) D.push(q);
    }
    if (D.length || JLB.length) {
      hitung.bendaBaru = [];
      hitung.tanpaPembangun = [];
    }
    for (const j of JLB) jalanBerkelas(j);
    const alat = {
      tinggi,
      sampel,
      rng,
      J: paket,
      kabel,
      mutu: (window.Mutu && Mutu.p && Mutu.p.anak) || 1,
      bentuk: BENTUK,
      lintasan: (t, siku) => lintasan(t, tinggi, siku),
      garisJalur: q => garisJ(jalurnya(q)),
      parkir: (...q) => parkir.push(q),
      kulit,
      lalu: q => alur.push(q),
      tertutup,
    };
    for (const b of D) {
      const f = pembangun[b.jenis];
      if (!f) {
        hitung.tanpaPembangun.push(b.jenis);
        continue;
      }
      const n0 = g.k.length,
        nd = (g.geladak || []).length;
      try {
        if (b.garis);
        else if (b.titik) b.garis = sepotong(lintasan(b.titik, tinggi, b.siku), b.dari, b.sampai);
        else if (b.jalur !== undefined) {
          const j = jalurnya(b.jalur);
          if (!j) throw Error('jalur tidak ada: ' + b.jalur);
          b.garis = sepotong(garisJ(j), b.dari, b.sampai);
        }
        if (b.garis && b.geser) {
          const T = b.garis.total;
          b.garis = b.garis.map(q => {
            const x = q.x - q.tz * b.geser,
              z = q.z + q.tx * b.geser;
            return { ...q, x, z, y: b.ikutTanah ? tinggi(x, z) : q.y };
          });
          b.garis.total = T;
        }
        if (!b.garis || b.garis.length > 1) f(g, b, alat);
      } catch (e) {
        (hitung.galatBenda ||= []).push(b.jenis + ': ' + e.message);
        console.error('benda ' + b.jenis + ': ' + e.message);
      }
      if ((g.geladak || []).length > nd) (g.rangka ||= []).push([n0, g.k.length]);
      g.tempat();
      kabel.tempat();
      hitung.bendaBaru.push([b.jenis, g.k.length - n0]);
    }
  }
  // Jalan berkelas: pita di lintasan tembus pandang yang sama dengan jalan biasa. kabel.w = [setengah lebar dengan bahu, setengah lebar aspal; negatif = jalan lama], kabel.c.r = 1 garis tengah putus-putus
  function jalanBerkelas(j) {
    const raya = j.kelas === 'raya',
      lama = j.kelas === 'lama',
      lb = (j.lebar || (raya ? 9.6 : 5.5)) / 2,
      h = j.aspal ? j.aspal / 2 : raya ? Math.min(3.5, lb - 0.6) : lb - 0.3,
      polosJ = !raya && !lama,
      dl = q => Math.abs(q.x) <= SET && Math.abs(q.z) <= SET,
      Q = sampel(cermin(j.titik.map(p => [p[0], p[2], p[1]])), 2.5),
      JB = (j.bagian || [])
        .filter(q => q.jenis === 'jembatan' || q.jenis === 'terowongan')
        .map(q => sepotong(garisJ(j), q.dari, q.sampai)),
      diB = q =>
        JB.some(G =>
          G.some(
            p =>
              Math.abs(p.x - q.x) < 1.6 &&
              Math.abs(p.z - q.z) < 1.6 &&
              Math.hypot(p.x - q.x, p.z - q.z) < 1.6,
          ),
        ),
      pakai = q => j.pakaiY && dl(q);
    for (const q of Q) q.y = (pakai(q) ? q.y : tinggi(q.x, q.z)) + 0.06;
    const n = j.kendaraan ?? Math.round(Q.total / (raya ? 32 : 60));
    if (n && !lama) alur.push({ jalur: Q, sg: 1, jenis: raya ? 'raya' : 'jalan', n });
    const U = polosJ
        ? [-lb - 0.25, -lb + 0.4, 0, lb - 0.4, lb + 0.25]
        : [-lb - 0.3, -h, -h * 0.5, 0, h * 0.5, h, lb + 0.3],
      NU = U.length,
      lk = i => {
        const a = Q[Math.max(0, i - 6)],
          b = Q[Math.min(Q.length - 1, i + 6)];
        return (
          Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)) / Math.max(1, b.s - a.s)
        );
      };
    let sb,
      dB = false;
    const Y = (q, x, z, u) => {
      const t = tinggi(x, z) + 0.05;
      if (!pakai(q)) return t;
      const y = q.y - 0.01;
      return Math.abs(u) > h + 0.1
        ? Math.abs(t - y) < 1.1
          ? t
          : Math.min(t, y) < y
            ? y - 0.04
            : y + 0.3
        : t > y && t < y + 0.6
          ? t
          : y;
    };
    Q.forEach((q, i) => {
      const o = kabel.p.length / 3,
        bB = diB(q),
        putus = j.garis === 'putus' || (j.garis !== 'penuh' && lk(i) < 1 / 130) ? 1 : 0;
      for (const u of U) {
        const x = q.x - q.tz * u,
          z = q.z + q.tx * u;
        kabel.p.push(x, Y(q, x, z, u), z);
        kabel.n.push(0, 1, 0);
        if (polosJ) {
          const w = Math.abs(u) > lb ? [0.47, 0.44, 0.39] : [0.33, 0.33, 0.34];
          kabel.c.push(...w, 1);
        } else kabel.c.push(putus, 0, 0, 1);
        kabel.u.push(u, q.s);
        kabel.w.push(lb, polosJ ? 0 : lama ? -h : h);
      }
      if (i && !(bB && dB))
        for (let k = 0; k < NU - 1; k++) {
          kabel.i.push(sb + k, o + k, o + k + 1, sb + k, o + k + 1, sb + k + 1);
          kabel.k.push(9, 9);
        }
      // jalan yang lebih tinggi dari tanahnya: tembok sisi sampai ke tanah, dan lantai untuk tabrakan
      if (i && pakai(q) && !bB && !dB) {
        const p = Q[i - 1],
          W = (q, u, y) => [q.x - q.tz * u, y, q.z + q.tx * u];
        let isi = 0;
        for (const s of [-1, 1]) {
          const e = s * (lb + 0.25),
            A = W(p, e, p.y - 0.07),
            B = W(q, e, q.y - 0.07),
            ta = tinggi(A[0], A[2]),
            tb = tinggi(B[0], B[2]),
            d = Math.max(A[1] - ta, B[1] - tb);
          if (d > 0.35) {
            isi = 1;
            g.q(A, B, [B[0], Math.min(tb, B[1]) - 0.6, B[2]], [A[0], Math.min(ta, A[1]) - 0.6, A[2]], 'px', {
              t: d > 1.4 ? [0.62, 0.61, 0.58] : [0.5, 0.42, 0.33],
              ...(d > 1.4 ? { k: 0.04 } : {}),
              n: [-q.tz * s, 0, q.tx * s],
              mx: [p.s, q.s],
              uk: 2.5,
            });
          }
        }
        if (isi) {
          const A = W(p, -lb, p.y - 0.07),
            B = W(q, -lb, q.y - 0.07),
            C = W(q, lb, q.y - 0.07),
            D = W(p, lb, p.y - 0.07);
          g.tabrak(A, B, C, A, C, D);
        }
      }
      sb = o;
      dB = bB;
    });
  }
  if (hitung.bendaBaru) catat('bendaBaru');
  const u0 = g.k.length;
  tanam(g, parkir);
  hitung.urai = { ...urai, parkir: g.k.length - u0 };

  // ---------- kisi: puncak atap untuk tabrakan, dan topeng bayangan ----------
  const ATAP = new Float32Array(LUAS * LUAS).fill(-1e9),
    KOLONG = new Float32Array(LUAS * LUAS).fill(-1e9),
    N = g.k.length,
    sM = [0, 1, 0],
    pakaiMatahari = s => {
      const v = s ? larik(s) : paket.matahari || [0.5, 0.78, 0.38],
        l = Math.hypot(...v);
      for (let i = 0; i < 3; i++) sM[i] = v[i] / l;
    };
  pakaiMatahari(sunDir || udara.sunDir);
  // Dek dari benda baru: g.geladak = [{dari, sampai, tebal}] (nomor segitiga). DEK dipakai hanya kalau ada; lokasi tanpa dek baru memakai tebal 4,6 seperti semula. RGK = bagian jembatan yang bukan dek (pagar, balok bawah, kabel)
  const DEK = (g.geladak || []).length
      ? [...tol.map(q => ({ dari: q.dari, sampai: q.sampai, tebal: 4.6 })), ...g.geladak]
      : null,
    NOMOR = DEK && new Uint16Array(LUAS * LUAS),
    RGK = 65535;
  const HT = g.hantu || [],
    NH = N + HT.length / 9,
    NDEK = DEK && new Uint16Array(NH);
  if (DEK) {
    for (const [a, b] of g.rangka || []) NDEK.fill(RGK, a, b);
    DEK.forEach((q, i) => NDEK.fill(i + 1, q.dari, q.sampai));
  }
  const sapu = isi => {
    for (let t = 0; t < NH; t++) {
      if (hitung.tiang0 && t >= hitung.tiang0[0] && t < hitung.tiang0[1]) continue;
      const h9 = t >= N,
        a = h9 ? (t - N) * 9 : g.i[t * 3] * 3,
        b = h9 ? a + 3 : g.i[t * 3 + 1] * 3,
        c = h9 ? a + 6 : g.i[t * 3 + 2] * 3,
        p = h9 ? HT : g.p,
        kb = h9 ? 0 : g.c[(a / 3) * 4 + 3];
      if ((kb > 0.14 && kb < 0.2) || kb === 0.63 || (kb === 0.5 && g.w[(a / 3) * 2] < 0.35)) continue;
      const ax = p[a],
        az = p[a + 2],
        bx = p[b],
        bz = p[b + 2],
        cx = p[c],
        cz = p[c + 2],
        D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(D) < 0.12) continue;
      const lebih = 0.3,
        ld = DEK ? NDEK[t] : tol.some(q => t >= q.dari && t < q.sampai),
        l1 = (Math.hypot(cx - bx, cz - bz) / Math.abs(D)) * lebih,
        l2 = (Math.hypot(cx - ax, cz - az) / Math.abs(D)) * lebih,
        l3 = (Math.hypot(bx - ax, bz - az) / Math.abs(D)) * lebih;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) + SET - 0.8)),
        x1 = Math.min(LUAS - 1, Math.ceil(Math.max(ax, bx, cx) + SET)),
        z0 = Math.max(0, Math.floor(Math.min(az, bz, cz) + SET - 0.8)),
        z1 = Math.min(LUAS - 1, Math.ceil(Math.max(az, bz, cz) + SET)),
        yb = Math.max(p[a + 1], p[b + 1], p[c + 1]);
      for (let j = z0; j <= z1; j++)
        for (let i = x0; i <= x1; i++) {
          const x = i - SET + 0.5,
            z = j - SET + 0.5,
            u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D,
            v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D;
          if (u < -l2 || v < -l3 || 1 - u - v < -l1) continue;
          const y = Math.min(yb, p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v),
            k = j * LUAS + i;
          isi(k, y, ld);
        }
    }
  };
  sapu((k, y, ld) => {
    if (y > ATAP[k]) {
      ATAP[k] = y;
      if (ld) KOLONG[k] = Math.max(KOLONG[k], -1e8);
      else KOLONG[k] = -1e9;
      if (DEK) NOMOR[k] = ld;
    }
  });
  for (const q of g.ayun || [])
    for (let j = -2; j <= 2; j++)
      for (let i = -2; i <= 2; i++) {
        const x = Math.floor(q.x + i + SET),
          z = Math.floor(q.z + j + SET);
        if (Math.hypot(i, j) < 2.3 && x >= 0 && z >= 0 && x < LUAS && z < LUAS)
          ATAP[z * LUAS + x] = Math.max(ATAP[z * LUAS + x], q.y + 2.9);
      } // badan ekskavator yang berputar
  for (const m of g.kerucut ? [...menaranya, ...g.kerucut] : menaranya)
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const d = Math.hypot(i, j),
          x = Math.floor(m.x + i + SET),
          z = Math.floor(m.z + j + SET);
        if (d <= m.lebar / 2 + 0.5 && x >= 0 && z >= 0 && x < LUAS && z < LUAS)
          ATAP[z * LUAS + x] = Math.max(
            ATAP[z * LUAS + x],
            m.y + (d < 1.6 ? m.tinggi : m.tinggi * 0.62 * Math.max(0.1, 1 - (d - 1.6) / 2.4)),
          );
      }
  for (let k = 0; k < KOLONG.length; k++)
    if (KOLONG[k] === -1e8)
      KOLONG[k] = ATAP[k] - (DEK ? (NOMOR[k] === RGK ? 0.6 : DEK[NOMOR[k] - 1].tebal) : 4.6);
    else KOLONG[k] = -1e9;
  // Lapisan kedua: atap tertinggi di bawah dek (rumah, tembok, atau dek lain yang lebih rendah). BAWAH2 = sisi bawahnya kalau itu dek
  // Pagar di atas dek dan balok di bawahnya disatukan dengan dek kalau celahnya kurang dari 3 m. Bagian jembatan yang tidak dekat dek mana pun tetap padat sampai tanah
  const BAWAH = DEK && new Float32Array(LUAS * LUAS).fill(-1e9),
    BAWAH2 = DEK && new Float32Array(LUAS * LUAS).fill(-1e9);
  if (DEK) {
    const ADA = new Uint8Array(LUAS * LUAS);
    for (let u = 0; u < 3; u++)
      sapu((k, y, ld) => {
        if (!ld || KOLONG[k] < -1e8 || y < KOLONG[k] - 3) return;
        if (ld !== RGK) ADA[k] = 1;
        KOLONG[k] = Math.min(KOLONG[k], y - (ld === RGK ? 0.3 : DEK[ld - 1].tebal));
      });
    for (let k = LUAS + 1; k < LUAS * LUAS - LUAS - 1; k++)
      if (NOMOR[k] === RGK && !ADA[k] && !(ADA[k - 1] || ADA[k + 1] || ADA[k - LUAS] || ADA[k + LUAS]))
        KOLONG[k] = -1e9;
    sapu((k, y, ld) => {
      if (ld !== RGK && KOLONG[k] > -1e8 && y < KOLONG[k] + 0.05 && y > BAWAH[k]) {
        BAWAH[k] = y;
        BAWAH2[k] = ld ? y - DEK[ld - 1].tebal : -1e9;
      }
    });
  }
  // Tiang tol: TIANG[k] = nomor tiang + 1 di petak 1 m itu, lalu dicek persis ke kotaknya
  const tiang = g.tiang || [],
    TIANG = new Uint16Array(LUAS * LUAS);
  tiang.forEach((q, n) => {
    const r = Math.ceil(Math.hypot(q.a, q.b)) + 1,
      X = Math.floor(q.x + SET),
      Z = Math.floor(q.z + SET);
    for (let j = -r; j <= r; j++)
      for (let i = -r; i <= r; i++)
        if (X + i >= 0 && Z + j >= 0 && X + i < LUAS && Z + j < LUAS && Math.hypot(i, j) <= r)
          TIANG[(Z + j) * LUAS + X + i] = n + 1;
  });
  const diTiang = (k, x, z, y) => {
    if (!TIANG[k]) return false;
    const q = tiang[TIANG[k] - 1],
      X = x - q.x,
      Z = z - q.z;
    return y < q.y1 && Math.abs(q.c * X + q.s * Z) < q.a && Math.abs(-q.s * X + q.c * Z) < q.b;
  };
  const halangan = (x, z, y) => {
    const i = Math.floor(x + SET),
      j = Math.floor(z + SET);
    if (i < 0 || j < 0 || i >= LUAS || j >= LUAS) return undefined;
    const k = j * LUAS + i,
      a = ATAP[k];
    if (y !== undefined && y < KOLONG[k] && diTiang(k, x, z, y)) return tiang[TIANG[k] - 1].y1;
    if (BAWAH && y !== undefined && y < KOLONG[k])
      return BAWAH[k] > -1e8 && y >= BAWAH2[k] ? BAWAH[k] : undefined;
    return a < -1e8 || (y !== undefined && y < KOLONG[k]) ? undefined : a;
  };
  const terpakaiAtap = (x, z) => {
    const a = halangan(x, z);
    return a !== undefined && a > tinggi(x, z) + 2;
  };
  // Hanya kalau cahaya.js tidak dimuat (LAMA): dengan cahaya.js lembar ini tidak pernah tampil, jadi tidak dihitung sama sekali.
  // Bayangan: semua segitiga dijatuhkan searah matahari ke tanah, digambar jadi satu topeng 2048 (0,47 m per titik), lalu ditempel ke tanah
  const LAMA = !window.Cahaya,
    NB = LAMA ? 2048 : 4,
    SK = NB / LUAS,
    kv = document.createElement('canvas');
  kv.width = kv.height = NB;
  const cx = kv.getContext('2d', { willReadFrequently: true });
  cx.fillStyle = '#fff';
  const nv = g.p.length / 3,
    bx = new Float32Array(nv),
    bz = new Float32Array(nv),
    nvB = LAMA ? nv : 0,
    NBt = LAMA ? N : 0,
    kx = sM[0] / Math.max(0.25, sM[1]),
    kz = sM[2] / Math.max(0.25, sM[1]);
  for (let i = 0; i < nvB; i++) {
    const x = g.p[i * 3],
      y = g.p[i * 3 + 1],
      z = g.p[i * 3 + 2];
    let h = Math.max(0, y - tinggi(x, z));
    h = Math.max(0, y - tinggi(x - kx * h, z - kz * h));
    bx[i] = (x - kx * h + SET) * SK;
    bz[i] = (z - kz * h + SET) * SK;
  }
  const TB = g.tanpaBayang || [];
  cx.beginPath();
  let nn = 0;
  for (let t = 0; t < NBt; t++) {
    const a = g.i[t * 3],
      b = g.i[t * 3 + 1],
      c = g.i[t * 3 + 2];
    if (g.k[t] < 0.35 || g.c[a * 4 + 3] === 0.5 || TB.some(q => t >= q[0] && t < q[1])) continue;
    const D = (bx[b] - bx[a]) * (bz[c] - bz[a]) - (bx[c] - bx[a]) * (bz[b] - bz[a]);
    if (Math.abs(D) < 0.1) continue;
    cx.moveTo(bx[a], bz[a]);
    if (D > 0) {
      cx.lineTo(bx[b], bz[b]);
      cx.lineTo(bx[c], bz[c]);
    } else {
      cx.lineTo(bx[c], bz[c]);
      cx.lineTo(bx[b], bz[b]);
    }
    cx.closePath();
    if (++nn % 400 === 0) {
      cx.fill();
      cx.beginPath();
    }
  }
  cx.fill();
  const px = cx.getImageData(0, 0, NB, NB).data,
    tp = new Uint8Array(NB * NB);
  for (let i = 0; i < tp.length; i++) tp[i] = px[i * 4 + 3];
  kv.width = kv.height = 1;
  const bayanganT = BABYLON.RawTexture.CreateRTexture(
    tp,
    NB,
    NB,
    scene,
    true,
    false,
    BABYLON.Texture.TRILINEAR_SAMPLINGMODE,
    BABYLON.Constants.TEXTURETYPE_UNSIGNED_BYTE,
  );
  bayanganT.wrapU = bayanganT.wrapV = 0;
  bayanganT.anisotropicFilteringLevel = 4;
  const S4 = 4,
    NS = NB / S4,
    nomor = new Int32Array((NS + 1) * (NS + 1)).fill(-1),
    sudut = (i, j) => {
      const k = j * (NS + 1) + i;
      if (nomor[k] < 0) {
        const x = (i / NS) * LUAS - SET,
          z = (j / NS) * LUAS - SET;
        nomor[k] = kabel.p.length / 3;
        kabel.p.push(x, tinggi(x, z), z);
        kabel.n.push(0, 1, 0);
        kabel.c.push(0, 0, 0, 0);
        kabel.u.push(i / NS, j / NS);
        kabel.w.push(0, 0);
      }
      return nomor[k];
    };
  const kena = (i, j) => {
    let ada = 0;
    for (let v = -1; v <= S4 && !ada; v++)
      for (let u = -1; u <= S4; u++) {
        const a = i * S4 + u,
          b = j * S4 + v;
        if (a >= 0 && b >= 0 && a < NB && b < NB && tp[b * NB + a] > 8) {
          ada = 1;
          break;
        }
      }
    if (!ada) return 0;
    const x = ((i + 0.5) / NS) * LUAS,
      z = ((j + 0.5) / NS) * LUAS,
      k = Math.min(LUAS - 1, z | 0) * LUAS + Math.min(LUAS - 1, x | 0);
    const h = tinggi(x - SET, z - SET);
    if (KOLONG[k] > -1e8 && ATAP[k] - h < 3.6) return -1;
    if (ATAP[k] > -1e8) {
      let n = 0;
      for (let v = -1; v < 2; v++)
        for (let u = -1; u < 2; u++) {
          const w = ATAP[k + v * LUAS + u];
          if (w > -1e8 && w - h < 2.9 && Math.abs(w - ATAP[k]) < 0.03) n++;
        }
      if (n > 8) return -1;
    }
    return 1;
  }; // muka tol dan lantai beton yang hampir rata dengan tanah tidak dibayangi
  const kotakB = (i, j, l) => {
      const a = sudut(i, j),
        b = sudut(i + l, j),
        c = sudut(i + l, j + l),
        d = sudut(i, j + l);
      kabel.i.push(a, b, c, a, c, d);
      kabel.k.push(0.01, 0.01);
    },
    Tt = (i, j) => tinggi((i / NS) * LUAS - SET, (j / NS) * LUAS - SET);
  if (LAMA)
    for (let j = 0; j < NS; j += 4)
      for (let i = 0; i < NS; i += 4) {
        const M4 = [];
        let utuh = 1;
        for (let v = 0; v < 4; v++)
          for (let u = 0; u < 4; u++) {
            const q = kena(i + u, j + v);
            if (q > 0) M4.push([i + u, j + v]);
            else if (q < 0) utuh = 0;
          }
        if (!M4.length) continue; // tanah rata cukup satu kotak 7,5 m
        const a = Tt(i, j),
          b = Tt(i + 4, j),
          c = Tt(i + 4, j + 4),
          d = Tt(i, j + 4);
        let beda = 0;
        for (let v = 0; v <= 4; v++)
          for (let u = 0; u <= 4; u++) {
            const p = u / 4,
              q = v / 4,
              r = p > q ? a + (b - a) * p + (c - b) * q : a + (c - d) * p + (d - a) * q;
            beda = Math.max(beda, Math.abs(Tt(i + u, j + v) - r));
          }
        if (beda < 0.05 && utuh && M4.length > 3) kotakB(i, j, 4);
        else for (const [u, v] of M4) kotakB(u, v, 1);
      }
  // 5. jalan biasa: pita aspal tipis yang mengikuti tanah. Tanah di luar peta adalah cermin dari dalam, jadi jalannya juga dicerminkan 300 m supaya tidak putus
  for (const j of J)
    if (j.jenis === 'jalan' && j.titik.length > 1 && !JLB.includes(j)) {
      const Q = sampel(cermin(j.titik.map(p => [p[0], p[2]])), 3),
        l = (j.lebar || 5.5) / 2,
        U = [-l - 0.25, -l + 0.4, 0, l - 0.4, l + 0.25];
      let sb;
      for (const q of Q) q.y = tinggi(q.x, q.z) + 0.06;
      alur.push({ jalur: Q, sg: 1, jenis: 'jalan', n: Math.round(Q.total / 60) });
      Q.forEach((q, i) => {
        const o = kabel.p.length / 3;
        for (const u of U) {
          const x = q.x - q.tz * u,
            z = q.z + q.tx * u,
            w = Math.abs(u) > l ? [0.5, 0.46, 0.39] : [0.44, 0.424, 0.385];
          kabel.p.push(x, tinggi(x, z) + 0.05, z);
          kabel.n.push(0, 1, 0);
          kabel.c.push(...w, 1);
          kabel.u.push(u, q.s);
          kabel.w.push(l, 0);
        }
        if (i)
          for (let k = 0; k < 4; k++) {
            kabel.i.push(sb + k, o + k, o + k + 1, sb + k, o + k + 1, sb + k + 1);
            kabel.k.push(9, 9);
          }
        sb = o;
      });
    }

  // 6. noda di halaman pabrik dan parkiran: oli di bawah kendaraan, jejak ban melengkung, retakan berumput, bekas tumpahan semen. Tempelan tembus pandang, ikut lintasan yang sama dengan jalan
  {
    const R = rng(311),
      noda = (x, z, r, a, b, w, jenis, kuat, n = 2) => {
        const o = kabel.p.length / 3,
          c = Math.cos(r),
          s = Math.sin(r);
        for (let j = 0; j <= n; j++)
          for (let i = 0; i <= n; i++) {
            const u = (i / n) * 2 - 1,
              v = (j / n) * 2 - 1,
              X = x + c * u * a - s * v * b,
              Z = z + s * u * a + c * v * b;
            kabel.p.push(X, tinggi(X, Z) + 0.04, Z);
            kabel.n.push(0, 1, 0);
            kabel.c.push(...w, jenis);
            kabel.u.push(u, v);
            kabel.w.push(kuat, x * 3.1 + z);
          }
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const p = o + j * (n + 1) + i;
            kabel.i.push(p, p + 1, p + n + 2, p, p + n + 2, p + n + 1);
            kabel.k.push(9, 9);
          }
      };
    for (const [b, i, r, a, c] of rumahnya) {
      const k = ((i * 37) % 17) / 17;
      noda(
        b.x,
        b.z,
        r,
        a + 2.6 + k * 1.2,
        c + 2.4 + k,
        [0.57 + 0.06 * k, 0.5 + 0.05 * k, 0.39 + 0.05 * k],
        1.8,
        0.8,
        4,
      );
    }
    const jejak = (P, w, kuat) => {
      const Q = sampel(P, 2.2);
      for (const sisi of [-0.95, 0.95]) {
        const o = kabel.p.length / 3;
        Q.forEach((q, i) => {
          for (const e of [-1, 1]) {
            const u = sisi + e * 0.22,
              X = q.x - q.tz * u,
              Z = q.z + q.tx * u;
            kabel.p.push(X, tinggi(X, Z) + 0.045, Z);
            kabel.n.push(0, 1, 0);
            kabel.c.push(...w, 2);
            kabel.u.push(e, q.s);
            kabel.w.push(kuat * Math.min(1, Math.min(i, Q.length - 1 - i) / 3), sisi);
          }
          if (i) {
            const a = o + i * 2;
            kabel.i.push(a - 2, a, a + 1, a - 2, a + 1, a - 1);
            kabel.k.push(9, 9);
          }
        });
      }
    };
    for (const q of parkir)
      if (q[4] > 1 && q[4] < 12 && R() < 0.55)
        noda(
          q[0] + (R() - 0.5) * 1.4,
          q[2] + (R() - 0.5),
          R() * 3,
          0.5 + R() * 0.9,
          0.4 + R() * 0.6,
          [0.2, 0.19, 0.185],
          1.5,
          0.18 + R() * 0.14,
          1,
        );
    if (pab) {
      const r = pab.putar * tanda,
        c = Math.cos(r),
        s = Math.sin(r),
        W = (x, z) => [pab.x + c * x - s * z, pab.z + s * x + c * z];
      for (let k = 0; k < 26; k++) {
        const [x, z] = W(30 + R() * 130, -8 - R() * 104),
          t = R();
        if (terpakaiAtap(x, z)) continue;
        t < 0.4
          ? noda(x, z, R() * 3, 5 + R() * 5, 4 + R() * 4, [0.34, 0.37, 0.2], 1.7, 0.8, 4)
          : t < 0.72
            ? noda(x, z, R() * 3, 2 + R() * 4, 1.4 + R() * 2.4, [0.72, 0.7, 0.66], 1.5, 0.22, 2)
            : noda(x, z, R() * 3, 1.5 + R() * 3, 1 + R() * 2, [0.44, 0.42, 0.4], 1.5, 0.18, 2);
      }
      for (const [w, kuat, ...P] of [
        [[0.7, 0.68, 0.63], 0.5, [66, -2], [80, -12], [84, -28], [88, -44], [101, -56]],
        [[0.7, 0.68, 0.63], 0.45, [71, 0], [84, -9], [92, -24], [104, -34], [122, -38]],
        [[0.28, 0.27, 0.26], 0.34, [48, -2], [66, -1], [84, -3], [106, -1], [130, -1]],
        [[0.28, 0.27, 0.26], 0.3, [82, -6], [81, -24], [83, -44], [78, -70], [60, -92]],
        [[0.7, 0.68, 0.63], 0.4, [86, -50], [94, -66], [112, -72], [140, -70], [160, -76]],
      ])
        jejak(
          P.map(p => W(...p)),
          w,
          kuat * 0.5,
        );
    }
  }

  // ---------- mesh: petak kd supaya yang di luar pandangan terbuang ----------
  // bentuk asli untuk tabrakan: semua segitiga diam, batang rangka jadi batang bulat, talang, lalu kabel (bidang jalan, noda, dan bayangan di kabel tidak ikut)
  if (tabrak) {
    const batangBaja =
      g.rangka &&
      (t =>
        Math.abs(g.c[g.i[t * 3] * 4 + 3] - 0.5) < 0.04 && g.rangka.some(([a, b]) => t >= a && t < b)
          ? 'baja'
          : undefined);
    tabrak.geo(g, { sampai: N, jenis: batangBaja });
    tabrak.geo(HIAS);
    tabrak.geo(kabel, {
      jenis: t => {
        const k = kabel.c[kabel.i[t * 3] * 4 + 3];
        return k > 0.45 && k < 0.55 ? 'kabel' : null;
      },
    });
  }
  const at = tekstur || atlas(scene, dasar + 'atlas.jpg'),
    b1 = bahan(scene, at),
    b2 = bahan(scene, at, { bergerak: true }),
    b3 = bahanAlfa(
      scene,
      bayanganT,
      JLB.some(j => j.kelas === 'raya' || j.kelas === 'lama'),
    ),
    mesh = [];
  searah(g, 0, u0);
  g.k = ukuran(g);
  const pejal = t => {
    if (g.alatDiam && t >= g.alatDiam[0] && t < g.alatDiam[1]) return false;
    const k = g.c[g.i[t * 3] * 4 + 3];
    return (k > 0.0005 && k < 0.05) || (k > 0.2 && k < 0.55);
  };
  const b1p = bahan(scene, at);
  b1p.backFaceCulling = b2.backFaceCulling = true;
  const aturF = b1.setFloat.bind(b1);
  b1.setFloat = (n, v) => {
    b1p.setFloat(n, v);
    return aturF(n, v);
  }; // cahaya.js mengatur 'titik' lewat b1 saat memanggang, kembarannya ikut
  // Bentuk jauh kendaraan parkir dan alat berat, lalu talang rumah, ditaruh di belakang titik yang lama. Kisi tabrakan dan peta bayangan tetap memakai segitiga 0..N saja
  const alatnya = g.alatnya || [],
    tanamN = g.tanamnya,
    bentukJ = j => {
      const F = tanam(new Geo(), parkir, j);
      F.ringkas(...(j > 1 ? [0.25, 0.55, 2] : [0.16, 0.3, 1]));
      F.alatJ = alatnya.map(q => {
        const a = F.k.length;
        q[2](F);
        return [a, F.k.length];
      });
      return searah(F);
    },
    F1 = bentukJ(1),
    F2 = bentukJ(2);
  searah(HIAS);
  const sambungGeo = G => {
      const o = g.p.length / 3,
        t = g.k.length,
        U = ukuran(G);
      for (const k of 'pncuw') {
        const A = g[k],
          Z = G[k];
        for (let i = 0; i < Z.length; i++) A.push(Z[i]);
      }
      for (let i = 0; i < G.i.length; i++) g.i.push(G.i[i] + o);
      for (let i = 0; i < U.length; i++) g.k.push(U[i]);
      return t;
    },
    tJ = [
      [F1, sambungGeo(F1)],
      [F2, sambungGeo(F2)],
    ],
    tH = sambungGeo(HIAS),
    tAkhir = g.k.length;
  // Kelompok: satu petak 16 m (bidang besar 48 m) atau satu kendaraan. L = segitiga dari yang besar ke kecil, J = bentuk sedang dan jauhnya
  const KL = [],
    petakan = new Map(),
    milik = new Int32Array(N).fill(-1);
  const benda = (a, b, J, m) => {
    for (let t = a; t < b; t++) milik[t] = 1;
    const isi = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
    KL.push({ m, L: isi(a, b), J: J.map(q => isi(...q)) });
  };
  tanamN.forEach(([a, b], i) =>
    benda(
      a,
      b,
      tJ.map(([F, o]) => F.tanamnya[i].map(v => v + o)),
      1,
    ),
  );
  alatnya.forEach(([a, b], i) =>
    benda(
      a,
      b,
      tJ.map(([F, o]) => F.alatJ[i].map(v => v + o)),
      0,
    ),
  );
  for (let t = 0; t < tAkhir; t++) {
    if (t < N ? milik[t] > 0 : t < tH) continue;
    const besar = g.k[t] > 4,
      m = t < N && (besar || !pejal(t) || g.k[t] > 1) ? 0 : 1,
      u = besar ? 48 : 16;
    let x = 0,
      z = 0;
    for (let q = 0; q < 3; q++) {
      const v = g.i[t * 3 + q] * 3;
      x += g.p[v] / 3;
      z += g.p[v + 2] / 3;
    }
    const kunci =
      (m * 2 + (besar ? 1 : 0)) * 1e8 + (Math.floor(x / u) + 4000) * 1e4 + Math.floor(z / u) + 4000;
    let k = petakan.get(kunci);
    if (!k) {
      petakan.set(kunci, (k = { m, L: [], J: null }));
      KL.push(k);
    }
    k.L.push(t);
  }
  const nK = KL.length,
    KOTAK = new Float32Array(nK * 7),
    LOD = [],
    IX = new Uint32Array(tAkhir * 3);
  let oi = 0;
  KL.forEach((k, c) => {
    const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
      simpan = L => {
        L.sort((a, b) => g.k[b] - g.k[a]);
        const o = oi;
        for (const t of L)
          for (let q = 0; q < 3; q++) {
            const v = (IX[oi++] = g.i[t * 3 + q]);
            for (let e = 0; e < 3; e++) {
              const w = g.p[v * 3 + e];
              if (w < B[e]) B[e] = w;
              if (w > B[e + 3]) B[e + 3] = w;
            }
          }
        return { o, lod: hitungLod(L, g.k) };
      };
    LOD.push([k.L, ...(k.J || [])].map(simpan));
    KOTAK.set(B, c * 7);
    KOTAK[c * 7 + 6] = Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 2;
  });
  hitung.kelompok = nK;
  // Jaring utuh hanya untuk memanggang bayangan (layerMask 0, tidak pernah tampil di layar)
  const utuh = g.sebagian([]);
  for (const k of 'pncuw') utuh[k] = g[k];
  const dua = [[], []];
  for (let t = 0; t < N; t++) dua[t >= u0 || (pejal(t) && g.k[t] <= 1) ? 1 : 0].push(t);
  const jaringUtuh = [],
    buatUtuh = (L, i) => {
      const ix = new Uint32Array(L.length * 3);
      L.forEach((t, n) => {
        for (let q = 0; q < 3; q++) ix[n * 3 + q] = g.i[t * 3 + q];
      });
      const m = new BABYLON.Mesh('bangunanUtuh' + i, scene),
        ge = new BABYLON.Geometry('bangunanUtuh-titik' + i, scene);
      if (!i) {
        const d = new BABYLON.VertexData();
        d.positions = new Float32Array(g.p);
        d.normals = new Float32Array(g.n);
        d.colors = new Float32Array(g.c);
        d.uvs = new Float32Array(g.u);
        d.uvs2 = new Float32Array(g.w);
        d.applyToGeometry(ge);
      } else
        for (const k of ['position', 'normal', 'color', 'uv', 'uv2'])
          ge.setVerticesBuffer(jaringUtuh[0].getVertexBuffer(k));
      ge.setIndices(ix, g.p.length / 3);
      ge.applyToMesh(m);
      m.hasVertexAlpha = false;
      m.isPickable = false;
      m.material = i ? b1p : b1;
      m.layerMask = 0;
      m._lod = [ix.length];
      jaringUtuh.push(m);
      mesh.push(m);
    };
  dua.forEach(buatUtuh);
  // Urutan gambar dari yang dekat: dinding depan menutup yang di belakangnya sebelum warnanya dihitung
  const EMBER = 64,
    kepalaE = new Int32Array(EMBER),
    lanjutE = new Int32Array(nK),
    jarakE = new Float32Array(nK),
    isiPetak = bm => (T, P) => {
      kepalaE.fill(-1);
      const D2 = (P.f * KETAT) / P.mutu;
      for (let c = nK - 1; c >= 0; c--) {
        if (KL[c].m !== bm) continue;
        const o = c * 7,
          ax = KOTAK[o],
          ay = KOTAK[o + 1],
          az = KOTAK[o + 2],
          bx = KOTAK[o + 3],
          by = KOTAK[o + 4],
          bz = KOTAK[o + 5];
        if (!P.terlihat((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, KOTAK[o + 6])) continue;
        const dx = Math.max(ax - P.x, 0, P.x - bx),
          dy = Math.max(ay - P.y, 0, P.y - by),
          dz = Math.max(az - P.z, 0, P.z - bz),
          d = Math.sqrt(dx * dx + dy * dy + dz * dz),
          e = Math.min(EMBER - 1, (Math.sqrt(d) * 1.8) | 0);
        jarakE[c] = d;
        lanjutE[c] = kepalaE[e];
        kepalaE[e] = c;
      }
      for (let e = 0; e < EMBER; e++)
        for (let c = kepalaE[e]; c >= 0; c = lanjutE[c]) {
          const d = jarakE[c],
            q = LOD[c],
            s = q[1] ? q[bentuk((d * P.f) / P.mutu)] : q[0],
            n = s.lod[tingkatUntuk(d * D2)];
          T.muat(n);
          const D = T.data;
          let m = T.n;
          for (let v = s.o, z = s.o + n; v < z; v++) D[m++] = IX[v];
          T.n = m;
        }
    },
    batasB = jaringUtuh[0].getBoundingInfo();
  const susunan = [b1, b1p].map((b, i) =>
    susunanJaring(
      scene,
      i ? 'bangunanPejal' : 'bangunan',
      b,
      jaringUtuh[0],
      new BABYLON.BoundingInfo(batasB.minimum, batasB.maximum),
      isiPetak(i),
    ),
  );
  for (const q of susunan) mesh.push(...q.mesh);
  if (alur.length && !alur.some(a => a.n > 0)) alur.length = 0;
  const alir = alur.length
    ? [
        lalulintas(
          scene,
          b2,
          alur.map(a =>
            a.jenis === 'tol'
              ? {
                  ...a,
                  n: Math.floor(
                    a.n *
                      Math.min(1, (mobil - 40) / alur.reduce((s, q) => s + (q.jenis === 'tol' ? q.n : 0), 0)),
                  ),
                }
              : a,
          ),
        ),
      ]
    : [];
  for (const l of alir) mesh.push(...l.meshes);
  let alfa = null,
    susunA = null;
  if (kabel.i.length) {
    const NA = kabel.k.length,
      lama = [],
      P2 = new Map();
    for (let t = 0; t < NA; t++) {
      const a = kabel.i[t * 3],
        k = kabel.c[a * 4 + 3];
      if (k < 0.3) {
        lama.push(t);
        continue;
      }
      if (k < 0.7) kabel.k[t] = 80 * kabel.w[a * 2];
      const u = k < 0.7 && kabel.k[t] > 1.2 ? 96 : 32,
        kunci =
          (u === 96 ? 1e8 : 0) +
          (Math.floor(kabel.p[a * 3] / u) + 4000) * 1e4 +
          Math.floor(kabel.p[a * 3 + 2] / u) +
          4000;
      let q = P2.get(kunci);
      if (!q) P2.set(kunci, (q = []));
      q.push(t);
    } // kabel yang sudah lebih tipis dari sepersekian titik layar tidak digambar
    if (lama.length) {
      alfa = kabel.mesh('bayanganBangunan', scene, lama);
      alfa.material = b3;
      alfa.alphaIndex = -5;
      alfa.subMeshes[0].setBoundingInfo(alfa.getBoundingInfo());
      delete alfa._lod;
      mesh.push(alfa);
    }
    const A = [...P2.values()].map(L => {
        L.sort((a, b) => kabel.k[b] - kabel.k[a]);
        const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
          ix = new Uint32Array(L.length * 3);
        L.forEach((t, n) => {
          for (let q = 0; q < 3; q++) {
            const v = (ix[n * 3 + q] = kabel.i[t * 3 + q]);
            for (let e = 0; e < 3; e++) {
              const w = kabel.p[v * 3 + e];
              B[e] = Math.min(B[e], w);
              B[e + 3] = Math.max(B[e + 3], w);
            }
          }
        });
        return {
          ix,
          lod: hitungLod(L, kabel.k),
          B,
          r: Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 2,
        };
      }),
      W = A.reduce(
        (s, q) => s.map((v, i) => (i < 3 ? Math.min(v, q.B[i]) : Math.max(v, q.B[i]))),
        [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
      );
    if (A.length) {
      susunA = susunanJaring(
        scene,
        'bangunanAlfa',
        b3,
        kabel,
        new BABYLON.BoundingInfo(
          new BABYLON.Vector3(W[0], W[1], W[2]),
          new BABYLON.Vector3(W[3], W[4], W[5]),
        ),
        (T, P) => {
          for (const { ix, lod, B, r } of A) {
            if (!P.terlihat((B[0] + B[3]) / 2, (B[1] + B[4]) / 2, (B[2] + B[5]) / 2, r)) continue;
            const d = Math.hypot(
                Math.max(B[0] - P.x, 0, P.x - B[3]),
                Math.max(B[1] - P.y, 0, P.y - B[4]),
                Math.max(B[2] - P.z, 0, P.z - B[5]),
              ),
              n = lod[tingkatUntuk((d * P.f * KETAT) / P.mutu)];
            T.muat(n);
            const D = T.data;
            let m = T.n;
            for (let v = 0; v < n; v++) D[m++] = ix[v];
            T.n = m;
          }
        },
      );
      susunan.push(susunA);
      for (const m of susunA.mesh) {
        m.alphaIndex = -5;
        mesh.push(m);
      }
    }
  }
  for (const m of mesh) {
    m.freezeWorldMatrix();
    m.doNotSyncBoundingInfo = true;
  }
  const BH = [b1, b2, b3, b1p],
    mata0 = new BABYLON.Vector3(),
    mt = new BABYLON.Vector3(),
    kb = new BABYLON.Color3();
  hitung.segitigaDiam = N;
  hitung.duduk = duduknya;
  hitung.parkir = parkir.length;
  hitung.mobil = alir[0]?.jumlah || 0;
  const atur = (u = {}) => {
    const s = u.sunDir || u.matahari;
    if (s) {
      const v = larik(s);
      mt.set(v[0], v[1], v[2]).normalize();
    }
    if (u.kabut) {
      const k = u.kabut;
      k.r === undefined ? kb.set(...larik(k)) : kb.copyFrom(k);
    }
    for (const m of BH) {
      if (s) m.setVector3('sunDir', mt);
      if (u.kabut) m.setColor3('kabut', kb);
      for (const k of ['haze', 'fogD', 'fogK', 'udaraArah']) if (u[k] !== undefined) m.setFloat(k, u[k]);
    }
  };
  atur({ udaraArah: window.Tanah ? 1 : 0, ...udara, sunDir: sunDir || udara.sunDir || paket.matahari });
  for (const m of BH) m.setVector3('eye', mata0);
  const eng = scene.getEngine();
  if (uji) for (const q of susunan) q.uji();
  const perbarui = (waktu, mata) => {
    if (mata) mata0.copyFrom(mata);
    const c = scene.activeCamera,
      f = c ? (2 * Math.tan(c.fov / 2)) / eng.getRenderHeight() : 0.001;
    for (let i = 0; i < 3; i++) BH[i].setFloat('titik', f * 0.5);
    if (mata) for (const q of susunan) q.pilih();
    if (alfa) alfa.isVisible = !b3.options.defines.includes('#define CAHAYA'); // Cahaya aktif: bayangan lama tidak digambar sama sekali
    for (let i = 0; i < alir.length; i++) {
      alir[i].gerak(waktu, mata0);
      if (mata) alir[i].susun(waktu);
    }
  };
  perbarui(0, null);
  if (!uji) for (const G of [g, kabel]) for (const k of 'pncuwik') G[k] = []; // larik mentah tidak dipakai lagi setelah masuk kartu grafis
  return {
    mesh,
    bahan: b1,
    bahanLain: [b2, b3, b1p],
    perbarui,
    atur,
    halangan,
    tiang,
    lalu:
      tabrak && alir[0]
        ? {
            letak: alir[0].letak,
            jenisnya: alir[0].jenisnya,
            bentuk: j => {
              const C = contoh(0),
                [a, b] = C.mulai[j];
              return Tabrak.bentuk({
                g: C,
                kendaraan: 1,
                jenis: t => (C.i[t * 3] >= a && C.i[t * 3] < b ? undefined : null),
              });
            },
          }
        : null,
    menara: menaranya.map(m => ({
      x: m.x,
      z: m.z,
      y: m.y,
      tinggi: m.tinggi,
      lebar: m.lebar,
      putar: m.r,
      lengan: LENGAN.map(([f, l]) => ({ y: m.y + f * m.tinggi, setengah: l * m.tinggi })),
    })),
    bayanganT,
    hitung,
    geo: uji ? g : null,
    segitiga: () =>
      mesh.reduce((s, m) => s + (m.isVisible && m.layerMask ? m.subMeshes[0].indexCount / 3 : 0), 0),
    gambar: () => mesh.filter(m => m.isVisible && m.layerMask).length,
    buang() {
      for (const m of mesh) m.dispose();
      for (const l of alir) l.buang();
      for (const m of BH) m.dispose();
      if (!tekstur) at.dispose();
      bayanganT.dispose();
      const k = KOTOR.get(scene);
      if (k) {
        KOTOR.delete(scene);
        k.dispose();
      }
    },
  };
}

export { gugusRumah, BENTUK, pembangun, lintasan, dariPaket };
