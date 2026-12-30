// Tekstur butir tanah, rumput, dan rumpun padi.
import { acak, kemas, PETAK_PADI, RUMPUN } from './dasar.js';

function derau(n, f0, oktaf, turun, benih) {
  // derau halus yang bersambung di tepi, n x n
  const h = new Float32Array(n * n),
    r = acak(benih);
  let kuat = 1;
  for (let o = 0, f = f0; o < oktaf; o++, f *= 2, kuat *= turun) {
    const g = new Float32Array(f * f),
      i0 = new Int32Array(n),
      i1 = new Int32Array(n),
      w = new Float32Array(n);
    for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
    for (let i = 0; i < n; i++) {
      const q = (i * f) / n,
        k = Math.floor(q),
        t = q - k;
      i0[i] = k % f;
      i1[i] = (k + 1) % f;
      w[i] = t * t * (3 - 2 * t);
    }
    for (let y = 0, k = 0; y < n; y++) {
      const a = i0[y] * f,
        b = i1[y] * f,
        t = w[y];
      for (let x = 0; x < n; x++, k++) {
        const p = i0[x],
          q = i1[x],
          s = w[x],
          u = g[a + p] + (g[a + q] - g[a + p]) * s,
          l = g[b + p] + (g[b + q] - g[b + p]) * s;
        h[k] += (u + (l - u) * t) * kuat;
      }
    }
  }
  return h;
}
function butir(sun, n = 1024) {
  // rincian 4,6 m per ulangan, sudah disinari dari arah matahari
  const D = new Uint8Array(n * n * 4),
    r = acak(11),
    M = n - 1,
    sx = sun[0],
    sy = sun[1],
    sz = sun[2],
    R = new Float32Array(n * n).fill(0.2),
    K = new Float32Array(n * n).fill(0.12),
    low = derau(n, 5, 6, 0.55, 3);
  // rumput: rumpun helai menyebar dari tengah, tiap helai membawa bayangan tipis
  for (let t = 0; t < 2600; t++) {
    const cx = r() * n,
      cy = r() * n,
      a0 = r() * 6.283,
      besar = 0.5 + r() * 0.8,
      v0 = 0.45 + r() * 0.45,
      nh = (12 + r() * 14) | 0;
    for (let h = 0; h < nh; h++) {
      const a = a0 + h * 2.4 + r(),
        L = (14 + r() * 26) * besar,
        dx = Math.cos(a),
        dy = Math.sin(a),
        l = (r() - 0.5) * 0.03,
        x0 = cx + (r() - 0.5) * 16,
        y0 = cy + (r() - 0.5) * 16,
        v = v0 + r() * 0.3,
        w = r() < 0.5 ? 1 : 2;
      for (let q = 0; q < 2; q++)
        for (let s = 0; s < L; s++) {
          const u = s / L,
            b = l * s * s,
            x = x0 + dx * s - dy * b - (q ? 0 : sx * 5 * u),
            y = y0 + dy * s + dx * b - (q ? 0 : sz * 5 * u),
            c = q ? v * (0.5 + 0.6 * u) : -1;
          for (let k = 0; k < w; k++) {
            const j = (((y + k * dx) | 0) & M) * n + (((x - k * dy) | 0) & M);
            if (q) R[j] = c;
            else R[j] *= 0.82;
          }
        }
    }
  }
  // kerikil: batu bulat tidak rata, terang di sisi matahari, celah gelap
  for (let t = 0; t < 15000; t++) {
    const cx = r() * n,
      cy = r() * n,
      q = 3.2 + r() * r() * 6.5,
      p1 = r() * 6.28,
      p2 = r() * 6.28,
      v = 0.6 + r() * 0.5,
      m = Math.ceil(q * 1.25);
    for (let y = -m; y <= m; y++)
      for (let x = -m; x <= m; x++) {
        const a = Math.atan2(y, x),
          e = Math.hypot(x, y) / (q * (1 + 0.13 * Math.cos(2 * a + p1) + 0.09 * Math.cos(3 * a + p2)));
        if (e >= 1) continue;
        const z = Math.sqrt(1 - e * e),
          l = Math.max(0, (x / q) * sx * 0.8 + z * sy + (y / q) * sz * 0.8);
        K[(((cy + y) | 0) & M) * n + (((cx + x) | 0) & M)] = v * (0.3 + 0.75 * l) * (e > 0.86 ? 0.7 : 1);
      }
  }
  // tanah: gumpalan halus yang disinari miring
  const h = derau(n, 16, 6, 0.62, 5),
    T = new Float32Array(n * n),
    ox = Math.round(sx * 4),
    oz = Math.round(sz * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      T[i] = h[i] - h[((y + oz) & M) * n + ((x + ox) & M)] + 0.16 * h[i];
    }
  kemas(R, 0, D, 0.2);
  kemas(K, 1, D, 0.2);
  kemas(T, 2, D, 0.17);
  kemas(low, 3, D, 0.2);
  return D;
}
function padiRumpun(n = 2048) {
  // rumpun padi dilihat dari atas, digambar dengan kanvas. x = searah baris, tengah baris di kelipatan n/24
  const r = acak(41),
    px = n / PETAK_PADI[0],
    sb = n / PETAK_PADI[1],
    sr = n / RUMPUN,
    K = [0, 1].map(() => {
      const k = document.createElement('canvas');
      k.width = k.height = n;
      const x = k.getContext('2d');
      x.lineCap = 'round';
      return x;
    }),
    [M, R] = K;
  M.fillStyle = '#000';
  M.fillRect(0, 0, n, n);
  R.fillStyle = '#404040';
  R.fillRect(0, 0, n, n);
  const helai = (x, X, Y, a, p, l, w, t) => {
    const dx = Math.cos(a) * p * 1.25,
      dy = Math.sin(a) * p * 0.72;
    p *= 1.3;
    x.strokeStyle = w;
    x.lineWidth = (t * n) / 2048;
    for (const ox of X + p > n ? [0, -n] : X < p ? [0, n] : [0])
      for (const oy of Y + p > n ? [0, -n] : Y < p ? [0, n] : [0]) {
        x.beginPath();
        x.moveTo(X + ox, Y + oy);
        x.quadraticCurveTo(X + ox + dx * 0.5 - dy * l, Y + oy + dy * 0.5 + dx * l, X + ox + dx, Y + oy + dy);
        x.stroke();
      }
  };
  for (let b = 0; b < PETAK_PADI[1]; b++)
    for (let i = 0; i < RUMPUN; i++) {
      const X = (i * sr + (r() - 0.5) * 0.15 * px + n) % n,
        Y = (b * sb + (r() - 0.5) * 0.07 * px + n) % n,
        s = r() < 0.05 ? 0 : 0.6 + r() * 0.65;
      if (s) {
        for (let h = 0; h < 5; h++)
          helai(
            M,
            X,
            Y,
            r() * 6.283,
            (0.015 + r() * 0.02) * px * s,
            0,
            `rgb(255,${(70 + r() * 50) | 0},0)`,
            5,
          );
        for (let h = 0, m = (11 + r() * 8) | 0; h < m; h++)
          helai(
            M,
            X,
            Y,
            h * 2.4 + r(),
            (0.05 + r() * 0.085) * px * s,
            (r() - 0.5) * 0.5,
            `rgb(255,${(120 + r() * 135) | 0},0)`,
            1.4 + r() * 1.4,
          );
      }
      for (let h = 0; h < 20; h++) {
        const v = (90 + r() * 165) | 0;
        helai(
          R,
          X,
          Y,
          h * 2.4 + r(),
          (0.06 + r() * 0.1) * px,
          (r() - 0.5) * 0.5,
          `rgb(${v},${v},${v})`,
          1.6 + r() * 1.8,
        );
      }
    }
  R.globalCompositeOperation = 'multiply';
  R.fillStyle = '#00f';
  R.fillRect(0, 0, n, n);
  M.globalCompositeOperation = 'lighter';
  M.drawImage(R.canvas, 0, 0);
  R.canvas.width = R.canvas.height = 256;
  R.imageSmoothingQuality = 'high';
  R.drawImage(M.canvas, 0, 0, 256, 256);
  const d = R.getImageData(0, 0, 256, 256).data,
    m = [0, 0, 0];
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k] / 255 / 65536;
  return { kanvas: M.canvas, rata: m };
}

export { derau, butir, padiRumpun };
