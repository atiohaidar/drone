// Info performa: angka kerja game yang benar-benar terukur di perangkat ini. Satu nama global: Info.
//   Dimuat paling awal supaya semua unduhan dan sambungan ikut terhitung. Yang tidak bisa dibaca peramban tidak ditampilkan, tidak ada angka karangan.
//   Internet = yang dilaporkan peramban: berkas yang diunduh (berkas dari simpanan peramban = 0), pesan perantara, dan data main bareng (getStats). Belum termasuk bungkus paket jaringan.
//   Prosesor = bagian waktu yang dipakai putaran game di satu inti. Peramban tidak memberi tahu pemakaian prosesor seluruh perangkat dalam persen.
//   main.js memanggil Info.bingkai(jarak, kerja) tiap gambar. Info.pasang() dipanggil misi.js saat menu dibuat.
window.Info = (() => {
  const net = { berkas: 0, pesan: 0, bareng: 0, buta: 0 },
    sambungan = new Map();
  let tekan = '',
    ping = null,
    aktif = 0;
  // ---------- internet ----------
  const catat = e => {
    if (e.transferSize) net.berkas += e.transferSize;
    else if (
      !e.decodedBodySize &&
      e.responseEnd &&
      new URL(e.name, location.href).origin !== location.origin &&
      /^http/.test(e.name)
    )
      net.buta++;
  };
  try {
    new PerformanceObserver(l => l.getEntries().forEach(catat)).observe({ type: 'resource', buffered: true });
    new PerformanceObserver(l => l.getEntries().forEach(catat)).observe({
      type: 'navigation',
      buffered: true,
    });
  } catch {}
  const besar = d =>
    typeof d === 'string' ? new TextEncoder().encode(d).length : (d && (d.byteLength ?? d.size)) || 0;
  if (window.WebSocket) {
    const A = WebSocket;
    window.WebSocket = class extends A {
      constructor(u, p) {
        p === undefined ? super(u) : super(u, p);
        this.hitung = !/^wss?:\/\/(localhost|127\.)/.test(this.url);
        if (this.hitung)
          this.addEventListener('message', e => {
            net.pesan += besar(e.data);
          });
      }
      send(d) {
        if (this.hitung) net.pesan += besar(d);
        return super.send(d);
      }
    };
  }
  if (window.RTCPeerConnection) {
    const A = RTCPeerConnection;
    window.RTCPeerConnection = class extends A {
      constructor(...a) {
        super(...a);
        sambungan.set(this, 0);
      }
      close() {
        baca(this);
        return super.close();
      }
    };
  }
  async function baca(pc) {
    try {
      let n = 0,
        p = null;
      (await pc.getStats()).forEach(s => {
        if (s.type !== 'candidate-pair') return;
        n += (s.bytesSent || 0) + (s.bytesReceived || 0);
        if (s.nominated && s.state === 'succeeded' && s.currentRoundTripTime != null)
          p = s.currentRoundTripTime * 1000;
      });
      const l = sambungan.get(pc);
      if (l === undefined) return null;
      if (n > l) {
        net.bareng += n - l;
        sambungan.set(pc, n);
      }
      if (pc.connectionState === 'closed') {
        sambungan.delete(pc);
        return null;
      }
      return pc.connectionState === 'connected' ? { p } : null;
    } catch {
      if (pc.connectionState === 'closed') sambungan.delete(pc);
      return null;
    }
  }
  let sibuk = false;
  async function bacaSemua() {
    if (sibuk) return;
    sibuk = true;
    const h = (await Promise.all([...sambungan.keys()].map(baca))).filter(Boolean),
      P = h.map(x => x.p).filter(x => x != null);
    aktif = h.length;
    ping = P.length ? P.reduce((a, b) => a + b) / P.length : null;
    sibuk = false;
  }
  // ---------- gambar dan prosesor ----------
  let n = 0,
    jumlah = 0,
    kerja = 0,
    mulai = performance.now(),
    hasil = null;
  function bingkai(jarak, k) {
    n++;
    jumlah += jarak;
    kerja += k;
  }
  function petik() {
    const t = performance.now(),
      d = t - mulai;
    hasil = n ? { fps: (n * 1000) / d, ms: jumlah / n, kerja: kerja / n, pros: (100 * kerja) / d } : null;
    n = jumlah = kerja = 0;
    mulai = t;
  }
  // ---------- tampilan ----------
  const KUNCI = 'drone-info',
    mb = b =>
      (b / 1e6).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' MB',
    kb = b => Math.round(b / 1000).toLocaleString('id-ID') + ' KB';
  let menuBuka = null,
    el = null,
    tampil = false,
    lalu = 0,
    tLalu = 0,
    detak = 0;
  try {
    tampil = localStorage.getItem(KUNCI) === '1';
  } catch {}
  function data() {
    const L = window.Tempat && Tempat.lancar,
      m = performance.memory,
      total = net.berkas + net.pesan + net.bareng,
      t = performance.now(),
      laju = tLalu ? Math.max(0, total - lalu) / ((t - tLalu) / 1000) : 0;
    lalu = total;
    tLalu = t;
    const D = [];
    if (hasil)
      D.push(
        ['FPS', Math.round(hasil.fps)],
        ['Jeda gambar', Math.round(hasil.ms) + ' ms'],
        ['Prosesor (game)', Math.round(hasil.pros) + '% satu inti'],
      );
    if (L && L.gpu != null) D.push(['Kartu grafis', Math.round(L.gpu) + ' ms']);
    if (tekan) D.push(['Prosesor (semua)', tekan]);
    if (m && m.usedJSHeapSize) D.push(['Memori kode', Math.round(m.usedJSHeapSize / 1e6) + ' MB']);
    if (typeof engine !== 'undefined' && engine)
      D.push(['Resolusi', engine.getRenderWidth() + ' × ' + engine.getRenderHeight()]);
    D.push(
      ['Internet', mb(total)],
      ['Internet/detik', kb(laju)],
      ['Main bareng', net.bareng < 1e6 ? kb(net.bareng) : mb(net.bareng)],
    );
    if (aktif) D.push(['Tersambung', aktif + ' orang']);
    if (aktif && ping != null) D.push(['Ping', Math.round(ping) + ' ms']);
    return D;
  }
  async function segar() {
    petik();
    if (tampil || ++detak % 5 === 0)
      if (sambungan.size) await bacaSemua();
      else {
        aktif = 0;
        ping = null;
      }
    if (!tampil || !el) return;
    el.hidden = !!(menuBuka && menuBuka());
    if (el.hidden) return;
    el.replaceChildren(
      ...data().flatMap(([a, b]) => {
        const x = document.createElement('span'),
          y = document.createElement('b');
        x.textContent = a;
        y.textContent = b;
        return [x, y];
      }),
    );
  }
  function pasang(menu) {
    menuBuka = menu;
    const s = document.createElement('style');
    s.textContent =
      '#info{position:absolute;left:120px;top:50px;z-index:3;display:grid;grid-template-columns:auto auto;gap:0 10px;padding:6px 9px;border-radius:8px;background:#10130fb8;color:#fff;font:500 11px/1.45 Inter,system-ui,sans-serif;pointer-events:none;font-variant-numeric:tabular-nums}#info[hidden]{display:none}#info span{color:#dadad3}#info b{text-align:right;font-weight:600;white-space:nowrap}@media(max-height:500px){#info{grid-template-columns:auto auto auto auto;font-size:10.5px}#info b:nth-of-type(odd){margin-right:8px}}@media(min-width:900px) and (min-height:600px){#info{left:200px;font-size:13px}}';
    document.head.append(s);
    el = document.createElement('div');
    el.id = 'info';
    el.hidden = !tampil;
    el.setAttribute('aria-label', 'Info performa');
    document.getElementById('ui').append(el);
    setInterval(segar, 1000);
    if (window.PressureObserver)
      try {
        const N = { nominal: 'santai', fair: 'sedang', serious: 'berat', critical: 'sangat berat' };
        new PressureObserver(r => {
          tekan = N[r[r.length - 1].state] || '';
        })
          .observe('cpu', { sampleInterval: 1000 })
          ?.catch?.(() => {});
      } catch {}
  }
  return {
    bingkai,
    pasang,
    data,
    net,
    baca: bacaSemua,
    get tampil() {
      return tampil;
    },
    set tampil(v) {
      tampil = !!v;
      try {
        localStorage.setItem(KUNCI, v ? '1' : '0');
      } catch {}
      if (el) el.hidden = !tampil;
      segar();
    },
  };
})();
