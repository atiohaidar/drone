// Garis tengah rel: dihaluskan, disambung, dan dibagi per bagian.
import { PI } from './dasar.js';

const jepit = (x, a, b) => (x < a ? a : x > b ? b : x),
  campur = (a, b, t) => a + (b - a) * t,
  halus = (a, b, x) => {
    const t = jepit((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

// ---------- garis tengah ----------
// Penghalus: cari f di titik berjarak h yang dekat data dan turunan ke-m nya kecil. Matriks pita simetris (lebar m) diselesaikan dengan LDL
function penghalus(n, h, si, wi, m, lambda, data) {
  const A = Array.from({ length: m + 1 }, () => new Float64Array(n)),
    D = m === 3 ? [-1, 3, -3, 1] : [1, -2, 1],
    q = (lambda * h) / Math.pow(h, 2 * m),
    D1 = [1, -2, 1];
  for (let i = 0; i + m < n; i++)
    for (let a = 0; a <= m; a++) for (let b = 0; b <= a; b++) A[a - b][i + b] += q * D[a] * D[b];
  for (let i = 0; i + 2 < n; i++)
    for (let a = 0; a <= 2; a++) for (let b = 0; b <= a; b++) A[a - b][i + b] += 1e-4 * D1[a] * D1[b]; // supaya tetap punya jawaban walau titiknya cuma dua
  const F = data.map(() => new Float64Array(n));
  for (let k = 0; k < si.length; k++) {
    const x = jepit(si[k] / h, 0, n - 1.000001),
      i = Math.floor(x),
      t = x - i,
      a = 1 - t,
      w = wi[k];
    A[0][i] += w * a * a;
    A[0][i + 1] += w * t * t;
    A[1][i] += w * a * t;
    for (let c = 0; c < F.length; c++) {
      F[c][i] += w * a * data[c][k];
      F[c][i + 1] += w * t * data[c][k];
    }
  }
  for (let i = 0; i < n; i++) {
    const d = A[0][i];
    for (let a = 1; a <= m && i + a < n; a++) {
      const l = A[a][i] / d;
      for (let b = a; b <= m && i + b < n; b++) A[b - a][i + a] -= l * A[b][i];
      for (const f of F) f[i + a] -= l * f[i];
      A[a][i] = l;
    }
    for (const f of F) f[i] /= d;
  }
  for (const f of F)
    for (let i = n - 1; i >= 0; i--) for (let a = 1; a <= m && i + a < n; a++) f[i] -= A[a][i] * f[i + a];
  return F;
}
const rata = (A, r) => {
  const n = A.length,
    o = new Float64Array(n);
  let j = 0;
  const K = new Float64Array(n + 1);
  for (; j < n; j++) K[j + 1] = K[j] + A[j];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - r),
      b = Math.min(n, i + r + 1);
    o[i] = (K[b] - K[a]) / (b - a);
  }
  return o;
};
const puncak = (A, r) =>
  A.map((_, i) => {
    let m = -1e9;
    for (let j = Math.max(0, i - r); j <= Math.min(A.length - 1, i + r); j++) if (A[j] > m) m = A[j];
    return m;
  });
// Tanah di luar peta = cermin isi peta (KONTRAK). Ujung yang menembus batas peta disambung ke bayangan cermin jalur itu sendiri (lewat tikungan landai) sejauh 'terus' meter,
// supaya rel tetap di atas gundukan yang tercermin. Kalau jalurnya terlalu miring terhadap batas (lebih dari 40 derajat) dibiarkan, nanti diteruskan lurus oleh bangun
const SP = window.Lokasi ? Lokasi.ukuran / 2 : 480; // setengah sisi peta (m)
function sambungCermin(P, C, terus) {
  const n = P.length,
    luar = p => Math.max(Math.abs(p[0]), Math.abs(p[2])) > C;
  let i = n - 1;
  if (Math.max(Math.abs(P[i][0]), Math.abs(P[i][2])) < C - 16) return null;
  while (i >= 0 && luar(P[i])) i--;
  if (i < 1) return null;
  let a = P[i],
    k = i;
  while (k > 0 && Math.hypot(a[0] - P[k][0], a[2] - P[k][2]) < 12) k--;
  const l = Math.hypot(a[0] - P[k][0], a[2] - P[k][2]) || 1,
    dx = (a[0] - P[k][0]) / l,
    dz = (a[2] - P[k][2]) / l,
    tx = dx > 0 ? (C - a[0]) / dx : dx < 0 ? (-C - a[0]) / dx : 1e9,
    tz = dz > 0 ? (C - a[2]) / dz : dz < 0 ? (-C - a[2]) / dz : 1e9,
    sb = tx < tz ? 0 : 2,
    t = Math.min(tx, tz),
    tan = sb ? Math.abs(dx / dz) : Math.abs(dz / dx);
  if (tan > 0.84 || t > 60) return null;
  const X = [a[0] + dx * t, a[1], a[2] + dz * t],
    m = p => {
      const q = [p[0], p[1], p[2]];
      q[sb] = 2 * Math.sign(X[sb]) * C - q[sb];
      return q;
    },
    d = Math.min(55, 150 * tan + 4),
    A = P.slice(0, i + 1);
  let s = t,
    B = null;
  while (A.length > 1) {
    const p = A[A.length - 1],
      q = A[A.length - 2],
      e = Math.hypot(p[0] - q[0], p[2] - q[2]);
    if (s >= d) {
      B = p;
      break;
    }
    if (s + e >= d) {
      const f = (d - s) / e;
      A.pop();
      B = [0, 1, 2].map(j => p[j] + (q[j] - p[j]) * f);
      A.push(B);
      break;
    }
    s += e;
    A.pop();
  }
  if (!B || A.length < 2) return null;
  const E = m(B),
    o = A.slice();
  for (let j = 1; j <= 8; j++) {
    const u = j / 8,
      v = 1 - u;
    o.push([0, 1, 2].map(c => (c === 1 ? B[1] : v * v * B[c] + 2 * u * v * X[c] + u * u * E[c])));
  }
  let r = d;
  for (let j = A.length - 2; j >= 0 && r < terus; j--) {
    r += Math.hypot(A[j][0] - A[j + 1][0], A[j][2] - A[j + 1][2]);
    if (luar(A[j])) break;
    o.push(m(A[j]));
  }
  return o;
}
// opsi lokasi baru (semua boleh tidak ada): bagian = [{jenis,dari,sampai,...}] dengan jenis
//       'jembatan' {dek:'kayu' (bawaan: bantalan kayu tanpa batu + rel pengaman) | 'balas', kayu:'tua'|'jingga', lebar:4.4 (dek balas), pengaman:false} badan dan tiangnya dari jembatan.js,
//       'terowongan' badan rel hanya sampai 14 m di belakang mulut, 'galian' rel tidak diangkat dan tanpa tembok, 'tembok' {sisi:'dua'|'kiri'|'kanan', jarak:2.45, tinggi:.4, warna:'putih'|'beton'}, 'emplasemen' {kiri:m, kanan:m} = setengah lebar batu balas;
//       bantalan = 'beton'|'kayu', balas = 'cokelat'|'abu', buntu = 'awal'|'akhir'|'dua' (ujung diberi bufer)
// opsi: cermin = batas peta (m) tempat ujung jalur disambung ke cerminannya (false = tidak), terus = panjang sambungan itu, halus = gelombang mendatar terpendek yang dipertahankan (m), halusTinggi = sama untuk tinggi, radius = jari-jari lengkung terkecil, geser = jalur sejajar u meter ke kanan (rel ganda),
//       tinggi(x,z) = kalau diisi, jalur diangkat halus (paling banyak 1 m) supaya balas tidak terkubur derau tinggi tanah; bukit yang jauh lebih tinggi dianggap terowongan, miring = pengali kemiringan lengkung
function jalur(titik, o = {}) {
  const {
      bagian = null,
      bantalan = null,
      balas = null,
      buntu = null,
      halus: Lh = 60,
      halusTinggi: Lt = 170,
      radius = 100,
      geser = 0,
      tinggi = null,
      miring = 1,
      celah = 0.34,
      cermin = SP,
      terus = 450,
    } = o,
    H = 0.5,
    sambung = [false, false];
  let P = [];
  for (const p of titik || []) {
    const q = P[P.length - 1];
    if (Number.isFinite(p[0] + p[1] + p[2]) && (!q || Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.05)) P.push(p);
  }
  if (P.length < 2) throw new Error('Rel.jalur butuh paling sedikit dua titik');
  if (cermin)
    for (let e = 0; e < 2; e++) {
      if (!e) P.reverse();
      const Q = sambungCermin(P, cermin, terus);
      if (Q) {
        P = Q;
        sambung[e] = true;
      }
      if (!e) P.reverse();
    }
  const m = P.length,
    px = P.map(p => p[0]),
    py = P.map(p => p[1]),
    pz = P.map(p => p[2]),
    h = 2;
  let S = [0];
  for (let i = 1; i < m; i++) S.push(S[i - 1] + Math.hypot(px[i] - px[i - 1], pz[i] - pz[i - 1]));
  let X,
    Z,
    L,
    n,
    kk,
    fx,
    fz,
    Lc = Lh,
    rMin = 0;
  const haluskan = () => {
    // dua putaran: panjang busur titik diperbaiki dari hasil sebelumnya
    for (let ulang = 0; ulang < 3; ulang++) {
      const La = S[m - 1],
        na = Math.max(4, Math.round(La / h) + 1),
        ha = La / (na - 1),
        w = S.map((s, i) => ((i < m - 1 ? S[i + 1] - s : s - S[i - 1]) + (i ? s - S[i - 1] : S[1] - s)) / 2);
      [fx, fz] = penghalus(na, ha, S, w, 3, Math.pow(Lc / 2 / PI, 6), [px, pz]);
      const e = [0];
      for (let i = 1; i < na; i++) e.push(e[i - 1] + Math.hypot(fx[i] - fx[i - 1], fz[i] - fz[i - 1]));
      S = S.map(s => {
        const x = jepit(s / ha, 0, na - 1.00001),
          i = Math.floor(x);
        return campur(e[i], e[i + 1], x - i);
      });
      for (let i = 1; i < m; i++) if (S[i] <= S[i - 1]) S[i] = S[i - 1] + 0.01;
    }
    // sampel rapat lewat Catmull-Rom, lalu dibagi rata menurut panjang busur
    const na = fx.length,
      rx = [],
      rz = [],
      K = 8,
      cr = (f, i, t) => {
        const a = f[i ? i - 1 : 0] + (i ? 0 : f[0] - f[1]),
          b = f[i],
          c = f[i + 1],
          d = i + 2 < na ? f[i + 2] : 2 * f[i + 1] - f[i];
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      };
    for (let i = 0; i + 1 < na; i++)
      for (let k = 0; k < K; k++) {
        rx.push(cr(fx, i, k / K));
        rz.push(cr(fz, i, k / K));
      }
    rx.push(fx[na - 1]);
    rz.push(fz[na - 1]);
    if (geser) {
      const gx = [],
        gz = [];
      for (let i = 0; i < rx.length; i++) {
        const a = Math.max(0, i - 1),
          b = Math.min(rx.length - 1, i + 1),
          l = Math.hypot(rx[b] - rx[a], rz[b] - rz[a]);
        gx.push(rx[i] - ((rz[b] - rz[a]) / l) * geser);
        gz.push(rz[i] + ((rx[b] - rx[a]) / l) * geser);
      }
      for (let i = 0; i < rx.length; i++) {
        rx[i] = gx[i];
        rz[i] = gz[i];
      }
    }
    const e = new Float64Array(rx.length);
    for (let i = 1; i < rx.length; i++) e[i] = e[i - 1] + Math.hypot(rx[i] - rx[i - 1], rz[i] - rz[i - 1]);
    L = e[e.length - 1];
    n = Math.max(8, Math.round(L / H)) + 1;
    X = new Float64Array(n);
    Z = new Float64Array(n);
    const hs = L / (n - 1);
    for (let i = 0, j = 0; i < n; i++) {
      const s = i * hs;
      while (j < e.length - 2 && e[j + 1] < s) j++;
      const t = jepit((s - e[j]) / (e[j + 1] - e[j] || 1), 0, 1);
      X[i] = campur(rx[j], rx[j + 1], t);
      Z[i] = campur(rz[j], rz[j + 1], t);
    }
    const A = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 2),
        b = Math.min(n - 1, i + 2);
      let y = Math.atan2(X[b] - X[a], -(Z[b] - Z[a]));
      if (i) y += 2 * PI * Math.round((A[i - 1] - y) / 2 / PI);
      A[i] = y;
    }
    const k = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 3),
        b = Math.min(n - 1, i + 3);
      k[i] = (A[b] - A[a]) / ((b - a) * hs);
    }
    kk = rata(k, 6);
    let mx = 1e-9;
    for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(kk[i]));
    rMin = 1 / mx;
    return A;
  };
  let A = haluskan();
  for (let i = 0; i < 10 && rMin < radius; i++) {
    Lc *= 1.3;
    A = haluskan();
  } // lengkung terlalu tajam = titiknya berderau, haluskan lagi
  const h1 = L / (n - 1),
    ny = Math.max(4, Math.round(L / 4) + 1),
    hy = L / (ny - 1),
    sk = L / S[m - 1],
    w = S.map((s, i) => ((i < m - 1 ? S[i + 1] - s : s - S[i - 1]) + (i ? s - S[i - 1] : S[1] - s)) / 2),
    [fy] = penghalus(
      ny,
      hy,
      S.map(s => s * sk),
      w,
      2,
      Math.pow(Lt / 2 / PI, 4),
      [py],
    ),
    Y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const x = jepit((i * h1) / hy, 0, ny - 1.00001),
      j = Math.floor(x);
    Y[i] = campur(fy[j], fy[j + 1], x - j);
  }
  const y2 = rata(rata(Y, 8), 8);
  Y.set(y2);
  // terowongan dan galian: tinggi rel dari paket dipakai apa adanya, tidak diangkat mengikuti tanah
  const ruas = (bagian || [])
      .filter(b => b.jenis === 'terowongan' || b.jenis === 'galian')
      .map(b => potongTitik(titik, b.dari ?? 0, b.sampai ?? 1e9)),
    tetap = ruas.length
      ? (x, z) =>
          ruas.some(r => {
            for (let i = 1; i < r.length; i++) {
              const a = r[i - 1],
                b = r[i],
                dx = b[0] - a[0],
                dz = b[2] - a[2],
                l = dx * dx + dz * dz || 1,
                u = jepit(((x - a[0]) * dx + (z - a[2]) * dz) / l, 0, 1);
              if (Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z) < 3) return true;
            }
            return false;
          })
      : null;
  if (tinggi) {
    const kurang = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const c = Math.cos(A[i]),
        s = Math.sin(A[i]);
      let t = -1e9;
      for (let u = -1.6; u <= 1.61; u += 0.8) t = Math.max(t, tinggi(X[i] + c * u, Z[i] + s * u));
      const k = t + celah - Y[i];
      kurang[i] = k <= 0 || (tetap && tetap(X[i], Z[i])) ? 0 : k < 1 ? k : Math.max(0, 2 - k);
    }
    let a = puncak(kurang, 40);
    a = rata(rata(a, 20), 20);
    for (let i = 0; i < n; i++) Y[i] += a[i];
  }
  const M = rata(
    kk.map(k => -jepit(k * 13 * miring, -0.05, 0.05)),
    12,
  ); // positif = sisi kanan naik; rel luar lengkungan lebih tinggi, paling banyak 5 cm
  // kisi pencari titik terdekat: tiap sel 8 m menyimpan simpul terdekat (sampai 44 m dari jalur)
  let x0 = 1e9,
    z0 = 1e9,
    x1 = -1e9,
    z1 = -1e9;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, X[i]);
    x1 = Math.max(x1, X[i]);
    z0 = Math.min(z0, Z[i]);
    z1 = Math.max(z1, Z[i]);
  }
  x0 -= 44;
  z0 -= 44;
  x1 += 44;
  z1 += 44;
  const C = 8,
    gx = Math.ceil((x1 - x0) / C),
    gz = Math.ceil((z1 - z0) / C),
    G = new Int32Array(gx * gz).fill(-1),
    GD = new Float32Array(gx * gz).fill(1e9);
  for (let i = 0; i < n; i += 6) {
    const a = Math.floor((X[i] - x0) / C),
      b = Math.floor((Z[i] - z0) / C);
    for (let q = -6; q <= 6; q++)
      for (let p = -6; p <= 6; p++) {
        const u = a + p,
          v = b + q;
        if (u < 0 || v < 0 || u >= gx || v >= gz) continue;
        const d = (x0 + (u + 0.5) * C - X[i]) ** 2 + (z0 + (v + 0.5) * C - Z[i]) ** 2;
        if (d < GD[v * gx + u]) {
          GD[v * gx + u] = d;
          G[v * gx + u] = i;
        }
      }
  }
  const LY = 80,
    gA = (Y[4] - Y[0]) / 4 / h1,
    gB = (Y[n - 1] - Y[n - 5]) / 4 / h1,
    J = {
      panjang: L,
      radius: rMin,
      _s: 0,
      _u: 0,
      _d: 0,
      _n: n,
      _h: h1,
      X,
      Y,
      Z,
      A,
      M,
      K: kk,
      titik: P,
      sambung,
    };
  const nilai = (T, s) => {
    const x = jepit(s / h1, 0, n - 1.0000001),
      i = x | 0;
    return T[i] + (T[i + 1] - T[i]) * (x - i);
  };
  // di luar ujung: mendatar lurus, tanjakannya memudar jadi datar supaya tidak terbang jauh dari tanah
  J.isi = (s, o) => {
    const x = jepit(s / h1, 0, n - 1.0000001),
      i = x | 0,
      t = x - i,
      l = s < 0 ? s : s > L ? s - L : 0;
    let a = X[i] + (X[i + 1] - X[i]) * t,
      b = Y[i] + (Y[i + 1] - Y[i]) * t,
      c = Z[i] + (Z[i + 1] - Z[i]) * t;
    if (l) {
      const y = A[l < 0 ? 0 : n - 1];
      a += Math.sin(y) * l;
      c -= Math.cos(y) * l;
      b += l < 0 ? -gA * LY * (1 - Math.exp(l / LY)) : gB * LY * (1 - Math.exp(-l / LY));
    }
    if (o.x !== undefined) {
      o.x = a;
      o.y = b;
      o.z = c;
    } else {
      o[0] = a;
      o[1] = b;
      o[2] = c;
      if (o.length > 3) o[3] = l ? 0 : M[i] + (M[i + 1] - M[i]) * t;
    }
    return o;
  }; // larik berisi 4: isi ke-4 = kemiringan
  J.letak = s => J.isi(s, [0, 0, 0]);
  J.arah = s => nilai(A, s);
  J.miring = s => nilai(M, s);
  J.lengkung = s => (s < 0 || s > L ? 0 : nilai(kk, s));
  J.maju = (s, o = [0, 0, 0]) => {
    const y = nilai(A, s);
    o[0] = Math.sin(y);
    o[1] = 0;
    o[2] = -Math.cos(y);
    return o;
  };
  J.cari = (x, z) => {
    // tanpa alokasi: hasil di J._s (jarak busur), J._u (sisi, kanan positif), J._d (jarak mendatar)
    const a = Math.floor((x - x0) / C),
      b = Math.floor((z - z0) / C);
    let i = a >= 0 && b >= 0 && a < gx && b < gz ? G[b * gx + a] : -1,
      d;
    if (i < 0) {
      d = 1e18;
      for (let k = 0; k < n; k += 16) {
        const e = (X[k] - x) ** 2 + (Z[k] - z) ** 2;
        if (e < d) {
          d = e;
          i = k;
        }
      }
    }
    d = (X[i] - x) ** 2 + (Z[i] - z) ** 2;
    for (let l = 16; l >= 1; l >>= 1)
      for (;;) {
        let j = i + l,
          e = j < n ? (X[j] - x) ** 2 + (Z[j] - z) ** 2 : 1e18;
        if (e < d) {
          i = j;
          d = e;
          continue;
        }
        j = i - l;
        e = j >= 0 ? (X[j] - x) ** 2 + (Z[j] - z) ** 2 : 1e18;
        if (e < d) {
          i = j;
          d = e;
          continue;
        }
        break;
      }
    const y = A[i],
      f = Math.sin(y),
      g = -Math.cos(y);
    let l = (x - X[i]) * f + (z - Z[i]) * g;
    const s = i * h1 + l,
      k = jepit(s / h1, 0, n - 1.0000001),
      j = k | 0,
      t = k - j; // proyeksi ke garis singgung, lalu sisi diukur dari titik jalur yang sebenarnya
    const ax = s < 0 || s > L ? X[i] + f * l : X[j] + (X[j + 1] - X[j]) * t,
      az = s < 0 || s > L ? Z[i] + g * l : Z[j] + (Z[j + 1] - Z[j]) * t,
      u = -(x - ax) * g + (z - az) * f;
    J._s = s;
    J._u = u;
    J._d = Math.sqrt((x - ax) * (x - ax) + (z - az) * (z - az));
    return J._d;
  };
  J.terdekat = (x, z, o = {}) => {
    J.cari(x, z);
    o.s = J._s;
    o.jarak = J._d;
    o.sisi = J._u;
    return o;
  };
  let mx = 0,
    rt = 0;
  for (const p of P) {
    J.cari(p[0], p[2]);
    mx = Math.max(mx, J._d);
    rt += J._d / m;
  }
  J.simpangan = { terbesar: mx, rata: rt };
  // garis(dari,sampai,langkah) = titik jalur yang sudah dihaluskan, untuk benda yang menempel di rel (jembatan, mulut terowongan). dari/sampai = meter J (s), bukan meter paket
  J.garis = (a, b, langkah = 1) => {
    a = Math.max(a, 0);
    b = Math.min(b, L);
    const n = Math.max(1, Math.round((b - a) / langkah)),
      o = [];
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n,
        q = J.isi(s, [0, 0, 0]),
        y = J.arah(s);
      o.push({ x: q[0], y: q[1], z: q[2], tx: Math.sin(y), tz: -Math.cos(y), s: s - a });
    }
    return o;
  };
  // bagian: 'dari' dan 'sampai' (meter mendatar dari titik pertama paket) dicocokkan ke meter J lewat letaknya, karena jalur bisa memanjang keluar peta atau digeser
  J.baru = !!(bagian || bantalan || balas || buntu);
  J.bantalan = bantalan;
  J.balas = balas;
  J.buntu = buntu;
  J.bagian = [];
  J.gua = [];
  if (bagian) {
    let pj = 0;
    for (let i = 1; i < titik.length; i++)
      pj += Math.hypot(titik[i][0] - titik[i - 1][0], titik[i][2] - titik[i - 1][2]);
    const cari = d => {
      const r = potongTitik(titik, d, d)[0];
      J.cari(r[0], r[2]);
      return jepit(J._s, 0, L);
    };
    for (const b of bagian) {
      const a = b.dari ?? 0,
        c = b.sampai ?? 1e9,
        k = { ...b, s0: a <= 0.5 ? -1e5 : cari(a), s1: c >= pj - 0.5 ? 1e5 : cari(c) };
      k.garis = J.garis(k.s0, k.s1);
      J.bagian.push(k);
      if (b.jenis === 'terowongan') J.gua.push(k);
    }
  }
  // dalam(s) = berapa meter di belakang mulut terowongan terdekat, 0 kalau di luar
  J.dalam = s => {
    for (let i = 0; i < J.gua.length; i++) {
      const b = J.gua[i];
      if (s > b.s0 && s < b.s1) return Math.min(s - b.s0, b.s1 - s);
    }
    return 0;
  };
  return J;
}
// potongan garis patah dari meter a sampai b (mendatar), ujungnya ikut
function potongTitik(P, a, b) {
  const o = [],
    di = (p, q, t) => [0, 1, 2].map(j => p[j] + (q[j] - p[j]) * t);
  let s = 0;
  for (let i = 1; i < P.length; i++) {
    const p = P[i - 1],
      q = P[i],
      l = Math.hypot(q[0] - p[0], q[2] - p[2]),
      e = s + l;
    if (l > 0 && e >= a && s <= b) {
      if (!o.length) o.push(di(p, q, jepit((a - s) / l, 0, 1)));
      o.push(di(p, q, jepit((b - s) / l, 0, 1)));
    }
    s = e;
  }
  return o.length ? o : [P[P.length - 1]];
}

export { campur, halus, jepit, rata, SP, jalur };
