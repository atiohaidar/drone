// Kendali drone rasa DJI Mavic Mini: masukan, fisika langkah tetap 1/240 s, benturan, pulang otomatis, kamera. Tidak butuh Babylon (vektor cukup {x,y,z}).
// x = timur, y = atas, z = selatan. Hadap 0 = utara, maju = [sin yaw, 0, -cos yaw]. pitch + = hidung turun (maju), roll + = miring kanan, semua radian.
// Dari Mavic Mini User Manual v1.2 (dl.djicdn.com, bab Specifications): laju 13/8/4 m/s, naik 4/2/1,5, turun 3/1,8/1, miring 30/20/20 derajat, putar 150/130/30 derajat/s (S/P/C),
//   gimbal -90..+20, tahan angin 8 m/s, melayang +-0,1 m tegak dan +-0,3 m datar (vision), pulang 8 m/s, naik ke 20 m kalau jarak > 20 m.
// Perkiraan (tidak ada di manual): hambatan udara, laju perubahan miring, gaya rem, kurva tongkat, efek tanah.
// Diukur dari dua video serempak (jempol pemilik di remote + kamera drone, mode N; referensi/riset/kalibrasi/UKURAN.md): jeda stik ke drone 0,1 s, ketukan stik kw kg w (gas awal saat hampir diam), putar 130 derajat/s dengan ak dan berhentinya, turun pelan dekat lantai. C dan S mengikuti.
// Diukur dari 69 rekaman asli pemilik (referensi/riset/fisika/UKURAN.md, banding.js): gas ks (tanggapan) dan ka (m/s2), rem kr dan kb, turun at, dan putaran melayang 12.000 per menit (nada baling 400 Hz).
// Diukur dari log penerbangan DJI Fly pemilik (31 Jul sampai 11 Nov 2026, dibaca tiap 1 detik): rem S kb 6 (9 kejadian lepas stik), rem C kr, kb (5), gas C ks, ka, kg (4), gas N ka, kg (5). Rem N 4,4 sudah cocok (5).
(typeof window !== 'undefined' ? window : globalThis).Kendali = (() => {
  const DR = Math.PI / 180,
    G = 9.81,
    H = 1 / 240,
    KAKI = 0.051,
    KEPALA = 0.1,
    RJ = 0.196,
    G0 = -0.1,
    TANPA = -1e9,
    PUTAR0 = 1257,
    TUNDA = 0.1,
    NT = Math.round(TUNDA / H);
  //            batas dari manual                                                     perkiraan rasa: kp tanggapan laju, rem miring saat tongkat lepas, lm laju miring, ak percepatan putar, av percepatan tegak, sl perubahan laju yang diminta per detik
  const MODE = {
    tenang: {
      laju: 4,
      naik: 1.5,
      turun: 1,
      miring: 20 * DR,
      putar: 30 * DR,
      kp: 1.15,
      rem: 12 * DR,
      lm: 45 * DR,
      ak: 70 * DR,
      av: 2.5,
      sl: 4.5,
      ks: 0.25,
      ka: 0.8,
      vw: 1,
      kw: 1.4,
      kg: 1.2,
      w: 11,
      kr: 3.5,
      kb: 3,
      at: 0.8,
    },
    normal: {
      laju: 8,
      naik: 2,
      turun: 1.8,
      miring: 20 * DR,
      putar: 130 * DR,
      kp: 1.7,
      rem: 20 * DR,
      lm: 170 * DR,
      ak: 600 * DR,
      av: 5,
      sl: 30,
      ks: 0.36,
      ka: 1.8,
      vw: 1.2,
      kw: 2.4,
      kg: 1.8,
      w: 13.5,
      kr: 2.6,
      kb: 4.4,
      at: 1.3,
    },
    cepat: {
      laju: 13,
      naik: 4,
      turun: 3,
      miring: 30 * DR,
      putar: 150 * DR,
      kp: 2,
      rem: 28 * DR,
      lm: 210 * DR,
      ak: 820 * DR,
      av: 8,
      sl: 60,
      ks: 0.39,
      ka: 3.9,
      vw: 1.5,
      kw: 2.4,
      kg: 5,
      w: 14.5,
      kr: 2.6,
      kb: 6,
      at: 1.15,
    },
  };
  const NAMA = ['tenang', 'normal', 'cepat'],
    CX = [0],
    CZ = [0];
  for (let i = 0; i < 8; i++) {
    CX.push(Math.cos((i * Math.PI) / 4) * RJ);
    CZ.push(Math.sin((i * Math.PI) / 4) * RJ);
  }
  const jepit = (v, a, b) => (v < a ? a : v > b ? b : v),
    sudut = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2)),
    angka = v => (v === v && v - v === 0 ? v : 0);
  const hambat = v => 0.255 + 0.0062 * v; // percepatan hambatan per m/s: 13 m/s perlu miring 24 derajat, 8 m/s 14 derajat
  const mati = (v, z) => {
      const a = Math.abs(angka(v));
      return a <= z ? 0 : Math.sign(v) * Math.min(1, (a - z) / (0.97 - z));
    },
    lengkung = (v, e) => v * (1 - e + e * v * v);
  // Tombol: 0 naik 1 turun 2 kiri 3 kanan (putar) 4 maju 5 mundur 6 geser kiri 7 geser kanan 8 gimbal atas 9 gimbal bawah 10 rem 11,12 cepat
  const TOMBOL = {
    KeyW: 0,
    KeyS: 1,
    KeyA: 2,
    KeyD: 3,
    ArrowUp: 4,
    ArrowDown: 5,
    ArrowLeft: 6,
    ArrowRight: 7,
    KeyQ: 8,
    KeyE: 9,
    Space: 10,
    ShiftLeft: 11,
    ShiftRight: 12,
  };

  // opsi.tajuk = Kendali.tajuk(...): dedaunan yang menahan pelan, tidak memantulkan. opsi.dorong(x,y,z,jari,o): benda bergerak (kereta) yang menerjang drone; mengembalikan true dan mengisi o = {x,z arah keluar, d dalamnya, vx,vz laju benda}.
  // opsi: tinggi(x,z), halangan(x,z,y), batas 430, langit 120 (m di atas tanah), bawahDek (true = ada jembatan yang dikolongi: pulang keluar dari kolong dulu, dek di atas kepala tidak menarik naik), angin 1.8 (m/s), papan false = tanpa papan tik, gamepad false = tanpa gamepad, aksi(nama, nilai): 'kamera'|'ulang' (nilai 'papan'|'gamepad'), 'mode' (nama mode), 'pulang' (true/false), 'mendarat'.
  // Tanpa aksi (atau aksi mengembalikan false) tombol C mengganti keadaan.gaya dan R kembali ke titik awal.
  function buat(opsi) {
    const tinggi = opsi.tinggi,
      halang = opsi.halangan || (() => undefined),
      tajuk = opsi.tajuk || null,
      dorong = opsi.dorong || null,
      pj = {
        tp: 0.1,
        tr: 0.1,
        vy: 0.1,
        yr: 0.1,
        av: 0.1,
        at: 0.1,
        ak: 0.1,
        lm: 0.1,
        W: 0.1,
        naik: 0.1,
        tugas: false,
        turun: false,
        darat: false,
      },
      batas = opsi.batas ?? 430,
      langit = opsi.langit ?? 120,
      bawahDek = !!opsi.bawahDek,
      aksi = opsi.aksi,
      tk = new Uint8Array(13),
      bersih = [];
    const kb1 = new Float64Array(4),
      kb2 = new Float64Array(4),
      sn = new Float64Array(4),
      st = new Float64Array(4),
      gp = new Float64Array(4),
      rc = new Float64Array(4),
      hidupRc = new Uint8Array(4),
      tombolRc = new Uint8Array(3),
      u = new Float64Array(4),
      jari = new Float64Array(4),
      antre = new Float64Array(NT * 5),
      hidup = new Uint8Array(8),
      tombolGp = new Uint8Array(20); // urutan 4 sumbu: naik, putar, maju, geser
    let jatuh = opsi.jatuh || null,
      nyata = false; // nyata = jatuh.js ikut di langkah ini (tidak saat terbang otomatis)
    const dd = [0, 1].map(() => ({ ada: false, nx: 0.1, nz: 0.1, cx: 0.1, cz: 0.1 })); // dua dinding terakhir yang disentuh
    const s = {
      t: 0.1,
      sisa: 0.1,
      px: 0.1,
      py: 0.1,
      pz: 0.1,
      vx: 0.1,
      vy: 0.1,
      vz: 0.1,
      yaw: 0.1,
      yr: 0.1,
      pt: 0.1,
      ptr: 0.1,
      rl: 0.1,
      rlr: 0.1,
      T: G + 1e-9,
      gx: 0.1,
      gy: 0.1,
      gz: 0.1,
      lm: 8.1,
      lantai: 0.1,
      tanah: 0.1,
      hal: 0.1,
      bx: 0.1,
      bz: 0.1,
      nBlok: 0,
      ax: 0.1,
      ay: 0.1,
      az: 0.1,
      qx: 0.1,
      qy: 0.1,
      qz: 0.1,
      qvx: 0.1,
      qvy: 0.1,
      qvz: 0.1,
      qyaw: 0.1,
      qpt: 0.1,
      qrl: 0.1,
      qg: 0.1,
      ox: NaN,
      oy: 0.1,
      oz: 0.1,
      ow: 0.1,
      ovx: 0.1,
      ovy: 0.1,
      ovz: 0.1,
      rx: 0.1,
      ry: 0.1,
      rz: 0.1,
      gim: G0,
      gimr: 0.1,
      gu: 0.1,
      pulih: 0.1,
      bentur: 0.1,
      sentuh: 0.1,
      wx: 0.1,
      wz: 0.1,
      wy: 0.1,
      au: 0.1,
      tp: 0.1,
      tr: 0.1,
      ty: 0.1,
      m0: 0.1,
      m1: 0.1,
      m2: 0.1,
      m3: 0.1,
      aman: 0.1,
      tP: 0.1,
      td: 0.1,
      og: 0.1,
      hx: 0.1,
      hz: 0.1,
      cx: 0.1,
      cz: 0.1,
      daun: 0.1,
      tabrak: 0.1,
      didorong: 0,
    };
    for (const k in s) if (s[k] === 0.1) s[k] = 0;
    s.lm = 8;
    const terjang = { x: 0.5, z: 0.5, d: 0.5, vx: 0.5, vz: 0.5 },
      jalan = { ada: false, x: 0.5, y: 0.5, z: 0.5, vx: 0.5, vy: 0.5, vz: 0.5, yaw: 0.5 },
      rumah = { ada: false, x: 0.5, y: 0.5, z: 0.5, yaw: 0.5 };
    let modeDipilih = 1,
      m = MODE.normal,
      iMode = 1,
      kunciXZ = false,
      kunciY = false,
      darat = false,
      bebasOk = false,
      tahap = 0,
      tugas = 0,
      tM = 0,
      rd = 0,
      siapAmbil = false,
      lepasDulu = false,
      gu0 = 0,
      adaGp = false,
      cekGp = 0,
      fokus = true,
      aktif = true,
      cepatGp = false,
      remGp = false,
      remTk = false,
      remDipakai = false,
      mintaUlang = false,
      angin = opsi.angin ?? 1.8,
      idGp = '',
      remote = null,
      adaRc = false,
      modeRc = -1,
      guRc = 0,
      remRc = false,
      tLangkah = performance.now(); // tLangkah: menu terbuka (langkah tidak dipanggil) = tombol H, C, R diabaikan
    const keadaan = {
      mode: 'normal',
      status: 'melayang',
      gaya: 'kejar',
      kecepatan: 0,
      naik: 0,
      tinggi: 0,
      tinggiRumah: 0,
      jarak: 0,
      arahRumah: 0,
      gimbal: G0 / DR,
      angin: 0,
      arahAngin: 0,
      darat: false,
      pulang: false,
      rem: false,
      tepi: false,
      benturan: 0,
      daun: 0,
      gamepad: '',
      putaran: 1,
      masukan: jari,
      putus: false,
      tPutus: 0,
      mutu: 1,
    };

    // ---------- masukan ----------
    function netral() {
      rd = 0;
      remTk = false;
      tk.fill(0);
      gp.fill(0);
      st.fill(0);
      cepatGp = remGp = false;
      gu0 = 0;
      kosongRc();
    }
    const ketik = e => {
      const t = e.target;
      return !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    };
    function pakaiMode(i) {
      modeDipilih = i;
      aksi?.('mode', NAMA[i]);
    }
    function turun(e) {
      if (!aktif || ketik(e)) return;
      fokus = true;
      const i = TOMBOL[e.code];
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((i > 3 && i < 8) || i === 10) e.preventDefault();
      if (e.repeat) return;
      if (i !== undefined) {
        tk[i] = 1;
        return;
      }
      if (/^Key[CRH]$/.test(e.code) && performance.now() - tLangkah > 1500) return;
      if (e.code === 'KeyC') tekan('kamera', 'papan');
      else if (e.code === 'KeyR') tekan('ulang', 'papan');
      else if (e.code === 'KeyH') pulang();
      else if (/^(Digit|Numpad)[123]$/.test(e.code)) pakaiMode(+e.code.slice(-1) - 1);
    }
    function lepas(e) {
      const i = TOMBOL[e.code];
      if (i !== undefined) tk[i] = 0;
      if (/^Meta/.test(e.code)) tk.fill(0);
    } // lepas tombol lain tidak dikirim peramban selama tombol Meta ditahan
    function tekan(n, dari) {
      if (aksi && aksi(n, dari) !== false) return;
      if (n === 'kamera') keadaan.gaya = keadaan.gaya === 'fpv' ? 'kejar' : 'fpv';
      else mintaUlang = true;
    }
    if (typeof window !== 'undefined' && opsi.papan !== false) {
      const on = (o, n, f) => {
          o.addEventListener(n, f);
          bersih.push(() => o.removeEventListener(n, f));
        },
        buta = () => {
          fokus = false;
          netral();
        };
      on(window, 'keydown', turun);
      on(window, 'keyup', lepas);
      on(window, 'blur', buta);
      on(window, 'pagehide', buta);
      on(window, 'focus', () => {
        fokus = true;
      });
      on(window, 'pointerdown', () => {
        fokus = true;
      });
      on(document, 'visibilitychange', () => {
        if (document.hidden) buta();
        else fokus = true;
      });
      on(window, 'gamepadconnected', () => {
        adaGp = true;
      });
      on(window, 'gamepaddisconnected', () => {
        cekGp = 0;
        adaGp = true;
      });
    }
    // Tata letak mode 2. Sumbu baru dipakai setelah pernah berada di tengah, supaya remote yang tuas gasnya diam di bawah tidak langsung menurunkan drone.
    function sumbu(g, i, z) {
      const v = angka(g.axes[i]);
      if (!hidup[i]) {
        if (Math.abs(v) < 0.25) hidup[i] = 1;
        else return 0;
      }
      return mati(v, z);
    }
    function tombol(g, i) {
      const b = g.buttons[i],
        v = b && b.pressed ? 1 : 0,
        baru = v && !tombolGp[i];
      tombolGp[i] = v;
      return baru;
    }
    const kosongGp = () => {
      gp.fill(0);
      hidup.fill(0);
      cepatGp = remGp = false;
      gu0 = 0;
      keadaan.gamepad = idGp = '';
    };
    function bacaGamepad(dt) {
      if (
        opsi.gamepad === false ||
        typeof navigator === 'undefined' ||
        !navigator.getGamepads ||
        !fokus ||
        !aktif
      )
        return;
      if (!adaGp && (cekGp -= dt) > 0) return;
      cekGp = 1; // tanpa gamepad cukup dicek sekali per detik
      const L = navigator.getGamepads();
      let g = null;
      for (let i = 0; i < L.length; i++)
        if (L[i] && L[i].connected !== false && L[i].axes.length >= 4) {
          g = L[i];
          break;
        }
      if (!g) {
        if (idGp) kosongGp();
        adaGp = false;
        return;
      }
      adaGp = true;
      if (idGp !== g.id) {
        kosongGp();
        idGp = keadaan.gamepad = g.id;
        for (let i = 0; i < 20; i++) tombolGp[i] = g.buttons[i] && g.buttons[i].pressed ? 1 : 0;
      }
      gp[0] = lengkung(-sumbu(g, 1, 0.08), 0.35);
      gp[1] = lengkung(sumbu(g, 0, 0.09), 0.5);
      gp[2] = lengkung(-sumbu(g, 3, 0.08), 0.35);
      gp[3] = lengkung(sumbu(g, 2, 0.08), 0.35);
      if (g.mapping !== 'standard' && g.mapping !== undefined) {
        cepatGp = remGp = false;
        gu0 = 0;
        return;
      } // nomor tombol hanya pasti di tata letak standar
      cepatGp = !!(g.buttons[5] && g.buttons[5].pressed);
      remGp = !!(g.buttons[4] && g.buttons[4].pressed);
      gu0 = (g.buttons[7] ? angka(g.buttons[7].value) : 0) - (g.buttons[6] ? angka(g.buttons[6].value) : 0);
      if (Math.abs(gu0) < 0.06) gu0 = 0;
      if (tombol(g, 3)) tekan('kamera', 'gamepad');
      if (tombol(g, 0)) aksi?.('foto', 'gamepad');
      if (tombol(g, 2)) aksi?.('landas', 'gamepad');
      if (tombol(g, 1)) pulang();
      if (tombol(g, 8)) tekan('ulang', 'gamepad');
      if (tombol(g, 14)) pakaiMode(0);
      if (tombol(g, 12)) pakaiMode(1);
      if (tombol(g, 15)) pakaiMode(2);
    }
    // Remote DJI asli (remote.js). Stiknya kembali persis ke tengah, jadi daerah matinya kecil. Seperti gamepad: sumbu baru dipakai setelah pernah di tengah, tombol yang sudah tertekan saat tersambung diabaikan.
    function kosongRc() {
      rc.fill(0);
      hidupRc.fill(0);
      adaRc = remRc = false;
      guRc = 0;
      modeRc = -1;
    }
    function sumbuRc(i, v, e) {
      if (!hidupRc[i]) {
        if (Math.abs(v) < 0.25) hidupRc[i] = 1;
        else return 0;
      }
      return lengkung(mati(v, 0.02), e);
    }
    function bacaRemote() {
      const r = remote;
      if (!r || !r.hidup || !fokus || !aktif) {
        if (adaRc) kosongRc();
        return;
      }
      const baru = !adaRc;
      adaRc = true;
      rc[0] = sumbuRc(0, r.naik, 0.35);
      rc[1] = sumbuRc(1, r.putar, 0.5);
      rc[2] = sumbuRc(2, r.maju, 0.35);
      rc[3] = sumbuRc(3, r.geser, 0.35);
      guRc = mati(r.gimbal, 0.06);
      remRc = !!r.rem;
      if (r.mode !== modeRc) {
        modeRc = r.mode;
        pakaiMode(modeRc);
      }
      const tekanRc = (i, v) => {
        const t = v ? 1 : 0,
          ya = t && !tombolRc[i] && !baru;
        tombolRc[i] = t;
        return ya;
      };
      if (tekanRc(0, r.foto)) aksi?.('foto', 'gamepad');
      if (tekanRc(1, r.fn)) tekan('kamera', 'gamepad');
      if (tekanRc(2, r.pulang)) pulang();
    }
    function tongkat(a, b, c, d) {
      if (!fokus || !aktif) {
        st.fill(0);
        return;
      }
      st[0] = lengkung(mati(b, 0.06), 0.3);
      st[1] = lengkung(mati(a, 0.08), 0.45);
      st[2] = lengkung(mati(d, 0.06), 0.3);
      st[3] = lengkung(mati(c, 0.06), 0.3);
    }
    // tuntunan (balapan tingkat Mudah): niat = yang diminta pemain dari semua alat; kalau ada tuntunan, itulah yang dikirim ke drone
    const niat = new Float32Array(4);
    let tuntun = null;
    const tuntunan = a => {
      tuntun = a && [
        lengkung(mati(a[1], 0.06), 0.3),
        lengkung(mati(a[0], 0.08), 0.45),
        lengkung(mati(a[2], 0.06), 0.3),
        lengkung(mati(a[3], 0.06), 0.3),
      ];
    };
    // Dari stik ke drone ada jeda TUNDA (kirim radio + olah di drone), sama untuk semua tongkat dan rem. jari = posisi stik sekarang (dipakai gambar jempol), u = yang baru sampai di drone.
    let iAntre = 0,
      remSampai = false;
    function kosongAntre() {
      antre.fill(0);
      remSampai = false;
    }
    function haluskan(rem) {
      const NAIK = 0.055,
        LEPAS = 0.035,
        putarKb = 0.72 * (1 - 0.35 * Math.min(1, Math.hypot(s.vx, s.vz) / 8)); // papan tik: putar dibatasi 72%, dan makin pelan saat melaju supaya belokan tidak melebar
      for (let i = 0; i < 4; i++) {
        const a = i ? (i === 1 ? tk[3] - tk[2] : i === 2 ? tk[4] - tk[5] : tk[7] - tk[6]) : tk[0] - tk[1],
          q = a * kb2[i] <= 0 ? LEPAS : i < 2 ? NAIK * 1.7 : NAIK,
          w = H / q; // dua saringan beruntun = kurva S
        kb1[i] += (a - kb1[i]) * w;
        kb2[i] += (kb1[i] - kb2[i]) * w;
        if (!a && Math.abs(kb2[i]) < 1e-3 && Math.abs(kb1[i]) < 1e-3) kb1[i] = kb2[i] = 0;
        const j = jepit(gp[i] + st[i] + rc[i], -1, 1);
        sn[i] += ((j - sn[i]) * H) / 0.035;
        if (!j && Math.abs(sn[i]) < 1e-3) sn[i] = 0;
        const v = jepit(sn[i] + kb2[i] * (i === 1 ? putarKb : 1), -1, 1);
        niat[i] = v;
        jari[i] = tuntun ? tuntun[i] : v;
      }
      const l = Math.hypot(jari[2], jari[3]);
      if (l > 1) {
        jari[2] /= l;
        jari[3] /= l;
      }
      const q = iAntre * 5;
      remSampai = antre[q + 4] > 0.5;
      for (let i = 0; i < 4; i++) {
        u[i] = remSampai ? 0 : antre[q + i];
        antre[q + i] = putus ? 0 : jari[i];
      }
      antre[q + 4] = rem ? 1 : 0;
      iAntre = (iAntre + 1) % NT;
    }

    // ---------- benturan ----------
    // Mengisi s.lantai, s.tanah, s.hal, dan arah dinding s.bx/s.bz. kaki = tinggi kaki sekarang; halangan yang lebih tinggi dari kaki dihitung dinding.
    function raba(x, y, z, kaki) {
      let g = TANPA,
        h = TANPA,
        n = 0;
      s.bx = s.bz = 0;
      for (let i = 0; i < 9; i++) {
        const X = x + CX[i],
          Z = z + CZ[i];
        if (!(i && i % 2 === 0)) {
          const q = tinggi(X, Z);
          if (q > g) g = q;
        }
        const a = nyata ? jatuh.lantai(X, Z, Math.min(kaki, y - KAKI) + 0.08) : halang(X, Z, y + KEPALA);
        if (a > h) h = a;
        if (a > kaki + 0.08 && a > y - KAKI) {
          n++;
          s.bx -= CX[i];
          s.bz -= CZ[i];
        }
      }
      s.tanah = g;
      s.hal = h;
      s.lantai = g > h ? g : h;
      s.nBlok = n;
      return n;
    }
    function ingatDinding(nx, nz) {
      let k = 0;
      for (let i = 0; i < 2; i++) if (dd[i].ada && dd[i].nx * nx + dd[i].nz * nz > 0.75) k = i + 1;
      if (!k)
        k =
          dd[0].ada && !dd[1].ada
            ? 2
            : dd[0].ada && dd[1].ada
              ? dd[0].nx * nx + dd[0].nz * nz < dd[1].nx * nx + dd[1].nz * nz
                ? 1
                : 2
              : 1;
      const d = dd[k - 1];
      d.ada = true;
      d.nx = nx;
      d.nz = nz;
      d.cx = s.px;
      d.cz = s.pz;
    }
    function hentak(j, nx, nz) {
      const S = Math.sin(s.yaw),
        C = Math.cos(s.yaw),
        k = Math.min(3.5, j * 0.45);
      s.ptr = jepit(s.ptr + (S * nx - C * nz) * k, -5, 5);
      s.rlr = jepit(s.rlr + (C * nx + S * nz) * k, -5, 5);
      s.bentur = Math.max(s.bentur, Math.min(1, j / 8));
      s.pulih = Math.max(s.pulih, Math.min(0.5, j * 0.09));
    }
    function geser(thTurun) {
      if (s.didorong) {
        s.px += s.vx * H;
        s.pz += s.vz * H;
        s.py = Math.max(s.py + s.vy * H, tinggi(s.px, s.pz) + KAKI);
        return;
      } // sedang disapu kereta: benturan biasa menunggu sampai bebas
      if (!bebasOk) {
        // dilepas di dalam bangunan (misal dari terbang otomatis): naik pelan sampai keluar
        if (raba(s.px, s.py, s.pz, s.py - KAKI) || s.py - KAKI < s.lantai - 0.02) {
          const t = bawahDek && kolong() ? -1 : 1;
          s.py += 3 * t * H;
          s.vx *= 0.98;
          s.vz *= 0.98;
          s.vy = 3 * t;
          kunciY = true;
          s.ry = s.py + 0.5 * t;
          s.rx = s.px;
          s.rz = s.pz;
          kunciXZ = true;
          return;
        }
        bebasOk = true;
      }
      const k = s.py - KAKI;
      let x = s.px + s.vx * H,
        y = s.py + s.vy * H,
        z = s.pz + s.vz * H;
      s.sentuh = Math.max(0, s.sentuh - H);
      if (raba(x, y, z, k)) {
        const bx = s.bx,
          bz = s.bz;
        if (s.vy > 0 && !raba(x, s.py, z, k)) {
          s.vy = -0.3 * s.vy;
          s.vx *= 0.998;
          s.vz *= 0.998;
          s.ry = Math.min(s.ry, s.py - 0.3);
          s.py = y = s.py + s.vy * H;
          s.px = x;
          s.pz = z;
          raba(x, y, z, k);
          return;
        } // langit-langit (kolong jembatan): cuma laju naik yang tertahan, gerak mendatar jalan terus
        s.bx = bx;
        s.bz = bz;
        let nx = s.bx,
          nz = s.bz,
          l = Math.hypot(nx, nz);
        if (l < 0.02) {
          s.vy = -0.3 * Math.abs(s.vy);
          nx = -s.vx;
          nz = -s.vz;
          l = Math.hypot(nx, nz);
          if (l > 0.5) {
            const f = 0.3 / l;
            s.vx = nx * f;
            s.vz = nz * f;
          }
          s.ry = Math.min(s.ry, s.py - 0.3);
        } // langit-langit atau benda bergerak
        else {
          nx /= l;
          nz /= l;
          const vn = s.vx * nx + s.vz * nz;
          if (vn < 0) {
            const e = Math.min(1.6, -vn * 0.3);
            s.vx += (e - vn) * nx;
            s.vz += (e - vn) * nz;
            if (vn < -0.4) hentak(-vn, nx, nz);
          }
          ingatDinding(nx, nz);
          s.rx = s.px + nx * 0.15;
          s.rz = s.pz + nz * 0.15;
        }
        x = s.px + s.vx * H;
        z = s.pz + s.vz * H;
        y = s.py + s.vy * H;
        if (raba(x, y, z, k)) {
          // masih terhalang (sudut, atau terjepit dua batang): coba meluncur di satu sumbu. Laju yang tidak terpakai harus hilang, kalau tidak drone menempel sambil lajunya terus naik
          const X = x,
            Z = z,
            vx = s.vx,
            vz = s.vz;
          if (Math.abs(vx) > Math.abs(vz) ? !raba(X, y, s.pz, k) : false) {
            z = s.pz;
            s.vz = 0;
          } else if (!raba(s.px, y, Z, k)) {
            x = s.px;
            s.vx = 0;
          } else if (!raba(X, y, s.pz, k)) {
            z = s.pz;
            s.vz = 0;
          } else {
            x = s.px;
            z = s.pz;
            s.vx *= -0.2;
            s.vz *= -0.2;
            if (raba(x, y, z, k)) {
              y = s.py;
              if (raba(x, y, z, k)) bebasOk = false;
            }
          }
          const j = Math.hypot(s.vx - vx, s.vz - vz);
          if (j > 0.4) hentak(j, (s.vx - vx) / j, (s.vz - vz) / j);
        }
      }
      if (y - KAKI < s.lantai) {
        y = s.lantai + KAKI;
        let nx = 0,
          ny = 1,
          nz = 0;
        if (s.tanah >= s.hal) {
          nx = (tinggi(x - 0.3, z) - tinggi(x + 0.3, z)) / 0.6;
          nz = (tinggi(x, z - 0.3) - tinggi(x, z + 0.3)) / 0.6;
          const l = 1 / Math.sqrt(nx * nx + nz * nz + 1);
          nx *= l;
          nz *= l;
          ny = l;
        }
        const vn = s.vx * nx + s.vy * ny + s.vz * nz;
        if (vn < 0) {
          const e = vn < -0.7 ? Math.min(1.2, -vn * 0.25) : 0;
          s.vx += (e - vn) * nx;
          s.vy += (e - vn) * ny;
          s.vz += (e - vn) * nz;
          if (vn < -0.9) hentak(-vn, nx * 0.6, nz * 0.6);
        }
        const f = Math.exp(-3 * H);
        s.vx *= f;
        s.vz *= f;
        s.sentuh = 0.1;
        if (thTurun && s.vx * s.vx + s.vz * s.vz < 1.2) {
          darat = true;
          s.vx = s.vy = s.vz = 0;
        } else if (!thTurun) {
          s.ry = Math.max(s.ry, y + 0.45);
          kunciY = true;
        }
      }
      s.px = x;
      s.py = y;
      s.pz = z;
    }

    // ---------- satu langkah 1/240 s ----------
    function langkahTetap(otomatis) {
      s.t += H;
      const t = s.t,
        rem = remSampai,
        manual = !otomatis && !tahap;
      m = MODE[NAMA[iMode]];
      s.lm += jepit(m.laju - s.lm, -5 * H, 14 * H);
      s.pulih = Math.max(0, s.pulih - H);
      s.bentur = Math.max(0, s.bentur - H * 1.6);
      nyata = !!jatuh && !otomatis && jatuh.siap();
      if (dorong && !nyata) sapu();
      if (darat && s.td > 0) {
        raba(s.px, s.py, s.pz, s.py - KAKI);
        if (s.py - KAKI - s.lantai > 0.08) {
          darat = false;
          kunciY = true;
          s.ry = s.py;
        }
      } // tempat mendarat pergi (atap kereta): terbang lagi
      const S = Math.sin(s.yaw),
        C = Math.cos(s.yaw),
        h = s.py - KAKI - s.lantai,
        dekat = jepit(1 - h, 0, 1),
        lemah = 1 - jepit(s.pulih * 2.2, 0, 0.85);
      let vx = 0,
        vy = 0,
        vz = 0,
        yr = 0,
        thTurun = false,
        turunMaks = m.turun;
      // angin lembut: dasar + hembusan, arah berkisar pelan, reda dekat tanah
      const hb =
          0.55 * Math.sin(t * 0.37 + 1) + 0.3 * Math.sin(t * 0.93 + 2.1) + 0.15 * Math.sin(t * 2.3 + 0.4),
        wa = 0.7 + 0.35 * Math.sin(t * 0.05) + 0.2 * Math.sin(t * 0.21 + 1.7),
        wk = angin * (1 + 0.45 * hb) * jepit(0.25 + h / 9, 0.25, 1);
      s.wx = Math.sin(wa) * wk;
      s.wz = -Math.cos(wa) * wk;
      s.wy = angin * 0.05 * Math.sin(t * 0.71 + 0.9);
      if (manual) {
        const a = u[2] * lemah * s.lm,
          b = u[3] * lemah * s.lm;
        vx = S * a + C * b;
        vz = -C * a + S * b;
        yr = u[1] * m.putar;
        if (Math.abs(u[2]) + Math.abs(u[3]) > 0.004) kunciXZ = false;
        else {
          if (!kunciXZ && s.vx * s.vx + s.vz * s.vz < 0.12) {
            kunciXZ = true;
            s.rx = s.px + s.vx / m.kp;
            s.rz = s.pz + s.vz / m.kp;
          }
          if (kunciXZ) {
            tahanXZ(t);
            vx = s.hx;
            vz = s.hz;
          }
        }
        if (Math.abs(u[0]) > 0.004) {
          kunciY = false;
          vy = u[0] * (u[0] > 0 ? m.naik : m.turun);
          thTurun = u[0] < -0.15;
        } else if (tugas !== 3) {
          if (!kunciY && Math.abs(s.vy) < 0.25) {
            kunciY = true;
            s.ry = s.py + s.vy * 0.22;
          }
          if (kunciY) vy = tahanY(t);
        }
        if (tugas === 2) {
          if (u[0] > 0.1) tugas = 0;
          else if (darat) tugas = 0;
          else {
            kunciY = false;
            vy = -1.4;
            thTurun = true;
          }
        }
        if (lepasDulu && Math.abs(u[2]) + Math.abs(u[3]) < 0.05) lepasDulu = false; // stik yang masih tertahan sejak pulang otomatis tidak menerbangkannya lagi
        if (darat) {
          const mau =
            u[0] > 0.06 ? 1 : tugas === 1 || (!lepasDulu && Math.abs(u[2]) + Math.abs(u[3]) > 0.3) ? 2 : 0; // motor yang mati berputar dulu sebentar sebelum terangkat
          if (!mau || u[0] < -0.2) tM = tugas = 0;
          else {
            if (!tM) tM = s.td > 1.6 ? 1e-6 : 9;
            s.td = 0;
            if ((tM += H) > (mau === 1 ? 0.8 : 1.2)) {
              darat = false;
              tM = 0;
              tugas = mau === 2 ? 3 : 0;
              kunciY = false;
              s.ry = s.py + 1.2;
            }
          }
        } else if (tugas === 3) {
          if (Math.abs(u[0]) > 0.1) tugas = 0;
          else {
            vy = jepit((s.ry - s.py) * 2.2, 0, 0.9);
            if (s.ry - s.py < 0.04) {
              tugas = 0;
              kunciY = true;
            }
          }
        } // naik sendiri ke 1,2 m      // pemula yang cuma menekan panah tetap lepas landas ke 1,2 m
      } else if (otomatis) {
        kunciXZ = kunciY = darat = false;
        const ex = jalan.x - s.px,
          ey = jalan.y - s.py,
          ez = jalan.z - s.pz;
        vx = jalan.vx + ex * 0.9;
        vz = jalan.vz + ez * 0.9;
        vy = jepit(jalan.vy + ey * 1.4, -3, 4);
        const l = Math.hypot(vx, vz),
          q = MODE.cepat.laju;
        if (l > q) {
          vx *= q / l;
          vz *= q / l;
        }
        yr = jepit(sudut(jalan.yaw - s.yaw) * 2.2, -2, 2);
        m = MODE.cepat;
        turunMaks = 3;
        if (dd[0].ada || dd[1].ada) vy = 2.5;
      } else {
        m = MODE.normal;
        const ex = rumah.x - s.px,
          ez = rumah.z - s.pz,
          d = Math.hypot(ex, ez),
          arah = Math.atan2(ex, -ez);
        s.tP += H;
        kunciY = false;
        if (tahap === 5) {
          const a = keluar.x - s.px,
            b = keluar.z - s.pz,
            l = Math.hypot(a, b),
            v = Math.min(4, Math.sqrt(2 * l), l * 1.2) / Math.max(0.01, l);
          vx = a * v;
          vz = b * v;
          vy = jepit((keluar.y - s.py) * 1.2, -1, 1);
          if (l < 0.5 && s.vx * s.vx + s.vz * s.vz < 0.4) {
            tahap = 2;
            s.rx = s.px;
            s.rz = s.pz;
          } else if (s.tP > 25) {
            tahap = 1;
            s.tP = 0;
          }
        } // geser keluar dari kolong, setinggi sekarang
        else if (tahap === 1) {
          if (s.vx * s.vx + s.vz * s.vz < 0.4 && s.tP > 0.4) {
            tahap = 2;
            s.rx = s.px;
            s.rz = s.pz;
          }
        } // rem dulu
        else if (tahap === 2) {
          tahanXZ(t);
          vx = s.hx;
          vz = s.hz;
          vy = jepit((s.aman - s.py) * 1.2, -1, 2.5);
          if (d > 1.5) yr = jepit(sudut(arah - s.yaw) * 2, -1.6, 1.6);
          if (Math.abs(s.aman - s.py) < 0.35 && (d < 1.5 || Math.abs(sudut(arah - s.yaw)) < 0.25)) tahap = 3;
        } else if (tahap === 3) {
          const v = Math.min(8, Math.sqrt(3.2 * d), d * 0.9),
            q = 1 / Math.max(0.01, d);
          vx = ex * q * v;
          vz = ez * q * v;
          vy = jepit((s.aman - s.py) * 1.2, -1, 2);
          if (d > 3) yr = jepit(sudut(arah - s.yaw) * 2, -1.6, 1.6);
          if (d < 0.3 && s.vx * s.vx + s.vz * s.vz < 0.2) {
            tahap = 4;
            s.rx = rumah.x;
            s.rz = rumah.z;
          }
        } else {
          s.rx = rumah.x;
          s.rz = rumah.z;
          tahanXZ(t);
          vx = s.hx;
          vz = s.hz;
          vy = -2.4;
          turunMaks = 2.4;
          thTurun = true;
          yr = jepit(sudut(rumah.yaw - s.yaw) * 1.6, -1, 1);
          if (darat) selesaiPulang();
        }
        if (tahap && tahap < 4 && (dd[0].ada || dd[1].ada)) {
          vy = 2.5;
          s.aman = Math.max(s.aman, s.py + 1);
        }
      }
      if (manual && !rem) {
        const a = vx - s.cx,
          b = vz - s.cz,
          l = Math.hypot(a, b),
          q = l > m.sl * H ? (m.sl * H) / l : 1;
        vx = s.cx += a * q;
        vz = s.cz += b * q;
      } else {
        s.cx = rem ? s.vx * 0.5 : s.vx;
        s.cz = rem ? s.vz * 0.5 : s.vz;
      }
      // batas daerah, langit-langit terbang, dan dinding menahan laju secara halus
      vx = tepi(vx, s.px);
      vz = tepi(vz, s.pz);
      if (manual) vy = Math.min(vy, Math.max(-0.5, (langit - s.py + s.tanah) * 0.6));
      if (vy < 0) vy = Math.max(vy, -Math.min(turunMaks, Math.max(0.12, h * 0.8)));
      for (let i = 0; i < 2; i++) {
        const d = dd[i];
        if (!d.ada) continue;
        if (!(halang(s.px - d.nx * (RJ + 0.4), s.pz - d.nz * (RJ + 0.4), s.py + KEPALA) > s.py - KAKI)) {
          d.ada = false;
          continue;
        }
        const q = (0.2 - (s.px - d.cx) * d.nx - (s.pz - d.cz) * d.nz) * 1.6,
          n = vx * d.nx + vz * d.nz;
        if (n < q) {
          vx += (q - n) * d.nx;
          vz += (q - n) * d.nz;
        }
      }
      if (darat) {
        s.vx = s.vy = s.vz = 0;
        yr = 0;
        s.td += H;
      } else s.td = 0; // 1,6 detik setelah mendarat motor berhenti, seperti aslinya
      // laju yang diminta -> percepatan -> kemiringan. gx..gz = taksiran gangguan (angin, efek tanah) yang dipelajari pelan, jadi hembusan tetap terasa sedikit
      const vv = Math.hypot(s.vx, s.vz),
        dm = hambat(vv),
        ngerem = vx * vx + vz * vz < vv * vv * 0.5,
        kp = rem ? 2.8 : m.kp;
      let ex = kp * (vx - s.vx),
        ez = kp * (vz - s.vz);
      if (manual && !rem && m.ks && !kunciXZ && !dd[0].ada && !dd[1].ada) {
        // searah gerak: gas landai, rem rata seperti aslinya; menyamping (belok) tetap kp supaya tidak melebar
        const vq = Math.hypot(vx, vz),
          pakaiV = vv > 0.6,
          q = pakaiV ? 1 / vv : vq > 0.01 ? 1 / vq : 0,
          hx = (pakaiV ? s.vx : vx) * q,
          hz = (pakaiV ? s.vz : vz) * q,
          dx = vx - s.vx,
          dz = vz - s.vz,
          e = dx * hx + dz * hz,
          aw = Math.exp(-vv / m.vw),
          a =
            e > 0
              ? Math.min(e * (m.ks + (m.kw - m.ks) * aw), m.ka + (m.kg - m.ka) * aw)
              : Math.max(e * m.kr, -m.kb);
        ex = kp * (dx - e * hx) + a * hx;
        ez = kp * (dz - e * hz) + a * hz;
      }
      let ax = ex + dm * s.vx - s.gx,
        az = ez + dm * s.vz - s.gz;
      const mm = G * Math.tan(rem ? 32 * DR : ngerem ? m.rem : m.miring),
        l = Math.hypot(ax, az);
      if (l > mm) {
        ax *= mm / l;
        az *= mm / l;
      }
      const goyah = darat
          ? 0
          : (0.0035 + 0.011 * dekat + 0.008 * jepit(-s.vy - 1, 0, 2) + 0.02 * s.daun) * (angin > 0 ? 1 : 0),
        tp = darat
          ? 0
          : Math.atan((ax * S - az * C) / G) + goyah * (Math.sin(t * 5.3) + 0.7 * Math.sin(t * 8.9 + 1.3)),
        tr = darat
          ? 0
          : Math.atan((ax * C + az * S) / G) +
            goyah * (Math.sin(t * 4.7 + 0.6) + 0.7 * Math.sin(t * 9.7 + 2.2));
      if (nyata) {
        // benturan nyata: perintah yang sama diberikan ke jatuh.js; benar = ia yang memegang gerak
        pj.tp = tp;
        pj.tr = tr;
        pj.vy = vy;
        pj.yr = yr;
        pj.av = m.av;
        pj.at = manual ? m.at || 0 : 0;
        pj.ak = m.ak;
        pj.W = m.w;
        pj.lm = rem ? 220 * DR : m.lm;
        pj.naik = manual ? u[0] : 0;
        pj.tugas = manual && (tugas === 1 || tugas === 3);
        pj.turun = thTurun;
        pj.darat = darat;
        if (jatuh.langkah(s, pj, H)) {
          darat = false;
          if (tugas === 1 && jatuh.motor) {
            tugas = 3;
            s.ry = s.py + 1.2;
          }
          if (jatuh.goncang || !jatuh.motor) {
            kunciXZ = false;
            if (!pj.tugas) kunciY = false;
            s.cx = s.vx;
            s.cz = s.vz;
          }
          if (!jatuh.motor) {
            if (tahap) jatuh.jatuh || tahap !== 4 ? batalPulang() : selesaiPulang();
            if (tugas === 2) tugas = 0;
          }
          gimbalGerak();
          return;
        }
        if (jatuh.serahDarat) {
          darat = true;
          s.td = 9;
          s.vx = s.vy = s.vz = s.yr = s.ptr = s.rlr = 0;
          tM = tugas = 0;
        }
      }
      const W = m.w,
        lm = rem ? 220 * DR : m.lm;
      let ap = W * W * (tp - s.pt) - 1.75 * W * s.ptr,
        ar = W * W * (tr - s.rl) - 1.75 * W * s.rlr;
      ap = jepit(ap, -45, 45);
      ar = jepit(ar, -45, 45);
      const p0 = s.ptr,
        r0 = s.rlr;
      s.ptr += ap * H;
      s.rlr += ar * H;
      if (Math.abs(s.ptr) > lm) s.ptr += (Math.sign(s.ptr) * lm - s.ptr) * 25 * H;
      if (Math.abs(s.rlr) > lm) s.rlr += (Math.sign(s.rlr) * lm - s.rlr) * 25 * H;
      s.pt = jepit(s.pt + s.ptr * H, -0.75, 0.75);
      s.rl = jepit(s.rl + s.rlr * H, -0.75, 0.75);
      ap = (s.ptr - p0) / H;
      ar = (s.rlr - r0) / H;
      const lambat = yr * s.yr >= 0 && Math.abs(yr) < Math.abs(s.yr),
        ak = lambat ? m.ak * 0.55 : m.ak,
        ya = jepit((yr - s.yr) * (lambat ? 12 : 8), -ak, ak);
      s.yr += ya * H;
      s.yaw += s.yr * H;
      // daya angkat: laju tegak yang diminta, dibagi kemiringan, lalu lewat lembam motor
      const cp = Math.cos(s.pt),
        cr = Math.cos(s.rl),
        ayM = jepit(5 * (vy - s.vy), manual && m.at && vy < -0.1 && s.vy < 0.3 ? -m.at : -m.av, m.av),
        Tt = darat ? (s.td > 1.6 ? 0 : G * 0.1) : jepit((G + ayM - s.gy) / (cp * cr), G * 0.3, G * 1.85);
      s.T += ((Tt - s.T) * H) / 0.055;
      if (!darat) {
        const rx = s.vx - s.wx,
          rz = s.vz - s.wz,
          dr = hambat(Math.hypot(rx, rz)),
          tanah = 1 + 0.13 * dekat * dekat,
          F = s.T * cp * Math.tan(s.pt) * cr,
          Rr = s.T * Math.sin(s.rl),
          kx = S * F + C * Rr,
          kz = -C * F + S * Rr,
          bx = kx - dr * rx,
          bz = kz - dr * rz,
          by = s.T * tanah * cp * cr - G - 0.4 * (s.vy - s.wy);
        s.gx += ((bx - (kx - dm * s.vx) - s.gx) * H) / 0.9;
        s.gz += ((bz - (kz - dm * s.vz) - s.gz) * H) / 0.9;
        s.gy += ((by - (s.T * cp * cr - G) - s.gy) * H) / 0.35;
        s.vx += bx * H;
        s.vy += by * H;
        s.vz += bz * H;
        if (tajuk) {
          s.daun += ((tajuk.di(s.px, s.py, s.pz) - s.daun) * H) / 0.06;
          if (s.daun > 0.004) {
            const v = Math.hypot(s.vx, s.vy, s.vz),
              q = Math.min(2.6 * s.daun, 14 / Math.max(v, 0.1)) * H;
            s.vx -= s.vx * q;
            s.vy -= s.vy * q;
            s.vz -= s.vz * q;
            s.bentur = Math.max(s.bentur, Math.min(0.35, v * s.daun * 0.04));
          }
        } // dedaunan: hambatan saja, tidak masuk taksiran angin supaya tidak terpelanting saat keluar
        geser(thTurun);
      } else {
        s.gx = s.gz = s.gy = 0;
        s.sentuh = 0.1;
        s.daun = 0;
      }
      if (!(Math.abs(s.px + s.py + s.pz + s.vx + s.vy + s.vz + s.pt + s.rl + s.yaw + s.T) < 1e7)) pulihNaN();
      // putaran tiap motor: kiri depan, kanan depan, kiri belakang, kanan belakang (urutan World.motors). Hidung turun = belakang lebih kencang
      const b = s.T / G,
        qp = ap * 0.006,
        qr = ar * 0.006,
        qy = ya * 0.012;
      s.tp += ((qp - s.tp) * H) / 0.03;
      s.tr += ((qr - s.tr) * H) / 0.03;
      s.ty += ((qy - s.ty) * H) / 0.03;
      const k = H / 0.045;
      s.m0 += (daya(b - s.tp + s.tr - s.ty) - s.m0) * k;
      s.m1 += (daya(b - s.tp - s.tr + s.ty) - s.m1) * k;
      s.m2 += (daya(b + s.tp + s.tr + s.ty) - s.m2) * k;
      s.m3 += (daya(b + s.tp - s.tr - s.ty) - s.m3) * k;
      gimbalGerak();
    }
    function gimbalGerak() {
      const gt = jepit(
        jepit(tk[8] - tk[9] + gu0 + guRc + rd, -1, 1) * 0.85,
        Math.max(-0.85, (-Math.PI / 2 - s.gim) * 7),
        Math.min(0.85, (20 * DR - s.gim) * 7),
      );
      s.gu += ((gt - s.gu) * H) / 0.07;
      s.gimr += ((s.gu - s.gimr) * H) / 0.05;
      s.gim = jepit(s.gim + s.gimr * H, -Math.PI / 2, 20 * DR);
    }
    // Benda bergerak menerjang: drone disingkirkan ke samping paling cepat 12 m/s, terbawa sedikit ke arah benda itu
    function sapu() {
      const o = terjang;
      s.tabrak = Math.max(0, s.tabrak - H);
      if (!dorong(s.px, s.py, s.pz, RJ, o)) {
        s.didorong = 0;
        return;
      }
      const a = Math.min(o.d + 0.01, 12 * H);
      s.px += o.x * a;
      s.pz += o.z * a;
      if (!s.tabrak) {
        s.vx = o.vx * 0.35 + o.x * 3.5;
        s.vz = o.vz * 0.35 + o.z * 3.5;
        s.vy = Math.max(s.vy, 1);
        darat = false;
        s.td = 0;
        hentak(7, o.x, o.z);
      }
      s.tabrak = 0.4;
      s.didorong = 1;
      bebasOk = true;
      kunciXZ = kunciY = false;
    }
    const daya = b => (darat && s.td > 1.6 ? 0 : PUTAR0 * Math.sqrt(jepit(b, 0.08, 3)));
    const geserX = t =>
        0.055 * Math.sin(t * 0.43 + 0.3) + 0.03 * Math.sin(t * 1.13 + 2) + 0.012 * Math.sin(t * 2.7),
      geserZ = t =>
        0.055 * Math.sin(t * 0.37 + 1.9) + 0.03 * Math.sin(t * 1.27 + 0.5) + 0.012 * Math.sin(t * 2.3 + 1),
      hoverY = t => 0.03 * Math.sin(t * 0.61 + 0.8) + 0.012 * Math.sin(t * 1.9 + 2.4);
    function tahanXZ(t) {
      let a = s.rx + geserX(t) - s.px,
        b = s.rz + geserZ(t) - s.pz;
      const l = Math.hypot(a, b);
      if (l > 1.5) {
        s.rx = s.px;
        s.rz = s.pz;
      }
      const k = 0.85 * Math.min(1, 1.5 / Math.max(l, 0.01));
      s.hx = a * k;
      s.hz = b * k;
    }
    const tahanY = t => jepit((s.ry + hoverY(t) - s.py) * 1.5, -1, 1.5);
    function tepi(v, p) {
      const a = (batas - p) * 0.5,
        b = (-batas - p) * 0.5;
      v = Math.min(v, a < 0 ? Math.max(-3, a) : a);
      return Math.max(v, b > 0 ? Math.min(3, b) : b);
    }
    function pulihNaN() {
      s.px = s.qx;
      s.py = s.qy;
      s.pz = s.qz;
      s.vx = s.vy = s.vz = s.ptr = s.rlr = s.pt = s.rl = s.yr = s.gx = s.gy = s.gz = s.gu = s.gimr = 0;
      s.yaw = angka(s.qyaw);
      s.T = G;
      s.m0 = s.m1 = s.m2 = s.m3 = PUTAR0;
      s.gim = angka(s.gim);
      kb1.fill(0);
      kb2.fill(0);
      sn.fill(0);
      kosongAntre();
    }

    // ---------- kolong jembatan (hanya kalau bawahDek) ----------
    // dek di atas kepala = tertinggi di titik itu lebih tinggi dari yang terlihat dari tinggi drone
    const keluar = { x: 0.5, y: 0.5, z: 0.5 },
      adaDek = (x, z, y) => halang(x, z, 1e9) > y + KEPALA && !(halang(x, z, y + KEPALA) > y - KAKI),
      bebasDek = (x, z, y) => {
        for (let i = 0; i < 9; i++) if (adaDek(x + CX[i] * 8, z + CZ[i] * 8, y)) return false;
        return true;
      };
    // terjepit di badan dek: benar kalau jalan turun lebih dekat daripada jalan naik
    function kolong() {
      const k = s.py - KAKI,
        naik = s.lantai - k;
      for (let d = 0.1; d < Math.min(6, naik); d += 0.1) {
        const y = s.py - d;
        if (y - KAKI <= tinggi(s.px, s.pz)) return false;
        let ok = true;
        for (let i = 0; i < 9 && ok; i++)
          if (halang(s.px + CX[i], s.pz + CZ[i], y + KEPALA) > y - KAKI) ok = false;
        if (ok) return true;
      }
      return false;
    }
    // jalan mendatar terpendek ke tempat yang atasnya terbuka: 24 arah, paling jauh 90 m, boleh naik turun sedikit
    function carikeluar() {
      if (bebasDek(s.px, s.pz, s.py)) return false;
      let bl = 1e9;
      for (const dy of [0, -2, 2, -5, -10]) {
        const y = s.py + dy;
        if ((dy && halang(s.px, s.pz, y + KEPALA) > y - KAKI) || y < tinggi(s.px, s.pz) + 1.5) continue;
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12,
            dx = Math.sin(a),
            dz = -Math.cos(a),
            hx = rumah.x - s.px,
            hz = rumah.z - s.pz,
            h = (dx * hx + dz * hz) / (Math.hypot(hx, hz) || 1);
          for (let l = 0.5; l < 90; l += 0.5) {
            const x = s.px + dx * l,
              z = s.pz + dz * l;
            if (Math.max(Math.abs(x), Math.abs(z)) > batas - 2 || y < tinggi(x, z) + 1.5) break;
            let ok = true;
            for (const w of [0, -0.5, 0.5])
              if (halang(x - dz * w, z + dx * w, y + KEPALA) > y - KAKI) ok = false;
            if (!ok) break;
            if (bebasDek(x, z, y)) {
              const n = l + 2 - 3 * h;
              if (n < bl) {
                bl = n;
                keluar.x = x + dx * 0.8;
                keluar.y = y;
                keluar.z = z + dz * 0.8;
              }
              break;
            }
          }
        }
        if (bl < 1e9) return true;
      }
      return false;
    }

    // ---------- pulang otomatis ----------
    const atas = (x, z) => {
      let a = tinggi(x, z);
      const b = halang(x, z, 1e9),
        c = tajuk ? tajuk.atas(x, z) : TANPA;
      if (b > a) a = b;
      return c > a ? c : a;
    };
    let balapan = false;
    function pulang() {
      if (balapan) return false;
      if (putus) {
        aksi?.('tolak', true);
        return false;
      }
      return mulaiPulang();
    } // tombol pulang: tidak sampai ke drone selama sinyal putus
    function mulaiPulang() {
      tugas = 0;
      if (tahap) {
        batalPulang();
        return false;
      }
      if (!rumah.ada || darat) return false;
      const ex = rumah.x - s.px,
        ez = rumah.z - s.pz,
        d = Math.hypot(ex, ez),
        n = Math.min(900, 4 + Math.ceil(d / 1.5));
      let a = TANPA;
      for (let i = 0; i <= n; i++) {
        const x = s.px + (ex * i) / n,
          z = s.pz + (ez * i) / n,
          q = d > 0.1 ? 1.2 / d : 0;
        a = Math.max(a, atas(x, z), atas(x - ez * q, z + ex * q), atas(x + ez * q, z - ex * q));
      }
      s.aman = Math.max(s.py, a + 5);
      if (d > 20) s.aman = Math.max(s.aman, tinggi(rumah.x, rumah.z) + 20);
      tahap = bawahDek && carikeluar() ? 5 : 1;
      s.tP = 0;
      siapAmbil = false;
      kunciXZ = false;
      aksi?.('pulang', true);
      return true;
    }
    function batalPulang() {
      if (!tahap) return;
      tahap = 0;
      kunciXZ = kunciY = false;
      aksi?.('pulang', false);
    }
    function selesaiPulang() {
      tahap = 0;
      lepasDulu = true;
      kunciXZ = kunciY = false;
      aksi?.('mendarat', true);
    }

    // ---------- satu bingkai ----------
    function pindah(D) {
      if (Math.abs(D.p.x - s.ox) + Math.abs(D.p.y - s.oy) + Math.abs(D.p.z - s.oz) < 3) return;
      tahap = 0;
      s.yr = s.gx = s.gy = s.gz = s.pulih = s.bentur = 0;
      kb1.fill(0);
      kb2.fill(0);
      sn.fill(0);
      kosongAntre();
    } // dipindah jauh (tombol ulang): sisa gerak lama dibuang
    function ambil(D) {
      // D diubah dari luar (ulang, pindah, terbang otomatis lama): lanjutkan dari sana tanpa sentakan
      s.px = s.qx = angka(D.p.x);
      s.py = s.qy = angka(D.p.y);
      s.pz = s.qz = angka(D.p.z);
      s.vx = s.qvx = angka(D.v.x);
      s.vy = s.qvy = angka(D.v.y);
      s.vz = s.qvz = angka(D.v.z);
      s.yaw = s.qyaw = angka(D.yaw);
      s.pt = s.qpt = angka(D.pitch);
      s.rl = s.qrl = angka(D.roll);
      s.cx = s.vx;
      s.cz = s.vz;
      s.ptr = s.rlr = 0;
      bebasOk = kunciXZ = kunciY = darat = false;
      dd[0].ada = dd[1].ada = false;
      if (jatuh) jatuh.pindah();
      raba(s.px, s.py, s.pz, s.py - KAKI);
    }
    function simpan(D) {
      s.ox = D.p.x;
      s.oy = D.p.y;
      s.oz = D.p.z;
      s.ow = D.yaw;
      s.ovx = D.v.x;
      s.ovy = D.v.y;
      s.ovz = D.v.z;
    }
    const berubah = D =>
      !(
        D.p.x === s.ox &&
        D.p.y === s.oy &&
        D.p.z === s.oz &&
        D.yaw === s.ow &&
        D.v.x === s.ovx &&
        D.v.y === s.ovy &&
        D.v.z === s.ovz
      );
    // ---------- hubungan radio: melemah di dekat batas peta, putus di batas, lalu pulang sendiri ----------
    // putus = drone tidak menerima stik, rem, dan tombol; mengerem dan melayang TUNGGU detik, lalu pulang otomatis (RTH). Tersambung lagi sesudah SAMBUNG m di dalam batas; pulangnya tetap jalan sampai diambil alih
    const PUTUS = 25,
      SAMBUNG = 50,
      LEMAH = 90,
      TUNGGU = 3;
    let putus = false,
      tPutus = 0;
    function hubungan(dt, otomatis) {
      // dipanggil di langkah tetap, jadi hasilnya sama di semua fps
      const k = keadaan,
        sisa = batas - Math.max(Math.abs(s.px), Math.abs(s.pz)),
        diam = darat || !!(jatuh && jatuh.aktif);
      if (otomatis || balapan || opsi.radio === false) {
        putus = false;
        k.mutu = 1;
      } else {
        k.mutu = jepit((sisa - PUTUS) / (LEMAH - PUTUS), 0, 1);
        if (!putus && sisa < PUTUS && !diam) {
          putus = true;
          tPutus = 0;
          rd = 0;
          remTk = false;
          aksi?.('putus', true);
        } else if (putus && (sisa > SAMBUNG || diam)) {
          putus = siapAmbil = false;
          aksi?.('sambung', true);
        }
        if (putus && (tPutus += dt) > TUNGGU && !tahap && tugas !== 2) mulaiPulang();
      }
      k.putus = putus;
      k.tPutus = putus ? tPutus : 0;
    }
    function langkah(dt, D) {
      tLangkah = performance.now();
      dt = jepit(angka(dt), 0, 0.1);
      if (!D.putaran) D.putaran = new Float32Array(4);
      if (D.gimbal === undefined) D.gimbal = s.gim;
      else if (D.gimbal !== s.og) s.gim = s.qg = jepit(angka(D.gimbal), -Math.PI / 2, 20 * DR);
      if (!rumah.ada || mintaUlang) {
        if (mintaUlang) {
          D.p.x = rumah.x;
          D.p.y = rumah.y;
          D.p.z = rumah.z;
          D.v.x = D.v.y = D.v.z = D.pitch = D.roll = 0;
          D.yaw = rumah.yaw;
        }
        mintaUlang = false;
        ulang(D);
      }
      if (!D.auto) jalan.ada = false;
      bacaGamepad(dt);
      bacaRemote();
      if (D.auto) hubungan(0, true);
      if (!putus) iMode = tk[11] || tk[12] || cepatGp ? 2 : modeDipilih;
      const rem = !putus && !!(tk[10] || remGp || remRc || remTk),
        lama = !!D.auto && !jalan.ada;
      if (rem && !remDipakai && tahap) batalPulang();
      remDipakai = rem;
      let isi = rem;
      for (let i = 0; i < 8; i++) if (tk[i]) isi = true;
      for (let i = 0; i < 4; i++)
        if (Math.abs(gp[i]) > 0.06 || Math.abs(st[i]) > 0.06 || Math.abs(rc[i]) > 0.06) isi = true;
      if (putus) isi = false;
      if (D.auto && (isi || tahap)) {
        D.auto = false;
        if (lama && berubah(D)) {
          const y = s.yr;
          ambil(D);
          s.yr = y;
        }
        jalan.ada = false;
      } else if (lama) {
        // main.js lama menulis D.p sendiri: cukup ikuti, hitung laju putar dan motor
        const y = dt > 0 ? jepit(sudut(D.yaw - s.yaw) / dt, -3, 3) : s.yr;
        ambil(D);
        s.yr = angka(y);
        s.m0 = s.m1 = s.m2 = s.m3 = PUTAR0 * 1.05;
        s.T = G;
        s.sisa = 0;
        hasil(D, 0, true);
        return;
      }
      if (tahap) {
        if (!isi) siapAmbil = true;
        else if (siapAmbil) batalPulang();
      } // sentuh tongkat = ambil alih dari pulang otomatis
      if (berubah(D)) {
        pindah(D);
        ambil(D);
      }
      s.sisa += dt;
      let n = 0;
      while (s.sisa >= H - 1e-9 && n++ < 26) {
        s.sisa -= H;
        s.qx = s.px;
        s.qy = s.py;
        s.qz = s.pz;
        s.qvx = s.vx;
        s.qvy = s.vy;
        s.qvz = s.vz;
        s.qyaw = s.yaw;
        s.qpt = s.pt;
        s.qrl = s.rl;
        s.qg = s.gim;
        if (!D.auto) hubungan(H, false);
        haluskan(rem && !putus);
        langkahTetap(!!D.auto && jalan.ada);
      }
      if (s.sisa < 0) s.sisa = 0;
      hasil(D, Math.min(1, s.sisa / H), false);
    }
    function hasil(D, a, lama) {
      if (!lama) {
        D.p.x = s.qx + (s.px - s.qx) * a;
        D.p.y = s.qy + (s.py - s.qy) * a;
        D.p.z = s.qz + (s.pz - s.qz) * a;
        D.v.x = s.qvx + (s.vx - s.qvx) * a;
        D.v.y = s.qvy + (s.vy - s.qvy) * a;
        D.v.z = s.qvz + (s.vz - s.qvz) * a;
        D.yaw = s.qyaw + (s.yaw - s.qyaw) * a;
        D.pitch = s.qpt + (s.pt - s.qpt) * a;
        D.roll = s.qrl + (s.rl - s.qrl) * a;
      }
      D.gimbal = s.qg + (s.gim - s.qg) * a;
      s.og = D.gimbal;
      D.mode = NAMA[iMode];
      const q = D.putaran;
      q[0] = s.m0;
      q[1] = s.m1;
      q[2] = s.m2;
      q[3] = s.m3;
      simpan(D);
      const k = keadaan,
        ex = rumah.x - D.p.x,
        ez = rumah.z - D.p.z;
      k.mode = D.mode;
      k.kecepatan = Math.hypot(D.v.x, D.v.z);
      k.naik = D.v.y;
      k.tinggi = Math.max(0, D.p.y - KAKI - s.lantai);
      k.tinggiRumah = D.p.y - rumah.y;
      k.jarak = Math.hypot(ex, ez);
      k.arahRumah = sudut(Math.atan2(ex, -ez) - D.yaw);
      k.gimbal = D.gimbal / DR;
      k.angin = Math.hypot(s.wx, s.wz);
      k.arahAngin = sudut(Math.atan2(s.wx, -s.wz) - D.yaw);
      k.darat = darat || !!(jatuh && jatuh.diam);
      k.motor = jatuh && jatuh.aktif ? jatuh.motor : !darat || s.td <= 1.6;
      D.jatuh = k.jatuh = jatuh ? jatuh.status : 'utuh';
      k.celaka = !!jatuh && jatuh.celaka();
      k.mogok = k.celaka && !(jatuh.diam && jatuh.layak());
      D.sikap = jatuh ? jatuh.sikap(a) : null;
      D.rusak = jatuh ? jatuh.rusak : null;
      k.tugas = tugas & 1 ? 'naik' : tugas === 2 ? 'turun' : '';
      k.pulang = tahap > 0;
      k.rem = !putus && !!(tk[10] || remGp || remRc || remTk);
      k.tepi = Math.max(Math.abs(D.p.x), Math.abs(D.p.z)) > batas - 25;
      k.benturan = s.bentur;
      k.daun = s.daun;
      k.putaran = (s.m0 + s.m1 + s.m2 + s.m3) / (4 * PUTAR0);
      k.status = D.auto
        ? 'otomatis'
        : tahap
          ? tahap === 4
            ? 'mendarat'
            : 'pulang'
          : darat
            ? 'mendarat'
            : k.rem
              ? 'rem'
              : k.kecepatan < 0.4 && Math.abs(k.naik) < 0.3
                ? 'melayang'
                : 'terbang';
    }
    function ulang(D) {
      if (jatuh) jatuh.ulang();
      D.v.x = D.v.y = D.v.z = 0;
      D.pitch = D.roll = 0;
      rumah.ada = true;
      rumah.x = D.p.x;
      rumah.y = D.p.y;
      rumah.z = D.p.z;
      rumah.yaw = D.yaw;
      tahap = tugas = tM = 0;
      lepasDulu = jalan.ada = false;
      ambil(D);
      s.yr = s.sisa = s.gx = s.gy = s.gz = s.pulih = s.bentur = s.gu = s.gimr = 0;
      s.T = G;
      s.m0 = s.m1 = s.m2 = s.m3 = PUTAR0;
      s.gim = s.qg = D.gimbal = G0;
      s.og = G0;
      kb1.fill(0);
      kb2.fill(0);
      sn.fill(0);
      kosongAntre();
      s.lm = MODE[NAMA[modeDipilih]].laju;
      c.siap = false;
      simpan(D);
    }

    // ---------- kamera ----------
    // keluar = kamera Babylon (position, rotation, fov) atau objek serupa; keluar.sasaran {x,y,z} opsional = titik 6 m di depan. Arah lewat rotation [-tunduk, PI - yaw, 0] (Babylon 7.54 kanan memandang +z pada rotasi 0) supaya gimbal -90 derajat tetap benar.
    const c = {
      siap: false,
      fpv: false,
      ky: 0.5,
      kyv: 0.5,
      th: 0.5,
      thv: 0.5,
      hd: 0.5,
      hdv: 0.5,
      ex: 0.5,
      ey: 0.5,
      ez: 0.5,
      evx: 0.5,
      evy: 0.5,
      evz: 0.5,
      ly: 0.5,
      lyv: 0.5,
      lp: 0.5,
      lpv: 0.5,
      sp: 0.5,
      spv: 0.5,
      vx: 0.5,
      vy: 0.5,
      vz: 0.5,
      px: 0.5,
      py: 0.5,
      pz: 0.5,
      ang: 0.5,
      mx: 0.5,
      mxv: 0.5,
      my: 0.5,
      myv: 0.5,
      X: 0.5,
      V: 0.5,
      kx: 0.5,
      kyy: 0.5,
      kz: 0.5,
    };
    function pegas(x, v, ke, w, dt) {
      const a = x - ke,
        b = v + w * a,
        e = Math.exp(-w * dt);
      c.X = ke + (a + b * dt) * e;
      c.V = (v - w * b * dt) * e;
    } // pegas teredam kritis, penyelesaian tepat jadi tidak bergantung FPS
    const halangK = (x, z, y) => (nyata ? jatuh.lantai(x, z, y) : halang(x, z, y));
    function puncak(x, y, z) {
      let a = TANPA;
      for (let i = 0; i < 5; i++) {
        const X = x + (i === 1 ? 0.165 : i === 2 ? -0.165 : 0),
          Z = z + (i === 3 ? 0.165 : i === 4 ? -0.165 : 0),
          g = tinggi(X, Z),
          h = halangK(X, Z, y + KEPALA);
        if (g > a) a = g;
        if (h > a) a = h;
      }
      return a;
    }
    function muka(x, y, z, S, C) {
      for (let r = 0.1; r < 0.4; r += 0.04)
        for (let l = -0.15; l < 0.2; l += 0.15) {
          const X = x + S * r + C * l,
            Z = z - C * r + S * l;
          if (halangK(X, Z, y + KEPALA) > y + 0.06) return r;
        }
      return 1;
    } // jarak ke dinding di depan
    function alas(x, y, z, S, C) {
      let a = TANPA;
      for (let i = 0; i < 4; i++) {
        const r = i ? 0.16 : 0,
          l = i ? (i - 2) * 0.15 : 0,
          X = x + S * r + C * l,
          Z = z - C * r + S * l,
          g = tinggi(X, Z),
          h = halangK(X, Z, y + KEPALA);
        if (g > a) a = g;
        if (h > a && h <= y + 0.06) a = h;
      }
      return a;
    } // permukaan di bawah lensa
    const boleh = (P, V, dp, S, C, th, jr) =>
      lapang(P, V, 0, S, C, th, jr) && (!dp || lapang(P, V, dp, S, C, th, jr));
    function lapang(P, V, dp, S, C, th, jr) {
      const h = Math.cos(th) * jr,
        v = 0.178 - Math.sin(th) * jr;
      for (let j = 1; j <= 6; j++) {
        const q = j / 6,
          x = P.x + V.x * dp - S * h * q,
          y = P.y + V.y * dp + v * q,
          z = P.z + V.z * dp + C * h * q;
        if (puncak(x, y, z) + 0.17 * q > y) return false;
      }
      return true;
    }
    function kamera(D, dt, keluar, gaya) {
      const fpv = (gaya || keadaan.gaya) === 'fpv',
        P = D.p,
        V = D.v,
        O = keluar.position,
        A = keluar.rotation,
        T = keluar.sasaran,
        gim = D.gimbal ?? s.gim;
      dt = jepit(angka(dt), 0, 0.1);
      const snap =
        !c.siap || c.fpv !== fpv || Math.abs(P.x - c.px) + Math.abs(P.y - c.py) + Math.abs(P.z - c.pz) > 6;
      c.px = P.x;
      c.py = P.y;
      c.pz = P.z;
      c.fpv = fpv;
      c.siap = true;
      let x,
        y,
        z,
        yaw,
        th,
        fov = 0.92;
      if (fpv) {
        // lensa 9 cm di depan pusat. Bidang dekat kamera 16 cm: di depan dinding lensa mundur, di atas tanah atau atap lensa naik sedikit, supaya tidak terlihat tembus
        yaw = D.yaw;
        th = gim;
        if (snap) {
          c.mx = 0.09;
          c.my = c.mxv = c.myv = 0;
        }
        const S = Math.sin(yaw),
          C = Math.cos(yaw),
          ct = Math.cos(th),
          st = Math.abs(Math.sin(th)),
          mx = jepit(muka(P.x, P.y, P.z, S, C) - 0.24 * ct - 0.13 * st, -0.12, 0.09);
        if (mx < c.mx) {
          c.mx = mx;
          c.mxv = 0;
        } else {
          pegas(c.mx, c.mxv, mx, 7, dt);
          c.mx = c.X;
          c.mxv = c.V;
        }
        x = P.x + S * c.mx;
        z = P.z - C * c.mx;
        const my = Math.max(0, alas(x, P.y, z, S, C) + 0.17 * (th < 0 ? st : 0) + 0.088 * ct + 0.02 - P.y);
        if (my > c.my) {
          c.my = my;
          c.myv = 0;
        } else {
          pegas(c.my, c.myv, my, 9, dt);
          c.my = c.X;
          c.myv = c.V;
        }
        y = P.y + c.my;
      } else {
        const Sy = Math.sin(D.yaw),
          Cy = Math.cos(D.yaw),
          laju = jepit(Math.hypot(V.x, V.z) / 13, 0, 1.15),
          sisi = jepit((V.x * Cy + V.z * Sy) * 0.016, -0.15, 0.15),
          tegak = jepit(V.y * 0.022, -0.07, 0.07),
          tuju = jepit(-0.1205 + (gim - G0) * 0.7, -1.5, 0.12);
        if (snap) {
          c.ky = D.yaw;
          c.th = tuju;
          c.ly = sisi;
          c.lp = tegak;
          c.sp = laju;
          c.kyv =
            c.thv =
            c.hd =
            c.hdv =
            c.ex =
            c.ey =
            c.ez =
            c.evx =
            c.evy =
            c.evz =
            c.lyv =
            c.lpv =
            c.spv =
            c.ang =
              0;
          c.vx = V.x;
          c.vy = V.y;
          c.vz = V.z;
        }
        pegas(c.ky, c.kyv, D.yaw + s.yr * 0.1, 9, dt);
        c.ky = c.X;
        c.kyv = c.V;
        pegas(c.th, c.thv, tuju, 8, dt);
        c.th = c.X;
        c.thv = c.V;
        pegas(c.ly, c.lyv, sisi, 2.6, dt);
        c.ly = c.X;
        c.lyv = c.V;
        pegas(c.lp, c.lpv, tegak, 2.6, dt);
        c.lp = c.X;
        c.lpv = c.V;
        pegas(c.sp, c.spv, laju, 2.2, dt);
        c.sp = c.X;
        c.spv = c.V;
        // kamera tertinggal sebentar saat dipercepat lalu menyusul; pada laju tetap jaraknya tetap
        pegas(c.ex, c.evx - (V.x - c.vx) * 0.8, 0, 6.5, dt);
        c.ex = jepit(c.X, -0.4, 0.4);
        c.evx = c.V;
        pegas(c.ey, c.evy - (V.y - c.vy) * 0.8, 0, 6.5, dt);
        c.ey = jepit(c.X, -0.25, 0.25);
        c.evy = c.V;
        pegas(c.ez, c.evz - (V.z - c.vz) * 0.8, 0, 6.5, dt);
        c.ez = jepit(c.X, -0.4, 0.4);
        c.evz = c.V;
        c.vx = V.x;
        c.vy = V.y;
        c.vz = V.z;
        const S = Math.sin(c.ky),
          C = Math.cos(c.ky),
          jr = 1.027 + 0.55 * c.sp;
        const dp = puncak(P.x + V.x * 0.25, P.y + V.y * 0.25, P.z + V.z * 0.25) < P.y + V.y * 0.25 ? 0.25 : 0;
        let hd = 0,
          ada = false;
        for (let k = 0; k < 9 && !ada; k++) {
          hd = ((-1.5708 - c.th) * k) / 8;
          ada = boleh(P, V, dp, S, C, c.th + hd, jr);
        }
        for (let k = 1; k < 7 && !ada; k++) {
          hd = ((0.35 - c.th) * k) / 6;
          ada = boleh(P, V, dp, S, C, c.th + hd, jr);
        } // terhalang: naik memutar ke atas drone; kalau di atas ada jembatan, turun ke belakang bawah
        if (snap) c.hd = hd;
        pegas(c.hd, c.hdv, hd, Math.abs(hd) > Math.abs(c.hd) ? 13 : 3, dt);
        c.hd = c.X;
        c.hdv = c.V;
        c.ang *= Math.exp(-4 * dt);
        let o = 0,
          ox = 0,
          oy = 0,
          oz = 0,
          b = 0;
        for (let k = 0; k < 9; k++) {
          // biasanya langsung lolos di k = 0; kalau pegas belum sempat, geser secukupnya ke sudut yang sudah pasti lapang
          const q = k / 8,
            a = 1 - q;
          o = jepit(c.th + c.hd + (hd - c.hd) * q, -1.5708, 0.35);
          const ho = Math.cos(o) * jr;
          ox = -S * ho + c.ex * a;
          oy = 0.178 - Math.sin(o) * jr + c.ey * a;
          oz = C * ho + c.ez * a;
          b = puncak(P.x + ox, P.y + oy, P.z + oz) + 0.14 - P.y - oy;
          if (b < 0.3) {
            if (k) c.hd = o - c.th;
            break;
          }
        }
        if (b >= 0.3) {
          ox *= 0.3;
          oz *= 0.3;
          oy = Math.min(oy, 0.04);
          b = 0;
          c.ang = 0;
        } // terjepit di semua arah: rapat ke drone, tidak pernah meloncat ke atas benda
        if (b > c.ang) c.ang = b;
        oy += c.ang;
        x = P.x + ox;
        y = P.y + oy;
        z = P.z + oz;
        yaw = c.ky + c.ly;
        th = o + c.lp;
        fov = 0.92 + 0.11 * c.sp;
      }
      th = jepit(th, -1.5706, 1.5);
      O.x = x;
      O.y = y;
      O.z = z;
      A.x = -th;
      A.y = Math.PI - yaw;
      A.z = 0;
      keluar.fov = fov;
      if (T) {
        const h = Math.cos(th) * 6;
        T.x = x + Math.sin(yaw) * h;
        T.y = y + Math.sin(th) * 6;
        T.z = z - Math.cos(yaw) * h;
      }
    }

    return {
      langkah,
      tongkat,
      niat,
      tuntunan,
      kamera,
      pulang,
      ulang,
      keadaan,
      arahPutar: [1, -1, -1, 1],
      // tombol lepas landas dan mendarat: naik sendiri ke 1,2 m, atau turun pelan di tempat. Tekan lagi = batal
      lomba(ya) {
        balapan = !!ya;
        if (ya) {
          batalPulang();
          tugas = 0;
        }
      }, // selama balapan: tanpa batas sinyal, pulang otomatis, dan tombol landas
      landas(paksa) {
        if (balapan) return 'batal';
        if (putus && !paksa) return 'putus';
        if (tahap) batalPulang();
        if (tugas) {
          tugas = 0;
          return 'batal';
        }
        const q = darat || !!(jatuh && jatuh.diam);
        if (jatuh && jatuh.diam && !jatuh.layak()) return 'patah';
        tugas = q ? 1 : 2;
        return q ? 'naik' : 'turun';
      },
      roda(v) {
        rd = jepit(angka(v), -1, 1);
      },
      rem(v) {
        remTk = !!v;
      },
      daratkan(D) {
        D.p.y = tinggi(D.p.x, D.p.z) + KAKI;
        raba(D.p.x, D.p.y, D.p.z, D.p.y - KAKI);
        D.p.y = s.lantai + KAKI;
        ulang(D);
        darat = true;
        s.td = 9;
        s.T = 0;
        s.m0 = s.m1 = s.m2 = s.m3 = 0;
      }, // mulai dari tanah, motor mati
      mode(n) {
        const i = NAMA.indexOf(n);
        if (i >= 0) modeDipilih = i;
        return NAMA[modeDipilih];
      },
      sasaran(x, y, z, vx, vy, vz, yaw) {
        jalan.ada = true;
        jalan.x = x;
        jalan.y = y;
        jalan.z = z;
        jalan.vx = vx;
        jalan.vy = vy;
        jalan.vz = vz;
        jalan.yaw = yaw;
      }, // terbang otomatis: drone mengejar titik ini dengan fisika yang sama (dipanggil tiap bingkai selama D.auto)
      rumah(x, z, yaw) {
        rumah.ada = true;
        rumah.x = x;
        rumah.z = z;
        rumah.y = tinggi(x, z);
        if (yaw !== undefined) rumah.yaw = yaw;
      },
      batal: batalPulang,
      remote(r) {
        remote = r;
      },
      benturan(j) {
        if (jatuh) {
          if (jatuh.aktif) s.pt = s.rl = s.ptr = s.rlr = s.yr = 0;
          jatuh.ulang();
        }
        jatuh = j || null;
        nyata = false;
      },
      pindah(D) {
        const { x, y, z, yaw } = rumah,
          ada = rumah.ada;
        ulang(D);
        if (ada) {
          rumah.x = x;
          rumah.y = y;
          rumah.z = z;
          rumah.yaw = yaw;
        }
      }, // terbang di letak baru, titik pulang tetap
      lanjut(D) {
        const a = jatuh && jatuh.titikUlang();
        if (!a) return false;
        const x = rumah.x,
          y = rumah.y,
          z = rumah.z,
          w = rumah.yaw;
        D.p.x = a.x;
        D.p.y = a.y;
        D.p.z = a.z;
        D.yaw = a.yaw;
        ulang(D);
        rumah.x = x;
        rumah.y = y;
        rumah.z = z;
        rumah.yaw = w;
        jatuh.tandai(a);
        return true;
      },
      aktif(ya) {
        aktif = !!ya;
        if (!aktif) netral();
      },
      angin(v) {
        angin = Math.max(0, angka(v));
      },
      buang() {
        for (const f of bersih) f();
        bersih.length = 0;
        netral();
      },
    };
  }
  // Kisi pencari dari larik tetap: isi[mulai[k] .. mulai[k+1]] = nomor benda yang menyentuh sel k. kotak(i, o) mengisi o = [x0, x1, z0, z1]
  function kisi(n, kotak, sel) {
    const o = [0, 0, 0, 0];
    let x0 = 1e9,
      z0 = 1e9,
      x1 = -1e9,
      z1 = -1e9;
    for (let i = 0; i < n; i++) {
      kotak(i, o);
      x0 = Math.min(x0, o[0]);
      x1 = Math.max(x1, o[1]);
      z0 = Math.min(z0, o[2]);
      z1 = Math.max(z1, o[3]);
    }
    if (!n) x0 = x1 = z0 = z1 = 0;
    while (((x1 - x0) * (z1 - z0)) / sel / sel > 1e6) sel *= 2;
    const w = Math.floor((x1 - x0) / sel) + 1,
      h = Math.floor((z1 - z0) / sel) + 1,
      mulai = new Int32Array(w * h + 1);
    const tiap = f => {
      for (let i = 0; i < n; i++) {
        kotak(i, o);
        for (let v = Math.floor((o[2] - z0) / sel); v <= Math.floor((o[3] - z0) / sel); v++)
          for (let u = Math.floor((o[0] - x0) / sel); u <= Math.floor((o[1] - x0) / sel); u++)
            f(v * w + u, i);
      }
    };
    tiap(k => mulai[k + 1]++);
    for (let k = 0; k < w * h; k++) mulai[k + 1] += mulai[k];
    const isi = new Int32Array(mulai[w * h]),
      ke = mulai.slice();
    tiap((k, i) => {
      isi[ke[k]++] = i;
    });
    return { x0, z0, w, h, per: 1 / sel, mulai, isi };
  }
  // Pembantu fungsi halangan. daftar: kotak {x,z,lebar,panjang,putar,atas,bawah?} (lebar searah [cos putar, sin putar], sama dengan peta.json) atau tiang {x,z,r,atas,bawah?}. bawah = sisi bawah jembatan, di bawahnya boleh lewat.
  function halangan(daftar, sel = 8) {
    const n = daftar.length,
      A = new Float64Array(n * 8);
    daftar.forEach((d, i) => {
      const p = d.putar || 0,
        tiang = d.r !== undefined;
      A.set(
        [
          d.x,
          d.z,
          tiang ? d.r : d.lebar / 2,
          tiang ? -1 : d.panjang / 2,
          Math.cos(p),
          Math.sin(p),
          d.atas,
          d.bawah ?? TANPA,
        ],
        i * 8,
      );
    });
    const { x0, z0, w, h, per, mulai, isi } = kisi(
      n,
      (i, o) => {
        const q = i * 8,
          R = A[q + 3] < 0 ? A[q + 2] : Math.hypot(A[q + 2], A[q + 3]);
        o[0] = A[q] - R;
        o[1] = A[q] + R;
        o[2] = A[q + 1] - R;
        o[3] = A[q + 1] + R;
      },
      sel,
    );
    const cari = (k, x, z, y) => {
      const b = mulai[k + 1];
      let t = -1;
      for (let q = mulai[k]; q < b; q++) {
        const o = isi[q] * 8,
          X = x - A[o],
          Z = z - A[o + 1];
        if ((t >= 0 && A[o + 6] <= A[t + 6]) || y + 0.11 < A[o + 7]) continue;
        if (
          A[o + 3] < 0
            ? X * X + Z * Z < A[o + 2] * A[o + 2]
            : Math.abs(X * A[o + 4] + Z * A[o + 5]) < A[o + 2] &&
              Math.abs(Z * A[o + 4] - X * A[o + 5]) < A[o + 3]
        )
          t = o;
      }
      return t;
    }; // mengembalikan nomor (bilangan bulat), supaya tidak ada angka pecahan yang dibungkus jadi benda di memori
    return (x, z, y = 1e9) => {
      const u = Math.floor((x - x0) * per),
        v = Math.floor((z - z0) * per);
      if (!(u >= 0 && v >= 0 && u < w && v < h)) return undefined;
      const k = v * w + u;
      if (mulai[k] === mulai[k + 1]) return undefined;
      const o = cari(k, x, z, y);
      return o < 0 ? undefined : A[o + 6];
    };
  }
  // Dedaunan besar. daftar: {x, y, z, r, t} = pusat tajuk, jari-jari mendatar, setengah tinggi. di = kerapatan 0..1 di satu titik, atas = puncak tajuk di atas titik itu
  function tajuk(daftar, sel = 8) {
    const n = daftar.length,
      A = new Float64Array(n * 5);
    daftar.forEach((d, i) => A.set([d.x, d.y, d.z, d.r, d.t], i * 5));
    const { x0, z0, w, h, per, mulai, isi } = kisi(
        n,
        (i, o) => {
          const q = i * 5,
            R = A[q + 3];
          o[0] = A[q] - R;
          o[1] = A[q] + R;
          o[2] = A[q + 2] - R;
          o[3] = A[q + 2] + R;
        },
        sel,
      ),
      cari = (x, z) => {
        const u = Math.floor((x - x0) * per),
          v = Math.floor((z - z0) * per);
        return u >= 0 && v >= 0 && u < w && v < h ? v * w + u : -1;
      };
    return {
      jumlah: n,
      di(x, y, z) {
        const k = cari(x, z);
        if (k < 0) return 0;
        let e = 0;
        for (let q = mulai[k], b = mulai[k + 1]; q < b; q++) {
          const o = isi[q] * 5,
            a = (x - A[o]) / A[o + 3],
            c = (z - A[o + 2]) / A[o + 3],
            d = (y - A[o + 1]) / A[o + 4],
            g = (1 - a * a - c * c - d * d) * 2.2;
          if (g > e) e = g;
        }
        return e < 1 ? e : 1;
      },
      atas(x, z) {
        const k = cari(x, z);
        let t = TANPA;
        if (k >= 0)
          for (let q = mulai[k], b = mulai[k + 1]; q < b; q++) {
            const o = isi[q] * 5,
              a = (x - A[o]) / A[o + 3],
              c = (z - A[o + 2]) / A[o + 3],
              g = 1 - a * a - c * c;
            if (g > 0) t = Math.max(t, A[o + 1] + A[o + 4] * Math.sqrt(g));
          }
        return t;
      },
    };
  }
  return { buat, halangan, tajuk, MODE, KAKI, RJ };
})();
