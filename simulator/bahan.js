// Foto bahan (CC0, Poly Haven, disiapkan di proyek nyetir): satu susunan tekstur dipakai bersama oleh tanah, bangunan, dan rel, jadi cukup satu unit tekstur. Satu nama global: Bahan.
//   Bahan.mulai(ukuran)      unduh dan uraikan di Worker sejak awal. Aman dipanggil berkali-kali. Tanpa ini, tekstur() memulainya sendiri
//   Bahan.tekstur(scene)     langsung mengembalikan RawTexture2DArray berisi nilai netral (warna x1, rata); fotonya masuk sendiri begitu siap, tanpa menahan pemuatan
//   Bahan.siap               janji: true kalau fotonya sudah masuk
//   Bahan.L.seng             nomor lapisan. Lapisan L = warna dibagi rata-ratanya, akar(nisbah/4), a = tinggi. Lapisan L+1 = rg kemiringan (x 1,2), b kasar, a naungan celah
//   Bahan.GLSL               vec3 bhWarna(vec4 t) = pengali warna, rata-rata 1; vec2 bhMiring(vec4 t) = kemiringan permukaan
// Karena yang disimpan nisbah, warna benda tetap diatur modulnya: warna = warnaBenda * bhWarna(texture(bahanT, vec3(uv, L))). Pakai hanya di dekat kamera, dan pudarkan ke 1 menurut jarak.
window.Bahan = (() => {
  const NAMA = ['jerami', 'rumput', 'aspal', 'beton', 'plester', 'seng', 'genteng'],
    L = Object.fromEntries(NAMA.map((n, i) => [n, i * 2])),
    LAPIS = NAMA.length * 2;
  let kerja = null,
    uk = 0,
    janji;
  const M = {
    NAMA,
    L,
    LAPIS,
    siap: new Promise(ok => {
      janji = ok;
    }),
    GLSL: 'vec3 bhWarna(vec4 t){return 4.*t.rgb*t.rgb;}vec2 bhMiring(vec4 t){return (t.rg-.5019608)*2.4;}\n',
  };
  // Berkas -r = empat jalur bertumpuk: tinggi, kemiringan x, kemiringan y, lalu kasar dan naungan berdampingan setengah ukuran
  async function uraikan(dasar, NAMA, n) {
    const m = n * n,
      h = n / 2,
      d = new Uint8Array(m * 4 * NAMA.length * 2),
      k = new OffscreenCanvas(n, n * 4),
      g = k.getContext('2d', { willReadFrequently: true });
    const gambar = NAMA.map(x =>
      ['', '-r'].map(a =>
        fetch(dasar + x + a + '.webp')
          .then(r => {
            if (!r.ok) throw Error(x + ' ' + r.status);
            return r.blob();
          })
          .then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })),
      ),
    );
    const baca = (b, t) => {
      g.clearRect(0, 0, n, n * 4);
      g.drawImage(b, 0, 0);
      b.close();
      return g.getImageData(0, 0, n, t).data;
    };
    for (let i = 0; i < NAMA.length; i++) {
      const [bw, br] = await Promise.all(gambar[i]),
        A = m * 8 * i,
        B = A + m * 4;
      let w = baca(bw, n);
      for (let q = 0; q < m * 4; q++) d[A + q] = w[q];
      w = baca(br, n * 4);
      for (let q = 0, p = 0; q < m; q++, p += 4) {
        const s = 3 * m + (((q / n) | 0) >> 1) * n + ((q % n) >> 1);
        d[A + p + 3] = w[p];
        d[B + p] = w[(m + q) * 4];
        d[B + p + 1] = w[(2 * m + q) * 4];
        d[B + p + 2] = w[s * 4];
        d[B + p + 3] = w[(s + h) * 4];
      }
    }
    return d;
  }
  M.mulai = (n = 512) => {
    if (kerja) return;
    uk = n;
    const dasar = new URL('aset/bahan/' + (n > 512 ? '1k' : '512') + '/', location.href).href;
    kerja = new Promise((ok, no) => {
      try {
        const u = URL.createObjectURL(
            new Blob(
              [
                `onmessage=async e=>{try{const d=await(${uraikan})(...e.data);postMessage(d,[d.buffer])}catch(x){postMessage(String(x))}}`,
              ],
              { type: 'text/javascript' },
            ),
          ),
          w = new Worker(u);
        w.onmessage = e => {
          w.terminate();
          URL.revokeObjectURL(u);
          typeof e.data === 'string' ? no(Error(e.data)) : ok(e.data);
        };
        w.onerror = e => {
          w.terminate();
          no(Error(e.message || 'Worker gagal'));
        };
        w.postMessage([dasar, NAMA, n]);
      } catch (x) {
        no(x);
      }
    });
    kerja.then(
      () => {
        if (!M.t) janji(true);
      },
      e => {
        console.warn('foto bahan gagal, memakai warna polos:', e.message);
        janji(false);
      },
    );
  };
  M.tekstur = scene => {
    const B = BABYLON;
    if (M.t && M.t.getScene() === scene) return M.t;
    M.mulai();
    const d = new Uint8Array(uk * uk * 4 * LAPIS),
      a = new Uint32Array(d.buffer);
    for (let i = 0; i < LAPIS; i++) a.fill(i % 2 ? 0xffdd8080 : 0x99808080, i * uk * uk, (i + 1) * uk * uk);
    const t = (M.t = new B.RawTexture2DArray(
      d,
      uk,
      uk,
      LAPIS,
      B.Constants.TEXTUREFORMAT_RGBA,
      scene,
      true,
      false,
      B.Texture.TRILINEAR_SAMPLINGMODE,
    ));
    t.name = 'bahan';
    t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE;
    t.anisotropicFilteringLevel = 4;
    t.onDisposeObservable.add(() => {
      t.dibuang = true;
      if (M.t === t) M.t = null;
    });
    kerja.then(
      f => {
        if (!t.dibuang) t.update(f);
        janji(true);
      },
      () => {},
    );
    return t;
  };
  ((window.Mutu && Mutu.siap) || Promise.resolve()).then(() =>
    M.mulai(window.Mutu && Mutu.p.jauh > 1 ? 1024 : 512),
  ); // sesudah tingkat grafik dipilih; ukuran besar hanya di Ultra
  return M;
})();
