// Pose, gerak, dan daftar semua sosok.
import { KLP, TX, orang } from './sosok.js';
import { bentuk } from './jaring.js';
import { kaki4, KERBAU, KAMBING, unggas, BEBEK, AYAM, KUNTUL, KUNTUL_T } from './hewan.js';
import { benda } from './benda.js';
import { KAP } from './kapsul.js';

const KB = {
  motor: [
    [0, 0.28, -0.62, 0, 0.28, -0.58, 0.27],
    [0, 0.28, 0.6, 0, 0.28, 0.64, 0.27],
    [0, 0.62, -0.65, 0, 0.6, 0.1, 0.14],
    [0, 0.4, 0, 0, 0.9, 0.4, 0.13],
    [-0.3, 0.98, 0.25, 0.3, 0.98, 0.25, 0.025],
  ],
  sepeda: [
    [0, 0.33, -0.5, 0, 0.33, -0.5, 0.32],
    [0, 0.33, 0.54, 0, 0.33, 0.54, 0.32],
    [0, 0.8, -0.15, 0, 0.78, 0.36, 0.02],
    [0, 0.3, 0, 0, 0.86, -0.2, 0.025],
    [-0.26, 1.0, 0.26, 0.26, 1.0, 0.26, 0.02],
  ],
  traktor: [
    [-0.5, 0.36, 0, 0.5, 0.36, 0, 0.33],
    [0, 0.55, 0.3, 0, 0.6, 0.6, 0.22],
    [0.15, 0.6, -0.2, 0.3, 0.97, -1.6, 0.025],
    [-0.15, 0.6, -0.2, -0.3, 0.97, -1.6, 0.025],
  ],
  orangan: [
    [0, 0, 0, 0, 1.4, 0, 0.03],
    [-0.7, 1.28, 0, 0.7, 1.28, 0, 0.08],
    [0, 0.85, 0, 0, 1.3, 0, 0.2],
    [0, 1.6, 0, 0, 1.62, 0, 0.22],
  ],
  bendera: [
    [-6, 0, 0, -6, 2, 0, 0.02],
    [0, 0, 0, 0, 2, 0, 0.02],
    [6, 0, 0, 6, 2, 0, 0.02],
  ],
  panji: [
    [0, 0, 0, 0.05, 2.4, 0, 0.02],
    [0.1, 2.25, 0, 0.6, 2.3, 0, 0.12],
  ],
  jerami: [
    [0, 0.1, 0, 0, 0.45, 0, 0.8],
    [0, 0.8, 0, 0, 0.95, 0, 0.36],
  ],
  karung: [
    [-0.34, 0.14, -0.25, -0.34, 0.14, 0.25, 0.2],
    [0.36, 0.14, -0.25, 0.36, 0.14, 0.25, 0.2],
    [0, 0.4, -0.2, 0, 0.4, 0.2, 0.2],
  ],
  tenggeran: [[-0.7, 0.42, 0, 0.7, 0.42, 0, 0.16]],
};

// ---------- semua bentuk ke satu tekstur ----------
let KAMUS = null;
function kamus() {
  // { nama: [[kelompok awal, jumlah] x3 rincian] }, bayang: { nama: kelompok awal }
  if (KAMUS) return KAMUS;
  const L = [],
    peta = {},
    bayang = {};
  let n = 0;
  const masuk = (nama, f) => {
    peta[nama] = [0, 1, 2, 3].map(q => {
      const b = bentuk(q);
      f(b);
      const j = Math.ceil(b.D.length / 16 / KLP),
        a = new Float32Array(j * KLP * 16);
      a.set(b.D);
      const r = [n, j];
      L.push(a);
      n += j;
      return r;
    });
  };
  for (const k in orang) masuk(k, orang[k]);
  for (const k in benda) masuk(k, benda[k]);
  masuk('kerbau', b => kaki4(b, KERBAU));
  masuk('kambing', b => kaki4(b, KAMBING));
  masuk('bebek', b => unggas(b, BEBEK));
  masuk('ayam', b => unggas(b, AYAM));
  masuk('kuntul', b => unggas(b, KUNTUL));
  masuk('kuntulTerbang', b => unggas(b, KUNTUL_T, true));
  const kap = (nama, K) => {
    const a = new Float32Array(KLP * 16);
    K = K.slice(0, 8);
    for (let i = 0; i < 8; i++) {
      const k = K[i],
        o = i * 32;
      if (!k) {
        a[o + 4] = a[o + 20] = -1;
        continue;
      }
      for (const e of [0, 1]) {
        const j = o + e * 16,
          p = e ? [k[6], k[7], k[8]] : [k[1], k[2], k[3]],
          w = e ? k[15] : k[14];
        a.set([...p, k[0] * 64, k[11], 0, 0, 0, w[0], w[1], 1, k[13], ...k[12]], j);
      }
    }
    bayang[nama] = n++;
    L.push(a);
  };
  // kapsul kaki orang: betis memakai titik bawah lutut
  const rapikan = K => K.map(k => k);
  kap('orang', rapikan(KAP.orang(0.115)));
  kap('orangCaping', KAP.orang(0.225));
  kap('kerbau', KAP.kaki4(KERBAU));
  kap('kambing', KAP.kaki4(KAMBING));
  kap('bebek', KAP.unggas(BEBEK));
  kap('ayam', KAP.unggas(AYAM));
  kap('kuntul', KAP.unggas(KUNTUL));
  for (const k in KB) kap(k, KAP.benda(KB[k]));
  const w = TX,
    h = Math.ceil((n * KLP) / (TX / 4)),
    T = new Float32Array(w * h * 4);
  let o = 0;
  for (const a of L) {
    T.set(a, o);
    o += a.length;
  }
  return (KAMUS = { peta, bayang, T, w, h, n });
}

// ---------- shader ----------
const GERAK = `
attribute vec3 position;attribute vec4 o0,o1,o2,o3;
uniform mat4 viewProjection;uniform highp sampler2D bentukT;uniform vec4 jam;
vec4 ambil(int i,int k){return texelFetch(bentukT,ivec2((i&255)*4+k,i>>8),0);}
void putar(inout vec3 p,inout vec3 n,vec2 s,float a){float c=cos(a),d=sin(a);vec2 q=p.yz-s;p.yz=s+vec2(c*q.x+d*q.y,c*q.y-d*q.x);n.yz=vec2(c*n.y+d*n.z,c*n.z-d*n.y);}
void samping(inout vec3 p,inout vec3 n,vec2 s,float a){float c=cos(a),d=sin(a);vec2 q=p.xy-s;p.xy=s+vec2(c*q.x-d*q.y,d*q.x+c*q.y);n.xy=vec2(c*n.x-d*n.y,d*n.x+c*n.y);}
void toleh(inout vec3 p,inout vec3 n,vec2 s,float a){float c=cos(a),d=sin(a);vec2 q=p.xz-s;p.xz=s+vec2(c*q.x+d*q.y,c*q.y-d*q.x);n.xz=vec2(c*n.x+d*n.z,c*n.z-d*n.x);}
// sikap orang: K = pinggul kiri, kanan, lutut kiri, kanan; T = bahu kiri, kanan, siku kiri, kanan; S = bungkuk, buka tangan kiri, kanan, angkat kepala. sisi kiri = +x
void sikap(float s,float f,float b,out vec4 K,out vec4 T,out vec4 S,out float turun){
 float a=sin(jam.x*.9+b*40.),g=sin(jam.x*.43+b*17.);K=vec4(.05+.02*a,-.05,.06,.04);T=vec4(.02+.03*a,.02-.03*a,.22,.18);S=vec4(.03+.015*a,.09,.09,0.);turun=1.;
 if(s<.5){float r=fract(b*7.31);if(r<.18){T=vec4(.16,.20,1.02,.92);S.yz=vec2(-.62,-.56);}else if(r<.34){T=vec4(.42,.34,1.60,1.42);S.yz=vec2(-.80,-.72);}else if(r<.5){T.y=.35+.15*g;T.w=1.5+.3*a;S.z=.15;}else if(r<.62){T=vec4(-.42,-.42,.55,.55);S.yz=vec2(-.18);}K.xy+=vec2(.05,-.05)*sign(g)*smoothstep(0.,.3,abs(g));}
 else if(s<1.5||s>9.5&&s<10.5){float l=s>5.?1.5:1.,u=sin(f),c=cos(f);K=vec4(.05+.44*l*u,.05-.44*l*u,.10+.80*l*pow(max(cos(f+.35),0.),1.4),.10+.80*l*pow(max(-cos(f+.35),0.),1.4));T=vec4(-.42*l*u,.42*l*u,.25+(l-1.)*2.4+.18*max(-u,0.),.25+(l-1.)*2.4+.18*max(u,0.));S.x=.05+.22*(l-1.)+.02*abs(c);}
 else if(s<2.5){float t=jam.x*1.5+b*50.,u=smoothstep(-.2,.8,sin(t)),v=sin(t*.5);K=vec4(.42+.05*v,.12-.05*v,.42,.34);T=vec4(1.35,1.62+.35*u,1.05,.08+.75*u);S=vec4(1.58+.05*u,-.10,.04-.25*u,.55);}
 else if(s<3.5){float t=fract(jam.x*.42+b*9.),u=smoothstep(0.,.45,t)*(1.-smoothstep(.62,.74,t));K=vec4(.34,-.12,.34,.16);T=vec4(mix(.95,2.25,u),mix(.80,2.1,u),mix(.35,.9,u),mix(.55,1.1,u));S=vec4(mix(.95,.18,u),-.28,-.30,.25*(1.-u));}
 else if(s<4.5){float u=sin(f);K=vec4(.05+.36*u,.05-.36*u,.14+.72*pow(max(cos(f+.35),0.),1.4),.14+.72*pow(max(-cos(f+.35),0.),1.4));T=vec4(-.35*u,1.15,.25,1.95);S.x=.10;S.z=.05;}
 else if(s<5.5){K=vec4(1.42,1.42,1.42,1.42);T=vec4(.90,.90,.40,.40);S=vec4(.10,.15,.15,.05);turun=0.;}
 else if(s<6.5){K=vec4(2.10,2.02,2.42,2.38);T=vec4(1.02,.98,.55+.1*a,.60);S=vec4(.55+.03*a,.05,.05,.35);}
 else if(s<7.5){float u=sin(jam.x*2.2+b*30.);T=vec4(1.25+.12*u,1.05-.15*u,.85-.2*u,.95+.25*u);S=vec4(-.06,-.20,-.24,0.);K=vec4(.14,-.12,.05,.05);}
 else if(s<8.5){float u=sin(f);K=vec4(1.18+.40*u,1.18-.40*u,1.30+.52*sin(f-.9),1.30-.52*sin(f-.9));T=vec4(.76,.76,.34,.34);S=vec4(.26,.06,.06,.12);turun=0.;}
 else if(s<9.5){T.y=1.18+.03*a;T.w=1.22;S.z=-.10;}
 else if(s<11.5){T.y=.1;T.w=.35+.25*sin(jam.x*7.+b*9.);S.z=2.62+.28*sin(jam.x*7.+b*9.);}
 else if(s<12.5){float u=sin(f);K=vec4(.10+.30*u,.10-.30*u,.2+.6*pow(max(cos(f+.35),0.),1.4),.2+.6*pow(max(-cos(f+.35),0.),1.4));T=vec4(.72,.72,.42,.42);S.x=.24;}
 else {K=vec4(1.48,1.40,1.42,1.18);T=vec4(.62,.55,.75,.85);S=vec4(.14+.02*a,.02,.02,.0);turun=2.;}
}
// g anggota, w bobot sendi, q sendi. p dan n diubah ke letak bergerak di kerangka pelaku (belum diputar menurut arah hadap)
void gerak(int g,vec4 w,vec4 q,inout vec3 p,inout vec3 n){
 float s=o1.w,f=o1.z,b=fract(o2.z);
 if(g<6){vec4 K,T,S;float tr;sikap(s,f,b,K,T,S,tr);float kiri=step(0.,w.w),a1=1.,a2=1.;
  if(g==2){putar(p,n,q.zw,-mix(K.w,K.z,kiri)*w.y);putar(p,n,q.xy,mix(K.y,K.x,kiri)*w.x);}
  else if(g==4){float u=smoothstep(-.11,.11,p.x),h=mix(K.y,K.x,u),l=mix(K.w,K.z,u);float r=smoothstep(.62,.30,p.y);putar(p,n,vec2(.47,0.),-l*r*.8);putar(p,n,q.xy,h*mix(w.x,1.,step(1.,abs(h))));}
  else{
   if(g==3){putar(p,n,q.zw,mix(T.w,T.z,kiri)*w.y);float bk=mix(S.z,S.y,kiri);toleh(p,n,vec2(.172*w.w,q.w),min(bk,0.)*1.6*w.w*w.y);samping(p,n,vec2(.172*w.w,q.x),max(bk,.05)*w.w*w.x);putar(p,n,q.xy,mix(T.y,T.x,kiri)*w.x);}
   else if(g==1){putar(p,n,q.xy,(o2.y+S.w)*w.x);toleh(p,n,vec2(0.,q.y),o2.x*w.x);}
   else if(g==0){a1=smoothstep(.89,1.05,p.y);a2=smoothstep(1.04,1.28,p.y);}
   else{float u=sin(f*2.+p.z*1.5);p.y+=.025*u*abs(p.z);}
   putar(p,n,vec2(1.13,0.),-S.x*.38*a2);putar(p,n,vec2(.93,-.01),-S.x*.62*a1);
   if(g==3||g==5||g==1||a2>.5)toleh(p,n,vec2(0.),(s>.5&&s<1.6)?.10*sin(f):0.);
  }
  if(tr>.5&&tr<1.5){float e=max(.41*cos(K.x)+.47*cos(K.x-K.z),.41*cos(K.y)+.47*cos(K.y-K.w));p.y-=.88-e;if(S.x>.8)p.z-=.16;}
  if(tr>1.5)p.y-=.36;
 }
 else if(g==6){float d=abs(w.w)>1.5?0.:1.,k=sign(w.w)*(d>.5?1.:-1.),u=f+(k>0.?0.:3.14159)+(d>.5?0.:.6);float j=s>30.5?1.:0.;putar(p,n,q.zw,(d>.5?-1.:1.)*j*.75*pow(max(cos(u+.4),0.),1.5)*w.y);putar(p,n,q.xy,j*.34*sin(u)*w.x);}
 else if(g==7){float m=s>30.5?.04*sin(f*2.):-(.55+.45*smoothstep(-.3,.3,sin(jam.x*.21+b*33.)))*o2.y+.03*sin(jam.x*3.+b*9.);putar(p,n,q.xy,m*w.x);toleh(p,n,vec2(0.,q.y),(o2.x+.25*sin(jam.x*.33+b*21.))*w.x);}
 else if(g==8){samping(p,n,vec2(0.,q.x),(.35*sin(jam.x*1.9+b*30.)*(.4+.6*sin(jam.x*.37+b*11.)))*w.x);}
 else if(g==9){float u=sin(f);samping(p,n,vec2(.23*w.w,q.x),w.w*(.15-.45*cos(f))*w.y);samping(p,n,vec2(.03*w.w,q.x),w.w*(.18+.62*u)*w.x);p.y-=.03*u;}
 else if(g==10){putar(p,n,q.xy,f*w.x);}
 else if(g==11){float t=jam.x*5.5+b*30.+w.y,k=.6+.4*sin(jam.x*.8+b*9.);float a=w.x;p.z+=a*(.22*k+.07*sin(t-a*4.))*1.2;p.x+=a*.05*sin(t*.73-a*3.);p.y+=a*a*.10*k;n=normalize(n+vec3(.35*cos(t*.73-a*3.),0.,.55*cos(t-a*4.)*a));}
 else if(g==13){float t=jam.x*2.6+b*20.;if(w.y>.5){p.x+=w.x*.55*sin(t-w.x*6.);p.z+=-w.x*1.3+w.x*.3*sin(t*.8-w.x*5.);}samping(p,n,vec2(0.),.28*sin(jam.x*1.3+b*9.)+.12*sin(t));putar(p,n,vec2(0.),-.75);}
 else if(g==16){float m=s>20.5?.02:0.;p.z+=w.x*m*sin(f*2.);float k=s<20.5?smoothstep(.55,.8,sin(jam.x*1.1+b*37.))*o2.y:0.;putar(p,n,q.xy,-k*w.x*(1.9+.25*sin(jam.x*9.)));}
 else if(g==17){putar(p,n,q.xy,(s>20.5&&s<21.5)?.55*sin(f+(w.w>0.?0.:3.14159)):0.);}
 if(g==15&&s>20.5&&s<21.5)samping(p,n,vec2(0.),.07*sin(f));
}
`;

export { GERAK, kamus };
