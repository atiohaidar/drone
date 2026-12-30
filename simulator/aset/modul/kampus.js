// Kampus.js: gedung, tiang, kanstin, pagar, motor, dan mobil kampus dari satu paket bentuk (bentuk.bin, lapis.webp, atlas.webp, lantai.webp di folder lokasi). Dimuat hanya lewat daftar `modul` di lokasi.js. Satu nama global: Kampus.
//   Kampus.pasang(scene, { dasar, tinggi, tabrak, udara, kamera }) -> janji H, menggantikan Bangunan.dariPaket (antarmukanya sama: mesh, bahan, bahanLain, perbarui, atur, halangan, tiang)
//   H.perbarui(waktu, mata), H.atur({ sunDir, kabut, haze, fogD, fogK, udaraArah }), H.halangan(x, z, y), H.kait(cam) untuk Cahaya.panggang
// Bentuk disusun alat/susun.py dari peta tiga dimensi milik pembuat lokasi; denahnya memakai data (c) kontributor OpenStreetMap (ODbL).
// Petak 160 m. Segitiga tiap petak urut dari benda terbesar, jadi dari jauh cukup menggambar bagian depan daftarnya: tidak ada bentuk kedua dan tidak ada penyangga yang ditulis ulang.
window.Kampus = (() => {
  const B = BABYLON,
    KEC = 0.0032; // benda digambar selama ukurannya di atas KEC x jarak (sekitar 3 titik layar 1080p)
  const JARAK = { skuter: [10, 30, 80], mobil: [14, 38, 100] },
    HABIS = { skuter: 330, mobil: 620 };
  const KALI = (window.Mutu && Mutu.p && Mutu.p.jauh) || 1; // Ringan 0,7 sampai Ultra 1,5: seberapa jauh rincian masih digambar
  const HMT = !!(window.Mutu && Mutu.p.hemat),
    KALIP = HMT ? 0.33 : KALI; // Super ringan: benda kecil di petak (di bawah 4 titik layar atau 25 cm) tidak digambar
  // ---------- shader. Warna semuanya warna layar; cahaya dari Cahaya, kabut dan pantulan langit dari Tanah
  const VAR = 'varying vec3 vP,vN,vC;varying vec2 vU;flat varying vec2 vJ;flat varying vec3 vK;';
  const VS = `precision highp float;attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv,uv2;uniform mat4 viewProjection;uniform vec3 eye;${VAR}
#ifdef ULANG
attribute vec4 world0,world1,world2,world3;vec3 urai(float k){return vec3(floor(k/65536.),mod(floor(k/256.),256.),mod(k,256.))/255.;}
#endif
void main(){vec3 p=position,n=normal,c=color.rgb;float j=uv2.y;
#ifdef ULANG
p=(mat4(vec4(world0.xyz,0.),vec4(world1.xyz,0.),vec4(world2.xyz,0.),vec4(world3.xyz,1.))*vec4(p,1.)).xyz;n=mat3(world0.xyz,world1.xyz,world2.xyz)*n;if(j>.5&&j<1.5)c*=urai(world0.w);else if(j>1.5&&j<2.5)c*=urai(world1.w);j=j>3.5?2.:j>2.5?1.:j>.5?9.:0.;
#endif
vP=p;vN=n;vC=c;vU=uv;vJ=vec2(uv2.x,mod(j,16.));vK=vec3(abs(uv),color.a);gl_Position=viewProjection*vec4(p,1.);
if(j>15.5){float d=distance(p,eye);vec4 q=viewProjection*vec4(p+(eye-p)/d*min(d*.0012,1.)*step(8.,d),1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`;
  const PANTUL = () =>
    window.Tanah && /pantulLangit/.test(Tanah.GLSL_UDARA || '')
      ? ''
      : 'vec3 pantulLangit(vec3 r,float kasar){return kabut;}\n';
  const FS = () => `precision highp float;precision highp sampler2DArray;${VAR}
uniform sampler2DArray lapisT${window.Bahan ? ',bahanT' : ''};uniform sampler2D atlasT;
${Tanah.GLSL_SERAGAM}${Tanah.GLSL_UDARA}${PANTUL()}${window.Bahan ? Bahan.GLSL : ''}${window.Cahaya ? Cahaya.GLSL_INTI : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caTerang(vec3 n,float t,float l){return vec3(.45+.55*max(dot(n,sunDir),0.));}vec3 caPasang(vec3 w,vec3 L){return w*L;}'}
float ka(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float kn(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(ka(i),ka(i+vec2(1.,0.)),f.x),mix(ka(i+vec2(0.,1.)),ka(i+1.),f.x),f.y);}

#ifdef HEMAT
void main(){vec3 v=normalize(vP-eye),n=normalize(vN);if(dot(n,v)>0.)n=-n;float j=floor(vJ.y+.5),td=caTeduh(vP,n),l=caBuka(vP),kaca=j==1.||j==9.?1.:0.;vec3 w=vC;float e=fwidth(vU.x),ey=fwidth(vU.y);vec4 t=texture(lapisT,vec3(vU,vJ.x>254.?0.:vJ.x)),q=texture2D(atlasT,vU);if(vJ.x>254.)t=q;
 if(vJ.x>.5)w*=t.rgb;
#ifdef LUBANG
 if(vJ.x>.5&&t.a<(vJ.x>254.?.45:.3))discard;
#endif
 if(j==5.)w=mix(vec3(.17,.17,.175),vec3(.80,.79,.76),mix(step(.5,fract(floor(vU.x)*.5)*2.),.5,smoothstep(.35,.9,e)));else if(j==6.)w=vec3(.62,.59,.54);
 else if(j==1.&&vJ.x<.5&&vK.x>.01){vec2 S=vK.xy*2.,q2=vU+vK.xy,N=max(ceil(S/vec2(1.25,2.3)-.2),vec2(1.)),C=S/N,I=min(floor(q2/C),N-1.),b=min(q2-I*C,(I+1.)*C-q2);float px=max(e,ey),rg=smoothstep(.035+px*.5,.035-px*.5,min(b.x,b.y))*min(1.,.08/px);w=mix(w*(.9+.7*fract(vK.z*37.)),vec3(.36,.365,.37),rg);kaca=1.-rg;}
 else if(vJ.x==15.&&n.y>.6)w=vec3(.27,.31,.14)*(.55+1.3*dot(vC,vec3(.3,.6,.1)));else if(j==0.||j==7.||j==8.)w*=1.08;
 vec3 L=caTerang(n,td,l);if(j==7.)L+=caTerang(-n,td,l)*.35;vec3 c=caPasang(w,L);
 if(kaca>0.){float f=1.-clamp(-dot(v,n),0.,1.),F=.21+.79*f*f*f*f;vec3 r=reflect(v,n);c=mix(c,mix(kabut*vec3(.40,.44,.34),langit(vec3(r.x,abs(r.y),r.z)),smoothstep(-.10,.06,r.y))*mix(.35,1.,l),kaca*min(F,.9));}
 gl_FragColor=vec4(udara(c,vP),1.);}
#else
void main(){vec3 v=vP-eye,n=normalize(vN);float d=length(v);v/=d;if(dot(n,v)>0.)n=-n;float j=floor(vJ.y+.5);vec3 w=vC;vec4 t=vec4(1.);
 if(vJ.x>254.){t=texture2D(atlasT,vU);w*=t.rgb;}else if(vJ.x>.5){t=texture(lapisT,vec3(vU,vJ.x));w*=t.rgb;}
#ifdef LUBANG
 if(t.a<(vJ.x>254.?.45:.3))discard;
#endif
 float tegak=1.-abs(n.y),px=max(length(dFdx(vP)),length(dFdy(vP))),kaca=j==1.?1.:j==3.?clamp((t.a-.6)*2.5,0.,1.):0.,kasar=.9,F0=.03,dekat=1.-smoothstep(.02,.09,px);vec3 goyang=vec3(0.);
 vec2 m=abs(n.y)>.6?vP.xz:abs(n.x)>abs(n.z)?vP.zy:vP.xy;float s1=kn(vP.xz*.11+vP.y*.07),s2=kn(m*vec2(.9,.55)+3.);
 if(j==5.){                                                       // kanstin belang hitam putih, 62 cm sebuah: cat aus, gompal, dan tanah di kaki
  float b=floor(vU.x),f=abs(fract(vU.x)-.5),e=fwidth(vU.x),a=mix(step(.5,fract(b*.5)*2.),.5,smoothstep(.35,.9,e)),h=ka(vec2(b,7.)),au=kn(vP.xz*9.+vP.y*7.)*.6+kn(vP.xz*31.)*.4;w=mix(vec3(.17,.17,.175)+.05*h,vec3(.80,.79,.76)-.08*h,a);w=mix(w,vec3(.50,.48,.44),smoothstep(.60,.78,au)*.28*dekat);w*=1.-.6*smoothstep(.47-e,.5,f)*(1.-smoothstep(.1,.5,e));w=mix(w,vec3(.40,.36,.30),smoothstep(.10,.0,vP.y-1.)*.25);
 }else if(j==6.){w=vec3(.62,.59,.54)*(.86+.2*s1+.12*s2);w=mix(w,vec3(.40,.36,.30),smoothstep(.10,.0,vP.y-1.)*.2);}
 else if(j==1.&&vJ.x<.5&&vK.x>.01){                               // jendela (vU = letak dari tengah kaca, vK = setengah lebar dan tinggi, acak): rangka aluminium, daun jendela paling lebar 1,25 m, tirai dan kerai yang ditutup sebagian, langit-langit samar di atas, bayangan kusen
  vec2 S=vK.xy*2.,q=vU+vK.xy,N=max(ceil(S/vec2(1.25,2.3)-.2),vec2(1.)),C=S/N,I=min(floor(q/C),N-1.),e=min(q-I*C,(I+1.)*C-q);float te=min(e.x,e.y),h1=ka(vec2(vK.z*251.,3.)),h2=ka(I+vK.z*97.),h3=ka(I.yx+vK.z*61.+9.),lu=q.y/S.y,rg=smoothstep(.030+px*.5,.030-px*.5,te)*min(1.,.075/px);
  float kerai=step(.62,h1)*smoothstep(-.01,.01,lu-h2*.9),kain=step(h1,.34)*step(abs(fract(q.x/C.x)-.5),.5)*smoothstep(-.02,.02,abs(vU.x)/vK.x-.25-.7*h3);
  w=vC*mix(.75,2.3,smoothstep(.45,1.,lu+.15*(h2-.5)))*(.75+.5*h3);w=mix(w,vec3(.50,.50,.47)*(.72+.28*h2)*(1.-.30*smoothstep(.25,.5,abs(fract(q.y/.05)-.5))*smoothstep(.03,.01,px)),kerai*.72);w=mix(w,mix(vec3(.52,.47,.39),vec3(.42,.46,.49),step(.5,h2))*(.80+.20*sin(q.x*44.+3.*sin(q.y*1.7+h2*9.))*smoothstep(.09,.03,px)),kain*.70);
  w*=1.-.45*smoothstep(.26,.0,S.y-q.y);w=mix(w,vec3(.36,.365,.37)*(.9+.2*s1),rg);kaca=1.-rg;goyang=vec3(h2-.5,(h3-.5)*.6,h1-.5)*.07;
 }else if(vJ.x==15.&&n.y>.6){                                     // atap bertanam: rumput pendek kering dan hijau berselang tanah merah, bukan gradasi warna
  float a1=kn(vP.xz*.55),a2=kn(vP.xz*2.1+7.),a3=kn(vP.xz*8.3),a4=kn(vP.xz*.19+3.),lm=dot(vC,vec3(.3,.6,.1));w=mix(mix(vec3(.32,.345,.16),vec3(.215,.285,.115),smoothstep(.25,.6,a4*.55+a2*.45)),vec3(.38,.32,.20),smoothstep(.55,.74,a1*.55+a2*.25+a3*.2)*.6)*(.74+.30*a2+.28*a3)*(.55+1.3*lm)*mix(.8,1.2,t.r);
 }else if(j==0.||j==7.||j==8.){                                    // tembok, genteng, seng: noda lebar, alur turun, kaki berdebu tanah
  float al=kn(vec2(m.x*2.3,m.y*.16))*.6+kn(vec2(m.x*6.1+4.,m.y*.33))*.4;w*=1.+(s1-.5)*.07+(s2-.5)*.04;w*=mix(vec3(1.),vec3(.86,.85,.82),smoothstep(.58,.9,al)*tegak*.18);w=mix(w,w*vec3(.78,.74,.68),smoothstep(1.2,.0,vP.y-1.+(s2-.5)*.8)*tegak*.25);w=mix(w,w*vec3(.86,.86,.83),smoothstep(.55,.85,s1*.6+s2*.4)*step(.6,n.y)*.25);w*=1.08;
 }
${window.Bahan ? ` if(dekat>.01&&kaca<.5&&j!=2.&&j!=9.&&(j!=7.)){float L=j==8.?${Bahan.L.beton}.:j==5.||j==6.||n.y>.6?${Bahan.L.beton}.:${Bahan.L.plester}.;vec2 q=m*.62;vec4 a=texture(bahanT,vec3(q,L)),r=texture(bahanT,vec3(q,L+1.));w*=mix(vec3(1.),mix(vec3(dot(bhWarna(a),vec3(.3,.6,.1))),bhWarna(a),.4)*(.55+.55*r.a),dekat*.62);vec2 k=bhMiring(r)*dekat*.45;vec3 T1=abs(n.y)>.6?vec3(1.,0.,0.):abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.),T2=abs(n.y)>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);n=normalize(n-T1*k.x-T2*k.y);}` : ''}
 if(j==2.){kasar=.42;F0=.34;w=mix(w,vec3(dot(w,vec3(.33))),.15);}if(j==9.){kasar=.22;F0=.05;}if(j==4.&&vJ.x>254.)kasar=.5;
 float td=caTeduh(vP,n),l=caBuka(vP);vec3 L=caTerang(n,td,l);if(j==7.)L+=caTerang(-n,td,l)*.35;                 // kain tenda meneruskan sebagian cahaya
 if(kaca>0.){w=mix(w,w*.72+vec3(.012,.018,.02),kaca);}vec3 c=caPasang(w,L);
 if(kaca>0.||j==2.||j==9.){float f=clamp(-dot(v,n),0.,1.),q=1.-f,q2=q*q,F;if(kaca>0.){kasar=.05;F0=.21;}F=F0+(1.-F0)*q2*q2*q;if(j==9.)F*=.85;vec3 r=reflect(v,n);if(kaca>0.)r=normalize(r+vec3(kn(vP.xz*.7+vP.y*.4)-.5,(kn(vP.xz*.5+vP.y*.9+9.)-.5)*.5,kn(vP.zx*.6+vP.y*.5+5.)-.5)*.035+goyang);
  float bw=smoothstep(-.10,.06,r.y);vec3 R=mix(kabut*vec3(.40,.44,.34),pantulLangit(vec3(r.x,abs(r.y),r.z),kasar),bw)*mix(.35,1.,l);float K=kaca>0.?kaca*F:F;c=mix(c,R,clamp(K,0.,.92));
  float h=max(dot(r,sunDir),0.);h=j==2.?pow(h,24.)*.35:j==9.?pow(h,220.)*.9+pow(h,18.)*.10:pow(h,900.)*1.6*kaca;c+=vec3(1.,.95,.86)*h*td;}
 gl_FragColor=vec4(udara(c,vP),1.);}
#endif
`;
  // ---------- berkas
  const ambil = async u => {
    const r = await fetch(u);
    if (!r.ok) throw Error(u + ' ' + r.status);
    return r;
  };
  async function gambar(u, lebar) {
    const b = await createImageBitmap(await (await ambil(u)).blob(), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
        ...(lebar && { resizeWidth: lebar, resizeHeight: lebar, resizeQuality: 'high' }),
      }),
      k = document.createElement('canvas');
    k.width = b.width;
    k.height = b.height;
    const g = k.getContext('2d', { willReadFrequently: true });
    g.drawImage(b, 0, 0);
    const d = g.getImageData(0, 0, k.width, k.height);
    b.close?.();
    return { d: new Uint8Array(d.data.buffer), w: d.width, h: d.height };
  }
  async function muatBentuk(u) {
    let b = new Uint8Array(await (await ambil(u)).arrayBuffer());
    if (b[0] === 0x1f && b[1] === 0x8b)
      b = new Uint8Array(
        await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
      ); // sebagian server sudah membukanya sendiri
    const n = new DataView(b.buffer, b.byteOffset).getUint32(0, true);
    return { K: JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), D: b.subarray(4 + n) };
  }
  // satu petak: selisih dijumlahkan lagi jadi letak (meter), normal, uv, warna, lapis dan jenis, lalu indeks
  function urai(h, D) {
    const n = h.n,
      P = new Float32Array(n * 3),
      N = new Int8Array(n * 4),
      U = new Float32Array(n * 2),
      W = new Uint8Array(n * 4),
      J = new Uint8Array(n * 4),
      I = new Uint32Array(h.i);
    let o = h.mulai;
    for (let k = 0; k < 3; k++) {
      let v = 0;
      const c = h.pusat[k],
        s = h.skala;
      for (let i = 0; i < n; i++) {
        v = ((v + D[o + i] + (D[o + n + i] << 8)) << 16) >> 16;
        P[i * 3 + k] = c + v * s;
      }
      o += 2 * n;
    }
    for (let k = 0; k < 3; k++) {
      let v = 0;
      for (let i = 0; i < n; i++) {
        v = ((v + D[o + i]) << 24) >> 24;
        N[i * 4 + k] = v;
      }
      o += n;
    }
    for (let k = 0; k < 2; k++) {
      let v = 0;
      for (let i = 0; i < n; i++) {
        v = ((v + D[o + i] + (D[o + n + i] << 8)) << 16) >> 16;
        U[i * 2 + k] = v * h.uv;
      }
      o += 2 * n;
    }
    for (let k = 0; k < 3; k++) {
      let v = 0;
      for (let i = 0; i < n; i++) {
        v = (v + D[o + i]) & 255;
        W[i * 4 + k] = v;
      }
      o += n;
    }
    for (let i = 0; i < n; i++) W[i * 4 + 3] = 255;
    for (let k = 0; k < 2; k++) {
      let v = 0;
      for (let i = 0; i < n; i++) {
        v = (v + D[o + i]) & 255;
        J[i * 4 + k] = v;
      }
      o += n;
    }
    let m = 0;
    const q = h.i;
    for (let i = 0; i < q; i++) {
      const e = D[o + i] | (D[o + q + i] << 8) | (D[o + 2 * q + i] << 16);
      I[i] = m - e;
      if (!e) m++;
    }
    return { P, N, U, W, J, I };
  }
  // kaca jendela di paket hanya segi empat hitam tanpa uv. Di sini tiap segi empat tegak diberi letak dari tengahnya (meter) dan satu angka acak, supaya shader bisa menggambar rangka dan tirainya
  function jendela(g) {
    const { P, U, W, J, I } = g,
      pakai = new Uint8Array(P.length / 3);
    for (const i of I) if (pakai[i] < 9) pakai[i]++;
    for (let t = 0; t + 5 < I.length; t += 3) {
      if ((J[I[t] * 4 + 1] & 15) !== 1 || J[I[t] * 4]) continue;
      const s = [...new Set(I.subarray(t, t + 6))];
      if (s.length !== 4 || s.reduce((a, i) => a + pakai[i], 0) !== 6) continue;
      const y = s.map(i => P[i * 3 + 1]),
        a = Math.min(...y),
        b = Math.max(...y);
      if (
        b - a < 0.3 ||
        y.some(v => v - a > 0.02 && b - v > 0.02) ||
        y.filter(v => v - a < 0.02).length !== 2
      )
        continue;
      const w = s.filter((_, k) => y[k] - a < 0.02),
        dx = P[w[1] * 3] - P[w[0] * 3],
        dz = P[w[1] * 3 + 2] - P[w[0] * 3 + 2],
        L = Math.hypot(dx, dz);
      if (L < 0.25) continue;
      const cx = P[w[0] * 3] + dx / 2,
        cz = P[w[0] * 3 + 2] + dz / 2,
        r = 1 + (((Math.abs(Math.sin(cx * 12.9 + cz * 78.2 + a * 37.7) * 43758.5) % 1) * 253) | 0);
      if (s.some(i => Math.abs(Math.abs((P[i * 3] - cx) * dx + (P[i * 3 + 2] - cz) * dz) / L - L / 2) > 0.02))
        continue;
      s.forEach((i, k) => {
        U[i * 2] = ((P[i * 3] - cx) * dx + (P[i * 3 + 2] - cz) * dz) / L;
        U[i * 2 + 1] = y[k] - (a + b) / 2;
        W[i * 4 + 3] = r;
      });
      t += 3;
    }
    return g;
  }
  function jala(nama, scene, g, bahan) {
    const E = scene.getEngine(),
      m = new B.Mesh(nama, scene),
      V = B.VertexBuffer,
      n = g.P.length / 3,
      vb = (d, kind, st, sz, tp, nr) =>
        m.setVerticesBuffer(new V(E, d, kind, false, false, st, false, 0, sz, tp, nr, true), false);
    vb(g.P, 'position', 12, 3, V.FLOAT, false);
    vb(g.N, 'normal', 4, 3, V.BYTE, true);
    vb(g.U, 'uv', 8, 2, V.FLOAT, false);
    vb(g.W, 'color', 4, 4, V.UNSIGNED_BYTE, true);
    vb(g.J, 'uv2', 4, 2, V.UNSIGNED_BYTE, false);
    m.geometry._totalVertices = n;
    m.setIndices(g.I, n);
    m.material = bahan;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = false;
    m.doNotSyncBoundingInfo = true;
    m.freezeWorldMatrix();
    return m;
  }
  function buatBahan(scene, nama, def, S, tx) {
    const m = new B.ShaderMaterial(
      nama,
      scene,
      { vertexSource: VS, fragmentSource: S },
      {
        attributes: [
          'position',
          'normal',
          'color',
          'uv',
          'uv2',
          ...(def.includes('#define ULANG') ? ['world0', 'world1', 'world2', 'world3'] : []),
        ],
        uniforms: ['viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah'],
        samplers: ['lapisT', 'atlasT', ...(window.Bahan ? ['bahanT'] : [])],
        defines: def,
      },
    );
    m.backFaceCulling = false;
    m.setTexture('lapisT', tx.lapis);
    m.setTexture('atlasT', tx.atlas);
    if (window.Bahan) m.setTexture('bahanT', Bahan.tekstur(scene));
    m.setVector3('eye', B.Vector3.Zero());
    return m;
  }
  async function pasang(scene, o) {
    const E = scene.getEngine(),
      [Q, gl, ga] = await Promise.all([
        muatBentuk(o.dasar + 'bentuk.bin'),
        gambar(o.dasar + 'lapis.webp'),
        gambar(o.dasar + 'atlas.webp'),
      ]),
      K = Q.K,
      H = { mesh: [], hitung: {}, tiang: [], menara: [], lalu: null },
      BH = [],
      S = FS();
    const ani = Math.min(8, E.getCaps().maxAnisotropy || 1),
      lapis = new B.RawTexture2DArray(
        gl.d,
        512,
        512,
        K.lapis,
        B.Constants.TEXTUREFORMAT_RGBA,
        scene,
        true,
        false,
        B.Texture.TRILINEAR_SAMPLINGMODE,
      ),
      atlas = B.RawTexture.CreateRGBATexture(
        ga.d,
        ga.w,
        ga.h,
        scene,
        true,
        false,
        B.Texture.TRILINEAR_SAMPLINGMODE,
      );
    lapis.wrapU = lapis.wrapV = B.Texture.WRAP_ADDRESSMODE;
    atlas.wrapU = atlas.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    lapis.anisotropicFilteringLevel = atlas.anisotropicFilteringLevel = ani;
    const tx = { lapis, atlas },
      bT = buatBahan(scene, 'kampus', [], S, tx),
      bL = buatBahan(scene, 'kampusLubang', ['#define LUBANG'], S, tx),
      bU = buatBahan(scene, 'kampusUlang', ['#define ULANG'], S, tx);
    BH.push(bT, bL, bU);
    H.bahan = bT;
    H.bahanLain = [bL, bU];
    // ---------- petak tetap
    const PT = [],
      teduhP = [],
      teduhI = [];
    let tri = 0,
      nTeduh = 0;
    for (const h of K.petak) {
      const g = jendela(urai(h, Q.D)),
        m = jala('kampus' + PT.length, scene, g, h.lubang ? bL : bT),
        a = h.pusat,
        r = h.r;
      m.setBoundingInfo(
        new B.BoundingInfo(
          new B.Vector3(a[0] - r[0], a[1] - r[1], a[2] - r[2]),
          new B.Vector3(a[0] + r[0], a[1] + r[1], a[2] + r[2]),
        ),
      );
      new B.SubMesh(0, 0, h.n, 0, h.i, m, m, true);
      if (m.subMeshes.length > 1) m.subMeshes.splice(0, m.subMeshes.length - 1);
      H.mesh.push(m);
      PT.push({ m, h, penuh: h.i });
      tri += h.i / 3;
      if (!h.jauh && !h.lubang) {
        teduhP.push(g.P);
        const I = [];
        for (let i = 0; i < g.I.length; i += 3) {
          const j = g.J[g.I[i] * 4 + 1] & 15;
          if (j !== 5 && j !== 6) I.push(g.I[i] + nTeduh, g.I[i + 1] + nTeduh, g.I[i + 2] + nTeduh);
        }
        teduhI.push(I);
        nTeduh += h.n;
      } // kanstin setinggi 15 cm tidak ikut: 35 ribu segitiga untuk bayangan setipis itu
      if (o.tabrak && !h.jauh) {
        const J = g.J,
          I = g.I;
        o.tabrak.tambah(g.P, I, {
          jenis: t => {
            const j = J[I[t * 3] * 4 + 1] & 15;
            return j === 2 || j === 4 ? 'baja' : j === 8 ? 'seng' : 'keras';
          },
          kelompok: 'kampus',
        });
      }
    }
    // satu jaring gabungan (letak titik saja) untuk bayangan dekat: 3 panggilan, bukan satu atau dua per petak. Tidak pernah tampil di layar
    const gab = new B.Mesh('kampusTeduh', scene);
    {
      const P = new Float32Array(nTeduh * 3),
        I = new Uint32Array(teduhI.reduce((s, a) => s + a.length, 0));
      let a = 0,
        b = 0;
      teduhP.forEach((p, i) => {
        P.set(p, a);
        a += p.length;
        I.set(teduhI[i], b);
        b += teduhI[i].length;
      });
      gab.setVerticesData('position', P, false, 3);
      gab.setIndices(I, nTeduh);
      gab.material = bT;
      gab.isPickable = false;
      gab.layerMask = 0;
      gab.setEnabled(false);
      teduhP.length = teduhI.length = 0;
    }
    // ---------- motor dan mobil: tiap buah masuk satu tingkat menurut jaraknya, yang di luar pandangan dilewati
    const bersama = {},
      UL = [...K.ulang]
        .sort((a, b) => b.letak.length - a.letak.length)
        .map((u, k) => {
          const mbl = u.nama !== 'skuter',
            L = u.tingkat.map((h, t) => {
              const kb = mbl + '_' + t;
              if (t > 1 - !mbl && bersama[kb]) return bersama[kb]; // dari jauh semua mobil memakai satu bentuk, begitu juga motor: hanya warnanya yang berbeda
              const m = jala('kampus_' + u.nama + k + '_' + t, scene, urai(h, Q.D), bU);
              m.alwaysSelectAsActiveMesh = true;
              new B.SubMesh(0, 0, h.n, 0, h.i, m, m, true);
              if (m.subMeshes.length > 1) m.subMeshes.splice(0, m.subMeshes.length - 1);
              const a = new Float32Array(
                K.ulang.reduce((s, q) => s + ((q.nama !== 'skuter') === mbl ? q.letak.length : 0), 0) * 16,
              );
              m.thinInstanceSetBuffer('matrix', a, 16, false);
              m.thinInstanceCount = 0;
              m.setEnabled(false);
              return (bersama[kb] = { m, a, n: 0 });
            });
          const A = new Float32Array(u.letak.length * 16);
          u.letak.forEach((q, i) =>
            A.set(
              [
                q[3],
                q[4],
                q[5],
                q[12] * 65536 + q[13] * 256 + q[14],
                q[6],
                q[7],
                q[8],
                q[15] * 65536 + q[16] * 256 + q[17],
                q[9],
                q[10],
                q[11],
                0,
                q[0],
                q[1],
                q[2],
                1,
              ],
              i * 16,
            ),
          );
          if (o.tabrak)
            for (const q of u.letak) {
              const r = Math.atan2(q[5], q[3]),
                T = o.tabrak;
              if (mbl) {
                T.kotak(q[0], q[1] + 0.22, q[2], 1.7, 0.72, 4.1, r, 'baja', 'kendaraan');
                T.kotak(
                  q[0] - q[9] * 0.25,
                  q[1] + 0.94,
                  q[2] - q[11] * 0.25,
                  1.4,
                  0.55,
                  2.1,
                  r,
                  'baja',
                  'kendaraan',
                );
              } else {
                T.kotak(
                  q[0] - q[9] * 0.1,
                  q[1] + 0.05,
                  q[2] - q[11] * 0.1,
                  0.3,
                  0.75,
                  1.6,
                  r,
                  'baja',
                  'kendaraan',
                );
                T.kotak(
                  q[0] + q[9] * 0.38,
                  q[1] + 0.7,
                  q[2] + q[11] * 0.38,
                  0.55,
                  0.34,
                  0.16,
                  r,
                  'baja',
                  'kendaraan',
                );
              }
            }
          return {
            L,
            A,
            n: u.letak.length,
            J: JARAK[mbl ? 'mobil' : 'skuter'],
            habis: HABIS[mbl ? 'mobil' : 'skuter'],
            r: mbl ? 2.4 : 1.1,
          };
        }),
      SL = [...new Set(UL.flatMap(u => u.L))];
    for (const t of SL) H.mesh.push(t.m);
    const lantai =
      o.lantai !== false &&
      (await pasangLantai(scene, o, H, BH).catch(e => {
        console.warn('lantai tajam tidak dipasang:', e.message);
        return null;
      }));
    H.mesh.push(...rumahJauh(scene, bT, o.tinggi));
    // ---------- kisi halangan bertingkat 1 m
    const ks = K.kisi,
      nk = ks.n,
      kB = Q.D.slice(ks.mulai, ks.mulai + nk * 8).buffer,
      dc = new Uint32Array(kB, 0, nk),
      yb = new Uint16Array(kB, nk * 4, nk),
      ya = new Uint16Array(kB, nk * 6, nk),
      awal = new Uint32Array(960 * 960 + 1);
    {
      let c = 0;
      for (let i = 0; i < nk; i++) {
        c += dc[i];
        awal[c + 1]++;
      }
      for (let i = 0; i < awal.length - 1; i++) awal[i + 1] += awal[i];
    }
    // puncak benda di titik ini. y = tinggi pencari: benda yang seluruhnya di atasnya dilewati, jadi kolong tetap kolong. undefined = kosong
    H.halangan = (x, z, y) => {
      const a = Math.floor(x + 480),
        b = Math.floor(z + 480);
      if (a < 0 || b < 0 || a > 959 || b > 959) return undefined;
      const c = b * 960 + a;
      for (let i = awal[c + 1] - 1; i >= awal[c]; i--)
        if (y === undefined || (yb[i] - 40) * 0.25 < y + 0.35) return (ya[i] - 40) * 0.25;
      return undefined;
    };
    // ---------- tiap bingkai
    const px = new B.Vector3(1e9, 0, 0),
      hd = new B.Vector3(),
      v = new B.Vector3();
    let paksa = true,
      beku = false;
    H.perbarui = (waktu, mata) => {
      const cam = scene.activeCamera || o.kamera,
        e = mata || cam.position;
      for (const b of BH) b.setVector3('eye', e);
      if (lantai) {
        const ya = Math.hypot(e.x - lantai.x0, e.y, e.z - lantai.z0) < 120 + lantai.sisi * 0.5;
        if (lantai.m.isEnabled(false) !== ya) lantai.m.setEnabled(ya);
      }
      if (beku) return;
      const V = cam.getViewMatrix().m,
        t = scene.useRightHandedSystem ? -1 : 1;
      v.set(V[2] * t, V[6] * t, V[10] * t);
      if (!paksa && B.Vector3.DistanceSquared(e, px) < 1 && B.Vector3.Dot(v, hd) > 0.9985) return;
      paksa = false;
      px.copyFrom(e);
      hd.copyFrom(v);
      for (const { m, h, penuh } of PT) {
        const a = h.pusat,
          r = h.r,
          d =
            (Math.hypot(
              Math.max(0, Math.abs(e.x - a[0]) - r[0]),
              Math.max(0, Math.abs(e.y - a[1]) - r[1]),
              Math.max(0, Math.abs(e.z - a[2]) - r[2]),
            ) *
              KEC) /
            KALIP;
        let i = HMT ? 1 : -1;
        while (i + 1 < K.ting.length && K.ting[i + 1] <= d) i++;
        const n = i < 0 ? penuh : h.lod[i] * 3;
        m.subMeshes[0].indexCount = Math.max(3, n);
        const ya = n > 0;
        if (m.isEnabled(false) !== ya) m.setEnabled(ya);
      }
      const tg = Math.tan(cam.fov / 2) * Math.hypot(1, E.getRenderWidth() / E.getRenderHeight()),
        cs = Math.cos(Math.min(3.1, Math.atan(tg) + 0.06)),
        sn = Math.sqrt(1 - cs * cs);
      for (const l of SL) l.n = 0;
      for (const u of UL) {
        const A = u.A;
        for (let i = 0; i < u.n; i++) {
          const q = i * 16,
            x = A[q + 12] - e.x,
            y = A[q + 13] + 0.7 - e.y,
            z = A[q + 14] - e.z,
            d = Math.sqrt(x * x + y * y + z * z);
          if (d > u.habis * KALI || (d > u.r && x * v.x + y * v.y + z * v.z < d * cs - u.r * 1.2 * sn))
            continue;
          const J = u.J,
            k = d < J[0] * KALI ? 0 : d < J[1] * KALI ? 1 : d < J[2] * KALI ? 2 : 3,
            l = u.L[k],
            a = l.a,
            w = l.n++ * 16;
          for (let c = 0; c < 16; c++) a[w + c] = A[q + c];
        }
      }
      kirim();
    };
    const kirim = () => {
      for (const l of SL) {
        const ya = l.n > 0;
        if (l.m.isEnabled(false) !== ya) l.m.setEnabled(ya);
        if (ya) {
          l.m.thinInstanceCount = l.n;
          l.m.thinInstanceBufferUpdated('matrix');
        }
      }
    };
    H.atur = (u = {}) => {
      for (const b of BH) {
        if (u.sunDir) b.setVector3('sunDir', B.Vector3.FromArray(u.sunDir).normalize());
        if (u.kabut) b.setColor3('kabut', new B.Color3(...u.kabut));
        for (const k of ['haze', 'fogD', 'fogK', 'udaraArah']) if (u[k] !== undefined) b.setFloat(k, u[k]);
      }
    };
    H.atur({ udaraArah: 1, ...o.udara });
    // bayangan: semua petak penuh dan semua kendaraan bentuk ringan, dari semua arah
    H.kait = cam => ({
      mesh: H.mesh.filter(m => !m._lantai),
      dekat: { jaring: [gab], dek: (x, z) => H.halangan(x, z) },
      sebelum() {
        beku = true;
        for (const p of PT) {
          p.m.setEnabled(!p.h.jauh);
          p.m.subMeshes[0].indexCount = p.penuh;
        }
        for (const l of SL) l.n = 0;
        for (const u of UL) {
          const l = u.L[2];
          l.a.set(u.A, l.n * 16);
          l.n += u.n;
        }
        kirim();
      },
      sesudah() {
        beku = false;
        paksa = true;
        if (cam) H.perbarui(0, cam.position);
      },
    });
    H.tampak = () => {
      let s = 0,
        g = 0;
      for (const m of H.mesh)
        if (m.isEnabled() && (m.alwaysSelectAsActiveMesh || scene.isActiveMesh?.(m) !== false)) {
          s += (m.subMeshes[0].indexCount / 3) * (m.hasThinInstances ? m.thinInstanceCount : 1);
          g++;
        }
      return { segitiga: s, panggilan: g };
    };
    H.segitiga = () => H.tampak().segitiga;
    H.gambar = () => H.tampak().panggilan;
    H.hitung = { petak: PT.length, segitiga: tri, kendaraan: UL.reduce((s, u) => s + u.n, 0), kisi: nk };
    return H;
  }
  // ---------- lantai tajam di sekitar titik mulai (2,7 cm per titik), menutup foto tanah 23 cm. Tepinya memudar, dan dari jauh kembali ke foto tanah
  const VL = `precision highp float;attribute vec3 position;uniform mat4 viewProjection;uniform vec3 eye;varying vec3 vP;void main(){vP=position;gl_Position=viewProjection*vec4(position,1.);float d=distance(position,eye);vec4 q=viewProjection*vec4(position+(eye-position)/d*min(.03+d*.003,d*.5),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`;
  const FL =
    () => `precision highp float;precision highp sampler2DArray;varying vec3 vP;uniform vec4 letak;uniform sampler2D lantaiT;${window.Bahan ? 'uniform sampler2DArray bahanT;' : ''}
${Tanah.GLSL_SERAGAM}${Tanah.GLSL_UDARA}${window.Bahan ? Bahan.GLSL : ''}${window.Cahaya ? Cahaya.GLSL_INTI : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caTerang(vec3 n,float t,float l){return vec3(1.);}vec3 caPasang(vec3 w,vec3 L){return w*L;}'}
void main(){vec2 u=(vP.xz-letak.xy)/letak.z+.5;vec4 t=texture2D(lantaiT,u);float d=distance(vP,eye),a=t.a*(1.-smoothstep(70.,120.,d));if(a<.01)discard;vec3 w=t.rgb,n=vec3(0.,1.,0.);
${window.Bahan && !(window.Mutu && Mutu.p.hemat) ? ` float px=max(length(dFdx(vP)),length(dFdy(vP))),k=1.-smoothstep(.008,.04,px);if(k>.01){vec4 b=texture(bahanT,vec3(vP.xz*.83,${Bahan.L.aspal}.)),r=texture(bahanT,vec3(vP.xz*.83,${Bahan.L.aspal + 1}.));w*=mix(1.,dot(bhWarna(b),vec3(.3,.6,.1))*(.5+.6*r.a),k*.5);vec2 m=bhMiring(r)*k*.5;n=normalize(vec3(-m.x,1.,-m.y));}` : ''}
 vec3 c=caPasang(w,caTerang(n,caTeduh(vP,vec3(0.,1.,0.)),caBuka(vP)));gl_FragColor=vec4(udara(c,vP),a);}`;
  async function pasangLantai(scene, o, H, BH) {
    const L = window.Lokasi && Lokasi.p.lantai;
    if (!L) return null;
    const [x0, z0, sisi] = L,
      G = await gambar(o.dasar + 'lantai.webp', window.Mutu && Mutu.p.hp ? 1536 : 0),
      t = B.RawTexture.CreateRGBATexture(G.d, G.w, G.h, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE);
    t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE;
    t.anisotropicFilteringLevel = Math.min(8, scene.getEngine().getCaps().maxAnisotropy || 1);
    const b = new B.ShaderMaterial(
      'kampusLantai',
      scene,
      { vertexSource: VL, fragmentSource: FL() },
      {
        attributes: ['position'],
        uniforms: ['viewProjection', 'eye', 'letak', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah'],
        samplers: ['lantaiT', ...(window.Bahan ? ['bahanT'] : [])],
        needAlphaBlending: true,
      },
    );
    b.setTexture('lantaiT', t);
    if (window.Bahan) b.setTexture('bahanT', Bahan.tekstur(scene));
    b.setVector4('letak', new B.Vector4(x0, z0, sisi, 0));
    b.setVector3('eye', B.Vector3.Zero());
    b.backFaceCulling = false;
    b.disableDepthWrite = true;
    const n = Math.round(sisi / 0.9375),
      P = new Float32Array((n + 1) * (n + 1) * 3),
      I = [];
    for (let j = 0, k = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const x = x0 - sisi / 2 + (sisi * i) / n,
          z = z0 - sisi / 2 + (sisi * j) / n;
        P[k++] = x;
        P[k++] = o.tinggi(x, z) + 0.004;
        P[k++] = z;
        if (i < n && j < n) {
          const a = j * (n + 1) + i;
          I.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
        }
      }
    const m = new B.Mesh('kampusLantai', scene),
      d = new B.VertexData();
    d.positions = P;
    d.indices = new Uint16Array(I);
    d.applyToMesh(m);
    m.material = b;
    m.isPickable = false;
    m.alphaIndex = -30;
    m.freezeWorldMatrix();
    m._lantai = 1;
    H.mesh.push(m);
    H.bahanLain.push(b);
    BH.push(b);
    return { m, x0, z0, sisi };
  }
  // ---------- permukiman di luar daerah peta: rumah beratap pelana 14 segitiga, warnanya acak tetap, tidak ikut bayangan maupun tabrakan
  function rumahJauh(scene, bahan, tinggi) {
    let q = 77;
    const r = () => {
        q = (q * 1664525 + 1013904223) >>> 0;
        return q / 4294967296;
      },
      dr = (x, z) =>
        Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.009 - 0.7) +
        0.6 * Math.sin(x * 0.023 - z * 0.017) +
        0.4 * Math.cos(z * 0.031 + x * 0.006),
      DD = [
        [0.8, 0.77, 0.7],
        [0.74, 0.72, 0.68],
        [0.66, 0.6, 0.5],
        [0.7, 0.74, 0.7],
        [0.6, 0.5, 0.42],
      ],
      AT = [
        [0.52, 0.29, 0.22],
        [0.46, 0.27, 0.21],
        [0.4, 0.26, 0.21],
        [0.5, 0.36, 0.29],
        [0.55, 0.54, 0.52],
      ],
      KL = new Map();
    for (let i = 0; i < 9000; i++) {
      const a = r() * 6.2832,
        R = 500 + 1000 * r() ** 0.8,
        x = Math.cos(a) * R,
        z = Math.sin(a) * R,
        w = 6 + r() * 5,
        l = 7 + r() * 8,
        h = 2.9 + (r() < 0.3 ? 3 : 0) + r() * 0.6,
        t = 1.4 + r() * 1.3,
        p = Math.round(r() * 4) * 0.7854 * 0.5 + 0.2 + (r() - 0.5) * 0.12,
        A = DD[(r() * 5) | 0],
        T = AT[(r() * 5) | 0],
        s = 0.85 + r() * 0.25;
      if (Math.max(Math.abs(x), Math.abs(z)) < 492 || dr(x, z) < 0.28 + (z < -300 && R < 800 ? 0.5 : 0))
        continue;
      const k = window.Mutu && Mutu.p.hp ? Math.min(7, (a * 1.2732) | 0) : 0;
      if (!KL.has(k)) KL.set(k, { P: [], N: [], W: [], I: [] });
      const g = KL.get(k),
        y = tinggi(Math.max(-478, Math.min(478, x)), Math.max(-478, Math.min(478, z))) - 0.4,
        c = Math.cos(p),
        e = Math.sin(p),
        W = w / 2,
        D = l / 2,
        O = 0.5;
      const muka = (T4, n, f) => {
        const o = g.P.length / 3;
        for (const v of T4) {
          g.P.push(x + v[0] * c - v[2] * e, y + v[1], z + v[0] * e + v[2] * c);
          g.N.push((n[0] * c - n[2] * e) * 127, n[1] * 127, (n[0] * e + n[2] * c) * 127, 0);
          g.W.push(f[0] * s * 255, f[1] * s * 255, f[2] * s * 255, 255);
        }
        g.I.push(o, o + 1, o + 2);
        if (T4.length > 3) g.I.push(o, o + 2, o + 3);
      };
      for (const u of [-1, 1]) {
        muka(
          [
            [-W, 0, D * u],
            [W, 0, D * u],
            [W, h, D * u],
            [-W, h, D * u],
          ],
          [0, 0, u],
          A,
        );
        muka(
          [
            [W * u, 0, -D],
            [W * u, 0, D],
            [W * u, h, D],
            [W * u, h, -D],
          ],
          [u, 0, 0],
          A,
        );
        muka(
          [
            [-W, h, D * u],
            [W, h, D * u],
            [0, h + t, D * u],
          ],
          [0, 0, u],
          A,
        );
        const m = Math.hypot(t, W);
        muka(
          [
            [(W + O) * u, h - (O * t) / W, -D - O],
            [(W + O) * u, h - (O * t) / W, D + O],
            [0, h + t, D + O],
            [0, h + t, -D - O],
          ],
          [(t / m) * u, W / m, 0],
          T,
        );
      }
    }
    const M = [],
      C = v => (v < 0 ? 0 : v > 255 ? 255 : v);
    for (const [k, g] of KL) {
      const n = g.P.length / 3,
        m = jala(
          'kampusJauh' + k,
          scene,
          {
            P: new Float32Array(g.P),
            N: Int8Array.from(g.N),
            U: new Float32Array(n * 2),
            W: Uint8Array.from(g.W, C),
            J: new Uint8Array(n * 4),
            I: new Uint32Array(g.I),
          },
          bahan,
        ),
        b = B.Vector3.Zero(),
        a = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      for (let i = 0; i < n * 3; i++) {
        const e = i % 3;
        a[e] = Math.min(a[e], g.P[i]);
        a[e + 3] = Math.max(a[e + 3], g.P[i]);
      }
      m.setBoundingInfo(new B.BoundingInfo(new B.Vector3(a[0], a[1], a[2]), new B.Vector3(a[3], a[4], a[5])));
      new B.SubMesh(0, 0, n, 0, g.I.length, m, m, true);
      if (m.subMeshes.length > 1) m.subMeshes.splice(0, m.subMeshes.length - 1);
      m._lantai = 1;
      M.push(m);
    }
    return M;
  }
  return { pasang };
})();
