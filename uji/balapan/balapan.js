// balapan penuh tanpa menunggu layar: semua lintasan di lokasi ini, tiga tingkat, beberapa benih; pemain otomatis memakai kemudi bot
while (!document.getElementById('load').hidden) await new Promise(r => setTimeout(r, 100));
await Tempat.siap;
engine.stopRenderLoop(frame);
const B = Tempat.modul.balap,
  U = B.uji,
  T = Tempat.modul.tabrak,
  K = Tempat.modul.kendali,
  H = [],
  dt = 1 / 60;
T.siap();
const benih = String(ARG.benih || '11,22')
    .split(',')
    .map(Number),
  put = +(ARG.putaran || 1),
  diri = ARG.pemain || 'sedang';
for (const L of B.daftar)
  for (const t of ['ringan', 'sedang', 'susah'])
    for (const b of benih) {
      U.benih(b);
      B.pilih(L.id, t, put);
      D.menu = false;
      B.mulai();
      const S = U.semua(),
        P = U.P0,
        tembus = [],
        jt = [];
      Object.assign(P, {
        no: 3,
        i: U.jalur().N - 6,
        f: 0,
        o: 0,
        ot: 0,
        om: 0,
        sm: 0,
        kv: 1,
        fa: 0,
        w: 0.05,
        oy: 0,
        lm: 13,
        vy: 0,
        tm: 0,
        stik: new Float64Array(4),
        usai: 0,
        pulih: 1,
      });
      U.siapLaju(P);
      let w = 0,
        cpu = 0,
        n = 0,
        maks = 0,
        rusakLama = S.map(() => 0),
        lebih = 0;
      while (w < 400 && !S.every(q => q.selesai)) {
        w += dt;
        World.baru = false;
        const l = S.map(q => [q.D.p.x, q.D.p.y, q.D.p.z]);
        if (B.fase === 'lomba' && !P.tJ && !P.selesai) U.kemudi(P, dt);
        else K.tongkat(0, 0, 0, 0);
        if (P.tm > 4) {
          P.macet++;
          P.tm = 0;
          B.ulangGerbang();
        }
        T.dekat(D.p.x, D.p.y, D.p.z);
        K.langkah(dt, D);
        const a = performance.now();
        B.langkah(dt);
        const c = performance.now() - a;
        cpu += c;
        n++;
        maks = Math.max(maks, c);
        if (Math.hypot(D.p.x - l[0][0], D.p.z - l[0][2]) > 1.5) {
          let m = 1e9;
          for (let i = 0, J = U.jalur(); i < J.N; i++) {
            const e = Math.hypot(D.p.x - J.px[i], D.p.y - J.py[i], D.p.z - J.pz[i]);
            if (e < m) {
              m = e;
              P.i = i;
            }
          }
          P.o = 0;
          P.tm = 0;
          P.stik.fill(0);
        }
        S.forEach((q, k) => {
          const p = q.D.p,
            x = p.x - l[k][0],
            y = p.y - l[k][1],
            z = p.z - l[k][2],
            d = Math.hypot(x, y, z);
          if (d > 1.5) return;
          if (d > 0.001) {
            const lm = T.tukar([]);
            const s = T.sinar(l[k][0], l[k][1], l[k][2], x, y, z, d);
            T.tukar(lm);
            if (s >= 0 && s < d) tembus.push([q.nama, ...l[k].map(v => +v.toFixed(1)), T.sinarJenis || '']);
          }
          if (p.y < Tempat.modul.tanah.tinggi(p.x, p.z) - 0.3) tembus.push([q.nama, 'tanah']);
          if (q.penalti > (q.pn0 || 0)) jt.push([q.nama, 'LUPUT g' + (q.n - 1)].join(' '));
          q.pn0 = q.penalti;
          const jr = q.jatuh;
          if (jr > rusakLama[k]) {
            rusakLama[k] = jr;
            const J = k ? q.J : Tempat.modul.jatuh,
              e = J.kejadian[J.kejadian.length - 1];
            jt.push(
              [
                q.nama,
                't' + B.waktu.toFixed(0),
                ...[p.x, p.y, p.z].map(v => +v.toFixed(0)),
                'g' + q.n,
                e ? e.benda + ' ' + e.bagian : '?',
              ].join(' '),
            );
          }
        });
      }
      H.push(
        [
          L.id,
          t,
          b,
          'bot ' +
            S.slice(1)
              .map(q => (q.selesai ? q.selesai.toFixed(1) : 'X' + q.n))
              .sort()
              .join(' '),
          'pemain ' + (P.selesai ? P.selesai.toFixed(1) : 'X' + P.n),
          'jatuh ' + S.map(q => q.jatuh).join(),
          'macet ' + S.map(q => q.macet).join(),
          'penalti ' + S.map(q => q.penalti).join(),
          'tembus ' + tembus.length,
          'cpu ' + (cpu / n).toFixed(3),
        ].join(' | '),
        ...(ARG.rinci ? jt : []),
        ...tembus.slice(0, 3).map(x => x.join(' ')),
      );
      B.selesai();
    }
return {
  H,
  petak: B.daftar.map(L =>
    U.ambilJalur(L.id)
      .petak.map(p => p.map(v => +v.toFixed(1)).join())
      .join(' '),
  ),
  masalah: Tempat.masalah,
  sesudah: [D.fpv, World.lomba, K.mode()],
};
