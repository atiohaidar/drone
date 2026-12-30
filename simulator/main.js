// Shader, tiga arah visual, HUD, dan terbangnya.
const OPT = {
  1: {
    sun: [0.55, 0.72, -0.42],
    sunCol: [2.5, 2.35, 2.05],
    top: [0.24, 0.47, 0.68],
    hor: [0.72, 0.84, 0.86],
    glow: [0.25, 0.22, 0.15],
    amb: 1.05,
    fogD: 0.0004,
    fogK: 0.03,
    haze: 0.00012,
    expo: 0.62,
    flat: 1,
    mesh: 110,
    grass: 0,
  },
  2: {
    sun: [0.62, 0.42, -0.66],
    sunCol: [4.3, 3.5, 2.55],
    top: [0.17, 0.32, 0.52],
    hor: [0.66, 0.74, 0.78],
    glow: [0.95, 0.7, 0.42],
    amb: 0.8,
    fogD: 0.0024,
    fogK: 0.06,
    haze: 0.00016,
    expo: 0.68,
    flat: 0,
    mesh: 180,
    grass: 5000,
  },
  3: {
    sun: [0.6, 0.33, -0.72],
    sunCol: [6, 3.3, 1.5],
    top: [0.17, 0.25, 0.42],
    hor: [0.66, 0.5, 0.42],
    glow: [1.05, 0.5, 0.2],
    amb: 0.95,
    fogD: 0.0024,
    fogK: 0.045,
    haze: 0.00022,
    expo: 0.72,
    flat: 0,
    mesh: 300,
    grass: 26000,
  },
};
const $ = i => document.getElementById(i),
  V3 = BABYLON.Vector3,
  TEST = window.__test || {};
const COMMON = `
precision highp float;
uniform vec3 eye,sunDir,sunCol,skyTop,skyHor,glow; uniform float amb,fogD,fogK,haze,expo,flatS,time,clipY;
vec3 sky(vec3 v){float h=max(v.y,0.);vec3 c=mix(skyHor,skyTop,1.-exp(-h*3.6));float s=max(dot(v,sunDir),0.);return c+glow*(pow(s,5.)*.3+pow(s,40.)*.5)*(1.-.5*h);}
vec3 air(vec3 c,vec3 p){vec3 r=p-eye;float d=length(r);vec3 v=r/d;float ky=clamp(fogK*r.y,-6.,40.);float i=abs(ky)>.01?(1.-exp(-ky))/ky:1.;float a=fogD*exp(-fogK*max(eye.y,-2.))*i*d+haze*d;float t=exp(-a);return mix(sky(normalize(vec3(v.x,max(v.y,.015),v.z))),c,t);}
vec3 tone(vec3 c){c*=expo;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 lit(vec3 alb,vec3 n,float sh,float ao){float d=max(dot(n,sunDir),0.);vec3 a=mix(skyHor*vec3(.42,.44,.36),mix(skyHor,skyTop,.45)*1.05,n.y*.5+.5)*amb;return alb*(sunCol*d*sh+a*ao);}
`;
const S = BABYLON.Effect.ShadersStore;
S.objVertexShader = `precision highp float;attribute vec3 position,normal;attribute vec4 color;attribute vec2 uv;
#include<instancesDeclaration>
#ifdef INSTANCES
attribute vec4 tint;
#endif
uniform mat4 viewProjection;uniform float time,sway;varying vec3 vP,vN;varying vec4 vC,vT;varying vec2 vU;
void main(){
#include<instancesVertex>
vec4 w=finalWorld*vec4(position,1.);float k=sway*max(position.y-3.,0.)*.012;w.x+=sin(time*1.3+w.z*.12+position.y*.2)*k;w.z+=cos(time*1.1+w.x*.13)*k*.6;
vP=w.xyz;vN=mat3(finalWorld)*normal;vC=color;vU=uv;
#ifdef INSTANCES
vT=tint;
#else
vT=vec4(1.);
#endif
gl_Position=viewProjection*w;}`;
S.objFragmentShader =
  COMMON +
  `varying vec3 vP,vN;varying vec4 vC,vT;varying vec2 vU;uniform sampler2D leafT,bakeT;uniform vec3 paint;uniform float size;
void main(){if(vP.y<clipY)discard;vec3 n=normalize(vN),v=normalize(eye-vP);vec3 alb=vC.rgb*paint;
if(vU.x>=0.){vec4 t=texture2D(leafT,vU,-.6);float px=length(fwidth(vU*vec2(1024.,512.)));float a=t.a*(1.+min(px*.09,.9));if(a<.42)discard;
 alb=pow(t.rgb,vec3(2.2))*vT.rgb*.8;float b=vC.r;float sh=texture2D(bakeT,vP.xz/size+.5).b;sh=mix(1.,sh,.35);
 float w=clamp(dot(n,sunDir)*.62+.38,0.,1.);float tr=pow(max(dot(-v,sunDir),0.),4.)*.55;
 vec3 am=mix(skyHor*vec3(.3,.34,.24),mix(skyHor,skyTop,.45),n.y*.5+.5)*amb;
 vec3 c=alb*(sunCol*(w*b+tr*b)*sh*.8+am*b*b);gl_FragColor=vec4(tone(air(c,vP)),1.);return;}
if(dot(n,v)<0.)n=-n;alb*=vT.rgb;float g=vC.a;float sh=flatS>.5?1.:1.;
vec3 c=lit(alb,n,sh,.9);vec3 h=normalize(sunDir+v);float e=mix(8.,260.,g*g);float f=.04+.96*pow(1.-max(dot(n,v),0.),5.);
c+=sunCol*pow(max(dot(n,h),0.),e)*g*g*mix(.25,2.2,g)*max(dot(n,sunDir),0.);vec3 r=reflect(-v,n);c=mix(c,r.y>0.?sky(r):skyHor*.35,clamp(f*g*1.1,0.,.75));
gl_FragColor=vec4(tone(air(c,vP)),1.);}`;
S.landVertexShader = `precision highp float;attribute vec3 position,normal;uniform mat4 world,viewProjection;varying vec3 vP,vN;void main(){vec4 w=world*vec4(position,1.);vP=w.xyz;vN=normal;gl_Position=viewProjection*w;}`;
S.landFragmentShader =
  COMMON +
  `varying vec3 vP,vN;uniform sampler2D hT,bakeT,noiT;uniform float size,isFar;
void main(){if(vP.y<clipY)discard;vec3 p=vP;vec2 uv=p.xz/size+.5;float d=length(p-eye);
vec4 n1=texture2D(noiT,p.xz/61.),n2=texture2D(noiT,p.xz/9.7+.3),n3=texture2D(noiT,p.zx/2.3);vec4 n0=texture2D(noiT,p.xz/430.);vec4 n4=texture2D(noiT,p.xz/.83);
if(isFar>.5){n1=texture2D(noiT,p.xz/377.+.2);n2=mix(texture2D(noiT,p.zx/93.),texture2D(noiT,p.xz/217.),.5);}vec3 n;float sh=1.,ao=1.,tea=0.,fo=0.,h=p.y;
if(isFar>.5){n=normalize(vN);fo=smoothstep(.36,.5,n0.r);}
else{vec4 b=texture2D(bakeT,uv),t=texture2D(hT,uv);n=vec3((b.xy-.50196)*2.008,0.).xzy;n.y=sqrt(max(1.-dot(n.xz,n.xz),.02));sh=b.b;ao=b.a;h=t.r;fo=t.g;tea=t.b;}
float sl=1.-n.y;
if(flatS>.5){vec3 q=normalize(cross(dFdx(p),dFdy(p)));if(q.y<0.)q=-q;vec3 c=mix(vec3(.33,.46,.17),vec3(.22,.36,.15),smoothstep(.35,.5,n0.r));c=mix(c,vec3(.15,.27,.14),fo*.8);
 float r=step(.42,fract(h/1.5));c=mix(c,mix(vec3(.23,.36,.12),vec3(.4,.55,.18),r),step(.5,tea)*(1.-smoothstep(150.,320.,d)*.6));
 c=mix(c,vec3(.5,.45,.35),smoothstep(.26,.32,1.-q.y));c=mix(c,vec3(.62,.56,.42),1.-step(1.3,p.y));gl_FragColor=vec4(tone(air(lit(c,q,mix(.35,1.,smoothstep(.3,.6,sh)),1.),p)),1.);return;}
float fine=exp(-d*.022),mid=exp(-d*.005);
float g=n1.r*.6+n2.g*.4;vec3 grass=mix(vec3(.052,.095,.022),vec3(.15,.19,.055),smoothstep(.3,.7,g));grass=mix(grass,vec3(.24,.21,.1),smoothstep(.55,.8,n1.b)*.6);
grass*=mix(1.,.25+1.5*n3.r,fine)*mix(1.,.35+1.3*n2.r,mid)*mix(1.,.4+1.2*n4.g,exp(-d*.09))*(.55+.9*n1.g);grass=mix(grass,vec3(.2,.165,.1)*(.5+n2.g),smoothstep(.6,.72,n2.b*.6+n1.r*.4)*.55*mid);
vec3 c=mix(grass,vec3(.055,.05,.024)*(.6+.8*n2.r),fo*(isFar>.5?.0:.72));
if(isFar>.5){float cn=n1.g*.5+n2.r*.5;c=mix(grass*.8,vec3(.03,.055,.022)*(.35+1.3*cn),fo);}
vec3 rock=mix(vec3(.13,.12,.1),vec3(.27,.25,.21),n2.r)*(.6+.7*n1.g);float rk=smoothstep(.3,.42,sl+(n2.r-.5)*.22);c=mix(c,rock,rk);
n=normalize(n+vec3(n2.r-.5,0.,n2.b-.5)*.35*mid+vec3(n3.r-.5,0.,n3.g-.5)*.55*fine+vec3(n4.r-.5,0.,n4.b-.5)*.8*exp(-d*.06));
if(tea>.01){float ph=(h+(n1.r-.5)*.5)/.62,fw=fwidth(ph),x=fract(ph)-.5;float vis=1.-smoothstep(.22,.75,fw);float gap=smoothstep(.27,.43,abs(x));
 vec3 top=mix(vec3(.1,.17,.028),vec3(.25,.33,.06),n2.r*.7+n3.r*.5-.1);float lf=n4.g*.6+n3.g*.4;vec3 bush=top*mix(1.,.35+1.3*lf,exp(-d*.035))*mix(.75,1.25,n2.g);bush=mix(bush,vec3(.34,.42,.1),smoothstep(.62,.8,n4.r)*.5*exp(-d*.05));gap=clamp(gap+smoothstep(.62,.9,n3.b)*.35*fine,0.,1.);vec3 low=vec3(.045,.06,.018);
 vec3 tc=mix(mix(top*.72,low,.12),mix(bush,low,gap),vis);
 float pt=smoothstep(.012,.004,abs(fract((p.x*.55+p.z*.83)/64.+n0.r*.8)-.5));tc=mix(tc,vec3(.27,.19,.115)*(.7+.6*n2.r),pt);
 vec2 dn=normalize(n.xz+1e-4);vec3 tn=normalize(n+vec3(dn.x,0.,dn.y)*(-x*1.9)*vis*(1.-gap)*(1.-pt));c=mix(c,tc,tea);n=normalize(mix(n,tn,tea));ao*=mix(1.,1.-.6*gap*vis*(1.-pt),tea);}
float wet=1.-smoothstep(.5,2.2,p.y+(n2.r-.5)*1.4);if(isFar<.5){vec3 pb=mix(vec3(.2,.185,.16),vec3(.36,.34,.3),smoothstep(.25,.75,n4.g*.6+n2.r*.4));c=mix(c,pb*mix(1.,.45,smoothstep(.5,-.2,p.y)),wet);}
gl_FragColor=vec4(tone(air(lit(c,n,sh,ao),p)),1.);}`;
S.skyVertexShader = `precision highp float;attribute vec3 position;uniform mat4 viewProjection;uniform vec3 eye;varying vec3 vD;void main(){vD=position;gl_Position=viewProjection*vec4(position*7000.+eye,1.);}`;
S.skyFragmentShader =
  COMMON +
  `varying vec3 vD;uniform sampler2D noiT;void main(){vec3 v=normalize(vD);vec3 c=sky(v);float s=max(dot(v,sunDir),0.);
if(v.y>.0){vec2 q=v.xz/(v.y+.16);float n=texture2D(noiT,q*.045+time*.0004).r*.62+texture2D(noiT,q*.17+.4).r*.27+texture2D(noiT,q*.6).g*.11;
 float a=flatS>.5?smoothstep(.55,.57,n)*.65:smoothstep(.47,.74,n)*.85;a*=smoothstep(.02,.22,v.y);vec3 k=mix(skyHor*1.05,skyHor+sunCol*.13,smoothstep(.75,.5,n))+glow*pow(s,8.)*.7;c=mix(c,k,a);}
c+=sunCol*(flatS>.5?0.:smoothstep(.99975,.9999,s)*6.);gl_FragColor=vec4(tone(c),1.);}`;
S.waterVertexShader = S.landVertexShader;
S.waterFragmentShader =
  COMMON +
  `varying vec3 vP,vN;uniform sampler2D noiT,hT,bakeT,mirT;uniform float size,mirror;uniform vec2 res;
void main(){vec3 v=normalize(eye-vP);float d=length(eye-vP);vec2 uv=vP.xz/size+.5;float dep=max(vP.y-texture2D(hT,uv).r,0.);
if(flatS>.5){vec3 c=mix(vec3(.45,.68,.66),vec3(.16,.42,.46),smoothstep(.1,1.6,dep));c=mix(c,vec3(.85),step(dep,.14));gl_FragColor=vec4(tone(air(lit(c,vec3(0.,1.,0.),1.,1.),vP)),1.);return;}
vec2 a=texture2D(noiT,vP.xz/vec2(7.,13.)+vec2(.0,time*.035)).rb+texture2D(noiT,vP.xz/vec2(2.6,4.1)+vec2(.01,time*.08)).gr-1.;float k=.32/(1.+d*.012);vec3 n=normalize(vec3(a.x*k,1.,a.y*k));
float f=.03+.97*pow(1.-max(dot(n,v),0.),5.);vec3 r=reflect(-v,n);r.y=abs(r.y);vec3 rf=mix(skyHor*.33*vec3(.7,.85,.6),sky(r),smoothstep(.12,.55,r.y+f*.25));
if(mirror>.5){vec2 s=gl_FragCoord.xy/res;s.x=1.-s.x;rf=pow(texture2D(mirT,vec2(1.-s.x,s.y)+n.xz*.07).rgb,vec3(2.2))*1.25/expo*.75;}
float sh=texture2D(bakeT,uv).b;vec3 body=mix(vec3(.11,.105,.07),vec3(.016,.04,.034),smoothstep(0.,1.7,dep))*(sunCol*.3*sh+skyHor*.6);vec3 c=mix(body,rf,clamp(f+.04,0.,1.));
c+=sunCol*pow(max(dot(r,sunDir),0.),220.)*1.6*sh;float fo=smoothstep(.5,.0,dep+(texture2D(noiT,vP.xz/3.1+vec2(0.,time*.05)).g-.5)*.9);c=mix(c,vec3(.5)*(sunCol*.25*sh+skyHor*.5),fo*.45);
gl_FragColor=vec4(tone(air(c,vP)),1.);}`;
S.grassVertexShader = `precision highp float;attribute vec3 position;attribute vec2 uv;
#include<instancesDeclaration>
attribute vec4 tint;uniform mat4 viewProjection;uniform vec3 eye;uniform float time,size,range;uniform sampler2D hT;varying vec3 vP;varying vec2 vU;varying float vR,vK;
void main(){vec2 s=tint.xy*range;vec2 g=s+range*floor((eye.xz-s)/range+.5);vec4 t=texture2D(hT,g/size+.5);float d=distance(g,eye.xz);float k=(1.-smoothstep(range*.3,range*.48,d));
float ok=step(1.6,t.r)*(1.-step(.12,t.b));float sc=(.55+tint.z*.7)*k*ok;float a=tint.w*6.28;vec3 q=position;q.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.xz;q*=vec3(sc,sc*(1.-.45*t.g),sc);
vK=position.y;q.x+=sin(time*1.8+g.x*.4+g.y*.23)*.09*vK*sc;vP=vec3(g.x,t.r-.04,g.y)+q;vU=uv;vR=tint.z;gl_Position=viewProjection*vec4(vP,1.);}`;
S.grassFragmentShader =
  COMMON +
  `varying vec3 vP;varying vec2 vU;varying float vR,vK;uniform sampler2D noiT,bakeT;uniform float size;
void main(){if(vP.y<clipY)discard;float x=vU.x*9.,id=floor(x),fx=fract(x)-.5;float hh=.55+.45*fract(sin(id*12.9+vR*78.)*43758.);float lean=(fract(sin(id*7.1+vR*31.)*9571.)-.5)*.8*vU.y;if(abs(fx+lean)>.2*(1.-vU.y/hh)||vU.y>hh)discard;
float g=texture2D(noiT,vP.xz/61.).r*.6+.2;vec3 c=mix(vec3(.05,.09,.02),vec3(.17,.21,.06),smoothstep(.3,.7,g))*(.35+1.1*vK);c=mix(c,vec3(.3,.26,.12),step(.82,vR)*.7);
float sh=texture2D(bakeT,vP.xz/size+.5).b;vec3 v=normalize(eye-vP);float tr=pow(max(dot(-v,sunDir),0.),4.);gl_FragColor=vec4(tone(air(lit(c,vec3(0.,1.,0.),sh,.9)+c*sunCol*tr*sh*.5,vP)),1.);}`;
S.propVertexShader = S.landVertexShader.replace('vN=normal', 'vN=position');
S.propFragmentShader =
  COMMON +
  `varying vec3 vP,vN;uniform float spin;void main(){float r=length(vN.xz)/.06;if(r>1.)discard;float a=atan(vN.z,vN.x);float b=pow(abs(cos(a+spin)),14.);gl_FragColor=vec4(tone(vec3(.05)+skyHor*.12),(.1+.34*b)*smoothstep(1.,.93,r)*smoothstep(.06,.2,r));}`;

if (World.shaders) {
  World.shaders(S, COMMON);
  Object.assign(OPT[2], World.opt);
}
const JB = World.gerbangJembatan ?? 5; // gerbang yang tergantung di bawah jembatan, -1 = tidak ada

let engine,
  scene,
  cam,
  opt = 0,
  mats = [],
  bake = {},
  tex = {},
  M = {},
  pipe,
  mir;
const U = [
  'world',
  'viewProjection',
  'eye',
  'sunDir',
  'sunCol',
  'skyTop',
  'skyHor',
  'glow',
  'amb',
  'fogD',
  'fogK',
  'haze',
  'expo',
  'flatS',
  'time',
  'clipY',
  'size',
  'isFar',
  'sway',
  'paint',
  'mirror',
  'res',
  'range',
  'spin',
  'org',
  'cut',
  'bend',
  'kabut',
];
function mat(kind, samplers, set, extra = {}) {
  const m = new BABYLON.ShaderMaterial(kind + mats.length, scene, kind, {
    attributes: ['position', 'normal', 'color', 'uv', 'tint'].filter(a =>
      S[kind + 'VertexShader'].includes(a),
    ),
    uniforms: U,
    samplers,
    ...extra,
  });
  m.backFaceCulling = false;
  m.setFloat('size', SIZE);
  m.setFloat('clipY', -999);
  m.setFloat('sway', 0);
  m.setColor3('paint', new BABYLON.Color3(1, 1, 1));
  m.setFloat('isFar', 0);
  m.setFloat('mirror', 0);
  m.setFloat('cut', 0);
  m.setFloat('bend', 0);
  samplers.forEach(s => {
    const t = {
      hT: tex.h,
      noiT: tex.n,
      leafT: tex.leaf,
      bakeT: tex.bake,
      mirT: tex.n,
      fieldT: tex.field,
      skyT: tex.sky,
      bukT: tex.bukit,
      tanahT: tex.tanah,
      kanT: tex.kanopi,
    }[s];
    if (t) m.setTexture(s, t);
  });
  for (const k in set || {}) m.setFloat(k, set[k]);
  mats.push(m);
  return m;
}
const thin = (mesh, list, tint) => {
  const n = list.length,
    a = new Float32Array(Math.max(1, n) * 16),
    b = new Float32Array(Math.max(1, n) * 4);
  list.forEach((t, k) => {
    const c = Math.cos(t[4]) * t[3],
      s = Math.sin(t[4]) * t[3],
      o = k * 16;
    a[o] = c;
    a[o + 2] = s;
    a[o + 5] = t[3] * (0.9 + t[5] * 0.25);
    a[o + 8] = -s;
    a[o + 10] = c;
    a[o + 12] = t[0];
    a[o + 13] = t[1];
    a[o + 14] = t[2];
    a[o + 15] = 1;
    b.set(tint(t[5], t), k * 4);
  });
  mesh.thinInstanceSetBuffer('matrix', a, 16, false);
  mesh.thinInstanceSetBuffer('tint', b, 4, false);
  mesh.thinInstanceCount = n;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.setEnabled(n > 0);
};
const pTint = r => [0.72 + r * 0.5, 0.8 + r * 0.32, 0.62 + r * 0.3, 1],
  lTint = r => [0.85 + r * 0.7, 0.9 + r * 0.25, 0.6 + r * 0.3, 1],
  one = r => [0.88 + r * 0.24, 0.9 + r * 0.2, 0.88 + r * 0.2, 1];

async function boot() {
  const bar = p => {
    $('lp').style.width = p * 100 + '%';
  };
  if (!window.BABYLON) {
    $('load').textContent = 'Babylon.js gagal dimuat. Cek koneksi lalu muat ulang.';
    return;
  }
  if (window.Mutu) await Mutu.siap; // pengguna memilih mutu grafik dulu (mutu.js)
  await bakeHeight(bar);
  placeTrees();
  engine = new BABYLON.Engine($('c'), !(window.Mutu && Mutu.p.hemat), {
    powerPreference: 'high-performance',
    preserveDrawingBuffer: !!TEST.shot,
    stencil: false,
  });
  window.Hemat?.siapkan(engine);
  scene = new BABYLON.Scene(engine);
  scene.useRightHandedSystem = true;
  scene.skipPointerMovePicking = true;
  scene.autoClear = false;
  cam = new BABYLON.FreeCamera('cam', new V3(0, 20, 0), scene);
  cam.minZ = 0.16;
  cam.maxZ = 9000;
  cam.fov = 0.92;
  const hd = new Uint16Array(HN * HN * 4),
    hf = BABYLON.ToHalfFloat;
  for (let k = 0; k < HN * HN; k++) {
    hd[k * 4] = hf(World.h[k]);
    hd[k * 4 + 1] = hf(World.forest[k]);
    hd[k * 4 + 2] = hf(World.tea[k]);
    hd[k * 4 + 3] = 15360;
  }
  tex.h = new BABYLON.RawTexture(
    hd,
    HN,
    HN,
    5,
    scene,
    false,
    false,
    2,
    BABYLON.Constants.TEXTURETYPE_HALF_FLOAT,
  );
  tex.h.wrapU = tex.h.wrapV = 0;
  if (World.field) {
    tex.field = BABYLON.RawTexture.CreateRGBATexture(World.field, HN, HN, scene, false, false, 2);
    tex.field.wrapU = tex.field.wrapV = 0;
    await World.muat(scene);
  }
  tex.n = noiseTex(scene);
  tex.leaf ||= foliageTex(scene);
  tex.bake = BABYLON.RawTexture.CreateRGBATexture(new Uint8Array(HN * HN * 4), HN, HN, scene, true, false, 3);
  tex.bake.wrapU = tex.bake.wrapV = 0;
  tex.bake.anisotropicFilteringLevel = 4;
  M.sky = BABYLON.MeshBuilder.CreateIcoSphere('sky', { radius: 1, subdivisions: 4 }, scene);
  M.sky.material = mat('sky', ['noiT', 'skyT', 'bukT']);
  M.sky.alwaysSelectAsActiveMesh = true;
  const LT = ['hT', 'bakeT', 'noiT', 'fieldT', 'tanahT', 'kanT', 'skyT'];
  M.land = mat('land', LT);
  M.far = gridMesh(
    'far',
    scene,
    World.ukuranJauh ? 110 : 144,
    World.ukuranJauh || 9000,
    (x, z) =>
      Math.max(Math.abs(x), Math.abs(z)) < HALF - 20
        ? -40
        : H(x, z) - (Math.max(Math.abs(x), Math.abs(z)) < HALF + 60 ? 3 : 0),
    (x, z) => Math.max(Math.abs(x), Math.abs(z)) < HALF - 70,
    1.7,
  );
  M.far.material = mat('land', LT, { isFar: 1 });
  M.water = BABYLON.MeshBuilder.CreateGround('w', { width: SIZE, height: SIZE }, scene);
  M.water.material = mat('water', ['noiT', 'hT', 'bakeT', 'mirT']);
  const O = ['leafT', 'bakeT'],
    tree = mat('obj', O, { sway: 1 }),
    solid = mat('obj', O);
  M.p0 = pineGeo(84, 5).mesh('p0', scene);
  M.p1 = pineGeo(15, 5, 1).mesh('p1', scene);
  M.l0 = leafGeo(80, 9).mesh('l0', scene);
  M.l1 = leafGeo(15, 9, 1).mesh('l1', scene);
  M.pc = conePine().mesh('pc', scene);
  M.lc = ballTree().mesh('lc', scene);
  M.sh = shrubGeo().mesh('sh', scene);
  for (const k of ['p0', 'p1', 'l0', 'l1', 'pc', 'lc', 'sh']) M[k].material = tree;
  thin(M.sh, World.shrub, lTint);
  thin(M.pc, World.pine, one);
  thin(M.lc, World.leaf, one);
  M.via = viaductGeo().mesh('via', scene);
  M.via.material = solid;
  M.train = trainGeo().mesh('train', scene);
  M.train.material = solid;
  M.train.position.z = TRACK_Z;
  M.train.alwaysSelectAsActiveMesh = true;
  const R = rng(21),
    rocks = [];
  for (let k = 0; k < 260; k++) {
    const z = (R() - 0.5) * 800,
      s = R() < 0.5 ? -1 : 1,
      x = riverX(z) + s * (World.batu ? 3 + R() * 5 : 6 + R() * 9);
    rocks.push([x, groundAt(x, z) + 0.1, z, (0.4 + R() ** 3 * 2.6) * (World.batu || 1), R() * 6, R()]);
  }
  M.rock = rockGeo().mesh('rock', scene);
  M.rock.material = solid;
  thin(M.rock, rocks, World.tint?.batu || one);
  // gerbang
  COURSE.forEach((g, i) => {
    const y0 = Math.max(0, groundAt(g[0], g[1])),
      y = i === JB ? World.bawahJembatan || 13 : y0 + g[2];
    g.p = new V3(g[0], y, g[1]);
    g.leg = y - y0 + 0.5;
  });
  const melayang = World.gerbangTiang === 0,
    W0 = melayang && gerbangMelayang(); // di atas lembah: tanpa kaki dan tali
  COURSE.forEach((g, i) => {
    const a = i ? COURSE[i - 1].p : new V3(START[0], 0, START[1]),
      b = COURSE[(i + 1) % 10].p,
      d = b.subtract(a);
    if (i === JB) return;
    g.m = (W0 || gateGeo(g.leg)).mesh('g' + i, scene);
    g.m.position = g.p;
    g.m.rotation.y = Math.atan2(d.x, d.z);
    g.m.material = mat('obj', O);
  });
  // drone
  D.node = new BABYLON.TransformNode('drone', scene);
  D.node.rotationQuaternion = null;
  M.dr = droneGeo().mesh('dr', scene);
  M.dr.material = solid;
  M.dr.parent = D.node;
  M.prop = mat('prop', [], {}, { needAlphaBlending: true });
  World.motors.forEach((m, i) => {
    const q = BABYLON.MeshBuilder.CreateGround('q' + i, { width: 0.125, height: 0.125 }, scene);
    q.position.set(...m);
    q.parent = D.node;
    q.material = M.prop;
  });
  World.pasang?.();
  $('dots').innerHTML = COURSE.map(() => '<i></i>').join('');
  buildPath();
  reset();
  mats.forEach(m => m.onCompiled || (m.onError = (e, x) => console.error('shader', m.name, x)));
  await setOpt(TEST.opt || +(location.hash.match(/^#opsi-([123])$/) || [])[1] || 2);
  if (location.hash === '#menu') act('menu');
  inginSentuh = tanpaPapan();
  kontrolLayar();
  $('load').hidden = true;
  engine.runRenderLoop(frame);
  addEventListener('resize', () => engine.resize());
}
async function setOpt(n) {
  if (n === opt) return;
  if (SAWAH !== (n === 2)) {
    location.hash = '#opsi-' + n;
    location.reload();
    return;
  } // dunia lain: muat ulang
  const o = OPT[n],
    L = Math.hypot(...o.sun),
    s = o.sun.map(e => e / L);
  if (!bake[n]) {
    $('load').hidden = false;
    bake[n] = await bakeLight(s, p => ($('lp').style.width = p * 100 + '%'));
    $('load').hidden = true;
  }
  opt = n;
  tex.bake.update(bake[n]);
  const v = a => BABYLON.Vector3.FromArray(a);
  for (const m of mats) {
    m.setVector3('sunDir', v(s));
    m.setVector3('sunCol', v(o.sunCol));
    m.setVector3('skyTop', v(o.top));
    m.setVector3('skyHor', v(o.hor));
    m.setVector3('glow', v(o.glow));
    for (const k of ['amb', 'fogD', 'fogK', 'haze', 'expo']) m.setFloat(k, o[k]);
    m.setFloat('flatS', o.flat);
  }
  M.near?.dispose();
  M.near = gridMesh('near', scene, o.mesh, SIZE, (x, z) => groundAt(x, z));
  M.near.material = M.land;
  for (const k of ['pc', 'lc']) M[k].setEnabled(!!o.flat);
  M.sh.setEnabled(!o.flat);
  if (!SAWAH) for (const k of ['p0', 'p1', 'l0', 'l1']) M[k].setEnabled(false);
  lodT = 0;
  M.grass?.dispose();
  M.grass = null;
  if (o.grass) {
    const g = new Geo(),
      w = 0.55,
      h = 0.8;
    for (const a of n === 3 ? [0, 1.05, 2.1] : [0, 1.57]) {
      const c = Math.cos(a) * w,
        q = Math.sin(a) * w;
      g.quad(
        [-c, 0, -q],
        [c, 0, q],
        [c, h, q],
        [-c, h, -q],
        [0, 1, 0],
        [1, 1, 1, 1],
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      );
    }
    M.grass = g.mesh('gr', scene);
    M.gm ||= mat('grass', ['hT', 'noiT', 'bakeT', 'fieldT']);
    M.gm.setFloat('range', n === 3 ? 74 : 40);
    M.grass.material = M.gm;
    const R = rng(4),
      a = new Float32Array(o.grass * 16),
      b = new Float32Array(o.grass * 4);
    for (let k = 0; k < o.grass; k++) {
      a[k * 16] = a[k * 16 + 5] = a[k * 16 + 10] = a[k * 16 + 15] = 1;
      for (let e = 0; e < 4; e++) b[k * 4 + e] = R();
    }
    M.grass.thinInstanceSetBuffer('matrix', a, 16);
    M.grass.thinInstanceSetBuffer('tint', b, 4);
    M.grass.alwaysSelectAsActiveMesh = true;
    if (!M.gmInit) {
      M.gmInit = 1;
      opt = 0;
      return setOpt(n);
    }
  }
  pipe?.dispose();
  pipe = null;
  mir?.dispose();
  mir = null;
  M.water.material.setFloat('mirror', 0);
  if (n === 3) {
    pipe = new BABYLON.DefaultRenderingPipeline('p', false, scene, [cam]);
    pipe.samples = 4;
    pipe.bloomEnabled = true;
    pipe.bloomThreshold = 0.8;
    pipe.bloomWeight = 0.3;
    pipe.bloomKernel = 72;
    pipe.bloomScale = 0.5;
    pipe.imageProcessingEnabled = false;
    pipe.grainEnabled = true;
    pipe.grain.intensity = 4;
    pipe.grain.animated = true;
    mir = new BABYLON.MirrorTexture('m', 512, scene, false);
    mir.mirrorPlane = new BABYLON.Plane(0, -1, 0, 0);
    mir.renderList = [M.sky, M.near, M.far, M.p1, M.l1, M.via, M.train];
    mir.onBeforeRender = () => mats.forEach(m => m.setFloat('clipY', -0.05));
    mir.onAfterRender = () => mats.forEach(m => m.setFloat('clipY', -999));
    M.water.material.setTexture('mirT', mir);
    M.water.material.setFloat('mirror', 1);
  }
  document.querySelectorAll('[data-o]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.o === n));
  mini();
  hud();
  if (!window.Tempat?.lancar) res = 1;
  scaling();
  slow = 0; // tempat.js sudah memilih ketajaman awal, jangan ditimpa
}
// Pohon dekat pakai model penuh, yang jauh pakai versi ringan
let lodT = 0;
function lod() {
  if (World.lod) return World.lod(true);
  const c = cam.position,
    r = (opt === 3 ? 130 : 75) ** 2;
  for (const [L, a, b, t] of [
    [World.pine, 'p0', 'p1', pTint],
    [World.leaf, 'l0', 'l1', lTint],
  ]) {
    const n = [],
      f = [];
    for (const q of L) ((q[0] - c.x) ** 2 + (q[2] - c.z) ** 2 < r ? n : f).push(q);
    thin(M[a], n, t);
    thin(M[b], f, t);
  }
}

// ---------- terbang ----------
const D = {
    p: new V3(),
    v: new V3(),
    yaw: 0,
    pitch: 0,
    roll: 0,
    gate: 0,
    t: 0,
    auto: true,
    s: 0,
    fpv: false,
    pemain: false,
    menu: false,
  },
  keys = {},
  stick = { l: [0, 0], r: [0, 0] };
let path = [],
  res = 1,
  slow = 0;
function buildPath() {
  const P = [
    new V3(START[0], groundAt(START[0], START[1]) + START[2], START[1]),
    ...COURSE.map(g => g.p.clone()),
    ...(
      World.pulang || [
        [40, 40, 16],
        [-10, 140, 14],
      ]
    ).map(p => new V3(p[0], groundAt(p[0], p[1]) + p[2], p[1])),
  ];
  path = BABYLON.Curve3.CreateCatmullRomSpline(P, 60, true).getPoints();
  for (const p of path) p.y = Math.max(p.y, groundAt(p.x, p.z) + 2.4);
  for (let k = 0; k < 4; k++)
    path.forEach((p, i) => {
      p.y = (path[(i + path.length - 1) % path.length].y + p.y * 2 + path[(i + 1) % path.length].y) / 4;
    });
  World.jalur?.(path);
  path.L = path.reduce((s, p, i) => s + V3.Distance(p, path[(i + 1) % path.length]), 0);
  path.d = [];
  let s = 0;
  path.forEach((p, i) => {
    path.d.push(s);
    s += V3.Distance(p, path[(i + 1) % path.length]);
  });
}
function at(s) {
  s = ((s % path.L) + path.L) % path.L;
  let a = 0,
    b = path.length - 1;
  while (a < b) {
    const m = (a + b + 1) >> 1;
    path.d[m] <= s ? (a = m) : (b = m - 1);
  }
  const q = path[(a + 1) % path.length],
    e = (s - path.d[a]) / Math.max(1e-6, V3.Distance(path[a], q));
  return V3.Lerp(path[a], q, Math.min(1, e));
}
function reset() {
  D.p.copyFrom(path[0]);
  D.v.setAll(0);
  const a = at(12);
  D.yaw = Math.atan2(a.x - D.p.x, -(a.z - D.p.z));
  D.gate = 0;
  D.t = 0;
  D.s = 0;
  D.pitch = D.roll = 0;
  first = World.baru = true;
  World.dariTanah = false;
}
let first = true,
  last = performance.now(),
  time = 0;
const still = matchMedia('(prefers-reduced-motion:reduce)'),
  camP = new V3(),
  camT = new V3();
function fly(dt) {
  const k = c => (keys[c] ? 1 : 0),
    x = {
      th: k('KeyW') - k('KeyS') - stick.l[1],
      yw: k('KeyD') - k('KeyA') + stick.l[0],
      pt: k('ArrowUp') - k('ArrowDown') - stick.r[1],
      rl: k('ArrowRight') - k('ArrowLeft') + stick.r[0],
    };
  if (x.th || x.yw || x.pt || x.rl) D.auto = false;
  if (World.terbang?.(dt));
  else if (D.auto) {
    D.s += 9 * dt;
    const p = at(D.s),
      q = at(D.s + 7),
      r = at(D.s + 14),
      v = q.subtract(p).normalize(),
      y = Math.atan2(r.x - p.x, -(r.z - p.z));
    let dy = y - D.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    D.yaw += dy * Math.min(1, 2.4 * dt);
    D.v = v.scale(9);
    D.p.copyFrom(p);
    D.roll += (dy * 1.1 - D.roll) * Math.min(1, 3 * dt);
    D.pitch += (0.2 - D.pitch) * Math.min(1, 3 * dt);
  } else {
    // angka mode P dari DronePhysics.ts: percepatan 18, hambatan 1.8
    D.yaw += x.yw * 1.7 * dt;
    const s = Math.sin(D.yaw),
      c = Math.cos(D.yaw),
      ax = s * x.pt + c * x.rl,
      az = -c * x.pt + s * x.rl;
    D.v.x += ax * 18 * dt;
    D.v.z += az * 18 * dt;
    D.v.y += x.th * 6 * dt;
    const f = Math.exp(-(x.pt || x.rl ? 1.8 : 2.8) * dt);
    D.v.x *= f;
    D.v.z *= f;
    D.v.y *= Math.exp(-1.8 * dt);
    D.p.addInPlace(D.v.scale(dt));
    D.pitch += (x.pt * 0.38 - D.pitch) * Math.min(1, 7 * dt);
    D.roll += (x.rl * 0.38 - D.roll) * Math.min(1, 7 * dt);
    const g = Math.max(0.1, groundAt(D.p.x, D.p.z) + 0.12);
    if (D.p.y < g) {
      D.p.y = g;
      D.v.y = 0;
    }
    {
      const b = World.batas || 430;
      D.p.x = Math.max(-b, Math.min(b, D.p.x));
      D.p.z = Math.max(-b, Math.min(b, D.p.z));
    }
    World.tabrak?.(D);
  }
  D.t += dt;
  if (V3.Distance(D.p, COURSE[D.gate].p) < 3) {
    D.gate = (D.gate + 1) % 10;
    if (!D.gate) {
      World.selesaiPutaran?.(D.t);
      D.t = 0;
    }
  }
}
function frame() {
  const now = performance.now(),
    raw = now - last;
  last = now;
  const dt = Math.min(0.05, raw / 1000);
  const hold = still.matches && D.auto;
  World.sebelumBingkai?.();
  if (!hold && !TEST.shot) {
    time += dt;
    if (!D.menu || World.jalanTerus?.()) fly(dt);
    else D.s = D.s;
  }
  if (TEST.shot && !TEST.done) {
    TEST.done = 1;
    time = TEST.time ?? 21;
    D.s = TEST.s;
    fly(0.0001);
    for (let k = 0; k < 40; k++) {
      D.s -= 9 * 0.033;
    }
    for (let k = 0; k < 40; k++) fly(0.033);
    D.t = TEST.s / 9;
    D.gate = 0;
    COURSE.forEach((g, i) => {
      let b = 0,
        m = 1e9;
      path.forEach((p, k) => {
        const e = V3.Distance(p, g.p);
        if (e < m) {
          m = e;
          b = path.d[k];
        }
      });
      if (b < D.s) D.gate = i + 1;
    });
    D.gate %= 10;
    first = true;
  }
  M.train.position.x = ((time * 14 + (TEST.train ?? 60)) % 800) - 320;
  const s = Math.sin(D.yaw),
    c = Math.cos(D.yaw),
    f = new V3(s, 0, -c);
  D.node.position.copyFrom(D.p);
  if (!hold && !TEST.shot) D.node.position.y += Math.sin(time * 2) * 0.006;
  D.node.rotation.set(-D.pitch, -D.yaw, -D.roll);
  M.dr.setEnabled(!D.fpv);
  World.motors.forEach((_, i) => scene.getMeshByName('q' + i).setEnabled(!D.fpv));
  let P, T;
  if (D.menu && World.pandangMenu) {
    P = V3.FromArray(World.pandangMenu[0]);
    T = V3.FromArray(World.pandangMenu[1]);
  } else if (D.menu) {
    const a = D.yaw - 0.9;
    P = D.p.add(new V3(-Math.sin(a) * 0.62, 0.17, Math.cos(a) * 0.62));
    T =
      innerWidth <= 700
        ? D.p.add(new V3(Math.sin(a), -0.62, -Math.cos(a)).scale(3))
        : D.p
            .add(new V3(Math.sin(a), 0, -Math.cos(a)).scale(6))
            .add(
              new V3(
                ((-Math.cos(a) * 0.95 * 6) / 0.62) * 0.11,
                -0.2,
                ((-Math.sin(a) * 0.95 * 6) / 0.62) * 0.11,
              ),
            );
  } else if (D.fpv) {
    P = D.p.add(f.scale(0.1));
    T = P.add(f.scale(5));
    T.y -= 0.5;
  } else {
    P = D.p.subtract(f.scale(1.02));
    P.y += 0.3;
    T = D.p.add(f.scale(6));
    T.y -= 0.55;
  }
  const g = groundAt(P.x, P.z) + 0.3;
  if (P.y < g) P.y = g;
  if (first) {
    camP.copyFrom(P);
    camT.copyFrom(T);
    first = false;
  }
  const q = D.fpv || D.menu ? 1 : 1 - Math.exp(-14 * dt);
  V3.LerpToRef(camP, P, q, camP);
  V3.LerpToRef(camT, T, q, camT);
  cam.position.copyFrom(camP);
  cam.setTarget(camT);
  World.kamera?.(dt);
  if (World.lod) World.lod();
  else if (!OPT[opt].flat && (lodT -= dt) <= 0) {
    lod();
    lodT = 0.4;
  }
  const E = cam.position,
    W = engine.getRenderWidth(),
    Hh = engine.getRenderHeight();
  World.tiapFrame?.(E);
  for (const m of mats) {
    m.setVector3('eye', E);
    m.setFloat('time', time);
  }
  M.water.material.setVector2('res', new BABYLON.Vector2(W, Hh));
  M.prop.setFloat('spin', TEST.shot ? 0.6 : time * 31);
  COURSE.forEach((g, i) => {
    if (g.m)
      g.m.material.setColor3(
        'paint',
        i === D.gate ? new BABYLON.Color3(0.9, 0.13, 0.025) : new BABYLON.Color3(0.62, 0.62, 0.58),
      );
  });
  scene.render();
  World.sesudahBingkai?.();
  hud(raw);
  window.Info?.bingkai(raw, performance.now() - now);
}
// ---------- HUD ----------
let fr = [],
  pt = 0,
  menuWas,
  kaliHud = 0;
const vals = document.querySelectorAll('[data-v]');
function hud(raw) {
  $('h1').hidden = D.menu || opt !== 1;
  $('h2').hidden = D.menu || opt !== 2;
  $('h3').hidden = D.menu || opt !== 3;
  $('menu').hidden = !D.menu;
  if (!raw) return;
  const alt = Math.max(0, D.p.y - Math.max(0, groundAt(D.p.x, D.p.z))),
    z = (n, k = 1) =>
      n
        .toFixed(k)
        .replace(/^-(0(\.0+)?)$/, '$1')
        .replace('.', ','),
    t = D.t,
    V = {
      g: D.gate + 1 + '/10',
      t: String((t / 60) | 0).padStart(2, '0') + '.' + String((t % 60) | 0).padStart(2, '0'),
      s: z(Math.hypot(D.v.x, D.v.z)),
      h: z(alt),
      w: '2,4',
      d: (World.jarak ? World.jarak() : Math.hypot(D.p.x - START[0], D.p.z - START[1])).toFixed(0),
      vs: z(D.v.y),
    },
    putus = !!World.putus?.();
  if (putus) V.s = V.h = V.d = V.vs = '–'; // sinyal hilang: tidak ada data dari drone
  const ringan = !TEST.shot && window.Mutu && Mutu.p.hp,
    giliran = kaliHud++; // HP lemah: angka tiap 4 bingkai, peta kecil tiap 3 bingkai
  if (!ringan || giliran % 4 === 0)
    vals.forEach(e => {
      const v = V[e.dataset.v];
      if (e.textContent !== v) e.textContent = v;
    });
  [...$('dots').children].forEach((e, i) => (e.className = i < D.gate ? 'd' : i === D.gate ? 'a' : ''));
  $('hor').setAttribute('transform', `rotate(${-D.roll * 57}) translate(0 ${D.pitch * 40})`);
  const el = $('mark'),
    w = $('ui').clientWidth,
    h = $('ui').clientHeight,
    U = World.tanda?.(),
    G = U ? U.p : COURSE[D.gate].p.add(new V3(0, D.gate === JB ? 0 : 3, 0)),
    q = V3.TransformCoordinates(G, cam.getViewMatrix());
  el.hidden = D.menu || U === null;
  const fy = 1 / Math.tan(cam.fov / 2),
    full = h,
    beh = q.z > -0.1,
    zz = Math.max(0.1, Math.abs(q.z));
  let X = (((q.x * fy) / zz) * full) / 2 + w / 2,
    Y = full / 2 - (((q.y * fy) / zz) * full) / 2;
  if (beh) {
    X = q.x > 0 ? w : 0;
    Y = h / 2;
  }
  X = Math.max(40, Math.min(w - 40, X));
  Y = Math.max(88, Math.min(h - 170, Y));
  el.style.transform = `translate(${X}px,${Y}px) translate(-50%,-100%)`;
  $('md').textContent = Math.round(U ? U.jarak : V3.Distance(D.p, COURSE[D.gate].p)) + ' m';
  if (opt === 2 && !putus && (!ringan || giliran % 3 === 1)) mini(1);
  fr.push(raw);
  if ((pt += raw) > 700) {
    const a = fr.reduce((x, y) => x + y) / fr.length,
      b = [...fr].sort((x, y) => y - x)[Math.floor(fr.length * 0.05)];
    $('perf').textContent =
      `${Math.round(1000 / a)} fps · frame terlambat ${b.toFixed(0)} ms · resolusi ${Math.round(res * 100)}%`;
    fr = [];
    pt = 0;
    if (!TEST.shot && !document.hidden) {
      if (a > 21) {
        if (++slow > 1 && res > 0.5) {
          res = Math.max(0.5, res - 0.12);
          scaling();
          slow = 0;
        }
      } else slow = 0;
    }
  }
}
function scaling() {
  const d = Math.min(devicePixelRatio || 1, TEST.shot ? 2 : window.Mutu ? Mutu.p.dpr : 1.5);
  engine.setHardwareScalingLevel(1 / (d * res));
}
let base;
function mini(live) {
  const c = $('mini'),
    x = c.getContext('2d'),
    n = 296,
    W = World.peta,
    LX = W ? W.lx : 375,
    LZ = W ? W.lz : 450,
    cx = W ? W.cx : 10,
    cz = W ? W.cz : -50;
  if (!live || !base)
    if (W) base = W.dasar(n);
    else {
      base = document.createElement('canvas');
      base.width = base.height = n;
      const b = base.getContext('2d'),
        im = b.createImageData(n, n);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const wx = cx + (i / n - 0.5) * LX,
            wz = cz + (j / n - 0.5) * LZ,
            y = groundAt(wx, wz),
            l = 0.72 + Math.max(-0.35, Math.min(0.35, (groundAt(wx + 2, wz - 2) - y) * -0.22)),
            f = bilinear(World.forest, wx, wz),
            t = bilinear(World.tea, wx, wz),
            k = (j * n + i) * 4,
            a = World.warnaPeta
              ? World.warnaPeta(wx, wz, y)
              : y < 0.1
                ? [70, 98, 100]
                : t > 0.5
                  ? [150, 168, 96]
                  : f > 0.5
                    ? [84, 104, 72]
                    : [140, 146, 108];
          for (let e = 0; e < 3; e++) im.data[k + e] = a[e] * l * 1.15;
          im.data[k + 3] = 255;
        }
      b.putImageData(im, 0, 0);
      b.fillStyle = '#eceae2';
      for (let i = 0; i < n; i++)
        b.fillRect(i, ((trackZ(cx + (i / n - 0.5) * LX) - cz) / LZ + 0.5) * n - 1.5, 1.5, 3);
    }
  const Q = (a, b) => [((a - cx) / LX + 0.5) * n, ((b - cz) / LZ + 0.5) * n];
  x.drawImage(base, 0, 0);
  COURSE.forEach((g, i) => {
    if (g.m && !g.m.isEnabled()) return;
    const [a, b] = Q(g[0], g[1]);
    x.beginPath();
    x.arc(a, b, i === D.gate ? 9 : 5, 0, 7);
    x.fillStyle = i === D.gate ? '#f2622a' : i < D.gate ? '#ffffff70' : '#fff';
    x.fill();
  });
  const bt = World.letakBot?.();
  if (bt) {
    const [a, b] = Q(bt.x, bt.z);
    x.beginPath();
    x.arc(a, b, 8, 0, 7);
    x.fillStyle = '#3f7fd0';
    x.strokeStyle = '#fff';
    x.lineWidth = 3;
    x.fill();
    x.stroke();
  }
  World.tambahPeta?.(x, Q);
  const [a, b] = Q(D.p.x, D.p.z);
  x.save();
  x.translate(a, b);
  x.rotate(D.yaw);
  x.beginPath();
  x.moveTo(0, -15);
  x.lineTo(10, 11);
  x.lineTo(0, 5);
  x.lineTo(-10, 11);
  x.closePath();
  x.fillStyle = '#fff';
  x.strokeStyle = '#191a18';
  x.lineWidth = 3;
  x.stroke();
  x.fill();
  x.restore();
}
// ---------- kontrol ----------
// gerbang tanpa kaki dan tali: rangka yang sama, tiangnya berhenti di ujung kain
function gerbangMelayang() {
  const g = new Geo(),
    W = 2.1,
    L = 0.75,
    w = C('#ffffff', 0.05),
    p = C('#3f4342', 0.3);
  for (const s of [-1, 1]) {
    g.box(s * (W + L / 2), 0, 0, L, 3.6, 0.07, w);
    g.beam([s * (W + L), -1.9, 0], [s * (W + L), 2.7, 0], 0.1, p, 0.07, 6);
  }
  g.box(0, 2.2, 0, W * 2 + L * 2, 0.8, 0.07, w);
  for (const y of [2.7, -1.9]) g.beam([-W - L, y, 0], [W + L, y, 0], 0.07, p, 0.07, 6);
  return g;
}
function act(a) {
  if (a === 'menu') {
    D.menu = !D.menu;
    first = true;
  }
  if (a === 'fly') {
    D.menu = false;
    first = true;
    World.ulangi ? World.ulangi() : reset();
    $('c').focus();
  }
  if (a === 'cam' && !World.gantiPandangan?.()) {
    if (D.fpv && World.pemain) {
      D.fpv = false;
      D.pemain = true;
    } else if (D.pemain) D.pemain = false;
    else D.fpv = !D.fpv;
    first = true;
    World.gantiKamera?.();
  }
  if (a === 'layar') World.dekatkanLayar?.();
  if (a === 'touch') kontrolLayar($('sl').hidden ? 'tampil' : 'sembunyi');
}
World.pandangBaru = () => {
  first = true;
};
// Joystick layar: peramban tidak bisa memberi tahu ada papan tik atau tidak, jadi perangkat sentuh dianggap tanpa papan tik sampai ada tombol yang ditekan. Menyentuh layar memunculkannya lagi
function tanpaPapan() {
  return matchMedia('(hover:none) and (pointer:coarse)').matches || matchMedia('(pointer:coarse)').matches;
}
// Pilihan "Kontrol di layar" (menu, diingat): otomatis = joystick dan tombol aksi hilang selama gamepad atau remote tersambung, tampil = selalu ada, sembunyi = tidak pernah ada
let pilihanLayar = 'otomatis',
  inginSentuh = false,
  gpAda = false;
try {
  pilihanLayar = localStorage.getItem('drone-kontrol-layar') || pilihanLayar;
} catch {}
const adaPengendali = () => gpAda || !!World.remoteAda?.(),
  bacaGp = () => {
    gpAda = [...(navigator.getGamepads?.() || [])].some(
      g => g && g.connected !== false && g.axes.length >= 4,
    );
  };
function kontrolLayar(v) {
  if (v) {
    pilihanLayar = v;
    try {
      localStorage.setItem('drone-kontrol-layar', v);
    } catch {}
  }
  const p = pilihanLayar === 'otomatis' && adaPengendali();
  document.body.classList.toggle('tanpa-aksi', p || pilihanLayar === 'sembunyi');
  sentuh(inginSentuh);
  return pilihanLayar;
}
World.kontrolLayar = kontrolLayar;
World.adaPengendali = adaPengendali;
function sentuh(on) {
  inginSentuh = on;
  on = pilihanLayar === 'tampil' || (pilihanLayar === 'otomatis' && on && !adaPengendali());
  if ($('sl').hidden === !on) return;
  $('sl').hidden = $('sr').hidden = !on;
  document.body.classList.toggle('touch', on);
  if (!on) stick.l = stick.r = [0, 0];
}
addEventListener('keydown', e => {
  if (e.isTrusted !== false && /^(Key|Digit|Arrow|Space|Shift)/.test(e.code)) sentuh(false);
});
addEventListener(
  'pointerdown',
  e => {
    if (e.pointerType === 'touch') sentuh(true);
  },
  true,
);
addEventListener('gamepadconnected', () => {
  const a = gpAda;
  bacaGp();
  kontrolLayar();
  if (gpAda && !a) World.kabarPengendali?.('Controller tersambung');
});
addEventListener('gamepaddisconnected', () => {
  bacaGp();
  if (!adaPengendali() && tanpaPapan()) inginSentuh = true;
  kontrolLayar();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.o) setOpt(+b.dataset.o);
  if (b.dataset.a) act(b.dataset.a);
  if (b.classList.contains('map'))
    document.querySelectorAll('.map').forEach(m => m.setAttribute('aria-pressed', m === b));
  b.blur();
});
addEventListener('keydown', e => {
  if (/^Arrow|Space/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = 1;
  if (e.code === 'KeyC') act('cam');
  if (e.code === 'KeyR' && !D.menu) {
    if (World.cobaLagi?.()) return;
    if (World.ulangi) World.ulangi();
    else {
      D.auto = true;
      reset();
    }
  }
});
addEventListener('keyup', e => {
  keys[e.code] = 0;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = 0;
});
for (const [id, k] of [
  ['sl', 'l'],
  ['sr', 'r'],
]) {
  const e = $(id),
    i = e.firstElementChild,
    mv = ev => {
      const r = e.getBoundingClientRect();
      let x = (ev.clientX - r.left - r.width / 2) / (r.width / 2),
        y = (ev.clientY - r.top - r.height / 2) / (r.height / 2);
      const l = Math.max(1, Math.hypot(x, y));
      stick[k] = [x / l, y / l];
      i.style.transform = `translate(${(x / l) * 38}px,${(y / l) * 38}px)`;
    },
    end = () => {
      stick[k] = [0, 0];
      i.style.transform = '';
    };
  e.onpointerdown = ev => {
    e.setPointerCapture(ev.pointerId);
    mv(ev);
  };
  e.onpointermove = ev => {
    if (e.hasPointerCapture(ev.pointerId)) mv(ev);
  };
  e.onpointerup = e.onpointercancel = end;
}
boot().catch(e => {
  console.error(e);
  $('load').hidden = false;
  $('load').textContent = 'Gagal memuat: ' + e.message;
});
