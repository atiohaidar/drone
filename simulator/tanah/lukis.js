// Melukis warna dan tinggi sawah, halaman, dataran, dan hutan dari kelas.png.
import { UK, N, SEL, halus, acak, DT } from './dasar.js';
import { derau } from './tekstur.js';

// Warna sawah dari kelas dan petak saja, supaya petak tetap jelas dengan foto apa pun. Tiap petak satu warna (zaitun, hijau, cokelat, berair), pematang tipis di batas antar petak.
// Pita pematang di kelas.png lebarnya 1 sampai 6 m dan bertangga, jadi di sini dirapikan: batas petak dihaluskan di bawah ukuran sel, tiap petak dibuat rata air, pematang dan tebingnya dibentuk ulang. H, kelas, dan petak diubah di tempat,
// jadi T.tinggi, T.kelas, padi 3D, dan gambar tetap cocok satu sama lain.
const LEBAR = 0.41; // setengah lebar pematang (m)
// Dua babak: bentuk petak, tinggi tanah, dan jarak ke pematang dihitung selagi foto tanah masih diunduh; warnanya menyusul begitu fotonya datang (yield)
function* lukisSawah(kelas, petak, H, sun, NW, lum, cerah) {
  // lum = lahan.lumpur di paket: warna petak yang baru dibajak (tanpa itu warnanya seperti semula). cerah = lahan.cerah: { warna, pematang, lebar } untuk petak yang ratanya (R kelas petak) di atas .68

  const n2 = N * N,
    no = new Int32Array(n2),
    basah = new Float32Array(n2),
    J = new Float32Array(n2).fill(99),
    st = new Int32Array(n2),
    wil = new Uint8Array(n2),
    P = [[0, 0, 0, 0, 1e9, 0, 0]],
    ac = (a, b) => {
      let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 77, 0xc2b2ae35);
      t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
      return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
    };
  for (let i = 0, id = 0; i < n2; i++) {
    if (kelas[i] !== 1 || no[i]) continue;
    id++;
    let a = 0,
      b = 1,
      t = 0;
    st[0] = i;
    no[i] = id; // satu petak = titik sawah yang bersambungan
    while (a < b) {
      const k = st[a++],
        x = k % N,
        j = k * 4;
      t += petak[j];
      for (const q of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N])
        if (q >= 0 && q < n2 && kelas[q] === 1 && !no[q]) {
          no[q] = id;
          st[b++] = q;
        }
    }
    const h = [];
    for (let k = 0, l = Math.max(1, b >> 6); k < b; k += l) h.push(H[st[k]]);
    h.sort((a, b) => a - b);
    P.push([0, 0, 0, 0, b, h[h.length >> 1], st[b >> 1], t]);
  } // tinggi air = tinggi tengah petak
  const asal = no.slice(),
    pA = new Int32Array(n2);
  // petak terdekat merambat ke pita pematang
  const Q = new Float32Array(n2);
  for (let i = 0; i < n2; i++) {
    if (P[no[i]][4] < 34) no[i] = 0;
    Q[i] = no[i] ? 0 : 1e6;
  }
  const sapu = petakSaja => {
    for (let arah = 0; arah < 2; arah++)
      for (let k = 0; k < n2; k++) {
        const i = arah ? n2 - 1 - k : k,
          x = i % N,
          y = (i / N) | 0,
          s = arah ? 1 : -1,
          x1 = x + s,
          y1 = y + s;
        const c = (q, w) => {
          if (!petakSaja) {
            if (J[q] + w < J[i]) J[i] = J[q] + w;
          } else if (Q[q] + w < Q[i]) {
            Q[i] = Q[q] + w;
            no[i] = no[q];
          }
        };
        if (x1 >= 0 && x1 < N) c(i + s, 1);
        if (y1 >= 0 && y1 < N) {
          c(i + s * N, 1);
          if (x1 >= 0 && x1 < N) c(i + s * N + s, 1.414);
          if (x - s >= 0 && x - s < N) c(i + s * N - s, 1.414);
        }
      }
  };
  sapu(true);
  const ik = new Int32Array(n2);
  for (let i = 0; i < n2; i++) {
    ik[i] = no[i] && (Q[i] === 0 || (Q[i] < 7 && (kelas[i] === 2 || kelas[i] === 1))) ? no[i] : 0;
    wil[i] = ik[i] ? 1 : 0;
  }
  for (let y = 0, i = 0; y < N; y++)
    for (let x = 0; x < N; x++, i++)
      if ((x < N - 1 && ik[i + 1] !== ik[i]) || (y < N - 1 && ik[i + N] !== ik[i])) J[i] = 0;
  sapu(false);
  // jarak halus ke batas petak: tiap petak dikaburkan lebar 1,1 sel, batasnya di tempat dua petak terkuat sama kuat, selisihnya diubah kembali jadi meter. Hasil: M = [meter, petak ini, petak seberang]
  const RB = 3,
    SG = 1.1,
    bb = new Float64Array(16),
    nm = new Int32Array(16),
    M = [4, 0, 0];
  const tepi = (u, v, jauh = 5) => {
    const x0 = Math.max(0, Math.min(N - 1, Math.round(u))),
      y0 = Math.max(0, Math.min(N - 1, Math.round(v))),
      c = ik[y0 * N + x0];
    M[0] = 4;
    M[1] = M[2] = c;
    if (J[y0 * N + x0] > jauh) return;
    let n = 0,
      s = 0;
    for (let y = Math.max(0, y0 - RB); y <= Math.min(N - 1, y0 + RB); y++)
      for (let x = Math.max(0, x0 - RB); x <= Math.min(N - 1, x0 + RB); x++) {
        const l = ik[y * N + x],
          w = GX[Math.min(1023, (((x - u) * (x - u) + (y - v) * (y - v)) * 40) | 0)];
        let k = 0;
        while (k < n && nm[k] !== l) k++;
        if (k === n) {
          if (n > 15) continue;
          nm[n] = l;
          bb[n++] = 0;
        }
        bb[k] += w;
        s += w;
      }
    let a = 0,
      b = -1;
    for (let k = 1; k < n; k++)
      if (bb[k] > bb[a]) {
        b = a;
        a = k;
      } else if (b < 0 || bb[k] > bb[b]) b = k;
    M[1] = nm[a];
    if (b < 0) return;
    M[2] = nm[b];
    const d = (bb[a] - bb[b]) / s;
    if (d > 0.985) return;
    const q = Math.log(1 - d * d),
      t = 4.3307 + q / 2;
    M[0] = SG * 1.4142 * Math.sqrt(Math.sqrt(t * t - q / 0.147) - t) * SEL;
  };
  const GX = Float64Array.from({ length: 1024 }, (_, i) => Math.exp(-(i + 0.5) / 40 / (2 * SG * SG))),
    hl = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
  const d1 = derau(N, 48, 4, 0.6, 61),
    d2 = derau(N, 160, 3, 0.7, 62);
  // tanah: petak rata, pematang setinggi 16 sampai 26 cm di atas petak yang lebih tinggi, tebing turun ke petak yang lebih rendah
  for (let y = 0, i = 0; y < N; y++)
    for (let x = 0; x < N; x++, i++) {
      if (!ik[i]) continue;
      tepi(x, y);
      const a = M[1] || ik[i],
        p = P[a],
        l = p[5],
        j = p[6] * 4;
      if (!M[2]) {
        const t = hl(0.3, 2, M[0]);
        H[i] += (l - H[i]) * t;
      } else {
        const o = P[M[2]][5];
        H[i] =
          Math.abs(l - o) > 3
            ? H[i]
            : l +
              (Math.max(l, o) + 0.16 + 0.1 * ac(Math.min(a, M[2]), Math.max(a, M[2])) - l) *
                (1 - hl(0.15, 1.02, M[0]));
      }
      const t = M[0] < 0.8 ? 2 : 1;
      if (t === 1 && kelas[i] !== 1) {
        petak[i * 4] = petak[j];
        petak[i * 4 + 1] = petak[j + 1];
        petak[i * 4 + 2] = petak[j + 2];
      }
      kelas[i] = t;
      pA[i] = a;
    }
  const arah = arahDominan(
      halus(
        Float32Array.from(kelas, k => (k === 1 ? 1 : 0)),
        N,
      ),
    ),
    ca = Math.cos(arah),
    sa = Math.sin(arah),
    d3 = derau(512, 72, 4, 0.85, 63),
    TAU = 6.2832;
  const RG = P.map((p, i) => {
    const X = (p[6] % N) * SEL,
      Z = ((p[6] / N) | 0) * SEL,
      u = ac(i, 11);
    return [
      TAU / (2.1 + 0.9 * u),
      TAU / (6 + 6 * ac(i, 12)),
      X * ca + Z * sa,
      ac(i, 13) < 0.34 ? 1 : 0,
      u,
      ac(i, 14) * TAU,
      0.5 + ac(i, 15),
    ];
  }); // per petak: jarak larikan, jarak lintasan bajak, tengah petak, ada bekas roda atau tidak
  const nk = new Float32Array(n2);
  for (let i = 0; i < n2; i++) if (ik[i]) nk[i] = Math.max(0, H[i] - P[no[i]][5]);
  const L = new Float32Array(n2),
    sx = Math.sign(sun[0]) * (Math.abs(sun[0]) > 0.2 ? 1 : 0),
    sy = Math.sign(sun[2]) * (Math.abs(sun[2]) > 0.2 ? 1 : 0);
  for (let y = 1; y < N - 1; y++)
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x,
        nx = (H[i - 1] - H[i + 1]) / (2 * SEL),
        nz = (H[i - N] - H[i + N]) / (2 * SEL),
        l = (nx * sun[0] + sun[1] + nz * sun[2]) / Math.sqrt(1 + nx * nx + nz * nz) / sun[1];
      L[i] = 0.8 * (Math.max(0.3, Math.min(1.4, l)) - 1);
    }
  const D = new Uint8Array(NW * NW * 4),
    sk = N / NW,
    JT = new Float32Array(NW * NW).fill(5),
    LB = new Int32Array(NW * NW);
  const dekat = (x, y) => Math.min(N - 1, ((y + 0.5) * sk) | 0) * N + Math.min(N - 1, ((x + 0.5) * sk) | 0);
  for (let y = 0, k = 0; y < NW; y++)
    for (let x = 0; x < NW; x++, k++) {
      const i = dekat(x, y);
      if (Q[i] > 12) continue;
      tepi((x + 0.5) * sk - 0.5, (y + 0.5) * sk - 0.5, 3);
      JT[k] = M[0];
      LB[k] = M[1] || M[2] || no[i];
    }
  const foto = yield,
    HJ = new Float64Array(P.length);
  for (let i = 0, j = 0; i < n2; i++, j += 4)
    if (asal[i]) HJ[asal[i]] += foto[j + 1] - Math.max(foto[j], foto[j + 2]);
  for (let id = 1; id < P.length; id++) {
    const p = P[id],
      b = p[4];
    let t = p[7],
      hj = HJ[id];
    t /= b * 255;
    hj /= b * 255;
    const u = ac(id, 1),
      r = ac(id, 2),
      g = ac(id, 3),
      rapat = hj > 0.13 && t > 0.3,
      bs = rapat ? 0 : t < 0.32 ? 0.65 + 0.35 * u : u < 0.16 ? 0.55 + 2.5 * u : u < 0.5 ? 0.28 : 0.05,
      T = 1 + (r - 0.5) * 0.26,
      w2 = ac(id, 5);
    let c = rapat
      ? [0.285 + 0.06 * w2, 0.42 + 0.03 * g, 0.14 + 0.03 * g]
      : [0.37 + 0.05 * g, 0.45 - 0.01 * g, 0.165 + 0.05 * g];
    if (!rapat && g < 0.3) c = [0.31, 0.45, 0.14];
    else if (!rapat && w2 > 0.84) c = [0.46, 0.47, 0.18];
    else if (!rapat && w2 < 0.1) c = [0.45, 0.45, 0.235];
    const air = r < 0.5 ? [0.45, 0.445, 0.32] : [0.43, 0.455, 0.3];
    c = c.map((v, k) => {
      v += (air[k] - v) * Math.min(1, bs * 1.15);
      if (!rapat) v += ([0.385, 0.455, 0.19][k] - v) * 0.15;
      return v * 1.1 * (1 + (T - 1) * 0.8);
    });
    let bs1 = bs;
    if (lum && t < 0.36) {
      const j = t < 0.12 ? 0 : t < 0.25 ? 1 : 2;
      bs1 = [1, 0.5, 0.04][j];
      c = [
        [0.4, 0.385, 0.33],
        [0.44, 0.37, 0.29],
        [0.48, 0.4, 0.25],
      ][j].map(v => v * (0.88 + 0.24 * g));
    } // berair, lumpur, atau jerami kering
    if (cerah && t > 0.68) {
      const w = cerah.warna,
        v = w[Math.min(w.length - 1, (u * w.length) | 0)];
      c = v.map(q => q * (0.94 + 0.12 * g));
      bs1 = 0.03;
      p[8] = 1;
    }
    p[0] = c[0];
    p[1] = c[1];
    p[2] = c[2];
    p[3] = bs1;
  }
  for (let i = 0; i < n2; i++)
    if (ik[i]) {
      const p = P[pA[i]];
      basah[i] =
        p[3] > 0.1
          ? Math.max(
              0.04,
              Math.min(
                1,
                p[3] -
                  hl(0.05, 0.75, d1[i] + d2[i] * 0.3) * 0.4 +
                  hl(0.05, 0.75, -d1[i] - d2[i] * 0.3) * 0.25,
              ),
            )
          : p[3];
    } // air tidak rata: ada bagian yang kering dan yang tergenang
  const KUN = [0.42, 0.45, 0.19],
    LUM = lum || [0.4, 0.4, 0.25],
    GER = [0.3, 0.41, 0.13, 0.42, 0.42, 0.18],
    PMA = [0.4, 0.455, 0.21],
    PMB = [0.14, 0.08, 0.11];
  const LB1 = LEBAR + (lum ? 0.15 : 0),
    o = sy * NW + sx,
    lo = (Math.hypot(sx, sy) * 2 * UK) / NW || 1;
  for (let y = 0, j = 0, q = 0; y < NW; y++) {
    const v = Math.max(0, Math.min(N - 1.001, (y + 0.5) * sk - 0.5)),
      y0 = v | 0,
      fy = v - y0;
    for (let x = 0; x < NW; x++, j += 4, q++) {
      const lb = LB[q];
      if (!lb) {
        D[j] = 100;
        D[j + 1] = 108;
        D[j + 2] = 55;
        D[j + 3] = 255;
        continue;
      }
      const u = Math.max(0, Math.min(N - 1.001, (x + 0.5) * sk - 0.5)),
        x0 = u | 0,
        fx = u - x0,
        i = y0 * N + x0,
        a = (1 - fx) * (1 - fy),
        b = fx * (1 - fy),
        c = (1 - fx) * fy,
        d = fx * fy,
        f = A => A[i] * a + A[i + 1] * b + A[i + N] * c + A[i + N + 1] * d,
        W = P[lb],
        e = f(d1),
        h = f(d2),
        naik = f(H) - W[5];
      let jr = JT[q];
      if (naik > 0.3 && jr < 3) jr = Math.min(jr, Math.max(0, LEBAR + (0.36 - naik) * 1.6)); // tebing teras ikut berumput sampai kakinya
      const mt = q > NW && q < NW * NW - NW ? Math.max(-1, Math.min(1, (JT[q + o] - JT[q - o]) / lo)) : 0,
        LBR = W[8] ? cerah.lebar : LB1,
        p = hl(LBR + 0.2, LBR - 0.16, jr + h * 0.05),
        kaki = Math.max(0, 1 - Math.abs(jr - LEBAR - 0.2) / 0.28),
        l = 1 + f(L) + p * mt * (mt > 0 ? 0.16 : 0.2) + kaki * Math.min(0, mt) * 0.15; // mt = pematang menghadap matahari atau membelakanginya
      const tb = Math.max(0, Math.min(1, (e * 0.8 + h * 0.35 - 0.18) * 1.6)) * 0.5,
        lp = 1 + h * 0.06 + e * 0.07,
        kr = hl(0.25, 0.95, 0.5 + e * 0.6 + h * 0.5); // tb = gerombol hijau dalam petak, p = pematang, kaki = lumpur basah, kr = kering
      // ragam petak: larikan tanam, lintasan bajak, bercak tumbuh, tepi lebih subur, bekas roda, dan lumpur basah tipis. Semuanya di gambar ini, jadi tidak ada biaya per bingkai
      const G = RG[lb],
        X = ((x + 0.5) * UK) / NW,
        Z = ((y + 0.5) * UK) / NW,
        m3 = d3[(y & 511) * 512 + (x & 511)],
        rx = X * ca + Z * sa + h * 0.5 + e * 0.7,
        rt = Z * ca - X * sa,
        hijau = W[3] < 0.06,
        sb = Math.max(0, 1 - Math.abs(jr - 1.3) / 0.9);
      let rg =
          1 +
          Math.sin(rx * G[0] + G[5]) * (0.045 + 0.05 * hl(-0.4, 0.5, h)) * G[6] +
          Math.sin(rx * G[1]) * 0.035 +
          m3 * 0.07 +
          d2[(((y >> 1) + 377) & 1023) * N + (((x >> 1) + 211) & 1023)] * 0.07 -
          sb * 0.06,
        lm = hl(0.12, 0.6, -e * 0.9 - m3 * 0.35 - h * 0.3) * (hijau ? 0.1 : 0.24);
      if (G[3]) {
        const q = rx - G[2] + Math.sin(rt * 0.045 + G[5]) * 2.2 + Math.sin(rt * 0.017) * 3,
          w = Math.abs(Math.abs(q) - 0.82);
        lm = Math.max(lm, hl(0.62, 0.16, w) * hl(-0.55, 0.1, h + m3 * 0.6) * 0.28);
      }
      const kn = hijau
        ? hl(0.12, 0.6, m3 * 0.35 + d2[((y >> 2) & 1023) * N + ((x >> 2) & 1023)] * 0.9) * 0.22
        : 0; // bagian menguning atau rebah
      const kk = lp * (1 - 0.1 * kaki) * rg,
        tj = Math.max(tb, 0.5 * hl(0.18, 0.6, -e - h * 0.3)) * (W[3] > 0.1 ? (lum ? 0.3 : 0.7) : 0.55),
        c1 = e > 0 ? 0 : 3;
      for (let k = 0; k < 3; k++) {
        let s = W[k] * kk;
        s += (KUN[k] * rg - s) * (W[8] ? 0 : kn);
        s += (LUM[k] - s) * (W[8] ? lm * 0.2 : lm);
        const w = s + (GER[c1 + k] - s) * (W[8] ? tj * 0.3 : tj),
          g = W[8] ? cerah.pematang[k] : PMA[k] + PMB[k] * kr;
        D[j + k] = Math.max(0, Math.min(255, (w + (g - w) * p) * l * 255));
      }
      D[j + 3] = Math.min(255, jr * 63.75);
    }
  }
  return { D, basah, wil, nk, arah };
}
// Lukisan halaman dari atas: pelat beton berdebu, tambalan, jejak ban, oli, tumpahan semen, retak berumput. Kanal A = rendahnya permukaan (di atas .5 tergenang, sedikit di bawahnya lembap)
function lukisHalaman([, , lb, pj], gedung, x0, z0, n) {
  const r = acak(77),
    kv = (w, h) => {
      const k = document.createElement('canvas');
      k.width = w;
      k.height = h;
      return k.getContext('2d', { willReadFrequently: true });
    },
    x = kv(n, n),
    a = kv(n >> 2, n >> 2),
    TAU = 6.2832;
  x.setTransform(n / lb, 0, 0, n / pj, 0, 0);
  a.setTransform(n / 4 / lb, 0, 0, n / 4 / pj, 0, 0);
  const w = (c, t) => `rgba(${c.map(v => (v * 255) | 0).join(',')},${t})`,
    noda = (g, X, Y, R, c, t, e = 1, s = 0) => {
      g.save();
      g.translate(X, Y);
      g.rotate(s);
      g.scale(1, e);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, R);
      q.addColorStop(0, w(c, t));
      q.addColorStop(0.55, w(c, t * 0.75));
      q.addColorStop(1, w(c, 0));
      g.fillStyle = q;
      g.beginPath();
      g.arc(0, 0, R, 0, TAU);
      g.fill();
      g.restore();
    };
  x.fillStyle = w([0.645, 0.625, 0.575], 1);
  x.fillRect(0, 0, lb, pj);
  // pelat 6 x 5 m, tiap pelat beda umur; sebagian ditambal beton baru atau aspal
  const PX = 6,
    PY = 5;
  for (let j = 0; j * PY < pj; j++)
    for (let i = 0; i * PX < lb; i++) {
      const u = r(),
        v = (r() - 0.5) * 0.1;
      x.fillStyle = w(
        u < 0.07
          ? [0.7, 0.69, 0.65]
          : u < 0.1
            ? [0.52, 0.51, 0.48]
            : [0.645 + v * 0.7, 0.625 + v * 0.7, 0.575 + v * 0.65],
        u < 0.12 ? 0.55 : 0.7,
      );
      x.fillRect(i * PX, j * PY, PX, PY);
      if (r() < 0.13) {
        x.fillStyle = w(r() < 0.6 ? [0.69, 0.68, 0.64] : [0.5, 0.49, 0.465], 0.6);
        x.fillRect(i * PX + r() * 3, j * PY + r() * 2.5, 1.2 + r() * 2.6, 1 + r() * 2.2);
      }
    }
  x.lineCap = 'round';
  for (let k = 0; k < 2; k++)
    for (let i = 0; i * (k ? PY : PX) < (k ? pj : lb); i++)
      for (let s = 0; s < (k ? lb : pj); s += 2.5) {
        x.strokeStyle =
          r() < 0.16 ? w([0.3, 0.34, 0.16], 0.5 + r() * 0.4) : w([0.27, 0.25, 0.22], 0.2 + r() * 0.4);
        x.lineWidth = 0.05 + r() * 0.06;
        const p = i * (k ? PY : PX),
          d = () => (r() - 0.5) * 0.06;
        x.beginPath();
        if (k) {
          x.moveTo(s, p + d());
          x.lineTo(s + 2.5, p + d());
        } else {
          x.moveTo(p + d(), s);
          x.lineTo(p + d(), s + 2.5);
        }
        x.stroke();
      }
  for (let i = 0; i < 170; i++) {
    let X = r() * lb,
      Y = r() * pj,
      s = r() * TAU;
    x.strokeStyle = w(r() < 0.25 ? [0.29, 0.33, 0.15] : [0.26, 0.24, 0.21], 0.18 + r() * 0.2);
    x.lineWidth = 0.03 + r() * 0.05;
    x.beginPath();
    x.moveTo(X, Y);
    for (let k = 3 + r() * 9; k > 0; k--) {
      s += (r() - 0.5) * 1.3;
      X += Math.cos(s) * 0.7;
      Y += Math.sin(s) * 0.7;
      x.lineTo(X, Y);
    }
    x.stroke();
  }
  // debu tanah kekuningan mengendap berkelompok, tebal di pinggir dan di kaki gedung
  for (let i = 0; i < 420; i++) {
    const X = r() * lb,
      Y = r() * pj,
      t = r();
    noda(
      x,
      X,
      Y,
      3 + r() * 12,
      t < 0.7 ? [0.7, 0.655, 0.55] : t < 0.85 ? [0.58, 0.53, 0.44] : [0.74, 0.72, 0.68],
      0.05 + r() * 0.09,
      0.35 + r() * 0.6,
      r() * 3,
    );
  }
  for (let i = 0; i < 260; i++) {
    const s = r() < 0.5,
      X = s ? r() * lb : r() < 0.5 ? r() * 5 : lb - r() * 5,
      Y = s ? (r() < 0.5 ? r() * 5 : pj - r() * 5) : r() * pj;
    noda(x, X, Y, 2 + r() * 5, r() < 0.35 ? [0.4, 0.44, 0.23] : [0.58, 0.52, 0.41], 0.12 + r() * 0.15);
  }
  for (let j = 0; j < pj; j += 1.5)
    for (let i = 0; i < lb; i += 1.5)
      if (
        !gedung(x0 + i, z0 + j) &&
        (gedung(x0 + i + 2, z0 + j) ||
          gedung(x0 + i - 2, z0 + j) ||
          gedung(x0 + i, z0 + j + 2) ||
          gedung(x0 + i, z0 + j - 2))
      )
        noda(x, i, j, 1.4 + r() * 1.6, [0.44, 0.41, 0.35], 0.07 + r() * 0.09);
  // jalur truk: dari gerbang (sisi selatan) berputar mengelilingi halaman. Tiap lintasan sepasang jejak, banyak yang bertumpuk sehingga jalurnya tampak terpoles
  const J = [
    [
      [0.38, 1.02],
      [0.37, 0.8],
      [0.42, 0.62],
      [0.37, 0.42],
      [0.22, 0.2],
      [0.05, 0.14],
    ],
    [
      [0.38, 1.02],
      [0.4, 0.74],
      [0.56, 0.56],
      [0.62, 0.36],
      [0.86, 0.3],
      [0.8, 0.12],
      [0.4, 0.1],
      [0.2, 0.18],
    ],
    [
      [0.36, 0.95],
      [0.6, 0.9],
      [0.68, 0.74],
      [0.66, 0.55],
      [0.48, 0.5],
      [0.4, 0.66],
    ],
    [
      [0.05, 0.98],
      [0.05, 0.6],
      [0.08, 0.3],
      [0.25, 0.22],
      [0.48, 0.3],
      [0.7, 0.33],
    ],
    [
      [0.05, 0.97],
      [0.3, 0.95],
      [0.6, 0.95],
    ],
  ];
  const kurva = (T, g, tepi) => {
    const p = T.map(q => [q[0] * lb, q[1] * pj]);
    x.beginPath();
    let l = null;
    for (let i = 0; i + 1 < p.length; i++)
      for (let t = 0; t <= 1; t += 0.05) {
        const a = p[Math.max(0, i - 1)],
          b = p[i],
          c = p[i + 1],
          d = p[Math.min(p.length - 1, i + 2)],
          f = k =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
          X = f(0),
          Y = f(1);
        if (l) {
          const dx = X - l[0],
            dy = Y - l[1],
            m = Math.hypot(dx, dy) || 1,
            U = X - (dy / m) * (g + tepi),
            V = Y + (dx / m) * (g + tepi);
          l[2] ? x.lineTo(U, V) : x.moveTo(U, V);
          l[2] = 1;
        }
        l = [X, Y, l ? l[2] : 0];
      }
    x.stroke();
  };
  for (const T of J) {
    x.strokeStyle = w([0.71, 0.66, 0.56], 0.1);
    for (const t of [6.5, 5, 3.5]) {
      x.lineWidth = t;
      kurva(T, 0, 0);
    }
    for (let k = 0; k < 15; k++) {
      const G = T.map(q => [q[0] + (r() - 0.5) * 0.022, q[1] + (r() - 0.5) * 0.026]),
        o = (r() - 0.5) * 2.4,
        gelap = r() < 0.72,
        t = 0.035 + r() * 0.07;
      x.strokeStyle = w(gelap ? [0.23, 0.21, 0.19] : [0.78, 0.73, 0.63], t);
      x.lineWidth = 0.24 + r() * 0.26;
      kurva(G, o, 1);
      kurva(G, o, -1);
    }
  }
  for (let i = 0; i < 90; i++) {
    const X = r() * lb,
      Y = r() * pj,
      s = r() * TAU,
      R = 6 + r() * 12,
      b = 0.5 + r() * 1.3,
      t = 0.04 + r() * 0.09;
    x.strokeStyle = w(r() < 0.7 ? [0.2, 0.185, 0.17] : [0.76, 0.71, 0.61], t);
    x.lineWidth = 0.22 + r() * 0.14;
    for (const d of [-1, 1]) {
      x.beginPath();
      x.arc(X, Y, R + d, s, s + b);
      x.stroke();
    }
  }
  // oli: berkelompok di tempat kendaraan parkir, tetesan berderet, sebagian sudah pudar
  for (let i = 0; i < 34; i++) {
    const X = r() * lb,
      Y = r() * pj,
      m = 2 + r() * 8;
    for (let k = 0; k < m; k++) {
      const u = X + (r() - 0.5) * 13,
        v = Y + (r() - 0.5) * 13,
        t = 0.1 + r() * 0.24;
      noda(x, u, v, 0.15 + r() ** 3 * 1.0, [0.115, 0.105, 0.1], t, 0.55 + r() * 0.45, r() * 3);
      if (r() < 0.4)
        for (let e = 0; e < 7; e++)
          noda(x, u + (r() - 0.5) * 2.2, v + (r() - 0.5) * 2.2, 0.06 + r() * 0.13, [0.13, 0.12, 0.11], 0.3);
    }
  }
  for (let i = 0; i < 26; i++) {
    const X = (0.42 + r() * 0.28) * lb,
      Y = (0.55 + r() * 0.38) * pj;
    for (let k = 0; k < 6; k++)
      noda(
        x,
        X + (r() - 0.5) * 3,
        Y + (r() - 0.5) * 3,
        0.3 + r() * 1.3,
        [0.79, 0.785, 0.76],
        0.3 + r() * 0.3,
        0.6 + r() * 0.4,
        r() * 3,
      );
  } // tumpahan semen di sekitar silo
  // genangan bekas cuci truk: cekungan dangkal bertumpuk
  a.fillStyle = '#000';
  a.fillRect(0, 0, lb, pj);
  a.globalCompositeOperation = 'lighter';
  const G = [
    [0.44, 0.64],
    [0.36, 0.74],
    [0.57, 0.6],
    [0.4, 0.5],
    [0.3, 0.24],
    [0.62, 0.92],
    [0.68, 0.44],
    [0.1, 0.2],
    [0.52, 0.2],
    [0.38, 0.88],
    [0.8, 0.22],
    [0.05, 0.8],
  ];
  for (const [u, v] of G) {
    const X = u * lb,
      Y = v * pj,
      R = 1.6 + r() * 2.8,
      s = r() * 3;
    for (let k = 0; k < 7; k++) {
      const e = (r() - 0.5) * R * 2.6,
        f = (r() - 0.5) * R * 1.1;
      noda(
        a,
        X + e * Math.cos(s) - f * Math.sin(s),
        Y + e * Math.sin(s) + f * Math.cos(s),
        R * (0.6 + r() * 0.7),
        [1, 1, 1],
        0.34,
        0.6 + r() * 0.4,
        s,
      );
    }
  }
  const o = kv(n, n);
  o.imageSmoothingQuality = 'high';
  o.drawImage(a.canvas, 0, 0, n, n);
  const D = x.getImageData(0, 0, n, n).data,
    A = o.getImageData(0, 0, n, n).data,
    d = derau(256, 16, 4, 0.6, 91),
    B1 = new Uint8Array(D.buffer);
  for (let y = 0, i = 0; y < n; y++)
    for (let q = 0; q < n; q++, i += 4) {
      const e = d[(y & 255) * 256 + (q & 255)],
        f = d[((y >> 3) & 255) * 256 + ((q >> 3) & 255)],
        m = 1 + e * 0.045 + f * 0.05;
      B1[i] = Math.min(255, B1[i] * m);
      B1[i + 1] = Math.min(255, B1[i + 1] * m);
      B1[i + 2] = Math.min(255, B1[i + 2] * m);
      B1[i + 3] = Math.max(0, Math.min(255, A[i] * 0.9 + f * 22));
    }
  return B1;
}
function arahDominan(S) {
  // arah tepi petak yang paling banyak; hasil arah hadap (0 = utara) yang sejajar baris
  let c = 0,
    s = 0;
  for (let y = 2; y < N - 2; y++)
    for (let x = 2; x < N - 2; x++) {
      const i = y * N + x,
        gx = S[i + 1] - S[i - 1],
        gz = S[i + N] - S[i - N];
      c += gx * gx - gz * gz;
      s += 2 * gx * gz;
    }
  const g = 0.5 * Math.atan2(s, c) + Math.PI / 2,
    x = Math.cos(g),
    z = Math.sin(g);
  return Math.atan2(x, -z);
}

// Dataran di luar peta dilihat dari atas, bersambung tiap DT meter: petak sawah aneka umur, kampung kecil di dalam rumpun pohon, barisan pohon di tepi saluran, dan jalan. RGB = warna / warna dataran / 2 (palet tetap di RUPA), A = tajuk
function lukisDataran(sun, n = 2048) {
  const m = 1024,
    M = m - 1,
    D = new Uint8Array(n * n * 4),
    A = new Float32Array(n * n),
    q = derau(m, 9, 5, 0.6, 701),
    al = derau(m, 4, 4, 0.42, 702),
    jl = derau(m, 3, 3, 0.35, 703),
    h = derau(m, 72, 4, 0.72, 704),
    wa = derau(m, 9, 3, 0.5, 705),
    sb = derau(m, 11, 4, 0.6, 706),
    ds = derau(m, 13, 2, 0.5, 708),
    s = DT / n,
    mt = DT / m;
  const hl = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    },
    ac = (a, b) => {
      let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 77, 0xc2b2ae35);
      t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
      return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
    };
  const urut = Float32Array.from({ length: 4096 }, (_, i) => q[(i * 255) % (m * m)]).sort(),
    amb = urut[3230]; // sekitar 21% tertutup rumpun pohon dan kampung
  const f = (T, x, y) => {
    x = (x * m) / n - 0.5 + m;
    y = (y * m) / n - 0.5 + m;
    const i = x | 0,
      j = y | 0,
      u = x - i,
      v = y - j,
      a = (j & M) * m,
      b = ((j + 1) & M) * m,
      k = i & M,
      l = (i + 1) & M;
    return (T[a + k] * (1 - u) + T[a + l] * u) * (1 - v) + (T[b + k] * (1 - u) + T[b + l] * u) * v;
  };
  const garis = (T, x, y, t) => {
    const e = (1.5 * n) / m,
      a = f(T, x + e, y) - f(T, x - e, y),
      b = f(T, x, y + e) - f(T, x, y - e);
    return Math.abs(t) / Math.max(Math.hypot(a, b) / (3 * mt), 1e-5);
  }; // jarak (m) ke garis nol
  const PAL = [
      [0.98, 1.06, 0.92],
      [1.06, 1.09, 0.94],
      [1.22, 1.1, 1.02],
      [1.12, 0.97, 1.05],
      [0.82, 0.96, 0.8],
      [1.16, 1.12, 1.42],
      [1.02, 1.05, 0.92],
      [1.28, 1.14, 1.05],
    ],
    KISI = [
      [30, 7, -5, 58],
      [44, -13, 9, 36],
    ];
  const wr = new Float32Array(n * n * 3);
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const vq = f(q, x, y),
        va = f(al, x, y),
        vj = f(jl, x, y),
        vh = f(h, x, y),
        vs = f(sb, x, y),
        w1 = f(wa, x, y),
        w2 = f(wa, x + n * 0.37, y + n * 0.61),
        ja = garis(al, x, y, va),
        jj = garis(jl, x, y, vj + 0.1);
      const K = KISI[va > 0 ? 0 : 1],
        u = (x * K[0] + y * K[1]) / n + w1 * 0.55,
        v0 = (x * K[2] + y * K[3]) / n + w2 * 0.8,
        iu = Math.floor(u),
        iv = Math.floor(v0),
        dt = K[0] * K[3] - K[1] * K[2];
      const cx = (((((iu + 0.5) * K[3] - (iv + 0.5) * K[1]) / dt) % 1) + 1) % 1,
        cy = ((((K[0] * (iv + 0.5) - K[2] * (iu + 0.5)) / dt) % 1) + 1) % 1,
        a0 = Math.round(cx * 9973),
        b0 = Math.round(cy * 9973),
        bg = 1 + ((ac(a0, b0) * 3) | 0),
        fv = (v0 - iv) * bg,
        a1 = a0 * 4 + (fv | 0);
      const p = PAL[(ac(a1, b0 + 5) * 8) | 0],
        du = (Math.min(u - iu, 1 - u + iu) * DT) / Math.hypot(K[0], K[1]),
        dv = (Math.min(fv % 1, 1 - (fv % 1)) * DT) / Math.hypot(K[2], K[3]) / bg,
        pt = hl(2.6, 0.8, Math.min(du, dv)),
        tr = (0.9 + 0.2 * ac(a1, b0 + 9)) * (1 + vh * 0.05 + vs * 0.07);
      let r = p[0] * tr,
        g = p[1] * tr,
        b = p[2] * tr;
      r += (0.74 - r) * pt * 0.8;
      g += (0.86 - g) * pt * 0.8;
      b += (0.66 - b) * pt * 0.8;
      let t = hl(-0.02, 0.1, vq + vh * 0.16 - amb),
        sel = hl(13 + vh * 9, 8 + vh * 9, ja) * hl(-0.55, -0.15, vs + vh * 0.2);
      if (t < 0.02 && Math.abs(va) < 1e9) {
        const c = hl(3.2, 1.6, ja);
        r += (0.95 - r) * c * 0.5;
        g += (1.05 - g) * c * 0.5;
        b += (1.3 - b) * c * 0.5;
      } // saluran air
      const pg =
        hl(8, 4, Math.min(du, dv)) * hl(0.22, 0.5, vs * 0.8 + vh * 0.5 + ac(a0, b0 + 3) * 0.35 - 0.1);
      t = Math.max(t, sel, pg * 0.9); // barisan pohon di pematang besar
      const jln = hl(4.2, 2.6, jj);
      t *= 1 - hl(9, 5, jj) * 0.9;
      t = Math.max(t, hl(5, 9, jj) * hl(17, 12, jj) * hl(0, 0.3, vh + vs * 0.6)); // jalan dengan pohon peneduh di sisinya
      if (jln > 0) {
        r += (1.34 - r) * jln;
        g += (1.1 - g) * jln;
        b += (1.62 - b) * jln;
      }
      if (t > 0) {
        const k = Math.max(0.45, 1 + vh * 0.62 + vs * 0.1);
        let R = 0.58 * k,
          G = 0.72 * k,
          Bb = 0.58 * k; // tajuk; atap di tengah rumpun
        if (vq - amb > 0.1) {
          const S = 15 / s,
            c = ds[(((y * m) / n) | 0) * m + (((x * m) / n) | 0)] > 0 ? 1 : 0.8,
            X = x * 0.96 + y * 0.28,
            Y = -x * 0.28 + y * 0.96,
            ix = Math.floor(X / S),
            iy = Math.floor(Y / S),
            e = ac(ix, iy + 31),
            lx = (X / S - ix) * 15,
            ly = (Y / S - iy) * 15,
            l = e < 0.35 ? [9, 7] : [7, 10];
          if (ac(ix + 9, iy) < 0.74 * c && lx > 2 && lx < 2 + l[0] && ly > 2 && ly < 2 + l[1]) {
            const at = e < 0.62 ? [1.62, 1.0, 1.25] : e < 0.85 ? [1.3, 0.9, 1.2] : [1.75, 1.6, 2.0],
              sm = (l[0] > l[1] ? ly - 2 - l[1] / 2 : lx - 2 - l[0] / 2) > 0 ? 1 : 0.78;
            R = at[0] * sm;
            G = at[1] * sm;
            Bb = at[2] * sm;
          }
        }
        r += (R - r) * t;
        g += (G - g) * t;
        b += (Bb - b) * t;
      }
      A[i] = t;
      wr[i * 3] = r;
      wr[i * 3 + 1] = g;
      wr[i * 3 + 2] = b;
    }
  // bayangan tajuk ke sawah di sebelahnya dan sisi tajuk yang membelakangi matahari
  const L = Math.min(22, (7 * Math.hypot(sun[0], sun[2])) / Math.max(sun[1], 0.2)) / s,
    a = Math.atan2(sun[2], sun[0]),
    N1 = n - 1,
    ox = [1, 0.5].map(k => Math.round(Math.cos(a) * L * k)),
    oy = [1, 0.5].map(k => Math.round(Math.sin(a) * L * k)),
    ex = Math.round((Math.cos(a) * 6) / s),
    ey = Math.round((Math.sin(a) * 6) / s);
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const t = A[i],
        b = Math.max(
          A[((y + oy[0]) & N1) * n + ((x + ox[0]) & N1)],
          A[((y + oy[1]) & N1) * n + ((x + ox[1]) & N1)],
        ),
        l =
          (1 - 0.42 * Math.max(0, b - t)) *
          (1 + 0.3 * t * (t - A[((y + ey) & N1) * n + ((x + ex) & N1)] - 0.1));
      for (let k = 0; k < 3; k++) D[i * 4 + k] = Math.max(0, Math.min(255, wr[i * 3 + k] * l * 127.5));
      D[i * 4 + 3] = t * 255;
    }
  return D;
}

// Bukit berhutan di luar peta dilihat dari atas, bersambung tiap DT meter, mengganti gambar dataran di tekstur yang sama: tajuk bulat satu per satu, bercak kebun merah, semak kering, kebun kayu pucat, sedikit sawah.
// warna = warna asli, dasar = warna dataran shader (RUPA); hasil = nisbah / 2, A = tajuk
function lukisHutan(sun, dasar, W, n = 2048) {
  const m = 512,
    M = n - 1,
    mk = m - 1,
    D = new Uint8Array(n * n * 4),
    C = new Float32Array(n * n * 3),
    A = new Float32Array(n * n),
    r = acak(811),
    s = DT / n,
    a1 = derau(m, 9, 4, 0.55, 812),
    a2 = derau(m, 13, 4, 0.55, 813),
    a3 = derau(m, 60, 3, 0.6, 814),
    hl = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
  const di = (T, x, y) => {
    x = (x * m) / n - 0.5 + m;
    y = (y * m) / n - 0.5 + m;
    const i = x | 0,
      j = y | 0,
      u = x - i,
      v = y - j,
      a = (j & mk) * m,
      b = ((j + 1) & mk) * m;
    return (
      (T[a + (i & mk)] * (1 - u) + T[a + ((i + 1) & mk)] * u) * (1 - v) +
      (T[b + (i & mk)] * (1 - u) + T[b + ((i + 1) & mk)] * u) * v
    );
  };
  const buka = (x, y) => di(a1, x, y) + di(a3, x, y) * 0.18; // di atas .55 lahan terbuka
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      const b = buka(x, y),
        v = di(a2, x, y),
        w = 0.88 + 0.24 * r(),
        t = hl(0.5, 0.58, b),
        k = v > 0.28 ? W.kebun : v > -0.35 ? W.alang : [0.31, 0.36, 0.19],
        q = v > 0.28 ? 0.93 + 0.14 * (Math.sin((x * 0.8 + y * 0.6) * 1.9) > 0 ? 1 : 0) : 1;
      for (let c = 0; c < 3; c++)
        C[i * 3 + c] = ((W.tajuk[c] * 0.75 + W.serasah[c] * 0.2) * (1 - t) + k[c] * q * t) * w;
    }
  const l = Math.hypot(sun[0], sun[2]) || 1,
    sx = sun[0] / l,
    sy = sun[2] / l,
    by = (Math.min(2.2, l / Math.max(sun[1], 0.3)) * 3.2) / s,
    jml = ((n * n) / 9) | 0;
  for (let k = 0; k < jml; k++) {
    const cx = r() * n,
      cy = r() * n,
      b = buka(cx, cy),
      v = di(a2, cx + 311, cy + 97);
    if (r() < hl(0.42, 0.6, b) * 0.93) continue;
    const kr = v > 0.42,
      R = ((kr ? 1.5 + r() * 0.8 : 2 + r() * r() * 3.2) / s) * 1.15,
      u = r(),
      w = kr ? W.karet : u < 0.05 ? W.muda : u < 0.3 ? W.bambu : W.tajuk,
      L = 0.95 + 0.5 * r(),
      q = Math.ceil(R + by);
    for (let dy = -q; dy <= q; dy++)
      for (let dx = -q; dx <= q; dx++) {
        const X = dx + (cx - (cx | 0)),
          Y = dy,
          e = Math.hypot(X, Y) / R,
          i = (((cy | 0) + dy) & M) * n + (((cx | 0) + dx) & M);
        if (e < 1) {
          const z = L * (0.78 + ((0.42 * (X * sx + Y * sy)) / R) * 0.9 + 0.12 * (1 - e));
          if (e < 0.8 || r() < 0.6) {
            for (let c = 0; c < 3; c++) C[i * 3 + c] = w[c] * z;
            A[i] = 0.55 + 0.45 * (1 - e);
          }
        } else if (Math.hypot(X + sx * by, Y + sy * by) < R && A[i] === 0)
          for (let c = 0; c < 3; c++) C[i * 3 + c] *= 0.72;
      }
  }
  for (let i = 0; i < n * n; i++) {
    for (let c = 0; c < 3; c++) D[i * 4 + c] = Math.max(0, Math.min(255, (C[i * 3 + c] / dasar[c]) * 127.5));
    D[i * 4 + 3] = A[i] * 255;
  }
  return D;
}

export { lukisSawah, lukisDataran, lukisHutan, LEBAR, arahDominan, lukisHalaman };
