// Tekstur batu balas, bantalan, dan rel.
import { campur, jepit, halus } from './jalur.js';
import { acak, TR, JARAK, ULANG, LEBAR, dadu, B, PI, SEPUR, KEPALA, YBANTAL, YBALAS } from './dasar.js';
import { jaringDekat } from './badan.js';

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
      AL[o] = 0.76 + 0.26 * (a2[o] * 0.5 + k2[o] * 0.5) + 0.12 * a4[o] + 0.1 * k3[o] + 0.1 * z - 0.1 * e * m;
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
          h = dasar + R * (Math.min(0.42 + 0.16 * Math.cos(t - ph) * l, (1 - l) * 1.5) - 0.06) + k3[o] * 1.2;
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

export { teksturRel, hitungan };
