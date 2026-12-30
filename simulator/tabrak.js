// Tabrakan bentuk asli: segitiga dan batang bulat, bukan kisi puncak. Yang bolong benar-benar bisa dilewati. Tanpa Babylon, jalan juga di node.
// Meter, y ke atas, putaran sama dengan bangunan/index.js: x' = c x - s z, z' = s x + c z.
// T = Tabrak.buat({ sel: 2, petak: 16, batas: 500, simpan: 48, tinggi?(x,z), air?(x,z,y) }). tinggi hanya diisi kalau tanah mau ikut dilaporkan T.sentuh, T.cakram, dan T.lapang.
// Isi (sekali saat muat): T.tambah(p, i, { jenis, dari, sampai, buang(t), kelompok }), T.batang(ax,ay,az, bx,by,bz, r, jenis, kelompok), T.kotak(x,yDasar,z, w,h,d, putar, jenis, kelompok), T.geo(g, { dari, sampai, jenis(t), kelompok }), lalu T.siap() atau T.siap(ms) sampai hasilnya true.
// Benda bergerak: T.gerak(id, Tabrak.bentuk(...) ) sekali, T.letak(id, x,y,z, yaw, landai, dt) tiap bingkai, T.langkah(H) tiap langkah fisika. dt diisi = letaknya dijalankan halus selama dt.
// Tiap bingkai: T.dekat(x,y,z, vx,vz) menyiapkan petak di sekitar drone, paling banyak satu petak baru sekali panggil. Kalau T.siap() belum dipanggil, T.dekat mencicilnya 2 ms per bingkai, dan selama itu benda diam belum bisa ditabrak (T.sudah() = false).
// Tanya: T.sentuh, T.cakram, T.sinar, T.lapang. Tidak ada alokasi memori di jalur ini; hasil ditulis ke o = Tabrak.wadah().
(function (akar) {
  'use strict';
  const NAMA = ['', 'keras', 'baja', 'kayu', 'seng', 'kabel', 'daun', 'tanah', 'air'],
    KODE = {};
  NAMA.forEach((n, i) => {
    if (n) KODE[n] = i;
  });
  const kode = j => (typeof j === 'number' ? j : KODE[j] || 1),
    jam = () => performance.now(),
    { abs, min, max, sqrt, floor, ceil } = Math;

  // ---------- titik terdekat. Hasil di Q[0..2], QM = 1 kalau jatuh di dalam bidang segitiga (bukan tepi) ----------
  let QM = 0;
  const Q = new Float64Array(11); // angka kerja bersama di larik, supaya tidak ada bilangan yang dialokasikan: 0-2 titik, 3-5 arah, 6 waktu, 7 dalam, 8-10 bidang cakram
  function dekatSegitiga(T, o, px, py, pz) {
    const ax = T[o],
      ay = T[o + 1],
      az = T[o + 2],
      abx = T[o + 3] - ax,
      aby = T[o + 4] - ay,
      abz = T[o + 5] - az,
      acx = T[o + 6] - ax,
      acy = T[o + 7] - ay,
      acz = T[o + 8] - az,
      apx = px - ax,
      apy = py - ay,
      apz = pz - az;
    QM = 0;
    const d1 = abx * apx + aby * apy + abz * apz,
      d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) {
      Q[0] = ax;
      Q[1] = ay;
      Q[2] = az;
      return;
    }
    const AB = abx * abx + aby * aby + abz * abz,
      AC = acx * acx + acy * acy + acz * acz,
      BC = abx * acx + aby * acy + abz * acz,
      d3 = d1 - AB,
      d4 = d2 - BC;
    if (d3 >= 0 && d4 <= d3) {
      Q[0] = ax + abx;
      Q[1] = ay + aby;
      Q[2] = az + abz;
      return;
    }
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) {
      const v = d1 / (d1 - d3 || 1);
      Q[0] = ax + abx * v;
      Q[1] = ay + aby * v;
      Q[2] = az + abz * v;
      return;
    }
    const d5 = d1 - BC,
      d6 = d2 - AC;
    if (d6 >= 0 && d5 <= d6) {
      Q[0] = ax + acx;
      Q[1] = ay + acy;
      Q[2] = az + acz;
      return;
    }
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) {
      const w = d2 / (d2 - d6 || 1);
      Q[0] = ax + acx * w;
      Q[1] = ay + acy * w;
      Q[2] = az + acz * w;
      return;
    }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      const w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1);
      Q[0] = ax + abx + (acx - abx) * w;
      Q[1] = ay + aby + (acy - aby) * w;
      Q[2] = az + abz + (acz - abz) * w;
      return;
    }
    const n = 1 / (va + vb + vc),
      v = vb * n,
      w = vc * n;
    QM = 1;
    Q[0] = ax + abx * v + acx * w;
    Q[1] = ay + aby * v + acy * w;
    Q[2] = az + abz * v + acz * w;
  }
  function dekatBatang(C, o, px, py, pz) {
    const ax = C[o],
      ay = C[o + 1],
      az = C[o + 2],
      x = C[o + 3] - ax,
      y = C[o + 4] - ay,
      z = C[o + 5] - az,
      l = x * x + y * y + z * z,
      t = l > 0 ? max(0, min(1, ((px - ax) * x + (py - ay) * y + (pz - az) * z) / l)) : 0;
    QM = 0;
    Q[0] = ax + x * t;
    Q[1] = ay + y * t;
    Q[2] = az + z * t;
  }

  // ---------- bola berjari r yang bergeser dari a ke b lawan satu benda cembung. Jarak = fungsi cembung dari waktu, jadi Newton dari kiri selalu menemukan sentuhan PERTAMA dan tidak pernah melompatinya ----------
  function ujiBola(P, id, ax, ay, az, bx, by, bz, r) {
    const seg = id < P.nT,
      o = seg ? id * 9 : (id - P.nT) * 7,
      A = seg ? P.T : P.C,
      rr = seg ? r : r + A[o + 6],
      vx = bx - ax,
      vy = by - ay,
      vz = bz - az;
    let t = 0;
    for (let k = 0; k < 16; k++) {
      const x = ax + vx * t,
        y = ay + vy * t,
        z = az + vz * t;
      if (seg) dekatSegitiga(A, o, x, y, z);
      else dekatBatang(A, o, x, y, z);
      const dx = x - Q[0],
        dy = y - Q[1],
        dz = z - Q[2],
        d = sqrt(dx * dx + dy * dy + dz * dz),
        g = d - rr;
      if (d > 1e-7) {
        Q[3] = dx / d;
        Q[4] = dy / d;
        Q[5] = dz / d;
      } else if (seg) {
        arahBidang(A, o);
        const m = Q[3] * vx + Q[4] * vy + Q[5] * vz;
        if (m > 0 || (m === 0 && Q[4] < 0)) {
          Q[3] = -Q[3];
          Q[4] = -Q[4];
          Q[5] = -Q[5];
        }
      } else {
        const l = sqrt(vx * vx + vy * vy + vz * vz);
        if (l > 1e-9) {
          Q[3] = -vx / l;
          Q[4] = -vy / l;
          Q[5] = -vz / l;
        } else {
          Q[3] = 0;
          Q[4] = 1;
          Q[5] = 0;
        }
      }
      if (g <= 1e-5) {
        Q[6] = t;
        Q[7] = rr - ((bx - Q[0]) * Q[3] + (by - Q[1]) * Q[4] + (bz - Q[2]) * Q[5]);
        if (!seg) {
          const c = A[o + 6];
          Q[0] += Q[3] * c;
          Q[1] += Q[4] * c;
          Q[2] += Q[5] * c;
        }
        return t > 0 || g < 0;
      }
      const m = vx * Q[3] + vy * Q[4] + vz * Q[5];
      if (m >= -1e-12) return false;
      t -= g / m;
      if (t > 1) return false;
    }
    return false;
  }
  function arahBidang(T, o) {
    const x = T[o + 3] - T[o],
      y = T[o + 4] - T[o + 1],
      z = T[o + 5] - T[o + 2],
      u = T[o + 6] - T[o],
      v = T[o + 7] - T[o + 1],
      w = T[o + 8] - T[o + 2];
    Q[3] = y * w - z * v;
    Q[4] = z * u - x * w;
    Q[5] = x * v - y * u;
    const l = sqrt(Q[3] * Q[3] + Q[4] * Q[4] + Q[5] * Q[5]) || 1;
    Q[3] /= l;
    Q[4] /= l;
    Q[5] /= l;
  }

  // ---------- petak: segitiga dan batang di satu daerah, dibagi sel 2 m di tiga sumbu. Lariknya dipakai ulang ----------
  const lebih = (A, n, J) => (A.length >= n ? A : new J(ceil(n * 1.4) + 16));
  let hitungS = new Int32Array(4096),
    KAND = new Int32Array(2048),
    nK = 0,
    cap = 0;
  class Petak {
    constructor() {
      this.T = new Float32Array(0);
      this.C = new Float32Array(0);
      this.JT = new Uint8Array(0);
      this.JC = new Uint8Array(0);
      this.GT = new Uint16Array(0);
      this.GC = new Uint16Array(0);
      this.cap = new Int32Array(0);
      this.mulai = new Int32Array(0);
      this.isi = new Int32Array(0);
      this.nT = this.nC = 0;
      this.kunci = -1;
      this.pakai = 0;
    }
    wadah(nT, nC) {
      this.T = lebih(this.T, nT * 9, Float32Array);
      this.C = lebih(this.C, nC * 7, Float32Array);
      this.JT = lebih(this.JT, nT, Uint8Array);
      this.JC = lebih(this.JC, nC, Uint8Array);
      this.GT = lebih(this.GT, nT, Uint16Array);
      this.GC = lebih(this.GC, nC, Uint16Array);
      this.cap = lebih(this.cap, nT + nC, Int32Array);
      this.nT = nT;
      this.nC = nC;
    }
    // daerah mendatar x0,z0 selebar nx x nz sel; tegaknya mengikuti isi
    susun(x0, z0, nx, nz, sel) {
      const { T, C, nT, nC } = this;
      let a = 1e9,
        b = -1e9;
      for (let i = 0; i < nT * 9; i += 3) {
        const y = T[i + 1];
        if (y < a) a = y;
        if (y > b) b = y;
      }
      for (let i = 0; i < nC * 7; i += 7) {
        const r = C[i + 6];
        a = min(a, C[i + 1] - r, C[i + 4] - r);
        b = max(b, C[i + 1] + r, C[i + 4] + r);
      }
      if (a > b) a = b = 0;
      const ny = max(1, min(48, ceil((b - a) / sel + 0.01))),
        sy = max(sel, (b - a) / ny + 1e-4);
      this.x0 = x0;
      this.z0 = z0;
      this.y0 = a;
      this.y1 = b;
      this.nx = nx;
      this.nz = nz;
      this.ny = ny;
      this.sel = sel;
      this.sy = sy;
      const N = nx * ny * nz;
      if (hitungS.length < N + 1) hitungS = new Int32Array(N * 2);
      this.mulai = lebih(this.mulai, N + 1, Int32Array);
      hitungS.fill(0, 0, N + 1);
      for (let l = 0; l < 2; l++) {
        if (l) {
          let s = 0;
          for (let k = 0; k < N; k++) {
            const n = hitungS[k];
            this.mulai[k] = hitungS[k] = s;
            s += n;
          }
          this.mulai[N] = s;
          this.isi = lebih(this.isi, s, Int32Array);
        }
        const isi = this.isi,
          H = sel / 2,
          HY = sy / 2;
        for (let t = 0; t < nT; t++) {
          const o = t * 9,
            u0 = max(0, floor((min(T[o], T[o + 3], T[o + 6]) - x0) / sel)),
            u1 = min(nx - 1, floor((max(T[o], T[o + 3], T[o + 6]) - x0) / sel)),
            v0 = max(0, floor((min(T[o + 1], T[o + 4], T[o + 7]) - a) / sy)),
            v1 = min(ny - 1, floor((max(T[o + 1], T[o + 4], T[o + 7]) - a) / sy)),
            w0 = max(0, floor((min(T[o + 2], T[o + 5], T[o + 8]) - z0) / sel)),
            w1 = min(nz - 1, floor((max(T[o + 2], T[o + 5], T[o + 8]) - z0) / sel));
          if (u1 < u0 || w1 < w0) continue;
          const satu = u0 === u1 && v0 === v1 && w0 === w1;
          let d = 0,
            e = 0;
          if (!satu) {
            arahBidang(T, o);
            d = Q[3] * T[o] + Q[4] * T[o + 1] + Q[5] * T[o + 2];
            e = (abs(Q[3]) + abs(Q[5])) * H + abs(Q[4]) * HY + 1e-3;
          }
          for (let j = v0; j <= v1; j++)
            for (let k = w0; k <= w1; k++)
              for (let i = u0; i <= u1; i++) {
                if (
                  !satu &&
                  abs(
                    Q[3] * (x0 + (i + 0.5) * sel) +
                      Q[4] * (a + (j + 0.5) * sy) +
                      Q[5] * (z0 + (k + 0.5) * sel) -
                      d,
                  ) > e
                )
                  continue;
                const c = (j * nz + k) * nx + i;
                if (l) isi[hitungS[c]++] = t;
                else hitungS[c]++;
              }
        }
        for (let t = 0; t < nC; t++) {
          const o = t * 7,
            r = C[o + 6],
            R = r + sqrt(2 * H * H + HY * HY),
            u0 = max(0, floor((min(C[o], C[o + 3]) - r - x0) / sel)),
            u1 = min(nx - 1, floor((max(C[o], C[o + 3]) + r - x0) / sel)),
            v0 = max(0, floor((min(C[o + 1], C[o + 4]) - r - a) / sy)),
            v1 = min(ny - 1, floor((max(C[o + 1], C[o + 4]) + r - a) / sy)),
            w0 = max(0, floor((min(C[o + 2], C[o + 5]) - r - z0) / sel)),
            w1 = min(nz - 1, floor((max(C[o + 2], C[o + 5]) + r - z0) / sel));
          for (let j = v0; j <= v1; j++)
            for (let k = w0; k <= w1; k++)
              for (let i = u0; i <= u1; i++) {
                const x = x0 + (i + 0.5) * sel,
                  y = a + (j + 0.5) * sy,
                  z = z0 + (k + 0.5) * sel;
                dekatBatang(C, o, x, y, z);
                if ((x - Q[0]) ** 2 + (y - Q[1]) ** 2 + (z - Q[2]) ** 2 > R * R) continue;
                const c = (j * nz + k) * nx + i;
                if (l) isi[hitungS[c]++] = nT + t;
                else hitungS[c]++;
              }
        }
      }
      this.cap.fill(0, 0, nT + nC);
      return this;
    }
    // calon di kotak ini masuk ke KAND, tiap benda sekali
    calon(ax, ay, az, bx, by, bz) {
      nK = 0;
      const { sel, sy, nx, ny, nz } = this,
        u0 = max(0, floor((ax - this.x0) / sel)),
        u1 = min(nx - 1, floor((bx - this.x0) / sel)),
        v0 = max(0, floor((ay - this.y0) / sy)),
        v1 = min(ny - 1, floor((by - this.y0) / sy)),
        w0 = max(0, floor((az - this.z0) / sel)),
        w1 = min(nz - 1, floor((bz - this.z0) / sel));
      if (u1 < u0 || v1 < v0 || w1 < w0) return 0;
      if (++cap > 2e9) cap = 1;
      const M = this.mulai,
        I = this.isi,
        S = this.cap;
      for (let j = v0; j <= v1; j++)
        for (let k = w0; k <= w1; k++)
          for (let i = u0, c = (j * nz + k) * nx + u0; i <= u1; i++, c++)
            for (let q = M[c], e = M[c + 1]; q < e; q++) {
              const id = I[q];
              if (S[id] === cap) continue;
              S[id] = cap;
              if (nK === KAND.length) {
                const b = new Int32Array(nK * 2);
                b.set(KAND);
                KAND = b;
              }
              KAND[nK++] = id;
            }
      return nK;
    }
    jenis(id) {
      return id < this.nT ? this.JT[id] : this.JC[id - this.nT];
    }
    grup(id) {
      return id < this.nT ? this.GT[id] : this.GC[id - this.nT];
    }
  }

  // ---------- hasil ----------
  // Tiap butir s[k], k < n: x,y,z titik di benda; nx,ny,nz arah keluar (dari benda ke drone); dalam = geseran sepanjang arah keluar supaya tidak menembus lagi; t = 0..1 saat sentuhan di langkah ini; jenis; vx,vy,vz laju benda di titik itu; id benda bergerak atau null.
  // Khusus cakram: sx,sy,sz arah singgung (sumbu x arah jari-jari), jejari = jarak titik dari sumbu, rata = 1 kalau bidang menutup poros (cakram rebah di bidang).
  const wadah = (n = 12) => ({
    n: 0,
    utama: -1,
    s: Array.from({ length: n }, () => ({
      x: 0,
      y: 0,
      z: 0,
      nx: 0,
      ny: 1,
      nz: 0,
      dalam: 0,
      t: 0,
      jenis: '',
      vx: 0,
      vy: 0,
      vz: 0,
      id: null,
      sx: 0,
      sy: 0,
      sz: 0,
      jejari: 0,
      rata: 0,
      muka: 0,
    })),
  });
  function catat(o, x, y, z, nx, ny, nz, dalam, t, jenis, muka, id) {
    const S = o.s;
    let k = -1;
    for (let i = 0; i < o.n; i++) {
      const q = S[i];
      if (q.id !== id) continue;
      const e = q.nx * nx + q.ny * ny + q.nz * nz,
        X = x - q.x,
        Y = y - q.y,
        Z = z - q.z;
      if (e > 0.97 && X * X + Y * Y + Z * Z < 0.0016) {
        if (q.dalam >= dalam) return null;
        k = i;
        break;
      } // sentuhan yang sama dari segitiga sebelahnya
      if (q.muka && !muka && e > 0 && abs(X * q.nx + Y * q.ny + Z * q.nz) < 0.002) return null;
    }
    if (k < 0) {
      if (o.n < S.length) k = o.n++;
      else {
        let m = 1e9;
        for (let i = 0; i < o.n; i++)
          if (S[i].dalam < m) {
            m = S[i].dalam;
            k = i;
          }
        if (m >= dalam) return null;
      }
    }
    const q = S[k];
    q.x = x;
    q.y = y;
    q.z = z;
    q.nx = nx;
    q.ny = ny;
    q.nz = nz;
    q.dalam = dalam;
    q.t = t;
    q.jenis = jenis;
    q.muka = muka;
    q.id = id;
    q.vx = q.vy = q.vz = 0;
    q.rata = 0;
    q.jejari = 0;
    return q;
  }
  // Sentuhan tepi yang terletak sebidang dengan sentuhan muka dibuang: itu tepi segitiga tetangga, arahnya miring palsu
  const saring = o => {
    const S = o.s;
    for (let i = 0; i < o.n; i++) {
      const m = S[i];
      if (!m.muka) continue;
      for (let k = o.n - 1; k >= 0; k--) {
        const q = S[k];
        if (
          q.muka ||
          q.id !== m.id ||
          q.nx * m.nx + q.ny * m.ny + q.nz * m.nz <= 0 ||
          abs((q.x - m.x) * m.nx + (q.y - m.y) * m.ny + (q.z - m.z) * m.nz) >= 0.002
        )
          continue;
        const l = --o.n;
        S[k] = S[l];
        S[l] = q;
        if (l === i) i = k;
      }
    }
  };
  const selesai = o => {
    let m = -1;
    o.utama = -1;
    for (let i = 0; i < o.n; i++)
      if (o.s[i].dalam > m) {
        m = o.s[i].dalam;
        o.utama = i;
      }
    return o.n;
  };

  // ---------- cakram: irisan benda dengan lempeng setebal sapuan, lalu titik terdekat ke poros di bidang cakram ----------
  const POL = new Float64Array(27),
    POL2 = new Float64Array(27);
  function potong(A, n, B, batas, sg) {
    let m = 0;
    for (let i = 0; i < n; i++) {
      const p = i * 3,
        q = ((i + 1) % n) * 3,
        a = (A[p + 2] - batas) * sg,
        b = (A[q + 2] - batas) * sg;
      if (a >= 0) {
        B[m * 3] = A[p];
        B[m * 3 + 1] = A[p + 1];
        B[m * 3 + 2] = A[p + 2];
        m++;
      }
      if (a >= 0 !== b >= 0) {
        const f = a / (a - b);
        for (let k = 0; k < 3; k++) B[m * 3 + k] = A[p + k] + (A[q + k] - A[p + k]) * f;
        m++;
      }
    }
    return m;
  }
  const cx = {
    x: 0,
    y: 0,
    z: 0,
    ux: 0,
    uy: 1,
    uz: 0,
    ax: 1,
    ay: 0,
    az: 0,
    bx: 0,
    by: 0,
    bz: 1,
    lo: 0,
    hi: 0,
    g1: 0,
    g2: 0,
  };
  function ujiCakram(P, id, R) {
    const seg = id < P.nT,
      o = seg ? id * 9 : (id - P.nT) * 7,
      A = seg ? P.T : P.C,
      n = seg ? 3 : 2,
      r = seg ? 0 : A[o + 6],
      lo = cx.lo - r,
      hi = cx.hi + r;
    let a = 1e9,
      b = -1e9;
    for (let k = 0; k < n; k++) {
      const x = A[o + k * 3] - cx.x,
        y = A[o + k * 3 + 1] - cx.y,
        z = A[o + k * 3 + 2] - cx.z,
        s = x * cx.ux + y * cx.uy + z * cx.uz;
      POL[k * 3] = x * cx.ax + y * cx.ay + z * cx.az;
      POL[k * 3 + 1] = x * cx.bx + y * cx.by + z * cx.bz;
      POL[k * 3 + 2] = s;
      if (s < a) a = s;
      if (s > b) b = s;
    }
    if (a > hi || b < lo) return false;
    let m = n,
      V = POL;
    if (n === 2) {
      for (let k = 0; k < 2; k++) {
        const p = k * 3,
          q = 3 - p,
          s = POL[p + 2],
          w = max(lo, min(hi, s));
        if (w !== s) {
          const f = (w - s) / (POL[q + 2] - s);
          POL2[p] = POL[p] + (POL[q] - POL[p]) * f;
          POL2[p + 1] = POL[p + 1] + (POL[q + 1] - POL[p + 1]) * f;
          POL2[p + 2] = w;
        } else {
          POL2[p] = POL[p];
          POL2[p + 1] = POL[p + 1];
          POL2[p + 2] = s;
        }
      }
      V = POL2;
    } else if (a < lo || b > hi) {
      m = potong(POL, 3, POL2, lo, 1);
      if (!m) return false;
      m = potong(POL2, m, POL, hi, -1);
      if (!m) return false;
    }
    for (let k = 0; k < m; k++) {
      const s = V[k * 3 + 2];
      V[k * 3] -= cx.g1 * s;
      V[k * 3 + 1] -= cx.g2 * s;
    } // cakram yang menyapu: porosnya ikut bergeser menurut tinggi irisan
    let d = 1e18,
      isi = m > 2 ? 1 : 0,
      tanda = 0;
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m,
        x = V[i * 3],
        y = V[i * 3 + 1],
        u = V[j * 3] - x,
        v = V[j * 3 + 1] - y,
        l = u * u + v * v,
        t = l > 1e-18 ? max(0, min(1, -(x * u + y * v) / l)) : 0,
        p = x + u * t,
        q = y + v * t,
        e = p * p + q * q;
      if (e < d) {
        d = e;
        Q[8] = p;
        Q[9] = q;
      }
      const c = u * -y - v * -x;
      if (abs(c) > 1e-12) {
        if (tanda && c * tanda < 0) isi = 0;
        tanda = c > 0 ? 1 : -1;
      }
    }
    if (!tanda) isi = 0;
    if (isi) {
      Q[8] = Q[9] = 0;
      Q[10] = 0;
      return true;
    }
    d = sqrt(d);
    if (r) {
      const f = d > r ? (d - r) / d : 0;
      Q[8] *= f;
      Q[9] *= f;
      d *= f;
    }
    Q[10] = d;
    return d < R;
  }

  // ---------- sinar ----------
  function sinarSatu(P, id, ox, oy, oz, x, y, z, M) {
    if (id < P.nT) {
      const T = P.T,
        o = id * 9,
        ax = T[o],
        ay = T[o + 1],
        az = T[o + 2],
        e1 = T[o + 3] - ax,
        e2 = T[o + 4] - ay,
        e3 = T[o + 5] - az,
        f1 = T[o + 6] - ax,
        f2 = T[o + 7] - ay,
        f3 = T[o + 8] - az,
        hx = y * f3 - z * f2,
        hy = z * f1 - x * f3,
        hz = x * f2 - y * f1,
        a = e1 * hx + e2 * hy + e3 * hz;
      if (abs(a) < 1e-12) return -1;
      const sx = ox - ax,
        sy = oy - ay,
        sz = oz - az,
        u = (sx * hx + sy * hy + sz * hz) / a;
      if (u < 0 || u > 1) return -1;
      const qx = sy * e3 - sz * e2,
        qy = sz * e1 - sx * e3,
        qz = sx * e2 - sy * e1,
        v = (x * qx + y * qy + z * qz) / a;
      if (v < 0 || u + v > 1) return -1;
      return (f1 * qx + f2 * qy + f3 * qz) / a;
    }
    return ujiBola(P, id, ox, oy, oz, ox + x * M, oy + y * M, oz + z * M, 0) ? Q[6] * M : -1;
  }
  function sinarPetak(P, ox, oy, oz, x, y, z, M) {
    let m = M;
    for (let s = 0; s < m; s += 2) {
      const e = min(s + 2, m),
        ax = ox + x * s,
        ay = oy + y * s,
        az = oz + z * s,
        bx = ox + x * e,
        by = oy + y * e,
        bz = oz + z * e;
      P.calon(
        min(ax, bx) - 0.001,
        min(ay, by) - 0.001,
        min(az, bz) - 0.001,
        max(ax, bx) + 0.001,
        max(ay, by) + 0.001,
        max(az, bz) + 0.001,
      );
      for (let k = 0; k < nK; k++) {
        if (matiG[P.grup(KAND[k])]) continue;
        const t = sinarSatu(P, KAND[k], ox, oy, oz, x, y, z, M);
        if (t >= 0 && t < m) {
          m = t;
          RJ = P.jenis(KAND[k]);
          Q[3] = 0;
        }
      }
    }
    return m;
  }
  let RJ = 0,
    matiG = new Uint8Array(1);

  // ---------- bentuk setempat untuk benda bergerak. isi: larik { p, i, jenis } atau { batang: [[ax,ay,az,bx,by,bz,r,jenis], ..] } ----------
  function bentuk(...isi) {
    const P = new Petak();
    let nT = 0,
      nC = 0;
    const I = isi.map(q => (q.g ? uraiGeo(q.g, q) : q));
    for (const q of I) {
      if (q.i) nT += q.i.length / 3;
      if (q.batang) nC += q.batang.length;
    }
    P.wadah(nT, nC);
    let t = 0,
      c = 0,
      x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9,
      R = 0;
    const lihat = (x, y, z, r) => {
      x0 = min(x0, x - r);
      x1 = max(x1, x + r);
      z0 = min(z0, z - r);
      z1 = max(z1, z + r);
      R = max(R, sqrt(x * x + y * y + z * z) + r);
    };
    for (const q of I) {
      if (q.i)
        for (let k = 0; k < q.i.length; k += 3, t++) {
          for (let j = 0; j < 3; j++) {
            const v = q.i[k + j] * 3;
            P.T[t * 9 + j * 3] = q.p[v];
            P.T[t * 9 + j * 3 + 1] = q.p[v + 1];
            P.T[t * 9 + j * 3 + 2] = q.p[v + 2];
            lihat(q.p[v], q.p[v + 1], q.p[v + 2], 0);
          }
          P.JT[t] = q.j ? q.j[k / 3] : kode(q.jenis);
        }
      if (q.batang)
        for (const b of q.batang) {
          P.C.set(b.slice(0, 7), c * 7);
          P.JC[c++] = kode(b[7]);
          lihat(b[0], b[1], b[2], b[6]);
          lihat(b[3], b[4], b[5], b[6]);
        }
    }
    if (!(R > 0)) {
      x0 = z0 = 0;
      x1 = z1 = 0;
    }
    P.jari = R;
    const s = 2;
    return P.susun(
      x0 - 0.01,
      z0 - 0.01,
      max(1, ceil((x1 - x0 + 0.02) / s)),
      max(1, ceil((z1 - z0 + 0.02) / s)),
      s,
    );
  }

  // Geo dari bangunan/index.js: { p, i, c, w }. c.a = bahan. Batang (.5) di sana hanya garis sumbu yang ditebalkan kartu grafis, segitiganya tidak berluas, jadi di sini dijadikan batang bulat asli.
  // Tidak ikut: bukaan .41 sampai .45 (tempelan 14 mm di depan dinding), daun pot .186 ke atas, dan bidang bayangan kendaraan (hanya kalau kendaraan = 1, k > .7)
  function uraiGeo(g, o = {}) {
    const { p, i, c, w } = g,
      a = o.dari || 0,
      b = min(o.sampai ?? i.length / 3, i.length / 3),
      ix = [],
      j = [],
      batang = [];
    let q0 = -1;
    for (let t = a; t < b; t++) {
      const v = i[t * 3],
        k = c[v * 4 + 3],
        paksa = o.jenis && o.jenis(t);
      if (paksa === null) continue;
      if (abs(k - 0.5) < 0.04) {
        const m = min(v, i[t * 3 + 1], i[t * 3 + 2]);
        if (m === q0) continue;
        q0 = m;
        const B = m * 3,
          A = B + 6,
          r = w[m * 2],
          R = c[m * 4],
          H = R - c[m * 4 + 2],
          L = batang[batang.length - 1];
        if (
          L &&
          L[0] === p[A] &&
          L[1] === p[A + 1] &&
          L[2] === p[A + 2] &&
          L[3] === p[B] &&
          L[4] === p[B + 1] &&
          L[5] === p[B + 2]
        )
          continue;
        batang.push([
          p[A],
          p[A + 1],
          p[A + 2],
          p[B],
          p[B + 1],
          p[B + 2],
          r,
          paksa ||
            (o.batang
              ? o.batang
              : r < 0.01
                ? 'kabel'
                : H > 0.06
                  ? 'kayu'
                  : H > 0.02 && r > 0.08 && R > 0.5
                    ? 'keras'
                    : 'baja'),
        ]);
        continue;
      }
      if ((k > 0.4 && k < 0.46) || (k > 0.1845 && k < 0.2) || (o.kendaraan && k > 0.7)) continue;
      ix.push(v, i[t * 3 + 1], i[t * 3 + 2]);
      const s = k > 0.008 && k < 0.031 ? ((k - 0.01) / 0.004) | 0 : -1;
      j.push(
        kode(
          paksa ||
            (o.kendaraan
              ? k > 0.3 && k < 0.4
                ? 'keras'
                : 'baja'
              : k >= 0.85
                ? 'seng'
                : s === 2 || s === 4
                  ? 'kayu'
                  : (k > 0.1 && k < 0.14) || k === 0.3
                    ? 'baja'
                    : k > 0.149 && k < 0.16
                      ? 'daun'
                      : k > 0.165 && k < 0.1765
                        ? 'kayu'
                        : 'keras'),
        ),
      );
    }
    return { p, i: Uint32Array.from(ix), j: Uint8Array.from(j), batang };
  }

  function buat(opsi = {}) {
    const sel = opsi.sel || 2,
      PT = opsi.petak || 16,
      batas = opsi.batas || 500,
      MAKS = opsi.simpan || 48,
      tinggi = opsi.tinggi || null,
      air = opsi.air || null,
      NP = ceil((batas * 2) / PT),
      X0 = (-NP * PT) / 2,
      NS = ceil(PT / sel),
      TIPIS = 0.02;
    let blok = [],
      total = 0,
      kecil = null,
      mulai = null,
      isi = null,
      tahap = 0,
      bi = 0,
      bt = 0,
      lengkap = false,
      jamP = 0;
    const petak = new Map(),
      gudang = [],
      kel = new Map([['', 0]]),
      bergerak = new Map(),
      daftar = [];
    let dekatG = [],
      dobel = null,
      pakaiDekat = false;
    matiG = matiG.length < 64 ? new Uint8Array(64) : matiG;
    const MATI = new Uint8Array(1024);
    const grup = n => {
        n = n || '';
        let g = kel.get(n);
        if (g === undefined) kel.set(n, (g = kel.size));
        return g;
      },
      ubah = () => {
        lengkap = false;
        tahap = 0;
        bi = bt = 0;
        for (const P of petak.values()) gudang.push(P);
        petak.clear();
      };
    const H = { segitiga: 0, batang: 0, petakDibuat: 0, msPetak: 0, msSiap: 0 };
    const siram = () => {
        if (!kecil) return;
        for (const [G, q] of kecil) {
          if (q.i.length)
            blok.push({
              p: Float32Array.from(q.p),
              i: Uint32Array.from(q.i),
              j: Uint8Array.from(q.j),
              n: q.i.length / 3,
              G,
            });
          if (q.c.length)
            blok.push({ c: Float32Array.from(q.c), j: Uint8Array.from(q.jc), n: q.jc.length, G });
        }
        kecil = null;
      },
      kecilnya = G => {
        kecil ||= new Map();
        let q = kecil.get(G);
        if (!q) kecil.set(G, (q = { p: [], i: [], j: [], c: [], jc: [] }));
        return q;
      };
    const T = { hitung: H, jenis: NAMA, wadah };
    T.tambah = (p, i, o = {}) => {
      const a = (o.dari || 0) * 3,
        b = min(i.length, (o.sampai ?? i.length / 3) * 3),
        G = grup(o.kelompok),
        fj = typeof o.jenis === 'function' ? o.jenis : null;
      let I,
        j = null;
      if (o.buang || fj) {
        const L = [],
          jj = [];
        for (let t = a; t < b; t += 3) {
          if (o.buang && o.buang(t / 3)) continue;
          L.push(i[t], i[t + 1], i[t + 2]);
          if (fj) jj.push(kode(fj(t / 3)));
        }
        I = Uint32Array.from(L);
        if (fj) j = Uint8Array.from(jj);
      } else I = i.subarray ? i.subarray(a, b) : Uint32Array.from(a || b < i.length ? i.slice(a, b) : i);
      blok.push({
        p: p.subarray ? p : Float32Array.from(p),
        i: I,
        j,
        J: fj ? 0 : kode(o.jenis),
        n: I.length / 3,
        G,
      });
      ubah();
      return T;
    };
    T.batang = (ax, ay, az, bx, by, bz, r, jenis, k) => {
      const q = kecilnya(grup(k));
      q.c.push(ax, ay, az, bx, by, bz, r);
      q.jc.push(kode(jenis || 'baja'));
      ubah();
      return T;
    };
    T.kotak = (x, y, z, w, h, d, putar = 0, jenis, k) => {
      const q = kecilnya(grup(k)),
        c = Math.cos(putar),
        s = Math.sin(putar),
        o = q.p.length / 3;
      for (let n = 0; n < 8; n++) {
        const u = (n & 1 ? 0.5 : -0.5) * w,
          v = (n & 4 ? 0.5 : -0.5) * d;
        q.p.push(x + c * u - s * v, y + (n & 2 ? h : 0), z + s * u + c * v);
      }
      for (const n of [
        0, 1, 3, 0, 3, 2, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 3, 7, 1,
        7, 5,
      ])
        q.i.push(o + n);
      for (let n = 0; n < 12; n++) q.j.push(kode(jenis));
      ubah();
      return T;
    };
    T.geo = (g, o = {}) => {
      const u = uraiGeo(g, o),
        G = grup(o.kelompok);
      if (u.i.length) blok.push({ p: Float32Array.from(u.p), i: u.i, j: u.j, n: u.i.length / 3, G });
      if (u.batang.length) {
        const c = new Float32Array(u.batang.length * 7),
          j = new Uint8Array(u.batang.length);
        u.batang.forEach((b, k) => {
          for (let q = 0; q < 7; q++) c[k * 7 + q] = b[q];
          j[k] = kode(b[7]);
        });
        blok.push({ c, j, n: j.length, G });
      }
      ubah();
      return T;
    };
    T.kosongkan = k => {
      if (k === undefined) {
        blok = [];
        kecil = null;
        bergerak.clear();
        daftar.length = dekatG.length = 0;
      } else {
        const G = grup(k);
        blok = blok.filter(b => b.G !== G);
        if (kecil) kecil.delete(G);
      }
      ubah();
      return T;
    };
    T.nyala = (k, ya) => {
      MATI[grup(k)] = ya ? 0 : 1;
    }; // mematikan sementara satu kelompok, misal tiang gerbang di luar mode lomba

    // Bagian 1: tiap benda dicatat di petak 16 m yang ditimpanya (hanya nomornya). siap(ms) boleh dicicil. Hasil true = selesai
    T.siap = ms => {
      if (lengkap) return true;
      const t0 = jam();
      siram();
      if (!tahap) {
        total = 0;
        H.segitiga = H.batang = 0;
        for (const b of blok) {
          b.dari = total;
          total += b.n;
          if (b.c) H.batang += b.n;
          else H.segitiga += b.n;
        }
        mulai = new Int32Array(NP * NP + 1);
        tahap = 1;
        bi = bt = 0;
      }
      while (tahap < 3) {
        for (; bi < blok.length; bi++, bt = 0) {
          const b = blok[bi],
            { p, i, c, n } = b;
          for (; bt < n; bt++) {
            if (ms !== undefined && !(bt & 4095) && jam() - t0 > ms) {
              H.msSiap += jam() - t0;
              if (bt || bi) return false;
            }
            let x0, x1, z0, z1;
            if (c) {
              const o = bt * 7,
                r = c[o + 6];
              x0 = min(c[o], c[o + 3]) - r;
              x1 = max(c[o], c[o + 3]) + r;
              z0 = min(c[o + 2], c[o + 5]) - r;
              z1 = max(c[o + 2], c[o + 5]) + r;
            } else {
              const u = i[bt * 3] * 3,
                v = i[bt * 3 + 1] * 3,
                w = i[bt * 3 + 2] * 3;
              x0 = min(p[u], p[v], p[w]);
              x1 = max(p[u], p[v], p[w]);
              z0 = min(p[u + 2], p[v + 2], p[w + 2]);
              z1 = max(p[u + 2], p[v + 2], p[w + 2]);
            }
            const a0 = max(0, floor((x0 - X0) / PT)),
              a1 = min(NP - 1, floor((x1 - X0) / PT)),
              b0 = max(0, floor((z0 - X0) / PT)),
              b1 = min(NP - 1, floor((z1 - X0) / PT));
            for (let k = b0; k <= b1; k++)
              for (let j = a0; j <= a1; j++) {
                const q = k * NP + j;
                if (tahap === 1) mulai[q + 1]++;
                else isi[letak[q]++] = b.dari + bt;
              }
          }
        }
        if (tahap === 1) {
          for (let k = 0; k < NP * NP; k++) mulai[k + 1] += mulai[k];
          isi = new Int32Array(mulai[NP * NP]);
          letak = mulai.slice(0, NP * NP);
        }
        tahap++;
        bi = bt = 0;
      }
      letak = null;
      lengkap = true;
      H.msSiap += jam() - t0;
      return true;
    };
    let letak = null;
    T.sudah = () => lengkap;
    // Bagian 2: satu petak disalin dan dibagi sel, hanya saat drone mendekat. Yang paling lama tidak dipakai didaur ulang
    function ambil(i, j) {
      if (i < 0 || j < 0 || i >= NP || j >= NP) return null;
      if (!lengkap) {
        if (pakaiDekat) return null;
        T.siap();
      }
      const q = j * NP + i,
        a = mulai[q],
        b = mulai[q + 1];
      if (a === b) return null;
      let P = petak.get(q);
      if (P) {
        P.pakai = ++jamP;
        return P;
      }
      const t0 = jam();
      if (gudang.length) P = gudang.pop();
      else if (petak.size < MAKS) P = new Petak();
      else {
        let m = Infinity,
          k = -1;
        for (const [n, e] of petak)
          if (e.pakai < m) {
            m = e.pakai;
            k = n;
          }
        P = petak.get(k);
        petak.delete(k);
      }
      let nT = 0,
        nC = 0,
        bl = 0;
      for (let k = a; k < b; k++) {
        while (isi[k] >= blok[bl].dari + blok[bl].n) bl++;
        if (blok[bl].c) nC++;
        else nT++;
      }
      P.wadah(nT, nC);
      let t = 0,
        c = 0;
      bl = 0;
      for (let k = a; k < b; k++) {
        while (isi[k] >= blok[bl].dari + blok[bl].n) bl++;
        const B = blok[bl],
          n = isi[k] - B.dari,
          J = B.j ? B.j[n] : B.J;
        if (B.c) {
          for (let e = 0; e < 7; e++) P.C[c * 7 + e] = B.c[n * 7 + e];
          P.JC[c] = J;
          P.GC[c++] = B.G;
        } else {
          const o = t * 9,
            D = P.T,
            p = B.p;
          for (let e = 0; e < 3; e++) {
            const v = B.i[n * 3 + e] * 3;
            D[o + e * 3] = p[v];
            D[o + e * 3 + 1] = p[v + 1];
            D[o + e * 3 + 2] = p[v + 2];
          }
          const x = D[o + 3] - D[o],
            y = D[o + 4] - D[o + 1],
            z = D[o + 5] - D[o + 2],
            u = D[o + 6] - D[o],
            v = D[o + 7] - D[o + 1],
            w = D[o + 8] - D[o + 2],
            l = (y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2;
          if (l < 1e-14) continue;
          P.JT[t] = J;
          P.GT[t++] = B.G;
        }
      }
      P.nT = t;
      P.susun(X0 + i * PT, X0 + j * PT, NS, NS, sel);
      P.pakai = ++jamP;
      petak.set(q, P);
      const dt = jam() - t0;
      H.petakDibuat++;
      H.msPetak += dt;
      H.petakTerlama = max(H.petakTerlama || 0, dt);
      return P;
    }
    // Drone kedua: punya daftar benda bergerak sendiri. T.dekatBagi mengisinya (diri = nomor badan sendiri yang dilewati), T.tukar memakainya selama langkahnya dan mengembalikan daftar yang lama, T.hangat menyiapkan paling banyak satu petak
    T.diri = -1;
    T.dekatBagi = (x, y, z, L, diri) => {
      L.length = 0;
      for (const b of daftar) {
        if (!b.ada || b.id === diri) continue;
        const r = b.P.jari + 4,
          X = b.x - x,
          Y = b.y - y,
          Z = b.z - z;
        if (X * X + Y * Y + Z * Z < r * r) L.push(b);
      }
    };
    T.tukar = L => {
      const a = dekatG;
      dobel = dobel ? null : a;
      dekatG = L;
      return a;
    };
    T.hangat = (x, z) => {
      if (!lengkap) return;
      const a = floor((x - 3 - X0) / PT),
        c = floor((z - 3 - X0) / PT),
        b = floor((x + 3 - X0) / PT),
        d = floor((z + 3 - X0) / PT);
      for (let j = c; j <= d; j++)
        for (let i = a; i <= b; i++)
          if (
            i >= 0 &&
            j >= 0 &&
            i < NP &&
            j < NP &&
            !petak.has(j * NP + i) &&
            mulai[j * NP + i] < mulai[j * NP + i + 1]
          ) {
            ambil(i, j);
            return;
          }
    };
    // Benda bergerak hanya ikut diperiksa kalau jaraknya ke drone di bawah jari-jarinya + 4 m
    T.dekat = (x, y, z, vx = 0, vz = 0) => {
      pakaiDekat = true;
      T.dekatBagi(x, y, z, dekatG, T.diri);
      if (!lengkap) {
        T.siap(2);
        return false;
      }
      const a = floor((x - X0) / PT),
        c = floor((z - X0) / PT),
        u = floor((x + vx * 0.9 - X0) / PT),
        v = floor((z + vz * 0.9 - X0) / PT),
        perlu = (i, j) =>
          i >= 0 &&
          j >= 0 &&
          i < NP &&
          j < NP &&
          mulai[j * NP + i] < mulai[j * NP + i + 1] &&
          !petak.has(j * NP + i);
      let bi = 0,
        bj = 0,
        m = 1e9;
      for (let j = c - 1; j <= c + 1; j++)
        for (let i = a - 1; i <= a + 1; i++)
          if (perlu(i, j)) {
            const d = max(abs((i + 0.5) * PT + X0 - x), abs((j + 0.5) * PT + X0 - z));
            if (d < m) {
              m = d;
              bi = i;
              bj = j;
            }
          }
      if (m < 1e9) {
        ambil(bi, bj);
        return false;
      }
      if (perlu(u, v)) {
        ambil(u, v);
        return false;
      }
      return true;
    };

    // ---------- benda bergerak ----------
    T.gerak = (id, P) => {
      let b = bergerak.get(id);
      if (!P) {
        if (b) {
          bergerak.delete(id);
          daftar.splice(daftar.indexOf(b), 1);
          const k = dekatG.indexOf(b);
          if (k >= 0) dekatG.splice(k, 1);
        }
        return T;
      }
      if (!(P instanceof Petak)) P = bentuk(P);
      if (!b) {
        b = {
          id,
          P,
          ada: false,
          x: 0,
          y: 0,
          z: 0,
          w: 0,
          c: 1,
          s: 0,
          m: 0,
          x0: 0,
          y0: 0,
          z0: 0,
          c0: 1,
          s0: 0,
          m0: 0,
          tx: 0,
          ty: 0,
          tz: 0,
          tw: 0,
          tm: 0,
          sisa: 0,
          sisa0: 0,
          diam: 9,
          vx: 0,
          vy: 0,
          vz: 0,
          vw: 0,
        };
        bergerak.set(id, b);
        daftar.push(b);
      }
      b.P = P;
      return T;
    };
    const samakan = b => {
      b.x0 = b.x;
      b.y0 = b.y;
      b.z0 = b.z;
      b.c0 = b.c;
      b.s0 = b.s;
      b.m0 = b.m;
    };
    T.letak = (id, x, y, z, yaw = 0, landai = 0, dt = 0) => {
      const b = bergerak.get(id);
      if (!b) return;
      if (!Number.isFinite(x)) {
        b.ada = false;
        return;
      }
      if (b.ada && b.sisa > 0 && b.sisa === b.sisa0) {
        b.x = b.tx;
        b.y = b.ty;
        b.z = b.tz;
        b.w = b.tw;
        b.m = b.tm;
        b.c = Math.cos(b.w);
        b.s = Math.sin(b.w);
        samakan(b);
      } // tidak dilangkahkan karena jauh dari drone: tetap ikut, supaya saat mendekat lajunya benar
      const X = x - b.x,
        Y = y - b.y,
        Z = z - b.z,
        jauh = !b.ada || X * X + Y * Y + Z * Z > 36;
      let W = yaw - b.w;
      W -= Math.round(W / 6.283185307) * 6.283185307;
      b.tx = x;
      b.ty = y;
      b.tz = z;
      b.tw = b.w + W;
      b.tm = landai;
      b.diam = 0;
      if (jauh || dt <= 0) {
        samakan(b);
        b.x = x;
        b.y = y;
        b.z = z;
        b.w = b.tw;
        b.c = Math.cos(b.w);
        b.s = Math.sin(b.w);
        b.m = landai;
        b.sisa = 0;
        if (jauh) {
          samakan(b);
          b.vx = b.vy = b.vz = b.vw = 0;
        }
        b.ada = true;
        return;
      }
      b.vx = X / dt;
      b.vy = Y / dt;
      b.vz = Z / dt;
      b.vw = W / dt;
      b.sisa = b.sisa0 = dt;
    };
    T.langkah = h => {
      for (const b of pakaiDekat ? dekatG : daftar) {
        if (!b.ada || (dobel && dobel.includes(b))) continue;
        samakan(b);
        if (b.sisa <= 1e-9) {
          if (++b.diam > 6) b.vx = b.vy = b.vz = b.vw = 0;
          continue;
        }
        const f = min(1, h / b.sisa);
        b.x += (b.tx - b.x) * f;
        b.y += (b.ty - b.y) * f;
        b.z += (b.tz - b.z) * f;
        b.w += (b.tw - b.w) * f;
        b.m += (b.tm - b.m) * f;
        b.c = Math.cos(b.w);
        b.s = Math.sin(b.w);
        b.sisa -= h;
      }
    };
    const lajunya = (q, b) => {
      q.vx = b.vx - b.vw * (q.z - b.z);
      q.vy = b.vy;
      q.vz = b.vz + b.vw * (q.x - b.x);
    };

    // ---------- pertanyaan ----------
    const tepiTanah = (o, x, y, z, bx, by, bz, r) => {
      const g = tinggi(bx, bz);
      if (by - r >= g + 0.5) return;
      const e = 0.15,
        u = (tinggi(bx - e, bz) - tinggi(bx + e, bz)) / (2 * e),
        v = (tinggi(bx, bz - e) - tinggi(bx, bz + e)) / (2 * e),
        l = 1 / sqrt(u * u + v * v + 1),
        d = r - (by - g) * l;
      if (d > 0) {
        const k = max(0, r - d);
        catat(o, bx - u * l * k, by - l * k, bz - v * l * k, u * l, l, v * l, d, 1, 'tanah', 1, null);
      }
    };
    // Bola berjari r yang bergeser dari a ke b dalam langkah ini (a = b untuk diam). Hasil = banyaknya sentuhan
    T.sentuh = (ax, ay, az, bx, by, bz, r, o) => {
      o.n = 0;
      const x0 = min(ax, bx) - r,
        y0 = min(ay, by) - r,
        z0 = min(az, bz) - r,
        x1 = max(ax, bx) + r,
        y1 = max(ay, by) + r,
        z1 = max(az, bz) + r,
        i0 = floor((x0 - X0) / PT),
        i1 = floor((x1 - X0) / PT),
        j0 = floor((z0 - X0) / PT),
        j1 = floor((z1 - X0) / PT);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const P = ambil(i, j);
          if (!P || !P.calon(x0, y0, z0, x1, y1, z1)) continue;
          for (let k = 0; k < nK; k++) {
            const id = KAND[k];
            if (MATI[P.grup(id)] || !ujiBola(P, id, ax, ay, az, bx, by, bz, r)) continue;
            catat(o, Q[0], Q[1], Q[2], Q[3], Q[4], Q[5], Q[7], Q[6], NAMA[P.jenis(id)], QM, null);
          }
        }
      const D = pakaiDekat ? dekatG : daftar;
      for (let g = 0; g < D.length; g++) {
        const b = D[g],
          P = b.P;
        if (!b.ada) continue;
        const X = bx - b.x,
          Y = by - b.y,
          Z = bz - b.z,
          R = P.jari + r + 2;
        if (X * X + Y * Y + Z * Z > R * R) continue;
        const u = ax - b.x0,
          w = az - b.z0,
          lx = b.c0 * u + b.s0 * w,
          lz = -b.s0 * u + b.c0 * w,
          ly = ay - b.y0 - lx * b.m0,
          mx = b.c * X + b.s * Z,
          mz = -b.s * X + b.c * Z,
          my = Y - mx * b.m;
        if (
          !P.calon(
            min(lx, mx) - r,
            min(ly, my) - r,
            min(lz, mz) - r,
            max(lx, mx) + r,
            max(ly, my) + r,
            max(lz, mz) + r,
          )
        )
          continue;
        for (let k = 0; k < nK; k++) {
          if (!ujiBola(P, KAND[k], lx, ly, lz, mx, my, mz, r)) continue;
          const m = QM,
            d = Q[7],
            t = Q[6],
            nx = Q[3] - b.m * Q[4],
            l = 1 / sqrt(nx * nx + Q[4] * Q[4] + Q[5] * Q[5]),
            q = catat(
              o,
              b.c * Q[0] - b.s * Q[2] + b.x,
              Q[1] + Q[0] * b.m + b.y,
              b.s * Q[0] + b.c * Q[2] + b.z,
              (b.c * nx - b.s * Q[5]) * l,
              Q[4] * l,
              (b.s * nx + b.c * Q[5]) * l,
              d,
              t,
              NAMA[P.jenis(KAND[k])],
              m,
              b.id,
            );
          if (q) lajunya(q, b);
        }
      }
      if (tinggi) tepiTanah(o, ax, ay, az, bx, by, bz, r);
      saring(o);
      return selesai(o);
    };
    // Cakram baling-baling: poros c, sumbu satuan u, jari-jari R. d = geseran poros selama langkah ini (supaya kawat tidak terlompati saat naik turun cepat)
    T.cakram = (x, y, z, ux, uy, uz, R, o, dx = 0, dy = 0, dz = 0) => {
      o.n = 0;
      const e = R + TIPIS,
        x0 = min(x, x - dx) - e,
        y0 = min(y, y - dy) - e,
        z0 = min(z, z - dz) - e,
        x1 = max(x, x - dx) + e,
        y1 = max(y, y - dy) + e,
        z1 = max(z, z - dz) + e,
        i0 = floor((x0 - X0) / PT),
        i1 = floor((x1 - X0) / PT),
        j0 = floor((z0 - X0) / PT),
        j1 = floor((z1 - X0) / PT);
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const P = ambil(i, j);
          if (!P || !P.calon(x0, y0, z0, x1, y1, z1)) continue;
          pasangCakram(x, y, z, ux, uy, uz, dx, dy, dz);
          for (let k = 0; k < nK; k++)
            if (!MATI[P.grup(KAND[k])] && ujiCakram(P, KAND[k], R)) hasilCakram(o, P, KAND[k], R, null);
        }
      const D = pakaiDekat ? dekatG : daftar;
      for (let g = 0; g < D.length; g++) {
        const b = D[g],
          P = b.P;
        if (!b.ada) continue;
        const X = x - b.x,
          Y = y - b.y,
          Z = z - b.z,
          Q = P.jari + R + 1;
        if (X * X + Y * Y + Z * Z > Q * Q) continue;
        const lx = b.c * X + b.s * Z,
          lz = -b.s * X + b.c * Z,
          ly = Y - lx * b.m,
          ex = dx - (b.x - b.x0),
          ey = dy - (b.y - b.y0),
          ez = dz - (b.z - b.z0),
          fx = b.c * ex + b.s * ez,
          fz = -b.s * ex + b.c * ez;
        if (
          !P.calon(
            min(lx, lx - fx) - e,
            min(ly, ly - ey) - e,
            min(lz, lz - fz) - e,
            max(lx, lx - fx) + e,
            max(ly, ly - ey) + e,
            max(lz, lz - fz) + e,
          )
        )
          continue;
        pasangCakram(lx, ly, lz, b.c * ux + b.s * uz, uy, -b.s * ux + b.c * uz, fx, ey, fz);
        for (let k = 0; k < nK; k++) if (ujiCakram(P, KAND[k], R)) hasilCakram(o, P, KAND[k], R, b);
      }
      if (tinggi) {
        const g = tinggi(x, z),
          m = sqrt(max(0, 1 - uy * uy));
        if (y - m * R < g + 0.3 && m > 1e-4) {
          const f = uy / m,
            px = ux * f,
            pz = uz * f,
            py = -m,
            s = tinggi(x + px * R, z + pz * R) - (y + py * R);
          if (s > 0) {
            const q = catat(
              o,
              x + px * R,
              y + py * R,
              z + pz * R,
              -px,
              -py,
              -pz,
              min(R, s / m),
              1,
              'tanah',
              0,
              null,
            );
            if (q) {
              q.jejari = R - q.dalam;
              q.sx = uy * pz - uz * py;
              q.sy = uz * px - ux * pz;
              q.sz = ux * py - uy * px;
            }
          }
        }
      }
      return selesai(o);
    };
    function pasangCakram(x, y, z, ux, uy, uz, dx, dy, dz) {
      cx.x = x;
      cx.y = y;
      cx.z = z;
      cx.ux = ux;
      cx.uy = uy;
      cx.uz = uz;
      let ax, ay, az;
      if (abs(uy) > 0.9) {
        ax = uy;
        ay = -ux;
        az = 0;
      } else {
        ax = uz;
        ay = 0;
        az = -ux;
      }
      const l = 1 / sqrt(ax * ax + ay * ay + az * az);
      cx.ax = ax *= l;
      cx.ay = ay *= l;
      cx.az = az *= l;
      cx.bx = uy * az - uz * ay;
      cx.by = uz * ax - ux * az;
      cx.bz = ux * ay - uy * ax;
      const s = dx * ux + dy * uy + dz * uz;
      cx.lo = min(0, -s) - 0.003;
      cx.hi = max(0, -s) + 0.003;
      if (abs(s) > 0.003) {
        cx.g1 = (dx * ax + dy * ay + dz * az) / s;
        cx.g2 = (dx * cx.bx + dy * cx.by + dz * cx.bz) / s;
        const m = sqrt(cx.g1 * cx.g1 + cx.g2 * cx.g2);
        if (m * abs(s) > 0.5) {
          cx.g1 = cx.g2 = 0;
        }
      } else cx.g1 = cx.g2 = 0;
    }
    function hasilCakram(o, P, id, R, b) {
      let ex,
        ey,
        ez,
        rata = 0,
        x,
        y,
        z,
        nx,
        ny,
        nz;
      if (Q[10] > 1e-6) {
        const p = Q[8] / Q[10],
          q = Q[9] / Q[10];
        ex = cx.ax * p + cx.bx * q;
        ey = cx.ay * p + cx.by * q;
        ez = cx.az * p + cx.bz * q;
        nx = -ex;
        ny = -ey;
        nz = -ez;
      } else {
        ex = cx.ax;
        ey = cx.ay;
        ez = cx.az;
        rata = 1;
        nx = cx.ux;
        ny = cx.uy;
        nz = cx.uz;
        if (id < P.nT) {
          arahBidang(P.T, id * 9);
          const q = id * 9;
          nx = Q[3];
          ny = Q[4];
          nz = Q[5];
          const s = (cx.x - P.T[q]) * nx + (cx.y - P.T[q + 1]) * ny + (cx.z - P.T[q + 2]) * nz;
          if (s < 0) {
            nx = -nx;
            ny = -ny;
            nz = -nz;
          }
        }
      }
      x = cx.x + ex * Q[10];
      y = cx.y + ey * Q[10];
      z = cx.z + ez * Q[10];
      let sx = cx.uy * ez - cx.uz * ey,
        sy = cx.uz * ex - cx.ux * ez,
        sz = cx.ux * ey - cx.uy * ex;
      if (b) {
        let u = x,
          v = z;
        x = b.c * u - b.s * v + b.x;
        y += u * b.m + b.y;
        z = b.s * u + b.c * v + b.z;
        u = nx;
        v = nz;
        nx = b.c * u - b.s * v;
        nz = b.s * u + b.c * v;
        u = sx;
        v = sz;
        sx = b.c * u - b.s * v;
        sz = b.s * u + b.c * v;
      }
      const q = catat(o, x, y, z, nx, ny, nz, R - Q[10], 1, NAMA[P.jenis(id)], 0, b ? b.id : null);
      if (!q) return;
      q.sx = sx;
      q.sy = sy;
      q.sz = sz;
      q.jejari = Q[10];
      q.rata = rata;
      if (b) lajunya(q, b);
    }
    // Sinar dari o searah d, paling jauh maks. Hasil = jarak ke benda pertama, atau -1 kalau bebas. T.kena = jenis yang kena. Tanah tidak ikut
    T.sinar = (ox, oy, oz, dx, dy, dz, maks = 100) => {
      const l = sqrt(dx * dx + dy * dy + dz * dz) || 1,
        x = dx / l,
        y = dy / l,
        z = dz / l;
      let m = maks,
        j = 0;
      matiG = MATI;
      let s = 0;
      while (s < m) {
        const i = floor((ox + x * (s + 1e-6) - X0) / PT),
          k = floor((oz + z * (s + 1e-6) - X0) / PT);
        let e = m;
        if (abs(x) > 1e-9) e = min(e, (X0 + (i + (x > 0 ? 1 : 0)) * PT - ox) / x);
        if (abs(z) > 1e-9) e = min(e, (X0 + (k + (z > 0 ? 1 : 0)) * PT - oz) / z);
        if (e <= s) e = s + 1e-4;
        const P = ambil(i, k);
        if (P) {
          const t = sinarPetak(P, ox + x * s, oy + y * s, oz + z * s, x, y, z, min(e, m) - s + 1e-4) + s;
          if (t < min(e, m)) {
            m = t;
            j = RJ;
            break;
          }
        }
        s = e;
      }
      const D = pakaiDekat ? dekatG : daftar;
      matiG = MATI0;
      for (let g = 0; g < D.length; g++) {
        const b = D[g];
        if (!b.ada) continue;
        const X = ox - b.x,
          Y = oy - b.y,
          Z = oz - b.z,
          f = max(0, min(m, -(X * x + Y * y + Z * z))),
          A = X + x * f,
          B = Y + y * f,
          C = Z + z * f;
        if (A * A + B * B + C * C > b.P.jari * b.P.jari) continue;
        const lx = b.c * X + b.s * Z,
          lz = -b.s * X + b.c * Z,
          ux = b.c * x + b.s * z,
          uz = -b.s * x + b.c * z,
          uy = y - ux * b.m,
          t = sinarPetak(b.P, lx, Y - lx * b.m, lz, ux, uy, uz, m);
        if (t < m) {
          m = t;
          j = RJ;
        }
      }
      T.kena = NAMA[j];
      return j ? m : -1;
    };
    T.kena = '';
    const oL = wadah(1);
    T.lapang = (x, y, z, r) => {
      if (tinggi && y - r < tinggi(x, z)) return false;
      return !T.sentuh(x, y, z, x, y, z, r, oL);
    }; // benar kalau bola berjari r kosong sama sekali
    T.air = (x, z, y) => (air ? air(x, z, y) : undefined);
    T.tanah = tinggi;
    T.memori = () => {
      let b = 0;
      for (const q of blok)
        b += (q.p ? q.p.byteLength + q.i.byteLength : q.c.byteLength) + (q.j ? q.j.byteLength : 0);
      if (isi) b += isi.byteLength;
      for (const P of petak.values())
        b += P.T.byteLength + P.C.byteLength + P.isi.byteLength + P.mulai.byteLength + P.cap.byteLength;
      return b;
    };
    return T;
  }
  const MATI0 = new Uint8Array(1024);
  const API = { buat, bentuk, wadah, uraiGeo, JENIS: KODE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  akar.Tabrak = API;
})(typeof window !== 'undefined' ? window : globalThis);
