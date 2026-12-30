// Benda kecil: gubuk, menara, jemuran, tong, pot, pagar, parabola.
import { Geo, searah, rapikan } from './geo.js';
import { kendaraan } from './kendaraan.js';
import { rng, pilih, BETON, badan, pelana } from './rumah.js';
import { P1 } from './dasar.js';

// Tanam kendaraan parkir ke geometri diam. daftar: [x, y, z, putar, jenis, [r,g,b], skala?]
// jauh = 1 dan 2 memakai bentuk sederhananya. g.tanamnya = [segitiga awal, akhir] tiap kendaraan
const CONTOH = [],
  contoh = j => (CONTOH[j] ||= j ? searah(kendaraan(new Geo(), j)) : rapikan(kendaraan()));
function tanam(g, daftar, jauh = 0) {
  const G = contoh(jauh);
  g.tanamnya = [];
  for (const q of daftar) {
    const a = g.k.length;
    g.tempel(G, ...G.mulai[q[4]], q);
    if (!jauh) {
      g.tempat(q[0], q[1], q[2], q[3], q[6] || 1, q[6] || 1, q[6] || 1);
      for (const [j, x, r, z] of G.tapak)
        if (j === q[4])
          for (const s of [1, -1])
            for (let k = 0; k < 11; k++) {
              const a = S => (S / 11) * 6.28318 + 0.3;
              if (Math.sin(a(k + 0.5)) < 0.6) continue;
              const p = (j, e) => [x + Math.cos(a(j)) * r, r + Math.sin(a(j)) * r, s * (z - e * 0.56)],
                A = p(k + 1, 0),
                B = p(k, 0),
                C = p(k, 1),
                D = p(k + 1, 1);
              g.tabrak(A, B, C, A, C, D);
            }
      g.tempat();
    }
    g.tanamnya.push([a, g.k.length]);
  }
  return g;
}

// ---------- benda kecil di sawah dan bukit ----------
// Gubuk sawah: empat tiang kayu, panggung bambu, atap seng tua atau terpal. Ukuran luar w x d, tinggi puncak h
function gubuk(g = new Geo(), w = 2.6, d = 3.2, h = 2.8, bibit = 1) {
  const R = rng(bibit * 31 + 7),
    X = w / 2 - 0.15,
    Z = d / 2 - 0.2,
    k = [0.36, 0.3, 0.24],
    e = h - 0.55,
    terpal = R() < 0.3,
    sel = terpal ? 'px' : pilih(R, ['m0', 'z1', 'z5', 'w1']),
    t = terpal
      ? pilih(R, [
          [0.24, 0.42, 0.58],
          [0.5, 0.45, 0.34],
        ])
      : [0.95, 0.92, 0.88],
    p = 0.75,
    m = (h - e) / Z,
    b = Z + 0.35;
  for (const [x, z] of [
    [-X, -Z],
    [X, -Z],
    [X, Z],
    [-X, Z],
    [-X, 0],
    [X, 0],
  ])
    g.batang([x, -1.2, z], [x, z ? e : h - 0.1, z], 0.11, k, 4, 0.6);
  for (const z of [-Z, Z]) g.batang([-X, e, z], [X, e, z], 0.08, k, 3, 0.5);
  for (const x of [-X, X]) {
    g.batang([x, e, -Z], [x, e, Z], 0.08, k, 3, 0.5);
    g.batang([x, 1.25, -Z], [x, 1.25, Z], 0.06, k, 3, 0.4);
  }
  g.kotak(0, p - 0.1, 0, w - 0.2, 0.1, d - 0.3, 'ky', {
    ot: { t: [1.15, 1.12, 1.05] },
    t: [0.8, 0.8, 0.8],
    uk: 1,
  });
  g.q([-X, 1.4, -Z], [X, 1.4, -Z], [X, p, -Z], [-X, p, -Z], 'ky', { t: [0.9, 0.88, 0.82], uk: 1 });
  const a = X + 0.3,
    y = h - m * b;
  for (const s of [1, -1])
    s > 0
      ? g.q([-a, h, 0], [a, h, 0], [a, y, b], [-a, y, b], sel, { t, uk: 2.4 })
      : g.q([a, h, 0], [-a, h, 0], [-a, y - 0.06, -b], [a, y - 0.06, -b], sel, {
          t: t.map(v => v * 0.93),
          uk: 2.4,
        });
  g.batang(
    [-a, h + 0.02, 0],
    [a, h + 0.02, 0],
    0.12,
    t.map(v => v * 0.6),
    3,
    0.6,
  );
  g.kotak(X * 0.4, p, -Z * 0.3, 0.7, 0.45, 0.5, 'px', { t: [0.62, 0.6, 0.52], uk: 0.4 });
  return g;
}
// Menara listrik rangka baja setinggi h, alas l x l, tiga pasang lengan sepanjang x. menara.lengan = titik gantung kabel [x, y] per bagian tinggi
const LENGAN = [
  [0.7, 0.125],
  [0.81, 0.105],
  [0.92, 0.088],
];
function menara(g = new Geo(), h = 38, l = 7, hemat = 0) {
  const w = [0.6, 0.62, 0.63],
    P = y => (l / 2) * Math.max(0.13, y < 0.62 ? 1 - 0.8 * (y / 0.62) : 0.2 - (0.05 * (y - 0.62)) / 0.38),
    T = [0, 0.14, 0.27, 0.39, 0.5, 0.6, 0.7, 0.79, 0.88, 0.94],
    S = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ];
  for (const [i, j] of S) {
    g.batang([(i * l) / 2, -2.5, (j * l) / 2], [i * P(0.62), h * 0.62, j * P(0.62)], 0.24, w, 4, 3);
    g.batang([i * P(0.62), h * 0.62, j * P(0.62)], [i * P(0.94), h * 0.94, j * P(0.94)], 0.17, w, 4, 2.4);
    g.batang([i * P(0.94), h * 0.94, j * P(0.94)], [0, h, 0], 0.12, w, 3, 1.6);
    g.kotak((i * l) / 2, -1.5, (j * l) / 2, 0.8, 1.8, 0.8, 'px', { t: BETON });
  }
  for (let k = 0; k < T.length - 1; k++)
    for (let q = 0; q < 4; q++) {
      const [a, b] = S[q],
        [c, d] = S[(q + 1) % 4],
        p0 = P(T[k]),
        p1 = P(T[k + 1]),
        y0 = T[k] * h,
        y1 = T[k + 1] * h;
      g.batang([a * p0, y0, b * p0], [c * p1, y1, d * p1], 0.1, w, 3, 1.4);
      if (hemat) continue;
      g.batang([c * p0, y0, d * p0], [a * p1, y1, b * p1], 0.1, w, 3, 1.4);
      g.batang([a * p1, y1, b * p1], [c * p1, y1, d * p1], 0.09, w, 3, 1.2);
    }
  for (const [f, r] of LENGAN)
    for (const s of [1, -1]) {
      const y = f * h,
        x = s * r * h,
        p = P(f);
      for (const z of [1, -1]) {
        g.batang([s * p, y, z * p], [x, y, 0], 0.13, w, 3, 1.8);
        g.batang([s * p, y + 0.045 * h, z * p], [x, y, 0], 0.1, w, 3, 1.5);
      }
      g.batang([x, y, 0], [x, y - 0.035 * h, 0], 0.16, [0.42, 0.3, 0.26], 4, 0.9);
    }
  return g;
}
// Gudang umum beratap pelana, sisi panjang d. Warna atap menentukan seng biru, abu-abu, atau karat
function gudangUmum(g = new Geo(), w = 18, d = 30, h = 8, warna = [0.4, 0.55, 0.72]) {
  const b = warna[2] - warna[0],
    biru = b > 0.06,
    o = {
      t: biru ? P1 : [0.86, 0.86, 0.84],
      sisi: biru ? 'pw' : 'dv',
      atap: biru ? 'pb' : b < -0.1 ? 'pa' : 'bk',
      lis: 0,
      akar: -3,
      ob: 0.5,
      os: 0.5,
    },
    e = h * 0.8;
  if (!biru && b >= -0.1) o.atap = 'z6';
  o.atap2 = o.atap;
  o.ta = biru ? [0.96, 0.97, 1] : [0.95, 0.95, 0.94];
  g.dalam(0, 0, 1.5707963, () => {
    badan(g, 0, 0, d, w, e, o);
    pelana(g, 0, 0, d, w, e, h, o);
  });
  const p = Math.min(5, w * 0.3),
    t = Math.min(4.6, e * 0.7);
  g.q(
    [-p / 2, t, d / 2 + 0.06],
    [p / 2, t, d / 2 + 0.06],
    [p / 2, 0, d / 2 + 0.06],
    [-p / 2, 0, d / 2 + 0.06],
    'px',
    { t: [0.2, 0.21, 0.22], gelap: 1.3 },
  );
  return g;
}

// ---------- benda kecil di sekitar rumah (semuanya dari video), murah: 10 sampai 40 segitiga ----------
// Warna cucian yang sudah sering dijemur: pudar, kebanyakan putih kusam, biru tua, abu, dan cokelat
const CUCIAN = [
  [0.76, 0.75, 0.71],
  [0.25, 0.3, 0.4],
  [0.5, 0.25, 0.24],
  [0.62, 0.55, 0.4],
  [0.27, 0.27, 0.29],
  [0.42, 0.5, 0.46],
  [0.8, 0.79, 0.75],
  [0.54, 0.45, 0.5],
  [0.47, 0.55, 0.62],
];
function jemuran(g, R) {
  const w = 2.4 + R() * 1.4,
    k = [0.42, 0.38, 0.32];
  for (const x of [-w / 2, w / 2]) {
    g.batang([x, -0.3, 0], [x, 1.75, 0], 0.045, k, 4, 0.35);
    g.batang([x, 1.7, -0.22], [x, 1.7, 0.22], 0.035, k, 3, 0.3);
  }
  const tali = (x, z) => 1.7 - 0.07 * (1 - ((2 * x) / w) ** 2);
  for (const z of [-0.18, 0.18]) {
    for (let i = 0; i < 4; i++) {
      const a = -w / 2 + (w * i) / 4,
        b = a + w / 4;
      g.batang([a, tali(a), z], [b, tali(b), z], 0.012, [0.8, 0.8, 0.78], 3, 0.3);
    }
    // Tiap helai: kisi yang melendut di tali, lipatan dan motifnya dihitung di shader. S = acak sendiri, supaya urutan R (letak benda sesudahnya) tidak berubah
    for (let x = -w / 2 + 0.12 + R() * 0.2; x < w / 2 - 0.4;) {
      const baju = R() < 0.6,
        l = baju ? 0.42 + R() * 0.14 : 0.5 + R() * 0.45,
        h = baju ? 0.55 + R() * 0.2 : 0.6 + R() * 0.55,
        t0 = pilih(R, CUCIAN),
        f = R() * 6,
        S = rng((f * 1e6) | 0),
        hs = S(),
        e = 0.94 + S() * 0.1,
        t = t0.map(v => v * e),
        x0 = x + l / 2,
        jenis = S();
      const helai = (nu, nv, kiri, kanan, y0, y1, z1, m, o = {}) =>
        g.kisi(
          nu,
          nv,
          (u, v) => {
            const X = kiri(v) + (kanan(v) - kiri(v)) * u;
            return [
              x0 + X,
              tali(x0 + X * 0.9) - y0 - (y1 - y0) * v * (1 + 0.035 * Math.sin(X * 11 + f)),
              z + z1 + v * (0.035 * Math.sin(X * 15 + f) + 0.03 * Math.sin(f)) + (o.z || 0) * v,
            ];
          },
          t,
          0.15 + m * 0.001,
          0.5,
          {
            n: (u, v) => [-0.35 * v * Math.cos((kiri(v) + (kanan(v) - kiri(v)) * u) * 15 + f), 0.05, 1],
            uv: (u, v) => [hs, v],
            w: (u, v, p) => [p[0] + hs * 50, y0 + (y1 - y0) * v],
          },
        );
      if (baju) {
        const a = l / 2,
          m = S() < 0.3 ? 1 : 0,
          balik = S() < 0.45,
          pj = S() < 0.3,
          b = a * (balik ? 1.04 : 0.98),
          yb = balik ? 0 : 0.02;
        helai(
          3,
          2,
          v => -a - (b - a) * v,
          v => a + (b - a) * v,
          0,
          h,
          0,
          m,
        ); // badan baju, sebagian dijepit terbalik di ujung bawahnya
        for (const s of [-1, 1]) {
          const p = pj ? h * 0.72 : 0.2,
            y = balik ? h * 0.97 - p * 0.25 : yb,
            lb = pj ? 0.055 : 0.085,
            m2 = s * (a - 0.035),
            k = s * (pj ? 0.05 : 0.1 + 0.04 * S());
          helai(
            1,
            1,
            v => m2 + k * v - lb + (balik ? 0 : 0.02 * s * v),
            v => m2 + k * v + lb,
            y,
            y + p,
            0.012,
            m,
            { z: 0.03 },
          );
        }
      } else if (jenis < 0.3 && l < 0.8) {
        const a = Math.min(0.24, l / 2),
          H = h * (S() < 0.35 ? 0.55 : 0.95);
        for (const s of [-1, 1])
          helai(
            2,
            2,
            v => (s > 0 ? 0.004 + 0.025 * v : -a - 0.01 * v),
            v => (s > 0 ? a + 0.01 * v : -0.004 - 0.025 * v),
            0,
            H,
            s * 0.006,
            0,
          );
      } // celana, dua kaki terpisah
      else {
        const m = jenis < 0.5 ? 4 : jenis < 0.74 ? 2 : jenis < 0.9 ? 3 : 1,
          a = l / 2,
          c = S();
        helai(
          3,
          2,
          v => -a + 0.02 * v,
          v => a - 0.03 * v * c,
          0,
          h,
          0.012,
          m,
        );
        helai(
          3,
          1,
          v => -a - 0.01 * v,
          v => a - 0.02 * v,
          0,
          h * (0.45 + 0.4 * c),
          -0.02,
          m,
          { z: -0.03 },
        );
      } // handuk, sarung, dan kain panjang dilipat di atas tali
      x += l + 0.06 + R() * 0.25;
    }
  }
}
function tumpukBata(g, R) {
  const w = 1.2 + R() * 1.1,
    d = 0.7 + R() * 0.4,
    h = 0.5 + R() * 0.5,
    b = R() < 0.65,
    t = b ? [0.7, 0.45, 0.36] : [0.66, 0.65, 0.61],
    k = b ? 0.01465 : 0.02265;
  g.kotak(0, -0.3, 0, w, h + 0.3, d, 'px', { t, k, gelap: 0.75, uk: 0.7 });
  g.kotak(w * 0.2, h, 0, w * 0.5, 0.22, d * 0.8, 'px', { t: t.map(v => v * 1.08), k, uk: 0.5 });
  if (R() < 0.6) g.kotak(-w * 0.8, -0.3, 0.3, 0.5, 0.42, 0.6, 'px', { t: t.map(v => v * 0.9), k, uk: 0.4 });
}
function antena(g, y, R) {
  const h = 1.6 + R() * 1.6,
    k = [0.5, 0.5, 0.5],
    r = R() * 3;
  g.batang([0, y - 0.6, 0], [0, y + h, 0], 0.06, k, 3, 0.45);
  const c = Math.cos(r),
    s = Math.sin(r);
  g.batang([-c * 0.6, y + h - 0.1, -s * 0.6], [c * 0.6, y + h - 0.1, s * 0.6], 0.04, k, 3, 0.35);
  for (const u of [-0.45, 0, 0.45])
    g.batang(
      [c * u - s * 0.4, y + h - 0.1, s * u + c * 0.4],
      [c * u + s * 0.4, y + h - 0.1, s * u - c * 0.4],
      0.03,
      k,
      3,
      0.3,
    );
}

// Barang rumah tangga. Semua berdiri di titik 0, menghadap +z, sisi -z menempel dinding
const PLASTIK = [
    [0.56, 0.17, 0.15],
    [0.2, 0.32, 0.48],
    [0.2, 0.38, 0.29],
    [0.68, 0.53, 0.25],
    [0.76, 0.76, 0.72],
    [0.42, 0.27, 0.24],
  ],
  tutup = (g, x, y, z, r, n, t) => {
    for (let k = 1; k < n - 1; k++) {
      const p = j => [x + Math.cos((j / n) * 6.28318) * r, y, z + Math.sin((j / n) * 6.28318) * r];
      g.s3(
        p(0),
        p(k),
        p(k + 1),
        'px',
        [
          [0, 0],
          [1, 1],
          [0, 1],
        ],
        { t, n: [0, 1, 0], uk: r },
      );
    }
  };
// Tabung dengan normal halus: r0 jari-jari kaki, buka = 0 bertutup, 1 ember terbuka, 2 pot berisi tanah. Bibir, tutup, dan kedalamannya dihitung di shader
const tong = (g, x, z, r, h, t, y = 0, k = 0.17, r0 = r, buka = 0) => {
  if (r > 0.26)
    for (let q = 2; q < 5; q++)
      g.tabrak(
        ...[0, q, q + 1].map(j => [
          x + Math.cos((j / 7) * 6.28318) * r,
          y + h,
          z + Math.sin((j / 7) * 6.28318) * r,
        ]),
      );
  const C = 6.28318,
    n = r > 0.26 ? 14 : buka ? 12 : 8,
    a = y - (y ? 0 : buka ? 0.04 : 0.1),
    sd = buka ? 45 : r > 0.26 ? 55 : 5;
  g.kisi(
    n,
    1,
    (u, v) => {
      const R = v ? r : r0;
      return [x + Math.cos(u * C) * R, v ? y + h : a, z + Math.sin(u * C) * R];
    },
    t,
    k,
    r * 1.3,
    {
      n: u => [Math.cos(u * C), r > r0 ? -0.12 : 0, Math.sin(u * C)],
      uv: (u, v) => [sd, buka ? (1 - v) * h : v],
      w: (u, v) => [u * C * r + x * 3, v ? h : 0],
    },
  );
  const q = (u, v) => {
    const p = (Math.round((u * n) / 2) / n) * C;
    return v ? C - p : p;
  };
  g.kisi(n / 2, 1, (u, v) => [x + Math.cos(q(u, v)) * r, y + h, z + Math.sin(q(u, v)) * r], t, k, r, {
    n: () => [0, 1, 0],
    uv: (u, v) => [15 + 10 * buka + Math.cos(q(u, v)), Math.sin(q(u, v))],
    w: (u, v, p) => [p[0], h],
  });
};
// Kursi plastik: kaki siku meruncing, dudukan cekung, sandaran melengkung berlubang, tangan kursi melengkung turun ke depan
function kursiPlastik(g, x, z, t) {
  g.datar(x, 0.45, z, 0.23, 0.23);
  const K = 0.17,
    D = t.map(v => v * 0.86),
    w = (u, v, p) => [p[0] * 1.3 + p[2] + x, p[1]];
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      for (const q of [0, 1])
        g.kisi(
          1,
          1,
          (u, v) => {
            const y = v ? -0.05 : 0.42,
              s = 1 + v * 0.17,
              b = (0.075 - 0.03 * v) * u;
            return [x + i * (0.215 * s - (q ? b : 0)), y, z + j * (0.21 * s - (q ? 0 : b))];
          },
          D,
          K,
          0.4,
          { n: () => (q ? [0, 0, j] : [i, 0, 0]), w },
        );
  g.kisi(1, 1, (u, v) => [x + (u - 0.5) * 0.46, 0.435 - 0.012 * v, z + (v - 0.5) * 0.46], t, K, 0.5, {
    n: (u, v) => [(0.5 - u) * 0.3, 1, (0.5 - v) * 0.3],
    w,
  });
  for (const [a, b, n] of [
    [
      [-0.23, 0.23],
      [0.23, 0.23],
      [0, 0, 1],
    ],
    [
      [0.23, 0.23],
      [0.23, -0.23],
      [1, 0, 0],
    ],
    [
      [-0.23, -0.23],
      [-0.23, 0.23],
      [-1, 0, 0],
    ],
  ])
    g.kisi(
      1,
      1,
      (u, v) => [x + a[0] + (b[0] - a[0]) * u, 0.43 - 0.055 * v, z + a[1] + (b[1] - a[1]) * u],
      D,
      K,
      0.4,
      { n: () => n, w },
    );
  const S = (a, h) => [
      x + 0.215 * a * (1 + 0.06 * h),
      0.44 + h * 0.4,
      z - 0.2 - 0.055 * (1 - a * a) - 0.085 * h,
    ],
    ns = a => [-a * 0.45, 0.15, 1];
  g.kisi(4, 1, (u, v) => S(u * 2 - 1, (v ? 0.74 : 1) - 0.07 * (2 * u - 1) ** 2 * (1 - v)), t, K, 0.5, {
    n: u => ns(u * 2 - 1),
    w,
  });
  for (let i = 0; i < 5; i++) {
    const a = -1 + i * 0.425,
      b = a + 0.3;
    g.kisi(1, 1, (u, v) => S(u ? b : a, v ? 0.01 : 0.75), t, K, 0.35, { n: u => ns(u ? b : a), w });
  }
  for (const s of [-1, 1])
    g.kisi(
      3,
      1,
      (u, v) => {
        const q = Math.round(u * 3),
          Y = [0.665, 0.665, 0.64, 0.43][q],
          Z = [-0.235, 0.04, 0.19, 0.225][q];
        return [x + s * (0.215 + 0.055 * v), Y, z + Z];
      },
      t,
      K,
      0.4,
      { n: u => (u > 0.7 ? [0, 0.4, 1] : [0, 1, 0.15]), w },
    );
}
// Tanaman pot. Satu daun = pita 2 atau 3 ruas; tulang daun, belang, dan tepinya di shader
function daunPot(g, x, y, z, a, w, L, t, k, puntir = 0) {
  const c = Math.cos(a),
    s = Math.sin(a),
    n = L.length - 1,
    q = Math.cos(puntir),
    e = Math.sin(puntir);
  g.kisi(
    1,
    n,
    (u, v) => {
      const [d, h, l] = L[Math.round(v * n)],
        b = (u - 0.5) * 2 * l * w;
      return [x + c * d - (s * q - c * e) * b, y + h, z + s * d + (c * q + s * e) * b];
    },
    t,
    k,
    0.5,
    {
      n: (u, v) => {
        const [d0, h0] = L[Math.max(0, Math.round(v * n) - 1)],
          [d1, h1] = L[Math.min(n, Math.round(v * n) + 1)],
          l = Math.hypot(d1 - d0, h1 - h0) || 1,
          m = (h1 - h0) / l,
          o = (d1 - d0) / l,
          b = (u - 0.5) * 1.1;
        return [-c * m + s * b, Math.max(0.25, o) + 0.15, -s * m - c * b];
      },
      uv: (u, v) => [u * 2 - 1, v],
      w: (u, v) => [u * w * 2 + x * 7, v * 0.5],
    },
  );
}
function tanamanPot(g, x, y, z, r, m, H, A, S) {
  const j = S(),
    T = v => H.map((h, i) => h * v[i]);
  if (j < 0.4) {
    const t = T(S() < 0.4 ? [1.35, 1.12, 1.0] : [0.95, 1.0, 0.9]),
      n = 7 + ((S() * 2) | 0);
    for (let k = 0; k < n; k++) {
      const [a0, l0, q] = A[k % 6],
        a = k < 6 ? a0 : a0 + 0.5 + S(),
        l = l0 * (1.1 + 0.5 * S()),
        h = m * (0.42 + 0.4 * S());
      daunPot(
        g,
        x,
        y,
        z,
        a,
        0.02 + 0.01 * S(),
        [
          [0.02, 0, 0.7],
          [l * 0.38, h * 0.85, 1],
          [l * 0.95, h * (0.95 - 0.2 * S()), 0.85],
          [l * 1.55, h * (0.35 + 0.35 * S()), 0],
        ],
        t.map(v => v * q),
        0.186,
      );
    }
  } // melengkung keluar dan merunduk
  else if (j < 0.74) {
    const merah = S() < 0.35,
      t = T(merah ? [1.5, 0.72, 1.5] : S() < 0.5 ? [0.75, 0.92, 0.85] : [1.1, 1.08, 1]),
      n = 6 + ((S() * 3) | 0);
    for (let k = 0; k < n; k++) {
      const [a0, l0, q] = A[k % 6],
        dl = k % 3 === 2,
        a = k < 6 ? a0 : a0 + 0.55,
        l = l0 * (dl ? 0.45 : 1) + 0.03,
        h = m * (dl ? 0.8 : 0.42 + 0.28 * S()) + 0.06,
        p = 0.13 + 0.09 * S();
      daunPot(
        g,
        x,
        y,
        z,
        a,
        p * 0.42,
        [
          [0.01, 0, 0.1],
          [l * 0.55, h, 0.16],
          [l * 0.55 + p * 0.55, h + 0.03, 1],
          [l * 0.55 + p * 1.5, h - 0.05 - 0.06 * S(), 0],
        ],
        t.map(v => v * q),
        0.19,
      );
    }
  } // rumpun daun lebar bertangkai
  else {
    const t = T([1.05, 1.0, 1.5]),
      n = 6 + ((S() * 4) | 0);
    for (let k = 0; k < n; k++) {
      const [a0, l0, q] = A[k % 6],
        a = a0 + (k > 5 ? 0.5 : 0),
        d = r * (k > 5 ? 0.15 : 0.55) * (0.5 + 0.5 * S()),
        h = m * (0.55 + 0.5 * S()) + 0.08,
        e = 0.03 + 0.1 * S();
      daunPot(
        g,
        x,
        y,
        z,
        a,
        0.024 + 0.012 * S(),
        [
          [d, 0, 0.75],
          [d + e * 0.4, h * 0.55, 1],
          [d + e, h, 0],
        ],
        t.map(v => v * q),
        0.194,
        S() * 2 - 1,
      );
    }
  }
} // lidah mertua: bilah tegak agak terpuntir
const BENDA = {
  pot(g, R) {
    const n = 2 + ((R() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const x = (i - n / 2) * 0.55 + R() * 0.15,
        r = 0.13 + R() * 0.07,
        h = 0.22 + R() * 0.12,
        w = pilih(R, [
          [0.5, 0.3, 0.23],
          [0.56, 0.54, 0.5],
          [0.17, 0.17, 0.17],
          [0.68, 0.67, 0.63],
        ]),
        H = [0.17 + R() * 0.12, 0.27 + R() * 0.11, 0.1];
      tong(g, x, 0.25, r, h, w, 0, 0.175, r * 0.72, 2);
      const m = 0.3 + R() * 0.5,
        S = rng((m * 1e6) | 0),
        A = [];
      for (let k = 0; k < 6; k++) {
        A.push([k * 1.05 + R(), 0.16 + R() * 0.16, 0.8 + (R() + R() + R()) * 0.17]);
      }
      tanamanPot(g, x, h - (S() < 0.5 ? 0.02 : 0.03), 0.25, r, m, H, A, S);
    }
  },
  kursi(g, R) {
    const t = pilih(R, PLASTIK),
      n = 1 + ((R() * 2) | 0);
    for (let i = 0; i < n; i++) {
      const x = i * 0.75,
        z = 0.4 + R() * 0.2;
      kursiPlastik(g, x, z, t);
    }
    if (R() < 0.5) tong(g, 0.38, 0.95, 0.28, 0.5, [0.4, 0.31, 0.23], 0, 0.175);
  },
  ember(g, R) {
    const n = 1 + ((R() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const z = 0.3 + R() * 0.3,
        r = 0.15 + R() * 0.05;
      tong(g, i * 0.45 - 0.4, z, r, 0.3 + R() * 0.08, pilih(R, PLASTIK), 0, 0.17, r * 0.76, 1);
    }
    tong(
      g,
      0.9,
      0.35,
      0.3,
      0.85,
      pilih(R, [
        [0.19, 0.3, 0.45],
        [0.17, 0.17, 0.175],
      ]),
      0,
      0.17,
      0.285,
    );
  },
  gas(g, R) {
    const n = 2 + ((R() * 3) | 0);
    for (let i = 0; i < n; i++) {
      tong(g, i * 0.36 - 0.4, 0.3, 0.14, 0.34, [0.33, 0.48, 0.29]);
      g.batang([i * 0.36 - 0.4, 0.34, 0.3], [i * 0.36 - 0.4, 0.42, 0.3], 0.09, [0.5, 0.5, 0.48], 5, 0.2);
    }
    if (R() < 0.6) for (let i = 0; i < 2; i++) tong(g, 0.95 + i * 0.33, 0.3, 0.14, 0.42, [0.5, 0.6, 0.68]);
  },
  kayu(g, R) {
    const w = 1.3 + R(),
      n = 3;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < 5 - (j % 2); i++) {
        const y = 0.08 + j * 0.16,
          z = 0.15 + i * 0.17 + (j % 2) * 0.08;
        g.batang(
          [-w / 2 + R() * 0.15, y, z],
          [w / 2 - R() * 0.15, y, z],
          0.155,
          [0.36 + R() * 0.16, 0.27 + R() * 0.1, 0.18 + R() * 0.06],
          4,
          0.4,
        );
      }
  },
  meja(g, R) {
    const k = [0.44, 0.31, 0.2];
    g.kotak(0, 0.38, 0.4, 1.6, 0.06, 0.5, 'px', { t: k, uk: 0.8 });
    for (const x of [-0.7, 0.7])
      for (const z of [0.2, 0.6]) g.batang([x, -0.1, z], [x, 0.4, z], 0.07, k, 4, 0.4);
    if (R() < 0.5) tong(g, 0.4, 0.4, 0.12, 0.2, pilih(R, PLASTIK), 0.44);
  },
  karung(g, R) {
    const t = pilih(R, [
      [0.74, 0.73, 0.67],
      [0.64, 0.57, 0.44],
    ]);
    for (let i = 0; i < 5; i++) {
      const x = (i % 3) * 0.55 - 0.5 + R() * 0.08,
        y = i > 2 ? 0.28 : 0;
      const e = 0.84 + (R() + R() + R()) * 0.053,
        X = x + (i > 2 ? 0.28 : 0);
      g.datar(X, y + 0.28, 0.4, 0.25, 0.375);
      g.kisi(
        3,
        3,
        (u, v) => {
          const a = u * 3.14159,
            b = v < 0.1 || v > 0.9 ? 0.74 : 1,
            c = [-0.38, -0.27, 0.27, 0.38][Math.round(v * 3)];
          return [
            X - Math.cos(a) * 0.27 * b,
            y - 0.02 + Math.pow(Math.sin(a), 0.6) * 0.3 * (b < 1 ? 0.55 : 1),
            0.4 + c,
          ];
        },
        t.map(v => v * e),
        0.175,
        0.5,
        { n: (u, v) => [-Math.cos(u * 3.14159), Math.sin(u * 3.14159) + 0.1, (v - 0.5) * 1.4] },
      );
    }
  },
  asbes(g, R) {
    const t = [0.62, 0.61, 0.58];
    for (let i = 0; i < 3; i++)
      g.q(
        [-0.8 + i * 0.22, 1.5 - i * 0.1, 0.08 + i * 0.05],
        [0.3 + i * 0.22, 1.52 - i * 0.1, 0.08 + i * 0.05],
        [0.3 + i * 0.22, -0.05, 0.5 + i * 0.07],
        [-0.8 + i * 0.22, -0.05, 0.5 + i * 0.07],
        pilih(R, ['z1', 'z4', 'm0']),
        { t, uk: 1 },
      );
  },
};
// Pagar bambu sepanjang x, panjang w
function pagarBambu(g, w, R) {
  const t = pilih(R, [
    [0.58, 0.5, 0.33],
    [0.46, 0.4, 0.31],
    [0.5, 0.52, 0.3],
  ]);
  for (const y of [0.35, 0.85])
    g.batang(
      [-w / 2, y, 0.03],
      [w / 2, y, 0.03],
      0.05,
      t.map(v => v * 0.85),
      3,
      0.5,
    );
  for (let x = -w / 2; x <= w / 2; x += 0.21) {
    const h = 1.0 + R() * 0.18,
      m = 0.8 + R() * 0.35;
    g.batang(
      [x, -0.35, 0],
      [x + (R() - 0.5) * 0.05, h, 0],
      0.055,
      t.map(v => v * m),
      3,
      0.5,
    );
  }
}
function parabola(g, x, y, z, R) {
  const t = pilih(R, [
      [0.8, 0.8, 0.78],
      [0.32, 0.33, 0.34],
      [0.62, 0.28, 0.22],
    ]),
    r = 0.45,
    n = 10,
    D = [0.45, 0.62, 0.64],
    T = [0.82, 0, -0.57],
    U = [D[1] * T[2], D[2] * T[0] - D[0] * T[2], -D[1] * T[0]];
  g.batang([x, y - 0.5, z], [x, y + 0.5, z], 0.06, [0.5, 0.5, 0.5], 4, 0.5);
  const P = (a, q, e) =>
    [0, 1, 2].map(i => [x, y + 0.6, z][i] + (T[i] * Math.cos(a) + U[i] * Math.sin(a)) * q + D[i] * e);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.28318,
      b = ((k + 1) / n) * 6.28318;
    g.s3(
      [x, y + 0.6, z],
      P(a, r, 0.16),
      P(b, r, 0.16),
      'px',
      [
        [0, 0],
        [1, 1],
        [0, 1],
      ],
      { t, uk: 0.8 },
    );
  }
  g.batang(P(0, r, 0.16), P(0, 0.05, 0.5), 0.03, [0.4, 0.4, 0.4], 3, 0.3);
}
// Tiang listrik beton 8,5 m dengan palang, isolator, dan kadang trafo. Hasil: tinggi kabel
function tiangListrik(g, trafo) {
  const b = [0.6, 0.59, 0.56],
    h = 8.5;
  g.batang([0, -1.2, 0], [0, 4, 0], 0.34, b, 7, 3);
  g.batang([0, 4, 0], [0, h, 0], 0.25, b, 7, 2.4);
  g.batang([-0.8, 8.05, 0], [0.8, 8.05, 0], 0.11, [0.42, 0.42, 0.42], 4, 1.2);
  for (const x of [-0.7, 0, 0.7]) {
    g.batang([x, 8.05, 0], [x, 8.3, 0], 0.12, [0.5, 0.3, 0.2], 5, 0.4);
  }
  g.batang([-0.8, 8.05, 0], [0, 7.3, 0], 0.05, [0.42, 0.42, 0.42], 3, 0.5);
  g.batang([0.8, 8.05, 0], [0, 7.3, 0], 0.05, [0.42, 0.42, 0.42], 3, 0.5);
  for (let y = 2.6; y < 6; y += 0.9) g.batang([-0.2, y, 0], [0.2, y, 0], 0.035, [0.4, 0.4, 0.4], 3, 0.3);
  if (trafo) {
    g.batang([0.1, 5.6, 0.45], [0.1, 6.7, 0.45], 0.72, [0.55, 0.58, 0.58], 9, 1);
    g.batang([0.1, 6.7, 0.45], [0.1, 6.95, 0.45], 0.16, [0.5, 0.3, 0.2], 5, 0.3);
    g.batang([-0.4, 5.55, 0.45], [0.6, 5.55, 0.45], 0.1, [0.4, 0.4, 0.4], 4, 0.6);
  } else {
    g.batang([0, 6.6, 0.1], [0, 6.9, 1.1], 0.06, [0.5, 0.5, 0.5], 4, 0.6);
    g.kotak(0, 6.84, 1.25, 0.2, 0.1, 0.5, 'px', { t: [0.72, 0.73, 0.72], muka: 'fbrltd', uk: 0.4 });
  }
}
// Terpal dengan gabah dijemur, ukuran w x d
function jemurGabah(g, w, d, R) {
  const t = pilih(R, [
    [0.22, 0.34, 0.48],
    [0.5, 0.33, 0.21],
    [0.27, 0.4, 0.33],
  ]);
  for (let i = 0; i < 60; i++) R();
  const S = rng((w * 977 + d * 131 + g.m[4] * 7) | 0),
    f = S() * 9,
    X = Array.from({ length: 13 }, () => S() - 0.5),
    Z = Array.from({ length: 11 }, () => S() - 0.5),
    hs = S();
  g.datar(0, 0.06, 0, w / 2, d / 2);
  g.kisi(
    12,
    10,
    (u, v) => {
      const a = u * 2 - 1,
        b = v * 2 - 1,
        i = Math.round(u * 12),
        j = Math.round(v * 10),
        e = Math.max(Math.abs(a), Math.abs(b)),
        tp = e > 0.99 ? 1 : 0;
      return [
        (a * w) / 2 - tp * Math.sign(a) * (Math.abs(a) > 0.99 ? 0.06 + 0.11 * Z[j] : 0) + X[i] * 0.05,
        0.035 +
          (tp
            ? 0.012 + 0.035 * Math.max(0, Math.sin(i * 2.7 + j * 3.1 + f))
            : 0.022 * Math.max(0, 1 - e * e) + 0.006 * Math.sin(i * 1.9 + f) * Math.sin(j * 2.3)),
        (b * d) / 2 - tp * Math.sign(b) * (Math.abs(b) > 0.99 ? 0.06 + 0.11 * X[i] : 0) + Z[j] * 0.05,
      ];
    },
    t,
    0.18,
    1,
    {
      n: (u, v) => {
        const e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) > 0.49;
        return [Math.sin(u * 31 + f) * (e ? 0.3 : 0.05), 1, Math.sin(v * 27 + f) * (e ? 0.3 : 0.05)];
      },
      uv: (u, v) => [u * 2 - 1, v * 2 - 1],
      w: (u, v) => [(u - 0.5) * w + hs * 9, (v - 0.5) * d],
    },
  );
}
// Potong garis [x, z] di tepi peta lalu lanjutkan dengan cerminnya sepanjang d
const LUAS = window.Lokasi ? Lokasi.ukuran : 960,
  SET = LUAS / 2; // sisi peta (m) dan setengahnya
function cermin(L, d = 300, T = SET) {
  const dl = p => Math.abs(p[0]) <= T && Math.abs(p[1]) <= T,
    a = L.findIndex(dl);
  if (a < 0) return L;
  let b = L.length - 1;
  while (!dl(L[b])) b--;
  const M = L.slice(a, b + 1),
    batas = (p, q) => {
      let t = 1;
      for (const i of [0, 1])
        if (Math.abs(q[i]) > T) t = Math.min(t, (Math.sign(q[i]) * T - p[i]) / (q[i] - p[i]));
      return p.map((v, i) => v + (q[i] - v) * t);
    };
  const ekor = (urut, luar) => {
    if (!luar || urut.length < 2) return [];
    const e = batas(urut[0], luar),
      i = Math.abs(Math.abs(e[0]) - T) < 0.01 ? 0 : 1,
      s = Math.sign(e[i]) * 2 * T,
      H = [e];
    let l = 0;
    for (let k = 0; k < urut.length && l < d; k++) {
      const q = [...urut[k]];
      q[i] = s - q[i];
      l += Math.hypot(q[0] - H[H.length - 1][0], q[1] - H[H.length - 1][1]);
      if (k || l > 4) H.push(q);
    }
    return H;
  };
  const kiri = ekor(M, L[a - 1]).reverse(),
    kanan = ekor([...M].reverse(), L[b + 1]);
  return [...kiri, ...M, ...kanan];
}

export {
  contoh,
  SET,
  tanam,
  gubuk,
  menara,
  gudangUmum,
  PLASTIK,
  tong,
  BENDA,
  tiangListrik,
  LENGAN,
  jemuran,
  tumpukBata,
  antena,
  pagarBambu,
  parabola,
  jemurGabah,
  LUAS,
  cermin,
};
