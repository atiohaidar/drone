// Jalan, tol, marka, dan lalu lintas yang bergerak.
import { luas2, Geo, TINGKAT } from './geo.js';
import { P1 } from './dasar.js';
import { rng, pilih } from './rumah.js';
import { contoh, SET } from './benda.js';
import { KETATM, bentuk, MOBIL, susunanJaring } from './bahan.js';

const ukuran = g =>
  g.k.map((k, t) => {
    const a = g.i[t * 3];
    return Math.abs(g.c[a * 4 + 3] - 0.5) < 0.04
      ? k
      : Math.max(k, 0.8 * Math.sqrt(luas2(g.p, a * 3, g.i[t * 3 + 1] * 3, g.i[t * 3 + 2] * 3)));
  });
// ---------- jalan tol layang ----------
// jalur = [[x, z, y?], ...] garis pembatas tengah. tinggi = angka atau fungsi(jarak, x, z) permukaan aspal; tanpa tinggi memakai y tiap titik. tanah(x,z) = tinggi tanah
// Sisi "dekat" (12,7 m, dua lajur + bahu) = sebelah KANAN arah jalur; sisi "jauh" (16 m, tiga lajur + bahu) = kiri. o.balik menukar.
function sampel(jalur, langkah) {
  const P = jalur.map(p => [p[0], p[1], p[2] ?? 0]),
    C = (a, b, c, d, t) =>
      0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t),
    T = [P[0]];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || [2 * P[i][0] - P[i + 1][0], 2 * P[i][1] - P[i + 1][1]],
      b = P[i],
      c = P[i + 1],
      d = P[i + 2] || [2 * c[0] - b[0], 2 * c[1] - b[1]],
      n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4));
    for (let k = 1; k <= n; k++)
      T.push([
        C(a[0], b[0], c[0], d[0], k / n),
        C(a[1], b[1], c[1], d[1], k / n),
        C(a[2] ?? b[2], b[2], c[2], d[2] ?? c[2], k / n),
      ]);
  }
  const L = [0];
  for (let i = 1; i < T.length; i++)
    L.push(L[i - 1] + Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1]));
  const tot = L[L.length - 1],
    n = Math.max(1, Math.round(tot / langkah)),
    O = [];
  let j = 0;
  const di = s => {
    s = Math.max(0, Math.min(tot, s));
    let a = 0,
      b = L.length - 2;
    while (a < b) {
      const m = (a + b + 1) >> 1;
      L[m] <= s ? (a = m) : (b = m - 1);
    }
    const f = (s - L[a]) / Math.max(1e-6, L[a + 1] - L[a]);
    return [0, 1, 2].map(q => T[a][q] + (T[a + 1][q] - T[a][q]) * f);
  };
  for (let k = 0; k <= n; k++) {
    const s = (tot * k) / n,
      p = di(s),
      a = di(s - 2),
      b = di(s + 2),
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    O.push({ s, x: p[0], z: p[1], y: p[2], tx: (b[0] - a[0]) / l, tz: (b[1] - a[1]) / l });
  }
  O.total = tot;
  O.di = di;
  return O;
}
function jalanTol(
  {
    jalur,
    tinggi,
    tanah = () => -99,
    balik = false,
    pagar = [],
    potong = 2,
    bentang = 30.8,
    lampu = 1,
    muka = 1,
    geserTiang = [],
  },
  g = new Geo(),
) {
  const BT = bentang,
    Q = sampel(jalur, BT / potong),
    H = typeof tinggi === 'function' ? tinggi : tinggi === undefined ? 0 : () => tinggi,
    sg = balik ? -1 : 1,
    K = 12.7 * sg,
    J = -16 * sg,
    TT = 1.25,
    BW = -1.8; // K = tepi sisi dekat, J = tepi sisi jauh, TT = tinggi tembok, BW = dasar gelagar
  if (H) for (const q of Q) q.y = H(q.s, q.x, q.z);
  const P = (q, u, y) => [q.x - q.tz * u, q.y + y, q.z + q.tx * u],
    B = [0.66, 0.65, 0.61]; // u positif = kanan arah jalur
  g.tempat();
  const hd = (q, u) => [-q.tz * u, 0, q.tx * u],
    X = (a, b, t) => ({
      x: a.x + (b.x - a.x) * t,
      z: a.z + (b.z - a.z) * t,
      y: a.y + (b.y - a.y) * t,
      tx: a.tx,
      tz: a.tz,
    }),
    bawah = (q, u) => {
      const p = P(q, u, 0);
      return q.y - tanah(p[0], p[2]);
    };
  for (let i = 0; i < Q.length - 1; i++) {
    const a = Q[i],
      b = Q[i + 1],
      f0 = (i % potong) / potong,
      f1 = f0 + 1 / potong;
    const V = u => (u * sg + 16) / 28.7;
    g.q(P(a, J, 0), P(b, J, 0), P(b, K, 0), P(a, K, 0), 'td', {
      uv: [
        [f0, V(J)],
        [f1, V(J)],
        [f1, V(K)],
        [f0, V(K)],
      ],
      t: [1.27 * muka, 1.24 * muka, 1.265 * muka],
      n: [0, 1, 0],
      uk: 20,
      mx: [a.s, b.s],
    });
    const sisi = (u, arah) => {
      const r = [f0, 0, f1, 1];
      if (Math.max(bawah(a, u + arah * 2), bawah(b, u + arah * 2)) < 2.2) {
        // di atas timbunan: pagar baja bergelombang, bukan tembok
        for (let k = 0; k < 5; k++) {
          const q = P(X(a, b, k / 5), u, 0);
          g.batang([q[0], q[1] - 0.6, q[2]], [q[0], q[1] + 0.8, q[2]], 0.14, [0.5, 0.51, 0.51], 3, 0.7);
        }
        for (const [y0, y1, w] of [
          [0.8, 0.64, 0.62],
          [0.64, 0.56, 0.4],
          [0.56, 0.4, 0.6],
        ])
          for (const s of [1, -1])
            g.q(
              P(a, u + s * 0.05, y0),
              P(b, u + s * 0.05, y0),
              P(b, u + s * 0.05, y1),
              P(a, u + s * 0.05, y1),
              'px',
              { t: [w, w * 1.02, w * 1.03], n: hd(a, s), uk: 1 },
            );
        g.q(P(a, u, 0.02), P(b, u, 0.02), P(b, u + arah * 2.4, -1.2), P(a, u + arah * 2.4, -1.2), 'px', {
          t: [0.47, 0.43, 0.33],
          n: [0, 1, 0],
          uk: 2,
        });
        return;
      }
      const o = u + arah * 0.34;
      g.q(P(a, u, TT), P(b, u, TT), P(b, u, 0), P(a, u, 0), 'tm', {
        r: [f0, 0.05, f1, 0.95],
        n: hd(a, -arah),
        t: [1.05, 1.04, 1.02],
        uk: 6,
        mx: [a.s, b.s],
      });
      g.q(P(a, u, TT), P(b, u, TT), P(b, o, TT), P(a, o, TT), 'px', {
        t: [0.82, 0.81, 0.77],
        n: [0, 1, 0],
        uk: 2,
      });
      g.q(P(a, o, TT), P(b, o, TT), P(b, o, BW), P(a, o, BW), 'tf', {
        r,
        n: hd(a, arah),
        t: [1.04, 1.04, 1.02],
        uk: 6,
        mx: [a.s, b.s],
      });
    };
    sisi(K, sg);
    sisi(J, -sg);
    for (const s of [1, -1])
      g.q(P(a, s * 0.3, 0.88), P(b, s * 0.3, 0.88), P(b, s * 0.34, 0), P(a, s * 0.34, 0), 'tm', {
        r: [f0, 0.1, f1, 0.95],
        n: hd(a, s),
        t: [0.92, 0.92, 0.9],
        uk: 4,
        mx: [a.s + 40, b.s + 40],
      });
    g.q(P(a, -0.3, 0.88), P(b, -0.3, 0.88), P(b, 0.3, 0.88), P(a, 0.3, 0.88), 'px', {
      t: B,
      n: [0, 1, 0],
      uk: 1.6,
    });
    g.q(P(a, K, BW + 0.05), P(b, K, BW + 0.05), P(b, J, BW + 0.05), P(a, J, BW + 0.05), 'px', {
      t: [0.3, 0.3, 0.29],
      n: [0, -1, 0],
      uk: 20,
    });
    if (pagar.some(([p, q]) => a.s >= p - 1 && b.s <= q + 1)) {
      const w = [0.6, 0.59, 0.56];
      g.batang(P(a, K, 3.1), P(b, K, 3.1), 0.08, w, 3, 1.2);
      for (let k = 0; k < 3; k++) {
        const q = X(a, b, k / 3);
        g.batang(P(q, K, TT - 0.1), P(q, K, 3.1), 0.08, w, 3, 1.2);
      }
    }
  }
  const rot = q => Math.atan2(q.tz, q.tx);
  // geserTiang = [[x, z, meter], ...]: baris tiang terdekat dari x, z digeser sepanjang jalur, misalnya supaya tidak berdiri di rel
  const geser = new Map();
  for (const [x, z, m] of geserTiang) {
    let k = 0;
    for (let i = 0; i < Q.length; i += potong)
      if (Math.hypot(Q[i].x - x, Q[i].z - z) < Math.hypot(Q[k].x - x, Q[k].z - z)) k = i;
    geser.set(k, m);
  }
  const barisTiang = i => {
    const q = Q[i],
      m = geser.get(i);
    if (!m) return q;
    const n = Q[i + Math.sign(m)] || q,
      f = Math.abs(m) / (Math.abs(n.s - q.s) || 1);
    return X(q, n, f);
  };
  for (let i = 0; i < Q.length; i += potong) {
    const q = barisTiang(i);
    for (const u of [K / 2, J / 2]) {
      const c = P(q, u, 0),
        y0 = Math.min(tanah(c[0], c[2]), tanah(c[0] + 2, c[2] + 2), tanah(c[0] - 2, c[2] - 2)) - 1,
        y1 = q.y - 3.4,
        lw = Math.abs(u) * 2;
      if (tanah(c[0], c[2]) > q.y - 2.4) continue;
      {
        const r = rot(q);
        (g.tiang ||= []).push({
          x: c[0],
          z: c[2],
          putar: r,
          c: Math.cos(r),
          s: Math.sin(r),
          a: 1,
          b: Math.min(6.4, lw * 0.46) / 2,
          y0,
          y1,
        });
      }
      g.tempat(c[0], 0, c[2], rot(q));
      g.kotak(0, y1, 0, 2.4, 1.62, lw - 0.6, 'tk', { t: [0.82, 0.82, 0.8], muka: 'fbrld', uk: 3 });
      if (y1 - y0 > 1.2)
        g.kotak(0, y0, 0, 2, y1 - y0, Math.min(6.4, lw * 0.46), 'tk', {
          t: [0.8, 0.8, 0.77],
          muka: 'fbrl',
          gelap: 0.7,
          uk: 4,
        });
    }
    g.tempat();
    for (const [u, s] of [
      [K, sg],
      [J, -sg],
    ])
      if (bawah(q, u + s * 2) >= 2.4) {
        const o = u + s * 0.5,
          d = (y, m) => P(q, o, y).map((v, k) => v + [q.tx, 0, q.tz][k] * m);
        g.q(d(-0.1, -1.6), d(-0.1, 1.6), d(-2.6, 1.6), d(-2.6, -1.6), 'tk', {
          n: hd(q, s),
          t: [1.12, 1.12, 1.1],
          uk: 2,
        });
      }
  }
  if (lampu)
    for (let i = 1; i < Q.length; i += potong * 2) {
      const q = Q[i],
        w = [0.62, 0.63, 0.63];
      g.batang(P(q, 0, 0.8), P(q, 0, 9.6), 0.16, w, 5, 3);
      for (const s of [1, -1]) {
        g.batang(P(q, 0, 9.5), P(q, s * 2.1, 10.2), 0.09, w, 4, 1.6);
        g.batang(P(q, s * 2.1, 10.2), P(q, s * 2.9, 10.22), 0.2, [0.45, 0.46, 0.47], 4, 1);
      }
    }
  g.jalur = Q;
  g.sg = sg;
  return g;
}

// Sambungan tol di luar peta: bentuk paling sederhana (muka jalan, tembok, pembatas, tiang), supaya jalannya hilang di kabut, bukan putus di udara. L = titik [x, z, y], makin jauh dari peta
function ekorTol(g, L, { tanah = () => -99, balik = false, bentang = 30.8, muka = 1 } = {}) {
  const sg = balik ? -1 : 1,
    K = 12.7 * sg,
    J = -16 * sg,
    Q = sampel(L, bentang),
    P = (q, u, y) => [q.x - q.tz * u, q.y + y, q.z + q.tx * u];
  g.tempat();
  for (let i = 0; i < Q.length - 1; i++) {
    const a = Q[i],
      b = Q[i + 1],
      V = u => (u * sg + 16) / 28.7;
    g.q(P(a, J, 0), P(b, J, 0), P(b, K, 0), P(a, K, 0), 'td', {
      uv: [
        [0, V(J)],
        [1, V(J)],
        [1, V(K)],
        [0, V(K)],
      ],
      t: [1.27 * muka, 1.24 * muka, 1.265 * muka],
      n: [0, 1, 0],
      uk: 20,
      mx: [a.s, b.s],
    });
    g.q(P(a, K, -1.8), P(b, K, -1.8), P(b, J, -1.8), P(a, J, -1.8), 'px', {
      t: [0.3, 0.3, 0.29],
      n: [0, -1, 0],
      uk: 20,
    });
    for (const [u, s] of [
      [K, sg],
      [J, -sg],
    ]) {
      const o = u + s * 0.34,
        h = s => [-a.tz * s, 0, a.tx * s];
      g.q(P(a, u, 1.25), P(b, u, 1.25), P(b, u, 0), P(a, u, 0), 'tm', {
        n: h(-s),
        t: [1.05, 1.04, 1.02],
        uk: 4,
      });
      g.q(P(a, u, 1.25), P(b, u, 1.25), P(b, o, 1.25), P(a, o, 1.25), 'px', {
        t: [0.82, 0.81, 0.77],
        n: [0, 1, 0],
        uk: 1.6,
      });
      g.q(P(a, o, 1.25), P(b, o, 1.25), P(b, o, -1.8), P(a, o, -1.8), 'tf', {
        n: h(s),
        t: [1.04, 1.04, 1.02],
        uk: 6,
      });
    }
    for (const s of [0.3, -0.3])
      g.q(P(a, s, 0.88), P(b, s, 0.88), P(b, s, 0), P(a, s, 0), 'tm', {
        n: [-a.tz * s, 0, a.tx * s],
        uk: 1.6,
      });
    for (const u of [K / 2, J / 2]) {
      const c = P(a, u, 0),
        y = tanah(c[0], c[2]),
        lw = Math.abs(u) * 2;
      if (!i || y > a.y - 2.4) continue;
      g.tempat(c[0], 0, c[2], Math.atan2(a.tz, a.tx));
      g.kotak(0, y - 2, 0, 2, a.y + 0.3 - y, Math.min(6.4, lw * 0.46), 'tk', {
        t: [0.8, 0.8, 0.77],
        muka: 'fbrl',
        uk: 4,
      });
      g.kotak(0, a.y - 3.4, 0, 2.4, 1.62, lw - 0.6, 'tk', { t: [0.82, 0.82, 0.8], muka: 'fbrl', uk: 1.6 });
      g.tempat();
    }
  }
  return g;
}

const WARNA = [
  [0.93, 0.93, 0.92],
  [0.92, 0.92, 0.91],
  [0.9, 0.9, 0.89],
  [0.93, 0.93, 0.92],
  [0.13, 0.13, 0.15],
  [0.2, 0.21, 0.23],
  [0.52, 0.55, 0.58],
  [0.72, 0.74, 0.76],
  [0.62, 0.07, 0.07],
  [0.7, 0.1, 0.08],
  [0.08, 0.2, 0.46],
  [0.12, 0.34, 0.6],
  [0.44, 0.34, 0.22],
  [0.1, 0.3, 0.24],
  [0.82, 0.56, 0.1],
  [0.33, 0.05, 0.09],
];
// Lalu lintas: P = hasil jalanTol, atau daftar { jalur: hasil sampel(), sg, jenis: 'tol'|'jalan'|'pabrik', n } dan { jenis: 'ayun', x, y, z, w, amp, kec, j }. Semua kendaraan satu mesh biasa, letaknya lewat tekstur letakT 512 x 1 (tanpa alokasi per bingkai). gerak(t detik)
// Warna muatan yang aslinya tetap (boks, terpal, bak jungkit), untuk lalu lintas jalan raya dan parkir benda baru. Hasil: (x, y, k, warna, mulai) -> pengali
const kulit =
  (j, m, kb = m) =>
  (x, y, k, C, o) => {
    if (k < 0.1 || k > 0.3) return P1;
    const r = C[o],
      g = C[o + 1],
      b = C[o + 2];
    if (j === 2) return y > 0.93 && x < 2 && r > 0.5 && r === Math.max(r, g, b) ? m.map(v => v / 0.79) : P1;
    if (j === 3) return y > 2.03 && x < 2.45 && r > 0.2 && Math.abs(r - g) < 0.02 ? m.map(v => v / 0.47) : P1;
    if (j === 8)
      return x > 2.45 && r > 0.8
        ? kb.map(v => v / 0.86)
        : x < 2.45 && y > 1.04 && r > g * 1.3
          ? [m[0] / 0.36, m[1] / 0.23, m[2] / 0.17]
          : x < 2.45 && y > 1.04 && r > 1
            ? [(m[0] * 0.72) / 0.466 / r, (m[1] * 0.72) / 0.301 / g, (m[2] * 0.72) / 0.305 / b]
            : P1;
    return P1;
  };
const LAJUR = {
    raya: [
      [1.75, -1, 1],
      [-1.75, 1, 1],
    ],
    tol: [
      [3.7, -1, 0],
      [7.6, -1, 1],
      [-3.1, 1, 0],
      [-6.8, 1, 0],
      [-10.6, 1, 1],
    ],
    jalan: [
      [1.5, -1, 1],
      [-1.5, 1, 1],
    ],
    pabrik: [[0, 1, 1]],
  },
  LAJU = { raya: 11.5, tol: 22, jalan: 9.5, pabrik: 4.2 }; // [geser dari sumbu, arah, 1 = boleh truk dan bus]. Setir kanan: melaju di kiri
// Laju menurut lengkung jalan: percepatan samping paling besar 2 m/s2, mengerem dan melaju lagi 1,2 m/s2. Q.jam = tabel jarak menurut waktu (dalam meter pada laju penuh), dipakai bersama semua kendaraan di jalur itu, jadi jarak antar kendaraan merapat di tikungan tanpa saling tembus
function tikungan(Q, v0) {
  if (Q.jam) return;
  const T = Q.total,
    n = Math.max(8, Math.ceil(T / 4)),
    d = T / n,
    V = new Float32Array(n + 1),
    di = s => {
      const f = Math.max(0, Math.min(1, s / T)) * (Q.length - 1),
        j = Math.min(Q.length - 2, f | 0),
        a = Q[j],
        b = Q[j + 1],
        e = f - j;
      return Math.atan2(a.tz + (b.tz - a.tz) * e, a.tx + (b.tx - a.tx) * e);
    };
  for (let i = 0; i <= n; i++) {
    let w = Math.abs(di(i * d + 9) - di(i * d - 9));
    if (w > Math.PI) w = 2 * Math.PI - w;
    V[i] = Math.max(v0 * 0.38, Math.min(v0, Math.sqrt((2 * 18) / Math.max(w, 0.001))));
  }
  for (let i = 1; i <= n; i++) V[i] = Math.min(V[i], Math.sqrt(V[i - 1] ** 2 + 2.4 * d));
  for (let i = n - 1; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2.4 * d));
  const W = new Float32Array(n + 1);
  for (let i = 1; i <= n; i++) W[i] = W[i - 1] + (d * v0 * 2) / (V[i] + V[i - 1]);
  Q.waktu = W[n];
  const m = n * 2,
    J = new Float32Array(m + 1);
  for (let k = 0, i = 0; k <= m; k++) {
    const t = (W[n] * k) / m;
    while (i < n - 1 && W[i + 1] < t) i++;
    J[k] = Math.min(T, (i + (t - W[i]) / (W[i + 1] - W[i])) * d);
  }
  Q.jam = J;
}
function lalulintas(scene, bhn, P, { n = 80, bibit = 9 } = {}) {
  const R = rng(bibit),
    K = [],
    G = new Geo(),
    L = new Float32Array(MOBIL * 4);
  let x0 = 1e9,
    y0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    y1 = -1e9,
    z1 = -1e9;
  for (const T of Array.isArray(P) ? P : [{ jalur: P.jalur, sg: P.sg, jenis: 'tol', n }]) {
    if (T.jenis === 'ayun') {
      K.push({ ...T, w0: T.w, w: T.warna || P1 });
      x0 = Math.min(x0, T.x);
      x1 = Math.max(x1, T.x);
      y0 = Math.min(y0, T.y);
      y1 = Math.max(y1, T.y + 4);
      z0 = Math.min(z0, T.z);
      z1 = Math.max(z1, T.z);
      continue;
    }
    const Q = T.jalur,
      sg = T.sg || 1,
      tol = (T.jenis || 'tol') === 'tol',
      pbr = T.jenis === 'pabrik';
    tikungan(Q, LAJU[T.jenis || 'tol']);
    const LJ = T.lajur || LAJUR[T.jenis || 'tol'],
      isi = LJ.map(() => []),
      m = Math.min(T.n, MOBIL - K.length);
    for (const q of Q) {
      x0 = Math.min(x0, q.x);
      x1 = Math.max(x1, q.x);
      y0 = Math.min(y0, q.y);
      y1 = Math.max(y1, q.y);
      z0 = Math.min(z0, q.z);
      z1 = Math.max(z1, q.z);
    }
    // jalan raya: motor tanpa orang, mobil, truk boks putih berkepala hijau muda, truk terpal, truk jungkit, sesekali bus
    if (T.jenis === 'raya')
      for (let i = 0; i < m; i++) {
        const r = R(),
          j = r < 0.4 ? 13 : r < 0.6 ? 0 : r < 0.7 ? 1 : r < 0.8 ? 2 : r < 0.92 ? 3 : r < 0.97 ? 8 : 4,
          b = i & 1,
          H = [0.62, 0.76, 0.16],
          w =
            j === 13
              ? pilih(R, [
                  [0.5, 0.1, 0.1],
                  [0.16, 0.17, 0.2],
                  [0.75, 0.76, 0.76],
                  [0.15, 0.25, 0.45],
                ])
              : j === 3
                ? pilih(R, [
                    [0.46, 0.66, 0.22],
                    [0.13, 0.14, 0.16],
                    [0.8, 0.66, 0.16],
                  ])
                : j === 2
                  ? pilih(R, [H, [0.86, 0.86, 0.84], [0.78, 0.74, 0.3]])
                  : j === 4
                    ? pilih(R, [
                        [0.82, 0.83, 0.83],
                        [0.16, 0.42, 0.6],
                      ])
                    : pilih(R, WARNA);
        isi[b].push({
          Q,
          s: 0,
          u: sg * (LJ[b][0] + (j === 13 ? 0.85 * Math.sign(LJ[b][0]) : 0)),
          v: sg * LJ[b][1],
          j,
          w,
          kl:
            j === 3
              ? kulit(
                  3,
                  pilih(R, [
                    [0.16, 0.36, 0.72],
                    [0.3, 0.52, 0.22],
                    [0.44, 0.2, 0.17],
                    [0.46, 0.45, 0.4],
                  ]),
                )
              : j === 2
                ? kulit(2, [0.9, 0.9, 0.88])
                : j === 8
                  ? kulit(8, [0.44, 0.53, 0.2], H)
                  : 0,
        });
      }
    else if (T.lajur)
      for (let i = 0; i < m; i++) {
        const r = R(),
          j = r < 0.5 ? 0 : r < 0.76 ? 1 : r < 0.84 ? 2 : r < 0.91 ? 3 : r < 0.955 ? 4 : r < 0.98 ? 5 : 6,
          L2 = LJ.map((q, n) => n).filter(n => j < 2 || LJ[n][2]),
          b = L2.length ? pilih(R, L2) : i % LJ.length;
        isi[b].push({
          Q,
          s: 0,
          u: sg * LJ[b][0],
          v: sg * LJ[b][1],
          j,
          w:
            j === 6
              ? [0.95, 0.94, 0.9]
              : j === 5
                ? [0.45, 0.52, 0.55]
                : j === 3
                  ? pilih(R, [
                      [0.2, 0.38, 0.24],
                      [0.55, 0.12, 0.1],
                      [0.7, 0.52, 0.12],
                    ])
                  : j === 4
                    ? pilih(R, [
                        [0.55, 0.12, 0.15],
                        [0.16, 0.42, 0.6],
                        [0.82, 0.83, 0.83],
                      ])
                    : pilih(R, WARNA),
        });
      }
    else
      for (let i = 0; i < m; i++) {
        const r = R(),
          j = pbr
            ? [6, 8, 10, 3, 6][i % 5]
            : !tol && r < 0.5
              ? 12
              : !tol && r < 0.82
                ? r < 0.7
                  ? 0
                  : 1
                : r < 0.5
                  ? 0
                  : r < 0.76
                    ? 1
                    : r < 0.84
                      ? 2
                      : r < 0.91
                        ? 3
                        : r < 0.955
                          ? 4
                          : r < 0.98
                            ? 5
                            : 6,
          dekat = R() < 0.4,
          berat = j > 1 && j < 12,
          b = tol
            ? dekat
              ? berat || R() < 0.5
                ? 1
                : 0
              : berat
                ? 4
                : 2 + ((R() * 3) | 0)
            : pbr
              ? 0
              : i & 1;
        if (j !== 12)
          isi[b].push({
            Q,
            s: 0,
            u: sg * (LJ[b][0] + (j === 12 ? 0.7 * Math.sign(LJ[b][0]) : 0)),
            v: sg * LJ[b][1],
            j,
            w:
              j === 6 || j === 10
                ? [0.95, 0.94, 0.9]
                : j === 5
                  ? [0.45, 0.52, 0.55]
                  : j === 3
                    ? pilih(R, [
                        [0.2, 0.38, 0.24],
                        [0.55, 0.12, 0.1],
                        [0.7, 0.52, 0.12],
                        [0.12, 0.28, 0.5],
                      ])
                    : j === 4
                      ? pilih(R, [
                          [0.55, 0.12, 0.15],
                          [0.16, 0.42, 0.6],
                          [0.82, 0.83, 0.83],
                          [0.85, 0.5, 0.12],
                        ])
                      : j === 12
                        ? [
                            ...pilih(R, [
                              [0.5, 0.1, 0.1],
                              [0.16, 0.17, 0.2],
                              [0.75, 0.76, 0.76],
                              [0.15, 0.25, 0.45],
                            ]),
                            ...pilih(R, [
                              [0.2, 0.22, 0.28],
                              [0.45, 0.16, 0.15],
                              [0.3, 0.4, 0.34],
                              [0.62, 0.6, 0.55],
                            ]),
                          ]
                        : pilih(R, WARNA),
          });
      }
    isi.forEach((a, b) => {
      const v = tol ? (LJ[b][2] ? 17 : 20 + R() * 4) : LAJU[T.jenis],
        N = a.length,
        fr = (Math.max(1, Math.round(N * 0.07)) * 6.28318) / N,
        fs = R() * 6;
      a.forEach((k, i) => {
        k.v *= v;
        k.s =
          ((i + 0.1 + R() * (tol ? 0.5 : 0.3) + (tol ? (0.3 / fr) * Math.sin(i * fr + fs) : 0)) / N) *
          Q.waktu;
        K.push(k);
      });
    });
  } // satu lajur satu laju: tidak pernah saling tembus
  // Tiap kendaraan punya dua bentuk (dekat dan jauh) di satu kumpulan titik. Daftar segitiganya disusun di sini menurut jarak dan pandangan, jadi yang di luar layar tidak masuk kartu grafis
  const C3 = [0, 1, 2].map(contoh),
    U3 = C3.map(ukuran),
    pola = (C, U, j) => {
      const [a, b] = C.mulai[j],
        L = [];
      for (let t = 0; t < C.k.length; t++) if (C.i[t * 3] >= a && C.i[t * 3] < b) L.push(t);
      L.sort((p, q) => U[q] - U[p]);
      return {
        ix: Uint32Array.from(L.flatMap(t => [C.i[t * 3] - a, C.i[t * 3 + 1] - a, C.i[t * 3 + 2] - a])),
        lod: hitungLod(L, U),
      };
    },
    POLA = [];
  K.forEach((k, i) => {
    k.pola = POLA[k.j] ||= C3.map((C, i) => pola(C, U3[i], k.j));
    k.o = C3.map(C => {
      const [a, b] = C.mulai[k.j],
        o = G.p.length / 3;
      for (let q = a; q < b; q++) {
        const c = C.c[q * 4 + 3],
          w = c < 0.1 ? k.w : c === 0.28 && k.w[3] ? k.w.slice(3) : P1,
          e = k.kl ? k.kl(C.p[q * 3], C.p[q * 3 + 1], c, C.c, q * 4) : P1;
        G.p.push(C.p[q * 3], C.p[q * 3 + 1], C.p[q * 3 + 2]);
        G.n.push(C.n[q * 3], C.n[q * 3 + 1], C.n[q * 3 + 2]);
        G.u.push(C.u[q * 2], C.u[q * 2 + 1]);
        G.w.push(i, 0);
        G.c.push(C.c[q * 4] * w[0] * e[0], C.c[q * 4 + 1] * w[1] * e[1], C.c[q * 4 + 2] * w[2] * e[2], c);
      }
      return o;
    });
  });
  const letakT = new BABYLON.RawTexture(
    L,
    MOBIL,
    1,
    BABYLON.Constants.TEXTUREFORMAT_RGBA,
    scene,
    false,
    false,
    BABYLON.Texture.NEAREST_SAMPLINGMODE,
    BABYLON.Constants.TEXTURETYPE_FLOAT,
  );
  letakT.wrapU = letakT.wrapV = 0;
  bhn.setTexture('letakT', letakT);
  const susunan = susunanJaring(
    scene,
    'lalulintas',
    bhn,
    G,
    new BABYLON.BoundingInfo(
      new BABYLON.Vector3(x0 - 20, y0 - 1, z0 - 20),
      new BABYLON.Vector3(x1 + 20, y1 + 5, z1 + 20),
    ),
    (T, P) => {
      for (let i = 0; i < K.length; i++) {
        const k = K[i],
          o = i * 4,
          d = P.jarakBola(L[o], L[o + 1] + 1, L[o + 2], 9);
        if (d < 0) continue;
        const e = P.cam ? bentuk((d * P.f) / P.mutu) : 0,
          q = k.pola[e],
          n = q.lod[tingkatUntuk((d * P.f * KETATM) / P.mutu)],
          b = k.o[e],
          x = q.ix;
        T.muat(n);
        const D = T.data;
        let m = T.n;
        for (let v = 0; v < n; v++) D[m++] = x[v] + b;
        T.n = m;
      }
    },
  );
  // letak[i].w = arah 0..2 pi + 8 x (100 + landai dalam perseratus), dibongkar di VK
  const D2 = { dekat: 0 },
    gerak = (t, mata) => {
      let dm = 1e12;
      for (let i = 0; i < K.length; i++) {
        const k = K[i],
          Q = k.Q;
        if (!Q) {
          const o = i * 4,
            w = k.w0 + k.amp * Math.sin(Math.max(-1, Math.min(1, 1.6 * Math.sin(t * k.kec))) * 1.5708);
          L[o] = k.x;
          L[o + 1] = k.y;
          L[o + 2] = k.z;
          L[o + 3] = (((w % 6.2831853) + 6.2831853) % 6.2831853) + 800;
          continue;
        }
        const N = Q.length - 1,
          T = Q.total,
          W = Q.waktu,
          e0 = (((((k.s + k.v * t) % W) + W) % W) / W) * (Q.jam.length - 1),
          j0 = Math.min(Q.jam.length - 2, e0 | 0),
          s = Math.min(T - 0.001, Q.jam[j0] + (Q.jam[j0 + 1] - Q.jam[j0]) * (e0 - j0)),
          f = (s / T) * N,
          j = Math.min(N - 1, f | 0),
          a = Q[j],
          b = Q[j + 1],
          e = f - j,
          tx = a.tx + (b.tx - a.tx) * e,
          tz = a.tz + (b.tz - a.tz) * e,
          o = i * 4,
          g = Math.max(-40, Math.min(40, ((b.y - a.y) / T) * N * 100)),
          w = Math.atan2(tz, tx) + (k.v < 0 ? Math.PI : 0);
        L[o] = a.x + (b.x - a.x) * e - tz * k.u;
        L[o + 1] = a.y + (b.y - a.y) * e + 0.02;
        L[o + 2] = a.z + (b.z - a.z) * e + tx * k.u;
        L[o + 3] = (w < 0 ? w + 6.2831853 : w) + 8 * Math.round(100 + (k.v < 0 ? -g : g));
        if (mata) {
          const X = L[o] - mata.x,
            Y = L[o + 1] - mata.y,
            Z = L[o + 2] - mata.z,
            d = X * X + Y * Y + Z * Z;
          if (d < dm) dm = d;
        }
      }
      D2.dekat = mata ? Math.max(0, Math.sqrt(dm) - 8) : 0;
      letakT.update(L);
    };
  gerak(0);
  susunan.semua();
  return {
    mesh: susunan.mesh[0],
    meshes: susunan.mesh,
    gerak,
    jarak: D2,
    letak: L,
    jenisnya: K.map(k => k.j),
    susun(t) {
      susunan.pilih(t);
    },
    buang: () => letakT.dispose(),
    jumlah: K.length,
  };
}
// ---------- daftar segitiga yang disusun menurut kamera ----------
// Semua titik tinggal di kartu grafis; yang diganti hanya daftar nomor segitiganya. Disusun ulang kalau kamera sudah bergeser 3 m atau berputar 8 derajat, dengan pandangan yang dilebihkan sebesar itu, jadi tidak ada yang hilang di tepi layar.
// Dua daftar per bahan: kamera utama dan kamera drone di layar HP pemain bergantian tanpa saling menyusun ulang
const tingkatUntuk = k => {
    let j = TINGKAT.length - 1;
    while (j > 0 && TINGKAT[j] < k) j--;
    return j;
  },
  hitungLod = (L, U) => {
    const H = new Uint32Array(TINGKAT.length);
    let n = 0;
    for (let j = 0; j < TINGKAT.length; j++) {
      const b = TINGKAT[j + 1] || -1;
      while (n < L.length && U[L[n]] > b) n++;
      H[j] = n * 3;
    }
    return H;
  };
// Perlengkapan tepi jalan raya: tembok rendah di sisi yang jatuh, lampu panel surya tiap 30 m bergantian sisi, rambu di awal tikungan tajam. j.tembok, j.lampu, dan j.rambu menggantikan yang otomatis (0 = tidak ada)
function tepiJalan(j, G, tinggi) {
  const D = [],
    raya = j.kelas === 'raya',
    l = (j.lebar || (raya ? 9.6 : 5.5)) / 2,
    T = G.total,
    jb = (j.bagian || []).filter(q => q.jenis === 'jembatan' || q.jenis === 'terowongan'),
    bebas = s => !jb.some(q => s > (q.dari || 0) - 2 && s < (q.sampai ?? 1e9) + 2),
    di = s => G[Math.max(0, Math.min(G.length - 1, Math.round((s / T) * (G.length - 1))))],
    sm = { jalur: j };
  if (!raya && !Array.isArray(j.tembok) && !Array.isArray(j.lampu) && !j.lampu) return D;
  if (Array.isArray(j.tembok))
    for (const q of j.tembok)
      D.push({ jenis: 'tembok-rendah', ...sm, ...q, geser: q.geser ?? (q.sisi || 1) * (l + 0.35) });
  else if (raya && j.tembok !== 0)
    for (const e of [-1, 1]) {
      let a = -1,
        z = 0;
      for (let s = 0; s <= T + 3; s += 3) {
        const q = di(Math.min(s, T)),
          u = e * (l + 3.5),
          jatuh =
            s <= T &&
            bebas(s) &&
            Math.abs(q.x) < SET - 1 &&
            Math.abs(q.z) < SET - 1 &&
            q.y - tinggi(q.x - q.tz * u, q.z + q.tx * u) > 1.1;
        if (jatuh) {
          if (a < 0) a = s;
          z = s;
        } else if (a >= 0 && s - z > 9) {
          if (z - a > 12)
            D.push({ jenis: 'tembok-rendah', ...sm, dari: a, sampai: z, geser: e * (l + 0.35) });
          a = -1;
        }
      }
      if (a >= 0 && z - a > 12)
        D.push({ jenis: 'tembok-rendah', ...sm, dari: a, sampai: z, geser: e * (l + 0.35) });
    }
  const LP = Array.isArray(j.lampu)
    ? j.lampu
    : (j.lampu ?? (raya ? 1 : 0))
      ? Array.from({ length: Math.floor(T / (j.lampu > 5 ? j.lampu : 30)) }, (_, i) => [
          14 + i * (j.lampu > 5 ? j.lampu : 30),
          i & 1 ? 1 : -1,
        ])
      : [];
  const titikL = LP.filter(([s]) => s <= T && bebas(s))
    .map(([s, e = 1]) => ({ q: di(s), sisi: e }))
    .filter(({ q }) => Math.abs(q.x) < SET - 2 && Math.abs(q.z) < SET - 2);
  if (titikL.length) D.push({ jenis: 'lampu-surya', letak: titikL, geser2: l + 0.75 });
  const RB = [];
  if (Array.isArray(j.rambu))
    for (const [s, e = -1, arah = 1] of j.rambu) RB.push({ q: di(s), sisi: e, arah });
  else if (raya && j.rambu !== 0)
    for (let s = 30, akhir = -99; s < T - 30; s += 6) {
      const a = di(s),
        b = di(s + 24),
        w = Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz);
      if (Math.abs(w) > 0.42 && s - akhir > 90 && bebas(s - 22)) {
        RB.push({ q: di(Math.max(4, s - 22)), sisi: -1, arah: Math.sign(w) });
        akhir = s;
      }
    }
  if (RB.length) D.push({ jenis: 'rambu', letak: RB, geser2: l + 1.1 });
  return D;
}

export { sampel, jalanTol, ekorTol, kulit, lalulintas, ukuran, tingkatUntuk, hitungLod, tepiJalan };
