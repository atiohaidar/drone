// Bukit di luar peta, lantai keras, dan warna lahan.
import { acak, N, SEL, halus } from './dasar.js';
import { derau } from './tekstur.js';

// tinggi punggung bukit menurut arah, 4096 arah: fraktal bergerigi, lapis terjauh punya beberapa gunung kerucut, lapis terdekat bertepi pucuk pohon
function bukit(n = 4096) {
  const D = new Uint8Array(n * 4),
    der = (f0, o, t, b) => {
      const h = new Float32Array(n),
        r = acak(b);
      let k = 1,
        s = 0;
      for (let q = 0, f = f0; q < o; q++, f *= 2, s += k, k *= t) {
        const g = Float32Array.from({ length: f }, () => r() * 2 - 1);
        for (let i = 0; i < n; i++) {
          const p = (i * f) / n,
            a = p | 0,
            u = p - a,
            w = u * u * (3 - 2 * u);
          h[i] += (g[a % f] + (g[(a + 1) % f] - g[a % f]) * w) * k;
        }
      }
      return h.map(v => v / s);
    };
  const j = der(9, 9, 0.52, 201),
    t = der(13, 9, 0.52, 202),
    d = der(17, 7, 0.5, 203),
    pk = der(700, 3, 0.7, 204),
    br = der(14, 3, 0.5, 205),
    tj = der(90, 5, 0.62, 206),
    halusi = v => (v < 0.6 ? v : 0.6 + 0.36 * (1 - Math.exp(-(v - 0.6) / 0.36))),
    G = [
      [0.13, 0.62, 0.085],
      [0.335, 0.82, 0.1],
      [0.4, 0.5, 0.07],
      [0.71, 0.72, 0.11],
      [0.88, 0.45, 0.08],
    ],
    b = v => Math.max(0, Math.min(255, v * 255));
  for (let i = 0, k = 0; i < n; i++, k += 4) {
    const u = i / n;
    let g = 0;
    for (const [c, h, l] of G) {
      let q = Math.abs(u - c);
      q = Math.min(q, 1 - q) / l;
      if (q < 1) g = Math.max(g, h * (1 - q) ** 1.7 * (1 + j[i] * 0.35 * q));
    }
    const near = Math.max(0, 0.34 + d[i] * 1.05);
    D[k] = b(Math.min(0.93, Math.max(0.16 + j[i] * 0.42, g + j[i] * 0.1)));
    const tg = 0.4 + t[i] * 1.05 + tj[i] * 0.1;
    D[k + 1] = b(halusi(tg));
    D[k + 2] = b(halusi(near));
    D[k + 3] = b(halusi(near) + (near > 0.02 ? (0.03 + pk[i] * 0.05) * (0.6 + br[i]) : 0));
  }
  return D;
}

// Serasah cokelat di lantai hutan dan bercak tanah gundul di padang, dilukis sekali di atas foto tanah, jadi tidak ada biaya per bingkai
function lantai(foto, kelas) {
  const m = document.createElement('canvas'),
    k = document.createElement('canvas');
  m.width = m.height = N;
  k.width = foto.width;
  k.height = foto.height;
  const x = m.getContext('2d'),
    y = k.getContext('2d'),
    I = x.createImageData(N, N),
    D = I.data,
    a = derau(N, 40, 5, 0.62, 401),
    b = derau(N, 90, 4, 0.6, 402);
  for (let i = 0, j = 0; i < N * N; i++, j += 4) {
    const q = kelas[i];
    if (q === 4) {
      const u = Math.max(0, Math.min(1, 0.62 + a[i] * 0.75)),
        v = b[i] * 26;
      D[j] = 104 + v;
      D[j + 1] = 84 + v;
      D[j + 2] = 54 + v * 0.8;
      D[j + 3] = u * 205;
    } else if (q === 3) {
      const u = a[i] * 0.8 + b[i] * 0.45,
        t = Math.max(0, Math.min(1, (u - 0.22) * 2.6)),
        h = Math.max(0, Math.min(1, (-u - 0.18) * 2));
      if (t > 0) {
        D[j] = 150;
        D[j + 1] = 124;
        D[j + 2] = 84;
        D[j + 3] = t * 125;
      } else {
        D[j] = 78;
        D[j + 1] = 98;
        D[j + 2] = 42;
        D[j + 3] = h * 120;
      }
    }
  }
  x.putImageData(I, 0, 0);
  y.drawImage(foto, 0, 0);
  y.imageSmoothingQuality = 'high';
  y.drawImage(m, 0, 0, k.width, k.height);
  return createImageBitmap(k, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
}

// Kelas 9, 10, 11 dari kelas.png. Kebun dibelah jadi petak 20 sampai 45 m; tiap petak berguludan searah kontur sendiri dan, kalau miring, berundak 0,25 sampai 0,9 m (tanahnya sungguh berundak, H diubah di tempat).
// Hasil: D untuk lahanT (kebun, alang, hutan, arah), kb = bobot kebun halus, ar = arah tiap sel (0..255). kelas diubah ke kelas lama yang paling dekat (0, 3, 4) supaya modul lain tidak perlu tahu
function siapkanLahan(kelas, H) {
  const n2 = N * N,
    ada = [9, 10, 11].map(k => kelas.includes(k));
  if (!ada.some(Boolean)) return null;
  const W = [0, 1, 2].map(() => new Float32Array(n2)),
    D = new Uint8Array(n2 * 4),
    ar = new Uint8Array(n2),
    ac = (a, b) => {
      const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
      return s - Math.floor(s);
    };
  for (let i = 0; i < n2; i++) if (kelas[i] > 8 && kelas[i] < 12) W[kelas[i] - 9][i] = 1;
  if (ada[0]) {
    const US = 36,
      no = new Int32Array(n2),
      Hs = halus(Float32Array.from(H), N, 7),
      P = new Map();
    for (let y = 1; y < N - 1; y++)
      for (let x = 1; x < N - 1; x++) {
        const i = y * N + x;
        if (kelas[i] !== 9) continue;
        const a = Math.floor(x / US),
          b = Math.floor(y / US);
        let d = 1e9,
          id = 0;
        for (let q = b - 1; q <= b + 1; q++)
          for (let p = a - 1; p <= a + 1; p++) {
            const e = Math.max(
              Math.abs((p + 0.2 + 0.6 * ac(p, q)) * US - x),
              Math.abs((q + 0.2 + 0.6 * ac(q + 9, p)) * US - y) * 1.15,
            );
            if (e < d) {
              d = e;
              id = (q + 2) * 64 + p + 3;
            }
          }
        no[i] = id;
        let k = P.get(id);
        if (!k) P.set(id, (k = { n: 0, gx: 0, gz: 0, st: 0, a: 0 }));
        k.n++;
        k.gx += (Hs[i + 1] - Hs[i - 1]) / (2 * SEL);
        k.gz += (Hs[i + N] - Hs[i - N]) / (2 * SEL);
      }
    for (const [id, k] of P) {
      k.gx /= k.n;
      k.gz /= k.n;
      const m = Math.hypot(k.gx, k.gz);
      k.a =
        Math.round(
          ((m > 0.03 ? Math.atan2(k.gz, k.gx) + (ac(id, 3) - 0.5) * 0.16 : ac(id, 4) * 6.283) / 6.2831853) *
            255,
        ) & 255;
      k.st = m > 0.05 ? Math.max(0.25, Math.min(0.9, m * 4.4)) : 0;
    }
    const tp = new Float32Array(n2);
    for (let i = N; i < n2 - N; i++)
      if (no[i]) {
        tp[i] =
          no[i + 1] === no[i] && no[i + N] === no[i] && no[i - 1] === no[i] && no[i - N] === no[i] ? 1 : 0;
        ar[i] = P.get(no[i]).a;
        if (!tp[i]) W[0][i] = 0.45;
      }
    halus(tp, N, 2);
    const lama = Float32Array.from(H);
    for (let i = 0; i < n2; i++)
      if (no[i]) {
        const s = P.get(no[i]).st;
        if (!s) continue;
        const h = Hs[i] / s,
          b = Math.floor(h),
          f = h - b,
          t = Math.max(0, Math.min(1, (f - 0.7) / 0.3)),
          w = Math.max(0, Math.min(1, tp[i] * 1.6 - 0.4));
        H[i] = lama[i] + ((b + 0.22 * f + 0.78 * t * t * (3 - 2 * t) - 0.11) * s - lama[i]) * w;
      }
  }
  W.forEach(w => halus(w, N));
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    D[j] = W[0][i] * 255;
    D[j + 1] = W[1][i] * 255;
    D[j + 2] = W[2][i] * 255;
    D[j + 3] = ar[i];
    const k = kelas[i];
    if (k > 8) kelas[i] = k === 9 ? 0 : k === 10 ? 3 : 4;
  }
  return { D, kb: W[0], ar };
}

export { bukit, lantai, siapkanLahan };
