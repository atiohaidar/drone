// Shader.
import { KLP } from './sosok.js';
import { M } from './jaring.js';
import { GERAK } from './gerak.js';

const VS = u => `precision highp float;precision highp int;
${GERAK}${u.seragam}${u.udara}${u.cahaya}
uniform vec4 lihat;varying vec3 vP,vN,vL,vK;varying vec4 vC,vD,vE;
vec3 buka(float c){return vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;}
void main(){int i=int(o1.x+.5)*${KLP}+int(position.x+.5);vec4 a=ambil(i,0),b=ambil(i,1);float gm=a.w;int g=int(gm/64.+.001);float m=gm-float(g)*64.;vec3 p=a.xyz,n=b.xyz;
 vec4 w=ambil(i,2);if(w.z<.001){gl_Position=vec4(0.,0.,-2.,1.);vP=vN=vL=vK=vec3(0.);vC=vD=vE=vec4(0.);return;}
 if(dot(n,n)<.01)n=vec3(0.,0.,1.);vec4 q=ambil(i,3);vec3 l=p;float bn=fract(o2.z),c=cos(o0.w),d=sin(o0.w);
 if(g==14){vec3 e=o3.xyz,r=o0.xyz+e*p.y;r.y-=length(e.xz)*.055*4.*p.y*(1.-p.y);r.xz+=vec2(e.z,-e.x)*.012*sin(p.y*5.+jam.x*.7);vec3 v=r-eye,s=normalize(cross(e,v));float t=length(v);p=r+s*p.x*max(.0011,t*lihat.x*.42);n=normalize(-v);vP=p;}
 else{
  float gd=(fract(bn*13.7)-.5);if(g<6){float z=1.+gd*.16+.05*step(.5,fract(bn*3.1));if(g==0||g==4)p.xz*=z;else if(g==2||g==3)p.z*=1.+gd*.12;}
  gerak(g,w,q,p,n);
  p*=o1.y;p=vec3(p.x*c+p.z*d,p.y,p.z*c-p.x*d)+o0.xyz;n=vec3(n.x*c+n.z*d,n.y,n.z*c-n.x*d);
  float t=length(p-eye);p+=n*min(t*lihat.x*.16,.03);vP=p;
 }
 vN=n;vL=l;
 vec3 kl=mix(vec3(.74,.56,.44),vec3(.56,.40,.30),fract(bn*5.3));float col=b.w;vec3 c1=buka(o3.x),c2=buka(o3.y),c3=buka(o3.z);vC=vec4(col<-2.5?c3:col<-1.5?c2:col<-.5?c1:col<.5&&g<6?kl:buka(col),m);if(g<6&&m==${M.kepala}.)vC.rgb=kl;
 float k=o3.w;vD=vec4(mod(k,8.),mod(floor(k/8.),8.),floor(k/64.),bn);
 // gelap sentuh dan caping yang menaungi wajah
 vec3 kp=g<6?vec3(0.,1.,0.):vec3(0.);float t2=caTeduh(vP,n*.6),bk=caBuka(vP);vE=vec4(t2,bk*w.z,o2.w,g==3?2.:g<6?1.:0.);vK=kl;
 // badan menaungi kaki dan lengan: sinar dari titik ini ke matahari melewati sumbu badan
 if(g<5&&g!=1){vec4 KK,TT,SS;float tr;sikap(o1.w,o1.z,bn,KK,TT,SS,tr);vec3 s=CA_MATAHARI;float ln=SS.x;vec3 pu=vec3(sin(o0.w)*sin(ln*.8),cos(ln*.8),cos(o0.w)*sin(ln*.8)),pt=o0.xyz+vec3(0.,(.92-(tr>1.5?.36:0.))*o1.y,0.)+pu*.22*o1.y;vec3 r=pt-vP;float tt=dot(r,s);float jr=length(r-s*tt-pu*clamp(dot(r-s*tt,pu),-.2,.2));if(g!=0)vE.x*=mix(1.,smoothstep(.07,.17,jr),smoothstep(.04,.16,tt));}
 gl_Position=viewProjection*vec4(vP,1.);}`;
const FS = u =>
  `precision highp float;precision highp int;
${u.seragam}${u.udara}${u.cahaya}
varying vec3 vP,vN,vL,vK;varying vec4 vC,vD,vE;uniform vec4 lihat;
float ac(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float hl(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ac(i),ac(i+vec2(1.,0.)),f.x),mix(ac(i+vec2(0.,1.)),ac(i+vec2(1.,1.)),f.x),f.y);}
float lipat(int m,vec3 L,float bn){
 if(m==1||m==2){float a=m==1?abs(L.x)*9.+L.z*5.:atan(L.z,abs(L.x)-.088)*1.4,s1=m==1?exp(-pow((L.y-1.08)/.10,2.))+.8*exp(-pow((L.y-.95)/.09,2.))+.7*smoothstep(1.2,1.4,L.y)*step(.1,abs(L.x)):exp(-pow((L.y-.48)/.09,2.))+.9*exp(-pow((L.y-.86)/.10,2.))+.9*smoothstep(.22,.09,L.y);
  float g1=1.-abs(2.*hl(vec2(a*.75+L.y*(m==1?5.:2.5),L.y*(m==1?15.:11.)-a*.55)+bn*30.)-1.),g2=1.-abs(2.*hl(vec2(a*1.5-L.y*7.,L.y*30.+a)+bn*70.)-1.);return smoothstep(0.,1.,g1)*(.45+.6*s1)+smoothstep(0.,1.,g2)*(.08+.35*s1);}
 if(m==10)return hl(L.zy*vec2(16.,34.)+L.x*20.)*.6+.4*hl(L.zy*90.+L.x*60.);
 if(m==12)return hl(L.xy*22.+bn*9.);
 if(m==14)return hl(L.xz*vec2(9.,5.)+L.y*4.)*.7+.35*hl(L.xz*vec2(26.,9.)-L.y*9.)+.55*sin((L.x-(L.x>0.?.35:-.33))*70.+5.*hl(L.xz*7.))*smoothstep(.18,.42,abs(L.z));
 float a=atan(L.z,L.x);if(m==5)return sin(a*9.+L.y*30.+4.*hl(vec2(a*2.,L.y*8.)+bn*20.))*.6+hl(vec2(a*5.,L.y*22.));
 if(m==18)return sin(a*7.+2.5*hl(vec2(a*2.,L.y*4.)+bn*20.))*smoothstep(1.0,.3,L.y)*1.3+hl(vec2(a*4.,L.y*9.));
 return hl(vec2(a*30.,L.y*7.));}
void main(){
 if(vE.z<.999&&ac(gl_FragCoord.xy)>vE.z)discard;
 vec3 v=eye-vP;float jr=length(v);v/=jr;vec3 n=normalize(vN);if(dot(n,v)<0.)n=-n;int m=int(vC.a+.5);vec3 w=vC.rgb,L=vL;float t=vE.x,l=vE.y,kil=0.,ks=.7,dk=1.-smoothstep(14.,42.,jr),tembus=0.,h=0.,kh=0.;float bn=vD.w;vec3 kd=floor(vD.xyz+.5);float jb=step(16.,kd.z);kd.z=mod(kd.z,16.);
 if(m==1||m==2){                                                  // baju dan celana. Lewat batas lengan atau kaki celana = kulit
  float bt=m==1?(kd.x<.5?1.20:kd.x<1.5?1.10:.86):(kd.y<.5?.50:kd.y<1.5?.36:kd.y<2.5?.62:.0);bool kulit=L.y<bt&&(m==2||vE.w>1.5);
  if(kulit){w=vK;if(m==2){float lp=smoothstep(.34,.10,L.y+.09*hl(L.xz*30.+bn*9.));w=mix(w,vec3(.42,.35,.26),lp*step(4.,kd.z));}ks=.55;}
  else{float po=mod(kd.z,4.);vec3 w0=w;float r=kd.z>=8.?1.:0.;
   if(m==1&&r<.5){if(po>.5&&po<1.5)w=mix(w,w*.35+.5,step(.62,fract(L.y*13.)));else if(po>1.5&&po<2.5){float a=smoothstep(.55,.62,fract(L.y*15.)),b=smoothstep(.55,.62,fract((L.x+L.z)*15.));w*=1.-.32*(a+b)*mix(.6,1.,dk);}else if(po>2.5){w=mix(w,vec3(.86,.84,.78),smoothstep(.60,.66,hl(L.xy*42.+bn*50.))*.75);}}
   if(r>.5&&m==1&&vE.w<1.5&&L.y<1.405){vec3 ro=bn>.45?vec3(.94,.36,.07):vec3(.70,.86,.12);w=ro;if(L.y<1.40&&(abs(L.y-1.05)<.026||abs(L.y-1.17)<.026||abs(abs(L.x)-.085)<.020&&L.y>1.17)){w=vec3(.80,.82,.80);kil=.5;}if(L.z>0.&&abs(L.x)<.007)w*=.45;}
   // lipatan kain: garis miring yang rapat di sendi dan pinggang
   w*=.90+.16*hl(L.xy*21.+bn*11.);kh=.0068;
   if(m==2){w*=1.-.35*smoothstep(.3,.05,L.y);if(kd.z>=4.&&kd.z<8.)w=mix(w,vec3(.42,.35,.26),smoothstep(.62,.30,L.y+.2*hl(L.xy*18.+bn*5.))*.65);}}
 }else if(m==0){ks=.5;}
 else if(m==3){vec3 q=vec3(abs(L.x),L.y-1.555,L.z);ks=.5;float rb=smoothstep(.004,-.006,L.z-.012-.9*max(L.y-1.60,0.)*0.+.55*smoothstep(1.60,1.50,L.y)*.10-.10*smoothstep(1.595,1.65,L.y));float al=smoothstep(.006,.002,abs(q.y-.034))*smoothstep(.052,.044,q.x)*smoothstep(.010,.016,q.x)*step(.03,L.z),mt=smoothstep(1.,.55,length(vec2((q.x-.030)/.0165,(q.y-.010)/.0075)))*step(.03,L.z),bb=smoothstep(1.,.4,length(vec2(q.x/.026,(q.y+.064)/.0065)))*step(.04,L.z);
  w=mix(w,vec3(.10,.075,.06),max(rb*(1.-jb),al*.5));w=mix(w,vec3(.13,.09,.075),mt*.7);w=mix(w,w*vec3(.86,.60,.56),bb*.8);w*=1.-.16*smoothstep(1.49,1.455,L.y);}
 else if(m==4){float a=atan(L.z+.008,L.x),r=length(L.xz);w*=.84+.07*sin(a*64.)*dk+.07*sin(r*430.)*dk+.05*sin(r*95.)+.14*hl(vec2(a*6.,r*20.)+bn*9.);w*=mix(1.,.72,smoothstep(.235,.243,r));tembus=.12;}
 else if(m==5){float a=atan(L.z,L.x);kh=.006;w*=.92+.14*hl(L.xy*17.);}
 else if(m==18){float a=atan(L.z,L.x);float po=mod(floor(bn*37.),4.);if(po<1.5){vec2 q=vec2(a*4.,L.y*17.);q=fract(q+vec2(.5*mod(floor(q.y),2.),0.))-.5;float d=length(q);w=mix(w,mix(vec3(.80,.66,.42),w*.4,step(d,.14)),smoothstep(.05,.0,abs(d-.27))*.85*dk+step(d,.14)*dk*.8);w*=.95;}else if(po<2.5){float s1=smoothstep(.40,.46,abs(fract(L.y*7.)-.5)),s2=smoothstep(.40,.46,abs(fract(a*3.2)-.5));w=mix(w,w*.45+.32,.55*s1);w=mix(w,w*.45+.32,.55*s2);}
  kh=.009;w*=1.-.2*smoothstep(.35,.12,L.y);}
 else if(m==6){kil=.9;ks=.18;w*=1.-.35*smoothstep(.45,.1,L.y)*hl(L.xz*9.+L.y*7.)*(1.-vE.w);}
 else if(m==7){w*=.78+.34*hl(vec2((L.x+L.z)*60.,L.y*5.));w*=1.-.35*smoothstep(.04,.0,abs(fract(L.y*3.1)-.5))*dk;}
 else if(m==8){kil=.35;ks=.45;w=mix(w,vec3(.36,.24,.15),.45*smoothstep(.45,.75,hl(L.yz*14.+L.x*9.)));}
 else if(m==9){ks=.6;kil=.10;}
 else if(m==10){float r=dk>.01?lipat(10,L,bn):.5,bc=vC.r<.9&&kd.z>.5?hl(L.zy*7.+bn*40.+L.x*4.):0.;h=r;w*=.90+.20*r*mix(.5,1.,dk);if(vC.r<.9&&kd.z>.5)w=mix(w,buka2(kd.x),smoothstep(.52,.58,bc));kh=.0028;w=mix(w,vec3(.36,.31,.24),.45*smoothstep(.5,.0,L.y)*hl(L.zy*6.)*step(.5,kd.y));ks=.6;kil=.06;}
 else if(m==11){ks=.35;kil=.18;}
 else if(m==12){tembus=.55;kil=.4;ks=.3;kh=.012;}
 else if(m==13){                                                  // jerami: helai halus yang menggantung, warnanya bercampur antara kuning, cokelat, dan kelabu lapuk
  float a=atan(L.z,L.x);a+=.10*(hl(vec2(a*5.+bn*7.,L.y*3.1))-.5)+.035*(hl(vec2(a*17.,L.y*8.+bn*5.))-.5);float s1=hl(vec2(a*6.,L.y*2.3)+bn*9.),s2=hl(vec2(a*31.,L.y*2.7+s1*3.)),fy=fwidth(L.y),s3=mix(.5,hl(vec2(a*110.,L.y*5.+s2*6.)),1.-smoothstep(.012,.045,fy)),s4=mix(.5,hl(vec2(a*290.,L.y*9.+s2*11.)),1.-smoothstep(.003,.011,fy));
  w*=.64+.28*s1+.20*s2+.24*s3+.20*s4;w=mix(w,dot(w,vec3(.34))*vec3(1.08,1.,.84),.25*smoothstep(.42,.72,hl(vec2(a*2.6,L.y*2.2)+bn*31.)));w*=1.05-.14*smoothstep(.36,.10,s3)*dk;w*=mix(.62,1.,smoothstep(-.02,.30,L.y));}
 else if(m==14){                                                  // karung anyaman plastik: garis cetak pudar, tanah menempel di bawah
  float pt=1.-smoothstep(.0012,.0035,fwidth(L.z)+fwidth(L.x));w*=.93+.07*sin(L.z*620.)*sin(L.x*620.)*pt;kh=.011;float x=abs(L.x-(L.x>0.?.35:-.33)),cap=smoothstep(.012,.0,abs(x-.10))+smoothstep(.006,.0,abs(x-.125));w=mix(w,vec3(.10,.30,.22),cap*.75*(.6+.4*hl(L.xz*40.)));{vec2 lg=vec2(x,L.z+.02);float hr=step(.0,sin(L.z*74.+2.*sin(L.z*31.)))*step(abs(lg.x),.045)*step(abs(lg.y),.15);w=mix(w,vec3(.52,.13,.10),hr*.48*step(.2,L.y+.12)*(.5+.5*hl(L.xz*46.)));}w=mix(w,vec3(.40,.33,.24),(.10+.22*hl(L.xz*6.+L.y*5.+bn*7.))*smoothstep(.24,-.02,L.y)+.10*smoothstep(.40,.8,hl(L.xz*4.+bn*21.)*.7+.3*hl(L.xz*19.+L.y*13.)));}
 else if(m==15){float a=atan(fract(L.z)-.5,L.x);w*=.70+.30*sin(L.x*120.+L.z*120.)*sin(L.y*120.)*dk;}
 else if(m==16){bool ny=mod(floor(kd.z/4.),2.)>.5;w=ny?mix(vK,vec3(.42,.35,.26),.65):(L.y>.036&&kd.y<2.5&&kd.z<8.&&L.z>-.04?vK:mix(vec3(.10,.09,.085),vec3(.30,.24,.18),.45*step(8.,kd.z)));}
 else if(m==17){kil=1.6;ks=.05;}
 // lipatan jadi kemiringan permukaan, hanya di dekat mata
 if(kh>0.&&dk>.01){if(m!=10)h=lipat(m,L,bn);vec3 lx=dFdx(L),ly=dFdy(L);float hx=lipat(m,L+lx,bn)-h,hy=lipat(m,L+ly,bn)-h;vec3 X=dFdx(vP),Y=dFdy(vP),r1=cross(Y,n),r2=cross(n,X);float D=dot(X,r1);vec3 gr=(hx*r1+hy*r2)*sign(D);vec3 n2=normalize(abs(D)*n-gr*kh*dk);n=mix(n,n2,step(1e-14,abs(D)));w*=1.-.16*dk*(1.-smoothstep(.0,.45,h));}
 if(m==19){gl_FragColor=vec4(mix(vec3(.80,.81,.82),kabut,.45+.5*smoothstep(12.,90.,jr)),1.);return;}
 vec3 T=caTerang(n,t,l);
 if(m==0||m==3)T+=vec3(.055,.018,.008)*t*max(0.,1.-abs(dot(n,CA_MATAHARI)));                              // kulit: cahaya merembes tipis di batas teduh
 if(tembus>0.)T+=caTerang(-n,t,l)*tembus;
 vec3 c=caPasang(w,T);vec3 r=reflect(-v,n);float fr=pow(1.-max(dot(n,v),0.),5.);
 if(kil>0.){c=mix(c,pantulLangit(r,ks),clamp((.04+.5*fr)*kil,0.,.8)*(.4+.6*l));vec3 hv=normalize(v+CA_MATAHARI);float e=mix(12.,240.,(1.-ks)*(1.-ks));c+=vec3(1.,.96,.88)*pow(max(dot(n,hv),0.),e)*kil*t*.55;}
 else if(m==0||m==3){vec3 hv=normalize(v+CA_MATAHARI);c+=vec3(1.,.95,.88)*pow(max(dot(n,hv),0.),22.)*t*.09;}
 c+=pantulLangit(r,1.)*fr*.10*l*(1.-kil*.5);
 gl_FragColor=vec4(udara(clamp(c,0.,1.),vP),1.);}`.replace(
    'void main(){',
    'vec3 buka2(float k){return k<.5?vec3(.90,.87,.80):k<1.5?vec3(.12,.10,.09):k<2.5?vec3(.40,.25,.14):vec3(.62,.44,.26);}\nvoid main(){',
  );
// bayangan: 8 kapsul dijatuhkan ke bidang tanah, dihitung di vertex, jaraknya di fragment. o3 = kemiringan tanah x,z, tinggi pelaku di atas tanah, kuat
const VSB = u => `precision highp float;precision highp int;
${GERAK}${u.seragam}${u.cahaya}
varying vec2 vU;varying vec3 vP;varying vec4 k0,k1,k2,k3,k4,k5,k6,k7;varying vec4 vA,vB,vF;
void main(){vec4 K[8];float R[8];vec3 s=CA_MATAHARI;float c=cos(o0.w),d=sin(o0.w),sd=max(length(s.xz),.001);vec2 a=s.xz/sd,b=vec2(-a.y,a.x);vec2 lo=vec2(1e5),hi=vec2(-1e5);float sy=s.y,pb=1./max(sy-dot(o3.xy,s.xz),.12);
 int o=int(o1.x+.5)*${KLP};
 for(int i=0;i<8;i++){vec4 r=ambil(o+i*2,1);R[i]=r.x*o1.y;if(r.x<0.){K[i]=vec4(0.);R[i]=-1.;continue;}vec4 h;for(int e=0;e<2;e++){int j=o+i*2+e;vec4 p4=ambil(j,0);vec3 p=p4.xyz,n=vec3(0.);gerak(int(p4.w/64.+.001),ambil(j,2),ambil(j,3),p,n);p*=o1.y;p=vec3(p.x*c+p.z*d,p.y+o3.z,p.z*c-p.x*d);float t=max(p.y-dot(o3.xy,p.xz),0.)*pb;vec2 q=p.xz-s.xz*t;q=vec2(dot(q,a)*sy,dot(q,b));lo=min(lo,q-R[i]);hi=max(hi,q+R[i]);if(e==0)h.xy=q;else h.zw=q;}K[i]=h;}
 lo-=.16;hi+=.16;vec2 ls=length(o3.xy)>9.?vec2(0.):vec2(0.);vec2 q=mix(lo,hi,position.xy);vU=q;vec2 x=a*(q.x/sy)+b*q.y;vec3 g=o0.xyz-vec3(0.,o3.z,0.);vP=g+vec3(x.x,dot(o3.xy,x)+.035,x.y);
 k0=K[0];k1=K[1];k2=K[2];k3=K[3];k4=K[4];k5=K[5];k6=K[6];k7=K[7];vA=vec4(R[0],R[1],R[2],R[3]);vB=vec4(R[4],R[5],R[6],R[7]);vF=vec4(caTeduh(g+vec3(0.,.35,0.),vec3(0.,1.,0.)),caBuka(g),o3.w*o2.w,sy);
 gl_Position=viewProjection*vec4(vP,1.);gl_Position.z-=min(.10,.004*length(vP-eye)+.02)*${'.32'}/max(gl_Position.w,.2);}`;
const FSB = u => `precision highp float;
${u.seragam}${u.cahaya}
varying vec2 vU;varying vec3 vP;varying vec4 k0,k1,k2,k3,k4,k5,k6,k7;varying vec4 vA,vB,vF;
float kp(vec4 k,float r){if(r<0.)return 1.;vec2 e=k.zw-k.xy,p=vU-k.xy;float t=clamp(dot(p,e)/max(dot(e,e),1e-6),0.,1.),d=length(p-e*t)-r,s=.012+.018*length(vU);return smoothstep(-s,s,d);}
void main(){float a=kp(k0,vA.x)*kp(k1,vA.y)*kp(k2,vA.z)*kp(k3,vA.w)*kp(k4,vB.x)*kp(k5,vB.y)*kp(k6,vB.z)*kp(k7,vB.w);a=(1.-a)*vF.z*.9;
 vec2 q=vec2(vU.x/vF.w,vU.y);float ks=exp(-dot(q,q)*9.)*.30*vF.z;                                         // gelap sentuh di kaki
 vec3 n=vec3(0.,1.,0.),A=caTerang(n,vF.x,vF.y),D=caTerang(n,0.,vF.y);vec3 f=mix(vec3(1.),D/A,a)*(1.-ks);f=mix(vec3(1.),f,exp(-length(vP-eye)*(haze+fogD)*1.6));gl_FragColor=vec4(f,1.);}`;

export { VS, FS, VSB, FSB };
