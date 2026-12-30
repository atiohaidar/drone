// Tes layar pilih grafik: laptop dan HP. node hasil/pilih.mjs [ALAMAT]
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'),
  AKAR = path.resolve(import.meta.dirname, '../..', process.argv[2] || 'simulator'),
  J = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const sv = http
  .createServer((q, r) => {
    const f = path.join(AKAR, decodeURIComponent(q.url.split('?')[0]));
    fs.readFile(f.endsWith('/') ? f + 'index.html' : f, (e, b) =>
      e
        ? r.writeHead(404).end()
        : r
            .writeHead(200, {
              'content-type':
                J[path.extname(f)] || (f.endsWith('/') ? 'text/html' : 'application/octet-stream'),
            })
            .end(b),
    );
  })
  .listen(0);
await new Promise(r => sv.on('listening', r));
const u = 'http://127.0.0.1:' + sv.address().port + '/',
  br = await chromium.launch({
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
      '--mute-audio',
    ],
  });
fs.mkdirSync('/tmp/pilih', { recursive: true });
await Promise.all(
  [
    ['laptop', 1366, 768],
    ['hp', 390, 844, 1],
    ['hpdatar', 844, 390, 1],
  ].map(async ([n, w, h, hp]) => {
    const k = await br.newContext({
        viewport: { width: w, height: h },
        deviceScaleFactor: 2,
        ...(hp ? { isMobile: true, hasTouch: true } : {}),
      }),
      p = await k.newPage(),
      g = [];
    p.on('pageerror', e => g.push(e.message));
    p.setDefaultTimeout(200000);
    await p.route('**/*', r => {
      const a = r.request().url();
      if (/babylonjs@/.test(a))
        return r.fulfill({
          path: path.join(import.meta.dirname, '../node_modules/babylonjs/babylon.js'),
          contentType: 'text/javascript',
        });
      return /^(http:\/\/127|data:|blob:)/.test(a) ? r.continue() : r.abort();
    });
    await p.goto(u, { waitUntil: 'commit' });
    await p.waitForSelector('#pilihGrafik');
    const t0 = Date.now();
    await p.waitForFunction(() => window.Mutu && Mutu.hasil);
    const tTes = Date.now() - t0;
    await p.screenshot({ path: `/tmp/pilih/${n}.png` });
    const a = await p.evaluate(() => ({
      teks: document.querySelector('#pilihGrafik').innerText,
      hasil: Mutu.hasil,
      engine: !!window.BABYLON?.Engine?.LastCreatedEngine,
      geser: document.querySelector('#pilihGrafik').scrollWidth > innerWidth,
      tinggi: document.querySelector('#pilihGrafik').scrollHeight,
    }));
    console.log(n, 'tes', tTes, 'ms', JSON.stringify(a));
    if (n === 'laptop') {
      await p.waitForTimeout(3000);
      console.log(
        'mesin sebelum memilih',
        await p.evaluate(() => !!window.BABYLON?.Engine?.LastCreatedEngine),
      );
      await p.keyboard.press('Tab');
      await p.click('[data-buka=set]');
      await p.click('label:has(input[value=sedang])');
      await p.click('[data-l=set] [data-tutup]');
      await p.click('.go1');
      await p.waitForFunction(() => document.getElementById('load').hidden, null, { timeout: 200000 });
      await p.waitForTimeout(3000);
      console.log(
        await p.evaluate(() =>
          JSON.stringify({
            nama: Mutu.nama,
            simpan: localStorage.getItem('drone-grafik'),
            tingkat: Tempat.lancar.tingkat,
            mutu: Tempat.lancar.mutu,
            menu: [...document.querySelectorAll('.mutu button')].map(
              b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : ''),
            ),
            ganti: Tempat.pilihMutu('ultra'),
            t2: Tempat.lancar.tingkat,
            masalah: Tempat.masalah,
          }),
        ),
      );
      await p.screenshot({ path: '/tmp/pilih/sesudah.png' });
    }
    console.log('galat', g);
    await k.close();
  }),
);
await br.close();
process.exit(0);
