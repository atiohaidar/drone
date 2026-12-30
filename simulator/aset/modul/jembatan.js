// Jembatan, viaduk, dan mulut terowongan. Berkas ini hanya mengisi Bangunan.pembangun[jenis](g, b, alat): semua segitiga masuk ke Geo milik bangunan/index.js, tidak ada mesh, bahan, atau gambar baru.
// b.garis = [{ x, y, z, tx, tz, s }] sepanjang benda (y = kepala rel atau muka aspal). Boleh juga b.titik = [[x, y, z], ...] atau x, y, z, putar, panjang (titik tengah).
// alat = { tinggi(x, z), sampel, rng, J, kabel, mutu }. Hanya tinggi yang wajib. g.geladak = [{ dari, sampai, tebal }]: nomor segitiga dek yang bisa dilewati di bawahnya.
(function () {
  const B = window.Bangunan,
    M = (B.pembangun = B.pembangun || {}),
    K = { k: 0.04 },
    SM = { k: 0.0106 },
    ALUR = 0.0138, // K = beton lapuk, SM = semen polos, ALUR = cat pilar dengan alur air hitam dan karat dari puncaknya (vM.y negatif = meter dari puncak)
    ACAK = s => () => {
      s |= 0;
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  const kali = (t, m) => t.map(v => v * m),
    antara = (a, b, f) => ({
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      z: a.z + (b.z - a.z) * f,
      s: a.s + (b.s - a.s) * f,
      tx: a.tx,
      tz: a.tz,
    });
  // Bahan bernomor .01 sampai .03 mengira bidangnya dinding rumah berkaki tanah. vM.y negatif = tanpa cipratan di kaki; m = seberapa jauh dari tepi atas (alur air memudar)
  const turunM = (o, h, m = 0.6) =>
    o.my || !(o.k > 0.009 && o.k < 0.03) ? o : { ...o, my: [-m, -m, -m - h, -m - h] };
  // Titik di stasiun a, digeser u ke kanan arah jalur, y di atas jalur, d maju
  const P = (a, u, y, d = 0) => [a.x - a.tz * u + a.tx * d, a.y + y, a.z + a.tx * u + a.tz * d];
  const benih = b =>
    (Math.round(
      (b.x ?? b.garis?.[0]?.x ?? b.titik?.[0]?.[0] ?? 0) * 13 +
        (b.z ?? b.garis?.[0]?.z ?? b.titik?.[0]?.[2] ?? 0) * 71,
    ) |
      0) +
    11;

  // Garis benda: di(s) = stasiun pada jarak s, diteruskan lurus di luar ujungnya
  function garisnya(b, alat) {
    let G = b.garis;
    if (!G && b.titik)
      G = (alat.sampel || B.sampel)(
        b.titik.map(p => [p[0], p[2], p[1]]),
        1,
      );
    if (!G) {
      const c = Math.cos(b.putar || 0),
        s = Math.sin(b.putar || 0),
        l = (b.panjang || 20) / 2;
      G = [-l, l].map(d => ({ x: b.x + c * d, y: b.y, z: b.z + s * d, tx: c, tz: s, s: d + l }));
    }
    const s0 = G[0].s,
      n = G.length - 1,
      L = G[n].s - s0;
    const di = s => {
      const q = s + s0;
      if (s <= 0 || s >= L) {
        const a = s <= 0 ? G[0] : G[n],
          d = s <= 0 ? s : s - L;
        return { x: a.x + a.tx * d, y: a.y, z: a.z + a.tz * d, tx: a.tx, tz: a.tz, s };
      }
      let i = 0,
        j = n - 1;
      while (i < j) {
        const m = (i + j + 1) >> 1;
        G[m].s <= q ? (i = m) : (j = m - 1);
      }
      const a = G[i],
        c = G[i + 1],
        f = (q - a.s) / (c.s - a.s || 1),
        tx = a.tx + (c.tx - a.tx) * f,
        tz = a.tz + (c.tz - a.tz) * f,
        l = Math.hypot(tx, tz) || 1;
      return {
        x: a.x + (c.x - a.x) * f,
        y: a.y + (c.y - a.y) * f,
        z: a.z + (c.z - a.z) * f,
        tx: tx / l,
        tz: tz / l,
        s,
      };
    };
    return {
      L,
      di,
      ruas(s0, s1) {
        const a = di(s0),
          c = di(s1),
          l = Math.hypot(c.x - a.x, c.z - a.z) || 1,
          tx = (c.x - a.x) / l,
          tz = (c.z - a.z) / l;
        return [
          { ...a, tx, tz },
          { ...c, tx, tz },
        ];
      },
    };
  }
  // Letak tumpuan: bentang[] (diskala supaya pas) atau satu angka; ujung = bentang tepi yang lebih pendek
  function tumpuan(L, bentang, bawaan) {
    let D = Array.isArray(bentang) ? bentang : bawaan(L, bentang);
    const t = D.reduce((a, v) => a + v, 0),
      S = [0];
    for (const d of D) S.push(S[S.length - 1] + (d * L) / t);
    return S;
  }
  const rataBagi = (L, d) => Array(Math.max(1, Math.round(L / d))).fill(1);
  const dek = (g, tebal, f) => {
    const dari = g.k.length;
    f();
    (g.geladak ||= []).push({ dari, sampai: g.k.length, tebal });
  };

  // Profil [u, y] searah jarum jam dilihat ke arah maju, ditarik dari stasiun a ke b. o.pakai = nomor sisi, o.w[i] = pilihan khusus sisi itu, o.tutup = [a, b] muka ujung profil cembung
  function profil(g, a, b, Q, o = {}) {
    const n = Q.length;
    for (let i = 0; i < n; i++) {
      if (o.pakai && !o.pakai.includes(i)) continue;
      let p = Q[i],
        q = Q[(i + 1) % n];
      const du = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.hypot(du, dy);
      if (l < 0.001) continue;
      if (q[1] > p[1]) [p, q] = [q, p];
      g.q(
        P(a, p[0], p[1]),
        P(b, p[0], p[1]),
        P(b, q[0], q[1]),
        P(a, q[0], q[1]),
        'px',
        turunM(
          {
            n: [(a.tz * dy) / l, du / l, (-a.tx * dy) / l],
            mx: [a.s, b.s],
            uk: 3,
            ...K,
            ...o,
            ...((o.w && o.w[i]) || {}),
          },
          l,
          o.m,
        ),
      );
    }
    if (o.tutup)
      for (const [c, s] of [
        [a, -1],
        [b, 1],
      ]) {
        if (!o.tutup[s > 0 ? 1 : 0]) continue;
        for (let i = 1; i < n - 1; i++)
          g.s3(
            P(c, ...Q[0]),
            P(c, ...Q[i]),
            P(c, ...Q[i + 1]),
            'px',
            [
              [0, 0],
              [1, 0],
              [1, 1],
            ],
            { n: [c.tx * s, 0, c.tz * s], uk: 2, ...K, ...o },
          );
      }
  }
  const petak = (u0, u1, y0, y1) => [
    [u0, y1],
    [u1, y1],
    [u1, y0],
    [u0, y0],
  ]; // sisi 0 atas, 1 kanan, 2 bawah, 3 kiri
  // Bingkai setempat: x = maju, z = kanan, y tetap tinggi dunia
  const pasang = (g, a) => g.tempat(a.x, 0, a.z, Math.atan2(a.tz, a.tx));
  // Kotak meruncing: setengah panjang a, setengah lebar b, di y0 (0) dan y1 (1)
  function runcing(g, y0, a0, b0, y1, a1, b1, o, muka = 'fbrl', x = 0, z = 0) {
    const V = (i, k, t) => [x + i * (t ? a1 : a0), t ? y1 : y0, z + k * (t ? b1 : b0)],
      q = (i, k, m, n) =>
        g.q(
          V(i, k, 1),
          V(m, n, 1),
          V(m, n, 0),
          V(i, k, 0),
          'px',
          o.kaki ? { ...K, uk: 3, ...o } : turunM({ ...K, uk: 3, ...o }, y1 - y0, o.m),
        );
    if (muka.includes('f')) q(-1, 1, 1, 1);
    if (muka.includes('b')) q(1, -1, -1, -1);
    if (muka.includes('r')) q(1, 1, 1, -1);
    if (muka.includes('l')) q(-1, -1, -1, 1);
    if (muka.includes('t'))
      g.q(V(-1, -1, 1), V(1, -1, 1), V(1, 1, 1), V(-1, 1, 1), 'px', {
        ...K,
        uk: 3,
        ...o,
        gelap: 1,
        atas: 1,
        my: [-5, -5, -6, -6],
      });
    if (muka.includes('d'))
      g.q(V(-1, 1, 0), V(1, 1, 0), V(1, -1, 0), V(-1, -1, 0), 'px', { ...K, uk: 3, ...o });
  }
  const dasar = (T, a, u, p, l) => {
    let lo = 1e9,
      hi = -1e9;
    for (const i of [-p, 0, p])
      for (const k of [-l, 0, l]) {
        const q = P(a, u + k, 0, i),
          y = T(q[0], q[2]);
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    return [lo, hi];
  };
  const padat = (g, a, u, p, l, y0, y1) => {
    const q = P(a, u, 0),
      r = Math.atan2(a.tz, a.tx);
    (g.tiang ||= []).push({ x: q[0], z: q[2], putar: r, c: Math.cos(r), s: Math.sin(r), a: p, b: l, y0, y1 });
  };
  // Bercak air hujan di muka tegak setempat (z = b): gelap di atas lalu memudar ke warna temboknya sendiri
  const noda = (g, R, n, x0, x1, y1, l, z, s, t, k = SM.k, at = 0.6) => {
    for (let i = 0; i < n; i++) {
      const w = 0.06 + R() * 0.22,
        x = x0 + w + (x1 - x0 - 2 * w) * R(),
        h = l * (0.3 + R() * 0.7),
        Z = z + 0.02 * s,
        F = [
          [x - w, y1, Z],
          [x + w, y1, Z],
          [x + w * 0.5, y1 - h, Z],
          [x - w * 0.6, y1 - h, Z],
        ];
      g.q(...(s > 0 ? F : [F[1], F[0], F[3], F[2]]), 'px', {
        t,
        k,
        atas: Math.min(1, at * 0.5 + 0.5 + R() * 0.1),
        my: [-4, -4, -6, -6],
        uk: 1,
        n: [0, 0, s],
      });
    }
  };

  // ---------- jembatan baja: rangka di bawah rel, perut, menara, pilar tembok ----------
  const RUPA = {
    // baja luar, baja dalam, balok tepi atas, menara
    abu: {
      baja: [0.48, 0.495, 0.515],
      dalam: [0.32, 0.34, 0.37],
      atas: [0.53, 0.54, 0.56],
      menara: [0.48, 0.44, 0.36],
    },
    putih: {
      baja: [0.7, 0.71, 0.69],
      dalam: [0.33, 0.41, 0.49],
      atas: [0.68, 0.68, 0.66],
      menara: [0.57, 0.57, 0.48],
    },
    hijau: {
      baja: [0.36, 0.4, 0.375],
      dalam: [0.22, 0.25, 0.235],
      atas: [0.45, 0.47, 0.45],
      menara: [0.45, 0.46, 0.42],
    },
  };
  const UR = 1.45; // jarak rangka dari sumbu
  // Satu bentang lurus a..b. o.tinggi = rangka atas, o.perut = dalamnya perut, o.bentuk 'lengkung' | 'trapesium'
  function rangka(g, a, b, o) {
    const L = b.s - a.s,
      n = Math.max(2, Math.round(L / o.petak)),
      h = o.tinggi,
      y1 = -0.27,
      y0 = y1 - h,
      C = o.rupa,
      J = 1.1,
      S = f => antara(a, b, f),
      inset = Math.min(0.12, 1.5 / L),
      bt = (p, q, t, w, uk = 1.6) => g.batang(p, q, t, w, 4, uk),
      b3 = (p, q, t, w, uk) => g.batang(p, q, t, w, 3, uk);
    const turun = f => {
      if (!o.perut) return 0;
      const v = (f - inset) / (1 - 2 * inset);
      if (v <= 0 || v >= 1) return 0;
      return o.bentuk === 'trapesium'
        ? o.perut * Math.min(1, v / 0.22, (1 - v) / 0.22)
        : o.perut * Math.min(1, 1.06 * (1 - (2 * v - 1) ** 2));
    };
    // Balok tepi dan alas gelap di antara bantalan: dek yang padat untuk tabrakan
    dek(g, h + 0.5 + o.perut * 0.8, () => {
      profil(
        g,
        a,
        b,
        [
          [-UR + 0.25, -0.5],
          [UR - 0.25, -0.5],
        ],
        { pakai: [0], t: [0.14, 0.11, 0.09], k: 0, uk: 4 },
      );
      const lb = C.balok || 0.27;
      for (const s of [1, -1])
        profil(g, a, b, petak(s * UR - lb, s * UR + lb, y1 - 0.3, y1 + 0.12), {
          pakai: s > 0 ? [0, 1, 3] : [0, 3, 1],
          t: C.atas,
          k: 0,
          uk: 3,
          w: { 0: { t: kali(C.atas, 1.08) } },
        });
    });
    for (const s of [1, -1]) {
      const u = s * UR;
      profil(g, a, b, petak(u - 0.17, u + 0.17, y0 - 0.14, y0 + 0.16), { t: C.baja, k: 0, uk: 2.5 });
      for (let i = 0; i < n; i++) {
        const A = P(S(i / n), u, y0),
          T = P(S((i + 0.5) / n), u, y1 - 0.3),
          D = P(S((i + 1) / n), u, y0),
          F = P(S((i + 0.5) / n), u, y0);
        bt(A, T, 0.21, C.baja);
        bt(T, D, 0.21, C.baja);
        bt(T, F, 0.2, C.baja);
        const c = S((i + 0.5) / n),
          w = 0.42,
          z = u + s * 0.13;
        g.q(
          P(c, z, y1 - 0.28, -w),
          P(c, z, y1 - 0.28, w),
          P(c, z, y1 - 0.85, w * 0.45),
          P(c, z, y1 - 0.85, -w * 0.45),
          'px',
          { n: [-a.tz * s, 0, a.tx * s], t: kali(C.baja, 1.04), k: 0, uk: 0.7 },
        );
      }
      for (const f of [0, 1])
        bt(P(S(f), u, y0, f ? -0.16 : 0.16), P(S(f), u, y1 - 0.2, f ? -0.16 : 0.16), 0.3, C.baja, 2);
      if (o.perut) {
        const m = o.bentuk === 'trapesium' ? 0 : 1,
          X = m
            ? [
                0,
                ...Array.from({ length: n }, (_, i) => ((i + 0.5) / n - inset) / (1 - 2 * inset)).filter(
                  v => v > 0.02 && v < 0.98,
                ),
                1,
              ]
            : [0, 0.22, 0.78, 1];
        for (let i = 1; i < X.length; i++) {
          const f = inset + (1 - 2 * inset) * X[i - 1],
            e = inset + (1 - 2 * inset) * X[i],
            ya = y0 - turun(f + 1e-6),
            yb = y0 - turun(e - 1e-6),
            p = S(f),
            q = S(e),
            t = 0.15;
          for (const d of [1, -1]) {
            g.q(
              P(p, u - 0.16, ya + d * t),
              P(q, u - 0.16, yb + d * t),
              P(q, u + 0.16, yb + d * t),
              P(p, u + 0.16, ya + d * t),
              'px',
              { n: [0, d, 0], t: kali(C.baja, d > 0 ? 1.03 : 0.8), uk: 1.8 },
            );
          }
          for (const d of [1, -1])
            g.q(
              P(p, u + d * 0.16, ya + t),
              P(q, u + d * 0.16, yb + t),
              P(q, u + d * 0.16, yb - t),
              P(p, u + d * 0.16, ya - t),
              'px',
              { n: [-a.tz * d, 0, a.tx * d], t: C.baja, uk: 1.8 },
            );
        }
        for (let i = 0; i < n; i++) {
          const f = (i + 0.5) / n,
            d = turun(f);
          if (d > 0.5) bt(P(S(f), u, y0), P(S(f), u, y0 - d), 0.19, C.baja);
        }
      }
    }
    // Ikatan antara dua rangka
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n,
        c = S(f),
        d = turun(f),
        y = y0 - d;
      b3(P(c, -UR, y0), P(c, UR, y0), 0.15, C.dalam, J);
      b3(P(c, -UR, y0), P(c, UR, y1 - 0.3), 0.1, C.dalam, 0.8);
      if (d > 0.5) {
        b3(P(c, -UR, y), P(c, UR, y), 0.15, C.dalam, J);
        b3(P(c, -UR, y0), P(c, UR, y), 0.1, C.dalam, 0.7);
        if (d > 1.6) b3(P(c, UR, y0), P(c, -UR, y), 0.1, C.dalam, 0.7);
      }
      if (i) b3(P(S((i - 0.5) / n), i % 2 ? -UR : UR, y0), P(c, i % 2 ? UR : -UR, y0), 0.1, C.dalam, 0.7);
    }
  }
  // Bentang pendek bergelagar pelat pejal (b.pejal = nomor bentang mulai 1): dua pelat berusuk, duduk di ganjal tembok di atas pilar dan kepala
  function gelagarPejal(g, a, b, h, C, i, N) {
    const y1 = -0.27,
      y0 = y1 - 1.35,
      n = Math.max(3, Math.round((b.s - a.s) / 1.6));
    dek(g, 1.9, () => {
      profil(
        g,
        a,
        b,
        [
          [-UR + 0.25, -0.5],
          [UR - 0.25, -0.5],
        ],
        { pakai: [0], t: [0.14, 0.11, 0.09], k: 0, uk: 4 },
      );
      for (const s of [1, -1]) {
        profil(g, a, b, petak(s * UR - 0.06, s * UR + 0.06, y0, y1), { t: C.baja, k: 0, uk: 3 });
        for (const [p, q] of [
          [y0 - 0.06, y0 + 0.06],
          [y1 - 0.3, y1 + 0.12],
        ])
          profil(g, a, b, petak(s * UR - 0.27, s * UR + 0.27, p, q), { t: C.atas, k: 0, uk: 2.5 });
      }
    });
    for (const s of [1, -1])
      for (let k = 0; k <= n; k++) {
        const c = antara(a, b, k / n);
        g.batang(P(c, s * (UR + 0.13), y0), P(c, s * (UR + 0.13), y1 - 0.28), 0.14, C.baja, 3, 1.4);
      }
    for (const k of [0.12, 0.5, 0.88]) {
      const c = antara(a, b, k);
      g.batang(P(c, -UR, y0 + 0.1), P(c, UR, y1 - 0.4), 0.12, C.dalam, 3, 1);
      g.batang(P(c, UR, y0 + 0.1), P(c, -UR, y1 - 0.4), 0.12, C.dalam, 3, 1);
    }
    for (const [f, d] of [
      [0, 0.45],
      [1, -0.45],
    ])
      if (h > 1.6 && !(f ? i === N - 1 : i === 0)) {
        const c = antara(a, b, f);
        c.x += c.tx * d;
        c.z += c.tz * d;
        pasang(g, c);
        g.kotak(0, c.y - 0.27 - h - 0.18, 0, 0.8, h - 1.24, 3.7, 'px', {
          t: [0.9, 0.89, 0.86],
          k: 0.0106,
          uk: 2,
        });
        g.tempat();
      }
  }
  // Sangkar perlindungan di tepi geladak: lantai putih dan pagar tipis
  function sangkar(g, c, s, C) {
    const u0 = s * (UR + 0.25),
      u1 = s * (UR + 1.8),
      w = 0.85,
      A = antara(c, { ...c, ...{ x: c.x + c.tx, z: c.z + c.tz, s: c.s + 1 } }, -w),
      D = antara(c, { ...c, ...{ x: c.x + c.tx, z: c.z + c.tz, s: c.s + 1 } }, w),
      t = kali(C.atas, 1.1),
      y = -0.2,
      bt = (p, q) => g.batang(p, q, 0.07, kali(C.baja, 0.92), 3, 0.9);
    profil(g, A, D, petak(Math.min(u0, u1), Math.max(u0, u1), y - 0.14, y), {
      t,
      k: 0,
      uk: 1.5,
      tutup: [1, 1],
    });
    for (const d of [-w, w]) {
      bt(P(c, u1, y, d), P(c, u1, y + 1.05, d));
      bt(P(c, u0, y, d), P(c, u0, y + 1.05, d));
      bt(P(c, u0, y + 1.05, d), P(c, u1, y + 1.05, d));
      bt(P(c, u0, y - 0.1, d), P(c, u1 - s * 0.4, y - 0.1, d));
    }
    bt(P(c, u1, y + 1.05, -w), P(c, u1, y + 1.05, w));
    bt(P(c, u1, y + 0.55, -w), P(c, u1, y + 0.55, w));
  }
  // Menara kisi empat kaki, melebar ke bawah, di atas alas batu berlubang lengkung
  function menara(g, a, y1, T, o, C, R) {
    const [lo, hi] = dasar(T, a, 0, 3.5, 3.5),
      hA = o.alas ?? 3,
      yb = Math.max(lo + 1, Math.min(hi + 0.4, lo + hA)),
      H = y1 - yb,
      at = [1.1, 1.45],
      m = Math.min(0.062, 2.4 / Math.max(H, 1)),
      bw = [at[0] + H * m, at[1] + H * (m + 0.008)];
    if (H < 2) return pilar(g, a, y1, T, { gaya: 'batu' }, R);
    pasang(g, a);
    const W = f => [bw[0] + (at[0] - bw[0]) * f, bw[1] + (at[1] - bw[1]) * f],
      n = Math.max(3, Math.round(H / 4)),
      S = [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ],
      V = (i, f) => {
        const w = W(f);
        return [S[i][0] * w[0], yb + H * f, S[i][1] * w[1]];
      },
      X = i => 1 - Math.pow(1 - i / n, 0.86),
      bt = (p, q, t, uk) => g.batang(p, q, t, C.menara, 4, uk);
    for (let i = 0; i < 4; i++) {
      bt(V(i, 0), V(i, 1), 0.34, 3);
      for (let k = 0; k < n; k++) {
        const j = (i + 1) % 4,
          f = X(k),
          e = X(k + 1);
        g.batang(V(i, f), V(j, e), 0.14, C.menara, 3, 1.5);
        g.batang(V(j, f), V(i, e), 0.14, C.menara, 3, 1.5);
        if (k) bt(V(i, f), V(j, f), 0.19, 1.7);
      }
    }
    g.kotak(0, y1 - 0.55, 0, at[0] * 2 + 0.8, 0.55, at[1] * 2 + 0.7, 'px', { t: C.menara, k: 0, uk: 2 });
    {
      const p = (f, z) => {
        const w = W(f);
        return [z, yb + H * f, w[1] + 0.18];
      };
      for (const z of [-0.28, 0.28]) g.batang(p(0, z), p(1, z), 0.07, C.menara, 3, 0.7);
    } // tangga
    for (const [i, k] of S)
      g.kotak(i * bw[0], yb - 0.1, k * bw[1], 1.1, 0.5, 1.1, 'px', {
        t: [0.62, 0.6, 0.55],
        ...K,
        uk: 1.2,
        muka: 'fbrlt',
      });
    // Alas batu tua, lebih lebar di bawah
    const A = bw[0] + 1,
      Bz = bw[1] + 1,
      t = [0.66, 0.6, 0.52],
      y0 = lo - 2;
    runcing(g, y0, A + 0.35, Bz + 0.35, yb, A, Bz, { t, gelap: 0.82 }, 'fbrlt');
    if (yb - lo > 1.8)
      for (const s of [1, -1])
        for (const x of [-A * 0.45, A * 0.45]) {
          const r = A * 0.24,
            y = Math.max(yb - 2.4, lo + 0.4),
            F = [],
            z = s * (Bz + 0.12);
          for (let i = 0; i <= 6; i++) {
            const w = (Math.PI * i) / 6;
            F.push([x - Math.cos(w) * r, y + Math.sin(w) * r + 0.7, z]);
          }
          F.push([x + r, lo - 0.5, z + s * 0.28], [x - r, lo - 0.5, z + s * 0.28]);
          for (let i = 1; i < F.length - 1; i++)
            g.s3(
              F[0],
              F[i],
              F[i + 1],
              'px',
              [
                [0, 0],
                [1, 0],
                [1, 1],
              ],
              { t: [0.09, 0.085, 0.08], k: 0, n: [0, 0, s], uk: 1.4 },
            );
        }
    for (const s of [1, -1])
      noda(g, R, 5, -A * 0.9, A * 0.9, yb - 0.05, 2, Bz + 0.03, s, kali(t, 0.8), 0.04, 0.45);
    g.tempat();
    const w = W(0.55);
    padat(g, a, 0, w[0], w[1], y0, y1);
  }
  // Pilar tembok pejal, menyempit ke atas. gaya: putih (cat kapur bernoda), beton (garis cor hitam), krem, batu
  function pilar(g, a, y1, T, o, R) {
    const gaya = o.gaya || 'putih',
      [lo] = dasar(T, a, 0, 1.8, 3),
      y0 = lo - 1.5,
      H = Math.max(0.6, y1 - lo),
      at = o.atas || [1.25, 2.25],
      mr = o.miring ?? (gaya === 'beton' ? 0.012 : 0.035),
      bw = [at[0] + H * mr, at[1] + H * mr * 1.15],
      [t, k] = {
        putih: [[0.9, 0.89, 0.86], ALUR],
        beton: [[0.64, 0.635, 0.61], 0.04],
        krem: [[0.8, 0.75, 0.64], ALUR],
        batu: [[0.66, 0.6, 0.52], 0.04],
      }[gaya];
    pasang(g, a);
    const n = gaya === 'beton' ? Math.max(1, Math.round(H / 1.5)) : 1,
      W = y => {
        const f = (y - y0) / (y1 - y0),
          e = Math.max(0, Math.min(1, f));
        return [bw[0] + (at[0] - bw[0]) * e, bw[1] + (at[1] - bw[1]) * e];
      };
    if (gaya === 'beton')
      for (let i = 0; i < n; i++) {
        const p = i ? y1 - H + (H * i) / n : y0,
          q = y1 - H + (H * (i + 1)) / n,
          A = W(p),
          C = W(q);
        runcing(g, p, ...A, q, ...C, {
          t: kali(t, 0.86 + R() * 0.26),
          k,
          gelap: i % 2 ? 0.62 : 0.78,
          uk: 2.5,
        });
      }
    else
      runcing(g, y0, ...bw, y1, ...at, {
        t,
        k,
        m: k === ALUR ? 0.02 : 0.6,
        gelap: gaya === 'putih' ? 0.84 : 0.8,
      });
    g.kotak(0, y1 - 0.02, 0, at[0] * 2 + 0.02, 0.02, at[1] * 2 + 0.02, 'px', {
      t,
      k: k === ALUR ? SM.k : k,
      muka: 't',
      my: [-5, -5, -6, -6],
    });
    runcing(
      g,
      y1 - 0.55,
      at[0] + 0.14,
      at[1] + 0.14,
      y1,
      at[0] + 0.14,
      at[1] + 0.14,
      { t: kali(t, 0.97), k: k === ALUR ? SM.k : k, uk: 1.4 },
      'fbrlt',
    );
    // Noda karat dan lumut hitam turun dari dudukan rangka, di keempat muka. Pilar bercat (ALUR) digambar shader bangunan, jadi tepi alurnya lembut; yang lain cukup tiga jalur samar
    if (k !== ALUR) {
      const n1 = 3,
        hN = Math.min(H * 0.8, 8);
      for (const s of [1, -1])
        for (let i = 0; i < n1; i++) {
          const h = hN * (0.25 + 0.75 * R() * R()),
            w = 0.05 + R() * 0.2,
            u = R() * 2 - 1,
            y = y1 - 0.56,
            A = W(y),
            D = W(y - h),
            z = 0.025,
            c = kali(t, 0.9),
            o = { t: c, k, atas: 0.72 + 0.2 * R(), my: [-4, -4, -7, -7], uk: 1.1 };
          {
            const x = u * (at[0] - 0.3);
            g.q(
              [x - w, y, s * (A[1] + z)],
              [x + w, y, s * (A[1] + z)],
              [x + w * 0.5, y - h, s * (D[1] + z)],
              [x - w * 0.5, y - h, s * (D[1] + z)],
              'px',
              { ...o, n: [0, 0, s] },
            );
          }
          {
            const v = (R() * 2 - 1) * (at[1] - 0.4);
            g.q(
              [s * (A[0] + z), y, v - w],
              [s * (A[0] + z), y, v + w],
              [s * (D[0] + z), y - h, v + w * 0.5],
              [s * (D[0] + z), y - h, v - w * 0.5],
              'px',
              { ...o, n: [s, 0, 0] },
            );
          }
        }
    }
    g.tempat();
    const w = W(y1 - H * 0.5);
    padat(g, a, 0, w[0], w[1], y0, y1);
  }
  // Kepala jembatan: bak tembok berisi balas, keluar dari ujung baja. arah -1 = awal, 1 = akhir
  function kepala(g, G, arah, T, o, h, R) {
    const l = o.kepala ?? 8,
      [a, b] = arah < 0 ? G.ruas(-l, 0) : G.ruas(G.L, G.L + l),
      t = o.rupaKepala || [0.92, 0.91, 0.88],
      k = 0.0106,
      U = 2.15,
      y0 = Math.min(dasar(T, a, 0, 1, 2)[0], dasar(T, b, 0, 1, 2)[0]) - 1.5;
    dek(g, 30, () => {
      for (const s of [1, -1]) {
        const u0 = s * U,
          u1 = s * (U + 0.42),
          rA = Math.min(u0, u1),
          rB = Math.max(u0, u1);
        g.q(P(a, u1, 0.22), P(b, u1, 0.22), P(b, u1, y0 - b.y), P(a, u1, y0 - a.y), 'px', {
          n: [-a.tz * s, 0, a.tx * s],
          t,
          k,
          gelap: 0.8,
          uk: 3,
          my: [-0.3, -0.3, -6, -6],
        });
        profil(g, a, b, petak(rA, rB, -0.4, 0.22), { pakai: s > 0 ? [0, 3] : [0, 1], t, k, uk: 2 });
        for (const [c, d] of [
          [a, -1],
          [b, 1],
        ])
          g.q(P(c, rA, 0.22), P(c, rB, 0.22), P(c, rB, y0 - c.y), P(c, rA, y0 - c.y), 'px', {
            n: [a.tx * d, 0, a.tz * d],
            t,
            k,
            gelap: 0.8,
            uk: 2,
            my: [-0.3, -0.3, -6, -6],
          });
      }
      profil(
        g,
        a,
        b,
        [
          [-U, -0.3],
          [U, -0.3],
        ],
        { pakai: [0], t: [0.4, 0.385, 0.37], k: 0, uk: 3 },
      );
    });
    const c = arah < 0 ? b : a,
      d = -arah;
    g.q(P(c, -U, -0.3), P(c, U, -0.3), P(c, U, y0 - c.y), P(c, -U, y0 - c.y), 'px', {
      n: [a.tx * d, 0, a.tz * d],
      t: kali(t, 0.9),
      k,
      gelap: 0.7,
      uk: 3,
      my: [-0.3, -0.3, -6, -6],
    });
    // Dudukan rangka di depan tembok
    pasang(g, antara(c, { ...c, x: c.x + c.tx, z: c.z + c.tz }, d * 0.45));
    const yd = c.y - 0.27 - h - 0.2;
    if (yd > y0)
      runcing(g, y0, 0.8, U + 0.3, yd, 0.8, U + 0.3, { t: kali(t, 0.93), k, gelap: 0.75 }, 'fbrlt');
    g.tempat();
  }

  const pakaiRupa = (b, bawaan) => ({ ...RUPA[b.rupa || bawaan], ...(b.warna || {}) });
  function baja(g, b, alat, P0) {
    const G = garisnya(b, alat),
      L = G.L,
      T = alat.tinggi,
      R = ACAK(benih(b)),
      o = { ...P0, ...b },
      C = pakaiRupa(b, P0.rupa),
      h = o.tinggiRangka ?? 2.75,
      S = tumpuan(L, b.bentang, P0.bentang),
      Y = [],
      N = S.length - 1;
    g.tempat();
    for (let i = 0; i < N; i++) {
      const [a, c] = G.ruas(S[i] + (i ? 0.12 : 0), S[i + 1] - (i < N - 1 ? 0.12 : 0)),
        l = S[i + 1] - S[i],
        perut =
          o.perut === 0
            ? 0
            : l < (o.perutDari ?? 16)
              ? 0
              : Array.isArray(o.perut)
                ? o.perut[i]
                : l * (o.perut ?? 0.11);
      a.s = 0;
      c.s = l;
      Y[i] = perut;
      if (o.pejal && o.pejal.includes(i + 1)) {
        Y[i] = 0;
        gelagarPejal(g, a, c, h, C, i, N);
      } else
        rangka(g, a, c, { tinggi: h, perut, bentuk: o.bentuk || 'lengkung', petak: o.petak ?? 2.7, rupa: C });
      if (o.sangkar !== 0 && l > 12) {
        const f = N < 6 ? [0.5] : [0.35 + 0.3 * R()],
          s = i % 2 ? 1 : -1;
        for (const q of f) sangkar(g, antara(a, c, q), s, C);
        if (l > 24) sangkar(g, antara(a, c, 0.82), -s, C);
      }
      if (o.pipa !== 0)
        g.batang(P(a, UR + 0.42, -0.35), P(c, UR + 0.42, -0.35), 0.13, [0.22, 0.22, 0.23], 4, 1.6);
      if (b.rel === 1)
        dek(g, h + 0.7 + perut * 0.8, () =>
          sepur(g, a, c, {
            sepur: 1.067,
            bantalan: 0.5,
            lebarB: 2,
            t: [0.33, 0.21, 0.15],
            aman: 1,
            atasB: -0.14,
          }),
        );
    }
    // Tumpuan tengah: menara kisi untuk yang tinggi, pilar tembok untuk yang rendah, atau menurut b.menara[i]
    for (let i = 1; i < N; i++) {
      const a = G.di(S[i]),
        y1 = a.y - 0.27 - h - 0.16,
        lo = dasar(T, a, 0, 2, 2)[0],
        m = b.menara && b.menara[i - 1],
        gaya = typeof m === 'string' ? m : m === 1 ? 'menara' : m === 0 ? 'kosong' : P0.tumpu(y1 - lo);
      if (gaya === 'kosong' || y1 - lo < 0.8) continue;
      gaya === 'menara'
        ? menara(g, a, y1, T, o, C, R)
        : pilar(g, a, y1, T, { gaya, atas: b.atasPilar, miring: b.miringPilar }, R);
    }
    if (o.kepala !== 0)
      for (const s of [-1, 1]) {
        if (b.kepalaDi && !b.kepalaDi.includes(s)) continue;
        kepala(g, G, s, T, o, h, R);
      }
    if (o.kabelSisi && alat.kabel) kabelSisi(g, alat.kabel, G, T, o.kabelSisi);
    g.tempat();
  }
  // Kabel biru tua di kedua sisi, digantung dari tiang ganda hitam di ujung jembatan
  function kabelSisi(g, k, G, T, pilih) {
    const n = Math.max(1, Math.round(G.L / 90)),
      H = 5.2,
      X = [-7, G.L + 7],
      D = X.map(s => G.di(s));
    for (const u of pilih === 'kanan' ? [3.6] : pilih === 'kiri' ? [-3.6] : [-3.6, 3.6]) {
      for (const c of D) {
        const y = T(...[P(c, u, 0)].map(p => [p[0], p[2]])[0]) - c.y;
        for (const d of [-0.45, 0.45])
          g.batang(P(c, u, y - 1, d), P(c, u, H + 0.4, d), 0.13, [0.1, 0.1, 0.11], 4, 1.4);
        g.batang(P(c, u, H, -0.6), P(c, u, H, 0.6), 0.1, [0.1, 0.1, 0.11], 3, 0.8);
      }
      const m = 14 * n,
        Q = f => {
          const a = G.di(X[0] + (X[1] - X[0]) * f),
            y = D[0].y + (D[1].y - D[0].y) * f;
          return P({ ...a, y }, u, H - 4 * Math.min(4.5, G.L * 0.035) * f * (1 - f));
        };
      for (let i = 0; i < m; i++)
        k.batang(Q(i / m), Q((i + 1) / m), pilih === 1 ? 0.05 : 0.03, [0.17, 0.22, 0.36], 3, 6);
    }
  }
  M['jembatan-baja'] = (g, b, alat) => {
    const kecil = b.kecil ?? garisnya(b, alat).L < 130;
    return baja(
      g,
      b,
      alat,
      kecil
        ? {
            rupa: 'putih',
            bentang: L => (L > 80 ? [12.5, 22, 16, 22, 12.5] : rataBagi(L, 21)),
            perut: 0.13,
            bentuk: 'lengkung',
            petak: 3.2,
            kepala: 7,
            tumpu: h => (h > 15 ? 'menara' : 'putih'),
          }
        : {
            rupa: 'abu',
            bentang: L => [21, 21, 21, ...Array(Math.max(1, Math.round((L - 104) / 29))).fill(29), 21, 20],
            perut: 0.135,
            bentuk: 'lengkung',
            petak: 2.9,
            kepala: 9,
            tumpu: h => (h > 7 ? 'menara' : 'batu'),
          },
    );
  };
  M['jembatan-pilar'] = (g, b, alat) =>
    baja(g, b, alat, {
      rupa: 'hijau',
      bentang: L => {
        const n = Math.max(1, Math.round((L - 32) / 22.5));
        return L < 60 ? rataBagi(L, 22) : [15, ...Array(n).fill(22.5), 17];
      },
      perut: 0.095,
      petak: 2.9,
      kepala: 13,
      tumpu: () => 'putih',
      kabelSisi: 1,
      perutDari: 14,
    });

  // ---------- rel di atas dek (viaduk cepat, dan jembatan baja kalau b.rel === 1; kait mengirim true, artinya digambar rel/index.js) ----------
  // Bantalan hanya muka atas dan ujungnya; di bawahnya pita sewarna supaya dari jauh tetap terbaca saat bantalannya dibuang
  function sepur(g, a, b, o) {
    const L = Math.hypot(b.x - a.x, b.z - a.z),
      n = Math.max(1, Math.round(L / o.bantalan)),
      u0 = o.u || 0,
      w = o.lebarB / 2,
      y = o.atasB ?? -0.17,
      S = f => antara(a, b, f),
      hr = 0.0;
    if (o.pita)
      profil(
        g,
        a,
        b,
        [
          [u0 - w * 0.97, y - 0.05],
          [u0 + w * 0.97, y - 0.05],
        ],
        { pakai: [0], t: o.pita, k: 0, uk: 4 },
      );
    for (let i = 0; i < n; i++) {
      const c = S((i + 0.5) / n),
        d = 0.13,
        v = 1 + 0.16 * Math.sin(i * 12.9 + a.x),
        t = kali(o.t, v);
      g.q(P(c, u0 - w, y, -d), P(c, u0 + w, y, -d), P(c, u0 + w, y, d), P(c, u0 - w, y, d), 'px', {
        n: [0, 1, 0],
        t,
        k: 0,
        uk: 0.55,
      });
      if (o.muka)
        g.q(
          P(c, u0 - w, y, d),
          P(c, u0 + w, y, d),
          P(c, u0 + w, y - 0.14, d),
          P(c, u0 - w, y - 0.14, d),
          'px',
          { n: [a.tx, 0, a.tz], t: kali(t, 0.8), k: 0, uk: 0.25 },
        );
    }
    const r = o.sepur / 2 + 0.035;
    for (const s of [1, -1]) {
      const u = u0 + s * r;
      profil(g, a, b, petak(u - 0.036, u + 0.036, y, hr), {
        pakai: [0, 1, 3],
        t: [0.36, 0.27, 0.21],
        k: 0,
        uk: 1.3,
        w: { 0: { t: [0.6, 0.6, 0.6] } },
      });
      if (o.aman)
        profil(g, a, b, petak(u0 + s * (r - 0.22) - 0.04, u0 + s * (r - 0.22) + 0.04, y, hr - 0.02), {
          pakai: [0, 1, 3],
          t: [0.36, 0.24, 0.18],
          k: 0,
          uk: 1,
        });
    }
  }

  // ---------- jalan tol layang tinggi: dua dek, gelagar, kepala tiang, dua tiang kotak ----------
  // Muka jalan memakai sel aspal yang sama dengan jalanTol (sumbu, lajur, dan lalu lintasnya cocok). b.balik menukar sisi sempit. Hasil: g.jalur dan g.sg untuk kendaraan
  M['tol-tinggi'] = (g, b, alat) => {
    const G = garisnya(b, alat),
      L = G.L,
      T = alat.tinggi,
      R = ACAK(benih(b)),
      S = tumpuan(L, b.bentang, (L, d) => rataBagi(L, d || 40)),
      sg = b.balik ? -1 : 1,
      UB = (b.lebar || 28.7) / 28.7,
      KN = 12.7 * sg * UB,
      KR = -16 * sg * UB,
      TT = 1.05,
      YS = -0.38,
      YG = -2.15,
      YK = -3.0,
      warna = {
        tembok: [0.62, 0.6, 0.55],
        gelagar: [0.8, 0.735, 0.61],
        tiang: [0.86, 0.82, 0.73],
        ...(b.warna || {}),
      },
      dekat = (a, u, s) => {
        const p = P(a, u + s * 2, 0);
        return a.y - T(p[0], p[2]);
      };
    // Pita jalan, tembok tepi, pembatas tengah: potongan 20,5 m = dua jarak garis putus
    const n = Math.max(1, Math.round(L / 20.5)),
      c0 = 0.0815,
      c1 = 0.7475,
      Jl = [];
    for (let i = 0; i <= n; i++) Jl.push(G.di((L * i) / n));
    Jl.total = L;
    Jl.di = s => {
      const q = G.di(s);
      return [q.x, q.z, q.y];
    };
    g.tempat();
    dek(g, -YG + 0.3, () => {
      for (let i = 0; i < n; i++) {
        const [a, c] = G.ruas((L * i) / n, (L * (i + 1)) / n),
          A = { ...a, tx: Jl[i].tx, tz: Jl[i].tz },
          C = { ...c, tx: Jl[i + 1].tx, tz: Jl[i + 1].tz },
          V = u => ((u * sg) / UB + 16) / 28.7;
        g.q(P(A, KR, 0), P(C, KR, 0), P(C, KN, 0), P(A, KN, 0), 'td', {
          uv: [
            [c0, V(KR)],
            [c1, V(KR)],
            [c1, V(KN)],
            [c0, V(KN)],
          ],
          n: [0, 1, 0],
          uk: 20,
          mx: [A.s, C.s],
        });
        for (const [u, s] of [
          [KN, sg],
          [KR, -sg],
        ]) {
          const o = u + s * 0.3,
            O = o + s * 0.12,
            nn = d => [-a.tz * d, 0, a.tx * d],
            f = (ua, ya, ub, yb, N, t, k = {}) =>
              g.q(P(A, ua, ya), P(C, ua, ya), P(C, ub, yb), P(A, ub, yb), 'px', {
                n: N,
                t,
                ...SM,
                uk: 4,
                mx: [A.s, C.s],
                my: [-3, -3, -4, -4],
                ...k,
              });
          f(u, TT, u - s * 0.16, 0, nn(-s), kali(warna.tembok, 1.22));
          f(u, TT, o, TT, [0, 1, 0], kali(warna.tembok, 1.12), { uk: 2 });
          f(o, TT, O, YS, nn(s), warna.tembok, { atas: 0.86, gelap: 0.8, ...K, my: [0, 0, 1.4, 1.4] });
          f(O, YS, u - s * 0.9, YS - 0.04, [0, -1, 0], [0.34, 0.33, 0.31], { uk: 2 });
        }
        for (const s of [1, -1])
          g.q(P(A, s * 0.16, 0.86), P(C, s * 0.16, 0.86), P(C, s * 0.36, 0), P(A, s * 0.36, 0), 'px', {
            n: [-a.tz * s, 0.2, a.tx * s],
            t: [0.74, 0.71, 0.64],
            ...SM,
            uk: 4,
            mx: [A.s + 40, C.s + 40],
            my: [-2, -2, -3, -3],
            gelap: 0.85,
          });
        g.q(P(A, -0.16, 0.86), P(C, -0.16, 0.86), P(C, 0.16, 0.86), P(A, 0.16, 0.86), 'px', {
          n: [0, 1, 0],
          t: [0.74, 0.72, 0.67],
          ...K,
          uk: 1.5,
        });
        g.q(P(A, KN, YS), P(C, KN, YS), P(C, KR, YS), P(A, KR, YS), 'px', {
          n: [0, -1, 0],
          t: [0.36, 0.35, 0.33],
          k: 0,
          uk: 20,
        });
      }
    });
    // Gelagar tiap bentang: tepi luar krem bernoda, gelagar dalam hanya tampak dari bawah
    for (let i = 0; i < S.length - 1; i++) {
      const [a, c] = G.ruas(S[i], S[i + 1]),
        l = S[i + 1] - S[i],
        m = l > 26 ? 2 : 1;
      for (let j = 0; j < m; j++) {
        const A = antara(a, c, j / m),
          C = antara(a, c, (j + 1) / m);
        for (const [u, s] of [
          [KN, sg],
          [KR, -sg],
        ]) {
          if (Math.max(dekat(A, u, s), dekat(C, u, s)) < 1.4) continue;
          const w = Math.abs(u) - 1.1,
            n = Math.round(w / 2.75);
          for (let k = 0; k < n; k++) {
            const v = s * (Math.abs(u) - 0.62 - (k * (w - 0.5)) / (n - 1)),
              q = [
                [v - 0.32, YS],
                [v + 0.32, YS],
                [v + 0.32, YG],
                [v - 0.32, YG],
              ],
              luar = s > 0 ? 1 : 3;
            profil(g, A, C, q, {
              pakai: [1, 2, 3],
              t: k ? [0.6, 0.57, 0.5] : warna.gelagar,
              ...SM,
              m: k ? 5 : 1.6,
              uk: k ? 2.4 : 5,
              atas: 0.84,
              w: { [luar]: k ? {} : { atas: 0.72, gelap: 1.05 } },
            });
          }
          {
            const v = s * (Math.abs(u) - 0.62),
              e = v + s * 0.32;
            profil(
              g,
              A,
              C,
              s > 0
                ? [
                    [e - 0.02, YG + 0.34],
                    [e + 0.12, YG + 0.26],
                    [e + 0.12, YG],
                    [e - 0.02, YG],
                  ]
                : [
                    [e - 0.12, YG + 0.26],
                    [e + 0.02, YG + 0.34],
                    [e + 0.02, YG],
                    [e - 0.12, YG],
                  ],
              { pakai: s > 0 ? [0, 1, 2] : [3, 0, 2], t: kali(warna.gelagar, 1.04), ...SM, m: 4, uk: 1.5 },
            );
          }
          // Aliran hitam dari lubang buangan air
          const x0 = 0.06 + 0.88 * R(),
            e = Math.abs(u) + 0.02;
          for (const f of [x0, (x0 + 0.37) % 0.96, (x0 + 0.7) % 0.96]) {
            const q = antara(A, C, f),
              W = 0.1 + R() * 0.16,
              h = 0.7 + R() * 0.9;
            const F = [
              P(q, s * (e - 0.28), YS - 0.02, -W),
              P(q, s * (e - 0.28), YS - 0.02, W),
              P(q, s * (e - 0.28), YS - h, W * 0.5),
              P(q, s * (e - 0.28), YS - h, -W * 0.5),
            ];
            g.q(...F, 'px', {
              n: [-a.tz * s, 0, a.tx * s],
              t: kali(warna.gelagar, 0.95),
              ...SM,
              atas: 0.45,
              my: [-4, -4, -6, -6],
              uk: 0.9,
            });
          }
        }
      }
    }
    for (let i = 0; i < S.length; i++) {
      const a = G.di(S[i]),
        ujung = !i || i === S.length - 1;
      g.tempat();
      // Siar muai: karet gelap di antara dua bibir terang
      if (b.muai !== 0)
        dek(g, -YG + 0.3, () => {
          for (const [u0, u1] of [
            [KR + 0.5 * sg, -0.45 * sg],
            [0.45 * sg, KN - 0.5 * sg],
          ]) {
            const [p, q] = u0 < u1 ? [u0, u1] : [u1, u0];
            for (const [d, w, t, y] of [
              [0, 0.36, [0.5, 0.49, 0.47], 0.012],
              [0, 0.09, [0.07, 0.07, 0.07], 0.02],
            ])
              g.q(P(a, p, y, d - w), P(a, q, y, d - w), P(a, q, y, d + w), P(a, p, y, d + w), 'px', {
                n: [0, 1, 0],
                t,
                k: 0,
                uk: 1.1,
              });
          }
        });
      for (const [u, s] of [
        [KN, sg],
        [KR, -sg],
      ]) {
        const lw = Math.abs(u),
          um = s * (lw / 2 + 0.1),
          [lo, hi] = dasar(T, a, um, 2, 3);
        if (hi > a.y + YG - 0.2) continue;
        const y1 = a.y + YK,
          y0 = lo - 1.5,
          zb = lw / 2 + 0.06;
        pasang(g, { ...a, x: P(a, um, 0)[0], z: P(a, um, 0)[2] });
        // Kepala tiang: balok selebar dek, ujungnya rata dengan tembok tepi, bawahnya menyempit ke tiang
        g.kotak(0, y1, 0, 4.4, YS - YK + 0.02, zb * 2 + 0.5, 'px', {
          t: kali(warna.tembok, 1.16),
          ...SM,
          my: [-1, -1, -4, -4],
          muka: 'fbrld',
          uk: 4,
          gelap: 0.92,
        });
        const tp = Math.min(1.7, y1 - hi),
          pa = b.tebalTiang?.[0] ?? 1.75,
          pb = b.tebalTiang?.[1] ?? 2.35,
          z1 = zb - 0.5;
        if (tp > 0.3) {
          runcing(g, y1 - tp, pa, pb, y1, 2.0, z1, {
            t: kali(warna.tembok, 1.12),
            ...SM,
            m: 4,
            uk: 3,
            gelap: 0.9,
          });
          g.q([-pa, y1 - tp, pb], [pa, y1 - tp, pb], [pa, y1 - tp, -pb], [-pa, y1 - tp, -pb], 'px', {
            n: [0, -1, 0],
            t: [0.4, 0.39, 0.36],
            k: 0,
            uk: 2,
          });
        }
        if (ujung && b.pangkal !== 0 && a.y - lo < 7)
          g.kotak(0, y0, 0, 1.6, y1 - y0, zb * 2, 'px', { t: warna.tiang, ...K, uk: 4 });
        else if (y1 - tp > y0) {
          const H = y1 - tp - y0,
            m = Math.max(1, Math.round(H / 4));
          for (let j = 0; j < m; j++)
            runcing(g, y0 + (H * j) / m, pa, pb, y0 + (H * (j + 1)) / m, pa, pb, {
              t: kali(warna.tiang, 0.91 + 0.13 * R()),
              ...SM,
              kaki: !j,
              m: (m - 1 - j) * 4 + 0.5,
              uk: 5,
              gelap: j ? 0.97 : 0.84,
              atas: j === m - 1 ? 0.92 : 1,
            });
          for (const k of [1, -1]) {
            noda(
              g,
              R,
              4,
              -pa * 0.9,
              pa * 0.9,
              y1 - tp,
              Math.min(9, H * 0.6),
              pb,
              k,
              kali(warna.tiang, 0.97),
              SM.k,
              0.66,
            );
          }
          for (const d of [1, -1])
            if (R() < 0.7)
              g.batang(
                [d * (pa + 0.1), y1 - 0.2, pb * 0.55],
                [d * (pa + 0.1), Math.max(lo + 0.4, y1 - tp - H * 0.96), pb * 0.55],
                0.12,
                kali(warna.tiang, 0.8),
                4,
                0.7,
              );
          padat(g, a, um, pa, pb, y0, y1);
        }
        noda(
          g,
          R,
          4,
          -2,
          2,
          a.y + YS - 0.05,
          2.2,
          s > 0 ? zb + 0.25 : zb + 0.25,
          s,
          kali(warna.tembok, 1.14),
          SM.k,
          0.5,
        );
        g.tempat();
      }
    }
    if (b.lampu ?? 1)
      for (let s = 20; s < L; s += 60) {
        const q = G.di(s),
          w = [0.62, 0.63, 0.63];
        g.batang(P(q, 0, 0.8), P(q, 0, 9.6), 0.16, w, 5, 3);
        for (const d of [1, -1]) {
          g.batang(P(q, 0, 9.5), P(q, d * 2.9, 10.22), 0.1, w, 4, 1.6);
        }
      }
    g.tempat();
    g.jalur = Jl;
    g.sg = sg;
    return { jalur: Jl, sg };
  };

  // ---------- viaduk rel cepat: gelagar kotak, balas, dua rel, pagar kisi, tiang bulat lonjong, gawang listrik ----------
  M['viaduk-cepat'] = (g, b, alat) => {
    const G = garisnya(b, alat),
      T = alat.tinggi,
      R = ACAK(benih(b)),
      potong = (b.bagian || []).filter(q => q.jenis === 'terowongan').map(q => [q.dari, q.sampai]),
      ruas = [];
    let s = 0;
    for (const [p, q] of potong.sort((x, y) => x[0] - y[0])) {
      if (p > s + 4) ruas.push([s, p]);
      s = Math.max(s, q);
    }
    if (G.L > s + 4) ruas.push([s, G.L]);
    const t = {
        beton: [0.72, 0.69, 0.62],
        tiang: [0.76, 0.72, 0.64],
        balas: [0.45, 0.445, 0.44],
        ...(b.warna || {}),
      },
      U = 5.8,
      YB = -0.36,
      YD = -3.35,
      baja = [0.72, 0.74, 0.75],
      bebas = (a, u) => {
        const p = P(a, u, 0);
        return a.y + YD - T(p[0], p[2]);
      };
    for (const [r0, r1] of ruas) {
      const l = r1 - r0,
        n = Math.max(1, Math.round(l / (b.bentang || 32))),
        D = l / n;
      g.tempat();
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 2; j++) {
          const [a, c] = G.ruas(r0 + D * (i + j / 2), r0 + D * (i + (j + 1) / 2)),
            tanah = Math.max(bebas(a, 0), bebas(c, 0)) < 0.4;
          dek(g, 3.6, () => {
            profil(
              g,
              a,
              c,
              [
                [-4.3, YB],
                [4.3, YB],
              ],
              { pakai: [0], t: t.balas, ...SM, m: 5, uk: 8 },
            );
            for (const s of [1, -1]) {
              const A = s * 4.3,
                E = s * U,
                q = (u0, y0, u1, y1, N, w, uk = 3) =>
                  g.q(P(a, u0, y0), P(c, u0, y0), P(c, u1, y1), P(a, u1, y1), 'px', {
                    n: N,
                    t: w,
                    ...SM,
                    my: [-4, -4, -5, -5],
                    uk,
                    mx: [a.s, c.s],
                  }),
                H = [-a.tz * s, 0, a.tx * s];
              q(A, YB + 0.32, s * 4.5, YB + 0.32, [0, 1, 0], kali(t.beton, 0.95), 2);
              q(A, YB + 0.32, A, YB, kali(H, -1), kali(t.beton, 0.8), 1.2);
              q(s * 4.5, YB + 0.32, s * 4.5, YB, H, kali(t.beton, 0.85), 1.2);
              q(s * 4.5, YB + 0.02, s * 5.55, YB + 0.02, [0, 1, 0], kali(t.beton, 0.82), 3);
              q(s * 5.55, YB + 0.45, E, YB + 0.45, [0, 1, 0], kali(t.beton, 1.12), 2);
              q(s * 5.55, YB + 0.45, s * 5.55, YB, kali(H, -1), t.beton, 1.2);
              q(E, YB + 0.45, E, YB - 0.55, H, kali(t.beton, 1.05), 4);
            }
          });
          for (const s of [1, -1]) {
            const N = [-a.tz * s, 0, a.tx * s]; // pagar kisi pucat di tepi
            for (const [y, w] of [
              [1.18, 0.09],
              [0.62, 0.06],
              [0.2, 0.07],
            ])
              g.batang(
                P(a, s * 5.7, YB + 0.4 + y),
                P(c, s * 5.7, YB + 0.4 + y),
                w,
                [0.8, 0.79, 0.75],
                3,
                y > 1 ? 1.8 : 0.9,
              );
            const m = Math.round(D / 2 / 2);
            for (let k = 0; k < m; k++) {
              const q = antara(a, c, k / m),
                d = 0.13;
              g.q(
                P(q, s * 5.7, YB + 1.6, -d),
                P(q, s * 5.7, YB + 1.6, d),
                P(q, s * 5.7, YB + 0.4, d),
                P(q, s * 5.7, YB + 0.4, -d),
                'px',
                { n: N, t: [0.8, 0.79, 0.75], k: 0, uk: 1 },
              );
            }
            if (tanah) continue;
            profil(
              g,
              a,
              c,
              s > 0
                ? [
                    [U, YB - 0.55],
                    [3.0, YB - 1.05],
                    [2.6, YD],
                  ]
                : [
                    [-2.6, YD],
                    [-3.0, YB - 1.05],
                    [-U, YB - 0.55],
                  ],
              { pakai: [0, 1], t: kali(t.beton, 0.82), ...SM, m: 1.5, uk: 5, atas: 0.7 },
            );
          }
          if (!tanah)
            profil(g, a, c, petak(-2.6, 2.6, YD, YD + 1), { pakai: [2], t: kali(t.beton, 0.6), uk: 5 });
          dek(g, 3.6, () => {
            for (const u of [-2.5, 2.5])
              sepur(g, a, c, {
                u,
                sepur: 1.435,
                bantalan: 0.62,
                lebarB: 2.5,
                t: [0.6, 0.555, 0.46],
                pita: [0.45, 0.41, 0.35],
              });
          });
        }
      for (const [q, d] of [
        [G.di(r0), -1],
        [G.di(r1), 1],
      ]) {
        const [lo] = dasar(T, q, 0, 1, U),
          y = Math.max(YD - 1, lo - q.y - 1);
        g.q(
          P(q, -U, YB + 0.42),
          P(q, U, YB + 0.42),
          P(q, U * 0.98, Math.min(y, YD)),
          P(q, -U * 0.98, Math.min(y, YD)),
          'px',
          { n: [q.tx * d, 0, q.tz * d], t: kali(t.beton, 0.9), ...SM, my: [-2, -2, -5, -5], uk: 4 },
        );
      }
      // Tiang bulat lonjong dengan kepala melebar, di ujung ruas berupa kepala jembatan
      for (let i = 0; i <= n; i++) {
        const a = G.di(r0 + D * i),
          [lo, hi] = dasar(T, a, 0, 1.6, 2.6);
        const y1 = a.y + YD;
        if (hi > y1 - 0.3) continue;
        if ((!i && r0 <= 0 && b.awalBuntu) || y1 - lo < 1.2) {
          continue;
        }
        const m = 14,
          y0 = lo - 1.5,
          yk = Math.max(lo + 0.3, y1 - 2.1),
          A = (w, p, l, y) => {
            const c = Math.cos(w),
              s = Math.sin(w),
              z = l - p;
            return [c * p, y, s * p + (s > 0.001 ? z : s < -0.001 ? -z : 0)];
          },
          tabung = (ya, pa, la, yb, pb, lb, w, o = {}) => {
            for (let k = 0; k < m; k++) {
              const u = ((k + 0.5) / m) * 6.28318,
                v = ((k + 1.5) / m) * 6.28318,
                nn = q => [Math.cos(q), (pa - pb) / Math.max(0.5, yb - ya), Math.sin(q)];
              g.q(A(v, pb, lb, yb), A(u, pb, lb, yb), A(u, pa, la, ya), A(v, pa, la, ya), 'px', {
                nn: [nn(v), nn(u), nn(u), nn(v)],
                t: w,
                ...SM,
                my: [-1, -1, -1 - (yb - ya), -1 - (yb - ya)],
                uk: 4,
                mx: [v * 2.2, u * 2.2],
                ...o,
              });
            }
          };
        pasang(g, a);
        tabung(y0, 1.35, 2.5, yk, 1.2, 2.3, t.tiang, { gelap: 0.9 });
        tabung(yk, 1.2, 2.3, y1 - 0.75, 1.65, 3.1, kali(t.tiang, 0.95));
        tabung(y1 - 0.75, 1.65, 3.1, y1 - 0.35, 1.65, 3.1, t.tiang, { uk: 2 });
        for (let k = 1; k < m - 1; k++)
          g.s3(
            A((0.5 / m) * 6.28318, 1.65, 3.1, y1 - 0.35),
            A(((k + 0.5) / m) * 6.28318, 1.65, 3.1, y1 - 0.35),
            A(((k + 1.5) / m) * 6.28318, 1.65, 3.1, y1 - 0.35),
            'px',
            [
              [0, 0],
              [1, 0],
              [1, 1],
            ],
            { n: [0, 1, 0], t: t.tiang, ...K, uk: 2 },
          );
        for (const z of [-1.9, 1.9])
          g.kotak(0, y1 - 0.36, z, 2.2, 0.4, 0.9, 'px', { t: [0.42, 0.41, 0.39], k: 0, muka: 'fbrl', uk: 1 });
        g.tempat();
        padat(g, a, 0, 1.3, 2.4, y0, y1);
      }
      if (b.kawat !== 0) {
        // Gawang listrik: portal dua tiang, dua rangka kecil di atasnya, lengan ke dalam, kabel lewat alat.kabel
        const jg = b.jarakGawang || 45,
          m = Math.max(1, Math.round((l - 12) / jg)),
          W = [],
          YA = 7.3;
        for (let i = 0; i <= m; i++) W.push(G.di(r0 + 6 + ((l - 12) * i) / m));
        W.forEach((a, i) => {
          const bt = (p, q, t, uk = 1.5) =>
            g.batang(P(a, p[0], p[1], p[2] || 0), P(a, q[0], q[1], q[2] || 0), t, baja, 4, uk);
          for (const s of [1, -1]) {
            for (const d of [-0.17, 0.17]) bt([s * 5.35, YB, d], [s * 5.35, YA, d], 0.17, 2.4);
            for (let k = 0; k < 6; k++)
              bt(
                [s * 5.35, YB + 0.4 + k * 1.2, k % 2 ? 0.17 : -0.17],
                [s * 5.35, YB + 1.6 + k * 1.2, k % 2 ? -0.17 : 0.17],
                0.06,
                0.5,
              );
            const u = s * 2.5;
            for (const e of [-0.62, 0.62])
              bt([u + e - s * 0.5, YA + 0.1], [u + e - s * 0.5, YA + 1.15], 0.12, 1.2);
            bt([u - 0.62 - s * 0.5, YA + 1.15], [u + 0.62 - s * 0.5, YA + 1.15], 0.12, 1.2);
            bt([s * 5.2, 6.1], [u, 5.95], 0.09, 1.2);
            bt([s * 5.2, 5.2], [u, 5.95], 0.08, 1.1);
            bt([s * 5.2, 5.2], [u + s * 0.2, 5.05], 0.08, 1.1);
            bt([u + s * 0.9, 5.1], [u, 4.82], 0.06, 0.8);
          }
          for (const y of [YA + 0.02, YA - 0.38]) bt([-5.5, y], [5.5, y], 0.16, 2.4);
          for (let k = 0; k < 10; k++)
            bt(
              [-5.35 + k * 1.07, k % 2 ? YA : YA - 0.38],
              [-4.28 + k * 1.07, k % 2 ? YA - 0.38 : YA],
              0.06,
              0.5,
            );
          const q = W[i + 1];
          if (!q || !alat.kabel) return;
          for (const u of [-2.5, 2.5]) {
            const X = f => antara(a, q, f),
              sag = 1.0,
              V = f => 5.95 - 4 * sag * f * (1 - f),
              k = alat.kabel,
              w = [0.24, 0.23, 0.22],
              N = 8;
            k.batang(P(a, u, 4.8), P(q, u, 4.8), 0.03, w, 3, 4);
            for (let e = 0; e < N; e++) {
              k.batang(P(X(e / N), u, V(e / N)), P(X((e + 1) / N), u, V((e + 1) / N)), 0.035, w, 3, 4);
              if (e) k.batang(P(X(e / N), u, V(e / N)), P(X(e / N), u, 4.8), 0.018, w, 3, 1);
            }
            const s = Math.sign(u);
            k.batang(P(a, s * 5.7, 6.9), P(q, s * 5.7, 6.9), 0.035, w, 3, 4);
          }
        });
      }
    }
    g.tempat();
  };

  // ---------- jalan lintas di atas tol ----------
  M['jalan-lintas'] = (g, b, alat) => {
    const G = garisnya(b, alat),
      L = G.L,
      T = alat.tinggi,
      R = ACAK(benih(b)),
      w = (b.lebar || 7) / 2,
      n = Math.max(1, Math.round(L / 13)),
      YG = -1.75,
      t = b.warna?.beton || [0.74, 0.735, 0.7],
      S = [...new Set([0, ...(Array.isArray(b.tiang) ? b.tiang : [0.5]).map(f => f * L), L])],
      Nn = (a, s) => [-a.tz * s, 0, a.tx * s];
    g.tempat();
    for (let i = 0; i < n; i++) {
      const [a, c] = G.ruas((L * i) / n, (L * (i + 1)) / n);
      dek(g, 2, () => {
        profil(
          g,
          a,
          c,
          [
            [-w, 0],
            [w, 0],
          ],
          { pakai: [0], t: [0.5, 0.495, 0.475], k: 0.08, uk: 6 },
        );
        for (const s of [1, -1]) {
          profil(
            g,
            a,
            c,
            s > 0
              ? [
                  [w - 0.2, 1],
                  [w, 1],
                  [w + 0.05, -0.32],
                  [w - 0.2, 0],
                ]
              : [
                  [-w, 1],
                  [-w + 0.2, 1],
                  [-w + 0.2, 0],
                  [-w - 0.05, -0.32],
                ],
            { pakai: [0, 1, 3], t, ...SM, m: 0.8, uk: 3, gelap: 0.84 },
          ); // kerikil dan pasir terkumpul di kaki tembok
          profil(
            g,
            a,
            c,
            s > 0
              ? [
                  [w - 0.75, 0.015],
                  [w - 0.2, 0.03],
                ]
              : [
                  [-w + 0.2, 0.03],
                  [-w + 0.75, 0.015],
                ],
            { pakai: [0], t: [0.56, 0.53, 0.46], k: 0.08, uk: 1.3 },
          );
        }
      });
      profil(g, a, c, petak(-w + 0.1, w - 0.1, -0.32, 0), { pakai: [2], t: [0.42, 0.41, 0.39], k: 0, uk: 5 });
      for (let k = 0; k < 4; k++) {
        const v = -w + 0.5 + (k * (2 * w - 1)) / 3;
        profil(g, a, c, petak(v - 0.3, v + 0.3, YG, -0.3), {
          pakai: [1, 2, 3],
          t: k % 3 ? kali(t, 0.85) : t,
          ...SM,
          m: 1.4,
          uk: k % 3 ? 2 : 4,
          atas: 0.82,
        });
      }
      if (b.pagar !== 0)
        for (const s of [1, -1]) {
          const m = Math.round((c.s - a.s) / 2.2),
            tp = [0.62, 0.64, 0.62],
            u = s * (w - 0.1);
          g.batang(P(a, u, 3), P(c, u, 3), 0.09, tp, 4, 1.5);
          g.batang(P(a, u, 1.08), P(c, u, 1.08), 0.07, tp, 3, 0.9);
          for (let k = 0; k < m; k++) {
            const q = antara(a, c, k / m);
            g.batang(P(q, u, 0.95), P(q, u, 3), 0.09, tp, 4, 1.4);
          }
        }
    }
    for (const s of S) {
      const a = G.di(s),
        [lo, hi] = dasar(T, a, 0, 1, w),
        y1 = a.y + YG,
        tepi = s === 0 || s === L;
      if (tepi) {
        // kepala jembatan dan talud berlapis batu
        const d = s ? -1 : 1,
          e = { ...a, x: a.x - a.tx * d * 0.6, z: a.z - a.tz * d * 0.6 };
        pasang(g, e);
        if (y1 > lo - 1)
          runcing(
            g,
            lo - 2,
            0.7,
            w + 0.4,
            y1 + 0.05,
            0.7,
            w + 0.4,
            { t: kali(t, 0.95), gelap: 0.8 },
            'fbrlt',
          );
        g.kotak(0, y1, 0, 0.6, 1.5, w * 2, 'px', { t, ...K, muka: 'fbrl' });
        g.tempat();
        const h = y1 - 0.5 - lo;
        if (h > 1 && b.talud !== 0) {
          const p = (u, y, m) => P(a, u, y - a.y, d * m),
            A = p(-w - 1.5, y1 - 0.4, 0.1),
            C = p(w + 1.5, y1 - 0.4, 0.1);
          let m = h * 1.2;
          const q = u => {
            const e = P(a, u, 0, d * m);
            return Math.min(lo, T(e[0], e[2])) - 0.3;
          };
          g.q(A, C, p(w + 3, q(w + 3), m), p(-w - 3, q(-w - 3), m), 'px', {
            t: [0.6, 0.59, 0.55],
            ...K,
            uk: 4,
          });
          for (const s of [1, -1]) {
            const F = [
              p(s * (w + 1.5), y1 - 0.4, 0.1),
              p(s * (w + 3), q(s * (w + 3)), m),
              p(s * (w + 3.4), lo - 0.5, -0.5),
            ];
            g.s3(
              ...(s > 0 ? F : [F[0], F[2], F[1]]),
              'px',
              [
                [0, 0],
                [1, 1],
                [0, 1],
              ],
              { t: [0.56, 0.55, 0.5], ...K, uk: 3 },
            );
          }
        }
        continue;
      }
      if (hi > y1 - 0.5) continue;
      pasang(g, a);
      g.kotak(0, y1 - 0.95, 0, 1.5, 0.95, w * 1.8, 'px', { t: kali(t, 0.97), ...K, uk: 3 });
      runcing(g, lo - 1.5, 0.62, w * 0.5, y1 - 0.95, 0.62, w * 0.62, { t: kali(t, 0.94), gelap: 0.8 });
      for (const q of [1, -1])
        noda(g, R, 4, -0.6, 0.6, y1 - 0.95, 2.4, w * 0.62, q, kali(t, 0.92), 0.04, 0.5);
      g.tempat();
      padat(g, a, 0, 0.65, w * 0.6, lo - 1.5, y1);
    }
    g.tempat();
  };

  // ---------- mulut terowongan ----------
  // b.x, y, z = lantai (kepala rel) di mulut, putar = arah MASUK. Kalau b.garis = potongan terowongan, mulut dibuat di kedua ujungnya (b.ujung 'awal' | 'akhir' memilih satu). gaya 'jauh' (bawaan) | 'dekat' (bibir lebih miring, tanpa tembok atas)
  M.portal = (g, b, alat) => {
    if (b.garis || b.titik) {
      const G = garisnya(b, alat);
      for (const s of [0, 1]) {
        const a = G.di(s * G.L);
        if (
          (b.ujung && b.ujung !== (s ? 'akhir' : 'awal')) ||
          Math.max(Math.abs(a.x), Math.abs(a.z)) > (b.batas || (window.Lokasi ? Lokasi.ukuran / 2 : 480) - 6)
        )
          continue;
        mulut(g, { ...b, ...(b['mulut' + s] || {}) }, s ? { ...a, tx: -a.tx, tz: -a.tz } : a, alat);
      }
      return;
    }
    mulut(
      g,
      b,
      { x: b.x, y: b.y, z: b.z, tx: Math.cos(b.putar || 0), tz: Math.sin(b.putar || 0), s: 0 },
      alat,
    );
  };
  function mulut(g, b, a, alat) {
    const T = alat.tinggi,
      R = ACAK(benih(a)),
      dkt = b.gaya === 'dekat',
      r = (b.lebar || 12.4) / 2,
      H = b.tinggi || 9.4,
      yc = H - r,
      YL = -0.38,
      w0 = Math.acos(Math.max(-0.95, (YL - yc) / r)),
      n = 18,
      mr = b.miring ?? (dkt ? 0.75 : 0.22),
      t = b.warna?.beton || [0.86, 0.85, 0.81],
      tb = 0.8,
      D = b.dalam || 12;
    const S = d => ({ ...a, x: a.x + a.tx * d, z: a.z + a.tz * d, s: d }),
      W = i => -w0 + (2 * w0 * i) / n,
      Q = (w, q, d) => {
        const y = yc + Math.cos(w) * q;
        return P(a, Math.sin(w) * q, y, d + mr * Math.max(0, y));
      },
      V = (w, q, d) => P(a, Math.sin(w) * q, yc + Math.cos(w) * q, d),
      N = (w, s) => [-a.tz * Math.sin(w) * s, Math.cos(w) * s, a.tx * Math.sin(w) * s],
      muka = [-a.tx, mr, -a.tz];
    g.tempat();
    // Lubang sedalam yang diizinkan tanah: berhenti sebelum lereng menembus lantai
    let dd = D;
    for (let d = 0; d <= D; d += 0.5) {
      let y = -1e9;
      for (const u of [-r * 0.6, 0, r * 0.6]) {
        const p = P(a, u, 0, d);
        y = Math.max(y, T(p[0], p[2]));
      }
      if (y > a.y + YL + 0.1) {
        dd = d;
        break;
      }
    }
    dd = Math.max(0.9, dd - 0.3);
    const f0 = Math.min(1, 0.25 + dd / D),
      dalam = i => mr * Math.max(0, yc + Math.cos(W(i)) * r),
      dl = Math.max(dd, mr * H + 0.6);
    const B0 = b.badan ?? 9;
    for (let i = 0; i < n; i++) {
      const p = W(i),
        q = W(i + 1),
        nn = s => [N(p, s), N(q, s), N(q, s), N(p, s)],
        v = 0.96 + 0.07 * R(),
        ats = Math.cos((p + q) / 2);
      g.q(Q(p, r + tb, 0), Q(q, r + tb, 0), Q(q, r, 0), Q(p, r, 0), 'px', {
        n: muka,
        t: kali(t, v),
        k: 0.0106,
        my: [-1, -1, -2, -2],
        uk: 4,
      }); // cincin muka
      g.q(Q(p, r, 0), Q(q, r, 0), V(q, r, dl), V(p, r, dl), 'px', {
        nn: nn(-1),
        t: [0.34 * f0, 0.33 * f0, 0.31 * f0],
        k: 0,
        gelap: 0.04,
        uk: 6,
      }); // dinding dalam meredup
      dek(g, 1.3, () =>
        g.q(V(p, r + tb, B0), V(q, r + tb, B0), Q(q, r + tb, 0), Q(p, r + tb, 0), 'px', {
          nn: nn(1),
          t: kali(t, (0.6 + 0.22 * Math.max(0, ats)) * v),
          ...K,
          uk: 4,
        }),
      );
      if (b.kerah !== 0) {
        const d = 3.1,
          e = r + tb + 1.0;
        g.q(Q(p, e, d), Q(q, e, d), Q(q, r + tb - 0.05, d), Q(p, r + tb - 0.05, d), 'px', {
          n: muka,
          t: kali(t, 0.84 * v),
          ...K,
          uk: 3,
        });
        dek(g, 2.4, () =>
          g.q(V(p, e, B0 + 3), V(q, e, B0 + 3), Q(q, e, d), Q(p, e, d), 'px', {
            nn: nn(1),
            t: kali(t, 0.62 * v),
            ...K,
            uk: 4,
          }),
        );
      }
      if (i && i < n - 1)
        g.s3(
          V(W(0), r, dl),
          V(W(i), r, dl),
          V(W(i + 1), r, dl),
          'px',
          [
            [0, 0],
            [1, 0],
            [1, 1],
          ],
          { n: [-a.tx, 0, -a.tz], t: [0.012, 0.012, 0.013], k: 0, uk: 8 },
        );
    }
    g.s3(
      V(W(0), r, dl),
      V(W(n - 1), r, dl),
      V(W(n), r, dl),
      'px',
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      { n: [-a.tx, 0, -a.tz], t: [0.012, 0.012, 0.013], k: 0, uk: 8 },
    );
    g.q(
      P(a, -r * 0.95, YL + 0.02, -1),
      P(a, r * 0.95, YL + 0.02, -1),
      P(a, r * 0.95, YL + 0.02, dl),
      P(a, -r * 0.95, YL + 0.02, dl),
      'px',
      { n: [0, 1, 0], t: kali([0.4, 0.39, 0.38], f0), k: 0, gelap: 0.04, uk: 5 },
    );
    // Lumut hitam meleleh di cincin muka
    for (let i = 0; i < 9; i++) {
      const w = (R() - 0.5) * 2.2,
        h = 0.3 + R() * 0.45,
        e = 0.05 + R() * 0.05,
        A = (x, q) => {
          const p = Q(x, q, 0);
          return [p[0] - a.tx * 0.03, p[1], p[2] - a.tz * 0.03];
        };
      g.q(
        A(w - e, r + tb - 0.02),
        A(w + e, r + tb - 0.02),
        A(w + e * 0.5, r + tb - h),
        A(w - e * 0.5, r + tb - h),
        'px',
        { n: muka, t: kali(t, 0.95), k: 0.0106, atas: 0.5, my: [-4, -4, -5, -5], uk: 1 },
      );
    }
    // Dinding sayap di kanan kiri, menurun menjauhi mulut
    const sy = b.sayap ?? (dkt ? 7 : 5);
    if (sy)
      for (const s of [1, -1]) {
        const u0 = s * (r + tb * 0.6),
          u1 = s * (r + tb + sy),
          h0 = H * 0.46,
          h1 = 1.6,
          d0 = 0.9,
          d1 = 0.9 + sy * 0.35,
          p = (u, y, d) => P(a, u, y, d),
          lo =
            Math.min(
              T(...[p(u1, 0, d1)].map(q => [q[0], q[2]])[0]),
              T(...[p(u0, 0, d0)].map(q => [q[0], q[2]])[0]),
            ) -
            a.y -
            1.5,
          yb = Math.min(lo, -1.5),
          F = [p(u0, h0, d0), p(u1, h1, d1), p(u1, yb, d1), p(u0, yb, d0)],
          E = [p(u0, h0, d0 + 0.5), p(u1, h1, d1 + 0.5)];
        g.q(...(s > 0 ? F : [F[1], F[0], F[3], F[2]]), 'px', {
          n: muka,
          t: kali(t, 0.78),
          ...K,
          uk: 4,
          gelap: 0.8,
        });
        g.q(F[0], F[1], E[1], E[0], 'px', { n: [0, 1, 0], t: kali(t, 0.9), ...K, uk: 1.5 });
        g.q(F[1], E[1], [E[1][0], F[2][1], E[1][2]], F[2], 'px', {
          n: [-a.tz * s, 0, a.tx * s],
          t: kali(t, 0.7),
          ...K,
          uk: 2,
        });
      }
    // Tembok putih pendek di lereng atas, catnya mengelupas
    if (b.tembok ?? !dkt) {
      const d = b.jarakTembok ?? 15,
        l = b.panjangTembok ?? 16,
        u0 = -l * 0.8,
        m = 8,
        tg = f => {
          const p = P(a, u0 + l * f, 0, d);
          return T(p[0], p[2]);
        },
        h0 = Math.max(tg(0), tg(0.25)) + 1.9,
        h1 = Math.max(tg(1), tg(0.75)) + 1.9;
      for (let i = 0; i < m; i++) {
        const p = P(a, u0 + (l * i) / m, 0, d),
          q = P(a, u0 + (l * (i + 1)) / m, 0, d),
          yt = h0 + ((h1 - h0) * i) / m,
          yq = h0 + ((h1 - h0) * (i + 1)) / m,
          yb = Math.max(yt - 4.5, Math.min(T(p[0], p[2]), T(q[0], q[2])) - 0.6),
          c = R(),
          w = c < 0.25 ? [0.7, 0.69, 0.66] : [0.93, 0.925, 0.9],
          Z = (e, y, k) => [e[0] + a.tx * k, y, e[2] + a.tz * k];
        for (const s of [-1, 1])
          g.q(Z(p, yt, s * 0.11), Z(q, yq, s * 0.11), Z(q, yb, s * 0.11), Z(p, yb, s * 0.11), 'px', {
            n: [a.tx * s, 0, a.tz * s],
            t: w,
            k: 0.0106,
            my: [-0.1, -0.1, -2, -2],
            uk: 2.5,
            gelap: 0.8,
          });
        g.q(Z(p, yt, -0.14), Z(q, yq, -0.14), Z(q, yq, 0.14), Z(p, yt, 0.14), 'px', {
          n: [0, 1, 0],
          t: kali(w, 0.9),
          k: 0,
          uk: 1.2,
        });
        if (i % 2) {
          const e = p.map((v, j) => v + (q[j] - v) * 0.3);
          g.q(
            Z(p, yt - 0.1, -0.13),
            Z(e, yt - 0.1, -0.13),
            Z(e, yt - 1.2 * R() - 0.3, -0.13),
            Z(p, yt - 1.5, -0.13),
            'px',
            { n: [-a.tx, 0, -a.tz], t: [0.46, 0.43, 0.38], k: 0, uk: 1 },
          );
        }
        if (!i || i === m - 1) {
          const e = i ? q : p,
            s = i ? 1 : -1,
            y = i ? yq : yt;
          g.q(Z(e, y, -0.11), Z(e, y, 0.11), Z(e, yb, 0.11), Z(e, yb, -0.11), 'px', {
            n: [-a.tz * s, 0, a.tx * s],
            t: w,
            k: 0,
            uk: 1,
          });
        }
      }
    }
    if (b.papan ?? !dkt) {
      const c = S(-1),
        u = r + 4,
        y = T(P(c, u, 0)[0], P(c, u, 0)[2]) - a.y,
        h = Math.max(1.8, y + 2.4);
      for (const e of [-0.7, 0.7])
        g.batang(P(c, u + e, y - 0.5), P(c, u + e, h + 0.9), 0.1, [0.55, 0.56, 0.56], 4, 1);
      for (const s of [-1, 1])
        g.q(
          P(c, u - 1.1, h + 1, s * 0.06),
          P(c, u + 1.1, h + 1, s * 0.06),
          P(c, u + 1.1, h - 0.2, s * 0.06),
          P(c, u - 1.1, h - 0.2, s * 0.06),
          'px',
          { n: [a.tx * s, 0, a.tz * s], t: s < 0 ? [0.1, 0.47, 0.36] : [0.5, 0.5, 0.5], k: 0, uk: 1.6 },
        );
    } // papan hijau polos, tanpa tulisan
    const ya = a.y - 2,
      yh = a.y + H;
    for (const s of [1, -1]) padat(g, S(B0 / 2), s * (r + tb / 2), B0 / 2, tb / 2 + 0.2, ya, yh);
    padat(g, S(Math.max(dl, 1.2)), 0, 0.5, r, ya, yh);
    g.tempat();
  }

  // Nama gaya di paket ("bagian") yang menunjuk jenis di sini, dan daftar benda dari jalur paket untuk kait di bangunan/index.js
  const GAYA = {
    'baja-menara': ['jembatan-baja', { kecil: false }],
    'baja-kecil': ['jembatan-baja', { kecil: true }],
    baja: ['jembatan-baja'],
    pilar: ['jembatan-pilar'],
    lintas: ['jalan-lintas'],
    tinggi: ['tol-tinggi'],
    cepat: ['viaduk-cepat'],
  };
  for (const n in GAYA) M[n] ||= (g, b, alat) => M[GAYA[n][0]](g, { ...GAYA[n][1], ...b }, alat);
  // Tiap butir: [jenis, b]. Jalur 'cepat' = satu viaduk utuh (terowongan dilewati) + mulut di ujung terowongannya
  B.bendaJalur = (J, sampel = B.sampel) => {
    const H = [];
    for (const j of J || []) {
      if (!j.titik || j.titik.length < 2) continue;
      const G = () => {
        const Q = sampel(
          j.titik.map(p => [p[0], p[2], p[1]]),
          1,
        );
        return Q;
      };
      let Q;
      const pot = q => {
        Q ||= G();
        return Q.filter(p => p.s >= (q.dari ?? 0) - 0.5 && p.s <= (q.sampai ?? 1e9) + 0.5);
      };
      if (j.jenis === 'tol' && j.tiang === 'tinggi')
        H.push(['tol-tinggi', { ...j, titik: undefined, garis: (Q ||= G()) }]);
      if (j.jenis === 'cepat') H.push(['viaduk-cepat', { ...j, titik: undefined, garis: (Q ||= G()) }]);
      for (const q of j.bagian || []) {
        const garis = pot(q);
        if (garis.length < 2) continue;
        if (q.jenis === 'terowongan') H.push(['portal', { ...q, garis }]);
        else if (q.jenis === 'jembatan') {
          const [n, o] = GAYA[q.gaya] || [q.gaya || 'jembatan-baja'];
          H.push([n, { ...o, lebar: j.lebar, ...q, jenis: n, garis }]);
        }
      }
    }
    return H;
  };
  B.jembatan = { garisnya, RUPA };
})();
