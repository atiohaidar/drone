// Main bareng: sambungan langsung antar perangkat (WebRTC). Satu nama global: Jaring.
// Perantara umum (relay Nostr, lewat pustaka/trystero.js, MIT) hanya dipakai supaya perangkat saling menemukan; isinya disandi dengan kode ruangan. Sesudah itu data jalan langsung antar perangkat.
//   J = await Jaring.buka(kode, diri)   diri = keterangan sendiri { nama, warna, lokasi, suasana, siap, ... }
//   J.id, J.diri, J.teman: Map id -> { id, diri, ping (ms), geser (jam dia - jam sini, ms), dengar (jam terakhir ada data) }
//   J.ubah({...}) kabarkan perubahan diri; J.kirim(jenis, isi, ke?) andal dan berurutan; J.kirimGerak(daftar) cepat, yang hilang dibiarkan; J.pada(nama, f): masuk, keluar, diri, penuh, gerak, dan jenis pesan apa pun; J.tutup()
//   Lebih dari 5 orang: satu perangkat jadi server. Semua tetap saling tersambung; hanya data gerak (yang besar) dikirim lewat server, jadi kalau server hilang semua langsung kembali ke jalur langsung
//   J.server = id server atau ''; J.maks; J.jadiServer(maks), J.lepasServer(), J.tolakServer(); J.pada('cariServer', ya) = butuh yang mau, 'server' = berganti, 'titip' (teman, v, o, w, t) = gerak lewat server
//   await Jaring.cek() = 'ok' | 'offline' | 'perantara' (tidak ada perantara yang bisa dibuka) | 'udp' (sambungan langsung ke luar jaringan diblokir) | 'sulit' (nomor pintu keluar berganti tiap tujuan, sebagian orang tidak akan tersambung)
//   Jaring.qr(teks) = matriks QR (larik baris 0/1)
window.Jaring = (() => {
  'use strict';
  const APLIKASI = 'terbang-bareng-9d41c7',
    MAKS = 5,
    MAKS_SERVER = 12,
    SABAR = 30000,
    UKURAN = 36,
    kini = () => performance.now();
  const PERANTARA = [
    'wss://nos.lol',
    'wss://relay.damus.io',
    'wss://relay.primal.net',
    'wss://relay.snort.social',
    'wss://relay.nostr.net',
    'wss://nostr.data.haus',
    'wss://yabu.me',
  ];
  const dasar = document.currentScript
    ? new URL('pustaka/trystero.js', document.currentScript.src).href
    : 'pustaka/trystero.js';
  let pustaka = null;
  const muat = () =>
    pustaka ||
    (pustaka = window.Trystero
      ? Promise.resolve()
      : new Promise((ok, gagal) => {
          const s = document.createElement('script');
          s.src = dasar;
          s.onload = () => ok();
          s.onerror = () => {
            pustaka = null;
            gagal(new Error('pustaka tidak termuat'));
          };
          document.head.append(s);
        }));
  const kodeBaru = () => {
    const a = new Uint32Array(1);
    do crypto.getRandomValues(a);
    while (a[0] >= 4294000000);
    return String(a[0] % 1e6).padStart(6, '0');
  };
  const kodeSah = s => {
    const k = String(s || '').replace(/\D/g, '');
    return k.length === 6 ? k : '';
  };

  // masuk lagi ke ruangan yang baru saja ditinggalkan: tunggu keluarnya selesai, lalu beri waktu perangkat lain melupakan sambungan lama. Tanpa jeda ini mereka baru mau tersambung lagi 15 detik kemudian
  const pergi = new Map(),
    JEDA_MASUK = 2000;
  // perantara mengirim lagi pesan 60 detik terakhir. Saat masuk ulang isinya ajakan dari sesi yang sudah ditutup; kalau dijawab, sambungan macet 23 detik. Jadi pesan simpanan (yang datang sebelum tanda EOSE) dibuang; yang baru tetap dibaca
  // Perantara yang lambat juga bisa mengantar ajakan lama sesudah orangnya keluar. Jadi tiap orang yang keluar dicatat waktunya menurut jam dia sendiri, dan pesan yang dibuat sebelum itu dibuang
  const jamDia = new Map(),
    matiSampai = new Map(),
    detikIni = () => Date.now() / 1000;
  const anggapKeluar = id => {
    const s = jamDia.get(id);
    if (s !== undefined) matiSampai.set(id, detikIni() - s);
  };
  const basi = d => {
    let e;
    try {
      e = JSON.parse(d)[2];
      const id = JSON.parse(e.content).peerId,
        t = +e.created_at;
      if (typeof id !== 'string' || !t) return false;
      const s = detikIni() - t;
      if (!(jamDia.get(id) <= s)) {
        if (jamDia.size > 500) jamDia.clear();
        jamDia.set(id, s);
      }
      return t <= matiSampai.get(id);
    } catch {
      return false;
    }
  };
  let buangSampai = 0;
  if (window.WebSocket) {
    const A = window.WebSocket;
    window.WebSocket = class extends A {
      constructor(u, p) {
        p === undefined ? super(u) : super(u, p);
        const habis = (this.habis = new Set());
        this.addEventListener('message', e => {
          const d = e.data;
          if (typeof d !== 'string') return;
          const m = /^\s*\[\s*"(EVENT|EOSE)"\s*,\s*"([^"]+)"/.exec(d);
          if (!m) return;
          if (m[1] === 'EOSE') habis.add(m[2]);
          else if ((!habis.has(m[2]) && kini() < buangSampai) || basi(d)) e.stopImmediatePropagation();
        });
      }
      send(d) {
        if (typeof d === 'string' && d.startsWith('["REQ","'))
          this.habis.delete(d.slice(8, d.indexOf('"', 8)));
        return super.send(d);
      }
    };
  }
  async function buka(kode, diri, atur = {}) {
    await muat();
    const kunci = (atur.aplikasi || APLIKASI) + kode;
    for (let p; (p = pergi.get(kunci));) {
      await p.selesai;
      if (kini() - p.t < 70000) buangSampai = kini() + 70000;
      const s = JEDA_MASUK - (kini() - p.t);
      if (s > 0) await new Promise(r => setTimeout(r, s));
      if (pergi.get(kunci) === p) pergi.delete(kunci);
    }
    const dengar = new Map(),
      kabarkan = (n, ...a) => {
        for (const f of dengar.get(n) || [])
          try {
            f(...a);
          } catch (e) {
            console.warn('jaring', n, e);
          }
      };
    const J = {
      kode,
      id: '',
      diri: { nama: '', warna: 0, siap: false, ...diri, masuk: Date.now() },
      teman: new Map(),
      hidup: true,
      pada(n, f) {
        if (!dengar.has(n)) dengar.set(n, []);
        dengar.get(n).push(f);
        return J;
      },
    };
    const ruang = Trystero.joinRoom(
      {
        appId: atur.aplikasi || APLIKASI,
        password: kode,
        identity: 'none',
        relayConfig: {
          urls: atur.perantara || window.__ujiPerantara || PERANTARA,
          warnOnRelayFailure: false,
        },
      },
      kode,
    );
    const aDiri = ruang.makeAction('diri'),
      aAcara = ruang.makeAction('acara'),
      diam = p => p && p.catch && p.catch(() => {});
    ruang.getSelf().then(s => {
      J.id = s.peerId || s.id || '';
    });
    J.server = '';
    J.maks = MAKS;
    J.peta = [];
    let mencari = false,
      tSabar = 0,
      detik = 0;
    const nomor = new Map(),
      menolak = new Set();
    const penuh = () => {
      clearTimeout(tSabar);
      kabarkan('penuh');
      J.tutup();
    };
    // ruangan acak (atur.acak): tidak pernah ada server; yang ke-6 langsung diberi tahu penuh supaya pindah ke ruangan berikutnya
    function periksa() {
      // dipanggil tiap ada yang masuk, keluar, atau server berganti
      if (!J.hidup) return;
      const U = urut(),
        aku = U.findIndex(s => s.id === J.id);
      if (atur.acak) {
        if (aku >= MAKS && !tSabar)
          tSabar = setTimeout(() => {
            tSabar = 0;
            if (J.hidup && urut().findIndex(s => s.id === J.id) >= MAKS) penuh();
          }, 1200);
        return;
      }
      if (J.server && aku >= J.maks) return penuh();
      const butuh = !J.server && U.length > MAKS;
      if (butuh !== mencari) {
        mencari = butuh;
        menolak.clear();
        clearTimeout(tSabar);
        if (butuh)
          tSabar = setTimeout(() => {
            if (mencari && urut().findIndex(s => s.id === J.id) >= MAKS) penuh();
          }, SABAR);
        kabarkan('cariServer', butuh);
      }
      if (butuh && aku >= MAKS) {
        const P = U.slice(0, MAKS).filter(s => s.diri.siap);
        if (P.length && menolak.size && P.every(s => menolak.has(s.id))) penuh();
      }
    }
    const petakan = () => {
      if (J.server !== J.id) return;
      for (const id of [J.id, ...J.teman.keys()]) if (!nomor.has(id)) nomor.set(id, nomor.size);
      J.peta = [...nomor.keys()];
      J.kirim('server', { ya: 1, maks: J.maks, peta: J.peta });
    };
    J.jadiServer = (maks = MAKS_SERVER) => {
      if (!J.hidup || J.server || atur.acak) return false;
      J.server = J.id;
      J.maks = Math.max(MAKS, Math.min(MAKS_SERVER, maks));
      nomor.clear();
      petakan();
      kabarkan('server');
      periksa();
      return true;
    };
    J.lepasServer = () => {
      if (J.server !== J.id) return;
      J.server = '';
      J.maks = MAKS;
      J.kirim('server', { ya: 0 });
      kabarkan('server');
      periksa();
    };
    J.tolakServer = () => J.kirim('tolakServer', {});
    function kabarServer(q, d) {
      if (atur.acak) return;
      if (d.ya) {
        const U = urut(),
          ke = id => U.findIndex(s => s.id === id);
        if (
          J.server &&
          J.server !== q.id &&
          (J.server === J.id || J.teman.has(J.server)) &&
          ke(J.server) >= 0 &&
          ke(J.server) < ke(q.id)
        ) {
          if (J.server === J.id) petakan();
          return;
        } // dua orang setuju bersamaan: yang lebih lama di ruangan yang jadi
        const ganti = J.server !== q.id;
        J.server = q.id;
        J.maks = Math.max(MAKS, Math.min(MAKS_SERVER, d.maks | 0));
        J.peta = Array.isArray(d.peta) ? d.peta.map(String) : [];
        if (ganti) kabarkan('server');
        periksa();
      } else if (J.server === q.id) {
        J.server = '';
        J.maks = MAKS;
        J.peta = [];
        kabarkan('server');
        periksa();
      }
    }
    // urutan memakai jam tiap perangkat, dan jam bisa salah. Umur di ruangan yang menentukan: yang baru datang selalu di belakang yang sudah lama
    const tMulai = kini(),
      umur = () => Math.round(kini() - tMulai),
      diriKu = () => ({ ...J.diri, umur: umur() });
    const urut = () =>
      [{ id: J.id, diri: J.diri }, ...J.teman.values()]
        .filter(q => q.diri)
        .sort((a, b) => a.diri.masuk - b.diri.masuk || (a.id < b.id ? -1 : 1));
    J.urut = urut;
    function jalurCepat(q) {
      // satu jalur tanpa urutan dan tanpa kirim ulang, dibuat dengan nomor yang sama di kedua sisi
      const pc = ruang.getPeers()[q.id]?.connection;
      if (!pc) return;
      const c = pc.createDataChannel('gerak', {
        negotiated: true,
        id: 900,
        ordered: false,
        maxRetransmits: 0,
      });
      c.binaryType = 'arraybuffer';
      q.jalur = c;
      c.onopen = () => {
        q.nPing = 0;
        ping(q);
      };
      c.onmessage = e => {
        const v = new DataView(e.data),
          j = v.getUint8(0),
          t = kini();
        q.dengar = t;
        if (j === 1) {
          const b = new DataView(new ArrayBuffer(17));
          b.setUint8(0, 2);
          b.setFloat64(1, v.getFloat64(1));
          b.setFloat64(9, t);
          kirimBuf(q, b.buffer);
        } else if (j === 2) {
          const t0 = v.getFloat64(1),
            r = t - t0;
          q.contoh.push([r, v.getFloat64(9) - (t + t0) / 2]);
          if (q.contoh.length > 12) q.contoh.shift();
          let m = q.contoh[0];
          for (const s of q.contoh) if (s[0] < m[0]) m = s;
          q.geser = m[1];
          q.ping = m[0];
          q.jamSiap = true;
        } else if (j === 3) {
          if (J.server === J.id && q.jamSiap) {
            q.titip = v;
            q.tTitip = v.getFloat64(2) - q.geser;
          }
          kabarkan('gerak', q, v, t);
        } else if (j === 4 && q.id === J.server) {
          q.tServer = t;
          if (!q.jamSiap) return;
          const w = v.getFloat64(2) - q.geser;
          bacaGerak(v, (no, tanda, o) => {
            const s = J.teman.get(J.peta[v.getUint8(o + 32)]);
            if (s) {
              s.dengar = t;
              kabarkan('titip', s, v, o, w - v.getUint16(o + 34) / 10, t);
            }
          });
        }
      };
    }
    const kirimBuf = (q, b) => {
      const c = q.jalur;
      if (c && c.readyState === 'open' && c.bufferedAmount < 4096)
        try {
          c.send(b);
        } catch {}
    };
    const ping = q => {
      if (!J.hidup || !J.teman.has(q.id)) return;
      const b = new DataView(new ArrayBuffer(9));
      b.setUint8(0, 1);
      b.setFloat64(1, kini());
      kirimBuf(q, b.buffer);
      setTimeout(ping, ++q.nPing < 10 ? 120 : 1500, q);
    };
    ruang.onPeerJoin(({ peerId }) => {
      const q = {
        id: peerId,
        diri: null,
        ping: 0,
        geser: 0,
        contoh: [],
        dengar: kini(),
        jalur: null,
        nPing: 0,
      };
      J.teman.set(peerId, q);
      try {
        jalurCepat(q);
      } catch (e) {
        console.warn('jaring', e);
      }
      diam(aDiri.send(diriKu(), { target: peerId }));
    });
    ruang.onPeerLeave(({ peerId }) => {
      const q = J.teman.get(peerId);
      if (!q) return;
      J.teman.delete(peerId);
      anggapKeluar(peerId);
      menolak.delete(peerId);
      if (q.diri) kabarkan('keluar', q);
      if (J.server === peerId) {
        J.server = '';
        J.maks = MAKS;
        J.peta = [];
        kabarkan('server');
      } else if (J.server === J.id && urut().length < MAKS) J.lepasServer();
      periksa();
    });
    ruang.onError(e => {
      J.galat = e.code;
      kabarkan('galat', e);
    });
    aDiri.onMessage((d, { peerId }) => {
      const q = J.teman.get(peerId);
      if (!q || !d || typeof d !== 'object') return;
      const baru = !q.diri;
      q.diri = {
        ...d,
        nama: String(d.nama || '').slice(0, 14),
        warna: Math.min(MAKS_SERVER - 1, Math.max(0, d.warna | 0)),
        masuk: +d.masuk || 0,
      };
      {
        const beda = (+d.umur || 0) - umur();
        if (beda > 1500 && q.diri.masuk >= J.diri.masuk) {
          J.diri.masuk = q.diri.masuk + 1;
          diam(aDiri.send(diriKu()));
        } else if (beda < -1500 && q.diri.masuk <= J.diri.masuk) q.diri.masuk = J.diri.masuk + 1;
      }
      if (baru) {
        petakan();
        kabarkan('masuk', q);
      } else kabarkan('diri', q);
      periksa();
    });
    aAcara.onMessage((d, { peerId }) => {
      const q = J.teman.get(peerId);
      if (q && Array.isArray(d)) {
        q.dengar = kini();
        if (d[0] === 'server') return kabarServer(q, d[1] || {});
        if (d[0] === 'tolakServer') {
          menolak.add(peerId);
          return periksa();
        }
        kabarkan(d[0], q, d[1] || {});
      }
    });
    J.ubah = d => {
      Object.assign(J.diri, d);
      if (J.teman.size) diam(aDiri.send(diriKu()));
    };
    J.kirim = (jenis, isi, ke) => {
      if (J.hidup && J.teman.size && (!ke || J.teman.has(ke)))
        diam(aAcara.send([jenis, isi], ke ? { target: ke } : undefined));
    };
    // gerak: tiap benda { no, p, v, q [x,y,z,w], yaw, putar 0..1, tanda }. Waktu = jam pengirim
    J.kirimGerak = L => {
      if (!J.teman.size) return;
      const b = new ArrayBuffer(10 + L.length * UKURAN),
        v = new DataView(b);
      v.setUint8(0, 3);
      v.setUint8(1, L.length);
      v.setFloat64(2, kini());
      let o = 10;
      for (const s of L) {
        v.setUint8(o, s.no);
        v.setUint8(o + 1, s.tanda);
        v.setFloat32(o + 2, s.p.x);
        v.setFloat32(o + 6, s.p.y);
        v.setFloat32(o + 10, s.p.z);
        const k = (e, f) => v.setInt16(e, Math.max(-32767, Math.min(32767, Math.round(f))));
        k(o + 14, s.v.x * 500);
        k(o + 16, s.v.y * 500);
        k(o + 18, s.v.z * 500);
        for (let i = 0; i < 4; i++) k(o + 20 + i * 2, s.q[i] * 32767);
        k(o + 28, Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)) * 10000);
        v.setUint8(o + 30, Math.max(0, Math.min(255, s.putar * 200)));
        v.setUint8(o + 31, s.n & 255);
        v.setUint32(o + 32, 0);
        o += UKURAN;
      }
      if (J.server === J.id) return kirimServer(v, L.length);
      const S = J.teman.get(J.server),
        t = kini(),
        lewat =
          S && S.jamSiap && S.diri && S.diri.lihat !== false && t - S.tServer < 800 && J.peta.includes(J.id); // server diam 0,8 detik = jalur langsung lagi
      for (const q of J.teman.values())
        if (
          !lewat ||
          q === S ||
          !J.peta.includes(q.id) ||
          (J.diri.lomba && q.diri && q.diri.lomba === J.diri.lomba)
        )
          kirimBuf(q, b);
    };
    // server: gerak sendiri dan gerak terbaru semua orang dalam satu paket, sama untuk semua. Drone yang diam cukup seperempatnya
    function kirimServer(v0, n0) {
      const t = kini(),
        A = [[v0, n0, t, nomor.get(J.id)]];
      detik++;
      for (const q of J.teman.values())
        if (q.titip && nomor.has(q.id)) {
          const v = q.titip,
            n = v.getUint8(1);
          if (v.byteLength < 10 + n * UKURAN) {
            q.titip = null;
            continue;
          }
          let gerak = n > 1;
          for (let i = 24; i < 30; i += 2) if (Math.abs(v.getInt16(i)) > 10) gerak = true;
          if (!gerak && (detik + nomor.get(q.id)) % 4) continue;
          A.push([v, n, q.tTitip, nomor.get(q.id)]);
          q.titip = null;
        }
      const N = Math.min(
          60,
          A.reduce((s, a) => s + a[1], 0),
        ),
        b = new Uint8Array(10 + N * UKURAN),
        w = new DataView(b.buffer);
      w.setUint8(0, 4);
      w.setUint8(1, N);
      w.setFloat64(2, t);
      let k = 0;
      for (const [v, n, tw, no] of A)
        for (let i = 0; i < n && k < N; i++, k++) {
          const o = 10 + k * UKURAN;
          b.set(new Uint8Array(v.buffer, v.byteOffset + 10 + i * UKURAN, UKURAN), o);
          w.setUint8(o + 32, no);
          w.setUint16(o + 34, Math.max(0, Math.min(65535, (t - tw) * 10)));
        }
      for (const q of J.teman.values()) kirimBuf(q, b.buffer);
    }
    J.tutup = () => {
      if (!J.hidup) return Promise.resolve();
      J.hidup = false;
      clearTimeout(tSabar);
      removeEventListener('pagehide', J.tutup);
      for (const id of J.teman.keys()) anggapKeluar(id);
      J.teman.clear();
      const p = { t: kini(), selesai: Promise.resolve(ruang.leave()).catch(() => {}) };
      pergi.set(kunci, p);
      return p.selesai;
    };
    addEventListener('pagehide', J.tutup);
    return J;
  }
  // membaca paket gerak; f(no, tanda, o, v) dengan o = letak datanya
  function bacaGerak(v, f) {
    const n = v.getUint8(1);
    if (v.byteLength < 10 + n * UKURAN) return;
    for (let i = 0, o = 10; i < n; i++, o += UKURAN) f(v.getUint8(o), v.getUint8(o + 1), o);
  }

  // Letak drone jauh di layar ini: tebak dari letak, laju, dan percepatan terakhir, lalu selisih dengan tebakan lama dihilangkan pelan-pelan supaya tidak melompat
  class Bayang {
    constructor() {
      this.t = -1;
      this.p = [0, 0, 0];
      this.v = [0, 0, 0];
      this.a = [0, 0, 0];
      this.q = [0, 0, 0, 1];
      this.g = [0, 0, 0];
      this.s = [0, 0, 0];
      this.qs = [0, 0, 0, 1];
      this.vs = [0, 0, 0];
      this.yaw = 0;
      this.putar = 0;
      this.tanda = 0;
      this.n = 0;
      this.ada = false;
      this.tl = 0;
    }
    isi(d, o, t, tk) {
      // t = waktu paket di jam sini
      if (t <= this.t) return;
      const P = [d.getFloat32(o + 2), d.getFloat32(o + 6), d.getFloat32(o + 10)],
        W = [d.getInt16(o + 14) / 500, d.getInt16(o + 16) / 500, d.getInt16(o + 18) / 500],
        dt = (t - this.t) / 1000;
      if (!P.every(Number.isFinite)) return;
      if (this.ada) {
        this.tebak(tk);
        for (let i = 0; i < 3; i++)
          this.a[i] = dt < 0.3 ? Math.max(-12, Math.min(12, (W[i] - this.v[i]) / dt)) : 0;
      }
      const s = this.s.slice(),
        ada = this.ada;
      this.p = P;
      this.v = W;
      this.t = t;
      this.ada = true;
      this.tanda = d.getUint8(o + 1);
      this.yaw = d.getInt16(o + 28) / 10000;
      this.putar = d.getUint8(o + 30) / 200;
      this.n = d.getUint8(o + 31);
      for (let i = 0; i < 4; i++) this.q[i] = d.getInt16(o + 20 + i * 2) / 32767;
      this.g = [0, 0, 0];
      this.tebak(tk);
      if (ada) {
        const e = [s[0] - this.s[0], s[1] - this.s[1], s[2] - this.s[2]];
        if (Math.hypot(...e) < 6) {
          this.g = e;
          this.tg = tk;
          for (let i = 0; i < 3; i++) this.s[i] += e[i];
        } else this.qs = this.q.slice();
      } else this.qs = this.q.slice();
    }
    tebak(tk) {
      const d = Math.max(0, Math.min(0.25, (tk - this.t) / 1000)),
        e = this.g[0] || this.g[1] || this.g[2] ? Math.exp(-(tk - this.tg) / 90) : 0;
      for (let i = 0; i < 3; i++) {
        this.s[i] = this.p[i] + this.v[i] * d + (this.a[i] * d * d) / 2 + this.g[i] * e;
        this.vs[i] = this.v[i] + this.a[i] * d;
      }
    }
    maju(tk) {
      this.tebak(tk);
      const dt = Math.min(0.1, (tk - this.tl) / 1000),
        k = 1 - Math.exp(-dt * 22),
        a = this.qs,
        b = this.q,
        s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
      this.tl = tk;
      let l = 0;
      for (let i = 0; i < 4; i++) {
        a[i] += (b[i] * s - a[i]) * k;
        l += a[i] * a[i];
      }
      l = Math.sqrt(l) || 1;
      for (let i = 0; i < 4; i++) a[i] /= l;
      return this;
    }
  }

  // ---------- QR: teks bita, koreksi M, versi 3 sampai 6 (paling panjang 106 huruf) ----------
  const QV = { 3: [1, 44, 26], 4: [2, 32, 18], 5: [2, 43, 24], 6: [4, 27, 16] };
  function qr(teks) {
    const D = new TextEncoder().encode(teks),
      ver = [3, 4, 5, 6].find(v => QV[v][0] * QV[v][1] >= D.length + 2);
    if (!ver) return null;
    const [nb, nd, ne] = QV[ver],
      N = 17 + ver * 4,
      bit = [];
    const isi = (v, n) => {
      for (let i = n - 1; i >= 0; i--) bit.push((v >> i) & 1);
    };
    isi(4, 4);
    isi(D.length, 8);
    for (const b of D) isi(b, 8);
    const K = nb * nd * 8;
    isi(0, Math.min(4, K - bit.length));
    while (bit.length & 7) bit.push(0);
    for (let i = 0; bit.length < K; i++) isi(i & 1 ? 17 : 236, 8);
    const B = [];
    for (let i = 0; i < K; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bit[i + j];
      B.push(v);
    }
    const E = new Uint8Array(512),
      L = new Uint8Array(256);
    for (let i = 0, x = 1; i < 255; i++) {
      E[i] = E[i + 255] = x;
      L[x] = i;
      x = (x << 1) ^ (x & 128 ? 285 : 0);
    }
    const kali = (a, b) => (a && b ? E[L[a] + L[b]] : 0);
    let g = [1];
    for (let i = 0; i < ne; i++) {
      const h = Array(g.length + 1).fill(0);
      g.forEach((c, j) => {
        h[j] ^= c;
        h[j + 1] ^= kali(c, E[i]);
      });
      g = h;
    }
    const bl = [],
      ec = [];
    for (let b = 0; b < nb; b++) {
      const d = B.slice(b * nd, b * nd + nd),
        r = [...d, ...Array(ne).fill(0)];
      for (let i = 0; i < nd; i++) {
        const c = r[i];
        if (c) for (let j = 0; j < g.length; j++) r[i + j] ^= kali(g[j], c);
      }
      bl.push(d);
      ec.push(r.slice(nd));
    }
    const W = [];
    for (let i = 0; i < nd; i++) for (const b of bl) W.push(b[i]);
    for (let i = 0; i < ne; i++) for (const b of ec) W.push(b[i]);
    const M = Array.from({ length: N }, () => Array(N).fill(-1)),
      taruh = (y, x, v) => {
        if (y >= 0 && x >= 0 && y < N && x < N) M[y][x] = v;
      };
    for (const [a, b] of [
      [0, 0],
      [0, N - 7],
      [N - 7, 0],
    ])
      for (let y = -1; y < 8; y++)
        for (let x = -1; x < 8; x++)
          taruh(
            a + y,
            b + x,
            y >= 0 &&
              y < 7 &&
              x >= 0 &&
              x < 7 &&
              (y % 6 === 0 || x % 6 === 0 || (y > 1 && y < 5 && x > 1 && x < 5))
              ? 1
              : 0,
          );
    const c = N - 7;
    for (let y = -2; y < 3; y++)
      for (let x = -2; x < 3; x++) M[c + y][c + x] = Math.max(Math.abs(x), Math.abs(y)) === 1 ? 0 : 1;
    for (let i = 8; i < N - 8; i++) M[6][i] = M[i][6] = i & 1 ? 0 : 1;
    const F = [];
    for (let i = 0; i < 9; i++) {
      F.push([8, i], [i, 8]);
      if (i < 8) F.push([8, N - 1 - i], [N - 1 - i, 8]);
    }
    for (const [y, x] of F) if (M[y][x] < 0) M[y][x] = 0;
    M[N - 8][8] = 1;
    const kosong = M.map(r => r.map(v => v < 0));
    let k = 0;
    for (let x = N - 1, naik = true; x > 0; x -= 2, naik = !naik) {
      if (x === 6) x--;
      for (let i = 0; i < N; i++) {
        const y = naik ? N - 1 - i : i;
        for (const u of [x, x - 1])
          if (kosong[y][u]) {
            M[y][u] = k < W.length * 8 ? (W[k >> 3] >> (7 - (k & 7))) & 1 : 0;
            k++;
          }
      }
    }
    const T = [
      (y, x) => (y + x) % 2,
      y => y % 2,
      (y, x) => x % 3,
      (y, x) => (y + x) % 3,
      (y, x) => ((y >> 1) + ((x / 3) | 0)) % 2,
      (y, x) => ((y * x) % 2) + ((y * x) % 3),
      (y, x) => (((y * x) % 2) + ((y * x) % 3)) % 2,
      (y, x) => (((y + x) % 2) + ((y * x) % 3)) % 2,
    ];
    let baik = null,
      nb0 = 1e9;
    for (let m = 0; m < 8; m++) {
      const Q = M.map((r, y) => r.map((v, x) => (kosong[y][x] && !T[m](y, x) ? v ^ 1 : v)));
      let f = m;
      let e = f << 10;
      for (let i = 14; i >= 10; i--) if ((e >> i) & 1) e ^= 0x537 << (i - 10);
      f = ((f << 10) | e) ^ 0x5412;
      const b = i => (f >> i) & 1; // koreksi M = 00
      for (let i = 0; i < 6; i++) {
        Q[i][8] = b(i);
        Q[8][5 - i] = b(9 + i);
      }
      Q[7][8] = b(6);
      Q[8][8] = b(7);
      Q[8][7] = b(8);
      for (let i = 0; i < 8; i++) Q[8][N - 1 - i] = b(i);
      for (let i = 8; i < 15; i++) Q[N - 15 + i][8] = b(i);
      let s = 0,
        hitam = 0;
      for (const G of [Q, Q[0].map((_, x) => Q.map(r => r[x]))])
        for (const r of G) {
          let n = 1;
          for (let i = 1; i <= N; i++)
            if (i < N && r[i] === r[i - 1]) n++;
            else {
              if (n > 4) s += n - 2;
              n = 1;
            }
          const t = r.join('');
          for (const p of ['10111010000', '00001011101'])
            for (let i = t.indexOf(p); i >= 0; i = t.indexOf(p, i + 1)) s += 40;
        }
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          hitam += Q[y][x];
          if (y && x && Q[y][x] === Q[y - 1][x] && Q[y][x] === Q[y][x - 1] && Q[y][x] === Q[y - 1][x - 1])
            s += 3;
        }
      s += Math.floor(Math.abs(hitam / N / N - 0.5) * 20) * 10;
      if (s < nb0) {
        nb0 = s;
        baik = Q;
      }
    }
    return baik;
  }
  // ---------- cek jaringan ----------
  const PENUNJUK = ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'];
  // batas waktu yang hanya menghitung saat perangkat sempat bekerja: selama dunia dimuat halaman bisa macet berdetik-detik, dan itu bukan salah jaringan
  const batas = (f, ms) => {
    let n = 0;
    const t = setInterval(() => {
      if ((n += 100) >= ms) {
        clearInterval(t);
        f();
      }
    }, 100);
    return t;
  };
  const adaPerantara = L =>
    new Promise(ok => {
      let sisa = L.length;
      const W = [],
        usai = h => {
          clearInterval(t);
          for (const w of W) {
            w.onopen = w.onerror = w.onclose = null;
            try {
              w.close();
            } catch {}
          }
          ok(h);
        },
        t = batas(() => usai(false), 8000);
      for (const u of L) {
        let w;
        const gagal = () => {
          if (w && w.mati) return;
          if (w) w.mati = 1;
          if (--sisa < 1) usai(false);
        };
        try {
          w = new WebSocket(u);
          W.push(w);
          w.onopen = () => usai(true);
          w.onerror = w.onclose = gagal;
        } catch {
          gagal();
        }
      }
    });
  async function jalurKeluar(L) {
    // tanya dua penunjuk: alamat dan pintu mana yang terlihat dari luar
    if (!window.RTCPeerConnection) return 'udp';
    let pc;
    const luar = [],
      galat = [];
    try {
      pc = new RTCPeerConnection({ iceServers: L.map(urls => ({ urls })) });
      pc.createDataChannel('cek');
      let selesai = false;
      const beres = new Promise(r => {
        const t = batas(r, 6000);
        pc.onicecandidate = e => {
          if (!e.candidate) {
            selesai = true;
            clearInterval(t);
            r();
          } else if (e.candidate.type === 'srflx') luar.push([e.candidate.address, e.candidate.port]);
        };
        pc.onicecandidateerror = e => {
          if (e.errorCode >= 700 || e.errorCode === 0) galat.push(e.url);
        };
      });
      await pc.setLocalDescription(await pc.createOffer());
      await beres;
      if (!luar.length) return selesai && !galat.length ? 'ok' : 'udp';
      const P = new Map();
      for (const [a, p] of luar) if (a && !a.includes(':')) P.set(a, (P.get(a) || new Set()).add(p));
      return [...P.values()].some(s => s.size > 1) ? 'sulit' : 'ok';
    } catch {
      return 'ok';
    } finally {
      if (pc) pc.close();
    }
  }
  async function cek() {
    if (navigator.onLine === false) return 'offline';
    const [w, u] = await Promise.all([
      adaPerantara(window.__ujiPerantara || PERANTARA),
      jalurKeluar(window.__ujiPenunjuk || PENUNJUK),
    ]);
    if (!w) {
      const s = await fetch(dasar + '?cek=' + Date.now(), {
        method: 'HEAD',
        cache: 'no-store',
        signal: AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined,
      }).then(
        r => r.ok,
        () => false,
      );
      return s ? 'perantara' : 'offline';
    }
    return u;
  }
  return { buka, muat, cek, kodeBaru, kodeSah, bacaGerak, Bayang, qr, MAKS, MAKS_SERVER, PERANTARA };
})();
