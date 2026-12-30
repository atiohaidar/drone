// Memastikan setiap import di modul ES (folder yang punya index.js) benar-benar ada, tanpa membuka peramban.
import fs from 'node:fs';
import { build } from 'esbuild';

const halaman = fs.readFileSync('simulator/index.html', 'utf8');
const masuk = [...halaman.matchAll(/'([\w/-]+\/index\.js)'/g)].map(([, f]) => `simulator/${f}`);
if (!masuk.length) throw Error('cek-modul: daftar modul tidak ketemu di simulator/index.html');
await build({
  entryPoints: masuk,
  bundle: true,
  write: false,
  outdir: 'dist',
  format: 'esm',
  logLevel: 'warning',
});
console.log(`baik  ${masuk.length} modul`);
