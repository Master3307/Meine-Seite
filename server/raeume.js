'use strict';
/* Räume des Spielservers: Wer ist da, was darf er, was erfahren die anderen? Läuft in server.swift.
   Nachrichten sind JSON-Listen, vorn steht die Art. Alles, was von außen kommt, wird hier geprüft. */
const dienst=(()=>{
const V=2,leute=new Map(),UNFUG=new Error('Unfug'),C=100; // C: Orte reisen als ganze Zahlen, 100 = ein Feld
const uhr=()=>wirt.zeit()/1000,rund=T=>Math.round(T*1000)/1000;
const sag=(p,...m)=>wirt.sende(p.nr,JSON.stringify(m)),alle=(ps,m,ausser)=>{const s=JSON.stringify(m);for(const p of ps)if(p!==ausser)wirt.sende(p.nr,s)};
const ganz=(v,a,b)=>{if(!Number.isInteger(v)||v<a||v>b)throw UNFUG;return v};
const sauber=s=>(typeof s==='string'?s.slice(0,60):'').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu,'').replace(/\s+/g,' ').trim().slice(0,14);
/* Gleiche Namen bekommen eine Nummer */
const eigen=(n,ps)=>{const da=new Set([...ps].map(p=>p.name.toLowerCase()));let m=n,i=2;while(da.has(m.toLowerCase()))m=n.slice(0,12)+' '+i++;return m};
/* Vorrat: erlaubt kurze Schübe, aber auf Dauer nur eine feste Menge pro Sekunde */
/* Ergebnisse für angemeldete Spieler: der Server zählt selbst, konten.js trägt ein */
const zaehle=(p,s,r)=>{if(p&&p.konto&&typeof konten!=='undefined')konten.online(p.konto.id,s,r)};
const vorrat=(max,proS)=>({v:max,t:uhr(),nimm(n=1){const j=uhr();this.v=Math.min(max,this.v+(j-this.t)*proS);this.t=j;if(this.v<n)return false;this.v-=n;return true}});

/* ---------- Minecraft: zwei gemeinsame Welten. Sie bleiben auch nach einem Neustart erhalten. ---------- */
const M=GAMES.mc.regeln,WELTVOLL=20;M.breit();
function bauwelt(datei,mode){
  let g=null,neu=false,gesichert=uhr(),tagT=0,sendT=0;const ps=new Map();
  try{const d=JSON.parse(wirt.lade(datei)||'null');if(d&&d.m.length===M.BREIT*M.WY&&d.top.length===M.BREIT)g={id:d.id,m:M.unb(d.m),top:d.top,day:d.day}}catch(e){wirt.log(datei+' ist unlesbar, es gibt eine neue Welt')}
  if(!g){const n=M.gen(mode);g={id:Math.random().toString(36).slice(2,10),m:n.m,top:n.top,day:.2};neu=true}
  Object.assign(g,{mode,crit:[],relight:true});
  const start=()=>({x:M.BREIT>>1,y:g.top[M.BREIT>>1]-.01}),frei=mode==='kreativ';
  const nah=(p,x,y)=>Math.hypot(x+.5-p.x,y+1.5-p.y)<M.REACH+1.2; // etwas Nachsicht, die Meldung hinkt hinterher
  const setze=(x,y,b,wer)=>{M.set(x,y,b);neu=true;alle(ps.values(),['b',x,y,b,wer.id])};
  const zahl=()=>({abgebaut:0,gebaut:0,holz:0,kohle:0,eisen:0,kristall:0,schleim:0,tiefe:0,t:uhr()}),SORTE={5:'holz',8:'kohle',9:'eisen',10:'kristall'};
  const melde=p=>{const z=p.mz;if(!z)return;p.mz=zahl();if(z.abgebaut||z.gebaut||z.schleim||z.tiefe)zaehle(p,'mc',{...z,zeit:Math.round(uhr()-z.t),online:1,kreativ:frei?1:0,ziele:0,fertig:0})};
  const anders={ // was eine Spielerin oder ein Spieler tun kann
    p(p,x,y,f,arm){
      x=ganz(x,0,M.BREIT*C)/C;y=ganz(y,-4000,M.WY*C)/C;const s=start(),heim=Math.hypot(x-s.x,y-s.y)<3;
      if(!heim&&!p.weg.nimm(Math.hypot(x-p.x,y-p.y))||M.hits(x,y,.2,1.5)){sag(p,'zurueck',Math.round(p.x*C),Math.round(p.y*C));return}
      if(p.x!==x||p.y!==y)p.aktiv=uhr();p.x=x;p.y=y;p.f=f<0?-1:1;p.arm=arm?1:0;const X=Math.min(M.BREIT-1,Math.max(0,Math.floor(x)));p.mz.tiefe=Math.max(p.mz.tiefe,Math.round(y-g.top[X]))},
    a(p,x,y,pk){ // abbauen
      ganz(x,0,M.BREIT-1);ganz(y,0,M.WY-1);ganz(pk,0,3);const b=M.at(x,y),K=M.B[b];
      const dauer=!b||b===12?99:frei?.12:K.h/(K.s?M.SP[pk]:1+pk*.35);
      if(!b||b===12||(K.s||0)>(frei?3:pk)||M.tabu(x,y)||!nah(p,x,y)||!p.kraft.nimm(dauer*.8)){sag(p,'b',x,y,b);return}
      setze(x,y,0,p);const d=M.beute(b);if(d)sag(p,'plus',d,x,y);p.mz.abgebaut++;if(SORTE[d])p.mz[SORTE[d]]++;if(y&&M.at(x,y-1)===11){setze(x,y-1,0,p);sag(p,'plus',11,x,y-1)}},
    s(p,x,y,b){ // setzen
      ganz(x,0,M.BREIT-1);ganz(y,0,M.WY-1);ganz(b,1,11);
      if(!M.passt(x,y)||M.tabu(x,y)||!nah(p,x,y)||!M.B[b].soft&&[...ps.values()].some(q=>q!==p&&M.steht(q,x,y))||!p.bau.nimm()){sag(p,'b',x,y,M.at(x,y));sag(p,'z',b);return}
      setze(x,y,b,p);p.mz.gebaut++},
    h(p,id,pk){ // Schleimwürfel hauen
      ganz(id,0,1e9);ganz(pk,0,3);const e=g.crit.find(e=>e.id===id);if(!e||Math.hypot(e.x-p.x,e.y-p.y+1)>5||!p.hieb.nimm())return;
      if(M.treffer(e,p,frei?3:pk)){alle(ps.values(),['tot',id]);sag(p,'plus',8,Math.floor(e.x),Math.floor(e.y-1));p.mz.schleim++}}};
  return{
    get voll(){return ps.size>=WELTVOLL},get n(){return ps.size},
    rein(p,k,wid,x,y){
      M.g=g;const s=start();p.name=eigen(p.name,ps.values());p.c=farbe(ps.values());
      if(wid===g.id){x=ganz(x,0,M.BREIT*C)/C;y=ganz(y,-4000,M.WY*C)/C;if(!M.hits(x,y)){s.x=x;s.y=y}} // weiter, wo man aufgehört hat
      Object.assign(p,s,{f:1,arm:0,aktiv:uhr(),weg:vorrat(26,24),kraft:vorrat(1.6,1),bau:vorrat(8,9),hieb:vorrat(3,4),mz:zahl()});
      sag(p,'welt',g.id,M.b64(g.m),g.top,Math.round(g.day*1e4)/1e4,p.id,Math.round(p.x*C),Math.round(p.y*C),[...ps.values()].map(q=>[q.id,q.name,q.c,Math.round(q.x*C),Math.round(q.y*C)]));
      alle(ps.values(),['da',p.id,p.name,p.c,Math.round(p.x*C),Math.round(p.y*C)]);ps.set(p.id,p)},
    raus(p){melde(p);ps.delete(p.id);alle(ps.values(),['fort',p.id]);if(!ps.size){g.crit=[];this.sichern()}},
    text(p,art,...m){M.g=g;if(Object.hasOwn(anders,art))anders[art](p,...m);else throw UNFUG},
    takt(dt,T){
      if(!ps.size)return;M.g=g;g.day=(g.day+dt/170)%1;if(g.relight)M.light();M.critters(dt,[...ps.values()]);
      if((tagT-=dt)<=0){tagT=10;alle(ps.values(),['tag',Math.round(g.day*1e4)/1e4])}
      if((sendT-=dt)>0)return;sendT+=.075;if(sendT<0)sendT=0;
      for(const p of ps.values()){const da=[];for(const q of ps.values())if(q!==p){const z=Math.round(q.x*C)+','+Math.round(q.y*C)+','+q.f+','+q.arm;if(p['s'+q.id]!==z){p['s'+q.id]=z;da.push([q.id,Math.round(q.x*C),Math.round(q.y*C),q.f,q.arm])}}
        sag(p,'t',rund(T),da,g.crit.filter(e=>Math.abs(e.x-p.x)<30).map(e=>[e.id,Math.round(e.x*C),Math.round(e.y*C),e.gr?1:0]))}},
    pflege(){for(const p of[...ps.values()]){if(uhr()-p.aktiv>1200)wirt.trenne(p.nr,4001);else if(uhr()-p.mz.t>120)melde(p)}if(neu&&uhr()-gesichert>15)this.sichern()},
    sichern(){
      if(!neu)return;const s=JSON.stringify({id:g.id,m:M.b64(g.m),top:g.top,day:g.day}),tag=datei+'-'+['so','mo','di','mi','do','fr','sa'][new Date().getDay()];
      if(wirt.speichere(datei,s)){neu=false;gesichert=uhr();wirt.speichere(tag,s)}}}} // für jeden Wochentag eine Sicherung
const welten={u:bauwelt('welt-ueberleben','überleben'),k:bauwelt('welt-kreativ','kreativ')};

/* ---------- Fortnite: Warteraum und laufende Runden ---------- */
const F=GAMES.fn.regeln,PLATZ=16,RUNDEN=6,SICHT=1100,G=Math.round,W=a=>G((a%TAU+TAU)%TAU*1000),art=k=>F.WK.indexOf(k);F.stumm();
const farbe=ps=>{const da=[...ps].map(p=>p.c);let c=0;while(c<11&&da.includes(c))c++;return c};
const runden=new Set(),laufend=()=>[...runden].filter(r=>r.laeuft);
/* Ein Warteraum je Teamgröße m. Jeder sitzt in einem Team, tm zählt von 0. leer sind die Teams, die keine Computer dazubekommen sollen. */
const raum=m=>({
  m,ps:new Map(),start:0,seit:0,leer:new Set(),plaetze:Math.ceil(PLATZ/m),
  get voll(){return this.ps.size>=PLATZ||laufend().length>=RUNDEN},
  zahl(){const n=[];for(const p of this.ps.values())n[p.tm]=(n[p.tm]||0)+1;return n},
  rein(p,lv){p.lv=ganz(lv,0,2);p.m=m;p.name=eigen(p.roh||(p.roh=p.name),this.ps.values());p.c=farbe(this.ps.values());p.bereit=false;p.seit=uhr();p.ort=this;p.wahl=vorrat(4,2);
    const n=this.zahl();p.tm=0;while((n[p.tm]||0)>=m)p.tm++;this.ps.set(p.id,p);this.plan()},
  raus(p){this.ps.delete(p.id);this.plan()},
  text(p,art,a,b){
    if(art!=='bereit'&&art!=='team'&&art!=='fuell'||!p.wahl.nimm())return; // jede Änderung geht an alle im Raum: darum nicht beliebig oft
    if(art==='bereit'){ganz(b,0,2);if(p.bereit===!!a&&p.lv===b)return;p.bereit=!!a;p.lv=b;this.plan()}
    else if(art==='team'){ganz(a,0,this.plaetze-1);if(p.tm===a||(this.zahl()[a]||0)>=m)return;p.tm=a;this.plan()}
    else if(art==='fuell'){const v=!a;if(this.leer.has(p.tm)===v)return;v?this.leer.add(p.tm):this.leer.delete(p.tm);this.plan()}},
  schwer(){const l=[...this.ps.values()];return l.length?G(l.reduce((s,p)=>s+p.lv,0)/l.length):1},
  /* Sind alle bereit, geht es gleich los. Spätestens eine halbe Minute nach dem Ersten, damit keiner den Start aufhalten kann. */
  plan(){
    const l=[...this.ps.values()],n=l.filter(p=>p.bereit).length,j=uhr();if(!n)this.seit=this.start=0;else{if(!this.seit)this.seit=j;const ende=this.seit+30;this.start=n<l.length?ende:Math.min(ende,this.start&&this.start<ende?this.start:j+4)}
    const z=this.zahl();for(const t of[...this.leer])if(!z[t])this.leer.delete(t);
    const liste=l.map(p=>[p.id,p.name,p.c,p.bereit?1:0,p.tm]),fu=[...Array(this.plaetze)].map((_,t)=>this.leer.has(t)?0:1),drin=laufend().reduce((s,r)=>s+r.n,0);
    for(const p of l)sag(p,'raum',liste,p.id,this.start?Math.max(0,rund(this.start-j)):null,this.schwer(),drin,m,fu)},
  takt(dt,T){if(!this.start||T<this.start||laufend().length>=RUNDEN)return;const l=[...this.ps.values()],lv=this.schwer(),leer=new Set(this.leer);this.ps.clear();this.leer.clear();this.start=this.seit=0;runden.add(insel(l,lv,m,leer))},
  pflege(){for(const p of[...this.ps.values()])if(uhr()-p.seit>900)wirt.trenne(p.nr,4001)},
  sichern(){}}),warte=[null,raum(1),raum(2),raum(3),raum(4)];
/* Eine Runde. ps sind die Verbindungen, p.e ist die Figur dazu, p.auge die, der jemand nach dem Ausscheiden zuschaut. */
function insel(leute_,lv,M,leer){
  const ps=new Set(leute_),saat=Math.floor(Math.random()*2**31),a=rnd(0,TAU),q=rnd(-600,600),t0=uhr(),I=F.saat(saat,F.island),quer=F.quer(I);F.runde(I,F.LV[lv],a,q);const g=F.g;
  g.mode='run';g.tg=M;g.fly.t=-1.5;g.st.wait+=5;const nach=new Map(),fuell=[];for(const p of ps)nach.set(p.tm,[...(nach.get(p.tm)||[]),p]);
  for(const t of[...nach.keys()].sort((x,y)=>x-y)){const T=F.team(nach.get(t).map(p=>p.e=F.person(p.name,F.COL[p.c],{f:p.c,mensch:true,wait:true,iv:0,wer:p})));g.all.push(...T.ms);fuell[T.id]=!leer.has(t)} // Teams ohne Lücken neu nummeriert
  F.aufstellen(fuell,F.ALLE,G(560*F.LV[lv].boss*(1+.15*(ps.size-1))));
  let aus=0,war=false,schritte=0;const kr=()=>F.KR.map(k=>rund(g.st[k]||0)),an=(e,...m)=>{if(e.wer&&ps.has(e.wer))sag(e.wer,...m)},blick=p=>p.auge||p.e;
  const nah=(o,R,m,ausser)=>{const s=JSON.stringify(m);for(const p of ps)if(p!==ausser&&dist(blick(p),o)<R)wirt.sende(p.nr,s)};
  const hp=v=>Math.max(0,Math.ceil(v*10)/10),lebende=()=>g.all.filter(e=>!e.dead);
  const waffen=(e,rel)=>{const i=e.i!==e.iv?e.i:-1;e.iv=e.i;an(e,'waf',i,e.w.map(w=>w?[art(w.k),w.r,w.m]:0),...(rel==null?[]:[G(Math.max(0,rel)*100)]))};
  /* Wem schaut p als Nächstes zu: erst dem eigenen Team, dann dem, der einen erwischt hat, dann anderen Menschen */
  const naechster=(e,p)=>{const l=lebende().filter(x=>!x.wait),T=l.filter(x=>x.tm===p.e.tm&&x!==p.e),k=e&&e.last,m=l.filter(x=>x.mensch),w=T.length?T:k&&!k.npc&&l.includes(k)?[k]:m.length?m:l;return w.length?w[(w.indexOf(e)+1)%w.length]:null};
  const fertig=(e,platz)=>{if(e.fertig||!e.wer||!ps.has(e.wer))return;e.fertig=1;an(e,'ende',platz,e.k,blick(e.wer).id);
    zaehle(e.wer,'fn',{m:M,platz,von:g.teams.length,lv,k:e.k||0,dmg:Math.round(e.dmg||0),boss:g.boss.dead&&g.boss.last===e?1:0,truhen:e.truhen||0,hilfen:e.hilfen||0,zeit:Math.round(uhr()-t0),on:1})};
  const schluss=()=>{aus=uhr();const W=g.teams.filter(t=>!t.aus),w=W.length===1?W[0]:null;for(const p of ps){const T=g.teams[p.e.tm];fertig(p.e,T.aus?T.place:T===w?1:W.length)}
    for(const p of ps)if(!w||p.e.tm!==w.id)sag(p,'aus',w?w.ms[0].id:-1);warte[M].plan()};
  const melde={ // was die Regeln melden, geht an alle, die es sehen oder hören können
    f(e,x,y,k,r,s){nah({x,y},F.WP[k].rng+750,['f',e.id,G(x),G(y),W(e.a),art(k),r,...s.map(d=>G(d*1000))],e.wer)},
    it(o){alle(ps,['it',o.id,G(o.x),G(o.y),o.k,...(o.k==='w'?[art(o.w.k),o.w.r,o.w.m]:[o.big?1:0])])},
    nimm(e,o){if(o.k==='w')waffen(e);an(e,'iw',o.id,1);alle(ps,['iw',o.id],e.wer)},
    br(o){alle(ps,['br',o.id])},fa(o){alle(ps,['fa',o.id])},ho(e,b){nah(b,600,['ho',e.id,b.id],e.wer)},wa(o){alle(ps,['wa',o.id,G(o.x),G(o.y),W(o.a)])},tu(c){alle(ps,['tu',c.id])},
    tr(e,d,by,x,y,hoch,blau,glas){const f=(hoch?1:0)|(blau?2:0)|(glas?4:0),D=Math.max(1,G(d));if(by)an(by,'tr',e.id,D,G(x),G(y),f);an(e,'au',D,G(x),G(y),f,by?by.id:-1,hp(e.hp),hp(e.sh))},
    zap(e,d){an(e,'zap',d,hp(e.hp))},st(){alle(ps,['st',...kr()])},
    raus(e,by){alle(ps,['raus',e.id,e.weg?-2:by?by.id:-1,lebende().length])},
    platz(e,T){
      for(const p of ps)if(p.auge===e||p.e===e){p.auge=naechster(e,p);if(p.e!==e&&p.auge)sag(p,'auge',p.auge.id)}
      if(T.aus){for(const x of T.ms)if(x.dead)fertig(x,T.place)}else if(e.wer&&ps.has(e.wer))an(e,'tot',blick(e.wer).id); // raus, aber das Team lebt: zuschauen
      if(!aus&&(g.teams.filter(t=>!t.aus).length<2||!g.all.some(x=>x.mensch&&!x.dead)))schluss()},
    nieder(e,by){alle(ps,['nieder',e.id,by?by.id:-1])},auf(e,by){alle(ps,['auf',e.id,by.id])},
    wach(e){nah(e,1600,['wach'])},wut(e,neu){alle(ps,['wut',neu.map(n=>[G(n.x),G(n.y)])])},kranz(e,a){nah(e,1600,['kranz',W(a)])},zo(e,d,zs){nah(e,1600,['zo',G(d*100),zs.map(z=>[z.k==='blitz'?1:0,G(z.x),G(z.y),z.r,G(z.l*100)])])},
    stoss(e,x,y){e.wer.weg.v+=130;an(e,'stoss',G(x),G(y))}};
  const funk=(art,...m)=>melde[art](...m),hinein=()=>{F.g=g;F.funk=funk};
  const ab=e=>{const P=g.plane;e.wait=false;e.x=P.x;e.y=P.y;e.air=e.dauer=4.2;e.a=P.a;e.wer.flug=vorrat(260,660)};
  /* Neue Stelle annehmen, wenn sie zu Fuß oder am Schirm erreichbar ist und nicht in einer Wand liegt */
  const gehe=(p,e,x,y,a)=>{
    ganz(x,-6000,6000);ganz(y,-6000,6000);ganz(a,0,6284);const d=Math.hypot(x-e.x,y-e.y),luft=e.air>0,T=uhr(),z={x,y};e.a=a/1000;if(!luft)F.shove(z);
    if(!(luft?p.flug:e.down?p.kriech:p.weg).nimm(d)||Math.hypot(z.x-x,z.y-y)>17){if(T-(p.korr||0)>.15){p.korr=T;an(e,'zurueck',G(e.x),G(e.y))}return}
    const dt=Math.max(.03,T-(p.pT||0));p.pT=T;if(dt<.5){e.vx=(x-e.x)/dt;e.vy=(y-e.y)/dt}e.x=x;e.y=y;if(!luft){e.z=F.H(x,y);e.wet=F.wet(x,y)}};
  const tut={ // was die Spieler melden
    p(p,e,x,y,a,mv){gehe(p,e,x,y,a);e.mv=!!mv},
    f(p,e,x,y,a,T,...s){
      const w=e.w[e.i],K=w&&F.WP[w.k];if(!K||e.air>0||e.down)return;gehe(p,e,x,y,a);if(s.length!==(K.p||1))throw UNFUG;const m=Math.ceil(K.spr*1000);s=s.map(d=>ganz(d,-m,m)/1000);ganz(T,0,1e15);
      if(e.rel>0&&e.rel<.16){e.rel=0;w.m=K.mag}if(e.rel>0||w.m<=0||e.cd>.09){waffen(e,e.rel);return}const vor=e.cd;F.feuer(e,s,clamp(uhr()-T/1000,0,.35));e.cd+=clamp(vor,-.06,.09)},
    r(p,e){F.lade(e)},i(p,e,i){e.i=e.iv=ganz(i,0,2);e.rel=0},
    e(p,e){const o=e.offer;if(o&&!o.gone&&g.I.items.includes(o)&&dist(o,e)<60){F.tausch(e,o);waffen(e)}},
    w(p,e,x,y,a){if(e.air>0||e.down)return;gehe(p,e,x,y,a);F.wall(e)},
    hilf(p,e,id){if(id===-1){e.hilft=null;return}const o=g.men[ganz(id,0,1e4)];e.hilft=o&&F.freund(e,o)&&o.down&&!o.dead&&!e.down?o:null}, // ob es klappt, prüfen die Regeln bei jedem Schritt
    h(p,e,id){const b=g.I.ob.find(o=>o.id===ganz(id,0,1e9));if(b&&!(e.air>0)&&!e.down&&F.hart(b)&&F.hitBox(b,e.x,e.y,40)&&p.axt.nimm())F.hacken(e,b)}};
  const r={
    get n(){return ps.size},get laeuft(){return!aus},
    text(p,art,...m){
      if(art==='neu'){if(warte[M].ps.size>=PLATZ){wirt.trenne(p.nr,4002);return}r.raus(p);p.auge=p.e=null;warte[M].rein(p,p.lv);return}
      const e=p.e;hinein();if(art==='auge'){if(e.dead&&!aus){p.auge=naechster(p.auge,p);if(p.auge)sag(p,'auge',p.auge.id)}return}
      if(art==='j'){if(e.wait&&g.plane&&F.inside(g.plane.x,g.plane.y,1.12))ab(e);return}if(!Object.hasOwn(tut,art))throw UNFUG;if(!e.dead&&!e.wait&&!aus)tut[art](p,e,...m)},
    raus(p){ps.delete(p);const e=p.e;if(e&&!e.dead&&!aus){hinein();e.weg=1;e.wait=false;F.out(e,e.down?e.kn:null)}if(!ps.size)runden.delete(r);warte[M].plan()},
    takt(dt,T){
      if(aus)return;hinein();F.schritt(dt,T);if(aus)return;
      const P=g.plane,drin=!!P&&F.inside(P.x,P.y,.94);if(war&&!drin)for(const p of ps)if(p.e.wait&&!p.e.dead){if(!g.plane)g.plane={x:0,y:0,a:0};ab(p.e);sag(p,'ab',G(p.e.x),G(p.e.y))}war=drin; // wer schläft, springt am Ende der Insel
      if(++schritte%120===0)melde.st();if(schritte%2)return;
      for(const p of ps){
        const o=blick(p),oben=p.e.wait||p.e.air>0,l=[];if(!o)continue;if(T-(p.pT||0)>.7){p.e.mv=false;p.e.vx=p.e.vy=0}
        for(const e of g.men){if(e===p.e||e.dead||e.wait)continue;const luft=e.air>0,fr=e.tm===p.e.tm;if(!fr&&(!(oben&&luft)&&Math.abs(e.x-o.x)+Math.abs(e.y-o.y)>SICHT*1.5||!luft&&dist(e,o)>SICHT))continue; // das eigene Team sieht man immer
          const w=e.w[e.i],z=[e.id,G(e.x),G(e.y),W(e.a),(e.mv?1:0)|(e.hit>0?2:0)|(e.crown?4:0)|(e.boss&&e.q.on?8:0)|(luft?16:0)|(e.down?32:0)|(e.down&&e.halt>0?64:0)],s=[Math.max(0,Math.ceil(e.hp)),Math.ceil(e.sh),w?art(w.k)*10+w.r:-1];if(luft)z.push(G(e.air*100),G((e.dauer||4.2)*100));
          if(p.sah.get(e.id)!==s.join()){p.sah.set(e.id,s.join());z.push(...s)}l.push(z)}
        const ich=[hp(p.e.hp),hp(p.e.sh),p.e.wood,(p.e.down?1:0)|(p.e.down&&p.e.halt>0?2:0)];if(p.e.dead||p.ich===ich.join())sag(p,'t',rund(T),l);else{p.ich=ich.join();sag(p,'t',rund(T),l,ich)}}},
    pflege(){if(aus&&uhr()-aus>900)for(const p of[...ps])wirt.trenne(p.nr,4001)},sichern(){}}; // wer so lange auf das Ergebnis schaut, ist weg
  const liste=g.all.map(e=>[e.n,e.f,e.mensch?1:0,e.tm]),daten={saat,quer,lv,a,q,tg:M,T0:rund(uhr()+1.5),leute:liste,hp:g.boss.hpM,st:kr()};
  for(const p of ps){Object.assign(p,{ort:r,auge:null,sah:new Map(),ich:'',pT:0,korr:0,weg:vorrat(130,280),kriech:vorrat(60,110),flug:vorrat(260,660),axt:vorrat(2,2.8)});sag(p,'start',{...daten,ich:p.e.id})}
  wirt.log(`Fortnite-Runde (${F.TEAM[M-1]}) mit ${ps.size} ${ps.size===1?'Spieler':'Spielern'}, Insel in ${G((uhr()-t0)*1000)} ms`);return r}

/* ---------- Anmelden, Nachrichten verteilen, Takt ---------- */
let naechste=1,schlag=0;
const raeume=()=>[welten.u,welten.k,...warte.slice(1),...runden];
function hallo(p,m){
  let k=null;const o=m[m.length-1];if(m.length>4&&o&&typeof o==='object'&&!Array.isArray(o)){m=m.slice(0,-1);if(typeof konten!=='undefined'&&typeof o.t==='string')k=konten.wer(o.t)}
  const[a,v,art,name,...rest]=m;if(a!=='hallo')throw UNFUG;if(v!==V){wirt.trenne(p.nr,4000);return}
  p.konto=k;p.name=k?k.n:sauber(name);const r=art==='mc'?welten[rest[0]==='k'?'k':'u']:art==='fn'?warte[ganz(rest[1],1,4)]:null;if(!p.name||!r)throw UNFUG;if(r.voll){wirt.trenne(p.nr,4002);return}
  p.id=naechste++;p.art=art;r.rein(p,...rest);p.ort=p.ort||r;tempo()}
/* Nur rechnen, solange jemand da ist */
function tempo(){const z=[...leute.values()].some(p=>p.ort)?25:0;if(z!==schlag){schlag=z;wirt.takt(z)}}
function versuch(p,f){try{f()}catch(e){if(e!==UNFUG)wirt.log('Fehler: '+e+' '+String(e.stack).slice(0,300));if(++p.unfug>8)wirt.trenne(p.nr,1008)}}
return{
  rein(nr){leute.set(nr,{nr,seit:uhr(),unfug:0,ort:null})},
  raus(nr){const p=leute.get(nr);leute.delete(nr);if(p&&p.ort)versuch(p,()=>p.ort.raus(p));tempo()},
  text(nr,s){const p=leute.get(nr);if(p&&s!=='["."]')versuch(p,()=>{let m=null;try{m=JSON.parse(s)}catch(e){}if(!Array.isArray(m)||typeof m[0]!=='string')throw UNFUG;if(p.ort)p.ort.text(p,...m);else hallo(p,m)})},
  tick(dt){const T=uhr();for(const r of raeume())try{r.takt(dt,T)}catch(e){wirt.log('Fehler im Takt: '+e+' '+String(e.stack).slice(0,400))}},
  pflege(){for(const p of[...leute.values()])if(!p.ort&&uhr()-p.seit>12)wirt.trenne(p.nr,1008);for(const r of raeume())r.pflege()},
  ende(){for(const r of raeume())r.sichern()},
  status(){const n={v:V,fn:0,mc:0};for(const p of leute.values())if(p.ort)n[p.art]++;return JSON.stringify(n)}}})();
