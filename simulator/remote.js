// Remote DJI asli lewat kabel USB, diteruskan ke Kendali.buat().remote(). Ada tiga jalan:
// 1. Langsung dari browser (Web Serial: Chrome atau Edge di laptop, Chrome baru di Android lewat adaptor OTG, halaman https atau localhost). Pengguna menekan "Sambungkan remote" sekali dan memilih portnya; kunjungan berikutnya tersambung sendiri.
// 2. Lewat jembatan di komputer (npm run dev:bridge) di ws://127.0.0.1:8765. Hanya dicoba kalau halaman dibuka dari komputer sendiri, supaya pengunjung situs tidak ditanyai izin jaringan lokal.
// 3. Di aplikasi Android Remote Kabel (folder aplikasi): kabel bawaan remote dibaca aplikasi, paketnya diambil lewat window.RemoteKabel.
// Protokolnya (DUML) sama dengan server/dji-protocol.ts dan server/serial-bridge.ts: kalau salah satu diubah, ubah keduanya.
window.Remote = (() => {
  const ALAMAT = 'ws://127.0.0.1:8765',
    BASI = 400,
    ULANG = 2000,
    DJI = 0x2ca3; // BASI (ms): tanpa kabar selama ini stik dianggap lepas, drone berhenti sendiri
  const lokal = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname),
    angka = v => (Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0),
    tunggu = ms => new Promise(ok => setTimeout(ok, ms));

  // ---------- paket DUML ----------
  const sisa = (v, poli) => {
    for (let i = 0; i < 8; i++) v = v & 1 ? (v >> 1) ^ poli : v >> 1;
    return v;
  };
  const crc8 = (p, n) => {
      let v = 0x77;
      for (let i = 0; i < n; i++) v = sisa(v ^ p[i], 0x8c);
      return v;
    },
    crc16 = (p, n) => {
      let v = 0x3692;
      for (let i = 0; i < n; i++) v = (v >> 8) ^ sisa((v ^ p[i]) & 255, 0x8408);
      return v;
    };
  let urut = 0x34eb;
  function paket(perintah, isi = []) {
    const n = 13 + isi.length,
      p = new Uint8Array(n);
    p.set([0x55, n & 255, (n >> 8) | 4]);
    p[3] = crc8(p, 3);
    p.set([0x0a, 0x06, urut & 255, urut >> 8, 0x40, 0x06, perintah, ...isi], 4);
    urut = (urut + 1) & 0xffff;
    const c = crc16(p, n - 2);
    p[n - 2] = c & 255;
    p[n - 1] = c >> 8;
    return p;
  }
  // Mengumpulkan potongan data serial jadi paket utuh. Paket yang rusak dilewati satu byte supaya cepat selaras lagi
  function pengurai(terima) {
    let b = new Uint8Array(0);
    return potong => {
      const g = new Uint8Array(b.length + potong.length);
      g.set(b);
      g.set(potong, b.length);
      let i = 0;
      while (i < g.length) {
        if (g[i] !== 0x55) {
          i++;
          continue;
        }
        if (g.length - i < 4) break;
        const n = (g[i + 1] | (g[i + 2] << 8)) & 0x3ff,
          p = g.subarray(i, i + n);
        if (n < 13 || crc8(g.subarray(i, i + 3), 3) !== g[i + 3]) {
          i++;
          continue;
        }
        if (g.length - i < n) break;
        if (crc16(p, n - 2) !== (p[n - 2] | (p[n - 1] << 8))) {
          i++;
          continue;
        }
        terima(p);
        i += n;
      }
      b = g.slice(i);
    };
  }
  const stik = (p, i) => (Math.max(364, Math.min(1684, p[i] | (p[i + 1] << 8))) - 1024) / 660;
  // Mengisi r dari satu paket; true kalau paketnya dikenal
  function baca(p, r) {
    if (p.length === 38) {
      r.geser = stik(p, 13);
      r.maju = stik(p, 16);
      r.naik = stik(p, 19);
      r.putar = stik(p, 22);
      r.gimbal = stik(p, 25);
      return true;
    }
    if (p.length === 58) {
      // byte 28 = sakelar mode (0x00 S, 0x10 N, 0x20 C). Byte 29 = tombol, dari rekaman remote pemilik: 0x20 foto, 0x40 rekam, 0x80 pulang (disusul 0x01, diabaikan)
      const t = p[29];
      r.mode = p[27] === 0 && p[28] === 0 ? 2 : p[28] & 0x20 ? 0 : 1;
      r.foto = (t & 0x60) === 0x20 ? 1 : 0;
      r.fn = t & 0x40 ? 1 : 0;
      r.pulang = t & 0x84 ? 1 : 0;
      r.rem = t & 0x02 ? 1 : 0;
      return true;
    }
    return false;
  }

  // Kabar yang dikirim remote sendiri 10 kali per detik lewat kabel HP. Dipakai hanya kalau permintaan stik tidak dijawab
  function bacaDorong(p, r) {
    if (p[9] !== 6 || p[10] !== 5 || p.length < 26) return false;
    r.geser = stik(p, 11);
    r.maju = stik(p, 13);
    r.naik = stik(p, 15);
    r.putar = stik(p, 17);
    r.gimbal = stik(p, 19);
    r.pulang = p[22] & 0x40 ? 1 : 0;
    r.foto = p[23] & 0x40 ? 1 : 0;
    r.fn = p[23] & 0x80 ? 1 : 0;
    return true;
  }

  // padaUbah(tersambung) dipanggil tiap sambungan berubah, padaKabar(teks) kalau ada yang perlu diketahui pengguna
  function pasang(padaUbah, padaKabar) {
    const r = {
        hidup: false,
        naik: 0,
        putar: 0,
        maju: 0,
        geser: 0,
        gimbal: 0,
        mode: 1,
        foto: 0,
        fn: 0,
        pulang: 0,
        rem: 0,
      },
      serial = navigator.serial,
      kabel = window.RemoteKabel;
    let tAkhir = 0,
      port = null; // port = yang sedang dibaca langsung; selama ada, jembatan diabaikan
    const setel = v => {
        if (v === r.hidup) return;
        r.hidup = v;
        if (!v) r.naik = r.putar = r.maju = r.geser = r.gimbal = r.foto = r.fn = r.pulang = r.rem = 0;
        padaUbah?.(v);
      },
      segar = () => {
        tAkhir = performance.now();
        setel(true);
      };
    function sambung() {
      const s = new WebSocket(ALAMAT);
      s.onmessage = e => {
        if (port) return;
        let d;
        try {
          d = JSON.parse(e.data);
        } catch {
          return;
        }
        if (!d.dji_connected) return setel(false);
        // stik ke kanan dan ke atas = positif. Sakelar mode: dial_click -1 = C, 0 = N, 1 = S
        r.naik = angka(d.throttle);
        r.putar = angka(d.yaw);
        r.maju = angka(d.pitch);
        r.geser = angka(d.roll);
        r.gimbal = angka(d.camera);
        r.mode = angka(d.dial_click) + 1;
        r.foto = d.btn_photo;
        r.fn = d.btn_fn;
        r.pulang = d.btn_rtbh;
        r.rem = d.btn_pause;
        segar();
      };
      s.onclose = () => {
        if (!port) setel(false);
        setTimeout(sambung, ULANG);
      };
    }
    async function langsung(p) {
      if (port) return;
      port = p;
      try {
        await p.open({ baudRate: 115200 });
      } catch (e) {
        port = null;
        console.warn('[remote]', e);
        padaKabar?.('Remote tidak bisa dibuka. Tutup program atau tab lain yang memakainya, lalu coba lagi.');
        return;
      }
      let jalan = true,
        mulai = performance.now();
      const urai = pengurai(q => {
          if (baca(q, r)) segar();
        }),
        tulis = p.writable.getWriter();
      const minta = (async () => {
        // remote hanya menjawab kalau ditanya. Tanpa kabar 1 detik (baru dinyalakan) mode simulatornya diminta lagi
        let tMode = -1e9;
        while (jalan) {
          const t = performance.now();
          if (t - tAkhir > 1000 && t - tMode > 1000) {
            tMode = t;
            await tulis.write(paket(0x24, [1]));
            if (!r.hidup && mulai && t - mulai > 3000) {
              mulai = 0;
              padaKabar?.('Remote belum menjawab. Pastikan sudah dinyalakan.');
            }
          }
          await tulis.write(paket(0x01));
          await tulis.write(paket(0x27));
          await tunggu(10);
        }
      })().catch(() => {});
      while (p.readable && jalan) {
        const baris = p.readable.getReader();
        try {
          for (;;) {
            const { value, done } = await baris.read();
            if (done) {
              jalan = false;
              break;
            }
            urai(value);
          }
        } catch (e) {
          if (!p.readable) jalan = false;
        } finally {
          baris.releaseLock();
        }
      }
      jalan = false;
      tulis.abort().catch(() => {});
      await minta;
      try {
        tulis.releaseLock();
        await p.close();
      } catch {}
      port = null;
      setel(false);
    }
    // Di HP, kabel bawaan menjadikan remote pengendali USB dan HP perangkatnya, jadi browser tidak melihat port apa pun; dengan adaptor OTG perannya terbalik
    // dipanggil dari tombol: browser hanya mau menampilkan pilihan port setelah pengguna menekan sesuatu
    const pilih = async () => {
      let p;
      try {
        p = await serial.requestPort({ filters: [{ usbVendorId: DJI }] });
      } catch (e) {
        if (e.name !== 'NotFoundError') console.warn('[remote]', e);
        else if (/Android/i.test(navigator.userAgent))
          padaKabar?.(
            'Remote tidak muncul? Kabel bawaannya hanya terbaca lewat aplikasi Remote Kabel. Tanpa aplikasi itu, pakai adaptor OTG di HP dan kabel data biasa ke remote.',
          );
        return;
      }
      return langsung(p);
    };

    if (kabel) {
      let tStik = -1e9,
        tTanya = 0,
        kosong = 0;
      const urai = pengurai(q => {
        const t = performance.now();
        if (q[10] === 5 ? t - tStik > 300 && bacaDorong(q, r) : baca(q, r)) {
          if (q[10] === 1) tStik = t;
          segar();
        }
      });
      // paket menunggu di aplikasi, jadi layar yang tersendat bukan berarti remote lepas: tiap pertanyaan yang kosong dihitung paling banyak 0,1 detik
      setInterval(() => {
        const s = kabel.ambil(),
          t = performance.now(),
          sela = t - tTanya;
        tTanya = t;
        if (s) {
          kosong = 0;
          urai(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
        } else if ((kosong += Math.min(sela, 100)) > BASI && r.hidup) setel(false);
      }, 8);
    } else if (lokal()) sambung();
    else if (serial) {
      // port yang pernah diizinkan disambung sendiri. Di localhost tidak, supaya tidak berebut dengan jembatan
      const kenal = p => p.getInfo().usbVendorId === DJI;
      serial
        .getPorts()
        .then(L => {
          const p = L.find(kenal);
          if (p) langsung(p);
        })
        .catch(() => {});
      serial.addEventListener('connect', e => {
        if (kenal(e.target)) langsung(e.target);
      });
    }
    if (!kabel)
      setInterval(() => {
        if (r.hidup && !document.hidden && performance.now() - tAkhir > BASI) setel(false);
      }, 100); // tab tersembunyi: pewaktu browser melambat, dan stik memang sudah diabaikan
    return Object.assign(r, { pilih: kabel ? () => kabel.cari() : serial ? pilih : null });
  }
  return { pasang, paket, pengurai, baca, bacaDorong };
})();
