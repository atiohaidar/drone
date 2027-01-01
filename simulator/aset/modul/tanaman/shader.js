// Shader pohon jauh, padi, dan rumput, serta tetapannya.
import { ATLAS } from './data.js';
import { JENIS, IDX } from './jenis.js';

const S = 3072,
  BIL = 16,
  KS = 10,
  LB = 4 + KS; // sisi atlas (letak potongan); 16 angka per instance; sudut segi luar; lebar tabel
let ST = S; // lebar atlas yang benar-benar dimuat, untuk memilih tingkat kecil tekstur
const aturLebarAtlas = v => {
  ST = v;
};

// ---------- shader ----------
// Foto sudah berupa warna layar, jadi cahaya tambahan dibuat lembut dan kabut dicampur di warna layar, rumus dan nama uniform sesuai KONTRAK.
// Tingkat kecil tekstur dihitung di vertex (lembar selalu menghadap kamera), jadi cukup textureLod: satu ambil murah tanpa turunan dan tanpa anisotropi.
// slot = data tiap pohon yang sedang memakai model 3D: x terlihat 0..1 (pudar berbasis waktu), y tinggi pusat tajuk, z setengah tinggi tajuk (negatif = pohon rapat, kakinya gelap), w setengah lebar tajuk (negatif = ilalang)
const NS = 128,
  LAMA = 0.65,
  LAMA_G = 1.1; // jatah pohon 3D ke segala arah; lama pudar pohon dan gerombol, detik
const UMUM = `#define NS ${NS}
precision highp float;
uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,cahaya,terang,fokus;uniform float time,angin,jam;uniform vec4 slot[NS];
float hembus(vec2 p){float a=sin(dot(p,vec2(.11,.07))-time*.9),b=sin(dot(p,vec2(-.05,.17))-time*.63+1.7);return .45+.55*max(a*.6+b*.5,-.6);}
float fase(float cap,float lama){float p=clamp((jam-abs(cap))/lama,0.,1.);return cap<0.?1.-p:p;}
float jernih(vec3 p){float d=length(p-eye);return exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.))));}`;
// Cahaya (cahaya.js) boleh tidak ada: cadangan ini membuat semuanya terang penuh. teduhPohon: r = meter ke arah matahari supaya tajuk tidak menggelapkan dirinya sendiri.
// lawan = 0..1 kamera melihat ke arah matahari (v = arah dari benda ke mata); daun di pucuk lalu tembus cahaya kuning kehijauan dan sisi dalam lebih gelap kebiruan.
const teduhGL = () =>
  `\n#define TEMBUS vec3(${window.Suasana && Suasana.arah[1] < 0.5 ? '1.24,1.17,.92' : '1.08,1.10,.92'})\n` +
  (window.Cahaya
    ? Cahaya.GLSL_INTI
    : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caRimbun(vec3 p,float r){return 1.;}float caBuka(vec3 p){return 1.;}vec3 caKali(float t,float l){return vec3(1.);}') +
  `
#define NADA_DEKAT vec3(.98,1.,.93)
#define NADA_JAUH ${window.Suasana && Suasana.nama === 'asli' ? 'vec3(.87,.90,1.03)' : 'vec3(1.,1.01,.98)'}
vec3 teduhPohon(vec3 p,float r){float t=caRimbun(p,r);return caKali(t,mix(1.,caBuka(p),.6))+vec3(.17,.18,.11)*(1.-t);}
float lawan(vec3 v){return smoothstep(.05,.62,-dot(v,sunDir));}
vec3 tembusDaun(float l,float pucuk){return mix(vec3(1.),mix(vec3(.84,.87,.84),TEMBUS,pucuk*pucuk),l);}
// SATU rumus cahaya tajuk untuk gambar jauh dan pohon 3D: n = arah permukaan tajuk (membulat mengikuti tajuk, bukan per gugus), jadi keduanya sama terang di titik yang sama
vec3 tajuk(vec3 n,float rapat,vec3 pd){return max(1.+cahaya*(dot(n,sunDir)*1.25-.50),0.)*mix(mix(.74,.42,rapat),1.04,smoothstep(-1.,.42,n.y))*tembusDaun(lawan(pd),smoothstep(-.15,1.,n.y));}
vec3 udaraDaun(float jarak){return mix(NADA_DEKAT,NADA_JAUH,smoothstep(60.,420.,jarak));}
`;
// foto agak rata: gelap di sela daun ditambah, ujung daun yang kena cahaya dinaikkan sedikit
const DALAM = 'vec3 dalam3(vec3 c){return c*min(.80+.62*dot(c,vec3(.3,.55,.15)),1.12);}';
// makin kecil tekstur yang dipakai makin rata gumpalan daunnya, jadi beda gelap terangnya dikembalikan menurut tingkat kecil tekstur. Rata-ratanya tetap
const DALAM_JAUH =
  'vec3 dalamJ(vec3 c,float L,float l){float k=clamp(l*.6,0.,1.);return c*clamp(.86-.34*k+(.45+1.05*k)*L,.3,1.04);}';
// tepi daun: alpha ditajamkan selebar satu piksel; dipakai alpha-to-coverage bila MSAA menyala, kalau tidak dibuang di .5
// memudar = daun menipis mengikuti gelap terang fotonya sendiri, bukan titik-titik saringan di layar
const TEPI = `precision highp float;uniform sampler2D atlas;uniform float lembut;
float pudar(float a,float k,vec3 t){if(k>=1.)return a;float g=1.-smoothstep(.04,.5,dot(t,vec3(.3,.55,.15)));k=k*1.2-.1;if(lembut<.5){if(g>=k)discard;return a;}a=min(a,clamp((k-g)*5.+.5,0.,1.));if(a<.06)discard;return a;}
float tepi(float a,float px){a*=1.+min(px*.06,.55);if(lembut>.5){a=clamp((a-.5)/max(fwidth(a),.08)+.5,0.,1.);if(a<.06)discard;return a;}if(a<.5)discard;return 1.;}`;
const TABEL = `uniform highp sampler2D tabel;vec4 tb(int k,int b){return texelFetch(tabel,ivec2(k,b),0);}`;

// foto jauh yang diperbesar melewati titiknya (kira-kira 20 sampai 55 m) diberi corak daun kecil dari potongan `rinci`: x,y letak, z kuat, w tingkat kecil tekstur
const KR = ATLAS.rinci,
  LEBAR_RINCI = 1.3,
  RINCI = `varying highp vec4 vD;float rinci(){if(vD.z<=0.)return 0.;vec2 q=abs(fract(vD.xy*.5)*2.-1.);return (textureLod(atlas,vec2(${((KR.x + 0.5) / S).toFixed(6)},${((KR.y + 0.5) / S).toFixed(6)})+q*vec2(${((KR.w - 1) / S).toFixed(6)},${((KR.h - 1) / S).toFixed(6)}),vD.w).r-.5)*vD.z;}`;
// pohon jauh dan gerombol. world0 kaki+skala, world1 warna+baris tabel, world2 acak, tanda (1 balik, 2 polos, 4 rapat, 8 tanpa corak daun, 64 gerombol di bukit), lebar, batas jarak; world3 = saat berganti ke 3D (positif) atau kembali ke gambar (negatif), putaran pohon, saat gerombol dibuka (positif) atau ditutup (negatif), cara (0 sendiri, 1 anggota, 2 gerombol, 3 gerombol tetap)
// position.x = nomor sudut, position.y = 0 segi luar, 1 inti, 2 pusat. Saat memudar atau berganti sudut pandang inti mengecil jadi titik dan lembar tepi menutup semuanya.
const jauhVS = inti => `${inti ? '#define INTI\n#define ISI .72\n' : ''}#define LAMA ${LAMA}
#define LAMA_G ${LAMA_G}
${UMUM}${teduhGL()}${TABEL}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;uniform float tajam;varying vec4 vU;varying vec4 vQ;varying vec3 vT;varying vec3 vS;varying vec3 vL;varying highp vec4 vD;
#define LEBAR ((fract(world2.x*37.)-.25)*.56)
#define TINGGI(h) clamp((h)*2.4-1.4,-1.,1.)
vec3 ukur(vec4 A){return vec3(A.x,A.y,A.y*.5);}
void main(){gl_Position=vec4(2.,2.,2.,1.);vec3 c=world0.xyz;float s=world0.w,cara=world3.w,lb=world2.z;int id=int(world1.w+.5),fl=int(world2.y+.5);bool rapat=(fl&4)==4;float sg=(fl&1)==1?-1.:1.;
vec3 d=eye-(c+vec3(0.,3.*s,0.));float jarak=length(d),p0=cara>1.5?0.:fase(world3.x,LAMA),k=1.-smoothstep(.55,1.,p0),maju=1.-smoothstep(0.,.3,p0);
#ifdef INTI
// pohon 3D: isi tajuk, bidang padat hijau tua di tengah yang menghadap kamera. Celah di antara gugus daun jadi hijau, bukan langit atau hitam, dan gugus di baliknya tidak perlu digambar
if(p0>=.5){vec4 P=tb(3,id+1),Q=tb(3,id+2);if(P.w<=0.)return;float a=P.w*s*lb,b=Q.z*s,cp=cos(world3.y),sp=sin(world3.y),cz=tb(3,id).w;vec3 e2=c+vec3((Q.w*cp-cz*sp)*lb,P.z,(Q.w*sp+cz*cp)*lb)*s,v=eye-e2;float j=length(v),sc=smoothstep(a*.8,a*1.5,j);if(sc<=0.)return;v/=j;vec3 r=normalize(vec3(v.z,0.,-v.x)+vec3(1e-4,0.,0.)),u=cross(v,r);
float g=position.x*.62831853;vec2 o=position.y>1.5?vec2(0.):vec2(cos(g),sin(g));vec3 p=e2-v*.25*a+(r*o.x*a+u*o.y*sqrt(b*b*(1.-v.y*v.y)+a*a*v.y*v.y))*sc;vec4 K=tb(0,id+1);float f=jernih(p);vec3 n=normalize(r*o.x+u*o.y+v*.75);
vU=vec4(K.xy+(P.xy+o*vec2(.24,-.24))*K.zw,0.,0.);vQ=vec4(0.);vD=vec4(0.);vS=vec3(0.,1.,1.-f);vL=vec3(max(log2(${ST}.*K.z*.24*j/(fokus*a)),0.),0.,1.);vT=world1.xyz*tb(2,id+1).rgb*terang*ISI*tajuk(n,rapat?1.:0.,v)*udaraDaun(j)*teduhPohon(p,a*1.6+1.)*f;gl_Position=viewProjection*vec4(p,1.);return;}
#endif
{float bt=world2.w*(.86+.28*fract(world2.x*71.));k*=1.-smoothstep(bt*.58,bt,jarak);}
if(cara>.5&&cara<2.5){float e=fase(world3.z,LAMA_G);k*=cara<1.5?smoothstep(0.,.55,e):1.-smoothstep(.45,1.,e);}if(k<=0.)return;
vec3 pd=d/jarak;float e=asin(clamp(pd.y,-1.,1.))*57.29578+(world2.x-.5)*7.;
// dua pandangan yang bertetangga: samping -> serong -> tegak
bool bebas=(fl&62)==0&&cara<1.5;float m=0.,a2=0.;int va=id,vb=id+1;if(a2>0.){va=id+1;vb=id+2;m=a2;}bool alas=(fl&48)>0;if(cara>1.5){va=vb=id;m=0.;}
bool campur=m>0.&&m<1.;int v=m>=1.?vb:va,i=int(position.x+.5);
#ifdef INTI
if(k<1.||campur||tb(2,v).w<.5)return;
#endif
vec4 A=tb(1,va),B=tb(1,vb),ka=tb(0,va),kb=tb(0,vb);vec3 ua=ukur(A),ub=ukur(B);float kk=rapat?tb(1,id).w*smoothstep(45.,110.,jarak):0.,y0=mix(A.z,B.z,m)-kk*tb(1,id).y;vec2 q,w;
if(campur){float g=float(i)*${(6.2831853 / KS).toFixed(6)};vec2 o=vec2(cos(g),sin(g));o*=min(1./max(abs(o.x),abs(o.y)),1.22);if(position.y>.5)o=vec2(0.);float at=max(ua.z,ub.z),bw=min(ua.z-ua.y*(1.-(va==id?kk:0.)),ub.z-ub.y);w=vec2(o.x*max(ua.x,ub.x)*.5,mix(bw,at,o.y*.5+.5));}
else{vec4 P=tb(4+i,v);q=position.y<.5?P.xy:position.y>1.5||k<1.?tb(3,v).xy:P.zw;if(v==id)q.y=min(q.y,1.-kk);vec3 uv=m>=1.?ub:ua;w=vec2((q.x-.5)*uv.x*sg,uv.z-q.y*uv.y);}
vec3 r=normalize(vec3(pd.z,0.,-pd.x)+vec3(1e-4,0.,0.)),u=cross(pd,r);vec3 uk=m<.5?ua:ub;vec2 n2=vec2(w.x/uk.x,(w.y-uk.z)/uk.y+.5)*2.;
// gerombol di medan berbukit (tanda 64) dilihat dari atas: gambarnya tampak samping yang lebar, jadi kalau selalu menghadap kamera semuanya berjajar melingkari kamera. Makin tegak dilihat, makin mengikuti arah acak yang tetap di dunia, setinggi lebarnya, dan rebah setinggi tajuk
float at=(fl&64)==64?smoothstep(14.,46.,e):0.;if(at>0.){float az=world2.x*6.2831853-atan(pd.x,pd.z);az=(az-6.2831853*floor(az/6.2831853+.5))*at;vec3 r0=r;r=r0*cos(az)+u*sin(az);u=(u*cos(az)-r0*sin(az))*mix(1.,clamp(.8*uk.x*lb/uk.y,1.,4.),at);c.y+=5.5*s*at;}
// pohon sendirian memakai pandangan samping (berbatang) sampai 30 derajat; bagian bawahnya dipendekkan supaya kakinya tetap di tanah. lx = bentuk tajuk tiap pohon: melebar ke atas seperti payung atau meruncing
vec2 w0=w;float lx=1.;if((fl&58)==0&&cara<1.5)lx+=LEBAR*TINGGI((y0+w.y)/tb(1,id).y)*(1.-smoothstep(48.,57.,e));if(bebas&&va==id&&w.y<0.)w.y*=mix(length(pd.xz),1.,m);
vec3 p=c+vec3(0.,y0*s,0.)+(r*w.x*lb*lx+u*w.y)*s;if(cara<1.5)p+=r*mix(va==id?tb(3,id).z:tb(1,va).w,vb==id?tb(3,id).z:tb(1,vb).w,m)*sg*lb*s;w=w0;float ay=max(n2.y*.5+.5,0.);if(cara<1.5)p+=r*sin(time*1.1+c.x*.31+c.z*.23)*angin*.10*ay*ay*s;
vQ=vec4(w.x*sg/ua.x+.5,(ua.z-w.y)/ua.y,w.x*sg/ub.x+.5,(ub.z-w.y)/ub.y);vU=vec4(ka.xy+vQ.xy*ka.zw,kb.xy+vQ.zw*kb.zw);
float fk=${ST}.*jarak/(fokus*s);vec2 pa=fk*sqrt(vec2(ka.z/(ua.x*lb)*ka.w/ua.y,kb.z/(ub.x*lb)*kb.w/ub.y));vL=vec3(max(log2(pa*tajam),0.),1.414*(m>=1.?pa.y:pa.x));if(m>=1.){vU.xy=vU.zw;vL.x=vL.y;}vL.y=campur?vL.y:alas&&(fl&32)==0&&v<id+2?-1.:(fl&10)>0?0.:mix(4.,11.,fract(world2.x*53.))*clamp(.25+vL.x,.25,1.);
float lr=log2(${(KR.w / LEBAR_RINCI).toFixed(1)}*jarak/fokus);vD=vec4((w*vec2(lb,1.)*s+c.xz)/${LEBAR_RINCI},(fl&10)>0||cara>1.5?0.:1.-smoothstep(1.,2.2,lr),max(lr,0.));
vec3 n=normalize(r*n2.x*1.1+u*n2.y*.9+pd*.55+vec3(0.,.15,0.));float g=smoothstep(-1.05,.35,n2.y+.25*m),lw=lawan(pd);vec3 w1=world1.xyz*mix(tb(2,va).rgb,tb(2,vb).rgb,m)*terang;
vT=(cara<1.5&&(fl&34)==0)?w1*tajuk(n,rapat?1.:0.,pd)*(alas?mix(.62,1.,g):1.)*udaraDaun(jarak):w1*max(1.+cahaya*(cara>1.5?dot(n,sunDir)*.75-.25:dot(n,sunDir)*1.25-.50),(fl&32)==32?.94:0.)*(cara>1.5?mix(.80,1.05,g):(fl&32)==32?mix(.80,1.,g):mix(.84,1.02,g))*tembusDaun(lw*(id>=${IDX.kering * 3}&&id<${(IDX.kering + JENIS.kering.nv) * 3}?.35:1.),smoothstep(-.15,1.,n2.y))*udaraDaun(jarak);
vT*=teduhPohon(alas?p+vec3(0.,.8,0.):p,(cara>1.5?7.:B.x*.62)*s+1.);float f=jernih(p);vT*=f;vS=vec3(campur?m:0.,k,1.-f);
// kedalaman digeser sedikit ke arah kamera supaya kaki tajuk tidak terpotong lereng
gl_Position=viewProjection*vec4(p,1.);vec4 z=viewProjection*vec4(p+pd*maju*min((cara>1.5?5.:B.x*.2)*s,jarak*.3),1.);gl_Position.z=z.z/z.w*gl_Position.w;}`;
const jauhFS = `${TEPI}${RINCI}${DALAM_JAUH}uniform vec3 kabut;varying vec4 vU;varying vec4 vQ;varying vec3 vT;varying vec3 vS;varying vec3 vL;
float dalam(vec2 q){vec2 e=step(abs(q-.5),vec2(.5));return e.x*e.y;}
#define AMBIL2 (vS.x<=0.?1.:2.)
void main(){vec4 t=textureLod(atlas,vU.xy,vL.x);float L=dot(t.rgb,vec3(.3,.55,.15)),a,m=vS.x,rc=rinci();if(m<=0.||m>=1.){if(vL.y<0.)t.a*=clamp((.95-vQ.y)*3.4+(dot(t.rgb,vec3(.8))-.28)*1.8,0.,1.);else t.a=clamp(t.a+t.a*(1.-t.a)*(L-.25)*vL.y,0.,1.);a=tepi(t.a+rc*4.*t.a*(1.-t.a),vL.z);}
else{vec4 q=textureLod(atlas,vU.zw,vL.y);t.a=clamp(t.a*dalam(vQ.xy)*2.2*(1.-m),0.,1.);q.a=clamp(q.a*dalam(vQ.zw)*2.2*m,0.,1.);a=max(t.a,q.a);t.rgb=(t.rgb*t.a*(1.-m)+q.rgb*q.a*m)/max(t.a*(1.-m)+q.a*m,.001);if(a<(lembut>.5?.12:.5))discard;L=dot(t.rgb,vec3(.3,.55,.15));if(lembut<.5)a=1.;}
gl_FragColor=vec4(dalamJ(t.rgb,L,vL.x)*(1.+rc*1.7)*vT+kabut*vS.z,pudar(a,vS.y,t.rgb));}`;
const intiFS = `precision highp float;uniform sampler2D atlas;uniform vec3 kabut;varying vec4 vU;varying vec3 vT;varying vec3 vS;varying vec3 vL;${RINCI}${DALAM_JAUH}void main(){vec3 c=textureLod(atlas,vU.xy,vL.x).rgb;gl_FragColor=vec4(dalamJ(c,dot(c,vec3(.3,.55,.15)),vL.x)*(1.+rinci()*1.7)*vT+kabut*vS.z,1.);}`;

// kartu gumpalan daun: selalu menghadap kamera di pusatnya sendiri, bentuknya segi luar potongan foto
// world0 pusat+setengah lebar, world1 arah luar+teduh, world2 warna+perbandingan tinggi, world3 pohon xyz + nomor kotak + 64*urutan jarang (pecahan = putaran)
// world3 = pusat tajuk x, kaki y, pusat tajuk z, nomor kotak + putaran. world2.w = perbandingan tinggi + 8 x nomor slot (negatif = dibalik)
const kartuVS = brs => `${UMUM}${teduhGL()}${TABEL}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec2 vU;varying vec3 vT;varying vec4 vK;
void main(){gl_Position=vec4(2.,2.,2.,1.);float bs=abs(world2.w),sl=floor(bs/8.);vec4 D=slot[int(sl+.5)];if(D.x<=0.)return;bs-=sl*8.;vec3 c=world0.xyz;float s=world0.w,f=floor(world3.w),a=(world3.w-f)*2.-1.;int b=${brs}+int(f+.5);vec4 kk=tb(0,b);
c+=vec3(sin(time*1.3+c.x*.4+c.y*.5),0.,cos(time*1.1+c.z*.4+c.y*.3))*angin*.035*max(c.y-world3.y+1.,0.)*hembus(world3.xz);
vec3 d=eye-c;float jk=length(d),k=D.x*smoothstep(.45,1.3,jk);if(k<=0.)return;d/=jk;vec3 r=normalize(vec3(d.z,0.,-d.x)+vec3(1e-4,0.,0.)),u=cross(d,r);a+=sin(time*2.3+c.x*1.7+c.z*1.3+c.y)*.045*angin*hembus(c.xz);float ca=cos(a),sa=sin(a);vec2 z=tb(4+int(position.x+.5),b).xy,q=vec2((z.x-.5)*(world2.w<0.?-2.:2.),(1.-2.*z.y)*bs);
vec2 w=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca)*s;vec3 p=c+r*w.x+u*w.y;vU=kk.xy+z*kk.zw;float px=${ST}.*kk.z*.5*jk/(s*fokus),wt=abs(D.w),jp=distance(eye,vec3(world3.x,D.y,world3.z));vec3 pd=(eye-vec3(world3.x,D.y,world3.z))/jp;
// cahaya: permukaan tajuk yang membulat, sama dengan gambar jauhnya; tiap gugus hanya sedikit lebih gelap kalau letaknya di lekukan (world1.w)
vec3 n=normalize((p-vec3(world3.x,D.y,world3.z))/vec3(wt,abs(D.z),wt)+world1.xyz*.45+vec3(0.,.12,0.));
vT=world2.rgb*world1.w*terang*(D.w<0.?vec3(mix(.76,.96,smoothstep(-1.,.4,n.y))):tajuk(n,D.z<0.?1.:0.,pd))*udaraDaun(jp)*teduhPohon(D.w<0.?p+vec3(0.,.8,0.):p,wt*1.24+1.);
float kb=jernih(p);vT*=kb;vK=vec4(k,1.-kb,max(log2(px)-.4,0.),1.414*px);gl_Position=viewProjection*vec4(p,1.);}`;
const kartuFS = `${TEPI}${DALAM}uniform vec3 kabut;varying vec2 vU;varying vec3 vT;varying vec4 vK;
void main(){vec4 t=textureLod(atlas,vU,vK.z);float a=tepi(t.a,vK.w);gl_FragColor=vec4(dalam3(t.rgb)*vT+kabut*vK.y,pudar(a,vK.x,t.rgb));}`;

// daun panjang (pisang, kelapa): pita 3x9 yang dilengkungkan di shader, cahaya dihitung di tiap sudut
// world0 pangkal+panjang, world1 arah, sudut naik, lengkung, setengah lebar, world2 warna + lipatan (+2 = nyiur) + 8 x nomor slot, world3 pohon xyz + nomor kotak
const daunVS = brs => `${UMUM}${teduhGL()}${TABEL}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec2 vU;varying vec3 vT,vG;varying float vK;varying vec4 vS;
void main(){gl_Position=vec4(2.,2.,2.,1.);float sl=floor(world2.w/8.),lw2=world2.w-sl*8.,k=slot[int(sl+.5)].x;if(k<=0.)return;
float f=floor(world3.w),nyiur=step(1.5,lw2),t=position.y,x=position.x,L=world0.w,yaw=world1.x,e0=world1.y,le=world1.z,B=world1.w*1.12;yaw+=sin(time*.9+world0.x+world0.z)*.05*angin*t;le+=sin(time*1.3+world0.x*2.)*.07*angin;
le=abs(le)<.02?.02:le;float th=e0-le*t;vec2 c=vec2(sin(e0)-sin(th),cos(th)-cos(e0))*L/le;vec3 h=vec3(cos(yaw),0.,sin(yaw)),sd=vec3(-h.z,0.,h.x),n=-h*sin(th)+vec3(0.,cos(th),0.);
float lip=fract(lw2)*1.5*(nyiur>.5?1.:.35+.9*t);float w=nyiur>.5?B:B*mix(.06,1.,smoothstep(.07,.2,t))*(1.-.82*smoothstep(.62,1.,t)*smoothstep(.62,1.,t));
vec3 p=world0.xyz+h*c.x+vec3(0.,c.y,0.)+(sd*x*cos(lip)-n*abs(x)*sin(lip))*w;p+=n*sin(t*23.+world0.x*9.)*abs(x)*.035*L*.2;
vec4 kk=tb(0,${brs}+int(f+.5));float bl=fract(world3.w)>.25?1.:-1.;vU=kk.xy+vec2(x*bl*.5+.5,nyiur>.5?t:clamp((t-.1)/.9,0.,1.))*kk.zw;n=normalize(n*cos(lip)+sd*x*sin(lip));
vec3 v=normalize(eye-p);float s=dot(n,sunDir),q=dot(n,v),tembus=smoothstep(.02,-.02,s*q),kb=jernih(p);
vT=world2.rgb*terang*.86*mix(.72,1.,smoothstep(0.,.35,t))*(1.+cahaya*(abs(s)*.75-.3))*mix(vec3(1.),vec3(1.02,1.12,.80),tembus*smoothstep(.1,.8,abs(s))*.85)*teduhPohon(p,4.)*kb;vG=vec3(.075,.085,.08)*pow(max(dot(reflect(-sunDir,n*sign(q)),v),0.),12.)*(1.-tembus)*kb+kabut*(1.-kb);vK=k;vS=vec4(x*B,t*L,nyiur>.5?0.:1.-smoothstep(4.,16.,distance(eye,p)),fract(world0.x*3.1+world0.z*1.7+yaw));gl_Position=viewProjection*vec4(p,1.);}`;
// vS = letak di daun pisang dalam meter (menyamping dari tulang, sepanjang tulang), dekat 0..1, acak per daun. Fotonya hanya beberapa milimeter sampai sentimeter per titik, jadi dari dekat tulang daun, serat sejajar, dan lipatannya digambar di sini
const daunFS = `${TEPI}varying vec2 vU;varying vec3 vT,vG;varying float vK;varying vec4 vS;
float nd(float x){float i=floor(x),f=x-i;f*=f*(3.-2.*f);return mix(fract(sin(i*12.9898+4.1)*43758.5),fract(sin(i*12.9898+16.9898+.1)*43758.5),f);}
void main(){vec4 t=texture2D(atlas,vU,-.4);float a=tepi(t.a,1.);if(vS.z>.01){float u=abs(vS.x),sisi=vS.x>0.?17.:0.,r=vS.y-u*.30-u*u*.35+sisi+vS.w*9.,px=max(fwidth(r),fwidth(vS.y)),h1=1.-smoothstep(.10,.35,px*28.),h2=1.-smoothstep(.10,.40,px*105.),h3=1.-smoothstep(.10,.40,px*330.);
 float l=.10*(nd(r*28.)-.5)*h1+.12*(nd(r*105.+u*3.)-.5)*h2+.10*(nd(r*330.)-.5)*h3+.05*sin(r*42.+2.*sin(r*9.))*h1,tl=smoothstep(.016+px,.008,u);
 vec3 c=t.rgb*(1.+l);c*=1.-.16*smoothstep(.055,.016,u)*(1.-tl);c=mix(c,vec3(dot(c,vec3(.3,.6,.1)))*vec3(1.12,1.34,.66),tl*.7);t.rgb=mix(t.rgb,c,vS.z);}
 gl_FragColor=vec4(t.rgb*vT+vG,pudar(a,vK,t.rgb));}`;

// pohon pejal (pejal.js). world0 kaki+skala, world1 warna+lebar, world2 cos sin putaran. color.a = 0 daun, 1 kulit kayu
const pejalVS = () => `${UMUM}${teduhGL()}
attribute vec3 position,normal;attribute vec4 color;
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec3 vT,vB,vL;varying vec2 vK;
vec3 putar(vec3 v){return vec3(v.x*world2.x-v.z*world2.y,v.y,v.x*world2.y+v.z*world2.x);}
void main(){float s=world0.w,lb=world1.w;vec3 q=putar(position),p=world0.xyz+q*vec3(lb,s,lb),n=normalize(putar(normal)*vec3(s,lb,s));
vec3 v=eye-p;float j=length(v);v/=j;bool daun=color.a<.5;float kb=jernih(p);
vT=color.rgb*world1.rgb*terang*(daun?tajuk(n,0.,v)*udaraDaun(j):vec3(1.+cahaya*(dot(n,sunDir)*1.5-.25)))*teduhPohon(p,daun?3.*s+1.:6.)*kb;
vB=kabut*(1.-kb);vL=position*vec3(s);vK=vec2(color.a,1.-smoothstep(25.,120.,j));gl_Position=viewProjection*vec4(p,1.);}`;
// corak daun dan serat kayu dari angka acak yang menempel di pohon, memudar di kejauhan
const pejalFS = `precision highp float;varying vec3 vT,vB,vL;varying vec2 vK;
float ha(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float bi(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float c=vK.x<.5?bi(vL*3.2)*.55+bi(vL*8.5)*.45:bi(vL*vec3(14.,2.5,14.));gl_FragColor=vec4(vT*mix(1.,.45+1.1*c,vK.y)+vB,1.);}`;

// batang dan dahan: tabung meruncing dari a ke b. Ruas yang tegak memakai cincin mendatar, jadi ujung dua ruas yang bersambung persis sama dan batang tidak tampak terpotong-potong
const batangVS = brs => `${UMUM}${teduhGL()}${TABEL}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec2 vU;varying vec4 vKo;varying vec3 vT;varying vec3 vK;
void main(){gl_Position=vec4(2.,2.,2.,1.);float k=slot[int(floor(world2.w/8.)+.5)].x;if(k<=0.)return;
vec3 a=world0.xyz,b=world1.xyz,d=normalize(b-a),x=normalize(cross(d,abs(d.y)>.8?vec3(1.,0.,0.):vec3(0.,1.,0.))),y=cross(d,x);bool tegak=abs(d.y)>.72;if(tegak){x=vec3(1.,0.,0.);y=vec3(0.,0.,1.);}float t=position.y,g=position.x*6.2831853,r=mix(world0.w,world1.w,t)*smoothstep(0.,.6,k),L=distance(a,b);vec3 n=x*cos(g)+y*sin(g);
// tidak bulat sempurna: alur memanjang, banir di pangkal. Ujung ruas dilebihkan sedikit supaya sambungannya tertutup
float f0=world3.x*3.1+world3.z*1.7,banir=smoothstep(1.35,1.75,world0.w/max(world1.w,.001))*(1.-t);r*=1.+smoothstep(.05,.2,r)*(.07*sin(g*3.+f0)+.05*sin(g*5.+f0*2.3))+banir*.30*sin(g*4.+f0);float jm=distance(eye,mix(a,b,t));r=max(r,.55*jm/fokus*smoothstep(0.,.6,k));vec3 p=mix(a,b,t)+n*r+(tegak?vec3(0.):d*(t*2.-1.)*min(r*.35,.08));p.xz+=vec2(sin(time*1.1+f0),cos(time*.9+f0))*angin*.004*max(p.y-world3.y,0.)*hembus(world3.xz);
vKo=tb(0,${brs}+int(floor(world3.w)+.5));float q=world0.w>.11?2.:1.;vU=vec2(position.x*q+f0*.37,(t*L+(tegak?0.:(t*2.-1.)*min(r*.35,.08))+a.y)*.8+f0);float kb=jernih(p);
vT=world2.rgb*terang*(1.+cahaya*(dot(n,sunDir)*1.5-.25)+.10*n.y)*mix(1.,world0.w>.11?1.:fract(world2.w),t)*(1.-.35*banir)*mix(vec3(.94,1.,.90),vec3(1.),smoothstep(-2.8,-1.2,p.y-world3.y))*teduhPohon(p,6.)*kb;vK=vec3(k,1.-kb,max(log2(${ST}.*1.05*vKo.w*distance(eye,p)/fokus),0.));gl_Position=viewProjection*vec4(p,1.);
// bagian bawah tajuk dimajukan kedalamannya: gambar jauh pohon tetangga juga dimajukan, kalau tidak batangnya terpotong
float aj=smoothstep(12.,28.,jm);vT*=.86;vec4 z=viewProjection*vec4(p+(eye-p)/jm*2.2*aj*(1.-smoothstep(0.,3.,p.y-world3.y)),1.);gl_Position.z=z.z/z.w*gl_Position.w;}`;
const batangFS = `precision highp float;uniform sampler2D atlas;uniform vec3 kabut;varying vec2 vU;varying vec4 vKo;varying vec3 vT;varying vec3 vK;
void main(){vec2 g=vU+vec2(.16*sin(vU.y*1.7+vU.x*3.1416),0.),h=g+vec2(.5,.73),q=vec2(fract(g.x),abs(fract(g.y*.5)*2.-1.))*.94+.03;vec3 c=textureLod(atlas,vKo.xy+q*vKo.zw,vK.z).rgb;float w=smoothstep(.22,.46,abs(fract(g.x)-.5));if(w>0.)c=mix(c,textureLod(atlas,vKo.xy+(vec2(fract(h.x),abs(fract(h.y*.5)*2.-1.))*.94+.03)*vKo.zw,vK.z).rgb,w);if(vK.z<1.6){q=abs(fract(vU*vec2(1.,.65)+.27)*2.-1.);c*=mix(1.,.38+1.55*textureLod(atlas,vKo.xy+(q*.96+.02)*vKo.zw,vK.z+1.6).g,.75-vK.z*.45);}c*=.55+1.15*c.g;gl_FragColor=vec4(c*vT+kabut*vK.y,1.);}`;

// bayangan lembut di tanah: world0 pusat+jari-jari, world1 tinggi keempat sudut, world2 pekat, dua acak
const bayangVS = `${UMUM}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;uniform float jauhBayang;varying vec2 vU;varying float vK;
void main(){vec2 q=position.xy,h=q*.5+.5;float r=world0.w*(1.+.13*sin(position.z*2.1+world2.y*6.)+.09*sin(position.z*3.7+world2.z*6.));vec3 p=vec3(world0.x+q.x*r,mix(mix(world1.x,world1.z,h.x),mix(world1.y,world1.w,h.x),h.y),world0.z+q.y*r);float d=distance(p,eye);vK=world2.x*(1.-smoothstep(jauhBayang*.6,jauhBayang,distance(world0.xyz,eye)))*exp(-d*haze);vU=q*1.042;
p+=(eye-p)*min(.005+.10/d,.2);gl_Position=vK<=0.?vec4(2.,2.,2.,1.):viewProjection*vec4(p,1.);}`;
const bayangFS = `precision highp float;varying vec2 vU;varying float vK;void main(){float r=max(1.-dot(vU,vU),0.);gl_FragColor=vec4(.045,.055,.03,vK*r*(1.6-.6*r));}`;

// padi dan rumput pematang: kisi yang ikut kamera, satu contoh = 5 rumpun sebaris, tiap rumpun beberapa helai segitiga yang melengkung ke luar (tanpa alpha, tanpa ambil tekstur per piksel).
// position = sisi, tinggi 0..1, nomor helai + 16 x nomor rumpun. world0 = letak kisi, cincin (0 dekat, 1 jauh), jumlah helai.
// petakT = R tahap tumbuh, G acak, B kerapatan rumput liar, A petak sawah. Tinggi tanah dibaca seperti segitiga tanah/index.js (tiga titik), jadi aman untuk tekstur nearest.
// Baris berkelok sama seperti garis di tanah kalau tanah/index.js dimuat lebih dulu.
const padiVS =
  () => `${UMUM}${teduhGL()}${(window.Tanah && Tanah.GLSL_BARIS) || 'float barisPadi(vec2 P,vec2 t){return dot(P,t);}'}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;uniform float jangkau,size,arah,dekatPadi,adaPeta,tahap,datar;uniform vec2 geser,sela;uniform vec4 lapang[4];uniform highp sampler2D hT;uniform sampler2D petakT,larangT;uniform float tinggi[6];uniform vec3 warnaPadi[6];varying vec3 vT;varying float vK;varying vec4 vS;
float hh(ivec2 i,int n){return texelFetch(hT,clamp(i,ivec2(0),ivec2(n-1)),0).r;}
float tinggiDi(vec2 w){int n=textureSize(hT,0).x;vec2 q=((w+geser)/size+.5)*float(n)-.5,f=fract(q);ivec2 g=ivec2(floor(q));float a=hh(g,n),b=hh(g+1,n);return f.x>f.y?mix(a,hh(g+ivec2(1,0),n),f.x-f.y)+(b-a)*f.y:mix(a,hh(g+ivec2(0,1),n),f.y-f.x)+(b-a)*f.x;}
void main(){gl_Position=vec4(2.,2.,2.,1.);float rp=floor(position.z/16.),hl=position.z-rp*16.,jauh=world0.z;float ca=cos(arah),sa=sin(arah);mat2 R=mat2(ca,sa,-sa,ca);vec2 ey=eye.xz*R,g=world0.xy+floor(ey/sela)*sela+vec2((rp-2.)*.2*sela.x,0.);
float jr=length(g-ey);if(jr>jangkau)return;vec4 ac=fract(sin(vec4(dot(g,vec2(12.9,78.2)),dot(g,vec2(39.3,11.1)),dot(g,vec2(73.1,52.2)),dot(g,vec2(9.7,83.9))))*43758.5);
float jd=min(dekatPadi,jangkau*.4)*(.75+.5*ac.w);if((jr<jd)==(jauh>.5))return;
vec2 w=R*g;w+=R[1]*barisPadi(w,vec2(0.))*sela.y+R*((ac.xy-.5)*vec2(.11,.09));float th=jangkau*(.55+.45*ac.w);if(distance(w,eye.xz)-.62>th||adaPeta>.5&&any(greaterThan(abs((w+geser)/size),vec2(.4985))))return;vec4 f=vec4(tahap,.5,0.,1.);if(adaPeta>.5)f=textureLod(petakT,(w+geser)/size+.5,0.);bool sawah=f.a>.5;
// tidak merata: ng = nasib petak, bn = belang 3 sampai 5 m. Petak yang nasibnya buruk punya bagian gundul dan menguning; rumput pematang tinggi rendah dan sebagian kering
float ng=fract(f.g*7.31+.13);vec2 nw=w+f.g*37.;float bn=sin(nw.x*.83+1.9*sin(nw.y*.61))*sin(nw.y*.97+1.7*sin(nw.x*.47)),bh=sin(w.x*1.9+2.*sin(w.y*1.1))*sin(w.y*2.3+1.5*sin(w.x*.9)),lem=0.;
// makin jauh makin jarang tapi makin lebar, sehingga menyatu dengan garis padi di tanah tanpa batas
float renggang=smoothstep(.45,1.,jr/jangkau);if(fract(ac.x*7.7+ac.y*3.1)<renggang*.6)return;
if(sawah){if(bn+(ac.w-.5)*.3>mix(1.35,.62,smoothstep(.35,1.,ng))&&ac.z<.88)return;lem=max(smoothstep(.1,.8,-bn)*smoothstep(.45,.9,ng)*.8,smoothstep(.9,.96,ng)*.6)*(.55+.45*ac.y);}else lem=smoothstep(-.2,.9,bh+.5*bn+(ac.y-.5)*.6);
int id=!sawah?5:f.r<.2?0:f.r<.49?1:f.r<.64?2:f.r<.84?3:4;if(!sawah){if(ac.z>f.b*(.55+.45*bn+.25*bh+.2))return;w+=(ac.wx-.5)*vec2(.9,.7);if(textureLod(larangT,w/size+.5,0.).r>.12)return;}
float bebas=1.,pendek=1.;for(int i=0;i<4;i++)if(lapang[i].z>0.){float jl=distance(w,lapang[i].xy);bebas*=smoothstep(lapang[i].z*.5,lapang[i].z*.5+.3,jl+(ac.y-.5)*.25);pendek=min(pendek,mix(.30,1.,smoothstep(4.,20.,jl)));}if(bebas<.06)return;bebas*=pendek;
float y=adaPeta>.5?tinggiDi(w):datar;vec3 b=vec3(w.x,y-.015,w.y),v=eye-b;float d=length(v);v/=d;
float k=1.-smoothstep(th*.6,th,d),h=tinggi[id]*(id==1?mix(.8,1.2,smoothstep(.2,.49,f.r)):1.)*bebas*(sawah?(.78+.42*ac.y)*(1.+.14*bn)*(1.-.22*lem):(.30+1.0*ac.y*ac.w+.25*ac.x)*(1.+.45*bn+.35*lem))*(.55+.45*k);if(k<=0.)return;
// helai: tegak di pangkal, condong ke luar rumpun, ujungnya merunduk. Helai luar lebih rebah
vec4 q=fract(ac*vec4(7.3,5.1,9.7,3.3)+(hl+1.)*vec4(.618,.382,.755,.569));float t=position.y,a=hl*2.39996+ac.x*6.2832+q.x,con=(.05+.36*q.y*q.y+.06*q.x)*(id==0?.8:1.),lk=.25+.75*q.z;if(id>4){con*=.70;lk*=.95;}vec2 ar=vec2(cos(a),sin(a));h*=.72+.5*q.w;
vec2 dr=ar*(con*t+lk*.55*t*t*(.35+.65*t))+vec2(.8,.6)*(hembus(w*2.2)*.20-.03)*angin*t*t+vec2(sin(time*2.6+q.x*6.3),cos(time*2.1+q.y*6.3))*.05*angin*t*t;
vec3 p=b+vec3(ar.x*.03+dr.x*h,h*t*(1.-.34*(con+lk*.5)*t*t),ar.y*.03+dr.y*h);
vec3 hd=normalize(vec3(v.z,0.,-v.x)+vec3(1e-4,0.,0.)),sm=vec3(-ar.y,0.,ar.x);if(dot(sm,hd)<0.)sm=-sm;sm=normalize(mix(sm,hd,.5+.3*jauh));
float lb=max((id==4?.010:.0145)*(.75+.5*q.z)*mix(1.,1.75,jauh)*(1.+.7*renggang),d*1.15/fokus)*(id==3&&q.y>.5?.7+.9*t:1.);p+=sm*position.x*lb*.5*mix(.4,1.,k);
float lw=lawan(v),kb=jernih(p);vec3 wr=warnaPadi[id];wr=mix(wr,vec3(dot(wr,vec3(.3,.6,.1)))*vec3(1.04,1.10,.52),clamp(lem*.45+(q.z-.88)*1.5,0.,.5));if(id==3)wr=mix(wr,vec3(.36,.42,.20),step(q.y,.5)*.7);
// pangkal rumpun gelap karena saling menaungi, ujung terang; sisi yang menghadap matahari sedikit lebih terang
float sn=dot(normalize(vec3(ar.x*.6,1.,ar.y*.6)),sunDir);wr*=(id>4?mix(.50,1.30,t*(.6+.4*t)):mix(.42,1.46,t*(.5+.5*t)))*(.86+.24*sn)*(.84+.30*q.w+.10*(f.g-.5));
float ts=caTeduh(b+vec3(0.,.3,0.),vec3(0.,1.,0.));
// matahari menembus separuh atas bilah: kuning kehijauan, hanya di tempat yang kena matahari
wr*=1.+ts*t*t*(.35+.65*q.w)*vec3(.26,.25,.0)+(1.-ts)*t*vec3(.40,.40,.28);
vT=kb*wr*tembusDaun(lw*.8,t)*caKali(ts,mix(1.,caBuka(b),.6))*terang;vK=1.-kb;vS=vec4(position.x,t,(1.-smoothstep(2.5,9.,d))*(1.-jauh),q.w);gl_Position=viewProjection*vec4(p,1.);}`;

// rumput helai untuk padang, pematang, tepi rel, halaman: rumpun kecil dari helai segitiga sungguhan (tanpa alpha, tanpa ambil tekstur per piksel). Kisi menetap di dunia dan mengikuti kamera.
// position = sisi (-1, 0, 1), tinggi (0..1), nomor helai. world0.xy letak kisi, world0.z jarak kisi, world0.w jangkau cincin; world1.x lebar helai dasar, world1.y tinggi dasar, world1.z sebaran rumpun
// warna pangkal = warna tanah di bawahnya (tanahT, atau warnaT di pematang) dan disinari dengan rumus tanah yang sama, jadi ujung jangkauannya larut tanpa garis batas
const rumputVS = () =>
  `${UMUM}${teduhGL()}
attribute vec3 position;
#include<instancesDeclaration>
uniform mat4 viewProjection;uniform float size,rapatRumput;uniform vec3 depan;uniform vec4 lapang[4],terpa,kereta;uniform highp sampler2D hT;uniform sampler2D tanahT,kelasA,kelasB,warnaT,larangT;varying vec3 vT;varying float vK;varying vec4 vS;
float hh(ivec2 i,int n){return texelFetch(hT,clamp(i,ivec2(0),ivec2(n-1)),0).r;}
float tinggiDi(vec2 w){int n=textureSize(hT,0).x;vec2 q=(w/size+.5)*float(n)-.5,f=fract(q);ivec2 g=ivec2(floor(q));float a=hh(g,n),b=hh(g+1,n);return f.x>f.y?mix(a,hh(g+ivec2(1,0),n),f.x-f.y)+(b-a)*f.y:mix(a,hh(g+ivec2(0,1),n),f.y-f.x)+(b-a)*f.x;}
vec4 acak4(vec2 p){return fract(sin(vec4(dot(p,vec2(12.9,78.2)),dot(p,vec2(39.3,11.1)),dot(p,vec2(73.1,52.2)),dot(p,vec2(9.7,83.9))))*43758.5);}
void main(){gl_Position=vec4(2.,2.,2.,1.);const mat2 R=mat2(.8480,.5299,-.5299,.8480);float sel=world0.z,J=world0.w*jangkauRumput;vec2 ey=eye.xz*R,g=world0.xy+floor(ey/sel)*sel;
vec4 ac=acak4(floor(g/sel+.5)*.137+sel);vec2 w=R*(g+(ac.xy-.5)*sel*1.1);vec2 e2=w-eye.xz;float th=J*(.50+.5*ac.w),le=th+world1.z+.03;if(dot(e2,e2)>min(le*le,J*J)||dot(vec3(e2.x,0.,e2.y),depan)<-2.5)return;
vec2 uv=w/size+.5;if(any(greaterThan(abs(uv-.5),vec2(.4985)))||textureLod(larangT,uv,0.).r>.12)return;vec4 A=textureLod(kelasA,uv,0.),K=textureLod(kelasB,uv,0.);float sw=A.x+A.y,o=max(0.,1.-dot(A,vec4(1.))-K.r-K.g);K.a*=1.-step(.02,sw); // di sawah K.a = rumput liar, bukan halaman pabrik
if(sw<=.3&&ac.z>(A.z+max(o,K.r))*(1.-smoothstep(.02,.3,K.g))*(1.-smoothstep(.2,.4,K.a))*(1.-smoothstep(.05,.25,A.w))*rapatRumput*1.5)return;
vec4 W=sw>.3?textureLod(warnaT,uv,0.):vec4(0.,0.,0.,1.);float pem=sw>.3?1.-smoothstep(.085,.14,W.a):0.;vec3 c=textureLod(tanahT,uv,1.6).rgb;
float hijau=smoothstep(.0,.05,max(c.r,c.g)-c.b),rel=smoothstep(.02,.3,K.g),ada=max((A.z+max(o,K.r)*hijau)*(1.-smoothstep(.3,.6,sw)),pem)*(1.-smoothstep(.05,.3,K.r)*(1.-.4*smoothstep(.07,.12,max(c.r,c.g)-c.b)*smoothstep(-.03,.03,c.g-c.r)))*(1.-rel)*(1.-smoothstep(.2,.4,K.a))*(1.-smoothstep(.05,.25,A.w))${window.Tanah && Tanah.medan ? '*(1.-.30*smoothstep(1.25,1.55,c.r/max(c.g,.05)))' : ''};if(pem>.5)c=W.rgb*vec3(1.02,1.05,.85);
// gerombol: padang kemarau selalu berselang rumput tinggi, rumput pendek, dan sela gundul. bs = skala 7 m, bk = skala 1,5 m
float bs=.5+.5*sin(w.x*.31+1.9*sin(w.y*.23)+.6)*sin(w.y*.37+1.7*sin(w.x*.19)),bk=.5+.5*sin(w.x*1.9+2.*sin(w.y*1.1))*sin(w.y*2.3+1.5*sin(w.x*.9)),lebat=clamp(.42+.40*bs+.45*(bk-.42)+.35*(ac.w-.5),0.,1.);lebat=mix(lebat,.55+.45*lebat,pem);
if(ac.z>ada*rapatRumput*mix(1.05,1.6,lebat))return;
float id=position.z,t=position.y;vec4 h=acak4(vec2(id*.731+ac.x*7.,ac.y*5.+id*.219));float bebas=1.;
float pendek=1.,a0=h.x*6.2831853,sb=sqrt(h.y)*world1.z;vec2 ar=vec2(cos(a0),sin(a0));w+=ar*sb;for(int i=0;i<4;i++)if(lapang[i].z>0.){float jl=distance(w,lapang[i].xy);bebas*=smoothstep(lapang[i].z*.29,lapang[i].z*.29+1.3,jl);pendek=min(pendek,mix(.26,1.,smoothstep(4.,20.,jl)));}if(bebas<.05)return;
vec3 b=vec3(w.x,tinggiDi(w)-.02,w.y);float d=distance(b,eye),k=(1.-smoothstep(th*.6,th,d))*bebas;if(k<=0.)return;
float malai=step(.988,h.z),tg=world1.y*(.45+.85*h.w)*mix(.62,1.40,lebat*lebat)*pendek*(1.+.8*malai)*mix(1.,.72,pem)*(.4+.6*k),lb=max(world1.x*(.7+.6*h.y)*(1.-.45*malai),d*1.25/fokus)*mix(1.,k,.6);
// helai condong ke luar rumpun lalu melengkung; angin berupa gelombang yang berjalan melintasi padang
float gel=hembus(w*1.3),con=.22+.55*h.z+.25*sb,lk=.35+.7*h.x;a0+=(h.w-.5)*2.;ar=vec2(cos(a0),sin(a0));vec2 dr=ar*con*(1.+lk*t)+vec2(.8,.6)*(gel*.42-.08)*angin+vec2(sin(time*3.1+h.x*9.+w.x*.7),cos(time*2.7+h.y*9.+w.y*.7))*.07*angin;
// terpa = angin baling-baling (xz, jari-jari, kuat); kereta = ujung ke ujung (xz, xz): rumput 8 m di sampingnya rebah dan bergetar
vec2 q=w-terpa.xy;float lq=length(q)+.01,tr=terpa.w*(1.-smoothstep(terpa.z*.25,terpa.z,lq));dr+=q/lq*tr*(1.1+.35*sin(time*31.+lq*5.+h.x*4.));
vec2 ku=kereta.zw-kereta.xy;float kl=dot(ku,ku);if(kl>1.){q=w-kereta.xy-ku*clamp(dot(w-kereta.xy,ku)/kl,0.,1.);lq=length(q)+.01;dr+=(q/lq+ku/sqrt(kl)*.6)*.8*(1.-smoothstep(2.,8.,lq))*(1.+.4*sin(time*23.+h.y*6.));}
float ld=length(dr);dr*=min(1.,1.6/max(ld,.01));vec3 v=normalize(eye-b),p=b+vec3(dr.x*t*t*tg,tg*t*(1.-.28*min(ld*ld,1.8)*t),dr.y*t*t*tg);
// sisi helai diputar sebagian menghadap kamera supaya tidak ada helai setipis garis yang berkelip
vec3 sm=normalize(vec3(-ar.y,0.,ar.x)),hd=normalize(vec3(v.z,0.,-v.x)+vec3(1e-4,0.,0.));if(dot(sm,hd)<0.)sm=-sm;sm=normalize(mix(sm,hd,.45+.4*smoothstep(4.,16.,d)));p+=sm*position.x*lb*.5*(malai>.5?.6+.8*step(.5,t):1.);
float dk=1.-smoothstep(.55,1.,d/J),kr=clamp(ac.x*ac.x*.5+(h.x-.75)*.5-.35*lebat,0.,1.),lm=dot(c,vec3(.3,.6,.1));float lh=clamp(lm,.18,.42);vec3 sg=lh*mix(vec3(.94,1.12,.52),vec3(.85,1.16,.46),lebat)*(.94+.12*ac.w);vec3 wr=mix(mix(c*vec3(.93,1.05,.80),sg,.25+.55*dk),vec3(lm)*vec3(1.38,1.20,.78),clamp(kr*.9+malai*.6,0.,1.)*(.35+.65*dk));
wr*=mix(1.,mix(.42,1.48,smoothstep(0.,.9,t)),.5+.5*dk)*(.80+.40*h.w)*(.86+.28*ac.y)*(1.+.10*(gel-.5)*angin*t);
vec3 n=normalize(cross(sm,vec3(dr.x*t*1.4,1.,dr.y*t*1.4)));n*=sign(dot(n,sunDir)+1e-4);n=normalize(mix(vec3(0.,1.,0.),n,.45*dk));vec3 pc=b+vec3(0.,.25,0.);float ts=caTeduh(pc,vec3(0.,1.,0.)),lw=lawan(v);wr=min(wr*(1.+lw*ts*t*t*vec3(.80,.56,.12)),vec3(.95));
vT=TERANG_RUMPUT;float kb=jernih(p);vT*=kb;vK=1.-kb;vS=vec4(position.x,t,1.-smoothstep(1.5,6.,d),h.w);gl_Position=viewProjection*vec4(p,1.);}`
    .replace(/jangkauRumput/, 'terpaJ')
    .replace('uniform float size,', 'uniform float terpaJ,size,')
    .replace(
      'TERANG_RUMPUT',
      window.Cahaya && /caFoto/.test(Cahaya.GLSL_INTI)
        ? 'caFoto(wr,vec3(1.),n,ts,mix(caBuka(pc),1.,.3))'
        : 'wr*(.6+.4*max(dot(n,sunDir),0.))',
    );
// vS = sisi helai -1..1, letak sepanjang helai, dekat 0..1, acak. Hanya di dekat mata: helai terlipat di tulang tengahnya (separuh lebih gelap), serat memanjang, bercak, dan ujung mengering
const rumputFS = `precision highp float;uniform vec3 kabut;varying vec3 vT;varying float vK;varying vec4 vS;void main(){vec3 c=vT;if(vS.z>.01){float s=vS.x,t=vS.y,r=vS.w,k=vS.z,a=fwidth(s),ha=1.-smoothstep(.10,.35,a);
 float l=1.+(fract(r*17.3)>.5?.15:-.15)*clamp(s*4.,-1.,1.)+ha*(.055*sin(s*31.+r*40.)+.045*sin(s*67.))+.07*sin(t*23.+r*60.)*sin(t*9.+r*25.+s*1.5);l+=ha*(.24*smoothstep(.17,.05,abs(s))-.12*smoothstep(.10,.20,abs(s))*smoothstep(.34,.20,abs(s)));
 float m=dot(c,vec3(.3,.6,.1)),kr=smoothstep(.62+.30*fract(r*7.1),1.05,t+.05*sin(s*9.+r*30.))*.75+.55*smoothstep(.80,.95,sin(t*7.+r*50.)*sin(t*19.+s*3.+r*90.))*step(.45,fract(r*3.7));
 c=mix(c,mix(c,m*vec3(1.30,1.06,.66),clamp(kr*.35,0.,.4))*l,k);}gl_FragColor=vec4(c+kabut*vK,1.);}`;

export {
  S,
  BIL,
  KS,
  LB,
  NS,
  LAMA,
  LAMA_G,
  jauhVS,
  jauhFS,
  intiFS,
  kartuVS,
  kartuFS,
  daunVS,
  daunFS,
  batangVS,
  batangFS,
  bayangVS,
  bayangFS,
  pejalVS,
  pejalFS,
  padiVS,
  rumputVS,
  rumputFS,
  aturLebarAtlas,
};
