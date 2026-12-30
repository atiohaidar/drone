// Tanah asli dari paket peta: tanah, daerah sekitar, cakrawala, langit. Satu nama global: Tanah. Antarmuka di KONTRAK.md, format paket di alat/paket.py.
// Bentuk: satu potongan kisi 32x32 sel dipakai berulang (satu draw call), pohon-empat di CPU, titik ganjil digeser halus ke permukaan tingkat berikutnya jadi tidak ada retakan atau loncatan.
// Titik kisi tepat di tengah sel data tinggi, tiap sel dibelah dari pojok barat laut ke tenggara. T.tinggi() dan Tanah.GLSL_TINGGI memakai segitiga yang sama, jadi cocok dengan gambar.
const Tanah = (() => {
  const UK = window.Lokasi ? Lokasi.ukuran : 960,
    LB = UK / 2 - 480,
    N = 1024,
    SEL = UK / N,
    SG = Number.isInteger(SEL) ? SEL + '.' : SEL,
    B = BABYLON,
    TK = 5,
    LUAR = [760 + LB, 1500 + LB, 1190 + LB],
    JAUH = [850 + LB, 1150 + LB],
    TEPI = [545 + LB, 660 + LB]; // UK = sisi peta (lokasi.js). LB = lebihnya dari peta 960: semua jarak di luar peta mundur sejauh itu
  // // LUAR: mulai diratakan, rata penuh, batas gambar (jarak dari pusat, m). JAUH: tanah melebur ke latar, mulai dan penuh; di luar itu latar langit yang menggambar. TEPI: foto peta berganti ke dataran (jarak kotak)
  // Medan berbukit (paket versi 2, kunci boleh tidak ada): sekitar.jenis 'bukit' = di luar peta bukit berhutan, bukan dataran. Tanpa kunci itu semua teks shader dan angka persis yang lama
  const JAUH_B = [1440 + LB, 1840 + LB],
    TEPI_B = [590 + LB, 690 + LB],
    BATAS_B = 1860 + LB;
  const DT = 3072; // satu ulangan gambar dataran (m)
  const BARIS = 0.27; // jarak antar baris padi (m); garis tengah baris di kelipatannya dari titik (0,0)
  const PETAK_PADI = [6.4, 24],
    RUMPUN = 32; // satu ulangan tekstur padi: panjang searah baris (m), jumlah baris; rumpun per baris (tiap 20 cm)

  // ---------- potongan GLSL yang boleh dipakai modul lain ----------
  // GLSL_UDARA butuh uniform: vec3 eye,sunDir,kabut; float haze,fogD,fogK,udaraArah (deklarasinya di GLSL_SERAGAM). udaraArah 0 (tidak diisi) = persis rumus KONTRAK, 1 = kabut ikut arah matahari dan biru tertutup lebih dulu.
  //   Diukur dari hutan gelap di frame asli: tebal kabut per meter .0007 sampai .0013 ke arah matahari dan .0006 sampai .0009 membelakanginya, merah : hijau : biru = .87 : 1 : 1,2; yang jauh berbeda hanya terangnya.
  //   udara(c,p) warna titik p setelah ditutup kabut;  udaraLebih(c,p,t) sama dengan tambahan tebal t;  langit(v) warna langit arah v (panjang 1), di bawah cakrawala = kabut tak hingga
  const GLSL_SERAGAM = `uniform vec3 eye,sunDir,kabut;uniform float haze,fogD,fogK,udaraArah;\n`;
  // Warna langit per suasana (warna layar). kaki = cakrawala: membelakangi matahari, ke arah matahari (di samping = kabut dari Suasana). tipis = kabut tipis di depan benda dekat, lebih biru.
  //   tengah dan puncak langit: [membelakangi, ke arah matahari]. cahaya = lingkar di sekitar matahari. awan: sisi terang, sisi teduh, dan alas.
  const RUPA = {
      siang: {
        kaki: [
          [0.755, 0.82, 0.875],
          [0.87, 0.895, 0.915],
        ],
        tipis: [
          [0.52, 0.625, 0.745],
          [0.66, 0.725, 0.79],
        ],
        tengah: [
          [0.52, 0.68, 0.83],
          [0.62, 0.745, 0.865],
        ],
        puncak: [
          [0.23, 0.4, 0.62],
          [0.3, 0.47, 0.68],
        ],
        naik: [0.15, 0.05, 0.72],
        cahaya: [1, 0.985, 0.94],
        lingkar: [0.3, 0.5],
        awan: [
          [1, 0.99, 0.965],
          [0.665, 0.725, 0.81],
          [0.5, 0.565, 0.665],
        ],
        bukit: [0.17, 0.25, 0.16],
        dataran: [0.36, 0.42, 0.24],
      },
      sore: {
        kaki: [
          [0.74, 0.715, 0.715],
          [0.95, 0.84, 0.71],
        ],
        tipis: [
          [0.52, 0.55, 0.62],
          [0.8, 0.68, 0.54],
        ],
        tengah: [
          [0.58, 0.645, 0.735],
          [0.9, 0.775, 0.63],
        ],
        puncak: [
          [0.25, 0.375, 0.56],
          [0.38, 0.48, 0.62],
        ],
        naik: [0.2, 0.1, 0.7],
        cahaya: [1, 0.93, 0.76],
        lingkar: [0.26, 0.58],
        awan: [
          [1, 0.89, 0.74],
          [0.6, 0.575, 0.615],
          [0.43, 0.44, 0.51],
        ],
        bukit: [0.21, 0.19, 0.19],
        dataran: [0.4, 0.36, 0.22],
      },
    },
    NAMA = window.Suasana ? Suasana.nama : 'asli',
    RP = RUPA[NAMA] || null,
    BUKIT = !!(window.Lokasi && Lokasi.p && Lokasi.p.medan === 'bukit'); // BUKIT: tanah aslinya sudah sampai 1,5 km, jadi punggung bukit di belakangnya harus lebih pudar dari tanah itu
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
  // GLSL_TINGGI butuh uniform highp sampler2D tinggiT (T.tinggiT) dan vec4 luar (T.luar). tinggiTanah(xz) = T.tinggi(x,z)
  // bukit di luar peta (0 sampai sekitar 1), rumus yang sama di CPU dan GPU. luar pada medan bukit = [rata, kaki bukit, tinggi bukit, 1]
  const bukitLuar = (x, z) => {
    x *= 0.001;
    z *= 0.001;
    const s = Math.sin;
    return Math.max(
      0,
      0.34 +
        0.19 * s(x * 5.2 + 1.7 * s(z * 3.1 + 0.8) + 0.4) +
        0.17 * s(z * 6.1 - 1.5 * s(x * 3.7 + 2) + 1.1) +
        0.3 * (1 - Math.abs(s(x * 7.9 + z * 5.3 + 1.3 * s(z * 9.1)))) +
        0.07 * s(x * 21 + 2 * s(z * 13)) * s(z * 19 + 1.4 * s(x * 17)),
    );
  };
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
  // Lahan kering, padang, dan pinggir rel dilukis di sini: foto peta hanya menentukan warna rata-rata per 7 m dan hijau atau keringnya; isinya (rumpun bersisi terang dan berbayang, tanah terbuka, jalan setapak, serasah, tanah basah) dari rumus.
  // Semuanya sekali saat pasang, jadi tidak ada biaya per bingkai, dan dari jauh disaring mipmap tekstur jadinya (tidak berkelip)
  const LAHAN = `float ak(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 ak2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float nd(vec2 p){vec2 i=floor(p),f=p-i;f*=f*(3.-2.*f);return mix(mix(ak(i),ak(i+vec2(1.,0.)),f.x),mix(ak(i+vec2(0.,1.)),ak(i+1.),f.x),f.y);}
float fb(vec2 p){float h=0.,k=.5;for(int i=0;i<4;i++){h+=nd(p)*k;p=mat2(1.62,1.18,-1.18,1.62)*p+17.3;k*=.52;}return h/.9634;}
// rumpun acak dalam petak s meter: x tutupan, y sisi terang (-1 sampai 1), z bayangan pendek menjauhi matahari, w acak tiap rumpun
vec4 rumpun(vec2 P,float s,float padat){vec4 o=vec4(0.);vec2 g=floor(P/s),u=normalize(surya.xz),b=surya.xz/max(surya.y,.45)*s*.34;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 k=g+vec2(i,j),r=ak2(k+s*31.);if(ak(k+7.3+s)>padat*smoothstep(.30,.62,nd(k*s/9.+s*5.)))continue;
  float R=s*(.22+.30*r.x*r.x+.08*r.y);vec2 q=P-(k+.5+(r.yx-.5)*.85)*s,e=q+b*(.55+.6*r.x);float t=atan(q.y,q.x),l=length(q),m=1.-smoothstep(-.13,.10,l-R*(1.+.24*sin(t*3.+r.x*40.)+.18*sin(t*7.+r.y*60.)));if(m>o.x)o.xyw=vec3(m,clamp(dot(q,u)/R,-1.,1.),r.y);o.z=max(o.z,1.-smoothstep(-.14,.14,length(e)-R*.92));}return o;}
float setapak(vec2 p){return nd(p/41.)*.72+nd(p/17.+9.)*.28;}
vec3 lahan(vec3 c,vec2 uv,vec2 P,float kv,float jt){                                       // jt = jalan tanah dan halaman tanpa rumput
 vec2 w=(vec2(fb(P/9.),fb(P/9.+40.))-.5)*7./${UK}.;vec3 f5=textureLod(fotoT,uv+w,5.).rgb,f7=textureLod(fotoT,uv+w*2.,7.).rgb,f3=textureLod(fotoT,uv+w*.25,3.).rgb,tm=vec3(.3,.6,.1);
 float T5=dot(f5,tm),T7=dot(f7,tm),T=clamp(clamp(T5,T7*.84,T7*1.2),.27,.47)/.40,n1=fb(P/6.),n2=fb(P/1.7+31.),n3=nd(P/.42),n4=fb(P/4.3+70.),tep=(n1-.5)*1.1+(n2-.5)*.75+(n3-.5)*.18;
 vec4 KB=textureLod(kelasB,uv,2.6),KA=textureLod(kelasA,uv,2.);float rel=smoothstep(.02,.3,KB.g);vec3 fm=mix(f3,f5,.55);
 float hij=smoothstep(-.10,.10,(fm.g-fm.r)*5.+tep*1.7+(fb(P/26.+11.)-.5)*1.5+.80-rel*.10),gd=smoothstep(-.012,.045,(n4-.5)+(n2-.5)*.35+(n3-.5)*.07-.30+clamp((f3.r-f3.g)*.9,-.03,.04)+.09*smoothstep(.45,.56,dot(f3,tm)));
 // jalan setapak terinjak: garis tinggi derau besar, lebar sekitar 60 cm, terputus-putus
 float a=setapak(P),da=length(vec2(setapak(P+vec2(.5,0.))-a,setapak(P+vec2(0.,.5))-a))*2.,jr=abs(fract(a*5.+.5)-.5)/5./max(da,1e-3),js=(1.-smoothstep(.22,.52,jr+(n3-.5)*.35))*smoothstep(.50,.60,nd(P/57.+3.))*(1.-smoothstep(.05,.3,KA.x+KA.y));
 vec3 muda=mix(vec3(.315,.385,.18),vec3(.395,.45,.215),n2),kering=mix(vec3(.42,.43,.215),vec3(.50,.495,.265),n1*.6+n3*.4),ilalang=vec3(.53,.53,.30),tanah=mix(mix(vec3(.41,.35,.245),vec3(.50,.437,.32),n2),mix(vec3(.49,.437,.345),vec3(.59,.537,.435),n2),jt);
 vec3 s=mix(kering,muda,hij)*(.84+.32*n3);gd=max(gd,smoothstep(.36,.52,jt+tep*.55));float tb=max(gd,js*.9);
 s*=1.-.12*smoothstep(.0,.5,gd)*(1.-smoothstep(.5,1.,gd));                                          // tepi tanah terbuka: kaki rumput menaungi
 tanah*=.88+.24*n3;float bt=ak(floor(P/.24));tanah=mix(tanah,vec3(.57,.53,.45),step(.955,bt)*.3);tanah*=1.-.07*step(bt,.05);s=mix(s,tanah,tb);
 float buka=1.-.80*tb;vec4 k=rumpun(P,.72,.85);s*=1.-.30*k.z*(1.-k.x)*buka;s=mix(s,mix(mix(kering,ilalang,.35),muda,smoothstep(-.1,.1,hij-k.w*.9))*(1.02+.26*k.y),k.x*.75*buka);
 k=rumpun(P+3.1,1.7,.62);s*=1.-.34*k.z*(1.-k.x)*buka;s=mix(s,mix(k.w<.45?ilalang:kering,muda*vec3(.92,.98,.84),smoothstep(.25,.6,hij*.8+k.w*.35))*(.98+.30*k.y)*(.84+.32*n3),k.x*.88*buka);
 k=rumpun(P+7.7,3.6,.34);s*=1.-.34*k.z*(1.-k.x)*buka;s=mix(s,muda*vec3(.76,.84,.70)*(.98+.34*k.y)*(.70+.6*n3),k.x*.9*buka);
 float dn=ak(floor(P/.24)+91.);s=mix(s,mix(vec3(.50,.36,.20),vec3(.66,.60,.44),fract(dn*77.)),step(.985,dn)*.2);                                    // daun kering
 float bs=smoothstep(.03,.22,KA.a+KA.x*.35+(n2-.5)*.3*step(.01,KA.a+KA.x));s*=mix(vec3(1.),vec3(.66,.64,.62),bs*(.45+.55*tb));                                                               // tanah basah di pinggir air
 return mix(c,s*T,kv);}\n`;
  // Kelas lahan baru (kelas.png 9 kebun berbaris, 10 semak dan alang kering, 11 hutan rapat). lahanT hanya ada di pemanggang: R kebun, G alang, B hutan, A arah baris. Warnanya dari paket.lahan
  // lerengP = letak di muka lereng: 0,36 x tinggi ditambahkan searah turunan, jadi corak tidak molor dari 20 sampai 50 derajat. Sumbu dipilih dari arah lereng yang sudah rata 15 m, batasnya diacak supaya tidak jadi garis
  // w.gundulan (lahan.gundulan): tanah cokelat terinjak, ditandai rona merah muda di tanah.webp. Yang terang = halaman
  const lahan2 = w => `uniform sampler2D lahanT,normalT;uniform highp sampler2D tinggiT;
vec2 lerengP(vec2 P,vec2 m,float y,float a){float k=smoothstep(.22,.34,length(m)+a*.05);return P+(abs(m.x)+a*.12>abs(m.y)?vec2(m.x<0.?.36:-.36,0.):vec2(0.,m.y<0.?.36:-.36))*y*step(.5,k);}
vec3 alangan(vec2 P){float n1=fb(P/7.),n2=fb(P/2.1+31.),n3=nd(P/.42),b=fb(P/23.+11.);vec3 sm=mix(${vg(w.semak)},${vg(w.semak)}*vec3(.80,1.02,.78),n2),kr=mix(${vg(w.alang)}*.86,${vg(w.alang)}*1.12,n1*.6+n3*.4);float h=smoothstep(.30,.56,b*.65+n1*.35);
 vec3 s=mix(kr,sm,h)*(.88+.24*n3);float gd=smoothstep(.72,.84,fb(P/5.3+70.)+(n2-.5)*.3);s=mix(s,${vg(w.gundul)}*(.8+.4*n2),gd*.7);vec4 k=rumpun(P,.8,.9);s*=1.-.20*k.z*(1.-k.x);s=mix(s,mix(kr,sm,step(.45,k.w+h*.5-.25))*(1.02+.30*k.y),k.x*.75);
 k=rumpun(P+3.1,1.9,.75);s*=1.-.26*k.z*(1.-k.x);s=mix(s,mix(kr*1.10,sm*.92,smoothstep(.3,.6,h*.7+k.w*.4))*(.98+.36*k.y)*(.80+.4*n3),k.x*.9);k=rumpun(P+7.7,4.2,.55);s*=1.-.30*k.z*(1.-k.x);return mix(s,sm*vec3(.80,.90,.74)*(.98+.40*k.y)*(.66+.68*n3),k.x*.92*smoothstep(.25,.6,h+k.w*.3));}
vec3 lantaiHutan(vec2 P){float n1=fb(P/6.),n2=fb(P/1.6+31.),n3=nd(P/.36);vec3 s=mix(${vg(w.serasah)},${vg(w.gundul)}*.82,smoothstep(.5,.68,n1))*(.72+.56*n3);vec4 k=rumpun(P+3.1,1.6,.7);s*=1.-.4*k.z*(1.-k.x);s=mix(s,${vg(w.semak)}*vec3(.84,1.03,.72)*(1.02+.35*k.y)*(.7+.6*n3),k.x*.9*smoothstep(.70,.48,n1));k=rumpun(P+9.1,2.7,.62);s*=1.-.35*k.z*(1.-k.x);s=mix(s,${vg(w.semak)}*vec3(.74,.96,.62)*(.95+.4*k.y)*(.7+.6*n3),k.x*.85);return s;}
// kebun: guludan 1 m searah kontur, tiap petak punya arah sendiri; gundukan tanam berjarak, jerami mulsa krem, gulma jarang, tebing undakan berumput kering
vec3 kebun(vec2 P,float a,vec3 n){a*=6.2831853;vec2 u=vec2(cos(a),sin(a)),t=vec2(-u.y,u.x);float n1=fb(P/9.),n2=fb(P/1.9+31.),n3=nd(P/.30),f=dot(P,u)+.05*sin(dot(P,t)*.17+n1*3.)+(n2-.5)*.30+(n1-.5)*.35,b=floor(f),g=cos((f-b)*6.2831853),l=dot(P,t)/.85+ak(vec2(b,a))*7.,gd=cos((l-floor(l))*6.2831853);
 vec3 s=mix(${vg(w.kebun)}*vec3(.90,.86,.82),${vg(w.kebun)}*vec3(1.09,1.10,1.10),n1*.7+n3*.3);float lk=.30+.70*smoothstep(.34,.60,fb(P/17.+21.)+(n2-.5)*.3);s*=.92+.22*nd(P/2.7+13.)*n1;s*=1.-.15*lk*smoothstep(.1,-.9,g)*(.6+.8*n2)+.09*lk*sin((f-b)*6.2831853)*dot(u,surya.xz)/max(surya.y,.45)+.07*gd*smoothstep(-.2,.6,g)*smoothstep(.35,.6,fb(P/31.+5.));
 float jr=smoothstep(.50,.66,fb(vec2(dot(P,u)*1.6,dot(P,t)*.5)+9.)*.75+n1*.35)*smoothstep(-.5,.5,g);s=mix(s,${vg(w.jerami)}*(.85+.3*n3),jr*.55);s=mix(s,${vg(w.kebun)}*vec3(.62,.58,.56),smoothstep(.62,.80,fb(P/13.+50.))*.45);
 vec4 k=rumpun(P+1.7,1.3,.16);s*=1.-.35*k.z*(1.-k.x);s=mix(s,${vg(w.semak)}*vec3(.90,1.02,.85)*(.95+.3*k.y),k.x*.60);float tb=smoothstep(.945,.86,n.y);return mix(s,mix(${vg(w.gundul)}*.66,${vg(w.alang)}*.80,smoothstep(.40,.62,n2*.7+n3*.3)),tb*.8);}\n`;
  const KERAS = window.Lokasi && Lokasi.p && Lokasi.p.lantaiUtuh ? '*0.' : ''; // lokasi berlantai keras (aspal, paving): fotonya dipakai apa adanya, tidak ditumbuhi rumput
  const panggangGL =
    w => `precision highp float;varying vec2 vUV;uniform sampler2D fotoT,kelasA,kelasB,butirT,warnaT,halamanT;uniform vec4 halaman;uniform vec3 surya;
${PEMATANG}${LAHAN}${w ? lahan2(w) : ''}void main(){vec2 uv=vUV,P=(uv-.5)*${UK}.;vec4 L=textureLod(butirT,vec2(P.x*.8-P.y*.6,P.x*.6+P.y*.8)/31.,1.8),A=textureLod(kelasA,uv,0.),K=textureLod(kelasB,uv,0.),W=textureLod(warnaT,uv,0.),D=vec4(0.);
 float sw=A.x+A.y,sm=sw,bercak=(L.a-.5)*2.,pem=0.,becek=0.;vec4 a=vec4(sw,A.z,A.w,max(0.,1.-dot(A,vec4(1.))-K.r-K.g));vec3 c=textureLod(fotoT,uv,0.).rgb;
 float hal=K.a>.2&&sw<.02?smoothstep(.42,.58,K.a+(L.a-.5)*.7):0.;if(hal>0.){vec4 h=textureLod(halamanT,(P-halaman.xy)*halaman.zw,1.);becek=hal*smoothstep(.5,.57,h.a);h.rgb*=1.-.16*smoothstep(.30,.50,h.a);c=mix(c,h.rgb,hal);a.w*=1.-hal;A.w=max(A.w,becek);}
 float warni=smoothstep(.04,.11,max(c.r,c.g)-c.b);c*=1.-.3*smoothstep(.48,.75,c.g)*a.w*warni;
 vec3 f4=textureLod(fotoT,uv,4.).rgb;vec3 f6=mix(f4,textureLod(fotoT,uv,5.).rgb,.35);float w4=smoothstep(.04,.11,max(f4.r,f4.g)-f4.b),jt=(K.r${KERAS}+a.w*(1.-w4))*smoothstep(.02,.055,f6.r-f6.b),rl=max(smoothstep(.0,.5,K.g),smoothstep(.01,.07,textureLod(kelasB,uv,4.5).g))*(1.-K.r)*(1.-sm)*(1.-hal)*(1.-A.w);jt*=1.-rl;float kv=max(min(a.y+a.w*w4+jt,1.)*(1.-smoothstep(.0,.5,K.g)),rl*.94);${
   w
     ? `vec4 LH=textureLod(lahanT,uv+(vec2(fb(P/2.6),fb(P/2.6+40.))-.5)*2.2/${UK}.,0.);vec3 n0=vec3(textureLod(normalT,uv,0.).rg*2.-1.,0.).xzy;n0.y=sqrt(max(1.-dot(n0.xz,n0.xz),.04));vec2 m4=textureLod(normalT,uv,4.).rg*2.-1.,q4=uv*${N}.-.5;ivec2 i4=ivec2(floor(q4));q4-=floor(q4);
  float y4=mix(mix(texelFetch(tinggiT,clamp(i4,ivec2(0),ivec2(${N - 1})),0).r,texelFetch(tinggiT,clamp(i4+ivec2(1,0),ivec2(0),ivec2(${N - 1})),0).r,q4.x),mix(texelFetch(tinggiT,clamp(i4+ivec2(0,1),ivec2(0),ivec2(${N - 1})),0).r,texelFetch(tinggiT,clamp(i4+1,ivec2(0),ivec2(${N - 1})),0).r,q4.x),q4.y);vec2 PL=lerengP(P,m4,y4,fb(P/5.)-.5);
  if(kv>.01&&LH.r+LH.g+LH.b<.98)c=lahan(c,uv,PL,kv*.94,jt);float bl=1.-sm;if(LH.g>.02)c=mix(c,alangan(PL),smoothstep(.2,.7,LH.g)*bl);if(LH.b>.02)c=mix(c,lantaiHutan(PL),smoothstep(.2,.7,LH.b)*bl);if(LH.r>.02)c=mix(c,kebun(P,texelFetch(lahanT,ivec2(uv*${N}.),0).a,n0),smoothstep(.35,.65,LH.r)*bl);
${
  w.gundulan
    ? `{vec3 f1=textureLod(fotoT,uv+(vec2(fb(P/1.9),fb(P/1.9+40.))-.5)*2.6/${UK}.,1.).rgb;float gu=smoothstep(.035,.06,f1.r-f1.g)*(1.-smoothstep(.035,.055,f1.g-f1.b))*bl*(1.-smoothstep(.0,.5,K.g)),lu=dot(f1,vec3(.3,.6,.1)),q1=fb(P/7.+5.),q2=fb(P/1.4+17.),q3=nd(P/.34);
   if(gu>.01){vec3 t=mix(${vg(w.gundulan)},vec3(.655,.537,.472),smoothstep(.47,.56,lu))*(.80+.22*q1+.16*q2+.10*q3);t=mix(t,vec3(.60,.56,.50),step(.965,ak(floor(P/.22)))*.6);vec4 k=rumpun(P+5.3,1.8,.22);t*=1.-.3*k.z*(1.-k.x);t=mix(t,vec3(.36,.36,.20)*(.9+.3*k.y),k.x*.7*smoothstep(.5,.62,q1));c=mix(c,t,gu);}}`
    : ''
}
  vec3 n1=vec3(textureLod(normalT,uv,1.).rg*2.-1.,0.).xzy;n1.y=sqrt(max(1.-dot(n1.xz,n1.xz),.04));c*=mix(1.,clamp((max(dot(n1,surya),0.)+.36)/(surya.y+.36),.80,1.40),.7*bl)*mix(vec3(1.),vec3(1.50,1.42,1.22),smoothstep(.55,.15,dot(n1,surya))*(1.-LH.r)*bl);`
     : 'if(kv>.01)c=lahan(c,uv,P,kv*.94,jt);'
 }
 if(sw>.01){vec3 s=W.rgb;vec4 E=W.a<.2?(textureLod(butirT,P/11.,4.)-.5)*2.:vec4(0.);float J=W.a*4.+E.a*.16;pem=1.-smoothstep(.27,.58,J);
  s=mix(s,kakiPematang(s,D,0.),(1.-smoothstep(.56,1.03,J))*.3);s=mix(s,pematang(s,smoothstep(-.35,.5,bercak*.8+E.a),D,E),pem*.55);c=mix(c,s,sm);A.xy*=1.-pem;}
 c*=ragamSawah(A,L,sm,pem);float genang=A.x*smoothstep(-.06,.26,A.x-.42+(L.a-.5)*.9);
 gl_FragColor=vec4(c,max(A.w*step(.01,A.w),sm*.3+.5*min(genang,1.)*step(.01,sm)));}`;
  const PANGGANG = panggangGL(null),
    siapkanPanggang = (engine, w = null) => {
      const W = new B.EffectWrapper({
          engine,
          name: 'tanahPanggang',
          useShaderStore: false,
          fragmentShader: w ? panggangGL(w) : PANGGANG,
          uniformNames: ['scale', 'halaman', 'surya'],
          samplerNames: [
            'fotoT',
            'kelasA',
            'kelasB',
            'butirT',
            'warnaT',
            'halamanT',
            ...(w ? ['lahanT', 'normalT', 'tinggiT'] : []),
          ],
        }),
        siap = new Promise((ok, no) => {
          W.effect.onErrorObservable.add(() =>
            no(Error('tanah panggang: ' + W.effect.getCompilationError())),
          );
          W.effect.executeWhenCompiled(() => ok(W));
        });
      siap.catch(() => {});
      return siap;
    };
  function panggang(engine, scene, W, tekstur, halaman, surya) {
    const C = B.Constants,
      n = tekstur.fotoT.getSize().width / (window.Mutu && Mutu.p.hp ? 2 : 1),
      sasar = engine.createRenderTargetTexture(
        { width: n, height: n },
        {
          generateMipMaps: true,
          generateDepthBuffer: false,
          type: C.TEXTURETYPE_UNSIGNED_BYTE,
          format: C.TEXTUREFORMAT_RGBA,
          samplingMode: B.Texture.TRILINEAR_SAMPLINGMODE,
          label: 'tanah',
        },
      ),
      R = new B.EffectRenderer(engine);
    engine.bindFramebuffer(sasar, 0, undefined, undefined, true);
    engine.setAlphaMode(C.ALPHA_DISABLE);
    engine.depthCullingState.depthTest = false;
    engine.depthCullingState.depthMask = false;
    engine.depthCullingState.cull = false;
    engine.enableEffect(W._drawWrapper);
    R.bindBuffers(W.effect);
    W.effect.setFloat2('scale', 1, 1);
    W.effect.setVector4('halaman', halaman);
    W.effect.setFloat3('surya', ...surya);
    for (const k in tekstur) W.effect.setTexture(k, tekstur[k]);
    engine._gl.viewport(0, 0, n, n);
    R.draw();
    engine.unBindFramebuffer(sasar);
    engine._viewportCached && (engine._viewportCached.x = -1);
    engine.wipeCaches(true);
    W.dispose();
    R.dispose();
    return new B.BaseTexture(scene, sasar.texture);
  }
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

  // ---------- bahan yang dihitung sekali saat pasang ----------
  const acak = s => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  function derau(n, f0, oktaf, turun, benih) {
    // derau halus yang bersambung di tepi, n x n
    const h = new Float32Array(n * n),
      r = acak(benih);
    let kuat = 1;
    for (let o = 0, f = f0; o < oktaf; o++, f *= 2, kuat *= turun) {
      const g = new Float32Array(f * f),
        i0 = new Int32Array(n),
        i1 = new Int32Array(n),
        w = new Float32Array(n);
      for (let i = 0; i < g.length; i++) g[i] = r() * 2 - 1;
      for (let i = 0; i < n; i++) {
        const q = (i * f) / n,
          k = Math.floor(q),
          t = q - k;
        i0[i] = k % f;
        i1[i] = (k + 1) % f;
        w[i] = t * t * (3 - 2 * t);
      }
      for (let y = 0, k = 0; y < n; y++) {
        const a = i0[y] * f,
          b = i1[y] * f,
          t = w[y];
        for (let x = 0; x < n; x++, k++) {
          const p = i0[x],
            q = i1[x],
            s = w[x],
            u = g[a + p] + (g[a + q] - g[a + p]) * s,
            l = g[b + p] + (g[b + q] - g[b + p]) * s;
          h[k] += (u + (l - u) * t) * kuat;
        }
      }
    }
    return h;
  }
  function kemas(A, kanal, data, sebar) {
    // rata-rata tepat .5 dan sebaran tetap, supaya warna foto dari jauh tidak berubah
    let m = 0,
      s = 0;
    for (const v of A) m += v;
    m /= A.length;
    for (const v of A) s += (v - m) ** 2;
    s = Math.sqrt(s / A.length) || 1;
    let e = 0;
    for (let i = 0; i < A.length; i++) {
      A[i] = Math.max(0, Math.min(1, 0.5 + ((A[i] - m) / s) * sebar));
      e += A[i] - 0.5;
    }
    e /= A.length;
    for (let i = 0, j = kanal; i < A.length; i++, j += 4)
      data[j] = Math.max(0, Math.min(255, Math.round((A[i] - e) * 255)));
  }
  function butir(sun, n = 1024) {
    // rincian 4,6 m per ulangan, sudah disinari dari arah matahari
    const D = new Uint8Array(n * n * 4),
      r = acak(11),
      M = n - 1,
      sx = sun[0],
      sy = sun[1],
      sz = sun[2],
      R = new Float32Array(n * n).fill(0.2),
      K = new Float32Array(n * n).fill(0.12),
      low = derau(n, 5, 6, 0.55, 3);
    // rumput: rumpun helai menyebar dari tengah, tiap helai membawa bayangan tipis
    for (let t = 0; t < 2600; t++) {
      const cx = r() * n,
        cy = r() * n,
        a0 = r() * 6.283,
        besar = 0.5 + r() * 0.8,
        v0 = 0.45 + r() * 0.45,
        nh = (12 + r() * 14) | 0;
      for (let h = 0; h < nh; h++) {
        const a = a0 + h * 2.4 + r(),
          L = (14 + r() * 26) * besar,
          dx = Math.cos(a),
          dy = Math.sin(a),
          l = (r() - 0.5) * 0.03,
          x0 = cx + (r() - 0.5) * 16,
          y0 = cy + (r() - 0.5) * 16,
          v = v0 + r() * 0.3,
          w = r() < 0.5 ? 1 : 2;
        for (let q = 0; q < 2; q++)
          for (let s = 0; s < L; s++) {
            const u = s / L,
              b = l * s * s,
              x = x0 + dx * s - dy * b - (q ? 0 : sx * 5 * u),
              y = y0 + dy * s + dx * b - (q ? 0 : sz * 5 * u),
              c = q ? v * (0.5 + 0.6 * u) : -1;
            for (let k = 0; k < w; k++) {
              const j = (((y + k * dx) | 0) & M) * n + (((x - k * dy) | 0) & M);
              if (q) R[j] = c;
              else R[j] *= 0.82;
            }
          }
      }
    }
    // kerikil: batu bulat tidak rata, terang di sisi matahari, celah gelap
    for (let t = 0; t < 15000; t++) {
      const cx = r() * n,
        cy = r() * n,
        q = 3.2 + r() * r() * 6.5,
        p1 = r() * 6.28,
        p2 = r() * 6.28,
        v = 0.6 + r() * 0.5,
        m = Math.ceil(q * 1.25);
      for (let y = -m; y <= m; y++)
        for (let x = -m; x <= m; x++) {
          const a = Math.atan2(y, x),
            e = Math.hypot(x, y) / (q * (1 + 0.13 * Math.cos(2 * a + p1) + 0.09 * Math.cos(3 * a + p2)));
          if (e >= 1) continue;
          const z = Math.sqrt(1 - e * e),
            l = Math.max(0, (x / q) * sx * 0.8 + z * sy + (y / q) * sz * 0.8);
          K[(((cy + y) | 0) & M) * n + (((cx + x) | 0) & M)] = v * (0.3 + 0.75 * l) * (e > 0.86 ? 0.7 : 1);
        }
    }
    // tanah: gumpalan halus yang disinari miring
    const h = derau(n, 16, 6, 0.62, 5),
      T = new Float32Array(n * n),
      ox = Math.round(sx * 4),
      oz = Math.round(sz * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = y * n + x;
        T[i] = h[i] - h[((y + oz) & M) * n + ((x + ox) & M)] + 0.16 * h[i];
      }
    kemas(R, 0, D, 0.2);
    kemas(K, 1, D, 0.2);
    kemas(T, 2, D, 0.17);
    kemas(low, 3, D, 0.2);
    return D;
  }
  function padiRumpun(n = 2048) {
    // rumpun padi dilihat dari atas, digambar dengan kanvas. x = searah baris, tengah baris di kelipatan n/24
    const r = acak(41),
      px = n / PETAK_PADI[0],
      sb = n / PETAK_PADI[1],
      sr = n / RUMPUN,
      K = [0, 1].map(() => {
        const k = document.createElement('canvas');
        k.width = k.height = n;
        const x = k.getContext('2d');
        x.lineCap = 'round';
        return x;
      }),
      [M, R] = K;
    M.fillStyle = '#000';
    M.fillRect(0, 0, n, n);
    R.fillStyle = '#404040';
    R.fillRect(0, 0, n, n);
    const helai = (x, X, Y, a, p, l, w, t) => {
      const dx = Math.cos(a) * p * 1.25,
        dy = Math.sin(a) * p * 0.72;
      p *= 1.3;
      x.strokeStyle = w;
      x.lineWidth = (t * n) / 2048;
      for (const ox of X + p > n ? [0, -n] : X < p ? [0, n] : [0])
        for (const oy of Y + p > n ? [0, -n] : Y < p ? [0, n] : [0]) {
          x.beginPath();
          x.moveTo(X + ox, Y + oy);
          x.quadraticCurveTo(
            X + ox + dx * 0.5 - dy * l,
            Y + oy + dy * 0.5 + dx * l,
            X + ox + dx,
            Y + oy + dy,
          );
          x.stroke();
        }
    };
    for (let b = 0; b < PETAK_PADI[1]; b++)
      for (let i = 0; i < RUMPUN; i++) {
        const X = (i * sr + (r() - 0.5) * 0.15 * px + n) % n,
          Y = (b * sb + (r() - 0.5) * 0.07 * px + n) % n,
          s = r() < 0.05 ? 0 : 0.6 + r() * 0.65;
        if (s) {
          for (let h = 0; h < 5; h++)
            helai(
              M,
              X,
              Y,
              r() * 6.283,
              (0.015 + r() * 0.02) * px * s,
              0,
              `rgb(255,${(70 + r() * 50) | 0},0)`,
              5,
            );
          for (let h = 0, m = (11 + r() * 8) | 0; h < m; h++)
            helai(
              M,
              X,
              Y,
              h * 2.4 + r(),
              (0.05 + r() * 0.085) * px * s,
              (r() - 0.5) * 0.5,
              `rgb(255,${(120 + r() * 135) | 0},0)`,
              1.4 + r() * 1.4,
            );
        }
        for (let h = 0; h < 20; h++) {
          const v = (90 + r() * 165) | 0;
          helai(
            R,
            X,
            Y,
            h * 2.4 + r(),
            (0.06 + r() * 0.1) * px,
            (r() - 0.5) * 0.5,
            `rgb(${v},${v},${v})`,
            1.6 + r() * 1.8,
          );
        }
      }
    R.globalCompositeOperation = 'multiply';
    R.fillStyle = '#00f';
    R.fillRect(0, 0, n, n);
    M.globalCompositeOperation = 'lighter';
    M.drawImage(R.canvas, 0, 0);
    R.canvas.width = R.canvas.height = 256;
    R.imageSmoothingQuality = 'high';
    R.drawImage(M.canvas, 0, 0, 256, 256);
    const d = R.getImageData(0, 0, 256, 256).data,
      m = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) m[k] += d[i + k] / 255 / 65536;
    return { kanvas: M.canvas, rata: m };
  }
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
  function halus(A, n, kali = 1) {
    // saring 1-2-1 dua arah
    const t = new Float32Array(n * n);
    while (kali--) {
      for (let y = 0; y < n; y++) {
        const o = y * n;
        for (let x = 0; x < n; x++)
          t[o + x] = (A[o + (x ? x - 1 : 0)] + 2 * A[o + x] + A[o + (x < n - 1 ? x + 1 : x)]) * 0.25;
      }
      for (let y = 0; y < n; y++) {
        const o = y * n,
          a = (y ? y - 1 : 0) * n,
          b = (y < n - 1 ? y + 1 : y) * n;
        for (let x = 0; x < n; x++) A[o + x] = (t[a + x] + 2 * t[o + x] + t[b + x]) * 0.25;
      }
    }
    return A;
  }
  function topeng(kelas, petak, H, basah, wil, lapang, nk) {
    const n2 = N * N,
      F = () => new Float32Array(n2),
      a = [F(), F(), F(), F()],
      b = [F(), F(), F(), F()],
      sw = F(),
      liar = F(),
      P = new Uint8Array(n2 * 4),
      KA = new Uint8Array(n2 * 4),
      KB = new Uint8Array(n2 * 4),
      NT = new Uint8Array(n2 * 4);
    for (let i = 0, j = 0; i < n2; i++, j += 4) {
      const k = kelas[i],
        R = petak[j];
      P[j] = R;
      P[j + 1] = petak[j + 1];
      P[j + 2] = petak[j + 2];
      if (wil[i]) {
        a[0][i] = basah[i];
        a[1][i] = 1 - basah[i];
      } else if (k === 1) a[2][i] = 1;
      if (k === 1) {
        b[2][i] = R / 255;
        sw[i] = 1;
        liar[i] = petak[j + 2] / 255;
        P[j + 3] = 255;
      } else if (wil[i]);
      else if (k === 2 || k === 3 || k === 4) {
        a[2][i] = 1;
      } else if (k === 8) a[3][i] = 1;
      else if (k === 5) b[0][i] = 1;
      else if (k === 6) b[1][i] = 1;
    }
    b[3].set(lapang);
    [...a, ...b, sw, liar].forEach(A => halus(A, N));
    for (let y = 0, i = 0, j = 0; y < N; y++)
      for (let x = 0; x < N; x++, i++, j += 4) {
        const s = Math.max(sw[i], 0.02);
        for (let k = 0; k < 4; k++) {
          KA[j + k] = a[k][i] * 255 + 0.5;
          KB[j + k] =
            (k === 2
              ? Math.min(1, b[2][i] / s)
              : k === 3 && sw[i] > 0.02
                ? Math.min(1, liar[i] / s)
                : b[k][i]) *
              255 +
            0.5;
        }
        const l = H[y * N + (x ? x - 1 : 0)],
          r = H[y * N + (x < N - 1 ? x + 1 : x)],
          u = H[(y ? y - 1 : 0) * N + x],
          d = H[(y < N - 1 ? y + 1 : y) * N + x],
          nx = (l - r) / (2 * SEL),
          nz = (u - d) / (2 * SEL),
          q = 1 / Math.sqrt(1 + nx * nx + nz * nz);
        NT[j] = (nx * q * 0.5 + 0.5) * 255 + 0.5;
        NT[j + 1] = (nz * q * 0.5 + 0.5) * 255 + 0.5;
        NT[j + 2] =
          Math.max(0, Math.min(1, wil[i] ? nk[i] * 2 : 0.25 + (l + r + u + d - 4 * H[i]) * 0.7)) * 255;
        NT[j + 3] = Math.min(1, liar[i] / s) * 255;
      }
    return { P, KA, KB, NT, sw };
  }
  // Warna sawah dari kelas dan petak saja, supaya petak tetap jelas dengan foto apa pun. Tiap petak satu warna (zaitun, hijau, cokelat, berair), pematang tipis di batas antar petak.
  // Pita pematang di kelas.png lebarnya 1 sampai 6 m dan bertangga, jadi di sini dirapikan: batas petak dihaluskan di bawah ukuran sel, tiap petak dibuat rata air, pematang dan tebingnya dibentuk ulang. H, kelas, dan petak diubah di tempat,
  // jadi T.tinggi, T.kelas, padi 3D, dan gambar tetap cocok satu sama lain.
  const LEBAR = 0.41; // setengah lebar pematang (m)
  // Dua babak: bentuk petak, tinggi tanah, dan jarak ke pematang dihitung selagi foto tanah masih diunduh; warnanya menyusul begitu fotonya datang (yield)
  function* lukisSawah(kelas, petak, H, sun, NW, lum, cerah) {
    // lum = lahan.lumpur di paket: warna petak yang baru dibajak (tanpa itu warnanya seperti semula). cerah = lahan.cerah: { warna, pematang, lebar } untuk petak yang ratanya (R kelas petak) di atas .68

    const n2 = N * N,
      no = new Int32Array(n2),
      basah = new Float32Array(n2),
      J = new Float32Array(n2).fill(99),
      st = new Int32Array(n2),
      wil = new Uint8Array(n2),
      P = [[0, 0, 0, 0, 1e9, 0, 0]],
      ac = (a, b) => {
        let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 77, 0xc2b2ae35);
        t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
        return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
      };
    for (let i = 0, id = 0; i < n2; i++) {
      if (kelas[i] !== 1 || no[i]) continue;
      id++;
      let a = 0,
        b = 1,
        t = 0;
      st[0] = i;
      no[i] = id; // satu petak = titik sawah yang bersambungan
      while (a < b) {
        const k = st[a++],
          x = k % N,
          j = k * 4;
        t += petak[j];
        for (const q of [x ? k - 1 : -1, x < N - 1 ? k + 1 : -1, k - N, k + N])
          if (q >= 0 && q < n2 && kelas[q] === 1 && !no[q]) {
            no[q] = id;
            st[b++] = q;
          }
      }
      const h = [];
      for (let k = 0, l = Math.max(1, b >> 6); k < b; k += l) h.push(H[st[k]]);
      h.sort((a, b) => a - b);
      P.push([0, 0, 0, 0, b, h[h.length >> 1], st[b >> 1], t]);
    } // tinggi air = tinggi tengah petak
    const asal = no.slice(),
      pA = new Int32Array(n2);
    // petak terdekat merambat ke pita pematang
    const Q = new Float32Array(n2);
    for (let i = 0; i < n2; i++) {
      if (P[no[i]][4] < 34) no[i] = 0;
      Q[i] = no[i] ? 0 : 1e6;
    }
    const sapu = petakSaja => {
      for (let arah = 0; arah < 2; arah++)
        for (let k = 0; k < n2; k++) {
          const i = arah ? n2 - 1 - k : k,
            x = i % N,
            y = (i / N) | 0,
            s = arah ? 1 : -1,
            x1 = x + s,
            y1 = y + s;
          const c = (q, w) => {
            if (!petakSaja) {
              if (J[q] + w < J[i]) J[i] = J[q] + w;
            } else if (Q[q] + w < Q[i]) {
              Q[i] = Q[q] + w;
              no[i] = no[q];
            }
          };
          if (x1 >= 0 && x1 < N) c(i + s, 1);
          if (y1 >= 0 && y1 < N) {
            c(i + s * N, 1);
            if (x1 >= 0 && x1 < N) c(i + s * N + s, 1.414);
            if (x - s >= 0 && x - s < N) c(i + s * N - s, 1.414);
          }
        }
    };
    sapu(true);
    const ik = new Int32Array(n2);
    for (let i = 0; i < n2; i++) {
      ik[i] = no[i] && (Q[i] === 0 || (Q[i] < 7 && (kelas[i] === 2 || kelas[i] === 1))) ? no[i] : 0;
      wil[i] = ik[i] ? 1 : 0;
    }
    for (let y = 0, i = 0; y < N; y++)
      for (let x = 0; x < N; x++, i++)
        if ((x < N - 1 && ik[i + 1] !== ik[i]) || (y < N - 1 && ik[i + N] !== ik[i])) J[i] = 0;
    sapu(false);
    // jarak halus ke batas petak: tiap petak dikaburkan lebar 1,1 sel, batasnya di tempat dua petak terkuat sama kuat, selisihnya diubah kembali jadi meter. Hasil: M = [meter, petak ini, petak seberang]
    const RB = 3,
      SG = 1.1,
      bb = new Float64Array(16),
      nm = new Int32Array(16),
      M = [4, 0, 0];
    const tepi = (u, v, jauh = 5) => {
      const x0 = Math.max(0, Math.min(N - 1, Math.round(u))),
        y0 = Math.max(0, Math.min(N - 1, Math.round(v))),
        c = ik[y0 * N + x0];
      M[0] = 4;
      M[1] = M[2] = c;
      if (J[y0 * N + x0] > jauh) return;
      let n = 0,
        s = 0;
      for (let y = Math.max(0, y0 - RB); y <= Math.min(N - 1, y0 + RB); y++)
        for (let x = Math.max(0, x0 - RB); x <= Math.min(N - 1, x0 + RB); x++) {
          const l = ik[y * N + x],
            w = GX[Math.min(1023, (((x - u) * (x - u) + (y - v) * (y - v)) * 40) | 0)];
          let k = 0;
          while (k < n && nm[k] !== l) k++;
          if (k === n) {
            if (n > 15) continue;
            nm[n] = l;
            bb[n++] = 0;
          }
          bb[k] += w;
          s += w;
        }
      let a = 0,
        b = -1;
      for (let k = 1; k < n; k++)
        if (bb[k] > bb[a]) {
          b = a;
          a = k;
        } else if (b < 0 || bb[k] > bb[b]) b = k;
      M[1] = nm[a];
      if (b < 0) return;
      M[2] = nm[b];
      const d = (bb[a] - bb[b]) / s;
      if (d > 0.985) return;
      const q = Math.log(1 - d * d),
        t = 4.3307 + q / 2;
      M[0] = SG * 1.4142 * Math.sqrt(Math.sqrt(t * t - q / 0.147) - t) * SEL;
    };
    const GX = Float64Array.from({ length: 1024 }, (_, i) => Math.exp(-(i + 0.5) / 40 / (2 * SG * SG))),
      hl = (a, b, x) => {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
      };
    const d1 = derau(N, 48, 4, 0.6, 61),
      d2 = derau(N, 160, 3, 0.7, 62);
    // tanah: petak rata, pematang setinggi 16 sampai 26 cm di atas petak yang lebih tinggi, tebing turun ke petak yang lebih rendah
    for (let y = 0, i = 0; y < N; y++)
      for (let x = 0; x < N; x++, i++) {
        if (!ik[i]) continue;
        tepi(x, y);
        const a = M[1] || ik[i],
          p = P[a],
          l = p[5],
          j = p[6] * 4;
        if (!M[2]) {
          const t = hl(0.3, 2, M[0]);
          H[i] += (l - H[i]) * t;
        } else {
          const o = P[M[2]][5];
          H[i] =
            Math.abs(l - o) > 3
              ? H[i]
              : l +
                (Math.max(l, o) + 0.16 + 0.1 * ac(Math.min(a, M[2]), Math.max(a, M[2])) - l) *
                  (1 - hl(0.15, 1.02, M[0]));
        }
        const t = M[0] < 0.8 ? 2 : 1;
        if (t === 1 && kelas[i] !== 1) {
          petak[i * 4] = petak[j];
          petak[i * 4 + 1] = petak[j + 1];
          petak[i * 4 + 2] = petak[j + 2];
        }
        kelas[i] = t;
        pA[i] = a;
      }
    const arah = arahDominan(
        halus(
          Float32Array.from(kelas, k => (k === 1 ? 1 : 0)),
          N,
        ),
      ),
      ca = Math.cos(arah),
      sa = Math.sin(arah),
      d3 = derau(512, 72, 4, 0.85, 63),
      TAU = 6.2832;
    const RG = P.map((p, i) => {
      const X = (p[6] % N) * SEL,
        Z = ((p[6] / N) | 0) * SEL,
        u = ac(i, 11);
      return [
        TAU / (2.1 + 0.9 * u),
        TAU / (6 + 6 * ac(i, 12)),
        X * ca + Z * sa,
        ac(i, 13) < 0.34 ? 1 : 0,
        u,
        ac(i, 14) * TAU,
        0.5 + ac(i, 15),
      ];
    }); // per petak: jarak larikan, jarak lintasan bajak, tengah petak, ada bekas roda atau tidak
    const nk = new Float32Array(n2);
    for (let i = 0; i < n2; i++) if (ik[i]) nk[i] = Math.max(0, H[i] - P[no[i]][5]);
    const L = new Float32Array(n2),
      sx = Math.sign(sun[0]) * (Math.abs(sun[0]) > 0.2 ? 1 : 0),
      sy = Math.sign(sun[2]) * (Math.abs(sun[2]) > 0.2 ? 1 : 0);
    for (let y = 1; y < N - 1; y++)
      for (let x = 1; x < N - 1; x++) {
        const i = y * N + x,
          nx = (H[i - 1] - H[i + 1]) / (2 * SEL),
          nz = (H[i - N] - H[i + N]) / (2 * SEL),
          l = (nx * sun[0] + sun[1] + nz * sun[2]) / Math.sqrt(1 + nx * nx + nz * nz) / sun[1];
        L[i] = 0.8 * (Math.max(0.3, Math.min(1.4, l)) - 1);
      }
    const D = new Uint8Array(NW * NW * 4),
      sk = N / NW,
      JT = new Float32Array(NW * NW).fill(5),
      LB = new Int32Array(NW * NW);
    const dekat = (x, y) => Math.min(N - 1, ((y + 0.5) * sk) | 0) * N + Math.min(N - 1, ((x + 0.5) * sk) | 0);
    for (let y = 0, k = 0; y < NW; y++)
      for (let x = 0; x < NW; x++, k++) {
        const i = dekat(x, y);
        if (Q[i] > 12) continue;
        tepi((x + 0.5) * sk - 0.5, (y + 0.5) * sk - 0.5, 3);
        JT[k] = M[0];
        LB[k] = M[1] || M[2] || no[i];
      }
    const foto = yield,
      HJ = new Float64Array(P.length);
    for (let i = 0, j = 0; i < n2; i++, j += 4)
      if (asal[i]) HJ[asal[i]] += foto[j + 1] - Math.max(foto[j], foto[j + 2]);
    for (let id = 1; id < P.length; id++) {
      const p = P[id],
        b = p[4];
      let t = p[7],
        hj = HJ[id];
      t /= b * 255;
      hj /= b * 255;
      const u = ac(id, 1),
        r = ac(id, 2),
        g = ac(id, 3),
        rapat = hj > 0.13 && t > 0.3,
        bs = rapat ? 0 : t < 0.32 ? 0.65 + 0.35 * u : u < 0.16 ? 0.55 + 2.5 * u : u < 0.5 ? 0.28 : 0.05,
        T = 1 + (r - 0.5) * 0.26,
        w2 = ac(id, 5);
      let c = rapat
        ? [0.285 + 0.06 * w2, 0.42 + 0.03 * g, 0.14 + 0.03 * g]
        : [0.37 + 0.05 * g, 0.45 - 0.01 * g, 0.165 + 0.05 * g];
      if (!rapat && g < 0.3) c = [0.31, 0.45, 0.14];
      else if (!rapat && w2 > 0.84) c = [0.46, 0.47, 0.18];
      else if (!rapat && w2 < 0.1) c = [0.45, 0.45, 0.235];
      const air = r < 0.5 ? [0.45, 0.445, 0.32] : [0.43, 0.455, 0.3];
      c = c.map((v, k) => {
        v += (air[k] - v) * Math.min(1, bs * 1.15);
        if (!rapat) v += ([0.385, 0.455, 0.19][k] - v) * 0.15;
        return v * 1.1 * (1 + (T - 1) * 0.8);
      });
      let bs1 = bs;
      if (lum && t < 0.36) {
        const j = t < 0.12 ? 0 : t < 0.25 ? 1 : 2;
        bs1 = [1, 0.5, 0.04][j];
        c = [
          [0.4, 0.385, 0.33],
          [0.44, 0.37, 0.29],
          [0.48, 0.4, 0.25],
        ][j].map(v => v * (0.88 + 0.24 * g));
      } // berair, lumpur, atau jerami kering
      if (cerah && t > 0.68) {
        const w = cerah.warna,
          v = w[Math.min(w.length - 1, (u * w.length) | 0)];
        c = v.map(q => q * (0.94 + 0.12 * g));
        bs1 = 0.03;
        p[8] = 1;
      }
      p[0] = c[0];
      p[1] = c[1];
      p[2] = c[2];
      p[3] = bs1;
    }
    for (let i = 0; i < n2; i++)
      if (ik[i]) {
        const p = P[pA[i]];
        basah[i] =
          p[3] > 0.1
            ? Math.max(
                0.04,
                Math.min(
                  1,
                  p[3] -
                    hl(0.05, 0.75, d1[i] + d2[i] * 0.3) * 0.4 +
                    hl(0.05, 0.75, -d1[i] - d2[i] * 0.3) * 0.25,
                ),
              )
            : p[3];
      } // air tidak rata: ada bagian yang kering dan yang tergenang
    const KUN = [0.42, 0.45, 0.19],
      LUM = lum || [0.4, 0.4, 0.25],
      GER = [0.3, 0.41, 0.13, 0.42, 0.42, 0.18],
      PMA = [0.4, 0.455, 0.21],
      PMB = [0.14, 0.08, 0.11];
    const LB1 = LEBAR + (lum ? 0.15 : 0),
      o = sy * NW + sx,
      lo = (Math.hypot(sx, sy) * 2 * UK) / NW || 1;
    for (let y = 0, j = 0, q = 0; y < NW; y++) {
      const v = Math.max(0, Math.min(N - 1.001, (y + 0.5) * sk - 0.5)),
        y0 = v | 0,
        fy = v - y0;
      for (let x = 0; x < NW; x++, j += 4, q++) {
        const lb = LB[q];
        if (!lb) {
          D[j] = 100;
          D[j + 1] = 108;
          D[j + 2] = 55;
          D[j + 3] = 255;
          continue;
        }
        const u = Math.max(0, Math.min(N - 1.001, (x + 0.5) * sk - 0.5)),
          x0 = u | 0,
          fx = u - x0,
          i = y0 * N + x0,
          a = (1 - fx) * (1 - fy),
          b = fx * (1 - fy),
          c = (1 - fx) * fy,
          d = fx * fy,
          f = A => A[i] * a + A[i + 1] * b + A[i + N] * c + A[i + N + 1] * d,
          W = P[lb],
          e = f(d1),
          h = f(d2),
          naik = f(H) - W[5];
        let jr = JT[q];
        if (naik > 0.3 && jr < 3) jr = Math.min(jr, Math.max(0, LEBAR + (0.36 - naik) * 1.6)); // tebing teras ikut berumput sampai kakinya
        const mt = q > NW && q < NW * NW - NW ? Math.max(-1, Math.min(1, (JT[q + o] - JT[q - o]) / lo)) : 0,
          LBR = W[8] ? cerah.lebar : LB1,
          p = hl(LBR + 0.2, LBR - 0.16, jr + h * 0.05),
          kaki = Math.max(0, 1 - Math.abs(jr - LEBAR - 0.2) / 0.28),
          l = 1 + f(L) + p * mt * (mt > 0 ? 0.16 : 0.2) + kaki * Math.min(0, mt) * 0.15; // mt = pematang menghadap matahari atau membelakanginya
        const tb = Math.max(0, Math.min(1, (e * 0.8 + h * 0.35 - 0.18) * 1.6)) * 0.5,
          lp = 1 + h * 0.06 + e * 0.07,
          kr = hl(0.25, 0.95, 0.5 + e * 0.6 + h * 0.5); // tb = gerombol hijau dalam petak, p = pematang, kaki = lumpur basah, kr = kering
        // ragam petak: larikan tanam, lintasan bajak, bercak tumbuh, tepi lebih subur, bekas roda, dan lumpur basah tipis. Semuanya di gambar ini, jadi tidak ada biaya per bingkai
        const G = RG[lb],
          X = ((x + 0.5) * UK) / NW,
          Z = ((y + 0.5) * UK) / NW,
          m3 = d3[(y & 511) * 512 + (x & 511)],
          rx = X * ca + Z * sa + h * 0.5 + e * 0.7,
          rt = Z * ca - X * sa,
          hijau = W[3] < 0.06,
          sb = Math.max(0, 1 - Math.abs(jr - 1.3) / 0.9);
        let rg =
            1 +
            Math.sin(rx * G[0] + G[5]) * (0.045 + 0.05 * hl(-0.4, 0.5, h)) * G[6] +
            Math.sin(rx * G[1]) * 0.035 +
            m3 * 0.07 +
            d2[(((y >> 1) + 377) & 1023) * N + (((x >> 1) + 211) & 1023)] * 0.07 -
            sb * 0.06,
          lm = hl(0.12, 0.6, -e * 0.9 - m3 * 0.35 - h * 0.3) * (hijau ? 0.1 : 0.24);
        if (G[3]) {
          const q = rx - G[2] + Math.sin(rt * 0.045 + G[5]) * 2.2 + Math.sin(rt * 0.017) * 3,
            w = Math.abs(Math.abs(q) - 0.82);
          lm = Math.max(lm, hl(0.62, 0.16, w) * hl(-0.55, 0.1, h + m3 * 0.6) * 0.28);
        }
        const kn = hijau
          ? hl(0.12, 0.6, m3 * 0.35 + d2[((y >> 2) & 1023) * N + ((x >> 2) & 1023)] * 0.9) * 0.22
          : 0; // bagian menguning atau rebah
        const kk = lp * (1 - 0.1 * kaki) * rg,
          tj = Math.max(tb, 0.5 * hl(0.18, 0.6, -e - h * 0.3)) * (W[3] > 0.1 ? (lum ? 0.3 : 0.7) : 0.55),
          c1 = e > 0 ? 0 : 3;
        for (let k = 0; k < 3; k++) {
          let s = W[k] * kk;
          s += (KUN[k] * rg - s) * (W[8] ? 0 : kn);
          s += (LUM[k] - s) * (W[8] ? lm * 0.2 : lm);
          const w = s + (GER[c1 + k] - s) * (W[8] ? tj * 0.3 : tj),
            g = W[8] ? cerah.pematang[k] : PMA[k] + PMB[k] * kr;
          D[j + k] = Math.max(0, Math.min(255, (w + (g - w) * p) * l * 255));
        }
        D[j + 3] = Math.min(255, jr * 63.75);
      }
    }
    return { D, basah, wil, nk, arah };
  }
  // Halaman pabrik: kelas 'lain' yang setinggi lantai pabrik di sekitar bangunan pabrik. Hasil topeng per sel dan kotak [x, z, lebar, panjang] untuk teksturnya
  function cariHalaman(kelas, H, paket) {
    const M = new Float32Array(N * N),
      b = (paket.bangunan || []).find(b => b.jenis === 'pabrik'),
      k = [0, 0, 1, 1],
      bg = [];
    if (!b) return { M, k, bg };
    const sel = v => Math.max(0, Math.min(N - 1, Math.round((v + UK / 2) / SEL - 0.5)));
    let x0 = N,
      x1 = 0,
      z0 = N,
      z1 = 0;
    for (let z = sel(b.z - 160), zz = sel(b.z + 45); z <= zz; z++)
      for (let x = sel(b.x - 40), xx = sel(b.x + b.lebar + 25); x <= xx; x++) {
        const i = z * N + x;
        if ((kelas[i] === 0 || kelas[i] === 7) && Math.abs(H[i] - b.y) < 0.12) {
          M[i] = 1;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (z < z0) z0 = z;
          if (z > z1) z1 = z;
        }
      }
    if (x1 <= x0) return { M, k, bg };
    k[0] = x0 * SEL - UK / 2 - 3;
    k[1] = z0 * SEL - UK / 2 - 3;
    k[2] = (x1 - x0 + 1) * SEL + 6;
    k[3] = (z1 - z0 + 1) * SEL + 6;
    const M2 = (x, z) => {
      x = sel(x);
      z = sel(z);
      return kelas[z * N + x] === 7 ? 1 : 0;
    };
    return { M, k, bg: M2 };
  }
  // Lukisan halaman dari atas: pelat beton berdebu, tambalan, jejak ban, oli, tumpahan semen, retak berumput. Kanal A = rendahnya permukaan (di atas .5 tergenang, sedikit di bawahnya lembap)
  function lukisHalaman([, , lb, pj], gedung, x0, z0, n) {
    const r = acak(77),
      kv = (w, h) => {
        const k = document.createElement('canvas');
        k.width = w;
        k.height = h;
        return k.getContext('2d', { willReadFrequently: true });
      },
      x = kv(n, n),
      a = kv(n >> 2, n >> 2),
      TAU = 6.2832;
    x.setTransform(n / lb, 0, 0, n / pj, 0, 0);
    a.setTransform(n / 4 / lb, 0, 0, n / 4 / pj, 0, 0);
    const w = (c, t) => `rgba(${c.map(v => (v * 255) | 0).join(',')},${t})`,
      noda = (g, X, Y, R, c, t, e = 1, s = 0) => {
        g.save();
        g.translate(X, Y);
        g.rotate(s);
        g.scale(1, e);
        const q = g.createRadialGradient(0, 0, 0, 0, 0, R);
        q.addColorStop(0, w(c, t));
        q.addColorStop(0.55, w(c, t * 0.75));
        q.addColorStop(1, w(c, 0));
        g.fillStyle = q;
        g.beginPath();
        g.arc(0, 0, R, 0, TAU);
        g.fill();
        g.restore();
      };
    x.fillStyle = w([0.645, 0.625, 0.575], 1);
    x.fillRect(0, 0, lb, pj);
    // pelat 6 x 5 m, tiap pelat beda umur; sebagian ditambal beton baru atau aspal
    const PX = 6,
      PY = 5;
    for (let j = 0; j * PY < pj; j++)
      for (let i = 0; i * PX < lb; i++) {
        const u = r(),
          v = (r() - 0.5) * 0.1;
        x.fillStyle = w(
          u < 0.07
            ? [0.7, 0.69, 0.65]
            : u < 0.1
              ? [0.52, 0.51, 0.48]
              : [0.645 + v * 0.7, 0.625 + v * 0.7, 0.575 + v * 0.65],
          u < 0.12 ? 0.55 : 0.7,
        );
        x.fillRect(i * PX, j * PY, PX, PY);
        if (r() < 0.13) {
          x.fillStyle = w(r() < 0.6 ? [0.69, 0.68, 0.64] : [0.5, 0.49, 0.465], 0.6);
          x.fillRect(i * PX + r() * 3, j * PY + r() * 2.5, 1.2 + r() * 2.6, 1 + r() * 2.2);
        }
      }
    x.lineCap = 'round';
    for (let k = 0; k < 2; k++)
      for (let i = 0; i * (k ? PY : PX) < (k ? pj : lb); i++)
        for (let s = 0; s < (k ? lb : pj); s += 2.5) {
          x.strokeStyle =
            r() < 0.16 ? w([0.3, 0.34, 0.16], 0.5 + r() * 0.4) : w([0.27, 0.25, 0.22], 0.2 + r() * 0.4);
          x.lineWidth = 0.05 + r() * 0.06;
          const p = i * (k ? PY : PX),
            d = () => (r() - 0.5) * 0.06;
          x.beginPath();
          if (k) {
            x.moveTo(s, p + d());
            x.lineTo(s + 2.5, p + d());
          } else {
            x.moveTo(p + d(), s);
            x.lineTo(p + d(), s + 2.5);
          }
          x.stroke();
        }
    for (let i = 0; i < 170; i++) {
      let X = r() * lb,
        Y = r() * pj,
        s = r() * TAU;
      x.strokeStyle = w(r() < 0.25 ? [0.29, 0.33, 0.15] : [0.26, 0.24, 0.21], 0.18 + r() * 0.2);
      x.lineWidth = 0.03 + r() * 0.05;
      x.beginPath();
      x.moveTo(X, Y);
      for (let k = 3 + r() * 9; k > 0; k--) {
        s += (r() - 0.5) * 1.3;
        X += Math.cos(s) * 0.7;
        Y += Math.sin(s) * 0.7;
        x.lineTo(X, Y);
      }
      x.stroke();
    }
    // debu tanah kekuningan mengendap berkelompok, tebal di pinggir dan di kaki gedung
    for (let i = 0; i < 420; i++) {
      const X = r() * lb,
        Y = r() * pj,
        t = r();
      noda(
        x,
        X,
        Y,
        3 + r() * 12,
        t < 0.7 ? [0.7, 0.655, 0.55] : t < 0.85 ? [0.58, 0.53, 0.44] : [0.74, 0.72, 0.68],
        0.05 + r() * 0.09,
        0.35 + r() * 0.6,
        r() * 3,
      );
    }
    for (let i = 0; i < 260; i++) {
      const s = r() < 0.5,
        X = s ? r() * lb : r() < 0.5 ? r() * 5 : lb - r() * 5,
        Y = s ? (r() < 0.5 ? r() * 5 : pj - r() * 5) : r() * pj;
      noda(x, X, Y, 2 + r() * 5, r() < 0.35 ? [0.4, 0.44, 0.23] : [0.58, 0.52, 0.41], 0.12 + r() * 0.15);
    }
    for (let j = 0; j < pj; j += 1.5)
      for (let i = 0; i < lb; i += 1.5)
        if (
          !gedung(x0 + i, z0 + j) &&
          (gedung(x0 + i + 2, z0 + j) ||
            gedung(x0 + i - 2, z0 + j) ||
            gedung(x0 + i, z0 + j + 2) ||
            gedung(x0 + i, z0 + j - 2))
        )
          noda(x, i, j, 1.4 + r() * 1.6, [0.44, 0.41, 0.35], 0.07 + r() * 0.09);
    // jalur truk: dari gerbang (sisi selatan) berputar mengelilingi halaman. Tiap lintasan sepasang jejak, banyak yang bertumpuk sehingga jalurnya tampak terpoles
    const J = [
      [
        [0.38, 1.02],
        [0.37, 0.8],
        [0.42, 0.62],
        [0.37, 0.42],
        [0.22, 0.2],
        [0.05, 0.14],
      ],
      [
        [0.38, 1.02],
        [0.4, 0.74],
        [0.56, 0.56],
        [0.62, 0.36],
        [0.86, 0.3],
        [0.8, 0.12],
        [0.4, 0.1],
        [0.2, 0.18],
      ],
      [
        [0.36, 0.95],
        [0.6, 0.9],
        [0.68, 0.74],
        [0.66, 0.55],
        [0.48, 0.5],
        [0.4, 0.66],
      ],
      [
        [0.05, 0.98],
        [0.05, 0.6],
        [0.08, 0.3],
        [0.25, 0.22],
        [0.48, 0.3],
        [0.7, 0.33],
      ],
      [
        [0.05, 0.97],
        [0.3, 0.95],
        [0.6, 0.95],
      ],
    ];
    const kurva = (T, g, tepi) => {
      const p = T.map(q => [q[0] * lb, q[1] * pj]);
      x.beginPath();
      let l = null;
      for (let i = 0; i + 1 < p.length; i++)
        for (let t = 0; t <= 1; t += 0.05) {
          const a = p[Math.max(0, i - 1)],
            b = p[i],
            c = p[i + 1],
            d = p[Math.min(p.length - 1, i + 2)],
            f = k =>
              0.5 *
              (2 * b[k] +
                (c[k] - a[k]) * t +
                (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
                (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
            X = f(0),
            Y = f(1);
          if (l) {
            const dx = X - l[0],
              dy = Y - l[1],
              m = Math.hypot(dx, dy) || 1,
              U = X - (dy / m) * (g + tepi),
              V = Y + (dx / m) * (g + tepi);
            l[2] ? x.lineTo(U, V) : x.moveTo(U, V);
            l[2] = 1;
          }
          l = [X, Y, l ? l[2] : 0];
        }
      x.stroke();
    };
    for (const T of J) {
      x.strokeStyle = w([0.71, 0.66, 0.56], 0.1);
      for (const t of [6.5, 5, 3.5]) {
        x.lineWidth = t;
        kurva(T, 0, 0);
      }
      for (let k = 0; k < 15; k++) {
        const G = T.map(q => [q[0] + (r() - 0.5) * 0.022, q[1] + (r() - 0.5) * 0.026]),
          o = (r() - 0.5) * 2.4,
          gelap = r() < 0.72,
          t = 0.035 + r() * 0.07;
        x.strokeStyle = w(gelap ? [0.23, 0.21, 0.19] : [0.78, 0.73, 0.63], t);
        x.lineWidth = 0.24 + r() * 0.26;
        kurva(G, o, 1);
        kurva(G, o, -1);
      }
    }
    for (let i = 0; i < 90; i++) {
      const X = r() * lb,
        Y = r() * pj,
        s = r() * TAU,
        R = 6 + r() * 12,
        b = 0.5 + r() * 1.3,
        t = 0.04 + r() * 0.09;
      x.strokeStyle = w(r() < 0.7 ? [0.2, 0.185, 0.17] : [0.76, 0.71, 0.61], t);
      x.lineWidth = 0.22 + r() * 0.14;
      for (const d of [-1, 1]) {
        x.beginPath();
        x.arc(X, Y, R + d, s, s + b);
        x.stroke();
      }
    }
    // oli: berkelompok di tempat kendaraan parkir, tetesan berderet, sebagian sudah pudar
    for (let i = 0; i < 34; i++) {
      const X = r() * lb,
        Y = r() * pj,
        m = 2 + r() * 8;
      for (let k = 0; k < m; k++) {
        const u = X + (r() - 0.5) * 13,
          v = Y + (r() - 0.5) * 13,
          t = 0.1 + r() * 0.24;
        noda(x, u, v, 0.15 + r() ** 3 * 1.0, [0.115, 0.105, 0.1], t, 0.55 + r() * 0.45, r() * 3);
        if (r() < 0.4)
          for (let e = 0; e < 7; e++)
            noda(x, u + (r() - 0.5) * 2.2, v + (r() - 0.5) * 2.2, 0.06 + r() * 0.13, [0.13, 0.12, 0.11], 0.3);
      }
    }
    for (let i = 0; i < 26; i++) {
      const X = (0.42 + r() * 0.28) * lb,
        Y = (0.55 + r() * 0.38) * pj;
      for (let k = 0; k < 6; k++)
        noda(
          x,
          X + (r() - 0.5) * 3,
          Y + (r() - 0.5) * 3,
          0.3 + r() * 1.3,
          [0.79, 0.785, 0.76],
          0.3 + r() * 0.3,
          0.6 + r() * 0.4,
          r() * 3,
        );
    } // tumpahan semen di sekitar silo
    // genangan bekas cuci truk: cekungan dangkal bertumpuk
    a.fillStyle = '#000';
    a.fillRect(0, 0, lb, pj);
    a.globalCompositeOperation = 'lighter';
    const G = [
      [0.44, 0.64],
      [0.36, 0.74],
      [0.57, 0.6],
      [0.4, 0.5],
      [0.3, 0.24],
      [0.62, 0.92],
      [0.68, 0.44],
      [0.1, 0.2],
      [0.52, 0.2],
      [0.38, 0.88],
      [0.8, 0.22],
      [0.05, 0.8],
    ];
    for (const [u, v] of G) {
      const X = u * lb,
        Y = v * pj,
        R = 1.6 + r() * 2.8,
        s = r() * 3;
      for (let k = 0; k < 7; k++) {
        const e = (r() - 0.5) * R * 2.6,
          f = (r() - 0.5) * R * 1.1;
        noda(
          a,
          X + e * Math.cos(s) - f * Math.sin(s),
          Y + e * Math.sin(s) + f * Math.cos(s),
          R * (0.6 + r() * 0.7),
          [1, 1, 1],
          0.34,
          0.6 + r() * 0.4,
          s,
        );
      }
    }
    const o = kv(n, n);
    o.imageSmoothingQuality = 'high';
    o.drawImage(a.canvas, 0, 0, n, n);
    const D = x.getImageData(0, 0, n, n).data,
      A = o.getImageData(0, 0, n, n).data,
      d = derau(256, 16, 4, 0.6, 91),
      B1 = new Uint8Array(D.buffer);
    for (let y = 0, i = 0; y < n; y++)
      for (let q = 0; q < n; q++, i += 4) {
        const e = d[(y & 255) * 256 + (q & 255)],
          f = d[((y >> 3) & 255) * 256 + ((q >> 3) & 255)],
          m = 1 + e * 0.045 + f * 0.05;
        B1[i] = Math.min(255, B1[i] * m);
        B1[i + 1] = Math.min(255, B1[i + 1] * m);
        B1[i + 2] = Math.min(255, B1[i + 2] * m);
        B1[i + 3] = Math.max(0, Math.min(255, A[i] * 0.9 + f * 22));
      }
    return B1;
  }
  function awanDerau(n = 512) {
    const D = new Uint8Array(n * n * 4).fill(255);
    [
      [3, 7, 0.56, 101],
      [5, 6, 0.6, 102],
      [2, 5, 0.5, 103],
    ].forEach(([f, o, t, b], i) => kemas(derau(n, f, o, t, b), i, D, 0.2));
    return D;
  }
  function arahDominan(S) {
    // arah tepi petak yang paling banyak; hasil arah hadap (0 = utara) yang sejajar baris
    let c = 0,
      s = 0;
    for (let y = 2; y < N - 2; y++)
      for (let x = 2; x < N - 2; x++) {
        const i = y * N + x,
          gx = S[i + 1] - S[i - 1],
          gz = S[i + N] - S[i - N];
        c += gx * gx - gz * gz;
        s += 2 * gx * gz;
      }
    const g = 0.5 * Math.atan2(s, c) + Math.PI / 2,
      x = Math.cos(g),
      z = Math.sin(g);
    return Math.atan2(x, -z);
  }

  // Dataran di luar peta dilihat dari atas, bersambung tiap DT meter: petak sawah aneka umur, kampung kecil di dalam rumpun pohon, barisan pohon di tepi saluran, dan jalan. RGB = warna / warna dataran / 2 (palet tetap di RUPA), A = tajuk
  function lukisDataran(sun, n = 2048) {
    const m = 1024,
      M = m - 1,
      D = new Uint8Array(n * n * 4),
      A = new Float32Array(n * n),
      q = derau(m, 9, 5, 0.6, 701),
      al = derau(m, 4, 4, 0.42, 702),
      jl = derau(m, 3, 3, 0.35, 703),
      h = derau(m, 72, 4, 0.72, 704),
      wa = derau(m, 9, 3, 0.5, 705),
      sb = derau(m, 11, 4, 0.6, 706),
      ds = derau(m, 13, 2, 0.5, 708),
      s = DT / n,
      mt = DT / m;
    const hl = (a, b, x) => {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
      },
      ac = (a, b) => {
        let t = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 77, 0xc2b2ae35);
        t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
        return ((t ^ (t >>> 13)) >>> 0) / 4294967296;
      };
    const urut = Float32Array.from({ length: 4096 }, (_, i) => q[(i * 255) % (m * m)]).sort(),
      amb = urut[3230]; // sekitar 21% tertutup rumpun pohon dan kampung
    const f = (T, x, y) => {
      x = (x * m) / n - 0.5 + m;
      y = (y * m) / n - 0.5 + m;
      const i = x | 0,
        j = y | 0,
        u = x - i,
        v = y - j,
        a = (j & M) * m,
        b = ((j + 1) & M) * m,
        k = i & M,
        l = (i + 1) & M;
      return (T[a + k] * (1 - u) + T[a + l] * u) * (1 - v) + (T[b + k] * (1 - u) + T[b + l] * u) * v;
    };
    const garis = (T, x, y, t) => {
      const e = (1.5 * n) / m,
        a = f(T, x + e, y) - f(T, x - e, y),
        b = f(T, x, y + e) - f(T, x, y - e);
      return Math.abs(t) / Math.max(Math.hypot(a, b) / (3 * mt), 1e-5);
    }; // jarak (m) ke garis nol
    const PAL = [
        [0.98, 1.06, 0.92],
        [1.06, 1.09, 0.94],
        [1.22, 1.1, 1.02],
        [1.12, 0.97, 1.05],
        [0.82, 0.96, 0.8],
        [1.16, 1.12, 1.42],
        [1.02, 1.05, 0.92],
        [1.28, 1.14, 1.05],
      ],
      KISI = [
        [30, 7, -5, 58],
        [44, -13, 9, 36],
      ];
    const wr = new Float32Array(n * n * 3);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        const vq = f(q, x, y),
          va = f(al, x, y),
          vj = f(jl, x, y),
          vh = f(h, x, y),
          vs = f(sb, x, y),
          w1 = f(wa, x, y),
          w2 = f(wa, x + n * 0.37, y + n * 0.61),
          ja = garis(al, x, y, va),
          jj = garis(jl, x, y, vj + 0.1);
        const K = KISI[va > 0 ? 0 : 1],
          u = (x * K[0] + y * K[1]) / n + w1 * 0.55,
          v0 = (x * K[2] + y * K[3]) / n + w2 * 0.8,
          iu = Math.floor(u),
          iv = Math.floor(v0),
          dt = K[0] * K[3] - K[1] * K[2];
        const cx = (((((iu + 0.5) * K[3] - (iv + 0.5) * K[1]) / dt) % 1) + 1) % 1,
          cy = ((((K[0] * (iv + 0.5) - K[2] * (iu + 0.5)) / dt) % 1) + 1) % 1,
          a0 = Math.round(cx * 9973),
          b0 = Math.round(cy * 9973),
          bg = 1 + ((ac(a0, b0) * 3) | 0),
          fv = (v0 - iv) * bg,
          a1 = a0 * 4 + (fv | 0);
        const p = PAL[(ac(a1, b0 + 5) * 8) | 0],
          du = (Math.min(u - iu, 1 - u + iu) * DT) / Math.hypot(K[0], K[1]),
          dv = (Math.min(fv % 1, 1 - (fv % 1)) * DT) / Math.hypot(K[2], K[3]) / bg,
          pt = hl(2.6, 0.8, Math.min(du, dv)),
          tr = (0.9 + 0.2 * ac(a1, b0 + 9)) * (1 + vh * 0.05 + vs * 0.07);
        let r = p[0] * tr,
          g = p[1] * tr,
          b = p[2] * tr;
        r += (0.74 - r) * pt * 0.8;
        g += (0.86 - g) * pt * 0.8;
        b += (0.66 - b) * pt * 0.8;
        let t = hl(-0.02, 0.1, vq + vh * 0.16 - amb),
          sel = hl(13 + vh * 9, 8 + vh * 9, ja) * hl(-0.55, -0.15, vs + vh * 0.2);
        if (t < 0.02 && Math.abs(va) < 1e9) {
          const c = hl(3.2, 1.6, ja);
          r += (0.95 - r) * c * 0.5;
          g += (1.05 - g) * c * 0.5;
          b += (1.3 - b) * c * 0.5;
        } // saluran air
        const pg =
          hl(8, 4, Math.min(du, dv)) * hl(0.22, 0.5, vs * 0.8 + vh * 0.5 + ac(a0, b0 + 3) * 0.35 - 0.1);
        t = Math.max(t, sel, pg * 0.9); // barisan pohon di pematang besar
        const jln = hl(4.2, 2.6, jj);
        t *= 1 - hl(9, 5, jj) * 0.9;
        t = Math.max(t, hl(5, 9, jj) * hl(17, 12, jj) * hl(0, 0.3, vh + vs * 0.6)); // jalan dengan pohon peneduh di sisinya
        if (jln > 0) {
          r += (1.34 - r) * jln;
          g += (1.1 - g) * jln;
          b += (1.62 - b) * jln;
        }
        if (t > 0) {
          const k = Math.max(0.45, 1 + vh * 0.62 + vs * 0.1);
          let R = 0.58 * k,
            G = 0.72 * k,
            Bb = 0.58 * k; // tajuk; atap di tengah rumpun
          if (vq - amb > 0.1) {
            const S = 15 / s,
              c = ds[(((y * m) / n) | 0) * m + (((x * m) / n) | 0)] > 0 ? 1 : 0.8,
              X = x * 0.96 + y * 0.28,
              Y = -x * 0.28 + y * 0.96,
              ix = Math.floor(X / S),
              iy = Math.floor(Y / S),
              e = ac(ix, iy + 31),
              lx = (X / S - ix) * 15,
              ly = (Y / S - iy) * 15,
              l = e < 0.35 ? [9, 7] : [7, 10];
            if (ac(ix + 9, iy) < 0.74 * c && lx > 2 && lx < 2 + l[0] && ly > 2 && ly < 2 + l[1]) {
              const at = e < 0.62 ? [1.62, 1.0, 1.25] : e < 0.85 ? [1.3, 0.9, 1.2] : [1.75, 1.6, 2.0],
                sm = (l[0] > l[1] ? ly - 2 - l[1] / 2 : lx - 2 - l[0] / 2) > 0 ? 1 : 0.78;
              R = at[0] * sm;
              G = at[1] * sm;
              Bb = at[2] * sm;
            }
          }
          r += (R - r) * t;
          g += (G - g) * t;
          b += (Bb - b) * t;
        }
        A[i] = t;
        wr[i * 3] = r;
        wr[i * 3 + 1] = g;
        wr[i * 3 + 2] = b;
      }
    // bayangan tajuk ke sawah di sebelahnya dan sisi tajuk yang membelakangi matahari
    const L = Math.min(22, (7 * Math.hypot(sun[0], sun[2])) / Math.max(sun[1], 0.2)) / s,
      a = Math.atan2(sun[2], sun[0]),
      N1 = n - 1,
      ox = [1, 0.5].map(k => Math.round(Math.cos(a) * L * k)),
      oy = [1, 0.5].map(k => Math.round(Math.sin(a) * L * k)),
      ex = Math.round((Math.cos(a) * 6) / s),
      ey = Math.round((Math.sin(a) * 6) / s);
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        const t = A[i],
          b = Math.max(
            A[((y + oy[0]) & N1) * n + ((x + ox[0]) & N1)],
            A[((y + oy[1]) & N1) * n + ((x + ox[1]) & N1)],
          ),
          l =
            (1 - 0.42 * Math.max(0, b - t)) *
            (1 + 0.3 * t * (t - A[((y + ey) & N1) * n + ((x + ex) & N1)] - 0.1));
        for (let k = 0; k < 3; k++) D[i * 4 + k] = Math.max(0, Math.min(255, wr[i * 3 + k] * l * 127.5));
        D[i * 4 + 3] = t * 255;
      }
    return D;
  }

  // Bukit berhutan di luar peta dilihat dari atas, bersambung tiap DT meter, mengganti gambar dataran di tekstur yang sama: tajuk bulat satu per satu, bercak kebun merah, semak kering, kebun kayu pucat, sedikit sawah.
  // warna = warna asli, dasar = warna dataran shader (RUPA); hasil = nisbah / 2, A = tajuk
  function lukisHutan(sun, dasar, W, n = 2048) {
    const m = 512,
      M = n - 1,
      mk = m - 1,
      D = new Uint8Array(n * n * 4),
      C = new Float32Array(n * n * 3),
      A = new Float32Array(n * n),
      r = acak(811),
      s = DT / n,
      a1 = derau(m, 9, 4, 0.55, 812),
      a2 = derau(m, 13, 4, 0.55, 813),
      a3 = derau(m, 60, 3, 0.6, 814),
      hl = (a, b, x) => {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
      };
    const di = (T, x, y) => {
      x = (x * m) / n - 0.5 + m;
      y = (y * m) / n - 0.5 + m;
      const i = x | 0,
        j = y | 0,
        u = x - i,
        v = y - j,
        a = (j & mk) * m,
        b = ((j + 1) & mk) * m;
      return (
        (T[a + (i & mk)] * (1 - u) + T[a + ((i + 1) & mk)] * u) * (1 - v) +
        (T[b + (i & mk)] * (1 - u) + T[b + ((i + 1) & mk)] * u) * v
      );
    };
    const buka = (x, y) => di(a1, x, y) + di(a3, x, y) * 0.18; // di atas .55 lahan terbuka
    for (let y = 0, i = 0; y < n; y++)
      for (let x = 0; x < n; x++, i++) {
        const b = buka(x, y),
          v = di(a2, x, y),
          w = 0.88 + 0.24 * r(),
          t = hl(0.5, 0.58, b),
          k = v > 0.28 ? W.kebun : v > -0.35 ? W.alang : [0.31, 0.36, 0.19],
          q = v > 0.28 ? 0.93 + 0.14 * (Math.sin((x * 0.8 + y * 0.6) * 1.9) > 0 ? 1 : 0) : 1;
        for (let c = 0; c < 3; c++)
          C[i * 3 + c] = ((W.tajuk[c] * 0.75 + W.serasah[c] * 0.2) * (1 - t) + k[c] * q * t) * w;
      }
    const l = Math.hypot(sun[0], sun[2]) || 1,
      sx = sun[0] / l,
      sy = sun[2] / l,
      by = (Math.min(2.2, l / Math.max(sun[1], 0.3)) * 3.2) / s,
      jml = ((n * n) / 9) | 0;
    for (let k = 0; k < jml; k++) {
      const cx = r() * n,
        cy = r() * n,
        b = buka(cx, cy),
        v = di(a2, cx + 311, cy + 97);
      if (r() < hl(0.42, 0.6, b) * 0.93) continue;
      const kr = v > 0.42,
        R = ((kr ? 1.5 + r() * 0.8 : 2 + r() * r() * 3.2) / s) * 1.15,
        u = r(),
        w = kr ? W.karet : u < 0.05 ? W.muda : u < 0.3 ? W.bambu : W.tajuk,
        L = 0.95 + 0.5 * r(),
        q = Math.ceil(R + by);
      for (let dy = -q; dy <= q; dy++)
        for (let dx = -q; dx <= q; dx++) {
          const X = dx + (cx - (cx | 0)),
            Y = dy,
            e = Math.hypot(X, Y) / R,
            i = (((cy | 0) + dy) & M) * n + (((cx | 0) + dx) & M);
          if (e < 1) {
            const z = L * (0.78 + ((0.42 * (X * sx + Y * sy)) / R) * 0.9 + 0.12 * (1 - e));
            if (e < 0.8 || r() < 0.6) {
              for (let c = 0; c < 3; c++) C[i * 3 + c] = w[c] * z;
              A[i] = 0.55 + 0.45 * (1 - e);
            }
          } else if (Math.hypot(X + sx * by, Y + sy * by) < R && A[i] === 0)
            for (let c = 0; c < 3; c++) C[i * 3 + c] *= 0.72;
        }
    }
    for (let i = 0; i < n * n; i++) {
      for (let c = 0; c < 3; c++)
        D[i * 4 + c] = Math.max(0, Math.min(255, (C[i * 3 + c] / dasar[c]) * 127.5));
      D[i * 4 + 3] = A[i] * 255;
    }
    return D;
  }

  // tinggi punggung bukit menurut arah, 4096 arah: fraktal bergerigi, lapis terjauh punya beberapa gunung kerucut, lapis terdekat bertepi pucuk pohon
  function bukit(n = 4096) {
    const D = new Uint8Array(n * 4),
      der = (f0, o, t, b) => {
        const h = new Float32Array(n),
          r = acak(b);
        let k = 1,
          s = 0;
        for (let q = 0, f = f0; q < o; q++, f *= 2, s += k, k *= t) {
          const g = Float32Array.from({ length: f }, () => r() * 2 - 1);
          for (let i = 0; i < n; i++) {
            const p = (i * f) / n,
              a = p | 0,
              u = p - a,
              w = u * u * (3 - 2 * u);
            h[i] += (g[a % f] + (g[(a + 1) % f] - g[a % f]) * w) * k;
          }
        }
        return h.map(v => v / s);
      };
    const j = der(9, 9, 0.52, 201),
      t = der(13, 9, 0.52, 202),
      d = der(17, 7, 0.5, 203),
      pk = der(700, 3, 0.7, 204),
      br = der(14, 3, 0.5, 205),
      tj = der(90, 5, 0.62, 206),
      halusi = v => (v < 0.6 ? v : 0.6 + 0.36 * (1 - Math.exp(-(v - 0.6) / 0.36))),
      G = [
        [0.13, 0.62, 0.085],
        [0.335, 0.82, 0.1],
        [0.4, 0.5, 0.07],
        [0.71, 0.72, 0.11],
        [0.88, 0.45, 0.08],
      ],
      b = v => Math.max(0, Math.min(255, v * 255));
    for (let i = 0, k = 0; i < n; i++, k += 4) {
      const u = i / n;
      let g = 0;
      for (const [c, h, l] of G) {
        let q = Math.abs(u - c);
        q = Math.min(q, 1 - q) / l;
        if (q < 1) g = Math.max(g, h * (1 - q) ** 1.7 * (1 + j[i] * 0.35 * q));
      }
      const near = Math.max(0, 0.34 + d[i] * 1.05);
      D[k] = b(Math.min(0.93, Math.max(0.16 + j[i] * 0.42, g + j[i] * 0.1)));
      const tg = 0.4 + t[i] * 1.05 + tj[i] * 0.1;
      D[k + 1] = b(halusi(tg));
      D[k + 2] = b(halusi(near));
      D[k + 3] = b(halusi(near) + (near > 0.02 ? (0.03 + pk[i] * 0.05) * (0.6 + br[i]) : 0));
    }
    return D;
  }
  // Panorama awan kumulus 4096x1024: tiap awan kotak di langit sebenarnya (alas sekitar 1000 m, jarak 2 sampai 22 km), dijelajahi sinar di GPU sekali saat pasang, dari yang terjauh. Setelah itu tinggal satu ambil tekstur per titik langit.
  // sifat = [tebal, kasar tepi, kerapatan derau, 1 = awan tipis tinggi untuk seluruh langit]
  // awan dari foto langit asli (CC0, dibuat alat/langit/awan.py). Gagal dimuat = langit tanpa awan
  const muatAwan = lebar =>
    fetch('./aset/langit/' + (NAMA === 'sore' ? 'sore' : 'siang') + (lebar > 4096 ? '-6k' : '-4k') + '.webp')
      .then(r => {
        if (!r.ok) throw Error('awan ' + r.status);
        return r.blob();
      })
      .then(b =>
        createImageBitmap(b, {
          imageOrientation: 'flipY',
          premultiplyAlpha: 'premultiply',
          colorSpaceConversion: 'none',
        }),
      )
      .catch(e => {
        console.warn(e.message);
        return createImageBitmap(new ImageData(4, 4));
      });

  // Serasah cokelat di lantai hutan dan bercak tanah gundul di padang, dilukis sekali di atas foto tanah, jadi tidak ada biaya per bingkai
  function lantai(foto, kelas) {
    const m = document.createElement('canvas'),
      k = document.createElement('canvas');
    m.width = m.height = N;
    k.width = foto.width;
    k.height = foto.height;
    const x = m.getContext('2d'),
      y = k.getContext('2d'),
      I = x.createImageData(N, N),
      D = I.data,
      a = derau(N, 40, 5, 0.62, 401),
      b = derau(N, 90, 4, 0.6, 402);
    for (let i = 0, j = 0; i < N * N; i++, j += 4) {
      const q = kelas[i];
      if (q === 4) {
        const u = Math.max(0, Math.min(1, 0.62 + a[i] * 0.75)),
          v = b[i] * 26;
        D[j] = 104 + v;
        D[j + 1] = 84 + v;
        D[j + 2] = 54 + v * 0.8;
        D[j + 3] = u * 205;
      } else if (q === 3) {
        const u = a[i] * 0.8 + b[i] * 0.45,
          t = Math.max(0, Math.min(1, (u - 0.22) * 2.6)),
          h = Math.max(0, Math.min(1, (-u - 0.18) * 2));
        if (t > 0) {
          D[j] = 150;
          D[j + 1] = 124;
          D[j + 2] = 84;
          D[j + 3] = t * 125;
        } else {
          D[j] = 78;
          D[j + 1] = 98;
          D[j + 2] = 42;
          D[j + 3] = h * 120;
        }
      }
    }
    x.putImageData(I, 0, 0);
    y.drawImage(foto, 0, 0);
    y.imageSmoothingQuality = 'high';
    y.drawImage(m, 0, 0, k.width, k.height);
    return createImageBitmap(k, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  }

  // Kelas 9, 10, 11 dari kelas.png. Kebun dibelah jadi petak 20 sampai 45 m; tiap petak berguludan searah kontur sendiri dan, kalau miring, berundak 0,25 sampai 0,9 m (tanahnya sungguh berundak, H diubah di tempat).
  // Hasil: D untuk lahanT (kebun, alang, hutan, arah), kb = bobot kebun halus, ar = arah tiap sel (0..255). kelas diubah ke kelas lama yang paling dekat (0, 3, 4) supaya modul lain tidak perlu tahu
  function siapkanLahan(kelas, H) {
    const n2 = N * N,
      ada = [9, 10, 11].map(k => kelas.includes(k));
    if (!ada.some(Boolean)) return null;
    const W = [0, 1, 2].map(() => new Float32Array(n2)),
      D = new Uint8Array(n2 * 4),
      ar = new Uint8Array(n2),
      ac = (a, b) => {
        const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
        return s - Math.floor(s);
      };
    for (let i = 0; i < n2; i++) if (kelas[i] > 8 && kelas[i] < 12) W[kelas[i] - 9][i] = 1;
    if (ada[0]) {
      const US = 36,
        no = new Int32Array(n2),
        Hs = halus(Float32Array.from(H), N, 7),
        P = new Map();
      for (let y = 1; y < N - 1; y++)
        for (let x = 1; x < N - 1; x++) {
          const i = y * N + x;
          if (kelas[i] !== 9) continue;
          const a = Math.floor(x / US),
            b = Math.floor(y / US);
          let d = 1e9,
            id = 0;
          for (let q = b - 1; q <= b + 1; q++)
            for (let p = a - 1; p <= a + 1; p++) {
              const e = Math.max(
                Math.abs((p + 0.2 + 0.6 * ac(p, q)) * US - x),
                Math.abs((q + 0.2 + 0.6 * ac(q + 9, p)) * US - y) * 1.15,
              );
              if (e < d) {
                d = e;
                id = (q + 2) * 64 + p + 3;
              }
            }
          no[i] = id;
          let k = P.get(id);
          if (!k) P.set(id, (k = { n: 0, gx: 0, gz: 0, st: 0, a: 0 }));
          k.n++;
          k.gx += (Hs[i + 1] - Hs[i - 1]) / (2 * SEL);
          k.gz += (Hs[i + N] - Hs[i - N]) / (2 * SEL);
        }
      for (const [id, k] of P) {
        k.gx /= k.n;
        k.gz /= k.n;
        const m = Math.hypot(k.gx, k.gz);
        k.a =
          Math.round(
            ((m > 0.03 ? Math.atan2(k.gz, k.gx) + (ac(id, 3) - 0.5) * 0.16 : ac(id, 4) * 6.283) / 6.2831853) *
              255,
          ) & 255;
        k.st = m > 0.05 ? Math.max(0.25, Math.min(0.9, m * 4.4)) : 0;
      }
      const tp = new Float32Array(n2);
      for (let i = N; i < n2 - N; i++)
        if (no[i]) {
          tp[i] =
            no[i + 1] === no[i] && no[i + N] === no[i] && no[i - 1] === no[i] && no[i - N] === no[i] ? 1 : 0;
          ar[i] = P.get(no[i]).a;
          if (!tp[i]) W[0][i] = 0.45;
        }
      halus(tp, N, 2);
      const lama = Float32Array.from(H);
      for (let i = 0; i < n2; i++)
        if (no[i]) {
          const s = P.get(no[i]).st;
          if (!s) continue;
          const h = Hs[i] / s,
            b = Math.floor(h),
            f = h - b,
            t = Math.max(0, Math.min(1, (f - 0.7) / 0.3)),
            w = Math.max(0, Math.min(1, tp[i] * 1.6 - 0.4));
          H[i] = lama[i] + ((b + 0.22 * f + 0.78 * t * t * (3 - 2 * t) - 0.11) * s - lama[i]) * w;
        }
    }
    W.forEach(w => halus(w, N));
    for (let i = 0, j = 0; i < n2; i++, j += 4) {
      D[j] = W[0][i] * 255;
      D[j + 1] = W[1][i] * 255;
      D[j + 2] = W[2][i] * 255;
      D[j + 3] = ar[i];
      const k = kelas[i];
      if (k > 8) kelas[i] = k === 9 ? 0 : k === 10 ? 3 : 4;
    }
    return { D, kb: W[0], ar };
  }

  // ---------- pekerja: hitungan berat dijalankan di utas lain, berbarengan dengan unduhan dan satu sama lain. Kalau peramban menolak pekerja, dihitung di sini dengan hasil yang sama ----------
  function* sawah(kelas, petak, H, sun, NW, lapang, lum, cerah) {
    const s = yield* lukisSawah(kelas, petak, H, sun, NW, lum, cerah),
      t = topeng(kelas, petak, H, s.basah, s.wil, lapang, s.nk);
    return { D: s.D, arah: s.arah, P: t.P, KA: t.KA, KB: t.KB, NT: t.NT, H, kelas };
  }
  const TUGAS = { sawah, butir, riak, bukit, awanDerau, lukisDataran, lukisHutan };
  function kerja(nama, a = [], susulan = null) {
    // susulan = janji data babak kedua untuk tugas dua babak
    const sini = async () => {
      const h = TUGAS[nama](...a);
      if (!susulan) return h;
      h.next();
      return h.next(await susulan).value;
    };
    let url;
    return new Promise((ok, no) => {
      const w = new Worker(
        (url = URL.createObjectURL(
          new Blob(
            [
              `const UK=${UK},N=${N},SEL=UK/N,DT=${DT},LEBAR=${LEBAR},acak=${acak};${[derau, kemas, halus, topeng, arahDominan, lukisSawah, ...Object.values(TUGAS)].join('\n')}
const kirim=h=>postMessage(h,h.buffer?[h.buffer]:Object.values(h).filter(v=>v.buffer).map(v=>v.buffer));let G;onmessage=e=>{if(G)return kirim(G.next(e.data).value);G=${nama}(...e.data);${susulan ? 'G.next()' : 'kirim(G)'};};`,
            ],
            { type: 'text/javascript' },
          ),
        )),
      );
      w.onmessage = e => {
        ok(e.data);
        w.terminate();
      };
      w.onerror = e => {
        e.preventDefault();
        w.terminate();
        no(e);
      };
      w.postMessage(a);
      if (susulan) susulan.then(v => w.postMessage(v), no);
    })
      .catch(sini)
      .finally(() => {
        if (url) URL.revokeObjectURL(url);
      });
  }

  // ---------- pasang ----------
  // mutu: di bawah 1 lebih ringan, 1 penuh, di atas 1 = Ultra (rincian dekat 1,6x lebih jauh). Kalau layar pilihan (mutu.js) memilih Ultra, mutu 1 dianggap Ultra. T.mutu(m) mengubah jarak rincian saat berjalan
  // Medan versi 2 menyala kalau paket punya sekitar.jenis 'bukit', kunci lahan (warna, semuanya boleh tidak ada), atau kelas.png berisi 9 sampai 11. Warna bawaan diukur dari rekaman sore yang cerah
  const WARNA_LAHAN = {
    kebun: [0.555, 0.385, 0.285],
    alang: [0.5, 0.485, 0.24],
    semak: [0.34, 0.388, 0.185],
    gundul: [0.44, 0.4, 0.24],
    serasah: [0.355, 0.285, 0.205],
    jerami: [0.66, 0.56, 0.44],
    tebing: [0.43, 0.3, 0.225],
    tajuk: [0.225, 0.265, 0.14],
    bambu: [0.3, 0.32, 0.15],
    muda: [0.29, 0.42, 0.11],
    karet: [0.34, 0.345, 0.27],
  };
  let glTinggi = GLSL_TINGGI,
    medan = null;
  async function pasang(scene, { dasar = 'aset/lokasi/lembah-kereta/', mutu = 1 } = {}) {
    if (mutu === 1 && window.Mutu && Mutu.nama === 'ultra') mutu = 2;
    const engine = scene.getEngine(),
      ambil = async (f, k) => {
        const r = await fetch(dasar + f);
        if (!r.ok) throw Error('paket peta: ' + f + ' ' + r.status);
        return r[k]();
      };
    const gambar = async (f, o) =>
      createImageBitmap(
        await ambil(f, 'blob'),
        Object.assign({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, o),
      );
    // yang tidak menunggu peta dimulai sekarang juga: hitungan di pekerja, dan penyusunan shader oleh kartu grafis
    const duga = !!(window.Lokasi && Lokasi.p && !Lokasi.bawaan && Lokasi.p.medan === 'bukit'); // tebakan supaya shader yang benar sudah disusun selagi paket diunduh; salah tebak hanya lebih lambat
    const NW = mutu >= 1 ? 2048 : 1024,
      arahSun = window.Suasana ? Suasana.arah.slice() : null,
      dasarnya = s => ({
        butir: kerja('butir', [s]),
        dataran: duga ? null : kerja('lukisDataran', [s, mutu >= 1 ? 2048 : 1024]),
      }),
      awal = {
        riak: kerja('riak'),
        bukit: kerja('bukit'),
        awanDerau: kerja('awanDerau'),
        ...(arahSun ? dasarnya(arahSun) : {}),
      },
      awanBit = muatAwan(mutu >= 2 ? 6144 : 4096),
      pangganganL = duga ? null : siapkanPanggang(engine),
      S = B.Effect.ShadersStore;
    S.tanahVertexShader = vert(duga);
    S.tanahFragmentShader = frag(duga ? { bukit: true, warna: WARNA_LAHAN } : null);
    S.tanahLangitVertexShader = LVERT;
    S.tanahLangitFragmentShader = LFRAG;
    const UD = ['eye', 'sunDir', 'kabut', 'haze', 'fogD', 'fogK', 'udaraArah'],
      CA = !!(window.Cahaya && Cahaya.GLSL_INTI),
      PILIH = {
        attributes: ['position', 'simpul'],
        uniforms: ['viewProjection', 'lod', 'luar', 'tn', 'baris', 'padi', 'halaman', 'awan', ...UD],
        samplers: [
          'halamanT',
          'awanT',
          'tinggiT',
          'tanahT',
          'kelasA',
          'kelasB',
          'normalT',
          'butirT',
          'riakT',
          'padiT',
          'warnaT',
          'bukitT',
          'awanPT',
          'dataranT',
          ...(window.Bahan ? ['bahanT'] : []),
        ],
      },
      PILIHL = {
        attributes: ['position'],
        uniforms: ['view', 'projection', 'awan', ...UD],
        samplers: ['bukitT', 'awanPT', 'awanT', 'dataranT'],
        needAlphaBlending: true,
      };
    const pemanas = [
      new B.ShaderMaterial(
        'tanahPemanas',
        scene,
        { vertex: 'tanah', fragment: 'tanah' },
        CA
          ? {
              ...PILIH,
              uniforms: [...PILIH.uniforms, 'caA', 'caB', 'caS'],
              samplers: [...PILIH.samplers, 'caBayang', 'caLangit'],
              defines: ['#define CAHAYA'],
            }
          : { ...PILIH },
      ),
      new B.ShaderMaterial(
        'langitPemanas',
        scene,
        { vertex: 'tanahLangit', fragment: 'tanahLangit' },
        { ...PILIHL },
      ),
    ];
    const pancing = new B.Mesh('tanahPemanas', scene);
    pancing.isVisible = false;
    pancing.forcedInstanceCount = 1; // supaya pilihan shadernya sama persis dengan mesh tanah
    try {
      pemanas[0].isReady(pancing, true);
      pemanas[1].isReady(undefined, false);
    } catch (e) {} // hanya memulai; hasilnya disimpan mesin dan dipakai bahan aslinya nanti
    const fotoJ = gambar('tanah.webp');
    fotoJ.catch(() => {});
    const [paket, hb, kb, pb] = await Promise.all([
      ambil('peta.json', 'json'),
      ambil('tinggi.bin', 'arrayBuffer'),
      gambar('kelas.png'),
      gambar('petak.png'),
    ]);
    const m2 = {
      bukit: !!(paket.sekitar && paket.sekitar.jenis === 'bukit'),
      lorong:
        paket.sekitar && paket.sekitar.lorong && paket.sekitar.lorong.length ? paket.sekitar.lorong : null,
      warna: { ...WARNA_LAHAN, ...(paket.lahan || {}) },
    };
    if (window.Suasana) paket.matahari = arahSun;
    else Object.assign(awal, dasarnya(paket.matahari)); // arah cahaya mengikuti suasana terpilih, bukan jam rekaman
    const kanvas = (n, b) => {
      const k = document.createElement('canvas');
      k.width = k.height = n;
      const x = k.getContext('2d', { willReadFrequently: n === N });
      x.imageSmoothingQuality = 'high';
      x.drawImage(b, 0, 0, n, n);
      return k;
    };
    const titik = b => {
        const d = kanvas(N, b).getContext('2d').getImageData(0, 0, N, N).data;
        b.close();
        return d;
      },
      kd = titik(kb),
      petak = titik(pb);
    const U = new Uint16Array(hb),
      a0 = paket.tinggi.min,
      sk = (paket.tinggi.max - a0) / 65535,
      H = new Float32Array(N * N),
      kelas = new Uint8Array(N * N);
    for (let i = 0; i < H.length; i++) {
      H[i] = a0 + U[i] * sk;
      kelas[i] = kd[i * 4];
    }
    const kelasAsli = kelas.slice(),
      lh = siapkanLahan(kelas, H),
      baru = m2.bukit || lh || paket.lahan ? m2 : null,
      v2 = vert(baru && baru.bukit, m2.lorong),
      f2 = frag(baru),
      namaS = S.tanahVertexShader === v2 && S.tanahFragmentShader === f2 ? 'tanah' : 'tanah2';
    if (namaS === 'tanah2') {
      S.tanah2VertexShader = v2;
      S.tanah2FragmentShader = f2;
    }
    const panggangan = baru ? siapkanPanggang(engine, m2.warna) : pangganganL || siapkanPanggang(engine),
      rupaDataran = RP ? RP.dataran : [0.42, 0.44, 0.33];
    if (m2.bukit)
      awal.dataran = kerja('lukisHutan', [paket.matahari, rupaDataran, m2.warna, mutu >= 1 ? 2048 : 1024]);
    else if (!awal.dataran) awal.dataran = kerja('lukisDataran', [paket.matahari, mutu >= 1 ? 2048 : 1024]);
    const hitung = new Uint32Array(65536);
    for (const u of U) hitung[u]++;
    let urutan = 0,
      n30 = (H.length * 0.3) | 0;
    while ((n30 -= hitung[urutan]) >= 0) urutan++;
    const rata = Math.fround(a0 + urutan * sk); // tinggi ke-30 persen
    // selagi foto tanah diunduh: bentuk petak di pekerja, halaman pabrik, rumpun padi, dan awan di sini
    let fotoKe;
    const lpg = cariHalaman(kelas, H, paket),
      nh = lpg.bg.length === 0 ? 0 : NW,
      berkas = kerja(
        'sawah',
        [
          kelas,
          petak,
          H,
          paket.matahari,
          NW,
          lpg.M,
          paket.lahan && paket.lahan.lumpur,
          paket.lahan && paket.lahan.cerah,
        ],
        new Promise((ok, no) => {
          fotoKe = ok;
          fotoJ.catch(no);
        }),
      );
    berkas.catch(() => {});
    const halamanD = nh ? lukisHalaman(lpg.k, lpg.bg, lpg.k[0], lpg.k[1], nh) : new Uint8Array(4),
      rp = padiRumpun(NW),
      padiF = createImageBitmap(rp.kanvas, { colorSpaceConversion: 'none' });
    const CT = B.Constants,
      awanTJ = awal.awanDerau.then(d => {
        const t = new B.RawTexture(
          d,
          512,
          512,
          CT.TEXTUREFORMAT_RGBA,
          scene,
          true,
          false,
          B.Texture.TRILINEAR_SAMPLINGMODE,
        );
        t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE;
        t.anisotropicFilteringLevel = 1;
        return t;
      });
    const foto = await fotoJ,
      kanvasPeta = kanvas(1024, foto);
    fotoKe(kanvasPeta.getContext('2d').getImageData(0, 0, N, N).data);
    const lantaiF = lantai(foto, kelas),
      tp = await berkas,
      arahBaris = tp.arah;
    H.set(tp.H);
    kelas.set(tp.kelas);
    // arah guludan dan bobot kebun menumpang di kanal yang kosong di luar sawah (kelasB.B dan normalT.A), jadi shader tanah tidak perlu tekstur baru
    if (baru)
      for (let i = 0, j = 0; i < N * N; i++, j += 4) {
        const w = lh && tp.KA[j] + tp.KA[j + 1] < 6 ? lh.kb[i] : 0;
        tp.NT[j + 3] = Math.max(0, Math.min(1, (w - 0.45) * 2.4)) * 255;
        if (lh && w > 0) tp.KB[j + 2] = lh.ar[i];
      }

    // tinggi: persis segitiga yang digambar
    const cermin = i => {
        i &= 2 * N - 1;
        return i >= N ? 2 * N - 1 - i : i;
      },
      r0 = LUAR[0],
      r1 = LUAR[1],
      hl = (a, b, x) => {
        x = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return x * x * (3 - 2 * x);
      };
    // kaki bukit luar = tinggi ke-30 persen, puncaknya sedikit di atas tanah tertinggi dalam peta; sekitar.bukit = pengali
    const maksH = a0 + 65535 * sk,
      kakiB = rata - (rata - a0) * 0.4,
      tinggiB = Math.max(45, (maksH - kakiB) * 1.05) * ((paket.sekitar && paket.sekitar.bukit) || 1);
    const lor = m2.bukit && m2.lorong ? lorongCPU(m2.lorong) : null,
      di0 = m2.bukit
        ? (i, j) => {
            const h = H[cermin(j) * N + cermin(i)],
              x = (i + 0.5) * SEL - UK / 2,
              z = (j + 0.5) * SEL - UK / 2,
              b = Math.max(Math.abs(x), Math.abs(z));
            return b > 490 + LB
              ? h +
                  (kakiB +
                    tinggiB * bukitLuar(x, z) * (1 + 0.4 * hl(700 + LB, 1500 + LB, Math.hypot(x, z))) -
                    h) *
                    hl(490 + LB, 740 + LB, b)
              : h;
          }
        : (i, j) => {
            const h = H[cermin(j) * N + cermin(i)],
              x = (i + 0.5) * SEL - UK / 2,
              z = (j + 0.5) * SEL - UK / 2,
              r = x * x + z * z;
            if (r <= r0 * r0) return h;
            const t = Math.min(1, (Math.sqrt(r) - r0) / (r1 - r0));
            return h + (rata - h) * t * t * (3 - 2 * t);
          };
    const di = lor
      ? (i, j) => {
          const h = di0(i, j),
            x = (i + 0.5) * SEL - UK / 2,
            z = (j + 0.5) * SEL - UK / 2;
          if (Math.max(Math.abs(x), Math.abs(z)) <= UK / 2) return h;
          lor.di(x, z);
          const d = Math.max(0, lor[0]);
          return Math.min(lor[1] + d * LR[0], Math.max(lor[1] - d * LR[1], h));
        }
      : di0;
    const tinggi = (x, z) => {
      const u = (x + UK / 2) / SEL - 0.5,
        v = (z + UK / 2) / SEL - 0.5,
        i = Math.floor(u),
        j = Math.floor(v),
        f = u - i,
        g = v - j,
        a = di(i, j),
        b = di(i + 1, j + 1);
      return f > g
        ? a + (di(i + 1, j) - a) * (f - g) + (b - a) * g
        : a + (di(i, j + 1) - a) * (g - f) + (b - a) * f;
    };
    const kelasLengkap = (x, z) => {
      const k = cermin(Math.floor((z + UK / 2) / SEL)) * N + cermin(Math.floor((x + UK / 2) / SEL));
      return kelasAsli[k] > 8 && kelas[k] !== 1 && kelas[k] !== 2 ? kelasAsli[k] : kelas[k];
    };
    const ambilKelas = (x, z) =>
      kelas[cermin(Math.floor((z + UK / 2) / SEL)) * N + cermin(Math.floor((x + UK / 2) / SEL))];

    // tekstur
    const buangan = [],
      C = B.Constants,
      tek = (t, wu, wv, an) => {
        t.wrapU = wu;
        t.wrapV = wv;
        t.anisotropicFilteringLevel = an;
        buangan.push(t);
        return t;
      },
      CM = B.Texture.MIRROR_ADDRESSMODE,
      UL = B.Texture.WRAP_ADDRESSMODE,
      TRI = B.Texture.TRILINEAR_SAMPLINGMODE,
      DEKAT = B.Texture.NEAREST_SAMPLINGMODE;
    const mentah = (d, n, mip, m, an = 1) =>
        tek(new B.RawTexture(d, n, n, C.TEXTUREFORMAT_RGBA, scene, mip, false, mip ? TRI : DEKAT), m, m, an),
      bit = (b, wu, wv, an) =>
        new Promise((ok, no) => {
          engine.createTexture(
            '',
            false,
            false,
            scene,
            TRI,
            t => ok(tek(new B.BaseTexture(scene, t), wu, wv, an)),
            (m, e) => no(e || Error(m)),
            b,
          );
        });
    const tinggiT = tek(
        new B.RawTexture(H, N, N, C.TEXTUREFORMAT_R, scene, false, false, DEKAT, C.TEXTURETYPE_FLOAT),
        CM,
        CM,
        1,
      ),
      petakT = mentah(tp.P, N, false, CM);
    const fotoT = await bit(await lantaiF, CM, CM, 1),
      awanT = await awanTJ,
      awanPT = await bit(await awanBit, UL, B.Texture.CLAMP_ADDRESSMODE, 1),
      bukitD = await awal.bukit,
      bukitT = tek(
        new B.RawTexture(
          m2.bukit
            ? bukitD.map((v, i) =>
                (i & 3) > 1 ? Math.min(255, v * 0.8 + 62) : (i & 3) === 1 ? Math.min(255, v * 0.9 + 30) : v,
              )
            : bukitD,
          4096,
          1,
          C.TEXTUREFORMAT_RGBA,
          scene,
          true,
          false,
          TRI,
        ),
        UL,
        B.Texture.CLAMP_ADDRESSMODE,
        1,
      );
    foto.close();
    buangan.push(awanPT, awanT);
    const warnaT = mentah(tp.D, NW, true, CM, 4),
      kelasA = mentah(tp.KA, N, true, CM, 4),
      kelasB = mentah(tp.KB, N, true, CM, 2),
      normalT = mentah(tp.NT, N, true, CM, 2),
      butirT = mentah(await awal.butir, 1024, true, UL, mutu >= 1 ? 4 : 2),
      riakT = mentah(await awal.riak, 256, true, UL, 1),
      halamanT = mentah(halamanD, nh || 1, true, C.TEXTURE_CLAMP_ADDRESSMODE, 4),
      padiT = await bit(await padiF, UL, UL, mutu >= 1 ? 4 : 2),
      dataranT = mentah(await awal.dataran, mutu >= 1 ? 2048 : 1024, true, UL);
    const lahanT = baru
      ? new B.RawTexture(
          lh ? lh.D : new Uint8Array(4),
          lh ? N : 1,
          lh ? N : 1,
          C.TEXTUREFORMAT_RGBA,
          scene,
          false,
          false,
          B.Texture.BILINEAR_SAMPLINGMODE,
        )
      : null;
    if (lahanT) lahanT.wrapU = lahanT.wrapV = C.TEXTURE_CLAMP_ADDRESSMODE;
    const kotakHalaman = new B.Vector4(lpg.k[0], lpg.k[1], 1 / lpg.k[2], 1 / lpg.k[3]),
      tanahT = tek(
        await panggang(
          engine,
          scene,
          await panggangan,
          { fotoT, kelasA, kelasB, butirT, warnaT, halamanT, ...(baru ? { lahanT, normalT, tinggiT } : {}) },
          kotakHalaman,
          arahSun || paket.matahari,
        ),
        CM,
        CM,
        4,
      );
    buangan.splice(buangan.indexOf(fotoT), 1);
    fotoT.dispose();
    if (lahanT) lahanT.dispose();

    // seragam: nilainya diubah di tempat, jadi tidak ada benda baru tiap bingkai
    const eye = new B.Vector3(),
      sunDir = new B.Vector3(...paket.matahari),
      kabut = new B.Vector3(0.78, 0.81, 0.84),
      lod = new B.Vector4(0, 0, 0, ((60 * UK) / 960) * Math.min(mutu, 1.25)),
      tn = new B.Vector4(68 * Math.min(mutu, 1.6), -0.5, 1, 0),
      luar = m2.bukit ? new B.Vector4(rata, kakiB, tinggiB, 1) : new B.Vector4(rata, r0, r1, 0),
      awan = new B.Vector4(0, 0, 0, rata);
    const baris = new B.Vector4(Math.cos(arahBaris) / BARIS, Math.sin(arahBaris) / BARIS, 0, 0);
    const isi = b => {
      b.setVector3('eye', eye);
      b.setVector3('sunDir', sunDir);
      b.setVector3('kabut', kabut);
      b.setFloat('haze', 0.00085);
      b.setFloat('fogD', 0.0001);
      b.setFloat('fogK', 0.03);
      b.setFloat('udaraArah', 1);
      buangan.push(b);
      return b;
    };
    const bahan = isi(new B.ShaderMaterial('tanah', scene, { vertex: namaS, fragment: namaS }, { ...PILIH }));
    bahan.setVector4('lod', lod);
    bahan.setVector4('luar', luar);
    bahan.setVector4('tn', tn);
    bahan.setVector4('baris', baris);
    bahan.setVector3('padi', new B.Vector3(...rp.rata));
    for (const [k, t] of Object.entries({
      tinggiT,
      tanahT,
      kelasA,
      kelasB,
      normalT,
      butirT,
      riakT,
      padiT,
      warnaT,
      bukitT,
      awanPT,
      halamanT,
      awanT,
      dataranT,
      ...(window.Bahan ? { bahanT: Bahan.tekstur(scene) } : {}),
    }))
      bahan.setTexture(k, t);
    bahan.setVector4('halaman', kotakHalaman);
    bahan.setVector4('awan', awan);
    const bahanLangit = isi(
      new B.ShaderMaterial(
        'langit',
        scene,
        { vertex: 'tanahLangit', fragment: 'tanahLangit' },
        { ...PILIHL },
      ),
    );
    bahanLangit.setTexture('bukitT', bukitT);
    bahanLangit.setTexture('awanPT', awanPT);
    bahanLangit.setTexture('awanT', awanT);
    bahanLangit.setTexture('dataranT', dataranT);
    bahanLangit.setVector4('awan', awan);
    bahanLangit.backFaceCulling = false;
    bahanLangit.alphaMode = C.ALPHA_DISABLE; // masuk antrean tembus pandang paling awal: digambar setelah semua benda padat, jadi hanya mengisi titik yang masih kosong

    // potongan kisi 32x32, urutan segitiga per jalur 8 sel supaya titik yang sudah dihitung terpakai lagi
    const pos = new Float32Array(33 * 33 * 3),
      idx = new Uint16Array(32 * 32 * 6);
    for (let j = 0, k = 0; j < 33; j++)
      for (let i = 0; i < 33; i++, k += 3) {
        pos[k] = i;
        pos[k + 2] = j;
      }
    for (let b = 0, k = 0; b < 32; b += 8)
      for (let j = 0; j < 32; j++)
        for (let i = b; i < b + 8; i++) {
          const a = j * 33 + i;
          idx[k++] = a;
          idx[k++] = a + 1;
          idx[k++] = a + 34;
          idx[k++] = a;
          idx[k++] = a + 34;
          idx[k++] = a + 33;
        }
    const jala = (nama, p, i, b) => {
      const m = new B.Mesh(nama, scene),
        v = new B.VertexData();
      v.positions = p;
      v.indices = i;
      v.applyToMesh(m, false);
      m.material = b;
      m.alwaysSelectAsActiveMesh = true;
      m.doNotSyncBoundingInfo = true;
      m.isPickable = false;
      m.freezeWorldMatrix();
      buangan.push(m);
      return m;
    };
    const MAKS = 640,
      simpul = new Float32Array(MAKS * 4),
      mesh = jala('tanah', pos, idx, bahan),
      vb = new B.VertexBuffer(engine, simpul, 'simpul', true, false, 4, true);
    mesh.setVerticesBuffer(vb);
    mesh.forcedInstanceCount = 1;
    const langit = jala('langit', new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), [0, 1, 2], bahanLangit);
    langit.alphaIndex = -1e6;

    // tinggi terendah dan tertinggi tiap simpul, untuk membuang yang di luar pandangan
    const MN = [],
      MX = [];
    for (let t = 0; t < TK; t++) {
      const n = 32 >> t,
        mn = new Float32Array(n * n),
        mx = new Float32Array(n * n);
      MN.push(mn);
      MX.push(mx);
      for (let j = 0, k = 0; j < n; j++)
        for (let i = 0; i < n; i++, k++) {
          let a = 1e9,
            b = -1e9;
          if (t)
            for (let q = 0; q < 4; q++) {
              const o = (j * 2 + (q >> 1)) * n * 2 + i * 2 + (q & 1);
              a = Math.min(a, MN[t - 1][o]);
              b = Math.max(b, MX[t - 1][o]);
            }
          else
            for (let y = Math.max(0, j * 32 - 1); y <= Math.min(N - 1, j * 32 + 32); y++)
              for (let x = Math.max(0, i * 32 - 1); x <= Math.min(N - 1, i * 32 + 32); x++) {
                const h = H[y * N + x];
                if (h < a) a = h;
                if (h > b) b = h;
              }
          mn[k] = a;
          mx[k] = b;
        }
    }
    const puncak = new Float32Array(256);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        let b = -1e9;
        for (let y = Math.max(0, j - 1); y <= Math.min(15, j + 1); y++)
          for (let x = Math.max(0, i - 1); x <= Math.min(15, i + 1); x++) b = Math.max(b, MX[1][y * 16 + x]);
        puncak[j * 16 + i] = b;
      }
    const diPuncak = (x, z) => {
      const u = Math.max(0, Math.min(14.999, (x + UK / 2) / (UK / 16) - 0.5)),
        v = Math.max(0, Math.min(14.999, (z + UK / 2) / (UK / 16) - 0.5)),
        i = u | 0,
        j = v | 0,
        f = u - i,
        g = v - j,
        k = j * 16 + i;
      M3[4] =
        (puncak[k] * (1 - f) + puncak[k + 1] * f) * (1 - g) +
        (puncak[k + 16] * (1 - f) + puncak[k + 17] * f) * g;
    };

    // pemilihan simpul: tingkat t dipakai sampai jarak lod.w * 2^t. Anak yang di luar jarak itu tetap digambar dengan kerapatan induknya (simpul.w = 1), jadi tetangga paling jauh beda satu tingkat.
    const jauhB = m2.bukit ? BATAS_B : LUAR[2];
    let ada = 0,
      ubah = false,
      saring = false;
    const M3 = new Float64Array(5),
      /* x, z, kuadrat tinggi mata, hasil jarak2, hasil diPuncak: di larik supaya angka pecahannya tidak jadi benda baru tiap bingkai */ bid =
        new Float64Array(24),
      pm = new Float64Array(16),
      akar = new Int32Array(64),
      akarD = new Float64Array(64);
    const jarak2 = (gx, gz, l) => {
      const ex = M3[0],
        ez = M3[1],
        x = (gx + 0.5) * SEL - UK / 2,
        z = (gz + 0.5) * SEL - UK / 2,
        w = l * SEL,
        dx = ex < x ? x - ex : ex > x + w ? ex - x - w : 0,
        dz = ez < z ? z - ez : ez > z + w ? ez - z - w : 0;
      M3[3] = dx * dx + dz * dz + M3[2];
    };
    const terlihat = (t, gx, gz) => {
      // 0 tidak terlihat, 1 sebagian, 2 seluruhnya
      const l = 32 << t,
        n = 32 >> t,
        w = l * SEL * 0.5,
        cx = (gx + 0.5) * SEL - UK / 2 + w,
        cz = (gz + 0.5) * SEL - UK / 2 + w,
        ax = Math.max(0, Math.abs(cx) - w),
        az = Math.max(0, Math.abs(cz) - w);
      if (ax * ax + az * az > jauhB * jauhB) return 0;
      if (!saring) return 2;
      let i = (gx / l) & (2 * n - 1),
        j = (gz / l) & (2 * n - 1);
      if (i >= n) i = 2 * n - 1 - i;
      if (j >= n) j = 2 * n - 1 - j;
      let a = MN[t][j * n + i],
        b = MX[t][j * n + i];
      const jx = Math.abs(cx) + w,
        jz = Math.abs(cz) + w;
      if (m2.bukit) {
        if (Math.max(jx, jz) > 490 + LB) {
          a = Math.min(a, kakiB);
          b = Math.max(b, kakiB + tinggiB * 1.55);
        }
      } else if (jx * jx + jz * jz > r0 * r0) {
        if (rata < a) a = rata;
        if (rata > b) b = rata;
      }
      const cy = (a + b) * 0.5,
        ey = (b - a) * 0.5 + 0.1;
      let h = 2;
      for (let p = 0; p < 20; p += 4) {
        const A = bid[p],
          Q = bid[p + 1],
          R = bid[p + 2],
          m = A * cx + Q * cy + R * cz + bid[p + 3],
          e = (Math.abs(A) + Math.abs(R)) * w + Math.abs(Q) * ey;
        if (m + e < 0) return 0;
        if (m < e) h = 1;
      }
      return h;
    };
    const taruh = (gx, gz, s, kasar) => {
      if (ada >= MAKS) return;
      const o = ada++ * 4;
      if (simpul[o] !== gx || simpul[o + 1] !== gz || simpul[o + 2] !== s || simpul[o + 3] !== kasar) {
        simpul[o] = gx;
        simpul[o + 1] = gz;
        simpul[o + 2] = s;
        simpul[o + 3] = kasar;
        ubah = true;
      }
    };
    const pilih = (t, gx, gz, penuh) => {
      if (!penuh) {
        const h = terlihat(t, gx, gz);
        if (!h) return;
        penuh = h === 2;
      }
      const R = lod.w * (1 << t) * 0.5;
      if (!t || (jarak2(gx, gz, 32 << t), M3[3] >= R * R)) {
        taruh(gx, gz, 1 << t, 0);
        return;
      }
      const l = 16 << t,
        mx = M3[0] > (gx + l + 0.5) * SEL - UK / 2 ? 1 : 0,
        mz = M3[1] > (gz + l + 0.5) * SEL - UK / 2 ? 1 : 0; // yang dekat mata lebih dulu supaya yang tertutup cepat dibuang GPU
      for (let q = 0; q < 4; q++) {
        const x = gx + ((q & 1) ^ mx) * l,
          z = gz + ((q >> 1) ^ mz) * l;
        jarak2(x, z, l);
        if (M3[3] < R * R) pilih(t - 1, x, z, penuh);
        else if (penuh || terlihat(t - 1, x, z)) taruh(x, z, 1 << t, 1);
      }
    };
    // medan = keterangan untuk modul lain (cahaya.js dan tanaman.js membacanya lewat Tanah.medan): null di lokasi lama
    glTinggi = m2.bukit ? denganLorong(m2.lorong) : GLSL_TINGGI;
    medan = baru
      ? {
          bukit: m2.bukit,
          lereng: true,
          rendah: a0,
          tinggi: maksH,
          lorong: lor && ((x, z) => (Math.max(Math.abs(x), Math.abs(z)) > UK / 2 ? lor.di(x, z)[0] : 1e9)),
        }
      : null;
    ambilKelas.asli = kelasLengkap;
    tinggi.medan = medan;
    const T = {
      medan,
      paket,
      tinggi,
      kelas: ambilKelas,
      tinggiT,
      petakT,
      arahBaris,
      jarakBaris: BARIS,
      kanvasPeta,
      luar,
      mesh,
      langit,
      bahan,
      bahanLangit,
      seragam: { eye, sunDir, kabut, lod, tn, baris },
      atur(o) {
        const v = (t, s) => {
          if (!s) return;
          if (s.length) t.set(s[0], s[1], s[2]);
          else t.set(s.x ?? s.r, s.y ?? s.g, s.z ?? s.b);
        };
        v(kabut, o.kabut);
        v(sunDir, o.sunDir);
        if (o.sunDir) sunDir.normalize();
        for (const k of ['haze', 'fogD', 'fogK', 'udaraArah'])
          if (o[k] != null) {
            bahan.setFloat(k, o[k]);
            bahanLangit.setFloat(k, o[k]);
          }
        if (o.terang != null) tn.z = o.terang;
      },
      perbarui(mata, waktu) {
        // mata: Vector3 atau {x,y,z}; waktu detik. Panggil setelah kamera dipindah, sebelum scene.render()
        const ex = (M3[0] = eye.x = mata.x),
          ez = (M3[1] = eye.z = mata.z);
        eye.y = mata.y;
        tn.w = ((waktu || 0) * 2.1) % 6.283185307179586;
        const wa = waktu || 0;
        awan.x = 0.012 * Math.sin(wa * 0.0016);
        awan.y = (wa * 0.00042) % 1;
        awan.z = (wa * -0.00017) % 1;
        diPuncak(ex, ez);
        const t = Math.max(0, mata.y - M3[4]);
        M3[2] = t * t;
        lod.x = ex;
        lod.y = ez;
        lod.z = t * t;
        const cam = scene.activeCamera;
        saring = !!cam;
        if (cam) {
          const V = cam.getViewMatrix().m,
            Pj = cam.getProjectionMatrix().m;
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++)
              pm[i * 4 + j] =
                V[i * 4] * Pj[j] +
                V[i * 4 + 1] * Pj[4 + j] +
                V[i * 4 + 2] * Pj[8 + j] +
                V[i * 4 + 3] * Pj[12 + j];
          for (let p = 0; p < 5; p++) {
            const k = p < 4 ? p >> 1 : 2,
              s = p & 1 ? -1 : 1;
            for (let i = 0; i < 4; i++) bid[p * 4 + i] = pm[i * 4 + 3] + s * pm[i * 4 + k];
          }
        }
        let na = 0;
        for (let j = -3; j < 5; j++)
          for (let i = -3; i < 5; i++) {
            jarak2(i * 512, j * 512, 512);
            const g = (i << 16) + (j + 64),
              q = M3[3];
            let k = na++;
            while (k && akarD[k - 1] > q) {
              akarD[k] = akarD[k - 1];
              akar[k] = akar[k - 1];
              k--;
            }
            akarD[k] = q;
            akar[k] = g;
          }
        const J = scene.meshes;
        if (J[J.length - 1] !== langit) {
          for (const m of [mesh, langit]) {
            const i = J.indexOf(m);
            if (i >= 0) {
              J.splice(i, 1);
              J.push(m);
            }
          }
        } // tanah digambar sesudah pohon, bangunan, dan jalan tol, jadi titik tanah yang tertutup tidak dihitung GPU
        const lama = ada;
        ada = 0;
        ubah = false;
        for (let k = 0; k < na; k++)
          pilih(TK - 1, (akar[k] >> 16) * 512, ((akar[k] & 65535) - 64) * 512, false);
        if (ubah || ada !== lama) {
          vb.updateDirectly(simpul, 0);
          mesh.forcedInstanceCount = Math.max(1, ada);
          if (!ada !== !mesh.isVisible) mesh.isVisible = ada > 0;
        }
        T.simpul = ada;
      },
      mutu(m) {
        lod.w = 60 * Math.min(m, 1.25);
        tn.x = 68 * Math.min(m, 1.6);
      },
      simpul: 0,
      segitiga: () => ada * 2048 + 1,
      buang() {
        while (buangan.length) buangan.pop().dispose();
      },
    };
    T.perbarui(scene.activeCamera ? scene.activeCamera.position : eye, 0);
    for (const b of [pancing, ...pemanas]) b.dispose();
    await Promise.all([
      CA ? null : bahan.forceCompilationAsync(mesh, { useInstances: true }),
      bahanLangit.forceCompilationAsync(langit),
    ]);
    return T; // dengan cahaya.js shader tanah yang dipakai adalah yang sudah dipanaskan di atas
  }
  return {
    pasang,
    GLSL_UDARA,
    GLSL_SERAGAM,
    get GLSL_TINGGI() {
      return glTinggi;
    },
    get medan() {
      return medan;
    },
    GLSL_BARIS,
    BARIS,
  };
})();
window.Tanah = Tanah;
