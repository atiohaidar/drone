// Permainan di tempat asli: mulai dari alas di tanah, baterai, daftar foto, lomba gerbang, dan tombol layar. Dipasang tempat.js lewat Misi.pasang({...}); hasilnya juga di Tempat.modul.misi.
// Foto dinilai dari kamera drone: titik contoh sasaran harus masuk bingkai, tidak terhalang, dan cukup besar. 1 sampai 3 bintang.
window.Misi = (() => {
  // Hitungan murni di benang lain (Worker dari Blob), dimulai saat berkas ini dimuat. pakai = fungsi dan angka yang dipakai isi(). Hasilnya diminta lewat ambil(f): langsung kalau sudah ada, kalau belum f dipanggil nanti.
  // Worker ditolak, galat, atau diam 20 detik: dihitung di sini dengan fungsi yang sama, jadi isinya selalu sama
  const latar = (pakai, isi) => {
    let h = null,
      w = null,
      u = '',
      jam = 0;
    const antre = [],
      tutup = () => {
        clearTimeout(jam);
        if (w) w.terminate();
        w = null;
        if (u) URL.revokeObjectURL(u);
        u = '';
      },
      beres = d => {
        if (h) return;
        h = d;
        tutup();
        for (const f of antre.splice(0)) f(h);
      },
      gagal = () => {
        tutup();
        if (antre.length) beres(isi());
      };
    try {
      u = URL.createObjectURL(
        new Blob(
          [
            ...Object.entries(pakai).map(
              ([n, v]) => `const ${n}=${typeof v === 'function' ? v : JSON.stringify(v)};\n`,
            ),
            `const h=(${isi})();postMessage(h,Object.values(h).filter(ArrayBuffer.isView).map(v=>v.buffer));`,
          ],
          { type: 'text/javascript' },
        ),
      );
      w = new Worker(u);
      w.onmessage = e => beres(e.data);
      w.onerror = e => {
        e.preventDefault();
        gagal();
      };
      w.onmessageerror = gagal;
      jam = setTimeout(gagal, 7000);
    } catch {
      tutup();
    }
    const ambil = f => {
      if (h) f(h);
      else if (w) antre.push(f);
      else (beres(isi()), f(h));
    };
    ambil.kini = () => h;
    return ambil;
  };
  const kanvas = (w, h) => {
    if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
    const k = document.createElement('canvas');
    k.width = w;
    k.height = h;
    return k;
  };
  // gambar dan relief kain alas, dihitung di Worker
  function isiAlas() {
    const N = 1024,
      R = N / 2,
      c = kanvas(N, N).getContext('2d', { willReadFrequently: true });
    let s = 9;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#d2611f';
    c.fillRect(0, 0, N, N);
    for (let i = 0; i < 60; i++) {
      const x = r() * N,
        y = r() * N,
        q = 60 + r() * 190,
        d = c.createRadialGradient(x, y, 0, x, y, q),
        k = r() < 0.5 ? '236,128,62' : '160,66,20';
      d.addColorStop(0, `rgba(${k},${0.05 + r() * 0.12})`);
      d.addColorStop(1, `rgba(${k},0)`);
      c.fillStyle = d;
      c.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    c.lineWidth = 27;
    c.strokeStyle = '#ece7da';
    c.beginPath();
    c.arc(R, R, 404, 0, 7);
    c.stroke();
    c.lineWidth = 66;
    c.beginPath();
    c.moveTo(372, 318);
    c.lineTo(372, 706);
    c.moveTo(652, 318);
    c.lineTo(652, 706);
    c.moveTo(372, 512);
    c.lineTo(652, 512);
    c.stroke();
    c.lineWidth = 2.2;
    c.strokeStyle = 'rgba(70,28,10,.55)';
    c.setLineDash([9, 6]);
    c.beginPath();
    c.arc(R, R, 478, 0, 7);
    c.stroke();
    c.setLineDash([]); // jahitan tepi
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.283,
        q = 300 + r() * 260,
        x = R + Math.cos(a) * q,
        y = R + Math.sin(a) * q,
        w = 40 + r() * 130,
        d = c.createRadialGradient(x, y, 0, x, y, w);
      d.addColorStop(0, `rgba(148,116,78,${0.03 + r() * 0.05})`);
      d.addColorStop(1, 'rgba(148,116,78,0)');
      c.fillStyle = d;
      c.fillRect(x - w, y - w, 2 * w, 2 * w);
    } // debu terkumpul di tepi
    for (let i = 0; i < 260; i++) {
      const a = r() * 6.283,
        q = Math.sqrt(r()) * 520 * (r() < 0.5 ? 1 : 0.6 + r() * 0.4),
        w = 0.5 + r() * r() * r() * 4;
      c.fillStyle =
        r() < 0.72 ? `rgba(110,60,28,${0.1 + r() * 0.18})` : `rgba(226,160,110,${0.1 + r() * 0.2})`;
      c.beginPath();
      c.ellipse(R + Math.cos(a) * q, R + Math.sin(a) * q, w, w * (0.5 + r() * 0.5), r() * 3, 0, 7);
      c.fill();
    }
    for (let i = 0; i < 4; i++) {
      const x = r() * N,
        y = r() * N,
        a = r() * 6.283,
        l = 14 + r() * 46;
      c.strokeStyle = r() < 0.6 ? 'rgba(150,132,72,.8)' : 'rgba(74,86,34,.8)';
      c.lineWidth = 1.6 + r() * 2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(
        x + Math.cos(a) * l * 0.5 + r() * 9,
        y + Math.sin(a) * l * 0.5,
        x + Math.cos(a) * l,
        y + Math.sin(a) * l,
      );
      c.stroke();
    } // helai rumput kering tertiup ke atas alas
    for (const [x, y, a] of [
      [250, 640, 0.5],
      [760, 300, 2.4],
    ])
      for (let k = 0; k < 6; k++) {
        c.strokeStyle = 'rgba(104,78,50,.07)';
        c.lineWidth = 9;
        c.beginPath();
        const u = k * 17 - 45,
          C = Math.cos(a),
          Q = Math.sin(a);
        c.moveTo(x + u * C - 26 * Q, y + u * Q + 26 * C);
        c.lineTo(x + (u + 8) * C, y + (u + 8) * Q);
        c.lineTo(x + u * C + 26 * Q, y + u * Q - 26 * C);
        c.stroke();
      }
    const n = 512,
      H = new Float32Array(n * n),
      T1 = new Uint8Array(n * n * 4),
      lip = [
        [0.32, 0.02, 0.01],
        [1.37, -0.05, 0.01],
        [2.42, 0.04, 0.009],
      ],
      ker = Array.from({ length: 16 }, () => {
        const a = r() * 6.283,
          d = 0.25 + r() * 0.7;
        return [
          Math.cos(a) * d,
          Math.sin(a) * d,
          r() * 3.14,
          0.08 + r() * 0.25,
          0.012 + r() * 0.02,
          (r() - 0.35) * 0.008,
        ];
      });
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x / n) * 2 - 1,
          v = (y / n) * 2 - 1,
          q = Math.hypot(u, v);
        let h =
          0.003 * Math.sin(u * 5 + 1.7 * Math.sin(v * 4)) * Math.sin(v * 4.3 + u) +
          0.00035 * Math.sin(x * 1.57) * Math.sin(y * 1.57);
        for (const [a, b, k] of lip) {
          const d = u * Math.sin(a) - v * Math.cos(a) - b,
            f = u * Math.cos(a) + v * Math.sin(a) > -0.1 ? 1 : -0.7;
          h += k * f * Math.exp(-Math.abs(d) * 26);
        }
        for (const [a, b, t, l, w, k] of ker) {
          const p = u - a,
            o = v - b,
            e = p * Math.cos(t) + o * Math.sin(t),
            f = -p * Math.sin(t) + o * Math.cos(t);
          h += k * Math.exp((-e * e) / l / l - (f * f) / w / w);
        }
        if (q > 0.93) h += 0.01 * Math.exp(-(((q - 0.975) / 0.022) ** 2));
        H[y * n + x] = h;
      }
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const h = (a, b) => H[Math.min(n - 1, Math.max(0, b)) * n + Math.min(n - 1, Math.max(0, a))],
          k = (n / 4) * 1.0,
          a = (h(x - 1, y) - h(x + 1, y)) * k,
          b = (h(x, y - 1) - h(x, y + 1)) * k,
          m = (h(x - 6, y) + h(x + 6, y) + h(x, y - 6) + h(x, y + 6)) / 4 - H[y * n + x],
          o = (y * n + x) * 4;
        T1[o] = Math.max(0, Math.min(255, 128 + a * 127));
        T1[o + 1] = Math.max(0, Math.min(255, 128 + b * 127));
        T1[o + 2] = Math.max(0, Math.min(255, 128 - m * 26000));
        T1[o + 3] = 255;
      }
    return { gambar: new Uint8Array(c.getImageData(0, 0, N, N).data.buffer), relief: T1 };
  }
  const gambarAlas = latar({ kanvas, isiAlas }, () => isiAlas());
  return {
    pasang(o) {
      const { D, K, tinggi, kelas, penghalang, jadwal, jalur, paket, Pm, cam, engine, scene, catat } = o,
        B = BABYLON,
        $ = id => document.getElementById(id),
        FOV = 0.92,
        AWET = 20.5 * 60,
        SP = window.Lokasi ? Lokasi.ukuran / 2 : 480,
        SIMPAN = window.Lokasi ? Lokasi.kunci('drone-tempat') : 'drone-tempat',
        V2 = paket.versi >= 2,
        arahP = (paket.pandang && paket.pandang.hadap) || [62, -34];
      let ingat = { mode: 'bebas', bintang: {}, terbaik: 0 };
      try {
        ingat = Object.assign(ingat, JSON.parse(localStorage.getItem(SIMPAN) || '{}'));
      } catch {}
      const simpan = () => {
        try {
          localStorage.setItem(SIMPAN, JSON.stringify(ingat));
        } catch {}
      };
      if (!ingat.v2) {
        ingat.v2 = 1;
        ingat.mode = 'bebas';
      } // sejak ada Terbang bebas, itulah bawaannya
      const M = { mode: ingat.mode, baterai: 100, jalan: false, foto: {}, sasaran: null };

      // ---------- alas lepas landas di dekat pemain ----------
      // alas tidak pernah di badan rel: di situ tanahnya lebih rendah dari batu balas
      const diRel = (x, z) =>
        paket.jalur.some(
          j =>
            j.jenis === 'rel' &&
            j.titik.some((b, i) => {
              if (!i) return false;
              const a = j.titik[i - 1],
                u = b[0] - a[0],
                w = b[2] - a[2],
                t = Math.max(0, Math.min(1, ((x - a[0]) * u + (z - a[2]) * w) / (u * u + w * w || 1)));
              return Math.hypot(x - a[0] - u * t, z - a[2] - w * t) < 3.6;
            }),
        );
      const kaki = Pm ? Pm.tempat : [paket.mulai[0], 0, paket.mulai[1]],
        hadap = Math.atan2(arahP[0] - kaki[0], kaki[2] - arahP[1]);
      let alas = null;
      for (let i = 0; i < 72; i++) {
        const a = hadap + ((i % 24) >> 1) * (i % 2 ? -0.26 : 0.26),
          r = 2 + ((i / 24) | 0) * 0.7,
          x = kaki[0] + Math.sin(a) * r,
          z = kaki[2] - Math.cos(a) * r,
          y = tinggi(x, z);
        let beda = 0;
        for (let k = 0; k < 6; k++)
          beda = Math.max(
            beda,
            Math.abs(tinggi(x + Math.sin(k * 1.05) * 0.42, z + Math.cos(k * 1.05) * 0.42) - y),
          );
        const nilai =
          beda * 6 +
          (i % 24) * 0.006 +
          (kelas && kelas(x, z) === 1 ? 0.8 : 0) +
          (penghalang(x, z, y + 3) > y + 0.3 ? 9 : 0) +
          (diRel(x, z) ? 20 : 0);
        if (!alas || nilai < alas.nilai) alas = { x, z, y, a, nilai, beda };
      }
      // di atas pelat tipis (halaman beton): alas rata di titik pelat yang tertinggi, supaya tidak tertutup pelatnya
      let pelat = -1e9;
      for (let i = 0; i < 25; i++) {
        const r = i ? (i % 2 ? 0.4 : 0.2) : 0,
          a = i * 0.52,
          x = alas.x + Math.sin(a) * r,
          z = alas.z + Math.cos(a) * r,
          h = penghalang(x, z, tinggi(x, z) + 0.6);
        if (h > tinggi(x, z)) pelat = Math.max(pelat, h);
      }
      if (pelat > alas.y) alas.y = pelat;
      M.alas = alas;
      {
        // kain nilon oranye 0,8 m bertepi pipa: gambar 1024 (warna, debu, noda, cap kaki), relief 512 (lipatan bekas dilipat, kerut, anyaman), cahaya sama dengan dunia
        let siapAlas = null;
        const tekstur = (k, n, flip) => {
          const t = B.RawTexture.CreateRGBATexture(
            siapAlas ? siapAlas[k] : null,
            n,
            n,
            scene,
            true,
            flip,
            B.Texture.TRILINEAR_SAMPLINGMODE,
          );
          t.anisotropicFilteringLevel = 8;
          t.wrapU = t.wrapV = 0;
          if (!siapAlas) {
            t.getInternalTexture().isReady = false;
            gambarAlas(h => {
              if (t.getInternalTexture()) t.update(h[k]);
            });
          }
          return t;
        };
        siapAlas = gambarAlas.kini();
        const g = tekstur('gambar', 1024, true),
          rl = tekstur('relief', 512, false);
        g.name = 'alas-gambar'; // belum datang dari Worker: bahan alas menunggu, lalu diisi
        // jaring: 6 lingkar mengikuti tanah, tepi pipa setinggi 8 mm, bibir turun ke tanah, lalu lingkar gelap sentuh yang memudar. tepi.x = jarak dari pusat (1 = tepi kain), tepi.y = gelap sentuh
        const m = new B.Mesh('alas', scene),
          K0 = 64,
          LK = [
            [0.13, 0.01, 0],
            [0.26, 0.01, 0],
            [0.36, 0.01, 0],
            [0.384, 0.011, 0],
            [0.392, 0.018, 0],
            [0.399, 0.017, 0],
            [0.402, 0.009, 0],
            [0.401, -0.004, 0],
            [0.398, 0.0035, 1],
            [0.425, 0.004, 0.55],
            [0.475, 0.004, 0],
          ],
          p = [],
          nr = [],
          uv = [],
          tp = [],
          ix = [],
          V = (x, h, z, u, v, a, q, t) => {
            p.push(alas.x + x, Math.max(tinggi(alas.x + x, alas.z + z), pelat) + h, alas.z + z);
            uv.push(u, v);
            nr.push(...a);
            tp.push(q, t);
          };
        V(0, 0.01, 0, 0.5, 0.5, [0, 1, 0], 0, 0);
        for (let l = 0; l < LK.length; l++)
          for (let i = 0; i < K0; i++) {
            const a = (i / K0) * 6.28318,
              S = Math.sin(a),
              C = Math.cos(a),
              [q, h, t] = LK[l],
              w = l > 7 ? 1.2 : q / 0.4,
              f = l === 4 ? -0.5 : l === 5 ? 0.7 : l === 6 || l === 7 ? 2.5 : 0,
              L = Math.hypot(1, f),
              e = Math.min(w, 0.995);
            V(S * q, h, C * q, 0.5 + (S * e) / 2, 0.5 - (C * e) / 2, [(S * f) / L, 1 / L, (C * f) / L], w, t);
          }
        for (let i = 0; i < K0; i++) {
          const o = (i + 1) % K0;
          ix.push(0, 1 + i, 1 + o);
          for (let l = 0; l + 1 < LK.length; l++) {
            if (l === 7) continue;
            const a = 1 + l * K0,
              b = a + K0;
            ix.push(a + i, b + i, b + o, a + i, b + o, a + o);
          }
        }
        const v = new B.VertexData();
        v.positions = p;
        v.indices = ix;
        v.uvs = uv;
        v.normals = nr;
        v.applyToMesh(m);
        m.setVerticesBuffer(new B.VertexBuffer(engine, new Float32Array(tp), 'tepi', false, false, 2));
        const ud =
            window.Tanah && Tanah.GLSL_UDARA
              ? '#define udaraArah 1.\n' + Tanah.GLSL_UDARA
              : 'vec3 udara(vec3 c,vec3 p){return mix(kabut,c,exp(-length(p-eye)*haze));}',
          cy = window.Cahaya
            ? Cahaya.GLSL_INTI
            : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caTerang(vec3 n,float t,float l){return vec3(.62)*max(dot(n,sunDir),0.)*t+vec3(.4)*l;}vec3 caPasang(vec3 w,vec3 L){return 1.-pow(1.-clamp(w,0.,.985),L);}',
          U = Tempat.udara;
        const b = (m.material = new B.ShaderMaterial(
          'alas',
          scene,
          {
            vertexSource:
              'precision highp float;attribute vec3 position,normal;attribute vec2 uv,tepi;uniform mat4 viewProjection;varying vec3 vP,vN;varying vec2 vU,vT;void main(){vP=position;vN=normal;vU=uv;vT=tepi;gl_Position=viewProjection*vec4(position,1.);}',
            fragmentSource: `precision highp float;uniform sampler2D gambarT,reliefT;uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK;varying vec3 vP,vN;varying vec2 vU,vT;${ud}${cy}
void main(){float t=caTeduh(vP,vec3(0.,1.,0.)),l=caBuka(vP);if(vT.x>1.1){gl_FragColor=vec4(vec3(.05,.045,.035),vT.y*.62);return;}
vec4 r=texture2D(reliefT,vU);vec3 n=normalize(normalize(vN)+vec3(r.x-.502,0.,r.y-.502)*2.6*step(vT.x,.985)),v=normalize(eye-vP),a=texture2D(gambarT,vU).rgb;if(vT.x>.965)a=mix(vec3(.60,.25,.09),a*.75,.4);
float ao=clamp(.62+(r.z-.5)*1.1+.14,.35,1.12),s=max(dot(n,normalize(sunDir+v)),0.),f=pow(1.-max(dot(n,v),0.),5.);vec3 c=caPasang(a,caTerang(n,t,l*min(ao,1.)*(1.-.35*smoothstep(1.,1.01,vT.x))));
c+=${`vec3(${(window.Suasana ? Suasana.matahari : [0.88, 0.79, 0.7]).map(e => e.toFixed(3))})`}*t*(.07*pow(s,18.)+.05*pow(s,70.));c=mix(c,kabut,f*.22*l);gl_FragColor=vec4(udara(c,vP),1.);}`,
          },
          {
            attributes: ['position', 'normal', 'uv', 'tepi'],
            uniforms: ['viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK'],
            samplers: ['gambarT', 'reliefT'],
            needAlphaBlending: true,
          },
        ));
        b.setTexture('gambarT', g);
        b.setTexture('reliefT', rl);
        b.setVector3('sunDir', B.Vector3.FromArray(o.sunDir).normalize());
        b.setVector3('kabut', B.Vector3.FromArray(U.kabut));
        for (const k of ['haze', 'fogD', 'fogK']) b.setFloat(k, U[k]);
        const mata = new B.Vector3();
        b.setVector3('eye', mata);
        scene.onBeforeRenderObservable.add(() => {
          if (scene.activeCamera) mata.copyFrom(scene.activeCamera.globalPosition);
        });
        b.onError = (e, x) => catat('alas', x);
        b.backFaceCulling = false;
        b.forceDepthWrite = true;
        b.zOffset = -1;
        m.alphaIndex = -20;
        m.isPickable = false;
        const C = Tempat.modul.cahaya;
        if (C) C.ikat(b);
        M.mesh = m;
        // bayangan drone jatuh di permukaan teratas di bawah drone: alas, atap, dek tol, badan rel, atau tanah
        const Dr = Tempat.modul.drone,
          Bg = Tempat.modul.bangunan,
          atap = Bg && Bg.halangan,
          permukaan = (x, z, y) => {
            let t = tinggi(x, z);
            const dx = x - alas.x,
              dz = z - alas.z,
              d = dx * dx + dz * dz;
            if (d < 0.164) t += d > 0.148 ? 0.019 : 0.011;
            const w = window.Rel && Rel.permukaan ? Rel.permukaan(x, z, V2 ? y : undefined) : -1e9;
            if (w > t && !(V2 && w > y + 0.3)) t = w;
            if (atap) {
              const h = atap(x, z, y);
              if (h > t && h <= y + 0.3) t = h;
            }
            return t;
          };
        if (Dr) {
          Dr.bayangan(permukaan, 0.62);
          if (C && Dr.ikat) Dr.ikat(C);
        }
      }

      // ---------- sasaran foto ----------
      const cari = j => paket.bangunan.find(b => b.jenis === j),
        silo = [62, -34],
        desa = cari('gugusRumah'),
        gubuk = paket.bangunan.filter(b => b.jenis === 'gubuk'),
        tol = (paket.jalur.find(j => j.jenis === 'tol') || { titik: [] }).titik.filter(
          p => p[2] > -170 && p[2] < 230,
        ),
        garis = (x, z, y, t, r) => [
          [x, y + t * 0.15, z],
          [x, y + t * 0.5, z],
          [x, y + t * 0.95, z],
          [x - r, y + t * 0.6, z],
          [x + r, y + t * 0.6, z],
          [x, y + t * 0.6, z - r],
          [x, y + t * 0.6, z + r],
        ];
      const kereta = () => {
        const k = jadwal && jadwal.kini;
        if (!k || !jalur) return null;
        const L = jalur.panjang,
          P = [];
        for (let i = 0; i < 9; i++) {
          const q = k.q - i * 11;
          if (q < k.q - k.t.panjang || q < 0 || q > L) break;
          const p = jalur.letak(k.arah > 0 ? q : L - q);
          if (Math.abs(p[0]) < SP && Math.abs(p[2]) < SP) P.push([p[0], p[1] + 2, p[2]]);
        }
        return P.length > 1 ? P : null;
      };
      const dekat = L =>
        L.reduce((a, b) =>
          Math.hypot(b.x - D.p.x, b.z - D.p.z) < Math.hypot(a.x - D.p.x, a.z - D.p.z) ? b : a,
        );
      // yang bendanya tidak ada di paket dilewati, supaya menu tetap jadi
      const ADA = {
          silo: !V2,
          gubuk: gubuk.length > 0,
          jembatan: tol.length > 1,
          desa: !!desa,
          kereta: !V2 || !!jalur,
          keretaAtas: !V2 || !!jalur,
        },
        LAMA = () =>
          [
            // perlu = bagian titik yang harus terlihat, besar = [paling kecil, paling besar] ukuran sasaran terhadap tinggi gambar, longgar = jarak dari titik yang tidak dihitung sebagai penghalang
            {
              id: 'silo',
              nama: 'Silo pabrik',
              petunjuk: 'Ambil silo semen utuh dari samping.',
              titik: () => garis(silo[0], silo[1], tinggi(silo[0], silo[1]), 26, 7),
              perlu: 0.7,
              besar: [0.22, 0.95],
              longgar: 9,
            },
            {
              id: 'kereta',
              nama: 'Kereta lewat',
              petunjuk: 'Tunggu kereta, lalu ambil dari samping rel.',
              titik: kereta,
              perlu: 0.4,
              besar: [0.22, 3],
              longgar: 4,
              bergerak: true,
            },
            {
              id: 'gubuk',
              nama: 'Gubuk sawah',
              petunjuk: 'Terbang rendah dan dekati gubuknya.',
              titik: () => {
                const b = dekat(gubuk);
                return garis(b.x, b.z, tinggi(b.x, b.z), b.tinggi, 1.2);
              },
              perlu: 0.6,
              besar: [0.13, 0.95],
              longgar: 3.5,
            },
            {
              id: 'jembatan',
              nama: 'Jembatan tol',
              petunjuk: 'Bentangkan jembatannya memanjang di gambar.',
              titik: () => tol.map(p => [p[0], p[1] + 1, p[2]]),
              perlu: 0.4,
              besar: [0.7, 9],
              longgar: 16,
            },
            {
              id: 'desa',
              nama: 'Kampung dari udara',
              petunjuk: 'Naik di atas 30 m, arahkan ke atap rumah.',
              titik: () => {
                const P = [];
                for (let i = -1; i <= 1; i++)
                  for (let k = -1; k <= 1; k++)
                    P.push([
                      desa.x + i * desa.lebar * 0.28,
                      tinggi(desa.x + i * desa.lebar * 0.28, desa.z + k * desa.panjang * 0.28) + 9,
                      desa.z + k * desa.panjang * 0.28,
                    ]);
                return P;
              },
              perlu: 0.55,
              besar: [0.45, 3.5],
              longgar: 14,
              syarat: () => K.keadaan.tinggi < 28 && 'Naik dulu sampai di atas 30 m',
            },
            {
              id: 'sawah',
              nama: 'Sawah lurus ke bawah',
              petunjuk: 'Kamera tegak lurus ke bawah, di atas 20 m.',
              titik: () => [[D.p.x, tinggi(D.p.x, D.p.z) + 0.5, D.p.z]],
              perlu: 1,
              besar: [0, 9],
              longgar: 4,
              tanpaUkur: true,
              syarat: () =>
                D.gimbal > -1.45
                  ? 'Turunkan kamera sampai lurus ke bawah'
                  : K.keadaan.tinggi < 20
                    ? 'Naik dulu sampai di atas 20 m'
                    : kelas && kelas(D.p.x, D.p.z) !== 1 && 'Geser sampai tepat di atas sawah',
            },
            {
              id: 'pilot',
              nama: 'Pilotnya',
              petunjuk: 'Balikkan drone dan ambil gambar orang yang memegang remote.',
              titik: () => [
                [kaki[0], kaki[1] + 0.3, kaki[2]],
                [kaki[0], kaki[1] + 1, kaki[2]],
                [kaki[0], kaki[1] + 1.65, kaki[2]],
              ],
              perlu: 0.6,
              besar: [0.1, 0.95],
              longgar: 1,
            },
            {
              id: 'keretaAtas',
              nama: 'Kereta dari atas',
              petunjuk: 'Ikuti kereta dengan kamera menunduk di atas 60 derajat.',
              titik: kereta,
              perlu: 0.4,
              besar: [0.3, 9],
              longgar: 4,
              bergerak: true,
              syarat: () => D.gimbal > -1.03 && 'Tundukkan kamera lebih dalam',
            },
          ].filter(s => ADA[s.id] !== false);
      // tugas dari paket: {id, judul, cek, titik, jarak: [dekat, jauh], petunjuk?, detik?}. cek: foto, gerbang, mendarat, ikutKereta, lewatBawah. titik boleh satu [x,y,z] atau beberapa
      const PETUNJUK = {
        gerbang: () => 'Pilih Lewati gerbang, lalu selesaikan satu putaran.',
        mendarat: () => 'Mendarat di tempat bertanda.',
        ikutKereta: (a, b, t) => `Ikuti kereta dari dekat, paling jauh ${b} m, selama ${t} detik.`,
        lewatBawah: () => 'Terbang lewat di bawah jembatannya.',
        foto: (a, b) => `Ambil dari jarak ${a} sampai ${b} m.`,
      };
      const dariPaket = q => {
        const P = !q.titik ? null : Array.isArray(q.titik[0]) ? q.titik : [q.titik],
          cek = PETUNJUK[q.cek] ? q.cek : 'foto',
          [a, b] = q.jarak ||
            { foto: [15, 120], mendarat: [0, 4], ikutKereta: [0, 60], lewatBawah: [0, 25] }[cek] || [0, 0],
          detik = q.detik || 8,
          s = {
            id: q.id,
            nama: q.judul,
            cek,
            a,
            b,
            detik,
            petunjuk: q.petunjuk || PETUNJUK[cek](a, b, detik),
            titik: cek === 'ikutKereta' ? kereta : () => P,
            tetap: P,
            longgar: q.longgar ?? 10,
            perlu: q.perlu ?? 0.6,
            besar: [0, 99],
            tanpaUkur: true,
            bergerak: cek === 'ikutKereta',
          };
        if (cek === 'foto') {
          if (!P) return null;
          const jr = () => {
            let m = 1e9;
            for (const p of P) m = Math.min(m, Math.hypot(p[0] - D.p.x, p[1] - D.p.y, p[2] - D.p.z));
            return m;
          };
          s.syarat = () => {
            const d = jr();
            return d > b ? 'Masih terlalu jauh' : d < a && 'Terlalu dekat';
          };
          s.penuh = () => jr() < (a + b) / 2;
        } else s.syarat = () => s.petunjuk.replace(/\.$/, '');
        return ((cek === 'mendarat' || cek === 'lewatBawah') && !P) || (cek === 'ikutKereta' && !jalur)
          ? null
          : s;
      };
      const S = (M.daftar =
          V2 && paket.misi && paket.misi.length ? paket.misi.map(dariPaket).filter(Boolean) : LAMA()),
        AKSI = S.filter(s => s.cek && s.cek !== 'foto');
      function lihat(x, y, z, h) {
        const Sy = Math.sin(D.yaw),
          C = Math.cos(D.yaw),
          ct = Math.cos(D.gimbal),
          st = Math.sin(D.gimbal),
          a = x - D.p.x - Sy * 0.09,
          b = y - D.p.y,
          c = z - D.p.z + C * 0.09,
          d = a * Sy * ct + b * st - c * C * ct,
          f = 1 / Math.tan(FOV / 2);
        h[2] = d;
        if (d < 0.3) {
          h[0] = h[1] = 9;
          return h;
        }
        h[0] = ((a * C + c * Sy) * f) / d;
        h[1] = ((-a * Sy * st + b * ct + c * C * st) * f) / d;
        return h;
      } // x dan y dalam setengah tinggi gambar
      function terhalang(x, y, z, longgar) {
        const a = x - D.p.x,
          b = y - D.p.y,
          c = z - D.p.z,
          L = Math.hypot(a, b, c),
          n = Math.min(400, Math.ceil((L - longgar) / 1.2));
        for (let i = 1; i < n; i++) {
          const t = (i * 1.2) / L,
            X = D.p.x + a * t,
            Y = D.p.y + b * t,
            Z = D.p.z + c * t;
          if (Y < tinggi(X, Z) || Y < penghalang(X, Z, Y)) return true;
        }
        return false;
      }
      // tugas yang bukan foto: diperiksa tiap bingkai, selesai sekali = tiga bintang
      const beres = s => {
        if (ingat.bintang[s.id] === 3) return;
        ingat.bintang[s.id] = 3;
        simpan();
        pesan(s.nama + ': selesai.', 5);
        pilih();
      };
      const cekAksi = dt => {
        for (const s of AKSI) {
          if (ingat.bintang[s.id] === 3 || s.cek === 'gerbang') continue;
          const p = s.tetap && s.tetap[0],
            d = p ? Math.hypot(p[0] - D.p.x, p[2] - D.p.z) : 0;
          if (s.cek === 'mendarat') {
            if (K.keadaan.darat && !K.keadaan.celaka && M.pernah && d < s.b && Math.abs(D.p.y - p[1]) < 2.5)
              beres(s);
          } else if (s.cek === 'lewatBawah') {
            const x = D.p.x,
              y = D.p.y,
              z = D.p.z,
              bawah =
                d < s.b && y < p[1] && penghalang(x, z, 1e9) > y + 0.3 && !(penghalang(x, z, y + 0.06) > y);
            if (bawah && !s.masuk) s.masuk = [x, z];
            else if (!bawah && s.masuk) {
              const [a, b] = s.masuk;
              s.masuk = null;
              if (y < p[1] && Math.hypot(x - a, z - b) > 2.5) beres(s);
            }
          } // masuk dari satu sisi dan keluar di sisi lain
          else if (s.cek === 'ikutKereta') {
            const P = kereta();
            let m = 1e9;
            for (const q of P || []) m = Math.min(m, Math.hypot(q[0] - D.p.x, q[1] - D.p.y, q[2] - D.p.z));
            if (m < s.b && !K.keadaan.darat) {
              if ((s.lama = (s.lama || 0) + dt) >= s.detik) beres(s);
            } else s.lama = 0;
          }
        }
      };
      const h = [0, 0, 0];
      M.nilai = s => {
        if (s.cek && s.cek !== 'foto') return { kurang: s.syarat() };
        const P = s.titik();
        if (!P) return { kurang: 'Keretanya belum lewat' };
        const k = s.syarat && s.syarat();
        if (k) return { kurang: k };
        const W = Math.min(16 / 9, engine.getAspectRatio(cam)),
          T = (W * 9) / 16;
        let masuk = 0,
          bebas = 0,
          x0 = 9,
          x1 = -9,
          y0 = 9,
          y1 = -9;
        for (const p of P) {
          lihat(p[0], p[1], p[2], h);
          if (Math.abs(h[0]) > W * 0.97 || Math.abs(h[1]) > T * 0.97) continue;
          masuk++;
          if (terhalang(p[0], p[1], p[2], s.longgar)) continue;
          bebas++;
          x0 = Math.min(x0, h[0]);
          x1 = Math.max(x1, h[0]);
          y0 = Math.min(y0, h[1]);
          y1 = Math.max(y1, h[1]);
        }
        const u = Math.hypot(x1 - x0, y1 - y0) / 2 / T;
        if (masuk < P.length * s.perlu) return { kurang: 'Sasarannya belum masuk gambar' };
        if (bebas < P.length * s.perlu) return { kurang: 'Sasarannya terhalang' };
        if (!s.tanpaUkur && u < s.besar[0]) return { kurang: 'Masih terlalu jauh' };
        if (u > s.besar[1]) return { kurang: 'Terlalu dekat' };
        const cx = Math.abs((x0 + x1) / 2),
          cy = Math.abs((y0 + y1) / 2),
          rapi = (cx < 0.22 * T || Math.abs(cx - W / 3) < 0.16 * T) && cy < 0.45 * T,
          penuh = s.penuh ? s.penuh() : s.tanpaUkur ? K.keadaan.tinggi > 28 : u > s.besar[0] * 1.6,
          tenang = K.keadaan.kecepatan < 2.5 || s.bergerak;
        return { bintang: 1 + (rapi ? 1 : 0) + (penuh && tenang ? 1 : 0) };
      };

      // ---------- layar ----------
      const gaya = document.createElement('style');
      gaya.textContent = `
#pesan{position:absolute;left:50%;top:54px;transform:translateX(-50%);max-width:min(430px,56vw);padding:8px 14px;border-radius:8px;background:#191a18c8;color:#fff;font-size:14px;line-height:1.35;text-align:center;transition:opacity .25s}#pesan.off{opacity:0}
#aksi{position:absolute;right:16px;top:54px;display:flex;gap:10px;align-items:flex-start}#aksi .t{display:flex;flex-direction:column;gap:8px;align-items:flex-end}#ui #aksi button:not(#rana){height:36px;padding:0 13px;border-radius:8px;background:#191a18b8;color:#fff;font-weight:600;font-size:14px;white-space:nowrap}.putus #aksi{opacity:.4}.tanpa-aksi #aksi{display:none!important}
#rana{width:58px;height:58px;border-radius:50%;border:3px solid #fff;background:radial-gradient(circle,#fff 0 20px,#0000 21px);filter:drop-shadow(0 1px 2px #0008)}#rana:active{transform:scale(.93)}
#roda{position:relative;width:44px;height:146px;border-radius:22px;background:#191a1880;border:1.5px solid #ffffff90;touch-action:none;pointer-events:auto;cursor:ns-resize}#roda i{position:absolute;left:5px;right:5px;top:50%;height:32px;margin-top:-16px;border-radius:16px;background:#fff;color:#191a18;font:600 12px/32px Inter,sans-serif;text-align:center}
#jepret{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:4}#hasil{position:absolute;left:16px;top:54px;width:220px;padding:6px 6px 8px;border-radius:4px;background:#fcfcfa;color:#191a18;font-size:13px;box-shadow:0 3px 14px #0006}#hasil img{display:block;width:100%;margin-bottom:6px}
.bin{color:#c98a00;letter-spacing:1px}#menu .pil{display:grid;gap:0;margin:0 0 12px}#menu .pil button{display:flex;justify-content:space-between;align-items:baseline;gap:12px;width:100%;text-align:left;padding:clamp(6px,1.5vh,12px) 0;border-top:1px solid var(--line);font-size:17px;color:var(--mute)}#menu .pil span{font:400 14px Inter;white-space:nowrap}#menu .pil button[aria-pressed=true]{color:var(--ink);border-top:3px solid var(--gate)}
#menu .daf{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;margin:0 0 12px;padding:0;list-style:none;font-size:14px}#menu .daf li{display:flex;justify-content:space-between;gap:8px}#menu .daf a{color:inherit}#menu .lanjut{height:46px;border:1.5px solid var(--ink);border-radius:10px;font-size:16px;margin-bottom:8px;flex:none}.tempat #menu .map{display:none}#menu .suasana{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;margin:0 0 12px;font-size:14px}#menu .pilih{display:flex;flex:1 1 220px;border:1px solid var(--line);border-radius:10px;padding:3px;gap:3px}#menu .pilih button{flex:1;display:flex;align-items:center;justify-content:center;gap:7px;height:34px;padding:0 8px;border-radius:7px;font:500 14px Inter,system-ui,sans-serif;color:var(--mute);white-space:nowrap}#menu .pilih button[aria-pressed=true]{background:var(--ink);color:#f4f4f0}#menu .pilih button:disabled{cursor:progress}#menu .cw{flex:none;width:14px;height:14px;border-radius:50%;box-shadow:0 0 0 1px #0002}#menu .cw.siang{background:linear-gradient(#4c94d8 55%,#7da646 55%)}#menu .cw.sore{background:linear-gradient(#f3a54a 55%,#8a5a2c 55%)}#menu .cw.asli{background:linear-gradient(#cfd6da 55%,#93a08a 55%)}#menu .tmpt button{flex:1 1 auto}#menu .ket{margin:-6px 0 12px;font-size:13px;color:var(--mute)}.tempat #menu .p{overflow-y:auto}
.touch #hasil{top:auto;bottom:18px;left:160px;width:150px}.touch.tempat #aksi{top:48px;right:12px}.touch #mini{pointer-events:none}@media(max-height:480px){#roda{height:126px}}@media(max-width:700px){.touch #hasil{left:12px;bottom:210px}#pesan{top:212px;width:max-content;max-width:80vw}.tempat #menu .p{top:22%}}@media(max-height:480px){#menu .suasana{margin-bottom:8px}#menu .pilih button{height:30px}#menu .p>*{flex-shrink:0}}#menu .p>*{flex-shrink:0}#menu .p{overflow-y:auto}#menu:not([hidden])~.st{display:none}#menu .p{--sisa:calc(12px - clamp(18px,4vh,40px))}#menu .go,#menu .lanjut{position:sticky;z-index:1;bottom:var(--sisa);box-shadow:0 0 0 7px #fcfcfa,0 13px 0 0 #fcfcfa}#menu .lanjut{background:var(--ink);color:#f4f4f0;bottom:calc(60px + var(--sisa))}#menu .lanjut:not([hidden])+.go{background:#fcfcfa;color:inherit;border:1.5px solid var(--ink)}@media(max-height:480px){#menu .go,#menu .lanjut{height:38px;order:4}#menu .lanjut{bottom:calc(46px + var(--sisa))}#menu .daf{order:1}#menu .ctl{order:2}#menu .mutu{order:3}#menu .pil{margin-bottom:8px}#menu .ket{margin-bottom:6px}}`;
      document.head.append(gaya);
      const buat = (t, a = {}, ...isi) => {
          const e = document.createElement(t);
          for (const k in a) k in e && k !== 'style' ? (e[k] = a[k]) : e.setAttribute(k, a[k]);
          e.append(...isi);
          return e;
        },
        bin = n => '★'.repeat(n) + '☆'.repeat(3 - n);
      const pesanE = buat('div', { id: 'pesan', className: 'off', role: 'status' }),
        landasT = buat('button', { id: 'landas', type: 'button', title: 'T' }),
        pulangT = buat('button', { type: 'button', title: 'H', textContent: 'Pulang' }),
        rana = buat('button', { id: 'rana', type: 'button', title: 'Ambil foto (F)' }),
        rodaI = buat('i'),
        roda = buat('div', { id: 'roda', title: 'Arah kamera (Q E)' }, rodaI),
        gelap = buat('div', { id: 'jepret' }),
        hasil = buat('div', { id: 'hasil', hidden: true });
      rana.setAttribute('aria-label', 'Ambil foto');
      roda.setAttribute('aria-label', 'Arah kamera');
      $('h2').append(
        pesanE,
        buat('div', { id: 'aksi' }, buat('div', { className: 't' }, rana, landasT, pulangT), roda),
        hasil,
      );
      document.body.append(gelap);
      let habis = 0;
      const pesan = (M.pesan = (t, detik = 4) => {
        pesanE.textContent = t;
        pesanE.classList.remove('off');
        habis = performance.now() + detik * 1000;
      });
      const landas = () => {
          if (D.menu) return;
          if (M.baterai <= 0) return pesan('Baterai habis. Tekan R untuk mulai lagi dengan baterai penuh.');
          const r = K.landas();
          pesan(
            r === 'putus'
              ? 'Sinyal hilang, drone belum bisa diperintah.'
              : r === 'patah'
                ? 'Drone tidak bisa terbang lagi. Pilih Coba lagi.'
                : r === 'naik'
                  ? 'Lepas landas'
                  : r === 'batal'
                    ? 'Dibatalkan'
                    : 'Mendarat di sini',
            2,
          );
        },
        pulang = () => {
          if (!D.menu && K.keadaan.putus) pesan('Sinyal hilang, drone belum bisa diperintah.');
          else if (!D.menu) K.pulang();
        };
      landasT.onclick = landas;
      pulangT.onclick = pulang;
      rana.onclick = () => ambil();
      M.landas = landas;
      {
        const mv = e => {
            const r = roda.getBoundingClientRect(),
              v = Math.max(-1, Math.min(1, (r.top + r.height / 2 - e.clientY) / (r.height / 2 - 16)));
            K.roda(v * Math.abs(v));
            rodaI.style.transform = `translateY(${-v * (r.height / 2 - 20)}px)`;
          },
          end = () => {
            K.roda(0);
            rodaI.style.transform = '';
          };
        roda.onpointerdown = e => {
          roda.setPointerCapture(e.pointerId);
          mv(e);
        };
        roda.onpointermove = e => {
          if (roda.hasPointerCapture(e.pointerId)) mv(e);
        };
        roda.onpointerup = roda.onpointercancel = roda.onlostpointercapture = end;
      }
      let gulir = 0;
      addEventListener(
        'wheel',
        e => {
          if (D.menu || e.ctrlKey) return;
          K.roda(-Math.sign(e.deltaY) * 0.8);
          clearTimeout(gulir);
          gulir = setTimeout(() => K.roda(0), 130);
        },
        { passive: true },
      );
      addEventListener('keydown', e => {
        if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.code === 'Escape' && M.jalan) act('menu');
        if (D.menu) return;
        if (e.code === 'KeyF') ambil();
        if (e.code === 'KeyT') landas();
      });

      // menu
      const MODE = {
          bebas: ['Terbang bebas', () => ''],
          foto: [
            AKSI.length ? 'Kerjakan tugas' : 'Ambil gambar',
            () =>
              S.filter(s => ingat.bintang[s.id]).length +
              ' dari ' +
              S.length +
              (AKSI.length ? ' tugas' : ' foto'),
          ],
          gerbang: [
            'Lewati gerbang',
            () => (ingat.terbaik ? 'terbaik ' + waktu(ingat.terbaik) : '10 gerbang'),
          ],
          tonton: ['Tonton saja', () => 'terbang sendiri'],
        },
        waktu = t => ((t / 60) | 0) + '.' + String((t % 60) | 0).padStart(2, '0');
      const pil = buat('div', { className: 'pil', role: 'group' }),
        tb = Object.keys(MODE).map(n => {
          const b = buat('button', { type: 'button' }, MODE[n][0] + ' ', buat('span'));
          b.onclick = () => {
            M.mode = ingat.mode = n;
            simpan();
            susun();
          };
          b.dataset.n = n;
          pil.append(b);
          return b;
        }),
        daf = buat('ul', { className: 'daf' }),
        lanjut = buat('button', {
          type: 'button',
          className: 'lanjut',
          textContent: 'Lanjutkan',
          hidden: true,
        });
      const menu = $('menu'),
        P0 = menu.querySelector('.p'),
        go = menu.querySelector('.go');
      menu.querySelector('h1').after(pil, daf);
      go.before(lanjut);
      lanjut.onclick = () => {
        if (D.menu) act('menu');
      };
      // suasana: siang, sore, berkabut. Mengganti = memuat ulang halaman (bayangan dipanggang ulang), jadi penerbangan mulai lagi dari landasan
      const Sn = window.Suasana,
        suasanaE = buat('div', { className: 'suasana', role: 'group' }),
        ketS = buat('p', {
          className: 'ket',
          hidden: true,
          textContent: 'Mengganti suasana memulai lagi dari landasan.',
        }),
        ts = [];
      suasanaE.setAttribute('aria-label', 'Suasana');
      if (Sn && Sn.daftar) {
        suasanaE.append(buat('span', {}, 'Suasana'));
        const kotak = buat('div', { className: 'pilih' });
        suasanaE.append(kotak);
        for (const { nama, judul } of Sn.daftar) {
          const b = buat(
            'button',
            { type: 'button', title: judul },
            buat('i', { className: 'cw ' + nama }),
            judul.split(/[ ,]/)[0],
          );
          b.setAttribute('aria-pressed', nama === Sn.nama);
          b.onclick = () => {
            if (nama === Sn.nama) return;
            for (const e of ts) {
              e.disabled = true;
              e.setAttribute('aria-pressed', e === b);
            }
            b.lastChild.data = 'Memuat';
            setTimeout(() => Sn.ganti(nama), 60);
          };
          ts.push(b);
          kotak.append(b);
        }
        daf.after(suasanaE, ketS);
      }
      // tempat: baris yang sama di bawah suasana, muncul kalau ada lebih dari satu. Mengganti = memuat ulang
      const Lk = window.Lokasi;
      if (Lk && Lk.daftar.length > 1) {
        const baris = buat('div', { className: 'suasana', role: 'group' }, buat('span', {}, 'Tempat')),
          kotak = buat('div', { className: 'pilih tmpt', style: 'flex-wrap:wrap' }),
          tl = [];
        baris.setAttribute('aria-label', 'Tempat');
        baris.append(kotak);
        for (const { nama, judul, ket } of Lk.daftar) {
          const b = buat('button', { type: 'button', title: ket }, judul);
          b.setAttribute('aria-pressed', nama === Lk.nama);
          b.onclick = () => {
            if (nama === Lk.nama) return;
            for (const e of tl) {
              e.disabled = true;
              e.setAttribute('aria-pressed', e === b);
            }
            b.textContent = 'Memuat';
            setTimeout(() => Lk.ganti(nama), 60);
          };
          tl.push(b);
          kotak.append(b);
        }
        if (ts.length) suasanaE.after(baris);
        else daf.after(baris);
        ketS.textContent = 'Mengganti suasana atau tempat memulai lagi dari landasan.';
      }
      // tabrakan: nyata = baling-baling bisa patah dan drone jatuh; aman = memantul, untuk belajar. Langsung berlaku
      if (World.benturan) {
        const baris = buat('div', { className: 'suasana', role: 'group' }, buat('span', {}, 'Tabrakan')),
          kotak = buat('div', { className: 'pilih' }),
          tn = {},
          tandai = () => {
            const v = World.benturan();
            for (const n in tn)
              tn[n].setAttribute('aria-pressed', String(n === (v === 'aman' ? 'aman' : 'nyata')));
          };
        baris.setAttribute('aria-label', 'Tabrakan');
        baris.append(kotak);
        for (const [n, t, ket] of [
          ['nyata', 'Bisa jatuh', 'Baling-baling bisa patah dan drone bisa jatuh'],
          ['aman', 'Memantul saja', 'Drone memantul dan tidak rusak'],
        ]) {
          const b = (tn[n] = buat('button', { type: 'button', title: ket }, t));
          b.onclick = () => {
            World.benturan(n);
            tandai();
          };
          kotak.append(b);
        }
        tandai();
        ketS.after(baris);
      }
      // kontrol di layar (joystick, tombol aksi, roda gimbal): aturan ada di main.js
      if (World.kontrolLayar) {
        const baris = buat(
            'div',
            { className: 'suasana', role: 'group' },
            buat('span', {}, 'Kontrol di layar'),
          ),
          kotak = buat('div', { className: 'pilih' }),
          tn = {},
          tandai = () => {
            const v = World.kontrolLayar();
            for (const n in tn) tn[n].setAttribute('aria-pressed', String(n === v));
          };
        baris.setAttribute('aria-label', 'Kontrol di layar');
        baris.append(kotak);
        for (const [n, t, ket] of [
          ['otomatis', 'Otomatis', 'Hilang sendiri kalau controller tersambung'],
          ['tampil', 'Tampil', 'Joystick dan tombol selalu ada'],
          ['sembunyi', 'Sembunyi', 'Joystick dan tombol tidak pernah muncul'],
        ]) {
          const b = (tn[n] = buat('button', { type: 'button', title: ket }, t));
          b.onclick = () => {
            World.kontrolLayar(n);
            tandai();
          };
          kotak.append(b);
        }
        tandai();
        if (matchMedia('(pointer:coarse)').matches) daf.after(baris);
        else ketS.after(baris);
      } // di HP paling atas
      if (window.Info) {
        Info.pasang(() => D.menu);
        const baris = buat('div', { className: 'suasana', role: 'group' }, buat('span', {}, 'Info performa')),
          kotak = buat('div', { className: 'pilih' }),
          tn = [
            ['Sembunyi', false],
            ['Tampil', true],
          ].map(([t, v]) => {
            const b = buat(
              'button',
              { type: 'button', title: 'FPS, prosesor, dan internet yang terpakai' },
              t,
            );
            b.v = v;
            b.onclick = () => {
              Info.tampil = v;
              tandai();
            };
            return b;
          }),
          tandai = () => {
            for (const b of tn) b.setAttribute('aria-pressed', String(b.v === Info.tampil));
          };
        baris.setAttribute('aria-label', 'Info performa');
        kotak.append(...tn);
        baris.append(kotak);
        tandai();
        ketS.after(baris);
      }
      World.kabar = t => {
        if (!D.menu) pesan(t, 7);
      };
      World.kabarPengendali = t => {
        if (!D.menu)
          pesan(
            World.kontrolLayar() === 'otomatis'
              ? t + '. Kontrol di layar disembunyikan, bisa diatur di Menu.'
              : t,
            5,
          );
      };
      M.pilihMode = n => {
        M.mode = ingat.mode = n;
        simpan();
        M.sasaran = null;
        terap();
        pilih();
        susun();
      };
      M.jumlahFoto = () => ({
        ada: S.filter(s => ingat.bintang[s.id]).length,
        semua: S.length,
        tugas: AKSI.length > 0,
        terbaik: ingat.terbaik ? waktu(ingat.terbaik) : '',
      });
      function susun() {
        ketS.hidden = !M.jalan;
        for (const b of tb) {
          b.setAttribute('aria-pressed', b.dataset.n === M.mode);
          b.lastChild.textContent = MODE[b.dataset.n][1]();
        }
        daf.hidden = M.mode !== 'foto';
        daf.replaceChildren(
          ...S.map(s => {
            const f = M.foto[s.id],
              n = f ? buat('a', { href: f, download: s.id + '.jpg', title: 'Simpan foto' }, s.nama) : s.nama;
            return buat(
              'li',
              { title: s.petunjuk },
              n,
              buat('span', { className: 'bin' }, bin(ingat.bintang[s.id] || 0)),
            );
          }),
        );
        lanjut.hidden = !M.jalan;
        go.textContent = M.jalan ? 'Ke landasan' : 'Terbang';
        terap();
      }
      function terap() {
        const g = M.mode === 'gerbang';
        for (const c of COURSE) if (c.m) c.m.setEnabled(g);
      }

      // ---------- memotret ----------
      let minta = false,
        simpanLihat = null;
      function ambil() {
        if (M.tembak) {
          if (!D.menu) {
            if (Pm && Pm.foto) Pm.foto();
            M.tembak();
          }
          return;
        }
        if (D.menu || minta || simpanLihat) return;
        if (K.keadaan.putus) return pesan('Sinyal hilang, belum bisa ambil foto.');
        if (!K.keadaan.motor) return pesan('Terbang dulu. Tekan T atau tombol Lepas landas.');
        if (Pm && Pm.foto) Pm.foto();
        minta = true;
        gelap.style.transition = 'none';
        gelap.style.opacity = 1;
        M.bunyi && M.bunyi();
      }
      M.ambil = ambil;
      M.sebelum = () => {
        if (!minta) return;
        minta = false;
        simpanLihat = [D.fpv, D.pemain];
        D.fpv = true;
        D.pemain = false;
      }; // satu bingkai digambar dari kamera drone, tertutup rana hitam
      M.sesudah = () => {
        if (!simpanLihat) return;
        const [f, p] = simpanLihat,
          c = $('c'),
          k = document.createElement('canvas'),
          w = Math.min(1600, c.width),
          b = Math.min(w, (c.height * 16) / 9);
        k.width = w;
        k.height = Math.round((w * 9) / 16);
        const L = Math.min(c.width, (c.height * 16) / 9),
          T = (L * 9) / 16;
        k.getContext('2d').drawImage(c, (c.width - L) / 2, (c.height - T) / 2, L, T, 0, 0, k.width, k.height);
        D.fpv = f;
        D.pemain = p;
        simpanLihat = null;
        requestAnimationFrame(() => {
          gelap.style.transition = 'opacity .16s';
          gelap.style.opacity = 0;
        });
        let url = '';
        try {
          url = k.toDataURL('image/jpeg', 0.9);
        } catch (e) {
          catat('foto', e);
          return;
        }
        M.akhir = url;
        let baru = null;
        for (const s of S) {
          const n = M.nilai(s);
          if (n.bintang) {
            const lama = ingat.bintang[s.id] || 0;
            if (n.bintang > lama || !M.foto[s.id]) M.foto[s.id] = url;
            if (!baru || (n.bintang > lama && !(baru.n > baru.lama))) baru = { s, n: n.bintang, lama };
            if (n.bintang > lama) ingat.bintang[s.id] = n.bintang;
          }
        }
        simpan();
        pilih();
        const kurang = !baru && M.mode === 'foto' && M.sasaran ? M.nilai(M.sasaran).kurang : '';
        hasil.replaceChildren(
          buat('img', { src: url, alt: 'Foto terakhir' }),
          buat(
            'div',
            {},
            baru ? baru.s.nama + ' ' : kurang ? kurang + '.' : 'Foto tersimpan di sini.',
            baru ? buat('span', { className: 'bin' }, bin(baru.n)) : '',
          ),
        );
        hasil.hidden = false;
        clearTimeout(M._h);
        M._h = setTimeout(() => {
          hasil.hidden = true;
        }, 4200);
        if (baru && baru.n > baru.lama && S.every(s => ingat.bintang[s.id]))
          pesan('Semua foto lengkap. Ulangi yang bintangnya belum tiga dari Menu.', 8);
      };
      function pilih() {
        const sisa = S.filter(s => !ingat.bintang[s.id]),
          a = sisa.find(s => !s.bergerak) || sisa[0] || S.find(s => ingat.bintang[s.id] < 3) || null,
          k = sisa.find(s => s.bergerak && s.titik());
        const n = k || a;
        if (n !== M.sasaran) {
          M.sasaran = n;
          if (n && M.jalan && M.mode === 'foto' && !K.keadaan.darat) pesan(n.petunjuk, 6);
        }
      }

      // ---------- jalannya permainan ----------
      const Q = { p: new B.Vector3(), jarak: 0 };
      World.tanda = () => {
        if (M.mode === 'gerbang') return undefined;
        if (M.mode !== 'foto' || !M.sasaran) return null;
        const P = M.sasaran.id === 'sawah' ? null : M.sasaran.titik();
        if (!P) return null;
        let y = -1e9;
        Q.p.setAll(0);
        for (const p of P) {
          Q.p.x += p[0] / P.length;
          Q.p.z += p[2] / P.length;
          y = Math.max(y, p[1]);
        }
        Q.p.y = y + 1;
        Q.jarak = Math.hypot(Q.p.x - D.p.x, Q.p.y - D.p.y, Q.p.z - D.p.z);
        return Q;
      };
      World.ulangi = () => {
        D.auto = M.mode === 'tonton';
        reset();
        World.dariTanah = !D.auto;
        M.baterai = 100;
        M.pernah = false;
        ingatkan = 0;
        M.jalan = true;
        terap();
        M.sasaran = null;
        pesanKereta = 0.6;
        pilih();
        if (!D.auto && World.adaPengendali?.()) pesan('Dorong stik kiri ke atas untuk lepas landas.', 7);
      };
      World.jarak = () => K.keadaan.jarak;
      World.keTanah = () => {
        D.p.x = alas.x;
        D.p.z = alas.z;
        D.yaw = alas.a;
        K.daratkan(D);
      };
      World.selesaiPutaran = t => {
        if (M.mode !== 'gerbang') return;
        for (const s of AKSI) if (s.cek === 'gerbang') beres(s);
        const r = !ingat.terbaik || t < ingat.terbaik;
        if (r) {
          ingat.terbaik = t;
          simpan();
        }
        pesan(
          'Satu putaran ' + waktu(t) + (r ? ', catatan terbaik.' : ', terbaik ' + waktu(ingat.terbaik) + '.'),
          7,
        );
      };
      // kereta pertama: kepalanya sampai di dekat alas sekitar 13 detik sesudah Terbang; kalau pemain lama di darat, diulang saat lepas landas.  getar: layar bergoyang halus (paling besar 3 titik) saat kereta lewat di dekat mata
      let pesanKereta = 0,
        gx = 0,
        kuatG = 0;
      const diam = matchMedia('(prefers-reduced-motion:reduce)');
      const panggilKereta = dt => {
        if (pesanKereta > 0 && jadwal && jadwal.segera && (pesanKereta -= dt) <= 0)
          if (!jadwal.segera(D.auto ? D.p.x : alas.x, D.auto ? D.p.z : alas.z, 12)) pesanKereta = 1;
      };
      const getar = dt => {
        const W = jadwal && jadwal.lewat;
        let k = 0;
        if (W && W[3] > 0) {
          const e = cam.position;
          for (let i = 0; i < 5; i++) {
            const a = i * 4,
              ux = W[a + 4] - W[a],
              uz = W[a + 6] - W[a + 2],
              t = Math.max(
                0,
                Math.min(1, ((e.x - W[a]) * ux + (e.z - W[a + 2]) * uz) / (ux * ux + uz * uz || 1)),
              ),
              d = Math.hypot(e.x - W[a] - ux * t, e.y - W[a + 1], e.z - W[a + 2] - uz * t);
            k = Math.max(k, 1 - (d - 4) / 24);
          }
          k = Math.max(0, Math.min(1, k)) ** 2 * Math.min(1, W[3] / 16);
        }
        kuatG += (k - kuatG) * Math.min(1, dt * 5);
        if (kuatG < 0.004 || diam.matches || D.menu) return;
        gx = (gx + dt) % 1000;
        const q = kuatG * 0.0024;
        cam.rotation.x +=
          q * (Math.sin(gx * 61) * 0.6 + Math.sin(gx * 37.3 + 1) * 0.5) * (0.6 + 0.4 * Math.sin(gx * 7.1));
        cam.rotation.y += q * 0.55 * Math.sin(gx * 43.7 + 2);
      };
      // radio: 0 baik, 1 lemah, 2 putus, 3 putus dan sudah pulang sendiri
      let radio = 0;
      const cekRadio = k => {
        const r = k.putus
          ? k.pulang
            ? 3
            : 2
          : k.mutu < 0.75 && !k.darat
            ? 1
            : k.mutu > 0.95 || k.darat
              ? 0
              : Math.min(1, radio);
        if (r === radio) return;
        const l = radio;
        radio = r;
        const layar = D.fpv && !D.pemain;
        if (r > 1 && layar) pesanE.classList.add('off');
        else if (r === 3) pesan('Sinyal hilang. Drone pulang sendiri (RTH).', 8);
        else if (r === 2) pesan('Sinyal hilang. Drone berhenti dan menunggu sinyal.', 5);
        else if (l > 1)
          pesan(
            k.pulang ? 'Sinyal kembali. Drone masih pulang, geser stik untuk ambil alih.' : 'Sinyal kembali.',
            6,
          );
        else if (r === 1 && l === 0) pesan('Sinyal lemah, sudah dekat batas peta.', 4);
      };
      let ingatkan = 0,
        lama = '',
        darat = false,
        keretaTadi = false,
        t0 = performance.now(),
        wj = 0;
      const bat = document.querySelector('#h2 .bat'),
        batT = bat.nextSibling,
        hit = document.querySelectorAll('#h2 .bar>b')[1],
        hitAsli = [...hit.childNodes],
        tulis = (e, t) => {
          if (e.textContent !== t) e.textContent = t;
        };
      M.perbarui = () => {
        const t = performance.now(),
          dt = Math.min(0.1, (t - t0) / 1000),
          k = K.keadaan;
        t0 = t;
        if (t > habis) pesanE.classList.add('off');
        if (D.menu) {
          if (lama !== 'menu') {
            lama = 'menu';
            susun();
          }
          return;
        }
        lama = '';
        M.cekSuara(dt);
        if (!D.auto) cekRadio(k);
        panggilKereta(dt);
        getar(dt);
        if (AKSI.length && M.jalan && !D.auto && M.mode === 'foto') cekAksi(dt);
        if (k.motor && !D.auto && M.jalan)
          M.baterai = Math.max(
            0,
            M.baterai -
              (100 / AWET) *
                dt *
                (k.darat
                  ? 0.25
                  : 0.92 + Math.min(1, k.kecepatan / 13) ** 2 * 0.55 + Math.max(0, k.naik) * 0.08),
          );
        const b = Math.ceil(M.baterai);
        if (b <= 20 && ingatkan < 1) {
          ingatkan = 1;
          pesan('Baterai 20%. Tekan Pulang.', 6);
        }
        if (b <= 10 && ingatkan < 2) {
          ingatkan = 2;
          pesan('Baterai 10%. Drone pulang sendiri.', 6);
          if (!k.pulang) K.pulang();
        }
        if (M.baterai <= 0 && !k.darat && k.tugas !== 'turun') {
          ingatkan = 3;
          K.landas(true);
        }
        if (k.darat !== darat) {
          darat = k.darat;
          if (!darat) {
            if (!M.pernah && !(jadwal && jadwal.kini) && jadwal && jadwal.tunggu > 12) pesanKereta = 0.1;
            M.pernah = true;
          }
          if (darat && M.jalan && M.pernah && !k.celaka) {
            const j = Math.hypot(D.p.x - alas.x, D.p.z - alas.z);
            pesan(
              j < 0.45
                ? 'Mendarat tepat di alas.'
                : j < 30
                  ? 'Mendarat, ' + j.toFixed(1).replace('.', ',') + ' m dari alas.'
                  : 'Mendarat.',
              4,
            );
          }
        }
        if (darat && M.mode === 'gerbang' && !D.gate) D.t = Math.min(D.t, 0.001);
        const kr = !!kereta();
        if (kr !== keretaTadi) {
          keretaTadi = kr;
          pilih();
          if (kr && M.mode === 'foto' && !darat && M.sasaran && !M.sasaran.bergerak)
            pesan('Kereta lewat.', 3);
        }
        if (t - wj > 250) {
          wj = t;
          tulis(landasT, darat && !k.tugas ? 'Lepas landas' : k.tugas ? 'Batal' : 'Mendarat');
          landasT.classList.toggle('siap', darat && !k.tugas && !k.mogok);
          landasT.hidden = !!k.mogok || (!darat && !k.tugas && k.tinggi > 6);
          pulangT.hidden = darat || !!k.mogok || (!k.pulang && k.jarak < 30 && b > 20);
          tulis(pulangT, k.pulang ? 'Batal pulang' : 'Pulang');
          tulis(rodaI, Math.round(k.gimbal) + '°');
          tulis(batT, b + '%');
          bat.firstChild.style.width = b + '%';
          bat.firstChild.style.background = b <= 20 ? '#ff6a4d' : '#fff';
          if (M.mode === 'gerbang') {
            if (hit.firstChild !== hitAsli[0]) hit.replaceChildren(...hitAsli);
          } else
            tulis(
              hit,
              M.mode === 'foto'
                ? (AKSI.length ? 'Tugas ' : 'Foto ') +
                    S.filter(s => ingat.bintang[s.id]).length +
                    '/' +
                    S.length
                : '',
            );
        }
      };
      const layarPenuh = () => {
        if (!matchMedia('(pointer:coarse)').matches || document.fullscreenElement) return;
        const r = document.documentElement;
        Promise.resolve(r.requestFullscreen && r.requestFullscreen())
          .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
          .catch(() => {});
      };
      go.addEventListener('click', layarPenuh);
      // selesai memuat langsung siap terbang dari alas, tanpa menu. Layar penuh butuh sentuhan, jadi diminta di sentuhan pertama
      // yang hanya memegang gamepad atau remote belum menyentuh halaman, dan peramban menahan suara sampai ada sentuhan: beri tahu sekali
      let bisuT = 0;
      M.cekSuara = dt => {
        if (bisuT < 0) return;
        const S = o.suara?.();
        if (!S || S.bisu || (S.ctx && S.ctx.state === 'running')) {
          bisuT = S && !S.bisu ? -1 : 0;
          return;
        }
        if (K.keadaan.motor && !D.auto && (bisuT += dt) > 9) {
          bisuT = -1;
          pesan('Klik atau ketuk layar sekali untuk menyalakan suara.', 6);
        }
      };
      M.mulaiLangsung = () => {
        if (M.mode === 'tonton' || M.mode === 'gerbang') M.mode = 'bebas';
        terap();
        act('fly');
        addEventListener(
          'pointerup',
          e => {
            if (e.pointerType === 'touch') layarPenuh();
          },
          { once: true },
        );
        if (navigator.userActivation && navigator.userActivation.hasBeenActive) o.suara?.()?.nyalakan();
      };
      {
        const t = o.tanaman;
        if (t && t.lapang) t.lapang(alas.x, alas.z, 1.5);
      }
      terap();
      susun();
      pilih();
      return M;
    },
  };
})();
