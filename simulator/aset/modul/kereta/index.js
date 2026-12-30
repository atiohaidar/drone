// Kereta yang benar-benar lewat di lokasi, dari rekaman drone. Bentuk lokomotif dan rangkaian 'foto' dari foto acuan pengguna. Satu global: Kereta. Tidak ada efek saat dimuat.
// Satuan meter, y ke atas, scene.useRightHandedSystem = true (sama dengan main.js).
// Tiap kendaraan benda kaku: pusat di tengah badan, setinggi kepala rel, depan = +x, sisi kiri = -z.
// Seluruh rangkaian = 3 draw call: lok, gerbong, bayangan (thin instance), berapa pun jumlah kereta. Ditambah 1 untuk asap, debu, dan pendar lampu selama kereta lewat.
import { TA, BARIS, KIT, CAT, G, geoGerbong } from './gerbong.js';
import { Bangun } from './geo.js';
import { geoLok } from './lokomotif.js';
import { VS, FS, VA, FA, VB, FB } from './shader.js';

// penampang atap -> normal halus
const lengkung = P =>
  P.map((p, k) => {
    const a = P[Math.max(0, k - 1)],
      b = P[Math.min(P.length - 1, k + 1)];
    return [-(b[1] - a[1]), b[0] - a[0]];
  }); // [ny? dibalik di pemakai]

// Susunan yang terlihat di rekaman (lihat catatan di uji.html).
const FORMASI = {
  foto: ['lok:oranye', 'pano', 'gelombang', 'gelombang', 'gelombang', 'oranye', 'oranye', 'oranye', 'oranye'], // foto acuan pengguna: rangkaian utama
  merah: [
    'lok:merah',
    'pano',
    'gelombang',
    'gelombang',
    'gelombang',
    'gelombang',
    'oranye',
    'oranye',
    'oranye',
  ], // DJI_0072, DJI_0439
  ungu: ['lok:oranye', 'daya', 'lux', 'ekonomi', 'ekonomi', 'ekonomi', 'ekonomi', 'ekonomi', 'ekonomi'], // DJI_0073, DJI_0347
  oranye: [
    'lok:oranye:balik',
    'oranye',
    'oranye',
    'oranye',
    'oranye',
    'oranye',
    'oranye',
    'oranye',
    'oranye',
  ], // DJI_0074
  hitam: [
    'lok:hitam',
    'pano',
    'gelombang',
    'gelombang',
    'gelombang',
    'gelombang',
    'oranye',
    'oranye',
    'oranye',
  ], // DJI_0076
};
const P_LOK = 15.849,
  P_GER = 20.92; // panjang antar perangkai

// derau 256 yang bersambung: R gumpal halus, G lebih rapat; rata-rata .5, sebaran lebar
function buatDerau(scene) {
  const N = 256,
    D = new Uint8Array(N * N * 4),
    lapis = (f0, okt, s0) => {
      const H = new Float32Array(N * N);
      let s = s0;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let o = 0, f = f0, k = 1; o < okt; o++, f *= 2, k *= 0.55) {
        const g = Float32Array.from({ length: f * f }, r);
        const A = new Int32Array(N),
          A1 = new Int32Array(N),
          P = new Float64Array(N);
        for (let x = 0; x < N; x++) {
          const u = (x * f) / N,
            a = u | 0,
            p = u - a;
          A[x] = a;
          A1[x] = (a + 1) % f;
          P[x] = p * p * (3 - 2 * p);
        }
        for (let y = 0; y < N; y++) {
          const v = (y * f) / N,
            b = v | 0,
            q = v - b,
            qq = q * q * (3 - 2 * q),
            i = b * f,
            j = ((b + 1) % f) * f;
          for (let x = 0; x < N; x++) {
            const a = A[x],
              a1 = A1[x],
              pp = P[x],
              m = g[i + a] + (g[i + a1] - g[i + a]) * pp,
              n = g[j + a] + (g[j + a1] - g[j + a]) * pp;
            H[y * N + x] += (m + (n - m) * qq) * k;
          }
        }
      }
      let a = 0,
        v = 0;
      for (const h of H) a += h;
      a /= H.length;
      for (const h of H) v += (h - a) ** 2;
      v = Math.sqrt(v / H.length);
      return H.map(h => Math.max(0, Math.min(1, 0.5 + ((h - a) / v) * 0.17)));
    };
  const A = lapis(5, 5, 11),
    B = lapis(23, 4, 29);
  for (let i = 0; i < N * N; i++) {
    D[i * 4] = A[i] * 255;
    D[i * 4 + 1] = B[i] * 255;
    D[i * 4 + 2] = 128;
    D[i * 4 + 3] = 255;
  }
  const t = BABYLON.RawTexture.CreateRGBATexture(
    D,
    N,
    N,
    scene,
    true,
    false,
    BABYLON.Texture.TRILINEAR_SAMPLINGMODE,
  );
  t.wrapU = t.wrapV = 1;
  t.anisotropicFilteringLevel = 4;
  return t;
}

function pasang(scene, opt = {}) {
  const S = BABYLON.Effect.ShadersStore;
  S.keretaLokVertexShader = VS(true);
  S.keretaGerVertexShader = VS(false);
  S.keretaLokFragmentShader = FS(true);
  S.keretaGerFragmentShader = FS(false);
  S.keretaUdaraVertexShader = VA;
  S.keretaUdaraFragmentShader = FA();
  S.keretaBayVertexShader = VB;
  S.keretaBayFragmentShader = FB();
  const o = {
    dasar: '',
    kabut: [0.74, 0.77, 0.79],
    haze: 0.0009,
    fogD: 0,
    fogK: 0.1,
    sunDir: [-0.35, 0.8, -0.5],
    terang: 1,
    kuat: 0.85,
    alas: -0.13,
    maks: 80,
    ...opt,
  };
  const tex = n => {
    const t = new BABYLON.Texture(o.dasar + n, scene, false, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE);
    t.wrapU = t.wrapV = 0;
    t.anisotropicFilteringLevel = 8;
    return t;
  };
  const U = [
      'world',
      'viewProjection',
      'eye',
      'sunDir',
      'kabut',
      'haze',
      'fogD',
      'fogK',
      'terang',
      'kuat',
      'alas',
      'uK',
      'waktu',
      'angin',
    ],
    bahan = [],
    mat = (n, t) => {
      const m = new BABYLON.ShaderMaterial(n, scene, n, {
        attributes: ['position', 'normal', 'uv', 'color', 'jenis'],
        uniforms: U,
        samplers: t ? ['atlasT', 'derauT'] : n === 'keretaUdara' ? ['derauT'] : [],
        needAlphaBlending: !t,
      });
      if (t) m.setTexture('atlasT', tex(t));
      if (t || n === 'keretaUdara') m.setTexture('derauT', derau);
      m.backFaceCulling = false;
      bahan.push(m);
      return m;
    };
  const derau = buatDerau(scene),
    lok = geoLok().mesh('keretaLok', scene),
    ger = geoGerbong().mesh('keretaGerbong', scene),
    bg = new Bangun(TA);
  bg.q(
    [
      [-1, 0, 1],
      [1, 0, 1],
      [1, 0, -1],
      [-1, 0, -1],
    ],
    [0, 1, 0],
    G.polos,
  );
  const bay = bg.mesh('keretaBayangan', scene);
  lok.material = mat('keretaLok', 'kereta-lok.jpg');
  ger.material = mat('keretaGer', 'kereta-gerbong.jpg');
  bay.material = mat('keretaBay');
  lok.material.setVector3('uK', new BABYLON.Vector3(1.36, 1.3, 7.22));
  ger.material.setVector3('uK', new BABYLON.Vector3(1.47, 0.84, 10.25));
  bay.material.zOffset = -2;
  bay.material.disableDepthWrite = true;
  bay.material.alphaMode = BABYLON.Constants.ALPHA_COMBINE;
  const kel = [
    [lok, o.maks >> 2],
    [ger, o.maks],
    [bay, o.maks + (o.maks >> 2)],
  ].map(([m, n]) => {
    const k = { m, n, mt: new Float32Array(n * 16), jn: new Float32Array(n * 4), isi: 0 };
    m.thinInstanceSetBuffer('matrix', k.mt, 16, false);
    m.thinInstanceRegisterAttribute('jenis', 4);
    m.thinInstanceSetBuffer('jenis', k.jn, 4, false);
    m.thinInstanceCount = 0;
    m.alwaysSelectAsActiveMesh = true;
    m.isPickable = false;
    m.doNotSyncBoundingInfo = true;
    return k;
  });
  const V = a => new BABYLON.Vector3(...a),
    set = (u = {}) => {
      Object.assign(o, u);
      for (const m of bahan) {
        m.setVector3('sunDir', V(o.sunDir).normalize());
        m.setVector3('kabut', V(o.kabut));
        for (const k of ['haze', 'fogD', 'fogK', 'terang', 'kuat', 'alas']) m.setFloat(k, o[k]);
      }
    };
  set();
  const mata = scene.onBeforeRenderObservable.add(() => {
    const e = scene.activeCamera.globalPosition;
    for (const m of bahan) m.setVector3('eye', e);
  });
  // asap, debu, pendar: 64 petak asap, 72 petak debu, 5 lampu
  const NA = 64,
    ND = 72,
    NL = 5,
    NU = NA + ND + NL,
    uM = new Float32Array(NU * 16),
    bu = new Bangun(TA);
  bu.q(
    [
      [-1, -1, 0],
      [1, -1, 0],
      [1, 1, 0],
      [-1, 1, 0],
    ],
    [0, 0, 1],
    G.polos,
  );
  const ud = bu.mesh('keretaUdara', scene),
    mu = mat('keretaUdara');
  ud.material = mu;
  mu.disableDepthWrite = true;
  mu.alphaMode = BABYLON.Constants.ALPHA_PREMULTIPLIED;
  mu.setVector3('angin', new BABYLON.Vector3(0.75, 0.1, 0.35));
  for (let i = 0; i < NU; i++) uM[i * 16 + 3] = -1e3;
  ud.thinInstanceSetBuffer('matrix', uM, 16, false);
  ud.thinInstanceCount = NU;
  ud.alwaysSelectAsActiveMesh = true;
  ud.isPickable = false;
  ud.doNotSyncBoundingInfo = true;
  ud.setEnabled(false);
  let jam = 0,
    ka = 0,
    kd = 0,
    ta = 0,
    td = 0,
    sisa = 0,
    bibit = 7;
  const ac = () => (bibit = (bibit * 16807) % 2147483647) / 2147483647;
  const petak = (i, j, m, o, x, y, z, vx, vz, lahir) => {
    const k = i * 16;
    uM[k] = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12];
    uM[k + 1] = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13];
    uM[k + 2] = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14];
    uM[k + 3] = lahir;
    uM[k + 4] = j;
    uM[k + 5] = ac();
    uM[k + 6] = m[o] * vx + m[o + 8] * vz;
    uM[k + 7] = m[o + 2] * vx + m[o + 10] * vz;
  };
  // dipanggil rel/index.js tiap bingkai: t = kereta yang lewat atau null, dt detik, laju m/dtk. Tanpa alokasi
  function hembus(t, dt, laju) {
    jam += dt;
    if (!t && (sisa -= dt) <= 0) {
      if (ud.isEnabled(false)) {
        ud.setEnabled(false);
        jam = 0;
        for (let i = 0; i < NU; i++) uM[i * 16 + 3] = -1e3;
      }
      return;
    }
    if (t) {
      sisa = 5;
      const n = t.unit.length,
        a = t.unit[0],
        A = kel[a.lok ? 0 : 1].mt,
        p = a.no * 16,
        g = a.balik ? -1 : 1,
        z = t.unit[n - 1],
        Z = kel[z.lok ? 0 : 1].mt,
        q = z.no * 16;
      if (a.lok) {
        ta += dt * 11;
        while (ta > 1) {
          ta--;
          petak(
            (ka = (ka + 1) % NA),
            0,
            A,
            p,
            -1.35,
            3.78,
            (ac() - 0.5) * 0.3,
            g * laju * (0.1 + 0.1 * ac()),
            (ac() - 0.5) * 0.8,
            jam - ta / 11,
          );
        }
      }
      if (laju > 3) {
        td += dt * 24;
        while (td > 1) {
          td--;
          const e = ac(),
            k = e < 0.55 ? z : t.unit[(ac() * n) | 0],
            K = kel[k.lok ? 0 : 1].mt,
            s = ac() < 0.5 ? -1 : 1,
            x =
              e < 0.55
                ? (z.balik ? 9 : -9) - ac() * 2
                : (ac() < 0.5 ? -1 : 1) * (k.lok ? 4 : 7) + ac() * 2 - 1;
          petak(
            NA + (kd = (kd + 1) % ND),
            1,
            K,
            k.no * 16,
            x,
            -0.05 + ac() * 0.25,
            s * (0.9 + ac() * 0.7),
            (k.balik ? -1 : 1) * laju * 0.16,
            s * (0.6 + ac() * 1.1),
            jam - td / 24,
          );
        }
      }
      if (a.lok) {
        petak(NU - 5, 2, A, p, g * 7.06, 3.4, 0.111, g, 0, 0);
        petak(NU - 4, 2, A, p, g * 7.06, 3.4, -0.111, g, 0, 0);
        petak(NU - 3, 2, A, p, g * 7.34, 1.305, 0.925, g, 0, 0);
        petak(NU - 2, 2, A, p, g * 7.34, 1.305, -0.925, g, 0, 0);
      }
      petak(NU - 1, 3, Z, q, (z.balik ? 1 : -1) * 10.27, 2.95, 1.05, z.balik ? 1 : -1, 0, 0);
    } else for (let i = NU - NL; i < NU; i++) ((uM[i * 16 + 4] = 0), (uM[i * 16 + 3] = -1e3));
    if (!ud.isEnabled(false)) ud.setEnabled(true);
    mu.setFloat('waktu', jam);
    ud.thinInstanceBufferUpdated('matrix');
  }
  const kereta = [];
  function susun() {
    // hanya saat daftar kereta berubah
    kel.forEach(k => (k.isi = 0));
    let b = 0;
    for (const t of kereta)
      if (t.tampak)
        for (const k of t.unit) {
          const K = kel[k.lok ? 0 : 1];
          k.no = K.isi++;
          k.bay = b++;
          K.jn.set(
            [
              k.lok ? CAT[k.cat] : BARIS[k.cat],
              k.lok ? 0 : KIT[k.cat],
              k.terang,
              k.lok ? (k.balik ? -1 : 1) : k.no * 0.37 + 0.1,
            ],
            k.no * 4,
          );
          kel[2].jn.set([0, 0, 1, k.lok ? 7.92 : 10.46], k.bay * 4);
        }
    kel[2].isi = b;
    kel.forEach(k => {
      k.m.thinInstanceCount = k.isi;
      k.m.isVisible = k.isi > 0;
      k.m.thinInstanceBufferUpdated('jenis');
    });
  }
  const taruhUnit = (k, a, b) => {
    // a = titik bogi depan, b = belakang (di kepala rel)
    if (a[1] < -3e3 || b[1] < -3e3) {
      const M = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, a[0], -4000, a[2], 1];
      kel[k.lok ? 0 : 1].mt.set(M, k.no * 16);
      kel[2].mt.set(M, k.bay * 16);
      return;
    } // jauh di dalam terowongan (rel/index.js): kendaraan tidak digambar
    if (k.balik) [a, b] = [b, a];
    const d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
      l = Math.hypot(...d) || 1,
      x = d.map(e => e / l),
      h = Math.hypot(x[0], x[2]) || 1,
      z = [-x[2] / h, 0, x[0] / h],
      y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const m = [...x, 0, ...y, 0, ...z, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1];
    kel[k.lok ? 0 : 1].mt.set(m, k.no * 16);
    kel[2].mt.set(m, k.bay * 16);
  };
  const kirim = () => kel.forEach(k => k.m.thinInstanceBufferUpdated('matrix'));
  function tambah(susunan) {
    let s = 0;
    const unit = (FORMASI[susunan] || susunan).map((e, i) => {
      const [a, b, c] = e.split(':'),
        lok = a === 'lok',
        p = lok ? P_LOK : P_GER,
        k = {
          lok,
          balik: c === 'balik' || b === 'balik',
          cat: lok ? b : a,
          s: s + p / 2,
          bogi: lok ? 4.1 : 7,
          terang: lok ? 1 : 0.94 + 0.1 * ((i * 0.618) % 1),
        };
      s += p;
      return k;
    });
    const t = {
      unit,
      panjang: s,
      tampak: true,
      akhir: null,
      letak(jarakDepan, jalur) {
        t.d = jarakDepan;
        t.akhir = jalur;
        if (!t.tampak) return;
        for (const k of unit)
          taruhUnit(k, jalur(jarakDepan - k.s + k.bogi), jalur(jarakDepan - k.s - k.bogi));
        kirim();
      },
      tampil(y) {
        if (t.tampak === !!y) return;
        t.tampak = !!y;
        susun();
        for (const q of kereta) if (q.tampak && q.akhir) q.letak(q.d, q.akhir);
      }, // dipakai rel/index.js kalau ada: kereta yang sedang tidak lewat tidak membebani GPU
      buang() {
        kereta.splice(kereta.indexOf(t), 1);
        susun();
      },
    };
    kereta.push(t);
    susun();
    return t;
  }
  return {
    lok,
    gerbong: ger,
    bayangan: bay,
    udara: ud,
    hembus,
    bahan,
    set,
    tambah,
    kereta,
    segitiga: () => ({ lok: lok.getTotalIndices() / 3, gerbong: ger.getTotalIndices() / 3, bayangan: 2 }),
    siap: () => [lok, ger, bay].every(m => m.material.isReady(m, true)),
    buang() {
      scene.onBeforeRenderObservable.remove(mata);
      [lok, ger, bay, ud].forEach(m => m.dispose(false, true));
      derau.dispose();
    },
  };
}
window.Kereta = { pasang, FORMASI, P_LOK, P_GER, geoLok, geoGerbong };
