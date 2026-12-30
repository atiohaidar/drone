// Kereta yang benar-benar lewat di lokasi, dari rekaman drone. Bentuk lokomotif dan rangkaian 'foto' dari foto acuan pengguna. Satu global: Kereta. Tidak ada efek saat dimuat.
// Satuan meter, y ke atas, scene.useRightHandedSystem = true (sama dengan main.js).
// Tiap kendaraan benda kaku: pusat di tengah badan, setinggi kepala rel, depan = +x, sisi kiri = -z.
// Seluruh rangkaian = 3 draw call: lok, gerbong, bayangan (thin instance), berapa pun jumlah kereta. Ditambah 1 untuk asap, debu, dan pendar lampu selama kereta lewat.
const Kereta = (() => {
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
  const jarak = (a, b) => Math.hypot(...a.map((e, k) => e - b[k]));

  class Bangun {
    // titik: posisi, normal, uv; color = [kelompok, geser cat, kilap, gelap]
    constructor(t) {
      this.t = t;
      this.p = [];
      this.n = [];
      this.u = [];
      this.c = [];
      this.i = [];
      this.k = 0;
      this.g = 0;
      this.s = 0.1;
      this.a = 1;
    }
    v(p, n, u) {
      this.p.push(...p);
      const l = Math.hypot(...n) || 1;
      this.n.push(n[0] / l, n[1] / l, n[2] / l);
      this.u.push(u[0] / this.t[0], u[1] / this.t[1]);
      this.c.push(this.k, this.g, this.s, this.a);
      return this.p.length / 3 - 1;
    }
    q(
      P,
      N,
      R,
      uv = [
        [0, 1],
        [1, 1],
        [1, 0],
        [0, 0],
      ],
    ) {
      if (R.logam) {
        const w = Math.min(R[2], 8 + 130 * jarak(P[0], P[1])),
          h = Math.min(R[3], 8 + 130 * jarak(P[1], P[2])),
          a = (this.i.length * 0.618) % 1,
          b = (this.i.length * 0.377) % 1;
        R = [R[0] + a * (R[2] - w), R[1] + b * (R[3] - h), w, h];
      }
      // P = 4 titik, N = satu normal atau 4 normal, R = kotak atlas
      const w = P.map((p, k) =>
        this.v(p, Array.isArray(N[0]) ? N[k] : N, [R[0] + uv[k][0] * R[2], R[1] + uv[k][1] * R[3]]),
      );
      this.i.push(w[0], w[1], w[2], w[0], w[2], w[3]);
    }
    kotak(x, y, z, w, h, d, R, muka = 'xXyYzZ') {
      const X = w / 2,
        Y = h / 2,
        Z = d / 2,
        P = (a, b, c) => [x + a * X, y + b * Y, z + c * Z],
        F = {
          Z: [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1]],
          z: [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), [0, 0, -1]],
          X: [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), [1, 0, 0]],
          x: [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), [-1, 0, 0]],
          Y: [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0]],
          y: [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0]],
        };
      for (const f of muka) {
        const e = F[f];
        this.q(e.slice(0, 4), e[4], R);
      }
    }
    // kotak atap berpinggang: alas b, puncak menyusut, tekstur puncak R, sisi S
    peti(x, w, y0, y1, d, R, S, susut = 0.1, balik = false, z = 0, E = S, sx = susut) {
      const a = w / 2,
        b = d / 2,
        A = a - sx,
        B = b - susut,
        u = balik
          ? [
              [1, 1],
              [0, 1],
              [0, 0],
              [1, 0],
            ]
          : [
              [0, 1],
              [1, 1],
              [1, 0],
              [0, 0],
            ];
      this.q(
        [
          [x + A, y1, z + B],
          [x - A, y1, z + B],
          [x - A, y1, z - B],
          [x + A, y1, z - B],
        ],
        [0, 1, 0],
        R,
        u,
      );
      for (const s of [-1, 1]) {
        this.q(
          [
            [x + a, y0, z + s * b],
            [x - a, y0, z + s * b],
            [x - A, y1, z + s * B],
            [x + A, y1, z + s * B],
          ],
          [0, 0.35, s],
          S,
        );
        this.q(
          [
            [x + s * a, y0, z - b],
            [x + s * a, y0, z + b],
            [x + s * A, y1, z + B],
            [x + s * A, y1, z - B],
          ],
          [s, 0.35, 0],
          E,
        );
      }
    }
    roda(x, y, z, r, s, R, seg = 14) {
      const c = this.v([x, y, z + s * 0.03], [0, 0, s], [R[0] + 0.5 * R[2], R[1] + 0.5 * R[3]]),
        o = [];
      for (let k = 0; k <= seg; k++) {
        const a = (k / seg) * 6.28318;
        o.push(
          this.v(
            [x + Math.cos(a) * r, y + Math.sin(a) * r, z],
            [Math.cos(a) * 0.3, Math.sin(a) * 0.3, s],
            [R[0] + (0.5 + 0.48 * Math.cos(a)) * R[2], R[1] + (0.5 + 0.48 * Math.sin(a)) * R[3]],
          ),
        );
      }
      for (let k = 0; k < seg; k++) this.i.push(c, o[k], o[k + 1]);
    }
    pipa(P, t, R, N) {
      for (let k = 0; k < P.length - 1; k++) {
        const a = P[k],
          b = P[k + 1],
          d = b.map((e, i) => (e - a[i]) / jarak(a, b)),
          up = Math.abs(d[1]) > 0.7 ? [1, 0, 0] : [0, 1, 0],
          s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]],
          h = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]],
          o = [0, 1, 2].map(j => {
            const g = j * 2.0944 + 0.5;
            return [0, 1, 2].map(i => s[i] * Math.cos(g) + h[i] * Math.sin(g));
          });
        for (let j = 0; j < 3; j++) {
          const m = o[j],
            n = o[(j + 1) % 3],
            T = (c, e) => c.map((v, i) => v + e[i] * t);
          this.q([T(a, m), T(b, m), T(b, n), T(a, n)], N || [m, m, n, n], R);
        }
      }
    }
    mesh(nama, scene) {
      const m = new BABYLON.Mesh(nama, scene),
        d = new BABYLON.VertexData();
      d.positions = this.p;
      d.normals = this.n;
      d.uvs = this.u;
      d.colors = this.c;
      d.indices = this.i;
      d.applyToMesh(m);
      m.hasVertexAlpha = false;
      return m;
    }
  }

  // penampang atap -> normal halus
  const lengkung = P =>
    P.map((p, k) => {
      const a = P[Math.max(0, k - 1)],
        b = P[Math.min(P.length - 1, k + 1)];
      return [-(b[1] - a[1]), b[0] - a[0]];
    }); // [ny? dibalik di pemakai]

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
          g.kotak(
            s * 7 + a,
            0.6,
            z * 1.05,
            0.24,
            0.36,
            0.22,
            [G.bogi[0] + 152, G.bogi[1] + 10, 8, 22],
            'zZxX',
          );
      }
      for (const a of [-1.1, 1.1])
        for (const z of [-1, 1])
          g.roda(s * 7 + a, 0.39, z * 0.6, 0.39, z, [G.bogi[0] + 26, G.bogi[1] + 3, 80, 56], 12);
    }
    return g;
  }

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
          kotak(
            X(4.705),
            y,
            s * (y < 0.9 ? 1.3 : 1.35),
            0.42,
            0.03,
            0.13,
            L.oli,
            'xXYy' + (s < 0 ? 'z' : 'Z'),
          );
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

  // ---------- bahan ----------
  const UDARA = () =>
    'uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK;\n' +
    (typeof window !== 'undefined' && window.Tanah && /pantulLangit/.test(Tanah.GLSL_UDARA || '')
      ? '#define udaraArah 1.\n' + Tanah.GLSL_UDARA
      : 'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}vec3 pantulLangit(vec3 r,float kasar){return mix(kabut,vec3(.45,.62,.82),clamp(r.y*1.4,0.,1.)*(1.-.4*kasar));}');
  // Bayangan pohon, jembatan, dan bangunan dari cahaya.js. Baru aktif sesudah C.ikat(bahan); tanpa itu nilainya 1 dan tidak ada tekstur yang diambil.
  const SW = typeof window !== 'undefined' && window.Suasana,
    v3 = a => 'vec3(' + a.map(v => v.toFixed(4)).join(',') + ')',
    CK = {
      m: v3(SW ? SW.matahari : [0.88, 0.787, 0.707]),
      l: v3(SW ? SW.langit : [0.34, 0.41, 0.47]),
      p: v3(SW ? SW.pantul : [0.135, 0.122, 0.105]),
    };
  const TEDUH =
    typeof window !== 'undefined' && window.Cahaya
      ? Cahaya.GLSL_INTI
      : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}';
  const VS =
    lok => `precision highp float;attribute vec3 position,normal;attribute vec4 color,jenis;attribute vec2 uv;uniform mat4 viewProjection;uniform vec3 sunDir;
#include<instancesDeclaration>
uniform vec3 eye;varying vec3 vP,vN,vQ,vS,vE;varying vec2 vU;varying vec3 vL,vK;
void main(){
#include<instancesVertex>
vec3 q=position;vec2 u=uv;float k=color.x,gl=1.;
${
  lok
    ? `float h=step(1.5,jenis.x);vK=vec3(color.y>3.5?2.:color.y>.5?1.:0.,jenis.w,jenis.w*position.x);if(color.y>.5&&color.y<1.5)u.y+=jenis.x*336./2048.;else if(color.y>1.5&&color.y<2.5)u.x+=jenis.x*328./2048.;else if(color.y>2.5&&color.y<3.5)u.x+=jenis.x*522./2048.;else if(color.y>3.5)gl=mix(1.,.35,h);`
    : `vK=vec3(color.y>.5?1.:k>3.5?2.:k>.5?3.:0.,jenis.w,0.);if(color.y>.5){u.y+=jenis.x*238./2048.;if(jenis.y>3.5)q.y-=.2;}float pakai=k<.5?1.:(k>4.5?1.-step(3.5,jenis.y):1.-step(.5,abs(k-jenis.y)));q=mix(vec3(0.,1.,0.),q,pakai);`
}
vec4 w=finalWorld*vec4(q,1.);vP=w.xyz;mat3 m=mat3(finalWorld);vN=m*normal;vQ=q;vS=sunDir*m;vE=(eye-w.xyz)*m;vU=u;vL=vec3(color.z,gl*color.w,jenis.z);gl_Position=viewProjection*w;}`;
  // Cahaya sama dengan cahaya.js (matahari hangat, langit kebiruan, pantulan tanah). Teduh kolong dihitung langsung: sinar ke matahari yang terhalang lantai (setengah lebar uK.x, tinggi uK.y).
  // Bahan: cat atau baja berdebu (kotor dari roda ke atas, alur air dari talang, sambungan pelat), kaca memantulkan langit, pohon, dan tanah, di baliknya bagian dalam semu: jendela seberang, kursi, tirai.
  // vK.x = 0 rangka dan bogi, 1 dinding, 2 atap, 3 alat di atap. derauT: R gumpal, G halus.
  const FS =
    lok => `precision highp float;uniform sampler2D atlasT,derauT;uniform float terang;uniform vec3 uK;varying vec3 vP,vN,vL,vQ,vS,vE,vK;varying vec2 vU;${UDARA()}${TEDUH}
const vec3 M0=${CK.m},L0=${CK.l},P0=${CK.p};
float dadu(float x){return fract(sin(x*12.9898+4.1)*43758.5453);}
float garis(float d,float t,float w){return (1.-smoothstep(t,t+w*1.4,abs(d)))*min(1.,t*2.5/w);}
// dunia yang terpantul: tanah, siluet pohon bergerigi 45 m dari badan, lalu langit berawan. Ikut bergeser saat kereta berjalan
vec3 dunia(vec3 r,vec3 p,float ks){vec3 c=pantulLangit(r,ks);float hl=max(length(r.xz),.05),e=r.y/hl,w=.010+ks*.30;vec2 q=p.xz+r.xz/hl*45.;float h=.03+.20*textureLod(derauT,vec2(q.x+q.y*.3,q.x*.2-q.y)*.009,2.).r;
if(ks<.3){h+=.05*textureLod(derauT,q*.06,1.).g;vec2 k=r.xz/(max(r.y,0.)+.3)*.11+p.xz*.0004;c=mix(c,mix(kabut,vec3(1.),.55),smoothstep(.50,.70,textureLod(derauT,k,1.).r)*.75*smoothstep(.05,.35,e));}
vec3 T=M0*.55+L0,pohon=vec3(.115,.15,.065)*T+kabut*.10,tanah=vec3(.27,.27,.15)*T+kabut*.05;return mix(tanah,mix(pohon,c,smoothstep(h-w,h+w,e)),smoothstep(-.02-w,.01+w,e));}
${
  lok
    ? ''
    : `const vec4 JD[6]=vec4[6](vec4(.151,.842,.226,.611),vec4(.151,.876,.186,.553),vec4(.159,.780,.071,.571),vec4(.012,.983,.195,.549),vec4(.0076,.927,.207,.559),vec4(.069,.918,.204,.562));
const float JN[6]=float[6](12.,12.,6.,10.,13.,14.);
// satu deret kursi kosong di bidang tegak. p = (memanjang, tinggi). Kembali: warna, tutupan
vec4 duduk(vec2 p,float b){float x=p.x/.96+b,c=floor(x),l=(x-c-.5)*.96,h=dadu(c+b*37.),h2=fract(h*91.7);vec4 o=vec4(.075,.085,.13,0.);float s=max(abs(l)-.21,p.y-2.06-.05*(1.-l*l*20.));o.a=smoothstep(.02,-.02,s);
return o;}`
}
void main(){vec3 a=texture2D(atlasT,vU,-.6).rgb,n=normalize(vN),v=normalize(eye-vP);if(dot(n,v)<0.)n=-n;float jr=length(eye-vP);
float b=max(uK.y-vQ.y,0.),kol=smoothstep(.0,.10,b),e=b/max(vS.y,.12),tb=max(abs(vQ.z+vS.z*e)-uK.x,abs(vQ.x+vS.x*e)-uK.z),dl=min(uK.x-abs(vQ.z),uK.z-abs(vQ.x)),t=mix(1.,smoothstep(-.05,.09,tb),kol),l=vL.y*mix(1.,mix(1.,.55,smoothstep(.05,.95,dl)),kol);
t*=caTeduh(vP,n);l*=mix(1.,caBuka(vP),.6);
float g=dot(a,vec3(.3,.6,.1)),bj=floor(vK.y*100.+.5)*.01,w=fwidth(vQ.x)+fwidth(vQ.z)*.5,kc=0.,ruang=0.,pj=0.,kotor=0.;bool pano=false;vec2 kp=vec2(0.);int jb=int(vK.x+.5);
${
  lok
    ? 'kc=step(.8,vL.x)*smoothstep(.55,.32,g);'
    : `if(jb==1){float br=clamp(floor((vU.y*2048.-6.)/238.),0.,5.);int ib=int(br);pano=ib==2;vec4 J=JD[ib];vec2 p=vec2(vU.x*2048.-24.,vU.y*2048.-6.-br*238.)/vec2(2000.,226.);kp=(p-J.xz)/(J.yw-J.xz);vec2 k2=fwidth(kp);
float dlm=clamp((.5-abs(kp.x-.5))/k2.x+.5,0.,1.)*clamp((.5-abs(kp.y-.5))/k2.y+.5,0.,1.),f=fract(kp.x*JN[ib]);pj=floor(kp.x*JN[ib])+bj*53.+br*7.;ruang=dlm*(ib==2?1.:smoothstep(.36,.27,g))*(1.-garis(min(f,1.-f)*(J.y-J.x)*20.46/JN[ib],ib==2?.05:.022,w));if(ib==3)pj=-1.;
kc=max(ruang,smoothstep(.15,.08,g)*step(.08,p.y)*step(p.y,.58)*(1.-dlm));}else if(jb==2)kc=smoothstep(.34,.22,g)*step(.28,vL.x)*step(.9,vN.y+abs(vN.z))*step(vU.y*2048.,1556.);`
}
// kotoran menurut tempatnya
bool datar=jb==2||jb==3;vec2 qd=datar?vec2(vQ.x,vQ.z*1.3):vQ.xy+vec2(vQ.z*step(.7,abs(vN.x)),0.);qd.x+=bj*7.3+step(0.,vQ.z)*3.7;vec4 r1=texture2D(derauT,qd*vec2(.085,.12)),r2=texture2D(derauT,qd*vec2(.42,.030)+.37);float naik=vQ.y+(r1.r-.5)*1.5,bg=smoothstep(2.4,.5,abs(abs(vQ.x)-${lok ? '4.1' : '7.'}));
if(jb==1){float bersih=1.-kc*.75;kotor=clamp(smoothstep(${lok ? '2.35,1.35' : '1.95,.85'},naik)*(.16+.70*r2.r*r2.r+.25*r1.g)+bg*smoothstep(${lok ? '2.3,1.5' : '1.75,.95'},naik)*.22,0.,.62)*.42;
 float air=smoothstep(.50,.72,r2.r)*smoothstep(${lok ? '1.6,3.2' : '1.3,3.05'},vQ.y+(r2.g-.5)*.8);a*=1.-.14*air*bersih;a=mix(a,vec3(dot(a,vec3(.33)))*1.05+.02,.05+.09*smoothstep(.45,.7,r1.r));                    // cat menua: tidak rata, sedikit berkapur
 ${lok ? '' : `float sb=garis((fract(vQ.x/2.557+.5)-.5)*2.557,.006,w)*bersih,sd=garis(vQ.y-1.16,.005,fwidth(vQ.y))*bersih;a*=1.-.5*max(sb,sd*.7);a+=.10*garis((fract((vQ.x-.016)/2.557+.5)-.5)*2.557,.005,w)*bersih;a=mix(a,a*vec3(.70,.56,.46),smoothstep(.12,.0,abs(fract(vQ.x/2.557+.5)-.5)*2.557)*smoothstep(.55,.75,r2.g)*smoothstep(2.6,1.1,vQ.y)*.22*bersih);`}
 a=mix(a,vec3(.60,.485,.36)*(.72+.5*r1.g),kotor*bersih);}
else if(datar){float jlg=smoothstep(.46,.70,r1.r*.7+r2.r*.3);a*=mix(1.,.90,jlg)*(1.-kc*.3);a=mix(a,vec3(.48,.44,.39),(.06+.10*smoothstep(.40,.72,r2.r)*(.4+r1.g))*(1.-.6*kc));a*=1.-.14*smoothstep(.55,.0,abs(vQ.z))*r1.g${lok ? '' : '*step(2.5,vQ.y)'};kotor=.35;}
else{a=mix(a,vec3(.36,.29,.22)*(.6+.8*r1.g),clamp(.10+.28*smoothstep(.4,.65,r1.r)+.2*n.y,0.,.62)*(1.-vL.x));}
float d=max(dot(n,sunDir),0.),s=n.y*.5+.5;vec3 Mh=M0*d*t*mix(1.,vL.y,.5),L=Mh+L0*s*l*mix(1.25,1.,abs(n.y))+P0*(1.-s)*mix(.5+.5*l,2.7*l+.35,kol)+M0*(.15-.07*kol)*(1.-abs(n.y))*l;
vec3 c=1.-pow(1.-clamp(a,0.,.985),L*terang*vL.z);
${
  lok
    ? ''
    : `if(ruang>.01&&pj>=0.){vec3 z=normalize(vE);float iz=1./max(abs(z.z),.10),sd=sign(vQ.z),pd=smoothstep(.10,.04,w);vec3 lr=${v3([0.95, 0.97, 1])}*(L0*.9+M0*.10),dlm;
 vec3 F=vQ-z*2.75*iz;float jx=fract(F.x/1.42+.2),jj=smoothstep(1.72,1.76,F.y)*smoothstep(2.58,2.54,F.y)*smoothstep(.0,.05,jx)*smoothstep(1.,.95,jx);vec3 seb=mix(vec3(.24,.28,.15)*(M0*.6+L0),kabut*.92,smoothstep(-.02,.10,-z.y+.05*r1.g));
 dlm=mix(vec3(.13,.125,.115)*(.8+.5*smoothstep(2.2,2.7,F.y)),seb*.62,jj);vec3 A=vQ-z*1.45*iz;dlm+=vec3(.42,.40,.34)*garis(A.y-2.72,.05,fwidth(A.y)+.01)*step(vQ.y,2.9);
 vec3 S2=vQ-z*1.95*iz,S1=vQ-z*.50*iz;vec4 o2=duduk(S2.xy,bj*3.1+sd*.5+2.3),o1=duduk(S1.xy,bj*5.3+sd*1.7);dlm=mix(dlm,o2.rgb*lr*.55,o2.a*pd);float mt=max(dot(n,sunDir),0.)*t;dlm=mix(dlm,o1.rgb*(lr*.8+M0*mt*.55),o1.a*pd);
 float tr=dadu(pj+.7),tk=step(pano?2.:.80,tr)*smoothstep(fwidth(kp.y),-fwidth(kp.y),kp.y-(.35+.9*fract(tr*17.)));dlm=mix(dlm,vec3(.46,.42,.35)*(.78+.22*sin(vQ.x*70.)*pd)*(L0+M0*mt*.8+.08),tk);c=mix(c,dlm*vec3(.70,.76,.74),ruang);}`
}
// pantulan: kaca seperti cermin gelap dengan kemiringan beda tiap daun jendela, cat dan baja samar dan sedikit bergelombang
float nv=max(dot(n,v),0.),f=pow(1.-nv,5.);vec3 T=normalize(cross(vec3(0.,1.,0.),n)+1e-4);if(kc>.01){float h1=dadu(pj+.13)-.5,h2=dadu(pj+.51)-.5;vec3 m=normalize(n+vec3(0.,1.,0.)*(h1*.05+(kp.y-.5)*.012*step(.5,vK.x))+T*(h2*.05));vec3 r=reflect(-v,m);float F=(datar?.42:.27)+.70*f;
 c=mix(c,dunia(r,vP,0.),F*kc*clamp(l+.2,0.,1.)*(1.-kotor*.5));c+=M0*kc*t*(min(pow(max(dot(r,sunDir),0.),700.)*6.,1.6)+.10*pow(max(dot(r,sunDir),0.),24.));}
if(vL.x>.02&&kc<.99){float hl=vL.x*(1.-.65*kotor)*(1.-kc);vec3 m=normalize(n+(vec3(0.,1.,0.)*(r1.g-.5)+T*(r1.r-.5))*.10);vec3 r=reflect(-v,m);float F=${lok ? '.045' : '(g>.33?.13:.075)'}+.62*f;c=mix(c,dunia(r,vP,.45),clamp(F*hl*1.7,0.,.7)*clamp(l+.1,0.,1.));float sp=max(dot(r,sunDir),0.);c+=M0*hl*t*(.20*pow(sp,14.)+.55*pow(sp,120.))*step(.001,d);}
${lok ? `{vec2 sr=vU*2048.-vec2(610.,1962.);float ls=step(max(abs(sr.x),abs(sr.y)),25.)*step(0.,vK.z);c=mix(c,vec3(1.25,1.18,.98)*(1.-.25*smoothstep(8.,25.,length(sr))),ls*.95);}` : ''}
gl_FragColor=vec4(udara(c,vP),1.);}`;
  // Asap diesel, debu balas, pendar lampu: satu jaring, tiap petak satu instans. Isi matriks = (letak, saat lahir), (jenis, acak, arah x, arah z). Gerak dan pudar dihitung di sini, CPU hanya menulis petak yang baru lahir.
  const VA = `precision highp float;attribute vec3 position;uniform mat4 viewProjection;uniform vec3 eye,angin;uniform float waktu;uniform float haze;
#include<instancesDeclaration>
varying vec3 vP;varying vec4 vA;varying vec2 vB;
void main(){vec4 A=world0,C=world1;float j=C.x,u=waktu-A.w,h=0.,k=0.;vec3 p=A.xyz,z=eye-p;float d=length(z);
if(j<.5){h=.42+1.45*u;p+=vec3(C.z,0.,C.w)*(1.-exp(-u*1.1))/1.1+angin*u;p.y+=2.6*(1.-exp(-u*.9));k=.64*smoothstep(0.,.08,u)*exp(-u*.62)*smoothstep(5.,3.8,u);}
else if(j<1.5){h=.35+.85*u;p+=vec3(C.z,0.,C.w)*(1.-exp(-u*1.6))/1.6+angin*u*.8;p.y+=.55*u;k=.26*smoothstep(0.,.18,u)*smoothstep(3.,.6,u);}
else{float m=max(dot(normalize(z.xz+1e-4),C.zw),0.);h=(j<2.5?.26:.20)+d*(j<2.5?.0075:.005);k=smoothstep(.12,.75,m)*exp(-d*haze*1.2)*(j<2.5?1.:.9);}
z=eye-p;d=length(z);z/=max(d,.01);if(j<1.5)k*=smoothstep(1.2,5.,d);else p+=z*.22;if(k<.004||u<0.)h=0.;vec3 a=normalize(cross(vec3(0.,1.,0.),z)+vec3(1e-4,0.,0.)),b=cross(z,a);p+=(a*position.x+b*position.y)*h;vP=p;vA=vec4(j,C.y,k,u);vB=position.xy;gl_Position=viewProjection*vec4(p,1.);}`;
  const FA =
    () => `precision highp float;uniform sampler2D derauT;varying vec3 vP;varying vec4 vA;varying vec2 vB;${UDARA()}${TEDUH}
void main(){float r=length(vB);if(r>1.)discard;if(vA.x>1.5){float k=vA.z*(exp(-r*r*9.)*.55+exp(-r*r*70.)*1.2)*smoothstep(1.,.7,r);gl_FragColor=vec4((vA.x<2.5?vec3(1.,.93,.74):vec3(1.,.12,.06))*k,k*.15);return;}
float s=sin(vA.y*6.28),q=cos(vA.y*6.28),b=texture2D(derauT,mat2(q,-s,s,q)*vB*.16+vec2(vA.y*3.7,vA.y*9.1+vA.w*.03)).r,k=vA.z*smoothstep(1.,.15,r+(.5-b)*1.5)*smoothstep(1.,.62,r);if(k<.004)discard;
float t=caTeduh(vP,vec3(0.));vec3 v=normalize(vP-eye);float tembus=pow(max(dot(v,sunDir),0.),6.);vec3 c=(vA.x<.5?mix(vec3(.13,.125,.12),vec3(.36,.35,.34),smoothstep(0.,3.,vA.w)):vec3(.70,.59,.45))*(${CK.m}*(.42+.25*vB.y+(vA.x<.5?.25:.6)*tembus)*t+${CK.l}*.95+${CK.p}*.3);k=clamp(k,0.,1.);gl_FragColor=vec4(udara(c,vP)*k,k);}`;
  // Bayangan lembut di alas: kotak kendaraan digeser sepanjang arah matahari.
  const VB = `precision highp float;attribute vec3 position;attribute vec4 jenis;uniform mat4 viewProjection;uniform vec3 sunDir;uniform float alas;
#include<instancesDeclaration>
varying vec3 vP;varying vec2 vQ,vS;varying float vH;
void main(){
#include<instancesVertex>
vH=jenis.w;vec3 q=vec3(position.x*(vH+2.),alas,position.z*3.4);vQ=q.xz;vec4 w=finalWorld*vec4(q,1.);vP=w.xyz;vec2 s=-sunDir.xz/max(sunDir.y,.25);vS=vec2(dot(s,normalize(finalWorld[0].xz)),dot(s,normalize(finalWorld[2].xz)));gl_Position=viewProjection*w;}`;
  const FB =
    () => `precision highp float;uniform float kuat;varying vec3 vP;varying vec2 vQ,vS;varying float vH;${UDARA()}${TEDUH}
void main(){ // tapak langsung + kotak 3.5 m yang disapu searah sinar: irisan selang waktu tiap sumbu
vec2 b=vec2(vH,1.4),d=abs(vQ)-b,m=(step(0.,vS)*2.-1.)*max(abs(vS),vec2(.02)),a=(vQ-b*sign(m))/m,z=(vQ+b*sign(m))/m;float t0=max(max(a.x,a.y),0.),t1=min(min(z.x,z.y),3.5),w=.12+.06*t0;
float s=max(smoothstep(.12,-.12,d.x)*smoothstep(.35,-.35,d.y)*.95,smoothstep(-w,w*2.,(t1-t0)*length(vS))*.8);s*=1.-smoothstep(2.5,3.3,abs(vQ.y));gl_FragColor=vec4(vec3(.035,.032,.04),s*kuat*mix(.35,1.,caTeduh(vP,vec3(0.,1.,0.)))*exp(-length(vP-eye)*haze));}`;

  // Susunan yang terlihat di rekaman (lihat catatan di uji.html).
  const FORMASI = {
    foto: [
      'lok:oranye',
      'pano',
      'gelombang',
      'gelombang',
      'gelombang',
      'oranye',
      'oranye',
      'oranye',
      'oranye',
    ], // foto acuan pengguna: rangkaian utama
    merah: [
      'lok:merah',
      'pano',
      'gelombang',
      'gelombang',
      'gelombang',
      'gelombang',
      'oranye',
      'oranye',
      'oranye',
    ], // DJI_0072, DJI_0439
    ungu: ['lok:oranye', 'daya', 'lux', 'ekonomi', 'ekonomi', 'ekonomi', 'ekonomi', 'ekonomi', 'ekonomi'], // DJI_0073, DJI_0347
    oranye: [
      'lok:oranye:balik',
      'oranye',
      'oranye',
      'oranye',
      'oranye',
      'oranye',
      'oranye',
      'oranye',
      'oranye',
    ], // DJI_0074
    hitam: [
      'lok:hitam',
      'pano',
      'gelombang',
      'gelombang',
      'gelombang',
      'gelombang',
      'oranye',
      'oranye',
      'oranye',
    ], // DJI_0076
  };
  const P_LOK = 15.849,
    P_GER = 20.92; // panjang antar perangkai

  // derau 256 yang bersambung: R gumpal halus, G lebih rapat; rata-rata .5, sebaran lebar
  function buatDerau(scene) {
    const N = 256,
      D = new Uint8Array(N * N * 4),
      lapis = (f0, okt, s0) => {
        const H = new Float32Array(N * N);
        let s = s0;
        const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let o = 0, f = f0, k = 1; o < okt; o++, f *= 2, k *= 0.55) {
          const g = Float32Array.from({ length: f * f }, r);
          const A = new Int32Array(N),
            A1 = new Int32Array(N),
            P = new Float64Array(N);
          for (let x = 0; x < N; x++) {
            const u = (x * f) / N,
              a = u | 0,
              p = u - a;
            A[x] = a;
            A1[x] = (a + 1) % f;
            P[x] = p * p * (3 - 2 * p);
          }
          for (let y = 0; y < N; y++) {
            const v = (y * f) / N,
              b = v | 0,
              q = v - b,
              qq = q * q * (3 - 2 * q),
              i = b * f,
              j = ((b + 1) % f) * f;
            for (let x = 0; x < N; x++) {
              const a = A[x],
                a1 = A1[x],
                pp = P[x],
                m = g[i + a] + (g[i + a1] - g[i + a]) * pp,
                n = g[j + a] + (g[j + a1] - g[j + a]) * pp;
              H[y * N + x] += (m + (n - m) * qq) * k;
            }
          }
        }
        let a = 0,
          v = 0;
        for (const h of H) a += h;
        a /= H.length;
        for (const h of H) v += (h - a) ** 2;
        v = Math.sqrt(v / H.length);
        return H.map(h => Math.max(0, Math.min(1, 0.5 + ((h - a) / v) * 0.17)));
      };
    const A = lapis(5, 5, 11),
      B = lapis(23, 4, 29);
    for (let i = 0; i < N * N; i++) {
      D[i * 4] = A[i] * 255;
      D[i * 4 + 1] = B[i] * 255;
      D[i * 4 + 2] = 128;
      D[i * 4 + 3] = 255;
    }
    const t = BABYLON.RawTexture.CreateRGBATexture(
      D,
      N,
      N,
      scene,
      true,
      false,
      BABYLON.Texture.TRILINEAR_SAMPLINGMODE,
    );
    t.wrapU = t.wrapV = 1;
    t.anisotropicFilteringLevel = 4;
    return t;
  }

  function pasang(scene, opt = {}) {
    const S = BABYLON.Effect.ShadersStore;
    S.keretaLokVertexShader = VS(true);
    S.keretaGerVertexShader = VS(false);
    S.keretaLokFragmentShader = FS(true);
    S.keretaGerFragmentShader = FS(false);
    S.keretaUdaraVertexShader = VA;
    S.keretaUdaraFragmentShader = FA();
    S.keretaBayVertexShader = VB;
    S.keretaBayFragmentShader = FB();
    const o = {
      dasar: '',
      kabut: [0.74, 0.77, 0.79],
      haze: 0.0009,
      fogD: 0,
      fogK: 0.1,
      sunDir: [-0.35, 0.8, -0.5],
      terang: 1,
      kuat: 0.85,
      alas: -0.13,
      maks: 80,
      ...opt,
    };
    const tex = n => {
      const t = new BABYLON.Texture(o.dasar + n, scene, false, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
      t.wrapU = t.wrapV = 0;
      t.anisotropicFilteringLevel = 8;
      return t;
    };
    const U = [
        'world',
        'viewProjection',
        'eye',
        'sunDir',
        'kabut',
        'haze',
        'fogD',
        'fogK',
        'terang',
        'kuat',
        'alas',
        'uK',
        'waktu',
        'angin',
      ],
      bahan = [],
      mat = (n, t) => {
        const m = new BABYLON.ShaderMaterial(n, scene, n, {
          attributes: ['position', 'normal', 'uv', 'color', 'jenis'],
          uniforms: U,
          samplers: t ? ['atlasT', 'derauT'] : n === 'keretaUdara' ? ['derauT'] : [],
          needAlphaBlending: !t,
        });
        if (t) m.setTexture('atlasT', tex(t));
        if (t || n === 'keretaUdara') m.setTexture('derauT', derau);
        m.backFaceCulling = false;
        bahan.push(m);
        return m;
      };
    const derau = buatDerau(scene),
      lok = geoLok().mesh('keretaLok', scene),
      ger = geoGerbong().mesh('keretaGerbong', scene),
      bg = new Bangun(TA);
    bg.q(
      [
        [-1, 0, 1],
        [1, 0, 1],
        [1, 0, -1],
        [-1, 0, -1],
      ],
      [0, 1, 0],
      G.polos,
    );
    const bay = bg.mesh('keretaBayangan', scene);
    lok.material = mat('keretaLok', 'kereta-lok.jpg');
    ger.material = mat('keretaGer', 'kereta-gerbong.jpg');
    bay.material = mat('keretaBay');
    lok.material.setVector3('uK', new BABYLON.Vector3(1.36, 1.3, 7.22));
    ger.material.setVector3('uK', new BABYLON.Vector3(1.47, 0.84, 10.25));
    bay.material.zOffset = -2;
    bay.material.disableDepthWrite = true;
    bay.material.alphaMode = BABYLON.Constants.ALPHA_COMBINE;
    const kel = [
      [lok, o.maks >> 2],
      [ger, o.maks],
      [bay, o.maks + (o.maks >> 2)],
    ].map(([m, n]) => {
      const k = { m, n, mt: new Float32Array(n * 16), jn: new Float32Array(n * 4), isi: 0 };
      m.thinInstanceSetBuffer('matrix', k.mt, 16, false);
      m.thinInstanceRegisterAttribute('jenis', 4);
      m.thinInstanceSetBuffer('jenis', k.jn, 4, false);
      m.thinInstanceCount = 0;
      m.alwaysSelectAsActiveMesh = true;
      m.isPickable = false;
      m.doNotSyncBoundingInfo = true;
      return k;
    });
    const V = a => new BABYLON.Vector3(...a),
      set = (u = {}) => {
        Object.assign(o, u);
        for (const m of bahan) {
          m.setVector3('sunDir', V(o.sunDir).normalize());
          m.setVector3('kabut', V(o.kabut));
          for (const k of ['haze', 'fogD', 'fogK', 'terang', 'kuat', 'alas']) m.setFloat(k, o[k]);
        }
      };
    set();
    const mata = scene.onBeforeRenderObservable.add(() => {
      const e = scene.activeCamera.globalPosition;
      for (const m of bahan) m.setVector3('eye', e);
    });
    // asap, debu, pendar: 64 petak asap, 72 petak debu, 5 lampu
    const NA = 64,
      ND = 72,
      NL = 5,
      NU = NA + ND + NL,
      uM = new Float32Array(NU * 16),
      bu = new Bangun(TA);
    bu.q(
      [
        [-1, -1, 0],
        [1, -1, 0],
        [1, 1, 0],
        [-1, 1, 0],
      ],
      [0, 0, 1],
      G.polos,
    );
    const ud = bu.mesh('keretaUdara', scene),
      mu = mat('keretaUdara');
    ud.material = mu;
    mu.disableDepthWrite = true;
    mu.alphaMode = BABYLON.Constants.ALPHA_PREMULTIPLIED;
    mu.setVector3('angin', new BABYLON.Vector3(0.75, 0.1, 0.35));
    for (let i = 0; i < NU; i++) uM[i * 16 + 3] = -1e3;
    ud.thinInstanceSetBuffer('matrix', uM, 16, false);
    ud.thinInstanceCount = NU;
    ud.alwaysSelectAsActiveMesh = true;
    ud.isPickable = false;
    ud.doNotSyncBoundingInfo = true;
    ud.setEnabled(false);
    let jam = 0,
      ka = 0,
      kd = 0,
      ta = 0,
      td = 0,
      sisa = 0,
      bibit = 7;
    const ac = () => (bibit = (bibit * 16807) % 2147483647) / 2147483647;
    const petak = (i, j, m, o, x, y, z, vx, vz, lahir) => {
      const k = i * 16;
      uM[k] = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12];
      uM[k + 1] = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13];
      uM[k + 2] = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14];
      uM[k + 3] = lahir;
      uM[k + 4] = j;
      uM[k + 5] = ac();
      uM[k + 6] = m[o] * vx + m[o + 8] * vz;
      uM[k + 7] = m[o + 2] * vx + m[o + 10] * vz;
    };
    // dipanggil rel.js tiap bingkai: t = kereta yang lewat atau null, dt detik, laju m/dtk. Tanpa alokasi
    function hembus(t, dt, laju) {
      jam += dt;
      if (!t && (sisa -= dt) <= 0) {
        if (ud.isEnabled(false)) {
          ud.setEnabled(false);
          jam = 0;
          for (let i = 0; i < NU; i++) uM[i * 16 + 3] = -1e3;
        }
        return;
      }
      if (t) {
        sisa = 5;
        const n = t.unit.length,
          a = t.unit[0],
          A = kel[a.lok ? 0 : 1].mt,
          p = a.no * 16,
          g = a.balik ? -1 : 1,
          z = t.unit[n - 1],
          Z = kel[z.lok ? 0 : 1].mt,
          q = z.no * 16;
        if (a.lok) {
          ta += dt * 11;
          while (ta > 1) {
            ta--;
            petak(
              (ka = (ka + 1) % NA),
              0,
              A,
              p,
              -1.35,
              3.78,
              (ac() - 0.5) * 0.3,
              g * laju * (0.1 + 0.1 * ac()),
              (ac() - 0.5) * 0.8,
              jam - ta / 11,
            );
          }
        }
        if (laju > 3) {
          td += dt * 24;
          while (td > 1) {
            td--;
            const e = ac(),
              k = e < 0.55 ? z : t.unit[(ac() * n) | 0],
              K = kel[k.lok ? 0 : 1].mt,
              s = ac() < 0.5 ? -1 : 1,
              x =
                e < 0.55
                  ? (z.balik ? 9 : -9) - ac() * 2
                  : (ac() < 0.5 ? -1 : 1) * (k.lok ? 4 : 7) + ac() * 2 - 1;
            petak(
              NA + (kd = (kd + 1) % ND),
              1,
              K,
              k.no * 16,
              x,
              -0.05 + ac() * 0.25,
              s * (0.9 + ac() * 0.7),
              (k.balik ? -1 : 1) * laju * 0.16,
              s * (0.6 + ac() * 1.1),
              jam - td / 24,
            );
          }
        }
        if (a.lok) {
          petak(NU - 5, 2, A, p, g * 7.06, 3.4, 0.111, g, 0, 0);
          petak(NU - 4, 2, A, p, g * 7.06, 3.4, -0.111, g, 0, 0);
          petak(NU - 3, 2, A, p, g * 7.34, 1.305, 0.925, g, 0, 0);
          petak(NU - 2, 2, A, p, g * 7.34, 1.305, -0.925, g, 0, 0);
        }
        petak(NU - 1, 3, Z, q, (z.balik ? 1 : -1) * 10.27, 2.95, 1.05, z.balik ? 1 : -1, 0, 0);
      } else for (let i = NU - NL; i < NU; i++) ((uM[i * 16 + 4] = 0), (uM[i * 16 + 3] = -1e3));
      if (!ud.isEnabled(false)) ud.setEnabled(true);
      mu.setFloat('waktu', jam);
      ud.thinInstanceBufferUpdated('matrix');
    }
    const kereta = [];
    function susun() {
      // hanya saat daftar kereta berubah
      kel.forEach(k => (k.isi = 0));
      let b = 0;
      for (const t of kereta)
        if (t.tampak)
          for (const k of t.unit) {
            const K = kel[k.lok ? 0 : 1];
            k.no = K.isi++;
            k.bay = b++;
            K.jn.set(
              [
                k.lok ? CAT[k.cat] : BARIS[k.cat],
                k.lok ? 0 : KIT[k.cat],
                k.terang,
                k.lok ? (k.balik ? -1 : 1) : k.no * 0.37 + 0.1,
              ],
              k.no * 4,
            );
            kel[2].jn.set([0, 0, 1, k.lok ? 7.92 : 10.46], k.bay * 4);
          }
      kel[2].isi = b;
      kel.forEach(k => {
        k.m.thinInstanceCount = k.isi;
        k.m.isVisible = k.isi > 0;
        k.m.thinInstanceBufferUpdated('jenis');
      });
    }
    const taruhUnit = (k, a, b) => {
      // a = titik bogi depan, b = belakang (di kepala rel)
      if (a[1] < -3e3 || b[1] < -3e3) {
        const M = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, a[0], -4000, a[2], 1];
        kel[k.lok ? 0 : 1].mt.set(M, k.no * 16);
        kel[2].mt.set(M, k.bay * 16);
        return;
      } // jauh di dalam terowongan (rel.js): kendaraan tidak digambar
      if (k.balik) [a, b] = [b, a];
      const d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
        l = Math.hypot(...d) || 1,
        x = d.map(e => e / l),
        h = Math.hypot(x[0], x[2]) || 1,
        z = [-x[2] / h, 0, x[0] / h],
        y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      const m = [...x, 0, ...y, 0, ...z, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1];
      kel[k.lok ? 0 : 1].mt.set(m, k.no * 16);
      kel[2].mt.set(m, k.bay * 16);
    };
    const kirim = () => kel.forEach(k => k.m.thinInstanceBufferUpdated('matrix'));
    function tambah(susunan) {
      let s = 0;
      const unit = (FORMASI[susunan] || susunan).map((e, i) => {
        const [a, b, c] = e.split(':'),
          lok = a === 'lok',
          p = lok ? P_LOK : P_GER,
          k = {
            lok,
            balik: c === 'balik' || b === 'balik',
            cat: lok ? b : a,
            s: s + p / 2,
            bogi: lok ? 4.1 : 7,
            terang: lok ? 1 : 0.94 + 0.1 * ((i * 0.618) % 1),
          };
        s += p;
        return k;
      });
      const t = {
        unit,
        panjang: s,
        tampak: true,
        akhir: null,
        letak(jarakDepan, jalur) {
          t.d = jarakDepan;
          t.akhir = jalur;
          if (!t.tampak) return;
          for (const k of unit)
            taruhUnit(k, jalur(jarakDepan - k.s + k.bogi), jalur(jarakDepan - k.s - k.bogi));
          kirim();
        },
        tampil(y) {
          if (t.tampak === !!y) return;
          t.tampak = !!y;
          susun();
          for (const q of kereta) if (q.tampak && q.akhir) q.letak(q.d, q.akhir);
        }, // dipakai rel.js kalau ada: kereta yang sedang tidak lewat tidak membebani GPU
        buang() {
          kereta.splice(kereta.indexOf(t), 1);
          susun();
        },
      };
      kereta.push(t);
      susun();
      return t;
    }
    return {
      lok,
      gerbong: ger,
      bayangan: bay,
      udara: ud,
      hembus,
      bahan,
      set,
      tambah,
      kereta,
      segitiga: () => ({ lok: lok.getTotalIndices() / 3, gerbong: ger.getTotalIndices() / 3, bayangan: 2 }),
      siap: () => [lok, ger, bay].every(m => m.material.isReady(m, true)),
      buang() {
        scene.onBeforeRenderObservable.remove(mata);
        [lok, ger, bay, ud].forEach(m => m.dispose(false, true));
        derau.dispose();
      },
    };
  }
  return { pasang, FORMASI, P_LOK, P_GER, geoLok, geoGerbong };
})();
if (typeof window !== 'undefined') window.Kereta = Kereta;
