// Hanya menangkap yang pasti salah: nama yang tidak ada, tetapan yang diubah, kunci dobel. Gaya penulisan urusan Prettier.
import fs from 'node:fs';
import * as espree from 'espree';
import globals from 'globals';

// Skrip biasa di simulator/ berbagi nama lewat window.X dan lewat deklarasi paling luar (world.js, main.js, sawah.js).
const baca = f => fs.readFileSync(`simulator/${f}`, 'utf8');
const berkas = fs
  .readdirSync('simulator', { recursive: true })
  .filter(f => f.endsWith('.js') && !f.startsWith('pustaka'));
const lewatWindow = new Set([
  'BABYLON',
  'Trystero',
  'DaftarTempat',
  'PressureObserver',
  // dipasang lewat akar.X supaya bisa juga dimuat Node
  'Kendali',
  'Tabrak',
  'Jatuh',
  'module',
]);
for (const f of berkas) {
  for (const [, nama] of baca(f).matchAll(/\bwindow\.([A-Z]\w*)\s*=[^=]/g)) lewatWindow.add(nama);
}
// skrip yang tidak dibungkus fungsi: deklarasi paling luarnya terlihat oleh skrip lain
const palingLuar = new Set();
for (const f of berkas.filter(f => !f.includes('/'))) {
  for (const n of espree.parse(baca(f), { ecmaVersion: 'latest', sourceType: 'script' }).body) {
    if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') palingLuar.add(n.id.name);
    if (n.type === 'VariableDeclaration') {
      for (const d of n.declarations) if (d.id.type === 'Identifier') palingLuar.add(d.id.name);
    }
  }
}
const daftar = nama => Object.fromEntries([...nama].map(n => [n, 'writable']));

export default [
  { ignores: ['simulator/pustaka/**'] },
  {
    files: ['simulator/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      ecmaVersion: 'latest',
      globals: { ...globals.browser, ...daftar(lewatWindow), ...daftar(palingLuar) },
    },
    linterOptions: { reportUnusedDisableDirectives: false },
    rules: {
      'no-undef': 'error',
      'no-const-assign': 'error',
      'no-import-assign': 'error',
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-unreachable': 'error',
    },
  },
  {
    files: ['simulator/{tanah,rel,orang}/*.js', 'simulator/aset/modul/*/*.js'],
    languageOptions: { sourceType: 'module' },
  },
];
