// Tanah asli dari paket peta: tanah, daerah sekitar, cakrawala, langit. Satu nama global: Tanah. Antarmuka di KONTRAK.md, format paket di alat/paket.py.
// Bentuk: satu potongan kisi 32x32 sel dipakai berulang (satu draw call), pohon-empat di CPU, titik ganjil digeser halus ke permukaan tingkat berikutnya jadi tidak ada retakan atau loncatan.
// Titik kisi tepat di tengah sel data tinggi, tiap sel dibelah dari pojok barat laut ke tenggara. T.tinggi() dan Tanah.GLSL_TINGGI memakai segitiga yang sama, jadi cocok dengan gambar.
const Tanah = (() => {
const UK = 960, N = 1024, SEL = UK / N, B = BABYLON, TK = 5, LUAR = [760, 1500, 1660]; // LUAR: mulai diratakan, rata penuh dan kabut penuh, batas gambar (jarak dari pusat, m)
const BARIS = .27;                                                              // jarak antar baris padi (m); garis tengah baris di kelipatannya dari titik (0,0)
const PETAK_PADI = [6.4, 24], RUMPUN = 32;                                     // satu ulangan tekstur padi: panjang searah baris (m), jumlah baris; rumpun per baris (tiap 20 cm)

// ---------- potongan GLSL yang boleh dipakai modul lain ----------
// GLSL_UDARA butuh uniform: vec3 eye,sunDir,kabut; float haze,fogD,fogK,udaraArah (deklarasinya di GLSL_SERAGAM). udaraArah 0 (tidak diisi) = persis rumus KONTRAK, 1 = kabut ikut arah matahari dan biru tertutup lebih dulu.
//   Diukur dari hutan gelap di frame asli: tebal kabut per meter .0007 sampai .0013 ke arah matahari dan .0006 sampai .0009 membelakanginya, merah : hijau : biru = .87 : 1 : 1,2; yang jauh berbeda hanya terangnya.
//   udara(c,p) warna titik p setelah ditutup kabut;  udaraLebih(c,p,t) sama dengan tambahan tebal t;  langit(v) warna langit arah v (panjang 1), di bawah cakrawala = kabut tak hingga
const GLSL_SERAGAM = `uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n`;
const GLSL_UDARA = `
float udHadap(vec3 v){return dot(v.xz,sunDir.xz)/max(length(sunDir.xz),.001)*udaraArah;}
vec3 udTerang(vec3 k,float a){return a>0.?mix(k,vec3(.985,.987,.985),.82*a*a):k*(1.-vec3(.09,.06,.035)*a*a);}
vec3 udaraLebih(vec3 c,vec3 p,float lebih){vec3 v=p-eye;float d=length(v),a=udHadap(v/max(d,.001)),t=d*(haze+fogD*exp(-fogK*max(p.y,0.)))*(1.+a*(a>0.?.3*a:.38*abs(a)))+lebih;
 return mix(udTerang(kabut+vec3(.075,.06,.045)*udaraArah*smoothstep(.5,3.2,t),a),c,exp(-t*mix(vec3(1.),vec3(.88,1.,1.18),udaraArah)));}
vec3 udara(vec3 c,vec3 p){return udaraLebih(c,p,0.);}
vec3 langit(vec3 v){float e=max(v.y,0.),a=udHadap(v),s=max(dot(v,sunDir),0.),s4=s*s;s4*=s4;vec3 k=kabut+mix(vec3(.075,.06,.045),vec3(.035,.03,.03),smoothstep(0.,.6,e));
 a=a>0.?a*(1.-.35*e):a;k=udTerang(k,a);return mix(k,vec3(.995,.995,.99),clamp((.55*s4+.45*s4*s4*s4)*smoothstep(0.,.3,e),0.,1.)*udaraArah);}
`;
// GLSL_TINGGI butuh uniform highp sampler2D tinggiT (T.tinggiT) dan vec4 luar (T.luar). tinggiTanah(xz) = T.tinggi(x,z)
const GLSL_TINGGI = `
int tnCermin(int i){i=i&${2 * N - 1};return i>${N - 1}?${2 * N - 1}-i:i;}
float tnTitik(ivec2 g){float h=texelFetch(tinggiT,ivec2(tnCermin(g.x),tnCermin(g.y)),0).r;vec2 w=(vec2(g)+.5)*${SEL}-${UK / 2}.;float r=dot(w,w);return r>luar.y*luar.y?mix(h,luar.x,smoothstep(luar.y,luar.z,sqrt(r))):h;}
float tinggiTanah(vec2 w){vec2 q=(w+${UK / 2}.)/${SEL}-.5,f=fract(q);ivec2 g=ivec2(floor(q));float a=tnTitik(g),b=tnTitik(g+1);return f.x>f.y?mix(a,tnTitik(g+ivec2(1,0)),f.x-f.y)+(b-a)*f.y:mix(a,tnTitik(g+ivec2(0,1)),f.y-f.x)+(b-a)*f.x;}
`;

// latar(v,q,x,y): langit ditambah gambar cakrawala, dipudarkan kabut setebal tanah terjauh (1660 m) supaya tidak lebih jelas dari bukit di depannya. Tanah yang jauh larut ke latar yang sama, jadi tidak ada celah atau garis. x,y turunan dari sudut(v)
const GLSL_LATAR = `uniform sampler2D cakraT;
vec2 sudut(vec3 v){return vec2(atan(v.x,-v.z)/6.2831853+.5,(14.-degrees(asin(clamp(v.y,-1.,1.))))/20.);}
vec3 latar(vec3 v,vec2 q,vec2 x,vec2 y){vec3 c=langit(v);if(q.y>0.&&q.y<1.){float a=udHadap(v);x.x-=floor(x.x+.5);y.x-=floor(y.x+.5);vec4 k=textureGrad(cakraT,q,x,y)*(1.-smoothstep(.9,1.,q.y))*(a>0.?1.-.6*a*a:1.)*min(1.,1.6*exp(-1660.*haze));c=c*(1.-k.a)+k.rgb;}return c;}
`;

const VERT = `precision highp float;precision highp int;
attribute vec3 position;attribute vec4 simpul;uniform mat4 viewProjection;uniform highp sampler2D tinggiT;uniform vec4 lod,luar;varying vec3 vP;
${GLSL_TINGGI}
void main(){float s=simpul.z;vec2 p=simpul.w>0.?floor(position.xz*.5):position.xz,g=simpul.xy+p*s,w=(g+.5)*${SEL}-${UK / 2}.,q=w-lod.xy;ivec2 i=ivec2(floor(g+.5)),o=ivec2(mod(p,2.)*s+.5);
 float m=s<1.5?.6:.86,a=s>${2 ** (TK - 1)}.-.5?0.:clamp((sqrt(dot(q,q)+lod.z)/(lod.w*s)-m)/(1.-m),0.,1.),h=tnTitik(i);
 if(a>0.&&o.x+o.y>0)h=mix(h,.5*(tnTitik(i-o)+tnTitik(i+o)),a);
 vP=vec3(w.x,h,w.y);gl_Position=viewProjection*vec4(vP,1.);}`;

// kelasA: R sawah berair, G sawah hijau, B rumput (pematang, semak, lantai hutan), A air.  kelasB: R jalan, G rel, B tahap padi, A bagian semak kering dari B.  normalT: RG arah, B cekungan, A rumput liar.
// kelas 'lain' dan jalan yang tidak abu-abu memakai butir rumput kalau fotonya hijau, tanah dan kerikil kalau tidak.
// butirT: R rumput, G kerikil, B tanah, A bercak besar; semua rata-rata .5 jadi dari jauh hilang sendiri lewat mipmap
const GLSL_BARIS = `float barisPadi(vec2 P,vec2 tegak){return dot(P,tegak)+.12*sin(P.x*.61+1.7*sin(P.y*.31))+.07*sin(P.y*1.07-P.x*.42);}\n`; // nomor baris padi (bulat = tengah baris), sedikit berkelok seperti ditanam tangan; tegak = [cos arahBaris, sin arahBaris] / jarakBaris

// padiT, satu ulangan = PETAK_PADI meter: R tutupan rumpun muda, G terang daun x tutupan, B terang tajuk rapat. padi = [arah searah baris / ulangan, rata-rata R, G, B]; rata-ratanya dikembalikan ke warna foto, jadi dari jauh hilang sendiri lewat mipmap tanpa pola palsu
// warnaT: RGB warna petak sawah dan pematang yang dilukis dari kelas dan petak (bukan foto), sudah disinari menurut lereng; A jarak ke tengah pematang / 4 m
// cahaya.js boleh ada atau tidak: potongannya dibaca saat pasang
const cahayaGL = () => window.Cahaya && Cahaya.GLSL_INTI ? Cahaya.GLSL_INTI + 'vec3 tnSinar(vec3 c,vec3 p,float d,out float t){t=caTeduhTanah(p,d);return caFoto(c,FOTO_TANAH,vec3(0.,1.,0.),t,caBuka(p));}\n' : 'vec3 tnSinar(vec3 c,vec3 p,float d,out float t){t=1.;return c;}\n';
const frag = () => `precision highp float;varying vec3 vP;
uniform sampler2D tanahT,kelasA,kelasB,normalT,butirT,riakT,padiT,warnaT;uniform vec4 tn,baris,luar;uniform vec3 padi;
${GLSL_SERAGAM}${GLSL_UDARA}${GLSL_LATAR}${GLSL_BARIS}${cahayaGL()}void main(){
 vec3 v=vP-eye;float d=length(v);v/=d;vec2 P=vP.xz,uv=P/${UK}.+.5,gx=dFdx(P),gy=dFdy(P),ux=gx/${UK}.,uy=gy/${UK}.,sd=sudut(v),sx=dFdx(sd),sy=dFdy(sd),pl=vec2(P.x*.8-P.y*.6,P.x*.6+P.y*.8)/31.;
 vec3 c,n=vec3(0.,1.,0.);float lg=.5*log2(max(dot(gx,gx),dot(gy,gy)))+9.4;vec4 L=textureLod(butirT,pl,lg-4.95),W=vec4(1.),D=vec4(0.);
 float dekat=1.-smoothstep(tn.x*.4,tn.x,d),tengah=1.-smoothstep(110.,300.,d),bercak=(L.a-.5)*2.,liar=0.,tahap=.35,buka=1.,genang,pem=0.,rapat=1.-smoothstep(8.,40.,d),tm;
 vec2 uk=uv+(L.rg-.5)*.0005*dekat;vec4 A=dekat>0.?textureGrad(kelasA,uk,ux,uy):textureLod(kelasA,uv,max(lg-9.4-.0931,0.)),K=vec4(0.);
 // tajamkan topeng halus: tepi tetap melengkung tetapi tidak lebar. Dua macam sawah tetap bercampur menurut basahnya
 float sw=A.x+A.y,w=A.x/max(sw,.001),sm=0.;
 if(sw>.01){W=textureGrad(warnaT,uv,ux*.8,uy*.8);pem=1.-smoothstep(.1,.28,W.a);}
 if(dekat>0.)K=textureGrad(kelasB,uk,ux,uy);else if(sw+A.z+A.w<.9)K=textureLod(kelasB,uv,max(lg-9.4,0.));
 float o=max(0.,1.-dot(A,vec4(1.))-K.r-K.g);vec4 a=vec4(sw,A.z,A.w,o);
 if(dekat>0.){vec4 b=a*a*a;vec2 e=K.rg*K.rg*K.rg;float j=1./max(dot(b,vec4(1.))+e.x+e.y,1e-4);a=mix(a,b*j,dekat);K.rg=mix(K.rg,e*j,dekat);}
 sm=a.x;
 if(sm<.985||dekat>0.&&W.a<.4){float l=L.b*9.,li=floor(l),t=smoothstep(.3,.7,l-li);vec2 pa=P/4.6,x=gx/4.6,y=gy/4.6;                                         // rincian: dua letak acak dari tekstur yang sama supaya ulangannya tidak kelihatan
  if(dekat>0.){if(t<1.)D=textureGrad(butirT,pa+sin(vec2(3.,7.)*li)*.5,x,y)*(1.-t);if(t>0.)D+=textureGrad(butirT,pa+sin(vec2(3.,7.)*(li+1.))*.5,x,y)*t;D=(D*2.-1.)*dekat;}}
 if(sm<.985){c=textureGrad(tanahT,uv+D.rb*.0002*rapat,ux*.7,uy*.7).rgb;                                                               // titik foto 23 cm terlihat kabur dari dekat: tepinya dibuat bergerigi mengikuti butir
  float warni=smoothstep(.04,.11,max(c.r,c.g)-c.b);
  c*=1.-.3*smoothstep(.48,.75,c.g)*a.w*warni;
  if(tengah>0.){vec2 q=vec2(P.x*.6+P.y*.8,P.y*.6-P.x*.8)/19.;vec4 S=textureLod(butirT,q,lg-4.25);          // rumpun rumput dan semak di atas tanah kering, 0,3 sampai 4 m
   float r=smoothstep(.44,.6,S.a+(L.a-.5)*.5+D.r*.09+D.a*.12),k=(a.y+(a.w+K.r)*warni)*tengah,h=smoothstep(-.03,.05,c.g-c.r);
   vec3 kering=c*vec3(1.,1.,.94)+vec3(.035,.026,.012),rumput=mix(c*vec3(.86,.9,.76),c*vec3(.74,.82,.66),h);c=mix(c,mix(kering,rumput,r)*(1.+(S.r-.5)*.9*(1.-.5*dekat)),k*.85);
   float ru=D.r*(.5+.5*r)+D.b*.35*(1.-r)+D.g*.3*(1.-r);c*=1.+dekat*(ru*k+(D.b*.2+D.g*.12)*a.w*(1.-warni)+D.g*.85*K.g+(D.b*.12+D.g*.08)*K.r+bercak*.1*(a.y+a.w));}
 }else c=W.rgb;
 if(sm>.015){vec3 s=W.rgb;
  if(dekat>0.){                                                       // pematang tajam: tepi tidak rata oleh rumpun rumput, kaki lumpur basah gelap, punggung rumput kering dan setapak
   float J=W.a*4.+D.a*.16+D.r*.13,lb=max(length(gx),length(gy)),p=1.-smoothstep(.5-lb,.62+lb,J),kaki=smoothstep(.4,.6,J)*(1.-smoothstep(.62,1.05+lb,J)),q=smoothstep(-.35,.5,D.a+bercak*.6);
   vec3 rm=mix(vec3(.51,.47,.31),vec3(.34,.40,.18),q)*(.55+dot(s,vec3(.36)))*(1.+D.r*.7+D.b*.3);s=mix(s,s*vec3(.62,.6,.55),kaki*.6*dekat);s=mix(s,rm,p*dekat);pem=mix(pem,p,dekat);
  }
  s*=1.-.34*pem*max(udHadap(v),0.);c=mix(c,s,sm);A.xy*=1.-pem;
 }
 if(dekat>0.){vec4 M=textureGrad(normalT,uv,ux,uy);liar=M.a*sm*dekat;tahap=mix(tahap,K.b,dekat);
  c*=1.+D.r*liar*.3;
  if(A.x+A.w>.02){vec4 k=textureGrad(riakT,P/3.1,gx/3.1,gy/3.1)*2.-1.;vec2 e=(k.xy*cos(tn.w)+k.zw*sin(tn.w))*(A.w>A.x?.1:.022);n=normalize(vec3(e.x,1.,e.y));}
  vec3 m=vec3(M.r*2.-1.,0.,M.g*2.-1.);m.y=sqrt(max(1.-dot(m,m),.04));c*=1.+dekat*(1.-sm)*(.42*(clamp(dot(m,sunDir)/sunDir.y,.25,1.5)-1.)-.3*(M.b-.25)*step(.25,M.b));
 }
 float tp=max(abs(P.x),abs(P.y));if(tp>${UK / 2 - 2}.){vec2 k=textureLod(kelasB,uv,2.).rg;vec4 S=textureLod(butirT,P/23.,lg-4.5);c=mix(c,mix(vec3(.45,.41,.27),vec3(.29,.35,.16),smoothstep(.38,.62,S.a+(L.a-.5)*.7))*(.7+.6*S.r),smoothstep(.05,.3,k.x+k.y)*smoothstep(${UK / 2 - 2}.,${UK / 2 + 14}.,tp));}   // cermin di luar peta: jalan dan rel tidak ikut, diganti semak
 // rumpun padi dalam baris. Hanya diambil selama barisnya masih lebih lebar dari titik layar
 vec2 gb=vec2(dot(gx,baris.xy),dot(gy,baris.xy));float g2=dot(gb,gb);if(g2<.5&&A.x+A.y>.02){
  vec2 al=vec2(-baris.y,baris.x)*${BARIS / PETAK_PADI[0]};vec3 q=textureGrad(padiT,vec2(dot(P,al),barisPadi(P,baris.xy)/${PETAK_PADI[1]}.),vec2(dot(gx,al),gb.x/${PETAK_PADI[1]}.)*.75,vec2(dot(gy,al),gb.y/${PETAK_PADI[1]}.)*.75).rgb;
  float f=1.-smoothstep(.2,.5,g2),h=mix(.8,1.6,smoothstep(.0,.45,tahap))*(1.+.5*bercak)*(1.25+.35*v.y),k=min(q.r*h,1.),kr=padi.x*h;vec3 daun=c*.3+vec3(.085,.19,.015),air=max((c-daun*padi.y*h)/(1.-kr),c*.6);air=mix(air,vec3(dot(air,vec3(.3,.6,.1)))*vec3(1.02,1.,.93),.4);
  c=mix(c,(A.x*(air*(1.-k)+daun*min(q.g*h,1.))+A.y*c*(.42+.58*q.b/padi.z)+c*max(0.,1.-A.x-A.y)),f*(1.-.5*liar));buka=mix(1.,(1.-k)/(1.-kr),f);
 }
 c*=1.+bercak*(A.x+A.y)*.07;c=tnSinar(max(c,0.)*tn.z*(1.-.14*max(udHadap(v),0.)),vP,d,tm);                       // melawan matahari yang terlihat sisi teduhnya
 // pantulan langit di air, hanya di sela rumpun: makin miring dan makin ke arah matahari makin kuat, pada sudut sangat miring tertutup batang padi. Warna foto digelapkan dulu supaya rata-ratanya kembali ke foto
 genang=A.x*(1.+.35*bercak);if(A.x+A.w>.02){float s=max(-v.y,.02),f=clamp(-dot(v,n),.02,1.),q=1.-f,F=q*q;F=.02+.98*F*F*q;vec3 r=reflect(v,n);r.y=abs(r.y);
  float h=max(udHadap(r),0.),k=max(dot(r,sunDir),0.);k*=k;k*=k;k*=k;k*=k;k*=k;k*=k;c*=1.-.1*A.x*min(buka,1.);c=mix(c,langit(r),clamp(F*(1.+1.9*h*h)*(A.w+genang*exp(-.15*sqrt(1.-s*s)/s)*buka),0.,.85))+k*k*k*.5*tm*(A.w+genang*buka)*vec3(1.,.98,.94);}
 float R=length(P);c=udara(c,vP);if(R>${UK / 2}.)c=mix(c,latar(v,sd,sx,sy),smoothstep(${UK / 2 + 120}.,luar.z,R));
 gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`;

const LVERT = `precision highp float;attribute vec3 position;uniform mat4 view,projection;varying vec3 vA;
void main(){float s=projection[2][3];vA=transpose(mat3(view))*vec3((position.xy-s*projection[2].xy)/vec2(projection[0][0],projection[1][1]),s);gl_Position=vec4(position.xy,1.,1.);}`;
const LFRAG = `precision highp float;varying vec3 vA;
${GLSL_SERAGAM}${GLSL_UDARA}${GLSL_LATAR}
void main(){vec3 v=normalize(vA);vec2 q=sudut(v);vec3 c=latar(v,q,dFdx(q),dFdy(q));
 gl_FragColor=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`;

// ---------- bahan yang dihitung sekali saat pasang ----------
const acak = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function derau(n, f0, oktaf, turun, benih) {                                       // derau halus yang bersambung di tepi, n x n
  const h = new Float32Array(n * n), r = acak(benih); let kuat = 1;
  for (let o = 0, f = f0; o < oktaf; o++, f *= 2, kuat *= turun) {
    const g = new Float32Array(f * f), i0 = new Int32Array(n), i1 = new Int32Array(n), w = new Float32Array(n); for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
    for (let i = 0; i < n; i++) { const q = i * f / n, k = Math.floor(q), t = q - k; i0[i] = k % f; i1[i] = (k + 1) % f; w[i] = t * t * (3 - 2 * t); }
    for (let y = 0, k = 0; y < n; y++) { const a = i0[y] * f, b = i1[y] * f, t = w[y]; for (let x = 0; x < n; x++, k++) { const p = i0[x], q = i1[x], s = w[x], u = g[a + p] + (g[a + q] - g[a + p]) * s, l = g[b + p] + (g[b + q] - g[b + p]) * s; h[k] += (u + (l - u) * t) * kuat; } }
  } return h;
}
function kemas(A, kanal, data, sebar) {                                            // rata-rata tepat .5 dan sebaran tetap, supaya warna foto dari jauh tidak berubah
  let m = 0, s = 0; for (const v of A) m += v; m /= A.length; for (const v of A) s += (v - m) ** 2; s = Math.sqrt(s / A.length) || 1; let e = 0;
  for (let i = 0; i < A.length; i++) { A[i] = Math.max(0, Math.min(1, .5 + (A[i] - m) / s * sebar)); e += A[i] - .5; } e /= A.length; for (let i = 0, j = kanal; i < A.length; i++, j += 4) data[j] = Math.max(0, Math.min(255, Math.round((A[i] - e) * 255)));
}
function butir(sun, n = 1024) {                                                    // rincian 4,6 m per ulangan, sudah disinari dari arah matahari
  const D = new Uint8Array(n * n * 4), r = acak(11), M = n - 1, sx = sun[0], sy = sun[1], sz = sun[2], R = new Float32Array(n * n).fill(.2), K = new Float32Array(n * n).fill(.12), low = derau(n, 5, 6, .55, 3);
  // rumput: rumpun helai menyebar dari tengah, tiap helai membawa bayangan tipis
  for (let t = 0; t < 2600; t++) { const cx = r() * n, cy = r() * n, a0 = r() * 6.283, besar = .5 + r() * .8, v0 = .45 + r() * .45, nh = 12 + r() * 14 | 0;
    for (let h = 0; h < nh; h++) { const a = a0 + h * 2.4 + r(), L = (14 + r() * 26) * besar, dx = Math.cos(a), dy = Math.sin(a), l = (r() - .5) * .03, x0 = cx + (r() - .5) * 16, y0 = cy + (r() - .5) * 16, v = v0 + r() * .3, w = r() < .5 ? 1 : 2;
      for (let q = 0; q < 2; q++) for (let s = 0; s < L; s++) { const u = s / L, b = l * s * s, x = x0 + dx * s - dy * b - (q ? 0 : sx * 5 * u), y = y0 + dy * s + dx * b - (q ? 0 : sz * 5 * u), c = q ? v * (.5 + .6 * u) : -1; for (let k = 0; k < w; k++) { const j = ((y + k * dx | 0) & M) * n + ((x - k * dy | 0) & M); if (q) R[j] = c; else R[j] *= .82; } } } }
  // kerikil: batu bulat tidak rata, terang di sisi matahari, celah gelap
  for (let t = 0; t < 15000; t++) { const cx = r() * n, cy = r() * n, q = 3.2 + r() * r() * 6.5, p1 = r() * 6.28, p2 = r() * 6.28, v = .6 + r() * .5, m = Math.ceil(q * 1.25);
    for (let y = -m; y <= m; y++) for (let x = -m; x <= m; x++) { const a = Math.atan2(y, x), e = Math.hypot(x, y) / (q * (1 + .13 * Math.cos(2 * a + p1) + .09 * Math.cos(3 * a + p2))); if (e >= 1) continue; const z = Math.sqrt(1 - e * e), l = Math.max(0, x / q * sx * .8 + z * sy + y / q * sz * .8); K[((cy + y | 0) & M) * n + ((cx + x | 0) & M)] = v * (.3 + .75 * l) * (e > .86 ? .7 : 1); } }
  // tanah: gumpalan halus yang disinari miring
  const h = derau(n, 16, 6, .62, 5), T = new Float32Array(n * n), ox = Math.round(sx * 4), oz = Math.round(sz * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; T[i] = h[i] - h[((y + oz) & M) * n + ((x + ox) & M)] + .16 * h[i]; }
  kemas(R, 0, D, .2); kemas(K, 1, D, .2); kemas(T, 2, D, .17); kemas(low, 3, D, .2); return D;
}
function padiRumpun(n = 2048) {                                                     // rumpun padi dilihat dari atas, digambar dengan kanvas. x = searah baris, tengah baris di kelipatan n/24
  const r = acak(41), px = n / PETAK_PADI[0], sb = n / PETAK_PADI[1], sr = n / RUMPUN, K = [0, 1].map(() => { const k = document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d'); x.lineCap = 'round'; return x; }), [M, R] = K; M.fillStyle = '#000'; M.fillRect(0, 0, n, n); R.fillStyle = '#404040'; R.fillRect(0, 0, n, n);
  const helai = (x, X, Y, a, p, l, w, t) => { const dx = Math.cos(a) * p * 1.25, dy = Math.sin(a) * p * .72; p *= 1.3; x.strokeStyle = w; x.lineWidth = t * n / 2048; for (const ox of X + p > n ? [0, -n] : X < p ? [0, n] : [0]) for (const oy of Y + p > n ? [0, -n] : Y < p ? [0, n] : [0]) { x.beginPath(); x.moveTo(X + ox, Y + oy); x.quadraticCurveTo(X + ox + dx * .5 - dy * l, Y + oy + dy * .5 + dx * l, X + ox + dx, Y + oy + dy); x.stroke(); } };
  for (let b = 0; b < PETAK_PADI[1]; b++) for (let i = 0; i < RUMPUN; i++) {
    const X = (i * sr + (r() - .5) * .15 * px + n) % n, Y = (b * sb + (r() - .5) * .07 * px + n) % n, s = r() < .05 ? 0 : .6 + r() * .65;
    if (s) { for (let h = 0; h < 5; h++) helai(M, X, Y, r() * 6.283, (.015 + r() * .02) * px * s, 0, `rgb(255,${70 + r() * 50 | 0},0)`, 5); for (let h = 0, m = 11 + r() * 8 | 0; h < m; h++) helai(M, X, Y, h * 2.4 + r(), (.05 + r() * .085) * px * s, (r() - .5) * .5, `rgb(255,${120 + r() * 135 | 0},0)`, 1.4 + r() * 1.4); }
    for (let h = 0; h < 20; h++) { const v = 90 + r() * 165 | 0; helai(R, X, Y, h * 2.4 + r(), (.06 + r() * .1) * px, (r() - .5) * .5, `rgb(${v},${v},${v})`, 1.6 + r() * 1.8); }
  }
  R.globalCompositeOperation = 'multiply'; R.fillStyle = '#00f'; R.fillRect(0, 0, n, n); M.globalCompositeOperation = 'lighter'; M.drawImage(R.canvas, 0, 0); R.canvas.width = R.canvas.height = 256; R.imageSmoothingQuality = 'high'; R.drawImage(M.canvas, 0, 0, 256, 256);
  const d = R.getImageData(0, 0, 256, 256).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k] / 255 / 65536; return { kanvas: M.canvas, rata: m };
}
function riak(n = 256) {                                                            // kemiringan riak air 3,1 m per ulangan: RG dan BA beda fase seperempat, dicampur menurut waktu jadi bergerak
  const D = new Uint8Array(n * n * 4), F = [0, 1, 2, 3].map(() => new Float32Array(n * n)), r = acak(23);
  for (let g = 0; g < 26; g++) { const a = r() * 6.283, k = 5 + r() * 26, kx = Math.round(Math.cos(a) * k), ky = Math.round(Math.sin(a) * k), f = r() * 6.283, l = Math.hypot(kx, ky) || 1, w = 1 / Math.sqrt(l);
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const t = 6.2831853 * (kx * x + ky * y) / n + f, c = Math.cos(t) * w, s = Math.sin(t) * w; F[0][i] += c * kx / l; F[1][i] += c * ky / l; F[2][i] += s * kx / l; F[3][i] += s * ky / l; } }
  F.forEach((f, i) => kemas(f, i, D, .2)); return D;
}
function halus(A, n, kali = 1) {                                                   // saring 1-2-1 dua arah
  const t = new Float32Array(n * n); while (kali--) { for (let y = 0; y < n; y++) { const o = y * n; for (let x = 0; x < n; x++) t[o + x] = (A[o + (x ? x - 1 : 0)] + 2 * A[o + x] + A[o + (x < n - 1 ? x + 1 : x)]) * .25; }
    for (let y = 0; y < n; y++) { const o = y * n, a = (y ? y - 1 : 0) * n, b = (y < n - 1 ? y + 1 : y) * n; for (let x = 0; x < n; x++) A[o + x] = (t[a + x] + 2 * t[o + x] + t[b + x]) * .25; } } return A;
}
function topeng(kelas, petak, H, basah, wil) {
  const n2 = N * N, F = () => new Float32Array(n2), a = [F(), F(), F(), F()], b = [F(), F(), F(), F()], sw = F(), liar = F(), P = new Uint8Array(n2 * 4), KA = new Uint8Array(n2 * 4), KB = new Uint8Array(n2 * 4), NT = new Uint8Array(n2 * 4);
  for (let i = 0, j = 0; i < n2; i++, j += 4) { const k = kelas[i], R = petak[j]; P[j] = R; P[j + 1] = petak[j + 1]; P[j + 2] = petak[j + 2];
    if (wil[i]) { a[0][i] = basah[i]; a[1][i] = 1 - basah[i]; } else if (k === 1) a[2][i] = 1;
    if (k === 1) { b[2][i] = R / 255; sw[i] = 1; liar[i] = petak[j + 2] / 255; P[j + 3] = 255; }
    else if (wil[i]); else if (k === 2 || k === 3 || k === 4) { a[2][i] = 1; if (k > 2) b[3][i] = 1; } else if (k === 8) a[3][i] = 1; else if (k === 5) b[0][i] = 1; else if (k === 6) b[1][i] = 1; }
  [...a, ...b, sw, liar].forEach(A => halus(A, N));
  for (let y = 0, i = 0, j = 0; y < N; y++) for (let x = 0; x < N; x++, i++, j += 4) {
    const s = Math.max(sw[i], .02); for (let k = 0; k < 4; k++) { KA[j + k] = a[k][i] * 255 + .5; KB[j + k] = (k === 2 ? Math.min(1, b[2][i] / s) : b[k][i]) * 255 + .5; }
    const l = H[y * N + (x ? x - 1 : 0)], r = H[y * N + (x < N - 1 ? x + 1 : x)], u = H[(y ? y - 1 : 0) * N + x], d = H[(y < N - 1 ? y + 1 : y) * N + x], nx = (l - r) / (2 * SEL), nz = (u - d) / (2 * SEL), q = 1 / Math.sqrt(1 + nx * nx + nz * nz);
    NT[j] = (nx * q * .5 + .5) * 255 + .5; NT[j + 1] = (nz * q * .5 + .5) * 255 + .5; NT[j + 2] = Math.max(0, Math.min(1, .25 + (l + r + u + d - 4 * H[i]) * .7)) * 255; NT[j + 3] = Math.min(1, liar[i] / s) * 255;
  } return { P, KA, KB, NT, sw };
}
// Warna sawah dari kelas dan petak saja, supaya petak tetap jelas dengan foto apa pun. Tiap petak satu warna (zaitun, hijau, cokelat, berair), pematang diberi sisi terang dan sisi gelap menurut arah matahari.
function lukisSawah(kelas, petak, H, foto, sun, NW) {
  const n2 = N * N, no = new Int32Array(n2), basah = new Float32Array(n2), J = new Float32Array(n2).fill(99), W = [0, 1, 2].map(() => new Float32Array(n2)), st = new Int32Array(n2), wil = new Uint8Array(n2), P = [[0, 0, 0, 0, 1e9]], ac = (a, b) => { let t = Math.imul(a ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(b + 77, 0xC2B2AE35); t = Math.imul(t ^ t >>> 15, 0x2C1B3C6D); return ((t ^ t >>> 13) >>> 0) / 4294967296; };
  for (let i = 0, id = 0; i < n2; i++) { if (kelas[i] !== 1 || no[i]) continue; id++; let a = 0, b = 1, t = 0, hj = 0; st[0] = i; no[i] = id;                                      // satu petak = titik sawah yang bersambungan
    while (a < b) { const k = st[a++], x = k % N, j = k * 4; t += petak[j]; hj += foto[j + 1] - Math.max(foto[j], foto[j + 2]); for (const q of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N]) if (q >= 0 && q < n2 && kelas[q] === 1 && !no[q]) { no[q] = id; st[b++] = q; } }
    t /= b * 255; hj /= b * 255; const u = ac(id, 1), r = ac(id, 2), g = ac(id, 3), rapat = hj > .13 && t > .3, bs = rapat ? 0 : t < .32 ? .65 + .35 * u : u < .16 ? .55 + 2.5 * u : u < .5 ? .28 : .05, T = 1 + (r - .5) * .16;
    let c = rapat ? [.29, .43, .11] : [.39 + .04 * g, .455 - .01 * g, .175 + .05 * g]; if (!rapat && g < .3) c = [.355, .455, .15]; const air = r < .5 ? [.45, .43, .27] : [.445, .455, .29]; c = c.map((v, k) => (v + (air[k] - v) * Math.min(1, bs * 1.15)) * T); P.push([...c, bs, b]); }
  // petak terdekat merambat ke pita pematang, lalu garis tengah pematang = batas antar petak. Pita di kelas.png lebarnya 1 sampai 6 m, jadi tidak dipakai langsung
  const Q = new Float32Array(n2); for (let i = 0; i < n2; i++) { if (P[no[i]][4] < 34) no[i] = 0; Q[i] = no[i] ? 0 : 1e6; }
  const sapu = petakSaja => { for (let arah = 0; arah < 2; arah++) for (let k = 0; k < n2; k++) { const i = arah ? n2 - 1 - k : k, x = i % N, y = i / N | 0, s = arah ? 1 : -1, x1 = x + s, y1 = y + s; const c = (q, w) => { if (!petakSaja) { if (J[q] + w < J[i]) J[i] = J[q] + w; } else if (Q[q] + w < Q[i]) { Q[i] = Q[q] + w; no[i] = no[q]; } };
    if (x1 >= 0 && x1 < N) c(i + s, 1); if (y1 >= 0 && y1 < N) { c(i + s * N, 1); if (x1 >= 0 && x1 < N) c(i + s * N + s, 1.414); if (x - s >= 0 && x - s < N) c(i + s * N - s, 1.414); } } };
  sapu(true); const ikut = i => no[i] && (Q[i] === 0 || Q[i] < 7 && (kelas[i] === 2 || kelas[i] === 1)) ? no[i] : 0; for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const a = ikut(i); wil[i] = a ? 1 : 0; if (x < N - 1 && ikut(i + 1) !== a || y < N - 1 && ikut(i + N) !== a) J[i] = 0; } sapu(false);
  for (let i = 0; i < n2; i++) { const p = P[no[i]]; W[0][i] = p[0]; W[1][i] = p[1]; W[2][i] = p[2]; basah[i] = p[3]; J[i] = Math.min(J[i], 5); } halus(J, N, 1); for (let i = 0; i < n2; i++) J[i] = Math.max(0, J[i] - .3) * SEL;
  // cahaya: lereng tanah dan punggung pematang ke arah matahari
  const L = new Float32Array(n2), sx = Math.sign(sun[0]) * (Math.abs(sun[0]) > .2 ? 1 : 0), sy = Math.sign(sun[2]) * (Math.abs(sun[2]) > .2 ? 1 : 0), o = sy * N + sx, ls = Math.hypot(sx, sy) * SEL * 2 || 1;
  for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x, nx = (H[i - 1] - H[i + 1]) / (2 * SEL), nz = (H[i - N] - H[i + N]) / (2 * SEL), l = (nx * sun[0] + sun[1] + nz * sun[2]) / Math.sqrt(1 + nx * nx + nz * nz) / sun[1]; L[i] = .75 * (Math.max(.2, Math.min(1.5, l)) - 1) + .22 * (J[i + o] - J[i - o]) / ls * Math.max(0, 1 - J[i] / 1.7); }
  const d1 = derau(N, 48, 4, .6, 61), d2 = derau(N, 160, 3, .7, 62), D = new Uint8Array(NW * NW * 4), sk = N / NW;
  for (let y = 0, j = 0; y < NW; y++) { const v = Math.max(0, Math.min(N - 1.001, (y + .5) * sk - .5)), y0 = v | 0, fy = v - y0, yn = Math.min(N - 1, (y + .5) * sk | 0) * N; for (let x = 0; x < NW; x++, j += 4) {
    const u = Math.max(0, Math.min(N - 1.001, (x + .5) * sk - .5)), x0 = u | 0, fx = u - x0, i = y0 * N + x0, n = yn + Math.min(N - 1, (x + .5) * sk | 0); if (Q[n] > 12) { D[j] = 100; D[j + 1] = 108; D[j + 2] = 55; D[j + 3] = 255; continue; }
    const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy, f = A => A[i] * a + A[i + 1] * b + A[i + N] * c + A[i + N + 1] * d, jr = f(J), l = 1 + f(L), e = f(d1), h = f(d2);
    const tb = Math.max(0, Math.min(1, (e * .8 + h * .35 - .18) * 1.6)) * .55, lp = 1 + h * .05 + e * .05, p = Math.max(0, Math.min(1, (.55 + h * .17 + e * .1 - jr) / .28)), kk = 1 - .26 * Math.max(0, 1 - Math.abs(jr - .75) / .3), kr = Math.max(0, Math.min(1, .55 + e * .9 + h * .4));   // tb = gerombol hijau dalam petak, p = pematang, kk = kaki basah, kr = kering
    for (let k = 0; k < 3; k++) { const s = W[k][n] * lp * kk, w = s + ([.33, .44, .15][k] - s) * tb * (basah[n] > .1 ? .8 : .3), g = [.37, .43, .19][k] + ([.60, .55, .37][k] - [.37, .43, .19][k]) * kr; D[j + k] = Math.max(0, Math.min(255, (w + (g - w) * p) * l * 255)); }
    D[j + 3] = Math.min(255, jr * 63.75); } }
  return { D, basah, wil };
}
function arahDominan(S) {                                                           // arah tepi petak yang paling banyak; hasil arah hadap (0 = utara) yang sejajar baris
  let c = 0, s = 0; for (let y = 2; y < N - 2; y++) for (let x = 2; x < N - 2; x++) { const i = y * N + x, gx = S[i + 1] - S[i - 1], gz = S[i + N] - S[i - N]; c += gx * gx - gz * gz; s += 2 * gx * gz; }
  const g = .5 * Math.atan2(s, c) + Math.PI / 2, x = Math.cos(g), z = Math.sin(g); return Math.atan2(x, -z);
}

function landai(b) {                                                              // punggung bukit cakrawala: dihaluskan mendatar dan dipendekkan, aslinya landai dan samar di kabut
  const w = b.width, h = b.height, a = Math.round(h * .3), z = Math.round(h * .7), n = document.createElement('canvas'), k = document.createElement('canvas'), x = n.getContext('2d'), y = k.getContext('2d'); k.width = w; k.height = h; n.width = w / 32; n.height = z - a; x.imageSmoothingQuality = y.imageSmoothingQuality = 'high';
  x.drawImage(b, 0, a, w, z - a, 0, 0, w / 32, z - a); const t = Math.round((z - a) * .6); y.drawImage(b, 0, z, w, h - z, 0, z, w, h - z); for (const g of [-w, 0, w]) y.drawImage(n, 0, 0, w / 32, z - a, g, z - t, w, t); return createImageBitmap(k, { premultiplyAlpha: 'premultiply' });
}

// ---------- pasang ----------
async function pasang(scene, { dasar = 'aset/peta/', mutu = 1 } = {}) {
  const engine = scene.getEngine(), ambil = async (f, k) => { const r = await fetch(dasar + f); if (!r.ok) throw Error('paket peta: ' + f + ' ' + r.status); return r[k](); };
  const gambar = async (f, o) => createImageBitmap(await ambil(f, 'blob'), Object.assign({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, o));
  const [paket, hb, foto, kb, pb, cb] = await Promise.all([ambil('peta.json', 'json'), ambil('tinggi.bin', 'arrayBuffer'), gambar('tanah.jpg'), gambar('kelas.png'), gambar('petak.png'), gambar('cakrawala.webp', { premultiplyAlpha: 'premultiply' })]);
  const kanvas = (n, b) => { const k = document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d', { willReadFrequently: n === N && b !== foto }); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, n, n); return k; };
  const titik = b => { const d = kanvas(N, b).getContext('2d').getImageData(0, 0, N, N).data; b.close(); return d; }, kd = titik(kb), petak = titik(pb), kanvasPeta = kanvas(1024, foto);
  const U = new Uint16Array(hb), a0 = paket.tinggi.min, sk = (paket.tinggi.max - a0) / 65535, H = new Float32Array(N * N), kelas = new Uint8Array(N * N); for (let i = 0; i < H.length; i++) { H[i] = a0 + U[i] * sk; kelas[i] = kd[i * 4]; }
  const urut = H.slice().sort(), rata = urut[urut.length * .3 | 0], ls = lukisSawah(kelas, petak, H, kanvasPeta.getContext('2d').getImageData(0, 0, N, N).data, paket.matahari, mutu >= 1 ? 2048 : 1024), tp = topeng(kelas, petak, H, ls.basah, ls.wil), arahBaris = arahDominan(tp.sw);

  // tinggi: persis segitiga yang digambar
  const cermin = i => { i &= 2 * N - 1; return i >= N ? 2 * N - 1 - i : i; }, r0 = LUAR[0], r1 = LUAR[1];
  const di = (i, j) => { const h = H[cermin(j) * N + cermin(i)], x = (i + .5) * SEL - UK / 2, z = (j + .5) * SEL - UK / 2, r = x * x + z * z; if (r <= r0 * r0) return h; const t = Math.min(1, (Math.sqrt(r) - r0) / (r1 - r0)); return h + (rata - h) * t * t * (3 - 2 * t); };
  const tinggi = (x, z) => { const u = (x + UK / 2) / SEL - .5, v = (z + UK / 2) / SEL - .5, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = di(i, j), b = di(i + 1, j + 1); return f > g ? a + (di(i + 1, j) - a) * (f - g) + (b - a) * g : a + (di(i, j + 1) - a) * (g - f) + (b - a) * f; };
  const ambilKelas = (x, z) => kelas[cermin(Math.floor((z + UK / 2) / SEL)) * N + cermin(Math.floor((x + UK / 2) / SEL))];

  // tekstur
  const buangan = [], C = B.Constants, tek = (t, wu, wv, an) => { t.wrapU = wu; t.wrapV = wv; t.anisotropicFilteringLevel = an; buangan.push(t); return t; }, CM = B.Texture.MIRROR_ADDRESSMODE, UL = B.Texture.WRAP_ADDRESSMODE, TRI = B.Texture.TRILINEAR_SAMPLINGMODE, DEKAT = B.Texture.NEAREST_SAMPLINGMODE;
  const mentah = (d, n, mip, m, an = 1) => tek(new B.RawTexture(d, n, n, C.TEXTUREFORMAT_RGBA, scene, mip, false, mip ? TRI : DEKAT), m, m, an), bit = (b, wu, wv, an) => new Promise((ok, no) => { engine.createTexture('', false, false, scene, TRI, t => ok(tek(new B.BaseTexture(scene, t), wu, wv, an)), (m, e) => no(e || Error(m)), b); });
  const tinggiT = tek(new B.RawTexture(H, N, N, C.TEXTUREFORMAT_R, scene, false, false, DEKAT, C.TEXTURETYPE_FLOAT), CM, CM, 1), petakT = mentah(tp.P, N, false, CM);
  const [tanahT, cakraT] = await Promise.all([bit(foto, CM, CM, mutu >= 1 ? 16 : 4), bit(await landai(cb), UL, B.Texture.CLAMP_ADDRESSMODE, 1)]); foto.close(); cb.close();
  const warnaT = mentah(ls.D, mutu >= 1 ? 2048 : 1024, true, CM, mutu >= 1 ? 8 : 4), kelasA = mentah(tp.KA, N, true, CM, 4), kelasB = mentah(tp.KB, N, true, CM, 2), normalT = mentah(tp.NT, N, true, CM, 2), butirT = mentah(butir(paket.matahari), 1024, true, UL, mutu >= 1 ? 4 : 2), riakT = mentah(riak(), 256, true, UL, 1), rp = padiRumpun(mutu >= 1 ? 2048 : 1024), padiT = await bit(await createImageBitmap(rp.kanvas, { colorSpaceConversion: 'none' }), UL, UL, mutu >= 1 ? 4 : 2);

  // seragam: nilainya diubah di tempat, jadi tidak ada benda baru tiap bingkai
  const eye = new B.Vector3(), sunDir = new B.Vector3(...paket.matahari), kabut = new B.Vector3(.78, .81, .84), lod = new B.Vector4(0, 0, 0, 60 * mutu), tn = new B.Vector4(68 * mutu, -.5, 1, 0), luar = new B.Vector4(rata, r0, r1, 0);
  const baris = new B.Vector4(Math.cos(arahBaris) / BARIS, Math.sin(arahBaris) / BARIS, 0, 0), UD = ['eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah'], S = B.Effect.ShadersStore;
  S.tanahVertexShader = VERT; S.tanahFragmentShader = frag(); S.tanahLangitVertexShader = LVERT; S.tanahLangitFragmentShader = LFRAG;
  const isi = b => { b.setVector3('eye', eye); b.setVector3('sunDir', sunDir); b.setVector3('kabut', kabut); b.setFloat('haze', .00085); b.setFloat('fogD', .0001); b.setFloat('fogK', .03); b.setFloat('udaraArah', 1); buangan.push(b); return b; };
  const bahan = isi(new B.ShaderMaterial('tanah', scene, { vertex: 'tanah', fragment: 'tanah' }, { attributes: ['position', 'simpul'], uniforms: ['viewProjection', 'lod', 'luar', 'tn', 'baris', 'padi', ...UD], samplers: ['tinggiT', 'tanahT', 'kelasA', 'kelasB', 'normalT', 'butirT', 'riakT', 'padiT', 'warnaT', 'cakraT'] }));
  bahan.setVector4('lod', lod); bahan.setVector4('luar', luar); bahan.setVector4('tn', tn); bahan.setVector4('baris', baris); bahan.setVector3('padi', new B.Vector3(...rp.rata)); for (const [k, t] of Object.entries({ tinggiT, tanahT, kelasA, kelasB, normalT, butirT, riakT, padiT, warnaT, cakraT })) bahan.setTexture(k, t);
  const bahanLangit = isi(new B.ShaderMaterial('langit', scene, { vertex: 'tanahLangit', fragment: 'tanahLangit' }, { attributes: ['position'], uniforms: ['view', 'projection', ...UD], samplers: ['cakraT'], needAlphaBlending: true }));
  bahanLangit.setTexture('cakraT', cakraT); bahanLangit.backFaceCulling = false; bahanLangit.alphaMode = C.ALPHA_DISABLE;             // masuk antrean tembus pandang paling awal: digambar setelah semua benda padat, jadi hanya mengisi titik yang masih kosong

  // potongan kisi 32x32, urutan segitiga per jalur 8 sel supaya titik yang sudah dihitung terpakai lagi
  const pos = new Float32Array(33 * 33 * 3), idx = new Uint16Array(32 * 32 * 6); for (let j = 0, k = 0; j < 33; j++) for (let i = 0; i < 33; i++, k += 3) { pos[k] = i; pos[k + 2] = j; }
  for (let b = 0, k = 0; b < 32; b += 8) for (let j = 0; j < 32; j++) for (let i = b; i < b + 8; i++) { const a = j * 33 + i; idx[k++] = a; idx[k++] = a + 1; idx[k++] = a + 34; idx[k++] = a; idx[k++] = a + 34; idx[k++] = a + 33; }
  const jala = (nama, p, i, b) => { const m = new B.Mesh(nama, scene), v = new B.VertexData(); v.positions = p; v.indices = i; v.applyToMesh(m, false); m.material = b; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true; m.isPickable = false; m.freezeWorldMatrix(); buangan.push(m); return m; };
  const MAKS = 640, simpul = new Float32Array(MAKS * 4), mesh = jala('tanah', pos, idx, bahan), vb = new B.VertexBuffer(engine, simpul, 'simpul', true, false, 4, true); mesh.setVerticesBuffer(vb); mesh.forcedInstanceCount = 1;
  const langit = jala('langit', new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), [0, 1, 2], bahanLangit); langit.alphaIndex = -1e6;

  // tinggi terendah dan tertinggi tiap simpul, untuk membuang yang di luar pandangan
  const MN = [], MX = []; for (let t = 0; t < TK; t++) { const n = 32 >> t, mn = new Float32Array(n * n), mx = new Float32Array(n * n); MN.push(mn); MX.push(mx);
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { let a = 1e9, b = -1e9; if (t) for (let q = 0; q < 4; q++) { const o = (j * 2 + (q >> 1)) * n * 2 + i * 2 + (q & 1); a = Math.min(a, MN[t - 1][o]); b = Math.max(b, MX[t - 1][o]); }
      else for (let y = Math.max(0, j * 32 - 1); y <= Math.min(N - 1, j * 32 + 32); y++) for (let x = Math.max(0, i * 32 - 1); x <= Math.min(N - 1, i * 32 + 32); x++) { const h = H[y * N + x]; if (h < a) a = h; if (h > b) b = h; } mn[k] = a; mx[k] = b; } }
  const puncak = new Float32Array(256); for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { let b = -1e9; for (let y = Math.max(0, j - 1); y <= Math.min(15, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(15, i + 1); x++) b = Math.max(b, MX[1][y * 16 + x]); puncak[j * 16 + i] = b; }
  const diPuncak = (x, z) => { const u = Math.max(0, Math.min(14.999, (x + UK / 2) / 60 - .5)), v = Math.max(0, Math.min(14.999, (z + UK / 2) / 60 - .5)), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * 16 + i; M3[4] = (puncak[k] * (1 - f) + puncak[k + 1] * f) * (1 - g) + (puncak[k + 16] * (1 - f) + puncak[k + 17] * f) * g; };

  // pemilihan simpul: tingkat t dipakai sampai jarak lod.w * 2^t. Anak yang di luar jarak itu tetap digambar dengan kerapatan induknya (simpul.w = 1), jadi tetangga paling jauh beda satu tingkat.
  let ada = 0, ubah = false, saring = false; const M3 = new Float64Array(5), /* x, z, kuadrat tinggi mata, hasil jarak2, hasil diPuncak: di larik supaya angka pecahannya tidak jadi benda baru tiap bingkai */ bid = new Float64Array(24), pm = new Float64Array(16), akar = new Int32Array(64), akarD = new Float64Array(64);
  const jarak2 = (gx, gz, l) => { const ex = M3[0], ez = M3[1], x = (gx + .5) * SEL - UK / 2, z = (gz + .5) * SEL - UK / 2, w = l * SEL, dx = ex < x ? x - ex : ex > x + w ? ex - x - w : 0, dz = ez < z ? z - ez : ez > z + w ? ez - z - w : 0; M3[3] = dx * dx + dz * dz + M3[2]; };
  const terlihat = (t, gx, gz) => {                                               // 0 tidak terlihat, 1 sebagian, 2 seluruhnya
    const l = 32 << t, n = 32 >> t, w = l * SEL * .5, cx = (gx + .5) * SEL - UK / 2 + w, cz = (gz + .5) * SEL - UK / 2 + w, ax = Math.max(0, Math.abs(cx) - w), az = Math.max(0, Math.abs(cz) - w); if (ax * ax + az * az > LUAR[2] * LUAR[2]) return 0; if (!saring) return 2;
    let i = gx / l & 2 * n - 1, j = gz / l & 2 * n - 1; if (i >= n) i = 2 * n - 1 - i; if (j >= n) j = 2 * n - 1 - j; let a = MN[t][j * n + i], b = MX[t][j * n + i]; const jx = Math.abs(cx) + w, jz = Math.abs(cz) + w; if (jx * jx + jz * jz > r0 * r0) { if (rata < a) a = rata; if (rata > b) b = rata; }
    const cy = (a + b) * .5, ey = (b - a) * .5 + .1; let h = 2; for (let p = 0; p < 20; p += 4) { const A = bid[p], Q = bid[p + 1], R = bid[p + 2], m = A * cx + Q * cy + R * cz + bid[p + 3], e = (Math.abs(A) + Math.abs(R)) * w + Math.abs(Q) * ey; if (m + e < 0) return 0; if (m < e) h = 1; } return h;
  };
  const taruh = (gx, gz, s, kasar) => { if (ada >= MAKS) return; const o = ada++ * 4; if (simpul[o] !== gx || simpul[o + 1] !== gz || simpul[o + 2] !== s || simpul[o + 3] !== kasar) { simpul[o] = gx; simpul[o + 1] = gz; simpul[o + 2] = s; simpul[o + 3] = kasar; ubah = true; } };
  const pilih = (t, gx, gz, penuh) => {
    if (!penuh) { const h = terlihat(t, gx, gz); if (!h) return; penuh = h === 2; } const R = lod.w * (1 << t) * .5; if (!t || (jarak2(gx, gz, 32 << t), M3[3] >= R * R)) { taruh(gx, gz, 1 << t, 0); return; }
    const l = 16 << t, mx = M3[0] > (gx + l + .5) * SEL - UK / 2 ? 1 : 0, mz = M3[1] > (gz + l + .5) * SEL - UK / 2 ? 1 : 0;                         // yang dekat mata lebih dulu supaya yang tertutup cepat dibuang GPU
    for (let q = 0; q < 4; q++) { const x = gx + ((q & 1) ^ mx) * l, z = gz + ((q >> 1) ^ mz) * l; jarak2(x, z, l); if (M3[3] < R * R) pilih(t - 1, x, z, penuh); else if (penuh || terlihat(t - 1, x, z)) taruh(x, z, 1 << t, 1); }
  };
  const T = {
    paket, tinggi, kelas: ambilKelas, tinggiT, petakT, arahBaris, jarakBaris: BARIS, kanvasPeta, luar, mesh, langit, bahan, bahanLangit, seragam: { eye, sunDir, kabut, lod, tn, baris },
    atur(o) { const v = (t, s) => { if (!s) return; if (s.length) t.set(s[0], s[1], s[2]); else t.set(s.x ?? s.r, s.y ?? s.g, s.z ?? s.b); }; v(kabut, o.kabut); v(sunDir, o.sunDir); if (o.sunDir) sunDir.normalize(); for (const k of ['haze', 'fogD', 'fogK', 'udaraArah']) if (o[k] != null) { bahan.setFloat(k, o[k]); bahanLangit.setFloat(k, o[k]); } if (o.terang != null) tn.z = o.terang; },
    perbarui(mata, waktu) {                                                       // mata: Vector3 atau {x,y,z}; waktu detik. Panggil setelah kamera dipindah, sebelum scene.render()
      const ex = M3[0] = eye.x = mata.x, ez = M3[1] = eye.z = mata.z; eye.y = mata.y; tn.w = (waktu || 0) * 2.1 % 6.283185307179586; diPuncak(ex, ez); const t = Math.max(0, mata.y - M3[4]); M3[2] = t * t; lod.x = ex; lod.y = ez; lod.z = t * t;
      const cam = scene.activeCamera; saring = !!cam; if (cam) { const V = cam.getViewMatrix().m, Pj = cam.getProjectionMatrix().m; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) pm[i * 4 + j] = V[i * 4] * Pj[j] + V[i * 4 + 1] * Pj[4 + j] + V[i * 4 + 2] * Pj[8 + j] + V[i * 4 + 3] * Pj[12 + j];
        for (let p = 0; p < 5; p++) { const k = p < 4 ? p >> 1 : 2, s = p & 1 ? -1 : 1; for (let i = 0; i < 4; i++) bid[p * 4 + i] = pm[i * 4 + 3] + s * pm[i * 4 + k]; } }
      let na = 0; for (let j = -3; j < 5; j++) for (let i = -3; i < 5; i++) { jarak2(i * 512, j * 512, 512); const g = (i << 16) + (j + 64), q = M3[3]; let k = na++; while (k && akarD[k - 1] > q) { akarD[k] = akarD[k - 1]; akar[k] = akar[k - 1]; k--; } akarD[k] = q; akar[k] = g; }
      const lama = ada; ada = 0; ubah = false; for (let k = 0; k < na; k++) pilih(TK - 1, (akar[k] >> 16) * 512, ((akar[k] & 65535) - 64) * 512, false);
      if (ubah || ada !== lama) { vb.updateDirectly(simpul, 0); mesh.forcedInstanceCount = Math.max(1, ada); if (!ada !== !mesh.isVisible) mesh.isVisible = ada > 0; } T.simpul = ada;
    },
    simpul: 0, segitiga: () => ada * 2048 + 1, buang() { while (buangan.length) buangan.pop().dispose(); }
  };
  T.perbarui(scene.activeCamera ? scene.activeCamera.position : eye, 0); await Promise.all([bahan.forceCompilationAsync(mesh, { useInstances: true }), bahanLangit.forceCompilationAsync(langit)]); return T;
}
return { pasang, GLSL_UDARA, GLSL_SERAGAM, GLSL_TINGGI, GLSL_BARIS, BARIS };
})();
window.Tanah = Tanah;
