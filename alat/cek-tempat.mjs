// Memeriksa semua paket tempat di simulator/aset/lokasi/ supaya salah ketik ketahuan sebelum terbit.
// Pakai: node alat/cek-tempat.mjs [ID]
import fs from 'node:fs';
import vm from 'node:vm';

const DASAR = 'simulator/aset/lokasi';
const BERKAS = [
  'tempat.js',
  'peta.json',
  'tinggi.bin',
  'tanah.webp',
  'kelas.png',
  'petak.png',
  'cakrawala.webp',
  'sampul.webp',
  'sampul-k.webp',
];
const KUNCI_TEMPAT = [
  'nama',
  'judul',
  'ket',
  'ukuran',
  'medan',
  'modul',
  'arah',
  'suasana',
  'lantaiUtuh',
  'lantai',
  'uji',
  'lintasan',
];
const KUNCI_LINTASAN = ['id', 'nama', 'ket', 'putaran', 'titik'];
const angka = v => typeof v === 'number' && Number.isFinite(v);

let salah = 0;
const halaman = fs.readFileSync('simulator/index.html', 'utf8');
const pilih = process.argv[2];
const semua = fs.readdirSync(DASAR).filter(id => fs.statSync(`${DASAR}/${id}`).isDirectory());
if (pilih && !semua.includes(pilih))
  throw Error(`Tidak ada tempat bernama ${pilih}. Yang ada: ${semua.join(', ')}`);

for (const id of pilih ? [pilih] : semua) {
  const folder = `${DASAR}/${id}`;
  const keluhan = [];
  const cek = (benar, pesan) => benar || keluhan.push(pesan);

  for (const f of BERKAS) cek(fs.existsSync(`${folder}/${f}`), `berkas ${f} tidak ada`);
  cek(halaman.includes(`src="aset/lokasi/${id}/tempat.js"`), 'belum didaftarkan di simulator/index.html');

  if (fs.existsSync(`${folder}/tempat.js`) && fs.existsSync(`${folder}/peta.json`)) {
    const DaftarTempat = [];
    vm.runInNewContext(fs.readFileSync(`${folder}/tempat.js`, 'utf8'), { DaftarTempat });
    const [T] = DaftarTempat;
    const J = JSON.parse(fs.readFileSync(`${folder}/peta.json`, 'utf8'));
    cek(DaftarTempat.length === 1, 'tempat.js harus berisi tepat satu DaftarTempat.push');
    periksaTempat(T, J, id, folder, cek);
  }

  salah += keluhan.length;
  console.log(keluhan.length ? `SALAH ${id}` : `baik  ${id}`);
  for (const k of keluhan) console.log(`      ${k}`);
}
if (salah) {
  console.log(`\n${salah} masalah. Arti tiap kunci: ${DASAR}/README.md`);
  process.exit(1);
}

function periksaTempat(T, J, id, folder, cek) {
  cek(T.nama === id, `nama '${T.nama}' harus sama dengan nama folder`);
  cek(T.judul && T.ket, 'judul dan ket harus diisi');
  for (const k in T) cek(KUNCI_TEMPAT.includes(k), `kunci '${k}' di tempat.js tidak dikenal`);
  for (const m of T.modul || []) cek(fs.existsSync(`simulator/aset/modul/${m}.js`), `modul '${m}' tidak ada`);

  const ukuran = T.ukuran || 960;
  cek((J.ukuran || 960) === ukuran, `ukuran di peta.json ${J.ukuran}, di tempat.js ${ukuran}`);
  cek(ukuran >= 960 && ukuran <= 1400, 'ukuran harus 960 sampai 1400');

  const tinggi = `${folder}/tinggi.bin`;
  if (fs.existsSync(tinggi)) {
    cek(
      fs.statSync(tinggi).size === J.tinggi.n ** 2 * 2,
      `tinggi.bin harus ${J.tinggi.n} x ${J.tinggi.n} x 2 bita`,
    );
  }
  cek(
    J.tinggi.n === 1024 && J.tinggi.max > J.tinggi.min,
    'tinggi: n harus 1024 dan max lebih besar dari min',
  );

  const tepi = ukuran / 2;
  const diDalam = (x, z) => angka(x) && angka(z) && Math.abs(x) <= tepi && Math.abs(z) <= tepi;
  for (const k of ['jalur', 'bangunan', 'pohon', 'gerbang', 'pulang'])
    cek(Array.isArray(J[k]), `peta.json: '${k}' harus larik`);
  cek(J.gerbang?.length === 10, 'gerbang harus tepat 10');
  cek(J.mulai && diDalam(J.mulai[0], J.mulai[1]), 'mulai di luar peta');
  J.gerbang?.forEach((g, i) => cek(diDalam(g[0], g[1]), `gerbang ke-${i + 1} di luar peta`));
  J.pohon?.forEach((p, i) =>
    cek(p.length >= 7 && p.slice(0, 7).every(angka), `pohon ke-${i + 1} tidak lengkap: ${JSON.stringify(p)}`),
  );
  J.bangunan?.forEach((b, i) =>
    cek(b.jenis && angka(b.x) && angka(b.z), `bangunan ke-${i + 1} butuh jenis, x, dan z`),
  );
  J.jalur?.forEach((j, i) => {
    cek(j.jenis && j.titik?.length >= 2, `jalur ke-${i + 1} butuh jenis dan sedikitnya 2 titik`);
    cek(
      j.titik?.every(t => t.slice(0, 3).every(angka)),
      `jalur ke-${i + 1} (${j.nama}) punya titik yang bukan angka`,
    );
  });

  cek(Array.isArray(T.lintasan), 'lintasan harus larik (boleh kosong)');
  const sudah = new Set();
  for (const L of T.lintasan || []) {
    for (const k of KUNCI_LINTASAN) cek(L[k] !== undefined, `lintasan '${L.id}': '${k}' belum diisi`);
    cek(!sudah.has(L.id), `lintasan '${L.id}' dobel`);
    sudah.add(L.id);
    L.titik?.forEach((t, i) =>
      cek(
        t.length >= 3 && diDalam(t[0], t[1]),
        `lintasan '${L.id}' titik ke-${i + 1} di luar peta atau tidak lengkap`,
      ),
    );
  }
}
