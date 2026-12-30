// Pabrik, gudang, silo, balai, dan halamannya.
import { Geo } from './geo.js';
import { BAJA, PUTIH, ATAPB, badan, pelana, pelanaZ, toren, gabungTempat, rng, pilih } from './rumah.js';
import { P1 } from './dasar.js';
import { ekskavator, loader, tangki } from './kendaraan.js';

// Pondasi beton yang turun ke bawah lantai, supaya bangunan tidak menggantung di tanah yang tidak rata
const alas = (g, x0, x1, z0, z1, dalam = 3, y = 0) =>
  g.kotak((x0 + x1) / 2, y - dalam, (z0 + z1) / 2, x1 - x0, dalam, z1 - z0, 'px', {
    muka: 'fbrl',
    t: [0.6, 0.59, 0.55],
    gelap: 0.55,
  });
// Titik pabrik pada bingkai denah pabrik: x = menjauhi viaduk rel ganda (ke arah tol), z = ke arah rel lama. [x, y, z, putar]
const PABRIK = {
  balaiMerah: [21.35, 0, -35.6, 0, 1.07],
  balaiBiru: [49.4, 0, -57, 0, 1.12],
  silo: [101.9, 0, -12.6, 0, 1.04],
  gudangMiring: [141.2, 0, -20.6, 0.037, 1.17],
  gudangPetak: [182.9, 1, -24.7, 0.03, 1.15],
};
// Balai besar atap cokelat (25,4 x 71 m) + balai rendah di kanannya (17,4 m). Muka +z menghadap rel
function balaiMerah(g = new Geo()) {
  const X0 = -21.35,
    A = X0 + 25.36,
    B = X0 + 42.71,
    m = (X0 + A) / 2,
    n = (A + B) / 2,
    z = 35.4,
    e = 12.76,
    r = 15.44,
    eb = 6.26,
    rb = 7.33,
    l = 0.35;
  const muka = (x0, x1, y0, y1, s, a) => {
    const M = (x0 + x1) / 2,
      V = 1 - y0 / y1;
    g.q([x0, y0, z], [x1, y0, z], [x1, 0, z], [x0, 0, z], s, { r: [a, V, 1 - a, 1] });
    g.s3([M, y1, z], [x1, y0, z], [x0, y0, z], s, [
      [0.5, 0.02],
      [1 - a, V],
      [a, V],
    ]);
  };
  alas(g, X0, B, -z, z);
  muka(X0, A, e, r, 'pd', 0.02);
  muka(A, B, eb, rb, 'pe1', 0.02);
  const blk = (x0, x1, y0, y1) => {
    g.q([x1, y0, -z], [x0, y0, -z], [x0, 0, -z], [x1, 0, -z], 'pw', {
      r: [0.05, 0.05, 0.95, 0.62],
      t: [0.85, 0.88, 0.92],
    });
    g.s3(
      [(x0 + x1) / 2, y1, -z],
      [x0, y0, -z],
      [x1, y0, -z],
      'pw',
      [
        [0.5, 0.05],
        [0.9, 0.2],
        [0.1, 0.2],
      ],
      { t: [0.85, 0.88, 0.92] },
    );
  };
  blk(X0, A, e, r);
  blk(A, B, eb, rb);
  g.q([m, r, z + l], [m, r, -z - l], [A + 0.5, e - 0.1, -z - l], [A + 0.5, e - 0.1, z + l], 'pa');
  g.q([m, r, -z - l], [m, r, z + l], [X0 - 0.5, e - 0.1, z + l], [X0 - 0.5, e - 0.1, -z - l], 'pal');
  g.q([n, rb, z + l], [n, rb, -z], [B + 0.5, eb - 0.08, -z], [B + 0.5, eb - 0.08, z + l], 'pb');
  g.q([n, rb, -z], [n, rb, z + l], [A, eb, z + l], [A, eb, -z], 'pbl');
  // sisi kanan atas balai besar: celah gelap di bawah atap lalu seng biru terang
  g.q([A, e - 0.2, z], [A, e - 0.2, -z], [A, e - 1.1, -z], [A, e - 1.1, z], 'px', {
    t: [0.13, 0.14, 0.17],
  });
  g.q([A, e - 1.1, z], [A, e - 1.1, -z], [A, eb, -z], [A, eb, z], 'bt', { gelap: 0.9 });
  g.q([X0, e, -z], [X0, e, z], [X0, 0, z], [X0, 0, -z], 'pd', {
    r: [0.55, 0.2, 0.95, 0.55],
    t: [0.9, 0.92, 0.95],
  });
  g.q([B, eb, z], [B, eb, -z], [B, 0, -z], [B, 0, z], 'bt', { t: [0.86, 0.9, 0.95], gelap: 0.8 });
  for (const [a, b, w] of [
    [z - 5, z - 13, [0.55, 0.5, 0.42]],
    [z - 17, z - 22, [0.16, 0.18, 0.22]],
  ])
    g.q([B + 0.12, 4.6, a], [B + 0.12, 4.6, b], [B + 0.12, 0, b], [B + 0.12, 0, a], 'px', { t: w });
  const br = [0.45, 0.33, 0.31];
  g.batang([X0 - 0.5, e - 0.12, z + l], [m, r, z + l], 0.22, br);
  g.batang([m, r, z + l], [A + 0.5, e - 0.12, z + l], 0.22, br);
  // gubuk terpal biru dan peti kemas putih di depan muka
  for (const [a, b, y0, y1, z0, z1, w] of [
    [-1.6, 2.4, 3.1, 2.5, 1, 4.6, [0.27, 0.5, 0.7]],
    [2.2, 5.8, 3, 2.45, 1, 5, [0.33, 0.56, 0.74]],
    [-2.2, 1.4, 2.5, 1.95, 4.2, 6.6, [0.52, 0.62, 0.68]],
    [1.2, 6, 2.4, 1.9, 4.6, 6.8, [0.25, 0.46, 0.66]],
  ])
    g.q([X0 + a, y0, z + z0], [X0 + b, y0, z + z0], [X0 + b, y1, z + z1], [X0 + a, y1, z + z1], 'z5', {
      t: w.map(v => v * 2.2),
    });
  g.kotak(X0 + 2, 0, z + 3.2, 5.6, 2.2, 3.4, 'px', { t: [0.3, 0.33, 0.36], muka: 'fbrl' });
  g.kotak(X0 + 24, 0, z + 1.9, 12.2, 2.6, 2.44, 'pk', { t: [1.02, 1, 0.96], atasSel: 'z4' });
  return g;
}
function balaiBiru(g = new Geo()) {
  const X = 6.72,
    Z = 14.7,
    e = 5.84,
    r = 6.75;
  alas(g, -X, X, -Z, Z);
  for (const s of [1, -1]) {
    g.q([-X * s, e, Z * s], [X * s, e, Z * s], [X * s, 0, Z * s], [-X * s, 0, Z * s], 'pw', {
      r: [0.02, 0.05, 0.5, 0.6],
      t: [0.95, 1, 1.05],
    });
    g.s3([0, r, Z * s], [X * s, e, Z * s], [-X * s, e, Z * s], 'pw', [
      [0.25, 0.15],
      [0.4, 0.22],
      [0.1, 0.22],
    ]);
  }
  g.q([X, e, Z], [X, e, -Z], [X, 0, -Z], [X, 0, Z], 'pw', {
    r: [0.02, 0.05, 0.98, 0.6],
    t: [0.75, 0.8, 0.85],
  });
  g.q([-X, e, -Z], [-X, e, Z], [-X, 0, Z], [-X, 0, -Z], 'pw', {
    r: [0.02, 0.05, 0.98, 0.6],
    t: [0.75, 0.8, 0.85],
  });
  g.q(
    [-X - 0.3, e, -Z - 0.3],
    [0, r + 0.04, -Z - 0.3],
    [0, r + 0.04, Z + 0.3],
    [-X - 0.3, e, Z + 0.3],
    'pc',
    { r: [0.03, 0.02, 0.39, 0.9] },
  );
  g.q([0, r + 0.04, -Z - 0.3], [X + 0.3, e, -Z - 0.3], [X + 0.3, e, Z + 0.3], [0, r + 0.04, Z + 0.3], 'pc', {
    r: [0.39, 0.02, 0.97, 0.9],
  });
  return g;
}
// Lima silo semen, garis tengah 4,9 m, tinggi 25 m, di atas rangka baja; ban berjalan miring ke +x
function silo(g = new Geo(), sisi = 14) {
  const T = [
      [-9.1, 0.75],
      [-4.3, 2.7],
      [0.94, 2.5],
      [5.9, -0.75],
      [8.4, -5.5],
    ],
    r = 2.6,
    y0 = 10.1,
    y1 = 25;
  for (const [x, z] of T) {
    for (let k = 0; k < sisi; k++) {
      const a = (k / sisi) * 6.28318,
        b = ((k + 1) / sisi) * 6.28318,
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b),
        P = (c, s, R, y) => [x + c * R, y, z + s * R],
        u = t => Math.abs((((t / sisi) * 2) % 2) - 1),
        N = (R, y) => [ca + cb, 0, sa + sb];
      g.q(P(cb, sb, r, y1), P(ca, sa, r, y1), P(ca, sa, r, y0), P(cb, sb, r, y0), 'si', {
        mx: [(k + 1) * 1.167, k * 1.167],
        uv: [
          [0.08 + 0.66 * u(k + 1), 0],
          [0.08 + 0.66 * u(k), 0],
          [0.08 + 0.66 * u(k), 1],
          [0.08 + 0.66 * u(k + 1), 1],
        ],
        t: [1.08, 1.07, 1.04],
        nn: [
          [cb, 0, sb],
          [ca, 0, sa],
          [ca, 0, sa],
          [cb, 0, sb],
        ],
      });
      g.q(P(cb, sb, r, y0), P(ca, sa, r, y0), P(ca, sa, 0.7, y0 - 2.2), P(cb, sb, 0.7, y0 - 2.2), 'px', {
        t: [0.5, 0.5, 0.48],
        gelap: 0.6,
      });
      g.s3(
        [x, y1 + 0.75, z],
        P(ca, sa, r, y1),
        P(cb, sb, r, y1),
        'px',
        [
          [0, 0],
          [1, 1],
          [0, 1],
        ],
        { t: [0.8, 0.8, 0.76] },
      );
      for (const y of [0.55, 1.05]) g.batang(P(ca, sa, r, y1 + y), P(cb, sb, r, y1 + y), 0.07, PUTIH, 3, 0.9);
      g.batang([x + ca * r, y1, z + sa * r], [x + ca * r, y1 + 1.05, z + sa * r], 0.06, PUTIH, 3, 0.6);
    }
    g.kotak(x, y1 + 0.5, z, 1, 0.8, 1, 'px', { muka: 'fbrlt', t: [0.95, 0.95, 0.92] });
    const k = 1.72;
    for (const [i, j] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ])
      g.batang([x + i * k, 0, z + j * k], [x + i * k, y0 + 0.3, z + j * k], 0.36, [0.3, 0.3, 0.3]);
    for (const [a, b, h, w] of [
      [1.1, 1.3, 2.4, [0.3, 0.28, 0.26]],
      [-1.2, -0.6, 1.6, [0.42, 0.38, 0.33]],
      [0.2, -1.5, 3.2, [0.24, 0.25, 0.27]],
    ])
      g.kotak(x + a, 0, z + b, 1.3, h, 1.1, 'px', { t: w, gelap: 0.6 });
    alas(g, x - 2.1, x + 2.1, z - 2.1, z + 2.1, 2.5, 0.06);
    for (const [a, b] of [
      [
        [1, 1],
        [-1, 1],
      ],
      [
        [1, 1],
        [1, -1],
      ],
      [
        [-1, -1],
        [-1, 1],
      ],
      [
        [-1, -1],
        [1, -1],
      ],
    ]) {
      for (const [p, q] of [
        [0.2, 5],
        [5, 0.2],
      ])
        g.batang([x + a[0] * k, p, z + a[1] * k], [x + b[0] * k, q, z + b[1] * k], 0.14, BAJA, 3);
      g.batang([x + a[0] * k, 5, z + a[1] * k], [x + b[0] * k, 5, z + b[1] * k], 0.2, BAJA, 3);
    }
    g.batang([x + 1.9, 0.2, z + 1.8], [x + 1.9, y1 + 1, z + 1.8], 0.16, PUTIH, 3);
  }
  g.kotak(4, 3.4, -1.5, 8, 4.4, 5, 'pd', { r: [0.1, 0.3, 0.4, 0.5], t: [0.5, 0.56, 0.62], muka: 'fbrlt' });
  g.kotak(-3.6, 5.2, -4.6, 7, 7.6, 4.4, 'px', { t: [0.86, 0.86, 0.83], gelap: 0.85 });
  for (const s of [-1, 1])
    for (const q of [-1, 1])
      g.batang([-3.6 + s * 3.2, 0, -4.6 + q * 2], [-3.6 + s * 3.2, 5.3, -4.6 + q * 2], 0.25, BAJA);
  for (let k = 0; k < 9; k++) {
    const f = t => [11 + t * 19, 11.5 - t * 9.6, -3 + t * 2.6];
    g.batang(f(k / 9), f((k + 1) / 9), 1, k % 3 === 1 ? [0.68, 0.5, 0.47] : [0.8, 0.78, 0.74], 6);
  }
  g.batang([11, 10.4, -3], [30, 0.9, -0.4], 0.5, BAJA);
  for (const t of [0.3, 0.62])
    g.batang([11 + t * 19, 0, -3 + t * 2.6], [11 + t * 19, 10.6 - t * 9.6, -3 + t * 2.6], 0.28, BAJA);
  return g;
}
// Dua gudang atap miring biru di samping silo (panjang sepanjang z)
function gudangMiring(g = new Geo()) {
  const w = (x0, x1, h0, h1, z0, z1, s, L) => {
    alas(g, x0, x1, z0, z1);
    const d = { r: [0.05, 0.1, 0.95, 0.62], t: [1, 1, 1] };
    g.q([x0, h0, z1], [x1, h1, z1], [x1, 0, z1], [x0, 0, z1], 'pw', d);
    g.q([x1, h1, z0], [x0, h0, z0], [x0, 0, z0], [x1, 0, z0], 'pw', d);
    g.q([x0, h0, z0], [x0, h0, z1], [x0, 0, z1], [x0, 0, z0], 'pw', { ...d, t: [0.85, 0.9, 0.95] });
    g.q([x1, h1, z1], [x1, h1, z0], [x1, 0, z0], [x1, 0, z1], 'pw', d);
    g.q(
      [x1 + 0.2, h1 + 0.12, z0 - 0.4],
      [x1 + 0.2, h1 + 0.12, z1 + 0.4],
      [x0 - 0.3, h0 + 0.02, z1 + 0.4],
      [x0 - 0.3, h0 + 0.02, z0 - 0.4],
      'px',
      { t: s === 'pe' ? [0.6, 0.75, 0.86] : [0.66, 0.78, 0.87], k: 0.9 },
    );
  };
  w(-1.3, 5.3, 6.11, 7.3, -27, 21.8, 'pe');
  w(-11.8, -1.34, 4.2, 6.05, -11.5, 21.8, 'pf');
  return g;
}
// Gudang besar atap biru lima petak (bubungan sepanjang x). Sisi -x terbuka, +x menghadap tol, +z menghadap rel
function gudangPetak(g = new Geo(), n = 5) {
  const L = 45.4,
    b = 17.86,
    X = L / 2,
    Z = (n * b) / 2,
    e = 7.7,
    r = 8.95,
    a = -1.3;
  for (let k = 0; k < n; k++) {
    const z1 = Z - k * b,
      z0 = z1 - b,
      m = (z0 + z1) / 2;
    g.q(
      [-X - 0.4, r, m],
      [X + 0.2, r, m],
      [X + 0.2, e, z1 + (k ? 0 : 0.3)],
      [-X - 0.4, e, z1 + (k ? 0 : 0.3)],
      'px',
      { t: ATAPB, k: 0.9 },
    );
    g.q([X + 0.2, r, m], [-X - 0.4, r, m], [-X - 0.4, e, z0], [X + 0.2, e, z0], 'px', {
      t: ATAPB.map(v => v * 0.97),
      k: 0.9,
    });
    const V = 0.134;
    g.q([X, e, z1], [X, e, z0], [X, a, z0], [X, a, z1], 'pt', { r: [0.01, V, 0.99, 0.97] });
    g.s3([X, r, m], [X, e, z0], [X, e, z1], 'pt', [
      [0.5, 0.02],
      [0.99, V],
      [0.01, V],
    ]);
    if (k) g.kotak(-X, a, z1, 0.3, e - a, 0.3, 'px', { muka: 'lf', t: BAJA });
    g.batang([-X - 0.4, e, z1], [-X - 0.4, r, m], 0.3, [0.5, 0.52, 0.55]);
    g.batang([-X - 0.4, r, m], [-X - 0.4, e, z0], 0.3, [0.5, 0.52, 0.55]);
    g.q([-9, e - 0.05, z0], [-9, e - 0.05, z1], [-9, a, z1], [-9, a, z0], 'px', {
      t: [0.1, 0.105, 0.11],
      gelap: 1.6,
    });
    for (const [q, dx, w, h, l, sl, w3] of [
      [0.22, 0, 6.4, 2.2, 2.6, 'ro', 1.1],
      [0.5, 1.6, 4, 2.9, 2.4, 'kt', 0.75],
      [0.78, -0.6, 7.2, 1.7, 2.6, 'be', 0.8],
    ])
      g.kotak(-X + 6 + dx, a, z0 + q * b, w, h, l, sl, { t: [w3, w3, w3], muka: 'fblt', gelap: 0.6 });
  }
  g.q([-X - 0.2, a + 0.42, -Z], [-9, a + 0.42, -Z], [-9, a + 0.42, Z], [-X - 0.2, a + 0.42, Z], 'px', {
    t: [0.33, 0.32, 0.3],
    n: [0, 1, 0],
  });
  alas(g, -X, X, -Z, Z, 3, a);
  g.q([-X, e, Z], [X, e, Z], [X, a, Z], [-X, a, Z], 'pw');
  g.q([X, e, -Z], [-X, e, -Z], [-X, a, -Z], [X, a, -Z], 'pw', { t: [0.9, 0.9, 0.9] });
  return g;
}
// Barak kantor bertingkat di belakang halaman: [x, z, putar, panjang, tingkat]
const KANTOR = [
  [120, -82, 0, 49, 2],
  [75, -156, 0, 23, 1],
  [112, -153, 0, 25, 2],
  [152, -128, 1.35, 30, 2],
];
// Kantor, gudang panjang, pondok putih di atas peti kemas, tandon merah, dan pagar: letak dari kamera 0345_4
function kantorPabrik(g, pos = [0, 0, 0, 0]) {
  const di = (x, z, r, f) => {
      gabungTempat(g, pos, [x, 0, z, r]);
      f();
    },
    P = { t: [0.93, 0.93, 0.9], sisi: 'px', atap: 'bk', atap2: 'bk', lis: 0, akar: -3 };
  di(25, -116.6, 0, () => {
    badan(g, 0, 0, 16, 6.4, 2.9, { ...P, muka: 'f19' });
    pelana(g, 0, 0, 16, 6.4, 2.9, 4.3, P);
  });
  di(38.4, -108, 0, () => {
    badan(g, 0, 0, 8, 16, 5, { ...P, muka: 'f9' });
    pelanaZ(g, 0, 0, 8, 16, 5, 6.6, P);
  });
  di(10, -118, 0.1, () => {
    badan(g, 0, 0, 10, 6, 2.6, { ...P, muka: 'f9' });
    pelana(g, 0, 0, 10, 6, 2.6, 3.6, { ...P, atap: 'z5', atap2: 'z5' });
  });
  di(87, -79.4, -0.12, () => {
    badan(g, 0, 0, 15.6, 8, 3.4, { ...P, sisi: 'dv' });
    g.q([-8.2, 4.1, -4.5], [8.2, 4.1, -4.5], [8.2, 3.5, 4.6], [-8.2, 3.5, 4.6], 'z8', {
      t: [0.98, 0.98, 0.98],
    });
  });
  di(75.2, -69.2, 0, () => {
    g.kotak(0, -0.2, 0, 13.6, 2.7, 2.5, 'pk', { t: [0.5, 0.68, 0.6] });
    g.kotak(-0.4, 2.5, 0, 6.8, 2.5, 2.5, 'px', { t: [0.86, 0.87, 0.85], gelap: 0.85 });
    g.kotak(0.8, 3.4, 1.28, 1.5, 1.1, 0.1, 'px', { t: [0.25, 0.33, 0.32], muka: 'f' });
    toren(g, 5, 2.5, 0);
  });
  di(165, -126, 0, () => {
    for (const a of [-1.1, 1.1]) for (const b of [-1.1, 1.1]) g.batang([a, -2, b], [a, 6.2, b], 0.2, BAJA);
    g.kotak(0, 6.1, 0, 2.8, 0.16, 2.8, 'px', { t: [0.5, 0.48, 0.45] });
    g.tempat(...tengah(g), pos[3] || 0, 1.9, 1.5, 1.9);
    toren(g, 0, 6.26 / 1.5, 0);
  });
  di(175, -121, 0.1, () => {
    badan(g, 0, 0, 15, 6, 2.4, { ...P, sisi: 'dv' });
    pelana(g, 0, 0, 15, 6, 2.4, 3.3, { ...P, atap: 'z1', atap2: 'z0' });
  });
  di(148.6, -74.6, 0, () => {
    badan(g, 0, 0, 5.4, 4, 2.7, { ...P, t: [0.84, 0.87, 0.9], muka: 'f16' });
    pelana(g, 0, 0, 5.4, 4, 2.7, 3.5, { ...P, atap: 'z7', atap2: 'z7', os: 0.2, ob: 0.3 });
  });
  di(0, 0, 0, () => {
    tembok(
      g,
      [
        [45.9, -112.3],
        [52.7, -137.2],
      ],
      2,
      -2,
      0.2,
    );
    tembok(
      g,
      [
        [24, 13.6],
        [70, 14.2],
        [118, 14.6],
        [166, 14.2],
      ],
      1.1,
      -3,
      0.16,
      [1.05, 1.04, 1],
    );
  });
  g.tempat();
}
const tengah = g => [g.m[4], g.m[5], g.m[6]];
// Seluruh pabrik pada bingkai denahnya; titik 0 = pojok kiri-depan balai besar (sisi rel, sisi viaduk)
function pabrik(g = new Geo(), pos = [0, 0, 0, 0]) {
  const F = { balaiMerah, balaiBiru, silo, gudangMiring, gudangPetak };
  for (const k in PABRIK) {
    gabungTempat(g, pos, PABRIK[k]);
    F[k](g);
  }
  for (const [x, z, r, L, n] of KANTOR) {
    gabungTempat(g, pos, [x, 0, z, r]);
    barak(g, L, n);
  }
  kantorPabrik(g, pos);
  g.tempat();
  return g;
}
// Pelataran beton dua tingkat di depan rumahBesar (titik 0 yang sama), foto tanah asli + tembok keliling
const ATAS = [
    [-10.3, 0.1],
    [10, 0.1],
    [11.7, 3.5],
    [10, 8.5],
    [1.4, 21.8],
    [-8.6, 19.6],
  ],
  BAWAH = [
    [18.5, 1.8],
    [23, 3.6],
    [29, 9.6],
    [27, 15.5],
    [23, 26.8],
    [20, 29.2],
    [7, 32.7],
    [1.8, 30.8],
    [0.9, 23.8],
    [1.6, 21.6],
    [10.2, 8.4],
    [12, 5],
  ];
function tembok(g, L, a, b, tb = 0.3, t = [1.22, 1.21, 1.16]) {
  if (g.tanah) {
    const m = g.m,
      h = a - b > 2.6 ? 1.5 : Math.max(0.5, Math.min(2, a > 0.3 ? a : a - b - 1));
    L = L.flatMap((p, i) => {
      const q = L[i + 1];
      if (!q) return [p];
      const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3.5);
      return [...Array(n)].map((_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
    });
    const y = L.map(([x, z]) => g.tanahAsli(m[0] * x + m[1] * z + m[4], m[2] * x + m[3] * z + m[6]) - m[5]);
    for (const [i, j] of [
      [0, 1],
      [L.length - 1, L.length - 2],
    ]) {
      const [x, z] = L[i],
        [p, q] = L[j],
        d = Math.hypot(p - x, q - z),
        k = i ? -tb / d : tb / d,
        a = (q - z) * k,
        b = (x - p) * k;
      g.q([x, y[i] + h, z], [x + a, y[i] + h, z + b], [x + a, y[i] - 1, z + b], [x, y[i] - 1, z], 'px', {
        t: [0.62, 0.61, 0.57],
        n: [x - p, 0, z - q],
      });
    } // tutup kedua ujung
    for (let i = 0; i < L.length - 1; i++) {
      const [x0, z0] = L[i],
        [x1, z1] = L[i + 1],
        d = Math.hypot(x1 - x0, z1 - z0),
        nx = ((z1 - z0) / d) * tb,
        nz = ((x0 - x1) / d) * tb,
        A = y[i],
        B = y[i + 1],
        f = [(i % 4) / 4, 0.06, ((i % 4) + 1) / 4, 0.6];
      g.q([x0, A + h, z0], [x1, B + h, z1], [x1, B - 1, z1], [x0, A - 1, z0], 'tk', {
        t,
        gelap: 0.7,
        r: f,
      });
      g.q([x0 + nx, A + h, z0 + nz], [x1 + nx, B + h, z1 + nz], [x1, B + h, z1], [x0, A + h, z0], 'px', {
        t: [0.8, 0.79, 0.74],
        n: [0, 1, 0],
      });
      g.q(
        [x1 + nx, B + h, z1 + nz],
        [x0 + nx, A + h, z0 + nz],
        [x0 + nx, A - 1, z0 + nz],
        [x1 + nx, B - 1, z1 + nz],
        'tk',
        { t: t.map(v => v * 0.84), gelap: 0.7, r: f },
      );
    }
    return;
  }
  for (let i = 0; i < L.length - 1; i++) {
    const [x0, z0] = L[i],
      [x1, z1] = L[i + 1],
      d = Math.hypot(x1 - x0, z1 - z0),
      nx = ((z1 - z0) / d) * tb,
      nz = ((x0 - x1) / d) * tb;
    g.q([x0, a, z0], [x1, a, z1], [x1, b, z1], [x0, b, z0], 'tk', { t, gelap: 0.7, r: [0, 0.06, 1, 0.6] });
    g.q([x0 + nx, a, z0 + nz], [x1 + nx, a, z1 + nz], [x1, a, z1], [x0, a, z0], 'px', {
      t: [0.86, 0.85, 0.8],
      n: [0, 1, 0],
    });
    g.q([x1 + nx, a, z1 + nz], [x0 + nx, a, z0 + nz], [x0 + nx, b, z0 + nz], [x1 + nx, b, z1 + nz], 'tk', {
      t: [0.8, 0.8, 0.78],
      gelap: 0.7,
      r: [0, 0.06, 1, 0.6],
    });
  }
}
function pelataran(g = new Geo()) {
  const kipas = (P, y, sel, [x0, x1, z0, z1]) => {
    const U = p => [(p[0] - x0) / (x1 - x0), (p[1] - z0) / (z1 - z0)],
      T = p => [p[0], y, p[1]],
      c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length];
      g.s3(T(c), T(q), T(p), sel, [U(c), U(q), U(p)], { n: [0, 1, 0] });
    });
  };
  if (g.tanah) {
    // di atas tanah paket: dua lantai beton rata setinggi titik tanah tertinggi, tepinya tembok penahan
    const T0 = (x, z) => {
        const m = g.m;
        return g.tanahAsli(m[0] * x + m[1] * z + m[4], m[2] * x + m[3] * z + m[6]) - m[5];
      },
      tepiT = (P, sel, B, pagar) => {
        const r = P.flatMap((p, i) => {
            const q = P[(i + 1) % P.length];
            return [0, 0.25, 0.5, 0.75].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
          }),
          c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]),
          H = [...r, ...r.map(p => [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2]), c].map(([x, z]) => T0(x, z)),
          y = Math.max(...H) + 0.07;
        kipas(P, y, sel, B);
        for (let i = 0; i < r.length; i++) {
          const a = r[i],
            b = r[(i + 1) % r.length],
            e = pagar(i >> 2) ? 0.75 : 0.02,
            u = (i % 4) * 0.25;
          g.q(
            [b[0], y + e, b[1]],
            [a[0], y + e, a[1]],
            [a[0], Math.min(y, T0(...a)) - 1, a[1]],
            [b[0], Math.min(y, T0(...b)) - 1, b[1]],
            'tk',
            { t: [1.24, 1.22, 1.16], gelap: 0.72, r: [u, 0.04, u + 0.25, 0.6] },
          );
          if (e > 0.1) {
            const q = p => [p[0] + (c[0] - p[0]) * 0.018, p[1] + (c[1] - p[1]) * 0.018],
              A = q(a),
              C = q(b);
            g.q([a[0], y + e, a[1]], [b[0], y + e, b[1]], [C[0], y + e, C[1]], [A[0], y + e, A[1]], 'px', {
              t: [0.8, 0.79, 0.74],
              n: [0, 1, 0],
            });
            g.q([A[0], y + e, A[1]], [C[0], y + e, C[1]], [C[0], y, C[1]], [A[0], y, A[1]], 'px', {
              t: [0.7, 0.69, 0.64],
            });
          }
        }
      };
    g.yPelataran = [ATAS, BAWAH].map(P => {
      const r = P.flatMap((p, i) => {
          const q = P[(i + 1) % P.length];
          return [0, 0.25, 0.5, 0.75].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        }),
        c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
      return (
        Math.max(
          ...[...r, ...r.map(p => [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2]), c].map(([x, z]) => T0(x, z)),
        ) +
        0.07 +
        g.m[5]
      );
    });
    const t0 = g.k.length;
    tepiT(ATAS, 'ha', [-11, 12.5, -0.5, 22.5], i => i === 5);
    tepiT(BAWAH, 'hb', [0.5, 30, 1, 34], i => i > 3 && i < 8);
    (g.tanpaBayang ||= []).push([t0, g.k.length]);
    tembok(
      g,
      [
        [25, 26.6],
        [40, 20],
        [53, 16.4],
      ],
      -0.2,
      -3.6,
    );
    return g;
  }
  if (!g.tanah) {
    kipas(ATAS, 0, 'ha', [-11, 12.5, -0.5, 22.5]);
    kipas(BAWAH, -0.7, 'hb', [0.5, 30, 1, 34]);
  }
  tembok(
    g,
    [
      [11.7, 3.5],
      [10, 8.5],
      [1.4, 21.8],
    ],
    0.12,
    -1,
    0.25,
    [1, 0.99, 0.94],
  );
  tembok(
    g,
    [
      [-8.6, 19.6],
      [-10.3, 0.1],
    ],
    0.7,
    -2.4,
    0.2,
    [1, 0.99, 0.94],
  );
  tembok(
    g,
    [
      [1, 23],
      [1.8, 30.8],
      [7, 32.7],
      [20, 29.2],
      [25, 26.6],
      [40, 20],
      [53, 16.4],
    ],
    -0.2,
    -3.6,
  );
  return g;
}
const gudangAbu = (g = new Geo()) => {
  const o = { t: P1, sisi: 'dv', muka: 'dv', akar: -1, atap: 'z5', atap2: 'z5', lis: [0.5, 0.5, 0.5] };
  badan(g, 0, 0, 11.6, 9.4, 3, o);
  pelana(g, 0, 0, 11.6, 9.4, 3, 4.9, { ...o, ob: 0.5 });
  return g;
};
// Barak dua lantai atap seng cokelat, muka panel biru putih. panjang bebas, kelipatan 11 m
function barak(g = new Geo(), panjang = 44, tingkat = 2) {
  const Z = 3.6,
    X = panjang / 2;
  alas(g, -X, X, -Z, Z);
  const h = tingkat > 1 ? 5.4 : 2.9,
    n = Math.max(1, Math.round(panjang / 11));
  for (const s of [1, -1])
    for (let k = 0; k < n; k++) {
      const a = (-X + (k * panjang) / n) * s,
        b = (-X + ((k + 1) * panjang) / n) * s;
      g.q([a, h, Z * s], [b, h, Z * s], [b, 0, Z * s], [a, 0, Z * s], 'bd', {
        r: tingkat > 1 ? [0, 0.08, 1, 1] : [0, 0.5, 1, 1],
      });
      const l = panjang / n,
        kus = [0.44, 0.48, 0.55];
      for (let q = 0; q < tingkat; q++) {
        const y = q * 2.93;
        for (const u of [0.0863, 0.418, 0.586, 0.919])
          g.buka(a, Z * s, b, Z * s, u * l, y + 1.19, 0.112 * l, 0.95, 1, kus);
        for (const u of [0.2466, 0.746])
          g.buka(a, Z * s, b, Z * s, u * l, y + 0.27, 0.083 * l, 2.24, 3, [0.33, 0.39, 0.47]);
      }
    }
  const o = { t: [0.86, 0.92, 0.98], sisi: 'dp', atap: 'bk', atap2: 'bk', lis: 0 };
  for (const s of [1, -1])
    for (let k = 0; k < tingkat; k++) {
      const y = (h * (k + 1)) / tingkat,
        b = (h * k) / tingkat;
      g.q([X * s, y, Z * s], [X * s, y, -Z * s], [X * s, b, -Z * s], [X * s, b, Z * s], 'dp', {
        t: o.t,
        gelap: k ? 0.96 : 0.86,
        r: [0, 0.03, 1, 0.53],
      });
    }
  pelana(g, 0, 0, panjang, Z * 2, h, h + 1.5, { ...o, ob: 0.9 });
  return g;
}
function petiKemas(g, x, y, z, r, sel, t, L = 12.19) {
  g.tempat(x, y, z, r);
  g.alat = 1;
  g.kotak(0, 0, 0, L, 2.59, 2.44, sel, {
    t,
    muka: 'fbrlt',
    gelap: 0.8,
    atasSel: 'z0',
    ot: { t: t.map(v => Math.min(1.35, v * 1.28)) },
  });
  const k = t.map(v => v * 0.55),
    a = L / 2;
  for (const i of [1, -1]) {
    for (const j of [1, -1])
      g.kotak(i * (a - 0.06), 0, j * 1.18, 0.16, 2.61, 0.16, 'px', { t: k, muka: 'fbrl', uk: 0.8 });
    for (const y of [0, 2.45])
      g.kotak(0, y, i * 1.2, L, 0.14, 0.08, 'px', { t: k, muka: i > 0 ? 'ft' : 'bt', uk: 0.7 });
  }
  for (const z of [-0.75, -0.3, 0.3, 0.75])
    g.batang([a + 0.04, 0.1, z], [a + 0.04, 2.45, z], 0.05, [0.6, 0.6, 0.58], 3, 0.3);
  g.batang([a + 0.02, 0.1, 0], [a + 0.02, 2.45, 0], 0.04, [0.12, 0.12, 0.12], 3, 0.3);
  g.tempat();
}
// Putaran truk di halaman pabrik [x, z] pada bingkai denah; benda parkir di jalurnya disingkirkan
const PUTAR = [
    [82, -18],
    [82, -34],
    [87, -41],
    [96, -42],
    [106, -41],
    [113.6, -34],
    [114.6, -22],
    [114, -8],
    [109, 0],
    [99, 1.2],
    [88, -0.8],
    [83, -7],
    [82, -18],
  ],
  diPutar = (x, z, m = 4.6) =>
    PUTAR.some((p, i) => {
      const q = PUTAR[i + 1];
      if (!q) return false;
      const X = q[0] - p[0],
        Z = q[1] - p[1],
        t = Math.max(0, Math.min(1, ((x - p[0]) * X + (z - p[1]) * Z) / (X * X + Z * Z)));
      return Math.hypot(p[0] + X * t - x, p[1] + Z * t - z) < m;
    });
// Isi halaman pada bingkai denah pabrik, letak dari kamera 0345_4. Mengembalikan daftar kendaraan parkir untuk tanam(). boleh(x, z) opsional melarang tempat
function halamanPabrik(g, pos = [0, 0, 0, 0], boleh = () => true) {
  const [X, Y, Z, Rr = 0] = pos,
    c = Math.cos(Rr),
    s = Math.sin(Rr),
    W = (x, z, r, y = 0) => {
      const a = X + c * x - s * z,
        b = Z + s * x + c * z;
      return [a, (g.tanahAsli ? g.tanahAsli(a, b) : Y) + y, b, Rr + r];
    },
    R = rng(77),
    M = [],
    h = 1.5708;
  const kotor = () => {
      const q = R(),
        l = 0.9 + R() * 0.16,
        d = 0.98 + R() * 0.2,
        m =
          q < 0.06 ? [0.36, 0.52, 0.62] : q < 0.1 ? [0.6, 0.5, 0.3] : [l, l * 0.985, l * (0.9 + R() * 0.07)];
      return [...m, d, d * (1 + R() * 0.05), d * (0.98 + R() * 0.13)];
    },
    mol = () => (R() < 0.27 ? 10 : 6),
    geser = q => (R() - 0.5) * q,
    parkir = (x, z, r, j, w = kotor(), k = 1) => {
      const q = W(x, z, r);
      if (boleh(q[0], q[2]) && !diPutar(x, z, z > 3 ? 4.6 : 6.6)) M.push([...q, j, w, k]);
    },
    alat = (f, x, z, r, ...a) => {
      const q = W(x, z, r);
      if (boleh(q[0], q[2]) && !diPutar(x, z)) {
        const t0 = g.k.length;
        f(g, ...q, ...a);
        if (f === ekskavator || f === loader)
          (g.alatnya ||= []).push([t0, g.k.length, G => f(G, ...q, ...a)]);
      }
    };
  for (let k = 0; k < 11; k++)
    k === 5
      ? parkir(53.9 + k * 3.45, 4.4, -h + 0.05, 11, [0.34, 0.3, 0.27])
      : parkir(53.6 + k * 3.45 + geser(0.5), 5 + geser(1.7), -h + geser(0.15), mol());
  for (let k = 0; k < 9; k++)
    if (k !== 6) parkir(67.8 + geser(1.5), -16 - k * 3.1 + geser(0.35), 0.06 + geser(0.14), mol());
  for (let k = 0; k < 7; k++)
    parkir(58.8 + (k < 3 ? 1.6 : 0) + geser(1.2), -20 - k * 3.1 + geser(0.35), 0.06 + geser(0.16), mol());
  for (let k = 0; k < 3; k++)
    parkir(50.8 + geser(0.9), -21.5 - k * 3.1 + geser(0.3), 0.08 + geser(0.2), mol());
  for (let k = 0; k < 4; k++) parkir(76 + geser(0.6), -17 - k * 6.4, h + geser(0.12), k === 2 ? 8 : mol());
  parkir(74, -8, 0.02, 9, [0.5, 0.68, 0.16]);
  parkir(50.4, -1.8, 3.14, 8);
  parkir(101, 0, 0.05, 6);
  parkir(118.7, -5.1, 2.1, 8);
  parkir(106.5, -5, 0.2, 8);
  parkir(91, -2.5, 0.1, 6);
  parkir(84.4, -18.4, 0.4, 10);
  parkir(104, -40, 0.5, 6);
  parkir(57.6, -11.6, 0.03, 11, [0.42, 0.26, 0.2]);
  parkir(134, -44, 0.3, 11, [0.3, 0.3, 0.3]);
  parkir(131, 2.6, 0.5, 11, [0.44, 0.27, 0.2]);
  parkir(110, -43, 0.5, 8);
  parkir(141, 9.4, 0.55, 8);
  parkir(145, 8.6, 0.55, 8);
  parkir(149.4, 8, 0.55, 8);
  for (const [k, w] of [
    [0, [0.62, 0.32, 0.14]],
    [1, [0.56, 0.2, 0.13]],
    [2, [0.42, 0.1, 0.09]],
  ])
    parkir(43.6, 4.9 + k * 2.75, 3.12, 9, w);
  parkir(46, -110.5, 0.3, 0, [0.13, 0.13, 0.14]);
  parkir(95.5, -98, 1.4, 1, [0.55, 0.57, 0.6]);
  parkir(60, -118, 0.1, 0, [0.86, 0.86, 0.85]);
  for (let k = 0; k < 5; k++)
    parkir(
      99 + k * 0.95 + geser(0.3),
      -76.4 + geser(0.3),
      h + geser(0.3),
      13,
      pilih(R, [
        [0.5, 0.1, 0.1],
        [0.15, 0.16, 0.2],
        [0.2, 0.3, 0.5],
      ]),
    );
  parkir(64, -118.4, 0.1, 1, [0.6, 0.62, 0.65]);
  parkir(158, -58, 1.5, 2, [0.88, 0.88, 0.86]);
  parkir(156, -44, 1.55, 3, [0.3, 0.45, 0.52]);
  const HJ = [0.62, 0.73, 0.68];
  alat(petiKemas, 51.5, -9.5, 0, 'pk', [0.64, 0.75, 0.68]);
  alat(petiKemas, 51.5, -14.5, 0, 'pk', [0.7, 0.8, 0.73]);
  for (const y of [0, 2.6])
    for (let k = 0; k < 4; k++)
      alat(
        (G, x, q, z, r) =>
          petiKemas(
            G,
            x,
            q + y,
            z,
            r,
            'pk',
            y && k === 1 ? [0.74, 0.53, 0.46] : y && k > 1 ? [0.8, 0.78, 0.66] : HJ,
            6.06,
          ),
        113 + k * 2.55,
        6.5,
        h,
      );
  const KN = () => {
    const l = 0.78 + R() * 0.38,
      b = R() * 0.06;
    return [0.74 * l, (0.6 - b * 0.5) * l, (0.38 - b) * l];
  };
  for (let k = 0; k < 6; k++)
    alat(loader, 92.5 + k * 3.3 + geser(0.5), 8.2 + geser(1.2), -h + geser(0.22), KN());
  for (let k = 0; k < 9; k++)
    alat(loader, 117 + (k % 3) * 4.2 + R(), -28 - ((k / 3) | 0) * 6 + geser(1.4), 2 + R() * 0.5, KN());
  for (let k = 0; k < 16; k++)
    alat(
      ekskavator,
      58 + (k % 6) * 5.8 + R() * 2,
      -46.5 - ((k / 6) | 0) * 6.6 - R() * 1.6,
      (R() < 0.7 ? 0.3 : 3.3) + R() * 0.9,
      KN(),
      R() * 1.2,
    );
  for (const [x, z, r, amp, kec] of [
    [86, -66.5, 0.2, 1.1, 0.42],
    [97.5, -49, 2.2, 1.3, 0.33],
  ]) {
    alat(ekskavator, x, z, r, KN(), 0.3, 1);
    const q = W(x, z, r);
    (g.ayun ||= []).push({ jenis: 'ayun', x: q[0], y: q[1], z: q[2], w: q[3], amp, kec, j: 15 });
  }
  alat(ekskavator, 63, -5, 0.05, KN(), 0.8);
  alat(ekskavator, 98, -4.4, 2.6, KN(), 0.2);
  alat(ekskavator, 44, 1.6, 3.1, KN(), 1);
  alat(ekskavator, 38, 11, 0.1, [0.62, 0.56, 0.16], 0.9);
  // rongsokan: tangki merah, drum karat, tumpukan besi, puing beton
  alat(tangki, 136.4, 12, 0.9, 0.95, 2.6, [0.72, 0.24, 0.24]);
  for (let k = 0; k < 9; k++)
    alat(
      tangki,
      125 + R() * 7,
      10.6 + R() * 2.4,
      R() * 3,
      0.45 + R() * 0.3,
      1.1 + R() * 0.8,
      R() < 0.5 ? [0.3, 0.2, 0.17] : [0.44, 0.3, 0.25],
    );
  const tumpuk = (x, z, w, h1, d, sel, r = 0, t = [1, 1, 1]) =>
    alat(
      (G, a, y, b, q) => {
        G.tempat(a, y, b, q);
        G.kotak(0, -0.3, 0, w, h1 + 0.3, d, sel, { t, gelap: 0.6 });
        G.tempat();
      },
      x,
      z,
      r,
    );
  tumpuk(127.6, 9.4, 2.4, 1.5, 1.8, 'ro', 0.3);
  for (let k = 0; k < 9; k++)
    tumpuk(
      130.6 + (k % 5) * 1.45 + R() * 0.4,
      8.6 + ((k / 5) | 0) * 1.7,
      1.2,
      1 + R() * 0.4,
      1.2,
      'px',
      R() * 0.3,
      (q => [0.68 * q, 0.65 * q, 0.56 * q])(0.85 + R() * 0.3),
    );
  for (let k = 0; k < 14; k++)
    tumpuk(
      87 + R() * 9,
      -64.4 + R() * 3,
      0.8 + R() * 2.6,
      0.25 + R() * 0.7,
      0.6 + R() * 1.2,
      'px',
      R() * 3,
      (q => [0.78 * q, 0.75 * q, 0.69 * q])(0.85 + R() * 0.25),
    );
  for (let k = 0; k < 26; k++) {
    const q = R(),
      x = q < 0.4 ? 58 + R() * 34 : q < 0.7 ? 100 + R() * 24 : 26 + R() * 24,
      z = q < 0.4 ? -40 - R() * 24 : q < 0.7 ? -44 - R() * 22 : -74 - R() * 26;
    tumpuk(
      x,
      z,
      0.5 + R() * 1.4,
      0.3 + R() * 0.8,
      0.5 + R(),
      R() < 0.3 ? 'ro' : 'px',
      R() * 3,
      R() < 0.5 ? [0.5, 0.47, 0.42] : R() < 0.5 ? [0.42, 0.3, 0.22] : [0.5, 0.43, 0.33],
    );
  }
  // tumpukan ban, drum, dan potongan tabung molen bekas di pinggir halaman
  const silinder = (x, z, r, h1, w, y = 0) =>
    alat(
      (G, a, q, b, p) => {
        G.tempat(a, q + y, b, p);
        G.alat = 1;
        G.batang([0, 0, 0], [0, h1, 0], r * 1.4142, w, 6, r);
        for (let k = 1; k < 5; k++) {
          const P = j => [Math.cos(j * 1.0472) * r, h1, Math.sin(j * 1.0472) * r];
          G.s3(
            P(0),
            P(k),
            P(k + 1),
            'px',
            [
              [0, 0],
              [1, 1],
              [0, 1],
            ],
            { t: w.map(v => v * 0.8 + 0.02), n: [0, 1, 0], uk: r },
          );
        }
        G.tempat();
      },
      x,
      z,
      R() * 3,
    );
  for (const [x, z, n] of [
    [46.4, 7.6, 5],
    [104.6, 11.6, 4],
    [148, -30, 5],
    [84, -59, 4],
  ])
    for (let k = 0; k < n; k++)
      silinder(
        x + (k % 3) * 1.12 + geser(0.3),
        z + ((k / 3) | 0) * 1.1 + geser(0.3),
        0.52,
        0.28 * (1 + ((R() * 4) | 0)),
        [0.13, 0.13, 0.135],
      );
  for (const [x, z, n] of [
    [93, -8.6, 6],
    [111, -15, 5],
    [47, -13, 4],
    [154, -32, 6],
  ])
    for (let k = 0; k < n; k++)
      silinder(
        x + (k % 3) * 0.66 + geser(0.12),
        z + ((k / 3) | 0) * 0.66 + geser(0.12),
        0.29,
        0.88,
        pilih(R, [
          [0.2, 0.33, 0.5],
          [0.45, 0.24, 0.16],
          [0.36, 0.3, 0.26],
          [0.55, 0.16, 0.13],
        ]),
      );
  return M;
}

export {
  PABRIK,
  balaiMerah,
  balaiBiru,
  silo,
  gudangMiring,
  gudangPetak,
  pabrik,
  pelataran,
  gudangAbu,
  barak,
  petiKemas,
  halamanPabrik,
  PUTAR,
};
