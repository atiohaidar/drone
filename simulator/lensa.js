// Lintasan akhir layar (kamera drone kecil) dan suasana udara. Satu nama global: Lensa. Antarmuka di KONTRAK.md, cara menyambung dan angka ukur di referensi/riset/lensa/SAMBUNG.md.
// Adegan tetap digambar ke kanvas seperti biasa (anti gerigi MSAA 4x milik kanvas, tepi daun ikut halus). Sesudah kamera selesai, kanvas disalin ke tekstur lalu digambar ulang sekali. Mutu 0 = tidak melakukan apa-apa.
// Lintasan: salin -> 1/4 (sorot + terang) -> 1/8 -> 1/16 -> naik 1/8 -> 1x1 pencahayaan otomatis -> layar penuh (10 ambil tekstur, FPV 12, silau +1).
window.Lensa = (() => {
const B = BABYLON, jepit = (x, a, b) => x < a ? a : x > b ? b : x, halus = (a, b, x) => { x = jepit((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// ---------- lensa ----------
const VS = `attribute vec2 position;varying vec2 vU;void main(){vU=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const VL = `attribute vec2 position;uniform highp sampler2D ukurT;uniform float pakai;varying vec2 vU;varying vec2 vE;
void main(){vec4 e=texelFetch(ukurT,ivec2(0),0);vE=vec2(((e.r*256.+e.g)*255./65535.-.5)*pakai,smoothstep(.01,.12,e.b));vU=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
const TERANG = `const vec3 LM=vec3(.2126,.7152,.0722);\n`;
// 1/4: empat ambil di sela piksel = rata-rata 4x4 piksel penuh, jadi titik terang kecil tidak berkedip. rgb = bagian sorot, a = terang
const F4 = `precision highp float;varying vec2 vU;uniform sampler2D asal;uniform vec2 px;${TERANG}
vec4 s(vec2 o){vec3 c=texture2D(asal,vU+o*px).rgb;return vec4(c*smoothstep(.87,1.,max(c.r,max(c.g,c.b))),dot(c,LM));}
void main(){gl_FragColor=(s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25;}`;
const FT = `precision highp float;varying vec2 vU;uniform sampler2D asal;uniform vec2 px;
void main(){gl_FragColor=texture2D(asal,vU)*.5+(texture2D(asal,vU-px)+texture2D(asal,vU+px)+texture2D(asal,vU+vec2(px.x,-px.y))+texture2D(asal,vU+vec2(-px.x,px.y)))*.125;}`;
const FN = `precision highp float;varying vec2 vU;uniform sampler2D asal,dekat;uniform vec2 px;
void main(){vec4 c=texture2D(asal,vU+vec2(-2.,0.)*px)+texture2D(asal,vU+vec2(2.,0.)*px)+texture2D(asal,vU+vec2(0.,2.)*px)+texture2D(asal,vU+vec2(0.,-2.)*px)+2.*(texture2D(asal,vU-px)+texture2D(asal,vU+px)+texture2D(asal,vU+vec2(px.x,-px.y))+texture2D(asal,vU+vec2(-px.x,px.y)));
gl_FragColor=c/12.*.6+texture2D(dekat,vU)*.4;}`;
// pencahayaan otomatis, 1x1 piksel, nilai lama dibaca dari bingkai sebelumnya (tidak pernah dibaca CPU). rg = 16 bit nilai -.5..+.5, ba = 16 bit banyaknya sorot
const FE = `precision highp float;varying vec2 vU;uniform sampler2D asal;uniform highp sampler2D lama;uniform vec4 laju;uniform vec2 batas;
void main(){float w=0.,m=0.,b=0.;for(int j=0;j<8;j++)for(int i=0;i<14;i++){vec2 u=(vec2(float(i),float(j))+.5)/vec2(14.,8.),q=u-vec2(.5,.45);float k=1.-1.3*dot(q,q);vec4 c=texture2D(asal,u);m+=c.a*k;b+=c.g*k;w+=k;}m/=w;b/=w;
float t=m>batas.y?-min((m-batas.y)*.9,.26):min((batas.x-m)*.9,.24)*step(m,batas.x);
vec4 e=texelFetch(lama,ivec2(0),0);float v=(e.r*255.*256.+e.g*255.)/65535.-.5;
v=laju.z>.5?t:v+(t-v)*(t<v?laju.x:laju.y);float z=(e.b*255.*256.+e.a*255.)/65535.;b=laju.z>.5?b:z+(b-z)*laju.w;
vec2 n=floor(clamp(vec2(v+.5,b),0.,1.)*65535.+.5),h=floor(n/256.);gl_FragColor=vec4(h.x,n.x-h.x*256.,h.y,n.y-h.y*256.)/255.;}`;
// layar penuh. Lunak lensa (3x3) lalu penajaman lebar 1,5 piksel, setelannya dicocokkan ke pita halus frame asli. Butiran: acak bilangan bulat per piksel per bingkai, tidak ada petak yang berulang
const FL = `precision highp float;precision highp int;varying vec2 vU;varying vec2 vE;uniform sampler2D asal,sorotT,kotorT;uniform vec4 layar,tajam,nada,silau,silauP;uniform vec2 gerak;uniform float bibit;${TERANG}
#define T(x,y) texture2D(asal,u+vec2(x,y)*layar.zw).rgb
// warna akhir: kontras lembut di tengah (gelap lebih dalam, terang lebih terang, ujungnya tetap), warna sedikit lebih penuh kecuali yang sudah jenuh, nada tengah hangat. Angkanya dicocokkan ke sebaran terang dan warna dua frame asli
vec3 warnaAkhir(vec3 c){c+=.40*c*(1.-c)*(c*2.-1.);float l=dot(c,LM),j=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));return max(mix(vec3(l),c,1.11-.2*j)+vec3(.014,.002,-.018)*(l*(1.-l)*4.)*(1.-l*.6),0.);}
uint aduk(uint v){v=v*747796405u+2891336453u;v=((v>>((v>>28u)+4u))^v)*277803737u;return (v>>22u)^v;}
void main(){vec2 u=vU,q=vU*2.-1.;float r2=dot(q*vec2(1.,layar.y/layar.x),q*vec2(1.,layar.y/layar.x));
if(gerak.x>0.)u.x+=gerak.x*sin(vU.y*31.+gerak.y)*layar.z;
vec3 c=T(0.,0.);
#ifdef RINGAN
vec3 f=(T(-1.5,-1.5)+T(1.5,-1.5)+T(-1.5,1.5)+T(1.5,1.5))*.25;c+=clamp(dot(c-f,LM)*tajam.y*.55,-tajam.w,tajam.z);
#else
vec3 a=c,n=(T(-.5,-.5)+T(.5,-.5)+T(-.5,.5)+T(.5,.5))*.25,f=(T(-1.5,-1.5)+T(1.5,-1.5)+T(-1.5,1.5)+T(1.5,1.5))*.25;c=mix(c,n,tajam.x)+clamp(dot(n-f,LM)*tajam.y,-tajam.w,tajam.z);
if(silauP.w>0.){vec2 k=q*r2*silauP.w;c.r+=T(k.x,k.y).r-a.r;c.b+=T(-k.x,-k.y).b-a.b;}
c=clamp(c,0.,1.);c+=vE.x*c*(1.-c);vec3 s=texture2D(sorotT,vU).rgb*nada.x;
if(silau.w>0.){vec2 g=(q-silauP.xy)*vec2(1.,layar.y/layar.x);float w=silau.w*vE.y*exp(-dot(g,g)*.55);s+=silau.rgb*w;if(silauP.z>0.){float d=texture2D(kotorT,vU).r;s+=silau.rgb*d*silauP.z*vE.y*(.25+w*4.);}}
c+=s*(1.-c);
#endif
c=warnaAkhir(clamp(c,0.,1.));vec3 h=max(1.-c*6.25,0.);c+=nada.y*h*h;c*=1.-nada.z*r2;
uvec2 g=uvec2(gl_FragCoord.xy);uint z=aduk(g.x+aduk(g.y+aduk(uint(bibit))));float b=float(z&65535u)/65535.+float(z>>16u)/65535.-1.;c+=b*nada.w*(1.-.6*dot(c,LM));
gl_FragColor=vec4(c,1.);}`;

function pasang(scene, kamera, o = {}) {
  const eng = scene.getEngine(), gl = eng._gl, Cn = B.Constants, S = { mutu: 1, sorot: .16, silau: 1, butir: 1, tajam: 1, otomatis: 1, ...o }, f = new B.Vector3(), arah = new B.Vector3(0, 1, 0), layar = new B.Vector3(), lalu = new B.Vector3(1e9, 0, 0), laluF = new B.Vector3(), titik = new B.Vector3();
  if (S.sunDir) arah.copyFromFloats(...S.sunDir).normalize(); const adaMatahari = () => arah.y < .9999;
  let W = 0, H = 0, tx = null, ew = null, er = null, kotor = null, ganti = 0, pertama = true, lepas = false, muat = 0, tunda = 0, no = 1, fpvK = 0, getarK = 0, cepatK = 0, waktu = 0, silauK = 0, sx = 0, sy = 0, rusak = '';
  const buat = (n, fs, u, s, vs = VS, defines = '') => new B.EffectWrapper({ engine: eng, name: 'lensa-' + n, vertexShader: vs, fragmentShader: defines + fs, uniformNames: u, samplerNames: s });
  function alat() {
    er = new B.EffectRenderer(eng, { positions: [-1, -1, 3, -1, -1, 3], indices: [0, 1, 2] }); er.draw = () => eng.drawElementsType(Cn.MATERIAL_TriangleFillMode, 0, 3);   // satu segitiga besar: tidak ada garis miring di tengah layar
    ew = { k4: buat('4', F4, ['px'], ['asal']), k8: buat('8', FT, ['px'], ['asal']), naik: buat('naik', FN, ['px'], ['asal', 'dekat']), ukur: buat('ukur', FE, ['laju', 'batas'], ['asal', 'lama']) };
    const u = ['layar', 'tajam', 'nada', 'silau', 'silauP', 'gerak', 'bibit', 'pakai'], s = ['asal', 'sorotT', 'kotorT', 'ukurT']; ew.penuh = buat('penuh', FL, u, s, VL); ew.ringan = buat('ringan', FL, u, s, VL, '#define RINGAN\n');
    let sumber = null, dx = 0, dy = 0; const px = (w, t) => w.onApplyObservable.add(() => { const e = w.effect; e._bindTexture('asal', sumber.texture); e.setFloat2('px', 1 / sumber.width, 1 / sumber.height); if (t) t(e); });
    px(ew.k4); px(ew.k8); px(ew.naik, e => e._bindTexture('dekat', tx.k8.texture));
    ew.ukur.onApplyObservable.add(() => { const e = ew.ukur.effect, d = Math.min(tunda, .25); e._bindTexture('asal', tx.k16.texture); e._bindTexture('lama', tx.e[1 - ganti].texture); e.setFloat4('laju', 1 - Math.exp(-d / 1.1), 1 - Math.exp(-d / 2), pertama ? 1 : 0, 1 - Math.exp(-d / .7)); e.setFloat2('batas', .40, .66); });
    const terap = w => w.onApplyObservable.add(() => {
      const e = w.effect, k = 1 + .7 * fpvK, m = halus(0, .6, muat), kecil = Math.min(1, H / 1080); e._bindTexture('asal', tx.asal.texture); e._bindTexture('ukurT', tx.e[ganti].texture); if (w === ew.penuh) { e._bindTexture('sorotT', tx.n8.texture); e._bindTexture('kotorT', kotor); }
      e.setFloat4('layar', W, H, 1 / W, 1 / H); e.setFloat4('tajam', (.33 + .05 * fpvK + .06 * cepatK * fpvK) * kecil, (.2 + .08 * fpvK) * S.tajam, .05, .07);
      e.setFloat4('nada', S.sorot * (1 + .25 * fpvK), .012, .026 * (1 + 1.1 * fpvK), 1.2 / 255 * k * S.butir); e.setFloat2('gerak', getarK * fpvK * .8, waktu * 47); e.setFloat('bibit', no); e.setFloat('pakai', S.otomatis * m);
      e.setFloat4('silau', 1, .985, .945, silauK * .13 * S.silau * m); e.setFloat4('silauP', sx, sy, halus(.45, .9, silauK) * .035 * S.silau * m, fpvK * .55);
    }); terap(ew.penuh); terap(ew.ringan); alat.sumber = t => { sumber = t; };
  }
  const buangTekstur = () => { if (!tx) return; for (const t of [tx.asal, tx.k4, tx.k8, tx.k16, tx.n8, ...tx.e]) t.dispose(); tx = null; };
  function ukuran(w, h) {
    buangTekstur(); W = w; H = h; const alfa = gl.getContextAttributes().alpha !== false, t = (n, w, h, s = Cn.TEXTURE_BILINEAR_SAMPLINGMODE, f = Cn.TEXTUREFORMAT_RGBA) => eng.createRenderTargetTexture({ width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) }, { generateDepthBuffer: false, generateStencilBuffer: false, generateMipMaps: false, samplingMode: s, format: f, type: Cn.TEXTURETYPE_UNSIGNED_BYTE, label: 'lensa-' + n });
    tx = { asal: t('asal', w, h, undefined, alfa ? undefined : Cn.TEXTUREFORMAT_RGB), k4: t('4', w / 4, h / 4), k8: t('8', w / 8, h / 8), k16: t('16', w / 16, h / 16), n8: t('n8', w / 8, h / 8), e: [0, 1].map(i => t('e' + i, 1, 1, Cn.TEXTURE_NEAREST_SAMPLINGMODE)) }; pertama = true;
  }
  // kotoran lensa: bintik dan usapan kabur, dibuat dari kode. Hanya tampak saat menghadap matahari
  function buatKotor() {
    const n = 256, m = 144, k = document.createElement('canvas'); k.width = n; k.height = m; const g = k.getContext('2d'); let a = 7; const r = () => (a = a * 16807 % 2147483647) / 2147483647; g.fillStyle = '#000'; g.fillRect(0, 0, n, m); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) { const x = r() * n, y = r() * m, R = 1.5 + r() ** 3 * 13, v = .05 + r() * .16, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(255,255,255,${v})`); q.addColorStop(.7, `rgba(255,255,255,${v * .7})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
    g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = r() * n, y = r() * m, s = r() * 6.3, l = 14 + r() * 40; g.strokeStyle = `rgba(255,255,255,${.02 + r() * .035})`; g.lineWidth = 3 + r() * 7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(s) * l, y + Math.sin(s) * l, x + Math.cos(s + .5) * l * 1.8, y + Math.sin(s + .5) * l * 1.8); g.stroke(); }
    const d = new Uint8Array(g.getImageData(0, 0, n, m).data.buffer); return eng.createRawTexture(d, n, m, Cn.TEXTUREFORMAT_RGBA, false, false, Cn.TEXTURE_BILINEAR_SAMPLINGMODE);
  }
  const siap = () => { for (const k in ew) if (!ew[k].effect.isReady()) return false; return true; }, lintas = (w, s, t) => { alat.sumber(s); er.render(w, t); };
  function gambar(cam) {
    if (cam !== kamera || cam.outputRenderTarget || S.mutu <= .01 || lepas || eng._currentRenderTarget || gl.isContextLost()) return; if (!ew) { alat(); kotor = buatKotor(); } if (!siap()) return;
    const w = eng.getRenderWidth(), h = eng.getRenderHeight(); if (w < 2 || h < 2) return; if (!tx || w !== W || h !== H) ukuran(w, h);
    eng._bindTextureDirectly(gl.TEXTURE_2D, tx.asal.texture, true); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h); eng._bindTextureDirectly(gl.TEXTURE_2D, null);
    eng.setAlphaMode(Cn.ALPHA_DISABLE); eng.setColorWrite(true); const penuh = S.mutu >= .5;
    if (penuh) { lintas(ew.k4, tx.asal, tx.k4); lintas(ew.k8, tx.k4, tx.k8); lintas(ew.k8, tx.k8, tx.k16); lintas(ew.naik, tx.k16, tx.n8); ganti = 1 - ganti; lintas(ew.ukur, tx.k16, tx.e[ganti]); pertama = false; tunda = 0; } else { muat = 0; pertama = true; }
    er.render(penuh ? ew.penuh : ew.ringan); scene.resetCachedMaterial();
  }
  const pantau = scene.onAfterCameraRenderObservable.add(c => { if (rusak) return; try { gambar(c); } catch (e) { rusak = String(e && e.message || e); console.warn('[lensa] dimatikan:', rusak); } });   // galat apa pun: gambar asli di kanvas tetap tampil
  function bersih() { buangTekstur(); if (ew) for (const k in ew) ew[k].dispose(); if (er) er.dispose(); if (kotor) kotor.dispose(); ew = er = kotor = null; }
  const putus = eng.onContextLostObservable.add(() => bersih()), pulih = eng.onContextRestoredObservable.add(() => { rusak = ''; muat = .6; pertama = true; });   // konteks hilang: semua dibuat lagi di bingkai berikutnya
  const L = {
    perbarui(dt, k) {
      dt = jepit(+dt || 0, 0, .25); waktu = (waktu + dt) % 1000; tunda += dt; no = no % 65521 + 1; muat = Math.min(1, muat + dt); const a = 1 - Math.exp(-dt * 5); fpvK += ((k && k.fpv ? 1 : 0) - fpvK) * a; if (dt === 0) fpvK = k && k.fpv ? 1 : 0; getarK += (jepit(k && k.getar || 0, 0, 1) - getarK) * a; cepatK += (jepit((k && k.kecepatan || 0) / 15, 0, 1) - cepatK) * a;
      const p = kamera.globalPosition; f.copyFromFloats(0, 0, scene.useRightHandedSystem ? -1 : 1); B.Vector3.TransformNormalToRef(f, kamera.getWorldMatrix(), f); f.normalize(); if (B.Vector3.DistanceSquared(p, lalu) > 900 || B.Vector3.Dot(f, laluF) < .3) { pertama = true; muat = 1; } lalu.copyFrom(p); laluF.copyFrom(f);   // kamera berpindah tempat: pencahayaan langsung pas
      const s = adaMatahari() ? B.Vector3.Dot(f, arah) : 0; silauK = halus(.28, .97, s); if (silauK > 0) { const t = Math.tan(kamera.fov / 2), v = kamera.getViewMatrix(); B.Vector3.TransformNormalToRef(arah, v, titik); const z = Math.max(.08, Math.abs(titik.z)); sx = jepit(titik.x / z / t / eng.getAspectRatio(kamera), -3, 3); sy = jepit(titik.y / z / t, -3, 3); }
    },
    atur(o) { Object.assign(S, o); if (o.sunDir) arah.copyFromFloats(...o.sunDir).normalize(); if (o.mutu !== undefined) L.mutu(o.mutu); },
    mutu(m) { if (m === undefined) return S.mutu; S.mutu = jepit(+m || 0, 0, 1); if (S.mutu <= .01) buangTekstur(); return S.mutu; },   // 0 mati total, di bawah .5 ringan (5 ambil tekstur, tanpa sorot dan pencahayaan otomatis), .5 ke atas penuh
    keadaan: () => ({ mutu: S.mutu, siap: !!ew && siap(), rusak, ukuran: [W, H], silau: silauK }), _ukur: () => { if (!tx) return null; const b = new Uint8Array(4); eng.bindFramebuffer(tx.e[ganti]); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); eng.unBindFramebuffer(tx.e[ganti]); return [(b[0] * 256 + b[1]) / 65535 - .5, b[2] / 255]; },   // hanya untuk tes
    buang() { lepas = true; scene.onAfterCameraRenderObservable.remove(pantau); eng.onContextRestoredObservable.remove(pulih); eng.onContextLostObservable.remove(putus); bersih(); }
  };
  alat(); kotor = buatKotor(); return L;
}

// ---------- suasana: asap + burung, debu, riak (paling banyak 3 draw call) ----------
const UDARA0 = `vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}`, SERAGAM = `uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n`, NJ = 12, JEDA = .14;
const VA = `precision highp float;precision highp int;attribute vec3 position;attribute vec4 sumber,sifat;uniform mat4 viewProjection;uniform float waktu;uniform vec3 angin;varying vec4 vS;varying vec3 vP;varying vec3 vG;varying vec2 vW;TANAH
vec3 sumbu(float t){float a=sumber.w*6.2831;vec3 g=normalize(vec3(-angin.z,0.,angin.x)+1e-4);return sumber.xyz+vec3(0.,sifat.x*pow(t,.8),0.)+angin*sifat.x*.62*pow(t,1.7)+g*sifat.y*(.55*sin(t*7.-waktu*.31+a)+.3*sin(t*15.-waktu*.52+a*2.))*t;}
void main(){vec3 p;if(sifat.w<.5){float t=position.y;p=sumbu(t);vec3 d=normalize(vec3(0.,1.,0.)+angin*.5),v=normalize(eye-p),s=cross(d,v);s/=max(length(s),.25);float w=sifat.y*(.3+2.1*pow(t,.75));p+=s*w*position.x;vS=vec4(position.x,t,sumber.w,0.);vW=vec2(w,sifat.x);
vG=vec3(sifat.z*smoothstep(8.,30.,distance(p,eye)),sifat.x/sifat.y,smoothstep(0.,1.5,p.y-tinggiTanah(p.xz)));vP=p;gl_Position=viewProjection*vec4(p+v*2.5,1.);}
else{vW=vec2(0.);float a=sumber.w,k=waktu*sifat.y+a,o=sifat.w;vec3 c=sumber.xyz+vec3(cos(k),0.,sin(k))*sifat.x+vec3(sin(k*2.3+o)*7.,sin(k*3.1+o)*3.5,cos(k*1.9+o)*7.),f=normalize(vec3(-sin(k),0.,cos(k)))*sign(sifat.y),r=vec3(f.z,0.,-f.x);
float kp=waktu*(9.+o*1.7)+o*5.,tk=.3+.7*step(.2,sin(waktu*.7+o*2.4));p=c+f*position.z*sifat.z+r*position.x*sifat.z+vec3(0.,1.,0.)*sifat.z*abs(position.x)*(.12+.55*sin(kp)*tk);float d=distance(c,eye);vS=vec4(0.,0.,0.,1.);vG=vec3(.8*smoothstep(25.,60.,d)*(1.-smoothstep(320.,480.,d)),0.,1.);vP=p;gl_Position=viewProjection*vec4(p,1.);}}`;
const FA = `precision highp float;varying vec4 vS;varying vec3 vP;varying vec3 vG;varying vec2 vW;uniform sampler2D acakT;uniform float waktu;UDARA
void main(){float a;vec3 c;if(vS.w<.5){float u=vS.x,t=vS.y,e=1.-u*u;vec2 q=vec2(u*vW.x*.042+vS.z*7.,pow(t,.8)*vW.y*.042-waktu*.05);float n=texture2D(acakT,q).r,m=texture2D(acakT,q*2.3+vec2(.37,-waktu*.02)).g;
float d=smoothstep(0.,1.,(n*.95+m*.65-.76)*1.7+e*1.05-.30-.16*t);a=vG.x*vG.z*d*min(1.,e*1.6)*smoothstep(0.,.05,t)*mix(1.8,1.25,smoothstep(.05,.5,t))*(1.-t);
float s=max(dot(normalize(vP-eye),sunDir),0.);c=mix(vec3(.76,.80,.84),vec3(.93,.94,.95),clamp(.42+.5*n+.4*s*s,0.,1.));}else{a=vG.x;c=vec3(.13,.13,.12);}
if(a<.003)discard;float d=length(vP-eye);gl_FragColor=vec4(udara(c,vP),min(a,.85)*exp(-d*haze*.6));}`;
const VB = `precision highp float;precision highp int;attribute vec3 position;attribute vec4 acak;uniform mat4 viewProjection,view;uniform float waktu,layarH,laju,lewat;uniform vec3 angin,tona;uniform vec4 jejak[${NJ}];varying vec4 vS;varying vec3 vP;TANAH
void main(){vec3 kn=vec3(view[0][0],view[1][0],view[2][0]),at=vec3(view[0][1],view[1][1],view[2][1]),p;if(position.z<.5){vec3 L=vec3(18.,10.,18.);p=mod(acak.xyz*L+angin*waktu*.5+vec3(sin(waktu*.4+acak.w*40.),sin(waktu*.3+acak.x*50.),cos(waktu*.35+acak.y*60.))*.35-eye,L)-L*.5+eye;
vec3 v=p-eye;float d=length(v),r=mix(.0016,.0048,acak.w*acak.w),m=d*1.15/layarH,s=pow(max(dot(v/d,sunDir),0.),6.);vS=vec4(position.xy,min(1.,r*r/(m*m))*s*.55*laju*smoothstep(.5,1.4,d)*(1.-smoothstep(6.5,9.,d)),1.);r=max(r,m);p+=(kn*position.x+at*position.y)*r;vP=p;gl_Position=vS.z<.01?vec4(2.,2.,2.,1.):viewProjection*vec4(p,1.);return;}
float U=1.5,um=fract(waktu/U+acak.x)*U,no=floor(waktu/U+acak.x),i=um<lewat?um/max(lewat,.001):1.+(um-lewat)/${JEDA},h=fract(acak.y*7.13+no*.618);i=min(i,${NJ - 1}.);int k=int(i);vec4 a=jejak[k],b=jejak[min(k+1,${NJ - 1})],j=distance(a.xz,b.xz)>4.?a:mix(a,b,fract(i));
if(j.w<.01){vS=vec4(0.);vP=eye;gl_Position=vec4(2.,2.,2.,1.);return;}
float sd=6.2831*fract(acak.z+no*.381),jr=.22+(.5+2.3*h)*(1.-exp(-2.3*um));p=vec3(j.x+cos(sd)*jr,0.,j.z+sin(sd)*jr)+angin*um*.4;float g=tinggiTanah(p.xz);g=g<-1e8?j.y:g;float r=(.09+.5*um)*(.55+.9*acak.w);p.y=g+r*.45+.35*um*acak.w;p+=(kn*position.x+at*position.y)*r;
float um1=um/U;vS=vec4(position.xy,j.w*.40*smoothstep(0.,.12,um1)*(1.-um1)*(1.-um1)*smoothstep(.5,2.,distance(p,eye))*smoothstep(-.02,.3,p.y-g),2.+fract(acak.x*9.));vP=p;gl_Position=viewProjection*vec4(p,1.);}`;
const FB = `precision highp float;varying vec4 vS;varying vec3 vP;uniform sampler2D acakT;uniform vec3 tona;uniform float waktu;UDARA
void main(){float r=dot(vS.xy,vS.xy);if(r>1.)discard;float a=vS.z;vec3 c;if(vS.w<1.5){a*=1.-r;c=vec3(1.,.985,.94);}else{float n=texture2D(acakT,vS.xy*.13+vec2(vS.w*5.,waktu*.03)).r;a*=(1.-r)*(1.-r)*smoothstep(.2,.75,n+.25*(1.-r))*1.5;c=tona*(.98+.30*n);}if(a<.003)discard;gl_FragColor=vec4(udara(c,vP),a);}`;
const VR = `precision highp float;precision highp int;attribute vec3 position;uniform mat4 viewProjection;uniform vec4 riak;varying vec3 vP;varying vec2 vQ;TANAH
void main(){vec3 p=riak.xyz+position;float g=tinggiTanah(p.xz);p.y=(g<-1e8?riak.y:g)+.03;vQ=position.xz;vP=p;gl_Position=viewProjection*vec4(p,1.);gl_Position.z-=.0004*gl_Position.w;}`;
const FR = `precision highp float;varying vec3 vP;varying vec2 vQ;uniform sampler2D acakT;uniform float waktu;uniform vec4 riak;UDARA
void main(){float r=length(vQ);vec2 d=vQ/max(r,.01);float n=texture2D(acakT,vP.xz*.42+d*-waktu*.35).r,m=texture2D(acakT,vP.xz*1.3-d*waktu*.9).g,w=fwidth(r)*30.,s=(sin(r*30.-waktu*13.+n*4.)*.75+(m-.5)*1.7)*smoothstep(.1,.5,r)*exp(-r*.75)*(1.-smoothstep(1.7,2.7,r))*(1.-smoothstep(1.,3.,w));
vec3 v=normalize(eye-vP);float f=.25+.75*pow(1.-max(v.y,0.),3.);float a=clamp(abs(s),0.,1.)*riak.w*(s>0.?.62*f+.24:.42);if(a<.004)discard;gl_FragColor=vec4(udara(s>0.?vec3(.84,.86,.87):vec3(.20,.23,.18),vP),a);}`;
//            0 lain  1 sawah 2 pematang 3 rumput 4 hutan 5 jalan 6 rel 7 bangunan 8 air
const DEBU = [.8, 0, .55, .22, .08, .42, .6, .12, 0], RIAK = [0, .85, 0, 0, 0, 0, 0, 0, 1], TONA = [[.63, .56, .45], [.5, .5, .42], [.60, .54, .42], [.58, .54, .40], [.5, .46, .36], [.62, .61, .58], [.60, .57, .52], [.62, .60, .56], [.5, .5, .45]];

function suasana(scene, o = {}) {
  const eng = scene.getEngine(), J = o.paket || {}, S = o.udara || {}, sun = new B.Vector3(...(o.sunDir || S.sunDir || J.matahari || [.408, .809, -.423])).normalize(), kelas = o.kelas || (() => 0), tinggi = o.tinggi || (() => 0), kuat = { asap: 1, debu: 1, burung: 1, baling: 1, ...o.kuat }, Tn = window.Tanah;
  let a = 4711; const r = () => (a = a * 16807 % 2147483647) / 2147483647, angin = new B.Vector3(...(o.angin || [-.86, 0, .34])), arahU = Tn && Tn.GLSL_UDARA && S.udaraArah !== 0 ? 1 : 0;
  // noda acak 128 yang menyambung di tepinya
  const acakT = (() => { const n = 128, A = [new Float32Array(n * n), new Float32Array(n * n)], d = new Uint8Array(n * n * 4); for (const K of A) { for (let f = 4, v = .5; f <= 32; f *= 2, v *= .55) { const g = Float32Array.from({ length: f * f }, r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * f, Y = y / n * f, i = X | 0, j = Y | 0, s = halus(0, 1, X - i), t = halus(0, 1, Y - j), q = (p, q) => g[(q % f) * f + p % f]; K[y * n + x] += v * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t); } } let lo = 9, hi = -9; for (const e of K) { lo = Math.min(lo, e); hi = Math.max(hi, e); } for (let i = 0; i < K.length; i++) K[i] = (K[i] - lo) / (hi - lo); }
    for (let i = 0; i < n * n; i++) { d[i * 4] = A[0][i] * 255; d[i * 4 + 1] = A[1][i] * 255; d[i * 4 + 3] = 255; } const t = new B.RawTexture(d, n, n, B.Constants.TEXTUREFORMAT_RGBA, scene, true, false, B.Texture.TRILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; return t; })();
  const punyaT = !!(o.tinggiT && o.luar && Tn && Tn.GLSL_TINGGI), TANAH = '\n' + (punyaT ? 'uniform highp sampler2D tinggiT;uniform vec4 luar;' + Tn.GLSL_TINGGI : 'float tinggiTanah(vec2 w){return -1e9;}') + '\n';   // tanpa tekstur tinggi: tinggi di titik drone yang dipakai
  const U = '\n' + SERAGAM + (arahU ? Tn.GLSL_UDARA : UDARA0) + '\n', bahan = (n, vs, fs, at, un) => { const m = new B.ShaderMaterial('lensa-' + n, scene, { vertexSource: vs.replace('TANAH', () => (/VA|asap|debu/.test(n) ? 'uniform vec3 eye,sunDir;' : '') + TANAH), fragmentSource: fs.replace('UDARA', () => U) }, { attributes: at, uniforms: ['viewProjection', 'view', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah', 'waktu', 'luar', ...un], samplers: punyaT ? ['acakT', 'tinggiT'] : ['acakT'], needAlphaBlending: true }); m.backFaceCulling = false; m.disableDepthWrite = true; m.alphaMode = B.Constants.ALPHA_COMBINE; m.setTexture('acakT', acakT); if (punyaT) { m.setTexture('tinggiT', o.tinggiT); m.setVector4('luar', o.luar); } return m; };
  const jaring = (n, m, p, ix, x = {}) => { const j = new B.Mesh('lensa-' + n, scene); j.setVerticesData('position', p); for (const k in x) j.setVerticesData(k, x[k], false, 4); j.setIndices(ix); j.material = m; j.alwaysSelectAsActiveMesh = true; j.isPickable = false; j.subMeshes[0].setBoundingInfo(j.getBoundingInfo()); j.freezeWorldMatrix(); return j; };

  // sumber asap: sela kampung (tidak di atas atap, ada rumah di dekatnya) dan satu di lereng. o.asap = [[x, z, tinggi, kuat], ...] menimpa
  function cariAsap() {
    if (o.asap) return o.asap.map(q => [q[0], tinggi(q[0], q[1]), q[1], q[2] || 28, q[3] || .8]); const R = (J.bangunan || []).filter(b => b.jenis === 'rumah' && Math.max(Math.abs(b.x), Math.abs(b.z)) < 420).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)), out = [], dekat = (x, z) => { let m = 1e9; for (const b of J.bangunan || []) m = Math.min(m, Math.hypot(b.x - x, b.z - z) - Math.max(b.lebar, b.panjang) / 2); return m; }, jauhLain = (x, z, d) => out.every(q => Math.hypot(q[0] - x, q[2] - z) > d);
    for (let i = 0; i < 900 && out.length < 3 && R.length; i++) { const b = out.length < 2 ? R[r() * Math.min(R.length, 40) | 0] : R[r() * R.length | 0], s = r() * 6.283, d = 7 + r() * (out.length ? 9 : 22), x = b.x + Math.cos(s) * d, z = b.z + Math.sin(s) * d, m = dekat(x, z), k = kelas(x, z); if (m < (out.length ? 1.5 : 6) || m > (out.length ? 9 : 22) || k === 5 || k === 6 || k === 8 || k === 1 || !jauhLain(x, z, 110)) continue; out.push([x, tinggi(x, z), z, out.length === 1 ? 20 : 28 + r() * 9, .72 + r() * .2]); }
    const K = 420; for (let i = 0, n = 0; i < 900 && n < 1; i++) { const x = (r() * 2 - 1) * K, z = (r() * 2 - 1) * K, y = tinggi(x, z), k = kelas(x, z); if (k !== 3 || y < (J.tinggi ? J.tinggi.min + (J.tinggi.max - J.tinggi.min) * .45 : 20) || !jauhLain(x, z, 120)) continue; out.push([x, y, z, 40, .7]); n++; } return out;
  }
  const A = kuat.asap > 0 ? cariAsap().slice(0, 5) : [], M = {}, bh = {};
  { const p = [], s = [], f = [], ix = [], n = 18; for (const q of A) { const b = p.length / 3, sd = r(); for (let i = 0; i <= n; i++) for (const x of [-1, 1]) { p.push(x, (i / n) ** 1.3, 0); s.push(q[0], q[1] - .2, q[2], sd); f.push(q[3], 1.9 + q[3] * .075, q[4] * kuat.asap, 0); } for (let i = 0; i < n; i++) ix.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2, b + i * 2 + 3, b + i * 2 + 2); }
    const pusat = o.burung || [[-150, 60], [90, -140]], nb = kuat.burung > 0 ? 7 : 0; for (let i = 0; i < nb; i++) { const g = i < 5 ? 0 : 1, c = pusat[g % pusat.length], b = p.length / 3, y = tinggi(c[0], c[1]) + 34 + g * 16 + r() * 7, sd = g * 2.4 + i * .085 + r() * .05, R = 62 + g * 34 + (i % 3) * 4, w = (g ? -.085 : .115); for (const v of [[0, 0, .34], [0, 0, -.42], [1, 0, -.12], [-1, 0, -.12], [.5, 0, .12], [-.5, 0, .12]]) { p.push(v[0], v[1], v[2]); s.push(c[0], y, c[1], sd); f.push(R, w, .42 + r() * .04, 1 + i); } ix.push(b, b + 1, b + 4, b + 4, b + 1, b + 2, b, b + 5, b + 1, b + 5, b + 3, b + 1); }
    if (p.length) { bh.asap = bahan('asap', VA, FA, ['position', 'sumber', 'sifat'], ['angin']); M.asap = jaring('asap', bh.asap, p, ix, { sumber: s, sifat: f }); M.asap.alphaIndex = 40; } }
  { const p = [], q = [], ix = [], n1 = kuat.debu > 0 ? 240 : 0, n2 = kuat.baling > 0 ? 130 : 0; for (let i = 0; i < n1 + n2; i++) { const b = i * 4, z = i < n1 ? 0 : 1, e = [r(), r(), r(), r()]; for (const v of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(v[0], v[1], z); q.push(...e); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } if (n1 + n2) { bh.debu = bahan('debu', VB, FB, ['position', 'acak'], ['angin', 'tona', 'layarH', 'laju', 'lewat', 'jejak']); M.debu = jaring('debu', bh.debu, p, ix, { acak: q }); M.debu.alphaIndex = 42; M.debu.nMelayang = n1; } }
  { const p = [0, 0, 0], ix = [], nr = 9, ns = 28; for (let j = 1; j <= nr; j++) for (let i = 0; i < ns; i++) { const s = i / ns * Math.PI * 2, R = 2.7 * j / nr; p.push(Math.cos(s) * R, 0, Math.sin(s) * R); } for (let i = 0; i < ns; i++) { const k = (i + 1) % ns; ix.push(0, 1 + k, 1 + i); for (let j = 0; j < nr - 1; j++) { const u = 1 + j * ns, v = u + ns; ix.push(u + i, u + k, v + k, u + i, v + k, v + i); } } if (kuat.baling > 0) { bh.riak = bahan('riak', VR, FR, ['position'], ['riak']); M.riak = jaring('riak', bh.riak, p, ix); M.riak.alphaIndex = 38; M.riak.setEnabled(false); } }

  const jejak = new Float32Array(NJ * 4), riak = new B.Vector4(0, 0, 0, 0), tona = new B.Vector3(...TONA[0]), kabut = new B.Color3(.78, .81, .84), mata = new B.Vector3(); let waktu = 0, lewat = 0, kD = 0, kR = 0, lx = 1e9, lz = 0, sisa = 0, layarH = 0, riakAda = false;
  for (let i = 0; i < NJ; i++) jejak[i * 4 + 1] = -1e6;
  function atur(u) { if (u.sunDir) sun.copyFromFloats(...u.sunDir).normalize(); if (u.kabut) kabut.set(...u.kabut); for (const k in bh) { const m = bh[k]; m.setVector3('sunDir', sun); m.setColor3('kabut', kabut); m.setVector3('angin', angin); m.setFloat('haze', u.haze ?? .00085); m.setFloat('fogD', u.fogD ?? .0001); m.setFloat('fogK', u.fogK ?? .03); m.setFloat('udaraArah', arahU * (u.udaraArah ?? 1)); if (bh.debu === m) { m.setVector3('tona', tona); m.setArray4('jejak', jejak); m.setFloat('laju', 1); } if (bh.riak === m) m.setVector4('riak', riak); } }
  atur({ ...S, sunDir: sun.asArray() });
  return {
    mesh: Object.values(M), asap: A, atur, tampak(k, y) { if (M[k]) M[k].setEnabled(!!y); },
    perbarui(dt, E, D) {
      dt = jepit(+dt || 0, 0, .1); waktu = (waktu + dt) % 5400; mata.copyFromFloats(E.x, E.y, E.z); for (const k in bh) { bh[k].setFloat('waktu', waktu); bh[k].setVector3('eye', mata); }
      if (!bh.debu) return; const h = eng.getRenderHeight() * .5 / Math.tan((scene.activeCamera ? scene.activeCamera.fov : .92) / 2); if (h !== layarH) bh.debu.setFloat('layarH', layarH = h);
      let tD = 0, tR = 0, x = lx, z = lz, g = 0, v = 0; if (D && D.p) {
        x = D.p.x; z = D.p.z; g = tinggi(x, z); const t = D.p.y - g, q = D.putaran, pt = q ? jepit((q[0] + q[1] + q[2] + q[3]) / 3768, 0, 1.4) : 1; v = D.v ? Math.hypot(D.v.x, D.v.z) : 0;
        if (t < 3.2 && t > -.5) { const k = kelas(x, z) | 0, s = (1 - halus(.5, 3.1, t)) * pt * pt * kuat.baling; tD = Math.min(1, s * (DEBU[k] || 0)); tR = Math.min(1, s * (RIAK[k] || 0)); if (tD > .01) { const w = TONA[k] || TONA[0], c = 1 - Math.exp(-dt * 3); tona.x += (w[0] - tona.x) * c; tona.y += (w[1] - tona.y) * c; tona.z += (w[2] - tona.z) * c; } }
      }
      if (Math.hypot(x - lx, z - lz) > 15) { for (let i = 0; i < NJ; i++) jejak[i * 4 + 3] = 0; kD = kR = 0; } lx = x; lz = z; const c = 1 - Math.exp(-dt * 4); kD += (tD - kD) * c; kR += (tR - kR) * c;
      lewat += dt; while (lewat >= JEDA) { lewat -= JEDA; jejak.copyWithin(4, 0, NJ * 4 - 4); } jejak[0] = x; jejak[1] = g; jejak[2] = z; jejak[3] = kD; sisa = kD > .01 ? 2 : Math.max(0, sisa - dt);   // jejak: debu tetap di tempat ia terangkat, tidak ikut terbang
      bh.debu.setFloat('lewat', lewat); bh.debu.setFloat('laju', kuat.debu / (1 + v * .22)); const nI = (sisa > 0 ? 6 * (M.debu.getTotalVertices() / 4) : 6 * M.debu.nMelayang), sm = M.debu.subMeshes[0]; if (sm.indexCount !== nI) sm.indexCount = nI;
      if (M.riak) { const ada = kR > .01; riak.x = x; riak.y = g; riak.z = z; riak.w = kR; if (ada !== riakAda) M.riak.setEnabled(riakAda = ada); }
    },
    buang() { for (const k in M) M[k].dispose(); for (const k in bh) bh[k].dispose(); acakT.dispose(); }
  };
}
return { pasang, suasana };
})();
