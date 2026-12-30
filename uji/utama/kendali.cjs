// Tes angka Kendali di node: node referensi/riset/kendali/tes.js   (kode keluar 1 kalau ada yang gagal). Papan tik ditiru lewat EventTarget.
const w = (globalThis.window = new EventTarget());
globalThis.document = Object.assign(new EventTarget(), { hidden: false });
Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => [] }, configurable: true });
require('../../simulator/kendali.js');
const Kendali = w.Kendali || globalThis.Kendali;
const key = (jenis, code) => w.dispatchEvent(Object.assign(new Event(jenis, { cancelable: true }), { code })),
  tekan = c => key('keydown', c),
  lepas = c => key('keyup', c);
let gagal = 0;
const n2 = v => +v.toFixed(3),
  cek = (nama, ok, ...isi) => {
    if (!ok) gagal++;
    console.log(ok ? 'BAIK ' : 'GAGAL', nama, ...isi);
  };
const baru = (o = {}, p = [0, 20, 0]) => {
  const K = Kendali.buat({ tinggi: () => 0, batas: 1e5, ...o }),
    D = { p: { x: p[0], y: p[1], z: p[2] }, v: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0 };
  K.ulang(D);
  return {
    K,
    D,
    maju: (t, fps = 60, f) => {
      const n = Math.round(t * fps);
      for (let i = 0; i < n; i++) {
        K.langkah(1 / fps, D);
        if (f && f((i + 1) / fps) === false) break;
      }
    },
  };
};
const acak = b => () => {
  b |= 0;
  b = (b + 0x6d2b79f5) | 0;
  let t = Math.imul(b ^ (b >>> 15), 1 | b);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// dunia tes: bukit dan teras, rumah, tiang, dan jembatan yang bisa dilewati di bawahnya
const tanah = (x, z) => {
  const q = 12 + 7 * Math.sin(x * 0.021) * Math.cos(z * 0.017) + 1.5 * Math.sin(x * 0.11 + z * 0.07),
    k = Math.floor(q / 0.6),
    f = q / 0.6 - k;
  return 0.6 * (k + Math.min(1, Math.max(0, (f - 0.8) / 0.2)));
};
const jepitT = v => Math.max(-1, Math.min(1, v)),
  R0 = acak(5),
  L = [];
for (let i = 0; i < 260; i++) {
  const x = (R0() - 0.5) * 380,
    z = (R0() - 0.5) * 380;
  if (Math.hypot(x, z) < 9) continue;
  const g = tanah(x, z);
  L.push(
    i % 3
      ? { x, z, r: 0.1 + R0() * 0.3, atas: g + 5 + R0() * 9 }
      : { x, z, lebar: 6 + R0() * 14, panjang: 6 + R0() * 14, putar: R0() * 3, atas: g + 4 + R0() * 9 },
  );
}
L.push({ x: 0, z: -60, lebar: 200, panjang: 12, putar: 0, atas: 32, bawah: 30 });
const halangan = Kendali.halangan(L),
  dunia = { tinggi: tanah, halangan, batas: 190 };

const padat = (() => {
    const r = acak(8),
      P = [];
    for (let i = 0; i < 220; i++) {
      const x = (r() - 0.5) * 130,
        z = (r() - 0.5) * 130;
      if (Math.hypot(x, z) < 5) continue;
      const g = tanah(x, z);
      P.push(
        i % 3
          ? { x, z, r: 0.1 + r() * 0.3, atas: g + 5 + r() * 9 }
          : { x, z, lebar: 2 + r() * 8, panjang: 2 + r() * 8, putar: r() * 3, atas: g + 1 + r() * 9 },
      );
    }
    return P;
  })(),
  dunia2 = { tinggi: tanah, halangan: Kendali.halangan(padat), batas: 62, langit: 8 };
const batasM = { tenang: [4, 1.5, 1], normal: [8, 2, 1.8], cepat: [13, 4, 3] };
for (const m in batasM) {
  const [vm, nm, tm] = batasM[m];
  let A = baru({ angin: 0 }),
    { K, D } = A;
  K.mode(m);
  let t95 = 0,
    t50 = 0,
    v = 0,
    pm = 0,
    dy = 0;
  K.tongkat(0, 0, 0, 1);
  A.maju(14, 60, t => {
    v = -D.v.z;
    if (!t50 && v > vm * 0.5) t50 = t;
    if (!t95 && v > vm * 0.95) t95 = t;
    pm = Math.max(pm, D.pitch);
    dy = Math.max(dy, Math.abs(D.p.y - 20));
  });
  const z0 = D.p.z;
  let th = 0,
    pb = 0;
  K.tongkat(0, 0, 0, 0);
  let maks = z0;
  A.maju(8, 60, t => {
    if (!th && Math.hypot(D.v.x, D.v.z) < 0.3) th = t;
    pb = Math.min(pb, D.pitch);
    maks = Math.min(maks, D.p.z);
  });
  cek(
    m,
    Math.abs(v - vm) < vm * 0.02,
    'puncak',
    n2(v),
    'm/s | 0-50%',
    n2(t50),
    's, 0-95%',
    n2(t95),
    's | miring maks',
    n2(pm * 57.3),
    '| berhenti',
    n2(z0 - D.p.z),
    'm dalam',
    n2(th),
    's, miring rem',
    n2(pb * 57.3),
    ', mundur lagi',
    n2(D.p.z - maks),
    'm, ketinggian berubah',
    n2(dy),
    'm',
  );
  K.tongkat(0, 0, 0, 1);
  A.maju(10);
  const z1 = D.p.z;
  tekan('Space');
  A.maju(6);
  lepas('Space');
  console.log('      rem Spasi', n2(z1 - D.p.z), 'm');
  K.tongkat(0, 0, 0, 0);
  A = baru({ angin: 0 }, [0, 60, 0]);
  A.K.mode(m);
  A.K.tongkat(0, 1, 0, 0);
  A.maju(4);
  const naik = A.D.v.y;
  A.K.tongkat(0, -1, 0, 0);
  A.maju(4);
  const turun = A.D.v.y;
  A.K.tongkat(1, 0, 0, 0);
  A.maju(3);
  const y0 = A.D.yaw;
  A.maju(1);
  cek(
    m,
    Math.abs(naik - nm) < 0.06 && Math.abs(turun + tm) < 0.06 && turun > -naik,
    'naik',
    n2(naik),
    'turun',
    n2(turun),
    'putar',
    n2((A.D.yaw - y0) * 57.3),
    'derajat/s',
  );
  A.K.buang();
  K.buang();
}
{
  // jeda stik ke drone, dari dua video serempak mode N: sinyal 0,1 s; terlihat bergerak 0,32 s; ketukan 0,2 s menghasilkan 0,45-0,77 m/s dengan puncak +-0,5 s; putar 0-84 derajat/s dalam 0,17 s, berhenti dari 130 dalam 0,45 s
  const uji = (mode, stik, lama, ambil) => {
    const { K, D, maju } = baru({ angin: 0 }),
      Z = baru({ angin: 0 });
    K.mode(mode);
    Z.K.mode(mode);
    maju(2, 240);
    Z.maju(2, 240);
    const beda = () => ambil(D) - ambil(Z.D),
      a0 = beda();
    let q = a0,
      mulai = 0,
      lihat = 0,
      p = 0,
      tp = 0,
      nol = 0,
      jr = 0;
    for (let i = 1; i <= 480; i++) {
      K.tongkat(...stik.map(v => (i / 240 <= lama ? v : 0)));
      K.langkah(1 / 240, D);
      Z.K.langkah(1 / 240, Z.D);
      const v = (beda() - q) * 240;
      q = beda();
      if (i === 24) jr = Math.max(...[...K.keadaan.masukan].map(Math.abs));
      if (!mulai && Math.abs(v) > 0.004) mulai = i / 240;
      if (!lihat && Math.abs(q - a0) > 0.01) lihat = i / 240;
      if (Math.abs(v) > Math.abs(p)) {
        p = v;
        tp = i / 240;
      }
      if (i / 240 > lama && !nol && Math.abs(v) < Math.abs(p) * 0.04) nol = i / 240 - lama;
    }
    K.buang();
    Z.K.buang();
    return { mulai, lihat, p, tp, nol, jr };
  };
  for (const m in batasM) {
    const a = uji(m, [0, 0, 1, 0], 0.2, D => D.p.x),
      b = uji(m, [1, 0, 0, 0], 0.8, D => D.yaw),
      c = uji(m, [0, 1, 0, 0], 0.5, D => D.p.y);
    cek(
      'jeda ' + m,
      a.mulai > 0.1 && b.mulai > 0.1 && b.mulai < 0.16 && c.mulai > 0.1 && c.mulai < 0.17 && a.jr > 0.5,
      'mulai: putar',
      n2(b.mulai),
      'naik',
      n2(c.mulai),
      'geser',
      n2(a.mulai),
      's; ketuk geser: terlihat',
      n2(a.lihat),
      's, puncak',
      n2(a.p),
      'm/s di',
      n2(a.tp),
      's; putar puncak',
      n2(b.p * 57.3),
      'berhenti',
      n2(b.nol),
      's',
    );
    if (m === 'normal')
      cek(
        '  sama dengan video',
        a.lihat > 0.26 &&
          a.lihat < 0.38 &&
          a.p > 0.45 &&
          a.p < 0.95 &&
          a.tp < 0.7 &&
          b.nol > 0.35 &&
          b.nol < 0.65,
      );
  }
  {
    const { K, D, maju } = baru({ angin: 0 });
    K.tongkat(0, 0, 0, 1);
    maju(0.05, 240);
    D.p.x = 50;
    D.p.y = 20;
    K.ulang(D);
    K.tongkat(0, 0, 0, 0);
    let v = 0;
    maju(1, 240, () => {
      v = Math.max(v, Math.hypot(D.v.x, D.v.z));
    });
    cek('antrean stik kosong setelah diulang', v < 0.12, 'laju', n2(v));
    K.buang();
  }
}
{
  // melayang
  for (const [nama, y] of [
    ['20 m', 20],
    ['0,5 m', 0.5],
  ]) {
    const { K, D, maju } = baru({}, [0, y, 0]);
    maju(6);
    let a = 0,
      b = 0,
      c = 0,
      v = 0,
      mi = 0,
      s = 0,
      n = 0;
    const x0 = 0,
      z0 = 0;
    maju(60, 60, () => {
      const d = Math.hypot(D.p.x - x0, D.p.z - z0);
      a = Math.max(a, d);
      s += d * d;
      n++;
      b = Math.max(b, Math.abs(D.p.y - y));
      v = Math.max(v, Math.hypot(D.v.x, D.v.z));
      mi = Math.max(mi, Math.hypot(D.pitch, D.roll));
    });
    cek(
      'melayang 60 s di ' + nama,
      a < 0.5 && b < 0.2 && a > 0.02,
      'simpangan datar maks',
      n2(a),
      'rata2',
      n2(Math.sqrt(s / n)),
      'm, tegak',
      n2(b),
      'm, laju maks',
      n2(v),
      ', miring maks',
      n2(mi * 57.3),
      'derajat',
    );
    K.buang();
  }
}
{
  // FPS
  const jalur = (fps, dun) => {
    const { K, D, maju } = baru(dun ? dunia2 : {}, dun ? [0, tanah(0, 0) + 3, 0] : undefined),
      r = acak(9),
      h = [];
    h.jauh = h.kena = 0;
    let kn = 0;
    let hx = 0,
      hz = 0;
    for (let i = 0; i < 120; i++) {
      K.mode(['tenang', 'normal', 'cepat'][(r() * 3) | 0]);
      const q = () => (r() < 0.35 ? 0 : r() * 2 - 1);
      K.tongkat(q(), q(), q(), q());
      if (i % 5 === 0) tekan('ArrowUp');
      if (i % 5 === 2) lepas('ArrowUp');
      maju(0.5, fps, () => {
        if (K.keadaan.benturan > 0.05 && !kn) h.kena++;
        kn = K.keadaan.benturan > 0.05;
      });
      h.jauh += Math.hypot(D.p.x - hx, D.p.z - hz);
      hx = D.p.x;
      hz = D.p.z;
      h.push([D.p.x, D.p.y, D.p.z, D.yaw, D.pitch]);
    }
    K.buang();
    return h;
  };
  for (const dun of [0, 1]) {
    const a = jalur(60, dun);
    for (const f of [30, 144, 20, 240]) {
      const b = jalur(f, dun);
      let e = 0;
      a.forEach((q, i) =>
        q.forEach((v, j) => {
          e = Math.max(e, Math.abs(v - b[i][j]));
        }),
      );
      cek(
        `${f} banding 60 bingkai/s, 60 s ${dun ? 'dengan benturan' : 'udara bebas'}`,
        e < 1e-6,
        'beda terbesar',
        e.toExponential(1),
        'setelah menempuh',
        n2(a.jauh),
        'm,',
        a.kena,
        'benturan',
      );
    }
  }
  const z = f => {
    const { K, D } = baru({ angin: 0 }),
      r = acak(f);
    K.mode('cepat');
    K.tongkat(0, 0, 0, 1);
    let t = 0;
    while (t < 5) {
      const d = Math.min(5 - t, f ? 1 / f : 0.004 + r() * 0.04);
      K.langkah(d, D);
      t += d;
    }
    K.buang();
    return D.p.z;
  };
  const a = z(60);
  cek(
    'waktu bingkai acak 4-44 ms',
    Math.abs(z(0) - a) < 0.06,
    'beda',
    n2(z(0) - a),
    'm setelah',
    n2(-a),
    'm',
  );
}
{
  // acak
  let tot = 0,
    dalam = 0,
    nan = 0,
    luar = 0,
    lompat = 0,
    bentur = 0,
    kn = 0,
    mj = 0;
  for (let b = 1; b <= 12; b++) {
    const { K, D } = baru(dunia2, [0, tanah(0, 0) + 2, 0]),
      r = acak(b),
      fps = [20, 30, 60, 144][b % 4];
    let t = 0,
      x = 0,
      z = 0,
      y = D.p.y,
      u = [0, 0, 0, 0];
    if (b % 2) K.mode('cepat');
    for (let i = 0; i < 10000; i++) {
      if ((t -= 1 / fps) < 0) {
        t = 0.1 + r() * 2.5;
        u = u.map((_, j) => (r() < 0.25 ? 0 : r() * 2 - 1));
        if (r() < 0.5) u[1] = -Math.abs(u[1]) * 0.6;
        K.tongkat(...u);
        if (r() < 0.08) K.pulang();
        if (r() < 0.1) {
          tekan('Space');
        } else lepas('Space');
        if (r() < 0.2) K.mode(['tenang', 'normal', 'cepat'][(r() * 3) | 0]);
      }
      K.langkah(1 / fps, D);
      tot++;
      const q = D.p;
      if (
        !Number.isFinite(
          q.x + q.y + q.z + D.v.x + D.v.y + D.v.z + D.yaw + D.pitch + D.roll + D.putaran[0] + D.gimbal,
        )
      )
        nan++;
      const h = dunia2.halangan(q.x, q.z, q.y - 0.06);
      if (q.y < tanah(q.x, q.z) || h > q.y) dalam++;
      mj = Math.max(mj, Math.abs(q.x), Math.abs(q.z));
      if (mj > 63) luar++;
      if (Math.hypot(q.x - x, q.y - y, q.z - z) > 14 / fps + 0.02 && i) lompat++;
      x = q.x;
      y = q.y;
      z = q.z;
      if (K.keadaan.benturan > 0.05 && !kn) bentur++;
      kn = K.keadaan.benturan > 0.05;
    }
    K.buang();
  }
  cek(
    'masukan acak',
    !dalam && !nan && !luar && !lompat,
    tot,
    'bingkai (12 benih, 20-144 fps): NaN',
    nan,
    'menembus',
    dalam,
    'keluar batas',
    luar,
    '(terjauh',
    n2(mj),
    'dari 62)',
    'lompat',
    lompat,
    'jumlah benturan',
    bentur,
  );
}
{
  // tabrak
  const kotak = Kendali.halangan([{ x: 0, z: -60, lebar: 30, panjang: 20, putar: 0, atas: 30 }]),
    tiang = Kendali.halangan([{ x: 0.05, z: -60, r: 0.12, atas: 30 }]),
    sudut = Kendali.halangan([
      { x: 0, z: -60, lebar: 60, panjang: 20, putar: 0, atas: 30 },
      { x: 20, z: -40, lebar: 20, panjang: 60, putar: 0, atas: 30 },
    ]);
  for (const [nama, h, muka, kananX] of [
    ['dinding', kotak, -50, 0],
    ['tiang 24 cm', tiang, -59.88, 0],
    ['pojok dalam', sudut, -50, 0.5],
  ])
    for (const fps of [20, 60]) {
      const { K, D, maju } = baru({ halangan: h, angin: h === tiang ? 0 : 1.8 });
      K.mode('cepat');
      K.tongkat(0, 0, kananX, 1);
      let vm = 0,
        min = 1e9,
        vp = 0,
        a = 0,
        b = -1e9,
        e = 1e9,
        kena = 0;
      maju(20, fps, t => {
        if (D.p.z > muka + 1) vm = Math.max(vm, -D.v.z);
        const d = D.p.z - muka;
        if (nama !== 'tiang 24 cm' || Math.abs(D.p.x) < 0.3)
          if (d > -30) min = Math.min(min, d > -0.2 || nama !== 'tiang 24 cm' ? d : 9);
        if (K.keadaan.benturan > 0.3) kena = 1;
        if (kena) vp = Math.max(vp, D.v.z);
        if (t > 14) {
          b = Math.max(b, D.p.z);
          e = Math.min(e, D.p.z);
        }
      });
      const diam = b - e;
      if (nama !== 'tiang 24 cm')
        cek(
          `${nama} ${fps} fps`,
          min > 0.1 && diam < 0.12,
          'laju',
          n2(vm),
          'jarak terdekat pusat',
          n2(min),
          'm, pantul',
          n2(vp),
          'm/s, sambil terus ditekan: goyang',
          n2(diam),
          'm, laju datar',
          n2(Math.hypot(D.v.x, D.v.z)),
        );
      else
        cek(
          `${nama} ${fps} fps`,
          kena && !(h(D.p.x, D.p.z) > D.p.y),
          'laju',
          n2(vm),
          'kena',
          kena,
          'pantul',
          n2(vp),
          'm/s, akhir x',
          n2(D.p.x),
          'z',
          n2(D.p.z),
        );
      K.tongkat(0, 0, 0, -1);
      maju(1.5, fps);
      const z0 = D.p.z;
      maju(1, fps);
      cek('  lepas dari ' + nama, D.p.z > z0 + 4, 'mundur', n2(D.p.z - z0), 'm dalam detik ke-2');
      K.buang();
    }
  {
    const { K, D, maju } = baru({ halangan: kotak }, [0, 36, -60]);
    K.mode('cepat');
    K.tongkat(0, -1, 0, 0);
    maju(8.5);
    cek(
      'mendarat di atap',
      K.keadaan.darat && Math.abs(D.p.y - 30 - Kendali.KAKI) < 0.001,
      'y',
      n2(D.p.y),
      'putaran',
      n2(K.keadaan.putaran),
    );
    K.tongkat(0, 0, 0, 0);
    maju(2);
    K.tongkat(0, 0, 0, 1);
    maju(2.7);
    cek('  panah saja lepas landas lagi', D.p.y > 30.8, n2(D.p.y));
    K.buang();
  }
  {
    const { K, D, maju } = baru({ tinggi: (x, z) => Math.max(0, (-z - 30) * 0.7) }, [0, 3, 0]);
    K.mode('cepat');
    K.tongkat(0, 0, 0, 1);
    let min = 9;
    maju(12, 20, () => {
      min = Math.min(min, D.p.y - Math.max(0, (-D.p.z - 30) * 0.7));
    });
    cek(
      'menabrak lereng 35 derajat',
      min > 0.05,
      'jarak terdekat',
      n2(min),
      'm, akhir z',
      n2(D.p.z),
      'y',
      n2(D.p.y),
    );
    K.buang();
  }
  {
    const { K, D, maju } = baru({ batas: 100 });
    K.mode('cepat');
    K.tongkat(0, 0, 0, 1);
    let aM = 0,
      v = 0;
    maju(20, 60, t => {
      if (t > 5) aM = Math.max(aM, Math.abs(D.v.z - v) * 60);
      v = D.v.z;
    });
    cek(
      'batas daerah',
      -D.p.z < 100.3 && aM < 9,
      'berhenti di',
      n2(-D.p.z),
      'dari 100, perlambatan maks',
      n2(aM),
      'm/s2',
    );
    K.buang();
  }
}
{
  // pulang
  for (const [x, z] of [
    [150, -120],
    [12, -6],
    [60, 70],
  ]) {
    const { K, D, maju } = baru(dunia, [0, tanah(0, 0) + 12, 0]);
    K.ulang(D);
    Object.assign(D.p, { x, z });
    D.p.y = tanah(x, z) + 14;
    maju(1);
    K.pulang();
    let t = 0,
      dalam = 0,
      vd = 0,
      tinggi = 0,
      bt = 0;
    maju(180, 60, q => {
      t = q;
      const h = halangan(D.p.x, D.p.z, D.p.y - 0.06);
      if (h > D.p.y || D.p.y < tanah(D.p.x, D.p.z)) dalam++;
      tinggi = Math.max(tinggi, D.p.y);
      bt = Math.max(bt, K.keadaan.benturan);
      if (K.keadaan.tinggi < 0.05 && !vd) vd = -D.v.y;
      return !K.keadaan.darat;
    });
    cek(
      `pulang dari ${x},${z}`,
      K.keadaan.darat && Math.hypot(D.p.x, D.p.z) < 0.4 && !dalam && bt < 0.1,
      n2(t),
      's, meleset',
      n2(Math.hypot(D.p.x, D.p.z)),
      'm, tinggi maks',
      n2(tinggi),
      ', laju mendarat',
      n2(vd),
      'm/s, benturan',
      n2(bt),
    );
    K.buang();
  }
}
{
  // serah terima otomatis
  const at = (t, o) => {
    const a = t * 0.15,
      r = 60;
    o.x = r * Math.sin(a);
    o.z = r - r * Math.cos(a);
    o.y = 20 + 4 * Math.sin(a * 2);
    o.vx = r * 0.15 * Math.cos(a);
    o.vz = r * 0.15 * Math.sin(a);
    o.vy = 4 * 0.3 * Math.cos(a * 2);
    o.yaw = Math.atan2(o.vx, -o.vz);
  };
  for (const cara of ['sasaran', 'lama']) {
    const { K, D } = baru({ angin: cara === 'lama' ? 1.8 : 1.8 }),
      o = {};
    D.auto = true;
    let vx = 0,
      vy = 0,
      vz = 0,
      w = 0,
      y = 0,
      p = 0,
      aM = 0,
      wM = 0,
      pM = 0,
      err = 0,
      aA = 0;
    K.mode('normal');
    for (let i = 0; i < 40 * 60; i++) {
      const t = i / 60;
      if (D.auto) {
        at(t, o);
        if (cara === 'sasaran') K.sasaran(o.x, o.y, o.z, o.vx, o.vy, o.vz, o.yaw);
        else {
          D.p.x = o.x;
          D.p.y = o.y;
          D.p.z = o.z;
          D.v.x = o.vx;
          D.v.y = o.vy;
          D.v.z = o.vz;
          D.yaw = o.yaw;
          D.pitch = 0.2;
        }
      }
      if (i === 20 * 60) tekan('KeyD');
      if (i === 21 * 60) lepas('KeyD');
      if (i === 26 * 60 && cara === 'sasaran') D.auto = true;
      K.langkah(1 / 60, D);
      const a = Math.hypot(D.v.x - vx, D.v.y - vy, D.v.z - vz) * 60;
      if (t > 5 && t < 20) {
        err = Math.max(err, Math.hypot(D.p.x - o.x, D.p.y - o.y, D.p.z - o.z));
        aA = Math.max(aA, a);
      }
      if (t > 19.9 && t < 26) {
        aM = Math.max(aM, a);
        wM = Math.max(wM, Math.abs(D.yaw - y - w) * 60);
        pM = Math.max(pM, Math.abs(D.pitch - p) * 60);
      }
      vx = D.v.x;
      vy = D.v.y;
      vz = D.v.z;
      w = D.yaw - y;
      y = D.yaw;
      p = D.pitch;
    }
    cek(
      'otomatis cara ' + cara,
      aM < 12 && wM < 0.3 && pM < 3.5,
      'selisih dari jalur',
      n2(err),
      'm; saat diambil alih: percepatan maks',
      n2(aM),
      'm/s2, lompat laju putar',
      n2(wM),
      'rad/s, laju miring',
      n2(pM),
      'rad/s',
      cara === 'sasaran'
        ? '| 14 s setelah otomatis lagi berjarak ' + n2(Math.hypot(D.p.x - o.x, D.p.z - o.z)) + ' m'
        : '',
    );
    K.buang();
  }
}
{
  // kamera
  for (const [nama, du] of [
    ['terbuka', dunia],
    ['padat', dunia2],
  ]) {
    const { K, D } = baru(du, [0, tanah(0, 0) + 4, 0]),
      r = acak(3),
      C = {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        sasaran: { x: 0, y: 0, z: 0 },
        fov: 0,
      };
    let t = 0,
      dalam = 0,
      jauh = 0,
      dekat = 9,
      sempit = 0,
      lm = [],
      px = 0,
      py = 0,
      pz = 0;
    K.mode('cepat');
    for (let i = 0; i < 60000; i++) {
      if ((t -= 1 / 60) < 0) {
        t = 0.3 + r() * 3;
        K.tongkat(...[0, 0, 0, 0].map((_, j) => (r() < 0.3 ? 0 : (r() * 2 - 1) * (j ? 1 : 0.5))));
        if (r() < 0.2) (r() < 0.5 ? tekan : lepas)('KeyE');
        if (r() < 0.2) (r() < 0.5 ? tekan : lepas)('KeyQ');
      }
      K.langkah(1 / 60, D);
      K.kamera(D, 1 / 60, C, 'kejar');
      const q = C.position,
        h = du.halangan(q.x, q.z, q.y - 0.06),
        d = Math.hypot(q.x - D.p.x, q.y - D.p.y, q.z - D.p.z);
      if (h > q.y || q.y < tanah(q.x, q.z) + 0.02) dalam++;
      jauh = Math.max(jauh, d);
      dekat = Math.min(dekat, d);
      if (d < 0.4) sempit++;
      if (i) lm.push(Math.hypot(q.x - px - D.v.x / 60, q.y - py - D.v.y / 60, q.z - pz - D.v.z / 60));
      px = q.x;
      py = q.y;
      pz = q.z;
    }
    lm.sort((a, b) => a - b);
    cek(
      'kamera kejar 1000 s acak, dunia ' + nama,
      !dalam && jauh < 2.6,
      'di dalam benda',
      dalam,
      'bingkai < 0,4 m dari drone',
      sempit,
      'jarak',
      n2(dekat),
      '-',
      n2(jauh),
      'm; gerak terhadap drone per bingkai: median',
      n2(lm[lm.length >> 1]),
      'p99',
      n2(lm[(lm.length * 0.99) | 0]),
      'p99,9',
      n2(lm[(lm.length * 0.999) | 0]),
      'maks',
      n2(lm.at(-1)),
      'm',
    );
    K.buang();
  }
}
{
  // kamera di tempat sempit, langit-langit, motor mati, pulang ke tebing, menu
  const potong = (C, h) => {
    const q = C.position,
      H = 0.16 * Math.tan(C.fov / 2),
      W = (H * 16) / 9,
      Y = Math.PI - C.rotation.y,
      t = -C.rotation.x,
      S = Math.sin(Y),
      c = Math.cos(Y),
      ct = Math.cos(t),
      st = Math.sin(t);
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1]) {
        const x = q.x + S * ct * 0.16 + c * W * a - S * st * H * b,
          y = q.y + st * 0.16 + ct * H * b,
          z = q.z - c * ct * 0.16 + S * W * a + c * st * H * b;
        if (y < 0 || h(x, z, y) > y) return 1;
      }
    return 0;
  }; // sudut bidang dekat kamera di dalam benda = layar terlihat tembus
  const dinding = Kendali.halangan([{ x: 0, z: -30, lebar: 60, panjang: 20, putar: 0, atas: 30 }]),
    jbt = b => Kendali.halangan([{ x: 0, z: 0, lebar: 60, panjang: 20, putar: 0, atas: 12, bawah: b }]);
  for (const gaya of ['kejar', 'fpv'])
    for (const [nama, h, hk, p, yaw, tombol] of [
      ['tekan dinding', dinding, dinding, [0, 3, 0], 0.5, 'ArrowUp'],
      ['tekan kolong jembatan', jbt(10), jbt(10.11), [0, 4, 0], 0, 'KeyW'],
      ['turun sampai mendarat', dinding, dinding, [0, 3, 0], 0, 'KeyS'],
    ]) {
      const { K, D, maju } = baru({ halangan: h }, p),
        C = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, fov: 0 };
      D.yaw = yaw;
      K.ulang(D);
      tekan(tombol);
      let n = 0,
        lm = 0,
        l = null;
      maju(12, 60, () => {
        K.kamera(D, 1 / 60, C, gaya);
        n += potong(C, hk);
        const r = C.position.y - D.p.y;
        if (l !== null) lm = Math.max(lm, Math.abs(r - l));
        l = r;
      });
      lepas(tombol);
      cek(`kamera ${gaya}, ${nama}`, !n && lm < 0.25, 'bingkai tembus', n, 'lompat tegak maks', n2(lm), 'm');
      if (gaya === 'fpv' && tombol === 'KeyS') {
        cek('motor berhenti setelah mendarat', K.keadaan.putaran < 0.01);
        tekan('KeyW');
        maju(2.4);
        lepas('KeyW');
        cek('  lalu lepas landas', D.p.y > 0.8 && K.keadaan.putaran > 0.8, n2(D.p.y));
      }
      K.buang();
    }
  {
    const { K, D, maju } = baru({ halangan: jbt(10) }, [-25, 6, 0]);
    D.yaw = Math.PI / 2;
    K.ulang(D);
    tekan('KeyW');
    tekan('ArrowUp');
    maju(5.5);
    cek('menyusur kolong sambil W + maju', D.v.x > 5.5, 'laju', n2(D.v.x));
    lepas('KeyW');
    lepas('ArrowUp');
    K.buang();
  }
  {
    const { K, D, maju } = baru({ tinggi: (x, z) => (z < -40 ? 0 : 118) }, [0, 119, 0]);
    D.p.z = -300;
    D.p.y = 30;
    maju(0.1);
    K.pulang();
    maju(150, 60, () => !K.keadaan.darat);
    cek('pulang ke tebing 118 m', K.keadaan.darat && Math.hypot(D.p.x, D.p.z) < 0.4, 'z', n2(D.p.z));
    K.buang();
  }
}
{
  // papan tik: ketuk pendek = gerak kecil, Shift, campur, fokus hilang
  const { K, D, maju } = baru({ angin: 0 });
  K.mode('normal');
  let l = [];
  tekan('ArrowUp');
  maju(0.4, 60, () => {
    l.push(K.keadaan.masukan[2]);
  });
  lepas('ArrowUp');
  let d = 0;
  for (let i = 1; i < l.length; i++) d = Math.max(d, l[i] - l[i - 1]);
  maju(5);
  cek(
    'kurva papan tik',
    d < 0.2 && l[2] < 0.3 && l.at(-1) > 0.9,
    'nilai tiap bingkai',
    l
      .slice(0, 14)
      .map(v => v.toFixed(2))
      .join(' '),
  );
  tekan('ArrowUp');
  tekan('ShiftLeft');
  maju(14);
  const a = -D.v.z;
  lepas('ShiftLeft');
  maju(5);
  const b = -D.v.z;
  K.tongkat(0, 0.8, 0, 0);
  tekan('KeyD');
  maju(1);
  const c = D.v.y,
    y = D.yaw;
  w.dispatchEvent(new Event('blur'));
  maju(5);
  cek(
    'Shift, campur, fokus hilang',
    Math.abs(a - 13) < 0.4 &&
      Math.abs(b - 8) < 0.2 &&
      c > 0.5 &&
      y > 0.3 &&
      K.keadaan.kecepatan < 0.2 &&
      Math.abs(D.v.y) < 0.1,
    'Shift',
    n2(a),
    'lepas',
    n2(b),
    'naik',
    n2(c),
    'hadap',
    n2(y),
    'setelah blur',
    n2(K.keadaan.kecepatan),
  );
  w.dispatchEvent(new Event('focus'));
  tekan('KeyE');
  maju(4);
  const g = D.gimbal * 57.3;
  lepas('KeyE');
  tekan('KeyQ');
  maju(5);
  cek('gimbal', Math.abs(g + 90) < 0.6 && Math.abs(D.gimbal * 57.3 - 20) < 0.6, n2(g), n2(D.gimbal * 57.3));
  lepas('KeyQ');
  K.buang();
}
{
  // hutan: batang keras, tajuk menahan pelan, masukan acak; lalu kereta yang lewat terus
  const r = acak(21),
    B = [],
    F = [];
  for (let i = 0; i < 900; i++) {
    const x = (r() - 0.5) * 240,
      z = (r() - 0.5) * 240,
      h = 6 + r() * 9,
      g = tanah(x, z),
      l = 1.5 + r() * 3;
    if (Math.hypot(x, z) < 6) continue;
    B.push({ x, z, r: 0.1 + r() * 0.2, atas: g + h * 0.72 });
    F.push({ x, y: g + h * 0.67, z, r: l, t: h * 0.35 });
  }
  const hb = Kendali.halangan(B, 4),
    tj = Kendali.tajuk(F);
  const rel = { q: 0, v: 16, L: 90, ada: true },
    atap = (x, z, y) =>
      rel.ada && Math.abs(x) < 1.4 && -z < rel.q && -z > rel.q - rel.L && !(y < 14) ? 18 : undefined,
    dorong = (x, y, z, j, o) => {
      if (
        !rel.ada ||
        Math.abs(x) > 1.42 + j ||
        -z > rel.q + j ||
        -z < rel.q - rel.L - j ||
        y - 0.051 > 17.94 ||
        y < 14
      )
        return false;
      o.x = x < 0 ? -1 : 1;
      o.z = 0;
      o.d = 1.42 + j - Math.abs(x);
      o.vx = 0;
      o.vz = -rel.v;
      return true;
    };
  let tot = 0,
    dalam = 0,
    nan = 0,
    bt = 0,
    kn = 0,
    dn = 0,
    cepatDaun = 0;
  for (let b = 1; b <= 8; b++) {
    const { K, D } = baru({ tinggi: tanah, halangan: hb, tajuk: tj, batas: 115, langit: 14 }, [
        0,
        tanah(0, 0) + 3,
        0,
      ]),
      q = acak(b * 7);
    let t = 0,
      lama = 0;
    K.mode('cepat');
    for (let i = 0; i < 15000; i++) {
      if ((t -= 1 / 60) < 0) {
        t = 0.2 + q() * 2;
        K.tongkat((q() - 0.5) * 1.5, (q() - 0.55) * 1.4, q() * 2 - 1, q() * 2 - 0.6);
        if (q() < 0.06) K.pulang();
      }
      K.langkah(1 / 60, D);
      tot++;
      const p = D.p,
        h = hb(p.x, p.z, p.y - 0.06);
      if (h > p.y || p.y < tanah(p.x, p.z)) dalam++;
      if (!Number.isFinite(p.x + p.y + p.z + D.v.x)) nan++;
      const k = K.keadaan.benturan > 0.36;
      if (k && !kn) bt++;
      kn = k;
      if (K.keadaan.daun > 0.8) {
        dn++;
        if (++lama > 90) cepatDaun = Math.max(cepatDaun, Math.hypot(D.v.x, D.v.y, D.v.z));
      } else lama = 0;
    }
    K.buang();
  }
  cek(
    'hutan acak, batang dan tajuk',
    !dalam && !nan && bt > 10 && cepatDaun < 6,
    tot,
    'bingkai, di dalam batang',
    dalam,
    'NaN',
    nan,
    'benturan',
    bt,
    'bingkai di tajuk',
    dn,
    'laju terbesar setelah 1,5 s di tajuk',
    n2(cepatDaun),
  );
  tot = dalam = nan = bt = kn = 0;
  let lj = 0,
    terjang = 0,
    terdalam = 0;
  for (let b = 1; b <= 8; b++) {
    const { K, D } = baru({ tinggi: () => 13, halangan: atap, dorong, batas: 400, angin: 1.8 }, [0, 15, 0]),
      q = acak(b * 13);
    let t = 0,
      runtun = 0;
    rel.q = -30;
    for (let i = 0; i < 12000; i++) {
      rel.q += rel.v / 60;
      if (rel.q > -D.p.z + rel.L + 60) rel.q = -D.p.z - 40 - q() * 30;
      if ((t -= 1 / 60) < 0) {
        t = 0.2 + q() * 1.5;
        K.tongkat(
          (q() - 0.5) * 0.5,
          (q() - 0.52) * 1.6,
          jepitT(-D.p.x * 0.3) + (q() - 0.5) * 1.4,
          (q() - 0.5) * 1.6,
        );
      }
      K.langkah(1 / 60, D);
      tot++;
      const p = D.p;
      lj = Math.max(lj, Math.hypot(p.x - (D.lx ?? p.x), p.z - (D.lz ?? p.z)) * 60);
      D.lx = p.x;
      D.lz = p.z;
      if ((atap(p.x, p.z, p.y) ?? -1e9) > p.y) {
        dalam++;
        terdalam = Math.max(terdalam, ++runtun);
      } else runtun = 0;
      if (!Number.isFinite(p.x + p.y + p.z)) nan++;
      const k = K.keadaan.benturan > 0.6;
      if (k && !kn) terjang++;
      kn = k;
    }
    K.buang();
  }
  cek(
    'kereta lewat, masukan acak',
    !nan && terdalam <= 10 && lj < 22 && terjang > 20,
    tot,
    'bingkai, diterjang',
    terjang,
    'kali, bingkai masih di badan kereta',
    dalam,
    'paling lama',
    terdalam,
    'berturut, laju terbesar',
    n2(lj),
    'm/s, NaN',
    nan,
  );
  const w0 = (() => {
    const { K, D } = baru({ tinggi: tanah, halangan: hb, tajuk: tj, dorong, batas: 115, langit: 14 }, [
        3,
        tanah(3, 3) + 4,
        3,
      ]),
      C = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, fov: 0 };
    K.tongkat(0.2, 0, 0, 0.6);
    const f = n => {
      for (let i = 0; i < n; i++) {
        K.langkah(1 / 60, D);
        K.kamera(D, 1 / 60, C);
      }
    };
    f(4000);
    const t = performance.now();
    f(4000);
    K.buang();
    return (performance.now() - t) / 4;
  })();
  cek('waktu di hutan 900 pohon', w0 < 30, n2(w0), 'mikrodetik per bingkai');
}
if (globalThis.gc) {
  const { K, D } = baru(dunia, [0, 30, 0]),
    C = { position: { x: 0.5, y: 0.5, z: 0.5 }, rotation: { x: 0.5, y: 0.5, z: 0.5 }, fov: 0.5 };
  K.tongkat(0.1, 0, 0, 0.7);
  const jalan = n => {
    for (let i = 0; i < n; i++) {
      K.langkah(1 / 60, D);
      K.kamera(D, 1 / 60, C);
    }
  };
  jalan(20000);
  gc();
  const a = process.memoryUsage().heapUsed,
    t = performance.now();
  jalan(3000);
  const b = process.memoryUsage().heapUsed,
    e = performance.now() - t;
  gc();
  console.log(
    'INFO  sampah',
    n2((b - a) / 3000),
    'B per bingkai, tersisa',
    n2((process.memoryUsage().heapUsed - a) / 1024),
    'KB, waktu',
    n2((e / 3000) * 1000),
    'mikrodetik per bingkai (termasuk fungsi dunia tes)',
  );
}
console.log(gagal ? gagal + ' GAGAL' : 'SEMUA BAIK');
process.exit(gagal ? 1 : 0);
