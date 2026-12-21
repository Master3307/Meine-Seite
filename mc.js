'use strict';
/* Minecraft-Welt: „Tiefbau“. Seitenansicht zum Graben, Bauen und Werken, Welt liegt im Browser des Besuchers. */
GAMES.mc=(()=>{
let WX=76; // Breite der Welt, online sind es BREIT Blöcke
const WY=58,BREIT=200,WKEY='was-justus-zockt-welt',OKEY='was-justus-zockt-online',REACH=4.8;
/* n Name, h Härte in Sekunden, s Steinwerkzeug nötig ab Stufe, d Drop, c Farbe für Krümel */
const B=[null,{n:'Laubboden',h:.4,d:2,c:'#e0762a'},{n:'Erde',h:.4,c:'#8a5a36'},{n:'Stein',h:1.1,s:1,c:'#8f8a86'},{n:'Schiefer',h:1.5,s:1,c:'#575466'},{n:'Stamm',h:.9,c:'#6b4226'},{n:'Laub',h:.18,d:0,c:'#d8621f'},{n:'Bretter',h:.5,c:'#c08a52'},{n:'Kohle',h:1.2,s:1,c:'#2b2a35'},{n:'Eisen',h:1.4,s:2,c:'#e0a178'},{n:'Kristall',h:1.7,s:3,c:'#45dccb'},{n:'Fackel',h:.05,c:'#ffd25a',soft:1},{n:'Urgestein',h:1e9,c:'#222'}];
const PICK=['Hand','Holzspitzhacke','Steinspitzhacke','Eisenspitzhacke'],SP=[1,1,1.9,3.3];
const RC=[{n:'4 Bretter',i:7,need:[[5,1]],f:()=>give(7,4)},{n:PICK[1],p:1,need:[[7,5]],f:()=>g.pick=1,ok:()=>g.pick<1},{n:PICK[2],p:2,need:[[3,8],[7,2]],f:()=>g.pick=2,ok:()=>g.pick===1},{n:PICK[3],p:3,need:[[9,4],[8,1],[7,2]],f:()=>g.pick=3,ok:()=>g.pick===2},{n:'4 Fackeln',i:11,need:[[8,1],[7,1]],f:()=>give(11,4)}];
const GOAL=[['Fälle einen Baum: 3 Stämme',()=>g.got[5]>=3],['Werkbank: Bretter herstellen',()=>g.made>=1],['Werkbank: Holzspitzhacke bauen',()=>g.pick>=1],['Sammle 8 Steine',()=>g.got[3]>=8],['Werkbank: Steinspitzhacke bauen',()=>g.pick>=2],['Finde Kohle und bau Fackeln',()=>g.lit],['Finde 4 Eisen, tiefer als 12',()=>g.got[9]>=4],['Werkbank: Eisenspitzhacke bauen',()=>g.pick>=3],['Finde 3 Kristalle ganz unten',()=>g.got[10]>=3]];
let w=800,h=500,T=48,g=null,t=0,tex=[],url=[],skin=null,ptr=null,act_=null,lc=null,keyb={};

/* ---------- Pixel-Texturen ---------- */
function rng(s){return()=>(s=Math.imul(s^s>>>15,1|s),s^=s+Math.imul(s^s>>>7,61|s),((s^s>>>14)>>>0)/4294967296)}
function paint(seed,f){const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d'),r=rng(seed);f((X,Y,k,a=1,b=1)=>{x.fillStyle=k;x.fillRect(X,Y,a,b)},r);return c}
const speck=(p,r,cs,n,mw=3)=>{for(let i=0;i<n;i++)p(r()*16|0,r()*16|0,cs[r()*cs.length|0],1+(r()*mw|0),1+(r()*2|0))};
function textures(){
  const earth=(p,r)=>{p(0,0,'#8a5a36',16,16);speck(p,r,['#7a4c2b','#9c6a42','#6b4226'],26)},stone=(p,r)=>{p(0,0,'#8f8a86',16,16);speck(p,r,['#817c79','#9d9894','#86817d'],22,5);[[2,4,5],[9,3,4],[5,9,6],[12,11,3],[1,13,4]].forEach(([x,y,n])=>{p(x,y,'#6f6a68',n,1);p(x+n-1,y+1,'#6f6a68',1,1)})},slate=(p,r)=>{p(0,0,'#5a5769',16,16);for(let y=1;y<16;y+=3){p(0,y,'#4a4758',16,1);p(r()*8|0,y+1,'#6b687c',4+(r()*6|0),1)}speck(p,r,['#504d5f','#63607a'],10)};
  const lump=(p,r,a,b,c,n)=>{for(let i=0;i<n;i++){const x=1+(r()*11|0),y=1+(r()*11|0);p(x,y+1,a,4,2);p(x+1,y,a,2,4);p(x+1,y+1,b,2,1);p(x+1,y+3,c,2,1)}};
  tex=[null,
    paint(11,(p,r)=>{earth(p,r);for(let x=0;x<16;x++){const d=3+(r()*4|0);p(x,0,'#e0762a',1,d);p(x,d,'#a8481a',1,1)}speck((x,y,k,a,b)=>p(x,y%3,k,a,1),r,['#f39a45','#c55a1c','#ffb867'],16,2)}),
    paint(22,earth),paint(33,stone),paint(44,slate),
    paint(55,(p,r)=>{for(let x=0;x<16;x++)p(x,0,['#6b4226','#5a361e','#7d5030','#63401f'][r()*4|0],1,16);for(let i=0;i<7;i++)p(r()*15|0,r()*13|0,'#452815',1,3)}),
    paint(66,(p,r)=>{p(0,0,'#c9541a',16,16);speck(p,r,['#f08a2e','#e0702a','#a8400f','#ffac4d','#8a300a'],46,3)}),
    paint(77,(p,r)=>{p(0,0,'#c08a52',16,16);for(let y=0;y<16;y+=4){p(0,y+3,'#8f6034',16,1);p((y*5+3)%16,y,'#8f6034',1,3);p(r()*10|0,y+1,'#d09c63',4,1)}}),
    paint(88,(p,r)=>{stone(p,r);lump(p,r,'#25242e','#4b4a5a','#15141b',4)}),paint(99,(p,r)=>{stone(p,r);lump(p,r,'#d8966a','#f7cfae','#a5653c',4)}),
    paint(110,(p,r)=>{slate(p,r);[[2,3],[9,1],[6,9],[12,10]].forEach(([x,y])=>{p(x+1,y,'#b8fff5',1,1);p(x,y+1,'#45dccb',3,3);p(x+1,y+1,'#d9fffa',1,2);p(x,y+4,'#1b9c90',3,1);p(x+1,y+5,'#1b9c90',1,1)})}),
    paint(121,(p)=>{p(7,7,'#8f6034',2,9);p(8,7,'#6b4226',1,9);p(6,3,'#ff8a1f',4,4);p(7,2,'#ffd25a',2,4);p(7,4,'#fff6c9',2,2)}),
    paint(132,(p,r)=>{p(0,0,'#2c2a33',16,16);speck(p,r,['#1b1a20','#3d3a46','#4a4754'],40,4)})];
  const pk=(a,b)=>paint(7,(p)=>{for(let i=0;i<9;i++)p(3+i,13-i,'#8f6034',1,2),p(4+i,13-i,'#6b4226',1,1);[[4,2,7,2],[10,3,3,2],[12,5,2,6],[3,3,2,1]].forEach(q=>p(q[0],q[1],a,q[2],q[3]));[[5,2,5,1],[13,6,1,3]].forEach(q=>p(q[0],q[1],b,q[2],q[3]))});
  const pc=[null,pk('#a06a3a','#d09c63'),pk('#8f8a86','#c4bfba'),pk('#d8966a','#fbe0cb')];url=tex.map(c=>c&&c.toDataURL());url.p=pc.map(c=>c&&c.toDataURL());
  const r=document.documentElement.style,dark=(c,a)=>{const q=document.createElement('canvas');q.width=q.height=16;const x=q.getContext('2d');x.drawImage(c,0,0);x.fillStyle=`rgba(18,9,4,${a})`;x.fillRect(0,0,16,16);return q.toDataURL()};
  r.setProperty('--t-earth',`url(${dark(tex[2],.5)})`);r.setProperty('--t-stone',`url(${url[3]})`);r.setProperty('--t-slate',`url(${dark(tex[4],.42)})`);r.setProperty('--t-plank',`url(${url[7]})`);r.setProperty('--t-turf',`url(${url[1]})`)}

/* Eigene Standardfigur im üblichen 64×64-Skin-Raster (Seite, Vorderseite, Seite) */
function own(a='#e8a52a',b='#cf8e1c',d='#b97c14'){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),f=(X,Y,W,H,k)=>{x.fillStyle=k;x.fillRect(X,Y,W,H)};
  f(0,8,24,8,'#e0a077');f(0,8,24,3,'#d8402f');f(0,10,24,1,'#f4ead8');f(0,11,5,4,'#6b3a1c');f(19,11,5,4,'#6b3a1c');f(3,12,1,2,'#c98558');f(9,12,2,1,'#fff');f(13,12,2,1,'#fff');f(10,12,1,1,'#2b1a10');f(13,12,1,1,'#2b1a10');f(11,14,2,1,'#a8583c');
  f(16,20,16,12,a);f(16,20,16,2,'#1fa093');f(22,22,2,3,'#1fa093');f(23,25,2,7,d);f(16,30,16,1,'#6b4226');f(23,30,2,1,'#ffe08a');f(16,22,4,8,b);
  for(const[X,Y]of[[40,20],[32,52]]){f(X,Y,12,12,a);f(X,Y+8,12,1,d);f(X,Y+9,12,3,'#e0a077')}for(const[X,Y]of[[0,20],[16,52]]){f(X,Y,12,12,'#3d4a6b');f(X,Y+9,12,3,'#4a2c18')}return c}
/* Figur im Dreiviertelblick: links die Seite, rechts die Vorderseite. Füße bei (x,y), k Pixel je Skin-Pixel */
function doll(c,s,x,y,k,walk=0,flip=1,arm=0){
  const old=s.height<64,sw=Math.sin(walk)*.62;c.save();c.imageSmoothingEnabled=false;c.translate(x,y);c.scale(flip,1);
  const cube=(X,Y,D,W,H,u,v,o,m)=>{const d=D*.42*k,w=W*.66*k,L=X-(d+w)/2,h=H*k,dr=(a,b,e)=>{c.drawImage(s,a,b,D,H,L-e,Y-e,d+e+.5,h+2*e);if(m){c.save();c.translate(L+d+w,0);c.scale(-1,1);c.drawImage(s,a+D,b,W,H,-e,Y-e,w+e,h+2*e);c.restore()}else c.drawImage(s,a+D,b,W,H,L+d,Y-e,w+e,h+2*e)};
    dr(u,v,0);c.fillStyle='#14081040';c.fillRect(L,Y,d+.5,h);if(o&&!old||o&&H===8)dr(o[0],o[1],.35*k)};
  const limb=(X,Y,a,u,v,o,m)=>{c.save();c.translate(X*k,Y*k);c.rotate(a);cube(0,0,4,4,12,u,v,o,m);c.restore()};
  limb(2.6,-24,-sw,old?40:32,old?20:52,[48,52],old);limb(1.2,-12,-sw,old?0:16,old?20:52,[0,52],old);limb(-.7,-12,sw,0,20,[0,36]);
  cube(0,-24*k,4,8,12,16,20,[16,36]);cube(.4*k,-32*k,8,8,8,0,8,[32,8]);limb(-2.9,-23.8,sw-arm,40,20,[40,36]);c.restore()}

/* ---------- Welt ---------- */
const at=(x,y)=>x<0||x>=WX||y>=WY?12:y<0?0:g.m[y*WX+x],solid=(x,y)=>{const b=at(x,y);return b>0&&!B[b].soft};
const set=(x,y,b)=>{g.m[y*WX+x]=b;g.dirty=true;g.relight=true};
function gen(mode){
  const r=rng(Math.random()*1e9|0),p=[r()*9,r()*9,r()*9],m=new Uint8Array(WX*WY),sx=WX>>1,top=[],mal=n=>Math.round(n*WX/76);
  for(let x=0;x<WX;x++)top[x]=Math.round(15+Math.sin(x*.13+p[0])*2.6+Math.sin(x*.31+p[1])*1.3);for(let x=sx-2;x<=sx+9;x++)top[x]=top[sx-2];
  for(let x=0;x<WX;x++)for(let y=top[x];y<WY;y++){const d=y-top[x];m[y*WX+x]=y>=WY-1||y===WY-2&&r()<.5?12:d===0?1:d<4+Math.sin(x*.5+p[2])*1.4?2:y<40+Math.sin(x*.4)*2?3:4}
  for(let i=0;i<mal(19);i++){let x=r()*WX,y=24+r()*(WY-30),a=r()*TAU;const n=34+r()*60;for(let j=0;j<n;j++){const R=.9+Math.sin(j*.3+i)*.5+r()*.5;for(let Y=Math.floor(y-R);Y<=y+R;Y++)for(let X=Math.floor(x-R);X<=x+R;X++)if(X>0&&X<WX-1&&Y<WY-2&&Y>top[X]+4&&Math.hypot(X-x,Y-y)<=R)m[Y*WX+X]=0;a+=(r()-.5)*.9;x+=Math.cos(a)*.9;y+=Math.sin(a)*.6;if(y<top[clamp(Math.round(x),0,WX-1)]+6)a=Math.abs(a)%Math.PI}}
  const vein=(b,n,lo,hi,k)=>{for(let i=0;i<n;i++){let x=1+(r()*(WX-2)|0),y=lo+(r()*(hi-lo)|0);for(let j=0;j<k+r()*3;j++){const q=y*WX+x;if(m[q]===3||m[q]===4)m[q]=b;x=clamp(x+(r()*3|0)-1,1,WX-2);y=clamp(y+(r()*3|0)-1,lo,hi)}}};
  vein(8,mal(34),20,52,4);vein(9,mal(24),28,54,3);vein(10,mal(11),46,WY-3,2);
  for(let x=3;x<WX-3;x+=4+(r()*5|0)){if(x>sx-5&&x<sx+12)continue;const y=top[x],n=4+(r()*3|0);for(let i=1;i<=n;i++)m[(y-i)*WX+x]=5;for(let Y=-2;Y<=1;Y++)for(let X=-2;X<=2;X++){const a=x+X,b=y-n+Y-1;if(a>0&&a<WX&&b>=0&&!m[b*WX+a]&&!(Math.abs(X)===2&&(Y===-2||r()<.3)))m[b*WX+a]=6}}
  const y=top[sx];for(let X=2;X<=8;X++)for(let Y=1;Y<=5;Y++){const e=X===2||X===8,k=(y-Y)*WX+sx+X;m[k]=Y===5?5:Y===4?7:e?(X===2&&Y<3?0:7):0}m[(y-3)*WX+sx+4]=11;m[(y-2)*WX+sx+8]=0;for(let X=1;X<=9;X++)if(!m[(y-5)*WX+sx+X])m[(y-5)*WX+sx+X]=5;
  return{m,top,mode,p:{x:sx,y:y-.01,vx:0,vy:0,f:1,walk:0,hp:6,inv:0,reg:0},inv:mode==='kreativ'?[1,2,3,7,5,11,10].map(b=>({b,n:999})):[],sel:0,pick:mode==='kreativ'?3:0,got:Array(13).fill(0),made:0,lit:false,goal:0,time:0,day:.2,crit:[],fx:[],tx:[],relight:true}}
const b64=a=>{let s='';for(const v of a)s+=String.fromCharCode(v+65);return s},unb=s=>Uint8Array.from(s,c=>c.charCodeAt(0)-65);
function store(){
  if(!g||g.demo)return;const s={p:[g.p.x,g.p.y,g.p.hp],inv:g.inv,sel:g.sel,pick:g.pick,got:g.got,made:g.made,lit:g.lit,goal:g.goal,time:g.time};
  try{if(g.on)localStorage.setItem(OKEY,JSON.stringify({...load(OKEY),[g.on]:{...s,id:g.wid}}));else localStorage.setItem(WKEY,JSON.stringify({m:b64(g.m),top:g.top,mode:g.mode,...s,day:g.day}));g.dirty=false}catch(e){}}
function restore(){const d=load(WKEY);if(!d||!d.m||d.m.length!==WX*WY)return null;return{...d,m:unb(d.m),p:{x:d.p[0],y:d.p[1],vx:0,vy:0,f:1,walk:0,hp:d.p[2]||6,inv:0,reg:0},crit:[],fx:[],tx:[],relight:true}}
function light(){
  g.relight=false;const S1=new Uint8Array(WX*WY),L=new Uint8Array(WX*WY);
  const flood=(A,q)=>{for(let i=0;i<q.length;i++){const k=q[i],x=k%WX,y=k/WX|0,v=A[k];for(const[X,Y]of[[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){if(X<0||X>=WX||Y<0||Y>=WY)continue;const n=Y*WX+X,b=g.m[n],nv=v-(b&&!B[b].soft?b===6?2:4:1);if(nv>A[n]){A[n]=nv;q.push(n)}}}};
  const q=[],u=[];for(let x=0;x<WX;x++)for(let y=0;y<WY;y++){const b=g.m[y*WX+x];if(b&&!B[b].soft&&b!==6)break;S1[y*WX+x]=15;q.push(y*WX+x)}flood(S1,q);
  g.m.forEach((b,k)=>{if(b===11){L[k]=14;u.push(k)}if(b===10){L[k]=6;u.push(k)}});flood(L,u);g.sky=S1;g.lamp=L}
const sun=()=>clamp(Math.sin(g.day*TAU)*2.2+.75,.16,1),lum=(x,y)=>{if(y<0)return sun();const k=y*WX+x;return Math.max(g.sky[k]/15*sun(),g.lamp[k]/15)};

/* ---------- Spieler ---------- */
const give=(b,n=1)=>{if(g.mode==='kreativ')return true;let s=g.inv.find(s=>s&&s.b===b);if(!s){if(g.inv.length>=8){note('Dein Inventar ist voll');return false}s={b,n:0};g.inv.push(s)}s.n+=n;bar();return true};
const have=b=>g.mode==='kreativ'?999:(g.inv.find(s=>s.b===b)||{n:0}).n;
const take=(b,n)=>{if(g.mode==='kreativ')return;const i=g.inv.findIndex(s=>s.b===b);if(i<0)return;g.inv[i].n-=n;if(g.inv[i].n<=0){g.inv.splice(i,1);g.sel=Math.min(g.sel,g.inv.length)}bar()};
const note=(m,ms=2200)=>{put('mcMsg',m);clearTimeout(note.t);note.t=setTimeout(()=>put('mcMsg',''),ms)};
const hits=(x,y,W=.3,H=1.75)=>{for(let Y=Math.floor(y-H);Y<=Math.floor(y-.001);Y++)for(let X=Math.floor(x-W);X<=Math.floor(x+W-.001);X++)if(solid(X,Y))return true;return false};
function body(p,dt,W,H){
  p.y+=p.vy*dt;p.gr=false;if(hits(p.x,p.y,W,H)){if(p.vy>0){p.y=Math.floor(p.y-.001);for(let i=0;i<3&&hits(p.x,p.y,W,H);i++)p.y--;p.gr=true}else{p.y=Math.ceil(p.y-H)+H+.001}p.fall=p.vy;p.vy=0}
  const ox=p.x;p.x=clamp(p.x+p.vx*dt,W,WX-W);if(hits(p.x,p.y,W,H)){p.x=ox;p.wall=true}else p.wall=false}
function ouch(dx){const p=g.p;if(p.inv>0||g.mode==='kreativ')return;p.hp--;p.inv=1.1;p.vy=-6;p.vx=dx*7;p.kb=.22;Snd.tone(220,90,.16,'square',.07);hearts();if(p.hp<=0){p.hp=6;const x=WX>>1;p.x=x;p.y=g.top[x]-.01;p.vx=p.vy=0;while(hits(p.x,p.y))p.y--;if(!g.on)g.crit=[];note('Zurück am Start. Deine Sachen hast du noch.',3200);hearts()}}
const cell=()=>ptr?{x:Math.floor((ptr.x-w/2)/T+g.cx),y:Math.floor((ptr.y-h/2)/T+g.cy)}:null;
const inReach=c=>Math.hypot(c.x+.5-g.p.x,c.y+.5-(g.p.y-1))<REACH,steht=(p,x,y)=>x+1>p.x-.3&&x<p.x+.3&&y+1>p.y-1.75&&y<p.y;
/* Online bleibt das Starthaus stehen */
const tabu=(x,y)=>{const s=WX>>1,q=g.top[s];return x>=s-1&&x<=s+9&&y>=q-6&&y<=q},zu=c=>{if(!g.on||!tabu(c.x,c.y))return false;if(!g.no||t-g.no>1.6){g.no=t;note('Das Starthaus bleibt stehen, damit es alle finden.')}return true};
function crumbs(x,y,b,n=9){for(let i=0;i<n;i++)g.fx.push({x:x+Math.random(),y:y+Math.random(),vx:rnd(-3,3),vy:rnd(-5,0),l:rnd(.3,.7),c:B[b].c,s:rnd(2,5)})}
function mine(c,dt){
  const b=at(c.x,c.y);if(!b||b===12||!inReach(c)||zu(c)){g.br=null;return}
  const K=B[b],free=g.mode==='kreativ';if(!free&&(K.s||0)>g.pick){if(!g.no||t-g.no>1.6){g.no=t;note(`${K.n}: dafür brauchst du eine ${PICK[K.s]}`)}g.br=null;return}
  if(!g.br||g.br.x!==c.x||g.br.y!==c.y)g.br={x:c.x,y:c.y,v:0};g.br.v+=dt/(free?.12:K.h/(K.s?SP[g.pick]:1+g.pick*.35));g.p.arm=.2;
  if((g.snd=(g.snd||0)-dt)<=0){g.snd=.2;Snd.noise(.06,.05,K.s?1900:800);crumbs(c.x,c.y,b,2)}
  if(g.br.v>=1){g.br=null;set(c.x,c.y,0);crumbs(c.x,c.y,b);Snd.noise(.12,.08,K.s?1500:600);if(zs)zs.abgebaut++;if(g.on){Netz.sag(['a',c.x,c.y,g.pick]);return} // der Server prüft und schickt die Beute
    const d=beute(b);if(d){fund(d,c.x,c.y);if(zs&&ERZ[d])zs[ERZ[d]]++}
    if(at(c.x,c.y-1)===11){set(c.x,c.y-1,0);give(11)}}}
/* Was ein Block hergibt. Im Laub steckt manchmal ein Stamm. */
const beute=b=>b===6?Math.random()<.06?5:0:B[b].d===undefined?b:B[b].d;
function fund(d,x,y){if(!give(d))return;g.got[d]++;g.dirty=true;if(g.mode!=='kreativ')g.tx.push({x:x+.5,y,s:'+1 '+B[d].n,l:1})}
/* Für Erfolge und Bestenliste: was seit der letzten Meldung passiert ist. Online zählt der Server selbst mit. */
let zs=null;const ERZ={5:'holz',8:'kohle',9:'eisen',10:'kristall'};
const zneu=()=>({zeit:0,abgebaut:0,gebaut:0,holz:0,kohle:0,eisen:0,kristall:0,schleim:0,tiefe:0,ziele:0,fertig:0,kreativ:g.mode==='kreativ'?1:0,online:g.on?1:0});
function melde(){const z=zs;if(!z||!(z.abgebaut||z.gebaut||z.schleim||z.ziele||z.fertig||z.tiefe))return;zs=zneu();if(window.Konto){Konto.lauf('mc',{...z,zeit:Math.round(z.zeit)});if(!zs.online)Konto.start('mc')}}
const passt=(x,y)=>{const b=at(x,y);return(!b||B[b].soft&&b!==11)&&y>=1&&[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>solid(x+u,y+v))};
function place(c){
  const s=g.inv[g.sel-1];if(!s||!passt(c.x,c.y)||!inReach(c)||zu(c))return;
  if(!B[s.b].soft&&(steht(g.p,c.x,c.y)||g.on&&[...g.leute.values()].some(p=>steht(p,c.x,c.y))))return;
  if(g.pl===c.x+','+c.y)return;g.pl=c.x+','+c.y;set(c.x,c.y,s.b);if(zs)zs.gebaut++;if(g.on)Netz.sag(['s',c.x,c.y,s.b]);if(s.b===11)g.lit=true;g.built=(g.built||0)+1;take(s.b,1);g.p.arm=.2;Snd.tone(150,90,.07,'square',.06);Snd.noise(.05,.05,700)}
function strike(c){const x=c.x+.5,y=c.y+.5,e=g.crit.find(e=>Math.abs(e.x-x)<1&&Math.abs(e.y-.4-y)<1);if(!e||Math.hypot(e.x-g.p.x,e.y-g.p.y+1)>3.6)return false;e.hit=.12;g.p.arm=.2;Snd.tone(330,150,.1,'square',.06);
  if(g.on){Netz.sag(['h',e.id,g.pick]);return true}if(treffer(e,g.p,g.pick)){platzt(e);fund(8,e.x-.5,e.y-1);if(zs)zs.schleim++}return true}
function treffer(e,p,pk){e.hp-=1+pk;e.vx=Math.sign(e.x-p.x)*7;e.vy=-5;e.kb=.3;if(e.hp>0)return false;g.crit=g.crit.filter(q=>q!==e);return true}
const platzt=e=>{for(let i=0;i<12;i++)g.fx.push({x:e.x,y:e.y-.4,vx:rnd(-4,4),vy:rnd(-6,0),l:.7,c:pick(['#9b5de5','#f6e27f','#5f2fa3']),s:5})};
/* Schleimwürfel im Dunkeln. ps sind alle Spieler der Welt, online rechnet das der Server. */
function critters(dt,ps){
  if(g.mode!=='kreativ')for(const p of ps)if(Math.random()<dt*.35&&g.crit.filter(e=>Math.abs(e.x-p.x)<24).length<4){const x=Math.floor(p.x+(Math.random()<.5?-1:1)*rnd(8,13)),y=Math.floor(p.y+rnd(-5,6));if(x>1&&x<WX-1&&y>1&&y<WY-2&&!solid(x,y)&&solid(x,y+1)&&lum(x,y)<.3)g.crit.push({id:g.cn=(g.cn||0)+1,x:x+.5,y:y+.99,vx:0,vy:0,hp:3,j:rnd(.4,1.4),p:rnd(0,9),hit:0})}
  for(const e of g.crit){const p=ps.reduce((a,b)=>dist(b,e)<dist(a,e)?b:a);e.p+=dt;e.hit-=dt;e.kb=(e.kb||0)-dt;e.vy=Math.min(16,e.vy+26*dt);const d=p.x-e.x;if(e.gr&&e.kb<=0){e.vx*=.8;if((e.j-=dt)<=0){e.j=rnd(.7,1.5);e.vy=-7.4;e.vx=(Math.abs(d)<9&&Math.abs(p.y-e.y)<6?Math.sign(d):pick([-1,1]))*3.1}}body(e,dt,.38,.72)}
  g.crit=g.crit.filter(e=>ps.some(p=>Math.abs(e.x-p.x)<24)&&(lum(clamp(Math.floor(e.x),0,WX-1),clamp(Math.floor(e.y-.5),0,WY-1))<.75||Math.random()>dt*.5))}
const left=()=>ST.keys.has('KeyA')||ST.keys.has('ArrowLeft')||keyb.l,right=()=>ST.keys.has('KeyD')||ST.keys.has('ArrowRight')||keyb.r,up=()=>ST.keys.has('KeyW')||ST.keys.has('ArrowUp')||ST.keys.has('Space')||keyb.u,down_=()=>ST.keys.has('KeyS')||ST.keys.has('ArrowDown')||keyb.d;
function update(dt){
  t+=dt;g.time+=dt;g.day=(g.day+dt/170)%1;const p=g.p,X=(right()?1:0)-(left()?1:0),fly=g.mode==='kreativ';
  p.kb=(p.kb||0)-dt;p.inv-=dt;p.arm=Math.max(0,(p.arm||0)-dt);if(p.kb<=0)p.vx=lerp(p.vx,X*(fly?7:4.7),Math.min(1,dt*14));if(X){p.f=X;p.walk+=dt*11}else p.walk=lerp(p.walk,Math.round(p.walk/Math.PI)*Math.PI,Math.min(1,dt*12));
  if(fly){p.vy=lerp(p.vy,((down_()?1:0)-(up()?1:0))*7,Math.min(1,dt*12))}else{p.vy=Math.min(20,p.vy+27*dt);p.co=p.gr?.1:(p.co||0)-dt;if(up()&&p.co>0){p.vy=-9.4;p.co=0;Snd.tone(180,300,.07,'square',.025)}}
  body(p,dt,.3,1.75);if(p.gr&&p.fall>17&&!fly){p.fall=0;ouch(0)}if(!fly&&(p.reg+=dt)>9){p.reg=0;if(p.hp<6){p.hp++;hearts()}}
  if(p.wall&&X&&p.gr&&!fly&&ST.touch)p.vy=-9.4;
  if(ST.keys.has('KeyF')){const fx=Math.floor(p.x+p.f*.8),c=down_()?{x:Math.floor(p.x),y:Math.floor(p.y+.1)}:up()&&false?null:solid(fx,Math.floor(p.y-1.4))?{x:fx,y:Math.floor(p.y-1.4)}:{x:fx,y:Math.floor(p.y-.4)};if((g.kf=(g.kf||0)-dt)<=0&&strike(c))g.kf=.35;else mine(c,dt)}
  else if(ptr&&act_){const c=cell();if(act_==='hit'){if((g.kf=(g.kf||0)-dt)<=0){g.kf=.35;if(!strike(c))act_='mine'}}else if(act_==='mine'){if((g.kf=(g.kf||0)-dt)<=0&&strike(c))g.kf=.35;else mine(c,dt)}else place(c);if(act_)p.f=c.x+.5>p.x?1:-1}else g.br=null;
  if(g.on)fremde(dt);else critters(dt,[p]);for(const e of g.crit)if(Math.abs(e.x-p.x)<.66&&e.y>p.y-1.8&&e.y-.7<p.y){ouch(Math.sign(p.x-e.x)||1);break}
  for(const f of g.fx){f.l-=dt;f.vy+=18*dt;f.x+=f.vx*dt;f.y+=f.vy*dt}g.fx=g.fx.filter(f=>f.l>0);for(const x of g.tx){x.l-=dt;x.y-=dt}g.tx=g.tx.filter(x=>x.l>0);
  cam(Math.min(1,dt*8));
  if(g.mode!=='kreativ'){if(g.goal<GOAL.length&&GOAL[g.goal][1]()){g.goal++;if(zs)zs.ziele++;Snd.ok();toast(g.goal<GOAL.length?'Ziel erreicht':'Alle Ziele geschafft!');if(g.goal===GOAL.length&&!g.on){const r=S.rec.mc=S.rec.mc&&S.rec.mc.time?S.rec.mc:{time:1e9};r.time=Math.min(r.time,Math.round(g.time));save();store();if(zs){zs.fertig=Math.round(g.time);melde()}win();return}}put('mcGoal',g.goal<GOAL.length?GOAL[g.goal][0]:'Geschafft! Bau, was du willst.')}else put('mcGoal','Kreativmodus: alles da, du kannst fliegen.');
  const tief=Math.max(0,Math.round(p.y-g.top[clamp(Math.floor(p.x),0,WX-1)]));put('mcDep',tief);
  if(zs){zs.tiefe=Math.max(zs.tiefe,tief);zs.zeit+=dt;if(zs.zeit>=180)melde()}
  if((g.sv=(g.sv||0)+dt)>6){g.sv=0;g.dirty&&store()}}
const cam=k=>{const vx=w/2/T,vy=h/2/T,X=2*vx>WX?WX/2:clamp(g.p.x,vx,WX-vx),Y=Math.min(WY-vy,g.p.y-1.2-(h<480?.6:0));g.cx=g.cx===undefined?X:lerp(g.cx,X,k);g.cy=g.cy===undefined?Y:lerp(g.cy,Y,k)};
function win(){const r=S.rec.mc,m=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');over(`<div class="box"><h2>Drei Kristalle gefunden!</h2><p>Du hast alle Ziele geschafft. Deine Welt bleibt gespeichert.</p><dl class="res"><div><dt>Deine Zeit</dt><dd>${m(g.time)}</dd></div><div><dt>Bestzeit</dt><dd>${m(r.time)}</dd></div></dl><div class="stack"><button class="btn" data-act="resume">Weiterbauen</button><button class="btn alt" data-act="menu">Hauptmenü</button></div></div>`)}
const toast=m=>{const e=$('mcToast');if(!e)return;e.textContent=m;e.className='toast in';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='toast',2600)};
const hearts=()=>{const e=$('mcHp');if(e)e.innerHTML=g.mode==='kreativ'?'':[0,1,2,3,4,5].map(i=>`<svg viewBox="0 0 9 8" class="${i<g.p.hp?'':'off'}"><path d="M1 0h3v1h1V0h3v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z"/><path d="M1 1h2v1H2v1H1z" class="hi"/></svg>`).join('')};
function bar(){const e=$('mcBar');if(!e||!g)return;let s=`<button data-hud="slot" data-i="0" class="${g.sel===0?'on':''}" aria-label="${PICK[g.pick]}">${g.pick?`<img src="${url.p[g.pick]}" alt="">`:'<svg viewBox="0 0 16 16"><path d="M5 2h2v5h1V1h2v6h1V2h2v7l-1 5H6L3 9V7h2z" fill="#e0a077"/></svg>'}</button>`;for(let i=1;i<9;i++){const k=g.inv[i-1];s+=`<button data-hud="slot" data-i="${i}" class="${g.sel===i?'on':''}" aria-label="${k?B[k.b].n:'Leer'}">${k?`<img src="${url[k.b]}" alt=""><b>${k.n>99?'∞':k.n}</b>`:''}</button>`}e.innerHTML=s;const k=g.inv[g.sel-1];put('mcSel',g.sel===0?PICK[g.pick]:k?B[k.b].n:'')}
function craft(){
  if(!g)return;setMode('pick');act_=null;ptr=null;
  menu(`<div class="box wide craft"><h2>Werkbank</h2><div class="rcs">${RC.map((r,i)=>{const can=(!r.ok||r.ok())&&r.need.every(([b,n])=>have(b)>=n),done=r.p&&g.pick>=r.p;return`<button class="rc" data-act="craft" data-i="${i}" ${can?'':'disabled'}><span class="slot"><img src="${r.p?url.p[r.p]:url[r.i]}" alt=""></span><span class="rn">${r.n}<small>${done?'hast du schon':r.need.map(([b,n])=>`<i class="${have(b)>=n?'ok':''}"><img src="${url[b]}" alt="">${B[b].n} ${Math.min(have(b),n)}/${n}</i>`).join('')}</small></span></button>`}).join('')}</div><button class="btn" data-act="close">Zurück ins Spiel</button></div>`);$('menu').querySelector('button:not([disabled])').focus({preventScroll:true})}

/* ---------- Zeichnen ---------- */
function resize(){w=ST.w;h=ST.h;T=w>=640&&h>=420?48:ST.dpr>1.4?40:32;if(!tex.length)textures();if(!skin)setSkin(load('was-justus-zockt-skin'));if(g){g.cx=undefined;cam(1)}}
const mix=(a,b,u)=>{const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),A=p(a),Z=p(b);return`rgb(${A.map((v,i)=>Math.round(lerp(v,Z[i],u))).join()})`};
function draw(c){
  if(!g)return;if(g.relight)light();c.imageSmoothingEnabled=false;
  const s=sun(),n=(s-.16)/.84,X0=Math.floor(g.cx-w/2/T),Y0=Math.floor(g.cy-h/2/T),cols=Math.ceil(w/T)+2,rows=Math.ceil(h/T)+2,sx=x=>Math.round((x-g.cx)*T+w/2),sy=y=>Math.round((y-g.cy)*T+h/2);
  /* Himmel, eckige Sonne, Wolken, Stufenhügel */
  const hz=clamp(sy(16),0,h),G=c.createLinearGradient(0,0,0,Math.max(60,hz));G.addColorStop(0,mix('#141433','#f39a45',n));G.addColorStop(1,mix('#3a2a55','#ffe6ad',n));c.fillStyle=G;c.fillRect(0,0,w,h);
  if(n<.5){c.fillStyle='#fff';for(let i=0;i<46;i++){c.globalAlpha=(1-n*2)*(.4+.6*((i*7)%5)/5);c.fillRect((i*97)%w,(i*53)%Math.max(60,hz-60),3,3)}c.globalAlpha=1}
  const q=Math.max(40,T),a=g.day*TAU,ox=w/2-Math.cos(a)*w*.42,oy=hz-40-Math.sin(a)*hz*.8;c.fillStyle='#fffbe0';c.fillRect(ox-q*.6,oy-q*.6,q*1.2,q*1.2);c.fillStyle='#ffe08a';c.fillRect(ox-q*.42,oy-q*.42,q*.84,q*.84);const mx=w/2+Math.cos(a)*w*.42,my=hz-40+Math.sin(a)*hz*.8;c.fillStyle='#e6e9ff';c.fillRect(mx-q*.4,my-q*.4,q*.8,q*.8);c.fillStyle='#b9bfe0';c.fillRect(mx-q*.2,my-q*.1,q*.25,q*.25);
  c.globalAlpha=.75*n+.12;c.fillStyle='#fff8ea';for(let i=0;i<6;i++){const x=((i*260+t*9-g.cx*T*.12)%(w+420)+w+420)%(w+420)-210,y=hz*.12+((i*67)%90);c.fillRect(x,y+14,170,16);c.fillRect(x+26,y,96,16);c.fillRect(x+62,y-12,44,14)}c.globalAlpha=1;
  [[.16,'#d98a4a','#2c2146',74,24],[.34,'#b5622d','#231a3a',40,20]].forEach(([k,d,e,H,st],i)=>{c.fillStyle=mix(e,d,n);const o=g.cx*T*k;for(let x=-((o%st)+st)%st-st;x<w+st;x+=st){const u=Math.floor((x+o)/st),z=Math.round((Math.sin(u*.21+i*2)*2+Math.sin(u*.07+i)*3)*1)*10;c.fillRect(Math.floor(x),hz-H-z,st+1,h)}});
  /* Blöcke */
  const glow=[];
  for(let y=Math.max(0,Y0);y<Math.min(WY,Y0+rows);y++)for(let x=Math.max(0,X0);x<Math.min(WX,X0+cols);x++){
    const b=g.m[y*WX+x],X=sx(x),Y=sy(y),d=y-g.top[x];if((!b||b===11)&&d>=1){c.drawImage(tex[d<4?2:y<40?3:4],X,Y,T,T);c.fillStyle='rgba(14,7,10,.62)';c.fillRect(X,Y,T,T)}
    if(b){c.drawImage(tex[b],X,Y,T,T);if(b!==11){const e=T/16;if(!solid(x,y-1)){c.fillStyle='#ffffff38';c.fillRect(X,Y,T,e)}if(!solid(x,y+1)){c.fillStyle='#0000004d';c.fillRect(X,Y+T-e*1.5,T,e*1.5)}if(!solid(x+1,y)){c.fillStyle='#00000038';c.fillRect(X+T-e,Y,e,T)}if(!solid(x-1,y)){c.fillStyle='#ffffff1f';c.fillRect(X,Y,e,T)}}else glow.push([X+T/2,Y+T*.3,x])}}
  glow.forEach(([X,Y,x])=>{const z=calm?1:1+Math.sin(t*8+x)*.05;c.fillStyle='#ffb84d';[[1.5,.07],[1,.1],[.58,.16]].forEach(([r,a])=>{c.globalAlpha=a;const q=Math.round(r*T*z/6)*6;c.fillRect(X-q,Y-q,q*2,q*2)});c.globalAlpha=1});
  if(g.br){const X=sx(g.br.x),Y=sy(g.br.y),e=T/16,v=g.br.v;c.fillStyle='#150a05b0';[[7,7,2,2],[5,6,2,1],[9,9,3,1],[4,4,1,2],[8,3,1,4],[11,5,1,4],[3,10,3,1],[7,11,1,3],[12,10,1,3],[2,2,2,1],[12,2,2,1],[1,7,2,1],[13,13,2,1],[5,13,2,1]].slice(0,Math.ceil(v*14)).forEach(([a,b,l,m])=>c.fillRect(X+a*e,Y+b*e,l*e,m*e))}
  for(const e of g.crit){const X=sx(e.x),Y=sy(e.y),k=T/16,q=e.gr?0:2,f=c.fillStyle=e.hit>0?'#fff':'#7b3fc4';c.fillRect(X-6*k,Y-(9+q)*k,12*k,(9+q)*k);c.fillStyle=e.hit>0?'#fff':'#9b5de5';c.fillRect(X-6*k,Y-(9+q)*k,12*k,3*k);c.fillRect(X-7*k,Y-(6+q)*k,1*k,4*k);c.fillRect(X+6*k,Y-(6+q)*k,1*k,4*k);c.fillStyle='#5f2fa3';c.fillRect(X-6*k,Y-2*k,12*k,2*k);const L=g.p.x>e.x?1:-1;c.fillStyle='#f6e27f';c.fillRect(X+(L*2-3)*k,Y-(7+q)*k,2*k,3*k);c.fillRect(X+(L*2+1)*k,Y-(7+q)*k,2*k,3*k)}
  if(g.on)for(const q of g.leute.values())doll(c,tracht(q.c),sx(q.x),sy(q.y),T*1.8/32,q.walk,q.f,q.arm>0?1.1+Math.sin(q.arm*30)*.5:0);
  const p=g.p;if(ST.mode!=='menu'&&!(p.inv>0&&Math.sin(t*36)>.2)){doll(c,skin,sx(p.x),sy(p.y),T*1.8/32,p.walk,p.f,p.arm>0?1.1+Math.sin(p.arm*30)*.5:0)}
  g.fx.forEach(f=>{c.fillStyle=f.c;c.fillRect(sx(f.x),sy(f.y),f.s*T/32,f.s*T/32)});
  /* Licht: ein Pixel je Block, weich hochskaliert */
  if(!lc||lc.width!==cols+2||lc.height!==rows+2){lc=document.createElement('canvas');lc.width=cols+2;lc.height=rows+2}const x=lc.getContext('2d'),I=x.createImageData(cols+2,rows+2);
  for(let j=0;j<rows+2;j++)for(let i=0;i<cols+2;i++){const X=X0-1+i,Y=Y0-1+j,k=(j*(cols+2)+i)*4;let l=X<0||X>=WX||Y>=WY?0:lum(X,Y);const d=Math.hypot(X+.5-p.x,Y+.5-p.y+1);l=Math.max(l,clamp(.62-d*.12,0,1));I.data[k]=10;I.data[k+1]=5;I.data[k+2]=20;I.data[k+3]=Y<0||X<0||X>=WX?(X<0||X>=WX)&&Y>14?225:(1-sun())*120:Math.round((1-Math.pow(l,.58))*238)}
  x.putImageData(I,0,0);c.imageSmoothingEnabled=true;c.drawImage(lc,sx(X0-1),sy(Y0-1),(cols+2)*T,(rows+2)*T);c.imageSmoothingEnabled=false;
  if(ST.mode==='play'&&ptr){const k=cell();if(k&&inReach(k)&&k.y>=0&&k.x>=0&&k.x<WX&&k.y<WY){c.strokeStyle='#1a0f08';c.lineWidth=5;c.strokeRect(sx(k.x)+1,sy(k.y)+1,T-2,T-2);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(sx(k.x)+1,sy(k.y)+1,T-2,T-2)}}
  c.textAlign='center';c.font='22px "Jersey 10",monospace';if(g.on)for(const q of g.leute.values()){const X=sx(q.x),Y=sy(q.y-2.02),b=c.measureText(q.n).width+12;c.fillStyle='#140a12a6';c.fillRect(X-b/2,Y-18,b,22);c.fillStyle=Netz.FARBE[q.c];c.fillText(q.n,X,Y-1)}
  c.font='24px "Jersey 10",monospace';g.tx.forEach(x=>{c.globalAlpha=clamp(x.l*1.6,0,1);c.fillStyle='#1a0f08';c.fillText(x.s,sx(x.x)+2,sy(x.y)+2);c.fillStyle='#fff';c.fillText(x.s,sx(x.x),sy(x.y))});c.globalAlpha=1}
/* ---------- Skin ---------- */
function setSkin(u){skin=skin||own();const done=()=>{const c=$('skin');if(c)show()};if(!u){skin=own();done();return}const i=new Image();i.onload=()=>{if(i.width===64&&(i.height===64||i.height===32)){const c=document.createElement('canvas');c.width=64;c.height=i.height;c.getContext('2d').drawImage(i,0,0);skin=c;done()}};i.src=u}
function readSkin(file){const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{if(i.width!==64||i.height!==64&&i.height!==32){put('skinMsg','Das ist kein Skin. Nimm eine PNG-Datei mit 64 × 64 Pixeln.');return}setSkin(r.result);try{localStorage.setItem('was-justus-zockt-skin',JSON.stringify(r.result))}catch(e){}put('skinMsg','Skin geladen. Deine Figur trägt ihn jetzt in der Höhle.')};i.onerror=()=>put('skinMsg','Diese Datei ist kein Bild.');i.src=r.result};r.readAsDataURL(file)}
function show(){const v=$('skin');if(!v||!skin)return;const q=Math.min(2,devicePixelRatio||1),W=150,H=230;if(v.width!==W*q||v.height!==H*q){v.width=W*q;v.height=H*q}const c=v.getContext('2d');c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,W,H);c.fillStyle='#0006';c.fillRect(W/2-44,H-14,88,8);doll(c,skin,W/2,H-12,6,calm?.3:performance.now()/190)}

/* ---------- Online: eine gemeinsame Welt auf dem Server ---------- */
/* Werkzeug, Inventar und Ziele bleiben im Browser, die Blöcke verwaltet der Server. */
const trachten=[],tracht=i=>trachten[i]||(trachten[i]=own(Netz.FARBE[i],mix(Netz.FARBE[i],'#14080a',.2),mix(Netz.FARBE[i],'#14080a',.4)));
const neuer=(id,n,c,x,y)=>g.leute.set(id,{n,c,x,y,f:1,walk:0,arm:0}),nah=x=>Math.abs(x-g.p.x)<16;
function liste(){const e=$('mcOn');if(e&&g.on)e.innerHTML=`<b>${g.leute.size+1} online</b>`+[...g.leute.values()].slice(0,8).map(q=>`<span style="color:${Netz.FARBE[q.c]}">${Netz.esc(q.n)}</span>`).join('')}
function fremde(dt){
  const T=Netz.sicht(),p=g.p;
  for(const q of g.leute.values()){const x=q.x;Netz.folge(q,T);q.arm-=dt;if(Math.abs(q.x-x)>dt*.6)q.walk+=dt*11;else q.walk=lerp(q.walk,Math.round(q.walk/Math.PI)*Math.PI,Math.min(1,dt*12))}
  for(const e of g.crit){Netz.folge(e,T);e.hit-=dt}
  g.pw=(g.pw||0)+dt;if((g.pz=(g.pz||0)-dt)>0)return;g.pz=.066;const m=['p',Math.round(p.x*100),Math.round(p.y*100),p.f,p.arm>0?1:0],s=m.join();if(s!==g.ps||g.pw>1){g.ps=s;g.pw=0;Netz.sag(m)}}
function los(k){
  const d=load(OKEY),s=d&&d[k]||{};
  Netz.auf(['hallo',Netz.V,'mc',S.name,k,...(s.p?[s.id,Math.round(s.p[0]*100),Math.round(s.p[1]*100)]:[])],{
    welt(wid,m,top,day,ich,x,y,da){
      const alt=s.id===wid&&Array.isArray(s.inv),frei=k==='k';WX=BREIT;
      g={on:k,wid,m:unb(m),top,mode:frei?'kreativ':'überleben',day,p:{x:x/100,y:y/100,vx:0,vy:0,f:1,walk:0,hp:alt&&s.p[2]||6,inv:2,reg:0},inv:frei?[1,2,3,7,5,11,10].map(b=>({b,n:999})):[],sel:0,pick:frei?3:0,got:Array(13).fill(0),made:0,lit:false,goal:0,time:0,crit:[],fx:[],tx:[],relight:true,leute:new Map()};
      if(alt)for(const q of['inv','sel','pick','got','made','lit','goal','time'])if(s[q]!=null)g[q]=s[q];
      da.forEach(q=>neuer(...q.slice(0,3),q[3]/100,q[4]/100));play();liste();note(da.length?`${da.length===1?da[0][1]+' ist':da.length+' andere sind'} gerade in der Welt`:'Noch ist keiner da. Die Welt bleibt für alle gespeichert.',4200)},
    t(T,ps,cs){
      for(const[id,x,y,f,arm]of ps){const q=g.leute.get(id);if(!q)continue;Netz.spur(q,[T,x/100,y/100]);q.f=f;if(arm)q.arm=.2}
      const alt=new Map(g.crit.map(e=>[e.id,e]));g.crit=cs.map(([id,x,y,gr])=>{const e=alt.get(id)||{id,x:x/100,y:y/100,hit:0};e.gr=!!gr;Netz.spur(e,[T,x/100,y/100]);return e})},
    da(id,n,c,x,y){neuer(id,n,c,x/100,y/100);liste();note(n+' ist dazugekommen')},
    fort(id){const q=g.leute.get(id);g.leute.delete(id);liste();if(q)note(q.n+' ist gegangen')},
    b(x,y,b,wer){const a=at(x,y);if(a===b)return;set(x,y,b);if(wer&&nah(x)){if(b)Snd.tone(150,90,.07,'square',.03);else{crumbs(x,y,a);Snd.noise(.12,.04,B[a].s?1500:600)}}},
    plus(d,x,y){fund(d,x,y);if(zs&&ERZ[d])zs[ERZ[d]]++},z:b=>give(b),
    tot(id){const e=g.crit.find(e=>e.id===id);if(e){platzt(e);g.crit=g.crit.filter(q=>q!==e)}},
    tag(d){if(Math.abs(d-g.day)>.01)g.day=d},
    zurueck(x,y){g.p.x=x/100;g.p.y=y/100;g.p.vy=0},
    weg:c=>Netz.getrennt('mc',c)})}

const fresh=mode=>{g=gen(mode);g.relight=true;cam(1);store()};
return{
  resize,draw,update,show,readSkin,
  online:()=>!!(g&&g.on),
  /* Das braucht der Server: dieselben Regeln, nur für mehrere Welten */
  regeln:{B,SP,WY,BREIT,REACH,gen,light,critters,treffer,beute,passt,tabu,steht,hits,at,set,b64,unb,breit(){WX=BREIT},get g(){return g},set g(v){g=v}},
  idleInit(){ptr=act_=null;WX=76;const s=restore();g=s||gen('überleben');g.demo=!s;g.relight=true;g.bx=undefined;g.cx=undefined;cam(1)},
  idle(dt){t+=dt;if(!g||ST.mode==='over')return;if(g.bx===undefined){g.bx=g.cx;g.by=Math.min(WY-h/2/T,g.top[WX>>1]+1)}g.cx=clamp(g.bx+Math.sin(t*.12)*9,Math.min(WX/2,w/2/T),Math.max(WX/2,WX-w/2/T));g.cy=g.by},
  menu(){const s=!!load(WKEY),r=S.rec.mc;return`<div class="box title"><h2>Tiefbau</h2><p>Fäll Bäume, bau Werkzeug, grab dich nach unten und finde drei Kristalle. Oder bau einfach drauflos.</p><div class="stack">${s?'<button class="btn big" data-act="go">Welt fortsetzen</button>':''}<button class="btn${s?'':' big'}" data-act="new" data-m="überleben">Neue Welt: Überleben</button><button class="btn" data-act="new" data-m="kreativ">Neue Welt: Kreativ</button></div>${Netz.knopf('mc')}${r&&r.time<1e8?`<p class="rec">Bestzeit: ${Math.floor(r.time/60)}:${String(r.time%60).padStart(2,'0')}</p>`:''}${ST.touch?'<p class="keys"><span>Block halten: abbauen. Leeres Feld tippen: setzen.</span></p>':hint([['WASD','laufen, springen'],['Halten','abbauen'],['Rechtsklick','setzen'],['E','Werkbank']])}</div>`},
  hud:()=>`<div class="tl"><div class="goal"><small>Ziel</small><b id="mcGoal"></b></div></div><div class="tr"><div class="dep">Tiefe <b id="mcDep">0</b></div><div id="mcOn"></div></div><div id="mcToast" class="toast" aria-live="polite"></div><div id="mcMsg" class="msg" aria-live="polite"></div>${ST.touch?'<div class="pad"><button data-hold="l" aria-label="Links"><svg viewBox="0 0 8 8"><path d="M5 1v6H4V6H3V5H2V3h1V2h1V1z"/></svg></button><button data-hold="r" aria-label="Rechts"><svg viewBox="0 0 8 8"><path d="M3 1v6h1V6h1V5h1V3H5V2H4V1z"/></svg></button></div><div class="pad2"><button data-hold="u" aria-label="Springen"><svg viewBox="0 0 8 8"><path d="M1 5h6V4H6V3H5V2H3v1H2v1H1z"/></svg></button></div>':''}<div class="bot"><div class="over"><div id="mcHp"></div><span id="mcSel"></span><button class="wb" data-hud="craft">Werkbank${ST.touch?'':' <kbd>E</kbd>'}</button></div><div id="mcBar"></div></div>`,
  start(){g.demo=false;g.crit=[];g.cx=undefined;cam(1);keyb={};bar();hearts();melde();zs=zneu();if(!g.on&&window.Konto)Konto.start('mc')},
  act(a,el){
    if(a==='online'||a==='nz-los')Netz.act('mc',a,el,los);
    if(a==='go')play();
    if(a==='new'){if(load(WKEY)&&!el.dataset.sure){el.dataset.sure=1;el.textContent='Alte Welt wirklich löschen?';return}fresh(el.dataset.m);play()}
    if(a==='close'){setMode('play');$('cv').focus({preventScroll:true})}
    if(a==='craft'){const r=RC[+el.dataset.i];r.need.forEach(([b,n])=>take(b,n));r.f();g.made++;g.dirty=true;Snd.ok();bar();craft()}},
  pickKey(c){if(c==='KeyE'||c==='Escape'){setMode('play');$('cv').focus({preventScroll:true});return true}return false},
  hudAct(a,el){if(a==='craft')craft();if(a==='slot'){g.sel=+el.dataset.i;bar()}},hold(k,v){keyb[k]=v},
  down(x,y,e){ptr={x,y,id:e.pointerId};const c=cell();g.pl=null;g.kf=0;act_=e.button===2?'place':solid(c.x,c.y)||at(c.x,c.y)===11?'mine':g.crit.some(q=>Math.abs(q.x-c.x-.5)<1&&Math.abs(q.y-c.y-.9)<1)?'hit':'place'},
  move(x,y,e){if(ST.mode!=='play')return;if(e.pointerType==='touch'&&!act_)return;if(act_&&ptr&&ptr.id!==e.pointerId)return;ptr={x,y,id:e.pointerId}},
  up(x,y,e){if(ptr&&ptr.id!==e.pointerId)return;act_=null;if(e.pointerType==='touch')ptr=null},
  wheel(d){g.sel=(g.sel+d+9)%9;bar()},
  key(c){if(c==='KeyE')craft();const m=/^Digit([1-9])$/.exec(c);if(m){g.sel=+m[1]-1;bar()}if(c==='KeyQ'){const p=g.p;g.pl=null;place({x:Math.floor(p.x+p.f*.9),y:Math.floor(p.y-.4)})}},
  leave(){act_=null;keyb={};store();melde()},
}})();
