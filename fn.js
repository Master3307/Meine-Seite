'use strict';
/* Fortnite-Welt: „Letzte Insel“. Kleines Battle Royale von oben: abspringen, looten, bauen, Sturm überleben. */
GAMES.fn=(()=>{
const F='"Luckiest Guy",Impact,sans-serif';
const LV=[{n:'Locker',err:.2,dmg:.5,re:.75,see:330},{n:'Normal',err:.12,dmg:.75,re:.45,see:390},{n:'Knallhart',err:.065,dmg:1,re:.25,see:450}];
const RAR=['#9fb0c3','#4fd02f','#22a7ff','#b655ff','#ffb01f'],RN=['Grau','Grün','Blau','Lila','Gold'],RM=[1,1.1,1.2,1.3,1.42];
const WP={
  pistole:{n:'Pistole',d:16,rate:3.3,rng:400,spr:.05,mag:12,rel:1.1,v:950,len:15},
  sturm:{n:'Sturmgewehr',d:14,rate:6.5,rng:480,spr:.07,mag:25,rel:1.7,v:1050,len:24},
  schrot:{n:'Schrotflinte',d:10,p:7,rate:1.15,rng:240,spr:.19,mag:5,rel:1.9,v:850,len:21},
  fern:{n:'Jagdgewehr',d:80,rate:.75,rng:840,spr:.004,mag:3,rel:2.1,v:1700,len:30}};
const NAMES=['Turbotoast','Pixelkatze','Kaffeefahrt','Waldmeister','Sofakissen','Käptn Keks','Laserkohl','Zitronengras','Brotdose','Nudelholz','Mondkalb'];
const COL=[['#ffe500','#c99a00','#5b2fd6'],['#ff5a5f','#b92f3f','#2b1c3a'],['#12c2b0','#0a8378','#7b3a1d'],['#ff8a1f','#c25d08','#1c1740'],['#b655ff','#7a2bc0','#f2d27a'],['#ff6fb5','#c03d83','#3b2413'],['#7bd63f','#4b9420','#1b1b26'],['#e8eef7','#9fb0c3','#b3472a'],['#3d7bff','#2149b5','#e9b45c'],['#ff4d3d','#a9251b','#f7e3c0'],['#28d7ff','#128ab0','#5a2a12'],['#c98f4f','#8a5a28','#151a2b']];
const STORM=[[15,11,600],[11,10,350],[9,9,180],[7,8,74],[5,9,0]],SDMG=[0,3,5,8,12,18],R0=1260;
let w=800,h=500,sc=1,fitS=.3,spr={},g=null,stick=null,aimT=null,mouse={x:0,y:0,on:false},fire=false,t=0,mini=null;

/* ---------- Insel ---------- */
function island(){
  const p=[rnd(0,9),rnd(0,9),rnd(0,9)],cr=a=>960+80*Math.sin(a*2+p[0])+52*Math.sin(a*3+p[1])+34*Math.sin(a*5+p[2]);
  const ring=(n,f,j=0)=>{const r=[];for(let i=0;i<n;i++){const a=i/n*TAU;r.push([Math.cos(a)*(cr(a)*f+rnd(-j,j)),Math.sin(a)*(cr(a)*f+rnd(-j,j))])}return r};
  const path=r=>{const q=new Path2D();r.forEach(([x,y],i)=>i?q.lineTo(x,y):q.moveTo(x,y));q.closePath();return q};
  const I={cr,shallow:path(ring(30,1.1)),foam:path(ring(30,1.035)),sand:path(ring(30,1)),grass:path(ring(26,.9,16)),tri:[],ob:[],chests:[],roads:[],pads:[],items:[],dec:[]};
  for(let i=0;i<54;i++){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*cr(a)*.78,x=Math.cos(a)*r,y=Math.sin(a)*r,s=rnd(70,190),b=rnd(0,TAU);I.tri.push([path([0,1,2].map(k=>[x+Math.cos(b+k*2.1)*s,y+Math.sin(b+k*2.1)*s])),i%2])}
  const free=(x,y,r)=>I.ob.every(o=>Math.hypot(o.x-x,o.y-y)>r+(o.t==='house'?Math.max(o.w,o.h)*.72:o.r+8));
  const base=rnd(0,TAU),vil=[[0,0]];for(let i=0;i<4;i++){const a=base+i*TAU/4+rnd(-.3,.3),r=rnd(500,640);vil.push([Math.cos(a)*r,Math.sin(a)*r])}
  vil.forEach(([x,y],i)=>{if(i)I.roads.push([[0,0],[x*.5+rnd(-70,70),y*.5+rnd(-70,70)],[x,y]]);I.pads.push(path([0,1,2,3,4,5,6].map(k=>{const a=k/7*TAU,r=rnd(150,200);return[x+Math.cos(a)*r,y+Math.sin(a)*r]})));
    const b=rnd(0,TAU);for(let k=0;k<3;k++){const a=b+k*TAU/3,r=118,W=irnd(84,120),H=irnd(74,96);I.ob.push({t:'house',x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,w:W,h:H,r:60,c:(i+k)%4})}
    I.chests.push({x:x+rnd(-18,18),y:y+rnd(-18,18),p:0})});
  for(let i=0,n=0;i<900&&n<118;i++){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*cr(a)*.86,x=Math.cos(a)*r,y=Math.sin(a)*r;if(free(x,y,46)&&vil.every(v=>Math.hypot(v[0]-x,v[1]-y)>175)){I.ob.push({t:'tree',x,y,r:13,R:rnd(34,50),hp:3,s:0,k:irnd(0,2),a:rnd(0,TAU)});n++}}
  for(let i=0,n=0;i<400&&n<26;i++){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*cr(a)*.92,x=Math.cos(a)*r,y=Math.sin(a)*r;if(free(x,y,40)){I.ob.push({t:'rock',x,y,r:rnd(20,32),k:irnd(0,1),a:rnd(0,TAU)});n++}}
  for(let i=0,n=0;i<400&&n<13;i++){const a=rnd(0,TAU),r=Math.sqrt(rnd(.05,1))*cr(a)*.84,x=Math.cos(a)*r,y=Math.sin(a)*r;if(free(x,y,34)&&I.chests.every(c=>Math.hypot(c.x-x,c.y-y)>230)){I.chests.push({x,y,p:0});n++}}
  for(let i=0;i<120;i++){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*cr(a)*.86;I.dec.push([Math.cos(a)*r,Math.sin(a)*r,irnd(0,2)])}
  return I}
const inside=(x,y,f=.985)=>Math.hypot(x,y)<g.I.cr(Math.atan2(y,x))*f;

/* ---------- Grafik-Bausteine ---------- */
const poly=(c,p,col)=>{c.fillStyle=col;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
function resize(){
  w=ST.w;h=ST.h;sc=Math.min(h/510,w/380);sc=clamp(sc,.86,1.6);fitS=Math.min(w,h)/2350;
  const q=sc*ST.dpr,T=[['#2fb552','#23964a','#1b7a41','#4fd36a'],['#3aa53b','#2b8734','#1f6c2e','#62c94f'],['#1f9e7a','#17806a','#106556','#45c9a0']];
  spr.tree=T.map(p=>layer(112,112,q,c=>{c.translate(56,56);for(let ring=0;ring<2;ring++){const n=9,R=ring?30:52,r=ring?17:34;for(let i=0;i<n;i++){const a=i/n*TAU+ring*.3,b=(i+.5)/n*TAU+ring*.3,d=(i+1)/n*TAU+ring*.3,l=Math.cos(a-3.9);poly(c,[[0,0],[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*R,Math.sin(b)*R]],l>.3?p[ring?3:0]:l>-.4?p[ring?0:1]:p[ring?1:2]);poly(c,[[0,0],[Math.cos(b)*R,Math.sin(b)*R],[Math.cos(d)*r,Math.sin(d)*r]],l>.3?p[ring?0:1]:l>-.4?p[ring?0:1]:p[ring?1:2])}}}));
  spr.rock=[0,1].map(k=>layer(80,80,q,c=>{c.translate(40,40);const n=7,P=[...Array(n)].map((_,i)=>{const a=i/n*TAU,r=30+((i*37+k*13)%7);return[Math.cos(a)*r,Math.sin(a)*r]}),m=[-6,-8];P.forEach((p,i)=>{const o=P[(i+1)%n],l=Math.cos(i/n*TAU-3.9);poly(c,[m,p,o],l>.4?'#c9cfe8':l>-.2?'#9aa3c6':'#6b739b')})}));
  const R=[['#ff6a6e','#e8404d','#b92a3c'],['#25d0c0','#12a69c','#0b7a76'],['#ffa53d','#f07f14','#bf5c06'],['#7d8dff','#5a67e8','#3c45b5']];
  spr.roof=R;mini=null}
function house(c,o){
  const[x,y,W,H]=[o.x,o.y,o.w/2,o.h/2],p=spr.roof[o.c];c.fillStyle='#12204433';c.fillRect(x-W+10,y-H+12,W*2,H*2);
  const a=[x-W,y-H],b=[x+W,y-H],d=[x+W,y+H],e=[x-W,y+H],m=[x-W+H,y],n=[x+W-H,y];
  poly(c,[a,b,n,m],p[0]);poly(c,[a,m,e],p[1]);poly(c,[e,m,n,d],p[1]);poly(c,[b,d,n],p[2]);
  c.strokeStyle='#ffffff55';c.lineWidth=2;c.beginPath();c.moveTo(...m);c.lineTo(...n);c.stroke();c.fillStyle='#fff4dc';c.fillRect(x+W*.3,y-H*.62,13,13);c.fillStyle='#6b3a2a';c.fillRect(x+W*.3+3,y-H*.62+3,7,7)}
function gun(c,k,r,x=0){const L=WP[k].len;c.fillStyle='#1b2340';c.fillRect(x,-2.5,L,5);c.fillStyle=RAR[r];c.fillRect(x+2,-3.5,L*.45,7);if(k==='fern'){c.fillStyle='#1b2340';c.fillRect(x+7,-6.5,9,3)}if(k==='schrot'){c.fillStyle='#7a4a24';c.fillRect(x-3,-3.5,7,7)}}
function man(c,e,s=1){
  const[p,d,hair]=e.c,f=Math.sin(e.walk*11)*(e.mv?5:0);c.save();c.translate(e.x,e.y);c.scale(s,s);c.fillStyle='#0b163055';c.beginPath();c.ellipse(4,6,18,15,0,0,TAU);c.fill();c.rotate(e.a);
  c.fillStyle='#1b2340';c.fillRect(-5+f,-12,11,7);c.fillRect(-5-f,5,11,7);
  poly(c,[[-19,-9],[-9,-11],[-9,11],[-19,9]],d);poly(c,[[-11,-13],[4,-15],[10,-7],[10,7],[4,15],[-11,13]],e.hit>0?'#fff':p);poly(c,[[-11,13],[4,15],[10,7],[10,0],[-11,0]],e.hit>0?'#fff':d);
  const W=e.w[e.i];c.fillStyle='#e9b288';if(W){c.save();c.translate(10,3);gun(c,W.k,W.r);c.restore();c.beginPath();c.arc(13,6,4.6,0,TAU);c.arc(18,1,4.2,0,TAU);c.fill()}else{c.save();c.rotate(e.chop>0?Math.sin(e.chop*26)*.9:0);c.fillStyle='#8a5a28';c.fillRect(9,3,18,3.5);c.fillStyle='#b9c6da';poly(c,[[24,-5],[29,4],[24,14],[21,5]],'#b9c6da');c.restore();c.beginPath();c.arc(12,7,4.6,0,TAU);c.arc(10,-9,4.6,0,TAU);c.fill()}
  c.fillStyle='#e9b288';c.beginPath();c.arc(0,0,9.5,0,TAU);c.fill();poly(c,[[-10,-5],[-4,-10],[4,-9],[5,-3],[1,0],[5,3],[4,9],[-4,10],[-10,5]],hair);
  if(e.boss)poly(c,[[-7,-9],[3,-12],[-1,-5],[7,-4],[1,0],[7,4],[-1,5],[3,12],[-7,9]],'#ffd21f');
  c.restore()}
function chest(c,o){c.save();c.translate(o.x,o.y);if(!o.open){const p=.5+Math.sin(t*4+o.x)*.5;c.globalAlpha=.25+p*.25;poly(c,[0,1,2,3,4,5,6,7].map(i=>{const a=i/8*TAU+t*.4,r=i%2?20:40;return[Math.cos(a)*r,Math.sin(a)*r]}),'#fff27a');c.globalAlpha=1}
  poly(c,[[-17,-11],[17,-11],[17,12],[-17,12]],o.open?'#8f5c17':'#ffb01f');if(!o.open){poly(c,[[-17,-11],[17,-11],[13,-2],[-13,-2]],'#ffe27a');poly(c,[[-17,12],[17,12],[17,4],[-17,4]],'#c97b0c');c.fillStyle='#5b2fd6';c.fillRect(-4,-5,8,10)}else poly(c,[[-12,-6],[12,-6],[12,7],[-12,7]],'#3b2409');
  if(o.p>0&&!o.open){c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.arc(0,0,28,-Math.PI/2,-Math.PI/2+o.p*TAU);c.stroke()}c.restore()}
function item(c,o){c.save();c.translate(o.x,o.y+Math.sin(t*4+o.x)*2);const col=o.k==='w'?RAR[o.w.r]:o.k==='sh'?'#28b8ff':o.k==='hp'?'#5fe04a':'#e0a45c';c.globalAlpha=.35;poly(c,[[0,-24],[24,0],[0,24],[-24,0]],col);c.globalAlpha=1;
  if(o.k==='w'){c.rotate(-.5);gun(c,o.w.k,o.w.r,-WP[o.w.k].len/2)}else if(o.k==='sh'){poly(c,[[-7,-4],[7,-4],[8,12],[-8,12]],'#28b8ff');poly(c,[[-4,-11],[4,-11],[4,-4],[-4,-4]],'#e8f6ff');poly(c,[[0,-4],[7,-4],[8,12],[0,12]],'#1583c9')}else if(o.k==='hp'){c.fillStyle='#fff';c.fillRect(-11,-9,22,18);c.fillStyle='#ff4d57';c.fillRect(-3,-6,6,12);c.fillRect(-6,-3,12,6)}else{c.fillStyle='#b77a3c';c.fillRect(-12,-8,24,7);c.fillStyle='#8a5a28';c.fillRect(-12,1,24,7)}c.restore()}
function glider(c,x,y,s,a=0){c.save();c.translate(x,y);c.scale(s,s);c.rotate(a);
  c.strokeStyle='#14245e';c.lineWidth=1.4;c.beginPath();for(const q of[-46,-18,18,46]){c.moveTo(q,-14);c.lineTo(0,22)}c.stroke();
  const P=[[-54,-10],[-40,-34],[-16,-50],[16,-50],[40,-34],[54,-10],[32,-18],[11,-22],[-11,-22],[-32,-18]];poly(c,[P[0],P[1],P[9]],'#ffe500');poly(c,[P[1],P[2],P[8],P[9]],'#fff');poly(c,[P[2],P[3],P[7],P[8]],'#ff4d8d');poly(c,[P[3],P[4],P[6],P[7]],'#e3ebff');poly(c,[P[4],P[5],P[6]],'#e0b800');poly(c,[P[1],P[2],P[3],P[4],[16,-44],[-16,-44]],'#ffffff66');
  poly(c,[[-13,20],[-5,16],[-5,40],[-14,36]],'#5b2fd6');poly(c,[[-8,16],[8,16],[10,30],[6,42],[-6,42],[-9,30]],'#ff8a1f');poly(c,[[0,16],[8,16],[10,30],[6,42],[0,42]],'#d9650a');poly(c,[[-7,42],[-1,42],[-3,58],[-9,56]],'#14245e');poly(c,[[1,42],[7,42],[10,55],[4,58]],'#14245e');
  c.strokeStyle='#ff8a1f';c.lineWidth=5;c.beginPath();c.moveTo(-7,20);c.lineTo(-11,4);c.moveTo(7,20);c.lineTo(11,4);c.stroke();c.fillStyle='#e0a077';c.beginPath();c.arc(0,8,8,0,TAU);c.fill();poly(c,[[-9,8],[-7,-2],[0,-4],[8,-1],[9,6],[3,3],[-3,4]],'#14245e');c.restore()}

/* ---------- Spielregeln ---------- */
const solid=o=>o.t!=='item',hitBox=(o,x,y,r)=>{if(o.t==='house')return Math.abs(x-o.x)<o.w/2+r&&Math.abs(y-o.y)<o.h/2+r;if(o.t==='wall'){const dx=x-o.x,dy=y-o.y,c=Math.cos(o.a),s=Math.sin(o.a);return Math.abs(dx*c+dy*s)<8+r&&Math.abs(-dx*s+dy*c)<44+r}return Math.hypot(x-o.x,y-o.y)<o.r+r};
function shove(e){
  let bump=null;for(const o of g.I.ob){if(Math.abs(o.x-e.x)>110||Math.abs(o.y-e.y)>110||!hitBox(o,e.x,e.y,15))continue;bump=o;
    if(o.t==='house'){const dx=e.x-o.x,dy=e.y-o.y,px=o.w/2+15-Math.abs(dx),py=o.h/2+15-Math.abs(dy);if(px<py)e.x+=px*Math.sign(dx||1);else e.y+=py*Math.sign(dy||1)}
    else if(o.t==='wall'){const dx=e.x-o.x,dy=e.y-o.y,c=Math.cos(o.a),s=Math.sin(o.a),u=dx*c+dy*s,v=-dx*s+dy*c,pu=23-Math.abs(u),pv=59-Math.abs(v);if(pu<pv){e.x+=c*pu*Math.sign(u||1);e.y+=s*pu*Math.sign(u||1)}else{e.x-=s*pv*Math.sign(v||1);e.y+=c*pv*Math.sign(v||1)}}
    else{const d=Math.hypot(e.x-o.x,e.y-o.y)||1,p=o.r+15-d;e.x+=(e.x-o.x)/d*p;e.y+=(e.y-o.y)/d*p}}
  if(!inside(e.x,e.y)){const a=Math.atan2(e.y,e.x),r=g.I.cr(a)*.984;e.x=Math.cos(a)*r;e.y=Math.sin(a)*r}return bump}
function clear(a,b){const d=dist(a,b),n=Math.ceil(d/22);for(let i=1;i<n;i++){const x=lerp(a.x,b.x,i/n),y=lerp(a.y,b.y,i/n);for(const o of g.near)if(o.t!=='tree'&&Math.abs(o.x-x)<70&&Math.abs(o.y-y)<70&&hitBox(o,x,y,1))return false}return true}
const give=(k,r)=>({k,r,m:WP[k].mag}),loot=()=>{const r=Math.random(),q=r<.34?0:r<.62?1:r<.82?2:r<.95?3:4;return give(pick(['pistole','sturm','sturm','schrot','schrot','fern']),q)};
const drop=(x,y,o)=>{const a=rnd(0,TAU);g.I.items.push({x:x+Math.cos(a)*34,y:y+Math.sin(a)*34,z:.25,...o})};
const near=(e,r=900)=>g.p&&dist(e,g.p)<r;
function shoot(e){
  const W=e.w[e.i];if(!W||e.cd>0||e.rel>0)return;const K=WP[W.k];if(W.m<=0){e.rel=K.rel;return}
  W.m--;e.cd=1/K.rate;if(e===g.p)g.grace=0;const x=e.x+Math.cos(e.a)*30,y=e.y+Math.sin(e.a)*30;
  for(let i=0;i<(K.p||1);i++){const a=e.a+rnd(-1,1)*K.spr*(e===g.p&&!e.mv?.6:1);g.bul.push({x,y,vx:Math.cos(a)*K.v,vy:Math.sin(a)*K.v,l:K.rng,d:K.d*RM[W.r]*(e===g.p?1:g.lv.dmg),o:e,c:RAR[W.r],f:K.p?1:0})}
  g.fx.push({k:'muz',x,y,a:e.a,l:.06,m:.06});if(near(e,620)){const v=e===g.p?.045:.018;W.k==='schrot'?Snd.noise(.22,v*2,1500):W.k==='fern'?(Snd.tone(700,90,.25,'sawtooth',v),Snd.noise(.2,v*1.6,2400)):Snd.tone(W.k==='pistole'?520:430,140,.08,'square',v*.8)}
  if(W.m<=0)e.rel=K.rel}
function wall(e){
  if(e.wood<10||e.bcd>0)return false;const x=e.x+Math.cos(e.a)*50,y=e.y+Math.sin(e.a)*50;if(!inside(x,y,.97)||g.I.ob.some(o=>o.t==='house'&&hitBox(o,x,y,10)))return false;
  e.wood-=10;e.bcd=.22;g.I.ob.push({t:'wall',x,y,a:e.a,r:44,hp:120,s:.2});if(near(e,600)){Snd.tone(180,320,.07,'square',.05);Snd.noise(.08,.05,900,.04)}return true}
function hurt(e,d,by,x,y){
  if(e.dead||g.mode!=='run')return;if(by&&by.b&&e.b)d*=.5;e.hit=.1;const s=Math.min(e.sh,d);e.sh-=s;e.hp-=d-s;e.last=by;
  if(by===g.p||e===g.p)g.txt.push({x:(x??e.x)+rnd(-8,8),y:(y??e.y)-22,s:Math.round(d),c:s>0?'#5fe0ff':'#fff',l:.8});
  if(e===g.p){g.red=.35;Snd.tone(150,60,.18,'square',.06);if(by)g.from=Math.atan2(by.y-e.y,by.x-e.x)}else if(by){e.b.tg=by;if(Math.random()<.4&&e.b.wc<=0){const a=e.a;e.a=Math.atan2(by.y-e.y,by.x-e.x);if(wall(e))e.b.wc=3;e.a=a}}
  if(e.hp<=0)out(e,by)}
function out(e,by){
  e.dead=true;e.place=g.all.filter(x=>!x.dead).length+1;for(let i=0;i<26;i++){const a=rnd(0,TAU),v=rnd(50,240);g.fx.push({k:'conf',x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(.5,1.1),m:1.1,c:pick(['#ffe500','#28d7ff','#ff4d8d','#fff',e.c[0]]),a:rnd(0,6)})}
  const W=e.w.filter(Boolean).sort((a,b)=>b.r-a.r)[0];if(W&&e!==g.p)drop(e.x,e.y,{k:'w',w:give(W.k,W.r)});drop(e.x,e.y,{k:pick(['sh','hp','wd'])});if(e.boss)drop(e.x,e.y,{k:'sh'});
  const who=x=>x===g.p?'Du':x?x.n:'Sturm';feed(`<b${by===g.p?' class="me"':''}>${who(by)}</b><i>▸</i><span${e.boss?' class="boss"':''}>${who(e)}</span>`);
  if(by&&by!==e)by.k=(by.k||0)+1;if(by===g.p){Snd.ok();if(e.boss)say('RxttenKoenig ausgeschaltet!')}if(near(e,600))Snd.noise(.3,.06,1800);
  const left=g.all.filter(x=>!x.dead);if(e===g.p)finish(e.place);else if(left.length===1&&left[0]===g.p)finish(1)}
const feed=s=>{const f=$('fnFeed');if(!f)return;const d=document.createElement('div');d.innerHTML=s;f.prepend(d);while(f.children.length>4)f.lastChild.remove();setTimeout(()=>d.remove(),5200)};
const say=(m,ms=2200)=>{put('fnMsg',m);clearTimeout(say.t);say.t=setTimeout(()=>put('fnMsg',''),ms)};
function finish(place){
  g.mode='end';g.end=1.5;g.place=place;const r=S.rec.fn=S.rec.fn&&S.rec.fn.best?S.rec.fn:{best:99,wins:0,kills:0,runs:0,boss:0};
  r.neu=place<r.best;r.best=Math.min(r.best,place);r.runs++;r.kills+=g.p.k||0;if(place===1)r.wins++;if(g.boss.dead&&g.boss.last===g.p)r.boss++;save();
  if(place===1){for(let i=0;i<5;i++)[523,659,784,1047].forEach((f,j)=>i||Snd.tone(f,f,.22,'square',.05,j*.12));for(let i=0;i<120;i++)g.fx.push({k:'conf',x:g.p.x+rnd(-260,260),y:g.p.y-rnd(150,420),vx:rnd(-30,30),vy:rnd(90,230),l:rnd(1.2,2.6),m:2.6,c:pick(['#ffe500','#28d7ff','#ff4d8d','#fff']),a:rnd(0,6)})}else Snd.tone(300,80,.6,'triangle',.06)}
function result(){
  const p=g.place,r=S.rec.fn,bk=g.boss.dead&&g.boss.last===g.p;over(`<div class="box"><h2>${p===1?'Letzter auf der Insel!':`Platz ${p} von ${g.all.length}`}</h2><p>${p===1?'Alle anderen sind raus, sogar RxttenKoenig.':bk?'Du hast RxttenKoenig ausgeschaltet. Respekt!':g.p.last?`Ausgeschaltet von ${g.p.last.n}.`:'Der Sturm war schneller.'}</p><dl class="res"><div><dt>Ausgeschaltet</dt><dd>${g.p.k||0}</dd></div><div><dt>Überlebt</dt><dd>${Math.floor(g.time/60)}:${String(Math.floor(g.time%60)).padStart(2,'0')}</dd></div><div><dt>Bester Platz</dt><dd>${r.best}</dd></div><div><dt>Siege</dt><dd>${r.wins}</dd></div></dl><div class="stack row"><button class="btn" data-act="start">Nochmal</button><button class="btn alt" data-act="menu">Zur Lobby</button></div></div>`)}

function person(n,c,o={}){return{n,c,x:0,y:0,a:rnd(0,TAU),hp:100,sh:0,w:[null,null,null],i:0,cd:0,rel:0,wood:20,bcd:0,walk:rnd(0,9),hit:0,k:0,chop:0,...o}}
function start(){
  const I=island(),lv=LV[S.lvl.fn];g={I,lv,mode:'fly',bul:[],fx:[],txt:[],time:0,near:I.ob,red:0};
  g.p=person('Du',COL[0]);g.all=[g.p];
  NAMES.forEach((n,i)=>{const c=I.chests[i%I.chests.length],e=person(n,COL[i+1],{x:c.x+rnd(-90,90),y:c.y+rnd(-90,90),b:{tk:rnd(0,.4),go:null,tg:null,re:1,wc:0,side:1,st:0}});e.sh=Math.random()<.4?50:0;e.rdy=rnd(5,13);g.all.push(e)});
  const B=I.chests[2];g.boss=g.all[11];Object.assign(g.boss,{n:'RxttenKoenig',boss:true,x:B.x+20,y:B.y+40,sh:100,c:['#2a1d63','#150c3d','#ffd21f'],rdy:9});
  const a=rnd(0,TAU),off=rnd(-260,260);g.fly={t:0,a,ox:-Math.sin(a)*off,oy:Math.cos(a)*off};
  g.st={x:0,y:0,r:R0,i:0,wait:STORM[0][0]+9,ph:0};nextZone();g.cam={x:0,y:0,s:fitS};mini=null;stick=aimT=null;fire=false;mouse.on=false;
  say(ST.touch?'Tipp auf „Abspringen“':'Leertaste: abspringen',4000);$('fnGo').hidden=false;bar()}
function nextZone(){const s=g.st,r=STORM[s.ph][2],a=rnd(0,TAU),q=Math.random()*Math.max(0,Math.min(s.r,900)-r)*.8;s.nx=s.x+Math.cos(a)*q;s.ny=s.y+Math.sin(a)*q;const m=Math.hypot(s.nx,s.ny);if(m>640){s.nx*=640/m;s.ny*=640/m}s.nr=r}
function storm(dt){
  const s=g.st;if(s.ph>=STORM.length)return;if(s.wait>0){s.wait-=dt;if(s.wait<=0){s.sh=STORM[s.ph][1];s.ox=s.x;s.oy=s.y;s.or=s.r;say('Der Sturm zieht sich zusammen');Snd.tone(220,110,.5,'sawtooth',.035)}}
  else{s.sh-=dt;const u=clamp(1-s.sh/STORM[s.ph][1],0,1);s.x=lerp(s.ox,s.nx,u);s.y=lerp(s.oy,s.ny,u);s.r=lerp(s.or,s.nr,u);if(s.sh<=0){s.ph++;if(s.ph<STORM.length){s.wait=STORM[s.ph][0];nextZone()}}}
  g.tick=(g.tick||0)-dt;if(g.tick<=0){g.tick=.5;for(const e of g.all)if(!e.dead&&!e.air&&Math.hypot(e.x-s.x,e.y-s.y)>s.r){const d=SDMG[Math.min(5,s.ph+1)]/2;e.hp-=d;if(e===g.p){g.red=.2;g.txt.push({x:e.x,y:e.y-24,s:Math.ceil(d),c:'#d6a2ff',l:.7})}if(e.hp<=0){e.last=null;out(e,null);if(g.mode!=='run')return}}}}
function walk(e,x,y,v,dt){const m=Math.hypot(x,y);e.mv=m>.1;if(!e.mv)return null;e.walk+=dt;const px=e.x,py=e.y;e.x+=x/Math.max(1,m)*v*dt;e.y+=y/Math.max(1,m)*v*dt;const b=shove(e);e.slow=Math.hypot(e.x-px,e.y-py)<v*dt*.35;return b}
const turn=(a,b,m)=>a+clamp(((b-a)%TAU+TAU*1.5)%TAU-Math.PI,-m,m);
function bot(e,dt){
  const b=e.b,s=g.st,W=e.w[e.i],K=W&&WP[W.k];b.tk-=dt;b.wc-=dt;b.st-=dt;e.rdy-=dt;
  if(!W&&e.rdy<=0){e.w[0]=e.boss?give('sturm',4):loot()}
  if(b.tk<=0){b.tk=rnd(.16,.3);
    let best=null,bd=e.boss?470:g.lv.see;const onMe=g.all.filter(o=>o.b&&!o.dead&&o!==e&&o.b.tg===g.p).length;
    for(const o of g.all){if(o===e||o.dead||o.air)continue;if(o===g.p&&(g.grace>0||onMe>=2&&!e.boss))continue;const d=dist(e,o);if(d<bd&&clear(e,o)){best=o;bd=d}}
    if(best&&best!==b.tg)b.re=g.lv.re*rnd(.7,1.4);b.tg=best;
    const out=Math.hypot(e.x-s.nx,e.y-s.ny)>Math.max(20,s.nr*.82)&&(s.wait<7||s.sh>0),storm=Math.hypot(e.x-s.x,e.y-s.y)>s.r-30;
    if(storm||out&&(!best||Math.random()<.5)){if(!b.go||b.goT!=='zone'){const a=rnd(0,TAU);b.go={x:s.nx+Math.cos(a)*s.nr*.55,y:s.ny+Math.sin(a)*s.nr*.55};b.goT='zone'}}
    else if(best&&K){const want=K.p?110:W.k==='fern'?360:210,a=Math.atan2(e.y-best.y,e.x-best.x)+b.side*.7;if(Math.random()<.08)b.side*=-1;b.go={x:best.x+Math.cos(a)*want,y:best.y+Math.sin(a)*want};b.goT='fight'}
    else if(!b.go||b.goT==='fight'||Math.hypot(b.go.x-e.x,b.go.y-e.y)<40){const a=rnd(0,TAU),r=Math.sqrt(Math.random())*Math.min(s.nr||60,700)*.8;b.go={x:s.nx+Math.cos(a)*r,y:s.ny+Math.sin(a)*r};b.goT='roam'}}
  let dx=b.go?b.go.x-e.x:0,dy=b.go?b.go.y-e.y:0;const m=Math.hypot(dx,dy);if(m>14){dx/=m;dy/=m;if(b.st>0){const c=Math.cos(b.sa),q=Math.sin(b.sa);[dx,dy]=[dx*c-dy*q,dx*q+dy*c]}walk(e,dx,dy,e.boss?172:b.goT==='roam'?118:158,dt);if(e.slow&&b.st<=0){b.st=.55;b.sa=(Math.random()<.5?-1:1)*1.35}}else e.mv=false;
  if(b.tg&&!b.tg.dead){const tg=b.tg,lead=K?dist(e,tg)/K.v*.6:0;b.err=(b.err||0)*.96+rnd(-1,1)*g.lv.err*(e.boss?.14:.26);e.a=turn(e.a,Math.atan2(tg.y-e.y+(tg.vy||0)*lead,tg.x-e.x+(tg.vx||0)*lead)+b.err,dt*(e.boss?9:6));if((b.re-=dt)<=0&&K&&dist(e,tg)<K.rng*.95){shoot(e);if(Math.random()<dt*1.1)b.re=rnd(.25,.7)}}
  else if(e.mv)e.a=turn(e.a,Math.atan2(dy,dx),dt*5)}
const auto=()=>{const W=g.p.w[g.p.i];let b=null,bd=W?Math.min(WP[W.k].rng,Math.max(w,h)/sc*.62):0;for(const e of g.all)if(e!==g.p&&!e.dead){const d=dist(e,g.p);if(d<bd&&clear(g.p,e)){b=e;bd=d}}return b};
function pickup(p){
  const I=g.I;g.offer=null;
  for(const o of I.items){if(o.z>0||dist(o,p)>34)continue;
    if(o.k==='w'){const f=p.w.indexOf(null),same=p.w.findIndex(x=>x&&x.k===o.w.k&&x.r<o.w.r);if(f>=0){p.w[f]=o.w;if(!p.w[p.i])p.i=f;o.gone=1}else if(same>=0){p.w[same]=o.w;o.gone=1}else g.offer=o;if(o.gone){say(`${WP[o.w.k].n}, ${RN[o.w.r]}`,1200);Snd.tone(440,880,.1,'square',.045);bar()}}
    else if(o.k==='sh'&&p.sh<100){p.sh=Math.min(100,p.sh+50);o.gone=1;Snd.tone(600,1200,.16,'sine',.06)}else if(o.k==='hp'&&p.hp<100){p.hp=Math.min(100,p.hp+45);o.gone=1;Snd.tone(500,900,.16,'sine',.06)}else if(o.k==='wd'&&p.wood<200){p.wood=Math.min(200,p.wood+30);o.gone=1;Snd.tone(220,330,.08,'square',.05)}}
  I.items=I.items.filter(o=>!o.gone);const b=$('fnSwap');if(b){const v=g.offer?`${WP[g.offer.w.k].n} (${RN[g.offer.w.r]}) nehmen`+(ST.touch?'':' [E]'):'';b.hidden=!v;if(v)put('fnSwap',v)}}
function swap(){if(!g||!g.offer)return;const p=g.p,o=g.offer,old=p.w[p.i];p.w[p.i]=o.w;o.w=old;p.rel=0;Snd.tone(330,660,.1,'square',.05);bar()}
function jump(){if(!g||g.mode!=='fly')return;const p=g.p,r=Math.hypot(g.plane.x,g.plane.y);if(r>1080){say('Noch über dem Meer');return}g.mode='fall';p.x=g.plane.x;p.y=g.plane.y;p.air=3.4;$('fnGo').hidden=true;say('Steuer deinen Landeplatz an',2000);Snd.noise(.5,.05,900)}
function update(dt){
  t+=dt;const p=g.p,I=g.I;g.red-=dt;
  let m=dir();if(stick){const x=stick.x-stick.ox,y=stick.y-stick.oy,q=Math.hypot(x,y);m=q>8?{x:x/Math.max(q,46),y:y/Math.max(q,46)}:{x:0,y:0}}
  if(g.mode==='fly'){const f=g.fly;f.t+=dt;const d=-1420+f.t*340;g.plane={x:Math.cos(f.a)*d+f.ox,y:Math.sin(f.a)*d+f.oy,a:f.a};g.cam.x=0;g.cam.y=0;g.cam.s=fitS;if(d>700)jump()}
  else if(g.mode==='fall'){p.air-=dt;p.x+=m.x*310*dt;p.y+=m.y*310*dt;if(!inside(p.x,p.y)){const a=Math.atan2(p.y,p.x),r=I.cr(a)*.975;p.x=lerp(p.x,Math.cos(a)*r,dt*4);p.y=lerp(p.y,Math.sin(a)*r,dt*4)}if(m.x||m.y)p.a=turn(p.a,Math.atan2(m.y,m.x),dt*5);const u=clamp(1-p.air/3.4,0,1);g.cam.s=lerp(fitS,sc,u*u);g.cam.x=lerp(0,p.x,Math.min(1,u*2.2));g.cam.y=lerp(0,p.y,Math.min(1,u*2.2));
    if(p.air<=0){p.air=0;for(let i=0;i<30&&(!inside(p.x,p.y)||I.ob.some(o=>hitBox(o,p.x,p.y,14)));i++)shove(p);g.mode='run';g.grace=9;g.fx.push({k:'ring',x:p.x,y:p.y,l:.4,m:.4,s:60});Snd.tone(140,60,.15,'square',.07);say('Such eine Truhe. Bäume geben Holz.',3200)}}
  else if(g.mode==='run'){
    const ox=p.x,oy=p.y,b=walk(p,m.x,m.y,182,dt);p.vx=(p.x-ox)/dt;p.vy=(p.y-oy)/dt;
    g.grace-=dt;p.cd-=dt;p.bcd-=dt;p.hit-=dt;p.chop=Math.max(0,p.chop-dt);
    if(b&&(b.t==='tree'||b.t==='rock')&&(g.ch=(g.ch||0)-dt)<=0){g.ch=.4;p.chop=.3;b.s=.18;if(b.t==='tree'){p.wood=Math.min(200,p.wood+8);g.txt.push({x:b.x,y:b.y-20,s:'+8 Holz',c:'#ffd9a0',l:.7});if(--b.hp<=0){I.ob.splice(I.ob.indexOf(b),1);for(let i=0;i<10;i++)g.fx.push({k:'conf',x:b.x,y:b.y,vx:rnd(-140,140),vy:rnd(-140,140),l:.7,m:.7,c:pick(['#2fb552','#8a5a28']),a:rnd(0,6)})}}Snd.tone(190,90,.07,'square',.05)}
    const a=(ST.touch||!mouse.on)&&!(aimT&&aimT.man!=null)?auto():null;
    if(aimT&&aimT.man!=null)p.a=aimT.man;else if(a)p.a=turn(p.a,Math.atan2(a.y-p.y,a.x-p.x),dt*14);else if(mouse.on&&!ST.touch)p.a=Math.atan2((mouse.y-h/2)/g.cam.s+g.cam.y-p.y,(mouse.x-w/2)/g.cam.s+g.cam.x-p.x);else if(p.mv)p.a=turn(p.a,Math.atan2(m.y,m.x),dt*10);
    if(p.rel>0){p.rel-=dt;if(p.rel<=0&&p.w[p.i])p.w[p.i].m=WP[p.w[p.i].k].mag}
    if((fire||aimT||ST.keys.has('Space'))&&p.w[p.i])shoot(p);
    const c=I.chests.find(c=>!c.open&&dist(c,p)<46);I.chests.forEach(o=>{if(o!==c&&!o.open)o.p=Math.max(0,o.p-dt)});
    if(c&&(c.p+=dt/.55)>=1){c.open=1;drop(c.x,c.y,{k:'w',w:loot()});drop(c.x,c.y,{k:'sh'});drop(c.x,c.y,{k:Math.random()<.5?'hp':'wd'});Snd.tone(523,1046,.2,'triangle',.07);Snd.tone(784,1568,.25,'triangle',.06,.1)}
    pickup(p);g.cam.s=sc;const lx=mouse.on&&!ST.touch?(mouse.x-w/2)*.16/sc:Math.cos(p.a)*26,ly=mouse.on&&!ST.touch?(mouse.y-h/2)*.16/sc:Math.sin(p.a)*26;g.cam.x=lerp(g.cam.x,p.x+lx,Math.min(1,dt*9));g.cam.y=lerp(g.cam.y,p.y+ly,Math.min(1,dt*9))}
  else{g.end-=dt;if(g.end<=0){result();return}}
  if(g.mode!=='fly')g.time+=g.mode==='end'?0:dt;
  g.near=I.ob.filter(o=>o.t!=='tree');
  if(g.mode==='run'||g.mode==='fall'){for(const e of g.all)if(e.b&&!e.dead){e.cd-=dt;e.bcd-=dt;e.hit-=dt;if(e.rel>0){e.rel-=dt;if(e.rel<=0&&e.w[e.i])e.w[e.i].m=WP[e.w[e.i].k].mag}bot(e,dt);if(g.mode==='end')break}if(g.mode!=='end')storm(dt)}
  for(const o of I.items)o.z-=dt;for(const o of I.ob)if(o.s>0)o.s-=dt;
  for(const b of g.bul){const n=b.f?2:3,q=Math.hypot(b.vx,b.vy)*dt/n;for(let i=0;i<n&&!b.dead;i++){b.x+=b.vx*dt/n;b.y+=b.vy*dt/n;b.l-=q;if(b.l<=0){b.dead=1;break}
      for(const e of g.all)if(e!==b.o&&!e.dead&&!e.air&&Math.hypot(e.x-b.x,e.y-b.y)<19){b.dead=1;hurt(e,b.d,b.o,b.x,b.y);break}
      if(!b.dead)for(const o of I.ob)if(Math.abs(o.x-b.x)<66&&Math.abs(o.y-b.y)<66&&hitBox(o,b.x,b.y,1)){b.dead=1;o.s=.1;g.fx.push({k:'muz',x:b.x,y:b.y,a:0,l:.08,m:.08});if(o.t==='wall'&&(o.hp-=b.d)<=0){o.dead=1;for(let j=0;j<9;j++)g.fx.push({k:'conf',x:o.x,y:o.y,vx:rnd(-150,150),vy:rnd(-150,150),l:.6,m:.6,c:pick(['#c98f4f','#8a5a28','#ffd9a0']),a:rnd(0,6)})}break}}}
  g.bul=g.bul.filter(b=>!b.dead);if(I.ob.some(o=>o.dead))I.ob=I.ob.filter(o=>!o.dead);
  for(const f of g.fx){f.l-=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=.97;f.a+=dt*6}}g.fx=g.fx.filter(f=>f.l>0);for(const x of g.txt){x.l-=dt;x.y-=38*dt}g.txt=g.txt.filter(x=>x.l>0);
  hud()}
function bar(){const b=$('fnBar');if(!b||!g)return;b.innerHTML=g.p.w.map((W,i)=>`<button data-hud="slot" data-i="${i}" class="${i===g.p.i?'on':''}" style="--r:${W?RAR[W.r]:'#3a5a9c'}" aria-label="${W?WP[W.k].n:'Leer'}"><small>${i+1}</small>${W?`<svg viewBox="0 0 60 30" aria-hidden="true">${ICON[W.k]}</svg><em id="fnA${i}">${W.m}</em>`:''}</button>`).join('')}
const ICON={pistole:'<path d="M14 8h30v7H30l-2 4h-5l-3 8h-8l3-12h-1z"/>',sturm:'<path d="M3 11h9l3-3h26v3h15v4H42l-3 3h-5l-3 8h-6l2-8h-6l-3 6h-6l2-8H3z"/>',schrot:'<path d="M2 14l12-5h42v5H38v4H24l-3 2H11l-6 4H2z"/>',fern:'<path d="M2 15l11-4h8V7h14v4h23v3H36l-4 4h-5l-3 6h-5l2-6H12l-6 3H2z"/>'};
function hud(){
  const p=g.p,s=g.st;put('fnN',g.all.filter(e=>!e.dead).length);put('fnK',p.k||0);put('fnW',p.wood);
  const T=s.ph>=STORM.length?0:s.wait>0?s.wait:s.sh;put('fnT',s.ph>=STORM.length?'Finale':(s.wait>0?'Sturm in ':'Sturm: ')+Math.ceil(T)+' s');$('fnT').classList.toggle('hot',!(s.wait>0));
  $('fnHp').style.setProperty('--v',clamp(p.hp,0,100)+'%');$('fnSh').style.setProperty('--v',p.sh+'%');put('fnHpN',Math.max(0,Math.ceil(p.hp)));put('fnShN',Math.ceil(p.sh));
  const W=p.w[p.i],e=$('fnA'+p.i);if(W&&e){const v=p.rel>0?'…':W.m;if(e.textContent!==String(v))e.textContent=v}
  const b=$('fnB');if(b)b.classList.toggle('off',p.wood<10);map()}
function map(){
  const cv=$('fnMap');if(!cv)return;const q=ST.dpr,z=cv.clientWidth||120;if(cv.width!==Math.round(z*q)){cv.width=cv.height=Math.round(z*q);mini=null}
  const c=cv.getContext('2d'),k=z/2150;if(!mini)mini=layer(z,z,q,c=>{c.fillStyle='#0f5fc4';c.fillRect(0,0,z,z);c.translate(z/2,z/2);c.scale(k,k);c.fillStyle='#ffe08a';c.fill(g.I.sand);c.fillStyle='#58c84a';c.fill(g.I.grass);c.strokeStyle='#e8cf95';c.lineWidth=34;g.I.roads.forEach(r=>{c.beginPath();r.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()});c.fillStyle='#e8404d';g.I.ob.forEach(o=>o.t==='house'&&c.fillRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h))});
  c.setTransform(1,0,0,1,0,0);c.drawImage(mini,0,0);c.setTransform(q*k,0,0,q*k,q*z/2,q*z/2);const s=g.st;
  c.fillStyle='#5b1fd6aa';c.beginPath();c.rect(-1200,-1200,2400,2400);c.arc(s.x,s.y,Math.max(0,s.r),0,TAU,true);c.fill();if(s.ph<STORM.length){c.strokeStyle='#fff';c.lineWidth=14;c.beginPath();c.arc(s.nx,s.ny,Math.max(8,s.nr),0,TAU);c.stroke()}
  const p=g.mode==='fly'?g.plane:g.p;c.translate(p.x,p.y);c.rotate(p.a);poly(c,[[86,0],[-56,-56],[-26,0],[-56,56]],'#14245e');poly(c,[[66,0],[-38,-38],[-14,0],[-38,38]],'#ffe500')}

/* ---------- Zeichnen ---------- */
function draw(c){
  if(!g)return lobby(c);
  const C=g.cam,I=g.I,s=C.s,vx=w/2/s+120,vy=h/2/s+120,vis=(x,y,r=0)=>Math.abs(x-C.x)<vx+r&&Math.abs(y-C.y)<vy+r;
  c.fillStyle='#1273dd';c.fillRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.scale(s,s);c.translate(-C.x,-C.y);
  c.strokeStyle='#3d97f2';c.lineWidth=5;c.beginPath();const st=170,x0=Math.floor((C.x-vx)/st)*st,y0=Math.floor((C.y-vy)/st)*st;if(s>.45)for(let x=x0;x<C.x+vx;x+=st)for(let y=y0;y<C.y+vy;y+=st){const o=((x*7+y*13)%90+90)%90;if(Math.hypot(x,y)>1020){c.moveTo(x+o,y+o*.6+Math.sin(t+o)*4);c.lineTo(x+o+34,y+o*.6-8+Math.sin(t+o)*4)}}c.stroke();
  c.fillStyle='#2f9df5';c.fill(I.shallow);c.fillStyle='#d6f4ff';c.fill(I.foam);c.fillStyle='#ffe08a';c.fill(I.sand);c.fillStyle='#5ccb4c';c.fill(I.grass);
  c.save();c.clip(I.grass);I.tri.forEach(([p,d])=>{c.fillStyle=d?'#49b541':'#73da5c';c.fill(p)});c.restore();
  c.strokeStyle='#eed7a0';c.lineWidth=40;c.lineJoin='miter';I.roads.forEach(r=>{c.beginPath();r.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()});c.fillStyle='#e3c98d';I.pads.forEach(p=>c.fill(p));
  if(s>.45)I.dec.forEach(([x,y,k])=>{if(!vis(x,y))return;if(k===2){poly(c,[[x-4,y],[x,y-4],[x+4,y],[x,y+4]],'#fff3b0')}else{poly(c,[[x-7,y+5],[x-3,y-6],[x,y+5]],'#3a9a38');poly(c,[[x,y+5],[x+4,y-8],[x+8,y+5]],'#8ae66f')}});
  I.chests.forEach(o=>vis(o.x,o.y)&&chest(c,o));if(s>.45)I.items.forEach(o=>vis(o.x,o.y)&&item(c,o));
  I.ob.forEach(o=>{if(!vis(o.x,o.y,60))return;if(o.t==='rock'){const z=o.r/30,j=o.s>0?rnd(-2,2):0;c.save();c.translate(o.x+j,o.y);c.fillStyle='#12204433';c.beginPath();c.ellipse(6,9,o.r*1.08,o.r,0,0,TAU);c.fill();c.rotate(o.a);c.drawImage(spr.rock[o.k],-40*z,-40*z,80*z,80*z);c.restore()}
    else if(o.t==='wall'){c.save();c.translate(o.x,o.y);c.rotate(o.a);const q=o.hp/120,j=o.s>0?2:0;c.fillStyle='#12204444';c.fillRect(-4,-40,16,88);c.fillStyle='#c98f4f';c.fillRect(-8+j,-44,16,88);c.fillStyle='#e8b676';c.fillRect(-8+j,-44,5,88);c.fillStyle='#8a5a28';for(let i=-44;i<44;i+=22)c.fillRect(-8+j,i,16,3);if(q<.66){c.fillStyle='#4a2c10';c.fillRect(-5+j,-18,11,3);c.fillRect(-2+j,12,9,3)}c.restore()}});
  if(g.mode!=='fly')g.all.forEach(e=>{if(e.dead||e.air||!vis(e.x,e.y))return;if(e===g.p){c.save();c.translate(e.x,e.y);c.strokeStyle='#fff';c.lineWidth=3;c.globalAlpha=.85;c.beginPath();c.arc(0,0,27,0,TAU);c.stroke();c.rotate(e.a);poly(c,[[42,0],[29,-8],[29,8]],'#fff');c.restore()}man(c,e,1.24);if(e!==g.p){c.textAlign='center';c.font=`700 ${e.boss?17:14}px ${F}`;c.fillStyle='#0b1636';c.fillText(e.n,e.x+1.5,e.y-32.5);c.fillStyle=e.boss?'#ffd21f':'#fff';c.fillText(e.n,e.x,e.y-34);if(e.hp<100||e.boss){c.fillStyle='#0b1636';c.fillRect(e.x-21,e.y-30,42,6);if(e.sh>0){c.fillStyle='#28b8ff';c.fillRect(e.x-20,e.y-29,40*e.sh/100,1.8)}c.fillStyle='#5fe04a';c.fillRect(e.x-20,e.y-27,40*Math.max(0,e.hp)/100,2.6)}}});
  I.ob.forEach(o=>{if(!vis(o.x,o.y,80))return;if(o.t==='tree'){const under=g.p&&!g.p.air&&dist(o,g.p)<o.R+6,z=o.R/52,j=o.s>0?Math.sin(o.s*70)*4:0;c.save();c.translate(o.x,o.y);if(s>.45){c.globalAlpha=.22;c.fillStyle='#0b2a18';c.beginPath();c.arc(10,13,o.R*.86,0,TAU);c.fill()}c.globalAlpha=under?.42:1;c.translate(j,0);c.rotate(o.a);c.drawImage(spr.tree[o.k],-56*z,-56*z,112*z,112*z);c.restore()}else if(o.t==='house')house(c,o)});
  c.lineCap='butt';g.bul.forEach(b=>{const v=Math.hypot(b.vx,b.vy),l=b.f?14:30;c.strokeStyle=b.c;c.lineWidth=b.f?3:4.500;c.beginPath();c.moveTo(b.x,b.y);c.lineTo(b.x-b.vx/v*l,b.y-b.vy/v*l);c.stroke();c.strokeStyle='#fff';c.lineWidth=1.600;c.stroke()});
  g.fx.forEach(f=>{const u=f.l/f.m;if(f.k==='muz'){c.save();c.translate(f.x,f.y);c.rotate(f.a);poly(c,[[-4,-6],[16,0],[-4,6],[2,0]],'#fff6b0');c.restore()}else if(f.k==='ring'){c.globalAlpha=u;c.strokeStyle='#fff';c.lineWidth=5*u;c.beginPath();c.arc(f.x,f.y,f.s*(1-u)+10,0,TAU);c.stroke();c.globalAlpha=1}else{c.globalAlpha=clamp(u*2,0,1);c.save();c.translate(f.x,f.y);c.rotate(f.a);c.fillStyle=f.c;c.fillRect(-5,-3,10,6);c.restore();c.globalAlpha=1}});
  /* Sturm */
  const Z=g.st,far=3200;c.fillStyle='#4a12c4';c.globalAlpha=.46;c.beginPath();c.rect(C.x-far,C.y-far,far*2,far*2);c.arc(Z.x,Z.y,Math.max(0,Z.r),0,TAU,true);c.fill();c.globalAlpha=1;c.strokeStyle='#d9b3ff';c.lineWidth=7/Math.max(.5,s);c.beginPath();c.arc(Z.x,Z.y,Math.max(0,Z.r),0,TAU);c.stroke();
  if(Z.ph<STORM.length&&g.mode!=='fly'){c.strokeStyle='#ffffffcc';c.setLineDash([26,18]);c.lineWidth=4;c.beginPath();c.arc(Z.nx,Z.ny,Math.max(6,Z.nr),0,TAU);c.stroke();c.setLineDash([])}
  if(g.mode==='fly'&&g.plane){const P=g.plane,u=Math.min(w,h)/500/s;c.strokeStyle='#ffffff88';c.lineWidth=3/s;c.setLineDash([14/s,12/s]);c.beginPath();c.moveTo(P.x-Math.cos(P.a)*2600,P.y-Math.sin(P.a)*2600);c.lineTo(P.x+Math.cos(P.a)*2600,P.y+Math.sin(P.a)*2600);c.stroke();c.setLineDash([]);
    c.save();c.translate(P.x,P.y);c.rotate(P.a);c.scale(u,u);c.save();c.translate(8,12);c.globalAlpha=.25;poly(c,[[34,0],[6,-30],[-30,-8],[-30,8],[6,30]],'#0b1636');c.restore();poly(c,[[8,-5],[-6,-38],[-16,-38],[-10,-5]],'#dfe9ff');poly(c,[[8,5],[-6,38],[-16,38],[-10,5]],'#a9bfe8');poly(c,[[36,0],[22,-8],[-26,-7],[-34,0],[-26,7],[22,8]],'#ffe500');poly(c,[[36,0],[-34,0],[-26,7],[22,8]],'#d9a900');poly(c,[[-24,-5],[-34,-16],[-38,-16],[-34,0],[-38,16],[-34,16],[-24,5]],'#ff4d8d');poly(c,[[24,-4],[30,0],[24,4],[17,4],[17,-4]],'#14245e');c.restore()}
  if(g.p.air>0){const u=clamp(g.p.air/3.4,0,1),z=lerp(1.1,Math.min(w,h)/430/s,u);c.save();c.globalAlpha=.3;c.fillStyle='#0b1636';c.beginPath();c.ellipse(g.p.x,g.p.y,20*z*(1-u*.4),13*z*(1-u*.4),0,0,TAU);c.fill();c.restore();glider(c,g.p.x,g.p.y-60*u*z,z,Math.sin(t*3)*.07)}
  c.textAlign='center';g.txt.forEach(x=>{c.globalAlpha=clamp(x.l*2,0,1);c.font=`700 ${typeof x.s==='number'?26:18}px ${F}`;c.lineWidth=5;c.strokeStyle='#0b1636';c.strokeText(x.s,x.x,x.y);c.fillStyle=x.c;c.fillText(x.s,x.x,x.y)});c.globalAlpha=1;
  c.restore();
  if(g.red>0){c.strokeStyle=`rgba(255,45,70,${clamp(g.red*2,0,.7)})`;c.lineWidth=18;c.strokeRect(0,0,w,h)}
  if(g.mode==='run'&&mouse.on&&!ST.touch){const W=g.p.w[g.p.i],r=W&&WP[W.k].p?20:12;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){c.moveTo(mouse.x+dx*r*.55,mouse.y+dy*r*.55);c.lineTo(mouse.x+dx*(r+6),mouse.y+dy*(r+6))}c.stroke()}
  if(stick){c.globalAlpha=.5;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(stick.ox,stick.oy,46,0,TAU);c.stroke();const x=stick.x-stick.ox,y=stick.y-stick.oy,q=Math.max(1,Math.hypot(x,y)/46);c.fillStyle='#fff';c.beginPath();c.arc(stick.ox+x/q,stick.oy+y/q,20,0,TAU);c.fill();c.globalAlpha=1}}

/* Lobby: facettierte Insel mit Gleiter */
const LB=[['0,0 800,0 800,400 0,400',null],
 ['90,-10 190,-10 -40,400 -160,400','#ffffff12'],['330,-10 470,-10 250,400 90,400','#ffffff10'],['640,-10 700,-10 520,400 440,400','#ffffff12']].map(([p,c])=>[p.split(' ').map(q=>q.split(',').map(Number)),c]);
const FAC=(s)=>s.trim().split('\n').map(l=>{const[c,...p]=l.trim().split(' ');return[c,p.map(q=>q.split(',').map(Number))]});
const ISL=FAC(`#0c63c7 0,392 800,392 800,490 0,490
#1b7fe6 0,392 260,392 180,420 0,412
#1b7fe6 560,392 800,392 800,424 660,414
#3fa5ff 40,436 130,432 120,437 44,441
#3fa5ff 640,446 760,441 752,447 650,451
#3fa5ff 180,470 270,466 262,471 186,475
#7be05a 142,388 300,232 256,388
#4fbf43 256,388 300,232 356,388
#2f9140 356,388 300,232 438,388
#6ad652 286,388 432,190 390,388
#43b33f 390,388 432,190 484,388
#23803a 484,388 432,190 600,388
#f2ffe6 432,190 412,217 424,226 434,218 444,230 450,219
#5fcf4c 452,388 560,258 534,388
#379f3d 534,388 560,258 604,388
#1d6f35 604,388 560,258 668,388
#8aec66 92,394 206,372 400,366 400,394
#6ad652 400,366 596,372 708,394 400,394
#56c348 92,394 400,394 400,424 214,414
#48b240 400,394 708,394 590,414 400,424
#ffd977 92,394 214,414 196,440 132,424
#eebb52 214,414 400,424 400,474 262,462 196,440
#cf9434 400,424 590,414 612,440 540,462 400,474
#a8701f 590,414 708,394 668,424 612,440
#fff6e0 222,334 262,342 262,384 222,380
#d8c39c 262,342 286,332 286,374 262,384
#ff6a6e 212,338 244,298 270,344
#c22d42 244,298 296,332 270,344
#14245e 234,356 248,358 248,382 234,380
#fff6e0 512,322 544,330 544,382 512,378
#d8c39c 544,330 562,322 562,374 544,382
#28d7c4 504,326 530,284 550,334
#0e8a84 530,284 572,322 550,334
#1273dd 520,340 534,343 534,356 520,353
#7a4a24 170,382 178,382 176,336 171,336
#37c25a 174,290 148,350 174,342
#1f8a44 174,290 174,342 200,350
#52da70 174,266 154,312 174,306
#27984c 174,266 174,306 194,312
#7a4a24 622,382 630,382 628,338 623,338
#37c25a 626,292 600,352 626,344
#1f8a44 626,292 626,344 652,352
#52da70 626,268 606,314 626,308
#27984c 626,268 626,308 646,314`);
const CLOUD=FAC(`#5b2fd6 0,40 54,70 40,120 92,150 60,210 104,250 66,312 96,352 50,400 70,490 0,490
#7d4bff 0,40 54,70 40,120 0,150
#7d4bff 0,190 60,210 104,250 0,290
#3d17a8 0,290 66,312 96,352 0,420
#3d17a8 0,150 40,120 92,150 60,210 0,190
#2a0d80 0,420 50,400 70,490 0,490`);
const PUFF=FAC(`#ffffff 0,30 22,6 48,14 70,-8 104,8 122,4 150,30
#cfe8ff 0,30 22,6 40,30
#dff1ff 48,14 70,-8 84,30 60,30`);
function lobby(c){
  const s=Math.max(w/800,h/480),ox=w/2-400*s,oy=h-480*s;const G=c.createLinearGradient(0,0,0,h);G.addColorStop(0,'#0a3fb8');G.addColorStop(.55,'#1f8cf5');G.addColorStop(1,'#7fd6ff');c.fillStyle=G;c.fillRect(0,0,w,h);
  c.save();c.translate(ox,oy);c.scale(s,s);LB.slice(1).forEach(([p,k],i)=>poly(c,p.map(([x,y])=>[x+Math.sin(t*.2+i)*12,y<0?-400:y]),k));
  [[90,70,1.1,.9],[470,44,.8,.8],[300,130,.6,.7]].forEach(([x,y,z,a],i)=>{c.save();c.globalAlpha=a;c.translate(x+Math.sin(t*.12+i*2)*16,y);c.scale(z,z);PUFF.forEach(([k,p])=>poly(c,p,k));c.restore()});
  ISL.forEach(([k,p])=>poly(c,p,k));
  const b=.55+Math.sin(t*2.4)*.2,B=c.createLinearGradient(0,180,0,392);B.addColorStop(0,'#fff27a00');B.addColorStop(1,'#fff27a');c.globalAlpha=b;poly(c,[[384,180],[424,180],[418,390],[390,390]],B);c.globalAlpha=1;c.save();c.translate(404,392);c.scale(1.15,1.15);chest(c,{x:0,y:0,p:0});c.restore();
  [0,1].forEach(i=>{c.save();const vis=w/s,x=i?400+vis/2:400-vis/2;c.translate(x+(i?1:-1)*(vis<500?46:6)+Math.sin(t*.6+i)*5,0);c.scale(i?-1:1,1);CLOUD.forEach(([k,p])=>poly(c,p,k));if(!calm&&Math.sin(t*1.7+i*2)>.94)poly(c,[[58,150],[40,210],[56,206],[38,270],[78,196],[60,200],[76,150]],'#fff27a');c.restore()});
  c.restore();const[gx,gy,gs]=w<620?[.5,.12,1.15]:w<1040?[.8,.17,1.25]:[.69,.33,Math.min(1.9,h/330)];glider(c,w*gx+Math.sin(t*.7)*w*.03,h*gy+Math.sin(t*1.3)*6,gs,Math.sin(t*.7+1.5)*.12)}

return{
  resize,draw,update,
  idleInit(){g=null},idle(dt){t+=dt;if(g){for(const f of g.fx){f.l-=dt;if(f.vx!=null){f.x+=f.vx*dt;f.y+=f.vy*dt;f.a+=dt*6}}g.fx=g.fx.filter(f=>f.l>0)}},
  menu(){const r=S.rec.fn;return`<div class="box title"><h2>Letzte Insel</h2><p>Zwölf springen ab, einer bleibt übrig. Öffne Truhen, sammle Holz, bau Deckung und bleib aus dem Sturm. Auf der Insel ist auch RxttenKoenig, und der trifft.</p>${seg('Schwierigkeit',LV.map(l=>l.n),S.lvl.fn)}<button class="btn big" data-act="start">Spielen</button>${r&&r.best?`<p class="rec">Bester Platz: ${r.best}, Siege: ${r.wins}</p>`:''}${ST.touch?'<p class="keys"><span>Links laufen, rechts halten zum Feuern</span></p>':hint([['WASD','laufen'],['Maus','zielen und feuern'],['Q','Wand bauen'],['1–3','Waffe']])}</div>`},
  hud:()=>`<div class="tl"><div class="bars"><div id="fnSh" class="sh"><i></i><b id="fnShN">0</b></div><div id="fnHp" class="hp"><i></i><b id="fnHpN">100</b></div></div><div id="fnFeed" aria-live="polite"></div></div><div class="tr"><canvas id="fnMap" aria-label="Karte"></canvas><div class="cnt"><span><svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0-.01 0zM3 22c0-5 4-8 9-8s9 3 9 8z"/></svg><b id="fnN">12</b></span><span><svg viewBox="0 0 24 24"><path d="M12 1v6M12 17v6M1 12h6M17 12h6M12 5a7 7 0 1 0 .01 0z" fill="none" stroke="currentColor" stroke-width="3"/></svg><b id="fnK">0</b></span></div><div id="fnT"></div></div><div id="fnMsg" class="msg" aria-live="polite"></div><button id="fnSwap" class="swap" data-hud="swap" hidden></button><button id="fnGo" class="btn big go" data-hud="jump">Abspringen</button><div class="br"><button id="fnB" class="build" data-hud="build"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h20v5H2zM2 12h9v5H2zM13 12h9v5h-9zM2 19h20v3H2z"/></svg><b id="fnW">20</b>${ST.touch?'':'<kbd>Q</kbd>'}</button><div id="fnBar"></div></div>`,
  start,act(a){if(a==='start')play()},
  hudAct(a,el){if(a==='jump')jump();if(a==='build')g&&g.mode==='run'&&wall(g.p);if(a==='swap')swap();if(a==='slot'&&g){g.p.i=+el.dataset.i;g.p.rel=0;bar()}},
  down(x,y,e){if(g.mode==='fly'){jump();return}if(e.pointerType==='touch'){if(x<w*.45&&!stick)stick={id:e.pointerId,ox:x,oy:y,x,y};else if(!aimT)aimT={id:e.pointerId,ox:x,oy:y,man:null};return}mouse.on=true;mouse.x=x;mouse.y=y;if(e.button===2){if(g.mode==='run')wall(g.p)}else fire=true},
  move(x,y,e){if(ST.mode!=='play')return;if(e.pointerType==='touch'){if(stick&&stick.id===e.pointerId){stick.x=x;stick.y=y}if(aimT&&aimT.id===e.pointerId&&Math.hypot(x-aimT.ox,y-aimT.oy)>24)aimT.man=Math.atan2(y-aimT.oy,x-aimT.ox);return}mouse.on=true;mouse.x=x;mouse.y=y},
  up(x,y,e){if(stick&&stick.id===e.pointerId)stick=null;if(aimT&&aimT.id===e.pointerId)aimT=null;if(e.pointerType!=='touch')fire=false},
  wheel(d){if(!g)return;const n=g.p.w.filter(Boolean).length;if(n>1){do g.p.i=(g.p.i+d+3)%3;while(!g.p.w[g.p.i]);g.p.rel=0;bar()}},
  key(c){if(!g)return;if(c==='Space'&&g.mode==='fly')jump();if(c==='KeyQ'&&g.mode==='run')wall(g.p);if(c==='KeyE')swap();if(c==='KeyR'&&g.p.w[g.p.i])g.p.rel=g.p.rel>0?g.p.rel:WP[g.p.w[g.p.i].k].rel;const i=['Digit1','Digit2','Digit3'].indexOf(c);if(i>=0){g.p.i=i;g.p.rel=0;bar()}},
}})();
