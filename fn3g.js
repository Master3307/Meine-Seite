'use strict';
/* Fortnite 3D: die Bildmaschine. WebGL2 mit eigenen Shadern, ohne fremde Bibliothek.
   Licht: Sonne mit weicher Schattenkarte, Himmels- und Bodenlicht, bis zu 16 Punktlichter (Lava, Feuer, Mündungsfeuer,
   Blitze, Truhen),
   Leuchten, Nebel mit Sonnenschein, Wolken und Wolkenschatten. Danach HDR mit Bloom und Filmkurve (ACES).
   Gemessen werden Bilder je Sekunde, Bildzeit und, wo der Browser es erlaubt, die Zeit auf der Grafikkarte.
   Koordinaten: x nach Osten, y nach oben, z nach Süden (z ist das y der Karte). */
const F3G = (() => {
  let gl = null, cv = null, E = {}, q = null, BW = 1, BH = 1, weg = false, leerVAO = null, GEN = 0;
  const SP = {}, SAETZE = new Map(), FEST = new Set();
  let ZT = {}, BLM = [], SK = null, SK0 = null, BT = null, KT = null, WM = null, ZY = null, FXB = null, FXcap = 0;
  const ST = { dc: 0, dr: 0, gpu: 0, qs: [] };

  /* ---------- Gütestufen ---------- */
  const STUFEN = [
    {
      n: 'Niedrig', dpr: 1, skala: 0.8, schatten: 0, pcf: 1, ms: 0, bloom: 0, licht: 4, boden: 2048, hdr: 0, wolken: 0,
    },
    {
      n: 'Mittel', dpr: 1.25, skala: 1, schatten: 2048, pcf: 1, ms: 2, bloom: 4, licht: 8, boden: 2048, hdr: 1,
      wolken: 1,
    },
    { n: 'Hoch', dpr: 2, skala: 1, schatten: 2048, pcf: 2, ms: 4, bloom: 5, licht: 16, boden: 4096, hdr: 1, wolken: 1 },
  ];

  /* ---------- Matrizen (Spalten zuerst) ---------- */
  const m4 = () => new Float32Array(16);
  function mal(a, b, o = m4()) {
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        let s = 0;
        for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
        o[i * 4 + j] = s;
      }
    return o;
  }
  function persp(f, asp, n, fa) {
    const t = 1 / Math.tan(f / 2), o = m4();
    o[0] = t / asp;
    o[5] = t;
    o[10] = (fa + n) / (n - fa);
    o[11] = -1;
    o[14] = (2 * fa * n) / (n - fa);
    return o;
  }
  function blick(e, z, u = [0, 1, 0]) {
    let fx = z[0] - e[0], fy = z[1] - e[1], fz = z[2] - e[2], l = Math.hypot(fx, fy, fz) || 1;
    fx /= l;
    fy /= l;
    fz /= l;
    let sx = fy * u[2] - fz * u[1], sy = fz * u[0] - fx * u[2], sz = fx * u[1] - fy * u[0];
    l = Math.hypot(sx, sy, sz) || 1;
    sx /= l;
    sy /= l;
    sz /= l;
    const ux = sy * fz - sz * fy, uy = sz * fx - sx * fz, uz = sx * fy - sy * fx, o = m4();
    o[0] = sx;
    o[4] = sy;
    o[8] = sz;
    o[1] = ux;
    o[5] = uy;
    o[9] = uz;
    o[2] = -fx;
    o[6] = -fy;
    o[10] = -fz;
    o[12] = -(sx * e[0] + sy * e[1] + sz * e[2]);
    o[13] = -(ux * e[0] + uy * e[1] + uz * e[2]);
    o[14] = fx * e[0] + fy * e[1] + fz * e[2];
    o[15] = 1;
    return o;
  }
  function ortho(l, r, b, t, n, f) {
    const o = m4();
    o[0] = 2 / (r - l);
    o[5] = 2 / (t - b);
    o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l);
    o[13] = -(t + b) / (t - b);
    o[14] = -(f + n) / (f - n);
    o[15] = 1;
    return o;
  }
  function inv(m) {
    const a = m,
      o = m4(),
      b00 = a[0] * a[5] - a[1] * a[4],
      b01 = a[0] * a[6] - a[2] * a[4],
      b02 = a[0] * a[7] - a[3] * a[4],
      b03 = a[1] * a[6] - a[2] * a[5],
      b04 = a[1] * a[7] - a[3] * a[5],
      b05 = a[2] * a[7] - a[3] * a[6],
      b06 = a[8] * a[13] - a[9] * a[12],
      b07 = a[8] * a[14] - a[10] * a[12],
      b08 = a[8] * a[15] - a[11] * a[12],
      b09 = a[9] * a[14] - a[10] * a[13],
      b10 = a[9] * a[15] - a[11] * a[13],
      b11 = a[10] * a[15] - a[11] * a[14];
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
    if (!d) return o;
    d = 1 / d;
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d;
    o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d;
    o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d;
    o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d;
    o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d;
    o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d;
    o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d;
    o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d;
    o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d;
    o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d;
    o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d;
    o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d;
    o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  }
  const BIAS = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);

  /* ---------- Shader ---------- */
  const KOPF = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DShadow;\n';
  const HILF = `
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1,1)),f.x),f.y);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
`;
  /* Licht, Schatten, Himmel, Nebel: gemeinsam für alle Flächen */
  const LICHT = `
uniform vec3 uCam,uSonne,uSonC,uHim,uGrd,uZen,uHor;
uniform vec4 uNebel,uNebel2,uSI,uWolke,uSturm,uTon;
uniform mat4 uSM;
uniform sampler2DShadow uSchatten;
uniform vec4 uLP[16],uLC[16];
uniform int uLN;
uniform float uT,uBel;
float schatten(vec3 P,vec3 N){
  if(uSI.y<.5)return 1.;
  vec4 s=uSM*vec4(P+N*uSI.w,1.);
  if(s.x<0.||s.x>1.||s.y<0.||s.y>1.||s.z>1.)return 1.;
  float o=uSI.x,v=0.;
  if(uSI.z>1.5){for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)v+=texture(uSchatten,vec3(s.xy+vec2(float(i),float(j))*o*1.25,s.z));v/=9.;}
  else v=(texture(uSchatten,s.xyz)+texture(uSchatten,vec3(s.xy+vec2(-o,-o),s.z))+texture(uSchatten,vec3(s.xy+vec2(o,-o),s.z))+texture(uSchatten,vec3(s.xy+vec2(-o,o),s.z))+texture(uSchatten,vec3(s.xy+vec2(o,o),s.z)))*.2;
  vec2 r=abs(s.xy-.5)*2.;return mix(v,1.,smoothstep(.8,1.,max(r.x,r.y)));
}
float wolken(vec3 P){if(uWolke.z<=0.)return 1.;vec2 p=(P.xz+uWolke.xy)*uWolke.w;float n=rausch(p)*.65+rausch(p*2.3+7.)*.35;return 1.-uWolke.z*smoothstep(.42,.72,n);}
vec3 licht(vec3 P,vec3 N,vec3 a,float gz){
  vec3 V=normalize(uCam-P);float nl=dot(N,uSonne),sh=schatten(P,N)*wolken(P);
  vec3 c=a*(mix(uGrd,uHim,N.y*.5+.5)+uSonC*clamp((nl+.2)/1.2,0.,1.)*sh);
  vec3 H=normalize(uSonne+V);c+=uSonC*pow(max(dot(N,H),0.),mix(20.,220.,gz))*mix(.035,1.2,gz)*step(0.,nl)*sh;
  for(int i=0;i<16;i++){if(i>=uLN)break;vec3 d=uLP[i].xyz-P;float q=dot(d,d),r=uLP[i].w;if(q>r*r)continue;float k=1.-q/(r*r);k*=k;vec3 L=d*inversesqrt(q+1.);
    c+=uLC[i].rgb*k*(a*max(dot(N,L)*.75+.25,0.)+pow(max(dot(N,normalize(L+V)),0.),40.)*.25);}
  return c+uHim*pow(1.-max(dot(N,V),0.),4.)*.1;
}
vec3 himmel(vec3 d){float y=d.y;vec3 c=mix(uHor,uZen,pow(clamp(y,0.,1.),.5));if(y<0.)c=mix(uHor,uHor*.55+uGrd*.4,clamp(-y*4.,0.,1.));
  float s=max(dot(d,uSonne),0.);return c+uSonC*(pow(s,900.)*60.+pow(s,40.)*.22+pow(s,5.)*.06);}
vec3 sturm(vec3 c,vec3 P){if(uSturm.w<=0.)return c;float r=length(P.xz-uSturm.xy),o=smoothstep(uSturm.z-10.,uSturm.z+60.,r);return mix(c,c*vec3(.6,.42,1.)+vec3(.05,0.,.14),o*.65);}
vec3 nebel(vec3 c,vec3 P){vec3 d=P-uCam;float l=max(length(d),1e-3),k=uNebel2.x,dy=d.y*k,hf=abs(dy)>1e-3?(1.-exp(-dy))/dy:1.;
  float f=uNebel.a*exp(-max(uCam.y,0.)*k)*hf*max(l-uNebel2.y,0.);f=min(1.-exp(-f),uNebel2.w);
  float s=pow(max(dot(d/l,uSonne),0.),8.);return mix(c,uNebel.rgb+uSonC*s*uNebel2.z,f);}
vec3 ausgabe(vec3 c){
#ifdef DIREKT
  c=aces(c*uBel);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uTon.x);return pow(c,vec3(1./2.2));
#else
  return c;
#endif
}
`;
  /* Dinge: feste Teile der Insel, Modelle mit vielen Kopien, Figuren mit Gliedern */
  const WELT_V = `
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec2 aE;
layout(location=4) in vec4 iA;layout(location=5) in vec4 iB;
#ifdef FIGUR
layout(location=6) in vec4 iC;layout(location=7) in vec4 iD;layout(location=8) in vec4 iE;layout(location=9) in vec4 iF;
#endif
uniform mat4 uVP;uniform int uArt;uniform float uT;uniform vec2 uWind;
out vec3 vW;
#ifndef SCHATTEN
out vec3 vN;out vec3 vC;out vec2 vE;
#endif
mat2 dreh(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=aP,n=aN,c=aC;float ex=aE.y;
#ifdef FIGUR
  float teil=floor(ex/8.+.01),fach=ex-teil*8.;int F=int(iD.a+.5);
  if((teil==8.&&(F&1)==0)||(teil==9.&&(F&2)==0)||(teil==10.&&(F&4)==0)||(teil==7.&&(F&272)!=16)){gl_Position=vec4(0.,0.,2.,1.);vW=vec3(0.);
#ifndef SCHATTEN
    vN=vec3(0.,1.,0.);vC=vec3(0.);vE=vec2(0.);
#endif
    return;}
  float sw=sin(iF.a),pt=iE.a;bool waf=(F&16)!=0,luft=(F&32)!=0,hops=(F&64)!=0,frei=(F&128)!=0,unten=(F&8)!=0,zieht=(F&256)!=0;
  /* Haltung: re Sprint, du geduckt, ru rutscht (0 bis 1). tief: so weit sinken die Beine ein, L: so weit neigt sich der Oberkörper nach hinten */
  float ho=iB.w,re=max(-ho,0.),du=clamp(ho,0.,1.),ru=clamp(ho-1.,0.,1.),tief=10.*du+8.*ru,L=-.2*re-.32*du+.8*ru;
  if(teil==2.||teil==3.){float a=(teil==2.?sw:-sw)*(.75+.3*re),k=mix(1.-10.*du/26.,1.,ru);if(zieht)a=teil==2.?.7:.1;if(hops)a=teil==2.?.6:-.25;if(frei)a=teil==2.?-.35:-.5;if(luft&&!frei)a=teil==2.?.25:-.1;a=mix(a,teil==2.?1.4:1.15,ru);
    p.y*=k;p.xy=dreh(a)*(p.xy-vec2(1.,26.*k))+vec2(1.,26.-tief);n.xy=dreh(a)*n.xy;}
  else if(teil==4.||teil==5.||teil==7.){vec2 o=teil==7.?vec2(2.,37.):vec2(1.,41.);float a;
    if(frei)a=teil==7.?0.:2.3;else if(luft||zieht)a=teil==7.?0.:2.95;else if(waf)a=(teil==7.?0.:1.57)+pt-L;else a=(teil==4.?-sw:sw)*(.6+.4*re);
    p.xy=dreh(a)*(p.xy-o)+o;n.xy=dreh(a)*n.xy;}
  else if(teil==1.){float a=clamp(pt*.5,-.5,.5);p.xy=dreh(a)*(p.xy-vec2(0.,47.))+vec2(0.,47.);n.xy=dreh(a)*n.xy;}
  if(teil!=2.&&teil!=3.){p.xy=dreh(L)*(p.xy-vec2(0.,26.))+vec2(0.,26.-tief);n.xy=dreh(L)*n.xy;}
  if(unten){p.xy=dreh(-1.35)*(p.xy-vec2(0.,4.))+vec2(0.,7.);n.xy=dreh(-1.35)*n.xy;}
  if(frei){p.xy=dreh(-1.3)*(p.xy-vec2(0.,32.))+vec2(0.,32.);n.xy=dreh(-1.3)*n.xy;}
  c=fach<.5?c:fach<1.5?iC.rgb:fach<2.5?iD.rgb:fach<3.5?iE.rgb:iF.rgb;
  c=mix(c,vec3(2.4,2.2,2.),iC.a);
#else
  if(uArt==2&&ex>.5){float a=iB.w*1.9;p.xy=dreh(a)*(p.xy-vec2(-17.,15.))+vec2(-17.,15.);n.xy=dreh(a)*n.xy;}
  else if(uArt==4){p.yz=dreh(iB.w)*p.yz;n.yz=dreh(iB.w)*n.yz;}
#endif
  p*=iB.xyz;n=normalize(n/iB.xyz);
  mat2 r=dreh(iA.w);p.xz=r*p.xz;n.xz=r*n.xz;
  vec3 w=iA.xyz+p;
#ifndef FIGUR
  if(uArt==1){float h=max(aP.y,0.)*iB.y,s=sin(uT*1.7+iA.x*.013+iA.z*.017)*.5+sin(uT*2.9+iA.x*.007)*.25;w.xz+=uWind*s*ex*h*.035+vec2(sin(uT*61.),cos(uT*53.))*iB.w*ex*40.;}
#endif
  vW=w;
#ifndef SCHATTEN
  vN=n;vC=c;vE=vec2(aE.x,ex);
#endif
  gl_Position=uVP*vec4(w,1.);
}`;
  const WELT_F = `
in vec3 vW;in vec3 vN;in vec3 vC;in vec2 vE;
uniform sampler2D uBoden;uniform vec4 uBodenM;uniform float uEm;uniform int uArt;
out vec4 o;
void main(){
  vec3 N=normalize(gl_FrontFacing?vN:-vN),a=vC;float gz=0.;
  if(vE.y<-.5){vec4 t=texture(uBoden,vW.xz*uBodenM.zw+uBodenM.xy);if(vE.y>-1.5&&t.a<.3)discard;a*=t.rgb;if(vE.y>-1.5&&t.a<.85)gz=.85;
    float d=length(vW-uCam);a*=.92+.16*rausch(vW.xz*.019)+(.1*rausch(vW.xz*.31)-.05)*clamp(1.-d/320.,0.,1.);}
  else if(uArt==0&&vE.y>1.5&&vE.y<2.5){a*=.76+.42*(rausch(vec2(vW.y*.085,(vW.x+vW.z)*.012))*.6+rausch(vW.xz*.045+vW.y*.04)*.4);}
  vec3 c=licht(vW,N,a,gz)+a*vE.x*uEm;
  o=vec4(ausgabe(nebel(sturm(c,vW),vW)),1.);
}`;
  const LEER_F = `void main(){}`;
  /* Wasser: Wellen aus Sinuszügen und Rauschen, Spiegelung des Himmels nach Fresnel, Sonnenglanz, Farbe nach Tiefe,
     Schaum an der Küste */
  const WASSER_V = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aF;uniform mat4 uVP;out vec3 vW;out vec3 vF;void main(){vW=aP;vF=aF;gl_Position=uVP*vec4(aP,1.);}`;
  const WASSER_F = `
in vec3 vW;in vec3 vF;uniform sampler2D uKueste;out vec4 o;
float kueste(float d){return d<=0.?0.:-min(d*.12+max(d-120.,0.)*.4+max(d-400.,0.)*.6,600.);}
vec3 wellen(vec2 p,vec2 fl,float k){float t=uT;vec2 q=p-fl*t,g=vec2(0.);
  vec2 A=vec2(.8,.6),B=vec2(-.5,.866),C=vec2(.15,-.989),D=vec2(-.95,-.31);
  g+=A*cos(dot(A,q)*.045+t*1.1)*.9+B*cos(dot(B,q)*.07+t*1.5)*.6+C*cos(dot(C,q)*.11+t*1.9)*.4+D*cos(dot(D,q)*.17+t*2.6)*.25;
  vec2 r=q*.05+vec2(t*.07,t*.05);float n0=rausch(r);g+=vec2(rausch(r+vec2(.05,0.))-n0,rausch(r+vec2(0.,.05))-n0)*14.;
  return normalize(vec3(-g.x*k,1.,-g.y*k));}
void main(){
  float meer=vF.z,tief=14.;
  if(meer>.5){float r=length(vW.xz),a=atan(vW.z,vW.x),cr=texture(uKueste,vec2(a/6.2831853+.5,.5)).r;tief=max(vW.y-kueste(r-cr),0.);}
  vec3 N=wellen(vW.xz,vF.xy,meer>.5?.11:.065),V=normalize(uCam-vW);
  float f=.02+.98*pow(1.-max(dot(N,V),0.),5.),sh=schatten(vW,vec3(0.,1.,0.))*wolken(vW);
  vec3 fl=meer>.5?vec3(.05,.42,.48):vec3(.05,.3,.36),tc=vec3(.01,.07,.2);
  float u=1.-exp(-tief*.035);
  vec3 kor=mix(fl,tc,u)*(mix(uGrd,uHim,.8)+uSonC*max(uSonne.y,0.)*sh*.8);
  vec3 R=reflect(-V,N);R.y=abs(R.y);
  vec3 c=mix(kor,himmel(R),f)+uSonC*pow(max(dot(R,uSonne),0.),500.)*6.*sh;
  for(int i=0;i<16;i++){if(i>=uLN)break;vec3 d=uLP[i].xyz-vW;float q=dot(d,d),rr=uLP[i].w;if(q>rr*rr)continue;float k=1.-q/(rr*rr);c+=uLC[i].rgb*k*k*(.12+pow(max(dot(R,normalize(d)),0.),60.)*2.);}
  float al=max(mix(.5,.94,u),f);
  if(meer>.5){float s=smoothstep(3.5,0.,tief)*(.55+.45*rausch(vW.xz*.08+uT*.4));c=mix(c,uHim+uSonC*.6,s);al=max(al,s);}
  c=nebel(sturm(c,vW),vW);
  o=vec4(ausgabe(c)*al,al);
}`;
  /* Himmel: Verlauf, Sonne mit Hof, ziehende Wolken. Wird nur dort gezeichnet, wo noch nichts steht. */
  const HIMMEL_V = `out vec2 vP;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vP=p;gl_Position=vec4(p,1.,1.);}`;
  const HIMMEL_F = `in vec2 vP;uniform mat4 uIVP;out vec4 o;
void main(){vec4 a=uIVP*vec4(vP,-1.,1.),b=uIVP*vec4(vP,1.,1.);vec3 d=normalize(b.xyz/b.w-a.xyz/a.w),c=himmel(d);
  if(uWolke.z>0.&&d.y>.01){vec2 p=(uCam.xz+d.xz*(2600.-uCam.y)/d.y+uWolke.xy)*.00035;float n=rausch(p)*.5+rausch(p*2.1+3.)*.3+rausch(p*4.3+9.)*.2;
    float w=smoothstep(.46,.76,n)*smoothstep(.01,.2,d.y);c=mix(c,uHim*1.25+uSonC*(.5+.5*max(dot(d,uSonne),0.)),w*.85);}
  o=vec4(ausgabe(c),1.);}`;
  /* Sturmwand: Zylinder, lila, mit wanderndem Rauschen, unten hell */
  const STURM_V = `layout(location=0) in vec3 aP;uniform mat4 uVP;uniform vec4 uKreis;out vec3 vW;out vec2 vU;void main(){vec3 p=vec3(aP.x*uKreis.z+uKreis.x,aP.y*uKreis.w-120.,aP.z*uKreis.z+uKreis.y);vW=p;vU=vec2(atan(aP.z,aP.x),aP.y);gl_Position=uVP*vec4(p,1.);}`;
  const STURM_F = `in vec3 vW;in vec2 vU;uniform vec3 uFarbe;uniform float uDicht;out vec4 o;
void main(){float t=uT,n=rausch(vec2(vU.x*40.+t*.6,vU.y*6.-t*.8))*.6+rausch(vec2(vU.x*90.-t,vU.y*14.+t*.5))*.4;
  float d=length(vW-uCam),a=uDicht*(.42+.45*n)*smoothstep(20.,300.,d)*(1.-smoothstep(.7,1.,vU.y));
  vec3 c=uFarbe*(1.+1.6*n)+uFarbe*3.*exp(-max(vW.y,0.)*.015);o=vec4(ausgabe(c)*a,a);}`;
  /* Funken, Spuren, Ringe, Warnkreise: Vierecke mit Form im Shader */
  const FX_V = `layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aU;uniform mat4 uVP;out vec4 vC;out vec4 vU;void main(){vC=aC;vU=aU;gl_Position=uVP*vec4(aP,1.);}`;
  const FX_F = `in vec4 vC;in vec4 vU;out vec4 o;
void main(){vec2 p=vU.xy*2.-1.;float s=vU.z,a,r=length(p);
  if(s<.5)a=exp(-dot(p,p)*3.5);
  else if(s<1.5)a=smoothstep(1.,.86,r)*smoothstep(.55,.84,r);
  else if(s<2.5)a=(r<vU.w?.5:.2)*step(r,1.)+smoothstep(.92,1.,r)*step(r,1.03)*.9;
  else if(s<3.5)a=exp(-p.y*p.y*5.)*smoothstep(-1.,.5,p.x);
  else if(s<4.5)a=1.;
  else a=exp(-p.x*p.x*4.)*smoothstep(1.,-.2,p.y)*(.6+.4*sin(uT*5.+vU.w));
  if(a<.004)discard;o=vec4(ausgabe(vC.rgb)*a,a*vC.a);}`;
  /* Nachbearbeitung */
  const VOLL_V = `out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const RUNTER_F = `in vec2 vU;uniform sampler2D uQ;uniform vec2 uPx;uniform float uSchw;out vec4 o;
void main(){vec2 p=uPx;vec3 a=texture(uQ,vU+p*vec2(-2,2)).rgb,b=texture(uQ,vU+p*vec2(0,2)).rgb,c=texture(uQ,vU+p*vec2(2,2)).rgb,d=texture(uQ,vU+p*vec2(-2,0)).rgb,e=texture(uQ,vU).rgb,f=texture(uQ,vU+p*vec2(2,0)).rgb,
  g=texture(uQ,vU+p*vec2(-2,-2)).rgb,h=texture(uQ,vU+p*vec2(0,-2)).rgb,i=texture(uQ,vU+p*vec2(2,-2)).rgb,j=texture(uQ,vU+p*vec2(-1,1)).rgb,k=texture(uQ,vU+p*vec2(1,1)).rgb,l=texture(uQ,vU+p*vec2(-1,-1)).rgb,m=texture(uQ,vU+p*vec2(1,-1)).rgb;
  vec3 s=e*.125+(a+c+g+i)*.03125+(b+d+f+h)*.0625+(j+k+l+m)*.125;
  if(uSchw>0.){float br=max(s.r,max(s.g,s.b));s*=max(br-uSchw,0.)/max(br,1e-4);s=min(s,vec3(40.));}
  o=vec4(s,1.);}`;
  const HOCH_F = `in vec2 vU;uniform sampler2D uQ;uniform vec2 uPx;out vec4 o;
void main(){vec2 p=uPx;vec3 s=texture(uQ,vU+vec2(-p.x,p.y)).rgb+texture(uQ,vU+vec2(0.,p.y)).rgb*2.+texture(uQ,vU+p).rgb+texture(uQ,vU+vec2(-p.x,0.)).rgb*2.+texture(uQ,vU).rgb*4.
  +texture(uQ,vU+vec2(p.x,0.)).rgb*2.+texture(uQ,vU-p).rgb+texture(uQ,vU+vec2(0.,-p.y)).rgb*2.+texture(uQ,vU+vec2(p.x,-p.y)).rgb;o=vec4(s/16.,1.);}`;
  const BILD_F = `in vec2 vU;uniform sampler2D uBild,uBloom;uniform float uBel,uBlS;uniform vec4 uTon;out vec4 o;
void main(){vec3 c=texture(uBild,vU).rgb+texture(uBloom,vU).rgb*uBlS;c=aces(c*uBel);
  float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uTon.x);vec2 d=vU-.5;c*=1.-uTon.y*dot(d,d)*1.5;
  c=pow(c,vec3(1./2.2))+(h12(gl_FragCoord.xy)-.5)/255.;o=vec4(c,1.);}`;

  function prog(vs, fs, defs = '') {
    const p = gl.createProgram(),
      D = defs
        .split(' ')
        .filter(Boolean)
        .map(d => `#define ${d}\n`)
        .join(''),
      shs = [];
    for (const [t, s] of [
      [gl.VERTEX_SHADER, KOPF + D + HILF + vs],
      [
        gl.FRAGMENT_SHADER,
        KOPF +
          D +
          HILF +
          (fs.includes('licht(') || fs.includes('ausgabe(') || fs.includes('himmel(') || fs.includes('schatten(')
            ? LICHT
            : '') +
          fs,
      ],
    ]) {
      const sh = gl.createShader(t);
      gl.shaderSource(sh, s);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error('Shader: ' + gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
      shs.push(sh);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error('Programm: ' + gl.getProgramInfoLog(p));
    for (const sh of shs) {
      gl.detachShader(p, sh);
      gl.deleteShader(sh);
    }
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p, i), k = a.name.replace(/\[0\]$/, '');
      u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size };
    }
    return { p, u };
  }
  function setze(P, k, v) {
    const q = P.u[k];
    if (!q) return;
    const l = q.l;
    switch (q.t) {
      case gl.FLOAT:
        q.n > 1 ? gl.uniform1fv(l, v) : gl.uniform1f(l, v);
        break;
      case gl.FLOAT_VEC2:
        gl.uniform2fv(l, v);
        break;
      case gl.FLOAT_VEC3:
        gl.uniform3fv(l, v);
        break;
      case gl.FLOAT_VEC4:
        gl.uniform4fv(l, v);
        break;
      case gl.FLOAT_MAT4:
        gl.uniformMatrix4fv(l, false, v);
        break;
      default:
        gl.uniform1i(l, v);
    }
  }

  /* ---------- Puffer und Meshes ---------- */
  function puffer(d, art) {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, d, art || gl.STATIC_DRAW);
    return b;
  }
  function attr(i, n, st, of, div = 0) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, of);
    gl.vertexAttribDivisor(i, div);
  }
  const modellAttr = () => {
    attr(0, 3, 44, 0);
    attr(1, 3, 44, 12);
    attr(2, 3, 44, 24);
    attr(3, 2, 44, 36);
  };
  /* Festes Mesh: einmal hochladen, ohne Kopien zeichnen */
  function fest(m) {
    if (!gl || !m || !m.n) return null;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vb = puffer(m.d);
    modellAttr();
    gl.bindVertexArray(null);
    const r = { vao, vb, n: m.n };
    FEST.add(r);
    return r;
  }
  function loesche(r) {
    if (!r || !gl) return;
    gl.deleteVertexArray(r.vao);
    gl.deleteBuffer(r.vb);
    FEST.delete(r);
  }
  /* Satz: ein Modell, viele Kopien. Jede Kopie: Ort und Drehung, Größe und ein Wert für Bewegung (Figuren: dazu Farben
     und Haltung) */
  function satz(key, m, fig) {
    let s = SAETZE.get(key);
    if (s) return s;
    if (!m.vb || m.gen !== GEN) {
      m.vb = puffer(m.d);
      m.gen = GEN;
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vb);
    modellAttr();
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ib);
    const st = fig ? 96 : 32;
    for (let i = 0; i < (fig ? 6 : 2); i++) attr(4 + i, 4, st, i * 16, 1);
    gl.bindVertexArray(null);
    s = { vao, ib, n: m.n, cap: 0, fig, st };
    SAETZE.set(key, s);
    return s;
  }
  function kopien(s, d, n) {
    gl.bindBuffer(gl.ARRAY_BUFFER, s.ib);
    const b = n * s.st;
    if (b > s.cap) {
      s.cap = Math.max((b * 1.5) | 0, s.st * 16);
      gl.bufferData(gl.ARRAY_BUFFER, s.cap, gl.DYNAMIC_DRAW);
    }
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, (n * s.st) / 4);
  }

  /* ---------- Texturen und Ziele ---------- */
  function tex(w, h, fi, f, t, filt = gl.LINEAR, d = null) {
    const x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, fi, w, h, 0, f, t, d);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return x;
  }
  function fbo(farbe, tiefe, rb) {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    if (farbe) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, farbe, 0);
    if (rb) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb);
    if (tiefe) gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, tiefe);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok ? f : null;
  }
  function rbuf(fmt, ms, w, h) {
    const r = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, r);
    if (ms) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, fmt, w, h);
    else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h);
    return r;
  }
  function zieleWeg() {
    for (const k in ZT) {
      const v = ZT[k];
      if (!v) continue;
      if (v instanceof WebGLTexture) gl.deleteTexture(v);
      else if (v instanceof WebGLFramebuffer) gl.deleteFramebuffer(v);
      else if (v instanceof WebGLRenderbuffer) gl.deleteRenderbuffer(v);
    }
    ZT = {};
    for (const b of BLM) {
      gl.deleteTexture(b.t);
      gl.deleteFramebuffer(b.f);
    }
    BLM = [];
  }
  /* HDR-Bild (mit Kantenglättung), dazu die Stufen für den Bloom */
  function ziele() {
    zieleWeg();
    q.hdrOk = false;
    if (!q.hdr || !E.cbf) return;
    let ms = Math.min(q.ms, gl.getParameter(gl.MAX_SAMPLES) || 0);
    try {
      const s = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
      if (s && s.length) ms = Math.min(ms, s[0]);
      else ms = 0;
    } catch (e) {
      ms = 0;
    }
    ZT.bild = tex(BW, BH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
    if (ms > 1) {
      ZT.msf = rbuf(gl.RGBA16F, ms, BW, BH);
      ZT.mst = rbuf(gl.DEPTH24_STENCIL8, ms, BW, BH);
      ZT.ms = fbo(null, ZT.mst, ZT.msf);
      ZT.auf = fbo(ZT.bild, null);
    } else {
      ZT.t = rbuf(gl.DEPTH24_STENCIL8, 0, BW, BH);
      ZT.ms = fbo(ZT.bild, ZT.t);
      ZT.auf = null;
    }
    if (!ZT.ms || (ms > 1 && !ZT.auf)) {
      zieleWeg();
      return;
    }
    let w = BW, h = BH;
    for (let i = 0; i < q.bloom; i++) {
      w = Math.max(2, w >> 1);
      h = Math.max(2, h >> 1);
      const t = tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), f = fbo(t);
      if (!f) {
        gl.deleteTexture(t);
        break;
      }
      BLM.push({ t, f, w, h });
    }
    q.hdrOk = true;
  }
  function schattenKarte() {
    if (SK) {
      gl.deleteTexture(SK.t);
      gl.deleteFramebuffer(SK.f);
      SK = null;
    }
    if (!SK0) {
      SK0 = tex(
        1,
        1,
        gl.DEPTH_COMPONENT24,
        gl.DEPTH_COMPONENT,
        gl.UNSIGNED_INT,
        gl.NEAREST,
        new Uint32Array([4294967295])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    }
    if (!q.schatten) return;
    const n = Math.min(q.schatten, gl.getParameter(gl.MAX_TEXTURE_SIZE)),
      t = tex(n, n, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      gl.deleteTexture(t);
      gl.deleteFramebuffer(f);
      return;
    }
    SK = { t, f, n };
  }

  /* ---------- Start ---------- */
  /* Ist die Grafik gerade verloren, gibt es nichts zu bauen: kommt sie zurück, baut start() alles neu. Ältere Browser
     werfen dabei sonst Fehler */
  function programme() {
    if (gl.isContextLost()) return;
    try {
      shader();
    } catch (e) {
      if (!gl.isContextLost()) throw e;
    }
  }
  function shader() {
    // alte Shader beim Wechsel der Stufe freigeben
    for (const k in SP) {
      if (SP[k]) gl.deleteProgram(SP[k].p);
      delete SP[k];
    }
    const d = q.hdrOk ? '' : 'DIREKT';
    SP.welt = prog(WELT_V, WELT_F, d);
    SP.figur = prog(WELT_V, WELT_F, 'FIGUR ' + d);
    SP.weltS = prog(WELT_V, LEER_F, 'SCHATTEN');
    SP.figurS = prog(WELT_V, LEER_F, 'FIGUR SCHATTEN');
    SP.wasser = prog(WASSER_V, WASSER_F, d);
    SP.himmel = prog(HIMMEL_V, HIMMEL_F, d);
    SP.sturm = prog(STURM_V, STURM_F, d);
    SP.fx = prog(FX_V, FX_F, d);
    if (q.hdrOk) {
      SP.runter = prog(VOLL_V, RUNTER_F);
      SP.hoch = prog(VOLL_V, HOCH_F);
      SP.bild = prog(VOLL_V, BILD_F);
    }
  }
  function grundlage() {
    leerVAO = gl.createVertexArray();
    /* Zylinder für die Sturmwand */
    const z = [];
    for (let i = 0; i < 128; i++) {
      const a = (i / 128) * Math.PI * 2,
        b = ((i + 1) / 128) * Math.PI * 2,
        A = [Math.cos(a), 0, Math.sin(a)],
        B = [Math.cos(b), 0, Math.sin(b)];
      z.push(...A, ...B, B[0], 1, B[2], ...A, B[0], 1, B[2], A[0], 1, A[2]);
    }
    ZY = { vao: gl.createVertexArray(), n: z.length / 3 };
    gl.bindVertexArray(ZY.vao);
    puffer(new Float32Array(z));
    attr(0, 3, 12, 0);
    FXB = { vao: gl.createVertexArray(), b: null };
    gl.bindVertexArray(FXB.vao);
    FXB.b = puffer(new Float32Array(11 * 6 * 64), gl.DYNAMIC_DRAW);
    FXcap = 11 * 6 * 64 * 4;
    attr(0, 3, 44, 0);
    attr(1, 4, 44, 12);
    attr(2, 4, 44, 28);
    gl.bindVertexArray(null);
  }
  /* an(canvas, stufe): WebGL2 starten. Gibt false zurück, wenn es das nicht gibt. Ging der Aufbau einmal schief, bleibt
     es dabei.
     Ist die Grafik nur gerade verloren, läuft die Runde schon an, und das Bild kommt, sobald sie zurück ist */
  let kaputt = false;
  function an(c, stufe) {
    if (kaputt) return false;
    if (gl && cv === c) {
      wahl(stufe);
      return true;
    }
    cv = c;
    try {
      gl = c.getContext('webgl2', {
        antialias: false, alpha: false, depth: true, stencil: true, powerPreference: 'high-performance',
        premultipliedAlpha: true, preserveDrawingBuffer: false,
      });
    } catch (e) {
      gl = null;
    }
    if (!gl) return false;
    if (!c.dataset.f3) {
      c.dataset.f3 = 1;
      c.addEventListener('webglcontextlost', e => {
        e.preventDefault();
        weg = true;
        if (F3G.verloren) F3G.verloren();
      });
      c.addEventListener('webglcontextrestored', () => {
        if (kaputt) return;
        E = {};
        for (const k in SP) delete SP[k];
        SAETZE.clear();
        FEST.clear();
        ZT = {};
        BLM = [];
        SK = null;
        SK0 = null;
        BT = null;
        KT = null;
        WM = null;
        zq = null;
        ST.qs.length = 0;
        ST.gpu = 0;
        // klappt der Neubau nicht, bleibt weg gesetzt und das Spiel hört mit 3D auf
        try {
          start();
        } catch (e) {
          kaputt = true;
          console.warn('3D:', e);
          return;
        }
        weg = false;
        if (F3G.wieder) F3G.wieder();
      });
    }
    try {
      start(stufe);
    } catch (e) {
      if (!gl.isContextLost()) {
        kaputt = true;
        throw e;
      }
    }
    return true;
  }
  function start(stufe) {
    GEN++;
    E.cbf = gl.getExtension('EXT_color_buffer_float');
    E.af = gl.getExtension('EXT_texture_filter_anisotropic');
    E.tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    q = { ...STUFEN[stufe == null ? (q ? q.i : 1) : stufe], i: stufe == null ? (q ? q.i : 1) : stufe };
    grundlage();
    ziele();
    schattenKarte();
    programme();
  }
  /* Gütestufe wechseln: Ziele, Schatten und Shader neu */
  function wahl(stufe) {
    if (stufe == null || !gl || (q && q.i === stufe)) return;
    const alt = q;
    q = { ...STUFEN[stufe], i: stufe };
    ziele();
    if (!alt || alt.schatten !== q.schatten) schattenKarte();
    programme();
  }
  /* Größe des Bildes in Gerätepixeln; skala ist die dynamische Auflösung (Auto) */
  // klappt HDR bei dieser Größe anders als vorher, brauchen die Shader den anderen Weg
  function groesse(w, h, dpr, skala = 1) {
    if (!gl || kaputt) return;
    const s = Math.min(dpr, q.dpr) * q.skala * skala,
      nw = Math.max(2, Math.round(w * s)),
      nh = Math.max(2, Math.round(h * s));
    if (nw === BW && nh === BH && cv.width === nw) return;
    BW = cv.width = nw;
    BH = cv.height = nh;
    const h0 = q.hdrOk;
    ziele();
    if (q.hdrOk !== h0) programme();
  }

  /* ---------- Welt-Texturen ---------- */
  function boden(canvas) {
    if (BT) gl.deleteTexture(BT);
    BT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, BT);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    // sRGB: die Farben der Karte werden beim Lesen linear
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (E.af)
      gl.texParameterf(
        gl.TEXTURE_2D,
        E.af.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(E.af.MAX_TEXTURE_MAX_ANISOTROPY_EXT))
      );
  }
  function kueste(f32) {
    if (KT) gl.deleteTexture(KT);
    KT = tex(f32.length, 1, gl.R16F, gl.RED, gl.FLOAT, gl.LINEAR, f32);
    gl.bindTexture(gl.TEXTURE_2D, KT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  }
  function wasser(f32) {
    if (WM) {
      gl.deleteVertexArray(WM.vao);
      gl.deleteBuffer(WM.b);
    }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const b = puffer(f32);
    attr(0, 3, 24, 0);
    attr(1, 3, 24, 12);
    gl.bindVertexArray(null);
    WM = { vao, b, n: f32.length / 6 };
  }

  /* ---------- Ein Bild ---------- */
  function gemein(P, S) {
    setze(P, 'uVP', S.vp);
    setze(P, 'uCam', S.cam);
    setze(P, 'uSonne', S.sonne);
    setze(P, 'uSonC', S.sonC);
    setze(P, 'uHim', S.him);
    setze(P, 'uGrd', S.grd);
    setze(P, 'uZen', S.zen);
    setze(P, 'uHor', S.hor);
    setze(P, 'uNebel', S.nebel);
    setze(P, 'uNebel2', S.nebel2);
    setze(P, 'uWolke', S.wolke);
    setze(P, 'uSturm', S.sturm);
    setze(P, 'uTon', S.ton);
    setze(P, 'uT', S.t);
    setze(P, 'uBel', S.bel);
    setze(P, 'uSM', S.sm || BIAS);
    setze(P, 'uSI', S.si);
    setze(P, 'uLN', S.ln);
    if (S.ln) {
      setze(P, 'uLP', S.lp);
      setze(P, 'uLC', S.lc);
    }
    setze(P, 'uWind', S.wind);
    setze(P, 'uEm', S.em);
    setze(P, 'uBodenM', S.bm);
    if (P.u.uSchatten) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, SK ? SK.t : SK0);
      setze(P, 'uSchatten', 1);
    }
    if (P.u.uBoden) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, BT);
      setze(P, 'uBoden', 0);
    }
    if (P.u.uKueste) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, KT);
      setze(P, 'uKueste', 2);
    }
  }
  const zeichne = (m, n = m.n) => {
    gl.bindVertexArray(m.vao);
    gl.drawArrays(gl.TRIANGLES, 0, n);
    ST.dc++;
    ST.dr += n / 3;
  };
  function stat() {
    gl.disableVertexAttribArray(4);
    gl.disableVertexAttribArray(5);
    gl.vertexAttrib4f(4, 0, 0, 0, 0);
    gl.vertexAttrib4f(5, 1, 1, 1, 0);
  }
  /* Alles Feste und alle Sätze (ohne Figuren), für Bild und Schatten */
  function dinge(P, S, schatten) {
    setze(P, 'uArt', 0);
    for (const m of S.fest)
      if (m && (!schatten || m.wirft !== false)) {
        gl.bindVertexArray(m.vao);
        stat();
        gl.drawArrays(gl.TRIANGLES, 0, m.n);
        ST.dc++;
        ST.dr += m.n / 3;
      }
    for (const z of S.saetze) {
      if (!z.n || (schatten && z.flach)) continue;
      const s = z.s;
      setze(P, 'uArt', z.art);
      gl.bindVertexArray(s.vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, s.n, z.n);
      ST.dc++;
      ST.dr += (s.n / 3) * z.n;
    }
  }
  function figuren(P, S) {
    const f = S.fig;
    if (!f || !f.n) return;
    gl.bindVertexArray(f.s.vao);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, f.s.n, f.n);
    ST.dc++;
    ST.dr += (f.s.n / 3) * f.n;
  }
  /* Schattenkarte um die Mitte (vor der Kamera), auf Texel eingerastet, damit die Kanten beim Laufen nicht flimmern */
  function schattenPass(S) {
    if (!SK || !S.schatten) return null;
    const L = S.sonne, c = S.schatten.mitte, R = S.schatten.r, D = 4000;
    let V = blick(
      [c[0] + L[0] * D, c[1] + L[1] * D, c[2] + L[2] * D],
      c,
      Math.abs(L[1]) > 0.99 ? [1, 0, 0] : [0, 1, 0]
    );
    const tx = (2 * R) / SK.n,
      x = V[0] * c[0] + V[4] * c[1] + V[8] * c[2] + V[12],
      y = V[1] * c[0] + V[5] * c[1] + V[9] * c[2] + V[13];
    V[12] += Math.round(x / tx) * tx - x;
    V[13] += Math.round(y / tx) * tx - y;
    const lvp = mal(ortho(-R, R, -R, R, D - 3000, D + 3000), V);
    gl.bindFramebuffer(gl.FRAMEBUFFER, SK.f);
    gl.viewport(0, 0, SK.n, SK.n);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2.2, 5);
    gl.disable(gl.CULL_FACE);
    const S2 = { ...S, vp: lvp };
    for (const P of [SP.weltS, SP.figurS]) {
      gl.useProgram(P.p);
      setze(P, 'uVP', lvp);
      setze(P, 'uT', S.t);
      setze(P, 'uWind', S.wind);
    }
    gl.useProgram(SP.weltS.p);
    dinge(SP.weltS, S2, true);
    gl.useProgram(SP.figurS.p);
    figuren(SP.figurS, S2);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    return { sm: mal(BIAS, lvp), tx };
  }
  function bild(S) {
    if (!gl || weg || gl.isContextLost()) return;
    ST.dc = 0;
    ST.dr = 0;
    zeitStart();
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.disable(gl.STENCIL_TEST);
    const sp = schattenPass(S);
    S.sm = sp ? sp.sm : BIAS;
    S.si = [sp ? 1 / SK.n : 0, sp ? 1 : 0, q.pcf, sp ? sp.tx * 1.6 : 0];
    S.ln = Math.min(q.licht, S.lichter.length);
    if (S.ln) {
      const lp = new Float32Array(64), lc = new Float32Array(64);
      for (let i = 0; i < S.ln; i++) {
        const l = S.lichter[i];
        lp.set([l[0], l[1], l[2], l[3]], i * 4);
        lc.set([l[4], l[5], l[6], 0], i * 4);
      }
      S.lp = lp;
      S.lc = lc;
    }
    if (!q.wolken) S.wolke = [0, 0, 0, 0];
    const hdr = q.hdrOk;
    gl.bindFramebuffer(gl.FRAMEBUFFER, hdr ? ZT.ms : null);
    gl.viewport(0, 0, BW, BH);
    gl.clearColor(0, 0, 0, 1);
    gl.clearDepth(1);
    gl.clearStencil(0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.useProgram(SP.welt.p);
    gemein(SP.welt, S);
    dinge(SP.welt, S, false);
    gl.useProgram(SP.figur.p);
    gemein(SP.figur, S);
    figuren(SP.figur, S);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(SP.himmel.p);
    gemein(SP.himmel, S);
    setze(SP.himmel, 'uIVP', inv(S.vp));
    gl.depthMask(false);
    gl.bindVertexArray(leerVAO);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ST.dc++;
    /* Wasser: jeder Bildpunkt nur einmal (Schablone), damit sich überlappende Flächen nicht doppelt färben */
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (WM) {
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.EQUAL, 0, 255);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      gl.useProgram(SP.wasser.p);
      gemein(SP.wasser, S);
      zeichne(WM);
      gl.disable(gl.STENCIL_TEST);
    }
    gl.useProgram(SP.sturm.p);
    gemein(SP.sturm, S);
    for (const k of S.kreise) {
      setze(SP.sturm, 'uKreis', k.k);
      setze(SP.sturm, 'uFarbe', k.c);
      setze(SP.sturm, 'uDicht', k.d);
      zeichne(ZY);
    }
    if (S.fx && S.fx.n) {
      gl.useProgram(SP.fx.p);
      gemein(SP.fx, S);
      gl.bindBuffer(gl.ARRAY_BUFFER, FXB.b);
      const b = S.fx.n * 44;
      if (b > FXcap) {
        FXcap = (b * 1.5) | 0;
        gl.bufferData(gl.ARRAY_BUFFER, FXcap, gl.DYNAMIC_DRAW);
      }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.fx.d, 0, S.fx.n * 11);
      gl.bindVertexArray(FXB.vao);
      gl.drawArrays(gl.TRIANGLES, 0, S.fx.n);
      ST.dc++;
    }
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.bindVertexArray(null);
    if (hdr) nach(S);
    zeitEnde();
  }
  /* Kantenglättung auflösen, Bloom (13 Abtastungen hinunter, Zelt hinauf), dann Filmkurve und Bildrand */
  function nach(S) {
    if (ZT.auf) {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ZT.ms);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, ZT.auf);
      gl.blitFramebuffer(0, 0, BW, BH, 0, 0, BW, BH, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(leerVAO);
    if (BLM.length) {
      gl.useProgram(SP.runter.p);
      let src = ZT.bild, sw = BW, sh = BH;
      BLM.forEach((b, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
        gl.viewport(0, 0, b.w, b.h);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, src);
        setze(SP.runter, 'uQ', 0);
        setze(SP.runter, 'uPx', [1 / sw, 1 / sh]);
        setze(SP.runter, 'uSchw', i ? 0 : S.schwelle);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        src = b.t;
        sw = b.w;
        sh = b.h;
      });
      gl.useProgram(SP.hoch.p);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = BLM.length - 1; i > 0; i--) {
        const a = BLM[i], b = BLM[i - 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, b.f);
        gl.viewport(0, 0, b.w, b.h);
        gl.bindTexture(gl.TEXTURE_2D, a.t);
        setze(SP.hoch, 'uQ', 0);
        setze(SP.hoch, 'uPx', [1 / a.w, 1 / a.h]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, BW, BH);
    gl.useProgram(SP.bild.p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, ZT.auf ? ZT.bild : ZT.bild);
    setze(SP.bild, 'uBild', 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, BLM.length ? BLM[0].t : ZT.bild);
    setze(SP.bild, 'uBloom', 1);
    setze(SP.bild, 'uBel', S.bel);
    setze(SP.bild, 'uBlS', BLM.length ? S.bloom : 0);
    setze(SP.bild, 'uTon', S.ton);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ST.dc += 1 + BLM.length * 2;
    gl.enable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0);
  }

  /* ---------- Zeitmessung auf der Grafikkarte ---------- */
  let zq = null;
  function zeitStart() {
    if (!E.tq || zq) return;
    zq = gl.createQuery();
    gl.beginQuery(E.tq.TIME_ELAPSED_EXT, zq);
  }
  function zeitEnde() {
    if (E.tq && zq) {
      gl.endQuery(E.tq.TIME_ELAPSED_EXT);
      ST.qs.push(zq);
      zq = null;
    }
    while (ST.qs.length) {
      const x = ST.qs[0];
      if (!gl.getQueryParameter(x, gl.QUERY_RESULT_AVAILABLE)) break;
      ST.qs.shift();
      if (!gl.getParameter(E.tq.GPU_DISJOINT_EXT)) ST.gpu = gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(x);
    }
    if (ST.qs.length > 6) gl.deleteQuery(ST.qs.shift());
  }

  /* Alles für eine neue Insel weg */
  function leeren() {
    if (!gl) return;
    for (const r of [...FEST]) loesche(r);
    if (BT) gl.deleteTexture(BT);
    if (KT) gl.deleteTexture(KT);
    if (WM) {
      gl.deleteVertexArray(WM.vao);
      gl.deleteBuffer(WM.b);
    }
    BT = KT = WM = null;
  }
  return {
    an,
    wahl,
    groesse,
    fest,
    loesche,
    satz,
    kopien,
    boden,
    kueste,
    wasser,
    bild,
    leeren,
    persp,
    blick,
    mal,
    inv,
    STUFEN,
    ST,
    get gl() {
      return gl;
    },
    get q() {
      return q;
    },
    get w() {
      return BW;
    },
    get h() {
      return BH;
    },
    get weg() {
      return weg;
    },
    get gpu() {
      return !!E.tq;
    },
    verloren: null,
    wieder: null,
  };
})();
