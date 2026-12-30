// Main bareng teman: tautan atau QR, satu ketuk langsung masuk. Satu nama global: Bareng. Sambungannya di jaring.js, aturan balapannya di balap.js.
//   Alamat berisi ?ruang=482913: layar awal dilewati, tempat dan suasana ikut ruangan. Tanpa itu tidak ada satu pun sambungan keluar sampai tombol "Main bareng" ditekan.
//   Tidak ada pembuat ruangan yang istimewa: siapa pun boleh memulai balapan, dan ruangan tetap ada selama masih ada orang di dalamnya.
//   Pemilik kereta = yang paling lama di ruangan; pemilik bot = yang memulai balapan, pindah sendiri kalau ia hilang.
//   Main online (acak): ?online=N, ruangan umum bernomor 1, 2, 3, … yang sama untuk semua orang. Penuh = lanjut ke nomor berikutnya; sendirian di nomor besar = kembali ke 1. Nama dari nomor perangkat, bukan ketikan orang, dan balapan hanya dengan yang mau.
window.Bareng = (() => {
  'use strict';
  const WARNA = [
      ['Biru', '#2f7de0'],
      ['Kuning', '#f2c21c'],
      ['Hijau', '#2fb765'],
      ['Ungu', '#a65be0'],
      ['Merah', '#e04a3a'],
      ['Putih', '#e8e8e4'],
      ['Jingga', '#f08a24'],
      ['Toska', '#1fb5b0'],
      ['Merah muda', '#f07ab0'],
      ['Cokelat', '#8a5a36'],
      ['Hitam', '#30312f'],
      ['Nila', '#2b3f94'],
    ],
    SIAP_MULAI = 4600,
    KUOTA = [400, 800],
    KIRIM = 33,
    RUANG_ACAK = 40,
    kini = () => performance.now();
  const baca = k => {
      try {
        return localStorage.getItem(k) || '';
      } catch {
        return '';
      }
    },
    tulisIngat = (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch {}
    },
    cari = new URLSearchParams(location.search);
  const rapi = k => k.slice(0, 3) + ' ' + k.slice(3),
    namaDari = d => (d && d.nama) || WARNA[d ? d.warna : 0][0];
  const paham = () => baca('drone-online') === 'ya',
    nomorO = paham() ? Math.min(RUANG_ACAK, Math.max(0, cari.get('online') | 0)) : 0;
  const BURUNG = [
    'Elang',
    'Merpati',
    'Kutilang',
    'Jalak',
    'Cendrawasih',
    'Nuri',
    'Pipit',
    'Gelatik',
    'Kenari',
    'Murai',
    'Bangau',
    'Camar',
    'Rajawali',
    'Kakatua',
    'Merak',
    'Alap-alap',
    'Kepodang',
    'Perkutut',
    'Walet',
    'Kasuari',
    'Maleo',
    'Cucak',
    'Srigunting',
    'Trinil',
  ];
  const namaAcak = id => {
    let h = 7;
    for (const c of String(id)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 2654435761) >>> 0;
    return BURUNG[h % BURUNG.length] + ' ' + (10 + ((h >>> 8) % 90));
  };
  const Br = {
    online: nomorO,
    mintaIzin: cari.has('online') && !paham(),
    ruang: nomorO ? 'acak' + nomorO : Jaring.kodeSah(cari.get('ruang')),
    J: null,
    balapan: null,
    get aktif() {
      return !!(Br.J && Br.J.hidup);
    },
    get diri() {
      return Br.J ? Br.J.diri : null;
    },
    get ramai() {
      return Br.aktif && kawan().length > 0;
    },
  };
  const kawan = () => (Br.J ? [...Br.J.teman.values()].filter(q => q.diri) : []),
    tamu = new Map(),
    dengar = [],
    kabari = (...a) => {
      for (const f of dengar) f(...a);
    };
  let menyambung = null;

  // alamat halaman membawa ruangan yang sedang dipakai
  function tandai(u) {
    const s = u.searchParams;
    s.delete('ruang');
    s.delete('online');
    if (Br.online) s.set('online', Br.online);
    else if (Br.ruang) s.set('ruang', Br.ruang);
    return u;
  }
  // Tidak ketemu siapa pun harus ada sebabnya. jaringan = hasil Jaring.cek(), gagal = orang yang ditemukan perantara tapi sambungan langsungnya tidak jadi
  Br.jaringan = '';
  Br.gagal = new Map();
  // jalan keluarnya menurut sambungan yang sedang dipakai. Peramban yang tidak memberi tahu jenisnya (iPhone, laptop) mendapat saran yang cocok untuk keduanya
  const ganti = () => {
    const j = navigator.connection && navigator.connection.type,
      hp = matchMedia('(pointer:coarse)').matches;
    return j === 'cellular'
      ? 'Coba pakai WiFi, lalu tekan Cek lagi.'
      : hp
        ? j === 'wifi'
          ? 'Coba matikan WiFi dan pakai data seluler, lalu tekan Cek lagi.'
          : 'Coba pindah dari WiFi ke data seluler atau sebaliknya, lalu tekan Cek lagi.'
        : 'Coba sambungkan ke hotspot HP, lalu tekan Cek lagi.';
  };
  const PESAN = {
    offline: ['Tidak ada internet', () => 'Nyalakan WiFi atau data seluler, lalu tekan Cek lagi.'],
    perantara: [
      'Jaringan ini memblokir main online',
      () => 'Biasanya karena aturan WiFi kampus, sekolah, atau kantor. ' + ganti(),
    ],
    udp: [
      'Jaringan ini memblokir sambungan antar pemain',
      () => 'Pemain di luar jaringan ini tidak bisa ketemu kamu. ' + ganti(),
    ],
    gagal: [
      'Ada pemain lain, tapi tidak bisa tersambung',
      () =>
        'Jaringanmu atau jaringan mereka memblokirnya. ' +
        ganti() +
        ' Kalau main dengan teman, paling gampang pakai WiFi atau hotspot yang sama.',
    ],
    sulit: [
      'Jaringan ini kadang sulit tersambung',
      () => 'Sebagian pemain mungkin tidak bisa ketemu kamu. Kalau memakai VPN, matikan dulu. ' + ganti(),
    ],
  };
  // coba: gagal tersambung diulang sekali sendiri, karena kegagalan sesaat tidak dicoba lagi oleh pustakanya
  let mengecek = null,
    coba = 0;
  Br.pernah = new Set();
  function cekJaringan(baru) {
    if (baru && mengecek) return mengecek.then(() => cekJaringan());
    return (
      mengecek ||
      (mengecek = Jaring.cek()
        .catch(() => 'ok')
        .then(h => {
          Br.jaringan = h;
          Br.tCek = kini();
          mengecek = null;
          kabari('daftar');
          return h;
        }))
    );
  }
  const jmlGagal = () => {
    let n = 0;
    for (const t of Br.gagal.values()) if (kini() - t > 3000 && kini() - t < 180000) n++;
    return n;
  };
  Br.sebab = () => {
    const h = Br.jaringan;
    return h === 'offline' || h === 'perantara' || h === 'udp'
      ? h
      : jmlGagal()
        ? 'gagal'
        : h === 'sulit'
          ? 'sulit'
          : '';
  };
  Br.pesanJaringan = () => {
    const s = Br.sebab();
    return s ? PESAN[s][0] + '. ' + PESAN[s][1]().replace(/, lalu tekan Cek lagi\./, '.') : '';
  };
  Br.cekJaringan = cekJaringan;
  async function ulang() {
    const J = Br.J,
      r = Br.ruang;
    Br.J = null;
    menyambung = null;
    if (J) await J.tutup();
    if (r && Br.ruang === r && !menyambung) return sambung(r).catch(() => {});
  }
  // jaringan berganti atau internet kembali: cek lagi, dan kalau masih sendirian sambung dari awal
  addEventListener('online', () => {
    if (Br.ruang)
      setTimeout(
        () =>
          cekJaringan(true).then(h => {
            if (h === 'ok' || h === 'sulit') if (Br.aktif && !Br.ramai) ulang();
          }),
        1500,
      );
  });
  addEventListener('offline', () => {
    if (Br.ruang) cekJaringan();
  });
  function sambung(kode) {
    if (menyambung) return menyambung;
    Br.ruang = kode;
    Br.galat = '';
    const acak = Br.online > 0,
      nm = J => {
        if (acak && J.id) J.diri.nama = namaAcak(J.id);
      };
    if (!acak) tulisIngat('drone-ruang', kode);
    history.replaceState(null, '', tandai(new URL(location.href)));
    if (!Br.jaringan || kini() - Br.tCek > 60000) cekJaringan();
    const ulangan = Br.pernah.has(kode);
    Br.pernah.add(kode);
    const janji = (menyambung = Jaring.buka(
      kode,
      {
        nama: acak ? '' : baca('drone-nama').slice(0, 14),
        warna: +baca('drone-warna') % 5 || 0,
        lokasi: window.Lokasi ? Lokasi.nama : '',
        suasana: window.Suasana ? Suasana.nama : cari.get('suasana') || 'siang',
        siap: !!pasangan,
        lomba: '',
        lihat: !document.hidden,
      },
      acak ? { acak, aplikasi: 'terbang-online-5e20b8' + (window.__ujiOnline || '') } : {},
    )
      .then(J => {
        if (menyambung !== janji) {
          J.tutup();
          return J;
        }
        Br.J = J;
        const segar = () => {
            nm(J);
            kabari('daftar');
          },
          kenal = q => {
            if (acak) q.diri.nama = namaAcak(q.id);
          };
        J.pada('galat', e => {
          if (e.code !== 'peer-connect-failed' || J.teman.has(e.peerId) || Br.J !== J) return;
          Br.gagal.set(e.peerId, kini());
          if (coba < 1 && (!J.teman.size || ulangan) && !J.diri.lomba) {
            coba++;
            kabar('Menyambung ulang…', 5);
            Br.gagal.set(e.peerId, kini() + 22000);
            ulang();
          } /* belum tersambung juga 25 detik lagi = dijelaskan */ else segar();
        })
          .pada('masuk', q => {
            Br.gagal.delete(q.id);
            kenal(q);
            pilihWarna();
            q.bayang = new Jaring.Bayang();
            if (pasangan)
              kabar(q.diri.siap ? namaDari(q.diri) + ' masuk' : namaDari(q.diri) + ' sedang memuat');
            segar();
          })
          .pada('keluar', q => {
            if (pasangan) kabar(namaDari(q.diri) + ' keluar');
            kabari('keluar', q);
            segar();
          })
          .pada('diri', q => {
            kenal(q);
            pilihWarna();
            if (q.diri.siap && !q.pernahSiap) {
              q.pernahSiap = true;
              if (pasangan) kabar(namaDari(q.diri) + ' siap terbang');
            }
            segar();
          })
          .pada('penuh', () => {
            if (acak && Br.online && Br.online < RUANG_ACAK) return pindahNomor(Br.online + 1);
            Br.J = null;
            menyambung = null;
            Br.galat = 'penuh';
            kabar('Ruangan penuh, belum ada yang jadi server.', 6);
            kabari('server');
            segar();
          })
          .pada('cariServer', ya => {
            kabari('cariServer', ya);
            segar();
          })
          .pada('server', () => {
            kabari('server');
            segar();
          })
          .pada('titip', (q, v, o, w, t) => {
            const no = v.getUint8(o);
            if (no === 255) {
              if (q.bayang) q.bayang.isi(v, o, w, t);
            } else kabari('bot', q, no, v, o, w, t);
          })
          .pada('gerak', (q, v, t) => {
            if (!q.jamSiap) return;
            const w = v.getFloat64(2) - q.geser;
            Jaring.bacaGerak(v, (no, tanda, o) => {
              if (no === 255) {
                if (q.bayang) q.bayang.isi(v, o, w, t);
              } else kabari('bot', q, no, v, o, w, t);
            });
          })
          .pada('ajakBalap', (q, d) => kabari('ajakBalap', q, d))
          .pada('jawabBalap', (q, d) => kabari('jawabBalap', q, d))
          .pada('mulai', (q, d) => kabari('mulai', q, d))
          .pada('gerbang', (q, d) => kabari('gerbang', q, d))
          .pada('kereta', (q, d) => kabari('kereta', q, d))
          .pada('tempur', (q, d) => kabari('tempur', q, d))
          .pada('pemilik', (q, d) => kabari('pemilik', q, d))
          .pada('mundur', (q, d) => kabari('mundur', q, d))
          .pada('senggol', (q, d) => kabari('senggol', q, d));
        segar();
        return J;
      })
      .catch(e => {
        if (menyambung !== janji) throw e;
        menyambung = null;
        Br.galat = 'sambung';
        kabari('daftar');
        throw e;
      }));
    return menyambung;
  }
  function pindahNomor(n) {
    const J = Br.J;
    Br.J = null;
    menyambung = null;
    if (J) J.tutup();
    Br.online = n;
    Br.ruang = 'acak' + n;
    kabari('daftar');
    return sambung(Br.ruang).catch(() => {});
  }
  // sendirian di ruangan tambahan selama 45 detik: kembali ke ruangan pertama, tempat orang baru datang
  let sendiri = 0;
  setInterval(() => {
    if (Br.online > 1 && Br.aktif && !Br.ramai) {
      if (++sendiri > 8) {
        sendiri = 0;
        pindahNomor(1);
      }
    } else sendiri = 0;
  }, 5000);
  // warna yang sama: yang datang belakangan mengalah
  function pilihWarna() {
    const J = Br.J,
      U = J.urut(),
      k = U.findIndex(q => q.id === J.id);
    if (k < 0) return;
    const dulu = U.slice(0, k).map(q => q.diri.warna);
    if (!dulu.includes(J.diri.warna)) return;
    const semua = U.map(q => q.diri.warna),
      N = WARNA.map((_, i) => i),
      w = N.find(i => !semua.includes(i)) ?? N.find(i => !dulu.includes(i));
    if (w !== undefined) J.ubah({ warna: w });
  }
  function keluar() {
    coba = 0;
    Br.gagal.clear();
    const J = Br.J;
    Br.J = null;
    menyambung = null;
    Br.balapan = null;
    if (Br.online) {
      Br.online = 0;
      Br.ruang = '';
    }
    const u = new URL(location.href);
    u.searchParams.delete('ruang');
    u.searchParams.delete('online');
    history.replaceState(null, '', u);
    if (J) J.tutup();
    kabari('daftar');
    kabari('bubar');
  }

  // ---------- sebelum dunia dimuat ----------
  // Dipanggil mutu.js. Janji yang selesai kalau tempat yang akan dimuat sudah sama dengan ruangannya; kalau beda, halaman dibuka lagi di tempat yang benar
  Br.sebelumMuat = async tulis => {
    if (cari.has('bawa')) {
      const u = new URL(location.href);
      u.searchParams.delete('bawa');
      history.replaceState(null, '', u);
      sambung(Br.ruang).catch(() => {});
      return 'ok';
    }
    if (Br.online) {
      // cari orang dulu sebentar, lalu muat tempat mereka. Tidak ada orang = tempat pilihan sendiri. Yang datang duluan tidak ikut pindah, jadi dua orang tidak bertukar tempat
      if (tulis) tulis('Mencari pemain lain…');
      sambung(Br.ruang).catch(() => {});
      const batas = kini() + 8000;
      let q = null,
        aku = false;
      while (
        kini() < batas &&
        !q &&
        !aku &&
        Br.galat !== 'sambung' &&
        Br.jaringan !== 'offline' &&
        Br.jaringan !== 'perantara'
      ) {
        await new Promise(r => setTimeout(r, 100));
        const J = Br.J;
        if (!J || !J.teman.size) continue;
        const U = J.urut().filter(s => s.id === J.id || Lokasi.pakai(s.diri.lokasi) === s.diri.lokasi);
        q = U.find(s => s.id !== J.id && s.diri.siap) || null;
        if (!q && U.length > 1) {
          if (U[0].id === J.id) aku = true;
          else q = U[0];
        }
      }
      if (q && q.diri.lokasi !== Lokasi.nama) {
        if (tulis) tulis('Menyusul ' + namaDari(q.diri) + ' ke ' + Lokasi.semua[q.diri.lokasi].judul + '…');
        pindah(q.diri.lokasi, q.diri.suasana);
        return 'pindah';
      }
      return 'ok';
    }
    const J = sambung(Br.ruang).catch(() => null),
      tahu = cari.has('lokasi'),
      batas = kini() + (tahu ? 2500 : 20000);
    await Promise.race([J, new Promise(r => setTimeout(r, tahu ? 2500 : 20000))]);
    let q = null;
    if (!tahu && tulis) tulis('Mencari ruangan ' + rapi(Br.ruang) + '…');
    while (
      !(q = kawan().find(k => k.diri.lokasi)) &&
      kini() < batas &&
      Br.galat !== 'penuh' &&
      Br.galat !== 'sambung'
    )
      await new Promise(r => setTimeout(r, 60));
    if (Br.galat === 'penuh') return 'penuh';
    if (!q) return tahu ? 'ok' : 'kosong';
    const beda = q.diri.lokasi !== Lokasi.nama && Lokasi.pakai(q.diri.lokasi) === q.diri.lokasi;
    if (beda) {
      pindah(q.diri.lokasi, q.diri.suasana);
      return 'pindah';
    }
    return 'ok';
  };
  function pindah(lokasi, suasana) {
    const u = tandai(new URL(location.href));
    if (Br.online) u.searchParams.set('bawa', '1');
    u.searchParams.set('lokasi', lokasi);
    if (/^(siang|sore|asli)$/.test(suasana || '')) u.searchParams.set('suasana', suasana);
    if (Br.J) Br.J.tutup();
    location.replace(u);
  }
  Br.masukKode = k => {
    const s = Jaring.kodeSah(k);
    if (!s) return false;
    const u = new URL(location.href);
    for (const n of ['lokasi', 'suasana', 'online', 'bawa']) u.searchParams.delete(n);
    u.searchParams.set('ruang', s);
    if (Br.J) Br.J.tutup();
    location.replace(u);
    return true;
  };

  // dari layar awal: buka halaman di alamat u (tempat pilihan sendiri) sambil masuk online. Dari dalam dunia: langsung tersambung tanpa memuat ulang
  Br.keOnline = u => {
    tulisIngat('drone-online', 'ya');
    u.searchParams.delete('ruang');
    u.searchParams.delete('bawa');
    u.searchParams.set('online', '1');
    location.replace(u);
  };
  Br.masukOnline = () => {
    tulisIngat('drone-online', 'ya');
    if (Br.J || menyambung) keluar();
    Br.online = 1;
    Br.ruang = 'acak1';
    return sambung(Br.ruang);
  };
  Br.lupa = () => {
    keluar();
    Br.ruang = '';
  };
  addEventListener('pageshow', e => {
    if (e.persisted && Br.ruang) location.reload();
  }); // dibuka lagi dari simpanan peramban: sambungannya sudah ditutup

  // ---------- di dalam dunia ----------
  let pasangan = null,
    kabar = () => {};
  Br.pasang = o => {
    // o: D, K, cam, engine, balap() , jadwal, misi(), jatuhP(), catat
    if (pasangan) return pasangan;
    const { D, K, cam, engine } = o,
      $ = id => document.getElementById(id),
      B = BABYLON,
      V = B.Vector3,
      catat = o.catat || (() => {});
    const gaya = document.createElement('style');
    gaya.textContent = `
#bareng{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 24px));max-height:calc(100% - 24px);padding:20px 22px;display:grid;gap:14px;pointer-events:auto;background:#fcfcfa;color:#292925;border-radius:14px;box-shadow:0 8px 30px #0005;font:400 15px/1.4 Inter,system-ui,sans-serif;overflow:auto;overscroll-behavior:contain;z-index:3}#bareng[hidden]{display:none}#bareng h2{font:800 clamp(21px,4.4vh,28px)/1.1 Nunito,sans-serif;margin:0}#bareng p{margin:0}#bareng button,#bareng input{color:inherit;font-family:inherit}
#bareng .undang{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center}#bareng canvas{width:148px;height:148px;image-rendering:pixelated;border-radius:6px;display:block}#bareng .ajak{display:grid;gap:10px;align-content:center}#bareng .kode{font-size:14px;color:#5c5c55}#bareng .kode b{font-size:19px;color:#292925;font-variant-numeric:tabular-nums;letter-spacing:.04em;user-select:all}
#bareng .aksi{display:flex;gap:8px}#bareng .aksi button,#bareng .bagi{flex:1;height:46px;border-radius:10px;border:1.5px solid #292925;font-size:15px;font-weight:600;white-space:nowrap;padding:0 14px}#bareng .utama{background:#292925;color:#f4f4f0!important}#bareng .aksi .utama{flex:1.6}
#bareng .undang.acak{grid-template-columns:1fr}#bareng .undang.acak>canvas,#bareng .undang.acak .bagi,#bareng .undang.acak .kode{display:none}#bareng li input:read-only{border-bottom-color:transparent}#bareng .online{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center;font-size:14px;color:#5c5c55}#bareng [hidden]{display:none!important}#bareng .online .bagi{color:#292925}#bareng ul{list-style:none;margin:0;padding:0}body>.tiraiSusul{position:fixed;inset:0;background:#10130f;opacity:0;pointer-events:none;z-index:9}#bareng .susul{height:34px;padding:0 14px;border:1.5px solid #292925;border-radius:8px;font-size:14px;font-weight:600}#bareng .susul[hidden]{display:none}#bareng li{display:grid;grid-template-columns:14px 1fr auto auto;gap:10px;align-items:center;min-height:40px;border-top:1px solid #e4e4de}#bareng li i{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 1px #0003}#bareng li span{font-size:13px;color:#5c5c55;font-variant-numeric:tabular-nums}#bareng li input{width:100%;min-width:0;border:0;background:none;font-size:15px;font-weight:600;padding:8px 0;border-bottom:1px dashed #b9b9b0;border-radius:0}#bareng .punya{display:flex;gap:8px;align-items:center;font-size:14px;color:#5c5c55}#bareng .punya input{flex:1;min-width:0;width:90px;height:40px;border:1.5px solid #d9d9d2;border-radius:10px;padding:0 12px;font-size:16px;font-variant-numeric:tabular-nums;letter-spacing:.06em;background:#fff}#bareng .punya button{height:40px;padding:0 14px;border:1.5px solid #292925;border-radius:10px;font-weight:600;font-size:14px}
.bareng-buka #menu,.bareng-buka #ui>section,.bareng-buka #mark,.bareng-buka .tagNama,.bareng-buka #balapHasil{visibility:hidden}.tagNama{position:absolute;left:0;top:0;padding:2px 7px;border-radius:6px;background:#191a18a8;color:#fff;font:600 12px/1.3 Inter,system-ui,sans-serif;white-space:nowrap;border-left:3px solid;pointer-events:none;will-change:transform}
#barengKabar{position:absolute;left:50%;bottom:22%;transform:translateX(-50%);padding:7px 13px;border-radius:8px;background:#191a18c8;color:#fff;font:500 14px Inter,system-ui,sans-serif;white-space:nowrap;transition:opacity .2s;pointer-events:none}#barengKabar.off{opacity:0}#barengIkut{position:absolute;left:50%;top:92px;transform:translateX(-50%);display:flex;gap:12px;align-items:center;padding:7px 8px 7px 14px;border-radius:10px;background:#fcfcfa;color:#292925;font:500 14px Inter,system-ui,sans-serif;pointer-events:auto;white-space:nowrap}#barengIkut[hidden]{display:none}#barengIkut button{height:34px;padding:0 14px;border-radius:8px;background:#292925;color:#f4f4f0;font-weight:600}
#menu .dua{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;margin:0 0 12px}.balapan #menu .dua{grid-auto-flow:row}#menu .dua .balapT{margin:0}#menu .barengT{height:42px;border:1.5px solid var(--ink);border-radius:10px;font-weight:600;font-size:15px}.balapan [data-bareng]{display:none!important}
.kartuB{position:absolute;left:50%;top:54px;transform:translateX(-50%);width:min(380px,calc(100vw - 24px));display:grid;grid-template-columns:1fr 1.4fr;gap:8px;padding:14px;border-radius:12px;background:#fcfcfa;color:#292925;font:400 14px/1.4 Inter,system-ui,sans-serif;pointer-events:auto;z-index:4;box-shadow:0 8px 30px #0005}.kartuB[hidden]{display:none}.kartuB>b{grid-column:1/-1;font:800 17px/1.25 Nunito,sans-serif}.kartuB p{grid-column:1/-1;margin:0 0 4px;color:#5c5c55}.kartuB button{height:42px;border:1.5px solid #292925;border-radius:10px;font-size:15px;font-weight:600}.kartuB .utama{background:#292925;color:#f4f4f0}.bareng-buka .kartuB{visibility:hidden}
@media(max-height:480px){#bareng{padding:12px 16px;gap:9px;width:min(640px,calc(100vw - 24px))}#bareng canvas{width:112px;height:112px}#bareng li{min-height:32px}#bareng .aksi button{height:40px}}@media(max-width:480px){#bareng{padding:16px 14px}#bareng canvas{width:128px;height:128px}#bareng .undang{gap:12px}.h2 .bar [data-bareng]{display:none}}`;
    document.head.append(gaya);
    const buat = (t, a = {}, ...isi) => {
        const e = document.createElement(t);
        for (const k in a) k in e ? (e[k] = a[k]) : e.setAttribute(k, a[k]);
        e.append(...isi);
        return e;
      },
      tombol = (t, f, c = '') => {
        const b = buat('button', { type: 'button', textContent: t, className: c });
        b.onclick = f;
        return b;
      },
      tulis = (e, t) => {
        if (e.textContent !== t) e.textContent = t;
      };
    const ui = $('ui'),
      panel = buat('div', { id: 'bareng', hidden: true, role: 'dialog' }),
      kb = buat('div', { id: 'barengKabar', className: 'off', role: 'status' }),
      ikut = buat('div', { id: 'barengIkut', hidden: true }),
      tanyaS = buat('div', { id: 'barengServer', hidden: true, role: 'alertdialog' }),
      kartuJ = buat('div', { id: 'barengJaring', className: 'kartuB', hidden: true, role: 'status' });
    tanyaS.className = 'kartuB';
    tanyaS.setAttribute('aria-label', 'Jadi server');
    panel.setAttribute('aria-label', 'Main bareng');
    ui.append(kb, ikut, tanyaS, kartuJ, panel);
    let habis = 0;
    kabar = (t, d = 2.6) => {
      tulis(kb, t);
      kb.classList.remove('off');
      habis = kini() + d * 1000;
    };
    const bar = document.querySelector('#h2 .bar'),
      tb = tombol('Main bareng', () => buka());
    tb.dataset.bareng = 1;
    tb.setAttribute('aria-label', 'Main bareng');
    const bl0 = bar && bar.querySelector('[data-balap]');
    if (bar) bar.insertBefore(tb, bl0 || bar.querySelector('[data-a=cam]'));
    const mt = tombol('Main bareng', () => buka(), 'barengT'),
      bT = document.querySelector('#menu .balapT') || document.querySelector('#menu .go');
    if (bT) {
      const w = buat('div', { className: 'dua' });
      bT.before(w);
      bT.classList.contains('balapT') ? w.append(bT, mt) : w.append(mt);
    }
    const tautan = () => {
      const u = new URL(location.origin + location.pathname);
      u.searchParams.set('ruang', Br.ruang);
      if (window.Lokasi) u.searchParams.set('lokasi', Lokasi.nama);
      if (window.Suasana && Suasana.nama !== 'siang') u.searchParams.set('suasana', Suasana.nama);
      return u.href;
    };
    Br.tautan = tautan;

    // panel: disusun sekali, sesudah itu hanya isinya yang berganti
    const kv = buat('canvas', { width: 1, height: 1 }),
      kd = buat('b'),
      bagi = tombol(
        'Bagikan tautan',
        async () => {
          const url = tautan(),
            teks = 'Ayo terbang bareng di ' + (window.Lokasi ? Lokasi.p.judul : 'simulator drone') + '!';
          if (navigator.share && matchMedia('(pointer:coarse)').matches)
            try {
              await navigator.share({ title: 'Main drone bareng', text: teks, url });
              return;
            } catch (e) {
              if (e && e.name === 'AbortError') return;
            }
          try {
            await Promise.race([
              navigator.clipboard.writeText(url),
              new Promise((_, j) => setTimeout(j, 500)),
            ]);
          } catch {
            const t = buat('textarea', { value: url });
            panel.append(t);
            t.select();
            try {
              document.execCommand('copy');
            } catch {}
            t.remove();
          }
          bagi.textContent = 'Tautan disalin';
          setTimeout(() => {
            bagi.textContent = 'Bagikan tautan';
          }, 4000);
        },
        'bagi utama',
      ),
      ket = buat('p'),
      ul = buat('ul'),
      nama = buat('input', { type: 'text', maxLength: 14, autocomplete: 'off', spellcheck: false }),
      kodeI = buat('input', {
        type: 'text',
        inputMode: 'numeric',
        maxLength: 7,
        placeholder: '6 angka',
        autocomplete: 'off',
      }),
      punya = buat(
        'form',
        { className: 'punya' },
        buat('span', {}, 'Punya kode teman?'),
        kodeI,
        buat('button', { type: 'submit' }, 'Gabung'),
      ),
      tembakB = tombol('Tembak-tembakan', () => tembakan(!o.balap().bebas), 'bagi'),
      balapB = tombol(
        'Balapan',
        () => {
          tutup();
          const Bl = o.balap();
          if (Bl) Bl.buka();
        },
        'utama',
      ),
      terbangB = tombol(
        'Terbang',
        () => {
          tutup();
          if (!Br.kawan().length)
            kabar(Br.online ? 'Menunggu pemain lain masuk' : 'Ruangan terbuka, menunggu temanmu', 5);
        },
        'terbangB',
      ),
      keluarB = tombol('Keluar', () => {
        keluar();
        tutup();
        kabar('Kamu sudah keluar');
      });
    nama.setAttribute('aria-label', 'Namamu');
    kodeI.setAttribute('aria-label', 'Kode ruangan');
    nama.onchange = () => {
      const n = nama.value.trim().slice(0, 14);
      tulisIngat('drone-nama', n);
      if (Br.J) Br.J.ubah({ nama: n });
      segar();
    };
    nama.onkeydown = e => {
      e.stopPropagation();
      if (e.key === 'Enter') nama.blur();
    };
    kodeI.onkeydown = e => e.stopPropagation();
    punya.onsubmit = e => {
      e.preventDefault();
      if (Br.masukKode(kodeI.value)) kabar('Membuka ruangan…');
      else {
        kodeI.focus();
        kodeI.select();
        kabar('Kodenya 6 angka');
      }
    };
    panel.append(
      buat('h2', {}, 'Main bareng'),
      buat(
        'div',
        { className: 'undang' },
        kv,
        buat('div', { className: 'ajak' }, ket, bagi, buat('p', { className: 'kode' }, 'Kode ', kd)),
      ),
      ul,
      punya,
      tembakB,
      buat('div', { className: 'aksi' }, keluarB, terbangB, balapB),
    );
    const lepasB = tombol(
      'Berhenti jadi server',
      () => {
        if (Br.J) Br.J.lepasServer();
      },
      'bagi',
    );
    lepasB.hidden = true;
    tembakB.after(lepasB);
    const undangE = panel.querySelector('.undang'),
      kodeE = panel.querySelector('.kode'),
      onlineE = buat(
        'div',
        { className: 'online' },
        buat(
          'p',
          {},
          'Belum ada teman? Main dengan siapa saja yang sedang online. Alamat IP-mu bisa terlihat oleh pemain lain.',
        ),
        tombol(
          'Main online',
          () => {
            Br.masukOnline().then(segar, segar);
            segar();
          },
          'bagi',
        ),
      );
    punya.after(onlineE);
    function gambarQR() {
      const t = tautan();
      if (kv.dataset.t === t) return;
      kv.dataset.t = t;
      const M = Jaring.qr(t);
      kv.hidden = !M;
      if (!M) return;
      const n = M.length + 6;
      kv.width = kv.height = n * 6;
      const x = kv.getContext('2d');
      x.fillStyle = '#fff';
      x.fillRect(0, 0, n * 6, n * 6);
      x.fillStyle = '#191a18';
      M.forEach((r, i) =>
        r.forEach((v, j) => {
          if (v) x.fillRect((j + 3) * 6, (i + 3) * 6, 6, 6);
        }),
      );
      kv.setAttribute('role', 'img');
      kv.setAttribute('aria-label', 'Kode QR tautan ruangan');
    }
    const barisKu = buat('li', {}, buat('i'), nama, buat('span', {}, 'ketuk nama untuk ganti'));
    // Susul: pindah ke belakang drone teman yang dipilih, menghadap ke dia. Kalau dia di tempat lain, tempat itu dimuat dulu
    const barisT = new Map();
    function barisTeman(q) {
      let l = barisT.get(q.id);
      if (!l) {
        l = buat(
          'li',
          {},
          buat('i'),
          buat('div'),
          buat('span'),
          tombol('Susul', () => susul(q.id), 'susul'),
        );
        barisT.set(q.id, l);
      }
      return l;
    }
    let menyusul = '';
    try {
      menyusul = sessionStorage.getItem('drone-susul') || '';
      sessionStorage.removeItem('drone-susul');
    } catch {}
    let batasSusul = kini() + 60000;
    function susul(id) {
      const q = Br.J && Br.J.teman.get(id),
        Bl = o.balap();
      if (!q || !q.diri || (Bl && (Bl.fase || Bl.bebas))) return false;
      if (q.diri.lokasi !== Lokasi.nama) {
        try {
          sessionStorage.setItem('drone-susul', id);
        } catch {}
        pindah(q.diri.lokasi, q.diri.suasana);
        return true;
      }
      const y = q.bayang;
      if (!y || !y.ada) {
        kabar('Drone ' + namaDari(q.diri) + ' belum kelihatan, coba lagi sebentar');
        return false;
      }
      const [px, py, pz] = y.s,
        Tb = Tempat.modul.tabrak,
        bebas = (x, u, z) => {
          const dx = px - x,
            dy = py - u,
            dz = pz - z,
            d = Math.hypot(dx, dy, dz);
          if (Bl && Bl.lapang ? !Bl.lapang(x, u, z, 0.6) : u < o.tinggi(x, z) + 1) return false;
          const og = [Tempat.modul.pemain && Tempat.modul.pemain.tempat]
            .map(k => k && { x: k[0], y: k[1], z: k[2] })
            .find(
              q =>
                q &&
                Math.abs(q.y + 1 - Math.min(u, py)) < 4 &&
                (() => {
                  const s = Math.min(
                    1,
                    Math.max(0, ((q.x - x) * dx + (q.z - z) * dz) / (dx * dx + dz * dz || 1)),
                  );
                  return Math.hypot(q.x - x - dx * s, q.z - z - dz * s) < 1;
                })(),
            );
          if (og) return false;
          const t = Tb && Tb.sinar ? Tb.sinar(x, u, z, dx / d, dy / d, dz / d, d - 0.7) : -1;
          return !(t >= 0 && t < d - 0.7);
        };
      let g = null;
      for (const r of [3, 4.5, 2.2, 7, 11]) {
        for (const n of [-0.85, -0.5, 1.8, 3.2, 0, 6]) {
          for (const s of [0, 0.5, -0.5, 1.1, -1.1, 1.8, -1.8, 2.5, -2.5, Math.PI]) {
            const a = y.yaw + s,
              x = px - Math.sin(a) * r,
              z = pz + Math.cos(a) * r,
              u = Math.max(py + n, o.tinggi(x, z) + 1.2);
            if (bebas(x, u, z)) {
              g = [x, u, z];
              break;
            }
          }
          if (g) break;
        }
        if (g) break;
      }
      if (!g) {
        kabar(namaDari(q.diri) + ' sedang di tempat sempit, coba lagi sebentar', 3);
        return false;
      }
      const Bt = Tempat.modul.bot;
      if (Bt && Bt.keadaan.menonton) Bt.tonton(false);
      const Ms = o.misi();
      if (Ms) {
        if (!Ms.jalan) World.ulangi();
        if (Ms.mode === 'gerbang' && Ms.pilihMode) Ms.pilihMode('bebas');
        Ms.pernah = true;
        if (Ms.baterai < 30) Ms.baterai = 100;
      }
      World.baru = false;
      D.auto = false;
      D.p.set(g[0], g[1], g[2]);
      D.v.set(0, 0, 0);
      D.yaw = Math.atan2(px - g[0], -(pz - g[2]));
      D.pitch = D.roll = 0;
      K.pindah(D);
      {
        const w = y.v || [0, 0, 0],
          c = Math.hypot(w[0], w[2]),
          f = c > 0.5 ? Math.min(1, 13 / c) : 0;
        D.v.x = w[0] * f;
        D.v.z = w[2] * f;
      }
      gelap();
      if (World.benturan) World.benturan();
      World.pandangBaru && World.pandangBaru();
      tutup();
      D.menu = false;
      kabar('Menyusul ' + namaDari(q.diri));
      return true;
    }
    // layar meredup sebentar supaya perpindahannya tidak melompat
    const tirai = buat('div', { className: 'tiraiSusul' });
    document.body.append(tirai);
    function gelap() {
      tirai.style.transition = 'none';
      tirai.style.opacity = 1;
      void tirai.offsetWidth;
      tirai.style.transition = 'opacity .45s ease-out .12s';
      tirai.style.opacity = 0;
    }
    Br.susul = susul;
    function segar() {
      const J = Br.J,
        T = kawan();
      tulis(
        tb,
        J && T.length
          ? matchMedia('(max-width:480px)').matches
            ? (J.server === J.id ? 'Server ' : '') + (T.length + 1)
            : 'Bareng ' + (T.length + 1) + (J.server === J.id ? ' · server' : '')
          : 'Main bareng',
      );
      ajakPindah();
      if (panel.hidden) return;
      const acak = Br.online > 0;
      undangE.classList.toggle('acak', acak);
      tulis(panel.querySelector('h2'), acak ? 'Main online' : 'Main bareng');
      onlineE.hidden = acak || T.length > 0;
      nama.readOnly = acak;
      tulis(barisKu.children[2], acak ? 'kamu' : 'ketuk nama untuk ganti');
      if (!acak) {
        gambarQR();
        tulis(kd, rapi(Br.ruang));
      }
      nama.placeholder = J ? WARNA[J.diri.warna][0] : '';
      if (document.activeElement !== nama) nama.value = J ? J.diri.nama : baca('drone-nama');
      const sb = J && !T.length ? Br.pesanJaringan() : '',
        ng = T.length ? jmlGagal() : 0;
      tulis(
        ket,
        sb ||
          (acak
            ? Br.galat === 'sambung'
              ? 'Belum bisa tersambung. Cek internetmu, lalu buka lagi.'
              : !J
                ? 'Mencari pemain lain…'
                : T.length
                  ? 'Kamu sedang main online. Pemain lain bisa masuk kapan saja.'
                  : (Br.jaringan === 'ok'
                      ? 'Jaringanmu aman, memang belum ada pemain lain.'
                      : 'Belum ada pemain lain.') + ' Terbang saja dulu, nanti mereka muncul sendiri.'
            : Br.galat === 'penuh'
              ? 'Ruangan itu sudah penuh.'
              : Br.galat === 'sambung'
                ? 'Belum bisa tersambung. Cek internetmu, lalu buka lagi.'
                : !J
                  ? 'Menyiapkan ruangan…'
                  : T.length
                    ? J.server
                      ? 'Teman lain masih bisa ikut, sampai ' + J.maks + ' orang.'
                      : 'Teman lain masih bisa ikut. Lebih dari ' +
                        Jaring.MAKS +
                        ' orang, salah satu perlu jadi server.'
                    : 'Temanmu cukup pindai QR ini atau buka tautannya.') +
            (ng ? ' ' + ng + ' orang lain tidak bisa tersambung karena jaringannya.' : ''),
      );
      barisKu.children[0].style.background = WARNA[J ? J.diri.warna : 0][1];
      const Bl0 = o.balap(),
        bisaSusul = !(Bl0 && (Bl0.fase || Bl0.bebas)),
        L = [
          barisKu,
          ...T.sort((a, b) => a.diri.masuk - b.diri.masuk).map(q => {
            const l = barisTeman(q),
              lain = q.diri.lokasi !== Lokasi.nama;
            l.children[0].style.background = WARNA[q.diri.warna][1];
            tulis(l.children[1], namaDari(q.diri) + (J && J.server === q.id ? ' (server)' : ''));
            tulis(
              l.children[2],
              !q.diri.lihat
                ? 'sedang membuka aplikasi lain'
                : !q.diri.siap
                  ? 'sedang memuat'
                  : lain
                    ? 'di ' + (Lokasi.semua[q.diri.lokasi]?.judul || 'tempat lain')
                    : q.ping
                      ? 'jeda ' + Math.max(1, Math.round(q.ping / 2)) + ' ms'
                      : 'tersambung',
            );
            const e = l.children[3];
            e.hidden = !bisaSusul || !q.diri.siap || (lain && !Lokasi.semua[q.diri.lokasi]);
            e.setAttribute('aria-label', 'Susul ' + namaDari(q.diri));
            return l;
          }),
        ];
      if (L.length !== ul.children.length || L.some((l, i) => ul.children[i] !== l)) ul.replaceChildren(...L);
      tulis(keluarB, T.length || acak ? 'Keluar' : 'Batal');
      punya.hidden = T.length > 0 || acak;
      lepasB.hidden = !J || J.server !== J.id;
      const Bl = o.balap();
      tembakB.hidden = !T.length || !Bl || !window.Tempur || !!Bl.fase;
      tulis(tembakB, Bl && Bl.bebas ? 'Berhenti tembak-tembakan' : 'Tembak-tembakan');
      balapB.hidden = !Bl || !T.length;
      tulis(terbangB, T.length || acak ? 'Terbang' : 'Terbang dulu');
      terbangB.classList.toggle('utama', !T.length);
    }
    // tembak-tembakan bebas: hanya yang ikut yang bisa menembak dan kena
    function tembakan(ya) {
      const Bl = o.balap();
      if (!Bl || !Bl.bebasAtur) return;
      tutup();
      Bl.bebasAtur(ya);
      if (ya && !Bl.bebas) kabar('Tunggu temanmu selesai memuat dulu', 3);
      segar();
    }
    // alas hanya muat satu drone: yang datang belakangan mulai di sampingnya
    const keTanah0 = World.keTanah,
      lapangSudah = new Set();
    World.keTanah = () => {
      keTanah0();
      const J = Br.J,
        T = kawan().filter(q => q.diri.lokasi === Lokasi.nama);
      if (!J || !T.length) return;
      const A = { x: D.p.x, z: D.p.z },
        C = Math.cos(D.yaw),
        S = Math.sin(D.yaw),
        Tb = Tempat.modul.tabrak,
        isi = (x, z) =>
          T.some(
            q =>
              q.bayang &&
              q.bayang.ada &&
              Math.hypot(q.bayang.p[0] - x, q.bayang.p[2] - z) < 0.9 &&
              q.bayang.p[1] < D.p.y + 1.5,
          ),
        n0 = Math.max(
          0,
          J.urut()
            .filter(q => q.diri.lokasi === Lokasi.nama)
            .findIndex(q => q.id === J.id),
        ),
        L = [0, 1.3, -1.3, 2.6, -2.6, 3.9, -3.9, 5.2, -5.2, 6.5, -6.5, 7.8].map(u => [
          A.x + C * u,
          A.z + S * u,
          u,
        ]);
      const y = o.tinggi(A.x, A.z),
        bisa = ([x, z, u]) =>
          !u ||
          (Math.abs(o.tinggi(x, z) - y) < 0.5 &&
            (!Tb || !Tb.lapang || Tb.lapang(x, o.tinggi(x, z) + 0.45, z, 0.28)));
      let p = L[0];
      for (let i = 0; i < L.length; i++) {
        const s = L[(n0 + i) % L.length];
        if (bisa(s) && !isi(s[0], s[1])) {
          p = s;
          break;
        }
      }
      if (!p[2]) return;
      D.p.x = p[0];
      D.p.z = p[1];
      K.daratkan(D);
      const Tn = Tempat.modul.tanaman;
      if (Tn && Tn.lapang && !lapangSudah.has(p[2]) && lapangSudah.size < 2) {
        lapangSudah.add(p[2]);
        Tn.lapang(p[0], p[1], 0.9);
      }
    };
    // teman pindah tempat: ditawari ikut, satu ketuk
    let tAjakB = 0,
      tolakT = '',
      tolak = '';
    function ajakPindah() {
      if (kini() < tAjakB) return;
      const Bl = o.balap(),
        t =
          !Br.balapan &&
          Bl &&
          Bl.bebasAtur &&
          !Bl.bebas &&
          !Bl.fase &&
          kawan().find(k => k.diri.tembak && k.diri.lokasi === Lokasi.nama);
      if (!t) tolakT = '';
      else if (tolakT !== t.id) {
        if (ikut.dataset.k !== 't' + t.id || ikut.hidden) {
          ikut.dataset.k = 't' + t.id;
          ikut.replaceChildren(
            buat('span', {}, namaDari(t.diri) + ' mengajak tembak-tembakan'),
            tombol('Ikut', () => {
              ikut.hidden = true;
              tembakan(true);
            }),
          );
          ikut.hidden = false;
          setTimeout(() => {
            if (ikut.dataset.k === 't' + t.id) {
              tolakT = t.id;
              ikut.hidden = true;
            }
          }, 20000);
        }
        return;
      }
      const q = kawan().find(
          k => k.diri.lokasi && k.diri.siap && k.diri.lokasi !== Lokasi.nama && Lokasi.semua[k.diri.lokasi],
        ),
        kunci = q ? q.id + q.diri.lokasi : '';
      if (!q || kunci === tolak || Br.balapan) {
        ikut.hidden = true;
        return;
      }
      if (!ikut.hidden && ikut.dataset.k === kunci) return;
      ikut.dataset.k = kunci;
      ikut.replaceChildren(
        buat('span', {}, namaDari(q.diri) + ' ada di ' + Lokasi.semua[q.diri.lokasi].judul),
        tombol('Ikut', () => pindah(q.diri.lokasi, q.diri.suasana)),
      );
      ikut.hidden = false;
      setTimeout(() => {
        if (ikut.dataset.k === kunci) {
          tolak = kunci;
          ikut.hidden = true;
        }
      }, 20000);
    }
    // online: balapan hanya dengan yang menekan Ikut. Yang mengajak menunggu paling lama 10 detik
    const setuju = new Map(),
      pernahAjak = new Map();
    let menunggu = null;
    Br.setuju = id => kini() - (setuju.get(id) ?? -1e9) < 25000;
    Br.ajakBalap = (L, jenis, f) => {
      if (menunggu) return;
      const m = (menunggu = {
        L,
        ya: [],
        jawab: 0,
        usai() {
          if (menunggu !== m) return;
          menunggu = null;
          clearTimeout(m.t);
          if (!Br.J) return;
          const A = m.ya.filter(q => Br.J.teman.has(q.id));
          if (!A.length) kabar('Belum ada yang ikut, jadi lawannya bot', 4);
          f(A);
        },
      });
      m.t = setTimeout(m.usai, 10000);
      kabar('Mengajak pemain lain, tunggu sebentar…', 10);
      for (const q of L) Br.J.kirim('ajakBalap', { j: jenis }, q.id);
    };
    dengar.push((n, q, d) => {
      if (!Br.online) return;
      if (n === 'jawabBalap' && menunggu && menunggu.L.includes(q)) {
        if (d.ya && !menunggu.ya.includes(q)) menunggu.ya.push(q);
        if (++menunggu.jawab >= menunggu.L.length) menunggu.usai();
        return;
      }
      if (n !== 'ajakBalap') return;
      const Bl = o.balap(),
        J = Br.J;
      if (
        !J.diri.siap ||
        q.diri.lokasi !== Lokasi.nama ||
        !Bl ||
        Bl.fase ||
        kini() < tAjakB ||
        kini() - (pernahAjak.get(q.id) ?? -1e9) < 25000
      )
        return J.kirim('jawabBalap', { ya: 0 }, q.id);
      pernahAjak.set(q.id, kini());
      const k = (ikut.dataset.k = 'b' + q.id + kini()),
        tutupA = ya => {
          if (ikut.dataset.k !== k) return;
          ikut.hidden = true;
          ikut.dataset.k = '';
          tAjakB = 0;
          if (ya) {
            setuju.set(q.id, kini());
            kabar('Siap-siap, balapan segera mulai', 6);
          }
          if (Br.J) Br.J.kirim('jawabBalap', { ya: ya ? 1 : 0 }, q.id);
        };
      tAjakB = kini() + 9500;
      ikut.replaceChildren(
        buat(
          'span',
          {},
          namaDari(q.diri) + (d.j === 'tempur' ? ' mengajak balapan sambil tembak' : ' mengajak balapan'),
        ),
        tombol('Ikut', () => tutupA(true)),
      );
      ikut.hidden = false;
      setTimeout(() => tutupA(false), 9400);
    });
    // lebih dari 5 orang: semua ditanya, yang pertama setuju jadi server dan pertanyaan di layar lain hilang
    const hpKu = matchMedia('(pointer:coarse)').matches;
    const tutupTanya = () => {
      tanyaS.hidden = true;
    };
    dengar.push((n, ya) => {
      const J = Br.J;
      if (n === 'keluar' || n === 'daftar') return;
      if (n === 'bubar') return tutupTanya();
      if (n === 'cariServer') {
        if (!ya || !J) return tutupTanya();
        if (J.urut().findIndex(q => q.id === J.id) >= Jaring.MAKS)
          return kabar('Ruangan sudah 5 orang. Menunggu ada yang mau jadi server…', 30);
        if (!J.diri.siap || J.diri.lomba) return;
        const maks = hpKu ? 8 : Jaring.MAKS_SERVER,
          h4 = buat('b', {}, 'Lebih dari 5 orang mau main. Mau jadi server?'),
          p = buat(
            'p',
            {},
            `Kuota internetmu terpakai lebih banyak, bisa sampai ${hpKu ? KUOTA[0] : KUOTA[1]} MB per jam. Halaman ini juga harus tetap terbuka.`,
          );
        tanyaS.replaceChildren(
          h4,
          p,
          tombol('Tidak', () => {
            tutupTanya();
            if (Br.J) Br.J.tolakServer();
          }),
          tombol(
            'Jadi server',
            () => {
              tutupTanya();
              if (Br.J && Br.J.jadiServer(maks))
                kabar('Kamu jadi server. Bisa berhenti lewat panel Main bareng.', 6);
            },
            'utama',
          ),
        );
        tanyaS.hidden = false;
      }
      if (n === 'server') {
        tutupTanya();
        if (J && J.server && J.server !== J.id) {
          const q = J.teman.get(J.server);
          if (q) kabar(namaDari(q.diri) + ' jadi server', 4);
        }
      }
    });
    let dariMenu = false;
    const buka = (Br.buka = () => {
      if (!panel.hidden) return;
      dariMenu = D.menu;
      D.menu = true;
      if (!Br.ruang) Br.ruang = Jaring.kodeSah(baca('drone-ruang')) || Jaring.kodeBaru();
      panel.hidden = false;
      document.body.classList.add('bareng-buka');
      segar();
      sambung(Br.ruang).then(segar, segar);
    });
    const tutup = (Br.tutup = () => {
      if (panel.hidden) return;
      panel.hidden = true;
      document.body.classList.remove('bareng-buka');
      D.menu = false;
      World.pandangBaru && World.pandangBaru();
      $('c').focus();
    });
    panel.addEventListener('keydown', e => {
      if (e.key === 'Escape') tutup();
      e.stopPropagation();
    });
    dengar.push(n => {
      if (n === 'daftar') segar();
    });
    document.addEventListener('visibilitychange', () => {
      if (Br.J) Br.J.ubah({ lihat: !document.hidden });
    });

    // sendirian karena jaringan: dijelaskan di layar. Hanya muncul kalau memang tidak ada yang tersambung
    let tahan = !!Br.ruang;
    if (tahan)
      setTimeout(() => {
        if (Br.ruang && !Br.ramai)
          cekJaringan(true).then(() => {
            tahan = false;
          });
        else tahan = false;
      }, 1500); // hasil selama memuat tidak dipakai
    let kunciJ = '',
      sudahJ = '',
      tSendiri = 0,
      tJ = 0,
      amanJ = false;
    function jagaJaringan(t) {
      if (tahan || t - tJ < 500) return;
      tJ = t;
      const Bl = o.balap(),
        sendirian = !!Br.ruang && !Br.ramai && (Br.J || menyambung);
      if (!sendirian) {
        tSendiri = 0;
        if (Br.ramai) sudahJ = '';
      } else if (!tSendiri) tSendiri = t;
      const s = Br.sebab(),
        k =
          sendirian &&
          !D.menu &&
          !(Bl && Bl.fase) &&
          s &&
          s !== sudahJ &&
          (s !== 'sulit' || t - tSendiri > 20000)
            ? s
            : '';
      if (Br.online && !amanJ && sendirian && !s && Br.jaringan === 'ok' && t - tSendiri > 6000 && !D.menu) {
        amanJ = true;
        kabar('Jaringanmu aman, memang belum ada pemain lain.', 7);
      }
      if (k === kunciJ) return;
      kunciJ = k;
      kartuJ.hidden = !k;
      if (!k) return;
      const c = tombol(
        'Cek lagi',
        async () => {
          c.disabled = true;
          c.textContent = 'Mengecek…';
          Br.gagal.clear();
          coba = 0;
          const h = await cekJaringan(true);
          kunciJ = sudahJ = '';
          if (h === 'ok' || h === 'sulit') {
            kartuJ.hidden = true;
            kabar(h === 'ok' ? 'Jaringannya aman. Mencari pemain lagi…' : 'Mencari pemain lagi…', 4);
            ulang();
          } else {
            c.disabled = false;
            c.textContent = 'Cek lagi';
          }
        },
        'utama',
      );
      kartuJ.replaceChildren(
        buat('b', {}, PESAN[k][0]),
        buat('p', {}, PESAN[k][1]()),
        tombol('Main sendiri', () => {
          sudahJ = k;
          kunciJ = '';
          kartuJ.hidden = true;
        }),
        c,
      );
    }

    // ---------- kirim dan gambar ----------
    const Q0 = [0, 0, 0, 1];
    function kemas(d, no, jt, ks, n, tambah) {
      const s = d.sikap,
        q = [0, 0, 0, 1];
      if (s) {
        if (s.length === 4) for (let i = 0; i < 4; i++) q[i] = s[i];
        else {
          q[0] = s.x;
          q[1] = s.y;
          q[2] = s.z;
          q[3] = s.w;
        }
      } else {
        const a = -d.yaw / 2,
          b = -d.pitch / 2,
          c = -d.roll / 2,
          sy = Math.sin(a),
          cy = Math.cos(a),
          sx = Math.sin(b),
          cx = Math.cos(b),
          sz = Math.sin(c),
          cz = Math.cos(c);
        q[0] = cy * sx * cz + sy * cx * sz;
        q[1] = sy * cx * cz - cy * sx * sz;
        q[2] = cy * cx * sz - sy * sx * cz;
        q[3] = cy * cx * cz + sy * sx * sz;
      }
      return {
        no,
        p: d.p,
        v: d.v,
        q,
        yaw: d.yaw,
        putar: ks.putaran || 0,
        tanda: (jt && jt.celaka() ? 1 : 0) | (ks.motor ? 2 : 0) | (tambah || 0),
        n: n || 0,
      };
    }
    const tag = new Map(),
      PV = new V();
    function letakTag(k, nm, warna, p, lihat) {
      let e = tag.get(k);
      if (!e) {
        e = buat('div', { className: 'tagNama' });
        ui.prepend(e);
        tag.set(k, e);
      }
      e.dataset.p = 1;
      tulis(e, nm);
      e.style.borderColor = warna;
      PV.set(p.x, p.y + 0.22, p.z);
      V.TransformCoordinatesToRef(PV, cam.getViewMatrix(), PV);
      const w = ui.clientWidth,
        h = ui.clientHeight,
        f = h / 2 / Math.tan(cam.fov / 2),
        d = -PV.z,
        x = w / 2 + (PV.x * f) / d,
        y = h / 2 - (PV.y * f) / d;
      const ya = lihat && d > 0.4 && x > -40 && x < w + 40 && y > 40 && y < h;
      e.hidden = !ya;
      if (ya) {
        e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-130%)`;
        e.style.opacity = d > 260 ? 0.55 : 1;
      }
    }
    let catKu = null,
      tKirim = 0,
      tKr = 0,
      tSg = 0;
    function perbarui() {
      const t = kini();
      jagaJaringan(t);
      if (!kb.classList.contains('off') && t > habis) kb.classList.add('off');
      const J = Br.J;
      for (const e of tag.values()) e.dataset.p = '';
      const Bl = o.balap(),
        ku =
          J && J.hidup && kawan().length && !(Bl && Bl.fase && !Bl.bersama) ? WARNA[J.diri.warna][1] : null;
      if (ku !== catKu && Tempat.modul.drone && Tempat.modul.drone.cat) {
        catKu = ku;
        Tempat.modul.drone.cat(ku ? { badan: ku, strip: '#f1ece0' } : null);
      }
      if (J && J.hidup) {
        const T = kawan();
        if (T.length && t - tKirim >= KIRIM - 4) {
          tKirim = t;
          const Jp = o.jatuhP && o.jatuhP(),
            L = [
              kemas(
                D,
                255,
                Jp,
                K.keadaan,
                Bl && Bl.pemain ? Bl.pemain.n : 0,
                Bl && Bl.kebal && Bl.kebal(0) ? 4 : 0,
              ),
            ];
          if (Bl && Bl.barengMilik)
            for (const b of Bl.barengMilik() || [])
              L.push(kemas(b.D, b.no, b.J, b.K.keadaan, b.n, Bl.kebal && Bl.kebal(b.no) ? 4 : 0));
          J.kirimGerak(L);
        }
        const L = [];
        for (const q of T) {
          const b = q.bayang;
          if (!b || !b.ada || q.diri.lokasi !== Lokasi.nama || !q.diri.siap) continue;
          b.maju(t);
          const segarT = t - b.t < 1500;
          q.tampak = segarT;
          if (segarT) {
            L.push(q);
            letakTag(
              q.id,
              namaDari(q.diri) + (q.diri.tembak && Bl && Bl.bebas ? '  ' + (q.diri.skor | 0) : ''),
              WARNA[q.diri.warna][1],
              { x: b.s[0], y: b.s[1], z: b.s[2] },
              !D.menu,
            );
          }
        }
        if (L.length && !Br.balapan && K.keadaan.darat && !K.keadaan.celaka && !(Bl && Bl.fase)) {
          const U = J.urut(),
            ke = id => U.findIndex(q => q.id === id),
            ku = ke(J.id);
          if (
            L.some(
              q =>
                ke(q.id) < ku &&
                Math.hypot(q.bayang.s[0] - D.p.x, q.bayang.s[1] - D.p.y, q.bayang.s[2] - D.p.z) < 0.8,
            )
          )
            World.keTanah();
        }
        if (Bl && Bl.barengTamu) Bl.barengTamu(L);
        if (menyusul) {
          if (t > batasSusul) menyusul = '';
          else if (L.some(q => q.id === menyusul)) {
            const id = menyusul;
            menyusul = '';
            setTimeout(() => susul(id), 400);
          }
        }
        if (T.length && t - tKr > 1000) {
          tKr = t;
          const U = J.urut();
          if (U[0].id === J.id && o.jadwal && o.jadwal.ringkas) J.kirim('kereta', o.jadwal.ringkas());
        }
        if (!panel.hidden && t - tSg > 1000) {
          tSg = t;
          segar();
        }
      } else if (Bl && Bl.barengTamu) Bl.barengTamu(null);
      for (const [k, e] of tag)
        if (!e.dataset.p) {
          e.remove();
          tag.delete(k);
        }
    }
    dengar.push((n, q, d) => {
      if (
        n === 'kereta' &&
        Br.J &&
        o.jadwal &&
        o.jadwal.samakan &&
        q.id === Br.J.urut()[0].id &&
        q.diri.lokasi === Lokasi.nama
      )
        o.jadwal.samakan(d, q.ping / 2000);
    });
    pasangan = { perbarui, buka, tutup, segar, kabar, warna: WARNA, namaDari };
    if (Br.J)
      Br.J.ubah({ siap: true, lokasi: Lokasi.nama, suasana: window.Suasana ? Suasana.nama : 'siang' });
    else if (menyambung)
      menyambung.then(
        J => J.ubah({ siap: true, lokasi: Lokasi.nama, suasana: window.Suasana ? Suasana.nama : 'siang' }),
        () => {},
      );
    else if (Br.galat === 'penuh') kabar('Ruangan penuh, belum ada yang jadi server.', 8);
    else if (Br.ruang) sambung(Br.ruang).catch(() => {});
    segar();
    return pasangan;
  };
  Object.assign(Br, {
    sambung,
    keluar,
    pindah,
    kawan,
    pada: f => dengar.push(f),
    WARNA,
    namaDari,
    SIAP_MULAI,
  });
  return Br;
})();
