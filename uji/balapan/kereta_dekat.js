// gerbang dan lintasan terhadap badan kereta (1,7 m kiri kanan rel, 4,2 m ke atas)
while (!document.getElementById('load').hidden) await new Promise(r => setTimeout(r, 100));
await Tempat.siap;
engine.stopRenderLoop(frame);
const M = Tempat.modul,
  T = M.tabrak;
T.siap();
const O = { T, tinggi: M.tanah.tinggi, tajuk: { di: Tempat.tajuk }, batas: Tempat.batasTerbang };
const rel = [],
  lihat = new Set(),
  cari = (o, d) => {
    if (!o || typeof o !== 'object' || d > 4 || lihat.has(o) || o instanceof Element) return;
    lihat.add(o);
    if (o.X && o.Y && o.Z && o._n && o.panjang) {
      rel.push(o);
      return;
    }
    if (ArrayBuffer.isView(o) || o.getScene || o.getClassName) return;
    for (const k of Object.keys(o).slice(0, 80)) {
      try {
        cari(o[k], d + 1);
      } catch {}
    }
  };
cari(M, 0);
cari(Tempat.paket, 0);
cari({ a: window.Rel }, 0);
const di = (x, y, z) => {
  let b = [1e9, 0];
  for (const J of rel)
    for (let i = 0; i < J._n; i++) {
      const d = Math.hypot(J.X[i] - x, J.Z[i] - z);
      if (d < b[0]) b = [d, y - J.Y[i]];
    }
  return b;
};
const H = [];
for (const L of Balap.LINTASAN[Lokasi.nama] || []) {
  const J = Balap.susunJalur(L, O),
    g = [];
  J.G.forEach((G, i) => {
    const w = (G.w || G.lebar || 5.4) / 2;
    let m = null;
    for (const s of [-1, -0.5, 0, 0.5, 1])
      for (const t of [-2.5, 0, 2.2]) {
        const q = di(G.p[0] + G.nx * w * s, G.p[1] + t, G.p[2] + G.nz * w * s);
        if (q[0] < 2 && q[1] > -1 && q[1] < 4.4) m = [+q[0].toFixed(1), +q[1].toFixed(1), s];
      }
    if (m) g.push([i, ...m]);
  });
  let jal = 0,
    mn = 9;
  const ti = [];
  for (let i = 0; i < J.N; i++) {
    const q = di(J.px[i], J.py[i], J.pz[i]);
    if (q[0] < 2.2 && q[1] > -1 && q[1] < 4.8) {
      jal++;
      mn = Math.min(mn, q[1]);
      ti.push([
        i,
        +J.px[i].toFixed(0),
        +J.pz[i].toFixed(0),
        +q[1].toFixed(1),
        +(J.py[i] - O.tinggi(J.px[i], J.pz[i])).toFixed(1),
      ]);
    }
  }
  H.push({
    id: L.id,
    gerbang: g,
    jalurKena: jal,
    mn,
    ti,
    G: J.G.map(g => g.p.map(v => +v.toFixed(0)).join('/')).join(' '),
  });
}
return {
  lok: Lokasi.nama,
  rel: rel.length,
  kunci: Object.keys(Balap),
  H,
  masalah: Tempat.masalah.map(String),
};
