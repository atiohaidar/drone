// Menulis ulang peta.json supaya satu pohon, bangunan, atau titik = satu baris. Isinya sama persis, jadi beda antar versi mudah dibaca.
// Pakai: node alat/rapikan-peta.mjs           (semua tempat)
//        node alat/rapikan-peta.mjs --cek     (hanya memeriksa, gagal kalau ada yang belum rapi)
import fs from 'node:fs';

const DASAR = 'simulator/aset/lokasi';
const LEBAR = 160; // yang muat sepanjang ini tetap satu baris

function tulis(nilai, dalam = 0) {
  const pendek = JSON.stringify(nilai);
  if (pendek.length <= LEBAR || nilai === null || typeof nilai !== 'object') return pendek;
  const jorok = '  '.repeat(dalam + 1);
  const larik = Array.isArray(nilai);
  const isi = larik
    ? nilai.map(v => jorok + tulis(v, dalam + 1))
    : Object.entries(nilai).map(([k, v]) => `${jorok}${JSON.stringify(k)}: ${tulis(v, dalam + 1)}`);
  return `${larik ? '[' : '{'}\n${isi.join(',\n')}\n${'  '.repeat(dalam)}${larik ? ']' : '}'}`;
}

const cek = process.argv.includes('--cek');
for (const id of fs.readdirSync(DASAR)) {
  const berkas = `${DASAR}/${id}/peta.json`;
  if (!fs.existsSync(berkas)) continue;
  const lama = fs.readFileSync(berkas, 'utf8');
  const baru = tulis(JSON.parse(lama)) + '\n';
  if (JSON.stringify(JSON.parse(baru)) !== JSON.stringify(JSON.parse(lama)))
    throw Error(`${berkas}: isi berubah`);
  if (baru === lama) continue;
  if (cek) {
    console.log(`${berkas} belum rapi. Jalankan: npm run rapi`);
    process.exitCode = 1;
  } else fs.writeFileSync(berkas, baru);
}
