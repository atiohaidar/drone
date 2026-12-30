const tunggu = ms => new Promise(r => setTimeout(r, ms));
while (!document.getElementById('load').hidden) await tunggu(100);
engine.stopRenderLoop(frame);
await Tempat.siap;
engine.stopRenderLoop(frame);
const K = Tempat.modul.kendali,
  T = Tempat.modul.tanah,
  h = { t: [] },
  A = Tempat.modul.misi.alas;
act('fly');
fly(1 / 60);
K.landas();
for (let i = 0; i < 420; i++) {
  fly(1 / 60);
  if (i % 30 == 0)
    h.t.push([D.p.x - A.x, D.p.y, D.p.z - A.z, T.tinggi(D.p.x, D.p.z), K.keadaan.tinggi, K.keadaan.tugas]);
}
h.pohon = [];
const P = Tempat.modul.tanaman.halangan;
for (let i = 0; i < P.length; i += 6)
  if (Math.hypot(P[i] - A.x, P[i + 2] - A.z) < P[i + 4] + 2) h.pohon.push([...P.slice(i, i + 6)]);
return h;
