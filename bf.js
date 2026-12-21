'use strict';
/* Battlefront-Welt: „Stellung halten“. Geschützstellung gegen Drohnenwellen, mit Hitze, EMP und Verbesserungen. */
GAMES.bf=(()=>{
const F='"Michroma",system-ui,sans-serif',LV=[{n:'Rekrut',v:.82,d:.7,m:1},{n:'Veteran',v:1,d:1,m:1.5},{n:'Elite',v:1.25,d:1.35,m:2}];
let W=800,H=520,k=1,L=[],stars=[],en=[],my=[],foe=[],fx=[],tx=[],q=[],g=null,aim={x:400,y:200},t=0,shake=0,fire=false,demoT=0,seedX=0;

/* Flugkörper als Liste aus [Pfad, Farbe] */
const A=l=>l.map(([d,c])=>[P2(d),c]);
const SHIP={
  scout:{r:36,hp:1,pts:25,n:'Späher',p:A([['M-34 8-44 25h16zM34 8 44 25H28z','#ffc58f'],['M-46 2-21-16h42L46 2 17 18h-34z','#4a626a'],['M-46 2h92L17 18h-34z','#1b2a30'],['M-21-16h42l6 5h-54z','#cfe6e6'],['M-18-7h36v8h-36z','#ff6a2d'],['M-12-5.500h14v3h-14z','#ffe6d6'],['M-1-28h2v13h-2z','#8fb3b5']])},
  fighter:{r:42,hp:3,pts:60,n:'Jäger',p:A([['M-26 14-30 32-20 18zM26 14 30 32 20 18z','#ffc58f'],['M-74 12-28-8-12-17h24L28-8 74 12 42 13 22 22h-44L-42 13z','#54616f'],['M-74 12-24 6h48l50 6-32 1-20 9h-44l-20-9z','#1c2632'],['M-28-8-12-17h24L28-8 12-13h-24z','#d5e0e8'],['M-9-10H9l4 9h-26z','#ff6a2d'],['M-58 7-40 1-38 6zM58 7 40 1 38 6z','#ff6a2d']])},
  bomber:{r:62,hp:10,pts:140,n:'Lastkahn',p:A([['M-52 20-58 40-40 22zM52 20 58 40 40 22z','#ffc58f'],['M-84-16-62-36H62l22 20V8L64 24H-64L-84 8z','#5b6a60'],['M-84-2H84V8L64 24H-64L-84 8z','#232d2b'],['M-62-36H62l5 5H-67z','#d7e4d8'],['M-50-22h26v8h-26zM-13-22h26v8h-26zM24-22h26v8H24z','#93a89a'],['M-24 24h48l-8 11h-32z','#ff6a2d'],['M-84-16-72-27V17L-84 8z','#3d4a43']])},
  boss:{r:200,hp:1,pts:1000,n:'Träger',p:A([['M-150 24-160 58-136 28zM150 24 160 58 136 28zM-60 44-66 78-46 46zM60 44 66 78 46 46z','#ffc58f'],['M-220 2-176-36-64-48-42-70H74l28 24 96 16 24 32-46 26-82 8-30 22H-72l-28-20-86-10z','#4d5f68'],['M-220 2H222l-46 24-82 8-30 22H-72l-28-20-86-10z','#1a272e'],['M-42-70H74l7 6H-47zM-176-36-64-48l-3 5-104 11zM102-46l96 16-5 4-96-15z','#d3e5e8'],['M-20-56h60v10h-60z','#ffb27a'],['M-160-18h44v7h-44zM120-20h48v7h-48z','#86a3aa']])}
};
const CORE=[[-128,12],[4,22],[132,10]];

function resize(){
  k=Math.min(ST.h/520,ST.w/440);W=ST.w/k;H=ST.h/k;const sc=k*ST.dpr,z=Math.max(1,(W+40)/800),ox=W/2-400*z;
  if(!stars.length)for(let i=0;i<90;i++)stars.push([Math.random(),Math.random()*.6,rnd(.5,1.8)]);
  const px=W*.74,py=H*.27,pr=clamp(W*.13,62,104);
  L=[layer(W,H,sc,c=>{
    let s=c.createLinearGradient(0,0,0,H);s.addColorStop(0,'#04151b');s.addColorStop(.45,'#0d444e');s.addColorStop(.74,'#37898d');s.addColorStop(1,'#f3ad80');c.fillStyle=s;c.fillRect(0,0,W,H);
    c.fillStyle='#dff5f1';stars.forEach(a=>{c.globalAlpha=.35+a[2]/3;c.fillRect(a[0]*W,a[1]*H,a[2],a[2])});c.globalAlpha=1;
    c.save();c.translate(px,py);c.strokeStyle='#f7dcc0';c.lineWidth=6;c.globalAlpha=.5;c.beginPath();c.ellipse(0,0,pr*1.75,pr*.34,-.3,Math.PI,TAU);c.stroke();c.globalAlpha=1;
    s=c.createLinearGradient(-pr,-pr,pr,pr);s.addColorStop(0,'#ffd2ab');s.addColorStop(1,'#c9633c');c.fillStyle=s;c.beginPath();c.arc(0,0,pr,0,TAU);c.fill();c.save();c.clip();
    c.rotate(-.3);c.fillStyle='#a94c2c';c.globalAlpha=.42;[[-.42,.16],[.02,.26],[.52,.12]].forEach(([y,h])=>c.fillRect(-pr,y*pr,pr*2,h*pr));c.rotate(.3);c.globalAlpha=.5;c.fillStyle='#5a2213';c.beginPath();c.arc(0,0,pr*1.02,0,TAU);c.arc(-pr*.34,-pr*.24,pr*1.02,0,TAU,true);c.fill('evenodd');c.restore();
    c.strokeStyle='#fdebd9';c.beginPath();c.ellipse(0,0,pr*1.75,pr*.34,-.3,0,Math.PI);c.stroke();c.restore()}),
  layer(W+40,H,sc,c=>{c.translate(ox+20,H-480);c.scale(z,1);
    const f=(d,x)=>{c.fillStyle=x;c.fill(P2(d))};
    f('M0 330l70-62 48 34 86-92 78 84 52-38 84 78 70-58 66 44 88-96 74 80 84-60v260H0z','#5fa3a5');f('M204 210l78 84-40-8-22 18-16-30zM642 224l74 80-36-8-20 18-18-34zM70 268l48 34-30 4zM488 276l66 44-38 2z','#44878c');f('M204 210l-30 32 18-4 12 14 14-12 14 2zM642 224l-30 33 18-5 12 14 14-12 14 2z','#f4fbf8');
    f('M0 392l110-64 92 46 110-54 88 48 98-52 112 60 86-44 104 52v120H0z','#2b6c73');f('M312 320l88 48-50 2-30-18zM498 316l112 60-60-4-40-24zM110 328l92 46h-52l-30-22z','#1d525a')}),
  layer(W+40,H,sc,c=>{c.translate(ox+20,H-480);c.scale(z,1);const f=(d,x)=>{c.fillStyle=x;c.fill(P2(d))};
    f('M0 424q200-40 400-14t400-8v98H0z','#d8eeea');f('M0 456q220-30 420-10t380-12v66H0z','#a6cfcd');
    c.setTransform(sc,0,0,sc,0,0);const b=H-480,m=W/2+20;c.translate(0,b);
    const bunker=(x,s)=>{c.save();c.translate(x,430);c.scale(s,1);f('M-64 34-50 0H42L60 34z','#4b626a');f('M-64 34-58 20H53L60 34z','#22333a');f('M-50 0H42l4 8H-53z','#f4fbf8');f('M-30 12H24v7h-54z','#ff9a5c');c.restore()};
    bunker(m-Math.min(190,W*.33),1);bunker(m+Math.min(205,W*.34),-1);
    const ax=m-Math.min(300,W*.46);f(`M${ax-3} 340h6v90h-6zM${ax-16} 352h32v4h-32zM${ax-11} 368h22v4h-22z`,'#22333a');
    const gx=m+Math.min(310,W*.46);f(`M${gx-34} 436l8-34h52l8 34z`,'#4b626a');f(`M${gx-34} 436l4-14h60l4 14z`,'#22333a');c.fillStyle='#8ff0ea';c.beginPath();c.arc(gx,402,20,Math.PI,TAU);c.fill();c.fillStyle='#e9fffd';c.beginPath();c.arc(gx-6,397,6,0,TAU);c.fill()})];
  aim.x=clamp(aim.x,10,W-10);aim.y=clamp(aim.y,10,H-110)}

const add=(type,o={})=>{const s=SHIP[type],n=g?g.wave:1,hp=type==='scout'?1+Math.floor(n/5):type==='fighter'?3+Math.floor(n*.5):s.hp+Math.round(n*1.5),e={type,hp,hm:hp,r:s.r,x:0,y:0,vx:0,z:1,a:0,f:rnd(1.2,3.2),p:rnd(0,9),hit:0,...o};en.push(e);return e};
function spawn(type){
  const side=Math.random()<.5?-1:1,v=g?LV[g.lv].v:1,up=g?1+g.wave*.035:1;
  if(type==='scout')return add(type,{x:side<0?-60:W+60,y:rnd(60,H*.44),vx:-side*rnd(80,135)*v*up});
  if(type==='fighter')return add(type,{x:rnd(W*.25,W*.75),y:H*.46,z:.22,vx:rnd(-30,30),ph:0,tx:rnd(W*.18,W*.82),ty:rnd(80,H*.36)});
  if(type==='bomber')return add(type,{x:side<0?-100:W+100,y:rnd(64,H*.24),vx:-side*rnd(34,46)*v});
  return add('boss',{x:W/2,y:-110,z:Math.min(1,W/520),cores:CORE.map(()=>13+Math.round(g.wave*1.6))})}
function wave(){
  g.wave++;q=[];const n=g.wave;
  if(n%5===0){q.push([.6,'boss']);for(let i=0;i<3;i++)q.push([4+i*4,'scout'])}
  else{const a=5+Math.floor(n*1.8+Math.max(0,n-7)*1.1);for(let i=0;i<a;i++){const r=Math.random();q.push([i*Math.max(.34,1.3-n*.09)+rnd(0,.4),n>1&&r<Math.min(.45,.16+n*.025)?'fighter':n>2&&r>Math.max(.78,.93-n*.014)?'bomber':'scout'])}if(n===3)q.push([3,'bomber']);if(n===2)q.push([2,'fighter'])}
  q.sort((a,b)=>a[0]-b[0]);g.t=0;g.all=q.length;msg(n%5?`Welle ${n}`:`Welle ${n}: Träger im Anflug`);Snd.tone(330,660,.25,'sawtooth',.03);Snd.tone(440,880,.3,'sawtooth',.03,.16)}
const press=()=>1+g.wave*.06+Math.max(0,g.wave-6)*.13;
const msg=(m,ms=1900)=>{put('bfMsg',m);clearTimeout(msg.t);msg.t=setTimeout(()=>put('bfMsg',''),ms)};
const muzzle=()=>{const a=Math.atan2(aim.x-W/2,H-46-aim.y);return{a,x:W/2+Math.sin(a)*84,y:H-46-Math.cos(a)*84}};
function shoot(){
  const m=muzzle(),two=g&&g.twin,n=two?2:1;
  for(let i=0;i<n;i++){const o=two?(i*2-1)*7:0;my.push({x:m.x+Math.cos(m.a)*o,y:m.y+Math.sin(m.a)*o,vx:Math.sin(m.a)*1500,vy:-Math.cos(m.a)*1500,a:m.a,l:1.1})}
  if(g){g.shots+=n;g.heat+=.062*g.heatK;g.cd=1/g.rate;Snd.tone(920,180,.09,'sawtooth',.022);if(g.heat>=1&&!g.hot){g.heat=1;g.hot=2.5;g.tried=false;msg(ST.touch?'Überhitzt! Tipp im hellen Feld auf „Hitze“':'Überhitzt! Drück R im hellen Feld',2400);Snd.noise(.5,.08,2600)}}
  fx.push({k:'flash',x:m.x,y:m.y,l:.06,m:.06})}
function boom(x,y,s,n=12){fx.push({k:'ring',x,y,l:.45,m:.45,s:70*s});fx.push({k:'fire',x,y,l:.32,m:.32,s:46*s});for(let i=0;i<n;i++){const a=rnd(0,TAU),v=rnd(60,260)*s;fx.push({k:'bit',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,l:rnd(.4,1),m:1,s:rnd(2,6)*s,c:pick(['#ffb27a','#ff6a2d','#4a626a','#cfe6e6']),a:rnd(0,6)})}}
function kill(e){
  boom(e.x,e.y,e.type==='boss'?3:e.type==='bomber'?1.6:e.z,e.type==='boss'?60:14);en=en.filter(x=>x!==e);Snd.noise(e.type==='boss'?1.2:.35,.11,e.type==='boss'?500:900);
  if(!g)return;g.kills++;if(e.type==='boss')g.traeger++;g.combo=Math.min(5,g.combo+.25);g.comboT=3;const p=Math.round(SHIP[e.type].pts*Math.floor(g.combo)*LV[g.lv].m);g.score+=p;tx.push({x:e.x,y:e.y,s:'+'+p,l:1});
  if(g.burst)en.slice().forEach(o=>dist(o,e)<110&&o.type!=='boss'&&hurt(o,1))}
function hurt(e,d,x,y){
  e.hit=.09;
  if(e.type==='boss'){let b=-1,m=52;CORE.forEach((c,i)=>{const r=Math.hypot(e.x+c[0]*e.z-x,e.y+c[1]*e.z-y);if(e.cores[i]>0&&r<m*e.z){m=r;b=i}});if(b<0){fx.push({k:'spark',x,y,l:.15,m:.15});return}e.cores[b]-=d;fx.push({k:'fire',x,y,l:.15,m:.15,s:18});if(e.cores[b]<=0){boom(e.x+CORE[b][0]*e.z,e.y+CORE[b][1]*e.z,1.3,20);Snd.noise(.6,.12,700);msg('Reaktor zerstört')}if(e.cores.every(c=>c<=0))kill(e);return}
  e.hp-=d;if(e.hp<=0)kill(e);else fx.push({k:'fire',x:x??e.x,y:y??e.y,l:.12,m:.12,s:16})}
function enemyFire(e,ox=0,oy=0){const v=215*LV[g.lv].v*Math.min(2,1+g.wave*.035)*g.slow,X=W/2+rnd(-130,130),Y=H-60,x=e.x+ox,y=e.y+oy,d=Math.hypot(X-x,Y-y);foe.push({x,y,vx:(X-x)/d*v,vy:(Y-y)/d*v,r:8,d:7,Y});Snd.tone(300,120,.14,'triangle',.03)}
function baseHit(b){
  g.hp-=b.d*LV[g.lv].d;g.combo=1;shake=.3;fx.push({k:'shield',x:b.x,l:.5,m:.5});boom(b.x,b.y,b.bomb?1.1:.55,6);Snd.tone(160,50,.3,'square',.07);
  if(g.hp<=0){g.hp=0;end()}}
function emp(){if(!g||g.emp>0)return;g.emp=g.empMax;foe.length=0;en.slice().forEach(e=>e.type==='boss'?e.cores=e.cores.map(c=>c>0?Math.max(1,c-4):c):hurt(e,3));fx.push({k:'emp',x:W/2,y:H-60,l:.8,m:.8});shake=.2;Snd.tone(90,900,.5,'sawtooth',.05);msg('EMP ausgelöst')}
function cool(){if(!g||!g.hot||g.tried)return;g.tried=true;const p=1-g.hot/2.5;if(p>.42&&p<.64){g.hot=0;g.heat=0;g.boost=4;msg('Perfekt gekühlt: 4 Sekunden Dauerfeuer');Snd.ok()}else{g.hot+=.6;Snd.tone(200,90,.2,'square',.05);msg('Daneben')}}

const MOD=[
  ['twin','Doppelrohr','Zwei Schüsse auf einmal',()=>g.twin=1,()=>!g.twin,'M7 20V5M17 20V5M4 5h6M14 5h6'],
  ['cool','Kühlrippen','Das Rohr erhitzt sich 30 % langsamer',()=>g.heatK*=.7,()=>g.heatK>.4,'M12 3v18M4 7l16 10M20 7L4 17'],
  ['fast','Schnellfeuer','25 % mehr Schüsse pro Sekunde',()=>g.rate*=1.22,()=>g.rate<11,'M4 6l7 6-7 6M12 6l7 6-7 6'],
  ['fix','Reparatur','Schild sofort um 45 aufladen',()=>g.hp=Math.min(100,g.hp+45),()=>g.hp<85,'M12 4v16M4 12h16'],
  ['jam','Störsender','Feindliche Schüsse fliegen 25 % langsamer',()=>g.slow*=.75,()=>g.slow>.5,'M3 12h4l2-7 4 14 3-10 2 3h3'],
  ['burst','Splitter','Abschüsse beschädigen Gegner daneben',()=>g.burst=1,()=>!g.burst,'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M19 19l-4-4M19 5l-4 4M5 19l4-4'],
  ['emp','EMP-Spule','Der EMP lädt 35 % schneller',()=>g.empMax*=.65,()=>g.empMax>6,'M13 2L5 14h6l-1 8 9-13h-6z'],
  ['regen','Generator','Der Schild lädt sich langsam von selbst',()=>g.regen+=.9,()=>g.regen<1.8,'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z'],
  ['dmg','Fokuslinse','Jeder Schuss macht 1 Schaden mehr',()=>g.dmg++,()=>g.dmg<3,'M12 7a5 5 0 1 0 .01 0M12 1v4M12 19v4M1 12h4M19 12h4']];
let offer=[];
function shop(){
  offer=MOD.filter(m=>m[4]()).sort(()=>Math.random()-.5).slice(0,3);if(!offer.length){g.score+=300;wave();return}setMode('pick');
  menu(`<div class="box wide"><h2>Welle ${g.wave} überstanden</h2><p>Wähl eine Verbesserung für die nächste Welle.</p><div class="cards">${offer.map((m,i)=>`<button class="card" data-act="mod" data-i="${i}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${m[5]}"/></svg><b>${m[1]}</b><span>${m[2]}</span></button>`).join('')}</div></div>`);
  $('menu').querySelector('.card').focus({preventScroll:true})}
function take(i){const m=offer[i];if(!m)return;m[3]();Snd.ok();setMode('play');$('cv').focus({preventScroll:true});wave()}
function end(){
  const r=S.rec.bf=S.rec.bf||{score:0,wave:0,kills:0,shots:0,hits:0,runs:0},neu=g.score>r.score;r.score=Math.max(r.score,g.score);r.wave=Math.max(r.wave,g.wave);r.kills+=g.kills;r.shots+=g.shots;r.hits+=g.hits;r.runs++;save();report();
  if(window.Konto)Konto.lauf('bf',{zeit:Math.round(g.zeit),lv:g.lv,welle:g.wave,punkte:g.score,abschuesse:g.kills,schuesse:g.shots,treffer:g.hits,traeger:g.traeger});
  boom(W/2,H-60,2.4,50);Snd.noise(1.4,.14,420);fire=false;
  over(`<div class="box"><h2>Stellung verloren</h2><p>${neu?'Neuer Rekord!':`Dein Rekord: ${num(r.score)} Punkte`}</p><dl class="res"><div><dt>Punkte</dt><dd>${num(g.score)}</dd></div><div><dt>Welle</dt><dd>${g.wave}</dd></div><div><dt>Abschüsse</dt><dd>${g.kills}</dd></div><div><dt>Trefferquote</dt><dd>${g.shots?Math.round(g.hits/g.shots*100):0} %</dd></div></dl><div class="stack row"><button class="btn" data-act="start">Nochmal</button><button class="btn alt" data-act="menu">Zum Menü</button></div></div>`);g=null}
function report(){const r=S.rec.bf;put('bfr-s',r?num(r.score):'0');put('bfr-w',r?r.wave:'0');put('bfr-k',r?num(r.kills):'0');put('bfr-h',r&&r.shots?Math.round(r.hits/r.shots*100)+' %':'0 %')}

function step(dt){
  t+=dt;shake=Math.max(0,shake-dt);
  for(const e of en){
    e.hit-=dt;e.p+=dt;
    if(e.type==='scout'){e.x+=e.vx*dt;e.y+=Math.sin(e.p*2.2)*26*dt;if(e.x<-70&&e.vx<0||e.x>W+70&&e.vx>0)e.vx*=-1;e.a=e.vx/900}
    else if(e.type==='fighter'){
      if(e.ph===0){e.z=Math.min(1.05,e.z+dt*.34*(g?LV[g.lv].v:1));const u=(e.z-.22)/.83;e.x+=(lerp(W/2,e.tx,u)-e.x)*dt*2.4;e.y+=(lerp(H*.46,e.ty,u)-e.y)*dt*2.4;e.a=Math.sin(e.p*2)*.16;if(e.z>=1.05){e.ph=1;e.s=3;e.f=.35;e.vx=e.x<W/2?1:-1}}
      else{e.f-=dt;if(e.s>0&&e.f<=0){e.s--;e.f=.26;g&&enemyFire(e,rnd(-20,20),12)}if(e.s<=0){e.x+=e.vx*330*dt;e.y-=70*dt;e.a=e.vx*.34;if(e.x<-110||e.x>W+110){e.ph=0;e.z=.22;e.x=W/2;e.y=H*.46;e.tx=rnd(W*.18,W*.82);e.ty=rnd(80,H*.36)}}}}
    else if(e.type==='bomber'){e.x+=e.vx*dt;if(e.x<-120&&e.vx<0||e.x>W+120&&e.vx>0)e.vx*=-1;e.f-=dt;if(g&&e.f<=0&&e.x>30&&e.x<W-30){e.f=2.1/LV[g.lv].v/Math.sqrt(press());foe.push({x:e.x,y:e.y+34,vx:(W/2-e.x)*.18,vy:40,r:13,d:15,Y:H-60,bomb:1})}}
    else{e.y+=(112+Math.sin(e.p*.7)*12-e.y)*dt*.9;e.x=W/2+Math.sin(e.p*.35)*Math.max(0,W/2-230*e.z);e.f-=dt;if(g&&e.y>40&&e.f<=0){e.f=1.5/LV[g.lv].v/Math.sqrt(press());e.cores.forEach((c,i)=>c>0&&enemyFire(e,CORE[i][0]*e.z,CORE[i][1]*e.z));if(Math.random()<.3)spawn(Math.random()<.3?'fighter':'scout')}}
    if(g&&e.type==='scout'){e.f-=dt;if(e.f<=0&&e.x>20&&e.x<W-20){e.f=rnd(2.2,4.4)/(LV[g.lv].v*press());enemyFire(e)}}}
  for(const b of my){
    b.l-=dt;for(let i=0;i<2&&b.l>0;i++){b.x+=b.vx*dt/2;b.y+=b.vy*dt/2;
      const f=foe.find(f=>Math.hypot(f.x-b.x,f.y-b.y)<f.r+(ST.touch?22:15));if(f){foe.splice(foe.indexOf(f),1);b.l=0;boom(f.x,f.y,.4,5);if(g){g.hits++;g.score+=5;tx.push({x:f.x,y:f.y,s:'Abgefangen',l:.8})}break}
      const e=en.find(e=>Math.abs(e.x-b.x)<(e.r+(ST.touch?14:4))*e.z&&Math.abs(e.y-b.y)<(e.type==='boss'?58:e.r*.62+(ST.touch?16:8))*e.z);if(e){b.l=0;g&&g.hits++;hurt(e,g?g.dmg:1,b.x,b.y)}}}
  my=my.filter(b=>b.l>0&&b.y>-40);
  for(const b of foe){if(b.bomb)b.vy+=70*dt*(g?g.slow:1);b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.y>=b.Y){b.dead=1;g&&baseHit(b);if(!g)break}}
  foe=foe.filter(b=>!b.dead);
  for(const f of fx){f.l-=dt;if(f.k==='bit'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=260*dt;f.a+=dt*5}}fx=fx.filter(f=>f.l>0);
  for(const x of tx){x.l-=dt;x.y-=34*dt}tx=tx.filter(x=>x.l>0)}

function update(dt){
  const d=dir();if(d.x||d.y){aim.x=clamp(aim.x+d.x*560*dt,10,W-10);aim.y=clamp(aim.y+d.y*560*dt,10,H-110)}
  g.cd-=dt;g.emp=Math.max(0,g.emp-dt);g.boost=Math.max(0,g.boost-dt);g.hp=Math.min(100,g.hp+g.regen*dt);if((g.comboT-=dt)<0)g.combo=1;
  if(g.hot){g.hot-=dt;if(g.hot<=0){g.hot=0;g.heat=0}}
  else if((fire||ST.keys.has('Space'))){if(g.cd<=0){shoot();if(g.boost)g.heat=0}}else g.heat=Math.max(0,g.heat-dt*.5);
  g.t+=dt;g.zeit+=dt;while(q.length&&q[0][0]<=g.t)spawn(q.shift()[1]);
  step(dt);if(!g)return;
  if(!q.length&&!en.length&&!foe.length&&(g.rest=(g.rest||0)+dt)>1){g.rest=0;g.score+=50*g.wave;shop()}
  put('bfW','Welle '+g.wave);put('bfN',(q.length+en.length)+(q.length+en.length===1?' Gegner':' Gegner'));put('bfS',num(g.score));put('bfC','×'+Math.floor(g.combo));
  const cells=$('bfH').children,n=Math.ceil(g.hp/100*cells.length);if(g._n!==n){g._n=n;[...cells].forEach((c,i)=>c.className=i<n?'on':'');$('bfH').dataset.low=n<4}
  const h=$('bfHeat');h.classList.toggle('hot',!!g.hot);h.style.setProperty('--h',g.hot?1-g.hot/2.5:g.heat);h.classList.toggle('boost',g.boost>0);
  const e=$('bfE');e.style.setProperty('--c',1-g.emp/g.empMax);e.classList.toggle('ready',!g.emp)}

function ship(c,e){
  const s=SHIP[e.type];c.save();c.translate(e.x,e.y);c.scale(e.z,e.z);c.rotate(e.a||0);c.globalAlpha=e.type==='fighter'?clamp(e.z*1.6,.35,1):1;
  s.p.forEach(([p,col],i)=>{if(!i){c.globalAlpha=.55+Math.sin(t*40+e.p)*.35;c.fillStyle=col;c.fill(p);c.globalAlpha=1;return}c.fillStyle=e.hit>0?'#fff':col;c.fill(p)});
  if(e.type==='boss')CORE.forEach(([x,y],i)=>{const on=e.cores[i]>0;c.fillStyle='#0c161b';c.beginPath();c.arc(x,y,24,0,TAU);c.fill();c.fillStyle=on?'#ff6a2d':'#2b3a41';c.beginPath();c.arc(x,y,on?16+Math.sin(t*6+i)*2:14,0,TAU);c.fill();if(on){c.fillStyle='#ffe3d0';c.beginPath();c.arc(x,y,7,0,TAU);c.fill()}});
  if(e.hp<e.hm&&e.type!=='boss'){c.fillStyle='#0008';c.fillRect(-30,-e.r*.8-12,60,5);c.fillStyle='#ff6a2d';c.fillRect(-30,-e.r*.8-12,60*e.hp/e.hm,5)}
  c.restore()}
function draw(c){
  const px=(aim.x/W-.5);c.save();if(shake>0&&!calm)c.translate(rnd(-1,1)*shake*26,rnd(-1,1)*shake*26);c.scale(k,k);
  const img=(i,x,y=0)=>c.drawImage(L[i],x,y,L[i].width/(k*ST.dpr),L[i].height/(k*ST.dpr));
  img(0,0);
  /* Ferne Schlacht */
  c.fillStyle='#10333c';[[.12,.2,1],[.3,.11,.7],[.5,.17,.55]].forEach(([x,y,s],i)=>{const X=W*x+Math.sin(t*.06+i)*10,Y=H*y;c.fill(P2(`M${X-34*s} ${Y}l${18*s}-${7*s}h${30*s}l${22*s} ${6*s}-${14*s} ${7*s}h-${44*s}z`));if(!calm&&Math.sin(t*(2.1+i)+i*3)>.82){c.strokeStyle=i%2?'#ff8a52':'#8ff0ea';c.lineWidth=1.4;c.beginPath();c.moveTo(X+20*s,Y);c.lineTo(X+W*.12*(i%2?-1:1),Y+18-30*(i%2));c.stroke()}});
  img(1,-20-px*14);
  en.slice().sort((a,b)=>a.z-b.z).forEach(e=>ship(c,e));
  img(2,-20-px*26);
  /* Eigene Schüsse, feindliche Schüsse */
  c.lineCap='round';my.forEach(b=>{const x=b.x-Math.sin(b.a)*38,y=b.y+Math.cos(b.a)*38;c.strokeStyle='#4fd8e8';c.lineWidth=7;c.globalAlpha=.55;c.beginPath();c.moveTo(x,y);c.lineTo(b.x,b.y);c.stroke();c.globalAlpha=1;c.strokeStyle='#f2ffff';c.lineWidth=2.6;c.stroke()});
  foe.forEach(b=>{if(b.bomb){c.save();c.translate(b.x,b.y);c.rotate(t*3);c.fillStyle='#22333a';c.fill(P2('M-11-7 0-13 11-7V7L0 13-11 7z'));c.fillStyle='#ff6a2d';c.beginPath();c.arc(0,0,5+Math.sin(t*14)*1.500,0,TAU);c.fill();c.restore()}else{const v=Math.hypot(b.vx,b.vy),x=b.x-b.vx/v*20,y=b.y-b.vy/v*20;c.strokeStyle='#ff5a1f';c.lineWidth=8;c.globalAlpha=.5;c.beginPath();c.moveTo(x,y);c.lineTo(b.x,b.y);c.stroke();c.globalAlpha=1;c.strokeStyle='#ffd9c2';c.lineWidth=3;c.stroke()}});
  /* Schild */
  const hp=g?g.hp/100:1,rx=Math.min(W*.6,440);c.strokeStyle='#8ff0ea';c.lineWidth=2;c.globalAlpha=.12+.3*hp;c.beginPath();c.ellipse(W/2,H+30,rx,190,0,Math.PI,TAU);c.stroke();c.fillStyle='#8ff0ea';c.globalAlpha=.05*hp;c.fill();c.globalAlpha=1;
  /* Geschütz */
  const m=muzzle(),hot=g?(g.hot?1:g.heat):0;c.save();c.translate(W/2,H-46);c.rotate(m.a);c.fillStyle='#5a727a';c.fillRect(-15,-84,11,78);c.fillRect(4,-84,11,78);c.fillStyle='#26383f';c.fillRect(-7,-84,3,78);c.fillRect(12,-84,3,78);c.fillStyle='#93aab0';c.fillRect(-19,-58,38,9);c.fillStyle=`rgb(${lerp(110,255,hot)},${lerp(140,96,hot)},${lerp(148,40,hot)})`;c.fillRect(-17,-92,15,15);c.fillRect(2,-92,15,15);c.restore();
  c.fillStyle='#5a727a';c.fill(P2(`M${W/2-58} ${H}l8-40 22-26h56l22 26 8 40z`));c.fillStyle='#22333a';c.fill(P2(`M${W/2+58} ${H}l-8-40-22-26h-22l10 66z`));c.fillStyle='#d5e6e8';c.fill(P2(`M${W/2-28} ${H-66}h56l4 5h-64z`));c.fillStyle='#ff6a2d';c.fillRect(W/2-16,H-40,20,7);
  fx.forEach(f=>{const u=f.l/f.m;c.globalAlpha=clamp(u*1.4,0,1);
    if(f.k==='ring'){c.strokeStyle='#ffd9c2';c.lineWidth=4*u;c.beginPath();c.arc(f.x,f.y,f.s*(1-u)+6,0,TAU);c.stroke()}
    else if(f.k==='fire'){c.fillStyle='#ff8a3d';c.beginPath();c.arc(f.x,f.y,f.s*(1.2-u*.6),0,TAU);c.fill();c.fillStyle='#fff3e2';c.beginPath();c.arc(f.x,f.y,f.s*.55*u,0,TAU);c.fill()}
    else if(f.k==='bit'){c.save();c.translate(f.x,f.y);c.rotate(f.a);c.fillStyle=f.c;c.fillRect(-f.s,-f.s/2,f.s*2,f.s);c.restore()}
    else if(f.k==='flash'){c.fillStyle='#d9ffff';c.beginPath();c.arc(f.x,f.y,13,0,TAU);c.fill()}
    else if(f.k==='spark'){c.fillStyle='#fff';c.fillRect(f.x-3,f.y-3,6,6)}
    else if(f.k==='shield'){c.strokeStyle='#c9fffb';c.lineWidth=5;c.beginPath();c.ellipse(W/2,H+30,rx,190,0,Math.PI,TAU);c.stroke()}
    else if(f.k==='emp'){c.strokeStyle='#8ff0ea';c.lineWidth=22*u;c.beginPath();c.arc(f.x,f.y,(1-u)*W*.9,0,TAU);c.stroke()}});
  c.globalAlpha=1;c.font='600 17px '+F;c.textAlign='center';tx.forEach(x=>{c.globalAlpha=clamp(x.l*1.6,0,1);c.fillStyle='#04151b';c.fillText(x.s,x.x+1.500,x.y+1.500);c.fillStyle='#ffe3d0';c.fillText(x.s,x.x,x.y)});c.globalAlpha=1;
  if(ST.mode==='play'&&g){
    const r=24+g.heat*12;c.save();c.translate(aim.x,aim.y);c.strokeStyle=g.hot?'#ff6a2d':'#eafffd';c.lineWidth=2;for(let i=0;i<4;i++){c.beginPath();c.arc(0,0,r,i*TAU/4+.35,(i+1)*TAU/4-.35);c.stroke()}c.fillStyle='#eafffd';c.fillRect(-1.500,-1.500,3,3);c.restore();
    const e=en.filter(e=>e.z>.4&&Math.abs(e.x-aim.x)<e.r*e.z+26&&Math.abs(e.y-aim.y)<e.r*e.z+26)[0];if(e&&e.type!=='boss'){const a=e.r*e.z+10,b=a*.72;c.strokeStyle='#ff8a52';c.lineWidth=2;c.beginPath();for(const[sx,sy]of[[-1,-1],[1,-1],[1,1],[-1,1]]){c.moveTo(e.x+sx*a,e.y+sy*(b-12));c.lineTo(e.x+sx*a,e.y+sy*b);c.lineTo(e.x+sx*(a-12),e.y+sy*b)}c.stroke()}}
  c.restore()}

const toW=(x,y)=>{aim.x=clamp(x/k,10,W-10);aim.y=clamp(y/k-(ST.touch?46:0),10,H-110)};
return{
  resize,draw,update,report,
  idleInit(){en=[];my=[];foe=[];fx=[];tx=[];g=null;fire=false;for(let i=0;i<3;i++)spawn('scout').x=rnd(0,W);spawn('fighter')},
  idle(dt){if(en.length<4&&Math.random()<dt*.8)spawn(Math.random()<.3?'fighter':'scout');demoT+=dt;const e=en.filter(e=>e.z>.5&&e.x>30&&e.x<W-30)[0];if(e){aim.x=lerp(aim.x,e.x+e.vx*.1,dt*3);aim.y=lerp(aim.y,e.y,dt*3);if(demoT>.5&&dist(aim,e)<30){demoT=0;shoot()}}step(dt)},
  menu:()=>`<div class="box title"><h2>Stellung halten</h2><p>Drohnenwellen greifen die Basis an. Schieß sie ab, fang ihre Schüsse ab und lass das Rohr nicht überhitzen. Nach jeder Welle wählst du eine Verbesserung, jede fünfte bringt einen Träger.</p>${seg('Schwierigkeit',LV.map(l=>l.n),S.lvl.bf)}<button class="btn big" data-act="start">Einsatz starten</button>${ST.touch?'<p class="keys"><span>Finger ziehen: zielen und feuern</span></p>':hint([['Maus','zielen'],['Halten','feuern'],['R','kühlen'],['E','EMP']])}</div>`,
  hud:()=>`<div class="tl"><b id="bfW">Welle 1</b><span id="bfN"></span></div><div class="tr"><b id="bfS">0</b><span id="bfC">×1</span></div><div id="bfMsg" class="msg" aria-live="polite"></div><div class="bl"><span>Schild</span><div id="bfH" class="cells">${'<i class="on"></i>'.repeat(12)}</div></div><div class="br"><button id="bfHeat" class="heat" data-hud="cool"><span>Hitze${ST.touch?'':' <kbd>R</kbd>'}</span><div><i></i><u></u></div></button><button id="bfE" class="emp" data-hud="emp">EMP${ST.touch?'':' <kbd>E</kbd>'}</button></div>`,
  start(){if(window.Konto)Konto.start('bf');en=[];my=[];foe=[];fx=[];tx=[];g={lv:S.lvl.bf,wave:0,score:0,hp:100,heat:0,hot:0,heatK:1,rate:7.5,cd:0,combo:1,comboT:0,emp:0,empMax:16,slow:1,regen:0,dmg:1,kills:0,shots:0,hits:0,traeger:0,zeit:0,boost:0,t:0};wave()},
  act(a,el){if(a==='mod')take(+el.dataset.i);if(a==='start')play()},
  pickKey(c){const i=['Digit1','Digit2','Digit3'].indexOf(c);if(i<0)return false;take(i);return true},
  hudAct(a){if(a==='emp')emp();if(a==='cool')cool()},
  down(x,y,e){if(e.button===2){cool();return}toW(x,y);fire=true},move(x,y,e){if(ST.mode==='play')toW(x,y)},up(){fire=false},
  key(c){if(c==='KeyE')emp();if(c==='KeyR')cool()},
}})();
