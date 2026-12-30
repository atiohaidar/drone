// Tanah asli dari paket peta: tanah, daerah sekitar, cakrawala, langit. Satu nama global: Tanah. Antarmuka di KONTRAK.md, format paket di alat/paket.py.
// Bentuk: satu potongan kisi 32x32 sel dipakai berulang (satu draw call), pohon-empat di CPU, titik ganjil digeser halus ke permukaan tingkat berikutnya jadi tidak ada retakan atau loncatan.
// Titik kisi tepat di tengah sel data tinggi, tiap sel dibelah dari pojok barat laut ke tenggara. T.tinggi() dan Tanah.GLSL_TINGGI memakai segitiga yang sama, jadi cocok dengan gambar.
import { UK, N, B, SEL, halus, kemas, NAMA, DT, acak, LB, TK, LUAR, BARIS, RP } from './dasar.js';
import {
  vg,
  PEMATANG,
  KERAS,
  riak,
  GLSL_TINGGI,
  BATAS_B,
  LR,
  lorongCPU,
  denganLorong,
  vert,
  frag,
  LVERT,
  LFRAG,
  GLSL_SERAGAM,
  GLSL_UDARA,
  GLSL_BARIS,
} from './shader.js';
import { derau, butir, padiRumpun } from './tekstur.js';
import { lukisSawah, lukisDataran, lukisHutan, LEBAR, arahDominan, lukisHalaman } from './lukis.js';
import { bukit, lantai, siapkanLahan } from './medan.js';

// GLSL_TINGGI butuh uniform highp sampler2D tinggiT (T.tinggiT) dan vec4 luar (T.luar). tinggiTanah(xz) = T.tinggi(x,z)
// bukit di luar peta (0 sampai sekitar 1), rumus yang sama di CPU dan GPU. luar pada medan bukit = [rata, kaki bukit, tinggi bukit, 1]
const bukitLuar = (x, z) => {
  x *= 0.001;
  z *= 0.001;
  const s = Math.sin;
  return Math.max(
    0,
    0.34 +
      0.19 * s(x * 5.2 + 1.7 * s(z * 3.1 + 0.8) + 0.4) +
      0.17 * s(z * 6.1 - 1.5 * s(x * 3.7 + 2) + 1.1) +
      0.3 * (1 - Math.abs(s(x * 7.9 + z * 5.3 + 1.3 * s(z * 9.1)))) +
      0.07 * s(x * 21 + 2 * s(z * 13)) * s(z * 19 + 1.4 * s(x * 17)),
  );
};
// Lahan kering, padang, dan pinggir rel dilukis di sini: foto peta hanya menentukan warna rata-rata per 7 m dan hijau atau keringnya; isinya (rumpun bersisi terang dan berbayang, tanah terbuka, jalan setapak, serasah, tanah basah) dari rumus.
// Semuanya sekali saat pasang, jadi tidak ada biaya per bingkai, dan dari jauh disaring mipmap tekstur jadinya (tidak berkelip)
const LAHAN = `float ak(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 ak2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float nd(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(ak(i),ak(i+vec2(1.,0.)),f.x),mix(ak(i+vec2(0.,1.)),ak(i+1.),f.x),f.y);}
float fb(vec2 p){float h=0.,k=.5;for(int i=0;i<4;i++){h+=nd(p)*k;p=mat2(1.62,1.18,-1.18,1.62)*p+17.3;k*=.52;}return h/.9634;}
// rumpun acak dalam petak s meter: x tutupan, y sisi terang (-1 sampai 1), z bayangan pendek menjauhi matahari, w acak tiap rumpun
vec4 rumpun(vec2 P,float s,float padat){vec4 o=vec4(0.);vec2 g=floor(P/s),u=normalize(surya.xz),b=surya.xz/max(surya.y,.45)*s*.34;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=g+vec2(i,j),r=ak2(k+s*31.);if(ak(k+7.3+s)>padat*smoothstep(.30,.62,nd(k*s/9.+s*5.)))continue;
  float R=s*(.22+.30*r.x*r.x+.08*r.y);vec2 q=P-(k+.5+(r.yx-.5)*.85)*s,e=q+b*(.55+.6*r.x);float t=atan(q.y,q.x),l=length(q),m=1.-smoothstep(-.13,.10,l-R*(1.+.24*sin(t*3.+r.x*40.)+.18*sin(t*7.+r.y*60.)));if(m>o.x)o.xyw=vec3(m,clamp(dot(q,u)/R,-1.,1.),r.y);o.z=max(o.z,1.-smoothstep(-.14,.14,length(e)-R*.92));}return o;}
float setapak(vec2 p){return nd(p/41.)*.72+nd(p/17.+9.)*.28;}
vec3 lahan(vec3 c,vec2 uv,vec2 P,float kv,float jt){                                       // jt = jalan tanah dan halaman tanpa rumput
 vec2 w=(vec2(fb(P/9.),fb(P/9.+40.))-.5)*7./${UK}.;vec3 f5=textureLod(fotoT,uv+w,5.).rgb,f7=textureLod(fotoT,uv+w*2.,7.).rgb,f3=textureLod(fotoT,uv+w*.25,3.).rgb,tm=vec3(.3,.6,.1);
 float T5=dot(f5,tm),T7=dot(f7,tm),T=clamp(clamp(T5,T7*.84,T7*1.2),.27,.47)/.40,n1=fb(P/6.),n2=fb(P/1.7+31.),n3=nd(P/.42),n4=fb(P/4.3+70.),tep=(n1-.5)*1.1+(n2-.5)*.75+(n3-.5)*.18;
 vec4 KB=textureLod(kelasB,uv,2.6),KA=textureLod(kelasA,uv,2.);float rel=smoothstep(.02,.3,KB.g);vec3 fm=mix(f3,f5,.55);
 float hij=smoothstep(-.10,.10,(fm.g-fm.r)*5.+tep*1.7+(fb(P/26.+11.)-.5)*1.5+.80-rel*.10),gd=smoothstep(-.012,.045,(n4-.5)+(n2-.5)*.35+(n3-.5)*.07-.30+clamp((f3.r-f3.g)*.9,-.03,.04)+.09*smoothstep(.45,.56,dot(f3,tm)));
 // jalan setapak terinjak: garis tinggi derau besar, lebar sekitar 60 cm, terputus-putus
 float a=setapak(P),da=length(vec2(setapak(P+vec2(.5,0.))-a,setapak(P+vec2(0.,.5))-a))*2.,jr=abs(fract(a*5.+.5)-.5)/5./max(da,1e-3),js=(1.-smoothstep(.22,.52,jr+(n3-.5)*.35))*smoothstep(.50,.60,nd(P/57.+3.))*(1.-smoothstep(.05,.3,KA.x+KA.y));
 vec3 muda=mix(vec3(.315,.385,.18),vec3(.395,.45,.215),n2),kering=mix(vec3(.42,.43,.215),vec3(.50,.495,.265),n1*.6+n3*.4),ilalang=vec3(.53,.53,.30),tanah=mix(mix(vec3(.41,.35,.245),vec3(.50,.437,.32),n2),mix(vec3(.49,.437,.345),vec3(.59,.537,.435),n2),jt);
 vec3 s=mix(kering,muda,hij)*(.84+.32*n3);gd=max(gd,smoothstep(.36,.52,jt+tep*.55));float tb=max(gd,js*.9);
 s*=1.-.12*smoothstep(.0,.5,gd)*(1.-smoothstep(.5,1.,gd));                                          // tepi tanah terbuka: kaki rumput menaungi
 tanah*=.88+.24*n3;float bt=ak(floor(P/.24));tanah=mix(tanah,vec3(.57,.53,.45),step(.955,bt)*.3);tanah*=1.-.07*step(bt,.05);s=mix(s,tanah,tb);
 float buka=1.-.80*tb;vec4 k=rumpun(P,.72,.85);s*=1.-.30*k.z*(1.-k.x)*buka;s=mix(s,mix(mix(kering,ilalang,.35),muda,smoothstep(-.1,.1,hij-k.w*.9))*(1.02+.26*k.y),k.x*.75*buka);
 k=rumpun(P+3.1,1.7,.62);s*=1.-.34*k.z*(1.-k.x)*buka;s=mix(s,mix(k.w<.45?ilalang:kering,muda*vec3(.92,.98,.84),smoothstep(.25,.6,hij*.8+k.w*.35))*(.98+.30*k.y)*(.84+.32*n3),k.x*.88*buka);
 k=rumpun(P+7.7,3.6,.34);s*=1.-.34*k.z*(1.-k.x)*buka;s=mix(s,muda*vec3(.76,.84,.70)*(.98+.34*k.y)*(.70+.6*n3),k.x*.9*buka);
 float dn=ak(floor(P/.24)+91.);s=mix(s,mix(vec3(.50,.36,.20),vec3(.66,.60,.44),fract(dn*77.)),step(.985,dn)*.2);                                    // daun kering
 float bs=smoothstep(.03,.22,KA.a+KA.x*.35+(n2-.5)*.3*step(.01,KA.a+KA.x));s*=mix(vec3(1.),vec3(.66,.64,.62),bs*(.45+.55*tb));                                                               // tanah basah di pinggir air
 return mix(c,s*T,kv);}\n`;
// Kelas lahan baru (kelas.png 9 kebun berbaris, 10 semak dan alang kering, 11 hutan rapat). lahanT hanya ada di pemanggang: R kebun, G alang, B hutan, A arah baris. Warnanya dari paket.lahan
// lerengP = letak di muka lereng: 0,36 x tinggi ditambahkan searah turunan, jadi corak tidak molor dari 20 sampai 50 derajat. Sumbu dipilih dari arah lereng yang sudah rata 15 m, batasnya diacak supaya tidak jadi garis
// w.gundulan (lahan.gundulan): tanah cokelat terinjak, ditandai rona merah muda di tanah.webp. Yang terang = halaman
const lahan2 = w => `uniform sampler2D lahanT,normalT;uniform highp sampler2D tinggiT;
vec2 lerengP(vec2 P,vec2 m,float y,float a){float k=smoothstep(.22,.34,length(m)+a*.05);return P+(abs(m.x)+a*.12>abs(m.y)?vec2(m.x<0.?.36:-.36,0.):vec2(0.,m.y<0.?.36:-.36))*y*step(.5,k);}
vec3 alangan(vec2 P){float n1=fb(P/7.),n2=fb(P/2.1+31.),n3=nd(P/.42),b=fb(P/23.+11.);vec3 sm=mix(${vg(w.semak)},${vg(w.semak)}*vec3(.80,1.02,.78),n2),kr=mix(${vg(w.alang)}*.86,${vg(w.alang)}*1.12,n1*.6+n3*.4);float h=smoothstep(.30,.56,b*.65+n1*.35);
 vec3 s=mix(kr,sm,h)*(.88+.24*n3);float gd=smoothstep(.72,.84,fb(P/5.3+70.)+(n2-.5)*.3);s=mix(s,${vg(w.gundul)}*(.8+.4*n2),gd*.7);vec4 k=rumpun(P,.8,.9);s*=1.-.20*k.z*(1.-k.x);s=mix(s,mix(kr,sm,step(.45,k.w+h*.5-.25))*(1.02+.30*k.y),k.x*.75);
 k=rumpun(P+3.1,1.9,.75);s*=1.-.26*k.z*(1.-k.x);s=mix(s,mix(kr*1.10,sm*.92,smoothstep(.3,.6,h*.7+k.w*.4))*(.98+.36*k.y)*(.80+.4*n3),k.x*.9);k=rumpun(P+7.7,4.2,.55);s*=1.-.30*k.z*(1.-k.x);return mix(s,sm*vec3(.80,.90,.74)*(.98+.40*k.y)*(.66+.68*n3),k.x*.92*smoothstep(.25,.6,h+k.w*.3));}
vec3 lantaiHutan(vec2 P){float n1=fb(P/6.),n2=fb(P/1.6+31.),n3=nd(P/.36);vec3 s=mix(${vg(w.serasah)},${vg(w.gundul)}*.82,smoothstep(.5,.68,n1))*(.72+.56*n3);vec4 k=rumpun(P+3.1,1.6,.7);s*=1.-.4*k.z*(1.-k.x);s=mix(s,${vg(w.semak)}*vec3(.84,1.03,.72)*(1.02+.35*k.y)*(.7+.6*n3),k.x*.9*smoothstep(.70,.48,n1));k=rumpun(P+9.1,2.7,.62);s*=1.-.35*k.z*(1.-k.x);s=mix(s,${vg(w.semak)}*vec3(.74,.96,.62)*(.95+.4*k.y)*(.7+.6*n3),k.x*.85);return s;}
// kebun: guludan 1 m searah kontur, tiap petak punya arah sendiri; gundukan tanam berjarak, jerami mulsa krem, gulma jarang, tebing undakan berumput kering
vec3 kebun(vec2 P,float a,vec3 n){a*=6.2831853;vec2 u=vec2(cos(a),sin(a)),t=vec2(-u.y,u.x);float n1=fb(P/9.),n2=fb(P/1.9+31.),n3=nd(P/.30),f=dot(P,u)+.05*sin(dot(P,t)*.17+n1*3.)+(n2-.5)*.30+(n1-.5)*.35,b=floor(f),g=cos((f-b)*6.2831853),l=dot(P,t)/.85+ak(vec2(b,a))*7.,gd=cos((l-floor(l))*6.2831853);
 vec3 s=mix(${vg(w.kebun)}*vec3(.90,.86,.82),${vg(w.kebun)}*vec3(1.09,1.10,1.10),n1*.7+n3*.3);float lk=.30+.70*smoothstep(.34,.60,fb(P/17.+21.)+(n2-.5)*.3);s*=.92+.22*nd(P/2.7+13.)*n1;s*=1.-.15*lk*smoothstep(.1,-.9,g)*(.6+.8*n2)+.09*lk*sin((f-b)*6.2831853)*dot(u,surya.xz)/max(surya.y,.45)+.07*gd*smoothstep(-.2,.6,g)*smoothstep(.35,.6,fb(P/31.+5.));
 float jr=smoothstep(.50,.66,fb(vec2(dot(P,u)*1.6,dot(P,t)*.5)+9.)*.75+n1*.35)*smoothstep(-.5,.5,g);s=mix(s,${vg(w.jerami)}*(.85+.3*n3),jr*.55);s=mix(s,${vg(w.kebun)}*vec3(.62,.58,.56),smoothstep(.62,.80,fb(P/13.+50.))*.45);
 vec4 k=rumpun(P+1.7,1.3,.16);s*=1.-.35*k.z*(1.-k.x);s=mix(s,${vg(w.semak)}*vec3(.90,1.02,.85)*(.95+.3*k.y),k.x*.60);float tb=smoothstep(.945,.86,n.y);return mix(s,mix(${vg(w.gundul)}*.66,${vg(w.alang)}*.80,smoothstep(.40,.62,n2*.7+n3*.3)),tb*.8);}\n`;
const panggangGL =
  w => `precision highp float;varying vec2 vUV;uniform sampler2D fotoT,kelasA,kelasB,butirT,warnaT,halamanT;uniform vec4 halaman;uniform vec3 surya;
${PEMATANG}${LAHAN}${w ? lahan2(w) : ''}void main(){vec2 uv=vUV,P=(uv-.5)*${UK}.;vec4 L=textureLod(butirT,vec2(P.x*.8-P.y*.6,P.x*.6+P.y*.8)/31.,1.8),A=textureLod(kelasA,uv,0.),K=textureLod(kelasB,uv,0.),W=textureLod(warnaT,uv,0.),D=vec4(0.);
 float sw=A.x+A.y,sm=sw,bercak=(L.a-.5)*2.,pem=0.,becek=0.;vec4 a=vec4(sw,A.z,A.w,max(0.,1.-dot(A,vec4(1.))-K.r-K.g));vec3 c=textureLod(fotoT,uv,0.).rgb;
 float hal=K.a>.2&&sw<.02?smoothstep(.42,.58,K.a+(L.a-.5)*.7):0.;if(hal>0.){vec4 h=textureLod(halamanT,(P-halaman.xy)*halaman.zw,1.);becek=hal*smoothstep(.5,.57,h.a);h.rgb*=1.-.16*smoothstep(.30,.50,h.a);c=mix(c,h.rgb,hal);a.w*=1.-hal;A.w=max(A.w,becek);}
 float warni=smoothstep(.04,.11,max(c.r,c.g)-c.b);c*=1.-.3*smoothstep(.48,.75,c.g)*a.w*warni;
 vec3 f4=textureLod(fotoT,uv,4.).rgb;vec3 f6=mix(f4,textureLod(fotoT,uv,5.).rgb,.35);float w4=smoothstep(.04,.11,max(f4.r,f4.g)-f4.b),jt=(K.r${KERAS}+a.w*(1.-w4))*smoothstep(.02,.055,f6.r-f6.b),rl=max(smoothstep(.0,.5,K.g),smoothstep(.01,.07,textureLod(kelasB,uv,4.5).g))*(1.-K.r)*(1.-sm)*(1.-hal)*(1.-A.w);jt*=1.-rl;float kv=max(min(a.y+a.w*w4+jt,1.)*(1.-smoothstep(.0,.5,K.g)),rl*.94);${
   w
     ? `vec4 LH=textureLod(lahanT,uv+(vec2(fb(P/2.6),fb(P/2.6+40.))-.5)*2.2/${UK}.,0.);vec3 n0=vec3(textureLod(normalT,uv,0.).rg*2.-1.,0.).xzy;n0.y=sqrt(max(1.-dot(n0.xz,n0.xz),.04));vec2 m4=textureLod(normalT,uv,4.).rg*2.-1.,q4=uv*${N}.-.5;ivec2 i4=ivec2(floor(q4));q4-=floor(q4);
  float y4=mix(mix(texelFetch(tinggiT,clamp(i4,ivec2(0),ivec2(${N - 1})),0).r,texelFetch(tinggiT,clamp(i4+ivec2(1,0),ivec2(0),ivec2(${N - 1})),0).r,q4.x),mix(texelFetch(tinggiT,clamp(i4+ivec2(0,1),ivec2(0),ivec2(${N - 1})),0).r,texelFetch(tinggiT,clamp(i4+1,ivec2(0),ivec2(${N - 1})),0).r,q4.x),q4.y);vec2 PL=lerengP(P,m4,y4,fb(P/5.)-.5);
  if(kv>.01&&LH.r+LH.g+LH.b<.98)c=lahan(c,uv,PL,kv*.94,jt);float bl=1.-sm;if(LH.g>.02)c=mix(c,alangan(PL),smoothstep(.2,.7,LH.g)*bl);if(LH.b>.02)c=mix(c,lantaiHutan(PL),smoothstep(.2,.7,LH.b)*bl);if(LH.r>.02)c=mix(c,kebun(P,texelFetch(lahanT,ivec2(uv*${N}.),0).a,n0),smoothstep(.35,.65,LH.r)*bl);
${
  w.gundulan
    ? `{vec3 f1=textureLod(fotoT,uv+(vec2(fb(P/1.9),fb(P/1.9+40.))-.5)*2.6/${UK}.,1.).rgb;float gu=smoothstep(.035,.06,f1.r-f1.g)*(1.-smoothstep(.035,.055,f1.g-f1.b))*bl*(1.-smoothstep(.0,.5,K.g)),lu=dot(f1,vec3(.3,.6,.1)),q1=fb(P/7.+5.),q2=fb(P/1.4+17.),q3=nd(P/.34);
   if(gu>.01){vec3 t=mix(${vg(w.gundulan)},vec3(.655,.537,.472),smoothstep(.47,.56,lu))*(.80+.22*q1+.16*q2+.10*q3);t=mix(t,vec3(.60,.56,.50),step(.965,ak(floor(P/.22)))*.6);vec4 k=rumpun(P+5.3,1.8,.22);t*=1.-.3*k.z*(1.-k.x);t=mix(t,vec3(.36,.36,.20)*(.9+.3*k.y),k.x*.7*smoothstep(.5,.62,q1));c=mix(c,t,gu);}}`
    : ''
}
  vec3 n1=vec3(textureLod(normalT,uv,1.).rg*2.-1.,0.).xzy;n1.y=sqrt(max(1.-dot(n1.xz,n1.xz),.04));c*=mix(1.,clamp((max(dot(n1,surya),0.)+.36)/(surya.y+.36),.80,1.40),.7*bl)*mix(vec3(1.),vec3(1.50,1.42,1.22),smoothstep(.55,.15,dot(n1,surya))*(1.-LH.r)*bl);`
     : 'if(kv>.01)c=lahan(c,uv,P,kv*.94,jt);'
 }
 if(sw>.01){vec3 s=W.rgb;vec4 E=W.a<.2?(textureLod(butirT,P/11.,4.)-.5)*2.:vec4(0.);float J=W.a*4.+E.a*.16;pem=1.-smoothstep(.27,.58,J);
  s=mix(s,kakiPematang(s,D,0.),(1.-smoothstep(.56,1.03,J))*.3);s=mix(s,pematang(s,smoothstep(-.35,.5,bercak*.8+E.a),D,E),pem*.55);c=mix(c,s,sm);A.xy*=1.-pem;}
 c*=ragamSawah(A,L,sm,pem);float genang=A.x*smoothstep(-.06,.26,A.x-.42+(L.a-.5)*.9);
 gl_FragColor=vec4(c,max(A.w*step(.01,A.w),sm*.3+.5*min(genang,1.)*step(.01,sm)));}`;
const PANGGANG = panggangGL(null),
  siapkanPanggang = (engine, w = null) => {
    const W = new B.EffectWrapper({
        engine,
        name: 'tanahPanggang',
        useShaderStore: false,
        fragmentShader: w ? panggangGL(w) : PANGGANG,
        uniformNames: ['scale', 'halaman', 'surya'],
        samplerNames: [
          'fotoT',
          'kelasA',
          'kelasB',
          'butirT',
          'warnaT',
          'halamanT',
          ...(w ? ['lahanT', 'normalT', 'tinggiT'] : []),
        ],
      }),
      siap = new Promise((ok, no) => {
        W.effect.onErrorObservable.add(() => no(Error('tanah panggang: ' + W.effect.getCompilationError())));
        W.effect.executeWhenCompiled(() => ok(W));
      });
    siap.catch(() => {});
    return siap;
  };
function panggang(engine, scene, W, tekstur, halaman, surya) {
  const C = B.Constants,
    n = tekstur.fotoT.getSize().width / (window.Mutu && Mutu.p.hp ? 2 : 1),
    sasar = engine.createRenderTargetTexture(
      { width: n, height: n },
      {
        generateMipMaps: true,
        generateDepthBuffer: false,
        type: C.TEXTURETYPE_UNSIGNED_BYTE,
        format: C.TEXTUREFORMAT_RGBA,
        samplingMode: B.Texture.TRILINEAR_SAMPLINGMODE,
        label: 'tanah',
      },
    ),
    R = new B.EffectRenderer(engine);
  engine.bindFramebuffer(sasar, 0, undefined, undefined, true);
  engine.setAlphaMode(C.ALPHA_DISABLE);
  engine.depthCullingState.depthTest = false;
  engine.depthCullingState.depthMask = false;
  engine.depthCullingState.cull = false;
  engine.enableEffect(W._drawWrapper);
  R.bindBuffers(W.effect);
  W.effect.setFloat2('scale', 1, 1);
  W.effect.setVector4('halaman', halaman);
  W.effect.setFloat3('surya', ...surya);
  for (const k in tekstur) W.effect.setTexture(k, tekstur[k]);
  engine._gl.viewport(0, 0, n, n);
  R.draw();
  engine.unBindFramebuffer(sasar);
  engine._viewportCached && (engine._viewportCached.x = -1);
  engine.wipeCaches(true);
  W.dispose();
  R.dispose();
  return new B.BaseTexture(scene, sasar.texture);
}
function topeng(kelas, petak, H, basah, wil, lapang, nk) {
  const n2 = N * N,
    F = () => new Float32Array(n2),
    a = [F(), F(), F(), F()],
    b = [F(), F(), F(), F()],
    sw = F(),
    liar = F(),
    P = new Uint8Array(n2 * 4),
    KA = new Uint8Array(n2 * 4),
    KB = new Uint8Array(n2 * 4),
    NT = new Uint8Array(n2 * 4);
  for (let i = 0, j = 0; i < n2; i++, j += 4) {
    const k = kelas[i],
      R = petak[j];
    P[j] = R;
    P[j + 1] = petak[j + 1];
    P[j + 2] = petak[j + 2];
    if (wil[i]) {
      a[0][i] = basah[i];
      a[1][i] = 1 - basah[i];
    } else if (k === 1) a[2][i] = 1;
    if (k === 1) {
      b[2][i] = R / 255;
      sw[i] = 1;
      liar[i] = petak[j + 2] / 255;
      P[j + 3] = 255;
    } else if (wil[i]);
    else if (k === 2 || k === 3 || k === 4) {
      a[2][i] = 1;
    } else if (k === 8) a[3][i] = 1;
    else if (k === 5) b[0][i] = 1;
    else if (k === 6) b[1][i] = 1;
  }
  b[3].set(lapang);
  [...a, ...b, sw, liar].forEach(A => halus(A, N));
  for (let y = 0, i = 0, j = 0; y < N; y++)
    for (let x = 0; x < N; x++, i++, j += 4) {
      const s = Math.max(sw[i], 0.02);
      for (let k = 0; k < 4; k++) {
        KA[j + k] = a[k][i] * 255 + 0.5;
        KB[j + k] =
          (k === 2
            ? Math.min(1, b[2][i] / s)
            : k === 3 && sw[i] > 0.02
              ? Math.min(1, liar[i] / s)
              : b[k][i]) *
            255 +
          0.5;
      }
      const l = H[y * N + (x ? x - 1 : 0)],
        r = H[y * N + (x < N - 1 ? x + 1 : x)],
        u = H[(y ? y - 1 : 0) * N + x],
        d = H[(y < N - 1 ? y + 1 : y) * N + x],
        nx = (l - r) / (2 * SEL),
        nz = (u - d) / (2 * SEL),
        q = 1 / Math.sqrt(1 + nx * nx + nz * nz);
      NT[j] = (nx * q * 0.5 + 0.5) * 255 + 0.5;
      NT[j + 1] = (nz * q * 0.5 + 0.5) * 255 + 0.5;
      NT[j + 2] =
        Math.max(0, Math.min(1, wil[i] ? nk[i] * 2 : 0.25 + (l + r + u + d - 4 * H[i]) * 0.7)) * 255;
      NT[j + 3] = Math.min(1, liar[i] / s) * 255;
    }
  return { P, KA, KB, NT, sw };
}
// Halaman pabrik: kelas 'lain' yang setinggi lantai pabrik di sekitar bangunan pabrik. Hasil topeng per sel dan kotak [x, z, lebar, panjang] untuk teksturnya
function cariHalaman(kelas, H, paket) {
  const M = new Float32Array(N * N),
    b = (paket.bangunan || []).find(b => b.jenis === 'pabrik'),
    k = [0, 0, 1, 1],
    bg = [];
  if (!b) return { M, k, bg };
  const sel = v => Math.max(0, Math.min(N - 1, Math.round((v + UK / 2) / SEL - 0.5)));
  let x0 = N,
    x1 = 0,
    z0 = N,
    z1 = 0;
  for (let z = sel(b.z - 160), zz = sel(b.z + 45); z <= zz; z++)
    for (let x = sel(b.x - 40), xx = sel(b.x + b.lebar + 25); x <= xx; x++) {
      const i = z * N + x;
      if ((kelas[i] === 0 || kelas[i] === 7) && Math.abs(H[i] - b.y) < 0.12) {
        M[i] = 1;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (z < z0) z0 = z;
        if (z > z1) z1 = z;
      }
    }
  if (x1 <= x0) return { M, k, bg };
  k[0] = x0 * SEL - UK / 2 - 3;
  k[1] = z0 * SEL - UK / 2 - 3;
  k[2] = (x1 - x0 + 1) * SEL + 6;
  k[3] = (z1 - z0 + 1) * SEL + 6;
  const M2 = (x, z) => {
    x = sel(x);
    z = sel(z);
    return kelas[z * N + x] === 7 ? 1 : 0;
  };
  return { M, k, bg: M2 };
}
function awanDerau(n = 512) {
  const D = new Uint8Array(n * n * 4).fill(255);
  [
    [3, 7, 0.56, 101],
    [5, 6, 0.6, 102],
    [2, 5, 0.5, 103],
  ].forEach(([f, o, t, b], i) => kemas(derau(n, f, o, t, b), i, D, 0.2));
  return D;
}
// Panorama awan kumulus 4096x1024: tiap awan kotak di langit sebenarnya (alas sekitar 1000 m, jarak 2 sampai 22 km), dijelajahi sinar di GPU sekali saat pasang, dari yang terjauh. Setelah itu tinggal satu ambil tekstur per titik langit.
// sifat = [tebal, kasar tepi, kerapatan derau, 1 = awan tipis tinggi untuk seluruh langit]
// awan dari foto langit asli (CC0, dibuat alat/langit/awan.py). Gagal dimuat = langit tanpa awan
const muatAwan = lebar =>
  fetch('./aset/langit/' + (NAMA === 'sore' ? 'sore' : 'siang') + (lebar > 4096 ? '-6k' : '-4k') + '.webp')
    .then(r => {
      if (!r.ok) throw Error('awan ' + r.status);
      return r.blob();
    })
    .then(b =>
      createImageBitmap(b, {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'premultiply',
        colorSpaceConversion: 'none',
      }),
    )
    .catch(e => {
      console.warn(e.message);
      return createImageBitmap(new ImageData(4, 4));
    });

// ---------- pekerja: hitungan berat dijalankan di utas lain, berbarengan dengan unduhan dan satu sama lain. Kalau peramban menolak pekerja, dihitung di sini dengan hasil yang sama ----------
function* sawah(kelas, petak, H, sun, NW, lapang, lum, cerah) {
  const s = yield* lukisSawah(kelas, petak, H, sun, NW, lum, cerah),
    t = topeng(kelas, petak, H, s.basah, s.wil, lapang, s.nk);
  return { D: s.D, arah: s.arah, P: t.P, KA: t.KA, KB: t.KB, NT: t.NT, H, kelas };
}
const TUGAS = { sawah, butir, riak, bukit, awanDerau, lukisDataran, lukisHutan };
function kerja(nama, a = [], susulan = null) {
  // susulan = janji data babak kedua untuk tugas dua babak
  const sini = async () => {
    const h = TUGAS[nama](...a);
    if (!susulan) return h;
    h.next();
    return h.next(await susulan).value;
  };
  let url;
  return new Promise((ok, no) => {
    const w = new Worker(
      (url = URL.createObjectURL(
        new Blob(
          [
            `const UK=${UK},N=${N},SEL=UK/N,DT=${DT},LEBAR=${LEBAR},acak=${acak};${[derau, kemas, halus, topeng, arahDominan, lukisSawah, ...Object.values(TUGAS)].join('\n')}
const kirim=h=>postMessage(h,h.buffer?[h.buffer]:Object.values(h).filter(v=>v.buffer).map(v=>v.buffer));let G;onmessage=e=>{if(G)return kirim(G.next(e.data).value);G=${nama}(...e.data);${susulan ? 'G.next()' : 'kirim(G)'};};`,
          ],
          { type: 'text/javascript' },
        ),
      )),
    );
    w.onmessage = e => {
      ok(e.data);
      w.terminate();
    };
    w.onerror = e => {
      e.preventDefault();
      w.terminate();
      no(e);
    };
    w.postMessage(a);
    if (susulan) susulan.then(v => w.postMessage(v), no);
  })
    .catch(sini)
    .finally(() => {
      if (url) URL.revokeObjectURL(url);
    });
}

// ---------- pasang ----------
// mutu: di bawah 1 lebih ringan, 1 penuh, di atas 1 = Ultra (rincian dekat 1,6x lebih jauh). Kalau layar pilihan (mutu.js) memilih Ultra, mutu 1 dianggap Ultra. T.mutu(m) mengubah jarak rincian saat berjalan
// Medan versi 2 menyala kalau paket punya sekitar.jenis 'bukit', kunci lahan (warna, semuanya boleh tidak ada), atau kelas.png berisi 9 sampai 11. Warna bawaan diukur dari rekaman sore yang cerah
const WARNA_LAHAN = {
  kebun: [0.555, 0.385, 0.285],
  alang: [0.5, 0.485, 0.24],
  semak: [0.34, 0.388, 0.185],
  gundul: [0.44, 0.4, 0.24],
  serasah: [0.355, 0.285, 0.205],
  jerami: [0.66, 0.56, 0.44],
  tebing: [0.43, 0.3, 0.225],
  tajuk: [0.225, 0.265, 0.14],
  bambu: [0.3, 0.32, 0.15],
  muda: [0.29, 0.42, 0.11],
  karet: [0.34, 0.345, 0.27],
};
let glTinggi = GLSL_TINGGI,
  medan = null;
async function pasang(scene, { dasar = 'aset/lokasi/lembah-kereta/', mutu = 1 } = {}) {
  if (mutu === 1 && window.Mutu && Mutu.nama === 'ultra') mutu = 2;
  const engine = scene.getEngine(),
    ambil = async (f, k) => {
      const r = await fetch(dasar + f);
      if (!r.ok) throw Error('paket peta: ' + f + ' ' + r.status);
      return r[k]();
    };
  const gambar = async (f, o) =>
    createImageBitmap(
      await ambil(f, 'blob'),
      Object.assign({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, o),
    );
  // yang tidak menunggu peta dimulai sekarang juga: hitungan di pekerja, dan penyusunan shader oleh kartu grafis
  const duga = !!(window.Lokasi && Lokasi.p && !Lokasi.bawaan && Lokasi.p.medan === 'bukit'); // tebakan supaya shader yang benar sudah disusun selagi paket diunduh; salah tebak hanya lebih lambat
  const NW = mutu >= 1 ? 2048 : 1024,
    arahSun = window.Suasana ? Suasana.arah.slice() : null,
    dasarnya = s => ({
      butir: kerja('butir', [s]),
      dataran: duga ? null : kerja('lukisDataran', [s, mutu >= 1 ? 2048 : 1024]),
    }),
    awal = {
      riak: kerja('riak'),
      bukit: kerja('bukit'),
      awanDerau: kerja('awanDerau'),
      ...(arahSun ? dasarnya(arahSun) : {}),
    },
    awanBit = muatAwan(mutu >= 2 ? 6144 : 4096),
    pangganganL = duga ? null : siapkanPanggang(engine),
    S = B.Effect.ShadersStore;
  S.tanahVertexShader = vert(duga);
  S.tanahFragmentShader = frag(duga ? { bukit: true, warna: WARNA_LAHAN } : null);
  S.tanahLangitVertexShader = LVERT;
  S.tanahLangitFragmentShader = LFRAG;
  const UD = ['eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah'],
    CA = !!(window.Cahaya && Cahaya.GLSL_INTI),
    PILIH = {
      attributes: ['position', 'simpul'],
      uniforms: ['viewProjection', 'lod', 'luar', 'tn', 'baris', 'padi', 'halaman', 'awan', ...UD],
      samplers: [
        'halamanT',
        'awanT',
        'tinggiT',
        'tanahT',
        'kelasA',
        'kelasB',
        'normalT',
        'butirT',
        'riakT',
        'padiT',
        'warnaT',
        'bukitT',
        'awanPT',
        'dataranT',
        ...(window.Bahan ? ['bahanT'] : []),
      ],
    },
    PILIHL = {
      attributes: ['position'],
      uniforms: ['view', 'projection', 'awan', ...UD],
      samplers: ['bukitT', 'awanPT', 'awanT', 'dataranT'],
      needAlphaBlending: true,
    };
  const pemanas = [
    new B.ShaderMaterial(
      'tanahPemanas',
      scene,
      { vertex: 'tanah', fragment: 'tanah' },
      CA
        ? {
            ...PILIH,
            uniforms: [...PILIH.uniforms, 'caA', 'caB', 'caS'],
            samplers: [...PILIH.samplers, 'caBayang', 'caLangit'],
            defines: ['#define CAHAYA'],
          }
        : { ...PILIH },
    ),
    new B.ShaderMaterial(
      'langitPemanas',
      scene,
      { vertex: 'tanahLangit', fragment: 'tanahLangit' },
      { ...PILIHL },
    ),
  ];
  const pancing = new B.Mesh('tanahPemanas', scene);
  pancing.isVisible = false;
  pancing.forcedInstanceCount = 1; // supaya pilihan shadernya sama persis dengan mesh tanah
  try {
    pemanas[0].isReady(pancing, true);
    pemanas[1].isReady(undefined, false);
  } catch (e) {} // hanya memulai; hasilnya disimpan mesin dan dipakai bahan aslinya nanti
  const fotoJ = gambar('tanah.webp');
  fotoJ.catch(() => {});
  const [paket, hb, kb, pb] = await Promise.all([
    ambil('peta.json', 'json'),
    ambil('tinggi.bin', 'arrayBuffer'),
    gambar('kelas.png'),
    gambar('petak.png'),
  ]);
  const m2 = {
    bukit: !!(paket.sekitar && paket.sekitar.jenis === 'bukit'),
    lorong:
      paket.sekitar && paket.sekitar.lorong && paket.sekitar.lorong.length ? paket.sekitar.lorong : null,
    warna: { ...WARNA_LAHAN, ...(paket.lahan || {}) },
  };
  if (window.Suasana) paket.matahari = arahSun;
  else Object.assign(awal, dasarnya(paket.matahari)); // arah cahaya mengikuti suasana terpilih, bukan jam rekaman
  const kanvas = (n, b) => {
    const k = document.createElement('canvas');
    k.width = k.height = n;
    const x = k.getContext('2d', { willReadFrequently: n === N });
    x.imageSmoothingQuality = 'high';
    x.drawImage(b, 0, 0, n, n);
    return k;
  };
  const titik = b => {
      const d = kanvas(N, b).getContext('2d').getImageData(0, 0, N, N).data;
      b.close();
      return d;
    },
    kd = titik(kb),
    petak = titik(pb);
  const U = new Uint16Array(hb),
    a0 = paket.tinggi.min,
    sk = (paket.tinggi.max - a0) / 65535,
    H = new Float32Array(N * N),
    kelas = new Uint8Array(N * N);
  for (let i = 0; i < H.length; i++) {
    H[i] = a0 + U[i] * sk;
    kelas[i] = kd[i * 4];
  }
  const kelasAsli = kelas.slice(),
    lh = siapkanLahan(kelas, H),
    baru = m2.bukit || lh || paket.lahan ? m2 : null,
    v2 = vert(baru && baru.bukit, m2.lorong),
    f2 = frag(baru),
    namaS = S.tanahVertexShader === v2 && S.tanahFragmentShader === f2 ? 'tanah' : 'tanah2';
  if (namaS === 'tanah2') {
    S.tanah2VertexShader = v2;
    S.tanah2FragmentShader = f2;
  }
  const panggangan = baru ? siapkanPanggang(engine, m2.warna) : pangganganL || siapkanPanggang(engine),
    rupaDataran = RP ? RP.dataran : [0.42, 0.44, 0.33];
  if (m2.bukit)
    awal.dataran = kerja('lukisHutan', [paket.matahari, rupaDataran, m2.warna, mutu >= 1 ? 2048 : 1024]);
  else if (!awal.dataran) awal.dataran = kerja('lukisDataran', [paket.matahari, mutu >= 1 ? 2048 : 1024]);
  const hitung = new Uint32Array(65536);
  for (const u of U) hitung[u]++;
  let urutan = 0,
    n30 = (H.length * 0.3) | 0;
  while ((n30 -= hitung[urutan]) >= 0) urutan++;
  const rata = Math.fround(a0 + urutan * sk); // tinggi ke-30 persen
  // selagi foto tanah diunduh: bentuk petak di pekerja, halaman pabrik, rumpun padi, dan awan di sini
  let fotoKe;
  const lpg = cariHalaman(kelas, H, paket),
    nh = lpg.bg.length === 0 ? 0 : NW,
    berkas = kerja(
      'sawah',
      [
        kelas,
        petak,
        H,
        paket.matahari,
        NW,
        lpg.M,
        paket.lahan && paket.lahan.lumpur,
        paket.lahan && paket.lahan.cerah,
      ],
      new Promise((ok, no) => {
        fotoKe = ok;
        fotoJ.catch(no);
      }),
    );
  berkas.catch(() => {});
  const halamanD = nh ? lukisHalaman(lpg.k, lpg.bg, lpg.k[0], lpg.k[1], nh) : new Uint8Array(4),
    rp = padiRumpun(NW),
    padiF = createImageBitmap(rp.kanvas, { colorSpaceConversion: 'none' });
  const CT = B.Constants,
    awanTJ = awal.awanDerau.then(d => {
      const t = new B.RawTexture(
        d,
        512,
        512,
        CT.TEXTUREFORMAT_RGBA,
        scene,
        true,
        false,
        B.Texture.TRILINEAR_SAMPLINGMODE,
      );
      t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE;
      t.anisotropicFilteringLevel = 1;
      return t;
    });
  const foto = await fotoJ,
    kanvasPeta = kanvas(1024, foto);
  fotoKe(kanvasPeta.getContext('2d').getImageData(0, 0, N, N).data);
  const lantaiF = lantai(foto, kelas),
    tp = await berkas,
    arahBaris = tp.arah;
  H.set(tp.H);
  kelas.set(tp.kelas);
  // arah guludan dan bobot kebun menumpang di kanal yang kosong di luar sawah (kelasB.B dan normalT.A), jadi shader tanah tidak perlu tekstur baru
  if (baru)
    for (let i = 0, j = 0; i < N * N; i++, j += 4) {
      const w = lh && tp.KA[j] + tp.KA[j + 1] < 6 ? lh.kb[i] : 0;
      tp.NT[j + 3] = Math.max(0, Math.min(1, (w - 0.45) * 2.4)) * 255;
      if (lh && w > 0) tp.KB[j + 2] = lh.ar[i];
    }

  // tinggi: persis segitiga yang digambar
  const cermin = i => {
      i &= 2 * N - 1;
      return i >= N ? 2 * N - 1 - i : i;
    },
    r0 = LUAR[0],
    r1 = LUAR[1],
    hl = (a, b, x) => {
      x = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return x * x * (3 - 2 * x);
    };
  // kaki bukit luar = tinggi ke-30 persen, puncaknya sedikit di atas tanah tertinggi dalam peta; sekitar.bukit = pengali
  const maksH = a0 + 65535 * sk,
    kakiB = rata - (rata - a0) * 0.4,
    tinggiB = Math.max(45, (maksH - kakiB) * 1.05) * ((paket.sekitar && paket.sekitar.bukit) || 1);
  const lor = m2.bukit && m2.lorong ? lorongCPU(m2.lorong) : null,
    di0 = m2.bukit
      ? (i, j) => {
          const h = H[cermin(j) * N + cermin(i)],
            x = (i + 0.5) * SEL - UK / 2,
            z = (j + 0.5) * SEL - UK / 2,
            b = Math.max(Math.abs(x), Math.abs(z));
          return b > 490 + LB
            ? h +
                (kakiB +
                  tinggiB * bukitLuar(x, z) * (1 + 0.4 * hl(700 + LB, 1500 + LB, Math.hypot(x, z))) -
                  h) *
                  hl(490 + LB, 740 + LB, b)
            : h;
        }
      : (i, j) => {
          const h = H[cermin(j) * N + cermin(i)],
            x = (i + 0.5) * SEL - UK / 2,
            z = (j + 0.5) * SEL - UK / 2,
            r = x * x + z * z;
          if (r <= r0 * r0) return h;
          const t = Math.min(1, (Math.sqrt(r) - r0) / (r1 - r0));
          return h + (rata - h) * t * t * (3 - 2 * t);
        };
  const di = lor
    ? (i, j) => {
        const h = di0(i, j),
          x = (i + 0.5) * SEL - UK / 2,
          z = (j + 0.5) * SEL - UK / 2;
        if (Math.max(Math.abs(x), Math.abs(z)) <= UK / 2) return h;
        lor.di(x, z);
        const d = Math.max(0, lor[0]);
        return Math.min(lor[1] + d * LR[0], Math.max(lor[1] - d * LR[1], h));
      }
    : di0;
  const tinggi = (x, z) => {
    const u = (x + UK / 2) / SEL - 0.5,
      v = (z + UK / 2) / SEL - 0.5,
      i = Math.floor(u),
      j = Math.floor(v),
      f = u - i,
      g = v - j,
      a = di(i, j),
      b = di(i + 1, j + 1);
    return f > g
      ? a + (di(i + 1, j) - a) * (f - g) + (b - a) * g
      : a + (di(i, j + 1) - a) * (g - f) + (b - a) * f;
  };
  const kelasLengkap = (x, z) => {
    const k = cermin(Math.floor((z + UK / 2) / SEL)) * N + cermin(Math.floor((x + UK / 2) / SEL));
    return kelasAsli[k] > 8 && kelas[k] !== 1 && kelas[k] !== 2 ? kelasAsli[k] : kelas[k];
  };
  const ambilKelas = (x, z) =>
    kelas[cermin(Math.floor((z + UK / 2) / SEL)) * N + cermin(Math.floor((x + UK / 2) / SEL))];

  // tekstur
  const buangan = [],
    C = B.Constants,
    tek = (t, wu, wv, an) => {
      t.wrapU = wu;
      t.wrapV = wv;
      t.anisotropicFilteringLevel = an;
      buangan.push(t);
      return t;
    },
    CM = B.Texture.MIRROR_ADDRESSMODE,
    UL = B.Texture.WRAP_ADDRESSMODE,
    TRI = B.Texture.TRILINEAR_SAMPLINGMODE,
    DEKAT = B.Texture.NEAREST_SAMPLINGMODE;
  const mentah = (d, n, mip, m, an = 1) =>
      tek(new B.RawTexture(d, n, n, C.TEXTUREFORMAT_RGBA, scene, mip, false, mip ? TRI : DEKAT), m, m, an),
    bit = (b, wu, wv, an) =>
      new Promise((ok, no) => {
        engine.createTexture(
          '',
          false,
          false,
          scene,
          TRI,
          t => ok(tek(new B.BaseTexture(scene, t), wu, wv, an)),
          (m, e) => no(e || Error(m)),
          b,
        );
      });
  const tinggiT = tek(
      new B.RawTexture(H, N, N, C.TEXTUREFORMAT_R, scene, false, false, DEKAT, C.TEXTURETYPE_FLOAT),
      CM,
      CM,
      1,
    ),
    petakT = mentah(tp.P, N, false, CM);
  const fotoT = await bit(await lantaiF, CM, CM, 1),
    awanT = await awanTJ,
    awanPT = await bit(await awanBit, UL, B.Texture.CLAMP_ADDRESSMODE, 1),
    bukitD = await awal.bukit,
    bukitT = tek(
      new B.RawTexture(
        m2.bukit
          ? bukitD.map((v, i) =>
              (i & 3) > 1 ? Math.min(255, v * 0.8 + 62) : (i & 3) === 1 ? Math.min(255, v * 0.9 + 30) : v,
            )
          : bukitD,
        4096,
        1,
        C.TEXTUREFORMAT_RGBA,
        scene,
        true,
        false,
        TRI,
      ),
      UL,
      B.Texture.CLAMP_ADDRESSMODE,
      1,
    );
  foto.close();
  buangan.push(awanPT, awanT);
  const warnaT = mentah(tp.D, NW, true, CM, 4),
    kelasA = mentah(tp.KA, N, true, CM, 4),
    kelasB = mentah(tp.KB, N, true, CM, 2),
    normalT = mentah(tp.NT, N, true, CM, 2),
    butirT = mentah(await awal.butir, 1024, true, UL, mutu >= 1 ? 4 : 2),
    riakT = mentah(await awal.riak, 256, true, UL, 1),
    halamanT = mentah(halamanD, nh || 1, true, C.TEXTURE_CLAMP_ADDRESSMODE, 4),
    padiT = await bit(await padiF, UL, UL, mutu >= 1 ? 4 : 2),
    dataranT = mentah(await awal.dataran, mutu >= 1 ? 2048 : 1024, true, UL);
  const lahanT = baru
    ? new B.RawTexture(
        lh ? lh.D : new Uint8Array(4),
        lh ? N : 1,
        lh ? N : 1,
        C.TEXTUREFORMAT_RGBA,
        scene,
        false,
        false,
        B.Texture.BILINEAR_SAMPLINGMODE,
      )
    : null;
  if (lahanT) lahanT.wrapU = lahanT.wrapV = C.TEXTURE_CLAMP_ADDRESSMODE;
  const kotakHalaman = new B.Vector4(lpg.k[0], lpg.k[1], 1 / lpg.k[2], 1 / lpg.k[3]),
    tanahT = tek(
      await panggang(
        engine,
        scene,
        await panggangan,
        { fotoT, kelasA, kelasB, butirT, warnaT, halamanT, ...(baru ? { lahanT, normalT, tinggiT } : {}) },
        kotakHalaman,
        arahSun || paket.matahari,
      ),
      CM,
      CM,
      4,
    );
  buangan.splice(buangan.indexOf(fotoT), 1);
  fotoT.dispose();
  if (lahanT) lahanT.dispose();

  // seragam: nilainya diubah di tempat, jadi tidak ada benda baru tiap bingkai
  const eye = new B.Vector3(),
    sunDir = new B.Vector3(...paket.matahari),
    kabut = new B.Vector3(0.78, 0.81, 0.84),
    lod = new B.Vector4(0, 0, 0, ((60 * UK) / 960) * Math.min(mutu, 1.25)),
    tn = new B.Vector4(68 * Math.min(mutu, 1.6), -0.5, 1, 0),
    luar = m2.bukit ? new B.Vector4(rata, kakiB, tinggiB, 1) : new B.Vector4(rata, r0, r1, 0),
    awan = new B.Vector4(0, 0, 0, rata);
  const baris = new B.Vector4(Math.cos(arahBaris) / BARIS, Math.sin(arahBaris) / BARIS, 0, 0);
  const isi = b => {
    b.setVector3('eye', eye);
    b.setVector3('sunDir', sunDir);
    b.setVector3('kabut', kabut);
    b.setFloat('haze', 0.00085);
    b.setFloat('fogD', 0.0001);
    b.setFloat('fogK', 0.03);
    b.setFloat('udaraArah', 1);
    buangan.push(b);
    return b;
  };
  const bahan = isi(new B.ShaderMaterial('tanah', scene, { vertex: namaS, fragment: namaS }, { ...PILIH }));
  bahan.setVector4('lod', lod);
  bahan.setVector4('luar', luar);
  bahan.setVector4('tn', tn);
  bahan.setVector4('baris', baris);
  bahan.setVector3('padi', new B.Vector3(...rp.rata));
  for (const [k, t] of Object.entries({
    tinggiT,
    tanahT,
    kelasA,
    kelasB,
    normalT,
    butirT,
    riakT,
    padiT,
    warnaT,
    bukitT,
    awanPT,
    halamanT,
    awanT,
    dataranT,
    ...(window.Bahan ? { bahanT: Bahan.tekstur(scene) } : {}),
  }))
    bahan.setTexture(k, t);
  bahan.setVector4('halaman', kotakHalaman);
  bahan.setVector4('awan', awan);
  const bahanLangit = isi(
    new B.ShaderMaterial('langit', scene, { vertex: 'tanahLangit', fragment: 'tanahLangit' }, { ...PILIHL }),
  );
  bahanLangit.setTexture('bukitT', bukitT);
  bahanLangit.setTexture('awanPT', awanPT);
  bahanLangit.setTexture('awanT', awanT);
  bahanLangit.setTexture('dataranT', dataranT);
  bahanLangit.setVector4('awan', awan);
  bahanLangit.backFaceCulling = false;
  bahanLangit.alphaMode = C.ALPHA_DISABLE; // masuk antrean tembus pandang paling awal: digambar setelah semua benda padat, jadi hanya mengisi titik yang masih kosong

  // potongan kisi 32x32, urutan segitiga per jalur 8 sel supaya titik yang sudah dihitung terpakai lagi
  const pos = new Float32Array(33 * 33 * 3),
    idx = new Uint16Array(32 * 32 * 6);
  for (let j = 0, k = 0; j < 33; j++)
    for (let i = 0; i < 33; i++, k += 3) {
      pos[k] = i;
      pos[k + 2] = j;
    }
  for (let b = 0, k = 0; b < 32; b += 8)
    for (let j = 0; j < 32; j++)
      for (let i = b; i < b + 8; i++) {
        const a = j * 33 + i;
        idx[k++] = a;
        idx[k++] = a + 1;
        idx[k++] = a + 34;
        idx[k++] = a;
        idx[k++] = a + 34;
        idx[k++] = a + 33;
      }
  const jala = (nama, p, i, b) => {
    const m = new B.Mesh(nama, scene),
      v = new B.VertexData();
    v.positions = p;
    v.indices = i;
    v.applyToMesh(m, false);
    m.material = b;
    m.alwaysSelectAsActiveMesh = true;
    m.doNotSyncBoundingInfo = true;
    m.isPickable = false;
    m.freezeWorldMatrix();
    buangan.push(m);
    return m;
  };
  const MAKS = 640,
    simpul = new Float32Array(MAKS * 4),
    mesh = jala('tanah', pos, idx, bahan),
    vb = new B.VertexBuffer(engine, simpul, 'simpul', true, false, 4, true);
  mesh.setVerticesBuffer(vb);
  mesh.forcedInstanceCount = 1;
  const langit = jala('langit', new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), [0, 1, 2], bahanLangit);
  langit.alphaIndex = -1e6;

  // tinggi terendah dan tertinggi tiap simpul, untuk membuang yang di luar pandangan
  const MN = [],
    MX = [];
  for (let t = 0; t < TK; t++) {
    const n = 32 >> t,
      mn = new Float32Array(n * n),
      mx = new Float32Array(n * n);
    MN.push(mn);
    MX.push(mx);
    for (let j = 0, k = 0; j < n; j++)
      for (let i = 0; i < n; i++, k++) {
        let a = 1e9,
          b = -1e9;
        if (t)
          for (let q = 0; q < 4; q++) {
            const o = (j * 2 + (q >> 1)) * n * 2 + i * 2 + (q & 1);
            a = Math.min(a, MN[t - 1][o]);
            b = Math.max(b, MX[t - 1][o]);
          }
        else
          for (let y = Math.max(0, j * 32 - 1); y <= Math.min(N - 1, j * 32 + 32); y++)
            for (let x = Math.max(0, i * 32 - 1); x <= Math.min(N - 1, i * 32 + 32); x++) {
              const h = H[y * N + x];
              if (h < a) a = h;
              if (h > b) b = h;
            }
        mn[k] = a;
        mx[k] = b;
      }
  }
  const puncak = new Float32Array(256);
  for (let j = 0; j < 16; j++)
    for (let i = 0; i < 16; i++) {
      let b = -1e9;
      for (let y = Math.max(0, j - 1); y <= Math.min(15, j + 1); y++)
        for (let x = Math.max(0, i - 1); x <= Math.min(15, i + 1); x++) b = Math.max(b, MX[1][y * 16 + x]);
      puncak[j * 16 + i] = b;
    }
  const diPuncak = (x, z) => {
    const u = Math.max(0, Math.min(14.999, (x + UK / 2) / (UK / 16) - 0.5)),
      v = Math.max(0, Math.min(14.999, (z + UK / 2) / (UK / 16) - 0.5)),
      i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      k = j * 16 + i;
    M3[4] =
      (puncak[k] * (1 - f) + puncak[k + 1] * f) * (1 - g) +
      (puncak[k + 16] * (1 - f) + puncak[k + 17] * f) * g;
  };

  // pemilihan simpul: tingkat t dipakai sampai jarak lod.w * 2^t. Anak yang di luar jarak itu tetap digambar dengan kerapatan induknya (simpul.w = 1), jadi tetangga paling jauh beda satu tingkat.
  const jauhB = m2.bukit ? BATAS_B : LUAR[2];
  let ada = 0,
    ubah = false,
    saring = false;
  const M3 = new Float64Array(5),
    /* x, z, kuadrat tinggi mata, hasil jarak2, hasil diPuncak: di larik supaya angka pecahannya tidak jadi benda baru tiap bingkai */ bid =
      new Float64Array(24),
    pm = new Float64Array(16),
    akar = new Int32Array(64),
    akarD = new Float64Array(64);
  const jarak2 = (gx, gz, l) => {
    const ex = M3[0],
      ez = M3[1],
      x = (gx + 0.5) * SEL - UK / 2,
      z = (gz + 0.5) * SEL - UK / 2,
      w = l * SEL,
      dx = ex < x ? x - ex : ex > x + w ? ex - x - w : 0,
      dz = ez < z ? z - ez : ez > z + w ? ez - z - w : 0;
    M3[3] = dx * dx + dz * dz + M3[2];
  };
  const terlihat = (t, gx, gz) => {
    // 0 tidak terlihat, 1 sebagian, 2 seluruhnya
    const l = 32 << t,
      n = 32 >> t,
      w = l * SEL * 0.5,
      cx = (gx + 0.5) * SEL - UK / 2 + w,
      cz = (gz + 0.5) * SEL - UK / 2 + w,
      ax = Math.max(0, Math.abs(cx) - w),
      az = Math.max(0, Math.abs(cz) - w);
    if (ax * ax + az * az > jauhB * jauhB) return 0;
    if (!saring) return 2;
    let i = (gx / l) & (2 * n - 1),
      j = (gz / l) & (2 * n - 1);
    if (i >= n) i = 2 * n - 1 - i;
    if (j >= n) j = 2 * n - 1 - j;
    let a = MN[t][j * n + i],
      b = MX[t][j * n + i];
    const jx = Math.abs(cx) + w,
      jz = Math.abs(cz) + w;
    if (m2.bukit) {
      if (Math.max(jx, jz) > 490 + LB) {
        a = Math.min(a, kakiB);
        b = Math.max(b, kakiB + tinggiB * 1.55);
      }
    } else if (jx * jx + jz * jz > r0 * r0) {
      if (rata < a) a = rata;
      if (rata > b) b = rata;
    }
    const cy = (a + b) * 0.5,
      ey = (b - a) * 0.5 + 0.1;
    let h = 2;
    for (let p = 0; p < 20; p += 4) {
      const A = bid[p],
        Q = bid[p + 1],
        R = bid[p + 2],
        m = A * cx + Q * cy + R * cz + bid[p + 3],
        e = (Math.abs(A) + Math.abs(R)) * w + Math.abs(Q) * ey;
      if (m + e < 0) return 0;
      if (m < e) h = 1;
    }
    return h;
  };
  const taruh = (gx, gz, s, kasar) => {
    if (ada >= MAKS) return;
    const o = ada++ * 4;
    if (simpul[o] !== gx || simpul[o + 1] !== gz || simpul[o + 2] !== s || simpul[o + 3] !== kasar) {
      simpul[o] = gx;
      simpul[o + 1] = gz;
      simpul[o + 2] = s;
      simpul[o + 3] = kasar;
      ubah = true;
    }
  };
  const pilih = (t, gx, gz, penuh) => {
    if (!penuh) {
      const h = terlihat(t, gx, gz);
      if (!h) return;
      penuh = h === 2;
    }
    const R = lod.w * (1 << t) * 0.5;
    if (!t || (jarak2(gx, gz, 32 << t), M3[3] >= R * R)) {
      taruh(gx, gz, 1 << t, 0);
      return;
    }
    const l = 16 << t,
      mx = M3[0] > (gx + l + 0.5) * SEL - UK / 2 ? 1 : 0,
      mz = M3[1] > (gz + l + 0.5) * SEL - UK / 2 ? 1 : 0; // yang dekat mata lebih dulu supaya yang tertutup cepat dibuang GPU
    for (let q = 0; q < 4; q++) {
      const x = gx + ((q & 1) ^ mx) * l,
        z = gz + ((q >> 1) ^ mz) * l;
      jarak2(x, z, l);
      if (M3[3] < R * R) pilih(t - 1, x, z, penuh);
      else if (penuh || terlihat(t - 1, x, z)) taruh(x, z, 1 << t, 1);
    }
  };
  // medan = keterangan untuk modul lain (cahaya.js dan tanaman/index.js membacanya lewat Tanah.medan): null di lokasi lama
  glTinggi = m2.bukit ? denganLorong(m2.lorong) : GLSL_TINGGI;
  medan = baru
    ? {
        bukit: m2.bukit,
        lereng: true,
        rendah: a0,
        tinggi: maksH,
        lorong: lor && ((x, z) => (Math.max(Math.abs(x), Math.abs(z)) > UK / 2 ? lor.di(x, z)[0] : 1e9)),
      }
    : null;
  ambilKelas.asli = kelasLengkap;
  tinggi.medan = medan;
  const T = {
    medan,
    paket,
    tinggi,
    kelas: ambilKelas,
    tinggiT,
    petakT,
    arahBaris,
    jarakBaris: BARIS,
    kanvasPeta,
    luar,
    mesh,
    langit,
    bahan,
    bahanLangit,
    seragam: { eye, sunDir, kabut, lod, tn, baris },
    atur(o) {
      const v = (t, s) => {
        if (!s) return;
        if (s.length) t.set(s[0], s[1], s[2]);
        else t.set(s.x ?? s.r, s.y ?? s.g, s.z ?? s.b);
      };
      v(kabut, o.kabut);
      v(sunDir, o.sunDir);
      if (o.sunDir) sunDir.normalize();
      for (const k of ['haze', 'fogD', 'fogK', 'udaraArah'])
        if (o[k] != null) {
          bahan.setFloat(k, o[k]);
          bahanLangit.setFloat(k, o[k]);
        }
      if (o.terang != null) tn.z = o.terang;
    },
    perbarui(mata, waktu) {
      // mata: Vector3 atau {x,y,z}; waktu detik. Panggil setelah kamera dipindah, sebelum scene.render()
      const ex = (M3[0] = eye.x = mata.x),
        ez = (M3[1] = eye.z = mata.z);
      eye.y = mata.y;
      tn.w = ((waktu || 0) * 2.1) % 6.283185307179586;
      const wa = waktu || 0;
      awan.x = 0.012 * Math.sin(wa * 0.0016);
      awan.y = (wa * 0.00042) % 1;
      awan.z = (wa * -0.00017) % 1;
      diPuncak(ex, ez);
      const t = Math.max(0, mata.y - M3[4]);
      M3[2] = t * t;
      lod.x = ex;
      lod.y = ez;
      lod.z = t * t;
      const cam = scene.activeCamera;
      saring = !!cam;
      if (cam) {
        const V = cam.getViewMatrix().m,
          Pj = cam.getProjectionMatrix().m;
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++)
            pm[i * 4 + j] =
              V[i * 4] * Pj[j] +
              V[i * 4 + 1] * Pj[4 + j] +
              V[i * 4 + 2] * Pj[8 + j] +
              V[i * 4 + 3] * Pj[12 + j];
        for (let p = 0; p < 5; p++) {
          const k = p < 4 ? p >> 1 : 2,
            s = p & 1 ? -1 : 1;
          for (let i = 0; i < 4; i++) bid[p * 4 + i] = pm[i * 4 + 3] + s * pm[i * 4 + k];
        }
      }
      let na = 0;
      for (let j = -3; j < 5; j++)
        for (let i = -3; i < 5; i++) {
          jarak2(i * 512, j * 512, 512);
          const g = (i << 16) + (j + 64),
            q = M3[3];
          let k = na++;
          while (k && akarD[k - 1] > q) {
            akarD[k] = akarD[k - 1];
            akar[k] = akar[k - 1];
            k--;
          }
          akarD[k] = q;
          akar[k] = g;
        }
      const J = scene.meshes;
      if (J[J.length - 1] !== langit) {
        for (const m of [mesh, langit]) {
          const i = J.indexOf(m);
          if (i >= 0) {
            J.splice(i, 1);
            J.push(m);
          }
        }
      } // tanah digambar sesudah pohon, bangunan, dan jalan tol, jadi titik tanah yang tertutup tidak dihitung GPU
      const lama = ada;
      ada = 0;
      ubah = false;
      for (let k = 0; k < na; k++)
        pilih(TK - 1, (akar[k] >> 16) * 512, ((akar[k] & 65535) - 64) * 512, false);
      if (ubah || ada !== lama) {
        vb.updateDirectly(simpul, 0);
        mesh.forcedInstanceCount = Math.max(1, ada);
        if (!ada !== !mesh.isVisible) mesh.isVisible = ada > 0;
      }
      T.simpul = ada;
    },
    mutu(m) {
      lod.w = 60 * Math.min(m, 1.25);
      tn.x = 68 * Math.min(m, 1.6);
    },
    simpul: 0,
    segitiga: () => ada * 2048 + 1,
    buang() {
      while (buangan.length) buangan.pop().dispose();
    },
  };
  T.perbarui(scene.activeCamera ? scene.activeCamera.position : eye, 0);
  for (const b of [pancing, ...pemanas]) b.dispose();
  await Promise.all([
    CA ? null : bahan.forceCompilationAsync(mesh, { useInstances: true }),
    bahanLangit.forceCompilationAsync(langit),
  ]);
  return T; // dengan cahaya.js shader tanah yang dipakai adalah yang sudah dipanaskan di atas
}
window.Tanah = {
  pasang,
  GLSL_UDARA,
  GLSL_SERAGAM,
  get GLSL_TINGGI() {
    return glTinggi;
  },
  get medan() {
    return medan;
  },
  GLSL_BARIS,
  BARIS,
};
