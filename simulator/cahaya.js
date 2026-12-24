// Cahaya bersama: bayangan matahari dan gelap sentuh untuk semua benda diam, dipanggang SEKALI saat muat. Satu nama global: Cahaya.
// Antarmuka di KONTRAK.md, cara menyambung tiap modul di referensi/riset/cahaya/SAMBUNG.md.
// Peta bayangan: tiap titik peta = satu sinar matahari, dinomori menurut tempat jatuhnya di bidang mendatar y0. Isinya tinggi benda pertama yang kena sinar itu (rata-rata dan sebaran di sekitarnya),
// jadi satu ambil tekstur sudah memberi tepi halus. Peta langit: bagian langit yang terlihat dari tanah dan dari permukaan teratas, dihitung dari banyak arah, jadi kolong jembatan dan gudang terbuka ikut benar.
window.Cahaya = (() => {
const B = BABYLON, BUS = `precision highp float;precision highp int;precision highp sampler2D;\n`;

// ---------- potongan GLSL untuk modul lain ----------
// Semua aktif hanya kalau bahan sudah lewat C.ikat() (define CAHAYA). Tanpa itu teduh = langit = 1 dan tidak ada tekstur yang diambil. Boleh dipakai di vertex maupun fragment.
// GLSL_INTI memakai nama berawalan ca supaya tidak bentrok dengan modul yang sudah punya teduh, langit, atau sinar sendiri (tanah.js, rel.js, bangunan.js). GLSL = GLSL_INTI + nama di KONTRAK.
//   caTeduh(p,n)    = teduh: 1 kena matahari, 0 teduh.  n = arah permukaan (vec3(0.) untuk benda tipis)
//   caRimbun(p,r)   untuk pohon: hanya teduh dari benda lain yang lebih dari r meter ke arah matahari
//   caTeduhTanah(p,jarak) untuk jaring tanah dan rel: longgar menurut jarak mata, karena jaring yang jauh lebih kasar dari tinggi aslinya
//   caAwan(xz)      = bayangan awan besar 100-220 m bertepi lunak, matahari masih 60 %, satu gumpal per petak 345 m, tanpa tekstur; xz = titik yang sudah digeser searah matahari ke bidang y0. Sudah masuk ke caTeduh. caB.w = geseran menurut waktu
//   caBuka(p)       = langit: 0..1 bagian langit yang terlihat
//   caTerang(n,t,l) (tembok sudah menutupi separuh langit dari dirinya sendiri, jadi l diringankan untuk bidang tegak) kuat cahaya; 1 = tanah mendatar kena matahari penuh
//   caPasang(w,L)   memasang cahaya L ke warna layar w; sinar(w,n,p,t,l) = caPasang(w,caTerang(n,t,l)), w = warna benda itu kalau mendatar dan kena matahari penuh
//   caFoto(w,L0,n,t,l) = sinarFoto: L0 = cahaya saat difoto. FOTO_TANAH untuk tanah dan atap, FOTO_TEMBOK tembok yang difoto di sisi terang, FOTO_TEDUH tembok yang difoto di sisi teduh
//   caKali(t,l)     (matahari + langit + pantulan tanah, teduh lebih banyak menerima pantulan) pengali murah untuk warna gelap (daun) yang dihitung di vertex; 1 = terang penuh
const ARAH_FOTO = [.622, .750, -.225];                                                          // arah KE matahari saat frame 1 Agustus direkam, diukur dari bayangan dua gudang (SAMBUNG.md)
const F = { matahari: [.880, .787, .707], langit: [.34, .41, .47], pantul: [.135, .122, .105] };   // hasil ukur frame 1 Agustus, lihat SAMBUNG.md. matahari*ARAH.y + langit = 1
const Su = window.Suasana, M = Su || F, ARAH = Su ? Su.arah : ARAH_FOTO;                     // cahaya yang dipakai sekarang (suasana.js); F hanya cahaya saat foto diambil
const TEDUH = F.langit.map((v, i) => (v + F.pantul[i]) / 2), TEMBOK = TEDUH.map((v, i) => v + F.matahari[i] * ARAH_FOTO[0]);   // cahaya di tembok saat difoto: sisi teduh, dan sisi terang (menghadap +x)
const v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;
const GLSL_INTI = `
#ifdef CAHAYA
uniform highp sampler2D caBayang,caLangit;uniform highp vec4 caA,caB;uniform highp vec3 caS;
float caTepi(vec2 w){vec2 a=abs(w);return smoothstep(caB.y,caB.z,max(a.x,a.y));}
float caAwan(vec2 w){vec2 q=w*.0029+vec2(caB.w+0.26,0.52-caB.w*.41);float b=floor(q.y);q.x+=fract(b*.618)*1.7;vec2 i=vec2(floor(q.x),b),f=q-i-.5;vec3 h=fract(sin(vec3(dot(i,vec2(12.99,78.23)),dot(i,vec2(39.35,11.14)),dot(i,vec2(73.16,52.24))))*437.585);
f-=(h.xy-.5)*vec2(.16,.2);float a=h.z*6.28;vec2 g=vec2(cos(a)*.17,sin(a)*.13),k=q*vec2(13.,12.)+a;float d=min(length(f-g),length(f+g)*1.35)+.045*sin(k.x+1.6*sin(k.y*.6))+.022*sin(k.y*2.3+1.3*sin(k.x*1.4))+.012*sin(k.x*3.9+k.y*3.1),r=h.z<.08?-1.:.20+.10*h.x;return mix(.60,1.,smoothstep(r-.10,r+.07,d));}
float caHitung(vec2 m,float y){float d=y-m.x,v=max(m.y,.012);return d>=0.?1.:clamp((v/(v+d*d)-.12)*1.136,0.,1.);}
float caTeduh(vec3 p,vec3 n){vec3 q=p+n*.22;float y=q.y-caA.z;vec2 w=q.xz-caA.xy*y,e=abs(w*caA.w);return max(caHitung(texture2D(caBayang,w*caA.w+.5).rg,y+.16),max(caTepi(p.xz),smoothstep(.485,.498,max(e.x,e.y))))*caAwan(w);}
float caRimbun(vec3 p,float r){return caTeduh(p+caS*r,vec3(0.));}
float caTeduhTanah(vec3 p,float jarak){return caTeduh(p+caS*min(jarak*.005,1.5),vec3(0.,1.,0.));}
float caBuka(vec3 p){vec4 k=texture2D(caLangit,p.xz*caB.x+.5);float t=clamp((p.y-caA.z-k.z)/max(k.w-k.z,.4),0.,1.);return mix(.50+.50*mix(k.x,k.y,t*t),1.,caTepi(p.xz));}          // .50: tajuk pohon berlubang dan kolong jembatan terbuka di samping, jadi tempat teduh di rekaman tidak pernah hitam
#define CA_MATAHARI caS
#else
float caTeduh(vec3 p,vec3 n){return 1.;}
float caRimbun(vec3 p,float r){return 1.;}
float caTeduhTanah(vec3 p,float jarak){return 1.;}
float caBuka(vec3 p){return 1.;}
#define CA_MATAHARI sunDir
#endif
#define FOTO_TANAH vec3(1.)
#define FOTO_TEMBOK ${v3(TEMBOK)}
#define FOTO_TEDUH ${v3(TEDUH)}
vec3 caTerang(vec3 n,float t,float l){float a=n.y*.5+.5;l=min(l/mix(.62,1.,abs(n.y)),1.);return ${v3(M.matahari)}*max(dot(n,CA_MATAHARI),0.)*t+${v3(M.langit)}*a*l+${v3(M.pantul)}*((1.-a)*(.35+.65*l)+.55*(1.-l));}
vec3 caKali(float t,float l){return ${v3(M.matahari.map(v => v * ARAH[1]))}*t+${v3(M.langit)}*l+${v3(M.pantul)}*(1.25-.45*l);}
vec3 caPasang(vec3 w,vec3 L){w=clamp(w,0.,1.);w*=1.-.09*w*w;return 1.-pow(1.-w,L);}   // cat paling putih memantulkan 91%, supaya tembok yang kena matahari rendah tetap keemasan, tidak gosong
vec3 caFoto(vec3 w,vec3 L0,vec3 n,float t,float l){return caPasang(w,caTerang(n,t,l)/L0);}
`;
const GLSL = GLSL_INTI + `float teduh(vec3 p,vec3 n){return caTeduh(p,n);}float langit(vec3 p){return caBuka(p);}
vec3 sinar(vec3 w,vec3 n,vec3 p,float t,float l){return caPasang(w,caTerang(n,t,l));}vec3 sinarFoto(vec3 w,vec3 L0,vec3 n,float t,float l){return caFoto(w,L0,n,t,l);}\n`;

// ---------- lintasan layar penuh ----------
// tanahDi: tinggi tanah (dikurangi y0) dari tekstur 1024 titik, dihaluskan sendiri supaya tidak perlu saringan float
const TANAH = `uniform sampler2D tT;uniform vec4 tP;float tn(ivec2 i){return texelFetch(tT,clamp(i,ivec2(0),ivec2(int(tP.y)-1)),0).r;}
float tanahDi(vec2 w){vec2 q=(w*tP.x+.5)*tP.y-.5,f=fract(q);ivec2 i=ivec2(floor(q));return mix(mix(tn(i),tn(i+ivec2(1,0)),f.x),mix(tn(i+ivec2(0,1)),tn(i+1),f.x),f.y);}\n`;
const LINTAS = {
  // kedalaman -> tinggi benda pertama; sinar yang tidak kena apa-apa berakhir di tanah
  tinggi: [['dT', 'tT'], ['tP', 'pet', 'yR', 'kk'], BUS + TANAH + `uniform sampler2D dT;uniform vec4 pet,kk;uniform vec2 yR;
void main(){float d=texelFetch(dT,ivec2(gl_FragCoord.xy),0).r;vec2 w=pet.xy+gl_FragCoord.xy*pet.z;float t=tanahDi(w);
if(kk.z>0.){float a=kk.z,s=(kk.z-kk.w)/20.,b=a;for(int i=0;i<21;i++){b=a-s;vec2 q=((w+kk.xy*b)*tP.x+.5)*tP.y;if(tn(ivec2(floor(q)))+.7>=b)break;a=b;}s/=12.;for(int i=0;i<15;i++){b=a-s;if(tanahDi(w+kk.xy*b)>=b)break;a=b;}for(int i=0;i<4;i++){float m=(a+b)*.5;if(tanahDi(w+kk.xy*m)>=m)b=m;else a=m;}t=b;}
else for(int i=0;i<4;i++)t=mix(t,tanahDi(w+kk.xy*t),.8);float h=max(mix(yR.x,yR.y,d),t);gl_FragColor=vec4(h,0.,h-t,t);}`],
  // kabur satu arah: rata-rata dan sebaran digabung dengan benar walau disimpan setengah presisi
  // b = kelebihan terendah di atas tanah. Kalau semua sinar di sekitar titik terhalang, sebaran dibatasi supaya tanah di bawahnya tetap gelap (tanpa ini cahaya bocor di tempat bayangan tinggi bertemu bayangan rendah)
  kabur: [['aT'], ['ar', 'g'], BUS + `uniform sampler2D aT;uniform vec3 ar;uniform float g;
void main(){ivec2 c=ivec2(gl_FragCoord.xy),z=textureSize(aT,0)-1;vec4 o=texelFetch(aT,c,0);float s=0.,a=0.,b=0.,m=o.b;for(int i=-6;i<=6;i++){float w=exp(-float(i*i)*g);vec4 q=texelFetch(aT,clamp(c+ivec2(ar.xy)*i,ivec2(0),z),0);float d=q.x-o.x;s+=w;a+=w*d;b+=w*(q.y+d*d);if(w>.02)m=min(m,q.b);}
a/=s;float v=max(b/s-a*a,0.),r=o.x+a;if(ar.z>.5)v=mix(v,min(v,.17*(r-o.a)*(r-o.a)),smoothstep(.3,1.,m));gl_FragColor=vec4(r,v,m,o.a);}`],
  kecil: [['aT'], [], BUS + `uniform sampler2D aT;void main(){ivec2 c=ivec2(gl_FragCoord.xy)*2;vec2 o=texelFetch(aT,c,0).rg;float a=0.,b=o.y;for(int i=1;i<4;i++){vec2 q=texelFetch(aT,c+ivec2(i&1,i>>1),0).rg;float d=q.x-o.x;a+=d;b+=q.y+d*d;}a*=.25;gl_FragColor=vec4(o.x+a,max(b*.25-a*a,0.),0.,1.);}`],
  atas: [['dT', 'tT'], ['tP', 'luas', 'yR'], BUS + TANAH + `uniform sampler2D dT;uniform vec2 yR;uniform vec2 luas;void main(){vec2 u=gl_FragCoord.xy*luas.y;float t=tanahDi((u-.5)*luas.x);gl_FragColor=vec4(t,max(t,mix(yR.x,yR.y,texelFetch(dT,ivec2(u*vec2(textureSize(dT,0))),0).r)),0.,1.);}`],
  // satu arah langit: terlihat atau tidak dari setengah meter di atas tanah dan dari atas permukaan teratas
  tumpuk: [['dT', 'aT'], ['luas', 'yR', 'kk', 'bobot'], BUS + `uniform sampler2D dT,aT;uniform vec2 yR;uniform vec4 kk;uniform vec2 luas;uniform float bobot;
float lihat(vec2 w,float y){vec2 q=((w-kk.xy*y)*kk.z+.5)*kk.w-.5,f=fract(q);ivec2 i=ivec2(floor(q)),z=ivec2(kk.w)-1;vec4 h=vec4(texelFetch(dT,clamp(i,ivec2(0),z),0).r,texelFetch(dT,clamp(i+ivec2(1,0),ivec2(0),z),0).r,texelFetch(dT,clamp(i+ivec2(0,1),ivec2(0),z),0).r,texelFetch(dT,clamp(i+1,ivec2(0),z),0).r);h=step(mix(vec4(yR.x),vec4(yR.y),h),vec4(y));return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
void main(){vec2 w=(gl_FragCoord.xy*luas.y-.5)*luas.x,a=texelFetch(aT,ivec2(gl_FragCoord.xy),0).rg;gl_FragColor=vec4(lihat(w,a.x+.5),lihat(w,a.y+.6),0.,0.)*bobot;}`],
  langit: [['vT', 'aT'], [], BUS + `uniform sampler2D vT,aT;void main(){ivec2 c=ivec2(gl_FragCoord.xy),z=textureSize(vT,0)-1;vec2 v=vec2(0.);float s=0.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){float w=exp(-float(i*i+j*j)*.45);v+=w*texelFetch(vT,clamp(c+ivec2(i,j),ivec2(0),z),0).rg;s+=w;}gl_FragColor=vec4(v/s,texelFetch(aT,c,0).rg);}`],
};

// arah langit tersebar rata, dibobot kosinus; yang lebih rendah dari 17 derajat ditinggikan karena di sana hampir selalu tertutup kabut dan bukit
const arahLangit = n => [...Array(n).keys()].map(i => { const u = (i + .5) / n, s = Math.max(.3, Math.sqrt(1 - u)), c = Math.sqrt(1 - s * s), a = i * 2.399963 + .4; return [Math.cos(a) * c, s, Math.sin(a) * c]; });

// shader pemanggang, satu kali per mesin gambar. siapkan(scene) boleh dipanggil jauh sebelum pasang() supaya GPU menyusunnya di belakang selagi modul lain dibangun
const ALAT = new WeakMap(), alat = engine => { let A = ALAT.get(engine); if (!A) { A = {}; for (const [n, [samplers, uniforms, f]] of Object.entries(LINTAS)) A[n] = new B.EffectWrapper({ engine, name: 'cahaya-' + n, useShaderStore: false, fragmentShader: f, uniformNames: uniforms, samplerNames: samplers }); ALAT.set(engine, A); } return A; };
const siapkan = scene => { alat(scene.getEngine()); };
// susun sekarang shader yang baru akan dipakai sesudah ikat(), tanpa mengubah bahannya. Tanpa ini bahan disusun dua kali (sebelum dan sesudah define CAHAYA) atau baru disusun di ujung waktu muat
function hangatkan(b, mesh, banyak = false) {
  const o = b.options, { defines, samplers, uniforms } = o, t = b._textures; if (defines.includes('#define CAHAYA')) return;
  o.defines = [...defines, '#define CAHAYA']; o.samplers = [...samplers, 'caBayang', 'caLangit']; o.uniforms = [...uniforms, 'caA', 'caB', 'caS']; b._textures = {};          // tekstur yang masih dimuat tidak menahan penyusunan shader
  try { b.isReady(mesh, banyak); } catch (e) { console.warn('cahaya: hangatkan', b.name, e); } finally { Object.assign(o, { defines, samplers, uniforms }); b._textures = t; }
}

async function pasang(scene, { sunDir = ARAH, batas = 480, ukuran = 4096, langit = ukuran >= 4096 ? 2048 : 1024, arah = 40, kabur = .34, tanah = null } = {}) {
  const engine = scene.getEngine(), gl = engine._gl, K = B.Constants, HF = K.TEXTURETYPE_HALF_FLOAT, RG = K.TEXTUREFORMAT_RG, RGBA = K.TEXTUREFORMAT_RGBA, DEKAT = K.TEXTURE_NEAREST_SAMPLINGMODE, TRI = K.TEXTURE_TRILINEAR_SAMPLINGMODE;
  const maks = engine.getCaps().maxTextureSize; ukuran = Math.min(ukuran, maks); langit = Math.min(langit, maks); const S = new B.Vector3(), LUAS = 2 * (batas + 32);   // sisi peta (m): tambahan 32 m untuk tanah yang jauh di atas atau di bawah y0
  const seragam = { caA: new B.Vector4(0, 0, 0, 1 / LUAS), caB: new B.Vector4(1 / LUAS, batas - 14, batas, 0), caS: S }, terikat = new Set(), buangan = [];
  if (!engine.getCaps().textureHalfFloatRender && !engine.getCaps().textureFloatRender) throw Error('Cahaya: GPU tidak bisa menggambar ke tekstur setengah float');
  const sasaran = (n, format, type, mode, mip, dalam) => { const r = engine.createRenderTargetTexture({ width: n, height: n }, { generateMipMaps: !!mip, generateDepthBuffer: false, type, format, samplingMode: mode, label: 'cahaya' }); if (dalam) r._cahayaDalam = r.createDepthStencilTexture(0, false, false, 1, K.TEXTUREFORMAT_DEPTH32_FLOAT); return r; };
  const bungkus = r => { const t = new B.BaseTexture(scene, r.texture); t.wrapU = t.wrapV = 0; return t; };
  const akhirB = sasaran(ukuran, RG, HF, TRI, true), akhirL = sasaran(langit, RGBA, HF, TRI, true), bayangT = bungkus(akhirB), langitT = bungkus(akhirL); bayangT.anisotropicFilteringLevel = 2; langitT.anisotropicFilteringLevel = 1;
  const kosongkan = (r, c) => { engine.bindFramebuffer(r); engine.clear(c, true, false, false); engine.unBindFramebuffer(r); };
  kosongkan(akhirB, new B.Color4(-1000, 0, 0, 1)); kosongkan(akhirL, new B.Color4(1, 1, 0, 0));                  // sebelum dipanggang semua terang
  const pelukis = new B.EffectRenderer(engine), L = alat(engine); gl.flush();
  // tabel tinggi tanah dihitung selagi GPU menyusun shader, dipakai panggang() pertama
  const NT = 1024, tabelTinggi = f => { const H = new Float32Array(NT * NT); let lo = 1e9, hi = -1e9; for (let j = 0, i = 0; j < NT; j++) { const z = ((j + .5) / NT - .5) * LUAS; for (let k = 0; k < NT; k++, i++) { const y = f(((k + .5) / NT - .5) * LUAS, z); H[i] = y; if (y < lo) lo = y; if (y > hi) hi = y; } } return { H, lo, hi }; }; let tabel = tanah && tabelTinggi(tanah);
  await Promise.all(Object.values(L).map(w => new Promise((ok, no) => { w.effect.onErrorObservable.add(e => no(Error('Cahaya: ' + w.name + ' ' + e.getCompilationError()))); w.effect.executeWhenCompiled(ok); })));
  const lukis = (nama, r, isi, port) => { engine.bindFramebuffer(r, 0, undefined, undefined, true); const w = r.width; if (port) gl.viewport(...port); else gl.viewport(0, 0, w, w); engine._viewportCached && (engine._viewportCached.x = -1);
    engine.depthCullingState.depthTest = false; engine.depthCullingState.depthMask = false; engine.depthCullingState.cull = false; engine.enableEffect(L[nama]._drawWrapper); pelukis.bindBuffers(L[nama].effect); isi(L[nama].effect); pelukis.draw(); };

  const awan = scene.onBeforeRenderObservable.add(() => { seragam.caB.w = performance.now() * 1.3e-5 % 6283.18; }); let sibuk = false, laporan = null;   // awan bergeser sekitar 4 m tiap detik
  const aturMatahari = s => { const v = s.asArray ? s.asArray() : s.x != null ? [s.x, s.y, s.z] : s; S.set(v[0], v[1], v[2]).normalize(); seragam.caA.x = S.x / Math.max(S.y, .15); seragam.caA.y = S.z / Math.max(S.y, .15); }; aturMatahari(sunDir);
  function ikat(b) { const o = b.options; if (!o.defines.includes('#define CAHAYA')) { o.defines = [...o.defines, '#define CAHAYA']; o.samplers = [...o.samplers]; o.uniforms = [...o.uniforms]; }   // define baru memaksa shader disusun ulang walau sudah pernah dipakai
    b.setTexture('caBayang', bayangT); b.setTexture('caLangit', langitT); b.setVector4('caA', seragam.caA); b.setVector4('caB', seragam.caB); b.setVector3('caS', S); terikat.add(b); return b; }

  // mesh: benda diam. kait: hasil Cahaya.kait.*, atau {sebelum(q), sesudah()}. q = { mata, arah, jarak, texel, pusat:[x,z], lebar, tahap:'bayang'|'langit' }, dipanggil sebelum tiap lintasan
  async function panggang(mesh, kait = {}) {
    if (sibuk) throw Error('Cahaya: masih memanggang'); sibuk = true; const t0 = performance.now(), daftarKait = [].concat(kait), tinggi = daftarKait.map(k => k.tinggi).find(Boolean) || tanah; mesh = [...(mesh || []), ...daftarKait.flatMap(k => k.mesh || [])].filter(m => m && m.material && m.subMeshes);
    const simpanB = new Map(), lama = scene.getViewMatrix() && { v: scene.getViewMatrix().clone(), p: scene.getProjectionMatrix().clone() }, sementara = [], buat = (...a) => { const r = sasaran(...a); sementara.push(r); return r; };
    for (const m of mesh) if (!simpanB.has(m.material)) simpanB.set(m.material, { eye: m.material._vectors3?.eye, sisi: m.material.backFaceCulling });
    try {
      for (let k = 0; ; k++) { const belum = mesh.filter(m => m.isEnabled() && !m.isReady(true)); if (!belum.length) break; if (k > 400) throw Error('Cahaya: bahan belum siap: ' + belum.map(m => m.name).slice(0, 5)); await new Promise(r => setTimeout(r, 25)); }
      // tanah
      const NT = tinggi ? 1024 : 2, { H, lo, hi } = !tinggi ? { H: new Float32Array(4), lo: 0, hi: 0 } : tinggi === tanah && tabel || tabelTinggi(tinggi); tabel = null;
      let atas = hi + 12, bawah = lo - 3; for (const m of mesh) { const b = m.getBoundingInfo().boundingBox; if (!m.hasThinInstances && b.maximumWorld.y < 1e4) atas = Math.max(atas, b.maximumWorld.y + 2); } if (daftarKait.some(k => k.atas)) atas = Math.max(atas, ...daftarKait.map(k => k.atas || -1e9)); else atas = Math.max(atas, hi + 30);
      const y0 = (lo + hi) / 2; seragam.caA.z = y0; const LB = LUAS + 2 * Math.max(0, Math.min(170, (hi - lo) / 2 * Math.max(Math.abs(seragam.caA.x), Math.abs(seragam.caA.y)) - 24)); seragam.caA.w = 1 / LB;   // titik tinggi digeser jauh saat matahari rendah, jadi petanya dilebarkan supaya bukit di tepi tetap punya bayangan
      for (let i = 0; i < H.length; i++) H[i] -= y0; const tT = new B.RawTexture(H, NT, NT, K.TEXTUREFORMAT_R, scene, false, false, DEKAT, K.TEXTURETYPE_FLOAT), yA = atas - y0, yB = bawah - y0;
      const mata = new B.Vector3(), V = B.Matrix.Identity(), P = new B.Matrix();
      // gambar benda dari arah d ke bidang mendatar y0: x' = x - kx(y-y0), z' = z - kz(y-y0); kedalaman = tinggi (0 atas, 1 bawah)
      const benda = (r, d, cx, cz, lebar, texel, tahap) => {
        const kx = d[0] / d[1], kz = d[2] / d[1], s = 2 / lebar, rt = yA - yB, J = 4000, yp = daftarKait.length ? hi : y0; mata.set(cx + d[0] * J, yp + d[1] * J, cz + d[2] * J);
        for (const k of daftarKait) k.sebelum?.({ mata, arah: d, jarak: J, texel, pusat: [cx, cz], lebar, tahap, puncak: hi }); for (const b of simpanB.keys()) { if (b._vectors3?.eye) b.setVector3('eye', mata); b.backFaceCulling = false; }
        B.Matrix.FromValuesToRef(s, 0, 0, 0, -kx * s, -kz * s, -2 / rt, 0, 0, s, 0, 0, (-cx + kx * y0) * s, (-cz + kz * y0) * s, (2 * atas) / rt - 1, 1, P);
        engine.bindFramebuffer(r, 0, undefined, undefined, true); engine.setViewport({ x: 0, y: 0, width: 1, height: 1 }); engine.setDepthBuffer(true); engine.setDepthWrite(true); engine.setAlphaMode(0); engine.clear({ r: 0, g: 0, b: 0, a: 0 }, true, true, true); scene.setTransformMatrix(V, P); scene.resetCachedMaterial();
        for (const m of mesh) { if (!m.isEnabled() || !m.isVisible) continue; m.computeWorldMatrix(); for (const sm of m.subMeshes) m.render(sm, false); }
      };
      // 1. bayangan matahari, dikerjakan per petak supaya memori sementaranya kecil
      const ds = S.asArray(), PETAK = Math.max(1, Math.round(ukuran / 2048)), isi = ukuran / PETAK, texel = LB / ukuran, PAD = 8, np = isi + 2 * PAD, sig = kabur / texel, g = 1 / (2 * sig * sig), lebar = np * texel;
      const rD = buat(np, RGBA, K.TEXTURETYPE_UNSIGNED_BYTE, DEKAT, false, true), rH = buat(np, RGBA, HF, DEKAT), rK = buat(np, RGBA, HF, DEKAT), dT = new B.BaseTexture(scene, rD._cahayaDalam); const tTanah = e => { e.setTexture('tT', tT); e.setFloat4('tP', 1 / LUAS, NT, 0, 0); };
      for (let j = 0; j < PETAK; j++) for (let i = 0; i < PETAK; i++) {
        const cx = ((i + .5) / PETAK - .5) * LB, cz = ((j + .5) / PETAK - .5) * LB; benda(rD, ds, cx, cz, lebar, texel, 'bayang');
        lukis('tinggi', rH, e => { e.setTexture('dT', dT); tTanah(e); e.setFloat4('pet', cx - lebar / 2, cz - lebar / 2, texel, 0); e.setFloat2('yR', yA, yB); e.setFloat4('kk', seragam.caA.x, seragam.caA.y, S.y < .5 ? hi - y0 + 1 : 0, lo - y0 - 1); });   // matahari rendah: sinar ditelusuri dari atas, cara mengulang tidak ketemu di lereng
        lukis('kabur', rK, e => { e._bindTexture('aT', rH.texture); e.setFloat3('ar', 1, 0, 0); e.setFloat('g', g); }); lukis('kabur', rH, e => { e._bindTexture('aT', rK.texture); e.setFloat3('ar', 0, 1, 1); e.setFloat('g', g); });
        engine._bindTextureDirectly(gl.TEXTURE_2D, akhirB.texture, true); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, i * isi, j * isi, PAD, PAD, isi, isi);
      }
      let dari = akhirB; for (let n = ukuran / 2, l = 1; n >= 1; n = n >> 1, l++) { const r = buat(n, RG, HF, DEKAT); lukis('kecil', r, e => e._bindTexture('aT', dari.texture)); engine._bindTextureDirectly(gl.TEXTURE_2D, akhirB.texture, true); gl.copyTexSubImage2D(gl.TEXTURE_2D, l, 0, 0, 0, 0, n, n); dari = r; }
      // 2. langit dari banyak arah
      const nl = Math.min(langit, 2048), rL = nl === np ? rD : buat(nl, RGBA, K.TEXTURETYPE_UNSIGNED_BYTE, DEKAT, false, true), dL = new B.BaseTexture(scene, rL._cahayaDalam), rA = buat(langit, RG, HF, DEKAT), rV = buat(langit, RG, HF, DEKAT);
      benda(rL, [0, 1, 0], 0, 0, LUAS, LUAS / nl, 'langit'); lukis('atas', rA, e => { e.setTexture('dT', dL); tTanah(e); e.setFloat2('luas', LUAS, 1 / langit); e.setFloat2('yR', yA, yB); }); kosongkan(rV, new B.Color4(0, 0, 0, 0));
      for (const d of arahLangit(arah)) { const kx = d[0] / d[1], kz = d[2] / d[1], w = LUAS + 2 * Math.hypot(kx, kz) * Math.min(60, (hi - lo) / 2 + 12); benda(rL, d, 0, 0, w, w / nl, 'langit');
        engine.setAlphaMode(K.ALPHA_ONEONE); engine.applyStates(); lukis('tumpuk', rV, e => { e.setTexture('dT', dL); e._bindTexture('aT', rA.texture); e.setFloat2('luas', LUAS, 1 / langit); e.setFloat2('yR', yA, yB); e.setFloat4('kk', kx, kz, 1 / w, nl); e.setFloat('bobot', 1 / arah); }); engine.setAlphaMode(0); }
      lukis('langit', akhirL, e => { e._bindTexture('vT', rV.texture); e._bindTexture('aT', rA.texture); }); 
      gl.flush(); tT.dispose();                                                                                    // GPU menyelesaikan sendiri di belakang; tidak ada bacaan balik yang menahan muat
      laporan = { ms: performance.now() - t0, mesh: mesh.length, texel, y0, rentang: [bawah, atas], memoriMB: (ukuran ** 2 * 4 + langit ** 2 * 8) * 4 / 3 / 1048576, sementaraMB: (np ** 2 * 24 + ukuran ** 2 / 3 * 4 + (rL === rD ? 0 : nl ** 2 * 8) + langit ** 2 * 8) / 1048576, get galat() { return gl.getError(); } };          // ms = waktu CPU saja; galat baru dibaca kalau diminta (membacanya menunggu GPU)
    } finally {
      for (const [b, s] of simpanB) { if (s.eye) b.setVector3('eye', s.eye); b.backFaceCulling = s.sisi; } for (const k of daftarKait) k.sesudah?.(); for (const r of sementara) { r._cahayaDalam?.dispose(); r.dispose(); }
      engine.restoreDefaultFramebuffer(); if (lama) scene.setTransformMatrix(lama.v, lama.p); scene.resetCachedMaterial(); engine.wipeCaches(true); engine.setDepthBuffer(true); engine.setDepthWrite(true); engine.setAlphaMode(0); sibuk = false;
    } return laporan;
  }
  return { panggang, ikat, seragam, bayangT, langitT, LUAS, get laporan() { return laporan; }, atur(o) { if (o.sunDir) aturMatahari(o.sunDir); },                                     // sunDir baru berlaku penuh sesudah panggang() lagi
    buang() { scene.onBeforeRenderObservable.remove(awan); for (const t of [bayangT, langitT]) t.dispose(); akhirB.dispose(); akhirL.dispose(); for (const w of Object.values(L)) w.dispose(); ALAT.delete(engine); pelukis.dispose(); terikat.clear(); } };
}

// ---------- kait siap pakai untuk modul yang memilih rincian menurut kamera ----------
const semu = { fov: 3, globalPosition: null, _m: { m: new Float32Array(16) }, getViewMatrix() { return this._m; } }; semu._m.m[6] = 1;       // melihat lurus ke bawah, sudut pandang hampir setengah bola: semua pohon ikut
const kait = {
  // T = Tanaman.buat(). Semua pohon digambar satu per satu dengan versi jauh (lembar yang menghadap matahari), tanpa gerombol; padi dan bulatan bayangan lama tidak ikut
  tanaman(T, kamera) { let kumpul = 0, langit = false; const p = new BABYLON.Vector3(); return { mesh: [T.mesh.inti, T.mesh.jauh],
    sebelum(q) { if (!kumpul) { kumpul = T.opsi.kumpul; T.atur({ kumpul: 1e6 }); } const luas = q.tahap === 'bayang';
      if (luas || !langit) { langit = !luas; p.set(luas ? q.pusat[0] : 0, q.puncak + 60, luas ? q.pusat[1] : 0); semu.globalPosition = p; T.perbarui(semu, null, true);          // semua arah langit memakai susunan pohon yang sama, cukup sekali
        const m = T.mesh.jauh, a = m._thinInstanceDataStorage.matrixData; if (a) { for (let i = 0; i < m.thinInstanceCount; i++) a[i * 16 + 11] = 1e9; m.thinInstanceBufferUpdated('matrix'); } }                       // batas jarak lihat dihapus karena matahari jauh
      for (const k of ['inti', 'jauh']) { T.material[k].setFloat('fokus', q.jarak / q.texel); T.material[k].setFloat('lembut', 0); T.material[k].setFloat('angin', 0); } },
    sesudah() { if (kumpul) T.atur({ kumpul, angin: 1 }); kumpul = 0; langit = false; if (kamera) T.perbarui(kamera, null, true); } }; },
  // H = Bangunan.dariPaket(). Kendaraan yang bergerak dan lembar tembus pandang tidak ikut; semua ukuran segitiga dinyalakan
  bangunan(H, kamera) { const M = H.mesh.filter(m => m._lod); return { mesh: M, sebelum(q) { for (const m of M) m.subMeshes[0].indexCount = m._lod[m._lod.length - 1]; H.bahan.setFloat('titik', .2 * q.texel / q.jarak); }, sesudah() { if (kamera) H.perbarui(0, kamera.position); } }; },
};
return { pasang, siapkan, hangatkan, GLSL, GLSL_INTI, WARNA: M, ARAH, kait };
})();
