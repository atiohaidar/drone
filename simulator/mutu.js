// Layar awal: tes singkat perangkat, saran mutu grafik, lalu pengguna memilih. Pemuatan yang berat baru mulai sesudah itu (main.js menunggu Mutu.siap).
//   Mutu.siap  janji yang selesai saat mutu sudah dipilih.  Mutu.p = setelan terpilih, Mutu.nama = ringan | sedang | tinggi | ultra
//   Layar dilewati kalau alamat berisi ?grafik=NAMA atau #tempat-langsung (alat tes), atau dunia lama #opsi-.
// Semua dihitung di perangkat pengguna, tidak ada yang dikirim ke mana pun.
window.Mutu = (() => {
  // anak = batas atas di tangga kelancaran tempat.js. beban = kerja gambar dibanding Tinggi. dpr = rapat piksel layar paling tinggi yang dipakai. tanah, bayang, dekat (titik petak bayangan tajam, 0 = mati), jauh = dipakai sekali saat memuat
  const PILIHAN = {
    ringan: { judul: 'Ringan', ket: 'Untuk HP dan laptop lama. Rumput jarang, gambar lebih kasar.', anak: 7, beban: .55, dpr: 1, tanah: .6, bayang: 2048, dekat: 0, jauh: .7 },
    sedang: { judul: 'Sedang', ket: 'Seimbang. Sedikit kurang tajam, efeknya tetap lengkap.', anak: 4, beban: .78, dpr: 1.25, tanah: 1, bayang: 4096, dekat: 1024, jauh: .85 },
    tinggi: { judul: 'Tinggi', ket: 'Semua efek nyala: rumput rapat, awan, cahaya lensa.', anak: 2, beban: 1, dpr: 1.5, tanah: 1, bayang: 4096, dekat: 2048, jauh: 1 },
    ultra: { judul: 'Ultra', ket: 'Untuk kartu grafis kencang. Detail lebih jauh dan tepi lebih halus.', anak: 0, beban: 2.1, dpr: 2, tanah: 1, bayang: 8192, dekat: 3072, jauh: 1.5 }
  }, NAMA = Object.keys(PILIHAN), KUNCI = 'drone-grafik';
  // Patokan dari laptop acuan (Radeon 680M): nilai tes ACUAN, dan waktu gambar Tinggi = TETAP + PER_MPX x juta piksel (ms)
  const ACUAN = .71, TETAP = 4.2, PER_MPX = 4.4, SASARAN = 15;
  const Lk = window.Lokasi, tempat = Lk && Lk.daftar.length > 1 ? Lk.daftar : [];                    // pilihan tempat baru muncul kalau ada lebih dari satu
  const ingat = n => { try { if (n) localStorage.setItem(KUNCI, n); else return localStorage.getItem(KUNCI); } catch (e) { } return null; };
  const alamat = new URLSearchParams(location.search).get('grafik'), kecil = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900;
  let janji, M = { nama: 'tinggi', p: PILIHAN.tinggi, pilihan: PILIHAN, hasil: null, ingat, siap: new Promise(ok => { janji = ok; }), tes, perkiraan, saran, pakai };
  function pakai(n) { if (!PILIHAN[n]) n = 'tinggi'; M.nama = n; M.p = PILIHAN[n]; return n; }

  // ---------- tes singkat ----------
  // Satu gambar penuh berisi kerja yang mirip simulator (ambil tekstur berantai dan hitungan), diulang sampai kartu grafis bangun, lalu diambil waktu tengahnya. nilai = juta piksel per ms
  async function tes() {
    const c = document.createElement('canvas'), L = 768; c.width = c.height = 8; const g = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false }); if (!g) return { nilai: 0, kartu: '', ada: false };
    const x = g.getExtension('WEBGL_debug_renderer_info'), kartu = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || '');
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(q*2.-1.,0.,1.);}'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform sampler2D t;uniform float s;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/256.;vec3 c=vec3(s);for(int i=0;i<16;i++){vec4 a=texture(t,u+c.xy*.03);c=c*.7+a.rgb*.4+sin(c.yzx*3.1+float(i))*.05;u=u*1.07+.013;c+=pow(max(a.gbr,0.),vec3(1.7))*.02;}o=vec4(fract(c),.1);}'));
    g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return { nilai: 0, kartu, ada: false }; g.useProgram(p);
    const d = new Uint8Array(512 * 512 * 4); let r = 7; for (let i = 0; i < d.length; i++) d[i] = (r = r * 16807 % 2147483647) & 255;
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 512, 512, 0, g.RGBA, g.UNSIGNED_BYTE, d); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const dasar = g.getParameter(g.TEXTURE_BINDING_2D);
    const s = g.createTexture(); g.bindTexture(g.TEXTURE_2D, s); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, L, L); g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer()); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, s, 0); g.bindTexture(g.TEXTURE_2D, dasar);
    g.viewport(0, 0, L, L); g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA); const us = g.getUniformLocation(p, 's'), px = new Uint8Array(4), mpx = L * L / 1e6;
    const putar = n => { const t = performance.now(); for (let i = 0; i < n; i++) { g.uniform1f(us, i * .1); g.drawArrays(g.TRIANGLES, 0, 3); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; };
    putar(1); let n = 1, t0 = performance.now(), a = []; const nafas = () => new Promise(ok => { let s = 0; const k = () => { if (!s) { s = 1; ok(); } }; requestAnimationFrame(k); setTimeout(k, 60); });      // tab yang tersembunyi tidak mendapat bingkai
    while (performance.now() - t0 < 900) { const w = putar(n); if (performance.now() - t0 > 380) a.push(n * mpx / Math.max(w, .05)); if (w < 9) n = Math.min(4096, Math.ceil(n * Math.min(4, 14 / Math.max(w, .4)))); else if (w > 40 && n > 1) n = Math.max(1, Math.round(n * 25 / w)); await nafas(); }
    if (!a.length) a.push(n * mpx / putar(n)); a.sort((p, q) => p - q); g.getExtension('WEBGL_lose_context')?.loseContext();
    return { nilai: a[a.length * .6 | 0], kartu, ada: true, cpu: /swiftshader|llvmpipe|basic render|software/i.test(kartu) };
  }
  // waktu gambar yang diperkirakan (ms) untuk satu pilihan di layar ini
  function perkiraan(n, h = M.hasil) { if (!h || !h.nilai) return null; const p = PILIHAN[n], d = Math.min(devicePixelRatio || 1, p.dpr), px = innerWidth * innerHeight * d * d / 1e6 ; return (TETAP + PER_MPX * px) * p.beban * ACUAN / h.nilai; }
  function saran(h = M.hasil) {
    if (!h || !h.ada || h.cpu) return 'ringan'; let n = 'ringan'; for (const k of NAMA) if (perkiraan(k, h) <= SASARAN) n = k;
    const batas = (navigator.deviceMemory || 8) < 4 ? 'ringan' : kecil ? 'sedang' : 'ultra'; return NAMA[Math.min(NAMA.indexOf(n), NAMA.indexOf(batas))];      // HP cepat panas dan memorinya kecil: paling tinggi Sedang
  }
  const namaKartu = s => s.replace(/^ANGLE \((.*)\)$/, '$1').replace(/^[^,]*,\s*/, '').replace(/\s*(\(0x|Direct3D|OpenGL|Vulkan|Metal|,).*$/i, '').replace(/\((TM|R)\)/gi, '').replace(/^ANGLE Metal Renderer:\s*/i, '').replace(/\s+/g, ' ').trim();

  // suasana ikut dipilih di sini. suasana.js dimuat sesudah berkas ini, jadi nama yang berlaku dibaca dengan cara yang sama
  const SUASANA = { siang: 'Siang', sore: 'Sore', asli: 'Berkabut' };
  function suasanaKini() { let n = null; try { n = new URLSearchParams(location.search).get('suasana') || localStorage.getItem('drone-suasana'); } catch (e) { } return Object.prototype.hasOwnProperty.call(SUASANA, n) ? n : 'siang'; }
  // simpan pilihan suasana; alamat hanya membawanya kalau peramban menolak menyimpan
  function alamatSuasana(u, n) { let simpan = false; try { localStorage.setItem('drone-suasana', n); simpan = localStorage.getItem('drone-suasana') === n; } catch (e) { } if (simpan) u.searchParams.delete('suasana'); else u.searchParams.set('suasana', n); return u; }

  // ---------- layar ----------
  function layar(pesan) {
    const s = document.createElement('style'), e = document.createElement('main'); e.id = 'pilihGrafik';
    s.textContent = `#pilihGrafik{position:fixed;inset:0;z-index:10;background:#fcfcfa;color:#292925;overflow-y:auto;display:grid;padding:24px 16px;font:15px/1.45 Inter,system-ui,sans-serif}
#pilihGrafik[hidden]{display:none}#pilihGrafik form{margin:auto;width:100%;max-width:560px}
#pilihGrafik h1{font-size:26px;line-height:1.2;font-weight:600;margin:0 0 6px}#pilihGrafik .st1{margin:0 0 18px;min-height:44px;color:#5c5c55}#pilihGrafik .st1 b{color:#292925}
#pilihGrafik fieldset{border:0;margin:0;padding:0;display:grid;gap:8px}#pilihGrafik label{position:relative;display:grid;grid-template-columns:20px 1fr auto;gap:2px 12px;align-items:center;align-content:start;padding:12px 14px;border:1.5px solid #dadad3;border-radius:10px;cursor:pointer}
#pilihGrafik label:hover{border-color:#a9a99f}#pilihGrafik label:has(:checked){border-color:#292925;background:#f1f1ec}#pilihGrafik label:has(:focus-visible){outline:3px solid #f2622a;outline-offset:2px}
#pilihGrafik input{margin:0;width:18px;height:18px;accent-color:#292925}#pilihGrafik .j{font-weight:600;font-size:16px}#pilihGrafik .j i{font-style:normal;font-weight:500;font-size:13px;margin-left:8px;padding:2px 8px;border-radius:20px;background:#292925;color:#fcfcfa}
#pilihGrafik .f{font-size:13px;color:#5c5c55;font-variant-numeric:tabular-nums;white-space:nowrap}#pilihGrafik .k{grid-column:2/4;font-size:14px;color:#5c5c55}
#pilihGrafik .rg{display:flex;align-items:center;gap:8px;margin:0 0 16px;padding:0 0 14px;border-bottom:1.5px solid #dadad3;font-size:15px}#pilihGrafik .rg label{display:block;padding:0;border:0;background:none;flex:1;cursor:auto}#pilihGrafik .rg input{width:110px;height:42px;padding:0 12px;border:1.5px solid #dadad3;border-radius:10px;font:16px Inter,system-ui,sans-serif;background:#fff}#pilihGrafik .rg button{height:42px;padding:0 16px;border:1.5px solid #292925;border-radius:10px;font:600 14px Inter,system-ui,sans-serif;color:#292925}#pilihGrafik .psn{margin:0 0 14px;padding:10px 14px;border-radius:10px;background:#fbe9df}
#pilihGrafik .go1{display:block;width:100%;height:50px;margin:16px 0 0;border-radius:10px;background:#292925;color:#fcfcfa;font:600 17px Inter,system-ui,sans-serif}#pilihGrafik .kc a{color:inherit}#pilihGrafik .kc{margin:12px 0 0;font-size:13px;color:#5c5c55}
@media(min-width:600px){#pilihGrafik .st1{min-height:22px}}@media(max-height:560px){#pilihGrafik{padding:12px 16px}#pilihGrafik h1{font-size:21px}#pilihGrafik .st1{min-height:0;margin-bottom:10px}}@media(max-height:560px) and (min-width:600px){#pilihGrafik form{max-width:760px}#pilihGrafik fieldset{grid-template-columns:1fr 1fr}#pilihGrafik .go1{height:44px;margin-top:10px}}`+ (tempat.length ? `
#pilihGrafik h2{font-size:16px;font-weight:600;margin:18px 0 8px}#pilihGrafik h1+fieldset{margin-top:14px}#pilihGrafik h2+.st1{margin:-4px 0 10px}@media(min-width:480px){#pilihGrafik .tmp{grid-template-columns:1fr 1fr}}@media(min-width:600px){#pilihGrafik form{max-width:760px}#pilihGrafik fieldset{grid-template-columns:1fr 1fr}#pilihGrafik label{padding:9px 14px}}
#pilihGrafik .sua{grid-template-columns:repeat(3,1fr)}#pilihGrafik .sua label{grid-template-columns:18px 1fr;gap:0 8px;padding:9px 10px}#pilihGrafik .sua .j{font-size:15px;white-space:nowrap}
#pilihGrafik .go1{position:sticky;bottom:0;box-shadow:0 0 0 8px #fcfcfa,0 24px 0 8px #fcfcfa}` : '');
    e.innerHTML = `<form>${window.Bareng ? '<div class="rg"><label for="kodeRuang">Punya kode teman?</label><input id="kodeRuang" type="text" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="6 angka"><button type="button">Gabung</button></div>' : ''}${tempat.length ? `<h1>Pilih tempat</h1><fieldset class="tmp" aria-label="Tempat">${tempat.map(t => `<label><input type="radio" name="l" value="${t.nama}"${t.nama === Lk.nama ? ' checked' : ''}><span class="j">${t.judul}</span><span></span><span class="k">${t.ket}</span></label>`).join('')}</fieldset><h2>Suasana</h2><fieldset class="sua" aria-label="Suasana">${Object.keys(SUASANA).map(n => `<label><input type="radio" name="s" value="${n}"${n === suasanaKini() ? ' checked' : ''}><span class="j">${SUASANA[n]}</span></label>`).join('')}</fieldset><h2>Grafik</h2>` : '<h1>Pilih grafik</h1>'}<p class="st1" role="status">Mengetes perangkatmu sebentar…</p><fieldset aria-label="Mutu grafik">${NAMA.map(n => `<label><input type="radio" name="g" value="${n}"><span class="j">${PILIHAN[n].judul}</span><span class="f"></span><span class="k">${PILIHAN[n].ket}</span></label>`).join('')}</fieldset><button class="go1" type="submit">Muat simulator</button><p class="kc">Kalau berat, mutu turun sendiri. Pilihan bisa diganti lagi di menu.</p>${Lk&&Lk.semua.kampus?'<p class="kc">Denah Kampus Tel-U: © kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL).</p>':''}</form>`;
    document.head.append(s); document.body.append(e); const f = e.querySelector('form'), st = e.querySelector('.st1'), radio = n => f.querySelector(`[value=${n}]`), lama = ingat(); let disentuh = false; radio(PILIHAN[lama] ? lama : kecil ? 'ringan' : 'sedang').checked = true;
    f.addEventListener('change', k => { if (k.target.name === 'g') disentuh = true; }); f.addEventListener('keydown', k => k.stopPropagation());
    const rg = f.querySelector('.rg'); if (rg) { const i = rg.querySelector('input'), g = () => { if (!Bareng.masukKode(i.value)) { i.focus(); i.select(); } }; rg.querySelector('button').onclick = g; i.addEventListener('keydown', k => { if (k.key === 'Enter') { k.preventDefault(); g(); } }); if (pesan) { Bareng.lupa(); const p = document.createElement('p'); p.className = 'psn'; p.setAttribute('role', 'alert'); p.textContent = pesan; f.prepend(p); } }
    f.addEventListener('submit', k => { k.preventDefault(); ingat(pakai(f.elements.g.value));
      if (tempat.length) { const l = Lk.ingat(Lk.pakai(f.elements.l.value)), w = f.elements.s.value, lama = suasanaKini(); if (l !== Lk.nama || w !== lama) { f.querySelector('.go1').disabled = true; f.querySelector('.go1').textContent = 'Membuka tempat…'; location.replace(alamatSuasana(Lk.alamat(l, M.nama), w)); return; } }          // paket yang sudah dimuat atau cahaya yang sudah dipasang bukan yang dipilih: buka lagi, langsung masuk
      e.remove(); s.remove(); document.getElementById('c')?.focus(); janji(M.nama); });
    const mulai = () => tes().catch(() => ({ nilai: 0, kartu: '', ada: false })).then(h => {
      M.hasil = h; if (!e.isConnected) return; const n = saran(h), kartu = namaKartu(h.kartu); st.textContent = '';
      if (!h.ada) { st.textContent = 'Peramban ini tidak bisa menampilkan grafik 3D (WebGL 2). Coba Chrome atau Edge terbaru.'; return; }
      const b = document.createElement('b'); b.textContent = PILIHAN[n].judul; st.append('Perangkatmu cocok di ', b, h.cpu ? '. Kartu grafisnya tidak terpakai oleh peramban, jadi akan berat.' : kartu ? `. Kartu grafis: ${kartu}.` : '.');
      const i = document.createElement('i'); i.textContent = 'Disarankan'; radio(n).parentElement.querySelector('.j').append(i); if (!disentuh && !PILIHAN[lama]) radio(n).checked = true;
      for (const k of NAMA) { const v = 1000 / perkiraan(k, h); radio(k).parentElement.querySelector('.f').textContent = v >= 57 ? 'sekitar 60 fps' : v < 8 ? 'di bawah 10 fps' : 'sekitar ' + Math.round(v / 5) * 5 + ' fps'; }
      if (/windows/i.test(navigator.userAgent) && /intel|radeon(\(tm\))? graphics/i.test(h.kartu)) e.querySelector('.kc').append(' Kalau laptopmu punya kartu grafis NVIDIA atau AMD terpisah, pilih "Performa tinggi" untuk peramban ini di Setelan Windows, Tampilan, Grafik.');
    });
    requestAnimationFrame(() => setTimeout(mulai, 60));
  }
  // tanda dari pilihan tempat di layar awal dibuang, supaya muat ulang menampilkan layar awal lagi
  if (PILIHAN[alamat] && new URLSearchParams(location.search).has('lanjut')) { const u = new URL(location.href); u.searchParams.delete('grafik'); u.searchParams.delete('lanjut'); history.replaceState(null, '', u); }
  if (PILIHAN[alamat]) janji(pakai(alamat)); else if (/^#(tempat-langsung|opsi-)/.test(location.hash) || window.__test) janji(pakai('tinggi')); else if (window.Bareng && Bareng.ruang) langsungRuang(); else layar();
  // datang lewat tautan teman: tanpa pertanyaan apa pun. Tes singkat dan pencarian ruangan jalan berbarengan
  async function langsungRuang() {
    const e = document.createElement('main'), t = document.createElement('p'); e.id = 'masukRuang'; e.style.cssText = 'position:fixed;inset:0;z-index:10;background:#fcfcfa;color:#292925;display:grid;place-items:center;padding:24px;text-align:center;font:600 18px/1.4 Inter,system-ui,sans-serif'; t.style.margin = 0; t.setAttribute('role', 'status'); t.textContent = 'Menyusul temanmu' + (Lk ? ' ke ' + Lk.p.judul : '') + '…'; e.append(t); document.body.append(e);
    await new Promise(r => setTimeout(r, 40)); const lama = ingat(), [h, r] = await Promise.all([PILIHAN[lama] ? null : tes().catch(() => null), Bareng.sebelumMuat(s => { t.textContent = s; })]); if (r === 'pindah') return; e.remove();
    if (r === 'ok') { document.getElementById('c')?.focus(); janji(pakai(PILIHAN[lama] ? lama : h && h.ada ? saran(h) : 'ringan')); } else layar(r === 'penuh' ? 'Ruangan itu sudah penuh, paling banyak 5 orang.' : 'Ruangan itu belum ada orangnya. Cek kodenya, atau minta temanmu membuka Main bareng dulu.');
  }
  return M;
})();
