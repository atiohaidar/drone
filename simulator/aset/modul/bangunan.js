// Bangunan dan struktur besar di lokasi asli. Satu global: Bangunan. Tidak ada efek samping saat dimuat.
// Satuan meter, y ke atas. Semua tipe memakai SATU atlas dan SATU bahan, jadi bisa digabung menjadi satu mesh.
window.Bangunan = (function () {
  const SEL = {
      td: [8, 8, 496, 448],
      rb: [520, 8, 432, 256],
      pc: [968, 8, 160, 256],
      si: [1144, 8, 128, 256],
      ha: [1288, 8, 480, 216],
      hb: [1288, 240, 480, 216],
      pd: [520, 280, 320, 184],
      rs: [1784, 8, 192, 160],
      f0: [1784, 184, 192, 160],
      g0: [856, 280, 240, 144],
      g1: [1784, 360, 240, 144],
      g2: [856, 440, 240, 144],
      g3: [8, 472, 240, 144],
      g4: [264, 472, 240, 144],
      g5: [1288, 472, 240, 144],
      g6: [520, 480, 240, 144],
      g7: [1784, 520, 240, 144],
      g8: [856, 600, 240, 144],
      g9: [8, 632, 240, 144],
      g10: [264, 632, 240, 144],
      g11: [1288, 632, 240, 144],
      g12: [520, 640, 240, 144],
      g13: [1784, 680, 240, 144],
      g14: [856, 760, 240, 144],
      g15: [8, 792, 240, 144],
      g16: [264, 792, 240, 144],
      g17: [1288, 792, 240, 144],
      g18: [520, 800, 240, 144],
      g19: [1784, 840, 240, 144],
      d0: [856, 920, 240, 144],
      d1: [8, 952, 240, 144],
      z0: [264, 952, 240, 144],
      z1: [1288, 952, 240, 144],
      z2: [520, 960, 240, 144],
      z3: [1784, 1000, 240, 144],
      z4: [856, 1080, 240, 144],
      z5: [8, 1112, 240, 144],
      z6: [264, 1112, 240, 144],
      z7: [1288, 1112, 240, 144],
      z8: [520, 1120, 240, 144],
      m0: [1784, 1160, 240, 144],
      w0: [856, 1240, 240, 144],
      w1: [8, 1272, 240, 144],
      w2: [264, 1272, 240, 144],
      pt: [1288, 1272, 240, 144],
      f3: [1112, 280, 128, 144],
      tk: [1112, 440, 128, 128],
      pa: [1544, 1320, 496, 112],
      pal: [600, 1400, 496, 112],
      pe1: [8, 1432, 240, 100],
      pfa: [1544, 1448, 496, 96],
      pfb: [600, 1528, 496, 96],
      pf: [1144, 1432, 384, 96],
      f20: [264, 1432, 128, 96],
      f1: [1144, 1544, 240, 88],
      f4: [264, 1544, 240, 88],
      f5: [8, 1548, 240, 88],
      f6: [1544, 1560, 240, 88],
      f7: [1800, 1560, 240, 88],
      f9: [600, 1640, 240, 88],
      f10: [856, 1640, 240, 88],
      f11: [264, 1648, 240, 88],
      f16: [1144, 1648, 240, 88],
      f19: [8, 1652, 240, 88],
      pb: [1544, 1664, 496, 80],
      pbl: [600, 1744, 496, 80],
      pw: [8, 1756, 496, 80],
      bk: [1544, 1760, 496, 80],
      bd: [600, 1840, 496, 80],
      dr: [8, 1852, 432, 80],
      ds: [1144, 1752, 192, 80],
      pe: [1544, 1856, 496, 72],
      tf: [600, 1936, 496, 72],
      dv: [1144, 1848, 240, 72],
      bt: [1144, 1936, 240, 48],
      tm: [1544, 1944, 496, 40],
      px: [520, 1280, 24, 24],
      pk: [560, 1280, 240, 72],
      mo: [1544, 472, 128, 64],
      ky: [1544, 552, 128, 64],
      dn: [8, 1952, 256, 84],
      dp: [1112, 584, 128, 84],
      ro: [1544, 632, 128, 96],
      be: [1112, 688, 128, 96],
      kt: [1544, 744, 128, 96],
      du: [1112, 800, 128, 48],
    },
    RATA = {
      g0: [0.545, 0.365, 0.314],
      g1: [0.501, 0.344, 0.295],
      g2: [0.62, 0.448, 0.387],
      g3: [0.648, 0.485, 0.405],
      g4: [0.646, 0.454, 0.381],
      g5: [0.667, 0.461, 0.392],
      g6: [0.495, 0.359, 0.321],
      g7: [0.459, 0.354, 0.327],
      g8: [0.509, 0.388, 0.341],
      g9: [0.53, 0.366, 0.299],
      g10: [0.444, 0.323, 0.279],
      g11: [0.6, 0.368, 0.303],
      g12: [0.612, 0.404, 0.329],
      g13: [0.607, 0.407, 0.337],
      g14: [0.642, 0.455, 0.396],
      g15: [0.545, 0.358, 0.322],
      g16: [0.402, 0.31, 0.286],
      g17: [0.506, 0.313, 0.263],
      g18: [0.466, 0.356, 0.318],
      g19: [0.732, 0.544, 0.463],
      d0: [0.575, 0.544, 0.553],
      d1: [0.459, 0.44, 0.454],
      z0: [0.691, 0.676, 0.659],
      z1: [0.625, 0.605, 0.59],
      z2: [0.666, 0.651, 0.638],
      z3: [0.7, 0.684, 0.673],
      z4: [0.642, 0.632, 0.634],
      z5: [0.496, 0.494, 0.492],
      z6: [0.813, 0.801, 0.786],
      z7: [0.657, 0.642, 0.637],
      z8: [0.786, 0.788, 0.797],
      m0: [0.466, 0.301, 0.305],
      w0: [0.799, 0.796, 0.795],
      w1: [0.732, 0.67, 0.627],
      w2: [0.64, 0.616, 0.601],
    },
    S = 2048;
  const rng = s => () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const P1 = [1, 1, 1],
    GENTENG = [
      'g0',
      'g1',
      'g2',
      'g3',
      'g4',
      'g5',
      'g6',
      'g7',
      'g8',
      'g9',
      'g10',
      'g11',
      'g12',
      'g13',
      'g14',
      'g15',
      'g16',
      'g17',
      'g18',
      'g19',
    ],
    TUA = ['g3', 'g6', 'g7', 'g8', 'g10', 'g16', 'g18'],
    SENG = ['z0', 'z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8'];
  // color.a = bahan: .6 genteng, .9 seng, .96 seng yang difoto di sisi teduh, .5 batang (tebal minimal satu titik layar), .02 tembok, .04 beton tol, .06 aspal tol, .08 halaman semen, .12 silo, .3 badan kendaraan dan alat berat, .34 kaca, 0 polos
  // Tembok: .01 + .004 x bahan (0 cat, 1 bata, 2 papan, 3 semen, 4 gedek) + acak rumah. Bukaan (jendela, pintu): .41 kaca, .42 jalusi, .43 pintu, .44 lubang angin, .45 pintu gulung. .57 bibir genteng
  // Barang: .15 + .001 x motif kain (0 polos, 1 garis, 2 kotak sarung, 3 batik samar, 4 handuk), .17 plastik mengilap tipis, .175 tanah liat, kayu, dan karung, .18 terpal berisi gabah, .186 daun melengkung, .190 daun lebar, .194 lidah mertua. Daun: vU = [-1..1 melintang, 0..1 memanjang]
  // Bentuk halus yang dilukis di shader, bukan dengan segitiga. Barang .17 dan .175: vU.x = 10 x kode + 5 + u: 1 tutup, 2 mulut ember, 3 tanah di pot, 4 sisi berbibir (vU.y = meter dari bibir), 5 sisi drum (0..1), 6 sisi tandon (meter)
  // Kendaraan: vU.x = 20 x kode + 10 + u, vU.y = v. 1 roda truk, 2 sisi bus, 3 muka bus, 4 belakang bus, 5 muka kabin, 6 bumper truk, 7 sisi kabin, 8 roda mobil, 9 sisi boks, 10 sisi bak kayu, 11 pintu boks, 12 roda motor
  // Genteng: .60 biasa, .62 bidang yang bertemu lembah atap di bawah (vM.y = -meter dari lembah), .63 bubungan bergelombang (tidak ikut kisi tabrakan)
  // Di dalam kendaraan(): 0 = diberi warna tiap kendaraan, .25 = warna tetap
  const KACA_K = 0.34,
    jenis = n =>
      n[0] === 'g' || n === 'rb' || n === 'rs'
        ? 0.6
        : /^(pd|pe1|pw)$/.test(n)
          ? 0.96
          : /^(z.|m0|pa|pal|pb|pbl|pc|pe|pf|pfa|pfb|bk|bt|pt)$/.test(n)
            ? 0.9
            : /^(f\d+|dn|dp|dv|dr|ds|bd)$/.test(n)
              ? 0.01045
              : /^t[kmf]$/.test(n)
                ? 0.04
                : n === 'td'
                  ? 0.06
                  : n === 'ha' || n === 'hb'
                    ? 0.08
                    : n === 'si'
                      ? 0.12
                      : 0;
  const TINGKAT = [1e9, 4, 1.6, 1, 0.7, 0.6, 0.5, 0.4, 0.32, 0.27, 0.22, 0.16, 0.1]; // batas ukuran segitiga (m) untuk membuang benda kecil dari jauh
  // Pembuat geometri: titik, normal, warna (pengali), uv atlas, uv2 (meter, untuk rincian dekat), k = ukuran tiap segitiga
  class Geo {
    constructor() {
      this.p = [];
      this.n = [];
      this.c = [];
      this.u = [];
      this.w = [];
      this.i = [];
      this.k = [];
      this.tempat();
      this.t = 0;
    }
    // m = [a, b, c, d, X, Y, Z, e]: x' = a x + b z + X, y' = e y + Y, z' = c x + d z + Z
    tempat(x = 0, y = 0, z = 0, r = 0, sx = 1, sy = 1, sz = 1) {
      const c = Math.cos(r),
        s = Math.sin(r);
      this.m = [c * sx, -s * sz, s * sx, c * sz, x, y, z, sy];
      const h = Math.sin(x * 12.9 + z * 78.2) * 437.6;
      this.sd = (h - Math.floor(h)) * 64;
      this.alat = 0;
      return this;
    } // sd = geser pola noda, beda tiap benda; alat = 1 sesudahnya berarti bidang polos dianggap badan alat berat (berdebu)
    dalam(x, z, r, f) {
      const m = this.m,
        [a, b, c, d, X, Y, Z, e] = m,
        C = Math.cos(r),
        Q = Math.sin(r);
      this.m = [
        a * C + b * Q,
        b * C - a * Q,
        c * C + d * Q,
        d * C - c * Q,
        a * x + b * z + X,
        Y,
        c * x + d * z + Z,
        e,
      ];
      f();
      this.m = m;
    }
    v(p, n, uv, w, t, k) {
      const m = this.m,
        a = m[0],
        b = m[1],
        c = m[2],
        d = m[3],
        e = m[7],
        x = d * n[0] - c * n[2],
        y = (n[1] * (a * d - b * c)) / e,
        z = a * n[2] - b * n[0],
        l = Math.sqrt(x * x + y * y + z * z) || 1;
      this.p.push(a * p[0] + b * p[2] + m[4], e * p[1] + m[5], c * p[0] + d * p[2] + m[6]);
      this.n.push(x / l, y / l, z / l);
      this.u.push(uv[0], uv[1]);
      this.w.push(w[0], w[1]);
      this.c.push(t[0], t[1], t[2], k);
      return this.p.length / 3 - 1;
    }
    jarak(A, B) {
      const m = this.m,
        x = B[0] - A[0],
        y = (B[1] - A[1]) * m[7],
        z = B[2] - A[2],
        u = m[0] * x + m[1] * z,
        v = m[2] * x + m[3] * z;
      return Math.sqrt(u * u + y * y + v * v);
    }
    // Bidang datar yang hanya dipakai kisi tabrakan (dudukan kursi, karung, terpal, tutup tandon), tidak digambar
    tabrak(...P) {
      const m = this.m,
        H = (this.hantu ||= []);
      for (const [x, y, z] of P)
        H.push(m[0] * x + m[1] * z + m[4], m[7] * y + m[5], m[2] * x + m[3] * z + m[6]);
    }
    datar(x, y, z, a, b) {
      const A = [x - a, y, z - b],
        B = [x + a, y, z - b],
        C = [x + a, y, z + b],
        D = [x - a, y, z + b];
      this.tabrak(A, B, C, A, C, D);
    }
    // Kisi nu x nv bertitik bersama. P(u, v) = letak, o.n(u, v) = normal, o.uv(u, v), o.w(u, v) = meter, k = bahan
    kisi(nu, nv, P, t, k, uk, o) {
      const s = this.p.length / 3,
        r = nu + 1;
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const u = i / nu,
            v = j / nv,
            p = P(u, v);
          this.v(
            p,
            o.n(u, v),
            o.uv ? o.uv(u, v) : NOL,
            o.w ? o.w(u, v, p) : [p[0] + p[2] + this.sd, p[1]],
            o.t ? o.t(u, v) : t,
            k,
          );
        }
      for (let j = 0; j < nv; j++)
        for (let i = 0; i < nu; i++) {
          const a = s + j * r + i;
          for (const [p, q] of [
            [a + 1, a + r + 1],
            [a + r + 1, a + r],
          ])
            if (luas2(this.p, a * 3, p * 3, q * 3) > 1e-7) {
              this.i.push(a, p, q);
              this.k.push(uk);
              this.t++;
            }
        }
    } // segitiga tak berluas (ujung daun, pusat tutup) dilewati
    // bidang dilihat dari luar: kiri-atas, kanan-atas, kanan-bawah, kiri-bawah. o.r = bagian sel [u0,v0,u1,v1], o.uv = 4 uv sendiri, o.gelap/o.atas = pengali di sisi bawah/atas, o.nn = normal tiap sudut, o.uk = ukuran untuk tingkat rincian, o.mx = [meter di kiri, di kanan] supaya pola noda bersambung antar ruas
    q(A, B, C, D, sel, o = {}) {
      const e = [B[0] - D[0], B[1] - D[1], B[2] - D[2]],
        f = [A[0] - C[0], A[1] - C[1], A[2] - C[2]];
      let n = o.n || [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const R = SEL[sel] || SEL.px,
        r = o.r || [0, 0, 1, 1],
        U = o.uv || [
          [r[0], r[1]],
          [r[2], r[1]],
          [r[2], r[3]],
          [r[0], r[3]],
        ],
        t = o.t || P1,
        d = o.gelap || 1,
        a = o.atas || 1,
        k = o.k ?? (jenis(sel) || (this.alat ? 0.3 : 0)),
        al = k === 0.3 || k === KACA_K,
        hd = this.jarak(D, A),
        kaki =
          k >= 0.9 && !o.uv && Math.abs(A[1] - D[1]) > 0.9 * Math.hypot(A[0] - D[0], A[1] - D[1], A[2] - D[2])
            ? hd
            : 0,
        W = Math.max(this.jarak(A, B), this.jarak(D, C), 1e-3);
      const sd = this.sd + (n[0] / (Math.abs(n[0]) + Math.abs(n[2]) + 1e-6)) * 7.3 + (n[2] > 0 ? 3.1 : 0),
        du = Math.max(0.01, Math.abs(r[2] - r[0])),
        dv = Math.max(0.01, Math.abs(r[3] - r[1])),
        v0 = Math.min(r[1], r[3]),
        i0 = this.p.length / 3,
        ta = [t[0] * a, t[1] * a, t[2] * a],
        td = [t[0] * d, t[1] * d, t[2] * d];
      for (let j = 0; j < 4; j++) {
        const P = j ? (j > 1 ? (j > 2 ? D : C) : B) : A,
          V = U[j];
        this.v(
          P,
          o.nn ? o.nn[j] : n,
          [(R[0] + 0.7 + V[0] * (R[2] - 1.4)) / S, (R[1] + 0.7 + V[1] * (R[3] - 1.4)) / S],
          al
            ? [P[0] + P[2] * 0.6 + sd, P[1]]
            : [
                o.mx ? o.mx[j === 1 || j === 2 ? 1 : 0] : (V[0] / du) * W + sd,
                o.my ? o.my[j] : ((V[1] - v0) / dv) * hd - kaki,
              ],
          j > 1 ? td : ta,
          k,
        );
      }
      this.i.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
      const uk = o.uk ?? Math.min(W, Math.max(hd, this.jarak(C, B)));
      this.k.push(uk, uk);
      this.t += 2;
    }
    // Bukaan di dinding dari (x0,z0) ke (x1,z1): satu bidang, kedalaman 12 cm, kusen, dan bayangannya dihitung di shader. s = jarak tengah dari titik awal, y = sisi bawah
    buka(x0, z0, x1, z1, s, y, w, h, tipe, t, o = {}) {
      const L = Math.hypot(x1 - x0, z1 - z0),
        X = (x1 - x0) / L,
        Z = (z1 - z0) / L,
        P = (u, b, e) => [x0 + X * (s + u) - Z * e, b, z0 + Z * (s + u) + X * e],
        a = w / 2,
        n = [-Z, 0, X],
        A = P(-a, y + h, 0.014),
        B = P(a, y + h, 0.014),
        C = P(a, y, 0.014),
        D = P(-a, y, 0.014),
        l = this.jarak(A, B),
        q = this.jarak(A, D),
        I = [
          [A, 0, 0],
          [B, l, 0],
          [C, l, q],
          [D, 0, q],
        ].map(([p, u, v]) => this.v(p, n, [l, q], [u, v], t, 0.4 + tipe * 0.01));
      this.i.push(I[0], I[2], I[1], I[0], I[3], I[2]);
      this.k.push(1.3, 1.3);
      this.t += 2;
      const lap = (b, tb, e, m, w2) => {
        const p = (u, y, e) => P(u, y, e),
          k = { t: w2, uk: 0.5 };
        this.q(p(-a - m, b + tb, 0), p(a + m, b + tb, 0), p(a + m, b + tb, e), p(-a - m, b + tb, e), 'px', k);
        this.q(p(-a - m, b + tb, e), p(a + m, b + tb, e), p(a + m, b, e), p(-a - m, b, e), 'px', {
          ...k,
          uk: 0.3,
        });
        if (e > 0.2)
          this.q(p(-a - m, b, e), p(a + m, b, e), p(a + m, b, 0), p(-a - m, b, 0), 'px', {
            ...k,
            gelap: 0.8,
          });
      };
      if (o.ambang) lap(y - 0.07, 0.07, 0.1, 0.06, o.ambang);
      if (o.topi) lap(y + h + 0.12, 0.07, 0.42, 0.16, o.topi);
    }
    // Pelat kotak meruncing di bidang x-y dari a ke b (lengan alat berat). w = lebar ke samping, ha, hb = tinggi di kedua ujung
    pelat(a, b, w, ha, hb, t, o = {}) {
      const X = b[0] - a[0],
        Y = b[1] - a[1],
        l = Math.hypot(X, Y),
        nx = -Y / l,
        ny = X / l,
        z = a[2] || 0,
        P = (p, h, s, k) => [p[0] + ((nx * h) / 2) * s, p[1] + ((ny * h) / 2) * s, z + (k * w) / 2],
        q = (A, B, C, D, m = 1) => this.q(A, B, C, D, 'px', { t: t.map(v => v * m), uk: o.uk || 0.6 });
      q(P(a, ha, 1, 1), P(b, hb, 1, 1), P(b, hb, -1, 1), P(a, ha, -1, 1));
      q(P(b, hb, 1, -1), P(a, ha, 1, -1), P(a, ha, -1, -1), P(b, hb, -1, -1));
      q(P(a, ha, 1, -1), P(b, hb, 1, -1), P(b, hb, 1, 1), P(a, ha, 1, 1), 1.05);
      q(P(a, ha, -1, 1), P(b, hb, -1, 1), P(b, hb, -1, -1), P(a, ha, -1, -1), 0.8);
      if (this.J) return;
      q(P(b, hb, 1, 1), P(b, hb, 1, -1), P(b, hb, -1, -1), P(b, hb, -1, 1), 0.9);
      q(P(a, ha, 1, -1), P(a, ha, 1, 1), P(a, ha, -1, 1), P(a, ha, -1, -1), 0.9);
    }
    // Mode ringkas untuk bentuk jauh: bidang yang sisi pendeknya di bawah batas dan batang tipis dilewati, lingkaran bersudut lebih sedikit. J = [sisi pendek, uk, tingkat: 1 sedang, 2 jauh]
    ringkas(a = 0.2, b = 0.3, tk = 1) {
      if (!this.J) {
        const q = this.q,
          s3 = this.s3,
          bt = this.batang;
        this.q = (A, B, C, D, sel, o = {}) => {
          if (
            (o.uk ?? 9) < this.J[1] ||
            (Math.min(this.jarak(A, B), Math.max(this.jarak(A, D), this.jarak(B, C))) < this.J[0] && C !== D)
          )
            return;
          q.call(this, A, B, C, D, sel, o);
        };
        this.s3 = (A, B, C, sel, uv, o = {}) => {
          if ((o.uk ?? 9) >= this.J[1]) s3.call(this, A, B, C, sel, uv, { ...o, uk: o.uk ?? 9 });
        };
        this.batang = (p, q, t, w, sisi, uk = t * 4) => {
          if (t > this.J[0] && uk >= this.J[1]) bt.call(this, p, q, t, w, 4, uk);
        };
      }
      this.J = [a, b, tk];
      return this;
    }
    // Cakram menghadap z (s = 1 atau -1)
    cakram(x, y, z, r, n, t, s, o = {}) {
      if (this.J) n = this.J[2] > 1 ? (n > 8 ? 6 : 4) : n > 8 ? 9 : 5;
      for (let k = 1; k < n - 1; k++) {
        const p = j => [
          x + Math.cos((j / n) * 6.28318 + 0.3) * r,
          y + Math.sin((j / n) * 6.28318 + 0.3) * r,
          z,
        ];
        this.s3(
          p(0),
          p(s > 0 ? k : k + 1),
          p(s > 0 ? k + 1 : k),
          'px',
          [
            [0, 0],
            [1, 1],
            [0, 1],
          ],
          { t, n: [0, 0, s], uk: r, ...o },
        );
      }
    }
    s3(A, B, C, sel, uv, o = {}) {
      const n0 = this.i.length;
      this.q(A, B, C, C, sel, { ...o, uv: [...uv, uv[2]], n: o.n || silang(A, B, C) });
      this.i.length = n0 + 6;
      this.i.splice(n0 + 3, 3);
      this.k.pop();
      this.t--;
    }
    kotak(x, y, z, w, h, d, sel, o = {}) {
      // y = dasar; muka: dkn blk kan kir atas bwh
      const X = w / 2,
        Z = d / 2,
        a = y + h,
        f = o.muka || 'fbrlt';
      if (o.k === undefined && !this.alat && !jenis(sel) && 'fbrl'.split('').every(q => f.includes(q)))
        o = { ...o, k: 0.001, ot: { ...(o.atasSel ? { k: undefined } : {}), ...(o.ot || {}) } };
      const // .001 = kotak polos pejal, sisi baliknya boleh dibuang
        P = (i, j, k) => [x + i * X, j ? a : y, z + k * Z];
      if (f.includes('f')) this.q(P(-1, 1, 1), P(1, 1, 1), P(1, 0, 1), P(-1, 0, 1), sel, o);
      if (f.includes('b')) this.q(P(1, 1, -1), P(-1, 1, -1), P(-1, 0, -1), P(1, 0, -1), sel, o);
      if (f.includes('r')) this.q(P(1, 1, 1), P(1, 1, -1), P(1, 0, -1), P(1, 0, 1), sel, o);
      if (f.includes('l')) this.q(P(-1, 1, -1), P(-1, 1, 1), P(-1, 0, 1), P(-1, 0, -1), sel, o);
      if (f.includes('t'))
        this.q(P(-1, 1, -1), P(1, 1, -1), P(1, 1, 1), P(-1, 1, 1), o.atasSel || sel, {
          ...o,
          gelap: 1,
          ...(o.ot || {}),
        });
      if (f.includes('d')) this.q(P(-1, 0, 1), P(1, 0, 1), P(1, 0, -1), P(-1, 0, -1), sel, o);
    }
    // Batang tebal t dari a ke b. Titiknya di sumbu, ditebalkan di GPU: dari jauh tidak pernah lebih tipis dari satu titik layar, hanya memudar (tidak berkedip)
    batang(a, b, t, warna, sisi = 4, uk = t * 4) {
      const d = [0, 1, 2].map(i => b[i] - a[i]),
        l = Math.hypot(...d) || 1,
        D = d.map(x => x / l),
        up = Math.abs(D[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let s = kali(D, up);
      s = s.map(x => x / Math.hypot(...s));
      const u = kali(s, D),
        w = [t * 0.7071, 0],
        uv = [(SEL.px[0] + 12) / S, (SEL.px[1] + 12) / S];
      for (let k = 0; k < sisi; k++) {
        const g = j => {
            const q = ((j + 0.5) / sisi) * 6.28318;
            return [0, 1, 2].map(i => s[i] * Math.cos(q) + u[i] * Math.sin(q));
          },
          A = g(k),
          B = g(k + 1);
        if (this.padat) {
          const r = t * 0.7071,
            p = (q, n) => q.map((v, i) => v + n[i] * r);
          this.q(p(b, A), p(b, B), p(a, B), p(a, A), 'px', { t: warna, k: this.padat, nn: [A, B, B, A], uk });
          continue;
        }
        const I = [
          this.v(b, A, uv, w, warna, 0.5),
          this.v(b, B, uv, w, warna, 0.5),
          this.v(a, B, uv, w, warna, 0.5),
          this.v(a, A, uv, w, warna, 0.5),
        ];
        this.i.push(I[0], I[2], I[1], I[0], I[3], I[2]);
        this.k.push(uk, uk);
        this.t += 2;
      }
    }
    // Salin titik i0..i1 dari Geo lain (dipakai menanam kendaraan parkir). Titik bertanda k > .7 (bayangan) dilewati
    tempel(G, i0, i1, [x, y, z, r, , w = P1, sk = 1, kl]) {
      this.tempat(x, y, z, r, sk, sk, sk);
      const o = this.p.length / 3,
        no = [];
      for (let i = i0; i < i1; i++) {
        const k = G.c[i * 4 + 3],
          q = k < 0.1 ? w : k === 0.28 && w[3] ? w.slice(3) : P1,
          lx = G.p[i * 3],
          ly = G.p[i * 3 + 1],
          e = kl ? kl(lx, ly, k, G.c, i * 4) : P1;
        no.push(
          this.v(
            [G.p[i * 3], G.p[i * 3 + 1], G.p[i * 3 + 2]],
            [G.n[i * 3], G.n[i * 3 + 1], G.n[i * 3 + 2]],
            [G.u[i * 2], G.u[i * 2 + 1]],
            [lx + G.p[i * 3 + 2] * 0.6 + this.sd, ly],
            [G.c[i * 4] * q[0] * e[0], G.c[i * 4 + 1] * q[1] * e[1], G.c[i * 4 + 2] * q[2] * e[2]],
            k === KACA_K ? KACA_K : 0.3,
          ),
        );
      }
      for (let t = 0; t < G.i.length; t += 3) {
        const a = G.i[t];
        if (a >= i0 && a < i1 && G.c[a * 4 + 3] < 0.7) {
          this.i.push(o + a - i0, o + G.i[t + 1] - i0, o + G.i[t + 2] - i0);
          this.k.push(G.k[t / 3] * sk);
        }
      }
      this.tempat();
    }
    data() {
      return { p: this.p, n: this.n, c: this.c, u: this.u, w: this.w, i: this.i };
    }
    // Segitiga diurutkan dari yang besar ke kecil per tingkat; m._lod = jumlah indeks sampai tiap tingkat
    mesh(nama, scene, mana) {
      const g = mana ? this.sebagian(mana) : this,
        N = g.k.length;
      return Geo.jadi(g, N, nama, scene);
    }
    // Ambil sebagian segitiga (nomornya) ke Geo baru dengan titik yang dinomori ulang
    sebagian(mana) {
      const G = new Geo(),
        no = new Map();
      for (const t of mana) {
        for (let j = 0; j < 3; j++) {
          const a = this.i[t * 3 + j];
          let b = no.get(a);
          if (b === undefined) {
            no.set(a, (b = G.p.length / 3));
            for (let q = 0; q < 3; q++) {
              G.p.push(this.p[a * 3 + q]);
              G.n.push(this.n[a * 3 + q]);
            }
            for (let q = 0; q < 4; q++) G.c.push(this.c[a * 4 + q]);
            G.u.push(this.u[a * 2], this.u[a * 2 + 1]);
            G.w.push(this.w[a * 2], this.w[a * 2 + 1]);
          }
          G.i.push(b);
        }
        G.k.push(this.k[t]);
      }
      return G;
    }
    static jadi(g, N, nama, scene) {
      const m = new BABYLON.Mesh(nama, scene),
        d = new BABYLON.VertexData(),
        ix = new Uint32Array(N * 3),
        lod = [];
      let o = 0;
      for (let j = 0; j < TINGKAT.length; j++) {
        const a = TINGKAT[j],
          b = TINGKAT[j + 1] || -1;
        for (let t = 0; t < N; t++)
          if (g.k[t] <= a && g.k[t] > b) {
            ix[o++] = g.i[t * 3];
            ix[o++] = g.i[t * 3 + 1];
            ix[o++] = g.i[t * 3 + 2];
          }
        lod.push(o);
      }
      d.positions = new Float32Array(g.p);
      d.normals = new Float32Array(g.n);
      d.colors = new Float32Array(g.c);
      d.uvs = new Float32Array(g.u);
      d.uvs2 = new Float32Array(g.w);
      d.indices = ix;
      d.applyToMesh(m);
      m.hasVertexAlpha = false;
      m.isPickable = false;
      m._lod = lod;
      return m;
    }
  }
  const NOL = [532 / 2048, 1292 / 2048],
    kali = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    silang = (A, B, C) =>
      kali([C[0] - A[0], C[1] - A[1], C[2] - A[2]], [B[0] - A[0], B[1] - A[1], B[2] - A[2]]);
  // Ukuran tiap segitiga di layar: sisi pendek saja membuang badan mobil yang panjang tapi rendah, jadi dipakai yang lebih besar antara itu dan akar luasnya
  const luas2 = (p, a, b, c) => {
    const x = p[b] - p[a],
      y = p[b + 1] - p[a + 1],
      z = p[b + 2] - p[a + 2],
      u = p[c] - p[a],
      v = p[c + 1] - p[a + 1],
      w = p[c + 2] - p[a + 2],
      q = v * z - w * y,
      r = w * x - u * z,
      s = u * y - v * x;
    return Math.sqrt(q * q + r * r + s * s);
  };
  const ukuran = g =>
    g.k.map((k, t) => {
      const a = g.i[t * 3];
      return Math.abs(g.c[a * 4 + 3] - 0.5) < 0.04
        ? k
        : Math.max(k, 0.8 * Math.sqrt(luas2(g.p, a * 3, g.i[t * 3 + 1] * 3, g.i[t * 3 + 2] * 3)));
    });
  // Arah putar segitiga a..b disamakan menurut normalnya, supaya bahan pejal boleh membuang sisi balik di kartu grafis
  const searah = (g, t0 = 0, t1 = g.k.length) => {
    const { i: I, p, n, c } = g,
      P = new Float64Array(9);
    for (let t = t0; t < t1; t++) {
      let nx = 0,
        ny = 0,
        nz = 0;
      for (let j = 0; j < 3; j++) {
        const a = I[t * 3 + j],
          b = a * 3,
          r = Math.abs(c[a * 4 + 3] - 0.5) < 0.04 ? g.w[a * 2] : 0;
        P[j * 3] = p[b] + n[b] * r;
        P[j * 3 + 1] = p[b + 1] + n[b + 1] * r;
        P[j * 3 + 2] = p[b + 2] + n[b + 2] * r;
        nx += n[b];
        ny += n[b + 1];
        nz += n[b + 2];
      }
      const x = P[3] - P[0],
        y = P[4] - P[1],
        z = P[5] - P[2],
        u = P[6] - P[0],
        v = P[7] - P[1],
        w = P[8] - P[2];
      if ((v * z - w * y) * nx + (w * x - u * z) * ny + (u * y - v * x) * nz < 0) {
        const b = I[t * 3 + 1];
        I[t * 3 + 1] = I[t * 3 + 2];
        I[t * 3 + 2] = b;
      }
    }
    return g;
  };
  // Tempelan kendaraan (lampu, pelat nomor) ada yang normalnya menghadap ke dalam badan. Yang tertutup bidang lain di depannya tapi bebas di belakangnya diberi kembaran terbalik, supaya tetap tampak
  const rapikan = g => {
    searah(g);
    const N = g.k.length,
      kembar = [],
      F = new Float64Array(N * 12);
    for (const [i0, i1] of g.mulai) {
      let m = 0;
      const no = [];
      for (let t = 0; t < N; t++) {
        const a = g.i[t * 3];
        if (a < i0 || a >= i1 || g.c[a * 4 + 3] > 0.7) continue;
        const b = g.i[t * 3 + 1],
          c = g.i[t * 3 + 2],
          o = m++ * 12;
        no.push(t);
        for (let q = 0; q < 3; q++) {
          const A = g.p[a * 3 + q],
            B = g.p[b * 3 + q],
            C = g.p[c * 3 + q];
          F[o + q] = A;
          F[o + 3 + q] = B - A;
          F[o + 6 + q] = C - A;
          F[o + 9 + q] = g.n[a * 3 + q];
        }
      }
      const kena = (s, w, batas) => {
        const S = s * 12,
          dx = F[S + 9] * w,
          dy = F[S + 10] * w,
          dz = F[S + 11] * w,
          ox = F[S] + (F[S + 3] + F[S + 6]) / 3,
          oy = F[S + 1] + (F[S + 4] + F[S + 7]) / 3,
          oz = F[S + 2] + (F[S + 5] + F[S + 8]) / 3;
        for (let k = 0, o = 0; k < m; k++, o += 12) {
          if (k === s) continue;
          const ex = F[o + 3],
            ey = F[o + 4],
            ez = F[o + 5],
            fx = F[o + 6],
            fy = F[o + 7],
            fz = F[o + 8],
            hx = dy * fz - dz * fy,
            hy = dz * fx - dx * fz,
            hz = dx * fy - dy * fx,
            a = ex * hx + ey * hy + ez * hz;
          if (a < 1e-9 && a > -1e-9) continue;
          const sx = ox - F[o],
            sy = oy - F[o + 1],
            sz = oz - F[o + 2],
            u = (sx * hx + sy * hy + sz * hz) / a;
          if (u < 0 || u > 1) continue;
          const qx = sy * ez - sz * ey,
            qy = sz * ex - sx * ez,
            qz = sx * ey - sy * ex,
            v = (dx * qx + dy * qy + dz * qz) / a;
          if (v < 0 || u + v > 1) continue;
          const r = (fx * qx + fy * qy + fz * qz) / a;
          if (r > 1e-4 && r < batas) return true;
        }
        return false;
      };
      for (let s = 0; s < m; s++) if (kena(s, 1, 0.15) && !kena(s, -1, 0.4)) kembar.push(no[s]);
    }
    for (const t of kembar) {
      g.i.push(g.i[t * 3], g.i[t * 3 + 2], g.i[t * 3 + 1]);
      g.k.push(g.k[t]);
    }
    return g;
  };
  const campur = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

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
  // Bahan dinding satu rumah: k = kode di shader (lihat inti), t = warna. Tetap untuk tempat yang sama
  const CAT = [
      [0.93, 0.92, 0.88],
      [0.9, 0.86, 0.76],
      [0.84, 0.83, 0.79],
      [0.94, 0.84, 0.62],
      [0.56, 0.76, 0.74],
      [0.66, 0.78, 0.58],
      [0.92, 0.74, 0.64],
      [0.62, 0.74, 0.84],
      [0.95, 0.94, 0.9],
      [0.86, 0.82, 0.74],
      [0.8, 0.62, 0.5],
      [0.74, 0.72, 0.67],
    ],
    BAHAN = [
      CAT,
      [
        [0.57, 0.37, 0.29],
        [0.62, 0.43, 0.33],
        [0.52, 0.35, 0.28],
      ],
      [
        [0.5, 0.38, 0.27],
        [0.6, 0.49, 0.37],
        [0.42, 0.47, 0.43],
        [0.38, 0.31, 0.25],
        [0.36, 0.5, 0.54],
      ],
      [
        [0.6, 0.585, 0.54],
        [0.66, 0.645, 0.6],
        [0.53, 0.52, 0.49],
      ],
      [
        [0.68, 0.56, 0.37],
        [0.6, 0.5, 0.35],
      ],
    ],
    KUSEN = [
      [0.42, 0.27, 0.17],
      [0.86, 0.85, 0.8],
      [0.34, 0.24, 0.18],
      [0.3, 0.42, 0.36],
      [0.24, 0.36, 0.47],
      [0.55, 0.36, 0.2],
      [0.9, 0.89, 0.85],
    ];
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
      g.q(
        [x - X, y2, z + d],
        [x + X, y2, z + d],
        [x + X, y2 - 0.18, z + d],
        [x - X, y2 - 0.18, z + d],
        'px',
        { t: o.bibir || [0.8, 0.8, 0.78] },
      );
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
  // Pondasi beton yang turun ke bawah lantai, supaya bangunan tidak menggantung di tanah yang tidak rata
  const alas = (g, x0, x1, z0, z1, dalam = 3, y = 0) =>
    g.kotak((x0 + x1) / 2, y - dalam, (z0 + z1) / 2, x1 - x0, dalam, z1 - z0, 'px', {
      muka: 'fbrl',
      t: [0.6, 0.59, 0.55],
      gelap: 0.55,
    });
  // Titik pabrik pada bingkai denah pabrik: x = menjauhi viaduk rel ganda (ke arah tol), z = ke arah rel lama. [x, y, z, putar]
  const PABRIK = {
    balaiMerah: [21.35, 0, -35.6, 0, 1.07],
    balaiBiru: [49.4, 0, -57, 0, 1.12],
    silo: [101.9, 0, -12.6, 0, 1.04],
    gudangMiring: [141.2, 0, -20.6, 0.037, 1.17],
    gudangPetak: [182.9, 1, -24.7, 0.03, 1.15],
  };
  // Balai besar atap cokelat (25,4 x 71 m) + balai rendah di kanannya (17,4 m). Muka +z menghadap rel
  function balaiMerah(g = new Geo()) {
    const X0 = -21.35,
      A = X0 + 25.36,
      B = X0 + 42.71,
      m = (X0 + A) / 2,
      n = (A + B) / 2,
      z = 35.4,
      e = 12.76,
      r = 15.44,
      eb = 6.26,
      rb = 7.33,
      l = 0.35;
    const muka = (x0, x1, y0, y1, s, a) => {
      const M = (x0 + x1) / 2,
        V = 1 - y0 / y1;
      g.q([x0, y0, z], [x1, y0, z], [x1, 0, z], [x0, 0, z], s, { r: [a, V, 1 - a, 1] });
      g.s3([M, y1, z], [x1, y0, z], [x0, y0, z], s, [
        [0.5, 0.02],
        [1 - a, V],
        [a, V],
      ]);
    };
    alas(g, X0, B, -z, z);
    muka(X0, A, e, r, 'pd', 0.02);
    muka(A, B, eb, rb, 'pe1', 0.02);
    const blk = (x0, x1, y0, y1) => {
      g.q([x1, y0, -z], [x0, y0, -z], [x0, 0, -z], [x1, 0, -z], 'pw', {
        r: [0.05, 0.05, 0.95, 0.62],
        t: [0.85, 0.88, 0.92],
      });
      g.s3(
        [(x0 + x1) / 2, y1, -z],
        [x0, y0, -z],
        [x1, y0, -z],
        'pw',
        [
          [0.5, 0.05],
          [0.9, 0.2],
          [0.1, 0.2],
        ],
        { t: [0.85, 0.88, 0.92] },
      );
    };
    blk(X0, A, e, r);
    blk(A, B, eb, rb);
    g.q([m, r, z + l], [m, r, -z - l], [A + 0.5, e - 0.1, -z - l], [A + 0.5, e - 0.1, z + l], 'pa');
    g.q([m, r, -z - l], [m, r, z + l], [X0 - 0.5, e - 0.1, z + l], [X0 - 0.5, e - 0.1, -z - l], 'pal');
    g.q([n, rb, z + l], [n, rb, -z], [B + 0.5, eb - 0.08, -z], [B + 0.5, eb - 0.08, z + l], 'pb');
    g.q([n, rb, -z], [n, rb, z + l], [A, eb, z + l], [A, eb, -z], 'pbl');
    // sisi kanan atas balai besar: celah gelap di bawah atap lalu seng biru terang
    g.q([A, e - 0.2, z], [A, e - 0.2, -z], [A, e - 1.1, -z], [A, e - 1.1, z], 'px', {
      t: [0.13, 0.14, 0.17],
    });
    g.q([A, e - 1.1, z], [A, e - 1.1, -z], [A, eb, -z], [A, eb, z], 'bt', { gelap: 0.9 });
    g.q([X0, e, -z], [X0, e, z], [X0, 0, z], [X0, 0, -z], 'pd', {
      r: [0.55, 0.2, 0.95, 0.55],
      t: [0.9, 0.92, 0.95],
    });
    g.q([B, eb, z], [B, eb, -z], [B, 0, -z], [B, 0, z], 'bt', { t: [0.86, 0.9, 0.95], gelap: 0.8 });
    for (const [a, b, w] of [
      [z - 5, z - 13, [0.55, 0.5, 0.42]],
      [z - 17, z - 22, [0.16, 0.18, 0.22]],
    ])
      g.q([B + 0.12, 4.6, a], [B + 0.12, 4.6, b], [B + 0.12, 0, b], [B + 0.12, 0, a], 'px', { t: w });
    const br = [0.45, 0.33, 0.31];
    g.batang([X0 - 0.5, e - 0.12, z + l], [m, r, z + l], 0.22, br);
    g.batang([m, r, z + l], [A + 0.5, e - 0.12, z + l], 0.22, br);
    // gubuk terpal biru dan peti kemas putih di depan muka
    for (const [a, b, y0, y1, z0, z1, w] of [
      [-1.6, 2.4, 3.1, 2.5, 1, 4.6, [0.27, 0.5, 0.7]],
      [2.2, 5.8, 3, 2.45, 1, 5, [0.33, 0.56, 0.74]],
      [-2.2, 1.4, 2.5, 1.95, 4.2, 6.6, [0.52, 0.62, 0.68]],
      [1.2, 6, 2.4, 1.9, 4.6, 6.8, [0.25, 0.46, 0.66]],
    ])
      g.q([X0 + a, y0, z + z0], [X0 + b, y0, z + z0], [X0 + b, y1, z + z1], [X0 + a, y1, z + z1], 'z5', {
        t: w.map(v => v * 2.2),
      });
    g.kotak(X0 + 2, 0, z + 3.2, 5.6, 2.2, 3.4, 'px', { t: [0.3, 0.33, 0.36], muka: 'fbrl' });
    g.kotak(X0 + 24, 0, z + 1.9, 12.2, 2.6, 2.44, 'pk', { t: [1.02, 1, 0.96], atasSel: 'z4' });
    return g;
  }
  function balaiBiru(g = new Geo()) {
    const X = 6.72,
      Z = 14.7,
      e = 5.84,
      r = 6.75;
    alas(g, -X, X, -Z, Z);
    for (const s of [1, -1]) {
      g.q([-X * s, e, Z * s], [X * s, e, Z * s], [X * s, 0, Z * s], [-X * s, 0, Z * s], 'pw', {
        r: [0.02, 0.05, 0.5, 0.6],
        t: [0.95, 1, 1.05],
      });
      g.s3([0, r, Z * s], [X * s, e, Z * s], [-X * s, e, Z * s], 'pw', [
        [0.25, 0.15],
        [0.4, 0.22],
        [0.1, 0.22],
      ]);
    }
    g.q([X, e, Z], [X, e, -Z], [X, 0, -Z], [X, 0, Z], 'pw', {
      r: [0.02, 0.05, 0.98, 0.6],
      t: [0.75, 0.8, 0.85],
    });
    g.q([-X, e, -Z], [-X, e, Z], [-X, 0, Z], [-X, 0, -Z], 'pw', {
      r: [0.02, 0.05, 0.98, 0.6],
      t: [0.75, 0.8, 0.85],
    });
    g.q(
      [-X - 0.3, e, -Z - 0.3],
      [0, r + 0.04, -Z - 0.3],
      [0, r + 0.04, Z + 0.3],
      [-X - 0.3, e, Z + 0.3],
      'pc',
      { r: [0.03, 0.02, 0.39, 0.9] },
    );
    g.q(
      [0, r + 0.04, -Z - 0.3],
      [X + 0.3, e, -Z - 0.3],
      [X + 0.3, e, Z + 0.3],
      [0, r + 0.04, Z + 0.3],
      'pc',
      { r: [0.39, 0.02, 0.97, 0.9] },
    );
    return g;
  }
  // Lima silo semen, garis tengah 4,9 m, tinggi 25 m, di atas rangka baja; ban berjalan miring ke +x
  function silo(g = new Geo(), sisi = 14) {
    const T = [
        [-9.1, 0.75],
        [-4.3, 2.7],
        [0.94, 2.5],
        [5.9, -0.75],
        [8.4, -5.5],
      ],
      r = 2.6,
      y0 = 10.1,
      y1 = 25;
    for (const [x, z] of T) {
      for (let k = 0; k < sisi; k++) {
        const a = (k / sisi) * 6.28318,
          b = ((k + 1) / sisi) * 6.28318,
          ca = Math.cos(a),
          sa = Math.sin(a),
          cb = Math.cos(b),
          sb = Math.sin(b),
          P = (c, s, R, y) => [x + c * R, y, z + s * R],
          u = t => Math.abs((((t / sisi) * 2) % 2) - 1),
          N = (R, y) => [ca + cb, 0, sa + sb];
        g.q(P(cb, sb, r, y1), P(ca, sa, r, y1), P(ca, sa, r, y0), P(cb, sb, r, y0), 'si', {
          mx: [(k + 1) * 1.167, k * 1.167],
          uv: [
            [0.08 + 0.66 * u(k + 1), 0],
            [0.08 + 0.66 * u(k), 0],
            [0.08 + 0.66 * u(k), 1],
            [0.08 + 0.66 * u(k + 1), 1],
          ],
          t: [1.08, 1.07, 1.04],
          nn: [
            [cb, 0, sb],
            [ca, 0, sa],
            [ca, 0, sa],
            [cb, 0, sb],
          ],
        });
        g.q(P(cb, sb, r, y0), P(ca, sa, r, y0), P(ca, sa, 0.7, y0 - 2.2), P(cb, sb, 0.7, y0 - 2.2), 'px', {
          t: [0.5, 0.5, 0.48],
          gelap: 0.6,
        });
        g.s3(
          [x, y1 + 0.75, z],
          P(ca, sa, r, y1),
          P(cb, sb, r, y1),
          'px',
          [
            [0, 0],
            [1, 1],
            [0, 1],
          ],
          { t: [0.8, 0.8, 0.76] },
        );
        for (const y of [0.55, 1.05])
          g.batang(P(ca, sa, r, y1 + y), P(cb, sb, r, y1 + y), 0.07, PUTIH, 3, 0.9);
        g.batang([x + ca * r, y1, z + sa * r], [x + ca * r, y1 + 1.05, z + sa * r], 0.06, PUTIH, 3, 0.6);
      }
      g.kotak(x, y1 + 0.5, z, 1, 0.8, 1, 'px', { muka: 'fbrlt', t: [0.95, 0.95, 0.92] });
      const k = 1.72;
      for (const [i, j] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ])
        g.batang([x + i * k, 0, z + j * k], [x + i * k, y0 + 0.3, z + j * k], 0.36, [0.3, 0.3, 0.3]);
      for (const [a, b, h, w] of [
        [1.1, 1.3, 2.4, [0.3, 0.28, 0.26]],
        [-1.2, -0.6, 1.6, [0.42, 0.38, 0.33]],
        [0.2, -1.5, 3.2, [0.24, 0.25, 0.27]],
      ])
        g.kotak(x + a, 0, z + b, 1.3, h, 1.1, 'px', { t: w, gelap: 0.6 });
      alas(g, x - 2.1, x + 2.1, z - 2.1, z + 2.1, 2.5, 0.06);
      for (const [a, b] of [
        [
          [1, 1],
          [-1, 1],
        ],
        [
          [1, 1],
          [1, -1],
        ],
        [
          [-1, -1],
          [-1, 1],
        ],
        [
          [-1, -1],
          [1, -1],
        ],
      ]) {
        for (const [p, q] of [
          [0.2, 5],
          [5, 0.2],
        ])
          g.batang([x + a[0] * k, p, z + a[1] * k], [x + b[0] * k, q, z + b[1] * k], 0.14, BAJA, 3);
        g.batang([x + a[0] * k, 5, z + a[1] * k], [x + b[0] * k, 5, z + b[1] * k], 0.2, BAJA, 3);
      }
      g.batang([x + 1.9, 0.2, z + 1.8], [x + 1.9, y1 + 1, z + 1.8], 0.16, PUTIH, 3);
    }
    g.kotak(4, 3.4, -1.5, 8, 4.4, 5, 'pd', { r: [0.1, 0.3, 0.4, 0.5], t: [0.5, 0.56, 0.62], muka: 'fbrlt' });
    g.kotak(-3.6, 5.2, -4.6, 7, 7.6, 4.4, 'px', { t: [0.86, 0.86, 0.83], gelap: 0.85 });
    for (const s of [-1, 1])
      for (const q of [-1, 1])
        g.batang([-3.6 + s * 3.2, 0, -4.6 + q * 2], [-3.6 + s * 3.2, 5.3, -4.6 + q * 2], 0.25, BAJA);
    for (let k = 0; k < 9; k++) {
      const f = t => [11 + t * 19, 11.5 - t * 9.6, -3 + t * 2.6];
      g.batang(f(k / 9), f((k + 1) / 9), 1, k % 3 === 1 ? [0.68, 0.5, 0.47] : [0.8, 0.78, 0.74], 6);
    }
    g.batang([11, 10.4, -3], [30, 0.9, -0.4], 0.5, BAJA);
    for (const t of [0.3, 0.62])
      g.batang([11 + t * 19, 0, -3 + t * 2.6], [11 + t * 19, 10.6 - t * 9.6, -3 + t * 2.6], 0.28, BAJA);
    return g;
  }
  // Dua gudang atap miring biru di samping silo (panjang sepanjang z)
  function gudangMiring(g = new Geo()) {
    const w = (x0, x1, h0, h1, z0, z1, s, L) => {
      alas(g, x0, x1, z0, z1);
      const d = { r: [0.05, 0.1, 0.95, 0.62], t: [1, 1, 1] };
      g.q([x0, h0, z1], [x1, h1, z1], [x1, 0, z1], [x0, 0, z1], 'pw', d);
      g.q([x1, h1, z0], [x0, h0, z0], [x0, 0, z0], [x1, 0, z0], 'pw', d);
      g.q([x0, h0, z0], [x0, h0, z1], [x0, 0, z1], [x0, 0, z0], 'pw', { ...d, t: [0.85, 0.9, 0.95] });
      g.q([x1, h1, z1], [x1, h1, z0], [x1, 0, z0], [x1, 0, z1], 'pw', d);
      g.q(
        [x1 + 0.2, h1 + 0.12, z0 - 0.4],
        [x1 + 0.2, h1 + 0.12, z1 + 0.4],
        [x0 - 0.3, h0 + 0.02, z1 + 0.4],
        [x0 - 0.3, h0 + 0.02, z0 - 0.4],
        'px',
        { t: s === 'pe' ? [0.6, 0.75, 0.86] : [0.66, 0.78, 0.87], k: 0.9 },
      );
    };
    w(-1.3, 5.3, 6.11, 7.3, -27, 21.8, 'pe');
    w(-11.8, -1.34, 4.2, 6.05, -11.5, 21.8, 'pf');
    return g;
  }
  // Gudang besar atap biru lima petak (bubungan sepanjang x). Sisi -x terbuka, +x menghadap tol, +z menghadap rel
  function gudangPetak(g = new Geo(), n = 5) {
    const L = 45.4,
      b = 17.86,
      X = L / 2,
      Z = (n * b) / 2,
      e = 7.7,
      r = 8.95,
      a = -1.3;
    for (let k = 0; k < n; k++) {
      const z1 = Z - k * b,
        z0 = z1 - b,
        m = (z0 + z1) / 2;
      g.q(
        [-X - 0.4, r, m],
        [X + 0.2, r, m],
        [X + 0.2, e, z1 + (k ? 0 : 0.3)],
        [-X - 0.4, e, z1 + (k ? 0 : 0.3)],
        'px',
        { t: ATAPB, k: 0.9 },
      );
      g.q([X + 0.2, r, m], [-X - 0.4, r, m], [-X - 0.4, e, z0], [X + 0.2, e, z0], 'px', {
        t: ATAPB.map(v => v * 0.97),
        k: 0.9,
      });
      const V = 0.134;
      g.q([X, e, z1], [X, e, z0], [X, a, z0], [X, a, z1], 'pt', { r: [0.01, V, 0.99, 0.97] });
      g.s3([X, r, m], [X, e, z0], [X, e, z1], 'pt', [
        [0.5, 0.02],
        [0.99, V],
        [0.01, V],
      ]);
      if (k) g.kotak(-X, a, z1, 0.3, e - a, 0.3, 'px', { muka: 'lf', t: BAJA });
      g.batang([-X - 0.4, e, z1], [-X - 0.4, r, m], 0.3, [0.5, 0.52, 0.55]);
      g.batang([-X - 0.4, r, m], [-X - 0.4, e, z0], 0.3, [0.5, 0.52, 0.55]);
      g.q([-9, e - 0.05, z0], [-9, e - 0.05, z1], [-9, a, z1], [-9, a, z0], 'px', {
        t: [0.1, 0.105, 0.11],
        gelap: 1.6,
      });
      for (const [q, dx, w, h, l, sl, w3] of [
        [0.22, 0, 6.4, 2.2, 2.6, 'ro', 1.1],
        [0.5, 1.6, 4, 2.9, 2.4, 'kt', 0.75],
        [0.78, -0.6, 7.2, 1.7, 2.6, 'be', 0.8],
      ])
        g.kotak(-X + 6 + dx, a, z0 + q * b, w, h, l, sl, { t: [w3, w3, w3], muka: 'fblt', gelap: 0.6 });
    }
    g.q([-X - 0.2, a + 0.42, -Z], [-9, a + 0.42, -Z], [-9, a + 0.42, Z], [-X - 0.2, a + 0.42, Z], 'px', {
      t: [0.33, 0.32, 0.3],
      n: [0, 1, 0],
    });
    alas(g, -X, X, -Z, Z, 3, a);
    g.q([-X, e, Z], [X, e, Z], [X, a, Z], [-X, a, Z], 'pw');
    g.q([X, e, -Z], [-X, e, -Z], [-X, a, -Z], [X, a, -Z], 'pw', { t: [0.9, 0.9, 0.9] });
    return g;
  }
  // Barak kantor bertingkat di belakang halaman: [x, z, putar, panjang, tingkat]
  const KANTOR = [
    [120, -82, 0, 49, 2],
    [75, -156, 0, 23, 1],
    [112, -153, 0, 25, 2],
    [152, -128, 1.35, 30, 2],
  ];
  // Kantor, gudang panjang, pondok putih di atas peti kemas, tandon merah, dan pagar: letak dari kamera 0345_4
  function kantorPabrik(g, pos = [0, 0, 0, 0]) {
    const di = (x, z, r, f) => {
        gabungTempat(g, pos, [x, 0, z, r]);
        f();
      },
      P = { t: [0.93, 0.93, 0.9], sisi: 'px', atap: 'bk', atap2: 'bk', lis: 0, akar: -3 };
    di(25, -116.6, 0, () => {
      badan(g, 0, 0, 16, 6.4, 2.9, { ...P, muka: 'f19' });
      pelana(g, 0, 0, 16, 6.4, 2.9, 4.3, P);
    });
    di(38.4, -108, 0, () => {
      badan(g, 0, 0, 8, 16, 5, { ...P, muka: 'f9' });
      pelanaZ(g, 0, 0, 8, 16, 5, 6.6, P);
    });
    di(10, -118, 0.1, () => {
      badan(g, 0, 0, 10, 6, 2.6, { ...P, muka: 'f9' });
      pelana(g, 0, 0, 10, 6, 2.6, 3.6, { ...P, atap: 'z5', atap2: 'z5' });
    });
    di(87, -79.4, -0.12, () => {
      badan(g, 0, 0, 15.6, 8, 3.4, { ...P, sisi: 'dv' });
      g.q([-8.2, 4.1, -4.5], [8.2, 4.1, -4.5], [8.2, 3.5, 4.6], [-8.2, 3.5, 4.6], 'z8', {
        t: [0.98, 0.98, 0.98],
      });
    });
    di(75.2, -69.2, 0, () => {
      g.kotak(0, -0.2, 0, 13.6, 2.7, 2.5, 'pk', { t: [0.5, 0.68, 0.6] });
      g.kotak(-0.4, 2.5, 0, 6.8, 2.5, 2.5, 'px', { t: [0.86, 0.87, 0.85], gelap: 0.85 });
      g.kotak(0.8, 3.4, 1.28, 1.5, 1.1, 0.1, 'px', { t: [0.25, 0.33, 0.32], muka: 'f' });
      toren(g, 5, 2.5, 0);
    });
    di(165, -126, 0, () => {
      for (const a of [-1.1, 1.1]) for (const b of [-1.1, 1.1]) g.batang([a, -2, b], [a, 6.2, b], 0.2, BAJA);
      g.kotak(0, 6.1, 0, 2.8, 0.16, 2.8, 'px', { t: [0.5, 0.48, 0.45] });
      g.tempat(...tengah(g), pos[3] || 0, 1.9, 1.5, 1.9);
      toren(g, 0, 6.26 / 1.5, 0);
    });
    di(175, -121, 0.1, () => {
      badan(g, 0, 0, 15, 6, 2.4, { ...P, sisi: 'dv' });
      pelana(g, 0, 0, 15, 6, 2.4, 3.3, { ...P, atap: 'z1', atap2: 'z0' });
    });
    di(148.6, -74.6, 0, () => {
      badan(g, 0, 0, 5.4, 4, 2.7, { ...P, t: [0.84, 0.87, 0.9], muka: 'f16' });
      pelana(g, 0, 0, 5.4, 4, 2.7, 3.5, { ...P, atap: 'z7', atap2: 'z7', os: 0.2, ob: 0.3 });
    });
    di(0, 0, 0, () => {
      tembok(
        g,
        [
          [45.9, -112.3],
          [52.7, -137.2],
        ],
        2,
        -2,
        0.2,
      );
      tembok(
        g,
        [
          [24, 13.6],
          [70, 14.2],
          [118, 14.6],
          [166, 14.2],
        ],
        1.1,
        -3,
        0.16,
        [1.05, 1.04, 1],
      );
    });
    g.tempat();
  }
  const tengah = g => [g.m[4], g.m[5], g.m[6]];
  // Seluruh pabrik pada bingkai denahnya; titik 0 = pojok kiri-depan balai besar (sisi rel, sisi viaduk)
  function pabrik(g = new Geo(), pos = [0, 0, 0, 0]) {
    const F = { balaiMerah, balaiBiru, silo, gudangMiring, gudangPetak };
    for (const k in PABRIK) {
      gabungTempat(g, pos, PABRIK[k]);
      F[k](g);
    }
    for (const [x, z, r, L, n] of KANTOR) {
      gabungTempat(g, pos, [x, 0, z, r]);
      barak(g, L, n);
    }
    kantorPabrik(g, pos);
    g.tempat();
    return g;
  }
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
              q =
                0.05 + 0.035 * Math.sin(u * 15.7 + 1) + 0.022 * Math.sin(i * 2.4) + 0.018 * Math.sin(i * 5.1);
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
  // Pelataran beton dua tingkat di depan rumahBesar (titik 0 yang sama), foto tanah asli + tembok keliling
  const ATAS = [
      [-10.3, 0.1],
      [10, 0.1],
      [11.7, 3.5],
      [10, 8.5],
      [1.4, 21.8],
      [-8.6, 19.6],
    ],
    BAWAH = [
      [18.5, 1.8],
      [23, 3.6],
      [29, 9.6],
      [27, 15.5],
      [23, 26.8],
      [20, 29.2],
      [7, 32.7],
      [1.8, 30.8],
      [0.9, 23.8],
      [1.6, 21.6],
      [10.2, 8.4],
      [12, 5],
    ];
  function tembok(g, L, a, b, tb = 0.3, t = [1.22, 1.21, 1.16]) {
    if (g.tanah) {
      const m = g.m,
        h = a - b > 2.6 ? 1.5 : Math.max(0.5, Math.min(2, a > 0.3 ? a : a - b - 1));
      L = L.flatMap((p, i) => {
        const q = L[i + 1];
        if (!q) return [p];
        const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3.5);
        return [...Array(n)].map((_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
      });
      const y = L.map(([x, z]) => g.tanahAsli(m[0] * x + m[1] * z + m[4], m[2] * x + m[3] * z + m[6]) - m[5]);
      for (const [i, j] of [
        [0, 1],
        [L.length - 1, L.length - 2],
      ]) {
        const [x, z] = L[i],
          [p, q] = L[j],
          d = Math.hypot(p - x, q - z),
          k = i ? -tb / d : tb / d,
          a = (q - z) * k,
          b = (x - p) * k;
        g.q([x, y[i] + h, z], [x + a, y[i] + h, z + b], [x + a, y[i] - 1, z + b], [x, y[i] - 1, z], 'px', {
          t: [0.62, 0.61, 0.57],
          n: [x - p, 0, z - q],
        });
      } // tutup kedua ujung
      for (let i = 0; i < L.length - 1; i++) {
        const [x0, z0] = L[i],
          [x1, z1] = L[i + 1],
          d = Math.hypot(x1 - x0, z1 - z0),
          nx = ((z1 - z0) / d) * tb,
          nz = ((x0 - x1) / d) * tb,
          A = y[i],
          B = y[i + 1],
          f = [(i % 4) / 4, 0.06, ((i % 4) + 1) / 4, 0.6];
        g.q([x0, A + h, z0], [x1, B + h, z1], [x1, B - 1, z1], [x0, A - 1, z0], 'tk', {
          t,
          gelap: 0.7,
          r: f,
        });
        g.q([x0 + nx, A + h, z0 + nz], [x1 + nx, B + h, z1 + nz], [x1, B + h, z1], [x0, A + h, z0], 'px', {
          t: [0.8, 0.79, 0.74],
          n: [0, 1, 0],
        });
        g.q(
          [x1 + nx, B + h, z1 + nz],
          [x0 + nx, A + h, z0 + nz],
          [x0 + nx, A - 1, z0 + nz],
          [x1 + nx, B - 1, z1 + nz],
          'tk',
          { t: t.map(v => v * 0.84), gelap: 0.7, r: f },
        );
      }
      return;
    }
    for (let i = 0; i < L.length - 1; i++) {
      const [x0, z0] = L[i],
        [x1, z1] = L[i + 1],
        d = Math.hypot(x1 - x0, z1 - z0),
        nx = ((z1 - z0) / d) * tb,
        nz = ((x0 - x1) / d) * tb;
      g.q([x0, a, z0], [x1, a, z1], [x1, b, z1], [x0, b, z0], 'tk', { t, gelap: 0.7, r: [0, 0.06, 1, 0.6] });
      g.q([x0 + nx, a, z0 + nz], [x1 + nx, a, z1 + nz], [x1, a, z1], [x0, a, z0], 'px', {
        t: [0.86, 0.85, 0.8],
        n: [0, 1, 0],
      });
      g.q([x1 + nx, a, z1 + nz], [x0 + nx, a, z0 + nz], [x0 + nx, b, z0 + nz], [x1 + nx, b, z1 + nz], 'tk', {
        t: [0.8, 0.8, 0.78],
        gelap: 0.7,
        r: [0, 0.06, 1, 0.6],
      });
    }
  }
  function pelataran(g = new Geo()) {
    const kipas = (P, y, sel, [x0, x1, z0, z1]) => {
      const U = p => [(p[0] - x0) / (x1 - x0), (p[1] - z0) / (z1 - z0)],
        T = p => [p[0], y, p[1]],
        c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
      P.forEach((p, i) => {
        const q = P[(i + 1) % P.length];
        g.s3(T(c), T(q), T(p), sel, [U(c), U(q), U(p)], { n: [0, 1, 0] });
      });
    };
    if (g.tanah) {
      // di atas tanah paket: dua lantai beton rata setinggi titik tanah tertinggi, tepinya tembok penahan
      const T0 = (x, z) => {
          const m = g.m;
          return g.tanahAsli(m[0] * x + m[1] * z + m[4], m[2] * x + m[3] * z + m[6]) - m[5];
        },
        tepiT = (P, sel, B, pagar) => {
          const r = P.flatMap((p, i) => {
              const q = P[(i + 1) % P.length];
              return [0, 0.25, 0.5, 0.75].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
            }),
            c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]),
            H = [...r, ...r.map(p => [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2]), c].map(([x, z]) => T0(x, z)),
            y = Math.max(...H) + 0.07;
          kipas(P, y, sel, B);
          for (let i = 0; i < r.length; i++) {
            const a = r[i],
              b = r[(i + 1) % r.length],
              e = pagar(i >> 2) ? 0.75 : 0.02,
              u = (i % 4) * 0.25;
            g.q(
              [b[0], y + e, b[1]],
              [a[0], y + e, a[1]],
              [a[0], Math.min(y, T0(...a)) - 1, a[1]],
              [b[0], Math.min(y, T0(...b)) - 1, b[1]],
              'tk',
              { t: [1.24, 1.22, 1.16], gelap: 0.72, r: [u, 0.04, u + 0.25, 0.6] },
            );
            if (e > 0.1) {
              const q = p => [p[0] + (c[0] - p[0]) * 0.018, p[1] + (c[1] - p[1]) * 0.018],
                A = q(a),
                C = q(b);
              g.q([a[0], y + e, a[1]], [b[0], y + e, b[1]], [C[0], y + e, C[1]], [A[0], y + e, A[1]], 'px', {
                t: [0.8, 0.79, 0.74],
                n: [0, 1, 0],
              });
              g.q([A[0], y + e, A[1]], [C[0], y + e, C[1]], [C[0], y, C[1]], [A[0], y, A[1]], 'px', {
                t: [0.7, 0.69, 0.64],
              });
            }
          }
        };
      g.yPelataran = [ATAS, BAWAH].map(P => {
        const r = P.flatMap((p, i) => {
            const q = P[(i + 1) % P.length];
            return [0, 0.25, 0.5, 0.75].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
          }),
          c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
        return (
          Math.max(
            ...[...r, ...r.map(p => [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2]), c].map(([x, z]) => T0(x, z)),
          ) +
          0.07 +
          g.m[5]
        );
      });
      const t0 = g.k.length;
      tepiT(ATAS, 'ha', [-11, 12.5, -0.5, 22.5], i => i === 5);
      tepiT(BAWAH, 'hb', [0.5, 30, 1, 34], i => i > 3 && i < 8);
      (g.tanpaBayang ||= []).push([t0, g.k.length]);
      tembok(
        g,
        [
          [25, 26.6],
          [40, 20],
          [53, 16.4],
        ],
        -0.2,
        -3.6,
      );
      return g;
    }
    if (!g.tanah) {
      kipas(ATAS, 0, 'ha', [-11, 12.5, -0.5, 22.5]);
      kipas(BAWAH, -0.7, 'hb', [0.5, 30, 1, 34]);
    }
    tembok(
      g,
      [
        [11.7, 3.5],
        [10, 8.5],
        [1.4, 21.8],
      ],
      0.12,
      -1,
      0.25,
      [1, 0.99, 0.94],
    );
    tembok(
      g,
      [
        [-8.6, 19.6],
        [-10.3, 0.1],
      ],
      0.7,
      -2.4,
      0.2,
      [1, 0.99, 0.94],
    );
    tembok(
      g,
      [
        [1, 23],
        [1.8, 30.8],
        [7, 32.7],
        [20, 29.2],
        [25, 26.6],
        [40, 20],
        [53, 16.4],
      ],
      -0.2,
      -3.6,
    );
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
  // Seluruh gugus rumah besar pada denah hasil ukur; titik 0 = tengah dinding depan. Hasil: daftar kendaraan terparkir [x, y, z, putar, jenis, warna, skala]
  const RUMAH = [
      ['rumahBesar', 0, 0, 0, 0],
      ['pelataran', 0, 0, 0, 0],
      ['pondok', -5.6, -1.3, 20.8, 0.05],
      ['warungSeng', 14.6, -2.8, 34.2, -0.06],
      ['gudangAbu', -18.4, 0, -14.4, 0.04],
      ['kiosHijau', 43.8, 0, -6.6, 0.03],
    ],
    BARAK = [
      [55.2, 0, 2.5, 1.4, 25.6, 1],
      [50.6, -1.2, 22.4, 1.1, 9, 1],
      [93.6, 0, 13.8, 1.43, 36, 2],
      [107.6, 0, 4.4, 1.41, 35, 2],
    ];
  const PARKIR = [
    [28.8, 0, -0.4, 1.15, 4, [0.38, 0.55, 0.66], 0.8],
    [36, 0, 9.2, 1.22, 7, [0.7, 0.38, 0.17], 0.95],
    [40.9, 0, 10.6, 1.21, 7, [0.7, 0.38, 0.17], 1.04],
    [42, 0, -2.2, 0.05, 0, [0.95, 0.95, 0.95], 1],
    [43.5, 0, 2, -0.12, 0, [0.68, 0.7, 0.72], 1],
    [47, 0, 9.2, 0.5, 0, [0.95, 0.95, 0.94], 1],
  ];
  function gugusRumah(g = new Geo(), pos = [0, 0, 0, 0]) {
    const F = { rumahBesar, pelataran, pondok, warungSeng, gudangAbu, kiosHijau },
      [X, Y, Z, R = 0] = pos,
      c = Math.cos(R),
      s = Math.sin(R);
    for (const [k, x, y, z, r] of RUMAH) {
      gabungTempat(g, pos, [x, y, z, r]);
      F[k](g);
    }
    for (const [x, y, z, r, L, n] of BARAK) {
      gabungTempat(g, pos, [x, y, z, r]);
      barak(g, L, n);
    }
    atapAbu(g, [X + c * -17.6 - s * 14, Y, Z + s * -17.6 + c * 14, R + 0.1]);
    g.tempat();
    return PARKIR.map(([x, y, z, r, j, w, k]) => {
      const a = X + c * x - s * z,
        b = Z + s * x + c * z;
      return [a, g.tanahAsli ? g.tanahAsli(a, b) : Y + y, b, R + r, j, w, k];
    });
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
  const gudangAbu = (g = new Geo()) => {
    const o = { t: P1, sisi: 'dv', muka: 'dv', akar: -1, atap: 'z5', atap2: 'z5', lis: [0.5, 0.5, 0.5] };
    badan(g, 0, 0, 11.6, 9.4, 3, o);
    pelana(g, 0, 0, 11.6, 9.4, 3, 4.9, { ...o, ob: 0.5 });
    return g;
  };
  // Barak dua lantai atap seng cokelat, muka panel biru putih. panjang bebas, kelipatan 11 m
  function barak(g = new Geo(), panjang = 44, tingkat = 2) {
    const Z = 3.6,
      X = panjang / 2;
    alas(g, -X, X, -Z, Z);
    const h = tingkat > 1 ? 5.4 : 2.9,
      n = Math.max(1, Math.round(panjang / 11));
    for (const s of [1, -1])
      for (let k = 0; k < n; k++) {
        const a = (-X + (k * panjang) / n) * s,
          b = (-X + ((k + 1) * panjang) / n) * s;
        g.q([a, h, Z * s], [b, h, Z * s], [b, 0, Z * s], [a, 0, Z * s], 'bd', {
          r: tingkat > 1 ? [0, 0.08, 1, 1] : [0, 0.5, 1, 1],
        });
        const l = panjang / n,
          kus = [0.44, 0.48, 0.55];
        for (let q = 0; q < tingkat; q++) {
          const y = q * 2.93;
          for (const u of [0.0863, 0.418, 0.586, 0.919])
            g.buka(a, Z * s, b, Z * s, u * l, y + 1.19, 0.112 * l, 0.95, 1, kus);
          for (const u of [0.2466, 0.746])
            g.buka(a, Z * s, b, Z * s, u * l, y + 0.27, 0.083 * l, 2.24, 3, [0.33, 0.39, 0.47]);
        }
      }
    const o = { t: [0.86, 0.92, 0.98], sisi: 'dp', atap: 'bk', atap2: 'bk', lis: 0 };
    for (const s of [1, -1])
      for (let k = 0; k < tingkat; k++) {
        const y = (h * (k + 1)) / tingkat,
          b = (h * k) / tingkat;
        g.q([X * s, y, Z * s], [X * s, y, -Z * s], [X * s, b, -Z * s], [X * s, b, Z * s], 'dp', {
          t: o.t,
          gelap: k ? 0.96 : 0.86,
          r: [0, 0.03, 1, 0.53],
        });
      }
    pelana(g, 0, 0, panjang, Z * 2, h, h + 1.5, { ...o, ob: 0.9 });
    return g;
  }
  // ---------- jalan tol layang ----------
  // jalur = [[x, z, y?], ...] garis pembatas tengah. tinggi = angka atau fungsi(jarak, x, z) permukaan aspal; tanpa tinggi memakai y tiap titik. tanah(x,z) = tinggi tanah
  // Sisi "dekat" (12,7 m, dua lajur + bahu) = sebelah KANAN arah jalur; sisi "jauh" (16 m, tiga lajur + bahu) = kiri. o.balik menukar.
  function sampel(jalur, langkah) {
    const P = jalur.map(p => [p[0], p[1], p[2] ?? 0]),
      C = (a, b, c, d, t) =>
        0.5 *
        (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t),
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
  // Sumbu tol [x, z, y muka aspal] pada bingkai pabrik, hasil ukur dua kamera (0345_8 dan 0347_147), makin tinggi ke arah z positif. Lebar sempit di sisi sawah
  const TOL = {
    jalur: [
      [209.7, -460, 0.1],
      [226.4, -360, 2],
      [239.8, -280, 3.2],
      [245.4, -210, 4],
      [250.1, -150, 4.6],
      [256.9, -100, 5],
      [265.2, -55, 6.1],
      [273.8, -15, 7.2],
      [283.5, 20, 8.2],
      [290.2, 50, 9.7],
      [298, 80, 11.3],
      [304.8, 105, 12.5],
      [312.4, 130, 13.7],
      [324.7, 165, 15.3],
      [339.2, 205, 17],
      [355.6, 250, 19.2],
      [373.8, 300, 21.4],
    ],
    pagar: [[470, 610]],
  };
  // Rel lama [x, y, z] pada bingkai pabrik (dua kamera berimpit < 1 m untuk x -80..190; tiga titik terakhir dari bingkai rumah, kira-kira). Sawah besar di sisi dalam lengkung (z lebih besar)
  const REL = [
    [251.5, 1, 69.4],
    [224.6, 1.5, 64.1],
    [189, 2.2, 56.4],
    [142.3, 3.2, 47.9],
    [116.2, 3.7, 44.4],
    [87.8, 4.2, 41.7],
    [60.6, 4.8, 43.4],
    [29.4, 5.4, 49.3],
    [-2.5, 6, 58.3],
    [-29.8, 6.6, 69.3],
    [-55.2, 7.1, 82.1],
    [-79.5, 7.6, 96.5],
    [-98, 8, 114],
    [-113, 8.3, 135],
    [-126, 8.6, 165],
    [-138, 8.9, 197],
    [-149, 9.2, 230],
  ];
  const RUMAH_DI_PABRIK = [-175.4, 11.3, 191.2, -1.77]; // titik 0 gugusRumah pada bingkai pabrik, dari dua kamera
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
    for (let i = 0; i < Q.length; i += potong) {
      const q = Q[i];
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
      if (rangka || jauh < 2)
        B(x - 3.4, 0.62, 0, 5.6, 0.35, 1, [0.16, 0.16, 0.17], { k: tetap, muka: 'fbrl' });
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
                q =>
                  q * (jauh ? 0.97 : (Math.round(u * nu) & 1 ? 0.9 : 1.05) * (v < 0.1 || v > 0.9 ? 0.8 : 1)),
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
                  : kode(e > 0 ? 3 : 4, q, (X, Y, Z) => [
                      Math.sign(Z) * (Math.abs(Z) > 1.1 ? 1.34 : 1.04),
                      Y,
                    ]);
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
              p = (q, e, m) => [
                x + e,
                y + Math.sin((q / 14) * 6.28318) * m,
                Math.cos((q / 14) * 6.28318) * m,
              ];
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
  // Tanam kendaraan parkir ke geometri diam. daftar: [x, y, z, putar, jenis, [r,g,b], skala?]
  // jauh = 1 dan 2 memakai bentuk sederhananya. g.tanamnya = [segitiga awal, akhir] tiap kendaraan
  const CONTOH = [],
    contoh = j => (CONTOH[j] ||= j ? searah(kendaraan(new Geo(), j)) : rapikan(kendaraan()));
  function tanam(g, daftar, jauh = 0) {
    const G = contoh(jauh);
    g.tanamnya = [];
    for (const q of daftar) {
      const a = g.k.length;
      g.tempel(G, ...G.mulai[q[4]], q);
      if (!jauh) {
        g.tempat(q[0], q[1], q[2], q[3], q[6] || 1, q[6] || 1, q[6] || 1);
        for (const [j, x, r, z] of G.tapak)
          if (j === q[4])
            for (const s of [1, -1])
              for (let k = 0; k < 11; k++) {
                const a = S => (S / 11) * 6.28318 + 0.3;
                if (Math.sin(a(k + 0.5)) < 0.6) continue;
                const p = (j, e) => [x + Math.cos(a(j)) * r, r + Math.sin(a(j)) * r, s * (z - e * 0.56)],
                  A = p(k + 1, 0),
                  B = p(k, 0),
                  C = p(k, 1),
                  D = p(k + 1, 1);
                g.tabrak(A, B, C, A, C, D);
              }
        g.tempat();
      }
      g.tanamnya.push([a, g.k.length]);
    }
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
  function petiKemas(g, x, y, z, r, sel, t, L = 12.19) {
    g.tempat(x, y, z, r);
    g.alat = 1;
    g.kotak(0, 0, 0, L, 2.59, 2.44, sel, {
      t,
      muka: 'fbrlt',
      gelap: 0.8,
      atasSel: 'z0',
      ot: { t: t.map(v => Math.min(1.35, v * 1.28)) },
    });
    const k = t.map(v => v * 0.55),
      a = L / 2;
    for (const i of [1, -1]) {
      for (const j of [1, -1])
        g.kotak(i * (a - 0.06), 0, j * 1.18, 0.16, 2.61, 0.16, 'px', { t: k, muka: 'fbrl', uk: 0.8 });
      for (const y of [0, 2.45])
        g.kotak(0, y, i * 1.2, L, 0.14, 0.08, 'px', { t: k, muka: i > 0 ? 'ft' : 'bt', uk: 0.7 });
    }
    for (const z of [-0.75, -0.3, 0.3, 0.75])
      g.batang([a + 0.04, 0.1, z], [a + 0.04, 2.45, z], 0.05, [0.6, 0.6, 0.58], 3, 0.3);
    g.batang([a + 0.02, 0.1, 0], [a + 0.02, 2.45, 0], 0.04, [0.12, 0.12, 0.12], 3, 0.3);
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
  // Putaran truk di halaman pabrik [x, z] pada bingkai denah; benda parkir di jalurnya disingkirkan
  const PUTAR = [
      [82, -18],
      [82, -34],
      [87, -41],
      [96, -42],
      [106, -41],
      [113.6, -34],
      [114.6, -22],
      [114, -8],
      [109, 0],
      [99, 1.2],
      [88, -0.8],
      [83, -7],
      [82, -18],
    ],
    diPutar = (x, z, m = 4.6) =>
      PUTAR.some((p, i) => {
        const q = PUTAR[i + 1];
        if (!q) return false;
        const X = q[0] - p[0],
          Z = q[1] - p[1],
          t = Math.max(0, Math.min(1, ((x - p[0]) * X + (z - p[1]) * Z) / (X * X + Z * Z)));
        return Math.hypot(p[0] + X * t - x, p[1] + Z * t - z) < m;
      });
  // Isi halaman pada bingkai denah pabrik, letak dari kamera 0345_4. Mengembalikan daftar kendaraan parkir untuk tanam(). boleh(x, z) opsional melarang tempat
  function halamanPabrik(g, pos = [0, 0, 0, 0], boleh = () => true) {
    const [X, Y, Z, Rr = 0] = pos,
      c = Math.cos(Rr),
      s = Math.sin(Rr),
      W = (x, z, r, y = 0) => {
        const a = X + c * x - s * z,
          b = Z + s * x + c * z;
        return [a, (g.tanahAsli ? g.tanahAsli(a, b) : Y) + y, b, Rr + r];
      },
      R = rng(77),
      M = [],
      h = 1.5708;
    const kotor = () => {
        const q = R(),
          l = 0.9 + R() * 0.16,
          d = 0.98 + R() * 0.2,
          m =
            q < 0.06
              ? [0.36, 0.52, 0.62]
              : q < 0.1
                ? [0.6, 0.5, 0.3]
                : [l, l * 0.985, l * (0.9 + R() * 0.07)];
        return [...m, d, d * (1 + R() * 0.05), d * (0.98 + R() * 0.13)];
      },
      mol = () => (R() < 0.27 ? 10 : 6),
      geser = q => (R() - 0.5) * q,
      parkir = (x, z, r, j, w = kotor(), k = 1) => {
        const q = W(x, z, r);
        if (boleh(q[0], q[2]) && !diPutar(x, z, z > 3 ? 4.6 : 6.6)) M.push([...q, j, w, k]);
      },
      alat = (f, x, z, r, ...a) => {
        const q = W(x, z, r);
        if (boleh(q[0], q[2]) && !diPutar(x, z)) {
          const t0 = g.k.length;
          f(g, ...q, ...a);
          if (f === ekskavator || f === loader)
            (g.alatnya ||= []).push([t0, g.k.length, G => f(G, ...q, ...a)]);
        }
      };
    for (let k = 0; k < 11; k++)
      k === 5
        ? parkir(53.9 + k * 3.45, 4.4, -h + 0.05, 11, [0.34, 0.3, 0.27])
        : parkir(53.6 + k * 3.45 + geser(0.5), 5 + geser(1.7), -h + geser(0.15), mol());
    for (let k = 0; k < 9; k++)
      if (k !== 6) parkir(67.8 + geser(1.5), -16 - k * 3.1 + geser(0.35), 0.06 + geser(0.14), mol());
    for (let k = 0; k < 7; k++)
      parkir(58.8 + (k < 3 ? 1.6 : 0) + geser(1.2), -20 - k * 3.1 + geser(0.35), 0.06 + geser(0.16), mol());
    for (let k = 0; k < 3; k++)
      parkir(50.8 + geser(0.9), -21.5 - k * 3.1 + geser(0.3), 0.08 + geser(0.2), mol());
    for (let k = 0; k < 4; k++) parkir(76 + geser(0.6), -17 - k * 6.4, h + geser(0.12), k === 2 ? 8 : mol());
    parkir(74, -8, 0.02, 9, [0.5, 0.68, 0.16]);
    parkir(50.4, -1.8, 3.14, 8);
    parkir(101, 0, 0.05, 6);
    parkir(118.7, -5.1, 2.1, 8);
    parkir(106.5, -5, 0.2, 8);
    parkir(91, -2.5, 0.1, 6);
    parkir(84.4, -18.4, 0.4, 10);
    parkir(104, -40, 0.5, 6);
    parkir(57.6, -11.6, 0.03, 11, [0.42, 0.26, 0.2]);
    parkir(134, -44, 0.3, 11, [0.3, 0.3, 0.3]);
    parkir(131, 2.6, 0.5, 11, [0.44, 0.27, 0.2]);
    parkir(110, -43, 0.5, 8);
    parkir(141, 9.4, 0.55, 8);
    parkir(145, 8.6, 0.55, 8);
    parkir(149.4, 8, 0.55, 8);
    for (const [k, w] of [
      [0, [0.62, 0.32, 0.14]],
      [1, [0.56, 0.2, 0.13]],
      [2, [0.42, 0.1, 0.09]],
    ])
      parkir(43.6, 4.9 + k * 2.75, 3.12, 9, w);
    parkir(46, -110.5, 0.3, 0, [0.13, 0.13, 0.14]);
    parkir(95.5, -98, 1.4, 1, [0.55, 0.57, 0.6]);
    parkir(60, -118, 0.1, 0, [0.86, 0.86, 0.85]);
    for (let k = 0; k < 5; k++)
      parkir(
        99 + k * 0.95 + geser(0.3),
        -76.4 + geser(0.3),
        h + geser(0.3),
        13,
        pilih(R, [
          [0.5, 0.1, 0.1],
          [0.15, 0.16, 0.2],
          [0.2, 0.3, 0.5],
        ]),
      );
    parkir(64, -118.4, 0.1, 1, [0.6, 0.62, 0.65]);
    parkir(158, -58, 1.5, 2, [0.88, 0.88, 0.86]);
    parkir(156, -44, 1.55, 3, [0.3, 0.45, 0.52]);
    const HJ = [0.62, 0.73, 0.68];
    alat(petiKemas, 51.5, -9.5, 0, 'pk', [0.64, 0.75, 0.68]);
    alat(petiKemas, 51.5, -14.5, 0, 'pk', [0.7, 0.8, 0.73]);
    for (const y of [0, 2.6])
      for (let k = 0; k < 4; k++)
        alat(
          (G, x, q, z, r) =>
            petiKemas(
              G,
              x,
              q + y,
              z,
              r,
              'pk',
              y && k === 1 ? [0.74, 0.53, 0.46] : y && k > 1 ? [0.8, 0.78, 0.66] : HJ,
              6.06,
            ),
          113 + k * 2.55,
          6.5,
          h,
        );
    const KN = () => {
      const l = 0.78 + R() * 0.38,
        b = R() * 0.06;
      return [0.74 * l, (0.6 - b * 0.5) * l, (0.38 - b) * l];
    };
    for (let k = 0; k < 6; k++)
      alat(loader, 92.5 + k * 3.3 + geser(0.5), 8.2 + geser(1.2), -h + geser(0.22), KN());
    for (let k = 0; k < 9; k++)
      alat(loader, 117 + (k % 3) * 4.2 + R(), -28 - ((k / 3) | 0) * 6 + geser(1.4), 2 + R() * 0.5, KN());
    for (let k = 0; k < 16; k++)
      alat(
        ekskavator,
        58 + (k % 6) * 5.8 + R() * 2,
        -46.5 - ((k / 6) | 0) * 6.6 - R() * 1.6,
        (R() < 0.7 ? 0.3 : 3.3) + R() * 0.9,
        KN(),
        R() * 1.2,
      );
    for (const [x, z, r, amp, kec] of [
      [86, -66.5, 0.2, 1.1, 0.42],
      [97.5, -49, 2.2, 1.3, 0.33],
    ]) {
      alat(ekskavator, x, z, r, KN(), 0.3, 1);
      const q = W(x, z, r);
      (g.ayun ||= []).push({ jenis: 'ayun', x: q[0], y: q[1], z: q[2], w: q[3], amp, kec, j: 15 });
    }
    alat(ekskavator, 63, -5, 0.05, KN(), 0.8);
    alat(ekskavator, 98, -4.4, 2.6, KN(), 0.2);
    alat(ekskavator, 44, 1.6, 3.1, KN(), 1);
    alat(ekskavator, 38, 11, 0.1, [0.62, 0.56, 0.16], 0.9);
    // rongsokan: tangki merah, drum karat, tumpukan besi, puing beton
    alat(tangki, 136.4, 12, 0.9, 0.95, 2.6, [0.72, 0.24, 0.24]);
    for (let k = 0; k < 9; k++)
      alat(
        tangki,
        125 + R() * 7,
        10.6 + R() * 2.4,
        R() * 3,
        0.45 + R() * 0.3,
        1.1 + R() * 0.8,
        R() < 0.5 ? [0.3, 0.2, 0.17] : [0.44, 0.3, 0.25],
      );
    const tumpuk = (x, z, w, h1, d, sel, r = 0, t = [1, 1, 1]) =>
      alat(
        (G, a, y, b, q) => {
          G.tempat(a, y, b, q);
          G.kotak(0, -0.3, 0, w, h1 + 0.3, d, sel, { t, gelap: 0.6 });
          G.tempat();
        },
        x,
        z,
        r,
      );
    tumpuk(127.6, 9.4, 2.4, 1.5, 1.8, 'ro', 0.3);
    for (let k = 0; k < 9; k++)
      tumpuk(
        130.6 + (k % 5) * 1.45 + R() * 0.4,
        8.6 + ((k / 5) | 0) * 1.7,
        1.2,
        1 + R() * 0.4,
        1.2,
        'px',
        R() * 0.3,
        (q => [0.68 * q, 0.65 * q, 0.56 * q])(0.85 + R() * 0.3),
      );
    for (let k = 0; k < 14; k++)
      tumpuk(
        87 + R() * 9,
        -64.4 + R() * 3,
        0.8 + R() * 2.6,
        0.25 + R() * 0.7,
        0.6 + R() * 1.2,
        'px',
        R() * 3,
        (q => [0.78 * q, 0.75 * q, 0.69 * q])(0.85 + R() * 0.25),
      );
    for (let k = 0; k < 26; k++) {
      const q = R(),
        x = q < 0.4 ? 58 + R() * 34 : q < 0.7 ? 100 + R() * 24 : 26 + R() * 24,
        z = q < 0.4 ? -40 - R() * 24 : q < 0.7 ? -44 - R() * 22 : -74 - R() * 26;
      tumpuk(
        x,
        z,
        0.5 + R() * 1.4,
        0.3 + R() * 0.8,
        0.5 + R(),
        R() < 0.3 ? 'ro' : 'px',
        R() * 3,
        R() < 0.5 ? [0.5, 0.47, 0.42] : R() < 0.5 ? [0.42, 0.3, 0.22] : [0.5, 0.43, 0.33],
      );
    }
    // tumpukan ban, drum, dan potongan tabung molen bekas di pinggir halaman
    const silinder = (x, z, r, h1, w, y = 0) =>
      alat(
        (G, a, q, b, p) => {
          G.tempat(a, q + y, b, p);
          G.alat = 1;
          G.batang([0, 0, 0], [0, h1, 0], r * 1.4142, w, 6, r);
          for (let k = 1; k < 5; k++) {
            const P = j => [Math.cos(j * 1.0472) * r, h1, Math.sin(j * 1.0472) * r];
            G.s3(
              P(0),
              P(k),
              P(k + 1),
              'px',
              [
                [0, 0],
                [1, 1],
                [0, 1],
              ],
              { t: w.map(v => v * 0.8 + 0.02), n: [0, 1, 0], uk: r },
            );
          }
          G.tempat();
        },
        x,
        z,
        R() * 3,
      );
    for (const [x, z, n] of [
      [46.4, 7.6, 5],
      [104.6, 11.6, 4],
      [148, -30, 5],
      [84, -59, 4],
    ])
      for (let k = 0; k < n; k++)
        silinder(
          x + (k % 3) * 1.12 + geser(0.3),
          z + ((k / 3) | 0) * 1.1 + geser(0.3),
          0.52,
          0.28 * (1 + ((R() * 4) | 0)),
          [0.13, 0.13, 0.135],
        );
    for (const [x, z, n] of [
      [93, -8.6, 6],
      [111, -15, 5],
      [47, -13, 4],
      [154, -32, 6],
    ])
      for (let k = 0; k < n; k++)
        silinder(
          x + (k % 3) * 0.66 + geser(0.12),
          z + ((k / 3) | 0) * 0.66 + geser(0.12),
          0.29,
          0.88,
          pilih(R, [
            [0.2, 0.33, 0.5],
            [0.45, 0.24, 0.16],
            [0.36, 0.3, 0.26],
            [0.55, 0.16, 0.13],
          ]),
        );
    return M;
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
      if (j === 3)
        return y > 2.03 && x < 2.45 && r > 0.2 && Math.abs(r - g) < 0.02 ? m.map(v => v / 0.47) : P1;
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
  // ---------- bahan ----------
  // Uniform sesuai KONTRAK: eye, sunDir, kabut, haze, fogD, fogK, ditambah udaraArah (0 = rumus KONTRAK, 1 = kabut ikut arah matahari seperti tanah.js) dan titik (jari-jari setengah titik layar pada jarak 1 m).
  const UDARA = () =>
    'uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n' +
    ((window.Tanah && Tanah.GLSL_UDARA) ||
      `float udHadap(vec3 v){return dot(v.xz,sunDir.xz)/max(length(sunDir.xz),.001)*udaraArah;}
vec3 udTerang(vec3 k,float a){return a>0.?mix(k,vec3(.985,.987,.985),.82*a*a):k*(1.-.06*a*a);}
vec3 udara(vec3 c,vec3 p){vec3 v=p-eye;float d=length(v),a=udHadap(v/max(d,.001)),t=d*(haze+fogD*exp(-fogK*max(p.y,0.)))*(1.+a*(a>0.?1.9*a:.38*abs(a)));return mix(udTerang(kabut+vec3(.075,.06,.045)*udaraArah*smoothstep(.5,3.2,t),a),c,exp(-t));}`);
  // Cahaya bersama (cahaya.js) baru bekerja sesudah C.ikat(bahan), yaitu saat CAHAYA didefinisikan. Tanpa itu dipakai cahaya sederhana milik modul ini
  const CAHAYA = () => (window.Cahaya ? Cahaya.GLSL_INTI : '');
  const PANTUL = () =>
    window.Tanah && /pantulLangit/.test(Tanah.GLSL_UDARA || '')
      ? ''
      : 'vec3 pantulLangit(vec3 r,float kasar){float e=mix(abs(r.y),.35,.6*kasar);return kabut+mix(vec3(.04),vec3(-.2,-.1,0.),smoothstep(0.,.75,e));}\n';
  const SURYA = () => {
    const m = (window.Suasana && Suasana.matahari) || [1, 0.93, 0.82],
      b = Math.max(...m);
    return 'const vec3 SURYA=vec3(' + m.map(v => (v / b).toFixed(4)).join(',') + ');\n';
  };
  const VAR = 'varying vec3 vN;varying vec3 vP,vC;varying vec2 vU,vM;varying float vK,vB;',
    KEPALA = `precision highp float;attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv,uv2;uniform mat4 viewProjection;uniform vec3 sunDir,eye;uniform float titik;${VAR}\n`;
  // batang (color.a .5): titik di sumbu, digeser sejauh jari-jari di sini, paling kecil sekitar satu titik layar. vB = tanda sisi yang terlihat. Kedalaman sisi balik (bawah atap) dimundurkan sedikit, dan bidang tegak ikut mundur
  // menurut kuadrat jarak (sebesar ketelitian kedalaman), supaya dari jauh dinding tidak berebut dengan tepi atap yang cuma beberapa sentimeter di atasnya
  const MUNDUR = `{float j=distance(p,eye),m=(vB<0.?.02+j*.0005:0.)+(abs(n.y)<.3&&abs(vK-.5)>.1?min(j*j*9e-7,1.2):0.);if(m>0.){vec4 q=viewProjection*vec4(p+(p-eye)/j*m,1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`;
  const VS =
    KEPALA +
    `void main(){vec3 p=position,n=normal;float r=uv2.x,tb=1.;vM=uv2;vK=color.a;vU=uv;vN=n;if(abs(color.a-.5)<.04){float m=min(distance(p,eye)*titik*1.1,r*3.5);tb=min(1.,r/m);p+=n*max(r,m);vM=vec2(0.);}
vP=p;vB=vK>.45&&vK<.55?1.:dot(n,eye-p);vC=tb<1.?mix(vec3(.62,.64,.64),color.rgb,.35+.65*tb):color.rgb;gl_Position=viewProjection*vec4(p,1.);${MUNDUR}}`;
  // kendaraan bergerak: uv2.x = nomor kendaraan, titik ke-i letakT = x, y, z, arah. Bayangan (color.a .8) digeser menjauhi matahari
  const KETAT = 3,
    KETATM = 2,
    PINDAH = [0.045, 0.11],
    bentuk = v => (v > PINDAH[1] ? 2 : v > PINDAH[0] ? 1 : 0),
    MOBIL = 512,
    VK =
      KEPALA +
      `uniform highp sampler2D letakT;void main(){vec4 L=texture2D(letakT,vec2((floor(uv2.x+.5)+.5)/${MOBIL}.,.5));float g=floor(L.w/8.);L.w-=g*8.;float c=cos(L.w),s=sin(L.w);vec3 p=position;p.y+=p.x*(g-100.)*.01;vec3 n=vec3(c*normal.x-s*normal.z,normal.y,s*normal.x+c*normal.z);p=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z)+L.xyz;if(color.a>.7)p.xz-=sunDir.xz/max(sunDir.y,.2)*.8;vC=color.rgb;vK=color.a>.7?1.2:color.a>.32?.34:.25;vU=uv;vM=vec2(position.x+position.z*.6+uv2.x*3.7,position.y+.25);vP=p;vN=n;vB=1.;if(vK<1.)vB=dot(n,eye-p);gl_Position=viewProjection*vec4(p,1.);if(vK<1.)${MUNDUR}}`;
  // Peta kotoran 256 titik yang bersambung di semua tepi, dibuat sekali per adegan. R bercak lebar, G alur turun (rapat ke samping, panjang ke bawah), B butir halus, A retakan. Jauh = mip-nya rata .5 (retakan 0), jadi rinciannya hilang sendiri tanpa berkedip
  const KOTOR = new WeakMap();
  function kotor(scene) {
    let t = KOTOR.get(scene);
    if (t) return t;
    const N = 256,
      R = rng(41),
      D = new Uint8Array(N * N * 4),
      kisi = (a, b) => {
        const G = Float32Array.from({ length: a * b }, R),
          h = t => t * t * (3 - 2 * t);
        return (x, y) => {
          x = (x / N) * a;
          y = (y / N) * b;
          const i = x | 0,
            j = y | 0,
            u = h(x - i),
            v = h(y - j),
            k = (p, q) => G[(q % b) * a + (p % a)];
          return (
            (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) +
            (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v
          );
        };
      };
    const lap = L => {
      const F = L.map(([a, b, g]) => [kisi(a, b), g]),
        H = new Float32Array(N * N);
      let m = 0,
        s = 0;
      for (let y = 0, i = 0; y < N; y++)
        for (let x = 0; x < N; x++, i++) {
          let v = 0;
          for (const [f, g] of F) v += f(x, y) * g;
          H[i] = v;
          m += v;
        }
      m /= N * N;
      for (const v of H) s += (v - m) ** 2;
      s = Math.sqrt(s / N / N);
      return i => Math.max(0, Math.min(255, 127.5 + ((H[i] - m) / s) * 31));
    }; // rata-rata selalu .5, sebaran .12: bercak semua benda berasal dari sini, jadi inilah pengatur utama bersih atau kotornya
    const L = [
        lap([
          [4, 4, 1],
          [9, 9, 0.7],
          [21, 21, 0.5],
          [48, 48, 0.3],
        ]),
        lap([
          [64, 3, 1],
          [32, 2, 0.8],
          [120, 6, 0.6],
          [11, 3, 0.8],
        ]),
        lap([
          [128, 128, 1],
          [64, 64, 0.8],
          [26, 26, 0.5],
        ]),
      ],
      T = Array.from({ length: 49 }, () => [R(), R()]),
      wx = kisi(16, 16),
      wy = kisi(16, 16);
    for (let y = 0, i = 0; y < N; y++)
      for (let x = 0; x < N; x++, i++) {
        for (let q = 0; q < 3; q++) D[i * 4 + q] = L[q](i);
        const u = (((x + wx(x, y) * 22) / N) * 7 + 7) % 7,
          v = (((y + wy(x, y) * 22) / N) * 7 + 7) % 7,
          ix = u | 0,
          iy = v | 0;
        let a = 9,
          b = 9;
        for (let q = -1; q < 2; q++)
          for (let p = -1; p < 2; p++) {
            const c = T[((iy + q + 7) % 7) * 7 + ((ix + p + 7) % 7)],
              d = Math.hypot(ix + p + c[0] - u, iy + q + c[1] - v);
            if (d < a) {
              b = a;
              a = d;
            } else if (d < b) b = d;
          }
        D[i * 4 + 3] = Math.max(0, 1 - (b - a) * 22) * 130 * Math.min(1, Math.max(0, L[0](i) / 80 - 0.9));
      }
    t = BABYLON.RawTexture.CreateRGBATexture(
      D,
      N,
      N,
      scene,
      true,
      false,
      BABYLON.Texture.TRILINEAR_SAMPLINGMODE,
    );
    t.wrapU = t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
    t.anisotropicFilteringLevel = 4;
    KOTOR.set(scene, t);
    return t;
  }
  const ACAK =
    'float acak(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}\n';
  // Aspal: M = [meter sepanjang jalan, meter dari sumbu], G = bercak (kotorT, .5 rata-rata), D = rincian dekat. Hasil: pengali warna. Tambalan = petak 9 m x satu lajur, hanya sebagian kecil
  const ASPAL = `vec3 aspal(vec3 a,vec2 M,float lajur,vec4 G,vec4 D,float px){vec2 c=vec2(M.x/9.,M.y/lajur),i=floor(c),f=c-i;float h=acak(i+17.),h2=acak(i*1.7+5.),e=(G.r-.5)*.05,l=.2+.6*h2;float t=step(.95,h)*smoothstep(0.,.02,f.x-e-.08)*smoothstep(0.,.02,l+.1-f.x+e)*smoothstep(0.,.05,f.y-.06-e)*smoothstep(0.,.05,.94-f.y);
a*=1.+.34*(G.r-.5)+.22*(G.g-.5)+.36*(D.b-.5);a=mix(a,a*(h2>.45?vec3(.80,.81,.82):vec3(1.12,1.11,1.09)),t*.7);a*=1.-.5*D.a*smoothstep(.45,.62,G.r)*smoothstep(.1,.03,px);return a;}\n`;
  // Semua rincian dekat dihitung dari rumus menurut meter, memudar ke rata-rata sebelum lebih kecil dari titik layar. Foto atlas dipakai untuk warna, dari dekat diambil versi kaburnya
  // Foto bahan asli (bahan.js, CC0) dalam jarak kira-kira 100 m: hanya nisbah terang dan warna, jadi warna rumah tetap dari sini. Tanpa bahan.js semuanya tetap jalan
  const FOTO = () =>
      window.Bahan ? `precision highp sampler2DArray;uniform sampler2DArray bahanT;\n${Bahan.GLSL}` : '',
    LB = n => Bahan.L[n].toFixed(1);
  const PASANGFOTO = () =>
    window.Bahan
      ? `if(px<.09&&!buka&&!mobil&&!bawah&&!barang&&vK>.009){float k=smoothstep(.09,.03,px),lp=${LB('plester')},kt=1.;vec2 s=vec2(.42);
 if(seng){lp=${LB('seng')};s=vec2(.2217,.21);kt=.8;}else if(genteng){lp=${LB('beton')};s=vec2(.62);kt=.75;}else if(tol){lp=${LB('aspal')};s=vec2(.4);}else if(lantai){lp=${LB('beton')};s=vec2(.62);kt=.55;}else if(beton){bool pondasi=vK<.0373;lp=pondasi?${LB('plester')}:${LB('beton')};s=vec2(pondasi?.5:.36);if(pondasi)kt=.8;}else if(silo){kt=.5;}else if(mT==3||mT==1)lp=${LB('beton')};else if(mT==2||mT==4)kt=.35;
 vec2 q=M*s+h0*vec2(3.7,1.9),gx=dFdx(M)*s,gy=dFdy(M)*s;vec4 F=textureGrad(bahanT,vec3(q,lp),gx,gy),R=textureGrad(bahanT,vec3(q,lp+1.),gx,gy);
 a*=mix(vec3(1.),bhWarna(F)*(.35+.65*R.a)*1.06,k*kt);vec2 m=bhMiring(R);n=normalize(n-(T*m.x+B*m.y)*k*(seng?.35:.8));}\n`
      : '';
  const FS = () => `precision highp float;uniform sampler2D atlasT,kotorT;${FOTO()}${VAR}
uniform float titik;${UDARA()}${PANTUL()}${SURYA()}${CAHAYA()}${ACAK}${ASPAL}
// Sekitar yang terpantul di kaca: halaman terang di bawah, barisan pohon di kaki langit, lalu langit
vec3 lingkung(vec3 r,float k){vec2 d=r.xz/max(length(r.xz),.001);float tp=.09+.045*sin(d.x*9.+d.y*4.)+.03*sin(d.y*23.+d.x*7.);vec3 b=mix(kabut*vec3(.21,.25,.16),kabut*vec3(.52,.49,.42),smoothstep(-.06,-.26,r.y));return mix(b,pantulLangit(r,k),smoothstep(tp-.03,tp+.05,r.y));}
float ruas(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float kotakb(vec2 p,vec2 h,float r){p=abs(p)-h+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
float alur(float x){float i=floor(x),f=x-i;f*=f*(3.-2.*f);return mix(acak(vec2(i,7.)),acak(vec2(i+1.,7.)),f);}
float garis(float x,float w,float px){return smoothstep(w+px,w*.4,x)*min(1.,w*2./max(px,.0001));}
const float DK=.13; // batas dekat: lebar satu titik layar dalam meter (sekitar 140 m pada 1080p). Di luar itu semua rincian di bawah memang sudah rata, jadi tidak dihitung
#ifdef HEMAT
// Super ringan: warna atlas, kusen sederhana, roda, lalu cahaya. Tanpa bercak, siar, dan foto bahan
void main(){if(vK>1.){gl_FragColor=vec4(udara(vC,vP),1.);return;}
bool seng=vK>.75,genteng=vK>.55&&!seng,buka=vK>.4&&vK<.46,beton=vK>.03&&vK<.05,tembok=vK>.009&&vK<.03,silo=vK>.1&&vK<.14,barang=vK>.14&&vK<.2,mobil=vK>.2&&vK<.4;vec3 n=normalize(vN),a=texture2D(atlasT,vU).rgb,v=normalize(eye-vP);vec2 f=fwidth(vU);
if(vB<0.){if(tembok||buka||beton){gl_FragColor=vec4(kabut*.12,1.);return;}n=-n;}
if(buka||barang||vU.x>=2.||abs(vU.x*2048.-532.)<=12.&&abs(vU.y*2048.-1292.)<=12.)a=vec3(1.);a*=vC;float kc=0.;
if(buka){int m=int((vK-.4)*100.+.5);float px=max(f.x,f.y),te=min(min(vU.x,vM.x-vU.x),m==3||m==5?vU.y:min(vU.y,vM.y-vU.y)),r=smoothstep(.07-px*.5,.07+px*.5,te);a=mix(a,a*(m==1?vec3(.16,.16,.165):m==2?vec3(.50):m==3?vec3(.70):m==4?vec3(.30):vec3(.78)),r);kc=m==1?r:0.;}
else if(genteng){float lg=dot(a,vec3(.33));a=mix(a,vec3(1.16,.96,.85)*lg*1.08+.015,.36);}
else if(beton){a=mix(a,vec3(dot(a,vec3(.33))*.75+.13)*vec3(1.03,1.,.95),.55);a=min(a,vec3(.70,.69,.66));}
else if(silo)a=mix(a,vec3(1.18,1.18,1.155),.85);
else if(seng){float lm=dot(a,vec3(.3,.55,.15)),b=smoothstep(.025,.10,a.b-a.r);a=mix(a,mix(vec3(lm),a,1.5)*1.05,b);}
else if(mobil){float id=floor(vU.x/20.);vec2 c=vec2(vU.x-id*20.-10.,vU.y);int k=int(id+.5);if(vK<.32&&(k==1||k==8||k==12))a=mix(vec3(.075),vec3(.42),smoothstep(.60,.50,length(c)));kc=vK>.32?.6:0.;}
if(!buka&&!mobil&&!barang){vec3 G=texture2D(kotorT,(abs(n.y)>.6?vP.xz:vec2(vP.x+vP.z,vP.y*.6))*.12).rgb-.5;a*=1.+(beton||vK>.07&&vK<.1?.95:.55)*G.r+.2*G.g*(1.-abs(n.y));if(beton||vK>.07&&vK<.1)a*=.90;}          // satu ambil: bercak dan alur air
#ifdef CAHAYA
float t=caTeduh(vP,n),l=caBuka(vP+n*.6);vec3 L0=silo?FOTO_TEMBOK:vK>.94?FOTO_TEDUH:tembok||buka?mix(FOTO_TEMBOK,FOTO_TANAH,.45):mix(beton?mix(FOTO_TEDUH*1.15,FOTO_TEMBOK*1.12,clamp(dot(n,CA_MATAHARI)*t*2.5,0.,1.)):FOTO_TEMBOK,FOTO_TANAH,smoothstep(.2,.8,abs(n.y)));a=caFoto(a,L0*(1.-.5*smoothstep(.25,.9,-n.y)),n,t,l);
#else
float l=1.;a*=(.66+.46*clamp(dot(n,sunDir)*.85+.2,0.,1.)+.05*n.y);
#endif
if(kc>0.){float q=1.-max(dot(n,v),0.);q*=q;a=mix(a,kabut*vec3(.72,.78,.80)*(.35+.65*l),kc*min(.09+.8*q*q,.85));}
gl_FragColor=vec4(udara(min(a,vec3(1.15)),vP),1.);}
#else
vec3 lapuk(vec3 a,float br,float bc,float h){float lm=dot(a,vec3(.3,.55,.15));return mix(a,lm*vec3(.83,.98,1.10)+vec3(.050,.052,.050),br*clamp(.50+.4*bc+.10*(h-.5),.34,.64));} // cat biru sedikit pudar kena matahari, tidak rata
void main(){if(vK>1.){gl_FragColor=vec4(udara(vC,vP),1.);return;}
vec3 n=normalize(vN),n0,v=eye-vP;float jr=length(v),p0=jr*titik*2.;v/=jr;
bool seng=vK>.75,genteng=vK>.55&&!seng,buka=vK>.4&&vK<.46,lantai=vK>.07&&vK<.1,tol=vK>.05&&vK<.07,beton=vK>.03&&vK<.05,tembok=vK>.009&&vK<.03,silo=vK>.1&&vK<.14,kain=vK>.14&&vK<.16,plastik=vK>.16&&vK<.178,terpal=vK>.178&&vK<.183,daun=vK>.183&&vK<.2,barang=vK>.14&&vK<.2,mobil=vK>.2&&vK<.4,dekat=p0<DK;
if(vB<0.){if(tembok||buka||beton){gl_FragColor=vec4(kabut*.12,1.);return;}n=-n;} // sisi dalam tembok pejal: selalu tertutup sisi luarnya, jadi tidak perlu diarsir
n0=n;
vec3 T=abs(n.y)>.995?vec3(1.,0.,0.):normalize(vec3(n.z,0.,-n.x)),B=cross(T,n);
vec2 M=vM;if(lantai)M=vP.xz;if(genteng)M=vec2(dot(vP,T),dot(vP,B));bool bawah=vB<0.&&(genteng||seng);vec2 f=fwidth(M),fu=fwidth(vU)*2048.;float px=max(f.x,f.y),kilap=0.,tajam=30.,cermin=0.,F0=.04,kasar=.5,terang=1.,h0=0.;int mT=0;
bool polosP=abs(vU.x*2048.-532.)<=12.&&abs(vU.y*2048.-1292.)<=12.;vec3 a=vec3(1.);if(!buka&&!polosP&&!barang&&vU.x<2.){float bias=0.;if(dekat&&(genteng||seng||beton||lantai))bias=max(0.,(lantai?2.2:genteng?4.6:3.4)-max(0.,log2(max(max(fu.x,fu.y),.01))))*smoothstep(.16,.04,px);a=texture2D(atlasT,vU,bias).rgb;}a*=vC;
if(tembok){float w0=(vK-.01)/.004;h0=floor(fract(w0)*40.)/40.;mT=int(w0);}
vec2 s1=genteng?vec2(.11,.09):lantai?vec2(.043):tol?vec2(.021,.055):beton?vec2(.061,.17):tembok?vec2(.13,.155):mobil?vec2(.31,.23):silo?vec2(.12,.03):seng?vec2(.13,.05):vec2(.11);
vec2 gt=vec2(0.);float gx=0.,gy=0.;vec4 G=vec4(.5,.5,.5,0.),D=G;
if(genteng&&dekat){gt=M/vec2(.21,.27);gx=smoothstep(.10,.03,f.x);gy=smoothstep(.125,.045,f.y);gt.y+=(.10*(.5+.5*cos(gt.x*6.2832))+.05*sin(floor(gt.x)*2.4)+.10*sin(M.x*.83+h0)+.06*sin(M.x*2.1+M.y*.4))*gx;vec2 s=vec2(.19,.052);G=textureGrad(kotorT,mix(M,(floor(gt)+.5)*vec2(.21,.27),gx*gy)*s,dFdx(M)*s,dFdy(M)*s);}
else if(p0<.36)G=mix(texture2D(kotorT,M*s1+h0*vec2(4.81,14.1)),G,smoothstep(.26,.36,p0));
if(p0<(vK<.005||mobil?.02:.075)&&!buka){vec2 mD=M*(lantai?vec2(.13,.13):tol?vec2(.19,.23):vec2(.71,.83))+.37;D=mix(texture2D(kotorT,mD),D,smoothstep(.055,.075,p0));}
float bc=G.r-.5,al=G.g-.5,bt=D.b-.5;
if(bawah){ // sisi bawah atap: usuk kayu tiap 50 cm, reng tiap 27 cm, sela gelap. Jauh lebih murah daripada menghitung gentengnya
 float k1=dekat?garis(abs(fract(M.x/.5)-.5)*.5,.032,px):.12,k2=dekat?garis(abs(fract(M.y/.27)-.5)*.27,.014,px):.1;vec3 ky=vec3(.62,.52,.41)*(1.+.5*bc+.3*al);a=genteng?mix(mix(vec3(.36,.25,.20),ky*.75,k2),ky,k1):a*(.80-.25*k1);}
else if(seng){ // lembar 0,82 x 2,4 m bergelombang: umur berbeda, sebagian baru diganti, karat mulai dari sambungan dan paku lalu mengalir turun. M.y negatif = dinding, diukur dari kakinya
 {float bi=smoothstep(.025,.10,a.b-a.r);a=mix(a,mix(vec3(dot(a,vec3(.3,.6,.1))),a,1.7)*1.10,bi);} // cat biru pabrik diukur dari rekaman: lebih jenuh dari fotonya
 float dd=1.-abs(n.y),kk=M.y<0.?-M.y:9.;vec2 g=vec2(M.x/.82,M.y/2.4);float h=acak(floor(g)+3.),um=.5+.5*sin(vC.r*171.+vC.g*93.),k=fract(g.y),tp=smoothstep(.5,.12,px),br=smoothstep(.03,.20,a.b-a.r)*smoothstep(.0,.1,a.b-a.g+.06);
 a=lapuk(a,br,bc,h);float lm=dot(a,vec3(.3,.55,.15));a*=1.+(.10*(h-.5)*(1.-.35*dd)*(1.-.5*br)+(h>.96?.05*(1.-dd):0.))*tp+.13*bc+.08*al*dd+.06*bt;
 float kr=smoothstep(.30,.56,al*.75+bc*.8+.17*exp(-k*5.)*tp+(h<.09?.20:h<.22?.06:-.02)*tp-.05*dd+.17*(um-.62)*(1.-dd)+.10*exp(-kk*1.6))*(1.-.5*k*tp);
 if(dekat){float cb=M.x/.322,ib=floor(cb),bl=(fract(cb)-.5)*.322,hb=acak(vec2(ib,floor(M.y/1.2)+40.)),kb=fract(M.y/1.2),ds=smoothstep(.10,.03,px); // baut tiap 32 cm di gording 1,2 m: sebagian menetes karat dan kotoran
  float tt=smoothstep(.018+.022*kb+px,.0,abs(bl+.012*(G.b-.5)))*exp(-kb*(2.+5.*hb))*step(.45,hb)*ds;a=mix(a,mix(vec3(.36,.24,.17),vec3(.20,.19,.17),step(.75,hb))*(.5+lm),tt*.24);
  a*=1.-.10*tp*(1.-.5*dd)*(1.-smoothstep(.0,.03+px*.2,k))*smoothstep(.45,.1,px)*smoothstep(.13,.09,p0);a*=1.-.25*garis(abs(fract(g.x)-.5)*.82,.008,px)*tp;
  float gl=smoothstep(.09,.025,px),q=M.x*39.;n=normalize(n+T*cos(q)*.42*gl);a*=1.+.07*sin(q)*gl;if(px<.02)a*=1.-.45*smoothstep(.013,.007,length(vec2(bl,(kb-.02)*1.2)))*smoothstep(.02,.008,px);}
 a=mix(a,vec3(.40,.29,.22)*(.45+lm),kr*.32);
 float db=smoothstep(1.5,.05,kk+bc*2.2+al*1.2);a=mix(a,vec3(.60,.56,.50)*(.42+.65*lm),db*.26); // debu dan cipratan tanah di kaki dinding
 kilap=.40*(1.-.6*kr)*(1.-.5*db)*(.8+al)*(1.-.35*br);tajam=20.;cermin=.55*(1.-.6*kr)*(1.-.5*db)*(1.+al)*(1.-.45*br);F0=.10;kasar=.7;}
else if(genteng){ // genteng cekung cembung .21 x .27 m: normal, bayangan tumpang, dan ujung terang dari rumus. Dari jauh tinggal beda warna per petak
 if(vK<.58){if(dekat){float q=.5+.5*cos(M.x/.21*6.2832),y=vM.y;a*=mix(1.,mix(.35,1.25,smoothstep(.035+.055*q+px,.035+.055*q-px,y)),smoothstep(.09,.03,px));}}
 else{float byg=0.,dy=gy;if(dekat){vec2 g=gt;float dx=gx,pr=.5+.5*cos(g.x*6.2832);vec2 i=floor(g);float b=fract(g.y),h=acak(i),h2=fract(h*57.3+.31),dk=min(smoothstep(.125,.045,f.x),dy),hr=acak(vec2(i.y,3.)),e=f.y/.27;
  float sl0=step(.986,fract(h*91.7))*dk,cl=sl0*smoothstep(.24,.24-e,b);b=mix(b,max(b-.24,0.)/.76,sl0);float // keping melorot: celah gelap di atasnya
  lip=smoothstep(.86-e,.93,b);byg=smoothstep(.20+e,.03,b);
  if(vB>0.){float sl=sin(g.x*6.2832)+.35*sin(g.x*12.566);n=normalize(n+T*(sl*.95*dx+(h-.5)*.34*dy)+B*(.08+.8*lip+(h2-.5)*.30)*dy);}
  a*=1.+dk*(.24*(h-.5)+.30*(pr-.55)*dx)+.10*(hr-.5)*dy-dy*(.55*byg*(.5+.5*pr)-.12*lip);a=mix(a,a*vec3(1.12,.92,.80),dk*step(.86,h2)*.6);a=mix(a,vec3(.66,.36,.25)*(.6+.6*dot(a,vec3(.33))),dk*step(.965,h2)*.75);a=mix(a,a*vec3(.56,.55,.57),dk*step(h2,.05)*.4);a*=1.-.58*cl;}
 float um=.5+.5*sin(vC.r*171.+vC.g*93.);a*=mix(vec3(1.04,1.,.97),vec3(.92,.92,.93),um*um)*(1.+.26*bc+.20*al);float q=acak(floor(dekat?floor(gt)/vec2(8.,5.)+.02:M/vec2(1.68,1.35))+9.);a*=1.+smoothstep(.40,.22,p0)*(q>.94?.13:q<.07?-.17:.10*(q-.5));if(!polosP&&vM.y>0.){float s=smoothstep(.02,.30,al+.4*bc);a*=1.-.09*s*smoothstep(.2,2.5,vM.y);a=mix(a,vec3(.60,.56,.50)*(.7+.4*bt),smoothstep(.75,.05,vM.y+al*1.6)*.20);} // tambalan genteng, aliran hitam menurun, luntur semen bubungan
 float td=.5-.5*dot(normalize(n0.xz+.0001),normalize(sunDir.xz)),lu=smoothstep(.05,.34,.10*(um-.45)+bc*.85+al*.4+bt*.35+(td-.5)*.2+(polosP?0.:.09*smoothstep(1.,5.,vM.y)-.04));a=mix(a,vec3(.25,.26,.19)*(.55+dot(a,vec3(.9))),lu*(.17+.15*byg*dy));if(vK>.61&&vK<.625){float d=-vM.y,m=smoothstep(.95,.30,d+(.5-acak(floor(vec2(M.x/.23,M.y/.09))))*.34*smoothstep(.09,.03,px)-1.3*bc-.32*sin(M.x*1.3)-.18*sin(M.x*3.1+1.));vec2 c=floor(M/vec2(.055,.04));vec3 w=mix(vec3(.34,.24,.14),vec3(.62,.47,.28),mix(.4,acak(c),smoothstep(.05,.018,px)));a=mix(a,w*(1.+.4*bt),m*.45);a*=1.-.35*smoothstep(.12,.0,d)*(1.-m*.5);} // lembah: daun kering dan tanah menumpuk
 float lg=dot(a,vec3(.33));a=mix(a,vec3(1.16,.96,.85)*lg*1.08+.015,.36);}
 kilap=.05;tajam=12.;}
else if(tembok){float h=h0,y=max(M.y,0.),nb=bc*1.05,ya=M.y<0.?-M.y*1.5:y;int m=mT;float v1=clamp((vU.y*2048.-1280.7)/22.6,0.,1.),kaki=!polosP||M.y<=0.||v1<.05?9.:M.y*(1.-v1)/max(v1,.02);   // v1 = 0 di atas, 1 di kaki dinding
 if(m==1){ // bata merah, siar semen, sebagian pernah diplester
  if(dekat){vec2 g=vec2(M.x/.22,M.y/.075);g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),c=fract(g);float dk=smoothstep(.05,.012,px),hb=acak(i),s=max(garis(min(c.x,1.-c.x)*.22,.006,px),garis(min(c.y,1.-c.y)*.075,.006,px));a*=1.+dk*.5*(hb-.5);a=mix(a,vec3(.60,.57,.52),s*mix(.75,.35,1.-dk));n=normalize(n+B*(smoothstep(.75,1.,c.y)-smoothstep(.25,0.,c.y))*.35*dk);}
  float pl=smoothstep(.10,.13,nb+.10*bt+(h-.7)*.3);a=mix(a,vec3(.63,.61,.56)*(1.+.2*bt),pl);}
 else if(m==2){ // papan tegak
  if(dekat){float g=M.x/.17,i=floor(g),c=fract(g),hb=acak(vec2(i,h*50.)),dk=smoothstep(.09,.02,px);a*=1.+.38*(hb-.5)*smoothstep(.13,.06,px);if(dk>0.)a*=1.+.5*(texture2D(kotorT,vec2(M.x*1.9,M.y*.06+hb*7.)).g-.5)*dk;a*=1.-.75*garis(min(c,1.-c)*.17,.006,px);}a=mix(a,a*vec3(.62,.60,.58),smoothstep(-.1,.3,al+nb)*.3);}
 else if(m==4){ // gedek: anyaman bambu 7 cm
  if(dekat){vec2 g=M/.07;float s=mod(floor(g.x*.5)+floor(g.y*.5),2.),c=s>.5?fract(g.x):fract(g.y),dk=smoothstep(.05,.012,px);a*=1.+dk*(.22*(s-.5)+.30*(.5-abs(c-.5))-.08);a*=1.-.6*garis(abs(fract(M.x/1.2)-.5)*1.2,.02,px);}a*=1.+.3*bc;}
 else{ // cat atau semen: alur air dari atas, cat terkelupas sampai plester dan bata, bercak lembap naik dari kaki
  if(m==3){a*=1.+.24*nb+.18*bt;a=mix(a,a*vec3(.88,.885,.88),smoothstep(.02,.35,al+nb));}else a*=vec3(1.)+vec3(.075,.08,.09)*nb+.05*bt+.04*al;
  float w=smoothstep(.0,.35,al+.10+.2*(h-.5)-.05*step(M.y,0.))*exp(-ya*.9);a*=vec3(1.)-vec3(.12,.128,.14)*w;
  if(m==0&&h>.92&&M.y<0.){ // pilar jembatan: alur hitam dan karat yang mengalir dari dudukan rangka, lebar dan panjangnya acak, tepinya lembut, dengan sambungan cor samar tiap 1,8 m
   float d=-M.y,x=M.x+.03*sin(d*1.1+M.x*4.)+.05*bc,r1=1.-smoothstep(.10,.30,px),r2=1.-smoothstep(.03,.10,px),q1=mix(.5,alur(x*2.7),r1),q2=mix(.5,alur(x*9.+31.),r2),q3=mix(.5,alur(x*29.+77.),smoothstep(.035,.010,px)),pj=alur(x*1.6+140.);
   float s=smoothstep(.40,.95,q1*.62+q2*.42+.10*(q3-.5)+.30*al)*exp(-d/(.7+6.5*pj*pj)),kr=smoothstep(.50,.85,alur(x*1.3+211.)*.7+q2*.35)*exp(-d/(.5+2.5*pj));
   a*=1.-.08*exp(-d*.7)-.04*(q3-.5);a=mix(a,a*vec3(.95,.84,.72),kr*.40);a=mix(a,a*vec3(.55,.56,.55),s*.36);a*=1.-.12*garis(abs(fract(d/1.8+.5)-.5)*1.8,.010,px);}
  else if(m==0){float kl=smoothstep(.0,.035,nb+.30*bt-.46+.22*h),k2=smoothstep(.0,.06,nb+.22*bt-.58+.24*h);a*=1.-.10*(smoothstep(-.05,.0,nb+.30*bt-.44+.22*h)-kl);a=mix(a,mix(vec3(.66,.64,.60),a,.45)*(1.+.3*bt),kl*.6);a=mix(a,vec3(.55,.37,.29)*(1.+.5*bt),k2*.7);}
  a*=1.-.20*D.a*smoothstep(-.10,.25,nb)*smoothstep(.03,.01,px);}
 if(m!=2&&m!=4&&fract(h*7.3)>.35){float tp=.42+.36*fract(h*3.7),e=smoothstep(tp+px,tp-px,kaki);vec3 wp=m==1||fract(h*5.1)>.6?vec3(.50,.485,.45):a*vec3(.60,.585,.57);a=mix(a,wp*(1.+.25*nb+.2*bt),e*.85);if(dekat)a*=1.-.35*garis(abs(kaki-tp),.012,px);} // plin: cat gelap atau semen di kaki dinding
 float ci=smoothstep(.95,.18,kaki+nb*1.3+al*.7);a=mix(a,vec3(.47,.39,.29)*(.55+.55*dot(a,vec3(.33))),ci*.22);a=mix(a,a*vec3(.74,.80,.68),smoothstep(.75,.2,kaki+al*1.4)*smoothstep(.0,.2,nb+.06)*.22); // cipratan tanah lalu lumut
 if(polosP&&kaki<1.2){float b=fract((vU.x*2048.-520.7)/22.6*16.)-.5,s=smoothstep(.27,.20,abs(b))*smoothstep(1.02,.86,kaki)*smoothstep(-.3,.7,kaki)*(.35+.65*smoothstep(-.12,.22,al+.15*cos(b*13.)));a=mix(a,a*vec3(.62,.61,.59),s*.24);} // air kotor dari ambang jendela
 a*=1.-.30*exp(-ya*3.2);kilap=.02;}
else if(buka&&!dekat){ // jauh: rata-rata kaca, kusen, dan daun pintu
 int m=int((vK-.4)*100.+.5);a*=m==1?vec3(.38,.38,.38):m==2?vec3(.58):m==3?vec3(.74):m==4?vec3(.46):vec3(.80);}
else if(buka){ // jendela dan pintu: kusen, lubang sedalam 12 cm, bayangan ambang dihitung ke arah matahari
 int m=int((vK-.4)*100.+.5);float K=m==4?.0:.065,dl=m==4||m==5?.07:.12;vec2 S=vU,p=M,ip=S-2.*K;vec3 kus=a;vec2 e=min(p,S-p);float te=min(e.x,m==3||m==5?p.y:e.y),dlm=smoothstep(K-px*.5,K+px*.5,te);
 float vz=max(dot(v,n),.12);vec2 q=p-K+vec2(-dot(v,T),v.y)/vz*dl,o=min(q,ip-q);float kc=dlm*smoothstep(-px,px,min(o.x,o.y));
 float sz=dot(sunDir,n);vec2 qs=q+vec2(dot(sunDir,T),-sunDir.y)/max(sz,.05)*dl,os=min(qs,ip-qs);float kena=smoothstep(-.02-px,.02+px,min(os.x,m==3||m==5?qs.y:os.y));
 float hb=acak(floor(vP.xz*3.)+floor(vP.y));vec3 c;float rf=0.;
 if(m==1){float nd=max(1.,floor(ip.x/.55+.5)),lx=fract(q.x/ip.x*nd),x=min(lx,1.-lx)*ip.x/nd,yy=min(abs(q.y-ip.y*.27),min(q.y,ip.y-q.y)),r=max(garis(x,.028,px),garis(yy,.022,px));
  float h2=fract(hb*37.7),tr=hb>.22?smoothstep(.0,.03,abs(q.x/ip.x-.5)*2.-.30-.45*h2+.10*q.y/ip.y):0.,vt=step(.70,hb)*smoothstep(.0,.02,q.y-ip.y*.30);vec3 gor=mix(vec3(.70,.66,.58),h2>.5?vec3(.56,.38,.30):vec3(.42,.50,.50),step(.45,fract(hb*11.3)))*(.70+.24*sin(q.x*46.+2.*sin(q.y*2.))*smoothstep(.06,.02,px));
  c=mix(vec3(.040,.042,.045),vec3(.125,.108,.085),smoothstep(.25,1.,q.y/ip.y))*(1.+.8*bc);c=mix(c,vec3(.46,.45,.42)*(.8+.2*sin(q.x*90.)*smoothstep(.03,.01,px)),vt*.42);c=mix(c,gor*.52,tr);c*=1.-.35*smoothstep(.07,.03,min(x,yy));c=mix(c,kus*(q.y>ip.y*.27&&q.y<ip.y*.27+.03?1.12:.92),r);rf=1.-r;
  vec2 pn=vec2(floor(lx+q.x/ip.x*nd),step(ip.y*.27,q.y));float g1=acak(pn+hb*60.),g2=fract(g1*31.7);n=normalize(n+T*(g1-.5)*.12+vec3(0.,1.,0.)*((g2-.5)*.20+.03*sin(q.x*7.+g1*9.)));} // tirai, tirai tipis, lantai yang samar, dan tiap lembar kaca duduk sedikit miring
 else if(m==2){float s=fract(q.y/.055),nd=max(1.,floor(ip.x/.5+.5)),lx=fract(q.x/ip.x*nd),x=min(lx,1.-lx)*ip.x/nd,r=max(garis(x,.05,px),garis(min(q.y,ip.y-q.y),.05,px));c=kus*mix(.72,mix(.35,1.05,smoothstep(.1,.6,s)),smoothstep(.03,.008,px));c=mix(c,kus*.95,r);c*=1.-.6*garis(x,.006,px);}
 else if(m==3){float nd=ip.x>1.2?2.:1.,lx=fract(q.x/ip.x*nd)*ip.x/nd,w=ip.x/nd;vec2 pn=vec2(min(lx,w-lx),abs(fract(q.y/ip.y*3.)-.5)*ip.y/3.);float r=smoothstep(.09,.10+px,pn.x)*smoothstep(ip.y/6.-.05,ip.y/6.-.06-px,pn.y);c=kus*(.80+.10*r)*(1.+.3*al);c*=1.-.35*(smoothstep(.07,.09,pn.x)-smoothstep(.10,.12,pn.x))*smoothstep(.02,.006,px);c*=1.-.7*garis(min(lx,w-lx),.005,px);c=mix(c,vec3(.75,.68,.45),smoothstep(.03+px,.03,length(vec2(lx-w+.07,q.y-ip.y*.52))));}
 else if(m==4){vec2 g=abs(fract(p/vec2(.16,.15))-.5);float r=smoothstep(.30-px*4.,.30+px*4.,max(g.x,g.y));c=mix(vec3(.06,.06,.06),kus,mix(.55,r,smoothstep(.09,.03,px)));kc=1.;}
 else{float s=fract(q.y/.09);c=kus*mix(.92,.70+.4*sin(s*3.1416),smoothstep(.05,.015,px))*(1.+.25*al);c=mix(c,vec3(.33,.22,.17),smoothstep(.12,.4,al+bc)*.3);kilap=.2;}
 float dal=1.-.45*exp(-max(min(o.x,o.y),0.)*14.);a=mix(mix(kus*(1.+.2*bt),kus*vec3(.62,.61,.60),dlm),c*dal,kc);a*=1.-.35*garis(abs(te-K),.006,px);if(m!=4&&m!=5){float kf=(1.-dlm)*smoothstep(.04,.012,px);a*=1.+kf*(.16*smoothstep(.45,.0,te/K)-.22*smoothstep(.62,1.,te/K)-.16*step(p.y,K)+.10*step(S.y-p.y,K));} // kusen berpingul: tepi luar kena cahaya, tepi dalam berbayang
 terang=mix(1.,sz>0.?kena:0.,kc);
 if(rf*kc>.0){cermin=rf*kc*1.5;F0=.20;kasar=.02;kilap=.8*rf*kc;tajam=400.;}}
else if(beton){ // cetakan 2,4 x 1,2 m: tiap tuangan beda nada, lubang pengikat, air hujan membawa lumut hitam dan kapur turun dari tepi atas
 vec2 g=M/vec2(2.4,1.2);float h=acak(floor(g)+5.),h2=acak(vec2(floor(M.y/3.6),floor(M.x/2.4)*.13)),y=max(M.y,0.);a=mix(a,vec3(dot(a,vec3(.33))*.75+.13)*vec3(1.03,1.,.95),.55);a=min(a,vec3(.70,.69,.66));a*=1.+.10*(h-.5)*smoothstep(.45,.2,p0)+.10*(h2-.5);
 if(p0<.2){vec2 c=min(fract(g),1.-fract(g))*vec2(2.4,1.2);a*=1.-.34*max(garis(c.x,.014,px),garis(c.y,.010,px))*smoothstep(.2,.13,p0);}
 if(px<.03){vec2 l=abs(fract(M/vec2(.6,.6))-.5)*.6;a*=1.-.45*smoothstep(.022,.014,length(l))*smoothstep(.03,.012,px);}
 float w=smoothstep(-.02,.30,al*.95+bc*.6)*exp(-y*.36);a*=1.+.24*bc+.14*al+.12*bt;a=mix(a,a*vec3(.62,.63,.61),w*.42);a=mix(a,vec3(.72,.70,.65),smoothstep(.22,.42,al-bc*.5)*exp(-y*.22)*.30);a=mix(a,a*vec3(.86,.82,.75),smoothstep(3.2,7.,y+bc*4.)*.28);a*=1.-.35*D.a*smoothstep(.07,.02,px)*smoothstep(-.18,.10,bc);}
else if(tol){float u=M.y-16.;a=aspal(a,vec2(M.x,u-1.9),3.75,G,D,px);kilap=.10+.16*smoothstep(.45,.15,abs(abs(fract((u-1.9)/3.75)-.5)-.24)*3.75);tajam=9.;}
else if(lantai){ // semen: tiap cor 3 m beda nada, bekas sapuan, retak halus, rumput hanya di sebagian retakan, bercak air dan oli, debu tanah terkumpul di cekungan
 float h=acak(floor(M/3.)+31.),s=0.;if(dekat){vec2 c=abs(fract(M/3.+.5)-.5)*3.;s=max(garis(c.x,.009,px),garis(c.y,.009,px));}float hl=0.;if(px<.03)hl=(texture2D(kotorT,M*.83+.21).r-.5)*smoothstep(.03,.012,px);a*=(.88+.10*(h-.5)+.14*bc+.08*al+.18*bt+.08*(D.g-.5)+.14*hl)*vec3(1.,.99,.965);a*=1.-.28*s;
 float r=D.a*smoothstep(-.12,.1,bc);a=mix(a,a*.6,r*.35*smoothstep(.2,.05,px));a=mix(a,vec3(.30,.34,.19)*(.8+bt),smoothstep(.45,.9,max(D.a,s)+al*.4)*smoothstep(.0,.16,bc)*.38);
 a=mix(a,vec3(.54,.48,.38)*(1.+.4*bt),smoothstep(.02,.34,(D.r-.5)*.7-bc*.4+al*.25+hl*.3)*.14);a=mix(a,a*vec3(.74,.73,.71),smoothstep(.10,.30,bc*.8+(D.r-.5)*.55+hl*.35)*.20);}
else if(silo){ // debu semen abu di bawah tutup, karat tipis turun dari cincin las tiap 1,65 m
 float k=fract(M.y/1.65),w=smoothstep(.08,.36,al+bc*.4);float bs=floor(M.y/1.65),sj=abs(fract(M.x/2.33+bs*.41)-.5)*2.33;a=mix(a,vec3(1.18,1.18,1.155),.85);a*=1.+.10*bc-.12*exp(-M.y*.45)*(1.+al*2.);a*=1.-.45*smoothstep(.035+px*.5,.0,min(k,1.-k)*1.65)*min(1.,.09/max(px,.01));a*=1.-.22*smoothstep(.02+px*.5,.0,sj)*min(1.,.05/max(px,.01));a=mix(a,a*vec3(.84,.76,.68),w*(1.-k)*.26);a*=1.-.07*smoothstep(.0,.35,al)*exp(-k*2.);
 kilap=.32;tajam=40.;cermin=.7;F0=.06;kasar=.4;n=normalize(n+vec3(0.,1.,0.)*(smoothstep(.12,.0,k)-smoothstep(.88,1.,k))*.12);}
else if(kain){ // cucian: lipatan tegak yang makin dalam ke bawah, motif menurut kode, tepi bawah berjahit
 int m=int((vK-.15)*1000.+.5);float hs=vU.x*6.2832,gf=smoothstep(.055,.012,px),A=.30+.75*min(M.y,.9),q1=M.x*37.+hs+bc*11.+M.y*(hs-3.)*.8,q2=M.x*68.-hs*3.+bc*17.,lp=.62*sin(q1)+.38*sin(q2);float lm=dot(a,vec3(.3,.55,.15));vec3 pc=mix(vec3(.74,.72,.66),a*.55,step(.5,lm));
 if(m==1){float s=abs(fract(M.y/.062+hs)-.5);a=mix(a,pc,mix(.36,smoothstep(.30-px*8.,.30+px*8.,s),smoothstep(.04,.012,px))*.62);}
 else if(m==2){vec2 g=abs(fract(M/vec2(.115,.125)+hs)-.5),k=smoothstep(.24-px*4.,.24+px*4.,g),l=smoothstep(.045,.02,abs(g-.12));float f=smoothstep(.06,.015,px);a*=mix(.74,(.58+.42*k.x)*(.62+.38*k.y),f);a=mix(a,pc,max(l.x,l.y)*.35*f);}
 else if(m==3){vec2 g=M/.105;g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-.5;float r=length(c),an=atan(c.y,c.x),f=smoothstep(.035,.010,px),b=smoothstep(.05,.0,abs(r-.30-.09*cos(an*4.)))+smoothstep(.10,.06,r);a=mix(a*vec3(.80,.70,.60),vec3(.70,.60,.44),mix(.30,min(b,1.),f)*.55);}
 else if(m==4){float s=smoothstep(.02,.012,abs(abs(vU.y-.86)-.035));a=mix(a,pc,s*.55*smoothstep(.05,.02,px));a*=1.+.16*bt;}
 a=mix(a,vec3(dot(a,vec3(.33)))+.03,.10+.10*smoothstep(-.1,.2,bc));a*=1.+.10*bc+(.21*lp-.05)*A*gf;a*=1.-.14*smoothstep(.955,.965,vU.y)*smoothstep(.985,.975,vU.y)*smoothstep(.012,.005,px);
 n=normalize(n+T*(.62*cos(q1)+.50*cos(q2))*.78*A*gf);}
else if(plastik){bool doff=vK>.1725;float y=M.y,lm=dot(a,vec3(.3,.55,.15)),db=clamp(smoothstep(.34,.0,y+bc*.5)*.42+smoothstep(.55,.95,n0.y)*(.16+.7*max(bc,0.)),0.,.6); // plastik lama: warna memutih kena matahari, debu di kaki dan bidang atas, aliran kotor
 a=mix(a,vec3(lm)*.8+.14,.08+.12*clamp(bc+.3,0.,1.));a*=1.+.12*bc+.08*al+.10*bt;a*=1.-.10*smoothstep(.10,.34,al+bc*.4);float ks=floor(vU.x/10.);vec2 c=vec2(vU.x-ks*10.-5.,vU.y);float e=max(fwidth(vU.x),fwidth(vU.y)),rr=length(c);
 if(ks>.5&&ks<1.5){a*=1.-.45*garis(abs(rr-.87),.028,e)+.12*smoothstep(.88,.93,rr);float tb=length(c-vec2(.42,.22));a*=1.-.5*garis(abs(tb-.15),.022,e)+.10*smoothstep(.15,.12,tb);a*=1.-.10*smoothstep(.55,.0,rr);} // tutup: alur keliling, bibir, sumbat
 else if(ks>1.5&&ks<3.5){ // mulut ember dan pot: garis pandang dilanjutkan ke dalam tabung sampai dinding atau dasarnya
  float lr=ks<2.5?.90:.84;vec3 w0=a;a*=1.10;vec2 du=dFdx(c),dp=dFdx(vP.xz);float dd=dot(dp,dp);if(dd<1e-9){du=dFdy(c);dp=dFdy(vP.xz);dd=max(dot(dp,dp),1e-10);}
  vec2 k=vec2(dot(du,dp),du.y*dp.x-du.x*dp.y)/dd,w=v.xz/max(v.y,.12),z=vec2(k.x*w.x-k.y*w.y,k.x*w.y+k.y*w.x);float A=max(dot(z,z),1e-4),b1=dot(c,z),t=(b1+sqrt(max(b1*b1-A*(min(rr*rr,lr*lr)-lr*lr),0.)))/A,dm=ks<2.5?.24:.035;
  vec3 dl=w0*(.16+.55*exp(-min(t,dm)*(ks<2.5?9.:16.))),ds=ks<2.5?w0*.17:vec3(.21,.155,.11)*(1.+1.2*bt+.8*(D.r-.5));float mk=smoothstep(lr+e,lr-e,rr);a=mix(a,mix(dl,ds,smoothstep(dm-.004,dm+.004,t)),mk);db*=1.-mk;doff=doff||mk>.5;}
 else if(ks>3.5&&ks<4.5){float y=c.y,p=smoothstep(.02,.006,px);a*=1.+p*(.13*smoothstep(.040,.034,y)-.40*smoothstep(.036,.042,y)*smoothstep(.075,.045,y)-.25*garis(abs(y-.004),.003,px));n=normalize(n+vec3(0.,1.,0.)*p*(.5*smoothstep(.014,.0,y)-.4*smoothstep(.024,.036,y)*step(y,.040)));}
 else if(ks>4.5&&ks<5.5){float y=min(abs(c.y-.34),abs(c.y-.68)),s=min(abs(c.y-.352),abs(c.y-.692)),p=smoothstep(.03,.008,px);a*=1.+p*(.16*smoothstep(.026,.012,y)-.28*garis(abs(y-.03),.010,px*1.2))-p*.35*smoothstep(.955,.965,c.y)*smoothstep(.985,.975,c.y);n=normalize(n+vec3(0.,1.,0.)*p*.28*smoothstep(.03,.012,y)*(s<y?1.:-1.));} // dua gelang drum dan bibir tutup
 else if(ks>5.5&&ks<6.5){float q=c.y/.17,p=smoothstep(.06,.02,px)*smoothstep(.06,.12,c.y)*smoothstep(1.03,.98,c.y);a*=1.-p*.20*smoothstep(.30,.0,fract(q));n=normalize(n+vec3(0.,1.,0.)*p*.45*cos(q*6.2832));}
 a=mix(a,vec3(.50,.45,.37)*(.55+.6*lm),db*.5);if(!doff){kilap=.26*(1.-db);tajam=26.;cermin=.55*(1.-db);kasar=.55;}}
else if(daun){ // tanaman pot: 1 melengkung, 2 lebar bertangkai, 3 lidah mertua
 float x=abs(vU.x),y=vU.y,e=max(fwidth(vU.x),.001),p=smoothstep(.9,.25,e);vec3 h=a;a*=.50+.62*smoothstep(.0,.55,y);
 if(vK<.188){a*=1.+p*(.10*sin(vU.x*15.)*smoothstep(.5,.2,e));a=mix(a,h*1.55+.05,p*garis(x,.13,e)*.55);a=mix(a,vec3(.50,.42,.20),smoothstep(.90,1.,y+bc*.3)*.6);}
 else if(vK<.192){float bl=smoothstep(.40,.50,y),s=abs(fract((y-.16*x)*15.)-.5);a*=1.+p*bl*(.22*smoothstep(.10,.32,s)-.12);a=mix(a,h*1.7+.05,p*max(garis(x,.07,e),bl*garis(s,.07,fwidth(y)*15.)*.45)*.7);a=mix(a,h*vec3(1.2,1.1,.8),1.-bl);a*=1.+.10*vU.x*p;}
 else{float s=.5+.5*sin(y*34.+1.6*sin(vU.x*3.+y*9.)+M.x*2.);a=mix(a*vec3(.72,.80,.80),a*1.25+vec3(.05,.06,.05),smoothstep(.35,.75,s)*p+.4*(1.-p));a=mix(a,vec3(.60,.56,.26)*(.6+.5*y),smoothstep(.70,.78,x)*p*.85);}
 a*=1.+.25*bc;kilap=.16;tajam=22.;}
else if(terpal){ // gabah dijemur: tepinya melebar tidak rata, bekas garukan bergelombang, tipis di beberapa tempat sampai terpalnya terlihat
 float e=min((1.-abs(vU.x))*1.75,(1.-abs(vU.y))*2.1),ed=e-.33-.5*bc-.25*(D.r-.5)-.11*sin(M.x*1.9+M.y*.7+1.)-.09*sin(M.y*2.6-M.x*.8)-.04*sin(M.x*5.+M.y*7.),lm=dot(a,vec3(.3,.55,.15));
 float g=smoothstep(-.05-px,.11+px,ed+.10*bt),jl=M.x/1.25+.35*sin(M.y*1.1)+.8*bc,ji=floor(jl),jh=acak(vec2(ji,7.)),q=(M.y+(fract(jl)-.5)*(jh-.5)*.85+jh*.7+.035*sin(M.x*1.7+bc*4.)+.10*bc+.012*sin(M.x*6.1))/(.120+.035*fract(jh*7.7)),rk=smoothstep(-.12,.12,D.r-.5+bc*.5),gr=.5+.5*sin(q*6.2832)*smoothstep(.0,.10,min(fract(jl),1.-fract(jl))),tb=smoothstep(.0,.5,ed)*(.75+.8*bc+.3*(D.g-.5));
 a=mix(a,vec3(lm)*.8+.10,.25);a*=1.+.25*bc+.14*bt;a*=1.-.22*garis(abs(fract(M.x/.62)-.5)*.62,.012,px)-.18*garis(abs(fract(M.y/.71)-.5)*.71,.012,px);a=mix(a,vec3(.55,.49,.39),.18+.3*max(D.r-.5,0.));
 vec3 gb=vec3(.64,.545,.375)*(1.+.34*bc+.26*(D.r-.5)+.30*bt);float gk=smoothstep(.075,.02,px);gb*=1.+(gr-.55)*(.06+.13*rk)*gk;if(px<.012)gb*=1.+.42*(acak(floor(M/vec2(.011,.006)))-.5)*smoothstep(.012,.004,px);
 g*=1.-.45*smoothstep(.70,.95,1.-gr)*smoothstep(.45,.10,tb)*gk;a=mix(a,gb,g*.96);a*=1.-.25*smoothstep(.0,.05,ed+.06)*smoothstep(.10,.04,ed+.06);kilap=.12*(1.-g);tajam=18.;
 if(px<.035){float h=(.040*smoothstep(-.04,.22,ed+.10*bt)+.011*(gr-.5)*g*gk*(.4+.6*rk)+.012*(D.r-.5)*g),hx=dFdx(h),hy=dFdy(h);vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n0),r2=cross(n0,dx);float de=dot(dx,r1);vec3 gr3=(hx*r1+hy*r2)*sign(de)/max(abs(de),1e-9);gr3*=min(1.,.75/max(length(gr3),.001));n=normalize(n0-gr3*smoothstep(.035,.012,px));}} // tebal hamparan gabah: tepi tumpukan dan alur garukan ikut miring terhadap matahari
else if(mobil){float id=floor(vU.x/20.),ks=0.;vec2 c=vec2(vU.x-id*20.-10.,vU.y);int k=int(id+.5);float ax=abs(c.x); // k = bagian yang dilukis, lihat daftar kode di atas. ks = karet, plastik kusam, celah
if(vK>.32){a*=1.+.3*bc;vec3 dl=a;
 if(k==2){float t=abs(fract((c.x+5.535)/1.505+.5)-.5)*1.505,s=abs(fract((c.x+5.535)/.7525)-.5);ks=max(smoothstep(.055+px,.045,t),smoothstep(1.60+px,1.58,c.y));dl=mix(dl,vec3(.21,.17,.14),smoothstep(2.02+px,1.98,c.y+smoothstep(.26,.40,s)*.5)*.8);dl=mix(dl,vec3(.22,.23,.23),garis(abs(c.y-2.40),.012,px)*(1.-ks)*.8);ks=max(ks,garis(min(abs(c.x-4.465),abs(c.x-5.365)),.016,px));}
 else if(k==3||k==4){vec2 q=vec2(c.x*(1.+(c.y-1.35)*.06),c.y);float d=kotakb(q-vec2(0.,2.035),vec2(.99,.625),.10);ks=smoothstep(-px,px,d);dl=mix(dl,vec3(.25,.24,.22),smoothstep(1.68,1.60,c.y+.05*cos(c.x*3.))*.7);dl*=1.-.45*smoothstep(2.46,2.50,c.y);
  if(k==3)ks=max(ks,smoothstep(.014+px*.7,.006,min(ruas(q,vec2(.12,1.43),vec2(.80,1.60)),ruas(q,vec2(-.72,1.43),vec2(-.04,1.60))))*min(1.,.02/px));}
 else if(k==5){float d=kotakb(vec2(c.x*.95,(c.y-.5)*.86),vec2(.92,.405),.08);ks=smoothstep(-px,px,d);vec2 q=vec2(c.x*.95,c.y*.86);dl=mix(dl,vec3(.24,.23,.21),smoothstep(.20,.13,c.y+.04*cos(c.x*4.))*.7);dl=mix(dl,vec3(.17,.14,.12),smoothstep(.62,.56,c.y+.25*smoothstep(.18,.30,abs(ax-.45)))*.7);ks=max(ks,smoothstep(.014+px*.7,.006,min(ruas(q,vec2(.10,.05),vec2(.68,.20)),ruas(q,vec2(-.66,.05),vec2(-.08,.20))))*min(1.,.02/px));}
 else if(k==7){dl=mix(dl,vec3(.18,.15,.13),smoothstep(.48,.42,c.y+.3*smoothstep(.20,.32,abs(c.x+.22)))*.7);ks=max(garis(abs(c.x-.36),.014,px),smoothstep(.095+px,.085,c.y));}
 a=mix(dl,vec3(.045),ks);cermin=1.0*(1.-ks);F0=.20;kasar=.03;kilap=.9*(1.-ks);tajam=260.;}
else{float kt=vK<.28?.42:1.,ds=smoothstep(.05,.015,px);vec3 hit=vec3(.055),pu=vec3(.80,.80,.77);
 if(k==1||k==8||k==12){float r=length(c),e=max(fwidth(c.x),fwidth(c.y)),an=atan(c.y,c.x),R=k==1?.62:k==8?.66:.80;vec3 b=vec3(.075,.074,.072)*(1.+.35*garis(abs(r-(R+.97)*.5),.03,e)-.5*smoothstep(R+.05,R,r)),w;
  if(k==1){w=vec3(.37,.365,.35)*(1.-.55*c.y/R*smoothstep(.28,.55,r))*(1.-.35*smoothstep(.36,.31,r)*smoothstep(.24,.30,r));w=mix(w,hit*.6,smoothstep(.065+e,.05,length(vec2(r-.46,(fract(an*1.5915)-.5)*.6283*.46))));w=mix(w,vec3(.44,.43,.41)*(1.+.8*c.y),smoothstep(.20+e,.19,r));w=mix(w,vec3(.52,.51,.48),smoothstep(.034+e,.022,length(vec2(r-.29,(fract(an*1.2732)-.5)*.7854*.29)))*min(1.,.05/e));} // pelek cekung, sepuluh lubang, delapan baut
  else{float n5=k==8?5.:6.,sp=cos(an*n5),l=k==8?.10:.35;w=mix(vec3(.50,.51,.52),hit*.7,smoothstep(l-e*4.,l-.25-e*4.,sp)*smoothstep(.24,.28,r)*smoothstep(R-.06,R-.10,r));w*=1.-.25*smoothstep(.20,.17,r)*smoothstep(.10,.13,r);}
  w=mix(w,vec3(.55,.54,.51)*(1.+.3*c.y),smoothstep(R-.06-e,R-.04,r));a=mix(b,w,smoothstep(R+e,R-e,r));ks=mix(1.,.55,step(r,R));}
 else if(k>=2&&k<=4){a=mix(a,pu,smoothstep(.085+px*.5,.085-px*.5,abs(c.y-.99))*.95); // pita putih menyambung dari sisi, lewat sudut, sampai ke muka
  if(k==2){float d=length(c-vec2(c.x>0.?3.6:-3.4,.5));a*=1.-.40*ds*max(garis(abs(fract(c.x/1.505+.18)-.5)*1.505,.007,px)*step(c.y,.90),garis(abs(c.y-.895),.006,px));a*=1.-.7*garis(max(abs(abs(c.x-4.915)-.45),.52-c.y),.013,px);a*=1.+.12*smoothstep(.72+px,.70,d);a=mix(a,hit*.6,smoothstep(.65+px,.63,d));ks=smoothstep(.66,.64,d);a=mix(a,vec3(.14),smoothstep(.46+px,.45,c.y)*(1.-ks));}
  else{vec2 q=vec2(ax,c.y);float bm=smoothstep(.60+px*.5,.60-px*.5,c.y),gl=smoothstep(px*.5,-px*.5,kotakb(vec2(c.x,c.y-.765),vec2(.46,.095),.03)),l=kotakb(q-vec2(.79,.765),vec2(.20,.088),.04),rf=length(vec2(abs(ax-.79)-.095,c.y-.765));
   a=mix(a,vec3(.15,.15,.155),bm);a*=1.-.5*garis(abs(c.y-.605),.008,px);a=mix(a,mix(vec3(.09),mix(vec3(.05),vec3(.24),smoothstep(.2,.6,fract(c.y/.038))),ds),gl);a=mix(a,hit,smoothstep(.022+px*.5,.022-px*.5,l));
   a=mix(a,k==3?mix(vec3(.42,.43,.44),vec3(.93,.93,.90),smoothstep(.082,.035,rf)):mix(vec3(.55,.06,.05),vec3(.72,.10,.07),smoothstep(.08,.03,rf)),smoothstep(px*.5,-px*.5,l));a=mix(a,vec3(.80,.42,.10),smoothstep(px*.5,-px*.5,kotakb(q-vec2(1.10,.765),vec2(.07,.06),.03)));
   if(k==3)a=mix(a,vec3(.62,.62,.58),smoothstep(.055+px*.5,.05,length(q-vec2(.72,.50)))*bm);a*=1.-.35*garis(abs(c.y-1.13),.006,px);ks=max(bm,gl);}}
 else if(k==5){vec2 q=vec2(ax,c.y);float g=smoothstep(px*.5,-px*.5,kotakb(vec2(c.x,c.y+.40),vec2(.58,.125),.03)),l=kotakb(q-vec2(.79,-.40),vec2(.155,.115),.045),rf=length(q-vec2(.79,-.40));
  a*=1.-.40*garis(abs(c.y+.17),.007,px)*step(ax,1.05);a=mix(a,mix(vec3(.10),mix(vec3(.045),vec3(.27),smoothstep(.25,.6,fract(c.y/.048))),ds)*(1.+.6*garis(abs(ax-.0),.02,px)),g);a=mix(a,hit,smoothstep(.024+px*.5,.024-px*.5,l));a=mix(a,mix(vec3(.45,.46,.46),vec3(.94,.93,.89),smoothstep(.115,.04,rf)),smoothstep(px*.5,-px*.5,l));
  a=mix(a,vec3(.80,.42,.10),smoothstep(px*.5,-px*.5,kotakb(q-vec2(1.09,-.40),vec2(.075,.07),.03)));ks=g;}
 else if(k==6){float y=c.y;a=mix(vec3(.17),vec3(.60,.60,.57),smoothstep(.17,.17+px,y));a=mix(a,hit,smoothstep(px*.5,-px*.5,kotakb(vec2(c.x,y-.33),vec2(.30,.055),.03)));a=mix(a,hit,smoothstep(.055+px,.05,length(vec2(ax-.50,y-.33))));a*=1.-.35*smoothstep(.45,.5,y)-.3*garis(abs(y-.17),.01,px);a=mix(a,vec3(.70,.70,.66),smoothstep(.06+px*.5,.055,length(vec2(ax-.82,y-.33)))*.9);ks=.6;}
 else if(k==7){float d=kotakb(c-vec2(.01,-.06),vec2(.69,.90),.10);a*=1.-.70*garis(abs(d),.011,px);a*=1.-.22*garis(abs(c.y+.30),.012,px);float hd=kotakb(c-vec2(-.50,-.13),vec2(.09,.024),.015);a=mix(a,hit,smoothstep(px*.5,-px*.5,hd));a*=1.-.35*smoothstep(-.80,-.95,c.y);}
 else if(k==9){float t=abs(fract(c.x/.737+.5)-.5)*.737;a*=1.+.14*garis(abs(t-.012),.012,px)-.30*garis(abs(t-.034),.010,px);a=mix(a,vec3(.50,.50,.48),max(smoothstep(.10+px*.5,.10-px*.5,min(c.x,5.9-c.x)),smoothstep(2.40-px*.5,2.40+px*.5,c.y)));a=mix(a,vec3(.30,.29,.28),smoothstep(.14+px*.5,.14-px*.5,c.y));a*=1.-.35*garis(min(abs(c.y-.15),abs(c.y-2.39)),.010,px);kt*=.8;}
 else if(k==10){float t=abs(fract(c.x/.93+.5)-.5)*.93,y=c.y;a*=1.+.14*(acak(vec2(floor(y/.30),floor((c.x+.46)/.93)))-.5)*smoothstep(.12,.05,px);a*=1.-.55*garis(abs(fract(y/.30)-.5)*.30,.010,px);a=mix(a*(1.-.35*smoothstep(.085,.045,t)),a*1.12,smoothstep(.042+px*.5,.042-px*.5,t));a*=1.-.40*smoothstep(.12,.0,y)-.3*garis(abs(y-.13),.012,px);a*=1.+.12*smoothstep(1.42,1.44,y);ks=.45;} // bak kayu: papan mendatar dan tiang penguat
 else if(k==11){a*=1.-.65*garis(ax,.010,px);a=mix(a,vec3(.46),garis(abs(ax-.45),.022,px));a*=1.-.3*garis(abs(ax-.48),.012,px);a=mix(a,vec3(.40),max(smoothstep(1.13-px*.5,1.13+px*.5,ax),max(smoothstep(2.42-px*.5,2.42+px*.5,c.y),smoothstep(.09+px*.5,.09-px*.5,c.y))));a=mix(a,vec3(.20),smoothstep(px*.5,-px*.5,kotakb(vec2(ax-.36,c.y-1.05),vec2(.11,.025),.01)));}
 // y = tinggi dari tanah: lumpur kering di bawah, debu di bidang atas, karat dan semen berceceran
 float y=M.y,db=smoothstep(1.15,.15,y+bc*.9)*.62,ats=smoothstep(.55,.95,n.y)*(.14+.5*max(bc,0.))*.7;vec3 tn=vec3(.62,.57,.49);a*=1.+.14*bc+.07*bt-.13*smoothstep(.0,.3,al)*(1.-abs(n.y));float ko=clamp(db+ats,0.,.7)*kt*.45;if(k==1||k==12)ko*=.6;a=mix(a,tn*(.62+.5*dot(a,vec3(.33))),ko);a=mix(a,a*vec3(.72,.52,.40),smoothstep(.24,.46,al*.35+bc*.9)*.22*(kt-.3)*1.43);kilap=.5*(1.-ko)*(1.-ks);tajam=70.;cermin=(1.15-.55*kt)*(1.-ko)*(1.-ks);kasar=.18;}}
else{a*=1.+.13*bc+.08*bt;}
${PASANGFOTO()}#ifdef CAHAYA
float t=caTeduh(vP,n0)*terang,l=caBuka(vP+n0*.6)*(buka?.55+.45*terang:1.);float bw=smoothstep(.25,.9,-n0.y);vec3 L0=silo?FOTO_TEMBOK:vK>.94?FOTO_TEDUH:tembok||buka?mix(FOTO_TEMBOK,FOTO_TANAH,.45):mix(beton?mix(FOTO_TEDUH*1.15,FOTO_TEMBOK*1.12,clamp(dot(n0,CA_MATAHARI)*t*2.5,0.,1.)):FOTO_TEMBOK,FOTO_TANAH,smoothstep(.2,.8,abs(n0.y)));a=caFoto(a,L0*(1.-.5*bw),n,t,l);   // beton di sisi teduh dibandingkan dengan cahaya teduh, jadi pantulan langit dan tanah terbaca, sisi bawah menerima pantulan tanah terang di sekitarnya
#else
float t=terang,l=1.;a*=(.66+.46*clamp(dot(n,sunDir)*.85+.2,0.,1.)+.05*n.y)*(vB<0.?.5:1.);
#endif
if(kain||daun)a+=vC*SURYA*(.34*max(-dot(n0,sunDir),0.)*t);
if(cermin>0.){vec3 r=reflect(-v,seng?normalize(n0+(n-n0)*.35):n);float nv=max(dot(n,v),0.),F=clamp((F0+(1.-F0)*pow(1.-nv,5.))*cermin,0.,.85);vec3 R;if(kasar<.05)R=lingkung(r,kasar);else{R=pantulLangit(r,kasar);R=mix(kabut*vec3(.36,.38,.30),R,smoothstep(-.12,.10,r.y));}a=mix(a,R*(.35+.65*l),F);}
if(kilap>0.){float s=pow(max(dot(n,normalize(v+sunDir)),0.),tajam)*kilap*t;a+=SURYA*s*step(0.,dot(n0,sunDir));}
gl_FragColor=vec4(udara(min(a,vec3(1.15)),vP),1.);}
#endif
`;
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
  const GESER = 3,
    PUTARAN = 2 * Math.cos((8 * Math.PI) / 180) + 1,
    LEBIH = (9 * Math.PI) / 180;
  // sumber: Geo berisi titik, atau jaring yang titiknya dipakai bersama. isi(T, P) mengisi T.data mulai T.n
  function susunanJaring(scene, nama, bhn, sumber, batas, isi) {
    const eng = scene.getEngine(),
      T = {
        data: new Uint32Array(3e5),
        n: 0,
        muat(k) {
          if (T.n + k > T.data.length) {
            const b = new Uint32Array(((T.n + k) * 1.5) | 0);
            b.set(T.data);
            T.data = b;
          }
        },
      },
      mutu = (window.Mutu && Mutu.p && Mutu.p.jauh) || 1;
    const P = {
      cam: null,
      f: 0.001,
      mutu,
      x: 0,
      y: 0,
      z: 0,
      a: new Float64Array(9),
      sh: 0,
      ch: 1,
      sv: 0,
      cv: 1,
      terlihat(x, y, z, r) {
        if (!P.cam) return true;
        x -= P.x;
        y -= P.y;
        z -= P.z;
        const a = P.a,
          s = a[0] * x + a[1] * y + a[2] * z,
          t = a[3] * x + a[4] * y + a[5] * z,
          m = a[6] * x + a[7] * y + a[8] * z;
        r += GESER;
        return m > -r && Math.abs(s) * P.ch - m * P.sh < r && Math.abs(t) * P.cv - m * P.sv < r;
      },
      jarakBola(x, y, z, r) {
        return P.terlihat(x, y, z, r) ? Math.max(0, Math.hypot(x - P.x, y - P.y, z - P.z) - r * 0.4) : -1;
      },
    };
    const buat = i => {
      const g = new BABYLON.Geometry(nama + '-titik' + i, scene),
        m = new BABYLON.Mesh(nama + (i || ''), scene);
      if (sumber.getVertexBuffer)
        for (const k of ['position', 'normal', 'color', 'uv', 'uv2'])
          g.setVerticesBuffer(sumber.getVertexBuffer(k));
      else {
        const d = new BABYLON.VertexData();
        d.positions = new Float32Array(sumber.p);
        d.normals = new Float32Array(sumber.n);
        d.colors = new Float32Array(sumber.c);
        d.uvs = new Float32Array(sumber.u);
        d.uvs2 = new Float32Array(sumber.w);
        d.applyToGeometry(g);
        sumber = g;
      }
      g.setIndices(new Uint32Array(3), sumber.p ? sumber.p.length / 3 : sumber.getTotalVertices(), true);
      g.applyToMesh(m);
      m.hasVertexAlpha = false;
      m.isPickable = false;
      m.material = bhn;
      m.isVisible = false;
      m.setBoundingInfo(batas);
      return m;
    };
    const S = [0, 1].map(i => ({
      m: buat(i),
      sah: false,
      pakai: 0,
      f: 0,
      x: 0,
      y: 0,
      z: 0,
      a: new Float64Array(9),
    }));
    let jam = 0;
    eng.onContextRestoredObservable.add(() => {
      for (const q of S) q.sah = false;
    });
    const unggah = s => {
        T.n = 0;
        isi(T, P);
        if (T.n) eng.updateDynamicIndexBuffer(s.m.geometry.getIndexBuffer(), T.data.subarray(0, T.n));
        s.m.subMeshes[0].indexCount = T.n;
        s.m._isi = T.n;
        if (S.uji) s.m._ix = T.data.slice(0, T.n);
      },
      tampil = s => {
        for (const q of S) q.m.isVisible = q === s && q.m._isi > 0;
      };
    return {
      mesh: S.map(s => s.m),
      uji() {
        S.uji = 1;
      },
      semua() {
        P.cam = null;
        unggah(S[0]);
        tampil(S[0]);
      },
      pilih(t0) {
        const c = scene.activeCamera;
        if (!c) return;
        const v = c.getViewMatrix(true).m,
          a = P.a,
          p = c.globalPosition,
          tg = Math.tan(c.fov / 2),
          f = (2 * tg) / eng.getRenderHeight(),
          as = eng.getAspectRatio(c);
        for (let i = 0; i < 3; i++) {
          a[i] = v[i * 4];
          a[3 + i] = v[i * 4 + 1];
          a[6 + i] = scene.useRightHandedSystem ? -v[i * 4 + 2] : v[i * 4 + 2];
        }
        jam++;
        let s = null;
        for (const q of S) {
          if (
            !q.sah ||
            Math.abs(q.f / f - 1) > 0.08 ||
            Math.abs(q.as - as) > 0.02 ||
            (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2 > GESER * GESER
          )
            continue;
          let t = 0;
          for (let i = 0; i < 9; i++) t += a[i] * q.a[i];
          if (t > PUTARAN) {
            s = q;
            break;
          }
        }
        if (!s || (t0 !== undefined && !(Math.abs(t0 - s.t) < 0.2))) {
          // t0 = jam lalu lintas. Tiap daftar punya jamnya sendiri, karena layar HP dan kamera utama memakai daftar yang berbeda
          s ||= S[0].pakai < S[1].pakai ? S[0] : S[1];
          s.sah = true;
          s.t = t0;
          s.f = f;
          s.as = as;
          s.x = P.x = p.x;
          s.y = P.y = p.y;
          s.z = P.z = p.z;
          s.a.set(a);
          P.cam = c;
          P.f = f;
          const h = Math.min(1.5, Math.atan(tg * as) + LEBIH),
            w = Math.min(1.5, Math.atan(tg) + LEBIH);
          P.sh = Math.sin(h);
          P.ch = Math.cos(h);
          P.sv = Math.sin(w);
          P.cv = Math.cos(w);
          unggah(s);
        }
        s.pakai = jam;
        tampil(s);
      },
    };
  }
  const SERAGAM = ['viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah', 'titik'];
  function awalUdara(m) {
    m.backFaceCulling = false;
    m.setVector3('eye', new BABYLON.Vector3(0, 0, 0));
    m.setFloat('udaraArah', 0);
    m.setFloat('titik', 0.0005);
    m.setFloat('haze', 0.00085);
    m.setFloat('fogD', 0.0001);
    m.setFloat('fogK', 0.03);
    m.setVector3('sunDir', new BABYLON.Vector3(0.5, 0.78, 0.38));
    m.setColor3('kabut', new BABYLON.Color3(0.78, 0.81, 0.84));
    return m;
  }
  function bahan(scene, atlas, { bergerak = false } = {}) {
    const S = BABYLON.Effect.ShadersStore,
      n = bergerak ? 'kendaraan' : 'bangunan';
    S.bangunanVertexShader = VS;
    S.kendaraanVertexShader = VK;
    S.bangunanFragmentShader = S.kendaraanFragmentShader = FS();
    const m = new BABYLON.ShaderMaterial(n, scene, n, {
      attributes: ['position', 'normal', 'color', 'uv', 'uv2'],
      uniforms: SERAGAM,
      samplers: ['atlasT', 'kotorT', ...(window.Bahan ? ['bahanT'] : []), ...(bergerak ? ['letakT'] : [])],
    });
    if (window.Bahan) m.setTexture('bahanT', Bahan.tekstur(scene));
    m.setTexture('atlasT', atlas);
    m.setTexture('kotorT', kotor(scene));
    return awalUdara(m);
  }
  function atlas(scene, url, siap) {
    const t = new BABYLON.Texture(url, scene, false, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE, siap);
    t.wrapU = t.wrapV = 0;
    t.anisotropicFilteringLevel = 8;
    return t;
  }

  // ---------- benda kecil di sawah dan bukit ----------
  // Gubuk sawah: empat tiang kayu, panggung bambu, atap seng tua atau terpal. Ukuran luar w x d, tinggi puncak h
  function gubuk(g = new Geo(), w = 2.6, d = 3.2, h = 2.8, bibit = 1) {
    const R = rng(bibit * 31 + 7),
      X = w / 2 - 0.15,
      Z = d / 2 - 0.2,
      k = [0.36, 0.3, 0.24],
      e = h - 0.55,
      terpal = R() < 0.3,
      sel = terpal ? 'px' : pilih(R, ['m0', 'z1', 'z5', 'w1']),
      t = terpal
        ? pilih(R, [
            [0.24, 0.42, 0.58],
            [0.5, 0.45, 0.34],
          ])
        : [0.95, 0.92, 0.88],
      p = 0.75,
      m = (h - e) / Z,
      b = Z + 0.35;
    for (const [x, z] of [
      [-X, -Z],
      [X, -Z],
      [X, Z],
      [-X, Z],
      [-X, 0],
      [X, 0],
    ])
      g.batang([x, -1.2, z], [x, z ? e : h - 0.1, z], 0.11, k, 4, 0.6);
    for (const z of [-Z, Z]) g.batang([-X, e, z], [X, e, z], 0.08, k, 3, 0.5);
    for (const x of [-X, X]) {
      g.batang([x, e, -Z], [x, e, Z], 0.08, k, 3, 0.5);
      g.batang([x, 1.25, -Z], [x, 1.25, Z], 0.06, k, 3, 0.4);
    }
    g.kotak(0, p - 0.1, 0, w - 0.2, 0.1, d - 0.3, 'ky', {
      ot: { t: [1.15, 1.12, 1.05] },
      t: [0.8, 0.8, 0.8],
      uk: 1,
    });
    g.q([-X, 1.4, -Z], [X, 1.4, -Z], [X, p, -Z], [-X, p, -Z], 'ky', { t: [0.9, 0.88, 0.82], uk: 1 });
    const a = X + 0.3,
      y = h - m * b;
    for (const s of [1, -1])
      s > 0
        ? g.q([-a, h, 0], [a, h, 0], [a, y, b], [-a, y, b], sel, { t, uk: 2.4 })
        : g.q([a, h, 0], [-a, h, 0], [-a, y - 0.06, -b], [a, y - 0.06, -b], sel, {
            t: t.map(v => v * 0.93),
            uk: 2.4,
          });
    g.batang(
      [-a, h + 0.02, 0],
      [a, h + 0.02, 0],
      0.12,
      t.map(v => v * 0.6),
      3,
      0.6,
    );
    g.kotak(X * 0.4, p, -Z * 0.3, 0.7, 0.45, 0.5, 'px', { t: [0.62, 0.6, 0.52], uk: 0.4 });
    return g;
  }
  // Menara listrik rangka baja setinggi h, alas l x l, tiga pasang lengan sepanjang x. menara.lengan = titik gantung kabel [x, y] per bagian tinggi
  const LENGAN = [
    [0.7, 0.125],
    [0.81, 0.105],
    [0.92, 0.088],
  ];
  function menara(g = new Geo(), h = 38, l = 7, hemat = 0) {
    const w = [0.6, 0.62, 0.63],
      P = y => (l / 2) * Math.max(0.13, y < 0.62 ? 1 - 0.8 * (y / 0.62) : 0.2 - (0.05 * (y - 0.62)) / 0.38),
      T = [0, 0.14, 0.27, 0.39, 0.5, 0.6, 0.7, 0.79, 0.88, 0.94],
      S = [
        [1, 1],
        [1, -1],
        [-1, -1],
        [-1, 1],
      ];
    for (const [i, j] of S) {
      g.batang([(i * l) / 2, -2.5, (j * l) / 2], [i * P(0.62), h * 0.62, j * P(0.62)], 0.24, w, 4, 3);
      g.batang([i * P(0.62), h * 0.62, j * P(0.62)], [i * P(0.94), h * 0.94, j * P(0.94)], 0.17, w, 4, 2.4);
      g.batang([i * P(0.94), h * 0.94, j * P(0.94)], [0, h, 0], 0.12, w, 3, 1.6);
      g.kotak((i * l) / 2, -1.5, (j * l) / 2, 0.8, 1.8, 0.8, 'px', { t: BETON });
    }
    for (let k = 0; k < T.length - 1; k++)
      for (let q = 0; q < 4; q++) {
        const [a, b] = S[q],
          [c, d] = S[(q + 1) % 4],
          p0 = P(T[k]),
          p1 = P(T[k + 1]),
          y0 = T[k] * h,
          y1 = T[k + 1] * h;
        g.batang([a * p0, y0, b * p0], [c * p1, y1, d * p1], 0.1, w, 3, 1.4);
        if (hemat) continue;
        g.batang([c * p0, y0, d * p0], [a * p1, y1, b * p1], 0.1, w, 3, 1.4);
        g.batang([a * p1, y1, b * p1], [c * p1, y1, d * p1], 0.09, w, 3, 1.2);
      }
    for (const [f, r] of LENGAN)
      for (const s of [1, -1]) {
        const y = f * h,
          x = s * r * h,
          p = P(f);
        for (const z of [1, -1]) {
          g.batang([s * p, y, z * p], [x, y, 0], 0.13, w, 3, 1.8);
          g.batang([s * p, y + 0.045 * h, z * p], [x, y, 0], 0.1, w, 3, 1.5);
        }
        g.batang([x, y, 0], [x, y - 0.035 * h, 0], 0.16, [0.42, 0.3, 0.26], 4, 0.9);
      }
    return g;
  }
  // Gudang umum beratap pelana, sisi panjang d. Warna atap menentukan seng biru, abu-abu, atau karat
  function gudangUmum(g = new Geo(), w = 18, d = 30, h = 8, warna = [0.4, 0.55, 0.72]) {
    const b = warna[2] - warna[0],
      biru = b > 0.06,
      o = {
        t: biru ? P1 : [0.86, 0.86, 0.84],
        sisi: biru ? 'pw' : 'dv',
        atap: biru ? 'pb' : b < -0.1 ? 'pa' : 'bk',
        lis: 0,
        akar: -3,
        ob: 0.5,
        os: 0.5,
      },
      e = h * 0.8;
    if (!biru && b >= -0.1) o.atap = 'z6';
    o.atap2 = o.atap;
    o.ta = biru ? [0.96, 0.97, 1] : [0.95, 0.95, 0.94];
    g.dalam(0, 0, 1.5707963, () => {
      badan(g, 0, 0, d, w, e, o);
      pelana(g, 0, 0, d, w, e, h, o);
    });
    const p = Math.min(5, w * 0.3),
      t = Math.min(4.6, e * 0.7);
    g.q(
      [-p / 2, t, d / 2 + 0.06],
      [p / 2, t, d / 2 + 0.06],
      [p / 2, 0, d / 2 + 0.06],
      [-p / 2, 0, d / 2 + 0.06],
      'px',
      { t: [0.2, 0.21, 0.22], gelap: 1.3 },
    );
    return g;
  }

  // ---------- benda kecil di sekitar rumah (semuanya dari video), murah: 10 sampai 40 segitiga ----------
  // Warna cucian yang sudah sering dijemur: pudar, kebanyakan putih kusam, biru tua, abu, dan cokelat
  const CUCIAN = [
    [0.76, 0.75, 0.71],
    [0.25, 0.3, 0.4],
    [0.5, 0.25, 0.24],
    [0.62, 0.55, 0.4],
    [0.27, 0.27, 0.29],
    [0.42, 0.5, 0.46],
    [0.8, 0.79, 0.75],
    [0.54, 0.45, 0.5],
    [0.47, 0.55, 0.62],
  ];
  function jemuran(g, R) {
    const w = 2.4 + R() * 1.4,
      k = [0.42, 0.38, 0.32];
    for (const x of [-w / 2, w / 2]) {
      g.batang([x, -0.3, 0], [x, 1.75, 0], 0.045, k, 4, 0.35);
      g.batang([x, 1.7, -0.22], [x, 1.7, 0.22], 0.035, k, 3, 0.3);
    }
    const tali = (x, z) => 1.7 - 0.07 * (1 - ((2 * x) / w) ** 2);
    for (const z of [-0.18, 0.18]) {
      for (let i = 0; i < 4; i++) {
        const a = -w / 2 + (w * i) / 4,
          b = a + w / 4;
        g.batang([a, tali(a), z], [b, tali(b), z], 0.012, [0.8, 0.8, 0.78], 3, 0.3);
      }
      // Tiap helai: kisi yang melendut di tali, lipatan dan motifnya dihitung di shader. S = acak sendiri, supaya urutan R (letak benda sesudahnya) tidak berubah
      for (let x = -w / 2 + 0.12 + R() * 0.2; x < w / 2 - 0.4;) {
        const baju = R() < 0.6,
          l = baju ? 0.42 + R() * 0.14 : 0.5 + R() * 0.45,
          h = baju ? 0.55 + R() * 0.2 : 0.6 + R() * 0.55,
          t0 = pilih(R, CUCIAN),
          f = R() * 6,
          S = rng((f * 1e6) | 0),
          hs = S(),
          e = 0.94 + S() * 0.1,
          t = t0.map(v => v * e),
          x0 = x + l / 2,
          jenis = S();
        const helai = (nu, nv, kiri, kanan, y0, y1, z1, m, o = {}) =>
          g.kisi(
            nu,
            nv,
            (u, v) => {
              const X = kiri(v) + (kanan(v) - kiri(v)) * u;
              return [
                x0 + X,
                tali(x0 + X * 0.9) - y0 - (y1 - y0) * v * (1 + 0.035 * Math.sin(X * 11 + f)),
                z + z1 + v * (0.035 * Math.sin(X * 15 + f) + 0.03 * Math.sin(f)) + (o.z || 0) * v,
              ];
            },
            t,
            0.15 + m * 0.001,
            0.5,
            {
              n: (u, v) => [-0.35 * v * Math.cos((kiri(v) + (kanan(v) - kiri(v)) * u) * 15 + f), 0.05, 1],
              uv: (u, v) => [hs, v],
              w: (u, v, p) => [p[0] + hs * 50, y0 + (y1 - y0) * v],
            },
          );
        if (baju) {
          const a = l / 2,
            m = S() < 0.3 ? 1 : 0,
            balik = S() < 0.45,
            pj = S() < 0.3,
            b = a * (balik ? 1.04 : 0.98),
            yb = balik ? 0 : 0.02;
          helai(
            3,
            2,
            v => -a - (b - a) * v,
            v => a + (b - a) * v,
            0,
            h,
            0,
            m,
          ); // badan baju, sebagian dijepit terbalik di ujung bawahnya
          for (const s of [-1, 1]) {
            const p = pj ? h * 0.72 : 0.2,
              y = balik ? h * 0.97 - p * 0.25 : yb,
              lb = pj ? 0.055 : 0.085,
              m2 = s * (a - 0.035),
              k = s * (pj ? 0.05 : 0.1 + 0.04 * S());
            helai(
              1,
              1,
              v => m2 + k * v - lb + (balik ? 0 : 0.02 * s * v),
              v => m2 + k * v + lb,
              y,
              y + p,
              0.012,
              m,
              { z: 0.03 },
            );
          }
        } else if (jenis < 0.3 && l < 0.8) {
          const a = Math.min(0.24, l / 2),
            H = h * (S() < 0.35 ? 0.55 : 0.95);
          for (const s of [-1, 1])
            helai(
              2,
              2,
              v => (s > 0 ? 0.004 + 0.025 * v : -a - 0.01 * v),
              v => (s > 0 ? a + 0.01 * v : -0.004 - 0.025 * v),
              0,
              H,
              s * 0.006,
              0,
            );
        } // celana, dua kaki terpisah
        else {
          const m = jenis < 0.5 ? 4 : jenis < 0.74 ? 2 : jenis < 0.9 ? 3 : 1,
            a = l / 2,
            c = S();
          helai(
            3,
            2,
            v => -a + 0.02 * v,
            v => a - 0.03 * v * c,
            0,
            h,
            0.012,
            m,
          );
          helai(
            3,
            1,
            v => -a - 0.01 * v,
            v => a - 0.02 * v,
            0,
            h * (0.45 + 0.4 * c),
            -0.02,
            m,
            { z: -0.03 },
          );
        } // handuk, sarung, dan kain panjang dilipat di atas tali
        x += l + 0.06 + R() * 0.25;
      }
    }
  }
  function tumpukBata(g, R) {
    const w = 1.2 + R() * 1.1,
      d = 0.7 + R() * 0.4,
      h = 0.5 + R() * 0.5,
      b = R() < 0.65,
      t = b ? [0.7, 0.45, 0.36] : [0.66, 0.65, 0.61],
      k = b ? 0.01465 : 0.02265;
    g.kotak(0, -0.3, 0, w, h + 0.3, d, 'px', { t, k, gelap: 0.75, uk: 0.7 });
    g.kotak(w * 0.2, h, 0, w * 0.5, 0.22, d * 0.8, 'px', { t: t.map(v => v * 1.08), k, uk: 0.5 });
    if (R() < 0.6) g.kotak(-w * 0.8, -0.3, 0.3, 0.5, 0.42, 0.6, 'px', { t: t.map(v => v * 0.9), k, uk: 0.4 });
  }
  function antena(g, y, R) {
    const h = 1.6 + R() * 1.6,
      k = [0.5, 0.5, 0.5],
      r = R() * 3;
    g.batang([0, y - 0.6, 0], [0, y + h, 0], 0.06, k, 3, 0.45);
    const c = Math.cos(r),
      s = Math.sin(r);
    g.batang([-c * 0.6, y + h - 0.1, -s * 0.6], [c * 0.6, y + h - 0.1, s * 0.6], 0.04, k, 3, 0.35);
    for (const u of [-0.45, 0, 0.45])
      g.batang(
        [c * u - s * 0.4, y + h - 0.1, s * u + c * 0.4],
        [c * u + s * 0.4, y + h - 0.1, s * u - c * 0.4],
        0.03,
        k,
        3,
        0.3,
      );
  }

  // Barang rumah tangga. Semua berdiri di titik 0, menghadap +z, sisi -z menempel dinding
  const PLASTIK = [
      [0.56, 0.17, 0.15],
      [0.2, 0.32, 0.48],
      [0.2, 0.38, 0.29],
      [0.68, 0.53, 0.25],
      [0.76, 0.76, 0.72],
      [0.42, 0.27, 0.24],
    ],
    tutup = (g, x, y, z, r, n, t) => {
      for (let k = 1; k < n - 1; k++) {
        const p = j => [x + Math.cos((j / n) * 6.28318) * r, y, z + Math.sin((j / n) * 6.28318) * r];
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
          { t, n: [0, 1, 0], uk: r },
        );
      }
    };
  // Tabung dengan normal halus: r0 jari-jari kaki, buka = 0 bertutup, 1 ember terbuka, 2 pot berisi tanah. Bibir, tutup, dan kedalamannya dihitung di shader
  const tong = (g, x, z, r, h, t, y = 0, k = 0.17, r0 = r, buka = 0) => {
    if (r > 0.26)
      for (let q = 2; q < 5; q++)
        g.tabrak(
          ...[0, q, q + 1].map(j => [
            x + Math.cos((j / 7) * 6.28318) * r,
            y + h,
            z + Math.sin((j / 7) * 6.28318) * r,
          ]),
        );
    const C = 6.28318,
      n = r > 0.26 ? 14 : buka ? 12 : 8,
      a = y - (y ? 0 : buka ? 0.04 : 0.1),
      sd = buka ? 45 : r > 0.26 ? 55 : 5;
    g.kisi(
      n,
      1,
      (u, v) => {
        const R = v ? r : r0;
        return [x + Math.cos(u * C) * R, v ? y + h : a, z + Math.sin(u * C) * R];
      },
      t,
      k,
      r * 1.3,
      {
        n: u => [Math.cos(u * C), r > r0 ? -0.12 : 0, Math.sin(u * C)],
        uv: (u, v) => [sd, buka ? (1 - v) * h : v],
        w: (u, v) => [u * C * r + x * 3, v ? h : 0],
      },
    );
    const q = (u, v) => {
      const p = (Math.round((u * n) / 2) / n) * C;
      return v ? C - p : p;
    };
    g.kisi(n / 2, 1, (u, v) => [x + Math.cos(q(u, v)) * r, y + h, z + Math.sin(q(u, v)) * r], t, k, r, {
      n: () => [0, 1, 0],
      uv: (u, v) => [15 + 10 * buka + Math.cos(q(u, v)), Math.sin(q(u, v))],
      w: (u, v, p) => [p[0], h],
    });
  };
  // Kursi plastik: kaki siku meruncing, dudukan cekung, sandaran melengkung berlubang, tangan kursi melengkung turun ke depan
  function kursiPlastik(g, x, z, t) {
    g.datar(x, 0.45, z, 0.23, 0.23);
    const K = 0.17,
      D = t.map(v => v * 0.86),
      w = (u, v, p) => [p[0] * 1.3 + p[2] + x, p[1]];
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        for (const q of [0, 1])
          g.kisi(
            1,
            1,
            (u, v) => {
              const y = v ? -0.05 : 0.42,
                s = 1 + v * 0.17,
                b = (0.075 - 0.03 * v) * u;
              return [x + i * (0.215 * s - (q ? b : 0)), y, z + j * (0.21 * s - (q ? 0 : b))];
            },
            D,
            K,
            0.4,
            { n: () => (q ? [0, 0, j] : [i, 0, 0]), w },
          );
    g.kisi(1, 1, (u, v) => [x + (u - 0.5) * 0.46, 0.435 - 0.012 * v, z + (v - 0.5) * 0.46], t, K, 0.5, {
      n: (u, v) => [(0.5 - u) * 0.3, 1, (0.5 - v) * 0.3],
      w,
    });
    for (const [a, b, n] of [
      [
        [-0.23, 0.23],
        [0.23, 0.23],
        [0, 0, 1],
      ],
      [
        [0.23, 0.23],
        [0.23, -0.23],
        [1, 0, 0],
      ],
      [
        [-0.23, -0.23],
        [-0.23, 0.23],
        [-1, 0, 0],
      ],
    ])
      g.kisi(
        1,
        1,
        (u, v) => [x + a[0] + (b[0] - a[0]) * u, 0.43 - 0.055 * v, z + a[1] + (b[1] - a[1]) * u],
        D,
        K,
        0.4,
        { n: () => n, w },
      );
    const S = (a, h) => [
        x + 0.215 * a * (1 + 0.06 * h),
        0.44 + h * 0.4,
        z - 0.2 - 0.055 * (1 - a * a) - 0.085 * h,
      ],
      ns = a => [-a * 0.45, 0.15, 1];
    g.kisi(4, 1, (u, v) => S(u * 2 - 1, (v ? 0.74 : 1) - 0.07 * (2 * u - 1) ** 2 * (1 - v)), t, K, 0.5, {
      n: u => ns(u * 2 - 1),
      w,
    });
    for (let i = 0; i < 5; i++) {
      const a = -1 + i * 0.425,
        b = a + 0.3;
      g.kisi(1, 1, (u, v) => S(u ? b : a, v ? 0.01 : 0.75), t, K, 0.35, { n: u => ns(u ? b : a), w });
    }
    for (const s of [-1, 1])
      g.kisi(
        3,
        1,
        (u, v) => {
          const q = Math.round(u * 3),
            Y = [0.665, 0.665, 0.64, 0.43][q],
            Z = [-0.235, 0.04, 0.19, 0.225][q];
          return [x + s * (0.215 + 0.055 * v), Y, z + Z];
        },
        t,
        K,
        0.4,
        { n: u => (u > 0.7 ? [0, 0.4, 1] : [0, 1, 0.15]), w },
      );
  }
  // Tanaman pot. Satu daun = pita 2 atau 3 ruas; tulang daun, belang, dan tepinya di shader
  function daunPot(g, x, y, z, a, w, L, t, k, puntir = 0) {
    const c = Math.cos(a),
      s = Math.sin(a),
      n = L.length - 1,
      q = Math.cos(puntir),
      e = Math.sin(puntir);
    g.kisi(
      1,
      n,
      (u, v) => {
        const [d, h, l] = L[Math.round(v * n)],
          b = (u - 0.5) * 2 * l * w;
        return [x + c * d - (s * q - c * e) * b, y + h, z + s * d + (c * q + s * e) * b];
      },
      t,
      k,
      0.5,
      {
        n: (u, v) => {
          const [d0, h0] = L[Math.max(0, Math.round(v * n) - 1)],
            [d1, h1] = L[Math.min(n, Math.round(v * n) + 1)],
            l = Math.hypot(d1 - d0, h1 - h0) || 1,
            m = (h1 - h0) / l,
            o = (d1 - d0) / l,
            b = (u - 0.5) * 1.1;
          return [-c * m + s * b, Math.max(0.25, o) + 0.15, -s * m - c * b];
        },
        uv: (u, v) => [u * 2 - 1, v],
        w: (u, v) => [u * w * 2 + x * 7, v * 0.5],
      },
    );
  }
  function tanamanPot(g, x, y, z, r, m, H, A, S) {
    const j = S(),
      T = v => H.map((h, i) => h * v[i]);
    if (j < 0.4) {
      const t = T(S() < 0.4 ? [1.35, 1.12, 1.0] : [0.95, 1.0, 0.9]),
        n = 7 + ((S() * 2) | 0);
      for (let k = 0; k < n; k++) {
        const [a0, l0, q] = A[k % 6],
          a = k < 6 ? a0 : a0 + 0.5 + S(),
          l = l0 * (1.1 + 0.5 * S()),
          h = m * (0.42 + 0.4 * S());
        daunPot(
          g,
          x,
          y,
          z,
          a,
          0.02 + 0.01 * S(),
          [
            [0.02, 0, 0.7],
            [l * 0.38, h * 0.85, 1],
            [l * 0.95, h * (0.95 - 0.2 * S()), 0.85],
            [l * 1.55, h * (0.35 + 0.35 * S()), 0],
          ],
          t.map(v => v * q),
          0.186,
        );
      }
    } // melengkung keluar dan merunduk
    else if (j < 0.74) {
      const merah = S() < 0.35,
        t = T(merah ? [1.5, 0.72, 1.5] : S() < 0.5 ? [0.75, 0.92, 0.85] : [1.1, 1.08, 1]),
        n = 6 + ((S() * 3) | 0);
      for (let k = 0; k < n; k++) {
        const [a0, l0, q] = A[k % 6],
          dl = k % 3 === 2,
          a = k < 6 ? a0 : a0 + 0.55,
          l = l0 * (dl ? 0.45 : 1) + 0.03,
          h = m * (dl ? 0.8 : 0.42 + 0.28 * S()) + 0.06,
          p = 0.13 + 0.09 * S();
        daunPot(
          g,
          x,
          y,
          z,
          a,
          p * 0.42,
          [
            [0.01, 0, 0.1],
            [l * 0.55, h, 0.16],
            [l * 0.55 + p * 0.55, h + 0.03, 1],
            [l * 0.55 + p * 1.5, h - 0.05 - 0.06 * S(), 0],
          ],
          t.map(v => v * q),
          0.19,
        );
      }
    } // rumpun daun lebar bertangkai
    else {
      const t = T([1.05, 1.0, 1.5]),
        n = 6 + ((S() * 4) | 0);
      for (let k = 0; k < n; k++) {
        const [a0, l0, q] = A[k % 6],
          a = a0 + (k > 5 ? 0.5 : 0),
          d = r * (k > 5 ? 0.15 : 0.55) * (0.5 + 0.5 * S()),
          h = m * (0.55 + 0.5 * S()) + 0.08,
          e = 0.03 + 0.1 * S();
        daunPot(
          g,
          x,
          y,
          z,
          a,
          0.024 + 0.012 * S(),
          [
            [d, 0, 0.75],
            [d + e * 0.4, h * 0.55, 1],
            [d + e, h, 0],
          ],
          t.map(v => v * q),
          0.194,
          S() * 2 - 1,
        );
      }
    }
  } // lidah mertua: bilah tegak agak terpuntir
  const BENDA = {
    pot(g, R) {
      const n = 2 + ((R() * 3) | 0);
      for (let i = 0; i < n; i++) {
        const x = (i - n / 2) * 0.55 + R() * 0.15,
          r = 0.13 + R() * 0.07,
          h = 0.22 + R() * 0.12,
          w = pilih(R, [
            [0.5, 0.3, 0.23],
            [0.56, 0.54, 0.5],
            [0.17, 0.17, 0.17],
            [0.68, 0.67, 0.63],
          ]),
          H = [0.17 + R() * 0.12, 0.27 + R() * 0.11, 0.1];
        tong(g, x, 0.25, r, h, w, 0, 0.175, r * 0.72, 2);
        const m = 0.3 + R() * 0.5,
          S = rng((m * 1e6) | 0),
          A = [];
        for (let k = 0; k < 6; k++) {
          A.push([k * 1.05 + R(), 0.16 + R() * 0.16, 0.8 + (R() + R() + R()) * 0.17]);
        }
        tanamanPot(g, x, h - (S() < 0.5 ? 0.02 : 0.03), 0.25, r, m, H, A, S);
      }
    },
    kursi(g, R) {
      const t = pilih(R, PLASTIK),
        n = 1 + ((R() * 2) | 0);
      for (let i = 0; i < n; i++) {
        const x = i * 0.75,
          z = 0.4 + R() * 0.2;
        kursiPlastik(g, x, z, t);
      }
      if (R() < 0.5) tong(g, 0.38, 0.95, 0.28, 0.5, [0.4, 0.31, 0.23], 0, 0.175);
    },
    ember(g, R) {
      const n = 1 + ((R() * 3) | 0);
      for (let i = 0; i < n; i++) {
        const z = 0.3 + R() * 0.3,
          r = 0.15 + R() * 0.05;
        tong(g, i * 0.45 - 0.4, z, r, 0.3 + R() * 0.08, pilih(R, PLASTIK), 0, 0.17, r * 0.76, 1);
      }
      tong(
        g,
        0.9,
        0.35,
        0.3,
        0.85,
        pilih(R, [
          [0.19, 0.3, 0.45],
          [0.17, 0.17, 0.175],
        ]),
        0,
        0.17,
        0.285,
      );
    },
    gas(g, R) {
      const n = 2 + ((R() * 3) | 0);
      for (let i = 0; i < n; i++) {
        tong(g, i * 0.36 - 0.4, 0.3, 0.14, 0.34, [0.33, 0.48, 0.29]);
        g.batang([i * 0.36 - 0.4, 0.34, 0.3], [i * 0.36 - 0.4, 0.42, 0.3], 0.09, [0.5, 0.5, 0.48], 5, 0.2);
      }
      if (R() < 0.6) for (let i = 0; i < 2; i++) tong(g, 0.95 + i * 0.33, 0.3, 0.14, 0.42, [0.5, 0.6, 0.68]);
    },
    kayu(g, R) {
      const w = 1.3 + R(),
        n = 3;
      for (let j = 0; j < n; j++)
        for (let i = 0; i < 5 - (j % 2); i++) {
          const y = 0.08 + j * 0.16,
            z = 0.15 + i * 0.17 + (j % 2) * 0.08;
          g.batang(
            [-w / 2 + R() * 0.15, y, z],
            [w / 2 - R() * 0.15, y, z],
            0.155,
            [0.36 + R() * 0.16, 0.27 + R() * 0.1, 0.18 + R() * 0.06],
            4,
            0.4,
          );
        }
    },
    meja(g, R) {
      const k = [0.44, 0.31, 0.2];
      g.kotak(0, 0.38, 0.4, 1.6, 0.06, 0.5, 'px', { t: k, uk: 0.8 });
      for (const x of [-0.7, 0.7])
        for (const z of [0.2, 0.6]) g.batang([x, -0.1, z], [x, 0.4, z], 0.07, k, 4, 0.4);
      if (R() < 0.5) tong(g, 0.4, 0.4, 0.12, 0.2, pilih(R, PLASTIK), 0.44);
    },
    karung(g, R) {
      const t = pilih(R, [
        [0.74, 0.73, 0.67],
        [0.64, 0.57, 0.44],
      ]);
      for (let i = 0; i < 5; i++) {
        const x = (i % 3) * 0.55 - 0.5 + R() * 0.08,
          y = i > 2 ? 0.28 : 0;
        const e = 0.84 + (R() + R() + R()) * 0.053,
          X = x + (i > 2 ? 0.28 : 0);
        g.datar(X, y + 0.28, 0.4, 0.25, 0.375);
        g.kisi(
          3,
          3,
          (u, v) => {
            const a = u * 3.14159,
              b = v < 0.1 || v > 0.9 ? 0.74 : 1,
              c = [-0.38, -0.27, 0.27, 0.38][Math.round(v * 3)];
            return [
              X - Math.cos(a) * 0.27 * b,
              y - 0.02 + Math.pow(Math.sin(a), 0.6) * 0.3 * (b < 1 ? 0.55 : 1),
              0.4 + c,
            ];
          },
          t.map(v => v * e),
          0.175,
          0.5,
          { n: (u, v) => [-Math.cos(u * 3.14159), Math.sin(u * 3.14159) + 0.1, (v - 0.5) * 1.4] },
        );
      }
    },
    asbes(g, R) {
      const t = [0.62, 0.61, 0.58];
      for (let i = 0; i < 3; i++)
        g.q(
          [-0.8 + i * 0.22, 1.5 - i * 0.1, 0.08 + i * 0.05],
          [0.3 + i * 0.22, 1.52 - i * 0.1, 0.08 + i * 0.05],
          [0.3 + i * 0.22, -0.05, 0.5 + i * 0.07],
          [-0.8 + i * 0.22, -0.05, 0.5 + i * 0.07],
          pilih(R, ['z1', 'z4', 'm0']),
          { t, uk: 1 },
        );
    },
  };
  // Pagar bambu sepanjang x, panjang w
  function pagarBambu(g, w, R) {
    const t = pilih(R, [
      [0.58, 0.5, 0.33],
      [0.46, 0.4, 0.31],
      [0.5, 0.52, 0.3],
    ]);
    for (const y of [0.35, 0.85])
      g.batang(
        [-w / 2, y, 0.03],
        [w / 2, y, 0.03],
        0.05,
        t.map(v => v * 0.85),
        3,
        0.5,
      );
    for (let x = -w / 2; x <= w / 2; x += 0.21) {
      const h = 1.0 + R() * 0.18,
        m = 0.8 + R() * 0.35;
      g.batang(
        [x, -0.35, 0],
        [x + (R() - 0.5) * 0.05, h, 0],
        0.055,
        t.map(v => v * m),
        3,
        0.5,
      );
    }
  }
  function parabola(g, x, y, z, R) {
    const t = pilih(R, [
        [0.8, 0.8, 0.78],
        [0.32, 0.33, 0.34],
        [0.62, 0.28, 0.22],
      ]),
      r = 0.45,
      n = 10,
      D = [0.45, 0.62, 0.64],
      T = [0.82, 0, -0.57],
      U = [D[1] * T[2], D[2] * T[0] - D[0] * T[2], -D[1] * T[0]];
    g.batang([x, y - 0.5, z], [x, y + 0.5, z], 0.06, [0.5, 0.5, 0.5], 4, 0.5);
    const P = (a, q, e) =>
      [0, 1, 2].map(i => [x, y + 0.6, z][i] + (T[i] * Math.cos(a) + U[i] * Math.sin(a)) * q + D[i] * e);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.28318,
        b = ((k + 1) / n) * 6.28318;
      g.s3(
        [x, y + 0.6, z],
        P(a, r, 0.16),
        P(b, r, 0.16),
        'px',
        [
          [0, 0],
          [1, 1],
          [0, 1],
        ],
        { t, uk: 0.8 },
      );
    }
    g.batang(P(0, r, 0.16), P(0, 0.05, 0.5), 0.03, [0.4, 0.4, 0.4], 3, 0.3);
  }
  // Tiang listrik beton 8,5 m dengan palang, isolator, dan kadang trafo. Hasil: tinggi kabel
  function tiangListrik(g, trafo) {
    const b = [0.6, 0.59, 0.56],
      h = 8.5;
    g.batang([0, -1.2, 0], [0, 4, 0], 0.34, b, 7, 3);
    g.batang([0, 4, 0], [0, h, 0], 0.25, b, 7, 2.4);
    g.batang([-0.8, 8.05, 0], [0.8, 8.05, 0], 0.11, [0.42, 0.42, 0.42], 4, 1.2);
    for (const x of [-0.7, 0, 0.7]) {
      g.batang([x, 8.05, 0], [x, 8.3, 0], 0.12, [0.5, 0.3, 0.2], 5, 0.4);
    }
    g.batang([-0.8, 8.05, 0], [0, 7.3, 0], 0.05, [0.42, 0.42, 0.42], 3, 0.5);
    g.batang([0.8, 8.05, 0], [0, 7.3, 0], 0.05, [0.42, 0.42, 0.42], 3, 0.5);
    for (let y = 2.6; y < 6; y += 0.9) g.batang([-0.2, y, 0], [0.2, y, 0], 0.035, [0.4, 0.4, 0.4], 3, 0.3);
    if (trafo) {
      g.batang([0.1, 5.6, 0.45], [0.1, 6.7, 0.45], 0.72, [0.55, 0.58, 0.58], 9, 1);
      g.batang([0.1, 6.7, 0.45], [0.1, 6.95, 0.45], 0.16, [0.5, 0.3, 0.2], 5, 0.3);
      g.batang([-0.4, 5.55, 0.45], [0.6, 5.55, 0.45], 0.1, [0.4, 0.4, 0.4], 4, 0.6);
    } else {
      g.batang([0, 6.6, 0.1], [0, 6.9, 1.1], 0.06, [0.5, 0.5, 0.5], 4, 0.6);
      g.kotak(0, 6.84, 1.25, 0.2, 0.1, 0.5, 'px', { t: [0.72, 0.73, 0.72], muka: 'fbrltd', uk: 0.4 });
    }
  }
  // Terpal dengan gabah dijemur, ukuran w x d
  function jemurGabah(g, w, d, R) {
    const t = pilih(R, [
      [0.22, 0.34, 0.48],
      [0.5, 0.33, 0.21],
      [0.27, 0.4, 0.33],
    ]);
    for (let i = 0; i < 60; i++) R();
    const S = rng((w * 977 + d * 131 + g.m[4] * 7) | 0),
      f = S() * 9,
      X = Array.from({ length: 13 }, () => S() - 0.5),
      Z = Array.from({ length: 11 }, () => S() - 0.5),
      hs = S();
    g.datar(0, 0.06, 0, w / 2, d / 2);
    g.kisi(
      12,
      10,
      (u, v) => {
        const a = u * 2 - 1,
          b = v * 2 - 1,
          i = Math.round(u * 12),
          j = Math.round(v * 10),
          e = Math.max(Math.abs(a), Math.abs(b)),
          tp = e > 0.99 ? 1 : 0;
        return [
          (a * w) / 2 - tp * Math.sign(a) * (Math.abs(a) > 0.99 ? 0.06 + 0.11 * Z[j] : 0) + X[i] * 0.05,
          0.035 +
            (tp
              ? 0.012 + 0.035 * Math.max(0, Math.sin(i * 2.7 + j * 3.1 + f))
              : 0.022 * Math.max(0, 1 - e * e) + 0.006 * Math.sin(i * 1.9 + f) * Math.sin(j * 2.3)),
          (b * d) / 2 - tp * Math.sign(b) * (Math.abs(b) > 0.99 ? 0.06 + 0.11 * X[i] : 0) + Z[j] * 0.05,
        ];
      },
      t,
      0.18,
      1,
      {
        n: (u, v) => {
          const e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) > 0.49;
          return [Math.sin(u * 31 + f) * (e ? 0.3 : 0.05), 1, Math.sin(v * 27 + f) * (e ? 0.3 : 0.05)];
        },
        uv: (u, v) => [u * 2 - 1, v * 2 - 1],
        w: (u, v) => [(u - 0.5) * w + hs * 9, (v - 0.5) * d],
      },
    );
  }

  // Alat bentuk untuk berkas benda (stasiun.js, jembatan.js)
  const BENTUK = {
    badan,
    pelana,
    pelanaZ,
    limas,
    kanopi,
    toren,
    bubung,
    tiangListrik,
    menara,
    petiKemas,
    gudangUmum,
    kotakSeng: SENG,
    TUA,
    GENTENG,
    RATA,
    KUSEN,
    PLASTIK,
    benda: BENDA,
    tong,
    pilih,
    rng,
    dindingnya,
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

  // ---------- semua bangunan dari paket peta ----------
  const larik = s => (s.asArray ? s.asArray() : s.x === undefined ? s : [s.x, s.y, s.z]);
  // Potong garis [x, z] di tepi peta lalu lanjutkan dengan cerminnya sepanjang d
  const LUAS = window.Lokasi ? Lokasi.ukuran : 960,
    SET = LUAS / 2; // sisi peta (m) dan setengahnya
  function cermin(L, d = 300, T = SET) {
    const dl = p => Math.abs(p[0]) <= T && Math.abs(p[1]) <= T,
      a = L.findIndex(dl);
    if (a < 0) return L;
    let b = L.length - 1;
    while (!dl(L[b])) b--;
    const M = L.slice(a, b + 1),
      batas = (p, q) => {
        let t = 1;
        for (const i of [0, 1])
          if (Math.abs(q[i]) > T) t = Math.min(t, (Math.sign(q[i]) * T - p[i]) / (q[i] - p[i]));
        return p.map((v, i) => v + (q[i] - v) * t);
      };
    const ekor = (urut, luar) => {
      if (!luar || urut.length < 2) return [];
      const e = batas(urut[0], luar),
        i = Math.abs(Math.abs(e[0]) - T) < 0.01 ? 0 : 1,
        s = Math.sign(e[i]) * 2 * T,
        H = [e];
      let l = 0;
      for (let k = 0; k < urut.length && l < d; k++) {
        const q = [...urut[k]];
        q[i] = s - q[i];
        l += Math.hypot(q[0] - H[H.length - 1][0], q[1] - H[H.length - 1][1]);
        if (k || l > 4) H.push(q);
      }
      return H;
    };
    const kiri = ekor(M, L[a - 1]).reverse(),
      kanan = ekor([...M].reverse(), L[b + 1]);
    return [...kiri, ...M, ...kanan];
  }
  // Atap yang rata-ratanya paling dekat dengan warna paket, dipilih acak dari empat terdekat; pengalinya setengah jalan supaya tidak jenuh
  function atapDari(w, R) {
    const N = Object.keys(RATA).filter(n =>
        (w[0] - w[2] > 0.1 ? /^(g\d+|m0)$/ : /^(z[0-8]|d0|g7|g8)$/).test(n),
      ),
      abu = w.reduce((a, b) => a + b) / 3,
      q = w.map(v => (abu + (v - abu) * 0.95) * 1.06),
      j = n => Math.hypot(...RATA[n].map((v, i) => (v - q[i]) * (i ? 1 : 1.3))),
      n = N.sort((a, b) => j(a) - j(b))[(R() * 4) | 0],
      m = RATA[n];
    return [n, q.map((v, i) => Math.max(0.72, Math.min(1.42, 1 + (v / m[i] - 1) * 0.8)))];
  }
  // Benda tambahan dari berkas lain: Bangunan.pembangun['jenis'] = (g, b, alat) => menambah segitiga ke Geo g. Kait: lihat 'benda baru' di dariPaket
  //   b = butir J.benda atau satu bagian jalur; b.garis = titik tiap 1 m {x, y, z, tx, tz, s} (dari b.titik, atau b.jalur + dari, sampai, geser). f.denah(b) -> [x0, x1, z0, z1] = petak yang tidak boleh ditempati rumah dan barang
  const pembangun = {};
  // Tabung lintasan tiap 1 m. titik = [x, y, z] atau [x, z]; siku = sudut dibiarkan tajam (pagar)
  function lintasan(titik, tinggi, siku) {
    const L = titik.map(p => (p.length > 2 ? [p[0], p[2], p[1]] : [p[0], p[1], 1e9])),
      tanpaY = L[0][2] > 1e8;
    if (tanpaY) for (const p of L) p[2] = 0;
    let O = [];
    if (siku) {
      let s = 0;
      for (let i = 1; i < L.length; i++) {
        const Q = sampel([L[i - 1], L[i]], 1);
        Q.forEach((q, k) => O.push({ ...q, s: q.s + s, sudut: k === 0 || k === Q.length - 1 }));
        s += Q.total;
      }
      O.total = s;
    } else {
      const Q = sampel(L, 1);
      O = Q;
    }
    if (tanpaY) for (const q of O) q.y = tinggi(q.x, q.z);
    return O;
  }
  const sepotong = (G, a = 0, b = 1e9) => {
    const O = G.filter(q => q.s >= a - 0.5 && q.s <= b + 0.5);
    O.total = O.length ? O[O.length - 1].s - O[0].s : 0;
    return O;
  };
  // paket = isi peta.json. opsi: tinggi(x,z) wajib; tertutup(x,z) = true di rel, tol, dan ruang gerbang (rumah dan benda lepas tidak ditaruh di sana); udara = {kabut, haze, fogD, fogK, sunDir, udaraArah}; dasar = folder atlas.jpg
  // Hasil: { mesh, bahan, perbarui(waktu, mata), atur(udara), halangan(x, z, y?) -> y puncak atap atau undefined, segitiga(), gambar(), buang(), hitung }
  function dariPaket(
    scene,
    paket,
    {
      tinggi,
      tertutup = () => false,
      udara = {},
      sunDir,
      dasar = 'aset/modul/',
      tekstur,
      uji = false,
      petak = 16,
      mobil = 400,
      rel: relJ = () => null,
      tabrak,
    } = {},
  ) {
    const g = new Geo(),
      kabel = new Geo(),
      B = paket.bangunan || [],
      J = paket.jalur || [],
      TOLNYA = J.filter(j => j.jenis === 'tol' && j.titik.length > 1),
      RELNYA = J.filter(j => j.jenis === 'rel'),
      hitung = { rumah: 0, lewat: 0 },
      parkir = [],
      sibuk = [],
      ATUR = paket.aturan || {},
      SGJ = new Map(),
      BB = paket.benda || [];
    const dudukan = (x, z, r = 4) => {
      const a = [tinggi(x, z), tinggi(x + r, z), tinggi(x - r, z), tinggi(x, z + r), tinggi(x, z - r)],
        lo = Math.min(...a),
        hi = Math.max(...a);
      return Math.min(lo + 1.4, lo + (hi - lo) * 0.7);
    };
    g.tanah = dudukan;
    g.tanahAsli = tinggi;
    // Arah putar tidak tertulis di paket.py, dan dua pembuat paket memakai tanda berbeda. Tanah di bawah rumah didatarkan, jadi tanda yang benar = tanah paling rata; kalau seri dipakai cara bangunan.js
    const rata = sg => {
        let j = 0;
        for (const b of B)
          if (b.jenis === 'rumah') {
            const c = Math.cos(b.putar),
              s = Math.sin(b.putar) * sg;
            let lo = 1e9,
              hi = -1e9;
            for (const u of [-0.48, 0, 0.48])
              for (const v of [-0.48, 0, 0.48]) {
                const p = u * b.lebar,
                  q = v * b.panjang,
                  y = tinggi(b.x + c * p - s * q, b.z + s * p + c * q);
                lo = Math.min(lo, y);
                hi = Math.max(hi, y);
              }
            j += hi - lo;
          }
        return j;
      },
      tanda = ATUR.putar || (rata(-1) < rata(1) * 0.8 ? -1 : 1);
    hitung.tanda = tanda;
    const lokal = (b, x, z) => {
        const c = Math.cos(b.r),
          s = Math.sin(b.r);
        return [c * (x - b.x) + s * (z - b.z), -s * (x - b.x) + c * (z - b.z)];
      },
      terpakai = (x, z, m = 0) =>
        sibuk.some(b => {
          const [u, v] = lokal(b, x, z);
          return u > b.a - m && u < b.b + m && v > b.c - m && v < b.d + m;
        });
    // 1. pabrik dan gugus rumah merah: letak dan putaran dari paket, bentuk dari model. x,z = titik 0 model, kecuali ukurannya cocok satu balai saja
    const pab = B.filter(b => b.jenis === 'pabrik').sort(
      (a, b) => b.lebar * b.panjang - a.lebar * a.panjang,
    )[0];
    if (pab) {
      let r = pab.putar * tanda,
        x = pab.x,
        z = pab.z;
      if (pab.lebar < 60 && pab.panjang > 50 && pab.panjang < 95) {
        const c = Math.cos(r),
          s = Math.sin(r),
          u = pab.lebar < 34 ? 12.7 : 21.35,
          v = -35.6;
        x -= c * u - s * v;
        z -= s * u + c * v;
      }
      const pos = [x, pab.y, z, r];
      pabrik(g, pos);
      g.posPabrik = pos;
      const a0 = g.k.length;
      parkir.push(...halamanPabrik(g, pos, (a, b) => !tertutup(a, b)));
      g.alatDiam = [a0, g.k.length];
      sibuk.push({ x, z, r, a: -4, b: 207, c: -166, d: 17 });
      hitung.pabrik = 1;
    }
    g.hias = new Geo();
    for (const b of B)
      if (b.jenis === 'gugusRumah') {
        const pos = [b.x, b.y, b.z, b.putar * tanda];
        parkir.push(...gugusRumah(g, pos));
        sibuk.push({ x: b.x, z: b.z, r: pos[3], a: -46, b: 114, c: -34, d: 36 });
        hitung.gugus = (hitung.gugus || 0) + 1;
      }
    for (const b of BB) {
      const f = pembangun[b.jenis],
        d = b.denah || (f && f.denah && f.denah(b));
      if (d && b.x !== undefined)
        sibuk.push({ x: b.x, z: b.z, r: b.putar || 0, a: d[0], b: d[1], c: d[2], d: d[3] });
    } // tempat benda baru dikosongkan dulu
    const urai = {},
      catat = n => {
        urai[n] = g.k.length - (urai._ || 0);
        urai._ = g.k.length;
      };
    catat('pabrik');
    // 2. rumah, gudang, gubuk, menara. Kampung aslinya berimpit: tiap rumah dibesarkan sampai hampir menyentuh tetangganya, lalu celah yang masih lebar diisi rumah kecil dan dapur
    const R2 = rng(4242),
      JL = J.filter(j => j.jenis === 'jalan'),
      jauhJalan = (x, z, m) =>
        !JL.some(j =>
          j.titik.some((p, i, L) => {
            const q = L[i + 1];
            if (!q || Math.abs(p[0] - x) + Math.abs(p[2] - z) > 60) return 0;
            const dx = q[0] - p[0],
              dz = q[2] - p[2],
              t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[2]) * dz) / (dx * dx + dz * dz || 1)));
            return Math.hypot(p[0] + dx * t - x, p[2] + dz * t - z) < m + (j.lebar || 5.5) / 2;
          }),
        );
    const RM = B.map((b, i) => ({ ...b, i })),
      KP = RM.filter(b => b.jenis === 'rumah' && b.lebar * b.panjang <= 420),
      tindih = (a, b, m) => {
        const X = b.x - a.x,
          Z = b.z - a.z,
          r = (a.lebar + a.panjang + b.lebar + b.panjang) / 2;
        if (X * X + Z * Z > r * r) return false;
        for (const [p, q] of [
          [a, b],
          [b, a],
        ]) {
          const c = Math.cos(p.putar * tanda),
            s = Math.sin(p.putar * tanda),
            e = Math.cos(q.putar * tanda - p.putar * tanda),
            f = Math.sin(q.putar * tanda - p.putar * tanda),
            lu = (q.lebar / 2) * Math.abs(e) + (q.panjang / 2) * Math.abs(f),
            lv = (q.lebar / 2) * Math.abs(f) + (q.panjang / 2) * Math.abs(e);
          if (
            Math.abs(c * X + s * Z) > p.lebar / 2 + lu + m ||
            Math.abs(-s * X + c * Z) > p.panjang / 2 + lv + m
          )
            return false;
        }
        return true;
      };
    const muat = (b, m) => {
      const c = Math.cos(b.putar * tanda),
        s = Math.sin(b.putar * tanda);
      for (const u of [-0.5, 0, 0.5])
        for (const v of [-0.5, 0, 0.5]) {
          const x = b.x + c * u * b.lebar - s * v * b.panjang,
            z = b.z + s * u * b.lebar + c * v * b.panjang;
          if (tertutup(x, z) || terpakai(x, z) || !jauhJalan(x, z, 0.8)) return false;
        }
      return !KP.some(q => q !== b && tindih(b, q, m));
    };
    if (ATUR.rapatkan ?? 1)
      for (const sisi of ['lebar', 'panjang', 'lebar'])
        for (const b of KP) {
          const l = b[sisi],
            t = 1.12 + R2() * 0.3;
          for (let f = t; f > 1.02; f -= 0.07) {
            b[sisi] = l * f;
            if (muat(b, 0.25)) break;
            b[sisi] = l;
          }
        }
    const asal = KP.slice();
    hitung.sisipan = 0;
    for (const b of asal)
      for (let k = 0; k < 9 && hitung.sisipan < (ATUR.sisipan ?? 130); k++) {
        const r = b.putar * tanda,
          a = R2() * 6.283,
          d = 7.5 + R2() * 6,
          q = {
            jenis: 'rumah',
            x: b.x + Math.cos(a) * d,
            z: b.z + Math.sin(a) * d,
            lebar: 4.6 + R2() * 3,
            panjang: 4.8 + R2() * 3.4,
            tinggi: 3 + R2() * 1.7,
            putar: (r + (R2() - 0.5) * 0.3) * tanda,
            warna: R2() < 0.2 ? [0.6, 0.59, 0.57] : b.warna.map(v => v * (0.88 + R2() * 0.22)),
            i: 5000 + hitung.sisipan,
          };
        if (
          asal.filter(p => Math.hypot(p.x - q.x, p.z - q.z) < 26).length < 4 ||
          Math.abs(tinggi(q.x + 3, q.z) - tinggi(q.x - 3, q.z)) +
            Math.abs(tinggi(q.x, q.z + 3) - tinggi(q.x, q.z - 3)) >
            2.6 ||
          !muat(q, 0.35)
        )
          continue;
        KP.push(q);
        RM.push(q);
        hitung.sisipan++;
        break;
      }
    const rumahnya = [],
      duduknya = [],
      menaranya = [],
      JT = TIPE.map((t, i) => [t, i]);
    RM.forEach(b => {
      const i = b.i,
        r = b.putar * tanda,
        R = rng(i * 7717 + 3 + ((b.x * 13) | 0)),
        jn = b.jenis;
      if (jn === 'pabrik' || jn === 'gugusRumah') return;
      if (jn !== 'menara' && (tertutup(b.x, b.z) || terpakai(b.x, b.z))) {
        hitung.lewat++;
        return;
      }
      const c = Math.cos(r),
        s = Math.sin(r),
        H = [-0.5, 0, 0.5].flatMap(u =>
          [-0.5, 0, 0.5].map(v => {
            const p = u * b.lebar,
              q = v * b.panjang;
            return tinggi(b.x + c * p - s * q, b.z + s * p + c * q);
          }),
        ),
        lo = Math.min(...H),
        hi = Math.max(...H),
        duduk = dalam => Math.min(lo + dalam, lo + (hi - lo) * 0.75);
      if (jn === 'menara') {
        g.tempat(b.x, lo, b.z, r);
        menara(g, b.tinggi, b.lebar);
        menaranya.push({ ...b, y: lo, r });
      } else if (jn === 'gubuk') {
        g.tempat(b.x, duduk(0.9), b.z, r);
        gubuk(g, Math.max(2.2, b.lebar), Math.max(2.4, b.panjang), Math.max(2.3, Math.min(3.6, b.tinggi)), i);
      } else if (jn === 'gudang' || b.lebar * b.panjang > 420) {
        const [w, d, k] = b.lebar < b.panjang ? [b.lebar, b.panjang, 0] : [b.panjang, b.lebar, 1.5707963];
        g.tempat(b.x, duduk(2.6), b.z, r + k);
        gudangUmum(g, w, d, Math.max(3.4, b.tinggi), b.warna);
      } else {
        if (R() < 0.13) b.warna = [0.6, 0.59, 0.57];
        const merah = b.warna[0] - b.warna[2] >= 0.1;
        let m = 1e9,
          pl = 0,
          pr = 0;
        for (const [T, j] of JT)
          for (const k of [0, 1]) {
            const [w, d] = k ? [T.u[1], T.u[0]] : T.u,
              n =
                1.4 * Math.abs(Math.log(b.lebar / w)) +
                1.4 * Math.abs(Math.log(b.panjang / d)) +
                Math.abs(Math.log(b.tinggi / T.h)) +
                R() * 0.34 +
                (merah && (T.nama === 'gudangAsbes' || T.nama === 'kotakSeng') ? 0.9 : 0);
            if (n < m) {
              m = n;
              pl = j;
              pr = k;
            }
          }
        const T = TIPE[pl],
          J1 = (v, a, z) => Math.max(a, Math.min(z, v)),
          [w, d] = pr ? [b.panjang, b.lebar] : [b.lebar, b.panjang],
          sx = J1(w / T.u[0], 0.7, 1.5),
          sz = J1(d / T.u[1], 0.7, 1.5),
          sy = J1(b.tinggi / T.h, 0.74, 1.25),
          [atap, ta] = atapDari(b.warna, R),
          G = gaya(1 + ((R() * 99991) | 0)),
          abu = b.warna[0] - b.warna[2] < 0.1;
        const lt = duduk(2.2 * sy - 0.35);
        duduknya.push([lt - lo, hi - lt, 2.2 * sy]);
        g.tempat(b.x, lt, b.z, r + pr * 1.5707963 + (R() < 0.5 ? 3.14159265 : 0), sx, sy, sz);
        T.f(g, {
          ...G,
          atap,
          ta,
          ta2: ta.map(v => v * 0.88),
          atap2: R() < 0.72 ? atap : G.atap2,
          seng: abu ? atap : G.seng,
          lis: G.lis && G.lis !== LIS ? ta.map((v, q) => v * RATA[atap][q] * 0.7) : G.lis,
        });
        // rincian yang membuat rumah tidak seragam: dapur beratap seng di belakang, toren air
        if (R() < 0.34 && !tertutup(b.x, b.z)) {
          const q = 1.6 + R() * 1.2,
            l = T.u[0] * (0.35 + R() * 0.3),
            x = (R() - 0.5) * (T.u[0] - l) * 0.8,
            z = -T.u[1] / 2 - q / 2 + 0.54;
          badan(g, x, z, l, q, 2, { ...G, muka: 0 });
          kanopi(g, x, z + q / 2 + 0.1, l + 0.5, -q - 0.5, 2.55, 2.05, pilih(R, SENG), { t: G.ts, bibir: 0 });
        }
        if (R() < 0.22) {
          const x = T.u[0] / 2 + 0.9,
            z = (R() - 0.5) * 3;
          for (const [u, v] of [
            [-0.45, -0.45],
            [0.45, -0.45],
            [0.45, 0.45],
            [-0.45, 0.45],
          ])
            g.batang([x + u, -1.5, z + v], [x + u * 0.9, 3, z + v * 0.9], 0.1, BAJA, 3, 0.6);
          g.kotak(x, 2.95, z, 1.2, 0.1, 1.2, 'px', { t: [0.45, 0.43, 0.4], uk: 0.5 });
          toren(g, x, 3.05, z, G.wt);
        }
        rumahnya.push([b, i, r + pr * 1.5707963, w / 2, d / 2, lt + b.tinggi, T.nama, lt]);
        hitung.rumah++;
      }
    });
    const HIAS = g.hias;
    g.hias = null;
    catat('rumah');
    // halaman rumah: jemuran, bata, gerobak, motor. Hanya di tempat kosong, tiap benda duduk di tanahnya sendiri
    hitung.benda = 0;
    const kosong = (x, z, m, bebas, lewati) =>
      !tertutup(x, z) &&
      (bebas || !terpakai(x, z, m)) &&
      jauhJalan(x, z, m) &&
      !rumahnya.some(([q, , r, a, c], no) => {
        if (no === lewati) return 0;
        const X = x - q.x,
          Z = z - q.z;
        if (X * X + Z * Z > 225) return 0;
        const co = Math.cos(r),
          si = Math.sin(r);
        return Math.abs(co * X + si * Z) < a + m && Math.abs(-si * X + co * Z) < c + m;
      });
    (g.kotakRumah || []).forEach(([x, z, r, a, c, h], i) =>
      rumahnya.push([{ x, z }, 9000 + i, r, a, c, tinggi(x, z) + h, 'gugus', tinggi(x, z)]),
    );
    const JENISB = Object.keys(BENDA);
    rumahnya.forEach(([b, i, r, a, c, y, nama, lt], no) => {
      const R = rng(i * 977 + 5),
        co = Math.cos(r),
        si = Math.sin(r),
        di = (u, v) => [b.x + co * u - si * v, b.z + si * u + co * v],
        taruh = (p, m, f) => {
          if (R() > p) return;
          for (let k = 0; k < 5; k++) {
            const q = (R() * 4) | 0,
              l = m + 0.5 + R() * 0.8,
              [u, v] =
                q < 2
                  ? [(q ? 1 : -1) * (a + l), (R() * 2 - 1) * c]
                  : [(R() * 2 - 1) * a, (q > 2 ? 1 : -1) * (c + l)],
              [x, z] = di(u, v);
            if (!kosong(x, z, m, nama === 'gugus')) continue;
            f(x, tinggi(x, z), z, r + (q < 2 ? 1.5707963 : 0) + (R() - 0.5) * 0.5);
            hitung.benda++;
            return;
          }
        };
      // menempel dinding: 2 sampai 4 kumpulan barang di bawah tritisan
      for (let k = 0, ada = 0; k < 12 && ada < 1 + (i % 3); k++) {
        const q = (R() * 4) | 0,
          l = nama === 'gugus' ? 0.1 : -0.45,
          [u, v, h] =
            q === 0
              ? [a + l, (R() * 1.5 - 0.75) * c, -1.5708]
              : q === 1
                ? [-a - l, (R() * 1.5 - 0.75) * c, 1.5708]
                : q === 2
                  ? [(R() * 1.5 - 0.75) * a, c + l, 0]
                  : [(R() * 1.5 - 0.75) * a, -c - l, 3.14159],
          [x, z] = di(u + (q === 0 ? 0.9 : q === 1 ? -0.9 : 0), v + (q === 2 ? 0.9 : q === 3 ? -0.9 : 0));
        if (!kosong(x, z, 0.1, nama === 'gugus', no)) continue;
        const [X, Z] = di(u, v),
          Y = tinggi(X, Z);
        if (Y < lt - 1.6) continue;
        g.tempat(X, Math.max(Y, tinggi(x, z) - 0.1), Z, r + h);
        BENDA[JENISB[(R() * JENISB.length) | 0]](g, R);
        ada++;
        hitung.benda++;
      }
      if (R() < 0.25) {
        const [x, z] = di((R() - 0.5) * a, c * 0.5);
        g.tempat(x, 0, z, R() * 0.6);
        parabola(g, 0, y - 0.9, 0, R);
      }
      taruh(0.2, 0.5, (x, y, z, q) => {
        g.tempat(x, y, z, q);
        pagarBambu(g, 2.6 + R() * 2.4, R);
      });
      if (R() < 0.22 && nama !== 'gudangAsbes') {
        const [x, z] = di((R() - 0.5) * a, 0);
        g.tempat(x, 0, z, 0);
        antena(g, y - 0.3, R);
      }
      taruh(0.42, 0.9, (x, y, z, q) => {
        g.tempat(x, y, z, q);
        jemuran(g, R);
      });
      taruh(0.16, 0.8, (x, y, z, q) => {
        g.tempat(x, y, z, q);
        tumpukBata(g, R);
      });
      taruh(0.22, 0.7, (x, y, z, q) =>
        parkir.push([
          x,
          y,
          z,
          q,
          13,
          pilih(R, [
            [0.5, 0.1, 0.1],
            [0.15, 0.16, 0.2],
            [0.7, 0.7, 0.7],
            [0.2, 0.3, 0.5],
          ]),
        ]),
      );
      taruh(0.1, 1, (x, y, z, q) =>
        parkir.push([
          x,
          y,
          z,
          q,
          14,
          pilih(R, [
            [0.3, 0.5, 0.6],
            [0.7, 0.62, 0.45],
            [0.5, 0.62, 0.4],
          ]),
        ]),
      );
    });
    g.tempat();
    // tiang listrik kampung: tiap tiang dekat sekumpulan rumah, tersambung ke tiang terdekat dengan tiga kabel melendut, lalu kabel tipis ke rumah
    if (ATUR.tiangListrik ?? 1) {
      const R = rng(808),
        TL = [],
        kawat = (p, q, turun, t, n = 7) => {
          const P = f => [
            p[0] + (q[0] - p[0]) * f,
            p[1] + (q[1] - p[1]) * f - 4 * turun * f * (1 - f),
            p[2] + (q[2] - p[2]) * f,
          ];
          for (let k = 0; k < n; k++) kabel.batang(P(k / n), P((k + 1) / n), t, [0.1, 0.1, 0.11], 3, 9);
        };
      kabel.tempat();
      hitung.tiang = 0;
      const t0 = g.k.length;
      rumahnya.forEach(([b, , r, a, c, , nama], no) => {
        if (TL.length > 90 || TL.some(t => Math.hypot(t.x - b.x, t.z - b.z) < 27)) return;
        if (rumahnya.filter(q => Math.hypot(q[0].x - b.x, q[0].z - b.z) < 34).length < 3) return;
        const co = Math.cos(r),
          si = Math.sin(r);
        for (let k = 0; k < 10; k++) {
          const u = (k & 1 ? 1 : -1) * (a + 0.7 + k * 0.08),
            v = (k & 2 ? 1 : -1) * (c + 0.7 + k * 0.08),
            x = b.x + co * u - si * v,
            z = b.z + si * u + co * v;
          if (!kosong(x, z, 0.3, nama === 'gugus')) continue;
          TL.push({ x, z, y: tinggi(x, z), r: 0, s: [] });
          break;
        }
        void no;
      });
      const sb = [];
      TL.forEach((t, i) => {
        if (!i) return;
        const D = TL.map((q, j) => [Math.hypot(q.x - t.x, q.z - t.z), j])
          .filter(q => q[1] < i && q[0] < 75)
          .sort((p, q) => p[0] - q[0])
          .slice(0, i % 4 ? 1 : 2);
        for (const [, j] of D) {
          sb.push([i, j]);
          t.s.push(j);
          TL[j].s.push(i);
        }
      });
      TL.forEach((t, i) => {
        if (t.s.length) {
          const q = TL[t.s[0]];
          t.r = Math.atan2(q.z - t.z, q.x - t.x) + 1.5708;
        }
        g.tempat(t.x, t.y, t.z, t.r);
        tiangListrik(g, i % 7 === 3);
        hitung.tiang++;
      });
      for (const [i, j] of sb) {
        const p = TL[i],
          q = TL[j],
          d = Math.hypot(p.x - q.x, p.z - q.z),
          tn = Math.cos(p.r - q.r) < 0 ? -1 : 1;
        for (const e of [-0.7, 0, 0.7])
          kawat(
            [p.x + Math.cos(p.r) * e, p.y + 8.3, p.z + Math.sin(p.r) * e],
            [q.x + Math.cos(q.r) * e * tn, q.y + 8.3, q.z + Math.sin(q.r) * e * tn],
            (d * d) / 2600,
            0.013,
          );
        kawat([p.x, p.y + 7.2, p.z], [q.x, q.y + 7.2, q.z], (d * d) / 2000, 0.022);
      }
      rumahnya.forEach(([b, , r, a, , y]) => {
        let m = 26,
          k = -1;
        TL.forEach((t, j) => {
          const d = Math.hypot(t.x - b.x, t.z - b.z);
          if (d < m) {
            m = d;
            k = j;
          }
        });
        if (k < 0) return;
        const t = TL[k],
          s = Math.cos(r) * (t.x - b.x) + Math.sin(r) * (t.z - b.z) > 0 ? 1 : -1;
        kawat(
          [t.x, t.y + 7.1, t.z],
          [
            b.x + Math.cos(r) * a * 0.8 * s,
            y - (y - tinggi(b.x, b.z)) * 0.3,
            b.z + Math.sin(r) * a * 0.8 * s,
          ],
          (m * m) / 900,
          0.009,
          5,
        );
      });
      void R;
      g.tempat();
      hitung.tiang0 = [t0, g.k.length];
    }
    // pelataran depan rumah besar: gabah dijemur, jemuran, kursi, pot, motor, dan satu truk
    for (const b of B)
      if (b.jenis === 'gugusRumah' && g.yPelataran) {
        const r = b.putar * tanda,
          co = Math.cos(r),
          si = Math.sin(r),
          R = rng(515),
          [ya, yb] = g.yPelataran,
          W = (x, z, y, q = 0) => g.tempat(b.x + co * x - si * z, y, b.z + si * x + co * z, r + q);
        for (const [x, z, y, q, w, d] of [
          [-4.6, 9, ya, 0.06, 3.4, 5.2],
          [-0.6, 10.2, ya, -0.05, 3.2, 5],
          [19.5, 24, yb, 0.9, 5, 3.4],
          [14.5, 22.5, yb, 1.0, 5, 3.2],
        ]) {
          W(x, z, y, q);
          jemurGabah(g, w, d, R);
        }
        for (const [x, z, y, q, n] of [
          [-8.4, 0.75, ya, 0, 'pot'],
          [-2.6, 0.6, ya, 0, 'pot'],
          [2.5, 0.55, ya, 0, 'kursi'],
          [4.7, 0.6, ya, 0, 'pot'],
          [8.4, 0.55, ya, 0, 'gas'],
          [-6.6, 0.6, ya, 0, 'meja'],
          [0.6, 0.5, ya, 0, 'ember'],
          [-9.7, 5, ya, 1.57, 'kayu'],
          [-9.3, 10, ya, 1.57, 'karung'],
          [6.6, 10.3, ya, 2.1, 'kursi'],
        ]) {
          W(x, z, y, q);
          BENDA[n](g, R);
        }
        W(4.2, 6.2, ya, -0.5);
        jemuran(g, R);
        W(6.6, 4.4, ya, -0.4);
        jemuran(g, R);
        W(9, 24, yb, 0.3);
        jemuran(g, R);
        const pk = (x, z, y, q, ...s) =>
          parkir.push([b.x + co * x - si * z, y, b.z + si * x + co * z, r + q, ...s]);
        pk(24, 17, yb, 1.75, 3, [0.2, 0.34, 0.52]);
        pk(6.6, 1.7, ya, 1.9, 13, [0.5, 0.1, 0.1]);
        pk(7.5, 1.9, ya, 1.7, 13, [0.15, 0.16, 0.2]);
        pk(13, 27, yb, 0.4, 14, [0.3, 0.5, 0.6]);
        g.tempat();
      }
    catat('benda');
    // 3. kabel menara: tiga pasang + kawat tanah, menggantung, diteruskan lurus dengan tiga menara lagi di kedua ujung sampai hilang di kabut
    // 'saluran' di paket: kabel hanya antar menara sesaluran, menurut urutan di paket. menaraUjung: 0 = tanpa menara tambahan di luar
    const SAL = new Map();
    if (menaranya.some(m => m.saluran !== undefined))
      for (const m of menaranya) SAL.set(m.saluran, [...(SAL.get(m.saluran) || []), m]);
    else if (menaranya.length) SAL.set(0, menaranya);
    for (const K of SAL.values()) {
      if (K === menaranya) K.sort((a, b) => a.z - b.z || a.x - b.x);
      const ujung = (a, b) => {
          const l = Math.hypot(a.x - b.x, a.z - b.z) || 1,
            L = Math.max(240, Math.min(330, l));
          return [1, 2, 3].map(k => {
            const x = a.x + ((a.x - b.x) / l) * L * k,
              z = a.z + ((a.z - b.z) / l) * L * k,
              y = Math.min(tinggi(x, z), tinggi(x + 3, z + 3), tinggi(x - 3, z - 3));
            g.tempat(x, y, z, a.r);
            menara(g, a.tinggi, a.lebar, 1);
            return { ...a, x, z, y };
          });
        },
        D =
          K.length > 1 && !(ATUR.menaraUjung ?? 1)
            ? K
            : K.length > 1
              ? [...ujung(K[0], K[1]).reverse(), ...K, ...ujung(K[K.length - 1], K[K.length - 2])]
              : [];
      g.tempat();
      const titik = (m, f, x) => [m.x + Math.cos(m.r) * x, m.y + f * m.tinggi, m.z + Math.sin(m.r) * x];
      for (let i = 0; i < D.length - 1; i++) {
        const a = D[i],
          b = D[i + 1],
          ab = [b.x - a.x, b.z - a.z],
          L = Math.hypot(...ab),
          tanda2 =
            Math.sign(
              (Math.cos(a.r) * -ab[1] + Math.sin(a.r) * ab[0]) *
                (Math.cos(b.r) * -ab[1] + Math.sin(b.r) * ab[0]),
            ) || 1;
        if (L > 700) continue;
        for (const [f, r] of [
          ...LENGAN.flatMap(([f, r]) => [
            [f - 0.035, r],
            [f - 0.035, -r],
          ]),
          [1, 0],
        ]) {
          const p = titik(a, f, r * a.tinggi),
            q = titik(b, f, r * b.tinggi * tanda2),
            n = 18,
            lk = (L * L) / 11000,
            P = t => [
              p[0] + (q[0] - p[0]) * t,
              p[1] + (q[1] - p[1]) * t - 4 * lk * t * (1 - t),
              p[2] + (q[2] - p[2]) * t,
            ];
          for (let k = 0; k < n; k++)
            kabel.batang(P(k / n), P((k + 1) / n), f === 1 ? 0.03 : 0.05, [0.3, 0.32, 0.34], 3, 9);
        }
      }
    }
    catat('menaraJauh');
    // 4. jalan tol, tepi sempit menghadap pabrik (atau pusat peta), pagar tinggi di dekat rel
    // Di luar peta tolnya diteruskan dalam bentuk sederhana: membelok dan turun landai sampai masuk tanah, atau ikut cermin tanahnya kalau yang lurus terkubur bukit. Kendaraan ikut hilang di ujungnya
    const tol = [],
      alur = [],
      JAUH = 450,
      sambung = (L, BT = 30.8, ekor = 1) => {
        if (!ekor) {
          const Q = sampel(L, BT).map(q => [q.x, q.z, q.y]);
          return { inti: Q, awal: [], akhir: [], lintas: Q };
        }
        const terus = (a, b, turun) => {
            const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
              X = (a[0] - b[0]) / l,
              Z = (a[1] - b[1]) / l,
              S = [];
            for (let d = 60, n = 0; d < 2600 && n < 3; d += 80) {
              const m = turun ? (d * d) / 5200 : 0,
                p = [
                  a[0] + X * d + Z * m,
                  a[1] + Z * d - X * m,
                  a[2] - (turun ? (Math.max(0, d - 140) ** 2 / (d + 260)) * 0.034 : 0),
                ];
              S.push(p);
              if (turun && p[2] < tinggi(p[0], p[1]) - 3) n++;
            }
            return S;
          },
          kubur = E => sampel(E, 20).filter(q => q.s < 900 && tinggi(q.x, q.z) > q.y + 1.5).length,
          M = cermin(L, 1400),
          i = M.indexOf(L.find(p => Math.abs(p[0]) <= SET && Math.abs(p[1]) <= SET)),
          akhir = [...L].reverse().find(p => Math.abs(p[0]) <= SET && Math.abs(p[1]) <= SET),
          j = M.indexOf(akhir);
        const satu = (a, b, kiri) => {
            const S = terus(a, b),
              C = i < 0 ? [] : kiri ? M.slice(0, i).reverse() : M.slice(j + 1);
            return C.length > 3 && kubur([kiri ? M[i] : akhir, ...C]) < kubur([a, ...S])
              ? [1, C]
              : [0, terus(a, b, 1)];
          },
          [c0, A] = satu(L[0], L[1], 1),
          [c1, Z] = satu(L[L.length - 1], L[L.length - 2], 0),
          T = L.slice(c0 ? L.indexOf(M[i]) : 0, c1 ? L.indexOf(akhir) + 1 : L.length);
        const Q = sampel([...A.reverse(), ...T, ...Z], BT),
          p = q => [q.x, q.z, q.y];
        const dekat = t =>
            Q.reduce(
              (m, q, k) =>
                Math.hypot(q.x - t[0], q.z - t[1]) < Math.hypot(Q[m].x - t[0], Q[m].z - t[1]) ? k : m,
              0,
            ),
          a = Math.max(0, dekat(T[0]) - (c0 ? 4 : 0)),
          b = Math.min(Q.length - 1, dekat(T[T.length - 1]) + (c1 ? 4 : 0)),
          n = Math.round(JAUH / BT);
        return {
          inti: Q.slice(a, b + 1).map(p),
          awal: Q.slice(0, a + 1).map(p),
          akhir: Q.slice(b).map(p),
          lintas: Q.slice(Math.max(0, a - n), b + n + 1).map(p),
        };
      };
    for (const j of TOLNYA) {
      const tinggiT = j.tiang === 'tinggi' && pembangun['tol-tinggi'],
        Y = sambung(
          j.titik.map(p => [p[0], p[2], p[1]]),
          j.bentang,
          j.ekor,
        ),
        L = Y.inti,
        P = pab ? [pab.x, pab.z] : [0, 0];
      let k = 0,
        m = 1e9;
      L.forEach((p, i) => {
        const d = Math.hypot(p[0] - P[0], p[1] - P[1]);
        if (d < m && i < L.length - 1) {
          m = d;
          k = i;
        }
      });
      const a = L[k],
        b = L[k + 1],
        kanan = -(b[1] - a[1]) * (P[0] - a[0]) + (b[0] - a[0]) * (P[1] - a[1]) > 0,
        Q = sampel(L, 8),
        pagar = [];
      for (const q of Q)
        if (RELNYA.some(l => l.titik.some(p => Math.hypot(p[0] - q.x, p[2] - q.z) < 34))) {
          const u = pagar[pagar.length - 1];
          if (u && q.s - u[1] < 40) u[1] = q.s;
          else pagar.push([q.s, q.s]);
        }
      const n0 = g.k.length,
        hanya = tinggiT
          ? { jalur: sampel(L, 15), sg: kanan ? 1 : -1 }
          : jalanTol(
              {
                jalur: L,
                tanah: tinggi,
                balik: !kanan,
                pagar: pagar.map(([p, q]) => [p - 40, q + 40]),
                bentang: j.bentang,
                lampu: j.lampu,
                muka: j.muka,
              },
              g,
            );
      const T = { jalur: hanya.jalur, sg: hanya.sg, dari: n0 };
      SGJ.set(j, T.sg);
      for (const E of [Y.awal, Y.akhir])
        if (E.length > 1) ekorTol(g, E, { tanah: tinggi, balik: !kanan, bentang: j.bentang, muka: j.muka });
      T.sampai = g.k.length;
      tol.push(T);
      const lintas = sampel(Y.lintas, 15);
      alur.push({
        jalur: lintas,
        sg: T.sg,
        jenis: 'tol',
        n: j.kendaraan ?? Math.round(lintas.total / 6.2),
        lajur: j.lajur || (tinggiT && tinggiT.lajur),
      });
    }
    if (pab) {
      const r = pab.putar * tanda,
        p0 = g.posPabrik,
        c = Math.cos(p0[3]),
        s = Math.sin(p0[3]);
      void r;
      const Q = sampel(
        PUTAR.map(([x, z]) => [p0[0] + c * x - s * z, p0[2] + s * x + c * z]),
        2.5,
      );
      for (const q of Q) q.y = tinggi(q.x, q.z) + 0.05;
      if (!Q.some(q => tertutup(q.x, q.z))) alur.push({ jalur: Q, sg: 1, jenis: 'pabrik', n: 5 });
      for (const a of g.ayun || []) alur.push(a);
    }
    catat('tol');
    // 4b. benda baru: jalan berkelas atau ber-y sendiri, butir J.benda, dan bagian jalur. Semuanya kosong untuk paket versi 1
    // relJ(j) = jalur rel.js milik jalur paket itu (dari tempat.js); garisnya menurut meter paket
    const jumlahkan = G => {
        G.total = G.length ? G[G.length - 1].s : 0;
        return G;
      },
      garisBagian = (j, q) => {
        const R = j.jenis === 'rel' && relJ(j),
          k = R && R.bagian ? R.bagian[(j.bagian || []).indexOf(q)] : null;
        return k && k.garis && k.garis.length > 1 ? jumlahkan(k.garis.map(p => ({ ...p }))) : undefined;
      },
      relHalus = j => {
        const R = j.jenis === 'rel' && relJ(j);
        if (!R || !R.garis) return null;
        const a = j.titik[0],
          b = j.titik[j.titik.length - 1],
          s0 = Math.max(0, R.terdekat(a[0], a[2]).s),
          s1 = Math.min(R.panjang, R.terdekat(b[0], b[2]).s);
        return s1 - s0 > 3 ? jumlahkan(R.garis(s0, s1)) : null;
      };
    const JLB = J.filter(j => j.jenis === 'jalan' && j.titik.length > 1 && (j.pakaiY || j.kelas)),
      jalurnya = q => (typeof q === 'object' ? q : J.find((j, i) => j.nama === q || i === q)),
      GRS = new Map(),
      garisJ = j => {
        if (!GRS.has(j))
          GRS.set(
            j,
            relHalus(j) ||
              lintasan(j.jenis === 'jalan' && !j.pakaiY ? j.titik.map(p => [p[0], p[2]]) : j.titik, tinggi),
          );
        return GRS.get(j);
      };
    {
      const D = BB.map(b => ({ ...b })),
        PORT = { rel: 'jembatan-baja', cepat: 'viaduk-cepat', tol: 'tol-tinggi', jalan: 'jalan-lintas' };
      for (const j of J) {
        const dasarB = {
            ...j,
            titik: undefined,
            bagian: undefined,
            benda: undefined,
            geser: undefined,
            jalur: j,
            rel: j.jenis === 'rel' || j.jenis === 'cepat',
            sg: SGJ.get(j),
            balik: SGJ.get(j) === -1,
          },
          BG = j.bagian || [],
          di = (jenis, a, b, q = {}) =>
            D.push({ ...dasarB, ...q, jenis, gaya: q.gaya, dari: a, sampai: b, garis: garisBagian(j, q) });
        for (const q of BG)
          if (q.jenis === 'terowongan') di('portal', q.dari, q.sampai, q);
          else if (q.jenis === 'jembatan') {
            if (j.jenis !== 'tol' || j.tiang !== 'tinggi')
              di(
                q.benda ||
                  (pembangun[q.gaya]
                    ? q.gaya
                    : /pilar/.test(q.gaya || '')
                      ? 'jembatan-pilar'
                      : PORT[j.jenis]),
                q.dari,
                q.sampai,
                q,
              );
          } else if (q.benda) di(q.benda, q.dari, q.sampai, q);
        if (j.jenis === 'tol' && j.tiang === 'tinggi' && pembangun['tol-tinggi']) di('tol-tinggi', 0, 1e9);
        if (j.jenis === 'cepat' && !BG.some(q => q.jenis === 'jembatan')) {
          let a = 0;
          const T = garisJ(j).total;
          for (const q of [...BG].sort((p, q) => (p.dari || 0) - (q.dari || 0))) {
            if ((q.dari || 0) - a > 3) di('viaduk-cepat', a, q.dari, { awalBuntu: a > 0 });
            a = Math.max(a, q.sampai ?? T);
          }
          if (T - a > 3) di('viaduk-cepat', a, T, { awalBuntu: a > 0 });
        }
        if (JLB.includes(j)) for (const q of tepiJalan(j, garisJ(j), tinggi)) D.push(q);
      }
      if (D.length || JLB.length) {
        hitung.bendaBaru = [];
        hitung.tanpaPembangun = [];
      }
      for (const j of JLB) jalanBerkelas(j);
      const alat = {
        tinggi,
        sampel,
        rng,
        J: paket,
        kabel,
        mutu: (window.Mutu && Mutu.p && Mutu.p.anak) || 1,
        bentuk: BENTUK,
        lintasan: (t, siku) => lintasan(t, tinggi, siku),
        garisJalur: q => garisJ(jalurnya(q)),
        parkir: (...q) => parkir.push(q),
        kulit,
        lalu: q => alur.push(q),
        tertutup,
      };
      for (const b of D) {
        const f = pembangun[b.jenis];
        if (!f) {
          hitung.tanpaPembangun.push(b.jenis);
          continue;
        }
        const n0 = g.k.length,
          nd = (g.geladak || []).length;
        try {
          if (b.garis);
          else if (b.titik) b.garis = sepotong(lintasan(b.titik, tinggi, b.siku), b.dari, b.sampai);
          else if (b.jalur !== undefined) {
            const j = jalurnya(b.jalur);
            if (!j) throw Error('jalur tidak ada: ' + b.jalur);
            b.garis = sepotong(garisJ(j), b.dari, b.sampai);
          }
          if (b.garis && b.geser) {
            const T = b.garis.total;
            b.garis = b.garis.map(q => {
              const x = q.x - q.tz * b.geser,
                z = q.z + q.tx * b.geser;
              return { ...q, x, z, y: b.ikutTanah ? tinggi(x, z) : q.y };
            });
            b.garis.total = T;
          }
          if (!b.garis || b.garis.length > 1) f(g, b, alat);
        } catch (e) {
          (hitung.galatBenda ||= []).push(b.jenis + ': ' + e.message);
          console.error('benda ' + b.jenis + ': ' + e.message);
        }
        if ((g.geladak || []).length > nd) (g.rangka ||= []).push([n0, g.k.length]);
        g.tempat();
        kabel.tempat();
        hitung.bendaBaru.push([b.jenis, g.k.length - n0]);
      }
    }
    // Jalan berkelas: pita di lintasan tembus pandang yang sama dengan jalan biasa. kabel.w = [setengah lebar dengan bahu, setengah lebar aspal; negatif = jalan lama], kabel.c.r = 1 garis tengah putus-putus
    function jalanBerkelas(j) {
      const raya = j.kelas === 'raya',
        lama = j.kelas === 'lama',
        lb = (j.lebar || (raya ? 9.6 : 5.5)) / 2,
        h = j.aspal ? j.aspal / 2 : raya ? Math.min(3.5, lb - 0.6) : lb - 0.3,
        polosJ = !raya && !lama,
        dl = q => Math.abs(q.x) <= SET && Math.abs(q.z) <= SET,
        Q = sampel(cermin(j.titik.map(p => [p[0], p[2], p[1]])), 2.5),
        JB = (j.bagian || [])
          .filter(q => q.jenis === 'jembatan' || q.jenis === 'terowongan')
          .map(q => sepotong(garisJ(j), q.dari, q.sampai)),
        diB = q =>
          JB.some(G =>
            G.some(
              p =>
                Math.abs(p.x - q.x) < 1.6 &&
                Math.abs(p.z - q.z) < 1.6 &&
                Math.hypot(p.x - q.x, p.z - q.z) < 1.6,
            ),
          ),
        pakai = q => j.pakaiY && dl(q);
      for (const q of Q) q.y = (pakai(q) ? q.y : tinggi(q.x, q.z)) + 0.06;
      const n = j.kendaraan ?? Math.round(Q.total / (raya ? 32 : 60));
      if (n && !lama) alur.push({ jalur: Q, sg: 1, jenis: raya ? 'raya' : 'jalan', n });
      const U = polosJ
          ? [-lb - 0.25, -lb + 0.4, 0, lb - 0.4, lb + 0.25]
          : [-lb - 0.3, -h, -h * 0.5, 0, h * 0.5, h, lb + 0.3],
        NU = U.length,
        lk = i => {
          const a = Q[Math.max(0, i - 6)],
            b = Q[Math.min(Q.length - 1, i + 6)];
          return (
            Math.abs(Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz)) /
            Math.max(1, b.s - a.s)
          );
        };
      let sb,
        dB = false;
      const Y = (q, x, z, u) => {
        const t = tinggi(x, z) + 0.05;
        if (!pakai(q)) return t;
        const y = q.y - 0.01;
        return Math.abs(u) > h + 0.1
          ? Math.abs(t - y) < 1.1
            ? t
            : Math.min(t, y) < y
              ? y - 0.04
              : y + 0.3
          : t > y && t < y + 0.6
            ? t
            : y;
      };
      Q.forEach((q, i) => {
        const o = kabel.p.length / 3,
          bB = diB(q),
          putus = j.garis === 'putus' || (j.garis !== 'penuh' && lk(i) < 1 / 130) ? 1 : 0;
        for (const u of U) {
          const x = q.x - q.tz * u,
            z = q.z + q.tx * u;
          kabel.p.push(x, Y(q, x, z, u), z);
          kabel.n.push(0, 1, 0);
          if (polosJ) {
            const w = Math.abs(u) > lb ? [0.47, 0.44, 0.39] : [0.33, 0.33, 0.34];
            kabel.c.push(...w, 1);
          } else kabel.c.push(putus, 0, 0, 1);
          kabel.u.push(u, q.s);
          kabel.w.push(lb, polosJ ? 0 : lama ? -h : h);
        }
        if (i && !(bB && dB))
          for (let k = 0; k < NU - 1; k++) {
            kabel.i.push(sb + k, o + k, o + k + 1, sb + k, o + k + 1, sb + k + 1);
            kabel.k.push(9, 9);
          }
        // jalan yang lebih tinggi dari tanahnya: tembok sisi sampai ke tanah, dan lantai untuk tabrakan
        if (i && pakai(q) && !bB && !dB) {
          const p = Q[i - 1],
            W = (q, u, y) => [q.x - q.tz * u, y, q.z + q.tx * u];
          let isi = 0;
          for (const s of [-1, 1]) {
            const e = s * (lb + 0.25),
              A = W(p, e, p.y - 0.07),
              B = W(q, e, q.y - 0.07),
              ta = tinggi(A[0], A[2]),
              tb = tinggi(B[0], B[2]),
              d = Math.max(A[1] - ta, B[1] - tb);
            if (d > 0.35) {
              isi = 1;
              g.q(
                A,
                B,
                [B[0], Math.min(tb, B[1]) - 0.6, B[2]],
                [A[0], Math.min(ta, A[1]) - 0.6, A[2]],
                'px',
                {
                  t: d > 1.4 ? [0.62, 0.61, 0.58] : [0.5, 0.42, 0.33],
                  ...(d > 1.4 ? { k: 0.04 } : {}),
                  n: [-q.tz * s, 0, q.tx * s],
                  mx: [p.s, q.s],
                  uk: 2.5,
                },
              );
            }
          }
          if (isi) {
            const A = W(p, -lb, p.y - 0.07),
              B = W(q, -lb, q.y - 0.07),
              C = W(q, lb, q.y - 0.07),
              D = W(p, lb, p.y - 0.07);
            g.tabrak(A, B, C, A, C, D);
          }
        }
        sb = o;
        dB = bB;
      });
    }
    if (hitung.bendaBaru) catat('bendaBaru');
    const u0 = g.k.length;
    tanam(g, parkir);
    hitung.urai = { ...urai, parkir: g.k.length - u0 };

    // ---------- kisi: puncak atap untuk tabrakan, dan topeng bayangan ----------
    const ATAP = new Float32Array(LUAS * LUAS).fill(-1e9),
      KOLONG = new Float32Array(LUAS * LUAS).fill(-1e9),
      N = g.k.length,
      sM = [0, 1, 0],
      pakaiMatahari = s => {
        const v = s ? larik(s) : paket.matahari || [0.5, 0.78, 0.38],
          l = Math.hypot(...v);
        for (let i = 0; i < 3; i++) sM[i] = v[i] / l;
      };
    pakaiMatahari(sunDir || udara.sunDir);
    // Dek dari benda baru: g.geladak = [{dari, sampai, tebal}] (nomor segitiga). DEK dipakai hanya kalau ada; lokasi tanpa dek baru memakai tebal 4,6 seperti semula. RGK = bagian jembatan yang bukan dek (pagar, balok bawah, kabel)
    const DEK = (g.geladak || []).length
        ? [...tol.map(q => ({ dari: q.dari, sampai: q.sampai, tebal: 4.6 })), ...g.geladak]
        : null,
      NOMOR = DEK && new Uint16Array(LUAS * LUAS),
      RGK = 65535;
    const HT = g.hantu || [],
      NH = N + HT.length / 9,
      NDEK = DEK && new Uint16Array(NH);
    if (DEK) {
      for (const [a, b] of g.rangka || []) NDEK.fill(RGK, a, b);
      DEK.forEach((q, i) => NDEK.fill(i + 1, q.dari, q.sampai));
    }
    const sapu = isi => {
      for (let t = 0; t < NH; t++) {
        if (hitung.tiang0 && t >= hitung.tiang0[0] && t < hitung.tiang0[1]) continue;
        const h9 = t >= N,
          a = h9 ? (t - N) * 9 : g.i[t * 3] * 3,
          b = h9 ? a + 3 : g.i[t * 3 + 1] * 3,
          c = h9 ? a + 6 : g.i[t * 3 + 2] * 3,
          p = h9 ? HT : g.p,
          kb = h9 ? 0 : g.c[(a / 3) * 4 + 3];
        if ((kb > 0.14 && kb < 0.2) || kb === 0.63 || (kb === 0.5 && g.w[(a / 3) * 2] < 0.35)) continue;
        const ax = p[a],
          az = p[a + 2],
          bx = p[b],
          bz = p[b + 2],
          cx = p[c],
          cz = p[c + 2],
          D = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
        if (Math.abs(D) < 0.12) continue;
        const lebih = 0.3,
          ld = DEK ? NDEK[t] : tol.some(q => t >= q.dari && t < q.sampai),
          l1 = (Math.hypot(cx - bx, cz - bz) / Math.abs(D)) * lebih,
          l2 = (Math.hypot(cx - ax, cz - az) / Math.abs(D)) * lebih,
          l3 = (Math.hypot(bx - ax, bz - az) / Math.abs(D)) * lebih;
        const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) + SET - 0.8)),
          x1 = Math.min(LUAS - 1, Math.ceil(Math.max(ax, bx, cx) + SET)),
          z0 = Math.max(0, Math.floor(Math.min(az, bz, cz) + SET - 0.8)),
          z1 = Math.min(LUAS - 1, Math.ceil(Math.max(az, bz, cz) + SET)),
          yb = Math.max(p[a + 1], p[b + 1], p[c + 1]);
        for (let j = z0; j <= z1; j++)
          for (let i = x0; i <= x1; i++) {
            const x = i - SET + 0.5,
              z = j - SET + 0.5,
              u = ((x - ax) * (cz - az) - (cx - ax) * (z - az)) / D,
              v = ((bx - ax) * (z - az) - (x - ax) * (bz - az)) / D;
            if (u < -l2 || v < -l3 || 1 - u - v < -l1) continue;
            const y = Math.min(yb, p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v),
              k = j * LUAS + i;
            isi(k, y, ld);
          }
      }
    };
    sapu((k, y, ld) => {
      if (y > ATAP[k]) {
        ATAP[k] = y;
        if (ld) KOLONG[k] = Math.max(KOLONG[k], -1e8);
        else KOLONG[k] = -1e9;
        if (DEK) NOMOR[k] = ld;
      }
    });
    for (const q of g.ayun || [])
      for (let j = -2; j <= 2; j++)
        for (let i = -2; i <= 2; i++) {
          const x = Math.floor(q.x + i + SET),
            z = Math.floor(q.z + j + SET);
          if (Math.hypot(i, j) < 2.3 && x >= 0 && z >= 0 && x < LUAS && z < LUAS)
            ATAP[z * LUAS + x] = Math.max(ATAP[z * LUAS + x], q.y + 2.9);
        } // badan ekskavator yang berputar
    for (const m of g.kerucut ? [...menaranya, ...g.kerucut] : menaranya)
      for (let j = -4; j <= 4; j++)
        for (let i = -4; i <= 4; i++) {
          const d = Math.hypot(i, j),
            x = Math.floor(m.x + i + SET),
            z = Math.floor(m.z + j + SET);
          if (d <= m.lebar / 2 + 0.5 && x >= 0 && z >= 0 && x < LUAS && z < LUAS)
            ATAP[z * LUAS + x] = Math.max(
              ATAP[z * LUAS + x],
              m.y + (d < 1.6 ? m.tinggi : m.tinggi * 0.62 * Math.max(0.1, 1 - (d - 1.6) / 2.4)),
            );
        }
    for (let k = 0; k < KOLONG.length; k++)
      if (KOLONG[k] === -1e8)
        KOLONG[k] = ATAP[k] - (DEK ? (NOMOR[k] === RGK ? 0.6 : DEK[NOMOR[k] - 1].tebal) : 4.6);
      else KOLONG[k] = -1e9;
    // Lapisan kedua: atap tertinggi di bawah dek (rumah, tembok, atau dek lain yang lebih rendah). BAWAH2 = sisi bawahnya kalau itu dek
    // Pagar di atas dek dan balok di bawahnya disatukan dengan dek kalau celahnya kurang dari 3 m. Bagian jembatan yang tidak dekat dek mana pun tetap padat sampai tanah
    const BAWAH = DEK && new Float32Array(LUAS * LUAS).fill(-1e9),
      BAWAH2 = DEK && new Float32Array(LUAS * LUAS).fill(-1e9);
    if (DEK) {
      const ADA = new Uint8Array(LUAS * LUAS);
      for (let u = 0; u < 3; u++)
        sapu((k, y, ld) => {
          if (!ld || KOLONG[k] < -1e8 || y < KOLONG[k] - 3) return;
          if (ld !== RGK) ADA[k] = 1;
          KOLONG[k] = Math.min(KOLONG[k], y - (ld === RGK ? 0.3 : DEK[ld - 1].tebal));
        });
      for (let k = LUAS + 1; k < LUAS * LUAS - LUAS - 1; k++)
        if (NOMOR[k] === RGK && !ADA[k] && !(ADA[k - 1] || ADA[k + 1] || ADA[k - LUAS] || ADA[k + LUAS]))
          KOLONG[k] = -1e9;
      sapu((k, y, ld) => {
        if (ld !== RGK && KOLONG[k] > -1e8 && y < KOLONG[k] + 0.05 && y > BAWAH[k]) {
          BAWAH[k] = y;
          BAWAH2[k] = ld ? y - DEK[ld - 1].tebal : -1e9;
        }
      });
    }
    // Tiang tol: TIANG[k] = nomor tiang + 1 di petak 1 m itu, lalu dicek persis ke kotaknya
    const tiang = g.tiang || [],
      TIANG = new Uint16Array(LUAS * LUAS);
    tiang.forEach((q, n) => {
      const r = Math.ceil(Math.hypot(q.a, q.b)) + 1,
        X = Math.floor(q.x + SET),
        Z = Math.floor(q.z + SET);
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++)
          if (X + i >= 0 && Z + j >= 0 && X + i < LUAS && Z + j < LUAS && Math.hypot(i, j) <= r)
            TIANG[(Z + j) * LUAS + X + i] = n + 1;
    });
    const diTiang = (k, x, z, y) => {
      if (!TIANG[k]) return false;
      const q = tiang[TIANG[k] - 1],
        X = x - q.x,
        Z = z - q.z;
      return y < q.y1 && Math.abs(q.c * X + q.s * Z) < q.a && Math.abs(-q.s * X + q.c * Z) < q.b;
    };
    const halangan = (x, z, y) => {
      const i = Math.floor(x + SET),
        j = Math.floor(z + SET);
      if (i < 0 || j < 0 || i >= LUAS || j >= LUAS) return undefined;
      const k = j * LUAS + i,
        a = ATAP[k];
      if (y !== undefined && y < KOLONG[k] && diTiang(k, x, z, y)) return tiang[TIANG[k] - 1].y1;
      if (BAWAH && y !== undefined && y < KOLONG[k])
        return BAWAH[k] > -1e8 && y >= BAWAH2[k] ? BAWAH[k] : undefined;
      return a < -1e8 || (y !== undefined && y < KOLONG[k]) ? undefined : a;
    };
    const terpakaiAtap = (x, z) => {
      const a = halangan(x, z);
      return a !== undefined && a > tinggi(x, z) + 2;
    };
    // Hanya kalau cahaya.js tidak dimuat (LAMA): dengan cahaya.js lembar ini tidak pernah tampil, jadi tidak dihitung sama sekali.
    // Bayangan: semua segitiga dijatuhkan searah matahari ke tanah, digambar jadi satu topeng 2048 (0,47 m per titik), lalu ditempel ke tanah
    const LAMA = !window.Cahaya,
      NB = LAMA ? 2048 : 4,
      SK = NB / LUAS,
      kv = document.createElement('canvas');
    kv.width = kv.height = NB;
    const cx = kv.getContext('2d', { willReadFrequently: true });
    cx.fillStyle = '#fff';
    const nv = g.p.length / 3,
      bx = new Float32Array(nv),
      bz = new Float32Array(nv),
      nvB = LAMA ? nv : 0,
      NBt = LAMA ? N : 0,
      kx = sM[0] / Math.max(0.25, sM[1]),
      kz = sM[2] / Math.max(0.25, sM[1]);
    for (let i = 0; i < nvB; i++) {
      const x = g.p[i * 3],
        y = g.p[i * 3 + 1],
        z = g.p[i * 3 + 2];
      let h = Math.max(0, y - tinggi(x, z));
      h = Math.max(0, y - tinggi(x - kx * h, z - kz * h));
      bx[i] = (x - kx * h + SET) * SK;
      bz[i] = (z - kz * h + SET) * SK;
    }
    const TB = g.tanpaBayang || [];
    cx.beginPath();
    let nn = 0;
    for (let t = 0; t < NBt; t++) {
      const a = g.i[t * 3],
        b = g.i[t * 3 + 1],
        c = g.i[t * 3 + 2];
      if (g.k[t] < 0.35 || g.c[a * 4 + 3] === 0.5 || TB.some(q => t >= q[0] && t < q[1])) continue;
      const D = (bx[b] - bx[a]) * (bz[c] - bz[a]) - (bx[c] - bx[a]) * (bz[b] - bz[a]);
      if (Math.abs(D) < 0.1) continue;
      cx.moveTo(bx[a], bz[a]);
      if (D > 0) {
        cx.lineTo(bx[b], bz[b]);
        cx.lineTo(bx[c], bz[c]);
      } else {
        cx.lineTo(bx[c], bz[c]);
        cx.lineTo(bx[b], bz[b]);
      }
      cx.closePath();
      if (++nn % 400 === 0) {
        cx.fill();
        cx.beginPath();
      }
    }
    cx.fill();
    const px = cx.getImageData(0, 0, NB, NB).data,
      tp = new Uint8Array(NB * NB);
    for (let i = 0; i < tp.length; i++) tp[i] = px[i * 4 + 3];
    kv.width = kv.height = 1;
    const bayanganT = BABYLON.RawTexture.CreateRTexture(
      tp,
      NB,
      NB,
      scene,
      true,
      false,
      BABYLON.Texture.TRILINEAR_SAMPLINGMODE,
      BABYLON.Constants.TEXTURETYPE_UNSIGNED_BYTE,
    );
    bayanganT.wrapU = bayanganT.wrapV = 0;
    bayanganT.anisotropicFilteringLevel = 4;
    const S4 = 4,
      NS = NB / S4,
      nomor = new Int32Array((NS + 1) * (NS + 1)).fill(-1),
      sudut = (i, j) => {
        const k = j * (NS + 1) + i;
        if (nomor[k] < 0) {
          const x = (i / NS) * LUAS - SET,
            z = (j / NS) * LUAS - SET;
          nomor[k] = kabel.p.length / 3;
          kabel.p.push(x, tinggi(x, z), z);
          kabel.n.push(0, 1, 0);
          kabel.c.push(0, 0, 0, 0);
          kabel.u.push(i / NS, j / NS);
          kabel.w.push(0, 0);
        }
        return nomor[k];
      };
    const kena = (i, j) => {
      let ada = 0;
      for (let v = -1; v <= S4 && !ada; v++)
        for (let u = -1; u <= S4; u++) {
          const a = i * S4 + u,
            b = j * S4 + v;
          if (a >= 0 && b >= 0 && a < NB && b < NB && tp[b * NB + a] > 8) {
            ada = 1;
            break;
          }
        }
      if (!ada) return 0;
      const x = ((i + 0.5) / NS) * LUAS,
        z = ((j + 0.5) / NS) * LUAS,
        k = Math.min(LUAS - 1, z | 0) * LUAS + Math.min(LUAS - 1, x | 0);
      const h = tinggi(x - SET, z - SET);
      if (KOLONG[k] > -1e8 && ATAP[k] - h < 3.6) return -1;
      if (ATAP[k] > -1e8) {
        let n = 0;
        for (let v = -1; v < 2; v++)
          for (let u = -1; u < 2; u++) {
            const w = ATAP[k + v * LUAS + u];
            if (w > -1e8 && w - h < 2.9 && Math.abs(w - ATAP[k]) < 0.03) n++;
          }
        if (n > 8) return -1;
      }
      return 1;
    }; // muka tol dan lantai beton yang hampir rata dengan tanah tidak dibayangi
    const kotakB = (i, j, l) => {
        const a = sudut(i, j),
          b = sudut(i + l, j),
          c = sudut(i + l, j + l),
          d = sudut(i, j + l);
        kabel.i.push(a, b, c, a, c, d);
        kabel.k.push(0.01, 0.01);
      },
      Tt = (i, j) => tinggi((i / NS) * LUAS - SET, (j / NS) * LUAS - SET);
    if (LAMA)
      for (let j = 0; j < NS; j += 4)
        for (let i = 0; i < NS; i += 4) {
          const M4 = [];
          let utuh = 1;
          for (let v = 0; v < 4; v++)
            for (let u = 0; u < 4; u++) {
              const q = kena(i + u, j + v);
              if (q > 0) M4.push([i + u, j + v]);
              else if (q < 0) utuh = 0;
            }
          if (!M4.length) continue; // tanah rata cukup satu kotak 7,5 m
          const a = Tt(i, j),
            b = Tt(i + 4, j),
            c = Tt(i + 4, j + 4),
            d = Tt(i, j + 4);
          let beda = 0;
          for (let v = 0; v <= 4; v++)
            for (let u = 0; u <= 4; u++) {
              const p = u / 4,
                q = v / 4,
                r = p > q ? a + (b - a) * p + (c - b) * q : a + (c - d) * p + (d - a) * q;
              beda = Math.max(beda, Math.abs(Tt(i + u, j + v) - r));
            }
          if (beda < 0.05 && utuh && M4.length > 3) kotakB(i, j, 4);
          else for (const [u, v] of M4) kotakB(u, v, 1);
        }
    // 5. jalan biasa: pita aspal tipis yang mengikuti tanah. Tanah di luar peta adalah cermin dari dalam, jadi jalannya juga dicerminkan 300 m supaya tidak putus
    for (const j of J)
      if (j.jenis === 'jalan' && j.titik.length > 1 && !JLB.includes(j)) {
        const Q = sampel(cermin(j.titik.map(p => [p[0], p[2]])), 3),
          l = (j.lebar || 5.5) / 2,
          U = [-l - 0.25, -l + 0.4, 0, l - 0.4, l + 0.25];
        let sb;
        for (const q of Q) q.y = tinggi(q.x, q.z) + 0.06;
        alur.push({ jalur: Q, sg: 1, jenis: 'jalan', n: Math.round(Q.total / 60) });
        Q.forEach((q, i) => {
          const o = kabel.p.length / 3;
          for (const u of U) {
            const x = q.x - q.tz * u,
              z = q.z + q.tx * u,
              w = Math.abs(u) > l ? [0.5, 0.46, 0.39] : [0.44, 0.424, 0.385];
            kabel.p.push(x, tinggi(x, z) + 0.05, z);
            kabel.n.push(0, 1, 0);
            kabel.c.push(...w, 1);
            kabel.u.push(u, q.s);
            kabel.w.push(l, 0);
          }
          if (i)
            for (let k = 0; k < 4; k++) {
              kabel.i.push(sb + k, o + k, o + k + 1, sb + k, o + k + 1, sb + k + 1);
              kabel.k.push(9, 9);
            }
          sb = o;
        });
      }

    // 6. noda di halaman pabrik dan parkiran: oli di bawah kendaraan, jejak ban melengkung, retakan berumput, bekas tumpahan semen. Tempelan tembus pandang, ikut lintasan yang sama dengan jalan
    {
      const R = rng(311),
        noda = (x, z, r, a, b, w, jenis, kuat, n = 2) => {
          const o = kabel.p.length / 3,
            c = Math.cos(r),
            s = Math.sin(r);
          for (let j = 0; j <= n; j++)
            for (let i = 0; i <= n; i++) {
              const u = (i / n) * 2 - 1,
                v = (j / n) * 2 - 1,
                X = x + c * u * a - s * v * b,
                Z = z + s * u * a + c * v * b;
              kabel.p.push(X, tinggi(X, Z) + 0.04, Z);
              kabel.n.push(0, 1, 0);
              kabel.c.push(...w, jenis);
              kabel.u.push(u, v);
              kabel.w.push(kuat, x * 3.1 + z);
            }
          for (let j = 0; j < n; j++)
            for (let i = 0; i < n; i++) {
              const p = o + j * (n + 1) + i;
              kabel.i.push(p, p + 1, p + n + 2, p, p + n + 2, p + n + 1);
              kabel.k.push(9, 9);
            }
        };
      for (const [b, i, r, a, c] of rumahnya) {
        const k = ((i * 37) % 17) / 17;
        noda(
          b.x,
          b.z,
          r,
          a + 2.6 + k * 1.2,
          c + 2.4 + k,
          [0.57 + 0.06 * k, 0.5 + 0.05 * k, 0.39 + 0.05 * k],
          1.8,
          0.8,
          4,
        );
      }
      const jejak = (P, w, kuat) => {
        const Q = sampel(P, 2.2);
        for (const sisi of [-0.95, 0.95]) {
          const o = kabel.p.length / 3;
          Q.forEach((q, i) => {
            for (const e of [-1, 1]) {
              const u = sisi + e * 0.22,
                X = q.x - q.tz * u,
                Z = q.z + q.tx * u;
              kabel.p.push(X, tinggi(X, Z) + 0.045, Z);
              kabel.n.push(0, 1, 0);
              kabel.c.push(...w, 2);
              kabel.u.push(e, q.s);
              kabel.w.push(kuat * Math.min(1, Math.min(i, Q.length - 1 - i) / 3), sisi);
            }
            if (i) {
              const a = o + i * 2;
              kabel.i.push(a - 2, a, a + 1, a - 2, a + 1, a - 1);
              kabel.k.push(9, 9);
            }
          });
        }
      };
      for (const q of parkir)
        if (q[4] > 1 && q[4] < 12 && R() < 0.55)
          noda(
            q[0] + (R() - 0.5) * 1.4,
            q[2] + (R() - 0.5),
            R() * 3,
            0.5 + R() * 0.9,
            0.4 + R() * 0.6,
            [0.2, 0.19, 0.185],
            1.5,
            0.18 + R() * 0.14,
            1,
          );
      if (pab) {
        const r = pab.putar * tanda,
          c = Math.cos(r),
          s = Math.sin(r),
          W = (x, z) => [pab.x + c * x - s * z, pab.z + s * x + c * z];
        for (let k = 0; k < 26; k++) {
          const [x, z] = W(30 + R() * 130, -8 - R() * 104),
            t = R();
          if (terpakaiAtap(x, z)) continue;
          t < 0.4
            ? noda(x, z, R() * 3, 5 + R() * 5, 4 + R() * 4, [0.34, 0.37, 0.2], 1.7, 0.8, 4)
            : t < 0.72
              ? noda(x, z, R() * 3, 2 + R() * 4, 1.4 + R() * 2.4, [0.72, 0.7, 0.66], 1.5, 0.22, 2)
              : noda(x, z, R() * 3, 1.5 + R() * 3, 1 + R() * 2, [0.44, 0.42, 0.4], 1.5, 0.18, 2);
        }
        for (const [w, kuat, ...P] of [
          [[0.7, 0.68, 0.63], 0.5, [66, -2], [80, -12], [84, -28], [88, -44], [101, -56]],
          [[0.7, 0.68, 0.63], 0.45, [71, 0], [84, -9], [92, -24], [104, -34], [122, -38]],
          [[0.28, 0.27, 0.26], 0.34, [48, -2], [66, -1], [84, -3], [106, -1], [130, -1]],
          [[0.28, 0.27, 0.26], 0.3, [82, -6], [81, -24], [83, -44], [78, -70], [60, -92]],
          [[0.7, 0.68, 0.63], 0.4, [86, -50], [94, -66], [112, -72], [140, -70], [160, -76]],
        ])
          jejak(
            P.map(p => W(...p)),
            w,
            kuat * 0.5,
          );
      }
    }

    // ---------- mesh: petak kd supaya yang di luar pandangan terbuang ----------
    // bentuk asli untuk tabrakan: semua segitiga diam, batang rangka jadi batang bulat, talang, lalu kabel (bidang jalan, noda, dan bayangan di kabel tidak ikut)
    if (tabrak) {
      const batangBaja =
        g.rangka &&
        (t =>
          Math.abs(g.c[g.i[t * 3] * 4 + 3] - 0.5) < 0.04 && g.rangka.some(([a, b]) => t >= a && t < b)
            ? 'baja'
            : undefined);
      tabrak.geo(g, { sampai: N, jenis: batangBaja });
      tabrak.geo(HIAS);
      tabrak.geo(kabel, {
        jenis: t => {
          const k = kabel.c[kabel.i[t * 3] * 4 + 3];
          return k > 0.45 && k < 0.55 ? 'kabel' : null;
        },
      });
    }
    const at = tekstur || atlas(scene, dasar + 'atlas.jpg'),
      b1 = bahan(scene, at),
      b2 = bahan(scene, at, { bergerak: true }),
      b3 = bahanAlfa(
        scene,
        bayanganT,
        JLB.some(j => j.kelas === 'raya' || j.kelas === 'lama'),
      ),
      mesh = [];
    searah(g, 0, u0);
    g.k = ukuran(g);
    const pejal = t => {
      if (g.alatDiam && t >= g.alatDiam[0] && t < g.alatDiam[1]) return false;
      const k = g.c[g.i[t * 3] * 4 + 3];
      return (k > 0.0005 && k < 0.05) || (k > 0.2 && k < 0.55);
    };
    const b1p = bahan(scene, at);
    b1p.backFaceCulling = b2.backFaceCulling = true;
    const aturF = b1.setFloat.bind(b1);
    b1.setFloat = (n, v) => {
      b1p.setFloat(n, v);
      return aturF(n, v);
    }; // cahaya.js mengatur 'titik' lewat b1 saat memanggang, kembarannya ikut
    // Bentuk jauh kendaraan parkir dan alat berat, lalu talang rumah, ditaruh di belakang titik yang lama. Kisi tabrakan dan peta bayangan tetap memakai segitiga 0..N saja
    const alatnya = g.alatnya || [],
      tanamN = g.tanamnya,
      bentukJ = j => {
        const F = tanam(new Geo(), parkir, j);
        F.ringkas(...(j > 1 ? [0.25, 0.55, 2] : [0.16, 0.3, 1]));
        F.alatJ = alatnya.map(q => {
          const a = F.k.length;
          q[2](F);
          return [a, F.k.length];
        });
        return searah(F);
      },
      F1 = bentukJ(1),
      F2 = bentukJ(2);
    searah(HIAS);
    const sambungGeo = G => {
        const o = g.p.length / 3,
          t = g.k.length,
          U = ukuran(G);
        for (const k of 'pncuw') {
          const A = g[k],
            Z = G[k];
          for (let i = 0; i < Z.length; i++) A.push(Z[i]);
        }
        for (let i = 0; i < G.i.length; i++) g.i.push(G.i[i] + o);
        for (let i = 0; i < U.length; i++) g.k.push(U[i]);
        return t;
      },
      tJ = [
        [F1, sambungGeo(F1)],
        [F2, sambungGeo(F2)],
      ],
      tH = sambungGeo(HIAS),
      tAkhir = g.k.length;
    // Kelompok: satu petak 16 m (bidang besar 48 m) atau satu kendaraan. L = segitiga dari yang besar ke kecil, J = bentuk sedang dan jauhnya
    const KL = [],
      petakan = new Map(),
      milik = new Int32Array(N).fill(-1);
    const benda = (a, b, J, m) => {
      for (let t = a; t < b; t++) milik[t] = 1;
      const isi = (a, b) => Array.from({ length: b - a }, (_, i) => a + i);
      KL.push({ m, L: isi(a, b), J: J.map(q => isi(...q)) });
    };
    tanamN.forEach(([a, b], i) =>
      benda(
        a,
        b,
        tJ.map(([F, o]) => F.tanamnya[i].map(v => v + o)),
        1,
      ),
    );
    alatnya.forEach(([a, b], i) =>
      benda(
        a,
        b,
        tJ.map(([F, o]) => F.alatJ[i].map(v => v + o)),
        0,
      ),
    );
    for (let t = 0; t < tAkhir; t++) {
      if (t < N ? milik[t] > 0 : t < tH) continue;
      const besar = g.k[t] > 4,
        m = t < N && (besar || !pejal(t) || g.k[t] > 1) ? 0 : 1,
        u = besar ? 48 : 16;
      let x = 0,
        z = 0;
      for (let q = 0; q < 3; q++) {
        const v = g.i[t * 3 + q] * 3;
        x += g.p[v] / 3;
        z += g.p[v + 2] / 3;
      }
      const kunci =
        (m * 2 + (besar ? 1 : 0)) * 1e8 + (Math.floor(x / u) + 4000) * 1e4 + Math.floor(z / u) + 4000;
      let k = petakan.get(kunci);
      if (!k) {
        petakan.set(kunci, (k = { m, L: [], J: null }));
        KL.push(k);
      }
      k.L.push(t);
    }
    const nK = KL.length,
      KOTAK = new Float32Array(nK * 7),
      LOD = [],
      IX = new Uint32Array(tAkhir * 3);
    let oi = 0;
    KL.forEach((k, c) => {
      const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
        simpan = L => {
          L.sort((a, b) => g.k[b] - g.k[a]);
          const o = oi;
          for (const t of L)
            for (let q = 0; q < 3; q++) {
              const v = (IX[oi++] = g.i[t * 3 + q]);
              for (let e = 0; e < 3; e++) {
                const w = g.p[v * 3 + e];
                if (w < B[e]) B[e] = w;
                if (w > B[e + 3]) B[e + 3] = w;
              }
            }
          return { o, lod: hitungLod(L, g.k) };
        };
      LOD.push([k.L, ...(k.J || [])].map(simpan));
      KOTAK.set(B, c * 7);
      KOTAK[c * 7 + 6] = Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 2;
    });
    hitung.kelompok = nK;
    // Jaring utuh hanya untuk memanggang bayangan (layerMask 0, tidak pernah tampil di layar)
    const utuh = g.sebagian([]);
    for (const k of 'pncuw') utuh[k] = g[k];
    const dua = [[], []];
    for (let t = 0; t < N; t++) dua[t >= u0 || (pejal(t) && g.k[t] <= 1) ? 1 : 0].push(t);
    const jaringUtuh = [],
      buatUtuh = (L, i) => {
        const ix = new Uint32Array(L.length * 3);
        L.forEach((t, n) => {
          for (let q = 0; q < 3; q++) ix[n * 3 + q] = g.i[t * 3 + q];
        });
        const m = new BABYLON.Mesh('bangunanUtuh' + i, scene),
          ge = new BABYLON.Geometry('bangunanUtuh-titik' + i, scene);
        if (!i) {
          const d = new BABYLON.VertexData();
          d.positions = new Float32Array(g.p);
          d.normals = new Float32Array(g.n);
          d.colors = new Float32Array(g.c);
          d.uvs = new Float32Array(g.u);
          d.uvs2 = new Float32Array(g.w);
          d.applyToGeometry(ge);
        } else
          for (const k of ['position', 'normal', 'color', 'uv', 'uv2'])
            ge.setVerticesBuffer(jaringUtuh[0].getVertexBuffer(k));
        ge.setIndices(ix, g.p.length / 3);
        ge.applyToMesh(m);
        m.hasVertexAlpha = false;
        m.isPickable = false;
        m.material = i ? b1p : b1;
        m.layerMask = 0;
        m._lod = [ix.length];
        jaringUtuh.push(m);
        mesh.push(m);
      };
    dua.forEach(buatUtuh);
    // Urutan gambar dari yang dekat: dinding depan menutup yang di belakangnya sebelum warnanya dihitung
    const EMBER = 64,
      kepalaE = new Int32Array(EMBER),
      lanjutE = new Int32Array(nK),
      jarakE = new Float32Array(nK),
      isiPetak = bm => (T, P) => {
        kepalaE.fill(-1);
        const D2 = (P.f * KETAT) / P.mutu;
        for (let c = nK - 1; c >= 0; c--) {
          if (KL[c].m !== bm) continue;
          const o = c * 7,
            ax = KOTAK[o],
            ay = KOTAK[o + 1],
            az = KOTAK[o + 2],
            bx = KOTAK[o + 3],
            by = KOTAK[o + 4],
            bz = KOTAK[o + 5];
          if (!P.terlihat((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, KOTAK[o + 6])) continue;
          const dx = Math.max(ax - P.x, 0, P.x - bx),
            dy = Math.max(ay - P.y, 0, P.y - by),
            dz = Math.max(az - P.z, 0, P.z - bz),
            d = Math.sqrt(dx * dx + dy * dy + dz * dz),
            e = Math.min(EMBER - 1, (Math.sqrt(d) * 1.8) | 0);
          jarakE[c] = d;
          lanjutE[c] = kepalaE[e];
          kepalaE[e] = c;
        }
        for (let e = 0; e < EMBER; e++)
          for (let c = kepalaE[e]; c >= 0; c = lanjutE[c]) {
            const d = jarakE[c],
              q = LOD[c],
              s = q[1] ? q[bentuk((d * P.f) / P.mutu)] : q[0],
              n = s.lod[tingkatUntuk(d * D2)];
            T.muat(n);
            const D = T.data;
            let m = T.n;
            for (let v = s.o, z = s.o + n; v < z; v++) D[m++] = IX[v];
            T.n = m;
          }
      },
      batasB = jaringUtuh[0].getBoundingInfo();
    const susunan = [b1, b1p].map((b, i) =>
      susunanJaring(
        scene,
        i ? 'bangunanPejal' : 'bangunan',
        b,
        jaringUtuh[0],
        new BABYLON.BoundingInfo(batasB.minimum, batasB.maximum),
        isiPetak(i),
      ),
    );
    for (const q of susunan) mesh.push(...q.mesh);
    if (alur.length && !alur.some(a => a.n > 0)) alur.length = 0;
    const alir = alur.length
      ? [
          lalulintas(
            scene,
            b2,
            alur.map(a =>
              a.jenis === 'tol'
                ? {
                    ...a,
                    n: Math.floor(
                      a.n *
                        Math.min(
                          1,
                          (mobil - 40) / alur.reduce((s, q) => s + (q.jenis === 'tol' ? q.n : 0), 0),
                        ),
                    ),
                  }
                : a,
            ),
          ),
        ]
      : [];
    for (const l of alir) mesh.push(...l.meshes);
    let alfa = null,
      susunA = null;
    if (kabel.i.length) {
      const NA = kabel.k.length,
        lama = [],
        P2 = new Map();
      for (let t = 0; t < NA; t++) {
        const a = kabel.i[t * 3],
          k = kabel.c[a * 4 + 3];
        if (k < 0.3) {
          lama.push(t);
          continue;
        }
        if (k < 0.7) kabel.k[t] = 80 * kabel.w[a * 2];
        const u = k < 0.7 && kabel.k[t] > 1.2 ? 96 : 32,
          kunci =
            (u === 96 ? 1e8 : 0) +
            (Math.floor(kabel.p[a * 3] / u) + 4000) * 1e4 +
            Math.floor(kabel.p[a * 3 + 2] / u) +
            4000;
        let q = P2.get(kunci);
        if (!q) P2.set(kunci, (q = []));
        q.push(t);
      } // kabel yang sudah lebih tipis dari sepersekian titik layar tidak digambar
      if (lama.length) {
        alfa = kabel.mesh('bayanganBangunan', scene, lama);
        alfa.material = b3;
        alfa.alphaIndex = -5;
        alfa.subMeshes[0].setBoundingInfo(alfa.getBoundingInfo());
        delete alfa._lod;
        mesh.push(alfa);
      }
      const A = [...P2.values()].map(L => {
          L.sort((a, b) => kabel.k[b] - kabel.k[a]);
          const B = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
            ix = new Uint32Array(L.length * 3);
          L.forEach((t, n) => {
            for (let q = 0; q < 3; q++) {
              const v = (ix[n * 3 + q] = kabel.i[t * 3 + q]);
              for (let e = 0; e < 3; e++) {
                const w = kabel.p[v * 3 + e];
                B[e] = Math.min(B[e], w);
                B[e + 3] = Math.max(B[e + 3], w);
              }
            }
          });
          return {
            ix,
            lod: hitungLod(L, kabel.k),
            B,
            r: Math.hypot(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 2,
          };
        }),
        W = A.reduce(
          (s, q) => s.map((v, i) => (i < 3 ? Math.min(v, q.B[i]) : Math.max(v, q.B[i]))),
          [1e9, 1e9, 1e9, -1e9, -1e9, -1e9],
        );
      if (A.length) {
        susunA = susunanJaring(
          scene,
          'bangunanAlfa',
          b3,
          kabel,
          new BABYLON.BoundingInfo(
            new BABYLON.Vector3(W[0], W[1], W[2]),
            new BABYLON.Vector3(W[3], W[4], W[5]),
          ),
          (T, P) => {
            for (const { ix, lod, B, r } of A) {
              if (!P.terlihat((B[0] + B[3]) / 2, (B[1] + B[4]) / 2, (B[2] + B[5]) / 2, r)) continue;
              const d = Math.hypot(
                  Math.max(B[0] - P.x, 0, P.x - B[3]),
                  Math.max(B[1] - P.y, 0, P.y - B[4]),
                  Math.max(B[2] - P.z, 0, P.z - B[5]),
                ),
                n = lod[tingkatUntuk((d * P.f * KETAT) / P.mutu)];
              T.muat(n);
              const D = T.data;
              let m = T.n;
              for (let v = 0; v < n; v++) D[m++] = ix[v];
              T.n = m;
            }
          },
        );
        susunan.push(susunA);
        for (const m of susunA.mesh) {
          m.alphaIndex = -5;
          mesh.push(m);
        }
      }
    }
    for (const m of mesh) {
      m.freezeWorldMatrix();
      m.doNotSyncBoundingInfo = true;
    }
    const BH = [b1, b2, b3, b1p],
      mata0 = new BABYLON.Vector3(),
      mt = new BABYLON.Vector3(),
      kb = new BABYLON.Color3();
    hitung.segitigaDiam = N;
    hitung.duduk = duduknya;
    hitung.parkir = parkir.length;
    hitung.mobil = alir[0]?.jumlah || 0;
    const atur = (u = {}) => {
      const s = u.sunDir || u.matahari;
      if (s) {
        const v = larik(s);
        mt.set(v[0], v[1], v[2]).normalize();
      }
      if (u.kabut) {
        const k = u.kabut;
        k.r === undefined ? kb.set(...larik(k)) : kb.copyFrom(k);
      }
      for (const m of BH) {
        if (s) m.setVector3('sunDir', mt);
        if (u.kabut) m.setColor3('kabut', kb);
        for (const k of ['haze', 'fogD', 'fogK', 'udaraArah']) if (u[k] !== undefined) m.setFloat(k, u[k]);
      }
    };
    atur({ udaraArah: window.Tanah ? 1 : 0, ...udara, sunDir: sunDir || udara.sunDir || paket.matahari });
    for (const m of BH) m.setVector3('eye', mata0);
    const eng = scene.getEngine();
    if (uji) for (const q of susunan) q.uji();
    const perbarui = (waktu, mata) => {
      if (mata) mata0.copyFrom(mata);
      const c = scene.activeCamera,
        f = c ? (2 * Math.tan(c.fov / 2)) / eng.getRenderHeight() : 0.001;
      for (let i = 0; i < 3; i++) BH[i].setFloat('titik', f * 0.5);
      if (mata) for (const q of susunan) q.pilih();
      if (alfa) alfa.isVisible = !b3.options.defines.includes('#define CAHAYA'); // Cahaya aktif: bayangan lama tidak digambar sama sekali
      for (let i = 0; i < alir.length; i++) {
        alir[i].gerak(waktu, mata0);
        if (mata) alir[i].susun(waktu);
      }
    };
    perbarui(0, null);
    if (!uji) for (const G of [g, kabel]) for (const k of 'pncuwik') G[k] = []; // larik mentah tidak dipakai lagi setelah masuk kartu grafis
    return {
      mesh,
      bahan: b1,
      bahanLain: [b2, b3, b1p],
      perbarui,
      atur,
      halangan,
      tiang,
      lalu:
        tabrak && alir[0]
          ? {
              letak: alir[0].letak,
              jenisnya: alir[0].jenisnya,
              bentuk: j => {
                const C = contoh(0),
                  [a, b] = C.mulai[j];
                return Tabrak.bentuk({
                  g: C,
                  kendaraan: 1,
                  jenis: t => (C.i[t * 3] >= a && C.i[t * 3] < b ? undefined : null),
                });
              },
            }
          : null,
      menara: menaranya.map(m => ({
        x: m.x,
        z: m.z,
        y: m.y,
        tinggi: m.tinggi,
        lebar: m.lebar,
        putar: m.r,
        lengan: LENGAN.map(([f, l]) => ({ y: m.y + f * m.tinggi, setengah: l * m.tinggi })),
      })),
      bayanganT,
      hitung,
      geo: uji ? g : null,
      segitiga: () =>
        mesh.reduce((s, m) => s + (m.isVisible && m.layerMask ? m.subMeshes[0].indexCount / 3 : 0), 0),
      gambar: () => mesh.filter(m => m.isVisible && m.layerMask).length,
      buang() {
        for (const m of mesh) m.dispose();
        for (const l of alir) l.buang();
        for (const m of BH) m.dispose();
        if (!tekstur) at.dispose();
        bayanganT.dispose();
        const k = KOTOR.get(scene);
        if (k) {
          KOTOR.delete(scene);
          k.dispose();
        }
      },
    };
  }
  // Satu bahan tembus pandang untuk bayangan lama (color.a 0, hilang sendiri kalau Cahaya sudah dipasang lewat C.ikat), kabel (.5, memudar kalau lebih tipis dari satu titik layar), jalan aspal (1), noda (1.5), retakan berumput (1.7), dan jejak ban (2). Ditarik sedikit ke arah mata supaya tidak berebut dengan tanah
  function bahanAlfa(scene, topeng, raya) {
    // Jalan raya dan jalan lama: aspal gelap, garis tengah kuning, garis tepi putih, bahu berdebu. Hanya ditulis ke shader kalau paketnya punya jalan itu
    const RAYA = !raya
      ? ''
      : `if(vK<1.2&&abs(vM.y)>.5){vec2 M=vU.yx,f=fwidth(M);float px=max(f.x,f.y),h=abs(vM.y),l=vM.x,au=abs(vU.x),lama=step(vM.y,0.);vec4 G=texture2D(kotorT,M*vec2(.043,.11)),D=texture2D(kotorT,M*.47+.3),L=texture2D(kotorT,M*vec2(.011,.07)+.6);
 vec3 c=aspal(mix(vec3(.385,.388,.405),vec3(.510,.490,.478),lama),M,h,G,D,px);${window.Bahan ? `if(px<.09)c*=mix(vec3(1.),bhWarna(textureGrad(bahanT,vec3(M*.4,${LB('aspal')}),dFdx(M)*.4,dFdy(M)*.4)),smoothstep(.09,.03,px));` : ''}
 float ban=smoothstep(.55,.1,abs(abs(au-h*.5)-.74)),n1=(G.r-.5)*.8+(D.b-.5)*.4;c*=1.+(.09*ban-.03+.10*(L.r-.5)*(1.-.5*ban))*(1.-.4*lama);c*=1.-.09*smoothstep(.45,.0,abs(au-h*.5))*(1.-lama);
 vec3 db=mix(vec3(.585,.555,.525),vec3(.530,.430,.350),smoothstep(-.06,.16,L.r-.5+.5*n1))*(1.+.30*(D.b-.5)+.26*(G.g-.5));float tb=smoothstep(h-.12,h+.10,au+n1*.35);
 c=mix(c,db,smoothstep(h-.75,h+.1,au+n1*.9)*mix(.24,.42,lama));float aus=smoothstep(.16,.40,D.b*.6+G.r*.5),w=max(px,.001);
 float ku=smoothstep(.065+w*.5,.065-w*.5,au)*min(1.,.15/w)*mix(1.,step(fract(M.x/5.),.6),step(.5,vC.r)*(1.-lama));c=mix(c,mix(vec3(.80,.60,.24),vec3(.66,.56,.36),lama),ku*aus*mix(.92,.6,lama));
 c=mix(c,vec3(.87,.86,.83),smoothstep(.075+w*.5,.075-w*.5,abs(au-h+.22))*min(1.,.17/w)*(.55+.45*aus)*(1.-lama));c=mix(c,db,tb);
 float tp=smoothstep(.0,.45,l+.30-au+n1*1.1);c=terang(c,d,t);c=mix(c,vec3(.97,.965,.94),min(.8,pow(max(dot(vec3(0.,1.,0.),normalize(v/d+sunDir)),0.),9.)*(.10+.14*ban)*t*(1.-tb)));gl_FragColor=vec4(udara(c,vP),tp*.98);}
else `;
    const S = BABYLON.Effect.ShadersStore;
    S.bangunanAlfaVertexShader =
      KEPALA +
      `void main(){vec3 p=position;vK=color.a;vC=color.rgb;vU=uv;vM=uv2;vB=1.;vN=normal;if(vK>.3&&vK<.7){float m=distance(p,eye)*titik*1.2;vB=min(1.,uv2.x/m);p+=normal*max(uv2.x,m);}else{float d=distance(p,eye);p+=(eye-p)/d*min(d*.3,.03+d*.0045);}vP=p;gl_Position=viewProjection*vec4(p,1.);
#ifdef CAHAYA
if(vK<.3)gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
    S.bangunanAlfaFragmentShader = `precision highp float;uniform sampler2D topeng,kotorT;${FOTO()}${VAR}\n${UDARA()}${CAHAYA()}${ACAK}${ASPAL}
vec3 terang(vec3 c,float d,out float t){t=caTeduhTanah(vP,d);return caFoto(c,FOTO_TANAH,vec3(0.,1.,0.),t,caBuka(vP));}
void main(){float t=1.;if(vK<.3){float a=texture2D(topeng,vU).r*.5;if(a<.01)discard;gl_FragColor=vec4(udara(vec3(.09,.10,.11),vP),a);}
else if(vK<.7)gl_FragColor=vec4(udara(vC,vP),vB*.9);
else{vec3 v=eye-vP;float d=length(v);
${RAYA}if(vK<1.2){ // aspal kampung: tepi terkikis, tambalan, jejak ban, garis tengah putih yang aus
 vec2 M=vU.yx;vec2 f=fwidth(M);float px=max(f.x,f.y),l=vM.x,u=vU.x;vec4 G=texture2D(kotorT,M*vec2(.043,.11)),D=texture2D(kotorT,M*.47+.3);vec3 c=aspal(vC,M,l,G,D,px);${window.Bahan ? `if(px<.09)c*=mix(vec3(1.),bhWarna(textureGrad(bahanT,vec3(M*.4,${LB('aspal')}),dFdx(M)*.4,dFdy(M)*.4)),smoothstep(.09,.03,px));` : ''}
 float ban=smoothstep(.55,.1,abs(abs(abs(u)-l*.5)-.72));c*=1.+.10*(1.-ban)-.05;c=mix(c,vec3(.70,.70,.67),smoothstep(.09,.05,abs(u)-px*.25)*step(2.2,l)*step(fract(M.x/8.),.4)*smoothstep(.22,.42,D.b*.6+G.r*.5)*.62*min(1.,.12/max(px,.001)));
 float tp=smoothstep(.0,.16,l+.12-abs(u)+(G.r-.5)*.8+(D.b-.5)*.5);c=terang(c,d,t);c=mix(c,vec3(.97,.965,.94),min(.8,pow(max(dot(vec3(0.,1.,0.),normalize(v/d+sunDir)),0.),9.)*(.10+.14*ban)*t));gl_FragColor=vec4(udara(c,vP),tp*.97);}
else if(vK<1.9){vec4 G=texture2D(kotorT,vP.xz*.17+vM.y),D=vec4(.5,.5,.5,0.);if(vK>1.6)D=texture2D(kotorT,vP.xz*.12);float r=length(vU),a;vec3 c=vC;
 if(vK<1.6)a=smoothstep(1.,.35,r+(G.r-.5)*1.3)*vM.x;else if(vK>1.75){vec2 q=abs(vU);float e=max(q.x,q.y)+.10*dot(q,q);a=smoothstep(1.12,.74,e+(G.r-.5)*.8+(d<90.?texture2D(kotorT,vP.xz*.31).b-.5:0.)*.35)*vM.x;c*=1.+.35*(D.r-.5)+.2*(G.g-.5);}else{float q=D.a*smoothstep(1.,.5,r);a=q*vM.x;c=mix(vec3(.24,.22,.19),c,smoothstep(.35,.7,G.r));}
 if(a<.01)discard;gl_FragColor=vec4(udara(terang(c,d,t),vP),a);}
else{vec4 G=texture2D(kotorT,vec2(vU.y*.06,vM.y*.3+vU.x*.1));float a=(1.-vU.x*vU.x)*vM.x*smoothstep(.25,.6,G.r);if(a<.01)discard;gl_FragColor=vec4(udara(terang(vC,d,t),vP),a);}}}`;
    if (!window.Cahaya)
      S.bangunanAlfaFragmentShader = S.bangunanAlfaFragmentShader.replace(
        /vec3 terang\(.*\n/,
        'vec3 terang(vec3 c,float d,out float t){t=1.;return c;}\n',
      );
    const m = new BABYLON.ShaderMaterial('bangunanAlfa', scene, 'bangunanAlfa', {
      attributes: ['position', 'normal', 'color', 'uv', 'uv2'],
      uniforms: SERAGAM,
      samplers: ['topeng', 'kotorT', ...(window.Bahan ? ['bahanT'] : [])],
      needAlphaBlending: true,
    });
    if (window.Bahan) m.setTexture('bahanT', Bahan.tekstur(scene));
    m.setTexture('topeng', topeng);
    m.setTexture('kotorT', kotor(scene));
    m.disableDepthWrite = true;
    return awalUdara(m);
  }

  return {
    pembangun,
    bentuk: BENTUK,
    lintasan,
    kulit,
    jalanTol,
    Geo,
    SEL,
    RATA,
    TIPE,
    rumah,
    kampung,
    sebar,
    gaya,
    balaiMerah,
    balaiBiru,
    silo,
    gudangMiring,
    gudangPetak,
    pabrik,
    PABRIK,
    halamanPabrik,
    rumahBesar,
    pondok,
    warungSeng,
    atapAbu,
    gudangAbu,
    barak,
    pelataran,
    kiosHijau,
    gugusRumah,
    TOL,
    REL,
    RUMAH_DI_PABRIK,
    sampel,
    kendaraan,
    tanam,
    lalulintas,
    ekskavator,
    loader,
    petiKemas,
    gubuk,
    menara,
    gudangUmum,
    ekorTol,
    dariPaket,
    bahan,
    bahanAlfa,
    atlas,
  };
})();
