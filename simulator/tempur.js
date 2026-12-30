// Balapan tempur: kotak peluru di lintasan dan tembakan bola cahaya, dipasang balap.js hanya kalau pilihan itu dipakai. Satu nama global: Tempur.
// X = Tempur.pasang(o) sekali; X.mulai() tiap balapan, X.langkah(dt) tiap langkah, X.perbarui(dt) tiap bingkai, X.finis() saat pemain finis (tombol kembali jadi tombol foto), X.tutup() saat keluar.
//   o: alat dari balap.js: jal(), semua(), P0, D, jatuhnya(q), jatuhkan(q, x, y, z), bahan, jadikan, Jaring, kepala, udara, tinggi, T (tabrak.js), misi(), suara(), rel(), kabar, kabarHabis, hud, ui, warna
// Kena tidak menambah waktu. Ruginya hanya dari jatuhnya: drone jatuh dengan jatuh.js, lalu kembali ke gerbang terakhir seperti jatuh biasa.
window.Tempur = (() => {
  'use strict';
  const { abs, min, max, sqrt, hypot, sin, cos, atan2, exp, sign, floor, PI } = Math,
    jepit = (v, a, b) => (v < a ? a : v > b ? b : v),
    bulat = a => a - PI * 2 * Math.round(a / (PI * 2));
  const MAKS = 3,
    JEDA = 0.8,
    MUNCUL = 3,
    RAIH = 1.2,
    KEBAL0 = 5,
    KEBAL = 3; // simpanan peluru, detik antar tembakan, detik sampai kotak muncul lagi, jarak ambil (m), detik kebal di awal dan sesudah kembali
  const LAJU = 36,
    UMUR = 1.7,
    KM = 18,
    BM = 12,
    LM = 8,
    SELA = 46; // laju bola (m/s) dan umurnya, paling banyak kotak, bola, letupan; jarak antar kotak (m)
  const PEMAIN = { belok: 0.9, r: 0.62, jauh: 55, buka: 0.3, tarik: 0.1 }; // bantuan bidik pemain: belokan bola (rad/s), jari-jari kena, jarak, setengah sudut, tarikan arah awal (rad)
  // a peluang mau mengambil kotak, s detik membidik, j jeda sesudah menembak, e melesetnya (rad), b belokan bola (rad/s), p detik paling cepat antar tembakan bot ke pemain
  const TINGKAT = {
    ringan: { a: 0.55, s: [0.9, 2.2], j: [2.5, 5], e: 0.17, b: 0.3, p: [32, 48] },
    sedang: { a: 0.75, s: [0.5, 1.4], j: [1.6, 3.6], e: 0.14, b: 0.45, p: [21, 33] },
    susah: { a: 0.9, s: [0.3, 0.9], j: [1.1, 2.6], e: 0.1, b: 0.65, p: [15, 24] },
  };
  const TOSKA = [0.16, 0.8, 0.86],
    NQ = KM + BM + LM + 6; // satu jaring untuk semua cahaya: kotak, bola, letupan, tanda kebal (5), tanda bidik (1)

  function pasang(o) {
    const { P0, D, tinggi, T: Tb } = o,
      X = { bola: [], kotak: [], nyala: false };
    let semua = null,
      tk = TINGKAT.sedang,
      jedaP = 0,
      tB = 0,
      sasar = null,
      kosongT = 0,
      benih = 1,
      jam = 0,
      lU = 0;
    const R = () => {
        benih = (benih + 0x6d2b79f5) | 0;
        let t = Math.imul(benih ^ (benih >>> 15), 1 | benih);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      acak = r => r[0] + (r[1] - r[0]) * R();
    for (let i = 0; i < BM; i++)
      X.bola.push({
        ada: false,
        x: 0.1,
        y: 0.1,
        z: 0.1,
        ux: 0.1,
        uy: 0.1,
        uz: 0.1,
        t: 0.1,
        jalan: 0.1,
        dari: null,
        ke: null,
        belok: 0.1,
        r: 0.1,
      });
    const letup = [];
    for (let i = 0; i < LM; i++) letup.push({ x: 0.1, y: 0.1, z: 0.1, t: 9.1, b: 0.1, w: 0 });

    // ---------- letak kotak: bergantian di garis cepat dan agak ke samping, jauh dari gerbang, benda, dan rel ----------
    function susunKotak(J) {
      if (J.kotak) return J.kotak;
      const L = [],
        n = min(12, Math.round(J.panjang / SELA)),
        sela = J.N / n,
        DS = J.panjang / J.N,
        rel = o.rel() || [],
        lama = Tb.tukar([]);
      try {
        const aman = (x, y, z, r) => {
          if (!J.kosong(x, y, z, r)) return false;
          for (const j of rel) {
            const d = j.terdekat(x, z);
            if (d.jarak < 3.2) {
              const h = y - j.letak(d.s)[1];
              if (h > -1.2 && h < 6) return false;
            }
          }
          for (const g of J.G) if (hypot(x - g.p[0], y - g.p[1], z - g.p[2]) < 6.5) return false;
          return L.every(k => hypot(x - k.x, y - k.y, z - k.z) > 2.6);
        };
        const jauhG = i => {
            let d = 1e9;
            for (const g of J.G) {
              const a = abs(J.I(i - g.i));
              d = min(d, a, J.N - a);
            }
            return d * DS;
          },
          coba = (i, u) => {
            const l = hypot(J.ax[i], J.az[i]) || 1,
              nx = -J.az[i] / l,
              nz = J.ax[i] / l,
              x = J.px[i] + nx * u,
              y = J.py[i],
              z = J.pz[i] + nz * u;
            if (
              !aman(x, y, z, u ? 0.95 : 1.05) ||
              (u && !J.kosong(J.px[i] + (nx * u) / 2, y, J.pz[i] + (nz * u) / 2, 0.7))
            )
              return false;
            L.push({ i, u, x, y, z, t: 0, s: 1 });
            return true;
          };
        const cari = (i0, U) => {
          for (let e = 0; e < sela * 0.42; e++)
            for (const s of e ? [1, -1] : [1]) {
              const i = J.I(i0 + e * s);
              if (jauhG(i) < 8.5) continue;
              for (const u of U) if (coba(i, u)) return i;
            }
          return -1;
        };
        for (let k = 0; k < n; k++) {
          const i0 = Math.round((k + 0.5) * sela),
            s = (k >> 1) & 1 ? -1 : 1,
            samping = [2.7 * s, 2.3 * s, -2.7 * s, -2.3 * s, 1.9 * s, -1.9 * s];
          if (k & 1) cari(i0, samping);
          else {
            const i = cari(i0, [0]);
            if (i >= 0 && L.length < KM - n + k) for (const u of samping) if (coba(i, u)) break;
          }
        }
      } finally {
        Tb.tukar(lama);
      }
      if (L.length > KM) L.length = KM;
      return (J.kotak = L);
    }

    // ---------- gambar: rangka kotak satu jaring, semua cahaya satu jaring ----------
    let mK = null,
      mL = null,
      bK = null,
      bL = null;
    const kA = new Float32Array(KM * 4),
      qA = new Float32Array(NQ * 4),
      qB = new Float32Array(NQ * 4),
      qC = new Float32Array(NQ * 4);
    function gambar() {
      if (mK) return;
      const J = new o.Jaring(),
        nomor = [],
        h = 0.26,
        r = 0.022;
      for (let k = 0; k < KM; k++) {
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            J.pipa([-h, a * h, b * h], [h, a * h, b * h], r, TOSKA, 0, null);
            J.pipa([a * h, -h, b * h], [a * h, h, b * h], r, TOSKA, 0, null);
            J.pipa([a * h, b * h, -h], [a * h, b * h, h], r, TOSKA, 0, null);
          }
        while (nomor.length < J.p.length / 3) nomor.push(k);
      }
      bK = o.bahan(
        'kotak',
        o.kepala +
          `attribute vec3 position,normal;attribute float nomor;uniform mat4 viewProjection;uniform vec4 kotak[${KM}];uniform float jam;varying vec3 vP,vN;void main(){int k=int(nomor+.5);vec4 q=kotak[k];float a=jam*1.1+nomor*1.7,c=cos(a),s=sin(a);mat3 m=mat3(c,0.,-s,0.,1.,0.,s,0.,c)*mat3(.8165,.4082,-.4082,0.,.7071,.7071,.5774,-.5774,.5774);vP=q.xyz+m*position*q.w;vN=m*normal;gl_Position=viewProjection*vec4(q.w<.01?vec3(0.,-9e3,0.):vP,1.);}`,
        o.kepala +
          o.udara +
          'varying vec3 vP,vN;void main(){float a=.5+.5*dot(normalize(vN),sunDir);gl_FragColor=vec4(udara(mix(vec3(.10,.62,.70),vec3(.72,1.,1.),a),vP),1.);}',
        ['position', 'normal', 'nomor'],
        ['kotak', 'jam'],
        false,
        true,
      );
      mK = o.jadikan('kotak', J, [['nomor', nomor, 1]], bK);
      // tiap segi empat: A letak dan ukuran, B ekor bola (arah x panjang) dan jenis, C warna dan kuatnya. Jenis: 1 kotak, 2 bola, 3 letupan, 4 kebal, 5 bidik
      const C = { p: [], ix: [] },
        cd = [];
      for (let k = 0; k < NQ; k++) {
        const q = k * 4;
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          C.p.push(0, 0, 0);
          cd.push(u, v, k);
        }
        C.ix.push(q, q + 1, q + 2, q, q + 2, q + 3);
      }
      bL = o.bahan(
        'cahaya',
        o.kepala +
          `attribute vec3 position,data;uniform mat4 viewProjection;uniform vec4 qa[${NQ}],qb[${NQ}],qc[${NQ}];varying vec3 vP,vD;varying vec4 vC;varying float vJ;void main(){int k=int(data.z+.5);vec4 A=qa[k],B=qb[k];vC=qc[k];vJ=B.w;vec3 z=eye-A.xyz;float d=max(length(z),.01);z/=d;vec3 e=vJ>1.5&&vJ<2.5?B.xyz:vec3(0.),x=cross(length(e)>.01?e:vec3(0.,1.,0.),z);x=length(x)>.002?normalize(x):vec3(1.,0.,0.);vec3 y=normalize(cross(z,x));float s=A.w+(vJ>4.5?d*.028:vJ<2.5?d*.0022:0.),l=max(dot(e,y),0.)/s;vec3 w=A.xyz+position+x*data.x*s+y*data.y*s-(data.y<0.?e:vec3(0.));vD=vec3(data.x,data.y<0.?-1.-l:1.,l);vP=w;gl_Position=viewProjection*vec4(vJ<.5?vec3(0.,-9e3,0.):w,1.);}`,
        o.kepala +
          o.udara +
          'varying vec3 vP,vD;varying vec4 vC;varying float vJ;void main(){float r=length(vD.xy),a=0.;vec3 c=vC.rgb;if(vJ<1.5){a=exp(-r*r*3.2)*.34*smoothstep(1.,.6,r);float i=smoothstep(.27,.20,r);c=mix(c,mix(vec3(.45,.95,.98),vec3(1.),smoothstep(.2,.02,r)),i);a=max(a,i*.95);}else if(vJ<2.5){float t=vD.z>.01?clamp(-vD.y/vD.z,0.,1.):0.;r=length(vec2(vD.x,vD.y+t*vD.z));float e=1.-t;a=(exp(-r*r*5.)*.75+smoothstep(.46,.30,r))*smoothstep(1.,.75,r)*(.12+.88*e*e);c=mix(c,vec3(1.),smoothstep(.42,.12,r)*(.35+.65*e));}else if(vJ<3.5){float g=vC.a;a=(smoothstep(.22,0.,abs(r-.25-g*.62))*.8+exp(-r*r*7.)*(1.-g))*(1.-g)*smoothstep(1.,.92,r);c=mix(c,vec3(1.),exp(-r*r*9.));}else if(vJ<4.5){a=(smoothstep(.80,.94,r)*smoothstep(1.,.95,r)*.75+.05)*step(r,1.)*vC.a;}else{float q=abs(r-.80);a=smoothstep(.13,.05,q)*step(.38,min(abs(vD.x),abs(vD.y)))*vC.a;a=max(a,smoothstep(.12,.04,r)*vC.a);}a=min(a,1.);if(vJ<3.5)a*=smoothstep(vJ>2.5?1.2:.3,vJ>2.5?4.5:1.2,length(eye-vP));if(a<.004)discard;gl_FragColor=vec4(vJ>4.5?c:udara(c,vP),a);}',
        ['position', 'data'],
        ['qa', 'qb', 'qc'],
        true,
      );
      mL = o.jadikan('cahaya', C, [['data', cd, 3]], bL);
      bK.setArray4('kotak', kA);
      bL.setArray4('qa', qA);
      bL.setArray4('qb', qB);
      bL.setArray4('qc', qC);
    }
    const isi = (k, x, y, z, s, bx, by, bz, j, w, a) => {
        k *= 4;
        qA[k] = x;
        qA[k + 1] = y;
        qA[k + 2] = z;
        qA[k + 3] = s;
        qB[k] = bx;
        qB[k + 1] = by;
        qB[k + 2] = bz;
        qB[k + 3] = j;
        qC[k] = w[0];
        qC[k + 1] = w[1];
        qC[k + 2] = w[2];
        qC[k + 3] = a;
      },
      mati = k => {
        qB[k * 4 + 3] = 0;
      };
    function letakGambar(dt) {
      jam += dt;
      bK.setFloat('jam', jam);
      let n = 0;
      for (let k = 0; k < KM; k++, n++) {
        const q = X.kotak[k],
          i = k * 4;
        if (!q || q.t > 0) {
          kA[i + 3] = 0;
          mati(n);
          continue;
        }
        q.s = min(1, q.s + dt * 3.5);
        const y = q.y + sin(jam * 1.8 + k) * 0.07,
          s = q.s * (2 - q.s);
        kA[i] = q.x;
        kA[i + 1] = y;
        kA[i + 2] = q.z;
        kA[i + 3] = s;
        isi(n, q.x, y, q.z, 0.64 * s, 0, 0, 0, 1, TOSKA, 1);
      }
      for (const b of X.bola) {
        if (!b.ada) mati(n);
        else {
          const l = min(b.jalan, 2.6);
          isi(n, b.x, b.y, b.z, 0.24, b.ux * l, b.uy * l, b.uz * l, 2, b.dari.rgb, 1);
        }
        n++;
      }
      for (const e of letup) {
        if (e.t > 0.5) mati(n);
        else {
          e.t += dt;
          isi(n, e.x, e.y, e.z, e.b * (0.6 + e.t), 0, 0, 0, 3, e.w || TOSKA, min(1, e.t * 2));
        }
        n++;
      }
      for (const q of semua) {
        if (!(q.kebal > 0) || q.selesai || (q === P0 && D.fpv)) mati(n);
        else {
          const p = q.D.p;
          isi(
            n,
            p.x,
            p.y,
            p.z,
            0.42,
            0,
            0,
            0,
            4,
            TOSKA,
            (q.kebal < 1 ? 0.5 + 0.5 * sin(jam * 22) : 1) * (q === P0 ? 0.5 : 1),
          );
        }
        n++;
      }
      if (sasar && P0.peluru && X.nyala) {
        const p = sasar.D.p;
        isi(n, p.x, p.y, p.z, 0.12, 0, 0, 0, 5, P0.tT > 0 ? ABU : PUTIH, P0.tT > 0 ? 0.55 : 0.95);
      } else mati(n);
    }
    const PUTIH = [1, 0.97, 0.9],
      ABU = [0.8, 0.8, 0.8],
      letupkan = (x, y, z, b, w) => {
        let e = letup[0];
        for (const q of letup) if (q.t > e.t) e = q;
        e.x = x;
        e.y = y;
        e.z = z;
        e.t = 0;
        e.b = b;
        e.w = w;
      };

    // ---------- bunyi lewat bus suara.js ----------
    function nada(f0, f1, lama, kuat, jenis = 'sine', tunda = 0) {
      const S = o.suara(),
        c = S && S.ctx;
      if (!c || S.bisu || c.state !== 'running' || kuat < 0.004) return;
      const a = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime + tunda;
      a.type = jenis;
      a.frequency.setValueAtTime(f0, t);
      a.frequency.exponentialRampToValueAtTime(f1, t + lama);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(kuat, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0004, t + lama);
      a.connect(g);
      g.connect(S.bus || c.destination);
      a.onended = () => g.disconnect();
      a.start(t);
      a.stop(t + lama + 0.03);
    }
    const dengar = q => {
        if (q === P0) return 1;
        const d = hypot(q.D.p.x - D.p.x, q.D.p.y - D.p.y, q.D.p.z - D.p.z);
        return d > 70 ? 0 : min(0.6, 5 / max(6, d));
      },
      bTembak = v => {
        nada(1250, 330, 0.17, 0.2 * v, 'triangle');
        nada(2500, 700, 0.08, 0.06 * v);
      },
      bAmbil = () => {
        nada(660, 670, 0.08, 0.13);
        nada(990, 1000, 0.14, 0.13, 'sine', 0.07);
      },
      bKosong = () => {
        nada(1500, 1100, 0.022, 0.09, 'square');
      },
      bKena = v => {
        nada(260, 62, 0.32, 0.34 * v, 'triangle');
        nada(1700, 420, 0.12, 0.09 * v);
      },
      bAwas = () => {
        nada(1480, 1480, 0.06, 0.1);
        nada(1480, 1480, 0.06, 0.1, 'sine', 0.11);
      };

    // ---------- menembak ----------
    const sah = q => !q.tJ && !q.selesai && !q.usai && !q.ditembak,
      arah = { x: 0.1, y: 0.1, z: 0.1 },
      terlihat = (a, b, d) => {
        const lama = Tb.tukar(kosongL),
          t = Tb.sinar(a.x, a.y, a.z, b.x - a.x, b.y - a.y, b.z - a.z, d);
        Tb.tukar(lama);
        return !(t >= 0 && t < d - 0.4);
      },
      kosongL = [];
    // arah ke tempat sasaran nanti saat bolanya sampai
    function kejar(x, y, z, q) {
      const p = q.D.p,
        v = q.D.v,
        t = min(1.3, hypot(p.x - x, p.y - y, p.z - z) / LAJU),
        a = p.x + v.x * t - x,
        b = p.y + v.y * t - y,
        c = p.z + v.z * t - z,
        l = hypot(a, b, c) || 1;
      arah.x = a / l;
      arah.y = b / l;
      arah.z = c / l;
    }
    function lepaskan(q, ke, belok, r, e) {
      let b = null;
      for (const k of X.bola)
        if (!k.ada) {
          b = k;
          break;
        }
      if (!b) return false;
      const p = q.D.p,
        S = sin(q.D.yaw),
        C = cos(q.D.yaw),
        x = p.x + S * 0.45,
        y = p.y - 0.06,
        z = p.z - C * 0.45;
      if (ke) kejar(x, y, z, ke);
      else {
        const v = q.D.v,
          n = jepit((v.y / max(6, hypot(v.x, v.z))) * 0.6, -0.3, 0.3),
          l = hypot(1, n);
        arah.x = S / l;
        arah.y = n / l;
        arah.z = -C / l;
      }
      if (ke && q === P0) {
        const a = atan2(arah.x, -arah.z),
          h = hypot(arah.x, arah.z),
          s = bulat(a - q.D.yaw),
          n = q.D.yaw + s - sign(s) * max(0, abs(s) - PEMAIN.tarik);
        arah.x = sin(n) * h;
        arah.z = -cos(n) * h;
      } // pemain tetap harus mengarahkan hidung dronenya: sasaran di tepi pandangan sering luput
      if (e) {
        const a = atan2(arah.x, -arah.z) + (R() + R() - 1) * e * 1.6,
          h = hypot(arah.x, arah.z);
        arah.y += (R() + R() - 1) * e;
        arah.x = sin(a) * h;
        arah.z = -cos(a) * h;
        const l = hypot(arah.x, arah.y, arah.z);
        arah.x /= l;
        arah.y /= l;
        arah.z /= l;
      }
      b.ada = true;
      b.x = x;
      b.y = y;
      b.z = z;
      b.ux = arah.x;
      b.uy = arah.y;
      b.uz = arah.z;
      b.t = b.jalan = 0;
      b.dari = q;
      b.ke = ke;
      b.belok = belok;
      b.r = r;
      b.hantu = false;
      if (o.kirim)
        o.kirim({
          a: 't',
          k: q.kursi,
          l: [b.x, b.y, b.z, b.ux, b.uy, b.uz].map(v => +v.toFixed(3)),
          e: ke ? ke.kursi : -1,
          b: belok,
        });
      q.peluru--;
      q.tT = JEDA;
      q.tembakan++;
      bTembak(dengar(q) * (q === P0 ? 1 : 0.7));
      if (ke === P0) bAwas();
      return true;
    }
    function tembak() {
      // tombol foto selama balapan tempur
      if (D.menu || !X.nyala || o.fase() !== 'lomba') return;
      if (!P0.peluru || P0.tT > 0 || !sah(P0)) {
        const t = performance.now();
        if (!P0.peluru && t - kosongT > 90) {
          kosongT = t;
          bKosong();
        }
        return;
      }
      bidik();
      if (lepaskan(P0, sasar, PEMAIN.belok, PEMAIN.r, 0)) {
        layar();
        for (const e of [isiU, rana])
          if (e && e.animate)
            e.animate(
              e === rana
                ? [{ opacity: 0.45 }, { opacity: 0.6, offset: 0.98 }, { opacity: 1 }]
                : [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
              { duration: JEDA * 1000 },
            );
      }
    }
    function bidik() {
      // drone yang paling dekat ke tengah pandangan, di depan, dan tidak terhalang
      let b = null,
        bs = 1;
      const p = D.p;
      if (sah(P0))
        for (const q of semua) {
          if (q === P0 || !sah(q) || q.kebal > 0) continue;
          const e = q.D.p,
            x = e.x - p.x,
            y = e.y - p.y,
            z = e.z - p.z,
            d = hypot(x, y, z);
          if (d < 2.5 || d > PEMAIN.jauh) continue;
          const h = abs(bulat(atan2(x, -z) - D.yaw)) / PEMAIN.buka,
            v = abs(y) / d / 0.42,
            s = hypot(h, v) + d / 400 - (q === sasar ? 0.12 : 0);
          if (h < 1 && v < 1 && s < bs) {
            bs = s;
            b = q;
          }
        }
      sasar = b && terlihat(p, b.D.p, hypot(b.D.p.x - p.x, b.D.p.y - p.y, b.D.p.z - p.z)) ? b : null;
    }
    // bot: pilih satu sasaran di depan secara acak, bidik selama kesabarannya, tembak. Pemain hanya boleh diincar lagi sesudah jedaP
    function pikir(b, dt) {
      if ((b.tP -= dt) > 0) return;
      b.tP = 0.14;
      if (!b.peluru || b.tT > 0 || !sah(b)) {
        b.incar = null;
        return;
      }
      const p = b.D.p,
        cocok = q => {
          if (
            q === b ||
            !sah(q) ||
            q.kebal > 0 ||
            (q === P0 && jedaP > 0 && b.incar !== P0) ||
            (q.jauh && q.jedaT > 0 && b.incar !== q)
          )
            return 0;
          const e = q.D.p,
            x = e.x - p.x,
            y = e.y - p.y,
            z = e.z - p.z,
            d = hypot(x, y, z);
          return d > 5 && d < 42 && abs(y) < d * 0.35 && abs(bulat(atan2(x, -z) - b.D.yaw)) < 0.42 ? d : 0;
        };
      if (b.incar && !cocok(b.incar)) {
        if (b.incar === P0) jedaP = min(jedaP, 3);
        b.incar = null;
      }
      if (!b.incar) {
        let n = 0;
        for (const q of semua) if (cocok(q) && R() * ++n < 1) b.incar = q;
        if (b.incar) {
          b.tI = acak(tk.s);
          if (b.incar === P0) jedaP = acak(tk.p);
          else if (b.incar.jauh) b.incar.jedaT = acak(tk.p);
        }
        return;
      }
      if ((b.tI -= 0.14) > 0) return;
      const d = cocok(b.incar);
      if (!terlihat(p, b.incar.D.p, d)) {
        b.tI = 0.3;
        return;
      }
      if (lepaskan(b, b.incar, tk.b, 0.5, tk.e)) {
        b.tT = acak(tk.j);
        b.incar = null;
      }
    }
    function kenai(q, b, dariJauh) {
      if (o.kirim && !b.hantu && !dariJauh)
        o.kirim({ a: 'k', k: q.kursi, d: b.dari.kursi, u: [b.ux, b.uy, b.uz].map(v => +v.toFixed(3)) });
      if (q.jauh) {
        b.dari.mengenai++;
        q.dikena++;
        q.ditembak = b.dari;
        q.tL = 0;
        q.jedaT = Math.max(q.jedaT || 0, acak(tk.p));
        bKena(max(dengar(q), b.dari === P0 ? 0.6 : 0));
        letupkan(q.D.p.x, q.D.p.y, q.D.p.z, 1.5, b.dari.rgb);
        tulisBaris(b.dari.nama + ' mengenai ' + q.nama, 2.2, b.dari === P0);
        return;
      }
      b.dari.mengenai++;
      q.dikena++;
      q.ditembak = b.dari;
      q.incar = null;
      if (q === P0) jedaP = max(jedaP, acak(tk.p));
      bKena(max(dengar(q), b.dari === P0 ? 0.6 : 0));
      letupkan(q.D.p.x, q.D.p.y, q.D.p.z, 1.5, b.dari.rgb);
      o.jatuhkan(q, b.ux, b.uy, b.uz);
      tulisBaris(b.dari.nama + ' mengenai ' + (q === P0 ? 'kamu' : q.nama), 2.2, b.dari === P0 || q === P0);
      if (q === P0) {
        sasar = null;
        document.body.classList.add('kena');
        o.kabar(
          document.body.classList.contains('touch')
            ? 'Kena! Tekan Ke gerbang supaya cepat kembali.'
            : 'Kena! Tekan R supaya cepat kembali.',
          2.6,
        );
      }
    }
    const dekat = [];
    function gerakBola(b, dt) {
      b.t += dt;
      if (b.t > UMUR) {
        b.ada = false;
        letupkan(b.x, b.y, b.z, 0.4, b.dari.rgb);
        return;
      }
      if (b.ke) {
        if (!sah(b.ke) || b.ke.kebal > 0) b.ke = null;
        else {
          kejar(b.x, b.y, b.z, b.ke);
          const c = b.ux * arah.x + b.uy * arah.y + b.uz * arah.z;
          if (c < 0.5) b.ke = null;
          else {
            const a = sqrt(max(1e-9, 2 - 2 * c)),
              t = min(1, (b.belok * dt) / a);
            let x = b.ux + (arah.x - b.ux) * t,
              y = b.uy + (arah.y - b.uy) * t,
              z = b.uz + (arah.z - b.uz) * t;
            const l = hypot(x, y, z);
            b.ux = x / l;
            b.uy = y / l;
            b.uz = z / l;
          }
        }
      }
      const m = LAJU * dt;
      let henti = m,
        kena = null;
      for (const q of semua) {
        if (q === b.dari || q.usai || q.selesai || q.tJ || q.ditembak) continue;
        const p = q.D.p,
          x = p.x - b.x,
          y = p.y - b.y,
          z = p.z - b.z,
          s = jepit(x * b.ux + y * b.uy + z * b.uz, 0, m),
          e = x - b.ux * s,
          f = y - b.uy * s,
          g = z - b.uz * s;
        if (e * e + f * f + g * g < b.r * b.r && s <= henti) {
          henti = s;
          kena = q;
        }
      }
      // benda diam, gerbang, dan kereta; badan drone tidak ikut karena sudah dihitung di atas
      Tb.dekatBagi(b.x, b.y, b.z, dekat, -1);
      for (let i = dekat.length - 1; i >= 0; i--)
        if (dekat[i].id >= P0.id && dekat[i].id < P0.id + 10) {
          dekat[i] = dekat[dekat.length - 1];
          dekat.length--;
        }
      const lama = Tb.tukar(dekat),
        t = Tb.sinar(b.x, b.y, b.z, b.ux, b.uy, b.uz, henti + 0.05);
      Tb.tukar(lama);
      const tutup = t >= 0 && t < henti;
      if (tutup) {
        henti = t;
        kena = null;
      }
      b.x += b.ux * henti;
      b.y += b.uy * henti;
      b.z += b.uz * henti;
      b.jalan += henti;
      if (!tutup && !kena && b.y > tinggi(b.x, b.z)) return;
      b.ada = false;
      if (kena && !(kena.kebal > 0) && !b.hantu) kenai(kena, b);
      else letupkan(b.x, b.y, b.z, 0.7, b.dari.rgb);
    }

    // ---------- satu langkah ----------
    X.langkah = dt => {
      jedaP -= dt;
      for (const q of semua) {
        if (q.jedaT > 0) q.jedaT -= dt;
        if (q.kebal > 0 && !q.jauh) q.kebal -= dt;
        if (q.tT > 0) q.tT -= dt;
        if (q.ditembak && !q.tJ && !o.jatuhnya(q).celaka()) {
          if ((q.tL += dt) > 0.5) q.ditembak = null;
        } else q.tL = 0;
        if (q.tJ && q.ditembak) {
          const p = q.D.p,
            v = q.D.v;
          if (p.y - tinggi(p.x, p.z) < 0.45 || (q.tJ > 0.7 && v.x * v.x + v.y * v.y + v.z * v.z < 0.3))
            q.tD += dt;
        }
        if (!q.jauh && q.peluru < MAKS && !q.tJ && !q.selesai && !q.usai) {
          const p = q.D.p;
          for (const k of X.kotak)
            if (k.t <= 0) {
              const x = k.x - p.x,
                y = k.y - p.y,
                z = k.z - p.z;
              if (x * x + y * y + z * z < RAIH * RAIH) {
                k.t = MUNCUL;
                k.s = 0;
                if (o.kirim) o.kirim({ a: 'a', n: X.kotak.indexOf(k) });
                q.peluru++;
                q.diambil++;
                letupkan(k.x, k.y, k.z, 0.9, TOSKA);
                if (q === P0) {
                  bAmbil();
                  layar();
                }
                break;
              }
            }
        }
        if (q !== P0 && !q.jauh) pikir(q, dt);
      }
      for (const k of X.kotak) if (k.t > 0) k.t -= dt;
      if ((tB -= dt) <= 0) {
        tB = 0.1;
        if (X.nyala && P0.peluru) bidik();
        else sasar = null;
      }
      if (sasar && (!sah(sasar) || !P0.peluru)) sasar = null;
      for (const b of X.bola) if (b.ada) gerakBola(b, dt);
    };
    // garis bot digeser ke kotak di depannya kalau ia mau dan simpanannya belum penuh
    // lajur 24 m di depan dihitung lebih dulu, supaya tidak terlempar ke daun waktu lajurnya menyempit
    X.lajur = (i, L) => {
      const J = o.jal(),
        W = J.lebar;
      for (let k = 4; k < 17; k += 4) L = min(L, W[(i + k) % J.N]);
      return L * (L < 0.9 ? 0.6 : 0.9);
    };
    X.garis = (b, ot, L) => {
      if (b.hati || b.peluru >= MAKS) return ot;
      const N = o.jal().N;
      let d = 18,
        m = -1;
      for (let k = 0; k < X.kotak.length; k++) {
        const q = X.kotak[k],
          e = (q.i - b.i + N) % N;
        if (q.t <= 0 && e < d && abs(q.u) < L + 1) {
          d = e;
          m = k;
        }
      }
      if (m < 0) {
        b.lihat = -1;
        return ot;
      }
      if (b.lihat !== m) {
        b.lihat = m;
        b.mau = R() < tk.a;
      }
      return b.mau ? jepit(X.kotak[m].u, -L, L) : ot;
    };
    // jatuh karena kena: tunggu sampai benar-benar di bawah dulu (paling lama 8 detik)
    X.tunggu = q => !!q.ditembak && q.tD < 0.5 && q.tJ < 8;
    X.kembali = q => {
      q.kebal = KEBAL;
      q.ditembak = null;
      q.tD = 0;
      q.incar = null;
      if (q === P0)
        (document.body.classList.remove('kena'), o.kabarHabis(), tulisBaris('Kebal sebentar', 1.6, true));
    };

    // ---------- layar dan tombol ----------
    const gaya = document.createElement('style');
    gaya.textContent = `
#tempurIsi{position:relative;display:flex;gap:5px;align-items:center;height:22px}#tempurIsi i{width:10px;height:10px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #ffffff8c}#tempurIsi i.ada{background:#4fdbe6;box-shadow:none}#tempurIsi u{position:absolute;left:0;right:0;bottom:-1px;height:2px;border-radius:1px;background:#4fdbe6;transform-origin:0 50%}#tempurIsi:not(.siap) u{visibility:hidden}
#tempurBaris{position:absolute;left:50%;top:128px;transform:translateX(-50%);color:#fff;font:500 14px Inter,system-ui,sans-serif;text-shadow:0 1px 3px #000c;white-space:nowrap;transition:opacity .25s}#tempurBaris.off{opacity:0}#tempurKebal{position:absolute;inset:0;box-shadow:inset 0 0 38px 2px #4fdbe6b0;opacity:0;transition:opacity .3s}#tempurKebal.ya{opacity:1}
.balapan.kena #rusak{display:none!important}.tempur #aksi .t>:not(#rana),.tempur #roda{display:none!important}.touch.balapan.tempur:not(.tanpa-aksi) #aksi{display:flex!important;top:auto;right:56px;bottom:180px}.touch:not(.tanpa-aksi) #tempurIsi{display:none}.tempur #rana{width:64px;height:64px;color:#fff;background:radial-gradient(circle,#191a18b8 0 26px,#0000 27px)}.tempur #rana::before{content:attr(data-n);font:800 22px/1 Nunito,sans-serif}.tempur #rana.ada{color:#10292c;background:radial-gradient(circle,#d9fbfd 0 9px,#4fdbe6 23px,#0000 24.5px)}
@media(max-height:480px){#tempurBaris{top:114px}.touch.balapan.tempur:not(.tanpa-aksi) #aksi{right:150px;bottom:40px}}@media(max-width:480px){.touch.balapan.tempur:not(.tanpa-aksi) #aksi{right:56px;bottom:204px}#tempurBaris{top:124px}}`;
    document.head.append(gaya);
    const el = (t, id, c = '') => {
        const e = document.createElement(t);
        if (id) e.id = id;
        e.className = c;
        return e;
      },
      isiE = el('span', 'tempurIsi', 'siap'),
      titik = [],
      isiU = el('u'),
      baris = el('div', 'tempurBaris', 'off'),
      kebalE = el('div', 'tempurKebal'),
      rana = document.getElementById('rana');
    for (let i = 0; i < MAKS; i++) {
      const e = el('i');
      titik.push(e);
      isiE.append(e);
    }
    isiE.append(isiU);
    isiE.setAttribute('role', 'img');
    isiE.hidden = true;
    baris.setAttribute('role', 'status');
    o.hud.append(isiE);
    o.ui.prepend(kebalE);
    o.ui.append(baris);
    let barisT = 0,
      barisP = false;
    function tulisBaris(t, d, penting) {
      const kini = performance.now();
      if (!X.nyala || (!penting && barisP && kini < barisT)) return;
      baris.textContent = t;
      baris.classList.remove('off');
      barisT = kini + d * 1000;
      barisP = penting;
    }
    let nLama = -1;
    function layar() {
      const n = P0.peluru;
      if (n === nLama) return;
      nLama = n;
      for (let i = 0; i < MAKS; i++) titik[i].className = i < n ? 'ada' : '';
      isiE.setAttribute('aria-label', 'Peluru ' + n + ' dari ' + MAKS);
      isiE.classList.toggle('siap', n > 0);
      if (rana && X.nyala) {
        rana.dataset.n = n;
        rana.classList.toggle('ada', n > 0);
      }
    }
    // tombol foto = tembak selama X.nyala. Jari kedua tidak selalu menghasilkan klik, jadi tombol layar dibaca saat ditekan
    let asal = null;
    const tekan = e => {
        if (!X.nyala || !rana.contains(e.target) || e.button > 0) return;
        e.preventDefault();
        tembak();
      },
      telan = e => {
        if (X.nyala && e.detail && rana.contains(e.target)) {
          e.stopPropagation();
          e.preventDefault();
        }
      };
    if (rana) {
      rana.parentNode.addEventListener('pointerdown', tekan);
      rana.parentNode.addEventListener('click', telan, true);
    }
    function tombol(ya) {
      const M = o.misi();
      X.nyala = ya;
      document.body.classList.toggle('tempur', ya);
      isiE.hidden = !ya;
      if (M) {
        if (ya) M.tembak = tembak;
        else delete M.tembak;
      }
      if (!rana) return;
      if (ya) {
        if (!asal) asal = [rana.getAttribute('aria-label'), rana.title];
        rana.setAttribute('aria-label', 'Tembak');
        rana.title = 'Tembak (F)';
      } else if (asal) {
        rana.setAttribute('aria-label', asal[0]);
        rana.title = asal[1];
        asal = null;
        delete rana.dataset.n;
        rana.classList.remove('ada');
      }
    }

    // pesan dari perangkat lain (sudah lolos pemeriksaan balapan yang sama): t = bola terbang, a = kotak diambil, k = kena
    X.terima = (dari, d, kursi) => {
      const angka = L => Array.isArray(L) && L.every(Number.isFinite),
        milik = q => q && q.jauh && (q.jauh === 'teman' ? q.teman === dari.id : o.pemilik() === dari.id);
      if (d.a === 't') {
        const q = kursi(d.k),
          e = d.e < 0 ? null : kursi(d.e) || null;
        if (!milik(q) || !angka(d.l) || d.l.length !== 6) return;
        let b = null;
        for (const k of X.bola)
          if (!k.ada) {
            b = k;
            break;
          }
        if (!b) return;
        [b.x, b.y, b.z, b.ux, b.uy, b.uz] = d.l;
        b.ada = b.hantu = true;
        b.t = b.jalan = 0;
        b.dari = q;
        b.ke = e;
        b.belok = jepit(+d.b || 0, 0, 2);
        b.r = 0.5;
        gerakBola(b, min(0.25, (dari.ping || 0) / 2000));
        q.tembakan++;
        bTembak(dengar(q) * 0.7);
        if (e === P0) bAwas();
      } else if (d.a === 'a') {
        const k = X.kotak[d.n | 0];
        if (k && k.t <= 0) {
          k.t = MUNCUL;
          k.s = 0;
          letupkan(k.x, k.y, k.z, 0.9, TOSKA);
        }
      } else if (d.a === 'k') {
        const q = kursi(d.k),
          p = kursi(d.d);
        if (!q || !milik(p) || !angka(d.u) || d.u.length !== 3) return;
        for (const b of X.bola)
          if (b.ada && b.hantu && b.dari === p) {
            b.ada = false;
            break;
          }
        if (!q.jauh && (!sah(q) || q.kebal > 0)) return;
        kenai(q, { dari: p, ux: d.u[0], uy: d.u[1], uz: d.u[2], hantu: true }, true);
      }
    };
    X.siapkan = J => susunKotak(J);
    X.mulai = (tingkat, b) => {
      semua = o.semua();
      tk = TINGKAT[tingkat];
      benih = b ^ 0x2545f491;
      X.kotak = susunKotak(o.jal());
      for (const k of X.kotak) {
        k.t = 0;
        k.s = 1;
      }
      for (const k of X.bola) {
        k.ada = false;
        k.dari = k.ke = null;
      }
      for (const e of letup) e.t = 9;
      jedaP = KEBAL0 + acak(tk.p) * 0.4;
      sasar = null;
      nLama = -1;
      barisT = 0;
      baris.classList.add('off');
      for (const q of semua) {
        q.rgb = q === P0 ? [1, 0.52, 0.22] : o.warna(q.warna);
        q.peluru = q.tembakan = q.mengenai = q.dikena = q.diambil = 0;
        q.kebal = KEBAL0;
        q.tT = q.tD = q.tL = 0;
        q.ditembak = q.incar = null;
        q.tP = R() * 0.14;
        q.tI = 0;
        q.lihat = -1;
        q.mau = false;
        q.jedaT = q.jauh ? KEBAL0 + acak(tk.p) * 0.4 : 0;
      }
      document.body.classList.remove('kena');
      gambar();
      mK.setEnabled(true);
      mL.setEnabled(true);
      letakGambar(0);
      tombol(true);
      layar();
    };
    X.perbarui = dt => {
      letakGambar(dt);
      const t = performance.now();
      if (t > barisT && !baris.classList.contains('off')) baris.classList.add('off');
      const k = X.nyala && P0.kebal > 0 && !P0.tJ && o.fase() === 'lomba';
      if (k !== lU) {
        lU = k;
        kebalE.className = k ? 'ya' : '';
      }
    };
    X.sembunyi = ya => {
      const v = ya ? 'hidden' : '';
      if (baris.style.visibility !== v) baris.style.visibility = kebalE.style.visibility = v;
    };
    X.finis = () => {
      tombol(false);
      o.kabarHabis();
      baris.classList.add('off');
      document.body.classList.add('kena');
      sasar = null;
      kebalE.className = '';
      lU = 0;
    };
    X.tutup = () => {
      X.finis();
      document.body.classList.remove('kena');
      baris.classList.add('off');
      X.sembunyi(false);
      if (mK) {
        mK.setEnabled(false);
        mL.setEnabled(false);
      }
      for (const b of X.bola) {
        b.ada = false;
        b.dari = b.ke = null;
      }
    };
    Object.assign(X, {
      tembak,
      bidik,
      mesh: () => [mK, mL],
      titikKotak: susunKotak,
      uji: { kenai, bTembak, bAmbil, bKosong, bKena, bAwas },
      el: { isiE, baris, kebalE, rana },
    });
    Object.defineProperty(X, 'sasar', { get: () => sasar });
    return X;
  }
  return { pasang, TINGKAT, MAKS, JEDA };
})();
