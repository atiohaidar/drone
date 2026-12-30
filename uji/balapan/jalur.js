// periksa lintasan: ruang bebas, panjang, tikungan, celah yang dilewati
while (!document.getElementById('load').hidden) await new Promise(r => setTimeout(r, 100));
await Tempat.siap;
engine.stopRenderLoop(frame);
const M = Tempat.modul,
  T = M.tabrak;
T.siap();
const O = { T, tinggi: M.tanah.tinggi, tajuk: { di: Tempat.tajuk }, batas: Tempat.batasTerbang };
const H = [];
for (const L of Balap.LINTASAN[Lokasi.nama] || []) {
  const t0 = performance.now(),
    J = Balap.susunJalur(L, O),
    ms = performance.now() - t0;
  const buruk = [];
  let a = -1;
  for (let i = 0; i <= J.N; i++) {
    const b = i < J.N && J.bebas[i] < 1.5;
    if (b && a < 0) a = i;
    if (!b && a >= 0) {
      let m = 9;
      for (let k = a; k < i; k++) m = Math.min(m, J.bebas[k]);
      buruk.push([a, i - 1, +J.px[a].toFixed(0), +J.py[a].toFixed(0), +J.pz[a].toFixed(0), m]);
      a = -1;
    }
  }
  let R = 0;
  for (let i = 0; i < J.N; i++) R = Math.max(R, J.kl[i]);
  const atap = (x, y, z) => {
    const d = T.sinar(x, y, z, 0, 1, 0, 70);
    return d < 0 ? null : +d.toFixed(1);
  };
  let naik = 0;
  for (let i = 0; i < J.N; i++) naik = Math.max(naik, Math.abs(J.ay[i]) / Math.hypot(J.ax[i], J.az[i]));
  H.push({
    id: L.id,
    N: J.N,
    panjang: +J.panjang.toFixed(0),
    ms: +ms.toFixed(0),
    geser: J.geser,
    sempit: J.sempit,
    Rmin: +(1 / R).toFixed(1),
    landai: +naik.toFixed(2),
    buruk,
    G: J.G.map((g, i) =>
      [
        i,
        g.jenis,
        ...g.p.map(v => +v.toFixed(0)),
        'h' + (g.p[1] - O.tinggi(g.p[0], g.p[2])).toFixed(1),
        'atap ' + atap(...g.p),
        'bebas ' + J.bebas[g.i],
        'kiri ' + T.sinar(...g.p, -g.nx, 0, -g.nz, 30).toFixed(1),
        'kanan ' + T.sinar(...g.p, g.nx, 0, g.nz, 30).toFixed(1),
        'R' + (1 / Math.max(0.001, J.kl[g.i])).toFixed(0),
      ].join(' '),
    ),
    P: Array.from({ length: (J.N / 3) | 0 }, (_, i) => [
      +J.px[i * 3].toFixed(1),
      +J.pz[i * 3].toFixed(1),
      +(J.py[i * 3] - O.tinggi(J.px[i * 3], J.pz[i * 3])).toFixed(1),
      J.bebas[i * 3],
      atap(J.px[i * 3], J.py[i * 3], J.pz[i * 3]),
    ]),
  });
}
const e = await new Promise(r => {
  const f = new FileReader();
  f.onload = () => r(f.result);
  f.readAsDataURL(new Blob([JSON.stringify(H)]));
});
return {
  gambar: { ['jalur_' + Lokasi.nama]: 'data:image/json;base64,' + e.split(',')[1] },
  H: H.map(h => ({ ...h, P: undefined })),
};
