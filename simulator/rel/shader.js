// Shader rel.
import { TR, ULANG, LEBAR } from './dasar.js';

// ---------- shader ----------
const BERSAMA = `precision highp float;precision highp int;
uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;uniform sampler2D lajur,batu,tepi;uniform vec4 uJ[4],uK[4];
const float TR=${TR.toFixed(4)};
float pita(float x,float a,float b,float w){return clamp((min(x+w*.5,b)-max(x-w*.5,a))/w,0.,1.);}
// bagian piksel yang tertutup badan rel kalau dilihat (atau disinari) dari arah berkemiringan k, h = tinggi kepala rel di atas titik ini. x = badan, y = kepala
vec2 lihatRel(float u,float k,float h,float w){vec2 o=vec2(0.);for(int i=0;i<2;i++){float r=i==0?-TR:TR,a=r-k*max(h-.2,0.),c=r-k*h;o.x=max(o.x,pita(u,min(a-.055,c-.034),max(a+.055,c+.034),w));o.y=max(o.y,pita(u,c-.034,c+.034,w));}return o;}
//UDARA
const vec3 SURYA=vec3(//SURYA);
vec3 sinar(vec3 N,float teduh){return vec3(.45,.465,.49)*(.84+.16*N.y)+vec3(.57,.545,.50)*max(dot(N,sunDir),0.)/max(sunDir.y,.25)*teduh;}
// pantulan balas pucat ke badan rel: sisi rel yang teduh tampak cokelat, bukan hitam (rekaman 0347_147)
const vec3 PANTUL=vec3(.30,.27,.235);
// kepala rel: baja digosok roda, memantulkan langit pucat, berkilat saat arah rel tegak lurus arah tengah mata-matahari
float dadu(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 kepala(vec3 V,vec3 F){vec3 H=normalize(V+sunDir);float t=dot(H,F),k=max(1.-t*t,0.),g=pow(k,220.),g2=pow(k,28.),f=pow(1.-clamp(V.y,0.,1.),4.);vec3 r=reflect(-V,vec3(0.,1.,0.));return mix(vec3(.47,.47,.47),PANTULREL,.30+.62*f)+SURYA*(g*.75*smoothstep(.45,.9,H.y)+g2*.14);}
// bayangan kereta di badan rel: k = (s belakang, s depan, kuat, 0)
float bayangKereta(vec4 k,float u,float s,float h,float ks){if(k.z<=0.)return 1.;float m=smoothstep(k.x-.9,k.x+.9,s)*(1.-smoothstep(k.y-.9,k.y+.9,s)),a=-ks*(h+.5),b=-ks*(h+3.7);
    float m1=smoothstep(min(a,b)-1.6,min(a,b)-1.2,u)*(1.-smoothstep(max(a,b)+1.2,max(a,b)+1.6,u)),m2=1.-smoothstep(.9,2.1,abs(u));return 1.-k.z*m*max(m1*.80,m2*.92);}
`;
const UDARA =
  'vec3 udara(vec3 c,vec3 p){float d=distance(eye,p);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}'; // rumus KONTRAK; kalau tanah/index.js dimuat dipakai GLSL_UDARA miliknya (sama saat udaraArah 0)
// kedalaman ditarik sedikit ke mata (0,9% jarak, hanya lereng dan tembok; bagian tengah tidak, supaya bayangan dan roda kereta tidak tertutup): di kejauhan jaring tanah lebih kasar, tanpa ini tanah menembus tepi badan rel. Letak di layar tidak berubah
const TARIK =
  'vec4 tarik(vec3 p,float u){float k=smoothstep(2.4,4.,abs(u));vec4 a=viewProjection*vec4(p,1.);vec3 v=eye-p;float d=length(v);vec4 b=viewProjection*vec4(p+v*k*min(.009,3./max(d,1.)),1.);if(b.w>.2)a.z=b.z/b.w*a.w;return a;}\n';
const VB = `precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec4 lokal,jenis;attribute vec2 arah;uniform mat4 viewProjection;uniform vec3 eye;varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
${TARIK}void main(){vP=position;vN=normal;vL=lokal;vC=jenis;vT=arah;
#ifdef BARU
    // rel dan bantalan tetap (dek jembatan, percabangan): dari jauh rel dijaga paling tipis satu titik layar dan bantalan melebar sampai rapat, supaya tidak berkedip. vC.z = bagian yang benar-benar tertutup
    if(jenis.x>2.5&&jenis.x<6.5){float d=distance(eye,position);if(jenis.x<3.5){float e=smoothstep(90.,210.,d);vP+=vec3(arah.y,0.,-arah.x)*jenis.z*e*.135;vC.z=e;}else if(jenis.x>4.5&&jenis.x<5.5)vC.z=0.;else{float k=max(d*.00050-.034,0.);vP+=vec3(arah.x,0.,arah.y)*jenis.z*k;vC.z=.034/(.034+k);}}
#endif
    gl_Position=tarik(vP,lokal.x);}`;
// lokal = u, y, s, nomor jalur;  jenis = beton (0 bukan, 1 beton, 2 cat bufer), alpha, sejauh mana di lereng (0 bahu..1 kaki), tepi balas
// Titik badan rel dibagi dua: balas (tengah) dan tanah tebing (samping). Masing-masing hanya mengambil teksturnya sendiri; keduanya bertemu di pita bergerigi yang sempit.
// Semua ambil tekstur di dalam percabangan memakai textureGrad dan turunannya dihitung di awal, supaya percabangannya sungguhan (tidak diratakan penyusun shader)
const FT = window.Bahan
  ? `precision highp sampler2DArray;uniform sampler2DArray bahanT;${Bahan.GLSL}
vec3 fotoBahan(vec2 q,vec2 x,vec2 y,float l){vec4 a=textureGrad(bahanT,vec3(q,l),x,y);return bhWarna(a)*(1.+.9*(a.a-.43));}
`
  : '';
const FB =
  BERSAMA +
  FT +
  `varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
void main(){
    int j=int(vL.w+.5);vec3 V=eye-vP,K=vec3(vT.x,0.,vT.y),F=vec3(vT.y,0.,-vT.x);float d=length(V),u=vL.x,s=vL.z,h=-vL.y;V/=d;vec3 N=normalize(vN);
    float w=max(fwidth(u),.0015),ks=dot(sunDir,K)/max(sunDir.y,.2);vec2 uv=vec2(u,s),ux=dFdx(uv),uy=dFdy(uv);
    vec3 Ng=cross(dFdx(vP),dFdy(vP));float yx=dFdx(vL.y),yy=dFdy(vL.y);
    float gumpal=texture2D(tepi,uv*vec2(.031,.0137)).a,riak=texture2D(tepi,uv*.25).a,t83=texture2D(tepi,uv*.83).a,teduh=1.;vec3 c;
    float tb=bayangKereta(uK[j],u,s,h,ks)*caTeduhTanah(vP,d),bk=caBuka(vP);
    if(vC.x<.5){
        // batas balas: bergerigi menurut batu dan bising, di beberapa tempat batunya melorot jadi lidah ke lereng
        float au=abs(u),sg=u<0.?-1.:1.,tb0=vC.w+(riak-.5)*.50+(t83-.5)*.50+(gumpal-.5)*.3+.75*smoothstep(.56,.80,gumpal*.55+riak*.45),wb=0.;vec4 bt=vec4(.5);
        if(au<tb0+.36){bt=textureGrad(batu,uv/2.4,ux/2.4,uy/2.4);wb=1.-smoothstep(tb0-.10,tb0+.10,au+(.5-bt.a)*.46);}
        vec3 balas=vec3(0.),Nb=N,tanah=vec3(0.),Nt=N;
        if(wb>.004){
            vec4 lj=textureGrad(lajur,vec2(u/${(2 * LEBAR).toFixed(1)}+.5,s/${ULANG.toFixed(1)}),ux/vec2(${(2 * LEBAR).toFixed(1)},${ULANG.toFixed(1)}),uy/vec2(${(2 * LEBAR).toFixed(1)},${ULANG.toFixed(1)}));vec2 nb=(bt.rg-.5)*2.;
#ifdef BARU
            lj=mix(lj,vec4(.565,.515,.465,0.),clamp((vL.w-float(j))*4.,0.,1.));if(uJ[j].z>.5)lj.rgb=mix(lj.rgb,vec3(.43,.325,.25)*(.55+.9*bt.b)*(.75+.5*riak),lj.a*.85);      // percabangan: tanpa gambar bantalan, dan bantalan kayu
#endif
            balas=lj.rgb*mix(1.,mix(bt.b*2.,.30+1.5*bt.b,smoothstep(8.,40.,d)),1.-lj.a*.85);balas*=(.92+.16*gumpal)*vec3(.84,.82,.785);
#ifdef BARU
            if(uJ[j].y>.5){float g0=dot(balas,vec3(.3,.6,.1));balas=mix(balas,g0*(uJ[j].y<1.5?vec3(1.30,1.125,1.055):vec3(1.12,1.03,.985)),.85);}                                                     // batu berdebu: nisbah warna diukur dari rekaman
#endif

            if(d<11.){vec2 gs=vec2(ks,dot(sunDir,F)/max(sunDir.y,.2));float hs=textureGrad(batu,(uv+gs*.016)/2.4,ux/2.4,uy/2.4).a;balas*=1.-.42*smoothstep(.02,.22,hs-bt.a-.05)*(1.-lj.a)*smoothstep(11.,6.,d);}      // batu menaungi batu di sebelahnya, hanya di dekat mata
            float od=smoothstep(.46,.70,gumpal*.55+t83*.20+riak*.25+.06*sin(s*.11)),ol=exp(-u*u*9.)*od;balas=mix(balas,balas*vec3(.52,.49,.47),ol*.40);                                                               // oli: berkumpul di sebagian tempat, sisanya bersih
            balas=mix(balas,vec3(.47,.375,.275)*(.55+.9*bt.b),smoothstep(.75,-.05,tb0-au)*(.18+.26*riak)*(1.-.5*bt.a));                                                                                          // debu tanah mengendap di sela batu tepi
            Nb=normalize(N+(K*nb.x+F*nb.y)*mix(.72,1.05,smoothstep(14.,4.,d))*(1.-lj.a*.9));
        }
        if(wb<.996){
            // q = letak di muka lereng (m): x sepanjang rel, y menuruni lereng. .8 mendatar + .6 tegak: hampir tanpa melar dari datar sampai 60 derajat, dan sambung-menyambung di semua patahan jaring
            vec2 q=vec2(s+sg*13.7,.8*au+.6*h),qx=vec2(ux.y,.8*sg*ux.x-.6*yx),qy=vec2(uy.y,.8*sg*uy.x-.6*yy);float px=max(length(qx),length(qy)),jl=au-tb0,lr=vC.z,luar=smoothstep(.73,.30,vC.y),bawah=q.y-(.8*vC.w+.33);
            vec4 G=textureGrad(tepi,q*.0530+vec2(.0,.37),qx*.0530,qy*.0530);                                                                                                                                      // besar: alur dan bongkah semeter, tetap terbaca dari 120 m
            float l=G.a*.6*7.+gumpal*4.,li=floor(l),t=smoothstep(.42,.58,l-li);vec4 T=vec4(0.);                                                                                                                         // halus: dua letak acak supaya petak 4 m tidak terlihat berulang
            if(t<1.)T=textureGrad(tepi,q*.25+sin(vec2(3.,7.)*li)*.5,qx*.25,qy*.25)*(1.-t);if(t>0.)T+=textureGrad(tepi,q*.25+sin(vec2(3.,7.)*(li+1.))*.5,qx*.25,qy*.25)*t;
            vec2 kh=vec2(1.15,.33);float st=textureGrad(tepi,vec2(q.x+q.y*.10,q.y)*kh+gumpal*.3,qx*kh,qy*kh).a;                                                                                                          // helai: bising yang ditarik menuruni lereng
            // rumput menjuntai dari bibir atas, menyela di lereng, dan menutup kaki yang menyatu dengan lahan
            st=clamp((st-.5)*1.7+.5,0.,1.);float g=(G.a-.5)*1.0+(gumpal-.5)*.9+(st-.5)*.40+(T.a-.5)*.75+.50*(1.-smoothstep(.0,.35+.9*riak,bawah))*smoothstep(-.02,.30,jl)+luar*.50+.10+.09*smoothstep(20.,80.,d),wr=.17+px*.9,hj=smoothstep(.22,.62,gumpal*.45+G.a*.2+riak*.35+(st-.5)*.35);vec3 daun=vec3(1.);
            ${FT ? `if(d<45.&&g>-.45){vec2 e=vec2(.50,.36);vec4 f=textureGrad(bahanT,vec3(q*e,hj>.5?${Bahan.L.rumput}.:${Bahan.L.jerami}.),qx*e,qy*e);float kf=smoothstep(45.,22.,d);g+=(f.a-.43)*1.25*kf;daun=mix(daun,mix(vec3(1.),bhWarna(f),.7)*(1.+.8*(f.a-.43)),kf*min(1.,abs(hj-.5)*8.));}` : ''}float rp=smoothstep(-wr,wr,g);
            vec2 n2=(T.rg-.5)*2.*1.0+(G.rg-.5)*2.*mix(.55,.95,smoothstep(15.,60.,d));
            tanah=mix(mix(vec3(.455,.35,.26),vec3(.545,.435,.33),smoothstep(.35,.65,G.a)),vec3(.635,.53,.405),smoothstep(.50,.78,gumpal*.45+t83*.25+riak*.3)*.75);
            tanah*=.80+.40*smoothstep(.30,.68,gumpal*.7+G.a*.3);tanah*=mix(1.,T.b*2.,.62)*mix(1.,G.b*2.,.45);float kaki=smoothstep(.45,1.,lr)*(1.-luar);tanah*=1.-.24*kaki;tanah*=1.-.28*exp(-jl*jl*30.)*step(0.,jl);
            // gumpal dan batu yang jatuh, makin rapat ke kaki lereng
            if(d<70.&&kaki+luar>.05&&rp<.99){vec4 bq=textureGrad(batu,q*.36,qx*.36,qy*.36);float am=.98-.42*kaki*smoothstep(.30,.62,riak*.6+G.a*.4)-.20*luar,bm=smoothstep(am,am+.05+px*2.,bq.a)*smoothstep(70.,45.,d);tanah=mix(tanah*(1.-.25*smoothstep(am-.16,am,bq.a)*(1.-bm)*smoothstep(70.,45.,d)),mix(vec3(.53,.41,.30),vec3(.50,.44,.36),step(.62,T.a))*(.55+.8*bq.b),bm*.7);n2=mix(n2,(bq.rg-.5)*2.,bm);}
            if(d<75.&&jl>.1){vec2 k0=floor(uv/vec2(.7,.8)),q0=fract(uv/vec2(.7,.8))-.5;float a0=dadu(k0+31.);if(a0<.003){float a1=dadu(k0+7.),a2=a1*6.283,ca=cos(a2),sa=sin(a2);q0=mat2(ca,-sa,sa,ca)*(q0-(vec2(a1,fract(a1*17.))-.5)*.4);vec2 q1=abs(q0)*vec2(.7,.8)/vec2(.05+.07*fract(a1*7.),.035+.05*fract(a1*13.));float f0=max(q1.x,q1.y)+(t83-.5)*.9,w0=w*14.+.08;vec3 sp=a1<.45?vec3(.80,.79,.76):a1<.6?vec3(.36,.47,.60):a1<.72?vec3(.60,.27,.21):vec3(.42,.38,.33);tanah=mix(tanah,sp*(.82+.3*riak),.5*(1.-smoothstep(1.-w0,1.+w0,f0))*min(1.,.25/w0));}}          // sampah kecil: plastik, bungkus, pecahan
            tanah*=1.-.30*smoothstep(-.22,-.02,g)*(1.-rp);Nt=normalize(N+(F*n2.x+(K*sg*N.y-vec3(0.,.6,0.))*n2.y)*.85);                                                                                           // rumput menaungi tanah di tepinya
            if(rp>.004){vec3 r=daun*mix(vec3(.43,.40,.245),vec3(.315,.355,.175),hj)*(.76+.48*st)*(.80+.24*smoothstep(-.1,.45,g))*(.84+.32*T.b);r=mix(tanah*vec3(.92,1.02,.78),r,(.45+.55*smoothstep(-.05,.40,g))*(.55+.45*hj));
                tanah=mix(tanah,r,rp);Nt=normalize(mix(Nt,normalize(N+vec3(0.,.5,0.)+F*(st-.5)*.8),rp));}
        }
        c=mix(tanah,balas,wb);N=normalize(mix(Nt,Nb,wb));
        vec2 by=au<4.?lihatRel(u,ks,h,w+.012):vec2(0.);teduh=1.-by.x*.74*step(h,1.2);
        c=caFoto(c,FOTO_TANAH,N,teduh*tb,bk);                                                                                                // cahaya matahari, langit, dan pantulan yang sama dengan tanah di sebelahnya
        float jauh=uJ[j].x,kuat=smoothstep(jauh-16.,jauh-8.,d)*step(-.05,V.y);
        if(kuat>0.&&u*u<16.){vec2 r=lihatRel(u,dot(V,K)/max(V.y,.004),h,w)*kuat;c=mix(c,vec3(.43,.33,.27)*(sinar(K*(dot(V,K)<0.?-1.:1.),tb)+PANTUL)*mix(1.,tb,.2),r.x);c=mix(c,kepala(V,F)*mix(1.,tb,.7),r.y);}
    }
#ifdef BARU
    else if(vC.x>2.5&&vC.x<6.5){
        if(dot(N,V)<0.)N=-N;bool dt=N.y>.6;float au=abs(u),rn=fract(vC.w),n=0.;vec2 by=lihatRel(u,ks,h,w+.012);teduh=1.-by.x*.74;
        if(vC.x<3.5){                                                                                                 // bantalan kayu: muka atas pudar berdebu, muka samping cokelat merah gelap
            bool uj=abs(dot(N,K))>.7;vec2 q=uj?vec2(vL.y,s)*vec2(3.,3.):vec2(u*.42+rn*7.,(dt?s:vL.y)*4.6+rn*3.),qx=uj?vec2(yx,ux.y)*3.:vec2(ux.x*.42,(dt?ux.y:yx)*4.6),qy=uj?vec2(yy,uy.y)*3.:vec2(uy.x*.42,(dt?uy.y:yy)*4.6);
            n=textureGrad(tepi,q,qx,qy).a;float n2=textureGrad(tepi,q*vec2(2.1,2.7)+.4,qx*vec2(2.1,2.7),qy*vec2(2.1,2.7)).a;bool tua=vC.w>1.;
            vec3 at=tua?mix(vec3(.46,.385,.335),vec3(.35,.265,.22),rn):mix(mix(vec3(.70,.615,.535),vec3(.60,.50,.42),rn),mix(vec3(.615,.42,.295),vec3(.52,.33,.225),rn),smoothstep(.30,.72,au+(n-.5)*.3)),sp=tua?mix(vec3(.27,.175,.14),vec3(.20,.14,.12),rn):mix(vec3(.43,.215,.14),vec3(.34,.165,.11),rn);
            c=dt?at:sp;c*=.62+.52*n+.30*n2;c*=1.-.38*(1.-smoothstep(.0,.055,abs(n2-.42)+max(length(qx),length(qy))*.8))*step(d,35.);                                                                             // urat dan retak searah kayu
            c=mix(c,vec3(.27,.17,.13),exp(-pow((au-TR)/.14,2.))*.62*(.6+.6*n));c=mix(c,c*vec3(.50,.45,.42),exp(-u*u*9.)*smoothstep(.35,.65,rn*.6+n*.4)*.45);
            if(!dt)c*=mix(.50,1.,smoothstep(-.40,-.18,vL.y));if(N.y<-.5)c*=.55;c*=1.-.40*vC.z;
        }else if(vC.x<4.5){float t=smoothstep(.55,.85,N.y);n=textureGrad(tepi,vec2(h*2.+u,s*.6),vec2(ux.x-yx*2.,ux.y*.6),vec2(uy.x-yy*2.,uy.y*.6)).a;vec3 kr=mix(vec3(.31,.215,.165),vec3(.52,.37,.265),smoothstep(.25,.75,n))*mix(.58,1.,smoothstep(.165,.02,h));
            c=mix(kr*(sinar(N,tb)+PANTUL*(1.-max(N.y,0.)))*mix(1.,tb,.2),mix(kepala(V,F),vec3(.45,.40,.36),smoothstep(.019,.027,abs(au-TR)*vC.z)*.75)*mix(1.,tb,.7),t);c=mix(vec3(.36,.29,.25)*mix(.6,1.,tb),c,vC.z);
        }else if(vC.x<5.5){n=textureGrad(tepi,vec2(u,s)*.9,ux*.9,uy*.9).a;float n2=textureGrad(batu,uv/1.4,ux/1.4,uy/1.4).b;c=mix(vec3(.66,.58,.525),vec3(.57,.50,.45),rn)*(.70+.30*n+.25*n2);if(vC.w>1.)c=vec3(.15,.145,.14)*(.7+.6*n);c=mix(c,vec3(.33,.25,.20),exp(-pow((au-TR)/.13,2.))*.4);if(!dt)c*=.7;
        }else{n=textureGrad(tepi,vec2(u*2.,s*.8),ux*vec2(2.,.8),uy*vec2(2.,.8)).a;c=mix(vec3(.31,.205,.165),vec3(.49,.37,.31),dt?.35+.65*n:.35*n)*(dt?1.:.75);c=mix(vec3(.36,.29,.25),c,vC.z);}
        if(vC.x<3.5||vC.x>4.5)c=caFoto(c,FOTO_TANAH,N,teduh*tb,bk);
    }
#endif
    else{
        N=normalize(Ng);if(dot(N,V)<0.)N=-N;                                                                          // beton: bidang datar apa adanya
        bool dt=abs(N.y)>.6;vec2 q=dt?uv:vec2(s,vL.y),qx=dt?ux:vec2(ux.y,yx),qy=dt?uy:vec2(uy.y,yy);float n1=textureGrad(tepi,q*.21,qx*.21,qy*.21).a,n2=textureGrad(tepi,vec2(s*.083,vL.y*.02+.3),vec2(ux.y*.083,yx*.02),vec2(uy.y*.083,yy*.02)).a;c=vec3(.615,.60,.555)*(.84+.22*n1)*(.86+.22*n2);
        float lumut=smoothstep(.45,.8,n2*.6+n1*.4+vC.z*.35);c=mix(c,vec3(.31,.34,.21),lumut*.28*(1.-.55*max(N.y,0.)));c*=1.-.14*smoothstep(.50,.72,n2)*(1.-N.y)-.14*smoothstep(-.35,-1.1,vL.y)*(1.-N.y);
        float rk=abs(n1-.47)/max(max(length(qx),length(qy))*.9,.004),ka=smoothstep(.50,.62,n2*.7+n1*.3);c*=1.-.30*(1.-smoothstep(.5,2.2,rk))*ka*step(d,45.);c=mix(c,vec3(.54,.50,.43),smoothstep(.66,.74,n1)*.3);                       // retak, plester lepas
        c*=1.-.30*smoothstep(.02,.0,abs(fract(s/4.8)-.5)*4.8)*step(d,60.);
        ${FT ? `float kb=smoothstep(65.,25.,d);if(kb>0.)c*=mix(vec3(1.),fotoBahan(q*.38,qx*.38,qy*.38,${Bahan.L.beton}.),kb);` : ''}
#ifdef BARU
        if(vC.x>6.5){float kt=1.-smoothstep(.60,.80,n1*.55+n2*.45+(1.-smoothstep(-.9,-.10,vL.y))*.14);c=mix(c*vec3(1.02,1.,.98),vec3(.97,.94,.90)*(.88+.22*n1),kt*.96);}                                              // cat putih yang mengelupas
#endif
        if(vC.x>1.5&&vC.x<2.5)c=mix(c,fract(vC.z*3.)<.5?vec3(.52,.21,.17):vec3(.70,.68,.64),.85);c=caFoto(c,FOTO_TANAH,N,tb,bk);
    }
    float a=vC.y>=.995?1.:smoothstep(.40,.54,vC.y+((riak-.5)*.55+(t83-.5)*.45+(gumpal-.5)*.9)*1.5*(1.-vC.y)*step(.005,vC.y));if(a<.01)discard;
#ifdef BARU
    c*=1.-clamp(vC.y-1.,0.,1.);                                                                                       // makin gelap di belakang mulut terowongan
#endif
    gl_FragColor=vec4(udara(c,vP),a);
}`;
// Jaring dekat: position = (u, y, geser searah jalur) dari pusat benda; data = (pusat benda dalam jendela, lebar jendela, jarak hilang, slot + 2*jenis), jenis 0 bantalan, 1 rel, 2 penambat, 3 rumput, 4 rel kasar jarak jauh (45 sampai 170 m, hanya saat dilihat hampir mendatar: di situ siluet rel tidak bisa digambar di badan)
const VD = `#define TREL ${TR.toFixed(4)}
precision highp float;precision highp int;precision highp sampler2D;attribute vec3 position;attribute vec3 normal;attribute vec4 data;attribute vec2 sifat;uniform mat4 viewProjection;uniform vec3 eye;uniform sampler2D letak;uniform vec4 slot[2],uK[4];uniform float waktu;
varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
${TARIK}vec4 baca(float x,int b){float i=floor(x);return mix(texelFetch(letak,ivec2(int(i),b),0),texelFetch(letak,ivec2(int(i)+1,b),0),x-i);}
void main(){
    int jn=int(data.w+.5),sl=jn-(jn/2)*2;jn/=2;bool jauh=jn==4;if(jauh)jn=1;vec4 S=slot[sl];float s=data.x+data.y*floor((S.y-data.x)/data.y+.5),x=clamp(s+S.w,0.,S.z);int b=int(S.x+.5)*4;                                   // S = nomor jalur, s mata, panjang tabel, geser tabel
#ifdef BARU
    bool kayu=false;if(jn==2){float W=data.y*.8,p0=data.x*.8,s2=p0+W*floor((S.y-p0)/W+.5),x2=clamp(s2+S.w,0.,S.z);if(baca(x2,b+3).w>.5){s=s2;x=x2;kayu=true;}}                                                      // dek jembatan: penambat mengikuti jarak bantalan kayu 0,48 m
#endif
    vec4 P=baca(x,b),Q=baca(x,b+1);vec2 t=normalize(Q.xy);vec3 K=vec3(t.x,0.,t.y),F=vec3(t.y,0.,-t.x),U=vec3(0.,1.,0.);float cm=cos(P.w),sm=sin(P.w);vec3 K2=K*cm+U*sm,U2=U*cm-K*sm;
    float d=distance(eye,P.xyz),pudar=1.-smoothstep(data.z*.74,data.z*.97,d);if(jauh)pudar*=step(45.,d)*(1.-smoothstep(.045,.085,(eye.y-P.y)/d));float ada=baca(x,b+2).w;
#ifdef BARU
    if(kayu)ada=1.;
#endif
    if(ada<.5)pudar=0.;vec3 q=position;
#ifdef BARU
    if(kayu){float r=q.x<0.?-TREL:TREL;q=vec3(r+(q.x-r)*1.25,-.17+(q.y+.17)*1.9,q.z*1.5);}
#endif
    if(jauh)q.y=mix(-.24,q.y,pudar);float u=q.x;if(jn==1){s+=q.z;q.z=0.;x=clamp(s+S.w,0.,S.z);P=baca(x,b);t=normalize(baca(x,b+1).xy);K=vec3(t.x,0.,t.y);F=vec3(t.y,0.,-t.x);K2=K*cm+U*sm;U2=U*cm-K*sm;}
    if(jn==3){float sg=sifat.x<0.?-1.:1.,f=abs(sifat.x)-1.,uk=sg<0.?Q.z:Q.w,ub=mix(2.16,max(uk-.05,2.2),f),e=clamp((ub-2.62)/max(uk-2.62,.05),0.,1.)*2.;vec3 R=baca(x,sg<0.?b+2:b+3).xyz;float yb=(e<1.?mix(R.x,R.y,e):mix(R.y,R.z,e-1.))-.02;float kr=0.;for(int i=0;i<4;i++)if(uK[i].z>0.&&abs(float(i)-S.x)<.5)kr=smoothstep(uK[i].x-7.,uK[i].x+1.,s)*(1.-smoothstep(uK[i].y-1.,uK[i].y+5.,s));float g=(sin(waktu*1.7+s*1.3+f*9.)*.05+kr*sg*(.42+.22*sin(waktu*23.+s*2.1+f*13.)))*q.y;vP=P.xyz+K*(sg*ub+q.x+g)+U*(yb+q.y*pudar)+F*q.z;if(pudar<=0.||uk<=0.)vP=P.xyz-U*3.;vN=normalize(U*.8+K*normal.x*.5+F*normal.z*.5);u=sg*ub;q.y=yb;}
    else{if(jn==0)q.y=q.y<-.21?q.y:mix(-.212,q.y,pudar);if(jn==2)q.y=mix(-.19,q.y,pudar);if(jn==5)q.y=mix(q.y-.06,q.y,pudar);vP=P.xyz+K2*q.x+U2*q.y+F*q.z;if(pudar<=0.)vP=P.xyz-U*3.;vN=K2*normal.x+U2*normal.y+F*normal.z;}
    vL=vec4(u,q.y,s+q.z,S.x);vC=vec4(float(jn),sifat.y,position.y,position.x);
#ifdef BARU
    vC.w=clamp(ada*2.-1.,0.,1.);if(kayu)vC.y=2.02+sifat.y*.95;
#endif
    vT=t;gl_Position=tarik(vP,jn==3?3.:0.);
}`;
const FD =
  BERSAMA +
  `varying vec3 vP,vN;varying vec4 vL,vC;varying vec2 vT;
void main(){
    int j=int(vL.w+.5);vec3 V=eye-vP,K=vec3(vT.x,0.,vT.y),F=vec3(vT.y,0.,-vT.x),N=normalize(vN);float d=length(V),u=vL.x,s=vL.z,h=-vL.y,ks=dot(sunDir,K)/max(sunDir.y,.2);V/=d;vec3 c;float tb=bayangKereta(uK[j],u,s,h,ks)*caTeduhTanah(vP,d);
    if(vC.x<.5){
        vec4 lj=texture2D(lajur,vec2(u/${(2 * LEBAR).toFixed(1)}+.5,s/${ULANG.toFixed(1)}));float n=texture2D(tepi,vec2(u,s)*.9).a,n2=texture2D(batu,vec2(u,s)*1.7).b;c=mix(vec3(.715,.68,.625),lj.rgb,.35+.65*lj.a)*(.74+.16*n+.12*n2);
#ifdef BARU
        if(uJ[j].z>.5)c=mix(vec3(.46,.35,.27),vec3(.36,.26,.20),n)*(.62+.35*n+.2*n2);else if(uJ[j].y>.5)c=mix(c,(uJ[j].y<1.5?vec3(.80,.70,.635):vec3(.74,.68,.64))*(.70+.42*n2),.62);
#endif
        float id=floor(s/.6),a0=fract(sin(id*12.9898)*43758.5453),a1=fract(a0*57.31),ds=s-(id+.5)*.6;c=mix(c,vec3(.33,.36,.21)*(.7+.6*n2),step(a0,.26)*smoothstep(.42,.74,n*.7+n2*.25+abs(u)*.14)*.55);
        if(a1<.34){float w=max(fwidth(ds),.002),g=abs(ds-(a0-.4)*.10-(n-.5)*.10-u*(a1-.17)*.35)/w;c*=1.-.62*(1.-smoothstep(.6,1.6+.004/w,g))*step(.45,N.y)*min(1.,.012/w)*step(a0-.35,u*(a1<.17?1.:-1.)+.35);}                   // retak rambut melintang di sebagian bantalan
        c=mix(c,c*vec3(.42,.38,.36),exp(-u*u*10.)*smoothstep(.40,.68,n*.45+fract(a0*7.7)*.55)*.8);c*=mix(1.,.74,smoothstep(.5,.05,N.y))*(1.-.25*smoothstep(.012,.0,h<.2?.2-h:0.)*step(N.y,.6));vec2 by=lihatRel(u,ks,h,.02);float ao=1.-.35*smoothstep(.13,.05,abs(abs(u)-TR));N=normalize(N+(K*(n-.5)+F*(n2-.45))*.18);c*=ao*sinar(N,(1.-by.x*.76)*tb)*mix(1.,tb,.2);
    }else if(vC.x<1.5){if(dot(N,V)<0.)discard;
        float t=smoothstep(.55,.85,N.y)*step(-.01,-h+.0035),n=texture2D(tepi,vec2(h*2.+u,s*.6)).a,ao=mix(.58,1.,smoothstep(.165,.02,h));vec3 karat=mix(vec3(.31,.215,.165),vec3(.52,.37,.265),smoothstep(.25,.75,n))*ao;karat=mix(karat,vec3(.43,.38,.34),smoothstep(.030,.008,h)*.6);
        float gs=abs(abs(u)-TR);c=mix(karat*(sinar(N,tb)+PANTUL*(1.-max(N.y,0.)))*mix(1.,tb,.2),mix(kepala(V,F),vec3(.45,.40,.36),smoothstep(.019,.027,gs)*.75)*mix(1.,tb,.7),t);
    }else if(vC.x<2.5){c=vec3(.40,.34,.29)*(.8+.35*vC.y);
#ifdef BARU
        if(vC.y>1.5)c=mix(vec3(.21,.135,.105),vec3(.36,.225,.165),fract(vC.y));
#endif
        c=c*sinar(N,tb*.9)*mix(1.,tb,.2);}
    else if(vC.x>4.5){float n=texture2D(tepi,vec2(u*1.3+s,vC.y*7.+h)*1.9).a;c=mix(vec3(.50,.425,.34),vec3(.74,.65,.53),vC.y*vC.y)*(.80+.40*n);c=mix(c,vec3(.36,.26,.20),step(.86,fract(vC.y*17.))*.5);c=mix(c,c*vec3(.45,.41,.38),exp(-u*u*9.)*.6);if(dot(N,V)<0.)N=-N;vec2 by=lihatRel(u,ks,h,.02);c*=(vec3(.60,.59,.57)*(.90+.10*N.y)+vec3(.62,.56,.47)*max(dot(N,sunDir),0.)/max(sunDir.y,.3)*(1.-by.x*.76)*tb)*mix(1.,tb,.2);}
    else{float t=vC.y;c=t<.30?vec3(.66,.56,.36):t<.48?vec3(.50,.40,.25):t<.75?vec3(.42,.46,.19):vec3(.29,.40,.13);c=mix(c*vec3(.62,.66,.60),c*1.08+vec3(.05,.045,.0),smoothstep(0.,.26,vC.z))*(.82+.36*fract(t*37.));c*=sinar(normalize(vec3(N.x,1.2,N.z)),tb)*mix(1.,tb,.2);c+=c*vec3(1.1,1.,.45)*pow(max(dot(-V,sunDir),0.),4.)*tb*.7;}
#ifdef BARU
    if(vC.x>4.5&&uJ[j].y>.5)c*=vec3(.99,.955,1.04);c*=vC.w;
#endif
    gl_FragColor=vec4(udara(c,vP),1.);
}`;

export { UDARA, VB, FT, FB, VD, FD };
