// Orang, hewan, dan benda garapan. Satu nama global: Orang.
// O = Orang.pasang({scene, cam, paket, tinggi, kelas, halangan, sunDir, jalur, rel, petak, udara, mutu}) -> {perbarui(dt, waktu, mata, drone), atur(udara), ikat(C), mutu(m), buang, jumlah, segitiga()}
// Dua panggilan gambar untuk semuanya: (1) semua badan, (2) semua bayangan kaki.
//   Badan: tiap bentuk dipecah jadi kelompok 64 segitiga di tekstur bentukT, dan tiap instance = satu kelompok milik satu pelaku. Jadi orang, kerbau, motor, dan layang-layang digambar sekaligus,
//   CPU hanya memilih mana yang tampak, rincian mana yang dipakai (3 tingkat), dan di mana letaknya. Langkah kaki, ayunan tangan, bungkuk, dan kibaran dihitung di vertex shader.
//   Bayangan: 8 kapsul (paha, betis, badan, lengan, kepala) digerakkan rumus yang sama lalu dijatuhkan ke tanah searah matahari. Satu bidang per pelaku.
// Depan badan = +z. Arah hadap h: maju = (sin h, cos h) di x,z.
import { bungkus } from './jaring.js';
import { B, KLP, v3 } from './sosok.js';
import { kamus } from './gerak.js';
import { VS, FS, VSB, FSB } from './shader.js';

// ---------- warna pakaian ----------
const W = a => a.map(c => bungkus(...c)),
  BAJU = W([
    [0.78, 0.77, 0.73],
    [0.33, 0.42, 0.58],
    [0.62, 0.25, 0.22],
    [0.3, 0.47, 0.41],
    [0.78, 0.63, 0.34],
    [0.48, 0.49, 0.5],
    [0.27, 0.3, 0.37],
    [0.68, 0.47, 0.37],
    [0.45, 0.57, 0.67],
    [0.55, 0.34, 0.44],
    [0.53, 0.52, 0.38],
    [0.84, 0.82, 0.78],
  ]),
  CELANA = W([
    [0.23, 0.26, 0.33],
    [0.36, 0.32, 0.27],
    [0.42, 0.41, 0.38],
    [0.19, 0.19, 0.2],
    [0.35, 0.41, 0.5],
    [0.47, 0.4, 0.31],
  ]),
  KAIN = W([
    [0.47, 0.29, 0.21],
    [0.33, 0.3, 0.42],
    [0.29, 0.39, 0.35],
    [0.52, 0.41, 0.26],
    [0.55, 0.31, 0.33],
  ]),
  JILBAB = W([
    [0.82, 0.76, 0.68],
    [0.38, 0.43, 0.54],
    [0.6, 0.37, 0.4],
    [0.29, 0.3, 0.32],
    [0.46, 0.56, 0.46],
    [0.76, 0.52, 0.5],
  ]),
  HELM = W([
    [0.93, 0.78, 0.1],
    [0.9, 0.9, 0.88],
    [0.9, 0.78, 0.12],
    [0.16, 0.36, 0.7],
    [0.86, 0.32, 0.1],
  ]),
  CAT = W([
    [0.62, 0.07, 0.06],
    [0.08, 0.09, 0.11],
    [0.1, 0.22, 0.52],
    [0.8, 0.8, 0.8],
    [0.12, 0.34, 0.3],
    [0.82, 0.36, 0.06],
  ]);

function pasang({
  scene,
  cam,
  paket,
  tinggi,
  kelas = () => 0,
  halangan = () => -1e9,
  sunDir,
  udara,
  petak,
  mutu = 1,
  bibit = 7,
  manusia = false,
}) {
  // manusia = false: tidak ada sosok orang, juga yang butuh orang (pengendara, motor berjalan, bajak berjalan, layang-layang, orang-orangan sawah). Hewan dan benda tetap ada
  const ORANG_SAJA = o =>
    o.laku === 3 ||
    (o.b || []).some(
      n => n === 'tubuh' || n === 'orangan' || n === 'layang' || n === 'benang' || n === 'traktor',
    );
  const engine = scene.getEngine(),
    KM = kamus(),
    Ta = window.Tanah,
    SER =
      (Ta && Ta.GLSL_SERAGAM) || 'uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n';
  const u = {
    seragam: SER,
    udara: Ta
      ? Ta.GLSL_UDARA
      : 'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}vec3 pantulLangit(vec3 r,float k){return kabut;}',
    cahaya: window.Cahaya
      ? Cahaya.GLSL_INTI
      : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}\n#define CA_MATAHARI sunDir\nvec3 caTerang(vec3 n,float t,float l){return vec3(max(dot(n,sunDir),0.)*t+.4*l);}vec3 caPasang(vec3 w,vec3 L){return w*L;}',
  };
  const S = B.Effect.ShadersStore;
  S.orangVertexShader = VS(u);
  S.orangFragmentShader = FS(u);
  S.orangBayangVertexShader = VSB(u);
  S.orangBayangFragmentShader = FSB(u);
  const K = B.Constants,
    bentukT = new B.RawTexture(
      KM.T,
      KM.w,
      KM.h,
      K.TEXTUREFORMAT_RGBA,
      scene,
      false,
      false,
      K.TEXTURE_NEAREST_SAMPLINGMODE,
      K.TEXTURETYPE_FLOAT,
    );
  const eye = new B.Vector3(),
    sun = v3(sunDir || paket.matahari).normalize(),
    kabut = v3([0.78, 0.81, 0.84]),
    jam = new B.Vector4(),
    lihat = new B.Vector4(0.00092, 0, 0, 0);
  const opsi = {
    attributes: ['position', 'o0', 'o1', 'o2', 'o3'],
    uniforms: [
      'viewProjection',
      'eye',
      'sunDir',
      'kabut',
      'haze',
      'fogD',
      'fogK',
      'udaraArah',
      'jam',
      'lihat',
    ],
    samplers: ['bentukT'],
    defines: [],
  };
  const bahan = new B.ShaderMaterial('orang', scene, { vertex: 'orang', fragment: 'orang' }, { ...opsi }),
    bahanB = new B.ShaderMaterial(
      'orangBayang',
      scene,
      { vertex: 'orangBayang', fragment: 'orangBayang' },
      { ...opsi, needAlphaBlending: true },
    );
  bahanB.alphaMode = K.ALPHA_MULTIPLY;
  bahanB.disableDepthWrite = true;
  for (const b of [bahan, bahanB]) {
    b.backFaceCulling = false;
    b.setTexture('bentukT', bentukT);
    b.setVector3('eye', eye);
    b.setVector3('sunDir', sun);
    b.setVector3('kabut', kabut);
    b.setVector4('jam', jam);
    b.setVector4('lihat', lihat);
  }
  const atur = o => {
    if (!o) return;
    if (o.kabut) kabut.set(o.kabut[0], o.kabut[1], o.kabut[2]);
    if (o.sunDir) sun.copyFrom(v3(o.sunDir).normalize());
    for (const b of [bahan, bahanB])
      for (const k of ['haze', 'fogD', 'fogK', 'udaraArah']) if (o[k] != null) b.setFloat(k, o[k]);
  };
  atur({ haze: 0.00055, fogD: 0.00022, fogK: 0.022, udaraArah: 1 });
  atur(udara);
  // mesh dan penyangga instance. Potongan siap pakai supaya unggahan per bingkai tidak membuat benda baru
  const MAKS = 2048,
    MAKSB = 192,
    jala = (nama, n, bhn, pos, idx) => {
      const m = new B.Mesh(nama, scene),
        v = new B.VertexData();
      v.positions = pos;
      v.indices = idx;
      v.applyToMesh(m, false);
      m.material = bhn;
      m.alwaysSelectAsActiveMesh = true;
      m.doNotSyncBoundingInfo = true;
      m.isPickable = false;
      m.freezeWorldMatrix();
      const d = new Float32Array(n * 16),
        pb = new B.Buffer(engine, d, true, 16, false, true);
      for (let i = 0; i < 4; i++) m.setVerticesBuffer(pb.createVertexBuffer('o' + i, i * 4, 4, 16, true));
      const iris = [];
      for (let i = 64; i <= n; i += 64) iris.push(d.subarray(0, i * 16));
      m.forcedInstanceCount = 1;
      m.isVisible = false;
      return { m, d, pb, iris, n: 0, maks: n };
    };
  const pos = new Float32Array(KLP * 3),
    idx = new Uint16Array(KLP);
  for (let i = 0; i < KLP; i++) {
    pos[i * 3] = i;
    idx[i] = i;
  }
  const A = jala('orang', MAKS, bahan, pos, idx),
    Y = jala(
      'orangBayang',
      MAKSB,
      bahanB,
      new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]),
      [0, 1, 2, 0, 2, 3],
    );
  Y.m.alphaIndex = -4;
  const kirim = q => {
    const v = q.n > 0;
    if (q.m.isVisible !== v) q.m.isVisible = v;
    if (!v) return;
    q.m.forcedInstanceCount = q.n;
    q.pb.updateDirectly(q.iris[(q.n - 1) >> 6], 0);
  };

  // ---------- pelaku ----------
  let bh = bibit;
  const acak = () => {
      bh = (bh * 1664525 + 1013904223) >>> 0;
      return bh / 4294967296;
    },
    pilih = a => a[(acak() * a.length) | 0],
    antara = (a, b) => a + (b - a) * acak();
  const P = [],
    hit = {},
    SP = window.Lokasi ? Lokasi.ukuran / 2 : 480,
    UK = SP - 10,
    jarakGaris = (t, x, z) => {
      let m = 1e9;
      for (let i = 1; i < t.length; i++) {
        const a = t[i - 1],
          b = t[i],
          ux = b[0] - a[0],
          uz = b[2] - a[2],
          f = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[2]) * uz) / (ux * ux + uz * uz || 1)));
        m = Math.min(m, Math.hypot(a[0] + ux * f - x, a[2] + uz * f - z));
      }
      return m;
    };
  const RELNYA = paket.jalur.filter(j => j.jenis === 'rel').map(j => j.titik),
    TOL = paket.jalur.filter(j => j.jenis === 'tol').map(j => j.titik),
    JALAN = paket.jalur.filter(j => j.jenis === 'jalan').map(j => j.titik),
    GERB = [...paket.gerbang, paket.mulai];
  const V2 = paket.versi >= 2,
    isi = paket.isi || {},
    KH = isi.hewan ?? 1,
    KB = isi.barang ?? 1,
    kali = (n, k) => (k === 1 ? n : Math.round(n * k)); // versi 2: yang di kolong jembatan boleh ditempati, dan jumlah hewan serta barang dari paket
  const boleh = (x, z, r = 0.5, rel = 4.2, jalan = 3.6) => {
    // kosong, di luar rel, jalan mobil, dan ruang gerbang
    if (Math.abs(x) > UK || Math.abs(z) > UK) return false;
    for (const g of GERB) if (Math.hypot(g[0] - x, g[1] - z) < 6.5) return false;
    for (const t of RELNYA) if (jarakGaris(t, x, z) < rel) return false;
    for (const t of JALAN) if (jarakGaris(t, x, z) < jalan) return false;
    for (let i = 0; i < 9; i++) {
      const a = i * 0.785,
        q = i ? r : 0,
        X = x + Math.cos(a) * q,
        Z = z + Math.sin(a) * q;
      if ((V2 ? halangan(X, Z, tinggi(X, Z) + 2) : halangan(X, Z)) > tinggi(X, Z) + 0.25) return false;
    }
    return (
      Math.abs(tinggi(x + 0.8, z) - tinggi(x - 0.8, z)) < 0.75 &&
      Math.abs(tinggi(x, z + 0.8) - tinggi(x, z - 0.8)) < 0.75
    );
  };
  const lintas = (x, z, ok, min, max, coba = 12) => {
    let b = null,
      bl = min;
    const a0 = acak() * 6.28;
    for (let i = 0; i < coba; i++) {
      const a = a0 + (i * 6.2832) / coba,
        dx = Math.sin(a),
        dz = Math.cos(a);
      let l = 0;
      while (l < max && ok(x + dx * (l + 0.7), z + dz * (l + 0.7))) l += 0.7;
      if (l >= bl) {
        bl = l;
        b = [x, z, x + dx * l, z + dz * l];
        if (l >= max) break;
      }
    }
    return b;
  };
  const basah = (() => {
    const v = petak && petak._texture && petak._texture._bufferView;
    if (!v) return () => true;
    const n = Math.round(Math.sqrt(v.length / 4));
    return (x, z) =>
      v[
        (Math.min(n - 1, (((z + SP) / (2 * SP)) * n) | 0) * n +
          Math.min(n - 1, (((x + SP) / (2 * SP)) * n) | 0)) *
          4
      ] < 90;
  })();
  // satu pelaku: b = bagian bentuk, y = kapsul bayangan, s = sikap, l = lintasan [x1,z1,x2,z2] bolak balik
  const tambah = (jenis, o) => {
    const p = {
      jenis,
      x: 0,
      y: 0,
      z: 0,
      h: 0,
      u: 1,
      s: 0,
      f: acak() * 6.28,
      b: [],
      k: -1,
      bn: acak(),
      c1: pilih(BAJU),
      c2: pilih(CELANA),
      c3: pilih(HELM),
      g: 0,
      ky: 0,
      kp: 0,
      sy: 0,
      sp: 0,
      turun: 0,
      gx: 0,
      gz: 0,
      jauh: 430,
      laku: 0,
      t: 0,
      v: 0,
      ox: 0,
      oz: 0,
      vx: 0,
      vz: 0,
      l: null,
      L: 0,
      i: 0,
      ka: 0,
      r: 1.2,
      ...o,
    };
    p.b = p.b.map(n => KM.peta[n]);
    p.k = p.k < 0 || p.k == null ? -1 : p.k;
    if (p.l) {
      p.L = Math.hypot(p.l[2] - p.l[0], p.l[3] - p.l[1]);
      p.t = acak() * 2 * (p.L + 1);
    }
    p.x0 = p.x;
    p.z0 = p.z;
    p.h0 = p.h;
    if (!manusia && ORANG_SAJA(o)) return p;
    if (!p.tetapY) {
      p.y = tinggi(p.x, p.z) - p.turun;
      miring(p);
    }
    p.dn = p.y;
    P.push(p);
    hit[jenis] = (hit[jenis] || 0) + 1;
    return p;
  };
  const miring = p => {
    const e = 1;
    p.gx = Math.max(-0.6, Math.min(0.6, (tinggi(p.x + e, p.z) - tinggi(p.x - e, p.z)) / 2));
    p.gz = Math.max(-0.6, Math.min(0.6, (tinggi(p.x, p.z + e) - tinggi(p.x, p.z - e)) / 2));
  };
  const KP = KM.bayang,
    petani = o => {
      const pr = acak() < 0.45;
      return {
        b: ['tubuh', 'caping', ...(pr ? ['rok'] : [])],
        k: KP.orangCaping,
        c2: pr ? pilih(KAIN) : pilih(CELANA),
        u: antara(0.92, 1.03) * (pr ? 0.95 : 1),
        g: 2 + 8 * (acak() < 0.7 ? 0 : 1) + 64 * (4 + ((acak() * 4) | 0)),
        ...o,
        ...(o.tb ? { b: [...(o.b || ['tubuh', 'caping', ...(pr ? ['rok'] : [])]), ...o.tb] } : {}),
      };
    };
  const warga = (o = {}) => {
    const j = acak(),
      pr = j < 0.45,
      jb = pr && acak() < 0.75,
      anak = !pr && acak() < 0.15;
    const rk = pr && acak() < 0.7;
    return {
      jb,
      b: ['tubuh', jb ? 'kerudung' : acak() < 0.28 && !pr ? 'topi' : 'rambut', ...(rk ? ['rok'] : [])],
      k: KP.orang,
      c2: rk ? pilih(KAIN) : pilih(CELANA),
      c3: pilih(JILBAB),
      u: anak ? antara(0.66, 0.8) : antara(0.92, 1.06) * (pr ? 0.94 : 1),
      g:
        (pr ? 2 : acak() < 0.7 ? 0 : 2) +
        8 * (pr || acak() < 0.7 ? 3 : 0) +
        64 * (((acak() * 4) | 0) + (jb ? 16 : 0)),
      ...o,
    };
  };
  const pekerja = (o = {}) => ({
    b: ['tubuh', 'helm'],
    k: KP.orang,
    c1: pilih(
      W([
        [0.2, 0.27, 0.42],
        [0.45, 0.46, 0.46],
        [0.62, 0.6, 0.54],
        [0.18, 0.2, 0.24],
      ]),
    ),
    c2: pilih(CELANA),
    u: antara(0.95, 1.06),
    g: 2 + 8 * 3 + 64 * (8 + (acak() < 0.8 ? 0 : 0)),
    ...o,
  });
  const hadap = (x, z, X, Z) => Math.atan2(X - x, Z - z),
    mu = paket.mulai,
    tg = paket.gerbang.reduce((s, g) => [s[0] + g[0] / 10, s[1] + g[1] / 10], [0, 0]);
  const cari = (n, titik, f, coba = 60) => {
      let ada = 0;
      for (let i = 0; i < n; i++)
        for (let k = 0; k < coba; k++) {
          const [x, z] = titik(i, k);
          if (f(x, z, i)) {
            ada++;
            break;
          }
        }
      return ada;
    },
    sekitar = (x, z, a, b) => {
      const r = Math.sqrt(antara(a * a, b * b)),
        w = acak() * 6.2832;
      return [x + Math.sin(w) * r, z + Math.cos(w) * r];
    };
  const sawah = (x, z) => kelas(x, z) === 1,
    pem = (x, z) => kelas(x, z) === 2;

  // 1. petani menanam: barisan 3 sampai 6 orang berdampingan di petak basah, mundur pelan
  const pusatTanam = [],
    jauhLain = (x, z, L, d) => L.every(q => Math.hypot(q[0] - x, q[1] - z) > d);
  cari(
    13,
    i => (i < 8 ? sekitar(mu[0], mu[1] * 0.9 + tg[1] * 0.1, 14, 84) : sekitar(tg[0], tg[1], 40, 240)),
    (x, z) => {
      if (!sawah(x, z) || !basah(x, z) || !jauhLain(x, z, pusatTanam, 26)) return false;
      const a = acak() * 6.28,
        n = 3 + ((acak() * 4) | 0),
        T = [];
      for (let j = 0; j < n + 2 && T.length < n; j++) {
        const d = (j - n / 2) * antara(1.0, 1.35),
          e = antara(-0.35, 0.35),
          X = x + Math.cos(a) * d + Math.sin(a) * e,
          Z = z - Math.sin(a) * d + Math.cos(a) * e;
        if (sawah(X, Z) && boleh(X, Z, 0.4)) T.push([X, Z]);
      }
      if (T.length < 3) return false;
      pusatTanam.push([x, z]);
      T.forEach(([X, Z], j) =>
        tambah(
          'petani',
          petani({
            x: X,
            z: Z,
            h: a + antara(-0.22, 0.22),
            s: j === n - 1 && acak() < 0.5 ? 0 : 2,
            turun: 0.1,
            tb: j === n - 1 ? [] : ['bibit'],
            laku: 1,
          }),
        ),
      );
      return true;
    },
    160,
  );
  // 2. pencangkul di pematang dan sawah
  cari(
    10,
    i => (i < 6 ? sekitar(mu[0], mu[1] * 0.9 + tg[1] * 0.1, 10, 80) : sekitar(tg[0], tg[1], 30, 230)),
    (x, z) => {
      if ((!pem(x, z) && !sawah(x, z)) || !boleh(x, z) || !jauhLain(x, z, pusatTanam, 8)) return false;
      pusatTanam.push([x, z]);
      tambah('petani', petani({ x, z, h: acak() * 6.28, s: 3, tb: ['cangkul'], turun: 0.04 }));
      return true;
    },
  );
  // 3. pejalan di pematang, separuh membawa pikulan
  const diPem = (x, z) => (pem(x, z) && boleh(x, z, 0.3)) || false;
  cari(
    16,
    i => (i < 9 ? sekitar(mu[0], mu[1] * 0.9 + tg[1] * 0.1, 8, 85) : sekitar(tg[0], tg[1], 30, 260)),
    (x, z, i) => {
      if (!diPem(x, z)) return false;
      const l = lintas(x, z, diPem, 7, 30, 24);
      if (!l) return false;
      const pk = i % 2 === 0;
      tambah(
        'petani',
        petani({
          x,
          z,
          l,
          v: pk ? 0.95 : antara(0.8, 1.15),
          s: pk ? 4 : 1,
          laku: 2,
          tb: pk ? ['pikulan'] : [],
          r: 1.6,
        }),
      );
      return true;
    },
    200,
  );
  // 4. warga di sela rumah: dekat jalur terbang lebih banyak
  const RMH = paket.bangunan
      .filter(b => b.jenis === 'rumah' || b.jenis === 'gugusRumah' || b.jenis === 'gubuk')
      .map(b => ({ ...b, d: Math.min(...GERB.map(g => Math.hypot(g[0] - b.x, g[1] - b.z))) }))
      .sort((a, b) => a.d - b.d),
    GUG = RMH.filter(b => b.jenis === 'gugusRumah'),
    RM = RMH.filter(b => b.jenis === 'rumah');
  const dRumah = i => {
    if (i % 3 !== 2 && GUG.length) {
      const g = GUG[i % GUG.length],
        u = antara(-0.62, 0.62) * g.lebar,
        v = antara(-0.8, 0.8) * g.panjang,
        c = Math.cos(g.putar),
        s = Math.sin(g.putar);
      return [g.x + u * c - v * s, g.z + u * s + v * c];
    }
    if (!RM.length) return sekitar(tg[0], tg[1], 40, 200);
    const g = RM[Math.min(RM.length - 1, (Math.pow(acak(), 1.6) * RM.length) | 0)];
    return sekitar(g.x, g.z, g.lebar * 0.5 + 0.8, g.lebar * 0.5 + 6);
  };
  const tapak = (x, z) => {
      const k = kelas(x, z);
      return k !== 1 && k !== 4 && k !== 6 && k !== 7 && k !== 8;
    },
    diTapak = (x, z) => tapak(x, z) && boleh(x, z, 0.45);
  cari(66, dRumah, (x, z, i) => {
    if (!diTapak(x, z)) return false;
    if (i % 3 === 0) {
      const l = lintas(x, z, diTapak, 6, 26);
      if (!l) return false;
      tambah('warga', warga({ x, z, l, v: antara(0.85, 1.35), s: 1, laku: 2 }));
      return true;
    }
    const n = acak() < 0.45 ? 1 : 2 + ((acak() * 2) | 0);
    for (let j = 0; j < n; j++) {
      const a = (j * 6.28) / n + acak(),
        r = n > 1 ? 0.62 : 0,
        X = x + Math.sin(a) * r,
        Z = z + Math.cos(a) * r;
      if (boleh(X, Z, 0.35))
        tambah(
          'warga',
          warga({
            x: X,
            z: Z,
            h: n > 1 ? a + Math.PI + antara(-0.3, 0.3) : acak() * 6.28,
            s: acak() < 0.14 ? 6 : 0,
          }),
        );
    }
    return true;
  });
  // 5. pekerja pabrik: helm dan rompi, berdua bertiga di halaman, sebagian berjalan
  for (const b of paket.bangunan.filter(b => b.jenis === 'pabrik')) {
    const yard = (x, z) => {
        const k = kelas(x, z);
        return (
          k !== 1 && k !== 7 && k !== 4 && k !== 6 && Math.abs(tinggi(x, z) - b.y) < 0.5 && boleh(x, z, 0.55)
        );
      },
      kend = (x, z) => {
        for (let a = 0; a < 6.2; a += 0.8) {
          const h = halangan(x + Math.sin(a) * 1.7, z + Math.cos(a) * 1.7) - b.y;
          if (h > 1.2 && h < 6) return true;
        }
        return false;
      };
    cari(
      38,
      i => [
        b.x + antara(-0.1, 0.95) * b.lebar,
        b.z +
          (i % 5 < 2 ? antara(-0.02, 0.13) : i % 5 < 4 ? antara(-0.55, 0.1) : antara(-1, 0.1)) * b.panjang,
      ],
      (x, z, i) => {
        if (!yard(x, z) || (i % 3 && i % 5 < 4 && !kend(x, z))) return false;
        if (i % 3 === 0) {
          const l = lintas(x, z, yard, 6, 30);
          if (!l) return false;
          tambah('pekerja', pekerja({ x, z, l, v: antara(1, 1.4), s: 1, laku: 2 }));
          return true;
        }
        const n = 1 + ((acak() * 2.6) | 0);
        for (let j = 0; j < n; j++) {
          const a = (j * 6.28) / n + acak(),
            r = n > 1 ? 0.7 : 0;
          if (yard(x + Math.sin(a) * r, z + Math.cos(a) * r))
            tambah(
              'pekerja',
              pekerja({ x: x + Math.sin(a) * r, z: z + Math.cos(a) * r, h: a + Math.PI, s: 0 }),
            );
        }
        return true;
      },
      90,
    );
  }
  // 6. penonton kereta di tepi rel, menghadap rel, sebagian merekam dengan HP
  const tepi = [];
  for (const t of RELNYA.slice(0, 1))
    for (let i = 1; i < t.length; i++) {
      const a = t[i - 1],
        c = t[i],
        l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1;
      if (Math.max(Math.abs(a[0]), Math.abs(a[2])) < 400)
        tepi.push([
          a[0],
          a[2],
          (c[2] - a[2]) / l,
          -(c[0] - a[0]) / l,
          Math.min(...GERB.map(g => Math.hypot(g[0] - a[0], g[1] - a[2]))),
          a[1],
        ]);
    }
  tepi.sort((a, b) => a[4] - b[4]);
  const grupRel = [];
  if (tepi.length)
    cari(
      4,
      () => {
        const t = tepi[(acak() * Math.min(60, tepi.length)) | 0],
          s = acak() < 0.5 ? -1 : 1,
          d = antara(5.2, 8.5);
        return [t[0] + t[2] * s * d, t[1] + t[3] * s * d];
      },
      (x, z) => {
        if (kelas(x, z) === 1 || kelas(x, z) === 4 || !boleh(x, z, 0.6, 4.8) || !jauhLain(x, z, grupRel, 55))
          return false;
        let bx = 0,
          bz = 0,
          by = 0,
          m = 1e9;
        for (const t of tepi) {
          const d = Math.hypot(t[0] - x, t[1] - z);
          if (d < m) {
            m = d;
            bx = t[0];
            bz = t[1];
            by = t[5];
          }
        }
        if (tinggi(x, z) < by - 1.7) return false;
        const a = hadap(x, z, bx, bz);
        grupRel.push([x, z]);
        for (let j = 0; j < 5; j++) {
          const X = x + Math.cos(a) * (j - 2) * 0.85 + antara(-0.15, 0.15),
            Z = z - Math.sin(a) * (j - 2) * 0.85 + antara(-0.2, 0.2);
          if (!boleh(X, Z, 0.4, 4.4)) continue;
          const w = warga({
            x: X,
            z: Z,
            h: hadap(X, Z, bx, bz) + antara(-0.25, 0.25),
            s: j === 1 ? 9 : j === 3 ? 6 : 0,
            u: j === 2 || j === 4 ? antara(0.62, 0.78) : antara(0.94, 1.05),
          });
          if (j === 1) w.b = [...w.b, 'hp'];
          if (j === 4) w.s = 11;
          tambah('penonton', w);
        }
        return true;
      },
      300,
    );
  // 7. anak bermain layang-layang di padang terbuka
  const padang = (x, z) => {
      const k = kelas(x, z);
      return k === 3 || k === 2 || k === 0;
    },
    lapang = [],
    LY = [];
  cari(
    3,
    i =>
      i
        ? sekitar(tg[0], tg[1], 30, 230)
        : sekitar(mu[0] * 0.7 + tg[0] * 0.3, mu[1] * 0.7 + tg[1] * 0.3, 15, 85),
    (x, z) => {
      if (!padang(x, z) || !boleh(x, z, 1.5, 9, 9) || !jauhLain(x, z, lapang, 60)) return false;
      for (let i = 0; i < 12; i++) {
        const a = i * 0.5236;
        for (const r of [4, 9]) {
          const X = x + Math.sin(a) * r,
            Z = z + Math.cos(a) * r;
          if (halangan(X, Z) > tinggi(X, Z) + 1.5) return false;
        }
      }
      for (const t of TOL) if (jarakGaris(t, x, z) < 45) return false;
      lapang.push([x, z]);
      const a = 2.2 + antara(-0.4, 0.4),
        d = antara(30, 46),
        t = antara(26, 40);
      const anak = tambah(
        'anak',
        warga({
          x,
          z,
          h: a,
          s: 7,
          u: antara(0.7, 0.82),
          b: ['tubuh', 'rambut'],
          g: 0 + 8 * 0 + 64 * 1,
          kp: 0.5,
          atas: 1,
        }),
      );
      LY.push([anak, x + Math.sin(a) * d, tinggi(x, z) + t, z + Math.cos(a) * d]);
      for (let j = 0; j < 3; j++) {
        const [X, Z] = sekitar(x, z, 1.4, 5);
        if (!boleh(X, Z, 0.4)) continue;
        const l = j ? lintas(X, Z, (q, w) => padang(q, w) && boleh(q, w, 0.4), 5, 11) : null;
        tambah(
          'anak',
          warga({
            x: X,
            z: Z,
            h: a,
            s: l ? 10 : 0,
            l,
            v: 2.5,
            laku: l ? 2 : 0,
            u: antara(0.62, 0.8),
            b: ['tubuh', j === 1 ? 'topi' : 'rambut'],
            g: 0 + 64 * ((acak() * 3) | 0),
            kp: l ? 0 : 0.4,
            atas: l ? 0 : 1,
          }),
        );
      }
      return true;
    },
    500,
  );
  const WL = [
    [
      [0.86, 0.12, 0.1],
      [0.96, 0.82, 0.16],
    ],
    [
      [0.1, 0.34, 0.72],
      [0.95, 0.95, 0.93],
    ],
    [
      [0.12, 0.55, 0.3],
      [0.95, 0.5, 0.1],
    ],
  ].map(w => w.map(c => bungkus(...c)));
  LY.forEach(([a, x, y, z], i) => {
    const q = tambah('layang', {
      x,
      z,
      b: ['layang'],
      u: 1.6,
      s: 50,
      laku: 5,
      h: hadap(x, z, a.x, a.z),
      c1: WL[i % 3][0],
      c2: WL[i % 3][1],
      c3: WL[i % 3][i & 1],
      jauh: 420,
      r: 3,
    });
    q.y = q.dn = y;
    q.y0 = y;
    const n = tambah('benang', { x: a.x, z: a.z, b: ['benang'], s: 51, laku: 6, jauh: 135, r: 45 });
    n.anak = a;
    n.ly = q;
  });
  // 8. motor dan sepeda di jalan (kiri jalan), dan yang parkir di dekat rumah
  const JL = (V2 ? paket.jalur.filter(j => j.jenis === 'jalan' && !j.pakaiY).map(j => j.titik) : JALAN)
    .map(t => {
      const s = [0];
      for (let i = 1; i < t.length; i++)
        s.push(s[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][2] - t[i - 1][2]));
      return { t, s, L: s[s.length - 1] };
    })
    .filter(j => j.L > 60);
  const naik = (p, sepeda, sejalan) => {
    const w = sepeda ? warga({ s: 8 }) : warga({ s: 5 });
    w.b = sepeda ? ['tubuh', acak() < 0.5 ? 'topi' : 'caping'] : ['tubuh', 'helmMotor'];
    if (sepeda && w.b[1] === 'caping') w.k = KP.orangCaping;
    const q = tambah('pengendara', { ...w, x: p.x, z: p.z, h: p.h, u: 1, g: 2 + 24, laku: 7 });
    q.ikut = p;
    q.dz = sepeda ? -0.1 : -0.27;
    q.dy = sepeda ? 0.06 : -0.02;
    return q;
  };
  for (const J of JL)
    for (let i = 0; i < 16; i++) {
      const sp = i % 4 === 3,
        p = tambah(sp ? 'sepeda' : 'motor', {
          x: 0,
          z: 0,
          b: [sp ? 'sepeda' : 'motor'],
          k: KP[sp ? 'sepeda' : 'motor'],
          c1: pilih(CAT),
          s: 40,
          laku: 3,
          turun: -0.015,
          v: sp ? antara(3.2, 4.2) : antara(7, 10.5),
          jr: sp ? 0.33 : 0.285,
          r: 2,
        });
      p.J = J;
      p.arah = i & 1 ? 1 : -1;
      p.t = ((i + acak() * 0.7) / 16) * J.L;
      p.sisi = antara(2.0, 2.5);
      naik(p, sp);
    }
  cari(
    12,
    i => dRumah(i),
    (x, z) => {
      if (!diTapak(x, z) || !boleh(x, z, 1.1)) return false;
      tambah('motor', {
        x,
        z,
        h: acak() * 6.28,
        b: [acak() < 0.8 ? 'motor' : 'sepeda'],
        k: KP.motor,
        c1: pilih(CAT),
        s: 40,
      });
      return true;
    },
  );
  // 9. pejalan di bahu jalan
  for (const J of JL)
    for (let i = 0; i < 12; i++) {
      const t = antara(0.05, 0.95) * J.L;
      let k = 1;
      while (k < J.s.length - 1 && J.s[k] < t) k++;
      const a = J.t[k - 1],
        c = J.t[k],
        l = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1,
        sd = i & 1 ? 1 : -1,
        nx = ((c[2] - a[2]) / l) * sd,
        nz = (-(c[0] - a[0]) / l) * sd,
        x = a[0] + nx * 4.4,
        z = a[2] + nz * 4.4,
        X = c[0] + nx * 4.4,
        Z = c[2] + nz * 4.4;
      if (l < 5 || !boleh(x, z, 0.4, 4, 3.7) || !boleh(X, Z, 0.4, 4, 3.7)) continue;
      tambah('warga', warga({ x, z, l: [x, z, X, Z], v: antara(1, 1.4), s: 1, laku: 2 }));
    }
  // 10. kerbau, kambing, ayam, bebek, kuntul
  const BULU = W([
      [0.33, 0.31, 0.3],
      [0.38, 0.35, 0.335],
      [0.45, 0.385, 0.35],
    ]),
    KB2 = W([
      [0.83, 0.79, 0.71],
      [0.5, 0.37, 0.25],
      [0.3, 0.25, 0.21],
      [0.7, 0.55, 0.38],
    ]);
  cari(
    kali(7, KH),
    i =>
      i < 3
        ? sekitar(mu[0] * 0.5 + tg[0] * 0.5, mu[1] * 0.5 + tg[1] * 0.5, 25, 90)
        : sekitar(tg[0], tg[1], 40, 240),
    (x, z) => {
      const k = kelas(x, z);
      if ((k !== 3 && k !== 2 && !(k === 1 && basah(x, z))) || !boleh(x, z, 1.6, 7, 6)) return false;
      tambah('kerbau', {
        x,
        z,
        h: acak() * 6.28,
        b: ['kerbau'],
        k: KP.kerbau,
        c1: pilih(BULU),
        u: antara(0.92, 1.05),
        s: 30,
        kp0: 1.0,
        sy: 1.0,
        g: 8 * 1,
        r: 2.4,
        hewan: 1,
        turun: k === 1 ? 0.12 : 0,
      });
      return true;
    },
    200,
  );
  cari(
    kali(6, KH),
    () => {
      const t = tepi.length ? tepi[(acak() * Math.min(70, tepi.length)) | 0] : [tg[0], tg[1], 1, 0],
        s = acak() < 0.5 ? -1 : 1,
        d = antara(7, 16);
      return [t[0] + t[2] * s * d, t[1] + t[3] * s * d];
    },
    (x, z) => {
      if (!padang(x, z) || !boleh(x, z, 0.8, 6, 6)) return false;
      for (let j = 0; j < 4; j++) {
        const [X, Z] = sekitar(x, z, 0.8, 4.5);
        if (padang(X, Z) && boleh(X, Z, 0.6, 5, 5))
          tambah('kambing', {
            x: X,
            z: Z,
            h: acak() * 6.28,
            b: ['kambing'],
            k: KP.kambing,
            c1: pilih(KB2),
            u: antara(0.72, 1.05),
            s: 30,
            sy: 1.0,
            g: ((acak() * 4) | 0) + 64 * (acak() < 0.5 ? 1 : 0),
            hewan: 1,
            laku: 4,
            lari: 7,
            vm: 4,
          });
      }
      return true;
    },
    200,
  );
  cari(kali(9, KH), dRumah, (x, z) => {
    if (!diTapak(x, z)) return false;
    for (let j = 0; j < 6; j++) {
      const [X, Z] = sekitar(x, z, 0.3, 3);
      if (diTapak(X, Z))
        tambah('ayam', {
          x: X,
          z: Z,
          h: acak() * 6.28,
          b: ['ayam'],
          k: KP.ayam,
          c1: pilih(
            W([
              [0.5, 0.26, 0.12],
              [0.8, 0.74, 0.62],
              [0.22, 0.17, 0.14],
              [0.62, 0.4, 0.18],
            ]),
          ),
          u: antara(0.85, 1.15),
          s: 20,
          sy: 1,
          laku: 4,
          lari: 9,
          vm: 3.4,
          jauh: 130,
          hewan: 1,
          ung: 1,
          r: 0.5,
        });
    }
    return true;
  });
  cari(
    kali(3, KH),
    i =>
      i < 2
        ? sekitar(mu[0] * 0.7 + tg[0] * 0.3, mu[1] * 0.75 + tg[1] * 0.25, 12, 60)
        : sekitar(tg[0], tg[1], 30, 200),
    (x, z) => {
      if (!sawah(x, z) || !basah(x, z) || !jauhLain(x, z, pusatTanam, 12)) return false;
      const l = lintas(x, z, (q, w) => sawah(q, w) && boleh(q, w, 0.4), 12, 26, 16);
      if (!l) return false;
      pusatTanam.push([x, z]);
      for (let j = 0; j < 14; j++) {
        const p = tambah('bebek', {
          x,
          z,
          l,
          b: ['bebek'],
          k: KP.bebek,
          c1: pilih(
            W([
              [0.72, 0.6, 0.46],
              [0.62, 0.48, 0.34],
              [0.86, 0.83, 0.76],
              [0.5, 0.38, 0.28],
            ]),
          ),
          u: antara(0.92, 1.12),
          s: 21,
          v: 0.42,
          laku: 8,
          lari: 11,
          vm: 2.6,
          jauh: 190,
          turun: 0.035,
          ung: 1,
          r: 0.5,
        });
        p.t = j * 0.46 + acak() * 0.12;
        p.sisi = antara(-0.16, 0.16) + ((j % 3) - 1) * 0.1;
        p.t0 = p.t;
      }
      return true;
    },
    260,
  );
  const kuntul = [];
  cari(
    kali(7, paket.kuntul === 0 ? 0 : KH),
    i =>
      i < 4
        ? sekitar(mu[0] * 0.7 + tg[0] * 0.3, mu[1] * 0.72 + tg[1] * 0.28, 18, 75)
        : sekitar(tg[0], tg[1], 40, 230),
    (x, z) => {
      if (!sawah(x, z) || !basah(x, z)) return false;
      for (let j = 0; j < 4; j++) {
        const [X, Z] = sekitar(x, z, 0.8, 9);
        if (sawah(X, Z) && boleh(X, Z, 0.3, 6, 8))
          kuntul.push(
            tambah('kuntul', {
              x: X,
              z: Z,
              h: acak() * 6.28,
              b: ['kuntul'],
              k: KP.kuntul,
              c1: bungkus(0.83, 0.83, 0.8),
              u: antara(0.92, 1.08),
              s: 20,
              sy: 0.75,
              laku: 9,
              turun: 0.06,
              jauh: 330,
              ung: 1,
              r: 1,
            }),
          );
      }
      return true;
    },
    200,
  );
  // 11. benda garapan
  const diSwh = (x, z) => (sawah(x, z) || pem(x, z)) && boleh(x, z, 0.4),
    dekatMulai = i =>
      i % 5 < 3 ? sekitar(mu[0], mu[1] * 0.9 + tg[1] * 0.1, 9, 92) : sekitar(tg[0], tg[1], 30, 250),
    bd = [];
  const taruh = (n, nama, f, o, d = 11) =>
    cari(
      kali(n, KB),
      dekatMulai,
      (x, z) => {
        if (!f(x, z) || !boleh(x, z, 0.5) || !jauhLain(x, z, bd, d) || !jauhLain(x, z, pusatTanam, 4))
          return false;
        bd.push([x, z]);
        tambah('benda', {
          x,
          z,
          h: acak() * 6.28,
          b: [nama],
          k: KP[nama] == null ? -1 : KP[nama],
          s: 40,
          u: antara(0.92, 1.08),
          jauh: 380,
          turun: 0.02,
          ...(o ? o() : {}),
        });
        return true;
      },
      160,
    );
  taruh(9, 'orangan', diSwh, () => ({ c1: pilih(BAJU) }));
  taruh(
    14,
    'panji',
    diSwh,
    () => ({
      c1: pilih(
        W([
          [0.9, 0.91, 0.92],
          [0.82, 0.18, 0.14],
          [0.2, 0.42, 0.74],
          [0.92, 0.8, 0.22],
        ]),
      ),
      h: antara(-0.6, 0.6),
    }),
    7,
  );
  taruh(
    12,
    'jerami',
    (x, z) => pem(x, z) || kelas(x, z) === 3,
    () => ({ u: antara(0.7, 1.15) }),
  );
  taruh(9, 'karung', (x, z) => pem(x, z) || kelas(x, z) === 3, null, 8);
  cari(
    kali(9, KB),
    dekatMulai,
    (x, z) => {
      const h = acak() * 3.14,
        a = Math.cos(h),
        c = -Math.sin(h);
      let y0 = 1e9,
        y1 = -1e9;
      for (const d of [-6, -3, 0, 3, 6]) {
        const X = x + a * d,
          Z = z + c * d;
        if (!diSwh(X, Z)) return false;
        const y = tinggi(X, Z);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
      if (y1 - y0 > 0.22 || !jauhLain(x, z, bd, 13)) return false;
      bd.push([x, z]);
      tambah('benda', { x, z, h, b: ['bendera'], k: KP.bendera, s: 40, jauh: 300, r: 7 });
      return true;
    },
    400,
  );
  cari(
    kali(3, KB),
    i =>
      i < 2
        ? sekitar(mu[0] * 0.65 + tg[0] * 0.35, mu[1] * 0.65 + tg[1] * 0.35, 15, 70)
        : sekitar(tg[0], tg[1], 40, 200),
    (x, z) => {
      if (!sawah(x, z) || !jauhLain(x, z, pusatTanam, 14)) return false;
      const l = lintas(x, z, (q, w) => sawah(q, w) && boleh(q, w, 1), 11, 24, 16);
      if (!l) return false;
      pusatTanam.push([x, z]);
      const p = tambah('traktor', {
        x,
        z,
        l,
        b: ['traktor'],
        k: KP.traktor,
        c1: pilih(
          W([
            [0.7, 0.12, 0.08],
            [0.1, 0.32, 0.24],
            [0.8, 0.4, 0.06],
          ]),
        ),
        s: 40,
        v: 0.62,
        laku: 2,
        jr: 0.36,
        turun: 0.1,
        r: 2.2,
      });
      const q = tambah('petani', petani({ x, z, s: 12, laku: 7, turun: 0.08 }));
      q.ikut = p;
      q.dz = -2.02;
      q.dy = 0;
      return true;
    },
    260,
  );
  // 12. duduk di bangku dekat gubuk
  for (const b of RMH.filter(b => b.jenis === 'gubuk').slice(0, kali(7, KB))) {
    const [x, z] = sekitar(b.x, b.z, b.lebar * 0.5 + 1.1, b.lebar * 0.5 + 2.2);
    if (!boleh(x, z, 0.7)) continue;
    const h = acak() * 6.28;
    tambah('benda', { x, z, h, b: ['tenggeran'], k: KP.tenggeran, s: 40 });
    for (const d of [-0.42, 0.38])
      tambah(
        'petani',
        petani({ x: x + Math.cos(h) * d, z: z - Math.sin(h) * d, h: h + antara(-0.2, 0.2), s: 13, tb: [] }),
      );
  }

  // ---------- tiap bingkai ----------
  let mt = mutu,
    JD = 16,
    JS = 42,
    JT = 110,
    terpakai = 0;
  const aturMutu = m => {
    mt = m;
    JD = 6 + 9 * m;
    JS = 18 + 24 * m;
    JT = 50 + 60 * m;
  };
  aturMutu(mutu);
  const sudut = a => {
      a %= 6.283185307;
      return a > 3.14159265 ? a - 6.283185307 : a < -3.14159265 ? a + 6.283185307 : a;
    },
    TT = new Float64Array(4);
  const diJalan = (J, s, i) => {
    const t = J.s;
    while (i < t.length - 2 && t[i + 1] < s) i++;
    while (i > 0 && t[i] > s) i--;
    const a = J.t[i],
      c = J.t[i + 1],
      f = (s - t[i]) / (t[i + 1] - t[i] || 1);
    TT[0] = a[0] + (c[0] - a[0]) * f;
    TT[1] = a[2] + (c[2] - a[2]) * f;
    const n = Math.min(J.t.length - 1, i + 2),
      m = Math.max(0, i - 1),
      g = J.t[m],
      e = J.t[n],
      w = f < 0.5 ? 0.5 + f : 1.5 - f;
    let ux = c[0] - a[0],
      uz = c[2] - a[2],
      vx = f < 0.5 ? a[0] - g[0] : e[0] - c[0],
      vz = f < 0.5 ? a[2] - g[2] : e[2] - c[2];
    ux = ux * w + vx * (1 - w);
    uz = uz * w + vz * (1 - w);
    const l = Math.hypot(ux, uz) || 1;
    TT[2] = ux / l;
    TT[3] = uz / l;
    return i;
  };
  function langkah(p, dt, waktu, dx, dy, dz) {
    // p.laku: 1 diam di sawah, 2 bolak balik, 3 kendaraan di jalan, 4 menghindar, 5 layang, 6 benang, 7 menempel, 8 iringan bebek, 9 kuntul
    const k = p.laku;
    if (k === 2) {
      if (p.henti > 0) {
        p.henti -= dt;
        p.sj = 0;
        const a = sudut(p.hd - p.h);
        p.h += a * Math.min(1, dt * 3.2);
        return;
      }
      p.sj = p.s;
      p.t += p.v * dt;
      const L = p.L,
        c = 2 * L;
      if (p.t >= c) p.t -= c;
      const maju = p.t < L,
        q = maju ? p.t / L : 2 - p.t / L,
        l = p.l;
      if (maju !== p.maju) {
        const a = maju ? hadap(l[0], l[1], l[2], l[3]) : hadap(l[2], l[3], l[0], l[1]);
        p.hd = a;
        if (p.maju === undefined) p.h = a;
        else p.henti = p.jr ? 1.8 : 1.2 + p.bn * 2.5;
        p.maju = maju;
      }
      p.x = l[0] + (l[2] - l[0]) * q;
      p.z = l[1] + (l[3] - l[1]) * q;
      p.f += p.v * dt * (p.jr ? 1 / p.jr : (4.5 / p.u) * (p.s === 10 ? 0.72 : 1));
      p.h += sudut(p.hd - p.h) * Math.min(1, dt * 5);
      p.ty = 1;
    } else if (k === 3) {
      p.t += p.v * p.arah * dt;
      const J = p.J;
      if (p.t > J.L) p.t -= J.L;
      else if (p.t < 0) p.t += J.L;
      p.i = diJalan(J, p.t, p.i);
      const a = p.arah;
      p.x = TT[0] + TT[3] * a * p.sisi;
      p.z = TT[1] - TT[2] * a * p.sisi;
      const h = Math.atan2(TT[2] * a, TT[3] * a);
      p.h = p.mulai ? p.h + sudut(h - p.h) * Math.min(1, dt * 6) : h;
      p.mulai = 1;
      p.f += (p.v * dt) / p.jr;
      p.ty = 1;
    } else if (k === 4 || k === 8) {
      if (k === 8 && !(p.kabur > 0)) {
        const L = p.L;
        p.t += p.v * dt * (Math.abs(p.ox) + Math.abs(p.oz) > 0.4 ? 0 : 1);
        const c = 2 * L;
        const t = p.t % c,
          m = t < L,
          q = m ? t / L : 2 - t / L,
          l = p.l,
          ux = (l[2] - l[0]) / L,
          uz = (l[3] - l[1]) / L;
        p.x0 = l[0] + (l[2] - l[0]) * q + uz * p.sisi;
        p.z0 = l[1] + (l[3] - l[1]) * q - ux * p.sisi;
        p.hd = m ? Math.atan2(ux, uz) : Math.atan2(-ux, -uz);
        if (p.maju === undefined) {
          p.h = p.hd;
          p.maju = 1;
        }
      }
      const X = p.x0 + p.ox - dx,
        Z = p.z0 + p.oz - dz,
        d2 = X * X + Z * Z,
        R = p.lari;
      let laju = 0;
      if (d2 < R * R && dy - p.y < 7 && dt > 0) {
        const d = Math.sqrt(d2) || 0.1,
          w = p.bn * 1.4 - 0.7,
          a = (X * Math.cos(w) + Z * Math.sin(w)) / d,
          b = (Z * Math.cos(w) - X * Math.sin(w)) / d;
        p.vx += (a * p.vm - p.vx) * Math.min(1, dt * 5);
        p.vz += (b * p.vm - p.vz) * Math.min(1, dt * 5);
        p.kabur = 2.5 + p.bn * 2;
      } else if (p.kabur > 0) {
        p.kabur -= dt;
        p.vx *= Math.max(0, 1 - dt * 1.6);
        p.vz *= Math.max(0, 1 - dt * 1.6);
      } else {
        const o = Math.hypot(p.ox, p.oz),
          v = o > 0.15 ? Math.min(0.55, o) / o : 0;
        p.vx += (-p.ox * v - p.vx) * Math.min(1, dt * 2);
        p.vz += (-p.oz * v - p.vz) * Math.min(1, dt * 2);
      }
      const nx = p.ox + p.vx * dt,
        nz = p.oz + p.vz * dt,
        kl = kelas(p.x0 + nx, p.z0 + nz);
      if (Math.hypot(nx, nz) < 14 && kl !== 6 && kl !== 7 && halangan(p.x0 + nx, p.z0 + nz) < p.y + 0.4) {
        p.ox = nx;
        p.oz = nz;
      } else {
        p.vx = p.vz = 0;
      }
      laju = Math.hypot(p.vx, p.vz);
      p.x = p.x0 + p.ox;
      p.z = p.z0 + p.oz;
      const jl = k === 8 && !(p.kabur > 0) && laju < 0.1;
      if (jl) laju = p.v;
      if (laju > 0.06) {
        const a = jl ? p.hd : Math.atan2(p.vx, p.vz);
        p.h += sudut(a - p.h) * Math.min(1, dt * 7);
        p.f += (laju * dt * (p.ung ? 26 : 9)) / p.u;
        p.sj = p.ung ? 21 : 31;
        p.ty = 1;
      } else p.sj = p.ung ? 20 : 30;
    } else if (k === 5) {
      p.x = p.x0 + 3.2 * Math.sin(waktu * 0.31 + p.bn * 9) + 1.1 * Math.sin(waktu * 0.93);
      p.z = p.z0 + 2.4 * Math.sin(waktu * 0.27 + p.bn * 5);
      p.y = p.y0 + 1.6 * Math.sin(waktu * 0.41 + p.bn * 3) + 0.5 * Math.sin(waktu * 1.3);
    } else if (k === 6) {
      const a = p.anak,
        c = Math.cos(a.h),
        s = Math.sin(a.h);
      p.x = a.x + s * 0.42 * a.u;
      p.z = a.z + c * 0.42 * a.u;
      p.y = a.y + 1.25 * a.u;
    } else if (k === 7) {
      const q = p.ikut,
        s = Math.sin(q.h),
        c = Math.cos(q.h);
      p.x = q.x + s * p.dz;
      p.z = q.z + c * p.dz;
      p.h = q.h;
      p.tetapY = p.s !== 12;
      if (p.tetapY) {
        p.y = q.y + p.dy;
        p.dn = q.y;
        p.gx = q.gx;
        p.gz = q.gz;
      } else {
        p.ty = 1;
      }
      if (p.s === 8) p.f = q.f * 0.42;
      else if (p.s === 12) {
        p.sj = q.henti > 0 ? 9.6 : 12;
        p.sj = 12;
        if (!(q.henti > 0)) p.f += q.v * dt * 4.5;
      }
    } else if (k === 9) {
      if (p.terbang) {
        p.tt += dt / p.lama;
        const q = Math.min(1, p.tt),
          e = q * q * (3 - 2 * q);
        p.x = p.ax + (p.bx - p.ax) * e;
        p.z = p.az + (p.bz - p.az) * e;
        p.y = p.ay + (p.by - p.ay) * e + p.puncak * Math.sin(Math.PI * Math.pow(q, 0.7));
        p.h += sudut(hadap(p.ax, p.az, p.bx, p.bz) - p.h) * Math.min(1, dt * 5);
        p.f += dt * (q < 0.2 ? 17 : 12);
        p.s = p.sj = 22;
        if (q >= 1) {
          p.terbang = 0;
          p.s = p.sj = 20;
          p.ty = 1;
        }
      } else {
        const X = p.x - dx,
          Z = p.z - dz,
          d = Math.sqrt(X * X + Z * Z + (dy - p.y) * (dy - p.y));
        if (d < 25 - p.bn * 9 && dt > 0) {
          let bk = 0,
            bd = -1;
          for (let i = 0; i < 5; i++) {
            const q = kuntul[((p.bn * 997 + waktu * 13 + i * 31) | 0) % kuntul.length],
              e = Math.hypot(q.x0 - dx, q.z0 - dz),
              s = e > 45 && e < 190 ? 200 - e : e * 0.01;
            if (s > bd) {
              bd = s;
              bk = q;
            }
          }
          p.ax = p.x;
          p.ay = p.y + 0.4;
          p.az = p.z;
          p.bx = bk.x0 + Math.sin(p.bn * 90) * 2.6;
          p.bz = bk.z0 + Math.cos(p.bn * 90) * 2.6;
          p.by = tinggi(p.bx, p.bz) + 0.35;
          p.lama = Math.max(4, Math.hypot(p.bx - p.ax, p.bz - p.az) / 8.5);
          p.puncak = 9 + p.bn * 9;
          p.tt = 0;
          p.terbang = 1;
        }
      }
    }
    if (p.ty) {
      p.ty = 0;
      const y = tinggi(p.x, p.z) - p.turun,
        d = y - p.dn;
      p.dn = Math.abs(d) > 0.6 ? y : p.dn + d * Math.min(1, dt * (k === 3 ? 40 : 12) + 0.02);
      p.y = p.dn;
      p.im = (p.im || 0) + 1;
      if (p.im > 8) {
        p.im = 0;
        miring(p);
      }
    }
  }
  const O = {
    jumlah: P.length,
    hitung: hit,
    pelaku: P,
    mesh: [A.m, Y.m],
    bahan,
    bahanB,
    tampak: 0,
    bagian: KM.peta,
    atur,
    ikat(C) {
      C.ikat(bahan);
      C.ikat(bahanB);
    },
    mutu: aturMutu,
    segitiga: () => A.n * 64 + Y.n * 2,
    perbarui(dt, waktu, mata, drone) {
      const kam = scene.activeCamera || cam,
        V = kam.getViewMatrix().m,
        fx = -V[2],
        fy = -V[6],
        fz = -V[10],
        tf = Math.tan((kam.fov || 0.92) / 2),
        as = engine.getRenderWidth() / Math.max(1, engine.getRenderHeight()),
        ck = 1 / Math.sqrt(1 + tf * tf * (1 + as * as)),
        sk = Math.sqrt(1 - ck * ck),
        ex = mata.x,
        ey = mata.y,
        ez = mata.z,
        d = drone || mata,
        dx = d.x,
        dy = d.y,
        dz = d.z;
      dt = Math.min(dt, 0.1);
      eye.copyFromFloats(ex, ey, ez);
      jam.x = waktu % 6000;
      lihat.x = (2 * tf) / Math.max(1, engine.getRenderHeight());
      let na = 0,
        ny = 0,
        nt = 0;
      const D = A.d,
        E = Y.d,
        jj = 0.55 + 0.45 * mt;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        if (p.laku > 1 && dt >= 0) langkah(p, dt, waktu, dx, dy, dz);
        const x = p.x - ex,
          y = p.y + 0.8 - ey,
          z = p.z - ez,
          d2 = x * x + y * y + z * z,
          jm = p.jauh * jj;
        if (d2 > jm * jm) continue;
        const j = Math.sqrt(d2),
          m = x * fx + y * fy + z * fz,
          r = p.r + 4;
        if (j > r && m * ck + Math.sqrt(Math.max(0, d2 - m * m)) * -sk < -r) continue; // di luar kerucut pandang
        // kepala menoleh ke drone yang rendah dan dekat
        const s = p.sj === undefined ? p.s : p.sj;
        if (s < 20 && dt > 0) {
          const X = dx - p.x,
            Y2 = dy - p.y - 1.5 * p.u,
            Z = dz - p.z,
            q = Math.hypot(X, Z),
            dk = q < 32 && Y2 < 22 && s !== 2 && s !== 3 ? 1 : q < 12 && Y2 < 9 ? 1 : 0;
          let a = 0,
            b = p.atas ? 0.45 : 0;
          if (dk) {
            a = sudut(Math.atan2(X, Z) - p.h);
            if (Math.abs(a) > 1.9) a = 0;
            else {
              b = Math.min(0.8, Math.atan2(Y2, q));
              a = Math.max(-1.15, Math.min(1.15, a));
            }
          } else if (s < 0.5) a = 0.5 * Math.sin(waktu * 0.3 + p.bn * 60);
          const e = Math.min(1, dt * 3.5);
          p.ky += (a - p.ky) * e;
          p.sp += (b - p.sp) * e;
        }
        const pd = p.laku === 6 ? 1 : Math.min(1, (jm - j) / (jm * 0.12)),
          q =
            j < JD * (p.ung ? 0.6 : 1)
              ? 0
              : j < JS * (p.ung ? 0.5 : 1)
                ? 1
                : j < JT * (p.ung ? 0.5 : 1)
                  ? 2
                  : 3,
          bg = p.b,
          terbang = p.terbang,
          orangnya = s < 20 && p.laku !== 6;
        nt++;
        for (let g = 0; g < bg.length; g++) {
          const R = (terbang ? KM.peta.kuntulTerbang : bg[g])[q];
          for (let c = 0; c < R[1] && na < MAKS; c++) {
            const o = na++ * 16;
            D[o] = p.x;
            D[o + 1] = p.y;
            D[o + 2] = p.z;
            D[o + 3] = p.h;
            D[o + 4] = R[0] + c;
            D[o + 5] = p.u;
            D[o + 6] = p.f;
            D[o + 7] = s;
            D[o + 8] = p.ky;
            D[o + 9] = orangnya ? p.sp : p.sy;
            D[o + 10] = p.bn;
            D[o + 11] = pd;
            if (p.laku === 6) {
              const l = p.ly;
              D[o + 12] = l.x - p.x;
              D[o + 13] = l.y - p.y;
              D[o + 14] = l.z - p.z;
              D[o + 15] = 0;
            } else {
              D[o + 12] = p.c1;
              D[o + 13] = p.c2;
              D[o + 14] = p.c3;
              D[o + 15] = p.g;
            }
          }
        }
        if (p.k >= 0 && ny < MAKSB && j < 230 && !terbang) {
          const o = ny++ * 16,
            H = p.y - p.dn;
          E[o] = p.x;
          E[o + 1] = p.y + p.turun;
          E[o + 2] = p.z;
          E[o + 3] = p.h;
          E[o + 4] = p.k;
          E[o + 5] = p.u;
          E[o + 6] = p.f;
          E[o + 7] = s;
          E[o + 8] = p.ky;
          E[o + 9] = orangnya ? p.sp : p.sy;
          E[o + 10] = p.bn;
          E[o + 11] = Math.min(1, (230 - j) / 40);
          E[o + 12] = p.gx;
          E[o + 13] = p.gz;
          E[o + 14] = H;
          E[o + 15] = 1;
        }
      }
      A.n = na;
      Y.n = ny;
      O.tampak = nt;
      kirim(A);
      kirim(Y);
    },
    buang() {
      for (const q of [A, Y]) {
        q.pb.dispose();
        q.m.dispose();
      }
      bahan.dispose();
      bahanB.dispose();
      bentukT.dispose();
    },
  };
  A.m.isVisible = Y.m.isVisible = true; // dengan data kosong, supaya shader disusun selama layar muat
  return O;
}
window.Orang = { pasang, kamus };
