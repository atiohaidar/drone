// Shader, bahan, dan atlas bangunan.
import { rng } from './rumah.js';

// ---------- bahan ----------
// Uniform sesuai KONTRAK: eye, sunDir, kabut, haze, fogD, fogK, ditambah udaraArah (0 = rumus KONTRAK, 1 = kabut ikut arah matahari seperti tanah/index.js) dan titik (jari-jari setengah titik layar pada jarak 1 m).
const UDARA = () =>
  'uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n' +
  ((window.Tanah && Tanah.GLSL_UDARA) ||
    `float udHadap(vec3 v){return dot(v.xz,sunDir.xz)/max(length(sunDir.xz),.001)*udaraArah;}
vec3 udTerang(vec3 k,float a){return a>0.?mix(k,vec3(.985,.987,.985),.82*a*a):k*(1.-.06*a*a);}
vec3 udara(vec3 c,vec3 p){vec3 v=p-eye;float d=length(v),a=udHadap(v/max(d,.001)),t=d*(haze+fogD*exp(-fogK*max(p.y,0.)))*(1.+a*(a>0.?1.9*a:.38*abs(a)));return mix(udTerang(kabut+vec3(.075,.06,.045)*udaraArah*smoothstep(.5,3.2,t),a),c,exp(-t));}`);
// Cahaya bersama (cahaya.js) baru bekerja sesudah C.ikat(bahan), yaitu saat CAHAYA didefinisikan. Tanpa itu dipakai cahaya sederhana milik modul ini
const CAHAYA = () => (window.Cahaya ? Cahaya.GLSL_INTI : '');
const PANTUL = () =>
  window.Tanah && /pantulLangit/.test(Tanah.GLSL_UDARA || '')
    ? ''
    : 'vec3 pantulLangit(vec3 r,float kasar){float e=mix(abs(r.y),.35,.6*kasar);return kabut+mix(vec3(.04),vec3(-.2,-.1,0.),smoothstep(0.,.75,e));}\n';
const SURYA = () => {
  const m = (window.Suasana && Suasana.matahari) || [1, 0.93, 0.82],
    b = Math.max(...m);
  return 'const vec3 SURYA=vec3(' + m.map(v => (v / b).toFixed(4)).join(',') + ');\n';
};
const VAR = 'varying vec3 vN;varying vec3 vP,vC;varying vec2 vU,vM;varying float vK,vB;',
  KEPALA = `precision highp float;attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv,uv2;uniform mat4 viewProjection;uniform vec3 sunDir,eye;uniform float titik;${VAR}\n`;
// batang (color.a .5): titik di sumbu, digeser sejauh jari-jari di sini, paling kecil sekitar satu titik layar. vB = tanda sisi yang terlihat. Kedalaman sisi balik (bawah atap) dimundurkan sedikit, dan bidang tegak ikut mundur
// menurut kuadrat jarak (sebesar ketelitian kedalaman), supaya dari jauh dinding tidak berebut dengan tepi atap yang cuma beberapa sentimeter di atasnya
const MUNDUR = `{float j=distance(p,eye),m=(vB<0.?.02+j*.0005:0.)+(abs(n.y)<.3&&abs(vK-.5)>.1?min(j*j*9e-7,1.2):0.);if(m>0.){vec4 q=viewProjection*vec4(p+(p-eye)/j*m,1.);gl_Position.z=q.z/q.w*gl_Position.w;}}`;
const VS =
  KEPALA +
  `void main(){vec3 p=position,n=normal;float r=uv2.x,tb=1.;vM=uv2;vK=color.a;vU=uv;vN=n;if(abs(color.a-.5)<.04){float m=min(distance(p,eye)*titik*1.1,r*3.5);tb=min(1.,r/m);p+=n*max(r,m);vM=vec2(0.);}
vP=p;vB=vK>.45&&vK<.55?1.:dot(n,eye-p);vC=tb<1.?mix(vec3(.62,.64,.64),color.rgb,.35+.65*tb):color.rgb;gl_Position=viewProjection*vec4(p,1.);${MUNDUR}}`;
// kendaraan bergerak: uv2.x = nomor kendaraan, titik ke-i letakT = x, y, z, arah. Bayangan (color.a .8) digeser menjauhi matahari
const KETAT = 3,
  KETATM = 2,
  PINDAH = [0.045, 0.11],
  bentuk = v => (v > PINDAH[1] ? 2 : v > PINDAH[0] ? 1 : 0),
  MOBIL = 512,
  VK =
    KEPALA +
    `uniform highp sampler2D letakT;void main(){vec4 L=texture2D(letakT,vec2((floor(uv2.x+.5)+.5)/${MOBIL}.,.5));float g=floor(L.w/8.);L.w-=g*8.;float c=cos(L.w),s=sin(L.w);vec3 p=position;p.y+=p.x*(g-100.)*.01;vec3 n=vec3(c*normal.x-s*normal.z,normal.y,s*normal.x+c*normal.z);p=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z)+L.xyz;if(color.a>.7)p.xz-=sunDir.xz/max(sunDir.y,.2)*.8;vC=color.rgb;vK=color.a>.7?1.2:color.a>.32?.34:.25;vU=uv;vM=vec2(position.x+position.z*.6+uv2.x*3.7,position.y+.25);vP=p;vN=n;vB=1.;if(vK<1.)vB=dot(n,eye-p);gl_Position=viewProjection*vec4(p,1.);if(vK<1.)${MUNDUR}}`;
// Peta kotoran 256 titik yang bersambung di semua tepi, dibuat sekali per adegan. R bercak lebar, G alur turun (rapat ke samping, panjang ke bawah), B butir halus, A retakan. Jauh = mip-nya rata .5 (retakan 0), jadi rinciannya hilang sendiri tanpa berkedip
const KOTOR = new WeakMap();
function kotor(scene) {
  let t = KOTOR.get(scene);
  if (t) return t;
  const N = 256,
    R = rng(41),
    D = new Uint8Array(N * N * 4),
    kisi = (a, b) => {
      const G = Float32Array.from({ length: a * b }, R),
        h = t => t * t * (3 - 2 * t);
      return (x, y) => {
        x = (x / N) * a;
        y = (y / N) * b;
        const i = x | 0,
          j = y | 0,
          u = h(x - i),
          v = h(y - j),
          k = (p, q) => G[(q % b) * a + (p % a)];
        return (
          (k(i, j) * (1 - u) + k(i + 1, j) * u) * (1 - v) + (k(i, j + 1) * (1 - u) + k(i + 1, j + 1) * u) * v
        );
      };
    };
  const lap = L => {
    const F = L.map(([a, b, g]) => [kisi(a, b), g]),
      H = new Float32Array(N * N);
    let m = 0,
      s = 0;
    for (let y = 0, i = 0; y < N; y++)
      for (let x = 0; x < N; x++, i++) {
        let v = 0;
        for (const [f, g] of F) v += f(x, y) * g;
        H[i] = v;
        m += v;
      }
    m /= N * N;
    for (const v of H) s += (v - m) ** 2;
    s = Math.sqrt(s / N / N);
    return i => Math.max(0, Math.min(255, 127.5 + ((H[i] - m) / s) * 31));
  }; // rata-rata selalu .5, sebaran .12: bercak semua benda berasal dari sini, jadi inilah pengatur utama bersih atau kotornya
  const L = [
      lap([
        [4, 4, 1],
        [9, 9, 0.7],
        [21, 21, 0.5],
        [48, 48, 0.3],
      ]),
      lap([
        [64, 3, 1],
        [32, 2, 0.8],
        [120, 6, 0.6],
        [11, 3, 0.8],
      ]),
      lap([
        [128, 128, 1],
        [64, 64, 0.8],
        [26, 26, 0.5],
      ]),
    ],
    T = Array.from({ length: 49 }, () => [R(), R()]),
    wx = kisi(16, 16),
    wy = kisi(16, 16);
  for (let y = 0, i = 0; y < N; y++)
    for (let x = 0; x < N; x++, i++) {
      for (let q = 0; q < 3; q++) D[i * 4 + q] = L[q](i);
      const u = (((x + wx(x, y) * 22) / N) * 7 + 7) % 7,
        v = (((y + wy(x, y) * 22) / N) * 7 + 7) % 7,
        ix = u | 0,
        iy = v | 0;
      let a = 9,
        b = 9;
      for (let q = -1; q < 2; q++)
        for (let p = -1; p < 2; p++) {
          const c = T[((iy + q + 7) % 7) * 7 + ((ix + p + 7) % 7)],
            d = Math.hypot(ix + p + c[0] - u, iy + q + c[1] - v);
          if (d < a) {
            b = a;
            a = d;
          } else if (d < b) b = d;
        }
      D[i * 4 + 3] = Math.max(0, 1 - (b - a) * 22) * 130 * Math.min(1, Math.max(0, L[0](i) / 80 - 0.9));
    }
  t = BABYLON.RawTexture.CreateRGBATexture(
    D,
    N,
    N,
    scene,
    true,
    false,
    BABYLON.Texture.TRILINEAR_SAMPLINGMODE,
  );
  t.wrapU = t.wrapV = BABYLON.Texture.WRAP_ADDRESSMODE;
  t.anisotropicFilteringLevel = 4;
  KOTOR.set(scene, t);
  return t;
}
const ACAK =
  'float acak(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}\n';
// Aspal: M = [meter sepanjang jalan, meter dari sumbu], G = bercak (kotorT, .5 rata-rata), D = rincian dekat. Hasil: pengali warna. Tambalan = petak 9 m x satu lajur, hanya sebagian kecil
const ASPAL = `vec3 aspal(vec3 a,vec2 M,float lajur,vec4 G,vec4 D,float px){vec2 c=vec2(M.x/9.,M.y/lajur),i=floor(c),f=c-i;float h=acak(i+17.),h2=acak(i*1.7+5.),e=(G.r-.5)*.05,l=.2+.6*h2;float t=step(.95,h)*smoothstep(0.,.02,f.x-e-.08)*smoothstep(0.,.02,l+.1-f.x+e)*smoothstep(0.,.05,f.y-.06-e)*smoothstep(0.,.05,.94-f.y);
a*=1.+.34*(G.r-.5)+.22*(G.g-.5)+.36*(D.b-.5);a=mix(a,a*(h2>.45?vec3(.80,.81,.82):vec3(1.12,1.11,1.09)),t*.7);a*=1.-.5*D.a*smoothstep(.45,.62,G.r)*smoothstep(.1,.03,px);return a;}\n`;
// Semua rincian dekat dihitung dari rumus menurut meter, memudar ke rata-rata sebelum lebih kecil dari titik layar. Foto atlas dipakai untuk warna, dari dekat diambil versi kaburnya
// Foto bahan asli (bahan.js, CC0) dalam jarak kira-kira 100 m: hanya nisbah terang dan warna, jadi warna rumah tetap dari sini. Tanpa bahan.js semuanya tetap jalan
const FOTO = () =>
    window.Bahan ? `precision highp sampler2DArray;uniform sampler2DArray bahanT;\n${Bahan.GLSL}` : '',
  LB = n => Bahan.L[n].toFixed(1);
const PASANGFOTO = () =>
  window.Bahan
    ? `if(px<.09&&!buka&&!mobil&&!bawah&&!barang&&vK>.009){float k=smoothstep(.09,.03,px),lp=${LB('plester')},kt=1.;vec2 s=vec2(.42);
 if(seng){lp=${LB('seng')};s=vec2(.2217,.21);kt=.8;}else if(genteng){lp=${LB('beton')};s=vec2(.62);kt=.75;}else if(tol){lp=${LB('aspal')};s=vec2(.4);}else if(lantai){lp=${LB('beton')};s=vec2(.62);kt=.55;}else if(beton){bool pondasi=vK<.0373;lp=pondasi?${LB('plester')}:${LB('beton')};s=vec2(pondasi?.5:.36);if(pondasi)kt=.8;}else if(silo){kt=.5;}else if(mT==3||mT==1)lp=${LB('beton')};else if(mT==2||mT==4)kt=.35;
 vec2 q=M*s+h0*vec2(3.7,1.9),gx=dFdx(M)*s,gy=dFdy(M)*s;vec4 F=textureGrad(bahanT,vec3(q,lp),gx,gy),R=textureGrad(bahanT,vec3(q,lp+1.),gx,gy);
 a*=mix(vec3(1.),bhWarna(F)*(.35+.65*R.a)*1.06,k*kt);vec2 m=bhMiring(R);n=normalize(n-(T*m.x+B*m.y)*k*(seng?.35:.8));}\n`
    : '';
const FS = () => `precision highp float;uniform sampler2D atlasT,kotorT;${FOTO()}${VAR}
uniform float titik;${UDARA()}${PANTUL()}${SURYA()}${CAHAYA()}${ACAK}${ASPAL}
// Sekitar yang terpantul di kaca: halaman terang di bawah, barisan pohon di kaki langit, lalu langit
vec3 lingkung(vec3 r,float k){vec2 d=r.xz/max(length(r.xz),.001);float tp=.09+.045*sin(d.x*9.+d.y*4.)+.03*sin(d.y*23.+d.x*7.);vec3 b=mix(kabut*vec3(.21,.25,.16),kabut*vec3(.52,.49,.42),smoothstep(-.06,-.26,r.y));return mix(b,pantulLangit(r,k),smoothstep(tp-.03,tp+.05,r.y));}
float ruas(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float kotakb(vec2 p,vec2 h,float r){p=abs(p)-h+r;return length(max(p,0.))+min(max(p.x,p.y),0.)-r;}
float alur(float x){float i=floor(x),f=x-i;f*=f*(3.-2.*f);return mix(acak(vec2(i,7.)),acak(vec2(i+1.,7.)),f);}
float garis(float x,float w,float px){return smoothstep(w+px,w*.4,x)*min(1.,w*2./max(px,.0001));}
const float DK=.13; // batas dekat: lebar satu titik layar dalam meter (sekitar 140 m pada 1080p). Di luar itu semua rincian di bawah memang sudah rata, jadi tidak dihitung
#ifdef HEMAT
// Super ringan: warna atlas, kusen sederhana, roda, lalu cahaya. Tanpa bercak, siar, dan foto bahan
void main(){if(vK>1.){gl_FragColor=vec4(udara(vC,vP),1.);return;}
bool seng=vK>.75,genteng=vK>.55&&!seng,buka=vK>.4&&vK<.46,beton=vK>.03&&vK<.05,tembok=vK>.009&&vK<.03,silo=vK>.1&&vK<.14,barang=vK>.14&&vK<.2,mobil=vK>.2&&vK<.4;vec3 n=normalize(vN),a=texture2D(atlasT,vU).rgb,v=normalize(eye-vP);vec2 f=fwidth(vU);
if(vB<0.){if(tembok||buka||beton){gl_FragColor=vec4(kabut*.12,1.);return;}n=-n;}
if(buka||barang||vU.x>=2.||abs(vU.x*2048.-532.)<=12.&&abs(vU.y*2048.-1292.)<=12.)a=vec3(1.);a*=vC;float kc=0.;
if(buka){int m=int((vK-.4)*100.+.5);float px=max(f.x,f.y),te=min(min(vU.x,vM.x-vU.x),m==3||m==5?vU.y:min(vU.y,vM.y-vU.y)),r=smoothstep(.07-px*.5,.07+px*.5,te);a=mix(a,a*(m==1?vec3(.16,.16,.165):m==2?vec3(.50):m==3?vec3(.70):m==4?vec3(.30):vec3(.78)),r);kc=m==1?r:0.;}
else if(genteng){float lg=dot(a,vec3(.33));a=mix(a,vec3(1.16,.96,.85)*lg*1.08+.015,.36);}
else if(beton){a=mix(a,vec3(dot(a,vec3(.33))*.75+.13)*vec3(1.03,1.,.95),.55);a=min(a,vec3(.70,.69,.66));}
else if(silo)a=mix(a,vec3(1.18,1.18,1.155),.85);
else if(seng){float lm=dot(a,vec3(.3,.55,.15)),b=smoothstep(.025,.10,a.b-a.r);a=mix(a,mix(vec3(lm),a,1.5)*1.05,b);}
else if(mobil){float id=floor(vU.x/20.);vec2 c=vec2(vU.x-id*20.-10.,vU.y);int k=int(id+.5);if(vK<.32&&(k==1||k==8||k==12))a=mix(vec3(.075),vec3(.42),smoothstep(.60,.50,length(c)));kc=vK>.32?.6:0.;}
if(!buka&&!mobil&&!barang){vec3 G=texture2D(kotorT,(abs(n.y)>.6?vP.xz:vec2(vP.x+vP.z,vP.y*.6))*.12).rgb-.5;a*=1.+(beton||vK>.07&&vK<.1?.95:.55)*G.r+.2*G.g*(1.-abs(n.y));if(beton||vK>.07&&vK<.1)a*=.90;}          // satu ambil: bercak dan alur air
#ifdef CAHAYA
float t=caTeduh(vP,n),l=caBuka(vP+n*.6);vec3 L0=silo?FOTO_TEMBOK:vK>.94?FOTO_TEDUH:tembok||buka?mix(FOTO_TEMBOK,FOTO_TANAH,.45):mix(beton?mix(FOTO_TEDUH*1.15,FOTO_TEMBOK*1.12,clamp(dot(n,CA_MATAHARI)*t*2.5,0.,1.)):FOTO_TEMBOK,FOTO_TANAH,smoothstep(.2,.8,abs(n.y)));a=caFoto(a,L0*(1.-.5*smoothstep(.25,.9,-n.y)),n,t,l);
#else
float l=1.;a*=(.66+.46*clamp(dot(n,sunDir)*.85+.2,0.,1.)+.05*n.y);
#endif
if(kc>0.){float q=1.-max(dot(n,v),0.);q*=q;a=mix(a,kabut*vec3(.72,.78,.80)*(.35+.65*l),kc*min(.09+.8*q*q,.85));}
gl_FragColor=vec4(udara(min(a,vec3(1.15)),vP),1.);}
#else
vec3 lapuk(vec3 a,float br,float bc,float h){float lm=dot(a,vec3(.3,.55,.15));return mix(a,lm*vec3(.83,.98,1.10)+vec3(.050,.052,.050),br*clamp(.50+.4*bc+.10*(h-.5),.34,.64));} // cat biru sedikit pudar kena matahari, tidak rata
void main(){if(vK>1.){gl_FragColor=vec4(udara(vC,vP),1.);return;}
vec3 n=normalize(vN),n0,v=eye-vP;float jr=length(v),p0=jr*titik*2.;v/=jr;
bool seng=vK>.75,genteng=vK>.55&&!seng,buka=vK>.4&&vK<.46,lantai=vK>.07&&vK<.1,tol=vK>.05&&vK<.07,beton=vK>.03&&vK<.05,tembok=vK>.009&&vK<.03,silo=vK>.1&&vK<.14,kain=vK>.14&&vK<.16,plastik=vK>.16&&vK<.178,terpal=vK>.178&&vK<.183,daun=vK>.183&&vK<.2,barang=vK>.14&&vK<.2,mobil=vK>.2&&vK<.4,dekat=p0<DK;
if(vB<0.){if(tembok||buka||beton){gl_FragColor=vec4(kabut*.12,1.);return;}n=-n;} // sisi dalam tembok pejal: selalu tertutup sisi luarnya, jadi tidak perlu diarsir
n0=n;
vec3 T=abs(n.y)>.995?vec3(1.,0.,0.):normalize(vec3(n.z,0.,-n.x)),B=cross(T,n);
vec2 M=vM;if(lantai)M=vP.xz;if(genteng)M=vec2(dot(vP,T),dot(vP,B));bool bawah=vB<0.&&(genteng||seng);vec2 f=fwidth(M),fu=fwidth(vU)*2048.;float px=max(f.x,f.y),kilap=0.,tajam=30.,cermin=0.,F0=.04,kasar=.5,terang=1.,h0=0.;int mT=0;
bool polosP=abs(vU.x*2048.-532.)<=12.&&abs(vU.y*2048.-1292.)<=12.;vec3 a=vec3(1.);if(!buka&&!polosP&&!barang&&vU.x<2.){float bias=0.;if(dekat&&(genteng||seng||beton||lantai))bias=max(0.,(lantai?2.2:genteng?4.6:3.4)-max(0.,log2(max(max(fu.x,fu.y),.01))))*smoothstep(.16,.04,px);a=texture2D(atlasT,vU,bias).rgb;}a*=vC;
if(tembok){float w0=(vK-.01)/.004;h0=floor(fract(w0)*40.)/40.;mT=int(w0);}
vec2 s1=genteng?vec2(.11,.09):lantai?vec2(.043):tol?vec2(.021,.055):beton?vec2(.061,.17):tembok?vec2(.13,.155):mobil?vec2(.31,.23):silo?vec2(.12,.03):seng?vec2(.13,.05):vec2(.11);
vec2 gt=vec2(0.);float gx=0.,gy=0.;vec4 G=vec4(.5,.5,.5,0.),D=G;
if(genteng&&dekat){gt=M/vec2(.21,.27);gx=smoothstep(.10,.03,f.x);gy=smoothstep(.125,.045,f.y);gt.y+=(.10*(.5+.5*cos(gt.x*6.2832))+.05*sin(floor(gt.x)*2.4)+.10*sin(M.x*.83+h0)+.06*sin(M.x*2.1+M.y*.4))*gx;vec2 s=vec2(.19,.052);G=textureGrad(kotorT,mix(M,(floor(gt)+.5)*vec2(.21,.27),gx*gy)*s,dFdx(M)*s,dFdy(M)*s);}
else if(p0<.36)G=mix(texture2D(kotorT,M*s1+h0*vec2(4.81,14.1)),G,smoothstep(.26,.36,p0));
if(p0<(vK<.005||mobil?.02:.075)&&!buka){vec2 mD=M*(lantai?vec2(.13,.13):tol?vec2(.19,.23):vec2(.71,.83))+.37;D=mix(texture2D(kotorT,mD),D,smoothstep(.055,.075,p0));}
float bc=G.r-.5,al=G.g-.5,bt=D.b-.5;
if(bawah){ // sisi bawah atap: usuk kayu tiap 50 cm, reng tiap 27 cm, sela gelap. Jauh lebih murah daripada menghitung gentengnya
 float k1=dekat?garis(abs(fract(M.x/.5)-.5)*.5,.032,px):.12,k2=dekat?garis(abs(fract(M.y/.27)-.5)*.27,.014,px):.1;vec3 ky=vec3(.62,.52,.41)*(1.+.5*bc+.3*al);a=genteng?mix(mix(vec3(.36,.25,.20),ky*.75,k2),ky,k1):a*(.80-.25*k1);}
else if(seng){ // lembar 0,82 x 2,4 m bergelombang: umur berbeda, sebagian baru diganti, karat mulai dari sambungan dan paku lalu mengalir turun. M.y negatif = dinding, diukur dari kakinya
 {float bi=smoothstep(.025,.10,a.b-a.r);a=mix(a,mix(vec3(dot(a,vec3(.3,.6,.1))),a,1.7)*1.10,bi);} // cat biru pabrik diukur dari rekaman: lebih jenuh dari fotonya
 float dd=1.-abs(n.y),kk=M.y<0.?-M.y:9.;vec2 g=vec2(M.x/.82,M.y/2.4);float h=acak(floor(g)+3.),um=.5+.5*sin(vC.r*171.+vC.g*93.),k=fract(g.y),tp=smoothstep(.5,.12,px),br=smoothstep(.03,.20,a.b-a.r)*smoothstep(.0,.1,a.b-a.g+.06);
 a=lapuk(a,br,bc,h);float lm=dot(a,vec3(.3,.55,.15));a*=1.+(.10*(h-.5)*(1.-.35*dd)*(1.-.5*br)+(h>.96?.05*(1.-dd):0.))*tp+.13*bc+.08*al*dd+.06*bt;
 float kr=smoothstep(.30,.56,al*.75+bc*.8+.17*exp(-k*5.)*tp+(h<.09?.20:h<.22?.06:-.02)*tp-.05*dd+.17*(um-.62)*(1.-dd)+.10*exp(-kk*1.6))*(1.-.5*k*tp);
 if(dekat){float cb=M.x/.322,ib=floor(cb),bl=(fract(cb)-.5)*.322,hb=acak(vec2(ib,floor(M.y/1.2)+40.)),kb=fract(M.y/1.2),ds=smoothstep(.10,.03,px); // baut tiap 32 cm di gording 1,2 m: sebagian menetes karat dan kotoran
  float tt=smoothstep(.018+.022*kb+px,.0,abs(bl+.012*(G.b-.5)))*exp(-kb*(2.+5.*hb))*step(.45,hb)*ds;a=mix(a,mix(vec3(.36,.24,.17),vec3(.20,.19,.17),step(.75,hb))*(.5+lm),tt*.24);
  a*=1.-.10*tp*(1.-.5*dd)*(1.-smoothstep(.0,.03+px*.2,k))*smoothstep(.45,.1,px)*smoothstep(.13,.09,p0);a*=1.-.25*garis(abs(fract(g.x)-.5)*.82,.008,px)*tp;
  float gl=smoothstep(.09,.025,px),q=M.x*39.;n=normalize(n+T*cos(q)*.42*gl);a*=1.+.07*sin(q)*gl;if(px<.02)a*=1.-.45*smoothstep(.013,.007,length(vec2(bl,(kb-.02)*1.2)))*smoothstep(.02,.008,px);}
 a=mix(a,vec3(.40,.29,.22)*(.45+lm),kr*.32);
 float db=smoothstep(1.5,.05,kk+bc*2.2+al*1.2);a=mix(a,vec3(.60,.56,.50)*(.42+.65*lm),db*.26); // debu dan cipratan tanah di kaki dinding
 kilap=.40*(1.-.6*kr)*(1.-.5*db)*(.8+al)*(1.-.35*br);tajam=20.;cermin=.55*(1.-.6*kr)*(1.-.5*db)*(1.+al)*(1.-.45*br);F0=.10;kasar=.7;}
else if(genteng){ // genteng cekung cembung .21 x .27 m: normal, bayangan tumpang, dan ujung terang dari rumus. Dari jauh tinggal beda warna per petak
 if(vK<.58){if(dekat){float q=.5+.5*cos(M.x/.21*6.2832),y=vM.y;a*=mix(1.,mix(.35,1.25,smoothstep(.035+.055*q+px,.035+.055*q-px,y)),smoothstep(.09,.03,px));}}
 else{float byg=0.,dy=gy;if(dekat){vec2 g=gt;float dx=gx,pr=.5+.5*cos(g.x*6.2832);vec2 i=floor(g);float b=fract(g.y),h=acak(i),h2=fract(h*57.3+.31),dk=min(smoothstep(.125,.045,f.x),dy),hr=acak(vec2(i.y,3.)),e=f.y/.27;
  float sl0=step(.986,fract(h*91.7))*dk,cl=sl0*smoothstep(.24,.24-e,b);b=mix(b,max(b-.24,0.)/.76,sl0);float // keping melorot: celah gelap di atasnya
  lip=smoothstep(.86-e,.93,b);byg=smoothstep(.20+e,.03,b);
  if(vB>0.){float sl=sin(g.x*6.2832)+.35*sin(g.x*12.566);n=normalize(n+T*(sl*.95*dx+(h-.5)*.34*dy)+B*(.08+.8*lip+(h2-.5)*.30)*dy);}
  a*=1.+dk*(.24*(h-.5)+.30*(pr-.55)*dx)+.10*(hr-.5)*dy-dy*(.55*byg*(.5+.5*pr)-.12*lip);a=mix(a,a*vec3(1.12,.92,.80),dk*step(.86,h2)*.6);a=mix(a,vec3(.66,.36,.25)*(.6+.6*dot(a,vec3(.33))),dk*step(.965,h2)*.75);a=mix(a,a*vec3(.56,.55,.57),dk*step(h2,.05)*.4);a*=1.-.58*cl;}
 float um=.5+.5*sin(vC.r*171.+vC.g*93.);a*=mix(vec3(1.04,1.,.97),vec3(.92,.92,.93),um*um)*(1.+.26*bc+.20*al);float q=acak(floor(dekat?floor(gt)/vec2(8.,5.)+.02:M/vec2(1.68,1.35))+9.);a*=1.+smoothstep(.40,.22,p0)*(q>.94?.13:q<.07?-.17:.10*(q-.5));if(!polosP&&vM.y>0.){float s=smoothstep(.02,.30,al+.4*bc);a*=1.-.09*s*smoothstep(.2,2.5,vM.y);a=mix(a,vec3(.60,.56,.50)*(.7+.4*bt),smoothstep(.75,.05,vM.y+al*1.6)*.20);} // tambalan genteng, aliran hitam menurun, luntur semen bubungan
 float td=.5-.5*dot(normalize(n0.xz+.0001),normalize(sunDir.xz)),lu=smoothstep(.05,.34,.10*(um-.45)+bc*.85+al*.4+bt*.35+(td-.5)*.2+(polosP?0.:.09*smoothstep(1.,5.,vM.y)-.04));a=mix(a,vec3(.25,.26,.19)*(.55+dot(a,vec3(.9))),lu*(.17+.15*byg*dy));if(vK>.61&&vK<.625){float d=-vM.y,m=smoothstep(.95,.30,d+(.5-acak(floor(vec2(M.x/.23,M.y/.09))))*.34*smoothstep(.09,.03,px)-1.3*bc-.32*sin(M.x*1.3)-.18*sin(M.x*3.1+1.));vec2 c=floor(M/vec2(.055,.04));vec3 w=mix(vec3(.34,.24,.14),vec3(.62,.47,.28),mix(.4,acak(c),smoothstep(.05,.018,px)));a=mix(a,w*(1.+.4*bt),m*.45);a*=1.-.35*smoothstep(.12,.0,d)*(1.-m*.5);} // lembah: daun kering dan tanah menumpuk
 float lg=dot(a,vec3(.33));a=mix(a,vec3(1.16,.96,.85)*lg*1.08+.015,.36);}
 kilap=.05;tajam=12.;}
else if(tembok){float h=h0,y=max(M.y,0.),nb=bc*1.05,ya=M.y<0.?-M.y*1.5:y;int m=mT;float v1=clamp((vU.y*2048.-1280.7)/22.6,0.,1.),kaki=!polosP||M.y<=0.||v1<.05?9.:M.y*(1.-v1)/max(v1,.02);   // v1 = 0 di atas, 1 di kaki dinding
 if(m==1){ // bata merah, siar semen, sebagian pernah diplester
  if(dekat){vec2 g=vec2(M.x/.22,M.y/.075);g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),c=fract(g);float dk=smoothstep(.05,.012,px),hb=acak(i),s=max(garis(min(c.x,1.-c.x)*.22,.006,px),garis(min(c.y,1.-c.y)*.075,.006,px));a*=1.+dk*.5*(hb-.5);a=mix(a,vec3(.60,.57,.52),s*mix(.75,.35,1.-dk));n=normalize(n+B*(smoothstep(.75,1.,c.y)-smoothstep(.25,0.,c.y))*.35*dk);}
  float pl=smoothstep(.10,.13,nb+.10*bt+(h-.7)*.3);a=mix(a,vec3(.63,.61,.56)*(1.+.2*bt),pl);}
 else if(m==2){ // papan tegak
  if(dekat){float g=M.x/.17,i=floor(g),c=fract(g),hb=acak(vec2(i,h*50.)),dk=smoothstep(.09,.02,px);a*=1.+.38*(hb-.5)*smoothstep(.13,.06,px);if(dk>0.)a*=1.+.5*(texture2D(kotorT,vec2(M.x*1.9,M.y*.06+hb*7.)).g-.5)*dk;a*=1.-.75*garis(min(c,1.-c)*.17,.006,px);}a=mix(a,a*vec3(.62,.60,.58),smoothstep(-.1,.3,al+nb)*.3);}
 else if(m==4){ // gedek: anyaman bambu 7 cm
  if(dekat){vec2 g=M/.07;float s=mod(floor(g.x*.5)+floor(g.y*.5),2.),c=s>.5?fract(g.x):fract(g.y),dk=smoothstep(.05,.012,px);a*=1.+dk*(.22*(s-.5)+.30*(.5-abs(c-.5))-.08);a*=1.-.6*garis(abs(fract(M.x/1.2)-.5)*1.2,.02,px);}a*=1.+.3*bc;}
 else{ // cat atau semen: alur air dari atas, cat terkelupas sampai plester dan bata, bercak lembap naik dari kaki
  if(m==3){a*=1.+.24*nb+.18*bt;a=mix(a,a*vec3(.88,.885,.88),smoothstep(.02,.35,al+nb));}else a*=vec3(1.)+vec3(.075,.08,.09)*nb+.05*bt+.04*al;
  float w=smoothstep(.0,.35,al+.10+.2*(h-.5)-.05*step(M.y,0.))*exp(-ya*.9);a*=vec3(1.)-vec3(.12,.128,.14)*w;
  if(m==0&&h>.92&&M.y<0.){ // pilar jembatan: alur hitam dan karat yang mengalir dari dudukan rangka, lebar dan panjangnya acak, tepinya lembut, dengan sambungan cor samar tiap 1,8 m
   float d=-M.y,x=M.x+.03*sin(d*1.1+M.x*4.)+.05*bc,r1=1.-smoothstep(.10,.30,px),r2=1.-smoothstep(.03,.10,px),q1=mix(.5,alur(x*2.7),r1),q2=mix(.5,alur(x*9.+31.),r2),q3=mix(.5,alur(x*29.+77.),smoothstep(.035,.010,px)),pj=alur(x*1.6+140.);
   float s=smoothstep(.40,.95,q1*.62+q2*.42+.10*(q3-.5)+.30*al)*exp(-d/(.7+6.5*pj*pj)),kr=smoothstep(.50,.85,alur(x*1.3+211.)*.7+q2*.35)*exp(-d/(.5+2.5*pj));
   a*=1.-.08*exp(-d*.7)-.04*(q3-.5);a=mix(a,a*vec3(.95,.84,.72),kr*.40);a=mix(a,a*vec3(.55,.56,.55),s*.36);a*=1.-.12*garis(abs(fract(d/1.8+.5)-.5)*1.8,.010,px);}
  else if(m==0){float kl=smoothstep(.0,.035,nb+.30*bt-.46+.22*h),k2=smoothstep(.0,.06,nb+.22*bt-.58+.24*h);a*=1.-.10*(smoothstep(-.05,.0,nb+.30*bt-.44+.22*h)-kl);a=mix(a,mix(vec3(.66,.64,.60),a,.45)*(1.+.3*bt),kl*.6);a=mix(a,vec3(.55,.37,.29)*(1.+.5*bt),k2*.7);}
  a*=1.-.20*D.a*smoothstep(-.10,.25,nb)*smoothstep(.03,.01,px);}
 if(m!=2&&m!=4&&fract(h*7.3)>.35){float tp=.42+.36*fract(h*3.7),e=smoothstep(tp+px,tp-px,kaki);vec3 wp=m==1||fract(h*5.1)>.6?vec3(.50,.485,.45):a*vec3(.60,.585,.57);a=mix(a,wp*(1.+.25*nb+.2*bt),e*.85);if(dekat)a*=1.-.35*garis(abs(kaki-tp),.012,px);} // plin: cat gelap atau semen di kaki dinding
 float ci=smoothstep(.95,.18,kaki+nb*1.3+al*.7);a=mix(a,vec3(.47,.39,.29)*(.55+.55*dot(a,vec3(.33))),ci*.22);a=mix(a,a*vec3(.74,.80,.68),smoothstep(.75,.2,kaki+al*1.4)*smoothstep(.0,.2,nb+.06)*.22); // cipratan tanah lalu lumut
 if(polosP&&kaki<1.2){float b=fract((vU.x*2048.-520.7)/22.6*16.)-.5,s=smoothstep(.27,.20,abs(b))*smoothstep(1.02,.86,kaki)*smoothstep(-.3,.7,kaki)*(.35+.65*smoothstep(-.12,.22,al+.15*cos(b*13.)));a=mix(a,a*vec3(.62,.61,.59),s*.24);} // air kotor dari ambang jendela
 a*=1.-.30*exp(-ya*3.2);kilap=.02;}
else if(buka&&!dekat){ // jauh: rata-rata kaca, kusen, dan daun pintu
 int m=int((vK-.4)*100.+.5);a*=m==1?vec3(.38,.38,.38):m==2?vec3(.58):m==3?vec3(.74):m==4?vec3(.46):vec3(.80);}
else if(buka){ // jendela dan pintu: kusen, lubang sedalam 12 cm, bayangan ambang dihitung ke arah matahari
 int m=int((vK-.4)*100.+.5);float K=m==4?.0:.065,dl=m==4||m==5?.07:.12;vec2 S=vU,p=M,ip=S-2.*K;vec3 kus=a;vec2 e=min(p,S-p);float te=min(e.x,m==3||m==5?p.y:e.y),dlm=smoothstep(K-px*.5,K+px*.5,te);
 float vz=max(dot(v,n),.12);vec2 q=p-K+vec2(-dot(v,T),v.y)/vz*dl,o=min(q,ip-q);float kc=dlm*smoothstep(-px,px,min(o.x,o.y));
 float sz=dot(sunDir,n);vec2 qs=q+vec2(dot(sunDir,T),-sunDir.y)/max(sz,.05)*dl,os=min(qs,ip-qs);float kena=smoothstep(-.02-px,.02+px,min(os.x,m==3||m==5?qs.y:os.y));
 float hb=acak(floor(vP.xz*3.)+floor(vP.y));vec3 c;float rf=0.;
 if(m==1){float nd=max(1.,floor(ip.x/.55+.5)),lx=fract(q.x/ip.x*nd),x=min(lx,1.-lx)*ip.x/nd,yy=min(abs(q.y-ip.y*.27),min(q.y,ip.y-q.y)),r=max(garis(x,.028,px),garis(yy,.022,px));
  float h2=fract(hb*37.7),tr=hb>.22?smoothstep(.0,.03,abs(q.x/ip.x-.5)*2.-.30-.45*h2+.10*q.y/ip.y):0.,vt=step(.70,hb)*smoothstep(.0,.02,q.y-ip.y*.30);vec3 gor=mix(vec3(.70,.66,.58),h2>.5?vec3(.56,.38,.30):vec3(.42,.50,.50),step(.45,fract(hb*11.3)))*(.70+.24*sin(q.x*46.+2.*sin(q.y*2.))*smoothstep(.06,.02,px));
  c=mix(vec3(.040,.042,.045),vec3(.125,.108,.085),smoothstep(.25,1.,q.y/ip.y))*(1.+.8*bc);c=mix(c,vec3(.46,.45,.42)*(.8+.2*sin(q.x*90.)*smoothstep(.03,.01,px)),vt*.42);c=mix(c,gor*.52,tr);c*=1.-.35*smoothstep(.07,.03,min(x,yy));c=mix(c,kus*(q.y>ip.y*.27&&q.y<ip.y*.27+.03?1.12:.92),r);rf=1.-r;
  vec2 pn=vec2(floor(lx+q.x/ip.x*nd),step(ip.y*.27,q.y));float g1=acak(pn+hb*60.),g2=fract(g1*31.7);n=normalize(n+T*(g1-.5)*.12+vec3(0.,1.,0.)*((g2-.5)*.20+.03*sin(q.x*7.+g1*9.)));} // tirai, tirai tipis, lantai yang samar, dan tiap lembar kaca duduk sedikit miring
 else if(m==2){float s=fract(q.y/.055),nd=max(1.,floor(ip.x/.5+.5)),lx=fract(q.x/ip.x*nd),x=min(lx,1.-lx)*ip.x/nd,r=max(garis(x,.05,px),garis(min(q.y,ip.y-q.y),.05,px));c=kus*mix(.72,mix(.35,1.05,smoothstep(.1,.6,s)),smoothstep(.03,.008,px));c=mix(c,kus*.95,r);c*=1.-.6*garis(x,.006,px);}
 else if(m==3){float nd=ip.x>1.2?2.:1.,lx=fract(q.x/ip.x*nd)*ip.x/nd,w=ip.x/nd;vec2 pn=vec2(min(lx,w-lx),abs(fract(q.y/ip.y*3.)-.5)*ip.y/3.);float r=smoothstep(.09,.10+px,pn.x)*smoothstep(ip.y/6.-.05,ip.y/6.-.06-px,pn.y);c=kus*(.80+.10*r)*(1.+.3*al);c*=1.-.35*(smoothstep(.07,.09,pn.x)-smoothstep(.10,.12,pn.x))*smoothstep(.02,.006,px);c*=1.-.7*garis(min(lx,w-lx),.005,px);c=mix(c,vec3(.75,.68,.45),smoothstep(.03+px,.03,length(vec2(lx-w+.07,q.y-ip.y*.52))));}
 else if(m==4){vec2 g=abs(fract(p/vec2(.16,.15))-.5);float r=smoothstep(.30-px*4.,.30+px*4.,max(g.x,g.y));c=mix(vec3(.06,.06,.06),kus,mix(.55,r,smoothstep(.09,.03,px)));kc=1.;}
 else{float s=fract(q.y/.09);c=kus*mix(.92,.70+.4*sin(s*3.1416),smoothstep(.05,.015,px))*(1.+.25*al);c=mix(c,vec3(.33,.22,.17),smoothstep(.12,.4,al+bc)*.3);kilap=.2;}
 float dal=1.-.45*exp(-max(min(o.x,o.y),0.)*14.);a=mix(mix(kus*(1.+.2*bt),kus*vec3(.62,.61,.60),dlm),c*dal,kc);a*=1.-.35*garis(abs(te-K),.006,px);if(m!=4&&m!=5){float kf=(1.-dlm)*smoothstep(.04,.012,px);a*=1.+kf*(.16*smoothstep(.45,.0,te/K)-.22*smoothstep(.62,1.,te/K)-.16*step(p.y,K)+.10*step(S.y-p.y,K));} // kusen berpingul: tepi luar kena cahaya, tepi dalam berbayang
 terang=mix(1.,sz>0.?kena:0.,kc);
 if(rf*kc>.0){cermin=rf*kc*1.5;F0=.20;kasar=.02;kilap=.8*rf*kc;tajam=400.;}}
else if(beton){ // cetakan 2,4 x 1,2 m: tiap tuangan beda nada, lubang pengikat, air hujan membawa lumut hitam dan kapur turun dari tepi atas
 vec2 g=M/vec2(2.4,1.2);float h=acak(floor(g)+5.),h2=acak(vec2(floor(M.y/3.6),floor(M.x/2.4)*.13)),y=max(M.y,0.);a=mix(a,vec3(dot(a,vec3(.33))*.75+.13)*vec3(1.03,1.,.95),.55);a=min(a,vec3(.70,.69,.66));a*=1.+.10*(h-.5)*smoothstep(.45,.2,p0)+.10*(h2-.5);
 if(p0<.2){vec2 c=min(fract(g),1.-fract(g))*vec2(2.4,1.2);a*=1.-.34*max(garis(c.x,.014,px),garis(c.y,.010,px))*smoothstep(.2,.13,p0);}
 if(px<.03){vec2 l=abs(fract(M/vec2(.6,.6))-.5)*.6;a*=1.-.45*smoothstep(.022,.014,length(l))*smoothstep(.03,.012,px);}
 float w=smoothstep(-.02,.30,al*.95+bc*.6)*exp(-y*.36);a*=1.+.24*bc+.14*al+.12*bt;a=mix(a,a*vec3(.62,.63,.61),w*.42);a=mix(a,vec3(.72,.70,.65),smoothstep(.22,.42,al-bc*.5)*exp(-y*.22)*.30);a=mix(a,a*vec3(.86,.82,.75),smoothstep(3.2,7.,y+bc*4.)*.28);a*=1.-.35*D.a*smoothstep(.07,.02,px)*smoothstep(-.18,.10,bc);}
else if(tol){float u=M.y-16.;a=aspal(a,vec2(M.x,u-1.9),3.75,G,D,px);kilap=.10+.16*smoothstep(.45,.15,abs(abs(fract((u-1.9)/3.75)-.5)-.24)*3.75);tajam=9.;}
else if(lantai){ // semen: tiap cor 3 m beda nada, bekas sapuan, retak halus, rumput hanya di sebagian retakan, bercak air dan oli, debu tanah terkumpul di cekungan
 float h=acak(floor(M/3.)+31.),s=0.;if(dekat){vec2 c=abs(fract(M/3.+.5)-.5)*3.;s=max(garis(c.x,.009,px),garis(c.y,.009,px));}float hl=0.;if(px<.03)hl=(texture2D(kotorT,M*.83+.21).r-.5)*smoothstep(.03,.012,px);a*=(.88+.10*(h-.5)+.14*bc+.08*al+.18*bt+.08*(D.g-.5)+.14*hl)*vec3(1.,.99,.965);a*=1.-.28*s;
 float r=D.a*smoothstep(-.12,.1,bc);a=mix(a,a*.6,r*.35*smoothstep(.2,.05,px));a=mix(a,vec3(.30,.34,.19)*(.8+bt),smoothstep(.45,.9,max(D.a,s)+al*.4)*smoothstep(.0,.16,bc)*.38);
 a=mix(a,vec3(.54,.48,.38)*(1.+.4*bt),smoothstep(.02,.34,(D.r-.5)*.7-bc*.4+al*.25+hl*.3)*.14);a=mix(a,a*vec3(.74,.73,.71),smoothstep(.10,.30,bc*.8+(D.r-.5)*.55+hl*.35)*.20);}
else if(silo){ // debu semen abu di bawah tutup, karat tipis turun dari cincin las tiap 1,65 m
 float k=fract(M.y/1.65),w=smoothstep(.08,.36,al+bc*.4);float bs=floor(M.y/1.65),sj=abs(fract(M.x/2.33+bs*.41)-.5)*2.33;a=mix(a,vec3(1.18,1.18,1.155),.85);a*=1.+.10*bc-.12*exp(-M.y*.45)*(1.+al*2.);a*=1.-.45*smoothstep(.035+px*.5,.0,min(k,1.-k)*1.65)*min(1.,.09/max(px,.01));a*=1.-.22*smoothstep(.02+px*.5,.0,sj)*min(1.,.05/max(px,.01));a=mix(a,a*vec3(.84,.76,.68),w*(1.-k)*.26);a*=1.-.07*smoothstep(.0,.35,al)*exp(-k*2.);
 kilap=.32;tajam=40.;cermin=.7;F0=.06;kasar=.4;n=normalize(n+vec3(0.,1.,0.)*(smoothstep(.12,.0,k)-smoothstep(.88,1.,k))*.12);}
else if(kain){ // cucian: lipatan tegak yang makin dalam ke bawah, motif menurut kode, tepi bawah berjahit
 int m=int((vK-.15)*1000.+.5);float hs=vU.x*6.2832,gf=smoothstep(.055,.012,px),A=.30+.75*min(M.y,.9),q1=M.x*37.+hs+bc*11.+M.y*(hs-3.)*.8,q2=M.x*68.-hs*3.+bc*17.,lp=.62*sin(q1)+.38*sin(q2);float lm=dot(a,vec3(.3,.55,.15));vec3 pc=mix(vec3(.74,.72,.66),a*.55,step(.5,lm));
 if(m==1){float s=abs(fract(M.y/.062+hs)-.5);a=mix(a,pc,mix(.36,smoothstep(.30-px*8.,.30+px*8.,s),smoothstep(.04,.012,px))*.62);}
 else if(m==2){vec2 g=abs(fract(M/vec2(.115,.125)+hs)-.5),k=smoothstep(.24-px*4.,.24+px*4.,g),l=smoothstep(.045,.02,abs(g-.12));float f=smoothstep(.06,.015,px);a*=mix(.74,(.58+.42*k.x)*(.62+.38*k.y),f);a=mix(a,pc,max(l.x,l.y)*.35*f);}
 else if(m==3){vec2 g=M/.105;g.x+=.5*mod(floor(g.y),2.);vec2 c=fract(g)-.5;float r=length(c),an=atan(c.y,c.x),f=smoothstep(.035,.010,px),b=smoothstep(.05,.0,abs(r-.30-.09*cos(an*4.)))+smoothstep(.10,.06,r);a=mix(a*vec3(.80,.70,.60),vec3(.70,.60,.44),mix(.30,min(b,1.),f)*.55);}
 else if(m==4){float s=smoothstep(.02,.012,abs(abs(vU.y-.86)-.035));a=mix(a,pc,s*.55*smoothstep(.05,.02,px));a*=1.+.16*bt;}
 a=mix(a,vec3(dot(a,vec3(.33)))+.03,.10+.10*smoothstep(-.1,.2,bc));a*=1.+.10*bc+(.21*lp-.05)*A*gf;a*=1.-.14*smoothstep(.955,.965,vU.y)*smoothstep(.985,.975,vU.y)*smoothstep(.012,.005,px);
 n=normalize(n+T*(.62*cos(q1)+.50*cos(q2))*.78*A*gf);}
else if(plastik){bool doff=vK>.1725;float y=M.y,lm=dot(a,vec3(.3,.55,.15)),db=clamp(smoothstep(.34,.0,y+bc*.5)*.42+smoothstep(.55,.95,n0.y)*(.16+.7*max(bc,0.)),0.,.6); // plastik lama: warna memutih kena matahari, debu di kaki dan bidang atas, aliran kotor
 a=mix(a,vec3(lm)*.8+.14,.08+.12*clamp(bc+.3,0.,1.));a*=1.+.12*bc+.08*al+.10*bt;a*=1.-.10*smoothstep(.10,.34,al+bc*.4);float ks=floor(vU.x/10.);vec2 c=vec2(vU.x-ks*10.-5.,vU.y);float e=max(fwidth(vU.x),fwidth(vU.y)),rr=length(c);
 if(ks>.5&&ks<1.5){a*=1.-.45*garis(abs(rr-.87),.028,e)+.12*smoothstep(.88,.93,rr);float tb=length(c-vec2(.42,.22));a*=1.-.5*garis(abs(tb-.15),.022,e)+.10*smoothstep(.15,.12,tb);a*=1.-.10*smoothstep(.55,.0,rr);} // tutup: alur keliling, bibir, sumbat
 else if(ks>1.5&&ks<3.5){ // mulut ember dan pot: garis pandang dilanjutkan ke dalam tabung sampai dinding atau dasarnya
  float lr=ks<2.5?.90:.84;vec3 w0=a;a*=1.10;vec2 du=dFdx(c),dp=dFdx(vP.xz);float dd=dot(dp,dp);if(dd<1e-9){du=dFdy(c);dp=dFdy(vP.xz);dd=max(dot(dp,dp),1e-10);}
  vec2 k=vec2(dot(du,dp),du.y*dp.x-du.x*dp.y)/dd,w=v.xz/max(v.y,.12),z=vec2(k.x*w.x-k.y*w.y,k.x*w.y+k.y*w.x);float A=max(dot(z,z),1e-4),b1=dot(c,z),t=(b1+sqrt(max(b1*b1-A*(min(rr*rr,lr*lr)-lr*lr),0.)))/A,dm=ks<2.5?.24:.035;
  vec3 dl=w0*(.16+.55*exp(-min(t,dm)*(ks<2.5?9.:16.))),ds=ks<2.5?w0*.17:vec3(.21,.155,.11)*(1.+1.2*bt+.8*(D.r-.5));float mk=smoothstep(lr+e,lr-e,rr);a=mix(a,mix(dl,ds,smoothstep(dm-.004,dm+.004,t)),mk);db*=1.-mk;doff=doff||mk>.5;}
 else if(ks>3.5&&ks<4.5){float y=c.y,p=smoothstep(.02,.006,px);a*=1.+p*(.13*smoothstep(.040,.034,y)-.40*smoothstep(.036,.042,y)*smoothstep(.075,.045,y)-.25*garis(abs(y-.004),.003,px));n=normalize(n+vec3(0.,1.,0.)*p*(.5*smoothstep(.014,.0,y)-.4*smoothstep(.024,.036,y)*step(y,.040)));}
 else if(ks>4.5&&ks<5.5){float y=min(abs(c.y-.34),abs(c.y-.68)),s=min(abs(c.y-.352),abs(c.y-.692)),p=smoothstep(.03,.008,px);a*=1.+p*(.16*smoothstep(.026,.012,y)-.28*garis(abs(y-.03),.010,px*1.2))-p*.35*smoothstep(.955,.965,c.y)*smoothstep(.985,.975,c.y);n=normalize(n+vec3(0.,1.,0.)*p*.28*smoothstep(.03,.012,y)*(s<y?1.:-1.));} // dua gelang drum dan bibir tutup
 else if(ks>5.5&&ks<6.5){float q=c.y/.17,p=smoothstep(.06,.02,px)*smoothstep(.06,.12,c.y)*smoothstep(1.03,.98,c.y);a*=1.-p*.20*smoothstep(.30,.0,fract(q));n=normalize(n+vec3(0.,1.,0.)*p*.45*cos(q*6.2832));}
 a=mix(a,vec3(.50,.45,.37)*(.55+.6*lm),db*.5);if(!doff){kilap=.26*(1.-db);tajam=26.;cermin=.55*(1.-db);kasar=.55;}}
else if(daun){ // tanaman pot: 1 melengkung, 2 lebar bertangkai, 3 lidah mertua
 float x=abs(vU.x),y=vU.y,e=max(fwidth(vU.x),.001),p=smoothstep(.9,.25,e);vec3 h=a;a*=.50+.62*smoothstep(.0,.55,y);
 if(vK<.188){a*=1.+p*(.10*sin(vU.x*15.)*smoothstep(.5,.2,e));a=mix(a,h*1.55+.05,p*garis(x,.13,e)*.55);a=mix(a,vec3(.50,.42,.20),smoothstep(.90,1.,y+bc*.3)*.6);}
 else if(vK<.192){float bl=smoothstep(.40,.50,y),s=abs(fract((y-.16*x)*15.)-.5);a*=1.+p*bl*(.22*smoothstep(.10,.32,s)-.12);a=mix(a,h*1.7+.05,p*max(garis(x,.07,e),bl*garis(s,.07,fwidth(y)*15.)*.45)*.7);a=mix(a,h*vec3(1.2,1.1,.8),1.-bl);a*=1.+.10*vU.x*p;}
 else{float s=.5+.5*sin(y*34.+1.6*sin(vU.x*3.+y*9.)+M.x*2.);a=mix(a*vec3(.72,.80,.80),a*1.25+vec3(.05,.06,.05),smoothstep(.35,.75,s)*p+.4*(1.-p));a=mix(a,vec3(.60,.56,.26)*(.6+.5*y),smoothstep(.70,.78,x)*p*.85);}
 a*=1.+.25*bc;kilap=.16;tajam=22.;}
else if(terpal){ // gabah dijemur: tepinya melebar tidak rata, bekas garukan bergelombang, tipis di beberapa tempat sampai terpalnya terlihat
 float e=min((1.-abs(vU.x))*1.75,(1.-abs(vU.y))*2.1),ed=e-.33-.5*bc-.25*(D.r-.5)-.11*sin(M.x*1.9+M.y*.7+1.)-.09*sin(M.y*2.6-M.x*.8)-.04*sin(M.x*5.+M.y*7.),lm=dot(a,vec3(.3,.55,.15));
 float g=smoothstep(-.05-px,.11+px,ed+.10*bt),jl=M.x/1.25+.35*sin(M.y*1.1)+.8*bc,ji=floor(jl),jh=acak(vec2(ji,7.)),q=(M.y+(fract(jl)-.5)*(jh-.5)*.85+jh*.7+.035*sin(M.x*1.7+bc*4.)+.10*bc+.012*sin(M.x*6.1))/(.120+.035*fract(jh*7.7)),rk=smoothstep(-.12,.12,D.r-.5+bc*.5),gr=.5+.5*sin(q*6.2832)*smoothstep(.0,.10,min(fract(jl),1.-fract(jl))),tb=smoothstep(.0,.5,ed)*(.75+.8*bc+.3*(D.g-.5));
 a=mix(a,vec3(lm)*.8+.10,.25);a*=1.+.25*bc+.14*bt;a*=1.-.22*garis(abs(fract(M.x/.62)-.5)*.62,.012,px)-.18*garis(abs(fract(M.y/.71)-.5)*.71,.012,px);a=mix(a,vec3(.55,.49,.39),.18+.3*max(D.r-.5,0.));
 vec3 gb=vec3(.64,.545,.375)*(1.+.34*bc+.26*(D.r-.5)+.30*bt);float gk=smoothstep(.075,.02,px);gb*=1.+(gr-.55)*(.06+.13*rk)*gk;if(px<.012)gb*=1.+.42*(acak(floor(M/vec2(.011,.006)))-.5)*smoothstep(.012,.004,px);
 g*=1.-.45*smoothstep(.70,.95,1.-gr)*smoothstep(.45,.10,tb)*gk;a=mix(a,gb,g*.96);a*=1.-.25*smoothstep(.0,.05,ed+.06)*smoothstep(.10,.04,ed+.06);kilap=.12*(1.-g);tajam=18.;
 if(px<.035){float h=(.040*smoothstep(-.04,.22,ed+.10*bt)+.011*(gr-.5)*g*gk*(.4+.6*rk)+.012*(D.r-.5)*g),hx=dFdx(h),hy=dFdy(h);vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,n0),r2=cross(n0,dx);float de=dot(dx,r1);vec3 gr3=(hx*r1+hy*r2)*sign(de)/max(abs(de),1e-9);gr3*=min(1.,.75/max(length(gr3),.001));n=normalize(n0-gr3*smoothstep(.035,.012,px));}} // tebal hamparan gabah: tepi tumpukan dan alur garukan ikut miring terhadap matahari
else if(mobil){float id=floor(vU.x/20.),ks=0.;vec2 c=vec2(vU.x-id*20.-10.,vU.y);int k=int(id+.5);float ax=abs(c.x); // k = bagian yang dilukis, lihat daftar kode di atas. ks = karet, plastik kusam, celah
if(vK>.32){a*=1.+.3*bc;vec3 dl=a;
 if(k==2){float t=abs(fract((c.x+5.535)/1.505+.5)-.5)*1.505,s=abs(fract((c.x+5.535)/.7525)-.5);ks=max(smoothstep(.055+px,.045,t),smoothstep(1.60+px,1.58,c.y));dl=mix(dl,vec3(.21,.17,.14),smoothstep(2.02+px,1.98,c.y+smoothstep(.26,.40,s)*.5)*.8);dl=mix(dl,vec3(.22,.23,.23),garis(abs(c.y-2.40),.012,px)*(1.-ks)*.8);ks=max(ks,garis(min(abs(c.x-4.465),abs(c.x-5.365)),.016,px));}
 else if(k==3||k==4){vec2 q=vec2(c.x*(1.+(c.y-1.35)*.06),c.y);float d=kotakb(q-vec2(0.,2.035),vec2(.99,.625),.10);ks=smoothstep(-px,px,d);dl=mix(dl,vec3(.25,.24,.22),smoothstep(1.68,1.60,c.y+.05*cos(c.x*3.))*.7);dl*=1.-.45*smoothstep(2.46,2.50,c.y);
  if(k==3)ks=max(ks,smoothstep(.014+px*.7,.006,min(ruas(q,vec2(.12,1.43),vec2(.80,1.60)),ruas(q,vec2(-.72,1.43),vec2(-.04,1.60))))*min(1.,.02/px));}
 else if(k==5){float d=kotakb(vec2(c.x*.95,(c.y-.5)*.86),vec2(.92,.405),.08);ks=smoothstep(-px,px,d);vec2 q=vec2(c.x*.95,c.y*.86);dl=mix(dl,vec3(.24,.23,.21),smoothstep(.20,.13,c.y+.04*cos(c.x*4.))*.7);dl=mix(dl,vec3(.17,.14,.12),smoothstep(.62,.56,c.y+.25*smoothstep(.18,.30,abs(ax-.45)))*.7);ks=max(ks,smoothstep(.014+px*.7,.006,min(ruas(q,vec2(.10,.05),vec2(.68,.20)),ruas(q,vec2(-.66,.05),vec2(-.08,.20))))*min(1.,.02/px));}
 else if(k==7){dl=mix(dl,vec3(.18,.15,.13),smoothstep(.48,.42,c.y+.3*smoothstep(.20,.32,abs(c.x+.22)))*.7);ks=max(garis(abs(c.x-.36),.014,px),smoothstep(.095+px,.085,c.y));}
 a=mix(dl,vec3(.045),ks);cermin=1.0*(1.-ks);F0=.20;kasar=.03;kilap=.9*(1.-ks);tajam=260.;}
else{float kt=vK<.28?.42:1.,ds=smoothstep(.05,.015,px);vec3 hit=vec3(.055),pu=vec3(.80,.80,.77);
 if(k==1||k==8||k==12){float r=length(c),e=max(fwidth(c.x),fwidth(c.y)),an=atan(c.y,c.x),R=k==1?.62:k==8?.66:.80;vec3 b=vec3(.075,.074,.072)*(1.+.35*garis(abs(r-(R+.97)*.5),.03,e)-.5*smoothstep(R+.05,R,r)),w;
  if(k==1){w=vec3(.37,.365,.35)*(1.-.55*c.y/R*smoothstep(.28,.55,r))*(1.-.35*smoothstep(.36,.31,r)*smoothstep(.24,.30,r));w=mix(w,hit*.6,smoothstep(.065+e,.05,length(vec2(r-.46,(fract(an*1.5915)-.5)*.6283*.46))));w=mix(w,vec3(.44,.43,.41)*(1.+.8*c.y),smoothstep(.20+e,.19,r));w=mix(w,vec3(.52,.51,.48),smoothstep(.034+e,.022,length(vec2(r-.29,(fract(an*1.2732)-.5)*.7854*.29)))*min(1.,.05/e));} // pelek cekung, sepuluh lubang, delapan baut
  else{float n5=k==8?5.:6.,sp=cos(an*n5),l=k==8?.10:.35;w=mix(vec3(.50,.51,.52),hit*.7,smoothstep(l-e*4.,l-.25-e*4.,sp)*smoothstep(.24,.28,r)*smoothstep(R-.06,R-.10,r));w*=1.-.25*smoothstep(.20,.17,r)*smoothstep(.10,.13,r);}
  w=mix(w,vec3(.55,.54,.51)*(1.+.3*c.y),smoothstep(R-.06-e,R-.04,r));a=mix(b,w,smoothstep(R+e,R-e,r));ks=mix(1.,.55,step(r,R));}
 else if(k>=2&&k<=4){a=mix(a,pu,smoothstep(.085+px*.5,.085-px*.5,abs(c.y-.99))*.95); // pita putih menyambung dari sisi, lewat sudut, sampai ke muka
  if(k==2){float d=length(c-vec2(c.x>0.?3.6:-3.4,.5));a*=1.-.40*ds*max(garis(abs(fract(c.x/1.505+.18)-.5)*1.505,.007,px)*step(c.y,.90),garis(abs(c.y-.895),.006,px));a*=1.-.7*garis(max(abs(abs(c.x-4.915)-.45),.52-c.y),.013,px);a*=1.+.12*smoothstep(.72+px,.70,d);a=mix(a,hit*.6,smoothstep(.65+px,.63,d));ks=smoothstep(.66,.64,d);a=mix(a,vec3(.14),smoothstep(.46+px,.45,c.y)*(1.-ks));}
  else{vec2 q=vec2(ax,c.y);float bm=smoothstep(.60+px*.5,.60-px*.5,c.y),gl=smoothstep(px*.5,-px*.5,kotakb(vec2(c.x,c.y-.765),vec2(.46,.095),.03)),l=kotakb(q-vec2(.79,.765),vec2(.20,.088),.04),rf=length(vec2(abs(ax-.79)-.095,c.y-.765));
   a=mix(a,vec3(.15,.15,.155),bm);a*=1.-.5*garis(abs(c.y-.605),.008,px);a=mix(a,mix(vec3(.09),mix(vec3(.05),vec3(.24),smoothstep(.2,.6,fract(c.y/.038))),ds),gl);a=mix(a,hit,smoothstep(.022+px*.5,.022-px*.5,l));
   a=mix(a,k==3?mix(vec3(.42,.43,.44),vec3(.93,.93,.90),smoothstep(.082,.035,rf)):mix(vec3(.55,.06,.05),vec3(.72,.10,.07),smoothstep(.08,.03,rf)),smoothstep(px*.5,-px*.5,l));a=mix(a,vec3(.80,.42,.10),smoothstep(px*.5,-px*.5,kotakb(q-vec2(1.10,.765),vec2(.07,.06),.03)));
   if(k==3)a=mix(a,vec3(.62,.62,.58),smoothstep(.055+px*.5,.05,length(q-vec2(.72,.50)))*bm);a*=1.-.35*garis(abs(c.y-1.13),.006,px);ks=max(bm,gl);}}
 else if(k==5){vec2 q=vec2(ax,c.y);float g=smoothstep(px*.5,-px*.5,kotakb(vec2(c.x,c.y+.40),vec2(.58,.125),.03)),l=kotakb(q-vec2(.79,-.40),vec2(.155,.115),.045),rf=length(q-vec2(.79,-.40));
  a*=1.-.40*garis(abs(c.y+.17),.007,px)*step(ax,1.05);a=mix(a,mix(vec3(.10),mix(vec3(.045),vec3(.27),smoothstep(.25,.6,fract(c.y/.048))),ds)*(1.+.6*garis(abs(ax-.0),.02,px)),g);a=mix(a,hit,smoothstep(.024+px*.5,.024-px*.5,l));a=mix(a,mix(vec3(.45,.46,.46),vec3(.94,.93,.89),smoothstep(.115,.04,rf)),smoothstep(px*.5,-px*.5,l));
  a=mix(a,vec3(.80,.42,.10),smoothstep(px*.5,-px*.5,kotakb(q-vec2(1.09,-.40),vec2(.075,.07),.03)));ks=g;}
 else if(k==6){float y=c.y;a=mix(vec3(.17),vec3(.60,.60,.57),smoothstep(.17,.17+px,y));a=mix(a,hit,smoothstep(px*.5,-px*.5,kotakb(vec2(c.x,y-.33),vec2(.30,.055),.03)));a=mix(a,hit,smoothstep(.055+px,.05,length(vec2(ax-.50,y-.33))));a*=1.-.35*smoothstep(.45,.5,y)-.3*garis(abs(y-.17),.01,px);a=mix(a,vec3(.70,.70,.66),smoothstep(.06+px*.5,.055,length(vec2(ax-.82,y-.33)))*.9);ks=.6;}
 else if(k==7){float d=kotakb(c-vec2(.01,-.06),vec2(.69,.90),.10);a*=1.-.70*garis(abs(d),.011,px);a*=1.-.22*garis(abs(c.y+.30),.012,px);float hd=kotakb(c-vec2(-.50,-.13),vec2(.09,.024),.015);a=mix(a,hit,smoothstep(px*.5,-px*.5,hd));a*=1.-.35*smoothstep(-.80,-.95,c.y);}
 else if(k==9){float t=abs(fract(c.x/.737+.5)-.5)*.737;a*=1.+.14*garis(abs(t-.012),.012,px)-.30*garis(abs(t-.034),.010,px);a=mix(a,vec3(.50,.50,.48),max(smoothstep(.10+px*.5,.10-px*.5,min(c.x,5.9-c.x)),smoothstep(2.40-px*.5,2.40+px*.5,c.y)));a=mix(a,vec3(.30,.29,.28),smoothstep(.14+px*.5,.14-px*.5,c.y));a*=1.-.35*garis(min(abs(c.y-.15),abs(c.y-2.39)),.010,px);kt*=.8;}
 else if(k==10){float t=abs(fract(c.x/.93+.5)-.5)*.93,y=c.y;a*=1.+.14*(acak(vec2(floor(y/.30),floor((c.x+.46)/.93)))-.5)*smoothstep(.12,.05,px);a*=1.-.55*garis(abs(fract(y/.30)-.5)*.30,.010,px);a=mix(a*(1.-.35*smoothstep(.085,.045,t)),a*1.12,smoothstep(.042+px*.5,.042-px*.5,t));a*=1.-.40*smoothstep(.12,.0,y)-.3*garis(abs(y-.13),.012,px);a*=1.+.12*smoothstep(1.42,1.44,y);ks=.45;} // bak kayu: papan mendatar dan tiang penguat
 else if(k==11){a*=1.-.65*garis(ax,.010,px);a=mix(a,vec3(.46),garis(abs(ax-.45),.022,px));a*=1.-.3*garis(abs(ax-.48),.012,px);a=mix(a,vec3(.40),max(smoothstep(1.13-px*.5,1.13+px*.5,ax),max(smoothstep(2.42-px*.5,2.42+px*.5,c.y),smoothstep(.09+px*.5,.09-px*.5,c.y))));a=mix(a,vec3(.20),smoothstep(px*.5,-px*.5,kotakb(vec2(ax-.36,c.y-1.05),vec2(.11,.025),.01)));}
 // y = tinggi dari tanah: lumpur kering di bawah, debu di bidang atas, karat dan semen berceceran
 float y=M.y,db=smoothstep(1.15,.15,y+bc*.9)*.62,ats=smoothstep(.55,.95,n.y)*(.14+.5*max(bc,0.))*.7;vec3 tn=vec3(.62,.57,.49);a*=1.+.14*bc+.07*bt-.13*smoothstep(.0,.3,al)*(1.-abs(n.y));float ko=clamp(db+ats,0.,.7)*kt*.45;if(k==1||k==12)ko*=.6;a=mix(a,tn*(.62+.5*dot(a,vec3(.33))),ko);a=mix(a,a*vec3(.72,.52,.40),smoothstep(.24,.46,al*.35+bc*.9)*.22*(kt-.3)*1.43);kilap=.5*(1.-ko)*(1.-ks);tajam=70.;cermin=(1.15-.55*kt)*(1.-ko)*(1.-ks);kasar=.18;}}
else{a*=1.+.13*bc+.08*bt;}
${PASANGFOTO()}#ifdef CAHAYA
float t=caTeduh(vP,n0)*terang,l=caBuka(vP+n0*.6)*(buka?.55+.45*terang:1.);float bw=smoothstep(.25,.9,-n0.y);vec3 L0=silo?FOTO_TEMBOK:vK>.94?FOTO_TEDUH:tembok||buka?mix(FOTO_TEMBOK,FOTO_TANAH,.45):mix(beton?mix(FOTO_TEDUH*1.15,FOTO_TEMBOK*1.12,clamp(dot(n0,CA_MATAHARI)*t*2.5,0.,1.)):FOTO_TEMBOK,FOTO_TANAH,smoothstep(.2,.8,abs(n0.y)));a=caFoto(a,L0*(1.-.5*bw),n,t,l);   // beton di sisi teduh dibandingkan dengan cahaya teduh, jadi pantulan langit dan tanah terbaca, sisi bawah menerima pantulan tanah terang di sekitarnya
#else
float t=terang,l=1.;a*=(.66+.46*clamp(dot(n,sunDir)*.85+.2,0.,1.)+.05*n.y)*(vB<0.?.5:1.);
#endif
if(kain||daun)a+=vC*SURYA*(.34*max(-dot(n0,sunDir),0.)*t);
if(cermin>0.){vec3 r=reflect(-v,seng?normalize(n0+(n-n0)*.35):n);float nv=max(dot(n,v),0.),F=clamp((F0+(1.-F0)*pow(1.-nv,5.))*cermin,0.,.85);vec3 R;if(kasar<.05)R=lingkung(r,kasar);else{R=pantulLangit(r,kasar);R=mix(kabut*vec3(.36,.38,.30),R,smoothstep(-.12,.10,r.y));}a=mix(a,R*(.35+.65*l),F);}
if(kilap>0.){float s=pow(max(dot(n,normalize(v+sunDir)),0.),tajam)*kilap*t;a+=SURYA*s*step(0.,dot(n0,sunDir));}
gl_FragColor=vec4(udara(min(a,vec3(1.15)),vP),1.);}
#endif
`;
const GESER = 3,
  PUTARAN = 2 * Math.cos((8 * Math.PI) / 180) + 1,
  LEBIH = (9 * Math.PI) / 180;
// sumber: Geo berisi titik, atau jaring yang titiknya dipakai bersama. isi(T, P) mengisi T.data mulai T.n
function susunanJaring(scene, nama, bhn, sumber, batas, isi) {
  const eng = scene.getEngine(),
    T = {
      data: new Uint32Array(3e5),
      n: 0,
      muat(k) {
        if (T.n + k > T.data.length) {
          const b = new Uint32Array(((T.n + k) * 1.5) | 0);
          b.set(T.data);
          T.data = b;
        }
      },
    },
    mutu = (window.Mutu && Mutu.p && Mutu.p.jauh) || 1;
  const P = {
    cam: null,
    f: 0.001,
    mutu,
    x: 0,
    y: 0,
    z: 0,
    a: new Float64Array(9),
    sh: 0,
    ch: 1,
    sv: 0,
    cv: 1,
    terlihat(x, y, z, r) {
      if (!P.cam) return true;
      x -= P.x;
      y -= P.y;
      z -= P.z;
      const a = P.a,
        s = a[0] * x + a[1] * y + a[2] * z,
        t = a[3] * x + a[4] * y + a[5] * z,
        m = a[6] * x + a[7] * y + a[8] * z;
      r += GESER;
      return m > -r && Math.abs(s) * P.ch - m * P.sh < r && Math.abs(t) * P.cv - m * P.sv < r;
    },
    jarakBola(x, y, z, r) {
      return P.terlihat(x, y, z, r) ? Math.max(0, Math.hypot(x - P.x, y - P.y, z - P.z) - r * 0.4) : -1;
    },
  };
  const buat = i => {
    const g = new BABYLON.Geometry(nama + '-titik' + i, scene),
      m = new BABYLON.Mesh(nama + (i || ''), scene);
    if (sumber.getVertexBuffer)
      for (const k of ['position', 'normal', 'color', 'uv', 'uv2'])
        g.setVerticesBuffer(sumber.getVertexBuffer(k));
    else {
      const d = new BABYLON.VertexData();
      d.positions = new Float32Array(sumber.p);
      d.normals = new Float32Array(sumber.n);
      d.colors = new Float32Array(sumber.c);
      d.uvs = new Float32Array(sumber.u);
      d.uvs2 = new Float32Array(sumber.w);
      d.applyToGeometry(g);
      sumber = g;
    }
    g.setIndices(new Uint32Array(3), sumber.p ? sumber.p.length / 3 : sumber.getTotalVertices(), true);
    g.applyToMesh(m);
    m.hasVertexAlpha = false;
    m.isPickable = false;
    m.material = bhn;
    m.isVisible = false;
    m.setBoundingInfo(batas);
    return m;
  };
  const S = [0, 1].map(i => ({
    m: buat(i),
    sah: false,
    pakai: 0,
    f: 0,
    x: 0,
    y: 0,
    z: 0,
    a: new Float64Array(9),
  }));
  let jam = 0;
  eng.onContextRestoredObservable.add(() => {
    for (const q of S) q.sah = false;
  });
  const unggah = s => {
      T.n = 0;
      isi(T, P);
      if (T.n) eng.updateDynamicIndexBuffer(s.m.geometry.getIndexBuffer(), T.data.subarray(0, T.n));
      s.m.subMeshes[0].indexCount = T.n;
      s.m._isi = T.n;
      if (S.uji) s.m._ix = T.data.slice(0, T.n);
    },
    tampil = s => {
      for (const q of S) q.m.isVisible = q === s && q.m._isi > 0;
    };
  return {
    mesh: S.map(s => s.m),
    uji() {
      S.uji = 1;
    },
    semua() {
      P.cam = null;
      unggah(S[0]);
      tampil(S[0]);
    },
    pilih(t0) {
      const c = scene.activeCamera;
      if (!c) return;
      const v = c.getViewMatrix(true).m,
        a = P.a,
        p = c.globalPosition,
        tg = Math.tan(c.fov / 2),
        f = (2 * tg) / eng.getRenderHeight(),
        as = eng.getAspectRatio(c);
      for (let i = 0; i < 3; i++) {
        a[i] = v[i * 4];
        a[3 + i] = v[i * 4 + 1];
        a[6 + i] = scene.useRightHandedSystem ? -v[i * 4 + 2] : v[i * 4 + 2];
      }
      jam++;
      let s = null;
      for (const q of S) {
        if (
          !q.sah ||
          Math.abs(q.f / f - 1) > 0.08 ||
          Math.abs(q.as - as) > 0.02 ||
          (q.x - p.x) ** 2 + (q.y - p.y) ** 2 + (q.z - p.z) ** 2 > GESER * GESER
        )
          continue;
        let t = 0;
        for (let i = 0; i < 9; i++) t += a[i] * q.a[i];
        if (t > PUTARAN) {
          s = q;
          break;
        }
      }
      if (!s || (t0 !== undefined && !(Math.abs(t0 - s.t) < 0.2))) {
        // t0 = jam lalu lintas. Tiap daftar punya jamnya sendiri, karena layar HP dan kamera utama memakai daftar yang berbeda
        s ||= S[0].pakai < S[1].pakai ? S[0] : S[1];
        s.sah = true;
        s.t = t0;
        s.f = f;
        s.as = as;
        s.x = P.x = p.x;
        s.y = P.y = p.y;
        s.z = P.z = p.z;
        s.a.set(a);
        P.cam = c;
        P.f = f;
        const h = Math.min(1.5, Math.atan(tg * as) + LEBIH),
          w = Math.min(1.5, Math.atan(tg) + LEBIH);
        P.sh = Math.sin(h);
        P.ch = Math.cos(h);
        P.sv = Math.sin(w);
        P.cv = Math.cos(w);
        unggah(s);
      }
      s.pakai = jam;
      tampil(s);
    },
  };
}
const SERAGAM = ['viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah', 'titik'];
function awalUdara(m) {
  m.backFaceCulling = false;
  m.setVector3('eye', new BABYLON.Vector3(0, 0, 0));
  m.setFloat('udaraArah', 0);
  m.setFloat('titik', 0.0005);
  m.setFloat('haze', 0.00085);
  m.setFloat('fogD', 0.0001);
  m.setFloat('fogK', 0.03);
  m.setVector3('sunDir', new BABYLON.Vector3(0.5, 0.78, 0.38));
  m.setColor3('kabut', new BABYLON.Color3(0.78, 0.81, 0.84));
  return m;
}
function bahan(scene, atlas, { bergerak = false } = {}) {
  const S = BABYLON.Effect.ShadersStore,
    n = bergerak ? 'kendaraan' : 'bangunan';
  S.bangunanVertexShader = VS;
  S.kendaraanVertexShader = VK;
  S.bangunanFragmentShader = S.kendaraanFragmentShader = FS();
  const m = new BABYLON.ShaderMaterial(n, scene, n, {
    attributes: ['position', 'normal', 'color', 'uv', 'uv2'],
    uniforms: SERAGAM,
    samplers: ['atlasT', 'kotorT', ...(window.Bahan ? ['bahanT'] : []), ...(bergerak ? ['letakT'] : [])],
  });
  if (window.Bahan) m.setTexture('bahanT', Bahan.tekstur(scene));
  m.setTexture('atlasT', atlas);
  m.setTexture('kotorT', kotor(scene));
  return awalUdara(m);
}
function atlas(scene, url, siap) {
  const t = new BABYLON.Texture(url, scene, false, false, BABYLON.Texture.TRILINEAR_SAMPLINGMODE, siap);
  t.wrapU = t.wrapV = 0;
  t.anisotropicFilteringLevel = 8;
  return t;
}
// Satu bahan tembus pandang untuk bayangan lama (color.a 0, hilang sendiri kalau Cahaya sudah dipasang lewat C.ikat), kabel (.5, memudar kalau lebih tipis dari satu titik layar), jalan aspal (1), noda (1.5), retakan berumput (1.7), dan jejak ban (2). Ditarik sedikit ke arah mata supaya tidak berebut dengan tanah
function bahanAlfa(scene, topeng, raya) {
  // Jalan raya dan jalan lama: aspal gelap, garis tengah kuning, garis tepi putih, bahu berdebu. Hanya ditulis ke shader kalau paketnya punya jalan itu
  const RAYA = !raya
    ? ''
    : `if(vK<1.2&&abs(vM.y)>.5){vec2 M=vU.yx,f=fwidth(M);float px=max(f.x,f.y),h=abs(vM.y),l=vM.x,au=abs(vU.x),lama=step(vM.y,0.);vec4 G=texture2D(kotorT,M*vec2(.043,.11)),D=texture2D(kotorT,M*.47+.3),L=texture2D(kotorT,M*vec2(.011,.07)+.6);
 vec3 c=aspal(mix(vec3(.385,.388,.405),vec3(.510,.490,.478),lama),M,h,G,D,px);${window.Bahan ? `if(px<.09)c*=mix(vec3(1.),bhWarna(textureGrad(bahanT,vec3(M*.4,${LB('aspal')}),dFdx(M)*.4,dFdy(M)*.4)),smoothstep(.09,.03,px));` : ''}
 float ban=smoothstep(.55,.1,abs(abs(au-h*.5)-.74)),n1=(G.r-.5)*.8+(D.b-.5)*.4;c*=1.+(.09*ban-.03+.10*(L.r-.5)*(1.-.5*ban))*(1.-.4*lama);c*=1.-.09*smoothstep(.45,.0,abs(au-h*.5))*(1.-lama);
 vec3 db=mix(vec3(.585,.555,.525),vec3(.530,.430,.350),smoothstep(-.06,.16,L.r-.5+.5*n1))*(1.+.30*(D.b-.5)+.26*(G.g-.5));float tb=smoothstep(h-.12,h+.10,au+n1*.35);
 c=mix(c,db,smoothstep(h-.75,h+.1,au+n1*.9)*mix(.24,.42,lama));float aus=smoothstep(.16,.40,D.b*.6+G.r*.5),w=max(px,.001);
 float ku=smoothstep(.065+w*.5,.065-w*.5,au)*min(1.,.15/w)*mix(1.,step(fract(M.x/5.),.6),step(.5,vC.r)*(1.-lama));c=mix(c,mix(vec3(.80,.60,.24),vec3(.66,.56,.36),lama),ku*aus*mix(.92,.6,lama));
 c=mix(c,vec3(.87,.86,.83),smoothstep(.075+w*.5,.075-w*.5,abs(au-h+.22))*min(1.,.17/w)*(.55+.45*aus)*(1.-lama));c=mix(c,db,tb);
 float tp=smoothstep(.0,.45,l+.30-au+n1*1.1);c=terang(c,d,t);c=mix(c,vec3(.97,.965,.94),min(.8,pow(max(dot(vec3(0.,1.,0.),normalize(v/d+sunDir)),0.),9.)*(.10+.14*ban)*t*(1.-tb)));gl_FragColor=vec4(udara(c,vP),tp*.98);}
else `;
  const S = BABYLON.Effect.ShadersStore;
  S.bangunanAlfaVertexShader =
    KEPALA +
    `void main(){vec3 p=position;vK=color.a;vC=color.rgb;vU=uv;vM=uv2;vB=1.;vN=normal;if(vK>.3&&vK<.7){float m=distance(p,eye)*titik*1.2;vB=min(1.,uv2.x/m);p+=normal*max(uv2.x,m);}else{float d=distance(p,eye);p+=(eye-p)/d*min(d*.3,.03+d*.0045);}vP=p;gl_Position=viewProjection*vec4(p,1.);
#ifdef CAHAYA
if(vK<.3)gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;
  S.bangunanAlfaFragmentShader = `precision highp float;uniform sampler2D topeng,kotorT;${FOTO()}${VAR}\n${UDARA()}${CAHAYA()}${ACAK}${ASPAL}
vec3 terang(vec3 c,float d,out float t){t=caTeduhTanah(vP,d);return caFoto(c,FOTO_TANAH,vec3(0.,1.,0.),t,caBuka(vP));}
void main(){float t=1.;if(vK<.3){float a=texture2D(topeng,vU).r*.5;if(a<.01)discard;gl_FragColor=vec4(udara(vec3(.09,.10,.11),vP),a);}
else if(vK<.7)gl_FragColor=vec4(udara(vC,vP),vB*.9);
else{vec3 v=eye-vP;float d=length(v);
${RAYA}if(vK<1.2){ // aspal kampung: tepi terkikis, tambalan, jejak ban, garis tengah putih yang aus
 vec2 M=vU.yx;vec2 f=fwidth(M);float px=max(f.x,f.y),l=vM.x,u=vU.x;vec4 G=texture2D(kotorT,M*vec2(.043,.11)),D=texture2D(kotorT,M*.47+.3);vec3 c=aspal(vC,M,l,G,D,px);${window.Bahan ? `if(px<.09)c*=mix(vec3(1.),bhWarna(textureGrad(bahanT,vec3(M*.4,${LB('aspal')}),dFdx(M)*.4,dFdy(M)*.4)),smoothstep(.09,.03,px));` : ''}
 float ban=smoothstep(.55,.1,abs(abs(abs(u)-l*.5)-.72));c*=1.+.10*(1.-ban)-.05;c=mix(c,vec3(.70,.70,.67),smoothstep(.09,.05,abs(u)-px*.25)*step(2.2,l)*step(fract(M.x/8.),.4)*smoothstep(.22,.42,D.b*.6+G.r*.5)*.62*min(1.,.12/max(px,.001)));
 float tp=smoothstep(.0,.16,l+.12-abs(u)+(G.r-.5)*.8+(D.b-.5)*.5);c=terang(c,d,t);c=mix(c,vec3(.97,.965,.94),min(.8,pow(max(dot(vec3(0.,1.,0.),normalize(v/d+sunDir)),0.),9.)*(.10+.14*ban)*t));gl_FragColor=vec4(udara(c,vP),tp*.97);}
else if(vK<1.9){vec4 G=texture2D(kotorT,vP.xz*.17+vM.y),D=vec4(.5,.5,.5,0.);if(vK>1.6)D=texture2D(kotorT,vP.xz*.12);float r=length(vU),a;vec3 c=vC;
 if(vK<1.6)a=smoothstep(1.,.35,r+(G.r-.5)*1.3)*vM.x;else if(vK>1.75){vec2 q=abs(vU);float e=max(q.x,q.y)+.10*dot(q,q);a=smoothstep(1.12,.74,e+(G.r-.5)*.8+(d<90.?texture2D(kotorT,vP.xz*.31).b-.5:0.)*.35)*vM.x;c*=1.+.35*(D.r-.5)+.2*(G.g-.5);}else{float q=D.a*smoothstep(1.,.5,r);a=q*vM.x;c=mix(vec3(.24,.22,.19),c,smoothstep(.35,.7,G.r));}
 if(a<.01)discard;gl_FragColor=vec4(udara(terang(c,d,t),vP),a);}
else{vec4 G=texture2D(kotorT,vec2(vU.y*.06,vM.y*.3+vU.x*.1));float a=(1.-vU.x*vU.x)*vM.x*smoothstep(.25,.6,G.r);if(a<.01)discard;gl_FragColor=vec4(udara(terang(vC,d,t),vP),a);}}}`;
  if (!window.Cahaya)
    S.bangunanAlfaFragmentShader = S.bangunanAlfaFragmentShader.replace(
      /vec3 terang\(.*\n/,
      'vec3 terang(vec3 c,float d,out float t){t=1.;return c;}\n',
    );
  const m = new BABYLON.ShaderMaterial('bangunanAlfa', scene, 'bangunanAlfa', {
    attributes: ['position', 'normal', 'color', 'uv', 'uv2'],
    uniforms: SERAGAM,
    samplers: ['topeng', 'kotorT', ...(window.Bahan ? ['bahanT'] : [])],
    needAlphaBlending: true,
  });
  if (window.Bahan) m.setTexture('bahanT', Bahan.tekstur(scene));
  m.setTexture('topeng', topeng);
  m.setTexture('kotorT', kotor(scene));
  m.disableDepthWrite = true;
  return awalUdara(m);
}

export { KETATM, bentuk, MOBIL, susunanJaring, bahan, atlas, bahanAlfa, KETAT, KOTOR };
