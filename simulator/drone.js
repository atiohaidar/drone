// Drone pemain = model "Drone kamera lipat" (drone.bin + drone.json, dibuat referensi/riset/drone/ubah2.py dari model2). Satu nama global: window.Drone
// N = await Drone.pasang(scene, {dasar:'aset/modul/', sunDir, kabut, haze, fogD, fogK, urutan, bayangan, grup, warna, ringan, nama})
//   -> {simpul, perbarui(D, dt), atur(udara), tampak(ya), baling(ya), lipat(0..1), bayangan(permukaan(x,z,y)|null, gelap), ikat(Cahaya), grup(n), jauh(ya|null), cat(warna|null), tingkat, segitiga(), buang()}
// simpul: hidung -z, meter asli, pusat di tengah empat motor; telapak ski di y = N.tapak (-0,051). Tanpa induk, letak dan miring simpul diambil dari D.p, D.yaw, D.pitch, D.roll.
// D.putaran[4] = rad/s (melayang sekitar 1257), urutan depan kanan, depan kiri, belakang kanan, belakang kiri. Pemberi yang urutannya lain: opsi urutan (kendali.js: [1,0,3,2]).
// D.gimbal = radian terhadap cakrawala, + ke atas. Kamera tetap datar melawan pitch dan roll badan.
// D.sikap (kuaternion {x,y,z,w} atau [x,y,z,w], badan ke dunia) kalau ada menggantikan yaw, pitch, roll; gimbal menahan datar sampai batas engselnya, lalu ikut terguling.
// D.rusak[4] = 0 utuh .. 1 patah (urutan motor di atas, opsi urutanRusak): bilah terkelupas lalu patah, cakram kabur goyang. Tanpa keduanya gambar sama seperti biasa.
// Drone.potong(rusak, motor, bilah) = jari-jari sisa bilah (m, 9 = utuh); Drone.sendi(sikap, gimbal, keluar{r,t}) = sudut engsel gimbal.
// Drone kedua dan seterusnya di scene yang sama memakai geometri dan program GPU drone pertama: tidak mengunduh, tidak membangun jaring, tidak menyusun shader lagi. Miliknya sendiri hanya angka (tulang, warna, lampu).
//   warna = {badan, lengan, strip, aksen}, tiap isi [r,g,b] 0..1 atau '#rrggbb'. Yang tidak disebut tetap warna model; lengan mengikuti badan. Contoh drone biru: {badan:'#1b4583', strip:'#f1ece0', aksen:'#f07a1e'}
//   ringan = {sederhana:25, mati:150} meter (bawaan kalau warna diisi; false = tidak dipakai): makin jauh makin sederhana, lewat 'mati' nol draw call. Bayangan tanahnya berhenti di 60 m
// N.tingkat: 0 dekat, 1 jauh (lewat 2,5 m), 2 sederhana, 3 mati
// Draw call: kerangka 1 + bilah 1 (hilang saat berputar cepat) + cakram kabur 1 (hanya saat berputar) + bayangan tanah 1 (opsi).
window.Drone = (() => {
  const B = BABYLON,
    PI = Math.PI,
    RAD = PI / 180,
    NT = 19; // tulang: 0 badan, 1-4 lengan, 5-8 baling-baling, 9-16 bilah, 17 yoke, 18 kamera
  const jepit = (x, a, b) => (x < a ? a : x > b ? b : x),
    halus = (a, b, x) => {
      const t = jepit((x - a) / (b - a), 0, 1);
      return t * t * (3 - 2 * t);
    },
    f5 = x => {
      const s = (+x).toFixed(6);
      return s.includes('.') ? s : s + '.';
    };

  // ---------- rusak ----------
  // Jari-jari sisa menurut kerusakan (taksiran). Bilah yang kena lebih dulu habis duluan, pasangannya menyusul. Di bawah .7 sejalan dengan jatuh.js (tepi hilang 15 mm kali rusak), .7 ke atas = patah
  const SISA = [
    [
      [0.03, 0.061],
      [0.69, 0.0515],
      [0.7, 0.0185],
      [1, 0.015],
    ],
    [
      [0.12, 0.061],
      [0.69, 0.053],
      [0.7, 0.036],
      [1, 0.02],
    ],
  ];
  function potong(k, m, q) {
    const A = SISA[q === (m & 1) ? 0 : 1];
    if (!(k >= A[0][0])) return 9;
    let i = 1;
    while (i < A.length - 1 && k > A[i][0]) i++;
    const a = A[i - 1],
      b = A[i];
    return (
      a[1] +
      (b[1] - a[1]) * jepit((k - a[0]) / (b[0] - a[0]), 0, 1) +
      (((m * 7 + q * 3) % 5) - 2) * (k < 0.7 ? 0.0002 : 0.0006)
    );
  }
  // Engsel gimbal dari sikap badan: r = guling yoke, t = angguk kamera, dijepit di batas engsel. Tanpa batas hasilnya sama dengan melawan roll dan pitch
  const ROLLG = 0.6,
    ANGG0 = -1.75,
    ANGG1 = 0.75;
  function sendi(q, gim, o) {
    const a = q.length === 4,
      x = a ? q[0] : q.x,
      y = a ? q[1] : q.y,
      z = a ? q[2] : q.z,
      w = a ? q[3] : q.w,
      ux = 2 * (x * y + w * z),
      uy = 1 - 2 * (x * x + z * z),
      uz = 2 * (y * z - w * x); // atas dunia di kerangka badan
    o.r = jepit(Math.atan2(-ux, uy) * Math.min(1, Math.hypot(ux, uy) / 0.25), -ROLLG, ROLLG);
    o.t = jepit(Math.asin(jepit(uz, -1, 1)) + gim, ANGG0, ANGG1);
    return o;
  }

  // warna cat per golongan (sifat.w dari ubah2.py): 1 badan, 2 lengan, 3 aksen, 4 strip punggung. w = 1 berarti diganti
  const rgb = c => (typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : c);
  function isiCat(A, w) {
    A.fill(0);
    if (w)
      [['badan'], ['lengan', 'badan'], ['aksen'], ['strip']].forEach((k, i) => {
        const c = rgb(w[k[0]] ?? w[k[1]]);
        if (c) A.set([c[0], c[1], c[2], 1], i * 4);
      });
    return A;
  }

  const SERAGAM = 'precision highp float;\nuniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK;\n';
  const udara = () =>
    window.Tanah && Tanah.GLSL_UDARA
      ? '#define udaraArah 1.\n' + Tanah.GLSL_UDARA
      : 'vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}\n';
  // cahaya: hitung dalam ruang warna tampilan. Kilau dijumlahkan dalam kuadrat (kira-kira linear), hasilnya diakarkan lagi
  const SK = window.Suasana,
    v3 = (a, k) => 'vec3(' + a.map(v => (v * k).toFixed(4)).join(',') + ')';
  const TEDUH = () => (window.Cahaya && Cahaya.GLSL_INTI) || 'float caTeduh(vec3 p,vec3 n){return 1.;}';
  // langit asli dari tanah/index.js, garis pohon di cakrawala, dan tanah yang kena matahari
  const pantulAda = () => /pantulLangit/.test((window.Tanah && Tanah.GLSL_UDARA) || '');
  const CAHAYA = () => `
const vec3 SURYA=${SK ? v3(SK.matahari, 0.8) : 'vec3(.62,.595,.55)'},ATAS=${SK ? v3(SK.langit, 1.18) : 'vec3(.455,.47,.50)'},BAWAH=${
    SK
      ? v3(
          SK.pantul.map((v, i) => v * 1.5 + SK.langit[i] * 0.3),
          1,
        )
      : 'vec3(.43,.44,.385)'
  };
${
  pantulAda()
    ? `vec3 pantul(vec3 r,float k){float e=r.y/max(length(r.xz),.05),w=.012+k*.55,a=atan(r.x,r.z),h=.075+.03*sin(a*9.)+.02*sin(a*23.+1.)+.012*sin(a*61.);vec3 L=SURYA*.62+ATAS*.8,c=pantulLangit(r,k)*(1.-.12*k);
 return mix(vec3(.30,.31,.16)*L,mix(vec3(.15,.19,.08)*L+kabut*.08,c,smoothstep(h-w,h+w,e)),smoothstep(-.02-w,w,e));}`
    : `vec3 pantul(vec3 r,float k){
 float y=r.y,s=max(dot(r,sunDir),0.),w=.015+k*.9;vec3 a=mix(vec3(.86,.87,.88),vec3(.66,.71,.78),smoothstep(0.,.9,y)),b=mix(vec3(.70,.71,.67),vec3(.47,.485,.42),smoothstep(0.,.5,-y));
 a+=vec3(.16,.15,.12)*pow(s,mix(7.,2.,k));return mix(b,a,smoothstep(-w,w,y));}`
}
float ggx(float h,float a){float a2=a*a,d=h*h*(a2-1.)+1.;return a2/(3.14159*d*d);}
vec3 sinar(vec3 alb,vec3 N,vec3 V,float k,float logam,float ao,float sh){
 float nl=max(dot(N,sunDir),0.),nv=max(dot(N,V),.02);vec3 F0=mix(vec3(.042),alb*alb,logam),H=normalize(V+sunDir),dn=fwidth(N);
 float a=k*k;a=sqrt(min(a*a+min(dot(dn,dn)*.35,.22),1.));float kk=sqrt(a),c1=1.-max(dot(H,V),0.),c2=c1*c1;vec3 F=F0+(1.-F0)*c2*c2*c1;
 float aoL=ao/(ao+(1.-ao)*(1.-.45*max(alb.r,max(alb.g,alb.b))));vec3 d=alb*(mix(BAWAH,ATAS,N.y*.5+.5)*aoL+SURYA*nl*sh)*(1.-logam);
 float vis=.25/mix(nl*nv*2.,nl+nv,a*.5+.02);vec3 s=F*min(ggx(max(dot(N,H),0.),a)*vis,14.)*nl*sh*2.1;
 vec4 q=kk*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a4+q.zw;vec3 p=pantul(reflect(-V,N),kk);
 s+=p*p*(F0*ab.x+ab.y)*mix(ao,1.,.15)*(1.-.35*kk*(1.-logam));return d*d+s;}
`;
  const VERTEKS = `precision highp float;attribute vec3 position,normal;attribute vec4 warna,sifat,vis,visLipat;uniform mat4 world,viewProjection;uniform vec3 eye;uniform vec4 tulang[${NT * 3}],pudar,cat[4];uniform float lipat;
varying vec3 vP,vN,vL,vE;varying vec4 vC,vV;varying vec3 vS;
void main(){int j=int(sifat.x*255.+.5);vec4 a=tulang[j*3],b=tulang[j*3+1],c=tulang[j*3+2],p=vec4(position*.25,1.);mat3 W=mat3(world);
 vec3 q=vec3(dot(a,p),dot(b,p),dot(c,p));vec4 v=mix(vis,visLipat,lipat);vec3 l=v.yzw*2.-1.;vec4 w=world*vec4(q,1.);vP=w.xyz;
 vN=W*vec3(dot(a.xyz,normal),dot(b.xyz,normal),dot(c.xyz,normal));vV=vec4(v.x,W*vec3(dot(a.xyz,l),dot(b.xyz,l),dot(c.xyz,l)));
 vec3 e=(eye-vP)*W;vE=e.x*a.xyz+e.y*b.xyz+e.z*c.xyz;vL=p.xyz;vC=warna;int g=int(sifat.w*255.+.5);if(g>0){vec4 q4=cat[g-1];vC.rgb=mix(vC.rgb,q4.rgb,q4.w);}                          // vE = arah mata di kerangka bagian (untuk isi lensa)
 float f=1.;if(j>4&&j<17){int m=j<9?j-5:(j-9)/2;f=m==0?pudar.x:m==1?pudar.y:m==2?pudar.z:pudar.w;}vS=vec3(sifat.y,sifat.z*255.,f);
 gl_Position=viewProjection*w;}`;
  const TITIK = (
    J,
    bilah,
  ) => `precision highp float;${SERAGAM.slice(23)}uniform vec4 lampu${bilah ? ',potA,potB' : ''};varying vec3 vP,vN,vL,vE;varying vec4 vC,vV;varying vec3 vS;
${udara()}${TEDUH()}${CAHAYA()}
float acak(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float butir(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(mix(acak(i),acak(i+vec3(1,0,0)),f.x),mix(acak(i+vec3(0,1,0)),acak(i+vec3(1,1,0)),f.x),f.y),mix(mix(acak(i+vec3(0,0,1)),acak(i+vec3(1,0,1)),f.x),mix(acak(i+vec3(0,1,1)),acak(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){int jenis=int(vS.y+.5);vec3 e=eye-vP,V=normalize(e),N=normalize(vN),alb=vC.rgb;float k=vC.a,ao=clamp(vV.x+.667*dot(vV.yzw,N),0.,1.),sh=smoothstep(.15,.85,vV.x+dot(vV.yzw,sunDir))*caTeduh(vP,vec3(0.));vec3 c;
 ${
   bilah
     ? `{vec2 q=abs(vL.xz)-vec2(${f5(Math.abs(J.lengan[0].jepit[0]))},${f5(Math.abs(J.lengan[0].jepit[2]))});vec4 pt=q.x>0.?potA:potB;float ct=vL.z<0.?(vL.x>0.?pt.x:pt.y):(vL.x>0.?pt.z:pt.w);         // bilah patah: ujungnya bergerigi, bekas patahnya pucat
  if(ct<1.){float s=q.y-q.x*.26,r=length(q);ct-=.0042*abs(fract(s*97.+.3)-.5)+.0012*fract(s*613.);if(r>ct)discard;float b=smoothstep(ct-.0016,ct-.0003,r);alb=mix(alb,vec3(.47,.48,.50),b*.75);k=mix(k,.85,b);}}`
     : ''
 }
 if(jenis==0){                                                                                // permukaan cetak: butir halus yang hilang sebelum lebih kecil dari titik layar
  float t=length(e)*.0012/.0004,g=exp(-t*t*.35)*(1.-vS.x);if(g>.02){vec3 q=vL/.0004;float n=butir(q);vec3 d=vec3(butir(q+vec3(.7,0,0)),butir(q+vec3(0,.7,0)),butir(q+vec3(0,0,.7)))-n;N=normalize(N+(d-N*dot(d,N))*.085*g);alb*=1.+(n-.5)*.05*g;}
  float px=length(e)*.0009,dk=smoothstep(.0011,.0002,px);                                         // debu tipis di muka atas, baret halus, lekuk berdebu
  float d1=butir(vL/.021),d2=butir(vL/.0062+3.),atas=smoothstep(.25,.9,N.y),debu=clamp(atas*smoothstep(.42,.85,d1*.65+d2*.45)*.08+(1.-ao)*.07+.02*atas,0.,.15);debu*=1.-.55*vS.x;alb=mix(alb,vec3(.62,.55,.44),debu);k=clamp(k+debu*.9+(d1-.5)*mix(.14,.08,vS.x),.12,1.);
  float kaki=smoothstep(-.036,-.0505,vL.y)*step(vL.y,-.03)*step(.05,abs(vL.x))*step(abs(vL.x),.075)*(.35+.65*d2);alb=mix(alb,vec3(.40,.33,.24),kaki*.42);k=mix(k,.95,kaki*.6);                  // telapak ski: tanah kering bekas mendarat
  if(dk>0.){vec3 bq=floor(vL/.016);float br=0.;for(int i=0;i<2;i++){float h=acak(bq+float(i)*7.3),a=h*6.283;vec2 f=fract((i==0?vL.xz:vL.xy)/.016)-.5;float l=abs(f.x*sin(a)-f.y*cos(a)+(h-.5)*.5),t=f.x*cos(a)+f.y*sin(a);br+=step(.62,fract(h*13.))*smoothstep(.022+px*20.,.0,l)*smoothstep(.45,.2,abs(t));}alb=mix(alb,alb*1.25+.07,min(br,1.)*dk*.38);float bt=smoothstep(.80,.86,butir(vL/.0024+9.));alb=mix(alb,alb*.62+vec3(.05,.035,.015),bt*dk*.30*(.3+atas));}
  c=sinar(alb,N,V,k,vS.x,ao,sh);}
 else if(jenis==1||jenis==2){                                                                 // lensa: kedalaman semu di balik kaca, lapisan biru di pantulan
  vec3 E=normalize(vE);vec2 p=(vL.xy-vec2(${f5(J.lensa[0])},${f5(J.lensa[1])}))/.0063;vec2 g=E.xy/max(-E.z,.25);float r0=length(p),r1=length(p+g*.35),r2=length(p+g*.65),r3=length(p+g*.95);vec3 al=vec3(.11,.125,.27),dl=al*mix(.16,.05,smoothstep(.95,.7,r0));
  dl=mix(dl,al*.34,smoothstep(.77,.79,r1)*(1.-smoothstep(.82,.86,r1)));dl=mix(dl,vec3(.03,.035,.05),smoothstep(.62,.66,r2)*(1.-smoothstep(.70,.76,r1)));dl=mix(dl,al*mix(.26,.12,smoothstep(.2,.45,r2)),1.-smoothstep(.43,.47,r2));dl=mix(dl,vec3(.008,.01,.016),1.-smoothstep(.22,.26,r3));
  float nv=max(dot(N,V),0.),f=pow(1.-nv,5.);vec3 q=pantul(reflect(-E,normalize(vec3(p*.62,-1.))),.06),H=normalize(V+sunDir);     // kaca cembung, kamera selalu datar jadi atas bagian = atas dunia
  c=dl*dl*(.35+.9*ao)+q*q*(al*al*.9*smoothstep(.0,.95,r0)+vec3(.036)+f*.8)*mix(ao,1.,.3);
  vec3 N2=normalize(mix(N,-reflect(V,N),.12));c+=(min(ggx(max(dot(N,H),0.),.06),40.)*.10+min(ggx(max(dot(N2,H),0.),.12),20.)*.02*al)*max(dot(N,sunDir),0.)*sh;}
 else if(jenis==3||jenis==4){if(jenis==3)alb=vL.z<0.?vec3(1.,.17,.10):vec3(.20,1.,.42);float m=jenis==4?lampu.x:vL.z<0.?lampu.y:lampu.z;c=sinar(alb,N,V,k,0.,max(ao,.5),sh);vec3 n=alb*alb;c=c*.8+n*m*(.55+1.3*pow(max(dot(N,V),0.),2.));}
 else c=sinar(alb,N,V,k,0.,ao,sh);
 gl_FragColor=vec4(udara(sqrt(max(c,0.)),vP),vS.z);}`;

  // ---------- baling-baling kabur ----------
  // Satu titik layar cakram dilewati dua bilah; tutupan rata-rata = 2 x lebar bilah tampak / keliling. Saat putaran masih pelan yang tergambar busur sapuan dua bilah, makin cepat makin rata.
  const VC = `precision highp float;attribute vec3 position;attribute vec4 data;uniform vec3 eye;uniform mat4 world,viewProjection;uniform vec4 tulang[${NT * 3}];varying vec3 vP,vU,vX,vZ;varying vec4 vD;uniform vec4 golX,golZ;
void main(){int j=1+int(data.w+.5);vec4 a=tulang[j*3],b=tulang[j*3+1],c=tulang[j*3+2],p=vec4(position,1.);if(data.z<4.5)p.y+=data.x*golX[j-1]+data.y*golZ[j-1];mat3 W=mat3(world);vec4 w=world*vec4(dot(a,p),dot(b,p),dot(c,p),1.);if(data.z>4.5){vec3 z=eye-w.xyz;float d=length(z);z/=max(d,.01);vec3 x=normalize(cross(vec3(0.,1.,0.),z)+1e-4);w.xyz+=(x*data.x+cross(z,x)*data.y)*(.016+d*.0052)+z*.012;}vP=w.xyz;vD=data;
 vU=W*vec3(a.y,b.y,c.y);vX=W*vec3(a.x,b.x,c.x);vZ=W*vec3(a.z,b.z,c.z);gl_Position=viewProjection*w;}`;
  const FC = J => {
    const b = J.bilah,
      n = b.r.length,
      tab = (A, s) => {
        let g = f5(A[0] * s);
        for (let i = 1; i < n; i++)
          g = `mix(${g},${f5(A[i] * s)},clamp((r-${f5(b.r[i - 1])})/${f5(b.r[i] - b.r[i - 1])},0.,1.))`;
        return g;
      };
    return `precision highp float;${SERAGAM.slice(23)}uniform vec4 sudut,sapu,kabur,arah,lampu,potA,potB,aksen;varying vec3 vP,vU,vX,vZ;varying vec4 vD;
${udara()}${TEDUH()}${CAHAYA()}
float isi(float x,float w){float k=floor(x/3.14159265+.5);return k*2.*w+clamp(x-k*3.14159265,-w,w);}      // luas sudut yang tertutup bilah dari 0 sampai x, berulang tiap setengah putaran
void main(){int m=int(vD.w+.5);if(vD.z>4.5){float r2=dot(vD.xy,vD.xy),i=m<2?lampu.y:lampu.z,f=(exp(-r2*7.)*.34+exp(-r2*60.)*.8)*smoothstep(1.,.6,r2)*clamp(i,0.,1.2);if(f<.004)discard;vec3 w=m<2?vec3(1.,.16,.10):vec3(.20,1.,.42);gl_FragColor=vec4(mix(w,vec3(1.),smoothstep(.10,.0,r2)*.6),min(f,1.));return;}
 vec4 q=m==0?vec4(sudut.x,sapu.x,kabur.x,arah.x):m==1?vec4(sudut.y,sapu.y,kabur.y,arah.y):m==2?vec4(sudut.z,sapu.z,kabur.z,arah.z):vec4(sudut.w,sapu.w,kabur.w,arah.w);if(q.z<.004)discard;
 float r=length(vD.xy),px=fwidth(r)+1e-5;vec3 e=eye-vP,V=normalize(e),U=normalize(vU),R=normalize(vX*vD.x+vZ*vD.y),T=cross(U,R)*q.w,N;vec3 c;float t,L=vD.z;       // T = arah gerak bilah (putaran + = berlawanan jarum jam dari atas)
 if(L<1.5){                                                                                    // bilah: dua lapis tipis
  if(r>${f5(b.ujung)}+px||r<.008)discard;float w=${tab(b.lebar, 0.5)},p=${tab(b.puntir, RAD)};N=normalize(U*cos(p)-T*sin(p));float y=dot(U,V),n=dot(N,V),h=asin(min(w/r,1.)),f=atan(-vD.y,vD.x)-q.x,s=max(q.y,.02);
  float rata=2.*h/3.14159265,busur=q.w>0.?isi(f+s,h)-isi(f,h):isi(f,h)-isi(f-s,h);rata=mix(busur/s,rata,smoothstep(1.6,3.,s));
  t=rata*min(abs(n)/max(abs(y),.06),3.)*1.25;t+=.10*smoothstep(.0035,0.,abs(r-${f5(b.ujung - 0.0025)}))*smoothstep(1.6,3.,s);t*=smoothstep(${f5(b.ujung)}+px,${f5(b.ujung)}-px,r)*smoothstep(.008,.012,r);t=1.-exp(-t);{float pa=m==0?potA.x:m==1?potA.y:m==2?potA.z:potA.w,pb=m==0?potB.x:m==1?potB.y:m==2?potB.z:potB.w,g=.0015+px;t*=1.-.5*(smoothstep(pa-g,pa+g,r)+smoothstep(pb-g,pb+g,r));}if(n<0.)N=-N;c=sinar(vec3(.137,.145,.157),N,V,.42,0.,1.,1.);}
 else if(L<2.5){                                                                                // penjepit gelap yang ikut berputar, kepala sekrup jadi cincin samar, tanda aksen di pelat atas tetap cincin
  if(r>.0125+px)discard;float h=r<.0045?1.5708:asin(.0045/r);t=.8*2.*h/3.14159*smoothstep(.0125+px,.0125-px,r)*(1.-smoothstep(.0085,.0125,r)*.45);N=dot(U,V)<0.?-U:U;vec3 al=mix(vec3(.149,.157,.169),vec3(.66,.68,.70),.17*smoothstep(.0061,.0070,r)*smoothstep(.0099,.0090,r));float m2=step(2.1,L)*smoothstep(.0020-px,.0022+px*.5,r)*smoothstep(.0028+px,.0026-px*.5,r);c=sinar(mix(al,aksen.rgb,m2),N,V,.55,0.,.9,1.);t=max(t,m2*.95);}
 else if(L<3.5){if(r>.0102+px||r<.004)discard;t=.9*smoothstep(.0102+px,.0102-px,r);N=U;c=sinar(vec3(.42,.435,.459),N,V,.45,.85,.75,.8);}     // jendela rumah motor jadi cincin rata
 else{float z=length(vD.xy);N=R;t=z<.006?.8:.2;if(dot(N,V)<0.)discard;c=sinar(vec3(.149,.157,.169),N,V,.55,0.,.75,.8);}                                 // badan penjepit
 gl_FragColor=vec4(udara(sqrt(max(c,0.)),vP),t*q.z);}`;
  };

  // ---------- bayangan lembut di tanah ----------
  const VB = `precision highp float;attribute vec3 position;uniform mat4 viewProjection;uniform vec4 bPusat,bNormal,bU,bV;varying vec3 vP;varying vec2 vQ;
void main(){vec3 n=bNormal.xyz,a=normalize(vec3(n.y,-n.x,0.)),b=cross(a,n);vP=bPusat.xyz+(a*position.x+b*position.z)*bPusat.w;vec3 d=vP-bPusat.xyz;vQ=vec2(dot(bU.xyz,d)+bU.w,dot(bV.xyz,d)+bV.w);gl_Position=viewProjection*vec4(vP,1.);}`;
  const FB =
    J => `precision highp float;${SERAGAM.slice(23)}uniform vec4 bPusat,bNormal,kabur;uniform float gelap;varying vec3 vP;varying vec2 vQ;
${udara()}${TEDUH()}
float tepi(float d,float s){return smoothstep(-s,s,d);}
float kotak(vec2 p,vec2 h,float s){vec2 d=h-abs(p),e=h*2./(h*2.+s);return tepi(d.x,s)*tepi(d.y,s)*e.x*e.y;}
float bulat(vec2 p,float r,float s){return tepi(r-length(p),s)*pow(r*2./(r*2.+s),2.);}
float ruas(vec2 p,vec2 a,vec2 b,float r,float s){vec2 u=b-a;p-=a;return tepi(r-length(p-u*clamp(dot(p,u)/dot(u,u),0.,1.)),s)*r*2./(r*2.+s);}
void main(){float s=bNormal.w,t=1.-kotak(vQ-vec2(0.,-.004),vec2(.043,.099),s);vec2 e=vec2(abs(vQ.x),vQ.y);
 ${J.lengan
   .filter(l => l.engsel[0] > 0)
   .map(
     l =>
       `t*=1.-ruas(e,vec2(${f5(l.engsel[0] - 0.02)},${f5(l.engsel[2])}),vec2(${f5(l.motor[0])},${f5(l.motor[2])}),.0068,s);t*=1.-bulat(e-vec2(${f5(l.motor[0])},${f5(l.motor[2])}),.0137,s);t*=1.-bulat(e-vec2(${f5(l.motor[0])},${f5(l.motor[2])}),.062,s)*.12*kabur.x;`,
   )
   .join('\n ')}
 float a=(1.-t)*gelap*exp(-length(vP-eye)*(haze+fogD));if(a<.003)discard;a*=caTeduh(vP,vec3(0.,1.,0.));gl_FragColor=vec4(.05,.055,.065,a);}`;

  // matriks 3x4 berbaris di Float32Array, 12 angka tiap tulang
  function kali(O, o, A, a, M) {
    for (let r = 0; r < 3; r++) {
      const i = a + r * 4,
        x = A[i],
        y = A[i + 1],
        z = A[i + 2],
        w = A[i + 3],
        k = o + r * 4;
      O[k] = x * M[0] + y * M[4] + z * M[8];
      O[k + 1] = x * M[1] + y * M[5] + z * M[9];
      O[k + 2] = x * M[2] + y * M[6] + z * M[10];
      O[k + 3] = x * M[3] + y * M[7] + z * M[11] + w;
    }
  }
  function engsel(M, p, sumbu, t, naik) {
    // putar t radian mengelilingi sumbu 0 x, 1 y, 2 z lewat titik p
    const c = Math.cos(t),
      s = Math.sin(t),
      x = p[0],
      y = p[1],
      z = p[2];
    M.fill(0);
    if (sumbu === 1) {
      M[0] = c;
      M[2] = s;
      M[5] = 1;
      M[8] = -s;
      M[10] = c;
    } else if (sumbu === 0) {
      M[0] = 1;
      M[5] = c;
      M[6] = -s;
      M[9] = s;
      M[10] = c;
    } else {
      M[0] = c;
      M[1] = -s;
      M[4] = s;
      M[5] = c;
      M[10] = 1;
    }
    M[3] = x - (M[0] * x + M[1] * y + M[2] * z);
    M[7] = y - (M[4] * x + M[5] * y + M[6] * z) + naik;
    M[11] = z - (M[8] * x + M[9] * y + M[10] * z);
  }
  function cakram(J) {
    // semua lapisan kabur empat motor dalam satu jaring
    const p = [],
      d = [],
      ix = [],
      kotak = (c, h, R, L, m) => {
        const n = p.length / 3;
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          p.push(c[0] + a * R, c[1] + h, c[2] + b * R);
          d.push(a * R, b * R, L, m);
        }
        ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
      };
    J.lengan.forEach((l, m) => {
      const c = l.jepit,
        s = l.atas,
        R = J.bilah.ujung * 1.04;
      kotak(c, s * 0.00012, 0.0106, 3, m);
      kotak(c, s * 0.0012, 0.0131, 2, m);
      for (const q of [0.0044, 0.0084]) {
        const n = p.length / 3,
          K = 20;
        for (let i = 0; i <= K; i++) {
          const a = (i / K) * 2 * PI,
            x = Math.cos(a) * q,
            z = Math.sin(a) * q;
          for (const h of [0.0001, 0.0069]) {
            p.push(c[0] + x, c[1] + s * h, c[2] + z);
            d.push(x, z, 4, m);
          }
        }
        for (let i = 0; i < K; i++) {
          const a = n + i * 2;
          ix.push(a, a + 1, a + 3, a, a + 3, a + 2);
        }
      }
      kotak(c, s * 0.0022, R, 0, m);
      kotak(c, s * 0.0051, R, 1, m);
      kotak(c, s * 0.0071, 0.0131, 2.2, m);
    });
    for (let i = 0; i < 4; i++) {
      const c = J.lampu[i],
        n = p.length / 3;
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        p.push(c[0], c[1], c[2]);
        d.push(a, b, 5, i);
      }
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    return { p, d, ix };
  }

  // ---------- model yang dibagi semua drone di satu scene ----------
  const MODEL = new WeakMap(),
    TINGKAT = ['dekat', 'jauh', 'mini'];
  function ambilModel(scene, dasar) {
    let P = MODEL.get(scene);
    if (!P) MODEL.set(scene, (P = new Map()));
    let j = P.get(dasar);
    if (j) return j;
    j = (async () => {
      const E = B.VertexBuffer,
        eng = scene.getEngine(),
        ambil = async n => {
          const r = await fetch(dasar + n);
          if (!r.ok) throw new Error('Drone: ' + n + ' tidak terbaca (' + r.status + ')');
          return r;
        },
        [J, D8] = await Promise.all([
          ambil('drone.json').then(r => r.json()),
          ambil('drone.bin').then(r => r.arrayBuffer()),
        ]);
      if (D8.byteLength !== J.byte) throw new Error('Drone: drone.bin tidak lengkap');
      const geo = {},
        semua = [],
        buat = (nama, V, ix, titik) => {
          const G = new B.Geometry('drone-' + nama, scene);
          for (const v of V) G.setVerticesBuffer(v, titik, false);
          G.setIndices(ix, titik);
          semua.push(G);
          return G;
        };
      // tiap tingkat rincian: kerangka dan bilah, keduanya berbagi titik yang sama
      for (const n of TINGKAT)
        if (J.mesh[n]) {
          const I = J.mesh[n],
            iris = (k, Tp) => new Tp(D8, I[k][0], I[k][1]),
            V = [
              ['position', 'posisi', Int16Array, E.SHORT, 3, 8],
              ['normal', 'normal', Int8Array, E.BYTE, 3, 4],
              ...['warna', 'sifat', 'vis', 'visLipat'].map(k => [k, k, Uint8Array, E.UNSIGNED_BYTE, 4, 4]),
            ].map(
              ([k, s, Tp, type, size, stride]) =>
                new E(eng, iris(s, Tp), k, {
                  updatable: false,
                  useBytes: true,
                  stride,
                  size,
                  type,
                  normalized: true,
                }),
            ),
            ix = iris('indeks', Uint16Array);
          geo[n] = {
            kerangka: buat('kerangka-' + n, V, ix.slice(0, I.kerangka), I.titik),
            bilah: buat('bilah-' + n, V, ix.slice(I.kerangka), I.titik),
            segitiga: I.segitiga,
          };
        }
      const C = cakram(J),
        n = C.p.length / 3;
      geo.cakram = buat(
        'cakram',
        [
          new E(eng, new Float32Array(C.p), 'position', false, false, 3),
          new E(eng, new Float32Array(C.d), 'data', false, false, 4),
        ],
        C.ix,
        n,
      );
      const M = {
        J,
        geo,
        pakai: 0,
        lepas() {
          if (--M.pakai > 0) return;
          for (const G of semua) G.dispose();
          if (P.get(dasar) === j) P.delete(dasar);
        },
      };
      return M;
    })();
    P.set(dasar, j);
    j.catch(() => P.delete(dasar));
    return j;
  }

  async function pasang(scene, o = {}) {
    const MD = await ambilModel(scene, o.dasar ?? 'aset/modul/'),
      J = MD.J,
      nama0 = o.nama || 'drone',
      catA = isiCat(new Float32Array(16), o.warna),
      aksenV = new B.Vector4(...(catA[11] ? catA.subarray(8, 11) : [0.851, 0.412, 0.11]), 1);
    MD.pakai++;
    const RG =
      o.ringan === false || (!o.ringan && !o.warna)
        ? null
        : { sederhana: 25, mati: 150, ...(o.ringan === true ? {} : o.ringan) };
    const {
        sunDir = [0.408, 0.809, -0.423],
        kabut = [0.78, 0.81, 0.84],
        haze = 0.00085,
        fogD = 0.0001,
        fogK = 0.03,
        urutan = [0, 1, 2, 3],
        urutanRusak = [0, 1, 2, 3],
        SHUTTER = 1 / 60,
      } = o,
      simpul = new B.TransformNode(o.nama ? nama0 + '-simpul' : 'drone-pemain', scene);
    const T = new Float32Array(NT * 12),
      M = new Float64Array(12),
      M2 = new Float64Array(12),
      pudar = [1, 1, 1, 1],
      sudut = [0, 0, 0, 0],
      sapu = [0, 0, 0, 0],
      kabur = [0, 0, 0, 0],
      arah = J.lengan.map(l => l.arah),
      w = new Float64Array(4),
      fasa = new Float64Array(4),
      jam = new Float64Array(1),
      rusak = new Float64Array(4),
      lipB = new Float64Array(8),
      sd = { r: 0, t: 0 },
      sq = { r: 0, t: 0, ada: false },
      qS = new B.Quaternion();
    let adaRusak = false,
      fGol = 0;
    // sudut bilah a di pose terbuka, diukur dari +x berlawanan jarum jam dilihat dari atas
    const mula = J.lengan.map(l =>
      Math.atan2(-(l.engselBilah[0][2] - l.jepit[2]), l.engselBilah[0][0] - l.jepit[0]),
    );
    for (let i = 0; i < NT; i++) T[i * 12] = T[i * 12 + 5] = T[i * 12 + 10] = 1;
    const mata = new B.Vector3(0, 0, 0),
      S3 = new B.Vector3(0, 1, 0),
      K3 = new B.Color3(0, 0, 0),
      UD = ['world', 'viewProjection', 'eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK'],
      semua = [];
    const bahan = (nama, v, f, attributes, uniforms, bening) => {
      const m = new B.ShaderMaterial(
        nama0 + '-' + nama,
        scene,
        { vertexSource: v, fragmentSource: f },
        { attributes, uniforms: [...UD, ...uniforms], needAlphaBlending: !!bening },
      );
      m.setVector3('eye', mata);
      m.setVector3('sunDir', S3);
      m.setColor3('kabut', K3);
      m.onError = (e, x) => console.error('shader drone', nama, x);
      semua.push(m);
      return m;
    };
    const AT = ['position', 'normal', 'warna', 'sifat', 'vis', 'visLipat'],
      bK = bahan('kerangka', VERTEKS, TITIK(J), AT, ['tulang', 'pudar', 'cat', 'lipat', 'lampu']),
      bB = bahan('bilah', VERTEKS, TITIK(J, true), AT, [
        'tulang',
        'pudar',
        'cat',
        'lipat',
        'lampu',
        'potA',
        'potB',
      ]);
    bB.forceDepthWrite = true;
    for (const m of [bK, bB]) {
      m.setArray4('tulang', T);
      m.setArray4('cat', catA);
      m.setFloat('lipat', 0);
    }
    const lampuV = new B.Vector4(1, 1, 1, 0),
      pudarV = new B.Vector4(1, 1, 1, 1),
      satu = new B.Vector4(1, 1, 1, 1),
      sudutV = new B.Vector4(0, 0, 0, 0),
      sapuV = new B.Vector4(0, 0, 0, 0),
      kaburV = new B.Vector4(0, 0, 0, 0),
      arahV = new B.Vector4(...arah),
      potA = new B.Vector4(9, 9, 9, 9),
      potB = new B.Vector4(9, 9, 9, 9),
      golX = new B.Vector4(0, 0, 0, 0),
      golZ = new B.Vector4(0, 0, 0, 0);
    bB.setVector4('potA', potA);
    bB.setVector4('potB', potB);
    for (const m of [bK, bB]) {
      m.setVector4('lampu', lampuV);
      m.setVector4('pudar', m === bK ? satu : pudarV);
    }
    const batas = (m, k) => {
      m.setBoundingInfo(new B.BoundingInfo(new B.Vector3(-k, -k * 0.5, -k), new B.Vector3(k, k * 0.5, k)));
      m.isPickable = false;
      m.parent = simpul;
    };
    const tingkat = {},
      jaring = (nama, G, m) => {
        const q = new B.Mesh(nama0 + '-' + nama, scene);
        G.applyToMesh(q);
        q.material = m;
        batas(q, 0.24);
        return q;
      },
      lepas = q => {
        q.geometry && q.geometry.releaseForMesh(q, false);
        q.dispose();
      }; // geometri milik bersama, jadi dilepas dulu
    for (const n of TINGKAT)
      if (MD.geo[n] && (n !== 'mini' || RG))
        tingkat[n] = {
          kerangka: jaring('kerangka-' + n, MD.geo[n].kerangka, bK),
          bilah: jaring('bilah-' + n, MD.geo[n].bilah, bB),
          segitiga: MD.geo[n].segitiga,
        };
    const bC = bahan(
        'cakram',
        VC,
        FC(J),
        ['position', 'data'],
        ['tulang', 'sudut', 'sapu', 'kabur', 'arah', 'lampu', 'potA', 'potB', 'aksen', 'golX', 'golZ'],
        true,
      ),
      mC = jaring('cakram', MD.geo.cakram, bC);
    bC.backFaceCulling = false;
    bC.setArray4('tulang', T);
    for (const [k, x] of [
      ['sudut', sudutV],
      ['sapu', sapuV],
      ['kabur', kaburV],
      ['arah', arahV],
      ['lampu', lampuV],
      ['potA', potA],
      ['potB', potB],
      ['aksen', aksenV],
      ['golX', golX],
      ['golZ', golZ],
    ])
      bC.setVector4(k, x);
    for (const m of [bK, bB]) {
      m.backFaceCulling = true;
      m.sideOrientation = B.Material.CounterClockWiseSideOrientation;
    }
    // bayangan tanah dibuat hanya kalau diminta
    let tanah = null,
      mS = null,
      bS = null;
    const bP = new B.Vector4(0, 0, 0, 1),
      bN = new B.Vector4(0, 1, 0, 0.01),
      bU = new B.Vector4(1, 0, 0, 0),
      bV = new B.Vector4(0, 0, 1, 0);
    function bayangan(f, kuat = 0.42) {
      tanah = f || null;
      if (tanah && !mS) {
        mS = new B.Mesh(nama0 + '-bayangan', scene);
        const v = new B.VertexData();
        v.positions = [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1];
        v.indices = [0, 1, 2, 0, 2, 3];
        v.applyToMesh(mS);
        bS = bahan(
          'bayangan',
          VB,
          FB(J),
          ['position'],
          ['bPusat', 'bNormal', 'bU', 'bV', 'kabur', 'gelap'],
          true,
        );
        bS.backFaceCulling = false;
        bS.zOffset = -2;
        mS.material = bS;
        mS.isPickable = false;
        mS.alwaysSelectAsActiveMesh = true;
        mS.alphaIndex = -10;
        for (const [k, x] of [
          ['bPusat', bP],
          ['bNormal', bN],
          ['bU', bU],
          ['bV', bV],
          ['kabur', kaburV],
        ])
          bS.setVector4(k, x);
        atur({});
        mS.setEnabled(false);
        if (kGrup) mS.renderingGroupId = kGrup;
      }
      kuatB = kuat;
      if (mS && !tanah) mS.setEnabled(false);
    }
    let kuatB = 0.42,
      kGrup = 0,
      aktif = true,
      hidup = true,
      lip = 0,
      paksaJauh = null,
      tk = 0,
      jarak = 0,
      terakhir = { haze, fogD, fogK };
    function atur(u = {}) {
      if (u.sunDir) {
        u.sunDir.x !== undefined ? S3.copyFrom(u.sunDir) : S3.set(u.sunDir[0], u.sunDir[1], u.sunDir[2]);
        S3.normalize();
      }
      if (u.kabut) {
        u.kabut.r !== undefined ? K3.copyFrom(u.kabut) : K3.set(u.kabut[0], u.kabut[1], u.kabut[2]);
      }
      for (const k in terakhir) {
        if (u[k] !== undefined) terakhir[k] = u[k];
        for (const m of semua) m.setFloat(k, terakhir[k]);
      }
    }
    atur({ sunDir, kabut, haze, fogD, fogK });
    function nyala() {
      for (const n in tingkat) {
        const t = tingkat[n],
          ya = aktif && n === TINGKAT[tk];
        t.kerangka.setEnabled(ya);
        t.bilah.setEnabled(ya && Math.max(pudar[0], pudar[1], pudar[2], pudar[3]) > 0.01);
      }
      mC.setEnabled(aktif && tk < 3 && Math.max(kabur[0], kabur[1], kabur[2], kabur[3]) > 0.01);
    }
    function susun(pitch, roll, gimbal) {
      // semua tulang dari sudut sekarang
      for (let i = 0; i < 4; i++) {
        const l = J.lengan[i],
          a = (1 + i) * 12,
          b = (5 + i) * 12;
        engsel(M, l.engsel, 1, l.lipat * RAD * lip, 0);
        for (let k = 0; k < 12; k++) T[a + k] = M[k];
        engsel(M2, l.jepit, 1, l.putar * RAD * lip + fasa[i] * l.arah, 0);
        kali(T, b, T, a, M2);
        for (let q = 0; q < 2; q++) {
          engsel(M2, l.engselBilah[q], 1, l.bilah[q] * RAD * lip + lipB[2 * i + q], 0);
          kali(T, (9 + 2 * i + q) * 12, T, b, M2);
        }
      }
      // yoke memutar balik roll, kamera memutar balik pitch. Yoke dinaikkan sedikit saat miring supaya porosnya tidak lepas dari dagu badan
      const r = jepit(roll, -0.6, 0.6),
        t = jepit(pitch + gimbal, -1.75, 0.75);
      engsel(M2, J.yoke, 2, r, 0.0085 * Math.abs(Math.sin(r)));
      for (let k = 0; k < 12; k++) T[17 * 12 + k] = M2[k];
      engsel(M, J.kamera, 0, t, 0);
      kali(T, 18 * 12, T, 17 * 12, M);
    }
    function bacaRusak(D, dt) {
      // sisa bilah, goyang cakram, dan bilah yang terlipat di engselnya setelah jatuh
      const R = D && D.rusak,
        jatuh = !!(D && D.sikap);
      let ada = false;
      for (let i = 0; i < 4; i++) {
        const k = R ? jepit(+R[urutanRusak[i]] || 0, 0, 1) : 0;
        rusak[i] = k;
        if (k > 0) ada = true;
      }
      if (!ada && !adaRusak && !jatuh) return;
      adaRusak = ada || jatuh;
      fGol = (fGol + dt * 23) % (2 * PI);
      const isi = (v, q) =>
        v.set(potong(rusak[0], 0, q), potong(rusak[1], 1, q), potong(rusak[2], 2, q), potong(rusak[3], 3, q));
      isi(potA, 0);
      isi(potB, 1);
      const g = i => 0.1 * rusak[i] * Math.min(1, w[i] / 900);
      golX.set(
        g(0) * Math.sin(fGol),
        g(1) * Math.sin(fGol + 2),
        g(2) * Math.sin(fGol + 4),
        g(3) * Math.sin(fGol + 1),
      );
      golZ.set(
        g(0) * Math.cos(fGol * 1.3),
        g(1) * Math.cos(fGol * 1.3 + 2),
        g(2) * Math.cos(fGol * 1.3 + 4),
        g(3) * Math.cos(fGol * 1.3 + 1),
      );
      for (let i = 0; i < 8; i++) {
        const m = i >> 1,
          ke =
            jatuh && w[m] < 4 && (i % 3 !== 1 || rusak[m] > 0.3)
              ? ((((i * 37 + 11) % 17) / 17) * 2 - 1) * 1.35
              : 0;
        lipB[i] += (ke - lipB[i]) * (1 - Math.exp(-dt * (jatuh ? 9 : 60)));
        if (!jatuh && Math.abs(lipB[i]) < 1e-3) lipB[i] = 0;
      }
    }
    function letak(D) {
      if (simpul.parent || !D || !D.p) return;
      const Q = D.sikap;
      simpul.position.copyFrom(D.p);
      if (Q) {
        Q.length === 4 ? qS.set(Q[0], Q[1], Q[2], Q[3]) : qS.set(Q.x, Q.y, Q.z, Q.w);
        qS.normalize();
        simpul.rotationQuaternion = qS;
      } else {
        if (simpul.rotationQuaternion) simpul.rotationQuaternion = null;
        simpul.rotation.set(-(+D.pitch || 0), -(D.yaw || 0), -(+D.roll || 0));
      }
    }
    function pilihTingkat() {
      // menurut besar tampak di layar: jarak dikali bukaan kamera. Batas masuk dan keluar beda sedikit supaya tidak bolak-balik
      const cam = scene.activeCamera;
      if (!cam) return false;
      simpul.computeWorldMatrix(true);
      const m = simpul.getWorldMatrix().m,
        c = cam.globalPosition,
        z = Math.tan(cam.fov / 2),
        d = Math.hypot(m[12] - c.x, m[13] - c.y, m[14] - c.z) * z;
      jarak = d / 0.4954;
      let t = paksaJauh ?? (d * d > (tk > 0 ? 1.2 : 1.6) ? 1 : 0);
      if (RG && paksaJauh === null) {
        if (jarak > RG.mati * (tk === 3 ? 0.96 : 1)) t = 3;
        else if (jarak > RG.sederhana * (tk >= 2 ? 0.92 : 1) && tingkat.mini) t = 2;
      }
      if (t === tk) return false;
      tk = t;
      return true;
    }
    function perbarui(D, dt) {
      if (tk === 3) {
        letak(D);
        if (!pilihTingkat()) return;
        const P = D && D.putaran;
        for (let i = 0; i < 4; i++) w[i] = hidup && lip < 0.02 ? Math.abs(P ? +P[urutan[i]] || 0 : 1257) : 0;
        nyala();
      } // di luar jangkauan: hanya jaraknya yang dihitung
      dt = jepit(+dt || 0, 0, 0.1);
      jam[0] = (jam[0] + dt) % 1.6;
      const P = D && D.putaran;
      let berubah = false,
        jalan = 0;
      bacaRusak(D, dt);
      for (let i = 0; i < 4; i++) {
        const l = J.lengan[i],
          v = P ? +P[urutan[i]] : 1257,
          tuju = hidup && lip < 0.02 ? Math.abs(v === v ? v : 0) : 0;
        w[i] += (tuju - w[i]) * (1 - Math.exp(-dt * (tuju < w[i] * 0.5 ? (adaRusak ? 14 : 2.2) : 7)));
        if (w[i] < 0.05 && !tuju) w[i] = 0;
        jalan = Math.max(jalan, w[i]);
        const s = w[i] * SHUTTER,
          p = 1 - halus(0.12, 0.5, s),
          k = halus(0.04, 0.32, s);
        fasa[i] = (fasa[i] + Math.min(w[i], 45) * dt) % (2 * PI); // yang nyata tidak pernah melangkah lebih dari seperempat putaran per bingkai
        if (!tuju && lip > 0) fasa[i] += (PI * Math.round(fasa[i] / PI) - fasa[i]) * (1 - Math.exp(-dt * 8)); // sebelum melipat, bilah kembali ke sudut asal
        if (p > 0.01 !== pudar[i] > 0.01 || k > 0.01 !== kabur[i] > 0.01) berubah = true;
        pudar[i] = p;
        kabur[i] = k;
        sapu[i] = s;
        sudut[i] = mula[i] + (l.putar * RAD * lip + fasa[i] * l.arah);
      }
      pudarV.set(pudar[0], pudar[1], pudar[2], pudar[3]);
      kaburV.set(kabur[0], kabur[1], kabur[2], kabur[3]);
      sapuV.set(sapu[0], sapu[1], sapu[2], sapu[3]);
      sudutV.set(sudut[0], sudut[1], sudut[2], sudut[3]);
      const pd = pudar[0] * pudar[1] * pudar[2] * pudar[3];
      bB.alpha = pd > 0.999 ? 1 : 0.999;
      // lampu: depan menyala tetap, lengan depan redup tetap, lengan belakang berkedip dua kali tiap 1,6 detik selama motor jalan
      const q = jam[0],
        kd =
          halus(0, 0.03, q) * (1 - halus(0.09, 0.16, q)) + halus(0.24, 0.27, q) * (1 - halus(0.33, 0.4, q)),
        on = jalan > 20 ? 1 : 0;
      lampuV.set(0.75, 0.32 + 0.25 * on, 0.32 + on * (0.9 * kd - 0.12), 0);
      const Q = D && D.sikap,
        pi = (D && +D.pitch) || 0,
        ro = (D && +D.roll) || 0;
      if (Q) {
        sendi(Q, +D.gimbal || 0, sd);
        const l = 14 * dt;
        if (!sq.ada) {
          sq.r = sd.r;
          sq.t = sd.t;
          sq.ada = true;
        } else {
          sq.r += jepit(sd.r - sq.r, -l, l);
          sq.t += jepit(sd.t - sq.t, -l, l);
        }
        susun(sq.t, sq.r, 0);
      } else {
        sq.ada = false;
        susun(pi, ro, (D && +D.gimbal) || 0);
      }
      bK.setFloat('lipat', lip);
      bB.setFloat('lipat', lip);
      letak(D);
      if (pilihTingkat()) berubah = true;
      if (berubah) nyala();
      if (tanah && mS) jatuhkan();
    }
    function jatuhkan() {
      // petak bayangan di bidang tanah, digeser menurut arah matahari
      const m = simpul.getWorldMatrix().m,
        x = m[12],
        y = m[13],
        z = m[14],
        s = Math.max(S3.y, 0.15);
      let h = y - tanah(x, z, y),
        gx = x - (S3.x / s) * h,
        gz = z - (S3.z / s) * h,
        g = tanah(gx, gz, y);
      h = y - g;
      gx = x - (S3.x / s) * h;
      gz = z - (S3.z / s) * h;
      g = tanah(gx, gz, y);
      h = y - g;
      const ya = aktif && h > -0.2 && h < 45 && !(RG && jarak > 60);
      if (ya !== mS.isEnabled(false)) mS.setEnabled(ya);
      if (!ya) return;
      // miring permukaan dari empat titik; loncatan (tepi atap, tepi alas) tidak dihitung sebagai lereng
      const e = 0.35,
        b = d => (Math.abs(d) > 0.45 ? 0 : d);
      let nx = (b(tanah(gx - e, gz, y) - g) - b(tanah(gx + e, gz, y) - g)) / (2 * e),
        nz = (b(tanah(gx, gz - e, y) - g) - b(tanah(gx, gz + e, y) - g)) / (2 * e);
      nx = jepit(nx, -1, 1);
      nz = jepit(nz, -1, 1);
      const n = 1 / Math.hypot(nx, 1, nz),
        lembut = 0.006 + Math.max(h, 0) * 0.0062;
      bN.set(nx * n, n, nz * n, lembut);
      bP.set(gx, g + 0.012, gz, ((0.24 + lembut * 1.5) / s) * 1.15);
      // titik tanah q -> bidang drone lewat garis ke matahari: q + sunDir*t dengan (q + sunDir*t - pusat).atas = 0, lalu dibaca di sumbu x dan z drone
      const ux = m[4],
        uy = m[5],
        uz = m[6],
        k = S3.x * ux + S3.y * uy + S3.z * uz,
        kk = Math.abs(k) < 0.2 ? (k < 0 ? -0.2 : 0.2) : k,
        ax = gx - x,
        ay = g + 0.012 - y,
        az = gz - z;
      for (let i = 0; i < 2; i++) {
        const a = i ? 8 : 0,
          rx = m[a],
          ry = m[a + 1],
          rz = m[a + 2],
          sr = (S3.x * rx + S3.y * ry + S3.z * rz) / kk,
          X = rx - ux * sr,
          Y = ry - uy * sr,
          Z = rz - uz * sr;
        (i ? bV : bU).set(X, Y, Z, X * ax + Y * ay + Z * az);
      }
      bS.setFloat('gelap', kuatB * (1 - 0.45 * halus(2, 22, h)) * (1 - halus(18, 45, h)));
    }
    const pantau = scene.onBeforeRenderObservable.add(() => {
      const c = scene.activeCamera;
      if (c) mata.copyFrom(c.globalPosition);
    });
    function grup(n) {
      kGrup = n;
      for (const k in tingkat) {
        tingkat[k].kerangka.renderingGroupId = n;
        tingkat[k].bilah.renderingGroupId = n;
      }
      mC.renderingGroupId = n;
      if (mS) mS.renderingGroupId = n;
    }
    if (o.grup) grup(o.grup);
    if (o.bayangan) bayangan(o.bayangan, o.gelap);
    susun(0, 0, 0);
    nyala();
    // dengan Cahaya, shader yang dipakai baru lengkap setelah ikat(): versi itu yang disusun GPU di belakang, tidak ditunggu di sini (Tempat.siap menunggu semua bahan yang tampak)
    if (window.Cahaya && Cahaya.hangatkan) {
      Cahaya.hangatkan(bK, tingkat.dekat.kerangka);
      Cahaya.hangatkan(bB, tingkat.dekat.bilah);
      if (bS) Cahaya.hangatkan(bS, mS);
      bC.isReady(mC);
    } else
      await Promise.all(
        [
          [bK, tingkat.dekat.kerangka],
          [bB, tingkat.dekat.bilah],
          [bC, mC],
        ].map(
          ([m, q]) =>
            new Promise((ok, gagal) => {
              const t0 = performance.now(),
                cek = () =>
                  m.isReady(q)
                    ? ok()
                    : performance.now() - t0 > 20000
                      ? gagal(new Error('Drone: shader tidak siap'))
                      : setTimeout(cek, 15);
              cek();
            }),
        ),
      );
    return {
      simpul,
      data: J,
      get tingkat() {
        return tk;
      },
      cat(w) {
        isiCat(catA, w);
        for (const m of [bK, bB]) m.setArray4('cat', catA);
        aksenV.set(...(catA[11] ? catA.subarray(8, 11) : [0.851, 0.412, 0.11]), 1);
      },
      tapak: J.tapak,
      perbarui,
      atur,
      bayangan,
      ikat(C) {
        for (const m of [bK, bB, bS])
          if (m)
            try {
              C.ikat(m);
            } catch (e) {
              console.warn('drone: cahaya', e);
            }
      },
      grup,
      tampak(ya) {
        aktif = !!ya;
        nyala();
        if (mS && !aktif) mS.setEnabled(false);
      },
      baling(ya) {
        hidup = !!ya;
      },
      langsung() {
        for (let i = 0; i < 4; i++) w[i] = hidup && lip < 0.02 ? 1257 : 0;
      },
      lipat(t) {
        lip = jepit(+t || 0, 0, 1);
        nyala();
      },
      jauh(ya) {
        paksaJauh = ya == null ? null : +ya;
      },
      segitiga() {
        let n = 0;
        for (const k in tingkat) {
          const t = tingkat[k];
          for (const q of [t.kerangka, t.bilah]) if (q.isEnabled()) n += q.getTotalIndices() / 3;
        }
        for (const q of [mC, mS]) if (q && q.isEnabled()) n += q.getTotalIndices() / 3;
        return n;
      },
      jaring() {
        return [...Object.values(tingkat).flatMap(t => [t.kerangka, t.bilah]), mC, ...(mS ? [mS] : [])];
      },
      tulang: T,
      buang() {
        scene.onBeforeRenderObservable.remove(pantau);
        for (const k in tingkat) {
          lepas(tingkat[k].kerangka);
          lepas(tingkat[k].bilah);
        }
        lepas(mC);
        mS && mS.dispose();
        for (const m of semua) m.dispose();
        simpul.dispose();
        MD.lepas();
      },
    };
  }
  return { pasang, potong, sendi };
})();
