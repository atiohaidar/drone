// Benda garapan sawah.
import { bungkus, G, M } from './jaring.js';
import { C1, C2, C3 } from './dasar.js';
import { halus } from './sosok.js';

// ---------- kendaraan dan benda ----------
const besi = { g: G.diam, m: M.besi, c: bungkus(0.3, 0.3, 0.31) },
  hitam = { g: G.diam, m: M.karet, c: bungkus(0.075, 0.075, 0.08) },
  cat = { g: G.diam, m: M.cat, c: C1 },
  bambu = { g: G.diam, m: M.kayu, c: bungkus(0.68, 0.58, 0.34) };
const benda = {
  motor(b) {
    for (const z of [-0.6, 0.62])
      b.roda([0, 0.285, z], 0.245, 0.042, { m: M.karet, c: bungkus(0.07, 0.07, 0.075), rj: 0.009 }, 6);
    b.pipa(
      [
        [-0.82, 0.03, 0.03, 0, 0.72],
        [-0.74, 0.095, 0.065, 0, 0.68],
        [-0.45, 0.125, 0.105, 0, 0.62],
        [-0.1, 0.115, 0.105, 0, 0.55],
        [0.1, 0.085, 0.085, 0, 0.47],
        [0.22, 0.06, 0.06, 0, 0.42],
      ],
      { ...cat, sumbu: 'z', n: [10, 6, 3], s: [12, 8, 5], kotak: 2.6 },
    ); // buntut dan bodi samping
    b.pipa(
      [
        [-0.74, 0.06, 0.02, 0, 0.765],
        [-0.6, 0.125, 0.045, 0, 0.775],
        [-0.2, 0.125, 0.05, 0, 0.765],
        [0.06, 0.085, 0.045, 0, 0.735],
        [0.14, 0.03, 0.02, 0, 0.72],
      ],
      { ...hitam, sumbu: 'z', n: [8, 5, 3], s: [12, 8, 5], kotak: 3 },
    );
    b.lembar(
      b.q > 1 ? 2 : 6,
      b.q > 1 ? 2 : 5,
      (u, v) => {
        const a = (u - 0.5) * 2,
          w = 0.19 * (1 - 0.25 * v * v);
        return [a * w, 0.36 + v * 0.56, 0.43 + v * -0.1 - a * a * 0.1];
      },
      cat,
    ); // tameng kaki
    b.pipa(
      [
        [0.22, 0.05, 0.05, 0, 0.4],
        [0.36, 0.06, 0.13, 0, 0.55],
        [0.46, 0.06, 0.06, 0, 0.72],
      ],
      { ...cat, sumbu: 'z', n: [4, 3, 2], s: [8, 6, 4] },
    );
    b.kotak([0, 0.34, 0.0], [0.2, 0.2, 0.38], besi);
    b.rantai(
      [
        [0.13, 0.3, 0.12],
        [0.15, 0.22, -0.2],
        [0.16, 0.3, -0.78],
      ],
      0.036,
      { ...besi, c: bungkus(0.5, 0.5, 0.5) },
      0.045,
    );
    for (const s of [-1, 1]) {
      b.batang([s * 0.062, 0.285, 0.62], [s * 0.055, 0.8, 0.42], 0.02, besi);
      b.batang([s * 0.085, 0.285, -0.6], [s * 0.1, 0.62, -0.52], 0.022, besi);
      b.batang([0, 0.96, 0.33], [s * 0.3, 0.99, 0.22], 0.013, besi);
      b.batang([s * 0.27, 0.985, 0.235], [s * 0.37, 0.99, 0.185], 0.02, hitam);
      if (b.q < 2) {
        b.batang([s * 0.2, 0.985, 0.25], [s * 0.24, 1.13, 0.28], 0.006, hitam);
        b.bola([s * 0.25, 1.16, 0.28], [0.055, 0.035, 0.014], hitam);
      }
      b.batang([0, 0.3, 0.06], [s * 0.2, 0.29, 0.06], 0.013, hitam);
    }
    b.bola([0, 0.93, 0.38], [0.13, 0.1, 0.11], cat);
    b.bola([0, 0.93, 0.455], [0.085, 0.058, 0.05], { g: G.diam, m: M.lampu, c: bungkus(0.92, 0.92, 0.86) });
    b.bola([0, 0.7, -0.83], [0.06, 0.03, 0.025], { g: G.diam, m: M.lampu, c: bungkus(0.7, 0.06, 0.05) });
    b.lembar(
      b.q > 1 ? 3 : 8,
      1,
      (u, v) => {
        const a = -0.5 + u * 2.2;
        return [(v - 0.5) * 0.11, 0.285 + 0.315 * Math.sin(a), 0.62 + 0.315 * Math.cos(a)];
      },
      cat,
    );
    b.lembar(
      b.q > 1 ? 3 : 6,
      1,
      (u, v) => {
        const a = 1.2 + u * 1.7;
        return [(v - 0.5) * 0.12, 0.285 + 0.325 * Math.sin(a), -0.6 + 0.325 * Math.cos(a)];
      },
      hitam,
    );
  },
  sepeda(b) {
    for (const z of [-0.5, 0.54])
      b.roda([0, 0.33, z], 0.315, 0.017, { m: M.karet, c: bungkus(0.08, 0.08, 0.08), rj: 0.003 }, 10);
    const p = (a, c, r = 0.015, o = cat) => b.batang(a, c, r, o);
    p([0, 0.3, 0], [0, 0.8, -0.17]);
    p([0, 0.3, 0], [0, 0.74, 0.38]);
    p([0, 0.72, -0.14], [0, 0.8, 0.36]);
    for (const s of [-1, 1]) {
      p([s * 0.05, 0.33, -0.5], [0, 0.72, -0.14], 0.009);
      p([s * 0.05, 0.33, -0.5], [0, 0.3, 0], 0.01);
      p([s * 0.045, 0.33, 0.54], [0, 0.72, 0.4], 0.012);
      p([0, 0.98, 0.34], [s * 0.26, 1.02, 0.24], 0.011, besi);
      p([s * 0.2, 1.01, 0.27], [s * 0.3, 1.03, 0.2], 0.016, hitam);
      p([s * 0.06, 0.3, 0], [s * 0.1, 0.3 - s * 0.16, s * 0.05], 0.009, besi);
    }
    p([0, 0.72, 0.39], [0, 0.98, 0.34], 0.013, besi);
    b.pipa(
      [
        [-0.34, 0.07, 0.03, 0, 0.87],
        [-0.24, 0.085, 0.035, 0, 0.88],
        [-0.1, 0.03, 0.025, 0, 0.875],
        [-0.06, 0.015, 0.012, 0, 0.87],
      ],
      { ...hitam, sumbu: 'z', n: [4, 3, 2], s: [8, 6, 4] },
    );
    if (b.q < 2) {
      b.kotak([0, 0.7, -0.48], [0.14, 0.015, 0.34], besi);
      b.kotak([0, 0.8, 0.6], [0.3, 0.2, 0.22], { ...besi, m: M.anyam, c: bungkus(0.55, 0.55, 0.52) });
    }
  },
  traktor(b) {
    for (const x of [-0.42, 0.42]) {
      b.roda([x, 0.36, 0], 0.34, 0.022, { m: M.besi, c: bungkus(0.42, 0.34, 0.28), rj: 0.015 }, 8);
      b.roda([x * 1.4, 0.36, 0], 0.34, 0.02, { m: M.besi, c: bungkus(0.42, 0.34, 0.28), rj: 0.012 }, 8);
      for (let i = 0; i < 10; i++) {
        const a = i * 0.6283;
        b.batang(
          [x * 0.96, 0.36 + 0.34 * Math.sin(a), 0.34 * Math.cos(a)],
          [x * 1.44, 0.36 + 0.34 * Math.sin(a), 0.34 * Math.cos(a)],
          0.014,
          { g: G.roda, m: M.besi, c: bungkus(0.42, 0.34, 0.28), w: () => [1, 0], sendi: [0.36, 0, 0, 0] },
          0.014,
          3,
        );
      }
    }
    b.batang([-0.6, 0.36, 0], [0.6, 0.36, 0], 0.03, besi);
    b.kotak([0, 0.5, 0.02], [0.24, 0.34, 0.34], cat);
    b.kotak([0, 0.62, 0.46], [0.38, 0.34, 0.5], cat);
    b.kotak([0, 0.84, 0.44], [0.3, 0.1, 0.34], { ...cat, c: bungkus(0.2, 0.2, 0.2) });
    b.pipa(
      [
        [0.22, 0.17, 0.17, 0, 0.6],
        [0.3, 0.17, 0.17, 0, 0.6],
      ].map(r => [r[0], r[1], r[2], r[3], r[4]]),
      { ...besi, sumbu: 'z', n: [1, 1, 1], s: [14, 8, 5], ubah: p => [p[2] - 0.02, p[1], 0.46 + p[0]] },
    );
    b.batang([-0.12, 0.9, 0.55], [-0.12, 1.12, 0.55], 0.025, besi);
    b.kotak([0, 0.4, 0.6], [0.3, 0.05, 0.6], besi);
    for (const s of [-1, 1]) {
      b.rantai(
        [
          [s * 0.13, 0.55, -0.1],
          [s * 0.2, 0.78, -0.7],
          [s * 0.28, 0.96, -1.35],
          [s * 0.3, 0.98, -1.62],
        ],
        0.018,
        besi,
      );
      b.batang([s * 0.295, 0.975, -1.5], [s * 0.3, 0.98, -1.68], 0.025, hitam);
    }
    b.batang([-0.22, 0.8, -0.8], [0.22, 0.8, -0.8], 0.014, besi);
    b.kotak([0, 0.16, -0.62], [0.75, 0.03, 0.22], { ...besi, c: bungkus(0.4, 0.3, 0.22) }, 0.5);
    b.batang([0, 0.45, -0.15], [0, 0.18, -0.6], 0.03, besi);
  },
  orangan(b) {
    // orang-orangan sawah: palang bambu, kaus tua, kepala jerami bercaping
    b.batang([0, -0.1, 0], [0, 1.62, 0], 0.022, bambu);
    b.batang([-0.72, 1.28, 0], [0.72, 1.31, 0], 0.016, bambu);
    const kn = {
      g: G.kibar,
      m: M.kain,
      c: C1,
      tutup: false,
      w: p => [0.35 * halus(1.25, 0.75, p[1]) + 0.5 * halus(0.35, 0.7, Math.abs(p[0])) * 0.5, p[1] * 3],
      n: [8, 5, 2],
      s: [14, 9, 5],
    };
    b.pipa(
      [
        [1.38, 0.07, 0.05],
        [1.35, 0.2, 0.07],
        [1.2, 0.23, 0.1],
        [1.0, 0.23, 0.12],
        [0.78, 0.27, 0.15],
      ],
      kn,
    );
    for (const s of [-1, 1])
      b.pipa(
        [
          [0.14, 0.1, 0.11, 0, 1.28],
          [0.4, 0.095, 0.1, 0, 1.24],
          [0.62, 0.11, 0.13, 0, 1.2],
        ],
        { ...kn, sumbu: 'z', ubah: p => [p[2] * s, p[1], p[0]] },
      );
    b.bola([0, 1.53, 0], [0.105, 0.125, 0.105], { ...bambu, m: M.kain, c: bungkus(0.8, 0.72, 0.55) });
    b.pipa(
      [
        [1.79, 0.004, 0.004],
        [1.7, 0.14, 0.14],
        [1.61, 0.25, 0.25],
      ],
      { ...bambu, m: M.caping, c: bungkus(0.7, 0.58, 0.38), tutup: false, n: [4, 3, 2], s: [16, 9, 6] },
    );
    if (b.q < 2)
      for (let i = 0; i < 14; i++) {
        const s = i & 1 ? 1 : -1,
          a = i * 1.3;
        b.batang(
          [s * 0.6, 1.27, 0],
          [s * (0.76 + 0.05 * Math.sin(a)), 1.22 + 0.07 * Math.cos(a), 0.06 * Math.sin(a * 2)],
          0.005,
          { ...bambu, m: M.jerami, c: bungkus(0.8, 0.68, 0.4) },
          0.002,
          3,
        );
      }
  },
  bendera(b) {
    // tali penghalau burung: tiang bambu dan plastik berkibar, sepanjang 12 m searah x
    const n = b.q > 1 ? 4 : 8,
      T = [],
      y = t => 1.75 - 0.34 * (1 - (((t * 2) % 1) * 2 - 1) ** 2);
    for (let i = 0; i <= n; i++) T.push([-6 + (12 * i) / n, y(i / n >= 1 ? 0.99999 : i / n), 0]);
    for (const [x, k] of [
      [-6, 0.05],
      [0, -0.07],
      [6, 0.04],
    ])
      b.batang([x, -0.1, 0], [x + k, 2.0, k * 0.6], 0.019, bambu, 0.012);
    b.rantai(T, 0.004, { g: G.diam, m: M.halus, c: bungkus(0.55, 0.6, 0.62) });
    const W = [
      bungkus(0.86, 0.88, 0.9),
      bungkus(0.8, 0.16, 0.14),
      bungkus(0.9, 0.92, 0.93),
      bungkus(0.18, 0.38, 0.7),
      bungkus(0.92, 0.8, 0.25),
    ];
    for (let i = 0; i < 9; i++) {
      const x = -5.4 + i * 1.33,
        h = y((x + 6) / 12),
        L = 0.42 + 0.22 * ((i * 0.618) % 1),
        w = 0.13 + 0.06 * ((i * 0.37) % 1);
      b.lembar(b.q > 1 ? 1 : 2, b.q > 1 ? 2 : 6, (u, v) => [x + (u - 0.5) * w, h - v * L, 0], {
        g: G.kibar,
        m: M.plastik,
        c: W[i % 5],
        sendi: [h, 0, 0, 0],
        wuv: (u, v) => [v, i * 1.7 + u * 0.8],
      });
    }
  },
  panji(b) {
    b.batang([0, -0.1, 0], [0.06, 2.5, 0.03], 0.02, bambu, 0.01);
    b.lembar(
      b.q > 1 ? 2 : 8,
      b.q > 1 ? 1 : 3,
      (u, v) => [0.055 + u * 0.62, 2.44 - v * 0.4 * (1 - u * 0.35), 0.03],
      {
        g: G.kibar,
        m: M.plastik,
        c: C1,
        sendi: [2.4, 0, 0, 0],
        wuv: (u, v) => [u * 0.9, 3 + v * 0.7 + u * 3.5],
      },
    );
  },
  jerami(b) {
    // tumpukan jerami di sekeliling tiang: melorot dan menggembung di bawah, kakinya mencekung bekas dimakan ternak, permukaannya helai yang menggantung
    const K = [
        [1.36, 0.03],
        [1.3, 0.14],
        [1.17, 0.33],
        [0.97, 0.53],
        [0.72, 0.71],
        [0.45, 0.82],
        [0.25, 0.86],
        [0.1, 0.82],
        [-0.1, 0.76],
      ],
      ben = (a, y) =>
        1 +
        0.055 * Math.sin(a * 3 + 1.3 + y * 2.1) +
        0.035 * Math.sin(a * 7 - y * 5) +
        0.018 * Math.sin(a * 13 + y * 9),
      jari = y => {
        let i = 1;
        while (i < K.length - 1 && K[i][0] > y) i++;
        const [p, q] = [K[i - 1], K[i]];
        return p[1] + ((q[1] - p[1]) * (p[0] - y)) / (p[0] - q[0]);
      };
    b.pipa(
      K.map(([y, r]) => [y, r, r * 0.95]),
      {
        g: G.diam,
        m: M.jerami,
        c: bungkus(0.74, 0.625, 0.37),
        n: [18, 9, 4],
        s: [30, 14, 8],
        ubah: p => {
          const a = Math.atan2(p[2], p[0]),
            k = ben(a, p[1]);
          return [p[0] * k, p[1] + 0.035 * Math.sin(a * 2 + 0.7) * halus(0, 0.6, p[1]), p[2] * k];
        },
        ao: p => 0.42 + 0.58 * halus(-0.02, 0.42, p[1]),
      },
    );
    b.batang([0, 1.1, 0], [0.03, 1.62, 0.02], 0.018, bambu, 0.013);
    const W = [bungkus(0.8, 0.69, 0.41), bungkus(0.74, 0.63, 0.375), bungkus(0.7, 0.6, 0.38)];
    if (b.q < 2)
      for (let i = 0; i < (b.q ? 60 : 230); i++) {
        const a = i * 2.39996,
          t = (i * 0.7548) % 1,
          u = (i * 0.5698) % 1,
          h = 0.05 + 1.24 * t * t * 0.55 + 1.24 * t * 0.45,
          L = 0.14 + 0.22 * u,
          k = ben(a, h),
          h2 = h - L * (0.72 + 0.2 * u),
          a2 = a + (u - 0.5) * 0.22,
          R = jari(h) * k * 0.985,
          R2 = jari(Math.max(-0.05, h2)) * ben(a2, h2) + 0.02 + 0.1 * ((i * 0.4142) % 1) ** 2;
        b.batang(
          [Math.cos(a) * R, h, Math.sin(a) * R * 0.95],
          [Math.cos(a2) * R2, h2, Math.sin(a2) * R2 * 0.95],
          b.q ? 0.01 : 0.0065,
          { g: G.diam, m: M.jerami, c: W[i % 3], ao: p => 0.62 + 0.38 * halus(0, 0.4, p[1]) },
          b.q ? 0.006 : 0.0038,
          3,
        );
      }
  },
  karung(b) {
    // tiga karung plastik kusam yang melorot: badan gepeng, berkerut ke arah ikatan, yang atas menggantung di celah dua yang bawah
    [
      [-0.33, 0.125, 0.02, 0.1],
      [0.35, 0.122, -0.05, -0.15],
      [0.02, 0.335, 0, 0.3],
    ].forEach(([x, y, z, a], i) =>
      b.pipa(
        [
          [-0.47, 0.15, 0.012],
          [-0.445, 0.165, 0.04],
          [-0.37, 0.225, 0.09],
          [-0.2, 0.262, 0.122],
          [0.05, 0.27, 0.128],
          [0.26, 0.25, 0.112],
          [0.36, 0.165, 0.078],
          [0.405, 0.062, 0.04],
          [0.425, 0.05, 0.034],
          [0.465, 0.105, 0.03],
          [0.5, 0.125, 0.01],
        ],
        {
          sumbu: 'z',
          g: G.diam,
          m: M.karung,
          c: [bungkus(0.84, 0.825, 0.76), bungkus(0.78, 0.765, 0.685), bungkus(0.88, 0.87, 0.81)][i],
          n: [18, 8, 4],
          s: [20, 10, 6],
          kotak: 2.9,
          ubah: p => {
            const c = Math.cos(a),
              s = Math.sin(a),
              u = halus(0.05, 0.4, Math.abs(p[2] - 0.02)),
              w = Math.atan2(p[1], p[0]),
              k = 1 + 0.018 * Math.sin(p[2] * 13 + i * 2 + p[0] * 5) + 0.075 * u * Math.sin(w * 9 + i),
              X = p[0] * k,
              Y =
                p[1] * (1 + 0.06 * Math.sin(p[2] * 11 + X * 13 + i * 3)) -
                (i === 2 ? 0.62 * X * X + 0.1 * p[2] * p[2] : 0.1 * u * 0.3);
            return [x + X * c + p[2] * s, y + Y, z - X * s + p[2] * c];
          },
          ao: p => 0.42 + 0.58 * halus(-0.02, 0.22, p[1]),
        },
      ),
    );
  },
  layang(b) {
    const f = (x, y) => [x, y, -0.12 * x * x],
      o = { g: G.layang, m: M.plastik, c: C1 },
      n = b.q > 1 ? 2 : 6;
    for (const s of [-1, 1]) {
      b.lembar(
        n,
        3,
        (u, v) => {
          const x = s * u * 0.55;
          return f(x, 0.42 * (1 - u) * (1 - v) + 0.1 * u * (1 - v) - (0.62 * (1 - u) - 0.1 * u) * v);
        },
        { ...o, c: s > 0 ? C1 : C2 },
      );
    }
    b.batang([0, 0.42, 0.01], [0, -0.64, 0.01], 0.006, { ...o, m: M.kayu, c: bungkus(0.6, 0.5, 0.3) });
    b.lembar(1, b.q > 1 ? 6 : 16, (u, v) => [(u - 0.5) * 0.07 * (1 - v * 0.4), -0.62 - v * 3.2, 0], {
      ...o,
      c: C3,
      wuv: (u, v) => [v, 1],
    });
  },
  benang(b) {
    const n = b.q ? 14 : 28;
    b.lembar(1, n, (u, v) => [u * 2 - 1, v, 0], { g: G.benang, m: M.benang, c: bungkus(0.86, 0.87, 0.88) });
  },
  tenggeran(b) {
    b.kotak([0, 0.42, 0], [1.6, 0.05, 0.42], bambu);
    for (const x of [-0.65, 0.65])
      for (const z of [-0.15, 0.15]) b.batang([x, -0.05, z], [x, 0.42, z], 0.025, bambu);
  },
};

export { benda };
