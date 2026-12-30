// Rupa jatuh: serpihan bilah, debu, cipratan, pandangan kamera drone yang terguling, pesan, dan getaran gamepad. Satu nama global: window.Rusak
// R = Rusak.pasang(scene, {drone, tinggi(x,z,y), aksi('sini'|'awal'), suara(): Suara|null, wadah, aspek()}) -> {
//   kejadian(e, D)            satu benturan {bagian:'baling kanan depan'|..|'badan'|'kaki', benda, keras 0..1, titik, laju?} (diteruskan ke suara, kamera, pesan, gamepad)
//   perbarui(dt, D, antrean)  tiap bingkai; antrean kejadian (larik) dikosongkan di sini
//   kamera(asli, D, dt, keluar, gaya)  pembungkus Kendali.kamera. Tanpa D.sikap = panggilan asli apa adanya
//   bersih(), keadaan, getar 0..1, siapkan(), ikat(Cahaya), atur(udara), buang() }
// Dibaca dari D: p, v, yaw, gimbal, putaran, sikap (kuaternion badan ke dunia; kosong = terbang biasa), rusak[4] (depan kanan, depan kiri, belakang kanan, belakang kiri), jatuh (J.status dari jatuh.js: 'utuh'|'goyah'|'rusak'|'jatuh'|'diam'|'tenggelam'; kosong = ditebak dari laju dan motor), menu.
// Tanpa kerusakan: nol draw call, tidak ada hitungan selain beberapa perbandingan. Saat jatuh paling banyak 2 draw call. Angka gerak serpihan dan guncangan kamera = taksiran.
window.Rusak = (() => {
  const B = BABYLON,
    jepit = (x, a, b) => (x < a ? a : x > b ? b : x),
    NS = 10,
    NB = 96,
    L = 15,
    RUAS = 6,
    PI = Math.PI;
  const BAGIAN = { baling: 'Baling-baling', badan: 'Badan drone', kaki: 'Kaki drone' },
    BENDA = {
      keras: 'beton',
      baja: 'rangka baja',
      kayu: 'kayu',
      seng: 'seng',
      kabel: 'kabel',
      daun: 'dedaunan',
      tanah: 'tanah',
      air: 'air',
    };
  const MOTOR = ['kanan depan', 'kiri depan', 'kanan belakang', 'kiri belakang'],
    POSISI = [
      [0.135, 0.024, -0.112],
      [-0.135, 0.024, -0.112],
      [0.135, -0.026, 0.112],
      [-0.135, -0.026, 0.112],
    ];
  const DEBU = {
    tanah: [0.68, 0.6, 0.49],
    keras: [0.66, 0.64, 0.6],
    kayu: [0.52, 0.42, 0.3],
    daun: [0.25, 0.36, 0.13],
    baja: [0.45, 0.3, 0.2],
    seng: [0.55, 0.52, 0.48],
    kabel: [0.3, 0.3, 0.3],
    air: [0.86, 0.91, 0.94],
  };
  const nomor = b => {
    b = b || '';
    return /^baling/.test(b) ? (/belakang/.test(b) ? 2 : 0) + (/kiri/.test(b) ? 1 : 0) : -1;
  };
  const putar = (q, x, y, z, o) => {
    const X = q.x,
      Y = q.y,
      Z = q.z,
      W = q.w,
      a = 2 * (Y * z - Z * y),
      b = 2 * (Z * x - X * z),
      c = 2 * (X * y - Y * x);
    o.x = x + W * a + Y * c - Z * b;
    o.y = y + W * b + Z * a - X * c;
    o.z = z + W * c + X * b - Y * a;
    return o;
  };

  // ---------- shader ----------
  const SK = window.Suasana,
    v3 = (a, k) => 'vec3(' + a.map(v => (v * k).toFixed(4)).join(',') + ')',
    KEPALA = 'precision highp float;\nuniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK;\n';
  const UDARA = () =>
    (window.Tanah && Tanah.GLSL_UDARA
      ? '#define udaraArah 1.\n' + Tanah.GLSL_UDARA
      : 'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}\n') +
    ((window.Cahaya && Cahaya.GLSL_INTI) || 'float caTeduh(vec3 p,vec3 n){return 1.;}') +
    `\nconst vec3 SURYA=${SK ? v3(SK.matahari, 0.78) : 'vec3(.62,.595,.55)'},ATAS=${SK ? v3(SK.langit, 1.18) : 'vec3(.455,.47,.50)'},BAWAH=${
      SK
        ? v3(
            SK.pantul.map((v, i) => v * 1.5 + SK.langit[i] * 0.3),
            1,
          )
        : 'vec3(.43,.44,.385)'
    };\n`;
  const VS = `precision highp float;attribute vec3 position,normal;attribute vec2 data;uniform mat4 viewProjection;uniform vec4 letak[${NS * 3}];varying vec3 vP,vN;varying float vB;
void main(){int j=int(data.x+.5)*3;vec4 a=letak[j],b=letak[j+1],c=letak[j+2],p=vec4(position,1.);vP=vec3(dot(a,p),dot(b,p),dot(c,p));vN=vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));vB=data.y;gl_Position=viewProjection*vec4(vP,1.);}`;
  const FS = () => `${KEPALA}varying vec3 vP,vN;varying float vB;\n${UDARA()}
void main(){vec3 V=normalize(eye-vP),N=normalize(vN),A=mix(vec3(.137,.145,.157),vec3(.47,.48,.50),smoothstep(.55,1.,vB));if(dot(N,V)<0.)N=-N;float sh=caTeduh(vP,vec3(0.)),nl=max(dot(N,sunDir),0.)*sh;
 vec3 c=A*(mix(BAWAH,ATAS,N.y*.5+.5)+SURYA*nl);c=c*c+vec3(1.)*pow(max(dot(N,normalize(V+sunDir)),0.),34.)*.16*sh;gl_FragColor=vec4(udara(sqrt(c),vP),1.);}`;
  // d = jenis (0 debu, 1 tetes, 2 serpih, 3 riak), umur 0..1, acak, putaran
  const VK = `precision highp float;attribute vec3 position;attribute vec4 sudut,warna,d;uniform mat4 view,viewProjection;varying vec3 vP;varying vec2 vQ;varying vec4 vC,vD;
void main(){vec3 r=vec3(view[0][0],view[1][0],view[2][0]),u=vec3(view[0][1],view[1][1],view[2][1]);float s=sin(d.w),c=cos(d.w);vec2 q=mat2(c,s,-s,c)*sudut.xy*sudut.zw;vP=d.x>2.5?position+vec3(q.x,0.,q.y):position+r*q.x+u*q.y;vQ=sudut.xy;vC=warna;vD=d;gl_Position=viewProjection*vec4(vP,1.);}`;
  const FK = () => `${KEPALA}varying vec3 vP;varying vec2 vQ;varying vec4 vC,vD;\n${UDARA()}
float ac(vec2 p){p=fract(p*vec2(.1031,.1030)+vD.z);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}float bi(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(ac(i),ac(i+vec2(1,0)),f.x),mix(ac(i+vec2(0,1)),ac(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vQ),a,j=vD.x;vec3 A=vC.rgb;if(j<.5){float n=bi(vQ*2.2+7.)*.6+bi(vQ*5.+3.)*.4;a=smoothstep(1.,.15,r+(n-.5)*.9)*smoothstep(1.,.8,r);A*=.88+.24*n;}else if(j<1.5)a=smoothstep(1.,.35,r);else if(j<2.5){a=step(vQ.x*(.3+vD.z)+vQ.y,.35)*step(-vQ.x*(1.2-vD.z)-vQ.y*.4,.7);A*=.8+.4*vD.z;}else a=smoothstep(.16,.0,abs(r-.82))*.8+smoothstep(.12,.0,abs(r-.5))*.45*(1.-vD.y);
 a*=vC.a;if(a<.004)discard;float sh=caTeduh(vP,vec3(0.));vec3 c=A*(ATAS+BAWAH*.25+SURYA*.72*sh);gl_FragColor=vec4(udara(min(c,1.),vP),a);}`;

  const GAYA = `#rusak{position:absolute;left:50%;bottom:96px;transform:translateX(-50%);z-index:5;display:flex;align-items:center;gap:14px;max-width:min(520px,calc(100% - 24px));padding:12px 16px;border-radius:10px;background:#191a18e0;color:#fff;font-size:14px;line-height:1.4;text-align:left}
#rusak[hidden]{display:none}#rusak svg{flex:none;width:46px;height:42px}#rusak b{display:block;font-size:15px;font-weight:600}#rusak p{margin:0;color:#dadad3}#rusak .t{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}#rusak .t[hidden]{display:none}
#rusak button{height:40px;padding:0 14px;border-radius:8px;background:#f4f4f0;color:#191a18;font-size:14px}#rusak button+button{background:none;color:#fff;box-shadow:inset 0 0 0 1.5px #ffffff8c}#rusak button:active{opacity:.8}
.touch #rusak .k{display:none}#rusak .k{font:500 12px Inter,system-ui,sans-serif;margin-left:7px;padding:1px 5px;border:1px solid #191a1866;border-radius:4px}
@media(max-width:480px){#rusak{bottom:auto;top:212px;width:calc(100% - 24px);align-items:flex-start;padding:12px 14px;gap:12px}#rusak .t{margin-left:-58px}#rusak button{flex:1 1 auto;height:44px;padding:0 10px}}
.touch #rusak{bottom:190px}@media(max-width:480px){.touch #rusak{bottom:auto}}#ui:has(#rusak:not([hidden])) #pesan{visibility:hidden}@media(max-height:480px){#rusak,.touch #rusak{bottom:auto;top:50px}}`;

  function pasang(scene, o = {}) {
    const eng = scene.getEngine(),
      tinggi = o.tinggi || (() => 0),
      Dr = window.Drone || {},
      tenang = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches,
      mata = new B.Vector3(),
      S3 = new B.Vector3(0, 1, 0),
      K3 = new B.Color3(0.78, 0.81, 0.84),
      semua = [],
      ud = { haze: 0.00085, fogD: 0.0001, fogK: 0.03 };
    const keadaan = { jatuh: false, diam: false, sebab: '', bagian: '', benda: '' },
      acak = (a, b) => a + Math.random() * (b - a),
      t3 = { x: 0, y: 0, z: 0 },
      u3 = { x: 0, y: 0, z: 0 },
      w3 = { x: 0, y: 0, z: 0 },
      q0 = { x: 0, y: 0, z: 0, w: 1 };
    const bahan = (nama, v, f, attributes, uniforms, bening) => {
      const m = new B.ShaderMaterial(
        'rusak-' + nama,
        scene,
        { vertexSource: v, fragmentSource: f },
        {
          attributes,
          uniforms: [
            'world',
            'viewProjection',
            'eye',
            'sunDir',
            'kabut',
            'haze',
            'fogD',
            'fogK',
            ...uniforms,
          ],
          needAlphaBlending: !!bening,
        },
      );
      m.backFaceCulling = false;
      m.setVector3('eye', mata);
      m.setVector3('sunDir', S3);
      m.setColor3('kabut', K3);
      m.onError = (e, x) => console.error('shader rusak', nama, x);
      semua.push(m);
      return m;
    };
    function atur(u = {}) {
      if (u.sunDir) {
        u.sunDir.x !== undefined ? S3.copyFrom(u.sunDir) : S3.set(...u.sunDir);
        S3.normalize();
      }
      if (u.kabut) u.kabut.r !== undefined ? K3.copyFrom(u.kabut) : K3.set(...u.kabut);
      for (const k in ud) {
        if (u[k] !== undefined) ud[k] = u[k];
        for (const m of semua) m.setFloat(k, ud[k]);
      }
    }

    // ---------- serpihan bilah: potongan ujung bilah yang sungguh hilang dari model ----------
    const J = (o.drone && o.drone.data && o.drone.data.bilah) || {
        ujung: 0.062,
        r: [0.011, 0.021, 0.036, 0.051, 0.062],
        lebar: [0.0065, 0.0115, 0.013, 0.0105, 0.0055],
        puntir: [0, 20, 14, 10, 8],
      },
      tabel = (A, r) => {
        let i = 1;
        while (i < J.r.length - 1 && r > J.r[i]) i++;
        return A[i - 1] + (A[i] - A[i - 1]) * jepit((r - J.r[i - 1]) / (J.r[i] - J.r[i - 1]), 0, 1);
      };
    const TS = (RUAS + 1) * 4,
      ps = new Float32Array(NS * TS * 3),
      ns = new Float32Array(NS * TS * 3),
      ds = new Float32Array(NS * TS * 2),
      ix = [],
      letakS = new Float32Array(NS * 12),
      S = [],
      mS = new B.Mesh('rusak-serpihan', scene);
    for (let k = 0; k < NS; k++) {
      S.push({
        ada: false,
        diam: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        q: { x: 0, y: 0, z: 0, w: 1 },
        wx: 0,
        wy: 0,
        wz: 0,
        air: false,
      });
      for (let i = 0; i < RUAS; i++)
        for (const s of [0, 2]) {
          const a = k * TS + i * 4 + s;
          ix.push(a, a + 1, a + 5, a, a + 5, a + 4);
        }
    }
    for (let i = 0; i < ds.length; i += 2) ds[i] = (i / 2 / TS) | 0;
    const vbS = (d, k, n) => {
        const b = new B.VertexBuffer(eng, d, k, true, false, n);
        mS.setVerticesBuffer(b);
        return b;
      },
      bp = vbS(ps, 'position', 3),
      bn = vbS(ns, 'normal', 3),
      bd = vbS(ds, 'data', 2);
    mS.setIndices(ix, NS * TS);
    const bS = bahan('serpihan', VS, FS(), ['position', 'normal', 'data'], ['letak']);
    bS.setArray4('letak', letakS);
    mS.material = bS;
    let iS = 0;
    function serpih(r0, r1, p, v, q, kuat) {
      // bilah melintang di sumbu x setempat, pusat di tengah potongan
      const k = iS;
      iS = (iS + 1) % NS;
      const s = S[k],
        m = (r0 + r1) / 2;
      for (let i = 0; i <= RUAS; i++) {
        const r = r0 + ((r1 - r0) * i) / RUAS,
          w = tabel(J.lebar, r) / 2,
          a = (tabel(J.puntir, r) * PI) / 180,
          c = Math.cos(a),
          n = Math.sin(a);
        for (let j = 0; j < 4; j++) {
          const g = k * TS + i * 4 + j,
            e = j & 1 ? w : -w,
            h = (j < 2 ? 0.0006 : -0.0006) * (1 - (0.5 * i) / RUAS),
            t = i === 0 ? (((k * 7 + (j % 2) * 5 + 3) % 5) - 2) * 0.0011 : 0;
          ps[g * 3] = r - m + t;
          ps[g * 3 + 1] = e * n + h;
          ps[g * 3 + 2] = e * c;
          ns[g * 3] = 0;
          ns[g * 3 + 1] = (j < 2 ? 1 : -1) * c;
          ns[g * 3 + 2] = (j < 2 ? -1 : 1) * n;
          ds[g * 2 + 1] = i === 0 ? 1 : 0;
        }
      }
      bp.update(ps);
      bn.update(ns);
      bd.update(ds);
      s.ada = true;
      s.diam = s.air = false;
      s.x = p.x;
      s.y = p.y;
      s.z = p.z;
      s.vx = v.x;
      s.vy = v.y;
      s.vz = v.z;
      s.q.x = q.x;
      s.q.y = q.y;
      s.q.z = q.z;
      s.q.w = q.w;
      s.wx = acak(-30, 30);
      s.wy = acak(20, 60) * (Math.random() < 0.5 ? -1 : 1) * kuat;
      s.wz = acak(-30, 30);
      mS.setEnabled(true);
      hidupS = true;
    }
    let hidupS = false;
    function gerakSerpihan(dt) {
      const n = Math.min(4, Math.ceil(dt / 0.012)),
        h = dt / n;
      let jalan = false;
      for (let k = 0; k < NS; k++) {
        const s = S[k];
        if (!s.ada || s.diam) continue;
        jalan = true;
        const q = s.q;
        for (let i = 0; i < n; i++) {
          const l = Math.hypot(s.vx, s.vy, s.vz),
            g = (9.81 * l) / 12;
          s.vx -= g * s.vx * h;
          s.vy -= (9.81 + g * s.vy) * h;
          s.vz -= g * s.vz * h;
          s.x += s.vx * h;
          s.y += s.vy * h;
          s.z += s.vz * h; // melayang jatuh paling cepat sekitar 3,5 m/s (taksiran)
          const a = tinggi(s.x, s.z, s.y + 0.3) + 0.003;
          let sentuh = s.y < a;
          if (sentuh) {
            s.y = a;
            if (s.vy < 0) s.vy = s.vy < -0.5 ? -s.vy * 0.28 : 0;
            const f = Math.exp(-14 * h);
            s.vx *= f;
            s.vz *= f;
            s.wx *= f * f;
            s.wy *= f;
            s.wz *= f * f;
          }
          const x = (s.wx * h) / 2,
            y = (s.wy * h) / 2,
            z = (s.wz * h) / 2,
            X = q.x,
            Y = q.y,
            Z = q.z,
            W = q.w;
          q.x += x * W + y * Z - z * Y;
          q.y += y * W + z * X - x * Z;
          q.z += z * W + x * Y - y * X;
          q.w -= x * X + y * Y + z * Z;
          if (sentuh) {
            const e = 1 - Math.exp(-16 * h),
              d = q.y < 0 && q.w > 0 && -q.y > q.w ? -1 : 1,
              m = Math.hypot(q.y, q.w) || 1;
            q.x += (0 - q.x) * e;
            q.z += (0 - q.z) * e;
            if (m < 0.2) {
              q.w += 0.05 * d;
            }
          } // rebah di permukaan
          const m = 1 / (Math.hypot(q.x, q.y, q.z, q.w) || 1);
          q.x *= m;
          q.y *= m;
          q.z *= m;
          q.w *= m;
          if (sentuh && Math.hypot(s.vx, s.vy, s.vz) < 0.04 && Math.hypot(q.x, q.z) < 0.02) {
            s.diam = true;
            break;
          }
        }
        const X = q.x,
          Y = q.y,
          Z = q.z,
          W = q.w,
          e = k * 12,
          A = letakS;
        A[e] = 1 - 2 * (Y * Y + Z * Z);
        A[e + 1] = 2 * (X * Y - W * Z);
        A[e + 2] = 2 * (X * Z + W * Y);
        A[e + 3] = s.x;
        A[e + 4] = 2 * (X * Y + W * Z);
        A[e + 5] = 1 - 2 * (X * X + Z * Z);
        A[e + 6] = 2 * (Y * Z - W * X);
        A[e + 7] = s.y;
        A[e + 8] = 2 * (X * Z - W * Y);
        A[e + 9] = 2 * (Y * Z + W * X);
        A[e + 10] = 1 - 2 * (X * X + Y * Y);
        A[e + 11] = s.z;
      }
      hidupS = jalan;
    }

    // ---------- butiran: debu, tetes, serpih kecil, riak ----------
    const db = new Float32Array(NB * 4 * L),
      mB = new B.Mesh('rusak-butir', scene),
      bufB = new B.Buffer(eng, db, true, L),
      G = [];
    {
      const ik = [];
      for (let k = 0; k < NB; k++) {
        G.push({
          t: 0,
          lama: 0,
          x: 0,
          y: 0,
          z: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          s0: 0,
          s1: 0,
          a: 0,
          j: 0,
          w: 0,
          p: 0,
          c: DEBU.tanah,
          g: 0,
          r: 0,
          ac: 0,
        });
        ik.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3);
      }
      for (const [n, a, b] of [
        ['position', 0, 3],
        ['sudut', 3, 4],
        ['warna', 7, 4],
        ['d', 11, 4],
      ])
        mB.setVerticesBuffer(bufB.createVertexBuffer(n, a, b));
      mB.setIndices(ik, NB * 4);
    }
    const bB = bahan('butir', VK, FK(), ['position', 'sudut', 'warna', 'd'], ['view'], true);
    mB.material = bB;
    for (const m of [mS, mB]) {
      m.isPickable = false;
      m.alwaysSelectAsActiveMesh = true;
      m.doNotSyncBoundingInfo = true;
      m.setEnabled(false);
    }
    if (o.grup) mS.renderingGroupId = mB.renderingGroupId = o.grup;
    let iB = 0,
      hidupB = 0;
    function butir(j, c, x, y, z, vx, vy, vz, lama, s0, s1, a, berat, rem) {
      const g = G[iB];
      iB = (iB + 1) % NB;
      g.j = j;
      g.c = c;
      g.x = x;
      g.y = y;
      g.z = z;
      g.vx = vx;
      g.vy = vy;
      g.vz = vz;
      g.t = 0;
      g.lama = lama;
      g.s0 = s0;
      g.s1 = s1;
      g.a = a;
      g.g = berat;
      g.r = rem;
      g.w = j === 3 ? 0 : acak(-1, 1) * (j === 2 ? 22 : 0.5);
      g.p = acak(0, 6.28);
      g.ac = Math.random();
      hidupB = 1;
      mB.setEnabled(true);
    }
    function debu(x, y, z, c, k) {
      const n = Math.round(5 + 11 * k);
      for (let i = 0; i < n; i++) {
        const a = acak(0, 6.28),
          v = acak(0.25, 1.3) * (0.5 + k);
        butir(
          0,
          c,
          x + Math.cos(a) * 0.04,
          y + 0.02 + Math.random() * 0.03,
          z + Math.sin(a) * 0.04,
          Math.cos(a) * v,
          acak(0.1, 0.75) * (0.4 + k),
          Math.sin(a) * v,
          acak(0.9, 2.2),
          0.03,
          acak(0.14, 0.3) * (0.6 + 0.6 * k),
          0.3 + 0.28 * k,
          -0.05,
          2.6,
        );
      }
    }
    function cebur(x, y, z, k) {
      for (let i = 0; i < 16 + 30 * k; i++) {
        const a = acak(0, 6.28),
          v = acak(0.15, 1.1) * (0.6 + k);
        butir(
          1,
          DEBU.air,
          x + Math.cos(a) * 0.06,
          y + 0.01,
          z + Math.sin(a) * 0.06,
          Math.cos(a) * v,
          acak(1.1, 3.4) * (0.55 + 0.6 * k),
          Math.sin(a) * v,
          acak(0.45, 0.9),
          acak(0.0022, 0.006),
          0.002,
          0.6,
          9.81,
          0.4,
        );
      }
      for (let i = 0; i < 5; i++) {
        const a = acak(0, 6.28);
        butir(
          0,
          DEBU.air,
          x + Math.cos(a) * 0.05,
          y + 0.05,
          z + Math.sin(a) * 0.05,
          Math.cos(a) * 0.4,
          acak(0.5, 1.2),
          Math.sin(a) * 0.4,
          acak(0.35, 0.7),
          0.04,
          0.17,
          0.34,
          3,
          1.5,
        );
      }
      for (let i = 0; i < 3; i++)
        butir(
          3,
          DEBU.air,
          x,
          y + 0.012,
          z,
          0,
          0,
          0,
          1.6 + i * 0.6,
          0.05,
          0.8 + i * 0.55,
          0.34 - 0.08 * i,
          0,
          0,
        );
    }
    function kelupas(p, v, c, n, s) {
      for (let i = 0; i < n; i++)
        butir(
          2,
          c,
          p.x,
          p.y,
          p.z,
          v.x * 0.4 + acak(-2.2, 2.2),
          v.y * 0.4 + acak(-0.6, 2.4),
          v.z * 0.4 + acak(-2.2, 2.2),
          acak(0.5, 1.3),
          acak(s * 0.5, s),
          acak(s * 0.5, s),
          1,
          7,
          1.6,
        );
    }
    function gerakButir(dt) {
      let n = 0;
      for (let k = 0; k < NB; k++) {
        const g = G[k],
          b = k * 4 * L;
        if (g.t >= g.lama) {
          if (g.lama) {
            g.lama = 0;
            g.t = 0;
            for (let i = 0; i < 4; i++) db[b + i * L + 5] = db[b + i * L + 6] = db[b + i * L + 10] = 0;
          }
          continue;
        }
        n++;
        g.t += dt;
        const f = Math.exp(-g.r * dt);
        g.vx *= f;
        g.vy = g.vy * f - g.g * dt;
        g.vz *= f;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.z += g.vz * dt;
        g.p += g.w * dt;
        const u = jepit(g.t / g.lama, 0, 1),
          s = g.s0 + (g.s1 - g.s0) * (g.j === 0 || g.j === 3 ? 1 - (1 - u) * (1 - u) : u),
          a =
            g.a *
            (g.j === 0
              ? jepit(u * 14, 0, 1) * (1 - u) * (1 - u)
              : g.j === 3
                ? (1 - u) * jepit(u * 8, 0, 1)
                : 1 - jepit(u * 3 - 2, 0, 1));
        if (g.j === 1 || g.j === 2) {
          if (g.j === 2 && g.vy < 0) {
            const y = tinggi(g.x, g.z, g.y + 0.2) + 0.004;
            if (g.y < y) {
              g.y = y;
              g.vx = g.vy = g.vz = g.w = 0;
            }
          }
        }
        const sx = g.j === 2 ? s * (0.25 + 0.75 * Math.abs(Math.cos(g.p * 1.7))) : s,
          sy = g.j === 1 ? s * (1 + Math.min(2.5, Math.abs(g.vy) * 0.8)) : s,
          pt = g.j === 1 ? 0 : g.p,
          y = g.j === 0 ? g.y + s * 0.45 : g.y;
        for (let i = 0; i < 4; i++) {
          const e = b + i * L;
          db[e] = g.x;
          db[e + 1] = y;
          db[e + 2] = g.z;
          db[e + 3] = i === 0 || i === 3 ? -1 : 1;
          db[e + 4] = i < 2 ? -1 : 1;
          db[e + 5] = sx;
          db[e + 6] = sy;
          db[e + 7] = g.c[0];
          db[e + 8] = g.c[1];
          db[e + 9] = g.c[2];
          db[e + 10] = a;
          db[e + 11] = g.j;
          db[e + 12] = u;
          db[e + 13] = g.ac;
          db[e + 14] = pt;
        }
      }
      bufB.update(db);
      hidupB = n;
      if (!n) mB.setEnabled(false);
    }

    // ---------- pesan ----------
    let el = null,
      elB,
      elP,
      elT,
      lingkar,
      tPesan = 0,
      tombol = false;
    const wadah =
      o.wadah === undefined ? typeof document !== 'undefined' && document.getElementById('ui') : o.wadah;
    if (wadah) {
      const st = document.createElement('style');
      st.textContent = GAYA;
      document.head.appendChild(st);
      el = document.createElement('div');
      el.id = 'rusak';
      el.hidden = true;
      const mo = [
        [36, 9],
        [10, 9],
        [36, 33],
        [10, 33],
      ];
      el.innerHTML =
        '<svg viewBox="0 0 46 42" aria-hidden="true"><path d="M10 9L36 33M36 9L10 33" stroke="#fff" stroke-width="2.4"/><rect x="18" y="12" width="10" height="19" rx="4" fill="#fff"/>' +
        mo
          .map(
            m =>
              `<circle cx="${m[0]}" cy="${m[1]}" r="7.6" fill="#191a18" stroke="#fff" stroke-width="1.6"/>`,
          )
          .join('') +
        '</svg><div><div role="status" aria-live="polite"><b></b><p></p></div><div class="t" hidden><button type="button" data-r="sini">Coba lagi dari sini<span class="k">R</span></button><button type="button" data-r="awal">Kembali ke titik awal</button></div></div>';
      wadah.appendChild(el);
      elB = el.querySelector('b');
      elP = el.querySelector('p');
      elT = el.querySelector('.t');
      lingkar = [...el.querySelectorAll('circle')];
      el._gaya = st;
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-r]');
        if (!b) return;
        const a = b.dataset.r;
        bersih();
        o.aksi && o.aksi(a);
      });
    }
    const koma = v => v.toFixed(1).replace('.', ',').replace(',0', ''),
      tulis = (e, t) => {
        if (e.textContent !== t) e.textContent = t;
      };
    function nama(e) {
      const m = nomor(e.bagian);
      return m >= 0 ? BAGIAN.baling + ' ' + MOTOR[m] : BAGIAN[e.bagian] || 'Drone';
    }
    function pesan(judul, anak, R) {
      if (!el) return;
      tulis(elB, judul);
      tulis(elP, anak);
      elP.hidden = !anak;
      gambarMotor(R);
      el.hidden = false;
    }
    function gambarMotor(R) {
      for (let i = 0; i < 4; i++) {
        const k = R ? +R[i] || 0 : 0,
          w = k > 0.02 ? '#f2622a' : '#191a18';
        if (lingkar[i]._w !== w) lingkar[i].setAttribute('fill', (lingkar[i]._w = w));
      }
    }

    // ---------- gamepad ----------
    function getarkan(k, lama) {
      try {
        if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
        for (const g of navigator.getGamepads()) {
          if (!g) continue;
          const v = g.vibrationActuator;
          if (v && v.playEffect) {
            const p = v.playEffect('dual-rumble', {
              duration: lama,
              strongMagnitude: jepit(k, 0, 1),
              weakMagnitude: jepit(k * 0.7 + 0.1, 0, 1),
            });
            p && p.catch && p.catch(() => {});
          } else if (g.hapticActuators && g.hapticActuators[0])
            g.hapticActuators[0].pulse(jepit(k, 0, 1), lama);
        }
      } catch (e) {}
    }

    // ---------- kejadian ----------
    const sisa = new Float64Array(8).fill(9),
      c8 = { sebab: null, laju: 0, t: 0, diam: 0, tGetar: 0, tDebu: 0, lajuLalu: 0, kerasSebab: 0 },
      g = { r: 0, p: 0, vr: 0, vp: 0 };
    let waktu = 0,
      kotor = false,
      getar = 0;
    function kejadian(e, D) {
      if (!e) return;
      const k = jepit(+e.keras || 0, 0, 1),
        m = nomor(e.bagian),
        T = e.titik,
        P = T
          ? T.x !== undefined
            ? ((w3.x = T.x), (w3.y = T.y), (w3.z = T.z), w3)
            : ((w3.x = T[0]), (w3.y = T[1]), (w3.z = T[2]), w3)
          : ((w3.x = D.p.x), (w3.y = D.p.y), (w3.z = D.p.z), w3),
        c = DEBU[e.benda] || DEBU.keras;
      kotor = true;
      const S0 = o.suara && o.suara();
      S0 && S0.kejadian && S0.kejadian(e, D);
      if (!tenang) {
        const a = (0.012 + 0.075 * k) * (e.benda === 'daun' ? 0.3 : 1),
          s = m >= 0 ? (m & 1 ? 1 : -1) : Math.random() < 0.5 ? 1 : -1;
        g.vr += s * a * 46;
        g.vp += (m >= 0 ? (m < 2 ? -1 : 1) : -1) * a * 32;
      }
      getar = Math.max(getar, k);
      if (waktu - c8.tGetar > 0.09) {
        c8.tGetar = waktu;
        getarkan(0.25 + 0.75 * k, 70 + 260 * k);
      }
      if (waktu - c8.tDebu > 0.06 || k > 0.6) {
        c8.tDebu = waktu;
        if (e.benda === 'air') cebur(P.x, P.y, P.z, k);
        else if (m >= 0) {
          if (e.benda === 'daun') kelupas(P, D.v, c, (5 + 8 * k) | 0, 0.011);
          else kelupas(P, D.v, k > 0.3 && e.benda !== 'tanah' ? DEBU.kabel : c, (2 + 6 * k) | 0, 0.003);
          if (e.benda === 'tanah') debu(P.x, P.y, P.z, c, k * 0.6);
        } else if (k > 0.12 && (e.benda === 'tanah' || e.benda === 'keras'))
          debu(P.x, P.y, P.z, c, e.benda === 'tanah' ? k : k * 0.35);
      }
      // yang ditulis = sebab pertama; benturan susulan tidak mengganti pesannya kecuali jauh lebih keras sebelum drone dianggap jatuh
      if (m < 0 && k < 0.25 && e.benda !== 'air') return; // mendarat atau tersenggol pelan: tidak perlu pesan
      if (!c8.sebab || (!keadaan.jatuh && (waktu - c8.t > 1.5 || k > c8.kerasSebab + 0.25))) {
        c8.sebab = nama(e) + ' kena ' + (e.teks || BENDA[e.benda] || 'benda keras');
        if (e.benda === 'air') c8.sebab = 'Drone jatuh ke air';
        c8.kerasSebab = k;
        c8.t = waktu;
        c8.laju =
          e.laju !== undefined ? +e.laju : Math.max(c8.lajuLalu, D.v ? Math.hypot(D.v.x, D.v.y, D.v.z) : 0);
        keadaan.sebab = c8.sebab;
        keadaan.bagian = e.bagian || '';
        keadaan.benda = e.benda || '';
        tPesan = waktu + 3;
      }
      if ((k >= 0.6 && m < 0 && e.benda !== 'daun') || e.benda === 'air') keadaan.jatuh = true;
    }
    function kuat(D) {
      const q = D.sikap;
      if (q) {
        if (q.length === 4) {
          q0.x = q[0];
          q0.y = q[1];
          q0.z = q[2];
          q0.w = q[3];
        } else {
          q0.x = q.x;
          q0.y = q.y;
          q0.z = q.z;
          q0.w = q.w;
        }
      } else {
        const a = -(D.yaw || 0) / 2,
          b = -(D.pitch || 0) / 2,
          c = -(D.roll || 0) / 2,
          A = Math.sin(a),
          Ca = Math.cos(a),
          Bs = Math.sin(b),
          Cb = Math.cos(b),
          C = Math.sin(c),
          Cc = Math.cos(c);
        q0.x = Ca * Bs * Cc + A * Cb * C;
        q0.y = A * Cb * Cc - Ca * Bs * C;
        q0.z = Ca * Cb * C - A * Bs * Cc;
        q0.w = Ca * Cb * Cc + A * Bs * C;
      }
      return q0;
    } // sama dengan rotation (-pitch, -yaw, -roll) Babylon
    function lepasBilah(D) {
      // bilah di model memendek: potongan yang hilang terbang dari tempatnya
      const R = D.rusak;
      if (!Dr.potong) return;
      for (let i = 0; i < 4; i++) {
        const k = +R[i] || 0;
        for (let b = 0; b < 2; b++) {
          const s = Dr.potong(k, i, b),
            l = sisa[i * 2 + b];
          if (s >= l - 0.0004) continue;
          const a0 = Math.min(l, J.ujung),
            q = kuat(D),
            sudut = Math.random() * 2 * PI,
            c = Math.cos(sudut),
            n = Math.sin(sudut),
            r = (s + a0) / 2,
            m = POSISI[i];
          sisa[i * 2 + b] = s;
          putar(q, m[0] + c * r, m[1], m[2] + n * r, t3);
          t3.x += D.p.x;
          t3.y += D.p.y;
          t3.z += D.p.z;
          putar(q, -n, 0, c, u3);
          const w = D.putaran ? 9 : 5,
            v = acak(0.6, 1.1) * w;
          u3.x = u3.x * v + D.v.x * 0.7;
          u3.y = u3.y * v + D.v.y * 0.7 + acak(0.4, 2);
          u3.z = u3.z * v + D.v.z * 0.7;
          if (a0 - s > 0.008) {
            const h = Math.sin(-sudut / 2),
              H = Math.cos(-sudut / 2),
              z = { x: q.x * H - q.z * h, y: q.y * H + q.w * h, z: q.z * H + q.x * h, w: q.w * H - q.y * h };
            serpih(s, a0, t3, u3, z, 1);
            const S0 = o.suara && o.suara();
            S0 && S0.patah && S0.patah(i, t3);
            kelupas(t3, u3, DEBU.kabel, 4, 0.003);
          } else if (a0 - s > 0.0008) kelupas(t3, u3, DEBU.kabel, 2, 0.0025);
        }
      }
    }
    function bersih() {
      if (!kotor && !aktifKam) return;
      kotor = false;
      for (const s of S) {
        s.ada = false;
      }
      letakS.fill(0);
      for (const x of G) x.t = x.lama = 0;
      db.fill(0);
      hidupS = false;
      hidupB = 0;
      mS.setEnabled(false);
      mB.setEnabled(false);
      sisa.fill(9);
      c8.sebab = null;
      c8.diam = 0;
      c8.kerasSebab = 0;
      keadaan.jatuh = keadaan.diam = false;
      keadaan.sebab = keadaan.bagian = keadaan.benda = '';
      g.r = g.p = g.vr = g.vp = getar = 0;
      if (el) {
        el.hidden = true;
        elT.hidden = true;
        tombol = false;
      }
    }

    let tenangT = 0;
    function perbarui(dt, D, antrean) {
      dt = jepit(+dt || 0, 0, 0.1);
      if (antrean && antrean.length) {
        for (let i = 0; i < antrean.length; i++) kejadian(antrean[i], D);
        antrean.length = 0;
      }
      const R = D.rusak;
      let k = 0;
      if (R) for (let i = 0; i < 4; i++) if (R[i] > k) k = +R[i];
      if (!kotor && !k && !D.sikap) {
        if (D.v) c8.lajuLalu = Math.hypot(D.v.x, D.v.y, D.v.z);
        return;
      }
      waktu += dt;
      kotor = true;
      if (!k && !D.sikap && (keadaan.jatuh || (tenangT += dt) > 5)) {
        tenangT = 0;
        bersih();
        return;
      }
      if (k || D.sikap) tenangT = 0; // sudah diulang dengan drone baru, atau senggolan ringan yang sudah lewat
      if (R) lepasBilah(D);
      if (hidupS) gerakSerpihan(dt);
      if (hidupB) gerakButir(dt);
      getar *= Math.exp(-6 * dt);
      {
        const c = scene.activeCamera;
        if (c) {
          mata.copyFrom(c.globalPosition);
          bB.setMatrix('view', c.getViewMatrix());
        }
      }
      const v = D.v ? Math.hypot(D.v.x, D.v.y, D.v.z) : 0;
      c8.lajuLalu = v;
      let w = 0;
      if (D.putaran) for (let i = 0; i < 4; i++) w = Math.max(w, D.putaran[i]);
      const st = D.jatuh || '';
      if (
        k >= 0.7 ||
        st === 'jatuh' ||
        st === 'diam' ||
        st === 'tenggelam' ||
        (D.sikap && 1 - 2 * (kuat(D).x ** 2 + q0.z ** 2) < 0.2)
      )
        keadaan.jatuh = true;
      if (keadaan.diam && k < 0.7 && (st === 'utuh' || st === 'goyah' || st === 'rusak')) {
        keadaan.jatuh = keadaan.diam = tombol = false;
        c8.diam = 0;
        if (el) elT.hidden = true;
      } // masih sanggup dan motornya dinyalakan lagi oleh pilot
      c8.diam =
        keadaan.jatuh && (st === 'diam' || st === 'tenggelam' || (!st && v < 0.12 && w < 60))
          ? c8.diam + dt
          : keadaan.jatuh && w < 60
            ? Math.max(0, c8.diam - dt)
            : 0;
      c8.lama = keadaan.jatuh && st === 'jatuh' ? (c8.lama || 0) + dt : 0;
      if (c8.diam > 0.8 || c8.lama > 6) keadaan.diam = true;
      if (!el) return;
      if (D.menu) {
        el.hidden = true;
        return;
      }
      if (!c8.sebab) {
        if (!keadaan.jatuh) return;
        c8.sebab = keadaan.sebab = 'Drone jatuh';
        c8.t = waktu;
      }
      if (keadaan.diam) {
        pesan(c8.sebab, c8.laju > 0.5 ? 'Laju saat kena ' + koma(c8.laju) + ' m/dtk.' : '', R);
        if (!tombol) {
          tombol = true;
          elT.hidden = false;
        }
      } else if (keadaan.jatuh) pesan(c8.sebab, '', R);
      else if (waktu < tPesan)
        pesan(
          c8.sebab,
          k > 0.25
            ? 'Bilahnya retak. Drone goyah, segera mendarat.'
            : k > 0.04
              ? 'Pinggir bilah terkelupas, dorongannya berkurang.'
              : '',
          R,
        );
      else el.hidden = true;
    }

    // ---------- pandangan ----------
    let aktifKam = false,
      yawK = 0,
      near0 = 0.16,
      kamAktif = null,
      naikL = 0,
      sisaBingkai = 0;
    const sd = { r: 0, t: 0 },
      se = { r: 0, t: 0, ada: false },
      f3 = { x: 0, y: 0, z: 0 },
      a3 = { x: 0, y: 0, z: 0 },
      l3 = { x: 0, y: 0, z: 0 };
    function lepas(kel) {
      aktifKam = false;
      se.ada = false;
      naikL = 0;
      kel.rotation.z = 0;
      sisaBingkai = 2;
      if (kamAktif) {
        kamAktif.minZ = near0;
      }
    }
    function guncang(dt, D) {
      let k = 0,
        w = 0;
      if (D.rusak) for (let i = 0; i < 4; i++) if (D.rusak[i] > k) k = +D.rusak[i];
      if (D.putaran) for (let i = 0; i < 4; i++) w = Math.max(w, D.putaran[i]);
      const n = Math.ceil(dt / 0.004),
        h = n ? dt / n : 0;
      for (let i = 0; i < n; i++) {
        g.vr += (-2500 * g.r - 22 * g.vr) * h;
        g.r += g.vr * h;
        g.vp += (-2500 * g.p - 22 * g.vp) * h;
        g.p += g.vp * h;
      } // pegas gimbal 8 Hz, redam cepat (taksiran)
      g.r = jepit(g.r, -0.12, 0.12);
      g.p = jepit(g.p, -0.12, 0.12);
      const a = tenang ? 0 : 0.0035 * Math.min(1, k * 1.4) * Math.min(1, w / 900);
      a3.x = g.r + a * Math.sin(waktu * 71);
      a3.y = g.p + a * Math.sin(waktu * 93 + 1);
    }
    function kamera(asli, D, dt, kel, gaya) {
      const cam = kel.getViewMatrix ? kel : null;
      if (!D.sikap) {
        if (aktifKam) lepas(kel);
        if (sisaBingkai && cam && !--sisaBingkai) {
          cam.updateUpVectorFromRotation = false;
          cam.upVector.set(0, 1, 0);
          cam._cachedRotationZ = 0;
        }
        return asli(D, dt, kel, gaya);
      }
      dt = jepit(+dt || 0, 0, 0.1);
      const fpv = gaya ? gaya === 'fpv' : !!D.fpv;
      if (!aktifKam) {
        aktifKam = true;
        yawK = D.yaw;
        se.ada = false;
      }
      if (cam) {
        if (kamAktif !== cam) {
          kamAktif = cam;
          near0 = cam.minZ;
        }
        cam.updateUpVectorFromRotation = true;
      }
      const q = kuat(D),
        tegak = 1 - 2 * (q.x * q.x + q.z * q.z);
      if (!fpv) {
        // dari belakang: kamera tidak ikut berputar bersama drone yang berpusing
        if (cam) cam.minZ = near0;
        let e = D.yaw - yawK;
        e -= 2 * PI * Math.round(e / (2 * PI));
        const l = (keadaan.jatuh || tegak < 0.5 ? 0.35 : 4) * dt;
        yawK += jepit(e, -l, l);
        const y = D.yaw;
        D.yaw = yawK;
        asli(D, dt, kel, gaya);
        D.yaw = y;
        kel.rotation.z = 0;
        return;
      }
      asli(D, dt, kel, gaya);
      if (tenang || !Dr.sendi) {
        kel.rotation.z = 0;
        return;
      }
      guncang(dt, D);
      Dr.sendi(q, D.gimbal || 0, sd);
      const l = 14 * dt;
      if (!se.ada) {
        se.r = sd.r;
        se.t = sd.t;
        se.ada = true;
      } else {
        se.r += jepit(sd.r - se.r, -l, l);
        se.t += jepit(sd.t - se.t, -l, l);
      }
      // badan -> yoke (guling) -> kamera (angguk)
      const r = se.r + a3.x,
        t = se.t + a3.y,
        cr = Math.cos(r),
        sr = Math.sin(r),
        ct = Math.cos(t),
        st = Math.sin(t);
      putar(q, -st * sr, st * cr, -ct, f3);
      putar(q, -ct * sr, ct * cr, st, u3);
      putar(q, 0, 0, -0.09, l3);
      const O = kel.position,
        A = kel.rotation,
        dekat = cam ? (cam.minZ = 0.05) : 0.16,
        T = Math.tan(kel.fov / 2) * dekat * 1.1,
        W = T * Math.min(2.4, o.aspek ? o.aspek() : eng.getAspectRatio(scene.activeCamera || cam)),
        rx = f3.y * u3.z - f3.z * u3.y,
        ry = f3.z * u3.x - f3.x * u3.z,
        rz = f3.x * u3.y - f3.y * u3.x;
      let x = D.p.x + l3.x,
        y = D.p.y + l3.y,
        z = D.p.z + l3.z,
        n = tinggi(x, z, y + 0.15) + 0.012 - y;
      for (let i = 0; i < 4; i++) {
        const a = i & 1 ? W : -W,
          b = i & 2 ? T : -T,
          d = dekat * 1.1,
          X = x + f3.x * d + rx * a + u3.x * b,
          Y = y + f3.y * d + ry * a + u3.y * b,
          Z = z + f3.z * d + rz * a + u3.z * b,
          m = tinggi(X, Z, Y + 0.15) + 0.008 - Y;
        if (m > n) n = m;
      }
      n = jepit(n, 0, 0.3);
      naikL = n > naikL ? n : naikL + (n - naikL) * (1 - Math.exp(-8 * dt));
      y += naikL;
      // arah dan atas -> rotation Babylon (y, x, z). Di kutub arah hadapnya dipertahankan
      const h = Math.hypot(f3.x, f3.z),
        yw = h > 0.02 ? Math.atan2(f3.x, f3.z) : A.y,
        S1 = Math.sin(yw),
        C1 = Math.cos(yw),
        th = Math.atan2(f3.y, h),
        sx = Math.sin(th),
        cx = Math.cos(th);
      O.x = x;
      O.y = y;
      O.z = z;
      A.x = -th;
      A.y = yw;
      A.z = Math.atan2(-(u3.x * C1 - u3.z * S1), -u3.x * S1 * sx + u3.y * cx - u3.z * C1 * sx);
      if (kel.sasaran) {
        kel.sasaran.x = x + f3.x * 6;
        kel.sasaran.y = y + f3.y * 6;
        kel.sasaran.z = z + f3.z * 6;
      }
    }
    atur(SK ? { sunDir: SK.arah, kabut: SK.kabut, haze: SK.haze, fogD: SK.fogD, fogK: SK.fogK } : {});
    if (o.udara) atur(o.udara);
    return {
      kejadian,
      perbarui,
      kamera,
      bersih,
      atur,
      keadaan,
      get getar() {
        return getar;
      },
      siapkan() {
        return bS.isReady(mS) & bB.isReady(mB);
      },
      ikat(C) {
        for (const m of semua)
          try {
            C.ikat(m);
          } catch (e) {
            console.warn('rusak: cahaya', e);
          }
      },
      jaring: () => [mS, mB],
      ukur: () => ({
        serpihan: S.filter(s => s.ada).length,
        serpihanDiam: S.filter(s => s.diam && s.ada).length,
        butir: hidupB,
        gambar: +mS.isEnabled() + +mB.isEnabled(),
        terendah: Math.min(9e9, ...S.filter(s => s.ada).map(s => s.y - tinggi(s.x, s.z, s.y + 0.3))),
        sebab: c8.sebab,
      }),
      buang() {
        bersih();
        mS.dispose();
        mB.dispose();
        bufB.dispose();
        for (const m of semua) m.dispose();
        if (el) {
          el._gaya.remove();
          el.remove();
        }
      },
    };
  }
  return { pasang, nomor, putar };
})();
