// Mode balapan: pemain lawan 4 drone bot di lintasan gerbang lewat celah yang memang ada di dunia (kolong jembatan, sela pilar, bawah kanopi). Satu nama global: Balap.
// Bl = Balap.pasang(o) murah: hanya tombol dan gaya. Lintasan, jaring, dan fisika bot dibuat saat layar pilih pertama kali dibuka, dan selama tidak balapan tidak ada yang berjalan.
//   o: scene, cam, engine, D dan K pemain, tinggi, tajuk, batas {batas,langit}, T (tabrak.js), misi(), bot(), jatuhP(), suara(), udara(), cahaya, dasar (letak drone.bin), lokasi, benih, catat
// Bot terbang dengan Kendali.buat dan batas mode S yang sama dengan pemain; ia hanya mengisi stik. Jalurnya dihitung sekali dan sudah diperiksa terhadap tabrak.js, jadi benturan nyata cukup dihitung saat bot keluar dari ruang bebas itu, dekat gerbang, atau dekat drone lain.
window.Balap = (() => {
  'use strict';
  const PI = Math.PI,
    { abs, min, max, sqrt, hypot, sin, cos, atan2, floor, sign } = Math,
    jepit = (v, a, b) => (v < a ? a : v > b ? b : v),
    bulat = a => a - PI * 2 * Math.round(a / (PI * 2));
  const JUMLAH = 4,
    SLOT = 11,
    DS = 1.5,
    PENALTI = 5,
    JEDA_JATUH = 2; // banyaknya bot, jarak antar titik jalur (m), detik penalti gerbang terlewat, detik sebelum kembali ke gerbang
  const WARNA = [
    ['Biru', '#2f7de0'],
    ['Kuning', '#f2c21c'],
    ['Hijau', '#2fb765'],
    ['Ungu', '#a65be0'],
    ['Merah', '#e04a3a'],
    ['Putih', '#e8e8e4'],
    ['Jingga', '#f08a24'],
    ['Toska', '#1fb5b0'],
    ['Merah muda', '#f07ab0'],
    ['Cokelat', '#8a5a36'],
    ['Hitam', '#30312f'],
    ['Nila', '#2b3f94'],
  ];
  // v laju jelajah, a percepatan di tikungan, r rem (m/s2), g goyangan garis, s peluang salah kecil per gerbang, m lama bereaksi saat mulai, t seberapa rapat menahan garis, c laju di celah sempit
  const TINGKAT = {
    ringan: {
      nama: 'Mudah',
      ket: 'Bot santai dan sering melebar. Cocok untuk belajar.',
      v: 6.7,
      a: 2.3,
      r: 1.8,
      g: 1,
      s: 0.22,
      m: [0.7, 1.5],
      t: 0.9,
      c: 0.72,
    },
    sedang: {
      nama: 'Sedang',
      ket: 'Bot cukup cepat, sesekali salah.',
      v: 9.9,
      a: 3.7,
      r: 2.8,
      g: 0.7,
      s: 0.11,
      m: [0.35, 0.8],
      t: 1.3,
      c: 0.86,
    },
    susah: {
      nama: 'Susah',
      ket: 'Bot hampir selalu di batas mode S dan jarang salah.',
      v: 12.5,
      a: 5.4,
      r: 4,
      g: 0.45,
      s: 0.04,
      m: [0.12, 0.35],
      t: 1.7,
      c: 0.97,
    },
  };
  // ---------- lintasan ----------
  // Tiap titik [x, z, tinggi dari tanah, lebar, tinggi bukaan, jenis]. Tiga angka saja = titik pandu tanpa gerbang. Jenis: k = gerbang kain bertiang, g = bingkai gantung di bawah jembatan atau atap. Titik pertama = garis mulai dan selesai.
  // Isinya di aset/lokasi/ID/tempat.js.
  const LINTASAN = window.Lokasi
    ? Object.fromEntries(Object.values(Lokasi.semua).map(t => [t.nama, t.lintasan]))
    : {};
  //AKHIR
  // kebalikan lengkung stik di kendali.js: letak stik supaya perintah yang sampai = v
  function balik(v, mati, e) {
    const s = sign(v);
    v = min(1, abs(v));
    if (v < 0.0045) return 0;
    let u = v;
    for (let i = 0; i < 5; i++) u -= (u * (1 - e + e * u * u) - v) / (1 - e + 3 * e * u * u);
    return s * (mati + jepit(u, 0, 1) * (0.97 - mati));
  }
  const jam = t => ((t / 60) | 0) + '.' + String(floor(t % 60)).padStart(2, '0') + ',' + floor((t * 10) % 10),
    rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  // ---------- jalur: garis lengkung lewat semua titik, digeser menjauhi benda, lalu diukur ruang bebasnya ----------
  function susunJalur(L, o) {
    const { T, tinggi, tajuk } = o,
      Q = L.titik.map(q => [q[0], tinggi(q[0], q[1]) + q[2], q[1]]),
      n = Q.length,
      X = [],
      Y = [],
      Z = [],
      ke = [];
    for (let k = 0; k < n; k++) {
      const P = [Q[(k + n - 1) % n], Q[k], Q[(k + 1) % n], Q[(k + 2) % n]],
        t = [0];
      for (let i = 1; i < 4; i++)
        t.push(
          t[i - 1] +
            sqrt(max(0.01, hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]))),
        );
      ke.push(X.length);
      for (let i = 0; i < 40; i++) {
        const u = t[1] + ((t[2] - t[1]) * i) / 40,
          w = [0, 1, 2].map(c => {
            const l = (a, b, i, j) => (a * (t[j] - u)) / (t[j] - t[i]) + (b * (u - t[i])) / (t[j] - t[i]),
              a1 = l(P[0][c], P[1][c], 0, 1),
              a2 = l(P[1][c], P[2][c], 1, 2),
              a3 = l(P[2][c], P[3][c], 2, 3),
              b1 = l(a1, a2, 0, 2),
              b2 = l(a2, a3, 1, 3);
            return l(b1, b2, 1, 2);
          });
        X.push(w[0]);
        Y.push(w[1]);
        Z.push(w[2]);
      }
    }
    const M = X.length,
      jr = [0];
    for (let i = 0; i < M; i++) {
      const j = (i + 1) % M;
      jr.push(jr[i] + hypot(X[j] - X[i], Y[j] - Y[i], Z[j] - Z[i]));
    }
    const panjang0 = jr[M],
      N = Math.round(panjang0 / DS),
      px = new Float64Array(N),
      py = new Float64Array(N),
      pz = new Float64Array(N);
    for (let i = 0, a = 0; i < N; i++) {
      const s = (i * panjang0) / N;
      while (jr[a + 1] < s) a++;
      const f = (s - jr[a]) / (jr[a + 1] - jr[a] || 1),
        b = (a + 1) % M;
      px[i] = X[a] + (X[b] - X[a]) * f;
      py[i] = Y[a] + (Y[b] - Y[a]) * f;
      pz[i] = Z[a] + (Z[b] - Z[a]) * f;
    }
    const G = [];
    L.titik.forEach((q, k) => {
      if (q.length > 3)
        G.push({
          i: Math.round((jr[ke[k]] / panjang0) * N) % N,
          L: q[3],
          T: q[4],
          jenis: q[5] || 'k',
          p: null,
          ket: q[6] || '',
        });
    });
    // kosong = bola berjari r di titik ini tidak menyentuh benda, daun, atau tanah
    const daun = (x, y, z, r) =>
      !!tajuk &&
      (tajuk.di(x, y, z) > 0 ||
        tajuk.di(x + r, y, z) > 0 ||
        tajuk.di(x - r, y, z) > 0 ||
        tajuk.di(x, y, z + r) > 0 ||
        tajuk.di(x, y, z - r) > 0 ||
        tajuk.di(x, y - r, z) > 0);
    const kosong = (x, y, z, r) =>
        y - r * 0.8 > tinggi(x, z) + 0.25 &&
        abs(x) < o.batas.batas - 12 &&
        abs(z) < o.batas.batas - 12 &&
        !daun(x, y, z, r) &&
        T.lapang(x, y, z, r),
      I = i => (i + N * 4) % N;
    const perlu = new Float32Array(N).fill(2.1);
    for (const g of G)
      for (let k = -3; k <= 3; k++)
        perlu[I(g.i + k)] = min(perlu[I(g.i + k)], max(1.2, min(g.L, g.T) / 2 - 0.1));
    if (L.sempit) for (let i = 0; i < N; i++) perlu[i] = min(perlu[i], L.sempit);
    const ux = new Float64Array(N),
      uy = new Float64Array(N),
      uz = new Float64Array(N),
      wx = new Float64Array(N),
      wy = new Float64Array(N),
      wz = new Float64Array(N);
    let geser = 0;
    for (let u = 0; u < 20; u++) {
      // mula-mula ruang 2,1 m dengan geseran lebar dan halus, lalu titik yang masih sempit didorong lagi lebih tajam
      const kasar = u < 5,
        LB = kasar ? 9 : u < 12 ? 6 : 4;
      if (u === 5) for (let i = 0; i < N; i++) perlu[i] = min(perlu[i], 1.55);
      let kena = 0;
      ux.fill(0);
      uy.fill(0);
      uz.fill(0);
      for (let i = 0; i < N; i++) {
        if (kosong(px[i], py[i], pz[i], perlu[i])) continue;
        kena++;
        const a = I(i - 2),
          b = I(i + 2),
          tx = px[b] - px[a],
          tz = pz[b] - pz[a],
          l = hypot(tx, tz) || 1,
          nx = -tz / l,
          nz = tx / l;
        let ok = false;
        for (const d of [0.5, 1, 1.6, 2.3, 3.2, 4.4, 6, 8, 11]) {
          for (const [s, t] of [
            [1, 0],
            [-1, 0],
            [0.7, 0.7],
            [-0.7, 0.7],
            [0, 1],
            [0.7, -0.7],
            [-0.7, -0.7],
            [0, -1],
          ])
            if (kosong(px[i] + nx * s * d, py[i] + t * d, pz[i] + nz * s * d, perlu[i])) {
              ux[i] = nx * s * d;
              uy[i] = t * d;
              uz[i] = nz * s * d;
              ok = true;
              break;
            }
          if (ok) break;
        }
      }
      if (!kena) break;
      geser++;
      for (let i = 0; i < N; i++) {
        let a = 0,
          b = 0,
          c = 0,
          m = 0;
        for (let k = -LB; k <= LB; k++) {
          const j = I(i + k),
            l = ux[j] || uy[j] || uz[j] ? 1 : kasar ? 0.35 : 0.12,
            w = (1 + cos((k * PI) / (LB + 1))) * l;
          a += ux[j] * w;
          b += uy[j] * w;
          c += uz[j] * w;
          m += w;
        }
        wx[i] = a / m;
        wy[i] = b / m;
        wz[i] = c / m;
      }
      for (let i = 0; i < N; i++) {
        px[i] += wx[i];
        py[i] += wy[i];
        pz[i] += wz[i];
      }
    }
    // ratakan naik turunnya (drone lambat mengubah laju turun), selama ruangnya tetap kosong
    for (let u = 0; u < 60; u++)
      for (let e = 0; e < N; e++) {
        const i = u & 1 ? N - 1 - e : e,
          r = min(perlu[i], 1.55);
        let y = 0;
        for (let k = 1; k < 6; k++) y += py[I(i - k)] + py[I(i + k)];
        y = py[i] + (y / 10 - py[i]) * 0.7;
        if (abs(y - py[i]) > 0.01 && kosong(px[i], y, pz[i], r)) py[i] = y;
        if (u < 20) {
          const x = (px[I(i - 1)] + px[I(i + 1)] + px[I(i - 2)] + px[I(i + 2)]) / 4,
            z = (pz[I(i - 1)] + pz[I(i + 1)] + pz[I(i - 2)] + pz[I(i + 2)]) / 4,
            a = px[i] + (x - px[i]) * 0.4,
            b = pz[i] + (z - pz[i]) * 0.4;
          if (kosong(a, py[i], b, r)) {
            px[i] = a;
            pz[i] = b;
          }
        }
      }
    // ruang bebas tiap titik, arah, lengkung
    const bebas = new Float32Array(N),
      lebar = new Float32Array(N),
      ax = new Float32Array(N),
      ay = new Float32Array(N),
      az = new Float32Array(N),
      kx = new Float32Array(N),
      kz = new Float32Array(N),
      kl = new Float32Array(N),
      jarak = new Float32Array(N + 1);
    for (let i = 0; i < N; i++) {
      const j = I(i + 1);
      jarak[i + 1] = jarak[i] + hypot(px[j] - px[i], py[j] - py[i], pz[j] - pz[i]);
      let r = 0;
      for (const c of [4.5, 3.4, 2.6, 2, 1.5, 1.1, 0.8, 0.5])
        if (kosong(px[i], py[i], pz[i], c)) {
          r = c;
          break;
        }
      bebas[i] = r;
    }
    for (let i = 0; i < N; i++) {
      const a = I(i - 1),
        b = I(i + 1),
        x = px[b] - px[a],
        y = py[b] - py[a],
        z = pz[b] - pz[a],
        l = hypot(x, y, z) || 1;
      ax[i] = x / l;
      ay[i] = y / l;
      az[i] = z / l;
    }
    for (let i = 0; i < N; i++) {
      const a = I(i - 3),
        b = I(i + 3),
        d = 6 * DS;
      kx[i] = (ax[b] - ax[a]) / d;
      kz[i] = (az[b] - az[a]) / d;
      kl[i] = hypot(kx[i], kz[i], ((ay[b] - ay[a]) / d) * 0.6);
    }
    for (const g of G) {
      const i = g.i;
      g.p = [px[i], py[i], pz[i]];
      const l = hypot(ax[i], az[i]) || 1;
      g.ax = ax[i] / l;
      g.az = az[i] / l;
      g.nx = -g.az;
      g.nz = g.ax;
      g.s = jarak[i];
    } // n = kanan arah terbang
    for (let i = 0; i < N; i++) {
      let r = 9;
      for (let k = -5; k <= 5; k++) r = min(r, bebas[I(i + k)]);
      lebar[i] = max(0, r - 0.95);
    }
    for (const g of G)
      for (let k = -7; k <= 5; k++) {
        const j = I(g.i + k);
        lebar[j] = min(lebar[j], max(0.1, g.L / 2 - 1.25));
      }
    for (let u = 0; u < 2; u++)
      for (let e = 0; e < N * 2; e++) {
        const i = u ? I(N * 2 - e) : e % N,
          a = I(u ? i + 1 : i - 1);
        lebar[i] = min(lebar[i], lebar[a] + 0.16);
      } // melebar dan menyempit pelan-pelan
    let sempit = 9;
    for (let i = 0; i < N; i++) sempit = min(sempit, bebas[i]);
    return {
      N,
      px,
      py,
      pz,
      ax,
      ay,
      az,
      kx,
      kz,
      kl,
      bebas,
      lebar,
      jarak,
      panjang: jarak[N],
      G,
      sempit,
      geser,
      kosong,
      I,
    };
  }

  // ---------- jaring ----------
  const TEDUH =
    'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caTerang(vec3 n,float t,float l){return vec3(.62)*max(dot(n,sunDir),0.)*t+vec3(.4)*l;}vec3 caPasang(vec3 w,vec3 L){return 1.-pow(1.-clamp(w,0.,.985),L);}';
  class Jaring {
    // pipa bersegi delapan dan papan tipis; k = nomor gerbang, a = 1 kain yang ikut menyala
    constructor() {
      this.p = [];
      this.n = [];
      this.w = [];
      this.g = [];
      this.ix = [];
      this.batang = [];
      this.kp = [];
      this.ki = [];
    }
    titik(p, n, w, k, a) {
      this.p.push(...p);
      this.n.push(...n);
      this.w.push(...w);
      this.g.push(k, a);
      return this.p.length / 3 - 1;
    }
    pipa(A, B, r, w, k, padat = 'baja') {
      const d = B.map((v, i) => v - A[i]),
        l = hypot(...d) || 1,
        u = d.map(v => v / l),
        h = abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
        s = [u[1] * h[2] - u[2] * h[1], u[2] * h[0] - u[0] * h[2], u[0] * h[1] - u[1] * h[0]],
        m = hypot(...s),
        a = s.map(v => v / m),
        b = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]],
        n = 8,
        o = this.p.length / 3;
      for (let i = 0; i < n; i++) {
        const t = (i / n) * PI * 2,
          N = a.map((v, j) => v * cos(t) + b[j] * sin(t));
        this.titik(
          A.map((v, j) => v + N[j] * r),
          N,
          w,
          k,
          0,
        );
        this.titik(
          B.map((v, j) => v + N[j] * r),
          N,
          w,
          k,
          0,
        );
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.ix.push(o + i * 2, o + i * 2 + 1, o + j * 2 + 1, o + i * 2, o + j * 2 + 1, o + j * 2);
      }
      if (padat) this.batang.push([...A, ...B, r, padat]);
    }
    papan(a, b, c, d, w, k, nyala, padat = true) {
      const u = b.map((v, i) => v - a[i]),
        v = d.map((e, i) => e - a[i]),
        n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = hypot(...n) || 1;
      for (const s of [1, -1]) {
        const N = n.map(e => (e / l) * s),
          i = this.titik(a, N, w, k, nyala);
        this.titik(b, N, w, k, nyala);
        this.titik(c, N, w, k, nyala);
        this.titik(d, N, w, k, nyala);
        s > 0
          ? this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3)
          : this.ix.push(i, i + 2, i + 1, i, i + 3, i + 2);
      }
      if (padat) {
        const i = this.kp.length / 3;
        this.kp.push(...a, ...b, ...c, ...d);
        this.ki.push(i, i + 1, i + 2, i, i + 2, i + 3);
      }
    }
  }

  function pasang(o) {
    const B = BABYLON,
      V = B.Vector3,
      { scene, cam, engine, D, K, tinggi, T: Tb, catat = () => {} } = o,
      $ = id => document.getElementById(id),
      kunci = window.Lokasi ? Lokasi.kunci('drone-balap') : 'drone-balap',
      daftar = LINTASAN[o.lokasi] || [];
    if (!daftar.length || !Tb || !window.Jatuh) return null;
    let ingat = { l: daftar[0].id, t: 'ringan', p: 1, rekor: {} };
    try {
      ingat = { ...ingat, ...JSON.parse(localStorage.getItem(kunci) || '{}') };
    } catch {}
    if (!daftar.some(l => l.id === ingat.l)) ingat.l = daftar[0].id;
    if (!TINGKAT[ingat.t]) ingat.t = 'sedang';
    if (ingat.j !== 'tempur' || !window.Tempur) ingat.j = 'biasa';
    ingat.rekor = ingat.rekor || {};
    const simpan = () => {
        try {
          localStorage.setItem(kunci, JSON.stringify(ingat));
        } catch {}
      },
      kunciRekor = () => ingat.l + '/' + ingat.t + '/' + ingat.p + (ingat.j === 'tempur' ? '/tempur' : '');
    let benih = (o.benih ?? Date.now() ^ (performance.now() * 1000)) | 0;
    const R = () => {
        benih = (benih + 0x6d2b79f5) | 0;
        let t = Math.imul(benih ^ (benih >>> 15), 1 | benih);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      acak = (a, b) => a + (b - a) * R();
    const BL = {
      fase: '',
      waktu: 0,
      urutan: [],
      laporan: null,
      get aktif() {
        return !!BL.fase;
      },
      get jalur() {
        return jal;
      },
      bot: [],
      pemain: null,
    }; // fase: '' tidak balapan, 'hitung' mundur, 'lomba', 'selesai' (pemain sudah finis atau semua selesai)
    const jalur = {};
    let jal = null,
      gbr = null,
      hitung = 0,
      putaran = 2,
      tk = TINGKAT.sedang,
      layar = '',
      tU = 0,
      tH = 0,
      semua = null,
      simpanan = null,
      tahanan = null,
      tp = null,
      Xt = null; // tp = tempur.js selama balapan tempur, null di balapan biasa

    // ---------- peserta: pemain (nomor 0) dan bot ----------
    const m = Kendali.MODE.cepat,
      BADAN = 3010,
      dekatD = [];
    const peserta = (nama, warna) => ({
      nama,
      warna,
      D: null,
      K: null,
      J: null,
      n: 0,
      a: 0,
      rl: 0.1,
      selesai: 0,
      penalti: 0,
      jatuh: 0,
      macet: 0,
      tJ: 0,
      tK: 0,
      tg: new Float32Array(200),
      px: 0.1,
      py: 0.1,
      pz: 0.1,
      sisa: 0.1,
      urut: 0,
      id: 0,
      kursi: 0,
      jauh: '',
      teman: '',
      by: null,
      hilang: false,
    });
    const P0 = (BL.pemain = peserta('Kamu', '#ffffff'));
    P0.D = D;
    P0.K = K;
    P0.id = BADAN;
    P0.tm = 0;
    function buatBot(i) {
      const b = peserta(...WARNA[i % WARNA.length]),
        Jt = Jatuh.buat({ T: Tb, tinggi, tajuk: o.tajuk, batas: o.batas.batas }),
        Jb = Object.create(Jt, { siap: { value: () => Jt.aktif || (b.rawan && Tb.sudah()) } });
      b.D = {
        p: new V(),
        v: new V(),
        yaw: 0.1,
        pitch: 0.1,
        roll: 0.1,
        auto: false,
        fpv: false,
        pemain: false,
        menu: false,
      };
      // ruang di sekitar jalur sudah terbukti kosong, jadi kendali tidak perlu mencari halangan sendiri; di luar itu tabrak.js yang bekerja lewat jatuh.js
      b.K = Kendali.buat({
        tinggi,
        ...o.batas,
        bawahDek: false,
        papan: false,
        gamepad: false,
        radio: false,
        aksi: () => true,
      });
      b.K.benturan(Jb);
      b.J = Jt;
      b.K.mode('cepat');
      b.id = BADAN + 1 + i;
      b.no = i + 1;
      b.rawan = true;
      b.dekat = [];
      b.stik = new Float64Array(4);
      b.laju = null;
      b.i = 0;
      b.f = 0.1;
      b.o = 0.1;
      b.ot = 0.1;
      b.om = 0.1;
      b.t0 = 0.1;
      b.lap = 0;
      b.salah = 0;
      b.vy = 0.1;
      b.tm = 0.1;
      b.sm = 0.1;
      b.kv = 0.1;
      b.fa = 0.1;
      b.w = 0.1;
      b.oy = 0.1;
      b.lm = 13.1;
      return b;
    }
    const badan = () => {
      const b = [[0, -0.008, -0.08, 0, -0.008, 0.075, 0.036, 'keras']];
      for (const r of Jatuh.ROTOR) {
        b.push([r.ex, r.ey, r.ez, r.x, r.y, r.z, 0.013, 'keras']);
        for (let k = 0; k < 3; k++) {
          const a = (k * PI) / 3,
            u = cos(a) * 0.058,
            w = sin(a) * 0.058;
          b.push([r.x - u, r.y + 0.004, r.z - w, r.x + u, r.y + 0.004, r.z + w, 0.003, 'keras']);
        }
      }
      return Tabrak.bentuk({ batang: b });
    };
    function siapkan() {
      // sekali, saat layar pilih pertama dibuka
      if (semua) return;
      Tb.siap();
      semua = [P0];
      for (let i = 0; i < JUMLAH; i++) {
        const b = buatBot(i);
        BL.bot.push(b);
        b.kursi = b.no;
        semua.push(b);
      }
      BL.urutan = semua.slice();
      const s = badan();
      for (const q of semua) {
        Tb.gerak(q.id, s);
        Tb.letak(q.id, NaN);
      }
      slot = BL.bot.slice();
      gambarDrone(JUMLAH);
    }
    // Balapan tetap 5 drone. Terbang bebas bersama bisa sampai 12 orang: slot tambahan baru dibuat saat teman kelima datang, dan disimpan selama balapan
    let slot = [];
    function tambahSlot() {
      if (BL.bot.length > JUMLAH) return;
      if (slot.length < SLOT) {
        const s = badan();
        for (let i = slot.length; i < SLOT; i++) {
          const b = buatBot(i);
          b.kursi = -1;
          b.jauh = 'teman';
          b.usai = 1;
          b.D.p.set(0, -9000, 0);
          Tb.gerak(b.id, s);
          Tb.letak(b.id, NaN);
          slot.push(b);
        }
        gambarDrone(SLOT);
      }
      for (const b of slot.slice(JUMLAH)) {
        BL.bot.push(b);
        semua.push(b);
      }
    }
    function kurangiSlot() {
      if (BL.bot.length <= JUMLAH) return;
      for (const b of slot.slice(JUMLAH)) {
        sembunyikan(b);
        Tb.letak(b.id, NaN);
        b.teman = '';
        b.by = null;
        b.usai = 1;
        b.kursi = -1;
        b.rapat = false;
      }
      BL.bot.length = JUMLAH;
      semua.length = JUMLAH + 1;
      BL.urutan = semua.slice();
    }
    const ambilJalur = id =>
      jalur[id] ||
      (jalur[id] = susunJalur(
        daftar.find(l => l.id === id),
        o,
      ));

    // ---------- gambar: semua gerbang satu jaring, semua drone bot satu jaring, semua cakram dan lampunya satu jaring ----------
    const udara =
        window.Tanah && Tanah.GLSL_UDARA
          ? '#define udaraArah 1.\n' + Tanah.GLSL_UDARA
          : 'vec3 udara(vec3 c,vec3 p){return mix(kabut,c,exp(-length(p-eye)*haze));}',
      kepala = 'precision highp float;uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK;',
      cahayaGL = window.Cahaya ? Cahaya.GLSL_INTI : TEDUH,
      bahanB = [],
      mata = new V();
    function bahan(nama, v, f, attributes, uniforms, bening, polos) {
      const b = new B.ShaderMaterial(
        'balap-' + nama,
        scene,
        { vertexSource: v, fragmentSource: f },
        {
          attributes,
          uniforms: ['viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', ...uniforms],
          needAlphaBlending: !!bening,
        },
      );
      b.setVector3('eye', mata);
      b.backFaceCulling = false;
      b.onError = (e, x) => catat('balap', nama + ' ' + x);
      bahanB.push(b);
      if (!bening && !polos && o.cahaya) o.cahaya.ikat(b);
      return b;
    }
    function atasi() {
      const u = o.udara();
      for (const b of bahanB) {
        b.setVector3('sunDir', V.FromArray(u.sunDir).normalize());
        b.setVector3('kabut', V.FromArray(u.kabut));
        for (const k of ['haze', 'fogD', 'fogK']) b.setFloat(k, u[k]);
      }
    }
    function jadikan(nama, J, atr, b) {
      const q = new B.Mesh('balap-' + nama, scene),
        d = new B.VertexData();
      d.positions = J.p;
      d.indices = J.ix;
      if (J.n) d.normals = J.n;
      d.applyToMesh(q);
      for (const [k, a, n] of atr)
        q.setVerticesBuffer(new B.VertexBuffer(engine, new Float32Array(a), k, false, false, n));
      q.material = b;
      q.isPickable = false;
      q.alwaysSelectAsActiveMesh = true;
      q.setEnabled(false);
      return q;
    }
    let bG = null,
      mG = null,
      mD = null,
      mC = null;
    const idG = [],
      LT = new Float32Array(SLOT * 12),
      CT = new Float32Array(SLOT * 4);
    function gambarGerbang() {
      const J = new Jaring(),
        oranye = [0.95, 0.38, 0.16],
        putih = [0.9, 0.9, 0.87],
        gelap = [0.13, 0.14, 0.13],
        abu = [0.3, 0.32, 0.31];
      for (const i of idG) Tb.gerak(i, null);
      idG.length = 0;
      jal.G.forEach((g, k) => {
        const [x, y, z] = g.p,
          L = g.L / 2,
          T = g.T / 2,
          w = g.L < 5 ? 0.26 : 0.36,
          at = g.L < 5 ? 0.3 : 0.5,
          U = (u, v) => [x + g.nx * u, y + v, z + g.nz * u],
          lebih = k ? 0 : 0.35,
          lama = [J.batang.length, J.kp.length, J.ki.length];
        J.batang = [];
        J.kp = [];
        J.ki = [];
        for (const s of [-1, 1]) {
          J.papan(
            U(s * L, -T),
            U(s * (L + w), -T),
            U(s * (L + w), T + at),
            U(s * L, T + at),
            k ? putih : gelap,
            k,
            k ? 1 : 0,
          );
          const kx = U(s * (L + w), 0),
            ty = tinggi(kx[0], kx[2]),
            atas = g.jenis === 'g' ? Tb.sinar(kx[0], y + T + at + 0.2, kx[2], 0, 1, 0, 14) : -1,
            gantung = atas > 0; // g = digantung dua kabel ke dek di atasnya, tanpa kaki
          J.pipa(
            gantung ? U(s * (L + w), -T - 0.05) : [kx[0], min(ty - 0.1, y - T - 0.05), kx[2]],
            U(s * (L + w), T + at + 0.12),
            0.035,
            gelap,
            k,
          );
          if (gantung)
            J.pipa(
              U(s * (L + w), T + at + 0.1),
              U(s * (L + w), T + at + 0.25 + atas),
              0.012,
              gelap,
              k,
              'kabel',
            );
          J.papan(
            U(s * L, T + at),
            U(s * (L + w), T + at),
            U(s * (L + w), T + at + lebih),
            U(s * L, T + at + lebih),
            oranye,
            k,
            1,
          );
          // kaki silang pendek supaya terlihat berdiri di tanah
          if (gantung) continue;
          const kaki = [kx[0], ty + 0.03, kx[2]];
          J.pipa(
            [
              kaki[0] - g.ax * 0.55,
              tinggi(kaki[0] - g.ax * 0.55, kaki[2] - g.az * 0.55) + 0.03,
              kaki[2] - g.az * 0.55,
            ],
            [
              kaki[0] + g.ax * 0.55,
              tinggi(kaki[0] + g.ax * 0.55, kaki[2] + g.az * 0.55) + 0.03,
              kaki[2] + g.az * 0.55,
            ],
            0.03,
            abu,
            k,
            null,
          );
        }
        if (k) J.papan(U(-L, T), U(L, T), U(L, T + at), U(-L, T + at), putih, k, 1);
        else {
          const n = 18;
          for (let r = 0; r < 2; r++)
            for (let i = 0; i < n; i++) {
              const a = -L + (i * g.L) / n,
                b = a + g.L / n,
                c = T + (r * (at + lebih)) / 2,
                d = c + (at + lebih) / 2;
              J.papan(U(a, c), U(b, c), U(b, d), U(a, d), (i + r) & 1 ? putih : gelap, 0, 0, false);
            }
          J.kp.push(...U(-L, T), ...U(L, T), ...U(L, T + at + lebih), ...U(-L, T + at + lebih));
          const q = J.kp.length / 3 - 4;
          J.ki.push(q, q + 1, q + 2, q, q + 2, q + 3);
        }
        if (k && y - T - tinggi(x, z) > 0.9) J.pipa(U(-L - w, -T), U(L + w, -T), 0.03, gelap, k);
        const id = 4000 + k * 2;
        Tb.gerak(
          id,
          Tabrak.bentuk({
            batang: J.batang.map(b => [
              b[0] - x,
              b[1] - y,
              b[2] - z,
              b[3] - x,
              b[4] - y,
              b[5] - z,
              b[6],
              b[7],
            ]),
          }),
        );
        Tb.gerak(id + 1, Tabrak.bentuk({ p: J.kp.map((v, i) => v - g.p[i % 3]), i: J.ki, jenis: 'kayu' }));
        Tb.letak(id, x, y, z);
        Tb.letak(id + 1, x, y, z);
        idG.push(id, id + 1);
      });
      if (!bG)
        bG = bahan(
          'gerbang',
          kepala +
            cahayaGL +
            'attribute vec3 position,normal,warna;attribute vec2 gerbang;uniform mat4 viewProjection;uniform vec2 giliran;varying vec3 vP,vN,vW;varying float vA;varying vec2 vT;void main(){vP=position;vN=normal;vW=warna;vA=gerbang.y*(abs(gerbang.x-giliran.x)<.5?1.:abs(gerbang.x-giliran.y)<.5?.45:0.);vT=vec2(caTeduh(position,vec3(0.,1.,0.)),caBuka(position));gl_Position=viewProjection*vec4(position,1.);}',
          kepala +
            udara +
            cahayaGL +
            'varying vec3 vP,vN,vW;varying float vA;varying vec2 vT;void main(){vec3 n=normalize(vN);if(dot(n,eye-vP)<0.)n=-n;vec3 w=mix(vW,vec3(.98,.36,.12),vA>.6?1.:vA>.1?.5:0.),c=caPasang(w,caTerang(n,vT.x,vT.y));c=mix(c,vec3(1.,.46,.16),vA>.6?.62:0.);gl_FragColor=vec4(udara(c,vP),1.);}',
          ['position', 'normal', 'warna', 'gerbang'],
          ['giliran'],
        );
      if (mG) mG.dispose();
      mG = jadikan(
        'gerbang',
        J,
        [
          ['warna', J.w, 3],
          ['gerbang', J.g, 2],
        ],
        bG,
      );
      bG.setVector2('giliran', gil);
      atasi();
    }
    const gil = new B.Vector2(0, 1);
    // badan bot = tingkat "mini" drone.bin yang sama dengan drone pemain, tulangnya diam di pose terbang, digandakan dengan nomor bot
    async function gambarDrone(jml) {
      try {
        const a = n => fetch(o.dasar + n),
          J = await (await a('drone.json')).json(),
          X = await (await a('drone.bin')).arrayBuffer(),
          I = J.mesh.mini,
          n = I.titik,
          ps = new Int16Array(X, ...I.posisi),
          nr = new Int8Array(X, ...I.normal),
          wr = new Uint8Array(X, ...I.warna),
          sf = new Uint8Array(X, ...I.sifat),
          ix = new Uint16Array(X, I.indeks[0], I.kerangka),
          Q = { p: [], n: [], ix: [] },
          W = [],
          N = [],
          C = { p: [], ix: [] },
          cd = [],
          cn = [];
        for (let b = 0; b < jml; b++) {
          for (let i = 0; i < n; i++) {
            for (let c = 0; c < 3; c++) {
              Q.p.push((ps[i * 4 + c] / 32767) * 0.25);
              Q.n.push(nr[i * 4 + c] / 127);
              W.push(wr[i * 4 + c] / 255);
            }
            W.push(sf[i * 4 + 3]);
            N.push(b);
          }
          for (const i of ix) Q.ix.push(i + b * n);
          const kotak = (c, r, j) => {
            const q = C.p.length / 3;
            for (const [u, v] of [
              [-1, -1],
              [1, -1],
              [1, 1],
              [-1, 1],
            ]) {
              C.p.push(...(j ? c : [c[0] + u * r, c[1], c[2] + v * r]));
              cd.push(u, v, j);
              cn.push(b);
            }
            C.ix.push(q, q + 1, q + 2, q, q + 2, q + 3);
          };
          for (const l of J.lengan)
            kotak([l.jepit[0], l.jepit[1] + l.atas * 0.003, l.jepit[2]], J.bilah.ujung * 1.03, 0);
          kotak([0, 0.025, 0.105], 1, 1);
        }
        const lt = `uniform vec4 letak[${jml * 3}],cat[${jml}];`,
          ltak =
            'int b=int(nomor+.5);vec4 A=letak[b*3],B=letak[b*3+1],C=letak[b*3+2],q=vec4(position,1.);vec3 w=vec3(dot(A,q),dot(B,q),dot(C,q));';
        const b1 = bahan(
          'drone',
          kepala +
            cahayaGL +
            'attribute vec3 position,normal;attribute vec4 warna;attribute float nomor;uniform mat4 viewProjection;' +
            lt +
            'varying vec3 vP,vN,vW;varying vec2 vT;void main(){' +
            ltak +
            'vP=w;vN=vec3(dot(A.xyz,normal),dot(B.xyz,normal),dot(C.xyz,normal));vW=warna.w>3.5?vec3(.94,.93,.90):warna.w>2.5?vec3(.12):warna.w>.5?cat[b].rgb*.86:warna.rgb;vT=vec2(caTeduh(w,vec3(0.,1.,0.)),caBuka(w));gl_Position=viewProjection*vec4(w,1.);}',
          kepala +
            udara +
            cahayaGL +
            'varying vec3 vP,vN,vW;varying vec2 vT;void main(){vec3 n=normalize(vN),v=normalize(eye-vP);if(dot(n,v)<0.)n=-n;vec3 c=caPasang(vW,caTerang(n,vT.x,vT.y));c+=vec3(.20,.19,.17)*vT.x*pow(max(dot(n,normalize(sunDir+v)),0.),30.);gl_FragColor=vec4(udara(c,vP),1.);}',
          ['position', 'normal', 'warna', 'nomor'],
          ['letak', 'cat'],
        );
        // cakram baling-baling kabur dan lampu ekor yang tetap terlihat dari jauh
        const b2 = bahan(
          'cakram',
          kepala +
            'attribute vec3 position,data;attribute float nomor;uniform mat4 viewProjection;' +
            lt +
            'varying vec3 vP,vD,vC;void main(){' +
            ltak +
            'vD=data;vC=cat[b].rgb;if(data.z>.5){vec3 z=eye-w;float d=length(z);z/=max(d,.01);vec3 x=normalize(cross(vec3(0.,1.,0.),z)+1e-4);w+=(x*data.x+cross(z,x)*data.y)*(.05+d*.0075)*cat[b].w;}else if(cat[b].w<.5)w=vec3(0.,-9e3,0.);vP=w;gl_Position=viewProjection*vec4(w,1.);}',
          kepala +
            udara +
            'varying vec3 vP,vD,vC;void main(){float r=length(vD.xy);if(r>1.)discard;if(vD.z>.5){float f=exp(-r*r*6.)*.42+exp(-r*r*40.);gl_FragColor=vec4(mix(vC*1.1,vec3(1.),exp(-r*r*50.)*.75),min(f*smoothstep(1.,.7,r),1.));return;}float a=(.13+.10*smoothstep(.86,.97,r))*smoothstep(1.,.97,r)*smoothstep(.05,.14,r);gl_FragColor=vec4(udara(vec3(.20,.21,.22),vP),a);}',
          ['position', 'data', 'nomor'],
          ['letak', 'cat'],
          true,
        );
        for (const b of [b1, b2]) {
          b.setArray4('letak', LT.subarray(0, jml * 12));
          b.setArray4('cat', CT.subarray(0, jml * 4));
        }
        BL.bot.forEach((b, i) => {
          const c = rgb(b.warna);
          CT.set([c[0], c[1], c[2], 1], i * 4);
        });
        const lama = [mD, mC];
        mD = jadikan(
          'drone',
          Q,
          [
            ['warna', W, 4],
            ['nomor', N, 1],
          ],
          b1,
        );
        mC = jadikan(
          'cakram',
          C,
          [
            ['data', cd, 3],
            ['nomor', cn, 1],
          ],
          b2,
        );
        atasi();
        catLagi();
        tampak(BL.aktif);
        for (const m of lama)
          if (m) {
            m.material.dispose();
            m.dispose();
          }
      } catch (e) {
        catat('balap', e);
      }
    }
    function tampak(ya) {
      if (mG) mG.setEnabled(ya);
      if (mD) {
        mD.setEnabled(ya || tamu);
        mC.setEnabled(ya || tamu);
      }
    }
    function letakGambar() {
      // matriks 3x4 tiap bot: R = Ry(-yaw) Rx(-pitch) Rz(-roll), atau sikap jatuhnya
      for (let k = 0; k < slot.length; k++) {
        const d = slot[k].D,
          o = k * 12,
          s = d.sikap;
        let x, y, z, w;
        if (s) {
          if (s.length === 4) {
            x = s[0];
            y = s[1];
            z = s[2];
            w = s[3];
          } else {
            x = s.x;
            y = s.y;
            z = s.z;
            w = s.w;
          }
        } else {
          const a = -d.yaw / 2,
            b = -d.pitch / 2,
            c = -d.roll / 2,
            sy = sin(a),
            cy = cos(a),
            sx = sin(b),
            cx = cos(b),
            sz = sin(c),
            cz = cos(c);
          x = cy * sx * cz + sy * cx * sz;
          y = sy * cx * cz - cy * sx * sz;
          z = cy * cx * sz - sy * sx * cz;
          w = cy * cx * cz + sy * sx * sz;
        }
        LT[o] = 1 - 2 * (y * y + z * z);
        LT[o + 1] = 2 * (x * y - z * w);
        LT[o + 2] = 2 * (x * z + y * w);
        LT[o + 3] = d.p.x;
        LT[o + 4] = 2 * (x * y + z * w);
        LT[o + 5] = 1 - 2 * (x * x + z * z);
        LT[o + 6] = 2 * (y * z - x * w);
        LT[o + 7] = d.p.y;
        LT[o + 8] = 2 * (x * z - y * w);
        LT[o + 9] = 2 * (y * z + x * w);
        LT[o + 10] = 1 - 2 * (x * x + y * y);
        LT[o + 11] = d.p.z;
        CT[k * 4 + 3] = jatuhQ(slot[k]) ? 0.3 : 1;
      }
    }

    // ---------- laju tiap titik untuk satu bot: tikungan, celah sempit, tanjakan, lalu diratakan ke belakang menurut remnya ----------
    function siapLaju(b) {
      const N = jal.N,
        L = b.laju && b.laju.length === N ? b.laju : (b.laju = new Float32Array(N)),
        v = tk.v * b.kv,
        a = tk.a * b.kv;
      for (let i = 0; i < N; i++) {
        const d = abs(jal.ay[i]) / max(0.2, hypot(jal.ax[i], jal.az[i])),
          naik = (jal.ay[i] > 0 ? m.naik : m.turun) * 0.82;
        let q = min(v, sqrt(a / max(jal.kl[i], 0.001)));
        if (jal.bebas[i] < 2.3) q *= tk.c;
        if (d > 0.05) q = min(q, naik / d);
        const e = jal.I(i + 3),
          g = jal.I(i - 3),
          k = abs(jal.ay[e] - jal.ay[g]) / (6 * DS);
        q = min(q, sqrt(1.7 / max(0.001, k)));
        L[i] = max(2.6, q);
      }
      for (let u = 0; u < 2; u++)
        for (let i = N - 1; i >= 0; i--) {
          const j = (i + 1) % N;
          L[i] = min(L[i], sqrt(L[j] * L[j] + 2 * tk.r * DS));
        }
    }
    // ---------- garis mulai: lima berdampingan membentuk huruf V, pemain di tengah ----------
    const giliranLaju = Array.from({ length: JUMLAH }, (_, i) => i),
      tempat = no => (no === 0 ? 0 : ((no + 1) >> 1) * (no & 1 ? -1 : 1)),
      jarakBaris = () => min(1.5, (jal.G[0].L - 1.6) / JUMLAH),
      sampingAwal = no => petak(no)[1];
    // petak start [jarak di belakang garis, geser samping], dicari sekali per lintasan: petak dan jalan lurus ke garisnya harus kosong; yang terhalang pohon mundur ke baris kedua
    function petak(no) {
      if (!jal.petak) {
        const g = jal.G[0],
          P = (jal.petak = []),
          bebas = (d, u) => {
            for (let e = d; e > 0; e -= 0.9) {
              const x = g.p[0] - g.ax * e + g.nx * u,
                z = g.p[2] - g.az * e + g.nz * u;
              if (!jal.kosong(x, max(g.p[1] - 0.5, tinggi(x, z) + 1.3), z, 0.6)) return false;
            }
            return P.every(q => hypot(q[0] - d, q[1] - u) > 1.7);
          };
        for (let i = 0; i <= JUMLAH; i++) {
          const k = tempat(i),
            u = k * jarakBaris(),
            d = 7.6 + abs(k) * 1.1;
          let q = null;
          for (const [a, b] of [
            [d, u],
            [d - 1.5, u],
            [d, u * 0.8],
            [6.4, u * 0.7],
            [10, 0.9 * sign(k)],
            [10, -0.9 * sign(k)],
            [12, 0],
            [12.5, 1.6 * sign(k)],
            [5, 0],
          ])
            if (bebas(a, b)) {
              q = [a, b];
              break;
            }
          P.push(q || [d, u * 0.6]);
        }
      }
      return jal.petak[no];
    }
    function baris(q, no) {
      const g = jal.G[0],
        [d, u] = petak(no),
        x = g.p[0] - g.ax * d + g.nx * u,
        z = g.p[2] - g.az * d + g.nz * u;
      q.D.p.set(x, max(g.p[1] - 0.5, tinggi(x, z) + 1.3), z);
      q.D.v.set(0, 0, 0);
      q.D.yaw = atan2(g.ax, -g.az);
      q.D.pitch = q.D.roll = 0;
      if (q.jauh) q.D.sikap = null;
      ulangArah(q);
      q.mx = q.D.p.x;
      q.my = q.D.p.y;
      q.mz = q.D.p.z;
      q.myaw = q.D.yaw;
    }
    const sisi = (q, g) => (q.D.p.x - g.p[0]) * g.ax + (q.D.p.z - g.p[2]) * g.az,
      gerbangNya = q => jal.G[q.n % jal.G.length],
      total = () => putaran * jal.G.length + 1;
    function mulaiLagi() {
      BL.waktu = 0;
      hitung = BR ? (BR.t0 - performance.now()) / 1000 : 3.4;
      BL.fase = 'hitung';
      susunKursi();
      BL.laporan = null;
      tahanan = null;
      for (const q of semua) {
        q.n = 0;
        q.selesai = q.penalti = q.jatuh = q.macet = 0;
        q.tJ = q.tK = 0;
        q.tg.fill(0);
        baris(q, q.kursi);
        q.a = sisi(q, jal.G[0]);
        q.urut = q.kursi + 1;
        Tb.letak(q.id, NaN);
      }
      for (let i = JUMLAH - 1; i > 0; i--) {
        const j = floor(R() * (i + 1)),
          a = giliranLaju[i];
        giliranLaju[i] = giliranLaju[j];
        giliranLaju[j] = a;
      } // siapa yang tercepat berbeda tiap balapan
      for (const b of BL.bot) {
        b.kv = 1.04 - 0.026 * giliranLaju[b.no - 1] + acak(-0.012, 0.012);
        b.fa = acak(0, 9);
        b.w = acak(0.035, 0.075);
        b.sm = 0;
        b.o = b.ot = sampingAwal(b.kursi);
        b.oy = (((b.no * 5) % 4) - 1.5) * 0.26 + acak(-0.05, 0.05);
        b.om = jepit(sampingAwal(b.kursi) / 3.4 + acak(-0.15, 0.15), -1, 1);
        b.t0 = acak(tk.m[0], tk.m[1]);
        b.i = (jal.N - 6) % jal.N;
        b.f = 0;
        b.lm = m.laju;
        b.vy = 0;
        b.tm = 0;
        b.rawan = true;
        b.stik.fill(0);
        b.pulih = 1;
        b.usai = 0;
        b.hati = false;
        b.nJ = -1;
        b.K.mode('cepat');
        siapLaju(b);
      }
      K.mode('cepat');
      K.rem(false);
      D.fpv = simpanan ? simpanan.lihat : true;
      D.pemain = false;
      D.auto = false;
      World.baru = false;
      World.gantiKamera && World.gantiKamera();
      World.pandangBaru && World.pandangBaru();
      gil.set(0, 1);
      tampak(true);
      if (tp) tp.mulai(ingat.t, benih);
      tH = 9;
      hud(true);
      P0.iB = -1;
      if (ingat.t === 'ringan') {
        P0.kv = 1.02;
        siapLaju(P0);
      }
      if (!tp)
        kabar(
          ingat.t === 'ringan'
            ? (document.body.classList.contains('touch') ? 'Dorong yang kanan ke atas. ' : 'Tahan ↑ saja. ') +
                'Drone membelok sendiri.'
            : 'Terbang lewat gerbang oranye',
          hitung + 4,
        );
    }
    // tingkat Mudah: selama pemain hanya mendorong maju, arah, tinggi, dan laju dituntun menyusuri lintasan. Begitu ia memutar atau naik turun sendiri, bantuan itu lepas
    BL.bantu = (dt, yw, th, pt, rl) => {
      const lepas =
        BL.fase !== 'lomba' ||
        ingat.t !== 'ringan' ||
        P0.selesai ||
        P0.tJ ||
        !P0.laju ||
        D.menu ||
        pt < 0.1 ||
        abs(yw) > 0.08 ||
        abs(th) > 0.08 ||
        abs(rl) > 0.08;
      if (lepas) {
        P0.iB = -1;
        return null;
      }
      if (P0.iB < 0) {
        const p = D.p,
          g = jal.G[(P0.n + jal.G.length - 1) % jal.G.length].i;
        let d = 1e9;
        for (let k = P0.n ? -4 : -9; k < jal.N / 3; k++) {
          const j = jal.I(g + k),
            q = (p.x - jal.px[j]) ** 2 + (p.y - jal.py[j]) ** 2 + (p.z - jal.pz[j]) ** 2 + max(0, k) * 0.5;
          if (q < d) {
            d = q;
            P0.i = j;
          }
        }
        P0.iB = 1;
        P0.o = (p.x - jal.px[P0.i]) * -jal.az[P0.i] + (p.z - jal.pz[P0.i]) * jal.ax[P0.i];
        Object.assign(P0, {
          f: 0,
          om: 0,
          oy: 0,
          fa: 0,
          w: 0.05,
          sm: 0,
          vy: D.v.y,
          hati: false,
          stik: [0, 0, pt, 0],
        });
      }
      kemudi(P0, dt);
      const u = P0.stik;
      return [u[1], u[0], min(u[2], pt), u[3]];
    };
    // kembali ke gerbang terakhir yang dilewati
    const ulangArah = q => {
      const g = q.D.gimbal;
      q.K.ulang(q.D);
      if (q === P0 && isFinite(g)) q.D.gimbal = g;
    }; // arah kamera pilihan pemain tetap sesudah jatuh
    function pulihkan(q) {
      if (tp) {
        tp.kembali(q);
        if (q === P0 && o.nyata && !o.nyata()) World.benturan && World.benturan();
      }
      const g = jal.G[(q.n + jal.G.length - 1) % jal.G.length],
        mula = q.n === 0;
      if (mula) {
        baris(q, q.kursi);
        q.a = sisi(q, jal.G[0]);
        q.tJ = q.tK = 0;
        if (q !== P0) {
          q.i = jal.N - 6;
          q.f = 0;
        }
        return;
      }
      let s = 0,
        dapat = false;
      const i = jal.I(g.i + 1),
        lb = max(0.1, g.L / 2 - 0.8);
      for (const u of [0, 1.1, -1.1, 1.9, -1.9]) {
        if (abs(u) > lb) continue;
        let ok = true;
        for (const e of semua)
          if (
            e !== q &&
            hypot(e.D.p.x - jal.px[i] - g.nx * u, e.D.p.y - jal.py[i], e.D.p.z - jal.pz[i] - g.nz * u) < 1.6
          )
            ok = false;
        if (ok) {
          s = u;
          dapat = true;
          break;
        }
      }
      if (!dapat && q !== P0 && q.tJ < JEDA_JATUH + 6) return;
      q.D.p.set(jal.px[i] + g.nx * s, jal.py[i], jal.pz[i] + g.nz * s);
      q.D.v.set(0, 0, 0);
      const j = jal.I(i + 3);
      q.D.yaw = atan2(jal.ax[j], -jal.az[j]);
      q.D.pitch = q.D.roll = 0;
      ulangArah(q);
      q.tJ = q.tK = 0;
      q.a = sisi(q, gerbangNya(q));
      Tb.letak(q.id, NaN);
      if (q === P0) {
        World.pandangBaru && World.pandangBaru();
        tahanan = null;
      } else {
        q.i = i;
        q.f = 0;
        q.o = q.ot = s;
        q.vy = 0;
        q.lm = m.laju;
        q.pulih = 1;
        q.stik.fill(0);
        q.rawan = true;
        q.sm = 0;
      }
    }
    // lewat bidang gerbang: di dalam bukaan = sah, di luar (paling jauh 25 m) = terlewat, waktu ditambah dan balapan jalan terus
    function cekGerbang(q) {
      if (q.selesai) return;
      const n = jal.G.length,
        g = gerbangNya(q),
        a = sisi(q, g),
        p = q.D.p;
      if (q.a < 0 && a >= 0) {
        const f = q.a / (q.a - a),
          x = q.px + (p.x - q.px) * f - g.p[0],
          y = q.py + (p.y - q.py) * f - g.p[1],
          z = q.pz + (p.z - q.pz) * f - g.p[2],
          u = abs(x * g.nx + z * g.nz),
          v = abs(y);
        if (u < g.L / 2 + 0.12 && v < g.T / 2 + 0.12) lewat(q, false);
        else if (u < 25 && v < 25) lewat(q, q.n > 0);
      } else if (q.n) {
        const h = jal.G[(q.n + 1) % n],
          b = sisi(q, h),
          c = (q.px - h.p[0]) * h.ax + (q.pz - h.p[2]) * h.az;
        if (
          c < 0 &&
          b >= 0 &&
          q.n + 1 < total() &&
          abs((p.x - h.p[0]) * h.nx + (p.z - h.p[2]) * h.nz) < h.L / 2 &&
          abs(p.y - h.p[1]) < h.T / 2
        ) {
          lewat(q, true);
          lewat(q, false);
          return;
        }
      }
      q.a = sisi(q, gerbangNya(q));
    }
    function lewat(q, luput) {
      if (q.selesai) return;
      lewati(q, luput);
      if (BR && !q.jauh)
        kabarkan('gerbang', {
          k: q.kursi,
          n: q.n,
          t: +BL.waktu.toFixed(3),
          p: q.penalti,
          s: +q.selesai.toFixed(3),
        });
    }
    function lewati(q, luput) {
      q.tg[q.n] = BL.waktu;
      q.n++;
      if (luput) {
        q.penalti += PENALTI;
        if (q === P0) {
          bunyi(190, 0.25, 0.16, 'square');
          kabar('Meleset, +' + PENALTI + ' detik. Lanjut ke gerbang berikutnya.', 3);
        }
      } else if (q === P0 && q.n < total())
        bunyi(q.n % jal.G.length === 1 && q.n > 1 ? 1180 : 880, 0.07, 0.12);
      if (q === P0) {
        const n = jal.G.length;
        gil.set(q.n % n, q.n + 1 < total() ? (q.n + 1) % n : -9);
        if (q.n > 1 && (q.n - 1) % n === 0 && q.n < total())
          kabar('Putaran ' + ((q.n - 1) / n + 1) + ((q.n - 1) / n + 1 === putaran ? ', terakhir' : ''), 1.8);
      } else if (R() < tk.s) {
        q.sm = acak(0.7, 1.5);
        q.om = -q.om * acak(0.6, 1.2);
      }
      if (q.n >= total()) {
        q.selesai = BL.waktu + q.penalti;
        if (q === P0) finis();
      }
    }

    // ---------- kemudi bot ----------
    function kemudi(b, dt) {
      const J = jal,
        N = J.N,
        p = b.D.p,
        v = b.D.v;
      if (b.usai) {
        usaiBot(b, dt);
        return;
      }
      // titik jalur terdekat, dicari maju (sesekali mundur) dari yang lama
      let i = b.i,
        x = p.x - J.px[i],
        y = p.y - J.py[i],
        z = p.z - J.pz[i],
        d = x * x + y * y + z * z;
      for (let k = 1; k <= 9; k++) {
        const j = (i + k) % N,
          a = p.x - J.px[j],
          c = p.y - J.py[j],
          e = p.z - J.pz[j],
          q = a * a + c * c + e * e;
        if (q < d) {
          d = q;
          b.i = j;
        }
      }
      i = b.i;
      const j = (i + 1) % N,
        tx = J.ax[i],
        ty = J.ay[i],
        tz = J.az[i];
      b.f = jepit((p.x - J.px[i]) * tx + (p.y - J.py[i]) * ty + (p.z - J.pz[i]) * tz, -DS, DS) / DS;
      const vv = hypot(v.x, v.z),
        h = hypot(tx, tz) || 1,
        nx = -tz / h,
        nz = tx / h,
        L = tp ? tp.lajur(i, J.lebar[i]) : J.lebar[i],
        t = BL.waktu;
      // jatuh dua kali di tempat yang sama (hati): lewat tengah dan lebih pelan
      // garis sendiri: sisi pilihan, goyangan pelan, dan menyisih dari drone lain
      if (b.hati && b.n > b.nJ) b.hati = false;
      b.ot = b.hati ? 0 : jepit((b.om * 0.8 + sin(t * b.w * 9 + b.fa) * tk.g * 0.8) * L, -L, L);
      if (tp) b.ot = tp.garis(b, b.ot, L);
      let sx = 0,
        sy = 0,
        ikut = 99;
      for (const q of semua) {
        if (q === b || q.tJ || q.usai) continue;
        const e = q.D.p,
          w = q.D.v,
          a = p.x - e.x,
          c = p.y - e.y,
          g = p.z - e.z;
        if (a * a + c * c + g * g > 64) continue;
        const s = a * nx + g * nz,
          dp = -(a * tx + g * tz) / h; // s = dia di sebelah mana, dp = seberapa jauh dia di depan
        const as = abs(s),
          ac = abs(c);
        if (abs(dp) < 3.2 && as < 1.9) {
          const k = (1.9 - as) * (1 - abs(dp) / 4);
          sx += (as > 0.12 ? sign(s) : b.no & 1 ? 1 : -1) * k;
          if (ac < 0.9) sy += (c > 0.06 ? 1 : c < -0.06 ? -1 : b.no & 2 ? 1 : -1) * (0.9 - ac) * 0.8;
        }
        if (as < 1.05 && ac < 0.62 && (dp > 0 || (dp > -0.5 && b.no < (q.no || 0))))
          ikut = min(ikut, max(1.6, (w.x * tx + w.z * tz) / h + (dp - 1.5) * 1.5));
      } // di jalur yang sama: ikuti lajunya, jangan ditabrak
      const oL = jepit(b.ot + sx, -max(L, 0.15), max(L, 0.15));
      b.o += jepit(oL - b.o, -2.2 * dt, 2.2 * dt);
      const ex = p.x - J.px[i] - tx * b.f * DS,
        ey = p.y - J.py[i] - ty * b.f * DS,
        ez = p.z - J.pz[i] - tz * b.f * DS,
        s = ex * nx + ez * nz,
        em = b.o - s;
      // arah dan lengkung dibaca sedikit di depan, sejauh tunda stik dan condongnya drone
      const maju = b.f + (vv * 0.24 + 0.4) / DS,
        k = (i + max(0, floor(maju)) + N) % N,
        k2 = (k + 1) % N,
        f = maju - floor(maju),
        ux = J.ax[k] + (J.ax[k2] - J.ax[k]) * f,
        uz = J.az[k] + (J.az[k2] - J.az[k]) * f,
        ul = hypot(ux, uz) || 1,
        kx = J.kx[k],
        kz = J.kz[k];
      b.sm = max(0, b.sm - dt);
      let vt =
        b.laju[k] *
        (b.sm > 0 ? 0.62 : 1) *
        (b.hati ? 0.75 : 1) *
        (b === P0
          ? P0.urut > 1
            ? 1.15
            : 0.9
          : ingat.t === 'ringan' && !BR && b.urut < P0.urut && P0.n
            ? 0.84
            : 1);
      if (ikut < vt) vt = ikut;
      const jauh = abs(em);
      if (jauh > 1.2) vt *= jepit(1.35 - jauh * 0.22, 0.35, 1);
      const tahan = jepit(em * tk.t * 1.5, -3.2, 3.2);
      let mx = (ux / ul) * vt + nx * tahan,
        mz = (uz / ul) * vt + nz * tahan;
      const am = tk.a * 1.35 + 1.2;
      let ax = kx * vt * vt + (mx - v.x) * 2.4,
        az = kz * vt * vt + (mz - v.z) * 2.4;
      const al = hypot(ax, az);
      if (al > am) {
        ax *= am / al;
        az *= am / al;
      }
      // percepatan yang diminta dibalik lewat sifat gas dan rem mode S di kendali.js
      const hx = vv > 0.6 ? v.x / vv : ux / ul,
        hz = vv > 0.6 ? v.z / vv : uz / ul,
        aw = Math.exp(-vv / m.vw),
        g = ax * hx + az * hz,
        es = g > 0 ? g / (m.ks + (m.kw - m.ks) * aw) : g / m.kr;
      let qx = v.x + es * hx + (ax - g * hx) / m.kp,
        qz = v.z + es * hz + (az - g * hz) / m.kp;
      const ql = hypot(qx, qz);
      if (ql > m.laju) {
        qx *= m.laju / ql;
        qz *= m.laju / ql;
      }
      const C = cos(b.D.yaw),
        S = sin(b.D.yaw),
        ky = (i + floor(b.f + (vv * 0.5) / DS + 0.5) + N) % N,
        dy = jepit(
          (J.ay[ky] / max(0.3, hypot(J.ax[ky], J.az[ky]))) * vv +
            (jepit(b.oy + sy, -0.62, 0.62) * min(1, L + 0.3) - ey) * 2.3,
          -m.turun * 0.98,
          m.naik * 0.98,
        );
      b.vy += jepit(dy - b.vy, -9 * dt, 9 * dt);
      const k3 = (k + 2 + floor(vv * 0.16)) % N,
        e = bulat(atan2(J.ax[k3], -J.az[k3]) - b.D.yaw),
        st = b.stik,
        c = 11 * dt,
        u0 = balik(b.vy / (b.vy > 0 ? m.naik : m.turun), 0.06, 0.3),
        u1 = balik(jepit((e * 2.6) / m.putar, -1, 1), 0.08, 0.45),
        u2 = balik((S * qx - C * qz) / m.laju, 0.06, 0.3),
        u3 = balik((C * qx + S * qz) / m.laju, 0.06, 0.3);
      st[0] += jepit(u0 - st[0], -c, c);
      st[1] += jepit(u1 - st[1], -c, c);
      st[2] += jepit(u2 - st[2], -c, c);
      st[3] += jepit(u3 - st[3], -c, c);
      if (b === P0) return;
      b.K.tongkat(st[1], st[0], st[3], st[2]);
      // benturan nyata dihitung hanya kalau keluar dari ruang bebas, dekat bingkai gerbang, atau dekat drone lain
      b.luar = hypot(s, ey) > J.bebas[i] - 0.5;
      const G = gerbangNya(b),
        dg = (p.x - G.p[0]) ** 2 + (p.y - G.p[1]) ** 2 + (p.z - G.p[2]) ** 2;
      b.dg = dg < 49 && (abs(s) > G.L / 2 - 0.75 || abs(ey) > G.T / 2 - 0.6);
      if (vv < 0.8 && !b.selesai) b.tm += dt;
      else b.tm = max(0, b.tm - dt * 2);
    }
    function usaiBot(b, dt) {
      const v = b.D.v,
        p = b.D.p,
        st = b.stik;
      b.usai += dt;
      const naik = p.y < b.yU ? 0.55 : 0;
      st[0] += jepit(naik - st[0], -3 * dt, 3 * dt);
      for (let i = 1; i < 4; i++) st[i] += jepit(0 - st[i], -5 * dt, 5 * dt);
      b.K.tongkat(st[1], st[0], st[3], st[2]);
      b.rawan = true;
    } // sesudah finis: rem, naik menepi supaya garis finis kosong

    // ---------- satu langkah: dipanggil sesudah drone pemain bergerak ----------
    let waktuCpu = 0;
    function langkah(dt) {
      if (!(dt > 0)) return;
      dt = min(dt, 0.1);
      if (!BL.fase) {
        if (tamu) langkahBebas(dt);
        return;
      }
      if (BL.fase === 'hitung') {
        const a = Math.ceil(hitung);
        if (BR) hitung = (BR.t0 - performance.now()) / 1000;
        else hitung -= dt;
        const b = Math.ceil(hitung);
        if (b !== a && b > 0 && b < 4) {
          bunyi(520, 0.12, 0.2);
          angkaBesar(b);
        }
        P0.D.p.set(P0.mx, P0.my, P0.mz);
        P0.D.v.set(0, 0, 0);
        P0.D.yaw = P0.myaw;
        P0.D.pitch = P0.D.roll = 0;
        for (const q of BL.bot) {
          if (q.jauh) {
            q.D.p.set(q.mx, q.my, q.mz);
            q.putar = 0.5;
            if (q.hilang) sembunyikan(q);
            continue;
          }
          q.K.tongkat(0, 0, 0, 0);
          q.K.langkah(dt, q.D);
          q.D.p.x = q.mx;
          q.D.p.z = q.mz;
        }
        if (hitung <= 0) {
          BL.fase = 'lomba';
          bunyi(1040, 0.4, 0.22);
          angkaBesar('Terbang!');
          setTimeout(() => angkaBesar(''), 700);
        }
        for (const q of semua) {
          q.px = q.D.p.x;
          q.py = q.D.p.y;
          q.pz = q.D.p.z;
        }
        return;
      }
      if (BR) {
        BL.waktu = Math.max(0, (performance.now() - BR.t0) / 1000);
        jagaPemilik(dt);
      } else BL.waktu += dt;
      const nyataP = !o.nyata || o.nyata() || !!(tp && P0.ditembak);
      for (const q of semua) {
        const p = q.D.p;
        let e = false;
        for (const r of semua)
          if (r !== q) {
            const a = p.x - r.D.p.x,
              b = p.y - r.D.p.y,
              c = p.z - r.D.p.z;
            if (a * a + b * b + c * c < 3.2) {
              e = true;
              break;
            }
          }
        q.rapat = e;
        Tb.letak(q.id, e && (q !== P0 || nyataP) ? p.x : NaN, p.y, p.z, q.D.yaw, 0, dt);
      }
      for (const b of BL.bot) {
        if (b.jauh) {
          langkahJauh(b, dt);
          continue;
        }
        const p = b.D.p,
          Jt = b.J;
        if (BL.waktu < b.t0) {
          b.K.tongkat(0, 0, 0, 0);
          b.K.langkah(dt, b.D);
          b.px = p.x;
          b.py = p.y;
          b.pz = p.z;
          continue;
        }
        if (Jt.celaka() || Jt.diam || b.K.keadaan.celaka) {
          if (!b.tJ) {
            b.jatuh++;
            if (!tp || !b.ditembak) {
              b.hati = b.nJ === b.n;
              b.nJ = b.n;
            }
          }
          b.tJ += dt;
          b.K.tongkat(0, 0, 0, 0);
          if (b.tJ > JEDA_JATUH + b.no * 0.35 && !(tp && tp.tunggu(b))) {
            if (b.usai) {
              b.tJ = 0;
              Tb.letak(b.id, NaN);
            }
            pulihkan(b);
          }
        } else {
          kemudi(b, dt);
          if (b.tm > 4) {
            b.macet++;
            b.tm = 0;
            b.tJ = JEDA_JATUH + 9;
            pulihkan(b);
          }
        }
        b.rawan = Jt.aktif || b.rapat || b.luar || b.dg || !!b.usai || b.tJ > 0;
        b.px = p.x;
        b.py = p.y;
        b.pz = p.z;
        if (b.rawan) {
          Tb.hangat(p.x, p.z);
          Tb.dekatBagi(p.x, p.y, p.z, b.dekat, b.id);
          const a = Tb.tukar(b.dekat);
          try {
            b.K.langkah(dt, b.D);
          } finally {
            Tb.tukar(a);
          }
        } else {
          if (b.dekat.length) b.dekat.length = 0;
          b.K.langkah(dt, b.D);
        }
        cekGerbang(b);
        if (b.selesai && !b.usai) {
          b.usai = 0.01;
          b.yU = p.y + 3 + b.no * 1.2;
        }
      }
      senggol(dt);
      if (tp) tp.langkah(dt);
      cekGerbang(P0);
      P0.px = D.p.x;
      P0.py = D.p.y;
      P0.pz = D.p.z;
      if (BL.fase === 'lomba') {
        const Jp = o.jatuhP();
        if (nyataP && Jp && (Jp.celaka() || Jp.diam) && !P0.selesai) {
          if (!P0.tJ) {
            P0.jatuh++;
            if (!tp || !P0.ditembak) kabar('Drone jatuh. Kembali ke gerbang terakhir.', 2);
          }
          P0.tJ += dt;
          if (P0.tJ > JEDA_JATUH && !(tp && tp.tunggu(P0))) pulihkan(P0);
        } else if (!P0.selesai && hypot(D.v.x, D.v.y, D.v.z) < 0.4 && Jp && Jp.aktif) {
          P0.tm += dt;
          if (P0.tm > 3) {
            P0.tm = -4;
            kabar('Tersangkut? Tekan R atau Ke gerbang terakhir.', 3);
          }
        } else P0.tm = 0;
      }
      if ((tU -= dt) <= 0) {
        tU = 0.2;
        urutkan();
        if (BL.fase === 'selesai' && !BL.beres && semua.every(q => q.selesai || q.hilang)) {
          BL.beres = true;
          hasil();
        }
      }
    }
    // dua drone bersenggolan: yang belum merasakan sentuhan diberi akibat setara di rotor yang paling dekat, sama seperti di bot.js
    const akhir = J => (J.kejadian.length ? J.kejadian[J.kejadian.length - 1].t : 0);
    let paksaT = 0;
    function balas(q, r, w) {
      const J = q === P0 ? o.jatuhP() : q.J,
        x = (r.D.p.x - q.D.p.x) / 2,
        z = (r.D.p.z - q.D.p.z) / 2,
        S = sin(q.D.yaw),
        C = cos(q.D.yaw),
        u = C * x + S * z,
        v = -S * x + C * z;
      let n = 0,
        e = 1e9;
      for (let i = 0; i < 4; i++) {
        const t = Jatuh.ROTOR[i],
          d = hypot(t.x - u, t.z - v);
        if (d < e) {
          e = d;
          n = i;
        }
      }
      J.rusak[n] = max(J.rusak[n], w > 2.2 ? 1 : 0.12 + w * 0.22);
      J.paksa(true);
      paksaT = 0.1;
    }
    // kena bola cahaya: terdorong searah bolanya, baling-baling di sisi itu lepas, selebihnya fisika jatuh yang sama dengan jatuh biasa
    function jatuhkan(q, x, y, z) {
      const J = q === P0 ? o.jatuhP() : q.J,
        v = q.D.v,
        S = sin(q.D.yaw),
        C = cos(q.D.yaw),
        u = -(C * x + S * z),
        w = S * x - C * z;
      if (!J) return;
      if (q === P0 && o.nyata && !o.nyata()) K.benturan(J);
      let n = 0,
        e = -9;
      for (let i = 0; i < 4; i++) {
        const r = Jatuh.ROTOR[i],
          d = r.x * u + r.z * w;
        if (d > e) {
          e = d;
          n = i;
        }
      }
      v.x += x * 3.2;
      v.y += y * 2 + 1.1;
      v.z += z * 3.2;
      J.rusak[n] = 1;
      q.rawan = true;
      J.paksa(true);
      paksaT = 0.1;
    }
    function senggol(dt) {
      if (paksaT > 0 && (paksaT -= dt) <= 0)
        for (const q of semua) (q === P0 ? o.jatuhP() : q.J).paksa(false);
      const nyataP = !o.nyata || o.nyata();
      for (const q of semua) {
        const J = q === P0 ? o.jatuhP() : q.J,
          t = akhir(J),
          l = q.tk0 || 0;
        q.kena = (J.aktif && !q.ak) || (t !== l && t > 0);
        q.ak = J.aktif;
        q.tk0 = t;
      }
      if (P0.kena) P0.tKena = performance.now();
      if (tunggak && performance.now() > tunggak.t) {
        const t = tunggak;
        tunggak = null;
        if (
          nyataP &&
          paksaT <= 0 &&
          !o.jatuhP().aktif &&
          !(P0.tKena > t.t - 500) &&
          t.b.by &&
          V.Distance(P0.D.p, t.b.D.p) < 4
        )
          balas(P0, t.b, t.w);
      }
      if (paksaT > 0) return;
      for (let i = 0; i < semua.length; i++)
        for (let k = i + 1; k < semua.length; k++) {
          const q = semua[i],
            r = semua[k];
          if (
            q === P0 &&
            r.jauh === 'teman' &&
            q.kena &&
            q.rapat &&
            r.by &&
            (BL.fase || r.rapat) &&
            nyataP &&
            V.Distance(q.D.p, r.D.p) < 0.75
          )
            Bareng.J.kirim('senggol', { w: +V.Distance(q.D.v, r.D.v).toFixed(2) }, r.teman);
          if (
            (!BL.fase && q === P0 && !r.rapat) ||
            q.jauh ||
            r.jauh ||
            q.kena === r.kena ||
            !q.rapat ||
            (!nyataP && q === P0)
          )
            continue;
          const x = q.D.p.x - r.D.p.x,
            y = q.D.p.y - r.D.p.y,
            z = q.D.p.z - r.D.p.z;
          if (x * x + y * y + z * z > 0.5) continue;
          const w = hypot(q.D.v.x - r.D.v.x, q.D.v.y - r.D.v.y, q.D.v.z - r.D.v.z),
            Jq = q === P0 ? o.jatuhP() : q.J,
            Jr = r.J;
          if (q.kena && !Jr.aktif) balas(r, q, w);
          else if (r.kena && !Jq.aktif) balas(q, r, w);
        }
    }
    const banding = (a, b) =>
      a.hilang !== b.hilang && !a.selesai && !b.selesai
        ? a.hilang
          ? 1
          : -1
        : a.selesai && b.selesai
          ? a.selesai - b.selesai
          : a.selesai
            ? -1
            : b.selesai
              ? 1
              : b.n - a.n || a.sisa - b.sisa;
    function urutkan() {
      for (const q of semua) {
        const g = gerbangNya(q);
        q.sisa = hypot(q.D.p.x - g.p[0], q.D.p.y - g.p[1], q.D.p.z - g.p[2]);
      }
      BL.urutan.sort(banding);
      for (let i = 0; i < BL.urutan.length; i++) BL.urutan[i].urut = i + 1;
    }
    // selisih di gerbang terakhir yang sudah dilewati keduanya: + tertinggal, - di depan
    function selisih() {
      const i = P0.urut - 1,
        q = BL.urutan[i ? i - 1 : 1],
        k = min(P0.n, q.n) - 1;
      return k < 1 ? null : P0.tg[k] + P0.penalti - q.tg[k] - q.penalti;
    }

    // ---------- suara ----------
    function bunyi(f, lama, kuat, jenis = 'sine') {
      const S = o.suara && o.suara(),
        c = S && S.ctx;
      if (!c || S.bisu || c.state !== 'running') return;
      const a = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime;
      a.type = jenis;
      a.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(kuat * 0.6, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0005, t + lama);
      a.connect(g);
      g.connect(c.destination);
      a.start(t);
      a.stop(t + lama + 0.05);
    }
    let dengung = null,
      tS = 0;
    function suaraBot(dt) {
      // satu suara untuk drone lawan yang paling dekat
      if ((tS += dt) < 0.06) return;
      tS = 0;
      const S = o.suara && o.suara(),
        c = S && S.ctx;
      if (!c || c.state !== 'running') return;
      if (!dengung) {
        if (!BL.fase && !tamu) return;
        const f = c.createBiquadFilter(),
          g = c.createGain(),
          a = c.createOscillator(),
          b = c.createOscillator();
        f.type = 'lowpass';
        f.frequency.value = 1700;
        g.gain.value = 0;
        a.type = 'sawtooth';
        b.type = 'triangle';
        a.connect(f);
        b.connect(f);
        f.connect(g);
        g.connect(c.destination);
        a.start();
        b.start();
        dengung = { a, b, g };
      }
      let q = null,
        d = 1e9;
      if ((BL.fase || tamu) && !D.menu && !S.bisu)
        for (const b of BL.bot) {
          const e = cam.globalPosition,
            l = hypot(b.D.p.x - e.x, b.D.p.y - e.y, b.D.p.z - e.z);
          if (l < d) {
            d = l;
            q = b;
          }
        }
      const r = q ? (q.jauh ? q.putar : q.K.keadaan.putaran) || 0 : 0,
        v = d > 70 ? 0 : min(0.045, 0.07 / max(1.3, d)) * r,
        t = c.currentTime;
      dengung.g.gain.setTargetAtTime(v, t, 0.08);
      if (v) {
        dengung.a.frequency.setTargetAtTime(max(40, 430 * r), t, 0.04);
        dengung.b.frequency.setTargetAtTime(max(40, 870 * r), t, 0.04);
      }
    }

    // ---------- masuk dan keluar mode balapan ----------
    const pasangTempur = () =>
      Xt ||
      (Xt = Tempur.pasang({
        kirim: d => {
          if (BR) kabarkan('tempur', d);
          else if (bebas && Bareng.J) Bareng.J.kirim('tempur', { ...d, id: 'bebas' });
        },
        pemilik: () => (BR ? BR.pemilik : ''),
        P0,
        D,
        tinggi,
        T: Tb,
        jal: () => (bebas ? bebas.J : jal),
        semua: () => semua,
        fase: () => (bebas ? 'lomba' : BL.fase),
        jatuhnya: q => (q === P0 ? o.jatuhP() : q.J),
        jatuhkan,
        bahan,
        jadikan,
        Jaring,
        kepala,
        udara,
        misi: () => Ms(),
        suara: () => o.suara && o.suara(),
        rel: () => Tempat.modul.jalurRel,
        kabar: (t, d) =>
          kabar(bebas && t.includes('Ke gerbang') ? 'Kena! Sebentar lagi kamu kembali.' : t, d),
        kabarHabis: () => {
          habis = 0;
        },
        hud: el.hud,
        ui: $('ui'),
        warna: rgb,
      }));
    const Ms = () => o.misi && o.misi(),
      Bt = () => o.bot && o.bot();
    // selama balapan World.ulangi (pilihan lain di menu Jeda) berarti keluar dari balapan
    function mulai(dari) {
      if (bebas) BL.bebasAtur(false);
      mulaiB(dari);
    }
    let mauIkut = null; // main online: yang sudah menekan Ikut
    function mulaiB(dari) {
      // dari = keterangan balapan bersama yang dikirim teman
      const U = window.Bareng;
      if (!(dari && dari.S)) {
        dari = null;
        if (U && U.ramai) {
          let L = U.kawan().filter(
            q => q.diri.siap && q.diri.lokasi === o.lokasi && !(U.online && q.diri.lomba),
          );
          if (U.online && L.length && !mauIkut) {
            if (layar) layarPilih(false);
            U.tutup && U.tutup();
            D.menu = false;
            U.ajakBalap(L, ingat.j || 'biasa', A => {
              if (BL.fase) return;
              mauIkut = A;
              try {
                mulai();
              } finally {
                mauIkut = null;
              }
            });
            return;
          }
          if (mauIkut) L = L.filter(q => mauIkut.includes(q));
          const s = !U.online && L.find(q => q.diri.lomba && q.diri.lihat);
          if (s) {
            U.pasang().kabar('Tunggu ' + U.namaDari(s.diri) + ' selesai dulu', 3);
            return;
          }
          if (L.length) dari = undang(L);
        }
      }
      BR = dari;
      if (BR) {
        ingat.l = BR.l;
        ingat.t = BR.t;
        ingat.p = BR.p;
        if ('j' in ingat) ingat.j = BR.j;
        benih = BR.benih | 0;
        U.tutup && U.tutup();
        U.J.ubah({ lomba: BR.id });
      }
      BL.bersama = !!BR;
      pasangPeserta();
      siapkan();
      tk = TINGKAT[ingat.t];
      putaran = ingat.p;
      const baruJ = ambilJalur(ingat.l);
      simpan();
      layarPilih(false);
      document.body.classList.remove('balap-hasil');
      el.hasil.hidden = true;
      if (!simpanan) {
        const M = Ms(),
          b = Bt();
        simpanan = {
          mode: K.mode(),
          fpv: D.fpv,
          pemain: D.pemain,
          misi: M && M.mode,
          bot: !!(b && b.keadaan.nyala),
          lihat: false,
          diri: Tb.diri,
          tanda: World.tanda,
          coba: World.cobaLagi,
          ulangi: World.ulangi,
          letakBot: World.letakBot,
          peta: World.peta,
        };
        if (b && b.keadaan.menonton) b.tonton(false);
        if (b) b.atur(false, false);
        if (M) M.mode = 'balap';
        World.ulangi && World.ulangi();
        if (M) {
          M.sasaran = null;
          M.pesan('', 0);
        }
        Tb.diri = P0.id;
        K.lomba(true);
        World.lomba = true;
        document.body.classList.add('balapan');
        World.tanda = () => {
          if (BL.fase === 'selesai' || P0.selesai) return null;
          const g = gerbangNya(P0);
          tanda.p.set(g.p[0], g.p[1] + g.T / 2 + 1, g.p[2]);
          tanda.jarak = hypot(D.p.x - g.p[0], D.p.y - g.p[1], D.p.z - g.p[2]);
          return tanda.jarak < 22 || !el.arah.hidden ? null : tanda;
        };
        World.letakBot = () => null;
        World.cobaLagi = () => {
          if (BL.fase === 'lomba') pulihkan(P0);
          else if (BL.fase === 'selesai') mulai();
          return true;
        };
        World.ulangi = () => {
          const M = Ms();
          if (M && M.mode !== 'balap') simpanan.misi = M.mode;
          selesai();
        };
        World.tambahPeta = peta;
      }
      if (jal !== baruJ || !mG) {
        jal = baruJ;
        gambarGerbang();
      }
      bingkaiPeta();
      BL.beres = false;
      D.menu = false;
      if (ingat.j === 'tempur' && window.Tempur) tp = pasangTempur();
      else if (tp) {
        tp.tutup();
        tp = null;
      }
      if (tp) el.hud.append(tp.el.isiE);
      mulaiLagi();
      $('c').focus();
    }
    const tanda = { p: new V(), jarak: 0 };
    // latar peta dari kanvas tanah, dipotong persegi di sekitar lintasan; dipakai peta kecil dan layar pilih
    function latar(x, n, J) {
      let a = 1e9,
        b = -1e9,
        d = 1e9,
        e = -1e9;
      for (let i = 0; i < J.N; i++) {
        a = min(a, J.px[i]);
        b = max(b, J.px[i]);
        d = min(d, J.pz[i]);
        e = max(e, J.pz[i]);
      }
      const s = max(b - a, e - d) * 1.24,
        cx = (a + b) / 2,
        cz = (d + e) / 2,
        X = v => ((v - cx) / s + 0.5) * n,
        Z = v => ((v - cz) / s + 0.5) * n,
        T = Tempat.modul.tanah,
        k = T && T.kanvasPeta,
        U = window.Lokasi ? Lokasi.ukuran : 960;
      x.fillStyle = '#6f7a58';
      x.fillRect(0, 0, n, n);
      if (k) {
        const q = k.width / U;
        x.drawImage(k, (cx - s / 2 + U / 2) * q, (cz - s / 2 + U / 2) * q, s * q, s * q, 0, 0, n, n);
      }
      for (const j of Tempat.paket.jalur)
        if (/tol|cepat|rel/.test(j.jenis)) {
          x.beginPath();
          j.titik.forEach((p, i) => (i ? x.lineTo(X(p[0]), Z(p[2])) : x.moveTo(X(p[0]), Z(p[2]))));
          x.strokeStyle = j.jenis === 'rel' ? '#3b3a37' : '#a9aaa6';
          x.lineWidth = j.jenis === 'tol' ? (24 / s) * n : j.jenis === 'cepat' ? (12 / s) * n : 3;
          x.stroke();
        }
      return { s, cx, cz, X, Z };
    }
    function bingkaiPeta() {
      const c = document.createElement('canvas');
      c.width = c.height = 296;
      const q = latar(c.getContext('2d'), 296, jal);
      World.peta = { lx: q.s, lz: q.s, cx: q.cx, cz: q.cz, dasar: () => c };
      petaP = null;
      mini();
    }
    function selesai(diam) {
      // keluar: semua dikembalikan seperti sebelum balapan, pemain di alasnya lagi
      if (!simpanan) return;
      const s = simpanan,
        M = Ms(),
        b = Bt();
      simpanan = null;
      BL.fase = '';
      if (BR) {
        kabarkan('mundur', { id: BR.id });
        if (BR.pemilik === Bareng.J?.id) {
          const q = penerus('');
          if (q) kabarkan('pemilik', { id: BR.id, p: q });
        }
        BR = null;
        BL.bersama = false;
        if (Bareng.J) Bareng.J.ubah({ lomba: '' });
        pasangPeserta();
      }
      if (tp) {
        tp.tutup();
        tp = null;
        if (o.nyata && !o.nyata()) World.benturan && World.benturan();
      }
      tampak(false);
      for (const q of semua) Tb.letak(q.id, NaN);
      for (const i of idG) Tb.letak(i, NaN);
      if (mG) {
        mG.dispose();
        mG = null;
        for (const i of idG) Tb.gerak(i, null);
        idG.length = 0;
      }
      for (const q of semua) (q === P0 ? o.jatuhP() : q.J).paksa(false);
      Tb.diri = s.diri;
      World.tanda = s.tanda;
      World.cobaLagi = s.coba;
      World.ulangi = s.ulangi;
      World.letakBot = s.letakBot;
      World.tambahPeta = null;
      World.peta = s.peta;
      mini();
      World.lomba = false;
      K.lomba(false);
      K.rem(false);
      K.mode(s.mode);
      if (M) M.mode = s.misi;
      D.fpv = s.fpv;
      D.pemain = s.pemain;
      document.body.classList.remove('balapan', 'balap-hasil');
      el.hasil.hidden = true;
      el.hud.hidden = true;
      angkaBesar('');
      if (b && s.bot) b.atur(true, false);
      D.menu = false;
      World.ulangi && World.ulangi();
      World.gantiKamera && World.gantiKamera();
      World.pandangBaru && World.pandangBaru();
    }
    function finis() {
      BL.fase = 'selesai';
      if (BR && Bareng.J) Bareng.J.ubah({ lomba: '' });
      if (tp) tp.finis();
      K.rem(true);
      bunyi(780, 0.18, 0.2);
      setTimeout(() => bunyi(1040, 0.18, 0.2), 160);
      setTimeout(() => bunyi(1560, 0.45, 0.2), 320);
      urutkan();
      const k = kunciRekor(),
        l = ingat.rekor[k];
      BL.rekorLama = l || 0;
      BL.rekorBaru = !l || P0.selesai < l;
      if (BL.rekorBaru) {
        ingat.rekor[k] = +P0.selesai.toFixed(2);
        simpan();
      }
      hasil();
    }

    // ---------- main bareng (bareng.js): tiap perangkat menghitung dronenya sendiri, bot dihitung satu perangkat, yang lain menerima letaknya ----------
    let BR = null,
      tamu = false,
      tJg = 0;
    const NAMA_BOT = WARNA.map(w => w[0]);
    const kabarkan = (n, d) => {
        const J = window.Bareng && Bareng.J;
        if (J && BR) J.kirim(n, { ...d, id: BR.id });
      },
      jatuhQ = q => (q.jauh ? !!(q.by && q.by.tanda & 1) : q.J.celaka()),
      sembunyikan = q => {
        q.D.p.set(0, -9000, 0);
        q.D.v.set(0, 0, 0);
        q.putar = 0;
      };
    function catLagi() {
      BL.bot.forEach((b, i) => {
        const c = rgb(b.warna);
        CT[i * 4] = c[0];
        CT[i * 4 + 1] = c[1];
        CT[i * 4 + 2] = c[2];
      });
    }
    function undang(L) {
      // yang menekan Mulai menyusun kursi: orang dulu, sisanya bot dengan warna yang belum dipakai
      const J = Bareng.J,
        S = [
          { id: J.id, nama: Bareng.namaDari(J.diri), w: J.diri.warna },
          ...L.slice(0, JUMLAH).map(q => ({ id: q.id, nama: Bareng.namaDari(q.diri), w: q.diri.warna })),
        ];
      for (let i = 0; S.length <= JUMLAH; i++)
        if (!S.some(s => s.w === i)) S.push({ id: '', nama: 'Bot ' + NAMA_BOT[i], w: i });
      BL.tawaran = null;
      const d = {
        id: J.id.slice(0, 6) + Math.random().toString(36).slice(2, 8),
        l: ingat.l,
        t: ingat.t,
        p: ingat.p,
        j: ingat.j || 'biasa',
        benih: (Math.random() * 1e9) | 0,
        S,
        pemilik: J.id,
        t0: performance.now() + Bareng.SIAP_MULAI,
      };
      J.kirim('mulai', d);
      return d;
    }
    function pasangPeserta() {
      // sebelum siapkan() boleh belum ada bot; dipanggil lagi di susunKursi
      if (!semua) return;
      kurangiSlot();
      const id = window.Bareng && Bareng.J ? Bareng.J.id : '';
      P0.kursi = 0;
      P0.nama = 'Kamu';
      P0.warna = '#ffffff';
      P0.hilang = false;
      if (!BR) {
        BL.bot.forEach((b, i) => {
          b.jauh = b.teman = '';
          b.by = null;
          b.hilang = false;
          b.kursi = b.no;
          [b.nama, b.warna] = WARNA[i % WARNA.length];
          if (b.D.p.y < -8000) b.D.p.set(0, 50, 0);
          b.D.sikap = null;
        });
        catLagi();
        return;
      }
      let i = 0;
      BR.S.forEach((s, k) => {
        if (s.id && s.id === id) {
          P0.kursi = k;
          P0.warna = WARNA[s.w][1];
          return;
        }
        const b = BL.bot[i++];
        if (!b) return;
        b.kursi = k;
        b.nama = s.nama;
        b.warna = WARNA[s.w][1];
        b.teman = s.id;
        b.jauh = s.id ? 'teman' : BR.pemilik === id ? '' : 'bot';
        b.hilang = false;
        const q = s.id && Bareng.J && Bareng.J.teman.get(s.id);
        b.by = q ? q.bayang : s.id ? null : new window.Jaring.Bayang();
        if (s.id && !q) b.hilang = true;
      });
      catLagi();
      tamu = BL.tamu = false;
    }
    const susunKursi = pasangPeserta;
    function langkahJauh(b, dt) {
      const p = b.D.p,
        y = b.by,
        t = performance.now();
      b.rawan = false;
      if (b.hilang || !y) {
        sembunyikan(b);
        return;
      }
      b.px = p.x;
      b.py = p.y;
      b.pz = p.z;
      if (!y.ada || t - y.t > 60000) return;
      y.maju(t);
      p.set(y.s[0], y.s[1], y.s[2]);
      b.D.v.set(y.vs[0], y.vs[1], y.vs[2]);
      b.D.yaw = y.yaw;
      b.D.sikap = y.qs;
      b.putar = y.putar;
      b.tJ = y.tanda & 1 ? b.tJ + dt : 0;
      if (tp && 'kebal' in b) b.kebal = y.tanda & 4 ? 1 : 0;
      if (t - y.t > 400) b.D.v.set(0, 0, 0);
    }
    // bot dijalankan perangkat yang memulai; kalau ia hilang atau diam 2 detik, orang di kursi berikutnya mengambil alih dari letak terakhir
    const penerus = kecuali => {
      const J = Bareng.J;
      if (!J || !BR) return '';
      for (const s of BR.S) {
        if (!s.id || s.id === kecuali || s.id === BR.pemilik) continue;
        if (s.id === J.id) {
          if (!document.hidden && simpanan) return s.id;
          continue;
        }
        const b = BL.bot.find(b => b.teman === s.id);
        if (b && !b.hilang && J.teman.has(s.id) && b.by && performance.now() - b.by.t < 1500) return s.id;
      }
      return '';
    };
    function jagaPemilik(dt) {
      if ((tJg += dt) < 0.5) return;
      tJg = 0;
      const J = Bareng.J;
      if (!J || BR.pemilik === J.id || !BL.bot.some(b => b.jauh === 'bot')) return;
      const t = performance.now();
      let akhirT = BR.t0;
      for (const b of BL.bot) if (b.jauh === 'bot' && b.by.t > akhirT) akhirT = b.by.t;
      if (J.teman.has(BR.pemilik) && t - Math.max(akhirT, BR.tAlih || 0) < 2000) return;
      if (penerus(BR.pemilik) === J.id) {
        kabarkan('pemilik', { p: J.id });
        gantiPemilik(J.id);
      }
    }
    function gantiPemilik(id) {
      if (!BR) return;
      BR.pemilik = id;
      BR.tAlih = performance.now();
      const aku = !Bareng.J || id === Bareng.J.id;
      for (const b of BL.bot) {
        if (b.teman) continue;
        if (aku && b.jauh) ambilAlih(b);
        else if (!aku && !b.jauh) {
          b.jauh = 'bot';
          b.by = new window.Jaring.Bayang();
          Tb.letak(b.id, NaN);
        }
      }
    }
    function ambilAlih(b) {
      const p = b.D.p;
      b.jauh = '';
      b.by = null;
      b.D.sikap = null;
      b.D.pitch = b.D.roll = 0;
      b.K.ulang(b.D);
      b.tJ = 0;
      let m = 1e9;
      for (let i = 0; i < jal.N; i++) {
        const d = (p.x - jal.px[i]) ** 2 + (p.y - jal.py[i]) ** 2 + (p.z - jal.pz[i]) ** 2;
        if (d < m) {
          m = d;
          b.i = i;
        }
      }
      b.f = 0;
      b.a = sisi(b, gerbangNya(b));
      b.t0 = 0;
      b.stik.fill(0);
      b.rawan = true;
      b.tm = 0;
      if (b.selesai) {
        b.usai = 0.01;
        b.yU = p.y + 3 + b.no;
      } else if (m > 36) pulihkan(b);
    }
    const cariKursi = k => (P0.kursi === k ? P0 : BL.bot.find(b => b.kursi === k));
    BL.barengMilik = () =>
      BR && BL.fase && Bareng.J && BR.pemilik === Bareng.J.id
        ? BL.bot.filter(b => !b.jauh).map(b => ({ D: b.D, J: b.J, K: b.K, no: b.kursi, n: b.n }))
        : null;
    BL.kebal = no => {
      const q = no ? cariKursi(no) : P0;
      return !!(tp && q && q.kebal > 0) || (!no && !!bebas && D.menu);
    };
    // ---------- terbang bebas bersama: drone teman memakai gambar yang sama dengan drone lawan, bisa saling tabrak, dan bisa tembak-tembakan ----------
    let bebas = null,
      tunggak = null;
    const teman1 = q => BL.bot.find(b => b.teman === q.id);
    BL.barengTamu = L => {
      if (BL.fase) return;
      const ada = !!(L && L.length);
      if (bebas && !(window.Bareng && Bareng.ramai)) BL.bebasAtur(false);
      if (!ada && !tamu) return;
      if (ada && !semua)
        try {
          siapkan();
        } catch (e) {
          catat('balap', e);
          return;
        }
      if (ada && L.length > BL.bot.length) tambahSlot();
      const J = window.Bareng && Bareng.J;
      if (ada) {
        P0.kursi = J.diri.warna;
        for (const b of BL.bot) if (b.teman && !L.some(q => q.id === b.teman)) b.teman = '';
        for (const q of L)
          if (!teman1(q)) {
            const b = BL.bot.find(b => !b.teman);
            if (b) {
              b.teman = q.id;
              b.lepas = 0;
              b.dekatKu = NaN;
              b.kebal = 0;
              b.tJ = 0;
              b.ditembak = null;
              b.mengenai = b.dikena = b.tembakan = 0;
              b.jedaT = 0;
            }
          }
      }
      for (let i = 0; i < BL.bot.length; i++) {
        const b = BL.bot[i],
          q = ada && b.teman && L.find(q => q.id === b.teman);
        b.jauh = 'teman';
        if (!q) {
          b.by = null;
          b.usai = 1;
          sembunyikan(b);
          Tb.letak(b.id, NaN);
          continue;
        }
        const y = q.bayang,
          w = WARNA[q.diri.warna][1],
          jauhKu = hypot(y.s[0] - D.p.x, y.s[1] - D.p.y, y.s[2] - D.p.z);
        b.by = y;
        b.kursi = q.diri.warna;
        b.nama = Bareng.namaDari(q.diri);
        b.usai = q.diri.tembak ? 0 : 1;
        b.D.p.set(y.s[0], y.s[1], y.s[2]);
        b.D.v.set(y.vs[0], y.vs[1], y.vs[2]);
        b.D.yaw = y.yaw;
        b.D.sikap = y.qs;
        b.putar = y.putar;
        b.kebal = y.tanda & 4 ? 1 : 0;
        if (!(y.tanda & 1)) b.tJ = 0;
        if (!(abs(jauhKu - b.dekatKu) < 2.5)) b.lepas = 0;
        b.dekatKu = jauhKu;
        if (b.lepas < 15) b.lepas = jauhKu > 0.85 ? b.lepas + 1 : 0;
        if (b.warna !== w || !b.rgb) {
          b.warna = w;
          const c = (b.rgb = rgb(w));
          CT[i * 4] = c[0];
          CT[i * 4 + 1] = c[1];
          CT[i * 4 + 2] = c[2];
        }
      }
      if (ada !== tamu) {
        tamu = BL.tamu = ada;
        if (mD) {
          mD.setEnabled(ada);
          mC.setEnabled(ada);
        }
        if (!ada) {
          for (const b of BL.bot) {
            b.teman = '';
            b.usai = 0;
          }
          pasangPeserta();
        }
      }
      if (ada) {
        const dt = min(0.1, engine.getDeltaTime() / 1000);
        mata.copyFrom(cam.globalPosition);
        if (mD) {
          letakGambar();
          suaraBot(dt);
        }
        if (bebas) {
          tp.sembunyi(D.menu);
          el.hudB.hidden = D.menu;
          if (!D.menu) tp.perbarui(dt);
          const n = 'Mengenai ' + P0.mengenai + ' · Kena ' + P0.dikena;
          tulis(el.skor, n);
          if (P0.mengenai !== bebas.skor) {
            bebas.skor = P0.mengenai;
            J.ubah({ skor: P0.mengenai });
          }
        }
        if (performance.now() > habis && !el.kabar.classList.contains('off')) el.kabar.classList.add('off');
      }
    };
    function langkahBebas(dt) {
      let dekat = false;
      const nyataP = !o.nyata || o.nyata();
      for (const b of BL.bot) {
        const n = b.by && b.lepas >= 15 && nyataP && !(b.by.tanda & 1) && b.dekatKu < 12;
        if (n && b.dekatKu < 1.8) dekat = true;
        b.rapat = n;
        Tb.letak(b.id, n ? b.D.p.x : NaN, b.D.p.y, b.D.p.z, b.D.yaw, 0, dt);
        if (b.by && b.by.tanda & 1) b.tJ += dt;
      }
      P0.rapat = dekat;
      senggol(dt);
      if (!bebas) return;
      tp.langkah(dt);
      const M = Ms(),
        Jp = o.jatuhP();
      if (M) M.baterai = 100;
      if (Jp && (Jp.celaka() || Jp.diam)) {
        P0.tJ += dt;
        if (P0.tJ > JEDA_JATUH && !tp.tunggu(P0)) kembaliBebas();
      } else P0.tJ = 0;
    }
    // kotak peluru dan tempat kembali tersebar di sekitar alas. Urutannya tetap, jadi sama di semua perangkat
    let amanE = null;
    BL.lapang = (x, y, z, r) => (amanE ||= aturAman())(x, y, z, r);
    function aturAman() {
      const kosong = ambilJalur(daftar[0].id).kosong,
        rel = Tempat.modul.jalurRel || [];
      return (x, y, z, r) => {
        if (!kosong(x, y, z, r)) return false;
        for (const j of rel) {
          const d = j.terdekat(x, z);
          if (d.jarak < 4 && abs(y - j.letak(d.s)[1]) < 7) return false;
        }
        return true;
      };
    }
    function arena() {
      const A = Ms().alas,
        aman = BL.lapang,
        sebar = (n, r0, r1, y0, dy, jarak, a0) => {
          const L = [];
          for (let i = 0; i < 90 && L.length < n; i++) {
            const r = r0 + (r1 - r0) * sqrt((i % 30) / 30),
              a = a0 + i * 2.39996,
              x = A.x + sin(a) * r,
              z = A.z - cos(a) * r;
            for (let k = 0; k < 4; k++) {
              const y = max(tinggi(x, z), A.y - 6) + y0 + (i % 3) * dy + k * 2.5;
              if (aman(x, y, z, 1.3)) {
                if (L.every(q => hypot(q.x - x, q.y - y, q.z - z) > jarak))
                  L.push({ i: 0, u: 0, x, y, z, t: 0, s: 1 });
                break;
              }
            }
          }
          return L;
        };
      return {
        kotak: sebar(16, 9, 80, 2.4, 1.6, 11, 0.7),
        mulai: sebar(10, 22, 70, 5, 2, 12, 2),
        N: 1,
        lebar: [1],
        A,
      };
    }
    function kembaliBebas() {
      // di udara, di tempat yang paling jauh dari teman, menghadap ke tengah
      let g = null,
        n = -1;
      for (const s of bebas.J.mulai) {
        let d = 99;
        for (const b of BL.bot)
          if (b.by && !b.usai) d = min(d, hypot(b.D.p.x - s.x, b.D.p.y - s.y, b.D.p.z - s.z));
        d += R() * 12;
        if (d > n) {
          n = d;
          g = s;
        }
      }
      if (!g) {
        World.ulangi();
        tp.kembali(P0);
        return;
      }
      D.p.set(g.x, g.y, g.z);
      D.v.set(0, 0, 0);
      D.yaw = atan2(bebas.J.A.x - g.x, -(bebas.J.A.z - g.z));
      D.pitch = D.roll = 0;
      D.auto = false;
      ulangArah(P0);
      P0.tJ = 0;
      tp.kembali(P0);
      if (o.nyata && !o.nyata()) World.benturan && World.benturan();
      World.pandangBaru && World.pandangBaru();
    }
    BL.bebasAtur = ya => {
      if (ya === !!bebas) return;
      const J = window.Bareng && Bareng.J;
      if (ya) {
        if (BL.fase || !window.Tempur || !J || !tamu) return;
        bebas = { J: null, mode: K.mode(), coba: World.cobaLagi, bot: false, skor: 0 };
        try {
          bebas.J = arena();
        } catch (e) {
          catat('balap', e);
          bebas = null;
          return;
        }
        P0.warna = WARNA[J.diri.warna][1];
        P0.selesai = 0;
        P0.tJ = 0;
        tp = pasangTempur();
        el.hudB.prepend(tp.el.isiE);
        tp.mulai('sedang', 1);
        for (const b of BL.bot) b.rgb = rgb(b.warna);
        World.cobaLagi = () => {
          if (P0.tJ > 0) {
            kembaliBebas();
            return true;
          }
          return bebas.coba ? bebas.coba() : false;
        };
        K.mode('cepat');
        document.body.classList.add('tembakBebas');
        el.hudB.hidden = false;
        J.ubah({ tembak: true, skor: 0 });
        kabar(
          document.body.classList.contains('touch')
            ? 'Ambil kotak bercahaya, tembak dengan tombol bulat.'
            : 'Ambil kotak bercahaya, lalu tekan F untuk menembak.',
          6,
        );
      } else {
        World.cobaLagi = bebas.coba;
        K.mode(bebas.mode);
        el.hud.append(tp.el.isiE);
        tp.tutup();
        tp = null;
        bebas = null;
        P0.tJ = 0;
        P0.warna = '#ffffff';
        document.body.classList.remove('tembakBebas');
        el.hudB.hidden = true;
        if (o.nyata && !o.nyata()) World.benturan && World.benturan();
        if (J) J.ubah({ tembak: false });
      }
    };
    Object.defineProperty(BL, 'bebas', { get: () => !!bebas });
    const judulPilih = () => {
      const U = window.Bareng,
        L = U && U.ramai ? U.kawan().filter(q => q.diri.siap && q.diri.lokasi === o.lokasi) : [];
      return L.length
        ? 'Balapan bareng ' + (L.length === 1 ? U.namaDari(L[0].diri) : min(L.length, JUMLAH) + ' teman')
        : 'Balapan lawan ' + JUMLAH + ' drone';
    };
    if (window.Bareng)
      Bareng.pada((n, q, d, v, off, w, t) => {
        try {
          if (n === 'mulai') {
            if (
              !d ||
              !Array.isArray(d.S) ||
              d.S.length !== JUMLAH + 1 ||
              !daftar.some(l => l.id === d.l) ||
              !Object.prototype.hasOwnProperty.call(TINGKAT, d.t) ||
              !Number.isFinite(d.t0)
            )
              return;
            const J = Bareng.J;
            if (!d.S.some(s => s.id === J.id) || (Bareng.online && !Bareng.setuju(q.id))) return;
            if ((BL.fase === 'lomba' && !P0.selesai) || (BL.fase === 'hitung' && BR && BR.pemilik < q.id))
              return;
            const S = d.S.map(s => ({
              id: String(s.id || ''),
              nama: Bareng.online
                ? s.id === J.id
                  ? J.diri.nama
                  : J.teman.has(s.id)
                    ? Bareng.namaDari(J.teman.get(s.id).diri)
                    : 'Bot ' + NAMA_BOT[jepit(s.w | 0, 0, WARNA.length - 1)]
                : String(s.nama || '').slice(0, 14),
              w: jepit(s.w | 0, 0, WARNA.length - 1),
            }));
            if (layar) layarPilih(false);
            mulai({
              id: String(d.id),
              l: d.l,
              t: d.t,
              p: jepit(d.p | 0, 1, 3),
              j: d.j === 'tempur' && window.Tempur ? 'tempur' : 'biasa',
              benih: d.benih,
              S,
              pemilik: q.id,
              t0: d.t0 - q.geser,
            });
            Bareng.pasang().kabar(Bareng.namaDari(q.diri) + ' memulai balapan', 3);
            return;
          }
          if (n === 'bubar') {
            if (BR) {
              for (const b of BL.bot)
                if (b.teman) {
                  b.hilang = true;
                }
              BR.pemilik = '';
              gantiPemilik('');
              for (const b of BL.bot) if (!b.teman && b.jauh) ambilAlih(b);
            }
            return;
          }
          if (n === 'senggol') {
            const b = BL.bot.find(b => b.teman === q.id);
            if (b && (BL.fase === 'lomba' || tamu))
              if (b && (BL.fase || b.lepas >= 15))
                tunggak = { t: performance.now() + 120, b, w: jepit(+d.w || 0, 0, 20) };
            return;
          }
          if (n === 'tempur' && bebas && d && d.id === 'bebas') {
            if (!(D.menu && d.a === 'k' && d.k === P0.kursi)) tp.terima(q, d, cariKursi);
            return;
          }
          if (!BR) return;
          if (n === 'bot') {
            if (q.id !== BR.pemilik) return;
            const b = cariKursi(d);
            if (b && b.jauh === 'bot') b.by.isi(v, off, w, t);
            return;
          }
          if (n === 'keluar' || (n === 'mundur' && d.id === BR.id)) {
            const b = BL.bot.find(b => b.teman === q.id);
            if (b && !b.selesai) b.hilang = true;
            if (BL.fase === 'selesai' && !el.hasil.hidden) {
              urutkan();
              hasil();
            }
            return;
          }
          if (!d || d.id !== BR.id) return;
          if (n === 'gerbang') {
            const b = cariKursi(d.k | 0);
            if (
              !b ||
              !b.jauh ||
              (b.jauh === 'teman' && b.teman !== q.id) ||
              (b.jauh === 'bot' && q.id !== BR.pemilik)
            )
              return;
            b.n = jepit(d.n | 0, 0, 199);
            b.tg[max(0, b.n - 1)] = +d.t || 0;
            b.penalti = +d.p || 0;
            if (d.s) {
              b.selesai = +d.s;
              if (BL.fase === 'selesai' && !el.hasil.hidden) {
                urutkan();
                hasil();
              }
            }
            return;
          }
          if (n === 'pemilik') {
            if (BR.S.some(s => s.id === d.p)) gantiPemilik(d.p);
            return;
          }
          if (n === 'tempur' && tp && tp.terima) tp.terima(q, d, cariKursi);
        } catch (e) {
          catat('balap', e);
        }
      });

    // ---------- layar ----------
    const gaya = document.createElement('style');
    gaya.textContent = `
#balapHud{position:absolute;left:50%;top:46px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;height:36px;padding:0 14px;border-radius:8px;background:#191a18b8;color:#fff;font:500 14px Inter,system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums}#balapHud b{font:800 20px Nunito,sans-serif}#balapHud b::before{content:'Posisi ';font:600 13px Inter,sans-serif;opacity:.75}#balapHud [hidden]{display:none}#balapHud b small{font:600 13px Inter,sans-serif;opacity:.75}
.touch.balapan:not(.tanpa-aksi) #aksi{display:flex!important}.touch.balapan:not(.tempur) #aksi .t{display:none}.touch.balapan:not(.tanpa-aksi) #roda,.touch.tempur:not(.tanpa-aksi) #roda{display:block!important;position:fixed;right:12px;top:150px;height:130px}@media(max-height:480px){.touch.balapan:not(.tanpa-aksi) #roda,.touch.tempur:not(.tanpa-aksi) #roda{top:52px;height:112px}}.balap-hasil #roda,.balap-buka #roda,.bareng-buka #roda{display:none!important}
#tembakHud{position:absolute;left:50%;top:46px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;height:34px;padding:0 14px;border-radius:8px;background:#191a18b8;color:#fff;font:600 14px Inter,system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums}#tembakHud[hidden]{display:none}@media(max-width:480px){.tembakBebas #balapKabar{top:156px;white-space:normal;width:max-content;max-width:calc(100vw - 32px);text-align:center}.tembakBebas #tempurBaris{top:196px}}.tembakBebas #rusak,.tembakBebas #pesan{display:none!important}.touch.tembakBebas.tempur:not(.tanpa-aksi) #aksi{display:flex!important;top:auto;right:56px;bottom:180px}@media(max-height:480px){#tembakHud{top:42px;height:30px}.touch.tembakBebas.tempur:not(.tanpa-aksi) #aksi{right:150px;bottom:40px}}@media(max-width:480px){.touch.tembakBebas.tempur:not(.tanpa-aksi) #aksi{right:56px;bottom:204px}}
#balapAngka{position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);color:#fff;font:800 clamp(54px,13vh,110px)/1 Nunito,sans-serif;text-shadow:0 2px 12px #0009;white-space:nowrap}#balapKabar{position:absolute;left:50%;top:92px;transform:translateX(-50%);padding:6px 13px;border-radius:8px;background:#191a18c8;color:#fff;font-size:14px;transition:opacity .2s;white-space:nowrap}#balapKabar.off{opacity:0}
#balapArah{position:absolute;top:44%;display:flex;flex-direction:column;align-items:center;color:#fff;font:600 13px Inter,sans-serif;text-shadow:0 1px 3px #000b}#balapArah svg{width:46px;height:46px;fill:none;stroke:#f2622a;stroke-width:9;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 1px 2px #0009)}#balapArah.kiri{left:22px}#balapArah.kanan{right:22px}#balapArah.kanan svg{transform:scaleX(-1)}
.balapan #aksi,.balapan .h2 .bar .barTugas,.balapan .h2 .bar #kecepatan,.balapan .h2 .bar>span:has(.bat),.balapan .h2 .bar>.n,.balapan .h2 .bar [data-balap],.balapan #mark svg{display:none!important}.balapan #pesan{display:none}.balapan #mark{color:#fff;text-shadow:0 1px 3px #000c}#balapBalik{display:none}.balapan #balapBalik{display:block}@media(max-width:900px){.balapan .h2 .bar{gap:14px}body:not(.balapan) .h2 .bar>.wide{display:none}}@media(max-width:480px){body:not(.balapan) .h2 .bar{gap:6px;padding:0 6px}body:not(.balapan) .h2 .bar>b:not(.barTugas){display:none}}.balap-hasil .st,.balap-hasil .h2 .bar>b{display:none!important}@media(max-width:480px){.touch.balapan #balapKabar{top:322px!important}}
.balap-buka #menu,.balap-buka #ui>section,.balap-buka #mark{visibility:hidden}
.balapK{position:absolute;pointer-events:auto;background:#fcfcfa;color:#292925;border-radius:14px;box-shadow:0 8px 30px #0005;font:400 15px/1.4 Inter,system-ui,sans-serif;overflow:auto;overscroll-behavior:contain}.balapK h2{font:800 clamp(21px,4.4vh,28px)/1.1 Nunito,sans-serif;margin:0}.balapK button{color:inherit;font-family:inherit}.balapK .aksi{display:flex;gap:8px}.balapK .aksi button{flex:1;height:46px;border-radius:10px;border:1.5px solid #292925;font-size:15px;font-weight:600;white-space:nowrap}.balapK .aksi .utama{background:#292925;color:#f4f4f0;flex:1.6}
#balapPilih{left:50%;top:50%;transform:translate(-50%,-50%);width:min(620px,calc(100vw - 24px));max-height:calc(100% - 24px);padding:20px 22px;display:grid;gap:14px}#balapPilih .lt{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}#balapPilih .lt button{display:grid;grid-template-columns:76px 1fr;gap:0 12px;align-items:center;text-align:left;padding:9px;border:1.5px solid #d9d9d2;border-radius:11px}#balapPilih .lt button[aria-pressed=true]{border-color:#f2622a;box-shadow:inset 0 0 0 1px #f2622a}#balapPilih canvas{width:76px;height:76px;border-radius:8px;display:block}#balapPilih .lt b{display:block;font-size:16px}#balapPilih .lt span{display:block;font-weight:400;font-size:13px;line-height:1.35;color:#5c5c55}
#balapPilih .br{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap}#balapPilih .br>span{width:62px;font-size:14px}#balapPilih .ps{display:flex;flex:1 1 230px;border:1px solid #d9d9d2;border-radius:10px;padding:3px;gap:3px}#balapPilih .ps button{flex:1;height:36px;border-radius:7px;font-weight:500;font-size:14px;color:#5c5c55}#balapPilih .ps button[aria-pressed=true]{background:#292925;color:#f4f4f0}#balapPilih .kt{margin:0;font-size:13.5px;color:#5c5c55}
#balapHasil{left:50%;top:50%;transform:translate(-50%,-50%);width:min(430px,calc(100vw - 24px));max-height:calc(100% - 24px);padding:18px 20px;display:grid;gap:12px}#balapHasil ol{list-style:none;margin:0;padding:0;font-variant-numeric:tabular-nums}#balapHasil li{display:grid;grid-template-columns:22px 14px 1fr auto;gap:9px;align-items:center;padding:6px 0;border-top:1px solid #e4e4de}#balapHasil li.aku{font-weight:700}#balapHasil li i{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 1px #0003}#balapHasil li em{font-style:normal;font-weight:400;font-size:13px;color:#5c5c55;margin-left:6px}#balapHasil li em.kn{display:block;margin-left:0}#balapHasil p{margin:0;font-size:14px;color:#5c5c55}
#menu .balapT{display:flex;gap:8px;margin:0 0 12px}#menu .balapT button{flex:1;height:42px;border:1.5px solid var(--ink);border-radius:10px;font-weight:600;font-size:15px;white-space:nowrap}
@media(max-height:480px){#balapPilih,#balapHasil{padding:11px 16px;gap:8px}#balapPilih canvas{width:56px;height:56px}#balapPilih .lt button{grid-template-columns:56px 1fr;padding:6px}#balapPilih .ps button{height:31px}#balapPilih .br{flex-wrap:nowrap}#balapPilih .ps{flex-basis:0}#balapPilih:has(.jn){width:min(780px,calc(100vw - 24px));grid-template-columns:1fr 1fr}#balapPilih:has(.jn)>*{grid-column:1/-1}#balapPilih:has(.jn)>:nth-child(n+5):nth-child(-n+8){grid-column:auto}#balapPilih:has(.jn)>:nth-child(5),#balapPilih:has(.jn)>:nth-child(7){order:1}#balapPilih:has(.jn)>:nth-child(6),#balapPilih:has(.jn)>:nth-child(8){order:2}#balapPilih:has(.jn)>:nth-child(9){order:3}#balapPilih .kt{font-size:13px}.balapK .aksi button{height:40px}#balapHasil li{padding:3px 0}#balapHasil li em.kn{display:inline;margin-left:8px}#balapHasil{width:min(560px,calc(100vw - 24px))}#balapHud{top:42px;height:32px}#balapKabar{top:80px}.touch #balapArah{top:32%}}
@media(max-width:480px){#balapHud{gap:9px;padding:0 10px;font-size:13px}#balapPilih{padding:16px 14px}#balapPilih .lt{grid-template-columns:1fr}.h2 .bar [data-balap]{font-size:13px}.touch #balapHud{top:44px}#balapKabar{top:88px}.touch.balapan .h2 canvas{top:92px}.balapK .aksi button{font-size:14px;padding:0 4px}}`;
    document.head.append(gaya);
    const buat = (t, a = {}, ...isi) => {
        const e = document.createElement(t);
        for (const k in a) k in e ? (e[k] = a[k]) : e.setAttribute(k, a[k]);
        e.append(...isi);
        return e;
      },
      tombol = (t, f, c = '') => {
        const b = buat('button', { type: 'button', textContent: t, className: c });
        b.onclick = f;
        return b;
      };
    let menuLalu = null;
    const el = {};
    {
      const t = n => buat('span', { className: n });
      el.posisi = buat('b', {}, buat('span'), buat('small'));
      el.lap = t('l');
      el.jam = t('j');
      el.beda = t('d');
      el.hud = buat('div', { id: 'balapHud', hidden: true }, el.posisi, el.lap, el.jam, el.beda);
      el.angka = buat('div', { id: 'balapAngka', role: 'status' });
      el.kabar = buat('div', { id: 'balapKabar', className: 'off', role: 'status' });
      el.arah = buat('div', { id: 'balapArah', hidden: true });
      el.arah.innerHTML = '<svg viewBox="0 0 60 60"><path d="M38 10 18 30l20 20"/></svg><span></span>';
      el.hasil = buat('div', { id: 'balapHasil', className: 'balapK', hidden: true });
      el.pilih = buat('div', { id: 'balapPilih', className: 'balapK', hidden: true, role: 'dialog' });
      el.pilih.setAttribute('aria-label', 'Balapan');
      const u = $('ui');
      el.skor = buat('span');
      el.hudB = buat('div', { id: 'tembakHud', hidden: true }, el.skor);
      u.append(el.hudB, el.hud, el.arah, el.angka, el.kabar, el.hasil, el.pilih);
      const bar = document.querySelector('#h2 .bar'),
        b = tombol('Balapan', () => buka());
      b.dataset.balap = 1;
      bar.insertBefore(b, bar.querySelector('[data-a=cam]'));
      el.balik = tombol('Ke gerbang terakhir', () => {
        if (BL.fase === 'lomba' && !P0.selesai && !D.menu) pulihkan(P0);
        $('c').focus();
      });
      el.balik.id = 'balapBalik';
      el.balik.title = 'Kembali ke gerbang terakhir (R)';
      bar.insertBefore(el.balik, b);
      const M = document.querySelector('#menu .p'),
        lj = M.querySelector('.lanjut') || M.querySelector('.go');
      el.menu = buat('div', { className: 'balapT' });
      const pil = M.querySelector('.pil');
      pil ? pil.before(el.menu) : lj.before(el.menu);
      isiMenu();
    }
    function isiMenu() {
      const a = !!simpanan;
      if (a === menuLalu) return;
      menuLalu = a;
      el.menu.replaceChildren(
        ...(a
          ? [
              tombol('Ulangi balapan', () => mulai()),
              tombol('Ganti lintasan', () => buka()),
              tombol('Keluar balapan', () => selesai()),
            ]
          : [tombol('Balapan', () => buka())]),
      );
    }
    const tulis = (e, t) => {
        if (e.textContent !== t) e.textContent = t;
      },
      angkaBesar = t => tulis(el.angka, String(t));
    let habis = 0;
    const kabar = (t, d) => {
      tulis(el.kabar, t);
      el.kabar.classList.remove('off');
      habis = performance.now() + d * 1000;
    };
    // peta kecil lintasan untuk layar pilih
    function petaLintasan(c, L) {
      const n = 152;
      c.width = c.height = n;
      const x = c.getContext('2d'),
        J = ambilJalur(L.id),
        { X, Z } = latar(x, n, J);
      x.beginPath();
      for (let i = 0; i <= J.N; i++) {
        const q = i % J.N;
        i ? x.lineTo(X(J.px[q]), Z(J.pz[q])) : x.moveTo(X(J.px[q]), Z(J.pz[q]));
      }
      x.lineJoin = 'round';
      x.strokeStyle = '#191a18a0';
      x.lineWidth = 9;
      x.stroke();
      x.strokeStyle = '#ff7a3c';
      x.lineWidth = 5;
      x.stroke();
      x.beginPath();
      x.arc(X(J.px[0]), Z(J.pz[0]), 7, 0, 7);
      x.fillStyle = '#fff';
      x.fill();
    }
    function layarPilih(ya) {
      layar = ya ? 'pilih' : '';
      el.pilih.hidden = !ya;
      document.body.classList.toggle('balap-buka', ya);
    }
    let dariMenu = false;
    function buka() {
      try {
        siapkan();
        for (const L of daftar) ambilJalur(L.id);
      } catch (e) {
        catat('balap', e);
        return;
      }
      if (!layar) dariMenu = D.menu;
      const M = Ms();
      if (!D.menu) {
        D.menu = true;
      }
      el.hasil.hidden = true;
      isiPilih();
      layarPilih(true);
    }
    function tutup() {
      layarPilih(false);
      if (simpanan && BL.fase === 'selesai' && !dariMenu) {
        D.menu = false;
        el.hasil.hidden = false;
      } else if (!dariMenu) D.menu = false;
      World.pandangBaru && World.pandangBaru();
    }
    function isiPilih() {
      const lt = buat('div', { className: 'lt', role: 'group' }),
        kt = buat('p', { className: 'kt' }),
        rk = buat('p', { className: 'kt' }),
        jn = buat('p', { className: 'kt jn' }),
        tb = [],
        segar = () => {
          jn.textContent =
            ingat.j === 'tempur'
              ? 'Lewati kotak bercahaya untuk dapat peluru, tembak dengan ' +
                (document.body.classList.contains('touch')
                  ? 'tombol bulat di kanan.'
                  : 'tombol foto (F). Yang kena akan jatuh.')
              : '';
          jn.hidden = !jn.textContent;
          for (const [b, f] of tb) b.setAttribute('aria-pressed', f());
          kt.textContent =
            ingat.t === 'ringan' ? 'Kamu cukup maju. Drone membelok dan naik turun sendiri.' : '';
          kt.hidden = !kt.textContent;
          const r = ingat.rekor[kunciRekor()];
          rk.textContent = r ? 'Catatan terbaikmu ' + jam(r) : '';
          rk.hidden = !r;
        };
      for (const L of daftar) {
        const J = ambilJalur(L.id),
          c = buat('canvas'),
          b = buat(
            'button',
            { type: 'button' },
            c,
            buat('div', {}, buat('b', {}, L.nama), buat('span', {}, L.ket)),
          );
        petaLintasan(c, L);
        b.onclick = () => {
          ingat.l = L.id;
          segar();
        };
        tb.push([b, () => ingat.l === L.id]);
        lt.append(b);
      }
      const baris = (n, P) => {
        const k = buat('div', { className: 'ps', role: 'group' });
        k.setAttribute('aria-label', n);
        for (const [t, pilih, f] of P) {
          const b = tombol(t, () => {
            pilih();
            segar();
          });
          tb.push([b, f]);
          k.append(b);
        }
        return buat('div', { className: 'br' }, buat('span', {}, n), k);
      };
      el.pilih.replaceChildren(
        buat('h2', {}, judulPilih()),
        ...(window.Tempur
          ? [
              baris(
                'Jenis',
                [
                  ['Adu cepat', 'biasa'],
                  ['Sambil tembak', 'tempur'],
                ].map(([t, j]) => [
                  t,
                  () => {
                    ingat.j = j;
                  },
                  () => ingat.j === j,
                ]),
              ),
              jn,
            ]
          : []),
        lt,
        baris(
          'Lawan',
          Object.keys(TINGKAT).map(n => [
            TINGKAT[n].nama,
            () => {
              ingat.t = n;
            },
            () => ingat.t === n,
          ]),
        ),
        kt,
        baris(
          'Putaran',
          [1, 2, 3].map(n => [
            String(n),
            () => {
              ingat.p = n;
            },
            () => ingat.p === n,
          ]),
        ),
        rk,
        buat(
          'div',
          { className: 'aksi' },
          tombol('Batal', tutup),
          tombol('Mulai', () => mulai(), 'utama'),
        ),
      );
      segar();
    }
    function hasil() {
      const n = P0.urut,
        isi = BL.urutan.map(q => {
          const li = buat(
            'li',
            { className: q === P0 ? 'aku' : '' },
            String(q.urut),
            buat('i'),
            buat('span', {}, q.nama),
            q.selesai ? jam(q.selesai) : q.hilang ? 'keluar' : 'masih terbang',
          );
          li.children[0].style.background = q.warna;
          if (q.penalti) li.children[1].append(buat('em', {}, '+' + q.penalti + ' dtk gerbang'));
          if (tp)
            li.children[1].append(
              buat('em', { className: 'kn' }, 'mengenai ' + q.mengenai + ', kena ' + q.dikena),
            );
          return li;
        });
      const r = ingat.rekor[kunciRekor()];
      el.hasil.replaceChildren(
        buat('h2', {}, n === 1 ? 'Juara 1!' : 'Finis urutan ' + n),
        buat('ol', {}, ...isi),
        buat(
          'p',
          {},
          (BL.rekorBaru
            ? BL.rekorLama
              ? 'Catatan terbaik baru. Sebelumnya ' + jam(BL.rekorLama) + '.'
              : 'Ini catatan pertamamu.'
            : 'Catatan terbaik ' + jam(r) + '.') +
            ' ' +
            daftar.find(l => l.id === ingat.l).nama +
            ', ' +
            (tp ? 'tempur, ' : '') +
            TINGKAT[ingat.t].nama +
            ', ' +
            putaran +
            ' putaran.' +
            (ingat.t === 'ringan' && n < 3
              ? ' Berani coba tingkat Sedang? Di sana kamu membelok sendiri.'
              : ''),
        ),
        buat(
          'div',
          { className: 'aksi' },
          tombol('Selesai', () => selesai()),
          tombol('Lintasan', () => buka()),
          tombol('Ulangi', () => mulai(), 'utama'),
        ),
      );
      el.hasil.hidden = layar === 'pilih';
      document.body.classList.add('balap-hasil');
    }
    let petaP = null;
    function peta(x, Q) {
      // jalur, gerbang berikutnya, dan drone bot di peta kecil. Q(x, z) = titik di kanvas
      if (!BL.fase) return;
      if (!petaP) {
        petaP = new Path2D();
        for (let i = 0; i <= jal.N; i += 3) {
          const j = i % jal.N,
            [a, b] = Q(jal.px[j], jal.pz[j]);
          i ? petaP.lineTo(a, b) : petaP.moveTo(a, b);
        }
        petaP.closePath();
      }
      x.lineWidth = 6;
      x.strokeStyle = '#191a1880';
      x.stroke(petaP);
      x.lineWidth = 3;
      x.strokeStyle = '#ffffffc0';
      x.stroke(petaP);
      if (tp) {
        x.beginPath();
        for (const k of tp.kotak)
          if (k.t <= 0) {
            const [a, b] = Q(k.x, k.z);
            x.rect(a - 4, b - 4, 8, 8);
          }
        x.fillStyle = '#4fdbe6';
        x.fill();
      }
      const g = gerbangNya(P0),
        [a, b] = Q(g.p[0], g.p[2]);
      x.beginPath();
      x.arc(a, b, 9, 0, 7);
      x.fillStyle = '#f2622a';
      x.fill();
      x.lineWidth = 2;
      x.strokeStyle = '#fff';
      for (const q of BL.bot) {
        const [c, d] = Q(q.D.p.x, q.D.p.z);
        x.beginPath();
        x.arc(c, d, 7, 0, 7);
        x.fillStyle = q.warna;
        x.fill();
        x.stroke();
      }
    }
    const pandang = new V();
    function hud() {
      el.hud.hidden = (BL.fase !== 'lomba' && BL.fase !== 'hitung') || D.menu;
      if (el.hud.hidden) {
        if (!el.arah.hidden) el.arah.hidden = true;
        return;
      }
      tulis(el.posisi.children[0], String(P0.urut));
      tulis(el.posisi.children[1], '/' + semua.length);
      el.lap.hidden = putaran < 2;
      tulis(el.lap, 'Putaran ' + jepit(floor((P0.n - 1) / jal.G.length) + 1, 1, putaran) + '/' + putaran);
      tulis(el.jam, jam(BL.waktu + P0.penalti));
      const s = BL.fase === 'lomba' ? selisih() : null;
      tulis(
        el.beda,
        s === null || ingat.t === 'ringan' ? '' : (s > 0 ? '+' : '−') + abs(s).toFixed(1).replace('.', ','),
      );
      // penunjuk arah kalau gerbang berikutnya di luar pandangan
      const g = gerbangNya(P0);
      pandang.set(g.p[0], g.p[1], g.p[2]);
      V.TransformCoordinatesToRef(pandang, cam.getViewMatrix(), pandang);
      const depan = -pandang.z,
        k = Math.tan(cam.fov / 2) * engine.getAspectRatio(cam),
        luar = pandang.lengthSquared() > 100 && (depan < 0.1 || abs(pandang.x) > depan * k * 0.92);
      if (el.arah.hidden === luar) el.arah.hidden = !luar;
      if (luar) {
        const c = pandang.x < 0 ? 'kiri' : 'kanan';
        if (el.arah.className !== c) el.arah.className = c;
        tulis(el.arah.children[1], Math.round(hypot(pandang.x, pandang.y, pandang.z)) + ' m');
      }
    }
    function perbarui(dt) {
      // tiap bingkai, hanya bekerja selama balapan
      if (!BL.fase) {
        if (D.menu && menuLalu !== false) isiMenu();
        return;
      }
      const M = Ms();
      if (tp) tp.sembunyi(D.menu);
      if (D.menu) {
        isiMenu();
        suaraBot(dt);
        if (!el.hud.hidden) hud();
        if (!el.hasil.hidden) el.hasil.hidden = true;
        if (el.angka.textContent) el.angka.style.visibility = 'hidden';
        return;
      }
      if (el.angka.style.visibility) el.angka.style.visibility = '';
      if (M) M.baterai = 100;
      if (BL.fase === 'selesai' && el.hasil.hidden && !layar) el.hasil.hidden = false;
      mata.copyFrom(cam.globalPosition);
      if (mD) letakGambar();
      if (tp) tp.perbarui(dt);
      suaraBot(dt);
      if (performance.now() > habis && !el.kabar.classList.contains('off')) el.kabar.classList.add('off');
      if ((tH += dt) > 0.08) {
        tH = 0;
        hud();
      }
    }
    addEventListener(
      'keydown',
      e => {
        if (layar === 'pilih') {
          if (e.code === 'Escape') {
            tutup();
            e.stopImmediatePropagation();
          } else if (e.code === 'Enter' && !(e.target.closest && e.target.closest('button'))) {
            mulai();
            e.preventDefault();
          }
          return;
        }
        if (!simpanan) return;
        if (/^Key[THB]$/.test(e.code)) e.stopImmediatePropagation();
        if (BL.fase === 'selesai' && e.code === 'Enter' && !D.menu) mulai();
      },
      true,
    );
    Object.assign(BL, {
      langkah,
      perbarui,
      buka,
      tutup,
      mulai,
      selesai,
      atur: atasi,
      pilih(l, t, p, j) {
        if (l) ingat.l = l;
        if (t) ingat.t = t;
        if (p) ingat.p = p;
        if (j) ingat.j = j;
      },
      ulangGerbang: () => pulihkan(P0),
      uji: {
        semua: () => semua,
        jalur: () => jal,
        mesh: () => [mG, mD, mC],
        ambilJalur,
        benih: b => {
          benih = b | 0;
        },
        el,
        kemudi,
        P0,
        siapLaju,
        ingat: () => ingat,
        tempur: () => tp,
        pasangTempur,
      },
      daftar,
      get ada() {
        return !!simpanan;
      },
    });
    return BL;
  }
  return { pasang, LINTASAN, TINGKAT, JUMLAH, susunJalur };
})();
