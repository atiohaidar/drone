// Remote DJI asli lewat kabel USB. Jembatan di komputer (npm run dev:bridge) membaca port serial lalu mengirim posisi stik ke ws://127.0.0.1:8765; berkas ini meneruskannya ke Kendali.buat().remote().
// Hanya mencoba tersambung kalau halaman dibuka dari komputer sendiri, supaya pengunjung situs tidak ditanyai izin jaringan lokal.
window.Remote = (() => {
  const ALAMAT = 'ws://127.0.0.1:8765', BASI = 400, ULANG = 2000;          // BASI (ms): tanpa kabar selama ini stik dianggap lepas, drone berhenti sendiri
  const lokal = () => /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), angka = v => Number.isFinite(v) ? Math.max(-1, Math.min(1, v)) : 0;
  function pasang(padaUbah) {
    const r = { hidup: false, naik: 0, putar: 0, maju: 0, geser: 0, gimbal: 0, mode: 1, foto: 0, fn: 0, pulang: 0, rem: 0 }; let tAkhir = 0;
    const setel = v => { if (v === r.hidup) return; r.hidup = v; if (!v) r.naik = r.putar = r.maju = r.geser = r.gimbal = r.foto = r.fn = r.pulang = r.rem = 0; padaUbah?.(v); };
    function sambung() {
      const s = new WebSocket(ALAMAT);
      s.onmessage = e => {
        let d; try { d = JSON.parse(e.data); } catch { return; } if (!d.dji_connected) return setel(false);
        // stik ke kanan dan ke atas = positif. Sakelar mode: dial_click -1 = C, 0 = N, 1 = S
        r.naik = angka(d.throttle); r.putar = angka(d.yaw); r.maju = angka(d.pitch); r.geser = angka(d.roll); r.gimbal = angka(d.camera); r.mode = angka(d.dial_click) + 1; r.foto = d.btn_photo; r.fn = d.btn_fn; r.pulang = d.btn_rtbh; r.rem = d.btn_pause;
        tAkhir = performance.now(); setel(true);
      };
      s.onclose = () => { setel(false); setTimeout(sambung, ULANG); };
    }
    if (lokal()) { sambung(); setInterval(() => { if (r.hidup && performance.now() - tAkhir > BASI) setel(false); }, 100); }
    return r;
  }
  return { pasang };
})();
