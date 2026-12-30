// Bangun: pengumpul titik dan segitiga untuk kereta.

const jarak = (a, b) => Math.hypot(...a.map((e, k) => e - b[k]));

class Bangun {
  // titik: posisi, normal, uv; color = [kelompok, geser cat, kilap, gelap]
  constructor(t) {
    this.t = t;
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
    this.k = 0;
    this.g = 0;
    this.s = 0.1;
    this.a = 1;
  }
  v(p, n, u) {
    this.p.push(...p);
    const l = Math.hypot(...n) || 1;
    this.n.push(n[0] / l, n[1] / l, n[2] / l);
    this.u.push(u[0] / this.t[0], u[1] / this.t[1]);
    this.c.push(this.k, this.g, this.s, this.a);
    return this.p.length / 3 - 1;
  }
  q(
    P,
    N,
    R,
    uv = [
      [0, 1],
      [1, 1],
      [1, 0],
      [0, 0],
    ],
  ) {
    if (R.logam) {
      const w = Math.min(R[2], 8 + 130 * jarak(P[0], P[1])),
        h = Math.min(R[3], 8 + 130 * jarak(P[1], P[2])),
        a = (this.i.length * 0.618) % 1,
        b = (this.i.length * 0.377) % 1;
      R = [R[0] + a * (R[2] - w), R[1] + b * (R[3] - h), w, h];
    }
    // P = 4 titik, N = satu normal atau 4 normal, R = kotak atlas
    const w = P.map((p, k) =>
      this.v(p, Array.isArray(N[0]) ? N[k] : N, [R[0] + uv[k][0] * R[2], R[1] + uv[k][1] * R[3]]),
    );
    this.i.push(w[0], w[1], w[2], w[0], w[2], w[3]);
  }
  kotak(x, y, z, w, h, d, R, muka = 'xXyYzZ') {
    const X = w / 2,
      Y = h / 2,
      Z = d / 2,
      P = (a, b, c) => [x + a * X, y + b * Y, z + c * Z],
      F = {
        Z: [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), [0, 0, 1]],
        z: [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), [0, 0, -1]],
        X: [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), [1, 0, 0]],
        x: [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), [-1, 0, 0]],
        Y: [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0]],
        y: [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), [0, -1, 0]],
      };
    for (const f of muka) {
      const e = F[f];
      this.q(e.slice(0, 4), e[4], R);
    }
  }
  // kotak atap berpinggang: alas b, puncak menyusut, tekstur puncak R, sisi S
  peti(x, w, y0, y1, d, R, S, susut = 0.1, balik = false, z = 0, E = S, sx = susut) {
    const a = w / 2,
      b = d / 2,
      A = a - sx,
      B = b - susut,
      u = balik
        ? [
            [1, 1],
            [0, 1],
            [0, 0],
            [1, 0],
          ]
        : [
            [0, 1],
            [1, 1],
            [1, 0],
            [0, 0],
          ];
    this.q(
      [
        [x + A, y1, z + B],
        [x - A, y1, z + B],
        [x - A, y1, z - B],
        [x + A, y1, z - B],
      ],
      [0, 1, 0],
      R,
      u,
    );
    for (const s of [-1, 1]) {
      this.q(
        [
          [x + a, y0, z + s * b],
          [x - a, y0, z + s * b],
          [x - A, y1, z + s * B],
          [x + A, y1, z + s * B],
        ],
        [0, 0.35, s],
        S,
      );
      this.q(
        [
          [x + s * a, y0, z - b],
          [x + s * a, y0, z + b],
          [x + s * A, y1, z + B],
          [x + s * A, y1, z - B],
        ],
        [s, 0.35, 0],
        E,
      );
    }
  }
  roda(x, y, z, r, s, R, seg = 14) {
    const c = this.v([x, y, z + s * 0.03], [0, 0, s], [R[0] + 0.5 * R[2], R[1] + 0.5 * R[3]]),
      o = [];
    for (let k = 0; k <= seg; k++) {
      const a = (k / seg) * 6.28318;
      o.push(
        this.v(
          [x + Math.cos(a) * r, y + Math.sin(a) * r, z],
          [Math.cos(a) * 0.3, Math.sin(a) * 0.3, s],
          [R[0] + (0.5 + 0.48 * Math.cos(a)) * R[2], R[1] + (0.5 + 0.48 * Math.sin(a)) * R[3]],
        ),
      );
    }
    for (let k = 0; k < seg; k++) this.i.push(c, o[k], o[k + 1]);
  }
  pipa(P, t, R, N) {
    for (let k = 0; k < P.length - 1; k++) {
      const a = P[k],
        b = P[k + 1],
        d = b.map((e, i) => (e - a[i]) / jarak(a, b)),
        up = Math.abs(d[1]) > 0.7 ? [1, 0, 0] : [0, 1, 0],
        s = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]],
        h = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]],
        o = [0, 1, 2].map(j => {
          const g = j * 2.0944 + 0.5;
          return [0, 1, 2].map(i => s[i] * Math.cos(g) + h[i] * Math.sin(g));
        });
      for (let j = 0; j < 3; j++) {
        const m = o[j],
          n = o[(j + 1) % 3],
          T = (c, e) => c.map((v, i) => v + e[i] * t);
        this.q([T(a, m), T(b, m), T(b, n), T(a, n)], N || [m, m, n, n], R);
      }
    }
  }
  mesh(nama, scene) {
    const m = new BABYLON.Mesh(nama, scene),
      d = new BABYLON.VertexData();
    d.positions = this.p;
    d.normals = this.n;
    d.uvs = this.u;
    d.colors = this.c;
    d.indices = this.i;
    d.applyToMesh(m);
    m.hasVertexAlpha = false;
    return m;
  }
}

export { jarak, Bangun };
