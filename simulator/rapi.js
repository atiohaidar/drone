// Merapikan HUD dan menu. Dipasang tempat.js paling akhir, sesudah semua modul menaruh tombolnya: Rapi.pasang({ D, K, misi(), balap(), bot(), suara() }) -> { perbarui() }
// Aturannya: di layar hanya yang dibutuhkan sekarang; semua pilihan ada di menu, dibagi empat tab. Baris pilihan tetap milik modulnya, di sini hanya dipindah.
(() => {
  const GAYA = `
.tempat .h2 .bar{gap:14px;padding:0 10px 0 16px}.tempat .h2 .bar .sembunyi,.tempat .h2 .bar [data-balap],.tempat .h2 .bar [data-bareng]:not(.ramai),.tempat .h2 .bar #bot-tonton:not(.ya){display:none!important}
.tempat .h2 .bar button{padding:0 9px}.tempat .h2 .bar [data-a=menu]{background:#fff;color:#191a18;height:28px;border-radius:7px;padding:0 13px}.tempat .h2 .bar [data-bareng]::before{content:'';display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%;background:#7fd07a}
body:not(.m-gerbang) .h2 .bar>[data-v=t],body:not(.m-gerbang) .h2 .bar>.barTugas{display:none!important}
.tempat .h2 .tele{display:flex;gap:26px;align-items:baseline;white-space:nowrap}.tempat .h2 .tele small:first-child{margin:0 3px 0 0;opacity:.9}.tempat .h2 .tele b{font-size:22px}.tempat .h2 .tele .off{display:none}
body:not(.touch) #roda{display:none}
/* bimbingan menit pertama: satu kalimat, satu kendali yang menyala */
#latihan{position:absolute;left:50%;bottom:74px;transform:translateX(-50%);display:flex;gap:14px;align-items:center;padding:12px 12px 12px 20px;border-radius:14px;background:#191a18e0;color:#fff;font:600 18px/1.35 Inter,system-ui,sans-serif;width:max-content;max-width:calc(100vw - 32px);pointer-events:auto}#latihan[hidden]{display:none}#latihan button{height:36px;padding:0 12px;font:600 13px Inter,system-ui,sans-serif;color:#d0d0c8;flex:none}#latihan .kk kbd{min-width:28px;height:28px;font-size:15px;line-height:26px}
.touch #latihan{bottom:auto;top:160px}@media(max-width:480px){.touch #latihan{font-size:16px;padding-left:16px;gap:8px;width:calc(100vw - 32px);justify-content:space-between}}@media(max-height:480px){#latihan{font-size:16px;bottom:56px}.touch #latihan{top:48px;max-width:calc(100vw - 420px)}}
.st.tunjuk{border-color:#ff8a4d;box-shadow:0 0 0 4px #f2622a;animation:tunjuk 1.2s ease-in-out infinite}@keyframes tunjuk{50%{box-shadow:0 0 0 11px #f2622a66}}@media(prefers-reduced-motion:reduce){.st.tunjuk{animation:none}}
.tempat .h2 .tele{padding:3px 10px;border-radius:8px;background:#191a1880}
#rana::after{content:'Foto';font:700 11.5px Inter,system-ui,sans-serif;color:#191a18}.tempur #rana::after{content:none}#roda::before,#roda::after{position:absolute;left:-6px;right:-6px;text-align:center;color:#fff;font:600 11px/118px Inter,system-ui,sans-serif;pointer-events:none}#roda::before{content:'▲\\A▼';white-space:pre;top:-47px}#roda::after{content:'kamera';top:calc(100% + 4px);line-height:14px;text-shadow:0 1px 3px #000b}@media(max-height:480px){#roda::before{line-height:98px;top:-37px}}.h2 .bar #kecepatan::before{content:'Laju';align-self:center;margin-right:8px;font:500 13px Inter,system-ui,sans-serif;opacity:.8}.touch.latihan.latihFoto #rana{display:block!important;box-shadow:0 0 0 5px #f2622a;animation:tunjuk 1.2s ease-in-out infinite}
.latihan #roda{visibility:hidden}.latihan #pesan,.latihan #rana,.latihan #landas:not(.siap),.diDarat .h2 .tele{display:none!important}
/* di darat hanya ada satu hal yang perlu dilakukan */
#ui #aksi #landas.siap{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);height:58px;padding:0 30px;border-radius:14px;background:#d94f1a;color:#fff;font:800 21px Nunito,system-ui,sans-serif}body:not(.touch) #landas.siap::after{content:'T';display:inline-block;margin-left:12px;width:28px;border:1.5px solid #fff;border-radius:6px;font:600 15px/25px Inter,system-ui,sans-serif;vertical-align:2px}.balapan #landas.siap,.menonton #landas.siap{display:none}
.touch #ui #aksi #landas.siap{bottom:62px}@media(max-width:480px){.touch #ui #aksi #landas.siap{bottom:178px}}
.kk{display:inline-flex;gap:3px;margin-right:6px;vertical-align:middle}.kk kbd{min-width:22px;height:22px;padding:0 5px;box-sizing:border-box;border-radius:5px;font:600 12px/20px Inter,system-ui,sans-serif;text-align:center;border:1px solid currentColor}
.tempat #menu{background:#191a1870}.tempat #menu .p{inset:50% auto auto 50%;transform:translate(-50%,-50%);width:min(620px,calc(100vw - 24px));height:min(630px,calc(100% - 24px));padding:20px 22px 18px;border-radius:14px;background:#fcfcfa;box-shadow:0 8px 30px #0005;overflow:hidden;display:flex;flex-direction:column;gap:14px}
.tempat #menu h1{font-size:clamp(20px,4vh,26px);margin:0;flex:none}#menu .tab{display:flex;flex:none;gap:4px;padding:3px;border-radius:10px;background:#ecece6}#menu .tab button{flex:1;height:36px;border-radius:7px;font:600 14px Inter,system-ui,sans-serif;color:#5c5c55;white-space:nowrap;padding:0 4px}#menu .tab button[aria-selected=true]{background:#fcfcfa;color:var(--ink);box-shadow:0 1px 3px #0003}
#menu .isi{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain}#menu .isi>div{display:grid;gap:14px;align-content:start}#menu .isi>div[hidden]{display:none}#menu .isi .suasana,#menu .isi .ket,#menu .isi .daf,#menu .isi .dua{margin:0}
#menu .isi .suasana{display:grid;grid-template-columns:1fr;gap:6px;font-size:14px}#menu .isi .suasana>span:first-child{font-weight:600}#menu .isi .mutu{font-weight:600}#menu .isi .suasana small{font-weight:400}#menu .isi .pilih{flex:none}#menu .isi .tmpt{display:grid;grid-template-columns:1fr 1fr 1fr}#menu .isi .ket{font-size:13px}
#menu .kartu{display:grid;grid-template-columns:repeat(6,1fr);gap:9px}#menu .kartu button{grid-column:span 2}#menu .kartu .foto{grid-column:span 2;padding:0!important;overflow:hidden;align-content:start;gap:0}#menu .kartu .foto img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover}#menu .kartu .foto b{padding:9px 12px 0}#menu .kartu .foto span{padding:1px 12px 11px}#menu .tmpt button img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:7px;margin-bottom:5px}#menu .isi .tmpt{gap:8px;padding:0;border:0;background:none}#menu .isi .tmpt button{display:block;height:auto!important;padding:5px 5px 8px!important;border:1.5px solid #d9d9d2;border-radius:11px;background:none!important;color:var(--ink)!important}#menu .isi .tmpt button[aria-pressed=true]{border-color:var(--gate);box-shadow:inset 0 0 0 1px var(--gate)}#menu .kartu button{display:grid;gap:2px;align-content:center;text-align:left;min-height:66px;padding:9px 13px;border:1.5px solid #d9d9d2;border-radius:11px;font:600 16px Inter,system-ui,sans-serif;color:var(--ink)}#menu .kartu span{font:400 13px/1.3 Inter,system-ui,sans-serif;color:#5c5c55}#menu .kartu button[aria-pressed=true]{border-color:var(--gate);box-shadow:inset 0 0 0 1px var(--gate)}@media(hover:hover){#menu .kartu button:hover{border-color:#8d8d84}}
#menu .isi .mutu,#menu .isi .daf,#menu .isi .ctl{order:0}#menu .isi .pil{display:none}.balapan #menu .kartu,.balapan #menu .daf{display:none}body:not(.balapan) #menu .dua{display:none}.balapan #menu .barengT,.balapan #menu .kaki .go{display:none}.balapan #menu .balapT{flex-direction:column}.balapan #menu .balapT button{flex:none;height:48px}
#menu .kaki{flex:none;display:flex;gap:8px}#menu .kaki .lanjut,#menu .kaki .go{position:static;box-shadow:none;margin:0;height:46px;font-size:15px;border-radius:10px}#menu .kaki .lanjut{flex:1.7}#menu .kaki .go{flex:1}
#menu .isi .ctl{margin:0;padding:0;display:grid;gap:14px;justify-items:start}#menu .ctl p{margin:0}#menu .ctl .tk{display:grid;grid-template-columns:auto 1fr;gap:8px 14px;align-items:center;margin:0;width:100%}#menu .ctl h2{font:600 14px Inter,system-ui,sans-serif;margin:0;color:var(--ink)}#menu .ctl .tk dt,#menu .ctl .tk dd{margin:0}
@media(max-height:480px){.tempat #menu .p{padding:12px 16px;gap:9px;width:min(700px,calc(100vw - 24px))}#menu .kartu .foto img{aspect-ratio:16/6}#menu .kartu button{min-height:54px;padding:6px 11px;font-size:15px}#menu .kaki .lanjut,#menu .kaki .go{height:40px}#menu .tab button{height:32px}#menu .isi .tmpt{grid-template-columns:repeat(5,1fr)}}
@media(max-width:480px){.tempat #menu .p{height:min(700px,calc(100% - 24px))}.touch .h2 .tele{bottom:172px}#menu .tab button{flex:1 1 auto;font-size:13.5px}.tempat #menu .p{padding:16px 14px 14px}#menu .kartu button{padding:9px 11px;font-size:15px;grid-column:span 3}#menu .kartu .foto{grid-column:span 3}#menu .kartu .foto:first-child{grid-column:span 6}#menu .kartu .foto:first-child img{aspect-ratio:16/5}#menu .kartu .foto:not(:first-child) img{aspect-ratio:16/8}#menu .isi .tmpt{grid-template-columns:1fr 1fr}.tempat .h2 .bar>.sp~.sp{display:block}.tempat .h2 .bar{gap:6px;padding:0 8px}.tempat .h2 .bar>span:has(.bat){display:inline!important}.balapan .h2 .bar>span:has(.bat){display:none!important}body:not(.balapan) .h2 .bar>b.st1:not(:empty){display:none!important}.touch .h2 .tele{justify-content:space-around}.tempat .h2 .tele b{font-size:18px}.tempat .h2 .bar [data-bareng].ramai{display:block}}
.h2 .bar #kecepatan button{width:auto;padding:0 10px}@media(max-width:820px){.h2 .bar:has(.ramai) #kecepatan::before{display:none}.h2 .bar #kecepatan button{flex:none}}
@media(max-width:700px){.h2 .bar #kecepatan button:not([aria-pressed=true]){display:none}}`;
  window.Rapi = {
    pasang(o) {
      const { D, K } = o,
        $ = id => document.getElementById(id),
        buat = (t, a = {}, ...isi) => {
          const e = document.createElement(t);
          for (const k in a) k in e && k !== 'style' ? (e[k] = a[k]) : e.setAttribute(k, a[k]);
          e.append(...isi);
          return e;
        },
        tulis = (e, t) => {
          if (e.textContent !== t) e.textContent = t;
        };
      document.head.append(buat('style', { textContent: GAYA }));
      const bar = document.querySelector('#h2 .bar'),
        p = document.querySelector('#menu .p'),
        cari = s => p.querySelector(s),
        kb = (...n) => buat('span', { className: 'kk' }, ...n.map(t => buat('kbd', {}, t)));
      // ---------- bilah atas: baterai, keadaan khusus, C N S, Kamera, Menu ----------
      const st = bar.querySelector('b:not(#bot-judul)'),
        angin = bar.querySelector('.wide'),
        bat = bar.querySelector('.bat').parentNode;
      st.classList.add('st1');
      if (angin) angin.classList.add('sembunyi');
      bar.prepend(bat);
      const jd = $('bot-judul');
      if (jd) bar.prepend(jd);
      const bb = bar.querySelector('[data-bareng]'),
        bt = $('bot-tonton'),
        jarakE = document.querySelector('#h2 .tele [data-v=d]').parentNode;
      const kc = $('kecepatan');
      if (kc) {
        const kt3 = [...kc.children];
        ['Halus', 'Normal', 'Cepat'].forEach((t, i) => {
          if (kt3[i]) kt3[i].textContent = t;
        });
        kc.addEventListener(
          'click',
          e => {
            const b = e.target.closest('button');
            if (!b || b.getAttribute('aria-pressed') !== 'true' || !matchMedia('(max-width:700px)').matches)
              return;
            e.stopPropagation();
            K.mode(kt3[(kt3.indexOf(b) + 1) % 3].dataset.m);
          },
          true,
        );
      }
      // ---------- menu ----------
      const TAB = [
          ['main', 'Main'],
          ['tempat', 'Tempat'],
          ['atur', 'Pengaturan'],
          ['tombol', 'Cara main'],
        ],
        isi = buat('div', { className: 'isi' }),
        tab = buat('div', { className: 'tab', role: 'tablist' }),
        P = {},
        T = {};
      const JUDUL = {
          main: 'Mau main apa?',
          tempat: 'Mau terbang di mana?',
          atur: 'Pengaturan',
          tombol: 'Cara main',
        },
        pilihTab = n => {
          for (const [k] of TAB) {
            P[k].hidden = k !== n;
            T[k].setAttribute('aria-selected', String(k === n));
          }
          isi.scrollTop = 0;
          tulis(
            p.querySelector('h1'),
            n === 'main' && document.body.classList.contains('balapan') ? 'Balapan dijeda' : JUDUL[n],
          );
        };
      for (const [k, t] of TAB) {
        P[k] = buat('div', { id: 'tab-' + k, role: 'tabpanel' });
        T[k] = buat('button', { type: 'button', role: 'tab' }, t);
        T[k].dataset.tab = k;
        T[k].onclick = () => pilihTab(k);
        tab.append(T[k]);
        isi.append(P[k]);
      }
      const M = () => o.misi(),
        main = m => {
          const Ms = M(),
            mulai = !Ms.jalan || m === 'gerbang' || Ms.mode === 'gerbang' || D.auto;
          Ms.pilihMode(m);
          act(mulai ? 'fly' : 'menu');
        };
      const kartu = buat('div', { className: 'kartu' }),
        KT = [
          ['balap', 'Balapan', 'Adu cepat lawan 4 drone', () => o.balap().buka(), () => o.balap()],
          [
            'bareng',
            'Main bareng',
            'Ajak temanmu ke sini',
            () => cari('.barengT').click(),
            () => o.bareng() && cari('.barengT'),
          ],
          ['foto', '', '', () => main('foto')],
          ['bebas', 'Terbang bebas', 'Keliling sesukamu', () => main('bebas')],
          ['gerbang', 'Latihan gerbang', 'Sendirian, 10 gerbang', () => main('gerbang')],
          [
            'tonton',
            'Tonton drone lain',
            'Duduk santai, lihat saja',
            () => {
              const b = o.bot();
              b.atur(true);
              act(M().jalan ? 'menu' : 'fly');
              b.tonton(true);
            },
            () => o.bot(),
          ],
        ]
          .filter(k => !k[4] || k[4]())
          .map(([id, j, ket, f]) => {
            const b = buat('button', { type: 'button' }, buat('b', {}, j), buat('span', {}, ket));
            b.dataset.main = id;
            b.onclick = f;
            if (/^(balap|bareng|foto)$/.test(id)) {
              b.className = 'foto';
              b.prepend(buat('img', { alt: '', src: `aset/sampul/main-${id}.webp` }));
            }
            kartu.append(b);
            return b;
          }),
        kt = n => KT.find(b => b.dataset.main === n);
      const ambil = (n, ...s) => {
        for (const x of s) for (const e of p.querySelectorAll(x)) if (!P[n].contains(e)) P[n].append(e);
      };
      P.main.append(kartu);
      for (const [i, b] of [...p.querySelectorAll('.tmpt button')].entries())
        if (window.Lokasi && Lokasi.daftar[i])
          b.prepend(buat('img', { alt: '', src: `aset/lokasi/${Lokasi.daftar[i].nama}/sampul-k.webp` }));
      ambil('main', '.dua', '.pil', '.daf');
      ambil('tempat', '.suasana[aria-label="Tempat"]', '.suasana[aria-label="Suasana"]', '.ket');
      ambil(
        'atur',
        '.suasana.mutu',
        '.suasana[aria-label="Tabrakan"]',
        '.suasana[aria-label="Pemain lain"]',
        '.suasana[aria-label="Kontrol di layar"]',
        '.suasana[aria-label="Info performa"]',
      );
      {
        const l = P.atur.querySelector('[aria-label="Pemain lain"]');
        if (l) {
          tulis(l.querySelector('span'), 'Drone lain yang terbang sendiri');
          l.querySelector('.pilih').lastChild.hidden = true;
        }
      }
      {
        const S = o.suara();
        if (S) {
          const b = [
              ['Nyala', false],
              ['Mati', true],
            ].map(([t, v]) => {
              const e = buat('button', { type: 'button' }, t);
              e.onclick = () => {
                if (!!o.suara().bisu !== v) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' }));
                segar();
              };
              e.v = v;
              return e;
            }),
            q = buat(
              'div',
              { className: 'suasana', role: 'group' },
              buat('span', {}, 'Suara'),
              buat('div', { className: 'pilih' }, ...b),
            );
          q.setAttribute('aria-label', 'Suara');
          P.atur.prepend(q);
          T.suara = b;
        }
      }
      // tombol: tabel pendek, bukan paragraf
      const ctl = cari('.ctl'),
        tabel = L =>
          buat('dl', { className: 'tk' }, ...L.flatMap(([k, t]) => [buat('dt', {}, k), buat('dd', {}, t)]));
      for (const e of [...ctl.childNodes]) if (e.nodeType === 3 || e.tagName === 'B') e.remove();
      const papan = [
        buat('h2', {}, 'Terbang'),
        tabel([
          [kb('W', 'S'), 'Naik, turun'],
          [kb('A', 'D'), 'Putar kiri, kanan'],
          [kb('↑', '↓', '←', '→'), 'Maju, mundur, geser. Lepas = mengerem'],
          [kb('T'), 'Lepas landas atau mendarat'],
          [kb('1', '2', '3'), 'Laju halus, normal, cepat'],
          [kb('Shift'), 'Cepat sementara'],
          [kb('H'), 'Pulang sendiri'],
          [kb('R'), 'Ulang dari awal, atau ke gerbang terakhir'],
        ]),
        buat('h2', {}, 'Kamera'),
        tabel([
          [kb('Q', 'E'), 'Kamera ke atas, ke bawah (atau roda tetikus)'],
          [kb('C'), 'Ganti pandangan'],
          [kb('F'), 'Ambil foto. Saat tembak-tembakan: tembak'],
          [kb('B'), 'Tonton drone lain'],
        ]),
        buat('h2', {}, 'Lainnya'),
        tabel([
          [kb('Esc'), 'Menu'],
          [kb('M'), 'Suara'],
        ]),
      ];
      const sentuhan = [
        buat('h2', {}, 'Layar sentuh'),
        tabel([
          ['Lingkaran kiri', 'Naik, turun, berputar'],
          ['Lingkaran kanan', 'Maju mundur dan geser. Lepas = mengerem'],
          ['Tombol Foto', 'Ambil foto. Saat tembak-tembakan: tembak'],
          ['Batang ▲▼', 'Kamera ke atas, ke bawah'],
          ['Pandangan', 'Dari belakang drone, dari kameranya, atau dari pilot'],
          ['Halus, Normal, Cepat', 'Laju drone, ketuk untuk ganti'],
        ]),
      ];
      const wadahT = buat('div', { style: 'display:grid;gap:10px;width:100%' });
      ctl.prepend(wadahT);
      ctl.append(buat('p', {}, 'Gamepad juga bisa dipakai.'));
      P.tombol.append(ctl);
      const kaki = buat('div', { className: 'kaki' }, cari('.lanjut'), cari('.go'));
      p.querySelector('h1').after(tab, isi, kaki);
      pilihTab('main');
      // ---------- bimbingan menit pertama: maju, naik dan berputar, lalu dilepas. Sekali saja, bisa dilewati ----------
      let langkah = -1,
        sebab = null,
        tPuji = 0;
      try {
        langkah =
          localStorage.getItem('drone-latihan') || +localStorage.getItem('drone-petunjuk') > 2 ? -1 : 0;
      } catch {}
      const teksL = buat('span'),
        lat = buat(
          'div',
          { id: 'latihan', hidden: true, role: 'status' },
          teksL,
          buat('button', { type: 'button', onclick: () => tamat() }, 'Lewati'),
        );
      $('h2').append(lat);
      let menuTadi = false,
        sentuhTadi = null,
        t0 = 0,
        isiL = '';
      function tamat() {
        langkah = -1;
        lat.hidden = true;
        tunjuk('');
        document.body.classList.remove('latihan', 'latihFoto');
        try {
          localStorage.setItem('drone-latihan', '1');
        } catch {}
      }
      function tunjuk(id) {
        for (const n of ['sl', 'sr']) $(n) && $(n).classList.toggle('tunjuk', n === id);
      }
      function latih(k, boleh, dt) {
        if (langkah < 0) return;
        if (World.adaPengendali && World.adaPengendali()) return tamat();
        const aktif = boleh && !k.darat && !k.tugas && !k.celaka;
        document.body.classList.toggle('latihan', boleh && !k.celaka);
        lat.hidden = !aktif;
        if (!aktif) return tunjuk('');
        const s = document.body.classList.contains('touch');
        if (!sebab) sebab = { x: D.p.x, z: D.p.z, y: D.p.y, yaw: D.yaw };
        if (langkah === 0 && Math.hypot(D.p.x - sebab.x, D.p.z - sebab.z) > 7) {
          langkah = 1;
          sebab = { y: D.p.y, yaw: D.yaw };
        } else if (langkah === 1 && (Math.abs(D.p.y - sebab.y) > 3 || Math.abs(D.yaw - sebab.yaw) > 0.7))
          langkah = 2;
        else if (langkah === 2 && ((tPuji += dt) > 40 || !$('hasil').hidden)) {
          langkah = 3;
          tPuji = 0;
        } else if (langkah === 3 && (tPuji += dt) > 7) return tamat();
        document.body.classList.toggle('latihFoto', langkah === 2);
        const id = langkah + (s ? 's' : 'p');
        if (isiL !== id) {
          isiL = id;
          teksL.replaceChildren(
            ...(langkah === 3
              ? [
                  $('hasil').hidden
                    ? 'Selesai! Balapan dan main bareng ada di Menu.'
                    : 'Keren! Foto lain, balapan, dan main bareng ada di Menu.',
                ]
              : langkah === 2
                ? s
                  ? ['Mantap! Cari yang bagus, lalu ketuk Foto']
                  : ['Mantap! Cari yang bagus, lalu tekan ', kb('F'), 'untuk foto']
                : s
                  ? [
                      langkah
                        ? 'Lingkaran kiri: naik, turun, dan berputar'
                        : 'Dorong lingkaran kanan ke atas untuk maju',
                    ]
                  : langkah
                    ? ['Tahan ', kb('W', 'S'), 'naik turun, ', kb('A', 'D'), 'berputar']
                    : ['Tahan ', kb('↑'), 'untuk maju']),
          );
          lat.lastChild.textContent = langkah === 3 ? 'Oke' : 'Lewati';
        }
        tunjuk(!s || langkah > 1 ? '' : langkah ? 'sl' : 'sr');
      }
      let bukaBareng = false;
      try {
        bukaBareng = !!sessionStorage.getItem('drone-buka-bareng');
        sessionStorage.removeItem('drone-buka-bareng');
      } catch {}
      function segar() {
        const Ms = M(),
          n = Ms.jumlahFoto(),
          J = o.bareng() && o.bareng().J;
        for (const b of KT) b.setAttribute('aria-pressed', String(Ms.jalan && b.dataset.main === Ms.mode));
        const f = kt('foto');
        tulis(f.querySelector('b'), n.tugas ? 'Misi terbang' : 'Misi foto');
        tulis(f.lastChild, n.ada + ' dari ' + n.semua + (n.tugas ? ' tugas beres' : ' foto terkumpul'));
        const g = kt('gerbang');
        if (n.terbaik) tulis(g.lastChild, 'Terbaikmu ' + n.terbaik);
        const b = kt('bareng'),
          r = o.bareng() ? o.bareng().kawan().length : 0;
        if (b)
          tulis(
            b.lastChild,
            r
              ? 'Sedang bareng ' + (r + 1) + ' orang'
              : J
                ? Bareng.online
                  ? 'Online, menunggu pemain lain'
                  : 'Ruangan terbuka, menunggu teman'
                : 'Ajak teman, atau main online',
          );
        if (T.suara)
          for (const e of T.suara) e.setAttribute('aria-pressed', String(!!o.suara().bisu === e.v));
        const s = document.body.classList.contains('touch') && matchMedia('(pointer:coarse)').matches;
        if (s !== sentuhTadi) {
          sentuhTadi = s;
          wadahT.replaceChildren(...(s ? sentuhan : papan));
        }
      }
      segar();
      return {
        segar,
        pilihTab,
        perbarui() {
          const t = performance.now(),
            dt = Math.min(0.5, (t - t0) / 1000);
          if (dt < 0.2) return;
          t0 = t;
          const k = K.keadaan,
            Ms = M(),
            b = o.bareng(),
            bl = o.balap(),
            lomba = !!(bl && bl.fase),
            nonton = !!(o.bot() && o.bot().keadaan.menonton);
          if (D.menu !== menuTadi) {
            menuTadi = D.menu;
            if (D.menu) {
              segar();
              pilihTab('main');
            }
          } else if (D.menu) segar();
          const c = document.body.classList;
          c.toggle('m-gerbang', Ms.mode === 'gerbang' && !lomba);
          c.toggle('menonton', nonton);
          c.toggle('diDarat', k.darat && !k.tugas && !k.celaka && !lomba && !nonton);
          if (bb) bb.classList.toggle('ramai', !!(b && b.kawan().length) && !lomba);
          if (bt) bt.classList.toggle('ya', nonton);
          jarakE.classList.toggle('off', k.jarak < 30 || lomba);
          latih(
            k,
            !D.menu &&
              !lomba &&
              !nonton &&
              Ms.jalan &&
              !c.contains('bareng-buka') &&
              !c.contains('tembakBebas'),
            dt,
          );
          if (bukaBareng && Ms.jalan && !D.menu && b) {
            bukaBareng = false;
            b.buka();
          }
        },
      };
    },
  };
})();
