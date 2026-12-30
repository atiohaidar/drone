const tunggu = ms => new Promise(r => setTimeout(r, ms));
while (!document.getElementById('load').hidden) await tunggu(100);
engine.stopRenderLoop(frame);
await Tempat.siap;
engine.stopRenderLoop(frame);
Tempat.kunciMutu(0.2, 0.5);
const P = Tempat.modul.pemain,
  [px, py, pz] = P.tempat;
D.menu = false;
D.auto = false;
D.p.set(px, py + 10, pz - 10);
D.v.setAll(0);
D.fpv = false;
D.pemain = true;
// drone digeser rata 5 m/detik ke timur; letak kamera siaran dibanding letak drone saat digambar
const kam = { position: { x: 0, z: 0 } },
  h = { telat: [] },
  asli = P.umpan;
P.umpan = s =>
  asli(E => {
    kam.position.x = E.x;
    kam.position.z = E.z;
    s(E);
  });
let t0 = performance.now();
for (let i = 0; i < 90; i++) {
  const t = (performance.now() - t0) / 1000;
  D.p.set(px + 5 * t, py + 10, pz - 10);
  D.v.set(0, 0, 0);
  D.x0 = D.p.x;
  const s = kam && kam.position.x;
  frame();
  const k = kam && kam.position.x;
  if (kam && k !== s && i > 25) h.telat.push(+((D.p.x - k) / 5).toFixed(3));
  await tunggu(12);
}
D.p.set(px - 60, py + 15, pz - 60);
for (let i = 0; i < 4; i++) {
  frame();
}
h.pindah = kam && [+(D.p.x - kam.position.x).toFixed(2), +(D.p.z - kam.position.z).toFixed(2)];
h.masalah = Tempat.masalah;
h.telat.sort((a, b) => a - b);
h.n = h.telat.length;
h.tengah = h.telat[h.n >> 1];
h.telat = [h.telat[0], h.telat[h.n - 1]];
return h;
