// potret: layar pilih, garis start, di gerbang tertentu dari kamera drone, hasil. Pemain diterbangkan kemudi bot
while (!document.getElementById('load').hidden) await new Promise(r => setTimeout(r, 100));
await Tempat.siap;
engine.stopRenderLoop(frame);
const tdr = t => new Promise(r => setTimeout(r, t));
const B = Tempat.modul.balap,
  U = B.uji,
  T = Tempat.modul.tabrak,
  K = Tempat.modul.kendali,
  G = {},
  dt = 1 / 60,
  L = Lokasi.nama;
await tdr(1500);
const jepret = async n => {
  for (let i = 0; i < 4; i++) {
    frame();
    await tdr(60);
  }
  await foto(n);
};
const N = ARG.nama || '';
await jepret(N + 'biasa');
B.pilih(ARG.l, ARG.t || 'sedang', 1);
B.buka();
await tdr(300);
await jepret(N + 'pilih');
if (ARG.cuma) return {};
B.mulai();
const J0 = U.jalur();
const S = U.semua(),
  P = U.P0,
  J = U.jalur();
Object.assign(P, {
  no: 3,
  i: J.N - 6,
  f: 0,
  o: 0,
  ot: 0,
  om: 0,
  sm: 0,
  kv: +(ARG.kv || 1),
  fa: 0,
  w: 0.05,
  oy: 0,
  lm: 13,
  vy: 0,
  tm: 0,
  stik: new Float64Array(4),
  usai: 0,
  pulih: 1,
});
U.siapLaju(P);
const langkah = () => {
  World.baru = false;
  const x = D.p.x,
    z = D.p.z;
  if (B.fase === 'lomba' && !P.tJ && !P.selesai) U.kemudi(P, dt);
  else K.tongkat(0, 0, 0, 0);
  T.dekat(D.p.x, D.p.y, D.p.z);
  K.langkah(dt, D);
  B.langkah(dt);
  World.kamera(dt);
  B.perbarui(dt);
};
for (let i = 0; i < 40; i++) langkah();
await jepret(N + 'start');
{
  const k = World.kamera,
    g = J.G[0],
    f = D.fpv;
  World.kamera = () => {
    const a = +(ARG.sm || 2.6),
      b = +(ARG.bl || 12.6);
    cam.position.set(g.p[0] - g.ax * b + g.nx * a, D.p.y + 1.1, g.p[2] - g.az * b + g.nz * a);
    cam.setTarget(new BABYLON.Vector3(g.p[0] - g.ax * 3, D.p.y - 0.3, g.p[2] - g.az * 3));
    cam.fov = 0.8;
  };
  D.fpv = false;
  await jepret(N + 'baris');
  World.kamera = k;
  D.fpv = f;
}
const di = String(ARG.g || '2')
  .split(',')
  .map(Number);
let w = 0;
while (w < 200 && !P.selesai) {
  w += dt;
  langkah();
  const g = J.G[P.n % J.G.length],
    d = Math.hypot(D.p.x - g.p[0], D.p.z - g.p[2]);
  if (di[0] === P.n && d < +(ARG.d || 16)) {
    if (ARG.kejar) D.fpv = false;
    for (let i = 0; i < (ARG.kejar ? 30 : 0); i++) langkah();
    await jepret(N + 'g' + di[0]);
    D.fpv = true;
    di.shift();
  }
}
await jepret(N + 'finis');
for (let i = 0; i < 60 * 60 && !B.beres; i++) langkah();
await jepret(N + 'hasil');
return { w: B.waktu, m: Tempat.masalah };
