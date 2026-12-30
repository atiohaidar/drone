// Siaran kamera drone saat sinyal melemah dan putus: gambar tersendat berkotak, lalu membeku abu-abu dengan tulisan. Hanya di pandangan kamera drone; layar HP di tangan pemain diurus pemain.js.
// S = Siaran.pasang({ engine, D, K }); S.perbarui(dt) tiap bingkai. Kotaknya potongan bingkai sebelumnya (seperti video kiriman yang datanya hilang), jadi tidak ada gambar tambahan.
window.Siaran = {
  pasang({ engine, D, K }) {
    const asal = engine.getRenderingCanvas(),
      buat = (n, id) => {
        const e = document.createElement(n);
        e.id = id;
        return e;
      },
      wadah = buat('div', 'siaran'),
      kv = buat('canvas', 'siaran-gambar'),
      kata = buat('div', 'siaran-kata'),
      judul = buat('b', 'siaran-judul'),
      ket = buat('span', 'siaran-ket');
    const gaya = buat('style', 'siaran-gaya');
    gaya.textContent = `#siaran{position:absolute;inset:0;pointer-events:none;overflow:hidden}#siaran[hidden]{display:none}#siaran-gambar{position:absolute;inset:0;width:100%;height:100%}#siaran.putus #siaran-gambar{filter:grayscale(1) brightness(.5)}
#siaran-kata{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);display:none;flex-direction:column;gap:8px;align-items:center;text-align:center;color:#fff;width:max-content;max-width:86vw}#siaran.putus #siaran-kata{display:flex}#siaran-judul{font-size:clamp(24px,4.2vw,40px);font-weight:700;line-height:1.1}#siaran-ket{font-size:clamp(15px,1.7vw,18px);line-height:1.4}`;
    kata.append(judul, ket);
    wadah.append(kv, kata);
    wadah.hidden = true;
    document.head.append(gaya);
    asal.after(wadah);
    const g = kv.getContext('2d'),
      beku = document.createElement('canvas'),
      b = beku.getContext('2d'),
      kecil = document.createElement('canvas'),
      c = kecil.getContext('2d'),
      tenang = matchMedia('(prefers-reduced-motion:reduce)');
    let minta = 0,
      sisa = 0,
      jeda = 0.8,
      lama = false,
      pulih = 0,
      tKata = ''; // minta: 1 = simpan bingkai ini, 2 = simpan lalu bekukan
    function salin() {
      const w = Math.min(960, asal.width),
        h = Math.max(1, Math.round((w * asal.height) / asal.width));
      if (beku.width !== w || beku.height !== h) {
        beku.width = kv.width = w;
        beku.height = kv.height = h;
        kecil.width = Math.ceil(w / 16);
        kecil.height = Math.ceil(h / 16);
      }
      b.drawImage(asal, 0, 0, w, h);
      c.drawImage(beku, 0, 0, kecil.width, kecil.height);
    }
    // n deret kotak 16 titik dari bingkai lama, sebagian kabur, sebagian bergeser
    function kotak(n) {
      const W = beku.width,
        H = beku.height;
      g.imageSmoothingEnabled = false;
      for (let i = 0; i < n; i++) {
        const y = Math.floor((Math.random() * H) / 16) * 16,
          x = Math.floor((Math.random() * W) / 16) * 16,
          w = 16 * (2 + Math.floor(Math.random() * 22)),
          h = 16 * (1 + Math.floor(Math.random() * 2)),
          dx = Math.random() < 0.4 ? 16 * Math.round(Math.random() * 4 - 2) : 0;
        if (Math.random() < 0.55) g.drawImage(kecil, x / 16, y / 16, w / 16, h / 16, x + dx, y, w, h);
        else g.drawImage(beku, x, y, w, h, x + dx, y, w, h);
      }
    }
    engine.onEndFrameObservable.add(() => {
      // sesudah gambar selesai dan sebelum peramban memakainya: satu-satunya saat kanvas masih bisa disalin
      if (!minta) return;
      const m = minta;
      minta = 0;
      salin();
      g.clearRect(0, 0, kv.width, kv.height);
      if (m === 2) {
        g.imageSmoothingEnabled = true;
        g.drawImage(beku, 0, 0);
        kotak(26);
      }
    });
    const API = {
      perbarui(dt) {
        const k = K.keadaan,
          ada = D.fpv && !D.pemain && !D.menu && !D.auto;
        if (!ada) {
          if (!wadah.hidden) wadah.hidden = true;
          lama = false;
          sisa = pulih = 0;
          return;
        }
        if (k.putus) {
          if (!lama) {
            lama = true;
            minta = 2;
            wadah.hidden = false;
            wadah.classList.add('putus');
          }
          const t = k.pulang
            ? 'Drone pulang sendiri (RTH). Gambar kembali kalau sinyal tersambung.'
            : 'Drone berhenti dan menunggu sinyal.';
          if (t !== tKata) {
            tKata = t;
            judul.textContent = 'Sinyal hilang';
            ket.textContent = t;
          }
          return;
        }
        if (lama) {
          lama = false;
          wadah.classList.remove('putus');
          g.clearRect(0, 0, kv.width, kv.height);
          if (!tenang.matches) {
            kotak(18);
            pulih = 0.35;
          }
        }
        if (pulih > 0 && (pulih -= dt) > 0) return;
        const lemah = 1 - k.mutu;
        if (lemah < 0.12 || tenang.matches) {
          if (!wadah.hidden) wadah.hidden = true;
          return;
        }
        wadah.hidden = false;
        if (sisa > 0) {
          if ((sisa -= dt) <= 0) {
            g.clearRect(0, 0, kv.width, kv.height);
            jeda = (0.25 + Math.random() * 1.6) * (1.25 - lemah);
          } else if (Math.random() < dt * 14) kotak(1 + Math.round(lemah * 5));
        } else if ((jeda -= dt) < 0) {
          minta = 1;
          sisa = 0.08 + Math.random() * 0.34 * lemah;
        }
      },
      get tampil() {
        return !wadah.hidden;
      },
      buang() {
        wadah.remove();
        gaya.remove();
      },
    };
    return API;
  },
};
