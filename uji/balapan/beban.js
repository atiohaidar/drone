// beban CPU balapan per bingkai: fisika dan kemudi 4 bot, gambar, layar, peta kecil; dan saat tidak balapan
while (!document.getElementById('load').hidden) await new Promise(r => setTimeout(r, 100));
await Tempat.siap;
engine.stopRenderLoop(frame);
const B = Tempat.modul.balap,
  U = B.uji,
  T = Tempat.modul.tabrak,
  K = Tempat.modul.kendali,
  dt = 1 / 60,
  H = [];
T.siap();
let a = performance.now();
for (let i = 0; i < 20000; i++) B.perbarui(dt);
H.push('diam ' + ((performance.now() - a) / 20000).toFixed(5) + ' ms');
a = performance.now();
B.buka();
H.push('buka pertama ' + (performance.now() - a).toFixed(0) + ' ms');
a = performance.now();
B.pilih(B.daftar[0].id, 'susah', 3);
B.mulai();
H.push('mulai ' + (performance.now() - a).toFixed(0) + ' ms');
await new Promise(r => setTimeout(r, 2500));
const x = document.createElement('canvas').getContext('2d'),
  w = World.peta,
  Q = (p, q) => [((p - w.cx) / w.lx + 0.5) * 296, ((q - w.cz) / w.lz + 0.5) * 296];
let f = 0,
  g = 0,
  m = 0,
  n = 0,
  mx = 0;
for (let i = 0; i < 3600; i++) {
  K.tongkat(0, 0, 0, 0);
  T.dekat(D.p.x, D.p.y, D.p.z);
  K.langkah(dt, D);
  let t = performance.now();
  B.langkah(dt);
  let u = performance.now();
  f += u - t;
  B.perbarui(dt);
  let v = performance.now();
  g += v - u;
  World.tambahPeta(x, Q);
  World.tanda();
  m += performance.now() - v;
  mx = Math.max(mx, performance.now() - t);
  n++;
}
H.push(
  'fisika dan kemudi ' + (f / n).toFixed(3) + ' ms',
  'gambar dan layar ' + (g / n).toFixed(3) + ' ms',
  'peta kecil ' + (m / n).toFixed(3) + ' ms',
  'jumlah ' + ((f + g + m) / n).toFixed(3) + ' ms, paling lama ' + mx.toFixed(2) + ' ms',
  'jaring ' +
    U.mesh()
      .map(q => (q.getTotalIndices() / 3) | 0)
      .join(' + ') +
    ' segitiga',
);
return { H };
