'use strict';
/* Minecraft: alle Bilder. Blöcke, Gegenstände und Werkzeug malt der Browser selbst, 16 × 16 Pixel groß und erst, wenn sie gebraucht werden.
   Dazu die Spielfigur und alle Tiere und Monster. Der Spielserver braucht diese Datei nicht. */
const MCB=(()=>{
const{B,ID,ANZ,MOB}=MCW;
function rng(s){return()=>(s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296)}
function paint(seed,f){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d'),r=rng(seed);f((X,Y,k,a=1,b=1)=>{x.fillStyle=k;x.fillRect(X,Y,a,b)},r,x);return c}
const speck=(p,r,cs,n,mw=3)=>{for(let i=0;i<n;i++)p(r()*16|0,r()*16|0,cs[r()*cs.length|0],1+(r()*mw|0),1+(r()*2|0))};
/* u über 0 heller, unter 0 dunkler */
const ton=(c,u)=>{const z=u>0?255:0,a=Math.abs(u);return'#'+[1,3,5].map(i=>{const v=parseInt(c.slice(i,i+2),16);return Math.round(v+(z-v)*a).toString(16).padStart(2,'0')}).join('')};

/* ---------- Die zwölf Blöcke der ersten Fassung ---------- */
const earth=(p,r)=>{p(0,0,'#8a5a36',16,16);speck(p,r,['#7a4c2b','#9c6a42','#6b4226'],26)},stone=(p,r)=>{p(0,0,'#8f8a86',16,16);speck(p,r,['#817c79','#9d9894','#86817d'],22,5);[[2,4,5],[9,3,4],[5,9,6],[12,11,3],[1,13,4]].forEach(([x,y,n])=>{p(x,y,'#6f6a68',n,1);p(x+n-1,y+1,'#6f6a68',1,1)})},slate=(p,r)=>{p(0,0,'#5a5769',16,16);for(let y=1;y<16;y+=3){p(0,y,'#4a4758',16,1);p(r()*8|0,y+1,'#6b687c',4+(r()*6|0),1)}speck(p,r,['#504d5f','#63607a'],10)},nether=(p,r)=>{p(0,0,'#6e2f2f',16,16);speck(p,r,['#5a2424','#823c3a','#4c1d1f','#75343a'],40,4)};
const lump=(p,r,a,b,c,n)=>{for(let i=0;i<n;i++){const x=1+(r()*11|0),y=1+(r()*11|0);p(x,y+1,a,4,2);p(x+1,y,a,2,4);p(x+1,y+1,b,2,1);p(x+1,y+3,c,2,1)}};
const ALT=[null,
  [11,(p,r)=>{earth(p,r);for(let x=0;x<16;x++){const d=3+(r()*4|0);p(x,0,'#e0762a',1,d);p(x,d,'#a8481a',1,1)}speck((x,y,k,a,b)=>p(x,y%3,k,a,1),r,['#f39a45','#c55a1c','#ffb867'],16,2)}],
  [22,earth],[33,stone],[44,slate],
  [55,(p,r)=>{for(let x=0;x<16;x++)p(x,0,['#6b4226','#5a361e','#7d5030','#63401f'][r()*4|0],1,16);for(let i=0;i<7;i++)p(r()*15|0,r()*13|0,'#452815',1,3)}],
  [66,(p,r)=>{p(0,0,'#c9541a',16,16);speck(p,r,['#f08a2e','#e0702a','#a8400f','#ffac4d','#8a300a'],46,3)}],
  [77,(p,r)=>{p(0,0,'#c08a52',16,16);for(let y=0;y<16;y+=4){p(0,y+3,'#8f6034',16,1);p((y*5+3)%16,y,'#8f6034',1,3);p(r()*10|0,y+1,'#d09c63',4,1)}}],
  [88,(p,r)=>{stone(p,r);lump(p,r,'#25242e','#4b4a5a','#15141b',4)}],[99,(p,r)=>{stone(p,r);lump(p,r,'#d8966a','#f7cfae','#a5653c',4)}],
  [110,(p,r)=>{slate(p,r);[[2,3],[9,1],[6,9],[12,10]].forEach(([x,y])=>{p(x+1,y,'#b8fff5',1,1);p(x,y+1,'#45dccb',3,3);p(x+1,y+1,'#d9fffa',1,2);p(x,y+4,'#1b9c90',3,1);p(x+1,y+5,'#1b9c90',1,1)})}],
  [121,p=>fackel(p,'#ff8a1f','#ffd25a','#fff6c9')],
  [132,(p,r)=>{p(0,0,'#2c2a33',16,16);speck(p,r,['#1b1a20','#3d3a46','#4a4754'],40,4)}]];
function fackel(p,a,b,c){p(7,7,'#8f6034',2,9);p(8,7,'#6b4226',1,9);p(6,3,a,4,4);p(7,2,b,2,4);p(7,4,c,2,2)}

/* ---------- Malweisen ---------- */
const voll=(p,c)=>p(0,0,c,16,16),korn=(p,r,c,n=26,u=.1)=>{voll(p,c);speck(p,r,[ton(c,u),ton(c,-u),ton(c,-u*1.7)],n)},rand=(p,h,d)=>{p(0,0,h,16,1);p(0,0,h,1,16);p(0,15,d,16,1);p(15,0,d,1,16)};
const STOFF={
  wolle(p,r,c){korn(p,r,c,20,.07);for(let y=1;y<16;y+=4)for(let x=(y>>2)%2*2;x<16;x+=4){p(x,y,ton(c,.16),2,1);p(x+2,y+1,ton(c,-.12),2,1)}},
  beton(p,r,c){voll(p,c);speck(p,r,[ton(c,.04),ton(c,-.05)],14,4)},
  terra(p,r,c){c=ton(c,-.18);korn(p,r,c,16,.05);p(0,5,ton(c,-.09),16,1);p(0,11,ton(c,.06),16,1)},
  glasur(p,r,c){voll(p,c);const h=ton(c,.45),d=ton(c,-.38);for(let i=0;i<8;i++){p(i,7-i,h);p(8+i,i,d);p(i,8+i,d);p(15-i,8+i,h)}p(6,6,h,4,4);p(7,7,d,2,2);for(const[x,y]of[[1,1],[13,1],[1,13],[13,13]])p(x,y,ton(c,-.2),2,2)},
  buntglas(p,r,c,x){x.globalAlpha=.42;voll(p,c);x.globalAlpha=1;rand(p,ton(c,.25),ton(c,-.2));x.globalAlpha=.7;p(3,3,ton(c,.6),3,1);p(3,4,ton(c,.6),1,2);p(10,11,ton(c,.5),3,1);x.globalAlpha=1},
  lampe(p,r,c){voll(p,ton(c,-.4));p(1,1,ton(c,.15),14,14);p(3,3,ton(c,.5),10,10);p(5,5,ton(c,.8),6,6);p(7,1,ton(c,-.3),2,14);p(1,7,ton(c,-.3),14,2)},
  bunt(p,r,c){STOFF.ziegel(p,r,c)},
  kerze(p,r,c){p(6,8,ton(c,-.1),4,8);p(6,8,ton(c,.25),1,8);p(9,8,ton(c,-.3),1,8);p(7,7,'#3a2a20',2,1);p(7,4,'#ff9a2a',2,3);p(7,5,'#fff2b0',2,2)},
  stamm(p,r,c){for(let x=0;x<16;x++)p(x,0,[c,ton(c,-.14),ton(c,.1),ton(c,-.06)][r()*4|0],1,16);for(let i=0;i<7;i++)p(r()*15|0,r()*13|0,ton(c,-.36),1,3);if(c==='#dfddd2')for(let i=0;i<6;i++)p(r()*13|0,r()*16|0,'#3a3a38',2+(r()*3|0),1)},
  laub(p,r,c){voll(p,ton(c,-.14));speck(p,r,[ton(c,.18),c,ton(c,-.32),ton(c,.32),ton(c,-.42)],46,3)},
  bretter(p,r,c){const d=ton(c,-.28);voll(p,c);for(let y=0;y<16;y+=4){p(0,y+3,d,16,1);p((y*5+3)%16,y,d,1,3);p(r()*10|0,y+1,ton(c,.13),4,1)}},
  schael(p,r,c,x,q){for(let X=0;X<16;X++)p(X,0,[c,ton(c,-.08),ton(c,.08)][r()*3|0],1,16);p(0,0,ton(c,-.22),1,16);p(15,0,ton(c,-.22),1,16);for(let i=0;i<4;i++)p(2+r()*12|0,r()*12|0,ton(c,-.16),1,4)},
  parkett(p,r,c){const d=ton(c,-.3);for(const[x,y,q]of[[0,0,0],[8,0,1],[0,8,1],[8,8,0]])for(let i=0;i<4;i++){const k=ton(c,(i%2?.07:-.05));q?p(x+i*2,y,k,2,8):p(x,y+i*2,k,8,2);q?p(x+i*2+1,y,d,1,8):p(x,y+i*2+1,d,8,1)}},
  fachwerk(p,r,c){korn(p,r,'#e6dcc4',14,.05);const d=ton(c,-.42);p(0,0,d,16,2);p(0,14,d,16,2);p(0,0,d,2,16);p(14,0,d,2,16);for(let i=2;i<14;i++)p(i,15-i,d,2,1);p(0,0,ton(c,-.2),16,1)},
  zaun(p,r,c){const d=ton(c,-.3);for(const x of[2,11]){p(x,1,c,3,15);p(x+2,1,d,1,15);p(x,0,ton(c,.15),3,1)}for(const y of[4,10]){p(0,y,c,16,2);p(0,y+2,d,16,1)}},
  setzling(p,r,c,x,q){karte(p,SETZ,{a:c,b:ton(c,-.28),c:ton(c,.25),n:q})},
  roh(p,r,c){korn(p,r,c,24,.1);[[2,4,5],[9,3,4],[5,9,6],[12,11,3],[1,13,4]].forEach(([X,Y,n])=>p(X+(r()*3|0)-1,Y,ton(c,-.2),n,1));speck(p,r,[ton(c,.25)],6,2)},
  poliert(p,r,c){korn(p,r,c,10,.05);rand(p,ton(c,.22),ton(c,-.25));p(1,1,ton(c,.1),14,1)},
  ziegel(p,r,c){const d=ton(c,-.32);voll(p,c);for(let y=0;y<16;y+=4){const o=y%8?0:4;for(const x of[o,o+8]){p(x%16,y,ton(c,r()*.14-.07),7,3);p(x%16,y,ton(c,.13),7,1)}p(0,y+3,d,16,1);p(o+7,y,d,1,3);p((o+15)%16,y,d,1,3)}},
  fliesen(p,r,c){const d=ton(c,-.28);for(const x of[0,8])for(const y of[0,8]){p(x,y,ton(c,r()*.12-.06),8,8);p(x,y,ton(c,.18),7,1);p(x,y,ton(c,.12),1,7);p(x,y+7,d,8,1);p(x+7,y,d,1,8)}},
  saeule(p,r,c){voll(p,c);for(let x=1;x<16;x+=4){p(x,0,ton(c,.16),1,16);p(x+2,0,ton(c,-.2),1,16)}p(0,0,ton(c,.1),16,2);p(0,2,ton(c,-.25),16,1);p(0,14,ton(c,-.06),16,2);p(0,13,ton(c,-.25),16,1)},
  relief(p,r,c){korn(p,r,c,8,.05);rand(p,ton(c,.2),ton(c,-.26));const d=ton(c,-.3),h=ton(c,.2);p(3,3,d,10,1);p(3,12,h,10,1);p(3,3,d,1,10);p(12,3,h,1,10);p(5,5,d,6,1);p(5,5,d,1,6);p(10,7,d,1,4);p(7,10,d,4,1);p(7,7,d,2,2)},
  bruch(p,r,c){voll(p,ton(c,-.3));for(const[X,Y,w,h]of[[0,0,5,4],[6,0,6,3],[13,0,3,5],[0,5,4,5],[5,4,7,5],[13,6,3,4],[0,11,6,5],[7,10,5,6],[13,11,3,5]]){const k=ton(c,r()*.2-.08);p(X,Y,k,w,h);p(X,Y,ton(k,.14),w-1,1)}},
  platten(p,r,c){voll(p,c);rand(p,ton(c,.3),ton(c,-.3));for(const x of[2,12])for(const y of[2,12]){p(x,y,ton(c,-.35),2,2);p(x,y,ton(c,.35))}p(7,1,ton(c,-.18),1,14)},
  erz(p,r,b,x,c){({stein:stone,schiefer:slate,netherrack:nether})[b](p,r);lump(p,r,c,ton(c,.55),ton(c,-.35),4)},
  schrott(p,r,c){korn(p,r,c,20,.14);for(let i=0;i<4;i++){p(i*2+1,i*2+1,ton(c,.28),13-i*4,1);p(i*2+1,14-i*2,ton(c,-.35),13-i*4,1);p(i*2+1,i*2+1,ton(c,.18),1,13-i*4)}},
  metall(p,r,c){voll(p,c);rand(p,ton(c,.4),ton(c,-.3));p(1,1,ton(c,.2),14,1);p(1,1,ton(c,.2),1,14);for(let y=4;y<15;y+=4)p(2,y,ton(c,-.1),12,1);p(3,3,ton(c,.4),4,1)},
  juwel(p,r,c){voll(p,c);rand(p,ton(c,.5),ton(c,-.35));p(3,3,ton(c,.3),10,10);p(5,5,ton(c,.6),6,6);p(4,11,ton(c,-.15),8,1);p(11,4,ton(c,-.15),1,8);p(6,6,'#ffffff',2,2)},
  kristallin(p,r,c){voll(p,c);for(let i=0;i<9;i++){const x=r()*13|0,y=r()*13|0,k=ton(c,r()*.6-.25);p(x,y,k,3,1);p(x+1,y+1,k,2,2);p(x,y,ton(c,.6))}},
  gras(p,r,c){earth(p,r);for(let x=0;x<16;x++){const d=3+(r()*3|0);p(x,0,c,1,d);p(x,d,ton(c,-.3),1,1)}speck((x,y,k,a,b)=>p(x,y%3,k,a,1),r,[ton(c,.16),ton(c,-.14),ton(c,.28)],16,2)},
  erde(p,r,c){korn(p,r,c,28,.13);speck(p,r,[ton(c,.3)],5,2)},glatt(p,r,c){korn(p,r,c,12,.05)},sand(p,r,c){korn(p,r,c,44,.07)},
  kies(p,r,c){voll(p,c);for(let i=0;i<26;i++){const k=ton(c,r()*.44-.24),x=r()*14|0,y=r()*14|0;p(x,y,k,2+(r()*2|0),2);p(x,y,ton(k,.18))}},
  moos(p,r,c){voll(p,c);speck(p,r,[ton(c,.2),ton(c,-.2),ton(c,.32),ton(c,-.3)],44,2)},
  seele(p,r,c){korn(p,r,c,26,.14);for(const[x,y]of[[2,3],[9,2],[5,9],[11,10]]){p(x,y,ton(c,-.45));p(x+2,y,ton(c,-.45));p(x,y+2,ton(c,-.4),3,1)}},
  nezel(p,r,c){nether(p,r);for(let x=0;x<16;x++){const d=2+(r()*4|0);p(x,0,c,1,d);p(x,d,ton(c,-.35),1,1)}speck((x,y,k,a)=>p(x,y%3,k,a,1),r,[ton(c,.25),ton(c,-.2)],14,2)},
  sculk(p,r,c){korn(p,r,c,20,.2);for(let i=0;i<7;i++){const x=1+r()*13|0,y=1+r()*13|0;p(x,y,'#1fa3a8',2,1);p(x,y,'#8ff5ea')}},
  eis(p,r,c,x){x.globalAlpha=c==='#9cc4f5'?.8:1;voll(p,c);x.globalAlpha=1;for(const[a,b,n]of[[2,3,5],[9,1,3],[6,8,6],[1,12,4],[11,11,3]])for(let i=0;i<n;i++)p(a+i,b+(i>>1),ton(c,.5));speck(p,r,[ton(c,-.08),ton(c,.14)],8,4)},
  magma(p,r){voll(p,'#3a1a12');for(let i=0;i<9;i++){const x=r()*13|0,y=r()*14|0;p(x,y,'#e0601a',4,1);p(x+1,y+1,'#e0601a',1,2);p(x+1,y,'#ffc04a',2,1)}},
  wasser(p,r,c,x){x.globalAlpha=.62;voll(p,'#2f6fd0');x.globalAlpha=.5;for(const[a,b,n]of[[1,2,5],[9,4,5],[4,8,6],[12,10,4],[0,13,5]])p(a,b,'#7fb4f5',n,1);x.globalAlpha=1},
  lava(p,r){voll(p,'#e8641a');speck(p,r,['#f8901f','#d24a10','#ffb638'],26,4);speck(p,r,['#ffe27a'],5,3)},
  kaktus(p,r,c){p(1,0,c,14,16);for(let x=3;x<14;x+=3){p(x,0,ton(c,-.28),1,16);p(x+1,0,ton(c,.18),1,16)}for(let y=1;y<16;y+=4)for(let x=2;x<14;x+=3)p(x,y+(x%2),'#e8efc8')},
  kuerbis(p,r,c,x){for(let X=0;X<16;X++)p(X,0,ton(c,X%4===3?-.28:X%4===1?.12:0),1,16);p(0,0,ton(c,-.1),16,1);p(6,0,'#5a7a2a',4,2)},
  melone(p,r,c){for(let X=0;X<16;X++)p(X,0,X%4<2?c:ton(c,-.26),1,16);speck(p,r,[ton(c,.24)],10,1)},
  heu(p,r,c){for(let X=0;X<16;X++)p(X,0,ton(c,r()*.36-.2),1,16);p(0,4,'#a8482c',16,2);p(0,11,'#a8482c',16,2)},
  pilzhut(p,r,c){korn(p,r,c,12,.07);if(c==='#c62d28')for(const[x,y]of[[2,2],[9,1],[5,8],[12,10],[1,12]]){p(x,y,'#f2ece0',3,2);p(x+1,y-1,'#f2ece0',1,4)}},
  stiel(p,r,c){for(let X=0;X<16;X++)p(X,0,ton(c,r()*.14-.1),1,16)},
  schwammig(p,r,c){voll(p,c);speck(p,r,[ton(c,.25),ton(c,-.12)],18,3);for(let i=0;i<9;i++)p(r()*14|0,r()*14|0,ton(c,-.34),2,2)},
  koralle(p,r,c){voll(p,c);for(let i=0;i<8;i++){const x=r()*12|0,y=r()*13|0;p(x,y,ton(c,.3),4,1);p(x,y,ton(c,.3),1,3);p(x+1,y+1,ton(c,-.3),3,1)}},
  werkbank(p,r){STOFF.bretter(p,r,'#a9753f');p(0,0,'#6b4226',16,3);p(0,0,'#c99a62',16,1);p(2,5,'#6b4226',5,8);p(3,6,'#8f8a86',3,2);p(4,8,'#c99a62',1,4);p(9,5,'#6b4226',5,8);p(10,6,'#d8d8d8',1,6);p(12,6,'#d8d8d8',1,3);p(11,9,'#8f6034',3,1)},
  ofen(p,r){stone(p,r);rand(p,'#a9a4a0','#5f5b59');p(3,2,'#4a4745',10,3);p(3,7,'#2a2624',10,7);p(4,11,'#e0601a',8,3);p(5,10,'#ff9a2a',2,3);p(9,9,'#ff9a2a',2,4);p(6,12,'#ffe27a',4,2)},
  amboss(p){p(1,2,'#5a5b62',14,4);p(1,2,'#7e8088',14,1);p(0,3,'#5a5b62',2,2);p(5,6,'#45464c',6,5);p(3,11,'#4f5057',10,2);p(2,13,'#5a5b62',12,3);p(2,13,'#7e8088',12,1)},
  bett(p){p(0,9,'#8f6034',16,4);p(0,13,'#6b4226',2,3);p(14,13,'#6b4226',2,3);p(0,6,'#b0302a',16,4);p(0,6,'#d0463e',16,1);p(11,5,'#f2f2f2',5,4);p(11,8,'#cfcfcf',5,1)},
  truhe(p){p(1,2,'#a06a2c',14,14);p(1,2,'#c48a44',14,1);p(1,7,'#4a2f14',14,1);p(1,2,'#4a2f14',1,14);p(14,2,'#4a2f14',1,14);p(1,15,'#4a2f14',14,1);p(6,5,'#f4c93c',4,5);p(7,7,'#5a4010',2,2)},
  regal(p,r){STOFF.bretter(p,r,'#a9753f');for(const y of[2,9]){p(1,y,'#3a2414',14,5);let x=1;while(x<14){const w=1+(r()*2|0);p(x,y+(r()*2|0),['#b0302a','#36409f','#4e7a2a','#7a35ad','#c8903c','#1f8f98'][r()*6|0],w,5);x+=w+(r()<.2?1:0)}p(0,y+5,'#6b4226',16,1)}},
  leiter(p){for(const x of[2,12]){p(x,0,'#a9753f',2,16);p(x+1,0,'#6b4226',1,16)}for(let y=1;y<16;y+=4){p(1,y,'#c08a52',14,2);p(1,y+1,'#7d5030',14,1)}},
  tnt(p){voll(p,'#d23a2a');for(let x=0;x<16;x+=4)p(x+3,0,'#96211a',1,16);p(0,5,'#f2ece0',16,6);for(const[x,s]of[[1,0],[6,1],[11,0]]){if(s){p(x,6,'#222222',1,4);p(x+3,6,'#222222',1,4);p(x+1,7,'#222222');p(x+2,8,'#222222')}else{p(x,6,'#222222',4,1);p(x+1,6,'#222222',2,4)}}},
  tuer(p,r){p(5,0,'#a9753f',6,16);p(5,0,'#c99a62',1,16);p(10,0,'#6b4226',1,16);p(6,3,'#6b4226',4,1);p(6,8,'#6b4226',4,1);p(6,13,'#6b4226',4,1);p(9,9,'#f4c93c')},
  eisentuer(p){p(5,0,'#cfd3d6',6,16);p(5,0,'#eef1f3',1,16);p(10,0,'#8f9396',1,16);p(6,2,'#8f9396',4,3);p(6,9,'#8f9396',4,1);p(9,8,'#45464c')},
  fass(p,r){STOFF.stamm(p,r,'#8a6236');for(const y of[2,12]){p(0,y,'#5b5d63',16,2);p(0,y,'#85888f',16,1)}p(6,6,'#4a2f14',4,4)},
  topf(p){p(4,9,'#a5583a',8,2);p(5,11,'#8f4a30',6,5);p(4,9,'#c4704e',8,1);p(5,8,'#5a3a22',6,1);p(7,3,'#4f8a30',2,5);p(6,2,'#d8322a',4,3);p(7,3,'#f6d02f',2,1)},
  schleimb(p,r,c,x){x.globalAlpha=.6;voll(p,'#7bc864');x.globalAlpha=1;rand(p,'#a5e58f','#4f9a3c');p(4,4,'#5fae4a',8,8);p(4,4,'#8ddb76',8,1)},
  honig(p,r,c,x){x.globalAlpha=.75;voll(p,'#f0a52c');x.globalAlpha=1;rand(p,'#ffd070','#b87412');p(4,4,'#d8881a',8,8);p(4,4,'#ffc04a',8,1)},
  netz(p){const c='#e6e8eacc';for(let i=0;i<16;i++){p(i,i,c);p(15-i,i,c)}for(const q of[3,6])for(let i=q;i<16-q;i++){p(i,q,c);p(i,15-q,c);p(q,i,c);p(15-q,i,c)}p(7,0,c,1,16);p(0,7,c,16,1)},
  gitter(p){for(const x of[1,5,9,13]){p(x,0,'#8f9396',2,16);p(x+1,0,'#5b5e62',1,16)}p(0,1,'#a7abaf',16,1);p(0,14,'#6c7074',16,1)},
  kette(p){for(let y=0;y<16;y+=8){p(6,y,'#4a4f5c',4,1);p(6,y,'#4a4f5c',1,5);p(9,y,'#6b7182',1,5);p(6,y+4,'#4a4f5c',4,1);p(7,y+5,'#6b7182',2,3)}},
  altar(p,r){slate(p,r);rand(p,'#7d7a92','#2e2c3a');p(3,3,'#0d2a33',10,10);p(5,5,'#22c0c8',6,6);p(7,3,'#22c0c8',2,10);p(3,7,'#22c0c8',10,2);p(6,6,'#d9fffa',4,4);p(7,7,'#0d2a33',2,2)},
  leuchtfeuer(p,r,c,x){x.globalAlpha=.35;voll(p,'#cfeef5');x.globalAlpha=1;rand(p,'#f2ffff','#8fc6d6');p(4,4,'#5fd6d0',8,8);p(6,6,'#e8fffb',4,4);p(2,13,'#1c1230',12,2)},
  strohdach(p,r){voll(p,'#c9a23e');for(let i=0;i<34;i++)p(r()*16|0,r()*14|0,['#e2bf5c','#a8842c','#8f6d22'][r()*3|0],1,3);for(const y of[7,15])p(0,y,'#8f6d22',16,1)},
  ziegeldach(p,r,c,x){dach(p,'#a8482c')},schieferdach(p){dach(p,'#4c495e')},
  holzdach(p,r){const c='#7d5632';for(let y=0;y<16;y+=4)for(let x=(y>>2)%2*-2;x<16;x+=4){p(x,y,ton(c,r()*.24-.1),4,4);p(x,y+3,ton(c,-.4),4,1);p(x+3,y,ton(c,-.3),1,4)}},
  laterne(p,r,c){p(7,0,'#4a4f5c',2,4);p(5,4,'#3a3d46',6,2);p(4,6,'#3a3d46',8,8);p(5,7,c,6,6);p(6,8,ton(c,.6),4,4);p(4,14,'#3a3d46',8,1)},
  seelenlaterne(p,r,c,x){STOFF.laterne(p,r,c)},seelenfackel(p){fackel(p,'#2fb8c4','#5fe6ea','#e8ffff')},
  feuer(p,r){p(1,13,'#6b4226',14,3);p(1,13,'#8f6034',14,1);p(3,11,'#4a2f14',10,2);p(4,5,'#e0501a',8,7);p(5,3,'#ff8a1f',3,8);p(9,2,'#ff8a1f',2,9);p(6,7,'#ffd25a',5,5);p(7,9,'#fff6c9',2,3)},
  leuchtstein(p,r,c){voll(p,ton(c,-.35));for(let i=0;i<14;i++){const x=r()*13|0,y=r()*13|0;p(x,y,[c,ton(c,.4),ton(c,-.12)][r()*3|0],3,2);p(x+1,y+1,ton(c,.7))}},
  seelampe(p,r,c){voll(p,ton(c,-.1));rand(p,'#f4fffb','#7fb0a8');p(3,3,'#f2fffa',10,10);p(5,5,'#a8d8cc',6,1);p(5,10,'#a8d8cc',6,1);p(5,5,'#a8d8cc',1,6);p(10,5,'#a8d8cc',1,6)},
  frosch(p,r,c){voll(p,c);p(2,2,ton(c,.4),12,12);p(4,4,ton(c,.7),8,8);rand(p,ton(c,.3),ton(c,-.22))},
  endstab(p){p(6,14,'#8a7a86',4,2);p(7,1,'#f6f0e4',2,13);p(7,1,'#ffffff',1,13)},
  redlampe(p,r,c){voll(p,'#4a2a16');p(2,2,'#c8742a',12,12);p(4,4,'#ffb85a',8,8);p(6,6,'#fff0b0',4,4);p(7,0,'#4a2a16',2,16);p(0,7,'#4a2a16',16,2)},
  glas(p,r,c){rand(p,'#ffffffd0','#b8d8e0d0');p(3,3,'#ffffffb0',3,1);p(3,4,'#ffffffb0',1,2);p(9,10,'#ffffff90',3,1);if(c==='#2c2436')p(1,1,'#2c2436',14,14)},
  obsidian(p,r,c){voll(p,c);speck(p,r,['#2e2050','#0f0a1c','#3d2c66'],30,4)},
  mosaik(p,r,c){const F=[c,ton(c,.35),'#ede6de','#f2c53d',ton(c,-.25)];for(let y=0;y<16;y+=4)for(let x=0;x<16;x+=4){p(x,y,F[r()*5|0],4,4);p(x+3,y,'#00000038',1,4);p(x,y+3,'#00000038',4,1)}},
  schach(p){for(const x of[0,8])for(const y of[0,8]){const c=x===y?'#ece7e2':'#2c272f';p(x,y,c,8,8);p(x,y,ton(c,.15),8,1);p(x,y+7,ton(c,-.2),8,1)}},
  papier(p){p(0,0,'#f4eddccc',16,16);p(0,0,'#6b4226',16,1);p(0,15,'#6b4226',16,1);p(0,7,'#8f6034',16,1);for(const x of[0,5,10,15])p(x,0,'#8f6034',1,16)},
  bambus(p,r,c){for(let X=0;X<16;X+=4){p(X,0,c,4,16);p(X,0,ton(c,.25),1,16);p(X+3,0,ton(c,-.35),1,16);p(X,(X*3+5)%16,ton(c,-.3),4,1)}},
  pflanze(p,r,c,x,f){
    const s={a:c,b:ton(c,-.26),c:ton(c,.35),s:'#4f8a30',t:'#34611f',w:'#e8dfc8',y:'#f6d86a',n:'#6b4a2a'};
    if(f==='gras')for(let X=1;X<15;X++){const h=4+(r()*9|0);if(r()<.8)p(X,16-h,[c,s.b,ton(c,.14)][r()*3|0],1,h)}
    else if(f==='rohr')for(const X of[2,7,12]){p(X,0,c,2,16);p(X,0,s.c,1,16);for(let y=X%5;y<16;y+=5)p(X,y,s.b,2,1);p(X+2,X%7+3,s.b,1,3)}
    else if(f==='halm')for(const X of[1,4,8,11,14]){const h=c==='#dcb84a'?14:7+(r()*3|0);p(X,16-h,ton(c,-.1),1,h);if(h>12)p(X-1,3+(X%3),c,2,5),p(X,3+(X%3),s.c,1,4)}
    else if(f==='flechte')for(let i=0;i<14;i++)p(r()*14|0,r()*13|0,[c,s.b,s.c][r()*3|0],2,1+(r()*2|0));
    else if(f==='zapfen')for(let y=0;y<16;y++){const Y=c==='#b8dcf8'?15-y:y,w=1+(Y>>1);p(8-(w>>1),y,c,w,1);p(8-(w>>1),y,s.c);p(8-(w>>1)+w-1,y,s.b)}
    else if(f==='knospe')for(const[X,h]of[[3,7],[7,13],[11,9]])for(let y=0;y<h;y++){const w=y<2?1:3;p(X+(w<2?1:0),16-h+y,c,w,1);p(X+(w<2?1:0),16-h+y,s.c);if(w>2)p(X+2,16-h+y,s.b)}
    else if(f==='ranke')for(const X of[4,10]){p(X,0,'#4f8a30',1,X===4?14:10);for(let y=2;y<12;y+=4){p(X-1,y,'#6aa83e',3,1);p(X+1,y+1,c,2,2);p(X+1,y+1,'#ffe9a8')}}
    else if(f==='flach'){p(1,14,c,14,2);p(1,14,s.c,14,1);p(11,12,'#f2a8c8',3,2)}
    else if(f==='faecher')for(let i=0;i<7;i++){const X=1+i*2,h=5+(i%3)*3+(i>1&&i<5?3:0);p(X,16-h,[c,s.b,s.c][i%3],1,h);p(X+1,16-h+2,c,1,2)}
    else karte(p,BLUME[f]||BLUME.bluete,s)}};
function dach(p,c){voll(p,c);for(let y=0;y<16;y+=4)for(let x=(y>>2)%2*-2;x<16;x+=4){p(x,y,ton(c,.14),4,1);p(x+3,y,ton(c,-.3),1,4);p(x,y+3,ton(c,-.42),4,1)}}

/* Kleine Bilder als Zeichen: jede Zeile ein Wort, jedes Zeichen eine Farbe. Unten mittig, m = Pixel vom unteren Rand. */
function karte(p,z,f,m=0){const l=z.split(' '),x0=Math.round((16-l[0].length)/2),y0=16-l.length-m;l.forEach((s,y)=>[...s].forEach((k,x)=>{if(k!=='.')p(x0+x,y0+y,f[k])}))}
const SETZ='...aca... ..acaab.. .acabaab. .aabcaab. ..babab.. ...anb... ....n.... ....n.... ....n....';
const BLUME={bluete:'.aca. aabaa .aya. ..s.. .ts.. ..st. ..s.. ..s..',tulpe:'a.a.a acaba acaba .aba. ..s.. t.s.t .tst. ..s..',glocke:'..ss. .s..a a.s.c cas.. a.sa. ..sc. t.s.. .ts.. ..s..',kugel:'.aca. acaab aabaa abaab .bab. ..s.. ..s.. .ts.. ..s..',stern:'.a.a. aacaa .cyc. aacaa .a.a. ..s.. .ts.. ..s..',
  gross:'.a.aa.a. aaccccaa .acnnca. aacnncaa .aaccaa. a..ss..a ...s.... .tts.... ...stt.. ...s.... ...s.... ...s....',rispe:'...a... ..aca.. a..b..a ca.a.ac .b.s.b. .s.s.s. ..sss.. ...s... ...s...',strauch:'...tt..... .tstast... tsacsssat. ssaasstaac tsstacsaas .tssaasst. ..ttsstt.. ....n..... ....n.....',
  farn:'....c.... ...aca... c...a...c .aa.a.aa. ..aaaaa.. a...a...a .aaabaaa. ...aba... .aa.b.aa. ....b....',ast:'a...a...a .a..a..a. ..a.aa.a. a..aa.a.. .aa.aa... ...aaa... ....a.... ....a....',pilz:'..aaaa.. .aacaaa. aaaaacaa acaaaaab .bb..bb. ...ww... ...ww... ...ww...'};
/* Gegenstände: a Farbe, b dunkler, c heller, d ganz dunkel, h Holz, w weiß */
const DING={brocken:'...dddd... ..daaaad.. .dacaaabd. .daaabaad. daacaaaabd dabaaacabd dbaaabaabd .dbbaaabd. ..ddbbdd.. ....dd....',barren:'....ddddd ...dcccad ..dcccaad .dcccaabd dcccaaabd daaaaabd. dbbbbbd.. ddddddd..',juwel:'...dddd... ..dcccad.. .dccaaabd. dcccaaaabd dcaaaaabbd .dcaaabbd. ..dcaabd.. ...dabd... ....dd....',staub:'....c.... ...aac... ..acaab.. .aabacaa. acaaabaab aabacaabb .bbbabbb.',
  stock:'.......dd ......dad .....dad. ....dad.. ...dad... ..dad.... .dad..... dad...... dd.......',faden:'..aa....a .a..a..a. .a...aa.. ..a....a. ...aaa..a ..a...aa. .a.....a. a..aaa...',leder:'.dd...dd. daadddaad .daacaad. ..daaaad. .daaaabd. daacaaabd dabdddaad .d.....d.',feder:'.......aa .....aaca ....aacab ...aacab. ..aacab.. ..acab... .dbbb.... .d....... d........',
  knochen:'.......aa. .......aca .....aaaab ....acab.. ...acab... ..acab.... aaaab..... aca....... .ab.......',ball:'..dddd.. .daaaad. daccaabd dacaaabd daaaaabd dabaabbd .dbbbbd. ..dddd..',stern:'....a.... ....a.... ...aca... ..aacaa.. aaccwccaa ..aacaa.. ...aca... ....a.... ....a....',blatt:'aaaaaaa. acccccaa abbbbbca accccca. abbbbbca accccca. abbbca.. aaaaaa..',buch:'.ddddddd. daaaaaad. daccccad. daaaaaad. daccccad. daaaaaad. dwwwwwwd. ddddddddd',
  samen:'...a..... ..aba..a. ...b..aba .a.....b. aba..a... .b..aba.. .....b...',aehre:'......aa. .....aca. ....aca.a ...acaaca ..haacaa. ..hhaa... .hh.a.... hh....... h........',wabe:'..dddd.. .daaaad. dacddcad dadccdad dadccdad dacddcad .daaaad. ..dddd..',fleisch:'...ddddd.. .ddaaaaad. daacccaaad dacwwcaabd daacccaabd .daaaabbd. ..dbbbbd.. ...dddd...',fisch:'....ddd..d ..ddaaaddd .daaaacaad dawaaacaab .daaaacaad ..ddaaaddd ....ddd..d',
  apfel:'....h.... ....hss.. .ddahadd. daacaaaad dacaaaaad daaaaaabd daaaaaabd .dabaabd. ..dd.dd..',beere:'...ss.... ..s..ss.. .aa..s.aa aacb..aac abbb..abb .aa.aa.a. ...aacb.. ....bb...',scheibe:'dd....... dadd..... daaadd... dadaaadd. daaaadaad dbdaaaaad .sbbbbbs. ..sssss..',brot:'......ddd ....ddaad ..ddacaad .dacaacad dacaacabd daacaabd. daaabbd.. .dddd....',suppe:'..caac... .aacaaac. ddddddddd dhhhhhhhd .dhhhhhd. ..dhhhd.. ...ddd...',kuchen:'..cccccc. .caaaaaac caaaaaaac dhhhhhhhd .dhhhhhd. ..ddddd..'};
/* Werkzeug: Stiel und Kopf je Stufe */
const STF=[null,['#a06a3a','#d09c63'],['#8f8a86','#c4bfba'],['#d8966a','#fbe0cb'],['#3fcfc6','#c9fffa'],['#4c4348','#8f7f88']],RSTF=[null,['#8f5a30','#b87a48'],['#c86c48','#f0a07c'],['#cfcfcf','#ffffff'],['#4fd8d0','#c9fffa'],['#4c4348','#8f7f88']];
const KOPF={pick:[[[4,2,7,2],[10,3,3,2],[12,5,2,6],[3,3,2,1]],[[5,2,5,1],[13,6,1,3]]],axt:[[[8,2,4,2],[7,3,5,4],[11,5,3,3],[6,4,2,3]],[[8,2,3,1],[6,4,1,2]]],schaufel:[[[10,2,4,4],[9,3,4,4]],[[11,2,2,1],[13,3,1,2]]]};
function werkzeug(k,s){const[a,b]=(k==='ruest'?RSTF:STF)[s];return paint(7,p=>{
  if(k==='ruest'){karte(p,'dd......dd dcad..dabd dcaaddaabd daccaaaabd .dacaaabd. .daaaaabd. .dacaaabd. .daaaaabd. .dbbbbbbd. ..dddddd..',{a,b:ton(a,-.25),c:b,d:ton(a,-.6)},3);return}
  if(k==='schwert'){for(let i=0;i<9;i++){p(5+i,10-i,a,2,1);p(5+i,9-i,b)}p(13,1,b);p(3,8,'#6b4226',1,2);p(4,9,'#8f6034',2,2);p(5,11,'#6b4226',2,1);p(3,12,'#8f6034',2,1);p(2,13,'#6b4226',2,1);p(1,14,'#8f6034',2,1);return}
  for(let i=0;i<9;i++)p(3+i,13-i,'#8f6034',1,2),p(4+i,13-i,'#6b4226');KOPF[k][0].forEach(q=>p(q[0],q[1],a,q[2],q[3]));KOPF[k][1].forEach(q=>p(q[0],q[1],b,q[2],q[3]))})}

/* ---------- Bilder holen ---------- */
const bilder=[],dunkler=[],adressen=[],wzB={};
function malen(n){
  if(n<13)return paint(...ALT[n]);const q=B[n],[k,...a]=q.t;
  if(q.item)return paint(n,p=>karte(p,DING[k],{a:a[0],b:ton(a[0],-.25),c:ton(a[0],.4),d:ton(a[0],-.6),h:'#8f6034',s:'#4f8a30',w:'#ffffff'},Math.floor((16-DING[k].split(' ').length)/2)));
  const[art,extra]=k.split('+');return paint(n*7+3,(p,r,x)=>{STOFF[art](p,r,a[0]||q.c,x,a[1]);
    if(extra==='moos')speck(p,r,['#5f7a2e','#7a9a3c','#4a6322'],20,3);
    if(extra==='riss')for(const[X,Y,w,h]of[[3,1,1,4],[4,5,3,1],[7,5,1,4],[11,8,1,5],[8,9,3,1],[1,11,4,1]])p(X,Y,'#00000066',w,h);
    if(extra==='licht'){for(const X of[3,10])p(X,5,'#ffe27a',3,3);p(3,10,'#ffe27a',10,3);p(5,10,'#de7f1e',2,1);p(9,12,'#de7f1e',2,1)}
    if(extra==='wein')for(const[X,Y,h]of[[3,2,4],[9,1,6],[12,8,5],[5,9,4]]){p(X,Y,'#8a3cff',1,h);p(X,Y+h-1,'#d9b0ff')}})}
const tex=n=>bilder[n]||(bilder[n]=malen(n));
/* Dieselbe Fläche als Höhlenwand dahinter, a: wie dunkel */
const schatten=(c,k,a)=>{const q=document.createElement('canvas');q.width=q.height=16;const x=q.getContext('2d');x.drawImage(c,0,0);x.fillStyle=`rgba(${k},${a})`;x.fillRect(0,0,16,16);return q},wand=n=>dunkler[n]||(dunkler[n]=schatten(tex(n),'14,7,10',.62));
const url=n=>adressen[n]||(adressen[n]=tex(n).toDataURL()),wzUrl=(k,s)=>wzB[k+s]||(wzB[k+s]=werkzeug(k,s).toDataURL());
/* Die Seite selbst benutzt fünf der Blöcke als Hintergrund */
function start(){const r=document.documentElement.style,d=(n,a)=>schatten(tex(n),'18,9,4',a).toDataURL();r.setProperty('--t-earth',`url(${d(2,.5)})`);r.setProperty('--t-stone',`url(${url(3)})`);r.setProperty('--t-slate',`url(${d(4,.42)})`);r.setProperty('--t-plank',`url(${url(7)})`);r.setProperty('--t-turf',`url(${url(1)})`)}

/* ---------- Figuren ---------- */
const leer=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');return[c,(X,Y,W,H,k)=>{x.fillStyle=k;x.fillRect(X,Y,W,H)}]};
/* Eigene Standardfigur im üblichen 64×64-Skin-Raster (Seite, Vorderseite, Seite) */
function own(a='#e8a52a',b='#cf8e1c',d='#b97c14'){const[c,f]=leer();
  f(0,8,24,8,'#e0a077');f(0,8,24,3,'#d8402f');f(0,10,24,1,'#f4ead8');f(0,11,5,4,'#6b3a1c');f(19,11,5,4,'#6b3a1c');f(3,12,1,2,'#c98558');f(9,12,2,1,'#fff');f(13,12,2,1,'#fff');f(10,12,1,1,'#2b1a10');f(13,12,1,1,'#2b1a10');f(11,14,2,1,'#a8583c');
  f(16,20,16,12,a);f(16,20,16,2,'#1fa093');f(22,22,2,3,'#1fa093');f(23,25,2,7,d);f(16,30,16,1,'#6b4226');f(23,30,2,1,'#ffe08a');f(16,22,4,8,b);
  for(const[X,Y]of[[40,20],[32,52]]){f(X,Y,12,12,a);f(X,Y+8,12,1,d);f(X,Y+9,12,3,'#e0a077')}for(const[X,Y]of[[0,20],[16,52]]){f(X,Y,12,12,'#3d4a6b');f(X,Y+9,12,3,'#4a2c18')}return c}
/* Figur im Dreiviertelblick: links die Seite, rechts die Vorderseite. Füße bei (x,y), k Pixel je Skin-Pixel */
function doll(c,s,x,y,k,walk=0,flip=1,arm=0){
  const old=s.height<64,sw=Math.sin(walk)*.62;c.save();c.imageSmoothingEnabled=false;c.translate(x,y);c.scale(flip,1);
  const cube=(X,Y,D,W,H,u,v,o,m)=>{const d=D*.42*k,w=W*.66*k,L=X-(d+w)/2,h=H*k,dr=(a,b,e)=>{c.drawImage(s,a,b,D,H,L-e,Y-e,d+e+.5,h+2*e);if(m){c.save();c.translate(L+d+w,0);c.scale(-1,1);c.drawImage(s,a+D,b,W,H,-e,Y-e,w+e,h+2*e);c.restore()}else c.drawImage(s,a+D,b,W,H,L+d,Y-e,w+e,h+2*e)};
    dr(u,v,0);c.fillStyle='#14081040';c.fillRect(L,Y,d+.5,h);if(o&&!old||o&&H===8)dr(o[0],o[1],.35*k)};
  const limb=(X,Y,a,u,v,o,m)=>{c.save();c.translate(X*k,Y*k);c.rotate(a);cube(0,0,4,4,12,u,v,o,m);c.restore()};
  limb(2.6,-24,-sw-(arm<0?-arm:0),old?40:32,old?20:52,[48,52],old);limb(1.2,-12,-sw,old?0:16,old?20:52,[0,52],old);limb(-.7,-12,sw,0,20,[0,36]);
  cube(0,-24*k,4,8,12,16,20,[16,36]);cube(.4*k,-32*k,8,8,8,0,8,[32,8]);limb(-2.9,-23.8,sw-Math.abs(arm),40,20,[40,36]);c.restore()}
/* Haut für zweibeinige Monster: Gesicht als Rechtecke [x, y, Breite, Höhe, Farbe] auf der Vorderseite des Kopfs (8 bis 16) */
const haeute={};
function haut(k,h,s,b,arm,gesicht){if(haeute[k])return haeute[k];const[c,f]=leer(),r=rng(k.length*77+3);f(0,8,24,8,h);f(16,20,16,12,s);for(const[X,Y]of[[40,20],[32,52]]){f(X,Y,12,12,arm)}for(const[X,Y]of[[0,20],[16,52]])f(X,Y,12,12,b);
  for(let i=0;i<60;i++){const X=r()*48|0,Y=8+(r()*24|0);c.getContext('2d').globalAlpha=.16;f(X,Y,2,1,r()<.5?'#000000':'#ffffff')}c.getContext('2d').globalAlpha=1;gesicht.forEach(g=>f(...g));const x=c.getContext('2d');x.clearRect(32,0,32,16);x.clearRect(0,32,64,16);x.clearRect(0,52,16,12);x.clearRect(48,52,16,12);return haeute[k]=c}
const HAUT={zombie:()=>haut('zombie','#4f8a4a','#2f8f98','#36409f','#4f8a4a',[[9,12,2,1,'#111111'],[13,12,2,1,'#111111'],[11,14,3,1,'#2f5a2c'],[40,20,12,4,'#2f8f98'],[32,52,12,4,'#2f8f98']]),wuestenzombie:()=>haut('wuestenzombie','#b59a68','#8a7448','#6b5a3c','#b59a68',[[9,12,2,1,'#2a1a0a'],[13,12,2,1,'#2a1a0a'],[11,14,3,1,'#7a6238']]),ertrunkener:()=>haut('ertrunkener','#5fa89a','#3f6a78','#2f4a5a','#5fa89a',[[9,12,2,1,'#8ff5ea'],[13,12,2,1,'#8ff5ea'],[8,8,8,2,'#3a6a4a'],[11,14,3,1,'#2f5a5c']]),
  skelett:()=>haut('skelett','#d8d6cc','#c4c2b8','#c4c2b8','#d8d6cc',[[9,11,2,2,'#2a2a2a'],[13,11,2,2,'#2a2a2a'],[11,13,1,1,'#55544e'],[9,15,6,1,'#55544e'],[20,22,8,1,'#55544e'],[20,24,8,1,'#55544e'],[20,26,8,1,'#55544e'],[20,28,8,1,'#55544e']]),witherskelett:()=>haut('witherskelett','#3a3a3e','#2c2c30','#2c2c30','#3a3a3e',[[9,11,2,2,'#0a0a0a'],[13,11,2,2,'#0a0a0a'],[9,15,6,1,'#0a0a0a'],[20,22,8,1,'#101012'],[20,25,8,1,'#101012'],[20,28,8,1,'#101012']]),
  hexe:()=>haut('hexe','#c9a07c','#4a2a5e','#3a2048','#4a2a5e',[[0,8,24,2,'#241430'],[9,12,2,1,'#7a35ad'],[13,12,2,1,'#7a35ad'],[11,12,1,3,'#a8785a'],[20,28,8,1,'#1f7a3a']]),enderman:()=>haut('enderman','#161418','#161418','#161418','#161418',[[8,11,3,1,'#e07aff'],[13,11,3,1,'#e07aff'],[9,11,1,1,'#ffffff'],[14,11,1,1,'#ffffff']]),
  waechter:()=>haut('waechter','#0d3a44','#0d2a33','#0d2a33','#123f4a',[[9,14,6,1,'#22c0c8'],[8,9,8,2,'#0a2028'],[20,22,8,7,'#22c0c8'],[22,23,4,5,'#d9fffa'],[40,28,12,2,'#22c0c8'],[32,60,12,2,'#22c0c8']]),weiss:()=>haut('weiss','#ffffff','#ffffff','#ffffff','#ffffff',[])};

/* Tiere als Rechtecke. q(x,y,b,h,Farbe): x nach vorn, y nach oben, beides in Sechzehnteln eines Blocks, (0,0) sind die Füße */
const beine=(q,s,l,b,h,c)=>l.forEach((x,i)=>{q(x+(i%2?s:-s),0,b,h,i%2?ton(c,-.18):c)});
const TIER={
  schleim(q,s,e){const j=e.gr?0:2;q(-6,j,12,9,'#7b3fc4');q(-6,j+6,12,3,'#9b5de5');q(-7,j+2,1,4,'#9b5de5');q(6,j+2,1,4,'#9b5de5');q(-6,j,12,2,'#5f2fa3');q(-1,j+4,2,3,'#f6e27f');q(3,j+4,2,3,'#f6e27f')},
  magmawuerfel(q,s,e){const j=e.gr?0:3;q(-7,j,14,13,'#3a1410');for(let y=0;y<3;y++)q(-7,j+2+y*4,14,1,'#ff8a1f');q(0,j+7,3,3,'#ffe27a');q(4,j+7,3,3,'#ffe27a')},
  schaf(q,s){beine(q,s,[-5,-3,3,5],2,6,'#c9b49a');q(-7,5,14,9,'#f0f0ee');q(-7,5,14,2,'#d4d4d0');q(6,9,5,6,'#d8bfa4');q(5,12,5,4,'#f0f0ee');q(9,12,1,1,'#222222')},
  kuh(q,s){beine(q,s,[-6,-4,4,6],2,7,'#4a3020');q(-8,6,15,9,'#5a3a24');q(-5,9,5,5,'#ece6da');q(3,7,3,4,'#ece6da');q(-3,5,3,2,'#e8a0a0');q(6,10,6,6,'#5a3a24');q(9,10,3,3,'#e0c0b0');q(9,14,1,1,'#ffffff');q(7,16,1,2,'#d8d2c4')},
  schwein(q,s){beine(q,s,[-5,-3,3,5],2,4,'#d88088');q(-7,3,13,8,'#f0a0a8');q(-7,3,13,2,'#d88088');q(5,5,6,6,'#f0a0a8');q(10,6,2,3,'#d87080');q(8,9,1,1,'#222222')},
  huhn(q,s){beine(q,s*.6,[-1,1],1,4,'#e8a03c');q(-4,3,8,6,'#f4f4f0');q(-5,6,2,3,'#d8d8d4');q(2,7,3,5,'#f4f4f0');q(5,9,2,1,'#f0a52c');q(4,7,1,2,'#d8302a');q(4,10,1,1,'#222222')},
  hase(q,s,e){const j=e.gr?0:2;q(-4,j,7,5,'#b89468');q(2,j+3,4,4,'#c4a074');q(3,j+7,1,4,'#b89468');q(5,j+7,1,4,'#a07c50');q(5,j+5,1,1,'#222222');q(-5,j+2,2,2,'#f4f0e8')},
  fuchs(q,s){beine(q,s,[-4,-2,2,4],1.5,4,'#3a2a20');q(-6,3,11,5,'#e07a2c');q(-11,4,6,3,'#e07a2c');q(-12,4,2,3,'#f4f0e8');q(4,5,5,5,'#e07a2c');q(8,5,2,2,'#f4f0e8');q(5,10,1,2,'#3a2a20');q(7,10,1,2,'#3a2a20');q(7,8,1,1,'#222222')},
  ziege(q,s){beine(q,s,[-5,-3,3,5],2,7,'#b8b0a4');q(-7,6,13,8,'#e8e4dc');q(5,10,5,6,'#e8e4dc');q(7,8,2,2,'#d0c8bc');q(5,16,2,4,'#7a6a58');q(8,13,1,1,'#222222')},
  kamel(q,s){beine(q,s,[-7,-5,5,7],2,13,'#c89a4c');q(-9,12,17,8,'#dcae5c');q(-4,20,7,4,'#c89a4c');q(8,16,3,9,'#dcae5c');q(8,23,7,4,'#dcae5c');q(12,25,1,1,'#222222')},
  panda(q,s){beine(q,s,[-6,-4,4,6],3,6,'#26262a');q(-8,5,15,10,'#f0f0ee');q(2,5,4,10,'#26262a');q(6,7,7,8,'#f0f0ee');q(9,11,2,2,'#26262a');q(6,15,2,2,'#26262a');q(11,15,2,2,'#26262a');q(12,8,1,2,'#26262a')},
  frosch(q,s,e){const j=e.gr?0:2;q(-4,j,8,4,'#6aa83e');q(-4,j,8,1,'#d8e0a0');q(1,j+4,2,2,'#6aa83e');q(2,j+5,1,1,'#222222');q(-5,j,2,2,'#4f8a30')},
  biene(q,s,e,t){const f=Math.sin(t*40)>0?3:1;q(-4,1,8,5,'#f2c53d');q(-2,1,1,5,'#3a2a14');q(1,1,1,5,'#3a2a14');q(3,3,1,2,'#222222');q(-5,3,1,1,'#3a2a14');q(-2,6,4,f,'#ffffffaa')},
  fledermaus(q,s,e,t){const f=Math.sin(t*22)*3;q(-2,1,4,5,'#4a3a34');q(-1,6,1,2,'#4a3a34');q(1,6,1,2,'#4a3a34');q(-7,3+f,5,2,'#2e2420');q(2,3+f,5,2,'#2e2420');q(1,4,1,1,'#f2f2f2')},
  pilzkuh(q,s){beine(q,s,[-6,-4,4,6],2,7,'#8f1f1c');q(-8,6,15,9,'#a8262a');q(-5,9,4,4,'#e8e0d8');q(6,10,6,6,'#a8262a');q(9,10,3,3,'#e8e0d8');q(9,14,1,1,'#ffffff');for(const x of[-5,1]){q(x,15,1,2,'#e8dfc8');q(x-1,17,3,2,'#d3302a')}},
  kabeljau(q,s,e,t){const f=Math.sin(t*12);q(-4,1,8,4,'#b8a078');q(-4,1,8,1,'#e0d4b4');q(-7,1+f,3,4,'#94805c');q(2,3,1,1,'#222222');q(-1,5,3,1,'#94805c')},
  tintenfisch(q,s,e,t){const f=Math.sin(t*4);q(-4,6,8,8,'#2f4058');q(-4,6,8,2,'#45587a');q(1,9,2,2,'#e8eef4');for(const x of[-4,-1,2])q(x+f*.6,-1,1.5,7,'#26344a')},
  wolf(q,s,e){beine(q,s,[-4,-2,2,4],1.5,5,'#c8c4c0');q(-6,4,11,6,'#d8d4d0');q(-10,7,4,2,'#c8c4c0');q(4,6,6,6,'#e4e0dc');q(9,7,2,2,'#4a4440');q(5,12,1,2,'#a8a4a0');q(8,12,1,2,'#a8a4a0');q(8,9,1,1,e.b?'#ff2a1a':'#222222')},
  eisbaer(q,s,e){beine(q,s,[-8,-5,5,8],3,7,'#d8dcdc');q(-10,6,19,12,'#f2f4f4');q(8,10,8,8,'#f2f4f4');q(14,10,3,4,'#d0d4d4');q(16,12,1,2,'#26262a');q(12,15,1,1,'#222222');q(9,18,2,2,'#d8dcdc')},
  spinne(q,s,e){for(let i=0;i<4;i++){const f=Math.sin(e.walk+i*1.6)*1.5;q(-9+i*5+f,0,1.2,6,'#1c1614');q(-9+i*5+f,5,3,1.2,'#1c1614')}q(-9,3,9,7,'#2e2622');q(0,4,5,5,'#3a302a');q(4,4,4,4,'#2e2622');q(6,6,1,1,'#ff2a1a');q(6,4.5,1,1,'#ff2a1a');q(4.6,7,1,1,'#ff2a1a')},
  creeper(q,s,e){const g=e.zu>0&&Math.sin(e.zu*26)>0?'#ffffff':'#5fae4a',d=g==='#ffffff'?g:'#478a36';beine(q,s,[-3,3],3,5,d);q(-3,5,6,12,g);q(-4,17,8,8,g);q(-3,12,2,3,d);q(1,8,2,3,d);if(g!==d){q(-1,21,2,2,'#111111');q(2,21,2,2,'#111111');q(0,18,3,3,'#111111')}},
  lohe(q,s,e,t){for(let i=0;i<4;i++){const a=t*3+i*Math.PI/2,x=Math.cos(a)*7;q(x-1,1+(i%2)*5+Math.sin(t*4+i)*1.5,2,8,i%2?'#e0901a':'#f8c03c')}q(-4,16,8,8,'#f2b02c');q(-1,19,2,2,'#3a1a08');q(2,19,2,2,'#3a1a08');q(-2,6,4,8,'#5a4a4299')},
  ghast(q,s,e,t){for(let i=0;i<5;i++)q(-11+i*5+Math.sin(t*2+i)*.8,-2-(i%3)*2,2,7+(i%3)*2,'#dcdcdc');q(-14,4,28,24,'#f0f0f0');q(-14,4,28,3,'#dcdcdc');if(e.b){q(2,16,3,4,'#d8302a');q(9,16,3,4,'#d8302a');q(5,9,4,5,'#2a1a1a')}else{q(2,17,4,1,'#6a6a6a');q(8,17,4,1,'#6a6a6a');q(5,11,4,1,'#6a6a6a')}},
  trank(q){q(-2,0,4,4,'#b04ac0');q(-1,4,2,2,'#dfeef2')},feuerball(q,s,e,t){q(-3,0,6,6,'#ff8a1f');q(-2,1,4,4,'#ffe27a');q(-5-(t*20%3),1,3,2,'#e0501a88');q(-4,3,2,2,'#e0501a')},schall(q,s,e,t){for(let i=0;i<3;i++)q(-4+i*3,-5-i*2,1.5,14+i*4,i%2?'#22c0c8cc':'#8ff5eacc')}};
/* Zeichnet ein Tier. X, Y Bildpunkt der Füße, T Bildpunkte je Block */
function tier(c,e,X,Y,T,t){
  const M=MOB[e.typ],hit=e.hit>0,f=e.f||1,k=T/16;
  if(e.typ==='pfeil'){c.save();c.translate(X,Y-T*.1);c.rotate(Math.atan2(e.vy,e.vx));c.fillStyle='#8f6034';c.fillRect(-8*k,-.6*k,12*k,1.4*k);c.fillStyle='#c4c4c8';c.fillRect(4*k,-1.4*k,3*k,3*k);c.fillStyle='#f2f2f2';c.fillRect(-9*k,-1.6*k,3*k,3.4*k);c.restore();return}
  if(HAUT[e.typ]){const s=hit?HAUT.weiss():HAUT[e.typ](),arm=['zombie','wuestenzombie','ertrunkener'].includes(e.typ)?-1.45:e.typ==='skelett'&&e.b?1.4:e.typ==='waechter'&&e.b?Math.sin(t*6)*.5+.6:0;if(e.typ==='enderman'){c.save();c.translate(X,Y);c.scale(.72,1);doll(c,s,0,0,T*M.h/32,e.walk||0,f,arm);c.restore();return}doll(c,s,X,Y,T*M.h/32,e.walk||0,f,arm);
    if(e.typ==='waechter'&&!hit){const u=T*M.h/32;c.fillStyle='#1fa3a8';for(const x of[-5,4]){c.fillRect(X+x*u,Y-37*u,1.6*u,7*u);c.fillRect(X+(x<0?x-2:x+1)*u,Y-37*u,3*u,1.6*u)}}return}
  const w=e.walk||0;(TIER[e.typ]||TIER.schleim)((x,y,b,h,col)=>{c.fillStyle=hit&&col.length<8?'#ffffff':col;const L=f>0?X+x*k:X-(x+b)*k;c.fillRect(Math.round(L),Math.round(Y-(y+h)*k),Math.ceil(b*k),Math.ceil(h*k))},Math.sin(w)*1.6,{...e,walk:w},t+e.id%7)}
return{tex,url,wzUrl,wand,ton,start,own,doll,tier,HAUT,TIER,STOFF,DING}})();
