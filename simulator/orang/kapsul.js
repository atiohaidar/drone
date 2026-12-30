// Sosok sederhana untuk jarak jauh.
import { G } from './jaring.js';
import { SD } from './sosok.js';

// kapsul bayangan: [anggota, x1,y1,z1, x2,y2,z2, jari-jari, opsi]
const kO = s => ({ sendi: SD.kaki, sisi: s }),
  KAP = {
    orang: h => {
      const L = [];
      for (const s of [-1, 1]) {
        L.push(
          [
            G.kaki,
            s * 0.088,
            0.87,
            0,
            0.5,
            0.5,
            s * 0.088,
            0.5,
            0.004,
            0.5,
            0.5,
            0.072,
            SD.kaki,
            s,
            [1, 0],
            [1, 0],
          ],
          [
            G.kaki,
            s * 0.088,
            0.44,
            0.004,
            0,
            0,
            s * 0.088,
            0.05,
            0.03,
            0,
            0,
            0.046,
            SD.kaki,
            s,
            [1, 1],
            [1, 1],
          ],
        );
        L.push([
          G.tangan,
          s * 0.19,
          1.36,
          0,
          0,
          0,
          s * 0.19,
          0.72,
          0,
          0,
          0,
          0.04,
          SD.tangan,
          s,
          [1, 0],
          [1, 1],
        ]);
      }
      L.push([G.badan, 0, 0.92, 0, 0, 0, 0, 1.33, 0, 0, 0, 0.135, [0, 0, 0, 0], 0, [0, 0], [0, 0]]);
      L.push([
        G.kepala,
        0,
        h > 0.15 ? 1.64 : 1.56,
        0,
        0,
        0,
        0,
        h > 0.15 ? 1.66 : 1.6,
        0,
        0,
        0,
        h,
        SD.kepala,
        0,
        [1, 0],
        [1, 0],
      ]);
      return L;
    },
    kaki4: S => {
      const L = [];
      for (const s of [-1, 1])
        for (const d of [0, 1]) {
          const [z, x] = d ? S.kakiDepan : S.kakiBelakang;
          L.push([
            G.kaki4,
            x * s,
            S.pinggul,
            z,
            0,
            0,
            x * s,
            0.03,
            z,
            0,
            0,
            S.rk[2] * 1.15,
            [S.pinggul, z, S.lutut, z],
            s * (d ? 1 : 2),
            [1, 0],
            [1, 1],
          ]);
        }
      const m = S.badan,
        a = m[2],
        c = m[m.length - 3],
        J = S.sendiLeher,
        h = S.kepala,
        l = S.leher[2],
        ls = S.sumbuLeher === 'z' ? [l[4], l[0]] : [l[0], l[4]];
      L.push([
        G.badan4,
        0,
        a[4],
        a[0] + S.r * 0.3,
        0,
        0,
        0,
        c[4],
        c[0] - S.r * 0.2,
        0,
        0,
        S.r * 0.98,
        [0, 0, 0, 0],
        0,
        [0, 0],
        [0, 0],
      ]);
      L.push([G.leher4, 0, J[0], J[1], 0, 0, 0, ls[0], ls[1], 0, 0, l[1], J, 0, [0, 0], [1, 0]]);
      L.push([
        G.leher4,
        0,
        h[3][4],
        h[3][0],
        0,
        0,
        0,
        h[h.length - 2][4],
        h[h.length - 2][0],
        0,
        0,
        S.r * 0.3,
        J,
        0,
        [1, 0],
        [1, 0],
      ]);
      return L;
    },
    unggas: S => {
      const b = S.badan,
        r = b[2][1];
      return [
        [G.badan4, 0, b[2][4], b[1][0], 0, 0, 0, b[3][4], b[3][0], 0, 0, r, [0, 0, 0, 0], 0, [0, 0], [0, 0]],
        [
          G.badan4,
          0,
          S.pangkal[0],
          S.pangkal[1],
          0,
          0,
          ...S.kepala,
          0,
          0,
          0.024,
          [0, 0, 0, 0],
          0,
          [0, 0],
          [0, 0],
        ],
        ...[-1, 1].map(s => [
          G.kakiU,
          s * S.xk,
          S.tk,
          S.zk,
          0,
          0,
          s * S.xk,
          0,
          S.zk,
          0,
          0,
          0.012,
          [S.tk, S.zk, 0, 0],
          s,
          [1, 0],
          [1, 0],
        ]),
      ];
    },
    benda: L =>
      L.map(l => [
        G.diam,
        l[0],
        l[1],
        l[2],
        0,
        0,
        l[3],
        l[4],
        l[5],
        0,
        0,
        l[6],
        [0, 0, 0, 0],
        0,
        [0, 0],
        [0, 0],
      ]),
  };

export { KAP };
