// Shader kereta.

// ---------- bahan ----------
const UDARA = () =>
  'uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK;\n' +
  (typeof window !== 'undefined' && window.Tanah && /pantulLangit/.test(Tanah.GLSL_UDARA || '')
    ? '#define udaraArah 1.\n' + Tanah.GLSL_UDARA
    : 'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}vec3 pantulLangit(vec3 r,float kasar){return mix(kabut,vec3(.45,.62,.82),clamp(r.y*1.4,0.,1.)*(1.-.4*kasar));}');
// Bayangan pohon, jembatan, dan bangunan dari cahaya.js. Baru aktif sesudah C.ikat(bahan); tanpa itu nilainya 1 dan tidak ada tekstur yang diambil.
const SW = typeof window !== 'undefined' && window.Suasana,
  v3 = a => 'vec3(' + a.map(v => v.toFixed(4)).join(',') + ')',
  CK = {
    m: v3(SW ? SW.matahari : [0.88, 0.787, 0.707]),
    l: v3(SW ? SW.langit : [0.34, 0.41, 0.47]),
    p: v3(SW ? SW.pantul : [0.135, 0.122, 0.105]),
  };
const TEDUH =
  typeof window !== 'undefined' && window.Cahaya
    ? Cahaya.GLSL_INTI
    : 'float caTeduh(vec3 p,vec3 n){return 1.;}float caBuka(vec3 p){return 1.;}';
const VS =
  lok => `precision highp float;attribute vec3 position,normal;attribute vec4 color,jenis;attribute vec2 uv;uniform mat4 viewProjection;uniform vec3 sunDir;
#include<instancesDeclaration>
uniform vec3 eye;varying vec3 vP,vN,vQ,vS,vE;varying vec2 vU;varying vec3 vL,vK;
void main(){
#include<instancesVertex>
vec3 q=position;vec2 u=uv;float k=color.x,gl=1.;
${
  lok
    ? `float h=step(1.5,jenis.x);vK=vec3(color.y>3.5?2.:color.y>.5?1.:0.,jenis.w,jenis.w*position.x);if(color.y>.5&&color.y<1.5)u.y+=jenis.x*336./2048.;else if(color.y>1.5&&color.y<2.5)u.x+=jenis.x*328./2048.;else if(color.y>2.5&&color.y<3.5)u.x+=jenis.x*522./2048.;else if(color.y>3.5)gl=mix(1.,.35,h);`
    : `vK=vec3(color.y>.5?1.:k>3.5?2.:k>.5?3.:0.,jenis.w,0.);if(color.y>.5){u.y+=jenis.x*238./2048.;if(jenis.y>3.5)q.y-=.2;}float pakai=k<.5?1.:(k>4.5?1.-step(3.5,jenis.y):1.-step(.5,abs(k-jenis.y)));q=mix(vec3(0.,1.,0.),q,pakai);`
}
vec4 w=finalWorld*vec4(q,1.);vP=w.xyz;mat3 m=mat3(finalWorld);vN=m*normal;vQ=q;vS=sunDir*m;vE=(eye-w.xyz)*m;vU=u;vL=vec3(color.z,gl*color.w,jenis.z);gl_Position=viewProjection*w;}`;
// Cahaya sama dengan cahaya.js (matahari hangat, langit kebiruan, pantulan tanah). Teduh kolong dihitung langsung: sinar ke matahari yang terhalang lantai (setengah lebar uK.x, tinggi uK.y).
// Bahan: cat atau baja berdebu (kotor dari roda ke atas, alur air dari talang, sambungan pelat), kaca memantulkan langit, pohon, dan tanah, di baliknya bagian dalam semu: jendela seberang, kursi, tirai.
// vK.x = 0 rangka dan bogi, 1 dinding, 2 atap, 3 alat di atap. derauT: R gumpal, G halus.
const FS =
  lok => `precision highp float;uniform sampler2D atlasT,derauT;uniform float terang;uniform vec3 uK;varying vec3 vP,vN,vL,vQ,vS,vE,vK;varying vec2 vU;${UDARA()}${TEDUH}
const vec3 M0=${CK.m},L0=${CK.l},P0=${CK.p};
float dadu(float x){return fract(sin(x*12.9898+4.1)*43758.5453);}
float garis(float d,float t,float w){return (1.-smoothstep(t,t+w*1.4,abs(d)))*min(1.,t*2.5/w);}
// dunia yang terpantul: tanah, siluet pohon bergerigi 45 m dari badan, lalu langit berawan. Ikut bergeser saat kereta berjalan
vec3 dunia(vec3 r,vec3 p,float ks){vec3 c=pantulLangit(r,ks);float hl=max(length(r.xz),.05),e=r.y/hl,w=.010+ks*.30;vec2 q=p.xz+r.xz/hl*45.;float h=.03+.20*textureLod(derauT,vec2(q.x+q.y*.3,q.x*.2-q.y)*.009,2.).r;
if(ks<.3){h+=.05*textureLod(derauT,q*.06,1.).g;vec2 k=r.xz/(max(r.y,0.)+.3)*.11+p.xz*.0004;c=mix(c,mix(kabut,vec3(1.),.55),smoothstep(.50,.70,textureLod(derauT,k,1.).r)*.75*smoothstep(.05,.35,e));}
vec3 T=M0*.55+L0,pohon=vec3(.115,.15,.065)*T+kabut*.10,tanah=vec3(.27,.27,.15)*T+kabut*.05;return mix(tanah,mix(pohon,c,smoothstep(h-w,h+w,e)),smoothstep(-.02-w,.01+w,e));}
${
  lok
    ? ''
    : `const vec4 JD[6]=vec4[6](vec4(.151,.842,.226,.611),vec4(.151,.876,.186,.553),vec4(.159,.780,.071,.571),vec4(.012,.983,.195,.549),vec4(.0076,.927,.207,.559),vec4(.069,.918,.204,.562));
const float JN[6]=float[6](12.,12.,6.,10.,13.,14.);
// satu deret kursi kosong di bidang tegak. p = (memanjang, tinggi). Kembali: warna, tutupan
vec4 duduk(vec2 p,float b){float x=p.x/.96+b,c=floor(x),l=(x-c-.5)*.96,h=dadu(c+b*37.),h2=fract(h*91.7);vec4 o=vec4(.075,.085,.13,0.);float s=max(abs(l)-.21,p.y-2.06-.05*(1.-l*l*20.));o.a=smoothstep(.02,-.02,s);
return o;}`
}
void main(){vec3 a=texture2D(atlasT,vU,-.6).rgb,n=normalize(vN),v=normalize(eye-vP);if(dot(n,v)<0.)n=-n;float jr=length(eye-vP);
float b=max(uK.y-vQ.y,0.),kol=smoothstep(.0,.10,b),e=b/max(vS.y,.12),tb=max(abs(vQ.z+vS.z*e)-uK.x,abs(vQ.x+vS.x*e)-uK.z),dl=min(uK.x-abs(vQ.z),uK.z-abs(vQ.x)),t=mix(1.,smoothstep(-.05,.09,tb),kol),l=vL.y*mix(1.,mix(1.,.55,smoothstep(.05,.95,dl)),kol);
t*=caTeduh(vP,n);l*=mix(1.,caBuka(vP),.6);
float g=dot(a,vec3(.3,.6,.1)),bj=floor(vK.y*100.+.5)*.01,w=fwidth(vQ.x)+fwidth(vQ.z)*.5,kc=0.,ruang=0.,pj=0.,kotor=0.;bool pano=false;vec2 kp=vec2(0.);int jb=int(vK.x+.5);
${
  lok
    ? 'kc=step(.8,vL.x)*smoothstep(.55,.32,g);'
    : `if(jb==1){float br=clamp(floor((vU.y*2048.-6.)/238.),0.,5.);int ib=int(br);pano=ib==2;vec4 J=JD[ib];vec2 p=vec2(vU.x*2048.-24.,vU.y*2048.-6.-br*238.)/vec2(2000.,226.);kp=(p-J.xz)/(J.yw-J.xz);vec2 k2=fwidth(kp);
float dlm=clamp((.5-abs(kp.x-.5))/k2.x+.5,0.,1.)*clamp((.5-abs(kp.y-.5))/k2.y+.5,0.,1.),f=fract(kp.x*JN[ib]);pj=floor(kp.x*JN[ib])+bj*53.+br*7.;ruang=dlm*(ib==2?1.:smoothstep(.36,.27,g))*(1.-garis(min(f,1.-f)*(J.y-J.x)*20.46/JN[ib],ib==2?.05:.022,w));if(ib==3)pj=-1.;
kc=max(ruang,smoothstep(.15,.08,g)*step(.08,p.y)*step(p.y,.58)*(1.-dlm));}else if(jb==2)kc=smoothstep(.34,.22,g)*step(.28,vL.x)*step(.9,vN.y+abs(vN.z))*step(vU.y*2048.,1556.);`
}
// kotoran menurut tempatnya
bool datar=jb==2||jb==3;vec2 qd=datar?vec2(vQ.x,vQ.z*1.3):vQ.xy+vec2(vQ.z*step(.7,abs(vN.x)),0.);qd.x+=bj*7.3+step(0.,vQ.z)*3.7;vec4 r1=texture2D(derauT,qd*vec2(.085,.12)),r2=texture2D(derauT,qd*vec2(.42,.030)+.37);float naik=vQ.y+(r1.r-.5)*1.5,bg=smoothstep(2.4,.5,abs(abs(vQ.x)-${lok ? '4.1' : '7.'}));
if(jb==1){float bersih=1.-kc*.75;kotor=clamp(smoothstep(${lok ? '2.35,1.35' : '1.95,.85'},naik)*(.16+.70*r2.r*r2.r+.25*r1.g)+bg*smoothstep(${lok ? '2.3,1.5' : '1.75,.95'},naik)*.22,0.,.62)*.42;
 float air=smoothstep(.50,.72,r2.r)*smoothstep(${lok ? '1.6,3.2' : '1.3,3.05'},vQ.y+(r2.g-.5)*.8);a*=1.-.14*air*bersih;a=mix(a,vec3(dot(a,vec3(.33)))*1.05+.02,.05+.09*smoothstep(.45,.7,r1.r));                    // cat menua: tidak rata, sedikit berkapur
 ${lok ? '' : `float sb=garis((fract(vQ.x/2.557+.5)-.5)*2.557,.006,w)*bersih,sd=garis(vQ.y-1.16,.005,fwidth(vQ.y))*bersih;a*=1.-.5*max(sb,sd*.7);a+=.10*garis((fract((vQ.x-.016)/2.557+.5)-.5)*2.557,.005,w)*bersih;a=mix(a,a*vec3(.70,.56,.46),smoothstep(.12,.0,abs(fract(vQ.x/2.557+.5)-.5)*2.557)*smoothstep(.55,.75,r2.g)*smoothstep(2.6,1.1,vQ.y)*.22*bersih);`}
 a=mix(a,vec3(.60,.485,.36)*(.72+.5*r1.g),kotor*bersih);}
else if(datar){float jlg=smoothstep(.46,.70,r1.r*.7+r2.r*.3);a*=mix(1.,.90,jlg)*(1.-kc*.3);a=mix(a,vec3(.48,.44,.39),(.06+.10*smoothstep(.40,.72,r2.r)*(.4+r1.g))*(1.-.6*kc));a*=1.-.14*smoothstep(.55,.0,abs(vQ.z))*r1.g${lok ? '' : '*step(2.5,vQ.y)'};kotor=.35;}
else{a=mix(a,vec3(.36,.29,.22)*(.6+.8*r1.g),clamp(.10+.28*smoothstep(.4,.65,r1.r)+.2*n.y,0.,.62)*(1.-vL.x));}
float d=max(dot(n,sunDir),0.),s=n.y*.5+.5;vec3 Mh=M0*d*t*mix(1.,vL.y,.5),L=Mh+L0*s*l*mix(1.25,1.,abs(n.y))+P0*(1.-s)*mix(.5+.5*l,2.7*l+.35,kol)+M0*(.15-.07*kol)*(1.-abs(n.y))*l;
vec3 c=1.-pow(1.-clamp(a,0.,.985),L*terang*vL.z);
${
  lok
    ? ''
    : `if(ruang>.01&&pj>=0.){vec3 z=normalize(vE);float iz=1./max(abs(z.z),.10),sd=sign(vQ.z),pd=smoothstep(.10,.04,w);vec3 lr=${v3([0.95, 0.97, 1])}*(L0*.9+M0*.10),dlm;
 vec3 F=vQ-z*2.75*iz;float jx=fract(F.x/1.42+.2),jj=smoothstep(1.72,1.76,F.y)*smoothstep(2.58,2.54,F.y)*smoothstep(.0,.05,jx)*smoothstep(1.,.95,jx);vec3 seb=mix(vec3(.24,.28,.15)*(M0*.6+L0),kabut*.92,smoothstep(-.02,.10,-z.y+.05*r1.g));
 dlm=mix(vec3(.13,.125,.115)*(.8+.5*smoothstep(2.2,2.7,F.y)),seb*.62,jj);vec3 A=vQ-z*1.45*iz;dlm+=vec3(.42,.40,.34)*garis(A.y-2.72,.05,fwidth(A.y)+.01)*step(vQ.y,2.9);
 vec3 S2=vQ-z*1.95*iz,S1=vQ-z*.50*iz;vec4 o2=duduk(S2.xy,bj*3.1+sd*.5+2.3),o1=duduk(S1.xy,bj*5.3+sd*1.7);dlm=mix(dlm,o2.rgb*lr*.55,o2.a*pd);float mt=max(dot(n,sunDir),0.)*t;dlm=mix(dlm,o1.rgb*(lr*.8+M0*mt*.55),o1.a*pd);
 float tr=dadu(pj+.7),tk=step(pano?2.:.80,tr)*smoothstep(fwidth(kp.y),-fwidth(kp.y),kp.y-(.35+.9*fract(tr*17.)));dlm=mix(dlm,vec3(.46,.42,.35)*(.78+.22*sin(vQ.x*70.)*pd)*(L0+M0*mt*.8+.08),tk);c=mix(c,dlm*vec3(.70,.76,.74),ruang);}`
}
// pantulan: kaca seperti cermin gelap dengan kemiringan beda tiap daun jendela, cat dan baja samar dan sedikit bergelombang
float nv=max(dot(n,v),0.),f=pow(1.-nv,5.);vec3 T=normalize(cross(vec3(0.,1.,0.),n)+1e-4);if(kc>.01){float h1=dadu(pj+.13)-.5,h2=dadu(pj+.51)-.5;vec3 m=normalize(n+vec3(0.,1.,0.)*(h1*.05+(kp.y-.5)*.012*step(.5,vK.x))+T*(h2*.05));vec3 r=reflect(-v,m);float F=(datar?.42:.27)+.70*f;
 c=mix(c,dunia(r,vP,0.),F*kc*clamp(l+.2,0.,1.)*(1.-kotor*.5));c+=M0*kc*t*(min(pow(max(dot(r,sunDir),0.),700.)*6.,1.6)+.10*pow(max(dot(r,sunDir),0.),24.));}
if(vL.x>.02&&kc<.99){float hl=vL.x*(1.-.65*kotor)*(1.-kc);vec3 m=normalize(n+(vec3(0.,1.,0.)*(r1.g-.5)+T*(r1.r-.5))*.10);vec3 r=reflect(-v,m);float F=${lok ? '.045' : '(g>.33?.13:.075)'}+.62*f;c=mix(c,dunia(r,vP,.45),clamp(F*hl*1.7,0.,.7)*clamp(l+.1,0.,1.));float sp=max(dot(r,sunDir),0.);c+=M0*hl*t*(.20*pow(sp,14.)+.55*pow(sp,120.))*step(.001,d);}
${lok ? `{vec2 sr=vU*2048.-vec2(610.,1962.);float ls=step(max(abs(sr.x),abs(sr.y)),25.)*step(0.,vK.z);c=mix(c,vec3(1.25,1.18,.98)*(1.-.25*smoothstep(8.,25.,length(sr))),ls*.95);}` : ''}
gl_FragColor=vec4(udara(c,vP),1.);}`;
// Asap diesel, debu balas, pendar lampu: satu jaring, tiap petak satu instans. Isi matriks = (letak, saat lahir), (jenis, acak, arah x, arah z). Gerak dan pudar dihitung di sini, CPU hanya menulis petak yang baru lahir.
const VA = `precision highp float;attribute vec3 position;uniform mat4 viewProjection;uniform vec3 eye,angin;uniform float waktu;uniform float haze;
#include<instancesDeclaration>
varying vec3 vP;varying vec4 vA;varying vec2 vB;
void main(){vec4 A=world0,C=world1;float j=C.x,u=waktu-A.w,h=0.,k=0.;vec3 p=A.xyz,z=eye-p;float d=length(z);
if(j<.5){h=.42+1.45*u;p+=vec3(C.z,0.,C.w)*(1.-exp(-u*1.1))/1.1+angin*u;p.y+=2.6*(1.-exp(-u*.9));k=.64*smoothstep(0.,.08,u)*exp(-u*.62)*smoothstep(5.,3.8,u);}
else if(j<1.5){h=.35+.85*u;p+=vec3(C.z,0.,C.w)*(1.-exp(-u*1.6))/1.6+angin*u*.8;p.y+=.55*u;k=.26*smoothstep(0.,.18,u)*smoothstep(3.,.6,u);}
else{float m=max(dot(normalize(z.xz+1e-4),C.zw),0.);h=(j<2.5?.26:.20)+d*(j<2.5?.0075:.005);k=smoothstep(.12,.75,m)*exp(-d*haze*1.2)*(j<2.5?1.:.9);}
z=eye-p;d=length(z);z/=max(d,.01);if(j<1.5)k*=smoothstep(1.2,5.,d);else p+=z*.22;if(k<.004||u<0.)h=0.;vec3 a=normalize(cross(vec3(0.,1.,0.),z)+vec3(1e-4,0.,0.)),b=cross(z,a);p+=(a*position.x+b*position.y)*h;vP=p;vA=vec4(j,C.y,k,u);vB=position.xy;gl_Position=viewProjection*vec4(p,1.);}`;
const FA =
  () => `precision highp float;uniform sampler2D derauT;varying vec3 vP;varying vec4 vA;varying vec2 vB;${UDARA()}${TEDUH}
void main(){float r=length(vB);if(r>1.)discard;if(vA.x>1.5){float k=vA.z*(exp(-r*r*9.)*.55+exp(-r*r*70.)*1.2)*smoothstep(1.,.7,r);gl_FragColor=vec4((vA.x<2.5?vec3(1.,.93,.74):vec3(1.,.12,.06))*k,k*.15);return;}
float s=sin(vA.y*6.28),q=cos(vA.y*6.28),b=texture2D(derauT,mat2(q,-s,s,q)*vB*.16+vec2(vA.y*3.7,vA.y*9.1+vA.w*.03)).r,k=vA.z*smoothstep(1.,.15,r+(.5-b)*1.5)*smoothstep(1.,.62,r);if(k<.004)discard;
float t=caTeduh(vP,vec3(0.));vec3 v=normalize(vP-eye);float tembus=pow(max(dot(v,sunDir),0.),6.);vec3 c=(vA.x<.5?mix(vec3(.13,.125,.12),vec3(.36,.35,.34),smoothstep(0.,3.,vA.w)):vec3(.70,.59,.45))*(${CK.m}*(.42+.25*vB.y+(vA.x<.5?.25:.6)*tembus)*t+${CK.l}*.95+${CK.p}*.3);k=clamp(k,0.,1.);gl_FragColor=vec4(udara(c,vP)*k,k);}`;
// Bayangan lembut di alas: kotak kendaraan digeser sepanjang arah matahari.
const VB = `precision highp float;attribute vec3 position;attribute vec4 jenis;uniform mat4 viewProjection;uniform vec3 sunDir;uniform float alas;
#include<instancesDeclaration>
varying vec3 vP;varying vec2 vQ,vS;varying float vH;
void main(){
#include<instancesVertex>
vH=jenis.w;vec3 q=vec3(position.x*(vH+2.),alas,position.z*3.4);vQ=q.xz;vec4 w=finalWorld*vec4(q,1.);vP=w.xyz;vec2 s=-sunDir.xz/max(sunDir.y,.25);vS=vec2(dot(s,normalize(finalWorld[0].xz)),dot(s,normalize(finalWorld[2].xz)));gl_Position=viewProjection*w;}`;
const FB =
  () => `precision highp float;uniform float kuat;varying vec3 vP;varying vec2 vQ,vS;varying float vH;${UDARA()}${TEDUH}
void main(){ // tapak langsung + kotak 3.5 m yang disapu searah sinar: irisan selang waktu tiap sumbu
vec2 b=vec2(vH,1.4),d=abs(vQ)-b,m=(step(0.,vS)*2.-1.)*max(abs(vS),vec2(.02)),a=(vQ-b*sign(m))/m,z=(vQ+b*sign(m))/m;float t0=max(max(a.x,a.y),0.),t1=min(min(z.x,z.y),3.5),w=.12+.06*t0;
float s=max(smoothstep(.12,-.12,d.x)*smoothstep(.35,-.35,d.y)*.95,smoothstep(-w,w*2.,(t1-t0)*length(vS))*.8);s*=1.-smoothstep(2.5,3.3,abs(vQ.y));gl_FragColor=vec4(vec3(.035,.032,.04),s*kuat*mix(.35,1.,caTeduh(vP,vec3(0.,1.,0.)))*exp(-length(vP-eye)*haze));}`;

export { VS, FS, VA, FA, VB, FB };
