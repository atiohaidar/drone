// Suara drone, lingkungan alam, jalan, dan kereta.
// Drone, benturan, dan pip remote dibuat dari kode (angka hasil ukur rekaman GoPro 7).
// Kereta dua zona (lokomotif CC206 di kepala vs gerbong lurus/tikungan/decit di belakang),
// klakson S.35 terisolasi spektral (STFT Wiener), serta suasana alam & jalan (angin, sawah, burung, pinggir jalan)
// memakai 12 berkas audio jernih 128 kbps milik pemilik di aset/suara/ (diolah lewat alat/olah-suara.py).
// Master bus memakai high-shelf hangat + kompresor lem + limiter pengaman agar suara tidak pernah pecah.
// Selama berkas MP3 masih dimuat (atau gagal dimuat / o.tanpaBerkas), suara kereta dan angin otomatis memakai cadangan sintesis.
// Kerusakan: i.D.rusak[4] (urutan depan kanan, depan kiri, belakang kanan, belakang kiri) membuat dengung rotornya timpang;
// S.kejadian(e, D) = satu benturan {bagian, benda, keras 0..1, titik}, S.patah(motor, titik) = bilah retak, S.foto() = klik rana kamera.
// S = Suara.pasang({ kereta: KR, jalur: J, jalan, lokasi, suasana, dasar }); S.perbarui(dt, { D, K: keadaan kendali, mata, yaw, fpv, pemain, diam }) tiap bingkai.
// Baru berbunyi setelah pengguna menekan sesuatu. Tombol M = bisu.
window.Suara = (() => {
  const W0 = 1257,
    NB = 1 << 17,
    TP = Math.PI * 2,
    LOKO_P = 15.2; // rad/s melayang = 200 putaran/s = nada 400 Hz; LOKO_P = panjang lokomotif CC206 (m)
  const PITA = [40, 63, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 16000]; // kerapatan bising (dB per titik jendela Hann 8192 di 24 kHz) menurut frekuensi
  const BISING = {
    baling: [-20, -10, -2, 6, 10, 9, 11, 10, 8, 5, 2, -4, -15, -30],
    kereta: [30, 28, 35, 36, 31, 27.5, 22, 18, 12, 10, 4, -3, -9, -25],
    angin: [29, 27, 20, 13, 6, 1, -3, -8, -13, -18, -23, -32, -45, -60],
  };
  const HARM = [38, 27, 26, 22, 20, 20, 17, 15, 13, 12, 11, 10, 9, 8, 7, 6]; // tinggi harmonik 1..16 dari nada bilah (satuan sama)
  const KLAKSON = [
    [296, 21],
    [428, 30],
    [562, 22],
    [592, 17],
    [855, 25],
    [1280, 20],
    [1711, 14],
  ];
  const BERKAS_LOOP = [
    ['keretaLurus', 'kereta-lurus.mp3'],
    ['keretaTikung', 'kereta-tikungan.mp3'],
    ['keretaDecit', 'kereta-decit.mp3'],
    ['keretaLoko', 'kereta-loko.mp3'],
    ['alamAngin', 'alam-angin.mp3'],
    ['alamSawah', 'alam-sawah.mp3'],
    ['alamJalan', 'alam-jalan.mp3'],
  ];
  const BERKAS_SATU = [
    ['klaksonDekat', 'klakson-dekat.mp3'],
    ['klaksonSedang', 'klakson-sedang.mp3'],
    ['klaksonJauh1', 'klakson-jauh1.mp3'],
    ['klaksonJauh2', 'klakson-jauh2.mp3'],
    ['burung1', 'burung-1.mp3'],
  ];
  const BOBOT_JALAN = { tol: 1.0, cepat: 0.72, jalan: 0.42 };
  const amp = dB => Math.pow(10, dB / 20) / 2048;
  const jepit = (x, a, b) => (x < a ? a : x > b ? b : x);
  const halus = (e0, e1, x) => {
    const u = jepit((x - e0) / (e1 - e0), 0, 1);
    return u * u * (3 - 2 * u);
  };
  function balikFFT(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let b = n >> 1;
      for (; j & b; b >>= 1) j ^= b;
      j ^= b;
      if (i < j) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    for (let l = 2; l <= n; l <<= 1) {
      const a = TP / l,
        wr = Math.cos(a),
        wi = Math.sin(a);
      for (let i = 0; i < n; i += l) {
        let c = 1,
          s = 0;
        for (let k = 0, h = l >> 1; k < h; k++) {
          const p = i + k,
            q = p + h,
            x = re[q] * c - im[q] * s,
            y = re[q] * s + im[q] * c;
          re[q] = re[p] - x;
          im[q] = im[p] - y;
          re[p] += x;
          im[p] += y;
          const t = c * wr - s * wi;
          s = c * wi + s * wr;
          c = t;
        }
      }
    }
  }
  function bising(ctx, T, benih) {
    // bising berulang tanpa sambungan: spektrum hasil ukur, fase acak
    const fs = ctx.sampleRate,
      re = new Float64Array(NB),
      im = new Float64Array(NB);
    let r = benih,
      j = 0;
    for (let k = 1; k < NB / 2; k++) {
      const f = (k * fs) / NB;
      if (f < 30) continue;
      while (j < PITA.length - 2 && f > PITA[j + 1]) j++;
      const t = Math.min(1.3, Math.log(f / PITA[j]) / Math.log(PITA[j + 1] / PITA[j])),
        dB = T[j] + (T[j + 1] - T[j]) * t;
      const a = Math.sqrt((((2 * Math.pow(10, dB / 10)) / (12000 * 3072)) * fs) / NB);
      r = (Math.imul(r, 1664525) + 1013904223) | 0;
      const u = ((r >>> 8) + 1) / 16777217;
      r = (Math.imul(r, 1664525) + 1013904223) | 0;
      const v = ((r >>> 8) / 16777216) * TP,
        g = a * Math.sqrt(-Math.log(u));
      re[k] = g * Math.cos(v);
      im[k] = g * Math.sin(v);
    }
    balikFFT(re, im);
    const B = ctx.createBuffer(1, NB, fs),
      d = B.getChannelData(0);
    for (let i = 0; i < NB; i++) d[i] = re[i];
    return B;
  }

  // Buang padding awal/akhir hasil enkoder MP3 supaya mulai dan berhenti bersih
  function potongPadding(ctx, buf, potongS = 0.045) {
    const fs = buf.sampleRate,
      nCh = buf.numberOfChannels,
      len = buf.length;
    const trim = Math.min(Math.floor(potongS * fs), Math.floor(len * 0.2));
    const outLen = Math.max(1, len - trim * 2);
    const out = ctx.createBuffer(nCh, outLen, fs);
    for (let c = 0; c < nCh; c++) {
      const src = buf.getChannelData(c),
        dst = out.getChannelData(c);
      dst.set(src.subarray(trim, trim + outLen));
    }
    return out;
  }

  // Loop tanpa klik dengan equal-power crossfade (sin/cos) antara ujung dan awal
  function buatLoopHalus(ctx, buf, fadeS = 0.9) {
    const fs = buf.sampleRate,
      nCh = buf.numberOfChannels,
      len = buf.length;
    const trim = Math.min(Math.floor(0.06 * fs), Math.floor(len * 0.1));
    const trimmedLen = Math.max(16, len - trim * 2);
    const fadeN = Math.max(1, Math.min(Math.floor(fadeS * fs), Math.floor(trimmedLen * 0.25)));
    const outLen = trimmedLen - fadeN;
    const out = ctx.createBuffer(nCh, outLen, fs);
    for (let c = 0; c < nCh; c++) {
      const src = buf.getChannelData(c),
        dst = out.getChannelData(c);
      for (let i = 0; i < fadeN; i++) {
        const u = (i / fadeN) * (Math.PI * 0.5);
        dst[i] = src[trim + i] * Math.sin(u) + src[trim + outLen + i] * Math.cos(u);
      }
      for (let i = fadeN; i < outLen; i++) dst[i] = src[trim + i];
    }
    return out;
  }

  // Sampel polyline jalan (tol/cepat/jalan) setiap ~14 m ke larik datar [x, y, z, bobot, ...]
  function sampelJalan(daftar) {
    const out = [];
    if (!Array.isArray(daftar)) return out;
    for (const j of daftar) {
      const bobot = BOBOT_JALAN[j && j.jenis];
      const pts = j && j.titik;
      if (!bobot || !Array.isArray(pts) || pts.length < 2) continue;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i];
        const dx = b[0] - a[0],
          dy = b[1] - a[1],
          dz = b[2] - a[2];
        const seg = Math.hypot(dx, dz);
        const step = Math.max(1, Math.ceil(seg / 14));
        for (let k = 0; k < step; k++) {
          const f = k / step;
          out.push(a[0] + dx * f, a[1] + dy * f, a[2] + dz * f, bobot);
        }
      }
      const last = pts[pts.length - 1];
      out.push(last[0], last[1], last[2], bobot);
    }
    return out;
  }

  // Benturan menurut bahan. nada [Hz, kuat, lama gema s], bising [Hz tengah, Q, kuat, lama s], gebuk = dentum badan (Hz)
  const BAHAN = {
      keras: {
        nada: [
          [1900, 0.1, 0.03],
          [3300, 0.06, 0.02],
        ],
        bising: [2400, 0.7, 0.55, 0.035],
        gebuk: 165,
      },
      baja: {
        nada: [
          [523, 0.2, 0.55],
          [1391, 0.22, 0.42],
          [2647, 0.15, 0.28],
          [4170, 0.08, 0.16],
        ],
        bising: [3600, 0.8, 0.45, 0.025],
        gebuk: 210,
      },
      kayu: {
        nada: [
          [310, 0.34, 0.07],
          [742, 0.22, 0.045],
          [1480, 0.08, 0.03],
        ],
        bising: [1200, 0.8, 0.35, 0.03],
        gebuk: 150,
      },
      seng: {
        nada: [
          [212, 0.2, 0.4],
          [547, 0.2, 0.34],
          [983, 0.15, 0.28],
          [1765, 0.12, 0.2],
          [2930, 0.08, 0.14],
        ],
        bising: [2100, 0.5, 0.6, 0.16],
        gebuk: 110,
      },
      kabel: {
        nada: [
          [118, 0.3, 0.5],
          [239, 0.18, 0.36],
          [361, 0.1, 0.24],
        ],
        bising: [2800, 1.2, 0.22, 0.03],
        gebuk: 0,
      },
      daun: { nada: [], bising: [4200, 0.45, 0.42, 0.16], gebuk: 0 },
      tanah: { nada: [], bising: [520, 0.6, 0.55, 0.07], gebuk: 82 },
      air: {
        nada: [
          [410, 0.1, 0.1],
          [640, 0.07, 0.07],
        ],
        bising: [1500, 0.35, 0.75, 0.32],
        gebuk: 70,
      },
    },
    URUT = [1, 0, 3, 2]; // motor ke-n di D.putaran (kiri depan, kanan depan, kiri belakang, kanan belakang) -> nomor di D.rusak

  function pasang(o = {}) {
    const dasar = o.dasar || 'aset/suara/';
    const isKampus = o.lokasi === 'kampus',
      isAsli = o.suasana === 'asli';
    const titikJalan = sampelJalan(o.jalan);

    let ctx = null,
      bisu = false,
      siap = false,
      tutup = false,
      lalu = 0,
      tK = 0,
      tJ = 0,
      klaksonT = 0,
      wk = 0;
    let dLamaGerb = 1e9,
      dLamaLoko = 1e9,
      vRGerb = 0,
      vRLoko = 0;
    let trainRef = null,
      klApproachDone = false,
      klCooldown = 0,
      klAcakT = 20,
      klIdxDekat = 0,
      klIdxJauh = 0;
    const klLandmarkSet = new Set(),
      klAktif = [];
    let burungT = 6 + Math.random() * 8;
    const nada = [],
      bersih = [];
    const kt = {
      d: 1e9,
      dLoko: 1e9,
      dh: 1e9,
      v: 0,
      x: 0,
      y: 0,
      z: 0,
      lx: 0,
      ly: 0,
      lz: 0,
      hx: 0,
      hy: 0,
      hz: 0,
      ada: false,
      kurva: 0,
      jembatan: false,
      gua: 0,
      guaLoko: 0,
    };
    const jl = { d: 1e9, x: 0, z: 0, bobot: 0, ada: false };
    const aset = {};
    let utama, gD, gB, nB, gM, gEnv, gA, fA, gAnginAlam, fAnginAlam, gSawah, gJalan, fJalan, pJalan;
    let gKr, gKrProc, gKrLurus, gKrTikung, gKrDecit, gKrGua, fKrBridge, fKr, pKr, sKr, gR;
    let sKrLurus = null,
      sKrTikung = null,
      sKrDecit = null,
      sLk = null,
      sAnginAlam = null,
      sSawah = null,
      sJalan = null;
    let gLk,
      fLk,
      pLk,
      gKl,
      gKlBus,
      fKl,
      pKl,
      oKl = [],
      rodaT = 0,
      diamLama = false;

    const G = (v, ke) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(ke);
      return g;
    };
    const putar = (B, ke, laju = 1, acakMulai = true) => {
      const s = ctx.createBufferSource();
      s.buffer = B;
      s.loop = true;
      s.playbackRate.value = laju;
      s.connect(ke);
      const maxOffset = Math.max(0.01, Math.min(2, B.duration * 0.8));
      s.start(0, acakMulai ? Math.random() * maxOffset : 0);
      return s;
    };
    const panArah = (px, pz, M, yaw, maxPan, skalaJarak) => {
      const x = px - M.x,
        z = pz - M.z,
        l = Math.hypot(x, z) || 1;
      return (maxPan * Math.min(1, l / skalaJarak) * (x * Math.cos(yaw) + z * Math.sin(yaw))) / l;
    };
    const buatPanner = ke => {
      if (ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.connect(ke);
        return p;
      }
      const g = ctx.createGain();
      g.pan = { value: 0, setTargetAtTime() {} };
      g.connect(ke);
      return g;
    };
    const buatDelay = (dt, ke) => {
      if (ctx.createDelay) {
        const d = ctx.createDelay(0.5);
        d.delayTime.value = dt;
        d.connect(ke);
        return d;
      }
      return null;
    };

    function bangun(c) {
      ctx = c;
      // Master bus ramah telinga: high-shelf hangat -> kompresor lem -> limiter pengaman anti-pecah
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -1.5;
      if (limiter.knee) limiter.knee.value = 0;
      limiter.ratio.value = 20;
      if (limiter.attack) limiter.attack.value = 0.002;
      if (limiter.release) limiter.release.value = 0.06;
      limiter.connect(ctx.destination);

      const pres = ctx.createDynamicsCompressor();
      pres.threshold.value = -16;
      if (pres.knee) pres.knee.value = 18;
      pres.ratio.value = 4;
      if (pres.attack) pres.attack.value = 0.008;
      if (pres.release) pres.release.value = 0.18;
      pres.connect(limiter);

      const masterWarmth = ctx.createBiquadFilter();
      masterWarmth.type = 'highshelf';
      masterWarmth.frequency.value = 6500;
      masterWarmth.gain.value = -2.5;
      masterWarmth.connect(pres);

      utama = G(0, masterWarmth);

      // Bus drone
      gD = G(1, utama);
      const re = new Float32Array(17),
        im = new Float32Array(17);
      for (let h = 1; h <= 16; h++) {
        const f = h * 2.399;
        re[h] = amp(HARM[h - 1]) * Math.cos(f);
        im[h] = amp(HARM[h - 1]) * Math.sin(f);
      }
      const P = ctx.createPeriodicWave(re, im, { disableNormalization: true });
      for (let i = 0; i < 4; i++) {
        const os = ctx.createOscillator(),
          g = G(0, gD);
        os.setPeriodicWave(P);
        os.frequency.value = 400;
        os.connect(g);
        os.start();
        nada.push({ os, g, beda: [-0.021, 0.012, 0.027, -0.009][i], f1: 3.1 + i * 0.73, f2: 7.7 + i * 1.1 });
      }
      gB = G(0, gD);
      gM = G(1, gB);
      nB = putar(bising(ctx, BISING.baling, 11), gM);
      {
        const m = ctx.createOscillator(),
          md = G(0.3, gM.gain);
        m.frequency.value = 400;
        m.connect(md);
        m.start();
        nada.m = m;
      }

      // Bus lingkungan alam, angin, dan lalu lintas pinggir jalan spasial
      gEnv = G(1, utama);
      fA = ctx.createBiquadFilter();
      fA.type = 'lowpass';
      fA.frequency.value = 1800;
      fA.connect(gEnv);
      gA = G(0, fA);
      putar(bising(ctx, BISING.angin, 23), gA);
      fAnginAlam = ctx.createBiquadFilter();
      fAnginAlam.type = 'lowpass';
      fAnginAlam.frequency.value = 1600;
      fAnginAlam.connect(gEnv);
      gAnginAlam = G(0, fAnginAlam);
      gSawah = G(0, gEnv);
      pJalan = buatPanner(gEnv);
      fJalan = ctx.createBiquadFilter();
      fJalan.type = 'lowpass';
      fJalan.frequency.value = 1600;
      fJalan.connect(pJalan);
      gJalan = G(0, fJalan);

      // Zona 2 — Bus badan gerbong: resonansi jembatan (peaking) -> lowpass jarak/terowongan -> panner -> utama
      pKr = buatPanner(utama);
      fKr = ctx.createBiquadFilter();
      fKr.type = 'lowpass';
      fKr.frequency.value = 8000;
      fKr.connect(pKr);
      fKrBridge = ctx.createBiquadFilter();
      fKrBridge.type = 'peaking';
      fKrBridge.frequency.value = 175;
      fKrBridge.Q.value = 2.4;
      fKrBridge.gain.value = 0;
      fKrBridge.connect(fKr);
      gKr = G(0, fKrBridge);

      // Gema terowongan (send paralel ke pKr)
      gKrGua = G(0, pKr);
      const dKrGua = buatDelay(0.14, pKr);
      if (dKrGua) {
        gKrGua.disconnect();
        gKrGua.connect(dKrGua);
        const fKrGua = ctx.createBiquadFilter();
        fKrGua.type = 'lowpass';
        fKrGua.frequency.value = 950;
        const fbKrGua = G(0.36, dKrGua);
        dKrGua.disconnect();
        dKrGua.connect(fKrGua);
        fKrGua.connect(fbKrGua);
        fKrGua.connect(pKr);
      }

      // Sumber gerbong (cadangan sintesis dibisukan penuh ke 0 begitu berkas asli siap)
      gKrProc = G(1, gKr);
      gR = G(1, gKrProc);
      sKr = putar(bising(ctx, BISING.kereta, 37), gR);
      gKrLurus = G(0, gKr);
      gKrTikung = G(0, gKr);
      gKrDecit = G(0, gKr);

      // Zona 1 — Bus lokomotif diesel CC206 (independen di 15.2 m depan rangkaian)
      pLk = buatPanner(utama);
      fLk = ctx.createBiquadFilter();
      fLk.type = 'lowpass';
      fLk.frequency.value = 3400;
      fLk.connect(pLk);
      gLk = G(0, fLk);

      // Bus klakson S.35 terisolasi (independen di hidung lokomotif + cadangan osilator)
      pKl = buatPanner(utama);
      fKl = ctx.createBiquadFilter();
      fKl.type = 'lowpass';
      fKl.frequency.value = 6500;
      fKl.connect(pKl);
      gKlBus = G(1, fKl);
      gKl = G(0, fKl);
      for (const [f, dB] of KLAKSON) {
        const os = ctx.createOscillator();
        os.type = 'sine';
        os.frequency.value = f;
        os.connect(G(amp(dB) * 2.2, gKl));
        os.start();
        oKl.push([os, f]);
      }

      siap = true;
      if (!o.tanpaBerkas && typeof fetch === 'function') muatBerkas();
    }

    function muatSatu(kunci, nama, loop) {
      return fetch(dasar + nama)
        .then(r => {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.arrayBuffer();
        })
        .then(ab => ctx.decodeAudioData(ab))
        .then(buf => {
          if (tutup) return;
          const jadi = loop ? buatLoopHalus(ctx, buf, 0.9) : potongPadding(ctx, buf, 0.045);
          aset[kunci] = jadi;
          if (kunci === 'keretaLurus' && !sKrLurus) sKrLurus = putar(jadi, gKrLurus);
          else if (kunci === 'keretaTikung' && !sKrTikung) sKrTikung = putar(jadi, gKrTikung);
          else if (kunci === 'keretaDecit' && !sKrDecit) sKrDecit = putar(jadi, gKrDecit);
          else if (kunci === 'keretaLoko' && !sLk) sLk = putar(jadi, gLk);
          else if (kunci === 'alamAngin' && !sAnginAlam) sAnginAlam = putar(jadi, gAnginAlam);
          else if (kunci === 'alamSawah' && !sSawah) sSawah = putar(jadi, gSawah);
          else if (kunci === 'alamJalan' && !sJalan) sJalan = putar(jadi, gJalan);
        })
        .catch(() => {});
    }

    function muatBerkas() {
      for (const [k, f] of BERKAS_LOOP) muatSatu(k, f, true);
      for (const [k, f] of BERKAS_SATU) muatSatu(k, f, false);
    }

    const nyalakan = () => {
      if (tutup) return;
      if (!ctx) {
        const A = window.AudioContext || window.webkitAudioContext;
        if (!A) return;
        try {
          bangun(new A({ latencyHint: 'interactive' }));
        } catch (e) {
          tutup = true;
          return;
        }
      }
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    };
    const on = (t, n, f) => {
      t.addEventListener(n, f);
      bersih.push(() => t.removeEventListener(n, f));
    };
    if (!o.ctx) {
      on(window, 'pointerdown', nyalakan);
      on(window, 'keydown', e => {
        nyalakan();
        if (
          e.code === 'KeyM' &&
          !e.repeat &&
          !e.ctrlKey &&
          !e.metaKey &&
          !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')
        ) {
          bisu = !bisu;
          o.aksi?.(bisu);
        }
      });
      on(document, 'visibilitychange', () => {
        if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
      });
    } else bangun(o.ctx);

    const ke = (p, v, t, s) => p.setTargetAtTime(v, t, s);

    function pilihKlakson(dh, dekat) {
      if (dh > 190) {
        const list = [aset.klaksonJauh1, aset.klaksonJauh2].filter(Boolean);
        if (list.length) return list[klIdxJauh++ % list.length];
      }
      const list = dekat
        ? [aset.klaksonDekat, aset.klaksonSedang].filter(Boolean)
        : [aset.klaksonSedang, aset.klaksonDekat].filter(Boolean);
      if (list.length) return list[klIdxDekat++ % list.length];
      return aset.klaksonJauh1 || aset.klaksonJauh2 || null;
    }

    function mainkanKlakson(dh, dp, ganda, dekat) {
      if (bisu || diamLama) return;
      const t0 = ctx.currentTime + 0.08;
      const pola = ganda ? [0, 1.85] : [0];
      const buf = pilihKlakson(dh, dekat);
      if (buf) {
        const jauh = dh > 190;
        const gainJarak = jauh
          ? Math.min(0.78, 180 / Math.max(150, dh))
          : Math.min(0.85, 22 / Math.max(20, dh));
        ke(fKl.frequency, Math.max(700, 6500 * Math.exp(-dh / 380)), t0, 0.1);
        for (const dt0 of pola) {
          const s = ctx.createBufferSource(),
            g = G(0, gKlBus);
          const baseRate = 0.97 + Math.random() * 0.06;
          s.buffer = buf;
          s.playbackRate.value = jepit(baseRate * dp, 0.72, 1.32);
          s.connect(g);
          g.gain.setValueAtTime(0, t0 + dt0);
          g.gain.linearRampToValueAtTime(gainJarak, t0 + dt0 + 0.06);
          const rec = { s, baseRate };
          klAktif.push(rec);
          s.onended = () => {
            const i = klAktif.indexOf(rec);
            if (i >= 0) klAktif.splice(i, 1);
            g.disconnect();
          };
          s.start(t0 + dt0);
        }
        klaksonT = t0 + (ganda ? 5.5 : 4);
        return;
      }
      // Cadangan sintesis osilator bila MP3 klakson belum selesai dimuat
      const polaProc = ganda
        ? [
            [0, 0.9],
            [1.6, 1.5],
          ]
        : [[0, 1.1]];
      for (const [m, l] of polaProc) {
        gKl.gain.setTargetAtTime(Math.min(0.85, 32 / Math.max(30, dh)), t0 + m, 0.03);
        gKl.gain.setTargetAtTime(0, t0 + m + l, 0.06);
      }
      klaksonT = t0 + 4;
    }

    // Spasialisasi kereta dua zona:
    // - Zona lokomotif (15.2 m depan): suara diesel CC206 + kipas radiator + Doppler independen
    // - Zona gerbong (sisa rangkaian): suara roda lurus / tikungan / decit flens + resonansi jembatan & terowongan
    function dengarKereta(M, dt) {
      const KR = o.kereta,
        J = o.jalur,
        k = KR && KR.kini;
      if (!k || !J) {
        kt.ada = false;
        kt.d = kt.dLoko = kt.dh = 1e9;
        kt.kurva = 0;
        kt.jembatan = false;
        kt.gua = kt.guaLoko = 0;
        dLamaGerb = dLamaLoko = 1e9;
        vRGerb = vRLoko = 0;
        trainRef = null;
        klApproachDone = false;
        klLandmarkSet.clear();
        return;
      }
      tK -= dt;
      if (tK > 0) return;
      const lama = 0.1 - tK;
      tK = 0.1;
      if (trainRef !== k) {
        trainRef = k;
        klApproachDone = false;
        klLandmarkSet.clear();
        dLamaGerb = dLamaLoko = 1e9;
        vRGerb = vRLoko = 0;
        klAcakT = 18 + Math.random() * 20;
      }
      klCooldown = Math.max(0, klCooldown - lama);
      klAcakT = Math.max(0, klAcakT - lama);

      const L = J.panjang,
        s0 = J.terdekat(M.x, M.z).s;
      const a = k.arah > 0 ? k.q - k.t.panjang : L - k.q,
        b = a + k.t.panjang;

      let lokoA, lokoB, gerbA, gerbB, sH;
      if (k.arah > 0) {
        lokoA = Math.max(a, b - LOKO_P);
        lokoB = b;
        sH = b;
        gerbA = a;
        gerbB = lokoA > a + 0.5 ? lokoA : b;
      } else {
        lokoA = a;
        lokoB = Math.min(b, a + LOKO_P);
        sH = a;
        gerbA = lokoB < b - 0.5 ? lokoB : a;
        gerbB = b;
      }

      const sLoko = s0 < lokoA ? lokoA : s0 > lokoB ? lokoB : s0;
      const sGerb = s0 < gerbA ? gerbA : s0 > gerbB ? gerbB : s0;
      const pG = J.letak(sGerb),
        pL = J.letak(sLoko),
        h = J.letak(sH);

      kt.x = pG[0];
      kt.y = pG[1] + 1.5;
      kt.z = pG[2];
      kt.lx = pL[0];
      kt.ly = pL[1] + 2.0;
      kt.lz = pL[2];
      kt.hx = h[0];
      kt.hy = h[1] + 2.0;
      kt.hz = h[2];

      const dGerb = Math.hypot(kt.x - M.x, kt.y - M.y, kt.z - M.z);
      const dLoko = Math.hypot(kt.lx - M.x, kt.ly - M.y, kt.lz - M.z);
      const dh = Math.hypot(kt.hx - M.x, kt.hy - M.y, kt.hz - M.z);

      vRGerb = dLamaGerb < 1e8 ? jepit((dLamaGerb - dGerb) / lama, -40, 40) : 0;
      vRLoko = dLamaLoko < 1e8 ? jepit((dLamaLoko - dLoko) / lama, -40, 40) : 0;
      dLamaGerb = dGerb;
      dLamaLoko = dLoko;

      kt.d = dGerb;
      kt.dLoko = dLoko;
      kt.dh = dh;
      kt.v = k.v || 16;
      kt.ada = Math.min(dGerb, dLoko) < 1500;

      // Kelengkungan jalur di zona gerbong, jembatan baja, dan terowongan
      const sGerbMid = (gerbA + gerbB) * 0.5;
      kt.kurva = J.lengkung
        ? Math.max(Math.abs(J.lengkung(sGerb)), 0.72 * Math.abs(J.lengkung(sGerbMid)))
        : 0;
      const bagian = J.bagian || [];
      kt.jembatan = bagian.some(bg => bg.jenis === 'jembatan' && sGerb >= bg.s0 - 6 && sGerb <= bg.s1 + 6);
      kt.gua = Math.min(1, (J.dalam ? J.dalam(sGerb) : 0) / 25);
      kt.guaLoko = Math.min(1, (J.dalam ? J.dalam(sLoko) : 0) / 25);

      if (!kt.ada || dh >= 950) return;

      const dp = 343 / (343 - vRLoko);
      // 1. Pendekatan pertama
      if (!klApproachDone && dh < 520 && vRLoko > 1.5) {
        klApproachDone = true;
        mainkanKlakson(dh, dp, Math.random() < 0.45, dh < 140);
        klCooldown = 14;
        return;
      }
      // 2. Mendekati terowongan / jembatan / stasiun (emplasemen)
      if (klCooldown <= 0 && dh < 750 && bagian.length) {
        for (const bg of bagian) {
          if (bg.jenis !== 'terowongan' && bg.jenis !== 'jembatan' && bg.jenis !== 'emplasemen') continue;
          const key = bg.jenis + ':' + Math.round(bg.s0);
          if (klLandmarkSet.has(key)) continue;
          const distAhead = k.arah > 0 ? bg.s0 - sH : sH - bg.s1;
          if (distAhead >= 35 && distAhead <= 110) {
            klLandmarkSet.add(key);
            mainkanKlakson(dh, dp, bg.jenis === 'terowongan' || Math.random() < 0.35, dh < 150);
            klCooldown = 14;
            return;
          }
        }
      }
      // 3. Peringatan melintas dekat
      if (klCooldown <= 0 && dh < 85 && vRLoko > 4) {
        mainkanKlakson(dh, dp, false, true);
        klCooldown = 14;
        return;
      }
      // 4. Semboyan berkala di lembah
      if (klCooldown <= 0 && klAcakT <= 0 && dh < 900) {
        mainkanKlakson(dh, dp, Math.random() < 0.3, dh <= 140);
        klCooldown = 14;
        klAcakT = 22 + Math.random() * 23;
      }
    }

    // Deteksi titik jalan terdekat (tol / jalan cepat / jalan kampung)
    function dengarJalan(M, dt) {
      if (!titikJalan.length) {
        jl.ada = false;
        jl.d = 1e9;
        jl.bobot = 0;
        return;
      }
      tJ -= dt;
      if (tJ > 0) return;
      tJ = 0.15;
      let bestScore = Infinity,
        bx = 0,
        bz = 0,
        bd = 1e9,
        bb = 0;
      for (let i = 0; i < titikJalan.length; i += 4) {
        const dx = titikJalan[i] - M.x,
          dy = titikJalan[i + 1] - M.y,
          dz = titikJalan[i + 2] - M.z;
        const b = titikJalan[i + 3];
        const d = Math.hypot(dx, dy, dz);
        const score = d / Math.max(0.25, b);
        if (score < bestScore) {
          bestScore = score;
          bd = d;
          bx = titikJalan[i];
          bz = titikJalan[i + 2];
          bb = b;
        }
      }
      jl.d = bd;
      jl.x = bx;
      jl.z = bz;
      jl.bobot = bb;
      jl.ada = bd < 600;
    }

    function mainkanBurung(tinggi, pemain) {
      const buf = aset.burung1;
      if (!buf || bisu || diamLama) return;
      const t = ctx.currentTime + 0.02;
      const s = ctx.createBufferSource();
      s.buffer = buf;
      s.playbackRate.value = 0.9 + Math.random() * 0.22;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 4200 + Math.random() * 4800;
      const p = buatPanner(gEnv);
      p.pan.value = (Math.random() * 2 - 1) * 0.82;
      const vol = Math.exp(-tinggi / 45) * (0.14 + Math.random() * 0.1) * (pemain ? 1.2 : 1.0);
      const g = G(vol, f);
      s.connect(g);
      f.connect(p);
      s.onended = () => {
        g.disconnect();
        f.disconnect();
        p.disconnect();
      };
      s.start(t);
    }

    // ---------- benturan dan kerusakan: semua dibuat saat pertama kali diperlukan ----------
    let gT = null,
      pT = null,
      desis = null,
      sR = null,
      telinga = null,
      tua = 0;
    const akhir = {};
    function siapkanTabrak() {
      if (gT) return;
      pT = buatPanner(utama);
      gT = G(0.82, pT);
      const n = ctx.sampleRate | 0,
        d = (desis = ctx.createBuffer(1, n, n)).getChannelData(0);
      let r = 77;
      for (let i = 0; i < n; i++) {
        r = (Math.imul(r, 1664525) + 1013904223) | 0;
        d[i] = r / 2147483648;
      }
    }
    function siapkanRusak() {
      // dengung timpang (sekali tiap putaran, bukan dua kali) dan rengek motor yang bilahnya hilang
      if (sR) return;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 1100;
      f.connect(gD);
      const a = ctx.createOscillator(),
        b = ctx.createOscillator(),
        ga = G(0, f),
        gb = G(0, gD);
      a.type = 'sawtooth';
      b.type = 'triangle';
      a.connect(ga);
      b.connect(gb);
      a.start();
      b.start();
      sR = { a, b, ga, gb };
    }
    function letakkan(p) {
      if (!telinga || !p) return 1;
      const M = telinga.mata,
        x = (p.x ?? p[0]) - M.x,
        y = (p.y ?? p[1]) - M.y,
        z = (p.z ?? p[2]) - M.z,
        l = Math.hypot(x, z) || 1;
      pT.pan.setTargetAtTime(
        telinga.fpv
          ? 0
          : (0.6 * Math.min(1, l / 4) * (x * Math.cos(telinga.yaw) + z * Math.sin(telinga.yaw))) / l,
        ctx.currentTime,
        0.01,
      );
      return telinga.fpv ? 1 : Math.min(1.2, 1.8 / Math.max(1, Math.hypot(l, y)));
    }
    function desah(t, f, Q, kuat, lama, jenis = 'bandpass', geser = 1, tujuan = gT) {
      const s = ctx.createBufferSource(),
        b = ctx.createBiquadFilter(),
        g = G(0, tujuan);
      s.buffer = desis;
      b.type = jenis;
      b.Q.value = Q;
      b.frequency.setValueAtTime(f, t);
      if (geser !== 1) b.frequency.exponentialRampToValueAtTime(f * geser, t + lama * 2);
      s.connect(b);
      b.connect(g);
      g.gain.setValueAtTime(kuat, t);
      g.gain.setTargetAtTime(0, t + 0.002, lama);
      s.start(t, Math.random() * 0.5, lama * 6 + 0.02);
      s.onended = () => g.disconnect();
      return g;
    }
    function dering(t, f, kuat, lama, jatuh = 1, tujuan = gT) {
      const s = ctx.createOscillator(),
        g = G(0, tujuan);
      s.frequency.setValueAtTime(f, t);
      if (jatuh !== 1) s.frequency.exponentialRampToValueAtTime(f * jatuh, t + lama * 3);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(kuat, t + 0.0015);
      g.gain.setTargetAtTime(0, t + 0.002, lama);
      s.connect(g);
      s.start(t);
      s.stop(t + lama * 7 + 0.02);
      s.onended = () => g.disconnect();
    }
    const bolehBunyi = (kunci, jeda) => {
      const t = ctx.currentTime;
      if (t - (akhir[kunci] ?? -9) < jeda) return false;
      akhir[kunci] = t;
      return true;
    };

    function kejadian(e, D) {
      if (!siap || !e || (!o.ctx && ctx.state !== 'running')) return;
      const baling = /^baling/.test(e.bagian || ''),
        daun = e.benda === 'daun';
      if (!bolehBunyi(baling ? 'b' : 'k', baling ? 0.05 : 0.07)) return;
      siapkanTabrak();
      const t = ctx.currentTime + 0.004,
        B = BAHAN[e.benda] || BAHAN.keras,
        k = Math.max(0.08, Math.min(1, +e.keras || 0)),
        v = letakkan(e.titik || (D && D.p)) * Math.pow(k, 0.7),
        acak = 0.94 + Math.random() * 0.12;
      if (baling) {
        const w = Math.max(200, D && D.putaran ? Math.max(...D.putaran) : W0),
          n = daun ? 5 : 3 + Math.round(6 * k);
        let u = t;
        for (let i = 0; i < n; i++) {
          desah(
            u,
            (daun ? 3200 : 2900) * acak * (1 - 0.05 * i),
            daun ? 0.5 : 1.4,
            (daun ? 0.2 : 0.62) * v * (1 - (i / n) * 0.6),
            daun ? 0.012 : 0.005,
          );
          u += (Math.PI / w) * (1 + i * 0.16) * (daun ? 2 : 1);
        }
        for (const [f, a, l] of B.nada) dering(t, f * acak, a * v * 0.8, l * 0.7);
      } else {
        const [f, Q, a, l] = B.bising;
        desah(t, f * acak, Q, a * v, l, 'bandpass', e.benda === 'air' ? 0.35 : 1);
        for (const [q, c, m] of B.nada) dering(t, q * acak, c * v, m);
        if (B.gebuk) dering(t, B.gebuk * acak, 0.75 * v, 0.045, 0.55);
        if (e.benda !== 'air' && e.benda !== 'daun') {
          desah(t + 0.004, 1350 * acak, 1.6, 0.3 * v, 0.012);
          if (k > 0.35) desah(t + 0.028 + Math.random() * 0.02, 2600, 1.5, 0.16 * v, 0.01);
        }
        if (e.benda === 'air')
          for (let i = 0; i < 6; i++)
            dering(
              t + 0.12 + i * 0.06 + Math.random() * 0.05,
              380 + Math.random() * 500,
              0.05 * v,
              0.03,
              1.5,
            );
      }
    }
    function patah(m, titik) {
      if (!siap || (!o.ctx && ctx.state !== 'running') || !bolehBunyi('p' + m, 0.1)) return;
      siapkanTabrak();
      const v = letakkan(titik),
        t = ctx.currentTime + 0.004;
      desah(t, 3000, 0.7, 0.95 * v, 0.006, 'highpass');
      desah(t + 0.011, 2200, 1.1, 0.55 * v, 0.01);
      dering(t, 1180, 0.22 * v, 0.012, 0.6);
      desah(t + 0.03, 5200, 1.5, 0.16 * v, 0.05, 'bandpass', 0.4);
    }
    // Klik rana kamera 2 tahap (~45 ms) saat mengambil foto
    function foto() {
      if (!siap || bisu || (!o.ctx && ctx.state !== 'running') || !bolehBunyi('foto', 0.12)) return;
      siapkanTabrak();
      const t = ctx.currentTime + 0.002;
      desah(t, 3200, 1.4, 0.14, 0.006, 'bandpass', 1, utama);
      dering(t, 2400, 0.06, 0.005, 0.85, utama);
      desah(t + 0.034, 2200, 1.2, 0.09, 0.008, 'bandpass', 1, utama);
    }
    function rusakkan(R, w, t) {
      let k = 0,
        n = 0;
      if (R)
        for (let j = 0; j < 4; j++) {
          const q = +R[URUT[j]] || 0;
          if (q > k) {
            k = q;
            n = j;
          }
        }
      if (!(k > 0.02)) {
        if (sR && tua) {
          ke(sR.ga.gain, 0, t, 0.03);
          ke(sR.gb.gain, 0, t, 0.03);
          tua = 0;
        }
        return;
      }
      siapkanRusak();
      tua = 1;
      let r = 0;
      if (w) for (let j = 0; j < 4; j++) r = Math.max(r, w[j]);
      const v = (w ? w[n] : W0) / W0,
        a = Math.min(1.6, r / W0);
      ke(sR.a.frequency, Math.max(20, 200 * v), t, 0.02);
      ke(
        sR.ga.gain,
        v < 0.08 ? 0 : 0.11 * Math.min(1, k * 1.6) * Math.min(1.5, a) * (0.8 + 0.2 * Math.sin(wk * 37)),
        t,
        0.02,
      );
      ke(sR.b.frequency, Math.max(40, 1400 * v), t, 0.02);
      ke(sR.gb.gain, v < 0.08 || k < 0.5 ? 0 : 0.045 * (k - 0.4) * v, t, 0.02);
    }

    // ---------- bunyi remote: sinyal lemah, sinyal hilang (tiga pip cepat berulang), pulang otomatis (pip panjang teratur), tersambung lagi ----------
    let tPip = 0,
      radio = '',
      gP = null;
    function pip(t, f, lama, kuat = 0.16) {
      if (!gP) {
        const b = ctx.createBiquadFilter();
        b.type = 'bandpass';
        b.frequency.value = 2900;
        b.Q.value = 0.8;
        b.connect(utama);
        gP = G(1, b);
      }
      const g = G(0, gP);
      for (const [n, a, jenis] of [
        [1, 1, 'square'],
        [2.01, 0.18, 'sine'],
      ]) {
        const s = ctx.createOscillator();
        s.type = jenis;
        s.frequency.value = f * n;
        s.connect(G(a, g));
        s.start(t);
        s.stop(t + lama + 0.03);
        if (n === 1) s.onended = () => g.disconnect();
      }
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(kuat, t + 0.004);
      g.gain.setValueAtTime(kuat, t + lama);
      g.gain.linearRampToValueAtTime(0, t + lama + 0.012);
      hitungPip++;
    }
    let hitungPip = 0;
    function bunyiRemote(d, k, diam, t) {
      if (!k) return;
      const kini = diam
        ? ''
        : k.putus
          ? k.pulang
            ? 'putus-pulang'
            : 'putus'
          : k.pulang
            ? 'pulang'
            : k.mutu < 0.6 && !k.darat
              ? 'lemah'
              : '';
      if (kini !== radio) {
        if (radio.startsWith('putus') && !k.putus && !diam) {
          pip(t + 0.02, 1900, 0.07);
          pip(t + 0.12, 2700, 0.11);
          tPip = 1.1;
        } else if (radio === 'lemah' && kini === '') tPip = 0;
        else tPip = Math.min(tPip, 0.05);
        radio = kini;
      }
      if (!kini) return;
      tPip -= d;
      if (tPip > 0) return;
      if (kini === 'lemah') {
        pip(t + 0.02, 2400, 0.05, 0.09);
        tPip = 2.2 - 1.2 * (1 - k.mutu);
      } else if (kini === 'putus') {
        for (let n = 0; n < 3; n++) pip(t + 0.02 + n * 0.14, 2900, 0.075);
        tPip = 0.95;
      } else {
        pip(t + 0.02, 2500, 0.16);
        if (k.putus) pip(t + 0.27, 2500, 0.16);
        tPip = k.status === 'mendarat' ? 0.55 : 1.1;
      }
    }

    function perbarui(dt, i) {
      if (!siap || (!o.ctx && ctx.state !== 'running')) return;
      lalu += dt;
      if (lalu < 0.03) return;
      const d = lalu;
      lalu = 0;
      wk += d;
      const t = ctx.currentTime,
        D = i.D,
        k = i.K,
        M = i.mata,
        w = D.putaran,
        Rk = D.rusak;
      let r = 0;
      telinga = i;
      diamLama = !!i.diam;
      ke(utama.gain, bisu ? 0 : i.diam ? 0.22 : 0.82, t, 0.12);

      // Drone
      const laju = k ? k.kecepatan || 0 : 0;
      const tinggi = Math.max(0, k ? k.tinggi || 0 : 0);
      const anginFisika = k ? k.angin || 1.8 : 1.8;
      const darat = !!(k && k.darat);
      const jarak = i.fpv ? 0.8 : Math.max(0.8, Math.hypot(M.x - D.p.x, M.y - D.p.y, M.z - D.p.z));
      const dekat = Math.min(1.3, 1.6 / jarak);
      for (let n = 0; n < 4; n++) {
        const N = nada[n],
          v = (w ? w[n] : W0) / W0;
        const goyang =
          1 +
          N.beda +
          0.011 * Math.sin(wk * N.f1 * 0.4) +
          0.006 * Math.sin(wk * N.f2 + n) +
          0.012 * Math.min(1, laju / 12) * Math.sin(wk * (N.f2 * 1.9) + n);
        r += v / 4;
        ke(N.os.frequency, Math.max(20, 400 * v * goyang), t, 0.025);
        const rk = Rk ? +Rk[URUT[n]] || 0 : 0;
        ke(N.g.gain, v < 0.1 ? 0 : 0.95 * Math.pow(v, 2.6) * (rk ? 1 - 0.75 * Math.min(1, rk) : 1), t, 0.04);
      }
      ke(nada.m.frequency, Math.max(20, 400 * r), t, 0.03);
      ke(nB.playbackRate, Math.max(0.2, r), t, 0.05);
      ke(
        gB.gain,
        r < 0.05
          ? 0
          : 0.85 * Math.pow(r, 2.8) * (1 + 0.5 * Math.min(1, laju / 13) + (k ? 2 * (k.daun || 0) : 0)),
        t,
        0.06,
      );
      ke(gD.gain, dekat, t, 0.08);
      if (Rk || sR) rusakkan(Rk, w, t);

      // Lingkungan alam, angin, dan lalu lintas jalan spasial
      const gust = 0.8 + 0.14 * Math.sin(wk * 0.43) + 0.08 * Math.sin(wk * 1.17 + 1.3);
      const altWind = Math.min(1, tinggi / 85);
      const altGround = Math.exp(-tinggi / 55);
      const duckDrone = Math.max(0.45, 1 - 0.35 * Math.max(0, dekat - 0.5));
      const airspeedRush = i.pemain || darat ? 0 : Math.pow(laju / 13, 2) * (i.fpv ? 0.8 : 0.42);
      if (sAnginAlam) {
        ke(gA.gain, 0.02 + airspeedRush, t, 0.25);
        ke(
          gAnginAlam.gain,
          (0.14 + 0.1 * Math.min(2, anginFisika / 3) + 0.22 * altWind) * gust * (i.pemain ? 0.72 : 1.0),
          t,
          0.3,
        );
        ke(fAnginAlam.frequency, 1000 + 2200 * altWind + 350 * gust, t, 0.3);
      } else {
        ke(gA.gain, 0.12 + airspeedRush + Math.min(0.12, tinggi * 0.0015), t, 0.25);
      }
      ke(fA.frequency, 1100 + 1600 * Math.min(1, laju / 13), t, 0.2);
      ke(
        gSawah.gain,
        sSawah ? (isKampus ? 0.12 : 0.28) * (i.pemain ? 1.25 : 1.0) * altGround * duckDrone : 0,
        t,
        0.4,
      );

      // Pinggir jalan / tol spasial
      if (M) dengarJalan(M, d);
      if (sJalan) {
        if (titikJalan.length > 0 && jl.ada) {
          const volJalan =
            jl.bobot * Math.min(1, 22 / Math.max(22, jl.d)) * Math.exp(-jl.d / 170) * 0.26 * duckDrone;
          ke(gJalan.gain, volJalan, t, 0.3);
          ke(fJalan.frequency, Math.max(450, 3400 * Math.exp(-jl.d / 130)), t, 0.3);
          if (M) ke(pJalan.pan, panArah(jl.x, jl.z, M, i.yaw, 0.72, 18), t, 0.2);
        } else if (titikJalan.length === 0 && isKampus) {
          ke(gJalan.gain, 0.09 * altGround * duckDrone, t, 0.4);
          ke(fJalan.frequency, 1600, t, 0.3);
          ke(pJalan.pan, 0, t, 0.2);
        } else {
          ke(gJalan.gain, 0, t, 0.4);
        }
      }

      // Kicau burung satu berkas jernih dengan variasi pitch & arah stereo acak
      if (aset.burung1 && !bisu && !i.diam) {
        burungT -= d;
        if (burungT <= 0) {
          if (tinggi < 75 && kt.d > 35 && kt.dLoko > 35) mainkanBurung(tinggi, !!i.pemain);
          const jedaAsli = isAsli ? 1.3 : 1.0;
          const jedaTinggi = 1 + Math.min(1.0, tinggi / 60);
          burungT = (9 + Math.random() * 14) * jedaAsli * jedaTinggi;
        }
      }

      // Kereta dua zona:
      // - Zona lokomotif CC206 (dLoko, dpLoko, pan kepala, guaLoko)
      // - Zona gerbong (d, dpGerb, lurus/tikungan/decit, jembatan, terowongan)
      if (M) dengarKereta(M, d);
      const dpGerb = 343 / (343 - vRGerb);
      const dpLoko = 343 / (343 - vRLoko);
      const rateGerb = jepit((0.85 + (0.15 * kt.v) / 16) * dpGerb, 0.55, 1.55);
      const rateLoko = jepit((0.85 + (0.15 * kt.v) / 16) * dpLoko, 0.55, 1.55);

      const mKr = kt.ada ? Math.min(1, 10 / Math.max(10, kt.d)) * Math.min(1.3, kt.v / 16) : 0;
      const bridgeBoost = kt.jembatan ? 1.15 : 1.0;
      ke(gKr.gain, mKr * 0.92 * bridgeBoost, t, 0.15);
      ke(fKrBridge.gain, kt.jembatan ? 6.5 : 0, t, 0.25);

      const baseLp = kt.ada ? Math.max(500, 9000 * Math.exp(-kt.d / 260)) : 500;
      const tunnelLp = kt.gua > 0 ? Math.min(baseLp, 2200 - 1550 * kt.gua) : baseLp;
      ke(fKr.frequency, tunnelLp, t, 0.2);
      ke(gKrGua.gain, kt.ada ? kt.gua * 0.36 : 0, t, 0.25);

      const mixTikung = halus(0.0008, 0.0036, kt.kurva);
      const wLurus = Math.cos(mixTikung * Math.PI * 0.5);
      const wTikung = Math.sin(mixTikung * Math.PI * 0.5);
      const wDecit = halus(0.0028, 0.0062, kt.kurva) * Math.min(1, kt.v / 8);

      if (sKrLurus && sKrTikung) {
        ke(gKrLurus.gain, wLurus * 1.0, t, 0.2);
        ke(gKrTikung.gain, wTikung * 1.0, t, 0.2);
        ke(gKrProc.gain, 0, t, 0.4); // nol bleed sintesis begitu rekaman asli aktif
      } else if (sKrLurus) {
        ke(gKrLurus.gain, 0.85, t, 0.2);
        ke(gKrProc.gain, 0.4, t, 0.4);
      } else if (sKrTikung) {
        ke(gKrTikung.gain, 0.85, t, 0.2);
        ke(gKrProc.gain, 0.4, t, 0.4);
      } else {
        ke(gKrProc.gain, 1.0, t, 0.2);
      }
      if (sKrDecit) ke(gKrDecit.gain, wDecit * 0.42, t, 0.18);

      ke(sKr.playbackRate, 0.85 + (0.15 * dpGerb * kt.v) / 16, t, 0.2);
      if (sKrLurus) ke(sKrLurus.playbackRate, rateGerb, t, 0.2);
      if (sKrTikung) ke(sKrTikung.playbackRate, rateGerb, t, 0.2);
      if (sKrDecit)
        ke(sKrDecit.playbackRate, jepit(dpGerb, 0.85, 1.25) * (0.95 + (0.05 * kt.v) / 16), t, 0.2);

      if (sLk) {
        const mLk = kt.ada
          ? Math.min(1, 12 / Math.max(12, kt.dLoko)) * Math.exp(-kt.dLoko / 260) * Math.min(1.25, kt.v / 14)
          : 0;
        ke(gLk.gain, mLk * 0.98, t, 0.14);
        ke(sLk.playbackRate, rateLoko, t, 0.2);
        ke(
          fLk.frequency,
          kt.ada ? Math.max(350, (kt.guaLoko > 0 ? 1400 : 3800) * Math.exp(-kt.dLoko / 240)) : 350,
          t,
          0.2,
        );
      }

      if (kt.ada) {
        rodaT += ((d * kt.v) / 20.92) * TP;
        ke(
          gR.gain,
          1 + 0.22 * Math.min(1, 25 / kt.d) * Math.max(-1, Math.sin(rodaT) + 0.5 * Math.sin(rodaT * 2 + 1)),
          t,
          0.03,
        );
        if (M) {
          ke(pKr.pan, panArah(kt.x, kt.z, M, i.yaw, 0.75, 15), t, 0.1);
          ke(pLk.pan, panArah(kt.lx, kt.lz, M, i.yaw, 0.8, 15), t, 0.1);
          ke(pKl.pan, panArah(kt.hx, kt.hz, M, i.yaw, 0.8, 18), t, 0.1);
        }
      }

      // Doppler klakson aktif mengikuti zona kepala/lokomotif
      if (klAktif.length) {
        for (const rec of klAktif) ke(rec.s.playbackRate, jepit(rec.baseRate * dpLoko, 0.72, 1.32), t, 0.1);
      }
      if (t < klaksonT) for (const [os, f] of oKl) ke(os.frequency, f * dpLoko, t, 0.1);

      bunyiRemote(d, k, i.diam || D.auto, t);
    }

    return {
      perbarui,
      nyalakan,
      kejadian,
      patah,
      foto,
      get pip() {
        return hitungPip;
      },
      get ctx() {
        return ctx;
      },
      get bus() {
        return utama;
      },
      get bisu() {
        return bisu;
      },
      set bisu(v) {
        bisu = !!v;
      },
      buang() {
        tutup = true;
        bersih.forEach(f => f());
        klAktif.length = 0;
        if (ctx && ctx.close && !o.ctx) ctx.close();
      },
    };
  }
  return { pasang };
})();
