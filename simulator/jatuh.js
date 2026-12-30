// Fisika saat drone tersentuh atau rusak: badan kaku 6 derajat bebas dengan empat rotor yang gaya angkatnya sendiri-sendiri. Tanpa Babylon, bisa dites di node.
// Selama tidak ada sentuhan dan baling-baling utuh, kendali.js yang memegang gerak. Di sini hanya: menjaga sentuhan, mengambil alih, lalu mengembalikan kalau sudah utuh dan stabil.
// Kerangka badan sama dengan drone.js: x kanan, y atas, z belakang (hidung -z). Dunia: x timur, y atas, z selatan. Hadap 0 = utara (-z).
// Urutan rotor di sini = drone.js: 0 depan kanan, 1 depan kiri, 2 belakang kanan, 3 belakang kiri. kendali.js memakai kiri, kanan, kiri, kanan, jadi dipetakan lewat URUT.
// PASTI: massa 249 g, putaran melayang 1257 rad/s (diukur). Letak motor, kaki, jari-jari bilah dibaca dari model drone.json supaya yang tampak bersentuhan memang bersentuhan
//   (model itu 351 mm antar motor silang, lebih besar dari 213 mm pesawat aslinya; pakai opsi rotor kalau modelnya diperkecil).
// TAKSIRAN: semua angka lain di blok konstanta (kelembaman rotor, torsi motor, tenaga patah, pantulan, gesekan, hambatan jatuh).
// KAPPA (torsi putar dibagi gaya angkat, meter) dipilih supaya rem putar sekuat yang terukur di video; daya melayangnya jadi 34 W, cocok dengan baterai 17 Wh untuk 30 menit.
(typeof window !== 'undefined' ? window : globalThis).Jatuh = (() => {
  const G = 9.81,
    M = 0.249,
    PI = Math.PI,
    W0 = 1257,
    F0 = (M * G) / 4,
    KT = F0 / (W0 * W0),
    KAPPA = 0.0105,
    FMAX = 2.2 * F0,
    IR = 2.2e-6,
    QM = 0.03,
    QREM = 0.006,
    LAG = 0.02,
    TANPA = -1e9;
  // arah: 1 = berlawanan jarum jam dilihat dari atas. Depan kanan berlawanan jarum jam, sama dengan K.arahPutar di kendali.js. Puntiran bilah di drone.json kebalikannya; tidak terlihat saat berputar kencang
  const URUT = [1, 0, 3, 2],
    NAMA = ['baling kanan depan', 'baling kiri depan', 'baling kanan belakang', 'baling kiri belakang'];
  const ROTOR = [
    { x: 0.1354, y: 0.0239, z: -0.1118, arah: 1, ex: 0.06, ey: 0.004, ez: -0.059 },
    { x: -0.1354, y: 0.0239, z: -0.1118, arah: -1, ex: -0.06, ey: 0.004, ez: -0.059 },
    { x: 0.1354, y: -0.0259, z: 0.1118, arah: -1, ex: 0.06, ey: -0.006, ez: 0.059 },
    { x: -0.1354, y: -0.0259, z: 0.1118, arah: 1, ex: -0.06, ey: -0.006, ez: 0.059 },
  ];
  const KAKI = [
      [0.036, -0.043, -0.056],
      [-0.036, -0.043, -0.056],
      [0.036, -0.043, 0.083],
      [-0.036, -0.043, 0.083],
    ],
    RK = 0.008,
    RB = 0.034,
    YB = -0.008,
    ZB0 = -0.075,
    ZB1 = 0.07,
    RL = 0.013,
    JR = 0.062;
  // kena = bagian putaran yang hilang tiap satu bilah lewat, patah = joule untuk merusak satu baling-baling penuh, mu = gesekan badan, e = pantulan
  const JENIS = {
    keras: { kena: 0.7, patah: 1.2, mu: 0.5, e: 0.3 },
    baja: { kena: 0.75, patah: 1, mu: 0.35, e: 0.33 },
    kayu: { kena: 0.55, patah: 2, mu: 0.5, e: 0.27 },
    seng: { kena: 0.5, patah: 1.4, mu: 0.35, e: 0.3 },
    kabel: { kena: 0.6, patah: 1.8, mu: 0.4, e: 0.25 },
    daun: { kena: 0.035, patah: 60, mu: 0.5, e: 0 },
    tanah: { kena: 0.5, patah: 1.5, mu: 0.6, e: 0.25 },
  };
  const KUPAS = 0.015,
    AMBANG = 0.7,
    RUSAKDAUN = 0.2,
    SISA = 0.04,
    SEHAT = 0.03,
    GIGIT = 3; // tepi bilah yang hilang pada rusak = 1 (m), batas patah, gaya angkat sisa sesudah patah, batas masih dianggap utuh. RUSAKDAUN = paling parah akibat daun saja (taksiran). GIGIT = laju benda terhadap rotor (m/s) saat pukulan bilah jadi merusak penuh: benda maju laju x pi / putaran di antara dua bilah lewat (3 m/s = 7,5 mm), dan tenaga gigitannya naik menurut kuadrat laju. Lebih pelan = bilah hanya tergores dan terlipat ke belakang di engselnya, putarannya hilang tetapi tidak patah (taksiran)
  // Badan untuk tabrakan = kumpulan bola: 4 kaki, 3 di tiap lengan (yang terakhir di motor), 4 di badan. bagian: 5 kaki, 6 lengan, 4 badan
  const susunBola = rotor => {
    const B = KAKI.map(k => [k[0], k[1], k[2], RK, 5]);
    for (const f of [1, 0.35, 0.68])
      for (const r of rotor)
        B.push([r.ex + (r.x - r.ex) * f, r.ey + (r.y - r.ey) * f, r.ez + (r.z - r.ez) * f, RL, 6]);
    for (const z of [ZB0, -0.027, 0.022, ZB1]) B.push([0, YB, z, RB, 4]);
    return B;
  };
  const jepit = (v, a, b) => (v < a ? a : v > b ? b : v),
    hambat = v => 0.255 + 0.0062 * v,
    halus = (a, b, v) => {
      v = jepit((v - a) / (b - a), 0, 1);
      return v * v * (3 - 2 * v);
    };

  // Momen inersia dari susunan massa (kg, taksiran pembagian): baterai, rangka, kamera, empat lengan, empat motor dengan baling-baling
  function inersia(rotor) {
    const I = [0, 0, 0],
      kotak = (m, a, b, c, x, y, z) => {
        I[0] += m * ((b * b + c * c) / 12 + y * y + z * z);
        I[1] += m * ((a * a + c * c) / 12 + x * x + z * z);
        I[2] += m * ((a * a + b * b) / 12 + x * x + y * y);
      };
    kotak(0.1, 0.05, 0.035, 0.09, 0, 0, 0.03);
    kotak(0.065, 0.08, 0.055, 0.17, 0, 0, 0);
    kotak(0.02, 0.035, 0.03, 0.03, 0, -0.02, -0.09);
    for (const r of rotor) {
      kotak(0.005, 0.06, 0.01, 0.05, (r.x + r.ex) / 2, (r.y + r.ey) / 2, (r.z + r.ez) / 2);
      kotak(0.011, 0.02, 0.015, 0.02, r.x, r.y, r.z);
    }
    return I;
  }

  // opsi: T (tabrak.js, boleh kosong), tinggi(x,z) = tanah, air(x,z,y) = tinggi muka air atau undefined, tajuk (kendali.js: di(x,y,z) kerapatan daun 0..1), rotor = letak motor pengganti, batas = tepi daerah terbang (m)
  function buat(opsi) {
    const T = opsi.T || null,
      tinggi = opsi.tinggi,
      air = opsi.air || null,
      tajuk = opsi.tajuk || null,
      R4 = opsi.rotor || ROTOR,
      I = inersia(R4),
      SX = R4.reduce((a, r) => a + r.x * r.x, 0),
      SZ = R4.reduce((a, r) => a + r.z * r.z, 0);
    // Float64Array dipakai supaya angka tidak dibungkus jadi benda baru tiap langkah
    const p = new Float64Array(3),
      v = new Float64Array(3),
      o = new Float64Array(3),
      q = new Float64Array([0, 0, 0, 1]),
      q0 = new Float64Array([0, 0, 0, 1]),
      R = new Float64Array(9),
      F = new Float64Array(3),
      Q = new Float64Array(3),
      w = new Float64Array(4),
      wc = new Float64Array(4),
      rusak = new Float64Array(4),
      macet = new Float64Array(4),
      kI = new Float64Array(2),
      sudutLama = new Float64Array(4),
      a3 = new Float64Array(3),
      b3 = new Float64Array(3),
      c3 = new Float64Array(3),
      d3 = new Float64Array(3),
      pLama = new Float64Array(3);
    const BL = susunBola(R4),
      NB = BL.length,
      BP = new Float64Array(NB * 3),
      BS = new Float64Array(NB * 3),
      out = opsi.T ? wadah(12) : null,
      NK = 40,
      K = []; // BP letak bola sekarang, BS sebelumnya
    const tali = { ada: false, i: 0, x: 0.1, y: 0.1, z: 0.1 };
    for (let i = 0; i < NK; i++)
      K.push({
        x: 0.1,
        y: 0.1,
        z: 0.1,
        nx: 0.1,
        ny: 0.1,
        nz: 0.1,
        d: 0.1,
        jenis: 'keras',
        vx: 0.1,
        vy: 0.1,
        vz: 0.1,
        bagian: 0,
        tuju: 0.1,
        j: 0.1,
        tx: 0.1,
        ty: 0.1,
        tz: 0.1,
        kn: 0.1,
      });
    const lubang = {
      x: 0.1,
      y: 0.1,
      z: 0.1,
      d: 0.1,
      nx: 0.1,
      ny: 0.1,
      nz: 0.1,
      rata: 0,
      jenis: 'keras',
      vx: 0.1,
      vy: 0.1,
      vz: 0.1,
    }; // hasil cakram lawan benda
    let nK = 0,
      t = 0,
      aktif = false,
      motor = true,
      goncang = 0,
      tTenang = 0,
      tDiam = 0,
      tNyala = 0,
      tMendarat = 0,
      tMati = 0,
      tJerat = 0,
      tKena = -1e9,
      tSentuh = -1e9,
      tParah = -1e9,
      tAman = 0,
      tBalik = 0,
      sela = 0,
      hantam = 0,
      lantai = TANPA,
      dekatT = false,
      basah = 0,
      paksa = false,
      gerak = false,
      kaget = true;
    const kapan = new Float64Array(8).fill(-1e9),
      aman = [],
      NA = 60;
    let iA = 0,
      nA = 0;
    for (let i = 0; i < NA; i++) aman.push({ x: 0, y: 0, z: 0, yaw: 0, t: 0 });
    const kejadian = [];
    const J = {
      rusak,
      putaran: w,
      q,
      qLama: q0,
      kejadian,
      aktif: false,
      diam: false,
      jatuh: false,
      tenggelam: false,
      motor: true,
      goncang: false,
      serahDarat: false,
      getar: 0,
      boros: 1,
      hantaman: 0,
      inersia: I,
      langkah,
      sehat: () => sehat(),
      celaka: () => celaka(),
      siap: () => aktif || !T || !T.sudah || T.sudah(),
      ulang,
      pindah,
      tandai,
      lantai: lantaiDi,
      titikUlang,
      sikap,
      layak: () => layak(),
      tenaga,
      paksa(ya) {
        paksa = !!ya;
      },
      patah: i => rusak[i] >= AMBANG,
      status: 'utuh',
    };

    function catat(k, benda, keras, x, y, z, patah) {
      // k: 0..3 baling-baling, 4 badan, 5 kaki, 6 lengan. Kejadian jarang, jadi boleh membuat benda baru
      if (t - kapan[k] < 0.15 && !patah) {
        kapan[k] = t;
        return;
      }
      kapan[k] = t;
      if (kejadian.length > 31) kejadian.shift();
      kejadian.push({
        t,
        bagian: k < 4 ? NAMA[k] : k === 5 ? 'kaki' : 'badan',
        benda,
        keras: Math.min(1, k < 4 ? (patah ? 1 : keras / 1.5) : keras / 8),
        titik: [x, y, z],
        patah: !!patah,
        rusak: k < 4 ? rusak[k] : 0,
      }); // keras 0..1: badan 8 m/s = 1, bilah 1,5 J = 1
    }
    const sehat = () =>
      rusak[0] < SEHAT &&
      rusak[1] < SEHAT &&
      rusak[2] < SEHAT &&
      rusak[3] < SEHAT &&
      !macet[0] &&
      !macet[1] &&
      !macet[2] &&
      !macet[3] &&
      !tali.ada;
    const patah = () => rusak[0] >= AMBANG || rusak[1] >= AMBANG || rusak[2] >= AMBANG || rusak[3] >= AMBANG,
      celaka = () => J.jatuh || J.tenggelam || tali.ada || patah(); // celaka = tidak bisa terbang lagi tanpa baling-baling baru
    const layak = () =>
      !J.tenggelam &&
      !tali.ada &&
      R[4] > 0.85 &&
      rusak[0] < AMBANG &&
      rusak[1] < AMBANG &&
      rusak[2] < AMBANG &&
      rusak[3] < AMBANG; // boleh menyalakan motor lagi sesudah jatuh
    function tenaga() {
      let e =
        0.5 * M * (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) +
        M * G * p[1] +
        0.5 * (I[0] * o[0] * o[0] + I[1] * o[1] * o[1] + I[2] * o[2] * o[2]);
      for (let i = 0; i < 4; i++) e += 0.5 * IR * w[i] * w[i];
      return e;
    }

    // ---------- aljabar kecil. R = badan ke dunia ----------
    function matriks() {
      const [x, y, z, s] = q;
      R[0] = 1 - 2 * (y * y + z * z);
      R[1] = 2 * (x * y - z * s);
      R[2] = 2 * (x * z + y * s);
      R[3] = 2 * (x * y + z * s);
      R[4] = 1 - 2 * (x * x + z * z);
      R[5] = 2 * (y * z - x * s);
      R[6] = 2 * (x * z - y * s);
      R[7] = 2 * (y * z + x * s);
      R[8] = 1 - 2 * (x * x + y * y);
    }
    function kd(u, x, y, z) {
      u[0] = R[0] * x + R[1] * y + R[2] * z;
      u[1] = R[3] * x + R[4] * y + R[5] * z;
      u[2] = R[6] * x + R[7] * y + R[8] * z;
    } // arah badan ke dunia
    function kb(u, x, y, z) {
      u[0] = R[0] * x + R[3] * y + R[6] * z;
      u[1] = R[1] * x + R[4] * y + R[7] * z;
      u[2] = R[2] * x + R[5] * y + R[8] * z;
    } // dunia ke badan
    function dariEuler(yaw, pt, rl) {
      // R = Ry(-yaw) Rx(-pitch) Rz(-roll), sama dengan simpul drone.js
      const a = -yaw / 2,
        b = -pt / 2,
        c = -rl / 2,
        sy = Math.sin(a),
        cy = Math.cos(a),
        sx = Math.sin(b),
        cx = Math.cos(b),
        sz = Math.sin(c),
        cz = Math.cos(c);
      q[0] = cy * sx * cz + sy * cx * sz;
      q[1] = sy * cx * cz - cy * sx * sz;
      q[2] = cy * cx * sz - sy * sx * cz;
      q[3] = cy * cx * cz + sy * sx * sz;
      matriks();
    }
    // impuls (dunia) di titik r dari pusat: laju dan putaran badan berubah
    function dorongan(rx, ry, rz, jx, jy, jz) {
      v[0] += jx / M;
      v[1] += jy / M;
      v[2] += jz / M;
      kb(c3, ry * jz - rz * jy, rz * jx - rx * jz, rx * jy - ry * jx);
      o[0] += c3[0] / I[0];
      o[1] += c3[1] / I[1];
      o[2] += c3[2] / I[2];
    }
    function gaya(rx, ry, rz, fx, fy, fz) {
      F[0] += fx;
      F[1] += fy;
      F[2] += fz;
      kb(c3, ry * fz - rz * fy, rz * fx - rx * fz, rx * fy - ry * fx);
      Q[0] += c3[0];
      Q[1] += c3[1];
      Q[2] += c3[2];
    }
    function lajuDi(u, rx, ry, rz) {
      kd(u, o[0], o[1], o[2]);
      const x = u[0],
        y = u[1],
        z = u[2];
      u[0] = v[0] + y * rz - z * ry;
      u[1] = v[1] + z * rx - x * rz;
      u[2] = v[2] + x * ry - y * rx;
    }
    function ringan(rx, ry, rz, nx, ny, nz) {
      kb(c3, ry * nz - rz * ny, rz * nx - rx * nz, rx * ny - ry * nx);
      return 1 / M + (c3[0] * c3[0]) / I[0] + (c3[1] * c3[1]) / I[1] + (c3[2] * c3[2]) / I[2];
    } // kebalikan massa yang terasa di titik itu

    const batas = (opsi.batas || 1e9) + 10,
      luar = () => Math.abs(p[0]) > batas || Math.abs(p[2]) > batas; // kereta tidak membawa drone keluar dari daerah terbang
    // ---------- jembatan ke tabrak.js: hanya tiga fungsi ini yang tahu bentuk keluarannya ----------
    const kapsul = (ax, ay, az, bx, by, bz, r) => T.sentuh(ax, ay, az, bx, by, bz, r, out); // bola yang bergeser dari a ke b
    function cakram(r, h) {
      const n = T.cakram(d3[0], d3[1], d3[2], R[1], R[4], R[7], r, out, b3[0] * h, b3[1] * h, b3[2] * h);
      let k = -1,
        d = 0;
      for (let i = 0; i < n; i++) {
        const u = out.s[i];
        if (u.jenis !== 'tanah' && u.jenis !== 'air' && u.dalam > d && !(u.id !== null && luar())) {
          d = u.dalam;
          k = i;
        }
      }
      if (k < 0) return 0;
      const u = out.s[k];
      lubang.x = u.x;
      lubang.y = u.y;
      lubang.z = u.z;
      lubang.d = d;
      lubang.nx = u.nx;
      lubang.ny = u.ny;
      lubang.nz = u.nz;
      lubang.rata = u.rata;
      lubang.jenis = u.jenis;
      lubang.vx = u.vx;
      lubang.vy = u.vy;
      lubang.vz = u.vz;
      return 1;
    }
    const turunkan = (x, y, z, jauh) => {
      const d = T.sinar(x, y, z, 0, -1, 0, jauh);
      return d >= 0 ? y - d : TANPA;
    };
    // permukaan benda di bawah titik (x,y,z), undefined kalau tidak ada. Dipakai kendali.js sebagai pengganti halangan(): sela tetap sela, dan tidak pernah jadi dinding
    // Hasil diingat per kotak 8 cm selama 0,25 s: yang lama cukup diperiksa di selisih tingginya
    const LN = 256,
      lk = new Float64Array(LN * 5).fill(1e18);
    function lantaiDi(x, z, y) {
      if (!T) return undefined;
      const u = Math.floor(x * 12.5),
        w2 = Math.floor(z * 12.5),
        k = (((u * 73) ^ (w2 * 151)) & (LN - 1)) * 5;
      let a;
      if (lk[k] === u && lk[k + 1] === w2 && t - lk[k + 4] < 0.25 && y >= lk[k + 2]) {
        a = lk[k + 2];
        if (y > lk[k + 3]) {
          const b = turunkan(x, y, z, y - lk[k + 3]);
          if (b > a) a = b;
          lk[k + 2] = a;
          lk[k + 3] = y;
        }
      } else {
        a = turunkan(x, y, z, 40);
        lk[k] = u;
        lk[k + 1] = w2;
        lk[k + 2] = a;
        lk[k + 3] = y;
        lk[k + 4] = t;
      }
      return a > TANPA ? a : undefined;
    }

    // ---------- mengumpulkan sentuhan ----------
    function tambah(x, y, z, nx, ny, nz, d, jenis, bagian, vx, vy, vz) {
      if (nK >= NK) return;
      const k = K[nK++];
      k.x = x;
      k.y = y;
      k.z = z;
      k.nx = nx;
      k.ny = ny;
      k.nz = nz;
      k.d = d;
      k.jenis = jenis;
      k.bagian = bagian;
      k.vx = vx;
      k.vy = vy;
      k.vz = vz;
      k.j = k.tx = k.ty = k.tz = 0;
    }
    function letakBola(awal) {
      for (let i = 0; i < NB; i++) {
        const b = BL[i],
          k = i * 3;
        kd(a3, b[0], b[1], b[2]);
        BS[k] = BP[k];
        BS[k + 1] = BP[k + 1];
        BS[k + 2] = BP[k + 2];
        BP[k] = p[0] + a3[0];
        BP[k + 1] = p[1] + a3[1];
        BP[k + 2] = p[2] + a3[2];
        if (awal) {
          BS[k] = BP[k];
          BS[k + 1] = BP[k + 1];
          BS[k + 2] = BP[k + 2];
        }
      }
    }
    function kumpul(tanah, benda) {
      nK = 0;
      for (let i = 0; i < NB; i++) {
        const b = BL[i],
          r = b[3],
          k = i * 3,
          X = BP[k],
          Y = BP[k + 1],
          Z = BP[k + 2];
        if (tanah && (i < 8 || i > 15)) {
          const g = tinggi(X, Z);
          if (Y - r < g + 0.04) {
            const e = 0.12,
              nx = (tinggi(X - e, Z) - tinggi(X + e, Z)) / (2 * e),
              nz = (tinggi(X, Z - e) - tinggi(X, Z + e)) / (2 * e),
              l = 1 / Math.sqrt(nx * nx + nz * nz + 1),
              d = r - (Y - g) * l;
            if (d > 0)
              tambah(X - nx * l * r, Y - l * r, Z - nz * l * r, nx * l, l, nz * l, d, 'tanah', b[4], 0, 0, 0);
          }
        }
        if (benda) {
          const n = kapsul(BS[k], BS[k + 1], BS[k + 2], X, Y, Z, r);
          for (let j = 0; j < n; j++) {
            const u = out.s[j];
            if (u.jenis === 'daun' || u.jenis === 'tanah' || u.jenis === 'air' || (u.id !== null && luar()))
              continue;
            tambah(u.x, u.y, u.z, u.nx, u.ny, u.nz, u.dalam, u.jenis, b[4], u.vx, u.vy, u.vz);
          }
        }
      }
    }

    // ---------- menyelesaikan sentuhan: impuls beruntun, pantulan, gesekan Coulomb ----------
    function selesaikan(h) {
      if (!nK) return 0;
      let kuat = 0,
        bergerak = false;
      const E0 = geraknya();
      for (let i = 0; i < nK; i++) {
        const k = K[i],
          rx = k.x - p[0],
          ry = k.y - p[1],
          rz = k.z - p[2];
        lajuDi(d3, rx, ry, rz);
        const vn = (d3[0] - k.vx) * k.nx + (d3[1] - k.vy) * k.ny + (d3[2] - k.vz) * k.nz;
        k.kn = ringan(rx, ry, rz, k.nx, k.ny, k.nz);
        k.tuju = vn < -0.35 ? -vn * (JENIS[k.jenis] || JENIS.keras).e : 0;
        if (Math.abs(k.vx) + Math.abs(k.vy) + Math.abs(k.vz) > 0.01) bergerak = true;
      }
      for (let u = 0; u < 10; u++)
        for (let i = 0; i < nK; i++) {
          const k = K[i],
            rx = k.x - p[0],
            ry = k.y - p[1],
            rz = k.z - p[2];
          lajuDi(d3, rx, ry, rz);
          let ux = d3[0] - k.vx,
            uy = d3[1] - k.vy,
            uz = d3[2] - k.vz;
          const vn = ux * k.nx + uy * k.ny + uz * k.nz,
            lama = k.j;
          k.j = Math.max(0, k.j + (k.tuju - vn) / k.kn);
          const dj = k.j - lama;
          if (dj) dorongan(rx, ry, rz, k.nx * dj, k.ny * dj, k.nz * dj);
          lajuDi(d3, rx, ry, rz);
          ux = d3[0] - k.vx;
          uy = d3[1] - k.vy;
          uz = d3[2] - k.vz;
          const n2 = ux * k.nx + uy * k.ny + uz * k.nz;
          ux -= n2 * k.nx;
          uy -= n2 * k.ny;
          uz -= n2 * k.nz;
          const l = Math.hypot(ux, uy, uz);
          if (l < 1e-6) continue;
          const s = 1 / ringan(rx, ry, rz, ux / l, uy / l, uz / l),
            jx = k.tx - ux * s,
            jy = k.ty - uy * s,
            jz = k.tz - uz * s,
            m = Math.hypot(jx, jy, jz),
            b = (JENIS[k.jenis] || JENIS.keras).mu * k.j,
            f = m > b ? b / m : 1;
          dorongan(rx, ry, rz, jx * f - k.tx, jy * f - k.ty, jz * f - k.tz);
          k.tx = jx * f;
          k.ty = jy * f;
          k.tz = jz * f;
        }
      if (!bergerak) {
        const E1 = geraknya();
        if (E1 > E0) {
          const f = Math.sqrt(E0 / E1);
          for (let i = 0; i < 3; i++) {
            v[i] *= f;
            o[i] *= f;
          }
        }
      } // impuls sentuhan tidak pernah menambah tenaga gerak
      // yang terbenam didorong keluar pelan; tenaga yang dipakai mengangkat diambil dari geraknya. Kalau hampir diam, naiknya dibatasi 0,02 mm tiap potongan
      for (let u = 0; u < 3; u++) {
        let ax = 0,
          ay = 0,
          az = 0,
          dm = 0.0015,
          b0 = 1;
        for (let i = 0; i < nK; i++) {
          const k = K[i],
            s = k.d - (ax * k.nx + ay * k.ny + az * k.nz);
          if (s > dm) {
            const g = Math.min(0.02, (s - dm) * 0.5);
            ax += k.nx * g;
            ay += k.ny * g;
            az += k.nz * g;
          }
        }
        if (u === 2) {
          if (ay > 0 && !bergerak) {
            const b = geraknya() / (M * G) + 2e-5;
            if (ay > b) {
              b0 = b / ay;
              ax *= b0;
              ay *= b0;
              az *= b0;
            }
          }
          p[0] += ax;
          p[1] += ay;
          p[2] += az;
          if (ay > 0) {
            const E = geraknya(),
              s = M * G * ay;
            if (E > 1e-9) {
              const f = Math.sqrt(Math.max(0, 1 - s / E));
              for (let i = 0; i < 3; i++) {
                v[i] *= f;
                o[i] *= f;
              }
            }
          }
        }
      }
      for (let i = 0; i < nK; i++) {
        const k = K[i],
          a = k.j / M;
        if (a > kuat) kuat = a;
        if (a > 0.35) catat(k.bagian, k.jenis, a, k.x, k.y, k.z);
      }
      return kuat;
    }
    const geraknya = () =>
      0.5 * M * (v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) +
      0.5 * (I[0] * o[0] * o[0] + I[1] * o[1] * o[1] + I[2] * o[2] * o[2]);

    // ---------- baling-baling ----------
    const jari = i => (rusak[i] >= AMBANG ? JR * 0.4 : JR - KUPAS * rusak[i]),
      angkat = i => (rusak[i] >= AMBANG ? SISA : (1 - 0.35 * rusak[i]) ** 4);
    // titik terdalam rotor i lawan benda dan tanah, hasil di lubang. d = dalamnya dari ujung bilah yang tersisa
    function cariLubang(i, tanah, benda3, h) {
      const r = R4[i],
        ra = jari(i);
      kd(d3, r.x, r.y, r.z);
      d3[0] += p[0];
      d3[1] += p[1];
      d3[2] += p[2];
      if (benda3) lajuDi(b3, d3[0] - p[0], d3[1] - p[1], d3[2] - p[2]);
      let ada = benda3 ? cakram(ra, h) : 0;
      if (tanah) {
        let m = 0,
          mx = 0,
          mz = 0;
        for (let k = 0; k < 8; k++) {
          const c = Math.cos((k * PI) / 4) * ra,
            s = Math.sin((k * PI) / 4) * ra,
            x = d3[0] + R[0] * c + R[2] * s,
            y = d3[1] + R[3] * c + R[5] * s,
            z = d3[2] + R[6] * c + R[8] * s,
            e = tinggi(x, z) - y;
          if (e > m) {
            m = e;
            mx = c;
            mz = s;
          }
        }
        if (m > 0) {
          const c = Math.min(ra, m / Math.max(0.15, Math.sqrt(Math.max(0, 1 - R[4] * R[4]))));
          if (!ada || c > lubang.d) {
            const f = (ra - c) / ra;
            mx *= f;
            mz *= f;
            lubang.x = d3[0] + R[0] * mx + R[2] * mz;
            lubang.y = d3[1] + R[3] * mx + R[5] * mz;
            lubang.z = d3[2] + R[6] * mx + R[8] * mz;
            if (f < 0.05) {
              lubang.x += R[0] * mx;
              lubang.z += R[8] * mz;
            }
            lubang.d = c;
            lubang.jenis = 'tanah';
            lubang.rata = 0;
            lubang.vx = lubang.vy = lubang.vz = 0;
            ada = 1;
          }
        }
      }
      return ada;
    }
    function gesekBilah(i, h) {
      // bilah memukul benda: putaran berpindah jadi dorongan di poros, bilah terkelupas atau patah
      const r = R4[i],
        jn = JENIS[lubang.jenis] || JENIS.keras,
        daun = lubang.jenis === 'daun',
        d = lubang.d,
        d0 = d + JR - jari(i);
      let x = lubang.x - d3[0],
        y = lubang.y - d3[1],
        z = lubang.z - d3[2];
      const px = d3[0] - p[0],
        py = d3[1] - p[1],
        pz = d3[2] - p[2],
        qx = d3[0],
        qy = d3[1],
        qz = d3[2];
      const n = x * R[1] + y * R[4] + z * R[7];
      x -= n * R[1];
      y -= n * R[4];
      z -= n * R[7];
      const l = Math.hypot(x, y, z);
      if (l < 1e-5) {
        x = R[0];
        y = R[3];
        z = R[6];
      } else {
        x /= l;
        y /= l;
        z /= l;
      }
      lajuDi(b3, px, py, pz);
      b3[0] -= lubang.vx;
      b3[1] -= lubang.vy;
      b3[2] -= lubang.vz;
      const gigit = daun ? 1 : Math.min(1, (b3[0] * b3[0] + b3[1] * b3[1] + b3[2] * b3[2]) / (GIGIT * GIGIT)),
        masuk = Math.max(0, b3[0] * x + b3[1] * y + b3[2] * z),
        w1 = w[i],
        f =
          1 -
          Math.pow(
            1 - jn.kena * (daun ? 1 : 0.1 + 0.9 * gigit) * jepit(d / 0.01, 0, 1) ** 1.5,
            (w1 * h) / PI,
          ),
        w2 = w1 * (1 - f),
        L = IR * (w1 - w2) * (rusak[i] >= AMBANG ? 0.4 : 1),
        P = L / Math.max(0.02, jari(i) - d * 0.5),
        s = -r.arah;
      const tx = s * (R[4] * z - R[7] * y),
        ty = s * (R[7] * x - R[1] * z),
        tz = s * (R[1] * y - R[4] * x),
        N = daun ? 0.1 : 2 - 1.5 * gigit,
        TG = 0.2 + 0.8 * gigit,
        G0 = geraknya();
      w[i] = w2;
      if (lubang.rata)
        dorongan(
          px,
          py,
          pz,
          P * (0.2 * tx + 0.5 * lubang.nx),
          P * (0.2 * ty + 0.5 * lubang.ny),
          P * (0.2 * tz + 0.5 * lubang.nz),
        );
      else dorongan(px, py, pz, P * (TG * tx - N * x), P * (TG * ty - N * y), P * (TG * tz - N * z)); // rata = menyapu bidang rebah (langit-langit). Sentuhan pelan (gigit kecil): bilah menekan benda dengan ujungnya, jadi drone lebih terdorong menjauh daripada terpelintir
      const G1 = geraknya(),
        G2 = G0 + 0.5 * IR * (w1 * w1 - w2 * w2);
      if (G1 > G2) {
        const u = Math.sqrt(G2 / G1);
        for (let k = 0; k < 3; k++) {
          v[k] *= u;
          o[k] *= u;
        }
      } // gerak badan tidak bertambah lebih dari tenaga yang hilang dari rotor
      if (rusak[i] < AMBANG) {
        // terkelupas paling banyak sedalam yang masuk; masuk dalam = patah
        const E = 0.5 * IR * (w1 * w1 - w2 * w2),
          lama = rusak[i],
          batas = daun ? RUSAKDAUN : d0 / KUPAS;
        let baru = Math.min(Math.max(lama, batas), lama + (E * gigit) / jn.patah);
        if (!daun && masuk > 2 && d0 > 0.01) baru += (masuk / 7) ** 2 * (jn === JENIS.tanah ? 0.6 : 1); // bilah yang nyaris berhenti pun patah kalau dihantamkan
        rusak[i] = baru;
        if (baru >= AMBANG) {
          rusak[i] = 1;
          tParah = t;
        }
        if (!daun || baru - lama > 0.02)
          catat(i, lubang.jenis, Math.max(E, masuk * 0.25), lubang.x, lubang.y, lubang.z, rusak[i] === 1);
      }
      if (lubang.jenis === 'kabel' && !tali.ada && d0 > 0.018 && w1 > 300 && masuk < 4) {
        tali.ada = true;
        tali.i = i;
        tali.x = lubang.x;
        tali.y = lubang.y;
        tali.z = lubang.z;
        macet[i] = 1;
        w[i] = 0;
        tParah = t;
        kaget = true;
        catat(i, 'kabel', 1, lubang.x, lubang.y, lubang.z, false);
      } // kawat membelit poros
      if (!daun) sentuhan();
      d3[0] = qx;
      d3[1] = qy;
      d3[2] = qz;
    }
    function sentuhan() {
      if (t - tSentuh > 2) tParah = t;
      tSentuh = t;
      goncang = 0.35;
      tTenang = 0;
      kaget = true;
    }

    // ---------- otak terbang: miring yang diminta kendali.js jadi putaran empat motor ----------
    function otak(s, c, H) {
      const S = Math.sin(s.yaw),
        C = Math.cos(s.yaw),
        g = J.getar,
        n1 = Math.sin(t * 41) + 0.7 * Math.sin(t * 57.3 + 1),
        n2 = Math.sin(t * 37 + 2) + 0.7 * Math.sin(t * 61.7 + 0.4),
        lb = Math.max(0, g - 0.55),
        tp = c.tp + (g * 0.07 + lb * 0.06) * n1,
        tr = c.tr + (g * 0.07 + lb * 0.06) * n2,
        vyr = c.vy - lb * 1.8,
        cr = Math.cos(tr),
        f = Math.sin(tp) * cr,
        r = Math.sin(tr),
        uy = Math.cos(tp) * cr,
        ux = S * f + C * r,
        uz = -C * f + S * r;
      let ex = R[4] * uz - R[7] * uy,
        ey = R[7] * ux - R[1] * uz,
        ez = R[1] * uy - R[4] * ux;
      if (R[1] * ux + R[4] * uy + R[7] * uz < 0) {
        const l = Math.max(0.05, Math.hypot(ex, ey, ez));
        ex /= l;
        ey /= l;
        ez /= l;
      }
      kb(a3, ex, ey, ez);
      const W = c.W,
        bt = 45 + 105 * Math.min(1, goncang * 5 + J.getar * 3),
        wy = R[4] > 0.5 ? jepit(R[3] * o[0] + R[4] * o[1] + R[5] * o[2], -3.5, 3.5) : 0,
        em = ((1.75 * (c.lm || 3.7)) / W) * (goncang > 0 || J.getar > 0.1 ? 2 : 1),
        ax0 = jepit(W * W * jepit(a3[0], -em, em) - 1.75 * W * (o[0] - R[3] * wy), -bt, bt),
        az0 = jepit(W * W * jepit(a3[2], -em, em) - 1.75 * W * (o[2] - R[5] * wy), -bt, bt); // berputar hadap sambil miring bukan kesalahan miring
      // vyr: getaran bilah yang rusak sedang mengacaukan sensor, jadi drone goyah dan pelan-pelan turun kecuali dilawan tongkat (taksiran)
      // gangguan yang dipelajari = percepatan putar yang diminta dikurangi yang terjadi. Rotor yang lemah jadi dilawan terus, tanpa menumpuk saat pilot memutar tongkat
      if (motor && nK === 0 && !kaget) {
        kI[0] = jepit(kI[0] + ((sudutLama[2] - (o[0] - sudutLama[0]) / H) * H) / 0.12, -110, 110);
        kI[1] = jepit(kI[1] + ((sudutLama[3] - (o[2] - sudutLama[1]) / H) * H) / 0.12, -110, 110);
      }
      kaget = false;
      sudutLama[0] = o[0];
      sudutLama[1] = o[2];
      sudutLama[2] = ax0;
      sudutLama[3] = az0;
      const ax = ax0 + kI[0],
        az = az0 + kI[1];
      const cc = Math.max(0.7, R[4]),
        ayM = jepit(5 * (vyr - s.vy), c.at && c.vy < -0.1 && s.vy < 0.3 ? -c.at : -c.av, c.av),
        Tt = R[4] < 0.1 ? 0.3 * G : jepit((G + ayM - s.gy) / cc, G * 0.3, G * 1.85);
      s.T += ((Tt - s.T) * H) / 0.055;
      let Ft = (M * Tt) / 4;
      const tegak = R[4] > 0.5,
        sb = tegak ? Math.sin(-s.rl) : 0,
        cb = tegak ? Math.cos(s.rl) : 1,
        Yt = -c.yr * (tegak ? Math.cos(s.pt) : 0.5),
        o1 = cb * Yt - (sb * (o[0] - sb * Yt)) / cb,
        lm = (goncang > 0 || J.getar > 0.1 ? 0.25 : 0.6) * Ft,
        pelan = c.yr * -o[1] >= 0 && Math.abs(c.yr) < Math.abs(o[1]),
        ak = pelan ? c.ak * 0.55 : c.ak,
        ty = (jepit((o1 - o[1]) * (pelan ? 12 : 8), -ak, ak) * I[1]) / (4 * KAPPA);
      let hi = -1e9,
        lo = 1e9;
      for (let i = 0; i < 4; i++) {
        const m = R4[i],
          u = Ft - (ax * I[0] * m.z) / SZ + (az * I[2] * m.x) / SX - m.arah * jepit(ty, -lm, lm);
        wc[i] = u;
        if (u > hi) hi = u;
        if (u < lo) lo = u;
      }
      const naik =
        lo < 0.04 * F0
          ? Math.min(0.04 * F0 - lo, 0.15 * F0, Math.max(0, FMAX - hi))
          : hi > FMAX
            ? Math.max(FMAX - hi, -Ft * 0.6)
            : 0; // sikap didahulukan dari tinggi
      for (let i = 0; i < 4; i++)
        wc[i] = motor && !macet[i] ? Math.sqrt(jepit(wc[i] + naik, 0.04 * F0, FMAX) / KT) : 0;
    }
    function putarMotor(h) {
      let listrik = 0;
      for (let i = 0; i < 4; i++) {
        const ptg = rusak[i] >= AMBANG,
          kq = KT * KAPPA * (ptg ? 0.15 : 1),
          qa = kq * w[i] * w[i],
          qm = motor && !macet[i] ? jepit(qa + (IR * (wc[i] - w[i])) / LAG, -QREM, QM) : 0;
        w[i] = Math.max(
          0,
          w[i] + ((qm - qa - (w[i] > 0 ? (motor && !macet[i] ? 1.5e-4 : 1.2e-3) : 0)) / IR) * h,
        );
        Q[1] -= R4[i].arah * qm;
        listrik += Math.max(0, qm) * w[i];
      }
      J.boros += ((listrik / (4 * KT * KAPPA * W0 * W0 * W0) - J.boros) * h) / 0.3;
    }

    // ---------- satu potongan waktu badan kaku ----------
    function maju(h, s, dekatTanah, dekatBenda) {
      F[0] = F[1] = F[2] = Q[0] = Q[1] = Q[2] = 0;
      matriks();
      putarMotor(h);
      const ge = lantai > TANPA ? 1 - jepit(1 - (p[1] - 0.051 - lantai), 0, 1) : 1,
        tanah = 1 + 0.13 * (1 - ge) * (1 - ge),
        up = R[4];
      let Ts = 0,
        Lr = 0;
      for (let i = 0; i < 4; i++) {
        // gaya angkat tiap rotor; aliran dari atas (naik) menguranginya, dari bawah menambah
        const r = R4[i];
        Lr += r.arah * w[i];
        if (w[i] < 5) continue;
        kd(d3, r.x, r.y, r.z);
        lajuDi(b3, d3[0], d3[1], d3[2]);
        const vc = (b3[0] - s.wx) * R[1] + (b3[1] - s.wy) * R[4] + (b3[2] - s.wz) * R[7],
          e = angkat(i);
        let f = KT * w[i] * w[i] * e * (up > 0 ? tanah : 1);
        f = Math.max(0, f - 0.1 * M * vc * e * Math.min(1.5, w[i] / W0));
        Ts += f;
        gaya(d3[0], d3[1], d3[2], R[1] * f, R[4] * f, R[7] * f);
      }
      // hambatan: kendali.js menakar hambatan terbang (termasuk rotor); tanpa daya angkat tinggal hambatan badan, sebanding kuadrat laju
      const daya = Math.min(1, Ts / (M * G)),
        rx = v[0] - s.wx,
        ry = v[1] - s.wy,
        rz = v[2] - s.wz,
        dr = hambat(Math.hypot(rx, rz)) * daya,
        l = Math.hypot(rx, ry, rz),
        kw =
          (1 - daya) * l * (0.045 + 0.035 * Math.abs(l > 0.01 ? (rx * R[1] + ry * R[4] + rz * R[7]) / l : 0));
      F[0] -= M * (dr + kw) * rx;
      F[1] -= M * kw * ry + M * G;
      F[2] -= M * (dr + kw) * rz;
      const wo = Math.hypot(o[0], o[1], o[2]),
        ko = 1.2e-4 + 3e-5 * wo;
      for (let i = 0; i < 3; i++) Q[i] -= ko * o[i];
      if (tali.ada) {
        const r = R4[tali.i];
        kd(d3, r.x, r.y, r.z);
        const x = tali.x - p[0] - d3[0],
          y = tali.y - p[1] - d3[1],
          z = tali.z - p[2] - d3[2],
          a = Math.hypot(x, y, z);
        if (a > 0.04) {
          lajuDi(b3, d3[0], d3[1], d3[2]);
          const f = 180 * (a - 0.04) - (1.2 * (b3[0] * x + b3[1] * y + b3[2] * z)) / a;
          if (f > 9) {
            tali.ada = false;
            rusak[tali.i] = 1;
            catat(tali.i, 'kabel', f, tali.x, tali.y, tali.z, true);
          } else if (f > 0) gaya(d3[0], d3[1], d3[2], (f * x) / a, (f * y) / a, (f * z) / a);
        }
        Q[0] -= 0.002 * o[0];
        Q[1] -= 0.002 * o[1];
        Q[2] -= 0.002 * o[2];
      }
      if (tajuk) daun(h);
      if (air) kuyup(h);
      const cx = o[0] * I[0],
        cy = o[1] * I[1] + IR * Lr,
        cz = o[2] * I[2],
        gx = o[1] * cz - o[2] * cy,
        gy = o[2] * cx - o[0] * cz,
        gz = o[0] * cy - o[1] * cx;
      const E0 = I[0] * o[0] * o[0] + I[1] * o[1] * o[1] + I[2] * o[2] * o[2];
      for (let i = 0; i < 3; i++) v[i] += (F[i] / M) * h;
      o[0] -= (gx / I[0]) * h;
      o[1] -= (gy / I[1]) * h;
      o[2] -= (gz / I[2]) * h;
      const E1 = I[0] * o[0] * o[0] + I[1] * o[1] * o[1] + I[2] * o[2] * o[2],
        eg = E1 > 1e-12 ? Math.sqrt(E0 / E1) : 1;
      for (let i = 0; i < 3; i++) o[i] = o[i] * eg + (Q[i] / I[i]) * h; // giroskop tidak bekerja: tenaganya dijaga tetap
      for (let i = 0; i < 4; i++)
        if (
          (dekatTanah || dekatBenda) &&
          (w[i] > 40 || rusak[i] < AMBANG) &&
          cariLubang(i, dekatTanah, dekatBenda, h)
        )
          gesekBilah(i, h);
      let keras = 0;
      letakBola(false);
      if (dekatTanah || dekatBenda) {
        kumpul(dekatTanah, dekatBenda);
        keras = selesaikan(h);
      } else nK = 0;
      const om = Math.hypot(o[0], o[1], o[2]);
      if (om > 60) {
        const f = 60 / om;
        o[0] *= f;
        o[1] *= f;
        o[2] *= f;
      } // batas putaran badan, sesudah sentuhan
      // pindah dan berputar
      pLama[0] = p[0];
      pLama[1] = p[1];
      pLama[2] = p[2];
      for (let i = 0; i < 3; i++) p[i] += v[i] * h;
      kd(a3, o[0], o[1], o[2]);
      const hx = (a3[0] * h) / 2,
        hy = (a3[1] * h) / 2,
        hz = (a3[2] * h) / 2,
        [x, y, z, k] = q;
      q[0] += hx * k + hy * z - hz * y;
      q[1] += hy * k + hz * x - hx * z;
      q[2] += hz * k + hx * y - hy * x;
      q[3] -= hx * x + hy * y + hz * z;
      const n = 1 / Math.hypot(q[0], q[1], q[2], q[3]);
      q[0] *= n;
      q[1] *= n;
      q[2] *= n;
      q[3] *= n;
      // penjaga terakhir: pusat badan tidak pernah menembus permukaan
      if (dekatBenda) {
        const a = p[0] - pLama[0],
          b = p[1] - pLama[1],
          c = p[2] - pLama[2],
          l2 = Math.hypot(a, b, c);
        if (l2 > 0.004 && T.sinar(pLama[0], pLama[1], pLama[2], a / l2, b / l2, c / l2, l2) >= 0) {
          p[0] = pLama[0];
          p[1] = pLama[1];
          p[2] = pLama[2];
          for (let i = 0; i < 3; i++) v[i] *= -0.2;
          keras = Math.max(keras, 1);
        }
      }
      if (dekatTanah) {
        const g = tinggi(p[0], p[2]) + 0.012;
        if (p[1] < g) {
          p[1] = g;
          if (v[1] < 0) v[1] = 0;
        }
      }
      return keras;
    }
    function daun(h) {
      let jum = 0;
      for (let i = 0; i < 4; i++) {
        const r = R4[i];
        kd(d3, r.x, r.y, r.z);
        const e = tajuk.di(p[0] + d3[0], p[1] + d3[1], p[2] + d3[2]);
        jum += e / 4;
        if (e > 0.02 && w[i] > 40) {
          const acak = 0.5 + 0.5 * Math.sin(t * 23 + i * 1.7 + p[0] * 9 + p[2] * 7),
            f = Math.min(0.5, (9 * e + 45 * Math.max(0, e - 0.45)) * acak * h),
            w1 = w[i];
          w[i] *= 1 - f;
          if (rusak[i] < RUSAKDAUN)
            rusak[i] = Math.min(
              RUSAKDAUN,
              rusak[i] + (0.5 * IR * (w1 * w1 - w[i] * w[i])) / JENIS.daun.patah,
            );
          if (motor && (w[i] < 0.6 * W0 || (rusak[i] === RUSAKDAUN && w1 > 0.8 * W0 && t - kapan[i] > 3)))
            catat(i, 'daun', 0.5, p[0] + d3[0], p[1] + d3[1], p[2] + d3[2]);
        }
      }
      if (jum > 0.01) {
        const l = Math.hypot(v[0], v[1], v[2]),
          k = Math.min(4.5 * jum * (1 + l * 0.4), 60);
        for (let i = 0; i < 3; i++) {
          F[i] -= M * k * v[i];
          Q[i] -= I[i] * k * o[i];
        }
        if (jum > 0.3 && !motor && l < 0.5) {
          F[1] += M * G * Math.min(1, jum * 1.2);
        }
        goncang = Math.max(goncang, 0.1);
      }
    } // tajuk rapat bisa menahan drone yang motornya sudah mati
    function kuyup(h) {
      // air: apung sedikit di bawah berat, jadi tenggelam pelan; motor mati sebentar sesudah terendam
      const a = air(p[0], p[2], p[1]);
      if (a === undefined || !(a > p[1] - 0.05)) {
        basah = Math.max(0, basah - h);
        return;
      }
      const b = jepit((a - p[1] + 0.05) / 0.08, 0, 1);
      if (!basah) catat(4, 'air', Math.hypot(v[0], v[1], v[2]), p[0], a, p[2]);
      basah += h;
      const l = Math.hypot(v[0], v[1], v[2]);
      F[1] += M * G * 0.82 * b;
      for (let i = 0; i < 3; i++) {
        F[i] -= M * b * (3 + 9 * l) * v[i];
        Q[i] -= I[i] * b * 6 * o[i];
      }
      for (let i = 0; i < 4; i++) w[i] *= Math.exp(-40 * b * h);
      sentuhan();
      if (basah > 0.25 && b > 0.7) {
        padam();
        J.tenggelam = true;
      }
    }
    function padam() {
      if (motor) {
        motor = false;
        tMati = t;
        tParah = Math.max(tParah, tSentuh > t - 3 ? tParah : t);
      }
    }

    // ---------- ambil alih dan mengembalikan ----------
    function ambil(s) {
      aktif = true;
      p[0] = s.px;
      p[1] = s.py;
      p[2] = s.pz;
      v[0] = s.vx;
      v[1] = s.vy;
      v[2] = s.vz;
      dariEuler(s.yaw, s.pt, s.rl);
      letakBola(true);
      const a = -s.pt,
        b = -s.rl,
        ca = Math.cos(a),
        sa = Math.sin(a),
        cb = Math.cos(b),
        sb = Math.sin(b),
        y = -s.yr,
        X = -s.ptr,
        Y = ca * y,
        Z = -sa * y;
      o[0] = cb * X + sb * Y;
      o[1] = -sb * X + cb * Y;
      o[2] = Z - s.rlr;
      w[0] = s.m1;
      w[1] = s.m0;
      w[2] = s.m3;
      w[3] = s.m2;
      kI[0] = kI[1] = 0;
      kaget = true;
      motor = true;
      tDiam = tNyala = tMendarat = tBalik = tTenang = tJerat = 0;
      tKena = -1e9;
      J.diam = J.jatuh = false;
      J.boros = 1;
    }
    function tulis(s) {
      s.px = p[0];
      s.py = p[1];
      s.pz = p[2];
      s.vx = v[0];
      s.vy = v[1];
      s.vz = v[2];
      matriks();
      const fx = -R[2],
        fy = -R[5],
        fz = -R[8],
        dt = 1 / 240;
      s.pt = Math.asin(jepit(-fy, -1, 1));
      s.rl = Math.atan2(-R[3], R[4]);
      // hadap: dari hidung selama tegak; saat terguling ditahan supaya kamera dan HUD tidak berputar setengah lingkaran mendadak
      if (R[4] > 0.3) {
        let e = Math.atan2(fx, -fz) - s.yaw;
        e -= 2 * PI * Math.round(e / (2 * PI));
        s.yaw +=
          Math.abs(e) < 0.12 + Math.abs(o[1]) * dt * 2
            ? e
            : Math.sign(e) * Math.min(Math.abs(e), 9 * dt + Math.abs(o[1]) * dt);
      }
      s.yr = R[4] > 0.3 ? -o[1] : 0;
      s.ptr = -o[0];
      s.rlr = -o[2];
      s.m0 = w[1];
      s.m1 = w[0];
      s.m2 = w[3];
      s.m3 = w[2];
      s.bentur = Math.max(s.bentur, Math.min(1, hantam / 8));
      hantam = 0;
    }
    function lepas(s) {
      aktif = false;
      s.T = Math.max(0.3 * G, (KT * (w[0] * w[0] + w[1] * w[1] + w[2] * w[2] + w[3] * w[3])) / M);
      s.pt = jepit(s.pt, -0.75, 0.75);
      s.rl = jepit(s.rl, -0.75, 0.75);
      s.cx = s.vx;
      s.cz = s.vz;
      J.aktif = J.goncang = false;
      J.status = 'utuh';
      J.getar = 0;
      J.motor = true;
    }

    // Sentuhan saat masih dipegang kendali.js. Kaki yang turun lembut di permukaan yang memang sudah jadi lantai kendali.js dibiarkan: itu mendarat biasa
    function periksa(s, c, H) {
      const l = Math.hypot(s.vx, s.vy, s.vz),
        tanah = s.py - tinggi(s.px, s.pz) < 0.3 + l * H;
      if (T && (sela -= H) <= 0) {
        dekatT =
          kapsul(s.px, s.py, s.pz, s.px + s.vx * H * 8, s.py + s.vy * H * 8, s.pz + s.vz * H * 8, 0.27) > 0;
        sela = dekatT ? 0 : H * 7.5;
      }
      if (tajuk && !c.darat) {
        let e = 0;
        const S = Math.sin(s.yaw),
          C = Math.cos(s.yaw);
        for (let i = 0; i < 4; i++) {
          const r = R4[i];
          e = Math.max(e, tajuk.di(s.px + C * r.x - S * r.z, s.py + r.y, s.pz + S * r.x + C * r.z));
        }
        if (e > 0.35) return true;
      }
      if (air && !c.darat) {
        const a = air(s.px, s.pz, s.py);
        if (a !== undefined && a > s.py - 0.045) return true;
      }
      const dekat =
        dekatT && kapsul(s.px, s.py, s.pz, s.px + s.vx * H, s.py + s.vy * H, s.pz + s.vz * H, 0.245) > 0;
      if (!tanah && !dekat) return false;
      if (c.darat && !dekat) return false;
      p[0] = s.px;
      p[1] = s.py;
      p[2] = s.pz;
      dariEuler(s.yaw, s.pt, s.rl);
      letakBola(true);
      v[0] = s.vx;
      v[1] = s.vy;
      v[2] = s.vz;
      o.fill(0);
      p[0] = s.px + s.vx * H;
      p[1] = s.py + s.vy * H;
      p[2] = s.pz + s.vz * H;
      dariEuler(s.yaw + s.yr * H, s.pt + s.ptr * H, s.rl + s.rlr * H);
      letakBola(false);
      const pt = s.py - 0.051 - s.lantai;
      if (!c.darat) for (let i = 0; i < 4; i++) if (cariLubang(i, tanah && pt > 0.01, dekat, H)) return true;
      kumpul(tanah, dekat);
      const vt = Math.hypot(s.vx, s.vz);
      for (let i = 0; i < nK; i++) {
        const k = K[i],
          gx = Math.abs(k.vx) + Math.abs(k.vy) + Math.abs(k.vz);
        if (gx > 0.4) {
          if (Math.abs((k.vx - s.vx) * k.nx + (k.vy - s.vy) * k.ny + (k.vz - s.vz) * k.nz) > 0.4 || !c.darat)
            return true;
        }
        if (c.darat) continue;
        const vn = s.vx * k.nx + s.vy * k.ny + s.vz * k.nz;
        if (k.ny > 0.7) {
          if (vn < -1.6 || vt > 1.6 || R[4] < 0.9 || k.y > s.lantai + 0.04 || k.bagian !== 5) return true;
        } else return true;
      }
      return false;
    }

    // keadaan = s milik kendali.js. perintah: {tp, tr miring yang diminta, vy laju tegak, yr laju putar, av, at, ak, lm, W dari mode, naik = tongkat kiri 0..1, tugas (benar = lepas landas sendiri), turun (benar = ingin mendarat), darat}. Benar = gerak dipegang di sini
    function langkah(s, c, H) {
      t += H;
      J.serahDarat = false;
      if (T && T.langkah) T.langkah(H);
      if (!aktif) {
        simpanAman(s, c);
        if (!paksa && !periksa(s, c, H)) return false;
        if (c.darat) {
          ambil(s);
          motor = false;
          w.fill(0);
        } else ambil(s);
      }
      q0.set(q);
      goncang = Math.max(0, goncang - H);
      J.hantaman = 0;
      const l = Math.hypot(v[0], v[1], v[2]),
        lr = Math.hypot(o[0], o[1], o[2]);
      if (J.diam) {
        // sudah diam: tidak dihitung lagi, kecuali tersenggol benda bergerak atau pilot menyalakan motor
        gerak = false;
        if (T && dekatT) {
          letakBola(true);
          kumpul(false, true);
          for (let i = 0; i < nK; i++)
            if (Math.abs(K[i].vx) + Math.abs(K[i].vy) + Math.abs(K[i].vz) > 0.05) gerak = true;
        }
        if ((sela -= H) <= 0) {
          sela = 0.1;
          if (T) dekatT = kapsul(p[0], p[1], p[2], p[0], p[1], p[2], 0.3) > 0;
          if (
            T &&
            !dekatT &&
            !tali.ada &&
            !J.tenggelam &&
            p[1] - tinggi(p[0], p[2]) > 0.4 &&
            !(tajuk && tajuk.di(p[0], p[1], p[2]) > 0.3)
          )
            gerak = true;
        } // benda yang menahannya sudah pergi: jatuh lagi
        if (c.naik > 0.06 || c.tugas) {
          tNyala += H;
          if (tNyala > 0.8 && layak()) {
            motor = true;
            J.diam = J.jatuh = false;
            tNyala = 0;
            macet.fill(0);
            tMendarat = -1.5;
            goncang = 0;
            kI[0] = kI[1] = 0;
            kaget = true;
            s.gy = s.gx = s.gz = 0;
          }
        } else tNyala = 0;
        if (gerak) {
          J.diam = false;
          tDiam = 0;
        }
        if (J.diam) {
          tulis(s);
          s.vx = s.vy = s.vz = 0;
          J.aktif = true;
          J.goncang = false;
          J.motor = false;
          J.status = J.tenggelam ? 'tenggelam' : 'diam';
          if (sehat() && layak() && lantaiCincin() >= p[1] - 0.051 - 0.03) {
            lepas(s);
            s.pt = s.rl = 0;
            J.diam = false;
            J.serahDarat = true;
            return false;
          }
          return true;
        }
      }
      const tanah = p[1] - tinggi(p[0], p[2]) < 0.32 + l * H * 1.5;
      if (T && (sela -= H) <= 0) {
        dekatT =
          kapsul(p[0], p[1], p[2], p[0] + v[0] * H * 4, p[1] + v[1] * H * 4, p[2] + v[2] * H * 4, 0.27) > 0;
        sela = dekatT ? 0 : H * 3.5;
      }
      lantai = tinggi(p[0], p[2]);
      if (T) {
        const a = turunkan(p[0], p[1], p[2], 1.2);
        if (a > lantai) lantai = a;
      }
      s.lantai = lantai;
      s.tanah = tinggi(p[0], p[2]);
      J.getar = Math.min(1, 1.6 * Math.max(gr(0), gr(1), gr(2), gr(3)));
      otak(s, c, H);
      const n = tanah || dekatT ? jepit(Math.ceil(((l + lr * 0.17) * H) / 0.015), 1, 8) : 1,
        h = H / n,
        vx = v[0],
        vy = v[1],
        vz = v[2];
      for (let i = 0; i < n; i++) {
        const k = maju(h, s, tanah, dekatT);
        if (k > hantam) hantam = k;
        if (k > J.hantaman) J.hantaman = k;
        if (k > 0.35) sentuhan();
      }
      matriks();
      const ada = nK > 0,
        tenang = !ada && goncang <= 0;
      if (ada && l > 0.3) tTenang = 0;
      // taksiran gangguan, sama seperti kendali.js, tetapi dari percepatan yang benar-benar terjadi: gaya angkat yang hilang ikut terasa dan dilawan
      if (tenang && motor) {
        const ax = (v[0] - vx) / H,
          ay = (v[1] - vy) / H,
          az = (v[2] - vz) / H,
          dm = hambat(Math.hypot(vx, vz)),
          Tn = (KT * (w[0] * w[0] + w[1] * w[1] + w[2] * w[2] + w[3] * w[3])) / M;
        s.gx = jepit(s.gx + ((ax + dm * vx - R[1] * Tn - s.gx) * H) / 0.9, -4, 4);
        s.gz = jepit(s.gz + ((az + dm * vz - R[7] * Tn - s.gz) * H) / 0.9, -4, 4);
        s.gy = jepit(s.gy + ((ay - (R[4] * Tn - G) - s.gy) * H) / 0.35, -9, 4);
      }
      // firmware: terbalik, terhantam keras, atau rotor macet
      if (motor) {
        tBalik = R[4] < -0.1 ? tBalik + H : Math.max(0, tBalik - H);
        if (J.hantaman > 3.2 || tBalik > 0.12 || (R[4] < 0.5 && ada && l < 1.5 && goncang > 0.3 && lr < 6)) {
          padam();
          J.jatuh = true;
        }
        for (let i = 0; i < 4; i++) {
          if (!macet[i] && w[i] < 200 && wc[i] > 500) {
            kapan[7] = kapan[7] < 0 ? H : kapan[7] + H;
            if (kapan[7] > 0.3) {
              macet[i] = 1;
              kapan[7] = 0;
            }
          }
        }
        const mau = c.turun && c.naik < 0.06 && !c.tugas;
        tMendarat = ada && R[4] > 0.5 && l < 0.6 && mau ? tMendarat + H : Math.min(0, tMendarat + H);
        if (tMendarat > 0.35) {
          motor = false;
          tMati = t;
        }
        // baling-baling patah dan menyentuh sesuatu, atau terlilit kawat: motor tidak dibiarkan meraung terus (batas 0,7 s = taksiran)
        if (ada) tKena = t;
        tJerat = tali.ada || (patah() && t - tKena < 0.25) ? tJerat + H : 0;
        if (motor && tJerat > 0.7) {
          padam();
          J.jatuh = true;
        }
      }
      // diam: motor mati, bersentuhan (atau tergantung), gerak habis. Kalau terlalu lama bergoyang, redamannya dinaikkan
      if (!motor) {
        const lama = t - tMati;
        if ((ada || tali.ada) && lama > 2.5) {
          const f = Math.exp(-Math.min(12, (lama - 2.5) * 1.5) * H);
          for (let i = 0; i < 3; i++) o[i] *= f;
          if (l < 1) for (let i = 0; i < 3; i++) v[i] *= f;
        }
        const tahan =
          ada ||
          tali.ada ||
          (J.tenggelam && basah > 5) ||
          (tajuk && l < 0.1 && tajuk.di(p[0], p[1], p[2]) > 0.3);
        tDiam = tahan && l < 0.08 && lr < 0.35 ? tDiam + H : 0;
        if (tDiam > 0.35 || (J.tenggelam && basah > 8)) {
          J.diam = true;
          v.fill(0);
          o.fill(0);
          w.fill(0);
          goncang = 0;
          sela = 0;
        }
      }
      if (
        !(Math.abs(p[0] + p[1] + p[2] + v[0] + v[1] + v[2] + o[0] + o[1] + o[2] + q[0] + q[1] + q[2]) < 1e7)
      ) {
        p.set(pLama);
        v.fill(0);
        o.fill(0);
        w.fill(0);
        q[0] = q[1] = q[2] = 0;
        q[3] = 1;
        motor = false;
        tMati = t;
      }
      tulis(s);
      J.aktif = true;
      J.motor = motor;
      J.goncang = goncang > 0 || R[4] < 0.7 || J.getar > 0.55;
      J.status = J.jatuh || !motor ? (J.tenggelam ? 'tenggelam' : 'jatuh') : sehat() ? 'goyah' : 'rusak';
      if (J.diam) J.status = J.tenggelam ? 'tenggelam' : 'diam';
      if (!paksa && motor && sehat() && tenang) {
        const e = Math.hypot(s.pt - c.tp, s.rl - c.tr);
        tTenang =
          e < 0.1 && lr < 1.2 && R[4] > 0.8 && Math.abs(s.yaw - hadap(s.yaw)) < 0.02 ? tTenang + H : 0;
        if (tTenang > 0.3) lepas(s);
      } else tTenang = 0;
      if (motor && aktif) simpanAman(s, c);
      return true;
    }
    const gr = i => (rusak[i] >= AMBANG ? 0.6 : rusak[i]);
    function hadap(y) {
      const a = Math.atan2(-R[2], R[8]);
      return a + 2 * PI * Math.round((y - a) / (2 * PI));
    }
    function lantaiCincin() {
      let a = TANPA;
      for (let i = 0; i < 9; i++) {
        const x = p[0] + (i ? Math.cos((i * PI) / 4) * 0.196 : 0),
          z = p[2] + (i ? Math.sin((i * PI) / 4) * 0.196 : 0),
          g = tinggi(x, z),
          b = T ? turunkan(x, p[1] - 0.051 + 0.08, z, 1) : TANPA;
        if (g > a) a = g;
        if (b > a) a = b;
      }
      return a;
    }

    // Sikap di antara dua langkah fisika (a 0..1) untuk gambar, benda yang sama dipakai ulang. null = terbang biasa, pakai yaw, pitch, roll
    const qs = { x: 0.5, y: 0.5, z: 0.5, w: 0.5 };
    function sikap(a) {
      if (!aktif) return null;
      const d = q0[0] * q[0] + q0[1] * q[1] + q0[2] * q[2] + q0[3] * q[3] < 0 ? -1 : 1,
        b = 1 - a,
        x = q0[0] * b * d + q[0] * a,
        y = q0[1] * b * d + q[1] * a,
        z = q0[2] * b * d + q[2] * a,
        w4 = q0[3] * b * d + q[3] * a,
        l = 1 / Math.hypot(x, y, z, w4);
      qs.x = x * l;
      qs.y = y * l;
      qs.z = z * l;
      qs.w = w4 * l;
      return qs;
    }

    // ---------- titik ulang ----------
    function simpanAman(s, c) {
      // tiap 0,5 s: miring wajar dan bebas 1,5 m di segala arah
      if (t - tAman < 0.5) return;
      tAman = t;
      if (
        c.darat ||
        Math.abs(s.pt) > 0.45 ||
        Math.abs(s.rl) > 0.45 ||
        goncang > 0 ||
        t - tSentuh < 1 ||
        s.py - tinggi(s.px, s.pz) < 1.5
      )
        return;
      if (T && kapsul(s.px, s.py, s.pz, s.px, s.py, s.pz, 1.5) > 0) return;
      if (tajuk && tajuk.di(s.px, s.py, s.pz) > 0) return;
      const a = aman[iA];
      a.x = s.px;
      a.y = s.py;
      a.z = s.pz;
      a.yaw = s.yaw;
      a.t = t;
      iA = (iA + 1) % NA;
      if (nA < NA) nA++;
    }
    function titikUlang() {
      let k = null;
      for (let i = 1; i <= nA; i++) {
        const a = aman[(iA - i + NA) % NA];
        if (a.t > tParah) continue;
        k = a;
        if (a.t <= tParah - 3) break;
      }
      return k;
    } // sekitar 3 s sebelum sentuhan; kalau belum ada, yang paling tua sebelum sentuhan; null = belum pernah
    function tandai(a) {
      const b = aman[0];
      b.x = a.x;
      b.y = a.y;
      b.z = a.z;
      b.yaw = a.yaw;
      b.t = t;
      iA = nA = 1;
      tAman = t;
    } // sesudah coba lagi: titik yang sama tetap bisa dipakai kalau langsung jatuh lagi
    function pindah() {
      nA = iA = 0;
      if (!aktif) return;
      aktif = false;
      motor = true;
      nK = 0;
      goncang = 0;
      tali.ada = false;
      macet.fill(0);
      basah = 0;
      J.aktif = J.diam = J.jatuh = J.tenggelam = J.goncang = J.serahDarat = false;
      J.motor = true;
      J.status = 'utuh';
    } // dipindah dari luar: gerak lama dan titik aman di tempat lama dibuang, kerusakan tetap
    function ulang() {
      pindah();
      rusak.fill(0);
      kejadian.length = 0;
      J.getar = 0;
      J.boros = 1;
      sela = 0;
      dekatT = false;
      hantam = 0;
      tSentuh = tParah = -1e9;
      kapan.fill(-1e9);
    } // baling-baling baru
    return J;
  }
  const wadah = n => ({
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
  }); // sama dengan Tabrak.wadah
  return { buat, NAMA, ROTOR, JENIS, inersia };
})();
