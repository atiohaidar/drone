// Bentuk pohon dekat: sebaran kartu daun dan batang.
import { ATLAS, POLA } from './data.js';
import { JENIS } from './jenis.js';

const GUGUS = { campur4: ['g_jari', 'g_daun2', 'g_jari'], semak3: ['g_jari', 'g_daun2'] }; // rupa yang daunnya lain dari jenisnya

const rng = s => () => {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const kotak = n => {
  const k = ATLAS[n];
  return k || null;
};

// ---------- pola pohon dekat ----------
// Tiap pola = daftar kartu, dahan, dan daun di ruang pohon sendiri (skala 1, kaki di 0,0,0).
const buka16 = t => {
  const b = atob(t),
    u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new Int16Array(u.buffer);
};
function pola(nama, seed) {
  const J = JENIS[nama],
    R = rng(seed * 7919 + 13),
    P = { kartu: [], batang: [], daun: [] },
    kulit = (a, b, r1, r2, v = 1, sel = 'kulit') =>
      P.batang.push({ a, b, r1, r2, w: [0.8 * v, 0.78 * v, 0.74 * v], sel });
  const r = J.rupa && J.rupa[(seed - 1) % J.nv],
    M = POLA[r];
  if (M) {
    // dahan dan gugus daun dari model yang juga dipotret untuk gambar jauhnya. kartu: letak cm, arah, ukuran, teduh; dahan: a, b cm, jari-jari mm
    const k = J.k || 1,
      B = J.tajuk.bentuk,
      G = GUGUS[r] || J.tajuk.g,
      rata = J.rata || J.rupa.map(q => ATLAS['s_' + q].rgb)[0],
      warna = (sel, v) => rata.map((e, c) => Math.min(1.7, Math.max(0.5, e / ATLAS[sel].rgb[c])) * v),
      Q = buka16(M.k),
      D = buka16(M.b);
    for (let i = 0; i < Q.length; i += 6) {
      const e = Q[i + 3] + 20200,
        ny = Math.floor(e / 201) - 100,
        nx = (e % 201) - 100,
        nz = Q[i + 4] - 100,
        l = Math.hypot(nx, ny, nz) || 1,
        sel = G[(R() * G.length) | 0];
      P.kartu.push({
        p: [(Q[i] / 100) * k, (Q[i + 1] / 100) * k, (Q[i + 2] / 100) * k],
        n: [nx / l, ny / l, nz / l],
        s: ((Q[i + 5] >> 7) / 100) * k * (0.94 + 0.12 * R()),
        ao: (Q[i + 5] & 127) / 85,
        w: warna(sel, 0.95 + R() * 0.1),
        sel,
        putar:
          B === 'bambu'
            ? 0.5 + (R() - 0.5) * 0.34
            : 0.5 + (R() - 0.5) * (B === 'lapis' || B === 'payung' ? 0.5 : 0.95),
        balik: R() < 0.5,
      });
    }
    for (let i = 0; i < D.length; i += 8) {
      const q = [...D.slice(i, i + 6)].map(e => (e / 100) * k);
      if (B === 'bambu')
        P.batang.push({
          a: q.slice(0, 3),
          b: q.slice(3),
          r1: D[i + 6] / 1000,
          r2: D[i + 7] / 1000,
          w: [0.75, 0.95, 0.5],
          sel: 'kulit',
        });
      else
        kulit(
          q.slice(0, 3),
          q.slice(3),
          (D[i + 6] / 1000) * k,
          (D[i + 7] / 1000) * k,
          B === 'lapis' ? 1.0 : 0.88,
        );
    }
    P.kartu = merata(P.kartu, Math.round(P.kartu.length * o_KARTU));
    P.batang = P.batang.filter(q => !J.batang || (q.r1 + q.r2) / 2 > 0.035);
    P.isi = M.i.map(v => v * k);
    P.tajuk = M.c.map(v => v * k);
    return P;
  }
  if (J.rumpun) {
    // ilalang dekat: sepuluh rumpun helai panjang yang sama dengan gambar jauhnya, berpencar dan beda tinggi, jadi tepinya tidak rata
    const k1 = J.k;
    for (let i = 0; i < 10; i++) {
      const a = i * 2.399 + R(),
        q = i ? Math.sqrt((i + 0.3) / 10) * J.rumpun : 0,
        sel = 's_' + (i ? J.rupa[(R() * 3) | 0] : r),
        k = kotak(sel),
        u = k1 * (i ? 0.42 + 0.42 * R() : 0.92),
        v = 0.6 + R() * 0.24,
        kr = R() < 0.25 ? 1.02 : 0.92;
      P.kartu.push({
        p: [Math.cos(a) * q, k.m[1] * u, Math.sin(a) * q],
        n: [Math.cos(a) * q * 0.6, 0.9, Math.sin(a) * q * 0.6],
        s: k.m[0] * 0.5 * u,
        ao: 0.74 + 0.26 * R(),
        w: [0, 1, 2].map(c => (J.rata[c] / k.rgb[c]) * (c ? 1 : kr) * v),
        sel,
        putar: 0.5 + (R() - 0.5) * 0.16,
        balik: R() < 0.5,
      });
    }
  }
  if (J.pisang) {
    const nb = 6 + ((R() * 2) | 0);
    for (let i = 0; i < nb; i++) {
      const a = i * 2.2 + R(),
        o = i ? 0.7 + R() * 1.25 : 0.1,
        x = Math.cos(a) * o,
        z = Math.sin(a) * o,
        h = i ? (i % 3 === 2 ? 0.8 + R() * 0.8 : 2 + R() * 1.2) : 3.1 + R() * 0.5,
        mx = x + Math.cos(a) * 0.25 * h * 0.3,
        mz = z + Math.sin(a) * 0.25 * h * 0.3,
        b = h / 3;
      P.batang.push({
        a: [x, -0.2, z],
        b: [mx, h, mz],
        r1: 0.15 * Math.sqrt(b) + 0.03,
        r2: 0.085 * Math.sqrt(b) + 0.02,
        w: i % 2 ? [1.0, 1.02, 0.8] : [0.95, 0.9, 0.8],
        sel: 'p_batang',
      });
      const nd = 7 + ((R() * 3) | 0),
        a0 = R() * 6;
      for (let k = 0; k < nd; k++) {
        const f = k / (nd - 1),
          yaw = a0 + k * 2.4 + (R() - 0.5) * 0.5,
          L = (2.15 + R() * 0.75) * (0.62 + 0.43 * Math.min(1, b)) * (f < 0.15 ? 0.8 : 1.1),
          e0 = 1.4 - f * 0.95 + (R() - 0.5) * 0.2,
          tua = f > 0.85 && R() < 0.1,
          v = 0.88 + R() * 0.26,
          robek = R() < 0.3 + 0.45 * f;
        P.daun.push({
          o: [mx, h - 0.12 - f * 0.16, mz],
          L,
          yaw,
          e: tua ? e0 - 0.35 : e0,
          k: tua ? 2.1 + R() * 0.5 : 0.35 + f * 1.55 + R() * 0.5,
          B: (0.44 + R() * 0.09) * (0.6 + 0.42 * Math.min(1, b)),
          w: tua
            ? [0.9 * v, 0.84 * v, 0.52 * v]
            : f < 0.2
              ? [0.78 * v, 0.92 * v, 0.52 * v]
              : [0.66 * v, 0.8 * v, 0.46 * v],
          lipat: 0.22 + f * 0.42 + R() * 0.1,
          sel: robek || tua ? 'p_sobek' : R() < 0.5 ? 'p_daun1' : 'p_daun2',
          balik: R() < 0.5,
        });
      }
      // daun mati menggantung menutupi batang: cokelat pucat
      if (h > 1.7)
        for (let k = 0; k < 2; k++) {
          const g = k * 2.6 + R();
          P.kartu.push({
            p: [mx + Math.cos(g) * 0.24, h * (0.76 - 0.13 * k + R() * 0.06), mz + Math.sin(g) * 0.24],
            n: [Math.cos(g), 0.2, Math.sin(g)],
            s: 0.36 + R() * 0.12,
            ao: 0.8 + R() * 0.16,
            w: [0.98, 1.0, 0.46],
            sel: 'p_kering',
            putar: 0.5 + (R() - 0.5) * 0.16,
            balik: k > 0,
          });
        }
    }
  }
  if (J.kelapa) {
    const h = 7.5 + R() * 1.6,
      lx = (R() - 0.5) * 1.8,
      lz = (R() - 0.5) * 1.8;
    let a = [0, -0.4, 0];
    for (let i = 1; i <= 4; i++) {
      const t = i / 4,
        b = [lx * t * t, h * t, lz * t * t];
      kulit(a, b, 0.2 - 0.025 * (i - 1), 0.2 - 0.025 * i, 1.12);
      a = b;
    }
    for (let k = 0; k < 27; k++) {
      const f = k / 26,
        v = 0.9 + R() * 0.22;
      P.daun.push({
        o: [lx, h, lz],
        L: 3.1 + R() * 0.7,
        yaw: k * 2.4 + R() * 0.3,
        e: 1.35 - f * 1.55,
        k: 0.75 + 0.55 * R() + f * 0.3,
        B: 0.5,
        w: f > 0.92 ? [1.35 * v, 1.0 * v, 0.7 * v] : [0.88 * v, 0.94 * v, 0.88 * v],
        lipat: 1.38 + 2,
        sel: 'p_nyiur',
        balik: R() < 0.5,
      });
    }
  }
  return P;
}

// Pola dipadatkan ke larik angka supaya menyusun pohon dekat tidak membuat objek baru.
// kartu 14 angka: letak 3, arah 3, ukuran, teduh, warna 3, perbandingan, nomor+putaran, urutan jarang. Urutan depan ke belakang sudah dihitung untuk 9 arah lihat.
const ARAH = [...Array(8)]
  .map((_, i) => [Math.cos(i * 0.7854) * 0.94, 0.34, Math.sin(i * 0.7854) * 0.94])
  .concat([[0, 1, 0]]);
const o_KARTU = 0.48,
  merata = (A, n) => {
    if (A.length <= n) return A;
    const d = A.map(() => 1e9),
      H = [];
    let p = 0;
    A.forEach((k, i) => {
      if (k.p[1] > A[p].p[1]) p = i;
    });
    while (H.length < n) {
      H.push(A[p]);
      const a = A[p].p;
      let m = -1,
        q = 0;
      A.forEach((k, i) => {
        const e = (k.p[0] - a[0]) ** 2 + (k.p[1] - a[1]) ** 2 + (k.p[2] - a[2]) ** 2;
        if (e < d[i]) d[i] = e;
        if (d[i] > m) {
          m = d[i];
          q = i;
        }
      });
      p = q;
    }
    for (const k of H) k.s *= 1.04;
    return H;
  };
function padat(P, NO) {
  const urut = (A, letak) =>
    ARAH.map(d =>
      Uint16Array.from(
        [...A.keys()].sort((a, b) => {
          const p = letak(A[a]),
            q = letak(A[b]);
          return (q[0] - p[0]) * d[0] + (q[1] - p[1]) * d[1] + (q[2] - p[2]) * d[2];
        }),
      ),
    );
  const tb = Math.max(0, ...P.batang.map(b => b.b[1]));
  return {
    nk: P.kartu.length,
    nb: P.batang.length,
    nd: P.daun.length,
    tinggi: tb,
    kartu: Float32Array.from(
      P.kartu.flatMap(k => [
        ...k.p,
        ...k.n,
        k.s,
        k.ao,
        ...k.w,
        (ATLAS[k.sel].h / ATLAS[k.sel].w) * (k.tipis || 1) * (k.balik ? -1 : 1),
        NO[k.sel] + Math.min(0.98, Math.max(0.02, k.putar)),
      ]),
    ),
    batang: Float32Array.from(P.batang.flatMap(k => [...k.a, k.r1, ...k.b, k.r2, ...k.w, NO[k.sel] + 0.1])),
    daun: Float32Array.from(
      P.daun.flatMap(k => [
        ...k.o,
        k.L,
        k.yaw,
        k.e,
        k.k,
        k.B,
        ...k.w,
        k.lipat > 2 ? 2 + (k.lipat - 2) / 1.5 : k.lipat / 1.5,
        NO[k.sel] + (k.balik ? 0.1 : 0.4),
      ]),
    ),
    uk: urut(P.kartu, k => k.p),
    ud: urut(P.daun, k => [
      k.o[0] + Math.cos(k.yaw) * k.L * 0.45,
      k.o[1] + (k.e - 0.5) * k.L * 0.3,
      k.o[2] + Math.sin(k.yaw) * k.L * 0.45,
    ]),
  };
}

export { kotak, rng, pola, ARAH, padat };
