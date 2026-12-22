'use strict';
/* Konto, Bestenliste und Erfolge.
   Erfolge zählen immer hier im Browser. Mit Konto zählt auch der Server auf Justus' PC mit, dann stehst du in der Bestenliste.
   Im Browser liegt nur der Anmeldeschlüssel, nie das Passwort. Ist der Server aus, zeigt die Seite den letzten Stand. */
const Konto=(()=>{
const E=ERFOLGE,KEY='was-justus-zockt-konto',LKEY='was-justus-zockt-rangliste',PKEY='was-justus-zockt-nachreichen',ADR='https://justus-api.master3307.org',FUENF=300000;
const lokal=/^(127\.0\.0\.1|localhost)$/.test(location.hostname),adr=lokal&&new URLSearchParams(location.search).get('server')||ADR; // zum Testen: ?server=http://127.0.0.1:8787
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),zahl=n=>Number(n||0).toLocaleString('de-DE');
const lies=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}},schreib=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const heute=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},datum=d=>{const t=new Date(d+'T12:00:00Z');return isNaN(t)?'':t.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})};
const uhrzeit=d=>{const t=new Date(d);return isNaN(t)?'':t.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'})};
let ich=lies(KEY),liste=lies(LKEY),aus=false,wahl={},tick={},post=lies(PKEY)||[],form='an',meldung='',arbeit=false,toasts=[],toastT=0,naechst=0,versatz=0;
/* Uhr nach dem Server gestellt: für den Tag des Tages-Einsatzes zählt seine Uhr */
const jetzt=()=>Date.now()+versatz;
if(ich&&(typeof ich.t!=='string'||!ich.p||!ich.p.w||!ich.p.e))ich=null;

/* ---------- Leitung zum Server ---------- */
async function frag(o,ms=15000){
  const c=new AbortController(),z=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(adr+'/konto',{method:'POST',headers:{'Content-Type':'text/plain'},body:JSON.stringify(o),signal:c.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',keepalive:o.a==='lauf'});
    let j=null;try{j=await r.json()}catch(e){}if(r.status===401&&j&&j.ab&&ich)abmelden(true);return{s:r.status,j:j||{f:'Unerwartete Antwort vom Server'}}}
  catch(e){return{s:0,j:{f:'Der Server ist gerade nicht erreichbar. Er läuft nur, wenn Justus’ PC an ist.'}}}finally{clearTimeout(z)}}
/* Bestenliste holen, kurz nachdem der Server sie neu berechnet hat; dazu das eigene Profil */
async function hole(){
  clearTimeout(naechst);let warte=FUENF;
  try{const c=new AbortController(),z=setTimeout(()=>c.abort(),9000),r=await fetch(adr+'/rangliste',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:c.signal});clearTimeout(z);
    const d=r.ok?await r.json():null;if(!d||!d.spiele)throw 0;if(Number.isFinite(d.jetzt)&&Math.abs(d.jetzt-Date.now())<2*864e5)versatz=d.jetzt-Date.now();const gleich=liste&&liste.stand===d.stand;liste={...d,geholt:Date.now()};schreib(LKEY,liste);aus=false;
    warte=gleich?60000:Math.min(FUENF,Math.max(20000,Date.parse(d.stand)+(d.alle||300)*1000+5000-Date.now()));
    if(ich){const a=await frag({a:'ich',t:ich.t});if(a.s===200&&ich){const alt=ich.p.e;delete a.j.ok;ich.p=a.j;schreib(KEY,ich);for(const s in a.j.e)for(const id in a.j.e[s])if(!(alt[s]&&alt[s][id]))toast(s,id)}}nachreichen()}
  catch(e){aus=true}zeige();naechst=setTimeout(()=>{naechst=0;if(!document.hidden)hole()},warte)}
/* Runden, die nicht ankamen, weil der Server kurz weg war */
async function nachreichen(){
  if(!ich||!post.length)return;const alt=post;post=[];
  for(const x of alt){if(Date.now()-x.z>3*3600e3)continue;const a=await frag({a:'lauf',t:ich.t,s:x.s,k:x.k,r:x.r});if(a.s===0)post.push(x);else if(a.s===200)fertig(x.s,a.j)}
  schreib(PKEY,post.length?post:null)}
function fertig(s,j){if(!ich)return;ich.p.w[s]=j.w;ich.p.e[s]=j.e;schreib(KEY,ich);(j.neu||[]).forEach(id=>toast(s,id))}

/* ---------- Anmelden ---------- */
function angemeldet(j){const t=j.t;delete j.t;delete j.ok;ich={t,n:j.n,p:j};schreib(KEY,ich);meldung='';form='an';post=[];tick={};schreib(PKEY,null);zeige(true);hole()}
function abmelden(still){if(ich&&!still)frag({a:'ab',t:ich.t});ich=null;tick={};post=[];schreib(KEY,null);schreib(PKEY,null);form='an';meldung=still?'Deine Anmeldung ist abgelaufen. Melde dich neu an.':'';zeige(true)}
async function los(art){
  const n=$('kName'),p=$('kPw');if(arbeit||!n||!p)return;const name=n.value.trim(),pw=p.value;
  if(!name||!pw){meldung='Bitte gib Name und Passwort ein.';zeigeKonto(true);$(name?'kPw':'kName').focus();return}
  arbeit=true;meldung=art==='neu'?'Konto wird erstellt …':'Anmelden …';zeigeKonto(true);
  const a=await frag({a:art,n:name,p:pw});arbeit=false;if(a.s===200||a.s===201)angemeldet(a.j);else{meldung=a.j.f||'Das ging nicht.';zeigeKonto(true);const q=$('kPw');if(q){q.value='';q.focus()}}}

/* ---------- Runden aus den Spielen ---------- */
const lok=s=>{S.erf=S.erf||{};return S.erf[s]=S.erf[s]||{w:{},e:{}}};
/* Rundenschein vom Server: damit weiß er, wie lange die Runde wirklich gedauert hat. Einer reicht, bis er benutzt ist.
   Der Tages-Einsatz hat einen eigenen Schein, der nur für den Tag gilt, an dem er ausgestellt wurde. */
function start(s,tages){
  if(!ich||!E.SPIELE[s])return;const key=tages?s+':t':s,x=tick[key];if(x&&x.v!==null&&Date.now()-x.z<3*3600e3&&(!tages||x.tag===E.tag(jetzt())))return;
  const n={z:Date.now(),tag:tages?E.tag(jetzt()):null};n.k=frag(tages?{a:'los',t:ich.t,s,tages:1}:{a:'los',t:ich.t,s}).then(a=>{n.v=a.s===200?a.j.k:null;if(a.s===200&&a.j.tag)n.tag=a.j.tag;return n.v});tick[key]=n}
function lauf(s,r){
  const sp=E.SPIELE[s];if(!sp||!r)return;const x=sp.pruefe(r,1e9),online=r.on||r.online;
  if(ich&&online)setTimeout(hole,2500); // online zählt der Server selbst, danach das Profil neu holen
  if(!x)return; // zu kurz oder kaputt: zählt hier nicht
  const L=lok(s);sp.summe(L.w,{...x,on:r.on?1:0,online:r.online?1:0});const n=E.neue(s,L.w,x,L.e),d=heute();for(const id of n)L.e[id]=d;save();if(!ich)n.forEach(id=>toast(s,id));
  /* Nach einer Tagesrunde rechnet der Server die Tagesliste nach 30 s neu, darum dann früher nachladen */
  if(ich&&!online){const key=r.tages?s+':t':s,t=tick[key];tick[key]=null;if(t)(async()=>{const id=await t.k;if(!id){toast(null,null,'Der Server war beim Start der Runde nicht da. Sie zählt nur hier im Browser.');return}
    const a=await frag({a:'lauf',t:ich.t,s,k:id,r});if(a.s===200){fertig(s,a.j);zeige();if(r.tages)setTimeout(hole,35000)}else if(a.s===0){post.push({s,k:id,r,z:Date.now()});post=post.slice(-10);schreib(PKEY,post)}else if(a.s!==401)toast(null,null,a.j.f||'Diese Runde zählt nicht.')})()}
  zeige()}

/* ---------- Anzeige ---------- */
const mmss=v=>Math.floor(v/60)+':'+String(v%60).padStart(2,'0');
const frei=()=>new Set(liste&&Array.isArray(liste.frei)?liste.frei:[]),kontext=()=>({heute:E.nr(E.tag(jetzt())),frei:frei()});
const fmt=(k,v)=>k==='bestzeit'?v?mmss(v):'–':k==='bester'?v?zahl(v):'–':k==='quote'?v+' %':k==='serie'?v===1?'1 Tag':zahl(v)+' Tage':zahl(v);
const wert=(s,k,w)=>fmt(k,E.wert(s,k,w||{},kontext()));
function toast(s,id,text){const e=s&&E.SPIELE[s]&&E.SPIELE[s].liste.find(x=>x[0]===id);if(s&&!e)return;toasts.push(e?`<small>Erfolg geschafft</small><b>${esc(e[1])}</b>`:`<b>${esc(text)}</b>`);if(toasts.length===1)weiter()}
function weiter(){const t=$('erfolg');if(!t||!toasts.length)return;t.innerHTML=toasts[0];t.className='erfolg in';if(/Erfolg/.test(toasts[0]))Snd.ok();clearTimeout(toastT);toastT=setTimeout(()=>{t.className='erfolg';toastT=setTimeout(()=>{toasts.shift();weiter()},350)},3400)}
function zeigeListe(){
  const s=S.w,sp=E.SPIELE[s],k=wahl[s]||sp.rang[0][0],L=liste&&liste.spiele&&liste.spiele[s],l=L&&L.l[k]||[],mein=ich&&ich.p.sicht&&ich.p.rang&&ich.p.rang[s]&&ich.p.rang[s][k];
  put('lSpiel',E.SPIEL[s]);
  $('lWahl').innerHTML=sp.rang.map(([key,n])=>`<button type="button" data-r="${key}" aria-pressed="${key===k}">${esc(n)}</button>`).join('');
  $('lListe').innerHTML=l.length?l.map(([p,n,v])=>`<li class="${p<=3?'p'+p:''}${ich&&n===ich.n?' ich':''}"><b>${p}.</b><span translate="no">${esc(n)}</span><em>${esc(fmt(k,v))}</em></li>`).join('')
    +(mein&&!l.some(e=>e[1]===ich.n)?`<li class="ich weit"><b>${zahl(mein)}.</b><span translate="no">${esc(ich.n)}</span><em>${esc(wert(s,k,ich.p.w[s]))}</em></li>`:'')
    :`<li class="leer">${L&&L.n?'In dieser Liste steht noch niemand. Vielleicht bist du der Erste.':liste?'Hier steht noch niemand. Erstell ein Konto und spiel eine Runde.':aus?'Der Server ist gerade aus. Sobald Justus’ PC läuft, steht hier die Bestenliste.':'Die Bestenliste lädt …'}</li>`;
  put('lStand',liste?`${aus?'Server gerade aus, letzter ':''}Stand ${uhrzeit(liste.stand)} Uhr. `:'');
  const tg=k==='heute'&&liste&&liste.tag?`Tages-Einsatz ${liste.tag===E.tag(jetzt())?'von heute':'vom '+datum(liste.tag)}. `:'';
  put('lHinweis',`${tg}${!L||!L.n?'Noch niemand':L.n===1?'1 Konto':zahl(L.n)+' Konten'} in der Liste. Sie wird alle 5 Minuten neu berechnet und zeigt die besten 50.`)}
function zeigeKonto(f){
  const s=S.w,el=$('konto');if(!el)return;const a=document.activeElement;if(!f&&a&&a.tagName==='INPUT'&&el.contains(a))return; // nicht beim Tippen neu zeichnen
  if(!ich){el.innerHTML=`<h2>${form==='neu'?'Konto erstellen':'Anmelden'}</h2><p>Mit einem Konto stehst du in der Bestenliste und siehst deine Werte im Profil. Ein Name und ein Passwort reichen.</p>
    <form id="kForm" method="post" action="#" novalidate><label for="kName">Name</label><input id="kName" name="username" autocomplete="username" maxlength="16" spellcheck="false" autocapitalize="off" value="${esc(($('kName')||{}).value||'')}">
    <label for="kPw">Passwort</label><input id="kPw" name="password" type="password" autocomplete="${form==='neu'?'new-password':'current-password'}" maxlength="128">
    ${form==='neu'?'<p class="klein">Der Name hat 3 bis 16 Zeichen und ist für alle sichtbar. Nimm nicht deinen echten Namen. Das Passwort braucht mindestens 8 Zeichen.</p>':''}
    ${meldung?`<p class="nzm" role="alert">${esc(meldung)}</p>`:''}
    <div class="stack row"><button class="btn" type="submit"${arbeit?' disabled':''}>${form==='neu'?'Konto erstellen':'Anmelden'}</button><button class="btn alt" type="button" data-k="${form==='neu'?'zuan':'zuneu'}">${form==='neu'?'Ich habe schon eins':'Neues Konto'}</button></div></form>
    <details class="klein"><summary>Was wird gespeichert?</summary><p>Nur dein Name, dein Passwort als Hash und deine Spielwerte, auf Justus’ PC. Aus dem Hash lässt sich das Passwort nicht zurückrechnen, auch nicht von Justus. Keine E-Mail, keine IP-Adresse. In deinem Browser liegt nur ein Anmeldeschlüssel. Du kannst dein Konto jederzeit löschen.</p></details>`;
    $('kForm').onsubmit=e=>{e.preventDefault();los(form==='neu'?'neu':'an')};return}
  const p=ich.p,w=p.w[s]||{},r=p.rang&&p.rang[s]||{},sp=E.SPIELE[s],eh=Object.keys(p.e[s]||{}).length;
  el.innerHTML=`<h2>Dein Profil</h2><p class="wer"><b translate="no">${esc(ich.n)}</b><span>dabei seit ${esc(datum(p.seit))}</span></p>
    <dl class="werte">${sp.zeige.map(([k,n])=>`<div><dt>${esc(n)}</dt><dd>${esc(wert(s,k,w))}</dd>${r[k]&&p.sicht?`<small>Platz ${zahl(r[k])}</small>`:''}</div>`).join('')}</dl>
    <p class="klein">${esc(E.SPIEL[s])}: ${eh} von ${sp.liste.length} Erfolgen. ${p.sicht?'Du stehst in der Bestenliste.':'Du bist in der Bestenliste ausgeblendet.'}</p>
    <button class="tog" type="button" data-k="sicht" aria-pressed="${!!p.sicht}">In der Bestenliste zeigen <b>${p.sicht?'Ja':'Nein'}</b></button>
    ${meldung?`<p class="nzm" role="alert">${esc(meldung)}</p>`:''}
    ${form==='pw'?`<form id="kForm" class="unter" method="post" action="#" novalidate><input type="text" name="username" autocomplete="username" value="${esc(ich.n)}" hidden><label for="kAlt">Altes Passwort</label><input id="kAlt" type="password" autocomplete="current-password" maxlength="128"><label for="kNeu">Neues Passwort</label><input id="kNeu" type="password" autocomplete="new-password" maxlength="128"><p class="klein">Danach bist du auf allen anderen Geräten abgemeldet.</p><div class="stack row"><button class="btn" type="submit"${arbeit?' disabled':''}>Passwort ändern</button><button class="btn alt" type="button" data-k="zurueck">Abbrechen</button></div></form>`
    :form==='weg'?`<form id="kForm" class="unter" method="post" action="#" novalidate><p><b>Konto wirklich löschen?</b> Name, Werte und Erfolge sind dann weg, auch aus der Bestenliste. Das lässt sich nicht rückgängig machen.</p><input type="text" name="username" autocomplete="username" value="${esc(ich.n)}" hidden><label for="kAlt">Dein Passwort zur Bestätigung</label><input id="kAlt" type="password" autocomplete="current-password" maxlength="128"><div class="stack row"><button class="btn" type="submit"${arbeit?' disabled':''}>Endgültig löschen</button><button class="btn alt" type="button" data-k="zurueck">Abbrechen</button></div></form>`
    :`<div class="stack row"><button class="btn alt" type="button" data-k="ab">Abmelden</button><button class="btn alt" type="button" data-k="pw">Passwort ändern</button><button class="btn alt" type="button" data-k="weg">Konto löschen</button></div>`}`;
  const fo=$('kForm');if(fo)fo.onsubmit=async e=>{e.preventDefault();if(arbeit)return;const alt=$('kAlt').value,neu=form==='pw'?$('kNeu').value:'';if(!alt||form==='pw'&&!neu){meldung='Bitte fülle alle Felder aus.';zeigeKonto(true);return}
    arbeit=true;meldung='Einen Moment …';zeigeKonto(true);const a=await frag(form==='pw'?{a:'pw',t:ich.t,p:alt,q:neu}:{a:'weg',t:ich.t,p:alt});arbeit=false;if(!ich)return;
    if(a.s===200){if(form==='pw'){ich.t=a.j.t;schreib(KEY,ich);meldung='Passwort geändert.';form='an'}else{ich=null;tick={};post=[];schreib(KEY,null);schreib(PKEY,null);form='an';meldung='Dein Konto ist gelöscht.';hole()}}
    else meldung=a.j.f||'Das ging nicht.';zeige(true)}}
function zeigeErfolge(){
  const s=S.w,sp=E.SPIELE[s],q=ich?{w:ich.p.w[s]||{},e:ich.p.e[s]||{}}:lok(s),n=sp.liste.filter(e=>q.e[e[0]]).length;
  put('eSpiel',E.SPIEL[s]);put('eZahl',`${n} von ${sp.liste.length}`);
  put('eHinweis',ich?'Das sind die Erfolge deines Kontos.':'Sie sind in diesem Browser gespeichert. Mit Konto zählen sie auch auf dem Server.');
  $('eListe').innerHTML=sp.liste.map(([id,name,text,st])=>{const d=q.e[id],z=d?null:E.stand(s,id,q.w);return`<li class="${d?'an ':''}s${st}"><b>${esc(name)}</b><span>${esc(text)}</span><small>${E.STUFE[st]}${d?' · geschafft am '+esc(datum(d)):z&&z[1]>1?` · ${zahl(z[0])} von ${zahl(z[1])}`:''}</small>${z&&z[1]>1?`<i style="--p:${Math.round(z[0]/z[1]*100)}%"></i>`:''}</li>`}).join('')}
function zeige(f){if(!$('liga'))return;zeigeListe();zeigeKonto(f);zeigeErfolge()}

/* ---------- Bedienung ---------- */
function bereit(){
  if(!$('liga'))return;
  $('lWahl').onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;wahl[S.w]=b.dataset.r;zeigeListe();const n=$('lWahl').querySelector(`[data-r="${b.dataset.r}"]`);if(n)n.focus()};
  $('konto').addEventListener('click',async e=>{const b=e.target.closest('[data-k]');if(!b||arbeit)return;const k=b.dataset.k;
    if(k==='zuneu'||k==='zuan'){form=k==='zuneu'?'neu':'an';meldung='';zeigeKonto(true);$('kName').focus();return}
    if(k==='ab'){abmelden();return}if(k==='pw'||k==='weg'){form=k;meldung='';zeigeKonto(true);$('kAlt').focus();return}if(k==='zurueck'){form='an';meldung='';zeigeKonto(true);return}
    if(k==='sicht'&&ich){arbeit=true;const a=await frag({a:'sicht',t:ich.t,an:ich.p.sicht?0:1});arbeit=false;if(a.s===200&&ich){ich.p.sicht=a.j.sicht;ich.p.rang=a.j.rang;schreib(KEY,ich);meldung='';zeigeKonto(true);hole()}else{meldung=a.j.f||'Das ging nicht.';zeigeKonto(true)}}});
  zeige(true);hole();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(!naechst||!liste||Date.now()-(liste.geholt||0)>FUENF))hole()})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bereit);else bereit();
return{start,lauf,zeige,jetzt,frei,token:()=>ich?ich.t:null,name:()=>ich?ich.n:null,werte:s=>ich&&ich.p&&ich.p.w&&ich.p.w[s]||null}})();
window.Konto=Konto;
