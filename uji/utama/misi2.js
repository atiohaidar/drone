const tunggu = ms => new Promise(r => setTimeout(r, ms));
while (!document.getElementById('load').hidden) await tunggu(100);
engine.stopRenderLoop(frame);
await Tempat.siap;
engine.stopRenderLoop(frame);
Tempat.kunciMutu(0, 1);
const g = {},
  h = {},
  Ms = Tempat.modul.misi,
  K = Tempat.modul.kendali,
  J = Tempat.modul.jadwal,
  R = Tempat.modul.jalurRel[0],
  L = (n = 1) => {
    for (let i = 0; i < n; i++) {
      last = performance.now() - 16;
      frame();
    }
  };
if (ARG.menu == 1) {
  if (!D.menu) act('menu');
  for (let i = 0; i < 5; i++) {
    L();
    await tunggu(30);
  }
  return h;
}
act('fly');
L();
h.t = [];
K.landas();
for (let i = 0; i < 300; i++) {
  fly(1 / 60);
  if (i % 30 == 0) h.t.push(+K.keadaan.tinggi.toFixed(2));
}
J.taruh(1, 1000, 1);
J.tahan();
{
  const k = J.kini;
  let b = 1e9;
  for (let q = 100; q < 1900; q += 5) {
    const p = R.letak(q),
      d = Math.hypot(p[0] - 20, p[2] - 50);
    if (d < b) {
      b = d;
      h.q = q;
    }
  }
  J.taruh(1, h.q + 30, 1);
  J.tahan();
  h.p = R.letak(h.q);
}
const p = h.p;
if (p) {
  D.auto = false;
  for (const [n, dx, dz, y, gm] of [
    ['samping', 12, 26, 7, -0.15],
    ['atas', 4, 7, 26, -1.25],
  ]) {
    D.p.set(p[0] + dx, p[1] + y, p[2] + dz);
    D.v.setAll(0);
    D.yaw = Math.atan2(-dx, dz);
    fly(1e-4);
    D.gimbal = gm;
    fly(1 / 60);
    h[n] = Ms.daftar.filter(s => s.bergerak).map(s => Ms.nilai(s));
    Ms.ambil();
    L();
    await tunggu(20);
    g['k_' + n] = Ms.akhir;
  }
}
L(3);
h.masalah = Tempat.masalah;
return { ...h, gambar: g };
