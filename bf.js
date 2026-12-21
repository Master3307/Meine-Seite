'use strict';
/* Battlefront-Welt: „Stellung halten“. Geschützstellung gegen Drohnenwellen, mit Hitze, EMP, Railgun und Verbesserungen.
   Allein rechnet der Browser alles. Im Koop rechnet der Server mit denselben Regeln, der Browser zeigt, was er meldet. */
GAMES.bf=(()=>{
const F='"Michroma",system-ui,sans-serif',LV=[{n:'Rekrut',v:.82,d:.7,m:1},{n:'Veteran',v:1,d:1,m:1.5},{n:'Elite',v:1.25,d:1.35,m:2}];
/* KW, KH: feste Spielwelt für Tages-Einsatz und Koop, damit alle Geräte dasselbe Feld haben.
   LAG: so weit schaut der Server für späte Schüsse zurück. BLICK: so viel später zeigt der Browser im Koop die Welt.
   Obergrenzen je Spiel: Gegner, feindliche Schüsse, eigene Kugeln je Geschütz, Schüsse pro Sekunde. SCHUTZ: Reichweite eines Schildträgers. */
const KW=640,KH=520,TAGW=10,RAIL=1.2,RAILCD=5,LAG=.35,BLICK=.12,MAXEN=60,MAXFOE=120,MAXMY=60,TEMPO=18,SCHUTZ=140;
/* W,H: Spielwelt. VW,VH: sichtbare Fläche. ox,oy: wo die Spielwelt darin liegt (nur bei fester Welt nicht null). */
let W=800,H=520,VW=800,VH=520,ox=0,oy=0,k=1,fest=false,L=[],stars=[],fx=[],tx=[],g=null,aim={x:400,y:200},t=0,shake=0,fire=false,demoT=0,stumm=false,funk=null,on=null,REW=null,kettig=false,rail=null; // rail: Railgun wird gerade bedient

/* ---------- Zufall mit festem Startwert: gleiche Zahl, gleiche Folge ---------- */
/* So bekommt im Tages-Einsatz jeder dieselben Wellen. Nur fürs Aussehen bleibt es bei Math.random. */
function zufall(n){let s=n|0;const f=()=>{s=s+0x6D2B79F5|0;let r=Math.imul(s^s>>>15,1|s);r=r+Math.imul(r^r>>>7,61|r)^r;return((r^r>>>14)>>>0)/4294967296};
  f.r=(a,b)=>a+f()*(b-a);f.p=l=>l[Math.floor(f()*l.length)];f.i=()=>Math.floor(f()*2147483647);return f}
const misch=(...a)=>{let h=2166136261;for(const x of a){const s=String(x);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=124;h=Math.imul(h,16777619)}return h>>>0};
const frisch=()=>Math.floor(Math.random()*2147483647);

/* ---------- Flugkörper als Liste aus [Pfad, Farbe]. Der erste Pfad ist das Triebwerk und flackert. ---------- */
const A=l=>l.map(([d,c])=>[P2(d),c]);
const SHIP={
  scout:{r:36,p:A([['M-34 8-44 25h16zM34 8 44 25H28z','#ffc58f'],['M-46 2-21-16h42L46 2 17 18h-34z','#4a626a'],['M-46 2h92L17 18h-34z','#1b2a30'],['M-21-16h42l6 5h-54z','#cfe6e6'],['M-18-7h36v8h-36z','#ff6a2d'],['M-12-5.500h14v3h-14z','#ffe6d6'],['M-1-28h2v13h-2z','#8fb3b5']])},
  fighter:{r:42,p:A([['M-26 14-30 32-20 18zM26 14 30 32 20 18z','#ffc58f'],['M-74 12-28-8-12-17h24L28-8 74 12 42 13 22 22h-44L-42 13z','#54616f'],['M-74 12-24 6h48l50 6-32 1-20 9h-44l-20-9z','#1c2632'],['M-28-8-12-17h24L28-8 12-13h-24z','#d5e0e8'],['M-9-10H9l4 9h-26z','#ff6a2d'],['M-58 7-40 1-38 6zM58 7 40 1 38 6z','#ff6a2d']])},
  bomber:{r:62,p:A([['M-52 20-58 40-40 22zM52 20 58 40 40 22z','#ffc58f'],['M-84-16-62-36H62l22 20V8L64 24H-64L-84 8z','#5b6a60'],['M-84-2H84V8L64 24H-64L-84 8z','#232d2b'],['M-62-36H62l5 5H-67z','#d7e4d8'],['M-50-22h26v8h-26zM-13-22h26v8h-26zM24-22h26v8H24z','#93a89a'],['M-24 24h48l-8 11h-32z','#ff6a2d'],['M-84-16-72-27V17L-84 8z','#3d4a43']])},
  schild:{r:44,p:A([['M-22 18-28 34-14 20zM22 18 28 34 14 20z','#ffe3a0'],['M-44 4-30-18h60L44 4 26 20h-52z','#5d5a4c'],['M-44 4H44L26 20h-52z','#25231b'],['M-30-18h60l5 6h-70z','#e8e1c8'],['M-16-18a16 13 0 0 1 32 0z','#ffd36b'],['M-5-24h10v7h-10z','#fff4d0'],['M-37 0h9v4h-9zM28 0h9v4h-9z','#ff6a2d']])},
  sturz:{r:30,p:A([['M-6-28 0-46 6-28z','#ffc58f'],['M0 36 30-12 12-28H-12L-30-12z','#566070'],['M0 36 30-12 16-10 0 16-16-10-30-12z','#1c2632'],['M-9-22h18l-4 12h-10z','#d5e0e8'],['M-3 10h6v12h-6z','#ff4a2d'],['M-26-10h8v4h-8zM18-10h8v4h-8z','#ff6a2d']])},
  tarn:{r:38,p:A([['M-14 10-18 22-8 12zM14 10 18 22 8 12z','#c9a6ff'],['M-40 6-14-12h28L40 6 10 14h-20z','#3e3a52'],['M-40 6H40L10 14h-20z','#1c1a28'],['M-14-12h28l5 5h-38z','#b9b4d8'],['M-6-6h12v5h-12z','#c96bff']])},
  teiler:{r:50,p:A([['M-34 14-38 28-26 16zM34 14 38 28 26 16z','#ffc58f'],['M-52 2-38-14h26l6 14-6 12h-26zM52 2 38-14H12L6 0l6 14h26z','#566a70'],['M-52 2H-6l-6 12h-26zM52 2H6l6 12h26z','#1d2b30'],['M-38-14h26l2 4h-30zM38-14H12l-2 4h30z','#cfe6e6'],['M-8-7h16v15h-16z','#ff6a2d'],['M-4-3h8v8h-8z','#ffe6d6']])},
  boss:{r:200,p:A([['M-150 24-160 58-136 28zM150 24 160 58 136 28zM-60 44-66 78-46 46zM60 44 66 78 46 46z','#ffc58f'],['M-220 2-176-36-64-48-42-70H74l28 24 96 16 24 32-46 26-82 8-30 22H-72l-28-20-86-10z','#4d5f68'],['M-220 2H222l-46 24-82 8-30 22H-72l-28-20-86-10z','#1a272e'],['M-42-70H74l7 6H-47zM-176-36-64-48l-3 5-104 11zM102-46l96 16-5 4-96-15z','#d3e5e8'],['M-20-56h60v10h-60z','#ffb27a'],['M-160-18h44v7h-44zM120-20h48v7h-48z','#86a3aa']])},
  kreuzer:{r:230,p:A([['M-180 30-190 62-166 34zM180 30 190 62 166 34zM-92 44-98 74-78 46zM92 44 98 74 78 46z','#ffc58f'],['M-230 0-200-28-120-40-80-62H80l40 22 80 12 30 28-30 20-100 14-34 18H-66l-34-18-100-14z','#55606b'],['M-230 0H230l-30 20-100 14-34 18H-66l-34-18-100-14z','#1d252d'],['M-80-62H80l7 6H-87zM-200-28-120-40l-3 5-74 10zM120-40l80 12-4 5-79-11z','#d6e2ea'],['M-26-62v-16h52v16z','#3d4852'],['M-18-74h36v5h-36z','#ffb27a'],['M-210-14h24v8h-24zM186-14h24v8h-24z','#86a3aa'],['M-150 22H150v5H-150z','#0e1418']])},
  freund:{r:40,p:A([['M-46-4-60 0-46 4z','#8ff0ea'],['M-46 0-20-11h36l30 9-30 9h-36z','#d3e5e8'],['M-46 0h92l-30 7h-36z','#4b7f86'],['M-8-7h16l5 4h-21z','#22333a'],['M-38-3h12v4h-12z','#ff9a5c'],['M-14-18h18l6 7h-24zM-14 18h18l6-7h-24z','#9fc4c8']])}};
const CORE=[[-128,12],[4,22],[132,10]],HANGAR=[[-92,30],[96,28]],ARTEN=['scout','fighter','bomber','schild','sturz','tarn','teiler','boss','kreuzer'];
/* Grundwerte je Art: Leben bei Welle n, Punkte, Name */
const ART={scout:[n=>1+Math.floor(n/5),25,'Späher'],fighter:[n=>3+Math.floor(n*.5),60,'Jäger'],bomber:[n=>10+Math.round(n*1.5),140,'Lastkahn'],schild:[n=>6+Math.round(n*.6),120,'Schildträger'],
  sturz:[n=>2+Math.floor(n*.2),80,'Sturzflieger'],tarn:[n=>3+Math.floor(n*.3),90,'Tarndrohne'],teiler:[n=>5+Math.round(n*.4),70,'Teiler'],boss:[()=>1,1000,'Träger'],kreuzer:[n=>34+Math.round(n*3.2),2500,'Schlachtkreuzer']};
const TIPP={schild:'Neu: Schildträger. Er schützt die Drohnen um sich herum. Schieß ihn zuerst ab.',sturz:'Neu: Sturzflieger. Er stürzt sich auf den Schild. Hol ihn vorher runter.',
  tarn:'Neu: Tarndrohne. Sie flimmert nur und zeigt sich kurz, wenn sie feuert.',teiler:'Neu: Teiler. Abgeschossen zerfällt er in zwei Späher.',kreuzer:'Schlachtkreuzer! Nur der wandernde Schwachpunkt nimmt Schaden.'};
const KAP=[null,['Schild','#8ff0ea','S'],['Dreifachschuss','#ffb27a','3'],['Zeitlupe','#c7b3ff','Z']],EVT={ion:['Ionensturm','kein EMP in dieser Welle'],nebel:['Nebel','oben ist die Sicht schlecht'],stein:['Asteroidenschauer','schieß die Brocken ab']};

/* ---------- Spielstand: alles, was die Regeln brauchen, liegt in g. So kann der Server mehrere Spiele nebeneinander rechnen. ---------- */
/* uhr: Spieluhr, für die Geschütze. tau: Uhr der Gegner, die läuft in der Zeitlupe langsamer. t: Zeit seit Beginn der Welle, auf der Uhr der Gegner. */
const neuG=o=>({demo:false,koop:false,tages:false,fest:false,n:1,lv:1,seed:1,tag:null,wave:0,q:[],t:0,tau:0,uhr:0,zeit:0,rest:0,tEnde:0,boss:null,rueck:false,
  hp:100,regen:0,slow:1,empMax:16,emp:0,schildK:1,mods:{},en:[],my:[],foe:[],kap:[],stein:[],tu:[],hilfe:null,hilfeDa:false,hilfeWeg:false,ev:null,wt:0,unb:0,unbW:0,zl:0,nid:1,
  kills:0,shots:0,hits:0,score:0,traeger:0,kreuzer:0,kapseln:0,railMax:0,gatling:0,phase:'kampf',aus:false,fertig:false,hist:[],Rh:zufall(1),...o});
/* Ein Geschütz. Zeiten (…Bis, next, last) stehen auf der Spieluhr. Die Hitze gilt zur Zeit T. */
const neuTu=(seat,o)=>({seat,a:0,touch:false,rate:7.5,heatK:1,dmg:1,twin:0,burst:0,gatling:0,kette:0,stoer:0,over:0,glas:0,turbo:0,kz:0,mods:{},
  T:0,last:-9,heat:0,hotBis:0,tried:false,boostBis:0,dreiBis:0,railBis:0,rq:-1,next:0,spin:0,combo:1,comboBis:0,
  score:0,kills:0,shots:0,hits:0,rail:0,kap:0,aktiv:true,feuer:false,...o});
/* Wo die Geschütze stehen: 0 in der Mitte, 1 und 2 auf den Bunkern links und rechts. l ist die Rohrlänge. */
const sockel=s=>s===0?{x:W/2,y:H-46,l:84}:s===1?{x:W/2-Math.min(190,W*.33)-4,y:H-54,l:56}:{x:W/2+Math.min(205,W*.34)+4,y:H-54,l:56};
const winkel=(s,x,y)=>clamp(Math.atan2(x-s.x,s.y-y),-1.45,1.45);
const muendung=(u,a=u.a)=>{const s=sockel(u.seat);return{a,x:s.x+Math.sin(a)*s.l,y:s.y-Math.cos(a)*s.l}};
const zf=()=>g&&g.zl>0?.4:1; // Zeitlupe: Gegner und ihre Schüsse laufen langsamer
const HOT=u=>u.glas?5:2.5,RATE=u=>Math.min(TEMPO,u.rate*(u.gatling?1+u.spin:1)),HITZE=u=>.062*Math.max(.3,u.heatK)*(u.gatling?.75:1)*(u.over?2:1);

/* ---------- Hintergrund ---------- */
/* Allein passt sich die Welt dem Bildschirm an. Im Tages-Einsatz und im Koop ist sie für alle gleich groß und liegt unten in der Mitte,
   der Himmel und die Berge füllen den Rest des Bildschirms. */
const DEKO={bunker:A([['M-64 34-50 0H42L60 34z','#4b626a'],['M-64 34-58 20H53L60 34z','#22333a'],['M-50 0H42l4 8H-53z','#f4fbf8'],['M-30 12H24v7h-54z','#ff9a5c']]),
  mast:P2('M-3 340h6v90h-6zM-16 352h32v4h-32zM-11 368h22v4h-22z'),kuppel:A([['M-34 436l8-34h52l8 34z','#4b626a'],['M-34 436l4-14h60l4 14z','#22333a']])};
function resize(){
  fest=!!(on||g&&g.fest);
  if(fest){W=KW;H=KH;k=Math.min(ST.h/KH,ST.w/KW)}else{k=Math.min(ST.h/520,ST.w/440);W=ST.w/k;H=ST.h/k}
  VW=ST.w/k;VH=ST.h/k;ox=fest?(VW-W)/2:0;oy=fest?VH-H:0;const sc=k*ST.dpr,z=Math.max(1,(VW+40)/800),zx=VW/2-400*z;
  if(!stars.length)for(let i=0;i<90;i++)stars.push([Math.random(),Math.random()*.6,rnd(.5,1.8)]);
  const px=VW*.74,py=VH*.27,pr=clamp(VW*.13,62,104);
  L=[layer(VW,VH,sc,c=>{
    let s=c.createLinearGradient(0,0,0,VH);s.addColorStop(0,'#04151b');s.addColorStop(.45,'#0d444e');s.addColorStop(.74,'#37898d');s.addColorStop(1,'#f3ad80');c.fillStyle=s;c.fillRect(0,0,VW,VH);
    c.fillStyle='#dff5f1';stars.forEach(a=>{c.globalAlpha=.35+a[2]/3;c.fillRect(a[0]*VW,a[1]*VH,a[2],a[2])});c.globalAlpha=1;
    c.save();c.translate(px,py);c.strokeStyle='#f7dcc0';c.lineWidth=6;c.globalAlpha=.5;c.beginPath();c.ellipse(0,0,pr*1.75,pr*.34,-.3,Math.PI,TAU);c.stroke();c.globalAlpha=1;
    s=c.createLinearGradient(-pr,-pr,pr,pr);s.addColorStop(0,'#ffd2ab');s.addColorStop(1,'#c9633c');c.fillStyle=s;c.beginPath();c.arc(0,0,pr,0,TAU);c.fill();c.save();c.clip();
    c.rotate(-.3);c.fillStyle='#a94c2c';c.globalAlpha=.42;[[-.42,.16],[.02,.26],[.52,.12]].forEach(([y,h])=>c.fillRect(-pr,y*pr,pr*2,h*pr));c.rotate(.3);c.globalAlpha=.5;c.fillStyle='#5a2213';c.beginPath();c.arc(0,0,pr*1.02,0,TAU);c.arc(-pr*.34,-pr*.24,pr*1.02,0,TAU,true);c.fill('evenodd');c.restore();
    c.strokeStyle='#fdebd9';c.beginPath();c.ellipse(0,0,pr*1.75,pr*.34,-.3,0,Math.PI);c.stroke();c.restore()}),
  layer(VW+40,VH,sc,c=>{c.translate(zx+20,VH-480);c.scale(z,1);
    const f=(d,x)=>{c.fillStyle=x;c.fill(P2(d))};
    f('M0 330l70-62 48 34 86-92 78 84 52-38 84 78 70-58 66 44 88-96 74 80 84-60v260H0z','#5fa3a5');f('M204 210l78 84-40-8-22 18-16-30zM642 224l74 80-36-8-20 18-18-34zM70 268l48 34-30 4zM488 276l66 44-38 2z','#44878c');f('M204 210l-30 32 18-4 12 14 14-12 14 2zM642 224l-30 33 18-5 12 14 14-12 14 2z','#f4fbf8');
    f('M0 392l110-64 92 46 110-54 88 48 98-52 112 60 86-44 104 52v120H0z','#2b6c73');f('M312 320l88 48-50 2-30-18zM498 316l112 60-60-4-40-24zM110 328l92 46h-52l-30-22z','#1d525a')}),
  layer(VW+40,VH,sc,c=>{c.translate(zx+20,VH-480);c.scale(z,1);const f=(d,x)=>{c.fillStyle=x;c.fill(P2(d))};
    f('M0 424q200-40 400-14t400-8v98H0z','#d8eeea');f('M0 456q220-30 420-10t380-12v66H0z','#a6cfcd')})];
  aim.x=clamp(aim.x,10,W-10);aim.y=clamp(aim.y,10,H-110)}
/* Bunker, Mast und Kuppel vor dem Boden, in Weltkoordinaten. Auf den Bunkern stehen im Koop die Geschütze der anderen. dx: Verschiebung beim Zielen (nur allein) */
function deko(c,dx){
  const b=H-480,f=(p,x)=>{c.fillStyle=x;c.fill(p)};
  for(const[x,s]of[[W/2-Math.min(190,W*.33),1],[W/2+Math.min(205,W*.34),-1]]){c.save();c.translate(x+dx,b+430);c.scale(s,1);DEKO.bunker.forEach(([p,col])=>f(p,col));c.restore()}
  c.save();c.translate(W/2-Math.min(300,W*.46)+dx,b);f(DEKO.mast,'#22333a');c.restore();
  c.save();c.translate(W/2+Math.min(310,W*.46)+dx,b);DEKO.kuppel.forEach(([p,col])=>f(p,col));c.fillStyle='#8ff0ea';c.beginPath();c.arc(0,402,20,Math.PI,TAU);c.fill();c.fillStyle='#e9fffd';c.beginPath();c.arc(-6,397,6,0,TAU);c.fill();c.restore()}

/* ---------- Regeln: Gegner, Schüsse, Treffer. Laufen allein im Browser und im Koop auf dem Server. ---------- */
/* melde: was im Koop alle erfahren müssen. bild: nur im Browser gibt es Bild und Ton. */
const melde=(...m)=>{if(funk)funk(...m)},bild=()=>!stumm;
const druck=()=>1+g.wave*.06+Math.max(0,g.wave-6)*.13;
/* Meldungen in der Mitte, eine nach der anderen. Rang 0 fällt weg, wenn schon etwas steht, Rang 2 verdrängt alles. */
let mq=[],mT=0,mP=0;
function msg(m,ms=1900,p=1){if(stumm)return;if(mT>0&&(p<mP||p===mP&&p<2)){if(p>0&&mq.length<3&&!mq.some(x=>x[0]===m))mq.push([m,ms,p]);return}put('bfMsg',m);mT=ms/1000;mP=p}
function msgSchritt(dt){if(mT<=0)return;mT-=dt;if(mT>0)return;const n=mq.shift();if(n){put('bfMsg',n[0]);mT=n[1]/1000;mP=n[2]}else{put('bfMsg','');mP=0}}
const msgLeer=()=>{mq=[];mT=0;mP=0;put('bfMsg','')};
function tipp(type){S.bfNeu=S.bfNeu||{};if(S.bfNeu[type])return;S.bfNeu[type]=1;save();msg(TIPP[type],3800,1)}

/* Ein Gegner. s: Saat für seinen eigenen Zufall, dann verhält er sich jedes Mal gleich. o: Werte, die anders sein sollen */
function spawn(type,kap=0,s=frisch(),o){
  const R=zufall(s),side=R()<.5?-1:1,v=LV[g.lv].v,n=g.demo?1:g.wave,up=g.demo?1:1+n*.035,mehr=g.koop?1+.2*(g.n-1):1,hp=Math.max(1,Math.round(ART[type][0](n)*mehr));
  const e={id:g.nid++,type,hp,hm:hp,r:SHIP[type].r,x:0,y:0,vx:0,z:1,a:0,f:R.r(1.2,3.2),p:R.r(0,9),hit:0,sicht:0,aus:0,j:0,R,kap,tot:false,weg:0,flucht:0};
  if(type==='scout'){e.x=side<0?-60:W+60;e.y=R.r(60,H*.44);e.vx=-side*R.r(80,135)*v*up}
  else if(type==='fighter'){e.x=R.r(W*.25,W*.75);e.y=H*.46;e.sx=W/2;e.sy=H*.46;e.z=.22;e.ph=0;e.tx=R.r(W*.18,W*.82);e.ty=R.r(80,H*.36)}
  else if(type==='bomber'){e.x=side<0?-100:W+100;e.y=R.r(64,H*.24);e.vx=-side*R.r(34,46)*v}
  else if(type==='schild'){e.x=side<0?-70:W+70;e.y=R.r(H*.14,H*.3);e.tx=R.r(W*.3,W*.7);e.f=R.r(3,5)}
  else if(type==='sturz'){e.x=R.r(W*.15,W*.85);e.y=-40;e.z=.8;e.ph=0;e.ty=R.r(46,86);e.tx=W/2+R.r(-150,150)}
  else if(type==='tarn'){e.x=side<0?-60:W+60;e.y=R.r(70,H*.4);e.vx=-side*R.r(50,80)*v*up;e.f=R.r(1.6,3)}
  else if(type==='teiler'){e.x=side<0?-100:W+100;e.y=R.r(70,H*.3);e.vx=-side*R.r(50,70)*v;e.f=R.r(2.5,4)}
  else if(type==='boss'){e.x=W/2;e.y=-110;e.z=Math.min(1,W/520);e.cores=CORE.map(()=>Math.round((13+n*1.6)*mehr));e.cm=e.cores[0];e.hang=1.5;e.offen=false;e.adds=6;e.starts=4}
  else if(type==='kreuzer'){e.x=W/2;e.y=-150;e.z=Math.min(1,W/540);e.u=R.r(-.6,.6);e.du=R()<.5?-.3:.3;e.br=2;e.tor=7;e.lade=0;e.wild=0;e.sp=3;e.stuerze=6}
  if(o)Object.assign(e,o);g.en.push(e);melde('n',e);if(bild()&&!g.demo&&!on&&TIPP[type])tipp(type);return e}

/* Feindliche Schüsse fliegen auf eine Stelle des Schilds zu. Ihr Ort folgt aus Start und Uhr der Gegner, so rechnen Server und Browser dasselbe. */
function feindSchuss(e,ox=0,oy=0,o){
  if(g.demo||g.foe.length>=MAXFOE)return;
  const v=(o&&o.sp||215)*LV[g.lv].v*Math.min(2,1+g.wave*.035)*g.slow,X=W/2+e.R.r(-130,130),Y=H-60,x=e.x+ox,y=e.y+oy,d=Math.hypot(X-x,Y-y)||1;
  const b={id:g.nid++,x,y,x0:x,y0:y,vx:(X-x)/d*v,vy:(Y-y)/d*v,gr:0,t0:g.tau,r:8,d:7,Y,bomb:0,tor:0,hp:0,weg:0};
  if(o&&o.bomb){b.vx=(W/2-x)*.18;b.vy=40;b.gr=70*g.slow;b.r=13;b.d=15;b.bomb=1}
  if(o&&o.tor){b.r=18;b.d=25;b.tor=1;b.hp=4}
  g.foe.push(b);if(e.type==='tarn')e.sicht=.8;melde('fs',b);if(bild())Snd.tone(300,120,.14,'triangle',.03)}

function feinde(dt){
  const v=LV[g.lv].v,pr=g.demo?1:druck(),still=g.demo||g.rueck,nurTarn=!g.q.length&&g.en.length>0&&g.en.every(o=>o.type==='tarn');
  for(const e of g.en.slice()){
    if(e.tot||e.weg)continue;e.hit-=dt;e.p+=dt;e.sicht-=dt;e.aus-=dt;
    if(e.flucht){e.y-=260*dt;if(e.y<-200)weg(e,null,'rueck');continue} // Rückzug: einfach nach oben weg
    if(e.type==='scout'){e.x+=e.vx*dt;e.y+=Math.sin(e.p*2.2)*26*dt;if(e.x<-70&&e.vx<0||e.x>W+70&&e.vx>0)e.vx*=-1;e.a=e.vx/900;
      if(!still){e.f-=dt;if(e.f<=0&&e.x>20&&e.x<W-20){e.f=e.R.r(2.2,4.4)/(v*pr);feindSchuss(e)}}}
    else if(e.type==='fighter'){
      if(e.ph===0){e.z=Math.min(1.05,e.z+dt*.34*v);const u=clamp((e.z-.22)/.83,0,1);e.x+=(lerp(e.sx,e.tx,u)-e.x)*dt*2.4;e.y+=(lerp(e.sy,e.ty,u)-e.y)*dt*2.4;e.a=Math.sin(e.p*2)*.16;if(e.z>=1.05){e.ph=1;e.s=3;e.f=.35;e.vx=e.x<W/2?1:-1}}
      else{e.f-=dt;if(e.s>0&&e.f<=0){e.s--;e.f=.26;if(!still)feindSchuss(e,e.R.r(-20,20),12)}if(e.s<=0){e.x+=e.vx*330*dt;e.y-=70*dt;e.a=e.vx*.34;if(e.x<-110||e.x>W+110){e.ph=0;e.z=.22;e.x=e.sx=W/2;e.y=e.sy=H*.46;e.tx=e.R.r(W*.18,W*.82);e.ty=e.R.r(80,H*.36);e.j++}}}}
    else if(e.type==='bomber'){e.x+=e.vx*dt;if(e.x<-120&&e.vx<0||e.x>W+120&&e.vx>0)e.vx*=-1;e.f-=dt;
      if(!still&&e.f<=0&&e.x>30&&e.x<W-30){e.f=2.1/v/Math.sqrt(pr);feindSchuss(e,0,34,{bomb:1})}}
    else if(e.type==='teiler'){e.x+=e.vx*dt;e.y+=Math.sin(e.p*1.4)*16*dt;if(e.x<-110&&e.vx<0||e.x>W+110&&e.vx>0)e.vx*=-1;e.a=e.vx/1400;
      if(!still){e.f-=dt;if(e.f<=0&&e.x>30&&e.x<W-30){e.f=e.R.r(2.8,4.6)/(v*pr);feindSchuss(e,0,10)}}}
    else if(e.type==='tarn'){e.x+=e.vx*dt;e.y+=Math.sin(e.p*1.6)*18*dt;if(e.x<-70&&e.vx<0||e.x>W+70&&e.vx>0)e.vx*=-1;e.a=e.vx/1200;if(nurTarn)e.sicht=Math.max(e.sicht,.2);
      if(!still){e.f-=dt;if(e.f<=0&&e.x>20&&e.x<W-20){e.f=e.R.r(2.6,4)/(v*pr);feindSchuss(e)}}}
    else if(e.type==='schild'){ // fliegt neben seiner Gruppe auf ihrer Höhe und hält sie unter seinem Schild
      let sx=0,sy=0,n=0;for(const o of g.en)if(!o.tot&&o!==e&&o.type!=='schild'&&o.type!=='boss'&&o.type!=='kreuzer'&&o.x>0&&o.x<W){sx+=o.x;sy+=o.y;n++}
      const mx=n?sx/n:e.tx,my=n?sy/n:H*.22,zx=clamp(mx+(mx<W/2?1:-1)*110,70,W-70),zy=clamp(my,H*.12,H*.42);
      e.x+=(zx-e.x)*dt*.6;e.y+=(zy+Math.sin(e.p*1.1)*9-e.y)*dt*.8;e.a=clamp((zx-e.x)/700,-.18,.18);
      if(!still){e.f-=dt;if(e.f<=0){e.f=e.R.r(3.6,5.6)/v;feindSchuss(e,0,14)}}}
    else if(e.type==='sturz'){ // erst oben stehen und zittern, dann auf den Schild stürzen
      if(e.ph===0){e.y+=(e.ty-e.y)*dt*2.4;e.a=0;if(Math.abs(e.y-e.ty)<3){e.ph=1;e.f=1.2;if(bild())Snd.tone(500,1300,1.1,'sine',.025)}}
      else if(e.ph===1){e.f-=dt;e.x+=Math.sin(e.p*9)*16*dt;if(e.f<=0){e.ph=2;e.vy=150*v;const d=Math.hypot(e.tx-e.x,H-60-e.y)||1;e.dx=(e.tx-e.x)/d;e.dy=(H-60-e.y)/d;e.a=Math.atan2(-e.dx,e.dy)}}
      else{e.vy=Math.min(650*v,e.vy+620*dt);e.x+=e.dx*e.vy*dt;e.y+=e.dy*e.vy*dt;if(e.y>=H-60){if(g.koop){e.weg=g.uhr;e.d=18}else{weg(e,null,'crash');basis(e,18);if(g.aus)return}}}}
    else if(e.type==='boss'){ // Träger: drei Reaktoren. Ist nur noch einer übrig, öffnet er die Hangars.
      e.y+=(112+Math.sin(e.p*.7)*12-e.y)*dt*.9;e.x=W/2+Math.sin(e.p*.35)*Math.max(0,W/2-230*e.z);e.f-=dt;
      if(e.cores.filter(c=>c>0).length===1&&!e.offen&&e.starts>0){e.offen=true;e.hang=.8;msg('Hangars offen: Jäger starten!',2200,2)}
      if(!still&&e.y>40&&e.f<=0){e.f=(e.offen?1.15:1.5)/v/Math.sqrt(pr);e.cores.forEach((c,i)=>c>0&&feindSchuss(e,CORE[i][0]*e.z,CORE[i][1]*e.z));
        if(!e.offen&&e.adds>0&&e.R()<.3){e.adds--;if(g.en.length<MAXEN)spawn(e.R()<.3?'fighter':'scout',0,e.R.i())}}
      if(e.offen&&!still&&e.y>40&&(e.hang-=dt)<=0){e.hang=3.2/v;e.starts--;for(const[hx,hy]of HANGAR){const x=e.x+hx*e.z,y=e.y+hy*e.z;if(g.en.length<MAXEN)spawn('fighter',0,e.R.i(),{x,y,sx:x,sy:y,z:.5})}if(e.starts<=0)e.offen=false}} // acht Jäger, dann sind die Hangars leer
    else if(e.type==='kreuzer'){ // Schlachtkreuzer: nur der wandernde Schwachpunkt nimmt Schaden
      e.y+=(108+Math.sin(e.p*.6)*10-e.y)*dt*.8;e.x=W/2+Math.sin(e.p*.28)*Math.max(0,W/2-250*e.z);
      const wild=e.hp<=e.hm/2;if(wild&&!e.wild){e.wild=1;msg('Der Kreuzer wird wütend!',1900,2)}
      e.u+=e.du*(wild?1.9:1)*dt;if(e.u>1){e.u=1;e.du=-Math.abs(e.du)}if(e.u<-1){e.u=-1;e.du=Math.abs(e.du)}if(e.R()<dt*.22)e.du=-e.du;
      if(!still&&e.y>40){
        if((e.br-=dt)<=0){e.br=(wild?1.1:1.6)/v/Math.sqrt(pr);for(const s of[-1,1])feindSchuss(e,s*198*e.z,-8*e.z)}
        if(e.lade>0){if((e.lade-=dt)<=0)feindSchuss(e,0,40*e.z,{sp:95,tor:1})}
        else if((e.tor-=dt)<=0){e.tor=(wild?7:9.5)/v;e.lade=2;msg('Hauptgeschütz lädt! Fang den Torpedo ab.',2000,2);if(bild())Snd.tone(120,520,1.9,'sawtooth',.03)}
        if(wild&&e.stuerze>0&&(e.sp-=dt)<=0){e.sp=6.5/v;e.stuerze--;if(g.en.length<MAXEN)spawn('sturz',0,e.R.i())}}}}}

/* ---------- Treffer ---------- */
const nahKreuzer=e=>({x:e.x+e.u*150*e.z,y:e.y+30*e.z});
/* Steht e unter einem Schild? Dann prallen normale Schüsse an ihm ab. Der Schildträger selbst ist nie geschützt. */
function schutz(e){if(e.type==='schild'||e.type==='boss'||e.type==='kreuzer')return null;for(const s of g.en)if(s.type==='schild'&&!s.tot&&s.aus<=0&&Math.hypot(s.x-e.x,s.y-e.y)<SCHUTZ)return s;return null}
function funke(x,y){if(bild())fx.push({k:'spark',x,y,l:.15,m:.15})}
function kern(e,i,d){e.cores[i]-=d;e.hit=.09;if(bild())fx.push({k:'fire',x:e.x+CORE[i][0]*e.z,y:e.y+CORE[i][1]*e.z,l:.15,m:.15,s:18});
  if(e.cores[i]<=0&&bild()){boom(e.x+CORE[i][0]*e.z,e.y+CORE[i][1]*e.z,1.3,20);Snd.noise(.6,.12,700);msg('Reaktor zerstört',1500,1)}}
/* Schaden d an e. u: das Geschütz, das getroffen hat. art: kugel, splash, rail, emp oder hilfe */
function hurt(e,d,x,y,u,art){
  if(e.tot)return false;e.hit=.09;if(e.type==='tarn')e.sicht=Math.max(e.sicht,.35);
  if(art!=='rail'&&art!=='emp'&&!(u&&u.stoer)&&schutz(e)){funke(x??e.x,y??e.y);return false}
  if(e.type==='boss'){
    if(art==='hilfe'){const l=e.cores.map((c,i)=>c>0?i:-1).filter(i=>i>=0);if(l.length)kern(e,l[Math.floor(g.Rh()*l.length)],d)}
    else{let b=-1,m=52;CORE.forEach((c,i)=>{const r=Math.hypot(e.x+c[0]*e.z-x,e.y+c[1]*e.z-y);if(e.cores[i]>0&&r<m*e.z){m=r;b=i}});if(b<0){funke(x,y);return false}kern(e,b,d)}
    melde('h',e);if(e.cores.every(c=>c<=0))weg(e,u);return true}
  if(e.type==='kreuzer'&&art==='kugel'){const p=nahKreuzer(e);if(Math.hypot(p.x-x,p.y-y)>30*e.z){funke(x,y);return false}}
  e.hp-=d;melde('h',e);if(e.hp<=0)weg(e,u);else if(bild())fx.push({k:'fire',x:x??e.x,y:y??e.y,l:.12,m:.12,s:16});return true}
function punkte(u,p){p=Math.round(p);g.score+=p;if(u)u.score+=p;return p}
function nahe(a,R,ohne){let b=null,m=R;for(const o of g.en){if(o.tot||o.weg||ohne.has(o)||o===a||o.type==='boss'||o.type==='kreuzer')continue;const d=dist(o,a);if(d<m){m=d;b=o}}return b}
/* Ein Gegner verschwindet, genau einmal. u: Geschütz, das ihn erwischt hat. how: crash (Sturzflieger am Schild) oder rueck (Rückzug), beides ohne Punkte */
function weg(e,u,how){
  if(e.tot)return;e.tot=true;const i=g.en.indexOf(e);if(i>=0)g.en.splice(i,1);const gross=e.type==='boss'||e.type==='kreuzer';
  if(bild()&&how!=='rueck'){boom(e.x,e.y,gross?3:e.type==='bomber'||e.type==='teiler'?1.6:e.z,gross?60:14);Snd.noise(gross?1.2:.35,.11,gross?500:900)}
  if(how||g.demo){melde('x',e,how==='crash'?-2:-3,0);return}
  let p=ART[e.type][1]*(e.mini?.6:1)*LV[g.lv].m;if(u){u.kills++;u.combo=Math.min(5,u.combo+.25);u.comboBis=g.uhr+3+u.kz*.6;p*=Math.floor(u.combo)}
  g.kills++;p=punkte(u,p);if(e.type==='boss')g.traeger++;if(e.type==='kreuzer')g.kreuzer++;
  melde('x',e,u?u.seat:-1,p);if(bild())tx.push({x:e.x,y:e.y,s:'+'+num(p),l:1});
  if(e.kap){const c={id:g.nid++,k:e.kap,x0:e.x,y0:e.y,t0:g.uhr,x:e.x,y:e.y,von:u?u.seat:-1};g.kap.push(c);melde('kn',c)}
  if(e.type==='teiler')for(const s of[-1,1])if(g.en.length<MAXEN)spawn('scout',0,e.R.i(),{x:e.x+s*22,y:e.y,vx:s*e.R.r(120,160)*LV[g.lv].v,z:.72,mini:1,hp:1,hm:1});
  if(u&&u.burst)for(const o of g.en.slice())if(!o.tot&&!o.weg&&o.type!=='boss'&&o.type!=='kreuzer'&&dist(o,e)<110)hurt(o,1,o.x,o.y,u,'splash');
  if(u&&u.kette&&!kettig){kettig=true;let a=e;const hat=new Set();for(let n=0;n<2;n++){const b=nahe(a,240,hat);if(!b)break;hat.add(b);melde('bz',a,b);if(bild())fx.push({k:'blitz',x:a.x,y:a.y,x2:b.x,y2:b.y,l:.25,m:.25});hurt(b,2,b.x,b.y,u,'splash');a=b}kettig=false}}
/* Schild der Basis getroffen. Unter einem Viertel kommt die Verstärkung von selbst, wenn sie noch da ist. */
function basis(o,d){
  if(g.aus)return;g.hp-=d*LV[g.lv].d*g.schildK;g.wt++;for(const u of g.tu)u.combo=1;const gross=o.bomb||o.tor||o.type==='sturz';
  melde('bt',o,Math.max(0,g.hp));
  if(bild()){shake=.3;fx.push({k:'shield',x:o.x,l:.5,m:.5});boom(o.x,o.y,gross?1.1:.55,6);Snd.tone(160,50,.3,'square',.07)}
  if(g.hp<=0){g.hp=0;ende(false)}else if(g.hp<25&&g.hilfeDa&&!g.hilfe)hilfe(null,true)}
/* Etwas erreicht den Schild. Im Koop zählt das erst nach LAG Sekunden: bis dahin kann ein verspäteter Schuss es noch abfangen. */
function aufprall(o,d){if(g.koop){o.weg=g.uhr;o.d=d;return}o.dead=1;basis(o,d)}
function faellig(){
  for(const b of g.foe)if(b.weg&&!b.dead&&g.uhr-b.weg>=LAG){b.dead=1;basis(b,b.d)}
  for(const s of g.stein)if(s.weg&&!s.dead&&g.uhr-s.weg>=LAG){s.dead=1;basis(s,6)}
  for(const e of g.en.slice())if(e.weg&&!e.tot&&g.uhr-e.weg>=LAG){weg(e,null,'crash');basis(e,18)}}
function abfang(f,u,d){
  if(f.hp&&(f.hp-=d)>0){funke(f.x,f.y);return false}const i=g.foe.indexOf(f);if(i<0)return false;g.foe.splice(i,1);
  const p=u?punkte(u,f.tor?100*LV[g.lv].m:5):0;melde('fw',f,u?u.seat:-1,p);if(bild()){boom(f.x,f.y,f.tor?1.2:.4,f.tor?14:5);tx.push({x:f.x,y:f.y,s:f.tor?'Torpedo abgefangen':'Abgefangen',l:.8})}return true}
function sammle(c,u){
  const i=g.kap.indexOf(c);if(i<0)return;g.kap.splice(i,1);g.kapseln++;if(u)u.kap++;
  if(c.k===1)g.hp=Math.min(100,g.hp+25);else if(c.k===2){const z=u||g.tu.find(x=>x.seat===c.von)||g.tu[0];if(z)z.dreiBis=Math.max(z.dreiBis,g.uhr)+8}else g.zl=5;
  melde('kw',c,u?u.seat:-1);if(bild()){boom(c.x,c.y,.5,8);Snd.ok();msg(KAP[c.k][0]+'!',1400,0)}}
function brocken(s,u,d){
  if((s.hp-=d)>0){funke(s.x,s.y);return}const i=g.stein.indexOf(s);if(i<0)return;g.stein.splice(i,1);
  const p=u?punkte(u,15*LV[g.lv].m):0;melde('sw',s,u?u.seat:-1,p);if(bild()){boom(s.x,s.y,.7,10);if(p)tx.push({x:s.x,y:s.y,s:'+'+p,l:.8})}}
const trifft=(e,x,y,a,b)=>e.type==='sturz'?Math.hypot(e.x-x,e.y-y)<(26+a)*e.z:Math.abs(e.x-x)<(e.r+a)*e.z&&Math.abs(e.y-y)<(e.type==='boss'||e.type==='kreuzer'?58:e.r*.62+b)*e.z;
/* Ist etwas noch treffbar? Was schon am Schild ist, nur im Rückblick auf die Zeit davor. */
const da=o=>!(REW&&o.nix)&&(!o.weg||!!REW&&REW.T<o.weg);
/* Ein Stück Flug einer eigenen Kugel, in Schritten von höchstens 12 Pixeln. true, wenn sie etwas getroffen hat. */
function kugel(b,dt){const n=Math.max(1,Math.ceil(Math.hypot(b.vx,b.vy)*dt/12)),s=dt/n;for(let i=0;i<n;i++){b.x+=b.vx*s;b.y+=b.vy*s;if(treffer(b))return true}return false}
function treffer(b){
  const u=b.tu,T=u&&u.touch,tf=T?22:15,t1=T?14:4,t2=T?16:8;
  for(const f of g.foe)if(da(f)&&Math.hypot(f.x-b.x,f.y-b.y)<f.r+tf){if(u){u.hits++;g.hits++}abfang(f,u,b.d);return true}
  for(const c of g.kap)if(Math.hypot(c.x-b.x,c.y-b.y)<17+tf){sammle(c,u);return true}
  for(const s of g.stein)if(da(s)&&Math.hypot(s.x-b.x,s.y-b.y)<s.r+t2){brocken(s,u,b.d);return true}
  let z=null;for(const e of g.en)if(!e.tot&&da(e)&&trifft(e,b.x,b.y,t1,t2)){if(!z||e.type==='schild')z=e;if(e.type==='schild')break} // Schildträger zuerst
  if(z){if(u){u.hits++;g.hits++}hurt(z,b.d,b.x,b.y,u,'kugel');return true}return false}

/* ---------- Geschütze. T ist die Spieluhr, im Koop die Zeit, die der Browser zum Schuss mitschickt. ---------- */
function heizt(u,T){ // Hitze auf den Stand zur Zeit T bringen: 0,2 Sekunden nach dem letzten Schuss kühlt das Rohr ab
  if(T<=u.T)return;
  if(u.hotBis){u.spin=Math.max(0,u.spin-(T-u.T)*.8);if(T>=u.hotBis){u.hotBis=0;u.heat=0}}
  else{const ab=Math.min(T-u.T,T-u.last-.2);if(ab>0){u.heat=Math.max(0,u.heat-ab*.5);u.spin=Math.max(0,u.spin-ab*.8)}}
  u.T=T}
/* Ein Feuerstoß in Richtung a zur Zeit T. Gibt die neuen Kugeln zurück, oder null, wenn das Rohr gerade nicht darf. */
function feuer(u,T,a){
  heizt(u,T);if(u.hotBis||T<u.next-.03||g.my.length>=MAXMY*Math.max(1,g.tu.length))return null;
  u.a=a;const m=muendung(u,a),l=[],r=RATE(u);
  for(let i=0,n=u.twin?2:1;i<n;i++){const o=u.twin?(i*2-1)*7:0;l.push([m.x+Math.cos(a)*o,m.y+Math.sin(a)*o,a])}
  if(T<u.dreiBis)for(const s of[-1,1])l.push([m.x,m.y,a+s*.09]);
  const bs=l.map(([x,y,b])=>({x,y,vx:Math.sin(b)*1500,vy:-Math.cos(b)*1500,a:b,l:1.1,tu:u,d:u.dmg}));g.my.push(...bs);
  u.shots+=bs.length;g.shots+=bs.length;u.next=Math.max(T,u.next)+1/r;u.last=T;if(u.gatling)u.spin=Math.min(1,u.spin+1/r/1.5);
  if(T<u.boostBis)u.heat=0;else u.heat+=HITZE(u);
  if(u.heat>=1){u.heat=1;u.hotBis=T+HOT(u);u.tried=false;melde('heiss',u);if(bild()&&!g.demo){msg(ST.touch?'Überhitzt! Tipp im hellen Feld auf „Hitze“':'Überhitzt! Drück R im hellen Feld',2400,2);Snd.noise(.5,.08,2600)}}
  if(bild()){fx.push({k:'flash',x:m.x,y:m.y,l:.06,m:.06});Snd.tone(u.gatling?1100:920,180,.09,'sawtooth',.022)}
  return bs}
/* Kühlen im hellen Feld: 4 Sekunden Dauerfeuer ohne Hitze. Daneben dauert es länger. 1: perfekt, -1: daneben, 0: geht gerade nicht */
function kuehl(u,T){heizt(u,T);if(!u.hotBis||u.tried)return 0;u.tried=true;const p=1-(u.hotBis-T)/HOT(u),w=g.koop?.02:0;
  if(p>.42-w&&p<.64+w){u.hotBis=0;u.heat=0;u.boostBis=T+4;melde('kalt',u,1);return 1}u.hotBis+=.6;melde('kalt',u,0);return-1}
/* Railgun: laden geht ab 0,3 Sekunden vor Ende der Pause, die Ladung zählt ab dem Ende der Pause. railLos gibt die Ladung 0 bis 1 zurück, -1 heißt: nichts. */
function railAn(u,T){if(u.rq>=0||T<u.railBis-.3)return false;u.rq=Math.max(T,u.railBis);return true}
function railLos(u,T,a){if(u.rq<0)return-1;const q=T<u.railBis?-1:clamp((T-u.rq)/RAIL,0,1);u.rq=-1;if(q<0)return-1;u.railBis=T+RAILCD*(u.turbo?2:1);u.a=a;return q}
/* Der Strahl: trifft alles auf der Ziellinie, auch unter den Schilden der Schildträger */
function railgun(u,a,q){
  const s=sockel(u.seat),x0=s.x+Math.sin(a)*s.l,y0=s.y-Math.cos(a)*s.l,dx=Math.sin(a),dy=-Math.cos(a),d=Math.round(3+5*clamp(q,0,1));
  const auf=(x,y)=>(x-x0)*dx+(y-y0)*dy<0?1e9:Math.abs((x-x0)*dy-(y-y0)*dx);let n=0,ab=0;
  for(const f of g.foe.slice())if(da(f)&&auf(f.x,f.y)<f.r+12){f.hp=0;if(abfang(f,u,99))ab++}
  for(const c of g.kap.slice())if(auf(c.x,c.y)<22)sammle(c,u);
  for(const o of g.stein.slice())if(da(o)&&auf(o.x,o.y)<o.r+8){o.hp=0;brocken(o,u,99)}
  for(const e of g.en.slice()){if(e.tot||!da(e))continue;
    if(e.type==='boss'){let h=0;e.cores.forEach((c,i)=>{if(c>0&&auf(e.x+CORE[i][0]*e.z,e.y+CORE[i][1]*e.z)<28*e.z){h=1;kern(e,i,d)}});if(h){n++;melde('h',e);if(e.cores.every(c=>c<=0))weg(e,u)}continue}
    if(e.type==='kreuzer'){const p=nahKreuzer(e);if(auf(p.x,p.y)<30*e.z){n++;hurt(e,d,p.x,p.y,u,'rail')}continue}
    if(auf(e.x,e.y)<(e.type==='sturz'?28:e.r*.75)*e.z+10){n++;hurt(e,d,e.x,e.y,u,'rail')}}
  u.shots++;g.shots++;if(n||ab){u.hits++;g.hits++}u.rail=Math.max(u.rail,n);g.railMax=Math.max(g.railMax,n);
  melde('rg',u,a,n);if(bild())strahl(u,a,n);return n}
function emp(u){
  if(g.emp>0||g.ev==='ion'||g.aus)return false;g.emp=g.empMax;g.foe=g.foe.filter(b=>b.weg);melde('emp',u);
  for(const e of g.en.slice()){if(e.tot||e.weg)continue;if(e.type==='boss'){e.cores=e.cores.map(c=>c>0?Math.max(1,c-4):c);melde('h',e)}else if(e.type==='kreuzer'){e.hp=Math.max(1,e.hp-8);melde('h',e)}else{if(e.type==='schild')e.aus=4;hurt(e,3,e.x,e.y,u,'emp')}}
  if(bild()){fx.push({k:'emp',x:W/2,y:H-60,l:.8,m:.8});shake=.2;Snd.tone(90,900,.5,'sawtooth',.05);msg('EMP ausgelöst',1200,0)}return true}

/* ---------- Verstärkung aus der fernen Schlacht: einmal pro Runde ---------- */
const HZ=7,flotte=t=>[0,1,2].map(i=>({i,x:lerp(-170-i*70,W+170+i*50,clamp((t-.35*i)/HZ,0,1)),y:H*(.13+i*.08)+Math.sin(t*1.3+i)*8}));
function hilfe(u,auto){
  if(!g.hilfeDa||g.hilfe||g.aus)return false;g.hilfeDa=false;g.hilfe={t:0,u:u||(g.koop?null:g.tu[0]),cd:[.6,.75,.9]};melde('hilfe',u,auto?1:0);
  if(bild()){msg(auto?'Die ferne Schlacht schickt Verstärkung!':'Verstärkung im Anflug!',2400,2);Snd.tone(220,660,.6,'sawtooth',.03);Snd.tone(330,990,.6,'sawtooth',.03,.2)}return true}
function staffel(dt){
  const h=g.hilfe;if(!h)return;h.t+=dt;if(h.t>HZ+1.2){g.hilfe=null;return}
  for(const s of flotte(h.t)){if(s.x<20||s.x>W-20||(h.cd[s.i]-=dt)>0)continue;h.cd[s.i]=.32;
    const l=g.en.filter(e=>!e.tot&&!e.weg&&!e.flucht&&e.x>0&&e.x<W&&e.y>0&&(e.type!=='tarn'||e.sicht>0)&&!schutz(e));if(!l.length)continue;const e=l[Math.floor(g.Rh()*l.length)],p=e.type==='kreuzer'?nahKreuzer(e):e;
    melde('hl',s,p);if(bild()){fx.push({k:'laser',x:s.x+30,y:s.y,x2:p.x,y2:p.y,l:.14,m:.14});Snd.tone(1400,600,.08,'square',.012)}
    hurt(e,2,p.x,p.y,h.u,'hilfe')}}

/* ---------- Wellen ---------- */
/* Welle n zur Saat seed, N: wie viele Gegner im Verhältnis (im Koop mehr). Jeder Eintrag: [Zeit, Art, Kapsel, Saat].
   Ereignis und Asteroiden kommen aus einem eigenen Zufall, so lässt sich prüfen, ob die Welle davor schon eins hatte. */
function plan(n,seed,N=1){
  const R=zufall(misch(seed,n,'w')),q=[],boss=n%10===5?'boss':n%10===0?'kreuzer':null;let ev=null;
  const neu=(z,type)=>q.push([z,type,type!=='boss'&&type!=='kreuzer'&&R()<.08?1+Math.floor(R()*3):0,R.i()]);
  if(boss==='boss'){neu(.6,'boss');for(let i=0;i<Math.round(3*N);i++)neu(4+i*4/N,'scout')}
  else if(boss){neu(.6,'kreuzer');for(let i=0;i<Math.round(2*N);i++)neu(6+i*6/N,'scout')}
  else{const a=Math.round((5+Math.floor(n*1.8+Math.max(0,n-7)*1.1))*N),d=Math.max(.34,1.3-n*.09)/Math.sqrt(N);
    for(let i=0;i<a;i++){const z=i*d+R.r(0,.4),r=R();neu(z,n>1&&r<Math.min(.45,.16+n*.025)?'fighter':n>2&&r>Math.max(.78,.93-n*.014)?'bomber':n>=3&&r>=.45&&r<.5?'sturz':n>=4&&r>=.5&&r<.56?'teiler':n>=5&&r>=.6&&r<.65?'tarn':'scout')}
    if(n>=6)for(let i=0,m=Math.round((n>=14?2:1)*N);i<m;i++)neu(a*d*(m>1?.2+.55*i/(m-1):.3),'schild');
    if(n===3)neu(3,'bomber');if(n===2)neu(2,'fighter');
    const roll=k=>k>=4&&k%5!==0&&zufall(misch(seed,k,'e'))()<.3;
    if(roll(n)&&!roll(n-1)){const E=zufall(misch(seed,n,'e'));E();ev=E.p(q.some(x=>x[1]==='tarn')?['ion','stein']:['ion','nebel','stein']); // kein Nebel, wenn Tarndrohnen kommen
      if(ev==='stein')for(let i=0,m=7+Math.floor(n/2),e=a*d+3;i<m;i++)q.push([E.r(1,e),'stein',0,E.i()])}}
  q.sort((x,y)=>x[0]-y[0]);return{q,ev,boss,tEnde:q.length?q[q.length-1][0]:0}}
function welle(){
  const n=++g.wave,N=g.koop?1+.5*(g.n-1):1,P=plan(n,g.seed,N);
  Object.assign(g,{q:P.q,t:0,wt:0,rest:0,ev:P.ev,boss:P.boss,tEnde:P.tEnde,rueck:false,phase:'kampf',all:P.q.length});
  if(n>=3&&!g.hilfeWeg){g.hilfeDa=true;g.hilfeWeg=true}
  melde('welle',n,P.ev,P.boss);
  if(bild()&&!on){const z=g.tages?` von ${TAGW}`:'';msg(P.boss==='boss'?`Welle ${n}${z}: Träger im Anflug`:P.boss?`Welle ${n}${z}: Schlachtkreuzer im Anflug`:P.ev?`Welle ${n}${z} · ${EVT[P.ev][0]}: ${EVT[P.ev][1]}`:`Welle ${n}${z}`,P.ev?3000:1900,1);
    Snd.tone(330,660,.25,'sawtooth',.03);Snd.tone(440,880,.3,'sawtooth',.03,.16)}}
function stein(s){const R=zufall(s),x=R.r(-30,W+30),o={id:g.nid++,x,y:-30,x0:x,y0:-30,vx:R.r(-40,40)+(W/2-x)*.1,vy:R.r(110,165)*LV[g.lv].v,t0:g.tau,r:R.r(13,24),hp:2,weg:0,f:R.i()};g.stein.push(o);melde('sn',o)}
/* Dauert eine Welle zu lange, ziehen sich die übrigen Gegner zurück. So kann keiner endlos Punkte sammeln. */
function rueckzug(){g.rueck=true;for(const e of g.en)if(!e.weg)e.flucht=1;melde('rueck');if(bild()&&!on)msg(g.boss?'Der Boss zieht sich zurück':'Die Drohnen ziehen sich zurück',2000,1)}
/* Welle geschafft: fallende Kapseln einsammeln, Bonus, „Unberührt“, dann Verbesserung oder Ende des Tages-Einsatzes */
function geschafft(){
  const n=g.wave,m=g.tu.filter(u=>u.aktiv);g.rest=0;for(const c of g.kap.slice())sammle(c,null);
  for(const u of m)punkte(u,50*n);if(!m.length)punkte(null,50*n);
  g.unbW=0;if(!g.wt){const x=Math.round(75*n*LV[g.lv].m);for(const u of m)punkte(u,x);if(!m.length)punkte(null,x);g.unb++;g.unbW=x;melde('unb',x)}
  if(g.tages&&n>=TAGW){for(const u of m)punkte(u,g.hp*20*LV[g.lv].m);ende(true);return}g.phase='laden';melde('laden')}
function ende(sieg){if(g.aus)return;g.aus=true;g.fertig=!!sieg;g.phase='aus';melde('ende',sieg?1:0)}
/* Ein Schritt der Regeln */
function schritt(dt){
  const d=dt*zf();g.uhr+=dt;g.zeit+=dt;g.tau+=d;g.emp=Math.max(0,g.emp-dt);g.zl=Math.max(0,g.zl-dt);if(!g.aus&&g.hp>0)g.hp=Math.min(100,g.hp+g.regen*dt);
  for(const u of g.tu){heizt(u,g.koop?g.uhr-LAG:g.uhr);if(g.uhr>u.comboBis)u.combo=1;if(u.aktiv&&u.feuer&&u.rq<0&&g.uhr>=u.next)feuer(u,g.uhr,u.a)}
  if(g.phase==='kampf'){g.t+=d;while(g.q.length&&g.q[0][0]<=g.t&&(g.en.length<MAXEN||g.q[0][1]==='stein')){const[,ty,kp,s]=g.q.shift();ty==='stein'?stein(s):spawn(ty,kp,s)}
    if(!g.rueck&&!g.demo&&!g.q.length&&g.en.some(e=>!e.weg)&&g.t>g.tEnde+(g.boss?120:90))rueckzug()}
  feinde(d);if(g.aus)return;
  for(const b of g.my){b.l-=dt;if(b.l>0&&kugel(b,dt))b.l=0}g.my=g.my.filter(b=>b.l>0&&b.y>-40&&b.x>-60&&b.x<W+60);
  for(const b of g.foe){if(b.weg)continue;const s=g.tau-b.t0;b.x=b.x0+b.vx*s;b.y=b.y0+b.vy*s+.5*b.gr*s*s;if(b.y>=b.Y){aufprall(b,b.d);if(g.aus)return}}
  for(const c of g.kap){const s=g.uhr-c.t0;c.y=c.y0+55*s;c.x=c.x0+Math.sin(s*2)*6;if(c.y>H-70&&!c.dead){c.dead=1;melde('kw',c,-2)}}
  for(const s of g.stein){if(s.weg)continue;const z=g.tau-s.t0;s.x=s.x0+s.vx*z;s.y=s.y0+s.vy*z;if(s.y>=H-60){aufprall(s,6);if(g.aus)return}}
  if(g.koop){faellig();if(g.aus)return}
  g.foe=g.foe.filter(b=>!b.dead);g.kap=g.kap.filter(c=>!c.dead);g.stein=g.stein.filter(s=>!s.dead);
  staffel(dt);
  if(g.phase==='kampf'&&!g.demo&&!g.q.length&&!g.en.length&&!g.foe.length&&!g.stein.length&&(g.rest+=dt)>1)geschafft()}

/* ---------- Rückblick für den Server: Ein Schuss trifft, was der Schütze gesehen hat ---------- */
const LISTEN=()=>[g.en,g.foe,g.kap,g.stein];
function merke(T){const f=[T];for(const l of LISTEN())for(const o of l)f.push(o,o.x,o.y,o.z||1,o.u||0);g.hist.push(f);while(g.hist.length>2&&g.hist[1][0]<T-.6)g.hist.shift()}
/* Stellt alle auf ihre Orte zur Zeit T. zurueck() setzt alles wieder auf jetzt. */
function damals(){
  const jetzt=new Map();for(const l of LISTEN())for(const o of l)jetzt.set(o,[o.x,o.y,o.z,o.u]);let fi=0;
  const zu=T=>{const h=g.hist;if(!h.length)return;while(fi<h.length-1&&h[fi+1][0]<=T)fi++;const f=h[fi];for(const o of jetzt.keys())o.nix=1;
    for(let i=1;i<f.length;i+=5){const o=f[i];if(jetzt.has(o)){o.nix=0;o.x=f[i+1];o.y=f[i+2];if(o.z!==undefined)o.z=f[i+3];if(o.type==='kreuzer')o.u=f[i+4]}}};
  zu.zurueck=()=>{for(const[o,[x,y,z,u]]of jetzt){o.nix=0;o.x=x;o.y=y;if(z!==undefined)o.z=z;if(o.type==='kreuzer')o.u=u}};return zu}
/* Kugeln bs, abgefeuert zur Sichtzeit Tv: erst durch die Vergangenheit bis jetzt, danach fliegen sie weiter wie alle */
function rueck(bs,Tv){
  const lag=g.uhr-Tv;if(lag<=0||!g.hist.length)return;const zu=damals(),dS=1/40;REW={T:Tv};
  try{for(let s=0;s<lag;s+=dS){REW.T=Tv+s;zu(REW.T);const st=Math.min(dS,lag-s);for(const b of bs)if(b.l>0&&kugel(b,st))b.l=0}}finally{zu.zurueck();REW=null}
  for(const b of bs)b.l-=lag}
function railDamals(u,a,q,Tv){const zu=g.hist.length?damals():null;if(zu){REW={T:Tv};zu(Tv)}try{return railgun(u,a,q)}finally{if(zu){zu.zurueck();REW=null}}}

/* ---------- Verbesserungen ----------
   art: n normal, r Risiko (ab Welle 3, höchstens eine pro Auswahl, jede nur einmal), k Kombo (kommt zuerst), s stapelbar (bis Stufe 5, füllt auf).
   b: gilt für die gemeinsame Basis statt fürs eigene Geschütz. Im Koop merkt sich jedes Geschütz trotzdem, was es selbst genommen hat (für die Kombos). */
const M=(id,art,b,name,text,ok,an,icon)=>({id,art,b,name,text,ok,an,icon}),lv=(u,id)=>u.mods[id]||0,lb=id=>g.mods[id]||0;
const MOD=[
  M('twin','n',0,'Doppelrohr','Zwei Schüsse auf einmal',u=>!u.twin,u=>{u.twin=1},'M7 20V5M17 20V5M4 5h6M14 5h6'),
  M('cool','n',0,'Kühlrippen','Das Rohr erhitzt sich 30 % langsamer',u=>lv(u,'cool')<3,u=>{u.heatK*=.7},'M12 3v18M4 7l16 10M20 7L4 17'),
  M('fast','n',0,'Schnellfeuer','22 % mehr Schüsse pro Sekunde',u=>lv(u,'fast')<2,u=>{u.rate*=1.22},'M4 6l7 6-7 6M12 6l7 6-7 6'),
  M('dmg','n',0,'Fokuslinse','Jeder Schuss macht 1 Schaden mehr',u=>lv(u,'dmg')<2,u=>{u.dmg++},'M12 7a5 5 0 1 0 .01 0M12 1v4M12 19v4M1 12h4M19 12h4'),
  M('burst','n',0,'Splitter','Abschüsse beschädigen Gegner daneben',u=>!u.burst,u=>{u.burst=1},'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M19 19l-4-4M19 5l-4 4M5 19l4-4'),
  M('fix','n',1,'Reparatur','Schild sofort um 45 aufladen',()=>g.hp<85,()=>{g.hp=Math.min(100,g.hp+45)},'M12 4v16M4 12h16'),
  M('jam','n',1,'Störsender','Feindliche Schüsse fliegen 25 % langsamer',()=>g.slow>.5,()=>{g.slow*=.75},'M3 12h4l2-7 4 14 3-10 2 3h3'),
  M('emp','n',1,'EMP-Spule','Der EMP lädt 35 % schneller',()=>g.empMax>6,()=>{g.empMax*=.65},'M13 2L5 14h6l-1 8 9-13h-6z'),
  M('regen','n',1,'Generator','Der Schild lädt sich langsam von selbst auf',()=>g.regen<1.8,()=>{g.regen+=.9},'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'),
  M('over','r',0,'Überladung','2 Schaden mehr pro Schuss. Dafür heizt das Rohr doppelt so schnell.',u=>!u.over,u=>{u.over=1;u.dmg+=2},'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 3 2 0-2-1-4 0-6z'),
  M('glas','r',0,'Glaskanone','1 Schaden mehr pro Schuss. Dafür dauert Überhitzen doppelt so lang.',u=>!u.glas,u=>{u.glas=1;u.dmg++},'M12 3 20 10 12 21 4 10zM12 3v6l-3 3 4 3-1 6'),
  M('turbo','r',0,'Turbolader','40 % mehr Schüsse pro Sekunde. Dafür lädt die Railgun doppelt so lang nach.',u=>!u.turbo,u=>{u.turbo=1;u.rate*=1.4},'M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 10c0-4 1-7 4-7 2 0 2 3 0 5M14 12c4 0 7 1 7 4 0 2-3 2-5 0M12 14c0 4-1 7-4 7-2 0-2-3 0-5M10 12c-4 0-7-1-7-4 0-2 3-2 5 0'),
  M('gatling','k',0,'Gatling','Doppelrohr und Schnellfeuer werden eins: Das Rohr dreht beim Feuern bis aufs Doppelte hoch und heizt 25 % weniger.',u=>!!u.twin&&lv(u,'fast')>0&&!u.gatling,u=>{u.gatling=1;g.gatling++},'M5 9h14M5 12h14M5 15h14M3 7v10M21 7v10'),
  M('kette','k',0,'Kettenblitz','Splitter und deine EMP-Spule werden eins: Jeder Abschuss springt auf zwei Drohnen in der Nähe über.',u=>!!u.burst&&lv(u,'emp')>0&&!u.kette,u=>{u.kette=1},'M4 4l6 6-3 2 7 8M14 20l1-6 3 1 2-7'),
  M('stoer','k',0,'Störfokus','Fokuslinse und dein Störsender werden eins: Deine Schüsse gehen durch die Schilde der Schildträger.',u=>lv(u,'dmg')>0&&lv(u,'jam')>0&&!u.stoer,u=>{u.stoer=1},'M12 3a9 9 0 0 1 0 18M9 12h12M17 8l4 4-4 4'),
  M('zelle','s',1,'Verstärkte Zellen','Treffer am Schild machen 10 % weniger Schaden',()=>lb('zelle')<5,()=>{g.schildK*=.9},'M4 7h14v10H4zM18 10h2v4h-2M8 7v10M12 7v10'),
  M('mech','s',0,'Feinmechanik','6 % mehr Schüsse pro Sekunde',u=>lv(u,'mech')<5,u=>{u.rate*=1.06},'M15 3a5 5 0 0 0-4 7l-8 8 3 3 8-8a5 5 0 0 0 7-4l-3 3-3-1-1-3z'),
  M('kond','s',1,'Kondensator','Der EMP lädt 8 % schneller',()=>lb('kond')<5,()=>{g.empMax*=.92},'M2 12h8M14 12h8M10 5v14M14 5v14'),
  M('ziel','s',0,'Zielrechner','Deine Kombo hält 0,6 Sekunden länger',u=>lv(u,'ziel')<5,u=>{u.kz++},'M12 4a8 8 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0M12 1v6M12 17v6M1 12h6M17 12h6'),
  M('kuehl','s',0,'Kühlmittel','Das Rohr erhitzt sich 8 % langsamer',u=>lv(u,'kuehl')<5,u=>{u.heatK*=.92},'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z')];
const MODI=Object.fromEntries(MOD.map(m=>[m.id,m]));
/* Stufe, die eine Karte gerade hätte (für „Stufe n/5“) */
const stufe=(u,m)=>(m.b?lb(m.id):lv(u,m.id))+1;
/* Auswahl für Geschütz u. ohne: Basis-Verbesserungen, die im Koop schon ein anderer angeboten bekommt. Gleiche Saat, gleiche Karten. */
function angebot(u,ohne){
  const R=zufall(misch(g.seed,g.wave,'l',u.seat)),frei=m=>m.ok(u)&&!(m.b&&ohne&&ohne.has(m.id));
  const mische=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l},art=a=>mische(MOD.filter(m=>m.art===a&&frei(m)));
  const k=art('k'),n=art('n'),r=g.wave>=3?art('r'):[],s=art('s'),l=k.slice(0,1);
  if(r.length&&R()<.4)l.push(r[0]);for(const m of n)if(l.length<3)l.push(m);for(const m of s)if(l.length<3)l.push(m);
  if(ohne)for(const m of l)if(m.b)ohne.add(m.id);return l.map(m=>m.id)}
/* Karte id für Geschütz u nehmen. Geht sie nicht mehr (im Koop hat vielleicht ein anderer schneller gewählt), gibt es 300 Punkte. */
function nimm(u,id){
  const m=MODI[id];if(!m||!m.ok(u)){punkte(u,300);return false}
  m.an(u);u.mods[id]=lv(u,id)+1;if(m.b)g.mods[id]=lb(id)+1;return true}
/* Was in Welle n kommt, für die Vorschau beim Verbessern */
function vorschau(n){
  const P=plan(n,g.seed,g.koop?1+.5*(g.n-1):1);if(P.boss)return P.boss==='boss'?'Ein Träger mit Begleitschutz':'Ein Schlachtkreuzer mit Begleitschutz';
  const z={};for(const[,ty]of P.q)if(ty!=='stein')z[ty]=(z[ty]||0)+1;const neu=['schild','sturz','teiler','tarn','bomber'].filter(x=>z[x]).map(x=>ART[x][2]);
  return`${Object.values(z).reduce((a,b)=>a+b,0)} Gegner${neu.length?', dabei '+neu.join(', '):''}${P.ev?'. '+EVT[P.ev][0]+': '+EVT[P.ev][1]:''}`}

/* ---------- Allein spielen und Tages-Einsatz ---------- */
/* Uhr der Seite, nach der Uhr des Servers gestellt (wenn er erreichbar war). Daraus der Berliner Tag. */
const uhrJetzt=()=>window.Konto&&Konto.jetzt?Konto.jetzt():Date.now(),heute=()=>ERFOLGE.tag(uhrJetzt()),tagNr=d=>ERFOLGE.nr(d);
/* Stand des Tages-Einsatzes: mit Konto die Werte vom Server, sonst die aus diesem Browser */
/* Der Browser zählt jede Runde sofort mit, der Server erst, wenn sie angekommen ist. Darum gilt jeweils der bessere Wert. */
function tagStand(){
  const k=window.Konto&&Konto.werte&&Konto.werte('bf'),l=S.erf&&S.erf.bf&&S.erf.bf.w||{},h=tagNr(heute()),c={heute:h,frei:k&&Konto.frei?Konto.frei():null};
  const je=w=>({serie:ERFOLGE.wert('bf','serie',w,c),gesichert:w.serieTag===h,fertig:w.tagF===h,best:w.tagD===h?w.tagP||0:0}),a=je(l),b=k?je(k):a;
  return{serie:Math.max(a.serie,b.serie),gesichert:a.gesichert||b.gesichert,fertig:a.fertig||b.fertig,best:Math.max(a.best,b.best),konto:!!(window.Konto&&Konto.name&&Konto.name())}} // konto: angemeldet, auch ohne Battlefront-Werte
const rest=()=>{const m=Math.max(0,Math.floor(ERFOLGE.rest(uhrJetzt())/60000)),h=Math.floor(m/60);return`Noch ${h?h+' Std. ':''}${m%60} Min. bis 0 Uhr`};
const tage=n=>n===1?'1 Tag':n+' Tage';
function tagPanel(){
  const T=tagStand();
  return`<section class="tagp"><h3>Tages-Einsatz</h3><p>${TAGW} Wellen auf Veteran, heute für alle gleich. Spiel jeden Tag mindestens bis Welle 2, dann wächst deine Serie.</p>
  <dl><div><dt>Serie</dt><dd>${tage(T.serie)}</dd></div><div><dt>Heute</dt><dd>${T.fertig?'geschafft':T.gesichert?'gesichert':'offen'}</dd></div><div><dt>Bestes heute</dt><dd>${T.best?num(T.best):'–'}</dd></div></dl>
  <p class="klein" id="bfRest">${rest()}</p><button class="btn" data-act="tag">Tages-Einsatz starten</button></section>`}
const meinTu=()=>on?on.u:g&&g.tu[0];
/* Neue Runde. art: 'tag' für den Tages-Einsatz, 'koop' wenn der Server sie gestartet hat */
function start(art){
  rail=null;fire=false;fx=[];tx=[];msgLeer();
  if(art==='koop'){resize();hudZeigen(true);return}
  on=null;const tages=art==='tag',tag=tages?heute():null,seed=tages?misch('bf-tag-'+tag):frisch();
  if(window.Konto)Konto.start('bf',tages);
  g=neuG({lv:tages?1:S.lvl.bf,seed,tages,fest:tages,tag,Rh:zufall(misch(seed,'h'))});g.tu=[neuTu(0,{touch:ST.touch})];
  resize();welle();hudZeigen(true)}
/* Was eine Runde für Konto und Erfolge meldet. ab: abgebrochen */
const bericht=(G,u,ab)=>({zeit:Math.round(G.zeit),lv:G.lv,welle:G.wave,punkte:u.score,abschuesse:u.kills,schuesse:u.shots,treffer:u.hits,traeger:G.traeger,kreuzer:G.kreuzer,rail:u.rail,kapseln:u.kap,unb:G.unb,gatling:u.gatling?1:0,
  tages:G.tages?1:0,tag:G.tag,fertig:G.fertig?1:0,ab:ab?1:0});
function melden(ab){
  if(!g||g.demo||g.koop||g.gemeldet)return;g.gemeldet=true;const u=g.tu[0],r=S.rec.bf=S.rec.bf||{score:0,wave:0,kills:0,shots:0,hits:0,runs:0};
  r.score=Math.max(r.score,u.score);r.wave=Math.max(r.wave,g.wave);r.kills+=u.kills;r.shots+=u.shots;r.hits+=u.hits;r.runs++;save();
  if(window.Konto)Konto.lauf('bf',bericht(g,u,ab));report()} // erst eintragen, dann den Bericht zeigen (Serie, Bestes heute)
/* Wer mitten im Spiel geht, dessen Runde zählt ab Welle 2 trotzdem (wichtig für die Serie) */
function quit(){if(g&&!g.demo&&!g.koop&&!g.aus&&g.wave>=2)melden(true)}
function fertig(){
  const u=g.tu[0],r=S.rec.bf,alt=r?r.score:0,T0=g.tages?tagStand():null;melden(false);const T=g.tages?tagStand():null,neu=!g.tages&&u.score>alt,sieg=g.fertig;
  boom(W/2,H-60,sieg?1.4:2.4,sieg?24:50);Snd.noise(1.4,.14,420);if(sieg){Snd.ok();Snd.tone(523,1046,.5,'sawtooth',.03,.15)}fire=false;rail=null;
  const res=`<dl class="res"><div><dt>Punkte</dt><dd>${num(u.score)}</dd></div><div><dt>Welle</dt><dd>${g.wave}${g.tages?' von '+TAGW:''}</dd></div><div><dt>Abschüsse</dt><dd>${u.kills}</dd></div><div><dt>Trefferquote</dt><dd>${u.shots?Math.round(u.hits/u.shots*100):0} %</dd></div>${g.unb?`<div><dt>Unberührte Wellen</dt><dd>${g.unb}</dd></div>`:''}${g.tages?`<div><dt>Serie</dt><dd>${tage(T.serie)}</dd></div>`:''}</dl>`;
  const txt=g.tages?`${sieg?`Alle ${TAGW} Wellen gehalten.`:g.wave>=2?`Bis Welle ${g.wave} gehalten.`:'Welle 1 nicht geschafft, die Serie zählt erst ab Welle 2.'}${T.gesichert&&!T0.gesichert?' Deine Serie für heute ist gesichert.':''}${T.best===u.score&&u.score>0?' Dein bestes Ergebnis heute.':''}`
    :neu?'Neuer Rekord!':`Dein Rekord: ${num(Math.max(alt,u.score))} Punkte`;
  over(`<div class="box"><h2>${g.tages?sieg?'Tages-Einsatz geschafft':'Tages-Einsatz vorbei':'Stellung verloren'}</h2><p>${txt}</p>${res}${g.tages?`<p class="klein">${T.konto?'Die Tages-Bestenliste wird alle 5 Minuten neu berechnet.':'Mit Konto kommst du auch in die Tages-Bestenliste.'}</p>`:''}<div class="stack row"><button class="btn" data-act="${g.tages?'tag':'start'}">Nochmal</button><button class="btn alt" data-act="menu">Zum Menü</button></div></div>`);
  g.demo=true} // danach fliegen die übrigen Drohnen im Hintergrund weiter
function report(){const r=S.rec.bf,T=tagStand();put('bfr-s',r?num(r.score):'0');put('bfr-w',r?r.wave:'0');put('bfr-k',r?num(r.kills):'0');put('bfr-h',r&&r.shots?Math.round(r.hits/r.shots*100)+' %':'0 %');put('bfr-t',tage(T.serie));put('bfr-b',T.best?num(T.best):'–')}

/* ---------- Verbesserung wählen ---------- */
let offer=[];
const TAGN={k:'Kombo',r:'Risiko'};
const karte=(u,id,i)=>{const m=MODI[id],z=m.art==='s'?`Stufe ${stufe(u,m)}/5`:TAGN[m.art]||'';return`<button class="card ${m.art}" data-act="mod" data-i="${i}">${z?`<em>${z}</em>`:''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${m.icon}"/></svg><b>${m.name}</b><span>${m.text}</span></button>`};
function shop(){
  const u=g.tu[0];g.phase='wahl';offer=angebot(u);if(!offer.length){punkte(u,300);welle();return}
  hudZeigen();setMode('pick');
  menu(`<div class="box wide"><h2>Welle ${g.wave}${g.tages?' von '+TAGW:''} überstanden</h2>${g.unbW?`<p class="unb">Unberührt! +${num(g.unbW)} Punkte</p>`:''}<p>Wähl eine Verbesserung. Als Nächstes: ${vorschau(g.wave+1)}.</p><div class="cards">${offer.map((id,i)=>karte(u,id,i)).join('')}</div></div>`);
  $('menu').querySelector('.card').focus({preventScroll:true})}
function take(i){const id=offer[i];if(!id||!g||g.phase!=='wahl')return;offer=[];nimm(g.tu[0],id);Snd.ok();setMode('play');$('cv').focus({preventScroll:true});welle();if(g.tages&&g.wave===2)msg('Serie für heute gesichert',2400,1)}

/* ---------- Ablauf allein ---------- */
function effekte(dt){
  for(const f of fx){f.l-=dt;if(f.k==='bit'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=260*dt;f.a+=dt*5}}fx=fx.filter(f=>f.l>0);
  for(const x of tx){x.l-=dt;x.y-=34*dt}tx=tx.filter(x=>x.l>0)}
function zielen(dt){const d=dir();if(d.x||d.y){aim.x=clamp(aim.x+d.x*560*dt,10,W-10);aim.y=clamp(aim.y+d.y*560*dt,10,H-110)}}
function update(dt){
  t+=dt;shake=Math.max(0,shake-dt);msgSchritt(dt);
  if(on){koop(dt);return}
  if(!g||g.demo)return;zielen(dt);
  const u=g.tu[0];u.a=winkel(sockel(0),aim.x,aim.y);u.feuer=(fire||ST.keys.has('Space'))&&!rail;
  schritt(dt);effekte(dt);
  if(g.aus){fertig();return}
  if(g.phase==='laden'){shop();return}
  hudZeigen()}
/* ---------- Anzeigen ---------- */
let hudS='';
function hudZeigen(neu){
  const G=on?on.g:g,u=meinTu();if(!G||!u||!$('bfW'))return;const T=G.uhr,w=G.wave,boss=G.en.find(e=>e.type==='boss'||e.type==='kreuzer');
  const noch=on?on.noch:G.q.filter(x=>x[1]!=='stein').length+G.en.filter(e=>!e.weg).length;
  put('bfW',w?`Welle ${w}${G.tages?'/'+TAGW:''}`:'Welle 1');put('bfN',noch===1?'1 Gegner':noch+' Gegner');put('bfS',num(u.score));put('bfC','×'+Math.floor(u.combo));
  if(on)put('bfT',`Team ${num(on.team)}`);
  const ef=[];if(T<u.dreiBis)ef.push(`Dreifachschuss ${Math.ceil(u.dreiBis-T)} s`);if(G.zl>0)ef.push(`Zeitlupe ${Math.ceil(G.zl)} s`);if(G.ev&&G.phase==='kampf')ef.push(EVT[G.ev][0]);
  const s=ef.join(' · ');if(s!==hudS){hudS=s;put('bfFx',s)}
  const bb=$('bfBoss');if(bb){if(!!boss===bb.hidden||neu){bb.hidden=!boss;if(boss)put('bfBn',ART[boss.type][2])}
    if(boss){const v=boss.type==='boss'?boss.cores.reduce((a,c)=>a+Math.max(0,c),0)/(boss.cm*3):boss.hp/boss.hm;bb.style.setProperty('--v',clamp(v,0,1)*100+'%');bb.classList.toggle('wild',!!(boss.wild||boss.offen))}}
  const cells=$('bfH').children,n=Math.ceil(G.hp/100*cells.length);if(hudZeigen.n!==n||neu){hudZeigen.n=n;[...cells].forEach((c,i)=>c.className=i<n?'on':'');$('bfH').dataset.low=n<4}
  const h=$('bfHeat'),hot=u.hotBis>T;h.classList.toggle('hot',hot);h.style.setProperty('--h',hot?clamp(1-(u.hotBis-T)/HOT(u),0,1):u.heat);h.classList.toggle('boost',T<u.boostBis);
  const r=$('bfR'),cd=RAILCD*(u.turbo?2:1),bereit=T>=u.railBis;r.style.setProperty('--c',bereit?1:clamp(1-(u.railBis-T)/cd,0,1));r.classList.toggle('ready',bereit&&u.rq<0);
  r.classList.toggle('lade',u.rq>=0);r.classList.toggle('scharf',!!rail&&rail.scharf);
  const e=$('bfE'),ion=G.ev==='ion'&&G.phase==='kampf';e.style.setProperty('--c',ion?0:1-G.emp/G.empMax);e.classList.toggle('ready',!G.emp&&!ion);e.classList.toggle('ion',ion);
  if(ion!==hudZeigen.ion||neu){hudZeigen.ion=ion;e.innerHTML=ion?'EMP<small>gestört</small>':`EMP${ST.touch?'':' <kbd>E</kbd>'}`}
  const v=$('bfV'),da=on?on.hilfeDa:G.hilfeDa&&!G.hilfe;if(v.hidden===da)v.hidden=!da;if(on&&da)put('bfVn',on.hilfeN?`${on.hilfeN}/2`:'')}

/* ---------- Bedienung ---------- */
/* rail: Railgun wird gerade bedient. scharf: am Handy getippt, der nächste Druck aufs Spielfeld lädt. lade: lädt gerade. */
function kuehlen(){
  const u=meinTu(),G=on?on.g:g;if(!u||!G||ST.mode!=='play'||G.aus)return;const T=on?Netz.zeit():G.uhr,r=kuehl(u,T);if(!r)return;
  if(on)Netz.sag(['k',Math.round(T*1000)]);
  if(r>0){msg('Perfekt gekühlt: 4 Sekunden Dauerfeuer',1600,2);Snd.ok()}else{msg('Daneben',1200,2);Snd.tone(200,90,.2,'square',.05)}}
function empLos(){
  const G=on?on.g:g;if(!G||ST.mode!=='play'||G.aus)return;
  if(G.ev==='ion'&&G.phase==='kampf'){msg('Der Ionensturm stört den EMP',1300,1);Snd.tone(140,90,.2,'square',.04);return}
  if(on){if(!G.emp)Netz.sag(['e']);return}emp(g.tu[0])}
function hilfeLos(){
  const G=on?on.g:g;if(!G||ST.mode!=='play'||G.aus)return;
  if(on){if(on.hilfeDa)Netz.sag(['v']);return}hilfe(g.tu[0],false)}
function railAuf(q){ // laden beginnen. q: Q-Taste, Knopf oder Tipp aufs Spielfeld
  const u=meinTu(),G=on?on.g:g;if(!u||!G||G.aus||ST.mode!=='play'||u.rq>=0)return;const T=on?Netz.zeit():G.uhr;
  if(!railAn(u,T)){msg('Railgun lädt noch nach',900,0);return}
  rail={lade:true,quelle:q||'q'};fire=false;if(on)Netz.sag(['rs',Math.round(T*1000)]);Snd.tone(180,760,RAIL,'sine',.03)}
function railZu(abbruch){ // loslassen: feuern
  const u=meinTu(),G=on?on.g:g;rail=null;if(!u||!G||u.rq<0)return;
  if(abbruch){u.rq=-1;if(on)Netz.sag(['rx']);return}
  const T=on?Netz.zeit():G.uhr,a=winkel(sockel(u.seat),aim.x,aim.y),q=railLos(u,T,a);if(q<0){if(on)Netz.sag(['rx']);return}
  shake=Math.max(shake,.15);Snd.noise(.25,.1,3000);Snd.tone(1600,200,.35,'sawtooth',.04);
  if(on){Netz.sag(['r',Math.round(a*1000),Math.round(T*1000)]);strahl(u,a,-1);return}
  railgun(u,a,q)}
const toW=(x,y)=>{aim.x=clamp(x/k-ox,10,W-10);aim.y=clamp(y/k-oy-(ST.touch?46:0),10,H-110)};

/* ---------- Bild ---------- */
function boom(x,y,s,n=12){
  if(calm)n=Math.min(n,6);fx.push({k:'ring',x,y,l:.45,m:.45,s:70*s});fx.push({k:'fire',x,y,l:.32,m:.32,s:46*s});
  for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(60,260)*s;fx.push({k:'bit',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,l:rnd(.4,1),m:1,s:rnd(2,6)*s,c:pick(['#ffb27a','#ff6a2d','#4a626a','#cfe6e6']),a:rnd(0,6)})}}
/* Strahl der Railgun. n: wie viele getroffen (-1: steht noch nicht fest) */
function strahl(u,a,n){const s=sockel(u.seat),x=s.x+Math.sin(a)*s.l,y=s.y-Math.cos(a)*s.l;fx.push({k:'rail',x,y,x2:x+Math.sin(a)*1500,y2:y-Math.cos(a)*1500,l:.38,m:.38,c:FARBE[u.seat]});
  if(n>=3&&u===meinTu())msg(`Railgun: ${n} auf einen Streich`,1400,0)}
const FARBE=['#4fd8e8','#ffb27a','#c7b3ff'],SITZ=['Mitte','Bunker links','Bunker rechts'];
const sichtbar=e=>e.type!=='tarn'||e.sicht>0;
function ship(c,e){
  const s=SHIP[e.type],v=sichtbar(e),al=e.type==='fighter'?clamp(e.z*1.6,.35,1):v?1:.08+(calm?0:.05*Math.sin(t*7+e.p));
  c.save();c.translate(e.x,e.y);c.scale(e.z,e.z);c.rotate(e.a||0);
  s.p.forEach(([p,col],i)=>{if(!i){c.globalAlpha=(v?1:.6)*(.55+(calm?.2:Math.sin(t*40+e.p)*.35));c.fillStyle=col;c.fill(p);return}c.globalAlpha=al;c.fillStyle=e.hit>0&&v?'#fff':col;c.fill(p)});c.globalAlpha=1;
  if(e.type==='boss'){CORE.forEach(([x,y],i)=>{const an=e.cores[i]>0;c.fillStyle='#0c161b';c.beginPath();c.arc(x,y,24,0,TAU);c.fill();c.fillStyle=an?'#ff6a2d':'#2b3a41';c.beginPath();c.arc(x,y,an?16+(calm?0:Math.sin(t*6+i)*2):14,0,TAU);c.fill();if(an){c.fillStyle='#ffe3d0';c.beginPath();c.arc(x,y,7,0,TAU);c.fill()}});
    for(const[x,y]of HANGAR){c.fillStyle=e.offen?'#ffb27a':'#22333a';c.globalAlpha=e.offen?.65+(calm?0:.3*Math.sin(t*9)):1;c.fillRect(x-18,y-5,36,11);c.globalAlpha=1}}
  if(e.type==='kreuzer'){const x=e.u*150,y=30,r=13+(calm?0:Math.sin(t*7)*2);c.fillStyle='#0c161b';c.beginPath();c.arc(x,y,22,0,TAU);c.fill();c.fillStyle=e.wild?'#ff4a2d':'#ffb27a';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.fillStyle='#fff3e2';c.beginPath();c.arc(x,y,5,0,TAU);c.fill();
    if(e.lade>0){const q=1-e.lade/2;c.fillStyle='#ff6a2d';c.globalAlpha=.35+.5*q;c.beginPath();c.arc(0,44,10+q*16,0,TAU);c.fill();c.globalAlpha=1}}
  if(v&&e.hp<e.hm&&e.type!=='boss'&&e.type!=='kreuzer'){c.fillStyle='#0008';c.fillRect(-30,-e.r*.8-12,60,5);c.fillStyle='#ff6a2d';c.fillRect(-30,-e.r*.8-12,60*Math.max(0,e.hp)/e.hm,5)}
  c.restore()}
/* Schildträger: goldene Linien zu allen Drohnen, die er gerade schützt */
function schilde(c,G){
  for(const s of G.en){if(s.type!=='schild'||s.aus>0||s.tot)continue;const l=G.en.filter(o=>o!==s&&o.type!=='schild'&&o.type!=='boss'&&o.type!=='kreuzer'&&sichtbar(o)&&Math.hypot(o.x-s.x,o.y-s.y)<SCHUTZ);if(!l.length)continue;
    c.strokeStyle='#ffd36b';c.lineWidth=1.6;c.globalAlpha=.55;c.setLineDash([5,6]);c.beginPath();for(const o of l){c.moveTo(s.x,s.y-14*s.z);c.lineTo(o.x,o.y)}c.stroke();c.setLineDash([]);
    c.globalAlpha=.32+(calm?0:.1*Math.sin(t*5));c.lineWidth=2;for(const o of l){c.beginPath();c.arc(o.x,o.y,o.r*o.z*.9,Math.PI*1.05,Math.PI*1.95);c.stroke()}c.globalAlpha=1}}
function kapsel(c,o){const[,col,ch]=KAP[o.k];c.save();c.translate(o.x,o.y);c.rotate(calm?0:Math.sin(t*3+o.id)*.2);c.fillStyle=col;c.globalAlpha=.25+(calm?0:.15*Math.sin(t*6));c.beginPath();c.arc(0,0,22,0,TAU);c.fill();c.globalAlpha=1;
  c.fillStyle='#0c1f26';c.strokeStyle=col;c.lineWidth=2.5;c.beginPath();c.moveTo(-9,-14);c.lineTo(9,-14);c.lineTo(16,0);c.lineTo(9,14);c.lineTo(-9,14);c.lineTo(-16,0);c.closePath();c.fill();c.stroke();
  c.fillStyle=col;c.font='600 15px '+F;c.textAlign='center';c.textBaseline='middle';c.fillText(ch,0,1);c.restore()}
function brocken2(c,o){
  if(!o.form){const R=zufall(o.f||1);o.form=Array.from({length:9},()=>R.r(.72,1.1))}
  c.save();c.translate(o.x,o.y);c.rotate((o.f%7)+t*.8);c.fillStyle='#5b4a42';c.beginPath();o.form.forEach((q,i)=>{const a=i/9*TAU;c.lineTo(Math.cos(a)*o.r*q,Math.sin(a)*o.r*q)});c.closePath();c.fill();
  c.fillStyle='#8a7262';c.beginPath();c.arc(-o.r*.25,-o.r*.2,o.r*.28,0,TAU);c.fill();c.fillStyle='#ff9a5c';c.globalAlpha=.5;c.beginPath();c.arc(0,-o.r*1.05,o.r*.5,0,Math.PI);c.fill();c.globalAlpha=1;c.restore()}
/* Ein Geschütz. Sitz 0 ist das große in der Mitte, 1 und 2 stehen auf den Bunkern. */
function turm(c,u,G,ich){
  const s=sockel(u.seat),T=G.uhr,hot=u.hotBis>T?1:u.heat,col=`rgb(${lerp(110,255,hot)},${lerp(140,96,hot)},${lerp(148,40,hot)})`;
  c.save();c.translate(s.x,s.y);c.rotate(u.a);
  if(u.seat===0){c.fillStyle='#5a727a';c.fillRect(-15,-84,11,78);c.fillRect(4,-84,11,78);c.fillStyle='#26383f';c.fillRect(-7,-84,3,78);c.fillRect(12,-84,3,78);c.fillStyle='#93aab0';c.fillRect(-19,-58,38,9);c.fillStyle=col;c.fillRect(-17,-92,15,15);c.fillRect(2,-92,15,15);
    if(u.gatling){c.fillStyle='#22333a';c.fillRect(-19,-70+(calm?0:(t*60%6)),38,4)}}
  else{c.fillStyle='#5a727a';c.fillRect(-6,-56,12,52);c.fillStyle='#26383f';c.fillRect(-2,-56,4,52);c.fillStyle=col;c.fillRect(-8,-62,16,11)}
  c.restore();
  if(u.seat===0){c.fillStyle='#5a727a';c.fill(P2(`M${s.x-58} ${H}l8-40 22-26h56l22 26 8 40z`));c.fillStyle='#22333a';c.fill(P2(`M${s.x+58} ${H}l-8-40-22-26h-22l10 66z`));c.fillStyle='#d5e6e8';c.fill(P2(`M${s.x-28} ${H-66}h56l4 5h-64z`));c.fillStyle=on?FARBE[0]:'#ff6a2d';c.fillRect(s.x-16,H-40,20,7)}
  else{c.fillStyle='#4b626a';c.beginPath();c.arc(s.x,s.y+4,15,Math.PI,TAU);c.fill();c.fillStyle=FARBE[u.seat];c.fillRect(s.x-9,s.y,18,4)}
  if(on){const p=on.ps[u.seat];if(p){const y=u.seat===0?H-10:s.y-76; // auf den Bunkern über dem Rohr: unten liegen dort die Anzeigen
    c.font='600 13px '+F;c.textAlign='center';c.fillStyle='#04151b';c.fillText(ich?'Du':p.n,s.x+1,y+1);c.fillStyle=u.aktiv?FARBE[u.seat]:'#8fa3a8';c.fillText(ich?'Du':p.n,s.x,y)}}}
function draw(c){
  const G=on?on.g:g;if(!G||!L.length)return;const px=fest?0:aim.x/W-.5,ion=G.ev==='ion'&&G.phase==='kampf',ich=meinTu();
  c.save();if(shake>0&&!calm)c.translate(rnd(-1,1)*shake*26,rnd(-1,1)*shake*26);c.scale(k,k);
  const img=(i,x,y=0)=>c.drawImage(L[i],x,y,L[i].width/(k*ST.dpr),L[i].height/(k*ST.dpr));
  img(0,0);
  if(ion){c.fillStyle='#6a3cc826';c.fillRect(0,0,VW,VH);if(!calm&&Math.sin(t*2.3)+Math.sin(t*5.1)>1.75){c.strokeStyle='#e2d4ff';c.lineWidth=2;c.globalAlpha=.7;c.beginPath();let x=VW*(.2+.6*((t*.37)%1)),y=0;c.moveTo(x,y);while(y<VH*.55){x+=rnd(-26,26);y+=rnd(18,40);c.lineTo(x,y)}c.stroke();c.globalAlpha=1}}
  /* Ferne Schlacht. Während der Verstärkung fliegen die drei Schiffe vorne mit. */
  if(!G.hilfe){c.fillStyle='#10333c';[[.12,.2,1],[.3,.11,.7],[.5,.17,.55]].forEach(([x,y,s],i)=>{const X=VW*x+Math.sin(t*.06+i)*10,Y=VH*y;c.fill(P2(`M${X-34*s} ${Y}l${18*s}-${7*s}h${30*s}l${22*s} ${6*s}-${14*s} ${7*s}h-${44*s}z`));if(!calm&&Math.sin(t*(2.1+i)+i*3)>.82){c.strokeStyle=i%2?'#ff8a52':'#8ff0ea';c.lineWidth=1.4;c.beginPath();c.moveTo(X+20*s,Y);c.lineTo(X+VW*.12*(i%2?-1:1),Y+18-30*(i%2));c.stroke()}})}
  img(1,fest?-20:-20-px*14);
  c.save();c.translate(ox,oy);
  for(const e of G.en)if(e.type==='sturz'&&e.ph===1){c.strokeStyle='#ff5a1f';c.lineWidth=2;c.globalAlpha=.35+(calm?.2:.3*Math.sin(t*20));c.setLineDash([8,8]);c.beginPath();c.moveTo(e.x,e.y);c.lineTo(e.tx,H-60);c.stroke();c.setLineDash([]);c.globalAlpha=1}
  schilde(c,G);
  G.en.slice().sort((a,b)=>a.z-b.z).forEach(e=>ship(c,e));
  if(G.hilfe)for(const s of flotte(G.hilfe.t)){c.save();c.translate(s.x,s.y);c.scale(.85,.85);SHIP.freund.p.forEach(([p,col],i)=>{c.globalAlpha=i?1:.6+(calm?0:Math.sin(t*40+s.i)*.3);c.fillStyle=col;c.fill(p)});c.restore();c.globalAlpha=1}
  if(G.ev==='nebel'&&G.phase==='kampf'){const f=c.createLinearGradient(0,-oy,0,H*.5);f.addColorStop(0,'#c9e6e4f2');f.addColorStop(.62,'#b4d8d8b8');f.addColorStop(1,'#b4d8d800');c.fillStyle=f;c.fillRect(-ox,-oy,VW,oy+H*.5);
    if(!calm){c.fillStyle='#e8f7f5';c.globalAlpha=.25;for(let i=0;i<4;i++){const x=((t*14+i*260)%(VW+300))-150-ox;c.beginPath();c.ellipse(x,H*(.12+i*.07),180,26,0,0,TAU);c.fill()}c.globalAlpha=1}}
  c.restore();
  img(2,fest?-20:-20-px*26);
  c.save();c.translate(ox,oy);deko(c,fest?0:-px*26);
  for(const o of G.kap)kapsel(c,o);for(const o of G.stein)brocken2(c,o);
  /* Eigene Schüsse, feindliche Schüsse */
  c.lineCap='round';for(const b of G.my){const x=b.x-Math.sin(b.a)*38,y=b.y+Math.cos(b.a)*38;c.strokeStyle=FARBE[b.tu?b.tu.seat:b.s||0];c.lineWidth=7;c.globalAlpha=.55;c.beginPath();c.moveTo(x,y);c.lineTo(b.x,b.y);c.stroke();c.globalAlpha=1;c.strokeStyle='#f2ffff';c.lineWidth=2.6;c.stroke()}
  for(const b of G.foe){if(b.weg)continue;
    if(b.bomb||b.tor){c.save();c.translate(b.x,b.y);c.rotate(t*3);const z=b.tor?1.5:1;c.scale(z,z);c.fillStyle='#22333a';c.fill(P2('M-11-7 0-13 11-7V7L0 13-11 7z'));c.fillStyle=b.tor?'#ff3d1f':'#ff6a2d';c.beginPath();c.arc(0,0,5+(calm?0:Math.sin(t*14)*1.5),0,TAU);c.fill();c.restore()}
    else{const v=Math.hypot(b.vx,b.vy)||1,x=b.x-b.vx/v*20,y=b.y-b.vy/v*20;c.strokeStyle='#ff5a1f';c.lineWidth=8;c.globalAlpha=.5;c.beginPath();c.moveTo(x,y);c.lineTo(b.x,b.y);c.stroke();c.globalAlpha=1;c.strokeStyle='#ffd9c2';c.lineWidth=3;c.stroke()}}
  /* Schild */
  const hp=G.hp/100,rx=Math.min(W*.6,440);c.strokeStyle='#8ff0ea';c.lineWidth=2;c.globalAlpha=.12+.3*hp;c.beginPath();c.ellipse(W/2,H+30,rx,190,0,Math.PI,TAU);c.stroke();c.fillStyle='#8ff0ea';c.globalAlpha=.05*hp;c.fill();c.globalAlpha=1;
  for(const u of G.tu)turm(c,u,G,u===ich);
  for(const f of fx){const u=f.l/f.m;c.globalAlpha=clamp(u*1.4,0,1);
    if(f.k==='ring'){c.strokeStyle='#ffd9c2';c.lineWidth=4*u;c.beginPath();c.arc(f.x,f.y,f.s*(1-u)+6,0,TAU);c.stroke()}
    else if(f.k==='fire'){c.fillStyle='#ff8a3d';c.beginPath();c.arc(f.x,f.y,f.s*(1.2-u*.6),0,TAU);c.fill();c.fillStyle='#fff3e2';c.beginPath();c.arc(f.x,f.y,f.s*.55*u,0,TAU);c.fill()}
    else if(f.k==='bit'){c.save();c.translate(f.x,f.y);c.rotate(f.a);c.fillStyle=f.c;c.fillRect(-f.s,-f.s/2,f.s*2,f.s);c.restore()}
    else if(f.k==='flash'){c.fillStyle='#d9ffff';c.beginPath();c.arc(f.x,f.y,13,0,TAU);c.fill()}
    else if(f.k==='spark'){c.fillStyle='#fff';c.fillRect(f.x-3,f.y-3,6,6)}
    else if(f.k==='shield'){c.strokeStyle='#c9fffb';c.lineWidth=5;c.beginPath();c.ellipse(W/2,H+30,rx,190,0,Math.PI,TAU);c.stroke()}
    else if(f.k==='emp'){c.strokeStyle='#8ff0ea';c.lineWidth=22*u;c.beginPath();c.arc(f.x,f.y,(1-u)*W*.9,0,TAU);c.stroke()}
    else if(f.k==='rail'){c.strokeStyle=f.c;c.lineWidth=18*u;c.globalAlpha=.45*u;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x2,f.y2);c.stroke();c.strokeStyle='#fff';c.lineWidth=4*u;c.globalAlpha=u;c.stroke()}
    else if(f.k==='laser'){c.strokeStyle='#8ff0ea';c.lineWidth=3;c.beginPath();c.moveTo(f.x,f.y);c.lineTo(f.x2,f.y2);c.stroke()}
    else if(f.k==='blitz'){c.strokeStyle='#c7f3ff';c.lineWidth=2.5;c.beginPath();c.moveTo(f.x,f.y);const n=6;for(let i=1;i<n;i++)c.lineTo(lerp(f.x,f.x2,i/n)+(calm?0:rnd(-12,12)),lerp(f.y,f.y2,i/n)+(calm?0:rnd(-12,12)));c.lineTo(f.x2,f.y2);c.stroke()}}
  c.globalAlpha=1;c.font='600 17px '+F;c.textAlign='center';for(const x of tx){c.globalAlpha=clamp(x.l*1.6,0,1);c.fillStyle='#04151b';c.fillText(x.s,x.x+1.5,x.y+1.5);c.fillStyle='#ffe3d0';c.fillText(x.s,x.x,x.y)}c.globalAlpha=1;
  if(ST.mode==='play'&&ich&&!G.demo&&!G.aus){
    const T=G.uhr,hot=ich.hotBis>T;
    if(ich.rq>=0){const s=sockel(ich.seat),a=winkel(s,aim.x,aim.y),q=clamp((T-ich.rq)/RAIL,0,1),x0=s.x+Math.sin(a)*s.l,y0=s.y-Math.cos(a)*s.l,dx=Math.sin(a),dy=-Math.cos(a);
      c.strokeStyle=FARBE[ich.seat];c.lineWidth=1+q*4;c.globalAlpha=.35+.45*q;c.setLineDash(q<1?[10,8]:[]);c.beginPath();c.moveTo(x0,y0);c.lineTo(x0+dx*1500,y0+dy*1500);c.stroke();c.setLineDash([]);c.globalAlpha=1;
      c.strokeStyle='#fff';c.lineWidth=2;for(const e of G.en){if(!sichtbar(e)||e.type==='boss'||e.type==='kreuzer')continue;const d=Math.abs((e.x-x0)*dy-(e.y-y0)*dx);if((e.x-x0)*dx+(e.y-y0)*dy>0&&d<e.r*.75*e.z+10){c.beginPath();c.arc(e.x,e.y,e.r*e.z*.7,0,TAU);c.stroke()}}}
    const r=24+(hot?1:ich.heat)*12;c.save();c.translate(aim.x,aim.y);c.strokeStyle=hot?'#ff6a2d':'#eafffd';c.lineWidth=2;for(let i=0;i<4;i++){c.beginPath();c.arc(0,0,r,i*TAU/4+.35,(i+1)*TAU/4-.35);c.stroke()}c.fillStyle='#eafffd';c.fillRect(-1.5,-1.5,3,3);c.restore();
    const e=G.en.find(e=>e.z>.4&&sichtbar(e)&&e.type!=='boss'&&e.type!=='kreuzer'&&Math.abs(e.x-aim.x)<e.r*e.z+26&&Math.abs(e.y-aim.y)<e.r*e.z+26);
    if(e){const a=e.r*e.z+10,b=a*.72;c.strokeStyle=e.type==='schild'?'#ffd36b':'#ff8a52';c.lineWidth=2;c.beginPath();for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.moveTo(e.x+sx*a,e.y+sy*(b-12));c.lineTo(e.x+sx*a,e.y+sy*b);c.lineTo(e.x+sx*(a-12),e.y+sy*b)}c.stroke()}}
  c.restore();c.restore()}

/* ---------- Koop: so sehen Gegner, Schüsse, Kapseln, Brocken und Geschütze in Nachrichten aus. Server und Browser nutzen dieselben Listen. ---------- */
const R1=v=>Math.round(v),R2=v=>Math.round(v*100)/100,R3=v=>Math.round(v*1000)/1000;
const nE=e=>[e.id,ARTEN.indexOf(e.type),R1(e.x),R1(e.y),R2(e.z),e.hp,e.hm,e.mini?1:0,R1(e.tx||0),e.type==='boss'?e.cores.slice():e.type==='kreuzer'?R2(e.u):0,e.cm||0];
const nF=b=>[b.id,R1(b.x0),R1(b.y0),R1(b.vx),R1(b.vy),R1(b.gr),R3(b.t0),b.bomb?1:b.tor?2:0,R1(b.Y)];
const nK=c=>[c.id,c.k,R1(c.x0),R1(c.y0),R3(c.t0)];
const nS=s=>[s.id,R1(s.x0),R1(s.y0),R1(s.vx),R1(s.vy),R3(s.t0),R1(s.r),s.f];
/* Merkmale eines Gegners als Bits: getroffen, Tarnung sichtbar, Schild aus, Sturz zielt, Sturz stürzt, Kreuzer wütend, Kreuzer lädt, Hangars offen, Rückzug */
const bits=e=>(e.hit>0?1:0)|(e.sicht>0?2:0)|(e.aus>0?4:0)|(e.ph===1&&e.type==='sturz'?8:0)|(e.ph===2&&e.type==='sturz'?16:0)|(e.wild?32:0)|(e.lade>0?64:0)|(e.offen?128:0)|(e.flucht?256:0);
const TUF=['rate','heatK','dmg','twin','burst','gatling','kette','stoer','over','glas','turbo','kz','heat','hotBis','boostBis','dreiBis','railBis','next','rq','score','kills','combo','spin','T','last','shots','hits','rail','kap'];
const tuDaten=u=>[u.seat,u.aktiv?1:0,u.mods,...TUF.map(f=>typeof u[f]==='number'?R3(u[f]):u[f])];
function tuSetze(u,d){if(!Array.isArray(d))return u;u.aktiv=!!d[1];u.mods=d[2]&&typeof d[2]==='object'?d[2]:{};TUF.forEach((f,i)=>{if(typeof d[3+i]==='number')u[f]=d[3+i]});return u}

/* ---------- Koop im Browser: Halle, Trupp, Spiel ---------- */
const CODE=/[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g;
let halleL=null,truppD=null,hMeld='';
function verbinde(zurueck){
  const h={halle:l=>{halleL=Array.isArray(l)?l:[];truppD=null;if(!on)halleZeigen()}, // die Liste der Halle bekommt nur, wer in der Halle ist
    trupp:d=>{truppD=d;hMeld='';if(!on||on.g.aus)truppZeigen()},
    fehler:f=>{hMeld=String(f||'');if(on&&!on.g.aus)return;truppD?truppZeigen():halleZeigen()},
    start:d=>koopStart(d),t:(...a)=>{if(on)schnapp(...a)},shop:(...a)=>{if(on)koopShop(...a)},wahl:l=>{if(on)wartetAuf(l)},tu:d=>{if(on)tuSetze(on.u,d)},
    nein:(s,d)=>{if(!on)return;on.g.my=on.g.my.filter(b=>b.seq!==s);tuSetze(on.u,d)},ende:d=>{if(on)koopEnde(d)},weg:c=>getrennt(c)};
  Netz.auf(zurueck?['hallo',Netz.V,'bf',S.name,'zurueck',zurueck,ST.touch?1:0]:['hallo',Netz.V,'bf',S.name,'halle',ST.touch?1:0],h)}
function getrennt(c){
  if(on&&on.geheim&&!on.g.aus&&!on.zweit&&![4000,4003,1008].includes(c)){on.zweit=true;msg('Verbindung weg, ich versuche es noch einmal …',5000,2);const s=on.geheim;setTimeout(()=>{if(on&&on.zweit)verbinde(s)},900);return}
  on=null;truppD=null;halleL=null;rail=null;Netz.getrennt('bf',c)}
function halleZeigen(){
  if(ST.mode!=='menu')setMode('menu');
  if(!$('bfHl')){menu(`<div class="box small nz bfh"><h2>Koop</h2><p>Bis zu drei halten die Stellung zusammen: einer am Geschütz in der Mitte, zwei auf den Bunkern. Mit jedem Mitspieler kommen mehr Gegner.</p>
    <div class="stack"><button class="btn" data-act="kg">Trupp gründen</button></div>
    <label for="bfCode">Code von Freunden</label><div class="nzc"><input id="bfCode" maxlength="4" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go"><button class="btn alt" data-act="kb">Beitreten</button></div>
    <p id="bfHm" class="nzm" role="alert"></p><h3>Offene Trupps</h3><ul id="bfHl" class="hl"></ul><div class="stack"><button class="btn alt" data-act="menu">Zurück</button></div></div>`);
    const i=$('bfCode');i.oninput=()=>{const v=i.value.toUpperCase().replace(CODE,'').slice(0,4);if(v!==i.value)i.value=v};i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();beitreten()}};if(!ST.touch)i.focus({preventScroll:true})}
  put('bfHm',hMeld);const l=halleL||[];
  $('bfHl').innerHTML=l.length?l.map(x=>`<li><b>${+x[1]||0} von 3</b><span>${LV[x[2]]?LV[x[2]].n:''}</span><button class="btn alt" data-act="kb" data-c="${String(x[0]).replace(CODE,'')}">Beitreten</button></li>`).join(''):'<li class="leer">Gerade ist kein Trupp offen. Gründe einen und gib deinen Freunden den Code.</li>'}
function beitreten(c){const i=$('bfCode'),v=String(c||i&&i.value||'').toUpperCase().replace(CODE,'');if(v.length!==4){hMeld='Der Code hat vier Zeichen.';halleZeigen();if(i)i.focus();return}hMeld='';Netz.sag(['beitreten',v])}
let zaehlT=0;
function truppZeigen(){
  const d=truppD;if(!d||!Array.isArray(d.ps)){halleZeigen();return}if(ST.mode!=='menu')setMode('menu');
  const ich=d.ps.find(p=>p[0]===d.du),an=!!(ich&&ich[3]),chef=d.lf===d.du,a=document.activeElement,fokus=a&&a.dataset&&a.dataset.act?`[data-act="${a.dataset.act}"]`:null;
  d.bis=typeof d.s==='number'?performance.now()/1000+d.s:null;
  menu(`<div class="box small nz raum bft"><h2>Trupp <span class="code">${String(d.c).replace(CODE,'')}</span></h2><p class="nzh">${d.of?'Der Trupp steht in der Liste der Halle. Jeder kann beitreten.':'Nur wer den Code kennt, kann beitreten. Gib ihn deinen Freunden.'}</p>
  <ul>${[0,1,2].map(s=>{const p=d.ps.find(x=>x[0]===s);return p?`<li class="${p[3]?'ok':''}"><i style="background:${FARBE[s]}"></i><b>${Netz.esc(p[1])}</b>${p[2]?'<small>Gast</small>':''}${s===d.du?' (du)':''}<span>${SITZ[s]}, ${p[3]?'bereit':'wartet'}</span>${chef&&s!==d.du?`<button class="btn alt" data-act="kx" data-s="${s}" aria-label="${Netz.esc(p[1])} entfernen">×</button>`:''}</li>`:`<li class="frei"><i style="background:${FARBE[s]}"></i><span>${SITZ[s]}: frei</span></li>`}).join('')}</ul>
  ${seg('Schwierigkeit',LV.map(l=>l.n),S.lvl.bf)}${chef?`<button class="tog" data-act="ko" aria-pressed="${!!d.of}">In der Halle zeigen <b>${d.of?'Ja':'Nein'}</b></button>`:''}
  ${hMeld?`<p class="nzm" role="alert">${Netz.esc(hMeld)}</p>`:''}<p id="nzT" class="nzm" role="status"></p><p class="nzh">Wer bereit ist, schickt seine Schwierigkeit mit. Gespielt wird der Durchschnitt.</p>
  <div class="stack row"><button class="btn" data-act="kr" data-an="${an?0:1}">${an?'Moment noch':'Bereit'}</button><button class="btn alt" data-act="kv">Verlassen</button></div></div>`);
  const f=fokus&&$('menu').querySelector(fokus);if(f)f.focus({preventScroll:true});zaehle()}
function zaehle(){clearTimeout(zaehlT);const d=truppD;if(!d||!$('nzT')||on)return;put('nzT',d.bis===null?d.ps.length<2?'Allein geht es auch. Drück auf Bereit, dann geht es los.':'Drück auf Bereit, dann geht es los.':`Start in ${Math.max(0,Math.ceil(d.bis-performance.now()/1000))} s`);zaehlT=setTimeout(zaehle,200)}

/* ---------- Spiel im Koop: der Server rechnet, der Browser zeigt und sagt voraus ---------- */
function koopStart(d){
  if(!d||!Array.isArray(d.ps))return;clearTimeout(zaehlT);truppD=null;hMeld='';
  const G=neuG({koop:true,fest:true,lv:d.lv,n:d.ps.length,wave:d.w,uhr:d.T,tau:d.tau,hp:d.hp,empMax:d.em,emp:d.e,zl:d.zl,ev:d.ev,boss:d.boss,phase:d.ph,mods:d.bm||{},hilfeDa:!!d.hd});
  const t0=d.zurueck&&on&&on.t0?on.t0:performance.now();
  on={g:G,sitz:d.sitz,geheim:d.geheim,ps:[],ids:new Map(),taus:[[d.T,d.tau]],seq:0,team:d.team||0,noch:d.noch||0,hilfeDa:!!d.hd,hilfeN:0,shop:null,zT:0,za:null,unbW:0,t0};
  for(const[s,n,gast]of d.ps)on.ps[s]={n:String(n),gast:!!gast};
  g=G;G.tu=(d.tu||[]).map(x=>tuSetze(neuTu(x[0]),x));on.u=G.tu.find(u=>u.seat===d.sitz);if(!on.u){on=null;g=null;getrennt(1000);return}on.u.touch=ST.touch;
  for(const e of d.en||[])neuFeind(e,d.T);for(const b of d.foe||[])neuSchuss(b);for(const c of d.kap||[])neuKapsel(c);for(const s of d.st||[])neuStein(s);
  if(d.hi)G.hilfe={t:0,T0:d.hi};fx=[];tx=[];
  if(ST.mode==='play'&&$('bfW'))start('koop');else play('koop');
  if(G.phase==='wahl'&&d.shop)koopShop(...d.shop);msg(d.zurueck?'Wieder verbunden':`Koop: du bist ${['in der Mitte','auf dem linken Bunker','auf dem rechten Bunker'][d.sitz]}`,2200,2)}
const tauBei=T=>{const l=on.taus;let i=l.length-1;while(i>0&&l[i][0]>T)i--;const a=l[i],b=l[i+1];if(!b)return a[1]+(T-a[0])*(on.g.zl>0?.4:1);return lerp(a[1],b[1],clamp((T-a[0])/(b[0]-a[0]||1),0,1))};
function neuFeind(a,T){
  const[id,ti,x,y,z,hp,hm,mini,tX,xx,cm]=a,type=ARTEN[ti];if(!type||on.ids.has(id))return;
  const e={id,type,x,y,z,a:0,hp,hm,r:SHIP[type].r,p:rnd(0,9),hit:0,sicht:0,aus:0,ph:0,fl:0,mini,tx:tX,sa:0,cm,u:0,cores:null};
  if(type==='boss'){e.cores=Array.isArray(xx)?xx.slice(0,3):[1,1,1];e.cm=cm||1}if(type==='kreuzer')e.u=+xx||0;Netz.spur(e,[T,x,y,0]);on.g.en.push(e);on.ids.set(id,e)}
const neuSchuss=a=>{const[id,x0,y0,vx,vy,gr,t0,f,Y]=a;on.g.foe.push({id,x:x0,y:y0,x0,y0,vx,vy,gr,t0,bomb:f===1?1:0,tor:f===2?1:0,r:f===2?18:f===1?13:8,Y,weg:0})};
const neuKapsel=a=>{const[id,kk,x0,y0,t0]=a;if(KAP[kk])on.g.kap.push({id,k:kk,x:x0,y:y0,x0,y0,t0})};
const neuStein=a=>{const[id,x0,y0,vx,vy,t0,r,f]=a;on.g.stein.push({id,x:x0,y:y0,x0,y0,vx,vy,t0,r,f,weg:0})};
const raus=(l,id)=>{const i=l.findIndex(o=>o.id===id);return i<0?null:l.splice(i,1)[0]};
const wer=s=>s===on.sitz?'Du':on.ps[s]?on.ps[s].n:'Verstärkung';
/* Schnappschuss vom Server: T Serverzeit, tau Uhr der Gegner, b Basis, en Gegner, tus Geschütze, ev Ereignisse seitdem */
function schnapp(T,tau,b,en,tus,ev){
  const G=on.g;if(typeof T!=='number')return;on.taus.push([T,tau]);if(on.taus.length>30)on.taus.shift();
  if(Array.isArray(b)){[G.hp,G.emp,G.zl,G.empMax,on.noch,on.team]=b;on.hilfeDa=!!b[6];G.wave=b[7];G.ev=b[8]>=0?Object.keys(EVT)[b[8]]:null;G.phase=['kampf','laden','wahl','aus'][b[9]]||'kampf'}
  for(const m of ev||[])if(Array.isArray(m))ereignis(m,T);
  for(const x of en||[]){const e=on.ids.get(x[0]);if(!e)continue;if(x.length>3){e.z=x[3]/100;e.sa=x[4]/1000;e.fl=x[5];if(e.type==='kreuzer')e.u=x[6]/100;
      e.sicht=e.fl&2?1:0;e.aus=e.fl&4?1:0;e.ph=e.fl&8?1:e.fl&16?2:0;e.wild=!!(e.fl&32);e.lade=e.fl&64?1:0;e.offen=!!(e.fl&128);e.flucht=!!(e.fl&256);if(e.fl&1)e.hit=.09}
    Netz.spur(e,[T,x[1],x[2],e.sa])}
  for(const x of tus||[]){const u=G.tu.find(u=>u.seat===x[0]);if(!u)continue;u.score=x[2];u.combo=x[3]/4;u.aktiv=!!x[6];if(u!==on.u){u.a=x[1]/1000;u.heat=x[4]/100;u.hotBis=x[5]?T+1:0;u.rq=x[7]?T:-1;u.gatling=x[8]}}}
function ereignis(m,T){
  const G=on.g,[k,...a]=m,ich=a[1]===on.sitz;
  if(k==='n')neuFeind(a,T);
  else if(k==='x'){const e=on.ids.get(a[0]);if(!e)return;on.ids.delete(a[0]);const i=G.en.indexOf(e);if(i>=0)G.en.splice(i,1);
    if(a[1]!==-3){const gross=e.type==='boss'||e.type==='kreuzer';boom(e.x,e.y,gross?3:e.type==='bomber'||e.type==='teiler'?1.6:e.z,gross?60:14);Snd.noise(gross?1.2:.35,.11,gross?500:900);if(gross)msg(`${ART[e.type][2]} zerstört!`,2200,2)}
    if(a[2]>0)tx.push({x:e.x,y:e.y,s:(ich?'+':'')+num(a[2]),l:1})}
  else if(k==='h'){const e=on.ids.get(a[0]);if(!e)return;e.hit=.09;if(e.type==='boss'&&Array.isArray(a[1])){a[1].forEach((c,i)=>{if(e.cores[i]>0&&c<=0){boom(e.x+CORE[i][0]*e.z,e.y+CORE[i][1]*e.z,1.3,20);msg('Reaktor zerstört',1500,1)}});e.cores=a[1].slice(0,3)}else{e.hp=a[1];fx.push({k:'fire',x:e.x,y:e.y,l:.12,m:.12,s:16})}}
  else if(k==='fs'){neuSchuss(a);Snd.tone(300,120,.14,'triangle',.02)}
  else if(k==='fw'){const f=raus(G.foe,a[0]);if(f){boom(f.x,f.y,f.tor?1.2:.4,f.tor?14:5);if(ich||f.tor)tx.push({x:f.x,y:f.y,s:f.tor?'Torpedo abgefangen':'Abgefangen',l:.8})}}
  else if(k==='bt'){const o=a[0]===0?raus(G.foe,a[1]):a[0]===1?raus(G.stein,a[1]):null,x=o?o.x:a[3]||W/2;G.hp=a[2];shake=.3;fx.push({k:'shield',x,l:.5,m:.5});boom(x,H-62,a[0]===0&&o&&!o.bomb&&!o.tor?.55:1.1,6);Snd.tone(160,50,.3,'square',.07)}
  else if(k==='kn')neuKapsel(a);
  else if(k==='kw'){const c=raus(G.kap,a[0]);if(c&&a[1]>=0){boom(c.x,c.y,.5,8);if(ich){Snd.ok();msg(KAP[c.k][0]+'!',1400,0)}else if(c.k!==2)msg(`${wer(a[1])}: ${KAP[c.k][0]}`,1400,0)}}
  else if(k==='sn')neuStein(a);
  else if(k==='sw'){const s=raus(G.stein,a[0]);if(s){boom(s.x,s.y,.7,10);if(a[2]&&ich)tx.push({x:s.x,y:s.y,s:'+'+a[2],l:.8})}}
  else if(k==='bz')fx.push({k:'blitz',x:a[0],y:a[1],x2:a[2],y2:a[3],l:.25,m:.25});
  else if(k==='hl'){fx.push({k:'laser',x:a[0],y:a[1],x2:a[2],y2:a[3],l:.14,m:.14});Snd.tone(1400,600,.08,'square',.01)}
  else if(k==='hilfe'){G.hilfe={t:0,T0:a[2]};on.hilfeDa=false;on.hilfeN=0;msg(a[1]?'Die ferne Schlacht schickt Verstärkung!':`Verstärkung im Anflug, gerufen von ${wer(a[0])}`,2400,2);Snd.tone(220,660,.6,'sawtooth',.03);Snd.tone(330,990,.6,'sawtooth',.03,.2)}
  else if(k==='hd'){on.hilfeN=a[0];if(a[0]===1)msg('Verstärkung: noch einer muss rufen (F)',2000,1)}
  else if(k==='rg'){const u=G.tu.find(u=>u.seat===a[0]);if(!u)return;if(u!==on.u){strahl(u,a[1]/1000,a[2]);Snd.noise(.2,.06,3000)}else if(a[2]>=3)msg(`Railgun: ${a[2]} auf einen Streich`,1400,0)}
  else if(k==='sh'){const u=G.tu.find(u=>u.seat===a[0]);if(!u||u===on.u)return;const an=a[1]/1000,m=muendung(u,an),l=[];u.a=an;
    for(let i=0,n=a[2]&1?2:1;i<n;i++){const o=n>1?(i*2-1)*7:0;l.push([m.x+Math.cos(an)*o,m.y+Math.sin(an)*o,an])}if(a[2]&2)for(const s of[-1,1])l.push([m.x,m.y,an+s*.09]);
    for(const[x,y,b]of l)G.my.push({x,y,vx:Math.sin(b)*1500,vy:-Math.cos(b)*1500,a:b,l:1.1,s:u.seat});if(!calm)fx.push({k:'flash',x:m.x,y:m.y,l:.06,m:.06})}
  else if(k==='emp'){G.foe=G.foe.filter(b=>b.y>=b.Y-2);fx.push({k:'emp',x:W/2,y:H-60,l:.8,m:.8});shake=.2;Snd.tone(90,900,.5,'sawtooth',.05);msg(a[0]===on.sitz?'EMP ausgelöst':`EMP von ${wer(a[0])}`,1200,0)}
  else if(k==='welle'){G.wave=a[0];G.ev=a[1]||null;G.boss=a[2]||null;G.phase='kampf';G.wt=0;on.shop=null;if(ST.mode==='pick'){setMode('play');$('cv').focus({preventScroll:true})}
    msg(a[2]==='boss'?`Welle ${a[0]}: Träger im Anflug`:a[2]?`Welle ${a[0]}: Schlachtkreuzer im Anflug`:a[1]?`Welle ${a[0]} · ${EVT[a[1]][0]}: ${EVT[a[1]][1]}`:`Welle ${a[0]}`,a[1]?3000:1900,1);Snd.tone(330,660,.25,'sawtooth',.03);Snd.tone(440,880,.3,'sawtooth',.03,.16)}
  else if(k==='unb'){on.unbW=a[0];msg(`Unberührt! +${num(a[0])} Punkte`,2000,1)}
  else if(k==='rueck')msg(G.boss?'Der Boss zieht sich zurück':'Die Drohnen ziehen sich zurück',2000,1);
  else if(k==='weg'&&on.ps[a[0]])msg(`${on.ps[a[0]].n} ist ${a[1]?'wieder da':'weg'}`,1800,0)}
/* Ein Bild weiter im Koop */
function koop(dt){
  const G=on.g,T=Netz.zeit(),Tv=T-BLICK,tau=tauBei(Tv),u=on.u;G.uhr=T;zielen(dt);
  for(const e of G.en){Netz.folge(e,Tv);e.hit-=dt;e.p+=dt}
  for(const b of G.foe){const s=Math.max(0,tau-b.t0);b.x=b.x0+b.vx*s;b.y=Math.min(b.Y,b.y0+b.vy*s+.5*b.gr*s*s)}
  for(const s of G.stein){const z=Math.max(0,tau-s.t0);s.x=s.x0+s.vx*z;s.y=Math.min(H-60,s.y0+s.vy*z)}
  for(const c of G.kap){const s=Math.max(0,Tv-c.t0);c.y=c.y0+55*s;c.x=c.x0+Math.sin(s*2)*6}
  if(G.hilfe){G.hilfe.t=Tv-G.hilfe.T0;if(G.hilfe.t>HZ+1.2)G.hilfe=null}
  if(!G.aus&&ST.mode==='play'){
    u.a=winkel(sockel(u.seat),aim.x,aim.y);heizt(u,T);
    if((fire||ST.keys.has('Space'))&&!rail&&u.rq<0&&T>=u.next){const bs=feuer(u,T,u.a);if(bs){on.seq=(on.seq+1)%1e6;for(const b of bs)b.seq=on.seq;Netz.sag(['f',Math.round(u.a*1000),Math.round(T*1000),on.seq])}}
    if(T-on.zT>.1&&on.za!==Math.round(u.a*100)){on.zT=T;on.za=Math.round(u.a*100);Netz.sag(['z',Math.round(u.a*1000)])}}
  for(const b of G.my){b.l-=dt;if(b.l>0&&kugelSicht(b,dt)){b.l=0;funke(b.x,b.y)}}G.my=G.my.filter(b=>b.l>0&&b.y>-40&&b.x>-60&&b.x<W+60);
  effekte(dt);if(on.shop)put('bfUhr',`Noch ${Math.max(0,Math.ceil(on.shop.bis-T))} s`);if(ST.mode==='play')hudZeigen()}
/* Wo Kugeln im Bild aufhören. Ob sie wirklich getroffen haben, sagt der Server. */
function kugelSicht(b,dt){const G=on.g,n=Math.max(1,Math.ceil(1500*dt/12)),s=dt/n;
  for(let i=0;i<n;i++){b.x+=b.vx*s;b.y+=b.vy*s;
    for(const f of G.foe)if(Math.hypot(f.x-b.x,f.y-b.y)<f.r+15)return true;for(const o of G.stein)if(Math.hypot(o.x-b.x,o.y-b.y)<o.r+8)return true;
    for(const c of G.kap)if(Math.hypot(c.x-b.x,c.y-b.y)<32)return true;for(const e of G.en)if(trifft(e,b.x,b.y,4,8))return true}return false}
function koopShop(ids,bis,n,vor,bm,unb){
  if(!Array.isArray(ids))return;const u=on.u;on.g.mods=bm&&typeof bm==='object'?bm:on.g.mods;on.shop={ids:ids.filter(id=>MODI[id]),bis,n};on.g.phase='wahl';if(!on.shop.ids.length)return;
  setMode('pick');menu(`<div class="box wide"><h2>Welle ${n} überstanden</h2>${unb?`<p class="unb">Unberührt! +${num(unb)} Punkte</p>`:''}<p>Wähl eine Verbesserung für dein Geschütz. Reparatur, Störsender, Generator, EMP-Spule, Verstärkte Zellen und Kondensator gelten für alle. Als Nächstes: ${Netz.esc(vor||'')}.</p><div class="cards">${on.shop.ids.map((id,i)=>karte(u,id,i)).join('')}</div><p class="nzh"><b id="bfUhr"></b> <span id="bfWarte"></span></p></div>`);
  const c=$('menu').querySelector('.card');if(c)c.focus({preventScroll:true})}
function koopWahl(i){const s=on&&on.shop;if(!s||s.gew||!s.ids[i])return;s.gew=1;Netz.sag(['w',s.n,i]);Snd.ok();$('menu').querySelectorAll('.card').forEach((b,j)=>{b.disabled=true;if(j===i)b.classList.add('gew')});put('bfWarte','Gewählt.')}
function wartetAuf(l){if(!on.shop||!Array.isArray(l))return;const n=l.filter(s=>s!==on.sitz&&on.ps[s]).map(s=>on.ps[s].n);put('bfWarte',(on.shop.gew?'Gewählt. ':'')+(n.length?'Wartet auf '+n.join(', '):''))}
function koopEnde(d){
  if(!d)return;const G=on.g,u=on.u;G.aus=true;G.phase='aus';rail=null;fire=false;const ps=Array.isArray(d.ps)?d.ps:[];
  const me=ps.find(p=>p[0]===on.sitz)||[0,'',u.score,u.kills,u.shots,u.hits];
  if(window.Konto)Konto.lauf('bf',{zeit:Math.round((performance.now()-on.t0)/1000),lv:G.lv,welle:+d.w||1,punkte:+me[2]||0,abschuesse:+me[3]||0,schuesse:+me[4]||0,treffer:+me[5]||0,traeger:0,kreuzer:0,rail:u.rail,kapseln:u.kap,unb:0,gatling:u.gatling?1:0,koop:1,online:1}); // fürs eigene Profil im Browser; das Konto zählt der Server
  boom(W/2,H-60,d.sieg?1.4:2.4,d.sieg?24:50);Snd.noise(1.4,.14,420);
  over(`<div class="box"><h2>${d.sieg?'Stellung gehalten':'Stellung verloren'}</h2><p>Ihr habt bis Welle ${+d.w||0} gehalten. Zusammen ${num(+d.team||0)} Punkte.</p>
  <dl class="res">${ps.map(p=>`<div><dt>${Netz.esc(p[0]===on.sitz?'Du':String(p[1]))}</dt><dd>${num(+p[2]||0)}</dd><small>${+p[3]||0} Abschüsse, ${p[4]?Math.round(p[5]/p[4]*100):0} %</small></div>`).join('')}</dl>
  <p class="klein">${d.zaehlt?'Die Runde zählt für dein Konto.':window.Konto&&Konto.token()?'Für dein Konto zählt die Runde erst ab 10 eigenen Treffern.':'Mit Konto zählt die Runde auch für die Bestenliste.'}</p>
  <div class="stack row"><button class="btn" data-act="nochmal">Nochmal</button><button class="btn alt" data-act="menu">Zum Menü</button></div></div>`)}

/* ---------- Grenzen des Tages-Einsatzes für den Server: so viel geht an einem Tag höchstens, so schnell geht es frühestens ----------
   Z[w]: Sekunden, bis Welle w frühestens beginnt. P[w]: Punkte, die bis zum Ende von Welle w höchstens möglich sind (jeder Abschuss mit Kombo ×5, alle Boni). */
function grenze(tag){
  const seed=misch('bf-tag-'+tag),m=LV[1].m,Z=[0],P=[0];let z=0,p=0;
  for(let n=1;n<=TAGW;n++){
    const Q=plan(n,seed,1);let k=0;
    for(const[,ty]of Q.q){if(ty==='stein'){k+=15*m;continue}k+=ART[ty][1]*m*5;if(ty==='teiler')k+=2*ART.scout[1]*.6*m*5}
    if(Q.boss==='boss')k+=14*ART.fighter[1]*m*5;if(Q.boss==='kreuzer')k+=6*ART.sturz[1]*m*5+30*100*m;
    Z[n]=Math.floor(z);P[n]=Math.ceil(p+k+50*n+75*n*m+(n===TAGW?100*20*m:0));z+=Q.tEnde+1;p+=k+50*n+75*n*m}
  Z[TAGW+1]=Math.floor(z);return{Z,P}}

/* ---------- Menü, Vorführung, Bedienung ---------- */
function idleInit(){
  on=null;rail=null;fire=false;fx=[];tx=[];msgLeer();clearTimeout(zaehlT);
  g=neuG({demo:true,seed:frisch(),Rh:zufall(frisch())});g.tu=[neuTu(0)];resize();
  for(let i=0;i<3;i++)spawn('scout').x=rnd(0,W);spawn('fighter')}
let restT=0;
function idle(dt){
  t+=dt;shake=Math.max(0,shake-dt);if(!g||!g.demo){effekte(dt);return}
  if(g.en.length<4&&Math.random()<dt*.8)spawn(Math.random()<.3?'fighter':'scout');
  demoT+=dt;const u=g.tu[0],e=g.en.find(e=>e.z>.5&&e.x>30&&e.x<W-30);
  if(e){aim.x=lerp(aim.x,e.x+(e.vx||0)*.1,dt*3);aim.y=lerp(aim.y,e.y,dt*3)}u.a=winkel(sockel(0),aim.x,aim.y);u.feuer=false;
  if(e&&demoT>.5&&dist(aim,e)<30){demoT=0;feuer(u,g.uhr,u.a)}
  schritt(dt);effekte(dt);
  if((restT-=dt)<0){restT=5;if($('bfRest'))put('bfRest',rest())}}
const HINT=()=>ST.touch?'<p class="keys"><span>Finger ziehen: zielen und feuern</span><span>Railgun: Knopf antippen, dann aufs Ziel drücken und loslassen</span></p>'
  :hint([['Maus','zielen'],['Halten','feuern'],['Q','Railgun'],['R','kühlen'],['E','EMP'],['F','Verstärkung']]);
return{
  resize,draw,update,report,idleInit,idle,quit,
  leave(){fire=false;if(rail)railZu(true);rail=null;const u=meinTu();if(u)u.feuer=false},
  online:()=>!!on,
  menu:()=>{const r=S.rec.bf;return`<div class="box title"><h2>Stellung halten</h2><p>Drohnenwellen greifen die Basis an. Schieß sie ab, fang ihre Schüsse ab und lass das Rohr nicht überhitzen. Nach jeder Welle wählst du eine Verbesserung, jede fünfte bringt einen Boss.</p>${seg('Schwierigkeit',LV.map(l=>l.n),S.lvl.bf)}<button class="btn big" data-act="start">Einsatz starten</button>${tagPanel()}${Netz.knopf('bf')}${r&&r.score?`<p class="rec">Rekord: ${num(r.score)} Punkte, Welle ${r.wave}</p>`:''}${HINT()}</div>`},
  hud:()=>`<div class="tl"><b id="bfW">Welle 1</b><span id="bfN"></span><span id="bfFx" class="fxz"></span></div><div class="tr"><b id="bfS">0</b><span id="bfC">×1</span><span id="bfT"></span></div>
    <div id="bfBoss" hidden><b id="bfBn"></b><div><i></i></div></div><div id="bfMsg" class="msg" aria-live="polite"></div>
    <button id="bfV" class="hilfe" data-hud="hilfe" hidden>Verstärkung${ST.touch?'':' <kbd>F</kbd>'} <small id="bfVn"></small></button>
    <div class="bl"><span>Schild</span><div id="bfH" class="cells">${'<i class="on"></i>'.repeat(12)}</div></div>
    <div class="br"><button id="bfHeat" class="heat" data-hud="cool"><span>Hitze${ST.touch?'':' <kbd>R</kbd>'}</span><div><i></i><u></u></div></button><button id="bfR" class="emp rail" data-hold="rail">Railgun${ST.touch?'':' <kbd>Q</kbd>'}</button><button id="bfE" class="emp" data-hud="emp">EMP${ST.touch?'':' <kbd>E</kbd>'}</button></div>`,
  start,
  act(a,el){
    if(a==='start')play();if(a==='tag')play('tag');if(a==='mod'){if(on)koopWahl(+el.dataset.i);else take(+el.dataset.i)}
    if(a==='online'||a==='nz-los')Netz.act('bf',a,el,()=>verbinde());
    if(a==='kg')Netz.sag(['gruenden']);if(a==='kb')beitreten(el.dataset.c);if(a==='kr')Netz.sag(['bereit',+el.dataset.an,S.lvl.bf]);
    if(a==='ko')Netz.sag(['oeffnen',el.getAttribute('aria-pressed')==='true'?0:1]);if(a==='kx')Netz.sag(['entfernen',+el.dataset.s]);
    if(a==='kv'){truppD=null;hMeld='';Netz.sag(['verlassen']);halleZeigen()}
    if(a==='nochmal'){idleInit();Netz.warte('Zurück zum Trupp …');Netz.sag(['neu'])}},
  pickKey(c){const i=['Digit1','Digit2','Digit3'].indexOf(c);if(i<0)return false;if(on)koopWahl(i);else take(i);return true},
  hudAct(a){if(a==='emp')empLos();if(a==='cool')kuehlen();if(a==='hilfe')hilfeLos()},
  hold(a,an){if(a!=='rail'||ST.mode!=='play')return;
    if(ST.touch){if(an)rail=rail&&rail.scharf?null:{scharf:true,quelle:'tipp'};return}
    if(an)railAuf('knopf');else if(rail&&rail.quelle==='knopf')railZu()},
  down(x,y,e){if(ST.mode!=='play')return;if(e.button===2){kuehlen();return}toW(x,y);if(rail&&rail.scharf){rail=null;railAuf('tipp');return}if(!rail)fire=true},
  move(x,y){if(ST.mode==='play')toW(x,y)},
  up(){fire=false;if(rail&&rail.lade&&rail.quelle==='tipp')railZu()},
  key(c){if(c==='KeyE')empLos();if(c==='KeyR')kuehlen();if(c==='KeyQ')railAuf('q');if(c==='KeyF')hilfeLos()},
  keyup(c){if(c==='KeyQ'&&rail&&rail.quelle==='q')railZu()},
  /* Für den Spielserver: dieselben Regeln, ohne Bild und Ton */
  regeln:{stumm(){stumm=true;W=KW;H=KH},get g(){return g},set g(v){g=v},get funk(){return funk},set funk(f){funk=f},
    neuG,neuTu,welle,schritt,feuer,kuehl,railAn,railLos,railDamals,rueck,emp,hilfe,merke,angebot,nimm,vorschau,plan,misch,zufall,grenze,heizt,punkte,ende,
    tuDaten,tuSetze,nE,nF,nK,nS,bits,R1,R3,LV,KW,KH,LAG,BLICK,TAGW,MODI,ARTEN,EVT,HZ,MAXEN}}})();
