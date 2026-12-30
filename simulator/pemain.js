// Sudut pandang pemain: berdiri di pematang memegang remote. Kepala mengikuti drone, layar HP di remote menampilkan gambar langsung kamera drone.
// P = Pemain.pasang({ scene, cam, engine, K, D, tinggi, kelas, penghalang, mulai, sunDir, sembunyi(ya) })
// P.kamera(dt) menaruh kamera; P.umpan(susun) menggambar kamera drone ke layar HP (dipanggil sebelum benda disusun untuk kamera utama); P.tampil(ya); P.dekat = layar didekatkan (tombol V)
// Bentuk tangan dan badan = medan jarak (gabungan batang dan bola yang meleleh halus) yang dijadikan SATU jaring saat muat. Medan yang sama disimpan di tekstur 3D kecil,
// jadi bayangan jari ke remote, lidah topi ke wajah, dan gelap sentuh dihitung sungguhan di shader. Semua cahaya dari Suasana dan Cahaya.
window.Pemain = (() => {
  const B = BABYLON,
    V = B.Vector3,
    jepit = (v, a, b) => (v < a ? a : v > b ? b : v),
    halus = (a, b, v) => {
      const t = jepit((v - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    };
  const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`,
    Su = window.Suasana || {
      matahari: [1.05, 0.92, 0.76],
      langit: [0.3, 0.37, 0.46],
      pantul: [0.16, 0.15, 0.11],
      kabut: [0.74, 0.82, 0.9],
      haze: 0.00055,
      fogD: 0.00022,
      fogK: 0.022,
    };

  // ---------- medan jarak ----------
  const pj = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
  const lebur = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  };
  function batang(x, y, z, a, b) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      px = x - a[0],
      py = y - a[1],
      pz = z - a[2],
      t = jepit((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
    return pj(px - dx * t, py - dy * t, pz - dz * t) - a[3] - (b[3] - a[3]) * t;
  }
  function telur(x, y, z, cx, cy, cz, a, b, c) {
    x -= cx;
    y -= cy;
    z -= cz;
    const k = pj(x / a, y / b, z / c),
      g = pj(x / a / a, y / b / b, z / c / c);
    return k < 0.05 ? -Math.min(a, b, c) : (k * (k - 1)) / g;
  }
  function kotak(x, y, z, cx, cy, cz, a, b, c, r) {
    const qx = Math.abs(x - cx) - a + r,
      qy = Math.abs(y - cy) - b + r,
      qz = Math.abs(z - cz) - c + r;
    return pj(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  }
  // isi kisi; petak yang jauh dari permukaan dilewati
  function kisi(f, lo, n, h, jauh = 0) {
    const v = new Float32Array(n[0] * n[1] * n[2]),
      Q = 6,
      R = Q * h * 0.5 * 1.7321 * 1.3 + jauh;
    for (let k = 0; k < n[2]; k += Q)
      for (let j = 0; j < n[1]; j += Q)
        for (let i = 0; i < n[0]; i += Q) {
          const c = f(
              lo[0] + (i + Q / 2 - 0.5) * h,
              lo[1] + (j + Q / 2 - 0.5) * h,
              lo[2] + (k + Q / 2 - 0.5) * h,
            ),
            lewat = Math.abs(c) > R;
          for (let c2 = k; c2 < Math.min(k + Q, n[2]); c2++)
            for (let b = j; b < Math.min(j + Q, n[1]); b++)
              for (let a = i, o = (c2 * n[1] + b) * n[0] + i; a < Math.min(i + Q, n[0]); a++, o++)
                v[o] = lewat ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h);
        }
    return v;
  }
  // kumpulan jaring: letak, arah, warna+jenis, sifat, gerak
  class Jaring {
    constructor() {
      this.p = [];
      this.n = [];
      this.w = [];
      this.s = [];
      this.g = [];
      this.ix = [];
    }
    titik(p, n, w, s, g) {
      const i = this.p.length / 3;
      this.p.push(p[0], p[1], p[2]);
      this.n.push(n[0], n[1], n[2]);
      this.w.push(w[0], w[1], w[2], w[3]);
      this.s.push(s ? s[0] : 0, s ? s[1] : 0, s ? s[2] : 0, s ? s[3] : 0);
      this.g.push(g ? g[0] : 0, g ? g[1] : 0);
      return i;
    }
    // segitiga selalu diputar supaya menghadap arah normalnya
    tiga(a, b, c) {
      const p = this.p,
        n = this.n,
        ux = p[b * 3] - p[a * 3],
        uy = p[b * 3 + 1] - p[a * 3 + 1],
        uz = p[b * 3 + 2] - p[a * 3 + 2],
        vx = p[c * 3] - p[a * 3],
        vy = p[c * 3 + 1] - p[a * 3 + 1],
        vz = p[c * 3 + 2] - p[a * 3 + 2],
        k =
          (uy * vz - uz * vy) * (n[a * 3] + n[b * 3] + n[c * 3]) +
          (uz * vx - ux * vz) * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) +
          (ux * vy - uy * vx) * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
      k >= 0 ? this.ix.push(a, b, c) : this.ix.push(a, c, b);
    }
    // permukaan medan f menjadi satu jaring halus. isi(p, n) -> [warna+jenis, sifat, gerak]
    medan(f, lo, hi, h, isi, f2 = f) {
      const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 2),
        v = kisi(f, lo, n, h),
        nx = n[0],
        nxy = nx * n[1],
        id = new Int32Array(v.length).fill(-1),
        e = h * 0.45,
        q = [0, 0, 0];
      for (let k = 0; k < n[2] - 1; k++)
        for (let j = 0; j < n[1] - 1; j++)
          for (let i = 0, o = k * nxy + j * nx; i < nx - 1; i++, o++) {
            let m = 0;
            for (let c = 0; c < 8; c++)
              if (v[o + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nxy] < 0) m |= 1 << c;
            if (!m || m === 255) continue;
            let x = 0,
              y = 0,
              z = 0,
              s = 0;
            for (let c = 0; c < 8; c++)
              for (let d = 1; d < 8; d <<= 1) {
                if (c & d) continue;
                const a = v[o + (c & 1) + ((c >> 1) & 1) * nx + (c >> 2) * nxy],
                  c2 = c | d,
                  b = v[o + (c2 & 1) + ((c2 >> 1) & 1) * nx + (c2 >> 2) * nxy];
                if (a < 0 === b < 0) continue;
                const t = a / (a - b);
                x += (c & 1) + (d === 1 ? t : 0);
                y += ((c >> 1) & 1) + (d === 2 ? t : 0);
                z += (c >> 2) + (d === 4 ? t : 0);
                s++;
              }
            q[0] = lo[0] + (i + x / s) * h;
            q[1] = lo[1] + (j + y / s) * h;
            q[2] = lo[2] + (k + z / s) * h;
            let a = f2(q[0] + e, q[1], q[2]) - f2(q[0] - e, q[1], q[2]),
              b = f2(q[0], q[1] + e, q[2]) - f2(q[0], q[1] - e, q[2]),
              c = f2(q[0], q[1], q[2] + e) - f2(q[0], q[1], q[2] - e),
              l = pj(a, b, c) || 1;
            const N = [a / l, b / l, c / l],
              [w, si, g] = isi(q, N);
            id[o] = this.titik(q, N, w, si, g);
          }
      for (let k = 1; k < n[2] - 1; k++)
        for (let j = 1; j < n[1] - 1; j++)
          for (let i = 1, o = k * nxy + j * nx + 1; i < nx - 1; i++, o++) {
            const s = v[o] < 0;
            if (s !== v[o + 1] < 0) this.empat(id[o], id[o - nx], id[o - nx - nxy], id[o - nxy]);
            if (s !== v[o + nx] < 0) this.empat(id[o], id[o - 1], id[o - 1 - nxy], id[o - nxy]);
            if (s !== v[o + nxy] < 0) this.empat(id[o], id[o - 1], id[o - 1 - nx], id[o - nx]);
          }
    }
    empat(a, b, c, d) {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      this.tiga(a, b, c);
      this.tiga(a, c, d);
    }
    // lempeng bersudut bulat, tepinya bulat r. ubah(p) memutar dan menggeser; uv(x,y) ke sifat
    lempeng(w, h, t, R, r, warna, { di = [0, 0, 0], putar = 0, sifat, gerak, miring = 0 } = {}) {
      const n = 7,
        N = n * 4,
        C = Math.cos(putar),
        S = Math.sin(putar),
        Cm = Math.cos(miring),
        Sm = Math.sin(miring),
        T = (x, y, z) => {
          const X = x * C - y * S,
            Y = x * S + y * C;
          return [X, Y * Cm - z * Sm, Y * Sm + z * Cm];
        },
        K = 5,
        cincin = [];
      const taruh = (x, y, z, nx, ny, nz) => {
        const p = T(x, y, z),
          q = T(nx, ny, nz);
        return this.titik(
          [p[0] + di[0], p[1] + di[1], p[2] + di[2]],
          q,
          warna,
          sifat ? sifat(x, y, z, nz) : null,
          gerak,
        );
      };
      for (let k = 0; k < K * 2; k++) {
        const a = ((k < K ? k : k - 1) / (K * 2 - 2)) * Math.PI,
          d = r - r * Math.sin(a),
          z = k < K ? t / 2 - r + r * Math.cos(a) : -t / 2 + r + r * Math.cos(a),
          c = [];
        for (let q = 0; q < 4; q++)
          for (let i = 0; i < n; i++) {
            const b = ((q + i / (n - 1)) * Math.PI) / 2,
              sx = q === 0 || q === 3 ? 1 : -1,
              sy = q < 2 ? 1 : -1,
              cb = Math.cos(b),
              sb = Math.sin(b);
            c.push(
              taruh(
                sx * (w / 2 - R) + cb * (R - d),
                sy * (h / 2 - R) + sb * (R - d),
                z,
                cb * Math.sin(a),
                sb * Math.sin(a),
                Math.cos(a),
              ),
            );
          }
        cincin.push(c);
      }
      for (let k = 0; k < cincin.length - 1; k++)
        for (let i = 0; i < N; i++)
          this.empat(cincin[k][i], cincin[k + 1][i], cincin[k + 1][(i + 1) % N], cincin[k][(i + 1) % N]);
      for (const [c, z, s] of [
        [cincin[0], t / 2, 1],
        [cincin[K * 2 - 1], -t / 2, -1],
      ]) {
        const o = taruh(0, 0, z, 0, 0, s);
        for (let i = 0; i < N; i++) this.tiga(o, c[i], c[(i + 1) % N]);
      }
    }
    // benda putar: profil [jari-jari, z] sepanjang sumbu z
    bubut(prof, warna, di, { n = 28, gerak, gigi = 0, sifat, sumbu = 2 } = {}) {
      let lalu = null;
      for (let k = 0; k < prof.length; k++) {
        const [r, z, tajam] = prof[k],
          a = prof[Math.max(0, k - 1)],
          b = prof[Math.min(prof.length - 1, k + 1)];
        for (const sisi of tajam ? [0, 1] : [2]) {
          const A = sisi === 1 ? prof[k] : a,
            Bb = sisi === 0 ? prof[k] : b,
            l = pj(Bb[0] - A[0], Bb[1] - A[1]) || 1,
            nr = (Bb[1] - A[1]) / l,
            nz = -(Bb[0] - A[0]) / l,
            c = [];
          for (let i = 0; i < n; i++) {
            const t = (i / n) * Math.PI * 2,
              g = gigi && i & 1 && r > gigi ? 0.93 : 1,
              x = Math.cos(t),
              y = Math.sin(t),
              p = [x * r * g, y * r * g, z],
              q = [x * nr, y * nr, nz],
              f = v => (sumbu === 2 ? v : [v[2], v[1], v[0]]),
              P = f(p);
            c.push(
              this.titik(
                [P[0] + di[0], P[1] + di[1], P[2] + di[2]],
                f(q),
                warna,
                sifat,
                gerak ? gerak(z) : null,
              ),
            );
          }
          if (lalu && sisi !== 1)
            for (let i = 0; i < n; i++) this.empat(lalu[i], c[i], c[(i + 1) % n], lalu[(i + 1) % n]);
          lalu = c;
        }
      }
    }
    // pipa lentur lewat titik-titik T (kabel)
    tabung(T, r, warna, sifat) {
      const m = 8,
        n = 9;
      let lalu = null;
      const P = [];
      for (let i = 0; i < T.length - 1; i++) {
        const a = T[Math.max(0, i - 1)],
          b = T[i],
          c = T[i + 1],
          d = T[Math.min(T.length - 1, i + 2)];
        for (let k = 0; k < 6; k++) {
          const t = k / 6;
          P.push(
            b.map(
              (v, j) =>
                0.5 *
                (2 * v +
                  (c[j] - a[j]) * t +
                  (2 * a[j] - 5 * v + 4 * c[j] - d[j]) * t * t +
                  (3 * v - a[j] - 3 * c[j] + d[j]) * t * t * t),
            ),
          );
        }
      }
      P.push(T[T.length - 1]);
      P.forEach((p, i) => {
        const a = P[Math.max(0, i - 1)],
          b = P[Math.min(P.length - 1, i + 1)],
          l = pj(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
          u = a.map((v, j) => (b[j] - v) / l),
          h = pj(u[0], u[1]) || 1,
          s = [-u[1] / h, u[0] / h, 0],
          q = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]],
          c = [];
        for (let k = 0; k < n; k++) {
          const w = (k / n) * Math.PI * 2,
            N = s.map((v, j) => v * Math.cos(w) + q[j] * Math.sin(w));
          c.push(
            this.titik(
              p.map((v, j) => v + N[j] * r),
              N,
              warna,
              sifat,
            ),
          );
        }
        if (lalu) for (let k = 0; k < n; k++) this.empat(lalu[k], c[k], c[(k + 1) % n], lalu[(k + 1) % n]);
        lalu = c;
      });
    }
    mesh(nama, scene, bahan) {
      const m = new B.Mesh('pemain-' + nama, scene),
        d = new B.VertexData();
      d.positions = this.p;
      d.normals = this.n;
      d.indices = this.ix;
      d.applyToMesh(m);
      const E = scene.getEngine();
      for (const [k, a, u] of [
        ['warna', this.w, 4],
        ['sifat', this.s, 4],
        ['gerak', this.g, 2],
      ])
        m.setVerticesBuffer(new B.VertexBuffer(E, new Float32Array(a), k, false, false, u));
      m.material = bahan;
      m.isPickable = false;
      return m;
    }
  }

  // ---------- shader ----------
  const UDARA0 =
    'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}vec3 pantulLangit(vec3 r,float k){return mix(kabut,vec3(.42,.60,.86),clamp(r.y,0.,1.));}\n';
  const KEPALA = () =>
    `precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK;\n#define udaraArah 1.\n`;
  const CAHAYA0 = `float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caTerang(vec3 n,float t,float l){float a=n.y*.5+.5;return ${v3(Su.matahari)}*max(dot(n,sunDir),0.)*t+${v3(Su.langit)}*a*l+${v3(Su.pantul)}*(1.-a)*(.35+.65*l);}vec3 caPasang(vec3 w,vec3 L){return 1.-pow(1.-clamp(w,0.,.985),L);}\n`;
  const cahayaGL = () => (window.Cahaya ? Cahaya.GLSL_INTI : CAHAYA0),
    udaraGL = () => (window.Tanah && Tanah.GLSL_UDARA) || UDARA0;
  const VS = () =>
    KEPALA() +
    cahayaGL() +
    `
attribute vec3 position,normal;attribute vec4 warna,sifat;attribute vec2 gerak;uniform mat4 world,viewProjection;uniform vec3 geser0,geser1,tempat;uniform vec4 kepala,tekan,putar;
varying vec3 vP,vO,vN,vR;varying vec4 vW,vS;varying vec2 vT;
#ifdef TANGAN
uniform mat4 tulang[8];
#endif
void main(){vec3 p=position,n=normal;vO=vR=p;
#ifdef ORANG
 float k=gerak.x,cy=cos(kepala.x*k),sy=sin(kepala.x*k),cp=cos(kepala.y*k),sp=sin(kepala.y*k);vec3 q=p-vec3(0.,1.50,.0);
 q.yz=mat2(cp,-sp,sp,cp)*q.yz;n.yz=mat2(cp,-sp,sp,cp)*n.yz;q.xz=mat2(cy,-sy,sy,cy)*q.xz;n.xz=mat2(cy,-sy,sy,cy)*n.xz;p=mix(p,q+vec3(0.,1.50+.010*kepala.z,0.),step(.001,k));
 p+=gerak.y*kepala.z*vec3(0.,.0055,.0065);p.x+=.022*smoothstep(.1,.95,p.y)*(1.-.6*smoothstep(1.,1.7,p.y))+kepala.w*p.y;p.z+=.075*sign(p.x)*smoothstep(.85,.05,p.y);p.x+=.02*sign(p.x)*smoothstep(.7,.0,p.y);
#else
#ifdef TANGAN
 if(gerak.x>5.){float S=floor(gerak.x/10.)-1.,s=gerak.x-10.*(S+1.),w=gerak.y;mat4 M;if(S<1.5){int b=int(S+.5)*3;float a=smoothstep(.70,1.25,s),c=smoothstep(1.72,2.24,s);M=tulang[b]*(1.-a)+tulang[b+1]*(a-c)+tulang[b+2]*c;w*=smoothstep(0.,.70,s);}else{M=tulang[int(S+4.5)];w*=smoothstep(0.,.8,s);}p=mix(p,(M*vec4(p,1.)).xyz,w);n=normalize(mix(n,mat3(M)*n,w));vO=S<1.5?mix(vO,p,smoothstep(.95,1.45,s)):p;}
#else
 p+=gerak.x>0.?geser1*gerak.x:-geser0*gerak.x;
#endif
#ifdef ALAT
 // tekan = letak sakelar mode (-1..1), pulang, rem, foto; putar = roda gimbal, tombol terbang, arah panahnya (1 naik, -1 turun)
 float id=floor(gerak.y+.5);if(id>.5){if(id<1.5)p.x+=.0070*tekan.x;else if(id<2.5)p.z-=.0015*tekan.y;else if(id<3.5)p.z-=.0015*tekan.z;else if(id<4.5)p.y-=.0014*tekan.w;
  else if(id<5.5){float c=cos(putar.x),s=sin(putar.x);mat2 m=mat2(c,s,-s,c);p.yz=m*(p.yz-RODA)+RODA;n.yz=m*n.yz;}else{p.z-=.0015*putar.y;if(id>6.5)p.xy=(p.xy-TERBANG)*putar.z+TERBANG;}}
#endif
#endif
 vec4 w=world*vec4(p,1.);vP=w.xyz;vec3 s2=vec3(dot(world[0].xyz,world[0].xyz),dot(world[1].xyz,world[1].xyz),dot(world[2].xyz,world[2].xyz));vN=mat3(world)*(n/s2);vW=warna;vS=sifat;
#ifdef ORANG
 vT=vec2(caTeduh(w.xyz,vec3(0.,1.,0.)),caBuka(w.xyz));
#else
 vT=vec2(caTeduh(tempat,vec3(0.,1.,0.)),caBuka(tempat));
#endif
 gl_Position=viewProjection*w;}`;
  const FS = () =>
    KEPALA() +
    udaraGL() +
    cahayaGL() +
    `
varying vec3 vP,vO,vN,vR;varying vec4 vW,vS;varying vec2 vT;uniform mat4 world;uniform highp sampler3D medanT;uniform sampler2D acakT;uniform vec3 lo,uk,geser0,geser1;uniform vec4 bayang;
#ifdef ALAT
uniform vec4 nyala;          // baterai 0..1, -, kedip, sedang pulang
#endif
// bayang = [jangkau medan, awal, panjang langkah, lembut]
#ifndef ORANG
uniform vec4 ibu[6];          // dua ruas ibu jari kanan lalu kiri, bergerak
float kapsul(vec3 p,vec4 a,vec4 b){vec3 d=b.xyz-a.xyz,q=p-a.xyz;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-mix(a.w,b.w,t);}
float ibuD(vec3 p){vec3 e=p-ibu[p.x>0.?1:4].xyz;if(dot(e,e)>.0072)return 1.;return p.x>0.?min(kapsul(p,ibu[0],ibu[1]),kapsul(p,ibu[1],ibu[2])):min(kapsul(p,ibu[3],ibu[4]),kapsul(p,ibu[4],ibu[5]));}
#else
float ibuD(vec3 p){return 1.;}
#endif
float medan(vec3 p){vec3 q=(vec3(abs(p.x),p.yz)-lo)*uk;return min(max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5))>.5?bayang.x*.65:(texture(medanT,q).r-.35)*bayang.x,ibuD(p));}

#ifdef HEMAT
float matahari(vec3 p,vec3 s,float j){return 1.;}
#else
float matahari(vec3 p,vec3 s,float j){float t=bayang.y*(.6+.8*j),r=1.;for(int i=0;i<10;i++){float d=medan(p+s*t);r=min(r,.5+.5*bayang.w*d/t);if(r<.02||t>.11)break;t+=clamp(d,bayang.z*.35,bayang.z);}r=clamp(r,0.,1.);return r*r*(3.-2.*r);}
#endif

vec3 benjol(vec3 p,vec3 n,float h){vec3 a=dFdx(p),b=dFdy(p),r=cross(b,n),q=cross(n,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*q);return normalize(max(abs(d),1e-12)*n-g);}
vec4 acak(vec2 u){return texture2D(acakT,u);}vec2 UA,UB;float kB;vec4 dua(float k,float g){if(kB<.02)return texture2D(acakT,UA*k+g);if(kB>.98)return texture2D(acakT,UB*k+g);return mix(texture2D(acakT,UA*k+g),texture2D(acakT,UB*k+g),kB);}vec4 lipat(vec2 k,float b){return mix(texture2D(acakT,UA*k,b),texture2D(acakT,UB*k,b),kB);}
void main(){vec3 n=normalize(vN),p=vO,v=normalize(eye-vP);float jenis=floor(vW.a*10.+.5),h=0.,kilap=.04,kasar=.8,tembus=0.,lampu=0.;vec3 w=vW.rgb;
 vec3 a=abs(normalize(vN));UA=vR.xy+vec2(0.,.45*vR.z);UB=vR.zy+vec2(0.,.45*vR.x);kB=smoothstep(-.12,.12,a.x-a.z);vec2 U=kB>.5?UB:UA;float jauh=length(eye-vP);
#ifndef ORANG
 if(jenis<.5){                                                                                    // kulit tangan: petak halus, pori, rona, urat, buku jari, rambut di pergelangan, kuku
  vec4 q=dua(7.,0.),q2=dua(31.,.37),q4=dua(16.,.13);float T=vS.x,D=smoothstep(-.1,.7,vS.y),P1=smoothstep(.2,-.6,vS.y),petak=.62,pori=0.,dk=smoothstep(.00045,.00012,fwidth(U.x)+fwidth(U.y));if(dk>.01){petak=dua(34.,.21).a;pori=smoothstep(.70,.86,dua(52.,.6).g);}
  w*=.90+.20*q.r;w=mix(w,w*vec3(1.07,.90,.86),smoothstep(.40,.78,q.b)*.55);w=mix(w,w*vec3(.97,1.01,.95),smoothstep(.55,.25,q4.b)*.5);w*=1.-(.10*(1.-petak)+.10*pori)*dk;w=mix(w,w*vec3(.72,.60,.54),smoothstep(.80,.92,dua(8.3,.7).g)*.38);
  h=(petak-.6)*.000055*dk-pori*.00004*dk+(q.g-.5)*.00005+(q4.r-.5)*.00010;float rona=0.;
  for(int j=0;j<3;j++){float x=(T-float(j))*.027+(q.r-.5)*.0030,e=exp(-x*x/1.2e-5),l=pow(.5+.5*cos(x*3700.+q.b*9.+q2.r*2.),3.),kj=j==2?1.:.45;if(j==0)kj*=.3;h-=.00011*e*l*D*kj;w*=1.-.17*e*l*D*kj*(.4+q2.r);rona+=e*D;float g=exp(-x*x/1.2e-6)*(j==0?0.:1.);h-=.0002*g*P1;w*=1.-.16*g*P1;}
  w=mix(w,w*vec3(1.02,.85,.80),min(rona,1.)*.50);w=mix(w,w*vec3(1.06,.93,.90),smoothstep(2.45,3.,T)*.8);w=mix(w,w*vec3(1.10,1.04,.99),P1*.55);
  if(dk>.01&&vR.y<.040){vec2 r=vec2(dot(vR.xy,vec2(.95,.31)),dot(vR.xy,vec2(-.31,.95)))/vec2(.0017,.0046),c=floor(r);vec4 a=texture2D(acakT,(c+.5)*.137);vec2 f=fract(r)-.5;float x=f.x-(a.r-.5)*.7-(a.b-.5)*1.1*(f.y+f.y*f.y),l=smoothstep(.085,.03,abs(x))*smoothstep(.5,.30,abs(f.y))*step(.42,a.g)*smoothstep(.040,-.015,vR.y)*(1.-P1)*dk;w*=1.-.42*l;}
  float K=pow(pow(abs(vS.z),2.6)+pow(abs(vS.w),2.6),1./2.6),ka=max(fwidth(K),.03),k=(1.-smoothstep(1.-ka,1.,K))*step(.05,vS.y),tepi=smoothstep(.88,1.,K)*(1.-smoothstep(1.,1.26,K))*step(.05,vS.y);
  w=mix(w,vec3(.80,.615,.53)*(.95+.10*q2.r)*(1.+.010*sin(vS.w*34.+q2.g*2.)),k);w=mix(w,vec3(.86,.77,.68),k*smoothstep(.72,.86,vS.z));w=mix(w,vec3(.85,.70,.62),k*(1.-smoothstep(.40,.60,length(vec2((vS.z+1.02)*1.1,vS.w*.8)))));w*=1.-.42*tepi;h=mix(h,.00020*(1.-smoothstep(.75,1.,K)),k)-.00020*tepi;
  kilap=mix(.036,.055,k);kasar=mix(.68-.12*q4.g-.06*D,.24,k);tembus=1.;
 }else if(jenis<1.5){                                                                             // lengan jaket: anyaman, kerut, jahitan manset
  vec4 q=dua(5.,0.),q3=lipat(vec2(9.,22.),2.);float m=smoothstep(.00055,.00018,fwidth(U.x)+fwidth(U.y));w*=.78+.44*q.r;vec2 y=U*5200.;float an=sin(y.x+y.y);h=(q3.r-.5)*.0026+.00004*an*m;w*=1.+.16*an*m+(q3.g-.5)*.12;w=mix(w,w*1.35+.02,smoothstep(.62,.8,q.b)*.35);
  float j=vS.x;h+=.0007*(smoothstep(.0,.003,j)-smoothstep(.020,.0225,j));float g=smoothstep(.0010,.0004,abs(j-.0185))*step(.35,fract(vS.y*46.));w=mix(w,w*1.9+.03,g*.55);w*=1.-.35*exp(-abs(j-.0215)*900.);w*=mix(.25,1.,smoothstep(-.6,.1,vS.z));kasar=1.;kilap=.02;
 }
#endif
#ifdef ALAT
 if(jenis>2.5){vec4 q=acak(U*(jenis<3.5?60.:26.)),q5=acak(U*5.+.3);float dk=smoothstep(.0006,.00015,fwidth(U.x)+fwidth(U.y)),cerah=smoothstep(.25,.6,vW.g);kasar=vS.w;kilap=.05;h=(q.g-.5)*.00006*step(.3,kasar);w*=.95+.10*acak(U*4.).r;
  if(jenis<3.5){                                                                                  // plastik dipakai lama: debu, bekas pegangan yang licin, baret halus, kotoran di celah tombol
   float debu=smoothstep(.25,.95,q5.r)*(.7+.6*q.r)*smoothstep(.1,.9,normalize(vN*mat3(world)).z),pegang=smoothstep(.060,.095,abs(vR.x))*(.6+.4*q5.b),b1=dk<.01?0.:smoothstep(.93,.99,1.-abs(texture2D(acakT,vec2(U.x*3.+U.y*2.,U.y*41.-U.x*30.)).b-.5)*3.)*smoothstep(.55,.75,q5.b);
   w=mix(w,mix(w,vec3(.62,.58,.50),.5),debu*mix(.14,.05,cerah));w=mix(w,w*vec3(.95,.90,.80),pegang*.35*cerah);w*=1.+b1*dk*mix(.55,-.10,cerah);kasar=clamp(kasar-.16*pegang-.12*b1+.10*debu,.2,1.);
   float titik=smoothstep(.86,.95,acak(U*13.+.7).g)*smoothstep(.45,.7,q5.b);w*=1.-.22*titik*cerah;
   if(vR.z>.0165&&abs(vR.y-.075)<.026&&cerah>.5){vec2 z=vR.xy;float d=min(min(abs(length(z-vec2(.0385,.0666))-.0053),abs(length(z-vec2(.0520,.0611))-.0053)),abs(length(z-vec2(.0255,.0676))-.0051));vec2 s1=abs(z-vec2(-.045,.0621))-vec2(.0079,0.),s2=abs(z-vec2(0.,.0676))-vec2(.0081,0.);d=min(d,min(abs(length(vec2(max(s1.x,0.),s1.y))-.0039),abs(length(vec2(max(s2.x,0.),s2.y))-.0023)));w*=1.-.70*smoothstep(.00042,.00012,d)-.26*exp(-d*700.);}
  }
  if(jenis>5.5&&jenis<6.5){kilap=.50;kasar=.34;}
  if(jenis>6.5&&jenis<7.5){float a=vS.x<.5?1.:vS.x<1.5?step(vS.y,nyala.x)*(nyala.x<.26?nyala.z:1.):nyala.w;lampu=a;w=mix(vS.x>2.5?w:w*.16,w,a);kasar=.6;h=0.;}
  if(jenis>7.5){kilap=.45;kasar=.28;}}
#endif
#ifdef ORANG
 if(jenis<.5){tembus=1.;kasar=.75;kilap=.03;}else if(jenis>7.5){kasar=.4;kilap=.05;}else{w*=.95+.10*dua(2.2,0.).r;kasar=.95;kilap=.02;}
#endif
 if(h!=0.)n=benjol(vP,n,h);
 vec3 s2=vec3(dot(world[0].xyz,world[0].xyz),dot(world[1].xyz,world[1].xyz),dot(world[2].xyz,world[2].xyz)),sl=normalize((sunDir*mat3(world))/s2),nl=normalize(vN*mat3(world));vec3 A=p+nl*bayang.y*1.2;
 float nd=dot(n,sunDir),t=nd>-.35?matahari(A,sl,acak(gl_FragCoord.xy/256.).g):0.,ao=clamp(.5*medan(p+nl*bayang.y*3.)/(bayang.y*3.)+.5*medan(p+nl*bayang.y*8.)/(bayang.y*8.),0.,1.);ao=.30+.70*ao;t*=smoothstep(-.35,.05,dot(normalize(vN),sunDir)+tembus*.2);
 vec3 L=caTerang(n,0.,ao*vT.y);vec3 S=${v3(Su.matahari)}*vT.x;
 vec3 bungkus=vec3(.24,.13,.09)*tembus,f=clamp((nd+bungkus)/(1.+bungkus),0.,1.);f=mix(f,f*f*(3.-2.*f),.25*tembus);L+=S*f*mix(vec3(t),vec3(pow(t,.8),t,t),tembus);L+=tembus*vec3(.075,.045,.035)*(1.-ao)*(.5+.5*S);
 vec3 c=caPasang(w,L);
 vec3 H=normalize(v+sunDir),r=reflect(-v,n);float nv=max(dot(n,v),0.),F=kilap+(1.-kilap)*pow(1.-nv,5.)*(1.-.85*kasar),e=2./max(kasar*kasar*kasar*kasar,.0006)-2.;
 float D=(e+2.)*.125*pow(max(dot(n,H),0.),max(e,1.));c+=S*min(D*kilap,3.)*max(nd,0.)*t*(1.-.35*tembus);
 vec3 R=mix(vec3(.30,.30,.22),pantulLangit(vec3(r.x,abs(r.y),r.z),kasar),smoothstep(-.25,.12,r.y));c=mix(c,R*(.55+.45*vT.y),F*ao*(1.-.65*kasar)*mix(1.,.35,step(4.5,jenis)*step(jenis,5.5)));
#ifdef ORANG
 c=udara(c,vP);
#endif
#ifdef ALAT
 c=mix(c,vW.rgb*vec3(.92,1.02,.98),lampu*.85);
#endif
 gl_FragColor=vec4(c,1.);}`;
  const VL = () =>
    KEPALA() +
    cahayaGL() +
    `attribute vec3 position,normal;attribute vec2 uv,uv2;uniform mat4 world,viewProjection;uniform vec3 tempat;varying vec2 vU,vK;varying vec3 vP,vN;varying float vT;void main(){vec4 w=world*vec4(position,1.);vP=w.xyz;vN=mat3(world)*normal;vU=uv;vK=uv2;vT=caTeduh(tempat,vec3(0.,1.,0.));gl_Position=viewProjection*w;}`;
  const FL = () =>
    KEPALA() +
    udaraGL() +
    `varying vec2 vU,vK;varying vec3 vP,vN;varying float vT;uniform sampler2D umpanT,tulisT,acakT;
void main(){vec3 v=normalize(eye-vP),n=normalize(vN),r=reflect(-v,n),c;float nv=max(dot(n,v),0.),F=.045+.95*pow(1.-nv,5.);
 if(vK.x<.5){vec2 m=(vU-.5)*vec2(.1500,.0710),q=abs(m)-vec2(.0722,.0334)+.0062;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.0062,a=fwidth(d);{vec2 k=abs(m)-vec2(.0750,.0355)+.0082;if(length(max(k,0.))>.0082)discard;}vec2 u=m/vec2(.1444,.0668)+.5;vec4 t=texture2D(tulisT,vec2(u.x,1.-(1.-u.y)*.4673077));
  c=mix(texture2D(umpanT,u).rgb,t.rgb,t.a);c=mix(c,vec3(.012,.013,.016),smoothstep(-a,a,d));c=mix(c,vec3(.01),1.-smoothstep(.0016,.0019,length(m-vec2(-.0692,0.))));}
 else{vec4 t=texture2D(tulisT,vU);c=mix(vec3(.030,.036,.040),t.rgb,t.a);F*=.8;}
 float noda=.75+.5*acak(vP);vec3 R=pantulLangit(vec3(r.x,abs(r.y),r.z),.1);R=mix(vec3(.34,.33,.27),R,smoothstep(-.1,.2,r.y));c=c*(1.-F)+R*F*noda;c+=${v3(Su.matahari)}*vT*min(pow(max(dot(r,sunDir),0.),900.)*3.+pow(max(dot(r,sunDir),0.),60.)*.10,1.4);gl_FragColor=vec4(c,1.);}`.replace(
      'acak(vP)',
      'texture2D(acakT,vU*vec2(1.3,.6)).r',
    );
  const VB = () =>
    KEPALA() +
    cahayaGL() +
    `attribute vec3 position;attribute vec2 uv;uniform mat4 viewProjection;varying vec2 vU;varying vec3 vP;varying float vT;void main(){vU=uv;vP=position;vT=caTeduh(position+vec3(0.,.3,0.),vec3(0.,1.,0.));gl_Position=viewProjection*vec4(position,1.);}`;
  const FB = () =>
    KEPALA() +
    `varying vec2 vU;varying vec3 vP;varying float vT;uniform sampler2D bentukT;uniform vec4 pilih;uniform vec3 kaki;
float ambil(float k,vec2 u){vec2 c=vec2(mod(k,8.),floor(k/8.));return texture2D(bentukT,(c+clamp(u,vec2(.01),vec2(.99)))/vec2(8.,2.)).r;}
float isi(vec2 u){return mix(ambil(pilih.x,u),ambil(pilih.y,u),pilih.z);}

#ifdef HEMAT
void main(){float s=length(vP.xz-kaki.xz),a=isi(vU)*smoothstep(0.,.03,min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y)));gl_FragColor=vec4(vec3(.05,.055,.05),max(a*.66*vT,.55*exp(-s*s*22.)));}
#else
void main(){float b=.012+.075*vU.y,a=.28*isi(vU);for(int i=0;i<6;i++){float t=float(i)*1.0472;a+=.12*isi(vU+vec2(cos(t),sin(t)*pilih.w)*b);}float s=length(vP.xz-kaki.xz);a*=smoothstep(0.,.03,min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y)));a=max(a*.66*vT,.55*exp(-s*s*22.));gl_FragColor=vec4(vec3(.05,.055,.05),a);}
#endif
`;

  function pasang({ scene, cam, engine, K, D, tinggi, kelas, penghalang, mulai, tempat, sunDir, sembunyi }) {
    // tempat = [x, z] tetap dari paket; tanpa itu dicari di belakang mulai
    // ---------- tempat berdiri: pematang terdekat di belakang titik mulai yang lapang ----------
    const lapang = (x, z) => {
      const y = tinggi(x, z);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          r = i ? 1.6 : 0;
        const h = penghalang(x + Math.cos(a) * r, z + Math.sin(a) * r, y + 3);
        if (h > y + 0.3) return false;
      }
      return true;
    };
    const datar = (x, z) =>
      Math.max(
        ...[
          [0.5, 0],
          [-0.5, 0],
          [0, 0.5],
          [0, -0.5],
        ].map(([a, b]) => Math.abs(tinggi(x + a, z + b) - tinggi(x, z))),
      );
    let dx = mulai[0],
      dz = mulai[1] + 6,
      baik = 1e9;
    if (tempat) [dx, dz] = tempat;
    else
      for (let r = 5; r < 34; r += 0.5)
        for (let a = -1.2; a <= 1.2; a += 0.08) {
          const x = mulai[0] + Math.sin(a) * r,
            z = mulai[1] + Math.cos(a) * r,
            n =
              Math.abs(r - 9) * 0.25 +
              Math.abs(a) * 2 +
              datar(x, z) * 14 +
              (!kelas || kelas(x, z) === 2 ? 0 : 6);
          if (n < baik && lapang(x, z)) {
            baik = n;
            dx = x;
            dz = z;
          }
        }
    const kaki = tinggi(dx, dz),
      mata = new V(dx, kaki + 1.62, dz);

    // ---------- bahan ----------
    const C = window.Tempat && Tempat.modul && Tempat.modul.cahaya,
      eye = new V(),
      S3 = new V(...sunDir).normalize(),
      tempatV = new V(dx, kaki + 1.25, dz),
      g0 = new V(),
      g1 = new V(),
      kepalaV = new B.Vector4(),
      tekanV = new B.Vector4(),
      putarV = new B.Vector4(),
      nyalaV = new B.Vector4(1, 4, 1, 0),
      Kt = B.Constants;
    const SER = ['world', 'viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'tempat'],
      bahan = (nama, vs, fs, at, un, sm, def = [], bening = false) => {
        const m = new B.ShaderMaterial(
          'pemain-' + nama,
          scene,
          { vertexSource: vs, fragmentSource: fs },
          {
            attributes: at,
            uniforms: [...SER, ...un],
            samplers: sm,
            defines: def,
            needAlphaBlending: bening,
          },
        );
        m.setVector3('eye', eye);
        m.setVector3('sunDir', S3);
        m.setVector3('tempat', tempatV);
        m.setColor3('kabut', new B.Color3(...Su.kabut));
        for (const k of ['haze', 'fogD', 'fogK']) m.setFloat(k, Su[k]);
        m.sideOrientation = B.Material.CounterClockWiseSideOrientation;
        m.onError = (e, x) => console.error('shader pemain', nama, x);
        if (C) C.ikat(m);
        return m;
      };
    scene.onBeforeRenderObservable.add(() => {
      const c = scene.activeCamera;
      if (c) eye.copyFrom(c.globalPosition);
    });
    // bising berulang: r awan halus, g butir pori, b awan lain
    const acakT = (() => {
      const n = 256,
        o = new Uint8Array(n * n * 4);
      let s = 77;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
        lapis = u => {
          const a = new Float32Array(u * u).map(r),
            F = new Float32Array(n * n);
          for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
              const X = (x / n) * u,
                Y = (y / n) * u,
                i = X | 0,
                j = Y | 0,
                f = X - i,
                g = Y - j,
                p = f * f * (3 - 2 * f),
                q = g * g * (3 - 2 * g),
                k = (a, b) => (a % u) + (b % u) * u;
              F[y * n + x] =
                (a[k(i, j)] * (1 - p) + a[k(i + 1, j)] * p) * (1 - q) +
                (a[k(i, j + 1)] * (1 - p) + a[k(i + 1, j + 1)] * p) * q;
            }
          return F;
        };
      // a = petak kulit: garis di antara sel tak beraturan (jarak ke sel terdekat kedua dikurangi terdekat), 40 sel per ubin
      const PT = (() => {
        const u = 40,
          X = new Float32Array(u * u).map(r),
          Y = new Float32Array(u * u).map(r),
          a = new Uint8Array(n * n);
        for (let y = 0; y < n; y++)
          for (let x = 0; x < n; x++) {
            const px = (x / n) * u,
              py = (y / n) * u,
              cx = px | 0,
              cy = py | 0;
            let d1 = 9,
              d2 = 9;
            for (let j = -1; j < 2; j++)
              for (let i = -1; i < 2; i++) {
                const k = ((cx + i + u) % u) + ((cy + j + u) % u) * u,
                  d = Math.hypot(cx + i + X[k] - px, cy + j + Y[k] - py);
                if (d < d1) {
                  d2 = d1;
                  d1 = d;
                } else if (d < d2) d2 = d;
              }
            a[y * n + x] = 255 * jepit((d2 - d1) * 2.6, 0, 1);
          }
        return a;
      })();
      const A = [4, 8, 16, 32, 64].map(lapis),
        E = [6, 13, 27].map(lapis),
        G = [64, 128].map(lapis);
      for (let i = 0; i < n * n; i++) {
        o[i * 4] =
          255 *
          jepit(
            (A[0][i] * 0.36 + A[1][i] * 0.27 + A[2][i] * 0.19 + A[3][i] * 0.11 + A[4][i] * 0.07 - 0.5) * 1.7 +
              0.5,
            0,
            1,
          );
        o[i * 4 + 1] = 255 * (G[0][i] * 0.5 + G[1][i] * 0.5);
        o[i * 4 + 2] = 255 * jepit((E[0][i] * 0.5 + E[1][i] * 0.3 + E[2][i] * 0.2 - 0.5) * 1.8 + 0.5, 0, 1);
        o[i * 4 + 3] = PT[i];
      }
      const t = new B.RawTexture(
        o,
        n,
        n,
        Kt.TEXTUREFORMAT_RGBA,
        scene,
        true,
        false,
        Kt.TEXTURE_TRILINEAR_SAMPLINGMODE,
      );
      t.wrapU = t.wrapV = 1;
      t.anisotropicFilteringLevel = 4;
      return t;
    })();
    // medan jarak ke tekstur 3D satu saluran, separuh kanan saja (kirinya cermin)
    const medan3 = (f, lo, hi, h, jangkau) => {
      const n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1),
        v = kisi(f, lo, n, h, jangkau * 0.65),
        o = new Uint8Array(v.length);
      for (let i = 0; i < v.length; i++) o[i] = 255 * jepit(v[i] / jangkau + 0.35, 0, 1);
      const t = new B.RawTexture3D(
        o,
        n[0],
        n[1],
        n[2],
        Kt.TEXTUREFORMAT_R,
        scene,
        false,
        false,
        Kt.TEXTURE_BILINEAR_SAMPLINGMODE,
      );
      t.wrapU = t.wrapV = t.wrapR = 0;
      return { t, lo: new V(...lo.map(v => v - h / 2)), uk: new V(...n.map(k => 1 / (k * h))) };
    };
    const AT = ['position', 'normal', 'warna', 'sifat', 'gerak'],
      UN = ['lo', 'uk', 'bayang', 'geser0', 'geser1', 'kepala', 'tekan', 'putar', 'nyala', 'tulang', 'ibu'],
      bentuk = (nama, def, md, by) => {
        const m = bahan(nama, VS(), FS(), AT, UN, ['medanT', 'acakT'], def);
        m.setTexture('medanT', md.t);
        m.setTexture('acakT', acakT);
        m.setVector3('lo', md.lo);
        m.setVector3('uk', md.uk);
        m.setVector4('bayang', by);
        m.setVector3('geser0', g0);
        m.setVector3('geser1', g1);
        m.setVector4('kepala', kepalaV);
        m.setVector4('tekan', tekanV);
        m.setVector4('putar', putarV);
        m.setVector4('nyala', nyalaV);
        return m;
      };

    // ---------- tangan kanan (x > 0), yang kiri cerminnya. z ke arah mata ----------
    // jari: [letak x,y,z, jari-jari] di tiap sendi, lalu arah punggung jari dan ukuran kuku. Ibu jari dari pangkal telapak (CMC), buku (MCP), ruas (IP), bantalan di atas stik
    const U3 = v => {
        const l = Math.hypot(...v) || 1;
        return v.map(q => q / l);
      },
      kur = (a, b) => a.map((v, i) => v - b[i]),
      dt3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
      kali = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const JARI = [
      {
        t: [
          [0.1175, 0.019, 0.009, 0.013],
          [0.1075, 0.064, 0.0262, 0.0104],
          [0.0868, 0.092, 0.0412, 0.0092],
          [0.0598, 0.1003, 0.0424, 0.008],
        ],
        u: [0.22, 0.2, 0.95],
        h: 0.0086,
        l: 0.0066,
      },
      {
        t: [
          [0.107, 0.088, -0.029, 0.0112],
          [0.0965, 0.119, -0.044, 0.0092],
          [0.0745, 0.133, -0.0405, 0.0081],
          [0.056, 0.1384, -0.0125, 0.007],
        ],
        u: [0.35, 0.85, -0.4],
        h: 0.006,
        l: 0.005,
      },
      {
        t: [
          [0.11, 0.069, -0.037, 0.0114],
          [0.09, 0.0775, -0.06, 0.0095],
          [0.066, 0.0785, -0.0515, 0.0083],
          [0.047, 0.077, -0.031, 0.0073],
        ],
        u: [0.6, 0, -0.8],
        h: 0.006,
        l: 0.005,
      },
      {
        t: [
          [0.1095, 0.05, -0.04, 0.0109],
          [0.09, 0.0555, -0.062, 0.009],
          [0.067, 0.057, -0.0525, 0.0079],
          [0.051, 0.058, -0.033, 0.0069],
        ],
        u: [0.6, 0, -0.8],
        h: 0.0056,
        l: 0.0047,
      },
      {
        t: [
          [0.1065, 0.032, -0.037, 0.0098],
          [0.089, 0.035, -0.056, 0.0079],
          [0.07, 0.037, -0.048, 0.0069],
          [0.0575, 0.039, -0.031, 0.006],
        ],
        u: [0.6, 0, -0.8],
        h: 0.0045,
        l: 0.0038,
      },
    ];
    for (const j of JARI) {
      const n = j.t.length,
        a = j.t[n - 2],
        b = j.t[n - 1];
      j.c = [0, 1, 2].map(i => j.t.reduce((a, t) => a + t[i], 0) / n);
      j.R = Math.max(...j.t.map(t => pj(t[0] - j.c[0], t[1] - j.c[1], t[2] - j.c[2]) + t[3]));
      j.ax = U3(kur(b.slice(0, 3), a));
      const tegak = (u, x) => U3(u.map((v, i) => v - dt3(u, x) * x[i]));
      j.up = tegak(j.u, j.ax);
      j.sm = kali(j.ax, j.up);
      j.k = [0, 1, 2].map(i => b[i] + j.ax[i] * b[3] * 0.02 + j.up[i] * b[3] * 0.1);
      j.ruas = j.t.slice(1).map((q, i) => {
        const p = j.t[i],
          x = U3(kur(q.slice(0, 3), p));
        return { a: p, b: q, up: tegak(j.u, x), x, l: Math.hypot(...kur(q.slice(0, 3), p)) };
      });
    }
    // batang dipipihkan searah u (f < 1 = lebih tipis)
    function pipih(x, y, z, a, b, u, f) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        px = x - a[0],
        py = y - a[1],
        pz = z - a[2],
        t = jepit((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
      let qx = px - dx * t,
        qy = py - dy * t,
        qz = pz - dz * t;
      const k = (qx * u[0] + qy * u[1] + qz * u[2]) * (1 / f - 1);
      qx += u[0] * k;
      qy += u[1] * k;
      qz += u[2] * k;
      const r = a[3] + (b[3] - a[3]) * t,
        l = pj(qx, qy, qz);
      return (
        (l - r) *
        (f < 1 && l > 1e-6 ? 1 - (1 - f) * Math.min(1, Math.abs(qx * u[0] + qy * u[1] + qz * u[2]) / l) : 1)
      );
    }
    const geser3 = (p, u, d, r) => [p[0] + u[0] * d, p[1] + u[1] * d, p[2] + u[2] * d, r],
      diantara = (a, b, t, r) => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
        r,
      ];
    // tiap ruas: pinggang sedikit ramping, sendi menonjol di punggung, daging di sisi telapak, ujung pipih tempat kuku
    for (const j of JARI)
      for (const [i, q] of j.ruas.entries()) {
        const r0 = q.a[3],
          r1 = q.b[3],
          akhir = i === j.ruas.length - 1;
        q.bagian =
          i === 0 && j === JARI[0]
            ? []
            : akhir
              ? [
                  [geser3(q.a, q.up, -0.0002, r0 * 0.97), geser3(q.b, q.up, 0.0002, r1 * 0.97), 0.8],
                  [
                    diantara(geser3(q.a, q.up, -0.0012, 0), geser3(q.b, q.up, -0.0012, 0), 0.42, r1 * 0.98),
                    geser3(q.b, q.up, -0.0008, r1 * 0.9),
                    0.92,
                  ],
                ]
              : [
                  [q.a, diantara(q.a, q.b, 0.5, (r0 + r1) * 0.468), 0.93],
                  [diantara(q.a, q.b, 0.5, (r0 + r1) * 0.468), q.b, 0.93],
                  [
                    diantara(
                      geser3(q.a, q.up, -0.0022, 0),
                      geser3(q.b, q.up, -0.0022, 0),
                      0.3,
                      (r0 + r1) * 0.43,
                    ),
                    diantara(
                      geser3(q.a, q.up, -0.0022, 0),
                      geser3(q.b, q.up, -0.0022, 0),
                      0.7,
                      (r0 + r1) * 0.42,
                    ),
                    1,
                  ],
                ];
      }
    const jariD = (x, y, z, j) => {
      let d = 1;
      for (const q of j.ruas)
        for (const [a, b, f] of q.bagian) d = lebur(d, pipih(x, y, z, a, b, q.up, f), 0.0035);
      for (let i = j === JARI[0] ? 1 : 0; i < j.t.length - 1; i++) {
        const p = j.t[i],
          u = j.ruas[i].up;
        d = lebur(
          d,
          pj(x - p[0] - u[0] * 0.0008, y - p[1] - u[1] * 0.0008, z - p[2] - u[2] * 0.0008) -
            p[3] * (i ? 1.0 : 0.98),
          0.004,
        );
      }
      const q = (x - j.k[0]) * j.up[0] + (y - j.k[1]) * j.up[1] + (z - j.k[2]) * j.up[2],
        b = j.t[j.t.length - 1],
        o = q - b[3] * 0.6 - 0.03 * halus(1.1, 3.0, pj(x - b[0], y - b[1], z - b[2]) / b[3]);
      return -lebur(-d, -o, 0.0024); // bantalan kuku rata
    };
    // telapak: tulang telapak pipih, daging pangkal ibu jari, selaput antara ibu jari dan telunjuk, urat, pergelangan pipih, tulang pergelangan
    const W0 = [0.127, 0.001, 0.001, 0.0268],
      LENGAN = [0.156, -0.093, 0.04, 0.03],
      uW = U3([0.8, 0.22, -0.3]),
      IB = JARI[0].t,
      uI = U3([0.62, 0.02, 0.78]),
      BUKU = JARI.slice(1).map(j => j.t[0]);
    const TULANG = BUKU.map((b, i) => [
        [W0[0] - 0.002 + i * 0.0002, W0[1] + 0.01 - i * 0.004, W0[2] - 0.004 - i * 0.006, 0.0128],
        [b[0] - 0.0008, b[1], b[2], b[3] * 1.04],
      ]),
      URAT = [
        [geser3(IB[0], uI, 0.0112, 0.003), geser3(IB[1], uI, 0.0086, 0.0021)],
        [[W0[0] - 0.006, W0[1] + 0.004, W0[2] + 0.0215, 0.003], geser3(IB[0], uI, 0.0112, 0.003)],
      ];
    const NADI = [];
    function tapak(x, y, z) {
      let d = pipih(x, y, z, W0, LENGAN, uW, 0.74);
      d = lebur(d, pj(x - 0.1235, y + 0.004, z - 0.0225) - 0.006, 0.01);
      for (let i = 0; i < 4; i++) d = lebur(d, batang(x, y, z, TULANG[i][0], TULANG[i][1]), 0.01);
      d = lebur(d, batang(x, y, z, [0.104, 0.078, -0.022, 0.012], [0.103, 0.04, -0.026, 0.0135]), 0.01); // bantalan telapak menempel di gagang
      d = lebur(d, batang(x, y, z, IB[0], IB[1]), 0.012);
      d = lebur(d, batang(x, y, z, [0.115, 0.02, 0.0, 0.0165], [0.1035, 0.05, 0.011, 0.0112]), 0.012); // ibu jari dan dagingnya
      d = lebur(d, batang(x, y, z, [0.109, 0.052, 0.0085, 0.0088], [0.1085, 0.079, -0.0175, 0.0086]), 0.013);
      d = lebur(d, batang(x, y, z, [0.113, 0.04, 0.004, 0.0105], [0.1115, 0.068, -0.02, 0.0098]), 0.012); // selaput
      for (const u of URAT) d = lebur(d, batang(x, y, z, u[0], u[1]), 0.0045);
      for (const u of NADI) d = lebur(d, batang(x, y, z, u[0], u[1]), 0.0055);
      return d;
    }
    // pembuluh di punggung tangan dan pergelangan: titik-titik kasarnya dijatuhkan ke permukaan, lalu sedikit terbenam
    {
      const jatuh = p => {
        p = p.slice();
        for (let i = 0; i < 6; i++) {
          const e = 0.001,
            d = tapak(...p),
            n = U3([
              tapak(p[0] + e, p[1], p[2]) - tapak(p[0] - e, p[1], p[2]),
              tapak(p[0], p[1] + e, p[2]) - tapak(p[0], p[1] - e, p[2]),
              tapak(p[0], p[1], p[2] + e) - tapak(p[0], p[1], p[2] - e),
            ]);
          p = p.map((v, i) => v - n[i] * (d + 0.0011));
        }
        return [...p, 0.0014];
      };
      const A = [
        [
          [0.152, -0.074, 0.062],
          [0.143, -0.05, 0.047],
          [0.136, -0.026, 0.036],
          [0.134, -0.004, 0.024],
          [0.129, 0.014, 0.017],
          [0.127, 0.034, 0.004],
          [0.124, 0.052, -0.008],
          [0.122, 0.068, -0.022],
        ],
        [
          [0.136, -0.026, 0.036],
          [0.142, -0.01, 0.012],
          [0.137, 0.012, -0.004],
          [0.131, 0.032, -0.018],
          [0.127, 0.046, -0.03],
        ],
        [
          [0.129, 0.014, 0.017],
          [0.1235, 0.03, 0.02],
          [0.1185, 0.046, 0.024],
        ],
      ].map(l => l.map(jatuh));
      for (const l of A) for (let i = 0; i < l.length - 1; i++) NADI.push([l[i], l[i + 1]]);
    }
    const tangan = (x, y, z) => {
      const p = tapak(x, y, z);
      let d = p;
      for (const j of JARI) {
        if (pj(x - j.c[0], y - j.c[1], z - j.c[2]) - j.R > Math.min(d, 0.02) + 0.012) continue;
        const f = jariD(x, y, z, j);
        d = Math.min(d, lebur(p, f, j === JARI[0] ? 0.0085 : 0.0065));
        d = lebur(d, f, 0.0012);
      }
      return d;
    };
    // yang tersimpan di medan bayangan: tanpa dua ruas ibu jari, karena itu bergerak dan dihitung sendiri di shader (ibu)
    const tanganDiam = (x, y, z) => {
      let d = tapak(x, y, z);
      for (const j of JARI) {
        if (j === JARI[0] || pj(x - j.c[0], y - j.c[1], z - j.c[2]) - j.R > d) continue;
        d = Math.min(d, jariD(x, y, z, j));
      }
      return d;
    };
    const manset = (() => {
      const a = [0.1395, -0.034, 0.0215],
        b = [0.215, -0.294, 0.12],
        l = pj(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        ax = a.map((v, i) => (b[i] - v) / l);
      return {
        a,
        ax,
        f(x, y, z) {
          const px = x - a[0],
            py = y - a[1],
            pz = z - a[2],
            t = px * ax[0] + py * ax[1] + pz * ax[2],
            qx = px - ax[0] * t,
            qy = py - ax[1] * t,
            qz = pz - ax[2] * t,
            r = pj(qx, qy, qz),
            s = Math.max(t, 0),
            W = Math.atan2(qz, qx),
            ker =
              (0.0026 * Math.sin(s * 190 + 1.7 * Math.sin(W * 2 + s * 30) + 1.1 * Math.sin(W * 3)) +
                0.0014 * Math.sin(s * 88 - W * 2 + 2 * Math.sin(W + s * 40))) *
                halus(0.022, 0.06, s) +
              0.0012 * Math.sin(W * 3 + 1) * halus(0.05, 0.0, s),
            d = (r - 0.033 - s * 0.075 + ker - 0.0013 * Math.exp(-((s - 0.01) ** 2) / 9e-5)) * 0.88;
          return -lebur(-d, t, 0.004);
        },
      };
    })();
    // G.gerak = [kode, bobot]: kode = 10 x (1 ibu jari kanan, 2 kiri, 3 telunjuk kanan, 4 kiri) + letak sepanjang jari (0 pangkal, 1 buku, 2 sendi, 3 ujung)
    const G = new Jaring(),
      KULIT = [0.735, 0.58, 0.462, 0],
      isiTangan = (p, n) => {
        let m = 1,
          J = null,
          m0 = 1,
          T0 = 0;
        for (const j of JARI) {
          const d = jariD(p[0], p[1], p[2], j);
          if (d < m) {
            m = d;
            J = j;
          }
        }
        const sepanjang = j => {
          let T = 0,
            b = 1;
          for (let i = 0; i < j.t.length - 1; i++) {
            const a = j.t[i],
              c = j.t[i + 1],
              e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
              t = ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1] + (p[2] - a[2]) * e[2]) / dt3(e, e),
              q = jepit(t, 0, 1),
              d = pj(p[0] - a[0] - e[0] * q, p[1] - a[1] - e[1] * q, p[2] - a[2] - e[2] * q);
            if (d < b) {
              b = d;
              T = i + (i ? q : Math.min(t, 1));
            }
          }
          return [T, b];
        };
        const [T1, d1] = sepanjang(JARI[0]),
          dI = Math.min(m, d1 - 0.0135);
        if (J !== JARI[0] && T1 < 1.25 && d1 - 0.014 < m) J = JARI[0];
        let [T] = sepanjang(J);
        const j0 = J === JARI[0],
          dekat = j0 && T < 1.3 ? Math.min(m, d1 - 0.0135) : m;
        const D = dt3(n, J.up),
          q = kur(p, J.k),
          jau = dt3(q, J.ax) < -0.03 || m > 0.003,
          ku = jau ? -4 : (dt3(q, J.ax) / J.h) * 1.1,
          kv = jau ? 4 * Math.sign(dt3(q, J.sm)) : dt3(q, J.sm) / J.l,
          lp = 1 - halus(0.001, 0.011, dekat),
          Ts = 0.5 + (T - 0.5) * (1 - halus(0.001, 0.009, m));
        let g = [0, 0];
        if (j0 || (T1 > 0.05 && d1 < 0.03)) {
          const t = j0 ? T : Math.min(T1, 1.2);
          g = [10 + jepit(t, 0, 3), j0 && T > 1.3 ? 1 : 1 - halus(0.0125, 0.029, d1)];
        } else if (J === JARI[1]) g = [30 + jepit(T, 0, 3), lp];
        return [KULIT, [Ts, D * (j0 && T < 1 ? 1 : lp), ku, kv], g];
      };
    const HT = window.Mutu && Mutu.p.hp ? 0.0032 : 0.0025;
    G.medan(
      (x, y, z) => {
        const d = tangan(x, y, z),
          t = (x - 0.1475) * manset.ax[0] + (y + 0.063) * manset.ax[1] + (z - 0.033) * manset.ax[2];
        return Math.max(d, t);
      },
      [0.036, -0.11, -0.08],
      [0.195, 0.158, 0.06],
      HT,
      isiTangan,
      tangan,
    );
    G.medan(
      (x, y, z) => Math.max(manset.f(x, y, z), -0.246 - y),
      [0.09, -0.252, -0.022],
      [0.265, -0.004, 0.168],
      0.0036,
      (p, n) => {
        const q = p.map((v, i) => v - manset.a[i]),
          t = q[0] * manset.ax[0] + q[1] * manset.ax[1] + q[2] * manset.ax[2];
        return [
          [0.215, 0.27, 0.345, 0.1],
          [
            t,
            Math.atan2(q[2] - manset.ax[2] * t, q[0] - manset.ax[0] * t),
            n[0] * manset.ax[0] + n[1] * manset.ax[1] + n[2] * manset.ax[2],
            0,
          ],
          [0, 0],
        ];
      },
      manset.f,
    );
    {
      const n = G.p.length / 3,
        m = G.ix.length;
      for (let i = 0; i < n; i++)
        G.titik(
          [-G.p[i * 3], G.p[i * 3 + 1], G.p[i * 3 + 2]],
          [-G.n[i * 3], G.n[i * 3 + 1], G.n[i * 3 + 2]],
          [G.w[i * 4], G.w[i * 4 + 1], G.w[i * 4 + 2], G.w[i * 4 + 3]],
          [G.s[i * 4], G.s[i * 4 + 1], G.s[i * 4 + 2], G.s[i * 4 + 3]],
          [G.g[i * 2] ? G.g[i * 2] + 10 : 0, G.g[i * 2 + 1]],
        );
      for (let i = 0; i < m; i += 3) G.ix.push(G.ix[i] + n, G.ix[i + 2] + n, G.ix[i + 1] + n);
    }

    // ---------- gerak jari: ibu jari bertulang tiga (telapak, dua ruas) yang ujungnya dituju, telunjuk berputar di bukunya ----------
    const tulang = new Float32Array(16 * 8),
      ibu = new Float32Array(4 * 6),
      TANGAN = [1, -1].map((sisi, k) => {
        const cermin = p => [p[0] * sisi, p[1], p[2]],
          P = JARI[0].t.map(cermin),
          L = [0, 1, 2].map(i => Math.hypot(...kur(P[i + 1], P[i]))),
          Q = JARI[1].t.map(cermin),
          lq = Math.hypot(...kur(Q[3], Q[0]));
        // matriks (kolom demi kolom) yang memutar kerangka [x, y] ke [x2, y2] di sekitar a lalu menaruhnya di b
        const taruh = (o, a, x, y, b, x2, y2) => {
          const z = kali(x, y),
            z2 = kali(x2, y2);
          for (let c = 0; c < 3; c++)
            for (let r = 0; r < 3; r++) tulang[o + c * 4 + r] = x2[r] * x[c] + y2[r] * y[c] + z2[r] * z[c];
          for (let r = 0; r < 3; r++)
            tulang[o + 12 + r] =
              b[r] - (tulang[o + r] * a[0] + tulang[o + 4 + r] * a[1] + tulang[o + 8 + r] * a[2]);
          tulang[o + 15] = 1;
        };
        const tegak = (v, x) => U3(v.map((q, i) => q - dt3(v, x) * x[i])),
          x0 = U3(kur(P[3], P[1])),
          h0 = tegak(kur(P[2], P[1]), x0),
          X = [0, 1, 2].map(i => U3(kur(P[i + 1], P[i]))),
          samping = kali(x0, h0),
          Y = X.map(x => tegak(kali(samping, x), x)),
          xq = U3(kur(Q[3], Q[0])),
          yq = tegak([0, 0, 1], xq);
        return {
          sisi,
          ujung: P[3],
          telunjuk: Q[3],
          ibu(T) {
            const e = kur(T, P[3]);
            let m = [0, 1, 2].map(i => P[1][i] + e[i] * 0.2);
            const panjang = (L[1] + L[2]) * 0.985;
            for (let u = 0; u < 3; u++) {
              const v = kur(T, m),
                d = Math.hypot(...v),
                k = Math.max(0, d - panjang) / d;
              m = m.map((q, i) => q + v[i] * k);
              const w = U3(kur(m, P[0]));
              m = P[0].map((q, i) => q + w[i] * L[0]);
            }
            const v = kur(T, m),
              d = Math.min(Math.hypot(...v), panjang),
              x = U3(v),
              h = tegak(
                h0.map((q, i) => q - dt3(h0, x0) * x[i]),
                x,
              ),
              a = (L[1] * L[1] - L[2] * L[2] + d * d) / (2 * d),
              t = Math.sqrt(Math.max(0, L[1] * L[1] - a * a)),
              s = m.map((q, i) => q + x[i] * a + h[i] * t),
              uj = m.map((q, i) => q + x[i] * d),
              X2 = [U3(kur(m, P[0])), U3(kur(s, m)), U3(kur(uj, s))],
              sm = kali(x, h),
              Y2 = X2.map(q => tegak(kali(sm, q), q)),
              A = [P[0], m, s];
            for (let i = 0; i < 3; i++) taruh(16 * (k * 3 + i), P[i], X[i], Y[i], A[i], X2[i], Y2[i]);
            const o = k * 12,
              R = JARI[0].t;
            for (const [i, q, r] of [
              [0, m, R[1][3]],
              [1, s, R[2][3]],
              [2, uj, R[3][3]],
            ]) {
              ibu[o + i * 4] = q[0];
              ibu[o + i * 4 + 1] = q[1];
              ibu[o + i * 4 + 2] = q[2];
              ibu[o + i * 4 + 3] = r - 0.0012;
            }
          },
          telunjukKe(T) {
            const x = U3(kur(T, Q[0]));
            taruh(16 * (6 + k), Q[0], xq, yq, Q[0], x, tegak(yq, x));
          },
        };
      });
    for (const t of TANGAN) {
      t.ibu(t.ujung);
      t.telunjukKe(t.telunjuk);
    }
    const tulangM = Array.from({ length: 8 }, () => new B.Matrix()),
      ibuA = Array.from(ibu);
    let kirimJari = () => {};

    // ---------- remote dan HP ----------
    const akar = new B.TransformNode('pemain-remote', scene);
    akar.parent = cam;
    // bentuk kasar remote untuk bayangan dan gelap sentuh (separuh kanan)
    const alatD = (x, y, z) =>
      Math.min(
        Math.max(
          kotak(x, y, z, 0, 0.089, -0.0005, 0.0855, 0.036, 0.0175, 0.014),
          Math.min(0.0205 - pj(x - 0.056, y - 0.0996), z - 0.0085) * -1 < 0
            ? Math.min(0.0205 - pj(x - 0.056, y - 0.0996), z - 0.0085)
            : -1,
        ),
        pj(x - 0.056, y - 0.0996, z - 0.0075) - 0.0095,
        kotak(x, y, z, 0, 0, 0, 0.0772, 0.0377, 0.0042, 0.003),
        batang(x, y, z, [0.06, 0.11, -0.008, 0.0135], [0.0705, 0.087, -0.016, 0.016]),
        batang(x, y, z, [0.0705, 0.087, -0.016, 0.016], [0.0765, 0.056, -0.0195, 0.0165]),
        batang(x, y, z, [0.071, 0.14, -0.0147, 0.0045], [0.088, 0.194, -0.0147, 0.005]),
        batang(x, y, z, [0.056, 0.0996, 0.012, 0.0024], [0.056, 0.0996, 0.0255, 0.0068]),
        kotak(x, y, z, 0, 0.028, -0.011, 0.033, 0.023, 0.003, 0.002),
      );
    const mTangan = medan3(
        (x, y, z) => Math.min(tanganDiam(x, y, z), manset.f(x, y, z), alatD(x, y, z)),
        [0, -0.095, -0.08],
        [0.182, 0.18, 0.066],
        0.003,
        0.04,
      ),
      byT = new B.Vector4(0.04, 0.0016, 0.011, 9);
    // Remote Sirip (aset/modul/remote-sirip.js, model milik pemilik proyek). Hanya berisi yang berguna: dua stik, roda kiri = gimbal, tombol bahu kanan = foto, sakelar geser = mode C N S, tombol panah = lepas landas atau mendarat, tombol rumah = pulang, tombol merah = rem.
    // Semuanya bergerak dari keadaan terbang sebenarnya dan bisa ditekan dengan tetikus atau jari (TEKAN di bawah). Empat lampu = baterai. Layar kecil dan huruf C N S digambar di tulis().
    const R = new Jaring(),
      ks = k => () => [0, 0, 0, k];
    R.lempeng(0.1545, 0.0755, 0.0085, 0.0105, 0.003, [0.2, 0.205, 0.215, 0.8], { sifat: ks(0.3) });
    {
      const M = window.RemoteSirip,
        buka = (t, C) => new C(Uint8Array.from(atob(t), c => c.charCodeAt(0)).buffer),
        p = buka(M.p, Int16Array),
        n = buka(M.n, Int8Array),
        ix = buka(M.ix, Uint16Array),
        a0 = R.p.length / 3,
        BAHAN = {
          Shell: [0.3, 0.46],
          ShellDark: [0.3, 0.6],
          Rubber: [0.3, 0.9],
          Accent: [0.3, 0.58],
          Metal: [0.6, 0.3],
          Glass: [0.8, 0.3],
          ScreenLight: [0.7, 0],
        };
      for (const [nama, bhn, awal, jml, X, Y, Z] of M.bagian) {
        const h = parseInt(M.warna[bhn].slice(1), 16),
          [jn, kasar] = BAHAN[bhn],
          w = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255, jn],
          sifat = [0, 0, 0, kasar],
          stik = nama === 'Stick_L' ? -1 : nama === 'Stick_R' ? 1 : 0;
        const id =
          {
            Sakelar_Mode: 1,
            Button_Home: 2,
            Tombol_Rem: 3,
            Shoulder_R: 4,
            Wheel_L: 5,
            Tombol_Terbang: 6,
            Ikon_Terbang: 7,
          }[nama] || 0;
        if (/^Lampu/.test(nama)) {
          sifat[0] = 1;
          sifat[1] = +nama.slice(6) / 4 + 0.02;
        }
        if (nama === 'Button_Home' && bhn === 'Shell') {
          w[3] = 0.7;
          sifat[0] = 3;
        }
        for (let i = awal; i < awal + jml; i++) {
          const q = [p[i * 3] / 15e4, p[i * 3 + 1] / 15e4, p[i * 3 + 2] / 15e4],
            l = pj(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1;
          R.titik(q, [n[i * 3] / l, n[i * 3 + 1] / l, n[i * 3 + 2] / l], w, sifat, [
            stik * jepit((q[2] - Z) / 0.0215, 0, 1.03),
            id,
          ]);
        }
      }
      for (const i of ix) R.ix.push(a0 + i);
    }
    // kabel dari colokan bawah remote ke HP
    R.tabung(
      [
        [0, 0.06, -0.0017],
        [-0.001, 0.05, 0.001],
        [-0.014, 0.0432, 0.0035],
        [-0.048, 0.0424, 0.004],
        [-0.079, 0.041, 0.003],
        [-0.0905, 0.027, 0.001],
        [-0.0905, 0.008, 0],
        [-0.085, 0, 0],
      ],
      0.0014,
      [0.15, 0.152, 0.148, 0.3],
      [0, 0, 0, 0.7],
    );
    R.lempeng(0.01, 0.0085, 0.0055, 0.002, 0.0014, [0.17, 0.172, 0.168, 0.3], {
      di: [-0.0815, 0, 0],
      sifat: ks(0.55),
    });
    R.lempeng(0.009, 0.007, 0.0048, 0.0018, 0.0012, [0.17, 0.172, 0.168, 0.3], {
      di: [0, 0.0555, -0.0017],
      sifat: ks(0.55),
    });
    const bT = bentuk('tangan', ['#define TANGAN'], mTangan, byT),
      bR = bentuk(
        'alat',
        ['#define ALAT', '#define RODA vec2(.12806,-.00022)', '#define TERBANG vec2(.0255,.06756)'],
        mTangan,
        byT,
      );
    const mT = G.mesh('tangan', scene, bT),
      mR = R.mesh('alat', scene, bR);
    mT.parent = mR.parent = akar;
    kirimJari = () => {
      for (let i = 0; i < 8; i++) B.Matrix.FromArrayToRef(tulang, i * 16, tulangM[i]);
      for (let i = 0; i < 24; i++) ibuA[i] = ibu[i];
      bT.setMatrices('tulang', tulangM);
      bT.setArray4('ibu', ibuA);
      bR.setArray4('ibu', ibuA);
    };
    kirimJari();
    // layar: gambar kamera drone, di atasnya angka seperti di aplikasi remote
    const LW = 640,
      LH = 304,
      umpanT = new B.RenderTargetTexture(
        'pemain-umpan',
        { width: LW, height: LH },
        scene,
        false,
        true,
        Kt.TEXTURETYPE_UNSIGNED_BYTE,
      );
    umpanT.samples = engine.getCaps().maxMSAASamples > 1 ? 4 : 1;
    umpanT.clearColor = scene.clearColor;
    const TT = 1040,
      tulisT = new B.DynamicTexture('pemain-tulisan', { width: 1024, height: TT }, scene, true);
    tulisT.hasAlpha = true;
    tulisT.anisotropicFilteringLevel = 4;
    const bL = bahan(
      'layar',
      VL(),
      FL(),
      ['position', 'normal', 'uv', 'uv2'],
      [],
      ['umpanT', 'tulisT', 'acakT'],
    );
    bL.setTexture('umpanT', umpanT);
    bL.setTexture('tulisT', tulisT);
    bL.setTexture('acakT', acakT);
    const mL = new B.Mesh('pemain-layar', scene);
    {
      const d = new B.VertexData(),
        p = [],
        u = [],
        k = [],
        ix = [],
        n = [],
        q = (x, y, z, w, h, U, j) => {
          const o = p.length / 3;
          for (const [a, b] of [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ]) {
            p.push(x + (a - 0.5) * w, y + (b - 0.5) * h, z);
            n.push(0, 0, 1);
            u.push(U[0] + (U[2] - U[0]) * a, U[1] + (U[3] - U[1]) * b);
            k.push(j, 0);
          }
          ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
        },
        H = y => 1 - y / TT;
      q(0, 0, 0.0044, 0.15, 0.071, [0, 0, 1, 1], 0);
      q(0, 0.09356, 0.01672, 0.0366, 0.0256, [0, H(1018), 740 / 1024, H(500)], 1);
      d.positions = p;
      d.normals = n;
      d.uvs = u;
      d.uvs2 = k;
      d.indices = ix;
      d.applyToMesh(mL);
    }
    mL.material = bL;
    mL.isPickable = false;
    mL.parent = akar;
    // huruf C N S tercetak di atas sakelar, tembus pandang supaya tepinya halus
    const bH = bahan(
      'huruf',
      VL(),
      KEPALA() +
        'varying vec2 vU,vK;varying vec3 vP,vN;varying float vT;uniform sampler2D tulisT;void main(){vec4 t=texture2D(tulisT,vU);gl_FragColor=vec4(t.rgb/max(t.a,.01)*(.55+.45*vT),t.a);}',
      ['position', 'normal', 'uv', 'uv2'],
      [],
      ['tulisT'],
      [],
      true,
    );
    bH.setTexture('tulisT', tulisT);
    const mH = new B.Mesh('pemain-huruf', scene);
    {
      const d = new B.VertexData(),
        x = [-0.056, -0.034],
        y = [0.0661, 0.0711],
        u = [752 / 1024, 1016 / 1024],
        v = [1 - 560 / TT, 1 - 500 / TT];
      d.positions = [x[0], y[0], 0.0186, x[1], y[0], 0.0186, x[1], y[1], 0.0186, x[0], y[1], 0.0186];
      d.normals = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
      d.uvs = [u[0], v[0], u[1], v[0], u[1], v[1], u[0], v[1]];
      d.uvs2 = [0, 0, 0, 0, 0, 0, 0, 0];
      d.indices = [0, 1, 2, 0, 2, 3];
      d.applyToMesh(mH);
    }
    mH.material = bH;
    mH.isPickable = false;
    mH.parent = akar;
    let tulisLalu = -1,
      tulisKunci = '';
    const F = (b, n) => `${b} ${n}px Inter,Arial,sans-serif`;
    // sinyal 0..4: turun dengan jarak, dan turun lagi kalau tanah atau bangunan menghalangi garis lurus dari remote ke drone
    let sinyalLalu = -1,
      sinyal = 4;
    function ukurSinyal(t) {
      if (Math.abs(t - sinyalLalu) < (K.keadaan.putus === (sinyal === 0) ? 0.5 : 0.15)) return;
      sinyalLalu = t;
      const x = D.p.x - mata.x,
        y = D.p.y - mata.y,
        z = D.p.z - mata.z,
        d = Math.hypot(x, y, z);
      let v = d < 150 ? 4 : d < 300 ? 3 : d < 450 ? 2 : 1,
        n = 0;
      for (let i = 1; i < 16; i++) {
        const f = i / 16,
          X = mata.x + x * f,
          Y = mata.y + y * f,
          Z = mata.z + z * f;
        if (Math.min(f, 1 - f) * d < 3) continue;
        const h = penghalang(X, Z, Y);
        if (Y < tinggi(X, Z) || h > Y) n++;
      }
      if (d > 12) v -= n > 1 ? 2 : n;
      const k = K.keadaan;
      sinyal = k.putus ? 0 : Math.max(k.mutu < 0.5 ? 1 : 0, Math.min(v, Math.ceil(k.mutu * 4)));
    }
    const baterai = () => {
      const Mi = window.Tempat && Tempat.modul.misi;
      return Mi && Mi.baterai !== undefined ? Mi.baterai : 100;
    };
    function tulis(t) {
      if (Math.abs(t - tulisLalu) < 0.2) return;
      tulisLalu = t;
      ukurSinyal(t);
      const k = K.keadaan,
        a = (v, n = 1) => (Math.abs(v) < 0.05 ? 0 : v).toFixed(n).replace('.', ','),
        H = { tenang: 'C', normal: 'N', cepat: 'S' }[k.mode] || 'N',
        bt = Math.ceil(baterai());
      const st = k.mogok
          ? k.motor
            ? 'Baling rusak'
            : 'Motor mati'
          : k.putus
            ? k.pulang
              ? 'RTH otomatis'
              : 'Sinyal hilang'
            : k.tugas === 'naik'
              ? 'Lepas landas'
              : k.tugas
                ? 'Mendarat'
                : k.status === 'pulang'
                  ? 'Pulang (RTH)'
                  : k.status === 'otomatis'
                    ? 'Terbang otomatis'
                    : k.darat
                      ? 'Siap terbang'
                      : k.rem
                        ? 'Rem'
                        : sinyal < 2
                          ? 'Sinyal lemah'
                          : 'Terbang',
        gawat = bt <= 20 || !!k.mogok || sinyal < 2,
        rumah = !k.putus && !k.darat && k.jarak > 2,
        pt = k.putus;
      const J = pt ? '–' : a(k.jarak, 0),
        Tt = pt ? '–' : a(k.tinggi),
        vh = pt ? '–' : a(k.kecepatan),
        vv = pt ? '–' : a(D.v.y),
        gb = Math.round(k.gimbal || 0),
        arah = rumah ? Math.round((k.arahRumah * 36) / Math.PI) : 99,
        kunci = [H, bt, st, J, Tt, vh, vv, gb, arah, sinyal, k.darat, k.pulang, k.putus, S.tFoto > 0].join();
      if (kunci === tulisKunci) return;
      tulisKunci = kunci;
      const g = tulisT.getContext();
      g.clearRect(0, 0, 1024, TT);
      g.textBaseline = 'middle';
      const teks = (s, x, y, f, al = 'left', w = '#fff') => {
          g.font = f;
          g.textAlign = al;
          g.fillStyle = w;
          g.fillText(s, x, y);
        },
        garis = (...p) => {
          g.beginPath();
          p.forEach((v, i) => i % 2 || (i ? g.lineTo(v, p[i + 1]) : g.moveTo(v, p[i + 1])));
        };
      // layar HP. Sinyal putus: gambar terakhir membeku, digelapkan, dengan tulisan
      if (k.putus) {
        g.fillStyle = 'rgba(24,27,30,.72)';
        g.fillRect(0, 0, 1024, 486);
        teks('Sinyal hilang', 512, 205, F(700, 76), 'center');
        teks(k.pulang ? 'Pulang sendiri (RTH)' : 'Menunggu sinyal', 512, 280, F(500, 42), 'center');
      }
      let q = g.createLinearGradient(0, 0, 0, 84);
      q.addColorStop(0, 'rgba(8,10,12,.78)');
      q.addColorStop(1, 'rgba(8,10,12,.42)');
      g.fillStyle = q;
      g.fillRect(0, 0, 1024, 76);
      q = g.createLinearGradient(0, 370, 0, 486);
      q.addColorStop(0, 'rgba(8,10,12,0)');
      q.addColorStop(1, 'rgba(8,10,12,.72)');
      g.fillStyle = q;
      g.fillRect(0, 366, 1024, 120);
      g.fillStyle = gawat ? '#e2574c' : '#2fbf71';
      g.beginPath();
      g.arc(66, 40, 10, 0, 7);
      g.fill();
      teks(st, 88, 41, F(600, 37));
      g.fillStyle = 'rgba(255,255,255,.18)';
      g.beginPath();
      g.roundRect(437, 12, 150, 54, 27);
      g.fill();
      teks('Mode ' + H, 512, 41, F(700, 34), 'center');
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i < sinyal ? '#fff' : 'rgba(255,255,255,.35)';
        g.fillRect(724 + i * 11, 50 - i * 8 - 6, 7, 10 + i * 8);
      }
      g.strokeStyle = '#fff';
      g.lineWidth = 3.5;
      g.beginPath();
      g.roundRect(800, 25, 54, 29, 6);
      g.stroke();
      g.fillStyle = '#fff';
      g.fillRect(856, 34, 5, 11);
      g.fillStyle = bt > 20 ? '#2fbf71' : '#e2574c';
      g.fillRect(805, 30, (44 * bt) / 100, 19);
      teks(bt + '%', 980, 41, F(700, 37), 'right');
      const kol = (x, n, v, u) => {
        teks(n, x, 402, F(500, 25), 'left', 'rgba(255,255,255,.80)');
        teks(v, x, 443, F(700, 45));
        const w = g.measureText(v).width;
        teks(u, x + w + 7, 449, F(500, 27));
      };
      g.shadowColor = 'rgba(0,0,0,.6)';
      g.shadowBlur = 6;
      kol(56, 'Tinggi', Tt, 'm');
      kol(262, 'Jarak', J, 'm');
      kol(458, 'Laju', vh, 'm/dtk');
      kol(690, 'Naik', vv, 'm/dtk');
      g.shadowBlur = 0;
      // tombol di layar HP: rana, dan di kiri lepas landas (di tanah) atau pulang (di udara)
      g.strokeStyle = '#fff';
      g.lineWidth = 5;
      g.fillStyle = 'rgba(8,10,12,.35)';
      g.beginPath();
      g.arc(944, 236, 40, 0, 7);
      g.fill();
      g.stroke();
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(944, 236, S.tFoto > 0 ? 22 : 29, 0, 7);
      g.fill();
      teks(gb + '°', 944, 310, F(600, 27), 'center');
      g.fillStyle = k.pulang ? '#2fbf71' : 'rgba(8,10,12,.45)';
      g.beginPath();
      g.roundRect(72, 201, 70, 70, 16);
      g.fill();
      g.lineWidth = 5;
      if (k.darat && !k.tugas) garis(107, 250, 107, 217, 92, 232, 107, 217, 122, 232);
      else garis(88, 237, 107, 220, 126, 237, 121, 233, 121, 254, 93, 254, 93, 233);
      g.stroke();
      // layar kecil di remote, 740 x 518 mulai dari y 500
      const M = '#bfe6d6',
        R = '#ff8a73',
        X = 0,
        Y = 500;
      g.fillStyle = '#0d1512';
      g.fillRect(X, Y, 740, 518);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = i < sinyal ? (sinyal < 2 ? R : M) : 'rgba(191,230,214,.22)';
        g.fillRect(X + 44 + i * 25, Y + 88 - (22 + i * 15), 16, 22 + i * 15);
      }
      teks(H, X + 370, Y + 58, F(700, 82), 'center', M);
      teks(bt + '%', X + 700, Y + 58, F(700, 66), 'right', bt > 20 ? M : R);
      const cx = X + 370,
        cy = Y + 254,
        w = k.pulang ? '#ffd27a' : M;
      g.strokeStyle = w;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(cx, cy, 112, 0, 7);
      g.stroke();
      if (rumah) {
        g.save();
        g.translate(cx, cy);
        g.rotate(k.arahRumah);
        g.fillStyle = w;
        garis(0, -84, 52, 54, 0, 24, -52, 54);
        g.closePath();
        g.fill();
        g.restore();
      } else teks('H', cx, cy + 6, F(700, 120), 'center', w);
      teks('Tinggi', X + 40, Y + 206, F(500, 44), 'left', M);
      teks(pt ? '–' : a(k.tinggi, k.tinggi < 99.5 ? 1 : 0), X + 40, Y + 280, F(700, 84), 'left', M);
      teks('Jarak', X + 700, Y + 206, F(500, 44), 'right', M);
      teks(J, X + 700, Y + 280, F(700, 84), 'right', M);
      g.strokeStyle = 'rgba(191,230,214,.45)';
      g.lineWidth = 8;
      garis(X + 40, Y + 452, X + 530, Y + 452);
      g.stroke();
      g.fillStyle = M;
      g.beginPath();
      g.roundRect(X + 40 + 490 * jepit((gb + 90) / 110, 0, 1) - 11, Y + 424, 22, 56, 8);
      g.fill();
      teks(gb + '°', X + 700, Y + 454, F(700, 60), 'right', M);
      // huruf di atas sakelar mode, yang dipakai berwarna
      for (const [n, x] of [
        ['C', 800],
        ['N', 884],
        ['S', 968],
      ])
        teks(n, x, 531, F(700, n === H ? 58 : 48), 'center', n === H ? '#c4351b' : '#2c2d2b');
      tulisT.update();
    }

    // ---------- orangnya, terlihat dari kamera drone. Hadap +z ----------
    const orang = new B.TransformNode('pemain-orang', scene);
    orang.position.set(dx, kaki - 0.012, dz);
    // Gaya kartun polos: badan sederhana, tangan bulat, kepala tanpa wajah yang melayang di atas kerah
    const O = new Jaring(),
      ab = Math.abs,
      WN = {
        celana: [0.4, 0.37, 0.32, 0.2],
        jaket: [0.17, 0.3, 0.47, 0.1],
        kulit: KULIT,
        sepatu: [0.15, 0.15, 0.16, 0.2],
        rambut: [0.07, 0.062, 0.058, 0.2],
        alat: [0.86, 0.85, 0.81, 0.2],
      };
    const celana = (x, y, z) => {
      x = ab(x);
      let d = batang(x, y, z, [0, 0.93, 0, 0.118], [0.05, 0.88, 0, 0.11]);
      d = lebur(d, batang(x, y, z, [0.08, 0.86, 0, 0.092], [0.104, 0.1, 0, 0.064]), 0.05);
      return Math.max(d, 0.06 - y, y - 1.0);
    };
    const sepatu = (x, y, z) => {
      x = ab(x);
      return -lebur(
        -batang(x, y, z, [0.108, 0.04, -0.03, 0.056], [0.116, 0.034, 0.105, 0.05]),
        y - 0.002,
        0.008,
      );
    };
    const jaket = (x, y, z) => {
      x = ab(x);
      const Z = z / 0.74;
      let d =
        lebur(
          batang(x, y, Z, [0, 0.93, 0, 0.178], [0, 1.16, 0, 0.16]),
          batang(x, y, Z, [0, 1.16, 0, 0.16], [0.05, 1.325, 0, 0.118]),
          0.06,
        ) * 0.82;
      d = lebur(
        d,
        lebur(
          batang(x, y, z, [0.16, 1.345, 0, 0.062], [0.225, 1.13, 0.03, 0.054]),
          batang(x, y, z, [0.225, 1.13, 0.03, 0.054], [0.14, 1.13, 0.255, 0.046]),
          0.035,
        ),
        0.045,
      );
      return -lebur(-Math.max(d, 0.86 - y), 1.432 - y, 0.02);
    };
    const kepala = (x, y, z) => telur(x, y, z, 0, 1.682, 0, 0.13, 0.144, 0.132),
      rambut = (x, y, z) => {
        const d = telur(x, y, z, 0, 1.69, -0.007, 0.1375, 0.1475, 0.1385);
        return -lebur(-d, y - 1.712 - (z > 0 ? z * 0.3 : z * 0.95), 0.01);
      };
    const tanganO = (x, y, z) => {
      x = ab(x);
      return lebur(
        batang(x, y, z, [0.128, 1.136, 0.285, 0.036], [0.104, 1.15, 0.335, 0.04]),
        batang(x, y, z, [0.098, 1.17, 0.335, 0.017], [0.062, 1.196, 0.336, 0.013]),
        0.016,
      );
    };
    const sosok = (O, WN, k) => {
      // k = kasar jaring: 1 untuk pemain, lebih besar untuk pilot lain yang selalu terlihat dari jauh
      const lapis = (f, lo, hi, h, w, g) => O.medan(f, lo, hi, h * k, p => [w, [0, 0, 0, 0], g(p)]),
        diam = () => [0, 0],
        dada = p => [0, halus(0.95, 1.25, p[1])],
        putarK = () => [1, 1];
      lapis(celana, [-0.2, 0.03, -0.15], [0.2, 1.03, 0.15], 0.017, WN.celana, diam);
      lapis(sepatu, [-0.19, -0.012, -0.11], [0.19, 0.11, 0.18], 0.011, WN.sepatu, diam);
      lapis(jaket, [-0.32, 0.84, -0.16], [0.32, 1.46, 0.32], 0.0155, WN.jaket, dada);
      lapis(kepala, [-0.145, 1.525, -0.145], [0.145, 1.84, 0.145], 0.0115, WN.kulit, putarK);
      lapis(rambut, [-0.15, 1.54, -0.155], [0.15, 1.85, 0.145], 0.0105, WN.rambut, putarK);
      lapis(tanganO, [-0.19, 1.08, 0.23], [0.19, 1.23, 0.39], 0.0085, WN.kulit, dada);
      {
        const di = (y, z) => [0, 1.17 + y, 0.356 + z],
          mr = -0.62,
          o = { miring: mr, gerak: [0, 1] },
          t = (y, z) => {
            const c = Math.cos(mr),
              s = Math.sin(mr);
            return di(y * c - z * s, y * s + z * c);
          };
        O.lempeng(0.176, 0.072, 0.034, 0.02, 0.01, WN.alat, { ...o, di: t(0.036, 0) });
        O.lempeng(0.1545, 0.0755, 0.0085, 0.01, 0.003, [0.05, 0.052, 0.056, 0.8], { ...o, di: t(-0.052, 0) });
        O.lempeng(0.144, 0.066, 0.001, 0.006, 0.0004, [0.42, 0.5, 0.5, 0.8], { ...o, di: t(-0.052, 0.0046) });
        for (const s of [-1, 1]) {
          O.lempeng(0.016, 0.066, 0.006, 0.006, 0.0012, [0.23, 0.24, 0.23, 0.2], {
            ...o,
            putar: -s * 0.3,
            di: t(0.114, -0.0125).map((v, i) => (i ? v : s * 0.08)),
          });
        }
      }
    };
    sosok(O, WN, 1);
    const tubuh = (x, y, z) => {
      let d = Math.min(celana(x, y, z), sepatu(x, y, z), jaket(x, y, z));
      if (y > 0.95)
        d = Math.min(d, tanganO(x, y, z), kotak(x, y, z, 0, 1.16, 0.356, 0.074, 0.055, 0.045, 0.01));
      if (y > 1.3) d = Math.min(d, kepala(x, y, z), rambut(x, y, z));
      return d;
    };
    const mdO = medan3(tubuh, [0, -0.05, -0.3], [0.33, 1.87, 0.44], 0.016, 0.22),
      byO = new B.Vector4(0.22, 0.011, 0.07, 7),
      bO = bentuk('orang', ['#define ORANG'], mdO, byO),
      mO = O.mesh('orang', scene, bO);
    mO.parent = orang;
    bO.backFaceCulling = false;
    bT.backFaceCulling = bR.backFaceCulling = bL.backFaceCulling = bH.backFaceCulling = true;

    // bayangan badan di tanah: 16 arah hadap dilukis sekali dari jaring badan, mengikuti lekuk tanah
    const cot = Math.hypot(sunDir[0], sunDir[2]) / Math.max(sunDir[1], 0.15),
      arahB = Math.atan2(-sunDir[0], -sunDir[2]),
      PJ = 1.78 * cot + 0.75,
      LB = 1.15,
      bentukT = (() => {
        const w = 128,
          h = 256,
          W = w * 8,
          c = document.createElement('canvas');
        c.width = W;
        c.height = h * 2;
        const g = c.getContext('2d', { willReadFrequently: true }),
          p = O.p,
          ix = O.ix,
          n = p.length / 3,
          X = new Float32Array(n),
          Y = new Float32Array(n),
          isi = new Uint8Array(W * h * 2),
          I = g.createImageData(W, h * 2),
          d = I.data;
        // segitiga badan kira-kira selebar 1-2 piksel, jadi diisi sendiri per piksel. Lewat jalur kanvas butuh 5 detik
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2 - arahB,
            C = Math.cos(a),
            S = Math.sin(a),
            ox = (k % 8) * w,
            oy = (k >> 3) * h;
          for (let i = 0; i < n; i++) {
            const q = i * 3;
            X[i] = ((p[q] * C + p[q + 2] * S) / LB + 0.5) * w;
            Y[i] = ((-p[q] * S + p[q + 2] * C + p[q + 1] * cot + 0.45) / PJ) * h;
          }
          for (let i = 0; i < ix.length; i += 3) {
            const A = ix[i],
              E = ix[i + 1],
              F = ix[i + 2],
              x0 = Math.max(1, (Math.min(X[A], X[E], X[F]) - 0.3) | 0),
              x1 = Math.min(w - 2, (Math.max(X[A], X[E], X[F]) + 0.3) | 0),
              y0 = Math.max(1, (Math.min(Y[A], Y[E], Y[F]) - 0.3) | 0),
              y1 = Math.min(h - 2, (Math.max(Y[A], Y[E], Y[F]) + 0.3) | 0),
              l = (X[E] - X[A]) * (Y[F] - Y[A]) - (X[F] - X[A]) * (Y[E] - Y[A]),
              t = l < 0 ? -1 : 1,
              z = -0.35 * Math.max(x1 - x0 + 1, y1 - y0 + 1);
            for (let y = y0; y <= y1; y++)
              for (let x = x0; x <= x1; x++) {
                const u = x + 0.5,
                  v = y + 0.5;
                if (
                  ((X[E] - X[A]) * (v - Y[A]) - (u - X[A]) * (Y[E] - Y[A])) * t > z &&
                  ((X[F] - X[E]) * (v - Y[E]) - (u - X[E]) * (Y[F] - Y[E])) * t > z &&
                  ((X[A] - X[F]) * (v - Y[F]) - (u - X[F]) * (Y[A] - Y[F])) * t > z
                )
                  isi[(oy + y) * W + ox + x] = 1;
              }
          }
        }
        for (let y = 0; y < h * 2; y++)
          for (let x = 0; x < W; x++) {
            const o = y * W + x;
            let v = isi[o] * 4;
            if (x && x < W - 1 && y && y < h * 2 - 1)
              v +=
                (isi[o - 1] + isi[o + 1] + isi[o - W] + isi[o + W]) * 2 +
                isi[o - W - 1] +
                isi[o - W + 1] +
                isi[o + W - 1] +
                isi[o + W + 1];
            else v *= 4;
            const q = o * 4;
            d[q] = d[q + 1] = d[q + 2] = v * 15.94;
            d[q + 3] = 255;
          }
        g.putImageData(I, 0, 0);
        const t = new B.DynamicTexture('pemain-bentuk', c, scene, true);
        t.update(false);
        return t;
      })();
    const bayang = new B.Mesh('pemain-bayang', scene),
      bb = bahan('bayang', VB(), FB(), ['position', 'uv'], ['pilih', 'kaki'], ['bentukT'], [], true),
      pilih = new B.Vector4(0, 0, 0, LB / PJ);
    {
      const p = [],
        u = [],
        ix = [],
        n = Math.ceil(PJ / 0.3),
        sx = Math.sin(arahB),
        sz = Math.cos(arahB);
      for (let j = 0; j <= n; j++)
        for (let i = 0; i < 5; i++) {
          const a = (i / 4 - 0.5) * LB,
            b = (j / n) * PJ - 0.45,
            x = dx + sz * a + sx * b,
            z = dz - sx * a + sz * b;
          p.push(x, tinggi(x, z) + 0.035 + 0.01 * ab(b), z);
          u.push(i / 4, j / n);
        }
      for (let j = 0; j < n; j++)
        for (let i = 0; i < 4; i++) {
          const o = j * 5 + i;
          ix.push(o, o + 1, o + 6, o, o + 6, o + 5);
        }
      const d = new B.VertexData();
      d.positions = p;
      d.uvs = u;
      d.indices = ix;
      d.applyToMesh(bayang);
    }
    bb.setTexture('bentukT', bentukT);
    bb.setVector4('pilih', pilih);
    bb.setVector3('kaki', new V(dx, kaki, dz));
    bb.backFaceCulling = false;
    bb.zOffset = -2;
    bayang.material = bb;
    bayang.isPickable = false;
    const badan = [mO, bayang],
      depan = [mT, mR, mL, mH];
    for (const m of depan) m.alwaysSelectAsActiveMesh = true;
    mO.setBoundingInfo(new B.BoundingInfo(new V(-0.5, -0.1, -0.5), new V(0.5, 1.9, 0.6)));
    // badan berputar pelan, kepala lebih dulu menengok ke drone. t dalam detik
    const H = { yaw: 0, siap: false, t: 0 },
      bulat = a => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
    function hadap() {
      const t = performance.now() / 1000,
        dt = jepit(t - H.t, 0, 0.1),
        x = D.p.x - dx,
        z = D.p.z - dz,
        d = Math.hypot(x, z),
        a = d > 0.5 ? Math.atan2(x, z) : H.yaw;
      H.t = t;
      if (!H.siap) {
        H.yaw = a - 0.35;
        H.siap = true;
      }
      if (!nyala && window.Mutu && Mutu.p.hemat) {
        const ya = d < 90;
        if (mO.isEnabled(false) !== ya) for (const m of badan) m.setEnabled(ya);
      } // Super ringan: pilot sejauh ini tinggal beberapa titik layar
      let e = bulat(a - H.yaw);
      if (ab(e) > 0.55) H.yaw += (e - Math.sign(e) * 0.45) * (1 - Math.exp(-2.6 * dt));
      e = bulat(a - H.yaw);
      H.yaw = bulat(H.yaw);
      const k = 1 - Math.exp(-7 * dt),
        ku = K.keadaan.masukan,
        lirik = halus(0.55, 0.8, Math.sin(t * 0.37) * Math.sin(t * 0.23 + 1)) * 0.75; // sesekali melirik layar HP
      kepalaV.x += (jepit(e, -1.15, 1.15) * (1 - lirik) - kepalaV.x) * k;
      kepalaV.y +=
        (jepit(Math.atan2(D.p.y - kaki - 1.6, Math.max(d, 0.5)), -0.45, 0.48) * (1 - lirik) -
          0.42 * lirik -
          kepalaV.y) *
        k;
      kepalaV.z = Math.sin(t * 1.55);
      kepalaV.w = Math.sin(t * 0.47) * 0.006 + Math.sin(t * 0.81 + 1) * 0.003;
      orang.rotation.y = H.yaw;
      const q = ((((H.yaw / (Math.PI * 2)) * 16) % 16) + 16) % 16,
        i = Math.floor(q);
      pilih.x = i;
      pilih.y = (i + 1) % 16;
      pilih.z = halus(0, 1, q - i);
    }

    // ---------- kamera ----------
    const drone = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, fov: 0.92 },
      S = { yaw: 0, th: 0, fov: 0.92, dekat: 0, siap: false, n: 0, goyang: 0, ay: 0, ax: 0 };
    let nyala = false;
    function tampil(v) {
      if (v !== nyala) {
        if (!v) {
          lepasT();
          kanvas.style.cursor = '';
        }
        nyala = v;
        S.siap = false;
        S.n = 0;
      }
      akar.setEnabled(v);
      for (const m of badan) m.setEnabled(!v);
    }
    // Jari mengikuti keadaan: ibu jari di atas stik; saat tombol ditekan (dari mana pun asalnya) ia pindah, menekan, lalu kembali. Kalau stiknya sedang dipakai, ibu jari tetap di stik dan tombolnya turun sendiri.
    // PIJAT = letak bantalan ibu jari saat menyentuh tombol
    const PIJAT = {
        pulang: [0.0385, 0.0666, 0.0273],
        rem: [0.052, 0.0611, 0.0273],
        terbang: [0.0255, 0.0676, 0.0271],
      },
      IBU = [
        { b: 0, n: '' },
        { b: 0, n: '' },
      ],
      TJ = { gb: null, z: 0, a: 0, h: 0 };
    function jariBergerak(dt, k, t) {
      const m = k.masukan,
        lekas = Math.min(1, 24 * dt),
        im = { tenang: -1, cepat: 1 }[k.mode] || 0;
      if (S.im === undefined) {
        S.im = im;
        tekanV.x = im;
      }
      if (im !== S.im) {
        S.im = im;
        S.tMode = 0.34;
      }
      S.tMode = Math.max(0, (S.tMode || 0) - dt);
      const mau = [
          S.tMode > 0 ? 'mode' : '',
          k.rem ? 'rem' : S.tPulang > 0 ? 'pulang' : S.tTerbang > 0 ? 'terbang' : '',
        ],
        turun = { pulang: 0, rem: 0, terbang: 0 };
      for (let i = 0; i < 2; i++) {
        const I = IBU[i],
          G = i ? g1 : g0,
          sibuk = Math.abs(i ? m[3] : m[1]) + Math.abs(i ? m[2] : m[0]) > 0.15,
          T = TANGAN[1 - i],
          n = sibuk ? '' : mau[i];
        if (n && I.b < 0.05) I.n = n;
        const pergi = n && n === I.n;
        I.b = jepit(I.b + (pergi ? dt / 0.13 : -dt / 0.19), 0, 1);
        if (sibuk && mau[i] && mau[i] !== 'mode') turun[mau[i]] = 1;
        const sampai = I.b > 0.86;
        if (sampai && pergi && I.n !== 'mode') turun[I.n] = 1;
        if (!i && (sampai || !mau[0] || sibuk)) tekanV.x += (im - tekanV.x) * lekas;
        const u = T.ujung,
          q = halus(0, 1, I.b),
          P = I.n === 'mode' ? [-0.045 + 0.007 * tekanV.x, 0.0621, 0.0277] : PIJAT[I.n] || u,
          z2 =
            P[2] -
            (I.n === 'mode'
              ? 0
              : 0.0015 * (I.n === 'pulang' ? tekanV.y : I.n === 'rem' ? tekanV.z : putarV.y));
        const x1 = u[0] + G.x + Math.sin(t * 0.9 + i * 2) * 0.00025,
          y1 = u[1] + G.y + Math.sin(t * 1.3 + i) * 0.00025,
          z1 = u[2] + G.z;
        T.ibu([
          x1 + (P[0] - x1) * q,
          y1 + (P[1] - y1) * q,
          z1 + (z2 - z1) * q + 0.0095 * Math.sin(Math.PI * q),
        ]);
      }
      tekanV.y += (turun.pulang - tekanV.y) * lekas;
      tekanV.z += (turun.rem - tekanV.z) * lekas;
      putarV.y += (turun.terbang - putarV.y) * lekas;
      tekanV.w += ((S.tFoto > 0 ? 1 : 0) - tekanV.w) * lekas;
      // telunjuk kanan menekan tombol foto; telunjuk kiri mendorong roda: ikut bergeser, lalu diangkat dan kembali untuk dorongan berikutnya
      {
        const T = TANGAN[0],
          u = T.telunjuk;
        T.telunjukKe([u[0], u[1] + 0.0006 - 0.002 * tekanV.w, u[2]]);
      }
      {
        const T = TANGAN[1],
          u = T.telunjuk,
          gb = k.gimbal || 0,
          d = TJ.gb === null ? 0 : gb - TJ.gb;
        TJ.gb = gb;
        if (TJ.a > 0) {
          TJ.a = Math.max(0, TJ.a - dt / 0.14);
          TJ.z += (TJ.h - TJ.z) * Math.min(1, 26 * dt);
        } else {
          TJ.z += d * 0.00034;
          if (Math.abs(d) < 1e-4) TJ.z *= 1 - Math.min(1, 3 * dt);
          if (Math.abs(TJ.z) > 0.0042) {
            TJ.a = 1;
            TJ.h = -Math.sign(TJ.z) * 0.0034;
          }
        }
        T.telunjukKe([
          u[0],
          u[1] + 0.0032 + 0.0042 * Math.sin(Math.PI * TJ.a) - TJ.z * TJ.z * 40,
          u[2] + 0.006 + TJ.z,
        ]);
      }
      kirimJari();
      S.mx = (S.mx || 0) + ((m[0] + m[2]) * 0.5 - (S.mx || 0)) * Math.min(1, 7 * dt);
      S.my = (S.my || 0) + ((m[1] + m[3]) * 0.5 - (S.my || 0)) * Math.min(1, 7 * dt);
      akar.rotation.x -= S.mx * 0.012;
      akar.rotation.z -= S.my * 0.01; // remote ikut miring sedikit mengikuti dorongan jari
    }
    function kamera(dt) {
      if (!S.siap) S.dekat = P.dekat ? 1 : 0;
      K.kamera(D, dt, drone, 'fpv');
      S.goyang += dt;
      const x = D.p.x - mata.x,
        y = D.p.y - mata.y,
        z = D.p.z - mata.z,
        d = Math.hypot(x, z),
        jauh = Math.hypot(d, y),
        k = (S.dekat += ((P.dekat ? 1 : 0) - S.dekat) * (1 - Math.exp(-7 * dt)));
      const yaw = d > 0.4 ? Math.atan2(x, -z) : S.yaw,
        th =
          jepit(
            Math.atan2(y, d) - ((engine.getAspectRatio(cam) < 0.8 ? 0.2 : 0.09) * S.fov) / 0.92,
            -1.2,
            1.35,
          ) *
            (1 - k) -
          0.3 * k,
        f = (0.92 - 0.4 * halus(18, 130, jauh)) * (1 - k) + 0.92 * k,
        a = S.siap ? 1 - Math.exp(-6.5 * dt) : 1;
      let e = yaw - S.yaw;
      e -= Math.PI * 2 * Math.round(e / (Math.PI * 2));
      const gy = jepit(e * a, -3.2 * dt - (S.siap ? 0 : 9), 3.2 * dt + (S.siap ? 0 : 9)),
        gt = (th - S.th) * a;
      S.yaw += gy;
      S.th += gt;
      S.fov += (f - S.fov) * (S.siap ? 1 - Math.exp(-2.2 * dt) : 1);
      // napas (sekitar 15 kali per menit, tarik lebih cepat dari hembus) dan berat badan pindah pelan: kepala tidak pernah diam sempurna. rotation.z harus tetap 0: Babylon memutar upVector menumpuk tiap kali nilainya berubah. Goyang mengecil saat mata memicing supaya drone jauh tidak bergetar
      const g = S.goyang,
        fz = g * 1.55 + 0.35 * Math.sin(g * 1.55),
        np = Math.sin(fz),
        nt = Math.sin(fz - 0.55),
        zm = S.fov / 0.92,
        nx = Math.sin(g * 0.43) * 0.006 + Math.sin(g * 0.97 + 1) * 0.0024,
        ny = np * 0.0048 + Math.sin(g * 0.71) * 0.0015;
      cam.position.set(mata.x + nx, mata.y + ny, mata.z + nx * 0.6);
      cam.rotation.set(
        -S.th - (np * 0.0011 + Math.sin(g * 0.61) * 0.0009) * zm,
        Math.PI - S.yaw + (nx * 0.22 + Math.sin(g * 1.13) * 0.0006) * zm,
        0,
      );
      cam.fov = S.fov;
      // tangan tertinggal sedikit saat menoleh. Ukuran di layar tetap walau mata memicing (fov menyempit)
      S.ay += ((S.siap && dt ? jepit(gy / dt, -2, 2) : 0) * 0.01 - S.ay) * Math.min(1, 6 * dt);
      S.ax += ((S.siap && dt ? jepit(gt / dt, -2, 2) : 0) * 0.01 - S.ax) * Math.min(1, 6 * dt);
      S.siap = true;
      const tegak = engine.getAspectRatio(cam) < 0.8 ? 1 : 0,
        sempit = jepit(engine.getAspectRatio(cam) / 1.6, 0.385, 1),
        q = Math.tan(S.fov / 2) / Math.tan(0.46),
        u = (1 - 0.22 * tegak * (1 - k)) * (1.06 + (1.95 * sempit + 0.1 - 1.06) * k) * q,
        zz = -0.42 + 0.13 * k;
      akar.position.set(
        (-S.ay + nx * 0.3 + Math.sin(g * 1.9) * 0.0003) * q,
        (-0.15 + 0.104 * k + tegak * (0.085 - 0.06 * k) - S.ax + nt * 0.0022) * q,
        zz,
      );
      akar.scaling.set(u, u, 1.18 + 0.2 * k);
      akar.rotation.x = -0.42 + 0.3 * k + nt * 0.0028;
      akar.rotation.z = Math.sin(g * 0.53 + 0.7) * 0.0035;
      const m = K.keadaan.masukan;
      for (let i = 0; i < 2; i++) {
        const p = jepit(i ? m[3] : m[1], -1, 1),
          t = jepit(i ? m[2] : m[0], -1, 1),
          G = i ? g1 : g0;
        G.set(Math.sin(p * 0.38) * 0.0215, Math.sin(t * 0.38) * 0.0215, -0.0015 * (p * p + t * t));
      }
      {
        const k = K.keadaan,
          d = Math.min(1, 18 * dt),
          dekati = (v, n, t) => {
            v[n] += (t - v[n]) * d;
          },
          gb = k.gimbal || 0;
        for (const n of ['tFoto', 'tPulang', 'tTerbang']) S[n] = Math.max(0, (S[n] || 0) - dt);
        if (k.pulang !== S.pulang) {
          if (S.pulang !== undefined) S.tPulang = 0.34;
          S.pulang = k.pulang;
        }
        if (k.tugas !== S.tugas) {
          if (S.tugas !== undefined) S.tTerbang = 0.34;
          S.tugas = k.tugas;
        }
        jariBergerak(dt, k, g);
        dekati(putarV, 'z', k.darat || k.tugas === 'naik' ? 1 : -1);
        putarV.x = gb * 0.045;
        nyalaV.set(baterai() / 100, 0, (g * 1.25) % 2 < 1 ? 1 : 0, k.pulang ? 1 : 0);
      }
      tulis(g);
    }
    const sp = new V(),
      sr = new V();
    // Siaran ke HP terlambat 0,2 s seperti aslinya (angka DJI: 170-240 ms): gambar diambil dari letak dan arah kamera drone TELAT detik yang lalu; sisa 0,03 s datang dari layar yang digambar tiap 2-3 bingkai
    const TELAT = 0.17,
      NR = 48,
      rekam = new Float64Array(NR * 7);
    let iR = 0,
      nR = 0;
    function catatPose() {
      const p = drone.position,
        r = drone.rotation,
        t = performance.now() / 1000,
        q = ((iR + NR - 1) % NR) * 7;
      if (
        nR &&
        (Math.abs(rekam[q + 1] - p.x) + Math.abs(rekam[q + 2] - p.y) + Math.abs(rekam[q + 3] - p.z) > 6 ||
          t - rekam[q] > 0.5)
      )
        nR = 0; // dipindah jauh (ulang) atau baru kembali dari jeda: sisa lama dibuang
      const o = iR * 7;
      rekam[o] = t;
      rekam[o + 1] = p.x;
      rekam[o + 2] = p.y;
      rekam[o + 3] = p.z;
      rekam[o + 4] = r.x;
      rekam[o + 5] = r.y;
      rekam[o + 6] = r.z;
      iR = (iR + 1) % NR;
      if (nR < NR) nR++;
    }
    function lampau(d) {
      const t = performance.now() / 1000 - TELAT;
      let a = -1,
        b = -1;
      for (let k = 1; k <= nR; k++) {
        const o = ((iR + NR - k) % NR) * 7;
        if (rekam[o] <= t) {
          a = o;
          break;
        }
        b = o;
      }
      if (a < 0) a = b;
      if (b < 0) b = a;
      if (a < 0) {
        cam.position.set(d.position.x, d.position.y, d.position.z);
        cam.rotation.set(d.rotation.x, d.rotation.y, d.rotation.z);
        return;
      }
      const f = b === a ? 0 : jepit((t - rekam[a]) / Math.max(1e-4, rekam[b] - rekam[a]), 0, 1),
        c = i => rekam[a + i] + (rekam[b + i] - rekam[a + i]) * f;
      cam.position.set(c(1), c(2), c(3));
      cam.rotation.set(c(4), rekam[a + 5] + bulat(rekam[b + 5] - rekam[a + 5]) * f, c(6));
    }
    function umpan(susun) {
      if (nyala) catatPose();
      if (!nyala || S.n++ % (P.dekat ? 2 : 3)) return;
      if (K.keadaan.putus && S.n > 12) return;
      if (K.keadaan.mutu < 0.85 && !D.auto) {
        if (S.beku > 0) {
          S.beku--;
          return;
        }
        if (Math.random() < 0.14 * (1 - K.keadaan.mutu)) S.beku = 2 + Math.floor(Math.random() * 7);
      }
      sp.copyFrom(cam.position);
      sr.copyFrom(cam.rotation);
      const sf = cam.fov,
        d = drone;
      akar.setEnabled(false);
      for (const m of badan) m.setEnabled(true);
      hadap();
      sembunyi(true);
      lampau(d);
      cam.fov = d.fov;
      const rt = umpanT.renderTarget;
      try {
        engine.bindFramebuffer(rt);
        cam.computeWorldMatrix(true);
        cam.getProjectionMatrix(true);
        susun(cam.position);
        engine.unBindFramebuffer(rt);
        cam.outputRenderTarget = umpanT;
        scene.render();
      } finally {
        cam.outputRenderTarget = null;
        if (engine._currentRenderTarget) engine.unBindFramebuffer(engine._currentRenderTarget);
        cam.position.copyFrom(sp);
        cam.rotation.copyFrom(sr);
        cam.fov = sf;
        akar.setEnabled(true);
        for (const m of badan) m.setEnabled(false);
        sembunyi(false);
        cam.computeWorldMatrix(true);
        cam.getProjectionMatrix(true);
      }
    }
    // ---------- menekan remote langsung dengan tetikus atau jari ----------
    // letak dan jari-jari (m) terhadap tengah HP
    const Ms = () => window.Tempat && Tempat.modul.misi,
      mode = m => () => K.mode(m),
      pulang = () => K.pulang(),
      landas = () => Ms()?.landas?.(),
      foto = () => Ms()?.ambil?.(),
      TEKAN = [
        { n: 'C', x: -0.0525, y: 0.0645, z: 0.019, r: 0.0042, tekan: mode('tenang') },
        { n: 'N', x: -0.045, y: 0.0645, z: 0.019, r: 0.0042, tekan: mode('normal') },
        { n: 'S', x: -0.0375, y: 0.0645, z: 0.019, r: 0.0042, tekan: mode('cepat') },
        { n: 'terbang', x: 0.0255, y: 0.0676, z: 0.02, r: 0.006, tekan: landas },
        { n: 'pulang', x: 0.0385, y: 0.0666, z: 0.02, r: 0.006, tekan: pulang },
        {
          n: 'rem',
          x: 0.052,
          y: 0.0611,
          z: 0.02,
          r: 0.006,
          tekan: () => K.rem(true),
          lepas: () => K.rem(false),
        },
        { n: 'foto', x: 0.055, y: 0.13, z: 0, r: 0.007, tekan: foto },
        { n: 'gimbal', x: -0.055, y: 0.133, z: 0, r: 0.0075, geser: v => K.roda(v), lepas: () => K.roda(0) },
        { n: 'rana', x: 0.0609, y: 0.001, z: 0.0044, r: 0.0065, tekan: foto },
        {
          n: 'kiri',
          x: -0.0571,
          y: 0.001,
          z: 0.0044,
          r: 0.006,
          tekan: () => (K.keadaan.darat ? landas() : pulang()),
        },
      ];
    const kanvas = engine.getRenderingCanvas(),
      vp = new B.Matrix(),
      wvp = new B.Matrix(),
      t1 = new V(),
      t2 = new V();
    let tahan = null,
      yT = 0;
    function cari(e, longgar) {
      if (!nyala || D.menu) return null;
      const r = kanvas.getBoundingClientRect(),
        ke = (x, y, z, o) => {
          V.TransformCoordinatesFromFloatsToRef(x, y, z, wvp, o);
          o.x = ((o.x + 1) / 2) * r.width;
          o.y = ((1 - o.y) / 2) * r.height;
        };
      cam.getViewMatrix(true).multiplyToRef(cam.getProjectionMatrix(true), vp);
      akar.computeWorldMatrix(true).multiplyToRef(vp, wvp);
      let b = null,
        bd = 1;
      for (const q of TEKAN) {
        ke(q.x, q.y, q.z, t1);
        ke(q.x + q.r, q.y, q.z, t2);
        const d =
          Math.hypot(e.clientX - r.left - t1.x, e.clientY - r.top - t1.y) /
          Math.max(longgar, Math.hypot(t2.x - t1.x, t2.y - t1.y));
        if (d < bd) {
          bd = d;
          b = q;
        }
      }
      return b;
    }
    const lepasT = () => {
      if (tahan) {
        tahan.lepas?.();
        tahan = null;
      }
    };
    kanvas.addEventListener('pointerdown', e => {
      const q = e.button ? null : cari(e, e.pointerType === 'touch' ? 20 : 6);
      if (!q) return;
      lepasT();
      yT = e.clientY;
      q.tekan?.();
      if (q.lepas) {
        tahan = q;
        try {
          kanvas.setPointerCapture(e.pointerId);
        } catch (x) {}
      }
    });
    kanvas.addEventListener('pointermove', e => {
      if (tahan) {
        tahan.geser?.(jepit((yT - e.clientY) / 60, -1, 1));
        return;
      }
      if (e.pointerType === 'mouse') {
        const c = nyala && cari(e, 6) ? 'pointer' : '';
        if (kanvas.style.cursor !== c) kanvas.style.cursor = c;
      }
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) kanvas.addEventListener(n, lepasT);
    const P = {
      kamera,
      umpan,
      tampil,
      foto: () => {
        S.tFoto = 0.25;
      },
      tombol: TEKAN,
      letakTombol: n => {
        const q = TEKAN.find(q => q.n === n),
          r = kanvas.getBoundingClientRect();
        cari({ clientX: 0, clientY: 0 }, 1);
        V.TransformCoordinatesFromFloatsToRef(q.x, q.y, q.z, wvp, t1);
        return [r.left + ((t1.x + 1) / 2) * r.width, r.top + ((1 - t1.y) / 2) * r.height];
      },
      sinyal: () => sinyal,
      dekat: false,
      mata,
      tempat: [dx, kaki, dz],
      arah: hadap,
      umpanT,
      segitiga: () => ({ tangan: G.ix.length / 3, alat: R.ix.length / 3, orang: O.ix.length / 3 }),
      jarak: () => Math.hypot(D.p.x - mata.x, D.p.y - mata.y, D.p.z - mata.z),
    };
    tampil(false);
    // pilot lain di (x, z): sosok dan bahan yang sama dengan jaring lebih kasar dan warna baju sendiri. perbarui(tampak, p, dt): badan dan kepala menghadap p
    P.kembar = (x, z, warna) => {
      const J = new Jaring(),
        y = tinggi(x, z),
        kp = new B.Vector4(),
        n = new B.TransformNode('bot-orang', scene);
      sosok(J, { ...WN, ...warna }, 2.8);
      const b = bentuk('orang', ['#define ORANG'], mdO, byO),
        m = J.mesh('bot', scene, b);
      let yaw = 0,
        siap = false,
        t = 0;
      b.setVector3('tempat', new V(x, y + 1.25, z));
      b.setVector4('kepala', kp);
      b.backFaceCulling = false;
      n.position.set(x, y - 0.012, z);
      m.parent = n;
      m.setBoundingInfo(new B.BoundingInfo(new V(-0.5, -0.1, -0.5), new V(0.5, 1.9, 0.6)));
      return {
        mesh: m,
        segitiga: J.ix.length / 3,
        perbarui(ya, p, dt) {
          if (m.isEnabled(false) !== ya) m.setEnabled(ya);
          if (!ya) return;
          t += dt;
          const X = p.x - x,
            Z = p.z - z,
            d = Math.hypot(X, Z),
            a = d > 0.5 ? Math.atan2(X, Z) : yaw;
          if (!siap) {
            siap = true;
            yaw = a;
          }
          let e = bulat(a - yaw);
          if (ab(e) > 0.5) yaw = bulat(yaw + (e - Math.sign(e) * 0.4) * (1 - Math.exp(-2.6 * dt)));
          e = bulat(a - yaw);
          const k = 1 - Math.exp(-6 * dt);
          kp.x += (jepit(e, -1.15, 1.15) - kp.x) * k;
          kp.y += (jepit(Math.atan2(p.y - y - 1.6, Math.max(d, 0.5)), -0.45, 0.48) - kp.y) * k;
          kp.z = Math.sin(t * 1.5);
          kp.w = Math.sin(t * 0.47 + 2) * 0.006;
          n.rotation.y = yaw;
        },
        buang() {
          m.dispose(false, false);
          b.dispose();
          n.dispose();
        },
      };
    };
    P.siapkan = () => {
      for (const m of [...depan, ...badan]) m.material.isReady(m);
    }; // shader mulai disusun sekarang, supaya remote dan layar langsung tampil saat pandangan diganti
    return P;
  }
  return { pasang };
})();
