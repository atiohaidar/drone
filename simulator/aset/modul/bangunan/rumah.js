// Rumah, warung, dan bagiannya: dinding, atap, toren, kanopi.
import { BAHAN, KUSEN, RATA, P1, GENTENG, TUA, SENG } from './dasar.js';
import { jenis, Geo } from './geo.js';

const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------- rumah kampung ----------
const TEMBOK = [
    [0.95, 0.94, 0.9],
    [0.93, 0.89, 0.81],
    [0.84, 0.83, 0.8],
    [0.95, 0.88, 0.73],
    [0.72, 0.7, 0.66],
    [0.77, 0.86, 0.82],
    [0.92, 0.8, 0.74],
    [0.66, 0.63, 0.58],
    [0.97, 0.95, 0.91],
    [0.88, 0.86, 0.82],
    [0.8, 0.66, 0.55],
    [0.9, 0.87, 0.78],
  ],
  KAYU = [0.42, 0.36, 0.32],
  GELAP = [0.12, 0.12, 0.13],
  LIS = [0.93, 0.92, 0.9];
const AKAR = -2.2; // dinding diteruskan ke bawah tanah supaya aman di lereng
function dindingnya(g, o) {
  if (o.d) return o.d;
  const R = rng((g.sd * 9973) | 0),
    r = R(),
    m = o.bhn ?? (r < 0.56 ? 0 : r < 0.7 ? 1 : r < 0.8 ? 2 : r < 0.94 ? 3 : 4),
    t = pilih(R, BAHAN[m]),
    l = 0.94 + R() * 0.1;
  return (o.d = {
    k: 0.01 + 0.004 * m + 0.0001 * (4.5 + ((R() * 32) | 0)),
    m,
    t: (m === 0 && o.t && R() < 0.35 ? o.t : t).map(v => Math.min(0.97, v * l)),
    kus: pilih(R, KUSEN),
    pin: pilih(R, KUSEN),
    jal: R() < 0.4 ? 2 : 1,
    topi: R() < 0.45,
    sd: (R() * 1e6) | 0,
  });
}
// Satu bidang dinding dengan pintu dan jendelanya. peran: 0 depan, 1 samping, 2 belakang
function dinding(g, x0, z0, x1, z1, ya, yb, d, peran, R, o = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0),
    h = ya - yb;
  g.q([x0, ya, z0], [x1, ya, z1], [x1, yb, z1], [x0, yb, z0], 'px', {
    t: d.t,
    k: d.k,
    gelap: 0.9,
    atas: 0.92,
    r: [0, 0, o.polos || h < 1.7 ? 0.01 : Math.min(1, Math.max(1, Math.floor(L / 2.5)) / 16), 1],
  });
  if (o.polos || h < 1.7) return;
  const n = Math.max(1, Math.floor(L / 2.5)),
    w = L / n,
    ht = Math.min(1.25, h * 0.44),
    pintu = o.lantai ? -1 : peran === 0 ? (R() * n) | 0 : peran === 2 && R() < 0.5 ? (R() * n) | 0 : -1,
    lb = d.topi && !peran ? [0.72, 0.71, 0.67] : 0,
    amb = [0.78, 0.77, 0.73];
  for (let i = 0; i < n; i++) {
    const s = (i + 0.5) * w + (R() - 0.5) * 0.2;
    if (i === pintu) {
      const gulung = !peran && w > 2.4 && R() < 0.22;
      g.buka(
        x0,
        z0,
        x1,
        z1,
        s,
        yb + 0.03,
        gulung ? Math.min(2.4, w * 0.85) : R() < 0.4 && !peran ? 1.35 : 0.95,
        Math.min(2.15, h * 0.78),
        gulung ? 5 : 3,
        gulung
          ? pilih(R, [
              [0.55, 0.58, 0.6],
              [0.36, 0.48, 0.6],
              [0.5, 0.44, 0.38],
            ])
          : d.pin,
        { topi: lb },
      );
      continue;
    }
    const r = R();
    if (peran && r < 0.38) {
      if (r < 0.2)
        g.buka(
          x0,
          z0,
          x1,
          z1,
          s,
          ya - 0.75,
          0.85,
          0.32,
          4,
          d.t.map(v => v * 0.9),
        );
      continue;
    }
    g.buka(
      x0,
      z0,
      x1,
      z1,
      s,
      yb + (h > 2.4 ? 0.92 : 0.75),
      Math.min(w * 0.62, peran ? 1.05 : 1 + R() * 0.7),
      ht,
      d.jal,
      d.kus,
      { ambang: peran < 2 ? amb : 0, topi: lb },
    );
  }
}
// Badan rumah: empat dinding dengan bukaan, pondasi menonjol 7 cm. Atap balok biru (sisi 'pw') tetap memakai seng
function badan(g, x, z, w, d, h, o) {
  const X = w / 2,
    Z = d / 2,
    b = o.y || 0,
    A = o.akar ?? AKAR,
    S = [
      [x - X, z + Z, x + X, z + Z],
      [x + X, z + Z, x + X, z - Z],
      [x - X, z - Z, x - X, z + Z],
      [x + X, z - Z, x - X, z - Z],
    ];
  if (o.sisi === 'pw') {
    for (const [a, e, c, f] of S)
      g.q([a, b + h, e], [c, b + h, f], [c, b || A, f], [a, b || A, e], 'pw', {
        t: o.t,
        gelap: 0.75,
        r: [0.05, 0.22, 0.95, 0.7],
      });
    return;
  }
  const D = dindingnya(g, o),
    R = rng(D.sd + ((x * 7 + z * 13 + w * 31) | 0)),
    dua = h > 4.4 ? 2 : 1,
    fh = h / dua,
    tp = 0.2;
  S.forEach(([a, e, c, f], i) => {
    for (let k = 0; k < dua; k++)
      dinding(
        g,
        a,
        e,
        c,
        f,
        b + fh * (k + 1),
        b + fh * k,
        D,
        i === 0 ? (o.muka === 0 ? 2 : 0) : i === 3 ? 2 : 1,
        R,
        { lantai: k || b, polos: o.polos },
      );
    if (dua > 1) {
      const l = Math.hypot(c - a, f - e),
        nx = (-(f - e) / l) * 0.05,
        nz = ((c - a) / l) * 0.05,
        y = b + fh;
      g.q(
        [a + nx, y + 0.1, e + nz],
        [c + nx, y + 0.1, f + nz],
        [c + nx, y - 0.1, f + nz],
        [a + nx, y - 0.1, e + nz],
        'px',
        { t: D.t.map(v => v * 0.93), k: 0.0302, uk: 0.8 },
      );
    }
    if (A < 0 && !b) {
      const l = Math.hypot(c - a, f - e),
        dx = ((c - a) / l) * 0.07,
        dz = ((f - e) / l) * 0.07,
        P = (s, y, e2) => [(s ? c + dx : a - dx) - dz * e2, y, (s ? f + dz : e - dz) + dx * e2],
        q = { t: [0.64, 0.62, 0.57], k: 0.035 };
      g.q(P(0, tp, 1), P(1, tp, 1), P(1, A, 1), P(0, A, 1), 'px', { ...q, gelap: 0.5 });
      g.q(P(0, tp, 0), P(1, tp, 0), P(1, tp, 1), P(0, tp, 1), 'px', { ...q, n: [0, 1, 0], uk: 0.8 });
    }
  });
}
const warnaAtap = o => {
  const r = RATA[o.atap] || [0.55, 0.42, 0.37],
    t = o.ta || P1;
  return r.map((v, i) => v * t[i]);
};
// Bibir atap gelap di sisi tetesan air, dan bubungan: garis tipis yang selalu tampak di foto
const tepi = (g, [A, B], o) =>
    g.q(
      A,
      B,
      [B[0], B[1] - 0.13, B[2]],
      [A[0], A[1] - 0.13, A[2]],
      'px',
      jenis(o.atap) === 0.6
        ? { t: warnaAtap(o).map(v => v * 0.9), k: 0.57, uk: 1 }
        : { t: warnaAtap(o).map(v => v * 0.55), uk: 0.5 },
    ),
  bubung = (g, A, B, o) =>
    o.bubung === 0 ||
    g.batang(
      A,
      B,
      0.26,
      warnaAtap(o).map(v => Math.min(1, v * (o.bubung || 1.12))),
      3,
      0.75,
    );
// Talang seng atau plastik di tetesan atap dan pipa turunnya, hanya sebagian rumah. Masuk ke g.hias: digambar dari dekat saja, tidak ikut kisi tabrakan dan peta bayangan
function hiasTepi(g, [A, B], [x0, x1, zd], h, o) {
  const H = g.hias;
  if (!H || (o.lis === 0 && jenis(o.atap) !== 0.6)) return;
  const R = rng((g.sd * 8161 + A[0] * 31 + A[2] * 17) | 0);
  if (R() > 0.5) return;
  H.m = g.m;
  H.sd = g.sd;
  H.alat = 0;
  const s = Math.sign(A[2] - zd) || 1,
    y = A[1] - 0.07,
    t = pilih(R, [
      [0.62, 0.64, 0.65],
      [0.55, 0.56, 0.55],
      [0.74, 0.73, 0.69],
      [0.46, 0.4, 0.35],
    ]),
    P = (p, e, d) => [p[0], y - d, p[2] + s * e],
    k = { t, uk: 0.16 };
  H.q(P(A, 0.13, 0), P(B, 0.13, 0), P(B, 0.11, 0.11), P(A, 0.11, 0.11), 'px', k);
  H.q(P(A, 0.11, 0.11), P(B, 0.11, 0.11), P(B, -0.02, 0.11), P(A, -0.02, 0.11), 'px', { ...k, gelap: 0.8 });
  H.q(P(B, 0.11, 0.012), P(A, 0.11, 0.012), P(A, 0, 0.1), P(B, 0, 0.1), 'px', {
    t: t.map(v => v * 0.45),
    uk: 0.12,
  });
  const kiri = R() < 0.5,
    x = (kiri ? x0 : x1) + (kiri ? 1 : -1) * Math.sign(x1 - x0) * 0.14,
    p = t.map(v => v * 0.95),
    zp = zd + s * 0.06,
    xa = (kiri ? A[0] : B[0]) + (kiri ? 1 : -1) * Math.sign(B[0] - A[0]) * 0.5;
  H.batang([xa, y - 0.1, A[2] + s * 0.04], [x, y - 0.38, zp], 0.075, p, 4, 0.22);
  H.batang([x, y - 0.38, zp], [x, -0.1, zp], 0.075, p, 4, 0.3);
}
// Atap pelana, bubungan sepanjang x. ob = lebihan atap depan/belakang, os = lebihan samping
function pelana(g, x, z, w, d, h, r, o) {
  const X = w / 2,
    Z = d / 2,
    ob = o.ob ?? 0.55,
    os = o.os ?? 0.4,
    m = (r - h) / Z,
    y = h - m * ob + 0.06,
    R = r + 0.06,
    a = X + os,
    b = Z + ob;
  g.q([x - a, R, z], [x + a, R, z], [x + a, y, z + b], [x - a, y, z + b], o.atap, { t: o.ta, r: o.ra });
  g.q([x + a, R, z], [x - a, R, z], [x - a, y, z - b], [x + a, y, z - b], o.atap2 || o.atap, {
    t: o.ta2 || o.ta,
    r: o.ra2 || o.ra,
  });
  const pw = o.sisi === 'pw',
    D = pw ? 0 : dindingnya(g, o),
    s = pw ? 'pw' : 'px',
    gt = pw ? { t: o.t, gelap: 0.95 } : { t: D.t, k: D.k, gelap: 0.97 },
    gs = pw ? gt : { ...gt, my: [h - r, 0, 0, 0] },
    ds = 0.4;
  if (!pw && !o.tanpaSegitiga && r - h > 1)
    for (const e of [1, -1])
      g.buka(
        x + X * e,
        z + Z * e,
        x + X * e,
        z - Z * e,
        Z,
        h + 0.2,
        0.7,
        0.34,
        4,
        D.t.map(v => v * 0.85),
      );
  if (!o.tanpaSegitiga) {
    g.s3(
      [x + X, r, z],
      [x + X, h, z - Z],
      [x + X, h, z + Z],
      s,
      [
        [0.5, 0.05],
        [0.9, ds],
        [0.1, ds],
      ],
      gs,
    );
    g.s3(
      [x - X, r, z],
      [x - X, h, z + Z],
      [x - X, h, z - Z],
      s,
      [
        [0.5, 0.05],
        [0.9, ds],
        [0.1, ds],
      ],
      gs,
    );
  }
  if (!pw)
    hiasTepi(
      g,
      [
        [x - a, y, z + b],
        [x + a, y, z + b],
      ],
      [x - X, x + X, z + Z],
      h,
      o,
    );
  if (!pw)
    hiasTepi(
      g,
      [
        [x + a, y, z - b],
        [x - a, y, z - b],
      ],
      [x + X, x - X, z - Z],
      h,
      o,
    );
  tepi(
    g,
    [
      [x - a, y, z + b],
      [x + a, y, z + b],
    ],
    o,
  );
  tepi(
    g,
    [
      [x + a, y, z - b],
      [x - a, y, z - b],
    ],
    o,
  );
  if (jenis(o.atap) === 0.6 && o.bubung !== 0) {
    const t = warnaAtap(o).map(v => Math.min(1, v * 0.96)),
      q = { t, k: 0.6, uk: 1.2 },
      L = [x - a - 0.05, R + 0.09, z],
      M = [x + a + 0.05, R + 0.09, z],
      e = 0.2,
      w = R + 0.1 - e * Math.max(m, 0.3) * 0.9;
    g.q(L, M, [M[0], w, z + e], [L[0], w, z + e], 'px', q);
    g.q(M, L, [L[0], w, z - e], [M[0], w, z - e], 'px', q);
  } else bubung(g, [x - a, R, z], [x + a, R, z], o);
  if (o.lis !== 0)
    for (const s of [-1, 1])
      for (const k of [1, -1]) {
        const e = x + s * (a + 0.03),
          A = [e, R + 0.04, z],
          B = [e, y + 0.04, z + k * b],
          C = [e, y - 0.2, z + k * b],
          D = [e, R - 0.2, z];
        s * k > 0 ? g.q(B, A, D, C, 'px', { t: o.lis || LIS }) : g.q(A, B, C, D, 'px', { t: o.lis || LIS });
      }
}
// Pelana dengan bubungan sepanjang z (muka segitiga menghadap depan)
function pelanaZ(g, x, z, w, d, h, r, o) {
  g.dalam(x, z, 1.5707963, () => pelana(g, 0, 0, d, w, h, r, o));
}
function limas(g, x, z, w, d, h, r, o) {
  const X = w / 2,
    Z = d / 2,
    l = 0.6,
    m = (r - h) / Z,
    y = h - m * l + 0.06,
    a = X + l,
    b = Z + l,
    k = Math.max(0, X - Z * 0.95),
    f = (Z / (2 * a)) * 1.02,
    u0 = 0.5 - k / (2 * a);
  g.q([x - k, r, z], [x + k, r, z], [x + a, y, z + b], [x - a, y, z + b], o.atap, {
    t: o.ta,
    uv: [
      [u0, 0],
      [1 - u0, 0],
      [1, 1],
      [0, 1],
    ],
  });
  g.q([x + k, r, z], [x - k, r, z], [x - a, y, z - b], [x + a, y, z - b], o.atap, {
    t: o.ta,
    uv: [
      [u0, 0],
      [1 - u0, 0],
      [1, 1],
      [0, 1],
    ],
  });
  g.s3(
    [x + k, r, z],
    [x + a, y, z - b],
    [x + a, y, z + b],
    o.atap,
    [
      [0.5, 0],
      [0.93, 1],
      [0.07, 1],
    ],
    { t: o.ta2 || o.ta },
  );
  g.s3(
    [x - k, r, z],
    [x - a, y, z + b],
    [x - a, y, z - b],
    o.atap,
    [
      [0.5, 0],
      [0.93, 1],
      [0.07, 1],
    ],
    { t: o.ta2 || o.ta },
  );
  for (const [p, q, s] of [
    [x + a, z + b, 1],
    [x + a, z - b, 1],
    [x - a, z + b, -1],
    [x - a, z - b, -1],
  ])
    bubung(g, [x + s * k, r, z], [p, y, q], o);
  if (k > 0.2) bubung(g, [x - k, r, z], [x + k, r, z], o);
  const L = 0.16,
    e = 0.02,
    W = o.lis || warnaAtap(o).map(v => v * 0.6);
  g.q([x - a, y + e, z + b], [x + a, y + e, z + b], [x + a, y - L, z + b], [x - a, y - L, z + b], 'px', {
    t: W,
  });
  g.q([x + a, y + e, z + b], [x + a, y + e, z - b], [x + a, y - L, z - b], [x + a, y - L, z + b], 'px', {
    t: W,
  });
  g.q([x - a, y + e, z - b], [x - a, y + e, z + b], [x - a, y - L, z + b], [x - a, y - L, z - b], 'px', {
    t: W,
  });
}
// Bidang miring sederhana (kanopi, seng): turun ke arah +z
function kanopi(g, x, z, w, d, y1, y2, sel, o = {}) {
  const X = w / 2;
  g.q([x - X, y1, z], [x + X, y1, z], [x + X, y2, z + d], [x - X, y2, z + d], sel, { t: o.t, r: o.r });
  if (o.bibir !== 0)
    g.q([x - X, y2, z + d], [x + X, y2, z + d], [x + X, y2 - 0.18, z + d], [x - X, y2 - 0.18, z + d], 'px', {
      t: o.bibir || [0.8, 0.8, 0.78],
    });
  if (o.tiang)
    for (const s of [-1, 1])
      g.kotak(x + s * (X - 0.12), -1.9, z + d - 0.15, 0.14, y2 + 1.8, 0.14, 'px', {
        muka: 'fr',
        t: o.tiang,
      });
}
const toren = (g, x, y, z, w = [0.76, 0.17, 0.14]) => {
  const R = [0.505, 0.535, 0.49],
    H = [0, 1.02, 1.17],
    C = 6.28318,
    n = 14,
    P = (u, r, h) => [x + Math.cos(u * C) * r, y + h, z + Math.sin(u * C) * r];
  g.kisi(
    n,
    2,
    (u, v) => {
      const q = Math.round(v * 2);
      return P(u, R[q], H[q]);
    },
    w,
    0.17,
    0.75,
    {
      n: (u, v) => [Math.cos(u * C), v > 0.9 ? 0.9 : 0, Math.sin(u * C)],
      uv: (u, v) => [65, H[Math.round(v * 2)]],
      w: (u, v) => [u * 3.3 + x, H[Math.round(v * 2)] + 0.5],
    },
  );
  const a = w.map(v => Math.min(1, v * 1.05 + 0.03));
  g.kisi(n, 1, (u, v) => P(u, 0.49 * v, 1.36 - 0.19 * v), a, 0.17, 0.75, {
    n: (u, v) => [Math.cos(u * C) * (0.35 + 0.3 * v), 1, Math.sin(u * C) * (0.35 + 0.3 * v)],
  });
  for (let k = 0; k < 6; k++) {
    const P = j => [x + Math.cos(j * 1.0472) * 0.53, y + 1.15, z + Math.sin(j * 1.0472) * 0.53];
    g.tabrak([x, y + 1.38, z], P(k), P(k + 1));
  }
  g.kisi(8, 1, (u, v) => P(u, 0.17, 1.28 + 0.13 * v), a, 0.17, 0.3, {
    n: u => [Math.cos(u * C), 0.2, Math.sin(u * C)],
  });
  g.kisi(4, 1, (u, v) => P(v ? 1 - u / 2 : u / 2, 0.17, 1.41), a, 0.17, 0.3, {
    n: () => [0, 1, 0],
    uv: (u, v) => [15 + Math.cos((v ? 1 - u / 2 : u / 2) * C), Math.sin((v ? 1 - u / 2 : u / 2) * C)],
  });
};
const M8 = ['f5', 'f6', 'f7', 'f10', 'f16', 'f9', 'f4', 'f19'],
  MUKA = [...M8, ...M8, ...M8, 'f1']; // hijau terang cuma sesekali
const TOREN = [
  [0.62, 0.64, 0.66],
  [0.7, 0.71, 0.72],
  [0.62, 0.64, 0.66],
  [0.66, 0.42, 0.32],
  [0.36, 0.46, 0.58],
  [0.62, 0.27, 0.21],
]; // baja, baja, oranye pudar, biru pudar, merah pudar
const TIPE = [
  {
    nama: 'pelana',
    h: 5.1,
    u: [9, 7.4],
    f(g, o) {
      badan(g, 0, 0, 9, 7, 2.9, { ...o, muka: o.muka });
      pelana(g, 0, 0, 9, 7, 2.9, 5.1, o);
    },
  },
  {
    nama: 'pelanaTeras',
    h: 5,
    u: [9.4, 9.4],
    f(g, o) {
      badan(g, 0, -1, 9, 6.8, 2.9, { ...o, muka: o.muka });
      pelana(g, 0, -1, 9, 6.8, 2.9, 5, o);
      kanopi(g, 0, 2.3, 8.8, 2.4, 2.75, 2.35, o.seng, { t: o.ts, tiang: LIS });
    },
  },
  {
    nama: 'limasan',
    h: 5.4,
    u: [9.6, 8.8],
    f(g, o) {
      badan(g, 0, 0, 8.6, 7.6, 2.9, o);
      limas(g, 0, 0, 8.6, 7.6, 2.9, 5.4, o);
    },
  },
  {
    nama: 'limasanTeras',
    h: 5.6,
    u: [10.4, 10.4],
    f(g, o) {
      badan(g, 0, -1, 9.4, 7.6, 3, { ...o, muka: 'f10', tm: P1 });
      limas(g, 0, -1, 9.4, 7.6, 3, 5.6, o);
      pelanaZ(g, -1.7, 3.1, 3.8, 3.4, 2.75, 4.05, { ...o, ob: 0.35, os: 0.3 });
    },
  },
  {
    nama: 'hurufL',
    h: 4.8,
    u: [10.4, 9.6],
    f(g, o) {
      badan(g, 0, -1.6, 9.8, 5.8, 2.9, o);
      pelana(g, 0, -1.6, 9.8, 5.8, 2.9, 4.8, o);
      badan(g, 2.6, 2.6, 4.4, 3.6, 2.8, { ...o, muka: 'f4' });
      pelanaZ(g, 2.6, 1.4, 4.4, 6, 2.8, 4.4, { ...o, atap: o.atap2 });
    },
  },
  {
    nama: 'tingkatPelana',
    h: 7.9,
    u: [8, 10],
    f(g, o) {
      badan(g, 0, -1, 7, 7.6, 5.9, {
        ...o,
        muka: o.muka2,
        rm: o.muka2 === 'f3' ? [0, 0.08, 1, 0.92] : o.muka2 === 'f11' ? [0, 0, 1, 0.98] : undefined,
      });
      pelanaZ(g, 0, -1, 7, 7.6, 5.9, 7.9, o);
      kanopi(g, -0.2, 2.8, 6.8, 2.1, 3, 2.5, o.atap2, { t: o.ta, tiang: LIS });
    },
  },
  {
    nama: 'tingkatDak',
    h: 6.6,
    u: [7.6, 9],
    f(g, o) {
      badan(g, 0, 0, 7, 8, 6.6, { ...o, muka: 'f0', rm: [0, 0, 1, 1] });
      g.q([-3.3, 6.05, -3.8], [3.3, 6.05, -3.8], [3.3, 6.05, 3.8], [-3.3, 6.05, 3.8], o.dak);
      g.q([-3.3, 6.6, -3.8], [3.3, 6.6, -3.8], [3.3, 6.05, -3.8], [-3.3, 6.05, -3.8], 'px', {
        t: [0.8, 0.8, 0.78],
      });
      g.q([-3.3, 6.6, 3.8], [-3.3, 6.6, -3.8], [-3.3, 6.05, -3.8], [-3.3, 6.05, 3.8], 'px', {
        t: [0.7, 0.7, 0.69],
      });
      g.q([3.3, 6.6, -3.8], [3.3, 6.6, 3.8], [3.3, 6.05, 3.8], [3.3, 6.05, -3.8], 'px', {
        t: [0.7, 0.7, 0.69],
      });
      for (const s of [-1, 1]) {
        g.q(
          [s * 3.4 - 0.1, 6.6, -4],
          [s * 3.4 + 0.1, 6.6, -4],
          [s * 3.4 + 0.1, 6.6, 4],
          [s * 3.4 - 0.1, 6.6, 4],
          'px',
          { t: LIS },
        );
        g.q(
          [-3.5, 6.6, s * 3.9 - 0.1],
          [3.5, 6.6, s * 3.9 - 0.1],
          [3.5, 6.6, s * 3.9 + 0.1],
          [-3.5, 6.6, s * 3.9 + 0.1],
          'px',
          { t: LIS },
        );
      }
      toren(g, 1.9, 6.05, -2.4, o.wt);
    },
  },
  {
    nama: 'kotakSeng',
    h: 3.05,
    u: [6, 5.4],
    f(g, o) {
      badan(g, 0, 0, 5.4, 4.6, 2.5, { ...o, muka: o.muka });
      g.q([-3, 3.05, -2.7], [3, 3.05, -2.7], [3, 2.55, 2.8], [-3, 2.55, 2.8], o.seng, { t: o.ts });
      g.q([-3, 2.55, 2.8], [3, 2.55, 2.8], [3, 2.4, 2.8], [-3, 2.4, 2.8], 'px', { t: [0.75, 0.74, 0.72] });
    },
  },
  {
    nama: 'kontrakan',
    h: 4.4,
    u: [16.6, 7],
    f(g, o) {
      badan(g, 0, -0.4, 16, 5.6, 2.8, { ...o, muka: 'f7', rm: [0, 0, 1, 1] });
      pelana(g, 0, -0.4, 16, 5.6, 2.8, 4.4, { ...o, lis: 0, ob: 0.9 });
    },
  },
  {
    nama: 'kembar',
    h: 4.7,
    u: [9.6, 11],
    f(g, o) {
      badan(g, 0, 2.5, 9, 5, 2.8, o);
      badan(g, 0, -2.5, 9, 5, 2.8, { ...o, muka: 0 });
      pelana(g, 0, 2.5, 9, 5, 2.8, 4.5, { ...o, ob: 0.3 });
      pelana(g, 0, -2.5, 9, 5, 2.8, 4.7, { ...o, ob: 0.3, atap: o.atap2, lis: 0 });
    },
  },
  {
    nama: 'setengahDak',
    h: 4.7,
    u: [9.8, 9],
    f(g, o) {
      badan(g, -2.2, 0, 5, 8, 2.9, o);
      pelanaZ(g, -2.2, 0, 5, 8, 2.9, 4.7, o);
      badan(g, 2.7, 0.4, 4.6, 7.2, 3.5, { ...o, muka: 'f16', t: P1 });
      g.q([0.4, 3.5, -3.2], [5, 3.5, -3.2], [5, 3.5, 4], [0.4, 3.5, 4], o.dak);
      toren(g, 3.8, 3.5, -2, o.wt);
    },
  },
  {
    nama: 'gudangAsbes',
    h: 5,
    u: [12.4, 9.4],
    f(g, o) {
      badan(g, 0, 0, 11.6, 8.2, 3.2, { ...o, muka: 'dv', t: [0.92, 0.9, 0.86] });
      pelana(g, 0, 0, 11.6, 8.2, 3.2, 5, {
        ...o,
        atap: o.seng,
        atap2: o.seng,
        ta: o.ts,
        lis: [0.62, 0.61, 0.59],
      });
    },
  },
];
const pilih = (R, a) => a[Math.min(a.length - 1, (R() * a.length) | 0)];
// Pilihan bahan satu rumah dari bibitnya
function gaya(bibit) {
  const R = rng(bibit * 7919 + 13),
    r = R(),
    tua = R() < 0.36,
    ge = pilih(R, tua ? TUA : GENTENG),
    l = 0.86 + R() * 0.24,
    ta = [l * (0.98 + R() * 0.06), l, l * (0.96 + R() * 0.08)];
  let atap = ge;
  if (r > 0.95) atap = 'd0';
  else if (r > 0.92) atap = 'm0';
  else if (r > 0.72) atap = pilih(R, SENG);
  const wm = R();
  const lw = R(),
    lis = lw < 0.3 ? LIS : lw < 0.62 ? warnaAtap({ atap, ta }).map(x => x * 0.7) : 0;
  return {
    atap,
    lis,
    bubung: 0.82 + R() * 0.5,
    atap2: r > 0.72 ? atap : R() < 0.7 ? ge : pilih(R, GENTENG),
    ta,
    ta2: ta.map(x => x * 0.84),
    sisi: pilih(R, ['dn', 'dn', 'dn', 'dp', 'dn', 'dn', 'dv']),
    t: pilih(R, TEMBOK),
    muka: pilih(R, MUKA),
    muka2: pilih(R, ['f3', 'f11', 'f3', 'f7']),
    seng: wm < 0.12 ? 'w0' : wm < 0.2 ? 'w1' : pilih(R, SENG),
    ts: [1, 1, 1].map(() => 0.9 + l * 0.1),
    dak: pilih(R, ['w1', 'w2', 'z2', 'z7']),
    wt: pilih(R, TOREN),
  };
}
function rumah(tipe, bibit = 1, opsi = {}, g = new Geo()) {
  const T = typeof tipe === 'number' ? TIPE[tipe] : TIPE.find(t => t.nama === tipe);
  T.f(g, { ...gaya(bibit), ...opsi, d: 0 });
  return g;
}
// daftar: [x, y, z, putar, tipe, bibit]. Hasil satu Geo untuk semua rumah (satu gambar)
// tanah(x,z) opsional: menambah alas bayangan gelap yang mengikuti lereng di bawah tiap rumah (gang terlihat teduh seperti di video)
function kampung(
  daftar,
  g = new Geo(),
  { tanah, arahBayang = [-0.9, -0.7], angkat = 0.1, warna = [0.33, 0.31, 0.28] } = {},
) {
  for (const [x, y, z, r, t, b] of daftar) {
    if (tanah) {
      const [w, d] = TIPE[t].u,
        c = Math.cos(r),
        s = Math.sin(r),
        P = (p, q) => {
          const u = p * (w / 2 + 0.5),
            v = q * (d / 2 + 0.5),
            X = x + c * u - s * v + arahBayang[0],
            Z = z + s * u + c * v + arahBayang[1];
          return [X, tanah(X, Z) + angkat, Z];
        };
      g.tempat();
      g.q(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), 'px', { t: warna, n: [0, 1, 0] });
    }
    g.tempat(x, y, z, r);
    rumah(t, b, {}, g);
  }
  g.tempat();
  return g;
}
const PELUANG = [0.18, 0.08, 0.09, 0.04, 0.09, 0.06, 0.03, 0.17, 0.05, 0.09, 0.08, 0.04];
// Tata kampung rapat mengikuti petak miring. dalam(x,z) = boleh dibangun, tanah(x,z) = tinggi, arah = sudut baris (rad)
function sebar({
  x0,
  x1,
  z0,
  z1,
  dalam = () => true,
  tanah = () => 0,
  arah = 0,
  bibit = 5,
  isi = 0.93,
  jarak = [9.6, 9.2],
}) {
  const R = rng(bibit),
    L = [],
    c = Math.cos(arah),
    s = Math.sin(arah),
    cx = (x0 + x1) / 2,
    cz = (z0 + z1) / 2,
    D = Math.hypot(x1 - x0, z1 - z0) / 2;
  let baris = 0;
  for (let v = -D; v < D; baris++) {
    const gang = baris % 2 ? 1.6 : -0.6;
    let u = -D + R() * 6;
    while (u < D) {
      let k = R(),
        t = 0;
      while (t < 11 && (k -= PELUANG[t]) > 0) t++;
      let [w, d] = TIPE[t].u;
      const lk = Math.sin(u * 0.021 + bibit + v * 0.004),
        dl = 0.021 * 9 * Math.cos(u * 0.021 + bibit + v * 0.004);
      const seperempat = R() < 0.36 && Math.abs(w - d) < 2.6;
      const lebar = seperempat ? d : w,
        a = u + lebar / 2,
        b = v + lk * 9 + (R() - 0.5) * 2.4,
        x = cx + c * a - s * b,
        z = cz + s * a + c * b;
      u += lebar * (0.88 + R() * 0.12) + (R() < 0.07 ? 2.2 : 0);
      if (x < x0 || x > x1 || z < z0 || z > z1 || R() > isi || !dalam(x, z)) continue;
      const h = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => tanah(x + p * w * 0.4, z + q * d * 0.4)),
        y = Math.max(...h) * 0.6 + Math.min(...h) * 0.4;
      L.push([
        x,
        y,
        z,
        arah + Math.atan(dl) + (seperempat ? 1.5708 : 0) + (R() < 0.5 ? 3.14159 : 0) + (R() - 0.5) * 0.3,
        t,
        1 + ((R() * 99991) | 0),
      ]);
    }
    v += jarak[1] + gang * 0.8;
  }
  return L;
}
// ---------- pabrik (ukuran hasil pencocokan 4 kamera, lihat tata-letak.md) ----------
const ATAPB = [0.5, 0.68, 0.84],
  BIRU = [0.36, 0.55, 0.78],
  TERANG = [1, 1, 1],
  BAJA = [0.34, 0.35, 0.36],
  PUTIH = [0.9, 0.9, 0.87],
  BETON = [0.74, 0.73, 0.7];
// g.tanah(x, z) opsional (diisi dariPaket): tiap bagian duduk di tanahnya sendiri, tinggi lokal negatif diabaikan
function gabungTempat(g, [X, Y, Z, R = 0], [x, y, z, r = 0, sy = 1]) {
  const c = Math.cos(R),
    s = Math.sin(R),
    a = X + c * x - s * z,
    b = Z + s * x + c * z;
  g.tempat(a, g.tanah ? g.tanah(a, b) + Math.max(0, y) : Y + y, b, R + r, 1, sy, 1);
}

// ---------- rumah besar di samping pelataran beton ----------
// Titik 0 = tengah dinding depan (menghadap rel) di tanah. Badan utama x -4..10.3, sayap kiri x -10.3..-4
function rumahBesar(g = new Geo()) {
  const TR = [1.06, 0.98, 0.96],
    DB = { t: [0.88, 0.86, 0.79], k: 0.01385 },
    a = -4,
    b = 10.3,
    c = -10.3,
    D = 14.8,
    e = 2.8,
    r = 9.2,
    ew = 2.8,
    rw = 5.7,
    ob = 0.7,
    M = (r - e) / (D / 2),
    y = e - M * ob;
  g.q([a, e + 0.1, 0], [b, e + 0.1, 0], [b, 0, 0], [a, 0, 0], 'px', {
    t: DB.t,
    k: DB.k,
    gelap: 0.93,
    atas: 0.9,
    r: [0, 0, 0.375, 1],
  });
  for (const [s, w, h, y, m] of [
    [1.2, 1.3, 1.2, 0.95, 1],
    [3.4, 1.4, 2.15, 0.02, 3],
    [5.6, 1.3, 1.2, 0.95, 1],
    [7.7, 1.3, 1.2, 0.95, 1],
    [10, 2.5, 2.3, 0.02, 5],
    [12.7, 1.3, 1.2, 0.95, 2],
  ])
    g.buka(
      a,
      0,
      b,
      0,
      s,
      y,
      w,
      h,
      m,
      m === 5 ? [0.34, 0.44, 0.5] : m === 3 ? [0.42, 0.26, 0.16] : [0.36, 0.24, 0.16],
      { ambang: y > 0.1 ? [0.7, 0.68, 0.63] : 0 },
    );
  g.q([c, ew + 0.1, 0], [a, ew + 0.1, 0], [a, 0, 0], [c, 0, 0], 'px', { t: DB.t, k: DB.k, gelap: 0.93 });
  g.buka(c, 0, a, 0, 1.5, 0.95, 1.4, 1.2, 1, [0.36, 0.24, 0.16], { ambang: [0.7, 0.68, 0.63] });
  g.buka(c, 0, a, 0, 4.2, 0.02, 1, 2.1, 3, [0.42, 0.26, 0.16]);
  g.q([b, e, 0], [b, e, -D], [b, -1, -D], [b, -1, 0], 'px', {
    t: DB.t,
    k: DB.k,
    gelap: 0.8,
    r: [0, 0, 0.25, 1],
  });
  for (const s of [2.6, 6, 9.6, 12.6])
    g.buka(b, 0, b, -D, s, 0.95, 1.1, 1.2, s === 6 ? 2 : 1, [0.36, 0.24, 0.16], {
      ambang: [0.7, 0.68, 0.63],
    });
  g.buka(b, 0, b, -D, D / 2, 4.3, 1.5, 0.9, 4, DB.t);
  for (const s of [-1.9, 1.9]) g.buka(b, 0, b, -D, D / 2 + s, 3.4, 0.8, 0.5, 4, DB.t);
  {
    const q = { t: [0.6, 0.58, 0.53], k: 0.035, gelap: 0.6 };
    g.kotak((a + b) / 2, -1, -D / 2, b - a + 0.16, 1.22, D + 0.16, 'px', { ...q, muka: 'fbrlt' });
  }
  g.q([c, ew, -D], [c, ew, 0], [c, -1, 0], [c, -1, -D], 'px', { t: DB.t, k: DB.k, gelap: 0.8 });
  g.q([b, e, -D], [c, e, -D], [c, -1, -D], [b, -1, -D], 'px', { t: DB.t, k: DB.k, gelap: 0.8 });
  const T = 'px',
    R = [
      [0.5, 0],
      [1, 1],
      [0, 1],
    ],
    DK = { t: DB.t, k: DB.k };
  g.s3([b, r, -D / 2], [b, e, -D], [b, e, 0], T, R, { ...DK, my: [e - r, 0, 0, 0] });
  g.s3([a, r, -D / 2], [a, e, 0], [a, e, -D], T, R, { ...DK, my: [e - r, 0, 0, 0] });
  g.q([a, r, -D / 2], [b + 0.2, r, -D / 2], [b + 0.2, y, ob], [a, y, ob], 'g2', { t: TR });
  g.q([b + 0.2, r, -D / 2], [a, r, -D / 2], [a, y, -D - ob], [b + 0.2, y, -D - ob], 'g2', { t: TR });
  for (const s of [1, -1]) {
    const z = s > 0 ? ob : -D - ob,
      A = [a, y, z],
      B = [b + 0.2, y, z],
      lo = p => [p[0], p[1] - 0.14, p[2]],
      q = { t: [0.52, 0.3, 0.23], k: 0.57, uk: 1.5 };
    s > 0 ? g.q(A, B, lo(B), lo(A), 'px', q) : g.q(B, A, lo(A), lo(B), 'px', q);
    {
      const A = [a, r + 0.1, -D / 2],
        B = [b + 0.2, r + 0.1, -D / 2],
        E = [b + 0.2, r - 0.1, -D / 2 + s * 0.24],
        F = [a, r - 0.1, -D / 2 + s * 0.24];
      s > 0 ? g.tabrak(A, E, B, A, F, E) : g.tabrak(B, F, A, B, E, F); // bubungan tua: melendut di antara kuda-kuda dan tiap genteng kerpusnya duduk sedikit berbeda. Kisi tabrakan tetap memakai bentuk lurusnya
      g.kisi(
        18,
        1,
        (u, v) => {
          const i = Math.round(u * 18),
            q = 0.05 + 0.035 * Math.sin(u * 15.7 + 1) + 0.022 * Math.sin(i * 2.4) + 0.018 * Math.sin(i * 5.1);
          return [
            a + (b + 0.2 - a) * u,
            v ? r - 0.1 - q * 0.3 : r + 0.1 - q,
            -D / 2 + s * (v ? 0.24 + 0.02 * Math.sin(i * 3.3) : 0),
          ];
        },
        [0.58, 0.33, 0.25],
        0.63,
        1.5,
        { n: () => [0, 0.62, 0.78 * s], w: (u, v) => [u * 14.5, v * 0.3] },
      );
    }
  }
  const q = D / 4,
    m = (rw - ew) / q;
  for (const [z, s] of [
    [-q, 'g2'],
    [-3 * q, 'g2'],
  ]) {
    const f = z === -q ? ob : 0,
      h = z === -q ? 0 : ob;
    const lb = { k: 0.62, my: [-1, -1, 0, 0].map(v => v * Math.hypot(q, rw - ew)) };
    g.q(
      [c - 0.5, rw, z],
      [a, rw, z],
      [a, ew - m * f * 0.6, z + q + f],
      [c - 0.5, ew - m * f * 0.6, z + q + f],
      s,
      f ? {} : lb,
    );
    g.q(
      [a, rw, z],
      [c - 0.5, rw, z],
      [c - 0.5, ew - m * h * 0.6, z - q - h],
      [a, ew - m * h * 0.6, z - q - h],
      'g7',
      { t: [0.95, 0.9, 0.88], ...(h ? {} : lb) },
    );
    g.s3([c, rw, z], [c, ew, z + q], [c, ew, z - q], 'px', R, { ...DK, my: [ew - rw, 0, 0, 0] });
  }
  const W = [0.82, 0.8, 0.76];
  for (const s of [1, -1]) {
    const A = [a - 0.02, r + 0.05, -D / 2],
      B = [a - 0.02, y + 0.05, s > 0 ? ob : -D - ob],
      lo = p => [p[0], p[1] - 0.3, p[2]];
    s > 0 ? g.q(A, B, lo(B), lo(A), 'px', { t: W }) : g.q(B, A, lo(A), lo(B), 'px', { t: W });
  }
  return g;
}
// Pondok beratap genteng di pojok pelataran, dan warung seng di luar tembok
function pondok(g = new Geo()) {
  const o = {
    t: [1, 0.99, 0.96],
    atap: 'g17',
    atap2: 'g18',
    ta: [0.95, 1.02, 1.02],
    ta2: [0.84, 0.86, 0.85],
    sisi: 'dv',
    lis: 0,
  };
  badan(g, 0, 0, 4.4, 2.4, 2, { ...o, akar: -1 });
  pelana(g, 0, 0, 4.4, 2.4, 2, 3.1, { ...o, ob: 0.4 });
  return g;
}
function warungSeng(g = new Geo()) {
  badan(g, 0, 0, 7.6, 3.6, 2.2, { t: [0.98, 1, 1.02], muka: 'f9', akar: -1 });
  const T = [
    ['m0', -4.4, -2.7, 2.75, [1, 0.85, 0.75]],
    ['z5', -2.7, 2.6, 2.95, [1.1, 1.1, 1.1]],
    ['w0', 2.6, 4.2, 2.7, [1, 1, 1]],
  ];
  for (const [s, a, b, y, t] of T)
    g.q([a, y, -2.3], [b, y, -2.3], [b, y - 0.5, 1.2], [a, y - 0.5, 1.2], s, { t });
  g.q([-3, 2.38, 1.2], [4, 2.38, 1.2], [4, 2.05, 2.6], [-3, 2.05, 2.6], 'px', { t: [0.4, 0.58, 0.7] });
  g.q([-4.4, 2.42, 1.2], [-3, 2.42, 1.2], [-3, 2.1, 2.4], [-4.4, 2.1, 2.4], 'm0', { t: [1, 0.8, 0.7] });
  return g;
}
// Kios hijau, bangunan kecil dan kanopi seng di pinggir jalan raya. Titik 0 = tengah bangunan kecil
function kiosHijau(g = new Geo()) {
  const o = { t: [1, 1, 0.99], sisi: 'px', akar: -0.6 },
    H = [0.46, 0.6, 0.26];
  badan(g, 0, 0, 8.6, 4.6, 2.7, { ...o, muka: 'f9' });
  g.q([-4.5, 3.5, -2.6], [0, 3.5, -2.6], [0, 2.9, 2], [-4.5, 2.9, 2], 'g17', { t: [0.85, 0.8, 0.78] });
  g.q([0, 3.5, -2.6], [4.6, 3.5, -2.6], [4.6, 2.9, 2.7], [0, 2.9, 2.7], 'w0');
  g.q([-4.5, 2.9, 2], [0, 2.9, 2], [0, 2.7, 2.9], [-4.5, 2.7, 2.9], 'w0');
  g.kotak(-6.1, -0.5, -0.6, 3, 3.5, 4, 'px', { t: H, gelap: 0.75, muka: 'fblr' });
  g.q([-7.9, 3.4, -2.9], [-4.5, 3.4, -2.9], [-4.5, 3, 1.8], [-7.9, 3, 1.8], 'z8', { t: [1.1, 1.1, 1.1] });
  g.q([-7.9, 3.7, -2.9], [-7.9, 3.5, 2.2], [-7.9, 2.6, 2.2], [-7.9, 2.8, -2.9], 'px', { t: H });
  g.q([-7.9, 3.4, 1.8], [-4.5, 3.4, 1.8], [-4.5, 2.6, 2.3], [-7.9, 2.6, 2.3], 'px', { t: H });
  kanopi(g, 3.6, 2.2, 4.6, 7.6, 3, 2.6, 'z5', { t: [1.2, 1.22, 1.25], tiang: BAJA });
  return g;
}
// Gugus atap abu-abu rendah di kiri rumah besar. Titik 0 = pojok depan-kanan gugus
function atapAbu(g = new Geo(), pos = [0, 0, 0, 0]) {
  const B = (x, z, r, w, d, h, t, s, k = {}) => {
    gabungTempat(g, pos, [x, 0, z, r]);
    (g.kotakRumah ||= []).push([g.m[4], g.m[6], (pos[3] || 0) + r, w / 2 + 0.1, d / 2 + 0.1, t || h]);
    const o = {
      t: k.t || [0.94, 0.93, 0.9],
      sisi: 'dv',
      akar: -1,
      atap: s,
      atap2: k.s2 || s,
      ta: [k.l || 0.9, k.l || 0.9, k.l || 0.89],
      lis: 0,
      muka: k.muka,
    };
    if (k.y) {
      badan(g, 0, 0, w, d, h, { ...o, akar: 0, y: 0 });
      g.kotak(0, h, 0, w + 0.5, 0.14, d + 0.5, 'px', { t: [0.7, 0.7, 0.68], atasSel: s, muka: 'fbrlt' });
    } else {
      badan(g, 0, 0, w, d, h, o);
      pelana(g, 0, 0, w, d, h, t, { ...o, os: 0.3, ob: 0.4 });
    }
  };
  B(-3.4, -5.4, 1.5708, 10.4, 6.6, 2.7, 4.1, 'z1', { s2: 'z0' });
  B(-10.6, -5, 1.45, 10, 7.4, 2.7, 3.8, 'z4', { s2: 'z6' });
  B(-19.4, -4.4, 1.35, 9.4, 8.2, 2.6, 3.9, 'z0', { s2: 'z4' });
  B(-13.2, -10.6, 0, 4.2, 4, 4.6, 0, 'z3', { y: 1, t: [0.86, 0.82, 0.7] });
  B(-9, -17, 0.06, 13, 6.4, 2.9, 4.3, 'z6', { s2: 'z7', l: 0.95 });
  B(-28.6, -4.6, 1.5, 10.6, 8.4, 2.5, 3.7, 'z2', { t: [0.78, 0.77, 0.73] });
  B(-6.4, -11.4, 0, 9, 4.6, 2.5, 3.4, 'z3', { t: [0.8, 0.78, 0.74] });
  B(-24, -10.4, 0.05, 8.4, 5, 2.4, 3.3, 'z6', { t: [0.7, 0.69, 0.66] });
  B(-41, -7, 1.45, 9, 8, 2.5, 3.6, 'w0', { s2: 'z7' });
  B(-41, -16.4, 0.1, 11, 6.4, 2.7, 4.2, 'g7', { s2: 'g16' });
  B(-22.6, -15.4, 0.9, 7.4, 6, 2.6, 4.4, 'g7', { s2: 'g6' });
  B(-32.6, -14.6, 0, 9, 7, 2.8, 4, 'w0', { s2: 'z7' });
  B(-18, -23.6, 0, 7, 5, 4.6, 0, 'z2', { y: 1 });
  g.tempat();
  return g;
}

export {
  rng,
  pilih,
  TIPE,
  gaya,
  rumah,
  kampung,
  sebar,
  rumahBesar,
  pondok,
  warungSeng,
  kiosHijau,
  atapAbu,
  BAJA,
  PUTIH,
  ATAPB,
  badan,
  pelana,
  pelanaZ,
  toren,
  gabungTempat,
  dindingnya,
  bubung,
  limas,
  kanopi,
  LIS,
  BETON,
};
