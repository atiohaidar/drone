// Geo: pengumpul titik dan segitiga. Semua bentuk bangunan ditulis lewat sini.
import { SEL, S, P1 } from './dasar.js';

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

export { jenis, Geo, luas2, TINGKAT, searah, KACA_K, rapikan };
