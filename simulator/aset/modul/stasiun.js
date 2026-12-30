// Benda tepi jalan dan stasiun untuk lokasi versi 2. Dimuat sesudah bangunan/index.js, hanya di lokasi yang memerlukannya. Tidak membuat mesh sendiri: semua segitiga masuk ke Geo milik bangunan/index.js.
// Bangunan.pembangun[jenis](g, b, alat): b = butir J.benda. Letak: x, z, putar (x' = x + cos u - sin v, z' = z + sin u + cos v), y boleh tidak ada. Yang memanjang memakai titik: [[x, y, z]...] (y = tinggi atas) atau [[x, z]...], atau jalur + dari, sampai, geser (meter ke kanan).
(() => {
  const B = window.Bangunan,
    P = B.pembangun,
    {
      rng,
      pilih,
      badan,
      pelana,
      pelanaZ,
      kanopi,
      toren,
      tiangListrik,
      petiKemas,
      RATA,
      SEL,
      tong,
      benda: BARANG,
    } = { ...B.bentuk, SEL: B.SEL };
  const BESI = [0.6, 0.62, 0.63],
    SEMEN = [0.62, 0.605, 0.57],
    jepit = (v, a, b) => Math.max(a, Math.min(b, v)),
    kali = (t, k) => t.map(v => v * k),
    W3 = (q, u, y) => [q.x - q.tz * u, y, q.z + q.tx * u];
  const warnai = (sel, w) => w.map((v, i) => v / RATA[sel][i]),
    bibitnya = b =>
      Math.abs(((b.x ?? b.garis?.[0].x ?? 1) * 73.1 + (b.z ?? b.garis?.[0].z ?? 1) * 31.7) | 0) + 11;
  // Bahan dinding tetap untuk badan(): m = 0 cat, 1 bata, 2 papan, 3 semen
  const dind = (t, m = 0, sd = 7, o = {}) => ({
    k: 0.01 + 0.004 * m + 0.0001 * (4.5 + (sd % 32)),
    m,
    t,
    kus: [0.42, 0.27, 0.17],
    pin: [0.55, 0.58, 0.6],
    jal: 1,
    topi: 0,
    sd: sd * 131,
    ...o,
  });
  // Ambil titik garis kira-kira tiap d meter, sudut pagar selalu ikut
  const potong = (G, d) => {
    const O = [G[0]];
    for (let i = 1; i < G.length; i++) {
      const l = O[O.length - 1];
      if (
        (G[i].sudut && Math.hypot(G[i].x - l.x, G[i].z - l.z) + Math.abs(G[i].tx - l.tx) > 0.02) ||
        G[i].s - l.s >= d - 0.01 ||
        i === G.length - 1
      )
        O.push(G[i]);
    }
    return O;
  };
  // Tembok mengikuti garis: u0 < u1 = tepi kiri dan kanan, A[i] = tinggi atas, bw(q, u) = kaki
  function pita(g, Q, u0, u1, A, bw, o = {}) {
    const n = Q.length - 1,
      k = o.k ?? 0.04,
      t = o.t || SEMEN;
    g.tempat();
    for (let i = 0; i < n; i++) {
      const a = Q[i],
        b = Q[i + 1];
      if (Math.hypot(a.x - b.x, a.z - b.z) < 0.05 || (o.lompat && o.lompat(i))) continue;
      const y0 = A[i],
        y1 = A[i + 1];
      for (const [u, s] of [
        [u1, 1],
        [u0, -1],
      ]) {
        const N = [-a.tz * s, 0, a.tx * s],
          M = [-b.tz * s, 0, b.tx * s];
        g.q(W3(a, u, y0), W3(b, u, y1), W3(b, u, bw(b, u)), W3(a, u, bw(a, u)), 'px', {
          t,
          k,
          n: N,
          nn: [N, M, M, N],
          mx: [a.s, b.s],
          uk: o.uk ?? 3,
          gelap: o.gelap || 0.94,
        });
      }
      g.q(W3(a, u0, y0), W3(b, u0, y1), W3(b, u1, y1), W3(a, u1, y0), 'px', {
        t: o.ta || kali(t, 0.95),
        k: o.ka ?? k,
        n: [0, 1, 0],
        uk: o.uka ?? 1.8,
        mx: [a.s, b.s],
      });
    }
    for (const [i, s] of [
      [0, -1],
      [n, 1],
    ]) {
      const q = Q[i];
      g.q(W3(q, u0, A[i]), W3(q, u1, A[i]), W3(q, u1, bw(q, u1)), W3(q, u0, bw(q, u0)), 'px', {
        t,
        k,
        n: [q.tx * s, 0, q.tz * s],
        uk: 1.6,
      });
    }
  }
  const halus = (A, n = 2) => {
    for (let k = 0; k < n; k++)
      A = A.map((v, i) => (i && i < A.length - 1 ? (A[i - 1] + v * 2 + A[i + 1]) / 4 : v));
    return A;
  };

  // ---------- tepi jalan raya ----------
  // Tembok penahan beton bernoda. tinggi = dari kaki ke atas (tanpa itu: y titik, atau tanah di sisi tinggi). sisi = sisi rendah (1 kanan, -1 kiri; ditebak dari tanah), tingkat + mundur = beberapa tembok sejajar ke bawah, lancip = ujung yang menurun (m), coret = lukisan dinding abstrak
  P['tembok-tahan'] = (g, b, { tinggi, kabel }) => {
    const G = b.garis,
      tb = b.tebal ?? 0.9,
      punyaY = b.jalur !== undefined || (b.titik && b.titik[0].length > 2);
    let c = 0;
    for (const q of G) for (const s of [1, -1]) c += s * tinggi(...(p => [p[0], p[2]])(W3(q, s * 4, 0)));
    const sd = b.sisi || (c > 0 ? -1 : 1),
      n = b.tingkat || 1;
    for (let k = 0; k < n; k++) {
      const gs = k * (b.mundur ?? 5) * sd,
        Q = potong(
          G.map(q => ({ ...q, x: q.x - q.tz * gs, z: q.z + q.tx * gs })),
          4,
        ),
        T = G[G.length - 1].s - G[0].s,
        tn = (q, u) => {
          const p = W3(q, u, 0);
          return tinggi(p[0], p[2]);
        },
        kaki = q => Math.min(tn(q, sd * (tb / 2 + 0.5)), tn(q, sd * (tb / 2 + 1.6)));
      let A = halus(
        Q.map(q =>
          b.tinggi
            ? kaki(q) + b.tinggi
            : punyaY && !k
              ? q.y
              : Math.max(tn(q, -sd * (tb / 2 + 0.6)), tn(q, -sd * (tb / 2 + 1.8))) + 0.35,
        ),
        3,
      );
      if (b.lancip)
        A = A.map((v, i) => {
          const e = Math.min(Q[i].s - G[0].s, T - Q[i].s + G[0].s),
            y0 = kaki(Q[i]) + 0.8;
          return e < b.lancip ? y0 + (v - y0) * (0.35 + (0.65 * e) / b.lancip) : v;
        });
      A = A.map((v, i) => Math.max(v, kaki(Q[i]) + 0.5));
      pita(g, Q, -tb / 2, tb / 2, A, (q, u) => tn(q, u) - 0.9, {
        t: b.warna || [0.6, 0.605, 0.6],
        ta: [0.5, 0.45, 0.39],
        ka: 0.04,
        uk: 5,
        uka: 3,
      });
      // bibir atas yang sedikit menonjol dan sambungan tegak tiap 12 m
      const e = sd * (tb / 2 + 0.06);
      for (let i = 0; i < Q.length - 1; i++) {
        const a = Q[i],
          d = Q[i + 1],
          N = [-a.tz * sd, 0, a.tx * sd];
        g.q(
          W3(a, e, A[i] + 0.02),
          W3(d, e, A[i + 1] + 0.02),
          W3(d, e, A[i + 1] - 0.26),
          W3(a, e, A[i] - 0.26),
          'px',
          { t: [0.53, 0.5, 0.45], k: 0.04, n: N, mx: [a.s, d.s], uk: 0.9 },
        );
        if (i % 3 === 1) {
          const u = sd * (tb / 2 + 0.012),
            f = 0.07;
          g.q(
            W3({ ...a, x: a.x - a.tx * f, z: a.z - a.tz * f }, u, A[i] - 0.1),
            W3({ ...a, x: a.x + a.tx * f, z: a.z + a.tz * f }, u, A[i] - 0.1),
            W3({ ...a, x: a.x + a.tx * f, z: a.z + a.tz * f }, u, kaki(a)),
            W3({ ...a, x: a.x - a.tx * f, z: a.z - a.tz * f }, u, kaki(a)),
            'px',
            { t: [0.24, 0.23, 0.21], n: N, uk: 0.8 },
          );
        }
      }
      // noda air hitam dari bibir atas: tempelan tembus pandang, ikut lintasan jalan
      {
        const R = rng(bibitnya(b) + k * 77),
          e2 = sd * (tb / 2 + 0.09),
          s0 = Q[0].s;
        for (let s = s0 + 1; s < s0 + T - 1; s += 1.1 + R() * 1.7) {
          let i = 0;
          while (i < Q.length - 2 && Q[i + 1].s < s) i++;
          const a = Q[i],
            d = Q[i + 1],
            f = (s - a.s) / Math.max(0.01, d.s - a.s),
            y = A[i] + (A[i + 1] - A[i]) * f,
            hh = Math.max(0.6, y - kaki(a)),
            l = Math.min(hh * (0.35 + R() * 0.65), 5),
            w = 0.35 + R() * 1.1,
            o = kabel.p.length / 3,
            m = { x: a.x + (d.x - a.x) * f, z: a.z + (d.z - a.z) * f, tx: a.tx, tz: a.tz };
          for (const [u, v] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ]) {
            kabel.p.push(
              ...W3({ ...m, x: m.x + m.tx * u * w, z: m.z + m.tz * u * w }, e2, y - 0.02 - (v < 0 ? 0 : l)),
            );
            kabel.n.push(0, 1, 0);
            kabel.c.push(0.135, 0.135, 0.125, 1.5);
            kabel.u.push(u, v < 0 ? 0.1 : 1);
            kabel.w.push((b.noda ?? 0.75) * 0.4 * (0.5 + R() * 0.5), 0);
          }
          kabel.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
          kabel.k.push(2.5, 2.5);
        }
      }
      if (b.coret && !k) coretan(g, Q, A, sd * (tb / 2 + 0.05), sd, T, bibitnya(b), kaki, b.coret);
    }
  };
  // Lukisan dinding abstrak: bidang putih bertumpuk di atas dasar gelap, dan pita warna tak beraturan di kaki tembok. Tidak ada huruf
  function coretan(g, Q, A, u, sd, T, bibit, kaki, luas) {
    const R = rng(bibit * 17 + 5),
      s0 = Q[0].s,
      L = T * (luas > 1 ? Math.min(1, luas / T) : 0.52),
      a0 = s0 + T * 0.1,
      di = s => {
        let i = 0;
        while (i < Q.length - 2 && Q[i + 1].s < s) i++;
        const a = Q[i],
          b = Q[i + 1],
          f = jepit((s - a.s) / Math.max(0.01, b.s - a.s), 0, 1);
        return {
          x: a.x + (b.x - a.x) * f,
          z: a.z + (b.z - a.z) * f,
          tx: a.tx,
          tz: a.tz,
          y: A[i] + (A[i + 1] - A[i]) * f,
          k: kaki(a) + (kaki(b) - kaki(a)) * f,
        };
      };
    const F = (pts, t, d) => {
        const p = pts.map(([s, h]) => {
            const q = di(s);
            return W3(q, u + sd * d, q.k + 0.3 + (q.y - q.k - 0.7) * h);
          }),
          q0 = di(pts[0][0]);
        g.q(...p, 'px', { t, k: 0.04, n: [-q0.tz * sd, 0, q0.tx * sd], uk: 1.2 });
      },
      r = q => (R() - 0.5) * q;
    F(
      [
        [a0 - 0.4, 0.92],
        [a0 + L * 0.5, 0.96],
        [a0 + L * 0.5, 0.3],
        [a0 - 0.1, 0.27],
      ],
      [0.2, 0.21, 0.24],
      0,
    );
    F(
      [
        [a0 + L * 0.5, 0.96],
        [a0 + L + 0.2, 0.9],
        [a0 + L + 0.5, 0.3],
        [a0 + L * 0.5, 0.3],
      ],
      [0.2, 0.21, 0.24],
      0,
    );
    for (let k = 0, m = Math.max(8, Math.round(L * 0.8)); k < m; k++) {
      const a = a0 + 0.3 + ((L - 0.8) * (k + 0.5)) / m,
        t = kali([0.84, 0.85, 0.84], 0.88 + R() * 0.14),
        w = 0.22 + R() * 0.3,
        c = R(),
        d = 0.01 + (k % 3) * 0.006;
      if (c < 0.45)
        F(
          [
            [a - w + r(0.3), 0.86 + r(0.1)],
            [a + w, 0.87 + r(0.08)],
            [a + w + r(0.4), 0.38 + r(0.1)],
            [a - w, 0.37],
          ],
          t,
          d,
        );
      else if (c < 0.75)
        F(
          [
            [a - w * 3, 0.84 + r(0.1)],
            [a + w * 2, 0.86],
            [a + w * 2.2, 0.68 + r(0.05)],
            [a - w * 2.6, 0.66],
          ],
          t,
          d,
        );
      else
        F(
          [
            [a - w * 2, 0.6 + r(0.12)],
            [a - w * 0.4, 0.64],
            [a + w * 3, 0.4],
            [a + w * 1.2, 0.36],
          ],
          t,
          d,
        );
    }
    const WN = [
      [0.72, 0.6, 0.2],
      [0.36, 0.52, 0.66],
      [0.62, 0.34, 0.4],
      [0.8, 0.79, 0.74],
      [0.34, 0.48, 0.4],
      [0.24, 0.25, 0.28],
    ];
    for (let s = s0 + 1; s < s0 + T - 2;) {
      const w = 1 + R() * 2.4,
        h = 0.1 + R() * 0.15;
      F(
        [
          [s + r(0.5), h + r(0.05)],
          [s + w + r(0.5), h + r(0.05)],
          [s + w, 0.01],
          [s, 0.0],
        ],
        kali(pilih(R, WN), 0.85 + R() * 0.2),
        0.012,
      );
      s += w * (0.7 + R() * 0.7);
    }
  }
  // Tembok beton rendah di tepi jalan: tinggi .9, tebal .32, bertopi pudar, ada bagian yang gompal
  P['tembok-rendah'] = (g, b, { tinggi }) => {
    const Q = potong(b.garis, 4),
      R = rng(bibitnya(b)),
      tb = b.tebal ?? 0.32,
      h = b.tinggi ?? 0.9,
      tn = q => tinggi(q.x, q.z),
      ds = Q.map(q => (b.titik && b.titik[0].length < 3 ? tn(q) : Math.max(tn(q), q.y - 0.4)));
    const A = halus(ds, 1).map(
      (v, i) => Math.max(v, ds[i] - 0.15) + h + (R() < 0.05 ? -0.35 * R() : 0) + (R() - 0.5) * 0.04,
    );
    pita(
      g,
      Q,
      -tb / 2,
      tb / 2,
      A,
      (q, u) => {
        const p = W3(q, u, 0);
        return tinggi(p[0], p[2]) - 0.5;
      },
      { t: b.warna || [0.655, 0.635, 0.58], ta: [0.6, 0.575, 0.52], uk: 2.2, uka: 1.1 },
    );
  };
  // Pagar panel beton pracetak: panel 2,4 m bertingkat mengikuti tanah, tiang di tiap sambungan
  P['pagar-tembok'] = (g, b, { tinggi }) => {
    const Q = potong(b.garis, b.panel ?? 2.4),
      h = b.tinggi ?? 1.9,
      R = rng(bibitnya(b)),
      dasar = b.warna || [0.665, 0.65, 0.6];
    for (let i = 0; i < Q.length; i++) {
      const a = Q[i],
        d = Q[i + 1],
        r = Math.atan2(a.tz, a.tx),
        y = tinggi(a.x, a.z),
        y1 = d ? tinggi(d.x, d.z) : y,
        L = d ? Math.hypot(d.x - a.x, d.z - a.z) : 0,
        atas = Math.max(y, y1) + h;
      g.tempat(a.x, 0, a.z, r);
      g.kotak(0, Math.min(y, y1) - 0.5, 0, 0.17, atas + 0.08 - Math.min(y, y1) + 0.5, 0.19, 'px', {
        t: kali(dasar, 1.02),
        k: 0.04,
        uk: 0.6,
        muka: 'fbrlt',
      });
      if (!d || L < 0.1 || R() < (b.rusak ?? 0.012)) continue;
      const t = kali(dasar, 0.9 + R() * 0.16),
        c = Math.atan2(d.z - a.z, d.x - a.x);
      g.tempat(a.x, 0, a.z, c);
      const bw = Math.min(y, y1) - 0.4;
      for (const s of [1, -1])
        g.q([0, atas, s * 0.04], [L, atas, s * 0.04], [L, bw, s * 0.04], [0, bw, s * 0.04], 'px', {
          t,
          k: 0.04,
          n: [0, 0, s],
          uk: 2,
          mx: [a.s, d.s],
        });
      g.q([0, atas, -0.04], [L, atas, -0.04], [L, atas, 0.04], [0, atas, 0.04], 'px', {
        t: kali(t, 1.05),
        k: 0.04,
        n: [0, 1, 0],
        uk: 0.7,
      });
      g.tabrak(
        [0, atas, -0.4],
        [L, atas, -0.4],
        [L, atas, 0.4],
        [0, atas, -0.4],
        [L, atas, 0.4],
        [0, atas, 0.4],
      );
    }
    g.tempat();
  };
  // Kaki tiang di tepi jalan: di tanah, atau di bahu (sebelah dalam tembok) kalau tanahnya jatuh lebih dari .7 m
  const tapak = (q, sisi, u, tinggi) => {
    const p = W3(q, sisi * u, 0),
      t = tinggi(p[0], p[2]);
    if (q.y - t < 0.7) return [p[0], t, p[2]];
    const d = W3(q, sisi * (u - 1.05), 0);
    return [d[0], q.y, d[2]];
  };
  // Lampu jalan panel surya 7 m: panel di puncak, lengan lampu di bawahnya menjorok ke jalan
  function lampu(g, x, y, z, r, R) {
    g.tempat(x, y, z, r);
    const p = [0.66, 0.675, 0.68];
    g.kotak(0, -0.6, 0, 0.42, 0.85, 0.42, 'px', { t: [0.63, 0.61, 0.56], k: 0.04, uk: 0.5 });
    g.batang([0, 0.2, 0], [0, 6.9, 0], 0.13, p, 6, 2.6);
    g.batang([0, 5.95, 0], [0, 6.35, 1.75], 0.07, p, 4, 1.2);
    g.kotak(0, 6.33, 2.0, 0.24, 0.08, 0.62, 'px', { t: [0.8, 0.81, 0.8], uk: 0.7 });
    g.batang([0, 6.9, 0], [0, 7.05, 0], 0.1, p, 4, 0.4);
    const m = R() * 0.08 + 0.16,
      S = (u, v, e) => [u * 0.55, 7.12 + v * m + e, v * 0.42];
    g.q(S(-1, -1, 0.02), S(1, -1, 0.02), S(1, 1, 0.02), S(-1, 1, 0.02), 'px', {
      t: [0.76, 0.78, 0.8],
      n: [0, 1, 0.3],
      uk: 1,
    });
    g.q(
      [-0.5, 7.12 - m * 0.9 + 0.035, -0.38],
      [0.5, 7.12 - m * 0.9 + 0.035, -0.38],
      [0.5, 7.12 + m * 0.9 + 0.035, 0.38],
      [-0.5, 7.12 + m * 0.9 + 0.035, 0.38],
      'px',
      { t: [0.13, 0.16, 0.23], k: 0.34, n: [0, 1, -0.3], uk: 0.9 },
    );
    g.q(S(-1, -1, -0.03), S(1, -1, -0.03), S(1, 1, -0.03), S(-1, 1, -0.03), 'px', {
      t: [0.5, 0.51, 0.52],
      n: [0, -1, 0],
      uk: 1,
    });
    g.kotak(0.0, 5.2, -0.14, 0.3, 0.42, 0.2, 'px', { t: [0.72, 0.73, 0.73], uk: 0.4 });
  }
  P['lampu-surya'] = (g, b, { tinggi }) => {
    const R = rng(bibitnya(b));
    if (b.letak)
      for (const { q, sisi } of b.letak) {
        const p = tapak(q, sisi, b.geser2, tinggi);
        lampu(g, p[0], p[1], p[2], Math.atan2(q.tz, q.tx) + (sisi > 0 ? Math.PI : 0), R);
      }
    else if (b.garis)
      for (const q of potong(b.garis, b.jarak || 30))
        lampu(g, q.x, tinggi(q.x, q.z), q.z, Math.atan2(q.tz, q.tx) + (b.putar || 0), R);
    else lampu(g, b.x, b.y ?? tinggi(b.x, b.z), b.z, b.putar || 0, R);
  };
  // Rambu kuning belah ketupat bergambar panah tikungan, tanpa tulisan
  function rambu(g, x, y, z, r, arah) {
    g.tempat(x, y, z, r);
    g.batang([0, -0.5, 0], [0, 2.9, 0], 0.09, [0.62, 0.63, 0.63], 5, 1);
    const q = (P0, t, e) => g.q(...P0.map(([a, h]) => [a * arah, h, e]), 'px', { t, n: [0, 0, 1], uk: 0.6 }),
      K = (s, e, t) =>
        q(
          [
            [0, 2.55 + s],
            [s, 2.55],
            [0, 2.55 - s],
            [-s, 2.55],
          ],
          t,
          e,
        );
    K(0.52, 0.05, [0.1, 0.1, 0.1]);
    K(0.47, 0.062, [0.9, 0.7, 0.1]);
    q(
      [
        [-0.1, 2.52],
        [-0.02, 2.52],
        [-0.02, 2.24],
        [-0.1, 2.24],
      ],
      [0.08, 0.08, 0.08],
      0.075,
    );
    q(
      [
        [-0.1, 2.52],
        [0.1, 2.72],
        [0.16, 2.66],
        [-0.02, 2.48],
      ],
      [0.08, 0.08, 0.08],
      0.075,
    );
    q(
      [
        [0.05, 2.8],
        [0.24, 2.8],
        [0.24, 2.6],
        [0.145, 2.7],
      ],
      [0.08, 0.08, 0.08],
      0.075,
    );
    g.q([-0.52, 2.55, 0.04], [0, 3.07, 0.04], [0.52, 2.55, 0.04], [0, 2.03, 0.04], 'px', {
      t: [0.55, 0.56, 0.56],
      n: [0, 0, -1],
      uk: 0.6,
    });
  }
  P.rambu = (g, b, { tinggi }) => {
    if (b.letak)
      for (const { q, sisi, arah } of b.letak) {
        const p = tapak(q, sisi, b.geser2, tinggi);
        rambu(g, p[0], p[1], p[2], Math.atan2(q.tz, q.tx) + ((sisi < 0 ? 1 : -1) * Math.PI) / 2, arah);
      }
    else rambu(g, b.x, b.y ?? tinggi(b.x, b.z), b.z, b.putar || 0, b.arah || 1);
  };
  // Deret tiang listrik beton mengikuti garis, tiga kabel melendut + satu kabel tebal di bawahnya
  P['tiang-listrik'] = (g, b, { tinggi, kabel }) => {
    const Q = potong(b.garis, b.jarak || 40).filter(
        (q, i, L) => !i || i === L.length - 1 || L[L.length - 1].s - q.s > 12,
      ),
      T = Q.map(q => ({ x: q.x, y: tinggi(q.x, q.z), z: q.z, r: Math.atan2(q.tz, q.tx) + Math.PI / 2 })),
      kw = (p, q, lk, t) => {
        const F = f => [
          p[0] + (q[0] - p[0]) * f,
          p[1] + (q[1] - p[1]) * f - 4 * lk * f * (1 - f),
          p[2] + (q[2] - p[2]) * f,
        ];
        for (let k = 0; k < 7; k++) kabel.batang(F(k / 7), F((k + 1) / 7), t, [0.1, 0.1, 0.11], 3, 9);
      };
    T.forEach((t, i) => {
      g.tempat(t.x, t.y, t.z, t.r);
      tiangListrik(g, b.trafo === i);
      (g.tiang ||= []).push({ x: t.x, z: t.z, c: 1, s: 0, a: 0.3, b: 0.3, y0: t.y, y1: t.y + 8.5 });
      if (!i) return;
      const p = T[i - 1],
        d = Math.hypot(p.x - t.x, p.z - t.z);
      for (const e of [-0.7, 0, 0.7])
        kw(
          [p.x + Math.cos(p.r) * e, p.y + 8.3, p.z + Math.sin(p.r) * e],
          [t.x + Math.cos(t.r) * e, t.y + 8.3, t.z + Math.sin(t.r) * e],
          (d * d) / 2600,
          0.014,
        );
      kw([p.x, p.y + 7.2, p.z], [t.x, t.y + 7.2, t.z], (d * d) / 2000, 0.024);
    });
  };

  // ---------- lantai semen ----------
  const dunia = (g, x, z) => {
    const m = g.m;
    return [m[0] * x + m[1] * z + m[4], m[2] * x + m[3] * z + m[6]];
  };
  // Titik lantai yang mewakili tanah di satu petak: agak di atas, tapi tidak ikut satu gundukan
  const duduk = (tinggi, b, [x0, x1, z0, z1]) => {
    if (b.y !== undefined) return b.y;
    const c = Math.cos(b.putar || 0),
      s = Math.sin(b.putar || 0),
      H = [];
    for (let i = 0; i <= 4; i++)
      for (let j = 0; j <= 3; j++) {
        const u = x0 + ((x1 - x0) * i) / 4,
          v = z0 + ((z1 - z0) * j) / 3;
        H.push(tinggi(b.x + c * u - s * v, b.z + s * u + c * v));
      }
    H.sort((p, q) => p - q);
    return H[(H.length * 0.85) | 0] + 0.08;
  };
  // Pelat datar bertepi: segi empat x0..x1, z0..z1 setinggi y, tepinya turun ke tanah
  function pelat(g, x0, x1, z0, z1, y, t, o = {}) {
    const n = Math.max(1, Math.round((x1 - x0) / 12)),
      m = Math.max(1, Math.round((z1 - z0) / 12)),
      X = i => x0 + ((x1 - x0) * i) / n,
      Z = j => z0 + ((z1 - z0) * j) / m,
      d = o.dalam ?? 1.2;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++)
        g.q([X(i), y, Z(j)], [X(i + 1), y, Z(j)], [X(i + 1), y, Z(j + 1)], [X(i), y, Z(j + 1)], 'px', {
          t,
          k: o.k ?? 0.08,
          n: [0, 1, 0],
          uk: 6,
        });
    if (d)
      g.kotak((x0 + x1) / 2, y - d, (z0 + z1) / 2, x1 - x0, d, z1 - z0, 'px', {
        t: o.tt || [0.56, 0.54, 0.5],
        k: 0.04,
        muka: 'fbrl',
        uk: 1.6,
      });
  }
  // Lantai bekas bangunan: pelat 3 m yang pecah, miring sedikit, tepinya ompong, dan warnanya belang. lebar x panjang
  P['lapangan-semen'] = (g, b, { tinggi }) => {
    const w = b.lebar || 38,
      d = b.panjang || 14,
      R = rng(bibitnya(b)),
      nx = Math.round(w / 3.1),
      nz = Math.round(d / 2.9),
      px = w / nx,
      pz = d / nz,
      dasar = b.warna || [0.655, 0.62, 0.6];
    g.tempat(b.x, 0, b.z, b.putar || 0);
    const H = (x, z) => {
      const [X, Z] = dunia(g, x, z);
      return tinggi(X, Z);
    };
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const tepi = i === 0 || j === 0 || i === nx - 1 || j === nz - 1;
        if (R() < (tepi ? 0.2 : 0.035)) continue;
        const x0 = -w / 2 + i * px,
          z0 = -d / 2 + j * pz,
          c = 0.004 + R() * 0.016,
          J = () => (tepi ? (R() - 0.5) * 0.7 : (R() - 0.5) * 0.05),
          y0 = Math.max(H(x0, z0), H(x0 + px, z0), H(x0, z0 + pz), H(x0 + px, z0 + pz)) + 0.06,
          t = kali(dasar, (R() < 0.22 ? 0.8 : 0.94) + R() * 0.12),
          miring = 0.03 + R() * 0.03,
          P4 = [
            [x0 + c + (i ? 0 : J()), z0 + c + (j ? 0 : J())],
            [x0 + px - c + (i < nx - 1 ? 0 : J()), z0 + c + (j ? 0 : J())],
            [x0 + px - c + (i < nx - 1 ? 0 : J()), z0 + pz - c + (j < nz - 1 ? 0 : J())],
            [x0 + c + (i ? 0 : J()), z0 + pz - c + (j < nz - 1 ? 0 : J())],
          ].map(([x, z]) => [x, Math.max(H(x, z), y0 - 0.35) + 0.06 + (R() - 0.5) * miring, z]);
        const patah = R() < 0.3;
        if (patah) {
          const e = 0.25 + R() * 0.5,
            A2 = (a, b, f) => a.map((v, q) => v + (b[q] - v) * f),
            m0 = A2(P4[0], P4[1], e),
            m1 = A2(P4[3], P4[2], 1 - e),
            s = 0.03,
            dn = 0.02 + R() * 0.03;
          g.q(P4[0], [m0[0] - s, m0[1], m0[2]], [m1[0] - s, m1[1], m1[2]], P4[3], 'px', {
            t,
            k: 0.08,
            n: [0, 1, 0],
            uk: 3,
          });
          if (R() < 0.85)
            g.q([m0[0] + s, m0[1] - dn, m0[2]], P4[1], P4[2], [m1[0] + s, m1[1] - dn, m1[2]], 'px', {
              t: kali(t, 0.93),
              k: 0.08,
              n: [0, 1, 0],
              uk: 3,
            });
        } else g.q(...P4, 'px', { t, k: 0.08, n: [0, 1, 0], uk: 3 });
        if (tepi)
          for (let k = 0; k < 4; k++) {
            if ((k === 0 && j) || (k === 1 && i < nx - 1) || (k === 2 && j < nz - 1) || (k === 3 && i))
              continue;
            const a = P4[k],
              e = P4[(k + 1) % 4],
              n = [
                [0, 0, -1],
                [1, 0, 0],
                [0, 0, 1],
                [-1, 0, 0],
              ][k];
            g.q(a, e, [e[0], e[1] - 0.5, e[2]], [a[0], a[1] - 0.5, a[2]], 'px', {
              t: [0.5, 0.48, 0.44],
              n,
              uk: 0.7,
            });
          }
      }
    // sisa kolom pendek dan bongkahan
    for (let k = 0; k < 7; k++) {
      const x = (R() - 0.5) * w * 0.95,
        z = (R() - 0.5) * d * 0.9,
        s = 0.3 + R() * 0.6;
      g.kotak(x, H(x, z) - 0.1, z, s, 0.25 + R() * 0.35, s * (0.6 + R() * 0.6), 'px', {
        t: kali([0.6, 0.58, 0.54], 0.85 + R() * 0.2),
        k: 0.04,
        uk: 0.5,
      });
    }
  };
  P['lapangan-semen'].denah = b => [
    -(b.lebar || 38) / 2,
    (b.lebar || 38) / 2,
    -(b.panjang || 14) / 2,
    (b.panjang || 14) / 2,
  ];

  // ---------- bangunan ----------
  // Atap seng tambal sulam: bidang miring dari (z0, y0) ke (z1, y1) dipecah menurut D = [lebar, sel, warna sasaran]; ujung bawahnya tidak rata
  function tambal(g, x0, z0, y0, z1, y1, D, R, o = {}) {
    const s = Math.sign(z1 - z0),
      m = (y1 - y0) / Math.abs(z1 - z0),
      nr = [0, 1, -m * s];
    let x = x0;
    for (const [w, sel, t] of D) {
      const e = (R() - 0.35) * (o.acak ?? 0.35),
        h = (R() - 0.5) * 0.07,
        Z = z1 + s * e,
        y = y1 + m * e + h;
      g.q([x - 0.06, y0 + h, z0], [x + w + 0.06, y0 + h, z0], [x + w + 0.06, y, Z], [x - 0.06, y, Z], sel, {
        t: warnai(sel, t),
        n: nr,
        uk: 3,
        r: [0.06, 0.08, 0.94, 0.9],
      });
      g.q([x - 0.06, y, Z], [x + w + 0.06, y, Z], [x + w + 0.06, y - 0.1, Z], [x - 0.06, y - 0.1, Z], 'px', {
        t: kali(t, 0.5),
        n: [0, 0, s],
        uk: 0.5,
      });
      x += w;
    }
  }
  const LMBR = [0.8, 0.845, 0.89],
    PUTIHS = [0.95, 0.95, 0.935],
    ABUS = [0.655, 0.635, 0.62],
    KRT = [0.6, 0.5, 0.475],
    ABUG = [0.4, 0.41, 0.44];
  // Bangunan genteng menekuk di dalam tikungan: sayap panjang 29 x 9 m, sayap pendek 11 x 9 m, deret bilik beratap seng 23 x 8 m, halaman semen dan truk. +z = halaman (arah jalan). panjang = pengali panjang sayap, tekuk = sudut, bilik: 0 / halaman: 0 untuk menghilangkan
  P['gedung-genteng'] = (g, b, { tinggi, kulit, parkir }) => {
    const R = rng(bibitnya(b)),
      k = b.skala || 1,
      tk = b.tekuk ?? 0.62,
      LS = 29 * (b.panjang || 1),
      dn = [-28, 24, -3, 17],
      y = duduk(tinggi, b, dn),
      T = () => g.tempat(b.x, y, b.z, b.putar || 0, k, k, k),
      pts = dind([0.86, 0.855, 0.83], 0, 9),
      tua = dind([0.74, 0.7, 0.62], 0, 5),
      pud = dind([0.7, 0.8, 0.84], 0, 13);
    T();
    const G1 = ['g15', 'g11', 'g1', 'g12'],
      T1 = [
        [0.6, 0.375, 0.31],
        [0.655, 0.415, 0.335],
        [0.56, 0.36, 0.305],
        [0.63, 0.39, 0.32],
      ],
      sayap = (L, d, h, r, D, n, tt, geser) => {
        badan(g, L / 2, 0, L, d, h, { d: D, akar: -2.5 });
        const w = L / n;
        for (let i = 0; i < n; i++) {
          const s = G1[(i + geser) % 4],
            s2 = G1[(i + geser + 1) % 4],
            t = kali(T1[(i * 2 + geser) % 4], tt * (0.95 + R() * 0.1));
          pelana(g, w * (i + 0.5), 0, w, d, h, r, {
            d: D,
            atap: s,
            atap2: s2,
            ta: warnai(s, t),
            ta2: warnai(s2, kali(t, 0.96)),
            lis: 0,
            os: i === 0 || i === n - 1 ? 0.16 : 0.02,
            ob: 0.75,
            tanpaSegitiga: i > 0 && i < n - 1,
          });
        }
      };
    g.dalam(0, 0, 0, () => sayap(9.5, 9, 3.1, 5.3, pts, 1, 1.12, 3)); // sayap pendek, genteng lebih baru
    g.dalam(7.4, -1.0, tk, () => {
      sayap(LS, 8.8, 3.1, 5.55, tua, 3, 1, 0);
      kanopi(g, LS * 0.6, 4.35, LS * 0.62, 4.4, 3.1, 2.55, 'z6', {
        t: [1, 1, 1.02],
        bibir: [0.66, 0.66, 0.65],
        tiang: [0.55, 0.56, 0.55],
      });
      for (let i = 1; i < 5; i++)
        g.batang(
          [LS * (0.29 + i * 0.124), -0.3, 8.6],
          [LS * (0.29 + i * 0.124), 2.55, 8.6],
          0.11,
          [0.55, 0.56, 0.55],
          4,
          0.8,
        );
      g.q(
        [LS * 0.29, 0.05, 4.4],
        [LS * 0.91, 0.05, 4.4],
        [LS * 0.91, 0.05, 8.9],
        [LS * 0.29, 0.05, 8.9],
        'px',
        { t: [0.55, 0.53, 0.5], k: 0.08, n: [0, 1, 0], uk: 3 },
      );
      const q = LS * 0.16;
      g.kotak(q, 4.9, -2.2, 1.1, 0.5, 1.0, 'px', { t: [0.86, 0.86, 0.84], uk: 0.8 });
    });
    if (b.bilik !== 0) {
      const D = dind([0.8, 0.8, 0.77], 0, 21),
        z = 0.4;
      badan(g, -12.2, z, 23.2, 7.4, 2.9, { d: D, akar: -3 });
      const A = [];
      let x = 0;
      const urut = [
        [4.2, 'z8', LMBR],
        [2.5, 'z7', ABUS],
        [2.3, 'z8', kali(LMBR, 0.95)],
        [2.6, 'z5', KRT],
        [2.2, 'z8', LMBR],
        [3.6, 'z6', kali(LMBR, 0.93)],
        [6.4, 'z8', kali(LMBR, 0.98)],
      ];
      for (const q of urut) {
        A.push(q);
        x += q[0];
      }
      tambal(g, -24, z - 0.9, 4.0, z + 4.4, 2.95, A, R, { acak: 0.5 });
      const E = [];
      for (let q = 0; q < 23.6;) {
        const w = 1.8 + R() * 2.2,
          c = R();
        E.push([
          w,
          c < 0.5 ? 'z4' : c < 0.8 ? 'z1' : 'z8',
          c < 0.5 ? ABUS : c < 0.8 ? kali(ABUS, 0.86) : kali(LMBR, 0.92),
        ]);
        q += w;
      }
      tambal(g, -24.1, z - 1.0, 3.92, z - 4.9, 2.7, E, R, { acak: 1 });
      for (const e of [-1, 1])
        g.q(
          [-12.2 + e * 11.6, 3.95, z - 0.95],
          [-12.2 + e * 11.6, 3.95, z - 0.95],
          [-12.2 + e * 11.6, 2.8, z + 3.7],
          [-12.2 + e * 11.6, 2.75, z - 3.7],
          'px',
          { t: D.t, k: D.k, n: [e, 0, 0], uk: 2 },
        );
      for (const u of [-6.6, -5.3]) {
        for (const [i, j] of [
          [-0.42, -0.42],
          [0.42, -0.42],
          [0.42, 0.42],
          [-0.42, 0.42],
        ])
          g.batang([u + i, 2.4, z - 2.6 + j], [u + i, 4.35, z - 2.6 + j], 0.09, [0.42, 0.36, 0.33], 3, 0.5);
        g.kotak(u, 4.3, z - 2.6, 1.15, 0.09, 1.15, 'px', { t: [0.45, 0.42, 0.38], uk: 0.5 });
        toren(g, u, 4.39, z - 2.6, [0.8, 0.56, 0.58]);
      }
      // sayap seng melintang ke arah jalan, dan bilik biru muda di ujung
      badan(g, -20.2, 7.1, 4.6, 6.4, 2.7, { d: pts, akar: -2.5 });
      g.dalam(-20.2, 7.2, 0, () => {
        for (const [x0, x1, y0, y1] of [
          [-2.7, 0, 2.7, 3.35],
          [0, 2.7, 3.35, 2.7],
        ])
          g.q([x0, y0, -3.6], [x1, y1, -3.6], [x1, y1, 3.7], [x0, y0, 3.7], 'z8', {
            t: warnai('z8', [0.7, 0.755, 0.815]),
            n: [x0 < 0 ? -0.24 : 0.24, 1, 0],
            uk: 3,
          });
      });
      badan(g, -27.2, 0.6, 6, 5.6, 3.3, { d: pud, akar: -3 });
      g.q([-30.6, 3.75, -2.7], [-24, 4.0, -2.7], [-24, 3.85, 3.9], [-30.6, 3.55, 3.9], 'z5', {
        t: warnai('z5', ABUG),
        uk: 3,
      });
      g.q([-27.0, 3.98, -2.75], [-23.9, 4.06, -2.75], [-23.9, 4.0, 0.8], [-27.0, 3.9, 0.8], 'z4', {
        t: warnai('z4', ABUS),
        uk: 2,
      });
      for (const [a, h] of [
        [-29, 0.55],
        [-28.2, 0.75],
        [-27.3, 0.5],
      ])
        g.q(
          [a - 0.5, h + 0.5, 3.42],
          [a + 0.55, h + 0.62, 3.42],
          [a + 0.4, h - 0.15, 3.42],
          [a - 0.4, h - 0.2, 3.42],
          'px',
          { t: [0.16, 0.56, 0.68], k: 0.0105, n: [0, 0, 1], uk: 0.6 },
        );
      for (let i = 0; i < 4; i++)
        g.q(
          [-24 + i * 0.8, 2.5 - i * 0.1, -4.6 - i * 0.1],
          [-23.2 + i * 0.8, 2.4 - i * 0.1, -4.6 - i * 0.1],
          [-23.2 + i * 0.8, -0.6, -4.7],
          [-24 + i * 0.8, -0.6, -4.7],
          'z8',
          { t: warnai('z8', [0.26, 0.44, 0.66]), n: [0, 0, -1], uk: 1 },
        );
    }
    if (b.halaman !== 0) {
      const [p, l] = b.halaman || [31, 14],
        t = [0.665, 0.625, 0.6];
      pelat(g, -17.5, -17.5 + p, 4.2, 4.2 + l, 0.02, t);
      const c = Math.cos(b.putar || 0),
        s = Math.sin(b.putar || 0),
        pk = (x, z, r, j, w, kl) =>
          parkir(
            b.x + (c * x - s * z) * k,
            y + 0.04,
            b.z + (s * x + c * z) * k,
            (b.putar || 0) + r,
            j,
            w,
            1,
            kl,
          );
      if (b.truk !== 0) {
        pk(-5.5, 9.4, 0.06 + Math.PI, 3, [0.8, 0.72, 0.16], kulit(3, [0.17, 0.165, 0.17]));
        pk(-1.4, 6.6, 0.03, 0, [0.9, 0.9, 0.89]);
        pk(-15, 13.2, 0.5, 8, [0.7, 0.8, 0.2], kulit(8, [0.33, 0.27, 0.25], [0.62, 0.76, 0.16]));
      }
      g.tempat(b.x, y, b.z, b.putar || 0, k, k, k);
      for (const [a, e, j] of [
        [2.2, 5.4, 'kursi'],
        [-2.6, 5.3, 'ember'],
        [-9, 4.75, 'gas'],
        [-12, 4.75, 'pot'],
      ])
        g.dalam(a, e, 0, () => BARANG[j](g, R));
    }
    g.tempat();
  };
  P['gedung-genteng'].denah = b => {
    const k = b.skala || 1;
    return [-31 * k, 34 * (b.panjang || 1) * k, -6 * k, 19 * k];
  };
  // Warung rendah 15 x 8 m beratap seng dua warna. +z = muka (arah jalan)
  // Gedung panjang beratap genteng dengan blok dua lantai putih dan hijau muda di ujung +x, sayap rendah di belakangnya. x membujur, +z = halaman. panjang = seluruhnya (bawaan 62)
  P['gedung-hijau'] = (g, b, { tinggi }) => {
    const L = b.panjang || 62,
      X = L / 2,
      y = duduk(tinggi, b, [-X, X, -5, 5]),
      pt = dind([0.9, 0.94, 0.89], 0, 14),
      hj = [0.52, 0.8, 0.66],
      t1 = [0.68, 0.36, 0.25],
      t2 = [0.56, 0.32, 0.25],
      q = { d: pt, akar: -3 },
      n = 3,
      w = (L - 12) / n;
    g.tempat(b.x, y, b.z, b.putar || 0);
    for (let i = 0; i < n; i++) {
      const x = -X + w * (i + 0.5),
        t = i === 1 ? kali(t2, 0.72) : i ? t2 : t1;
      badan(g, x, 0, w, 7.4, 3.1, q);
      pelana(g, x, 0, w, 7.4, 3.1, 5.3, {
        d: pt,
        atap: 'g11',
        atap2: 'g15',
        ta: warnai('g11', t),
        ta2: warnai('g15', kali(t, 0.95)),
        lis: 0,
        os: i ? 0.02 : 0.4,
        ob: 0.8,
        tanpaSegitiga: i === 1,
      });
    }
    badan(g, X - 6, 0.6, 12, 8.6, 6.2, q);
    pelana(g, X - 6, 0.6, 12, 8.6, 6.2, 9, {
      d: pt,
      atap: 'g11',
      atap2: 'g11',
      ta: warnai('g11', kali(t1, 1.08)),
      ta2: warnai('g11', t1),
      lis: [0.9, 0.9, 0.86],
      os: 0.5,
      ob: 0.8,
    });
    for (const [h, k] of [
      [2.95, 0.3],
      [-0.1, 0.7],
    ])
      g.kotak(X - 6, h, 0.6, 12.12, k, 8.72, 'px', { t: hj, uk: 2, muka: 'fbrl' });
    for (const e of [0.6 + 4.36, 0.6 - 4.36])
      for (let i = 0; i < 3; i++) {
        g.kotak(X - 9.6 + i * 3.6, 3.9, e, 2.3, 1.5, 0.1, 'px', { t: [0.13, 0.27, 0.29], k: 0.34, uk: 1 });
        g.kotak(X - 9.6 + i * 3.6, 4.6, e, 2.4, 0.1, 0.14, 'px', { t: [0.86, 0.92, 0.88], uk: 1 });
      }
    for (let i = 0; i < 2; i++)
      g.kotak(X + 0.05, 3.9, -1.2 + i * 3.6, 0.1, 1.5, 2.2, 'px', { t: [0.13, 0.27, 0.29], k: 0.34, uk: 1 });
    if (b.sayap !== 0) {
      badan(g, X - 7, 7.2, 8, 4.8, 2.8, q);
      pelana(g, X - 7, 7.2, 8, 4.8, 2.8, 4.3, {
        d: pt,
        atap: 'g11',
        atap2: 'g11',
        ta: warnai('g11', t1),
        ta2: warnai('g11', kali(t1, 0.92)),
        lis: 0,
        os: 0.4,
        ob: 0.5,
      });
    }
    g.tempat();
  };
  P['gedung-hijau'].denah = b => [-(b.panjang || 62) / 2 - 1, (b.panjang || 62) / 2 + 1, -5, 10];
  P.warung = (g, b, { tinggi }) => {
    const L = b.lebar || 15,
      d = b.panjang || 7.4,
      X = L / 2,
      Z = d / 2,
      R = rng(bibitnya(b)),
      y = duduk(tinggi, b, [-X, X, -Z, Z]),
      D = dind([0.8, 0.82, 0.8], 0, 17),
      h = 2.55,
      r = 3.35;
    g.tempat(b.x, y, b.z, b.putar || 0);
    pelat(g, -X - 0.6, X + 0.6, -Z - 0.4, Z + 1.6, 0.02, [0.6, 0.57, 0.53]);
    badan(g, 0, -0.5, L - 0.8, d - 1.4, h, { d: D, akar: -1.5 });
    const m = b.belah ?? 0.52,
      w1 = L * m,
      w2 = L - w1,
      p2 = (w, sel, t) =>
        Array.from({ length: Math.round(w / 1.9) }, (_, i, A) => [
          w / Math.round(w / 1.9),
          sel,
          kali(t, 0.93 + R() * 0.1),
        ]);
    const D1 = [...p2(w1, 'z6', [0.945, 0.945, 0.93]), ...p2(w2, 'z1', [0.665, 0.64, 0.625])],
      D2 = [...p2(w1, 'z6', [0.9, 0.9, 0.885]), ...p2(w2, 'z4', [0.61, 0.59, 0.575])];
    tambal(g, -X, -0.4, r, Z + 0.55, h + 0.05, D1, R, { acak: 0.3 });
    tambal(g, -X, -0.4, r - 0.05, -Z - 0.5, h - 0.1, D2, R, { acak: 0.3 });
    g.batang([-X, r + 0.03, -0.4], [-X + w1, r + 0.03, -0.4], 0.22, [0.86, 0.86, 0.84], 3, 0.8);
    g.batang([-X + w1, r, -0.4], [X, r, -0.4], 0.2, [0.56, 0.54, 0.52], 3, 0.8);
    for (const e of [-1, 1])
      g.q(
        [e * (X - 0.4), r - 0.05, -0.4],
        [e * (X - 0.4), r - 0.05, -0.4],
        [e * (X - 0.4), h - 0.1, d / 2 - 1.2],
        [e * (X - 0.4), h - 0.1, -d / 2 + 0.2],
        'px',
        { t: D.t, k: D.k, n: [e, 0, 0], uk: 2 },
      );
    for (let i = 0; i <= 5; i++)
      g.batang(
        [-X + 0.3 + (i * (L - 0.6)) / 5, -0.4, Z + 0.35],
        [-X + 0.3 + (i * (L - 0.6)) / 5, h + 0.05, Z + 0.35],
        0.09,
        [0.44, 0.36, 0.28],
        4,
        0.7,
      );
    for (const [x, w] of [
      [-X * 0.55, 3.2],
      [X * 0.1, 2.6],
    ]) {
      g.kotak(x, 0, Z - 0.75, w, 0.95, 0.55, 'px', {
        t: pilih(R, [
          [0.44, 0.33, 0.24],
          [0.4, 0.52, 0.56],
          [0.66, 0.62, 0.54],
        ]),
        k: 0.0185,
        uk: 1.2,
      });
    }
    for (const [x, j] of [
      [X * 0.62, 'kursi'],
      [-X * 0.1, 'meja'],
      [X * 0.85, 'gas'],
      [-X * 0.85, 'ember'],
    ])
      g.dalam(x, Z - 0.5, 0, () => BARANG[j](g, R));
    if (b.sumur !== 0) {
      g.dalam(-X * 0.1, -Z - 2.6, 0, () => {
        tong(g, 0, 0, 0.75, 0.7, [0.62, 0.6, 0.55], 0, 0.175, 0.75, 0);
        tong(g, 1.7, 0.3, 0.32, 0.85, [0.56, 0.16, 0.14]);
      });
    }
  };
  P.warung.denah = b => [
    -(b.lebar || 15) / 2 - 1,
    (b.lebar || 15) / 2 + 1,
    -(b.panjang || 7.4) / 2 - 1,
    (b.panjang || 7.4) / 2 + 2,
  ];
  // Gardu 16 x 7 m: tembok putih keliling, kotak alat biru muda, bilik beton beratap datar, satu tiang lampu
  P.gardu = (g, b, { tinggi }) => {
    const X = (b.lebar || 16) / 2,
      Z = (b.panjang || 7) / 2,
      h = b.tinggi || 2.7,
      y = duduk(tinggi, b, [-X, X, -Z, Z]),
      pt = [0.93, 0.92, 0.89],
      tb = 0.2;
    g.tempat(b.x, y, b.z, b.putar || 0);
    pelat(g, -X, X, -Z, Z, 0, [0.4, 0.385, 0.38], { dalam: 2.6, tt: [0.66, 0.65, 0.62] });
    const sisi = (x0, z0, x1, z1) => {
      const L = Math.hypot(x1 - x0, z1 - z0),
        r = Math.atan2(z1 - z0, x1 - x0),
        n = Math.max(1, Math.round(L / 2.7));
      g.dalam((x0 + x1) / 2, (z0 + z1) / 2, r, () => {
        const o = { t: pt, k: 0.0125, uk: 3 };
        for (const s of [1, -1])
          g.q(
            [-L / 2, h, (s * tb) / 2],
            [L / 2, h, (s * tb) / 2],
            [L / 2, -0.4, (s * tb) / 2],
            [-L / 2, -0.4, (s * tb) / 2],
            'px',
            { ...o, n: [0, 0, s] },
          );
        g.q([-L / 2, h, -tb / 2], [L / 2, h, -tb / 2], [L / 2, h, tb / 2], [-L / 2, h, tb / 2], 'px', {
          t: [0.52, 0.5, 0.46],
          n: [0, 1, 0],
          uk: 1.2,
        });
        for (let i = 0; i <= n; i++)
          g.kotak(-L / 2 + (L * i) / n, -0.4, 0, 0.3, h + 0.46, 0.3, 'px', {
            t: kali(pt, 1.02),
            k: 0.0125,
            uk: 0.7,
          });
      });
      g.tabrak(
        [x0 - 0.3, h, z0 - 0.3],
        [x1 + 0.3, h, z1 - 0.3],
        [x1 + 0.3, h, z1 + 0.3],
        [x0 - 0.3, h, z0 - 0.3],
        [x1 + 0.3, h, z1 + 0.3],
        [x0 - 0.3, h, z0 + 0.3],
      );
    };
    sisi(-X, Z, X, Z);
    sisi(X, -Z, -X, -Z);
    sisi(-X, -Z, -X, -0.9);
    sisi(-X, 1.2, -X, Z);
    sisi(X, Z, X, -Z);
    g.kotak(-X, 0, 0.15, 0.06, 2.1, 2.0, 'px', { t: [0.46, 0.5, 0.53], uk: 1.6 });
    g.kotak(-X * 0.38, 0, 0.2, 4.6, 0.35, 2.6, 'px', { t: [0.58, 0.57, 0.54], k: 0.04 });
    g.kotak(-X * 0.38, 0.35, 0.2, 4, 2.15, 1.95, 'px', { t: [0.66, 0.73, 0.79], k: 0.28, uk: 2 });
    g.kotak(-X * 0.38, 2.5, 0.2, 4.3, 0.12, 2.3, 'px', { t: [0.78, 0.85, 0.92], uk: 2.4 });
    for (let i = 0; i < 3; i++)
      for (const s of [1, -1])
        g.q(
          [-X * 0.38 - 1.75 + i * 1.25, 2.1, 0.2 + s * 0.985],
          [-X * 0.38 - 0.75 + i * 1.25, 2.1, 0.2 + s * 0.985],
          [-X * 0.38 - 0.75 + i * 1.25, 1.5, 0.2 + s * 0.985],
          [-X * 0.38 - 1.75 + i * 1.25, 1.5, 0.2 + s * 0.985],
          'px',
          { t: [0.4, 0.45, 0.5], n: [0, 0, s], uk: 0.5 },
        );
    const x = X - 2.6;
    badan(g, x, -Z + 2.1, 3, 3, 2.9, { d: dind([0.84, 0.83, 0.8], 0, 3), akar: -0.3 });
    g.kotak(x, 2.9, -Z + 2.1, 3.7, 0.22, 3.7, 'px', { t: [0.8, 0.78, 0.75], uk: 2 });
    g.q(
      [x - 1.7, 3.135, -Z + 0.4],
      [x + 1.7, 3.135, -Z + 0.4],
      [x + 1.7, 3.135, -Z + 3.8],
      [x - 1.7, 3.135, -Z + 3.8],
      'px',
      { t: [0.66, 0.58, 0.54], k: 0.08, n: [0, 1, 0], uk: 2 },
    );
    g.batang([X * 0.15, 0, -0.6], [X * 0.15, 7, -0.6], 0.15, BESI, 6, 2.4);
    g.batang([X * 0.15, 6.9, -0.6], [X * 0.15 - 1.2, 7.1, -0.6], 0.08, BESI, 4, 1);
    g.kotak(X * 0.15 - 1.4, 7.06, -0.6, 0.5, 0.08, 0.22, 'px', { t: [0.85, 0.85, 0.84], uk: 0.6 });
    g.kotak(X * 0.15 + 0.9, 0, -1.4, 0.7, 1.5, 0.4, 'px', { t: [0.7, 0.72, 0.7], uk: 0.8 });
  };
  P.gardu.denah = b => [
    -(b.lebar || 16) / 2 - 0.6,
    (b.lebar || 16) / 2 + 0.6,
    -(b.panjang || 7) / 2 - 0.6,
    (b.panjang || 7) / 2 + 0.6,
  ];
  P.peti = (g, b, { tinggi }) => {
    const L = b.lebar || 6.06;
    petiKemas(
      g,
      b.x,
      duduk(tinggi, b, [-L / 2, L / 2, -1.2, 1.2]),
      b.z,
      b.putar || 0,
      'pk',
      b.warna || [0.2, 0.56, 0.52],
      L,
    );
  };
  P.peti.denah = b => [-(b.lebar || 6.06) / 2, (b.lebar || 6.06) / 2, -1.3, 1.3];

  // ---------- stasiun dan sekitarnya ----------
  // Peron: garis (sumbu peron) atau panjang di sepanjang x. y = permukaan peron. Ujungnya dicat kuning hitam
  function peron(g, G, lb, atas, tinggi, R, o = {}) {
    const gl = o.lebarTepi ?? 0.05,
      gj = o.jarakTepi ?? 0.32;
    const Q = potong(G, 5),
      A = Q.map(q => atas(q)),
      T = [0.7, 0.675, 0.62];
    pita(
      g,
      Q,
      -lb / 2,
      lb / 2,
      A,
      (q, u) => {
        const p = W3(q, u, 0);
        return Math.min(tinggi(p[0], p[2]), atas(q) - 0.3) - 0.4;
      },
      { t: [0.66, 0.645, 0.6], ta: T, ka: 0.08, uk: 2, uka: 4 },
    );
    for (let i = 0; i < Q.length - 1; i++)
      for (const s of [1, -1]) {
        const a = Q[i],
          b = Q[i + 1],
          u = s * (lb / 2 - gj);
        g.q(
          W3(a, u - gl, A[i] + 0.012),
          W3(b, u - gl, A[i + 1] + 0.012),
          W3(b, u + gl, A[i + 1] + 0.012),
          W3(a, u + gl, A[i] + 0.012),
          'px',
          { t: o.tepi || [0.8, 0.7, 0.3], n: [0, 1, 0], uk: 0.5 },
        );
      }
    for (const [q, y, s] of [
      [Q[0], A[0], -1],
      [Q[Q.length - 1], A[A.length - 1], 1],
    ])
      for (let i = 0; i < 6; i++) {
        const u0 = -lb / 2 + (lb * i) / 6,
          u1 = u0 + lb / 6,
          m = { ...q, x: q.x + q.tx * s * 0.02, z: q.z + q.tz * s * 0.02 },
          t = o.tepi || (i & 1 ? [0.12, 0.12, 0.12] : [0.86, 0.68, 0.12]);
        g.q(W3(m, u0, y + 0.015), W3(m, u1, y + 0.015), W3(m, u1, y - 0.42), W3(m, u0, y - 0.42), 'px', {
          t,
          n: [q.tx * s, 0, q.tz * s],
          uk: 0.7,
        });
        const d = { ...q, x: q.x - q.tx * s * 0.3, z: q.z - q.tz * s * 0.3 };
        g.q(W3(m, u0, y + 0.015), W3(m, u1, y + 0.015), W3(d, u1, y + 0.015), W3(d, u0, y + 0.015), 'px', {
          t,
          n: [0, 1, 0],
          uk: 0.5,
        });
      }
    void R;
  }
  const lurus = (b, L, tinggi) => {
    const c = Math.cos(b.putar || 0),
      s = Math.sin(b.putar || 0),
      G = [];
    for (let k = 0; k <= L; k++) {
      const x = b.x + c * (k - L / 2),
        z = b.z + s * (k - L / 2);
      G.push({ s: k, x, z, y: b.y ?? tinggi(x, z) + (b.tinggi ?? 0.5), tx: c, tz: s });
    }
    G.total = L;
    return G;
  };
  P.peron = (g, b, { tinggi }) =>
    peron(
      g,
      b.garis || lurus(b, b.panjang || 90, tinggi),
      b.lebar || 3.3,
      q =>
        b.garis
          ? b.titik && b.titik[0].length > 2
            ? q.y
            : b.jalur !== undefined
              ? q.y + (b.naik ?? 0.3)
              : tinggi(q.x, q.z) + (b.tinggi ?? 0.5)
          : q.y,
      tinggi,
      rng(bibitnya(b)),
      b,
    );
  P.peron.denah = b => [
    -(b.panjang || 90) / 2,
    (b.panjang || 90) / 2,
    -(b.lebar || 3.3) / 2,
    (b.lebar || 3.3) / 2,
  ];
  // Kanopi peron: tiang baja berjarak 5 m, atap seng dua air landai. panjang di sepanjang x, y = lantai
  P.kanopi = (g, b, { tinggi }) => {
    const L = b.panjang || 25,
      w = b.lebar || 4.4,
      h = b.tinggi || 3.5,
      y = b.y ?? tinggi(b.x, b.z),
      X = L / 2,
      W = w / 2,
      n = Math.max(1, Math.round(L / 5)),
      bs = b.warnaTiang || [0.42, 0.5, 0.46];
    g.tempat(b.x, y, b.z, b.putar || 0);
    for (let i = 0; i <= n; i++) {
      const x = -X + 0.5 + ((L - 1) * i) / n;
      g.batang([x, -0.3, 0], [x, h, 0], 0.2, bs, 6, 1.6);
      for (const s of [1, -1]) {
        g.batang([x, h - 0.9, 0], [x, h + 0.02, s * W * 0.75], 0.09, bs, 4, 0.9);
        g.batang([x, h + 0.32, 0], [x, h - 0.02, s * W], 0.1, bs, 4, 1);
      }
    }
    for (const s of [1, -1])
      for (let i = 0; i < Math.round(L / 6); i++) {
        const a = -X + (L * i) / Math.round(L / 6),
          e = -X + (L * (i + 1)) / Math.round(L / 6),
          sel = ['z6', 'z8', 'z7'][i % 3],
          t = warnai(sel, kali(b.warna || [0.74, 0.75, 0.75], 0.94 + ((i * 37) % 10) / 80));
        g.q(
          [a, h + 0.42, 0],
          [e, h + 0.42, 0],
          [e, h + 0.05, s * (W + 0.2)],
          [a, h + 0.05, s * (W + 0.2)],
          sel,
          { t, n: [0, 1, s * 0.16], uk: 4 },
        );
      }
    for (const s of [1, -1])
      g.q(
        [-X, h + 0.1, s * (W + 0.21)],
        [X, h + 0.1, s * (W + 0.21)],
        [X, h - 0.12, s * (W + 0.21)],
        [-X, h - 0.12, s * (W + 0.21)],
        'px',
        { t: [0.8, 0.8, 0.78], n: [0, 0, s], uk: 1.6 },
      );
  };
  P.kanopi.denah = b => [-(b.panjang || 25) / 2, (b.panjang || 25) / 2, -2.4, 2.4];
  // Huruf papan nama dari kotak kecil (5 x 7 titik), tampak dari dua sisi. y = tepi bawah huruf, u = sisi satu titik
  const TITIK = {
    A: [14, 17, 17, 31, 17, 17, 17],
    C: [14, 17, 16, 16, 16, 17, 14],
    E: [31, 16, 16, 30, 16, 16, 31],
    I: [14, 4, 4, 4, 4, 4, 14],
    L: [16, 16, 16, 16, 16, 16, 31],
    M: [17, 27, 21, 21, 17, 17, 17],
    S: [15, 16, 16, 14, 1, 1, 30],
    K: [17, 18, 20, 24, 20, 18, 17],
    T: [31, 4, 4, 4, 4, 4, 4],
  };
  function tulis(g, kata, y, u, z) {
    const lb = kata.length * 6 - 1;
    for (const e of [1, -1])
      [...kata].forEach((h, k) =>
        (TITIK[h] || []).forEach((br, r) => {
          for (let c = 0; c < 5; c++) {
            if (!((br >> (4 - c)) & 1)) continue;
            let d = c;
            while (d < 4 && (br >> (3 - d)) & 1) d++;
            const x0 = (k * 6 + c - lb / 2) * u * e,
              x1 = (k * 6 + d + 1 - lb / 2) * u * e,
              y1 = y + (7 - r) * u * 0.8,
              y0 = y1 - u * 0.8;
            g.q([x0, y1, z * e], [x1, y1, z * e], [x1, y0, z * e], [x0, y0, z * e], 'px', {
              t: [0.13, 0.15, 0.24],
              n: [0, 0, e],
              uk: 0.3,
            });
            c = d;
          }
        }),
      );
  }
  // Stasiun kecil: tiga bangunan berjajar di sepanjang x, +z = rel. Peron tepi di depannya, pagar hijau di belakang, papan nama kosong. y = lantai (sama dengan peron tepi)
  P.stasiun = (g, b, { tinggi }) => {
    const L = b.panjang || 60,
      y = duduk(tinggi, b, [-16, 16, -4, 4]) + (b.y === undefined ? 0.4 : 0),
      R = rng(bibitnya(b)),
      pt = dind([0.99, 0.985, 0.965], 0, 11, { pin: [0.62, 0.3, 0.24], kus: [0.34, 0.4, 0.42] }),
      G = [0.42, 0.285, 0.265],
      [m, d, u] = b.letak || [-9, 1.6, 11.4],
      wm = b.lebarMerah || 12,
      wd = b.lebarDatar || 8.4,
      tk = b.letak ? u + (u < 0 ? 3.2 : -3.2) : 14.6,
      T = () => g.tempat(b.x, y, b.z, b.putar || 0);
    T();
    pelat(g, b.letak ? -27 : -16, b.letak ? 27 : 16.5, -4.2, 4.0, 0, [0.66, 0.64, 0.59]);
    badan(g, m, 0, wm, 6.6, 3.3, { d: pt, akar: -1.5 });
    pelana(g, m, 0, wm, 6.6, 3.3, 5.5, {
      d: pt,
      atap: 'm0',
      atap2: 'm0',
      ta: warnai('m0', G),
      ta2: warnai('m0', kali(G, 0.9)),
      lis: [0.88, 0.87, 0.84],
      os: 0.6,
      ob: 0.9,
    });
    badan(g, d, 0, wd, 6, 3.5, { d: pt, akar: -1.5 });
    g.kotak(d, 3.5, 0.5, wd + 1.2, 0.5, 8, 'px', {
      t: [0.88, 0.875, 0.85],
      k: 0.0125,
      uk: 2.4,
      ot: { t: [0.56, 0.55, 0.525], k: 0.08 },
    });
    for (const x of b.letak ? [d - wd / 2, d, d + wd / 2] : [-2.6, 1.6, 5.8])
      g.kotak(x, 0, 4.0, 0.26, 3.5, 0.26, 'px', { t: [0.86, 0.85, 0.82], uk: 0.8 });
    // lubang naik ke atap: bak semen kusam beralur air, tutup beton yang menjorok, pintu besi berkarat, dan pipa pembuangan
    g.kotak(d + 0.3, 4.0, -0.4, 1.4, 0.64, 1, 'px', {
      t: [0.72, 0.71, 0.675],
      k: 0.0138,
      my: [-0.02, -0.02, -0.66, -0.66],
      gelap: 0.72,
      uk: 0.8,
      muka: 'fbrl',
    });
    g.kotak(d + 0.3, 4.64, -0.4, 1.56, 0.07, 1.16, 'px', {
      t: [0.64, 0.63, 0.6],
      k: 0.04,
      uk: 0.8,
      ot: { t: [0.56, 0.55, 0.525], k: 0.08 },
    });
    for (const e of [1, -1]) {
      g.kotak(d + 0.3 + e * 0.705, 4.08, -0.4, 0.03, 0.46, 0.52, 'px', {
        t: [0.34, 0.37, 0.38],
        k: 0.3,
        gelap: 0.8,
        uk: 0.5,
      });
      for (let i = 0; i < 4; i++)
        g.kotak(d + 0.3 + e * 0.725, 4.15 + i * 0.1, -0.4, 0.02, 0.025, 0.44, 'px', {
          t: [0.27, 0.29, 0.3],
          k: 0.3,
          uk: 0.3,
        });
    }
    g.batang([d - 1.1, 3.95, 0.5], [d - 1.1, 4.75, 0.5], 0.09, [0.5, 0.5, 0.47], 6, 0.4);
    g.batang([d - 1.1, 4.72, 0.5], [d - 0.93, 4.72, 0.5], 0.09, [0.5, 0.5, 0.47], 6, 0.4);
    badan(g, u, 0.4, 4.2, 4, 3, { d: pt, akar: -1.5 });
    pelanaZ(g, u, 0.4, 4.2, 4, 3, 4.5, {
      d: pt,
      atap: 'g11',
      atap2: 'g11',
      ta: warnai('g11', [0.6, 0.38, 0.32]),
      lis: [0.88, 0.87, 0.84],
      ob: 0.5,
    });
    for (const z of [-2.6, -3.9]) {
      g.kotak(tk, 0, z, 1.2, 2.6, 1.2, 'px', { t: [0.8, 0.79, 0.76], k: 0.0125, uk: 1 });
      toren(g, tk, 2.6, z, [0.7, 0.17, 0.15]);
    }
    for (let k = 0; k < (b.letak ? 3 : 7); k++)
      g.kotak((b.letak ? m - 5 : -14) + k * 4.9 + 0.4, 0.0, b.letak ? 3.6 : 3.0, 1.7, 0.45, 0.4, 'px', {
        t: [0.36, 0.42, 0.48],
        uk: 0.7,
      });
    const c = Math.cos(b.putar || 0),
      s = Math.sin(b.putar || 0);
    if (b.peron !== 0) {
      const pp = (b.lebarPeron || 3) / 2 + 4.0;
      peron(
        g,
        lurus({ x: b.x - s * pp, z: b.z + c * pp, putar: b.putar, y }, L, tinggi),
        b.lebarPeron || 3,
        () => y,
        tinggi,
        R,
      );
      T();
    }
    for (let x = b.letak ? -27 : -17; x < (b.letak ? 27 : 17); x += 2) {
      g.batang([x, -0.6, -4.9], [x, 1.5, -4.9], 0.07, [0.2, 0.44, 0.33], 4, 0.5);
      for (const h of [0.3, 1.4]) g.batang([x, h, -4.9], [x + 2, h, -4.9], 0.045, [0.2, 0.44, 0.33], 3, 0.5);
      for (let k = 1; k < 8; k++)
        g.batang([x + k * 0.25, 0.3, -4.9], [x + k * 0.25, 1.4, -4.9], 0.025, [0.22, 0.47, 0.35], 3, 0.25);
    }
    // papan nama: bidang putih polos bergaris jingga, tanpa tulisan
    if (b.papan !== 0) {
      const X = b.xPapan ?? L / 2 + 6,
        Zp = b.zPapan ?? 6.5,
        px = b.x + Math.cos(b.putar || 0) * X - Math.sin(b.putar || 0) * Zp,
        pz = b.z + Math.sin(b.putar || 0) * X + Math.cos(b.putar || 0) * Zp;
      if (b.zPapan !== undefined) g.tempat(b.x, tinggi(px, pz) + 0.9, b.z, b.putar || 0);
      g.dalam(X, Zp, 0, () => {
        for (const x of b.nama ? [-2.07, 2.07] : [-1.7, 1.7])
          g.batang([x, -1.2, 0], [x, 2.2, 0], 0.12, [0.8, 0.8, 0.79], 4, 0.9);
        g.kotak(0, 1.35, 0, 4, 0.9, 0.1, 'px', { t: [0.93, 0.93, 0.92], uk: 1.2 });
        if (b.nama) tulis(g, b.nama, 1.62, 0.105, 0.058);
        for (const e of [1, -1])
          g.q(
            [-2, 1.55, e * 0.058],
            [2, 1.55, e * 0.058],
            [2, 1.45, e * 0.058],
            [-2, 1.45, e * 0.058],
            'px',
            { t: [0.86, 0.42, 0.14], n: [0, 0, e], uk: 0.4 },
          );
      });
    }
    g.tempat();
  };
  P.stasiun.denah = b => [-(b.panjang || 60) / 2, (b.panjang || 60) / 2, -5.4, 7.2];
  // Stasiun lereng memanjang: x = arah rel, +z = rel, y = lantai balai. Balai genteng 26 m + sambungan 7,6 m, rumah alat beratap datar, bilik tua yang atapnya tinggal kasau, gudang genteng melintang di ujung -x. Peron ditulis terpisah (benda 'peron').
  P['stasiun-panjang'] = (g, b, { tinggi }) => {
    const y = b.y ?? tinggi(b.x, b.z),
      T = () => g.tempat(b.x, y, b.z, b.putar || 0),
      pt = dind([1.03, 1.02, 0.98], 0, 11, { pin: [0.4, 0.3, 0.25], kus: [0.36, 0.3, 0.26] }),
      bp = dind([0.94, 0.97, 0.99], 0, 14, { pin: [0.45, 0.5, 0.54], kus: [0.3, 0.33, 0.36] }),
      G = [0.4, 0.27, 0.235],
      LS = [0.8, 0.77, 0.71],
      yd = b.lantaiDatar ?? -0.45,
      yg = b.lantaiGudang ?? 0.4,
      BSG = [0.22, 0.24, 0.25];
    T();
    const H = (x, z) => {
      const [X, Z] = dunia(g, x, z);
      return tinggi(X, Z) - y;
    };
    pelat(g, -13.4, 21.4, -2.9, 5.5, -0.02, [0.63, 0.6, 0.55]);
    // balai utama dan sambungan yang bubungannya lebih rendah
    badan(g, 0, 0.45, 26, 6.1, 3.1, { d: pt, akar: -1.8 });
    pelana(g, 0, 0.45, 26, 6.1, 3.1, 5.45, {
      d: pt,
      atap: 'm0',
      atap2: 'm0',
      ta: warnai('m0', G),
      ta2: warnai('m0', kali(G, 0.92)),
      lis: LS,
      os: 0.55,
      ob: 0.85,
    });
    badan(g, 17.3, 0.35, 8.2, 5.7, 2.85, { d: pt, akar: -1.8 });
    pelana(g, 17.4, 0.35, 7.4, 5.7, 2.85, 4.95, {
      d: pt,
      atap: 'm0',
      atap2: 'm0',
      ta: warnai('m0', kali(G, 1.06)),
      ta2: warnai('m0', kali(G, 0.97)),
      lis: LS,
      os: 0.5,
      ob: 0.8,
    });
    // tepi peron tertutup: tiang di bawah juluran atap sisi rel
    for (let i = 0; i < 6; i++)
      g.kotak(-12.4 + i * 4.96, 0, 4.15, 0.16, 2.72, 0.16, 'px', { t: [0.8, 0.79, 0.75], uk: 0.8 });
    for (const x of [-9, -1, 7])
      g.kotak(x, 0, 3.78, 1.9, 0.45, 0.42, 'px', { t: [0.42, 0.3, 0.22], uk: 0.7 });
    // serambi kecil di sisi halaman, tandon air di sudut
    g.q([-3.6, 2.95, -3.3], [1.2, 2.95, -3.3], [1.2, 2.35, -5.6], [-3.6, 2.35, -5.6], 'm0', {
      t: warnai('m0', kali(G, 0.95)),
      n: [0, 1, -0.26],
      uk: 3,
    });
    g.q([1.2, 2.9, -3.3], [-3.6, 2.9, -3.3], [-3.6, 2.3, -5.6], [1.2, 2.3, -5.6], 'px', {
      t: [0.36, 0.3, 0.26],
      n: [0, -1, 0.26],
      uk: 2,
    });
    for (const x of [-3.4, 1])
      g.kotak(x, H(x, -5.4) - 0.3, -5.4, 0.14, 2.55 - H(x, -5.4), 0.14, 'px', {
        t: [0.74, 0.72, 0.67],
        uk: 0.7,
      });
    {
      const h = H(14.8, -4.4);
      g.kotak(14.8, h - 0.3, -4.4, 1.5, 1.3, 1.5, 'px', { t: [0.62, 0.6, 0.55], k: 0.0106, uk: 1 });
      toren(g, 14.8, h + 1, -4.4, [0.16, 0.2, 0.26]);
    }
    // kanopi seng putih di sudut utara, antara balai dan gudang
    g.q([-16.2, 3.05, -2.7], [-13.2, 3.15, -2.7], [-13.2, 2.75, 0.1], [-16.2, 2.65, 0.1], 'z8', {
      t: warnai('z8', [0.88, 0.88, 0.86]),
      n: [0, 1, 0.1],
      uk: 1.6,
    });
    g.q([-13.2, 3.09, -2.7], [-16.2, 2.99, -2.7], [-16.2, 2.59, 0.1], [-13.2, 2.69, 0.1], 'px', {
      t: [0.52, 0.52, 0.5],
      n: [0, -1, 0],
      uk: 1.6,
    });
    for (const z of [-2.5, -0.1]) g.batang([-16, -0.6, z], [-16, 2.75, z], 0.08, [0.55, 0.55, 0.53], 4, 0.7);
    // gudang genteng jingga kecokelatan, bubungannya tegak lurus rel
    g.dalam(-10.3, -8.9, 0, () => {
      const q = { d: dind([0.89, 0.85, 0.79], 0, 6), akar: -2.4, y: 0 };
      g.tempat(
        b.x + Math.cos(b.putar || 0) * -10.3 - Math.sin(b.putar || 0) * -8.9,
        y + yg,
        b.z + Math.sin(b.putar || 0) * -10.3 + Math.cos(b.putar || 0) * -8.9,
        b.putar || 0,
      );
      badan(g, 0, 0, 7, 9.4, 2.4, q);
      pelanaZ(g, 0, 0, 7, 9.4, 2.4, 4.1, {
        ...q,
        atap: 'g11',
        atap2: 'g15',
        ta: warnai('g11', [0.52, 0.315, 0.255]),
        ta2: warnai('g15', [0.49, 0.3, 0.245]),
        lis: 0,
        os: 0.35,
        ob: 0.9,
      });
    });
    T();
    // rumah alat: tembok putih kebiruan, atap semen gelap bertepi putih, empat lubang angin
    g.tempat(
      b.x + Math.cos(b.putar || 0) * 36.2 - Math.sin(b.putar || 0) * -0.5,
      y + yd,
      b.z + Math.sin(b.putar || 0) * 36.2 + Math.cos(b.putar || 0) * -0.5,
      b.putar || 0,
    );
    badan(g, 0, 0, 12.6, 5, 3.05, { d: bp, akar: -2.2, polos: 0 });
    g.kotak(0, 3.05, 0, 13.4, 0.32, 5.8, 'px', { t: [0.9, 0.89, 0.86], k: 0.0125, uk: 2.4 });
    g.kotak(0, 3.37, 0, 12.9, 0.05, 5.3, 'px', { t: [0.36, 0.3, 0.27], k: 0.08, uk: 3 });
    for (const [x, z] of [
      [-3.8, 0.5],
      [-1.2, -0.3],
      [2.2, 0.5],
      [4.2, -0.2],
    ]) {
      tong(g, x, z, 0.26, 0.34, [0.5, 0.46, 0.43], 3.4);
      tong(g, x, z, 0.4, 0.1, [0.44, 0.4, 0.38], 3.72);
    }
    T();
    // bilik tua: setengah atapnya genteng, setengahnya tinggal kasau
    {
      const X = 39.5,
        Z = -8.1,
        h = H(X, Z) + 0.05;
      g.tempat(
        b.x + Math.cos(b.putar || 0) * X - Math.sin(b.putar || 0) * Z,
        y + h,
        b.z + Math.sin(b.putar || 0) * X + Math.cos(b.putar || 0) * Z,
        (b.putar || 0) + 0.03,
      );
      const D = dind([0.89, 0.88, 0.85], 0, 3, { kus: [0.18, 0.17, 0.16] }),
        q = { d: D, akar: -1 };
      badan(g, 0, 0, 4.4, 3.2, 1.9, { ...q, polos: 1 });
      g.s3(
        [2.2, 2.85, 0],
        [2.2, 1.9, -1.6],
        [2.2, 1.9, 1.6],
        'px',
        [
          [0.5, 0.05],
          [0.9, 0.4],
          [0.1, 0.4],
        ],
        { t: D.t, k: 0.04 },
      );
      g.s3(
        [-2.2, 2.85, 0],
        [-2.2, 1.9, 1.6],
        [-2.2, 1.9, -1.6],
        'px',
        [
          [0.5, 0.05],
          [0.9, 0.4],
          [0.1, 0.4],
        ],
        { t: D.t, k: 0.04 },
      );
      g.kotak(2.24, 0.1, 0, 0.06, 1.6, 0.75, 'px', { t: [0.16, 0.16, 0.17], uk: 0.7 });
      for (const s of [1, -1]) {
        g.q([-2.5, 2.92, 0], [-0.4, 2.92, 0], [-0.4, 1.78, s * 1.92], [-2.5, 1.78, s * 1.92], 'g11', {
          t: warnai('g11', [0.38, 0.32, 0.28]),
          n: [0, 1, s * 0.6],
          uk: 1.6,
        });
        for (let i = 0; i < 6; i++)
          g.batang(
            [-0.3 + i * 0.53, 2.9, 0],
            [-0.3 + i * 0.53, 1.8, s * 1.88],
            0.07,
            [0.42, 0.35, 0.3],
            3,
            0.7,
          );
        for (const f of [0.3, 0.62, 0.95])
          g.batang(
            [-0.4, 2.9 - 1.1 * f, s * 1.88 * f],
            [2.4, 2.9 - 1.1 * f, s * 1.88 * f],
            0.055,
            [0.46, 0.39, 0.33],
            3,
            0.7,
          );
      }
      T();
    }
    // pagar besi rendah antara sambungan dan rumah alat, dengan daun pintu terbuka
    const pagar = L => {
      for (let i = 0; i < L.length - 1; i++) {
        const [x0, z0] = L[i],
          [x1, z1] = L[i + 1],
          n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6));
        for (let k = 0; k < n; k++) {
          const p = k / n,
            q = (k + 1) / n,
            A = [x0 + (x1 - x0) * p, z0 + (z1 - z0) * p],
            C = [x0 + (x1 - x0) * q, z0 + (z1 - z0) * q],
            ha = H(...A),
            hc = H(...C);
          g.batang([A[0], ha - 0.3, A[1]], [A[0], ha + 1.25, A[1]], 0.07, BSG, 4, 0.5);
          for (const v of [0.2, 1.15])
            g.batang([A[0], ha + v, A[1]], [C[0], hc + v, C[1]], 0.045, BSG, 3, 0.5);
          for (let j = 1; j < 6; j++) {
            const f = j / 6,
              x = A[0] + (C[0] - A[0]) * f,
              z = A[1] + (C[1] - A[1]) * f,
              h = ha + (hc - ha) * f;
            g.batang([x, h + 0.2, z], [x, h + 1.15, z], 0.022, BSG, 3, 0.22);
          }
        }
      }
    };
    pagar([
      [21.6, -3],
      [22, -6.2],
      [25.2, -7],
    ]);
    pagar([
      [28.2, -7.2],
      [29.6, -3.4],
    ]);
    pagar([
      [27.9, -7.4],
      [27.2, -9.6],
    ]);
    // halaman kecil di selatan rumah alat: lantai semen cokelat, tanda silang beton, pelat semen pucat
    for (const [x, z, w, d, t] of b.pelat || []) {
      const h = Math.max(H(x - w / 3, z), H(x + w / 3, z), H(x, z)) + 0.06;
      pelat(g, x - w / 2, x + w / 2, z - d / 2, z + d / 2, h, t, { dalam: 0.7 });
    }
    if (b.silang) {
      const [x, z] = b.silang,
        h = H(x, z) + 0.02;
      g.dalam(x, z, 0.35, () => {
        g.kotak(0, h, 0, 2.5, 0.26, 0.62, 'px', { t: [0.8, 0.78, 0.72], k: 0.04, uk: 0.8 });
        g.kotak(0, h + 0.004, 0, 0.62, 0.26, 2.5, 'px', { t: [0.8, 0.78, 0.72], k: 0.04, uk: 0.8 });
      });
    }
    // kotak wesel kuning dan bingkai kuning
    for (const [x, z] of b.kuning || []) {
      const h = H(x, z);
      g.kotak(x, h - 0.2, z, 1.15, 0.85, 0.75, 'px', { t: [0.86, 0.78, 0.12], uk: 0.7 });
      g.kotak(x, h + 0.65, z, 1.2, 0.06, 0.8, 'px', { t: [0.93, 0.86, 0.22], uk: 0.7 });
    }
    for (const [x, z] of b.bingkai || []) {
      const h = H(x, z);
      for (const [dx, dz, w, d] of [
        [0, -0.8, 2.3, 0.22],
        [0, 0.8, 2.3, 0.22],
        [-1.05, 0, 0.22, 1.6],
        [1.05, 0, 0.22, 1.6],
      ])
        g.kotak(x + dx, h - 0.1, z + dz, w, 0.42, d, 'px', { t: [0.86, 0.7, 0.1], uk: 0.6 });
      g.kotak(x - 0.3, h - 0.1, z + 0.1, 0.7, 0.5, 0.6, 'px', { t: [0.8, 0.8, 0.72], uk: 0.5 });
    }
    // tiang bendera, lampu halaman, tiang sinyal
    if (b.bendera) {
      const [x, z] = b.bendera,
        h = H(x, z);
      g.batang([x, h - 0.3, z], [x, h + 7.4, z], 0.08, [0.8, 0.8, 0.79], 5, 0.8);
      for (const [a, c, t] of [
        [7.3, 6.8, [0.78, 0.1, 0.12]],
        [6.8, 6.3, [0.93, 0.92, 0.9]],
      ])
        for (const s of [1, -1]) {
          const p = [
            [x, h + a, z],
            [x + 1.45, h + a - 0.22, z + 0.3],
            [x + 1.45, h + c - 0.22, z + 0.3],
            [x, h + c, z],
          ];
          g.q(...(s > 0 ? p : [p[1], p[0], p[3], p[2]]), 'px', { t, n: [0, 0, s], uk: 0.7 });
        }
    }
    for (const [x, z] of b.lampu || []) {
      const h = H(x, z);
      g.batang([x, h - 0.3, z], [x, h + 6, z], 0.09, [0.62, 0.64, 0.63], 5, 1);
      g.batang([x, h + 5.9, z], [x + 0.2, h + 6.2, z + 1.2], 0.06, [0.62, 0.64, 0.63], 4, 0.8);
      g.kotak(x + 0.2, h + 6.14, z + 1.4, 0.22, 0.1, 0.5, 'px', { t: [0.88, 0.88, 0.86], uk: 0.5 });
    }
    if (b.nama)
      for (const [x, z] of b.papan || [[25.2, 4.1]]) {
        const h = H(x, z);
        g.dalam(x, z, 0, () => {
          for (const k of [-2.15, 2.15])
            g.batang([k, h - 0.4, 0], [k, h + 2.95, 0], 0.11, [0.8, 0.8, 0.79], 4, 0.9);
          g.kotak(0, h + 1.75, 0, 4.9, 1.1, 0.1, 'px', { t: [0.94, 0.94, 0.93], uk: 1.2 });
          tulis(g, b.nama, h + 2.1, 0.078, 0.058);
          for (const e of [1, -1])
            g.q(
              [-2.45, h + 1.97, e * 0.058],
              [2.45, h + 1.97, e * 0.058],
              [2.45, h + 1.86, e * 0.058],
              [-2.45, h + 1.86, e * 0.058],
              'px',
              { t: [0.86, 0.42, 0.14], n: [0, 0, e], uk: 0.4 },
            );
        });
      }
    g.tempat();
  };
  P['stasiun-panjang'].denah = b => [-15, 44, -14, 6.2];
  // Sinyal rel: tiang loreng kuning hitam, kepala hitam bertudung, kotak motor wesel. +z = arah datangnya kereta. nyala: 0 merah, 1 kuning, 2 hijau
  P.sinyal = (g, b, { tinggi }) => {
    const y = b.y ?? tinggi(b.x, b.z),
      h = b.tinggi || 4.6,
      n = 8,
      nyala = b.nyala ?? 0;
    g.tempat(b.x, y, b.z, b.putar || 0);
    g.kotak(0, -0.6, 0, 0.7, 0.85, 0.7, 'px', { t: [0.84, 0.66, 0.14], uk: 0.7 });
    for (let i = 0; i < n; i++)
      g.batang(
        [0, 0.25 + ((h - 0.25) * i) / n, 0],
        [0, 0.25 + ((h - 0.25) * (i + 1)) / n, 0],
        0.17,
        i & 1 ? [0.12, 0.12, 0.12] : [0.85, 0.68, 0.14],
        6,
        0.8,
      );
    g.kotak(0, h - 0.1, 0.1, 0.62, 1.5, 0.28, 'px', { t: [0.1, 0.1, 0.11], uk: 1 });
    [
      [0.85, 0.1, 0.08],
      [0.9, 0.62, 0.1],
      [0.14, 0.7, 0.34],
    ].forEach((t, i) => {
      const Y = h + 1.1 - i * 0.43;
      g.cakram(0, Y, 0.245, 0.13, 8, i === nyala ? t : kali(t, 0.22), 1, { uk: 0.35 });
      g.kotak(0, Y + 0.13, 0.36, 0.3, 0.03, 0.24, 'px', { t: [0.08, 0.08, 0.08], uk: 0.3 });
    });
    g.batang([-0.32, 0.3, -0.12], [-0.32, h, -0.12], 0.05, [0.5, 0.5, 0.5], 3, 0.4);
    if (b.wesel !== 0) {
      g.kotak(1.2, -0.1, 0, 0.8, 0.5, 0.55, 'px', { t: [0.84, 0.68, 0.16], uk: 0.7 });
    }
  };
  // Menara pemancar rangka loreng merah putih. tinggi 45, lebar alas 6
  P['tiang-tinggi'] = (g, b, { tinggi }) => {
    const h = b.tinggi || 45,
      l = b.lebar || h * 0.125,
      y = b.y ?? tinggi(b.x, b.z),
      n = Math.max(7, Math.round(h / 5)),
      W = f => (l / 2) * (1 - 0.86 * Math.pow(f, 0.85)),
      S = [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ],
      M = [
        [0.7, 0.17, 0.14],
        [0.88, 0.87, 0.85],
      ];
    g.tempat(b.x, y, b.z, b.putar || 0);
    for (const [i, j] of S)
      g.kotak((i * l) / 2, -1.2, (j * l) / 2, 0.9, 1.5, 0.9, 'px', { t: [0.7, 0.69, 0.65], k: 0.04, uk: 1 });
    for (let k = 0; k < n; k++) {
      const f0 = k / n,
        f1 = (k + 1) / n,
        p0 = W(f0),
        p1 = W(f1),
        y0 = f0 * h,
        y1 = f1 * h,
        t = M[Math.floor((k / n) * 7) & 1];
      for (let q = 0; q < 4; q++) {
        const [a, d] = S[q],
          [c, e] = S[(q + 1) % 4],
          ym = (y0 + y1) / 2,
          pm = (p0 + p1) / 2;
        g.batang([a * p0, y0, d * p0], [a * p1, y1, d * p1], 0.2 - 0.08 * f0, t, 4, 2.6);
        g.batang([a * p0, y0, d * p0], [c * p1, y1, e * p1], 0.09, t, 3, 1.5);
        g.batang([c * p0, y0, e * p0], [a * p1, y1, d * p1], 0.09, t, 3, 1.5);
        g.batang([a * p1, y1, d * p1], [c * p1, y1, e * p1], 0.08, t, 3, 1.2);
        if (p0 > 1.4) g.batang([a * pm, ym, d * pm], [c * pm, ym, e * pm], 0.06, t, 3, 1);
      }
    }
    for (const [f, a] of [
      [0.8, 0.3],
      [0.86, 2.2],
      [0.91, 4.1],
      [0.72, 5.2],
    ]) {
      const r = W(f) + 0.45,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      g.tempat(b.x + x, y, b.z + z, a);
      g.kotak(0, f * h, 0, 0.22, 1.7, 0.36, 'px', { t: [0.86, 0.86, 0.84], uk: 1 });
    }
    g.tempat(b.x, y, b.z, b.putar || 0);
    g.batang([0, h, 0], [0, h + 3, 0], 0.09, M[0], 4, 1);
    if (b.bilik !== 0) {
      g.kotak(l * 0.5 + 3, -0.4, 0, 3, 2.8, 2.4, 'px', { t: [0.84, 0.84, 0.81], k: 0.0125, uk: 2 });
      g.kotak(l * 0.5 + 3, 2.4, 0, 3.4, 0.16, 2.8, 'px', { t: [0.6, 0.6, 0.58], uk: 2 });
    }
    (g.kerucut ||= []).push({ x: b.x, z: b.z, y, tinggi: h, lebar: l });
  };
  P['tiang-tinggi'].denah = b => {
    const l = (b.lebar || (b.tinggi || 45) * 0.125) / 2 + 1;
    return [-l, l + 5, -l, l];
  };
  // Gerbang tol kecil: atap datar 20 x 14 m di atas tiang jingga, pulau dan gardu, dinding panel putih, kantor beratap merah tua. Jalan lewat sepanjang x
  // Papan reklame besar kosong di atas dua tiang kisi kuning; muka papan menghadap +z dan -z
  P['papan-reklame'] = (g, b, { tinggi }) => {
    const w = (b.lebar || 16) / 2,
      h = b.tinggi || 9,
      k = b.kaki || 11,
      y = duduk(tinggi, b, [-w, w, -1.5, 1.5]),
      K = [0.74, 0.62, 0.16],
      bt = (p, q, t) => g.batang(p, q, t, K, 4, 1.4);
    g.tempat(b.x, y, b.z, b.putar || 0);
    for (const x of [-w * 0.45, w * 0.45]) {
      for (const [a, c] of [
        [-0.7, -0.7],
        [0.7, -0.7],
        [0.7, 0.7],
        [-0.7, 0.7],
      ])
        bt([x + a, -1, c], [x + a, k + h * 0.8, c], 0.2);
      for (let i = 0; i < 6; i++) {
        const p = (k * i) / 6,
          q = (k * (i + 1)) / 6,
          d = i & 1 ? 1 : -1;
        for (const e of [-0.7, 0.7]) {
          g.batang([x - 0.7 * d, p, e], [x + 0.7 * d, q, e], 0.1, K, 3, 1.2);
          g.batang([x + e, p, -0.7 * d], [x + e, q, 0.7 * d], 0.1, K, 3, 1.2);
        }
      }
      g.kotak(x, -0.8, 0, 2.2, 1.1, 2.2, 'px', { t: [0.62, 0.61, 0.58], uk: 1.5 });
    }
    g.kotak(0, k, 0, w * 2, h, 0.5, 'px', {
      t: b.warna || [0.56, 0.58, 0.6],
      k: 0.03,
      uk: 6,
      muka: 'fbrltd',
    });
    for (const z of [0.9]) {
      for (const v of [k, k + h * 0.5, k + h]) bt([-w - 0.3, v, z], [w + 0.3, v, z], 0.16);
      for (let i = 0; i <= 8; i++)
        g.batang([-w + (w * i) / 4, k - 0.1, z], [-w + (w * i) / 4, k + h + 0.1, z], 0.1, K, 3, 1.4);
    }
    for (const x of [-w - 0.3, w + 0.3])
      for (let i = 0; i < 6; i++)
        g.batang(
          [x, k + (h * i) / 6, i & 1 ? -0.9 : 0.9],
          [x, k + (h * (i + 1)) / 6, i & 1 ? 0.9 : -0.9],
          0.1,
          K,
          3,
          1.2,
        );
    g.tempat();
  };
  P['papan-reklame'].denah = b => {
    const w = (b.lebar || 16) / 2;
    return [-w * 0.6, w * 0.6, -1.6, 1.6];
  };
  P['gerbang-tol'] = (g, b, { tinggi }) => {
    const p = b.panjang || 14,
      w = b.lebar || 20,
      n = b.lajur || 4,
      y = duduk(tinggi, b, [-p / 2, p / 2, -w / 2, w / 2]),
      h = b.tinggi || 6,
      X = p / 2,
      Z = w / 2,
      J = [0.8, 0.45, 0.16],
      R = rng(bibitnya(b));
    g.tempat(b.x, y, b.z, b.putar || 0);
    if (b.lantai !== 0) pelat(g, -X - 14, X + 14, -Z, Z, 0.03, [0.62, 0.605, 0.58], { dalam: 1.6 });
    g.kotak(0, h, 0, p, 0.95, w, 'px', {
      t: [0.8, 0.81, 0.815],
      uk: 5,
      ot: { t: [0.7, 0.71, 0.715], k: 0.08 },
      muka: 'fbrltd',
    });
    g.kotak(0, h + 0.3, 0, p + 0.06, 0.16, w + 0.06, 'px', { t: J, muka: 'fbrl', uk: 1.6 });
    for (let i = 0; i < 3; i++)
      g.kotak(-X * 0.5 + i * X * 0.5, h + 0.95, Z * 0.3 * (i - 1), 1.6, 0.5, 1.2, 'px', {
        t: [0.62, 0.63, 0.63],
        uk: 1,
      });
    const lj = w / n;
    for (let i = 0; i <= n; i++) {
      const z = -Z + lj * i,
        t = i === 0 || i === n;
      for (const x of [-X + 0.7, X - 0.7])
        g.kotak(x, -0.5, jepit(z, -Z + 0.3, Z - 0.3), 0.5, h + 0.5, 0.5, 'px', { t: J, uk: 1.4 });
      if (t) continue;
      g.kotak(0, 0, z, p + 4, 0.28, 1.5, 'px', { t: [0.74, 0.73, 0.69], k: 0.04, uk: 1.6 });
      for (const e of [-1, 1]) {
        g.kotak(e * (X + 2.4), 0.28, z, 0.55, 0.8, 1.3, 'px', { t: [0.86, 0.66, 0.12], uk: 0.9 });
        g.kotak(e * (X + 2.4), 0.55, z, 0.57, 0.22, 1.32, 'px', { t: [0.12, 0.12, 0.12], uk: 0.5 });
      }
      g.kotak(0.6, 0.28, z, 2.4, 1.0, 1.25, 'px', { t: [0.86, 0.86, 0.84], uk: 1.4 });
      g.kotak(0.6, 1.28, z, 2.36, 1.05, 1.21, 'px', { t: [0.12, 0.15, 0.17], k: 0.34, uk: 1.2 });
      g.kotak(0.6, 2.33, z, 2.7, 0.16, 1.6, 'px', { t: J, uk: 1.2 });
      g.kotak(-2.2, 0.28, z + 0.55, 0.3, 1.0, 0.3, 'px', { t: [0.84, 0.5, 0.18], uk: 0.5 });
      for (let k = 0; k < 6; k++)
        g.batang(
          [-2.2, 1.1, z + 0.7 + k * 0.42],
          [-2.2, 1.1, z + 1.12 + k * 0.42],
          0.07,
          k & 1 ? [0.88, 0.87, 0.85] : [0.72, 0.14, 0.12],
          3,
          0.5,
        );
    }
    g.kotak(0, 0, -Z + 0.12, p - 1.4, h - 0.4, 0.16, 'px', { t: [0.86, 0.865, 0.865], k: 0.0125, uk: 3 });
    for (let i = 1; i < 6; i++)
      g.q(
        [-X + (p * i) / 6 - 0.05, h - 0.5, -Z + 0.02],
        [-X + (p * i) / 6 + 0.05, h - 0.5, -Z + 0.02],
        [-X + (p * i) / 6 + 0.05, 0.1, -Z + 0.02],
        [-X + (p * i) / 6 - 0.05, 0.1, -Z + 0.02],
        'px',
        { t: J, n: [0, 0, -1], uk: 0.7 },
      );
    if (b.kantor !== 0) {
      const D = dind([0.88, 0.87, 0.84], 0, 8),
        z = -Z - 8.5;
      badan(g, 3, z, 12, 9.6, 3.2, { d: D, akar: -2 });
      pelana(g, 3, z, 12, 9.6, 3.2, 5.6, {
        d: D,
        atap: 'm0',
        atap2: 'm0',
        ta: warnai('m0', [0.37, 0.225, 0.215]),
        ta2: warnai('m0', [0.34, 0.2, 0.19]),
        lis: [0.86, 0.85, 0.82],
        ob: 0.8,
      });
    }
    void R;
  };
  P['gerbang-tol'].denah = b => {
    const X = (b.panjang || 14) / 2 + 14,
      Z = (b.lebar || 20) / 2;
    return [-X, X, -Z - (b.kantor === 0 ? 0 : 14), Z];
  };
  // Pembatas beton kuning hitam di tepi lajur, tinggi .8 m
  P.pembatas = (g, b, { tinggi }) => {
    const Q = potong(b.garis, 2),
      punyaY = b.jalur !== undefined || b.titik[0].length > 2;
    g.tempat();
    for (let i = 0; i < Q.length - 1; i++) {
      const a = Q[i],
        c = Q[i + 1],
        ya = punyaY ? a.y : tinggi(a.x, a.z),
        yc = punyaY ? c.y : tinggi(c.x, c.z),
        t = b.polos ? [0.7, 0.69, 0.65] : i & 1 ? [0.13, 0.13, 0.13] : [0.86, 0.68, 0.13];
      for (const s of [1, -1])
        g.q(
          W3(a, s * 0.1, ya + 0.8),
          W3(c, s * 0.1, yc + 0.8),
          W3(c, s * 0.28, yc - 0.1),
          W3(a, s * 0.28, ya - 0.1),
          'px',
          { t, n: [-a.tz * s, 0.2, a.tx * s], uk: 1.3 },
        );
      g.q(W3(a, -0.1, ya + 0.8), W3(c, -0.1, yc + 0.8), W3(c, 0.1, yc + 0.8), W3(a, 0.1, ya + 0.8), 'px', {
        t: kali(t, 1.05),
        n: [0, 1, 0],
        uk: 0.7,
      });
    }
  };
  // Tumpukan rel bekas berkarat atau bantalan beton. isi: 'rel' | 'bantalan'
  P.tumpukan = (g, b, { tinggi }) => {
    const R = rng(bibitnya(b)),
      y = b.y ?? tinggi(b.x, b.z),
      L = b.panjang || 12,
      w = b.lebar || 3.6;
    g.tempat(b.x, y, b.z, b.putar || 0);
    if (b.isi === 'bantalan')
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < Math.round(L / 0.42); i++) {
          if (R() < 0.12 + j * 0.22) continue;
          g.dalam(-L / 2 + i * 0.42 + (R() - 0.5) * 0.12, (R() - 0.5) * 0.3, (R() - 0.5) * 0.14, () =>
            g.kotak(0, j * 0.2 - 0.05, 0, 0.24, 0.2, 2, 'px', {
              t: kali([0.68, 0.665, 0.62], 0.85 + R() * 0.22),
              k: 0.04,
              muka: 'fbrlt',
              uk: 0.5,
            }),
          );
        }
    else
      for (let i = 0; i < 26; i++) {
        const z = (R() - 0.5) * w,
          r = (R() - 0.5) * 0.08,
          l = L * (0.7 + R() * 0.3),
          h = 0.08 + (i % 3) * 0.13,
          t = kali([0.37, 0.24, 0.18], 0.8 + R() * 0.45);
        g.batang([-l / 2, h, z - r * l], [l / 2, h, z + r * l], 0.15, t, 4, 1);
      }
  };
  P.tumpukan.denah = b => [
    -(b.panjang || 12) / 2,
    (b.panjang || 12) / 2,
    -(b.lebar || 3.6) / 2,
    (b.lebar || 3.6) / 2,
  ];
})();
