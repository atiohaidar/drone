// Dunia: bentuk tanah, bayangan yang dipanggang sekali, dan semua bentuk 3D.
// Tidak ada file model atau foto: semuanya dihitung saat halaman dibuka.
const SIZE = 960,
  HALF = SIZE / 2,
  HN = 1024,
  TRACK_Z = -170;
let DECK = 31,
  trackZ = () => TRACK_Z; // diganti sawah.js untuk opsi 2

// ---------- noise ----------
const hash2 = (x, y) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    g = y - j,
    u = f * f * f * (f * (f * 6 - 15) + 10),
    v = g * g * g * (g * (g * 6 - 15) + 10);
  const a = hash2(i, j),
    b = hash2(i + 1, j),
    c = hash2(i, j + 1),
    d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o) {
  let s = 0,
    a = 0.5,
    n = 0;
  for (let k = 0; k < o; k++) {
    s += a * noise(x, y);
    n += a;
    a *= 0.5;
    const t = x * 1.6 - y * 1.2 + 17;
    y = x * 1.2 + y * 1.6 + 5;
    x = t;
  }
  return s / n;
}
const sstep = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;
function rng(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- bentuk tanah ----------
const riverX = z => 34 * Math.sin(z / 95) + 14 * Math.sin(z / 41 + 1);
function H(x, z) {
  const r = Math.hypot(x, z),
    d = Math.abs(x - riverX(z));
  let h = -2.6 + 3.2 * sstep(7, 14, d) + 34 * sstep(12, 150, d);
  h += (fbm(x / 150 + 3, z / 150 + 9, 5) - 0.42) * 62 * sstep(20, 190, d);
  h += (fbm(x / 26, z / 26, 3) - 0.5) * 5 * sstep(10, 40, d);
  for (const s of [-1, 1]) {
    const q = Math.hypot(x - s * 330, (z - TRACK_Z) * 0.9);
    h += 40 * Math.exp((-q * q) / 9000);
  }
  if (r > 420) {
    // pegunungan jauh
    const f = sstep(420, 2600, r),
      n = 1 - Math.abs(fbm(x / 1100 + 40, z / 1100 + 7, 6) * 2 - 1);
    h += f * (n * n * 620 - 90);
    for (const [vx, vz, vh, w] of [
      [620, -3500, 1150, 900],
      [-1700, -3900, 760, 800],
    ]) {
      const q = Math.hypot(x - vx, z - vz) / w;
      h += vh * Math.exp(-q * 1.55) * (1 + 0.1 * (n - 0.5));
    }
  }
  const t = Math.abs(z - TRACK_Z); // galian rel
  if (t < 16 && Math.abs(x) < 300)
    h = lerp(h, DECK - 0.9, (1 - sstep(4.5, 16, t)) * sstep(DECK - 9, DECK - 3, h));
  return h;
}

const World = { h: null, tea: null, forest: null };
function bilinear(A, x, z) {
  const u = Math.min(HN - 1.001, Math.max(0, (x / SIZE + 0.5) * HN - 0.5)),
    v = Math.min(HN - 1.001, Math.max(0, (z / SIZE + 0.5) * HN - 0.5));
  const i = u | 0,
    j = v | 0,
    f = u - i,
    g = v - j,
    k = j * HN + i;
  return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + HN] * (1 - f) + A[k + HN + 1] * f) * g;
}
const groundAt = (x, z) => (Math.abs(x) < HALF && Math.abs(z) < HALF ? bilinear(World.h, x, z) : H(x, z));

async function bakeHeight(progress) {
  const h = new Float32Array(HN * HN),
    tea = new Float32Array(HN * HN),
    fo = new Float32Array(HN * HN);
  // hitung tiap 2 titik lalu haluskan: 4x lebih cepat
  for (let j = 0; j < HN; j += 2) {
    for (let i = 0; i < HN; i += 2)
      h[j * HN + i] = H(((i + 0.5) / HN - 0.5) * SIZE, ((j + 0.5) / HN - 0.5) * SIZE);
    if (j % 96 === 0) {
      progress((j / HN) * 0.6);
      await new Promise(r => setTimeout(r));
    }
  }
  for (let j = 0; j < HN; j += 2)
    for (let i = 1; i < HN; i += 2) {
      const k = j * HN + i,
        a = h[k - 1],
        b = i + 1 < HN ? h[k + 1] : a;
      h[k] = (a + b) / 2;
    }
  for (let j = 1; j < HN; j += 2)
    for (let i = 0; i < HN; i++) {
      const k = j * HN + i,
        a = h[k - HN],
        b = j + 1 < HN ? h[k + HN] : a;
      h[k] = (a + b) / 2;
    }
  for (let j = 0; j < HN; j += 4)
    for (let i = 0; i < HN; i += 4) {
      const x = ((i + 0.5) / HN - 0.5) * SIZE,
        z = ((j + 0.5) / HN - 0.5) * SIZE,
        d = Math.abs(x - riverX(z)),
        y = h[j * HN + i];
      const near =
        Math.exp(-((x + 70) ** 2 + (z - 120) ** 2) / 16000) * 0.3 +
        Math.exp(-((x - 120) ** 2 + (z + 60) ** 2) / 9000) * 0.22;
      const m =
        sstep(0.5, 0.53, fbm(x / 120 + 60, z / 120 + 20, 3) + near) *
        sstep(30, 38, d) *
        sstep(5, 8, y) *
        sstep(12, 18, Math.abs(z - TRACK_Z)) *
        (1 - sstep(58, 64, y));
      const f =
        sstep(0.44, 0.52, fbm(x / 90 + 11, z / 90 + 71, 3)) *
        (1 - m) *
        sstep(14, 22, d) *
        sstep(9, 14, Math.abs(z - TRACK_Z));
      for (let b = 0; b < 4; b++)
        for (let a = 0; a < 4; a++) {
          tea[(j + b) * HN + i + a] = m;
          fo[(j + b) * HN + i + a] = f;
        }
    }
  World.h = h;
  World.tea = tea;
  World.forest = fo;
}

function placeTrees() {
  const R = rng(7),
    pine = [],
    leaf = [],
    step = 8.2;
  for (let z = -HALF + 6; z < HALF - 6; z += step)
    for (let x = -HALF + 6; x < HALF - 6; x += step) {
      const px = x + (R() - 0.5) * step * 0.95,
        pz = z + (R() - 0.5) * step * 0.95,
        q = R(),
        s = 0.75 + R() * 0.6,
        a = R() * 6.28;
      const f = bilinear(World.forest, px, pz),
        t = bilinear(World.tea, px, pz),
        d = Math.abs(px - riverX(pz)),
        y = bilinear(World.h, px, pz);
      if (Math.abs(pz - TRACK_Z) < 11 || y < 1.2 || nearCourse(px, pz) < 6) continue;
      if (q < f * 0.62) pine.push([px, y, pz, s, a, R()]);
      else if (t > 0.9 ? q > 0.994 : d < 34 ? q > 0.62 : q > 0.975) leaf.push([px, y, pz, s * 0.8, a, R()]);
    }
  const shrub = [];
  for (let k = 0; k < 9000 && shrub.length < 4200; k++) {
    const x = (R() - 0.5) * SIZE * 0.8,
      z = (R() - 0.5) * SIZE * 0.9,
      y = bilinear(World.h, x, z),
      c = nearCourse(x, z);
    if (
      y < 1 ||
      c < 2.5 ||
      c > 130 ||
      bilinear(World.tea, x, z) > 0.1 ||
      Math.abs(z - TRACK_Z) < 5 ||
      noise(x / 9, z / 9) < 0.45
    )
      continue;
    shrub.push([x, y - 0.1, z, 0.6 + R() * R() * 1.7, R() * 6.28, R()]);
  }
  World.pine = pine;
  World.leaf = leaf;
  World.shrub = shrub;
}

// Bayangan matahari dihitung sekali per opsi, bukan tiap frame.
async function bakeLight(sun, progress) {
  const h = World.h,
    out = new Uint8Array(HN * HN * 4),
    L = Math.hypot(sun[0], sun[2]),
    dx = sun[0] / L,
    dz = sun[2] / L,
    ty = sun[1] / L,
    px = SIZE / HN;
  const sh = new Float32Array(HN * HN).fill(1),
    n2 = HN / 2;
  for (let j = 0; j < n2; j++) {
    for (let i = 0; i < n2; i++) {
      const y0 = h[j * 2 * HN + i * 2];
      let s = 1;
      for (let t = 4; t < 190; t *= 1.13) {
        const a = (i * 2 + (dx * t) / px) | 0,
          b = (j * 2 + (dz * t) / px) | 0;
        if (a < 0 || b < 0 || a >= HN || b >= HN) break;
        const c = ((y0 + ty * t - h[b * HN + a]) / t) * 9 + 0.35;
        if (c < s) {
          s = c;
          if (s <= 0) {
            s = 0;
            break;
          }
        }
      }
      const k = j * 2 * HN + i * 2;
      sh[k] = sh[k + 1] = sh[k + HN] = sh[k + HN + 1] = s;
    }
    if (j % 128 === 0) {
      progress(0.65 + (j / n2) * 0.2);
      await new Promise(r => setTimeout(r));
    }
  }
  const stamp = (x, y, z, r, str) => {
    // jatuhkan gumpalan bayangan searah matahari
    let t = 0;
    for (let k = 0; k < 24; k++) {
      const gy = groundAt(x - dx * t, z - dz * t),
        e = y - ty * t - gy;
      if (e < 0.3) break;
      t += Math.min(8, e / (ty + 0.5));
    }
    const cx = ((x - dx * t) / SIZE + 0.5) * HN,
      cz = ((z - dz * t) / SIZE + 0.5) * HN,
      q = r / px,
      el = Math.min(2.2, 1 / Math.max(0.45, sun[1])),
      m = Math.ceil(q * el);
    for (let b = -m; b <= m; b++)
      for (let a = -m; a <= m; a++) {
        const u = (a * dx + b * dz) / el,
          v = -a * dz + b * dx,
          e = Math.sqrt(u * u + v * v) / q;
        if (e > 1) continue;
        const i = (cx + a) | 0,
          j = (cz + b) | 0;
        if (i < 0 || j < 0 || i >= HN || j >= HN) continue;
        sh[j * HN + i] *= 1 - str * (1 - e * e) * (0.65 + 0.7 * hash2(i, j));
      }
  };
  for (const t of World.pine) {
    const s = t[3];
    stamp(t[0], t[1] + 13 * s, t[2], 3.6 * s, 0.8);
    stamp(t[0], t[1] + 9.5 * s, t[2], 3 * s, 0.7);
    stamp(t[0], t[1] + 3 * s, t[2], 0.8, 0.5);
  }
  for (const t of World.leaf) stamp(t[0], t[1] + 4 * t[3], t[2], 4 * t[3], 0.85);
  for (let x = -190; x < 190; x += 1.6) stamp(x, DECK - 1, trackZ(x), 2.6, 0.55);
  for (const t of World.extra || []) stamp(...t);
  for (let j = 0; j < HN; j++)
    for (let i = 0; i < HN; i++) {
      const k = j * HN + i,
        a = h[k - (i ? 1 : 0)],
        b = h[k + (i < HN - 1 ? 1 : 0)],
        c = h[k - (j ? HN : 0)],
        d = h[k + (j < HN - 1 ? HN : 0)];
      let nx = (a - b) / (2 * px),
        nz = (c - d) / (2 * px);
      const l = 1 / Math.sqrt(nx * nx + nz * nz + 1);
      nx *= l;
      nz *= l;
      const o = k * 4;
      out[o] = nx * 127 + 128;
      out[o + 1] = nz * 127 + 128;
      out[o + 2] = Math.max(0, Math.min(1, sh[k])) * 255;
      out[o + 3] = 255 * (1 - 0.45 * World.forest[k]);
    }
  return out;
}

// ---------- lintasan ----------
const COURSE = [
  [-72, 96, 5],
  [-34, 58, 6],
  [0, 14, 6],
  [34, -36, 7],
  [22, -104, 9],
  [-30, -170, 13],
  [-8, -246, 12],
  [74, -232, 14],
  [112, -150, 12],
  [120, -60, 6],
];
const START = [-96, 148, 4.5];
function nearCourse(x, z) {
  let m = 1e9;
  const P = [START, ...COURSE, START];
  for (let i = 0; i < P.length - 1; i++) {
    const [ax, az] = P[i],
      [bx, bz] = P[i + 1],
      dx = bx - ax,
      dz = bz - az,
      t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return m;
}

// ---------- pembangun bentuk: semuanya digabung jadi sesedikit mungkin mesh ----------
class Geo {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
    this.u = [];
    this.i = [];
    this.m = null;
  }
  v(x, y, z, nx, ny, nz, col, u = -1, w = 0) {
    if (this.m) {
      const a = this.m,
        X = a[0] * x + a[1] * y + a[2] * z + a[9],
        Y = a[3] * x + a[4] * y + a[5] * z + a[10],
        Z = a[6] * x + a[7] * y + a[8] * z + a[11];
      const q = a[0] * nx + a[1] * ny + a[2] * nz,
        r = a[3] * nx + a[4] * ny + a[5] * nz,
        s = a[6] * nx + a[7] * ny + a[8] * nz;
      x = X;
      y = Y;
      z = Z;
      nx = q;
      ny = r;
      nz = s;
    }
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.c.push(col[0], col[1], col[2], col[3] ?? 0.1);
    this.u.push(u, w);
    return this.p.length / 3 - 1;
  }
  quad(a, b, c, d, n, col, uv) {
    const q = [a, b, c, d].map((e, k) => this.v(...e, ...n, col, uv ? uv[k][0] : -1, uv ? uv[k][1] : 0));
    this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  box(x, y, z, w, h, d, col) {
    const X = w / 2,
      Y = h / 2,
      Z = d / 2,
      P = (a, b, c) => [x + a * X, y + b * Y, z + c * Z];
    this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1], col);
    this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), [0, 0, -1], col);
    this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), [1, 0, 0], col);
    this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), [-1, 0, 0], col);
    this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0], col);
    this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0], col);
  }
  beam(a, b, t, col, t2 = t, seg = 4) {
    // batang dari a ke b
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d);
    d.forEach((_, k) => (d[k] /= l));
    const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
    const sl = Math.hypot(...s);
    s = s.map(e => e / sl);
    const u = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]],
      off = seg === 4 ? Math.PI / 4 : 0;
    for (let k = 0; k < seg; k++) {
      const A = (k / seg) * 6.28318 + off,
        B = ((k + 1) / seg) * 6.28318 + off,
        M = (A + B) / 2,
        D = g => [0, 1, 2].map(e => s[e] * Math.cos(g) + u[e] * Math.sin(g)),
        da = D(A),
        db = D(B),
        f = seg === 4 ? 0.7071 : 0.5,
        q = [];
      for (const [o, r, nn, g] of [
        [a, t, da, A],
        [a, t, db, B],
        [b, t2, db, B],
        [b, t2, da, A],
      ]) {
        const w = D(g),
          nr = seg === 4 ? D(M) : nn;
        q.push(this.v(o[0] + w[0] * r * f, o[1] + w[1] * r * f, o[2] + w[2] * r * f, ...nr, col));
      }
      this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  loft(secs, col, seg = 20, pw = 2.6) {
    // badan membulat dari irisan [z, y, lebar, tinggi, warna?]
    const base = this.p.length / 3,
      pt = (s, k) => {
        const a = (k / seg) * 6.28318,
          c = Math.cos(a),
          t = Math.sin(a);
        return [
          (Math.sign(c) * Math.abs(c) ** (2 / pw) * s[2]) / 2,
          s[1] + (Math.sign(t) * Math.abs(t) ** (2 / pw) * s[3]) / 2,
          s[0],
        ];
      };
    secs.forEach((s, j) => {
      for (let k = 0; k <= seg; k++) {
        const p = pt(s, k),
          q = pt(s, k + 0.5),
          r = pt(s, k - 0.5),
          A = pt(secs[Math.max(0, j - 1)], k),
          B = pt(secs[Math.min(secs.length - 1, j + 1)], k);
        const e = [q[0] - r[0], q[1] - r[1], q[2] - r[2]],
          f = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
        let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
        const l = Math.hypot(...n) || 1;
        n = n.map(g => g / l);
        this.v(...p, ...n, s[4] || col);
      }
    });
    for (let j = 0; j < secs.length - 1; j++)
      for (let k = 0; k < seg; k++) {
        const a = base + j * (seg + 1) + k,
          b = a + seg + 1;
        this.i.push(a, b, b + 1, a, b + 1, a + 1);
      }
    for (const j of [0, secs.length - 1]) {
      const s = secs[j],
        c = this.v(0, s[1], s[0], 0, 0, j ? 1 : -1, s[4] || col),
        o = [];
      for (let k = 0; k <= seg; k++) o.push(this.v(...pt(s, k), 0, 0, j ? 1 : -1, s[4] || col));
      for (let k = 0; k < seg; k++) this.i.push(c, o[k], o[k + 1]);
    }
  }
  mesh(name, scene) {
    const m = new BABYLON.Mesh(name, scene),
      d = new BABYLON.VertexData();
    d.positions = this.p;
    d.normals = this.n;
    d.colors = this.c;
    d.uvs = this.u;
    d.indices = this.i;
    d.applyToMesh(m);
    m.hasVertexAlpha = false;
    return m;
  }
}
// warna ditulis hex, dipakai linear; angka ke-4 = kilap
const C = (h, g = 0.1) => {
  const f = k => (parseInt(h.slice(k, k + 2), 16) / 255) ** 2.2;
  return [f(1), f(3), f(5), g];
};

function gridMesh(name, scene, n, size, fn, skip, pow = 1) {
  const W = u => (Math.sign(u) * Math.abs(u * 2) ** pow * size) / 2;
  const p = [],
    nn = [],
    idx = [],
    c = [],
    w = n + 1;
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const x = W(i / n - 0.5),
        z = W(j / n - 0.5);
      p.push(x, fn(x, z), z);
    }
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const a = j * w + i;
      if (skip && skip(W((i + 0.5) / n - 0.5), W((j + 0.5) / n - 0.5))) continue;
      (i + j) & 1
        ? idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w)
        : idx.push(a, a + 1, a + w + 1, a, a + w + 1, a + w);
    }
  BABYLON.VertexData.ComputeNormals(p, idx, nn);
  for (let k = 0; k < nn.length; k += 3)
    if (nn[k + 1] < 0) {
      nn[k] *= -1;
      nn[k + 1] *= -1;
      nn[k + 2] *= -1;
    }
  const m = new BABYLON.Mesh(name, scene),
    d = new BABYLON.VertexData();
  d.positions = p;
  d.normals = nn;
  d.indices = idx;
  d.applyToMesh(m);
  return m;
}

// Pinus: batang tinggi, tajuk di atas. kartu = jumlah lembar daun.
function pineGeo(cards, seed, big) {
  const g = new Geo(),
    R = rng(seed),
    bark = C('#8d7a69', 0.02);
  g.beam([0, -0.5, 0], [0.25, 14.5, 0.1], 0.34, bark, 0.1, big ? 3 : 6);
  if (!big)
    for (let k = 0; k < 7; k++) {
      const a = R() * 6.28,
        y = 7 + k;
      g.beam([0.12, y, 0.05], [Math.cos(a) * 2.2, y + 0.9, Math.sin(a) * 2.2], 0.09, bark, 0.03, 3);
    }
  for (let k = 0; k < cards; k++) {
    const t = (k + 0.5) / cards,
      y = 7.4 + t * 8.4,
      r =
        (3.5 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)), 0.8) * (1.12 - t * 0.55) + 0.1) *
        (0.45 + R() * 0.55),
      a = k * 2.399 + R() * 0.5,
      s = (big ? 2.3 : 1.35) * (1.2 - t * 0.6);
    card(
      g,
      [Math.cos(a) * r + 0.2, y, Math.sin(a) * r],
      a,
      0.35 + R() * 0.35,
      s,
      s * 0.62,
      0,
      [0.2, 11, 0],
      R,
    );
  }
  return g;
}
function leafGeo(cards, seed, big) {
  const g = new Geo(),
    R = rng(seed),
    bark = C('#9a8f7f', 0.02);
  g.beam([0, -0.4, 0], [0.1, 3.4, 0], 0.3, bark, 0.16, big ? 3 : 6);
  if (!big)
    for (let k = 0; k < 5; k++) {
      const a = k * 1.3 + R();
      g.beam([0.08, 2.4, 0], [Math.cos(a) * 2, 5 + R(), Math.sin(a) * 2], 0.14, bark, 0.04, 4);
    }
  const lobes = [
    [0, 6.6, 0, 1.9],
    [1.9, 5.2, 0.6, 1.8],
    [-1.5, 5, 1.4, 1.7],
    [-0.6, 4.6, -1.9, 1.8],
    [1, 4, -1.2, 1.4],
  ];
  for (let k = 0; k < cards; k++) {
    const L = lobes[k % 5],
      y = 1 - (2 * (((k / 5) | 0) + 0.5)) / Math.ceil(cards / 5),
      q = Math.sqrt(Math.max(0, 1 - y * y)),
      a = k * 2.399,
      r = L[3] * (0.7 + R() * 0.35);
    card(
      g,
      [L[0] + Math.cos(a) * q * r, L[1] + y * r * 0.8, L[2] + Math.sin(a) * q * r],
      a,
      0.1 + R() * 1.1,
      big ? 2.1 : 1.15,
      big ? 1.8 : 1,
      1,
      [L[0] * 0.4, 4.4, L[2] * 0.4],
      R,
    );
  }
  return g;
}
function shrubGeo() {
  const g = new Geo(),
    R = rng(12);
  for (let k = 0; k < 9; k++) {
    const a = k * 2.399,
      r = 0.15 + R() * 0.55;
    card(
      g,
      [Math.cos(a) * r, 0.25 + R() * 0.5, Math.sin(a) * r],
      a,
      R() * 0.9,
      0.62,
      0.55,
      k % 3 ? 1 : 0,
      [0, -0.6, 0],
      R,
    );
  }
  return g;
}
function card(g, c, a, tilt, w, h, atlas, mid, R) {
  const ca = Math.cos(a),
    sa = Math.sin(a),
    ct = Math.cos(tilt),
    st = Math.sin(tilt),
    out = [ca * ct, st, sa * ct],
    side = [-sa, 0, ca],
    up = [-ca * st, ct, -sa * st];
  const flat = R() < 0.5,
    U = flat ? out : side,
    V = flat ? side : up;
  let n = [c[0] - mid[0], (c[1] - mid[1]) * 0.8 + 1.4, c[2] - mid[2]];
  const l = Math.hypot(...n);
  n = n.map(e => e / l);
  const P = (u, v) => [0, 1, 2].map(k => c[k] + U[k] * u * w + V[k] * v * (flat ? w * 0.75 : h)),
    ao = 0.55 + 0.45 * Math.min(1, l / 4),
    col = [ao, ao, ao, 0],
    o = atlas * 0.5;
  g.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n, col, [
    [o + 0.01, 0.01],
    [o + 0.49, 0.01],
    [o + 0.49, 0.99],
    [o + 0.01, 0.99],
  ]);
}
function conePine() {
  const g = new Geo(),
    a = C('#4a6f4a'),
    b = C('#5d8656'),
    n = 6;
  g.beam([0, -0.5, 0], [0, 5, 0], 0.6, C('#7a5c45'), 0.45, 4);
  [
    [3.4, 3.2, 5.6, a],
    [7.2, 2.4, 6.2, b],
  ].forEach(([y, r, h, c], t) => {
    for (let k = 0; k < n; k++) {
      const A = (k / n) * 6.283,
        B = ((k + 1) / n) * 6.283,
        M = (A + B) / 2,
        m = [Math.cos(M) * 0.85, 0.5, Math.sin(M) * 0.85];
      g.i.push(
        g.v(Math.cos(A) * r, y, Math.sin(A) * r, ...m, c),
        g.v(Math.cos(B) * r, y, Math.sin(B) * r, ...m, c),
        g.v(0, y + h, 0, ...m, c),
      );
      if (!t && k < n - 2)
        g.i.push(
          g.v(r, y, 0, 0, -1, 0, a),
          g.v(Math.cos(B) * r, y, Math.sin(B) * r, 0, -1, 0, a),
          g.v(Math.cos(B + 1.047) * r, y, Math.sin(B + 1.047) * r, 0, -1, 0, a),
        );
    }
  });
  return g;
}
function ballTree() {
  const g = new Geo(),
    n = 7;
  g.beam([0, -0.4, 0], [0, 3, 0], 0.45, C('#7a5c45'), 0.3, 6);
  const c = C('#8aa35a'),
    P = (i, j) => {
      const t = (i / 5) * Math.PI,
        a = (j / n) * 6.283;
      return [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    };
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < n; j++) {
      const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)],
        m = P(i + 0.5, j + 0.5);
      g.quad(...q.map(e => [e[0] * 2.9, 4.8 + e[1] * 2.4, e[2] * 2.9]), m, c);
    }
  return g;
}

// Jembatan baja: menara rangka dan gelagar rangka
function viaductGeo() {
  const g = new Geo(),
    st = C('#8d9490', 0.35),
    dk = C('#6f7672', 0.3),
    con = C('#a9a59a', 0.05),
    Z = TRACK_Z,
    B = (a, b, t, c = st) => g.beam(a, b, t, c);
  let x0 = -20,
    x1 = 20;
  while (groundAt(x0, Z) < DECK - 2 && x0 > -260) x0--;
  while (groundAt(x1, Z) < DECK - 2 && x1 < 260) x1++;
  World.span = [x0, x1];
  const bay = 5,
    n = Math.ceil((x1 - x0) / bay),
    top = DECK - 0.9,
    bot = DECK - 4.4;
  for (let k = 0; k < n; k++)
    for (const s of [-1.7, 1.7]) {
      const a = x0 + k * bay,
        b = a + bay,
        m = (a + b) / 2,
        z = Z + s;
      B([a, top, z], [b, top, z], 0.42);
      B([a, bot, z], [b, bot, z], 0.36);
      B([a, bot, z], [m, top, z], 0.22, dk);
      B([m, top, z], [b, bot, z], 0.22, dk);
      B([a, bot, z], [a, top, z], 0.2, dk);
      if (s > 0) {
        B([a, bot, Z - 1.7], [a, bot, Z + 1.7], 0.18, dk);
        B([a, bot, Z - 1.7], [b, bot, Z + 1.7], 0.14, dk);
      }
    }
  g.box((x0 + x1) / 2, DECK - 0.55, Z, x1 - x0 + 8, 0.3, 4.6, C('#5f5a52'));
  const nT = Math.max(2, Math.round((x1 - x0) / 36));
  World.towers = [];
  for (let k = 1; k < nT; k++) {
    const x = x0 + ((x1 - x0) * k) / nT,
      y0 = Math.max(
        -1,
        Math.min(groundAt(x - 4, Z), groundAt(x + 4, Z), groundAt(x, Z - 4), groundAt(x, Z + 4)),
      ),
      hh = bot - y0;
    World.towers.push([x, Z]);
    const L = (sx, sz, t) => [x + sx * lerp(3.4, 1.6, t), lerp(y0, bot, t), Z + sz * lerp(4.6, 1.7, t)],
      lv = Math.max(2, Math.round(hh / 5));
    for (const [sx, sz] of [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ]) {
      B(L(sx, sz, 0), L(sx, sz, 1), 0.5);
      g.box(x + sx * 3.4, y0 + 0.1, Z + sz * 4.6, 1.8, 2.6, 1.8, con);
    }
    for (let j = 0; j < lv; j++) {
      const a = j / lv,
        b = (j + 1) / lv;
      for (const [p, q] of [
        [
          [1, 1],
          [1, -1],
        ],
        [
          [-1, 1],
          [-1, -1],
        ],
        [
          [1, 1],
          [-1, 1],
        ],
        [
          [1, -1],
          [-1, -1],
        ],
      ]) {
        B(L(...p, a), L(...q, b), 0.16, dk);
        B(L(...q, a), L(...p, b), 0.16, dk);
        B(L(...p, b), L(...q, b), 0.22);
      }
    }
  }
  for (const s of [-1, 1]) {
    g.box(s > 0 ? x1 + 3 : x0 - 3, DECK - 5, Z, 6, 9, 7, con);
  }
  for (const s of [-0.55, 0.55]) g.box(0, DECK + 0.12, Z + s, 640, 0.15, 0.09, C('#b9b3aa', 0.8));
  for (let x = -300; x < 300; x += 1.5) g.box(x, DECK - 0.02, Z, 0.26, 0.16, 2.3, C('#75706a'));
  for (const s of [-1, 1]) {
    const x = s * 292;
    g.box(x, DECK + 3, Z - 4.4, 5, 9, 3, con);
    g.box(x, DECK + 3, Z + 4.4, 5, 9, 3, con);
    g.box(x, DECK + 8.6, Z, 5.4, 4.4, 12.4, con);
  }
  for (const s of [-1, 1]) {
    B([x0, DECK + 0.7, Z + s * 2.2], [x1, DECK + 0.7, Z + s * 2.2], 0.07);
    for (let x = x0; x < x1; x += 2.5) B([x, DECK - 0.4, Z + s * 2.2], [x, DECK + 0.7, Z + s * 2.2], 0.06);
  }
  return g;
}
function trainGeo() {
  const g = new Geo(),
    body = C('#e8e6de', 0.5),
    or = C('#d8572a', 0.5),
    gl = C('#1d2529', 0.95),
    un = C('#3a3b3a'),
    rf = C('#b8bbb8', 0.3);
  const wrap = (x, len, secs) => {
    g.m = [0, 0, 1, 0, 1, 0, -1, 0, 0, x, DECK + 0.25, 0];
    g.loft(secs, body, 24, 5);
    g.m = null;
  };
  for (let k = 0; k < 6; k++) {
    const x = -k * 21,
      L = 20,
      loco = k === 0;
    wrap(
      x,
      L,
      loco
        ? [
            [-10, 2.3, 2.9, 3.4],
            [6, 2.3, 2.9, 3.4],
            [8.6, 2.15, 2.8, 3.1],
            [9.9, 1.6, 2.4, 1.9],
            [10.2, 1.3, 1.9, 1],
          ]
        : [
            [-10, 2.3, 2.9, 3.4],
            [10, 2.3, 2.9, 3.4],
          ],
    );
    for (const s of [-1, 1]) {
      g.box(x - 0.3, 1.35 + DECK + 0.25, s * 1.46, L - (loco ? 4 : 0.6), 0.5, 0.03, or);
      if (loco) {
        g.box(x - 1, DECK + 2.9, s * 1.46, 9, 0.55, 0.04, C('#54585a', 0.2));
        g.box(x + 6, DECK + 3, s * 1.45, 1.3, 0.9, 0.06, gl);
      } else {
        for (let i = 0; i < 9; i++) g.box(x - 7.2 + i * 1.8, DECK + 2.9, s * 1.46, 1.25, 0.95, 0.04, gl);
        g.box(x + 9, DECK + 2.3, s * 1.46, 0.8, 2.1, 0.05, C('#c9c7bf', 0.4));
      }
    }
    if (loco) {
      g.m = [1, 0, 0, 0, 0.8, 0.6, 0, -0.6, 0.8, 0, 0, 0];
      g.m = null;
      g.box(x + 8.9, DECK + 3.1, 0, 0.9, 0.85, 2.1, gl);
    }
    g.box(x, DECK + 4.3, 0, L - 5, 0.16, 1.5, rf);
    g.box(x, DECK + 0.55, 0, L - 7, 0.6, 2.3, un);
    for (const b of [-6.7, 6.7]) {
      g.box(x + b, DECK + 0.45, 0, 3, 0.5, 2.2, un);
      for (const w of [-0.95, 0.95])
        for (const s of [-0.72, 0.72])
          g.beam(
            [x + b + w, DECK + 0.55, s - 0.08],
            [x + b + w, DECK + 0.55, s + 0.08],
            0.9,
            C('#6b6b68', 0.6),
            0.9,
            10,
          );
    }
    if (k) g.box(x + 10.5, DECK + 2.1, 0, 1.1, 2.7, 2.2, un);
  }
  return g;
}
// Gerbang lomba: rangka tiang dengan kain, seperti lomba drone sungguhan
function gateGeo(leg) {
  const g = new Geo(),
    W = 2.1,
    T = 0.75,
    w = C('#ffffff', 0.05),
    p = C('#3f4342', 0.3);
  for (const s of [-1, 1]) {
    g.box(s * (W + T / 2), 0, 0, T, 3.6, 0.07, w);
    g.beam([s * (W + T), -leg, 0], [s * (W + T), 2.7, 0], 0.1, p, 0.07, 6);
    g.beam([s * (W + T), -0.4, 0], [s * (W + T + leg * 0.28), -leg, 1.2], 0.025, p, 0.025, 3);
    g.beam([s * (W + T), -0.4, 0], [s * (W + T + leg * 0.28), -leg, -1.2], 0.025, p, 0.025, 3);
  }
  g.box(0, 2.2, 0, W * 2 + T * 2, 0.8, 0.07, w);
  g.beam([-W - T, 2.7, 0], [W + T, 2.7, 0], 0.07, p, 0.07, 6);
  return g;
}
function rockGeo() {
  const g = new Geo(),
    n = 9,
    m = 6,
    P = (i, j) => {
      const t = (i / m) * Math.PI,
        a = ((j % n) / n) * 6.283,
        r = 0.75 + 0.5 * hash2(i * 7 + (i % m ? j % n : 0), 3);
      return [Math.sin(t) * Math.cos(a) * r, Math.cos(t) * r * 0.62, Math.sin(t) * Math.sin(a) * r];
    };
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)],
        a = q[2].map((e, k) => e - q[0][k]),
        b = q[3].map((e, k) => e - q[1][k]);
      let nn = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const l = Math.hypot(...nn) || 1,
        s = nn[0] * q[0][0] + nn[1] * q[0][1] + nn[2] * q[0][2] < 0 ? -1 : 1;
      g.quad(
        ...q,
        nn.map(e => (e / l) * s),
        C('#8b8a83', 0.08),
      );
    }
  return g;
}

// Drone seukuran asli Mavic Mini (sekitar 25 cm antar motor diagonal). Hidung ke -Z.
function droneGeo() {
  const g = new Geo(),
    sh = C('#c3c6c6', 0.45),
    sh2 = C('#a9adae', 0.4),
    dk = C('#2b2d2e', 0.5),
    mt = C('#54585a', 0.6),
    blk = C('#0c0d0e', 0.95);
  g.loft(
    [
      [-0.079, 0.002, 0.03, 0.02, dk],
      [-0.076, 0.003, 0.046, 0.032, dk],
      [-0.066, 0.005, 0.054, 0.042],
      [-0.03, 0.008, 0.06, 0.05],
      [0.02, 0.009, 0.06, 0.052],
      [0.06, 0.007, 0.056, 0.046],
      [0.076, 0.005, 0.046, 0.036, sh2],
      [0.081, 0.004, 0.032, 0.024, dk],
    ],
    sh,
    28,
    3.4,
  );
  g.box(0, 0.0345, 0.018, 0.034, 0.0015, 0.062, sh2);
  g.box(0, 0.0355, 0.044, 0.011, 0.001, 0.003, C('#5c6163'));
  g.box(0, 0.0225, 0.0775, 0.026, 0.003, 0.008, dk);
  for (const s of [-1, 1]) g.box(s * 0.0302, 0.008, 0.03, 0.0015, 0.012, 0.045, sh2);
  g.box(0, 0.009, 0.0815, 0.03, 0.0035, 0.002, C('#8d9293'));
  for (const s of [-1, 1]) {
    const F = [s * 0.083, 0.018, -0.062],
      Bk = [s * 0.077, 0.01, 0.078];
    g.beam([s * 0.026, 0.012, -0.048], F, 0.021, sh, 0.016, 8);
    g.beam([s * 0.026, -0.004, 0.05], Bk, 0.02, sh, 0.015, 8);
    for (const m of [F, Bk]) {
      g.beam([m[0], m[1] - 0.013, m[2]], [m[0], m[1] + 0.009, m[2]], 0.027, sh2, 0.026, 14);
      g.beam([m[0], m[1] + 0.009, m[2]], [m[0], m[1] + 0.018, m[2]], 0.023, mt, 0.021, 14);
    }
    g.beam([F[0], 0.006, F[2]], [F[0], -0.036, F[2] + 0.004], 0.014, sh2, 0.008, 8);
  }
  g.beam([-0.017, -0.016, -0.07], [0.017, -0.016, -0.07], 0.007, mt, 0.007, 8);
  g.box(0, -0.018, -0.071, 0.022, 0.022, 0.02, dk);
  g.beam([0, -0.018, -0.08], [0, -0.018, -0.0865], 0.019, blk, 0.017, 14);
  g.beam([0, -0.018, -0.0866], [0, -0.018, -0.087], 0.011, C('#1f3340', 1), 0.011, 12);
  World.motors = [
    [-0.083, 0.037, -0.062],
    [0.083, 0.037, -0.062],
    [-0.077, 0.029, 0.078],
    [0.077, 0.029, 0.078],
  ];
  return g;
}

// ---------- tekstur yang dilukis di canvas ----------
function foliageTex(scene) {
  const cv = document.createElement('canvas');
  cv.width = 1024;
  cv.height = 512;
  const x = cv.getContext('2d'),
    R = rng(3);
  x.lineCap = 'round';
  const tuft = (X, Y, a, n, len) => {
    for (let q = 0; q < n; q++) {
      const b = a + (R() - 0.5) * 2.1,
        m = len * (0.55 + R() * 0.6),
        v = R() * 0.8 + (1 - Math.abs(b - a)) * 0.2;
      x.strokeStyle = `rgb(${(54 + v * 62) | 0},${(72 + v * 66) | 0},${(40 + v * 34) | 0})`;
      x.lineWidth = 2.1;
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(X + Math.cos(b) * m, Y + Math.sin(b) * m);
      x.stroke();
    }
  };
  for (let f = 0; f < 4; f++) {
    // dahan pinus: ranting bercabang dengan jarum di ujungnya
    const y0 = 70 + f * 122,
      dir = f % 2 ? -1 : 1,
      X0 = dir > 0 ? 40 : 472;
    for (let k = 0; k < 15; k++) {
      const t = k / 14,
        X = X0 + dir * t * 400,
        Y = y0 + Math.sin(t * 3 + f) * 16,
        up = k % 2 ? 1 : -1,
        l = (1 - Math.abs(t - 0.45)) * 62,
        a = (dir > 0 ? 0 : Math.PI) + dir * up * (0.5 + R() * 0.5),
        ex = X + Math.cos(a) * l,
        ey = Y + Math.sin(a) * l;
      x.strokeStyle = '#4a4034';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(X, Y);
      x.lineTo(ex, ey);
      x.stroke();
      tuft(ex, ey, a, 44, 38);
      tuft((X + ex) / 2, (Y + ey) / 2, a, 30, 32);
      tuft(X, Y, a, 14, 26);
    }
  }
  x.save();
  x.beginPath();
  x.rect(512, 0, 512, 512);
  x.clip();
  for (let k = 0; k < 520; k++) {
    const a = R() * 6.28,
      c = k % 6,
      r = Math.sqrt(R()) * 88,
      X = 768 + Math.cos(c * 1.05) * 118 * (c % 2 ? 1 : 0.8) + Math.cos(a) * r,
      Y = 256 + Math.sin(c * 1.05) * 122 + Math.sin(a) * r,
      v = R(),
      s = 10 + R() * 9;
    x.save();
    x.translate(X, Y);
    x.rotate(R() * 6.28);
    x.fillStyle = `rgb(${(58 + v * 72) | 0},${(78 + v * 72) | 0},${(38 + v * 34) | 0})`;
    x.beginPath();
    x.ellipse(0, 0, s, s * 0.42, 0, 0, 6.3);
    x.fill();
    x.restore();
  }
  x.restore();
  const im = x.getImageData(0, 0, 1024, 512),
    d = im.data;
  for (let k = 0; k < d.length; k += 4)
    if (d[k + 3] < 8) {
      const r = (k / 4) % 1024 > 511;
      d[k] = r ? 88 : 80;
      d[k + 1] = r ? 110 : 102;
      d[k + 2] = r ? 54 : 56;
    }
  return BABYLON.RawTexture.CreateRGBATexture(new Uint8Array(d.buffer), 1024, 512, scene, true, false, 3);
}
function noiseTex(scene) {
  // noise yang bisa diulang tanpa sambungan
  const n = 256,
    d = new Uint8Array(n * n * 4),
    T = (x, y, f, s) => {
      const i = Math.floor(x * f),
        j = Math.floor(y * f),
        u = x * f - i,
        v = y * f - j,
        a = u * u * (3 - 2 * u),
        b = v * v * (3 - 2 * v),
        q = (p, r) => hash2((p % f) + s * 91, (r % f) + s * 37);
      return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b);
    };
  const F = (x, y, f, s, o) => {
    let r = 0,
      a = 0.5,
      t = 0;
    for (let k = 0; k < o; k++) {
      r += a * T(x, y, f, s + k);
      t += a;
      a *= 0.55;
      f *= 2;
    }
    return r / t;
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = i / n,
        y = j / n,
        k = (j * n + i) * 4;
      const Z = v => 255 * Math.max(0, Math.min(1, (v - 0.5) * 2.1 + 0.5));
      d[k] = Z(F(x, y, 4, 1, 6));
      d[k + 1] = Z(F(x, y, 16, 9, 4));
      d[k + 2] = Z(F(x, y, 8, 21, 5));
      d[k + 3] = 255 * T(x, y, 128, 33);
    }
  const t = BABYLON.RawTexture.CreateRGBATexture(d, n, n, scene, true, false, 3);
  t.wrapU = t.wrapV = 1;
  t.anisotropicFilteringLevel = 4;
  return t;
}
