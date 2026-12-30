// Mobil, truk, motor, dan alat berat.
import { P1 } from './dasar.js';
import { KACA_K, Geo } from './geo.js';

// ---------- kendaraan ----------
// Satu Geo berisi 10 jenis (g.mulai = rentang titik tiap jenis), menghadap +x. 0 minibus, 1 sedan, 2 truk boks, 3 truk terpal, 4 bus, 5 tangki, 6 truk molen, 7 bus beratap hitam, 8 truk jungkit karat, 9 truk pompa beton, 10 sampai 14 lihat akhir fungsi
const KACA = [0.1, 0.12, 0.14],
  BAN = [0.09, 0.09, 0.1];
// jauh = 1: bentuk sedang, 2: bentuk sederhana di bawah 150 segitiga. Ukuran dan warnanya sama; dipakai menurut besar satu titik layar di jarak itu (PINDAH)
function kendaraan(g = new Geo(), jauh = 0) {
  const RK = jauh > 1 ? [0.28, 0.46, 2] : [0.16, 0.3, 1];
  if (jauh) g.ringkas(...RK);
  g.padat = 0.25;
  const C = [1, 1, 1],
    mulai = []; // padat: batang ditebalkan di sini, bukan di GPU
  // warna C dikali tint instance; bahan tetap memakai k = 0,25
  const tetap = 0.25,
    B = (x, y, z, w, h, d, t, o = {}) =>
      g.kotak(x, y, z, w, h, d, 'px', { t, k: o.k ?? 0, muka: o.muka || 'fbrlt', gelap: o.g || 0.8 });
  // mobil dari profil samping: [x, y] titik atas badan depan->belakang; kaca = bagian yang menyempit ke atap
  const Q = (A, b, c, d, t, k = 0, o = {}) => g.q(A, b, c, d, 'px', { t, k, ...o }),
    kode = (id, f, U) => {
      const a = g.p.length / 3;
      f();
      for (let i = a; i < g.p.length / 3; i++) {
        const [u, v] = U(g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]);
        g.u[i * 2] = id * 20 + 10 + u;
        g.u[i * 2 + 1] = v;
      }
    },
    bayang = (L, W) =>
      Q(
        [-L / 2, 0.03, -W / 2],
        [L / 2, 0.03, -W / 2],
        [L / 2, 0.03, W / 2],
        [-L / 2, 0.03, W / 2],
        [0.21, 0.21, 0.215],
        0.8,
        { n: [0, 1, 0] },
      );
  const mobil = (L, W, y0, yk, x0, x1, a0, a1, yt) => {
    const z = W / 2,
      zb = z * 0.93,
      zi = z * 0.78,
      X = L / 2,
      ym = y0 + (yk - y0) * 0.55,
      kap = yk - 0.1;
    bayang(L + 0.5, W + 0.5);
    for (const s of [1, -1]) {
      const P = (x, y, q) => [x * s, y, q * s],
        q = (p, y, w) => (s > 0 ? [p, y, w] : [p, y, -w]),
        S4 = (A, b, c, d, t, k, o) => (s > 0 ? Q(A, b, c, d, t, k, o) : Q(b, A, d, c, t, k, o));
      void P;
      S4(q(-X + 0.08, ym, z), q(X - 0.1, ym, z), q(X - 0.2, y0, zb), q(-X + 0.15, y0, zb), C, 0, {
        gelap: 0.6,
      });
      S4(q(-X + 0.1, yk, zb), q(X - 0.3, kap, zb), q(X - 0.1, ym, z), q(-X + 0.08, ym, z), C);
      S4(
        q(a0 + 0.1, yt - 0.06, zi),
        q(a1 - 0.1, yt - 0.06, zi),
        q(x1 - 0.16, yk, zb),
        q(x0 + 0.12, yk, zb),
        KACA,
        KACA_K,
      );
    }
    Q([X, ym, z], [X, ym, -z], [X - 0.15, y0, -zb], [X - 0.15, y0, zb], C, 0, { gelap: 0.5 });
    Q([X - 0.3, kap, zb], [X - 0.3, kap, -zb], [X, ym, -z], [X, ym, z], C, 0, { gelap: 0.85 });
    Q([-X, ym, -z], [-X, ym, z], [-X + 0.12, y0, zb], [-X + 0.12, y0, -zb], C, 0, { gelap: 0.5 });
    Q([-X + 0.1, yk, -zb], [-X + 0.1, yk, zb], [-X, ym, z], [-X, ym, -z], C);
    Q([x1, yk, -zb], [X - 0.3, kap, -zb], [X - 0.3, kap, zb], [x1, yk, zb], C);
    Q([-X + 0.1, yk, -zb], [x0, yk, -zb], [x0, yk, zb], [-X + 0.1, yk, zb], C);
    Q([a1, yt - 0.03, zi], [a1, yt - 0.03, -zi], [x1, yk, -zb], [x1, yk, zb], KACA, KACA_K);
    Q([a0, yt - 0.03, -zi], [a0, yt - 0.03, zi], [x0, yk, zb], [x0, yk, -zb], KACA, KACA_K);
    Q([a0, yt, -zi], [a1, yt, -zi], [a1, yt, zi], [a0, yt, zi], C);
    for (const s of [1, -1]) {
      const l = (x, y, w, t) =>
        Q(
          [x, y + 0.1, s * z * 0.92],
          [x, y + 0.1, s * z * 0.56],
          [x, y - 0.06, s * z * 0.56],
          [x, y - 0.06, s * z * 0.92],
          t,
          tetap,
          { uk: 0.3 },
        );
      l(X + 0.015, ym - 0.02, 0, [0.86, 0.87, 0.85]);
      l(-X - 0.015, ym + 0.02, 0, [0.5, 0.07, 0.06]);
      const e = (a0 + 0.1 + a1 - 0.1) / 2;
      Q(
        [e, yt - 0.06, s * (zi + 0.012)],
        [e + 0.09, yt - 0.06, s * (zi + 0.012)],
        [e + 0.09, yk, s * (zb + 0.012)],
        [e, yk, s * (zb + 0.012)],
        C,
        0,
        { uk: 0.3 },
      );
    }
    Q(
      [X + 0.012, ym - 0.12, -0.42],
      [X + 0.012, ym - 0.12, 0.42],
      [X - 0.06, y0 + 0.14, 0.42],
      [X - 0.06, y0 + 0.14, -0.42],
      [0.13, 0.13, 0.14],
      tetap,
      { uk: 0.4 },
    );
  };
  // roda segi delapan: muka luar gelap dengan pelek terang, tapak dari kotak sempit
  const bundar = (x, r, z) => {
    if (r > 0.4) (g.tapak ||= []).push([mulai.length, x, r, z]);
    const besar = r > 0.4,
      w = besar ? 0.56 : 0.22,
      n = jauh ? 11 : besar ? 16 : 14,
      Z = z + (besar ? 0.045 : 0.03);
    for (const s of [1, -1]) {
      kode(
        besar ? 1 : 8,
        () => g.cakram(x, r, Z * s, r, n, P1, s, { k: tetap, uk: jauh ? r : r * 1.2 }),
        (X, Y) => [(X - x) / r, (Y - r) / r],
      );
      const p = (a, e) => [x + Math.cos(a) * r, r + Math.sin(a) * r, s * (Z - e * w)];
      if (jauh) {
        if (besar && jauh < 2)
          for (const [a, b] of [
            [3.7, 2.4],
            [2.4, 0.75],
            [0.75, -0.55],
          ])
            g.q(p(a, 0), p(b, 0), p(b, 1), p(a, 1), 'px', {
              t: BAN,
              k: tetap,
              n: [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0],
              uk: 1,
            });
        continue;
      }
      for (let k = 0; k < n; k++) {
        const S = j => (j / n) * 6.28318 + 0.3,
          a = S(k),
          b = S(k + 1),
          m = (a + b) / 2,
          N = q => [Math.cos(q), Math.sin(q), 0];
        if (Math.sin(m) < -0.6 || Math.sin(m) > 0.75) continue;
        g.q(p(b, 0), p(a, 0), p(a, 1), p(b, 1), 'px', {
          t: BAN,
          k: tetap,
          nn: [N(b), N(a), N(a), N(b)],
          uk: r,
        });
      }
    }
  }; // tapak di bawah dan di balik spatbor tidak terlihat
  const roda = (...x) => {
      const xm = Math.max(...x);
      if (jauh < 2 && xm > 2)
        for (const s of [1, -1])
          g.cakram(xm, 0.68, 1.206 * s, 0.6, 12, [0.05, 0.05, 0.05], s, { k: tetap, uk: 0.7 });
      if (jauh > 1) {
        const a = Math.min(...x) - 0.48;
        Q([a, 0.95, -1.2], [a, 0.95, 1.2], [a, 0.1, 1.2], [a, 0.1, -1.2], BAN, tetap, { n: [-1, 0, 0] });
      }
      for (const a of x) {
        bundar(a, 0.5, 1.22);
        if (jauh) continue;
        B(a, 0.4, 0, 0.2, 0.2, 1.7, BAN, { k: tetap, muka: 'rl' });
        for (const s of [1, -1])
          Q(
            [a - 0.62, 1.08, s * 0.7],
            [a + 0.62, 1.08, s * 0.7],
            [a + 0.62, 1.08, s * 1.24],
            [a - 0.62, 1.08, s * 1.24],
            [0.13, 0.13, 0.14],
            tetap,
            { n: [0, 1, 0], uk: 0.6 },
          );
      }
    },
    rodaK = (...x) => {
      for (const a of x) {
        bundar(a, 0.32, 0.88);
      }
    };
  const kabin = (x, w = 1.9, h = 2.1, rangka = 1) => {
    {
      const Uk = (X, Y) => [X - x, Y - m],
        a = x - w / 2,
        b = x + w / 2,
        y0 = 0.7,
        m = 0.7 + h * 0.48,
        y1 = 0.7 + h,
        z = 1.15,
        zi = 1.06,
        d = b - 0.22,
        e0 = jauh > 1 ? 0 : 0.17,
        yk = y1 - 0.19; // sudut depan dan tepi atap membulat: tiap tingkat [y, x muka, setengah lebar]
      {
        const L = [
            [y0, b - 0.03, z - 0.02],
            [m, b, z],
            [yk, d, zi],
            [y1, d - 0.17, zi - 0.1],
          ],
          G = [0.78, 1, 1],
          ny = [0, 0.12, 0.7];
        for (let i = 0; i < 3; i++) {
          const [Y0, X0, Z0] = L[i],
            [Y1, X1, Z1] = L[i + 1],
            g1 = { gelap: G[i] };
          for (const s of [1, -1]) {
            kode(
              7,
              () =>
                Q([a, Y1, Z1 * s], [X1 - e0, Y1, Z1 * s], [X0 - e0, Y0, Z0 * s], [a, Y0, Z0 * s], C, 0, {
                  ...g1,
                  n: [0, ny[i], s],
                }),
              Uk,
            );
            if (e0) {
              const S = [0, ny[i], s],
                F = [1, ny[i], 0];
              kode(
                5,
                () =>
                  Q(
                    [X1 - e0, Y1, Z1 * s],
                    [X1, Y1, (Z1 - e0) * s],
                    [X0, Y0, (Z0 - e0) * s],
                    [X0 - e0, Y0, Z0 * s],
                    C,
                    0,
                    { ...g1, nn: [S, F, F, S] },
                  ),
                (X, Y, Z) => [
                  Math.sign(Z) *
                    (Math.abs(Z) > (Y > yk + 0.01 ? zi - 0.1 : Y > m + 0.01 ? zi : z - 0.02) - 0.01
                      ? 1.22
                      : Math.abs(Z)),
                  Y - m,
                ],
              );
            }
          }
          kode(
            5,
            () =>
              Q([X1, Y1, Z1 - e0], [X1, Y1, e0 - Z1], [X0, Y0, e0 - Z0], [X0, Y0, Z0 - e0], C, 0, {
                ...g1,
                n: [1, ny[i], 0],
              }),
            (X, Y, Z) => [Z, Y - m],
          );
        }
      }
      for (const s of [1, -1]) {
        g.batang(
          [b - 0.1, m + 0.5, s * z],
          [b + 0.18, m + 0.55, s * 1.36],
          0.035,
          [0.12, 0.12, 0.12],
          3,
          0.2,
        );
        B(b + 0.18, m + 0.1, s * 1.38, 0.07, 0.46, 0.2, [0.11, 0.11, 0.12], { k: tetap, uk: 0.35 });
        Q(
          [b + 0.143, m + 0.53, s * 1.38 - 0.085],
          [b + 0.143, m + 0.53, s * 1.38 + 0.085],
          [b + 0.143, m + 0.13, s * 1.38 + 0.085],
          [b + 0.143, m + 0.13, s * 1.38 - 0.085],
          KACA,
          KACA_K,
          { n: [-1, 0, 0], uk: 0.3 },
        );
        B(a + 0.95, 0.42, s * 1.12, 0.5, 0.06, 0.2, [0.3, 0.3, 0.3], { k: tetap, uk: 0.3 });
      }
      Q([a, y1, 0.1 - zi], [d - 0.17, y1, 0.1 - zi], [d - 0.17, y1, zi - 0.1], [a, y1, zi - 0.1], C);
      Q([a, yk, -zi], [a, yk, zi], [a, y0, z], [a, y0, -z], C, 0, { gelap: 0.7 });
      Q([a, y1, 0.1 - zi], [a, y1, zi - 0.1], [a, yk, zi], [a, yk, -zi], C, 0, { uk: 0.8 });
      const e = 0.015,
        u = t => [d + (b - d) * t + e, yk + (m - yk) * t],
        A = u(0.05),
        D = u(0.93);
      kode(
        5,
        () =>
          Q([A[0], A[1], 0.87], [A[0], A[1], -0.87], [D[0], D[1], -0.96], [D[0], D[1], 0.96], KACA, KACA_K),
        (X, Y, Z) => [Math.sign(Z), (Y - D[1]) / (A[1] - D[1])],
      );
      for (const s of [1, -1]) {
        const f = (X, t) => [X, yk + (m - yk) * t, s * (zi + (z - zi) * t + 0.012)];
        const [G1, G2, G3, G4] = [
          f(a + 0.32, 0.06),
          f(d - e0 - 0.06, 0.06),
          f(b - e0 - 0.06, 0.92),
          f(a + 0.32, 0.92),
        ];
        kode(7, () => (s > 0 ? Q(G1, G2, G3, G4, KACA, KACA_K) : Q(G2, G1, G4, G3, KACA, KACA_K)), Uk);
      }
    }
    kode(
      6,
      () => B(x + 0.06, 0.5, 0, w, 0.5, 2.36, P1, { k: tetap, muka: 'frl', g: 1 }),
      (X, Y, Z) => [Z, Y - 0.5],
    );
    if (rangka || jauh < 2) B(x - 3.4, 0.62, 0, 5.6, 0.35, 1, [0.16, 0.16, 0.17], { k: tetap, muka: 'fbrl' });
  };
  const tandaiNanti = [],
    tandai = f => {
      const a = g.p.length / 3;
      f();
      mulai.push([a, g.p.length / 3]);
    };
  tandai(() => {
    mobil(4.4, 1.72, 0.3, 1.05, -2.1, 1.45, -1.85, 0.55, 1.72);
    rodaK(-1.35, 1.4);
  });
  tandai(() => {
    mobil(4.4, 1.74, 0.26, 0.92, -1.55, 1.1, -0.85, 0.25, 1.45);
    rodaK(-1.35, 1.4);
  });
  tandai(() => {
    bayang(8.6, 2.9);
    kabin(3.1);
    {
      const bk = muka => B(-1, 0.95, 0, 5.9, 2.5, 2.4, [0.79, 0.79, 0.76], { k: tetap, muka, g: 0.92 });
      kode(
        9,
        () => bk('fb'),
        (X, Y) => [X + 3.95, Y - 0.95],
      );
      kode(
        11,
        () => bk('l'),
        (X, Y, Z) => [Z, Y - 0.95],
      );
      bk('rt');
    }
    roda(-2.4, 2.9);
  });
  tandai(() => {
    bayang(9.2, 2.9);
    kabin(3.4, 1.9, 1.9);
    kode(
      10,
      () => B(-1, 0.9, 0, 6.6, 1.5, 2.4, C, { muka: 'fb' }),
      (X, Y) => [X + 4.24, Y - 0.9],
    );
    kode(
      10,
      () => B(-1, 0.9, 0, 6.6, 1.5, 2.4, C, { muka: 'l' }),
      (X, Y, Z) => [Z + 3.72, Y - 0.9],
    );
    B(-1, 0.9, 0, 6.6, 1.5, 2.4, C, { muka: 'rt' });
    {
      const TP = [0.47, 0.47, 0.42],
        F = [
          [-1.25, 2.1],
          [-1.235, 2.5],
          [-0.86, 2.92],
          [0, 3.09],
          [0.86, 2.92],
          [1.235, 2.5],
          [1.25, 2.1],
        ],
        nu = jauh ? (jauh > 1 ? 1 : 3) : 14,
        nv = jauh > 1 ? 4 : 6,
        J = jauh > 1 ? [0, 1, 3, 5, 6] : [0, 1, 2, 3, 4, 5, 6]; // terpal menggantung di antara tujuh busur, tepi bawahnya bergelombang
      g.kisi(
        nu,
        nv,
        (u, v) => {
          const [z, y] = F[J[Math.round(v * nv)]],
            k = Math.round(u * nu) & 1,
            tp = v === 0 || v === 1;
          return [
            -4.34 + 6.68 * u,
            y - (jauh ? 0 : tp ? 0.06 * Math.sin(u * 23) : k * 0.05),
            z * (jauh || !k ? 1 : tp ? 1.012 : 0.965),
          ];
        },
        TP,
        tetap,
        1.2,
        {
          n: (u, v) => {
            const a = (v - 0.5) * 3.0;
            return [0, Math.cos(a), Math.sin(a)];
          },
          t: (u, v) =>
            TP.map(
              q => q * (jauh ? 0.97 : (Math.round(u * nu) & 1 ? 0.9 : 1.05) * (v < 0.1 || v > 0.9 ? 0.8 : 1)),
            ),
        },
      );
      for (const x of [-4.31, 2.31])
        for (let k = 0; k < 6; k++) {
          const p = j => [x, F[j][1], F[j][0]];
          g.s3(
            [x, 2.1, 0],
            p(k),
            p(k + 1),
            'px',
            [
              [0, 0],
              [1, 1],
              [0, 1],
            ],
            { t: TP.map(v => v * 0.75), k: tetap, n: [Math.sign(x), 0, 0] },
          );
        }
    }
    roda(-3, -1.8, 3.2);
  });
  // bus: badan bersudut serong, deret jendela kaca bertiang, kaca depan besar, lampu, pintu
  for (const A of [0, 1])
    tandaiNanti.push(() => {
      const T = A ? [0.17, 0.17, 0.18] : C,
        kt = A ? tetap : 0,
        X = 5.8,
        z = 1.25,
        G = [0.1, 0.1, 0.11],
        e0 = jauh > 1 ? 0 : 0.21;
      bayang(12.2, 3);
      if (e0)
        for (const s of [1, -1])
          for (const e of [1, -1]) {
            const V = [
                [X - e0, 0.4, z - 0.04, X, 0.4],
                [X - e0, 1.55, z, X, 1.35],
                [X - e0, 2.75, z - 0.08, X - 0.1, 2.72],
                [X - e0, 3.0, z - 0.12, X - 0.12, 3.0],
                [X - 0.3, 3.22, z - 0.42, X - 0.3, 3.22],
              ],
              ny = [0, 0.05, 0.25, 0.8];
            for (let i = 0; i < 4; i++) {
              const [a0, b0, c0, d0, f0] = V[i],
                [a1, b1, c1, d1, f1] = V[i + 1],
                S = [0, ny[i], s],
                F = [e, ny[i], 0],
                q = () =>
                  Q(
                    [a1 * e, b1, c1 * s],
                    [d1 * e, f1, (i > 2 ? c1 : c1 - e0) * s],
                    [d0 * e, f0, (c0 - e0) * s],
                    [a0 * e, b0, c0 * s],
                    i > 1 ? T : C,
                    i > 1 ? kt : 0,
                    { nn: [S, F, F, S], ...(i ? {} : { gelap: 0.75 }) },
                  );
              i > 1
                ? q()
                : kode(e > 0 ? 3 : 4, q, (X, Y, Z) => [Math.sign(Z) * (Math.abs(Z) > 1.1 ? 1.34 : 1.04), Y]);
            }
          } // tiang sudut sewarna badan, jadi kaca depan dan kaca samping berakhir lurus
      for (const s of [1, -1]) {
        const q = (a, b, y1, z1, y0, z0, t, k, o) => {
          const A1 = [a, y1, z1 * s],
            B1 = [b, y1, z1 * s],
            C1 = [b, y0, z0 * s],
            D1 = [a, y0, z0 * s];
          s > 0 ? Q(A1, B1, C1, D1, t, k, o) : Q(B1, A1, D1, C1, t, k, o);
        };
        kode(
          2,
          () => {
            q(-X + e0, X - e0, 1.55, z, 0.4, z - 0.04, C, 0, { gelap: 0.75 });
            q(-X + e0, X - e0, 2.75, z - 0.08, 1.55, z, KACA, KACA_K);
          },
          (X, Y) => [X, Y],
        );
        q(-X + e0, X - e0, 3.0, z - 0.12, 2.75, z - 0.08, T, kt);
        q(-X + 0.3, X - 0.3, 3.22, z - 0.42, 3.0, z - 0.12, T, kt);
        g.batang([X - 0.1, 2.6, s * 1.12], [X + 0.3, 2.45, s * 1.34], 0.05, G, 3, 0.3);
        B(X + 0.28, 1.98, s * 1.36, 0.08, 0.48, 0.22, G, { k: tetap, uk: 0.35 });
        Q(
          [X + 0.238, 2.43, s * 1.36 - 0.09],
          [X + 0.238, 2.43, s * 1.36 + 0.09],
          [X + 0.238, 2.01, s * 1.36 + 0.09],
          [X + 0.238, 2.01, s * 1.36 - 0.09],
          KACA,
          KACA_K,
          { n: [-1, 0, 0], uk: 0.3 },
        );
      }
      for (const e of [1, -1]) {
        const f = (y1, y0, x1, x0, a, b, t, k, o) => {
          const P = [
            [e * x1, y1, e * a],
            [e * x1, y1, -e * a],
            [e * x0, y0, -e * b],
            [e * x0, y0, e * b],
          ];
          Q(...P, t, k, o);
        };
        kode(
          e > 0 ? 3 : 4,
          () => {
            f(1.35, 0.4, X, X, z - e0, z - 0.04 - e0, C, 0, { gelap: 0.75 });
            f(2.72, 1.35, X - 0.1, X, z - 0.08 - e0, z - e0, KACA, KACA_K);
          },
          (X, Y, Z) => [e0 ? Z : Z * 0.84, Y],
        );
        f(3.0, 2.72, X - 0.12, X - 0.1, z - 0.12 - e0, z - 0.08 - e0, T, kt);
        f(3.22, 3.0, X - 0.3, X - 0.12, z - 0.42, z - 0.12 - e0, T, kt);
      }
      Q(
        [-X + 0.3, 3.22, -z + 0.42],
        [X - 0.3, 3.22, -z + 0.42],
        [X - 0.3, 3.22, z - 0.42],
        [-X + 0.3, 3.22, z - 0.42],
        T,
        kt,
      );
      for (const x of [-3, 2.2])
        B(x, 3.2, 0, 1.9, 0.2, 1.4, A ? [0.26, 0.26, 0.27] : [0.8, 0.82, 0.83], { k: tetap });
      roda(-3.4, 3.6);
    });
  tandai(tandaiNanti[0]);
  const tabung = (x0, x1, y, r, n, t, k, ujung = r * 0.8) => {
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * 6.28318,
        b = ((i + 1.5) / n) * 6.28318,
        p = (x, R, q, Y) => [x, Y + Math.sin(q) * R, Math.cos(q) * R];
      for (const [u, v, ru, rv, yu, yv, w] of Array.isArray(x0) ? x0 : [[x0, x1, r, r, y, y, t]])
        g.q(p(u, ru, a, yu), p(v, rv, a, yv), p(v, rv, b, yv), p(u, ru, b, yu), 'px', {
          t: w,
          k: w === C ? 0 : tetap,
          n: [0, Math.sin((a + b) / 2), Math.cos((a + b) / 2)],
        });
    }
  };
  tandai(() => {
    bayang(10.4, 2.9);
    kabin(4.2);
    tabung(
      [
        [-4.6, -4.4, 0.3, 1.05, 2.1, 2.1, C],
        [-4.4, 2.9, 1.05, 1.05, 2.1, 2.1, C],
        [2.9, 3, 1.05, 0.3, 2.1, 2.1, C],
      ],
      0,
      0,
      0,
      jauh > 1 ? 7 : 10,
    );
    B(-0.8, 0.7, 0, 7.6, 0.4, 2.1, [0.2, 0.2, 0.21], { k: tetap });
    roda(-3.6, -2.4, 3.8);
  });
  const molen = pita => {
    bayang(9, 2.9);
    kabin(3.4, 1.9, 2.2, 0);
    B(-0.8, 0.8, 0, 7, 0.35, 2, [0.22, 0.22, 0.24], { k: tetap, muka: jauh > 1 ? 'brlt' : 'fbrlt' });
    const N = jauh ? (jauh > 1 ? 8 : 12) : 18,
      DR =
        jauh > 1
          ? [
              [-4.1, 0.74, 3.05],
              [-2.3, 1.23, 2.6],
              [-0.2, 1.21, 2.35],
              [1.95, 0.42, 2],
            ]
          : jauh
            ? [
                [-4.1, 0.72, 3.05],
                [-3, 1.1, 2.77],
                [-1.4, 1.24, 2.5],
                [-0.2, 1.18, 2.35],
                [0.9, 0.95, 2.21],
                [1.95, 0.35, 2],
              ]
            : [
                [-4.1, 0.72, 3.05],
                [-3.5, 0.97, 2.89],
                [-2.6, 1.17, 2.67],
                [-1.4, 1.24, 2.5],
                [-0.2, 1.18, 2.35],
                [0.9, 0.95, 2.21],
                [1.6, 0.66, 2.08],
                [1.95, 0.3, 2],
              ],
      SL = i => {
        const a = DR[Math.max(0, i - 1)],
          b = DR[Math.min(DR.length - 1, i + 1)];
        return -(b[1] - a[1]) / (b[0] - a[0]);
      };
    for (let i = 0; i < DR.length - 1; i++) {
      const [x0, r0, h0] = DR[i],
        [x1, r1, h1] = DR[i + 1],
        u = x => (pita ? (x + 4.1) / 6.05 : 0.66 + ((x + 4.1) / 6.05) * 0.24);
      for (let k = 0; k < N; k++) {
        const a = (k / N) * 6.28318,
          b = ((k + 1) / N) * 6.28318,
          p = (x, R, h, q) => [x, h + Math.sin(q) * R, Math.cos(q) * R],
          n = (q, j) => [SL(j), Math.sin(q), Math.cos(q)];
        g.q(p(x0, r0, h0, a), p(x1, r1, h1, a), p(x1, r1, h1, b), p(x0, r0, h0, b), 'mo', {
          k: 0.28,
          nn: [n(a, i), n(a, i + 1), n(b, i + 1), n(b, i)],
          uv: [
            [u(x0), k / N],
            [u(x1), k / N],
            [u(x1), (k + 1) / N],
            [u(x0), (k + 1) / N],
          ],
          uk: 1.8,
        });
      }
    }
    for (let k = 0; k < N; k++) {
      const p = q => [-4.1, 3.05 + Math.sin((q / N) * 6.28318) * 0.72, Math.cos((q / N) * 6.28318) * 0.72];
      g.s3(
        [-4.05, 3.05, 0],
        p(k),
        p(k + 1),
        'px',
        [
          [0, 0],
          [1, 1],
          [0, 1],
        ],
        { t: [0.6, 0.57, 0.5], k: 0.28, n: [-1, 0.15, 0], uk: 0.7 },
      );
    }
    if (jauh > 1) {
      Q(
        [-4.4, 2.55, 0.22],
        [-4.4, 2.55, -0.22],
        [-5.1, 1.35, -0.2],
        [-5.1, 1.35, 0.2],
        [0.6, 0.57, 0.51],
        0.28,
      );
      Q(
        [-4.65, 0.85, 1.15],
        [-4.65, 0.85, -1.15],
        [-4.65, 0.62, -1.15],
        [-4.65, 0.62, 1.15],
        [0.75, 0.12, 0.08],
        tetap,
        { n: [-1, 0, 0], uk: 0.5 },
      );
      for (let k = 0; k < 4; k++) {
        const p = (j, r, y) => [-4.45 + [1, -1, -1, 1][j % 4] * r * 0.8, y, [1, 1, -1, -1][j % 4] * r];
        g.q(p(k + 1, 0.52, 4.05), p(k, 0.52, 4.05), p(k, 0.24, 3.45), p(k + 1, 0.24, 3.45), 'px', {
          t: [0.62, 0.59, 0.52],
          k: 0.28,
          uk: 0.8,
        });
      }
      B(2.15, 1, 0, 0.5, 1.3, 1.9, [0.62, 0.6, 0.54], { k: tetap, muka: 'rlt' });
      roda(-3.1, -1.9, 3);
      return;
    }
    if (jauh) {
      const J = g.J,
        L = [0.75, 0.73, 0.66],
        sb = (x0, y0, z0, x1, y1, z1, e) =>
          Q([x1, y1, z1 + e], [x1, y1, z1 - e], [x0, y0, z0 - e], [x0, y0, z0 + e], L, 0.25, {
            n: [-1, 0.2, 0],
            uk: 0.3,
          });
      g.J = [0, 0, 1];
      sb(-4.72, 1.1, 0.63, -4.32, 3.75, 0.63, 0.025);
      sb(-4.72, 1.1, 0.92, -4.32, 3.75, 0.92, 0.025);
      sb(-4.75, 1.1, -0.95, -4.35, 3.75, -0.62, 0.025);
      for (let k = 0; k < 6; k++)
        Q(
          [-4.66 + k * 0.06, 1.5 + k * 0.4, 0.93],
          [-4.66 + k * 0.06, 1.5 + k * 0.4, 0.62],
          [-4.67 + k * 0.06, 1.44 + k * 0.4, 0.62],
          [-4.67 + k * 0.06, 1.44 + k * 0.4, 0.93],
          L,
          0.25,
          { n: [-1, 0, 0], uk: 0.3 },
        );
      g.J = J;
    }
    if (!jauh)
      for (const x of [-3.62, 1.05])
        for (let k = 0; k < 14; k++) {
          const [r, y] = x < 0 ? [0.985, 2.925] : [0.945, 2.185],
            p = (q, e, m) => [x + e, y + Math.sin((q / 14) * 6.28318) * m, Math.cos((q / 14) * 6.28318) * m];
          g.q(p(k, -0.07, r), p(k, 0.07, r), p(k + 1, 0.07, r), p(k + 1, -0.07, r), 'px', {
            t: [0.42, 0.4, 0.37],
            k: 0.28,
            n: [0, Math.sin(((k + 0.5) / 14) * 6.28318), Math.cos(((k + 0.5) / 14) * 6.28318)],
            uk: 0.6,
          });
        }
    for (const s of [1, -1]) {
      g.batang([-3.6, 1.1, s * 0.5], [-3.6, 2.1, s * 0.85], 0.16, [0.24, 0.24, 0.25], 4, 0.6);
      g.batang([-3.0, 1.1, s * 0.5], [-3.6, 2.1, s * 0.85], 0.12, [0.24, 0.24, 0.25], 4, 0.5);
      g.batang([1.6, 1.1, s * 0.6], [1.6, 1.9, s * 0.35], 0.16, [0.24, 0.24, 0.25], 4, 0.6);
      g.batang([-4.75, 1.1, s * 0.95], [-4.35, 3.75, s * 0.62], 0.05, [0.75, 0.73, 0.66], 3, 0.4);
    }
    for (let k = 0; k < 7; k++)
      g.batang(
        [-4.7 + k * 0.055, 1.4 + k * 0.36, 0.62],
        [-4.7 + k * 0.055, 1.4 + k * 0.36, 0.93],
        0.035,
        [0.75, 0.73, 0.66],
        3,
        0.25,
      );
    g.batang([-4.62, 1.1, 0.62], [-4.3, 3.75, 0.62], 0.04, [0.75, 0.73, 0.66], 3, 0.4);
    g.batang([0.55, 2.95, 0.7], [1.75, 2.95, 0.7], 0.42, [0.8, 0.79, 0.74], 8, 0.6);
    B(-0.9, 0.62, 1.0, 1.3, 0.5, 0.3, [0.3, 0.31, 0.33], { k: tetap });
    B(-0.9, 0.62, -1.0, 1.3, 0.5, 0.3, [0.3, 0.31, 0.33], { k: tetap });
    Q(
      [-4.65, 0.85, 1.15],
      [-4.65, 0.85, -1.15],
      [-4.65, 0.62, -1.15],
      [-4.65, 0.62, 1.15],
      [0.75, 0.12, 0.08],
      tetap,
      { n: [-1, 0, 0], uk: 0.4 },
    );
    for (let k = 1; k < 5; k++) {
      const p = q => [-4.13, 3.05 + Math.sin((q / 6) * 6.28318) * 0.36, Math.cos((q / 6) * 6.28318) * 0.36];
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
        { t: [0.23, 0.21, 0.19], k: tetap, n: [-1, 0, 0], uk: 0.4 },
      );
    }
    for (const [y1, y0, a, b, x] of [
      [4.05, 3.45, 0.52, 0.24, -4.45],
      [2.75, 2.2, 0.4, 0.2, -4.55],
    ])
      for (let k = 0; k < 4; k++) {
        const p = (j, r, y) => [x + [1, -1, -1, 1][j % 4] * r * 0.8, y, [1, 1, -1, -1][j % 4] * r];
        g.q(p(k + 1, a, y1), p(k, a, y1), p(k, b, y0), p(k + 1, b, y0), 'px', {
          t: [0.62, 0.59, 0.52],
          k: 0.28,
          uk: 0.8,
        });
      }
    Q(
      [-4.4, 2.55, 0.22],
      [-4.4, 2.55, -0.22],
      [-5.1, 1.35, -0.2],
      [-5.1, 1.35, 0.2],
      [0.6, 0.57, 0.51],
      0.28,
    );
    B(-4.2, 1.1, 0.75, 0.12, 1.5, 0.4, [0.35, 0.34, 0.32], { k: tetap, muka: 'fbl' });
    B(2.2, 2.35, 0.55, 0.5, 0.6, 0.9, [0.85, 0.84, 0.8], { k: 0.28 });
    B(2.15, 1, 0, 0.5, 1.3, 1.9, [0.62, 0.6, 0.54], { k: tetap });
    roda(-3.1, -1.9, 3);
  };
  tandai(() => molen(1));
  tandai(tandaiNanti[1]);
  tandai(() => {
    const k = [0.36, 0.23, 0.17],
      p = [0.27, 0.18, 0.14];
    bayang(9, 2.9);
    g.kotak(3.5, 0.7, 0, 1.9, 2.1, 2.3, 'px', { t: [0.86, 0.86, 0.83], k: tetap, gelap: 0.75 });
    g.q([4.47, 2.65, 1.05], [4.47, 2.65, -1.05], [4.47, 1.75, -1.05], [4.47, 1.75, 1.05], 'px', {
      t: KACA,
      k: KACA_K,
    });
    for (const s of [1, -1])
      g.q([3, 2.6, 1.17 * s], [4.3, 2.6, 1.17 * s], [4.3, 1.8, 1.17 * s], [3, 1.8, 1.17 * s], 'px', {
        t: KACA,
        k: KACA_K,
      });
    B(-1, 0.62, 0, 6.6, 0.4, 1, [0.16, 0.15, 0.15], { k: tetap });
    for (const s of [1, -1]) {
      g.q([-4.3, 2.5, 1.2 * s], [2.3, 2.5, 1.2 * s], [2.3, 1.05, 1.2 * s], [-4.3, 1.05, 1.2 * s], 'du', {
        t: [1.1, 1.05, 1],
        k: tetap,
      });
      g.q([-4.3, 2.5, 1.1 * s], [2.3, 2.5, 1.1 * s], [2.3, 1.2, 1.1 * s], [-4.3, 1.2, 1.1 * s], 'px', {
        t: p,
        k: tetap,
      });
      g.q(
        [-4.3, 2.52, 1.08 * s],
        [2.3, 2.52, 1.08 * s],
        [2.3, 2.52, 1.24 * s],
        [-4.3, 2.52, 1.24 * s],
        'px',
        { t: [0.5, 0.38, 0.3], k: tetap, n: [0, 1, 0], uk: 0.3 },
      );
      for (let q = 0; q < 6; q++)
        B(-4 + q * 1.22, 1.05, s * 1.25, 0.1, 1.45, 0.1, k, { k: tetap, muka: s > 0 ? 'flr' : 'blr' });
    }
    for (const x of [-4.3, 2.3]) B(x, 1.05, 0, 0.1, 1.5, 2.4, k, { k: tetap });
    g.q([-4.3, 1.3, -1.1], [2.3, 1.3, -1.1], [2.3, 1.3, 1.1], [-4.3, 1.3, 1.1], 'ro', {
      t: [0.75, 0.7, 0.65],
      k: tetap,
      n: [0, 1, 0],
    });
    roda(-3, -1.8, 3.2);
  });
  tandai(() => {
    bayang(11.4, 2.9);
    g.kotak(4.4, 0.7, 0, 1.9, 2.1, 2.3, 'px', { t: [0.88, 0.88, 0.86], k: tetap, gelap: 0.75 });
    g.q([5.37, 2.65, 1.05], [5.37, 2.65, -1.05], [5.37, 1.75, -1.05], [5.37, 1.75, 1.05], 'px', {
      t: KACA,
      k: KACA_K,
    });
    for (const s of [1, -1])
      g.q([3.9, 2.6, 1.17 * s], [5.2, 2.6, 1.17 * s], [5.2, 1.8, 1.17 * s], [3.9, 1.8, 1.17 * s], 'px', {
        t: KACA,
        k: KACA_K,
      });
    B(-0.8, 0.7, 0, 9, 0.7, 2.3, [0.2, 0.18, 0.19], { k: tetap });
    B(2.8, 1.3, 0, 1.1, 1.6, 1.2, [0.3, 0.29, 0.29], { k: tetap });
    for (const [y, a, b, z] of [
      [3.05, -5.2, 3.2, -0.35],
      [2.72, -4.8, 3, 0.32],
      [2.3, -4.2, 2.6, -0.3],
      [1.95, -4.4, 2.2, 0.36],
    ]) {
      B((a + b) / 2, y, z, b - a, 0.3, 0.34, C);
      if (jauh < 2) B(a + 0.2, y - 0.05, z, 0.5, 0.45, 0.5, [0.3, 0.28, 0.27], { k: tetap });
    }
    if (jauh < 2)
      for (const [x, z] of [
        [1, 0.9],
        [1, -0.9],
        [-4, 0.9],
        [-4, -0.9],
      ])
        B(x, 0.5, z, 0.3, 1, 0.3, [0.5, 0.3, 0.15], { k: tetap });
    B(-5, 1, 0, 1, 1, 1.4, [0.45, 0.43, 0.4], { k: tetap });
    roda(-3.6, -2.4, 2.6, 4.3);
  });
  // 10 molen tanpa pita, 11 bak karat tanpa kepala, 12 motor (tidak dipakai di jalan), 13 motor diparkir, 14 gerobak
  tandai(() => molen(0));
  tandai(() => {
    bayang(9, 2.8);
    B(-0.4, 0.72, 0, 8.4, 0.38, 1.1, [0.24, 0.2, 0.18], { k: tetap });
    B(-0.6, 1.1, 0, 7.4, 0.16, 2.45, [0.4, 0.3, 0.24], { k: tetap });
    for (const s of [1, -1]) {
      B(-0.6, 1.26, s * 1.18, 7.4, 0.62, 0.07, C, { g: 0.7 });
      for (let q = 0; q < 4; q++)
        B(-3.9 + q * 2.2, 1.2, s * 1.23, 0.1, 0.74, 0.08, [0.3, 0.22, 0.18], {
          k: tetap,
          muka: s > 0 ? 'f' : 'b',
        });
    }
    for (const s of [1, -1])
      B(3.2, 0.02, s * 0.7, 0.14, 0.75, 0.14, [0.3, 0.28, 0.26], { k: tetap, muka: 'fblr' });
    roda(-3.3, -2.1);
  });
  if (jauh) g.ringkas(0.06, jauh > 1 ? 0.4 : 0.28, jauh);
  const motor = orang => {
    bayang(1.7, 0.6);
    const H = [0.12, 0.12, 0.13],
      Cr = [0.6, 0.6, 0.6];
    for (const x of [-0.62, 0.62]) {
      for (const s of [1, -1])
        kode(
          12,
          () => g.cakram(x, 0.29, 0.045 * s, 0.29, 16, P1, s, { k: tetap, uk: 0.4 }),
          (X, Y) => [(X - x) / 0.29, (Y - 0.29) / 0.29],
        );
      for (let k = 0; k < 16; k++) {
        const S = j => (j / 16) * 6.28318 + 0.3,
          N = j => [Math.cos(S(j)), Math.sin(S(j)), 0],
          p = (j, z) => [x + Math.cos(S(j)) * 0.29, 0.29 + Math.sin(S(j)) * 0.29, z];
        if (Math.sin(S(k + 0.5)) > -0.9)
          g.q(p(k + 1, 0.045), p(k, 0.045), p(k, -0.045), p(k + 1, -0.045), 'px', {
            t: BAN,
            k: tetap,
            nn: [N(k + 1), N(k), N(k), N(k + 1)],
            uk: 0.3,
          });
      }
    }
    const pl = (P, z, w = z) => {
      const px = P.reduce((a, p) => a + p[0], 0) / P.length,
        py = P.reduce((a, p) => a + p[1], 0) / P.length,
        V = (p, s) => {
          const a = p[0] - px,
            b = p[1] - py,
            l = Math.hypot(a, b) || 1;
          return [a / l, b / l, s];
        };
      for (const s of [1, -1])
        for (let i = 1; i < P.length - 1; i++) {
          const p = k => [...P[k], s * (k ? z : w)],
            nn = (s > 0 ? [0, i, i + 1, i + 1] : [0, i + 1, i, i]).map(k => V(P[k], s * 1.3));
          s > 0
            ? g.s3(
                p(0),
                p(i),
                p(i + 1),
                'px',
                [
                  [0, 0],
                  [1, 1],
                  [0, 1],
                ],
                { t: C, k: 0, uk: 0.45, nn },
              )
            : g.s3(
                p(0),
                p(i + 1),
                p(i),
                'px',
                [
                  [0, 0],
                  [1, 1],
                  [0, 1],
                ],
                { t: C, k: 0, uk: 0.45, nn },
              );
        }
      for (let i = 0; i < P.length; i++) {
        const a = P[i],
          b = P[(i + 1) % P.length];
        Q([...a, z], [...a, -z], [...b, -z], [...b, z], C, 0, {
          uk: 0.3,
          nn: [V(a, 0.5), V(a, -0.5), V(b, -0.5), V(b, 0.5)],
        });
      }
    };
    pl(
      [
        [-0.88, 0.72],
        [-0.95, 0.8],
        [-0.4, 0.78],
        [-0.18, 0.58],
        [-0.3, 0.46],
        [-0.72, 0.56],
      ],
      0.1,
    );
    pl(
      [
        [0.44, 0.96],
        [0.52, 0.74],
        [0.4, 0.42],
        [0.22, 0.36],
        [0.3, 0.62],
      ],
      0.13,
    );
    pl(
      [
        [0.62, 0.64],
        [0.86, 0.56],
        [0.92, 0.44],
        [0.62, 0.6],
        [0.38, 0.52],
      ],
      0.06,
    );
    B(-0.02, 0.3, 0, 0.42, 0.26, 0.2, [0.34, 0.34, 0.35], { k: tetap, uk: 0.4 });
    g.kotak(-0.44, 0.76, 0, 0.72, 0.09, 0.24, 'px', { t: H, k: tetap, uk: 0.5 });
    for (const s of [1, -1]) {
      g.batang([0.62, 0.3, 0.08 * s], [0.44, 0.92, 0.08 * s], 0.04, Cr, 4, 0.3);
      g.batang([-0.62, 0.3, 0.1 * s], [-0.5, 0.66, 0.1 * s], 0.05, H, 4, 0.3);
      g.batang([0.42, 1.0, 0], [0.34, 1.04, 0.32 * s], 0.035, H, 4, 0.3);
      g.batang([0.4, 1.03, 0.22 * s], [0.42, 1.2, 0.3 * s], 0.015, H, 3, 0.15);
      g.kotak(0.42, 1.17, 0.3 * s, 0.02, 0.08, 0.12, 'px', { t: H, k: tetap, uk: 0.15 });
    }
    g.batang([-0.1, 0.27, -0.12], [-0.85, 0.36, -0.15], 0.08, [0.45, 0.45, 0.46], 6, 0.3);
    g.kotak(0.53, 0.86, 0, 0.04, 0.1, 0.16, 'px', { t: [0.9, 0.9, 0.85], k: tetap, uk: 0.2 });
    g.kotak(-0.93, 0.72, 0, 0.04, 0.06, 0.14, 'px', { t: [0.7, 0.08, 0.06], k: tetap, uk: 0.2 });
    if (!orang) return;
    B(-0.22, 0.74, 0, 0.3, 0.58, 0.42, C, { k: 0.28 });
    B(-0.17, 1.34, 0, 0.27, 0.27, 0.26, [0.16, 0.16, 0.18], { k: tetap });
    for (const s of [1, -1]) {
      Q(
        [-0.1, 1.24, s * 0.25],
        [0.42, 1.04, s * 0.28],
        [0.42, 0.94, s * 0.28],
        [-0.1, 1.06, s * 0.25],
        C,
        0.28,
      );
      Q(
        [-0.25, 0.8, s * 0.2],
        [0.22, 0.8, s * 0.2],
        [0.2, 0.3, s * 0.2],
        [0.02, 0.3, s * 0.2],
        [0.17, 0.18, 0.24],
        tetap,
      );
    }
  };
  tandai(() => motor(0));
  tandai(() => motor(0));
  if (jauh) g.ringkas(...RK);
  tandai(() => {
    bayang(1.9, 1);
    B(0, 0.55, 0, 1.6, 0.75, 0.85, C, { g: 0.8 });
    B(0, 1.95, 0, 1.75, 0.08, 1.05, [0.66, 0.3, 0.24], { k: tetap });
    for (const s of [1, -1])
      for (const x of [-0.72, 0.72])
        g.batang([x, 1.3, s * 0.38], [x, 1.95, s * 0.38], 0.05, [0.4, 0.34, 0.27], 3, 0.3);
    for (const s of [1, -1])
      Q(
        [-0.3, 0.62, s * 0.47],
        [0.3, 0.62, s * 0.47],
        [0.3, 0.02, s * 0.47],
        [-0.3, 0.02, s * 0.47],
        BAN,
        tetap,
        { uk: 0.4 },
      );
  });
  tandai(() => {
    bayang(4.6, 2.9);
    ekskavator(g, 0, 0, 0, 0, [0.8, 0.54, 0.14], 0.3, 2);
  });
  tandai(() => {
    bayang(5, 2.6);
    loader(g, 0, 0, 0, 0, [0.8, 0.56, 0.14]);
  });
  g.padat = 0;
  g.mulai = mulai;
  return g;
}
// Alat berat dan peti kemas di halaman pabrik. bagian: 1 = rantai saja, 2 = badan atas saja (dipakai ekskavator yang bergerak), 0 = semua
const RODA2 = (g, x, r, z, s, n, w = 0.4) => {
  if (g.J) {
    g.cakram(x, r, z * s, r, n, BAN, s);
    g.cakram(x, r, (z + 0.03) * s, r * 0.52, 8, [0.44, 0.42, 0.36], s, { uk: 0.5 });
    const p = (a, e) => [x + Math.cos(a) * r, r + Math.sin(a) * r, s * (z - e * w)];
    for (const [a, b] of [
      [3.7, 2.6],
      [2.6, 1.57],
      [1.57, 0.5],
      [0.5, -0.6],
    ])
      g.q(p(a, 0), p(b, 0), p(b, 1), p(a, 1), 'px', {
        t: BAN,
        n: [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0],
        uk: 1,
      });
    return;
  }
  g.cakram(x, r, z * s, r, n, BAN, s);
  g.cakram(x, r, (z - 0.02) * s + s * 0.05, r * 0.58, 8, [0.44, 0.42, 0.36], s);
  g.cakram(x, r, z * s + s * 0.06, r * 0.2, 6, [0.24, 0.23, 0.21], s);
  for (let k = 0; k < n; k++) {
    const p = (j, e) => [
        x + Math.cos((j / n) * 6.28318) * r,
        r + Math.sin((j / n) * 6.28318) * r,
        s * (z - e * w),
      ],
      a = ((k + 0.5) / n) * 6.28318;
    g.q(p(k + 1, 0), p(k, 0), p(k, 1), p(k + 1, 1), 'px', {
      t: k & 1 ? BAN : [0.13, 0.13, 0.135],
      n: [Math.cos(a), Math.sin(a), 0],
      uk: r * 0.8,
    });
  }
};
// Ember cekung: P = garis penampang [x, y] dari bibir atas belakang sampai bibir gigi, lebar w, tebal 5 cm terlihat di bibir
function ember(g, P, w, z, t, gigi) {
  const h = w / 2,
    D = t.map(v => v * 0.55),
    n = P.length;
  for (let i = 0; i < n - 1; i++) {
    const [a, b] = P[i],
      [c, d] = P[i + 1];
    g.q([a, b, z - h], [a, b, z + h], [c, d, z + h], [c, d, z - h], 'px', {
      t: i & 1 ? t : t.map(v => v * 0.93),
      uk: 0.6,
    });
  }
  for (const s of [1, -1])
    for (let i = 1; i < n - 1; i++) {
      const A = [...P[0], z + s * h],
        B = [...P[i], z + s * h],
        C = [...P[i + 1], z + s * h];
      g.s3(
        A,
        B,
        C,
        'px',
        [
          [0.5, 0],
          [1, 1],
          [0, 1],
        ],
        { t, n: [0, 0, s], uk: 0.5 },
      );
    }
  const [ex, ey] = P[n - 1],
    [fx, fy] = P[n - 2],
    l = Math.hypot(ex - fx, ey - fy),
    X = (ex - fx) / l,
    Y = (ey - fy) / l;
  for (let k = 0; k < gigi; k++) {
    const q = z - h + ((k + 0.5) * w) / gigi,
      e = (w / gigi) * 0.27;
    g.q(
      [ex, ey, q - e],
      [ex, ey, q + e],
      [ex + X * 0.2, ey + Y * 0.2, q + e * 0.5],
      [ex + X * 0.2, ey + Y * 0.2, q - e * 0.5],
      'px',
      { t: [0.55, 0.53, 0.5], uk: 0.25 },
    );
    g.q(
      [ex + Y * 0.06, ey - X * 0.06, q + e],
      [ex + Y * 0.06, ey - X * 0.06, q - e],
      [ex + X * 0.2, ey + Y * 0.2, q - e * 0.5],
      [ex + X * 0.2, ey + Y * 0.2, q + e * 0.5],
      'px',
      { t: [0.42, 0.4, 0.38], uk: 0.25 },
    );
  }
  g.batang([...P[0], z - h], [...P[0], z + h], 0.09, D, 4, 0.4);
  g.batang([ex, ey, z - h], [ex, ey, z + h], 0.07, [0.4, 0.38, 0.36], 4, 0.4);
}
// Kabin berkaca: x0..x1, y0..y1, z0..z1, tiang dan atap berwarna, kaca memantul
function kabinAlat(g, x0, x1, y0, y1, z0, z1, t) {
  const m = y0 + (y1 - y0) * 0.34,
    K = [0.075, 0.085, 0.09],
    ka = { t: K, k: 0.34, uk: 1.2 },
    G = [0.13, 0.13, 0.13];
  g.kotak((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, m - y0, z1 - z0, 'px', {
    t,
    muka: 'fbrl',
    gelap: 0.8,
  });
  const e = 0.03,
    X0 = x0 + e,
    X1 = x1 - e,
    Z0 = z0 + e,
    Z1 = z1 - e,
    f = X1 - 0.16;
  g.q([X0, y1, Z1], [f, y1, Z1], [X1, m, Z1], [X0, m, Z1], 'px', ka);
  g.q([f, y1, Z0], [X0, y1, Z0], [X0, m, Z0], [X1, m, Z0], 'px', ka);
  g.q([f, y1, Z1], [f, y1, Z0], [X1, m, Z0], [X1, m, Z1], 'px', ka);
  g.q([X0, y1, Z0], [X0, y1, Z1], [X0, m, Z1], [X0, m, Z0], 'px', ka);
  for (const z of [z0 + 0.02, z1 - 0.02]) {
    g.batang([x0 + 0.03, m, z], [x0 + 0.03, y1, z], 0.09, G, 4, 0.5);
    g.batang([X1, m, z], [f, y1, z], 0.09, G, 4, 0.5);
    g.batang([(x0 + x1) / 2 - 0.12, m, z], [(x0 + x1) / 2 - 0.12, y1, z], 0.06, G, 3, 0.3);
  }
  g.kotak((x0 + f) / 2 + 0.02, y1, (z0 + z1) / 2, f - x0 + 0.2, 0.11, z1 - z0 + 0.14, 'px', {
    t,
    ot: { t: t.map(v => Math.min(1, v * 1.15)) },
    uk: 0.9,
  });
}
function ekskavator(g, x, y, z, r, w = [0.62, 0.46, 0.2], b = 0, bagian = 0) {
  g.tempat(x, y, z, r);
  g.alat = 1;
  const q = w.map(v => v * 0.82),
    K = [0.15, 0.14, 0.13],
    B = [0.24, 0.23, 0.22];
  if (bagian !== 2) {
    if (g.J)
      for (const s of [1, -1]) {
        const z1 = s * 1.34,
          z0 = s * 0.82,
          P = [
            [-1.68, 0.46],
            [-1.3, 0.92],
            [1.3, 0.92],
            [1.68, 0.46],
            [1.3, 0.04],
            [-1.3, 0.04],
          ],
          p = (i, z) => [...P[i], z],
          o = { t: [0.2, 0.185, 0.165] };
        s > 0
          ? g.q(p(0, z1), p(1, z1), p(2, z1), p(3, z1), 'px', o)
          : g.q(p(3, z1), p(2, z1), p(1, z1), p(0, z1), 'px', o);
        s > 0
          ? g.q(p(0, z1), p(3, z1), p(4, z1), p(5, z1), 'px', o)
          : g.q(p(3, z1), p(0, z1), p(5, z1), p(4, z1), 'px', o);
        for (const [i, j, n] of [
          [0, 1, [-0.7, 0.7, 0]],
          [1, 2, [0, 1, 0]],
          [2, 3, [0.7, 0.7, 0]],
          [3, 4, [0.7, -0.7, 0]],
          [5, 0, [-0.7, -0.7, 0]],
        ])
          g.q(p(i, z0), p(j, z0), p(j, z1), p(i, z1), 'px', { t: [0.25, 0.23, 0.2], n });
      }
    else
      for (const s of [1, -1]) {
        const z0 = s * 0.82,
          z1 = s * 1.34,
          N = 30,
          P = [],
          R = 0.42,
          L = 1.28;
        for (let k = 0; k <= N; k++) {
          const u = (k / N) * (4 * L + 6.28318 * R),
            lurus = 2 * L,
            bu = 3.14159 * R;
          let p;
          if (u < lurus) p = [-L + u, 2 * R, 0, 1];
          else if (u < lurus + bu) {
            const a = 1.5708 - (u - lurus) / R;
            p = [L + Math.cos(a) * R, R + Math.sin(a) * R, Math.cos(a), Math.sin(a)];
          } else if (u < 2 * lurus + bu) p = [L - (u - lurus - bu), 0, 0, -1];
          else {
            const a = -1.5708 - (u - 2 * lurus - bu) / R;
            p = [-L + Math.cos(a) * R, R + Math.sin(a) * R, Math.cos(a), Math.sin(a)];
          }
          P.push([p[0], p[1] + 0.04, p[2], p[3]]);
        }
        for (let k = 0; k < N; k++) {
          const a = P[k],
            c = P[k + 1],
            f = (p, e, zz) => [p[0] + p[2] * e, p[1] + p[3] * e, zz],
            m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, a[2], a[3]],
            o = { uk: 0.45, n: [a[2] + c[2], a[3] + c[3], 0] };
          g.q(f(a, 0.0, z0), f(m, 0.06, z0), f(m, 0.06, z1), f(a, 0.0, z1), 'px', {
            ...o,
            t: [0.3, 0.27, 0.23],
          });
          g.q(f(m, 0.06, z0), f(c, 0, z0), f(c, 0, z1), f(m, 0.06, z1), 'px', {
            ...o,
            t: [0.13, 0.12, 0.11],
          });
          if (k % 2 === 0) {
            const d = P[k + 2];
            g.q(f(a, 0, z1), f(d, 0, z1), f(d, -0.11, z1), f(a, -0.11, z1), 'px', {
              uk: 0.4,
              t: [0.2, 0.185, 0.165],
              n: [0, 0, s],
            });
          }
        }
        g.kotak(0, 0.26, s * 1.02, 2.5, 0.36, 0.34, 'px', {
          t: q.map(v => v * 0.6),
          muka: s > 0 ? 'ft' : 'bt',
        });
        for (let k = 0; k < 5; k++) g.cakram(-1.02 + k * 0.51, 0.24, s * 1.24, 0.17, 7, B, s, { uk: 0.3 });
        for (const e of [-1.28, 1.28]) {
          g.cakram(e, 0.46, s * 1.27, 0.32, 9, [0.3, 0.27, 0.22], s);
          g.cakram(e, 0.46, s * 1.29, 0.12, 6, K, s, { uk: 0.2 });
        }
      }
    g.kotak(0, 0.42, 0, 1.7, 0.4, 1.6, 'px', { t: q.map(v => v * 0.55), muka: 'frblt' });
    g.batang([0, 0.8, 0], [0, 0.98, 0], 1.3, K, 10, 0.8);
  }
  if (bagian !== 1) {
    g.kotak(-0.35, 0.97, 0, 3.1, 0.2, 2.4, 'px', { t: K, muka: 'fbrld' });
    // rumah mesin: sisi miring, kisi udara, beban imbang membulat di belakang
    g.kotak(-1.1, 1.15, -0.0, 1.5, 0.98, 2.36, 'px', { t: w, gelap: 0.85, muka: 'fbrl' });
    g.q([-1.85, 2.13, -1.18], [-0.35, 2.13, -1.18], [-0.35, 2.13, 1.18], [-1.85, 2.13, 1.18], 'px', {
      t: w,
    });
    g.kotak(-1.05, 2.13, -0.1, 1.05, 0.16, 1.4, 'px', { t: q });
    g.kotak(0.45, 1.15, -0.78, 1.5, 0.62, 0.8, 'px', { t: w, gelap: 0.85 });
    for (const s of [1, -1])
      for (let k = 0; k < 5; k++)
        g.q(
          [-1.6, 1.95 - k * 0.11, s * 1.19],
          [-0.95, 1.95 - k * 0.11, s * 1.19],
          [-0.95, 1.89 - k * 0.11, s * 1.19],
          [-1.6, 1.89 - k * 0.11, s * 1.19],
          'px',
          { t: [0.1, 0.1, 0.1], n: [0, 0, s], uk: 0.25 },
        );
    for (const s of [1, -1])
      g.q(
        [-0.8, 1.95, s * 1.188],
        [-0.45, 1.95, s * 1.188],
        [-0.45, 1.25, s * 1.188],
        [-0.8, 1.25, s * 1.188],
        'px',
        { t: q, n: [0, 0, s], uk: 0.4 },
      );
    const NB = g.J ? (g.J[2] > 1 ? 2 : 4) : 6;
    for (let k = 0; k < NB; k++) {
      const p = (j, yy) => {
        const u = (j / NB) * 2 - 1;
        return [-1.85 - 0.48 * Math.sqrt(Math.max(0, 1 - u * u * 0.8)), yy, u * 1.2];
      };
      g.q(p(k, 2.0), p(k + 1, 2.0), p(k + 1, 1.05), p(k, 1.05), 'px', { t: B, gelap: 0.8, uk: 0.8 });
      g.s3(
        [-1.85, 2.0, 0],
        p(k, 2.0),
        p(k + 1, 2.0),
        'px',
        [
          [0, 0],
          [1, 1],
          [0, 1],
        ],
        { t: q, n: [0, 1, 0], uk: 0.6 },
      );
    }
    g.batang([-1.35, 2.2, -0.75], [-1.35, 2.75, -0.75], 0.13, K, 6, 0.5);
    g.batang([-1.35, 2.75, -0.75], [-1.47, 2.86, -0.75], 0.13, K, 6, 0.3);
    for (const [p, e] of [
      [
        [-1.75, 2.13, 1.1],
        [-1.75, 2.45, 1.1],
      ],
      [
        [-0.5, 2.13, -1.1],
        [-0.5, 2.45, -1.1],
      ],
      [
        [-1.75, 2.13, -1.1],
        [-1.75, 2.45, -1.1],
      ],
      [
        [-1.75, 2.45, -1.1],
        [-0.5, 2.45, -1.1],
      ],
      [
        [-1.75, 2.45, 1.1],
        [-1.75, 2.45, -1.1],
      ],
    ])
      g.batang(p, e, 0.045, [0.7, 0.6, 0.2], 3, 0.3);
    kabinAlat(g, -0.3, 1.2, 1.15, 2.85, 0.2, 1.18, w);
    g.kotak(1.28, 1.12, 0.7, 0.1, 0.06, 0.7, 'px', { t: K, uk: 0.3 });
    g.batang([1.15, 2.2, 1.2], [1.42, 2.25, 1.42], 0.04, K, 3, 0.2);
    g.kotak(1.42, 2.08, 1.42, 0.05, 0.34, 0.2, 'px', { t: K, uk: 0.25 });
    // lengan: pelat kotak bersudut dengan silinder hidrolik, tongkat, dan ember bergigi
    const Z = -0.25,
      A = [0.75, 1.6, Z],
      M = [2.0 + b * 0.2, 3.75 - b * 0.3, Z],
      C = [3.95 + b * 0.5, 4.0 - b * 0.9, Z],
      P0 = [C[0] - 0.55, C[1] + 0.5, Z],
      E = [5.1 + b * 0.9, 1.55 - b * 0.55, Z],
      Hd = [0.68, 0.67, 0.64];
    g.pelat(A, M, 0.42, 0.5, 0.74, w);
    g.pelat(M, C, 0.4, 0.74, 0.42, w);
    g.pelat(P0, C, 0.34, 0.3, 0.6, q);
    g.pelat(C, E, 0.32, 0.58, 0.3, w);
    for (const s of [0.3, -0.3]) {
      g.batang([1.25, 1.3, Z + s], [1.75, 2.45, Z + s], 0.2, q, 6, 0.5);
      g.batang([1.75, 2.45, Z + s], [M[0] + 0.15, M[1] - 0.1, Z + s], 0.11, Hd, 5, 0.4);
      g.cakram(M[0] + 0.1, M[1], Z + s * 0.74, 0.17, 7, K, Math.sign(s), { uk: 0.25 });
      g.cakram(C[0], C[1], Z + s * 0.72, 0.16, 7, K, Math.sign(s), { uk: 0.25 });
    }
    const S1 = [M[0] + 0.35, M[1] + 0.55, Z],
      S2 = [(S1[0] + P0[0]) / 2, (S1[1] + P0[1]) / 2, Z];
    g.batang(S1, S2, 0.21, q, 6, 0.5);
    g.batang(S2, P0, 0.11, Hd, 5, 0.4);
    const J = [C[0] + 0.3, C[1] + 0.28, Z],
      J2 = [(J[0] + E[0]) / 2 + 0.22, (J[1] + E[1]) / 2 + 0.2, Z];
    g.batang(J, J2, 0.17, q, 6, 0.5);
    g.batang(J2, [E[0] + 0.22, E[1] + 0.3, Z], 0.09, Hd, 5, 0.3);
    for (const s of [0.12, -0.12])
      g.batang([A[0] + 0.1, A[1] + 0.5, Z + s], [M[0] - 0.1, M[1] + 0.42, Z + s], 0.05, K, 3, 0.3);
    const e = (u, v) => [E[0] + u, E[1] + v];
    ember(
      g,
      [e(0.22, 0.22), e(0.42, -0.12), e(0.4, -0.52), e(0.12, -0.82), e(-0.28, -0.88), e(-0.62, -0.68)],
      1.02,
      Z,
      [0.27, 0.235, 0.19],
      5,
    );
    g.pelat([...e(-0.05, 0.1), Z], [...e(0.38, -0.1), Z], 0.3, 0.3, 0.22, q);
  }
  g.tempat();
}
function loader(g, x, y, z, r, w = [0.58, 0.46, 0.25]) {
  g.tempat(x, y, z, r);
  g.alat = 1;
  const q = w.map(v => v * 0.8),
    K = [0.14, 0.14, 0.14],
    Hd = [0.68, 0.67, 0.64];
  for (const s of [1, -1]) for (const e of [-1.5, 1]) RODA2(g, e, 0.68, 1.2, s, 14, 0.5);
  g.pelat([-2.5, 1.35], [-0.7, 1.45], 1.35, 0.85, 1.05, w, { uk: 1.5 });
  g.kotak(-2.62, 0.8, 0, 0.3, 0.8, 1.7, 'px', { t: [0.22, 0.21, 0.2] });
  g.kotak(-0.1, 0.62, 0, 3.4, 0.42, 0.9, 'px', { t: q.map(v => v * 0.7) });
  for (const s of [1, -1]) {
    for (let k = 0; k < 5; k++)
      g.q(
        [-2.2, 1.68 - k * 0.1, s * 0.685],
        [-1.5, 1.68 - k * 0.1, s * 0.685],
        [-1.5, 1.63 - k * 0.1, s * 0.685],
        [-2.2, 1.63 - k * 0.1, s * 0.685],
        'px',
        { t: [0.1, 0.1, 0.1], n: [0, 0, s], uk: 0.2 },
      );
    g.q([-2.1, 1.46, s * 0.7], [-0.9, 1.46, s * 0.7], [-0.9, 1.4, s * 1.25], [-2.1, 1.4, s * 1.25], 'px', {
      t: q,
      n: [0, 1, 0],
      uk: 0.7,
    });
  }
  g.batang([-1.6, 1.85, 0.3], [-1.6, 2.45, 0.3], 0.12, K, 6, 0.4);
  kabinAlat(g, -0.75, 0.5, 1.15, 2.95, -0.62, 0.62, w);
  g.kotak(1.05, 0.7, 0, 0.9, 0.75, 0.8, 'px', { t: w });
  for (const s of [1, -1]) {
    g.pelat([0.75, 1.55, s * 0.58], [1.9, 1.35, s * 0.58], 0.16, 0.26, 0.3, w);
    g.pelat([1.9, 1.35, s * 0.58], [2.5, 0.55, s * 0.58], 0.16, 0.3, 0.2, w);
    g.batang([0.7, 0.95, s * 0.4], [1.3, 1.15, s * 0.4], 0.15, q, 6, 0.4);
    g.batang([1.3, 1.15, s * 0.4], [1.9, 1.3, s * 0.4], 0.08, Hd, 5, 0.3);
    g.kotak(1.42, 1.5, s * 0.5, 0.1, 0.16, 0.2, 'px', { t: [0.85, 0.84, 0.78], uk: 0.2 });
  }
  g.batang([0.9, 1.75, 0], [2.05, 1.55, 0], 0.14, q, 6, 0.4);
  g.batang([2.05, 1.55, 0], [2.42, 0.95, 0], 0.09, Hd, 5, 0.3);
  ember(
    g,
    [
      [2.95, 1.22],
      [2.6, 1.12],
      [2.45, 0.8],
      [2.45, 0.42],
      [2.62, 0.16],
      [3.45, 0.1],
    ],
    2.5,
    0,
    w.map(v => v * 0.72),
    9,
  );
  g.tempat();
}
function tangki(g, x, y, z, r, R, L, w) {
  g.tempat(x, y, z, r);
  g.alat = 1;
  g.batang([-L / 2, R + 0.1, 0], [L / 2, R + 0.1, 0], R * 1.4142, w, 9, R);
  for (const s of [1, -1])
    for (let k = 0; k < 9; k++) {
      const p = q => [
        (s * L) / 2,
        R + 0.1 + Math.sin(((q + 0.5) / 9) * 6.28318) * R,
        Math.cos(((q + 0.5) / 9) * 6.28318) * R,
      ];
      g.s3(
        [s * (L / 2 + 0.25), R + 0.1, 0],
        p(k),
        p(k + 1),
        'px',
        [
          [0, 0],
          [1, 1],
          [0, 1],
        ],
        { t: w.map(v => v * 0.9), n: [s, 0.25, 0], uk: R },
      );
    }
  g.tempat();
}

export { kendaraan, ekskavator, loader, tangki };
