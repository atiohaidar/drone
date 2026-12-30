// Terbang otomatis dipercepat (langkah 1/60 s), memotret pandangan kejar dan FPV 12 m sebelum tiap gerbang. --gerbang 1,2,3 memilih sebagian, --fpv 0 tanpa FPV
const tunggu = ms => new Promise(r => setTimeout(r, ms)),
  kanvas = document.getElementById('c');
while (!document.getElementById('load').hidden) {
  if (/Gagal/.test(document.getElementById('load').textContent))
    return { gagal: document.getElementById('load').textContent };
  await tunggu(100);
}
Tempat.kunciMutu(1, 1);
engine.stopRenderLoop(frame);
await Tempat.siap;
for (let i = 0; i < 92; i++) World.tiapFrame(cam.position);
const pilih = ARG.gerbang ? String(ARG.gerbang).split(',').map(Number) : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  g = {},
  info = {},
  foto = () => {
    last = performance.now();
    frame();
    last = performance.now();
    frame();
    return kanvas.toDataURL('image/jpeg', 0.9);
  };
D.auto = true;
reset();
let sudah = -1;
for (let i = 0; i < 60 * 300 && D.s < path.L; i++) {
  fly(1 / 60);
  time += 1 / 60;
  World.kamera(1 / 60);
  const G = COURSE[D.gate],
    d = Math.hypot(D.p.x - G.p.x, D.p.z - G.p.z);
  if (d < 12 && sudah !== D.gate) {
    sudah = D.gate;
    const n = D.gate + 1;
    if (!pilih.includes(n)) continue;
    g['g' + n + '_kejar'] = foto();
    if (String(ARG.fpv) !== '0') {
      D.fpv = true;
      g['g' + n + '_fpv'] = foto();
      D.fpv = false;
    }
    const hi = Tempat.hitung();
    info[n] = {
      draw: hi.draw,
      segitiga: Math.round(hi.segitiga),
      t: +(i / 60).toFixed(1),
      y: +D.p.y.toFixed(1),
      atasTanah: +(D.p.y - groundAt(D.p.x, D.p.z)).toFixed(1),
      laju: +Math.hypot(D.v.x, D.v.z).toFixed(1),
    };
    await tunggu(10);
  }
}
return { info, putaran: D.t, masalah: Tempat.masalah, gambar: g };
