// Rel satu jalur: garis tengah halus (Rel.jalur), badan rel + bantalan + rel (Rel.bangun), kereta berjadwal (Rel.kereta). Satu nama global: window.Rel
// Koordinat dunia KONTRAK. Koordinat jalur: s = meter sepanjang jalur (mendatar), u = meter ke KANAN arah jalan, y lokal = 0 di kepala rel.
// Rupa: badan = satu jaring disapu sepanjang jalur (alpha di tepi supaya larut ke tanah). Rel di badan digambar rumus sebagai benda bertinggi (sudut pandang ikut dihitung),
//       jadi dari jauh sama dengan rel berbentuk. Rel, bantalan, penambat, rumput berbentuk nyata = satu jaring tetap yang digeser di shader mengikuti mata (tanpa kirim data).
import { B, dadu, SEPUR, JARAK } from './dasar.js';
import { jepit, campur, halus, SP, jalur } from './jalur.js';
import { teksturRel, hitungan } from './tekstur.js';
import { UDARA, VB, FT, FB, VD, FD } from './shader.js';
import { cariCabang, badan, jaringDekat } from './badan.js';

const daftarR = [],
  daftarK = []; // semua badan rel dan jadwal kereta yang hidup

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
          (D.jembatan[i] ? 2.6 : Math.max(D.kaki[k][i], D.kaki[k][Math.min(i + 1, S.length - 1)]) + 0.25) + l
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
  // terowongan: kendaraan yang bogi terdepannya sudah 30 m di dalam (jadi ekornya paling sedikit 12 m dari mulut) dibuang ke bawah; kereta/index.js menyembunyikan kendaraan yang salah satu boginya begitu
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
        if (X < Math.max(w, 0) + l && Y < Math.max(w, 0) + l && ((4 * f) / d) * Math.exp(-d * 0.00092) > 0.55)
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
window.Rel = { jalur, bangun, kereta, perbarui, tertutup, permukaan, SEPUR, JARAK };
