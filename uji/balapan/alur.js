// alur lengkap dengan putaran gambar yang asli: tombol, jeda, ulang, keluar, gamepad, keadaan kembali seperti semula, beban
const T0 = performance.now();
while (!document.getElementById('load').hidden) await new Promise(r => setTimeout(r, 100));
await Tempat.siap;
const tdr = t => new Promise(r => setTimeout(r, t)),
  M = Tempat.modul,
  B = M.balap,
  U = B.uji,
  K = M.kendali,
  H = [],
  cek = (n, v) => {
    H.push((v ? 'ok   ' : 'SALAH ') + n);
    console.warn((((performance.now() - T0) / 1000) | 0) + ' ' + (v ? 'ok ' : 'SALAH ') + n);
  };
await tdr(1500);
const klik = (t, akar = document) => {
    const b = [...akar.querySelectorAll('button')].find(b => b.textContent.trim() === t && b.offsetParent);
    if (!b) {
      H.push('SALAH tombol tidak ada: ' + t);
      return;
    }
    b.click();
  },
  kunci = (c, t = 'keydown') =>
    window.dispatchEvent(new KeyboardEvent(t, { code: c, key: c, bubbles: true }));
act('fly');
await tdr(600);
const awal = {
    mode: K.mode(),
    fpv: D.fpv,
    pemain: D.pemain,
    misi: M.misi && M.misi.mode,
    bot: M.bot && M.bot.keadaan.nyala,
    peta: World.peta,
    diri: M.tabrak.diri,
    mesh: scene.meshes.length,
  },
  tunggu = async (f, d = 60) => {
    for (let i = 0; i < d * 20 && !f(); i++) await tdr(50);
    return f();
  };
const ukurDc = async () => {
  let m = 0,
    l = -1;
  const o = scene.onAfterRenderObservable.add(() => {
    const d = engine._drawCalls.current;
    if (l >= 0 && d > l) m = Math.max(m, d - l);
    l = d;
  });
  await tdr(2500);
  scene.onAfterRenderObservable.remove(o);
  return m;
};
const adaFoto = () => {
    const f = document.querySelector('#aksi');
    return f && getComputedStyle(f).display;
  },
  foto0 = adaFoto();
sentuh(false);
H.push('gambar sebelum ' + (await ukurDc()) + ' mesh ' + scene.meshes.length);
klik('Balapan', document.querySelector('.h2 .bar'));
await tdr(300);
cek('layar pilih terbuka, dunia berhenti', !U.el.pilih.hidden && D.menu);
kunci('Escape');
await tdr(200);
cek('Esc menutup', U.el.pilih.hidden && !D.menu);
klik('Balapan', document.querySelector('.h2 .bar'));
await tdr(200);
klik('Susah', U.el.pilih);
klik('1', U.el.pilih);
klik('Mulai', U.el.pilih);
await tdr(200);
cek('hitung mundur, mode S, kamera drone', B.fase === 'hitung' && K.mode() === 'cepat' && D.fpv);
cek('bot sinematik istirahat', !M.bot || !M.bot.keadaan.nyala);
cek('misi istirahat', !M.misi || M.misi.mode === 'balap');
kunci('ArrowUp');
const x0 = D.p.x;
for (let i = 0; i < 200 && B.fase === 'hitung'; i++) await tdr(50);
cek('pemain diam selama hitung', Math.abs(D.p.x - x0) < 0.05);
for (let i = 0; i < 200 && B.waktu < 2.5; i++) await tdr(50);
cek('tombol maju yang ditahan langsung jalan', await tunggu(() => Math.hypot(D.v.x, D.v.z) > 4));
H.push('gambar saat balapan ' + (await ukurDc()) + ' mesh ' + scene.meshes.length);
kunci('ArrowUp', 'keyup');
kunci('KeyH');
kunci('KeyT');
await tdr(300);
cek('pulang dan mendarat tidak berlaku', !K.keadaan.pulang && !K.keadaan.tugas);
act('menu');
await tdr(300);
const t1 = B.waktu,
  p1 = B.bot[0].D.p.x;
await tdr(700);
cek('jeda menghentikan balapan', B.waktu === t1 && B.bot[0].D.p.x === p1);
cek(
  'menu jeda: Ulangi, Ganti, Selesai',
  ['Ulangi', 'Ganti', 'Selesai'].every(t => [...U.el.menu.children].some(b => b.textContent === t)),
);
if (ARG.foto) await foto(ARG.foto + 'jeda');
act('menu');
await tdr(400);
cek('lanjut', B.waktu > t1);
kunci('KeyC');
await tdr(300);
cek('C mengganti pandangan', !D.fpv);
if (ARG.foto) await foto(ARG.foto + 'ganti');
kunci('KeyC');
await tdr(200);
kunci('KeyC');
await tdr(200);
if (!D.fpv) kunci('KeyC');
await tdr(200);
cek('kembali ke kamera drone', D.fpv);
act('menu');
await tdr(200);
klik('Ganti', U.el.menu);
await tdr(300);
cek('Ganti membuka pilihan', !U.el.pilih.hidden);
klik('Batal', U.el.pilih);
await tdr(200);
cek('Batal kembali ke jeda', D.menu);
klik('Ulangi', U.el.menu);
await tdr(200);
cek('ulangi', B.fase === 'hitung' && B.waktu === 0 && !D.menu);
for (let i = 0; i < 200 && B.fase === 'hitung'; i++) await tdr(50);
D.p.y += 6;
D.v.set(0, 0, 0);
kunci('KeyR');
await tdr(300);
cek('R kembali ke gerbang, balapan jalan terus', B.fase === 'lomba' && B.waktu > 0);
// gamepad tiruan
const gp = {
  axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  connected: true,
  id: 'uji',
  index: 0,
  mapping: 'standard',
  timestamp: 1,
};
const asli = navigator.getGamepads;
navigator.getGamepads = () => [gp];
window.dispatchEvent(Object.assign(new Event('gamepadconnected'), { gamepad: gp }));
await tdr(1500);
gp.axes[3] = -1;
cek('gamepad menggerakkan drone', await tunggu(() => Math.hypot(D.v.x, D.v.z) > 2, 20));
H.push(
  'gp ' +
    [
      K.keadaan.gamepad,
      B.fase,
      B.waktu.toFixed(1),
      Math.hypot(D.v.x, D.v.z).toFixed(1),
      M.jatuh.status,
      U.P0.tJ,
      D.p.y - M.tanah.tinggi(D.p.x, D.p.z),
      document.hasFocus(),
      D.menu,
      K.keadaan.status,
    ].join(' '),
);
navigator.getGamepads = asli;
window.dispatchEvent(Object.assign(new Event('gamepaddisconnected'), { gamepad: gp }));
// jatuh lalu kembali sendiri
const J = M.jatuh;
J.rusak.fill(1);
J.paksa(true);
await tdr(300);
J.paksa(false);
const n0 = U.P0.jatuh;
for (let i = 0; i < 160 && (J.celaka() || !U.P0.jatuh); i++) await tdr(50);
cek('jatuh dihitung dan kembali sendiri', U.P0.jatuh > 0 && !J.celaka());
// finis buatan
const S = U.semua();
U.P0.n = U.jalur().G.length;
const g = U.jalur().G[0],
  q = (s, D) => {
    D.p.set(g.p[0] + g.ax * s, g.p[1], g.p[2] + g.az * s);
  };
U.P0.a = -1;
U.P0.px = g.p[0] - g.ax;
U.P0.py = g.p[1];
U.P0.pz = g.p[2] - g.az;
q(0.4, D);
K.ulang(D);
await tdr(500);
cek('finis dan hasil tampil', B.fase === 'selesai' && !U.el.hasil.hidden);
cek('catatan tersimpan', JSON.stringify(localStorage).includes('rekor'));
klik('Selesai', U.el.hasil);
await tdr(600);
cek('keluar: mode', K.mode() === awal.mode);
cek('keluar: kamera', D.fpv === awal.fpv && D.pemain === awal.pemain);
cek('keluar: misi', !M.misi || M.misi.mode === awal.misi);
cek('keluar: bot sinematik nyala lagi', !M.bot || M.bot.keadaan.nyala === awal.bot);
cek('keluar: peta dan nomor badan', World.peta === awal.peta && M.tabrak.diri === awal.diri);
cek(
  'tombol balapan hilang dari layar',
  U.el.hud.hidden && U.el.hasil.hidden && !document.body.classList.contains('balapan'),
);
H.push(
  'gambar sesudah ' + (await ukurDc()) + ' mesh ' + scene.meshes.length + ' (sebelum ' + awal.mesh + ')',
);
K.landas();
cek('lepas landas berlaku lagi', await tunggu(() => D.p.y > Tempat.modul.tanah.tinggi(D.p.x, D.p.z) + 0.3));
cek('tombol foto seperti semula', adaFoto() === foto0);
H.push('foto ' + foto0 + ' ' + adaFoto() + ' ' + document.body.className);
H.push('sisa ' + JSON.stringify([D.p.y, K.keadaan.darat, K.keadaan.tugas]));
return { H, masalah: Tempat.masalah };
