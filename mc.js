'use strict';
/* Minecraft-Welt: „Tiefbau“. Seitenansicht zum Graben, Bauen und Werken in einer endlosen Landschaft. Die Welten liegen im Browser des Besuchers.
   Regeln stehen in mcwelt.js (gelten auch auf dem Spielserver), Bilder in mcbild.js. */
GAMES.mc=(()=>{
const{CW,WY,BODEN,GLUT,HOELLE,TAG,REACH,B,ID,ANZ,GR,REZ,WZ,MOB,BIOM,STAMM,BRETT,KEIM,cxVon,at,set,solid,fest,fluessig,dach,oben,biom,hoehe,hits,body,lum,sun,steht,passt,setzbar,wzName}=MCW;
const ALT='was-justus-zockt-welt',LISTE='was-justus-zockt-welten',OKEY='was-justus-zockt-online',HERZEN=10,ARTEN=Object.keys(MOB);
let w=800,h=500,T=48,g=null,t=0,skin=null,ptr=null,act_=null,lc=null,keyb={},zs=null;
const nimm=n=>{g=MCW.g=n;return n},frei=()=>g.mode==='kreativ',txt=s=>String(s||'').normalize('NFC').replace(/[^\p{L}\p{N} _.,!?-]/gu,'').replace(/\s+/g,' ').trim().slice(0,24);

/* ---------- Ziele: die ersten elf bis zu den Kristallen zählen für die Bestzeit ---------- */
const got=(...l)=>l.reduce((a,n)=>a+(g.got[n]||0),0),nahe=n=>stationen().has(n);
const GOAL=[['Fälle einen Baum: 3 Stämme',()=>got(...STAMM)>=3],['Inventar: Bretter herstellen',()=>got(...BRETT)>=4],['Bau eine Werkbank und stell sie auf',()=>nahe(ID.werkbank)],['Werkbank: Holzspitzhacke bauen',()=>g.wz.pick>=1],['Sammle 8 Steine',()=>got(3)>=8],['Werkbank: Steinspitzhacke bauen',()=>g.wz.pick>=2],['Finde Kohle und bau Fackeln',()=>got(11)>=1],['Finde 4 Eisenerz',()=>got(9)>=4],['Bau einen Ofen und schmilz Eisen',()=>got(ID.eisen)>=1],['Werkbank: Eisenspitzhacke bauen',()=>g.wz.pick>=3],['Finde 3 Kristalle tief im Schiefer',()=>got(10)>=3],
  ['Finde einen Diamanten',()=>got(ID.diamant)>=1],['Bau einen Amboss und eine Diamantspitzhacke',()=>g.wz.pick>=4],['Grab dich bis in die Unterwelt',()=>g.p.y>GLUT+3],['Besiege eine Lohe',()=>got(ID.rute)>=1||(g.bes.lohe||0)>0],['Schmilz antiken Schrott zu Netherit',()=>got(ID.netherit)>=1],['Bau einen Wächteraltar und tippe ihn in der Unterwelt an',()=>(g.bes.ruf||0)>0],['Besiege den Wächter',()=>(g.bes.waechter||0)>0]],ERSTE=11;

/* ---------- Welten sichern und laden ---------- */
const lege=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const welten=()=>{const l=load(LISTE);return Array.isArray(l)?l.filter(q=>q&&/^[a-z0-9]{4,12}$/.test(q.id)).sort((a,b)=>b.t-a.t):[]};
const STAND=['inv','hot','sel','wz','got','bes','made','goal','time','heim','bio'],stand=()=>{const o={v:2,p:[g.p.x,g.p.y,g.p.hp]};for(const k of STAND)o[k]=g[k];return o};
const zahl=(v,a,b,c)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,a,b):c,zaehlung=(o,gut)=>{const r={};if(o&&typeof o==='object')for(const k of Object.keys(o)){const n=Math.floor(zahl(o[k],0,1e6,0));if(n>0&&gut(k))r[k]=n}return r};
/* Nimmt aus einem gespeicherten oder fremden Stand nur an, was es gibt. Alles andere bekommt den Anfangswert. */
function uebernehmen(d){
  const f=frei(),z=d&&d.wz||{};g.inv=zaehlung(d&&d.inv,k=>B[k]);g.got=zaehlung(d&&d.got,k=>B[k]);g.bes=zaehlung(d&&d.bes,k=>MOB[k]||k==='ruf');g.wz={};for(const[k]of WZ)g.wz[k]=f?4:Math.floor(zahl(z[k],0,5,0));
  g.hot=Array.isArray(d&&d.hot)&&d.hot.length===8?d.hot.map(n=>B[n]&&(f||g.inv[n])?n:0):f?[1,3,7,5,11,10,ID.glas,ID.gras]:Array(8).fill(0);
  g.sel=Math.floor(zahl(d&&d.sel,0,8,0));g.made=zahl(d&&d.made,0,1e9,0);g.goal=Math.floor(zahl(d&&d.goal,0,GOAL.length,0));g.time=zahl(d&&d.time,0,1e9,0);g.bio=Math.floor(zahl(d&&d.bio,0,2**31-1,0));
  const h=d&&d.heim;g.heim=Array.isArray(h)&&h.every(Number.isFinite)&&Math.abs(h[0])<MCW.WEIT&&h[1]>0&&h[1]<WY?[h[0],h[1]]:null;Object.assign(g,{fx:[],tx:[],tnt:[],ar:0});
  const q=d&&d.p,s=start();g.p={x:s.x,y:s.y,vx:0,vy:0,f:1,walk:0,hp:HERZEN,inv:0,reg:0};if(Array.isArray(q)&&q.every(Number.isFinite)&&Math.abs(q[0])<MCW.WEIT&&q[1]>-40&&q[1]<WY){g.p.x=q[0];g.p.y=q[1];g.p.hp=clamp(q[2]||HERZEN,.5,HERZEN)}g.hoch=g.p.y}
/* Wo man anfängt: am Starthaus oder dem eigenen Bett. Ist dort zugebaut, darüber. */
function start(){const e=g.heim;let x=.5,y=hoehe(0)-.01;if(e&&at(Math.floor(e[0]),Math.floor(e[1]-.5))===ID.bett){x=e[0];y=e[1]}for(let i=0;i<WY&&hits(x,y);i++)y--;return{x,y}}
function frisch(mode,name,s){nimm(MCW.neueWelt(mode,s===undefined?Math.random()*2**32|0:s));g.name=name;g.id=Math.random().toString(36).slice(2,10).padEnd(8,'0');uebernehmen(null);return g}
function oeffne(d){
  if(!d||d.v!==2||!Number.isInteger(d.s))return false;
  nimm(MCW.neueWelt(d.mode==='kreativ'?'kreativ':'überleben',d.s));g.alt=MCW.alteWelt(d.alt);MCW.ausText(d.e);g.day=zahl(d.day,0,1,.2);g.name=txt(d.n)||'Welt';uebernehmen(d);return true}
const lies=id=>{const ok=oeffne(load(ALT+'-'+id));if(ok)g.id=id;return ok};
const alsDatei=()=>({v:2,n:g.name,mode:g.mode,s:g.s,alt:g.alt,e:MCW.alsText(),day:g.day,...stand()});
function store(){
  if(!g||g.demo)return true;g.dirty=false;
  if(g.on)return lege(OKEY,{...load(OKEY),[g.on]:{...stand(),id:g.wid}});
  const ok=lege(ALT+'-'+g.id,alsDatei())&&lege(LISTE,[{id:g.id,n:g.name,m:g.mode==='kreativ'?'k':'u',t:Date.now(),z:Math.round(g.time)},...welten().filter(q=>q.id!==g.id)]);
  if(!ok){g.dirty=true;note('Speichern ging nicht: Der Speicher deines Browsers ist voll. Lösch eine alte Welt oder sichere diese als Datei.',6000)}return ok}
/* Stände der alten Fassung: Kohle und Eisen waren dort Blöcke, und das Inventar war eine Liste */
const FRUEHER={8:ID.kohle,9:ID.eisen},altesInv=l=>{const o={};if(Array.isArray(l))for(const q of l)if(q&&q.b>0&&q.b<12)o[FRUEHER[q.b]||q.b]=q.n;return o};
const alterStand=d=>{const l=Array.isArray(d.got)?d.got:[],o={};l.forEach((n,i)=>{if(i>0&&i<12)o[i===8?ID.kohle:i]=n});if(d.lit)o[11]=1;if(d.pick>2)o[ID.eisen]=1;if(d.made)o[7]=4;return{...d,inv:altesInv(d.inv),hot:null,wz:{pick:d.pick},got:o,goal:[0,1,3,4,5,6,7,9,10,ERSTE][d.goal]||0}};
/* Die eine Welt der alten Fassung zieht in die Liste um. Ihre Blöcke liegen danach mitten in einer endlosen Landschaft. */
function umzug(){
  const d=load(ALT);if(!d||typeof d.m!=='string'||d.m.length!==76*58||!Array.isArray(d.top)||d.top.length!==76)return;
  frisch(d.mode==='kreativ'?'kreativ':'überleben',SPRACHE.t('Meine Welt'));MCW.uebernimm(MCW.altText(d.m),d.top,76);const p=Array.isArray(d.p)?d.p:[38,15];
  uebernehmen({...alterStand(d),p:[p[0]-38,p[1]+MCW.ALTY,HERZEN]});for(const n of Object.keys(g.inv))leiste(+n);g.day=zahl(d.day,0,1,.2);for(let i=0;i<60&&hits(g.p.x,g.p.y);i++)g.p.y--;
  if(store())try{localStorage.removeItem(ALT)}catch(e){}}

/* ---------- Spieler ---------- */
const note=(m,ms=2200)=>{put('mcMsg',m);clearTimeout(note.t);note.t=setTimeout(()=>put('mcMsg',''),ms)};
const have=z=>frei()?999:z>0?g.inv[z]||0:GR[z].ids.reduce((a,n)=>a+(g.inv[n]||0),0);
/* In die Leiste kommt von selbst, was man setzen, essen oder pflanzen kann */
const leiste=n=>{const q=B[n];if(g.hot.includes(n)||!(setzbar(n)||q.iss||q.pflanzt||q.duengt))return;const i=g.hot.indexOf(0);if(i>=0)g.hot[i]=n};
const give=(n,k=1)=>{if(frei())return;g.inv[n]=(g.inv[n]||0)+k;leiste(n);g.dirty=true;bar()};
function take(z,k){if(frei())return;const l=z>0?[z]:GR[z].ids.filter(n=>g.inv[n]).sort((a,b)=>g.inv[b]-g.inv[a]);for(const n of l){const m=Math.min(k,g.inv[n]||0);g.inv[n]-=m;k-=m;if(!(g.inv[n]>0)){delete g.inv[n];g.hot=g.hot.map(q=>q===n?0:q)}if(!k)break}g.dirty=true;bar()}
/* n halbe und ganze Herzen, Rüstung hält etwas ab. dx: Richtung des Stoßes */
function ouch(dx,n=1){
  const p=g.p;if(p.inv>0||frei())return;p.hp-=Math.max(.5,Math.round(n*(1-.14*g.wz.ruest)*2)/2);p.inv=.9;if(dx){p.vy=-6;p.vx=dx*7;p.kb=.22}Snd.tone(220,90,.16,'square',.07);
  if(p.hp<=0){const s=start();Object.assign(p,s,{hp:HERZEN,vx:0,vy:0,inv:2});g.hoch=p.y;if(!g.on)g.crit=[];note(g.heim?'Du wachst in deinem Bett auf. Deine Sachen hast du noch.':'Zurück am Start. Deine Sachen hast du noch.',3200)}hearts()}
const cell=()=>ptr?{x:Math.floor((ptr.x-w/2)/T+g.cx),y:Math.floor((ptr.y-h/2)/T+g.cy)}:null;
const inReach=c=>Math.hypot(c.x+.5-g.p.x,c.y+.5-(g.p.y-1))<REACH,seltener=m=>{if(!g.no||t-g.no>1.6){g.no=t;note(m)}};
const zu=c=>{if(!g.on||!MCW.tabu(c.x,c.y))return false;seltener('Das Starthaus bleibt stehen, damit es alle finden.');return true};
function crumbs(x,y,b,n=9){for(let i=0;i<n;i++)g.fx.push({x:x+Math.random(),y:y+Math.random(),vx:rnd(-3,3),vy:rnd(-5,0),l:rnd(.3,.7),c:B[b].c,s:rnd(2,5)})}
const stufe=n=>g.wz[{a:'axt',s:'schaufel'}[B[n].w]||'pick'];
function mine(c,dt){
  const n=at(c.x,c.y),K=B[n];if(!n||K.h>1e8||!inReach(c)||zu(c)){g.br=null;return}
  const st=stufe(n);if(!frei()&&(K.s||0)>st){seltener(`${K.n}: dafür brauchst du eine ${wzName('pick',K.s)[0]}`);g.br=null;return}
  if(!g.br||g.br.x!==c.x||g.br.y!==c.y)g.br={x:c.x,y:c.y,v:0};g.br.v+=dt/(frei()?.12:MCW.dauer(n,st));g.p.arm=.2;const hart=K.w==='p';
  if((g.snd=(g.snd||0)-dt)<=0){g.snd=.2;Snd.noise(.06,.05,hart?1900:800);crumbs(c.x,c.y,n,2)}
  if(g.br.v>=1){g.br=null;g.tc=null;Snd.noise(.12,.08,hart?1500:600);crumbs(c.x,c.y,n);if(n===ID.truhe)Snd.ok();
    if(g.on){set(c.x,c.y,B[n].nass?ID.wasser:0);Netz.sag(['a',c.x,c.y,st]);return} // der Server prüft und schickt die Beute
    const l=MCW.abbau(c.x,c.y);if(zs)MCW.zBlock(zs,n,l);l.forEach((q,i)=>fund(q[0],q[1],c.x,c.y-i*.4))}}
function fund(d,k,x,y){if(!B[d]||frei())return;give(d,k);g.got[d]=(g.got[d]||0)+k;if(zs)zs.arten=Object.keys(g.got).length;g.tx.push({x:x+.5,y,s:`+${k} ${B[d].n}`,l:1.1})}
const jemand=c=>steht(g.p,c.x,c.y)||g.on&&[...g.leute.values()].some(p=>steht(p,c.x,c.y));
const ACKER=()=>[1,2,...['gras','podsol','myzel','savannengras','dschungelgras','grob','wurzelerde','schlamm','weg','moos','schneegras'].map(k=>ID[k])];
/* Setzt, pflanzt, düngt oder isst, was gerade in der Hand ist */
function place(c){
  let n=g.hot[g.sel-1];const q=n&&B[n];if(!q||!have(n))return;const hier=g.pl===c.x+','+c.y;if(hier)return;
  if(q.duengt){if(!inReach(c))return;g.pl=c.x+','+c.y;const a=at(c.x,c.y);if(a!==ID.weizenJung&&!KEIM.includes(a)){seltener('Knochenmehl lässt Setzlinge und Weizen wachsen.');return}if(g.on)Netz.sag(['n',c.x,c.y,1]);else MCW.reif(c.x,c.y);take(n,1);platsch(c.x,c.y,'#b8f08a');Snd.tone(520,900,.12,'triangle',.05);return}
  const platz=inReach(c)&&passt(c.x,c.y);
  if(q.pflanzt&&platz&&ACKER().includes(at(c.x,c.y+1)))n=ID[q.pflanzt];
  else if(q.iss){if(g.pl==='mund')return;g.pl='mund';if(frei()||g.p.hp>=HERZEN){seltener('Du bist schon ganz gesund.');return}g.p.hp=Math.min(HERZEN,g.p.hp+q.iss);g.p.arm=.2;take(n,1);hearts();Snd.noise(.1,.05,900);Snd.noise(.1,.05,700,.14);return}
  if(q.pflanzt&&n===g.hot[g.sel-1]){seltener('Das wächst nur auf Erde oder Gras.');return}
  if(!setzbar(n)||!inReach(c)||!passt(c.x,c.y,n)||zu(c)||!B[n].soft&&!B[n].halb&&jemand(c))return;
  g.pl=c.x+','+c.y;set(c.x,c.y,n);if(zs)zs.gebaut++;if(g.on)Netz.sag(['s',c.x,c.y,n]);take(g.hot[g.sel-1],1);g.p.arm=.2;Snd.tone(150,90,.07,'square',.06);Snd.noise(.05,.05,700)}
/* Kurz antippen: Werkbank, Bett, Truhe, Altar, TNT */
function nutze(c){
  const n=c&&at(c.x,c.y);if(!n||!inReach(c))return false;
  if(B[n].st){craft('werk');return true}
  if(n===ID.truhe){g.br={x:c.x,y:c.y,v:1};mine(c,0);return true}
  if(n===ID.bett){g.heim=[c.x+.5,c.y+.99];g.dirty=true;Snd.ok();if(!g.on&&sun()<.6){g.day=.01;g.crit=[];note('Guten Morgen! Hier wachst du ab jetzt auch wieder auf.',3200)}else note('Hier wachst du ab jetzt wieder auf.',3200);return true}
  if(n===ID.altar){if(c.y<GLUT)note('Der Altar schweigt. Er gehört in die Unterwelt.',3200);else if(frei())note('Im Kreativmodus kommt kein Wächter.');else if(g.on){Netz.sag(['n',c.x,c.y,0]);g.bes.ruf=1}else if(MCW.rufe(c.x,c.y-1)){g.bes.ruf=1;bruell()}return true}
  if(n===ID.tnt){if(g.on)note('Online zündet kein TNT, damit alle Bauten stehen bleiben.',3200);else zuende(c.x,c.y,1.8);return true}return false}
const bruell=()=>{note('Der Wächter ist erwacht!',3600);Snd.tone(70,38,1.1,'sawtooth',.14);Snd.noise(.9,.12,300)};
const zuende=(x,y,s)=>{set(x,y,0);g.tnt.push({x,y,t:s});Snd.noise(.5,.05,2600)};
const platsch=(x,y,c,n=10)=>{for(let i=0;i<n;i++)g.fx.push({x:x+Math.random(),y:y+Math.random(),vx:rnd(-2,2),vy:rnd(-4,0),l:rnd(.3,.8),c,s:rnd(3,6)})};
function knall(x,y,r,kaputt){
  const p=g.p,d=Math.hypot(p.x-x,p.y-1-y);Snd.noise(.7,.2,500);Snd.tone(110,30,.5,'sawtooth',.1);for(let i=0;i<34;i++)g.fx.push({x:x+rnd(-r,r)*.5,y:y+rnd(-r,r)*.5,vx:rnd(-8,8),vy:rnd(-9,3),l:rnd(.3,.9),c:pick(['#ffb84d','#e0601a','#5a5a5e','#d8d8d8']),s:rnd(5,12)});if(d<r+2.4)ouch(Math.sign(p.x-x)||1,(r+2.8-d)*1.6);
  if(!kaputt)return;const X=Math.floor(x),Y=Math.floor(y);for(let a=-r-1;a<=r+1;a++)for(let b=-r-1;b<=r+1;b++)if(at(X+a,Y+b)===ID.tnt)zuende(X+a,Y+b,rnd(.2,.6));MCW.sprenge(X,Y,r);for(const e of g.crit)if(!MOB[e.typ].boss&&Math.hypot(e.x-x,e.y-y)<r+1.5)e.weg=1}
function strike(c){
  const x=c.x+.5,y=c.y+.5,e=g.crit.find(e=>{const M=MOB[e.typ];return!M.gesch&&Math.abs(e.x-x)<M.w+.65&&y<e.y+.6&&y>e.y-M.h-.6&&Math.hypot(e.x-g.p.x,e.y-M.h/2-g.p.y+1)<3.6+M.w});if(!e)return false;e.hit=.14;g.p.arm=.2;Snd.tone(330,150,.1,'square',.06);
  if(g.on){Netz.sag(['h',e.id,g.wz.schwert]);return true}if(MCW.treffer(e,g.p,frei()?5:g.wz.schwert)){platzt(e);if(!frei()){MCW.tierBeute(e.typ).forEach(([n,k],i)=>fund(n,k,e.x-.5,e.y-1-i*.4));besiegt(e.typ)}}return true}
const besiegt=typ=>{g.bes[typ]=(g.bes[typ]||0)+1;g.dirty=true;if(zs)MCW.zTier(zs,typ);if(MOB[typ].boss){toast('Der Wächter ist besiegt!');Snd.ok()}};
const FELL={schleim:'#9b5de5',magmawuerfel:'#ff8a1f',creeper:'#5fae4a',zombie:'#4f8a4a',schaf:'#f0f0ee',waechter:'#22c0c8',lohe:'#f8c03c'},platzt=e=>{for(let i=0;i<14;i++)g.fx.push({x:e.x,y:e.y-MOB[e.typ].h/2,vx:rnd(-4,4),vy:rnd(-6,0),l:.7,c:pick([FELL[e.typ]||'#d8d0c4','#f4f4f0','#8a8078']),s:5})};

/* Für Erfolge und Bestenliste: was seit der letzten Meldung passiert ist. Online zählt der Server selbst mit. */
const zneu=()=>({...MCW.zneu(),zeit:0,ziele:0,fertig:0,kreativ:frei()?1:0,online:g.on?1:0});
function melde(){const z=zs;if(!z||!(z.abgebaut||z.gebaut||z.besiegt||z.tiere||z.ziele||z.fertig||z.tiefe||z.weg>20||z.werk))return;zs=zneu();if(window.Konto){Konto.lauf('mc',{...z,zeit:Math.round(z.zeit),weg:Math.round(z.weg)});if(!zs.online)Konto.start('mc')}}

/* ---------- Ein Schritt ---------- */
const left=()=>ST.keys.has('KeyA')||ST.keys.has('ArrowLeft')||keyb.l,right=()=>ST.keys.has('KeyD')||ST.keys.has('ArrowRight')||keyb.r,up=()=>ST.keys.has('KeyW')||ST.keys.has('ArrowUp')||ST.keys.has('Space')||keyb.u,down_=()=>ST.keys.has('KeyS')||ST.keys.has('ArrowDown')||keyb.d;
function laufe(dt){
  const p=g.p,X=(right()?1:0)-(left()?1:0),fly=frei(),px=Math.floor(p.x),mitte=at(px,Math.floor(p.y-.5)),nass=fluessig(px,Math.floor(p.y-.5)),tief=fluessig(px,Math.floor(p.y-1.3)),leiter=mitte===ID.leiter||mitte===ID.kette,netz=mitte===ID.netz;
  p.kb=(p.kb||0)-dt;p.inv-=dt;p.arm=Math.max(0,(p.arm||0)-dt);p.lauf=X&&X===p.lx&&!p.wall?(p.lauf||0)+dt:0;p.lx=X; // wer länger läuft, wird schneller
  const v=(fly?9:4.7+clamp(p.lauf-.8,0,1.6)*1.3)*(netz?.25:nass&&!fly?.62:1);if(p.kb<=0)p.vx=lerp(p.vx,X*v,Math.min(1,dt*14));if(X){p.f=X;p.walk+=dt*(8+v*.7)}else p.walk=lerp(p.walk,Math.round(p.walk/Math.PI)*Math.PI,Math.min(1,dt*12));
  if(fly)p.vy=lerp(p.vy,((down_()?1:0)-(up()?1:0))*8,Math.min(1,dt*12));
  else if(leiter||netz)p.vy=up()?(netz?-1.4:-4.2):down_()?4.2:netz?.8:0;
  else if(nass){p.vy=lerp(p.vy,up()?-4:down_()?4.5:1.5,Math.min(1,dt*6));if(up()&&!tief)p.vy=-8.2}
  else{p.vy=Math.min(20,p.vy+27*dt);p.co=p.gr?.1:(p.co||0)-dt;if(up()&&p.co>0){p.vy=-9.4;p.co=0;Snd.tone(180,300,.07,'square',.025)}}
  const x0=p.x;body(p,dt,.3,1.75,0,down_());if(zs&&!fly)zs.weg+=Math.abs(p.x-x0);
  /* Stufen von einem Block nimmt man von allein */
  if(p.wall&&X&&p.gr&&!fly){const a=Math.floor(p.x+X*.8),y=Math.floor(p.y-.5);if(fest(a,y)&&!fest(a,y-1)&&!fest(a,y-2)&&!fest(px,y-2))p.vy=-8.6}
  /* Fallen tut ab sechs Blöcken weh */
  const u=at(Math.floor(p.x),Math.floor(p.y+.1));if(p.gr){const f=p.y-g.hoch;if(B[u]&&B[u].feder&&f>1&&!down_())p.vy=-Math.min(15,Math.sqrt(f*48));else if(f>5.4&&!fly&&u!==ID.heu)ouch(0,(f-5)*.5)}
  if(p.gr||nass||leiter||netz||fly||p.y<g.hoch)g.hoch=p.y;
  if(!fly){
    if(nass===ID.lava||tief===ID.lava)ouch(0,2);else if(B[mitte]&&B[mitte].heiss||u===ID.magma&&p.gr)ouch(0,.5);
    for(const s of[-1,1])for(const y of[.4,1.4])if(at(Math.floor(p.x+s*.36),Math.floor(p.y-y))===ID.kaktus)ouch(-s,.5);
    if((p.reg+=dt)>8){p.reg=0;if(p.hp<HERZEN){p.hp=Math.min(HERZEN,p.hp+1);hearts()}}}
  return X}
function update(dt){
  t+=dt;g.time+=dt;g.day=(g.day+dt/TAG)%1;const p=g.p,mitte=cxVon(p.x);
  if(g.on){fremde(dt);if((g.weg=(g.weg||0)-dt)<=0){g.weg=2;vergiss(mitte)}if(!MCW.stueck(mitte)){cam(1);return}}else{MCW.raeume(24);MCW.wachse(dt,[p])}
  laufe(dt);
  if(ST.keys.has('KeyF')){const fx=Math.floor(p.x+p.f*.8),c=down_()?{x:Math.floor(p.x),y:Math.floor(p.y+.1)}:solid(fx,Math.floor(p.y-1.4))?{x:fx,y:Math.floor(p.y-1.4)}:{x:fx,y:Math.floor(p.y-.4)};if((g.kf=(g.kf||0)-dt)<=0&&strike(c))g.kf=.35;else mine(c,dt)}
  else if(ptr&&act_){const c=cell();if((act_==='hit'||act_==='mine')&&(g.kf=(g.kf||0)-dt)<=0&&strike(c))g.kf=.35;else if(act_==='hit'){if(g.kf<=0)act_='mine'}else if(act_==='mine')mine(c,dt);else place(c);if(act_)p.f=c.x+.5>p.x?1:-1}else g.br=null;
  if(!g.on)MCW.critters(dt,[p],(was,x,y,r)=>knall(x,y,r,true));
  for(const e of g.crit){const M=MOB[e.typ];e.walk=(e.walk||0)+Math.min(9,Math.abs(e.vx||0))*dt*2.8;if(M.dmg&&(M.feind===1||M.gesch||e.b||e.zorn>0)&&!e.weg&&Math.abs(e.x-p.x)<M.w+.3&&e.y>p.y-1.75&&e.y-M.h<p.y){ouch(Math.sign(p.x-e.x)||1,M.dmg);if(M.gesch)e.weg=1}}
  for(const b of g.tnt)if((b.t-=dt)<=0)knall(b.x+.5,b.y+.5,3,true);g.tnt=g.tnt.filter(b=>b.t>0);
  for(const f of g.fx){f.l-=dt;f.vy+=18*dt;f.x+=f.vx*dt;f.y+=f.vy*dt}g.fx=g.fx.filter(f=>f.l>0);for(const x of g.tx){x.l-=dt;x.y-=dt}g.tx=g.tx.filter(x=>x.l>0);
  cam(Math.min(1,dt*8));if((g.lt=(g.lt||0)-dt)<=0){g.lt=.4;umschau()}
  if(zs){zs.zeit+=dt;if(zs.zeit>=180)melde()}if((g.sv=(g.sv||0)+dt)>8){g.sv=0;g.dirty&&store()}}
/* Zweimal in der Sekunde reicht: Ziele, Tiefe, Landschaft, Heimweg */
function umschau(){
  const p=g.p,x=Math.floor(p.x),b=biom(x,p.y),tief=Math.max(0,Math.round(p.y-oben(x)));put('mcDep',tief);put('mcBio',BIOM[b].n);
  const s=g.heim?g.heim[0]:.5,d=Math.round(s-p.x);put('mcWeg',Math.abs(d)<3?'hier':d<0?`← ${-d}`:`${d} →`);
  if(zs){zs.tiefe=Math.max(zs.tiefe,tief);zs.bio|=1<<b}if(!(g.bio&1<<b)){const neu=g.bio;g.bio|=1<<b;g.dirty=true;if(neu)toast('Entdeckt: '+BIOM[b].n)}
  if(frei()){put('mcGoal','Kreativmodus: alles da, du kannst fliegen.');return}
  if(g.goal<GOAL.length&&GOAL[g.goal][1]()){g.goal++;g.dirty=true;if(zs)zs.ziele++;Snd.ok();toast(g.goal<GOAL.length?'Ziel erreicht':'Alle Ziele geschafft!');
    if(g.goal===ERSTE&&!g.on){const r=S.rec.mc=S.rec.mc&&S.rec.mc.time?S.rec.mc:{time:1e9};r.time=Math.min(r.time,Math.round(g.time));save();store();if(zs){zs.fertig=Math.round(g.time);melde()}win();return}}
  put('mcGoal',g.goal<GOAL.length?GOAL[g.goal][0]:'Geschafft! Bau, was du willst.')}
const cam=k=>{const Y=Math.min(WY-h/2/T,g.p.y-1.2-(h<480?.6:0));g.cx=g.cx===undefined?g.p.x:lerp(g.cx,g.p.x,k);g.cy=g.cy===undefined?Y:lerp(g.cy,Y,k)};
function win(){const r=S.rec.mc,m=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');over(`<div class="box"><h2>Drei Kristalle gefunden!</h2><p>Das war der erste Teil. Weiter unten warten Diamanten, die Unterwelt und der Wächter. Deine Welt ist gespeichert.</p><dl class="res"><div><dt>Deine Zeit</dt><dd>${m(g.time)}</dd></div><div><dt>Bestzeit</dt><dd>${m(r.time)}</dd></div></dl><div class="stack"><button class="btn" data-act="resume">Weiterbauen</button><button class="btn alt" data-act="menu">Hauptmenü</button></div></div>`)}
const toast=m=>{const e=$('mcToast');if(!e)return;e.textContent=m;e.className='toast in';clearTimeout(toast.t);toast.t=setTimeout(()=>e.className='toast',2600)};
const HERZ='M1 0h3v1h1V0h3v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1z',hearts=()=>{const e=$('mcHp');if(!e)return;const v=Math.max(0,g.p.hp);e.setAttribute('aria-label',frei()?'':`${de(v)} von ${HERZEN} Herzen`);e.innerHTML=frei()?'':Array.from({length:HERZEN},(_,i)=>`<svg viewBox="0 0 9 8" aria-hidden="true"><path class="off" d="${HERZ}"/>${v>i?`<path d="${v>=i+1?HERZ:'M1 0h3v8H4V7H3V6H2V5H1V4H0V1h1z'}"/><path d="M1 1h2v1H2v1H1z" class="hi"/>`:''}</svg>`).join('')},de=v=>String(v).replace('.',',');
const HANDBILD='<svg viewBox="0 0 16 16"><path d="M5 2h2v5h1V1h2v6h1V2h2v7l-1 5H6L3 9V7h2z" fill="#e0a077"/></svg>',wzBild=(k,s)=>s?`<img src="${MCB.wzUrl(k,s)}" alt="">`:HANDBILD,menge=n=>{const k=have(n);return frei()?'':k>999?'999+':k};
function bar(){const e=$('mcBar');if(!e||!g)return;const s=g.wz.pick,nm=s?wzName('pick',s)[0]:'Hand';let o=`<button data-hud="slot" data-i="0" class="${g.sel===0?'on':''}" aria-label="${nm}">${wzBild('pick',s)}</button>`;g.hot.forEach((n,i)=>{o+=`<button data-hud="slot" data-i="${i+1}" class="${g.sel===i+1?'on':''}" aria-label="${n?B[n].n:'Leer'}">${n?`<img src="${MCB.url(n)}" alt=""><b>${menge(n)}</b>`:''}</button>`});e.innerHTML=o;const n=g.hot[g.sel-1];put('mcSel',g.sel===0?nm:n?B[n].n:'')}

/* ---------- Inventar und Handwerk ---------- */
const KAT=[['','Alles'],['werkzeug','Werkzeug'],['nutz','Nützliches'],['licht','Licht'],['stein','Stein'],['holz','Holz'],['farbe','Farben'],['natur','Natur'],['pflanze','Pflanzen'],['schatz','Schätze'],['zeug','Material']],ui={tab:'werk',kat:'',such:'',slot:0},ZEILEN=70;
/* Welche Werkstätten in Reichweite stehen */
function stationen(){const s=new Set([0]),X=Math.floor(g.p.x),Y=Math.floor(g.p.y);for(let y=Y-4;y<=Y+3;y++)for(let x=X-5;x<=X+5;x++){const n=at(x,y);if(n&&B[n].st)s.add(n)}return s}
const oft=r=>r.w?(r.z.every(([z,n])=>have(z)>=n)?1:0):Math.min(64,...r.z.map(([z,n])=>Math.floor(have(z)/n))),rName=r=>r.w?[r.name,r.en]:[B[r.e].n,B[r.e].e],passtSuche=(a,b)=>{const s=ui.such.toLowerCase();return!s||a.toLowerCase().includes(s)||b.toLowerCase().includes(s)};
function rezepte(){
  const da=stationen(),l=REZ.map((r,i)=>({r,i})).filter(({r})=>(!ui.kat||r.k===ui.kat)&&!(r.w&&r.s<=g.wz[r.w])&&passtSuche(...rName(r)));for(const q of l){q.n=oft(q.r);q.ok=q.n>0&&da.has(q.r.o);q.v=q.ok?3:q.n?2:q.r.z.filter(([z,n])=>have(z)>=n).length/q.r.z.length}l.sort((a,b)=>b.v-a.v);
  return(l.slice(0,ZEILEN).map(({r,i,n,ok})=>`<div class="rcz"><button class="rc" data-act="mach" data-i="${i}" ${ok?'':'disabled'}><span class="slot"><img src="${r.w?MCB.wzUrl(r.w,r.s):MCB.url(r.e)}" alt=""></span><span class="rn"><span>${rName(r)[0]}</span>${r.n>1?` ×${r.n}`:''}<small>${r.o?`<i class="${da.has(r.o)?'ok':''}"><img src="${MCB.url(r.o)}" alt=""><span>${B[r.o].n}</span></i>`:''}${r.z.map(([z,k])=>`<i class="${have(z)>=k?'ok':''}"><img src="${MCB.url(z>0?z:GR[z].ids.find(q=>g.inv[q])||GR[z].ids[0])}" alt=""><span>${z>0?B[z].n:GR[z].n}</span> ${Math.min(have(z),k)}/${k}</i>`).join('')}</small></span></button>${ok&&n>1?`<button class="rcm" data-act="mach" data-i="${i}" data-m="1" aria-label="So oft es geht">×${n}</button>`:''}</div>`).join('')||'<p>Dazu gibt es kein Rezept.</p>')+(l.length>ZEILEN?`<p>${l.length-ZEILEN} weitere: such danach oder wähl eine Kategorie.</p>`:'')}
function sachen(){
  const l=(frei()?B.map((_,n)=>n).filter(setzbar):Object.keys(g.inv).map(Number).sort((a,b)=>a-b)).filter(n=>(!ui.kat||B[n].k===ui.kat)&&passtSuche(B[n].n,B[n].e));
  return l.map(n=>`<button class="it" data-act="hi" data-n="${n}" title="${B[n].n}" aria-label="${B[n].n}${frei()?'':', '+g.inv[n]}"><img src="${MCB.url(n)}" alt=""><b>${menge(n)}</b></button>`).join('')||`<p>${Object.keys(g.inv).length||frei()?'Nichts gefunden.':'Noch leer. Bau Blöcke ab, dann liegen sie hier.'}</p>`}
const fuelle=()=>{const e=$('mcListe');if(!e)return;e.className=ui.tab==='werk'?'rcs':'its';e.innerHTML=ui.tab==='werk'?rezepte():sachen()};
function craft(tab){
  if(!g)return;if(tab)ui.tab=tab;if(frei())ui.tab='inv';setMode('pick');act_=null;ptr=null;const werk=ui.tab==='werk',da=[...stationen()].filter(Boolean);
  menu(`<div class="box wide craft"><div class="ck">${frei()?'<h2>Alle Blöcke</h2>':`<div class="seg" role="group" aria-label="Ansicht"><button data-act="tab" data-i="werk" aria-pressed="${werk}">Handwerk</button><button data-act="tab" data-i="inv" aria-pressed="${!werk}">Inventar</button></div>`}<button class="btn" data-act="close">Zurück ins Spiel</button></div><div class="cf"><input id="mcSuch" type="search" maxlength="30" autocomplete="off" aria-label="Suchen" placeholder="Suchen" value="${Netz.esc(ui.such)}"><select id="mcKat" aria-label="Kategorie">${KAT.map(([k,n])=>`<option value="${k}" ${k===ui.kat?'selected':''}>${n}</option>`).join('')}</select></div>${
    werk?`<p class="ch">In der Nähe: ${da.length?da.map(n=>`<span>${B[n].n}</span>`).join(', '):'<span>keine Werkstatt</span>'}. <span>Für manches brauchst du Werkbank, Ofen oder Amboss neben dir.</span></p>`:`<p class="ch">Wähl unten einen Platz in deiner Leiste, dann tippe an, was hineinsoll.</p>`}<div id="mcListe"></div>${werk?'':`<div class="hot" role="group" aria-label="Leiste">${g.hot.map((n,i)=>`<button class="it" data-act="hs" data-i="${i}" aria-pressed="${i===ui.slot}" aria-label="Platz ${i+1}: ${n?B[n].n:'Leer'}">${n?`<img src="${MCB.url(n)}" alt=""><b>${menge(n)}</b>`:''}</button>`).join('')}</div><div class="wzs">${WZ.map(([k])=>`<span>${wzBild(k,g.wz[k])}<small>${g.wz[k]?wzName(k,g.wz[k])[0]:{pick:'Keine Spitzhacke',axt:'Keine Axt',schaufel:'Keine Schaufel',schwert:'Kein Schwert',ruest:'Keine Rüstung'}[k]}</small></span>`).join('')}</div>`}</div>`);
  fuelle();const s=$('mcSuch'),esc=e=>{if(e.key==='Escape'){e.preventDefault();zurueck()}};s.oninput=()=>{ui.such=s.value.trim();fuelle()};s.onkeydown=esc;const k=$('mcKat');k.onchange=()=>{ui.kat=k.value;fuelle()};k.onkeydown=esc;$('menu').querySelector('.ck [aria-pressed=true],.ck .btn').focus({preventScroll:true})}
const zurueck=()=>{setMode('play');$('cv').focus({preventScroll:true})};
/* Nach einer Änderung neu malen und den Knopf behalten, auf dem man gerade war */
const wieder=el=>{const l=$('mcListe'),y=l?l.scrollTop:0,q=[...el.attributes].filter(a=>a.name.startsWith('data-')).map(a=>`[${a.name}="${a.value}"]`).join('');craft();const n=$('mcListe');if(n)n.scrollTop=y;const f=$('menu').querySelector(q+':not(:disabled)');if(f)f.focus({preventScroll:true})};
function mach(i,alle){
  const r=REZ[i];if(!r||r.w&&r.s<=g.wz[r.w]||!stationen().has(r.o))return;let k=oft(r);if(!k||frei())return;if(!alle)k=1;r.z.forEach(([z,n])=>take(z,n*k));g.made+=k;if(zs)zs.werk+=k;
  if(r.w){g.wz[r.w]=r.s;if(!g.hot.some(Boolean)||r.w==='pick')g.sel=0}else{give(r.e,r.n*k);g.got[r.e]=(g.got[r.e]||0)+r.n*k;if(zs)zs.arten=Object.keys(g.got).length}g.dirty=true;Snd.ok();bar()}

/* ---------- Welten verwalten ---------- */
const datum=ms=>new Date(ms).toLocaleDateString('de-DE',{day:'numeric',month:'numeric',year:'numeric'}),fehler=m=>m?`<p class="nzm" role="alert">${m}</p>`:'';
function neuMenue(m){
  const n=welten().length;menu(`<div class="box small nz"><h2>Neue Welt</h2>${fehler(m)}<label for="wN">Name</label><input id="wN" maxlength="24" autocomplete="off" spellcheck="false" value="${SPRACHE.t('Welt '+(n+1))}" translate="no"><label for="wS">Saat (darf leer bleiben)</label><input id="wS" maxlength="30" autocomplete="off" spellcheck="false" placeholder="zufällig"><p class="nzh">Aus derselben Saat entsteht immer dieselbe Landschaft.</p><div class="stack"><button class="btn" data-act="anlegen" data-m="überleben">Überleben</button><button class="btn" data-act="anlegen" data-m="kreativ">Kreativ</button><button class="btn alt" data-act="menu">Zurück</button></div></div>`);if(!ST.touch)$('wN').select()}
function weltenMenue(m){
  const l=welten();menu(`<div class="box nz wl"><h2>Meine Welten</h2>${fehler(m)}${l.length?`<ul>${l.map(q=>`<li><div><b translate="no">${Netz.esc(txt(q.n)||'Welt')}</b><small><span>${q.m==='k'?'Kreativ':'Überleben'}</span> · ${Math.round((q.z||0)/60)} Min. · ${datum(q.t)}</small></div><button class="btn" data-act="go" data-id="${q.id}">Spielen</button><div class="wk"><button class="btn alt" data-act="nenne" data-id="${q.id}">Umbenennen</button><button class="btn alt" data-act="datei" data-id="${q.id}">Als Datei sichern</button><button class="btn alt" data-act="weg" data-id="${q.id}">Löschen</button></div></li>`).join('')}</ul>`:'<p>Hier ist noch keine Welt.</p>'}<p class="nzh">Welten liegen nur in diesem Browser. Als Datei kannst du sie aufheben oder auf ein anderes Gerät mitnehmen.</p><div class="stack"><label class="btn file">Welt aus Datei laden<input type="file" id="wD" accept=".json,application/json"></label><button class="btn alt" data-act="menu">Zurück</button></div></div>`);
  $('wD').onchange=e=>{const f=e.target.files[0];if(f)dazu(f)}}
/* Eine Welt aus einer Datei: wird geprüft wie jeder fremde Text und bekommt eine neue Kennung */
async function dazu(f){
  let d=null;if(f.size<8e6)try{d=JSON.parse(await f.text())}catch(e){}
  if(!oeffne(d)){weltenMenue('Das ist keine Welt aus diesem Spiel.');return}
  g.id=Math.random().toString(36).slice(2,10).padEnd(8,'0');const ok=store();kulisse();weltenMenue(ok?'':'Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.');if(ok)Snd.ok()}
function alsDownload(id){const d=load(ALT+'-'+id);if(!d){weltenMenue('Diese Welt lässt sich nicht mehr öffnen.');return}const u=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='welt-'+(txt(d.n).replace(/[^\p{L}\p{N}]+/gu,'-').toLowerCase()||'minecraft')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function nenne(id){const q=welten().find(q=>q.id===id);if(!q)return;menu(`<div class="box small nz"><h2>Umbenennen</h2><label for="wN">Name</label><input id="wN" maxlength="24" autocomplete="off" spellcheck="false" value="${Netz.esc(q.n)}" translate="no"><div class="stack"><button class="btn" data-act="nennen" data-id="${id}">Speichern</button><button class="btn alt" data-act="welten">Zurück</button></div></div>`);$('wN').select()}

/* ---------- Zeichnen ---------- */
function resize(){w=ST.w;h=ST.h;T=w>=640&&h>=420?48:ST.dpr>1.4?40:32;if(!resize.an){resize.an=1;MCB.start()}if(!skin)setSkin(load('was-justus-zockt-skin'));if(g){g.cx=undefined;cam(1)}}
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),mixe=(A,Z,u)=>`rgb(${A.map((v,i)=>Math.round(lerp(v,Z[i],u))).join()})`,mix=(a,b,u)=>mixe(rgb(a),rgb(b),u);
const RISS=[[7,7,2,2],[5,6,2,1],[9,9,3,1],[4,4,1,2],[8,3,1,4],[11,5,1,4],[3,10,3,1],[7,11,1,3],[12,10,1,3],[2,2,2,1],[12,2,2,1],[1,7,2,1],[13,13,2,1],[5,13,2,1]],DUNKEL=['#2c2146','#231a3a'];
function draw(c){
  if(!g)return;c.imageSmoothingEnabled=false;const p=g.p;
  const X0=Math.floor(g.cx-w/2/T),Y0=Math.floor(g.cy-h/2/T),cols=Math.ceil(w/T)+2,rows=Math.ceil(h/T)+2,sx=x=>Math.round((x-g.cx)*T+w/2),sy=y=>Math.round((y-g.cy)*T+h/2),L=g.li;
  if(g.relight||!L||X0-2<L.x0||Y0-2<L.y0||X0+cols+2>L.x0+L.w||Y0+rows+2>L.y0+L.h){g.relight=false;g.li=MCW.licht(X0-17,Y0-17,cols+34,rows+34)}
  const s=sun(),n=(s-.16)/.84;
  /* Himmel, eckige Sonne, Wolken, Stufenhügel in den Farben der Landschaft */
  const hz=clamp(sy(BODEN+1),0,h),G=c.createLinearGradient(0,0,0,Math.max(60,hz)),hb=biom(Math.floor(g.cx)),herbst=hb===0?1:0;g.hm=g.hm===undefined?herbst:lerp(g.hm,herbst,.03);
  G.addColorStop(0,mixe(rgb('#141433'),[lerp(98,243,g.hm),lerp(160,154,g.hm),lerp(232,69,g.hm)],n));G.addColorStop(1,mixe(rgb('#3a2a55'),[lerp(206,255,g.hm),lerp(230,230,g.hm),lerp(248,173,g.hm)],n));c.fillStyle=G;c.fillRect(0,0,w,h);
  if(n<.5){c.fillStyle='#fff';for(let i=0;i<46;i++){c.globalAlpha=(1-n*2)*(.4+.6*((i*7)%5)/5);c.fillRect((i*97)%w,(i*53)%Math.max(60,hz-60),3,3)}c.globalAlpha=1}
  const q=Math.max(40,T),a=g.day*TAU,ox=w/2-Math.cos(a)*w*.42,oy=hz-40-Math.sin(a)*hz*.8;c.fillStyle='#fffbe0';c.fillRect(ox-q*.6,oy-q*.6,q*1.2,q*1.2);c.fillStyle='#ffe08a';c.fillRect(ox-q*.42,oy-q*.42,q*.84,q*.84);const mx=w/2+Math.cos(a)*w*.42,my=hz-40+Math.sin(a)*hz*.8;c.fillStyle='#e6e9ff';c.fillRect(mx-q*.4,my-q*.4,q*.8,q*.8);c.fillStyle='#b9bfe0';c.fillRect(mx-q*.2,my-q*.1,q*.25,q*.25);
  c.globalAlpha=.75*n+.12;c.fillStyle='#fff8ea';for(let i=0;i<6;i++){const x=((i*260+t*9-g.cx*T*.12)%(w+420)+w+420)%(w+420)-210,y=hz*.12+((i*67)%90);c.fillRect(x,y+14,170,16);c.fillRect(x+26,y,96,16);c.fillRect(x+62,y-12,44,14)}c.globalAlpha=1;
  const F=BIOM[hb].fern.map(rgb);g.fa=g.fa?g.fa.map((f,i)=>f.map((v,j)=>lerp(v,F[i][j],.03))):F;
  [[.16,74,24],[.34,40,20]].forEach(([k,H,st],i)=>{c.fillStyle=mixe(rgb(DUNKEL[i]),g.fa[i],n);const o=g.cx*T*k;for(let x=-((o%st)+st)%st-st;x<w+st;x+=st){const u=Math.floor((x+o)/st),z=Math.round(Math.sin(u*.21+i*2)*2+Math.sin(u*.07+i)*3)*10;c.fillRect(Math.floor(x),hz-H-z,st+1,h)}});
  /* Blöcke. Hinter allem, was nicht dicht ist, liegt unter der Oberfläche eine dunkle Wand. */
  const glow=[],nass=[],e=T/16;
  for(let x=X0;x<X0+cols;x++){const st=MCW.stueck(cxVon(x)),X=sx(x);if(!st){c.fillStyle='#0a0514';c.fillRect(X,0,T,h);continue}const ob=oben(x);
    for(let y=Math.max(0,Y0);y<Math.min(WY,Y0+rows);y++){
      const b=at(x,y),k=b&&B[b],d=y-ob,Y=sy(y),off=!b||k.soft||k.klar||k.halb||k.tor||k.stamm;
      if(off&&d>=1)c.drawImage(MCB.wand(y>GLUT+3?ID.netherrack:d<4?2:y<MCW.TIEF?3:4),X,Y,T,T);if(!b)continue;
      if(k.fl){nass.push([X,Y,b,fluessig(x,y-1)]);if(k.l&&!fluessig(x,y-1))glow.push([X+T/2,Y+T*.4,x,'#ff7a2a',1.1]);continue}if(k.nass)nass.push([X,Y,ID.wasser,1]);
      c.drawImage(MCB.tex(b),X,Y,T,T);if(k.l>8)glow.push([X+T/2,Y+T*(k.boden?.3:.5),x,k.c==='#ffd25a'?'#ffb84d':k.c,k.l>12?1:.7]);
      if(!k.soft&&!k.tor&&!k.klar||k.halb){if(!solid(x,y-1)){c.fillStyle='#ffffff38';c.fillRect(X,Y,T,e)}if(!solid(x,y+1)){c.fillStyle='#0000004d';c.fillRect(X,Y+T-e*1.5,T,e*1.5)}if(!solid(x+1,y)){c.fillStyle='#00000038';c.fillRect(X+T-e,Y,e,T)}if(!solid(x-1,y)){c.fillStyle='#ffffff1f';c.fillRect(X,Y,e,T)}}}}
  glow.forEach(([X,Y,x,f,z0])=>{const z=(calm?1:1+Math.sin(t*8+x)*.05)*z0;c.fillStyle=f;[[1.5,.07],[1,.1],[.58,.16]].forEach(([r,a])=>{c.globalAlpha=a;const q=Math.round(r*T*z/6)*6;c.fillRect(X-q,Y-q,q*2,q*2)});c.globalAlpha=1});
  for(const b of g.tnt){const X=sx(b.x),Y=sy(b.y);c.drawImage(MCB.tex(ID.tnt),X,Y,T,T);if(Math.sin(b.t*22)>0){c.fillStyle='#ffffffb0';c.fillRect(X,Y,T,T)}}
  if(g.br){const X=sx(g.br.x),Y=sy(g.br.y);c.fillStyle='#150a05b0';RISS.slice(0,Math.ceil(g.br.v*14)).forEach(([a,b,l,m])=>c.fillRect(X+a*e,Y+b*e,l*e,m*e))}
  for(const q of g.crit)if(!q.weg&&Math.abs(q.x-g.cx)<cols/2+3)MCB.tier(c,q,sx(q.x),sy(q.y),T,t);
  if(g.on)for(const q of g.leute.values())if(Math.abs(q.x-g.cx)<cols)MCB.doll(c,tracht(q.c),sx(q.x),sy(q.y),T*1.8/32,q.walk,q.f,q.arm>0?1.1+Math.sin(q.arm*30)*.5:0);
  if(ST.mode!=='menu'&&!(p.inv>0&&Math.sin(t*36)>.2))MCB.doll(c,skin,sx(p.x),sy(p.y),T*1.8/32,p.walk,p.f,p.arm>0?1.1+Math.sin(p.arm*30)*.5:0);
  nass.forEach(([X,Y,b,o])=>{const z=o?0:e*3;c.drawImage(MCB.tex(b),0,o?0:3,16,o?16:13,X,Y+z,T,T-z);if(!o){c.fillStyle=b===ID.lava?'#ffe27a':'#bfe0ffb0';c.fillRect(X,Y+z,T,e)}});
  g.fx.forEach(f=>{c.fillStyle=f.c;c.fillRect(sx(f.x),sy(f.y),f.s*T/32,f.s*T/32)});
  /* Licht: ein Pixel je Block, weich hochskaliert */
  if(!lc||lc.width!==cols+2||lc.height!==rows+2){lc=document.createElement('canvas');lc.width=cols+2;lc.height=rows+2}const x=lc.getContext('2d'),I=x.createImageData(cols+2,rows+2);
  for(let j=0;j<rows+2;j++)for(let i=0;i<cols+2;i++){const X=X0-1+i,Y=Y0-1+j,k=(j*(cols+2)+i)*4;let l=Y>=WY?0:lum(X,Y);if(ST.mode!=='menu')l=Math.max(l,clamp(.62-Math.hypot(X+.5-p.x,Y+.5-p.y+1)*.12,0,1));if(Y>GLUT)l=Math.max(l,.2);I.data[k]=Y>GLUT?26:10;I.data[k+1]=5;I.data[k+2]=Y>GLUT?8:20;I.data[k+3]=Y<0?(1-s)*120:Math.round((1-Math.pow(l,.58))*238)}
  x.putImageData(I,0,0);c.imageSmoothingEnabled=true;c.drawImage(lc,sx(X0-1),sy(Y0-1),(cols+2)*T,(rows+2)*T);c.imageSmoothingEnabled=false;
  if(ST.mode==='play'&&ptr){const k=cell();if(k&&inReach(k)&&k.y>=0&&k.y<WY){c.strokeStyle='#1a0f08';c.lineWidth=5;c.strokeRect(sx(k.x)+1,sy(k.y)+1,T-2,T-2);c.strokeStyle='#fff';c.lineWidth=2;c.strokeRect(sx(k.x)+1,sy(k.y)+1,T-2,T-2)}}
  c.textAlign='center';c.font='22px "Jersey 10",monospace';if(g.on)for(const q of g.leute.values()){const X=sx(q.x),Y=sy(q.y-2.02),b=c.measureText(q.n).width+12;c.fillStyle='#140a12a6';c.fillRect(X-b/2,Y-18,b,22);c.fillStyle=Netz.FARBE[q.c];c.fillText(q.n,X,Y-1)}
  c.font='24px "Jersey 10",monospace';g.tx.forEach(x=>{c.globalAlpha=clamp(x.l*1.6,0,1);c.fillStyle='#1a0f08';c.fillText(x.s,sx(x.x)+2,sy(x.y)+2);c.fillStyle='#fff';c.fillText(x.s,sx(x.x),sy(x.y))});c.globalAlpha=1;
  const W=ST.mode!=='menu'&&g.crit.find(e=>e.typ==='waechter');if(W){const b=Math.min(420,w*.7),X=(w-b)/2,Y=w<780?150:70;c.fillStyle='#1a0f08';c.fillRect(X-4,Y-4,b+8,22);c.fillStyle='#0d2a33';c.fillRect(X,Y,b,14);c.fillStyle='#22c0c8';c.fillRect(X,Y,b*clamp(W.hp/MOB.waechter.hp,0,1),14);c.fillStyle='#1a0f08';c.fillText(MOB.waechter.n,w/2+2,Y+40);c.fillStyle='#d9fffa';c.fillText(MOB.waechter.n,w/2,Y+38)}
  if(g.on&&ST.mode==='play'&&!MCW.stueck(cxVon(p.x))){c.fillStyle='#fff';c.fillText('Die Welt wird geladen …',w/2,h/2)}}

/* ---------- Skin ---------- */
function setSkin(u){skin=skin||MCB.own();const done=()=>{const c=$('skin');if(c)show()};if(!u){skin=MCB.own();done();return}const i=new Image();i.onload=()=>{if(i.width===64&&(i.height===64||i.height===32)){const c=document.createElement('canvas');c.width=64;c.height=i.height;c.getContext('2d').drawImage(i,0,0);skin=c;done()}};i.src=u}
function readSkin(file){const r=new FileReader();r.onload=()=>{const i=new Image();i.onload=()=>{if(i.width!==64||i.height!==64&&i.height!==32){put('skinMsg','Das ist kein Skin. Nimm eine PNG-Datei mit 64 × 64 Pixeln.');return}setSkin(r.result);try{localStorage.setItem('was-justus-zockt-skin',JSON.stringify(r.result))}catch(e){}put('skinMsg','Skin geladen. Deine Figur trägt ihn jetzt in der Höhle.')};i.onerror=()=>put('skinMsg','Diese Datei ist kein Bild.');i.src=r.result};r.readAsDataURL(file)}
function show(){const v=$('skin');if(!v||!skin)return;const q=Math.min(2,devicePixelRatio||1),W=150,H=230;if(v.width!==W*q||v.height!==H*q){v.width=W*q;v.height=H*q}const c=v.getContext('2d');c.setTransform(q,0,0,q,0,0);c.clearRect(0,0,W,H);c.fillStyle='#0006';c.fillRect(W/2-44,H-14,88,8);MCB.doll(c,skin,W/2,H-12,6,calm?.3:performance.now()/190)}

/* ---------- Online: eine gemeinsame Welt auf dem Server ---------- */
/* Werkzeug, Inventar und Ziele bleiben im Browser, die Blöcke verwaltet der Server. Er schickt die Saat, die Landschaft rechnet jeder selbst.
   Was gebaut wurde, holt sich der Browser Stück für Stück, so weit man sieht. */
const NAH=4,trachten=[],tracht=i=>trachten[i]||(trachten[i]=MCB.own(Netz.FARBE[i],mix(Netz.FARBE[i],'#14080a',.2),mix(Netz.FARBE[i],'#14080a',.4)));
const neuer=(id,n,c,x,y)=>g.leute.set(id,{n,c,x,y,f:1,walk:0,arm:0}),nah=x=>Math.abs(x-g.p.x)<16;
function liste(){const e=$('mcOn');if(e&&g.on)e.innerHTML=`<b>${g.leute.size+1} online</b>`+[...g.leute.values()].slice(0,8).map(q=>`<span style="color:${Netz.FARBE[q.c]}" translate="no">${Netz.esc(q.n)}</span>`).join('')}
/* Weit weg: vergessen. Der Server weiß es noch und sagt für ferne Stücke auch nichts mehr an. */
function vergiss(m){for(const cx of[...g.da])if(Math.abs(cx-m)>NAH){g.da.delete(cx);g.e.delete(cx);g.ch.delete(cx)}MCW.g=g}
const holen=cx=>{if(g.da.has(cx))return true;const j=performance.now();if(Math.abs(cx-cxVon(g.dort))<=NAH&&!(j-(g.frag.get(cx)||-9e9)<2500)){g.frag.set(cx,j);Netz.sag(['c',cx])}return false};
function fremde(dt){
  const T=Netz.sicht(),p=g.p;
  for(const q of g.leute.values()){const x=q.x;Netz.folge(q,T);q.arm-=dt;if(Math.abs(q.x-x)>dt*.6)q.walk+=dt*11;else q.walk=lerp(q.walk,Math.round(q.walk/Math.PI)*Math.PI,Math.min(1,dt*12))}
  for(const e of g.crit){const x=e.x,y=e.y;Netz.folge(e,T);e.vx=(e.x-x)/(dt||1);e.vy=(e.y-y)/(dt||1);e.hit-=dt;if(e.zu>0)e.zu-=dt}
  g.pw=(g.pw||0)+dt;if((g.pz=(g.pz||0)-dt)>0)return;g.pz=.066;const m=['p',Math.round(p.x*100),Math.round(p.y*100),p.f,p.arm>0?1:0],s=m.join();if(s!==g.ps||g.pw>1){g.ps=s;g.pw=0;Netz.sag(m);g.dort=p.x}}
function los(k){
  const o=load(OKEY),l=o&&o[k]||{},K=k==='k',s=l.v===2?l:Array.isArray(l.inv)?{...alterStand(l),p:null,id:l.id}:l,ort=Array.isArray(s.p)&&s.p.every(Number.isFinite);
  Netz.auf(['hallo',Netz.V,'mc',S.name,k.toUpperCase(),...(s.id?[s.id,...(ort?[Math.round(s.p[0]*100),Math.round(s.p[1]*100)]:[])]:[])],{
    welt(wid,saat,alt,day,ich,x,y,da){
      if(!Number.isInteger(saat)){Netz.zu();Netz.getrennt('mc',4003);return} // ein Server von früher schickt hier die ganze Karte
      nimm(MCW.neueWelt(K?'kreativ':'überleben',saat));Object.assign(g,{on:k,wid,alt:MCW.alteWelt(alt),day,name:'Online',leute:new Map(),da:new Set(),frag:new Map(),warte:()=>true,dort:x/100});
      uebernehmen(s.id===wid?{...s,p:null}:null);if(s.v!==2)for(const n of Object.keys(g.inv))leiste(+n);g.ch.clear();g.warte=holen;MCW.g=g;Object.assign(g.p,{x:x/100,y:y/100,inv:2,hp:s.id===wid&&ort&&s.p[2]>0?clamp(s.p[2],.5,HERZEN):HERZEN});g.hoch=g.p.y;
      da.forEach(q=>neuer(...q.slice(0,3),q[3]/100,q[4]/100));play();liste();note(da.length?`${da.length===1?da[0][1]+' ist':da.length+' andere sind'} gerade in der Welt`:'Noch ist keiner da. Die Welt bleibt für alle gespeichert.',4200)},
    c(cx,e){if(!g.on)return;g.e.set(cx,MCW.entpack(e));g.da.add(cx);g.ch.delete(cx);MCW.g=g;g.relight=true},
    t(T,ps,cs){
      for(const[id,x,y,f,arm]of ps){const q=g.leute.get(id);if(!q)continue;Netz.spur(q,[T,x/100,y/100]);q.f=f;if(arm)q.arm=.2}
      const alt=new Map(g.crit.map(e=>[e.id,e]));g.crit=cs.filter(q=>ARTEN[q[1]]).map(([id,a,x,y,fl,hp])=>{const e=alt.get(id)||{id,typ:ARTEN[a],x:x/100,y:y/100,hit:0,walk:0};e.gr=!!(fl&1);e.b=fl&2?1:0;if(!(fl&4))e.zu=0;else if(!(e.zu>0))e.zu=1.3;e.f=fl&8?1:-1;e.hp=hp;Netz.spur(e,[T,x/100,y/100]);return e})},
    da(id,n,c,x,y){neuer(id,n,c,x/100,y/100);liste();note(n+' ist dazugekommen')},
    fort(id){const q=g.leute.get(id);g.leute.delete(id);liste();if(q)note(q.n+' ist gegangen')},
    b(x,y,n,wer){if(!g.da.has(cxVon(x)))return;const a=at(x,y);if(a===n)return;set(x,y,n);if(wer&&nah(x)&&(n||a)){if(n)Snd.tone(150,90,.07,'square',.03);else{crumbs(x,y,a);Snd.noise(.12,.04,B[a].w==='p'?1500:600)}}},
    plus(d,k,x,y){fund(d,k,x,y)},z(n){give(n===ID.weizenJung?ID.samen:n===ID.beeren?ID.beere:n)},
    tot(id,typ,ich){const e=g.crit.find(e=>e.id===id);if(e){platzt(e);g.crit=g.crit.filter(q=>q!==e)}if(ich&&ARTEN[typ])besiegt(ARTEN[typ])},
    voll(){seltener('Die Online-Welt ist voll. Neue Stellen lassen sich gerade nicht mehr verändern.')},
    knall(x,y,r){knall(x/100,y/100,r,false)},ruf(){bruell()},
    tag(d){if(Math.abs(d-g.day)>.01)g.day=d},
    zurueck(x,y){g.p.x=x/100;g.p.y=y/100;g.p.vy=0;g.hoch=g.p.y},
    weg:c=>Netz.getrennt('mc',c)})}

/* Nach dem Menü: die letzte Welt im Hintergrund, dazu eine langsame Kamerafahrt */
function kulisse(){ptr=act_=null;const l=welten()[0];if(!(l&&lies(l.id)))frisch('überleben','');g.demo=true;g.cx=undefined;cam(1)}
return{
  resize,draw,update,show,readSkin,
  online:()=>!!(g&&g.on),
  idleInit:kulisse,
  idle(dt){t+=dt;if(!g||ST.mode==='over')return;if(g.kx===undefined)g.kx=g.cx;g.kx+=dt*1.6;g.cx=g.kx;g.cy=lerp(g.cy,hoehe(Math.round(g.cx))-2.4,Math.min(1,dt*.8));MCW.raeume(24)},
  menu(){umzug();const l=welten(),e=l[0],r=S.rec.mc;return`<div class="box title"><h2>Tiefbau</h2><p>Eine endlose Welt mit über 20 Landschaften und 500 Blöcken. Fäll Bäume, bau Werkzeug, grab dich bis in die Unterwelt. Oder bau einfach drauflos.</p><div class="stack">${e?`<button class="btn big" data-act="go" data-id="${e.id}"><span>Weiterspielen</span><small translate="no">${Netz.esc(txt(e.n)||'Welt')}</small></button>`:''}<button class="btn${e?'':' big'}" data-act="neu">Neue Welt</button><button class="btn" data-act="welten">Meine Welten</button></div>${Netz.knopf('mc')}${r&&r.time<1e8?`<p class="rec">Bestzeit: ${Math.floor(r.time/60)}:${String(r.time%60).padStart(2,'0')}</p>`:''}${ST.touch?'<p class="keys"><span>Block halten: abbauen. Leeres Feld tippen: setzen.</span></p>':hint([['WASD','laufen, springen'],['Halten','abbauen'],['Rechtsklick','setzen'],['E','Inventar']])}</div>`},
  hud:()=>`<div class="tl"><div class="goal"><small>Ziel</small><b id="mcGoal"></b></div></div><div class="tr"><div class="dep"><span id="mcBio"></span><span>Tiefe <b id="mcDep">0</b></span><span>Zuhause <b id="mcWeg"></b></span></div><div id="mcOn"></div></div><div id="mcToast" class="toast" aria-live="polite"></div><div id="mcMsg" class="msg" aria-live="polite"></div>${ST.touch?'<div class="pad"><button data-hold="l" aria-label="Links"><svg viewBox="0 0 8 8"><path d="M5 1v6H4V6H3V5H2V3h1V2h1V1z"/></svg></button><button data-hold="r" aria-label="Rechts"><svg viewBox="0 0 8 8"><path d="M3 1v6h1V6h1V5h1V3H5V2H4V1z"/></svg></button></div><div class="pad2"><button data-hold="d" aria-label="Runter"><svg viewBox="0 0 8 8"><path d="M1 3h6v1H6v1H5v1H3V5H2V4H1z"/></svg></button><button data-hold="u" aria-label="Springen"><svg viewBox="0 0 8 8"><path d="M1 5h6V4H6V3H5V2H3v1H2v1H1z"/></svg></button></div>':''}<div class="bot"><div class="over"><div id="mcHp" role="img"></div><span id="mcSel"></span><button class="wb" data-hud="craft">Inventar${ST.touch?'':' <kbd>E</kbd>'}</button></div><div id="mcBar"></div></div>`,
  pausen:()=>g.on?'':'<button class="btn" data-act="sichern">Welt speichern</button>',
  start(){g.demo=false;g.crit=[];g.cx=undefined;cam(1);keyb={};bar();hearts();umschau();melde();zs=zneu();if(!g.on&&window.Konto)Konto.start('mc')},
  act(a,el){
    const id=el.dataset.id,name=()=>txt($('wN').value);
    if(a==='online'||a==='nz-los')Netz.act('mc',a,el,los);
    if(a==='go'){if(lies(id))play();else weltenMenue('Diese Welt lässt sich nicht mehr öffnen.')}
    if(a==='neu')neuMenue();if(a==='welten')weltenMenue();if(a==='nenne')nenne(id);if(a==='datei')alsDownload(id);
    if(a==='anlegen'){const s=$('wS').value.trim();let z;if(s){z=/^-?\d{1,10}$/.test(s)?+s|0:[...s].reduce((q,c)=>Math.imul(q,31)+c.codePointAt(0)|0,7)}frisch(el.dataset.m,name()||'Welt',z);g.demo=false;if(store())play();else neuMenue('Dafür ist im Speicher deines Browsers kein Platz mehr. Lösch erst eine alte Welt.')}
    if(a==='nennen'){const n=name(),d=load(ALT+'-'+id);if(n&&d&&lege(ALT+'-'+id,{...d,n}))lege(LISTE,welten().map(q=>q.id===id?{...q,n}:q));weltenMenue()}
    if(a==='weg'){if(!el.dataset.sure){el.dataset.sure=1;el.textContent='Wirklich löschen?';return}lege(LISTE,welten().filter(q=>q.id!==id));try{localStorage.removeItem(ALT+'-'+id)}catch(e){}kulisse();weltenMenue()}
    if(a==='sichern'){const ok=store();el.textContent=ok?'Gespeichert':'Speichern ging nicht';if(ok)Snd.ok()}
    if(a==='close')zurueck();
    if(a==='tab'){ui.tab=el.dataset.i;ui.kat=ui.such='';wieder(el)}
    if(a==='hs'){ui.slot=+el.dataset.i;g.sel=ui.slot+1;bar();wieder(el)}
    if(a==='hi'){const n=+el.dataset.n,i=g.hot.indexOf(n);if(i>=0)g.hot[i]=g.hot[ui.slot];g.hot[ui.slot]=n;g.sel=ui.slot+1;g.dirty=true;bar();wieder(el)}
    if(a==='mach'){mach(+el.dataset.i,!!el.dataset.m);wieder(el)}},
  pickKey(c){if(c==='KeyE'||c==='Escape'){zurueck();return true}return false},
  hudAct(a,el){if(a==='craft')craft();if(a==='slot'){g.sel=+el.dataset.i;bar()}},hold(k,v){keyb[k]=v},
  down(x,y,e){ptr={x,y,id:e.pointerId};const c=cell(),n=at(c.x,c.y);g.pl=null;g.kf=0;g.tz=t;g.tc=c;if(e.button===2)act_=nutze(c)?null:'place';else act_=g.crit.some(q=>!MOB[q.typ].gesch&&Math.abs(q.x-c.x-.5)<MOB[q.typ].w+.6&&c.y<q.y&&c.y+1>q.y-MOB[q.typ].h)?'hit':n&&!B[n].fl?'mine':'place';
    if(act_==='place')place(c);if(act_==='hit'&&strike(c))g.kf=.35}, // sofort, ein schneller Klick ist vor dem nächsten Bild schon wieder vorbei
  move(x,y,e){if(ST.mode!=='play')return;if(e.pointerType==='touch'&&!act_)return;if(act_&&ptr&&ptr.id!==e.pointerId)return;ptr={x,y,id:e.pointerId}},
  up(x,y,e){if(ptr&&ptr.id!==e.pointerId)return;const c=cell(),kurz=act_==='mine'&&g.tc&&t-g.tz<.28&&c&&c.x===g.tc.x&&c.y===g.tc.y;act_=null;if(kurz)nutze(c);if(e.pointerType==='touch')ptr=null},
  wheel(d){g.sel=(g.sel+d+9)%9;bar()},
  key(c){const p=g.p,X=Math.floor(p.x+p.f*.9),Y=Math.floor(p.y-.4);if(c==='KeyE')craft();const m=/^Digit([1-9])$/.exec(c);if(m){g.sel=+m[1]-1;bar()}if(c==='KeyQ'){g.pl=null;place({x:X,y:Y})}
    if(c==='KeyR')[[X,Y],[X,Y-1],[Math.floor(p.x),Y],[Math.floor(p.x),Y+1]].some(([x,y])=>nutze({x,y}))},
  leave(){act_=null;keyb={};store();melde()},
}})();
