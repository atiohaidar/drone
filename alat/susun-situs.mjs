// Dijalankan setelah vite build: simulator jadi halaman utama, aplikasi lama tetap ada di lama.html
import fs from 'node:fs';
fs.renameSync('dist/index.html', 'dist/lama.html');
fs.cpSync('simulator', 'dist', { recursive: true, filter: f => !f.endsWith('README.md') });
// alamat yang pernah dibagikan tetap jalan
fs.mkdirSync('dist/prototype/tampilan', { recursive: true });
fs.writeFileSync(
  'dist/prototype/tampilan/index.html',
  '<!doctype html><meta charset="utf-8"><title>Simulator Drone</title><meta http-equiv="refresh" content="0;url=../../"><a href="../../">Buka simulator</a>\n',
);
