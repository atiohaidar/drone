// Halangan di #tempat: jumlah batang, tajuk, tiang; titik mulai, gerbang, jalur bebas; tabrak pohon, tiang, dan kereta dengan masukan acak; waktu dan alokasi per bingkai. Tanpa menggambar kecuali --foto 1
const tunggu = ms => new Promise(r => setTimeout(r, ms)),
  hd = document.getElementById('load');
while (!hd.hidden) {
  if (/Gagal|gagal/.test(hd.textContent)) return { gagal: hd.textContent };
  await tunggu(100);
}
engine.stopRenderLoop(frame);
await Tempat.siap;
engine.stopRenderLoop(frame);
Tempat.kunciMutu(1, 1);
const h = { masalah: Tempat.masalah, jumlah: Tempat.jumlahHalangan, waktuPasang: Tempat.waktuPasang },
  g = {},
  M = Tempat.modul,
  K = M.kendali,
  KR = M.jadwal,
  J = M.jalurRel[0],
  dt = 1 / 60,
  H = (x, z, y) => {
    const v = Tempat.halangan(x, z, y);
    return v > -1e8 ? v : -1e9;
  };
let b = 77;
const acak = () => {
    b = (b * 16807) % 2147483647;
    return b / 2147483647;
  },
  kb = (j, c) => dispatchEvent(new KeyboardEvent(j, { code: c, bubbles: true })),
  foto = n => {
    if (!ARG.foto) return;
    World.tiapFrame(cam.position);
    for (const m of mats) m.setVector3('eye', cam.position);
    D.node.position.copyFrom(D.p);
    D.node.rotation.set(-D.pitch, -D.yaw, -D.roll);
    M.drone && M.drone.perbarui(D, 0.001);
    scene.render();
    scene.render();
    g[n] = document.getElementById('c').toDataURL('image/jpeg', 0.9);
  };
KR && KR.taruh(-1);
{
  // jalur, gerbang, titik mulai bebas dari benda padat dan tajuk
  let kena = 0,
    daun = 0,
    dekat = 1e9;
  for (const p of path) {
    for (let u = -1; u <= 1; u += 0.5)
      for (let v = -1; v <= 1; v += 0.5) {
        const a = H(p.x + u, p.z + v, p.y);
        if (a > -1e8) {
          dekat = Math.min(dekat, p.y - a);
          if (a > p.y) kena++;
        }
      }
    daun = Math.max(daun, Tempat.tajuk(p.x, p.y, p.z));
  }
  h.jalur = {
    titikKena: kena,
    jarakTegakTerdekat: dekat,
    tajukTerbesar: daun,
    gerbang: COURSE.map(q => [H(q.p.x, q.p.z, q.p.y) > q.p.y, Tempat.tajuk(q.p.x, q.p.y, q.p.z) > 0]).filter(
      q => q[0] || q[1],
    ).length,
    mulai: [H(path[0].x, path[0].z, path[0].y) > path[0].y, Tempat.tajuk(path[0].x, path[0].y, path[0].z)],
  };
}
const mulai = (x, y, z, yaw) => {
    D.auto = false;
    D.p.set(x, y, z);
    D.v.setAll(0);
    D.yaw = yaw;
    D.pitch = D.roll = 0;
    fly(dt);
  },
  dalam = () => H(D.p.x, D.p.z, D.p.y) > D.p.y || groundAt(D.p.x, D.p.z) > D.p.y;
{
  // pohon: maju kencang ke batang, lalu lewat tajuk
  const A = M.tanaman && M.tanaman.halangan && M.tanaman.halangan.length ? M.tanaman.halangan : null,
    P = [];
  if (A)
    for (let i = 0; i < A.length; i += 6)
      if (A[i + 5] > 0 && A[i + 3] > 6 && Math.max(Math.abs(A[i]), Math.abs(A[i + 2])) < 400)
        P.push([...A.slice(i, i + 6)]);
  if (!A) for (const p of Tempat.paket.pohon) P.push([p[0], groundAt(p[0], p[1]), p[1], p[2], p[3] / 2, 0.2]);
  let coba = 0,
    henti = 0,
    masuk = 0,
    laju = [],
    nT = 0;
  for (let k = 0; k < 400 && coba < 60; k++) {
    const [x, y, z, t] = P[(acak() * P.length) | 0],
      a = acak() * 6.283,
      d = 7,
      X = x - Math.sin(a) * d,
      Z = z + Math.cos(a) * d;
    let ok = true;
    for (let q = 0; q < d - 0.8; q += 0.15) {
      const px = X + Math.sin(a) * q,
        pz = Z - Math.cos(a) * q;
      if (H(px, pz, y + 1.6) > groundAt(px, pz) + 0.3 || Math.abs(groundAt(px, pz) - y) > 0.7) ok = false;
    }
    if (!ok) continue;
    coba++;
    mulai(X, y + 1.5, Z, a);
    kb('keydown', 'ArrowUp');
    let kn = 0,
      m = 0;
    for (let i = 0; i < 330; i++) {
      fly(dt);
      World.kamera(dt);
      if (K.keadaan.benturan > 0.1) kn = 1;
      if (dalam()) m = 1;
      if (coba === 3 && i === 60) foto('batang');
    }
    kb('keyup', 'ArrowUp');
    henti += kn;
    masuk += m;
  }
  h.batang = { coba, kena: henti, masukBatang: masuk };
  const Q = P.filter(p => p[4] > 3 && p[3] > 8);
  let pelan = [],
    tembus = 0;
  for (let k = 0; k < 30 && Q.length; k++) {
    const [x, y, z, t, r] = Q[(acak() * Q.length) | 0],
      X = x + 14 + r,
      Y = y + t * 0.85;
    if (H(X, z, Y) > Y || groundAt(X, z) > Y - 1) continue;
    mulai(X, Y, z, -Math.PI / 2);
    kb('keydown', 'ArrowUp');
    let v0 = 0,
      v1 = 99,
      dn = 0;
    for (let i = 0; i < 420; i++) {
      fly(dt);
      World.kamera(dt);
      const v = Math.hypot(D.v.x, D.v.z);
      if (D.p.x > x + r + 1) v0 = Math.max(v0, v);
      if (K.keadaan.daun > 0.5) {
        v1 = Math.min(v1, v);
        dn++;
        if (k < 4 && dn === 20) foto('tajuk' + k);
      }
      if (dalam()) tembus++;
    }
    kb('keyup', 'ArrowUp');
    if (dn > 10) pelan.push([+v0.toFixed(1), +v1.toFixed(1)].join('>'));
  }
  h.tajuk = { lajuMasukDanTerendah: pelan.join(' '), masukBatang: tembus };
}
{
  // tiang tol dan menara dari modul
  const B = M.bangunan,
    tol = [];
  if (B)
    for (let x = -400; x < 400; x += 0.7)
      for (let z = -400; z < 400; z += 0.7) {
        const g = groundAt(x, z),
          a = B.halangan(x, z, g + 2),
          b = B.halangan(x, z, 9999);
        if (a > g + 5 && b > a + 1 && !tol.some(q => Math.hypot(q.x - x, q.z - z) < 8))
          tol.push({ x, z, r: 2, atas: a });
      }
  h.tiangTol = tol.length;
  const S = [...tol, ...((M.rel && M.rel.tiang) || [])].filter(
    q => q.r > 0 && Math.max(Math.abs(q.x), Math.abs(q.z)) < 400,
  );
  let coba = 0,
    kena = 0,
    masuk = 0;
  for (let k = 0; k < 300 && coba < 40 && S.length; k++) {
    const q = S[(acak() * S.length) | 0],
      a = acak() * 6.283,
      d = q.r + 6,
      X = q.x - Math.sin(a) * d,
      Z = q.z + Math.cos(a) * d,
      y = Math.max(groundAt(X, Z), groundAt(q.x, q.z)) + 2;
    if (y > q.atas - 1 || H(X, Z, y) > y || H(X + 1, Z, y) > y || H(X, Z + 1, y) > y) continue;
    coba++;
    mulai(X, y, Z, a);
    kb('keydown', 'ArrowUp');
    kb('keydown', 'ShiftLeft');
    let kn = 0,
      m = 0;
    for (let i = 0; i < 330; i++) {
      fly(dt);
      World.kamera(dt);
      if (K.keadaan.benturan > 0.1) kn = 1;
      if (dalam()) m = 1;
      if (coba === 2 && i === 100) foto('tiang');
    }
    kb('keyup', 'ArrowUp');
    kb('keyup', 'ShiftLeft');
    kena += kn;
    masuk += m;
  }
  h.tiang = { ada: S.length, coba, kena, masuk };
}
if (KR) {
  // kereta lewat: diam di rel, terbang di samping, mendarat di atap, acak di sekitar
  const tik = () => {
      time += dt;
      Rel.perbarui(time, cam.position);
      fly(dt);
      World.kamera(dt);
    },
    N = {};
  const jalan = (nama, i, q0, ar, atur, det, tiap) => {
    KR.taruh(i, q0, ar);
    KR.tahan(false);
    atur();
    let maks = 0,
      dl = 0,
      lompat = 0,
      bt = 0,
      dor = 0,
      nan = 0;
    let p = D.p.clone();
    for (let n = 0; n < det * 60; n++) {
      tiap && tiap(n);
      tik();
      Tempat.periksaKereta();
      const d = Math.hypot(D.p.x - p.x, D.p.z - p.z) * 60;
      lompat = Math.max(lompat, d);
      p.copyFrom(D.p);
      if (!Number.isFinite(D.p.x + D.p.y + D.p.z)) nan++;
      if (H(D.p.x, D.p.z, D.p.y) > D.p.y) {
        dl++;
        dor = Math.max(dor, 1);
      }
      bt = Math.max(bt, K.keadaan.benturan);
      if (nama === 'diamDiRel' && ar > 0 && (n === 100 || n === 130)) foto('kereta' + n);
    }
    N[nama + ar] = {
      dalam: dl,
      lajuTerbesar: lompat,
      benturan: bt,
      nan,
      akhirKeRel: J.cari(D.p.x, D.p.z),
      tinggi: K.keadaan.tinggi,
    };
  };
  const S0 = J.panjang * 0.5,
    di = (s, u, y) => {
      const p = J.letak(s),
        a = J.arah(s);
      return [p[0] + Math.cos(a) * u, p[1] + y, p[2] + Math.sin(a) * u, a];
    };
  for (const ar of [1, -1]) {
    const q = ar > 0 ? S0 : J.panjang - S0;
    jalan('diamDiRel', 0, q - 30, ar, () => mulai(...di(S0, 0.1, 1.5)), 14);
    jalan(
      'tekanDariSamping',
      1,
      q + 10,
      ar,
      () => {
        const p = di(S0, 6, 1.8);
        mulai(p[0], p[1], p[2], p[3] - Math.PI / 2);
        kb('keydown', 'ArrowUp');
      },
      16,
    );
    kb('keyup', 'ArrowUp');
    jalan(
      'turunKeAtap',
      2,
      q + 20,
      ar,
      () => {
        mulai(...di(S0, 0.2, 7));
        kb('keydown', 'KeyS');
      },
      14,
    );
    kb('keyup', 'KeyS');
  }
  const Tb = [
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ShiftLeft',
      'KeyS',
    ],
    on = {};
  let t = 0;
  jalan('acak', 3, S0 - 20, 1, () => mulai(...di(S0, 2.5, 2)), 0);
  let tot = { bingkai: 0, dalam: 0, terjang: 0, lajuTerbesar: 0 },
    sudah = 0;
  for (let k = 0; k < 60; k++) {
    const s = J.panjang * (0.35 + 0.3 * acak()),
      ar = acak() < 0.5 ? 1 : -1;
    KR.taruh(k % KR.daftar.length, (ar > 0 ? s : J.panjang - s) - 15 - 25 * acak(), ar);
    KR.tahan(false);
    mulai(...di(s, (acak() - 0.5) * 6, 1.2 + acak() * 4));
    let p = D.p.clone();
    sudah = 0;
    for (let n = 0; n < 900; n++) {
      if ((t -= dt) < 0) {
        t = 0.2 + acak() * 1.2;
        const c = Tb[(acak() * Tb.length) | 0];
        on[c] = !on[c];
        kb(on[c] ? 'keydown' : 'keyup', c);
      }
      tik();
      Tempat.periksaKereta();
      tot.bingkai++;
      if (H(D.p.x, D.p.z, D.p.y) > D.p.y) tot.dalam++;
      tot.lajuTerbesar = Math.max(tot.lajuTerbesar, Math.hypot(D.p.x - p.x, D.p.z - p.z) * 60);
      p.copyFrom(D.p);
      if (K.keadaan.benturan > 0.5 && !sudah) {
        tot.terjang++;
        sudah = 1;
      }
    }
    await tunggu(0);
  }
  for (const k in on) if (on[k]) kb('keyup', k);
  h.kereta = N;
  h.keretaAcak = tot;
  KR.taruh(-1);
}
{
  // acak di hutan, waktu per bingkai
  const A = M.tanaman && M.tanaman.halangan,
    Tb = [
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'ArrowUp',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'ShiftLeft',
      'KeyS',
    ],
    on = {};
  let t = 0,
    dl = 0,
    n = 0,
    bt = 0,
    kn = 0,
    jl = 0;
  for (let k = 0; k < 50; k++) {
    const i = A && A.length ? (((acak() * A.length) / 6) | 0) * 6 : -1,
      p = i < 0 ? [Tempat.paket.pohon[k * 7][0], 0, Tempat.paket.pohon[k * 7][1]] : [A[i], 0, A[i + 2]],
      x = Math.max(-410, Math.min(410, p[0] + 2.5)),
      z = Math.max(-410, Math.min(410, p[2] + 2.5));
    let y = groundAt(x, z) + 2;
    if (H(x, z, y) > y) continue;
    mulai(x, y, z, acak() * 6);
    for (let j = 0; j < 1800; j++) {
      if ((t -= dt) < 0) {
        t = 0.2 + acak() * 1.5;
        const c = Tb[(acak() * Tb.length) | 0];
        on[c] = !on[c];
        kb(on[c] ? 'keydown' : 'keyup', c);
      }
      fly(dt);
      World.kamera(dt);
      n++;
      if (dalam()) dl++;
      if (K.keadaan.benturan > 0.3) {
        if (!kn) bt++;
        kn = 1;
      } else kn = 0;
    }
    await tunggu(0);
  }
  for (const k in on) if (on[k]) kb('keyup', k);
  h.hutanAcak = { bingkai: n, dalam: dl, benturan: bt };
  const isi = () => {
    for (let i = 0; i < 3000; i++) {
      fly(dt);
      World.kamera(dt);
    }
  };
  mulai(path[20].x, path[20].y, path[20].z, 0);
  D.auto = true;
  reset();
  isi();
  const t0 = performance.now();
  isi();
  h.mikrodetikOtomatis = (performance.now() - t0) / 3;
  const q = A && A.length ? A : null;
  if (q) {
    mulai(q[0] + 2, groundAt(q[0] + 2, q[2]) + 2, q[2], 0);
    kb('keydown', 'KeyD');
    isi();
    const t1 = performance.now();
    isi();
    h.mikrodetikDekatPohon = (performance.now() - t1) / 3;
    kb('keyup', 'KeyD');
  }
  KR.taruh(0, J.panjang * 0.5, 1);
  mulai(
    ...(() => {
      const p = J.letak(J.panjang * 0.5 - 40),
        a = J.arah(J.panjang * 0.5);
      return [p[0] + Math.cos(a) * 3, p[1] + 2, p[2] + Math.sin(a) * 3, a];
    })(),
  );
  Tempat.periksaKereta();
  const t2 = performance.now();
  for (let i = 0; i < 1500; i++) {
    fly(dt);
    World.kamera(dt);
  }
  h.mikrodetikDekatKereta = (performance.now() - t2) / 1.5;
  KR.taruh(-1);
}
return { ...h, gambar: g };
