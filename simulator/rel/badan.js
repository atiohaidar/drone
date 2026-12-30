// Bentuk badan rel, wesel, dan rincian dekat.
import { campur, halus, jepit, rata, SP } from './jalur.js';
import { acak, PI, TR, JARAK, YBALAS, dadu, YBANTAL } from './dasar.js';

const bising1 = (x, k) => {
  const i = Math.floor(x),
    t = x - i;
  return campur(acak(i * 31 + k * 1009), acak(i * 31 + 31 + k * 1009), t * t * (3 - 2 * t)) * 2 - 1;
}; // bising halus 1 arah -1..1
// Percabangan (hanya lokasi baru): ujung jalur B yang jatuh kurang dari 1,5 m dari jalur A ditempelkan persis ke A (30 m terakhir digeser halus), lalu dicatat.
// s = letak di A, g = sisi B dilihat dari A, gb = sisi A dilihat dari B, zA/zB = ruas yang relnya digambar tetap karena kedua lajur bertumpuk (jarak < 2,3 m)
function cariCabang(Js) {
  const cab = [],
    p = [0, 0, 0];
  Js.forEach((K, b) => {
    for (let e = 0; e < 2; e++) {
      const L = K.panjang,
        sE = e ? L : 0,
        ar = e ? -1 : 1;
      let ia = -1,
        m = 1.5;
      Js.forEach((A, a) => {
        if (a === b) return;
        K.isi(sE, p);
        A.cari(p[0], p[2]);
        if (A._d < m && A._s > 6 && A._s < A.panjang - 6 && !cab.some(c => c.A === b && c.B === a)) {
          m = A._d;
          ia = a;
        }
      });
      if (ia < 0) continue;
      const A = Js[ia],
        n = K._n,
        h = K._h,
        Z = 30;
      K.isi(sE, p);
      A.cari(p[0], p[2]);
      const sA = A._s,
        t = A.letak(sA),
        ge = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
      for (let i = 0; i < n; i++) {
        const d = e ? L - i * h : i * h;
        if (d > Z) continue;
        const w = 1 - halus(0, Z, d);
        K.X[i] += ge[0] * w;
        K.Y[i] += ge[1] * w;
        K.Z[i] += ge[2] * w;
        K.M[i] *= 1 - w;
      }
      for (let i = 0; i < n; i++) {
        const d = e ? L - i * h : i * h;
        if (d > Z + 3) continue;
        const a = Math.max(0, i - 2),
          c = Math.min(n - 1, i + 2);
        let y = Math.atan2(K.X[c] - K.X[a], -(K.Z[c] - K.Z[a]));
        y += 2 * PI * Math.round((K.A[i] - y) / 2 / PI);
        K.A[i] = y;
      }
      const c = { A: ia, B: b, e, s: sA, g: 1, gb: 1, zA: [0, 0], zB: [0, 0], lengan: [] };
      let u = 0,
        s = 0;
      for (; s < Math.min(90, L); s += 0.6) {
        K.isi(sE + ar * s, p);
        A.cari(p[0], p[2]);
        u = A._u;
        if (Math.abs(u) > 2.3) break;
      }
      c.g = u < 0 ? -1 : 1;
      const sJ = A._s;
      A.isi(sJ, p);
      K.cari(p[0], p[2]);
      c.gb = K._u < 0 ? -1 : 1;
      c.zA = [Math.min(sA, sJ) - (sJ < sA ? 0 : 1.2), Math.max(sA, sJ) + (sJ < sA ? 1.2 : 0)];
      c.zB = e ? [L - s, L + 1] : [-1, s];
      cab.push(c);
    }
  });
  return cab;
}
function badan(G, J, jl, Js, o, ujung, cab = [], kelompok = Js) {
  const { tinggi, tembok = 'otomatis', sawah = null, terus, layang = 4.4 } = o,
    L = J.panjang,
    t3 = [0, 0, 0],
    di = s => {
      J.isi(s, t3);
      return Math.max(Math.abs(t3[0]), Math.abs(t3[2])) > SP - 16;
    };
  // stasiun tiap 3 m (6 m jauh di luar peta); di luar ujung yang sudah di luar peta diteruskan makin renggang supaya rel tidak putus di tepi peta
  if (di(0)) ujung[0] = 0;
  if (di(L)) ujung[1] = 0;
  const st = [],
    luar = [
      ujung[0] ? 0 : (terus ?? (di(0) && !J.sambung[0] ? 450 : 0)),
      ujung[1] ? 0 : (terus ?? (di(L) && !J.sambung[1] ? 450 : 0)),
    ],
    n0 = Math.max(2, Math.round(L / 3));
  for (let d = luar[0], e = []; d > 0 || e.length;) {
    let x = 0,
      l = 3;
    while (x < luar[0]) {
      x += l;
      l = Math.min(12, l * 1.06);
      e.push(-Math.min(x, luar[0]));
    }
    st.push(...e.reverse());
    break;
  }
  for (let i = 0; i <= n0; i++) {
    if (i & 1 && i < n0) {
      J.isi((L * i) / n0, t3);
      if (Math.max(Math.abs(t3[0]), Math.abs(t3[2])) > SP + 60) continue;
    }
    st.push((L * i) / n0);
  }
  for (let x = 0, l = 3; x < luar[1];) {
    x += l;
    l = Math.min(12, l * 1.06);
    st.push(L + Math.min(x, luar[1]));
  }
  // lokasi baru: batas bagian jatuh persis di sebuah stasiun
  const baru = !!J.baru || cab.length > 0,
    cabA = cab.filter(c => c.A === jl),
    cabB = cab.filter(c => c.B === jl),
    jarakTepi = 14;
  if (baru) {
    const tepi = [];
    for (const b of J.bagian || []) {
      tepi.push(b.s0, b.s1);
      if (b.jenis === 'terowongan')
        tepi.push(b.s0 + 3, b.s0 + 7, b.s0 + jarakTepi, b.s1 - jarakTepi, b.s1 - 7, b.s1 - 3);
    }
    for (const c of cabA) tepi.push(c.s - 0.01, c.s + 0.01, ...c.zA);
    for (const c of cabB) tepi.push(...c.zB);
    const wajib = tepi.filter(s => s > st[0] && s < st[st.length - 1]);
    const sisa = st.filter(
      (s, i) => i === 0 || i === st.length - 1 || !wajib.some(w => Math.abs(w - s) < 0.6),
    );
    st.length = 0;
    st.push(...new Set([...sisa, ...wajib].sort((a, b) => a - b)));
  }
  const n = st.length,
    Q = st.map(s => {
      const p = J.isi(s, [0, 0, 0]),
        y = J.arah(s);
      return {
        s,
        x: p[0],
        y: p[1],
        z: p[2],
        c: Math.cos(y),
        sn: Math.sin(y),
        m: s < 0 || s > L ? 0 : J.miring(s),
      };
    }),
    T = (q, u) => tinggi(q.x + q.c * u, q.z + q.sn * u);
  // tanah tertinggi di sekitar stasiun (setengah langkah ke depan dan belakang), relatif ke kepala rel, supaya tanah tidak menembus badan di antara dua stasiun
  for (const q of Q) {
    q.t = [q];
    if (q.s >= -15 && q.s <= L + 15)
      for (const d of [-1.8, -1.2, -0.6, 0.6, 1.2, 1.8]) {
        const s = q.s + d,
          p = J.isi(s, [0, 0, 0]),
          y = J.arah(s);
        q.t.push({ x: p[0], y: p[1], z: p[2], c: Math.cos(y), sn: Math.sin(y) });
      }
  }
  const Tk = (q, u) => {
    let m = -1e9;
    for (const e of q.t) m = Math.max(m, T(e, u) - e.y);
    return Math.max(Math.abs(q.x), Math.abs(q.z)) > SP - 25 ? m + 0.07 : m;
  }; // tepi peta: tanah dekat dan jauh bersambung, beri jarak lebih
  // tiap sisi: dasar (tanah rendah di sekitar kaki), kaki (letak pertemuan lereng dan tanah)
  const sisi = [-1, 1].map(g =>
    Q.map(q => {
      let dasar = 1e9;
      const h = [];
      for (let u = 2.5; u <= 10.01; u += 0.5) {
        const t = T(q, g * u);
        h.push(t);
        if (u >= 3.5 && u <= 9) dasar = Math.min(dasar, t);
      }
      return { h, dasar };
    }),
  );
  const D = sisi.map(a =>
      rata(
        a.map(e => e.dasar),
        4,
      ),
    ),
    jembatan = rata(
      Q.map((q, i) => (Math.min(q.y - T(q, 0), q.y - T(q, 3), q.y - T(q, -3)) > layang ? 1 : 0)),
      3,
    ).map(v => v > 0.5);
  // keadaan tiap ruas antara dua stasiun: 0 badan tanah, 1 dek kayu, 2 tidak digambar, 3 batu balas di atas dek atau di belakang mulut terowongan, 4 jembatan bawaan lama
  const di1 = (j, s) => (J.bagian || []).find(b => b.jenis === j && s >= b.s0 && s <= b.s1),
    ruas = baru
      ? st.slice(1).map((s, i) => {
          const m = (s + st[i]) / 2,
            d = J.dalam(m),
            b = di1('jembatan', m);
          return d > 0
            ? d < jarakTepi
              ? 3
              : 2
            : b
              ? b.dek === 'balas'
                ? 3
                : 1
              : jembatan[i] &&
                  jembatan[i + 1] &&
                  !J.bagian.some(
                    b =>
                      (b.jenis === 'jembatan' || b.jenis === 'terowongan') && m > b.s0 - 25 && m < b.s1 + 25,
                  ) &&
                  !di1('galian', m)
                ? 4
                : 0;
        })
      : null;
  if (baru)
    for (let i = 0; i < n; i++) jembatan[i] = (ruas[i] ?? ruas[i - 1]) === 4 || (ruas[i - 1] ?? 0) === 4;
  let belok = 0;
  for (let i = 1; i < n; i++)
    if (Math.max(Math.abs(Q[i].x), Math.abs(Q[i].z)) < SP && st[i - 1] >= 0 && st[i] <= L)
      belok += J.arah(st[i]) - J.arah(st[i - 1]);
  const dalam = tembok === 'otomatis' && Math.abs(belok) > 0.35 ? (belok > 0 ? 1 : 0) : -1;
  let pilih = 0;
  const berat = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    const d = D[0][i] - D[1][i];
    if (d < -0.12) pilih = 0;
    else if (d > 0.12) pilih = 1;
    for (let g = 0; g < 2; g++) {
      const u = g ? 5.5 : -5.5,
        q = Q[i];
      let ya =
        tembok === 'dua' ||
        tembok === (g ? 'kanan' : 'kiri') ||
        g ===
          (tembok === 'otomatis' && !sawah
            ? dalam
            : tembok === 'rendah' || tembok === 'otomatis'
              ? pilih
              : -1);
      if (typeof tembok === 'function') ya = tembok(q.s, g ? 1 : -1);
      if (sawah && !sawah(q.x + q.c * u, q.z + q.sn * u) && !sawah(q.x + q.c * u * 1.4, q.z + q.sn * u * 1.4))
        ya = false;
      berat[g][i] =
        ya && q.y - D[g][i] > 1 && !jembatan[i] && !(baru && (J.bagian.length || cab.length)) ? 1 : 0;
    }
  }
  const BW = berat.map(a => rata(rata(a, 2), 2));
  // jalur lain yang sejajar dekat: badan dipotong di tengah-tengah supaya tidak bertumpuk
  const batas = [-1, 1].map(g =>
    Q.map(q => {
      let m = 1e9;
      kelompok.forEach((K, k) => {
        if (K === J) return;
        const cb = baru && cab.find(c => (c.A === jl && c.B === k) || (c.B === jl && c.A === k));
        if (cb) {
          const A = cb.A === jl;
          K.cari(q.x, q.z);
          if (K._d > 10 || (A && (K._s < -0.005 || K._s > K.panjang + 0.005))) return;
          if ((A ? cb.g : cb.gb) === g) {
            K.isi(jepit(K._s, 0, K.panjang), t3);
            m = Math.min(m, Math.max(0, ((t3[0] - q.x) * q.c + (t3[2] - q.z) * q.sn) * g) / 2 + 0.02);
          }
          return;
        }
        K.cari(q.x, q.z);
        if (K._d < 10 && K._s > -2 && K._s < K.panjang + 2) {
          K.isi(K._s, t3);
          const u = (t3[0] - q.x) * q.c + (t3[2] - q.z) * q.sn;
          if (u * g > 1) m = Math.min(m, (u * g) / 2 + 0.03);
        }
      });
      return m;
    }),
  );
  const kaki = [-1, 1].map((g, k) => {
    const r = Q.map((q, i) => {
      const w = BW[k][i],
        h = sisi[k][i].h,
        yb = q.y - 0.62;
      if (D[k][i] > yb - 0.05) return 2.5;
      const atas = D[k][i] + 0.34 * w,
        m = 1.5;
      let u = 2.5;
      for (let a = 0; a < h.length; a++) {
        u = 2.5 + a * 0.5;
        const g2 = yb - (u - 2.45) / m;
        if (h[a] <= D[k][i] + 0.35 + 0.1 * (1 - w) && g2 <= Math.max(atas, h[a] + 0.02)) break;
      }
      const t = h[Math.min(h.length - 1, Math.round((u - 2.5) / 0.5))];
      return jepit(Math.min(u, 2.45 + (yb - Math.max(atas, t)) * m + 0.35), 2.5, 10);
    });
    const k1 = rata(rata(r, 1), 2),
      k2 = rata(
        rata(
          k1.map(v => Math.max(v, 4.45)),
          6,
        ),
        6,
      );
    for (let i = 0; i < n; i++) if (k1[i] > 3) k1[i] = campur(k1[i], Math.max(k2[i], 4.45), BW[k][i]);
    return k1;
  }); // tembok berjarak sekitar 4,5 m dari tengah rel, menutup saluran yang tergambar di foto tanah
  const data = {
      s: st,
      kaki,
      jembatan,
      batas,
      luar,
      sisi: [new Float32Array(n * 3), new Float32Array(n * 3)],
    },
    baris = [];
  const pasang = (q, i, lay) => {
    const id = [],
      cm = Math.cos(q.m),
      sm = Math.sin(q.m),
      V = (g, u, y, nu, ny, bt, al, lr, tb, mr) => {
        if (q.tutup) {
          y = T(q, g * u) - q.y + (u > 2.5 ? 0.02 : -0.02);
          al = 0;
          mr = 0;
        } // u dan y lokal; mr = ikut kemiringan lengkung
        const l = Math.hypot(nu, ny) || 1,
          a = mr ? u * g * cm - y * sm : u * g,
          b = mr ? u * g * sm + y * cm : y;
        nu *= g / l;
        ny /= l;
        id.push(
          G.titik(
            q.x + q.c * a,
            q.y + b,
            q.z + q.sn * a,
            q.c * nu,
            ny,
            q.sn * nu,
            u * g,
            y,
            q.s,
            jl,
            bt,
            al,
            lr,
            tb,
            q.c,
            q.sn,
          ),
        );
      };
    for (let k = 0; k < 2; k++) {
      const g = k ? 1 : -1,
        tb = 2.2 + bising1(q.s * 0.13, 3 + k + jl * 7) * 0.18 + bising1(q.s * 0.6, 5 + k + jl * 7) * 0.07,
        bt = batas[k][i],
        Tu = u => Math.min(Tk(q, g * u), (u - 1.6) * 1.05); // galian: badan tidak ikut naik tebing curam
      if (lay) {
        const e = Math.min(2.55, bt);
        V(g, 1.32, YBALAS, 0.1, 1, 0, 1, 0, 2.4, 1);
        V(g, Math.min(2.02, bt), -0.52, 0.5, 1, 0, 1, 0, 2.4, 0);
        V(g, e - 0.2, -0.52, 0, 1, 1, 1, 0, 0, 0);
        V(g, e - 0.2, bt < 4 ? -0.52 : 0.28, -1, 0, 1, 1, 0, 0, 0);
        V(g, e, bt < 4 ? -0.52 : 0.28, 0, 1, 1, 1, 0, 0, 0);
        V(g, e, bt < 4 ? -0.52 : 0.28, 0, 1, 1, 1, 0, 0, 0);
        V(g, e, bt < 4 ? -0.52 : 0.28, 0, 1, 1, 1, 0, 0, 0);
        V(g, e, bt < 4 ? -0.52 : 0.28, 1, 0, 1, 1, 0, 0, 0);
        V(g, e, -1.25, 1, 0, 1, 1, 0.6, 0, 0);
        V(g, e, -1.25, 0.5, -1, 1, 1, 0.6, 0, 0);
        V(g, Math.min(1.5, e), -1.75, 0, -1, 1, 1, 1, 0, 0);
        V(g, 0, -1.75, 0, -1, 1, 1, 1, 0, 0);
        continue;
      }
      const ub = Math.min(2.03 + bising1(q.s * 0.21, 9 + k + jl * 7) * 0.1, bt),
        uc = Math.min(2.62, bt),
        pot = bt < 9,
        w = pot ? 0 : BW[k][i],
        uk = pot ? uc : Math.max(kaki[k][i], 2.75),
        tk = Tu(uk),
        tw = w > 0.03 ? 0.2 : 0,
        ut = uk + tw,
        um = (uc + uk) / 2 + (pot ? 0 : 0.05),
        kubur = T(q, 0) - q.y > 0.6;
      const us = [ub, uc, um, uk],
        ys = [
          Math.max(-0.6, Tu(ub) + 0.03),
          Math.max(-0.65, Tu(uc) + 0.03),
          0,
          pot ? 0 : campur(tk + 0.025, Math.max(tk + 0.025, D[k][i] - q.y + 0.34 * w), halus(0.02, 0.3, w)),
        ];
      if (pot) {
        ys[2] = ys[3] = ys[1];
      } else ys[2] = Math.max((ys[1] + ys[3]) / 2 + bising1(q.s * 0.17, 21 + k) * 0.05, Tu(um) + 0.045);
      for (let v = 0; v < 2; v++)
        for (let e = 0; e < 3; e++) {
          const a = us[e],
            c = us[e + 1];
          if (c - a < 0.05) continue;
          let kr = 0;
          for (let f = 0.15; f < 0.9; f += 0.14)
            kr = Math.max(kr, Tu(a + (c - a) * f) + 0.03 - campur(ys[e], ys[e + 1], f));
          if (kr > 0) {
            if (e) ys[e] += kr;
            if (e < 2 || w < 0.03) ys[e + 1] += kr * (e ? 1 : 0.5);
          }
        }
      if (!q.tutup) data.sisi[k].set([ys[1], ys[2], ys[3]], i * 3);
      const [yb, yc, ym, yw] = ys,
        yt = pot ? yc : Tu(ut) + 0.025,
        mr = (yc - yw) / Math.max(uk - uc, 0.1),
        akhir = pot ? 1 : 0;
      if (kubur) {
        for (let e = 0; e < 12; e++) V(g, e ? Math.min(1.5 + e * 0.1, bt) : 1.32, -6, 0, 1, 0, 0, 0, 0, 0);
        continue;
      }
      V(g, 1.32, YBALAS, 0.16, 1, 0, 1, 0, tb, 1);
      V(g, ub, yb, 0.42, 1, 0, 1, 0, tb, 0);
      V(g, uc, yc, 0.25, 1, 0, 1, 0, tb, 0);
      V(g, um, ym, mr, 1, 0, 1, 0.5, tb, 0);
      V(g, uk, yw, campur(mr * 0.45, mr, w), 1, 0, pot ? 1 : campur(0.72, 1, halus(0, 0.15, w)), 1, tb, 0);
      V(g, uk, yw, 0, 1, 1, 1, 0, 0, 0);
      V(g, ut, yw, 0, 1, 1, 1, 0.1, 0, 0);
      V(g, ut, yw, 1, 0, 1, 1, 0.1, 0, 0);
      V(g, ut, yt - (tw ? 0.3 : 0), 1, 0, 1, 1, 1, 0, 0);
      const u1 = pot ? uc : ut + 0.42 + bising1(q.s * 0.31, 31 + k) * 0.12,
        u2 = pot ? uc : ut + 1.35 + bising1(q.s * 0.23, 37 + k) * 0.35,
        y1 = pot ? yc : Math.max(Tu(u1), (Tu(ut) + Tu(u1)) / 2, Tu((ut + u1) / 2), Tu((u1 + u2) / 2)) + 0.05,
        y2 = pot ? yc : Tu(u2) + 0.04;
      V(g, ut, yt + 0.01, campur(mr * 0.45, 0, w), 1, 0, pot ? 1 : campur(0.74, 1, w), 1, tb, 0);
      V(g, u1, y1, 0, 1, 0, pot ? 1 : campur(0.5, 0.85, w), 1, tb, 0);
      V(g, u2, y2, 0, 1, 0, akhir, 1, tb, 0);
    }
    return id;
  };
  if (baru) badanBaru();
  else
    for (let i = 0; i < n; i++) {
      baris.push([pasang(Q[i], i, jembatan[i]), jembatan[i]]);
      if (i + 1 < n && jembatan[i] !== jembatan[i + 1])
        baris.push([pasang(Q[i], i, jembatan[i + 1]), jembatan[i + 1], 1]);
    }
  // ujung yang berhenti di dalam peta ditutup lereng tanah dan balas yang memudar
  for (let e = 0; e < 2; e++)
    if (
      !luar[e] &&
      !jembatan[e ? n - 1 : 0] &&
      !(baru && ((e ? ruas[n - 2] : ruas[0]) || cabB.some(c => c.e === e)))
    ) {
      const s = e ? L + 2.4 : -2.4,
        p = J.isi(s, [0, 0, 0]),
        b = Q[e ? n - 1 : 0],
        q = { ...b, s, x: p[0], y: p[1], z: p[2], m: 0, tutup: 1 };
      q.t = [q];
      const r = [pasang(q, e ? n - 1 : 0, false), false];
      if (e) baris.push(r);
      else baris.unshift(r);
    }
  const urat = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
    [5, 6],
    [7, 8],
    [9, 10],
    [10, 11],
  ];
  for (let r = 0; r + 1 < baris.length; r++) {
    const a = baris[r][0],
      b = baris[r + 1][0];
    if (baris[r + 1][2]) continue;
    G.segi(a[0], b[0], b[12], a[12]);
    for (let k = 0; k < 2; k++)
      for (const [p, q] of urat) {
        const o = k * 12;
        if (k) G.segi(a[o + p], b[o + p], b[o + q], a[o + q]);
        else G.segi(a[o + q], b[o + q], b[o + p], a[o + p]);
      }
  }
  // balok bebas (tiang jembatan, bufer) di kerangka jalur: pusat (u,y,s), ukuran
  const balok = (q, u, y, ds, a, b, c, bt, lr) => {
    const X = [1, -1].flatMap(g => [
      [g, 0, 0],
      [0, g, 0],
      [0, 0, g],
    ]);
    for (const [nx, ny, nz] of X) {
      const e = nx ? [0, 1, 0, 0, 0, 1] : ny ? [0, 0, 1, 1, 0, 0] : [1, 0, 0, 0, 1, 0],
        v = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, r]) => {
          const uu = u + (a / 2) * (nx + p * e[0] + r * e[3]),
            yy = y + (b / 2) * (ny + p * e[1] + r * e[4]),
            ss = ds + (c / 2) * (nz + p * e[2] + r * e[5]);
          return G.titik(
            q.x + q.c * uu + q.sn * ss,
            q.y + yy,
            q.z + q.sn * uu - q.c * ss,
            q.c * nx + q.sn * nz,
            ny,
            q.sn * nx - q.c * nz,
            uu,
            yy,
            q.s + ss,
            jl,
            bt,
            1,
            lr,
            0,
            q.c,
            q.sn,
          );
        });
      const P = k => G.p.slice(v[k] * 3, v[k] * 3 + 3),
        A = P(0),
        B1 = P(1),
        C = P(2),
        e1 = B1.map((x, k) => x - A[k]),
        e2 = C.map((x, k) => x - A[k]),
        nn = G.n.slice(v[0] * 3, v[0] * 3 + 3),
        h =
          (e1[1] * e2[2] - e1[2] * e2[1]) * nn[0] +
          (e1[2] * e2[0] - e1[0] * e2[2]) * nn[1] +
          (e1[0] * e2[1] - e1[1] * e2[0]) * nn[2];
      if (h > 0) G.segi(v[3], v[2], v[1], v[0]);
      else G.segi(...v);
    }
  };

  // badan untuk lokasi baru. Susunan 12 titik per sisi sama dengan pasang(), jadi urat dan penyambungnya dipakai bersama
  function badanBaru() {
    const di = (j, s, f) =>
        (J.bagian || [])
          .filter(b => b.jenis === j && s >= b.s0 - 0.01 && s <= b.s1 + 0.01)
          .map(f)
          .filter(v => v > 0),
      sisiB = (b, k) => !b.sisi || b.sisi === 'dua' || b.sisi === (k ? 'kanan' : 'kiri');
    const lebar = [0, 1].map(k =>
        st.map(s =>
          Math.max(
            0,
            ...di('emplasemen', s, b =>
              (k ? b.kanan : b.kiri) > 2.7
                ? (k ? b.kanan : b.kiri) -
                  Math.max(0, (k ? b.kanan : b.kiri) - 2.7) *
                    (1 - halus(0, b.ujung ?? 12, Math.min(s - b.s0, b.s1 - s) + 0.02))
                : 0,
            ),
          ),
        ),
      ),
      tb1 = [0, 1].map(k =>
        st.map((s, i) => {
          const b = (J.bagian || []).find(
            b => b.jenis === 'tembok' && s >= b.s0 - 0.01 && s <= b.s1 + 0.01 && sisiB(b, k),
          );
          return b ? Math.max(b.jarak || 2.45, lebar[k][i]) : 0;
        }),
      );
    const polos = s =>
        cabA.some(c => s >= c.zA[0] - 0.05 && s <= c.zA[1] + 0.05) ||
        cabB.some(c => s >= c.zB[0] - 0.05 && s <= c.zB[1] + 0.05)
          ? 0.25
          : 0,
      isiB = u => YBALAS - 0.13 * halus(1.32, 2.4, u);
    const asli = batas.map(a => a.slice());
    const susun = (q, i, mode) => {
      const id = [],
        cm = Math.cos(q.m),
        sm = Math.sin(q.m),
        jp = jl + polos(q.s),
        gl = mode === 3 ? halus(0.5, 11, J.dalam(q.s)) * 0.985 : 0,
        bj = mode === 3 ? di1('jembatan', q.s) : null;
      const V = (g, u, y, nu, ny, bt, al, lr, tb, mr) => {
        const l = Math.hypot(nu, ny) || 1,
          a = mr ? u * g * cm - y * sm : u * g,
          b = mr ? u * g * sm + y * cm : y;
        id.push(
          G.titik(
            q.x + q.c * a,
            q.y + b,
            q.z + q.sn * a,
            (q.c * nu * g) / l,
            ny / l,
            (q.sn * nu * g) / l,
            u * g,
            y,
            q.s,
            jp,
            bt,
            al >= 1 ? 1 + gl : al,
            lr,
            tb,
            q.c,
            q.sn,
          ),
        );
      };
      for (let k = 0; k < 2; k++) {
        const g = k ? 1 : -1,
          rn = 2.2 + bising1(q.s * 0.13, 3 + k + jl * 7) * 0.18 + bising1(q.s * 0.6, 5 + k + jl * 7) * 0.07,
          bt = asli[k][i],
          Tu = u => (mode === 3 ? -1e9 : Math.min(Tk(q, g * u), (u - 1.6) * 1.05)),
          tm = mode === 3 ? ((bj && bj.lebar) || 4.4) / 2 : tb1[k][i];
        if (bt < 9 || tm) {
          // rata sampai tembok, tepi dek, atau garis tengah dengan jalur sebelah
          const e = Math.min(bt < 9 ? bt : 1e9, tm || 1e9),
            u1 = Math.min(1.32, e),
            ub = Math.min(1.9, e),
            um = (ub + e) / 2,
            ys = [isiB(ub), isiB(um), isiB(e)];
          let kr = 0;
          [
            [ub, 0],
            [um, 1],
            [e, 2],
          ].forEach(([u, v]) => {
            kr = Math.max(kr, Tu(u) + 0.03 - ys[v]);
          });
          for (let f = 0.2; f < 1; f += 0.2) kr = Math.max(kr, Tu(ub + (e - ub) * f) + 0.03 - ys[1]);
          kr = Math.min(kr, 0.25);
          const tb = bt < 9 && bt <= e ? Math.max(bt + 0.1, 1.6) : e + 0.6,
            ya = u1 < 1.32 ? YBALAS : YBALAS + 0;
          V(g, u1, ya, 0.05, 1, 0, 1, 0, tb, 1);
          V(g, ub, ys[0] + (ub > 1.32 ? kr : 0), 0.1, 1, 0, 1, 0, tb, 0);
          V(g, um, ys[1] + (um > 1.32 ? kr : 0), 0, 1, 0, 1, 0, tb, 0);
          for (let v = 0; v < 9; v++) V(g, e, ys[2] + (e > 1.32 ? kr : 0), 0, 1, 0, 1, 0, tb, 0);
          if (mode !== 3) {
            data.sisi[k].set([ys[1], ys[2], ys[2]], i * 3);
            kaki[k][i] = Math.max(e, 2.5) + (tm ? 0.3 : 0);
          }
          data.batas[k][i] = Math.min(data.batas[k][i], 8);
          continue;
        }
        const lb = lebar[k][i],
          kubur = T(q, 0) - q.y > 0.6;
        if (kubur) {
          for (let e = 0; e < 12; e++) V(g, e ? 1.5 + e * 0.1 : 1.32, -6, 0, 1, 0, 0, 0, 0, 0);
          continue;
        }
        const ub = 2.03 + bising1(q.s * 0.21, 9 + k + jl * 7) * 0.1,
          uc = lb > 2.7 ? lb : 2.62,
          tb = lb > 2.7 ? lb - 0.25 + (rn - 2.2) * 2.2 : rn;
        let uk = Math.max(kaki[k][i], 2.75);
        if (lb > 2.7) {
          uk = uc + 0.4;
          for (let u = uc + 0.4; u < uc + 9; u += 0.4) {
            uk = u;
            if (-0.45 - (u - uc) / 1.5 <= Tu(u) + 0.05) break;
          }
          data.batas[k][i] = 8;
        }
        const y1 = lb > 2.7 ? -0.33 : -0.6,
          y2 = lb > 2.7 ? -0.42 : -0.65,
          tk = Tu(uk),
          um = (uc + uk) / 2 + 0.05,
          us = [ub, uc, um, uk],
          ys = [Math.max(y1, Tu(ub) + 0.03), Math.max(y2, Tu(uc) + 0.03), 0, Math.min(tk + 0.025, 0.6)];
        ys[2] = Math.max((ys[1] + ys[3]) / 2 + bising1(q.s * 0.17, 21 + k) * 0.05, Tu(um) + 0.045);
        for (let v = 0; v < 2; v++)
          for (let e = 0; e < 3; e++) {
            const a = us[e],
              c = us[e + 1];
            if (c - a < 0.05) continue;
            let kr = 0;
            for (let f = 0.12; f < 0.95; f += lb > 2.7 && !e ? 0.08 : 0.14)
              kr = Math.max(kr, Tu(a + (c - a) * f) + 0.03 - campur(ys[e], ys[e + 1], f));
            if (kr > 0) {
              if (e) ys[e] += kr;
              ys[e + 1] += kr * (e ? 1 : 0.5);
            }
          }
        data.sisi[k].set([ys[1], ys[2], ys[3]], i * 3);
        kaki[k][i] = uk;
        const [yb, yc, ym, yw] = ys,
          mr = (yc - yw) / Math.max(uk - uc, 0.1),
          yt = Tu(uk) + 0.025,
          ua = uk + 0.42 + bising1(q.s * 0.31, 31 + k) * 0.12,
          ue = uk + 1.35 + bising1(q.s * 0.23, 37 + k) * 0.35;
        V(g, 1.32, YBALAS, 0.16, 1, 0, 1, 0, tb, 1);
        V(g, ub, yb, 0.42, 1, 0, 1, 0, tb, 0);
        V(g, uc, yc, 0.25, 1, 0, 1, 0, tb, 0);
        V(g, um, ym, mr, 1, 0, 1, 0.5, tb, 0);
        V(g, uk, yw, mr * 0.45, 1, 0, 0.72, 1, tb, 0);
        for (let v = 0; v < 4; v++) V(g, uk, yw, 0, 1, 1, 1, 0, 0, 0);
        V(g, uk, yt + 0.01, mr * 0.45, 1, 0, 0.74, 1, tb, 0);
        V(g, ua, Math.max(Tu(ua), (Tu(uk) + Tu(ua)) / 2, Tu((ua + ue) / 2)) + 0.05, 0, 1, 0, 0.5, 1, tb, 0);
        V(g, ue, Tu(ue) + 0.04, 0, 1, 0, 0, 1, tb, 0);
      }
      return id;
    };
    let lalu = -1;
    for (let i = 0; i < n - 1; i++) {
      const m = ruas[i];
      if (m === 2 || m === 1) {
        lalu = m;
        continue;
      }
      const f = m === 4 ? q => pasang(Q[q], q, true) : q => susun(Q[q], q, m);
      if (m !== lalu) baris.push([f(i), m === 4, 1]);
      baris.push([f(i + 1), m === 4]);
      lalu = m;
    }
    tetap(tb1, asli);
    data.ruas = ruas;
    data.atas = Q.map(q => q.y - T(q, 0));
  }
  // benda tetap di jaring yang sama (tanpa gambar tambahan): dek kayu, rel di dek dan percabangan, tembok tepi, penutup ujung urugan. jenis 3 kayu, 4 rel, 5 bantalan panjang, 6 rel pengaman, 7 tembok putih
  function tetap(tb1, asli) {
    const isi0 = t => YBALAS - 0.13 + t;
    const S = G.segi.bind(G),
      kr = s => {
        const p = J.isi(s, [0, 0, 0]),
          y = J.arah(s),
          m = s < 0 || s > L ? 0 : J.miring(s);
        return {
          s,
          x: p[0],
          y: p[1],
          z: p[2],
          c: Math.cos(y),
          sn: Math.sin(y),
          cm: Math.cos(m),
          sm: Math.sin(m),
        };
      };
    const P = (q, u, y, d, nu, ny, ns, jn, lr, w, jp = jl) => {
      const a = u * q.cm - y * q.sm,
        b = u * q.sm + y * q.cm;
      return G.titik(
        q.x + q.c * a + q.sn * d,
        q.y + b,
        q.z + q.sn * a - q.c * d,
        q.c * nu + q.sn * ns,
        ny,
        q.sn * nu - q.c * ns,
        u,
        y,
        q.s + d,
        jp,
        jn,
        1,
        lr,
        w,
        q.c,
        q.sn,
      );
    };
    const muka = v => {
      const p = G.p,
        a = v[0] * 3,
        b = v[1] * 3,
        c = v[2] * 3,
        e = [0, 1, 2].map(k => p[b + k] - p[a + k]),
        f = [0, 1, 2].map(k => p[c + k] - p[a + k]),
        m = G.n,
        h =
          (e[1] * f[2] - e[2] * f[1]) * m[a] +
          (e[2] * f[0] - e[0] * f[2]) * m[a + 1] +
          (e[0] * f[1] - e[1] * f[0]) * m[a + 2];
      if (h > 0) S(v[3], v[2], v[1], v[0]);
      else S(v[0], v[1], v[2], v[3]);
    };
    // lonjor rel: u(s) boleh berubah sepanjang jalur. y0 dasar, y1 kepala, b setengah lebar
    const lonjor = (a, b, u, y1, lb, jn, y0 = -0.166, langkah = 2) => {
      if (b - a < 0.1) return;
      const n = Math.max(1, Math.ceil((b - a) / langkah));
      let l = null;
      for (let i = 0; i <= n; i++) {
        const q = kr(a + ((b - a) * i) / n),
          c = u(q.s),
          r = [
            P(q, c - lb, y0, 0, -1, 0, 0, jn, -1, 0),
            P(q, c - lb, y1, 0, -1, 0, 0, jn, -1, 0),
            P(q, c - lb, y1, 0, 0, 1, 0, jn, -1, 0),
            P(q, c + lb, y1, 0, 0, 1, 0, jn, 1, 0),
            P(q, c + lb, y1, 0, 1, 0, 0, jn, 1, 0),
            P(q, c + lb, y0, 0, 1, 0, 0, jn, 1, 0),
          ];
        if (l) for (const k of [0, 2, 4]) muka([l[k], r[k], r[k + 1], l[k + 1]]);
        l = r;
      }
    };
    const bantal = (q, u0, u1, y1, y0, b, jn, w, putar, bawah) => {
      const f = u => putar * u,
        M = [
          [0, 1, 0],
          [0, 0, 1],
          [0, 0, -1],
          [-1, 0, 0],
          [1, 0, 0],
        ];
      if (bawah) M.push([0, -1, 0]);
      for (const [nu, ny, ns] of M) {
        const t = ny
          ? [
              [u0, ny > 0 ? y1 : y0, -b],
              [u1, ny > 0 ? y1 : y0, -b],
              [u1, ny > 0 ? y1 : y0, b],
              [u0, ny > 0 ? y1 : y0, b],
            ]
          : ns
            ? [
                [u0, y0, ns * b],
                [u1, y0, ns * b],
                [u1, y1, ns * b],
                [u0, y1, ns * b],
              ]
            : [
                [nu < 0 ? u0 : u1, y0, -b],
                [nu < 0 ? u0 : u1, y0, b],
                [nu < 0 ? u0 : u1, y1, b],
                [nu < 0 ? u0 : u1, y1, -b],
              ];
        muka(t.map(([u, y, d]) => P(q, u, y, d + f(u), nu, ny, ns, jn, Math.sign(d), w)));
      }
    };
    for (const b of J.bagian || [])
      if (b.jenis === 'jembatan' && b.dek !== 'balas') {
        const a = Math.max(b.s0, -60),
          c = Math.min(b.s1, L + 60),
          tua = b.kayu !== 'jingga' ? 2 : 0,
          r = dadu(701 + jl * 13 + Math.round(Math.max(a, 0))),
          ug = TR - 0.215;
        for (let i = Math.ceil(a / 0.48 - 0.5); (i + 0.5) * 0.48 < c; i++) {
          const q = kr((i + 0.5) * 0.48),
            p = 1.0 + r() * 0.05;
          bantal(
            q,
            -p,
            1.0 + r() * 0.05,
            -0.164 - r() * 0.008,
            -0.385,
            0.105 + r() * 0.012,
            3,
            0.03 + r() * 0.94 + tua,
            (r() - 0.5) * 0.02,
            true,
          );
        }
        for (const g of [-1, 1]) {
          lonjor(a - 0.6, c + 0.6, () => g * TR, 0.0015, 0.034, 4, -0.155);
          if (b.pengaman !== false)
            lonjor(
              b.s0 < 0 ? a : a - 4.5,
              b.s1 > L ? c : c + 4.5,
              s => g * campur(ug, 0.07, halus(0, 4.5, Math.max(a - s, s - c))),
              -0.02,
              0.032,
              6,
              -0.16,
              1.5,
            );
        }
      }
    // percabangan: rel kedua jalur jadi bentuk tetap, bantalan panjang melintang di bawah keduanya
    const p3 = [0, 0, 0];
    for (const c of cabA)
      for (const g of [-1, 1]) lonjor(c.zA[0] - 0.6, c.zA[1] + 0.6, () => g * TR, 0.002, 0.034, 4, -0.155);
    for (const c of cabB)
      for (const g of [-1, 1])
        lonjor(
          c.e ? c.zB[0] - 0.6 : 0.3,
          c.e ? L - 0.3 : c.zB[1] + 0.6,
          () => g * TR,
          0.002,
          0.034,
          4,
          -0.155,
        );
    for (const c of cabA) {
      const K = kelompok[c.B],
        r = dadu(911 + Math.round(c.s)),
        arah = c.zA[1] - c.s > c.s - c.zA[0] ? 1 : -1;
      for (let i = Math.ceil(c.zA[0] / JARAK - 0.5); (i + 0.5) * JARAK < c.zA[1]; i++) {
        const s = (i + 0.5) * JARAK,
          q = kr(s);
        K.cari(q.x, q.z);
        const luar = K._s < 0 || K._s > K.panjang;
        K.isi(jepit(K._s, 0, K.panjang), p3);
        const u = luar ? 0 : Math.abs((p3[0] - q.x) * q.c + (p3[2] - q.z) * q.sn),
          x = [-1.0 - r() * 0.05, 1.0 + r() * 0.05];
        x[c.g > 0 ? 1 : 0] += c.g * u;
        const hitam = (s - c.s) * arah > 0 && (s - c.s) * arah < 5.4;
        bantal(q, x[0], x[1], -0.158, -0.24, 0.112, 5, 0.03 + r() * 0.94 + (hitam ? 2 : 0), 0, false);
      }
    }
    // tembok tepi: potongan beton rendah berjajar, sebagian miring atau hilang; muka luarnya turun sampai tanah, jadi sekaligus tembok penahan
    const rt = dadu(1501 + jl * 31);
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < n - 1; i++) {
        const mid = (st[i] + st[i + 1]) / 2,
          b = J.bagian.find(
            b =>
              b.jenis === 'tembok' &&
              mid > b.s0 &&
              mid < b.s1 &&
              (!b.sisi || b.sisi === 'dua' || b.sisi === (k ? 'kanan' : 'kiri')),
          ),
          x = rt(),
          du = (rt() - 0.5) * 0.06,
          dy = (rt() - 0.5) * 0.05;
        if (!b || ruas[i] || asli[k][i] < tb1[k][i] || x < 0.03) continue;
        const g = k ? 1 : -1,
          u = g * (Math.max(b.jarak || 2.45, Math.min(tb1[k][i], tb1[k][i + 1])) + du),
          w = g * (b.tebal || 0.24),
          A = kr(st[i] + 0.02),
          B = kr(st[i + 1] - 0.02),
          ya = isi0(b.tinggi ?? 0.4) + dy,
          jn = b.warna === 'beton' ? 1 : 7,
          ty = (q, z) => Math.min(-0.5, tinggi(q.x + q.c * (u + w), q.z + q.sn * (u + w)) - q.y - 0.25),
          yA = ty(A),
          yB = ty(B);
        muka([
          P(A, u, -0.6, 0, -g, 0, 0, jn, 0.2, 0),
          P(B, u, -0.6, 0, -g, 0, 0, jn, 0.2, 0),
          P(B, u, ya, 0, -g, 0, 0, jn, 0.2, 0),
          P(A, u, ya, 0, -g, 0, 0, jn, 0.2, 0),
        ]);
        muka([
          P(A, u, ya, 0, 0, 1, 0, jn, 0.1, 0),
          P(B, u, ya, 0, 0, 1, 0, jn, 0.1, 0),
          P(B, u + w, ya, 0, 0, 1, 0, jn, 0.1, 0),
          P(A, u + w, ya, 0, 0, 1, 0, jn, 0.1, 0),
        ]);
        muka([
          P(A, u + w, yA, 0, g, 0, 0, jn, 0.8, 0),
          P(B, u + w, yB, 0, g, 0, 0, jn, 0.8, 0),
          P(B, u + w, ya, 0, g, 0, 0, jn, 0.2, 0),
          P(A, u + w, ya, 0, g, 0, 0, jn, 0.2, 0),
        ]);
        for (const [q, y, f] of [
          [A, yA, -1],
          [B, yB, 1],
        ])
          muka([
            P(q, u, y, 0, 0, 0, f, jn, 0.6, 0),
            P(q, u + w, y, 0, 0, 0, f, jn, 0.6, 0),
            P(q, u + w, ya, 0, 0, 0, f, jn, 0.2, 0),
            P(q, u, ya, 0, 0, 0, f, jn, 0.2, 0),
          ]);
      }
    // ujung urugan di kepala jembatan: tembok penahan batu balas dan muka tanah, supaya badan rel tidak berlubang dilihat dari samping
    for (let i = 1; i < n - 1; i++)
      for (const f of [-1, 1]) {
        const dl = f > 0 ? ruas[i - 1] : ruas[i],
          lr = f > 0 ? ruas[i] : ruas[i - 1];
        if (dl !== 0 || (lr !== 1 && lr !== 3) || J.dalam(st[i] + f) > 0) continue;
        const q = kr(st[i]);
        for (let k = 0; k < 2; k++) {
          const g = k ? 1 : -1,
            h = data.sisi[k].subarray(i * 3, i * 3 + 3),
            uk = kaki[k][i],
            pt = [
              [0, -0.24],
              [1.32, -0.24],
              [2.62, h[0] - 0.02],
              [(2.62 + uk) / 2 + 0.05, h[1] - 0.02],
              [uk, h[2] - 0.02],
            ];
          for (let e = 0; e < 4; e++) {
            const [u0, y0] = pt[e],
              [u1, y1] = pt[e + 1];
            if (u1 - u0 < 0.05) continue;
            const bw = (u, y) => Math.min(y - 0.02, T(q, g * u) - q.y - 0.4),
              d = e < 2 ? 1 : 0,
              z = f * 0.03;
            muka([
              P(q, g * u0, bw(u0, y0), z, 0, 0, f, d, 0.6, 0),
              P(q, g * u1, bw(u1, y1), z, 0, 0, f, d, 0.6, 0),
              P(q, g * u1, y1, z, 0, 0, f, d, 0.2, 0),
              P(q, g * u0, y0, z, 0, 0, f, d, 0.2, 0),
            ]);
          }
        }
      }
  }
  // untuk tabrakan drone: tiang jembatan (r) dan lantainya (kotak, bebas di bawahnya)
  const tiang = (data.tiang = []);
  for (let i = 0; i + 1 < n; i++)
    if (jembatan[i] && Math.max(Math.abs(Q[i].x), Math.abs(Q[i].z)) < SP + 40) {
      const a = Q[i],
        b = Q[i + 1],
        dx = b.x - a.x,
        dz = b.z - a.z;
      tiang.push({
        x: (a.x + b.x) / 2,
        z: (a.z + b.z) / 2,
        lebar: Math.hypot(dx, dz) + 0.4,
        panjang: 5.2,
        putar: Math.atan2(dz, dx),
        atas: Math.max(a.y, b.y) + 0.28,
        bawah: Math.min(a.y, b.y) - 2.45,
      });
    }
  for (let i = 1; i < n; i++)
    if (
      jembatan[i] &&
      Math.floor(Q[i].s / 24) !== Math.floor(Q[i - 1].s / 24) &&
      Q[i].s > -300 &&
      Q[i].s < L + 300
    ) {
      const q = Q[i],
        t = T(q, 0) - q.y;
      tiang.push({ x: q.x, z: q.z, r: 1.1, atas: q.y - 1.75 });
      balok(q, 0, (t - 1.5) / 2 - 1.1, 0, 1.7, -t - 1.1 + 0.6, 1.5, 1, 0.5);
      balok(q, 0, -2.1, 0, 3.6, 0.7, 1.7, 1, 0.5);
    }
  for (let e = 0; e < 2; e++)
    if (ujung[e]) {
      const q = Q[e ? n - 1 : 0],
        g = e ? -1 : 1;
      balok(q, 0, 0.05, 0.5 * g, 2.3, 1.3, 0.9, 1, 0.4);
      balok(q, 0, 0.78, 1.02 * g, 2.5, 0.3, 0.16, 2, 0.1);
      for (const u of [-TR, TR]) {
        balok(q, u, 0.3, 1.2 * g, 0.34, 0.34, 0.3, 2, 0.4);
        balok(q, u, 0.2, -0.35 * g, 0.16, 0.9, 1, 1, 0.2);
      }
    }
  return data;
}

// jaring dekat: benda tetap di jendela berulang, digeser shader mengikuti mata
function jaringDekat() {
  const p = [],
    nr = [],
    d = [],
    sf = [],
    id = [];
  let k = 0,
    kiri = 0;
  const batas = [];
  const V = (x, y, z, n, ps, W, jh, kode, a = 0, b = 0) => {
    p.push(x, y, z);
    nr.push(n[0], n[1], n[2]);
    d.push(ps, W, jh, kode);
    sf.push(a, b);
    return k++;
  };
  const segi = (q, n, ...r) => {
      const a = q.map(v => V(v[0], v[1], v[2], n, ...r));
      id.push(a[0], a[1], a[2], a[0], a[2], a[3]);
    },
    nor = (a, b, c) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...n) || 1;
      return n.map(x => x / l);
    };
  const bidang = (a, b, c, e, ...r) => segi([a, b, c, e], nor(a, b, c), ...r);
  const KS = [
    [-0.031, -0.17],
    [-0.031, -0.002],
    [0.031, -0.002],
    [0.031, -0.17],
  ];
  for (let i = 0; i < 120; i++)
    for (const g of [-TR, TR])
      for (let a = 0; a < 3; a++) {
        const [x0, y0] = KS[a],
          [x1, y1] = KS[a + 1];
        bidang(
          [g + x0, y0, -1.5],
          [g + x0, y0, 1.5],
          [g + x1, y1, 1.5],
          [g + x1, y1, -1.5],
          (i + 0.5) * 3,
          360,
          170,
          8,
        );
      }
  batas.push(id.length);
  const PR = [
    [-0.062, -0.155],
    [-0.009, -0.137],
    [-0.009, -0.043],
    [-0.034, -0.034],
    [-0.034, -0.007],
    [-0.026, 0],
    [0.026, 0],
    [0.034, -0.007],
    [0.034, -0.034],
    [0.009, -0.043],
    [0.009, -0.137],
    [0.062, -0.155],
  ];
  const BT = [
      [-1, -0.18, 0.083, 0.112],
      [-0.8, YBANTAL, 0.088, 0.115],
      [-0.36, YBANTAL, 0.088, 0.115],
      [0.36, YBANTAL, 0.088, 0.115],
      [0.8, YBANTAL, 0.088, 0.115],
      [1, -0.18, 0.083, 0.112],
    ],
    DB = -0.215;
  for (let sl = 0; sl < 2; sl++) {
    const W = sl ? 57.6 : 115.2,
      jh = sl ? 28 : 57;
    for (let i = 0; i < W / 1.2; i++)
      for (const g of [-TR, TR])
        for (let a = 0; a + 1 < PR.length; a++) {
          const [x0, y0] = PR[a],
            [x1, y1] = PR[a + 1],
            ps = (i + 0.5) * 1.2;
          bidang(
            [g + x0, y0, -0.6],
            [g + x0, y0, 0.6],
            [g + x1, y1, 0.6],
            [g + x1, y1, -0.6],
            ps,
            W,
            jh,
            sl + 2,
          );
        }
    for (let i = 0; i < Math.round(W / JARAK); i++) {
      const r = [(i + 0.5) * JARAK, W, jh * 0.96, sl, 0, acak(i + 7)];
      for (let a = 0; a < 5; a++) {
        const [x0, y0, t0, b0] = BT[a],
          [x1, y1, t1, b1] = BT[a + 1];
        bidang([x0, y0, -t0], [x0, y0, t0], [x1, y1, t1], [x1, y1, -t1], ...r);
        bidang([x0, DB, -b0], [x0, y0, -t0], [x1, y1, -t1], [x1, DB, -b1], ...r);
        bidang([x0, y0, t0], [x0, DB, b0], [x1, DB, b1], [x1, y1, t1], ...r);
      }
      for (const [q, g] of [
        [BT[0], -1],
        [BT[5], 1],
      ]) {
        const v = [
          [q[0], DB, -q[3]],
          [q[0], DB, q[3]],
          [q[0], q[1], q[2]],
          [q[0], q[1], -q[2]],
        ];
        bidang(...(g < 0 ? v : v.reverse()), ...r);
      }
    }
    if (!sl) {
      const W2 = 48,
        rr = dadu(501);
      for (let i = 0; i < W2 / JARAK; i++)
        for (const g of [-TR, TR])
          for (const e of [-1, 1]) {
            const x = g + e * 0.092,
              ps = (i + 0.5) * JARAK,
              a = [ps, W2, 23, 4, 0, rr()],
              q = 0.034,
              w = 0.055,
              y = YBANTAL - 0.004,
              yt = y + 0.042;
            bidang(
              [x - q * 0.7, yt, -w],
              [x - q * 0.7, yt, w],
              [x + q * 0.7, yt - 0.004, w],
              [x + q * 0.7, yt - 0.004, -w],
              ...a,
            );
            bidang([x - q, y, -w], [x - q, y, w], [x - q * 0.7, yt, w], [x - q * 0.7, yt, -w], ...a);
            bidang([x + q * 0.7, yt, -w], [x + q * 0.7, yt, w], [x + q, y, w], [x + q, y, -w], ...a);
          }
      // rumput liar di tepi balas dan lereng: bergerombol, dari rumput pendek sampai ilalang 0,55 m. Tiap helai dua segi tiga yang melengkung
      const W3 = 52.8,
        r3 = dadu(900);
      for (let i = 0; i < 1250; i++) {
        const kp = r3(),
          ps = (acak(((kp * 46) | 0) + 17) * W3 + (r3() + r3() - 1) * 3.4 + W3) % W3,
          g = r3() < 0.5 ? -1 : 1,
          f = jepit(acak(((kp * 46) | 0) + 51) * 1.05 + (r3() - 0.5) * 0.5, 0.03, 1),
          tg = 0.14 + r3() * r3() * 0.46,
          nb = 6 + ((r3() * 6) | 0),
          wn = jepit(acak(((kp * 46) | 0) + 80) * 0.9 + (r3() - 0.5) * 0.4, 0, 1);
        for (let a = 0; a < nb; a++) {
          const ar = r3() * 2 * PI,
            rr = r3() * 0.05,
            x = Math.cos(ar) * rr,
            z = Math.sin(ar) * rr,
            h = tg * (0.55 + r3() * 0.6),
            l = h * (0.25 + r3() * 0.6),
            w = 0.004 + tg * 0.016,
            e = [ps, W3, 24, 6, g * (1 + f), jepit(wn + (r3() - 0.5) * 0.3, 0, 0.99)],
            n = [Math.cos(ar), 0, Math.sin(ar)],
            cx = -Math.sin(ar) * w,
            cz = Math.cos(ar) * w,
            X = x + Math.cos(ar) * l * 0.35,
            Z = z + Math.sin(ar) * l * 0.35;
          const v = [
            V(x - cx, 0, z - cz, n, ...e),
            V(x + cx, 0, z + cz, n, ...e),
            V(X - cx * 0.7, h * 0.62, Z - cz * 0.7, n, ...e),
            V(X + cx * 0.7, h * 0.62, Z + cz * 0.7, n, ...e),
            V(x + Math.cos(ar) * l, h, z + Math.sin(ar) * l, n, ...e),
          ];
          id.push(v[0], v[1], v[3], v[0], v[3], v[2], v[2], v[3], v[4]);
        }
      }
      // batu balas yang menyembul: limas bersegi miring acak, setengah terkubur di balas bertekstur
      const W4 = 16.8,
        r4 = dadu(1300);
      for (let i = 0; i < 1800; i++) {
        const ps = r4() * W4,
          g = r4() < 0.5 ? -1 : 1,
          t = r4(),
          u = t < 0.6 ? 1.08 + r4() * 1.05 : t < 0.86 ? r4() * 0.47 : 2.1 + r4() * r4() * 0.75;
        if (u < 1.1 && u > 0.42 && t >= 0.6) continue;
        const R = 0.019 + r4() * r4() * 0.03,
          ds = (((ps % JARAK) + JARAK) % JARAK) - JARAK / 2;
        if (u < 1.02 && Math.abs(ds) < 0.135) continue;
        const y = (u < 1.32 ? YBALAS : YBALAS - (u - 1.32) * 0.56) + R * 0.1,
          k = 4 + ((r4() * 2) | 0),
          a0 = r4() * 6.283,
          mx = (r4() - 0.5) * 0.9,
          mz = (r4() - 0.5) * 0.9,
          wr = r4(),
          A = [],
          C = [],
          e = [ps, W4, 11.5, 10, 0, wr];
        for (let q = 0; q < k; q++) {
          const b = a0 + ((q + (r4() - 0.5) * 0.6) / k) * 6.283,
            r1 = R * (0.8 + r4() * 0.5),
            r2 = r1 * (0.45 + r4() * 0.3);
          A.push([g * u + Math.cos(b) * r1, y - R * 0.5, Math.sin(b) * r1]);
          C.push([
            g * u + Math.cos(b) * r2,
            y + R * (0.62 + 0.35 * (mx * Math.cos(b) + mz * Math.sin(b))),
            Math.sin(b) * r2,
          ]);
        }
        for (let q = 0; q < k; q++) {
          const q1 = (q + 1) % k;
          let N = nor(A[q], C[q], C[q1]);
          if (N[1] < 0) N = N.map(v => -v);
          segi([A[q], C[q], C[q1], A[q1]], N, ...e);
        }
        {
          let N = nor(C[0], C[1], C[2]);
          if (N[1] < 0) N = N.map(v => -v);
          const v = C.map(c => V(c[0], c[1], c[2], N, ...e));
          for (let q = 1; q < k - 1; q++) id.push(v[0], v[q], v[q + 1]);
        }
      }
    }
    batas.push(id.length);
  }
  return {
    p: new Float32Array(p),
    nr: new Float32Array(nr),
    d: new Float32Array(d),
    sf: new Float32Array(sf),
    id: new Uint32Array(id),
    batas,
  };
}

export { cariCabang, badan, jaringDekat };
