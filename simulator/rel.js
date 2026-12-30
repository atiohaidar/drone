// Rel satu jalur: garis tengah halus (Rel.jalur), badan rel + bantalan + rel (Rel.bangun), kereta berjadwal (Rel.kereta). Satu nama global: window.Rel
// Koordinat dunia KONTRAK. Koordinat jalur: s = meter sepanjang jalur (mendatar), u = meter ke KANAN arah jalan, y lokal = 0 di kepala rel.
// Rupa: badan = satu jaring disapu sepanjang jalur (alpha di tepi supaya larut ke tanah). Rel di badan digambar rumus sebagai benda bertinggi (sudut pandang ikut dihitung),
//       jadi dari jauh sama dengan rel berbentuk. Rel, bantalan, penambat, rumput berbentuk nyata = satu jaring tetap yang digeser di shader mengikuti mata (tanpa kirim data).
window.Rel = (() => {
  const B = BABYLON,
    PI = Math.PI,
    SEPUR = 1.067,
    KEPALA = 0.034,
    TR = SEPUR / 2 + KEPALA,
    JARAK = 0.6,
    ULANG = 9.6,
    YBANTAL = -0.166,
    YBALAS = -0.2,
    LEBAR = 2.4; // TR = tengah rel dari garis tengah, ULANG = panjang ulang tekstur (16 bantalan)
  const jepit = (x, a, b) => (x < a ? a : x > b ? b : x),
    campur = (a, b, t) => a + (b - a) * t,
    halus = (a, b, x) => {
      const t = jepit((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
  const acak = k => {
      k = Math.imul(k ^ (k >>> 15), 2246822519);
      k = Math.imul(k ^ (k >>> 13), 3266489917);
      return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
    },
    dadu = k => () => {
      k = (k + 0x6d2b79f5) | 0;
      let t = Math.imul(k ^ (k >>> 15), 1 | k);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  const bising1 = (x, k) => {
    const i = Math.floor(x),
      t = x - i;
    return campur(acak(i * 31 + k * 1009), acak(i * 31 + 31 + k * 1009), t * t * (3 - 2 * t)) * 2 - 1;
  }; // bising halus 1 arah -1..1
  const daftarR = [],
    daftarK = []; // semua badan rel dan jadwal kereta yang hidup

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
      if (Number.isFinite(p[0] + p[1] + p[2]) && (!q || Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.05))
        P.push(p);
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
          w = S.map(
            (s, i) => ((i < m - 1 ? S[i + 1] - s : s - S[i - 1]) + (i ? s - S[i - 1] : S[1] - s)) / 2,
          );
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

  // ---------- tekstur dari kode ----------
  // Hitungan murni di benang lain (Worker dari Blob), dimulai saat berkas ini dimuat. pakai = fungsi dan angka yang dipakai isi(). Hasilnya diminta lewat ambil(f): langsung kalau sudah ada, kalau belum f dipanggil nanti.
  // Worker ditolak, galat, atau diam 20 detik: dihitung di sini dengan fungsi yang sama, jadi isinya selalu sama
  const latar = (pakai, isi) => {
    let h = null,
      w = null,
      u = '',
      jam = 0;
    const antre = [],
      tutup = () => {
        clearTimeout(jam);
        if (w) w.terminate();
        w = null;
        if (u) URL.revokeObjectURL(u);
        u = '';
      },
      beres = d => {
        if (h) return;
        h = d;
        tutup();
        for (const f of antre.splice(0)) f(h);
      },
      gagal = () => {
        tutup();
        if (antre.length) beres(isi());
      };
    try {
      u = URL.createObjectURL(
        new Blob(
          [
            ...Object.entries(pakai).map(
              ([n, v]) => `const ${n}=${typeof v === 'function' ? v : JSON.stringify(v)};\n`,
            ),
            `const h=(${isi})();postMessage(h,Object.values(h).filter(ArrayBuffer.isView).map(v=>v.buffer));`,
          ],
          { type: 'text/javascript' },
        ),
      );
      w = new Worker(u);
      w.onmessage = e => beres(e.data);
      w.onerror = e => {
        e.preventDefault();
        gagal();
      };
      w.onmessageerror = gagal;
      jam = setTimeout(gagal, 7000);
    } catch {
      tutup();
    }
    const ambil = f => {
      if (h) f(h);
      else if (w) antre.push(f);
      else (beres(isi()), f(h));
    };
    ambil.kini = () => h;
    return ambil;
  };
  const TEKS = new WeakMap();
  function bisingPetak(n, mx, mz, k) {
    // bising halus n x n yang bersambung, mx x mz gumpal
    const o = new Float32Array(n * n),
      g = new Float32Array(mx * mz);
    for (let i = 0; i < g.length; i++) g[i] = acak(i * 17 + k * 7001 + 3);
    for (let j = 0; j < n; j++) {
      const v = (j / n) * mz,
        b = v | 0,
        q = v - b,
        qq = q * q * (3 - 2 * q),
        b1 = (b + 1) % mz;
      for (let i = 0; i < n; i++) {
        const u = (i / n) * mx,
          a = u | 0,
          p = u - a,
          pp = p * p * (3 - 2 * p),
          a1 = (a + 1) % mx;
        o[j * n + i] = campur(
          campur(g[b * mx + a], g[b * mx + a1], pp),
          campur(g[b1 * mx + a], g[b1 * mx + a1], pp),
          qq,
        );
      }
    }
    return o;
  }
  // isi tiga tekstur (tanpa Babylon dan tanpa DOM, karena berjalan di Worker)
  function isiTekstur() {
    const b = x => jepit(x * 255 + 0.5, 0, 255) | 0;
    // 1. lajur: warna sepanjang rel (u -2,4..2,4; s 9,6 m = 16 bantalan). RGB warna rata-rata, A = tutupan bantalan
    const n = 512,
      N = 1024,
      L = new Uint8Array(n * N * 4),
      b1 = bisingPetak(1024, 9, 16, 1),
      b2 = bisingPetak(1024, 40, 64, 2),
      b3 = bisingPetak(1024, 120, 180, 3);
    for (let j = 0; j < N; j++) {
      const s = ((j + 0.5) / N) * ULANG,
        k = Math.floor(s / JARAK),
        ds = s - (k + 0.5) * JARAK,
        warna = 0.93 + acak(k + 40) * 0.13,
        kotor = acak(k + 90);
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n - 0.5) * 2 * LEBAR,
          a = Math.abs(u),
          q = j * 1024 + i * 2,
          x = b1[q],
          y = b2[q],
          z = b3[q],
          m = y * 0.5 + z * 0.5;
        let r = 0.59 + (x - 0.5) * 0.06 + (m - 0.5) * 0.07,
          g = 0.54 + (x - 0.5) * 0.058 + (m - 0.5) * 0.07,
          c = 0.49 + (x - 0.5) * 0.04 + (m - 0.5) * 0.065;
        const tepi = halus(1.15, 2.1, a);
        r += tepi * 0.06;
        g += tepi * 0.048;
        c += tepi * 0.032; // balas tepi berdebu tanah, lebih terang
        const oli = Math.exp(-(((u - 0.02) / 0.29) ** 2)) * (0.05 + 0.28 * x) * (0.7 + 0.6 * m),
          kar = Math.exp(-(((a - TR) / 0.15) ** 2)) * (0.2 + 0.18 * m);
        let e = Math.min(0.75, oli * 0.72);
        r = campur(r, 0.225, e);
        g = campur(g, 0.205, e);
        c = campur(c, 0.19, e);
        r = campur(r, 0.435, kar);
        g = campur(g, 0.355, kar);
        c = campur(c, 0.295, kar);
        const lb = 0.108 + (z - 0.5) * 0.012,
          ujung = 1.0 + (y - 0.5) * 0.03;
        let t =
          (1 - halus(lb - 0.008, lb + 0.008, Math.abs(ds))) * (1 - halus(ujung - 0.012, ujung + 0.012, a));
        t *=
          1 -
          halus(
            0.7,
            0.8,
            z * 0.6 +
              y * 0.5 -
              0.02 +
              halus(0.05, 0.11, Math.abs(ds)) * 0.1 +
              halus(0.85, 1, a) * 0.12 -
              kotor * -0.03,
          ); // sebagian tertutup batu
        let br = 0.775 * warna,
          bg = 0.735 * warna,
          bb = 0.675 * warna;
        const no = (m - 0.5) * 0.1;
        br += no;
        bg += no;
        bb += no;
        e = Math.min(0.7, oli * (0.3 + kotor * 0.42));
        br = campur(br, 0.27, e);
        bg = campur(bg, 0.248, e);
        bb = campur(bb, 0.228, e);
        e = kar * 0.75;
        br = campur(br, 0.47, e);
        bg = campur(bg, 0.385, e);
        bb = campur(bb, 0.32, e);
        const jp = Math.abs(Math.abs(a - TR) - 0.088) < 0.03 && Math.abs(ds) < 0.045 ? 0.55 : 0;
        br = campur(br, 0.33, jp);
        bg = campur(bg, 0.27, jp);
        bb = campur(bb, 0.235, jp);
        const rt =
            acak(k + 300) < 0.3
              ? Math.max(
                  0,
                  1 -
                    Math.abs(
                      ds - (acak(k + 310) - 0.5) * 0.12 - (z - 0.5) * 0.09 - u * (acak(k + 320) - 0.5) * 0.12,
                    ) /
                      0.01,
                ) *
                (acak(k + 330) < 0.5 ? +(u > -0.3) : +(u < 0.35)) *
                0.7
              : 0,
          lm = acak(k + 400) < 0.35 ? halus(0.45, 0.75, y * 0.6 + x * 0.5) * halus(0.25, 0.9, a) * 0.3 : 0;
        br = campur(campur(br, 0.34, lm), 0.2, rt);
        bg = campur(campur(bg, 0.36, lm), 0.18, rt);
        bb = campur(campur(bb, 0.22, lm), 0.16, rt);
        const o = (j * n + i) * 4;
        L[o] = b(campur(r, br, t));
        L[o + 1] = b(campur(g, bg, t));
        L[o + 2] = b(campur(c, bb, t));
        L[o + 3] = b(t);
      }
    }
    // 2. batu: tumpukan batu pecah bersegi, tiap batu = irisan bidang miring, yang teratas menang (1024 = 2,4 m, bersambung). RG normal, B terang, A tinggi
    const M = 1024,
      HT = new Float32Array(M * M).fill(-4),
      NX = new Float32Array(M * M),
      NY = new Float32Array(M * M),
      AL = new Float32Array(M * M).fill(0.55),
      D = new Uint8Array(M * M * 4),
      rb = dadu(31),
      pc = new Float32Array(8),
      ps = new Float32Array(8),
      pd = new Float32Array(8),
      pm = new Float32Array(8);
    const kabur = (H, r) => {
      const T1 = new Float32Array(M * M),
        T2 = new Float32Array(M * M),
        w = 2 * r + 1;
      for (let j = 0; j < M; j++) {
        let v = 0;
        for (let i = -r; i <= r; i++) v += H[j * M + (i & (M - 1))];
        for (let i = 0; i < M; i++) {
          T1[j * M + i] = v / w;
          v += H[j * M + ((i + r + 1) & (M - 1))] - H[j * M + ((i - r) & (M - 1))];
        }
      }
      for (let i = 0; i < M; i++) {
        let v = 0;
        for (let j = -r; j <= r; j++) v += T1[(j & (M - 1)) * M + i];
        for (let j = 0; j < M; j++) {
          T2[j * M + i] = v / w;
          v += T1[((j + r + 1) & (M - 1)) * M + i] - T1[((j - r) & (M - 1)) * M + i];
        }
      }
      return T2;
    };
    const qc = new Float32Array(3),
      qs = new Float32Array(3),
      qd = new Float32Array(3),
      qm = new Float32Array(3); // 2-3 bidang potong landai di sekeliling puncak: pecahan bersegi, bukan ubin datar
    for (let i = 0; i < 9000; i++) {
      const cx = rb() * M,
        cy = rb() * M,
        R = 6.5 + rb() * rb() * 11,
        k = 5 + ((rb() * 3) | 0),
        a0 = rb() * 6.283,
        tx = (rb() - 0.5) * 1.1,
        ty = (rb() - 0.5) * 1.1,
        h0 = R * (0.62 + rb() * 0.4),
        zb = rb() * R * 1.1 - R * 0.25,
        w = rb(),
        al = w < 0.1 ? 0.6 : w > 0.92 ? 1.28 : 0.82 + rb() * 0.34,
        R1 = Math.ceil(R * 1.35),
        X = cx | 0,
        Y = cy | 0,
        kp = 2 + ((rb() * 2) | 0),
        a1 = rb() * 6.283;
      for (let q = 0; q < k; q++) {
        const g = a0 + ((q + (rb() - 0.5) * 0.7) / k) * 6.283;
        pc[q] = Math.cos(g);
        ps[q] = Math.sin(g);
        pd[q] = R * (0.68 + rb() * 0.42);
        pm[q] = 1.1 + rb() * 2;
      }
      for (let q = 0; q < kp; q++) {
        const g = a1 + ((q + (rb() - 0.5) * 0.6) / kp) * 6.283;
        qc[q] = Math.cos(g);
        qs[q] = Math.sin(g);
        qm[q] = 0.45 + rb() * 0.7;
        qd[q] = h0 + qm[q] * R * (0.02 + rb() * 0.3);
      }
      for (let y = -R1; y <= R1; y++)
        for (let x = -R1; x <= R1; x++) {
          let h = h0 + tx * x + ty * y,
            gx = -tx,
            gy = -ty;
          for (let e = 0; e < kp; e++) {
            const v = qd[e] - qm[e] * (x * qc[e] + y * qs[e]);
            if (v < h) {
              h = v;
              gx = qm[e] * qc[e];
              gy = qm[e] * qs[e];
            }
          }
          for (let e = 0; e < k; e++) {
            const v = pm[e] * (pd[e] - x * pc[e] - y * ps[e]);
            if (v < h) {
              h = v;
              gx = pm[e] * pc[e];
              gy = pm[e] * ps[e];
              if (v < 0) break;
            }
          }
          if (h <= 0) continue;
          const o = ((Y + y) & (M - 1)) * M + ((X + x) & (M - 1)),
            z = zb + h;
          if (z <= HT[o]) continue;
          HT[o] = z;
          AL[o] = al;
          const l = 1 / Math.sqrt(1 + gx * gx + gy * gy);
          NX[o] = gx * l;
          NY[o] = gy * l;
        }
    }
    {
      const T2 = kabur(HT, 7),
        T1 = new Float32Array(M * M);
      let jm = 0;
      for (let o = 0; o < M * M; o++) {
        const ao = jepit(0.6 + (HT[o] - T2[o]) * 0.07, 0.05, 1);
        T1[o] = AL[o] * (0.4 + 0.6 * ao);
        jm += T1[o];
      }
      jm /= M * M;
      for (let o = 0; o < M * M; o++) {
        D[o * 4] = b(0.5 + NX[o] * 0.5);
        D[o * 4 + 1] = b(0.5 + NY[o] * 0.5);
        D[o * 4 + 2] = b((T1[o] / jm) * 0.5);
        D[o * 4 + 3] = b(jepit(0.5 + (HT[o] - T2[o]) * 0.045, 0, 1));
      }
    }
    // 3. tepi: tanah padat tebing (1024 = 4 m, bersambung; x sepanjang rel, y menuruni lereng). RG = kemiringan permukaan, B = terang / 2, A = bising bertingkat untuk tepi bergerigi
    // tinggi = alur air tegak yang berkelok dan terputus-putus, bongkah tanah, lalu gumpal dan batu kecil yang menyembul
    const E = new Uint8Array(M * M * 4),
      a1 = bisingPetak(M, 7, 7, 5),
      a2 = bisingPetak(M, 19, 19, 6),
      a3 = bisingPetak(M, 53, 53, 7),
      a4 = bisingPetak(M, 170, 170, 8),
      k1 = bisingPetak(M, 6, 9, 61),
      k2 = bisingPetak(M, 17, 24, 62),
      k3 = bisingPetak(M, 390, 390, 66),
      r1 = bisingPetak(M, 13, 3, 63),
      r2 = bisingPetak(M, 34, 6, 64),
      r3 = bisingPetak(M, 5, 4, 65),
      r = dadu(77);
    let z = 0;
    for (let j = 0; j < M; j++)
      for (let i = 0; i < M; i++) {
        const o = j * M + i,
          q = j * M + ((i + (((k1[o] - 0.5) * 110 + (k2[o] - 0.5) * 34) | 0)) & (M - 1)),
          e = Math.max(0, 1 - Math.abs(r1[q] - 0.5) * 7),
          f = Math.max(0, 1 - Math.abs(r2[q] - 0.5) * 6),
          m = halus(0.38, 0.66, r3[o]),
          bk = Math.abs(a2[o] - 0.5) * 2,
          bl = Math.abs(a3[o] - 0.5) * 2;
        HT[o] =
          -e * e * 13 * m -
          f * f * 5 * halus(0.35, 0.6, 1 - r3[o] * 0.6 - a1[o] * 0.4) +
          (1 - (1 - bk) ** 3) * 3 +
          bl * 3 +
          a4[o] * 4 +
          k3[o] * 2.4 +
          (z = r()) * 0.7 +
          a1[o] * 10;
        AL[o] =
          0.76 + 0.26 * (a2[o] * 0.5 + k2[o] * 0.5) + 0.12 * a4[o] + 0.1 * k3[o] + 0.1 * z - 0.1 * e * m;
      }
    for (let i = 0; i < 5200; i++) {
      const cx = (r() * M) | 0,
        cy = (r() * M) | 0,
        w = r(),
        R = 1.8 + r() ** 6 * 13,
        sx = 0.75 + r() * 0.6,
        n = Math.ceil(R * 1.4),
        al = w < 0.16 ? 1.38 : w < 0.3 ? 0.72 : 0.94 + r() * 0.18,
        ph = r() * 6.283,
        dasar = HT[cy * M + cx]; // seperenam batu pucat, sebagian gumpal gelap, sisanya tanah
      for (let y = -n; y <= n; y++)
        for (let x = -n; x <= n; x++) {
          if (x * x + y * y > n * n) continue;
          const t = Math.atan2(y, x),
            l =
              (Math.hypot(x * sx, y / sx) * Math.max(Math.cos(((t + ph) % 1.257) - 0.628), 0.8)) /
              (R * (1 + 0.18 * Math.sin(t * 2 + ph)));
          if (l >= 1) continue;
          const o = ((cy + y) & (M - 1)) * M + ((cx + x) & (M - 1)),
            h =
              dasar + R * (Math.min(0.42 + 0.16 * Math.cos(t - ph) * l, (1 - l) * 1.5) - 0.06) + k3[o] * 1.2;
          if (h > HT[o]) {
            HT[o] = h;
            AL[o] = al;
          }
        }
    }
    {
      const T = kabur(HT, 8);
      let jm = 0;
      for (let o = 0; o < M * M; o++) {
        T[o] = AL[o] * (0.45 + 0.55 * jepit(0.62 + (HT[o] - T[o]) * 0.075, 0.05, 1.2));
        jm += T[o];
      }
      jm /= M * M;
      for (let j = 0, o = 0; j < M; j++)
        for (let i = 0; i < M; i++, o++) {
          const gx = (HT[j * M + ((i + 1) & (M - 1))] - HT[j * M + ((i - 1) & (M - 1))]) * 0.5,
            gy = (HT[((j + 1) & (M - 1)) * M + i] - HT[((j - 1) & (M - 1)) * M + i]) * 0.5,
            l = 0.5 / Math.sqrt(1 + gx * gx + gy * gy);
          E[o * 4] = b(0.5 - gx * l);
          E[o * 4 + 1] = b(0.5 - gy * l);
          E[o * 4 + 2] = b((T[o] / jm) * 0.5);
          E[o * 4 + 3] = b(
            jepit((a1[o] * 0.34 + a2[o] * 0.3 + a3[o] * 0.22 + a4[o] * 0.14 - 0.5) * 1.5 + 0.5, 0, 1),
          );
        }
    }
    return { L, D, E };
  }
  function teksturRel(scene) {
    const eng = scene.getEngine();
    let T = TEKS.get(eng);
    if (T) {
      T.pakai++;
      return T;
    }
    // hasil Worker belum datang: tekstur dibuat kosong dan ditandai belum siap (bahan ikut menunggu), lalu diisi
    const kini = hitungan.kini(),
      susul = [],
      buat = (k, w, h, nama, an, wrapU = 1) => {
        const t = B.RawTexture.CreateRGBATexture(
          kini ? kini[k] : null,
          w,
          h,
          scene,
          true,
          false,
          B.Texture.TRILINEAR_SAMPLINGMODE,
        );
        t.name = nama;
        t.anisotropicFilteringLevel = an;
        t.wrapU = wrapU;
        t.wrapV = 1;
        if (!kini) {
          t.getInternalTexture().isReady = false;
          susul.push([t, k]);
        }
        return t;
      };
    T = {
      pakai: 1,
      lajur: buat('L', 512, 1024, 'rel-lajur', 16, 0),
      batu: buat('D', 1024, 1024, 'rel-batu', 8),
      tepi: buat('E', 1024, 1024, 'rel-tepi', 8),
      buang() {
        if (--T.pakai <= 0) {
          T.lajur.dispose();
          T.batu.dispose();
          T.tepi.dispose();
          TEKS.delete(eng);
        }
      },
    };
    TEKS.set(eng, T);
    if (!kini)
      hitungan(h => {
        if (T.pakai > 0) for (const [t, k] of susul) t.update(h[k]);
      });
    return T;
  }

  // ---------- shader ----------
  const BERSAMA = `precision highp float;precision highp int;
uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;uniform sampler2D lajur,batu,tepi;uniform vec4 uJ[4],uK[4];
const float TR=${TR.toFixed(4)};
float pita(float x,float a,float b,float w){return clamp((min(x+w*.5,b)-max(x-w*.5,a))/w,0.,1.);}
// bagian piksel yang tertutup badan rel kalau dilihat (atau disinari) dari arah berkemiringan k, h = tinggi kepala rel di atas titik ini. x = badan, y = kepala
vec2 lihatRel(float u,float k,float h,float w){vec2 o=vec2(0.);for(int i=0;i<2;i++){float r=i==0?-TR:TR,a=r-k*max(h-.2,0.),c=r-k*h;o.x=max(o.x,pita(u,min(a-.055,c-.034),max(a+.055,c+.034),w));o.y=max(o.y,pita(u,c-.034,c+.034,w));}return o;}
//UDARA
const vec3 SURYA=vec3(//SURYA);
vec3 sinar(vec3 N,float teduh){return vec3(.45,.465,.49)*(.84+.16*N.y)+vec3(.57,.545,.50)*max(dot(N,sunDir),0.)/max(sunDir.y,.25)*teduh;}
// pantulan balas pucat ke badan rel: sisi rel yang teduh tampak cokelat, bukan hitam (rekaman 0347_147)
const vec3 PANTUL=vec3(.30,.27,.235);
// kepala rel: baja digosok roda, memantulkan langit pucat, berkilat saat arah rel tegak lurus arah tengah mata-matahari
float dadu(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 kepala(vec3 V,vec3 F){vec3 H=normalize(V+sunDir);float t=dot(H,F),k=max(1.-t*t,0.),g=pow(k,220.),g2=pow(k,28.),f=pow(1.-clamp(V.y,0.,1.),4.);vec3 r=reflect(-V,vec3(0.,1.,0.));return mix(vec3(.47,.47,.47),PANTULREL,.30+.62*f)+SURYA*(g*.75*smoothstep(.45,.9,H.y)+g2*.14);}
// bayangan kereta di badan rel: k = (s belakang, s depan, kuat, 0)
float bayangKereta(vec4 k,float u,float s,float h,float ks){if(k.z<=0.)return 1.;float m=smoothstep(k.x-.9,k.x+.9,s)*(1.-smoothstep(k.y-.9,k.y+.9,s)),a=-ks*(h+.5),b=-ks*(h+3.7);
    float m1=smoothstep(min(a,b)-1.6,min(a,b)-1.2,u)*(1.-smoothstep(max(a,b)+1.2,max(a,b)+1.6,u)),m2=1.-smoothstep(.9,2.1,abs(u));return 1.-k.z*m*max(m1*.80,m2*.92);}
`;
  const UDARA =
    'vec3 udara(vec3 c,vec3 p){float d=distance(eye,p);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}'; // rumus KONTRAK; kalau tanah.js dimuat dipakai GLSL_UDARA miliknya (sama saat udaraArah 0)
  // kedalaman ditarik sedikit ke mata (0,9% jarak, hanya lereng dan tembok; bagian tengah tidak, supaya bayangan dan roda kereta tidak tertutup): di kejauhan jaring tanah lebih kasar, tanpa ini tanah menembus tepi badan rel. Letak di layar tidak berubah
  const TARIK =
    'vec4 tarik(vec3 p,float u){float k=smoothstep(2.4,4.,abs(u));vec4 a=viewProjection*vec4(p,1.);vec3 v=eye-p;float d=length(v);vec4 b=viewProjection*vec4(p+v*k*min(.009,3./max(d,1.)),1.);if(b.w>.2)a.z=b.z/b.w*a.w;return a;}\n';
  const VB = `precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec4 lokal,jenis;attribute vec2 arah;uniform mat4 viewProjection;uniform vec3 eye;varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
${TARIK}void main(){vP=position;vN=normal;vL=lokal;vC=jenis;vT=arah;
#ifdef BARU
    // rel dan bantalan tetap (dek jembatan, percabangan): dari jauh rel dijaga paling tipis satu titik layar dan bantalan melebar sampai rapat, supaya tidak berkedip. vC.z = bagian yang benar-benar tertutup
    if(jenis.x>2.5&&jenis.x<6.5){float d=distance(eye,position);if(jenis.x<3.5){float e=smoothstep(90.,210.,d);vP+=vec3(arah.y,0.,-arah.x)*jenis.z*e*.135;vC.z=e;}else if(jenis.x>4.5&&jenis.x<5.5)vC.z=0.;else{float k=max(d*.00050-.034,0.);vP+=vec3(arah.x,0.,arah.y)*jenis.z*k;vC.z=.034/(.034+k);}}
#endif
    gl_Position=tarik(vP,lokal.x);}`;
  // lokal = u, y, s, nomor jalur;  jenis = beton (0 bukan, 1 beton, 2 cat bufer), alpha, sejauh mana di lereng (0 bahu..1 kaki), tepi balas
  // Titik badan rel dibagi dua: balas (tengah) dan tanah tebing (samping). Masing-masing hanya mengambil teksturnya sendiri; keduanya bertemu di pita bergerigi yang sempit.
  // Semua ambil tekstur di dalam percabangan memakai textureGrad dan turunannya dihitung di awal, supaya percabangannya sungguhan (tidak diratakan penyusun shader)
  const FT = window.Bahan
    ? `precision highp sampler2DArray;uniform sampler2DArray bahanT;${Bahan.GLSL}
vec3 fotoBahan(vec2 q,vec2 x,vec2 y,float l){vec4 a=textureGrad(bahanT,vec3(q,l),x,y);return bhWarna(a)*(1.+.9*(a.a-.43));}
`
    : '';
  const FB =
    BERSAMA +
    FT +
    `varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
void main(){
    int j=int(vL.w+.5);vec3 V=eye-vP,K=vec3(vT.x,0.,vT.y),F=vec3(vT.y,0.,-vT.x);float d=length(V),u=vL.x,s=vL.z,h=-vL.y;V/=d;vec3 N=normalize(vN);
    float w=max(fwidth(u),.0015),ks=dot(sunDir,K)/max(sunDir.y,.2);vec2 uv=vec2(u,s),ux=dFdx(uv),uy=dFdy(uv);
    vec3 Ng=cross(dFdx(vP),dFdy(vP));float yx=dFdx(vL.y),yy=dFdy(vL.y);
    float gumpal=texture2D(tepi,uv*vec2(.031,.0137)).a,riak=texture2D(tepi,uv*.25).a,t83=texture2D(tepi,uv*.83).a,teduh=1.;vec3 c;
    float tb=bayangKereta(uK[j],u,s,h,ks)*caTeduhTanah(vP,d),bk=caBuka(vP);
    if(vC.x<.5){
        // batas balas: bergerigi menurut batu dan bising, di beberapa tempat batunya melorot jadi lidah ke lereng
        float au=abs(u),sg=u<0.?-1.:1.,tb0=vC.w+(riak-.5)*.50+(t83-.5)*.50+(gumpal-.5)*.3+.75*smoothstep(.56,.80,gumpal*.55+riak*.45),wb=0.;vec4 bt=vec4(.5);
        if(au<tb0+.36){bt=textureGrad(batu,uv/2.4,ux/2.4,uy/2.4);wb=1.-smoothstep(tb0-.10,tb0+.10,au+(.5-bt.a)*.46);}
        vec3 balas=vec3(0.),Nb=N,tanah=vec3(0.),Nt=N;
        if(wb>.004){
            vec4 lj=textureGrad(lajur,vec2(u/${(2 * LEBAR).toFixed(1)}+.5,s/${ULANG.toFixed(1)}),ux/vec2(${(2 * LEBAR).toFixed(1)},${ULANG.toFixed(1)}),uy/vec2(${(2 * LEBAR).toFixed(1)},${ULANG.toFixed(1)}));vec2 nb=(bt.rg-.5)*2.;
#ifdef BARU
            lj=mix(lj,vec4(.565,.515,.465,0.),clamp((vL.w-float(j))*4.,0.,1.));if(uJ[j].z>.5)lj.rgb=mix(lj.rgb,vec3(.43,.325,.25)*(.55+.9*bt.b)*(.75+.5*riak),lj.a*.85);      // percabangan: tanpa gambar bantalan, dan bantalan kayu
#endif
            balas=lj.rgb*mix(1.,mix(bt.b*2.,.30+1.5*bt.b,smoothstep(8.,40.,d)),1.-lj.a*.85);balas*=(.92+.16*gumpal)*vec3(.84,.82,.785);
#ifdef BARU
            if(uJ[j].y>.5){float g0=dot(balas,vec3(.3,.6,.1));balas=mix(balas,g0*(uJ[j].y<1.5?vec3(1.30,1.125,1.055):vec3(1.12,1.03,.985)),.85);}                                                     // batu berdebu: nisbah warna diukur dari rekaman
#endif

            if(d<11.){vec2 gs=vec2(ks,dot(sunDir,F)/max(sunDir.y,.2));float hs=textureGrad(batu,(uv+gs*.016)/2.4,ux/2.4,uy/2.4).a;balas*=1.-.42*smoothstep(.02,.22,hs-bt.a-.05)*(1.-lj.a)*smoothstep(11.,6.,d);}      // batu menaungi batu di sebelahnya, hanya di dekat mata
            float od=smoothstep(.46,.70,gumpal*.55+t83*.20+riak*.25+.06*sin(s*.11)),ol=exp(-u*u*9.)*od;balas=mix(balas,balas*vec3(.52,.49,.47),ol*.40);                                                               // oli: berkumpul di sebagian tempat, sisanya bersih
            balas=mix(balas,vec3(.47,.375,.275)*(.55+.9*bt.b),smoothstep(.75,-.05,tb0-au)*(.18+.26*riak)*(1.-.5*bt.a));                                                                                          // debu tanah mengendap di sela batu tepi
            Nb=normalize(N+(K*nb.x+F*nb.y)*mix(.72,1.05,smoothstep(14.,4.,d))*(1.-lj.a*.9));
        }
        if(wb<.996){
            // q = letak di muka lereng (m): x sepanjang rel, y menuruni lereng. .8 mendatar + .6 tegak: hampir tanpa melar dari datar sampai 60 derajat, dan sambung-menyambung di semua patahan jaring
            vec2 q=vec2(s+sg*13.7,.8*au+.6*h),qx=vec2(ux.y,.8*sg*ux.x-.6*yx),qy=vec2(uy.y,.8*sg*uy.x-.6*yy);float px=max(length(qx),length(qy)),jl=au-tb0,lr=vC.z,luar=smoothstep(.73,.30,vC.y),bawah=q.y-(.8*vC.w+.33);
            vec4 G=textureGrad(tepi,q*.0530+vec2(.0,.37),qx*.0530,qy*.0530);                                                                                                                                      // besar: alur dan bongkah semeter, tetap terbaca dari 120 m
            float l=G.a*.6*7.+gumpal*4.,li=floor(l),t=smoothstep(.42,.58,l-li);vec4 T=vec4(0.);                                                                                                                         // halus: dua letak acak supaya petak 4 m tidak terlihat berulang
            if(t<1.)T=textureGrad(tepi,q*.25+sin(vec2(3.,7.)*li)*.5,qx*.25,qy*.25)*(1.-t);if(t>0.)T+=textureGrad(tepi,q*.25+sin(vec2(3.,7.)*(li+1.))*.5,qx*.25,qy*.25)*t;
            vec2 kh=vec2(1.15,.33);float st=textureGrad(tepi,vec2(q.x+q.y*.10,q.y)*kh+gumpal*.3,qx*kh,qy*kh).a;                                                                                                          // helai: bising yang ditarik menuruni lereng
            // rumput menjuntai dari bibir atas, menyela di lereng, dan menutup kaki yang menyatu dengan lahan
            st=clamp((st-.5)*1.7+.5,0.,1.);float g=(G.a-.5)*1.0+(gumpal-.5)*.9+(st-.5)*.40+(T.a-.5)*.75+.50*(1.-smoothstep(.0,.35+.9*riak,bawah))*smoothstep(-.02,.30,jl)+luar*.50+.10+.09*smoothstep(20.,80.,d),wr=.17+px*.9,hj=smoothstep(.22,.62,gumpal*.45+G.a*.2+riak*.35+(st-.5)*.35);vec3 daun=vec3(1.);
            ${FT ? `if(d<45.&&g>-.45){vec2 e=vec2(.50,.36);vec4 f=textureGrad(bahanT,vec3(q*e,hj>.5?${Bahan.L.rumput}.:${Bahan.L.jerami}.),qx*e,qy*e);float kf=smoothstep(45.,22.,d);g+=(f.a-.43)*1.25*kf;daun=mix(daun,mix(vec3(1.),bhWarna(f),.7)*(1.+.8*(f.a-.43)),kf*min(1.,abs(hj-.5)*8.));}` : ''}float rp=smoothstep(-wr,wr,g);
            vec2 n2=(T.rg-.5)*2.*1.0+(G.rg-.5)*2.*mix(.55,.95,smoothstep(15.,60.,d));
            tanah=mix(mix(vec3(.455,.35,.26),vec3(.545,.435,.33),smoothstep(.35,.65,G.a)),vec3(.635,.53,.405),smoothstep(.50,.78,gumpal*.45+t83*.25+riak*.3)*.75);
            tanah*=.80+.40*smoothstep(.30,.68,gumpal*.7+G.a*.3);tanah*=mix(1.,T.b*2.,.62)*mix(1.,G.b*2.,.45);float kaki=smoothstep(.45,1.,lr)*(1.-luar);tanah*=1.-.24*kaki;tanah*=1.-.28*exp(-jl*jl*30.)*step(0.,jl);
            // gumpal dan batu yang jatuh, makin rapat ke kaki lereng
            if(d<70.&&kaki+luar>.05&&rp<.99){vec4 bq=textureGrad(batu,q*.36,qx*.36,qy*.36);float am=.98-.42*kaki*smoothstep(.30,.62,riak*.6+G.a*.4)-.20*luar,bm=smoothstep(am,am+.05+px*2.,bq.a)*smoothstep(70.,45.,d);tanah=mix(tanah*(1.-.25*smoothstep(am-.16,am,bq.a)*(1.-bm)*smoothstep(70.,45.,d)),mix(vec3(.53,.41,.30),vec3(.50,.44,.36),step(.62,T.a))*(.55+.8*bq.b),bm*.7);n2=mix(n2,(bq.rg-.5)*2.,bm);}
            if(d<75.&&jl>.1){vec2 k0=floor(uv/vec2(.7,.8)),q0=fract(uv/vec2(.7,.8))-.5;float a0=dadu(k0+31.);if(a0<.003){float a1=dadu(k0+7.),a2=a1*6.283,ca=cos(a2),sa=sin(a2);q0=mat2(ca,-sa,sa,ca)*(q0-(vec2(a1,fract(a1*17.))-.5)*.4);vec2 q1=abs(q0)*vec2(.7,.8)/vec2(.05+.07*fract(a1*7.),.035+.05*fract(a1*13.));float f0=max(q1.x,q1.y)+(t83-.5)*.9,w0=w*14.+.08;vec3 sp=a1<.45?vec3(.80,.79,.76):a1<.6?vec3(.36,.47,.60):a1<.72?vec3(.60,.27,.21):vec3(.42,.38,.33);tanah=mix(tanah,sp*(.82+.3*riak),.5*(1.-smoothstep(1.-w0,1.+w0,f0))*min(1.,.25/w0));}}          // sampah kecil: plastik, bungkus, pecahan
            tanah*=1.-.30*smoothstep(-.22,-.02,g)*(1.-rp);Nt=normalize(N+(F*n2.x+(K*sg*N.y-vec3(0.,.6,0.))*n2.y)*.85);                                                                                           // rumput menaungi tanah di tepinya
            if(rp>.004){vec3 r=daun*mix(vec3(.43,.40,.245),vec3(.315,.355,.175),hj)*(.76+.48*st)*(.80+.24*smoothstep(-.1,.45,g))*(.84+.32*T.b);r=mix(tanah*vec3(.92,1.02,.78),r,(.45+.55*smoothstep(-.05,.40,g))*(.55+.45*hj));
                tanah=mix(tanah,r,rp);Nt=normalize(mix(Nt,normalize(N+vec3(0.,.5,0.)+F*(st-.5)*.8),rp));}
        }
        c=mix(tanah,balas,wb);N=normalize(mix(Nt,Nb,wb));
        vec2 by=au<4.?lihatRel(u,ks,h,w+.012):vec2(0.);teduh=1.-by.x*.74*step(h,1.2);
        c=caFoto(c,FOTO_TANAH,N,teduh*tb,bk);                                                                                                // cahaya matahari, langit, dan pantulan yang sama dengan tanah di sebelahnya
        float jauh=uJ[j].x,kuat=smoothstep(jauh-16.,jauh-8.,d)*step(-.05,V.y);
        if(kuat>0.&&u*u<16.){vec2 r=lihatRel(u,dot(V,K)/max(V.y,.004),h,w)*kuat;c=mix(c,vec3(.43,.33,.27)*(sinar(K*(dot(V,K)<0.?-1.:1.),tb)+PANTUL)*mix(1.,tb,.2),r.x);c=mix(c,kepala(V,F)*mix(1.,tb,.7),r.y);}
    }
#ifdef BARU
    else if(vC.x>2.5&&vC.x<6.5){
        if(dot(N,V)<0.)N=-N;bool dt=N.y>.6;float au=abs(u),rn=fract(vC.w),n=0.;vec2 by=lihatRel(u,ks,h,w+.012);teduh=1.-by.x*.74;
        if(vC.x<3.5){                                                                                                 // bantalan kayu: muka atas pudar berdebu, muka samping cokelat merah gelap
            bool uj=abs(dot(N,K))>.7;vec2 q=uj?vec2(vL.y,s)*vec2(3.,3.):vec2(u*.42+rn*7.,(dt?s:vL.y)*4.6+rn*3.),qx=uj?vec2(yx,ux.y)*3.:vec2(ux.x*.42,(dt?ux.y:yx)*4.6),qy=uj?vec2(yy,uy.y)*3.:vec2(uy.x*.42,(dt?uy.y:yy)*4.6);
            n=textureGrad(tepi,q,qx,qy).a;float n2=textureGrad(tepi,q*vec2(2.1,2.7)+.4,qx*vec2(2.1,2.7),qy*vec2(2.1,2.7)).a;bool tua=vC.w>1.;
            vec3 at=tua?mix(vec3(.46,.385,.335),vec3(.35,.265,.22),rn):mix(mix(vec3(.70,.615,.535),vec3(.60,.50,.42),rn),mix(vec3(.615,.42,.295),vec3(.52,.33,.225),rn),smoothstep(.30,.72,au+(n-.5)*.3)),sp=tua?mix(vec3(.27,.175,.14),vec3(.20,.14,.12),rn):mix(vec3(.43,.215,.14),vec3(.34,.165,.11),rn);
            c=dt?at:sp;c*=.62+.52*n+.30*n2;c*=1.-.38*(1.-smoothstep(.0,.055,abs(n2-.42)+max(length(qx),length(qy))*.8))*step(d,35.);                                                                             // urat dan retak searah kayu
            c=mix(c,vec3(.27,.17,.13),exp(-pow((au-TR)/.14,2.))*.62*(.6+.6*n));c=mix(c,c*vec3(.50,.45,.42),exp(-u*u*9.)*smoothstep(.35,.65,rn*.6+n*.4)*.45);
            if(!dt)c*=mix(.50,1.,smoothstep(-.40,-.18,vL.y));if(N.y<-.5)c*=.55;c*=1.-.40*vC.z;
        }else if(vC.x<4.5){float t=smoothstep(.55,.85,N.y);n=textureGrad(tepi,vec2(h*2.+u,s*.6),vec2(ux.x-yx*2.,ux.y*.6),vec2(uy.x-yy*2.,uy.y*.6)).a;vec3 kr=mix(vec3(.31,.215,.165),vec3(.52,.37,.265),smoothstep(.25,.75,n))*mix(.58,1.,smoothstep(.165,.02,h));
            c=mix(kr*(sinar(N,tb)+PANTUL*(1.-max(N.y,0.)))*mix(1.,tb,.2),mix(kepala(V,F),vec3(.45,.40,.36),smoothstep(.019,.027,abs(au-TR)*vC.z)*.75)*mix(1.,tb,.7),t);c=mix(vec3(.36,.29,.25)*mix(.6,1.,tb),c,vC.z);
        }else if(vC.x<5.5){n=textureGrad(tepi,vec2(u,s)*.9,ux*.9,uy*.9).a;float n2=textureGrad(batu,uv/1.4,ux/1.4,uy/1.4).b;c=mix(vec3(.66,.58,.525),vec3(.57,.50,.45),rn)*(.70+.30*n+.25*n2);if(vC.w>1.)c=vec3(.15,.145,.14)*(.7+.6*n);c=mix(c,vec3(.33,.25,.20),exp(-pow((au-TR)/.13,2.))*.4);if(!dt)c*=.7;
        }else{n=textureGrad(tepi,vec2(u*2.,s*.8),ux*vec2(2.,.8),uy*vec2(2.,.8)).a;c=mix(vec3(.31,.205,.165),vec3(.49,.37,.31),dt?.35+.65*n:.35*n)*(dt?1.:.75);c=mix(vec3(.36,.29,.25),c,vC.z);}
        if(vC.x<3.5||vC.x>4.5)c=caFoto(c,FOTO_TANAH,N,teduh*tb,bk);
    }
#endif
    else{
        N=normalize(Ng);if(dot(N,V)<0.)N=-N;                                                                          // beton: bidang datar apa adanya
        bool dt=abs(N.y)>.6;vec2 q=dt?uv:vec2(s,vL.y),qx=dt?ux:vec2(ux.y,yx),qy=dt?uy:vec2(uy.y,yy);float n1=textureGrad(tepi,q*.21,qx*.21,qy*.21).a,n2=textureGrad(tepi,vec2(s*.083,vL.y*.02+.3),vec2(ux.y*.083,yx*.02),vec2(uy.y*.083,yy*.02)).a;c=vec3(.615,.60,.555)*(.84+.22*n1)*(.86+.22*n2);
        float lumut=smoothstep(.45,.8,n2*.6+n1*.4+vC.z*.35);c=mix(c,vec3(.31,.34,.21),lumut*.28*(1.-.55*max(N.y,0.)));c*=1.-.14*smoothstep(.50,.72,n2)*(1.-N.y)-.14*smoothstep(-.35,-1.1,vL.y)*(1.-N.y);
        float rk=abs(n1-.47)/max(max(length(qx),length(qy))*.9,.004),ka=smoothstep(.50,.62,n2*.7+n1*.3);c*=1.-.30*(1.-smoothstep(.5,2.2,rk))*ka*step(d,45.);c=mix(c,vec3(.54,.50,.43),smoothstep(.66,.74,n1)*.3);                       // retak, plester lepas
        c*=1.-.30*smoothstep(.02,.0,abs(fract(s/4.8)-.5)*4.8)*step(d,60.);
        ${FT ? `float kb=smoothstep(65.,25.,d);if(kb>0.)c*=mix(vec3(1.),fotoBahan(q*.38,qx*.38,qy*.38,${Bahan.L.beton}.),kb);` : ''}
#ifdef BARU
        if(vC.x>6.5){float kt=1.-smoothstep(.60,.80,n1*.55+n2*.45+(1.-smoothstep(-.9,-.10,vL.y))*.14);c=mix(c*vec3(1.02,1.,.98),vec3(.97,.94,.90)*(.88+.22*n1),kt*.96);}                                              // cat putih yang mengelupas
#endif
        if(vC.x>1.5&&vC.x<2.5)c=mix(c,fract(vC.z*3.)<.5?vec3(.52,.21,.17):vec3(.70,.68,.64),.85);c=caFoto(c,FOTO_TANAH,N,tb,bk);
    }
    float a=vC.y>=.995?1.:smoothstep(.40,.54,vC.y+((riak-.5)*.55+(t83-.5)*.45+(gumpal-.5)*.9)*1.5*(1.-vC.y)*step(.005,vC.y));if(a<.01)discard;
#ifdef BARU
    c*=1.-clamp(vC.y-1.,0.,1.);                                                                                       // makin gelap di belakang mulut terowongan
#endif
    gl_FragColor=vec4(udara(c,vP),a);
}`;
  // Jaring dekat: position = (u, y, geser searah jalur) dari pusat benda; data = (pusat benda dalam jendela, lebar jendela, jarak hilang, slot + 2*jenis), jenis 0 bantalan, 1 rel, 2 penambat, 3 rumput, 4 rel kasar jarak jauh (45 sampai 170 m, hanya saat dilihat hampir mendatar: di situ siluet rel tidak bisa digambar di badan)
  const VD = `#define TREL ${TR.toFixed(4)}
precision highp float;precision highp int;precision highp sampler2D;attribute vec3 position;attribute vec3 normal;attribute vec4 data;attribute vec2 sifat;uniform mat4 viewProjection;uniform vec3 eye;uniform sampler2D letak;uniform vec4 slot[2],uK[4];uniform float waktu;
varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
${TARIK}vec4 baca(float x,int b){float i=floor(x);return mix(texelFetch(letak,ivec2(int(i),b),0),texelFetch(letak,ivec2(int(i)+1,b),0),x-i);}
void main(){
    int jn=int(data.w+.5),sl=jn-(jn/2)*2;jn/=2;bool jauh=jn==4;if(jauh)jn=1;vec4 S=slot[sl];float s=data.x+data.y*floor((S.y-data.x)/data.y+.5),x=clamp(s+S.w,0.,S.z);int b=int(S.x+.5)*4;                                   // S = nomor jalur, s mata, panjang tabel, geser tabel
#ifdef BARU
    bool kayu=false;if(jn==2){float W=data.y*.8,p0=data.x*.8,s2=p0+W*floor((S.y-p0)/W+.5),x2=clamp(s2+S.w,0.,S.z);if(baca(x2,b+3).w>.5){s=s2;x=x2;kayu=true;}}                                                      // dek jembatan: penambat mengikuti jarak bantalan kayu 0,48 m
#endif
    vec4 P=baca(x,b),Q=baca(x,b+1);vec2 t=normalize(Q.xy);vec3 K=vec3(t.x,0.,t.y),F=vec3(t.y,0.,-t.x),U=vec3(0.,1.,0.);float cm=cos(P.w),sm=sin(P.w);vec3 K2=K*cm+U*sm,U2=U*cm-K*sm;
    float d=distance(eye,P.xyz),pudar=1.-smoothstep(data.z*.74,data.z*.97,d);if(jauh)pudar*=step(45.,d)*(1.-smoothstep(.045,.085,(eye.y-P.y)/d));float ada=baca(x,b+2).w;
#ifdef BARU
    if(kayu)ada=1.;
#endif
    if(ada<.5)pudar=0.;vec3 q=position;
#ifdef BARU
    if(kayu){float r=q.x<0.?-TREL:TREL;q=vec3(r+(q.x-r)*1.25,-.17+(q.y+.17)*1.9,q.z*1.5);}
#endif
    if(jauh)q.y=mix(-.24,q.y,pudar);float u=q.x;if(jn==1){s+=q.z;q.z=0.;x=clamp(s+S.w,0.,S.z);P=baca(x,b);t=normalize(baca(x,b+1).xy);K=vec3(t.x,0.,t.y);F=vec3(t.y,0.,-t.x);K2=K*cm+U*sm;U2=U*cm-K*sm;}
    if(jn==3){float sg=sifat.x<0.?-1.:1.,f=abs(sifat.x)-1.,uk=sg<0.?Q.z:Q.w,ub=mix(2.16,max(uk-.05,2.2),f),e=clamp((ub-2.62)/max(uk-2.62,.05),0.,1.)*2.;vec3 R=baca(x,sg<0.?b+2:b+3).xyz;float yb=(e<1.?mix(R.x,R.y,e):mix(R.y,R.z,e-1.))-.02;float kr=0.;for(int i=0;i<4;i++)if(uK[i].z>0.&&abs(float(i)-S.x)<.5)kr=smoothstep(uK[i].x-7.,uK[i].x+1.,s)*(1.-smoothstep(uK[i].y-1.,uK[i].y+5.,s));float g=(sin(waktu*1.7+s*1.3+f*9.)*.05+kr*sg*(.42+.22*sin(waktu*23.+s*2.1+f*13.)))*q.y;vP=P.xyz+K*(sg*ub+q.x+g)+U*(yb+q.y*pudar)+F*q.z;if(pudar<=0.||uk<=0.)vP=P.xyz-U*3.;vN=normalize(U*.8+K*normal.x*.5+F*normal.z*.5);u=sg*ub;q.y=yb;}
    else{if(jn==0)q.y=q.y<-.21?q.y:mix(-.212,q.y,pudar);if(jn==2)q.y=mix(-.19,q.y,pudar);if(jn==5)q.y=mix(q.y-.06,q.y,pudar);vP=P.xyz+K2*q.x+U2*q.y+F*q.z;if(pudar<=0.)vP=P.xyz-U*3.;vN=K2*normal.x+U2*normal.y+F*normal.z;}
    vL=vec4(u,q.y,s+q.z,S.x);vC=vec4(float(jn),sifat.y,position.y,position.x);
#ifdef BARU
    vC.w=clamp(ada*2.-1.,0.,1.);if(kayu)vC.y=2.02+sifat.y*.95;
#endif
    vT=t;gl_Position=tarik(vP,jn==3?3.:0.);
}`;
  const FD =
    BERSAMA +
    `varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
void main(){
    int j=int(vL.w+.5);vec3 V=eye-vP,K=vec3(vT.x,0.,vT.y),F=vec3(vT.y,0.,-vT.x),N=normalize(vN);float d=length(V),u=vL.x,s=vL.z,h=-vL.y,ks=dot(sunDir,K)/max(sunDir.y,.2);V/=d;vec3 c;float tb=bayangKereta(uK[j],u,s,h,ks)*caTeduhTanah(vP,d);
    if(vC.x<.5){
        vec4 lj=texture2D(lajur,vec2(u/${(2 * LEBAR).toFixed(1)}+.5,s/${ULANG.toFixed(1)}));float n=texture2D(tepi,vec2(u,s)*.9).a,n2=texture2D(batu,vec2(u,s)*1.7).b;c=mix(vec3(.715,.68,.625),lj.rgb,.35+.65*lj.a)*(.74+.16*n+.12*n2);
#ifdef BARU
        if(uJ[j].z>.5)c=mix(vec3(.46,.35,.27),vec3(.36,.26,.20),n)*(.62+.35*n+.2*n2);else if(uJ[j].y>.5)c=mix(c,(uJ[j].y<1.5?vec3(.80,.70,.635):vec3(.74,.68,.64))*(.70+.42*n2),.62);
#endif
        float id=floor(s/.6),a0=fract(sin(id*12.9898)*43758.5453),a1=fract(a0*57.31),ds=s-(id+.5)*.6;c=mix(c,vec3(.33,.36,.21)*(.7+.6*n2),step(a0,.26)*smoothstep(.42,.74,n*.7+n2*.25+abs(u)*.14)*.55);
        if(a1<.34){float w=max(fwidth(ds),.002),g=abs(ds-(a0-.4)*.10-(n-.5)*.10-u*(a1-.17)*.35)/w;c*=1.-.62*(1.-smoothstep(.6,1.6+.004/w,g))*step(.45,N.y)*min(1.,.012/w)*step(a0-.35,u*(a1<.17?1.:-1.)+.35);}                   // retak rambut melintang di sebagian bantalan
        c=mix(c,c*vec3(.42,.38,.36),exp(-u*u*10.)*smoothstep(.40,.68,n*.45+fract(a0*7.7)*.55)*.8);c*=mix(1.,.74,smoothstep(.5,.05,N.y))*(1.-.25*smoothstep(.012,.0,h<.2?.2-h:0.)*step(N.y,.6));vec2 by=lihatRel(u,ks,h,.02);float ao=1.-.35*smoothstep(.13,.05,abs(abs(u)-TR));N=normalize(N+(K*(n-.5)+F*(n2-.45))*.18);c*=ao*sinar(N,(1.-by.x*.76)*tb)*mix(1.,tb,.2);
    }else if(vC.x<1.5){if(dot(N,V)<0.)discard;
        float t=smoothstep(.55,.85,N.y)*step(-.01,-h+.0035),n=texture2D(tepi,vec2(h*2.+u,s*.6)).a,ao=mix(.58,1.,smoothstep(.165,.02,h));vec3 karat=mix(vec3(.31,.215,.165),vec3(.52,.37,.265),smoothstep(.25,.75,n))*ao;karat=mix(karat,vec3(.43,.38,.34),smoothstep(.030,.008,h)*.6);
        float gs=abs(abs(u)-TR);c=mix(karat*(sinar(N,tb)+PANTUL*(1.-max(N.y,0.)))*mix(1.,tb,.2),mix(kepala(V,F),vec3(.45,.40,.36),smoothstep(.019,.027,gs)*.75)*mix(1.,tb,.7),t);
    }else if(vC.x<2.5){c=vec3(.40,.34,.29)*(.8+.35*vC.y);
#ifdef BARU
        if(vC.y>1.5)c=mix(vec3(.21,.135,.105),vec3(.36,.225,.165),fract(vC.y));
#endif
        c=c*sinar(N,tb*.9)*mix(1.,tb,.2);}
    else if(vC.x>4.5){float n=texture2D(tepi,vec2(u*1.3+s,vC.y*7.+h)*1.9).a;c=mix(vec3(.50,.425,.34),vec3(.74,.65,.53),vC.y*vC.y)*(.80+.40*n);c=mix(c,vec3(.36,.26,.20),step(.86,fract(vC.y*17.))*.5);c=mix(c,c*vec3(.45,.41,.38),exp(-u*u*9.)*.6);if(dot(N,V)<0.)N=-N;vec2 by=lihatRel(u,ks,h,.02);c*=(vec3(.60,.59,.57)*(.90+.10*N.y)+vec3(.62,.56,.47)*max(dot(N,sunDir),0.)/max(sunDir.y,.3)*(1.-by.x*.76)*tb)*mix(1.,tb,.2);}
    else{float t=vC.y;c=t<.30?vec3(.66,.56,.36):t<.48?vec3(.50,.40,.25):t<.75?vec3(.42,.46,.19):vec3(.29,.40,.13);c=mix(c*vec3(.62,.66,.60),c*1.08+vec3(.05,.045,.0),smoothstep(0.,.26,vC.z))*(.82+.36*fract(t*37.));c*=sinar(normalize(vec3(N.x,1.2,N.z)),tb)*mix(1.,tb,.2);c+=c*vec3(1.1,1.,.45)*pow(max(dot(-V,sunDir),0.),4.)*tb*.7;}
#ifdef BARU
    if(vC.x>4.5&&uJ[j].y>.5)c*=vec3(.99,.955,1.04);c*=vC.w;
#endif
    gl_FragColor=vec4(udara(c,vP),1.);
}`;

  // ---------- badan rel ----------
  class Jaring {
    // penampung titik sementara saat membangun
    constructor() {
      this.p = [];
      this.n = [];
      this.l = [];
      this.j = [];
      this.a = [];
      this.i = [];
      this.k = 0;
    }
    titik(x, y, z, nx, ny, nz, u, yl, s, jl, bt, al, lr, tb, c, sn) {
      this.p.push(x, y, z);
      this.n.push(nx, ny, nz);
      this.l.push(u, yl, s, jl);
      this.j.push(bt, al, lr, tb);
      this.a.push(c, sn);
      return this.k++;
    }
    segi(a, b, c, d) {
      this.i.push(a, b, c, a, c, d);
    }
  }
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
                        (b.jenis === 'jembatan' || b.jenis === 'terowongan') &&
                        m > b.s0 - 25 &&
                        m < b.s1 + 25,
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
        if (
          sawah &&
          !sawah(q.x + q.c * u, q.z + q.sn * u) &&
          !sawah(q.x + q.c * u * 1.4, q.z + q.sn * u * 1.4)
        )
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
          y1 = pot
            ? yc
            : Math.max(Tu(u1), (Tu(ut) + Tu(u1)) / 2, Tu((ut + u1) / 2), Tu((u1 + u2) / 2)) + 0.05,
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
  const hitungan = latar(
    {
      PI,
      SEPUR,
      KEPALA,
      TR,
      JARAK,
      ULANG,
      YBANTAL,
      YBALAS,
      LEBAR,
      jepit,
      campur,
      halus,
      acak,
      dadu,
      bisingPetak,
      isiTekstur,
      jaringDekat,
    },
    () => ({ ...isiTekstur(), ...jaringDekat() }),
  );

  // opsi: tinggi(x,z), cahaya dan kabut, ujung = kalau diisi, tiap ujung di dalam peta diberi bufer; per jalur [awal, akhir] (false = tanpa) atau 'awal'|'akhir'|'dua'. Ujung yang sudah di luar peta tidak pernah diberi bufer,
  //       tembok = 'otomatis' (sisi dalam lengkungan, di situ sawah besarnya; jalur lurus tanpa tembok; kalau sawah diisi: sisi rendah yang bersawah) | 'rendah' | 'kiri' | 'kanan' | 'dua' | fungsi(s,sisi), sawah(x,z) = kalau diisi tembok hanya di samping sawah, terus = panjang terusan (m), layang = beda tinggi mulai jadi jembatan (m)
  function bangun(scene, Js, o = {}) {
    const eng = scene.getEngine(),
      t0 = performance.now(),
      {
        sunDir = [0.408, 0.809, -0.423],
        kabut = [0.78, 0.81, 0.84],
        haze = 0.00085,
        fogD = 0.0001,
        fogK = 0.03,
        ujung = [],
      } = o,
      tinggi =
        o.tinggi ||
        ((x, z) => {
          for (const J of Js) {
            J.cari(x, z);
            if (J._d < 60) {
              return J.isi(J._s, [0, 0, 0])[1] - 2;
            }
          }
          return 0;
        });
    if (Js.length > 4) throw new Error('Rel.bangun paling banyak 4 jalur');
    const ada = [];
    Js.forEach(J => {
      if (J) ada.push(J);
    });
    const nJ = ada.length;
    if (!nJ)
      return {
        mesh: null,
        dekat: null,
        bahan: [],
        jalur: [],
        data: [],
        atur() {},
        segitiga: () => 0,
        segitigaPenuh: () => 0,
        perbarui() {},
        tertutup: () => false,
        buang() {},
      };
    const UJ = ada.map((_, i) => {
        const e = ujung[i];
        return e === 'dua' || e === true
          ? [1, 1]
          : e === 'awal'
            ? [1, 0]
            : e === 'akhir'
              ? [0, 1]
              : Array.isArray(e)
                ? [+(e[0] !== false), +(e[1] !== false)]
                : [0, 0];
      }),
      BARU = ada.some(J => J.baru),
      cab = BARU ? cariCabang(ada) : [],
      tetangga = o.tetangga || [];
    if (BARU)
      ada.forEach((J, i) => {
        const b = J.buntu;
        if (b) UJ[i] = [+(b === 'awal' || b === 'dua'), +(b === 'akhir' || b === 'dua')];
        else if (J.baru) UJ[i] = [0, 0];
        for (const c of cab) if (c.B === i) UJ[i][c.e] = 0;
      });
    const ud = (typeof Tanah !== 'undefined' && Tanah.GLSL_UDARA) || UDARA,
      SK = window.Suasana,
      pas = f =>
        (BARU ? '#define BARU\n' : '') +
        f
          .replace('//SURYA', () =>
            (SK ? SK.matahari : [0.88, 0.787, 0.707]).map(v => Math.min(v, 1.25).toFixed(3)).join(','),
          )
          .replace(
            'PANTULREL',
            /pantulLangit/.test(ud) ? 'min(pantulLangit(r,.15)*1.02,vec3(1.))' : 'vec3(.84,.85,.86)',
          )
          .replace(
            '//UDARA',
            () =>
              ud +
              (window.Cahaya
                ? Cahaya.GLSL_INTI
                : '\n#define FOTO_TANAH vec3(1.)\nfloat caTeduhTanah(vec3 p,float j){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caFoto(vec3 w,vec3 L,vec3 n,float t,float l){return w*(vec3(.44)+.58*t*max(n.y,0.));}\n'),
          ),
      v3 = v => (v.length ? [v[0], v[1], v[2]] : [v.x ?? v.r, v.y ?? v.g, v.z ?? v.b]),
      TX = teksturRel(scene),
      G = new Jaring(),
      data = ada.map((J, i) => badan(G, J, i, ada, { ...o, tinggi }, UJ[i], cab, [...ada, ...tetangga]));
    // tabel letak tiap 1 m untuk shader: 4 baris per jalur = (x,y,z,miring), (cos,sin,u kaki kiri,u kaki kanan), lalu sisi kiri dan kanan (y bahu, y tengah lereng, y kaki, 1 kalau ada badan)
    const pad = 80,
      lt = ada.map(J => Math.ceil(J.panjang) + 2 * pad + 2),
      wt = Math.max(...lt),
      TB = new Float32Array(wt * 4 * nJ * 4),
      q = [0, 0, 0];
    ada.forEach((J, j) => {
      const D = data[j];
      let r = 0;
      for (let i = 0; i < wt; i++) {
        const s = i - pad,
          y = J.arah(s),
          c = Math.cos(y),
          sn = Math.sin(y),
          a = (j * 4 * wt + i) * 4,
          b = a + wt * 4;
        J.isi(s, q);
        TB.set([q[0], q[1], q[2], s < 0 || s > J.panjang ? 0 : J.miring(s)], a);
        while (r < D.s.length - 2 && D.s[r + 1] < s) r++;
        const lay = D.jembatan[r],
          kk = [0, 1].map(k =>
            lay || D.batas[k][r] < 9 || (UJ[j][0] && s < 0) || (UJ[j][1] && s > J.panjang)
              ? 0
              : campur(D.kaki[k][r], D.kaki[k][r + 1], jepit((s - D.s[r]) / (D.s[r + 1] - D.s[r]), 0, 1)),
          );
        TB.set([c, sn, kk[0], kk[1]], b);
        const f = jepit((s - D.s[r]) / (D.s[r + 1] - D.s[r]), 0, 1);
        for (let k = 0; k < 2; k++)
          for (let v = 0; v < 3; v++)
            TB[b + (k + 1) * wt * 4 + v] = campur(D.sisi[k][r * 3 + v], D.sisi[k][r * 3 + 3 + v], f);
        const ada1 = s >= D.s[0] && s <= D.s[D.s.length - 1] ? 1 : 0;
        TB[b + wt * 4 + 3] = TB[b + wt * 8 + 3] = ada1;
        if (BARU) {
          const d = J.dalam(s),
            jb = (J.bagian || []).find(e => e.jenis === 'jembatan' && s >= e.s0 && s <= e.s1),
            ky = jb && jb.dek !== 'balas',
            zn = cab.some(
              c => (c.A === j && s >= c.zA[0] && s <= c.zA[1]) || (c.B === j && s >= c.zB[0] && s <= c.zB[1]),
            );
          TB[b + wt * 8 + 3] = ky ? 1 : 0;
          TB[b + wt * 4 + 3] = ky || zn || d > 12 ? 0 : ada1 * (1 - 0.5 * halus(0.5, 11, d));
          if (D.ruas && (D.ruas[r] === 1 || D.ruas[r] === 2 || D.ruas[r] === 3 || d > 0))
            TB[b + 2] = TB[b + 3] = 0;
        }
      }
    });
    const tab = B.RawTexture.CreateRGBATexture(
      TB,
      wt,
      4 * nJ,
      scene,
      false,
      false,
      B.Texture.NEAREST_SAMPLINGMODE,
      B.Constants.TEXTURETYPE_FLOAT,
    );
    tab.wrapU = tab.wrapV = 0;
    const U = ['viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah', 'uJ', 'uK'],
      bh = new B.ShaderMaterial(
        'rel-badan',
        scene,
        { vertexSource: (BARU ? '#define BARU\n' : '') + VB, fragmentSource: pas(FB) },
        {
          attributes: ['position', 'normal', 'lokal', 'jenis', 'arah'],
          uniforms: U,
          samplers: ['lajur', 'batu', 'tepi', ...(FT ? ['bahanT'] : [])],
          needAlphaBlending: true,
        },
      ),
      bd = new B.ShaderMaterial(
        'rel-dekat',
        scene,
        { vertexSource: (BARU ? '#define BARU\n' : '') + VD, fragmentSource: pas(FD) },
        {
          attributes: ['position', 'normal', 'data', 'sifat'],
          uniforms: [...U, 'slot', 'waktu'],
          samplers: ['lajur', 'batu', 'tepi', 'letak'],
        },
      );
    const mata = new B.Vector3(0, 1e6, 0),
      uJ = new Array(16).fill(0),
      uK = new Array(16).fill(0),
      slot = new Array(8).fill(0);
    if (BARU)
      ada.forEach((J, j) => {
        uJ[j * 4 + 1] = J.balas === 'cokelat' ? 1 : J.balas === 'abu' ? 2 : 0;
        uJ[j * 4 + 2] = J.bantalan === 'kayu' ? 1 : 0;
      });
    const S3 = B.Vector3.FromArray(v3(sunDir)).normalize(),
      K3 = B.Vector3.FromArray(v3(kabut));
    for (const m of [bh, bd]) {
      m.setTexture('lajur', TX.lajur);
      m.setTexture('batu', TX.batu);
      m.setTexture('tepi', TX.tepi);
      m.setVector3('eye', mata);
      m.setVector3('sunDir', S3);
      m.setVector3('kabut', K3);
      m.setFloat('haze', haze);
      m.setFloat('fogD', fogD);
      m.setFloat('fogK', fogK);
      m.setFloat('udaraArah', o.udaraArah ?? (ud === UDARA ? 0 : 1));
      m.setArray4('uJ', uJ);
      m.setArray4('uK', uK);
    }
    if (FT) bh.setTexture('bahanT', Bahan.tekstur(scene));
    bd.setTexture('letak', tab);
    bd.setArray4('slot', slot);
    bd.setFloat('waktu', 0);
    bh.forceDepthWrite = true;
    bh.zOffset = -1;
    bh.zOffsetUnits = -6;
    bd.zOffset = -1.5;
    bd.zOffsetUnits = -10;
    bd.backFaceCulling = false;
    const badanM = new B.Mesh('rel-badan', scene),
      vd = new B.VertexData();
    vd.positions = new Float32Array(G.p);
    vd.normals = new Float32Array(G.n);
    vd.indices = new Uint32Array(G.i);
    vd.applyToMesh(badanM);
    for (const [n, a, u] of [
      ['lokal', G.l, 4],
      ['jenis', G.j, 4],
      ['arah', G.a, 2],
    ])
      badanM.setVerticesBuffer(new B.VertexBuffer(eng, new Float32Array(a), n, false, false, u));
    badanM.material = bh;
    badanM.alphaIndex = 1;
    badanM.isPickable = false;
    badanM.freezeWorldMatrix();
    badanM.doNotSyncBoundingInfo = true;
    const E = hitungan.kini() || jaringDekat(),
      dekat = new B.Mesh('rel-dekat', scene),
      v2 = new B.VertexData();
    v2.positions = E.p;
    v2.normals = E.nr;
    v2.indices = E.id;
    v2.applyToMesh(dekat);
    dekat.setVerticesBuffer(new B.VertexBuffer(eng, E.d, 'data', false, false, 4));
    dekat.setVerticesBuffer(new B.VertexBuffer(eng, E.sf, 'sifat', false, false, 2));
    dekat.material = bd;
    dekat.isPickable = false;
    dekat.alwaysSelectAsActiveMesh = true;
    dekat.freezeWorldMatrix();
    dekat.setEnabled(false);
    const sub = dekat.subMeshes[0],
      p3 = [0, 0, 0],
      jr = new Float64Array(4),
      sj = new Float64Array(4);
    let nyala = false,
      J0 = null;
    const R = {
      mesh: badanM,
      dekat,
      bahan: [bh, bd],
      jalur: ada,
      data,
      tiang: data.flatMap(D => D.tiang),
      tekstur: TX,
      _uK: uK,
      waktuBangun: 0,
      atur(u = {}) {
        if (u.sunDir) S3.fromArray(v3(u.sunDir)).normalize();
        if (u.kabut) K3.fromArray(v3(u.kabut));
        for (const k of ['haze', 'fogD', 'fogK', 'udaraArah'])
          if (u[k] !== undefined) {
            bh.setFloat(k, u[k]);
            bd.setFloat(k, u[k]);
          }
      },
      cabang: cab,
      segitigaBadan: G.i.length / 3,
      segitiga() {
        return G.i.length / 3 + (nyala ? sub.indexCount / 3 : 0);
      },
      segitigaPenuh() {
        return G.i.length / 3 + E.id.length / 3;
      },
      perbarui(t, x, y, z) {
        // tanpa alokasi: pilih dua jalur terdekat untuk bentuk nyata
        mata.x = x;
        mata.y = y;
        mata.z = z;
        let a = -1,
          b = -1;
        for (let j = 0; j < nJ; j++) {
          const J = ada[j];
          J.cari(x, z);
          sj[j] =
            J._s < 0
              ? Math.max(J._s, -pad + 70)
              : J._s > J.panjang
                ? Math.min(J._s, J.panjang + pad - 70)
                : J._s;
          J.isi(sj[j], p3);
          const dx = x - p3[0],
            dy = y - p3[1],
            dz = z - p3[2];
          jr[j] = Math.sqrt(dx * dx + dy * dy + dz * dz);
          uJ[j * 4] = 0;
          if (a < 0 || jr[j] < jr[a]) {
            b = a;
            a = j;
          } else if (b < 0 || jr[j] < jr[b]) b = j;
        }
        J0 = a >= 0 ? ada[a] : null;
        let n = 0;
        if (a >= 0) {
          n = jr[a] < 57 ? (b >= 0 && jr[b] < 28 ? 3 : 2) : 0;
          if (!n && jr[a] < 170) {
            J0.isi(sj[a], p3);
            if (y - p3[1] < jr[a] * 0.1 + 4) n = 1;
          }
        }
        if (n > 0 !== nyala) {
          nyala = n > 0;
          dekat.setEnabled(nyala);
        }
        if (!n) return;
        sub.indexCount = E.batas[n - 1];
        for (let i = 0; i < (n > 2 ? 2 : 1); i++) {
          const j = i ? b : a;
          if (n > 1) uJ[j * 4] = i ? 28 : 57;
          slot[i * 4] = j;
          slot[i * 4 + 1] = sj[j];
          slot[i * 4 + 2] = lt[j] - 2;
          slot[i * 4 + 3] = pad;
        }
        bd.setFloat('waktu', t % 1000);
      },
      tertutup(x, z, l = 0) {
        for (let j = 0; j < nJ; j++) {
          const J = ada[j],
            D = data[j];
          if (J.cari(x, z) > 12 + l) continue;
          const s = J._s,
            S = D.s;
          if (s < S[0] - 1 || s > S[S.length - 1] + 1) continue;
          let i = D.indeks[jepit(s - S[0], 0, D.indeks.length - 1) | 0];
          while (i < S.length - 2 && S[i + 1] < s) i++;
          const k = J._u < 0 ? 0 : 1;
          if (D.ruas) {
            const m = D.ruas[i];
            if (m === 2 || (m && m < 4 && (J.dalam(s) > 0 || D.atas[i] > 6))) continue;
          }
          if (
            J._d <=
            (D.jembatan[i] ? 2.6 : Math.max(D.kaki[k][i], D.kaki[k][Math.min(i + 1, S.length - 1)]) + 0.25) +
              l
          )
            return true;
        }
        return false;
      },
      buang() {
        const i = daftarR.indexOf(R);
        if (i >= 0) daftarR.splice(i, 1);
        badanM.dispose();
        dekat.dispose();
        bh.dispose();
        bd.dispose();
        tab.dispose();
        TX.buang();
      },
    };
    data.forEach(D => {
      const S = D.s,
        m = Math.ceil(S[S.length - 1] - S[0]) + 2;
      D.indeks = new Int32Array(m);
      for (let k = 0, i = 0; k < m; k++) {
        while (i < S.length - 2 && S[i + 1] < S[0] + k) i++;
        D.indeks[k] = i;
      }
    });
    if (window.Cahaya && Cahaya.hangatkan) {
      Cahaya.hangatkan(bh, badanM);
      Cahaya.hangatkan(bd, dekat);
    }
    R.waktuBangun = performance.now() - t0;
    daftarR.push(R);
    return R;
  }

  // ---------- kereta ----------
  // Koordinat jalan q: 0 di ujung masuk, naik searah kereta (arah 1: q = s, arah -1: q = panjang - s). q kepala kereta diintegrasi dari kecepatan, jadi tidak pernah meloncat
  function kereta(scene, J, o = {}) {
    if (!J)
      return { daftar: [], kini: null, tunggu: Infinity, perbarui() {}, taruh() {}, tahan() {}, buang() {} };
    const {
        kereta: K,
        rangkaian = ['merah', 'ungu', 'oranye', 'hitam'],
        jeda = [60, 90],
        kecepatan = 10,
        percepatan = 0.25,
        awal = 6,
        bayangan = false,
        batas = SP,
      } = o,
      L = J.panjang,
      TERJAUH = 2400;
    const daftar = rangkaian.map(nama => ({ nama, t: K.tambah(nama), jalan: false, q: 0, v: 0, arah: 1 })),
      cincin = Array.from({ length: 64 }, () => [0, 0, 0, 0]),
      r = dadu(4001);
    let ci = 0,
      siap = !K.siap,
      cek = !siap,
      wl = null,
      tunggu = awal,
      ke = 0,
      arah = 1,
      kini = null,
      a = 0,
      vt = kecepatan,
      pegang = false,
      dtK = 0;
    // jalurFn untuk kereta: 64 larik bergiliran, tidak ada alokasi. Isi ke-4 = kemiringan lengkung (sisi kanan arah kereta naik), boleh diabaikan
    const fn = [
      s => J.isi(s, cincin[(ci = (ci + 1) & 63)]),
      s => {
        const p = J.isi(L - s, cincin[(ci = (ci + 1) & 63)]);
        p[3] = -p[3];
        return p;
      },
      s => {
        const p = cincin[(ci = (ci + 1) & 63)];
        p[0] = 0;
        p[1] = -4000;
        p[2] = -s;
        p[3] = 0;
        return p;
      },
    ];
    // terowongan: kendaraan yang bogi terdepannya sudah 30 m di dalam (jadi ekornya paling sedikit 12 m dari mulut) dibuang ke bawah; kereta.js menyembunyikan kendaraan yang salah satu boginya begitu
    const gua = J.gua && J.gua.length ? J.gua : null;
    if (gua)
      for (let i = 0; i < 2; i++) {
        const f = fn[i];
        fn[i] = s => {
          const p = f(s);
          if (J.dalam(i ? L - s : s) > 30) p[1] = -4000;
          return p;
        };
      }
    const diGua = s => {
      for (const b of gua) if (s > b.s0 && s < b.s1) return b;
      return null;
    };
    const tampil = (k, y) => {
        const t = k.t;
        if (typeof t.tampil === 'function') t.tampil(y);
        else if (!y) t.letak(0, fn[2]);
      },
      p = [0, 0, 0];
    daftar.forEach(k => tampil(k, false));
    const luarPeta = q => {
      J.isi(arah > 0 ? q : L - q, p);
      return Math.max(Math.abs(p[0]), Math.abs(p[2])) > batas;
    };
    // terlihat: ada bagian kereta di dalam bingkai kamera dan masih cukup besar dan jelas menembus kabut
    const terlihat = (qa, qb) => {
      const c = scene.activeCamera;
      if (!c) return false;
      const m = scene.getTransformMatrix().m,
        e = c.globalPosition,
        H = scene.getEngine().getRenderHeight(),
        f = H / 2 / Math.tan(c.fov / 2);
      for (let q = qa; ; q = Math.min(q + 15, qb)) {
        if (gua && J.dalam(arah > 0 ? q : L - q) > 14) {
          if (q >= qb) return false;
          continue;
        }
        J.isi(arah > 0 ? q : L - q, p);
        const x = p[0],
          y = p[1] + 2,
          z = p[2],
          w = x * m[3] + y * m[7] + z * m[11] + m[15];
        if (w > -12) {
          const X = Math.abs(x * m[0] + y * m[4] + z * m[8] + m[12]),
            Y = Math.abs(x * m[1] + y * m[5] + z * m[9] + m[13]),
            d = Math.sqrt((x - e.x) * (x - e.x) + (y - e.y) * (y - e.y) + (z - e.z) * (z - e.z)),
            l = 12 * 2.2;
          if (
            X < Math.max(w, 0) + l &&
            Y < Math.max(w, 0) + l &&
            ((4 * f) / d) * Math.exp(-d * 0.00092) > 0.55
          )
            return true;
        }
        if (q >= qb) return false;
      }
    };
    const tepi = () => {
      let m = 0;
      if (luarPeta(0)) {
        while (m < L && luarPeta(m)) m += 10;
      }
      let k = L;
      if (luarPeta(L)) {
        while (k > 0 && luarPeta(k)) k -= 10;
      }
      return [m, k];
    };
    let qm = 0,
      qk = L;
    const jarak = () => jeda[0] + (jeda[1] - jeda[0]) * r();
    const mulai = () => {
      const k = daftar[ke];
      kini = k;
      k.arah = arah;
      [qm, qk] = tepi();
      let q = qm - 12;
      while (q > -TERJAUH && terlihat(q - k.t.panjang, q)) q -= 60;
      if (q <= -TERJAUH && terlihat(q - k.t.panjang, q)) {
        kini = null;
        tunggu = 3;
        return;
      }
      k.q = q;
      k.jalan = true;
      vt = kecepatan * (0.94 + r() * 0.12);
      k.v = vt;
      a = 0;
      tampil(k, true);
    };
    const selesai = () => {
      tampil(kini, false);
      kini.jalan = false;
      kini = null;
      tunggu = jarak();
      ke = (ke + 1) % daftar.length;
      arah = -arah;
    };
    // lewat = letak kereta untuk modul lain (rumput rebah, getar): 6 titik dari kepala ke ekor (x,y,z,laju), laju 0 = tidak ada kereta
    const lewat = new Float32Array(24),
      isiLewat = () => {
        const k = kini;
        let qa = k ? k.q : 0,
          qb = k ? k.q - k.t.panjang : 0,
          ada = !!k;
        if (k && gua) {
          const m = k.arah,
            a = diGua(m > 0 ? qa : L - qa),
            b = diGua(m > 0 ? qb : L - qb);
          if (a) qa = m > 0 ? a.s0 : L - a.s1;
          if (b) qb = m > 0 ? b.s1 : L - b.s0;
          ada = qa > qb;
        } // hanya bagian kereta di luar terowongan yang merebahkan rumput
        for (let i = 0; i < 6; i++) {
          if (!ada) {
            lewat[i * 4 + 3] = 0;
            continue;
          }
          const q = gua ? qa - ((qa - qb) * i) / 5 : k.q - (k.t.panjang * i) / 5;
          J.isi(k.arah > 0 ? q : L - q, p);
          lewat[i * 4] = p[0];
          lewat[i * 4 + 1] = p[1];
          lewat[i * 4 + 2] = p[2];
          lewat[i * 4 + 3] = k.v;
        }
      };
    // segera(x,z,detik): kereta berikut diatur supaya kepalanya sampai di titik jalur terdekat dari (x,z) dalam kira-kira "detik". Berangkat hanya dari tempat yang tidak terlihat; dicoba dua arah
    const segera = (x, z, detik = 13) => {
      if (pegang || !siap || ikut()) return false;
      J.cari(x, z);
      const s = jepit(J._s, 0, L);
      if (kini) {
        const q = kini.arah > 0 ? s : L - s,
          sisa = (q - kini.q) / Math.max(kini.v, 1);
        if (sisa < detik + 7 && kini.q - kini.t.panjang < q + 40) return true;
        if (terlihat(kini.q - kini.t.panjang, kini.q)) return false;
        selesai();
      }
      const k = daftar[ke],
        a0 = arah;
      for (let u = 0; u < 14; u++)
        for (const g of [a0, -a0]) {
          arah = g;
          const q = (g > 0 ? s : L - s) - kecepatan * (detik + (u & 1 ? -1 : 1) * ((u + 1) >> 1));
          if (terlihat(q - k.t.panjang, q)) continue;
          kini = k;
          k.arah = g;
          [qm, qk] = tepi();
          k.q = q;
          k.jalan = true;
          vt = kecepatan;
          k.v = vt;
          a = 0;
          tampil(k, true);
          letakkan();
          return true;
        }
      arah = a0;
      tunggu = Math.min(tunggu, 0.5);
      return false;
    };
    const letakkan = () => {
      const k = kini;
      k.t.letak(k.q, fn[k.arah > 0 ? 0 : 1]);
      if (K.hembus) K.hembus(k.t, dtK, k.v);
      dtK = 0;
      isiLewat();
      if (bayangan)
        for (const R of daftarR) {
          const j = R.jalur.indexOf(J);
          if (j < 0) continue;
          const u = R._uK,
            d = k.arah > 0 ? k.q : L - k.q,
            b = k.arah > 0 ? k.q - k.t.panjang : L - k.q + k.t.panjang;
          u[j * 4] = Math.min(d, b);
          u[j * 4 + 1] = Math.max(d, b);
          u[j * 4 + 2] = 1;
        }
    };
    const padam = () => {
      if (bayangan)
        for (const R of daftarR) {
          const j = R.jalur.indexOf(J);
          if (j >= 0) R._uK[j * 4 + 2] = 0;
        }
    };
    // main bareng: letak kereta mengikuti satu perangkat. ringkas() = keadaan sekarang, samakan(d, detik terlambat); selisih kecil dikejar pelan supaya tidak meloncat
    let tIkut = -1e9,
      kor = 0;
    const ikut = () => performance.now() - tIkut < 5000,
      ringkas = () =>
        kini
          ? [daftar.indexOf(kini), kini.arah, +kini.q.toFixed(2), +kini.v.toFixed(3), +vt.toFixed(3)]
          : [-1, ke, arah, +tunggu.toFixed(2)];
    const samakan = (d, l = 0) => {
      if (!Array.isArray(d) || !d.every(Number.isFinite) || !siap) return;
      tIkut = performance.now();
      const g = d[1] < 0 ? -1 : 1;
      if (d[0] < 0 || !daftar[d[0]]) {
        if (kini && !terlihat(kini.q - kini.t.panjang, kini.q)) {
          tampil(kini, false);
          kini.jalan = false;
          kini = null;
          padam();
        }
        ke = jepit(d[1] | 0, 0, daftar.length - 1);
        arah = d[2] < 0 ? -1 : 1;
        tunggu = Math.max(1, +d[3] || 1);
        return;
      }
      const q = jepit(d[2] + d[3] * l, -TERJAUH * 2, L + TERJAUH * 2);
      if (kini === daftar[d[0]] && arah === g && Math.abs(q - kini.q) < 25) kor = q - kini.q;
      else {
        const p0 = pegang;
        KR.taruh(d[0], q, g);
        pegang = p0;
        kor = 0;
        kini.v = jepit(d[3], 0, 40);
      }
      vt = jepit(d[4] || kecepatan, 1, 40);
    };
    const KR = {
      ringkas,
      samakan,
      daftar,
      lewat,
      segera,
      get kini() {
        return kini;
      },
      get tunggu() {
        return tunggu;
      },
      perbarui(t) {
        if (wl === null) wl = t;
        const dt = jepit(t - wl, 0, 0.1);
        wl = t;
        if (pegang || dt === 0) return;
        if (!siap) {
          if (cek) {
            const h = K.siap();
            if (h && h.then) {
              cek = false;
              h.then(() => (siap = true));
            } else siap = !!h;
          }
          return;
        } // bingkai tersendat: kereta melambat sesaat, tidak meloncat
        if (!kini) {
          if (lewat[3]) isiLewat();
          if (K.hembus) K.hembus(null, dt, 0);
          if (ikut()) return;
          tunggu -= dt;
          if (tunggu <= 0) mulai();
          if (kini) letakkan();
          return;
        }
        const k = kini,
          lk = Math.abs(J.lengkung(k.arah > 0 ? k.q - k.t.panjang * 0.3 : L - k.q + k.t.panjang * 0.3)),
          tuju = vt * (1 - jepit((lk - 0.002) * 45, 0, 0.22));
        a += (jepit((tuju - k.v) * 0.18, -percepatan, percepatan) - a) * Math.min(1, dt * 0.7);
        k.v += a * dt;
        if (kor) {
          const g = jepit(kor, -1.5 * dt, 1.5 * dt);
          k.q += g;
          kor -= g;
        }
        k.q += k.v * dt;
        if (k.q - k.t.panjang > qk + 12 && (k.q - L > TERJAUH || !terlihat(k.q - k.t.panjang, k.q))) {
          selesai();
          padam();
          return;
        }
        dtK = dt;
        letakkan();
      },
      taruh(i, q, ar = 1) {
        if (kini && kini !== daftar[i]) {
          tampil(kini, false);
          kini.jalan = false;
        }
        if (i < 0 || i == null) {
          if (kini) {
            tampil(kini, false);
            kini.jalan = false;
          }
          kini = null;
          pegang = false;
          padam();
          return;
        }
        kini = daftar[i];
        ke = i;
        arah = ar;
        [qm, qk] = tepi();
        kini.arah = ar;
        kini.q = q;
        kini.v = kecepatan;
        vt = kecepatan;
        a = 0;
        kini.jalan = true;
        tampil(kini, true);
        letakkan();
      }, // untuk tes dan foto: taruh kereta ke-i dengan kepala di q
      tahan(y = true) {
        pegang = y;
      },
      buang() {
        const i = daftarK.indexOf(KR);
        if (i >= 0) daftarK.splice(i, 1);
        padam();
        daftar.forEach(k => k.t.buang && k.t.buang());
      },
    };
    daftarK.push(KR);
    return KR;
  }

  function perbarui(waktu, mata) {
    const x = mata.x !== undefined ? mata.x : mata[0],
      y = mata.x !== undefined ? mata.y : mata[1],
      z = mata.x !== undefined ? mata.z : mata[2];
    for (let i = 0; i < daftarK.length; i++) daftarK[i].perbarui(waktu);
    for (let i = 0; i < daftarR.length; i++) daftarR[i].perbarui(waktu, x, y, z);
  }
  // true kalau titik ada di badan rel (balas, bahu, lereng gundukan, tembok). tambah = jarak bebas ekstra dalam meter, misal jari-jari tajuk
  function tertutup(x, z, tambah = 0) {
    for (let i = 0; i < daftarR.length; i++) if (daftarR[i].tertutup(x, z, tambah)) return true;
    return false;
  }
  // tinggi muka badan rel (batu balas) di titik ini kalau dalam 2,6 m dari tengah rel, -1e9 kalau bukan. Untuk bayangan drone
  const pm = [0, 0, 0]; // y (boleh kosong) = tinggi penanya: muka rel yang ada di atasnya dilewati, supaya di bawah jembatan yang dipakai tanahnya
  function permukaan(x, z, yA) {
    let y = -1e9;
    for (let i = 0; i < daftarR.length; i++)
      for (const J of daftarR[i].jalur) {
        if (J.cari(x, z) > 2.6 || J._s < 0 || J._s > J.panjang) continue;
        const u = Math.abs(J._u);
        if (J.baru) {
          if (J.dalam(J._s) > 0) continue;
          J.isi(J._s, pm);
          if (yA !== undefined && pm[1] > yA + 0.6) continue;
          if (u > 1.35 && J.bagian.some(b => b.jenis === 'jembatan' && J._s > b.s0 && J._s < b.s1)) continue;
        }
        J.isi(J._s, pm);
        y = Math.max(
          y,
          pm[1] + (u < 0.62 ? -0.004 : u < 1.1 ? -0.165 : u < 1.32 ? -0.2 : -0.2 - (u - 1.32) * 0.56),
        );
      }
    return y;
  }
  return { jalur, bangun, kereta, perbarui, tertutup, permukaan, SEPUR, JARAK };
})();
