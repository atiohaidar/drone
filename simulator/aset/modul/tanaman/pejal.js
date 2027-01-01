// Pohon pejal: batang, dahan, dan tajuk jadi satu benda 3D yang sama di semua jarak, jadi bentuknya tidak berubah saat didekati.
// Bentuknya diambil dari pola pohon (pola.js): dahan besar apa adanya, gumpalan daun dikelompokkan jadi beberapa bulatan benjol.
import { ATLAS } from './data.js';
import { JENIS } from './jenis.js';
import { pola } from './pola.js';

const BULAT = 6, // bulatan tajuk per pohon
  BENJOL = 0.28, // 0 = bola mulus
  DAHAN = 0.06, // dahan yang lebih kecil dari ini tidak digambar (jari-jari, m)
  JAUH = 90; // lebih jauh dari ini segitiganya dikurangi. Titik-titiknya bagian dari yang halus, jadi siluetnya hampir sama

const norm = v => {
  const l = Math.hypot(...v) || 1;
  return v.map(e => e / l);
};

// bola dari segi dua puluh, dibelah `tingkat` kali
function bola(tingkat) {
  const t = 1.618,
    T = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ].map(norm);
  let S = [
    0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4,
    3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1,
  ];
  for (let n = 0; n < tingkat; n++) {
    const sudah = {},
      tengah = (a, b) => {
        const k = a < b ? a + ',' + b : b + ',' + a;
        if (sudah[k] == null) sudah[k] = T.push(norm(T[a].map((v, i) => v + T[b][i]))) - 1;
        return sudah[k];
      },
      baru = [];
    for (let i = 0; i < S.length; i += 3) {
      const [a, b, c] = S.slice(i, i + 3),
        ab = tengah(a, b),
        bc = tengah(b, c),
        ca = tengah(c, a);
      baru.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    S = baru;
  }
  return { T, S };
}

// kelompokkan gumpalan daun: mulai dari yang saling berjauhan, sisanya ikut yang terdekat
function kelompok(kartu, n) {
  const jarak = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2,
    pusat = [kartu.reduce((a, q) => (q.p[1] > a.p[1] ? q : a)).p];
  while (pusat.length < Math.min(n, kartu.length))
    pusat.push(
      kartu.reduce((a, q) =>
        Math.min(...pusat.map(p => jarak(p, q.p))) > Math.min(...pusat.map(p => jarak(p, a.p))) ? q : a,
      ).p,
    );
  const isi = pusat.map(() => []);
  for (const q of kartu) {
    let m = 0;
    for (let i = 1; i < pusat.length; i++) if (jarak(pusat[i], q.p) < jarak(pusat[m], q.p)) m = i;
    isi[m].push(q);
  }
  return isi
    .filter(k => k.length)
    .map(k => {
      const c = [0, 1, 2].map(i => k.reduce((a, q) => a + q.p[i], 0) / k.length),
        s = k.reduce((a, q) => a + q.s, 0) / k.length;
      return {
        c,
        r: [0, 1, 2].map(
          i => Math.sqrt(k.reduce((a, q) => a + (q.p[i] - c[i]) ** 2, 0) / k.length) * 1.15 + s * 0.8,
        ),
      };
    });
}

// satu bentuk: titik, arah permukaan, warna (a = 0 daun, 1 kulit kayu)
function bentuk(P, jenis, benih, halus) {
  const J = JENIS[jenis],
    pos = [],
    nor = [],
    war = [],
    idx = [],
    titik = (p, n, w, a) => {
      pos.push(...p);
      nor.push(...n);
      war.push(...w, a);
      return pos.length / 3 - 1;
    };
  const kulit = ATLAS.kulit.rgb,
    sisi = halus ? 7 : 4,
    kecil = Math.min(DAHAN, (J.batang[0] || DAHAN) * 0.4);
  for (const d of P.batang) {
    if ((d.r1 + d.r2) / 2 < kecil) continue;
    const u = norm(d.b.map((v, i) => v - d.a[i])),
      x = norm(Math.abs(u[1]) > 0.8 ? [0, u[2], -u[1]] : [-u[2], 0, u[0]]),
      y = [u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]],
      w = kulit.map((v, i) => v * d.w[i]),
      awal = pos.length / 3;
    for (let j = 0; j < sisi; j++) {
      const g = (j / sisi) * 6.2832,
        n = x.map((v, i) => v * Math.cos(g) + y[i] * Math.sin(g));
      titik(
        d.a.map((v, i) => v + n[i] * d.r1),
        n,
        w,
        1,
      );
      titik(
        d.b.map((v, i) => v + n[i] * d.r2),
        n,
        w,
        1,
      );
    }
    for (let j = 0; j < sisi; j++) {
      const a = awal + j * 2,
        b = awal + ((j + 1) % sisi) * 2;
      idx.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  const [tx, ty, tz, ta, tb] = P.tajuk,
    daftar = kelompok(P.kartu, BULAT);
  daftar.push({ c: [tx, ty, tz], r: [ta * 0.62, tb * 0.62, ta * 0.62] }); // isi tengah supaya tidak bolong
  const { T, S } = bola(halus ? 2 : 1);
  daftar.forEach(({ c, r }, b) => {
    const awal = pos.length / 3,
      f = benih * 1.7 + b * 2.9;
    for (const v of T) {
      const g =
          1 +
          BENJOL *
            (Math.sin(v[0] * 4.1 + f) * Math.sin(v[1] * 3.7 + f * 1.3) +
              0.7 * Math.sin(v[2] * 5.3 + f * 0.7) * Math.sin((v[0] + v[1]) * 4.7 + f)),
        p = v.map((e, i) => c[i] + e * r[i] * g),
        luar = norm([(p[0] - tx) / ta, (p[1] - ty) / tb, (p[2] - tz) / ta]),
        n = norm(v.map((e, i) => (e / r[i]) * r[0] * 0.6 + luar[i] * 0.4)),
        teduh = 0.86 + 0.2 * v[1] + 0.08 * Math.sin(b * 2.3 + benih);
      titik(
        p,
        n,
        J.rata.map(e => e * teduh),
        0,
      );
    }
    for (const i of S) idx.push(awal + i);
  });
  return { pos, nor, war, idx };
}

// lembar = pembuat mesh milik index.js, bahan = ShaderMaterial pejal
export function buatPejal(lembar, bahan) {
  let daftar = [],
    nomor = {};
  const buang = () => {
    for (const v of daftar) for (const l of v.tingkat || []) l.mesh.dispose();
    daftar = [];
    nomor = {};
  };
  return {
    buang,
    // catat satu pohon; hasilnya nomor bentuk yang dipakainya
    catat(jenis, np) {
      const k = jenis + np;
      if (nomor[k] == null) nomor[k] = daftar.push({ jenis, np, jumlah: 0 }) - 1;
      daftar[nomor[k]].jumlah++;
      return nomor[k];
    },
    // bangun mesh sesudah semua pohon dicatat
    siap() {
      for (const v of daftar) {
        const P = pola(v.jenis, v.np + 1);
        v.tingkat = [true, false].map(halus => {
          const g = bentuk(P, v.jenis, v.np, halus),
            mesh = lembar('pejal', g.pos, g.idx, bahan),
            data = new Float32Array(v.jumlah * 16);
          mesh.setVerticesData('normal', g.nor, false);
          mesh.setVerticesData('color', g.war, false, 4);
          mesh.thinInstanceSetBuffer('matrix', data, 16, false);
          return { mesh, data, n: 0 };
        });
      }
    },
    mesh: () => daftar.flatMap(v => (v.tingkat || []).map(l => l.mesh)),
    mulai() {
      for (const v of daftar) for (const l of v.tingkat) l.n = 0;
    },
    // dasar dan q = data pohon di index.js, sudut = putaran, jarak ke kamera
    tambah(id, dasar, q, sudut, jarak) {
      const l = daftar[id].tingkat[jarak < JAUH ? 0 : 1],
        a = l.data,
        e = l.n++ * 16,
        s = dasar[q + 3];
      a[e] = dasar[q];
      a[e + 1] = dasar[q + 1];
      a[e + 2] = dasar[q + 2];
      a[e + 3] = s;
      a[e + 4] = dasar[q + 4];
      a[e + 5] = dasar[q + 5];
      a[e + 6] = dasar[q + 6];
      a[e + 7] = s * dasar[q + 10];
      a[e + 8] = Math.cos(sudut);
      a[e + 9] = Math.sin(sudut);
    },
    kirim() {
      for (const v of daftar)
        for (const l of v.tingkat) {
          l.mesh.setEnabled(l.n > 0);
          if (!l.n) continue;
          l.mesh.thinInstanceCount = l.n;
          l.mesh.thinInstanceBufferUpdated('matrix');
        }
    },
  };
}
