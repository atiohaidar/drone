// Tumbuhan untuk simulator drone (Babylon.js 7, klasik, satu global: window.Tanaman).
// Perlu atlas-tanaman3.webp (dan atlas-tanaman3-kecil.webp untuk tingkat ringan dan sedang) di folder yang sama. Pohonnya model 3D bercabang yang dipotret sekali oleh alat/pohon (potret.py lalu susun.py, yang juga menulis ATLAS, RUMPUN, dan POLA di bawah). Tidak ada efek samping saat dimuat.
// Semua digambar dengan thin instance: inti (bagian padat pohon jauh dan isi gelap tajuk dekat, tanpa buang piksel, digambar paling dulu), batang, daun, kartu (tumbuhan dekat), jauh (tepi pohon jauh), padi dan rumput (helai segitiga, dua cincin, hanya kipas di depan kamera), bayang.
// Di atas `kumpul` meter, 3 pohon atau lebih dalam satu kotak 22 m digambar sebagai satu gerombol.
import { JENIS, NAMA, IDX, RUPA, SEBUTAN } from './jenis.js';
import {
  S,
  BIL,
  KS,
  LB,
  NS,
  LAMA,
  LAMA_G,
  jauhVS,
  jauhFS,
  intiFS,
  kartuVS,
  kartuFS,
  daunVS,
  daunFS,
  batangVS,
  batangFS,
  bayangVS,
  bayangFS,
  padiVS,
  rumputVS,
  rumputFS,
  aturLebarAtlas,
} from './shader.js';
import { kotak, rng, pola, ARAH, padat } from './pola.js';
import { ATLAS, POLA } from './data.js';

const varian = t => (((t.acak * 613) % 1) * JENIS[t.jenis].nv) | 0;
const PADI = ['r_semai', 'r_anakan', 'r_hijau', 'r_kuning', 'r_jerami', 'r_rumput'];
const TINGGI_PADI = [0.27, 0.42, 0.54, 0.7, 0.18, 0.44],
  WARNA_PADI = [
    [0.4, 0.47, 0.25],
    [0.35, 0.435, 0.22],
    [0.34, 0.43, 0.2],
    [0.5, 0.46, 0.25],
    [0.47, 0.41, 0.27],
    [0.36, 0.4, 0.22],
  ];
const HUTAN = [
  [0, 1],
  [2, 1],
  [3, 4],
  [5, 6],
]; // gambar h_* menurut kerapatan: rapat, sedang, jarang, belukar kering
const uv = n => {
  const k = kotak(n) || kotak('a_campur1');
  return [k.x / S, k.y / S, k.w / S, k.h / S];
};
const KECIL = /^(semak|semakkering|belukar)$/;

// ---------- pabrik ----------
function buat(scene, opsi = {}) {
  const B = window.BABYLON,
    atlas = opsi.atlas,
    K = ATLAS,
    engine = scene.getEngine(),
    gl = engine._gl;
  const o = Object.assign(
    {
      dekat: [0, 0], // 0 = tidak ada pohon daun satu per satu di dekat kamera, supaya bentuknya tidak berubah
      habis: [2600, 3000],
      bayang: 200,
      maksDekat: 64,
      kumpul: 250,
      lembut: true,
      mutu: 1,
    },
    opsi,
  );
  // PUNCAK = kelipatan jarak padi dan rumput di mutu 2. Tempat untuk itu hanya disiapkan kalau tingkat Ultra dipilih sebelum memuat; kalau tidak, mutu 2 = mutu 1
  const ULTRA = !!(window.Mutu && Mutu.p && Mutu.p.jauh > 1),
    PUNCAK = ULTRA ? 1.7 : 1;
  const st = B.ShaderStore ? B.ShaderStore.ShadersStore : B.Effect.ShadersStore,
    N = RUPA.length,
    KOTAK = Object.keys(K).sort((a, b) => /^([hat]_|s_(?!alang))/.test(a) - /^([hat]_|s_(?!alang))/.test(b)),
    NK = KOTAK.length,
    NO = {},
    GER = KOTAK.filter(n => n.startsWith('h_')),
    BG = N * 3,
    BK = BG + GER.length;
  KOTAK.forEach((n, i) => (NO[n] = i));
  const src = {
    inti: [jauhVS(1), intiFS],
    jauh: [jauhVS(0), jauhFS],
    kartu: [kartuVS(BK), kartuFS],
    daun: [daunVS(BK), daunFS],
    batang: [batangVS(BK), batangFS],
    bayang: [bayangVS, bayangFS],
    padi: [padiVS(), rumputFS],
    rumput: [rumputVS(), rumputFS],
  };
  for (const k in src) {
    st['tanaman_' + k + 'VertexShader'] = src[k][0];
    st['tanaman_' + k + 'FragmentShader'] = src[k][1];
  }
  const U = [
    'viewProjection',
    'eye',
    'sunDir',
    'kabut',
    'haze',
    'fogD',
    'fogK',
    'cahaya',
    'terang',
    'kumpul',
    'jam',
    'slot',
    'fokus',
    'time',
    'angin',
    'lembut',
    'jauhBayang',
    'tajam',
    'jangkau',
    'size',
    'arah',
    'dekatPadi',
    'adaPeta',
    'tahap',
    'datar',
    'tinggi',
    'geser',
    'sela',
    'warnaPadi',
    'lapang',
    'terpaJ',
    'rapatRumput',
    'depan',
    'terpa',
    'kereta',
  ];
  const halus = gl && gl.getParameter(gl.SAMPLES) > 1,
    msaa = () => (o.lembut && halus && o.mutu >= 0.3 ? 1 : 0),
    mats = {},
    daftarMat = [];
  // tabel bentuk: tiap baris satu pandangan. 0 letak di atlas, 1 lebar, tinggi, tinggi pusat, kaki; 2 warna, ada inti; 3 pusat inti; 4.. sudut luar + sudut inti
  const bar = BK + NK,
    tab = new Float32Array(LB * bar * 4),
    kisi = (b, k, v) => tab.set(v, (b * LB + k) * 4),
    baris = (b, nm, w, h, y0, warna, kaki = 0) => {
      const k = K[nm],
        L =
          k.luar ||
          [...Array(KS)].flatMap((_, i) => {
            const a = (i / KS) * 6.2832,
              c = Math.cos(a),
              s = Math.sin(a),
              q = Math.min(1 / Math.max(Math.abs(c), Math.abs(s)), 1.3);
            return [0.5 + c * q * 0.5, 0.5 + s * q * 0.5];
          }),
        I = k.inti,
        pu = k.pusat || [0.5, 0.5],
        ada = I && I.some((v, i) => Math.abs(v - pu[i & 1]) > 0.02) ? 1 : 0;
      kisi(b, 0, uv(nm));
      kisi(b, 1, [w, h, y0, kaki]);
      kisi(b, 2, [...warna, ada]);
      kisi(b, 3, [...pu, 0, 0]);
      for (let i = 0; i < KS; i++)
        kisi(b, 4 + i, [L[i * 2], L[i * 2 + 1], ...(ada ? [I[i * 2], I[i * 2 + 1]] : pu)]);
    };
  for (const n of NAMA) {
    const J = JENIS[n],
      k = (J.k || 1) * (KECIL.test(n) ? 1.22 : 1),
      L = RUPA.filter(r => r.jenis === n),
      w = J.w || [1, 1, 1];
    J.H = J.rupa ? K[J.sel[0]].m[2] * k : (J.l[0] * K[J.sel[0]].h) / K[J.sel[0]].w;
    J.rata = [0, 1, 2].map(
      c => (L.reduce((a, r) => a + K[r.sel[0]].rgb[c] + K[r.sel[1]].rgb[c], 0) / L.length / 2) * w[c],
    );
  }
  RUPA.forEach(({ jenis, r, sel, l }, id) => {
    const J = JENIS[jenis],
      k = J.k || 1;
    sel.forEach((nm, i) => {
      const q = K[nm],
        h = (l[i] * q.h) / q.w;
      baris(
        id * 3 + i,
        nm,
        l[i],
        h,
        r ? q.m[1] * k : h * 0.5 - (i ? 0.1 : 0.12),
        r
          ? J.rata.map((e, c) => Math.min(1.7, Math.max(0.6, e / q.rgb[c])) ** 0.85)
          : i === 2
            ? [1, 1, 1]
            : J.w || [1, 1, 1],
        i === 0 && !J.utuh ? q.kaki || 0 : 0,
      );
      tab[((id * 3 + i) * LB + (i ? 1 : 3)) * 4 + (i ? 3 : 2)] = -(q.kx || 0) * l[i];
    }); // gambar jauh digeser supaya batangnya tepat di kaki pohon, sama dengan versi dekatnya
    // isi tajuk pohon 3D (lihat jauhVS INTI): pusat x y z, setengah lebar, setengah tinggi, dari letak gugus daunnya
    const Q = POLA[r];
    if (Q) {
      const [x, y, z, a, b] = Q.i,
        T = (q, c, v) => {
          tab[((id * 3 + q) * LB + 3) * 4 + c] = v * k;
        };
      T(1, 2, y);
      T(1, 3, a);
      T(2, 2, b);
      T(2, 3, x);
      T(0, 3, z);
    }
  });
  GER.forEach((n, i) => baris(BG + i, n, 32, 18, 8.2, [1, 1, 1]));
  KOTAK.forEach((n, i) => baris(BK + i, n, 1, 1, 0, [1, 1, 1]));
  const tabel = new B.RawTexture(tab, LB, bar, 5, scene, false, false, 1, 1);
  tabel.wrapU = tabel.wrapV = 0;
  // data 128 pohon 3D untuk shader, dibaca ulang tiap bingkai dari larik yang sama
  const dataSlot = new Array(NS * 4).fill(0);
  dataSlot.forEach((_, i) => {
    if (i % 4 > 1) dataSlot[i] = 1;
  });
  for (const k in src) {
    const m = (mats[k] = new B.ShaderMaterial('tanaman-' + k, scene, 'tanaman_' + k, {
      attributes: ['position'],
      uniforms: U,
      samplers:
        k === 'rumput'
          ? ['hT', 'tanahT', 'kelasA', 'kelasB', 'warnaT', 'larangT']
          : ['atlas', 'tabel', 'hT', 'petakT', ...(k === 'padi' ? ['larangT'] : [])],
      needAlphaBlending: k === 'bayang',
    }));
    daftarMat.push(m);
    m.backFaceCulling = false;
    if (k === 'rumput') {
    } else if (k !== 'bayang') m.setTexture('atlas', atlas);
    else {
      m.alphaMode = 2;
      m.disableDepthWrite = true;
    }
    if (k !== 'bayang' && k !== 'padi' && k !== 'rumput') m.setTexture('tabel', tabel);
    m.setFloat('jauhBayang', o.bayang);
    m.setFloat('kumpul', o.kumpul);
    m.setFloat('jam', 10);
    if (/kartu|daun|batang/.test(k)) m.setArray4('slot', dataSlot);
  }
  mats.padi.setFloats('tinggi', TINGGI_PADI);
  mats.padi.setArray3(
    'warnaPadi',
    WARNA_PADI.flatMap((w, i) => {
      if (i === 3 || i === 4) return w;
      const l = 0.3 * w[0] + 0.6 * w[1] + 0.1 * w[2],
        h = [0.8 * l, 1.2 * l, 0.44 * l];
      return w.map((v, k) => v * 0.4 + h[k] * 0.6);
    }),
  );
  const atur = p => {
    for (const m of daftarMat)
      for (const n in p) {
        const v = p[n];
        if (v == null || n === 'dekat' || n === 'kumpul' || n === 'habis') continue;
        if (typeof v === 'number') m.setFloat(n, v);
        else if (v.length === 2) m.setVector2(n, new B.Vector2(...v));
        else m.setVector3(n, Array.isArray(v) ? new B.Vector3(...v) : v);
      }
    if (p.sunDir) o.sunDir = Array.isArray(p.sunDir) ? p.sunDir : [p.sunDir.x, p.sunDir.y, p.sunDir.z];
    for (const n of ['dekat', 'kumpul', 'habis']) if (p[n] != null) o[n] = p[n];
    mutu(o.mutu);
  };
  let lx = 1e9,
    ly = 0,
    lz = 0,
    lf = 9,
    lp = 9,
    nx = 1e9,
    nz = 1e9,
    ny = 0,
    hx = 0,
    hy = 0,
    hz = 0;

  const lembar = (nm, pos, idx, m) => {
      const q = new B.Mesh('tanaman-' + nm, scene),
        d = new B.VertexData();
      d.positions = pos;
      d.indices = idx;
      d.applyToMesh(q);
      q.material = m;
      q.alwaysSelectAsActiveMesh = true;
      q.isPickable = false;
      q.doNotSyncBoundingInfo = true;
      q.setEnabled(false);
      return q;
    },
    M = {};
  // yang padat dan yang dekat digambar sebelum tanah: tanah di baliknya tidak perlu dihitung. Tepi pohon jauh dan padi tetap sesudah tanah.
  const dulukan = () => {
    if (o.dulu === false) return;
    const s = scene.meshes,
      a = [M.inti, M.batang, M.daun, M.kartu, M.padi, M.padiJauh, M.rumput, M.rumputJauh].filter(Boolean);
    for (let i = s.length - 1; i >= 0; i--) if (a.includes(s[i])) s.splice(i, 1);
    s.unshift(...a);
  };
  {
    const p = [],
      a = [],
      b = [];
    for (const l of [0, 1]) for (let i = 0; i < KS; i++) p.push(i, l, 0);
    p.push(0, 2, 0);
    for (let i = 0; i < KS; i++) {
      const j = (i + 1) % KS;
      a.push(i, j, KS + j, i, KS + j, KS + i);
      b.push(KS * 2, KS + i, KS + j);
    }
    M.inti = lembar('inti', p, b, mats.inti);
    M.jauh = lembar('jauh', p, a, mats.jauh);
    const f = [];
    for (let i = 1; i < KS - 1; i++) f.push(0, i, i + 1);
    M.kartu = lembar('kartu', p.slice(0, KS * 3), f, mats.kartu);
  }
  {
    const p = [],
      i = [],
      n = 8;
    for (let j = 0; j < n; j++)
      p.push(Math.cos((j * 6.2832) / n) * 1.04, Math.sin((j * 6.2832) / n) * 1.04, (j * 6.2832) / n);
    for (let j = 1; j < n - 1; j++) i.push(0, j, j + 1);
    M.bayang = lembar('bayang', p, i, mats.bayang);
  }
  {
    const p = [],
      i = [],
      n = 9;
    for (let j = 0; j <= n; j++) for (const x of [-1, 0, 1]) p.push(x, j / n, 0);
    for (let j = 0; j < n; j++)
      for (const e of [0, 1]) {
        const a = j * 3 + e;
        i.push(a, a + 1, a + 4, a, a + 4, a + 3);
      }
    M.daun = lembar('daun', p, i, mats.daun);
  }
  {
    const p = [],
      i = [],
      n = 10;
    for (const y of [0, 1]) for (let j = 0; j <= n; j++) p.push(j / n, y, 0);
    for (let j = 0; j < n; j++) i.push(j, j + 1, j + n + 2, j, j + n + 2, j + n + 1);
    M.batang = lembar('batang', p, i, mats.batang);
  }
  // tepi halus: alpha-to-coverage hanya selama lembar ini digambar, dan kanal alpha kanvas tidak disentuh
  for (const k of ['jauh', 'kartu', 'daun']) tepiHalus(M[k]);
  function tepiHalus(m) {
    m.onBeforeRenderObservable.add(() => {
      if (!msaa()) return;
      gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.colorMask(true, true, true, false);
    });
    m.onAfterRenderObservable.add(() => {
      gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
      gl.colorMask(true, true, true, true);
    });
  }
  const pulih = scene.onBeforeRenderObservable.add(() => {
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    gl.colorMask(true, true, true, true);
  });
  let defLama = null,
    cahayaNyala = false; // bulatan bayangan lama mati sendiri begitu bahan pohon diikat ke Cahaya
  const wadah = {},
    mati = {},
    siap = (k, n) => {
      const w = (wadah[k] = { a: new Float32Array(Math.max(1, n) * BIL), n: 0, max: Math.max(1, n) });
      M[k].thinInstanceSetBuffer('matrix', w.a, 16, false);
      return w;
    };
  // inti memakai penyangga GPU yang sama dengan jauh: sekali kirim untuk dua lembar
  const kembar = () => {
    M.inti.thinInstanceSetBuffer('matrix', new Float32Array(16), 16, true);
    const b = M.jauh._thinInstanceDataStorage.matrixBuffer;
    for (let i = 0; i < 4; i++) M.inti.setVerticesBuffer(b.createVertexBuffer('world' + i, i * 4, 4));
    M.inti._thinInstanceDataStorage.matrixData = wadah.jauh.a;
  };
  let panas = 0,
    rBayang = o.bayang;
  // ukuran yang mengikuti mutu bergeser pelan ke sasarannya (T_), jadi mutu otomatis yang naik turun tidak mengganti banyak pohon sekaligus
  let kD = 1,
    T_D = 1,
    rKumpul = o.kumpul,
    T_K = o.kumpul,
    faktorBatas = 1,
    T_B = 1,
    geser = 0,
    ubahG = false;
  // selama bingkai pertama semua lembar digambar minimal sekali supaya shadernya selesai dikompilasi sebelum dibutuhkan
  const nyala = (k, w) => {
    M[k].setEnabled(w.n > 0 && !mati[k] && !(cahayaNyala && k === 'bayang'));
    if (w.n) M[k].thinInstanceCount = w.n;
  };
  const kirim = k => {
    const w = wadah[k];
    if (!w) return;
    if (!w.n && panas < 90) {
      w.a.fill(0, 0, 16);
      w.a[1] = w.a[13] = -9999;
      w.a[15] = k === 'jauh' ? 0 : 1;
      w.n = 1;
    }
    if (w.n) {
      engine.bindArrayBuffer(M[k]._thinInstanceDataStorage.matrixBuffer.getBuffer());
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.a, 0, w.n * BIL);
    }
    nyala(k, w);
    if (k === 'jauh') nyala('inti', w);
  };
  siap('kartu', NS * 136);
  siap('daun', NS * 80);
  siap('batang', NS * 40);

  // semua angka per pohon: dasar 16 (langsung ke GPU), bayangan 16, lalu bantu untuk menyusun yang dekat
  let capP = null,
    rMasuk = null,
    noG = null,
    letakG = null,
    capG = null,
    lompat = true;
  const slotI = new Int32Array(NS).fill(-1),
    slotD = new Float32Array(NS),
    urutS = new Int32Array(NS);
  let nT = 0,
    nA = 0,
    dasar = null,
    gelap = null,
    urut = null,
    ember = null,
    putar = null,
    pusatPola = [],
    nomorPola = null,
    perluMutu = false,
    tinggiFn = null;
  const hit = new Uint32Array(1026),
    polaKas = {};
  const susunPola = (j, s) => {
    const P = pola(j, s + 1),
      J = JENIS[j];
    return Object.assign(padat(P, NO), {
      H: J.H,
      kecil: KECIL.test(j) || J.rumpun ? 2.45 : j === 'muda' ? 1.5 : J.pisang || J.kelapa ? 1.2 : 1,
      tutup: !!P.isi,
      tajuk: P.tajuk || [0, J.H * 0.5, 0, J.l[1] * 0.5, J.H * 0.5],
      alang: J.rumpun ? -1 : 1,
    });
  };
  const ambilPola = (j, s) => polaKas[j + s] || (polaKas[j + s] = susunPola(j, s));
  const SP = window.Lokasi ? Lokasi.ukuran / 2 : 480,
    LBH = SP - 480; // setengah sisi peta, dan lebihnya dari peta 960
  // daftar: { jenis, x, y, z, s (skala), lb (pelebaran), putar, acak (0..1), warna:[r,g,b]? }.  luar > 0: pohon dicerminkan keluar tepi peta (-480..480) sejauh itu, sama seperti tanah/index.js
  function pohon(daftar, tinggi, luar = 0, md = null) {
    // md = Tanah.medan (paket berbukit) atau null
    tinggiFn = tinggi || null;
    const asli = daftar.length;
    if (luar > 0) {
      const T = SP,
        c = [],
        penuh = luar;
      for (const t of daftar) {
        luar = JENIS[t.jenis].l[0] < 6.5 && t.jenis !== 'muda' ? Math.min(60, penuh) : penuh;
        const X = [t.x],
          Z = [t.z];
        if (Math.abs(t.x) > T - luar) X.push(Math.sign(t.x) * 2 * T - t.x);
        if (Math.abs(t.z) > T - luar) Z.push(Math.sign(t.z) * 2 * T - t.z);
        for (const x of X)
          for (const z of Z)
            if (x !== t.x || z !== t.z) c.push({ ...t, x, z, y: md && tinggi ? tinggi(x, z) : t.y });
      }
      daftar = daftar.concat(
        md && md.lorong
          ? c.filter(t => md.lorong(t.x, t.z) > 2.5 + JENIS[t.jenis].l[1] * 0.5 * (t.s || 1))
          : c,
      );
    }
    const n = daftar.length,
      H = [];
    for (const t of daftar) if (t.y == null) t.y = tinggi ? tinggi(t.x, t.z) : 0;
    // rapat: tajuknya bersentuhan dengan dua tetangga atau lebih, digambar tanpa batang, turun sampai tanah, dan kakinya gelap
    const sel = new Map(),
      kunci = (a, b) => a * 8192 + b,
      UJ = 14;
    daftar.forEach((t, i) => {
      const k = kunci(Math.floor(t.x / UJ), Math.floor(t.z / UJ)),
        a = sel.get(k);
      if (a) a.push(i);
      else sel.set(k, [i]);
    });
    const lebarM = t => JENIS[t.jenis].l[1] * (t.s || 1) * (t.lb || 1),
      besar = t =>
        JENIS[t.jenis].tajuk &&
        t.jenis !== 'semak' &&
        t.jenis !== 'semakkering' &&
        t.jenis !== 'belukar' &&
        t.jenis !== 'muda',
      rapat = daftar.map((t, i) => {
        if (!besar(t) || JENIS[t.jenis].utuh) return 0;
        const a = Math.floor(t.x / UJ),
          b = Math.floor(t.z / UJ),
          w = lebarM(t);
        let c = 0;
        for (let p = a - 1; p <= a + 1; p++)
          for (let q = b - 1; q <= b + 1; q++)
            for (const j of sel.get(kunci(p, q)) || [])
              if (
                j !== i &&
                besar(daftar[j]) &&
                Math.hypot(daftar[j].x - t.x, daftar[j].z - t.z) < (w + lebarM(daftar[j])) * 0.52
              )
                c++;
        return c > 1 ? 1 : 0;
      });
    // gerombol: kotak 22 m berisi 3 tanaman atau lebih. Kelompok yang isinya kebanyakan semak dan pisang tetap digambar satu per satu
    const G = new Map(),
      UG = 22;
    daftar.forEach((t, i) => {
      if (t.sendiri) return;
      const k = kunci(Math.floor(t.x / UG), Math.floor(t.z / UG)),
        a = G.get(k);
      if (a) a.push(i);
      else G.set(k, [i]);
    });
    const kecil = i =>
        !besar(daftar[i]) &&
        !(daftar[i].hutan && !JENIS[daftar[i].jenis].rendah && JENIS[daftar[i].jenis].l[0] > 6.5),
      ger = [];
    if (md)
      for (const [k, a] of [...G]) {
        // lereng curam: gerombol dibelah menurut tinggi, supaya gambarnya yang mendatar tidak melayang di satu ujung dan tertanam di ujung lain
        const y = a.map(i => daftar[i].y).sort((p, q) => p - q);
        if (y[y.length - 1] - y[0] > 8 && a.length > 5) {
          const t = y[y.length >> 1],
            b = a.filter(i => daftar[i].y < t),
            c = a.filter(i => daftar[i].y >= t);
          if (b.length > 2 && c.length > 2) {
            b.sempit = c.sempit = 1;
            G.set(k, b);
            G.set('b' + k, c);
          }
        }
      }
    for (const a of G.values()) {
      if (
        a.length < 3 ||
        (a.filter(kecil).length > a.length * 0.55 && !a.some(i => daftar[i].hutan)) ||
        (md && a.filter(i => !kecil(i)).length < 3)
      )
        continue;
      const g = { a, x: 0, y: 0, z: 0 };
      for (const i of a) {
        g.x += daftar[i].x / a.length;
        g.y += daftar[i].y / a.length;
        g.z += daftar[i].z / a.length;
      }
      ger.push(g);
    }
    // bukit di luar peta: gerombol tetap di atas gambar tajuk di tanah, makin jauh makin jarang. Letaknya dari rumus, jadi tidak ada di paket
    const bL = [];
    if (md && md.bukit && tinggi)
      for (let z = -1290 - LBH; z < 1290 + LBH;) {
        const jz = Math.max(30, Math.abs(z) * 0.04);
        for (let x = -1290 - LBH; x < 1290 + LBH;) {
          const q = Math.max(Math.abs(x), Math.abs(z)),
            j = q < 640 + LBH ? 30 : Math.max(30, q * 0.04);
          const u = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453,
            r = u - Math.floor(u),
            v =
              Math.sin(x * 0.0127 + 1.8 * Math.sin(z * 0.0091)) *
              Math.sin(z * 0.0143 + 1.5 * Math.sin(x * 0.0113));
          if (
            q > 664 + LBH &&
            r < 0.97 - 0.42 * Math.max(0, v) &&
            !(md.lorong && md.lorong(x + (r - 0.5) * j, z + (((r * 7) % 1) - 0.5) * jz) < 17)
          )
            bL.push([x + (r - 0.5) * j, z + (((r * 7) % 1) - 0.5) * jz, r]);
          x += j;
        }
        z += jz;
      }
    const nG = ger.length;
    nT = n;
    nA = n + nG + bL.length;
    dasar = new Float32Array(nA * BIL);
    gelap = new Float32Array(n * BIL);
    urut = new Uint32Array(nA);
    ember = new Uint16Array(nA);
    putar = new Float32Array(n);
    nomorPola = new Uint16Array(n);
    capP = new Float32Array(n).fill(-1e-3);
    rMasuk = new Float32Array(n);
    noG = new Int32Array(n).fill(-1);
    letakG = new Float32Array(nG * 4);
    capG = new Float32Array(nG).fill(-1e-3);
    slotI.fill(-1);
    lompat = true;
    pusatPola = [];
    const noPola = {},
      W = [];
    const sd = o.sunDir,
      gx = -sd[0] / sd[1],
      gz = -sd[2] / sd[1],
      T = tinggi || (() => null);
    // di lereng: semak lebar dibenamkan setengah beda tinggi di bawah tajuknya, pohon sebatas lebar pangkalnya, jadi sisi bawahnya tidak melayang
    const turun = (t, J, s) => {
      const e = 1.2,
        gx = (tinggi(t.x + e, t.z) - tinggi(t.x - e, t.z)) / (2 * e),
        gz = (tinggi(t.x, t.z + e) - tinggi(t.x, t.z - e)) / (2 * e),
        m = Math.min(1.5, Math.hypot(gx, gz));
      return J.batang || J.kelapa || (J.l[0] > 6.5 && !J.pisang)
        ? m * Math.min(0.7, ((J.batang ? J.batang[0] : 0.2) + 0.12) * 1.5 * s)
        : Math.min(0.38 * J.H * s, m * J.l[1] * 0.22 * s * (t.lb || 1));
    };
    daftar.forEach((t, i) => {
      const R = rng(((t.acak * 1e6) | 0) + (i < asli ? i : 7) * 31),
        J = JENIS[t.jenis],
        s = t.s || 1,
        benam = md && tinggi ? turun(t, J, s) : 0,
        v = 0.82 + R() * 0.34,
        h = (R() - 0.5) * 0.2,
        w = t.warna ? [...t.warna] : [v * (1 + h), v * (1 + h * 0.15), v * (1 - h * 0.4)],
        kr = /^(ilalang|alang)$/.test(t.jenis)
          ? [
              [0.86, 0.98, 0.9],
              [1, 1, 0.96],
              [1.16, 1.06, 0.98],
            ][Math.min(2, (t.acak * 3.4) | 0)]
          : null,
        lb =
          t.lb ||
          (rapat[i]
            ? 0.92 + R() * 0.4
            : /^(semak|belukar)/.test(t.jenis)
              ? 0.85 + R() * 0.5
              : 0.92 + R() * 0.2),
        r = J.l[1] * 0.56 * s * lb,
        hh = Math.min(5, J.l[0] * 0.4) * s,
        x = t.x + gx * hh * 0.45,
        z = t.z + gz * hh * 0.45,
        y = (a, b) => {
          const e = T(x + a * r, z + b * r);
          return e == null ? t.y : e;
        };
      W.push(w);
      if (kr) for (let k = 0; k < 3; k++) w[k] *= kr[k];
      dasar.set(
        [
          t.x,
          t.y -
            (KECIL.test(t.jenis)
              ? 0.12 * J.H * s
              : /^(ilalang|alang)$/.test(t.jenis)
                ? 0.05 * J.H * s
                : 0.05) -
            benam,
          t.z,
          s,
          w[0],
          w[1],
          w[2],
          (IDX[t.jenis] + varian(t)) * 3,
          t.acak,
          (R() < 0.5 ? 1 : 0) +
            (J.polos ? 2 : 0) +
            (rapat[i] ? 4 : 0) +
            (J.pisang || J.kelapa || J.rendah ? 8 : 0) +
            (KECIL.test(t.jenis) ? 16 : 0) +
            (/^(ilalang|alang)$/.test(t.jenis) ? 32 : 0),
          lb,
          Math.min(o.habis[1], J.l[0] * s * (J.rumpun ? 42 : J.l[0] < 6.5 && !J.kelapa ? 58 : 155)),
          0,
          0,
          0,
          0,
        ],
        i * BIL,
      );
      gelap.set(
        [
          x,
          t.y,
          z,
          r,
          y(-1, -1),
          y(-1, 1),
          y(1, -1),
          y(1, 1),
          J.polos || J.pisang || J.kelapa ? 0.36 : rapat[i] ? 0.56 : 0.5,
          R(),
          R(),
          0,
          0,
          0,
          0,
          1,
        ],
        i * BIL,
      );
      putar[i] = t.putar || t.acak * 6.28;
      const np = J.polos && !J.rumpun ? 0 : J.tajuk ? varian(t) : ((t.acak * 997) | 0) % 6,
        kp = t.jenis + np;
      if (noPola[kp] == null) {
        noPola[kp] = pusatPola.length;
        pusatPola.push(J.polos && !J.rumpun ? null : ambilPola(t.jenis, np));
      }
      nomorPola[i] = noPola[kp];
    });
    const RH = [0, 1, 2].map(k => GER.reduce((a, n) => a + K[n].rgb[k], 0) / GER.length),
      RL = 0.3 * RH[0] + 0.6 * RH[1] + 0.1 * RH[2];
    ger.forEach((g, e) => {
      const a = g.a,
        R = rng(Math.round(g.x * 13 + g.z * 7919)),
        n = a.length;
      let ht = 0,
        nb = 0,
        x0 = 1e9,
        x1 = -1e9,
        z0 = 1e9,
        z1 = -1e9,
        c = [0, 0, 0],
        sum = 0;
      for (const i of a) {
        const t = daftar[i],
          J = JENIS[t.jenis],
          l = lebarM(t),
          q = l * l;
        x0 = Math.min(x0, t.x - l * 0.4);
        x1 = Math.max(x1, t.x + l * 0.4);
        z0 = Math.min(z0, t.z - l * 0.4);
        z1 = Math.max(z1, t.z + l * 0.4);
        if (!kecil(i)) {
          ht += J.H * (t.s || 1);
          nb++;
          for (let k = 0; k < 3; k++) c[k] += J.rata[k] * W[i][k] * q;
          sum += q;
        }
      }
      // gambar gerombol dipilih menurut jumlah pohonnya; warnanya sebagian mengikuti pohon di dalamnya supaya peralihannya tidak terlihat
      const pl = a.some(i => daftar[i].hutan)
          ? nb > 2
            ? [0, 0, 4, 0, 1]
            : nb > 1
              ? [0, 4, 5]
              : [4, 5]
          : HUTAN[nb > 6 ? 0 : nb > 3 ? 1 : nb > 1 ? 2 : 3],
        v = pl[(R() * pl.length) | 0],
        s0 = Math.min(1.3, Math.max(0.5, ht / Math.max(1, nb) / 8.6)) * (0.8 + R() * 0.34),
        lebar = Math.min(
          36,
          Math.max(a.sempit || (md && nb < 5) ? 17 : 24, Math.max(x1 - x0, z1 - z0) * 1.12 + 2),
        ),
        bw = md && a.some(i => daftar[i].tetap) ? [0.6, 0.8, 1.3] : [0.75, 0.85, 1.2],
        nada = sum ? (0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2]) / sum / RL : 1,
        q = [0, 1, 2].map(
          k =>
            Math.min(1.5, Math.max(bw[0], 0.45 + 0.55 * nada)) *
            (sum ? Math.min(bw[2], Math.max(bw[1], c[k] / sum / RH[k] / nada)) : 1) *
            [0.98, 0.95, 0.92][k],
        ),
        s = Math.min(s0, lebar / 32 / 0.92);
      dasar.set(
        [
          g.x,
          g.y - 0.8,
          g.z,
          s,
          ...q,
          BG + Math.min(v, GER.length - 1),
          R(),
          (R() < 0.5 ? 1 : 0) + (md ? 64 : 0),
          lebar / 32 / s,
          o.habis[1],
          0,
          0,
          0,
          2,
        ],
        (nT + e) * BIL,
      );
      letakG.set([g.x, g.y, g.z, 0.94 + 0.12 * R()], e * 4);
      for (const i of a) {
        dasar[i * BIL + 15] = 1;
        noG[i] = e;
      }
    });
    bL.forEach(([x, z, r], e) => {
      const y = tinggi(x, z),
        R = rng(Math.round(x * 13 + z * 7919)),
        gx = (tinggi(x + 9, z) - tinggi(x - 9, z)) / 18,
        gz = (tinggi(x, z + 9) - tinggi(x, z - 9)) / 18,
        l = (-gx * sd[0] + sd[1] - gz * sd[2]) / Math.hypot(1, gx, gz),
        q =
          Math.min(1.15, Math.max(0.62, 0.3 + (0.7 * (Math.max(0, l) + 0.36)) / (sd[1] + 0.36))) *
          (0.86 + 0.28 * R()),
        k = R() < 0.2 ? [1.22, 1.12, 1.05] : [1, 1, 1],
        s = 0.66 + 0.55 * R() * R();
      dasar.set(
        [
          x,
          y - 1.6 - Math.hypot(gx, gz) * 3,
          z,
          s,
          0.84 * q * k[0],
          0.85 * q * k[1],
          0.95 * q * k[2],
          BG + (((r * 97) | 0) % Math.min(5, GER.length)),
          R(),
          (R() < 0.5 ? 1 : 0) + 64,
          34 / 32 / s,
          o.habis[1],
          0,
          0,
          0,
          3,
        ],
        (nT + nG + e) * BIL,
      );
    });
    // jarak masuk 3D tiap pohon: tetap, dihitung sekali dari kerapatan di sekitarnya. Di hutan rapat lebih pendek supaya jumlahnya selalu muat; jadi tidak perlu dipendekkan sambil terbang
    {
      const R0 = o.dekat[1],
        u = Math.ceil(R0 / UJ);
      daftar.forEach((t, i) => {
        const P = pusatPola[nomorPola[i]];
        if (!P) return;
        let r = (R0 / P.kecil) * Math.min(1.5, Math.max(1, t.s || 1));
        if (P.kecil < 2) {
          const a = Math.floor(t.x / UJ),
            b = Math.floor(t.z / UJ);
          let c = 0;
          for (let p = a - u; p <= a + u; p++)
            for (let q = b - u; q <= b + u; q++)
              for (const j of sel.get(kunci(p, q)) || []) {
                const e = pusatPola[nomorPola[j]];
                if (e && e.kecil < 2 && (daftar[j].x - t.x) ** 2 + (daftar[j].z - t.z) ** 2 < R0 * R0) c++;
              }
          r *= Math.max(0.66, Math.min(1, Math.sqrt(o.maksDekat / c)));
        }
        rMasuk[i] = r;
      });
    }
    // untuk fisika drone: 6 angka per tanaman, tanpa pohon cermin di luar peta: x, y tanah, z, tinggi, jari-jari tajuk, jari-jari batang (0 = tidak ada batang yang bisa ditabrak: semak, ilalang)
    const HL = (api.halangan = new Float32Array(asli * 6));
    for (let i = 0; i < asli; i++) {
      const t = daftar[i],
        J = JENIS[t.jenis],
        s = t.s || 1;
      HL.set(
        [
          t.x,
          t.y,
          t.z,
          J.H * s,
          J.l[1] * 0.44 * s * dasar[i * BIL + 10],
          (J.batang
            ? J.tajuk.bentuk === 'bambu'
              ? 0.5
              : J.batang[0]
            : J.pisang
              ? 0.16
              : J.kelapa
                ? 0.18
                : /^(kering|ranggas)$/.test(t.jenis)
                  ? 0.16
                  : 0) * s,
        ],
        i * 6,
      );
    }
    api.jumlahHalangan = asli;
    for (const l of bersih) buangKecil(l);
    // dahan(tulis, rMin): semua batang dan dahan persis seperti yang digambar dari dekat (rumus sama dengan susunDekat). tulis(ax,ay,az, bx,by,bz, jari)
    api.dahan = (tulis, rMin = 0.012) => {
      for (let i = 0; i < asli; i++) {
        const b = i * BIL,
          P = pusatPola[nomorPola[i]],
          s = dasar[b + 3];
        if (!P || !P.nb || s < 0.01) continue;
        const lb = s * dasar[b + 10],
          ca = Math.cos(putar[i]),
          sa = Math.sin(putar[i]),
          x = dasar[b],
          y = dasar[b + 1],
          z = dasar[b + 2],
          le = Math.round(dasar[b + 9]) & 58 ? 0 : (((dasar[b + 8] * 37) % 1) - 0.25) * 0.56,
          lh = y => lb * (1 + le * Math.max(-1, Math.min(1, (y / P.H) * 2.4 - 1.4))),
          F = P.batang;
        for (let f = 0; f < P.nb * 12; f += 12) {
          const r = ((F[f + 3] + F[f + 7]) / 2) * s;
          if (r < rMin) continue;
          const l0 = lh(F[f + 1]),
            l1 = lh(F[f + 5]);
          tulis(
            x + (F[f] * ca - F[f + 2] * sa) * l0,
            y + F[f + 1] * s,
            z + (F[f] * sa + F[f + 2] * ca) * l0,
            x + (F[f + 4] * ca - F[f + 6] * sa) * l1,
            y + F[f + 5] * s,
            z + (F[f + 4] * sa + F[f + 6] * ca) * l1,
            r,
          );
        }
      }
    };
    siap('jauh', nA);
    kembar();
    siap('bayang', n);
    api.jumlahPohon = n;
    api.jumlahGerombol = ger.length;
    api.jumlahLuar = bL.length;
    lx = nx = 1e9;
    dulukan();
    return { pohon: n, gerombol: ger.length, rapat: rapat.reduce((a, b) => a + b, 0) };
  }
  // lapang(x, z, r): rumput, padi, ilalang, dan semak di dalam r meter hilang, memendek halus di tepinya. Paling banyak 4 titik (yang terlama diganti). Boleh dipanggil kapan saja sesudah pohon atau padi dibuat; pohon berbatang dibiarkan.
  const bersih = [],
    buangKecil = ([x, z, r]) => {
      if (!dasar) return;
      const H = api.halangan;
      for (let i = 0; i < nT; i++) {
        const q = i * BIL,
          J = JENIS[(RUPA[Math.round(dasar[q + 7]) / 3] || {}).jenis];
        if (
          !J ||
          J.batang ||
          J.pisang ||
          J.kelapa ||
          (/kering$|ranggas/.test((RUPA[Math.round(dasar[q + 7]) / 3] || {}).jenis) && J.l[0] > 6.5)
        )
          continue;
        const l = J.l[0] * 0.5 * dasar[q + 3] * dasar[q + 10];
        if (Math.hypot(dasar[q] - x, dasar[q + 2] - z) < r + l) {
          dasar[q + 3] = 0.001;
          dasar[q + 11] = 0;
          if (i * 6 + 3 < H.length) H[i * 6 + 3] = H[i * 6 + 4] = 0;
        }
      }
      perluMutu = true;
    };
  function lapang(x, z, r = 1.5) {
    if (bersih.length > 3) bersih.shift();
    bersih.push([x, z, r]);
    mats.padi.setArray4('lapang', kirimLapang());
    mats.rumput.setArray4('lapang', kirimLapang());
    buangKecil([x, z, r * 6]);
  }
  const kirimLapang = () => [0, 1, 2, 3].flatMap(i => (bersih[i] ? [...bersih[i], 0] : [0, 0, 0, 0]));
  mats.padi.setArray4('lapang', kirimLapang());
  mats.rumput.setArray4('lapang', kirimLapang());
  // ---------- pergantian gambar jauh <-> pohon 3D, dan gerombol <-> sendiri ----------
  // Tiap pohon punya keadaan sendiri: masuk 3D di jarak rMasuk, baru kembali di 1,2 x jarak itu, memudar LAMA detik. Tidak bergantung arah pandang. capP = saat terakhir berganti (positif = jadi 3D, negatif = jadi gambar jauh).
  let jam = 10,
    wLama = null,
    pLama = 0;
  const pilD = new Float32Array(NS),
    pilI = new Int32Array(NS),
    fase = (c, lama) => {
      const p = Math.min(1, Math.max(0, (jam - Math.abs(c)) / lama));
      return c < 0 ? 1 - p : p;
    };
  const balik = (c, naik, lama) => {
    if (lompat) return naik ? 0.001 : -0.001;
    const t = jam - (naik ? fase(c, lama) : 1 - fase(c, lama)) * lama;
    return naik ? t : -t;
  }; // berganti di tengah pudar: lanjut dari keadaan sekarang, tidak melompat
  const jarakP = (i, c) => {
    const q = i * BIL,
      dx = dasar[q] - c.x,
      dy = dasar[q + 1] + 3 * dasar[q + 3] - c.y,
      dz = dasar[q + 2] - c.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  };
  function keadaan(c) {
    let isi = 0,
      ubah = false;
    for (let k = 0; k < NS; k++) {
      const i = slotI[k];
      if (i < 0) continue;
      const d = (slotD[k] = jarakP(i, c));
      if (
        capP[i] > 0 &&
        (d > rMasuk[i] * Math.max(kD * 1.2, T_D > 0.1 ? 1.05 : 0) || dasar[i * BIL + 3] < 0.01)
      ) {
        capP[i] = balik(capP[i], false, LAMA);
        api.ganti++;
        if (api.catat) api.catat(i, 0, d);
        ubah = true;
      }
      if (capP[i] < 0 && fase(capP[i], LAMA) <= 0) {
        slotI[k] = -1;
        dataSlot[k * 4] = 0;
        ubah = true;
      } else isi++;
    }
    const bebas = NS - isi,
      rl = o.dekat[1] * 1.5 * kD;
    let np = 0;
    if (bebas)
      for (let i = 0; i < nT; i++) {
        const r = rMasuk[i] * kD;
        if (!r) continue;
        const q = i * BIL,
          dx = dasar[q] - c.x;
        if (dx > rl || dx < -rl) continue;
        const dz = dasar[q + 2] - c.z;
        if (dz > rl || dz < -rl || capP[i] > 0 || dasar[q + 3] < 0.01) continue;
        const d = jarakP(i, c);
        if (d >= r || (np === bebas && d >= pilD[np - 1])) continue;
        let j = np < bebas ? np++ : np - 1;
        while (j > 0 && pilD[j - 1] > d) {
          pilD[j] = pilD[j - 1];
          pilI[j] = pilI[j - 1];
          j--;
        }
        pilD[j] = d;
        pilI[j] = i;
      }
    for (let e = 0; e < np; e++) {
      const i = pilI[e];
      let k = -1;
      if (capP[i] < 0)
        for (let q = 0; q < NS; q++)
          if (slotI[q] === i) {
            k = q;
            break;
          }
      if (k < 0)
        for (let q = 0; q < NS; q++)
          if (slotI[q] < 0) {
            k = q;
            break;
          }
      if (k < 0) break;
      slotI[k] = i;
      slotD[k] = pilD[e];
      capP[i] = balik(capP[i], true, LAMA);
      api.ganti++;
      if (api.catat) api.catat(i, 1, pilD[e]);
      ubah = true;
      const b = i * BIL,
        P = pusatPola[nomorPola[i]],
        s = dasar[b + 3],
        T = P.tajuk;
      dataSlot[k * 4 + 1] = dasar[b + 1] + T[1] * s;
      dataSlot[k * 4 + 2] = (T[4] + 0.3) * s * (Math.round(dasar[b + 9]) & 4 ? -1 : 1);
      dataSlot[k * 4 + 3] = (T[3] + 0.3) * s * dasar[b + 10] * P.alang;
    }
    for (let e = 0; e < capG.length; e++) {
      const q = e * 4,
        d = Math.sqrt((letakG[q] - c.x) ** 2 + (letakG[q + 1] - c.y) ** 2 + (letakG[q + 2] - c.z) ** 2),
        r = rKumpul * letakG[q + 3],
        buka = capG[e] > 0;
      if (buka ? d > Math.max(r * 1.2, o.kumpul * 1.02 * letakG[q + 3]) : d < r) {
        capG[e] = balik(capG[e], !buka, LAMA_G);
        api.gantiG++;
        if (api.catatG) api.catatG(e, buka ? 0 : 1);
        ubah = true;
      }
    }
    let n = 0;
    for (let k = 0; k < NS; k++) if (slotI[k] >= 0 && capP[slotI[k]] > 0) n++;
    api.jumlahDekat = n;
    return ubah;
  }
  // isi penyangga pohon 3D: hanya yang mungkin terlihat, dari depan ke belakang. Yang di luar layar tetap berstatus 3D
  function susunDekat(c, fx, fy, fz, cb) {
    const Kr = wadah.kartu,
      Bt = wadah.batang,
      Dn = wadah.daun;
    Kr.n = Dn.n = Bt.n = 0;
    let np = 0;
    for (let k = 0; k < NS; k++) {
      const i = slotI[k];
      if (i < 0) continue;
      const q = i * BIL,
        dx = dasar[q] - c.x,
        dy = dasar[q + 1] + 3 * dasar[q + 3] - c.y,
        dz = dasar[q + 2] - c.z,
        d = (slotD[k] = Math.sqrt(dx * dx + dy * dy + dz * dz));
      if (dx * dx + dz * dz > 196 && dx * fx + (dy + 3) * fy + dz * fz < cb * d - 11) continue;
      let j = np++;
      while (j > 0 && slotD[urutS[j - 1]] > d) {
        urutS[j] = urutS[j - 1];
        j--;
      }
      urutS[j] = k;
    }
    api.jumlahTampak = np;
    for (let e = 0; e < np; e++) {
      const sl = urutS[e],
        i = slotI[sl],
        b = i * BIL,
        P = pusatPola[nomorPola[i]],
        s = dasar[b + 3],
        lb = s * dasar[b + 10],
        py = putar[i],
        ca = Math.cos(py),
        sa = Math.sin(py),
        tx = dasar[b],
        ty = dasar[b + 1],
        tz = dasar[b + 2],
        le = Math.round(dasar[b + 9]) & 58 ? 0 : (((dasar[b + 8] * 37) % 1) - 0.25) * 0.56,
        lh = y => lb * (1 + le * Math.max(-1, Math.min(1, (y / P.H) * 2.4 - 1.4))),
        w0 = dasar[b + 4],
        w1 = dasar[b + 5],
        w2 = dasar[b + 6],
        by = ty + 3 * s,
        T = P.tajuk,
        kx = tx + (T[0] * ca - T[2] * sa) * lb,
        kz = tz + (T[0] * sa + T[2] * ca) * lb;
      const vx = c.x - kx,
        vy = c.y - ty - T[1] * s,
        vz = c.z - kz,
        vl = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1,
        ux = (vx * ca + vz * sa) / vl,
        uy = vy / vl,
        uz = (vz * ca - vx * sa) / vl,
        tutup = P.tutup && vl > 1.8 * T[3] * lb,
        bl = vl > 12 ? 0.14 : -0.06 + 0.2 * Math.max(0, (vl - 5) / 7);
      let ar = 0,
        m = -9;
      for (let k = 0; k < 9; k++) {
        const t = ARAH[k],
          d = t[0] * ux + t[1] * uy + t[2] * uz;
        if (d > m) {
          m = d;
          ar = k;
        }
      }
      {
        const F = P.batang,
          a = Bt.a;
        for (let k = 0; k < P.nb && Bt.n < Bt.max; k++) {
          const f = k * 12,
            q = Bt.n++ * BIL,
            l0 = lh(F[f + 1]),
            l1 = lh(F[f + 5]);
          a[q] = tx + (F[f] * ca - F[f + 2] * sa) * l0;
          a[q + 1] = ty + F[f + 1] * s;
          a[q + 2] = tz + (F[f] * sa + F[f + 2] * ca) * l0;
          a[q + 3] = F[f + 3] * s;
          a[q + 4] = tx + (F[f + 4] * ca - F[f + 6] * sa) * l1;
          a[q + 5] = ty + F[f + 5] * s;
          a[q + 6] = tz + (F[f + 4] * sa + F[f + 6] * ca) * l1;
          a[q + 7] = F[f + 7] * s;
          a[q + 8] = F[f + 8];
          a[q + 9] = F[f + 9];
          a[q + 10] = F[f + 10];
          a[q + 11] = 0.8 + 8 * sl;
          a[q + 12] = tx;
          a[q + 13] = by;
          a[q + 14] = tz;
          a[q + 15] = F[f + 11];
        }
      }
      {
        const F = P.kartu,
          U = P.uk[ar],
          a = Kr.a;
        for (let k = 0; k < P.nk && Kr.n < Kr.max; k++) {
          const f = U[k] * 13;
          if (tutup && F[f + 3] * ux + F[f + 4] * uy + F[f + 5] * uz < bl) continue;
          const q = Kr.n++ * BIL,
            l0 = lh(F[f + 1]);
          a[q] = tx + (F[f] * ca - F[f + 2] * sa) * l0;
          a[q + 1] = ty + F[f + 1] * s;
          a[q + 2] = tz + (F[f] * sa + F[f + 2] * ca) * l0;
          a[q + 3] = F[f + 6] * s;
          a[q + 4] = F[f + 3] * ca - F[f + 5] * sa;
          a[q + 5] = F[f + 4];
          a[q + 6] = F[f + 3] * sa + F[f + 5] * ca;
          a[q + 7] = F[f + 7];
          a[q + 8] = F[f + 8] * w0;
          a[q + 9] = F[f + 9] * w1;
          a[q + 10] = F[f + 10] * w2;
          a[q + 11] = F[f + 11] + (F[f + 11] < 0 ? -8 : 8) * sl;
          a[q + 12] = kx;
          a[q + 13] = by;
          a[q + 14] = kz;
          a[q + 15] = F[f + 12];
        }
      }
      {
        const F = P.daun,
          U = P.ud[ar],
          a = Dn.a;
        for (let k = 0; k < P.nd && Dn.n < Dn.max; k++) {
          const f = U[k] * 13,
            q = Dn.n++ * BIL;
          a[q] = tx + (F[f] * ca - F[f + 2] * sa) * s;
          a[q + 1] = ty + F[f + 1] * s;
          a[q + 2] = tz + (F[f] * sa + F[f + 2] * ca) * s;
          a[q + 3] = F[f + 3] * s;
          a[q + 4] = F[f + 4] + py;
          a[q + 5] = F[f + 5];
          a[q + 6] = F[f + 6];
          a[q + 7] = F[f + 7] * s;
          a[q + 8] = F[f + 8] * w0;
          a[q + 9] = F[f + 9] * w1;
          a[q + 10] = F[f + 10] * w2;
          a[q + 11] = F[f + 11] + 8 * sl;
          a[q + 12] = tx;
          a[q + 13] = by;
          a[q + 14] = tz;
          a[q + 15] = F[f + 12];
        }
      }
    }
    kirim('kartu');
    kirim('batang');
    kirim('daun');
  }
  // panggil tiap frame. Urutan depan-ke-belakang dan daftar dekat hanya dihitung ulang kalau kamera cukup bergeser. Tidak membuat objek atau larik baru.
  function perbarui(cam, waktu, paksa) {
    const V = cam.getViewMatrix().m,
      c = cam.globalPosition || cam.position,
      tg = Math.tan(cam.fov / 2),
      tl = engine.getRenderHeight(),
      fk = tl / 2 / tg,
      lm = msaa();
    for (let i = 0; i < daftarMat.length; i++) {
      const m = daftarMat[i];
      m.setVector3('eye', c);
      if (waktu != null) m.setFloat('time', waktu);
      m.setFloat('lembut', lm);
      m.setFloat('fokus', fk);
    }
    pilihKipas(
      V,
      scene.useRightHandedSystem ? -1 : 1,
      tg,
      engine.getRenderWidth() / tl,
      tinggiFn ? Math.max(0, c.y - (tinggiFn(c.x, c.z) || 0)) : 1e9,
    );
    if (M.padi) {
      const jd = jPadi * api._p,
        h = tinggiFn ? c.y - tinggiFn(c.x, c.z) : 0;
      for (const [m, j] of [
        [M.padi, DEKAT_PADI * api._p],
        [M.padiJauh, jd],
      ]) {
        const ada = !mati.padi && h < j + 2;
        if (m.isEnabled(false) !== ada) m.setEnabled(ada);
      }
    }
    if (jRumput) {
      const jd = jRumput * api._p,
        h = tinggiFn ? c.y - tinggiFn(c.x, c.z) : c.y,
        V2 = arahDepan;
      V2.set(-V[2], -V[6], -V[10]);
      if (!scene.useRightHandedSystem) V2.scaleInPlace(-1);
      if (V2.y < -0.8 || V2.y > 0.8) V2.setAll(0);
      mats.rumput.setVector3('depan', V2);
      for (let i = 0; i < 2; i++) {
        const m = i ? M.rumputJauh : M.rumput,
          ada = !mati.rumput && h < (i ? jd * 0.62 : DEKAT_RUMPUT * api._p * 0.95) + 1;
        if (m.isEnabled(false) !== ada) m.setEnabled(ada);
      }
    }
    if (mats.jauh.options.defines !== defLama) {
      defLama = mats.jauh.options.defines;
      cahayaNyala = defLama.includes('#define CAHAYA');
      lx = 1e9;
    }
    if (!dasar) return;
    // cahaya.js memotret pohon dari matahari dengan kamera tiruan: semua pohon satu per satu memakai gambar jauh, keadaan dan pohon 3D tidak disentuh
    const potret = !cam.getClassName;
    if (potret) {
      for (const m of [mats.jauh, mats.inti]) m.setFloat('jam', jam);
      paksa = true;
    } else {
      // jam sendiri: mengikuti waktu simulasi, atau jam dinding kalau waktunya diam (jeda)
      const p = performance.now() / 1000;
      let dt = waktu != null && wLama != null ? waktu - wLama : 0;
      if (!(dt > 0 && dt < 1)) dt = p - pLama;
      if (waktu != null) wLama = waktu;
      pLama = p;
      dt = Math.min(0.25, Math.max(0, dt));
      jam += dt;
      for (let i = 0; i < daftarMat.length; i++) daftarMat[i].setFloat('jam', jam);
      if (panas < 91 && ++panas < 91) paksa = lompat = true;
      if ((c.x - nx) ** 2 + (c.y - ny) ** 2 + (c.z - nz) ** 2 > 625) lompat = true;
      if (perluMutu) {
        perluMutu = false;
        paksa = true;
      }
      if (lompat) {
        kD = T_D;
        rKumpul = T_K;
        faktorBatas = T_B;
      } else if (kD !== T_D || rKumpul !== T_K || faktorBatas !== T_B) {
        const dekati = (a, b, v) => (a < b ? Math.min(b, a + v * dt) : Math.max(b, a - v * dt));
        kD = dekati(kD, T_D, 0.05);
        rKumpul = dekati(rKumpul, T_K, 14);
        faktorBatas = dekati(faktorBatas, T_B, 0.08);
        geser += dt;
        if (geser > 0.3) {
          geser = 0;
          paksa = true;
        }
      }
      const pt = scene.useRightHandedSystem ? -1 : 1,
        px = V[2] * pt,
        py = V[6] * pt,
        pz = V[10] * pt,
        pindah = paksa || lompat || (c.x - nx) ** 2 + (c.z - nz) ** 2 + (c.y - ny) ** 2 > 4;
      if (pindah || px * hx + py * hy + pz * hz < 0.97) {
        if (pindah) {
          nx = c.x;
          ny = c.y;
          nz = c.z;
          if (keadaan(c)) paksa = true;
        }
        hx = px;
        hy = py;
        hz = pz;
        susunDekat(
          c,
          px,
          py,
          pz,
          Math.cos(Math.min(3.1, Math.atan(tg * Math.hypot(engine.getRenderWidth() / tl, 1)) + 0.27)),
        );
        lompat = false;
      }
      for (let k = 0; k < NS; k++)
        if (slotI[k] >= 0) {
          const e = Math.min(1, fase(capP[slotI[k]], LAMA) / 0.7);
          dataSlot[k * 4] = e * e * (3 - 2 * e);
        }
    }
    const t = scene.useRightHandedSystem ? -1 : 1,
      fx = V[2] * t,
      fy = V[6] * t,
      fz = V[10] * t,
      arah = Math.atan2(fx, fz),
      pitch = Math.asin(Math.max(-1, Math.min(1, fy)));
    let da = arah - lf;
    da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (
      !paksa &&
      da < 0.05 &&
      Math.abs(pitch - lp) < 0.06 &&
      (c.x - lx) ** 2 + (c.y - ly) ** 2 + (c.z - lz) ** 2 < 4
    )
      return;
    lx = potret ? 1e9 : c.x;
    ly = c.y;
    lz = c.z;
    lf = arah;
    lp = pitch;
    const w = wadah.jauh,
      a = w.a,
      wb = wadah.bayang,
      ab = wb.a,
      rs = engine.getRenderWidth() / tl,
      sd = Math.min(3.1, Math.atan(tg * Math.hypot(rs, 1)) + 0.07),
      cs = Math.cos(sd),
      habis = o.habis[1];
    hit.fill(0);
    wb.n = 0;
    for (let i = 0; i < nA; i++) {
      const q = i * BIL,
        x = dasar[q],
        y = dasar[q + 1] + 4,
        z = dasar[q + 2],
        dx = x - c.x,
        dy = y - c.y,
        dz = z - c.z,
        l = Math.sqrt(dx * dx + dy * dy + dz * dz),
        cr = dasar[q + 15];
      ember[i] = 65535;
      if (
        l > habis ||
        l > dasar[q + 11] * faktorBatas * 1.14 + 4 ||
        (l > 25 && dx * fx + dy * fy + dz * fz < cs * l - (cr > 1 ? 22 : 12))
      )
        continue;
      if (!cahayaNyala && l < rBayang && i < nT) {
        const e = wb.n++ * BIL;
        for (let k = 0; k < 11; k++) ab[e + k] = gelap[q + k];
        ab[e + 15] = 1;
      }
      if (cr > 0 && cr < 3) {
        if (potret ? cr > 1 : cr > 1 ? fase(capG[i - nT], LAMA_G) >= 1 : fase(capG[noG[i]], LAMA_G) <= 0)
          continue;
      }
      const b = l < 300 ? (l * 2) | 0 : Math.min(1023, (600 + (l - 300) * 0.16) | 0);
      ember[i] = b;
      hit[b + 1]++;
    }
    for (let k = 1; k < 1025; k++) hit[k] += hit[k - 1];
    const jm = hit[1024];
    for (let i = 0; i < nA; i++) if (ember[i] < 65535) urut[hit[ember[i]]++] = i;
    for (let e = 0; e < jm; e++) {
      const i = urut[e],
        q = i * BIL,
        r = e * BIL,
        cr = dasar[q + 15];
      for (let k = 0; k < 16; k++) a[r + k] = dasar[q + k];
      a[r + 11] *= faktorBatas;
      if (i < nT) {
        a[r + 12] = potret ? -0.001 : capP[i];
        a[r + 13] = putar[i];
      }
      a[r + 14] = potret ? 0.001 : cr === 1 ? capG[noG[i]] : cr === 2 ? capG[i - nT] : 0;
    }
    w.n = jm;
    kirim('jauh');
    kirim('bayang');
  }
  // mutu 0..2: jarak dan jumlah diubah saat jalan, tidak ada yang dibangun ulang. 1 = penuh, 2 = Ultra (padi dan rumput 1,7x, pohon rinci 1,6x lebih jauh). Di bawah .3 tepi daun tidak lagi dihaluskan.
  function mutu(q) {
    if (q != null) {
      o.mutu = Math.max(0, Math.min(2, q));
      const m = Math.min(1, o.mutu),
        u = ULTRA ? Math.max(0, o.mutu - 1) : 0;
      api._d = 0.62 + 0.38 * m + 0.35 * u;
      api._p = 0.45 + 0.55 * m + (PUNCAK - 1) * u;
      T_D = api.paksa == null ? api._d : api.paksa;
      T_K = o.kumpul * (0.6 + 0.4 * m + 0.4 * u);
      T_B = 0.55 + 0.45 * m + 0.4 * u;
      rBayang = o.bayang * (0.3 + 0.7 * m);
      for (const e of daftarMat) {
        e.setFloat('jauhBayang', rBayang);
      }
      setelPadi();
      if (jRumput) setelRumput();
      perluMutu = true;
    }
    return o.mutu;
  }
  // padi: { tinggi: tekstur (R = tinggi meter), petak: tekstur, size: lebar dunia yang ditutup tekstur, jangkau, arah atau arahBaris, baris } atau { tahap: 0..1, datar: y }.  arahBaris dan baris = T.arahBaris dan T.jarakBaris dari tanah/index.js
  let jPadi = 0;
  const DEKAT_PADI = 7,
    setelPadi = () => {
      if (!M.padi) return;
      mats.padi.setFloat('jangkau', jPadi * api._p);
      mats.padi.setFloat('dekatPadi', DEKAT_PADI * Math.max(1, api._p));
    };
  // kipas: contoh kisi yang ikut kamera disimpan dalam 16 arah x 2 lebar + 1 penuh, semuanya di satu penyangga GPU tetap. Yang digambar hanya potongan yang mungkin terlihat, jadi rumput di belakang dan samping kamera tidak sampai ke vertex shader.
  // L = [jarak, x, z, 8 angka] urut jarak, sd = arah kisi (cos, sin). Yang lebih dekat dari 5 m selalu ikut
  const NA = 16,
    LEBAR_KIPAS = [0.93, 1.45],
    kipasan = {};
  function kipas(nm, L, ca, sa) {
    const m = M[nm],
      set = [],
      A = L.map(q => Math.atan2(sa * q[1] + ca * q[2], ca * q[1] - sa * q[2])),
      beda = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))),
      D = [];
    const isi = f => {
      const e = { mulai: D.length / 8, d: [] };
      L.forEach((q, i) => {
        if (f(q, i)) {
          D.push(...q[3]);
          e.d.push(q[0]);
        }
      });
      e.n = e.d.length;
      set.push(e);
    };
    for (const w of LEBAR_KIPAS)
      for (let k = 0; k < NA; k++) {
        const a = (k / NA) * 6.2831853;
        isi((q, i) => q[0] < 5 || beda(A[i], a) < w + 3.1416 / NA + 1.3 / q[0]);
      }
    isi(() => true);
    m.thinInstanceSetBuffer('matrix', new Float32Array(16), 16, true);
    const b = new B.Buffer(engine, new Float32Array(D), false, 8, false, true);
    for (const e of set)
      e.vb = [0, 1, 2, 3].map(i => b.createVertexBuffer('world' + i, e.mulai * 8 + (i & 1) * 4, 4));
    m.onDisposeObservable.add(() => {
      b.dispose();
      delete kipasan[nm];
    });
    kipasan[nm] = { m, set, pilih: -1, L, J: 1e9 };
  }
  // pilihan potongan dari sudut layar yang sebenarnya; menunduk curam memakai lingkaran penuh sejauh tanah yang masih masuk layar (jt)
  function pilihKipas(V, t, tg, rs, h) {
    const fx = V[2] * t,
      fz = V[10] * t,
      a0 = Math.atan2(fz, fx),
      l = Math.hypot(fx, fz) || 1;
    let w = 0,
      jt = 0;
    for (const u of [-tg, tg])
      for (const r of [-tg * rs, tg * rs]) {
        const x = fx + V[0] * r + V[1] * u,
          z = fz + V[8] * r + V[9] * u,
          c = (x * fx + z * fz) / l,
          y = V[6] * t + V[4] * r + V[5] * u;
        jt = Math.max(jt, y < -0.05 ? (h * 1.5 * Math.hypot(x, z)) / -y + 4 : 1e9);
        w = c < 0.12 ? 9 : Math.max(w, Math.atan2(Math.abs(x * fz - z * fx) / l, c));
      }
    const k = ((Math.round((a0 / 6.2831853) * NA) % NA) + NA) % NA,
      i = w < LEBAR_KIPAS[0] ? k : w < LEBAR_KIPAS[1] ? NA + k : NA * 2;
    for (const nm in kipasan) {
      const q = kipasan[nm],
        J = Math.min(
          Math.ceil(jt),
          (nm === 'rumput'
            ? DEKAT_RUMPUT
            : nm === 'rumputJauh'
              ? jRumput
              : nm === 'padi'
                ? DEKAT_PADI * 1.25
                : jPadi) *
            api._p +
            1,
        );
      if (q.pilih === i && q.J === J) continue;
      const e = q.set[i];
      if (q.pilih !== i) for (const v of e.vb) q.m.setVerticesBuffer(v, false);
      q.pilih = i;
      q.J = J;
      let n = 0,
        h = e.n;
      while (n < h) {
        const c = (n + h) >> 1;
        if (e.d[c] < J) n = c + 1;
        else h = c;
      }
      q.m._thinInstanceDataStorage.instancesCount = Math.max(1, n);
    }
  }
  function padi(p = {}) {
    for (const k of ['padi', 'padiJauh'])
      if (M[k]) {
        M[k].dispose();
        M[k] = null;
      }
    if (p === false) return;
    const J = (jPadi = p.jangkau || 21),
      dx = p.sela || 1,
      dz = p.baris || 0.27,
      JP = J * PUNCAK,
      nx = Math.ceil((2 * JP) / dx) + 2,
      nz = Math.ceil((2 * JP) / dz) + 2,
      T = [],
      ar = p.arahBaris != null ? p.arahBaris + Math.PI / 2 : p.arah || 0;
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = (i - (nx >> 1)) * dx,
          z = (j - (nz >> 1)) * dz,
          d = Math.hypot(x, z);
        if (d < JP + 0.6) T.push([d, x, z]);
      }
    T.sort((a, b) => a[0] - b[0]);
    // satu contoh = 5 rumpun sebaris. Dekat: 8 helai bengkok; jauh: 4 helai segitiga yang lebih lebar. Tanpa tekstur dan tanpa buang piksel
    // Ringan dua ruas, Sedang tiga, Tinggi dan Ultra empat, jadi helai dekat melengkung dan tidak tampak patah; lebarnya menyempit di pangkal dan meruncing
    const HMT = !!(window.Mutu && Mutu.p.hemat),
      RUAS = {
        hemat: [[0, 1]],
        ringan: [
          [0, 1],
          [0.55, 0.86],
        ],
        sedang: [
          [0, 0.8],
          [0.42, 1],
          [0.74, 0.66],
        ],
      }[window.Mutu && Mutu.nama] || [
        [0, 0.8],
        [0.34, 1],
        [0.62, 0.82],
        [0.83, 0.47],
      ];
    for (const [k, nh, ruas] of [
      ['padi', HMT ? 4 : 8, RUAS],
      ['padiJauh', HMT ? 3 : 4, [[0, 1]]],
    ]) {
      const P = [],
        I = [],
        far = k === 'padiJauh';
      for (let t = 0; t < 5; t++)
        for (let h = 0; h < nh; h++) {
          const b = P.length / 3,
            id = t * 16 + h,
            u = ruas.length - 1;
          for (const [y, x] of ruas) P.push(-x, y, id, x, y, id);
          for (let r = 0; r < u; r++) {
            const q = b + r * 2;
            I.push(q, q + 1, q + 3, q, q + 3, q + 2);
          }
          I.push(b + u * 2, b + u * 2 + 1, b + u * 2 + 2);
          P.push(0, 1, id);
        }
      M[k] = lembar(k, P, I, mats.padi);
      M[k].setEnabled(!mati.padi);
      kipas(
        k,
        T.filter(q => (far ? q[0] > DEKAT_PADI * 0.5 : q[0] < DEKAT_PADI * 1.25 * PUNCAK + 1)).map(q => [
          ...q,
          [q[1], q[2], far ? 1 : 0, nh, 0, 0, 0, 0],
        ]),
        Math.cos(ar),
        Math.sin(ar),
      );
    }
    dulukan();
    const m = mats.padi,
      ada = !!(p.tinggi && p.petak),
      kosong = ada ? null : B.RawTexture.CreateRGBATexture(new Uint8Array([0, 0, 0, 0]), 1, 1, scene, false);
    m.setTexture('hT', ada ? p.tinggi : kosong);
    m.setTexture('petakT', ada ? p.petak : kosong);
    m.setTexture('larangT', B.RawTexture.CreateRGBATexture(new Uint8Array([0, 0, 0, 0]), 1, 1, scene, false));
    m.setFloat('adaPeta', ada ? 1 : 0);
    m.setFloat('size', p.size || 1);
    m.setFloat('arah', ar);
    m.setFloat('tahap', p.tahap == null ? 0.1 : p.tahap);
    m.setFloat('datar', p.datar || 0);
    m.setVector2('geser', new B.Vector2(...(p.geser || [0, 0])));
    m.setVector2('sela', new B.Vector2(dx, dz));
    api.jumlahPadi = T.length * 5;
    setelPadi();
    if (ada && p.rumput !== false && !HMT) rumput(p);
  }
  // rumput helai: dipasang sendiri oleh padi() kalau bahan tanah punya tekstur kelas dan warnanya. Dua cincin: rapat 0 sampai 13 m, jarang dan lebih lebar sampai jRumput
  let jRumput = 0,
    gundul = [];
  const DEKAT_RUMPUT = 11,
    arahDepan = new B.Vector3(),
    setelRumput = () => {
      mats.rumput.setFloat('terpaJ', api._p);
      mats.rumput.setFloat('rapatRumput', 0.35 + 0.65 * Math.min(1, o.mutu));
    };
  function rumput(p) {
    const Tx = (scene.getMaterialByName('tanah') || {})._textures || {},
      t = {
        hT: p.tinggi,
        tanahT: p.tanah || Tx.tanahT,
        kelasA: p.kelasA || Tx.kelasA,
        kelasB: p.kelasB || Tx.kelasB,
        warnaT: p.warna || Tx.warnaT,
      };
    if (Object.values(t).some(v => !v)) return;
    const m = mats.rumput;
    for (const k in t) m.setTexture(k, t[k]);
    m.setFloat('size', p.size || 2 * SP);
    // larang(x, z) = benar kalau di titik itu ada lantai beton atau bangunan: rumput tidak menembusnya. Dibaca sekali ke peta 1 m
    const G = gundul,
      larang = G.length
        ? (x, z) =>
            G.some(q => x > q.a && x < q.b && z > q.c && z < q.d && q.f(x, z)) ||
            (!!p.larang && p.larang(x, z))
        : p.larang,
      nl = larang ? 2 * SP : 1,
      dl = new Uint8Array(nl * nl),
      pl = (p.size || 2 * SP) / nl;
    if (larang)
      for (let j = 0; j < nl; j++)
        for (let i = 0; i < nl; i++)
          if (larang((i + 0.5) * pl - (nl * pl) / 2, (j + 0.5) * pl - (nl * pl) / 2)) dl[j * nl + i] = 255;
    const lT = new B.RawTexture(
      dl,
      nl,
      nl,
      B.Constants.TEXTUREFORMAT_RED,
      scene,
      false,
      false,
      B.Texture.BILINEAR_SAMPLINGMODE,
    );
    lT.wrapU = lT.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    m.setTexture('larangT', lT);
    mats.padi.setTexture('larangT', lT);
    jRumput = p.jangkauRumput || 44;
    const nol = new B.Vector4();
    m.setVector4('terpa', nol);
    m.setVector4('kereta', nol);
    const cincin = (nm, J, sel, nh, ruas, lb, tg, sb) => {
      const a = [],
        P = [],
        I = [],
        JP = J * PUNCAK,
        n = Math.ceil(JP / sel) + 1;
      for (let j = -n; j <= n; j++)
        for (let i = -n; i <= n; i++) {
          const d = Math.hypot(i, j) * sel;
          if (d < JP + sel) a.push([d, i * sel, j * sel, [i * sel, j * sel, sel, J, lb, tg, sb, 0]]);
        }
      a.sort((x, y) => x[0] - y[0]);
      for (let h = 0; h < nh; h++) {
        const b = P.length / 3;
        P.push(-1, 0, h, 1, 0, h);
        for (let r = 1; r < ruas; r++)
          P.push(-(1 - (r / ruas) * 0.45), r / ruas, h, 1 - (r / ruas) * 0.45, r / ruas, h);
        P.push(0, 1, h);
        for (let r = 0; r < ruas - 1; r++) {
          const q = b + r * 2;
          I.push(q, q + 1, q + 3, q, q + 3, q + 2);
        }
        const q = b + (ruas - 1) * 2;
        I.push(q, q + 1, q + 2);
      }
      if (M[nm]) M[nm].dispose();
      M[nm] = lembar(nm, P, I, m);
      kipas(nm, a, 0.848, 0.5299);
      M[nm].setEnabled(true);
      return a.length * nh * (ruas * 2 - 1);
    };
    api.segitigaRumput = [
      cincin('rumput', DEKAT_RUMPUT, 0.34, 24, 2, 0.011, 0.235, 0.23),
      cincin('rumputJauh', jRumput, 0.74, 17, 1, 0.026, 0.25, 0.44),
    ];
    setelRumput();
    dulukan();
  }
  // Pohon dari paket peta: paket = isi peta.json, tinggi(x,z), tertutup(x,z) benar kalau titik itu tidak boleh ditumbuhi (bangunan, tol, jalan).
  // opsi: { kelas: fungsi (x,z) -> 0..8 (T.kelas dari tanah/index.js; tanpa ini tepi rel saja yang ditambah), tambah: 0..1 kerapatan tambahan, luar: meter pohon cermin di luar peta }
  const KK = Math.floor(SP / 8) - 1,
    KH = Math.ceil(SP / 7.5); // setengah jumlah kotak: halaman kampung 8 m, hutan 7,5 m
  function dariPaket(paket, tinggi, tertutup, opsi = {}) {
    const kelas = opsi.kelas || (typeof paket.kelas === 'function' ? paket.kelas : null),
      tb = opsi.tambah == null ? 1 : opsi.tambah,
      dalamPol = Q => (x, z) => {
        let c = false;
        for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
          if (
            Q[i][1] > z !== Q[j][1] > z &&
            x < ((Q[j][0] - Q[i][0]) * (z - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]
          )
            c = !c;
        return c;
      },
      lapang = ((paket.tanaman || {}).terbuka || []).map(dalamPol),
      tutup0 = tertutup || (() => false),
      tutup = lapang.length ? (x, z) => tutup0(x, z) || lapang.some(f => f(x, z)) : tutup0,
      D = [],
      U = 5,
      nu = 2 * Math.ceil(SP / 5),
      isi = new Uint8Array(nu * nu),
      diU = (x, z) => {
        const a = Math.floor(x / U + nu / 2),
          b = Math.floor(z / U + nu / 2);
        return a < 0 || b < 0 || a >= nu || b >= nu ? -1 : b * nu + a;
      },
      hs = (x, z, k) => {
        const s = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
        return s - Math.floor(s);
      },
      halus = (x, z, k) => {
        const i = Math.floor(x),
          j = Math.floor(z);
        let u = x - i,
          v = z - j;
        u *= u * (3 - 2 * u);
        v *= v * (3 - 2 * v);
        return (
          (hs(i, j, k) * (1 - u) + hs(i + 1, j, k) * u) * (1 - v) +
          (hs(i, j + 1, k) * (1 - u) + hs(i + 1, j + 1, k) * u) * v
        );
      };
    gundul = ((paket.tanaman || {}).gundul || []).map(Q => {
      const X = Q.map(q => q[0]),
        Z = Q.map(q => q[1]);
      return { a: Math.min(...X), b: Math.max(...X), c: Math.min(...Z), d: Math.max(...Z), f: dalamPol(Q) };
    }); // tanaman.gundul = poligon tanah terinjak tanpa rumput helai
    // paket versi 2: md = medan berbukit (tanah/index.js), kA = kelas lengkap 0..11, tn = kunci `tanaman` paket. Semuanya boleh tidak ada
    const md = (tinggi && tinggi.medan) || (kelas && kelas.asli && window.Tanah && Tanah.medan) || null,
      tn = paket.tanaman || {},
      kA = (kelas && kelas.asli) || kelas,
      sebut = v => (v == null ? null : typeof v === 'number' ? (paket.daftarJenis || [])[v] || null : v);
    // tinggi bebas di bawah dek: pohon di bawah jembatan tinggi tumbuh sebatas itu. Hanya kalau paket meminta (tanaman.larangTinggi), kisi 4 m
    const ND = SP / 2,
      HD = ND / 2,
      DK = tn.larangTinggi != null ? new Float32Array(ND * ND).fill(1e9) : null;
    if (DK)
      for (const j of paket.jalur || []) {
        const r = (j.lebar || (j.jenis === 'tol' ? 28 : j.jenis === 'cepat' ? 12 : 6)) / 2 + 3;
        for (let i = 1; i < j.titik.length; i++) {
          const p = j.titik[i - 1],
            q = j.titik[i],
            L = Math.hypot(q[0] - p[0], q[2] - p[2]);
          for (let d = 0; d <= L; d += 3) {
            const f = d / (L || 1),
              x = p[0] + (q[0] - p[0]) * f,
              y = p[1] + (q[1] - p[1]) * f,
              z = p[2] + (q[2] - p[2]) * f;
            for (let b = Math.floor((z - r) / 4 + HD); b <= (z + r) / 4 + HD; b++)
              for (let a = Math.floor((x - r) / 4 + HD); a <= (x + r) / 4 + HD; a++)
                if (a >= 0 && b >= 0 && a < ND && b < ND) DK[b * ND + a] = Math.min(DK[b * ND + a], y);
          }
        }
      }
    const bebasDek = (x, z) => {
      const a = Math.floor(x / 4 + HD),
        b = Math.floor(z / 4 + HD),
        y = a < 0 || b < 0 || a >= ND || b >= ND ? 1e9 : DK[b * ND + a];
      return y > 1e8 ? 1e9 : y - (tinggi ? tinggi(x, z) : 0) - 5;
    }; // 5 = tebal dek dan rangka
    if (paket.matahari && !opsi.sunDir) atur({ sunDir: paket.matahari });
    else if (opsi.sunDir) atur({ sunDir: opsi.sunDir }); // sebelum pohon disusun, karena bulatan bayangan memakai arah ini
    // warna akhir pohon ditarik ke warna sasaran, bukan ke warna foto asalnya, supaya satu sabuk pohon tidak belang
    const samakan = (J, c) => {
      const q = c.map((v, k) => (v * (k > 1 ? 0.86 : 1)) / J.rata[k]),
        tr = Math.min(1.2, Math.max(0.62, 0.3 * q[0] + 0.6 * q[1] + 0.1 * q[2]));
      const w = q.map(e => tr * Math.min(1.4, Math.max(0.7, 1 + (e / tr - 1) * 0.8)));
      w[2] = Math.min(w[2], (w[0] + w[1]) * 0.52);
      return w;
    }; // batas supaya tidak ada pohon hijau zamrud
    // umur: sebagian kecil berdaun muda, tua kusam, berdebu, atau mengering. Selisihnya kecil supaya tidak belang, dan tetangga ikut nada yang sama (g)
    const umur = (x, z) => {
        const a = hs(x, z, 31),
          g = halus(x / 45, z / 45, 32) - 0.5,
          v = 0.88 + 0.22 * hs(x, z, 5) + 0.14 * g,
          k =
            a < 0.06
              ? [1.05, 1.06, 0.95]
              : a < 0.24
                ? [0.82, 0.84, 0.92]
                : a < 0.255
                  ? [1.18, 0.95, 0.88]
                  : a < 0.34
                    ? [1.05, 1.0, 1.0]
                    : [1, 1, 1];
        return k.map((e, i) => e * v * (i === 0 ? 1 + 0.14 * g : i === 2 ? 1 - 0.12 * g : 1));
      },
      warnai = (w, x, z) => {
        const u = umur(x, z);
        return w.map((e, i) => e * u[i]);
      };
    const hsl = { paket: 0, tambahan: 0, lewat: 0, jenis: {} },
      taruh = (jenis, x, z, s, e = {}) => {
        if (tutup(x, z) || Math.abs(x) > SP - 1 || Math.abs(z) > SP - 1) {
          hsl.lewat++;
          return false;
        }
        if (DK) {
          const b = bebasDek(x, z),
            h = JENIS[jenis].H * s;
          if (b < h) {
            if (b < 2) {
              hsl.lewat++;
              return false;
            }
            s *= b / h;
          }
        }
        const q = diU(x, z);
        if (q >= 0) isi[q] = 1;
        D.push({ jenis, x, z, s, putar: hs(x, z, 1) * 6.283, acak: hs(x, z, 2), ...e });
        hsl.jenis[jenis] = (hsl.jenis[jenis] || 0) + 1;
        return true;
      };
    const dekatSawah = (x, z) => {
      let c = 0;
      if (kelas)
        for (let k = 0; k < 8; k++) {
          const a = k * 0.7854,
            q = kelas(x + Math.cos(a) * 9, z + Math.sin(a) * 9);
          if (q === 1 || q === 2) c++;
        }
      return c > 4;
    };
    const kaki = [],
      induk = [];
    // hutan bukit: rapat di lembah dan sabuk, terbuka di lereng atas. ruang(x,z) 0 = kanopi menyambung, 1 = lereng kering terbuka
    const batas01 = (a, b, v) => {
        v = Math.min(1, Math.max(0, (v - a) / (b - a)));
        return v * v * (3 - 2 * v);
      },
      [bk0, bk1] = tn.bukit || [27, 43],
      bukit = (x, z) => 0.1 + 0.9 * batas01(bk0, bk1, tinggi ? tinggi(x, z) || 0 : 0),
      ruang = (x, z) =>
        batas01(0.36, 0.54, halus(x / 41, z / 41, 61) * 0.6 + halus(x / 15, z / 15, 62) * 0.4) *
        bukit(x, z) *
        0.42 *
        (md && kA(x, z) === 11 ? 0 : 1),
      tajukBukit = (x, z) => 0.74 + 0.62 * halus(x / 27, z / 27, 63) * (0.6 + 0.8 * hs(x, z, 64));
    const KURUS = [
        'sengon',
        'tinggi',
        'bambu',
        'kelapa',
        'sengon',
        'tinggi',
        'pisang',
        'muda',
        'trembesi',
        'ranggas',
        'gelap',
        'terang',
      ],
      NADA = [
        [0.225, 0.275, 0.165],
        [0.275, 0.305, 0.185],
        [0.205, 0.245, 0.155],
        [0.27, 0.3, 0.18],
        [0.24, 0.29, 0.18],
      ],
      nadaHutan = (x, z) =>
        NADA[Math.min(4, ((halus(x / 24, z / 24, 65) * 0.55 + hs(x, z, 66) * 0.45) * 5) | 0)];
    // satu pohon yang jenisnya ditentukan paket: warnanya tetap (tidak diseragamkan dengan hutan di sekitarnya). Bambu jadi rumpun 2 sampai 5 batang gambar, pucuknya beda tinggi
    const pasangSebut = (nm, x, z, t, l, w0, dari) => {
      const S = SEBUTAN[nm] || (JENIS[nm] ? { j: [nm], warna: null, lb: 1 } : null);
      if (!S) return false;
      const n = S.rumpun ? Math.min(5, Math.max(1, Math.round((l / 6.2) ** 2))) : 1,
        a0 = hs(x, z, 500) * 6.283;
      let ok = 0;
      for (let k = 0; k < n; k++) {
        const a = a0 + k * 2.3999,
          d = n > 1 ? l * 0.27 * Math.sqrt((k + 0.35) / n) * 1.25 : 0,
          X = x + Math.cos(a) * d,
          Z = z + Math.sin(a) * d,
          e = hs(X, Z, 501),
          m = S.j[(hs(X, Z, 502) * S.j.length) | 0],
          J = JENIS[m],
          h = t * (n > 1 ? 0.78 + 0.27 * e : 0.94 + 0.12 * e),
          s = Math.max(0.12, h / J.H),
          lb =
            n > 1
              ? S.lb * (0.9 + 0.35 * hs(X, Z, 503))
              : Math.min(1.7, Math.max(0.42, ((l || J.l[1] * s) / (J.l[1] * s)) * S.lb));
        let w = J.polos ? S.kayu || null : S.warna && S.warna[(hs(X, Z, 504) * S.warna.length) | 0];
        if (w && w0 && !J.polos) {
          w = w.map((v, i) => v * 0.55 + w0[i] * 0.45);
          if (w0[2] > w0[1] * 0.62) {
            w[0] = Math.min(w[0], w[1] * 0.97);
            w[2] = Math.min(w[2], w[1] * 0.58);
          }
        } // warna rekamannya sudah tercampur kabut (biru/hijau sampai 1,1), jadi dibatasi; kalau tidak daunnya abu-abu kebiruan. Yang birunya rendah tidak berkabut: warnanya memang begitu (semak merah di peron)
        const v = 0.9 + 0.2 * hs(X, Z, 505),
          W = w
            ? w.map((q, i) => (q * v) / J.rata[i])
            : J.polos || J.pisang || J.kelapa
              ? [v, v, v]
              : warnai(samakan(J, nadaHutan(X, Z)), X, Z);
        if (taruh(m, X, Z, s, { lb, warna: W, tetap: 1, sendiri: S.sendiri || 0, hutan: J.batang ? 1 : 0 })) {
          ok = 1;
          dari ? hsl.tambahan++ : hsl.paket++;
        }
      }
      return !!ok;
    };
    (paket.pohon || []).forEach(([x, z, t, l, r, g, b, jn], ip) => {
      const nm = sebut(jn != null ? jn : paket.jenisPohon ? paket.jenisPohon[ip] : null);
      if (nm && (SEBUTAN[nm] || JENIS[nm])) {
        pasangSebut(nm, x, z, t, l, r + g + b > 0.05 ? [r, g, b] : null);
        return;
      }
      if (kelas && (kelas(x, z) === 6 || (t < 3.4 && hs(x, z, 40) < 0.55))) {
        tutup(x, z);
        hsl.lewat++;
        return;
      } // tertutup() tetap ditanya sekali per pohon paket: tempat.js menghitung panggilannya
      // jenis dari bentuk dan warna; angka acak tetap per letak supaya hasilnya selalu sama
      const n = hs(x, z, 3),
        n2 = hs(x, z, 4),
        nisbah = t / Math.max(0.5, l),
        lum = Math.min(0.355, 0.3 * r + 0.59 * g + 0.11 * b),
        hijau = g - (r + b) / 2,
        kuning = r - b,
        coklat = r > g * 1.02;
      let j;
      if (t < 2.2 || (t < 3.4 && l < 3.6))
        j = coklat
          ? n < 0.5
            ? 'semakkering'
            : 'ilalang'
          : lum > 0.345 && kuning > 0.14
            ? n < 0.5
              ? 'alang'
              : 'ilalang'
            : n < 0.55
              ? 'belukar'
              : 'semak';
      else if (coklat && hijau < 0.03)
        j = t > 5 ? (n < 0.35 ? 'kering' : n < 0.7 ? 'ranggas' : 'trembesi') : 'semakkering';
      else if (t < 5.2)
        j = n < 0.42 && lum > 0.27 ? 'pisang' : l > 4.4 ? 'terang' : n < 0.7 ? 'terang' : 'muda';
      else if (nisbah > 1.95) j = l < 6.5 && n < 0.3 ? 'kelapa' : n2 < 0.55 ? 'tinggi' : 'sengon';
      else if (nisbah > 1.45)
        j =
          kuning > 0.15 && lum > 0.32 && n < 0.5
            ? 'bambu'
            : n < 0.32
              ? 'tinggi'
              : n < 0.45
                ? 'sengon'
                : lum < 0.29
                  ? 'gelap'
                  : 'lebat';
      else if (nisbah < 0.82) j = kuning > 0.16 ? 'trembesi' : n < 0.5 ? 'rindang' : 'gelap';
      else
        j =
          lum < 0.27
            ? n < 0.6
              ? 'gelap'
              : 'lebat'
            : lum > 0.345
              ? n < 0.4
                ? 'terang'
                : n < 0.6
                  ? 'bambu'
                  : 'rindang'
              : ['mangga', 'lebat', 'rindang', 'mangga', 'trembesi'][(n * 5) | 0];
      const hutan = kelas && kelas(x, z) === 4,
        bk = hutan ? ruang(x, z) : 0;
      let tt = t;
      if (hutan) {
        if (hs(x, z, 67) < bk * 0.93) {
          tutup(x, z);
          hsl.lewat++;
          return;
        }
        const q = hs(x, z, 68);
        if (q < 0.18 + 0.42 * bk + 0.12 * bukit(x, z)) j = KURUS[(hs(x, z, 69) * KURUS.length) | 0];
        tt = t * tajukBukit(x, z);
        if (/^(tinggi|sengon)$/.test(j) && hs(x, z, 70) < 0.55)
          j = ['lebat', 'trembesi', 'mangga', 'rindang'][(hs(x, z, 71) * 4) | 0];
      } // pohon sempit bertingkat cukup sesekali, kebanyakan tajuk melebar
      // di petak dan pematang hanya semak kecil; pisang tidak pernah berdiri di antara sawah
      const sw = kelas ? kelas(x, z) : 3;
      if (sw === 1) {
        tutup(x, z);
        hsl.lewat++;
        return;
      }
      if (sw === 2 || (j === 'pisang' && dekatSawah(x, z))) {
        j = n < 0.5 ? 'alang' : 'semak';
        tt = 1.1 + n2;
      }
      const J = JENIS[j];
      let s = Math.max(0.3, tt / J.H) * (j === 'belukar' ? 0.8 : 1),
        lb = Math.min(1.55, Math.max(0.72, l / (J.l[1] * s))) * (0.94 + 0.12 * n2);
      if (J.batang && lb < 0.95) {
        s *= Math.sqrt(lb / 0.95);
        lb = 0.95;
      }
      const w = J.polos
          ? [1, 1, 1]
          : samakan(
              J,
              hutan
                ? nadaHutan(x, z).map((e, k) => e * 0.7 + [r, g, b][k] * 0.3)
                : [r, g, b].map((e, k) => e * 0.4 + [0.79, 1.02, 0.56][k] * lum * 0.6),
            ),
        kecil = t < 3.4;
      if (
        taruh(j, x, z, s, {
          lb: /alang$/.test(j) ? 0.6 + 0.45 * n2 : kecil ? Math.min(1.35, lb * (0.8 + 0.4 * n2)) : lb,
          warna: warnai(w, x, z),
          hutan,
        })
      ) {
        hsl.paket++;
        if (kecil) induk.push([x, z, s * J.H, j]);
        if (kelas && !kecil && kelas(x, z) === 3) kaki.push([x, z, l]);
      }
    });
    // petak tanam: { jenis, poligon: [[x,z]..], jarak, tinggi: [a,b], lebar: [a,b], penuh: 0..1, baris: 1 (kebun kayu berbaris) atau 0 (alami) }. Isinya dari rumus, jadi paket tetap kecil
    for (const p of tn.isi || []) {
      const Q = p.poligon,
        dl = (x, z) => {
          let c = false;
          for (let i = 0, j = Q.length - 1; i < Q.length; j = i++)
            if (
              Q[i][1] > z !== Q[j][1] > z &&
              x < ((Q[j][0] - Q[i][0]) * (z - Q[i][1])) / (Q[j][1] - Q[i][1]) + Q[i][0]
            )
              c = !c;
          return c;
        },
        X = Q.map(q => q[0]),
        Z = Q.map(q => q[1]),
        jr = Math.max(2.5, p.jarak || 6),
        gy = p.baris ? 0.18 : 0.75,
        [h0, h1] = p.tinggi || [9, 13],
        [l0, l1] = p.lebar || [5, 8];
      for (let z0 = Math.min(...Z); z0 <= Math.max(...Z); z0 += jr)
        for (let x0 = Math.min(...X); x0 <= Math.max(...X); x0 += jr) {
          const x = x0 + (hs(x0, z0, 510) - 0.5) * jr * gy,
            z = z0 + (hs(x0, z0, 511) - 0.5) * jr * gy,
            e = halus(x / 34, z / 34, 512);
          if (!dl(x, z) || hs(x0, z0, 513) > (p.penuh == null ? 0.9 : p.penuh)) continue;
          const c = kelas ? kelas(x, z) : 3;
          if (c === 1 || c === 5 || c === 6 || c === 7 || c === 8) continue;
          pasangSebut(
            p.jenis,
            x,
            z,
            h0 + (h1 - h0) * (0.5 * e + 0.5 * hs(x0, z0, 514)),
            l0 + (l1 - l0) * hs(x0, z0, 515),
            null,
            1,
          );
        }
    }
    const boleh = c => c === 0 || c === 2 || c === 3 || c === 4,
      tambah = (j, x, z, s, e) => taruh(j, x, z, s, e) && hsl.tambahan++;
    // gerombol: induk dikelilingi 4 sampai 8 anakan yang mengecil ke luar, jadi tidak ada semak yang berdiri sendirian seperti bidak
    const anak = (x, z, h, j) => {
      const n = (4 + hs(x, z, 45) * 5) | 0,
        mm = hs(x, z, 46) * 6.283,
        gersang = /kering|alang/.test(j);
      for (let k = 0; k < n; k++) {
        const a = mm + (hs(x, z, 200 + k) - 0.5) * 4.4,
          d = h * (0.45 + 1.5 * hs(x, z, 220 + k)),
          X = x + Math.cos(a) * d,
          Z = z + Math.sin(a) * d;
        if (kelas && !boleh(kelas(X, Z))) continue;
        const e = hs(x, z, 240 + k),
          m = gersang
            ? e < 0.3
              ? 'ilalang'
              : e < 0.6
                ? 'alang'
                : e < 0.85
                  ? 'semakkering'
                  : 'semak'
            : e < 0.3
              ? 'belukar'
              : e < 0.72
                ? 'semak'
                : e < 0.84
                  ? 'ilalang'
                  : 'alang';
        tambah(
          m,
          X,
          Z,
          Math.max(
            /semak|belukar/.test(m) ? 0.34 : 0.2,
            (h * (0.75 - (0.3 * d) / (h * 2)) * (0.45 + 0.7 * hs(x, z, 260 + k))) / JENIS[m].H,
          ),
          {
            lb: /alang/.test(m)
              ? 0.55 + 0.45 * hs(x, z, 280 + k)
              : m === 'belukar'
                ? 0.62 + 0.3 * hs(x, z, 280 + k)
                : 1 + 0.4 * hs(x, z, 280 + k),
          },
        );
      }
    };
    for (const [x, z, h, j] of induk) anak(x, z, h, j);
    // semak dan ilalang di kaki pohon yang berdiri di rumput, supaya tidak ada pohon yang tampak ditancapkan
    for (const [x, z, l] of kaki) {
      const a = hs(x, z, 41);
      if (a > 0.62 * tb) continue;
      const p = hs(x, z, 42) * 6.283,
        d = l * (0.2 + 0.35 * hs(x, z, 43)),
        X = x + Math.cos(p) * d,
        Z = z + Math.sin(p) * d;
      if (kelas(X, Z) === 3)
        tambah(a < 0.3 ? 'belukar' : a < 0.48 ? 'ilalang' : 'semakkering', X, Z, 0.4 + 0.4 * hs(x, z, 44));
    }
    // tepi rel: gerombolan ilalang dan semak kering yang menipis ke luar, berselang tanah terbuka; pisang berkelompok kecil. Jarak, ukuran, dan lebarnya acak supaya tidak berbaris
    for (const jl of paket.jalur || [])
      if (jl.jenis === 'rel') {
        const T = jl.titik;
        let sisa = 0;
        for (let i = 0; i + 1 < T.length; i++) {
          const [ax, , az] = T[i],
            [bx, , bz] = T[i + 1],
            L = Math.hypot(bx - ax, bz - az) || 1,
            ux = (bx - ax) / L,
            uz = (bz - az) / L;
          let d = sisa;
          for (; d < L; d += 0.85 / Math.max(0.05, tb))
            for (const sg of [-1, 1]) {
              const e = hs(ax + ux * d, az + uz * d, 5 + sg),
                px = ax + ux * (d + (e - 0.5) * 5),
                pz = az + uz * (d + (e - 0.5) * 5),
                a = hs(px, pz, 6 + sg),
                rum = halus(px / 11, pz / 11, 3 + sg) * 0.6 + halus(px / 4.5, pz / 4.5, 13 + sg) * 0.4,
                pis = halus(px / 19, pz / 19, 17 + sg);
              let f = 4.4 + 9.5 * hs(px, pz, 8 + sg) ** 1.7,
                x = 0,
                z = 0,
                ok = !kelas;
              for (let q = 0; q < 4 && (q === 0 || !ok); q++) {
                x = px - uz * f * sg;
                z = pz + ux * f * sg;
                ok = !kelas || boleh(kelas(x, z));
                if (!ok) f += 2.2 + 1.5 * e;
              }
              if (!ok || (tinggi && Math.abs(tinggi(x, z) - T[i][1]) > 9)) continue;
              const r = hs(x, z, 9),
                sw = kelas && kelas(x, z) === 2,
                uk = 0.55 + 1.1 * r * r,
                w = 0.85 + 1.0 * hs(x, z, 10);
              if (pis > 0.68 && a < 0.3 && !sw) {
                tambah('pisang', x, z, 0.5 + r * 0.5);
                continue;
              }
              if (rum < 0.46) continue; // sela terbuka
              if (a < 0.3) tambah('ilalang', x, z, (sw ? 0.22 : 0.34) * uk, { lb: w });
              else if (a < 0.42) tambah('belukar', x, z, 0.26 * uk, { lb: w });
              else if (a < 0.6) tambah('alang', x, z, (sw ? 0.3 : 0.44) * uk, { lb: w });
              else if (a < 0.7) tambah('semakkering', x, z, 0.42 * uk, { lb: w * 1.1 });
              else if (a < 0.75 && !sw) tambah('belukar', x, z, 0.34 * uk, { lb: w * 0.9 });
              else if (a < 0.78) tambah('semak', x, z, 0.4 * uk, { lb: w });
              else if (a < 0.786 && f > 7 && !sw) tambah('bambu', x, z, 0.7 + r * 0.3);
              else if (a < 0.8 && f > 6 && !sw) tambah('muda', x, z, 0.7 + r * 0.5);
              if (rum > 0.56)
                for (let q = 0; q < 2; q++) {
                  const c = hs(x, z, 50 + q),
                    X = x + 3.6 * (hs(x, z, 52 + q) - 0.5),
                    Z = z + 3.6 * (hs(x, z, 54 + q) - 0.5);
                  if (c < 0.7 && (!kelas || boleh(kelas(X, Z))))
                    tambah(
                      c < 0.4 ? 'ilalang' : c < 0.58 ? 'alang' : 'semakkering',
                      X,
                      Z,
                      0.13 + 0.22 * hs(x, z, 56 + q),
                      { lb: 0.8 + 0.9 * c },
                    );
                }
            }
          sisa = d - L;
        }
      }
    if (kelas) {
      // pematang: rumput tinggi dan semak kecil bergerombol, tanpa pisang
      for (let j = 0; j < SP; j++)
        for (let i = 0; i < SP; i++) {
          const x = (i - SP / 2) * 2 + hs(i, j, 11) * 2,
            z = (j - SP / 2) * 2 + hs(i, j, 12) * 2,
            a = hs(i, j, 13);
          if (a > 0.06 * tb || kelas(x, z) !== 2 || a > (halus(x / 14, z / 14, 15) > 0.6 ? 0.06 : 0.012) * tb)
            continue;
          const r = hs(i, j, 14),
            m = hs(i, j, 16);
          tambah(
            m < 0.45 ? 'alang' : m < 0.75 ? 'ilalang' : m < 0.9 ? 'semakkering' : 'semak',
            x,
            z,
            0.16 + r * 0.2,
          );
        }
      // halaman kampung: titik paling lapang di tiap kotak 8 m diberi pohon yang tajuknya muat di antara atap. Letak bangunan sebenarnya ditanya lewat tertutup()
      const rumah = (paket.bangunan || []).filter(b => b.jenis === 'rumah'),
        KS1 = 24,
        dekatRumah = new Set();
      for (const b of rumah)
        for (let p = -1; p <= 1; p++)
          for (let q = -1; q <= 1; q++)
            dekatRumah.add(Math.floor(b.x / KS1) + p + ',' + (Math.floor(b.z / KS1) + q));
      const bebas = (x, z, r, n) => {
        for (let k = 0; k < n; k++) {
          const a = (k * 6.283) / n + r;
          if (tutup(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false;
        }
        return true;
      };
      for (let j = 0; j < 2 * KK; j++)
        for (let i = 0; i < 2 * KK; i++) {
          const x0 = (i - KK) * 8,
            z0 = (j - KK) * 8;
          if (!dekatRumah.has(Math.floor(x0 / KS1) + ',' + Math.floor(z0 / KS1)) || hs(i, j, 90) > 0.97 * tb)
            continue;
          let br = 0,
            bx = 0,
            bz = 0;
          for (let k = 0; k < 11 && br < 4; k++) {
            const x = x0 + 8 * hs(i, j, 110 + k),
              z = z0 + 8 * hs(i, j, 130 + k),
              c = kelas(x, z);
            if (c !== 0 && c !== 3) continue;
            let r = 0;
            for (const q of [1.3, 2.2, 3.2, 4.4]) {
              if (!bebas(x, z, q, q < 2 ? 5 : 8)) break;
              r = q;
            }
            if (r > br) {
              br = r;
              bx = x;
              bz = z;
            }
          }
          if (!br) continue;
          const q = hs(i, j, 101),
            r = hs(i, j, 102),
            m =
              br > 4
                ? [
                    'mangga',
                    'rindang',
                    'lebat',
                    'terang',
                    'gelap',
                    'mangga',
                    'trembesi',
                    'bambu',
                    'tinggi',
                    'kelapa',
                  ][(q * 10) | 0]
                : br > 3
                  ? ['terang', 'mangga', 'gelap', 'pisang', 'rindang', 'tinggi', 'terang', 'kelapa'][
                      (q * 8) | 0
                    ]
                  : br > 2
                    ? ['pisang', 'terang', 'gelap', 'pisang', 'tinggi', 'muda', 'mangga', 'kelapa'][
                        (q * 8) | 0
                      ]
                    : ['semak', 'muda', 'pisang', 'terang', 'kelapa', 'muda'][(q * 6) | 0],
            J = JENIS[m],
            muat = (br + 0.55) / (J.l[1] * 0.47),
            s =
              m === 'kelapa'
                ? 0.9 + 0.35 * r
                : m === 'semak'
                  ? 0.5 + 0.4 * r
                  : Math.min(m === 'muda' ? 1.3 : 1.12, Math.max(0.42, muat * (0.86 + 0.2 * r)));
          tambah(m, bx, bz, s, {
            lb: J.tajuk && br > 2 ? 0.92 + 0.16 * r : 1,
            warna: J.polos
              ? undefined
              : warnai(m === 'pisang' || m === 'kelapa' ? [1, 1, 1] : samakan(J, nadaHutan(bx, bz)), bx, bz),
          });
        }
      // hutan yang jarang diisi supaya kanopinya menyambung; rumput diberi ilalang dan semak berkelompok
      const HT = [
          'gelap',
          'lebat',
          'mangga',
          'gelap',
          'trembesi',
          'rindang',
          'lebat',
          'bambu',
          'tinggi',
          'sengon',
          'pisang',
          'terang',
          'kelapa',
          'mangga',
        ],
        HM =
          tn.hutan && tn.hutan.length
            ? tn.hutan
            : md
              ? [
                  'gelap',
                  'bambu',
                  'lebat',
                  'mangga',
                  'tinggi',
                  'bambu',
                  'rindang',
                  'sengon',
                  'lebat',
                  'tinggi',
                  'mangga',
                  'bambu',
                  'gelap',
                  'kelapa',
                  'pisang',
                  'terang',
                ]
              : HT,
        SM = [
          'ilalang',
          'belukar',
          'ilalang',
          'semakkering',
          'alang',
          'ilalang',
          'semak',
          'belukar',
          'ilalang',
          'muda',
          'pisang',
          'semakkering',
        ],
        kosong = (x, z, k) => {
          for (let b = -k; b <= k; b++)
            for (let a = -k; a <= k; a++) {
              const q = diU(x + a * U, z + b * U);
              if (q >= 0 && isi[q]) return false;
            }
          return true;
        };
      for (let j = 0; j < 2 * KH; j++)
        for (let i = 0; i < 2 * KH; i++) {
          const x = (i - KH + 0.15 + 0.7 * hs(i, j, 21)) * 7.5,
            z = (j - KH + 0.15 + 0.7 * hs(i, j, 22)) * 7.5,
            c = kelas(x, z),
            a = hs(i, j, 23),
            r = hs(i, j, 24),
            g = halus(x / 38, z / 38, 25);
          if (md && kA(x, z) === 11) {
            // hutan rapat di lereng: dilihat dari samping, sela antar pohon di lereng 40 derajat jauh lebih kentara. Diisi pohon pendek dan belukar hijau
            const m =
              Math.hypot(tinggi(x + 3, z) - tinggi(x - 3, z), tinggi(x, z + 3) - tinggi(x, z - 3)) / 6;
            for (let q = 0; q < (m > 0.3 ? 3 : 1); q++) {
              const X = x + (q === 1 ? 0 : 3.75) + (q ? 1.6 * (hs(i, j, 544 + q) - 0.5) : 0),
                Z = z + (q ? 3.75 : 3.75 * (hs(i, j, 540) - 0.2)),
                e = hs(i, j, 541 + q * 10),
                v = 0.85 + 0.3 * hs(i, j, 542 + q * 10),
                g = (hs(i, j, 543 + q * 10) * 4) | 0;
              if (kA(X, Z) !== 11 || e > Math.min(0.92, 0.18 + 1.5 * m) * tb) continue;
              const n =
                  m > 0.3 && e < 0.5
                    ? ['mangga', 'lebat', 'gelap', 'bambu'][g]
                    : ['belukar', 'semak', 'belukar', 'muda'][g],
                J = JENIS[n];
              tambah(n, X, Z, J.batang || n === 'bambu' ? 0.45 + 0.3 * r : 1.1 + 0.8 * r, {
                tetap: 1,
                hutan: 1,
                warna: [0.235, 0.285, 0.135].map((c, k) => (c * v) / J.rata[k]),
              });
            }
          }
          if (c === 4) {
            const bk = ruang(x, z),
              warnaH = m => ({
                warna: JENIS[m].polos ? [1, 1, 1] : warnai(samakan(JENIS[m], nadaHutan(x, z)), x, z),
                hutan: 1,
              });
            if (hs(i, j, 71) < bk * 1.1) {
              // lereng terbuka: rumput kering, semak, pisang, sesekali pohon kurus. Dua atau tiga tanaman per kotak
              for (let q = 0; q < 3; q++) {
                const e = hs(i, j, 72 + q) + (bk > 0.8 && q ? 0.12 : 0),
                  X = x + 6 * (hs(i, j, 75 + q) - 0.5),
                  Z = z + 6 * (hs(i, j, 78 + q) - 0.5),
                  m =
                    e < 0.3
                      ? 'ilalang'
                      : e < 0.46
                        ? 'semakkering'
                        : e < 0.58
                          ? 'alang'
                          : e < 0.7
                            ? 'belukar'
                            : e < 0.79
                              ? 'pisang'
                              : e < 0.84
                                ? 'muda'
                                : e < 0.88
                                  ? 'sengon'
                                  : e < 0.905
                                    ? 'kering'
                                    : null;
                if (m && kelas(X, Z) === 4 && (JENIS[m].l[0] < 6.5 || kosong(X, Z, 0)))
                  tambah(
                    m,
                    X,
                    Z,
                    (m === 'ilalang' || m === 'alang' ? 0.75 : 0.5) + 0.55 * hs(i, j, 81 + q),
                    warnaH(m),
                  );
              }
            } else if (kosong(x, z, 0) && a < 0.95 * tb) {
              const q = hs(i, j, 28),
                m =
                  q < 0.012
                    ? 'kering'
                    : q < 0.03
                      ? 'ranggas'
                      : hs(i, j, 70) < 0.3 + 0.2 * bukit(x, z)
                        ? KURUS[(hs(i, j, 27) * 9) | 0]
                        : HM[(hs(i, j, 26) * HM.length) | 0];
              if (md && SEBUTAN[m])
                pasangSebut(
                  m,
                  x,
                  z,
                  (9 + r * 5) * (m === 'bambu' ? 1.05 : 1),
                  m === 'bambu' ? 7 + r * 5 : 0,
                  null,
                  1,
                );
              else tambah(m, x, z, (0.6 + r * 0.5) * tajukBukit(x, z), warnaH(m));
            }
            // pinggir hutan: belukar menutup kolong ke arah luar
            for (const [p, q] of [
              [7, 0],
              [-7, 0],
              [0, 7],
              [0, -7],
            ])
              if (kelas(x + p, z + q) === 3) {
                const e = hs(x + p, z + q, 29);
                if (e < 0.8 * tb)
                  tambah(
                    e < 0.46 ? 'belukar' : e < 0.6 ? 'ilalang' : e < 0.7 ? 'semak' : 'semakkering',
                    x + p * 0.75,
                    z + q * 0.75,
                    0.5 + r * 0.45,
                  );
              }
          } else if (md && kA(x, z) === 10) {
            // semak dan alang kering: dua rumpun per kotak 7,5 m, mengikuti bercak yang sama dengan lukisan tanahnya, sesekali pohon kecil
            for (let q = 0; q < 2; q++) {
              const X = x + 6.5 * (hs(i, j, 520 + q) - 0.5),
                Z = z + 6.5 * (hs(i, j, 522 + q) - 0.5),
                e = hs(i, j, 524 + q),
                h = halus(X / 21, Z / 21, 526),
                v = 0.85 + 0.3 * hs(X, Z, 527);
              if (hs(i, j, 528 + q) > 0.86 * tb || kA(X, Z) !== 10) continue;
              const m =
                  q === 0 && e < 0.035
                    ? 'muda'
                    : q === 0 && e < 0.055
                      ? 'pisang'
                      : h > 0.5
                        ? e < 0.42
                          ? 'belukar'
                          : e < 0.72
                            ? 'semakkering'
                            : e < 0.88
                              ? 'semak'
                              : 'ilalang'
                        : e < 0.45
                          ? 'ilalang'
                          : e < 0.8
                            ? 'alang'
                            : 'semakkering',
                J = JENIS[m];
              tambah(m, X, Z, (m === 'pisang' ? 0.55 : 0.62) + 0.55 * r, {
                lb: 0.85 + 0.5 * hs(X, Z, 529),
                tetap: 1,
                warna: J.polos
                  ? [1.12 * v, 1.0 * v, 0.98 * v]
                  : J.pisang
                    ? undefined
                    : [0.33, 0.32, 0.165].map((c, k) => (c * v) / J.rata[k]),
              });
            }
          } else if (md && kA(x, z) === 9) {
            if (a < 0.035 * tb) tambah(r < 0.5 ? 'pisang' : 'muda', x, z, 0.45 + 0.5 * hs(i, j, 530));
          } else if (c === 3 && kosong(x, z, 0)) {
            const gg = halus(x / 19, z / 19, 33);
            if (a < (gg > 0.6 ? 0.75 : 0) * tb) {
              const m =
                SM[(Math.min(0.999, hs(i, j, 26) * 0.6 + 0.4 * halus(x / 26, z / 26, 34)) * SM.length) | 0];
              const u = 0.36 + r * 0.5;
              if (tambah(m, x, z, u) && JENIS[m].l[0] < 6.5) anak(x, z, u * JENIS[m].H, m);
              if (gg > 0.62 && r < 0.5)
                tambah(
                  'ilalang',
                  x + 2.6 * (hs(i, j, 35) - 0.5) * 2,
                  z + 2.6 * (hs(i, j, 36) - 0.5) * 2,
                  0.34 + a * 0.5,
                );
            }
          }
        }
    }
    if (kelas) {
      // tajuk hutan disambung: tiap pohon hutan minimal punya tiga tetangga dalam 9 m (dua di tempat rendah), penggantinya lebih pendek. Kembar bersebelahan diganti jenisnya, kecerahan ditarik ke rata-rata
      const UK = 9,
        S2 = new Map(),
        kc = (x, z) => Math.floor(x / UK) * 4096 + Math.floor(z / UK),
        masuk = t => {
          const k = kc(t.x, t.z),
            a = S2.get(k);
          if (a) a.push(t);
          else S2.set(k, [t]);
        },
        pohonB = t => (JENIS[t.jenis].batang && t.jenis !== 'muda') || t.jenis === 'kelapa',
        dekatnya = (t, f) => {
          const a = Math.floor(t.x / UK),
            b = Math.floor(t.z / UK);
          let n = 0;
          for (let p = a - 1; p <= a + 1; p++)
            for (let q = b - 1; q <= b + 1; q++)
              for (const u of S2.get(p * 4096 + q) || [])
                if (u !== t && Math.hypot(u.x - t.x, u.z - t.z) < UK) {
                  n++;
                  if (f) f(u);
                }
          return n;
        };
      const GANTI = ['gelap', 'lebat', 'mangga', 'rindang', 'trembesi', 'tinggi', 'bambu'],
        BW = ['gelap', 'lebat', 'mangga', 'rindang', 'gelap', 'bambu'];
      for (const t of D) if (pohonB(t)) masuk(t);
      const awal = D.length;
      for (let i = 0; i < awal; i++) {
        const t = D[i];
        if (!t.hutan || !pohonB(t) || (t.tetap && (!kA || kA(t.x, t.z) !== 11 || t.sendiri))) continue;
        const perlu = (tinggi && tinggi(t.x, t.z) > 24 ? 4 : 3) - dekatnya(t),
          a0 = hs(t.x, t.z, 300) * 6.283;
        for (let k = 0; k < perlu; k++) {
          const a = a0 + k * 2.2 + hs(t.x, t.z, 301 + k),
            d = 4.2 + 2.6 * hs(t.x, t.z, 305 + k),
            x = t.x + Math.cos(a) * d,
            z = t.z + Math.sin(a) * d,
            c = kelas(x, z);
          if (c !== 4 && c !== 3) continue;
          const m = BW[(hs(x, z, 309) * 6) | 0];
          if (
            tambah(
              m,
              x,
              z,
              Math.max(0.4, ((JENIS[t.jenis].H * t.s) / JENIS[m].H) * (0.55 + 0.3 * hs(x, z, 310))),
              {
                hutan: 1,
                warna: warnai(samakan(JENIS[m], nadaHutan(x, z)), x, z),
                lb: 1.05 + 0.3 * hs(x, z, 311),
              },
            )
          )
            masuk(D[D.length - 1]);
        }
      }
      for (const t of D)
        if (t.hutan && pohonB(t) && !t.tetap) {
          dekatnya(t, u => {
            if (u.jenis === t.jenis && !t.ubah) {
              const lama = JENIS[t.jenis],
                m = GANTI[(GANTI.indexOf(t.jenis) + 1 + ((hs(t.x, t.z, 320) * 5) | 0)) % GANTI.length];
              if (m !== t.jenis) {
                t.s *= lama.H / JENIS[m].H;
                if (t.warna) t.warna = t.warna.map((v, k) => (v * lama.rata[k]) / JENIS[m].rata[k]);
                t.jenis = m;
              }
              t.ubah = 1;
            }
          });
          const J = JENIS[t.jenis],
            w = t.warna;
          if (w && !J.polos) {
            const l = 0.3 * w[0] * J.rata[0] + 0.6 * w[1] * J.rata[1] + 0.1 * w[2] * J.rata[2],
              q = Math.min(0.3, Math.max(0.215, l)) / l;
            t.warna = w.map(v => v * q);
            t.warna[0] = Math.min(t.warna[0], (t.warna[1] * J.rata[1] * 1.03) / J.rata[0]);
            if (t.jenis === 'trembesi' && tinggi && tinggi(t.x, t.z) > 24) {
              t.jenis = 'gelap';
              t.warna = t.warna.map((v, k) => (v * J.rata[k]) / JENIS.gelap.rata[k]);
            }
          }
        }
    }
    // nada daun akhir: hijau tropis, merah dan biru dibatasi terhadap hijau, beragam antar pohon. Sekitar satu dari empat belas agak kering
    // hutan berkelompok menurut nada: hijau tua, sedang, kekuningan, pucat keabuan, sesekali daun muda kemerahan. Angka: merah/hijau, biru/hijau, terang
    const NADA_H =
      tn.nada ||
      (md
        ? [
            [0.74, 0.5, 0.72],
            [0.77, 0.5, 0.82],
            [0.8, 0.52, 0.9],
            [0.81, 0.6, 0.88],
            [0.86, 0.49, 0.94],
          ]
        : [
            [0.74, 0.42, 0.78],
            [0.76, 0.43, 0.9],
            [0.8, 0.42, 0.97],
            [0.8, 0.52, 0.96],
            [0.92, 0.47, 0.9],
          ]); // foto asli dari udara: merah/hijau .78, biru/hijau .48
    for (const t of D)
      if (t.hutan && !t.tetap && t.warna && JENIS[t.jenis].tajuk && t.jenis !== 'semakkering') {
        const x = t.x,
          z = t.z,
          a = hs(x, z, 330),
          J = JENIS[t.jenis],
          q = 0.5 + (halus(x / 31, z / 31, 401) - 0.5) * 1.25 + (a - 0.5) * 0.5,
          p = halus(x / 23, z / 23, 405) + (hs(x, z, 331) - 0.5) * 0.3,
          n = NADA_H[hs(x, z, 332) < 0.035 ? 4 : p > 0.7 ? 3 : q < 0.43 ? 0 : q < 0.6 ? 1 : 2],
          v = (0.9 + 0.2 * hs(x, z, 333)) * n[2],
          h = Math.min(0.36, Math.max(0.2, (t.warna[1] * J.rata[1] * 0.4 + 0.275 * 0.6) * v));
        t.warna = [(h * n[0] * (0.97 + 0.06 * a)) / J.rata[0], h / J.rata[1], (h * n[1]) / J.rata[2]];
        t.nada = 1;
        if (J.batang) {
          const e = hs(x, z, 334);
          t.s *=
            e > 0.94 && t.s * J.H < 11
              ? 1.24
              : 0.77 + 0.34 * hs(x, z, 335) + 0.12 * halus(x / 26, z / 26, 406);
        }
      }
    for (const t of D) {
      const J = JENIS[t.jenis],
        w = t.warna;
      if (!w || t.nada || t.tetap || !J.tajuk || t.jenis === 'semakkering') continue;
      const a = hs(t.x, t.z, 330),
        b = hs(t.x, t.z, 331),
        g = Math.min(1.14, w[1]),
        h = g * J.rata[1],
        m = a < 0.05 ? 0.96 : 0.76 + 0.14 * a;
      t.warna = [(h * m) / J.rata[0], g, (h * (0.37 + 0.11 * b)) / J.rata[2]];
    }
    {
      const asli = window.Suasana && Suasana.nama === 'asli',
        m0 = asli ? 0.78 : 0.73,
        b0 = asli ? 0.49 : 0.44;
      for (const t of D) {
        if (t.jenis === 'semakkering') {
          const K = JENIS.semak,
            v = 0.88 + 0.24 * hs(t.x, t.z, 710);
          t.s *= JENIS.semakkering.H / K.H;
          t.jenis = 'semak';
          t.warna = [0.215, 0.285, 0.125].map((e, c) => (e * v) / K.rata[c]);
        }
        const J = JENIS[t.jenis],
          w = t.warna;
        if (/^(kering|ranggas|ilalang|alang)$/.test(t.jenis)) {
          const c = w || J.w || [1, 1, 1],
            h = c[1] * J.rata[1],
            k = /alang/.test(t.jenis) ? 0.86 : 0.93;
          t.warna = [
            Math.min(c[0], (h * k) / J.rata[0]),
            c[1] * 0.96,
            Math.min(c[2], (h * 0.55) / J.rata[2]),
          ];
          continue;
        }
        if (!w || !J.tajuk) continue;
        let r = w[0] * J.rata[0],
          h = w[1] * J.rata[1],
          b = w[2] * J.rata[2];
        if (r > h * 1.12) continue;
        r = h * (m0 + Math.max(-0.07, Math.min(0.1, (r / h - m0) * 0.6)));
        b = h * (b0 + Math.max(-0.05, Math.min(0.05, (b / h - b0) * 0.35)));
        const L = 0.3 * r + 0.6 * h + 0.1 * b,
          q = ((0.262 + Math.max(-0.045, Math.min(0.05, (L - 0.262) * 0.75))) * 1.06) / L;
        t.warna = [(r * q) / J.rata[0], (h * q) / J.rata[1], (b * q) / J.rata[2]];
      }
    }
    // area terbuka untuk rumput: semak, alang, dan pohon yang berserakan dikurangi. Hutan, kebun rapat, dan pohon di sekitar bangunan tetap. Yang dibuang tidak pernah masuk ke halangan, dahan, dan bayangan
    if (kelas && tn.jarang !== 0) {
      const UB = 20,
        dB = new Set(),
        S3 = new Map(),
        kc = (x, z) => Math.floor(x / UB) * 4096 + Math.floor(z / UB),
        semak = /^(ilalang|alang|semakkering|belukar|semak)$/,
        pohonan = t => !semak.test(t.jenis) && t.jenis !== 'muda' && t.jenis !== 'pisang';
      for (const b of paket.bangunan || []) {
        const h = Math.ceil((Math.min(150, Math.max(b.lebar || 0, b.panjang || 0, 10)) / 2 + 12) / UB);
        for (let p = -h; p <= h; p++) for (let q = -h; q <= h; q++) dB.add(kc(b.x + p * UB, b.z + q * UB));
      }
      for (const t of D)
        if (pohonan(t)) {
          const k = kc(t.x, t.z),
            a = S3.get(k);
          a ? a.push(t) : S3.set(k, [t]);
        }
      const tetangga = t => {
        let n = 0;
        const a = Math.floor(t.x / UB),
          b = Math.floor(t.z / UB);
        for (let p = a - 1; p <= a + 1; p++)
          for (let q = b - 1; q <= b + 1; q++)
            for (const u of S3.get(p * 4096 + q) || [])
              if (u !== t && (u.x - t.x) ** 2 + (u.z - t.z) ** 2 < 225) n++;
        return n;
      };
      let n = 0;
      const sisa = D.filter(t => {
        const e = hs(t.x, t.z, 700),
          dekatRmh = dB.has(kc(t.x, t.z)),
          nt = tetangga(t),
          hutan = nt > 4;
        let p = 1;
        if (semak.test(t.jenis))
          p = hutan ? 0.55 : dekatRmh ? 0.35 : /ilalang|alang|kering/.test(t.jenis) ? 0.05 : 0.12;
        else if (t.jenis === 'muda' || t.jenis === 'pisang') p = hutan || dekatRmh ? 1 : 0.3;
        else if (!dekatRmh && !t.sendiri) p = nt < 2 ? 0.4 : nt < 4 ? 0.75 : 1;
        if (e < p) return true;
        n++;
        return false;
      });
      hsl.dijarangkan = n;
      D.length = 0;
      for (const t of sisa) D.push(t);
    }
    // tajuk yang menyentuh atap dirampingkan, lalu dikecilkan kalau masih kena. Hanya pohon di dekat bangunan yang diperiksa
    const KB = 12,
      dekatB = new Set();
    for (const b of paket.bangunan || []) {
      const h = Math.ceil(Math.min(150, Math.max(b.lebar || 0, b.panjang || 0, 14)) / 2 / KB) + 1;
      for (let p = -h; p <= h; p++)
        for (let q = -h; q <= h; q++) dekatB.add(Math.floor(b.x / KB) + p + ',' + (Math.floor(b.z / KB) + q));
    }
    for (const t of D) {
      const J = JENIS[t.jenis];
      if (J.H * t.s < 3 || !dekatB.has(Math.floor(t.x / KB) + ',' + Math.floor(t.z / KB))) continue;
      const lb = t.lb || 1;
      let r = J.l[1] * 0.5 * t.s * lb,
        k = 1;
      for (; k > 0.42; k -= 0.1) {
        let kena = false;
        for (let a = 0; a < 8 && !kena; a++)
          kena = tutup(t.x + Math.cos(a * 0.785) * r * k * 0.85, t.z + Math.sin(a * 0.785) * r * k * 0.85);
        if (!kena) break;
      }
      if (k < 1) {
        const kl = Math.max(0.72, k);
        t.lb = lb * kl;
        t.s *= Math.max(0.6, k / kl);
      }
    }
    return Object.assign(
      hsl,
      pohon(D, tinggi, opsi.luar == null ? (md && md.bukit ? 185 : 240) : opsi.luar, md),
    );
  }
  const vTerpa = new B.Vector4(),
    vKereta = new B.Vector4(),
    api = {
      opsi: o,
      mesh: M,
      material: mats,
      pohon,
      dariPaket,
      padi,
      lapang,
      perbarui,
      atur,
      mutu,
      terpa: (x, z, r, kuat) => mats.rumput.setVector4('terpa', vTerpa.set(x, z, r, kuat)),
      kereta: (x, z, x2, z2) => mats.rumput.setVector4('kereta', vKereta.set(x, z, x2, z2)),
      jumlahDekat: 0,
      jumlahTampak: 0,
      ganti: 0,
      gantiG: 0,
      paksa: null,
      catat: null,
      catatG: null,
      jumlahPadi: 0,
      jumlahPohon: 0,
      jumlahGerombol: 0,
      halangan: new Float32Array(0),
      jumlahHalangan: 0,
      ikat: C => {
        for (const k in mats) if (k !== 'bayang') C.ikat(mats[k]);
      },
      _d: 1,
      _p: 1,
      sembunyi: (k, v = true) => {
        mati[k] = v;
        if (k === 'jauh') api.sembunyi('inti', v);
        if (k === 'rumput' || k === 'padi') return;
        if (M[k]) {
          const w = wadah[k === 'inti' ? 'jauh' : k];
          M[k].setEnabled(!v && !(cahayaNyala && k === 'bayang') && !!(w && w.n > 0));
        }
      },
      buang: () => {
        scene.onBeforeRenderObservable.remove(pulih);
        for (const k in M) M[k] && M[k].dispose();
        for (const k in mats) mats[k].dispose();
        tabel.dispose();
      },
    };
  atur({
    sunDir: o.sunDir || [0.408, 0.809, -0.423],
    kabut: [0.78, 0.81, 0.84],
    haze: 0.00085,
    fogD: 0.0001,
    fogK: 0.03,
    tajam: 0.72,
    cahaya: 0.34,
    terang: 0.97,
    time: 0,
    angin: 1,
    lembut: 0,
  });
  dulukan();
  return api;
}
// tingkat ringan dan sedang memakai atlas setengah ukuran (seperempat memori)
const muat = (scene, jalur = './') =>
  new Promise((ok, gagal) => {
    const B = window.BABYLON,
      kecil = !!(window.Mutu && /^(hemat|ringan|sedang)$/.test(Mutu.nama)),
      nm = kecil ? 'atlas-tanaman3-kecil.webp' : 'atlas-tanaman3.webp';
    aturLebarAtlas(kecil ? S / 2 : S);
    const t = new B.Texture(jalur + nm, scene, {
      noMipmap: false,
      invertY: false,
      samplingMode: 3,
      onLoad: () => ok(t),
      onError: m => gagal(Error(nm + ' gagal dimuat. ' + (m || ''))),
    });
    t.wrapU = t.wrapV = 0;
    t.anisotropicFilteringLevel = 4;
  });
window.Tanaman = { ATLAS, JENIS, SEBUTAN, NAMA, PADI, muat, buat, pola };
