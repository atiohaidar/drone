// Alat uji di cloud: buka halaman di peramban tanpa jendela (gambar dihitung CPU), jalankan satu berkas tugas, simpan gambar, cetak hasil, tutup. Panggil lewat uji.sh supaya antre.
// ALAMAT relatif dari akar repo tanpa garis miring depan, misal simulator/index.html. Babylon dari CDN diganti salinan lokal, alamat luar lain ditolak.
// Berkas tugas = isi fungsi async(ARG). Hasilnya objek; kunci "gambar" berisi { nama: dataURL } disimpan sebagai berkas. Kode keluar 1 kalau ada GALAT.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, extname, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright'),
  SINI = import.meta.dirname,
  AKAR = join(SINI, '..');
let [alamat, tugas, ...sisa] = process.argv.slice(2);
const O = { w: 960, h: 540, detik: 120, hasil: join(AKAR, 'hasil') };
for (let i = 0; i < sisa.length; i += 2)
  O[sisa[i].replace(/^--/, '')] = isNaN(+sisa[i + 1]) ? sisa[i + 1] : +sisa[i + 1];
mkdirSync(O.hasil, { recursive: true });
const JENIS = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};
const sv = createServer(async (q, r) => {
  const f = normalize(join(AKAR, decodeURIComponent(q.url.split(/[?#]/)[0])));
  if (!f.startsWith(normalize(AKAR) + sep)) return r.writeHead(403).end();
  try {
    const b = await readFile(f);
    r.writeHead(200, {
      'content-type': JENIS[extname(f)] || 'application/octet-stream',
      'cache-control': 'no-cache',
    }).end(b);
  } catch {
    r.writeHead(404).end();
  }
});
await new Promise(ok => sv.listen(0, '127.0.0.1', ok));
const url =
    'http://127.0.0.1:' + sv.address().port + '/' + alamat + (/#/.test(alamat) ? '' : '#tempat-langsung'),
  catat = new Map(),
  log = (k, t) => {
    t = k + ' ' + String(t).slice(0, 1500);
    catat.set(t, (catat.get(t) || 0) + 1);
  };
let kode = 0;
const br = await chromium.launch({
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--mute-audio',
    ],
  }),
  batas = setTimeout(async () => {
    console.log('WAKTU HABIS setelah', O.detik, 'detik');
    for (const k of catat.keys()) console.log(k);
    await br.close();
    process.exit(2);
  }, O.detik * 1000);
try {
  const p = await br.newPage({
      viewport: { width: O.w, height: O.h },
      deviceScaleFactor: 1,
      ...(O.hp ? { isMobile: true, hasTouch: true } : {}),
    }),
    t0 = Date.now();
  p.setDefaultTimeout(O.detik * 1000);
  await p.route('**/*', r => {
    const u = r.request().url();
    if (/babylonjs?@[\d.]+\/babylon(\.max)?\.js|cdn\.babylonjs\.com\/.*babylon\.js/.test(u))
      return r.fulfill({
        path: join(SINI, 'node_modules/babylonjs/babylon.js'),
        contentType: 'text/javascript',
      });
    if (/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(u)) return r.continue();
    log('LUAR DITOLAK', u);
    r.abort();
  });
  p.on(
    'console',
    m =>
      /error|warning|assert/.test(m.type()) &&
      !/GPU stall|GroupMarkerNotSet|software WebGL/i.test(m.text()) &&
      log(m.type().toUpperCase(), m.text()),
  );
  p.on('pageerror', e => log('GALAT', e.stack || e.message));
  p.on('response', r => r.status() >= 400 && !/favicon/.test(r.url()) && log('HTTP ' + r.status(), r.url()));
  await p.exposeFunction('foto', n =>
    p.screenshot({ path: join(O.hasil, n + '.jpg'), type: 'jpeg', quality: 88, timeout: 60000 }).then(
      () => 0,
      e => log('LAYAR', e.message),
    ),
  );
  await p.goto(url, { waitUntil: 'load' });
  let h = {};
  try {
    h = (await p.evaluate(`(async ARG=>{${readFileSync(tugas, 'utf8')}\n})(${JSON.stringify(O)})`)) || {};
  } catch (e) {
    log('TUGAS GALAT', e.message);
  }
  for (const [n, u] of Object.entries(h.gambar || {})) {
    const [, j, b] = u.match(/^data:image\/(\w+);base64,(.*)$/s) || [];
    if (!b) {
      log('GAMBAR KOSONG', n);
      continue;
    }
    writeFileSync(join(O.hasil, n + (j === 'jpeg' ? '.jpg' : '.' + j)), Buffer.from(b, 'base64'));
    console.log('gambar', n, Math.round((b.length * 0.75) / 1024) + ' KB');
  }
  delete h.gambar;
  if (O.layar)
    await p
      .screenshot({ path: join(O.hasil, 'layar_' + O.layar + '.png'), timeout: 20000 })
      .catch(e => log('LAYAR', e.message));
  if (Object.keys(h).length)
    console.log(
      JSON.stringify(h, (k, v) => (typeof v === 'number' ? +v.toFixed(4) : v), 1).replace(
        /\n\s+(?=[-\d\]])/g,
        ' ',
      ),
    );
  for (const [k, n] of catat) console.log(n > 1 ? `[${n}x]` : '', k);
  console.log('selesai', ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  kode = [...catat.keys()].some(k => /^(GALAT|TUGAS GALAT)/.test(k)) ? 1 : 0;
} catch (e) {
  console.log('UJI GAGAL', e.message);
  kode = 1;
}
clearTimeout(batas);
await br.close();
process.exit(kode);
