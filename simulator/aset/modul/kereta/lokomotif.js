// Bentuk lokomotif CC 206.
import { TL } from './gerbong.js';
import { jarak, Bangun } from './geo.js';

const L = {
  kap: [2, 1.5, 2016, 333],
  kab: [2, 1009.5, 324, 333],
  muka: [0, 1345.5, 522, 333],
  atapkab: [993, 1013, 234, 254],
  pintu: [1236, 1009.5, 90, 333],
  merah: [1335, 1013, 434, 162],
  bajak: [1335, 1187, 294, 84],
  tangki: [1643, 1187, 386, 110],
  roda: [1781, 1043, 124, 124],
  atap: [2, 1682, 2016, 200],
  ambang: [2, 1886, 2016, 44],
  bogi: [1575, 1349, 224, 154],
  karat: [1809, 1349, 230, 154],
  oli: [1575, 1513, 224, 74],
  baja: [1809, 1513, 110, 74],
  cokelat: [1929, 1513, 110, 74],
  hitam: [1575, 1597, 144, 74],
  kolong: [1729, 1597, 94, 74],
  abu: [1833, 1597, 94, 74],
  putih: [1937, 1597, 102, 74],
  pegas: [3, 1937, 104, 104],
  jaring: [117, 1937, 144, 104],
  selang: [271, 1937, 104, 104],
  merahtua: [385, 1937, 104, 104],
  karet: [499, 1937, 74, 104],
  sorot: [585, 1937, 50, 50],
  kuning: [645, 1937, 50, 50],
  hijau: [705, 1937, 50, 50],
  lmerah: [765, 1937, 50, 50],
  tutup: [825, 1937, 50, 50],
  baja2: [993, 1937, 224, 104],
}; // sama dengan keluaran buat_atlas.py
for (const k of [
  'bogi',
  'karat',
  'oli',
  'baja',
  'baja2',
  'cokelat',
  'hitam',
  'abu',
  'selang',
  'karet',
  'merahtua',
])
  L[k].logam = 1; // petak bahan: potongannya mengikuti ukuran bidang supaya bercaknya tidak tertarik

// Lokomotif CC 206. Ukuran diukur dari foto acuan lewat kamera yang dicocokkan (lihat SAMBUNG.md): x = sepanjang badan, y = di atas kepala rel, z = ke samping.
function geoLok() {
  const g = new Bangun(TL),
    XK = 5.58,
    set = (k, g0, s, a = 1) => {
      g.k = k;
      g.g = g0;
      g.s = s;
      g.a = a;
    };
  const ukap = x => (5.6 - x) / 11.2,
    vkap = y => (3.3 - y) / 1.85,
    S2 = [-1, 1],
    pusat = (R, f = 0.5) => [R[0] + R[2] * f, R[1] + R[3] * 0.5, 1, 1];
  const muka4 = (P, N, R, uv) => g.q(P, N, R, uv); // urutan titik: bawah kiri, bawah kanan, atas kanan, atas kiri
  // tabung: poros x|y|z, n sisi, tutup di ujung d (-1, 0, 1, 2 = dua-duanya)
  const tabung = (c, r, l, poros, R, n = 8, tutup = 2, RT = R, r2 = r) => {
    const k = 'xyz'.indexOf(poros),
      a = (k + 1) % 3,
      b = (k + 2) % 3,
      T = (t, d, q) => {
        const p = [...c];
        p[k] += (d * l) / 2;
        p[a] += Math.cos(t) * q;
        p[b] += Math.sin(t) * q;
        return p;
      },
      M = t => {
        const m = [0, 0, 0];
        m[a] = Math.cos(t);
        m[b] = Math.sin(t);
        return m;
      };
    for (let j = 0; j < n; j++) {
      const t = (j / n) * 6.28318,
        u = ((j + 1) / n) * 6.28318;
      g.q([T(t, -1, r), T(u, -1, r), T(u, 1, r2), T(t, 1, r2)], [M(t), M(u), M(u), M(t)], R, [
        [j / n, 1],
        [(j + 1) / n, 1],
        [(j + 1) / n, 0],
        [j / n, 0],
      ]);
    }
    for (const d of [-1, 1])
      if (tutup === 2 || tutup === d) {
        const N = [0, 0, 0];
        N[k] = d;
        const q = d > 0 ? r2 : r,
          o = g.v(T(0, d, 0), N, [RT[0] + 0.5 * RT[2], RT[1] + 0.5 * RT[3]]),
          w = [];
        for (let j = 0; j <= n; j++) {
          const t = (j / n) * 6.28318;
          w.push(
            g.v(T(t, d, q), N, [
              RT[0] + (0.5 + 0.48 * Math.cos(t)) * RT[2],
              RT[1] + (0.5 - 0.48 * Math.sin(t)) * RT[3],
            ]),
          );
        }
        for (let j = 0; j < n; j++) g.i.push(o, w[j], w[j + 1]);
      }
  };
  const pipa = (P, t, R, N) => g.pipa(P, t, R, N),
    kotak = (...a) => g.kotak(...a);

  // ---- ruang mesin: [x depan, x belakang, penampang [z,y]...] ----
  const PA = [
      [0.98, 1.47],
      [0.98, 3.2],
      [0.955, 3.31],
      [0.87, 3.42],
      [0.72, 3.51],
      [0.45, 3.58],
      [0, 3.62],
    ],
    PL = [
      [0.98, 1.47],
      [0.98, 3.2],
      [0.94, 3.3],
      [0.82, 3.39],
      [0.62, 3.45],
      [0.35, 3.485],
      [0, 3.5],
    ],
    PG = [
      [1.03, 2.55],
      [1.03, 3.2],
      [1.0, 3.33],
      [0.9, 3.42],
      [0.65, 3.48],
      [0.35, 3.505],
      [0, 3.52],
    ],
    PR = [
      [1.0, 1.47],
      [1.0, 3.2],
      [1.0, 3.29],
      [0.66, 3.62],
      [0.64, 3.66],
      [0.3, 3.665],
      [0, 3.665],
    ];
  const ruas = [
    [XK, 4.65, PL],
    [4.65, 3.47, PG],
    [
      4.65,
      3.47,
      [
        [0.98, 1.47],
        [0.98, 2.55],
      ],
    ],
    [3.47, 3.36, PL],
    [3.36, -1.63, PA],
    [-1.63, -2.62, PL],
    [-2.62, -5.08, PR],
    [-5.08, -XK, PL],
  ];
  for (const [a, b, P] of ruas)
    for (const s of S2) {
      let l = [0];
      for (let k = 1; k < P.length; k++) l.push(l[k - 1] + jarak(P[k], P[k - 1]));
      const n0 = P.map((p, k) => {
          const q = P[Math.max(1, k - 1)] || p,
            r = P[Math.min(P.length - 1, k + 1)];
          return [0, Math.max(q[0] - r[0], 0), s * Math.max(r[1] - q[1], 0.02)];
        }),
        rata = P === PR;
      for (let k = 0; k < P.length - 1; k++) {
        const [z0, y0] = P[k],
          [z1, y1] = P[k + 1],
          n = [0, z0 - z1, s * (y1 - y0)],
          sisi = k === 0;
        // sisi kanan memakai gambar yang sama; ruas x .70 .. -.42 dibalik supaya tulisan emas livery hitam terbaca
        const potong =
          sisi && s > 0 && a > 0.7 && b < -0.42
            ? [
                [a, 0.7, 0],
                [0.7, -0.42, 1],
                [-0.42, b, 0],
              ]
            : [[a, b, 0]];
        for (const [p, q, balik] of potong) {
          if (sisi) {
            set(0, 1, 0.3, 1);
            const u = balik ? [ukap(q), ukap(p)] : [ukap(p), ukap(q)];
            g.q(
              [
                [p, y0, s * z0],
                [q, y0, s * z0],
                [q, y1, s * z1],
                [p, y1, s * z1],
              ],
              n,
              L.kap,
              [
                [u[0], vkap(y0)],
                [u[1], vkap(y0)],
                [u[1], vkap(y1)],
                [u[0], vkap(y1)],
              ],
            );
          } else {
            set(0, 4, 0.16);
            const v = z => 0.5 + (s * z) / 2.06,
              v0 = v(z0 + (y1 < 3.5 ? 0 : 0)),
              v1 = v(z1),
              N =
                rata || k === 0
                  ? n
                  : [
                      n0[k],
                      n0[k],
                      k === P.length - 2 ? [0, 1, 0] : n0[k + 1],
                      k === P.length - 2 ? [0, 1, 0] : n0[k + 1],
                    ];
            g.q(
              [
                [p, y0, s * z0],
                [q, y0, s * z0],
                [q, y1, s * z1],
                [p, y1, s * z1],
              ],
              N,
              L.atap,
              [
                [ukap(p), v0],
                [ukap(q), v0],
                [ukap(q), v1],
                [ukap(p), v1],
              ],
            );
          }
        }
      }
      if (P.length > 2) {
        set(0, 0, 0.02, 0.8);
        for (const [x, d] of [
          [a, 1],
          [b, -1],
        ]) {
          const w = P.slice(1)
            .map(([z, y]) => g.v([x, y, s * z], [d, 0, 0], pusat(L.hitam)))
            .concat(g.v([x, 3.18, 0], [d, 0, 0], pusat(L.hitam)));
          for (let j = 0; j < w.length - 2; j++) g.i.push(w[w.length - 1], w[j], w[j + 1]);
        }
      }
    }
  for (const s of S2) {
    set(0, 1, 0.2, 0.6);
    g.q(
      [
        [4.65, 2.55, s * 0.98],
        [3.47, 2.55, s * 0.98],
        [3.47, 2.55, s * 1.03],
        [4.65, 2.55, s * 1.03],
      ],
      [0, -1, 0],
      pusat([L.kap[0] + 900, L.kap[1] + 40, 60, 60]),
    );
    for (const [x, d] of [
      [4.65, 1],
      [3.47, -1],
    ])
      g.q(
        [
          [x, 2.55, s * 0.98],
          [x, 2.55, s * 1.03],
          [x, 3.25, s * 1.03],
          [x, 3.25, s * 0.98],
        ],
        [d, 0, 0],
        pusat([L.kap[0] + 900, L.kap[1] + 40, 60, 60]),
      );
  }
  // pita sambungan atap, tutup knalpot, klakson terompet, pegangan angkat, engsel pintu yang menonjol
  set(0, 0, 0.1);
  kotak(-1.35, 3.64, 0, 0.62, 0.1, 0.42, L.kolong, 'xXYzZ');
  kotak(2.45, 3.62, 0, 0.9, 0.05, 0.7, L.abu, 'xXYzZ');
  kotak(0.72, 3.615, 0, 0.4, 0.05, 0.5, L.abu, 'xXYzZ');
  set(0, 0, 0.35);
  for (const [z, l, r] of [
    [-0.42, 0.36, 0.072],
    [-0.22, 0.26, 0.062],
  ]) {
    tabung([3.68 + l / 2, 3.625, z], 0.017, l, 'x', L.karet, 7, -1, L.karet, 0.024);
    tabung([3.68 + l + 0.04, 3.625, z], 0.026, 0.08, 'x', L.karet, 10, 1, L.kolong, r);
    tabung([3.65, 3.625, z], 0.04, 0.07, 'x', L.karet, 7, 2);
    kotak(3.68, 3.55, z, 0.05, 0.14, 0.05, L.karet, 'xXzZ');
  }
  tabung([3.55, 3.625, -0.42], 0.052, 0.05, 'x', L.karet, 9, 2);
  pipa(
    [
      [-0.68, 3.59, -0.4],
      [-0.68, 3.725, -0.4],
      [-1.06, 3.71, -0.4],
      [-1.06, 3.58, -0.4],
    ],
    0.013,
    L.karet,
  );
  for (const s of S2) {
    set(0, 0, 0.2, 0.9);
    for (const x of [2.45, 1.58, 1.12, 0.235, -0.73, -1.62])
      for (const y of [3.02, 2.35, 1.66])
        kotak(
          x,
          y,
          s * 0.985,
          0.05,
          0.1,
          0.03,
          x > -1.6 && y > 2.4 ? L.putih : L.karat,
          'xXYyzZ'.replace(s < 0 ? 'Z' : 'z', ''),
        );
  }

  // ---- kabin, e = 1 depan, -1 belakang ----
  // cincin muka [y, [x,z] x4]: hidung hampir tegak, sudut dipotong miring, kaca condong ke belakang dan sedikit membentuk V
  const CI = [
    [1.46, [7.37, 0], [7.37, 0.77], [7.265, 1.371]],
    [2.27, [7.37, 0], [7.37, 0.77], [7.265, 1.371]],
    [2.49, [7.37, 0], [7.37, 0.77], [7.13, 1.371]],
    [2.555, [7.22, 0], [7.115, 0.77], [7.04, 1.355]],
    [3.2, [7.055, 0], [6.97, 0.75], [6.925, 1.225]],
  ];
  const vm = y => (3.3 - y) / 1.85;
  for (const e of [1, -1]) {
    const X = x => e * x,
      um = z => 0.5 - (e * z) / 2.9;
    for (const s of S2) {
      for (let b = 0; b < 4; b++) {
        const A = CI[b],
          B = CI[b + 1],
          bibir = b === 2;
        for (let k = 1; k < 3; k++) {
          const P = [A[k], A[k + 1], B[k + 1], B[k]],
            Y = [A[0], A[0], B[0], B[0]],
            p = P.map(([x, z], i) => [X(x), Y[i], s * z]);
          const dx = A[k][0] - A[k + 1][0],
            dz = A[k + 1][1] - A[k][1],
            naik = (A[k][0] - B[k][0] + (A[k + 1][0] - B[k + 1][0])) / 2 / (B[0] - A[0]),
            N = [e * dz, naik * dz, s * dx];
          set(0, 3, b === 3 ? 0.95 : 0.3, 1);
          muka4(
            p,
            N,
            bibir ? [L.muka[0] + 60, L.muka[1] + vm(2.6) * L.muka[3], 40, 2] : L.muka,
            bibir ? undefined : p.map(q => [um(q[2]), vm(q[1])]),
          );
        }
      }
      // bibir putih menonjol di bawah kaca: bidang atas, muka, dan bawah yang teduh
      for (const [[xa, za], [xb, zb]] of [
        [
          [7.4, 0],
          [7.4, 0.785],
        ],
        [
          [7.4, 0.785],
          [7.15, 1.4],
        ],
        [
          [7.15, 1.4],
          [6.98, 1.4],
        ],
      ]) {
        const R = [L.muka[0] + 230, L.muka[1] + 122, 50, 4],
          n = [e * (zb - za), 0, s * (xa - xb)];
        set(0, 3, 0.3);
        g.q(
          [
            [X(xa), 2.495, s * za],
            [X(xb), 2.495, s * zb],
            [X(xb), 2.54, s * zb],
            [X(xa), 2.54, s * za],
          ],
          n,
          R,
        );
        g.q(
          [
            [X(xa), 2.54, s * za],
            [X(xb), 2.54, s * zb],
            [X(xb - 0.2), 2.558, s * zb * 0.96],
            [X(xa - 0.2), 2.558, s * za * 0.96],
          ],
          [0, 1, 0],
          R,
        );
        g.a = 0.45;
        g.q(
          [
            [X(xa), 2.495, s * za],
            [X(xb), 2.495, s * zb],
            [X(xb - 0.06), 2.485, s * zb * 0.96],
            [X(xa - 0.06), 2.485, s * za * 0.96],
          ],
          [0, -1, 0],
          R,
        );
      }
      // sisi: bagian bawah tegak (logo selalu terbaca), bagian atas condong ke dalam (jendela dicerminkan di sisi kanan)
      const kiri = e > 0 === s < 0,
        uk = x => (7.3 - x) / 1.8,
        ub = x => (kiri ? uk(x) : uk(12.71 - x)),
        n = [0, 0, s];
      set(0, 2, 0.3);
      {
        const w = [
          [7.265, 1.46],
          [7.265, 2.27],
          [7.1, 2.555],
          [XK, 2.555],
          [XK, 1.46],
        ].map(([x, y]) =>
          g.v([X(x), y, s * 1.371], n, [L.kab[0] + ub(x) * L.kab[2], L.kab[1] + vm(y) * L.kab[3]]),
        );
        for (let j = 1; j < 4; j++) g.i.push(w[0], w[j], w[j + 1]);
      }
      g.s = 0.95;
      muka4(
        [
          [X(7.1), 2.555, s * 1.371],
          [X(XK), 2.555, s * 1.371],
          [X(XK), 3.2, s * 1.225],
          [X(6.925), 3.2, s * 1.225],
        ],
        [0, 0.22, s],
        L.kab,
        [
          [uk(7.04), vm(2.555)],
          [uk(XK), vm(2.555)],
          [uk(XK), vm(3.2)],
          [uk(6.925), vm(3.2)],
        ],
      );
      set(0, 3, 0.3);
      g.i.push(
        g.v([X(7.04), 2.555, s * 1.355], [e, 0.2, s], pusat([L.muka[0] + 8, L.muka[1] + 100, 10, 10])),
        g.v([X(7.1), 2.555, s * 1.371], [e, 0.2, s], pusat([L.muka[0] + 8, L.muka[1] + 100, 10, 10])),
        g.v([X(6.925), 3.2, s * 1.225], [e, 0.2, s], pusat([L.muka[0] + 8, L.muka[1] + 100, 10, 10])),
      );
      // jendela geser: rangka dan ambang menonjol
      set(0, 2, 0.2, 1);
      {
        const zz = y => s * (1.371 - (y - 2.555) * 0.2264 + 0.012);
        pipa(
          [
            [X(6.75), 2.665, zz(2.665)],
            [X(5.76), 2.665, zz(2.665)],
          ],
          0.02,
          L.abu,
        );
        pipa(
          [
            [X(6.92), 3.15, zz(3.15)],
            [X(5.62), 3.15, zz(3.15)],
          ],
          0.016,
          L.abu,
        );
      }
      // atap abu: lereng samping dan muka, bidang atas
      const AT = [
          [6.925, 3.2, 1.225],
          [6.8, 3.36, 1.1],
          [6.7, 3.5, 0.8],
        ],
        ua = x => (7.1 - x) / 1.6,
        va = z => 0.5 + (s * z) / 2.6;
      set(0, 4, 0.16);
      for (let k = 0; k < 2; k++) {
        const [x0, y0, z0] = AT[k],
          [x1, y1, z1] = AT[k + 1],
          nn = [0, z0 - z1, s * (y1 - y0)],
          nf = [e * (y1 - y0), x0 - x1 + 0.1, 0];
        g.q(
          [
            [X(x0), y0, s * z0],
            [X(XK), y0, s * z0],
            [X(XK), y1, s * z1],
            [X(x1), y1, s * z1],
          ],
          nn,
          L.atapkab,
          [
            [ua(x0), va(z0)],
            [ua(XK), va(z0)],
            [ua(XK), va(z1)],
            [ua(x1), va(z1)],
          ],
        );
        const m = k ? 0 : 0.13;
        g.q(
          [
            [X(x0 + m), y0, 0],
            [X(x0), y0, s * z0],
            [X(x1), y1, s * z1],
            [X(x1 + (k ? 0 : 0.03)), y1, 0],
          ],
          nf,
          L.atapkab,
          [
            [ua(x0 + m), 0.5],
            [ua(x0), va(z0)],
            [ua(x1), va(z1)],
            [ua(x1), 0.5],
          ],
        );
      }
      g.q(
        [
          [X(6.7), 3.5, 0],
          [X(6.7), 3.5, s * 0.8],
          [X(XK), 3.52, s * 0.8],
          [X(XK), 3.54, 0],
        ],
        [0, 1, 0],
        L.atapkab,
        [
          [ua(6.7), 0.5],
          [ua(6.7), va(0.8)],
          [ua(XK), va(0.8)],
          [ua(XK), 0.5],
        ],
      );
      // punggung atap tengah: kisi kawat di bawah topi yang menjorok
      set(0, 0, 0.05, 0.85);
      g.q(
        [
          [X(6.62), 3.5, s * 0.7],
          [X(5.12), 3.51, s * 0.7],
          [X(5.36), 3.64, s * 0.53],
          [X(6.6), 3.66, s * 0.5],
        ],
        [0, 0.55, s],
        L.abu,
      );
      g.q(
        [
          [X(6.62), 3.52, s * 0.66],
          [X(6.22), 3.52, s * 0.66],
          [X(6.22), 3.645, s * 0.535],
          [X(6.6), 3.645, s * 0.535],
        ].map(p => [p[0], p[1] + 0.012, p[2] + s * 0.012]),
        [0, 0.4, s],
        L.jaring,
      );
      g.q(
        [
          [X(6.62), 3.5, 0],
          [X(6.62), 3.5, s * 0.7],
          [X(6.6), 3.67, s * 0.5],
          [X(6.6), 3.67, 0],
        ],
        [e, 0, 0],
        L.jaring,
      );
      set(0, 4, 0.16);
      g.q(
        [
          [X(6.69), 3.665, 0],
          [X(6.69), 3.665, s * 0.47],
          [X(6.64), 3.715, s * 0.5],
          [X(6.64), 3.72, 0],
        ],
        [e, 0.4, 0],
        L.abu,
      );
      g.q(
        [
          [X(6.69), 3.665, s * 0.47],
          [X(5.6), 3.665, s * 0.53],
          [X(5.66), 3.715, s * 0.47],
          [X(6.64), 3.715, s * 0.47],
        ],
        [0, 0.5, s],
        L.abu,
      );
      g.q(
        [
          [X(6.64), 3.72, 0],
          [X(6.64), 3.715, s * 0.47],
          [X(5.66), 3.715, s * 0.47],
          [X(5.66), 3.72, 0],
        ],
        [0, 1, 0],
        L.atapkab,
        [
          [0.1, 0.5],
          [0.1, 0.5 + s * 0.3],
          [0.9, 0.5 + s * 0.3],
          [0.9, 0.5],
        ],
      );
      g.q(
        [
          [X(5.66), 3.72, 0],
          [X(5.66), 3.715, s * 0.47],
          [X(5.36), 3.64, s * 0.53],
          [X(5.36), 3.645, 0],
        ],
        [-e * 0.25, 1, 0],
        L.abu,
      );
      g.q(
        [
          [X(5.36), 3.645, 0],
          [X(5.36), 3.64, s * 0.53],
          [X(5.12), 3.51, s * 0.7],
          [X(5.12), 3.52, 0],
        ],
        [-e * 0.55, 1, 0],
        L.abu,
      );
      // gugus lampu sorot: kotak tengah, dua lampu, dua piringan bundar di lengan
      set(0, 0, 0.5);
      tabung([X(6.985), 3.402, s * 0.111], 0.098, 0.13, 'x', L.abu, 12, e, L.sorot);
      g.s = 0.15;
      tabung([X(7.1), 3.363, s * 0.635], 0.128, 0.05, 'x', L.tutup, 14, 2, L.tutup);
      set(0, 0, 0.1);
      pipa(
        [
          [X(6.8), 3.33, s * 0.56],
          [X(7.09), 3.36, s * 0.62],
        ],
        0.03,
        L.abu,
      );
      pipa(
        [
          [X(7.06), 3.36, s * 0.6],
          [X(7.0), 3.39, s * 0.22],
        ],
        0.016,
        L.abu,
      );
      // wiper, pegangan di bawah kaca, pegangan hidung, lampu tanda di sudut
      const kc = (y, z) => {
        const t = (y - 2.555) / 0.645,
          x0 = 7.22 - 0.131 * z,
          x1 = 7.055 - 0.115 * z;
        return [X(x0 + (x1 - x0) * t + 0.035), y, s * z];
      };
      set(0, 0, 0.1);
      pipa([kc(3.21, 0.74), kc(3.0, 0.6), kc(2.88, 0.53)], 0.013, L.karet);
      pipa([kc(3.21, 0.6), kc(3.0, 0.54), kc(2.88, 0.53), kc(2.72, 0.43)], 0.011, L.karet);
      kotak(X(6.99), 3.24, s * 0.67, 0.09, 0.07, 0.16, L.kolong, 'xXYzZ');
      set(0, 0, 0.3);
      pipa([kc(2.61, 0.3), kc(2.655, 0.32), kc(2.655, 0.6), kc(2.61, 0.62)], 0.013, L.putih);
      const h = (y, z) => [X(7.375 + (y === 0 ? 0 : 0)), y, s * z];
      pipa(
        [h(2.27, 0.6), [X(7.44), 2.27, s * 0.6], [X(7.44), 1.955, s * 0.6], h(1.955, 0.6)],
        0.015,
        L.putih,
      );
      set(0, 0, 0.3);
      kotak(X(7.25), 2.3, s * 1.215, 0.12, 0.085, 0.15, L.putih, 'xXYyzZ');
      tabung([X(7.325), 2.305, s * 1.215], 0.04, 0.03, 'x', L.abu, 8, e, L.tutup);
      // dinding belakang kabin dengan pintu berjendela lonjong menghadap titian
      set(0, 0, 0.7);
      muka4(
        [
          [X(XK), 1.46, s * 0.97],
          [X(XK), 1.46, s * 1.371],
          [X(XK), 2.555, s * 1.371],
          [X(XK), 2.555, s * 0.97],
        ],
        [-e, 0, 0],
        L.pintu,
        [
          [0.06, vm(1.46)],
          [0.95, vm(1.46)],
          [0.95, vm(2.555)],
          [0.06, vm(2.555)],
        ],
      );
      muka4(
        [
          [X(XK), 2.555, s * 0.97],
          [X(XK), 2.555, s * 1.371],
          [X(XK), 3.2, s * 1.225],
          [X(XK), 3.2, s * 0.97],
        ],
        [-e, 0, 0],
        L.pintu,
        [
          [0.06, vm(2.555)],
          [0.95, vm(2.555)],
          [0.75, vm(3.2)],
          [0.06, vm(3.2)],
        ],
      );
      set(0, 0, 0.02, 0.6);
      {
        const w = [
          [0, 3.1],
          [1.225, 3.2],
          [1.1, 3.36],
          [0.8, 3.52],
          [0, 3.55],
        ].map(([z, y]) => g.v([X(XK - 0.002), y, s * z], [-e, 0, 0], pusat(L.hitam)));
        for (let j = 1; j < 4; j++) g.i.push(w[0], w[j], w[j + 1]);
      }

      // ---- ujung bawah: relung lampu hitam, pelat merah bertingkat, bajak ----
      const ur = z => 0.5 - (e * z) / 2.9,
        vr = y => (1.17 - y) / 1.12,
        merah = (T, x, N) =>
          muka4(
            T.map(([z, y, d = 0]) => [X(x - d), y, s * z]),
            N || [e, 0, 0],
            L.merah,
            T.map(([z, y]) => [ur(s * z), vr(y)]),
          );
      set(0, 0, 0.05, 0.8);
      g.q(
        [
          [X(7.14), 1.09, 0],
          [X(7.14), 1.09, s * 1.16],
          [X(7.14), 1.47, s * 1.16],
          [X(7.14), 1.47, 0],
        ],
        [e, 0, 0],
        L.hitam,
      );
      g.q(
        [
          [X(7.36), 1.458, 0],
          [X(7.36), 1.458, s * 0.77],
          [X(7.25), 1.458, s * 1.365],
          [X(7.0), 1.458, 0],
        ],
        [0, -1, 0],
        L.hitam,
      );
      set(0, 0, 0.35);
      merah(
        [
          [0, 0.46],
          [1.12, 0.46],
          [1.12, 1.1],
          [0, 1.1],
        ],
        7.16,
      );
      merah(
        [
          [1.12, 0.6],
          [1.34, 0.6, 0.07],
          [1.34, 1.1, 0.07],
          [1.12, 1.1],
        ],
        7.16,
        [e, 0, s * 0.35],
      );
      muka4(
        [
          [X(7.16), 1.1, s * 1.12],
          [X(7.09), 1.1, s * 1.34],
          [X(7.09), 1.455, s * 1.34],
          [X(7.16), 1.455, s * 1.12],
        ],
        [e, 0, s * 0.35],
        L.merahtua,
      );
      merah(
        [
          [0.72, 0.315],
          [1.12, 0.315],
          [1.12, 0.6],
          [0.72, 0.6],
        ],
        7.158,
      );
      g.q(
        [
          [X(7.158), 0.2, s * 0.7],
          [X(7.158), 0.2, s * 0.9],
          [X(7.158), 0.46, s * 0.9],
          [X(7.158), 0.46, s * 0.7],
        ],
        [e, 0, 0],
        L.merahtua,
      );
      g.s = 0.4;
      g.q(
        [
          [X(7.28), 0.11, 0],
          [X(7.28), 0.11, s * 0.86],
          [X(7.1), 0.47, s * 0.74],
          [X(7.1), 0.47, 0],
        ],
        [e, 0.55, 0],
        L.bajak,
        [
          [0.5, 1],
          [0.5 + s * 0.5, 1],
          [0.5 + s * 0.42, 0],
          [0.5, 0],
        ],
      );
      g.q(
        [
          [X(7.28), 0.11, s * 0.86],
          [X(7.17), 0.11, s * 0.86],
          [X(7.1), 0.47, s * 0.74],
          [X(7.1), 0.47, s * 0.74],
        ],
        [0, 0.2, s],
        L.merahtua,
      );
      set(0, 0, 0.0, 0.8);
      for (const [a, b, y0, y1] of [
        [0, 0.88, 0.2, 0.5],
        [0, 1.12, 0.32, 0.62],
        [0, 1.33, 0.6, 1.45],
      ])
        g.q(
          [
            [X(7.045), y0, s * a],
            [X(7.045), y0, s * b],
            [X(7.045), y1, s * b],
            [X(7.045), y1, s * a],
          ],
          [-e, 0, 0],
          L.oli,
        );
      g.q(
        [
          [X(7.09), 0.6, s * 1.34],
          [X(7.05), 0.6, s * 1.34],
          [X(7.05), 1.455, s * 1.34],
          [X(7.09), 1.455, s * 1.34],
        ],
        [0, 0, s],
        L.merahtua,
      );
      // lampu bulat besar di ujung, delapan lampu kecil berwarna
      set(0, 0, 0.6);
      tabung([X(7.24), 1.305, s * 0.925], 0.092, 0.16, 'x', L.baja, 12, e, L.sorot);
      kotak(X(7.2), 1.297, s * 0.937, 0.08, 0.04, 0.32, L.oli, 'xXYyzZ');
      for (const [z, w] of [
        [0.6, L.kuning],
        [0.445, L.hijau],
        [0.29, L.lmerah],
        [0.085, s < 0 ? L.hijau : L.lmerah],
      ])
        tabung([X(7.36), 1.348, s * z], 0.066, 0.09, 'x', L.oli, 9, e, w);
      // selang angin merah, sambungan putih, rantai, pegangan merah, tangga kecil
      const ka = z => 7.18;
      set(0, 0, 0.35);
      pipa(
        [
          [X(7.17), 0.95, s * 0.42],
          [X(7.36), 0.93, s * 0.44],
          [X(7.46), 0.8, s * 0.38],
          [X(7.48), 0.67, s * 0.26],
        ],
        0.042,
        L.selang,
      );
      set(0, 0, 0.15);
      pipa(
        [
          [X(7.48), 0.67, s * 0.26],
          [X(7.5), 0.52, s * 0.12],
          [X(7.46), 0.44, -s * 0.1],
        ],
        0.032,
        L.karet,
      );
      g.s = 0.4;
      tabung([X(7.485), 0.66, s * 0.25], 0.045, 0.06, 'z', L.putih, 7, 2);
      set(0, 0, 0.3);
      pipa(
        [
          [X(7.17), 0.97, s * 0.7],
          [X(7.3), 0.96, s * 0.7],
          [X(7.36), 0.84, s * 0.66],
        ],
        0.036,
        L.selang,
      );
      set(0, 0, 0.12);
      pipa(
        [
          [X(7.36), 0.84, s * 0.66],
          [X(7.38), 0.62, s * 0.6],
          [X(7.36), 0.46, s * 0.56],
        ],
        0.03,
        L.karet,
      );
      for (let k = 0; k < 6; k++)
        kotak(
          X(7.27 + 0.012 * k),
          0.74 - k * 0.075,
          s * (0.6 + 0.012 * k),
          k % 2 ? 0.022 : 0.055,
          0.075,
          k % 2 ? 0.055 : 0.022,
          L.oli,
          'xXzZ',
        );
      pipa(
        [
          [X(7.18), 0.8, s * 0.58],
          [X(7.27), 0.76, s * 0.6],
        ],
        0.018,
        L.oli,
      );
      pipa(
        [
          [X(7.33), 0.3, s * 0.62],
          [X(7.35), 0.22, s * 0.6],
          [X(7.36), 0.22, s * 0.72],
          [X(7.33), 0.3, s * 0.7],
        ],
        0.014,
        L.baja,
      );
      set(0, 0, 0.3);
      pipa(
        [
          [X(7.13), 1.03, s * 1.18],
          [X(7.1), 1.03, s * 1.35],
          [X(7.04), 1.0, s * 1.42],
          [X(7.04), 0.78, s * 1.42],
          [X(6.98), 0.75, s * 1.36],
        ],
        0.015,
        L.selang,
      );
    }
    // hidung lampu, perangkai otomatis
    set(0, 0, 0.12);
    kotak(X(6.84), 3.41, 0, 0.22, 0.3, 0.9, L.abu, 'xXYzZ');
    kotak(X(6.8), 3.33, 0, 0.3, 0.16, 1.24, L.abu, 'xXYzZ');
    set(0, 0, 0.2);
    kotak(X(7.4), 0.775, 0, 0.52, 0.2, 0.24, L.oli, 'zZYy');
    kotak(X(7.5), 0.775, 0, 0.14, 0.3, 0.3, L.baja2, 'xXzZYy');
    kotak(X(7.6), 0.775, -0.14, 0.16, 0.26, 0.08, L.baja2, 'xXzZYy');
    g.a = 0.5;
    kotak(X(7.571), 0.775, 0, 0.01, 0.17, 0.12, L.kolong, 'xX');
    g.a = 1;
    tabung([X(7.66), 0.785, 0.13], 0.085, 0.36, 'y', L.baja2, 10, 2);
    kotak(X(7.6), 0.785, 0.15, 0.14, 0.3, 0.12, L.baja2, 'xXzZYy');
    g.a = 1;
    kotak(X(7.24), 0.775, 0, 0.14, 0.34, 0.46, L.oli, 'xXzZYy');
    pipa(
      [
        [X(7.56), 0.93, 0],
        [X(7.52), 1.01, 0],
        [X(7.4), 1.02, -0.3],
        [X(7.18), 1.0, -0.42],
      ],
      0.014,
      L.karat,
    );
    kotak(X(7.62), 0.56, 0.1, 0.05, 0.12, 0.05, L.oli, 'xXzZ');
  }

  // ---- rangka: balok hitam, kotak depan-belakang, pipa sepanjang rangka, titian ----
  const ua = x => (7.2 - x) / 14.4;
  for (const s of S2) {
    set(0, 0, 0.22);
    const z = s * 1.362;
    g.q(
      [
        [7.07, 1.28, z],
        [-7.07, 1.28, z],
        [-7.07, 1.47, z],
        [7.07, 1.47, z],
      ],
      [0, 0, s],
      L.ambang,
      [
        [ua(7.07), 0.92],
        [ua(-7.07), 0.92],
        [ua(-7.07), 0.1],
        [ua(7.07), 0.1],
      ].map(([a, b]) => [s < 0 ? a : 1 - a, b]),
    );
    g.a = 0.5;
    g.q(
      [
        [7.05, 1.28, z],
        [-7.05, 1.28, z],
        [-7.05, 1.28, s * 0.5],
        [7.05, 1.28, s * 0.5],
      ],
      [0, -1, 0],
      L.hitam,
    );
    g.a = 1;
    set(0, 0, 0.1, 0.9);
    g.q(
      [
        [XK, 1.472, s * 0.97],
        [-XK, 1.472, s * 0.97],
        [-XK, 1.472, z],
        [XK, 1.472, z],
      ],
      [0, 1, 0],
      L.hitam,
    );
  }
  for (const s of S2)
    for (const e of [1, -1]) {
      const X = x => e * x;
      set(0, 0, 0.2);
      kotak(X(4.13), 1.43, s * 1.335, 2.1, 0.3, 0.09, L.hitam, s < 0 ? 'xXYyz' : 'xXYyZ');
      for (const x of [5.46, 5.15, 4.97, 4.45, 3.79])
        kotak(X(x), 1.38, s * 1.392, 0.075, 0.24, 0.05, L.oli, s < 0 ? 'xXYyz' : 'xXYyZ');
      kotak(X(4.32), 1.4, s * 1.386, 0.17, 0.1, 0.015, L.putih, s < 0 ? 'z' : 'Z');
      // pegangan putih: tegak dari rangka, puncaknya merapat ke badan
      set(0, 0, 0.4);
      for (const [a, b] of [
        [5.15, 4.97],
        [4.45, 3.79],
      ])
        pipa(
          [
            [X(a), 1.3, s * 1.385],
            [X(a), 2.26, s * 1.375],
            [X(a - 0.05), 2.34, s * 1.37],
            [X(b + 0.05), 2.34, s * 1.37],
            [X(b), 2.26, s * 1.375],
            [X(b), 1.3, s * 1.385],
          ],
          0.023,
          L.putih,
        );
      g.a = 0.9;
      pipa(
        [
          [X(5.5), 1.55, s * 1.385],
          [X(5.5), 2.45, s * 1.38],
        ],
        0.016,
        L.putih,
      );
      if (e > 0)
        pipa(
          [
            [X(5.22), 2.52, s * 0.985],
            [X(5.2), 2.55, s * 1.03],
            [X(4.76), 2.55, s * 1.03],
            [X(4.74), 2.52, s * 0.985],
          ],
          0.015,
          L.putih,
        );
      g.a = 1;
      // tangga: dua tiang dan anak tangga
      set(0, 0, 0.15);
      for (const x of [4.91, 4.5])
        pipa(
          [
            [X(x), 1.3, s * 1.375],
            [X(x), 0.92, s * 1.36],
            [X(x), 0.4, s * 1.27],
          ],
          0.022,
          L.oli,
        );
      for (const y of [1.24, 0.95, 0.67, 0.41])
        kotak(X(4.705), y, s * (y < 0.9 ? 1.3 : 1.35), 0.42, 0.03, 0.13, L.oli, 'xXYy' + (s < 0 ? 'z' : 'Z'));
      set(0, 0, 0.5);
      kotak(X(3.87), 1.21, s * 1.3, 0.15, 0.055, 0.04, L.kuning, 'xX' + (s < 0 ? 'z' : 'Z'));
      set(0, 0, 0.1);
      kotak(X(3.87), 1.165, s * 1.31, 0.34, 0.02, 0.12, L.abu, 'xXYyzZ');
    }
  for (const s of S2) {
    set(0, 0, 0.15);
    pipa(
      [
        [3.05, 1.18, s * 1.27],
        [-3.05, 1.18, s * 1.27],
      ],
      0.023,
      L.baja,
    );
    pipa(
      [
        [3.4, 1.26, s * 1.2],
        [3.05, 1.18, s * 1.27],
      ],
      0.026,
      L.karat,
    );
    for (let x = -2.9; x < 3; x += 0.83) kotak(x, 1.2, s * 1.29, 0.035, 0.15, 0.05, L.oli, 'xXzZ');
  }
  set(0, 0, 0, 0.35);
  kotak(0, 1.02, 0, 13.7, 0.5, 1.5, L.kolong, 'xXzZy'); // gelap di tengah kolong

  // ---- tangki solar bertingkat, tangki udara, pipa ----
  for (const s of S2) {
    const ut = x => (1.02 - x) / 2.178,
      vt = y => (1.02 - y) / 0.644,
      T = (a, b, y0, y1, z0, z1, N) =>
        g.q(
          [
            [a, y0, s * z0],
            [b, y0, s * z0],
            [b, y1, s * z1],
            [a, y1, s * z1],
          ],
          N,
          L.tangki,
          [
            [ut(a), vt(y0)],
            [ut(b), vt(y0)],
            [ut(b), vt(y1)],
            [ut(a), vt(y1)],
          ].map(([u, v]) => [s < 0 ? u : 1 - u, v]),
        );
    set(0, 0, 0.3);
    T(0.99, -1.07, 0.6, 1.0, 1.28, 1.28, [0, 0, s]);
    T(0.99, -1.07, 0.56, 0.6, 1.2, 1.28, [0, -1, s]);
    T(0.99, -1.07, 0.44, 0.56, 1.2, 1.2, [0, 0, s]);
    g.a = 0.8;
    T(0.99, -1.07, 0.38, 0.44, 0.95, 1.2, [0, -0.8, s]);
    g.a = 1;
    g.q(
      [
        [0.99, 1.0, s * 0.6],
        [-1.07, 1.0, s * 0.6],
        [-1.07, 1.0, s * 1.28],
        [0.99, 1.0, s * 1.28],
      ],
      [0, 1, 0],
      L.oli,
    );
    for (const [x, d] of [
      [0.99, 1],
      [-1.07, -1],
    ]) {
      set(0, 0, 0.15);
      g.q(
        [
          [x, 0.38, 0],
          [x, 0.38, s * 0.95],
          [x, 1.0, s * 1.28],
          [x, 1.0, 0],
        ],
        [d, 0, 0],
        L.oli,
      );
      g.i.push(
        g.v([x, 0.38, s * 0.95], [d, 0, 0], pusat(L.oli)),
        g.v([x, 0.5, s * 1.2], [d, 0, 0], pusat(L.oli)),
        g.v([x, 1.0, s * 1.28], [d, 0, 0], pusat(L.oli)),
      );
    }
    set(0, 0, 0.2);
    kotak(1.08, 0.6, s * 1.13, 0.06, 0.44, 0.22, L.karat, 'xXYzZ');
    kotak(1.0, 0.84, s * 1.2, 0.1, 0.26, 0.16, L.pegas, 'xXYzZ');
    set(0, 0, 0.55);
    tabung([1.62, 0.7, s * 0.98], 0.25, 0.5, 'x', L.oli, 14, 0);
    tabung([1.32, 0.7, s * 0.98], 0.13, 0.1, 'x', L.baja, 14, -1, L.baja, 0.25);
    tabung([1.92, 0.7, s * 0.98], 0.25, 0.1, 'x', L.oli, 14, 1, L.oli, 0.13);
    set(0, 0, 0.2);
    tabung([1.62, 0.7, s * 0.98], 0.262, 0.04, 'x', L.oli, 14, 0);
    tabung([1.24, 0.72, s * 0.98], 0.06, 0.08, 'x', L.oli, 7, 2);
    tabung([1.17, 0.52, s * 1.08], 0.06, 0.14, 'z', L.bogi, 8, 2);
    pipa(
      [
        [1.22, 0.72, s * 0.98],
        [1.12, 0.86, s * 1.1],
        [1.18, 1.05, s * 1.1],
      ],
      0.018,
      L.baja,
    );
    pipa(
      [
        [2.05, 0.86, s * 1.12],
        [1.98, 0.45, s * 1.14],
        [1.88, 0.27, s * 1.1],
        [1.95, 0.2, s * 1.0],
      ],
      0.016,
      L.baja,
    );
    set(0, 0, 0.5);
    tabung([-1.62, 0.74, s * 1.0], 0.2, 0.62, 'x', L.oli, 12, 2);
    set(0, 0, 0.2);
    for (const x of [-1.42, -1.82]) tabung([x, 0.74, s * 1.0], 0.21, 0.03, 'x', L.karat, 12, 0);
    pipa(
      [
        [-1.28, 0.95, s * 1.1],
        [-1.3, 0.55, s * 1.16],
        [-1.52, 0.3, s * 1.12],
        [-1.62, 0.22, s * 1.05],
      ],
      0.018,
      L.baja,
    );
  }

  // ---- dua bogi Co-Co ----
  for (const e of [1, -1]) {
    const X = a => e * (4.1 + a);
    set(0, 0, 0, 0.6);
    kotak(X(0), 0.62, 0, 4.3, 0.34, 0.84, L.kolong, 'xXzZy');
    for (const a of [-1.75, 0, 1.75]) {
      set(0, 0, 0.1, 0.6);
      tabung([X(a), 0.4575, 0], 0.085, 0.96, 'z', L.oli, 7, 0);
    }
    for (const s of S2) {
      for (const a of [-1.75, 0, 1.75]) {
        // roda: tapak aus mengilap, flens, cakram
        set(0, 0, 0.75, 0.95);
        tabung([X(a), 0.4575, s * 0.545], 0.4575, 0.125, 'z', L.baja, 22, 0);
        set(0, 0, 0.4, 0.8);
        tabung([X(a), 0.4575, s * 0.468], 0.485, 0.03, 'z', L.baja, 22, -s, L.roda);
        set(0, 0, 0.22, 0.95);
        g.roda(X(a), 0.4575, s * 0.6075, 0.4575, s, L.roda, 22);
        // kotak gandar, tutup bulat, pegas ulir, peredam, balok rem
        set(0, 0, 0.22);
        kotak(X(a), 0.46, s * 0.86, 0.34, 0.3, 0.3, L.bogi, 'xXYyzZ');
        tabung([X(a), 0.46, s * 1.03], 0.135, 0.08, 'z', L.oli, 10, s, L.bogi);
        tabung([X(a), 0.46, s * 1.08], 0.055, 0.05, 'z', L.baja, 7, s);
        for (const d of [-0.25, 0.25]) {
          kotak(X(a + d), 0.36, s * 0.92, 0.15, 0.05, 0.2, L.karat, 'xXYyzZ');
          tabung([X(a + d), 0.5, s * 0.93], 0.068, 0.24, 'y', L.pegas, 8, 0);
        }
        pipa(
          [
            [X(a + 0.16), 0.95, s * 1.12],
            [X(a + 0.16), 0.72, s * 1.12],
          ],
          0.024,
          L.baja,
        );
        pipa(
          [
            [X(a + 0.16), 0.72, s * 1.12],
            [X(a + 0.16), 0.6, s * 1.12],
          ],
          0.04,
          L.karat,
        );
        kotak(X(a + 0.16), 0.56, s * 1.11, 0.22, 0.05, 0.05, L.karat, 'xXYyzZ');
        for (const d of [0.07, 0.25])
          pipa(
            [
              [X(a + d), 0.56, s * 1.11],
              [X(a + d), 0.36, s * 1.1],
            ],
            0.018,
            L.bogi,
          );
        for (const d of [-0.53, 0.53]) {
          kotak(X(a + d), 0.42, s * 0.56, 0.09, 0.36, 0.12, L.cokelat, 'xXYyzZ');
          pipa(
            [
              [X(a + d), 0.74, s * 0.66],
              [X(a + d), 0.2, s * 0.66],
            ],
            0.024,
            L.karat,
          );
        }
        pipa(
          [
            [X(a - 0.55), 0.205, s * 0.8],
            [X(a + 0.55), 0.205, s * 0.8],
          ],
          0.02,
          L.karat,
        );
        pipa(
          [
            [X(a - 0.18), 0.24, s * 1.06],
            [X(a + 0.3), 0.24, s * 1.06],
          ],
          0.016,
          L.baja,
        );
        kotak(X(a - 0.18), 0.24, s * 1.06, 0.09, 0.06, 0.06, L.karat, 'xXYyzZ');
      }
      // batang bogi: balok atas menerus, turun menjadi trapesium di antara roda
      set(0, 0, 0.2);
      const PF = [
          [-2.3, 0.66, 0.84],
          [-2.02, 0.66, 0.84],
          [-1.92, 0.72, 0.84],
          [-1.55, 0.72, 0.84],
          [-1.32, 0.55, 0.84],
          [-0.62, 0.55, 0.84],
          [-0.4, 0.74, 0.88],
          [0.4, 0.74, 0.88],
          [0.62, 0.55, 0.84],
          [1.32, 0.55, 0.84],
          [1.55, 0.72, 0.84],
          [1.92, 0.72, 0.84],
          [2.02, 0.66, 0.84],
          [2.3, 0.66, 0.84],
        ],
        z = s * 1.0,
        zd = s * 0.84,
        uf = a => (a + 2.3) / 4.6;
      for (let k = 0; k < PF.length - 1; k++) {
        const [a, l, h] = PF[k],
          [b, m, i] = PF[k + 1];
        g.q(
          [
            [X(a), l, z],
            [X(b), m, z],
            [X(b), i, z],
            [X(a), h, z],
          ],
          [0, 0, s],
          L.bogi,
          [
            [(uf(a) * 3) % 1, 1],
            [((uf(a) * 3) % 1) + (b - a) / 1.6, 1],
            [((uf(a) * 3) % 1) + (b - a) / 1.6, 0.1],
            [(uf(a) * 3) % 1, 0.1],
          ].map(([u, v]) => [Math.min(u, 1), v]),
        );
        g.q(
          [
            [X(a), l, zd],
            [X(b), m, zd],
            [X(b), m, z],
            [X(a), l, z],
          ],
          [0, -1, 0],
          L.oli,
        );
        g.q(
          [
            [X(a), h, zd],
            [X(b), i, zd],
            [X(b), i, z],
            [X(a), h, z],
          ],
          [0, 1, 0],
          L.bogi,
        );
      }
      for (const x of [-2.3, 2.3])
        g.q(
          [
            [X(x), 0.66, z],
            [X(x), 0.66, zd],
            [X(x), 0.84, zd],
            [X(x), 0.84, z],
          ],
          [e * Math.sign(x), 0, 0],
          L.bogi,
        );
      for (const a of [-0.97, 0.97]) {
        g.s = 0.1;
        tabung([X(a), 0.69, s * 1.005], 0.055, 0.02, 'z', L.karat, 8, s, L.kolong);
        kotak(X(a), 0.66, s * 1.02, 0.62, 0.02, 0.04, L.karat, 'xXYyzZ');
        kotak(X(a), 0.15, s * 0.74, 0.58, 0.07, 0.13, L.cokelat, 'xXYyzZ');
        kotak(X(a - 0.3), 0.9, s * 1.0, 0.1, 0.16, 0.1, L.oli, 'xXYyzZ');
      }
      // silinder rem, pipa udara, selang ke rangka, tutup karet
      set(0, 0, 0.35);
      for (const a of [-1.18, 1.32]) {
        tabung([X(a), 0.93, s * 1.1], 0.075, 0.34, 'x', L.baja, 9, 2, L.bogi);
        pipa(
          [
            [X(a + 0.17), 0.93, s * 1.1],
            [X(a + 0.72), 0.92, s * 1.1],
          ],
          0.018,
          L.baja,
        );
        pipa(
          [
            [X(a - 0.17), 0.9, s * 1.1],
            [X(a - 0.27), 0.92, s * 1.12],
            [X(a - 0.25), 1.02, s * 1.12],
            [X(a + 0.25), 1.02, s * 1.12],
          ],
          0.013,
          L.baja,
        );
      }
      set(0, 0, 0.15);
      pipa(
        [
          [X(-2.2), 0.88, s * 1.04],
          [X(2.2), 0.88, s * 1.04],
        ],
        0.018,
        L.karat,
      );
      pipa(
        [
          [X(0.45), 1.02, s * 1.08],
          [X(0.6), 0.92, s * 1.12],
          [X(1.0), 0.86, s * 1.12],
          [X(1.25), 0.88, s * 1.1],
        ],
        0.024,
        L.karet,
      );
      // pipa pasir ke tapak roda ujung, kotak pasir
      set(0, 0, 0.2);
      for (const d of [-1, 1]) {
        pipa(
          [
            [X(d * 2.36), 1.05, s * 0.95],
            [X(d * 2.4), 0.55, s * 0.8],
            [X(d * 2.26), 0.14, s * 0.58],
          ],
          0.018,
          L.karat,
        );
        kotak(X(d * 2.4), 1.12, s * 0.98, 0.18, 0.24, 0.26, L.hitam, 'xXYyzZ');
      }
    }
  }
  return g;
}

export { geoLok };
