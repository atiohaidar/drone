// Lintasan akhir layar (kamera drone kecil) dan suasana udara. Satu nama global: Lensa. Antarmuka di KONTRAK.md, cara menyambung dan angka ukur di referensi/riset/lensa/SAMBUNG.md.
// Adegan tetap digambar ke kanvas seperti biasa (anti gerigi MSAA 4x milik kanvas, tepi daun ikut halus). Sesudah kamera selesai, kanvas disalin ke tekstur lalu digambar ulang sekali. Mutu 0 = hanya warna akhir, di bawah 0 tidak melakukan apa-apa.
// Lintasan: salin -> 1/4 (sorot + terang) -> 1/8 -> 1/16 -> naik 1/8 -> 1x1 pencahayaan otomatis -> layar penuh (10 ambil tekstur, FPV 12, silau +2). Berkas cahaya 1/8 hanya saat matahari dekat layar.
// Mutu 2 (Ultra) menambah teduh di sela benda dan bayangan sentuh: kedalaman kanvas disalin (adegan tidak digambar dua kali), dihitung setengah ukuran, dihaluskan menurut kedalaman, memudar di jauh.
window.Lensa = (() => {
  const B = BABYLON,
    jepit = (x, a, b) => (x < a ? a : x > b ? b : x),
    halus = (a, b, x) => {
      x = jepit((x - a) / (b - a), 0, 1);
      return x * x * (3 - 2 * x);
    };
  // penataan warna per suasana. ukur: [terang sasaran, lebar daerah tenang di sekitarnya, angkat paling banyak, redup paling banyak], angkat .2 = nada gelap dikali 1,2 dan putih tetap. gain: kekuatan per warna lewat bahu lembut 1-(1-c)^gain. kontras, angkat (ujung gelap), jenuh, teduh dan terang: rona nada gelap dan nada terang.
  // berkas: sorot menembus sela, silau: lingkar cahaya matahari. asap: [sisi teduh, sisi terang], kabut: tebal kabut lembah
  const NAMA = (window.Suasana || {}).nama || 'asli',
    GAYA = {
      siang: {
        ukur: [0.48, 0.05, 0.2, 0.13],
        gain: [1.12, 1.12, 1.11],
        kontras: 0.3,
        angkat: [0.034, 0.036, 0.038],
        jenuh: 1.02,
        teduh: [-0.003, 0.0, 0.006],
        terang: [0.008, 0.004, -0.005],
        berkas: 0.08,
        silau: 0.13,
        warna: [1, 0.985, 0.945],
        asap: [
          [0.74, 0.79, 0.85],
          [0.97, 0.97, 0.96],
        ],
        kabut: 0.2,
      },
      sore: {
        ukur: [0.43, 0.05, 0.2, 0.14],
        gain: [1.09, 1.09, 1.09],
        kontras: 0.29,
        angkat: [0.036, 0.036, 0.04],
        jenuh: 1.0,
        teduh: [-0.002, 0.0, 0.008],
        terang: [0.012, 0.004, -0.008],
        berkas: 0.22,
        silau: 0.15,
        warna: [1, 0.87, 0.68],
        asap: [
          [0.64, 0.62, 0.63],
          [0.98, 0.9, 0.8],
        ],
        kabut: 0.28,
      },
      asli: {
        ukur: [0.53, 0.2, 0.2, 0.15],
        berkas: 0,
        silau: 0.13,
        warna: [1, 0.985, 0.945],
        asap: [
          [0.76, 0.8, 0.84],
          [0.93, 0.94, 0.95],
        ],
        kabut: 0.22,
      },
    },
    G = GAYA[NAMA] || GAYA.siang,
    v3 = a => `vec3(${a.map(v => v.toFixed(4)).join(',')})`;

  // ---------- lensa ----------
  const VS = `attribute vec2 position;varying vec2 vU;void main(){vU=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
  const VL = `attribute vec2 position;uniform highp sampler2D ukurT;uniform float pakai;uniform sampler2D sorotT;uniform vec4 silau,silauP;varying vec2 vU;varying vec3 vE;
void main(){vec4 e=texelFetch(ukurT,ivec2(0),0);float v=(e.r*256.+e.g)*255./65535.-.5;vE=vec3(min(v+3.*max(v-.2,0.),.95)*pakai,smoothstep(.01,.12,e.b),0.);
#ifdef PENUH
if(silau.w>0.){vec2 m=silauP.xy*.5+.5,k=clamp(m,.004,.996);float t=0.;for(int i=0;i<5;i++)t+=smoothstep(.70,.90,textureLod(sorotT,k+vec2(float(i-2)*.006,float((i*3)%5-2)*.009),0.).a);vE.z=t*.2*(1.-smoothstep(0.,.25,length(m-k)));}
#endif
vU=position*.5+.5;gl_Position=vec4(position,0.,1.);}`;
  const TERANG = `const vec3 LM=vec3(.2126,.7152,.0722);\n`;
  // 1/4: empat ambil di sela piksel = rata-rata 4x4 piksel penuh, jadi titik terang kecil tidak berkedip. rgb = bagian sorot, a = terang
  const F4 = `precision highp float;varying vec2 vU;uniform sampler2D asal;uniform vec2 px;${TERANG}
vec4 s(vec2 o){vec3 c=texture2D(asal,vU+o*px).rgb;return vec4(c*smoothstep(.88,1.,max(c.r,max(c.g,c.b))),dot(c,LM));}
void main(){gl_FragColor=(s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.25;}`;
  const FT = `precision highp float;varying vec2 vU;uniform sampler2D asal;uniform vec2 px;
void main(){gl_FragColor=texture2D(asal,vU)*.5+(texture2D(asal,vU-px)+texture2D(asal,vU+px)+texture2D(asal,vU+vec2(px.x,-px.y))+texture2D(asal,vU+vec2(-px.x,px.y)))*.125;}`;
  const FN = `precision highp float;varying vec2 vU;uniform sampler2D asal,dekat;uniform vec2 px;
void main(){vec4 c=texture2D(asal,vU+vec2(-2.,0.)*px)+texture2D(asal,vU+vec2(2.,0.)*px)+texture2D(asal,vU+vec2(0.,2.)*px)+texture2D(asal,vU+vec2(0.,-2.)*px)+2.*(texture2D(asal,vU-px)+texture2D(asal,vU+px)+texture2D(asal,vU+vec2(px.x,-px.y))+texture2D(asal,vU+vec2(-px.x,px.y)));
gl_FragColor=c/12.*.6+texture2D(dekat,vU)*.4;}`;
  // pencahayaan otomatis, 1x1 piksel, nilai lama dibaca dari bingkai sebelumnya (tidak pernah dibaca CPU). rg = 16 bit nilai -.5..+.5, ba = 16 bit banyaknya sorot
  const FE = `precision highp float;varying vec2 vU;uniform sampler2D asal;uniform highp sampler2D lama;uniform vec4 laju,batas;uniform float surya;
void main(){float w=0.,m=0.,b=0.,a=0.;for(int j=0;j<8;j++)for(int i=0;i<14;i++){vec2 u=(vec2(float(i),float(j))+.5)/vec2(14.,8.),q=u-vec2(.5,.38);vec4 c=texture2D(asal,u);float t=smoothstep(.70,.85,c.a),k=(1.-1.3*dot(q,q))*(1.-.5*t);m+=c.a*k;b+=c.g*k;a+=t*k;w+=k;}w=max(w,.5);m/=w;b/=w;
// selisih dari sasaran, tenang di dekat nol, ujungnya melengkung ke batas. Gambar yang hampir seluruhnya gelap (di bawah tajuk rapat, rata-rata di bawah .22) boleh diangkat lebih banyak, seperti kamera asli. Matahari di layar menambah terang yang terukur, hanya kalau langit terang memang terlihat
float d=batas.x-m-min(a/w,.4)*.2*surya,t=1.8*d*abs(d)/(abs(d)+batas.y),B=t>0.?mix(batas.z,.5,smoothstep(.22,.12,m)):batas.w;t=B*(1.-2./(exp(2.*t/B)+1.));
vec4 e=texelFetch(lama,ivec2(0),0);float v=(e.r*255.*256.+e.g*255.)/65535.-.5;
v=laju.z>.5?t:v+(t-v)*(t<v?laju.x:laju.y);float z=(e.b*255.*256.+e.a*255.)/65535.;b=laju.z>.5?b:z+(b-z)*laju.w;
vec2 n=floor(clamp(vec2(v+.5,b),0.,1.)*65535.+.5),h=floor(n/256.);gl_FragColor=vec4(h.x,n.x-h.x*256.,h.y,n.y-h.y*256.)/255.;}`;
  // berkas cahaya, 1/8 layar: 12 ambil sepanjang garis ke matahari. Yang terang hanya langit di dekat matahari, jadi pohon dan jembatan memotongnya sendiri. Hanya digambar saat matahari dekat layar
  const FB8 = `precision highp float;varying vec2 vU;uniform sampler2D asal;uniform vec2 px;uniform vec3 pusat;
void main(){vec2 d=(pusat.xy-vU)*.075,u=vU+d*fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);float s=0.,w=1.;for(int i=0;i<12;i++){vec2 g=(u-pusat.xy)*vec2(pusat.z,1.);s+=w*smoothstep(.72,.93,texture2D(asal,u).a)*exp(-dot(g,g)*5.);w*=.94;u+=d;}gl_FragColor=vec4(s*.115);}`;
  // bahu sorotan: awan dan tembok putih diturunkan paling banyak 3% supaya lekuknya tidak rata. Dikalikan sama ke tiga warna dan menurut warna terkecil, jadi rona tidak bergeser dan langit biru tidak ikut redup
  const BAHU = `{float p=min(min(c.r,min(c.g,c.b)),1.),p2=p*p;c*=1.-bahu*p2*p2*p*(1.-p);}`;
  const AKHIR = G.gain
    ? `// gain per warna lewat bahu lembut, kontras lembut di tengah, ujung gelap diangkat, warna yang sudah jenuh ditahan, lalu rona teduh dan terang
vec3 warnaAkhir(vec3 c){c=1.-pow(1.-min(c,.997),${v3(G.gain)});c+=${G.kontras.toFixed(3)}*c*(1.-c)*(c*2.-1.);vec3 p=1.-c;p*=p;c+=${v3(G.angkat)}*p*p;float l=dot(c,LM),j=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)),g=1.-l;return max(mix(vec3(l),c,${G.jenuh.toFixed(3)}-.42*j)+${v3(G.teduh)}*(g*g*l*6.)+${v3(G.terang)}*(l*l*g*6.),0.);}`
    : `vec3 warnaAkhir(vec3 c){c+=.30*c*(1.-c)*(c*2.-1.);float l=dot(c,LM),j=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));return max(mix(vec3(l),c,.92-.34*j+.42*smoothstep(.05,.20,c.g-c.b)*smoothstep(-.02,.04,c.g-c.r)+.40*smoothstep(.10,.24,c.b-c.r))+vec3(.014,.002,-.018)*(l*(1.-l)*4.)*(1.-l*.6),0.);}`;
  // layar penuh. Lunak lensa (3x3) lalu penajaman lebar 1,5 piksel, setelannya dicocokkan ke pita halus frame asli. Butiran: acak bilangan bulat per piksel per bingkai, tidak ada petak yang berulang
  const FL = `precision highp float;precision highp int;varying vec2 vU;varying vec3 vE;uniform sampler2D asal,sorotT,kotorT,berkasT;uniform vec4 layar,tajam,nada,silau,silauP;uniform vec2 gerak;uniform float bibit,berkas,bahu;
#ifdef SELA
uniform sampler2D selaT;uniform highp sampler2D dalamT;uniform vec4 selaK;uniform vec2 kam;float bukaJ(vec2 e){float v=(e.x*256.+e.y)*255./65535.;return v*v*400.;}
#endif
${TERANG}
#define T(x,y) texture2D(asal,u+vec2(x,y)*layar.zw).rgb
// warna akhir: kontras lembut di tengah (gelap lebih dalam, terang lebih terang, ujungnya tetap), warna sedikit lebih penuh kecuali yang sudah jenuh, nada tengah hangat. Angkanya dicocokkan ke sebaran terang dan warna dua frame asli
${AKHIR}
uint aduk(uint v){v=v*747796405u+2891336453u;v=((v>>((v>>28u)+4u))^v)*277803737u;return (v>>22u)^v;}
void main(){vec2 u=vU,q=vU*2.-1.;float r2=dot(q*vec2(1.,layar.y/layar.x),q*vec2(1.,layar.y/layar.x));
if(gerak.x>0.)u.x+=gerak.x*sin(vU.y*31.+gerak.y)*layar.z;
vec3 c=T(0.,0.);
#ifdef TIPIS
c=warnaAkhir(c);${BAHU}gl_FragColor=vec4(c,1.);return;
#endif
#ifdef RINGAN
vec3 f=(T(-1.5,-1.5)+T(1.5,-1.5)+T(-1.5,1.5)+T(1.5,1.5))*.25;c+=clamp(dot(c-f,LM)*tajam.y*.55,-tajam.w,tajam.z);
#else
vec3 a=c,n=(T(-.5,-.5)+T(.5,-.5)+T(-.5,.5)+T(.5,.5))*.25,f=(T(-1.5,-1.5)+T(1.5,-1.5)+T(-1.5,1.5)+T(1.5,1.5))*.25;c=mix(c,n,tajam.x)+clamp(dot(n-f,LM)*tajam.y,-tajam.w,tajam.z);
if(silauP.w>0.){vec2 k=q*r2*silauP.w;c.r+=T(k.x,k.y).r-a.r;c.b+=T(-k.x,-k.y).b-a.b;}
c=clamp(c,0.,1.);
#ifdef SELA
float jl=kam.x*kam.y/(kam.y-texelFetch(dalamT,ivec2(gl_FragCoord.xy),0).r*(kam.y-kam.x));vec2 sl=vec2(1.);
if(jl<200.){ivec2 mx=textureSize(selaT,0)-1;vec2 q2=gl_FragCoord.xy*.5-.25,q0=floor(q2),f2=q2-q0;ivec2 i0=ivec2(q0);float W=1e-4;sl=vec2(1e-4);
for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec4 t=texelFetch(selaT,clamp(i0+ivec2(x,y),ivec2(0),mx),0);float w=((x==0?1.-f2.x:f2.x)*(y==0?1.-f2.y:f2.y)+.02)*exp(-abs(bukaJ(t.ba)-jl)/(.02*jl+.03));sl+=t.rg*w;W+=w;}sl/=W;}
if(selaK.z>.5){gl_FragColor=vec4(vec3(sl.x*(.5+.5*sl.y)),1.);return;}
{float l=dot(c,LM);c*=mix(1.,sl.x,selaK.x*(1.-.55*smoothstep(.5,.9,l)))*mix(1.,sl.y,selaK.y*smoothstep(.10,.34,l));}
#endif
c+=vE.x*c*(1.-c);vec3 s=texture2D(sorotT,vU).rgb*nada.x;
if(silau.w>0.){vec2 g=(q-silauP.xy)*vec2(1.,layar.y/layar.x);float d=dot(g,g),w=silau.w*vE.y*exp(-d*.55),t=smoothstep(.55,.85,dot(c,LM));s+=silau.rgb*w*(1.-.7*t)+mix(silau.rgb,vec3(1.),.6)*vE.z*t*(exp(-d*700.)*1.2+exp(-d*45.)*.30);
if(berkas>0.)s+=silau.rgb*texture2D(berkasT,vU).r*berkas*(1.-.75*t);if(silauP.z>0.)s+=silau.rgb*texture2D(kotorT,vU).r*silauP.z*vE.y*(.25+w*4.);}
c+=s*(1.-c);
#endif
c=warnaAkhir(clamp(c,0.,1.));${BAHU}vec3 h=max(1.-c*6.25,0.);c+=nada.y*h*h;c*=1.-nada.z*r2;
uvec2 g=uvec2(gl_FragCoord.xy);uint z=aduk(g.x+aduk(g.y+aduk(uint(bibit))));float b=float(z&65535u)/65535.+float(z>>16u)/65535.-1.;c+=b*nada.w*(1.-.6*dot(c,LM));
gl_FragColor=vec4(c,1.);}`;

  // Teduh di sela benda (Ultra), 1/2 layar. Dari tiap titik dicari seberapa tinggi permukaan sekitarnya menutup langit: dua irisan, dua arah, tiga langkah (12 ambil + 5 untuk arah permukaan). Yang tipis (helai rumput, pegangan) ditahan: kalau contoh berikutnya lebih rendah, tingginya turun lagi. Benda yang terpisah lebih jauh dari jari-jarinya tidak dihitung, jadi pohon tidak memberi lingkar gelap ke latar.
  // g = bayangan sentuh: empat langkah pendek ke arah matahari, hanya di bawah 30 m; yang lebih lebar sudah dari petak bayangan dekat (cahaya.js). ba = akar jauh 16 bit, dipakai penghalus
  const DALAM = `precision highp float;precision highp int;varying vec2 vU;float buka(vec2 e){float v=(e.x*256.+e.y)*255./65535.;return v*v*400.;}vec2 kemas(float j){float n=floor(sqrt(clamp(j/400.,0.,1.))*65535.+.5),h=floor(n/256.);return vec2(h,n-h*256.)/255.;}\n`;
  const FS =
    DALAM +
    `uniform highp sampler2D dalamT;uniform vec4 layar;uniform vec2 kam,tang;uniform vec3 surya;
float J(vec2 u){return kam.x*kam.y/(kam.y-textureLod(dalamT,u,0.).r*(kam.y-kam.x));}vec3 P(vec2 u){float j=J(u);return vec3((u*2.-1.)*tang*j,-j);}
float acak(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){vec2 v=(floor(gl_FragCoord.xy)*2.+.5)*layar.zw;float j=J(v);if(j>200.){gl_FragColor=vec4(1.,1.,kemas(j));return;}
vec2 x=vec2(layar.z,0.),y=vec2(0.,layar.w);vec3 p=vec3((v*2.-1.)*tang*j,-j),a=P(v+x)-p,a2=p-P(v-x),b=P(v+y)-p,b2=p-P(v-y),n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));
float g=acak(gl_FragCoord.xy),g2=acak(gl_FragCoord.yx+17.),s=0.,R=min(.35+j*.03,2.5),Rp=min(R/(j*tang.y*2.),.15);
for(int i=0;i<2;i++){float q=(float(i)+g)*1.5707963;vec2 e=vec2(cos(q)*tang.y/tang.x,sin(q))*Rp;for(int k=0;k<2;k++){float h=0.;
for(int l=0;l<3;l++){float t=(float(l)+g2)*.3333;t=t*t+.02;vec2 u=v+e*t;vec3 d=P(u)-p;float w=length(d);float k1=(dot(d,n)/max(w,1e-4)-.10-.0015*j)*(1.-smoothstep(.35,1.,w/R));h=k1>h?k1:mix(h,max(k1,0.),.25);}s+=h;e=-e;}}
float o=1.-clamp((s*.25-.035)*2.,0.,.75),c=1.;
if(j<30.&&dot(n,surya)>.08){float L=.05+j*.012;for(int l=0;l<4;l++){vec3 q=p+n*(.0012*j+.004)+surya*L*(float(l)+.3+g*.7)*.25;vec2 u=q.xy/(-q.z*tang)*.5+.5;float d=-q.z-J(u);if(d>.0015*j+.004&&d<L*.6){c=float(l)*.2;break;}}c=mix(c,1.,smoothstep(15.,30.,j));}
gl_FragColor=vec4(mix(o,1.,smoothstep(70.,200.,j)),c,kemas(j));}`;
  // penghalus menurut kedalaman, tujuh ambil per arah. Kemiringan bidang ikut dihitung supaya tanah landai tidak dianggap tepi
  const FH =
    DALAM +
    `uniform sampler2D asal;uniform vec2 px;
void main(){vec4 c=texture2D(asal,vU);float j=buka(c.ba);if(j>200.){gl_FragColor=c;return;}float p=buka(texture2D(asal,vU+px).ba)-j,m=j-buka(texture2D(asal,vU-px).ba),g=abs(p)<abs(m)?p:m;vec3 s=vec3(c.rg,1.);
for(int i=-3;i<=3;i++){if(i==0)continue;vec4 q=texture2D(asal,vU+px*float(i));float w=exp(-abs(buka(q.ba)-j-g*float(i))/(.012*j+.02)-float(i*i)*.07);s+=vec3(q.rg,1.)*w;}gl_FragColor=vec4(s.rg/s.z,c.ba);}`;

  // Hitungan murni di benang lain (Worker dari Blob), dimulai saat berkas ini dimuat. pakai = fungsi dan angka yang dipakai isi(). Hasilnya diminta lewat ambil(f): langsung kalau sudah ada, kalau belum f dipanggil nanti.
  // Worker ditolak, galat, atau diam 20 detik: dihitung di sini dengan fungsi yang sama, jadi isinya selalu sama
  const latar = (pakai, isi) => {
    let h = null,
      w = null,
      u = '',
      jam = 0;
    const antre = [],
      tutup = () => {
        clearTimeout(jam);
        if (w) w.terminate();
        w = null;
        if (u) URL.revokeObjectURL(u);
        u = '';
      },
      beres = d => {
        if (h) return;
        h = d;
        tutup();
        for (const f of antre.splice(0)) f(h);
      },
      gagal = () => {
        tutup();
        if (antre.length) beres(isi());
      };
    try {
      u = URL.createObjectURL(
        new Blob(
          [
            ...Object.entries(pakai).map(
              ([n, v]) => `const ${n}=${typeof v === 'function' ? v : JSON.stringify(v)};\n`,
            ),
            `const h=(${isi})();postMessage(h,Object.values(h).filter(ArrayBuffer.isView).map(v=>v.buffer));`,
          ],
          { type: 'text/javascript' },
        ),
      );
      w = new Worker(u);
      w.onmessage = e => beres(e.data);
      w.onerror = e => {
        e.preventDefault();
        gagal();
      };
      w.onmessageerror = gagal;
      jam = setTimeout(gagal, 7000);
    } catch {
      tutup();
    }
    const ambil = f => {
      if (h) f(h);
      else if (w) antre.push(f);
      else (beres(isi()), f(h));
    };
    ambil.kini = () => h;
    return ambil;
  };
  const kanvas = (w, h) => {
    if (typeof document === 'undefined') return new OffscreenCanvas(w, h);
    const k = document.createElement('canvas');
    k.width = w;
    k.height = h;
    return k;
  };
  // kotoran lensa: bintik dan usapan kabur, dibuat dari kode. Hanya tampak saat menghadap matahari
  function isiKotor() {
    const n = 256,
      m = 144,
      g = kanvas(n, m).getContext('2d', { willReadFrequently: true });
    let a = 7;
    const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
    g.fillStyle = '#000';
    g.fillRect(0, 0, n, m);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 46; i++) {
      const x = r() * n,
        y = r() * m,
        R = 1.5 + r() ** 3 * 13,
        v = 0.05 + r() * 0.16,
        q = g.createRadialGradient(x, y, 0, x, y, R);
      q.addColorStop(0, `rgba(255,255,255,${v})`);
      q.addColorStop(0.7, `rgba(255,255,255,${v * 0.7})`);
      q.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = q;
      g.beginPath();
      g.arc(x, y, R, 0, 7);
      g.fill();
    }
    g.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const x = r() * n,
        y = r() * m,
        s = r() * 6.3,
        l = 14 + r() * 40;
      g.strokeStyle = `rgba(255,255,255,${0.02 + r() * 0.035})`;
      g.lineWidth = 3 + r() * 7;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(
        x + Math.cos(s) * l,
        y + Math.sin(s) * l,
        x + Math.cos(s + 0.5) * l * 1.8,
        y + Math.sin(s + 0.5) * l * 1.8,
      );
      g.stroke();
    }
    return { d: new Uint8Array(g.getImageData(0, 0, n, m).data.buffer) };
  }
  const gambarKotor = latar({ kanvas, isiKotor }, () => isiKotor());

  function pasang(scene, kamera, o = {}) {
    const eng = scene.getEngine(),
      gl = eng._gl,
      Cn = B.Constants,
      S = {
        mutu: 1,
        sorot: 0.16,
        silau: 1,
        butir: 1,
        tajam: 1,
        otomatis: 1,
        kurva: 1,
        sela: 1,
        sentuh: 1,
        ...o,
      },
      f = new B.Vector3(),
      arah = new B.Vector3(0, 1, 0),
      layar = new B.Vector3(),
      lalu = new B.Vector3(1e9, 0, 0),
      laluF = new B.Vector3(),
      titik = new B.Vector3();
    if (S.sunDir) arah.copyFromFloats(...S.sunDir).normalize();
    const adaMatahari = () => arah.y < 0.9999;
    let W = 0,
      H = 0,
      tx = null,
      ew = null,
      er = null,
      kotor = null,
      ganti = 0,
      pertama = true,
      lepas = false,
      muat = 0,
      tunda = 0,
      no = 1,
      fpvK = 0,
      getarK = 0,
      cepatK = 0,
      waktu = 0,
      silauK = 0,
      sx = 0,
      sy = 0,
      berkasK = 0,
      rusak = '',
      es = null,
      dalam = null,
      dalamGagal = '',
      selaK = 0;
    const surya = new B.Vector3();
    const buat = (n, fs, u, s, vs = VS, defines = '') =>
      new B.EffectWrapper({
        engine: eng,
        name: 'lensa-' + n,
        vertexShader: vs,
        fragmentShader: defines + fs,
        uniformNames: u,
        samplerNames: s,
      });
    function alat() {
      er = new B.EffectRenderer(eng, { positions: [-1, -1, 3, -1, -1, 3], indices: [0, 1, 2] });
      er.draw = () => eng.drawElementsType(Cn.MATERIAL_TriangleFillMode, 0, 3); // satu segitiga besar: tidak ada garis miring di tengah layar
      ew = {
        k4: buat('4', F4, ['px'], ['asal']),
        k8: buat('8', FT, ['px'], ['asal']),
        naik: buat('naik', FN, ['px'], ['asal', 'dekat']),
        ukur: buat('ukur', FE, ['laju', 'batas', 'surya'], ['asal', 'lama']),
        berkas: buat('berkas', FB8, ['px', 'pusat'], ['asal']),
      };
      const u = ['layar', 'tajam', 'nada', 'silau', 'silauP', 'gerak', 'bibit', 'pakai', 'berkas', 'bahu'],
        s = ['asal', 'sorotT', 'kotorT', 'ukurT', 'berkasT'];
      ew.penuh = buat('penuh', FL, u, s, '#define PENUH\n' + VL);
      ew.tipis = buat('tipis', FL, u, s, VL, '#define TIPIS\n#define RINGAN\n');
      ew.ringan = buat('ringan', FL, u, s, VL, '#define RINGAN\n');
      let sumber = null,
        dx = 0,
        dy = 0;
      const px = (w, t) =>
        w.onApplyObservable.add(() => {
          const e = w.effect;
          e._bindTexture('asal', sumber.texture);
          e.setFloat2('px', 1 / sumber.width, 1 / sumber.height);
          if (t) t(e);
        });
      px(ew.k4);
      px(ew.k8);
      px(ew.berkas, e => e.setFloat3('pusat', sx * 0.5 + 0.5, sy * 0.5 + 0.5, W / H));
      px(ew.naik, e => e._bindTexture('dekat', tx.k8.texture));
      ew.ukur.onApplyObservable.add(() => {
        const e = ew.ukur.effect,
          d = Math.min(tunda, 0.25);
        e._bindTexture('asal', tx.k16.texture);
        e._bindTexture('lama', tx.e[1 - ganti].texture);
        e.setFloat4(
          'laju',
          1 - Math.exp(-d / 0.6),
          1 - Math.exp(-d / 0.9),
          pertama ? 1 : 0,
          1 - Math.exp(-d / 0.7),
        );
        e.setFloat4('batas', ...G.ukur);
        e.setFloat('surya', silauK);
      });
      const terap = w =>
        w.onApplyObservable.add(() => {
          const e = w.effect,
            k = 1 + 0.7 * fpvK,
            m = halus(0, 0.6, muat),
            kecil = Math.min(1, H / 1080);
          e._bindTexture('asal', tx.asal.texture);
          e._bindTexture('ukurT', tx.e[ganti].texture);
          if (w === ew.penuh || (es && w === es.penuh)) {
            e._bindTexture('sorotT', tx.n8.texture);
            e._bindTexture('kotorT', kotor);
            e._bindTexture('berkasT', tx.b8.texture);
            e.setFloat('berkas', berkasK);
          }
          e.setFloat4('layar', W, H, 1 / W, 1 / H);
          e.setFloat4(
            'tajam',
            (0.33 + 0.05 * fpvK + 0.06 * cepatK * fpvK) * kecil,
            (0.2 + 0.08 * fpvK) * S.tajam,
            0.05,
            0.07,
          );
          e.setFloat4(
            'nada',
            S.sorot * (1 + 0.25 * fpvK),
            0.012,
            0.02 * (1 + 1.1 * fpvK),
            (0.7 / 255) * k * S.butir,
          );
          e.setFloat2('gerak', getarK * fpvK * 0.8, waktu * 47);
          e.setFloat('bibit', no);
          e.setFloat('pakai', S.otomatis * m);
          e.setFloat('bahu', G.gain ? 0.5 * S.kurva : 0);
          if (es && w === es.penuh) {
            e._bindTexture('selaT', tx.s[0].texture);
            e._bindTexture('dalamT', dalam.t);
            e.setFloat2('kam', kamera.minZ, kamera.maxZ);
            e.setFloat4(
              'selaK',
              0.75 * jepit(S.sela, 0, 1) * selaK,
              0.38 * jepit(S.sentuh, 0, 1) * selaK,
              S.sela < 0 ? 1 : 0,
              0,
            );
          }
          e.setFloat4('silau', ...G.warna, silauK * G.silau * S.silau * m);
          e.setFloat4('silauP', sx, sy, halus(0.45, 0.9, silauK) * 0.035 * S.silau * m, fpvK * 0.55);
        });
      terap(ew.penuh);
      terap(ew.ringan);
      terap(ew.tipis);
      alat.sumber = t => {
        sumber = t;
      };
      alat.sela = () => {
        // hanya dibuat saat Ultra pertama kali dipakai, jadi pemuatan tingkat lain tidak bertambah
        es = {
          sela: buat('sela', FS, ['layar', 'kam', 'tang', 'surya'], ['dalamT']),
          halus: buat('halus', FH, ['px'], ['asal']),
          penuh: buat(
            'sela-penuh',
            FL,
            [...u, 'selaK', 'kam'],
            [...s, 'selaT', 'dalamT'],
            '#define PENUH\n' + VL,
            '#define SELA\n',
          ),
        };
        terap(es.penuh);
        es.sela.onApplyObservable.add(() => {
          const e = es.sela.effect,
            t = Math.tan(kamera.fov / 2);
          e._bindTexture('dalamT', dalam.t);
          e.setFloat4('layar', W, H, 1 / W, 1 / H);
          e.setFloat2('kam', kamera.minZ, kamera.maxZ);
          e.setFloat2('tang', t * eng.getAspectRatio(kamera), t);
          B.Vector3.TransformNormalToRef(arah, kamera.getViewMatrix(), surya);
          e.setFloat3('surya', surya.x, surya.y, scene.useRightHandedSystem ? surya.z : -surya.z);
        });
        es.halus.onApplyObservable.add(() => {
          const e = es.halus.effect,
            d = sumber === tx.s[0];
          e._bindTexture('asal', sumber.texture);
          e.setFloat2('px', d ? 1 / sumber.width : 0, d ? 0 : 1 / sumber.height);
        });
      };
    }
    // Kedalaman kanvas disalin ke tekstur lewat blitFramebuffer (MSAA diuraikan kartu grafis). Susunan bitnya harus sama dengan milik kanvas dan tidak bisa ditanya, jadi dicoba sekali per ukuran; tidak ada yang cocok = teduh sela tidak dipakai
    const SUSUNAN = [
      [gl.DEPTH24_STENCIL8, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, gl.DEPTH_STENCIL_ATTACHMENT],
      [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.DEPTH_ATTACHMENT],
      [
        gl.DEPTH32F_STENCIL8,
        gl.DEPTH_STENCIL,
        gl.FLOAT_32_UNSIGNED_INT_24_8_REV,
        gl.DEPTH_STENCIL_ATTACHMENT,
      ],
      [gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT, gl.DEPTH_ATTACHMENT],
      [gl.DEPTH_COMPONENT16, gl.DEPTH_COMPONENT, gl.UNSIGNED_SHORT, gl.DEPTH_ATTACHMENT],
    ];
    const salinDalam = () => {
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dalam.fb);
        gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      },
      buangDalam = () => {
        if (!dalam) return;
        gl.deleteFramebuffer(dalam.fb);
        dalam.t.dispose();
        dalam = null;
      };
    function buatDalam() {
      buangDalam();
      for (let i = 0; i < 8 && gl.getError(); i++);
      for (const i of buatDalam.cocok == null ? SUSUNAN.keys() : [buatDalam.cocok]) {
        const [f, a, b, c] = SUSUNAN[i],
          x = gl.createTexture(),
          t = eng.wrapWebGLTexture(x, false, Cn.TEXTURE_NEAREST_SAMPLINGMODE, W, H),
          fb = gl.createFramebuffer();
        eng._bindTextureDirectly(gl.TEXTURE_2D, t, true);
        gl.texStorage2D(gl.TEXTURE_2D, 1, f, W, H);
        for (const [k, v] of [
          [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
          [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
        eng._bindTextureDirectly(gl.TEXTURE_2D, null);
        dalam = { t, fb };
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, c, gl.TEXTURE_2D, x, 0);
        salinDalam();
        if (!gl.getError()) {
          buatDalam.cocok = i;
          dalamGagal = '';
          return true;
        }
        buangDalam();
      }
      dalamGagal = 'kedalaman kanvas tidak bisa disalin';
      return false;
    }
    const buangTekstur = () => {
      if (!tx) return;
      for (const t of [tx.asal, tx.k4, tx.k8, tx.k16, tx.n8, tx.b8, ...tx.e, ...(tx.s || [])]) t.dispose();
      tx = null;
      buangDalam();
    };
    function ukuran(w, h) {
      buangTekstur();
      W = w;
      H = h;
      const alfa = gl.getContextAttributes().alpha !== false,
        t = (n, w, h, s = Cn.TEXTURE_BILINEAR_SAMPLINGMODE, f = Cn.TEXTUREFORMAT_RGBA) =>
          eng.createRenderTargetTexture(
            { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) },
            {
              generateDepthBuffer: false,
              generateStencilBuffer: false,
              generateMipMaps: false,
              samplingMode: s,
              format: f,
              type: Cn.TEXTURETYPE_UNSIGNED_BYTE,
              label: 'lensa-' + n,
            },
          );
      tx = {
        asal: t('asal', w, h, undefined, alfa ? undefined : Cn.TEXTUREFORMAT_RGB),
        k4: t('4', w / 4, h / 4),
        k8: t('8', w / 8, h / 8),
        k16: t('16', w / 16, h / 16),
        n8: t('n8', w / 8, h / 8),
        b8: t('b8', w / 8, h / 8),
        e: [0, 1].map(i => t('e' + i, 1, 1, Cn.TEXTURE_NEAREST_SAMPLINGMODE)),
      };
      pertama = true;
      tx.buatSela = () => {
        tx.s = [0, 1].map(i =>
          t('s' + i, Math.ceil(w / 2), Math.ceil(h / 2), Cn.TEXTURE_NEAREST_SAMPLINGMODE),
        );
      };
    }
    const buatKotor = () =>
      gambarKotor(h => {
        if (ew && !lepas && !kotor)
          kotor = eng.createRawTexture(
            h.d,
            256,
            144,
            Cn.TEXTUREFORMAT_RGBA,
            false,
            false,
            Cn.TEXTURE_BILINEAR_SAMPLINGMODE,
          );
      });
    const siap = () => {
        if (!kotor) return false;
        for (const k in ew) if (!ew[k].effect.isReady()) return false;
        return true;
      },
      lintas = (w, s, t) => {
        alat.sumber(s);
        er.render(w, t);
      };
    // true = teduh sela bingkai ini siap di tx.s[0]. Dipanggil sebelum apa pun digambar ke kanvas
    function sela() {
      if (S.mutu < 1.5 || dalamGagal || (!S.sela && !S.sentuh) || !gl.blitFramebuffer) {
        selaK = 0;
        return false;
      }
      if (!es) alat.sela();
      for (const k in es) if (!es[k].effect.isReady()) return false;
      if (!dalam) {
        if (!buatDalam()) return false;
      } else salinDalam();
      if (!tx.s) tx.buatSela();
      er.render(es.sela, tx.s[0]);
      lintas(es.halus, tx.s[0], tx.s[1]);
      lintas(es.halus, tx.s[1], tx.s[0]);
      return true;
    }
    function gambar(cam) {
      if (
        cam !== kamera ||
        cam.outputRenderTarget ||
        S.mutu < 0 ||
        lepas ||
        eng._currentRenderTarget ||
        gl.isContextLost()
      )
        return;
      if (!ew) {
        alat();
        buatKotor();
      }
      if (!siap()) return;
      const w = eng.getRenderWidth(),
        h = eng.getRenderHeight();
      if (w < 2 || h < 2) return;
      if (!tx || w !== W || h !== H) ukuran(w, h);
      eng._bindTextureDirectly(gl.TEXTURE_2D, tx.asal.texture, true);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, w, h);
      eng._bindTextureDirectly(gl.TEXTURE_2D, null);
      eng.setAlphaMode(Cn.ALPHA_DISABLE);
      eng.setColorWrite(true);
      const penuh = S.mutu >= 0.5,
        teduh = penuh && sela();
      if (penuh) {
        lintas(ew.k4, tx.asal, tx.k4);
        lintas(ew.k8, tx.k4, tx.k8);
        lintas(ew.k8, tx.k8, tx.k16);
        lintas(ew.naik, tx.k16, tx.n8);
        ganti = 1 - ganti;
        lintas(ew.ukur, tx.k16, tx.e[ganti]);
        pertama = false;
        tunda = 0;
        berkasK = G.berkas * S.silau * silauK * (1 - halus(1.1, 1.8, Math.max(Math.abs(sx), Math.abs(sy))));
        if (berkasK > 0.004) lintas(ew.berkas, tx.k8, tx.b8);
        else berkasK = 0;
      } else {
        muat = 0;
        pertama = true;
      }
      er.render(teduh ? es.penuh : penuh ? ew.penuh : S.mutu > 0.01 ? ew.ringan : ew.tipis);
      scene.resetCachedMaterial();
    }
    const pantau = scene.onAfterCameraRenderObservable.add(c => {
      if (rusak) return;
      try {
        gambar(c);
      } catch (e) {
        rusak = String((e && e.message) || e);
        console.warn('[lensa] dimatikan:', rusak);
      }
    }); // galat apa pun: gambar asli di kanvas tetap tampil
    function bersih() {
      buangTekstur();
      if (ew) for (const k in ew) ew[k].dispose();
      if (es) for (const k in es) es[k].dispose();
      es = null;
      dalamGagal = '';
      if (er) er.dispose();
      if (kotor) kotor.dispose();
      ew = er = kotor = null;
    }
    const putus = eng.onContextLostObservable.add(() => bersih()),
      pulih = eng.onContextRestoredObservable.add(() => {
        rusak = '';
        muat = 0.6;
        pertama = true;
      }); // konteks hilang: semua dibuat lagi di bingkai berikutnya
    const L = {
      perbarui(dt, k) {
        dt = jepit(+dt || 0, 0, 0.25);
        waktu = (waktu + dt) % 1000;
        tunda += dt;
        no = (no % 65521) + 1;
        muat = Math.min(1, muat + dt);
        if (tx && tx.s) selaK = Math.min(1, selaK + dt);
        const a = 1 - Math.exp(-dt * 5);
        fpvK += ((k && k.fpv ? 1 : 0) - fpvK) * a;
        if (dt === 0) fpvK = k && k.fpv ? 1 : 0;
        getarK += (jepit((k && k.getar) || 0, 0, 1) - getarK) * a;
        cepatK += (jepit(((k && k.kecepatan) || 0) / 15, 0, 1) - cepatK) * a;
        const p = kamera.globalPosition;
        f.copyFromFloats(0, 0, scene.useRightHandedSystem ? -1 : 1);
        B.Vector3.TransformNormalToRef(f, kamera.getWorldMatrix(), f);
        f.normalize();
        if (B.Vector3.DistanceSquared(p, lalu) > 900 || B.Vector3.Dot(f, laluF) < 0.3) {
          pertama = true;
          muat = 1;
        }
        lalu.copyFrom(p);
        laluF.copyFrom(f); // kamera berpindah tempat: pencahayaan langsung pas
        const s = adaMatahari() ? B.Vector3.Dot(f, arah) : 0;
        silauK = halus(0.28, 0.97, s);
        if (silauK > 0) {
          const t = Math.tan(kamera.fov / 2),
            v = kamera.getViewMatrix();
          B.Vector3.TransformNormalToRef(arah, v, titik);
          const z = Math.max(0.08, Math.abs(titik.z));
          sx = jepit(titik.x / z / t / eng.getAspectRatio(kamera), -3, 3);
          sy = jepit(titik.y / z / t, -3, 3);
        }
      },
      // tombol uji: otomatis, kurva, sela, sentuh = 0 mati, 1 nyala. sela -1 = tampilkan teduhnya saja
      atur(o) {
        Object.assign(S, o);
        if (o.sunDir) arah.copyFromFloats(...o.sunDir).normalize();
        if (o.mutu !== undefined) L.mutu(o.mutu);
      },
      mutu(m) {
        if (m === undefined) return S.mutu;
        S.mutu = jepit(+m || 0, -1, 2);
        if (S.mutu < 0) buangTekstur();
        return S.mutu;
      }, // di bawah 0 mati total, 0 hanya warna akhir (satu ambil tekstur, supaya warnanya tidak berubah saat lensa dimatikan), di bawah .5 ringan (5 ambil tekstur, tanpa sorot dan pencahayaan otomatis), .5 ke atas penuh, 1.5 ke atas (Ultra) ditambah teduh sela benda dan bayangan sentuh
      keadaan: () => ({
        mutu: S.mutu,
        siap: !!ew && siap(),
        rusak,
        ukuran: [W, H],
        silau: silauK,
        otomatis: S.otomatis,
        kurva: S.kurva,
        sela: S.sela,
        sentuh: S.sentuh,
        selaAktif: !!(tx && tx.s && dalam && S.mutu >= 1.5 && S.sela | S.sentuh),
        selaGagal: dalamGagal,
      }),
      _ukur: () => {
        if (!tx) return null;
        const b = new Uint8Array(4);
        eng.bindFramebuffer(tx.e[ganti]);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
        eng.unBindFramebuffer(tx.e[ganti]);
        return [(b[0] * 256 + b[1]) / 65535 - 0.5, b[2] / 255];
      }, // hanya untuk tes
      buang() {
        lepas = true;
        scene.onAfterCameraRenderObservable.remove(pantau);
        eng.onContextRestoredObservable.remove(pulih);
        eng.onContextLostObservable.remove(putus);
        bersih();
      },
    };
    alat();
    buatKotor();
    return L;
  }

  // ---------- suasana: asap + burung, debu, riak (paling banyak 3 draw call) ----------
  const UDARA0 = `vec3 udara(vec3 c,vec3 p){float d=length(p-eye);return mix(kabut,c,exp(-d*(haze+fogD*exp(-fogK*max(p.y,0.)))));}`,
    SERAGAM = `uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n`,
    NJ = 12,
    JEDA = 0.14;
  const VA = `precision highp float;precision highp int;attribute vec3 position;attribute vec4 sumber,sifat;uniform mat4 viewProjection;uniform float waktu;uniform vec3 angin;uniform vec4 terbang[3];varying vec4 vS;varying vec3 vP;varying vec3 vG;varying vec2 vW;TANAH
vec3 sumbu(float t){float a=sumber.w*6.2831;vec3 g=normalize(vec3(-angin.z,0.,angin.x)+1e-4);return sumber.xyz+vec3(0.,sifat.x*pow(t,.8),0.)+angin*sifat.x*.62*pow(t,1.7)+g*sifat.y*(.55*sin(t*7.-waktu*.31+a)+.3*sin(t*15.-waktu*.52+a*2.))*t;}
void main(){vec3 p;
if(sifat.w<-.5){vec3 h=eye-sumber.xyz;float d=length(h.xz);vec2 k=vec2(h.z,-h.x)/max(d,1.);float g=sin(waktu*.021+sumber.w*6.28)*22.;p=sumber.xyz+vec3(k.x,0.,k.y)*(position.x*sifat.x+g)+vec3(0.,position.y*sifat.y,0.);float t=tinggiTanah(p.xz);t=t<-1e8?sumber.y:t;
vS=vec4(position.xy,sumber.w,3.);vW=sifat.xy;vG=vec3(sifat.z*smoothstep(60.,190.,d),0.,smoothstep(.5,9.,p.y-t));vP=p;gl_Position=vG.x<.004?vec4(2.,2.,2.,1.):viewProjection*vec4(p,1.);return;}
if(sifat.w>49.){vec4 k=terbang[int(sifat.y)];float n=sifat.w-50.,s=smoothstep(0.,1.,clamp(k.x*1.35-n*.35,0.,1.)),u=smoothstep(0.,.06,s),a=waktu*.5+n*1.3,b=sifat.z;vec3 q=position,f=q,arah=normalize(vec3(k.y,0.,k.z)*k.w*(1.-s*s)+vec3(-sin(a),0.,cos(a))*s*.9+1e-4);
if(b>.5&&b<1.5)f=vec3(sign(q.x)*.62,.42+.34*sin(waktu*11.+n*4.),-.02);else if(b>1.5&&b<2.5)f=vec3(q.x,.36,-.18-(.4-q.y)*.9);else if(b>2.5)f=vec3(q.x,.42+(q.y-.4)*.3,q.z+.06);
q=mix(q,f,u);float y=mix(sumber.w*6.2831,atan(arah.x,arah.z),u),cy=cos(y),sy=sin(y);p=sumber.xyz+vec3(cy*q.x+sy*q.z,q.y,-sy*q.x+cy*q.z)*1.15+vec3(k.y,0.,k.z)*52.*s+vec3(cos(a),0.,sin(a))*(4.+9.*n)*s+vec3(0.,(13.+3.*sin(n*17.))*s,0.);
vS=vec4(0.,0.,0.,2.);vW=vec2(0.);vG=vec3(1.-smoothstep(220.,330.,distance(p,eye)),b>1.5&&b<2.5?0.:.55+.45*smoothstep(.28,.6,q.y),1.);vP=p;gl_Position=viewProjection*vec4(p,1.);return;}
if(sifat.w<.5){float t=position.y;p=sumbu(t);vec3 d=normalize(vec3(0.,1.,0.)+angin*.5),v=normalize(eye-p),s=cross(d,v);s/=max(length(s),.25);float w=sifat.y*(.3+2.1*pow(t,.75));p+=s*w*position.x;vS=vec4(position.x,t,sumber.w,0.);vW=vec2(w,sifat.x);
vG=vec3(sifat.z*smoothstep(8.,30.,distance(p,eye)),sifat.x/sifat.y,smoothstep(0.,1.5,p.y-tinggiTanah(p.xz)));vP=p;gl_Position=viewProjection*vec4(p+v*2.5,1.);}
else{vW=vec2(0.);float a=sumber.w,k=waktu*sifat.y+a,o=sifat.w;vec3 c=sumber.xyz+vec3(cos(k),0.,sin(k))*sifat.x+vec3(sin(k*2.3+o)*7.,sin(k*3.1+o)*3.5,cos(k*1.9+o)*7.),f=normalize(vec3(-sin(k),0.,cos(k)))*sign(sifat.y),r=vec3(f.z,0.,-f.x);
float kp=waktu*(9.+o*1.7)+o*5.,tk=.3+.7*step(.2,sin(waktu*.7+o*2.4));p=c+f*position.z*sifat.z+r*position.x*sifat.z+vec3(0.,1.,0.)*sifat.z*abs(position.x)*(.12+.55*sin(kp)*tk);float d=distance(c,eye);vS=vec4(0.,0.,0.,1.);vG=vec3(.8*smoothstep(25.,60.,d)*(1.-smoothstep(320.,480.,d)),0.,1.);vP=p;gl_Position=viewProjection*vec4(p,1.);}}`;
  const FA = `precision highp float;varying vec4 vS;varying vec3 vP;varying vec3 vG;varying vec2 vW;uniform sampler2D acakT;uniform float waktu;UDARA
void main(){float a;vec3 c;if(vS.w<.5){float u=vS.x,t=vS.y,e=1.-u*u;vec2 q=vec2(u*vW.x*.042+vS.z*7.,pow(t,.8)*vW.y*.042-waktu*.05);float n=texture2D(acakT,q).r,m=texture2D(acakT,q*2.3+vec2(.37,-waktu*.02)).g;
float d=smoothstep(0.,1.,(n*.95+m*.65-.76)*1.7+e*1.05-.30-.16*t);a=vG.x*vG.z*d*min(1.,e*1.6)*smoothstep(0.,.05,t)*mix(1.8,1.25,smoothstep(.05,.5,t))*(1.-t);
float s=max(dot(normalize(vP-eye),sunDir),0.);c=mix(${v3(G.asap[0])},${v3(G.asap[1])},clamp(.42+.5*n+.4*s*s,0.,1.));}
else if(vS.w>2.5){vec2 q=vec2(vS.x*vW.x*.0062+vS.z*5.+waktu*.0011,vS.y*vW.y*.017);float n=texture2D(acakT,q).r*.65+texture2D(acakT,q*2.7-vec2(waktu*.0021,.2)).g*.35,e=1.-vS.x*vS.x;a=vG.x*vG.z*e*smoothstep(.22,.72,n+.25*e-.30*vS.y)*(1.-vS.y)*1.3;c=mix(kabut,vec3(1.),.35);}
else if(vS.w>1.5){a=vG.x;c=vG.y<.1?vec3(.16,.15,.13):${v3(NAMA === 'sore' ? [1, 0.9, 0.78] : [0.97, 0.97, 0.95])}*vG.y;if(a<.01)discard;gl_FragColor=vec4(udara(c,vP),a);return;}
else{a=vG.x;c=vec3(.13,.13,.12);}
if(a<.003)discard;float d=length(vP-eye);gl_FragColor=vec4(udara(c,vP),min(a,.85)*exp(-d*haze*.6));}`;
  const VB = `precision highp float;precision highp int;attribute vec3 position;attribute vec4 acak;uniform mat4 viewProjection,view;uniform float waktu,layarH,laju,lewat;uniform vec3 angin,tona;uniform vec4 jejak[${NJ}];varying vec4 vS;varying vec3 vP;TANAH
void main(){vec3 kn=vec3(view[0][0],view[1][0],view[2][0]),at=vec3(view[0][1],view[1][1],view[2][1]),p;if(position.z<.5){vec3 L=vec3(18.,10.,18.);p=mod(acak.xyz*L+angin*waktu*.5+vec3(sin(waktu*.4+acak.w*40.),sin(waktu*.3+acak.x*50.),cos(waktu*.35+acak.y*60.))*.35-eye,L)-L*.5+eye;
vec3 v=p-eye;float d=length(v),r=mix(.0016,.0048,acak.w*acak.w),m=d*1.15/layarH,s=pow(max(dot(v/d,sunDir),0.),6.);vS=vec4(position.xy,min(1.,r*r/(m*m))*s*.55*laju*smoothstep(.5,1.4,d)*(1.-smoothstep(6.5,9.,d)),1.);r=max(r,m);p+=(kn*position.x+at*position.y)*r;vP=p;gl_Position=vS.z<.01?vec4(2.,2.,2.,1.):viewProjection*vec4(p,1.);return;}
float U=1.5,um=fract(waktu/U+acak.x)*U,no=floor(waktu/U+acak.x),i=um<lewat?um/max(lewat,.001):1.+(um-lewat)/${JEDA},h=fract(acak.y*7.13+no*.618);i=min(i,${NJ - 1}.);int k=int(i);vec4 a=jejak[k],b=jejak[min(k+1,${NJ - 1})],j=distance(a.xz,b.xz)>4.?a:mix(a,b,fract(i));
if(j.w<.01){vS=vec4(0.);vP=eye;gl_Position=vec4(2.,2.,2.,1.);return;}
float sd=6.2831*fract(acak.z+no*.381),jr=.22+(.5+2.3*h)*(1.-exp(-2.3*um));p=vec3(j.x+cos(sd)*jr,0.,j.z+sin(sd)*jr)+angin*um*.4;float g=tinggiTanah(p.xz);g=g<-1e8?j.y:g;float r=(.09+.5*um)*(.55+.9*acak.w);p.y=g+r*.45+.35*um*acak.w;p+=(kn*position.x+at*position.y)*r;
float um1=um/U;vS=vec4(position.xy,j.w*.40*smoothstep(0.,.12,um1)*(1.-um1)*(1.-um1)*smoothstep(.5,2.,distance(p,eye))*smoothstep(-.02,.3,p.y-g),2.+fract(acak.x*9.));vP=p;gl_Position=viewProjection*vec4(p,1.);}`;
  const FB = `precision highp float;varying vec4 vS;varying vec3 vP;uniform sampler2D acakT;uniform vec3 tona;uniform float waktu;UDARA
void main(){float r=dot(vS.xy,vS.xy);if(r>1.)discard;float a=vS.z;vec3 c;if(vS.w<1.5){a*=1.-r;c=vec3(1.,.985,.94);}else{float n=texture2D(acakT,vS.xy*.13+vec2(vS.w*5.,waktu*.03)).r;a*=(1.-r)*(1.-r)*smoothstep(.2,.75,n+.25*(1.-r))*1.5;c=tona*(.98+.30*n);}if(a<.003)discard;gl_FragColor=vec4(udara(c,vP),a);}`;
  const VR = `precision highp float;precision highp int;attribute vec3 position;uniform mat4 viewProjection;uniform vec4 riak;varying vec3 vP;varying vec2 vQ;TANAH
void main(){vec3 p=riak.xyz+position;float g=tinggiTanah(p.xz);p.y=(g<-1e8?riak.y:g)+.03;vQ=position.xz;vP=p;gl_Position=viewProjection*vec4(p,1.);gl_Position.z-=.0004*gl_Position.w;}`;
  const FR = `precision highp float;varying vec3 vP;varying vec2 vQ;uniform sampler2D acakT;uniform float waktu;uniform vec4 riak;UDARA
void main(){float r=length(vQ);vec2 d=vQ/max(r,.01);float n=texture2D(acakT,vP.xz*.42+d*-waktu*.35).r,m=texture2D(acakT,vP.xz*1.3-d*waktu*.9).g,w=fwidth(r)*30.,s=(sin(r*30.-waktu*13.+n*4.)*.75+(m-.5)*1.7)*smoothstep(.1,.5,r)*exp(-r*.75)*(1.-smoothstep(1.7,2.7,r))*(1.-smoothstep(1.,3.,w));
vec3 v=normalize(eye-vP);float f=.25+.75*pow(1.-max(v.y,0.),3.);float a=clamp(abs(s),0.,1.)*riak.w*(s>0.?.62*f+.24:.42);if(a<.004)discard;gl_FragColor=vec4(udara(s>0.?vec3(.84,.86,.87):vec3(.20,.23,.18),vP),a);}`;
  //            0 lain  1 sawah 2 pematang 3 rumput 4 hutan 5 jalan 6 rel 7 bangunan 8 air
  const DEBU = [0.8, 0, 0.55, 0.22, 0.08, 0.42, 0.6, 0.12, 0],
    RIAK = [0, 0.85, 0, 0, 0, 0, 0, 0, 1],
    TONA = [
      [0.63, 0.56, 0.45],
      [0.5, 0.5, 0.42],
      [0.6, 0.54, 0.42],
      [0.58, 0.54, 0.4],
      [0.5, 0.46, 0.36],
      [0.62, 0.61, 0.58],
      [0.6, 0.57, 0.52],
      [0.62, 0.6, 0.56],
      [0.5, 0.5, 0.45],
    ];

  function suasana(scene, o = {}) {
    const eng = scene.getEngine(),
      J = o.paket || {},
      S = o.udara || {},
      sun = new B.Vector3(...(o.sunDir || S.sunDir || J.matahari || [0.408, 0.809, -0.423])).normalize(),
      kelas = o.kelas || (() => 0),
      tinggi = o.tinggi || (() => 0),
      kuat = { asap: 1, debu: 1, burung: 1, baling: 1, ...o.kuat },
      adaKuntul = kuat.kuntul !== 0,
      Tn = window.Tanah;
    let a = 4711;
    const r = () => (a = (a * 16807) % 2147483647) / 2147483647,
      angin = new B.Vector3(...(o.angin || [-0.86, 0, 0.34])),
      arahU = Tn && Tn.GLSL_UDARA && S.udaraArah !== 0 ? 1 : 0;
    // noda acak 128 yang menyambung di tepinya
    const acakT = (() => {
      const n = 128,
        A = [new Float32Array(n * n), new Float32Array(n * n)],
        d = new Uint8Array(n * n * 4);
      for (const K of A) {
        for (let f = 4, v = 0.5; f <= 32; f *= 2, v *= 0.55) {
          const g = Float32Array.from({ length: f * f }, r);
          for (let y = 0; y < n; y++)
            for (let x = 0; x < n; x++) {
              const X = (x / n) * f,
                Y = (y / n) * f,
                i = X | 0,
                j = Y | 0,
                s = halus(0, 1, X - i),
                t = halus(0, 1, Y - j),
                q = (p, q) => g[(q % f) * f + (p % f)];
              K[y * n + x] +=
                v *
                ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) +
                  (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t);
            }
        }
        let lo = 9,
          hi = -9;
        for (const e of K) {
          lo = Math.min(lo, e);
          hi = Math.max(hi, e);
        }
        for (let i = 0; i < K.length; i++) K[i] = (K[i] - lo) / (hi - lo);
      }
      for (let i = 0; i < n * n; i++) {
        d[i * 4] = A[0][i] * 255;
        d[i * 4 + 1] = A[1][i] * 255;
        d[i * 4 + 3] = 255;
      }
      const t = new B.RawTexture(
        d,
        n,
        n,
        B.Constants.TEXTUREFORMAT_RGBA,
        scene,
        true,
        false,
        B.Texture.TRILINEAR_SAMPLINGMODE,
      );
      t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE;
      return t;
    })();
    const punyaT = !!(o.tinggiT && o.luar && Tn && Tn.GLSL_TINGGI),
      TANAH =
        '\n' +
        (punyaT
          ? 'uniform highp sampler2D tinggiT;uniform vec4 luar;' + Tn.GLSL_TINGGI
          : 'float tinggiTanah(vec2 w){return -1e9;}') +
        '\n'; // tanpa tekstur tinggi: tinggi di titik drone yang dipakai
    const U = '\n' + SERAGAM + (arahU ? Tn.GLSL_UDARA : UDARA0) + '\n',
      bahan = (n, vs, fs, at, un) => {
        const m = new B.ShaderMaterial(
          'lensa-' + n,
          scene,
          {
            vertexSource: vs.replace(
              'TANAH',
              () => (/VA|asap|debu/.test(n) ? 'uniform vec3 eye,sunDir;' : '') + TANAH,
            ),
            fragmentSource: fs.replace('UDARA', () => U),
          },
          {
            attributes: at,
            uniforms: [
              'viewProjection',
              'view',
              'eye',
              'sunDir',
              'kabut',
              'haze',
              'fogD',
              'fogK',
              'udaraArah',
              'waktu',
              'luar',
              ...un,
            ],
            samplers: punyaT ? ['acakT', 'tinggiT'] : ['acakT'],
            needAlphaBlending: true,
          },
        );
        m.backFaceCulling = false;
        m.disableDepthWrite = true;
        m.alphaMode = B.Constants.ALPHA_COMBINE;
        m.setTexture('acakT', acakT);
        if (punyaT) {
          m.setTexture('tinggiT', o.tinggiT);
          m.setVector4('luar', o.luar);
        }
        return m;
      };
    const jaring = (n, m, p, ix, x = {}) => {
      const j = new B.Mesh('lensa-' + n, scene);
      j.setVerticesData('position', p);
      for (const k in x) j.setVerticesData(k, x[k], false, 4);
      j.setIndices(ix);
      j.material = m;
      j.alwaysSelectAsActiveMesh = true;
      j.isPickable = false;
      j.subMeshes[0].setBoundingInfo(j.getBoundingInfo());
      j.freezeWorldMatrix();
      return j;
    };

    // sumber asap: sela kampung (tidak di atas atap, ada rumah di dekatnya) dan satu di lereng. o.asap = [[x, z, tinggi, kuat], ...] menimpa
    function cariAsap() {
      if (o.asap) return o.asap.map(q => [q[0], tinggi(q[0], q[1]), q[1], q[2] || 28, q[3] || 0.8]);
      const R = (J.bangunan || [])
          .filter(b => b.jenis === 'rumah' && Math.max(Math.abs(b.x), Math.abs(b.z)) < 420)
          .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)),
        out = [],
        dekat = (x, z) => {
          let m = 1e9;
          for (const b of J.bangunan || [])
            m = Math.min(m, Math.hypot(b.x - x, b.z - z) - Math.max(b.lebar, b.panjang) / 2);
          return m;
        },
        jauhLain = (x, z, d) => out.every(q => Math.hypot(q[0] - x, q[2] - z) > d);
      for (let i = 0; i < 900 && out.length < 3 && R.length; i++) {
        const b = out.length < 2 ? R[(r() * Math.min(R.length, 40)) | 0] : R[(r() * R.length) | 0],
          s = r() * 6.283,
          d = 7 + r() * (out.length ? 9 : 22),
          x = b.x + Math.cos(s) * d,
          z = b.z + Math.sin(s) * d,
          m = dekat(x, z),
          k = kelas(x, z);
        if (
          m < (out.length ? 1.5 : 6) ||
          m > (out.length ? 9 : 22) ||
          k === 5 ||
          k === 6 ||
          k === 8 ||
          k === 1 ||
          !jauhLain(x, z, 110)
        )
          continue;
        out.push([x, tinggi(x, z), z, out.length === 1 ? 20 : 28 + r() * 9, 0.72 + r() * 0.2]);
      }
      const K = 420;
      for (let i = 0, n = 0; i < 900 && n < 1; i++) {
        const x = (r() * 2 - 1) * K,
          z = (r() * 2 - 1) * K,
          y = tinggi(x, z),
          k = kelas(x, z);
        if (
          k !== 3 ||
          y < (J.tinggi ? J.tinggi.min + (J.tinggi.max - J.tinggi.min) * 0.45 : 20) ||
          !jauhLain(x, z, 120)
        )
          continue;
        out.push([x, y, z, 40, 0.7]);
        n++;
      }
      // bakaran jerami besar 62 sampai 88 m di tanah kering tepi sawah dan di belakang kampung: jauh dari tempat mulai, tersebar ke arah berbeda
      const m0 = J.mulai || [0, 0, 0];
      for (let i = 0, n = 0; i < 1500 && n < 3; i++) {
        const s = n * 2.1 + 0.4 + (r() - 0.5) * 1.6,
          d = 210 + r() * 190,
          x = m0[0] + Math.sin(s) * d,
          z = m0[1] - Math.cos(s) * d;
        if (Math.max(Math.abs(x), Math.abs(z)) > (window.Lokasi ? Lokasi.ukuran / 2 : 480) - 40) continue;
        const k = kelas(x, z);
        if ((k !== 2 && k !== 3) || dekat(x, z) < 14 || !jauhLain(x, z, 130)) continue;
        out.push([x, tinggi(x, z), z, 62 + n * 13, 0.95]);
        n++;
      }
      return out;
    }
    const A = kuat.asap > 0 ? cariAsap().slice(0, 8) : [],
      M = {},
      bh = {};
    const terbang = new Float32Array(12),
      sarang = [],
      masaT = [0, 0, 0]; // tiga kawanan kuntul: [0 berdiri..1 terbang jauh, arah x, arah z, 1 pergi atau -1 pulang]
    function cariKabut() {
      // lembah: titik yang lebih rendah dari sekelilingnya, dekat bukit
      const out = [];
      for (let i = 0; i < 700 && out.length < 8; i++) {
        const x = (r() * 2 - 1) * 455,
          z = (r() * 2 - 1) * 455,
          y = tinggi(x, z);
        let a = 0,
          b = -1e9;
        for (let k = 0; k < 8; k++) {
          const h = tinggi(x + Math.cos(k * 0.785) * 85, z + Math.sin(k * 0.785) * 85);
          a += h / 8;
          b = Math.max(b, h);
        }
        if (b < y + 14 || a < y + 2 || out.some(q => Math.hypot(q[0] - x, q[2] - z) < 120)) continue;
        out.push([x, y, z, 75 + r() * 45, 15 + r() * 9]);
      }
      return out;
    }
    function cariKuntul() {
      const m0 = J.mulai || [0, 0, 0],
        out = [];
      for (const [a, b] of o.kuntul || [
        [-26, -44],
        [44, -36],
        [-72, 6],
      ]) {
        let ada = null;
        for (let i = 0; i < 160 && !ada; i++) {
          const d = i * 0.25,
            x = m0[0] + a + Math.cos(i * 2.4) * d,
            z = m0[1] + b + Math.sin(i * 2.4) * d;
          if (kelas(x, z) === 1) ada = [x, tinggi(x, z), z];
        }
        if (ada) out.push(ada);
      }
      return out;
    }
    {
      const p = [],
        s = [],
        f = [],
        ix = [],
        n = 18;
      for (const q of A) {
        const b = p.length / 3,
          sd = r();
        for (let i = 0; i <= n; i++)
          for (const x of [-1, 1]) {
            p.push(x, (i / n) ** 1.3, 0);
            s.push(q[0], q[1] - 0.2, q[2], sd);
            f.push(q[3], 1.9 + q[3] * 0.075, q[4] * kuat.asap, 0);
          }
        for (let i = 0; i < n; i++)
          ix.push(b + i * 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2, b + i * 2 + 3, b + i * 2 + 2);
      }
      const KB = kuat.asap > 0 ? cariKabut() : [];
      for (const q of KB) {
        const b = p.length / 3,
          sd = r(),
          nx = 14,
          ny = 4;
        for (let j = 0; j <= ny; j++)
          for (let i = 0; i <= nx; i++) {
            p.push((i / nx) * 2 - 1, j / ny, 0);
            s.push(q[0], q[1], q[2], sd);
            f.push(q[3], q[4], G.kabut * kuat.asap, -1);
          }
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const a = b + j * (nx + 1) + i,
              c = a + nx + 1;
            ix.push(a, a + 1, c + 1, a, c + 1, c);
          }
      }
      // burung hitam: tiga kawanan berputar tinggi. [x, z, banyak, tinggi, jari-jari, laju]
      const pusat = o.burung
        ? o.burung.map((c, i) => [c[0], c[1], 14, 34 + i * 16, 62 + i * 34, i % 2 ? -0.085 : 0.115])
        : [
            [-150, 60, 14, 34, 62, 0.115],
            [90, -140, 12, 50, 96, -0.085],
            [20, 70, 15, 27, 54, 0.1],
          ];
      let no = 0;
      if (kuat.burung > 0)
        pusat.forEach((c, g) => {
          const y0 = tinggi(c[0], c[1]) + c[3];
          for (let i = 0; i < c[2]; i++) {
            const b = p.length / 3,
              y = y0 + r() * 9,
              sd = g * 2.4 + i * 0.055 + r() * 0.07,
              R = c[4] + (i % 4) * 4 + r() * 3;
            for (const v of [
              [0, 0, 0.34],
              [0, 0, -0.42],
              [1, 0, -0.12],
              [-1, 0, -0.12],
              [0.5, 0, 0.12],
              [-0.5, 0, 0.12],
            ]) {
              p.push(v[0], v[1], v[2]);
              s.push(c[0], y, c[1], sd);
              f.push(R, c[5], 0.42 + r() * 0.08, 1 + (no % 40));
            }
            no++;
            ix.push(b, b + 1, b + 4, b + 4, b + 1, b + 2, b, b + 5, b + 1, b + 5, b + 3, b + 1);
          }
        });
      // kuntul putih: badan, leher, paruh, dua kaki, dua sayap. sifat = [-, kawanan, bagian (0 badan 1 ujung sayap 2 kaki 3 leher), 50 + acak]
      if ((kuat.burung > 0 && adaKuntul) || kuat.kuntul > 0)
        cariKuntul().forEach((c, g) => {
          sarang.push(c);
          for (let i = 0, coba = 0; i < 7 && coba < 90; coba++) {
            const x = c[0] + (r() - 0.5) * 26,
              z = c[2] + (r() - 0.5) * 26;
            if (kelas(x, z) !== 1) continue;
            i++;
            const b = p.length / 3,
              y = tinggi(x, z) + 0.02,
              sd = r(),
              ph = 50 + r() * 0.99,
              V = (x, y, z, k) => {
                p.push(x, y, z);
                f.push(0, g, k, ph);
              };
            V(0, 0.56, 0.16, 0);
            V(0, 0.4, -0.3, 0);
            V(0.085, 0.46, 0, 0);
            V(-0.085, 0.46, 0, 0);
            V(0, 0.55, -0.02, 0);
            V(0, 0.36, 0.02, 0); // badan bersudut delapan
            V(-0.035, 0.54, 0.12, 0);
            V(0.035, 0.54, 0.12, 0);
            V(-0.02, 0.74, 0.2, 3);
            V(0.02, 0.74, 0.2, 3);
            V(0, 0.88, 0.14, 3);
            V(0, 0.86, 0.36, 3);
            V(0, 0.8, 0.15, 3); // leher, kepala, paruh
            for (const q of [-0.04, 0.04]) {
              V(q - 0.009, 0.4, -0.02, 2);
              V(q + 0.009, 0.4, -0.02, 2);
              V(q, 0, 0, 2);
            }
            for (const q of [-1, 1]) {
              V(q * 0.06, 0.52, 0.1, 0);
              V(q * 0.06, 0.49, -0.16, 0);
              V(q * 0.09, 0.4, -0.24, 1);
            }
            while (s.length < (p.length / 3) * 4) s.push(x, y, z, sd);
            for (const k of [
              0, 2, 4, 0, 4, 3, 1, 4, 2, 1, 3, 4, 0, 5, 2, 0, 3, 5, 1, 2, 5, 1, 5, 3, 6, 7, 9, 6, 9, 8, 0, 4,
              8, 8, 9, 10, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
            ])
              ix.push(b + k);
          }
        });
      if (p.length) {
        bh.asap = bahan('asap', VA, FA, ['position', 'sumber', 'sifat'], ['angin', 'terbang']);
        M.asap = jaring('asap', bh.asap, p, ix, { sumber: s, sifat: f });
        M.asap.alphaIndex = 40;
      }
    }
    {
      const p = [],
        q = [],
        ix = [],
        n1 = kuat.debu > 0 ? 240 : 0,
        n2 = kuat.baling > 0 ? 130 : 0;
      for (let i = 0; i < n1 + n2; i++) {
        const b = i * 4,
          z = i < n1 ? 0 : 1,
          e = [r(), r(), r(), r()];
        for (const v of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          p.push(v[0], v[1], z);
          q.push(...e);
        }
        ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      if (n1 + n2) {
        bh.debu = bahan(
          'debu',
          VB,
          FB,
          ['position', 'acak'],
          ['angin', 'tona', 'layarH', 'laju', 'lewat', 'jejak'],
        );
        M.debu = jaring('debu', bh.debu, p, ix, { acak: q });
        M.debu.alphaIndex = 42;
        M.debu.nMelayang = n1;
      }
    }
    {
      const p = [0, 0, 0],
        ix = [],
        nr = 9,
        ns = 28;
      for (let j = 1; j <= nr; j++)
        for (let i = 0; i < ns; i++) {
          const s = (i / ns) * Math.PI * 2,
            R = (2.7 * j) / nr;
          p.push(Math.cos(s) * R, 0, Math.sin(s) * R);
        }
      for (let i = 0; i < ns; i++) {
        const k = (i + 1) % ns;
        ix.push(0, 1 + k, 1 + i);
        for (let j = 0; j < nr - 1; j++) {
          const u = 1 + j * ns,
            v = u + ns;
          ix.push(u + i, u + k, v + k, u + i, v + k, v + i);
        }
      }
      if (kuat.baling > 0) {
        bh.riak = bahan('riak', VR, FR, ['position'], ['riak']);
        M.riak = jaring('riak', bh.riak, p, ix);
        M.riak.alphaIndex = 38;
        M.riak.setEnabled(false);
      }
    }

    const jejak = new Float32Array(NJ * 4),
      riak = new B.Vector4(0, 0, 0, 0),
      tona = new B.Vector3(...TONA[0]),
      kabut = new B.Color3(0.78, 0.81, 0.84),
      mata = new B.Vector3();
    let waktu = 0,
      lewat = 0,
      kD = 0,
      kR = 0,
      lx = 1e9,
      lz = 0,
      sisa = 0,
      layarH = 0,
      riakAda = false;
    for (let i = 0; i < NJ; i++) jejak[i * 4 + 1] = -1e6;
    function atur(u) {
      if (u.sunDir) sun.copyFromFloats(...u.sunDir).normalize();
      if (u.kabut) kabut.set(...u.kabut);
      for (const k in bh) {
        const m = bh[k];
        m.setVector3('sunDir', sun);
        m.setColor3('kabut', kabut);
        m.setVector3('angin', angin);
        m.setFloat('haze', u.haze ?? 0.00085);
        m.setFloat('fogD', u.fogD ?? 0.0001);
        m.setFloat('fogK', u.fogK ?? 0.03);
        m.setFloat('udaraArah', arahU * (u.udaraArah ?? 1));
        if (bh.debu === m) {
          m.setVector3('tona', tona);
          m.setArray4('jejak', jejak);
          m.setFloat('laju', 1);
        }
        if (bh.asap === m) m.setArray4('terbang', terbang);
        if (bh.riak === m) m.setVector4('riak', riak);
      }
    }
    atur({ ...S, sunDir: sun.asArray() });
    return {
      mesh: Object.values(M),
      asap: A,
      atur,
      tampak(k, y) {
        if (M[k]) M[k].setEnabled(!!y);
      },
      perbarui(dt, E, D) {
        dt = jepit(+dt || 0, 0, 0.1);
        waktu = (waktu + dt) % 5400;
        mata.copyFromFloats(E.x, E.y, E.z);
        for (const k in bh) {
          bh[k].setFloat('waktu', waktu);
          bh[k].setVector3('eye', mata);
        }
        for (let i = 0; i < sarang.length; i++) {
          // kuntul: terkejut kalau drone (atau mata) kurang dari 25 m, pulang sesudah drone pergi 60 m selama 8 detik
          const c = sarang[i],
            q = (D && D.p) || E,
            dx = c[0] - q.x,
            dz = c[2] - q.z,
            d = Math.hypot(dx, dz, (q.y - c[1]) * 0.8),
            j = i * 4;
          if (d < 25 && terbang[j + 3] <= 0) {
            if (terbang[j] < 0.02) {
              const l = Math.hypot(dx, dz) || 1;
              terbang[j + 1] = dx / l;
              terbang[j + 2] = dz / l;
            }
            terbang[j + 3] = 1;
          }
          masaT[i] = d < 60 ? 8 : masaT[i] - dt;
          if (terbang[j + 3] > 0) {
            terbang[j] = Math.min(1, terbang[j] + dt / 7);
            if (terbang[j] >= 1 && masaT[i] <= 0) terbang[j + 3] = -1;
          } else if (terbang[j] > 0) terbang[j] = Math.max(0, terbang[j] - dt / 10);
        }
        if (!bh.debu) return;
        const h =
          (eng.getRenderHeight() * 0.5) / Math.tan((scene.activeCamera ? scene.activeCamera.fov : 0.92) / 2);
        if (h !== layarH) bh.debu.setFloat('layarH', (layarH = h));
        let tD = 0,
          tR = 0,
          x = lx,
          z = lz,
          g = 0,
          v = 0;
        if (D && D.p) {
          x = D.p.x;
          z = D.p.z;
          g = tinggi(x, z);
          const t = D.p.y - g,
            q = D.putaran,
            pt = q ? jepit((q[0] + q[1] + q[2] + q[3]) / 3768, 0, 1.4) : 1;
          v = D.v ? Math.hypot(D.v.x, D.v.z) : 0;
          if (t < 3.2 && t > -0.5) {
            const k = kelas(x, z) | 0,
              s = (1 - halus(0.5, 3.1, t)) * pt * pt * kuat.baling;
            tD = Math.min(1, s * (DEBU[k] || 0));
            tR = Math.min(1, s * (RIAK[k] || 0));
            if (tD > 0.01) {
              const w = TONA[k] || TONA[0],
                c = 1 - Math.exp(-dt * 3);
              tona.x += (w[0] - tona.x) * c;
              tona.y += (w[1] - tona.y) * c;
              tona.z += (w[2] - tona.z) * c;
            }
          }
        }
        if (Math.hypot(x - lx, z - lz) > 15) {
          for (let i = 0; i < NJ; i++) jejak[i * 4 + 3] = 0;
          kD = kR = 0;
        }
        lx = x;
        lz = z;
        const c = 1 - Math.exp(-dt * 4);
        kD += (tD - kD) * c;
        kR += (tR - kR) * c;
        lewat += dt;
        while (lewat >= JEDA) {
          lewat -= JEDA;
          jejak.copyWithin(4, 0, NJ * 4 - 4);
        }
        jejak[0] = x;
        jejak[1] = g;
        jejak[2] = z;
        jejak[3] = kD;
        sisa = kD > 0.01 ? 2 : Math.max(0, sisa - dt); // jejak: debu tetap di tempat ia terangkat, tidak ikut terbang
        bh.debu.setFloat('lewat', lewat);
        bh.debu.setFloat('laju', kuat.debu / (1 + v * 0.22));
        const nI = sisa > 0 ? 6 * (M.debu.getTotalVertices() / 4) : 6 * M.debu.nMelayang,
          sm = M.debu.subMeshes[0];
        if (sm.indexCount !== nI) sm.indexCount = nI;
        if (M.riak) {
          const ada = kR > 0.01;
          riak.x = x;
          riak.y = g;
          riak.z = z;
          riak.w = kR;
          if (ada !== riakAda) M.riak.setEnabled((riakAda = ada));
        }
      },
      buang() {
        for (const k in M) M[k].dispose();
        for (const k in bh) bh[k].dispose();
        acakT.dispose();
      },
    };
  }
  // warna akhir untuk hemat.js: dipasang di ujung shader benda, jadi tidak perlu menyalin layar. Sama dengan lintasan TIPIS
  const GLSL_WARNA =
    TERANG +
    AKHIR +
    `\nvec3 warnaLayar(vec3 c){c=warnaAkhir(clamp(c,0.,1.));const float bahu=${G.gain ? '.5' : '0.'};${BAHU}return c;}`;
  return { pasang, suasana, GLSL_WARNA };
})();
