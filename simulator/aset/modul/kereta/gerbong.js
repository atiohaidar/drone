// Bentuk gerbong.
import { jarak, Bangun } from './geo.js';

const TA = [2048, 2048],
  TL = [2048, 2048],
  BARIS = { gelombang: 0, oranye: 1, pano: 2, daya: 3, lux: 4, ekonomi: 5 },
  KIT = { gelombang: 1, oranye: 1, ekonomi: 2, lux: 2, daya: 3, pano: 4 },
  CAT = { merah: 0, oranye: 1, hitam: 2 };
// kotak atlas [x, y, lebar, tinggi] dalam piksel
const G = {
  sisi: [24, 6, 2000, 226],
  atapPano: [24, 1434, 2000, 120],
  atapBaja: [24, 1566, 2000, 128],
  rangka: [6, 1706, 1200, 60],
  bogi: [1220, 1706, 330, 60],
  kecil: [6, 1776, 190, 150],
  besar: [206, 1776, 370, 150],
  baru: [586, 1776, 250, 150],
  panel: [846, 1776, 170, 150],
  acPano: [1026, 1776, 210, 150],
  palka: [1246, 1776, 120, 100],
  cendawan: [1376, 1776, 64, 100],
  ujung: [1450, 1776, 220, 210],
  sisiAC: [6, 1938, 500, 40],
  polos: [540, 1938, 60, 40],
  abu: [620, 1938, 60, 40],
  sisiKecil: [700, 1938, 300, 40],
  besi: [1020, 1938, 60, 40],
  sisiBaru: [1100, 1938, 300, 40],
};

function geoGerbong() {
  const g = new Bangun(TA),
    H = 10.23,
    PJ = 2 * H;
  // dinding: gambar yang sama di kedua sisi, diputar 180 derajat supaya tulisan tidak terbalik
  g.g = 1;
  g.s = 0.55;
  for (const s of [-1, 1]) {
    const X = u => (s < 0 ? H - PJ * u : -H + PJ * u),
      V = y => (3.08 - y) / 2.28,
      bag = [
        [1.47, 0.8],
        [1.495, 1.15],
        [1.495, 2.3],
        [1.468, 3.08],
      ];
    for (let k = 0; k < 3; k++) {
      const [z0, y0] = bag[k],
        [z1, y1] = bag[k + 1];
      g.q(
        [
          [X(0), y0, s * z0],
          [X(1), y0, s * z0],
          [X(1), y1, s * z1],
          [X(0), y1, s * z1],
        ],
        [0, (z0 - z1) / (y1 - y0), s],
        G.sisi,
        [
          [0, V(y0)],
          [1, V(y0)],
          [1, V(y1)],
          [0, V(y1)],
        ],
      );
    }
  }
  g.g = 0;
  // atap baja (kelompok 5) dan atap panoramik (kelompok 4)
  const atap = (P, R, T, xs, turun) => {
    let l = [0];
    for (let k = 1; k < P.length; k++) l.push(l[k - 1] + jarak(P[k], P[k - 1]));
    const tot = l[l.length - 1],
      y0 = P[P.length - 1][1];
    for (const s of [-1, 1])
      for (let k = 0; k < P.length - 1; k++)
        for (let j = 0; j < xs.length - 1; j++) {
          const t = (e, x) => [
              x,
              y0 + (e[1] - y0) * turun(x),
              s * e[0] * (turun(x) < 1 ? 1 - (1 - turun(x)) * 0.06 : 1),
            ],
            a = P[k],
            b = P[k + 1],
            n = q => {
              const c = P[Math.max(0, q - 1)],
                d = P[Math.min(P.length - 1, q + 1)];
              return T ? [0, d[0] - c[0], s * (c[1] - d[1])] : null;
            };
          const N = T ? [n(k + 1), n(k + 1), n(k), n(k)] : [0, b[0] - a[0], s * (a[1] - b[1])],
            x0 = xs[j],
            x1 = xs[j + 1],
            u = x => (s < 0 ? (H - x) / PJ : (x + H) / PJ);
          const e = turun(x0) !== turun(x1) ? (turun(x0) < turun(x1) ? -0.5 : 0.5) : 0,
            M = T ? N : [N[0] + e, N[1], N[2]];
          g.q([t(b, x0), t(b, x1), t(a, x1), t(a, x0)], M, R, [
            [u(x0), l[k + 1] / tot],
            [u(x1), l[k + 1] / tot],
            [u(x1), l[k] / tot],
            [u(x0), l[k] / tot],
          ]);
        }
  };
  g.s = 0.5;
  g.k = 5;
  atap(
    [
      [0, 3.6],
      [0.45, 3.575],
      [0.85, 3.49],
      [1.15, 3.37],
      [1.38, 3.2],
      [1.468, 3.08],
    ],
    G.atapBaja,
    true,
    [-H, H],
    () => 1,
  );
  for (const s of [-1, 1])
    g.kotak(
      0,
      3.09,
      s * 1.485,
      PJ,
      0.05,
      0.07,
      [G.atapBaja[0], G.atapBaja[1] + 114, 2000, 6],
      s < 0 ? 'zY' : 'ZY',
    );
  g.s = 0.35;
  g.k = 4;
  atap(
    [
      [0, 3.62],
      [0.92, 3.5],
      [1.468, 2.88],
    ],
    [G.atapPano[0], G.atapPano[1], 2000, 120],
    false,
    [-H, -9.67, 9.67, H],
    x => (Math.abs(x) > 10 ? 0.5 : 1),
  );
  // ujung + sambungan
  g.s = 0.1;
  for (const s of [-1, 1])
    for (const [k, prof] of [
      [
        5,
        [
          [1.47, 0.8],
          [1.495, 2.3],
          [1.468, 3.08],
          [1.15, 3.37],
          [0.45, 3.575],
        ],
      ],
      [
        4,
        [
          [1.47, 0.6],
          [1.495, 2.1],
          [1.468, 2.88],
          [0.9, 3.2],
          [0.3, 3.25],
        ],
      ],
    ]) {
      g.k = k;
      const P = prof.concat(
          prof
            .slice()
            .reverse()
            .map(([z, y]) => [-z, y]),
        ),
        R = k === 4 ? [G.ujung[0] + 230, ...G.ujung.slice(1)] : G.ujung,
        w = P.map(([z, y]) =>
          g.v([s * H, y, z], [s, 0, 0], [R[0] + (0.5 + z / 3) * R[2], R[1] + ((3.65 - y) / 2.85) * R[3]]),
        );
      for (let j = 1; j < w.length - 1; j++) g.i.push(w[0], w[j], w[j + 1]);
    }
  g.k = 0;
  g.s = 0;
  for (const s of [-1, 1]) {
    g.kotak(s * 10.345, 1.95, 0, 0.25, 2.15, 1.15, G.polos, 'YzZ');
    g.kotak(s * 10.3, 0.78, 0, 0.4, 0.2, 0.3, G.polos, 'YzZ');
    for (const z of [-0.95, 0.95]) g.kotak(s * 10.31, 0.95, z, 0.16, 0.16, 0.16, G.polos, 'YzZxX');
  }
  // perlengkapan atap
  g.s = 0.3;
  const y = 3.42,
    S = G.sisiAC,
    bayang = G.polos;
  const kaki = (x, w, d) => g.kotak(x, 3.46, 0, w - 0.12, 0.22, d - 0.1, bayang, 'xXzZ');
  g.k = 1;
  for (const s of [-1, 1]) {
    kaki(s * 8.4, 2.2, 1.9);
    g.peti(s * 8.4, 2.2, 3.46, 3.76, 2.1, G.kecil, G.sisiKecil, 0.28, s < 0, 0, G.abu, 0.1);
  }
  kaki(0, 4.4, 1.9);
  g.peti(0, 4.4, 3.46, 3.86, 2.08, G.besar, G.sisiBaru, 0.2, false, 0, G.polos, 0.06);
  g.k = 2;
  for (const s of [-1, 1]) {
    kaki(s * 7.4, 2.9, 1.9);
    g.peti(s * 7.4, 2.9, 3.44, 3.84, 2.0, G.baru, G.sisiBaru, 0.16, s < 0, 0, G.polos, 0.05);
    kaki(s * 1.06, 2, 1.8);
    g.peti(s * 1.06, 2, 3.52, 3.76, 1.9, G.panel, G.panel, 0.05);
  }
  g.k = 3;
  for (const [x, b] of [
    [3.85, 0],
    [-6.6, 1],
  ]) {
    kaki(x, 2.8, 1.9);
    g.peti(x, 2.8, 3.42, 3.78, 2.0, G.baru, G.sisiBaru, 0.16, b, 0, G.polos, 0.05);
  }
  g.kotak(-0.2, 3.55, 0, 3.75, 0.1, 2, [G.cendawan[0] + 10, G.cendawan[1] + 14, 40, 70], 'xXYzZ');
  for (const x of [1.15, 0.25, -0.65, -1.55]) {
    g.peti(x, 0.8, 3.6, 3.76, 1.5, G.cendawan, G.cendawan, 0.16, false, 0, G.abu, 0.14);
  }
  g.peti(-3.35, 1.8, 3.48, 3.66, 1.9, G.palka, G.palka, 0.1);
  g.k = 4;
  for (const s of [-1, 1]) {
    // tudung AC panoramik mengikuti lengkung atap
    const P = [
        [1.24, 3.14],
        [1.16, 3.33],
        [0.86, 3.63],
        [0.45, 3.71],
        [0, 3.73],
      ],
      a = s * 7.93 - 1.2,
      b = a + 2.4,
      R = G.acPano,
      U = x => (s > 0 ? (b - x) / 2.4 : (x - a) / 2.4);
    for (const t of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const [z0, y0] = P[k],
          [z1, y1] = P[k + 1];
        g.q(
          [
            [a, y0, t * z0],
            [b, y0, t * z0],
            [b - 0.06, y1, t * z1],
            [a + 0.06, y1, t * z1],
          ],
          [0, z0 - z1, t * (y1 - y0)],
          R,
          [
            [U(a), 0.5 + (t * z0) / 2.5],
            [U(b), 0.5 + (t * z0) / 2.5],
            [U(b), 0.5 + (t * z1) / 2.5],
            [U(a), 0.5 + (t * z1) / 2.5],
          ],
        );
      }
    for (const [x, d] of [
      [a, -1],
      [b, 1],
    ])
      for (const t of [-1, 1])
        for (let k = 0; k < 4; k++) {
          const [z0, y0] = P[k],
            [z1, y1] = P[k + 1],
            e = q => x - d * (q ? 0.06 : 0);
          g.q(
            [
              [e(k), y0, t * z0],
              [e(k), y0 - 0.22, t * z0 * 0.98],
              [e(k + 1), y1 - 0.22, t * z1 * 0.98],
              [e(k + 1), y1, t * z1],
            ],
            [d, 0.2, 0],
            S,
          );
        }
  }
  // kolong: alat, bogi, roda
  g.k = 0;
  g.s = 0;
  g.kotak(0, 0.6, 0, 9.6, 0.5, 1.9, G.rangka, 'zZxX');
  for (const [x, w, y, h, d, u] of [
    [-3.9, 1.5, 0.56, 0.56, 2.5, 10],
    [-1.75, 2.0, 0.52, 0.5, 2.56, 220],
    [0.35, 1.2, 0.58, 0.5, 2.46, 480],
    [2.1, 1.5, 0.5, 0.56, 2.56, 640],
    [3.95, 1.1, 0.56, 0.46, 2.5, 860],
  ])
    g.kotak(x, y, 0, w, h, d, [G.rangka[0] + u, G.rangka[1] + 8, w * 85, 46], 'zZxXy');
  g.kotak(0, 0.74, 0, 19.6, 0.16, 2.5, G.polos, 'zZxXy');
  for (const s of [-1, 1]) {
    g.kotak(s * 7, 0.5, 0, 2.4, 0.34, 1.1, G.polos, 'xXy');
    for (const z of [-0.94, 0.94]) {
      g.kotak(s * 7, 0.6, z, 2.75, 0.17, 0.14, G.besi, 'zZyYxX');
      for (const a of [-1.1, 1.1]) g.kotak(s * 7 + a, 0.42, z, 0.3, 0.3, 0.2, G.besi, 'zZxXy');
      for (const a of [-0.34, 0.34])
        g.kotak(s * 7 + a, 0.6, z * 1.05, 0.24, 0.36, 0.22, [G.bogi[0] + 152, G.bogi[1] + 10, 8, 22], 'zZxX');
    }
    for (const a of [-1.1, 1.1])
      for (const z of [-1, 1])
        g.roda(s * 7 + a, 0.39, z * 0.6, 0.39, z, [G.bogi[0] + 26, G.bogi[1] + 3, 80, 56], 12);
  }
  return g;
}

export { TL, TA, BARIS, KIT, CAT, G, geoGerbong };
