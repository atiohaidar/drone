// bot sinematik sesudah balapan dibanding tanpa balapan: berapa detik sampai lepas landas dan berapa jauh terbangnya. Lalu misi foto: baterai, sasaran, dan landas
while (!document.getElementById('load').hidden) await new Promise(r => setTimeout(r, 100));
await Tempat.siap;
engine.stopRenderLoop(frame);
const M = Tempat.modul,
  B = M.balap,
  Bt = M.bot,
  K = M.kendali,
  dt = 1 / 60,
  H = [];
if (Bt.siap) await Bt.siap;
act('fly');
let jam = time;
const ukur = n => {
  const p = { ...Bt.D.p },
    x0 = Bt.D.p.x,
    y0 = Bt.D.p.y,
    z0 = Bt.D.p.z;
  let t = -1,
    j = 0;
  for (let i = 0; i < 60 * 150; i++) {
    jam += dt;
    time = jam;
    if (M.jadwal) window.Rel.perbarui(jam, D.p);
    World.terbang(dt);
    Bt.perbarui(dt);
    const d = Math.hypot(Bt.D.p.x - x0, Bt.D.p.y - y0, Bt.D.p.z - z0);
    if (t < 0 && d > 0.5) t = i / 60;
    j = Math.max(j, d);
  }
  H.push(
    n +
      ': bergerak sesudah ' +
      t.toFixed(1) +
      ' detik, sejauh ' +
      j.toFixed(0) +
      ' m, nyala ' +
      Bt.keadaan.nyala,
  );
};
if (ARG.lomba) {
  B.pilih(B.daftar[0].id, 'sedang', 1);
  B.mulai();
  for (let i = 0; i < 60 * 20; i++) {
    World.terbang(dt);
    B.perbarui(dt);
  }
  H.push('fase ' + B.fase + ' bot nyala ' + Bt.keadaan.nyala);
  B.selesai();
}
ukur(ARG.lomba ? 'sesudah balapan' : 'tanpa balapan');
H.push('misi ' + M.misi.mode + ' baterai ' + M.misi.baterai.toFixed(0));
return { H, masalah: Tempat.masalah };
