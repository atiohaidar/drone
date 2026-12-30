const tunggu = ms => new Promise(r => setTimeout(r, ms));
while (!document.getElementById('load').hidden) await tunggu(100);
engine.stopRenderLoop(frame);
await Tempat.siap;
engine.stopRenderLoop(frame);
Tempat.kunciMutu(0, 1);
const g = {},
  h = {},
  c = document.getElementById('c'),
  Ms = Tempat.modul.misi,
  K = Tempat.modul.kendali,
  k = K.keadaan,
  L = (n = 1) => {
    for (let i = 0; i < n; i++) {
      last = performance.now() - 16;
      frame();
    }
  },
  foto = async n => {
    for (let i = 0; i < 4; i++) {
      L();
      await tunggu(30);
    }
    L();
    g[n] = c.toDataURL('image/jpeg', 0.88);
  },
  jalan = s => {
    for (let i = 0; i < s * 60; i++) fly(1 / 60);
  };
if (!Ms) return { masalah: Tempat.masalah };
h.alas = Ms.alas;
Ms.mode = 'foto';
if (!D.menu) act('menu');
L(2);
h.menu = document.getElementById('menu').innerText.replace(/\n+/g, ' | ').slice(0, 900);
act('fly');
L();
h.awal = [D.auto, k.darat, k.motor, +D.p.y.toFixed(3), +Ms.alas.y.toFixed(3)];
await foto('tanah');
h.landas = K.landas();
jalan(1);
h.s1 = [k.darat, k.tugas, k.motor];
jalan(3);
h.naik = [k.darat, +k.tinggi.toFixed(2)];
h.turun = K.landas();
jalan(5);
h.mendarat = [k.darat, k.motor, +Math.hypot(D.p.x - Ms.alas.x, D.p.z - Ms.alas.z).toFixed(2)];
const taruh = (x, y, z, yaw, gim) => {
    D.auto = false;
    D.p.set(x, y, z);
    D.v.setAll(0);
    D.yaw = yaw;
    D.pitch = D.roll = 0;
    fly(1e-4);
    D.gimbal = gim;
    fly(1 / 60);
  },
  ke = (x, z) => Math.atan2(x - D.p.x, -(z - D.p.z)),
  nilai = () =>
    Object.fromEntries(
      Ms.daftar.map(s => {
        const n = Ms.nilai(s);
        return [s.id, n.bintang || n.kurang];
      }),
    );
K.landas();
jalan(3);
h.n = {};
const ambil = async (n, x, y, z, tx, tz, gim) => {
  D.p.x = x;
  D.p.z = z;
  const w = ke(tx, tz);
  taruh(x, Tempat.modul.tanah.tinggi(x, z) + y, z, w, gim);
  h.n[n] = nilai();
  Ms.ambil();
  L();
  await tunggu(20);
  g['f_' + n] = Ms.akhir;
};
const p = Tempat.paket.bangunan.find(b => b.jenis == 'gugusRumah'),
  gb = Tempat.paket.bangunan.find(b => b.jenis == 'gubuk'),
  kk = Tempat.modul.pemain.tempat;
await ambil('silo', 62, 25, 50, 62, -34, -0.12);
await ambil('gubuk', gb.x + 7, 2.5, gb.z + 7, gb.x, gb.z, -0.15);
await ambil('jembatan', 110, 18, 60, 232, 20, -0.05);
await ambil('desa', -120, 55, 200, p.x, p.z, -0.45);
await ambil('pilot', kk[0] + 3, 3, kk[2] - 5, kk[0], kk[2], -0.3);
await ambil('sawah', 40, 32, 120, 40, 100, -1.57);
L();
document.querySelectorAll('#aksi button').length;
h.teks = [...document.querySelectorAll('.h2 .bar b,.h2 .bar .bat')].map(e => e.textContent);
h.bat = Ms.baterai;
h.bintang = Ms.daftar.map(s => s.id + (Ms.foto[s.id] ? 1 : 0)).join();
Ms.mode = 'gerbang';
World.ulangi();
L(2);
h.gerbang = [D.t, D.gate, COURSE[0].m.isEnabled()];
D.gate = 9;
D.t = 65;
const q = COURSE[9].p;
taruh(q.x, q.y, q.z, 0, -0.1);
L();
h.selesai = [
  D.gate,
  document.getElementById('pesan').textContent,
  +Math.hypot(D.p.x - q.x, D.p.z - q.z).toFixed(1),
];
Ms.mode = 'foto';
World.ulangi();
K.landas();
jalan(4);
L(2);
h.masalah = Tempat.masalah;
return { ...h, gambar: g };
