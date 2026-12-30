// Layar awal: tes singkat perangkat, saran mutu grafik, lalu pengguna memilih. Pemuatan yang berat baru mulai sesudah itu (main.js menunggu Mutu.siap).
//   Mutu.siap  janji yang selesai saat mutu sudah dipilih.  Mutu.p = setelan terpilih, Mutu.nama = hemat | ringan | sedang | tinggi | ultra
//   Layar dilewati kalau alamat berisi ?grafik=NAMA atau #tempat-langsung (alat tes), atau dunia lama #opsi-.
// Semua dihitung di perangkat pengguna, tidak ada yang dikirim ke mana pun.
window.Mutu = (() => {
  // anak = batas atas di tangga kelancaran tempat.js. beban = kerja gambar dibanding Tinggi. dpr = rapat piksel layar paling tinggi yang dipakai. tanah, bayang, dekat (titik petak bayangan tajam, 0 = mati), jauh = dipakai sekali saat memuat
  // hp = penghematan untuk HP (angka di layar lebih jarang, tekstur lebih kecil). hemat = shader pendek dari hemat.js; berpindah ke atau dari tingkat ini harus memuat ulang
  const PILIHAN = {
      hemat: {
        judul: 'Super ringan',
        ket: 'Untuk HP yang tersendat di Ringan. Gambar sederhana, gerak lebih lancar.',
        anak: 0,
        beban: 0.12,
        dpr: 1,
        tanah: 0.4,
        bayang: 2048,
        dekat: 0,
        jauh: 0.45,
        hp: 1,
        hemat: 1,
      },
      ringan: {
        judul: 'Ringan',
        ket: 'Untuk HP dan laptop lama. Rumput jarang, gambar lebih kasar.',
        anak: 7,
        beban: 0.55,
        dpr: 1,
        tanah: 0.6,
        bayang: 2048,
        dekat: 0,
        jauh: 0.7,
        hp: 1,
      },
      sedang: {
        judul: 'Sedang',
        ket: 'Seimbang. Sedikit kurang tajam, efeknya tetap lengkap.',
        anak: 4,
        beban: 0.78,
        dpr: 1.25,
        tanah: 1,
        bayang: 4096,
        dekat: 1024,
        jauh: 0.85,
      },
      tinggi: {
        judul: 'Tinggi',
        ket: 'Semua efek nyala: rumput rapat, awan, cahaya lensa.',
        anak: 2,
        beban: 1,
        dpr: 1.5,
        tanah: 1,
        bayang: 4096,
        dekat: 2048,
        jauh: 1,
      },
      ultra: {
        judul: 'Ultra',
        ket: 'Untuk kartu grafis kencang. Detail lebih jauh dan tepi lebih halus.',
        anak: 0,
        beban: 2.1,
        dpr: 2,
        tanah: 1,
        bayang: 8192,
        dekat: 3072,
        jauh: 1.5,
      },
    },
    NAMA = Object.keys(PILIHAN),
    KUNCI = 'drone-grafik';
  // Patokan dari laptop acuan (Radeon 680M): nilai tes ACUAN, dan waktu gambar Tinggi = TETAP + PER_MPX x juta piksel (ms)
  const ACUAN = 0.71,
    TETAP = 4.2,
    PER_MPX = 4.4,
    SASARAN = 15;
  const Lk = window.Lokasi,
    tempat = Lk && Lk.daftar.length > 1 ? Lk.daftar : []; // pilihan tempat baru muncul kalau ada lebih dari satu
  const ingat = n => {
    try {
      if (n) localStorage.setItem(KUNCI, n);
      else return localStorage.getItem(KUNCI);
    } catch (e) {}
    return null;
  };
  const alamat = new URLSearchParams(location.search).get('grafik'),
    kecil = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900;
  let janji,
    M = {
      nama: 'tinggi',
      p: PILIHAN.tinggi,
      pilihan: PILIHAN,
      hasil: null,
      ingat,
      siap: new Promise(ok => {
        janji = ok;
      }),
      tes,
      perkiraan,
      saran,
      pakai,
    };
  function pakai(n) {
    if (!PILIHAN[n]) n = 'tinggi';
    M.nama = n;
    M.p = PILIHAN[n];
    return n;
  }

  // ---------- tes singkat ----------
  // Satu gambar penuh berisi kerja yang mirip simulator (ambil tekstur berantai dan hitungan), diulang sampai kartu grafis bangun, lalu diambil waktu tengahnya. nilai = juta piksel per ms
  async function tes() {
    const c = document.createElement('canvas'),
      L = 768;
    c.width = c.height = 8;
    const g = c.getContext('webgl2', { powerPreference: 'high-performance', antialias: false });
    if (!g) return { nilai: 0, kartu: '', ada: false };
    const x = g.getExtension('WEBGL_debug_renderer_info'),
      kartu = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || '');
    const sh = (t, s) => {
        const o = g.createShader(t);
        g.shaderSource(o, s);
        g.compileShader(o);
        return o;
      },
      p = g.createProgram();
    g.attachShader(
      p,
      sh(
        g.VERTEX_SHADER,
        '#version 300 es\nvoid main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(q*2.-1.,0.,1.);}',
      ),
    );
    g.attachShader(
      p,
      sh(
        g.FRAGMENT_SHADER,
        '#version 300 es\nprecision highp float;uniform sampler2D t;uniform float s;out vec4 o;void main(){vec2 u=gl_FragCoord.xy/256.;vec3 c=vec3(s);for(int i=0;i<16;i++){vec4 a=texture(t,u+c.xy*.03);c=c*.7+a.rgb*.4+sin(c.yzx*3.1+float(i))*.05;u=u*1.07+.013;c+=pow(max(a.gbr,0.),vec3(1.7))*.02;}o=vec4(fract(c),.1);}',
      ),
    );
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return { nilai: 0, kartu, ada: false };
    g.useProgram(p);
    const d = new Uint8Array(512 * 512 * 4);
    let r = 7;
    for (let i = 0; i < d.length; i++) d[i] = (r = (r * 16807) % 2147483647) & 255;
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 512, 512, 0, g.RGBA, g.UNSIGNED_BYTE, d);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    const dasar = g.getParameter(g.TEXTURE_BINDING_2D);
    const s = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, s);
    g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, L, L);
    g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer());
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, s, 0);
    g.bindTexture(g.TEXTURE_2D, dasar);
    g.viewport(0, 0, L, L);
    g.enable(g.BLEND);
    g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    const us = g.getUniformLocation(p, 's'),
      px = new Uint8Array(4),
      mpx = (L * L) / 1e6;
    const putar = n => {
      const t = performance.now();
      for (let i = 0; i < n; i++) {
        g.uniform1f(us, i * 0.1);
        g.drawArrays(g.TRIANGLES, 0, 3);
      }
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
      return performance.now() - t;
    };
    putar(1);
    let n = 1,
      t0 = performance.now(),
      a = [];
    const nafas = () =>
      new Promise(ok => {
        let s = 0;
        const k = () => {
          if (!s) {
            s = 1;
            ok();
          }
        };
        requestAnimationFrame(k);
        setTimeout(k, 60);
      }); // tab yang tersembunyi tidak mendapat bingkai
    while (performance.now() - t0 < 900) {
      const w = putar(n);
      if (performance.now() - t0 > 380) a.push((n * mpx) / Math.max(w, 0.05));
      if (w < 9) n = Math.min(4096, Math.ceil(n * Math.min(4, 14 / Math.max(w, 0.4))));
      else if (w > 40 && n > 1) n = Math.max(1, Math.round((n * 25) / w));
      await nafas();
    }
    if (!a.length) a.push((n * mpx) / putar(n));
    a.sort((p, q) => p - q);
    g.getExtension('WEBGL_lose_context')?.loseContext();
    return {
      nilai: a[(a.length * 0.6) | 0],
      kartu,
      ada: true,
      cpu: /swiftshader|llvmpipe|basic render|software/i.test(kartu),
    };
  }
  // waktu gambar yang diperkirakan (ms) untuk satu pilihan di layar ini
  function perkiraan(n, h = M.hasil) {
    if (!h || !h.nilai) return null;
    const p = PILIHAN[n],
      d = Math.min(devicePixelRatio || 1, p.dpr),
      px = (innerWidth * innerHeight * d * d) / 1e6;
    return ((TETAP + PER_MPX * px) * p.beban * ACUAN) / h.nilai;
  }
  function saran(h = M.hasil) {
    if (!h || !h.ada || h.cpu) return 'hemat';
    let n = 'hemat';
    for (const k of NAMA) if (perkiraan(k, h) <= SASARAN) n = k;
    const batas = (navigator.deviceMemory || 8) < 4 ? 'ringan' : kecil ? 'sedang' : 'ultra';
    return NAMA[Math.min(NAMA.indexOf(n), NAMA.indexOf(batas))]; // HP cepat panas dan memorinya kecil: paling tinggi Sedang
  }
  const namaKartu = s =>
    s
      .replace(/^ANGLE \((.*)\)$/, '$1')
      .replace(/^[^,]*,\s*/, '')
      .replace(/\s*(\(0x|Direct3D|OpenGL|Vulkan|Metal|,).*$/i, '')
      .replace(/\((TM|R)\)/gi, '')
      .replace(/^ANGLE Metal Renderer:\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();

  // suasana ikut dipilih di sini. suasana.js dimuat sesudah berkas ini, jadi nama yang berlaku dibaca dengan cara yang sama
  const SUASANA = { siang: 'Siang', sore: 'Sore', asli: 'Berkabut' };
  function suasanaKini() {
    let n = null;
    try {
      n = new URLSearchParams(location.search).get('suasana') || localStorage.getItem('drone-suasana');
    } catch (e) {}
    return Object.prototype.hasOwnProperty.call(SUASANA, n) ? n : 'siang';
  }
  // simpan pilihan suasana; alamat hanya membawanya kalau peramban menolak menyimpan
  function alamatSuasana(u, n) {
    let simpan = false;
    try {
      localStorage.setItem('drone-suasana', n);
      simpan = localStorage.getItem('drone-suasana') === n;
    } catch (e) {}
    if (simpan) u.searchParams.delete('suasana');
    else u.searchParams.set('suasana', n);
    return u;
  }

  // ---------- layar ----------
  function layar(pesan) {
    const s = document.createElement('style'),
      e = document.createElement('main');
    e.id = 'pilihGrafik';
    s.textContent = `#pilihGrafik{position:fixed;inset:0;z-index:10;background:#1c1d1b;color:#fff;font:15px/1.45 Inter,system-ui,sans-serif;overflow:hidden}#pilihGrafik *{box-sizing:border-box}#pilihGrafik form{height:100%;display:flex;flex-direction:column;justify-content:space-between}
#pilihGrafik .latar{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%}#pilihGrafik .teduh{position:absolute;inset:0;background:linear-gradient(#10130fa0,#10130f00 26%,#10130f00 42%,#10130fd8 78%)}
#pilihGrafik header,#pilihGrafik .bawah{position:relative;width:100%;max-width:860px;margin:0 auto;padding:28px 24px 0}#pilihGrafik h1{font:800 clamp(30px,5vw,46px)/1.05 Nunito,system-ui,sans-serif;margin:0;letter-spacing:-.01em}#pilihGrafik header p{margin:8px 0 0;font-size:17px}
#pilihGrafik .bawah{padding:0 24px max(24px,env(safe-area-inset-bottom));display:grid;gap:14px}#pilihGrafik .nm b{display:block;font:800 24px/1.2 Nunito,system-ui,sans-serif}#pilihGrafik .nm span{font-size:15px}
#pilihGrafik fieldset{border:0;margin:0;padding:0}#pilihGrafik .tmp{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}#pilihGrafik .tmp label{position:relative;display:block;cursor:pointer;border-radius:10px;overflow:hidden;border:3px solid #ffffff50;aspect-ratio:8/5}#pilihGrafik .tmp label:has(:checked){border-color:#fff}#pilihGrafik label:has(:focus-visible){outline:3px solid #f2622a;outline-offset:2px}
#pilihGrafik .tmp img{display:block;width:100%;height:100%;object-fit:cover}#pilihGrafik .tmp .j{position:absolute;left:0;right:0;bottom:0;padding:3px 8px 4px;background:#10130fb0;font-size:13px;font-weight:600;line-height:1.25}#pilihGrafik .tmp input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0}
#pilihGrafik button{font:700 16px Nunito,system-ui,sans-serif;border:0;border-radius:12px;cursor:pointer}#pilihGrafik .aksi{display:grid;grid-template-columns:1.6fr auto auto auto;gap:10px}#pilihGrafik .aksi button{height:56px;padding:0 20px}#pilihGrafik .go1{background:#d94f1a;color:#fff;font-size:21px!important;font-weight:800!important}#pilihGrafik .go1:hover{background:#c74513}#pilihGrafik .aksi .dua1{background:#10130f90;color:#fff;border:1.5px solid #ffffffa0}
#pilihGrafik .lembar{position:absolute;inset:0;z-index:2;display:grid;place-items:center;padding:16px;background:#10130f90;overflow-y:auto}#pilihGrafik .lembar[hidden]{display:none}#pilihGrafik .kotak{width:100%;max-width:440px;padding:22px;border-radius:16px;background:#fcfcfa;color:#292925;display:grid;gap:12px}#pilihGrafik h2{font:800 22px/1.2 Nunito,system-ui,sans-serif;margin:0}#pilihGrafik .kotak h3{font:600 15px Inter,system-ui,sans-serif;margin:4px 0 -4px}#pilihGrafik .kotak p{margin:0;color:#5c5c55}
#pilihGrafik .ruas{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:3px;padding:3px;border-radius:10px;background:#ecece6}#pilihGrafik .ruas label{position:relative;display:grid;place-items:center;height:40px;border-radius:8px;font-weight:600;font-size:14px;color:#5c5c55;cursor:pointer}#pilihGrafik .ruas input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}#pilihGrafik .ruas label:has(:checked){background:#292925;color:#fff}
#pilihGrafik .kotak button{height:48px;background:#292925;color:#fff}#pilihGrafik .kotak button.garis{background:none;color:#292925;border:1.5px solid #dadad3}#pilihGrafik .kotak .oren{background:#d94f1a}#pilihGrafik .rg{display:grid;grid-template-columns:1fr auto;gap:8px}#pilihGrafik .rg input{height:48px;padding:0 14px;min-width:0;border:1.5px solid #a9a99f;border-radius:12px;font:600 18px Inter,system-ui,sans-serif;background:#fff;color:#292925}#pilihGrafik .rg button{padding:0 20px}#pilihGrafik .psn{position:relative;z-index:1;margin:0;padding:12px 24px;background:#fbe9df;color:#292925;text-align:center}#pilihGrafik .kc{font-size:12.5px}#pilihGrafik .kc a{color:inherit}
@media(max-width:640px){#pilihGrafik header,#pilihGrafik .bawah{padding-left:16px;padding-right:16px}#pilihGrafik .tmp{display:flex;overflow-x:auto;scroll-snap-type:x proximity;margin:0 -16px;padding:2px 16px;scrollbar-width:none}#pilihGrafik .tmp label{flex:0 0 132px;scroll-snap-align:center}#pilihGrafik .aksi{grid-template-columns:repeat(3,auto);gap:8px}#pilihGrafik .go1{grid-column:1/-1}#pilihGrafik .aksi .dua1{height:48px;padding:0 4px;font-size:14.5px}}
@media(max-height:480px){#pilihGrafik header{padding-top:14px}#pilihGrafik h1{font-size:26px}#pilihGrafik header p{display:none}#pilihGrafik .bawah{gap:8px;padding-bottom:12px}#pilihGrafik .nm span{display:none}#pilihGrafik .nm b{font-size:19px}#pilihGrafik .tmp label{aspect-ratio:auto;height:62px}#pilihGrafik .aksi button{height:46px}}`;
    const sampul = (n, k = '') => `aset/lokasi/${n}/sampul${k}.webp`,
      ruas = (nm, L, on, l) =>
        `<fieldset class="ruas" aria-label="${l}">${L.map(([v, t]) => `<label><input type="radio" name="${nm}" value="${v}"${v === on ? ' checked' : ''}><span class="j">${t}</span></label>`).join('')}</fieldset>`;
    e.innerHTML = `<form><img class="latar" alt="" src="${Lk ? sampul(Lk.nama) : ''}"><div class="teduh"></div><header><h1>Simulator Drone</h1><p>Terbangkan drone di tempat yang benar-benar ada.</p></header>
<div class="bawah"><div class="nm" aria-live="polite"><b></b><span></span></div>${tempat.length ? `<fieldset class="tmp" aria-label="Pilih tempat">${tempat.map(t => `<label title="${t.judul}"><input type="radio" name="l" value="${t.nama}" aria-label="${t.judul}"${t.nama === Lk.nama ? ' checked' : ''}><img alt="" src="${sampul(t.nama, '-k')}"><span class="j">${t.judul}</span></label>`).join('')}</fieldset>` : ''}<div class="aksi"><button class="go1" type="submit">Terbang</button>${window.Bareng ? '<button type="button" class="dua1" data-buka="onl">Main online</button><button type="button" class="dua1" data-buka="brg">Bareng teman</button>' : ''}<button type="button" class="dua1" data-buka="set">Pengaturan</button></div></div>
<div class="lembar" data-l="set" role="dialog" aria-label="Pengaturan" hidden><div class="kotak"><h2>Pengaturan</h2><h3>Suasana</h3>${ruas('s', Object.entries(SUASANA), suasanaKini(), 'Suasana')}<h3>Kualitas gambar</h3>${ruas(
      'g',
      NAMA.map(n => [n, PILIHAN[n].judul]),
      '',
      'Kualitas gambar',
    )}<p class="st1" role="status">Mengetes perangkatmu sebentar…</p><button type="button" data-tutup>Selesai</button>${Lk && Lk.semua.kampus ? '<p class="kc">Denah Kampus Tel-U: © kontributor <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> (ODbL).</p>' : ''}</div></div>
${window.Bareng ? '<div class="lembar" data-l="onl" role="dialog" aria-label="Main online" hidden><div class="kotak"><h2>Main online</h2><p>Terbang bareng siapa saja yang sedang online, tanpa kode. Kamu langsung ikut ke tempat mereka.</p><p>Perangkat kalian tersambung langsung, jadi alamat IP-mu bisa terlihat oleh pemain lain. Namamu diganti nama acak dan tidak ada chat.</p><button type="button" class="oren" data-online>Cari pemain</button><button type="button" class="garis" data-tutup>Kembali</button></div></div><div class="lembar" data-l="brg" role="dialog" aria-label="Main bareng teman" hidden><div class="kotak"><h2>Main bareng teman</h2><p>Terbang, balapan, atau tembak-tembakan di tempat yang sama. Sampai 5 orang.</p><button type="button" class="oren" data-ruang>Buat ruangan baru</button><h3><label for="kodeRuang">Sudah punya kode dari teman?</label></h3><div class="rg"><input id="kodeRuang" type="text" inputmode="numeric" maxlength="7" autocomplete="off" placeholder="6 angka"><button type="button">Gabung</button></div><button type="button" class="garis" data-tutup>Kembali</button></div></div>' : ''}</form>`;
    s.textContent += '.ruas .j{text-align:center;line-height:1.15}';
    document.head.append(s);
    document.body.append(e);
    const f = e.querySelector('form'),
      st = e.querySelector('.st1'),
      radio = n => f.querySelector(`[value=${n}]`),
      lama = ingat();
    let disentuh = false;
    // tempat yang dipilih langsung memenuhi layar
    const nmT = () => {
      const t =
        tempat.find(q => q.nama === (f.elements.l && f.elements.l.value)) ||
        (Lk && { judul: Lk.p.judul, ket: Lk.p.ket, nama: Lk.nama });
      if (!t) return;
      f.querySelector('.nm b').textContent = t.judul;
      f.querySelector('.nm span').textContent = t.ket;
      const g = f.querySelector('.latar'),
        u = sampul(t.nama);
      if (!g.src.endsWith(u)) g.src = u;
      const k = f.querySelector('.tmp :checked');
      if (k) k.parentElement.scrollIntoView({ block: 'nearest', inline: 'center' });
    };
    nmT();
    const lembar = n => {
      for (const l of f.querySelectorAll('.lembar')) l.hidden = l.dataset.l !== n;
      if (n) f.querySelector(`[data-l=${n}] button,[data-l=${n}] input`).focus();
    };
    f.addEventListener('click', k => {
      const b = k.target.closest('[data-buka]');
      if (b) lembar(b.dataset.buka);
      else if (k.target.closest('[data-tutup]') || k.target.classList.contains('lembar')) lembar('');
      else if (k.target.closest('[data-online]')) {
        k.target.closest('[data-online]').disabled = true;
        ingat(pakai(f.elements.g.value));
        Bareng.keOnline(
          alamatSuasana(
            Lk.alamat(Lk.ingat(Lk.pakai(f.elements.l ? f.elements.l.value : Lk.nama))),
            f.elements.s.value,
          ),
        );
      } else if (k.target.closest('[data-ruang]')) {
        try {
          sessionStorage.setItem('drone-buka-bareng', '1');
        } catch (e) {}
        f.requestSubmit(f.querySelector('.go1'));
      }
    });
    e.addEventListener('keydown', k => {
      if (k.key === 'Escape') lembar('');
    });
    radio(PILIHAN[lama] ? lama : kecil ? 'ringan' : 'sedang').checked = true;
    f.addEventListener('change', k => {
      if (k.target.name === 'g') disentuh = true;
      if (k.target.name === 'l') nmT();
    });
    f.addEventListener('keydown', k => k.stopPropagation());
    const rg = f.querySelector('.rg');
    if (rg) {
      const i = rg.querySelector('input'),
        g = () => {
          if (!Bareng.masukKode(i.value)) {
            i.focus();
            i.select();
          }
        };
      rg.querySelector('button').onclick = g;
      i.addEventListener('keydown', k => {
        if (k.key === 'Enter') {
          k.preventDefault();
          g();
        }
      });
      if (pesan) {
        Bareng.lupa();
        const p = document.createElement('p');
        p.className = 'psn';
        p.setAttribute('role', 'alert');
        p.textContent = pesan;
        f.prepend(p);
      }
    }
    f.addEventListener('submit', k => {
      k.preventDefault();
      ingat(pakai(f.elements.g.value));
      if (tempat.length) {
        const l = Lk.ingat(Lk.pakai(f.elements.l.value)),
          w = f.elements.s.value,
          lama = suasanaKini();
        if (l !== Lk.nama || w !== lama) {
          f.querySelector('.go1').disabled = true;
          f.querySelector('.go1').textContent = 'Membuka tempat…';
          location.replace(alamatSuasana(Lk.alamat(l, M.nama), w));
          return;
        }
      } // paket yang sudah dimuat atau cahaya yang sudah dipasang bukan yang dipilih: buka lagi, langsung masuk
      e.remove();
      s.remove();
      document.getElementById('c')?.focus();
      janji(M.nama);
    });
    if (window.Bareng && Bareng.mintaIzin) lembar('onl');
    const mulai = () =>
      tes()
        .catch(() => ({ nilai: 0, kartu: '', ada: false }))
        .then(h => {
          M.hasil = h;
          if (!e.isConnected) return;
          const n = saran(h),
            kartu = namaKartu(h.kartu);
          st.textContent = '';
          if (!h.ada) {
            st.textContent =
              'Peramban ini tidak bisa menampilkan grafik 3D (WebGL 2). Coba Chrome atau Edge terbaru.';
            st.classList.add('psn');
            f.prepend(st);
            return;
          }
          const b = document.createElement('b');
          b.textContent = PILIHAN[n].judul;
          st.append(
            'Perangkatmu cocok di ',
            b,
            h.cpu
              ? '. Kartu grafisnya tidak terpakai oleh peramban, jadi akan berat.'
              : '. Kalau berat, turun sendiri.',
          );
          if (!disentuh && !PILIHAN[lama]) radio(n).checked = true;
        });
    requestAnimationFrame(() => setTimeout(mulai, 60));
  }
  // tanda dari pilihan tempat di layar awal dibuang, supaya muat ulang menampilkan layar awal lagi
  if (PILIHAN[alamat] && new URLSearchParams(location.search).has('lanjut')) {
    const u = new URL(location.href);
    u.searchParams.delete('grafik');
    u.searchParams.delete('lanjut');
    history.replaceState(null, '', u);
  }
  if (PILIHAN[alamat]) janji(pakai(alamat));
  else if (/^#(tempat-langsung|opsi-)/.test(location.hash) || window.__test) janji(pakai('tinggi'));
  else if (window.Bareng && Bareng.ruang) langsungRuang();
  else layar();
  // datang lewat tautan teman: tanpa pertanyaan apa pun. Tes singkat dan pencarian ruangan jalan berbarengan
  async function langsungRuang() {
    const e = document.createElement('main'),
      t = document.createElement('p');
    e.id = 'masukRuang';
    e.style.cssText =
      'position:fixed;inset:0;z-index:10;background:linear-gradient(#10130f80,#10130f80),url(aset/lokasi/' +
      (Lk ? Lk.nama : 'lembah-kereta') +
      '/sampul.webp) center/cover #1c1d1b;color:#fff;display:grid;place-items:center;padding:24px;text-align:center;font:800 24px/1.3 Nunito,system-ui,sans-serif';
    t.style.margin = 0;
    t.setAttribute('role', 'status');
    t.textContent = Bareng.online
      ? 'Mencari pemain lain…'
      : 'Menyusul temanmu' + (Lk ? ' ke ' + Lk.p.judul : '') + '…';
    e.append(t);
    document.body.append(e);
    await new Promise(r => setTimeout(r, 40));
    const lama = ingat(),
      [h, r] = await Promise.all([
        PILIHAN[lama] ? null : tes().catch(() => null),
        Bareng.sebelumMuat(s => {
          t.textContent = s;
        }),
      ]);
    if (r === 'pindah') return;
    e.remove();
    if (r === 'ok') {
      document.getElementById('c')?.focus();
      janji(pakai(PILIHAN[lama] ? lama : h && h.ada ? saran(h) : 'ringan'));
    } else
      layar(
        r === 'penuh'
          ? 'Ruangan itu sudah penuh dan belum ada yang jadi server.'
          : Bareng.pesanJaringan() ||
              'Ruangan itu belum ada orangnya. Cek kodenya, atau minta temanmu membuka Main bareng dulu.',
      );
  }
  return M;
})();
