// Dunia opsi 2: lembah sawah dengan jembatan kereta, mengikuti footage drone 25 Nov 2026.
// Dimuat setelah world.js dan sebelum main.js, lalu mengganti fungsi dunia lama.
// Opsi 1 dan 3 tetap memakai dunia lama. Semua warna di bawah diukur dari frame (nilai sRGB).
const SAWAH = !/^#opsi-[13]$/.test(location.hash) && ![1, 3].includes(window.__test?.opt);

if (SAWAH) {
  // ---------- warna dari footage ----------
  const EXPO = 0.68,
    SUN = [3.1, 2.85, 2.45],
    RATA = [3.1, 2.95, 2.7]; // RATA = cahaya di tanah datar
  const linear = v => {
    // kebalikan dari tone() di shader
    const y = Math.min(0.97, (v / 255) ** 2.2),
      a = 2.51 - 2.43 * y,
      b = 0.03 - 0.59 * y,
      c = -0.14 * y;
    return (-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a) / EXPO;
  };
  const langit = c => c.map(linear),
    alb = (r, g, b, k = 1.2) => [r, g, b].map((v, i) => (linear(v) / RATA[i]) * k);
  const glsl = (r, g, b, k) =>
    `vec3(${alb(r, g, b, k)
      .map(v => v.toFixed(4))
      .join(',')})`;
  World.opt = {
    sun: [0.62, 0.74, 0.1],
    sunCol: SUN,
    top: langit([104, 134, 172]),
    hor: langit([158, 168, 176]),
    glow: [0.1, 0.09, 0.07],
    amb: 0.85,
    fogD: 0.0006,
    fogK: 0.03,
    haze: 0.00042,
    expo: EXPO,
    mesh: 160,
    grass: 7000,
  };

  // ---------- bentuk tanah ----------
  const LENGKUNG = 900,
    STEP = 0.9;
  DECK = 23;
  World.bawahJembatan = 9;
  World.ukuranJauh = 3400;
  trackZ = x => TRACK_Z + (x * x) / LENGKUNG;
  COURSE.splice(
    0,
    10,
    [-72, 96, 5],
    [-34, 58, 6],
    [0, 14, 5],
    [34, -36, 6],
    [22, -104, 7],
    [-30, -170, 13],
    [-8, -246, 9],
    [74, -236, 6],
    [108, -150, 6],
    [120, -60, 6],
  );
  const jarakRel = (x, z) => {
    const s = (2 * x) / LENGKUNG;
    return Math.abs(z - trackZ(x)) / Math.sqrt(1 + s * s);
  };
  const relKe = (h, x, z) => {
    if (Math.abs(x) > 345) return h;
    const t = jarakRel(x, z);
    return t < 20
      ? lerp(
          h,
          DECK - 0.75,
          (1 - sstep(3.2, 17, t)) * sstep(DECK - 8, DECK - 3, h) * (1 - sstep(300, 312, Math.abs(x))),
        )
      : h;
  };
  function dasar(x, z) {
    // lereng halus sebelum dibuat teras
    const d = Math.abs(x - riverX(z)),
      r = Math.hypot(x, z);
    let h = -1.7 + 2.9 * sstep(3.5, 8.5, d) + 0.052 * Math.min(d, 260) + 17 * sstep(92, 220, d);
    h +=
      (fbm(x / 150 + 3, z / 150 + 9, 4) - 0.45) * 30 * sstep(70, 230, d) +
      (fbm(x / 62 + 8, z / 62, 2) - 0.5) * 4.5 * sstep(12, 60, d);
    h += 15 * Math.exp(-((x + 104) ** 2 + (z + 88) ** 2) / 900); // bukit kecil seperti di frame 5
    for (const s of [-1, 1]) {
      const q = Math.hypot(x - s * 352, z - trackZ(352));
      h += 26 * Math.exp((-q * q) / 5200);
    }
    if (r > 430) {
      const n = fbm(x / 330 + 40, z / 330 + 7, 4); // perbukitan rendah; bukit dan gunung jauh memakai foto
      h = lerp(h, 16 + (n - 0.42) * 95, sstep(430, 760, r)) - 70 * sstep(1050, 1650, r);
    }
    return h;
  }
  H = (x, z) => relKe(dasar(x, z), x, z);

  const DESA = [
    [178, 70, 44, 26],
    [-196, 34, 40, 22],
    [-150, 236, 42, 22],
    [196, -300, 40, 18],
    [150, 250, 36, 16],
  ];
  const diDesa = (x, z) => {
    let m = 0;
    for (const [a, b, r] of DESA) m = Math.max(m, 1 - sstep(r * 0.7, r * 1.15, Math.hypot(x - a, z - b)));
    return m;
  };

  bakeHeight = async function (progress) {
    const h = new Float32Array(HN * HN),
      fo = new Float32Array(HN * HN),
      F = new Uint8Array(HN * HN * 4),
      px = SIZE / HN,
      W = i => ((i + 0.5) / HN - 0.5) * SIZE;
    for (let j = 0; j < HN; j += 2) {
      for (let i = 0; i < HN; i += 2) h[j * HN + i] = dasar(W(i), W(j));
      if (j % 96 === 0) {
        progress((j / HN) * 0.4);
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
    const b0 = h.slice();
    for (let j = 0; j < HN; j++) {
      const z = W(j),
        rz = riverX(z);
      for (let i = 0; i < HN; i++) {
        const k = j * HN + i,
          x = W(i),
          d = Math.abs(x - rz),
          b = b0[k],
          kiri = b0[i > 1 ? k - 2 : k],
          kanan = b0[i < HN - 2 ? k + 2 : k],
          atas = b0[j > 1 ? k - 2 * HN : k],
          bawah = b0[j < HN - 2 ? k + 2 * HN : k];
        const gr = Math.hypot(kanan - kiri, bawah - atas) / (4 * px),
          rel = Math.abs(x) < 345 ? jarakRel(x, z) : 99;
        let m = 0;
        if (d < 190 && d > 6)
          m =
            sstep(0.25, 0.19, gr) *
            sstep(9, 11, d + noise(x / 9, z / 9) * 4) *
            (1 - sstep(118, 126, d + (noise(x / 38 + 5, z / 38) - 0.5) * 70)) *
            (b > DECK - 9 ? sstep(12, 15, rel) : 1) *
            (1 - diDesa(x, z));
        let hh = b,
          dist = 0,
          T = 0,
          rnd = 0;
        if (m > 0.02) {
          const q = b / STEP,
            L = Math.floor(q),
            f = q - L,
            sisi = x > rz ? 1 : 0,
            pj = 24 + 20 * hash2(L, 3 + sisi),
            u = (z + (noise(x / 34, z / 34) - 0.5) * 26 + hash2(L, 7 + sisi) * 60) / pj,
            c = Math.floor(u),
            g = u - c;
          dist = Math.min((Math.min(f, 1 - f) * STEP) / Math.max(gr, 0.02), (Math.min(g, 1 - g) * pj) / 1.12);
          rnd = hash2(L * 31 + c, c * 17 + sisi * 5);
          const zona = fbm(c * 0.42 + sisi * 40 + 31, L * 0.3 + 2, 2);
          T = Math.min(0.999, Math.max(0, (zona - 0.5) * 2.3 + 0.43 + (rnd - 0.5) * 0.5));
          const teras = (L + 0.42) * STEP + 0.17 * (1 - sstep(0.35, 0.95, dist));
          hh = lerp(b, teras, m);
        }
        h[k] = hh;
        const o = k * 4;
        F[o] = T * 255;
        F[o + 1] = rnd * 255;
        F[o + 2] = Math.min(1, dist / 3) * 255;
        F[o + 3] = m * 255;
        if (!(i & 3) && !(j & 3)) {
          const lereng = sstep(98, 150, d + (noise(x / 40, z / 40) - 0.5) * 40),
            bk = Math.exp(-((x + 104) ** 2 + (z + 88) ** 2) / 1100);
          fo[k] =
            Math.min(
              1,
              sstep(0.4, 0.5, fbm(x / 88 + 11, z / 88 + 71, 3) * 0.8 + lereng * 0.24 + bk * 0.5) +
                0.25 * (1 - sstep(10, 15, d)) * sstep(5, 7, d),
            ) *
            (1 - sstep(0.05, 0.4, m)) *
            sstep(9, 15, rel) *
            (1 - diDesa(x, z) * 0.85) *
            sstep(5, 7, d);
        }
      }
      if (j % 96 === 0) {
        progress(0.4 + (j / HN) * 0.2);
        await new Promise(r => setTimeout(r));
      }
    }
    b0.set(h); // haluskan undakan supaya tidak bergerigi
    for (let j = 1; j < HN - 1; j++)
      for (let i = 1; i < HN - 1; i++) {
        const k = j * HN + i;
        h[k] = relKe(
          (b0[k] * 4 +
            (b0[k - 1] + b0[k + 1] + b0[k - HN] + b0[k + HN]) * 2 +
            b0[k - HN - 1] +
            b0[k - HN + 1] +
            b0[k + HN - 1] +
            b0[k + HN + 1]) /
            16,
          W(i),
          W(j),
        );
      }
    for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) fo[j * HN + i] = fo[(j & ~3) * HN + (i & ~3)];
    World.h = h;
    World.forest = fo;
    World.tea = new Float32Array(HN * HN);
    World.field = F;
  };
  const petak = (x, z) => {
    const i = Math.min(HN - 1, Math.max(0, ((x / SIZE + 0.5) * HN) | 0)),
      j = Math.min(HN - 1, Math.max(0, ((z / SIZE + 0.5) * HN) | 0));
    return (j * HN + i) * 4;
  };

  // ---------- menanam dan membangun ----------
  placeTrees = function () {
    const R = rng(7),
      bambu = [],
      daun = [],
      kelapa = [],
      pisang = [],
      semak = [],
      step = 6.6,
      F = World.field;
    for (let z = -HALF + 5; z < HALF - 5; z += step)
      for (let x = -HALF + 5; x < HALF - 5; x += step) {
        const px = x + (R() - 0.5) * step * 0.95,
          pz = z + (R() - 0.5) * step * 0.95,
          q = R(),
          a = R() * 6.28,
          e = R(),
          s = 0.8 + R() * R() * 0.95;
        const f = bilinear(World.forest, px, pz),
          y = bilinear(World.h, px, pz),
          m = F[petak(px, pz) + 3],
          c = nearCourse(px, pz),
          ds = diDesa(px, pz);
        if (y < 0.7 || c < 9 || m > 20 || (Math.abs(px) < 320 && jarakRel(px, pz) < 10)) continue;
        const rumpun = noise(px / 24 + 70, pz / 24);
        if (q < f * 0.8) {
          if (rumpun > 0.8) pisang.push([px, y, pz, 0.8 + R() * 0.5, a, e]);
          else daun.push([px, y, pz, s, a, e]);
        } else if (ds > 0.3 ? q > 0.9 : q > 0.972) daun.push([px, y, pz, s * 0.8, a, e]);
        else if (q > 0.9 && f < 0.3) pisang.push([px, y, pz, 0.75 + R() * 0.5, a, e]);
      }
    for (let k = 0; k < 26000 && semak.length < 4600; k++) {
      const x = (R() - 0.5) * SIZE * 0.8,
        z = (R() - 0.5) * SIZE * 0.85,
        o = petak(x, z),
        y = bilinear(World.h, x, z),
        m = F[o + 3],
        c = nearCourse(x, z);
      if (
        y < 0.75 ||
        c < 3 ||
        c > 150 ||
        (m > 40 && (F[o + 2] > 14 || R() < 0.8)) ||
        (Math.abs(x) < 320 && jarakRel(x, z) < 4)
      )
        continue;
      if (m <= 40 && noise(x / 9, z / 9) < 0.42) continue;
      semak.push([x, y - 0.15, z, m > 40 ? 0.12 + R() * 0.12 : 0.2 + R() * R() * 0.55, R() * 6.28, R()]);
    }
    const rumah = [],
      saung = [],
      jauh = [];
    for (const [cx, cz, r, n] of DESA)
      for (let k = 0, t = 0; k < n && t < 400; t++) {
        const a = R() * 6.28,
          q = Math.sqrt(R()) * r,
          x = cx + Math.cos(a) * q,
          z = cz + Math.sin(a) * q;
        if (
          jarakRel(x, z) < 16 ||
          nearCourse(x, z) < 14 ||
          F[petak(x, z) + 3] > 30 ||
          rumah.some(e => Math.hypot(e[0] - x, e[2] - z) < 9.5)
        )
          continue;
        rumah.push([
          x,
          Math.min(groundAt(x - 4, z), groundAt(x + 4, z), groundAt(x, z - 4), groundAt(x, z + 4)) + 0.25,
          z,
          0.85 + R() * 0.35,
          0.4 + (R() < 0.5 ? 0 : 1.571) + (R() - 0.5) * 0.3,
          R(),
        ]);
        k++;
      }
    for (let k = 0; k < 46; k++) {
      // kampung jauh di lereng
      const a = -1.57 + (R() - 0.5) * 4.6,
        r = 560 + R() * R() * 1900,
        cx = Math.cos(a) * r,
        cz = Math.sin(a) * r;
      for (let e = 0; e < 9; e++) {
        const x = cx + (R() - 0.5) * 90,
          z = cz + (R() - 0.5) * 60;
        if (Math.max(Math.abs(x), Math.abs(z)) > HALF + 40)
          rumah.push([x, H(x, z) - 0.5, z, 1.1 + R() * 0.6, R() * 3, R()]);
      }
    }
    for (let t = 0; t < 3000 && saung.length < 16; t++) {
      const x = (R() - 0.5) * 420,
        z = (R() - 0.5) * 700,
        o = petak(x, z);
      if (
        F[o + 3] > 240 &&
        F[o + 2] < 60 &&
        nearCourse(x, z) > 8 &&
        !saung.some(e => Math.hypot(e[0] - x, e[2] - z) < 45)
      )
        saung.push([x, groundAt(x, z) + 0.05, z, 0.9 + R() * 0.3, R() * 3, R()]);
    }
    for (let k = 0; k < 9000; k++) {
      // gerumbul hutan di luar area terbang
      const a = R() * 6.28,
        r = 500 + 900 * R() ** 1.2,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      if (Math.max(Math.abs(x), Math.abs(z)) < HALF + 8 || fbm(x / 210 + 3, z / 210, 2) < 0.36) continue;
      jauh.push([x, H(x, z) - 1.5, z, 1 + r / 1100 + R() * 0.6, R() * 6.28, R()]);
    }
    Object.assign(World, { pine: bambu, leaf: daun, shrub: semak, kelapa, pisang, rumah, saung, jauh });
    World.extra = []; // bayangan tambahan untuk bakeLight
    for (const t of kelapa) World.extra.push([t[0], t[1] + 10 * t[3], t[2], 3 * t[3], 0.6]);
    for (const t of pisang) World.extra.push([t[0], t[1] + 2 * t[3], t[2], 1.6 * t[3], 0.5]);
    for (const t of rumah)
      if (Math.abs(t[0]) < HALF && Math.abs(t[2]) < HALF)
        World.extra.push([t[0], t[1] + 2.5, t[2], 5 * t[3], 0.85]);
    for (const t of saung) World.extra.push([t[0], t[1] + 1.8, t[2], 1.9, 0.8]);
  };

  // ---------- bentuk 3D ----------
  // Atlas foto pohon, 8 kotak: 0 trembesi, 1-2 pisang, 3-5 tajuk, 6-7 semak. UK = lebar dan tinggi dalam meter.
  const UK = [
    [15, 13],
    [5.6, 6.2],
    [5.2, 6],
    [10, 10.5],
    [9.4, 10],
    [9.4, 10],
    [7.5, 6.5],
    [6.5, 5.4],
  ];
  // Pohon dekat: gumpalan foto daun di permukaan tajuk, supaya tetap berbentuk saat dilewati.
  leafGeo = function (_, seed) {
    const g = new Geo(),
      R = rng(seed),
      kulit = C('#6d6153', 0.02);
    g.beam([0, -0.6, 0], [0.15, 5, 0], 0.5, kulit, 0.3, 6);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257;
      g.beam([0.1, 2.4, 0], [Math.cos(a) * 2.6, 5.6, Math.sin(a) * 2.6], 0.2, kulit, 0.06, 4);
    }
    for (let k = 0; k < g.p.length / 3; k++) {
      g.n[k * 3] = g.n[k * 3 + 1] = 0;
      g.n[k * 3 + 2] = 1;
    } // batang: tidak ikut diputar
    const N = 26;
    for (let k = 0; k < N; k++) {
      const y = 1 - (1.65 * (k + 0.5)) / N,
        q = Math.sqrt(Math.max(0, 1 - y * y)),
        a = k * 2.399,
        rr = 0.62 + R() * 0.34,
        c = [Math.cos(a) * q * 4 * rr, 5.5 + y * 4 * rr, Math.sin(a) * q * 4 * rr],
        id = [6, 7, 3, 7, 6][k % 5],
        u = (id % 4) / 4,
        v = (id >> 2) / 2,
        w = 1.7 + R() * 0.6,
        v0 = id === 3 ? 0.03 : 0.16,
        b = k & 1 ? [0.245, 0.005] : [0.005, 0.245];
      const col = [
          Math.cos(a) * q * 0.5 + 0.5,
          y * 0.5 + 0.5,
          Math.sin(a) * q * 0.5 + 0.5,
          0.5 + 0.5 * Math.min(1, Math.max(0, (c[1] - 1.8) / 6)),
        ],
        s0 = g.p.length / 3;
      for (const [s, h, uu, vv] of [
        [-1, -0.8, b[0], 0.495],
        [1, -0.8, b[1], 0.495],
        [1, 0.8, b[1], v0],
        [-1, 0.8, b[0], v0],
      ])
        g.v(...c, s * w, h * w, 0, col, u + uu, v + vv);
      g.i.push(s0, s0 + 1, s0 + 2, s0, s0 + 2, s0 + 3);
    }
    return g;
  };
  pineGeo = shrubGeo = () => {
    const g = new Geo();
    g.beam([0, 0, 0], [0, 1, 0], 0.1, C('#000000'), 0.1, 3);
    return g;
  }; // tidak dipakai di dunia ini
  const papanGeo = () => {
    const g = new Geo();
    g.quad(
      [-0.5, 0, 0],
      [0.5, 0, 0],
      [0.5, 1, 0],
      [-0.5, 1, 0],
      [0, 0, 1],
      [1, 1, 1, 1],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    );
    return g;
  };
  function atap(g, w, d, y, t, col, lebih = 0.7) {
    const X = w / 2 + lebih,
      Z = d / 2 + lebih,
      l = Math.hypot(t, X),
      n = [t / l, X / l];
    for (const s of [-1, 1]) {
      g.quad([s * X, y, -Z], [s * X, y, Z], [0, y + t, Z], [0, y + t, -Z], [s * n[0], n[1], 0], col);
    }
  }
  const rumahGeo = () => {
    const g = new Geo(),
      dd = C('#a39c8f', 0.03),
      gt = C('#8a5140', 0.04),
      kc = C('#2a3034', 0.5);
    g.box(0, 1.2, 0, 7, 3.6, 9, dd);
    atap(g, 7, 9, 2.8, 2.1, gt);
    for (const s of [-1, 1]) {
      g.i.push(
        g.v(-3.5, 3, s * 4.5, 0, 0, s, dd),
        g.v(3.5, 3, s * 4.5, 0, 0, s, dd),
        g.v(0, 4.9, s * 4.5, 0, 0, s, dd),
      );
      g.box(s * 1.8, 1.7, 4.52, 1.3, 1.2, 0.05, kc);
      g.box(s * 3.52, 1.7, 1.5, 0.05, 1.2, 1.4, kc);
    }
    g.box(0, 1.1, 4.53, 1, 2.1, 0.05, C('#6b4a34', 0.1));
    g.box(5.1, 0.8, -1.5, 3.4, 2.8, 5, dd);
    g.quad(
      [3.4, 2.7, -4.6],
      [7.2, 2.3, -4.6],
      [7.2, 2.3, 1.6],
      [3.4, 2.7, 1.6],
      [0.1, 0.99, 0],
      C('#8f8f8a', 0.3),
    );
    return g;
  };
  const saungGeo = () => {
    const g = new Geo(),
      ky = C('#6d5b45', 0.03);
    for (const x of [-1.1, 1.1])
      for (const z of [-1.4, 1.4]) g.beam([x, -0.3, z], [x, 1.9, z], 0.1, ky, 0.1, 4);
    g.box(0, 0.5, 0, 2.3, 0.1, 2.9, ky);
    atap(g, 2.4, 3, 1.85, 0.75, C('#a9a8a2', 0.35), 0.35);
    return g;
  };

  const bengkok = g => {
    // bentuk lurus di sumbu x dilengkungkan mengikuti rel
    for (let k = 0; k < g.p.length; k += 3) {
      const X = g.p[k],
        z = g.p[k + 2],
        s = (2 * X) / LENGKUNG,
        l = Math.sqrt(1 + s * s),
        a = g.n[k],
        c = g.n[k + 2];
      g.p[k] = X - (z * s) / l;
      g.p[k + 2] = trackZ(X) + z / l;
      g.n[k] = (a - c * s) / l;
      g.n[k + 2] = (a * s + c) / l;
    }
    return g;
  };
  viaductGeo = function () {
    // jembatan beton seperti di frame 5
    const g = new Geo(),
      bt = C('#a39f96', 0.04),
      bt2 = C('#8d897f', 0.04),
      bj = C('#59605f', 0.3),
      kr = C('#8a7a72', 0.02),
      tz = x => groundAt(x, trackZ(x));
    let x0 = -20,
      x1 = 20;
    while (tz(x0) < DECK - 2.2 && x0 > -280) x0--;
    while (tz(x1) < DECK - 2.2 && x1 < 280) x1++;
    World.span = [x0, x1];
    for (let x = -306; x < 306; x += 6) {
      g.box(x + 3, DECK - 0.33, 0, 6.02, 0.5, 3.5, kr);
      for (const s of [-0.55, 0.55]) g.box(x + 3, DECK + 0.14, s, 6.02, 0.15, 0.09, C('#9c8d82', 0.7));
    }
    for (let x = -304; x < 304; x += 1.6) g.box(x, DECK - 0.04, 0, 0.26, 0.16, 2.3, C('#776d66'));
    const n = Math.max(3, Math.round((x1 - x0) / 25)),
      L = (x1 - x0) / n;
    for (let k = 0; k < n; k++) {
      const a = x0 + k * L;
      for (let e = 0; e < 4; e++) {
        const x = a + ((e + 0.5) * L) / 4;
        for (const s of [-1.05, 1.05])
          g.box(x, DECK - 1.55, s, L / 4 - (e === 3 ? 0.12 : -0.01), 1.9, 0.75, bt);
        g.box(x, DECK - 0.62, 0, L / 4 + 0.02, 0.22, 4.9, bt);
        for (const s of [-2.4, 2.4]) g.box(x, DECK + 0.55, s, L / 4 + 0.02, 0.06, 0.06, bj);
      }
      for (let x = a; x < a + L; x += 3) for (const s of [-2.4, 2.4]) g.box(x, DECK, s, 0.07, 1.15, 0.07, bj);
    }
    World.towers = [];
    for (let k = 1; k < n; k++) {
      const x = x0 + k * L,
        y0 = tz(x) - 1.2,
        y1 = DECK - 3.3;
      World.towers.push([x, trackZ(x)]);
      g.beam([x, y0, 0], [x, y1, 0], 4.1, bt2, 3.1, 4);
      g.box(x, y1 + 0.35, 0, 2.3, 0.9, 4.4, bt);
      g.box(x, y0 + 0.7, 0, 4.4, 1.7, 5, bt2);
    }
    for (const x of [x0 - 1.6, x1 + 1.6]) g.box(x, DECK - 3, 0, 3.4, 5, 5.4, bt2);
    for (const s of [-1, 1]) {
      const x = s * 303;
      g.box(x, DECK + 2.4, -4, 3, 8, 3, bt2);
      g.box(x, DECK + 2.4, 4, 3, 8, 3, bt2);
      g.box(x, DECK + 7.3, 0, 3.2, 3.6, 11, bt2);
      g.box(x + s * 4, DECK + 2.4, 0, 0.4, 7, 6, C('#0c0c0b', 0));
    }
    return bengkok(g);
  };
  trainGeo = function () {
    // lok putih merah, kereta putih bergaris biru
    const g = new Geo(),
      pt = C('#e4e5e2', 0.5),
      mr = C('#b3232c', 0.45),
      br = C('#3f7fb8', 0.5),
      hj = C('#3f9b76', 0.5),
      kc = C('#161c20', 0.95),
      bw = C('#34332f', 0.1),
      at = C('#b9bcba', 0.25),
      Y = DECK + 0.25;
    g.box(-1, Y + 1.1, 0, 15.6, 0.35, 2.75, bw);
    g.box(-1.6, Y + 2.35, 0, 10.6, 2.2, 2, pt);
    g.box(-1.6, Y + 1.75, 0, 10.7, 1, 2.06, mr);
    g.box(-1.6, Y + 3.5, 0, 9.6, 0.22, 1.7, at);
    for (const [x, w] of [
      [5, 2.6],
      [-8, 2.2],
    ]) {
      g.box(x, Y + 2.5, 0, w, 2.5, 2.8, pt);
      g.box(x, Y + 3.05, 0, w + 0.05, 0.8, 2.3, kc);
      g.box(x, Y + 3.05, 0, w * 0.55, 0.8, 2.86, kc);
      g.box(x, Y + 3.85, 0, w + 0.2, 0.2, 2.7, at);
    }
    g.box(6.7, Y + 1.75, 0, 1, 1.1, 2.3, mr);
    for (const s of [-1, 1]) {
      g.box(-1, Y + 2, s * 1.36, 13, 0.05, 0.05, pt);
      for (let x = -7; x < 6; x += 1.6) g.box(x, Y + 1.6, s * 1.36, 0.05, 0.8, 0.05, pt);
    }
    for (let k = 1; k < 8; k++) {
      const x = -k * 20.6 + 1.7,
        ws = k === 1 ? hj : br;
      g.m = [0, 0, 1, 0, 1, 0, -1, 0, 0, x, Y, 0];
      g.loft(
        [
          [-10, 2.25, 2.85, 3.1],
          [10, 2.25, 2.85, 3.1],
        ],
        pt,
        20,
        5,
      );
      g.m = null;
      for (const s of [-1, 1]) {
        g.box(x, Y + 2.65, s * 1.425, 16.4, 0.85, 0.03, kc);
        g.box(x, Y + 1.85, s * 1.43, 19.6, 0.3, 0.03, ws);
        for (const e of [-9.1, 9.1]) g.box(x + e, Y + 2.15, s * 1.43, 0.8, 2, 0.04, at);
      }
      for (const e of [-6.5, 6.5]) g.box(x + e, Y + 3.9, 0, 3, 0.32, 1.7, at);
      g.box(x + 10.3, Y + 2.1, 0, 0.7, 2.5, 1.9, bw);
      g.box(x, Y + 0.75, 0, 9, 0.7, 2.2, bw);
    }
    for (let k = 0; k < 8; k++) {
      const x = k ? -k * 20.6 + 1.7 : -1.3;
      for (const b of [-6.8, 6.8]) {
        const e = k ? b : b * 0.72;
        g.box(x + e, Y + 0.45, 0, 3, 0.5, 2.2, bw);
        for (const w of [-0.95, 0.95])
          for (const s of [-0.72, 0.72])
            g.beam(
              [x + e + w, Y + 0.4, s - 0.08],
              [x + e + w, Y + 0.4, s + 0.08],
              0.9,
              C('#55534f', 0.5),
              0.9,
              8,
            );
      }
    }
    return g;
  };

  const muat = (nama, scene, mip) =>
    new Promise((ok, gagal) => {
      const t = new BABYLON.Texture('aset/' + nama, scene, {
        noMipmap: !mip,
        invertY: false,
        samplingMode: mip ? 3 : 2,
        onLoad: () => ok(t),
        onError: m => gagal(Error('Tekstur ' + nama + ' gagal dimuat. ' + (m || ''))),
      });
      t.wrapU = 1;
      t.wrapV = mip ? 1 : 0;
      if (mip) t.anisotropicFilteringLevel = 4;
    });
  World.muat = async function (scene) {
    const [sky, bukit, tanah, kanopi, daun] = await Promise.all([
      muat('langit.jpg', scene),
      muat('bukit.webp', scene),
      muat('tanah.png', scene, 1),
      muat('kanopi.jpg', scene, 1),
      muat('pohon.webp', scene, 1),
    ]);
    daun.wrapU = daun.wrapV = 0;
    Object.assign(tex, { sky, bukit, tanah, kanopi, leaf: daun });
  };

  // ---------- shader ----------
  World.shaders = function (S, COMMON) {
    S.objVertexShader = S.objVertexShader
      .replace('uniform float time,sway;', 'uniform float time,sway,bend;')
      .replace(
        'gl_Position=viewProjection*w;',
        `if(bend>.5){float X=w.x,s=X*${(2 / LENGKUNG).toFixed(7)},l=sqrt(1.+s*s);w.x=X-w.z*s/l;w.z=${TRACK_Z.toFixed(1)}+X*X/${LENGKUNG.toFixed(1)}+w.z/l;vN=vec3((vN.x-vN.z*s)/l,vN.y,(vN.x*s+vN.z)/l);vP=w.xyz;}gl_Position=viewProjection*w;`,
      );
    // Foto sudah berupa warna jadi, jadi cahaya dan kabutnya dihitung langsung di warna layar.
    const FOTO = `uniform vec3 kabut;vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}`;
    S.objFragmentShader = S.objFragmentShader
      .replace('void main(){', FOTO + '\nvoid main(){')
      .replace('uniform float size;', 'uniform float size,bend;')
      .replace('if(vP.y<clipY)discard;', 'if(bend>.5&&abs(vP.x)>302.)discard;')
      .replace(
        /if\(vU\.x>=0\.\)\{[\s\S]*?return;\}/,
        `if(vU.x>=0.){vec4 t=texture2D(leafT,vU,-.5);if(t.a<.45)discard;float sh=mix(1.,texture2D(bakeT,vP.xz/size+.5).b,.3);float w=clamp(dot(n,sunDir)*.6+.4,0.,1.);gl_FragColor=vec4(udara(t.rgb*vT.rgb*vC.r*(.62+.75*w*sh),vP),1.);return;}`,
      );
    S.gumpalVertexShader = `precision highp float;attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv;
#include<instancesDeclaration>
attribute vec4 tint;uniform mat4 viewProjection;uniform vec3 eye,sunDir;uniform float time,size;uniform sampler2D bakeT;varying vec3 vP,vT;varying vec2 vU;varying float vL;
void main(){mat4 m=mat4(world0,world1,world2,world3);vec3 c=(m*vec4(position,1.)).xyz;float s=length(world0.xyz);c.x+=sin(time*1.2+c.x*.3+c.z*.2)*.07*max(position.y-3.,0.)*.4;vU=uv;
if(normal.z>.5){vP=c;vT=color.rgb;vL=.7;}else{vec3 d=normalize(eye-c),r=normalize(vec3(d.z,0.,-d.x)),u=cross(d,r);vP=c+(r*normal.x+u*normal.y)*s;vec3 n=normalize(color.rgb*2.-1.+vec3(0.,.25,0.));float sh=texture2D(bakeT,(c.xz+sunDir.xz*6.)/size+.5).b;vT=tint.rgb;vL=color.a*(.66+.62*clamp(dot(n,sunDir)*.65+.35,0.,1.)*mix(.6,1.,sh));}
gl_Position=viewProjection*vec4(vP,1.);}`;
    S.gumpalFragmentShader = `precision highp float;uniform vec3 eye;uniform float haze,fogD,fogK;uniform sampler2D leafT;varying vec3 vP,vT;varying vec2 vU;varying float vL;${FOTO}
void main(){vec3 a=vec3(1.);if(vU.x>=0.){vec4 t=texture2D(leafT,vU,-.6);if(t.a<.5)discard;a=t.rgb;}gl_FragColor=vec4(udara(a*vT*vL,vP),1.);}`;
    S.papanVertexShader = `precision highp float;attribute vec3 position;attribute vec2 uv;
#include<instancesDeclaration>
attribute vec4 tint;uniform mat4 viewProjection;uniform vec3 eye;uniform float size,time;uniform sampler2D bakeT;varying vec3 vP,vT;varying vec2 vU;varying float vY,vS;
vec2 uk(float i){${UK.map((u, i) => `if(i<${i}.5)return vec2(${u.map(v => v.toFixed(2)).join(',')});`).join('')}return vec2(1.);}
void main(){vec3 c=world3.xyz;float s=length(world0.xyz),id=floor(tint.w+.01),f=fract(tint.w)*10.;vec2 u=uk(id)*s;vec3 d=normalize(eye-c),r=normalize(vec3(d.z,0.,-d.x)),a=normalize(mix(vec3(0.,1.,0.),cross(d,r),.5*abs(d.y)+.12));
float x=position.x;vec3 p=c+r*x*u.x+a*(position.y*u.y-.35*s);p.x+=sin(time*1.1+c.x*.3+c.z*.2)*.05*position.y*s;vP=p;vY=position.y;vT=tint.rgb;float fx=f>.5?1.-uv.x:uv.x;vU=vec2((mod(id,4.)+.004+fx*.992)*.25,(floor(id*.25)+.996-uv.y*.992)*.5);
vS=distance(c.xz,vec2(0.))<470.?texture2D(bakeT,(c.xz+sunDir_.xz*7.)/size+.5).b:1.;gl_Position=viewProjection*vec4(p,1.);}`
      .replace('sunDir_', 'sunDir')
      .replace('uniform vec3 eye;', 'uniform vec3 eye,sunDir;');
    S.papanFragmentShader = `precision highp float;uniform vec3 eye;uniform float haze,fogD,fogK;uniform sampler2D leafT;varying vec3 vP,vT;varying vec2 vU;varying float vY,vS;${FOTO}
void main(){vec4 t=texture2D(leafT,vU,-.6);float px=length(fwidth(vU*vec2(2048.,1024.)));if(t.a*(1.+min(px*.05,.7))<.5)discard;gl_FragColor=vec4(udara(t.rgb*vT*mix(.6,1.,smoothstep(0.,.45,vY))*mix(.8,1.08,vS),vP),1.);}`;

    S.waterFragmentShader = S.waterFragmentShader.replace(
      'mix(vec3(.11,.105,.07),vec3(.016,.04,.034),smoothstep(0.,1.7,dep))',
      `mix(${glsl(108, 98, 78)},${glsl(74, 72, 56)},smoothstep(0.,1.2,dep))`,
    );
    const LANGIT = `uniform sampler2D skyT;vec3 foto(vec3 r){return texture2D(skyT,vec2(.5+atan(r.x,-r.z)/6.28319,1.-asin(clamp(r.y,0.,1.))/1.5708)).rgb;}\n`;
    const TANAH =
      LANGIT +
      `varying vec3 vP,vN;uniform sampler2D bakeT,noiT,fieldT,tanahT,kanT;uniform float size,isFar;
vec3 ramp(vec3 a,vec3 b,float t){return mix(a,b,t);}
void main(){vec3 p=vP;vec2 uv=p.xz/size+.5;float d=length(p-eye);vec3 v=(eye-p)/d;vec3 n;float sh=1.,ao=1.;vec3 c;
vec4 n1=texture2D(noiT,p.xz/61.),n2=texture2D(noiT,p.xz/9.7+.3);
vec4 t1=texture2D(tanahT,p.xz/9.),t2=texture2D(tanahT,vec2(p.x*.8+p.z*.6,p.z*.8-p.x*.6)/31.);
if(isFar>.5)t1=t2;vec3 kan=texture2D(kanT,vec2(p.x*.92-p.z*.39,p.z*.92+p.x*.39)/46.).rgb;kan=pow(kan,vec3(2.2))*vec3(${[0, 1, 2].map(i => ((0.62 / RATA[i]) * 3).toFixed(3)).join(',')});
if(isFar>.5){n=normalize(vN);vec4 a=texture2D(noiT,p.xz/433.+.2);float hutan=smoothstep(.3,.42,a.r*.6+a.g*.4+(1.-n.y)*.8);c=mix(${glsl(58, 76, 32)},${glsl(104, 100, 56)},smoothstep(.5,.75,n1.r))*(.75+.5*t2.b);c=mix(c,kan,hutan);gl_FragColor=vec4(tone(air(lit(c,n,1.,.95),p)),1.);return;}
vec4 k=texture2D(bakeT,uv),f=texture2D(fieldT,(floor(uv*1024.)+.5)/1024.),g=texture2D(fieldT,uv);
n=vec3((k.xy-.50196)*2.008,0.).xzy;n.y=sqrt(max(1.-dot(n.xz,n.xz),.02));sh=k.b;ao=k.a;float fo=clamp((1.-k.a)*2.3,0.,1.);
float jauh=smoothstep(25.,140.,d);vec4 q=mix(t1*.72+t2*.28,t2*.6+.2,jauh);
vec3 rum=mix(${glsl(34, 50, 18)},${glsl(94, 120, 50)},q.b)*(.8+.45*n1.r);rum=mix(rum,${glsl(120, 112, 66)}*(.5+q.b),smoothstep(.62,.85,n1.b)*.4);
c=mix(rum,kan,fo*.75);c=mix(c,mix(${glsl(74, 50, 38)},${glsl(138, 98, 74)},q.g),smoothstep(.3,.45,1.-n.y+(n2.r-.5)*.2)*.6);float air_=0.;
if(g.a>.02){float ds=g.b*3.,w=fwidth(ds)+.05,T=f.r,rn=f.g;
 vec3 lumpur=mix(${glsl(48, 40, 32)},${glsl(122, 106, 94)},q.g);
 vec3 muda=mix(lumpur*.85,${glsl(84, 110, 44)},smoothstep(.45,.85,q.r));
 vec3 hijau=mix(${glsl(42, 54, 20)},${glsl(98, 124, 50)},q.r*.65+q.b*.35);
 vec3 kuning=mix(${glsl(76, 76, 28)},${glsl(136, 130, 64)},q.a*.8+q.r*.2);
 vec3 panen=mix(${glsl(58, 48, 36)},${glsl(116, 104, 76)},q.r);panen=mix(panen,${glsl(164, 146, 108)}*(.6+.6*q.g),smoothstep(.6,.86,n1.g*.55+n2.b*.45)*.8);
 float a1=step(.27,T),a2=step(.52,T),a3=step(.78,T);vec3 s=mix(mix(mix(muda,hijau,a1),kuning,a2),panen,a3);s=mix(s,lumpur,smoothstep(.62,.8,n2.r*.5+n1.b*.5)*.55*(1.-a2*(1.-a3)));s*=.86+.28*rn;
 float parit=smoothstep(w,0.,abs(ds-.98+(n2.g-.5)*.3)-.2)*step(.62,rn)*(1.-a2);
 air_=max((1.-a1)*smoothstep(.7,.3,q.r+(n2.r-.5)*.5)*.85,parit*.8);s=mix(s,lumpur*.6,air_);
 float pem=smoothstep(.6+w,.6-w,ds+(q.b-.5)*.45+(n2.g-.5)*.3);pem*=mix(1.,.65,smoothstep(.4,1.6,w));s=mix(s,mix(${glsl(40, 58, 20)},${glsl(108, 136, 56)},q.b),pem);s*=1.-.4*smoothstep(.4,0.,abs(ds-.85))*(1.-pem)*(1.-jauh);
 air_*=1.-pem;float mm=smoothstep(.35,.6,g.a);c=mix(c,s,mm);air_*=mm;ao=mix(ao,1.,mm);}
float tepi=1.-smoothstep(.2,.95,p.y+(n2.r-.5)*.9);c=mix(c,mix(${glsl(62, 56, 48)},${glsl(150, 142, 130)},q.g*.7+n2.g*.3)*mix(1.,.5,smoothstep(.3,-.2,p.y)),tepi);
n=normalize(n+vec3(n2.r-.5,0.,n2.b-.5)*.22*(1.-air_));vec3 o=lit(c,n,sh,ao);
if(air_>.01){vec3 m=normalize(vec3((n2.r-.5)*.05,1.,(t1.g-.5)*.04));vec3 rf=reflect(-v,m);rf.y=abs(rf.y);float fr=.06+.94*pow(1.-max(dot(m,v),0.),3.5);vec3 l=foto(rf);l=pow(l,vec3(2.2))*.95;o=mix(o,l,air_*clamp(fr,0.,.62)*mix(1.,.6,smoothstep(60.,260.,d)));}
gl_FragColor=vec4(tone(air(o,p)),1.);}`;
    S.landFragmentShader = S.patchFragmentShader = COMMON + TANAH;
    S.landVertexShader = `precision highp float;attribute vec3 position,normal;uniform mat4 world,viewProjection;uniform vec2 org;uniform float cut;varying vec3 vP,vN;void main(){vec4 w=world*vec4(position,1.);vP=w.xyz;vN=normal;vec2 q=abs(w.xz-org);w.y-=6.*step(max(q.x,q.y),cut-9.);gl_Position=viewProjection*w;}`;
    // Tanah dekat: kisi rapat yang ikut drone, tingginya dibaca dari tekstur supaya undakan sawah berbentuk.
    S.patchVertexShader = `precision highp float;attribute vec3 position;uniform mat4 viewProjection;uniform vec2 org;uniform float size;uniform sampler2D hT;varying vec3 vP,vN;void main(){vec2 g=position.xz+org;vP=vec3(g.x,texture2D(hT,g/size+.5).r,g.y);vN=vec3(0.,1.,0.);gl_Position=viewProjection*vec4(vP,1.);}`;
    S.skyFragmentShader = `precision highp float;varying vec3 vD;uniform vec3 kabut;uniform sampler2D skyT,bukT;void main(){vec3 v=normalize(vD);float e=asin(v.y),u=.5+atan(v.x,-v.z)/6.28319;vec3 c=texture2D(skyT,vec2(u,1.-max(e,.001)/1.5708)).rgb;vec4 h=texture2D(bukT,vec2(u,(9.-e*57.29578)/15.469));c=mix(c,h.rgb,h.a*step(e,.156));gl_FragColor=vec4(mix(c,kabut*.8,smoothstep(-.06,-.11,e)),1.);}`;
    S.grassVertexShader = `precision highp float;attribute vec3 position;attribute vec2 uv;
#include<instancesDeclaration>
attribute vec4 tint;uniform mat4 viewProjection;uniform vec3 eye;uniform float time,size,range;uniform sampler2D hT,fieldT,bakeT;varying vec3 vP,vA;varying vec2 vU;varying float vR,vK,vS;
void main(){vec2 s=tint.xy*range;vec2 g=s+range*floor((eye.xz-s)/range+.5);vec2 q0=g/size+.5;float y=texture2D(hT,q0).r;vec4 f=texture2D(fieldT,(floor(q0*1024.)+.5)/1024.),b=texture2D(bakeT,q0);float d=distance(g,eye.xz),k=1.-smoothstep(range*.3,range*.48,d);
float sw=step(.5,f.a),pm=step(f.b*3.,.7),T=f.r;float t=mix(mix(mix(.42,.72,step(.27,T)),.82,step(.52,T)),.2,step(.78,T));vec3 a=mix(mix(mix(${glsl(62, 82, 30, 1.4)},${glsl(66, 86, 32, 1.4)},step(.27,T)),${glsl(120, 114, 52, 1.35)},step(.52,T)),${glsl(150, 128, 92)},step(.78,T));
vec3 liar=mix(${glsl(54, 72, 28, 1.35)},${glsl(104, 104, 54, 1.2)},step(.8,tint.z));sw*=1.-pm;t=mix(.42+tint.z*.55,t,sw);vA=mix(liar,a,sw);float fo=clamp((1.-b.a)*2.3,0.,1.);
float rel=abs(g.y-(${TRACK_Z.toFixed(1)}+g.x*g.x/${LENGKUNG.toFixed(1)}));float sc=t*k*step(.75,y)*(1.-.5*fo)*(1.-step(rel,4.)*step(${(DECK - 2).toFixed(1)},y));float r=tint.w*6.28;vec3 q=position;q.xz=mat2(cos(r),sin(r),-sin(r),cos(r))*q.xz;q*=vec3(.45+sc*.5,sc*1.25,.45+sc*.5)*step(.01,sc);
vK=position.y;q.x+=sin(time*1.8+g.x*.4+g.y*.23)*.08*vK*sc;vP=vec3(g.x,y-.03,g.y)+q;vU=uv;vR=tint.z;vS=b.b;gl_Position=viewProjection*vec4(vP,1.);}`;
    S.grassFragmentShader =
      COMMON +
      `varying vec3 vP,vA;varying vec2 vU;varying float vR,vK,vS;
void main(){float x=vU.x*8.,id=floor(x),fx=fract(x)-.5;float hh=.5+.5*fract(sin(id*12.9+vR*78.)*43758.);float lean=(fract(sin(id*7.1+vR*31.)*9571.)-.5)*1.1*vU.y;if(abs(fx+lean)>.27*(1.-vU.y/hh)||vU.y>hh)discard;
vec3 c=vA*(.4+.95*vK);vec3 v=normalize(eye-vP);float tr=pow(max(dot(-v,sunDir),0.),4.);gl_FragColor=vec4(tone(air(lit(c,vec3(0.,1.,0.),vS,.9)+c*sunCol*tr*vS*.4,vP)),1.);}`;
  };

  // ---------- memasang ke scene ----------
  // tint = warna (sekitar 1) + nomor kotak atlas; pecahan .1 berarti dicerminkan
  const pilih = (daftar, r) => {
    const a = hash2((r * 1e6) | 0, 5),
      b = hash2((r * 1e6) | 0, 9),
      c = hash2((r * 1e6) | 0, 13),
      k = 0.82 + a * 0.42;
    return [
      k * (0.92 + c * 0.28),
      k * (0.97 + c * 0.08),
      k * 0.92,
      daftar[(b * daftar.length) | 0] + (a > 0.5 ? 0.1 : 0),
    ].map((e, i, q) => (i < 3 && q[3] < 1 ? e * [0.72, 1, 0.62][i] : e));
  };
  const daunT = r => pilih([3, 3, 4, 5, 5, 3, 4, 6, 0], r),
    semakT = r => pilih([6, 7, 7], r),
    pisangT = r => pilih([1, 2], r),
    jauhT = r => pilih([3, 4, 5, 6, 3], r);
  World.batu = 0.42;
  World.tint = {
    batu: r => {
      const v = 0.5 + r * 0.35;
      return [v, v * 0.97, v * 0.9, 1];
    },
    rumah: r => {
      const v = 0.75 + r * 0.4;
      return r > 0.84 ? [v * 0.72, v * 0.92, v * 1.05, 1] : [v, v * (0.92 + r * 0.1), v * 0.92, 1];
    },
    saung: r => (r > 0.7 ? [0.45, 0.75, 1.25, 1] : [1, 1, 1, 1]),
  };
  // Tiap kelompok tanaman: hanya yang masuk pandangan yang dikirim ke GPU, dibagi per tingkat detail.
  const kelompok = [],
    hit = new Uint32Array(257);
  function kelola(daftar, tint, tingkat) {
    const n = daftar.length,
      mt = new Float32Array(n * 16),
      tn = new Float32Array(n * 4);
    daftar.forEach((t, k) => {
      const c = Math.cos(t[4]) * t[3],
        s = Math.sin(t[4]) * t[3];
      mt.set([c, 0, s, 0, 0, t[3] * (0.9 + t[5] * 0.25), 0, 0, -s, 0, c, 0, t[0], t[1], t[2], 1], k * 16);
      tn.set(tint(t[5]), k * 4);
    });
    for (const g of tingkat) {
      g.m = new Float32Array(Math.max(1, n) * 16);
      g.t = new Float32Array(Math.max(1, n) * 4);
      g.mesh.thinInstanceSetBuffer('matrix', g.m, 16, false);
      g.mesh.thinInstanceSetBuffer('tint', g.t, 4, false);
      g.mesh.alwaysSelectAsActiveMesh = true;
    }
    kelompok.push({ n, mt, tn, tingkat, urut: new Uint32Array(n), jr: new Uint8Array(n) });
  }
  let lx = 1e9,
    ly = 0,
    lz = 0,
    lf = 9,
    lp = 9,
    lw = 0;
  World.lod = function (paksa) {
    const c = cam.position,
      f = cam.getForwardRay(1).direction,
      arah = Math.atan2(f.x, f.z),
      pitch = Math.asin(Math.max(-1, Math.min(1, f.y))),
      rasio = engine.getRenderWidth() / engine.getRenderHeight();
    let da = arah - lf;
    da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (
      !paksa &&
      da < 0.05 &&
      Math.abs(pitch - lp) < 0.08 &&
      lw === rasio &&
      (c.x - lx) ** 2 + (c.y - ly) ** 2 + (c.z - lz) ** 2 < 4
    )
      return;
    lx = c.x;
    ly = c.y;
    lz = c.z;
    lf = arah;
    lp = pitch;
    lw = rasio;
    const setengah = Math.min(3.1, Math.atan(Math.tan(cam.fov / 2) * rasio) + 0.1 + Math.abs(pitch) * 0.6),
      cosH = Math.cos(setengah),
      fl = Math.hypot(f.x, f.z) || 1,
      fx = f.x / fl,
      fz = f.z / fl;
    for (const { n, mt, tn, tingkat, urut, jr } of kelompok) {
      for (const g of tingkat) g.k = 0;
      hit.fill(0);
      for (let i = 0; i < n; i++) {
        const o = i * 16,
          dx = mt[o + 12] - c.x,
          dz = mt[o + 14] - c.z,
          q = Math.sqrt(dx * dx + dz * dz);
        if (q > 14 && dx * fx + dz * fz < cosH * q - 7) {
          jr[i] = 255;
          continue;
        }
        hit[(jr[i] = Math.min(254, q < 400 ? q * 0.5 : 200 + (q - 400) * 0.05) | 0) + 1]++;
      }
      for (let k = 1; k < 256; k++) hit[k] += hit[k - 1];
      const jml = hit[255];
      for (let i = 0; i < n; i++) if (jr[i] < 255) urut[hit[jr[i]]++] = i;
      for (let e0 = 0; e0 < jml; e0++) {
        const i = urut[e0],
          o = i * 16,
          q = Math.hypot(mt[o + 12] - c.x, mt[o + 14] - c.z);
        for (const g of tingkat)
          if (q < g.max) {
            const k = g.k++;
            for (let e = 0; e < 16; e++) g.m[k * 16 + e] = mt[o + e];
            for (let e = 0; e < 4; e++) g.t[k * 4 + e] = tn[i * 4 + e];
            break;
          }
      }
      for (const g of tingkat) {
        g.mesh.setEnabled(g.k > 0);
        if (!g.k) continue;
        g.mesh.thinInstancePartialBufferUpdate('matrix', g.m.subarray(0, g.k * 16), 0);
        g.mesh.thinInstancePartialBufferUpdate('tint', g.t.subarray(0, g.k * 4), 0);
        g.mesh.thinInstanceCount = g.k;
      }
    }
  };
  World.pasang = function () {
    const O = ['leafT', 'bakeT'],
      T = World.tint,
      diam = mat('obj', O),
      rel = mat('obj', O, { bend: 1 });
    const buat = (nama, geo, m) => {
      const q = geo.mesh(nama, scene);
      q.material = m;
      return (M[nama] = q);
    };
    for (const k of ['pc', 'lc', 'p0', 'p1', 'l1', 'sh']) {
      M[k].dispose();
      M[k] = { setEnabled() {} };
    }
    M.l0.material = mat('gumpal', ['leafT', 'bakeT']);
    const papan = mat('papan', ['leafT', 'bakeT']),
      lembaran = n => buat(n, papanGeo(), papan);
    kelola(World.leaf, daunT, [
      { mesh: M.l0, max: 30 },
      { mesh: lembaran('daun'), max: 1e9 },
    ]);
    kelola(World.shrub, semakT, [{ mesh: lembaran('semak'), max: 260 }]);
    kelola(World.pisang, pisangT, [{ mesh: lembaran('pisang'), max: 1e9 }]);
    kelola(World.jauh, jauhT, [{ mesh: lembaran('jauh'), max: 1e9 }]);
    kelola(World.rumah, T.rumah, [{ mesh: buat('rumah', rumahGeo(), diam), max: 1e9 }]);
    kelola(World.saung, T.saung, [{ mesh: buat('saung', saungGeo(), diam), max: 400 }]);
    for (const m of mats) m.setColor3('kabut', new BABYLON.Color3(158 / 255, 168 / 255, 176 / 255));
    M.train.material = rel;
    M.train.position.z = 0;
    // kisi rapat: 1 sel = 1 titik tekstur tinggi
    const n = 160,
      s = SIZE / HN,
      p = new Float32Array((n + 1) * (n + 1) * 3),
      ix = new Uint32Array(n * n * 6);
    let a = 0,
      b = 0;
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        p[a++] = (i - n / 2) * s;
        p[a++] = 0;
        p[a++] = (j - n / 2) * s;
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * (n + 1) + i;
        ix[b++] = k;
        ix[b++] = k + 1;
        ix[b++] = k + n + 2;
        ix[b++] = k;
        ix[b++] = k + n + 2;
        ix[b++] = k + n + 1;
      }
    M.patch = new BABYLON.Mesh('patch', scene);
    const vd = new BABYLON.VertexData();
    vd.positions = p;
    vd.indices = ix;
    vd.applyToMesh(M.patch);
    M.patch.alwaysSelectAsActiveMesh = true;
    M.patch.material = mat('patch', ['hT', 'bakeT', 'noiT', 'fieldT', 'tanahT', 'kanT', 'skyT']);
    M.land.setFloat('cut', (n / 2) * s);
    // langit digambar terakhir, hanya di piksel yang masih kosong
    scene.setRenderingAutoClearDepthStencil(1, false);
    M.sky.renderingGroupId = 1;
    for (let i = 0; i < 4; i++) scene.getMeshByName('q' + i).renderingGroupId = 1;
  };
  let ox = 1e9,
    oz = 1e9;
  World.tiapFrame = function (E) {
    const s = SIZE / HN,
      x = (Math.floor(E.x / s) + 0.5) * s,
      z = (Math.floor(E.z / s) + 0.5) * s;
    if (x === ox && z === oz) return;
    ox = x;
    oz = z;
    const o = new BABYLON.Vector2(x, z);
    M.patch.material.setVector2('org', o);
    M.land.setVector2('org', o);
  };
  World.warnaPeta = (x, z, y) => {
    const o = petak(x, z),
      F = World.field;
    if (y < 0.1) return [104, 112, 110];
    if (F[o + 3] > 120) {
      if (F[o + 2] < 45) return [104, 122, 66];
      const T = F[o] / 255;
      return T < 0.27
        ? [132, 128, 122]
        : T < 0.52
          ? [112, 134, 66]
          : T < 0.78
            ? [160, 154, 82]
            : [150, 126, 100];
    }
    return bilinear(World.forest, x, z) > 0.4 ? [62, 80, 48] : [108, 122, 74];
  };
}
