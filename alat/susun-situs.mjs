// Dijalankan setelah vite build: simulator jadi halaman utama, aplikasi lama ada di lama/
import fs from 'node:fs';

fs.cpSync('simulator', 'dist', { recursive: true, filter: f => !f.endsWith('README.md') });

// modul ES mengimpor berkas lain di foldernya. Disebut di awal supaya diunduh berbarengan, bukan menunggu satu per satu
const halaman = fs.readFileSync('dist/index.html', 'utf8');
const modul = [...halaman.matchAll(/'([\w/-]+)\/index\.js'/g)].flatMap(([, folder]) =>
  fs
    .readdirSync(`dist/${folder}`)
    .filter(f => f.endsWith('.js'))
    .map(f => `<link rel="modulepreload" href="${folder}/${f}">`),
);
if (!modul.length || !halaman.includes('</head>'))
  throw Error('susun-situs: daftar modul tidak ketemu di index.html');
fs.writeFileSync('dist/index.html', halaman.replace('</head>', modul.join('\n') + '\n</head>'));

// alamat yang pernah dibagikan tetap jalan
const alihkan = (berkas, tujuan, judul) =>
  fs.writeFileSync(
    berkas,
    `<!doctype html><meta charset="utf-8"><title>${judul}</title><meta http-equiv="refresh" content="0;url=${tujuan}"><a href="${tujuan}">Buka ${judul}</a>\n`,
  );
fs.mkdirSync('dist/prototype/tampilan', { recursive: true });
alihkan('dist/prototype/tampilan/index.html', '../../', 'Simulator Drone');
alihkan('dist/lama.html', 'lama/', 'Aplikasi lama');
alihkan('dist/dashboard.html', 'lama/dashboard.html', 'Dashboard lama');
