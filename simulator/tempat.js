// Dunia "tempat asli" dari paket peta: menyatukan tanah/index.js, rel/index.js, dan modul di aset/modul/ jadi satu dunia yang bisa diterbangi.
// Hanya dimuat kalau alamat dimulai #tempat (lihat index.html), setelah sawah.js dan sebelum main.js, lalu menimpa fungsi dunia lama. Satu nama global: Tempat.
// Cara memakai dan mengukur: referensi/riset/pasang/CARA.md. Format paket: alat/paket.py.
window.Tempat = (() => {
  const MU = () => (window.Mutu ? Mutu.p : { anak: 2, tanah: 1, bayang: 4096, dekat: 2048, jauh: 1 }),
    DASAR = window.Lokasi ? Lokasi.p.dasar : 'aset/lokasi/lembah-kereta/',
    MODUL = 'aset/modul/',
    LUAS = window.Lokasi ? Lokasi.ukuran : SIZE,
    TENGAH = LUAS / 2,
    BATAS = 17,
    RES_MIN = 0.55; // BATAS = waktu bingkai yang masih dianggap lancar (ms)
  const API = { masalah: [], udara: null, paket: null, modul: {}, bagian: {}, siap: null },
    kosong = new Float32Array(HN * HN);
  let V2 = false,
    T = null,
    Rl = null,
    Bg = null,
    Tn = null,
    K = null,
    Dr = null,
    C = null,
    Ls = null,
    Su = null,
    Pm = null,
    Ms = null,
    Og = null,
    Rk = null,
    Bt = null,
    Bl = null,
    benturNyata = true,
    mainScene = null,
    siapOk;
  API.siap = new Promise(ok => (siapOk = ok));
  const catat = (nama, e) => {
    const t = nama + ': ' + ((e && e.message) || e);
    if (!API.masalah.includes(t)) {
      API.masalah.push(t);
      console.warn('[tempat]', t);
    }
  };
  const hitungMs = {},
    blok = async (nama, fn) => {
      const t0 = performance.now();
      try {
        return await fn();
      } catch (e) {
        catat(nama, e);
        return null;
      } finally {
        bagi(nama);
        hitungMs[nama] = Math.round((hitungMs[nama] || 0) + performance.now() - t0);
      }
    };
  let nMesh = 0;
  const dikenal = new WeakSet(),
    bagi = nama => {
      if (!mainScene) return;
      for (const m of mainScene.meshes)
        if (!dikenal.has(m)) {
          dikenal.add(m);
          (API.bagian[nama] ||= []).push(m);
        }
      nMesh = mainScene.meshes.length;
    }; // mesh baru dicatat sebagai milik modul yang baru saja berjalan
  const ada = (nama, berkas) => {
    if (!window[nama]) throw Error(berkas + ' belum ada atau gagal dimuat');
    return window[nama];
  };

  // ---------- paket ----------
  const cermin = a => {
      a = (((a + TENGAH) % (2 * LUAS)) + 2 * LUAS) % (2 * LUAS);
      return (a >= LUAS ? 2 * LUAS - a : a) - TENGAH;
    },
    bilinearAsli = bilinear,
    SK = SIZE / LUAS,
    halusLama = SK === 1 ? bilinearAsli : (A, x, z) => bilinearAsli(A, x * SK, z * SK); // world.js mengira peta selalu 960 m
  bakeHeight = async progress => {
    // peta.json dan tinggi.bin ke World.h; modul tanah memuat berkas yang sama dari simpanan peramban
    const ambil = async f => {
      const r = await fetch(DASAR + f);
      if (!r.ok) throw Error('Paket peta tidak lengkap: ' + f);
      progress(f === 'peta.json' ? 0.1 : 0.25);
      return r;
    };
    const [J, b] = await Promise.all([
        ambil('peta.json').then(r => r.json()),
        ambil('tinggi.bin').then(r => r.arrayBuffer()),
      ]),
      v = new Uint16Array(b),
      k = (J.tinggi.max - J.tinggi.min) / 65535,
      h = new Float32Array(HN * HN);
    if (v.length !== h.length) throw Error('tinggi.bin salah ukuran');
    for (let i = 0; i < h.length; i++) h[i] = J.tinggi.min + v[i] * k;
    World.h = h;
    World.forest = World.tea = kosong;
    World.field = new Uint8Array(HN * HN * 4);
    API.paket = J;
    V2 = J.versi >= 2;
    const tb = J.terbang || {};
    API.batasTerbang = {
      batas: tb.batas ?? TENGAH - 50,
      langit: tb.langit ?? 120,
      bawahDek: V2 && !!tb.bawahDek,
    };
    World.batas = API.batasTerbang.batas;
    if ((J.ukuran || 960) !== LUAS)
      catat('paket', `ukuran di peta.json ${J.ukuran} m, di lokasi.js ${LUAS} m`);
    World.gerbangTiang = J.gerbangTiang ?? 1;
    World.pandangMenu = (J.pandang && J.pandang.menu) || null;
    const S = window.Suasana;
    if (S) J.matahari = S.arah.slice();
    API.udara = {
      sunDir: J.matahari.slice(),
      kabut: S ? S.kabut.slice() : [0.78, 0.81, 0.84],
      haze: S ? S.haze : 0.00085,
      fogD: S ? S.fogD : 0.0001,
      fogK: S ? S.fogK : 0.03,
      udaraArah: 1,
    };
    World.opt.sun = J.matahari.slice();
    World.pulang = pilihPulang(J);
    COURSE.splice(0, 10, ...geserGerbang(J));
    START.splice(0, 3, ...J.mulai);
    World.peta = bingkaiPeta(J);
  };
  bilinear = (A, x, z) => (A === World.h ? (T ? T.tinggi(x, z) : halusLama(A, x, z)) : halusLama(A, x, z)); // groundAt() jadi sama persis dengan tanah yang digambar
  H = (x, z) => (T ? T.tinggi(x, z) : halusLama(World.h, cermin(x), cermin(z)));
  placeTrees = () => Object.assign(World, { pine: [], leaf: [], shrub: [], extra: [] });
  bakeLight = async () => new Uint8Array(HN * HN * 4);
  // titik pulang dipakai hanya kalau memang menuju awal: yang menempel di awal atau memutar jauh dilewati
  function pilihPulang(J) {
    const a = J.gerbang[9],
      b = J.mulai,
      d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]),
      u = J.pulang.filter(p => d(p, b) > 35 && d(p, a) > 35),
      L = q => {
        let s = 0,
          p = a;
        for (const e of [...q, b]) {
          s += d(p, e);
          p = e;
        }
        return s;
      };
    return (
      [...(u.length > 1 ? [u, [u[1], u[0]]] : []), ...u.map(p => [p])]
        .filter(q => L(q) < 1.35 * d(a, b) + 30)
        .sort((p, q) => q.length - p.length || L(p) - L(q))[0] || []
    );
  }

  // arah lintasan di tiap titik: rata-rata arah datang dan pergi, yang dekat lebih berpengaruh. P = [[x, z], ...] melingkar
  const arahTitik = (P, i) => {
    const n = P.length,
      p = P[i],
      a = P[(i + n - 1) % n],
      b = P[(i + 1) % n],
      la = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1,
      lb = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1,
      x = (p[0] - a[0]) / la / la + (b[0] - p[0]) / lb / lb,
      z = (p[1] - a[1]) / la / la + (b[1] - p[1]) / lb / lb,
      l = Math.hypot(x, z) || 1;
    return [x / l, z / l];
  };
  // gerbang digeser seperlunya (paling jauh 14 m) supaya tiang dan talinya tidak berdiri di rel, tol, atau jalan. Boleh mengangkangi rel. LEBAR = jarak bersih dari garis tengah
  // setengah lebar bersih menurut jalurnya sendiri kalau paket menyebutnya (versi 2). ruang = tambahan di luar muka jalan; bawaannya angka lama
  const LEBAR = { rel: 2.6, tol: 17, cepat: 7.5, jalan: 4.5 },
    setengah = (j, bawaan, ruang) =>
      V2 && j.lebar && j.jenis !== 'rel' ? j.lebar / 2 + (j.jenis === 'tol' ? 2.65 : ruang) : bawaan;
  function geserGerbang(J) {
    if (J.gerbangTiang === 0) return J.gerbang.map(g => g.slice()); // tidak bertiang: tidak ada yang perlu dihindari
    const G = J.gerbang.map(g => g.slice()),
      R = J.jalur.filter(j => LEBAR[j.jenis]).map(j => [j.titik, setengah(j, LEBAR[j.jenis], 1.75)]),
      jarak = (x, z) => {
        let m = 1e9;
        for (const [t, w] of R)
          for (let i = 1; i < t.length; i++) {
            const [ax, , az] = t[i - 1],
              [bx, , bz] = t[i],
              ux = bx - ax,
              uz = bz - az,
              f = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)));
            m = Math.min(m, Math.hypot(ax + ux * f - x, az + uz * f - z) - w);
          }
        return m;
      },
      C = []; // jarak di luar lebar bersih, minus = di dalam
    for (let a = -14; a <= 14; a++)
      for (let b = -14; b <= 14; b++) if (Math.hypot(a, b) <= 14) C.push([a, b, Math.hypot(a, b)]);
    C.sort((a, b) => a[2] - b[2]);
    G.forEach((g, i) => {
      if (jarak(g[0], g[1]) > 9) return;
      for (const [a, b] of C) {
        const x = g[0] + a,
          z = g[1] + b,
          [tx, tz] = arahTitik([J.mulai, ...G.map((q, k) => (k === i ? [x, z] : q)), ...World.pulang], i + 1);
        let ok = true;
        for (const s of [-1, 1])
          for (const r of [2.85, 2.85 + g[2] * 0.14, 2.85 + g[2] * 0.28])
            if (jarak(x - tz * s * r, z + tx * s * r) < 0) ok = false;
        if (ok) {
          g[0] = x;
          g[1] = z;
          return;
        }
      }
      catat('jalur', `tiang gerbang ${i + 1} berdiri di rel atau jalan, tidak ada tempat kosong dalam 14 m`);
    });
    return G;
  }

  // ---------- dunia lama: dibuat sekecil mungkin lalu dimatikan ----------
  const titik = () => {
    const g = new Geo();
    g.beam([0, 0, 0], [0, 0.01, 0], 0.01, [0, 0, 0, 0], 0.01, 3);
    return g;
  };
  pineGeo = leafGeo = shrubGeo = conePine = ballTree = viaductGeo = trainGeo = rockGeo = titik;
  gridMesh = (nama, scene) => {
    const m = titik().mesh(nama, scene);
    m.setEnabled(false);
    dikenal.add(m);
    return m;
  };
  noiseTex = scene =>
    BABYLON.RawTexture.CreateRGBATexture(new Uint8Array([128, 128, 128, 255]), 1, 1, scene, false, false, 1);
  World.lod = () => {};
  World.warnaPeta = null;
  World.gerbangJembatan = -1;
  World.tint = null;
  World.batu = 0;

  // ---------- drone dan gerbang memakai cahaya dan kabut yang sama ----------
  const linear = v => {
    const y = Math.min(0.97, v ** 2.2),
      a = 2.51 - 2.43 * y,
      b = 0.03 - 0.59 * y,
      c = -0.14 * y;
    return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a) / 0.68;
  }; // kebalikan tone() di main.js
  World.opt = {
    sun: [0.4, 0.8, -0.4],
    sunCol: [2.9, 2.7, 2.35],
    top: [0.8, 0.82, 0.84].map(linear),
    hor: [0.86, 0.87, 0.88].map(linear),
    glow: [0.12, 0.11, 0.09],
    amb: 0.62,
    fogD: 0.0001,
    fogK: 0.03,
    haze: 0.00085,
    expo: 0.68,
    flat: 0,
    mesh: 1,
    grass: 0,
  };
  World.shaders = (S, COMMON) => {
    const arah = window.Tanah && Tanah.GLSL_UDARA; // rumus kabut tanah/index.js kalau ada, kalau tidak rumus KONTRAK
    const UDARA =
      'uniform vec3 kabut;\n' +
      (arah
        ? '#define udaraArah 1.\n' + arah
        : 'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}');
    S.objFragmentShader =
      COMMON +
      UDARA +
      (window.Cahaya
        ? Cahaya.GLSL_INTI
        : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}') +
      `varying vec3 vP,vN;varying vec4 vC,vT;varying vec2 vU;uniform vec3 paint;
void main(){vec3 n=normalize(vN),v=normalize(eye-vP),alb=vC.rgb*paint*vT.rgb;if(dot(n,v)<0.)n=-n;float g=vC.a,td=caTeduh(vP,n),l=max(dot(n,sunDir),0.)*td;
vec3 c=lit(alb,n,td,.35+.55*caBuka(vP))+alb*sunCol*pow(max(dot(-v,sunDir),0.),2.)*max(dot(-n,sunDir),0.)*.5,h=normalize(sunDir+v);float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);
c+=sunCol*pow(max(dot(n,h),0.),mix(8.,260.,g*g))*g*g*mix(.25,2.2,g)*l;vec3 r=reflect(-v,n);c=mix(c,r.y>0.?sky(r):vec3(.09,.12,.05),clamp(f*g*1.1,0.,.75));
gl_FragColor=vec4(udara(tone(c),vP),1.);}`;
  };

  // ---------- rintangan: kisi 1 m untuk jalur otomatis, tabrakan, dan larangan tanam ----------
  const N = LUAS,
    RINTANG = new Float32Array(N * N).fill(-1e9),
    GEDUNG = new Float32Array(N * N).fill(-1e9),
    LARANG = new Uint8Array(N * N),
    REL = 1,
    TOL = 2,
    GERBANG = 4,
    ASPAL = new Set();
  let batasTanam = Infinity; // versi 2: di bawah jalur yang lebih tinggi dari ini di atas tanah boleh ditanami
  const sel = (x, z) => {
    const i = Math.floor(x + TENGAH),
      j = Math.floor(z + TENGAH);
    return i < 0 || j < 0 || i >= N || j >= N ? -1 : j * N + i;
  };
  const cakram = (x, z, r, f) => {
    for (let b = Math.ceil(z - r); b <= z + r; b++)
      for (let a = Math.ceil(x - r); a <= x + r; a++)
        if ((a - x) ** 2 + (b - z) ** 2 <= r * r) {
          const k = sel(a, b);
          if (k >= 0) f(k);
        }
  };
  const naik = (A, k, y) => {
    if (y > A[k]) A[k] = y;
  };
  function susunRintangan(J) {
    batasTanam = (J.tanaman && J.tanaman.larangTinggi) || Infinity;
    for (const j of J.jalur) {
      const r = setengah(
          j,
          j.jenis === 'rel' ? 3.4 : j.jenis === 'tol' ? 17 : j.jenis === 'cepat' ? 7.5 : 4,
          1.25,
        ),
        t = j.jenis === 'rel' ? 6.5 : 5.5,
        b = j.jenis === 'rel' ? REL : TOL;
      for (let i = 1; i < j.titik.length; i++) {
        const p = j.titik[i - 1],
          q = j.titik[i],
          l = Math.hypot(q[0] - p[0], q[2] - p[2]);
        for (let s = 0; s <= l; s += 1) {
          const f = s / l,
            x = p[0] + (q[0] - p[0]) * f,
            y = p[1] + (q[1] - p[1]) * f + t,
            z = p[2] + (q[2] - p[2]) * f;
          if (Math.max(Math.abs(x), Math.abs(z)) < TENGAH + 15) {
            if (j.jenis === 'jalan' && (!j.pakaiY || Math.abs(y - t - groundAt(x, z)) < 2))
              cakram(x - 0.5, z - 0.5, Math.max(2.7, (j.lebar || 5.4) / 2), k => ASPAL.add(k));
            cakram(x, z, r, k => {
              naik(RINTANG, k, y);
              if (batasTanam === Infinity || y - t - groundAt(x, z) < batasTanam) LARANG[k] |= b;
            });
          }
        }
      }
    } // ASPAL: muka jalan kampung, helai rumput tidak menembusnya
    for (const g of COURSE)
      cakram(g[0], g[1], 6.5, k => {
        LARANG[k] |= GERBANG;
      });
    cakram(START[0], START[1], 5, k => {
      LARANG[k] |= GERBANG;
    }); // titik mulai juga tempat pulang mendarat
    for (const g of J.bangunan) {
      // hanya cadangan kalau modul bangunan tidak ada. putar: lebar searah (cos,sin), panjang searah (-sin,cos) di [x,z]
      if (g.jenis === 'pabrik' || g.jenis === 'gugusRumah') continue;
      const c = Math.cos(g.putar),
        s = Math.sin(g.putar),
        a = g.lebar / 2 + 0.6,
        b = g.panjang / 2 + 0.6,
        r = Math.hypot(a, b),
        y = g.y + g.tinggi + 0.3;
      for (let z = Math.ceil(g.z - r); z <= g.z + r; z++)
        for (let x = Math.ceil(g.x - r); x <= g.x + r; x++) {
          const u = (x - g.x) * c + (z - g.z) * s,
            v = (z - g.z) * c - (x - g.x) * s,
            k = sel(x, z);
          if (k >= 0 && Math.abs(u) < a && Math.abs(v) < b) naik(GEDUNG, k, y);
        }
    }
  }
  const halangan = (x, z, y) => {
    if (Bg && Bg.halangan) {
      const v = Bg.halangan(x, z, y);
      return typeof v === 'number' && v === v ? v : -1e9;
    }
    const k = sel(x, z);
    return k < 0 ? -1e9 : GEDUNG[k];
  }; // puncak bangunan di titik ini (y dunia), -1e9 kalau kosong. y opsional = tinggi pencari, supaya bisa lewat di bawah jembatan
  const ditutup = (x, z) => {
    const k = sel(x, z);
    return k >= 0 && LARANG[k] > 0;
  }; // rel, tol, dan ruang gerbang
  const ditutupTanam = (x, z) =>
    ditutup(x, z) ||
    (batasTanam === Infinity ? halangan(x, z) : halangan(x, z, groundAt(x, z) + batasTanam)) > -1e8;
  // tanaman tambahan (hutan, tepi rel, pematang) tidak ada di paket. Kalau modul tanaman tidak memberi daftar halangan, letaknya dicatat saat modul itu bertanya dan tingginya ditaksir dari kelas tanah
  const TAKSIR = [],
    catatTanam = J => {
      let n = 0;
      return (x, z) => {
        const t = ditutupTanam(x, z);
        if (n++ >= J.pohon.length && !t) {
          const c = T ? T.kelas(x, z) : 0;
          TAKSIR.push([x, z, c === 4 ? 15 : c === 2 ? 5 : 7, c === 4 ? 5 : 2.5]);
        }
        return t;
      };
    };

  // ---------- halangan padat: batang pohon, tiang tol, menara, jembatan rel, kereta. Tajuk besar hanya menahan pelan ----------
  let padat = null,
    tajuk = null,
    deret = null,
    keretaDekat = false;
  const LEBAR_KERETA = 1.4,
    ATAP_KERETA = 3.76,
    titikRel = [0.5, 0.5, 0.5];
  function susunHalangan(J) {
    const P = [],
      A = Tn && Tn.halangan,
      L = [],
      F = [];
    if (A && A.length)
      for (let i = 0; i + 5 < A.length; i += 6)
        P.push([A[i], A[i + 1], A[i + 2], A[i + 3], A[i + 4], A[i + 5]]); // x, y tanah, z, tinggi, jari-jari tajuk, jari-jari batang (0 = semak, boleh dilewati)
    else {
      for (const p of J.pohon)
        if (!ditutupTanam(p[0], p[1]))
          P.push([p[0], groundAt(p[0], p[1]), p[1], p[2], p[3] / 2, p[2] > 3.4 ? 0.1 + p[2] * 0.012 : 0]);
      for (const [x, z, h, r] of TAKSIR) cakram(x, z, r, k => naik(RINTANG, k, groundAt(x, z) + h));
    }
    for (const [x, y, z, h, r, b] of P) {
      cakram(x, z, r + 0.5, k => naik(RINTANG, k, y + h));
      if (b > 0) {
        L.push({ x, z, r: Math.max(b, 0.1), atas: y + h * 0.72 });
        if (r > 1.1 && h > 3) F.push({ x, y: y + h * 0.67, z, r: r * 0.92, t: h * 0.35 });
      }
    }
    const tiang = [];
    for (const s of [Bg && Bg.tiang, Rl && Rl.tiang])
      if (s)
        for (const q of s) if (Number.isFinite(q.x + q.z + q.atas) && (q.r > 0 || q.lebar > 0)) tiang.push(q); // {x, z, r, atas} atau kotak {x, z, lebar, panjang, putar, atas}, bawah? = bebas di bawahnya
    if (!(Bg && Bg.halangan))
      for (const b of J.bangunan)
        if (b.jenis === 'menara') tiang.push({ x: b.x, z: b.z, r: 1.6, atas: b.y + b.tinggi });
    for (const q of tiang) {
      L.push(q);
      cakram(q.x, q.z, (q.r || Math.hypot(q.lebar, q.panjang) / 2) + 1, k => naik(RINTANG, k, q.atas));
    }
    const X = ada('Kendali', 'kendali.js');
    padat = X.halangan(L, 4);
    tajuk = X.tajuk(F);
    API.jumlahHalangan = {
      batang: L.length - tiang.length,
      tajuk: F.length,
      tiang: tiang.length,
      dariModul: !!(A && A.length),
    };
  }
  // letak x,z terhadap kereta yang sedang jalan. Benar kalau di dalam badannya yang dilebarkan "lebih" meter; hasilnya di deret._s dan deret._u, tinggi kepala rel di titikRel[1]
  function diKereta(x, z, lebih) {
    const k = API.modul.jadwal.kini;
    if (!k) return false;
    deret.cari(x, z);
    const u = deret._u;
    if (u > LEBAR_KERETA + lebih || u < -LEBAR_KERETA - lebih) return false;
    const q = k.arah > 0 ? deret._s : deret.panjang - deret._s;
    if (q > k.q + lebih || q < k.q - k.t.panjang - lebih) return false;
    deret.isi(deret._s, titikRel);
    return true;
  }
  const cekKereta = () => {
    const j = API.modul.jadwal;
    keretaDekat = !!(deret && j && j.kini) && deret.cari(D.p.x, D.p.z) < 12;
  }; // sekali per bingkai: kereta hanya diperiksa kalau drone di dekat rel
  // y puncak benda padat di titik ini, -1e9 kalau kosong. Dipakai fisika dan kamera
  function diamnya(x, z, y) {
    let v = halangan(x, z, y);
    if (padat) {
      const q = padat(x, z, y);
      if (q !== undefined && q > v) v = q;
    }
    return v;
  } // tanpa kereta
  function penghalang(x, z, y) {
    let v = diamnya(x, z, y);
    if (keretaDekat && diKereta(x, z, 0) && !(y < titikRel[1] - 0.3)) {
      const q = titikRel[1] + ATAP_KERETA;
      if (q > v) v = q;
    }
    return v;
  }
  // kereta menerjang drone: o = arah keluar ke samping, dalamnya, laju kereta
  function dorong(x, y, z, jari, o) {
    if (!keretaDekat || !diKereta(x, z, jari + 0.02)) return false;
    if (y - 0.051 > titikRel[1] + ATAP_KERETA - 0.06 || y < titikRel[1] - 0.4) return false;
    const k = API.modul.jadwal.kini,
      s = deret._s,
      u = deret._u,
      a = deret.arah(s),
      g = u < 0 ? -1 : 1,
      v = k.v * k.arah;
    o.x = Math.cos(a) * g;
    o.z = Math.sin(a) * g;
    o.d = LEBAR_KERETA + jari + 0.02 - Math.abs(u);
    o.vx = Math.sin(a) * v;
    o.vz = -Math.cos(a) * v;
    return true;
  }

  // drone tangan tidak menembus bangunan: dari atas mendarat di atap, dari samping meluncur di dinding
  const R0 = 0.2,
    lalu = { x: 0, y: 1e9, z: 0 },
    tertabrak = (x, y, z) =>
      y < Math.max(halangan(x + R0, z), halangan(x - R0, z), halangan(x, z + R0), halangan(x, z - R0)) + 0.12;
  World.tabrak = D => {
    const p = D.p,
      v = D.v,
      jauh = Math.hypot(p.x - lalu.x, p.z - lalu.z) > 5;
    if (!jauh && tertabrak(p.x, p.y, p.z)) {
      const a =
        Math.max(
          halangan(p.x + R0, p.z),
          halangan(p.x - R0, p.z),
          halangan(p.x, p.z + R0),
          halangan(p.x, p.z - R0),
        ) + 0.13;
      if (a - lalu.y < 0.35) {
        p.y = Math.max(p.y, a);
        v.y = Math.max(0, v.y);
      } else if (!tertabrak(p.x, p.y, lalu.z)) {
        p.z = lalu.z;
        v.z = 0;
      } else if (!tertabrak(lalu.x, p.y, p.z)) {
        p.x = lalu.x;
        v.x = 0;
      } else {
        p.x = lalu.x;
        p.z = lalu.z;
        v.x = v.z = 0;
        if (tertabrak(p.x, p.y, p.z)) {
          p.y = lalu.y;
          v.y = 0;
        }
      }
    }
    lalu.x = p.x;
    lalu.y = p.y;
    lalu.z = p.z;
  };

  // ---------- jalur otomatis ----------
  const aman = (X, Z) => {
    let a = -1e9;
    for (let u = -3.5; u <= 3.5; u += 1.75)
      for (let v = -3.5; v <= 3.5; v += 1.75) {
        const x = X + u,
          z = Z + v,
          c = sel(x, z);
        a = Math.max(a, groundAt(x, z) + 3.5, (c < 0 ? -1e9 : RINTANG[c]) + 2.2, halangan(x, z) + 2.5);
      }
    return a;
  }; // tinggi terendah yang lapang di sekitar titik ini
  // gerbang dan titik mulai yang terhalang pohon, rel, atau atap dinaikkan secukupnya, dilihat 9 m sebelum dan sesudahnya
  function naikkanGerbang() {
    const P = [START, ...COURSE, ...World.pulang];
    P.slice(0, 11).forEach((g, i) => {
      const [tx, tz] = arahTitik(P, i),
        y = groundAt(g[0], g[1]);
      let a = -1e9;
      for (let d = -9; d <= 9; d += 1.5) a = Math.max(a, aman(g[0] + tx * d, g[1] + tz * d));
      if (a - y > g[2] + 16)
        catat('jalur', (i ? 'gerbang ' + i : 'titik mulai') + ' ada di dalam rintangan tinggi');
      else g[2] = Math.max(g[2], a - y);
    });
  }
  // Mendatar: lengkung Hermite, tegak lurus lewat tengah gerbang. Tegak: halus lewat gerbang, dinaikkan lebih dulu dan landai sebelum rintangan. Hasil ditulis kembali ke path milik main.js
  World.jalur = path => {
    const G = COURSE.map(g => g.p),
      awal = { x: START[0], y: groundAt(START[0], START[1]) + START[2], z: START[1] },
      P = [awal, ...G, ...World.pulang.map(p => ({ x: p[0], y: groundAt(p[0], p[1]) + p[2], z: p[1] }))],
      n = P.length,
      X = [],
      Z = [],
      S = [0],
      sg = [],
      LK = 1.5;
    const PD = P.map(p => [p.x, p.z]),
      arah = PD.map((_, i) => arahTitik(PD, i));
    for (let i = 0; i < n; i++) {
      const a = P[i],
        b = P[(i + 1) % n],
        [ax, az] = arah[i],
        [bx, bz] = arah[(i + 1) % n],
        l = Math.hypot(b.x - a.x, b.z - a.z) * 1.15,
        m = Math.max(8, Math.ceil(l * 2));
      sg.push(X.length);
      for (let k = 0; k < m; k++) {
        const t = k / m,
          t2 = t * t,
          t3 = t2 * t,
          h0 = 2 * t3 - 3 * t2 + 1,
          h1 = t3 - 2 * t2 + t,
          h2 = 3 * t2 - 2 * t3,
          h3 = t3 - t2;
        X.push(h0 * a.x + h1 * l * ax + h2 * b.x + h3 * l * bx);
        Z.push(h0 * a.z + h1 * l * az + h2 * b.z + h3 * l * bz);
      }
    }
    const m = X.length;
    for (let i = 0; i < m; i++) S.push(S[i] + Math.hypot(X[(i + 1) % m] - X[i], Z[(i + 1) % m] - Z[i]));
    const L = S[m],
      sp = sg.map(k => S[k]);
    // tinggi dasar: kubik satu arah antar titik, jadi tidak pernah melambung melewati kedua ujungnya
    const d = P.map((p, i) => (P[(i + 1) % n].y - p.y) / ((i + 1 < n ? sp[i + 1] : L) - sp[i])),
      mt = P.map((_, i) => {
        const a = d[(i + n - 1) % n],
          b = d[i];
        return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
      });
    const nn = Math.round(L / LK),
      ls = L / nn,
      qx = new Float64Array(nn),
      qz = new Float64Array(nn),
      y0 = new Float64Array(nn);
    let e = new Float64Array(nn),
      e2 = new Float64Array(nn);
    for (let k = 0, i = 0, j = 0; k < nn; k++) {
      const s = k * ls;
      while (S[i + 1] <= s) i++;
      const f = (s - S[i]) / (S[i + 1] - S[i]);
      qx[k] = X[i] + (X[(i + 1) % m] - X[i]) * f;
      qz[k] = Z[i] + (Z[(i + 1) % m] - Z[i]) * f;
      while (j + 1 < n && sp[j + 1] <= s) j++;
      const w = (j + 1 < n ? sp[j + 1] : L) - sp[j],
        t = (s - sp[j]) / w,
        t2 = t * t,
        t3 = t2 * t;
      y0[k] =
        (2 * t3 - 3 * t2 + 1) * P[j].y +
        (t3 - 2 * t2 + t) * w * mt[j] +
        (3 * t2 - 2 * t3) * P[(j + 1) % n].y +
        (t3 - t2) * w * mt[(j + 1) % n];
      e[k] = aman(qx[k], qz[k]);
    }
    // rintangan dilebarkan (datar 9 m, lalu landai .42) dan dihaluskan dengan jendela yang lebih sempit dari pelebarannya, jadi hasilnya selalu di atas aslinya
    const w = Math.ceil(9 / ls),
      hf = Math.floor(w / 2),
      putar = i => ((i % nn) + nn) % nn;
    for (let k = 0; k < nn; k++) {
      let a = -1e9;
      for (let u = -w; u <= w; u++) a = Math.max(a, e[putar(k + u)]);
      e2[k] = a;
    }
    for (let u = 0; u < 2; u++) {
      for (let k = 0; k < nn; k++) e2[k] = Math.max(e2[k], e2[putar(k - 1)] - 0.42 * ls);
      for (let k = nn - 1; k >= 0; k--) e2[k] = Math.max(e2[k], e2[putar(k + 1)] - 0.42 * ls);
    }
    for (let u = 0; u < 2; u++) {
      const a = new Float64Array(nn);
      for (let k = 0; k < nn; k++) {
        let t = 0;
        for (let v = -hf; v <= hf; v++) t += e2[putar(k + v)];
        a[k] = t / (2 * hf + 1);
      }
      e2 = a;
    }
    const Y = y0.map((y, k) => {
      const b = e2[k],
        h = Math.max(4 - Math.abs(y - b), 0) / 4;
      return Math.max(y, b) + h * h;
    });
    // lereng lebih curam dari landainya jalur: gerbang yang melayang ikut naik ke jalur. Yang bertiang tetap di tempat dan dicatat
    P.forEach((p, i) => {
      const k = Math.round(sp[i] / ls) % nn,
        s = p.y - Y[k],
        r = Math.ceil(24 / ls);
      if (i > 10) return;
      if (s < -2.4 && V2 && World.gerbangTiang === 0 && i && s > -30) {
        COURSE[i - 1][2] -= s;
        p.y = Y[k];
      } else if (s < -2.4)
        catat(
          'jalur',
          i ? `gerbang ${i} terhalang ${(-s).toFixed(1)} m, jalur lewat di atasnya` : 'titik mulai terhalang',
        );
      else for (let u = -r; u <= r; u++) Y[putar(k + u)] += s * 0.5 * (1 + Math.cos((Math.PI * u) / r));
    });
    path.length = 0;
    for (let k = 0; k < nn; k++) path.push(new BABYLON.Vector3(qx[k], Y[k], qz[k]));
    COURSE.forEach((g, i) => {
      const k = Math.round(sp[i + 1] / ls) % nn,
        a = path[putar(k - 2)],
        b = path[putar(k + 2)];
      if (g.m) g.m.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    });
    API.perlu = e;
    lalu.y = 1e9;
    // laju: pelan di tikungan (percepatan samping 3 m/s2), berubah paling cepat 1,6 m/s2
    const V = (path.laju = path.map((p, k) => {
      const a = path[putar(k - 3)],
        b = path[putar(k + 3)],
        ux = p.x - a.x,
        uz = p.z - a.z,
        wx = b.x - p.x,
        wz = b.z - p.z,
        t = Math.abs(Math.atan2(ux * wz - uz * wx, ux * wx + uz * wz)) / (3 * ls);
      return Math.max(4, Math.min(10, Math.sqrt(3 / Math.max(t, 1e-4))));
    }));
    for (let u = 0; u < 2; u++) {
      for (let k = 0; k < nn; k++) V[k] = Math.min(V[k], Math.sqrt(V[putar(k - 1)] ** 2 + 3.2 * ls));
      for (let k = nn - 1; k >= 0; k--) V[k] = Math.min(V[k], Math.sqrt(V[putar(k + 1)] ** 2 + 3.2 * ls));
    }
  };

  // ---------- terbang dengan kendali.js (kalau tidak ada, fisika lama di main.js dipakai) ----------
  // Nama aksi dari gamepad; tombol papan tik C dan R sudah ditangani main.js, jadi dilewati di sini
  function aksi(n) {
    if (window.event && window.event.type === 'keydown') return true;
    if (n === 'kamera') act('cam');
    else if (n === 'ulang') {
      if (World.cobaLagi?.()) return true;
      if (World.ulangi) World.ulangi();
      else {
        D.auto = true;
        reset();
      }
    } else if (n === 'foto') Ms && Ms.ambil();
    else if (n === 'landas') Ms && Ms.landas();
    return true;
  }
  let bab = 0;
  const tuju = { x: 0, y: 0, z: 0 },
    tuju2 = { x: 0, y: 0, z: 0 },
    tuju3 = { x: 0, y: 0, z: 0 },
    letak = (s, o) => {
      // titik jalur di jarak s, tanpa alokasi
      const n = path.length,
        d = path.d;
      s = ((s % path.L) + path.L) % path.L;
      if (bab >= n || d[bab] > s) bab = 0;
      while (bab + 1 < n && d[bab + 1] <= s) bab++;
      const a = path[bab],
        b = path[(bab + 1) % n],
        f = (s - d[bab]) / ((bab + 1 < n ? d[bab + 1] : path.L) - d[bab]);
      o.x = a.x + (b.x - a.x) * f;
      o.y = a.y + (b.y - a.y) * f;
      o.z = a.z + (b.z - a.z) * f;
      return bab;
    };
  World.terbang = dt => {
    if (!K || TEST.shot) return false;
    cekKereta();
    gerakTabrak(dt);
    if (World.baru) {
      World.baru = false;
      if (World.dariTanah && World.keTanah) World.keTanah();
      else K.ulang(D);
    }
    if (D.menu) K.tongkat(0, 0, 0, 0);
    else K.tongkat(stick.l[0], -stick.l[1], stick.r[0], -stick.r[1]);
    {
      const B = Tempat.modul.balap;
      K.tuntunan(B && B.bantu && !D.menu ? B.bantu(dt, K.niat[1], K.niat[0], K.niat[2], K.niat[3]) : null);
    }
    if (D.auto) {
      // pesawat mengejar titik yang berjalan di jalur, dengan fisika yang sama seperti terbang tangan. Titik menunggu kalau pesawat tertinggal
      const i = letak(D.s, tuju),
        v =
          path.laju[i] *
          Math.max(0, Math.min(1, 1.6 - Math.hypot(tuju.x - D.p.x, tuju.y - D.p.y, tuju.z - D.p.z) / 5));
      letak(D.s + 7, tuju2);
      const yaw = Math.atan2(tuju2.x - tuju.x, tuju.z - tuju2.z);
      letak(D.s + v * 0.6, tuju3);
      letak(D.s + v * 0.6 + 1, tuju2); // arah laju diambil 0,6 detik di depan supaya tidak melebar di tikungan
      const x = tuju2.x - tuju3.x,
        y = tuju2.y - tuju3.y,
        z = tuju2.z - tuju3.z,
        l = v / (Math.hypot(x, y, z) || 1);
      K.sasaran(tuju.x, tuju.y, tuju.z, x * l, y * l, z * l, yaw);
      D.s += v * dt;
    }
    K.langkah(dt, D);
    if (Bt)
      try {
        Bt.langkah(dt);
      } catch (e) {
        catat('bot', e);
        try {
          Bt.buang();
        } catch {}
        Bt = null;
      }
    if (Bl && (Bl.fase || Bl.tamu)) Bl.langkah(dt);
    return true;
  };
  World.kamera = dt => {
    if (!K || TEST.shot) return;
    const pm = Pm && D.pemain && !D.menu;
    if (Bt && Bt.keadaan.menonton && !D.menu) {
      if (Pm) {
        Pm.tampil(false);
        Pm.arah();
      }
      Bt.kamera(dt);
      return;
    }
    if (Pm) {
      Pm.tampil(!!pm);
      if (!pm) Pm.arah();
    }
    if (D.menu) cam.fov = 0.92;
    else if (pm) Pm.kamera(dt);
    else K.kamera(D, dt, cam, D.fpv ? 'fpv' : 'kejar');
  };

  // ---------- tabrakan bentuk asli (tabrak.js). Bangunan, tol, jembatan, dan kabel sudah masuk lewat dariPaket ----------
  // nomor benda bergerak: 0.. kendaraan, 1000.. kereta, 2000.. gerbang lomba. Kelompok perlengkapan atap gerbong menurut jenisnya sama dengan KIT di kereta/index.js
  const KIT_ATAP = { gelombang: 1, oranye: 1, ekonomi: 2, lux: 2, daya: 3, pano: 4 },
    bentukT = {},
    mobilAda = new Uint8Array(1000),
    unitT = [];
  function isiTabrak(Tb) {
    for (const R of Rl ? Rl.kelompok || [Rl] : [])
      if (R.mesh)
        Tb.tambah(R.mesh.getVerticesData('position'), R.mesh.getIndices(), {
          jenis: 'keras',
          kelompok: 'rel',
        }); // balas, gundukan, tembok, tiang jembatan rel
    for (const j of API.modul.jalurRel || []) {
      const T4 = 4,
        titik = (s, u) => {
          const q = j.isi(s, [0, 0, 0]),
            a = j.arah(s);
          return [q[0] + Math.cos(a) * u, q[1] - 0.036, q[2] + Math.sin(a) * u];
        };
      for (let s = 0; s < j.panjang; s += T4)
        for (const u of [-0.5675, 0.5675])
          Tb.batang(...titik(s, u), ...titik(Math.min(j.panjang, s + T4), u), 0.036, 'baja', 'rel');
    }
    if (Tn && Tn.dahan) Tn.dahan((a, b, c, d, e, f, r) => Tb.batang(a, b, c, d, e, f, r, 'kayu', 'pohon'));
    else if (Tn && Tn.halangan)
      for (let i = 0, A = Tn.halangan; i + 5 < A.length; i += 6)
        if (A[i + 5] > 0)
          Tb.batang(
            A[i],
            A[i + 1] - 0.3,
            A[i + 2],
            A[i],
            A[i + 1] + A[i + 3] * 0.72,
            A[i + 2],
            A[i + 5],
            'kayu',
            'pohon',
          );
    return true; // pencatatan ke petak dicicil T.dekat 2 ms per bingkai, jadi waktu muat hampir tidak bertambah
  }
  function gerakTabrak(dt) {
    const Tb = API.modul.tabrak;
    if (!Tb) return;
    const p = D.p,
      p2 = Bt && Bt.rawan ? Bt.D.p : p,
      Q = Bg && Bg.lalu,
      k = API.modul.jadwal && API.modul.jadwal.kini; // p2 = drone pemain lain, hanya selagi dekat sesuatu
    if (Q)
      for (let i = 0, L = Q.letak; i < Q.jenisnya.length; i++) {
        const o = i * 4,
          X = L[o] - p.x,
          Y = L[o + 1] - p.y,
          Z = L[o + 2] - p.z;
        if (
          X * X + Y * Y + Z * Z > 2500 &&
          (p2 === p || (L[o] - p2.x) ** 2 + (L[o + 1] - p2.y) ** 2 + (L[o + 2] - p2.z) ** 2 > 400)
        ) {
          if (mobilAda[i] === 2) {
            mobilAda[i] = 1;
            Tb.letak(i, NaN);
          }
          continue;
        }
        if (!mobilAda[i]) {
          const j = Q.jenisnya[i];
          Tb.gerak(i, (bentukT[j] ||= Q.bentuk(j)));
        }
        mobilAda[i] = 2;
        const g = Math.floor(L[o + 3] / 8);
        Tb.letak(i, L[o], L[o + 1], L[o + 2], L[o + 3] - g * 8, (g - 100) * 0.01, dt);
      }
    for (let n = 0; n < 12; n++) {
      const u = k && k.t.akhir && k.t.unit[n];
      if (!u) {
        if (unitT[n]) Tb.letak(1000 + n, NaN);
        continue;
      }
      let a = k.t.akhir(k.t.d - u.s + u.bogi),
        b = k.t.akhir(k.t.d - u.s - u.bogi);
      if (u.balik) {
        const c = a;
        a = b;
        b = c;
      }
      const x = (a[0] + b[0]) / 2,
        y = (a[1] + b[1]) / 2,
        z = (a[2] + b[2]) / 2,
        X = a[0] - b[0],
        Z = a[2] - b[2];
      if ((x - p.x) ** 2 + (z - p.z) ** 2 > 3600 && (p2 === p || (x - p2.x) ** 2 + (z - p2.z) ** 2 > 900)) {
        if (unitT[n]) Tb.letak(1000 + n, NaN);
        continue;
      }
      const j = u.lok ? 0 : KIT_ATAP[u.cat] || 1;
      if (unitT[n] !== 'k' + j) {
        unitT[n] = 'k' + j;
        Tb.gerak(1000 + n, (bentukT['k' + j] ||= bentukKereta(j)));
      }
      Tb.letak(1000 + n, x, y, z, Math.atan2(Z, X), (a[1] - b[1]) / (Math.hypot(X, Z) || 1), dt);
    }
    for (let i = 0; i < COURSE.length; i++) {
      const m = COURSE[i].m;
      if (!m) continue;
      if (m._tabrak === undefined) {
        m._tabrak = 2000 + i;
        Tb.gerak(
          2000 + i,
          Tabrak.bentuk({ p: m.getVerticesData('position'), i: m.getIndices(), jenis: 'baja' }),
        );
      }
      const ya = m.isEnabled(false);
      Tb.letak(2000 + i, ya ? m.position.x : NaN, m.position.y, m.position.z, -m.rotation.y);
    }
    Tb.dekat(p.x, p.y, p.z, D.v.x, D.v.z);
  }
  function bentukKereta(j) {
    const m = j ? API.modul.kereta.gerbong : API.modul.kereta.lok,
      p = m.getVerticesData('position'),
      c = m.getVerticesData('color'),
      I = m.getIndices(),
      i = [];
    for (let t = 0; t < I.length; t += 3) {
      const k = j ? c[I[t] * 4] : 0;
      if (k < 0.5 || (k > 4.5 ? j < 4 : Math.round(k) === j)) i.push(I[t], I[t + 1], I[t + 2]);
    }
    return Tabrak.bentuk({ p, i, jenis: 'baja' });
  }

  // ---------- peta kecil ----------
  function bingkaiPeta(J) {
    // pusat dan lebar dari lintasan, dijepit supaya tetap di dalam peta
    const q = [...J.gerbang, J.mulai],
      x = q.map(p => p[0]),
      z = q.map(p => p[1]),
      l = Math.min(LUAS, Math.max(Math.max(...x) - Math.min(...x), Math.max(...z) - Math.min(...z)) + 90),
      t = v => Math.max(l / 2 - TENGAH, Math.min(TENGAH - l / 2, (Math.max(...v) + Math.min(...v)) / 2)),
      P = { cx: t(x), cz: t(z), lx: l, lz: l };
    P.dasar = n => {
      const c = document.createElement('canvas');
      c.width = c.height = n;
      const g = c.getContext('2d'),
        k = T && T.kanvasPeta,
        s = v => ((v + TENGAH) / LUAS) * k.width,
        X = p => ((p[0] - P.cx) / l + 0.5) * n,
        Z = p => ((p[2] - P.cz) / l + 0.5) * n;
      g.fillStyle = '#7d8a5e';
      g.fillRect(0, 0, n, n);
      if (k) {
        g.imageSmoothingQuality = 'high';
        g.drawImage(
          k,
          s(P.cx - l / 2),
          s(P.cz - l / 2),
          (l / LUAS) * k.width,
          (l / LUAS) * k.width,
          0,
          0,
          n,
          n,
        );
      }
      g.lineJoin = g.lineCap = 'round';
      for (const [jenis, tebal, warna] of [
        ['tol', (24 / l) * n, '#8b8d8f'],
        ['cepat', (12 / l) * n, '#a3a49f'],
        ['rel', 5, '#3b3a37'],
        ['rel', 2.4, '#eceae2'],
      ])
        for (const j of J.jalur)
          if (j.jenis === jenis) {
            g.beginPath();
            j.titik.forEach((p, i) => (i ? g.lineTo(X(p), Z(p)) : g.moveTo(X(p), Z(p))));
            g.strokeStyle = warna;
            g.lineWidth = tebal;
            g.stroke();
          }
      return c;
    };
    return P;
  }

  // ---------- memasang modul, masing-masing dalam blok sendiri ----------
  // kereta/index.js dan tanaman/index.js memakai rumus kabut polos. Sebelum dikompilasi shadernya diganti rumus tanah/index.js (lebih tebal dan putih ke arah matahari), supaya tidak ada benda yang tampak lebih jernih dari tanahnya
  function samakanKabut(awalan) {
    const G = window.Tanah && Tanah.GLSL_UDARA,
      S = BABYLON.Effect.ShadersStore,
      U = '\n#define udaraArah 1.\n' + G;
    if (!G) return;
    for (const k in S)
      if (k.startsWith(awalan) && !/udHadap/.test(S[k])) {
        if (/VertexShader$/.test(k))
          S[k] = S[k]
            .replace(
              /float jernih\(vec3 p\)\{[^}]*\}/,
              () =>
                U +
                'varying vec3 vKabut;float jernih(vec3 p){vec3 g=udara(vec3(0.),p);float e=udara(vec3(1.),p).x-g.x;vKabut=g/max(1.-e,.0001);return e;}',
            )
            .replace(/kabut\*\(1\.-kb\)/g, 'vKabut*(1.-kb)');
        else if (/float jernih|vec3 udara\(/.test(S[k]))
          S[k] = S[k].replace(/vec3 udara\(vec3 c,vec3 p\)\{[^}]*\}/, () => U);
        else if (/vKabut/.test(S[k.replace('Fragment', 'Vertex')] || ''))
          S[k] = S[k].replace('uniform vec3 kabut;', '\nvarying vec3 vKabut;\n#define kabut vKabut\n');
      }
  }
  // versi 2: sifat rel dari paket (jembatan, terowongan, bantalan, ...) diteruskan ke Rel.jalur, artinya ditulis di rel/index.js
  const sifatRel = j => {
    const o = {};
    if (V2)
      for (const k of [
        'bagian',
        'bantalan',
        'balas',
        'buntu',
        'geser',
        'radius',
        'halus',
        'halusTinggi',
        'miring',
      ])
        if (j[k] !== undefined) o[k] = j[k];
    if (V2 && API.paket.sekitar?.lorong) o.cermin = false;
    return o;
  };
  const cahaya = () => Object.assign({}, API.udara),
    perbaruan = [];
  World.muat = async scene => {
    mainScene = scene;
    scene.autoClear = true;
    scene.clearColor = new BABYLON.Color4(...API.udara.kabut, 1); // alfa kanvas harus 1: tepi daun tidak menulis alfa dan langit digambar terakhir
    scene.getEngine().onEffectErrorObservable.add(e => catat('shader', String(e.errors).slice(0, 300)));
    window.Cahaya?.siapkan?.(scene);
    tex.leaf = noiseTex(scene);
    const J = API.paket,
      bar = p => {
        $('lp').style.width = p * 100 + '%';
      },
      M = API.modul;
    bar(0.3);
    T = M.tanah =
      (await blok('tanah', () =>
        ada('Tanah', 'tanah/index.js').pasang(scene, { dasar: DASAR, mutu: MU().tanah }),
      )) || (await blok('tanahDarurat', () => tanahDarurat(scene, J)));
    if (T) {
      T.atur(cahaya());
      perbaruan.push(['tanah', (E, t) => T.perbarui(E, t)]);
    }
    bar(0.55);
    susunRintangan(J);
    const tinggi = T ? T.tinggi : groundAt;
    Rl = M.rel = await blok('rel', () => {
      const R = ada('Rel', 'rel/index.js'),
        q = J.jalur.filter(j => j.jenis === 'rel'),
        L = p => (Math.max(Math.abs(p[0]), Math.abs(p[2])) > TENGAH - 15 ? 1 : 0);
      M.jalurRel = q.map(j => R.jalur(j.titik, { tinggi, ...sifatRel(j) }));
      const sawah = T && T.kelas ? (x, z) => T.kelas(x, z) === 1 : null;
      const O = { tinggi, sawah, ...(V2 && J.sekitar?.lorong ? { terus: 0 } : {}), ...cahaya() },
        U = q.map(j => [L(j.titik[0]), L(j.titik[j.titik.length - 1])]);
      if (q.length < 5) return R.bangun(scene, M.jalurRel, { ...O, ujung: U });
      const G = [];
      for (let i = 0; i < q.length; i += 4)
        G.push(
          R.bangun(scene, M.jalurRel.slice(i, i + 4), {
            ...O,
            ujung: U.slice(i, i + 4),
            tetangga: M.jalurRel.filter((_, k) => k < i || k >= i + 4),
          }),
        );
      return {
        ...G[0],
        kelompok: G,
        jalur: M.jalurRel,
        bahan: G.flatMap(g => g.bahan),
        tiang: G.flatMap(g => g.tiang || []),
        data: G.flatMap(g => g.data || []),
        atur: u => G.forEach(g => g.atur(u)),
        segitiga: () => G.reduce((s, g) => s + g.segitiga(), 0),
        segitigaPenuh: () => G.reduce((s, g) => s + g.segitigaPenuh(), 0),
        buang: () => G.forEach(g => g.buang()),
      };
    }); // rel/index.js menggambar paling banyak empat jalur sekali bangun
    if (M.jalurRel) perbaruan.push(['rel', (E, t) => window.Rel.perbarui(t, E)]);
    bar(0.65);
    if (!V2 || J.jalur.some(j => j.jenis === 'rel'))
      M.kereta = await blok('kereta', () => {
        const k = ada('Kereta', 'kereta/index.js').pasang(scene, { dasar: MODUL, ...cahaya() });
        samakanKabut('kereta');
        return k;
      });
    // rel yang dilewati kereta: kereta.jalur = nomor di daftar jalur paket (atau namanya), lalu jalur bertanda kereta: 1, lalu rel pertama
    const kr = J.kereta || {},
      relnya = J.jalur.filter(j => j.jenis === 'rel'),
      relKereta =
        M.jalurRel &&
        (M.jalurRel[
          relnya.findIndex((j, i) =>
            kr.jalur === undefined ? j.kereta : j === J.jalur[kr.jalur] || j.nama === kr.jalur,
          )
        ] ||
          M.jalurRel[0]);
    if (M.kereta && relKereta)
      M.jadwal = await blok('kereta', () =>
        window.Rel.kereta(scene, relKereta, {
          kereta: M.kereta,
          rangkaian: kr.rangkaian
            ? kr.rangkaian
            : Kereta.FORMASI && !Kereta.FORMASI.foto
              ? ['merah', 'ungu', 'hitam', 'oranye']
              : ['foto', 'merah', 'foto', 'ungu', 'foto', 'hitam', 'foto', 'oranye'],
          jeda: kr.jeda || [60, 90],
          kecepatan: kr.kecepatan || 10,
        }),
      );
    deret = M.jadwal ? relKereta : null;
    bar(0.72);
    M.tabrak = window.Tabrak ? Tabrak.buat({ batas: TENGAH + 20 }) : null;
    Bg = M.bangunan = await blok('bangunan', () => {
      if (window.Kampus)
        return Kampus.pasang(scene, { dasar: DASAR, tinggi, tabrak: M.tabrak, udara: cahaya(), kamera: cam });
      const B = ada('Bangunan', 'bangunan/index.js');
      if (!B.dariPaket) throw Error('dariPaket belum ada');
      return B.dariPaket(scene, J, {
        tabrak: M.tabrak,
        tinggi,
        tertutup: ditutup,
        udara: cahaya(),
        sunDir: API.udara.sunDir,
        dasar: MODUL,
        rel: j => (M.jalurRel || [])[J.jalur.filter(q => q.jenis === 'rel').indexOf(j)] || null,
      });
    });
    if (Bg && V2) {
      const h = Bg.hitung || {};
      for (const n of new Set(h.tanpaPembangun || [])) catat('benda', 'tidak ada pembangun untuk ' + n);
      for (const g of h.galatBenda || []) catat('benda', g);
    }
    if (Bg) perbaruan.push(['bangunan', (E, t) => Bg.perbarui(t, E)]);
    bar(0.85);
    Tn = M.tanaman = await blok('tanaman', async () => {
      const X = ada('Tanaman', 'tanaman/index.js'),
        atlas = await X.muat(scene, MODUL),
        t = X.buat(scene, { atlas, sunDir: API.udara.sunDir });
      if (!t.dariPaket) {
        t.buang();
        throw Error('dariPaket belum ada');
      }
      samakanKabut('tanaman_');
      await t.dariPaket(J, tinggi, catatTanam(J), { kelas: T && T.kelas });
      if (T && T.petakT)
        t.padi({
          tinggi: T.tinggiT,
          petak: T.petakT,
          size: LUAS,
          arahBaris: T.arahBaris,
          baris: T.jarakBaris,
          larang:
            Bg && Bg.halangan
              ? (x, z) =>
                  ASPAL.has(sel(x, z)) ||
                  (Bg.halangan(x, z) !== undefined && Bg.halangan(x, z, tinggi(x, z) + 0.6) !== undefined)
              : null,
        });
      t.atur(cahaya());
      return t;
    });
    if (Tn && Tn.terpa)
      perbaruan.push([
        'angin rumput',
        () => {
          const h = D.p.y - tinggi(D.p.x, D.p.z),
            l = API.modul.jadwal && API.modul.jadwal.lewat;
          Tn.terpa(D.p.x, D.p.z, 2.2, h < 3 && !K.keadaan.darat ? (1 - h / 3) * 0.9 : 0);
          if (l && Tn.kereta) {
            if (l[3]) Tn.kereta(l[0], l[2], l[20], l[22]);
            else Tn.kereta(0, 0, 0, 0);
          }
        },
      ]); // baling-baling dan kereta merebahkan rumput
    if (Tn) perbaruan.push(['tanaman', (E, t) => Tn.perbarui(cam, t)]);
    bar(0.92);
    Dr = M.drone = await blok('drone', () =>
      ada('Drone', 'drone.js').pasang(scene, {
        dasar: MODUL,
        ...cahaya(),
        urutan: [1, 0, 3, 2],
        bayangan: tinggi,
      }),
    ); // urutan motor kendali.js: kiri depan, kanan depan, kiri belakang, kanan belakang
    K = M.kendali = await blok('kendali', () => {
      susunHalangan(J);
      return Kendali.buat({
        tinggi,
        halangan: (x, z, y) => {
          const v = penghalang(x, z, y);
          return v > -1e8 ? v : undefined;
        },
        tajuk,
        dorong,
        ...API.batasTerbang,
        aksi,
      });
    });
    if (K && window.Jatuh && M.tabrak) {
      const J2 = (M.jatuh = Jatuh.buat({
          T: M.tabrak,
          tinggi,
          tajuk,
          batas: API.batasTerbang?.batas ?? 430,
        })),
        pilih = () =>
          new URLSearchParams(location.search).get('benturan') ||
          localStorage.getItem('drone-benturan') ||
          'nyata';
      World.benturan = n => {
        if (n) localStorage.setItem('drone-benturan', n);
        const v = n || pilih();
        benturNyata = v !== 'aman';
        K.benturan(v === 'aman' ? null : J2);
        return v;
      };
      World.benturan();
      World.cobaLagi = () => {
        if (!(J2.celaka() || J2.diam) || !K.lanjut(D)) return false;
        D.auto = false;
        World.gantiKamera?.();
        return true;
      };
    }
    naikkanGerbang();
    if (M.tabrak) await blok('tabrak', () => isiTabrak(M.tabrak));
    bar(0.94);
    Og = M.orang = await blok('orang', () =>
      window.Orang
        ? Orang.pasang({
            scene,
            cam,
            paket: J,
            tinggi,
            kelas: T && T.kelas,
            petak: T && T.petakT,
            halangan: penghalang,
            sunDir: API.udara.sunDir,
            udara: cahaya(),
            mutu: 1,
          })
        : null,
    );
    if (Og) {
      let t0 = 0;
      perbaruan.push([
        'orang',
        (E, t) => {
          Og.perbarui(Math.max(0, Math.min(0.1, t - t0)), t, E, D.p);
          t0 = t;
        },
      ]);
    }
    Rk = M.rusak = await blok('rusak', () =>
      window.Rusak && Dr && K
        ? Rusak.pasang(scene, {
            drone: Dr,
            udara: cahaya(),
            suara: () => API.modul.suara,
            tinggi: (x, z, y) => {
              const a = tinggi(x, z),
                b = M.jatuh ? M.jatuh.lantai(x, z, y) : undefined;
              return b > a ? b : a;
            },
            aksi: a => {
              if (a !== 'sini' || !World.cobaLagi?.()) World.ulangi ? World.ulangi() : reset();
              $('c').focus();
            },
          })
        : null,
    );
    if (Rk) {
      const asli = K.kamera;
      K.kamera = (E, dt, kel, gaya) => Rk.kamera(asli, E, dt, kel, gaya);
      Rk.siapkan();
    }
    if (window.Siaran && K)
      try {
        const Sr = (M.siaran = Siaran.pasang({ engine, D, K }));
        let ts = performance.now();
        perbaruan.push([
          'siaran',
          () => {
            const t = performance.now();
            Sr.perbarui(Math.min(0.1, (t - ts) / 1000));
            ts = t;
          },
        ]);
      } catch (e) {
        catat('siaran', e);
      }
    World.putus = () => !!(K && K.keadaan.putus);
    pasangSuara();
    await pasangCahaya(scene);
    bar(0.98);
    pasangLensa(scene);
  };
  // bayangan dan gelap sentuh: dipanggang sekali di sini, sesudah semua benda diam ada. Gagal = semua tetap terang seperti tanpa cahaya.js
  async function pasangCahaya(scene) {
    if (!window.Cahaya) return;
    const kecil = engine.getCaps().maxTextureSize < 8192 || (navigator.deviceMemory || 8) < 4;
    C = API.modul.cahaya = await blok('cahaya', () =>
      Cahaya.pasang(scene, {
        sunDir: API.udara.sunDir,
        ukuran: kecil ? 2048 : Math.min(MU().bayang, engine.getCaps().maxTextureSize),
        arah: 24,
        dekat: kecil ? 0 : MU().dekat || 0,
        tanah: T ? T.tinggi : null,
      }),
    );
    if (!C) return;
    const ikat = (n, b) => {
        for (const m of [].concat(b || []).flat())
          if (m && m.setTexture && m.options)
            try {
              C.ikat(m);
            } catch (e) {
              catat('cahaya ' + n, e);
            }
      },
      M = API.modul;
    ikat('orang', Og && [Og.bahan, Og.bahanB]);
    if (Rk) Rk.ikat(C);
    ikat('tanah', T && T.bahan);
    ikat('rel', Rl && Rl.bahan);
    ikat('bangunan', Bg && [Bg.bahan, Bg.bahanLain]);
    ikat(
      'kereta',
      M.kereta &&
        M.kereta.bahan &&
        (Array.isArray(M.kereta.bahan) ? M.kereta.bahan : Object.values(M.kereta.bahan)),
    );
    if (Tn)
      await blok('cahaya', () => {
        if (Tn.ikat) Tn.ikat(C);
        else {
          ikat(
            'tanaman',
            ['inti', 'jauh', 'kartu'].map(k => Tn.material[k]),
          );
          Tn.sembunyi('bayang');
        }
      });
    await blok('cahaya', () =>
      C.panggang(
        [],
        [
          Bg && Bg.mesh && (Bg.kait ? Bg.kait(cam) : Cahaya.kait.bangunan(Bg, cam)),
          Tn && Tn.mesh && Cahaya.kait.tanaman(Tn, cam),
        ].filter(Boolean),
      ),
    );
    perbaruan.unshift(['cahaya', () => C.perbarui(cam)]); // petak bayangan dekat; paling dulu, karena daftar pohon dipinjam sebentar lalu disusun ulang oleh 'tanaman' di bingkai yang sama
  }
  // suara drone, angin, alam, jalan, dan kereta. Baru berbunyi setelah pengguna menekan sesuatu. Galat = simulator jalan tanpa suara
  function pasangSuara() {
    if (!window.Suara || !K) return;
    let S = null,
      t0 = performance.now();
    try {
      const jalan =
        API.paket && API.paket.jalur
          ? API.paket.jalur.filter(j => j.jenis === 'tol' || j.jenis === 'cepat' || j.jenis === 'jalan')
          : [];
      S = API.modul.suara = Suara.pasang({
        kereta: API.modul.jadwal,
        jalur: deret,
        jalan,
        lokasi: window.Lokasi && Lokasi.nama,
        suasana: window.Suasana && Suasana.nama,
      });
    } catch (e) {
      catat('suara', e);
      return;
    }
    const k = { D, K: K.keadaan, mata: cam.position, yaw: 0, fpv: false, diam: false };
    perbaruan.push([
      'suara',
      () => {
        const t = performance.now(),
          dt = Math.min(0.1, (t - t0) / 1000);
        t0 = t;
        k.mata = cam.position;
        k.yaw = Math.PI - cam.rotation.y;
        k.fpv = D.fpv;
        k.pemain = D.pemain;
        k.diam = D.menu;
        S.perbarui(dt, k);
      },
    ]);
  }
  // lintasan akhir layar dan suasana udara. Tanpa lensa.js, atau kalau galat, gambarnya langsung ke layar seperti biasa
  // asap, burung, kuntul dari paket: 0 = tidak ada, daftar = letaknya, tidak disebut = dicari sendiri seperti biasa
  const hiasan = J => {
    const o = {},
      k = {};
    for (const n of ['asap', 'burung', 'kuntul']) {
      const v = J[n];
      if (Array.isArray(v)) o[n] = v;
      else if (v !== undefined && v !== 1) k[n] = +v || 0;
    }
    if (Object.keys(k).length)
      o.kuat = { ...k, ...(k.burung === 0 && k.kuntul === undefined ? { kuntul: 1 } : {}) };
    return o;
  };
  function pasangLensa(scene) {
    if (!window.Lensa) return;
    const M = API.modul;
    let t0 = 0,
      t1 = 0;
    const k = { fpv: false, kecepatan: 0, getar: 0 },
      jeda = (t, l) => Math.max(0, Math.min(0.1, t - l));
    const coba = (n, f) => {
      try {
        return f() || null;
      } catch (e) {
        catat(n, e);
        return null;
      }
    };
    if (Lensa.suasana)
      Su = M.suasana = coba('suasana', () =>
        Lensa.suasana(scene, {
          paket: API.paket,
          tinggi: T ? T.tinggi : groundAt,
          kelas: T && T.kelas,
          tinggiT: T && T.tinggiT,
          luar: T && T.luar,
          sunDir: API.udara.sunDir,
          udara: cahaya(),
          ...hiasan(API.paket),
        }),
      );
    bagi('suasana');
    if (Su)
      perbaruan.push([
        'suasana',
        (E, t) => {
          Su.perbarui(jeda(t, t1), E, D);
          t1 = t;
        },
      ]);
    if (Lensa.pasang && !(window.Mutu && Mutu.p.hemat))
      Ls = M.lensa = coba('lensa', () => Lensa.pasang(scene, cam, { mutu: 1, sunDir: API.udara.sunDir }));
    if (Ls)
      perbaruan.push([
        'lensa',
        (E, t) => {
          k.fpv = D.fpv;
          k.kecepatan = Math.hypot(D.v.x, D.v.z);
          k.getar = Math.max(K ? K.keadaan.benturan : 0, Rk ? Rk.getar : 0);
          Ls.perbarui(jeda(t, t0), k);
          t0 = t;
        },
      ]);
  }
  World.pasang = () => {
    // dipanggil main.js setelah semua mesh lama ada
    for (const k of ['sky', 'far', 'water', 'via', 'train', 'rock', 'sh', 'pc', 'lc', 'p0', 'p1', 'l0', 'l1'])
      M[k].setEnabled(false);
    M.sh = M.pc = M.lc = M.p0 = M.p1 = M.l0 = M.l1 = { setEnabled() {} };
    for (const k of ['h', 'field']) tex[k]?.dispose();
    World.field = null;
    const dl = [M.dr, ...[0, 1, 2, 3].map(i => mainScene.getMeshByName('q' + i))];
    dl.forEach(m => dikenal.add(m));
    if (Rk) {
      let t1 = 0;
      perbaruan.push([
        'rusak',
        (E, t) => {
          Rk.perbarui(t - t1, D, API.modul.jatuh && API.modul.jatuh.kejadian);
          t1 = t;
        },
      ]);
    }
    if (Dr) {
      for (const m of dl) m.isVisible = false;
      let y = true;
      M.dr = {
        setEnabled(v) {
          if (v !== y) Dr.tampak((y = v));
        },
      };
      let t0 = 0;
      perbaruan.push([
        'drone',
        (E, t) => {
          Dr.perbarui(D, t - t0);
          t0 = t;
        },
      ]);
      if (Dr.langsung) Dr.langsung();
    } else API.bagian.drone = dl;
    API.bagian.gerbang = COURSE.map(g => g.m).filter(Boolean);
    API.bagian.gerbang.forEach(m => dikenal.add(m));
    bagi('lama');
    delete API.bagian.lama;
    sebar();
    if (C) for (const m of mats) if (/^obj/.test(m.name)) C.ikat(m);
    document.querySelector('.map').firstChild.data = 'Tempat asli ';
    const nav = $('proto'),
      b = document.createElement('button');
    b.textContent = 'Tempat asli';
    b.setAttribute('aria-pressed', 'true');
    nav.insertBefore(b, nav.querySelector('[data-a]'));
    nav.addEventListener(
      'click',
      e => {
        const o = e.target.closest('[data-o]');
        if (o) {
          e.stopPropagation();
          location.hash = '#opsi-' + o.dataset.o;
        }
      },
      true,
    ); // index.html memuat ulang halaman saat pindah dunia
    if (K) {
      // tulisan HUD: mode, angin, dan keadaan dari kendali.js. Elemen diganti salinan supaya tidak ikut ditulis hud()
      const a = document.querySelector('#h2 .bar b'),
        l = document.querySelector('#h2 [data-v=w]'),
        w = l.cloneNode();
      w.removeAttribute('data-v');
      l.replaceWith(w);
      let ta = '',
        tw = '';
      const NAMA = { tenang: 'Mode C, halus', normal: 'Mode N, normal', cepat: 'Mode S, sport' },
        KET = { otomatis: 'Terbang otomatis', pulang: 'Pulang (RTH)', mendarat: 'Mendarat', rem: 'Rem' };
      let ptLalu = false;
      const angkaE = [...document.querySelectorAll('#h2 [data-v]')];
      perbaruan.push([
        'hud',
        () => {
          const k = K.keadaan;
          if (k.putus !== ptLalu) document.body.classList.toggle('putus', (ptLalu = k.putus));
          if (k.putus) for (const e of angkaE) if (e.textContent !== '–') e.textContent = '–';
          const x = k.mogok
              ? k.motor
                ? 'Baling-baling rusak'
                : 'Motor mati'
              : k.tugas
                ? k.tugas === 'naik'
                  ? 'Lepas landas'
                  : 'Mendarat'
                : k.darat
                  ? 'Siap terbang'
                  : k.putus
                    ? k.pulang
                      ? 'Sinyal hilang, RTH'
                      : 'Sinyal hilang'
                    : KET[k.status] || '',
            y = k.angin.toFixed(1).replace('.', ',');
          if (x !== ta) a.textContent = ta = x;
          if (time - tulis > 0.5 || time < tulis) {
            tulis = time;
            if (y !== tw) w.textContent = tw = y;
          }
        },
      ]);
      let tulis = -1;
      document.querySelector('#menu .ctl').innerHTML =
        '<b>Papan tik siap.</b> W S naik turun, A D putar, panah maju mundur dan geser. 1 2 3 = mode C N S (halus, normal, sport), Shift sport sementara, Spasi rem, Q E arah kamera, C ganti pandangan (belakang drone, kamera drone, pemain), V dekatkan layar HP, T lepas landas atau mendarat, F ambil foto, H pulang, R ulang, Esc jeda, M suara. Roda tetikus juga menggerakkan kamera. Di pandangan pemain, tombol di remote bisa ditekan langsung. Gamepad juga bisa dipakai.';
    } else
      document.querySelector('#menu .ctl').innerHTML =
        '<b>Papan tik siap.</b> Kiri W A S D, kanan tombol panah. Gamepad juga bisa dipakai.';
    pasangRemote();
    for (const m of mainScene.meshes)
      if (m.subMeshes && m.getTotalVertices() > 0)
        for (const s of m.subMeshes)
          try {
            s.setBoundingInfo(m.getBoundingInfo());
          } catch (e) {
            catat('batas ' + m.name, e);
          } // modul yang memangkas indexCount (LOD) kehilangan batas submesh, lalu pengurutan benda tembus pandang galat
    pasangPilihanMutu();
    pasangPemain();
    pasangMisi();
    pasangBot();
    pasangBalap();
    pasangBareng();
    pasangRapi();
    engine.runRenderLoop(sekali);
  };
  function pasangRapi() {
    if (!K || !Ms || !window.Rapi) return;
    try {
      const r = (API.modul.rapi = Rapi.pasang({
        D,
        K,
        misi: () => Ms,
        balap: () => Bl,
        bot: () => Bt,
        bareng: () => API.modul.bareng && window.Bareng,
        suara: () => API.modul.suara,
      }));
      perbaruan.push(['rapi', () => r.perbarui()]);
    } catch (e) {
      catat('rapi', e);
    }
  }
  // remote DJI asli lewat kabel USB (remote.js)
  function pasangRemote() {
    if (!K || !window.Remote) return;
    const p = document.createElement('p'),
      b = document.createElement('button');
    p.id = 'remote';
    p.setAttribute('role', 'status');
    p.hidden = true;
    b.type = 'button';
    b.id = 'sambungRemote';
    b.textContent = 'Sambungkan remote DJI';
    b.style.cssText =
      'padding:7px 12px;border:1px solid currentColor;border-radius:6px;background:none;color:inherit;font:inherit;cursor:pointer';
    const kabar = t => {
      p.hidden = false;
      p.textContent = t;
    };
    World.remoteAda = () => !!API.modul.remote?.hidup;
    const R = (API.modul.remote = Remote.pasang(ada => {
      kabar(
        ada
          ? 'Remote DJI tersambung. Stik kiri naik turun dan putar, stik kanan maju mundur dan geser.'
          : 'Remote DJI terputus. Periksa kabel dan nyalakan remotenya.',
      );
      b.hidden = ada || !R.pilih;
      if (!ada && !World.adaPengendali() && tanpaPapan()) inginSentuh = true;
      kontrolLayar();
      if (ada) World.kabarPengendali('Remote DJI tersambung');
      else if (!D.menu) Ms?.pesan?.('Remote DJI terputus');
    }, kabar));
    K.remote(R);
    b.hidden = !R.pilih;
    b.addEventListener('click', () => R.pilih());
    document.querySelector('#menu .ctl').append(p, b);
    if (window.RemoteKabel) {
      const n = document.createElement('a');
      n.href = 'https://atiohaidar.github.io/Nyetir/';
      n.textContent = 'Nyetir mobil pakai remote ini';
      n.style.cssText = 'display:inline-block;padding:7px 0;color:inherit';
      document.querySelector('#menu .ctl').append(n);
    } // aplikasi Remote Kabel selalu membuka simulator ini dulu, dan Nyetir satu alamat situs jadi kabelnya tetap terbaca
  }
  // permainan: alas, baterai, foto, gerbang
  function pasangMisi() {
    if (!K || !window.Misi) return;
    try {
      Ms = API.modul.misi = Misi.pasang({
        D,
        K,
        scene: mainScene,
        cam,
        engine,
        tinggi: T ? T.tinggi : groundAt,
        kelas: T && T.kelas,
        penghalang,
        jadwal: API.modul.jadwal,
        jalur: deret,
        paket: API.paket,
        Pm,
        tanaman: Tn,
        sunDir: API.udara.sunDir,
        suara: () => API.modul.suara,
        catat,
      });
      Ms.bunyi = () => API.modul.suara && API.modul.suara.foto && API.modul.suara.foto();
    } catch (e) {
      catat('misi', e);
      return;
    }
    bagi('misi');
    World.sebelumBingkai = Ms.sebelum;
    World.sesudahBingkai = Ms.sesudah;
    perbaruan.push(['misi', Ms.perbarui]);
  }
  // sudut pandang pemain dan pilihan mode C N S
  function pasangPemain() {
    if (!K) return;
    const g = $('kecepatan'),
      tb = [...g.children];
    g.hidden = false;
    let lalu = '';
    g.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) K.mode(b.dataset.m);
    });
    perbaruan.push([
      'mode',
      () => {
        const m = K.keadaan.mode;
        if (m !== lalu) {
          lalu = m;
          for (const b of tb) b.setAttribute('aria-pressed', b.dataset.m === m);
        }
      },
    ]);
    if (!window.Pemain) return;
    try {
      const J = API.paket.mulai;
      Pm = API.modul.pemain = Pemain.pasang({
        scene: mainScene,
        cam,
        engine,
        K,
        D,
        tinggi: T ? T.tinggi : groundAt,
        kelas: T && T.kelas,
        penghalang,
        mulai: J,
        tempat: API.paket.pemain,
        sunDir: API.udara.sunDir,
        sembunyi: v => M.dr.setEnabled(!v),
      });
    } catch (e) {
      catat('pemain', e);
      return;
    }
    Pm.siapkan();
    bagi('pemain');
    World.pemain = true;
    const layar = $('layar'),
      titik = $('titik'),
      q = new BABYLON.Vector3();
    World.gantiKamera = () => {
      document.body.classList.toggle('pemain', D.pemain);
      layar.hidden = !D.pemain;
      if (!D.pemain) titik.hidden = true;
    };
    World.dekatkanLayar = () => {
      if (D.pemain) {
        Pm.dekat = !Pm.dekat;
        layar.setAttribute('aria-pressed', Pm.dekat);
      }
    };
    addEventListener('keydown', e => {
      if (e.code === 'KeyV' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) World.dekatkanLayar();
    });
    perbaruan.push([
      'titik',
      () => {
        if (!D.pemain) return;
        const d = Pm.jarak();
        BABYLON.Vector3.TransformCoordinatesToRef(D.p, cam.getViewMatrix(), q);
        const ui = $('ui'),
          h = ui.clientHeight,
          f = h / 2 / Math.tan(cam.fov / 2),
          kecil = !D.menu && !Pm.dekat && q.z < -0.5 && (f * 0.25) / d < 9;
        titik.hidden = !kecil;
        if (kecil)
          titik.style.transform = `translate(${(ui.clientWidth / 2 - (q.x * f) / q.z).toFixed(1)}px,${(h / 2 + (q.y * f) / q.z).toFixed(1)}px)`;
      },
    ]);
  }
  const sekali = async () => {
    if (!$('load').hidden) return;
    engine.stopRenderLoop(sekali);
    document.querySelectorAll('#proto [data-o]').forEach(b => b.setAttribute('aria-pressed', 'false'));
    const bukaMenu = () => {
      if (/^#tempat-menu/.test(location.hash) && !D.menu) act('menu');
    };
    bukaMenu();
    addEventListener('hashchange', bukaMenu);
    if (Ms && !D.menu && !TEST.shot && !/^#tempat-langsung/.test(location.hash)) Ms.mulaiLangsung();
    if (TEST.shot) kunciMutu(1, 1);
    const belum = () =>
      mainScene.meshes.filter(
        m => m.isEnabled() && m.isVisible && m.material && !m.material.isReady(m, !!m.hasThinInstances),
      );
    for (let i = 0; i < 300 && belum().length; i++) await tidur(100);
    for (const m of belum()) catat('shader', m.name + ' belum siap');
    siapOk(API); // Tempat.siap selesai saat semua yang tampak sudah bisa digambar
  };
  // pemain lain (bot.js). ?bot=0 = tidak dipasang sama sekali; pilihan Ada/Tidak di menu diingat di 'drone-bot'
  function pasangBot() {
    if (!K || !window.Bot || new URLSearchParams(location.search).get('bot') === '0') return;
    const benih = +new URLSearchParams(location.search).get('benih') || undefined,
      tajukB = tajuk;
    // puncak apa pun di petak 1 m ini. tanpaJalur: rel dan jalan tidak dihitung (untuk memeriksa pandangan)
    const puncak = (x, z, tanpaJalur) => {
      const k = sel(x, z);
      if (k < 0) return -1e9;
      const a = halangan(x, z),
        b = tanpaJalur && LARANG[k] & (REL | TOL) ? -1e9 : RINTANG[k];
      return a > b ? a : b;
    };
    try {
      Bt = API.modul.bot = Bot.pasang({
        scene: mainScene,
        cam,
        engine,
        D,
        K,
        Pm,
        paket: API.paket,
        tinggi: T ? T.tinggi : groundAt,
        halangan: diamnya,
        puncak,
        jalurDi: (x, z) => {
          const k = sel(x, z);
          return k < 0 ? 0 : LARANG[k];
        },
        tajuk: tajukB,
        batas: API.batasTerbang,
        T: API.modul.tabrak,
        jalurRel: API.modul.jalurRel,
        jalur: deret,
        jadwal: API.modul.jadwal,
        drone: { dasar: MODUL, ...cahaya() },
        cahaya: C,
        suara: () => API.modul.suara,
        misi: () => Ms,
        nyata: () => benturNyata,
        jatuhP: () => API.modul.jatuh,
        benih,
        nyala: localStorage.getItem('drone-bot') !== '0',
        catat,
      });
    } catch (e) {
      catat('bot', e);
      return;
    }
    let t0 = 0;
    bagi('bot');
    World.gantiPandangan = () => !!Bt && Bt.gantiPandangan();
    World.letakBot = () => (Bt && Bt.keadaan.nyala ? Bt.D.p : null);
    perbaruan.push([
      'bot',
      (E, t) => {
        if (Bt) Bt.perbarui(Math.max(0, Math.min(0.1, t - t0)));
        t0 = t;
      },
    ]);
  }
  // mode balapan (balap.js): di sini hanya tombolnya, lintasan dan drone bot dibuat saat pertama dibuka
  function pasangBareng() {
    if (!K || !window.Bareng) return;
    try {
      const Br = (API.modul.bareng = Bareng.pasang({
        tinggi: T ? T.tinggi : groundAt,
        D,
        K,
        cam,
        engine,
        balap: () => Bl,
        jadwal: API.modul.jadwal,
        misi: () => Ms,
        jatuhP: () => API.modul.jatuh,
        catat,
      }));
      perbaruan.push(['bareng', () => Br.perbarui()]);
      World.jalanTerus = () => !!(Bl && Bl.fase && Bl.bersama);
    } catch (e) {
      catat('bareng', e);
    }
  }
  function pasangBalap() {
    if (!K || !window.Balap || !API.modul.tabrak) return;
    try {
      Bl = API.modul.balap = Balap.pasang({
        scene: mainScene,
        cam,
        engine,
        D,
        K,
        tinggi: T ? T.tinggi : groundAt,
        tajuk,
        batas: API.batasTerbang,
        T: API.modul.tabrak,
        misi: () => Ms,
        bot: () => Bt,
        jatuhP: () => API.modul.jatuh,
        nyata: () => benturNyata,
        suara: () => API.modul.suara,
        udara: cahaya,
        cahaya: C,
        dasar: MODUL,
        lokasi: window.Lokasi ? Lokasi.nama : 'lembah-kereta',
        benih: +new URLSearchParams(location.search).get('benih') || undefined,
        catat,
      });
    } catch (e) {
      catat('balap', e);
      return;
    }
    if (!Bl) return;
    let t0 = 0;
    perbaruan.push([
      'balap',
      (E, t) => {
        Bl.perbarui(Math.max(0, Math.min(0.1, t - t0)));
        t0 = t;
      },
    ]);
  }
  // satu sumber cahaya dan kabut untuk semua modul, drone, dan gerbang
  function sebar() {
    const u = API.udara,
      v = BABYLON.Vector3.FromArray(u.sunDir).normalize(),
      kb = new BABYLON.Color3(...u.kabut);
    for (const [n, f] of [
      ['tanah', () => T && T.atur(cahaya())],
      ['rel', () => Rl && Rl.atur(cahaya())],
      ['kereta', () => API.modul.kereta && API.modul.kereta.set(cahaya())],
      ['bangunan', () => Bg && Bg.atur(cahaya())],
      ['tanaman', () => Tn && Tn.atur(cahaya())],
      ['rusak', () => Rk && Rk.atur(cahaya())],
      ['drone', () => Dr && Dr.atur(cahaya())],
      ['suasana', () => Su && Su.atur && Su.atur(cahaya())],
      ['orang', () => Og && Og.atur(cahaya())],
      ['lensa', () => Ls && Ls.atur && Ls.atur({ sunDir: API.udara.sunDir })],
      ['bot', () => Bt && Bt.atasi(cahaya())],
      ['balap', () => Bl && Bl.atur()],
    ])
      try {
        f();
      } catch (e) {
        catat(n, e);
      }
    for (const m of mats) {
      m.setColor3('kabut', kb);
      m.setVector3('sunDir', v);
      for (const k of ['haze', 'fogD', 'fogK']) m.setFloat(k, u[k]);
    }
    Object.assign(OPT[2], { sun: u.sunDir, haze: u.haze, fogD: u.fogD, fogK: u.fogK });
  }
  API.atur = u => {
    Object.assign(API.udara, u);
    sebar();
  };

  // tanah pengganti kalau tanah/index.js tidak ada: satu kisi 256 dengan foto, supaya dunia tetap bisa diterbangi
  async function tanahDarurat(scene, J) {
    let fotoT = null;
    const foto = await createImageBitmap((fotoT = await (await fetch(DASAR + 'tanah.webp')).blob())),
      k = document.createElement('canvas');
    k.width = k.height = 1024;
    k.getContext('2d').drawImage(foto, 0, 0, 1024, 1024);
    const S = BABYLON.Effect.ShadersStore,
      n = 256,
      p = [],
      ix = [],
      t = new BABYLON.Texture(URL.createObjectURL(fotoT), scene, false, false);
    const tinggi = (x, z) => halusLama(World.h, cermin(x), cermin(z)),
      W = i => (i / n - 0.5) * LUAS * 3;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) p.push(W(i), tinggi(W(i), W(j)), W(j));
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        ix.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
      }
    t.wrapU = t.wrapV = 2;
    S.tanahDaruratVertexShader =
      'precision highp float;attribute vec3 position;uniform mat4 viewProjection;varying vec3 vP;void main(){vP=position;gl_Position=viewProjection*vec4(position,1.);}';
    S.tanahDaruratFragmentShader =
      'precision highp float;varying vec3 vP;uniform vec3 eye,kabut;uniform float haze,fogD,fogK;uniform sampler2D foto;void main(){float d=length(vP-eye);gl_FragColor=vec4(mix(kabut,texture2D(foto,vP.xz/' +
      LUAS +
      '.+.5).rgb,exp(-d*(haze+fogD*exp(-fogK*max(vP.y,0.))))),1.);}';
    const b = new BABYLON.ShaderMaterial('tanahDarurat', scene, 'tanahDarurat', {
        attributes: ['position'],
        uniforms: ['viewProjection', 'eye', 'kabut', 'haze', 'fogD', 'fogK'],
        samplers: ['foto'],
      }),
      m = new BABYLON.Mesh('tanahDarurat', scene),
      d = new BABYLON.VertexData();
    b.backFaceCulling = false;
    b.setTexture('foto', t);
    d.positions = p;
    d.indices = ix;
    d.applyToMesh(m);
    m.material = b;
    scene.autoClear = true;
    return {
      paket: J,
      tinggi,
      kelas: () => 0,
      kanvasPeta: k,
      atur(u) {
        b.setColor3('kabut', new BABYLON.Color3(...u.kabut));
        scene.clearColor.set(...u.kabut, 1);
        for (const e of ['haze', 'fogD', 'fogK']) b.setFloat(e, u[e]);
      },
      perbarui(E) {
        b.setVector3('eye', E);
      },
      buang() {
        m.dispose(false, true);
      },
    };
  }

  // ---------- tiap bingkai ----------
  const UMPAN = { tanah: 1, rel: 1, bangunan: 1, tanaman: 1, orang: 1 },
    susunUmpan = E => {
      for (const p of perbaruan) if (UMPAN[p[0]] && !p[2]) p[1](E, time);
      for (const m of mats) m.setVector3('eye', E);
    }; // untuk layar HP: hanya bagian yang bergantung letak kamera
  World.tiapFrame = E => {
    if (Pm && D.pemain && !D.menu)
      try {
        Pm.umpan(susunUmpan);
      } catch (e) {
        Pm = null;
        World.pemain = D.pemain = false;
        catat('pemain', e);
      }
    slow = 0;
    if (!asli) jaga(); // slow = 0: penurun resolusi lama di hud() tidak ikut campur
    for (let i = 0; i < perbaruan.length; i++) {
      const p = perbaruan[i];
      if (p[2]) continue;
      try {
        p[1](E, time);
      } catch (e) {
        p[2] = true;
        catat(p[0] + ' (berhenti diperbarui)', e);
      }
      if (mainScene.meshes.length !== nMesh) bagi(p[0]);
    }
  };

  // ---------- pengatur kelancaran ----------
  // Turun: rata-rata 2 detik di atas BATAS (dua tingkat kalau berat sekali; satu hentakan dihitung paling banyak 50 ms). Naik: longgar selama "sabar" detik. Kalau setelah naik ternyata berat lagi, sabar digandakan, jadi tidak bolak-balik
  // Batas atasnya menurut pilihan pengguna (mutu.js): Ultra dua anak di atas Tinggi, Sedang dan Ringan mulai lebih rendah. Tiap anak tangga: [mutu tanaman (2 = Ultra), resolusi, mutu lensa (2 penuh + teduh sela, 1 penuh, .4 ringan, 0 mati)]
  // Urutannya menurut hasil ukur di Radeon 680M: resolusi paling berpengaruh, rumput dan lensa hampir tidak, jadi lensa dipertahankan selama mungkin
  // Super ringan punya tangga sendiri: hanya ketajaman yang berubah, karena tanpa lensa dan rumputnya sudah tetap jarang
  const TANGGA_HEMAT = [
    [0, 1, -1],
    [0, 0.88, -1],
    [0, 0.76, -1],
    [0, 0.66, -1],
    [0, RES_MIN, -1],
  ];
  let TANGGA = [
    [2, 1.25, 2],
    [2, 1, 2],
    [1, 1, 1],
    [1, 0.94, 1],
    [0.9, 0.88, 1],
    [0.8, 0.83, 1],
    [0.7, 0.78, 1],
    [0.55, 0.74, 0.4],
    [0.4, 0.7, 0.4],
    [0.25, 0.63, 0],
    [0, RES_MIN, 0],
  ];
  let atas = 2;
  const Q = {
    tingkat: atas,
    kunci: false,
    jumlah: 0,
    n: 0,
    lega: 0,
    sabar: 10,
    naik: -1e9,
    lalu: 0,
    diam: 0,
    mutu: 1,
    lensa: 1,
    rata: 0,
    gpu: null,
    berat: 0,
    dari: null,
    rela: 0,
  };
  let kueri = null,
    kuExt,
    kuTunggu = false,
    kuHitung = 0;
  API.lancar = Q;
  function terapkan(m, s, l = m >= 2 ? 2 : m >= 0.75 ? 1 : m > 0.2 ? 0.4 : 0) {
    if (Ls && Ls.mutu && l !== Q.lensa)
      try {
        Ls.mutu(l);
      } catch (e) {
        catat('lensa', e);
      }
    Q.lensa = l;
    if (Tn && Tn.mutu && m !== Q.mutu)
      try {
        Tn.mutu(m);
      } catch (e) {
        catat('tanaman', e);
      }
    if (Og && m !== Q.mutu) Og.mutu(m);
    Q.mutu = m;
    if (s !== res) {
      res = s;
      scaling();
    }
    Q.jumlah = Q.n = 0;
    Q.diam = performance.now() + 700;
  }
  // Taksiran waktu kartu grafis di anak tangga k, dihitung dari waktu terukur sekarang: seperempat tetap, sisanya sebanding jumlah piksel
  const biaya = (m, r) => (0.25 + 0.75 * r * r) * (1 + 0.12 * m),
    taksir = k => (Q.gpu * biaya(...TANGGA[k])) / biaya(Q.mutu, res),
    INGAT = window.Lokasi ? Lokasi.kunci('drone-tangga') : 'drone-tangga',
    layarnya = () =>
      (window.Mutu ? Mutu.nama : '') + ' ' + innerWidth + 'x' + innerHeight + 'x' + devicePixelRatio;
  const pindah = k => {
    const g = Q.gpu == null ? null : taksir(k);
    Q.tingkat = k;
    terapkan(...TANGGA[k]);
    Q.gpu = g;
    Q.lega = 0;
  };
  // Titik mulai: yang terakhir terbukti lancar di layar dan pilihan yang sama, kalau belum ada dari tes perangkat di layar awal
  // Ingatan hanya petunjuk: selalu dicoba satu tingkat lebih bagus daripada kunjungan lalu, jadi sekali lambat tidak membuatnya jelek seterusnya
  function mulaiDari() {
    try {
      const a = JSON.parse(localStorage.getItem(INGAT));
      if (a && a.v === 2 && a.l === layarnya() && a.k >= atas && a.k < TANGGA.length)
        return Math.max(atas, a.k - 1);
    } catch {}
    const e = window.Mutu && !Mutu.p.hp && Mutu.hasil && !Mutu.hasil.cpu && Mutu.perkiraan(Mutu.nama);
    if (!e) return window.Mutu && Mutu.p.hemat ? 2 : atas; // Super ringan mulai dari agak kasar lalu naik kalau lancar, bukan sebaliknya
    let k = atas;
    while (k < TANGGA.length - 5 && (e * biaya(...TANGGA[k])) / biaya(...TANGGA[atas]) > 14.5) k++;
    return k;
  }
  // Turun hanya kalau berat dua kali berturut-turut (4 detik) dan memang kartu grafisnya yang kewalahan. Layar 50 Hz atau prosesor yang hemat daya juga membuat bingkai panjang, tetapi menurunkan gambar tidak menolong, jadi tidak diturunkan.
  // Tanpa alat ukur kartu grafis: dicoba turun tiga tingkat; kalau waktunya tidak membaik, dikembalikan dan dibiarkan dua menit
  // Di bawah 25 gambar per detik (a mentok di 50) perbaikannya tidak terbaca, jadi tidak pernah dikembalikan ke yang berat, dan turunnya dua tingkat sekaligus
  function jaga() {
    const t = performance.now(),
      ms = t - Q.lalu;
    Q.lalu = t;
    if (Q.kunci || document.hidden || ms > 400 || t < Q.diam) {
      if (ms > 400) {
        Q.jumlah = Q.n = 0;
        Q.berat = 0;
      }
      return;
    }
    ukurGpu();
    Q.jumlah += Math.min(ms, 50);
    Q.n++;
    if (Q.jumlah < 2000) return;
    const a = (Q.rata = Q.jumlah / Q.n);
    Q.jumlah = Q.n = 0;
    if (
      !Q.usul &&
      window.Mutu &&
      Mutu.p.hp &&
      !Mutu.p.hemat &&
      a >= 40 &&
      Q.tingkat === TANGGA.length - 1 &&
      !D.menu
    ) {
      Q.usul = 1;
      World.kabar?.('Masih tersendat? Buka Menu, lalu pilih grafik Super ringan.');
    } // sekali saja
    if (Q.gpu == null ? a > BATAS + 2.2 && t > Q.rela : a > BATAS && Q.gpu > 14.5) {
      Q.lega = 0;
      if (++Q.berat < 2 && a < 40) return;
      Q.berat = 0;
      if (t - Q.naik < 15000) Q.sabar = Math.min(80, Q.sabar * 2);
      if (Q.gpu == null) {
        if (!Q.dari) Q.dari = { k: Q.tingkat, a };
        else if (Q.tingkat - Q.dari.k >= 3 && a < 40 && a > Q.dari.a * 0.93) {
          const k = Q.dari.k;
          Q.dari = null;
          Q.rela = t + 120000;
          pindah(k);
          return;
        }
      }
      if (Q.tingkat < TANGGA.length - 1) {
        let k = Math.min(TANGGA.length - 1, Q.tingkat + (Q.gpu == null && a >= 40 ? 2 : 1));
        if (Q.gpu != null) while (k < Q.tingkat + 2 && k < TANGGA.length - 1 && taksir(k) > 14) k++;
        pindah(k);
      }
    } else {
      Q.berat = 0;
      if (a <= BATAS + 2.2) Q.dari = null;
      if ((Q.lega += 2) === 8)
        try {
          localStorage.setItem(INGAT, JSON.stringify({ v: 2, l: layarnya(), k: Q.tingkat }));
        } catch {}
      if (
        Q.tingkat > atas &&
        t > Q.rela &&
        (Q.gpu == null ? Q.lega >= Q.sabar : Q.lega >= Q.sabar * 0.4 && taksir(Q.tingkat - 1) < 13.6)
      ) {
        pindah(Q.tingkat - 1);
        Q.naik = t;
      }
    }
  }
  function ukurGpu() {
    // satu contoh waktu GPU tiap 30 bingkai, tanpa menunggu hasilnya
    const g = engine._gl;
    if (kuExt === undefined) {
      kuExt = g.getExtension('EXT_disjoint_timer_query_webgl2');
      if (kuExt) {
        kueri = g.createQuery();
        mainScene.onAfterRenderObservable.add(() => {
          if (kuTunggu === 1) {
            g.endQuery(kuExt.TIME_ELAPSED_EXT);
            kuTunggu = 2;
          }
        });
      }
    }
    if (!kuExt) return;
    if (kuTunggu === 2) {
      if (g.getQueryParameter(kueri, g.QUERY_RESULT_AVAILABLE)) {
        if (!g.getParameter(kuExt.GPU_DISJOINT_EXT)) {
          const v = g.getQueryParameter(kueri, g.QUERY_RESULT) / 1e6;
          Q.gpu = Q.gpu == null ? v : Q.gpu * 0.7 + v * 0.3;
        }
        kuTunggu = false;
      }
    } else if (!kuTunggu && ++kuHitung % 30 === 0) {
      g.beginQuery(kuExt.TIME_ELAPSED_EXT, kueri);
      kuTunggu = 1;
    }
  }
  let penuh = false;
  try {
    penuh = localStorage.getItem('drone-mutu-penuh') === '1';
  } catch {} // pilihan pengguna: selalu gambar penuh walau kurang lancar
  function kunciMutu(m, skala = 1) {
    if (m == null) {
      Q.kunci = penuh;
      Q.sabar = 10;
      Q.berat = Q.rela = 0;
      Q.dari = null;
      pindah(atas);
      return;
    }
    Q.kunci = true;
    terapkan(m, skala);
  } // kunciMutu() tanpa isi = otomatis lagi
  API.kunciMutu = kunciMutu;
  // pilihan di layar menu, diingat peramban (kunci yang sama dengan layar awal). Yang dipakai sekali saat memuat (tekstur tanah, peta bayangan) baru ikut di kunjungan berikutnya
  let tombolMutu = [];
  API.pilihMutu = n => {
    if (!window.Mutu) return;
    if (!Mutu.pilihan[n]) n = 'tinggi';
    if (!!Mutu.pilihan[n].hemat !== !!Mutu.p.hemat) {
      Mutu.ingat(n);
      location.replace(window.Lokasi ? Lokasi.alamat(Lokasi.nama, n) : location.pathname + '?grafik=' + n);
      return n;
    }
    Mutu.pakai(n);
    atas = Mutu.p.anak;
    kunciMutu();
    scaling();
    for (const b of tombolMutu) b.setAttribute('aria-pressed', b.dataset.mutu === n);
    Mutu.ingat(n);
    return n;
  };
  function pasangPilihanMutu() {
    if (!window.Mutu) return;
    if (MU().hemat) TANGGA = TANGGA_HEMAT;
    atas = MU().anak;
    Q.kunci = penuh;
    pindah(penuh ? atas : mulaiDari());
    Q.diam = performance.now() + 6000;
    const p = document.createElement('div'),
      k = document.createElement('div');
    p.className = 'suasana mutu';
    k.className = 'pilih';
    k.setAttribute('role', 'group');
    k.setAttribute('aria-label', 'Mutu grafik');
    p.append('Grafik', k);
    tombolMutu = Object.keys(Mutu.pilihan).map(n => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = Mutu.pilihan[n].judul;
      b.dataset.mutu = n;
      b.style.cssText = 'white-space:normal;line-height:1.1;overflow-wrap:normal';
      b.setAttribute('aria-pressed', n === Mutu.nama);
      b.addEventListener('click', () => API.pilihMutu(n));
      k.append(b);
      return b;
    });
    const o = document.createElement('div'),
      ko = document.createElement('div'),
      ket = document.createElement('small');
    o.className = 'suasana mutu';
    ko.className = 'pilih';
    ko.setAttribute('role', 'group');
    ko.setAttribute('aria-label', 'Jaga kelancaran');
    ket.className = 'ketMutu';
    ket.style.cssText = 'flex-basis:100%;color:#5c5c55;font-size:13px';
    o.style.flexWrap = 'wrap';
    o.append('Kalau berat', ko, ket);
    const dua = [
      ['Ringankan sendiri', false],
      ['Biarkan bagus', true],
    ].map(([n, v]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      b.addEventListener('click', () => {
        penuh = v;
        try {
          localStorage.setItem('drone-mutu-penuh', v ? '1' : '0');
        } catch {}
        kunciMutu();
        tulis();
      });
      ko.append(b);
      return [b, v];
    });
    const tulis = () => {
      for (const [b, v] of dua) b.setAttribute('aria-pressed', v === penuh);
      const T0 = TANGGA[atas],
        r = Math.round((100 * res) / T0[1]);
      ket.textContent = r >= 100 ? '' : `Sekarang ketajaman ${r}% supaya lancar.`;
    };
    tulis();
    setInterval(() => {
      if (D.menu) tulis();
    }, 700);
    API.tulisMutu = tulis;
    document.querySelector('#menu .ctl').before(p, o);
  }

  // ---------- kamera asli rekaman ----------
  let asli = null;
  const tampil = y => {
    for (const m of [...API.bagian.drone, ...API.bagian.gerbang]) m.layerMask = y ? 0x0fffffff : 0;
    $('ui').style.visibility = y ? '' : 'hidden';
  };
  function gambarkan() {
    const E = cam.position;
    cam.computeWorldMatrix(true);
    World.tiapFrame(E);
    for (const m of mats) {
      m.setVector3('eye', E);
      m.setFloat('time', time);
    }
    mainScene.render();
  }
  function pasangKamera(k, w, h) {
    if (!asli) {
      asli = { fov: cam.fov, skala: engine.getHardwareScalingLevel() };
      engine.stopRenderLoop();
      tampil(false);
    }
    if (w) {
      engine.setHardwareScalingLevel(1);
      engine.setSize(w, h);
    }
    const p = BABYLON.Vector3.FromArray(k.posisi),
      f = k.ke ? k.ke.map((v, i) => v - k.posisi[i]) : k.maju;
    cam.fov = k.fovY || 0.92;
    cam.position.copyFrom(p);
    cam.upVector = BABYLON.Vector3.FromArray(k.atas || [0, 1, 0]);
    cam.setTarget(p.add(BABYLON.Vector3.FromArray(f)));
  }
  // nama kamera di paket atau { posisi, maju atau ke, atas, fovY }. Hasil dataURL JPEG; pandangan tetap di kamera itu sampai lepas()
  API.kamera = (nama, w = 1600, h = 900, ulang = 3) => {
    const k = typeof nama === 'string' ? API.paket.kamera.find(e => e.nama === nama) : nama;
    if (!k) throw Error('Kamera tidak ada: ' + nama);
    pasangKamera(k, w, h);
    for (let i = 0; i < ulang; i++) gambarkan();
    return $('c').toDataURL('image/jpeg', 0.92);
  };
  API.lepas = () => {
    if (!asli) return;
    cam.fov = asli.fov;
    cam.upVector = BABYLON.Vector3.Up();
    engine.setHardwareScalingLevel(asli.skala);
    engine.resize(true);
    asli = null;
    tampil(true);
    first = true;
    last = performance.now();
    Q.lalu = last;
    engine.runRenderLoop(frame);
  };

  // ---------- pengukuran ----------
  function hitung() {
    // jumlah panggilan gambar dan segitiga satu bingkai, dihitung langsung di WebGL
    const g = engine._gl,
      h = { draw: 0, segitiga: 0 },
      asl = {};
    for (const [n, i] of [
      ['drawElements', 1],
      ['drawArrays', 2],
      ['drawElementsInstanced', 1],
      ['drawArraysInstanced', 2],
    ]) {
      asl[n] = g[n];
      g[n] = function (...a) {
        h.draw++;
        if (a[0] === g.TRIANGLES) h.segitiga += (a[i] / 3) * (n.endsWith('Instanced') ? a[a.length - 1] : 1);
        return asl[n].apply(g, a);
      };
    }
    try {
      gambarkan();
    } finally {
      for (const n in asl) delete g[n];
    }
    return h;
  }
  const tidur = ms => new Promise(ok => setTimeout(ok, ms)),
    median = a => (a.length ? a.sort((x, y) => x - y)[a.length >> 1] : null);
  async function waktu(n) {
    // median n bingkai: gpu (ms, kalau ada penghitung), cpu (ms menyiapkan), penuh (ms sampai GPU selesai)
    const g = engine._gl,
      x = g.getExtension('EXT_disjoint_timer_query_webgl2'),
      G = [],
      C = [],
      F = [],
      px = new Uint8Array(4);
    for (let i = 0; i < n; i++) {
      const q = x && g.createQuery();
      if (q) g.beginQuery(x.TIME_ELAPSED_EXT, q);
      const t = performance.now();
      gambarkan();
      C.push(performance.now() - t);
      if (q) g.endQuery(x.TIME_ELAPSED_EXT);
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
      F.push(performance.now() - t);
      if (q) {
        for (let k = 0; k < 300 && !g.getQueryParameter(q, g.QUERY_RESULT_AVAILABLE); k++) await tidur(1);
        if (!g.getParameter(x.GPU_DISJOINT_EXT)) G.push(g.getQueryParameter(q, g.QUERY_RESULT) / 1e6);
        g.deleteQuery(q);
      }
    }
    const b = v => (v == null ? null : +v.toFixed(2));
    return { gpu: b(median(G)), cpu: b(median(C)), penuh: b(median(F)) };
  }
  // ukur({ kamera, w, h, n, mutu }): beban seluruh adegan dan bagian tiap modul (selisih saat modul itu dimatikan)
  API.ukur = async ({ kamera, w = 1920, h = 1080, n = 40, mutu = 1 } = {}) => {
    const kunci = Q.kunci,
      m0 = Q.mutu,
      r0 = res;
    kunciMutu(mutu, 1);
    for (let i = 0; i < 100 && kuTunggu === 2; i++) {
      await tidur(20);
      const g = engine._gl;
      if (g.getQueryParameter(kueri, g.QUERY_RESULT_AVAILABLE)) kuTunggu = false;
    }
    const k =
        typeof kamera === 'string'
          ? API.paket.kamera.find(e => e.nama === kamera)
          : kamera || {
              posisi: cam.position.asArray(),
              maju: cam.getForwardRay(1).direction.asArray(),
              atas: cam.upVector.asArray(),
              fovY: cam.fov,
            },
      sudah = !!asli;
    pasangKamera(k, w, h);
    tampil(true);
    $('ui').style.visibility = 'hidden';
    for (let i = 0; i < 10; i++) {
      gambarkan();
      await tidur(5);
    }
    const hasil = {
      ukuran: [w, h],
      timer: !!engine._gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      semua: { ...hitung(), ...(await waktu(n)) },
      modul: {},
    };
    for (const [nama, meshes] of Object.entries(API.bagian)) {
      if (!meshes.length) continue;
      const lama = meshes.map(m => m.layerMask);
      meshes.forEach(m => (m.layerMask = 0));
      gambarkan();
      const a = hitung(),
        t = await waktu(n);
      meshes.forEach((m, i) => (m.layerMask = lama[i]));
      gambarkan();
      const p = await waktu(n),
        s = q => (p[q] == null ? null : +(p[q] - t[q]).toFixed(2));
      hasil.modul[nama] = {
        draw: hasil.semua.draw - a.draw,
        segitiga: Math.round(hasil.semua.segitiga - a.segitiga),
        gpu: s('gpu'),
        cpu: s('cpu'),
        penuh: s('penuh'),
      };
    }
    if (Ls && Ls.mutu) {
      const l = Q.lensa;
      Ls.mutu(-1);
      gambarkan();
      const a = hitung(),
        t = await waktu(n);
      Ls.mutu(l);
      for (let i = 0; i < 3; i++) gambarkan();
      const p = await waktu(n),
        s = q => (p[q] == null ? null : +(p[q] - t[q]).toFixed(2));
      hasil.modul.lensa = {
        draw: hasil.semua.draw - a.draw,
        segitiga: 0,
        gpu: s('gpu'),
        cpu: s('cpu'),
        penuh: s('penuh'),
      };
    }
    if (sudah) tampil(false);
    else API.lepas();
    if (kunci) kunciMutu(m0, r0);
    else kunciMutu();
    return hasil;
  };
  API.hitung = () => hitung();
  API.waktuPasang = hitungMs;
  API.halangan = penghalang;
  API.periksaKereta = cekKereta;
  API.tajuk = (x, y, z) => (tajuk ? tajuk.di(x, y, z) : 0);
  API.pilihPulang = pilihPulang;
  return API;
})();
