// Pengumpul titik dan segitiga untuk hewan, orang, dan benda.
import { C1 } from './dasar.js';

const bungkus = (r, g, b) => Math.round(r * 255) * 65536 + Math.round(g * 255) * 256 + Math.round(b * 255);
// nomor anggota badan (cara bergerak) dan bahan
const G = {
  badan: 0,
  kepala: 1,
  kaki: 2,
  tangan: 3,
  rok: 4,
  atas: 5,
  kaki4: 6,
  leher4: 7,
  ekor: 8,
  sayap: 9,
  roda: 10,
  kibar: 11,
  diam: 12,
  layang: 13,
  benang: 14,
  badan4: 15,
  leherU: 16,
  kakiU: 17,
  stang: 18,
};
const M = {
  kulit: 0,
  baju: 1,
  celana: 2,
  kepala: 3,
  caping: 4,
  kain: 5,
  cat: 6,
  kayu: 7,
  besi: 8,
  karet: 9,
  bulu: 10,
  halus: 11,
  plastik: 12,
  jerami: 13,
  karung: 14,
  anyam: 15,
  sepatu: 16,
  lampu: 17,
  batik: 18,
  benang: 19,
};

// ---------- pembuat bentuk ----------
// titik: 16 angka = posisi, anggota*64+bahan | arah, warna | bobot sendi 1, bobot sendi 2, gelap sentuh, sisi | sendi1 y,z, sendi2 y,z
function bentuk(q) {
  // q = rincian 0 dekat, 1 sedang, 2 jauh
  const D = [],
    nol = [0, 0, 0, 0],
    rc = a => (q < 3 ? a[q] : Math.max(1, Math.ceil(a[2] * 0.6))),
    rs = a => (q < 3 ? a[q] : Math.max(3, a[2] - 1));
  const titik = (p, n, o) => {
    const w = o.w ? o.w(p) : [0, 0],
      s = o.sendi || nol;
    D.push(
      p[0],
      p[1],
      p[2],
      o.g * 64 + o.m,
      n[0],
      n[1],
      n[2],
      o.c == null ? C1 : o.c,
      w[0],
      w[1],
      o.ao ? o.ao(p) : 1,
      o.sisi || 0,
      s[0],
      s[1],
      s[2],
      s[3],
    );
  };
  const tiga = (a, b, c, na, nb, nc, o) => {
    titik(a, na, o);
    titik(b, nb, o);
    titik(c, nc, o);
  };
  const satu = v => {
      const l = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    },
    sil = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    kur = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  // pipa: potongan [sepanjang sumbu, jari a, jari b, tengah a, tengah b] dihaluskan. sumbu y: a=x b=z; sumbu z: a=x b=y. o.n dan o.s = banyak cincin dan sisi tiap rincian. o.ubah(p) menggeser titik. o.di = letak cincin (nomor potongan, boleh pecahan) tiap rincian
  function pipa(K, o) {
    const DI = o.di && o.di[q],
      nr = DI ? DI.length - 1 : rc(o.n),
      ns = rs(o.s),
      Z = o.sumbu === 'z',
      P = [],
      e = o.kotak || 2,
      t0 = o.dari || 0,
      ujung = K.length - 1;
    for (let i = 0; i <= nr; i++) {
      const t = DI ? DI[i] : (i / nr) * ujung,
        k = Math.min(ujung - 1, t | 0),
        f = t - k,
        a = K[Math.max(0, k - 1)],
        b = K[k],
        c = K[k + 1],
        d = K[Math.min(ujung, k + 2)],
        r = b.map((_, j) => {
          const m1 = (c[j] - a[j]) / 2,
            m2 = (d[j] - b[j]) / 2,
            u = f * f,
            v = u * f;
          return o.lurus
            ? b[j] + (c[j] - b[j]) * f
            : (2 * v - 3 * u + 1) * b[j] + (v - 2 * u + f) * m1 + (3 * u - 2 * v) * c[j] + (v - u) * m2;
        }),
        R = [];
      for (let j = 0; j < ns; j++) {
        const w = ((j + t0) / ns) * 6.28319,
          cs = Math.cos(w),
          sn = Math.sin(w),
          l = e === 2 ? 1 : 1 / Math.pow(Math.pow(Math.abs(cs), e) + Math.pow(Math.abs(sn), e), 1 / e);
        let x = (r[3] || 0) + Math.max(r[1], 0.001) * cs * l,
          y = (r[4] || 0) + Math.max(r[2], 0.001) * sn * l;
        let p = Z ? [x, y, r[0]] : [x, r[0], y];
        if (o.ubah) p = o.ubah(p) || p;
        R.push(p);
      }
      P.push(R);
    }
    const N = P.map((R, i) =>
      R.map((p, j) => {
        const a = R[(j + 1) % ns],
          b = R[(j + ns - 1) % ns],
          c = P[Math.min(nr, i + 1)][j],
          d = P[Math.max(0, i - 1)][j];
        let n = sil(kur(a, b), kur(c, d));
        const T = R.reduce((s, v) => [s[0] + v[0] / ns, s[1] + v[1] / ns, s[2] + v[2] / ns], [0, 0, 0]),
          k = kur(p, T);
        if (n[0] * k[0] + n[1] * k[1] + n[2] * k[2] < 0) n = [-n[0], -n[1], -n[2]];
        return satu(n);
      }),
    );
    const lancip = P.map(R => Math.hypot(...kur(R[0], R[ns >> 1])) < 0.0045); // ujung sekecil titik: separuh segitiganya kempis, tidak usah ditulis
    for (let i = 0; i < nr; i++)
      for (let j = 0; j < ns; j++) {
        const k = (j + 1) % ns;
        if (!lancip[i + 1]) tiga(P[i][j], P[i + 1][j], P[i + 1][k], N[i][j], N[i + 1][j], N[i + 1][k], o);
        if (!lancip[i]) tiga(P[i][j], P[i + 1][k], P[i][k], N[i][j], N[i + 1][k], N[i][k], o);
      }
    if (o.tutup !== false)
      for (const [i, s] of [
        [0, 1],
        [nr, -1],
      ]) {
        if (o.tutup === 'awal' && i) continue;
        if (o.tutup === 'akhir' && !i) continue;
        const R = P[i],
          c = R.reduce((s, v) => [s[0] + v[0] / ns, s[1] + v[1] / ns, s[2] + v[2] / ns], [0, 0, 0]),
          S = P[i ? nr - 1 : 1][0],
          n = Z ? [0, 0, Math.sign(c[2] - S[2]) || 1] : [0, Math.sign(c[1] - S[1]) || 1, 0];
        if (Math.hypot(...kur(R[0], c)) < 0.004) continue;
        for (let j = 0; j < ns; j++) tiga(R[j], R[(j + 1) % ns], c, n, n, n, o);
      }
  }
  function batang(a, b, r, o, r2 = r, sisi) {
    const ns = sisi || [7, 5, 3, 3][q],
      u = satu(kur(b, a)),
      t = satu(sil(u, Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
      s = sil(u, t),
      P = [],
      N = [];
    for (let j = 0; j < ns; j++) {
      const w = (j / ns) * 6.28319,
        n = [0, 1, 2].map(k => t[k] * Math.cos(w) + s[k] * Math.sin(w));
      N.push(n);
      P.push([a.map((v, k) => v + n[k] * r), b.map((v, k) => v + n[k] * r2)]);
    }
    for (let j = 0; j < ns; j++) {
      const k = (j + 1) % ns;
      tiga(P[j][0], P[j][1], P[k][1], N[j], N[j], N[k], o);
      tiga(P[j][0], P[k][1], P[k][0], N[j], N[k], N[k], o);
    }
  }
  function rantai(T, r, o, r2 = r) {
    for (let i = 1; i < T.length; i++)
      batang(
        T[i - 1],
        T[i],
        r + ((r2 - r) * (i - 1)) / (T.length - 1),
        o,
        r + ((r2 - r) * i) / (T.length - 1),
      );
  }
  function bola(c, r, o) {
    const R = typeof r === 'number' ? [r, r, r] : r;
    pipa(
      [[-1], [-0.92], [-0.6], [0], [0.6], [0.92], [1]].map(([t]) => {
        const k = Math.sqrt(1 - t * t);
        return [c[1] + t * R[1], R[0] * k, R[2] * k, c[0], c[2]];
      }),
      { n: [8, 5, 3], s: [10, 7, 5], ...o, tutup: false },
    );
  }
  function kotak(c, u, o, miring = 0) {
    const cs = Math.cos(miring),
      sn = Math.sin(miring),
      T = p => [c[0] + p[0], c[1] + p[1] * cs - p[2] * sn, c[2] + p[1] * sn + p[2] * cs],
      N = n => [n[0], n[1] * cs - n[2] * sn, n[1] * sn + n[2] * cs];
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        const b = (a + 1) % 3,
          d = (a + 2) % 3,
          n = [0, 0, 0];
        n[a] = s;
        const v = (i, j) => {
            const p = [0, 0, 0];
            p[a] = (s * u[a]) / 2;
            p[b] = (i * u[b]) / 2;
            p[d] = (j * u[d]) / 2;
            return T(p);
          },
          m = N(n);
        tiga(v(-1, -1), v(1, -1), v(1, 1), m, m, m, o);
        tiga(v(-1, -1), v(1, 1), v(-1, 1), m, m, m, o);
      }
  }
  function roda(c, R, r, o, jari = 8) {
    const nu = [18, 12, 8, 6][q],
      nv = [6, 5, 3, 3][q],
      P = (i, j) => {
        const a = (i / nu) * 6.28319,
          b = (j / nv) * 6.28319,
          k = R + r * Math.cos(b);
        return [
          [c[0] + r * 1.1 * Math.sin(b), c[1] + k * Math.sin(a), c[2] + k * Math.cos(a)],
          [Math.sin(b), Math.cos(b) * Math.sin(a), Math.cos(b) * Math.cos(a)],
        ];
      },
      s = { ...o, g: G.roda, w: () => [1, 0], sendi: [c[1], c[2], 0, 0] };
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = P(i, j),
          b = P(i + 1, j),
          d = P(i + 1, j + 1),
          e = P(i, j + 1);
        tiga(a[0], b[0], d[0], a[1], b[1], d[1], s);
        tiga(a[0], d[0], e[0], a[1], d[1], e[1], s);
      }
    if (q < 2)
      for (let i = 0; i < jari; i++) {
        const a = (i / jari) * 6.28319;
        batang(
          c,
          [c[0], c[1] + R * Math.sin(a), c[2] + R * Math.cos(a)],
          o.rj || 0.006,
          { ...s, m: M.besi, c: bungkus(0.55, 0.55, 0.55) },
          o.rj || 0.006,
          3,
        );
      }
  }
  // kain datar: kisi a..b, fungsi letak(u,v)
  function lembar(nu, nv, f, o) {
    const n = (u, v) => {
      const e = 0.01,
        a = kur(f(u + e, v), f(u - e, v)),
        b = kur(f(u, v + e), f(u, v - e));
      return satu(sil(a, b));
    };
    for (let i = 0; i < nu; i++)
      for (let j = 0; j < nv; j++) {
        const a = [i / nu, j / nv],
          b = [(i + 1) / nu, j / nv],
          c = [(i + 1) / nu, (j + 1) / nv],
          d = [i / nu, (j + 1) / nv],
          T = [a, b, c, a, c, d],
          ww = o.wuv;
        for (const t of T) titik(f(...t), n(...t), ww ? { ...o, w: () => ww(...t) } : o);
      }
  }
  return { D, q, titik, tiga, pipa, batang, rantai, bola, kotak, roda, lembar };
}

export { bungkus, G, M, bentuk };
