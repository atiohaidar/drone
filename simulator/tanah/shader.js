// Shader tanah, udara, awan, dan air.
import { LB, RP, UK, SG, N, DT, BUKIT, TK, JAUH, TEPI, BARIS, PETAK_PADI, acak, kemas } from './dasar.js';

// // LUAR: mulai diratakan, rata penuh, batas gambar (jarak dari pusat, m). JAUH: tanah melebur ke latar, mulai dan penuh; di luar itu latar langit yang menggambar. TEPI: foto peta berganti ke dataran (jarak kotak)
// Medan berbukit (paket versi 2, kunci boleh tidak ada): sekitar.jenis 'bukit' = di luar peta bukit berhutan, bukan dataran. Tanpa kunci itu semua teks shader dan angka persis yang lama
const JAUH_B = [1440 + LB, 1840 + LB],
  TEPI_B = [590 + LB, 690 + LB],
  BATAS_B = 1860 + LB;

// ---------- potongan GLSL yang boleh dipakai modul lain ----------
// GLSL_UDARA butuh uniform: vec3 eye,sunDir,kabut; float haze,fogD,fogK,udaraArah (deklarasinya di GLSL_SERAGAM). udaraArah 0 (tidak diisi) = persis rumus KONTRAK, 1 = kabut ikut arah matahari dan biru tertutup lebih dulu.
//   Diukur dari hutan gelap di frame asli: tebal kabut per meter .0007 sampai .0013 ke arah matahari dan .0006 sampai .0009 membelakanginya, merah : hijau : biru = .87 : 1 : 1,2; yang jauh berbeda hanya terangnya.
//   udara(c,p) warna titik p setelah ditutup kabut;  udaraLebih(c,p,t) sama dengan tambahan tebal t;  langit(v) warna langit arah v (panjang 1), di bawah cakrawala = kabut tak hingga
const GLSL_SERAGAM = `uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n`;
const vg = a => 'vec3(' + a.map(v => v.toFixed(4)).join(',') + ')',
  arahWarna = (nama, [a, b]) =>
    `vec3 ${nama}(float a){return mix(${vg(a)},${vg(b)},smoothstep(-1.,1.,a)*(.35+.65*smoothstep(-.4,1.,a)));}\n`;
const GLSL_UDARA =
  (RP
    ? `
float udHadap(vec3 v){return dot(v.xz,sunDir.xz)/max(length(sunDir.xz),.001)*udaraArah;}
vec3 udKaki(float a){return a>0.?mix(kabut,${vg(RP.kaki[1])},a*a):mix(kabut,${vg(RP.kaki[0])},-a);}
${arahWarna('udTipis', RP.tipis)}${arahWarna('udTengah', RP.tengah)}${arahWarna('udPuncak', RP.puncak)}
vec3 udWarna(float a,float t){return mix(udTipis(a),udKaki(a),smoothstep(.1,1.9,t));}
float udTebal(vec3 p,float d){float a=exp(-fogK*max(eye.y,0.)),b=exp(-fogK*max(p.y,0.)),h=(max(p.y,0.)-max(eye.y,0.))*fogK;return d*(haze+fogD*(abs(h)<.02?a:(a-b)/h));}
vec3 udaraLebih(vec3 c,vec3 p,float lebih){vec3 v=p-eye;float d=length(v),a=udHadap(v/max(d,.001)),t=udTebal(p,d)*(1.+.25*max(a,0.))+lebih;return mix(udWarna(a,t),c,exp(-t*vec3(.88,1.,1.16)));}
vec3 udara(vec3 c,vec3 p){return udaraLebih(c,p,0.);}
vec3 langit(vec3 v){float e=max(v.y,0.),a=udHadap(v),s=max(dot(v,sunDir),0.),s8=s*s;s8*=s8;s8*=s8;float t=s8*s8;t*=t;vec3 k=mix(mix(udKaki(a),udTengah(a),smoothstep(0.,${RP.naik[0].toFixed(3)},e)),udPuncak(a),smoothstep(${RP.naik[1].toFixed(3)},${RP.naik[2].toFixed(3)},e));
 return mix(k,${vg(RP.cahaya)},clamp(${RP.lingkar[0].toFixed(3)}*s8+${RP.lingkar[1].toFixed(3)}*t*t*t*t*t,0.,1.)*udaraArah);}
`
    : `
float udHadap(vec3 v){return dot(v.xz,sunDir.xz)/max(length(sunDir.xz),.001)*udaraArah;}
vec3 udTerang(vec3 k,float a){return a>0.?mix(k,vec3(.985,.987,.985),.82*a*a):k*(1.-vec3(.09,.06,.035)*a*a);}
vec3 udWarna(float a,float t){return udTerang(kabut+vec3(.075,.06,.045)*udaraArah*smoothstep(.5,3.2,t),a);}
vec3 udaraLebih(vec3 c,vec3 p,float lebih){vec3 v=p-eye;float d=length(v),a=udHadap(v/max(d,.001)),t=d*(haze+fogD*exp(-fogK*max(p.y,0.)))*(1.+a*(a>0.?.3*a:.38*abs(a)))+lebih;
 return mix(udWarna(a,t),c,exp(-t*mix(vec3(1.),vec3(.88,1.,1.18),udaraArah)));}
vec3 udara(vec3 c,vec3 p){return udaraLebih(c,p,0.);}
vec3 langit(vec3 v){float e=max(v.y,0.),a=udHadap(v),s=max(dot(v,sunDir),0.),s4=s*s;s4*=s4;vec3 k=kabut+mix(vec3(.075,.06,.045),vec3(-.17,-.085,.01),smoothstep(0.,.75,e));
 a=a>0.?a*(1.-.8*e):a;k=udTerang(k,a);return mix(k,vec3(.998,.992,.975),clamp((.5*s4+.5*s4*s4*s4)*smoothstep(0.,.3,e),0.,1.)*udaraArah);}
`) +
  `
// r arah pantul (panjang 1), kasar 0 cermin sampai 1 doff. Di atas cakrawala langit (dengan bercak awan tanpa tekstur), di bawahnya tanah, garis pohon gelap di antaranya; makin kasar makin lebur
vec3 pantulLangit(vec3 r,float kasar){float l=.015+.55*kasar;vec3 u=normalize(vec3(r.x,mix(max(r.y,0.),.35,.6*kasar),r.z)),k=langit(u);vec2 q=u.xz/(u.y+.28);float b=sin(q.x*2.3+1.7*sin(q.y*1.9+.6))+sin(q.y*2.9+1.3*sin(q.x*2.1+2.));
 k=mix(k,${vg(RP ? RP.awan[0] : [0.95, 0.955, 0.96])},.55*smoothstep(.35,1.1+kasar,b)*smoothstep(.02,.16,u.y)*(1.-.6*kasar));
 vec3 t=${vg(RP ? RP.dataran : [0.42, 0.44, 0.33])}*.8,p=mix(${vg(RP ? RP.bukit : [0.27, 0.31, 0.25])},udWarna(udHadap(u),1.),.22);float y=r.y;k=mix(k,p,(1.-smoothstep(.05,.075+l,y))*(1.-.5*kasar));return mix(k,t,1.-smoothstep(-.05-l,-.02+l,y));}
`;
// Lorong jalur di luar peta (paket: sekitar.lorong = daftar garis [x, y tanah, z, setengah lebar datar]): bukit luar digali 1,3 dan ditimbun ,62 per meter di kiri kanan garis,
// jadi rel yang keluar peta punya badan jalan sampai masuk mulut terowongan. Rumus yang sama di CPU dan GPU; tanpa kunci itu teks shadernya persis yang lama
const LR = [1.3, 0.62],
  lorongCPU = L => {
    const R = [];
    for (const g of L) for (let i = 1; i < g.length; i++) R.push([...g[i - 1], ...g[i]]);
    const o = [1e9, 0];
    o.di = (x, z) => {
      o[0] = 1e9;
      for (const s of R) {
        if (x < 0 !== s[0] < 0) continue;
        const dx = s[4] - s[0],
          dz = s[6] - s[2],
          t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[2]) * dz) / (dx * dx + dz * dz))),
          d = Math.hypot(x - s[0] - dx * t, z - s[2] - dz * t) - s[3] - (s[7] - s[3]) * t;
        if (d < o[0]) {
          o[0] = d;
          o[1] = s[1] + (s[5] - s[1]) * t;
        }
      }
      return o;
    };
    return o;
  };
const lorongGL = L => {
  const f = v => {
      const s = String(+v.toFixed(3));
      return /\./.test(s) ? s : s + '.';
    },
    sisi = [[], []];
  for (const g of L)
    for (let i = 1; i < g.length; i++)
      sisi[g[i - 1][0] < 0 ? 0 : 1].push(`tnLs(w,o,vec4(${g[i - 1].map(f)}),vec4(${g[i].map(f)}));`);
  return `void tnLs(vec2 w,inout vec2 o,vec4 a,vec4 b){vec2 e=b.xz-a.xz,q=w-a.xz;float t=clamp(dot(q,e)/dot(e,e),0.,1.),d=length(q-e*t)-mix(a.w,b.w,t);if(d<o.x)o=vec2(d,mix(a.y,b.y,t));}
float tnLorong(vec2 w,float h){vec2 o=vec2(1e9,0.);if(w.x<0.){${sisi[0].join('')}}else{${sisi[1].join('')}}float d=max(o.x,0.);return clamp(h,o.y-d*${LR[1]},o.y+d*${LR[0]});}
`;
};
const TITIK_B = 'float tnTitik(ivec2 g){',
  denganLorong = L =>
    !L
      ? GLSL_TINGGI_B
      : GLSL_TINGGI_B.replace(TITIK_B, () => lorongGL(L) + 'float tnTitikA(ivec2 g){').replace(
          'float tinggiTanah(',
          () =>
            `float tnTitik(ivec2 g){float h=tnTitikA(g);vec2 w=(vec2(g)+.5)*${SG}-${UK / 2}.;return max(abs(w.x),abs(w.y))>${UK / 2}.?tnLorong(w,h):h;}\nfloat tinggiTanah(`,
        );
const GLSL_TINGGI_B = `
int tnCermin(int i){i=i&${2 * N - 1};return i>${N - 1}?${2 * N - 1}-i:i;}
float tnBukit(vec2 w){w*=.001;return max(0.,.34+.19*sin(w.x*5.2+1.7*sin(w.y*3.1+.8)+.4)+.17*sin(w.y*6.1-1.5*sin(w.x*3.7+2.)+1.1)+.30*(1.-abs(sin(w.x*7.9+w.y*5.3+1.3*sin(w.y*9.1))))+.07*sin(w.x*21.+2.*sin(w.y*13.))*sin(w.y*19.+1.4*sin(w.x*17.)));}
float tnTitik(ivec2 g){float h=texelFetch(tinggiT,ivec2(tnCermin(g.x),tnCermin(g.y)),0).r;vec2 w=(vec2(g)+.5)*${SG}-${UK / 2}.;float b=max(abs(w.x),abs(w.y));return b>${490 + LB}.?mix(h,luar.y+luar.z*tnBukit(w)*(1.+.4*smoothstep(${700 + LB}.,${1500 + LB}.,length(w))),smoothstep(${490 + LB}.,${740 + LB}.,b)):h;}
float tinggiTanah(vec2 w){vec2 q=(w+${UK / 2}.)/${SG}-.5,f=fract(q);ivec2 g=ivec2(floor(q));float a=tnTitik(g),b=tnTitik(g+1);return f.x>f.y?mix(a,tnTitik(g+ivec2(1,0)),f.x-f.y)+(b-a)*f.y:mix(a,tnTitik(g+ivec2(0,1)),f.y-f.x)+(b-a)*f.x;}
`;
const GLSL_TINGGI = `
int tnCermin(int i){i=i&${2 * N - 1};return i>${N - 1}?${2 * N - 1}-i:i;}
float tnTitik(ivec2 g){float h=texelFetch(tinggiT,ivec2(tnCermin(g.x),tnCermin(g.y)),0).r;vec2 w=(vec2(g)+.5)*${SG}-${UK / 2}.;float r=dot(w,w);return r>luar.y*luar.y?mix(h,luar.x,smoothstep(luar.y,luar.z,sqrt(r))):h;}
float tinggiTanah(vec2 w){vec2 q=(w+${UK / 2}.)/${SG}-.5,f=fract(q);ivec2 g=ivec2(floor(q));float a=tnTitik(g),b=tnTitik(g+1);return f.x>f.y?mix(a,tnTitik(g+ivec2(1,0)),f.x-f.y)+(b-a)*f.y:mix(a,tnTitik(g+ivec2(0,1)),f.y-f.x)+(b-a)*f.x;}
`;

// awanPT = panorama awan bergumpal dan awan tipis tinggi, dari foto (muatAwan): x = arah mata angin, y = akar(v.y), warna sudah dikali tutupan. awan = [putaran panorama, geseran rincian x, y, tinggi dataran]
// Satu ambil tekstur per titik langit. awanPantul = versi lembut untuk air
const GLSL_AWAN = `uniform sampler2D awanT,awanPT;uniform vec4 awan;
vec2 awQ(vec3 v){return vec2(atan(v.x,-v.z)/6.2831853+.5+awan.x,sqrt(max(v.y,0.)));}
vec3 berawan(vec3 c,vec3 v){vec4 a=textureLod(awanPT,awQ(v),0.);return mix(c,c*(1.-a.a)+a.rgb,smoothstep(0.,.055,v.y)${RP ? '' : '*.38'});}
vec3 awanPantul(vec3 c,vec3 v){vec4 a=textureLod(awanPT,awQ(v),2.);return mix(c,c*(1.-a.a)+a.rgb,smoothstep(0.,.055,v.y)${RP ? '' : '*.38'});}
`;
// latar(v,x): langit ditambah tiga lapis punggung bukit dan dataran jauh, semuanya dihitung dari tinggi mata, jadi tidak ada garis lurus: bukit jauh berdiri di atas dataran yang sama dengan tanah terjauh.
// bukitT = tinggi punggung menurut arah (R jauh 11 km, G tengah 5,2 km, B dekat 2,4 km; A = B dengan pucuk pohon). x = lebar satu titik layar (radian)
// Dihitung dari lapis terdekat ke yang jauh, warna sudah dikali tutupan, dan berhenti begitu titiknya tertutup penuh: titik bukit dekat 3 ambil tekstur, bukan 9, dan langit di belakangnya tidak dihitung
// Di lokasi berbukit, punggung yang sudah tenggelam dalam kabut (t di atas 3) melebur ke langit di belakangnya. Kalau tidak, ia jadi segitiga warna kabut yang lebih terang dari awan. Dataran memakai hukum yang sama dan kabutnya terus menebal sampai 9 km, supaya tidak lebih jernih dari punggung di depannya dan tidak ada garis lurus di cakrawala
// dataranT = dataran di luar peta dilihat dari atas (lukisDataran): RGB pengali warna dataran / 2, A tajuk (rumpun pohon, kampung, barisan pohon).
// dataran(P,w,d,up,x): dua ambil tekstur. Yang kedua di tempat sinar pandang menembus setinggi tajuk, jadi pohon menutupi sawah di belakangnya seperti benda tegak walau dataran ini rata
const GLSL_LATAR = `uniform sampler2D bukitT,dataranT;
vec3 dataran(vec2 P,vec2 w,float d,float up,float x){float l=log2(max(d*x*(1.+.3*d/up)*${(2048 / DT).toFixed(5)},.01)),g=d*min(9./up,.45);vec4 a=textureLod(dataranT,P/${DT}.,l),b=textureLod(dataranT,(P-w*g)/${DT}.,l-.9);float r=min(up/d*3.,.35);
 return ${vg(RP ? RP.dataran : [0.42, 0.44, 0.33])}*2.*mix(a.rgb,b.rgb,smoothstep(.42-r,.42+r,b.a));}
void lapis(inout vec4 o,vec3 v,float az,float te,float x,float D,float tinggi,int k,float t,float a){float y=eye.y-awan.w+te*D;${BUKIT ? 'if(t>6.)return;' : ''}if(o.a>.995||y<=0.||y>tinggi)return;float u=az+dot(eye.xz,vec2(-v.z,v.x))/D;
 vec4 B=textureLod(bukitT,vec2(u/6.2831853+.5,.5),log2(max(x*652.,1.)));float h=(k==0?B.r:k==1?B.g:B.a)*tinggi,w=D*x*.8;if(y>h+w)return;
 // lereng halus: igir dan lembah lebar yang memanjang dari puncak ke kaki, tanpa bercak
 float s=y/max(h,1.);vec4 n=textureLod(awanT,vec2(u*D*.00075+s*(.16*sin(u*7.+h*.02)+.05*sin(u*23.)),s*.13-h*.0011),max(log2(D*x*.75),0.));float lk=dot(normalize(vec2(-v.z,v.x)),sunDir.xz),g=.80+(.60*(n.g-.35)+.42*(n.b-.5)+lk*(n.r-.5)*.7)*(.35+.65*smoothstep(1.02,.55,s))+.10*s;
 vec3 b=${vg(RP ? RP.bukit : [0.27, 0.31, 0.25])}*g*(1.+${RP ? '.35' : '.1'}*lk);t+=(.13+.08*n.r)*exp(-y*.012);vec3 f=mix(udWarna(a,t),${RP ? 'udTipis(a)' : 'udWarna(a,t)*.985'},.62*smoothstep(0.,60.+D*.05,y));o+=vec4(mix(f,b,exp(-t*vec3(.88,1.,1.16))),1.)*smoothstep(-w,w,h-y)*(te<0.?smoothstep(0.,2.*w,y):1.)${BUKIT ? '*min(1.,exp(4.5-1.5*t))' : ''}*(1.-o.a);}
vec4 latarDi(vec3 v,float x){float hl=length(v.xz),te=v.y/max(hl,.001);vec4 o=vec4(0.);if(te<.15){float a=udHadap(v),az=atan(v.x,-v.z),k=${RP ? (BUKIT ? 'haze/.00040' : 'min(1.,sqrt(haze/.00055))') : '2.3*max(1.,haze/.00105)'},up=max(eye.y-awan.w,1.);vec3 w=v/max(hl,.001),j=vec3(.62,.62,.86)+vec3(.75,.75,.4)*textureLod(bukitT,vec2(az/6.2831853+.3,.5),6.).gbr;
 lapis(o,w,az,te,x,2400.*j.z,165.,2,.8*k,a);lapis(o,w,az,te,x,5200.*j.y,480.,1,1.35*k,a);lapis(o,w,az,te,x,11000.*j.x,1500.,0,2.05*k,a);
 if(te<0.&&o.a<.995){float d=up/max(-te,2e-4);vec2 P=eye.xz+w.xz*d;float t=${BUKIT ? '(min(d,2200.)*.68+min(max(d-2200.,0.)*.5,3600.))*haze' : 'min(d,2200.)*haze*.68'}+.08+.08*sin(P.x*.0021+1.7*sin(P.y*.0013))*smoothstep(1300.,3200.,d);vec3 g=dataran(P,w.xz,d,up,x);
  o+=vec4(mix(udWarna(a,t),g,exp(-t*vec3(.88,1.,1.16))),1.)${BUKIT ? '*min(1.,exp(4.5-1.5*t))' : ''}*(1.-o.a);}}return o;}
vec3 latar(vec3 v,float x){vec4 o=latarDi(v,x);return o.a>.995?o.rgb:o.rgb+langit(v)*(1.-o.a);}
`;
const vert = (bk, lr) => `precision highp float;precision highp int;
attribute vec3 position;attribute vec4 simpul;uniform mat4 viewProjection;uniform highp sampler2D tinggiT;uniform vec4 lod,luar;varying vec3 vP;${bk ? 'varying vec2 vMiring;' : ''}
${bk ? denganLorong(lr) : GLSL_TINGGI}
void main(){float s=simpul.z;vec2 p=simpul.w>0.?floor(position.xz*.5):position.xz,g=simpul.xy+p*s,w=(g+.5)*${SG}-${UK / 2}.,q=w-lod.xy;ivec2 i=ivec2(floor(g+.5)),o=ivec2(mod(p,2.)*s+.5);
 float m=s<1.5?.6:.86,a=s>${2 ** (TK - 1)}.-.5?0.:clamp((sqrt(dot(q,q)+lod.z)/(lod.w*s)-m)/(1.-m),0.,1.),h=tnTitik(i);
 if(a>0.&&o.x+o.y>0)h=mix(h,.5*(tnTitik(i-o)+tnTitik(i+o)),a);
 ${bk ? 'vMiring=vec2(0.);if(max(abs(w.x),abs(w.y))>' + (478 + LB) + '.){int e=max(1,int(s));vMiring=vec2(tnTitik(i-ivec2(e,0))-tnTitik(i+ivec2(e,0)),tnTitik(i-ivec2(0,e))-tnTitik(i+ivec2(0,e)))/(2.*float(e)*' + SG + ');}' : ''}vP=vec3(w.x,h,w.y);gl_Position=viewProjection*vec4(vP,1.);}`;

// normalT.B di sawah = tinggi tanah di atas muka air petaknya x 2 (dipakai menahan air di dasar petak); di luar sawah = cekungan.
// kelasA: R sawah berair, G sawah hijau, B rumput (pematang, semak, lantai hutan), A air.  kelasB: R jalan, G rel, B tahap padi, A di sawah = rumput liar, di luar sawah = halaman pabrik.  normalT: RG arah, B cekungan, A rumput liar.
// kelas 'lain' dan jalan yang tidak abu-abu memakai butir rumput kalau fotonya hijau, tanah dan kerikil kalau tidak.
// butirT: R rumput, G kerikil, B tanah, A bercak besar; semua rata-rata .5 jadi dari jauh hilang sendiri lewat mipmap
const GLSL_BARIS = `float barisPadi(vec2 P,vec2 tegak){return dot(P,tegak)+.12*sin(P.x*.61+1.7*sin(P.y*.31))+.07*sin(P.y*1.07-P.x*.42);}\n`; // nomor baris padi (bulat = tengah baris), sedikit berkelok seperti ditanam tangan; tegak = [cos arahBaris, sin arahBaris] / jarakBaris

// padiT, satu ulangan = PETAK_PADI meter: R tutupan rumpun muda, G terang daun x tutupan, B terang tajuk rapat. padi = [arah searah baris / ulangan, rata-rata R, G, B]; rata-ratanya dikembalikan ke warna foto, jadi dari jauh hilang sendiri lewat mipmap tanpa pola palsu
// warnaT: RGB warna petak sawah dan pematang yang dilukis dari kelas dan petak (bukan foto), sudah disinari menurut lereng; A jarak ke tengah pematang / 4 m
// cahaya.js boleh ada atau tidak: potongannya dibaca saat pasang
// Tidak boleh ada texture2D biasa (turunan otomatis) di shader tanah: penyusun shader Direct3D lalu meratakan semua percabangan, jadi latar jauh dan pantulan ikut dihitung di setiap titik. tnLb = log2 lebar titik layar (m)
const tanpaTurunan = g =>
  g.replace(
    /texture2D\((caBayang|caLangit),([^()]*)\)/g,
    (_, t, u) =>
      `textureLod(${t},${u},tnLb+log2(float(textureSize(${t},0).x)*${t === 'caBayang' ? 'caA.w' : 'caB.x'})-.6)`,
  );
const cahayaGL = () =>
  window.Cahaya && Cahaya.GLSL_INTI
    ? 'float tnLb;\n' +
      tanpaTurunan(Cahaya.GLSL_INTI) +
      'vec3 tnSinar(vec3 c,vec3 p,float d,float buka,out float t){t=caTeduhTanah(p,d);return caFoto(c,FOTO_TANAH,vec3(0.,1.,0.),t,buka<1.?mix(caBuka(p),1.,buka):1.);}\n'
    : 'float tnLb;vec3 tnSinar(vec3 c,vec3 p,float d,float buka,out float t){t=1.;return c;}\n';
// Yang tidak bergantung pada arah pandang (foto, petak sawah, pematang, halaman, bercak rumput) digabung sekali saat pasang ke satu tekstur 23 cm per titik (PANGGANG), jadi tanah yang jauh cukup satu ambil tekstur, bukan enam.
//   tanahT: RGB warna jadi; A: 0 bukan sawah, .3 sawah kering, sampai .8 makin tergenang, 1 air
// Tanah dekat (sampai tn.x) dan titik yang lebih kecil dari 40 cm memakai jalur lengkap: rincian halus ditambahkan di atas tekstur itu. Di luar peta (TEPI) jalurnya lain lagi: hanya dataran()
const PEMATANG = `vec3 pematang(vec3 s,float q,vec4 D,vec4 E){return mix(vec3(.50,.51,.27),vec3(.37,.455,.18),q)*(.45+dot(s,vec3(.4,.45,.15))*1.6)*(1.+D.r*.48+D.b*.12+E.r*.7+E.b*.3);}
vec3 kakiPematang(vec3 s,vec4 D,float b){return mix(s*vec3(.66,.63,.57),vec3(.235,.195,.135)*(1.+D.b*.5+D.g*.25),b);}
float ragamSawah(vec4 A,vec4 L,float sm,float pem){return 1.+(L.a-.5)*(A.x+A.y)*.14+sm*(1.-pem)*((L.r-.5)*.26*A.y+(L.b-.5)*.14*(A.x+A.y)+(L.g-.5)*.10*A.x);}\n`;
const KERAS = window.Lokasi && Lokasi.p && Lokasi.p.lantaiUtuh ? '*0.' : ''; // lokasi berlantai keras (aspal, paving): fotonya dipakai apa adanya, tidak ditumbuhi rumput
// foto rumput dan tanah berserasah (bahan.js, CC0) sampai sekitar 60 m: nisbah terang dan warna dikalikan ke warna tanah, kemiringannya dipakai untuk terang dan teduh butirnya. Tidak dipakai di air
const FOTO_TANAH_DEKAT = () => {
  if (!window.Bahan) return '';
  const ambil = (n, k, w) =>
    `{vec2 e=q*${k};vec4 a=textureGrad(bahanT,vec3(e,${Bahan.L[n]}.),x*${k},y*${k}),r=textureGrad(bahanT,vec3(e,${Bahan.L[n] + 1}.),x*${k},y*${k});f+=${w}*mix(vec3(1.),bhWarna(a)*(.45+.6*r.a)*1.06,.62);m+=${w}*bhMiring(r);}`;
  return `if(lb>.012&&lb<.42){float km=smoothstep(.012,.05,lb)*(1.-smoothstep(.22,.42,lb))*(1.-min(1.,air+genang*.8))*(1.-.35*sm*(1.-pem))*(1.-A0)*(1.-min(1.,cu*2.))${KERAS && '*(1.-krs)'};if(km>.01){                       // jarak menengah: foto yang sama diperbesar 4 kali menjadi gumpal rumput 0,3 sampai 2 m
  vec2 q=vec2(Q.x*.083+Q.y*.055,Q.y*.083-Q.x*.055),x=vec2(qx.x*.083+qx.y*.055,qx.y*.083-qx.x*.055),y=vec2(qy.x*.083+qy.y*.055,qy.y*.083-qy.x*.055);vec4 a=textureGrad(bahanT,vec3(q,${Bahan.L.rumput}.),x*.7,y*.7);c*=mix(vec3(1.),mix(vec3(1.),mix(vec3(dot(bhWarna(a),vec3(.3,.6,.1))),bhWarna(a),.6*smoothstep(-.03,.06,c.g-c.r)),.75)*(1.+.9*(a.a-.43)),km);}}\n if(lb<.075){float kf=smoothstep(.075,.03,lb)*(1.-min(1.,air+genang))*(1.-.45*sm*(1.-pem));if(kf>.01){vec2 q=vec2(Q.x*.36-Q.y*.21,Q.x*.21+Q.y*.36),x=vec2(qx.x*.36-qx.y*.21,qx.x*.21+qx.y*.36),y=vec2(qy.x*.36-qy.y*.21,qy.x*.21+qy.y*.36),m=vec2(0.);float hj=smoothstep(-.05,.06,c.g-c.r)${KERAS && '*(1.-krs)'};vec3 f=vec3(0.);
  if(hj<.98)${KERAS ? `{if(krs>.5)${ambil('aspal', '1.', '(1.-hj)')}else${ambil('jerami', '1.', '(1.-hj)')}}` : ambil('jerami', '1.', '(1.-hj)')}if(hj>.02)${ambil('rumput', '1.23', 'hj')}m=vec2(m.x*.864+m.y*.504,m.y*.864-m.x*.504);c*=mix(vec3(1.),f*clamp(1.-.45*dot(m,sunDir.xz)/max(sunDir.y,.35),.80,1.22),kf*.6${KERAS && '*(1.-.35*krs)'});}}\n `;
};
// m2 = medan versi 2: corak menurut muka lereng, tebing hanya di atas sekitar 50 derajat, larikan kebun. m2.bukit = luar peta berbukit
const frag = m2 => {
  const bk = m2 && m2.bukit,
    JAUH_ = bk ? JAUH_B : JAUH,
    TEPI_ = bk ? TEPI_B : TEPI;
  return `precision highp float;varying vec3 vP;${bk ? 'varying vec2 vMiring;' : ''}${window.Bahan ? '\nprecision highp sampler2DArray;uniform sampler2DArray bahanT;' + Bahan.GLSL : ''}
uniform sampler2D tanahT,kelasA,kelasB,normalT,butirT,riakT,padiT,warnaT,halamanT;uniform vec4 tn,baris,luar,halaman;uniform vec3 padi;${
    m2 && m2.warna.cermin
      ? `
// cermin rel di luar peta: diganti foto tanah di sebelahnya (tekstur yang sama), sisi yang tidak berjalan atau berel
vec3 cerminLain(vec2 uv,vec2 tx,vec2 ty){vec2 g=vec2(${m2.warna.cermin.map(v => v.toFixed(1)).join()})/${UK}.,k=textureLod(kelasB,uv+g,4.).rg;return textureGrad(tanahT,k.x+k.y>.02?uv-g:uv+g,tx,ty).rgb;}`
      : ''
  }
${GLSL_SERAGAM}${GLSL_UDARA}${GLSL_AWAN}${GLSL_LATAR}${GLSL_BARIS}${PEMATANG}${cahayaGL()}
#ifdef HEMAT
// Super ringan: gambar tanah jadi + satu tekstur butir di semua jarak, satu bayangan, pantulan langit sederhana di air
void main(){vec3 v=vP-eye;float d=length(v);v/=d;vec2 P=vP.xz,uv=P/${UK}.+.5,gx=dFdx(P),gy=dFdy(P);vec4 B=texture2D(tanahT,uv),D=texture2D(butirT,P/4.6);float R=length(P),px=length(dFdx(v.xz)),l2=max(dot(gx,gx),dot(gy,gy));tnLb=.5*log2(max(l2,1e-9));
 if(R>=${JAUH_[1]}.){gl_FragColor=vec4(latar(v,px),1.);return;}
 float tp=max(abs(P.x),abs(P.y)),ld=smoothstep(${TEPI_[0]}.,${TEPI_[1]}.,tp)${bk ? '' : '*(1.-smoothstep(12.,28.,vP.y-luar.x))'};vec3 c=vec3(0.);
 if(ld<1.){c=B.rgb;float air=max(B.a*5.-4.,0.),sm=min(B.a*3.33,1.),genang=clamp(B.a*2.-.6,0.,1.)*(1.-air),hj=smoothstep(-.05,.06,c.g-c.r),tm;
  c*=1.+(1.-air)*(1.-.4*genang)*mix((D.b-.5)*.75+(D.g-.5)*.45,(D.r-.5)*1.05+(D.b-.5)*.2,hj)*mix(1.,.7,sm);
  if(tp>${UK / 2 - 2}.){vec2 k=textureLod(kelasB,uv,2.).rg${m2 && m2.warna.cermin ? '+textureLod(kelasB,uv,4.3).rg*4.' : ''};c=mix(c,${m2 && m2.warna.cermin ? 'cerminLain(uv,gx/' + UK + '.,gy/' + UK + '.)' : 'vec3(.37,.38,.215)'},smoothstep(.05,.3,k.x+k.y)*smoothstep(${UK / 2 - 2}.,${UK / 2 + 14}.,tp));}
  c+=vec3(.08,-.20,.04)*max(c.g-max(c.r,c.b)-.075,0.)*sm;c=tnSinar(max(c,0.)*tn.z*(1.-.14*max(udHadap(v),0.)),vP,d,sm*sm*smoothstep(70.,140.,d),tm);
  if(genang+air>.03){float s=max(-v.y,.02),q=1.-s,F=q*q;F=(.025+.975*F*F*q)*(air+genang*exp(-.17*sqrt(1.-s*s)/s));c*=1.-.12*genang;if(F>.01){vec3 r=vec3(v.x,abs(v.y),v.z),S=langit(r)*mix(vec3(.62,.66,.58),vec3(1.),smoothstep(0.,.07,r.y));c=sqrt(c*c*(1.-F)+S*S*F);}}}
 if(ld>0.){vec2 pj=P;${bk ? 'vec2 mr=abs(vMiring);if(max(mr.x,mr.y)>.3)pj-=(mr.x>mr.y?vec2(sign(vMiring.x),0.):vec2(0.,sign(vMiring.y)))*vP.y*.6;' : ''}vec3 q=dataran(pj,v.xz/max(length(v.xz),.001),d,max(${bk ? 'max(eye.y-vP.y,d*.55)' : 'eye.y-vP.y'},1.),px);${bk ? 'vec3 nl=normalize(vec3(vMiring.x,1.,vMiring.y));q*=mix(1.,clamp((max(dot(nl,sunDir),0.)+.36)/(sunDir.y+.36),.62,1.35),.85);' : ''}c=mix(c,q,ld);}
 c=udara(c,vP);if(R>${JAUH_[0]}.)c=mix(c,latar(v,px),smoothstep(${JAUH_[0]}.,${JAUH_[1]}.,R));gl_FragColor=vec4(c,1.);}
#else
void main(){
 vec3 v=vP-eye;float d=length(v);v/=d;vec2 P=vP.xz,gx=dFdx(P),gy=dFdy(P);float R=length(P),px=length(dFdx(v.xz));if(R>=${JAUH_[1]}.){gl_FragColor=vec4(latar(v,px),1.);return;}                                                                 // paling luar seluruhnya latar jauh
 vec3 gn=cross(dFdx(vP),dFdy(vP));float yx=dFdx(vP.y),yy=dFdy(vP.y),cu=0.;vec2 Q=P,qx=gx,qy=gy;                                                                  // cu = tebing curam, Q = letak di muka lereng (m), di tempat landai sama dengan P
 float tp=max(abs(P.x),abs(P.y)),ld=smoothstep(${TEPI_[0]}.,${TEPI_[1]}.,tp)${bk ? '' : '*(1.-smoothstep(12.,28.,vP.y-luar.x))'},l2=max(dot(gx,gx),dot(gy,gy)),lb=sqrt(l2);tnLb=.5*log2(l2);vec3 c=vec3(0.);
 if(ld<1.){
 float lg=tnLb+9.4,dekat=1.-smoothstep(tn.x*.4,tn.x,d),halus=1.-smoothstep(.2,.4,lb),sm=0.,pem=0.,buka=1.,tahap=.35,liar=0.,genang=0.,air=0.,A0=0.,becek=0.,tm,sawahKe;vec2 uv=P/${UK}.+.5;vec3 n=vec3(0.,1.,0.);
 // sumbu pendek jejak titik dilebarkan sedikit di jauh, jadi penyaringan miring turun dari 4 ke sekitar 2 ambil tanpa garis batas
 float la=max(length(gx),1e-5),lc=max(length(gy),1e-5),ms=lb*.7*mix(1.,.62,smoothstep(.4,1.2,lb)),mn=ms/mix(4.,1.7,smoothstep(.4,1.2,lb));vec2 tx=gx/la*clamp(la*.7,mn,ms)/${UK}.,ty=gy/lc*clamp(lc*.7,mn,ms)/${UK}.;
 if(dekat>0.||halus>0.){
 float bercak,rapat=1.-smoothstep(8.,40.,d),tajam=1.-smoothstep(14.,27.,d),hal=0.;vec2 pl=vec2(P.x*.8-P.y*.6,P.x*.6+P.y*.8)/31.,uk;
 vec4 L=textureLod(butirT,pl,lg-5.5),M=vec4(.5,.5,0.,0.),K=vec4(0.),W=vec4(1.),D=vec4(0.),A;bercak=(L.a-.5)*2.;uk=uv+(L.rg-.5)*.0005*dekat;A=textureLod(kelasA,uk,max(lg-9.4931,0.));
 // tajamkan topeng halus: tepi tetap melengkung tetapi tidak lebar. Dua macam sawah tetap bercampur menurut basahnya
 float sw=A.x+A.y;if(sw>.01){W=textureGrad(warnaT,uv,tx,ty);pem=1.-smoothstep(.1,.28,W.a);}
 if(dekat>0.){K=textureLod(kelasB,uk,max(lg-9.4,0.));}
 float wil0=sw,o=max(0.,1.-dot(A,vec4(1.))-K.r-K.g);vec4 a=vec4(sw,A.z,A.w,o);
 if(dekat>0.){vec4 b=a*a*a;vec2 e=K.rg*K.rg*K.rg;float j=1./max(dot(b,vec4(1.))+e.x+e.y,1e-4);a=mix(a,b*j,dekat);K.rg=mix(K.rg,e*j,dekat);}
 sm=a.x;
 ${
   m2
     ? `float kb=0.;bool curam=abs(gn.y)<.965*length(gn);vec2 m4=curam?textureLod(normalT,uv,4.).rg*2.-1.:vec2(0.);if(dot(m4,m4)>.075){bool ax=abs(m4.x)+(L.b-.5)*.10>abs(m4.y);float e=(ax?m4.x:m4.y)<0.?.36:-.36;vec2 g=ax?vec2(e,0.):vec2(0.,e);Q=P+g*vP.y;qx=gx+g*yx;qy=gy+g*yy;}
 curam=curam&&abs(gn.y)<.72*length(gn)&&d<tn.x*2.2&&tp<${478 + LB}.;`
     : 'bool curam=abs(gn.y)<.92*length(gn)&&d<tn.x*2.2&&tp<' + (478 + LB) + '.;'
 }if(curam||dekat>0.&&(sm<.985||W.a<.4))M=textureLod(normalT,uv,max(lg-9.4,0.));
 if(curam){vec2 m=M.rg*2.-1.;cu=(1.-smoothstep(${m2 ? '.54,.68' : '.76,.90'},sqrt(max(1.-dot(m,m),.04))))*(1.-smoothstep(tn.x*1.6,tn.x*2.2,d))*(1.-K.r);
  if(cu>.01){${m2 ? '' : 'bool ax=abs(m.x)>abs(m.y);float e=(ax?m.x:m.y)<0.?-.8:.8;Q=(ax?P.yx:P)*vec2(1.,e)-vec2(0.,.6*vP.y);qx=(ax?gx.yx:gx)*vec2(1.,e)-vec2(0.,.6*yx);qy=(ax?gy.yx:gy)*vec2(1.,e)-vec2(0.,.6*yy);'}sm*=1.-cu;A.xy*=1.-cu;}}
 if(dekat>0.&&(sm<.985||W.a<.4)){float l=L.b*9.,li=floor(l),t=smoothstep(.45,.55,l-li);vec2 pa=Q/4.6;                                         // rincian: dua letak acak dari tekstur yang sama supaya ulangannya tidak kelihatan
  if(dekat>.42){vec2 x=qx/4.6*mix(1.,.72,tajam),y=qy/4.6*mix(1.,.72,tajam);if(t<1.)D=textureGrad(butirT,pa+sin(vec2(3.,7.)*li)*.5,x,y)*(1.-t);if(t>0.)D+=textureGrad(butirT,pa+sin(vec2(3.,7.)*(li+1.))*.5,x,y)*t;}else D=textureLod(butirT,pa+sin(vec2(3.,7.)*(li+step(.5,t)))*.5,tnLb+6.8);
  D=(D*2.-1.)*dekat;float hl=1.-smoothstep(3.5,9.,d);if(hl>0.){mat2 pt=mat2(.36,.80,-.80,.36);D=D*(1.-.25*hl)+(textureGrad(butirT,pt*Q,pt*qx,pt*qy)*2.-1.)*.75*hl;}}
 if(sm<.985){vec4 B=textureGrad(tanahT,uv+(D.rb*.00018+(L.rb-.5)*.0011)*(1.-smoothstep(.10,.28,lb))*(1.-.75*min(K.r+K.g,1.)),tx*(1.+2.5*cu),ty*(1.+2.5*cu));c=B.rgb;A.w=max(A.w,B.a*5.-4.);                                               // titik foto 23 cm terlihat kabur dari dekat: tepinya dibuat bergerigi mengikuti butir
  if(K.a>.2&&sw<.02&&tp<${UK / 2}.){hal=smoothstep(.42,.58,K.a+(L.a-.5)*.7+D.r*.1)*min(dekat*4.,1.);if(hal>0.){vec4 h=textureGrad(halamanT,(P-halaman.xy)*halaman.zw,gx*halaman.zw,gy*halaman.zw);float e=h.a+D.a*.05+D.b*.02;becek=hal*smoothstep(.5,.53+min(lb*.3,.2),e);h.rgb*=(1.-.16*smoothstep(.30,.50,e))*(1.+(D.b*.10+D.g*.07)*(1.-becek));c=mix(c,h.rgb,hal);A0=hal;a.w*=1.-hal;A.w=mix(A.w,becek,hal);}}
  float warni=smoothstep(.04,.11,max(c.r,c.g)-c.b)${m2 && m2.warna.gundulan ? '*(1.-smoothstep(1.17,1.25,c.r/max(c.g,.05))*.8)' : ''},k=a.y+(a.w+K.r${KERAS})*warni,r=smoothstep(-.05,.05,c.g-c.r+D.a*.02);vec2 q=Q/19.+.37;cu*=1.-hal;${m2 ? 'if(dekat>0.&&sw<.02){kb=M.a*(1.-cu);k*=1.-.75*kb;a.w*=1.-.6*kb;}' : ''}k=max(k,cu);
  if(k>.02){float rl=smoothstep(5.,12.,d)*(1.-smoothstep(tn.x*.6,tn.x*.95,d))*(1.-smoothstep(.35,.6,-v.y))*(a.y+a.w*warni)*(1.-min(1.,cu*2.)),lm=lg-4.25;vec4 S=textureLod(butirT,q,lm-.9*tajam);float tb=.5;
   if(rl>.02){float mi=.5*log2(max(min(dot(gx,gx),dot(gy,gy)),1e-8))+9.4-4.25;lm=mix(lm,max(mi,lm-2.5),.75);vec2 ms=v.xz*min(.30*rl/max(-v.y,.02),3.2);ms*=3.4/19.;vec2 qk=vec2(q.y,-q.x)*3.4+.09*sin(q.yx*vec2(9.,13.)+1.7*sin(q*vec2(7.,5.)+1.));ms=vec2(ms.y,-ms.x);float tr=1.;for(int i=0;i<2;i++){vec4 z=textureLod(butirT,qk-ms*tr,lm+1.76);tb=smoothstep(.22,.74,z.a+(z.r-.5)*.3+(S.a-.5)*.45);if(tb>=tr){S.r=mix(S.r,z.r,.7);break;}tr-=.5;}}          // rumpun rumput dan semak di atas tanah kering, 0,3 sampai 4 m
   c*=1.+k*max(halus,dekat)*(S.r-.5)*mix(.95,.5,tajam)*vec3(1.,.96,.80);c*=1.+rl*(mix(-.27,.20,tb)+(S.r-.5)*.6);c*=1.+dekat*k*(D.r*(.40+.38*r)+(D.b*.24+D.g*.22)*(1.-r))*(1.-.1*tajam);
   // rumpun rumput bertepi tegas di sela tanah: tinggi = derau 0,25 sampai 4 m ditambah helai; bayangan pendek dari tinggi yang sama digeser ke arah matahari
   float tw=k*max(halus,dekat)*(1.-.6*rl)*(1.-min(1.,cu*2.));if(tw>.02){vec4 Z=textureLod(butirT,q+sunDir.xz/max(sunDir.y,.45)*.0125,lm-.3);float w=.04+lb*.45,b=.52+D.r*.05,tu=smoothstep(b-w,b+w,S.a*.65+S.r*.35),sh=smoothstep(b-w,b+w,Z.a*.65+Z.r*.35)*(1.-tu);
    c*=mix(vec3(1.),mix(vec3(.985,.96,.95),mix(vec3(1.08,1.07,.97),vec3(1.0,1.045,.93),r),tu)*(1.-.22*sh),tw);}
   // tebing: tanah merah-cokelat beralur tegak, rumput menjuntai dari bibir (cembung) dan menyela di lereng, kaki (cekung) lebih gelap. Menggantikan rumpun dan bayangannya di atas, jadi jumlah ambil teksturnya tidak bertambah
   if(cu>.01){vec2 h=vec2(.34,.052);vec4 G=textureGrad(butirT,Q*h,qx*h,qy*h);float ck=wil0>.5?0.:clamp((M.b-.25)*1.5,-.35,.35),e=(S.a-.5)*1.25+(S.r-.5)*.45+(G.r-.5)*.85+(r-.5)*.40-ck+.09,w=.04+lb*.7,ru=smoothstep(-w,w,e);
    vec3 tn2=mix(${m2 ? `${vg(m2.warna.tebing.map(v => v * 0.82))},${vg(m2.warna.tebing.map(v => v * 1.1))}` : 'vec3(.465,.355,.25),vec3(.57,.46,.335)'},smoothstep(.3,.7,S.b*.6+S.a*.4))*(1.+(G.b-.5)*1.1+D.b*.55+D.g*.55)*(1.-.30*max(ck,0.)/.35)*(1.-.38*smoothstep(-.28,-.02,e)*(1.-ru)),rm=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.9)*(.55+.95*G.r+D.r*.35);c=mix(c,mix(tn2,rm,ru),cu);}}
  c*=1.+${window.Bahan ? '.28*' : ''}tajam*(1.-smoothstep(.16,.42,c.g))*(D.b*.55+D.g*.5+D.r*.2)*(1.-K.g);c*=1.+dekat*((D.b*.2+D.g*.12)*(1.+1.2*tajam)*a.w*(1.-warni)+D.g*.85*K.g+(D.b*.12+D.g*.08)*(1.+tajam)*K.r+bercak*.1*(a.y+a.w));                                       // tajam: butir tanah gundul dan rumput lebih tegas sampai 25 m
${
  m2
    ? `if(kb>.02){float a1=texelFetch(kelasB,ivec2(clamp(uv,0.,.9999)*${N}.),0).b*6.2831853;vec2 u=vec2(cos(a1),sin(a1));float f=dot(P,u)+(L.r-.5)*.12+D.a*.05,s1=sin(f*6.2831853),g1=cos(f*6.2831853),w1=kb*dekat*(1.-smoothstep(.12,.40,length(vec2(dot(gx,u),dot(gy,u)))));c*=1.+w1*(-.13*s1*dot(u,sunDir.xz)/max(sunDir.y,.45)-.11*smoothstep(.2,-.9,g1)+(D.b*.40+D.g*.25)*(1.+.8*tajam));}
`
    : ''
} }else c=W.rgb;
 if(tp>${UK / 2 - 2}.){vec2 k=textureLod(kelasB,uv,2.).rg${m2 && m2.warna.cermin ? '+textureLod(kelasB,uv,4.3).rg*4.' : ''};c=mix(c,${m2 && m2.warna.cermin ? 'cerminLain(uv,tx,ty)' : 'mix(vec3(.45,.41,.27),vec3(.29,.35,.16),smoothstep(.38,.62,L.a))*(.8+.4*L.r)'},smoothstep(.05,.3,k.x+k.y)*smoothstep(${UK / 2 - 2}.,${UK / 2 + 14}.,tp));}                         // cermin di luar peta: jalan dan rel tidak ikut, diganti semak
 if(sm>.015){vec3 s=W.rgb;
  if(W.a<.4){                                                  // pematang tajam: rumput hijau cokelat, kaki lumpur basah gelap
   vec4 E=dekat<1.&&W.a<.2?(textureLod(butirT,P/11.,lg-3.46)-.5)*2.*(1.-dekat):vec4(0.);float J=W.a*4.+D.a*.11+D.r*.09+E.a*.16,nk=M.b*.5+D.a*.012,p=max(1.-smoothstep(.39-.5*lb,.46+.5*lb,J),smoothstep(.07,.115,nk)*dekat),kaki=max(1.-smoothstep(.56,.80+lb,J),smoothstep(.008,.03,nk)*dekat);
   s=mix(s,kakiPematang(s,D,A.x*dekat),kaki*mix(.6,.92,A.x*dekat));A.x*=1.-smoothstep(.004,.022,nk)*dekat;s=mix(s,pematang(s,smoothstep(-.35,.5,D.a*1.2+bercak*.8+E.a),D,E),p*(.55+.45*dekat));pem=p;
  }
  s=mix(s,vec3(.27,.255,.14)*(1.+D.b*.5+D.r*.35),.40*(1.-smoothstep(9.,24.,d))*(1.-pem)*(1.-.6*A.x));A.xy*=1.-pem;s*=(1.-.25*pem*max(udHadap(v),0.))*ragamSawah(A,L,1.,pem);c=mix(c,s,sm);
 }
 if(dekat>0.){liar=K.a*sm*dekat;tahap=mix(tahap,K.b,dekat);
  c*=1.+D.r*liar*.3;
  if(A.x+A.w>.02){vec4 k=textureLod(riakT,P/3.1,tnLb+6.37)*2.-1.;vec2 e=(k.xy*cos(tn.w)+k.zw*sin(tn.w))*(A.w>A.x?.05:mix(.014,.06,smoothstep(.35,.7,L.a+L.r*.2-.1)));n=normalize(vec3(e.x,1.,e.y));}
  vec3 m=vec3(M.r*2.-1.,0.,M.g*2.-1.);m.y=sqrt(max(1.-dot(m,m),.04));c*=1.+dekat*(1.-sm)*(${m2 ? '' : '.36*(clamp(dot(m,sunDir)/sunDir.y,.45,1.5)-1.)'}-.3*(M.b-.25)*step(.25,M.b));if(pem*sm>0.)c*=1.+pem*sm*dekat*.55*(clamp(dot(m,sunDir)/sunDir.y,.3,1.4)-1.);
 }
 // rumpun padi dalam baris. Hanya diambil selama barisnya masih lebih lebar dari titik layar
 vec2 gb=vec2(dot(gx,baris.xy),dot(gy,baris.xy));float g2=dot(gb,gb);if(g2<.5&&A.x+A.y>.02){
  vec2 al=vec2(-baris.y,baris.x)*${BARIS / PETAK_PADI[0]};vec3 q=textureGrad(padiT,vec2(dot(P,al),barisPadi(P,baris.xy)/${PETAK_PADI[1]}.),vec2(dot(gx,al),gb.x/${PETAK_PADI[1]}.)*.75,vec2(dot(gy,al),gb.y/${PETAK_PADI[1]}.)*.75).rgb;
  float f=(1.-smoothstep(.2,.5,g2))*(1.-(1.-smoothstep(10.,22.,d))*(1.-smoothstep(.25,.55,-v.y)))*mix(1.,mix(.22,1.,smoothstep(.06,.34,-v.y)),A.x),h=mix(.8,1.6,smoothstep(.0,.45,tahap))*(1.+.5*bercak)*(1.25+.35*v.y),k=min(q.r*h,1.),kr=padi.x*h;vec3 daun=c*.3+vec3(.085,.19,.015),air=max((c-daun*padi.y*h)/(1.-kr),c*.6);air=mix(air,vec3(dot(air,vec3(.3,.6,.1)))*vec3(1.02,1.,.93),.4);
  c=mix(c,(A.x*(air*(1.-k)+daun*min(q.g*h,1.))+A.y*c*(.42+.58*q.b/padi.z)+c*max(0.,1.-A.x-A.y)),f*(1.-.5*liar));buka=mix(1.,(1.-k)/(1.-kr),f);
 }
 genang=A.x*smoothstep(-.06,.26,A.x-.42+(L.a-.5)*.9+D.a*.05);air=A.w;
 }else{vec4 B=textureGrad(tanahT,uv,tx,ty);c=B.rgb;air=max(B.a*5.-4.,0.);sm=min(B.a*3.33,1.);genang=clamp(B.a*2.-.6,0.,1.)*(1.-air);if(tp>${UK / 2 - 2}.){vec2 k=textureLod(kelasB,uv,2.).rg${m2 && m2.warna.cermin ? '+textureLod(kelasB,uv,4.3).rg*4.' : ''};c=mix(c,${m2 && m2.warna.cermin ? 'cerminLain(uv,tx,ty)' : 'vec3(.37,.38,.215)'},smoothstep(.05,.3,k.x+k.y)*smoothstep(${UK / 2 - 2}.,${UK / 2 + 14}.,tp));}}                                                             // jauh: satu ambil tekstur
 {float hj=max(c.g-max(c.r,c.b)-.075,0.)*sm*(1.-pem);c+=vec3(.08,-.20,.04)*hj;} // padi muda: hijau yang paling jenuh ditahan sedikit
 ${KERAS && 'float krs=textureLod(kelasB,uv,max(tnLb,0.)).r;krs=smoothstep(.35,.65,krs);'}${FOTO_TANAH_DEKAT()}c=tnSinar(max(c,0.)*tn.z*(1.-.14*max(udHadap(v),0.)),vP,d,sm*sm*smoothstep(70.,140.,d),tm);                       // melawan matahari yang terlihat sisi teduhnya
 // pantulan langit di air, hanya di sela rumpun: makin miring dan makin ke arah matahari makin kuat, pada sudut sangat miring tertutup batang padi. Warna foto digelapkan dulu supaya rata-ratanya kembali ke foto
 // Dihitung di ruang kuadrat (mendekati cahaya sebenarnya), jadi pantulan 4 % pun terlihat di atas lumpur gelap. Selaput air pecah oleh gundukan lumpur: genang = bagian yang benar-benar berair
 if(genang+air>.03){float s=max(-v.y,.02),f=clamp(-dot(v,n),.02,1.),q=1.-f,F=q*q,g=air+genang*exp(-.17*sqrt(1.-s*s)/s)*buka;F=(.025+.975*F*F*q)*g;c*=1.-.12*genang*min(buka,1.);
  if(F>.004){vec3 r=reflect(v,n);r.y=abs(r.y);float h=max(udHadap(r),0.),k=max(dot(r,sunDir),0.);k*=k;k*=k;k*=k;k*=k;k*=k;k*=k;
  vec3 R=awanPantul(langit(r),r)*mix(vec3(.62,.66,.58),vec3(1.),smoothstep(.0,.07+.3*becek,r.y));
#ifdef CAHAYA
  if(d<260.&&r.y<.5){float tt=0.,js=0.,l=4.;for(int i=0;i<3;i++){vec3 q=vP+r*l;float y=textureLod(caLangit,q.xz*caB.x+.5,float(i)).w+caA.z-q.y,t=smoothstep(.0,.6+l*.05,y);if(t>tt){tt=t;js=l;}l*=4.6;}
   tt*=1.-smoothstep(180.,260.,d);R=mix(R,mix(udWarna(udHadap(r),1.),${vg(RP ? RP.bukit.map(v => v * 0.62) : [0.17, 0.2, 0.15])},exp(-js*haze*1.6)),tt*.92);}
#endif
  F=min(F*(1.+1.6*h*h),.80);c=sqrt(c*c*(1.-F)+R*R*F*(1.+.2*h*h)+k*(.12+k*k)*.9*tm*g*vec3(1.,.96,.88));}}
 }
 if(ld>0.){vec2 pj=P;${bk ? 'vec2 mr=abs(vMiring);if(max(mr.x,mr.y)>.3)pj-=(mr.x>mr.y?vec2(sign(vMiring.x),0.):vec2(0.,sign(vMiring.y)))*vP.y*.6;' : ''}vec3 q=dataran(pj,v.xz/max(length(v.xz),.001),d,max(${bk ? 'max(eye.y-vP.y,d*.55)' : 'eye.y-vP.y'},1.),px);${bk ? 'vec3 nl=normalize(vec3(vMiring.x,1.,vMiring.y));q*=mix(1.,clamp((max(dot(nl,sunDir),0.)+.36)/(sunDir.y+.36),.62,1.35),.85);' : ''}
  float dl=1.-smoothstep(45.,110.,d);if(dl>.01){vec3 ds=abs(gn);vec2 pl2=ds.y>.8*length(gn)?P:ds.x>ds.z?vec2(P.y,vP.y*1.2+P.x*.5):vec2(P.x,vP.y*1.2+P.y*.5);float lh=log2(max(lb,1e-5));vec4 b1=textureLod(butirT,P/23.,max(lh+5.5,0.));
   q*=mix(vec3(1.),mix(vec3(1.20,1.12,1.02),vec3(1.02,1.08,.99),smoothstep(.36,.64,b1.a))*(1.+(b1.r-.5)*.55),dl);${window.Bahan ? `vec4 f=textureLod(bahanT,vec3(pl2*.36,${Bahan.L.rumput}.),max(lh+8.6,0.));q*=mix(vec3(1.),mix(vec3(1.),bhWarna(f),.5)*(1.+.9*(f.a-.43)),dl);` : ''}}
#ifdef CAHAYA
  q*=mix(mix(.62,1.,caAwan(P-caA.xy*(vP.y-caA.z))),1.,smoothstep(700.,${JAUH_[1]}.,R));
#endif
  c=mix(c,q,ld);}
 c=udara(c,vP);if(R>${JAUH_[0]}.)c=mix(c,latar(v,px),smoothstep(${JAUH_[0]}.,${JAUH_[1]}.,R));
 gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}
#endif
`;
};

const LVERT = `precision highp float;attribute vec3 position;uniform mat4 view,projection;varying vec3 vA;
void main(){float s=projection[2][3];vA=transpose(mat3(view))*vec3((position.xy-s*projection[2].xy)/vec2(projection[0][0],projection[1][1]),s);gl_Position=vec4(position.xy,1.,1.);}`;
const LFRAG = `precision highp float;varying vec3 vA;
${GLSL_SERAGAM}${GLSL_UDARA}${GLSL_AWAN}${GLSL_LATAR}
void main(){vec3 v=normalize(vA);float x=length(dFdx(v));vec4 o=vec4(0.);if(v.y<.15)o=latarDi(v,x);vec3 c=o.rgb;
 if(o.a<.995){vec3 l=langit(v);if(v.y>-.02)l=berawan(mix(l,vec3(1.),smoothstep(.99978,.99992,dot(v,sunDir))*udaraArah),v);c+=l*(1.-o.a);}
 gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`;
function riak(n = 256) {
  // kemiringan riak air 3,1 m per ulangan: RG dan BA beda fase seperempat, dicampur menurut waktu jadi bergerak
  const D = new Uint8Array(n * n * 4),
    F = [0, 1, 2, 3].map(() => new Float32Array(n * n)),
    r = acak(23);
  for (let g = 0; g < 26; g++) {
    const a = r() * 6.283,
      k = 5 + r() * 26,
      kx = Math.round(Math.cos(a) * k),
      ky = Math.round(Math.sin(a) * k),
      f = r() * 6.283,
      l = Math.hypot(kx, ky) || 1,
      w = 1 / Math.sqrt(l);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        const t = (6.2831853 * (kx * x + ky * y)) / n + f,
          c = Math.cos(t) * w,
          s = Math.sin(t) * w;
        F[0][i] += (c * kx) / l;
        F[1][i] += (c * ky) / l;
        F[2][i] += (s * kx) / l;
        F[3][i] += (s * ky) / l;
      }
  }
  F.forEach((f, i) => kemas(f, i, D, 0.2));
  return D;
}

export {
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
};
