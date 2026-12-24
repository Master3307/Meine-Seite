'use strict';
/* Minecraft: die Regeln der Welt. Blöcke, Gegenstände, Rezepte, Landschaft, Tiere und Monster. Läuft auf der Seite und auf dem Spielserver.
   Die Landschaft entsteht allein aus der Saat und muss überall gleich sein. Darum rechnet sie nur mit + - * / und ganzen Zahlen:
   Math.sin und Math.pow liefern in jedem Browser etwas andere letzte Stellen. */
const MCW=(()=>{
const TAG=480,CW=32,WY=256,SEE=66,BODEN=60,TIEF=100,GLUT=196,REACH=4.8,WEIT=1e7,ALTY=45; // TAG: Sekunden je Tag, CW: Breite eines Stücks, SEE: Wasserspiegel, TIEF: ab hier Schiefer, GLUT: ab hier Unterwelt, ALTY: so viel tiefer liegen Karten aus der alten Fassung

/* ---------- Blöcke ----------
   Die Reihenfolge ist das Speicherformat: Neues immer hinten anhängen, nie etwas verschieben.
   n/e Name, h Härte in Sekunden, w Werkzeug (p Spitzhacke, a Axt, s Schaufel), s nötige Stufe, d Beute (0 nichts, Nummer oder [Nummer, Anzahl]), t Bild,
   soft kein Hindernis, halb man steht drauf und läuft vorbei, stamm Hindernis nur ohne Krone (kappe: Hut eines Riesenpilzes), tor hält nur Tiere und Monster auf, klar lässt Licht durch, l Licht, boden braucht Halt, rutsch fällt nach, nie nicht setzbar */
const B=[null],ID={},setzN=(o,s)=>{const i=s.indexOf('|');o.n=s.slice(0,i);o.e=s.slice(i+1);return o};
const b=(k,s,o)=>{if(k&&ID[k]===undefined)ID[k]=B.length;B.push(setzN({h:.5,k:'natur',...o},s));return B.length-1};
const stein={w:'p',s:1,h:1.1,k:'stein'},boden={w:'s',h:.4},pfl={soft:1,boden:1,h:.05},holz={w:'a',h:.9,k:'holz'},nutz={h:.8,k:'nutz'};
b('laubboden','Laubboden|Leafy Soil',{...boden,d:2,c:'#e0762a'});b('erde','Erde|Dirt',{...boden,c:'#8a5a36'});b('stein','Stein|Stone',{...stein,c:'#8f8a86'});b('schiefer','Schiefer|Slate',{...stein,h:1.5,c:'#575466'});
b('stamm','Stamm|Log',{...holz,stamm:1,c:'#6b4226'});b('laub','Laub|Leaves',{h:.18,halb:1,klar:1,k:'holz',c:'#d8621f'});b('bretter','Bretter|Planks',{...holz,h:.5,c:'#c08a52'});
b('kohleerz','Kohleerz|Coal Ore',{...stein,h:1.2,c:'#2b2a35'});b('eisenerz','Eisenerz|Iron Ore',{...stein,h:1.4,s:2,c:'#e0a178'});b('kristall','Kristall|Crystal',{...stein,h:1.7,s:3,l:6,c:'#45dccb'});
b('fackel','Fackel|Torch',{soft:1,boden:1,h:.05,l:14,k:'licht',c:'#ffd25a'});b('fels','Urgestein|Bedrock',{h:1e9,nie:1,c:'#222222'});

const FARBE=[['Weiß','White','#e9ecec',1],['Hellgrau','Light Gray','#9b9f9f',1],['Grau','Gray','#565c60',1],['Schwarz','Black','#23242a',1],['Braun','Brown','#7a4b2a',1],['Rot','Red','#b0302a',1],['Orang','Orange','#e8772e',1],['Gelb','Yellow','#f2c53d',1],
  ['Hellgrün','Lime','#7fc234',1],['Grün','Green','#4e7a2a',1],['Türkis','Cyan','#1f8f98',1],['Hellblau','Light Blue','#4aaede',1],['Blau','Blue','#36409f',1],['Lila','Purple','#7a35ad',0],['Magenta','Magenta','#c04ab6',0],['Rosa','Pink','#ee94b4',0]];
for(const[k,end,de,en,o]of[['wolle','e',' Wolle',' Wool',{h:.35}],['beton','er',' Beton',' Concrete',{...stein}],['terra','e',' Terrakotta',' Terracotta',{...stein,h:.9}],['glasur','e',' Glasurkeramik',' Glazed Ceramic',{...stein,h:.9}],
  ['buntglas','es',' Glas',' Stained Glass',{h:.25,klar:1}],['lampe','e',' Lampe',' Lamp',{h:.3,l:14,licht:1}],['bunt','e',' Backsteine',' Bricks',{...stein}],['kerze','e',' Kerze',' Candle',{soft:1,boden:1,h:.05,l:9}]])
  for(const[f,e,c,q]of FARBE)b(k,f+(q?end:'')+de+'|'+e+en,{...o,k:'farbe',c,t:[k,c]});

/* Hölzer: Rinde, Schnittfläche, Bretter, Laub, Wuchs. Nummer 0 ist das alte Herbstholz, von dem es Stamm, Laub und Bretter schon gibt. */
const HOLZ=[['Herbst','Autumn','#6b4226','#c99a62','#c08a52','#d8621f','rund'],['Eichen','Oak','#6b5433','#c0a06a','#b08d57','#55902f','rund'],['Birken','Birch','#dfddd2','#dccb92','#d6c48c','#86b04a','hoch'],['Fichten','Spruce','#47321f','#8f6f47','#7a5a36','#356348','kegel'],
  ['Tropen','Jungle','#5d4b27','#bd9365','#ab7b54','#35982c','riese'],['Akazien','Acacia','#6f675d','#c8743f','#b8623a','#86a033','schirm'],['Schwarzeichen','Dark Oak','#3b2a19','#674a2b','#4a321c','#2f6326','breit'],['Kirsch','Cherry','#3f2833','#e9bcb4','#e4b3ad','#f3a9ca','breit'],
  ['Mangroven','Mangrove','#5b4231','#95433f','#7a3733','#4f8c3c','wurzel'],['Palmen','Palm','#92724a','#dfc186','#d2ad6c','#5fb03f','palme'],['Karmesin','Crimson','#5e202d','#8f3d5a','#6f354e','#95161f','pilz'],['Wirr','Warped','#2b5c57','#43968e','#307370','#169185','pilz']];
const reihe=(k,f)=>HOLZ.map((q,i)=>f(q,i)),STAMM=reihe(0,(q,i)=>i?b('',q[0]+'stamm|'+q[1]+' Log',{...holz,stamm:1,c:q[2],t:['stamm',q[2]]}):5),LAUB=reihe(0,(q,i)=>i?b('',q[0]+'laub|'+q[1]+' Leaves',{h:.18,halb:1,klar:1,k:'holz',c:q[5],t:['laub',q[5]]}):6),
  BRETT=reihe(0,(q,i)=>i?b('',q[0]+'bretter|'+q[1]+' Planks',{...holz,h:.5,c:q[4],t:['bretter',q[4]]}):7),SCHAEL=reihe(0,q=>b('','Geschälter '+q[0]+'stamm|Stripped '+q[1]+' Log',{...holz,h:.7,c:q[3],t:['schael',q[3],q[2]]})),PARKETT=reihe(0,q=>b('',q[0]+'parkett|'+q[1]+' Parquet',{...holz,h:.5,c:q[4],t:['parkett',q[4]]})),
  FACH=reihe(0,q=>b('',q[0]+'fachwerk|'+q[1]+' Timber Frame',{...holz,h:.6,c:q[2],t:['fachwerk',q[4]]})),ZAUN=reihe(0,q=>b('',q[0]+'zaun|'+q[1]+' Fence',{...holz,h:.4,tor:1,klar:1,c:q[4],t:['zaun',q[4]]})),KEIM=reihe(0,q=>b('',q[0]+'setzling|'+q[1]+' Sapling',{...pfl,k:'holz',c:q[5],t:['setzling',q[5],q[2]]}));
LAUB.forEach((l,i)=>B[l].holz=STAMM[i]);LAUB.forEach((l,i)=>B[l].keim=KEIM[i]);

/* Gesteine, jedes in sechs Arten */
const FELS=[['Granit','Granite','#a0705c'],['Diorit','Diorite','#cfcfd2'],['Andesit','Andesite','#8a8d8c'],['Tuff','Tuff','#6c6e64'],['Marmor','Marble','#ece7e2'],['Kalkstein','Limestone','#cdbf9b'],['Basalt','Basalt','#4d4e55'],['Schwarzstein','Blackstone','#2c272f'],
  ['Sandstein','Sandstone','#dccb94'],['Rotsandstein','Red Sandstone','#b9622c'],['Netherrack','Netherrack','#6e2f2f'],['Endstein','End Stone','#dde0a0'],['Prismarin','Prismarine','#63a496'],['Quarz','Quartz','#ede6de']];
for(const[n,e,c]of FELS)for(const[k,de,en,p]of[['','','','roh'],['p','Polierter ','Polished ','poliert'],['z','ziegel',' Bricks','ziegel'],['f','fliesen',' Tiles','fliesen'],['s','säule',' Pillar','saeule'],['g','Gemeißelter ','Chiseled ','relief']])
  b(n.toLowerCase()+(k&&'_'+k),(de.endsWith(' ')?de+n:n+de)+'|'+(en.endsWith(' ')?en+e:e+en),{...stein,h:n==='Netherrack'||/sand/i.test(n)?.7:1.2,c,t:[p,c]});
for(const[k,s,c,p]of[['bruch','Bruchstein|Cobblestone','#85807c','bruch'],['moosbruch','Bemooster Bruchstein|Mossy Cobblestone','#85807c','bruch+moos'],['steinz','Steinziegel|Stone Bricks','#8f8a86','ziegel'],['moosz','Bemooste Steinziegel|Mossy Stone Bricks','#8f8a86','ziegel+moos'],['rissz','Rissige Steinziegel|Cracked Stone Bricks','#8f8a86','ziegel+riss'],
  ['steing','Gemeißelter Stein|Chiseled Stone','#8f8a86','relief'],['steinp','Polierter Stein|Polished Stone','#9a9591','poliert'],['steins','Steinsäule|Stone Pillar','#8f8a86','saeule'],['steinf','Steinfliesen|Stone Tiles','#8f8a86','fliesen'],['schieferb','Bruchschiefer|Cobbled Slate','#575466','bruch'],
  ['schieferp','Polierter Schiefer|Polished Slate','#575466','poliert'],['schieferz','Schieferziegel|Slate Bricks','#575466','ziegel'],['schieferr','Rissige Schieferziegel|Cracked Slate Bricks','#575466','ziegel+riss'],['schieferf','Schieferfliesen|Slate Tiles','#4c495a','fliesen'],['schiefers','Schiefersäule|Slate Pillar','#575466','saeule'],['schieferg','Gemeißelter Schiefer|Chiseled Slate','#575466','relief']])b(k,s,{...stein,c,t:[p,c]});

/* Erze in Stein und Schiefer, Beute siehe unten */
const ERZE=[['kohle','Kohle','Coal','#2b2a35',1],['eisen','Eisen','Iron','#d8966a',2],['kupfer','Kupfer','Copper','#d2734a',2],['gold','Gold','Gold','#f4c93c',3],['redstone','Redstone','Redstone','#d8231f',3],['lapis','Lapislazuli','Lapis Lazuli','#2c50c0',2],['smaragd','Smaragd','Emerald','#25c35c',3],['diamant','Diamant','Diamond','#62e6e0',3]];
for(const[k,n,e,c,s]of ERZE){if(s>1&&k!=='eisen')b(k+'erz',n+'erz|'+e+' Ore',{...stein,h:1.5,s,c,t:['erz','stein',c],l:k==='redstone'?3:0});b(k+'erzT','Schiefer-'+n+'erz|Slate '+e+' Ore',{...stein,h:1.8,s,c,t:['erz','schiefer',c],l:k==='redstone'?3:0})}
b('quarzerz','Netherquarzerz|Nether Quartz Ore',{...stein,h:1,s:2,c:'#ede6de',t:['erz','netherrack','#f2ece4']});b('nethergold','Nethergolderz|Nether Gold Ore',{...stein,h:1,s:2,c:'#f4c93c',t:['erz','netherrack','#f4c93c']});b('schrott','Antiker Schrott|Ancient Debris',{...stein,h:4,s:4,c:'#6b4a3f',t:['schrott','#6b4a3f']});
for(const[k,s,c,p]of[['kohleb','Kohleblock|Block of Coal','#24232c','metall'],['eisenb','Eisenblock|Block of Iron','#d9d9d9','metall'],['kupferb','Kupferblock|Block of Copper','#c86c48','metall'],['goldb','Goldblock|Block of Gold','#f7cf45','metall'],['redstoneb','Redstoneblock|Block of Redstone','#b51a12','metall'],['lapisb','Lapislazuliblock|Block of Lapis Lazuli','#2747a8','metall'],
  ['smaragdb','Smaragdblock|Block of Emerald','#2fca62','juwel'],['diamantb','Diamantblock|Block of Diamond','#6de8e2','juwel'],['netheritb','Netheritblock|Block of Netherite','#443c40','metall'],['amethystb','Amethystblock|Block of Amethyst','#8f62c8','kristallin'],['kristallb','Kristallblock|Crystal Block','#45dccb','kristallin'],
  ['rohkupfer','Angelaufenes Kupfer|Exposed Copper','#a67a5f','metall'],['gruenkupfer','Verwittertes Kupfer|Weathered Copper','#6a9670','metall'],['altkupfer','Oxidiertes Kupfer|Oxidized Copper','#4fa68a','metall'],['kupferf','Kupferfliesen|Copper Tiles','#c86c48','fliesen'],['altkupferf','Oxidierte Kupferfliesen|Oxidized Copper Tiles','#4fa68a','fliesen'],['goldz','Goldziegel|Gold Bricks','#f0c23c','ziegel'],['eisenf','Eisenplatten|Iron Plates','#bfc3c6','platten']])
  b(k,s,{...stein,h:1.6,s:2,c,t:[p,c],l:p==='kristallin'?5:0,k:'schatz'});

/* Böden */
for(const[k,s,c,p,o]of[['gras','Grasblock|Grass Block','#6cae3e','gras'],['schneegras','Verschneiter Grasblock|Snowy Grass Block','#eef6fa','gras'],['podsol','Podsol|Podzol','#7a5327','gras'],['myzel','Myzel|Mycelium','#8a7a86','gras'],['savannengras','Savannengras|Savanna Grass Block','#b3a94a','gras'],['dschungelgras','Dschungelgras|Jungle Grass Block','#3fa52c','gras'],
  ['grob','Grobe Erde|Coarse Dirt','#75502f','erde'],['wurzelerde','Wurzelerde|Rooted Dirt','#82583a','erde'],['schlamm','Schlamm|Mud','#4a4248','erde'],['ton','Ton|Clay','#9ea4b0','glatt'],['sand','Sand|Sand','#e0cf9a','sand',{rutsch:1}],['rotsand','Roter Sand|Red Sand','#bd6a2f','sand',{rutsch:1}],['kies','Kies|Gravel','#857f7c','kies',{rutsch:1}],
  ['schnee','Schneeblock|Snow Block','#f2f8fb','glatt'],['moos','Moosblock|Moss Block','#5f7a2e','moos'],['seelensand','Seelensand|Soul Sand','#52402f','seele'],['seelenerde','Seelenerde|Soul Soil','#4b3a2c','erde'],['karmin','Karmesin-Nezel|Crimson Nylium','#a01f28','nezel'],['wirrn','Wirr-Nezel|Warped Nylium','#1f8f82','nezel'],['sculk','Sculk|Sculk','#0d2a33','sculk',{l:2}],['weg','Trampelpfad|Dirt Path','#9a7a45','gras']])
  b(k,s,{...boden,c,t:[p,c],...o});
B[ID.gras].d=B[ID.schneegras].d=B[ID.podsol].d=B[ID.myzel].d=B[ID.savannengras].d=B[ID.dschungelgras].d=B[ID.weg].d=2;
for(const[k,s,c,o]of[['eis','Eis|Ice','#9cc4f5',{klar:1,h:.4}],['packeis','Packeis|Packed Ice','#8ab2ea',{}],['blaueis','Blaueis|Blue Ice','#6d9ff0',{}]])b(k,s,{w:'p',h:.7,c,t:['eis',c],...o});
b('magma','Magmablock|Magma Block',{...stein,h:.7,l:6,c:'#c84a12',t:['magma']});b('wasser','Wasser|Water',{h:1e9,soft:1,klar:1,fl:1,nie:1,c:'#2f6fd0',t:['wasser']});b('lava','Lava|Lava',{h:1e9,soft:1,klar:1,fl:1,nie:1,l:15,c:'#f0701a',t:['lava']});
b('knochen','Knochenblock|Bone Block',{...stein,c:'#e2dcc3',t:['saeule','#e2dcc3']});b('terrakotta','Terrakotta|Terracotta',{...stein,h:.9,c:'#985e43',t:['terra','#985e43']});

/* Pflanzen: Bild kreuz mit Blüte, Stiel und Form */
for(const[k,s,c,f]of[['mohn','Mohn|Poppy','#d8322a','bluete'],['loewenzahn','Löwenzahn|Dandelion','#f6d02f','bluete'],['kornblume','Kornblume|Cornflower','#4a6fe0','bluete'],['orchidee','Blaue Orchidee|Blue Orchid','#3fb8e8','glocke'],['zierlauch','Zierlauch|Allium','#b878e0','kugel'],['margerite','Margerite|Oxeye Daisy','#f4f4ee','stern'],['tulpeRot','Rote Tulpe|Red Tulip','#d43a2c','tulpe'],['tulpeOrange','Orange Tulpe|Orange Tulip','#ee7f2a','tulpe'],
  ['tulpeWeiss','Weiße Tulpe|White Tulip','#eef0ea','tulpe'],['tulpeRosa','Rosa Tulpe|Pink Tulip','#f09ac0','tulpe'],['maigloeckchen','Maiglöckchen|Lily of the Valley','#fbfbf6','glocke'],['schattenrose','Schattenrose|Shadow Rose','#2a2430','bluete'],['sonnenblume','Sonnenblume|Sunflower','#f8c52c','gross'],['flieder','Flieder|Lilac','#cf9adf','rispe'],['rosenstrauch','Rosenstrauch|Rose Bush','#cf2a2a','strauch'],['pfingstrose','Pfingstrose|Peony','#eeb4dc','strauch'],
  ['lavendel','Lavendel|Lavender','#8a6fd8','rispe'],['enzian','Enzian|Gentian','#2f45c8','glocke'],['hochgras','Hohes Gras|Tall Grass','#6cae3e','gras'],['trockengras','Trockenes Gras|Dry Grass','#b8a850','gras'],['farn','Farn|Fern','#4e8a3a','farn'],['busch','Toter Busch|Dead Bush','#8a6236','ast'],['pilzBraun','Brauner Pilz|Brown Mushroom','#9a7654','pilz'],['pilzRot','Roter Pilz|Red Mushroom','#d3302a','pilz'],
  ['pilzKarmin','Karmesinpilz|Crimson Fungus','#c02030','pilz'],['pilzWirr','Wirrpilz|Warped Fungus','#1fb0a0','pilz'],['rohr','Zuckerrohr|Sugar Cane','#8fc25a','rohr'],['beeren','Beerenbusch|Berry Bush','#c8283c','strauch'],['weizenJung','Junger Weizen|Young Wheat','#7fb03f','halm'],['weizenReif','Reifer Weizen|Ripe Wheat','#dcb84a','halm'],['flechte','Leuchtflechte|Glow Lichen','#7fd0b8','flechte'],['stalagmit','Spitzer Tropfstein|Pointed Dripstone','#9a7a68','zapfen'],
  ['eiszapfen','Eiszapfen|Icicle','#b8dcf8','zapfen'],['knospe','Amethystknospe|Amethyst Bud','#b88af0','knospe'],['leuchtbeere','Leuchtbeeren|Glow Berries','#f8b03c','ranke'],['wurzel','Karmesinwurzeln|Crimson Roots','#b02a3a','gras'],['wirrwurzel','Wirrwurzeln|Warped Roots','#1fa595','gras'],['seegras','Seegras|Seagrass','#3f9a4a','gras'],['tang','Seetang|Kelp','#4f7f2c','rohr'],['seerose','Seerose|Lily Pad','#3f8f3a','flach']])
  b(k,s,{...pfl,c,t:['pflanze',c,f],k:'pflanze'});
for(const[k,l]of[['flechte',7],['knospe',5],['leuchtbeere',11]])B[ID[k]].l=l;for(const k of['flechte','leuchtbeere','eiszapfen'])B[ID[k]].boden=0;B[ID.seegras].nass=B[ID.tang].nass=1; // nass: steht im Wasser und hinterlässt welches
for(const[k,s,c,f,o]of[['kaktus','Kaktus|Cactus','#4f8a30','kaktus',{h:.4,stich:1}],['kuerbis','Kürbis|Pumpkin','#de7f1e','kuerbis'],['laternenk','Kürbislaterne|Jack o’Lantern','#de7f1e','kuerbis+licht',{l:15}],['melone','Melone|Melon','#6f9f2c','melone'],['heu','Heuballen|Hay Bale','#d4b040','heu'],['pilzb','Brauner Pilzblock|Brown Mushroom Block','#94704f','pilzhut',{kappe:1}],['pilzr','Roter Pilzblock|Red Mushroom Block','#c62d28','pilzhut',{kappe:1}],['pilzs','Pilzstiel|Mushroom Stem','#d8d2c4','stiel',{stamm:1}],
  ['leuchtpilz','Leuchtpilz|Shroomlight','#f09a48','schwammig',{l:15}],['schwamm','Schwamm|Sponge','#d0cc50','schwammig'],['koralle1','Hirnkoralle|Brain Coral Block','#d85fa8','koralle'],['koralle2','Blasenkoralle|Bubble Coral Block','#a02aa0','koralle'],['koralle3','Feuerkoralle|Fire Coral Block','#b82a34','koralle'],['koralle4','Geweihkoralle|Horn Coral Block','#d8c23c','koralle'],['koralle5','Orgelkoralle|Tube Coral Block','#3458d0','koralle']])
  b(k,s,{w:'a',h:.5,c,t:[f,c],k:'pflanze',...o});
for(const[i,s,c]of[[1,'Hirnkorallenfächer|Brain Coral Fan','#e070b8'],[2,'Blasenkorallenfächer|Bubble Coral Fan','#b03cb0'],[3,'Feuerkorallenfächer|Fire Coral Fan','#cc3a42'],[4,'Geweihkorallenfächer|Horn Coral Fan','#e8d24c'],[5,'Orgelkorallenfächer|Tube Coral Fan','#4a70e0']])b('faecher'+i,s,{...pfl,c,t:['pflanze',c,'faecher'],k:'pflanze',nass:1});

/* Nützliches und Schmuck */
for(const[k,s,o]of[['werkbank','Werkbank|Crafting Table',{w:'a',c:'#a9753f',st:1}],['ofen','Ofen|Furnace',{...stein,c:'#6f6b69',l:6,st:1}],['amboss','Amboss|Anvil',{...stein,h:1.6,c:'#45464c',klar:1,st:1}],['bett','Bett|Bed',{soft:1,klar:1,c:'#b0302a'}],['truhe','Schatztruhe|Treasure Chest',{w:'a',c:'#a06a2c',nie:1}],['regal','Bücherregal|Bookshelf',{w:'a',c:'#a9753f'}],
  ['leiter','Leiter|Ladder',{w:'a',soft:1,klar:1,h:.2,c:'#a9753f'}],['tnt','TNT|TNT',{h:.1,c:'#d23a2a'}],['tuer','Holztür|Wooden Door',{w:'a',tor:1,c:'#a9753f'}],['eisentuer','Eisentür|Iron Door',{w:'p',s:1,tor:1,c:'#cfd3d6'}],['fass','Fass|Barrel',{w:'a',c:'#8a6236'}],['topf','Blumentopf|Flower Pot',{soft:1,boden:1,h:.1,c:'#a5583a'}],
  ['schleimb','Schleimblock|Slime Block',{h:.2,klar:1,feder:1,c:'#7bc864'}],['honig','Honigblock|Honey Block',{h:.2,klar:1,c:'#f0a52c'}],['netz','Spinnennetz|Cobweb',{soft:1,klar:1,h:.6,zaeh:1,c:'#e6e8ea'}],['gitter','Eisengitter|Iron Bars',{w:'p',s:1,tor:1,klar:1,c:'#8f9396'}],['kette','Kette|Chain',{soft:1,klar:1,h:.3,c:'#4a4f5c'}],['altar','Wächteraltar|Warden Altar',{...stein,h:1.6,l:8,c:'#22c0c8'}],['leuchtfeuer','Leuchtfeuer|Beacon',{h:1,l:15,klar:1,c:'#8ff5ea'}],
  ['strohdach','Strohdach|Thatched Roof',{w:'a',c:'#c9a23e'}],['ziegeldach','Ziegeldach|Clay Roof',{...stein,c:'#a8482c'}],['schieferdach','Schieferdach|Slate Roof',{...stein,c:'#474457'}],['holzdach','Schindeldach|Shingle Roof',{w:'a',c:'#7d5632'}]])b(k,s,{...nutz,t:[k],...o,k:'nutz'});
for(const[k,s,c,l,o]of[['laterne','Laterne|Lantern','#ffb84a',15,{soft:1}],['seelenlaterne','Seelenlaterne|Soul Lantern','#5fe6ea',11,{soft:1}],['seelenfackel','Seelenfackel|Soul Torch','#5fe6ea',11,{soft:1,boden:1}],['feuer','Lagerfeuer|Campfire','#ff9a2a',15,{soft:1,boden:1,heiss:1}],['leuchtstein','Leuchtstein|Glowstone','#f8d078',15,{}],['seelampe','Seelaterne|Sea Lantern','#cfe8e0',15,{}],['froschA','Ockerfroschlicht|Ochre Froglight','#f8e6a0',15,{}],
  ['froschG','Grünes Froschlicht|Verdant Froglight','#d2f0cc',15,{}],['froschP','Perlfroschlicht|Pearlescent Froglight','#f0d8ee',15,{}],['endstab','Endstab|End Rod','#f6f0e4',14,{soft:1}],['redlampe','Redstonelampe|Redstone Lamp','#e8a05c',15,{}]])b(k,s,{h:.3,c,l,klar:o.soft,t:[{froschA:'frosch',froschG:'frosch',froschP:'frosch'}[k]||k,c],k:'licht',...o});
for(const[k,s,c,p,o]of[['glas','Glas|Glass','#dff2f6','glas',{klar:1,h:.25,k:'stein'}],['dunkelglas','Getöntes Glas|Tinted Glass','#2c2436','glas',{h:.25,k:'stein'}],['backstein','Backsteine|Bricks','#9a4f3c','ziegel'],['schlammz','Schlammziegel|Mud Bricks','#8c6b50','ziegel'],['netherz','Netherziegel|Nether Bricks','#33191e','ziegel'],['rotnetherz','Rote Netherziegel|Red Nether Bricks','#5a1015','ziegel'],['obsidian','Obsidian|Obsidian','#1c1230','obsidian',{h:4,s:4}],['weinobsidian','Weinender Obsidian|Crying Obsidian','#2a1050','obsidian+wein',{h:4,s:4,l:10}],
  ['purpur','Purpurblock|Purpur Block','#a87aa8','fliesen'],['purpurs','Purpursäule|Purpur Pillar','#ac80ac','saeule'],['endz','Endziegel|End Bricks','#dfe2a8','ziegel'],['mosaik','Mosaik|Mosaic','#2f8f98','mosaik'],['schachbrett','Schachbrettboden|Checkered Floor','#ece7e2','schach'],['papierwand','Papierwand|Paper Wall','#efe6d0','papier',{w:'a',s:0,klar:1,h:.3}],['bambus','Bambusblock|Bamboo Block','#c2b44c','bambus',{w:'a',s:0}],['kork','Kork|Cork','#b98a5a','schwammig',{w:'a',s:0}]])
  b(k,s,{...stein,c,t:[p,c],...o});
const ANZ=B.length,QUARZ=ID.quarz; // den Gegenstand Quarz gibt es auch, ID.quarz meint ab hier ihn

/* ---------- Gegenstände, die kein Block sind ---------- */
const IT=1000;let naechstes=IT;
const it=(k,s,p,c,o)=>{ID[k]=naechstes;B[naechstes++]=setzN({c,t:[p,c],item:1,k:'zeug',...o},s)};
for(const[k,s,p,c,o]of[['kohle','Kohle|Coal','brocken','#2b2a35'],['stock','Stock|Stick','stock','#8f6034'],['eisen','Eisenbarren|Iron Ingot','barren','#dcdcdc'],['kupfer','Kupferbarren|Copper Ingot','barren','#d87a50'],['gold','Goldbarren|Gold Ingot','barren','#f9d14a'],['netherit','Netheritbarren|Netherite Ingot','barren','#5a4f54'],['diamant','Diamant|Diamond','juwel','#62e6e0'],['smaragd','Smaragd|Emerald','juwel','#25c35c'],['lapis','Lapislazuli|Lapis Lazuli','brocken','#2c50c0'],['redstone','Redstone|Redstone','staub','#d8231f'],
  ['quarz','Netherquarz|Nether Quartz','juwel','#f2ece4'],['amethyst','Amethystsplitter|Amethyst Shard','juwel','#b88af0'],['faden','Faden|String','faden','#e8eaec'],['leder','Leder|Leather','leder','#a5633a'],['feder','Feder|Feather','feder','#f2f2f2'],['knochenI','Knochen|Bone','knochen','#ebe6d2'],['pulver','Schwarzpulver|Gunpowder','staub','#5a5a5e'],['schleimball','Schleimball|Slimeball','ball','#7bc864'],['perle','Enderperle|Ender Pearl','ball','#1f6f66'],['rute','Lohenrute|Blaze Rod','stock','#f8b02c'],
  ['magmacreme','Magmacreme|Magma Cream','ball','#e8882c'],['stern','Wächterstern|Warden Star','stern','#8ff5ea'],['tonball','Tonklumpen|Clay Ball','ball','#a3a9b6'],['ziegelI','Ziegel|Brick','barren','#a8553f'],['papier','Papier|Paper','blatt','#f0eee4'],['buch','Buch|Book','buch','#8a3b2a'],['samen','Weizensamen|Wheat Seeds','samen','#8fb04a',{pflanzt:'weizenJung'}],['weizen','Weizen|Wheat','aehre','#dcb84a'],['wabe','Honigwabe|Honeycomb','wabe','#f0a52c'],['glutstaub','Leuchtsteinstaub|Glowstone Dust','staub','#f8d078'],
  ['fleisch','Rohes Fleisch|Raw Meat','fleisch','#e0605a',{iss:1}],['steak','Steak|Steak','fleisch','#8a4a2a',{iss:4}],['fisch','Roher Fisch|Raw Fish','fisch','#8fb0c8',{iss:1}],['bratfisch','Bratfisch|Cooked Fish','fisch','#c89a5a',{iss:3}],['apfel','Apfel|Apple','apfel','#d8302a',{iss:2}],['goldapfel','Goldapfel|Golden Apple','apfel','#f9d14a',{iss:10}],['beere','Süßbeeren|Sweet Berries','beere','#c8283c',{iss:1,pflanzt:'beeren'}],['scheibe','Melonenscheibe|Melon Slice','scheibe','#e04a3c',{iss:1}],['brot','Brot|Bread','brot','#c8903c',{iss:3}],
  ['suppe','Pilzsuppe|Mushroom Stew','suppe','#b87a4a',{iss:4}],['kuchen','Kürbiskuchen|Pumpkin Pie','kuchen','#e09a4a',{iss:5}],['mehl','Knochenmehl|Bone Meal','staub','#f4f4ee',{duengt:1}],['tinte','Tintenbeutel|Ink Sac','ball','#23242a']])it(k,s,p,c,o);
FARBE.forEach(([f,e,c,q],i)=>it(i?'farbe'+i:'farbe',f+(q?'er':'')+' Farbstoff|'+e+' Dye','staub',c));

/* Was ein Block hergibt */
const beuteVon=(k,...d)=>{B[ID[k]].d=d};
beuteVon('kohleerz','kohle');beuteVon('kohleerzT','kohle');beuteVon('eisenerzT','eisenerz');beuteVon('kupfererzT','kupfererz');beuteVon('golderzT','golderz');beuteVon('redstoneerz','redstone',4);beuteVon('redstoneerzT','redstone',4);beuteVon('lapiserz','lapis',5);beuteVon('lapiserzT','lapis',5);beuteVon('smaragderz','smaragd');beuteVon('smaragderzT','smaragd');beuteVon('diamanterz','diamant');beuteVon('diamanterzT','diamant');
beuteVon('quarzerz','quarz',2);beuteVon('nethergold','golderz');beuteVon('melone','scheibe',4);beuteVon('beeren','beere',3);beuteVon('knospe','amethyst',2);beuteVon('leuchtstein','glutstaub',3);beuteVon('netz','faden',2);beuteVon('karmin','netherrack');beuteVon('wirrn','netherrack');beuteVon('weizenJung','samen');beuteVon('weizenReif','weizen',2);
const zuNr=k=>typeof k==='string'?ID[k]:k;for(const x of B)if(x&&Array.isArray(x.d))x.d=[zuNr(x.d[0]),x.d[1]||1];
/* Liste [[Nummer, Anzahl], …]. Aus Laub fallen manchmal Setzlinge, Äpfel und Stämme, aus Gras Samen. */
function beute(n){const x=B[n],r=Math.random();if(n===ID.truhe)return schatz();if(n===ID.fels||x.fl)return[];if(x.holz)return r<.07?[[x.keim,1]]:r<.11?[[ID.apfel,1]]:r<.16?[[x.holz,1]]:r<.6?[[n,1]]:[];if(n===ID.hochgras||n===ID.trockengras)return r<.45?[[ID.samen,1]]:[[n,1]];if(n===ID.weizenReif)return[[ID.weizen,2],[ID.samen,1+(r*2|0)]];if(n===ID.kies&&r<.12)return[[ID.kohle,1]];
  return x.d===undefined?[[n,1]]:x.d===0?[]:Array.isArray(x.d)?[x.d]:[[x.d,1]]}
const LOOT=['brot',3,'apfel',2,'eisen',3,'gold',2,'faden',4,'knochenI',4,'buch',2,'samen',4,'kohle',6,'pulver',3,'lapis',5,'redstone',6,'fackel',8,'leder',3],LOOT2=['diamant',2,'smaragd',2,'gold',5,'goldapfel',1,'perle',1,'amethyst',5,'eisen',6,'kristall',1,'tnt',2,'netheritS',1];
function schatz(){const l=[];for(let i=0;i<4;i++){const T=i===3||Math.random()<.2?LOOT2:LOOT,j=2*Math.floor(Math.random()*T.length/2),n=T[j]==='netheritS'?ID.schrott:ID[T[j]];l.push([n,1+Math.floor(Math.random()*T[j+1])])}return l}

/* ---------- Werkzeug und Rezepte ---------- */
/* Werkzeug hat Stufen und geht nicht kaputt. 1 Holz oder Leder, 2 Stein oder Kupfer, 3 Eisen, 4 Diamant, 5 Netherit */
const WZ=[['pick','spitzhacke','Pickaxe'],['axt','axt','Axe'],['schaufel','schaufel','Shovel'],['schwert','schwert','Sword'],['ruest','rüstung','Armor']],STUFE=[['Holz','Wooden'],['Stein','Stone'],['Eisen','Iron'],['Diamant','Diamond'],['Netherit','Netherite']],SP=[1,1,1.9,3.3,4.8,6.5],HAUT=[1,2,3,4.5,6.5,9];
const wzName=(k,s)=>{const i=WZ.findIndex(q=>q[0]===k),[a,e]=k==='ruest'&&s<3?[['Leder','Leather'],['Kupfer','Copper']][s-1]:STUFE[s-1];return[a+WZ[i][1],e+' '+WZ[i][2]]};
/* Gruppen: eine Zutat, für die mehrere Blöcke gehen */
const GR={'-1':setzN({ids:BRETT},'beliebige Bretter|any planks'),'-2':setzN({ids:[...STAMM,...SCHAEL]},'beliebige Stämme|any logs'),'-3':setzN({ids:FARBE.map((_,i)=>ID.wolle+i)},'beliebige Wolle|any wool'),'-4':setzN({ids:[ID.stein,ID.bruch,ID.schiefer,ID.schieferb,ID.granit,ID.diorit,ID.andesit,ID.tuff,ID.basalt,ID.schwarzstein]},'beliebiger Stein|any stone'),'-5':setzN({ids:FARBE.map((_,i)=>ID.kerze+i)},'beliebige Kerze|any candle')},H=-1,L=-2,WO=-3,ST=-4,KE=-5;
const REZ=[],HAND=0,WERK=ID.werkbank,OFEN=ID.ofen,AMB=ID.amboss,rz=(e,n,z,o=WERK,k)=>{const l=[];for(let i=0;i<z.length;i+=2)l.push([zuNr(z[i]),z[i+1]]);e=zuNr(e);REZ.push({e,n,z:l,o,k:k||B[e].k})};
const wz=(k,s,z,o=WERK)=>{const l=[];for(let i=0;i<z.length;i+=2)l.push([zuNr(z[i]),z[i+1]]);const[n,en]=wzName(k,s);REZ.push({w:k,s,n:1,z:l,o,k:'werkzeug',name:n,en})};
rz(WERK,1,[H,4],HAND);for(let i=0;i<HOLZ.length;i++)rz(BRETT[i],4,[STAMM[i],1],HAND);rz('stock',4,[H,2],HAND);rz('fackel',4,['kohle',1,'stock',1],HAND);
for(const[s,m,o]of[[1,H,WERK],[2,ST,WERK],[3,'eisen',WERK],[4,'diamant',AMB]]){wz('pick',s,[m,s===3?4:3,'stock',2],o);wz('axt',s,[m,3,'stock',2],o);wz('schaufel',s,[m,1,'stock',2],o);wz('schwert',s,[m,2,'stock',1],o)}
wz('ruest',1,['leder',8]);wz('ruest',2,['kupfer',12]);wz('ruest',3,['eisen',16]);wz('ruest',4,['diamant',16],AMB);for(const[k]of WZ)wz(k,5,['netherit',k==='ruest'?4:1,'diamant',2],AMB);
rz(OFEN,1,[ST,8]);rz(AMB,1,['eisen',8,ST,4]);rz('netherit',1,['schrott',4,'gold',4],OFEN);
/* Ofen: immer ein Schub, eine Kohle als Brennstoff */
for(const[a,z,n]of[['eisen','eisenerz',4],['kupfer','kupfererz',4],['gold','golderz',4],['glas','sand',4],['glas','rotsand',4],['terrakotta','ton',4],['steak','fleisch',4],['bratfisch','fisch',4],['ziegelI','tonball',4],['steinp','bruch',4],['farbe9','kaktus',2],['rissz','steinz',4],['schieferr','schieferz',4],['schieferp','schieferb',4],['schwamm','seegras',4]])rz(a,n,[z,n,'kohle',1],OFEN);
rz('kohle',3,[L,4],OFEN);rz('brot',2,['weizen',4,'kohle',1],OFEN);rz('kuchen',1,['kuerbis',1,'weizen',2,'rohr',1],OFEN);rz('suppe',1,['pilzRot',1,'pilzBraun',1],HAND);rz('goldapfel',1,['apfel',1,'gold',4]);rz('heu',1,['weizen',6]);rz('weizen',6,['heu',1],HAND);rz('melone',1,['scheibe',6]);
FARBE.forEach((_,i)=>rz(ID.glasur+i,4,[ID.terra+i,4,'kohle',1],OFEN));
/* Farbstoffe aus Pflanzen und gemischt */
for(const[i,...l]of[[0,'maigloeckchen','mehl'],[1,'margerite','tulpeWeiss'],[3,'tinte','schattenrose','kohle'],[4,'pilzBraun','busch'],[5,'mohn','tulpeRot','rosenstrauch','beere'],[6,'tulpeOrange'],[7,'loewenzahn','sonnenblume'],[11,'orchidee'],[12,'kornblume','lapis','enzian'],[13,'lavendel'],[14,'zierlauch','flieder'],[15,'tulpeRosa','pfingstrose']])for(const z of l)rz(ID.farbe+i,2,[z,1],HAND);
for(const[i,a,c]of[[2,3,0],[1,2,0],[6,5,7],[8,9,0],[10,12,9],[11,12,0],[13,12,5],[14,13,15],[15,5,0]])rz(ID.farbe+i,2,[ID.farbe+a,1,ID.farbe+c,1],HAND);rz('mehl',3,['knochenI',1],HAND);
FARBE.forEach((_,i)=>{const f=ID.farbe+i;rz(ID.wolle+i,8,[WO,8,f,1]);rz(ID.beton+i,8,['sand',4,'kies',4,f,1]);rz(ID.terra+i,8,['terrakotta',8,f,1]);rz(ID.buntglas+i,8,['glas',8,f,1]);rz(ID.lampe+i,4,[ID.buntglas+i,4,'leuchtstein',1]);rz(ID.bunt+i,8,['backstein',8,f,1]);rz(ID.kerze+i,4,[KE,4,f,1])});rz(ID.wolle,1,['faden',4],HAND);rz(ID.kerze,4,['wabe',1,'faden',1],HAND);
HOLZ.forEach((_,i)=>{rz(SCHAEL[i],1,[STAMM[i],1],HAND);rz(PARKETT[i],4,[BRETT[i],4]);rz(FACH[i],4,[BRETT[i],2,'stock',4]);rz(ZAUN[i],4,[BRETT[i],3,'stock',2])});
for(const[n]of FELS){const k=n.toLowerCase(),b0=k==='quarz'?QUARZ:k;rz(k+'_p',4,[b0,4]);rz(k+'_z',4,[b0,4]);rz(k+'_f',4,[k+'_p',4]);rz(k+'_s',2,[b0,2]);rz(k+'_g',1,[k+'_z',1])}
for(const[a,z,n]of[['bruch','stein',1],['steinz','stein',4],['steinf','steinp',4],['steins','stein',2],['steing','steinz',1],['schieferb','schiefer',1],['schieferz','schiefer',4],['schieferf','schieferp',4],['schiefers','schiefer',2],['schieferg','schieferz',1]])rz(a,n,[z,n]);rz('moosbruch',4,['bruch',4,'moos',1]);rz('moosz',4,['steinz',4,'moos',1]);rz('moos',2,[ID.hochgras,4],HAND);
for(const[k,m]of[['kohleb','kohle'],['eisenb','eisen'],['kupferb','kupfer'],['goldb','gold'],['redstoneb','redstone'],['lapisb','lapis'],['smaragdb','smaragd'],['diamantb','diamant'],['netheritb','netherit'],['amethystb','amethyst'],['kristallb','kristall']]){rz(k,1,[m,9]);rz(m,9,[k,1],HAND)}
rz('rohkupfer',4,['kupferb',4]);rz('gruenkupfer',4,['rohkupfer',4]);rz('altkupfer',4,['gruenkupfer',4]);rz('kupferf',4,['kupferb',4]);rz('altkupferf',4,['altkupfer',4]);rz('goldz',4,['goldb',4]);rz('eisenf',4,['eisenb',1]);
rz('laubboden',2,['erde',2,'laub',1],HAND);rz('gras',2,['erde',2,'hochgras',1],HAND);rz('schneegras',2,['gras',2,'schnee',1],HAND);rz('podsol',2,['erde',2,'farn',1],HAND);rz('myzel',2,['erde',2,'pilzBraun',1],HAND);rz('savannengras',2,['erde',2,'trockengras',1],HAND);rz('dschungelgras',2,['gras',2,'farn',1],HAND);rz('karmin',2,['netherrack',2,'pilzKarmin',1],HAND);rz('wirrn',2,['netherrack',2,'pilzWirr',1],HAND);rz('sandstein',1,['sand',4]);rz('rotsandstein',1,['rotsand',4]);
rz('grob',4,['erde',2,'kies',2],HAND);rz('wurzelerde',2,['erde',2,'stock',1],HAND);rz('weg',2,['erde',2],HAND);rz('schlammz',4,['schlamm',4,'weizen',1]);rz('schlamm',4,['erde',4,'tonball',1],HAND);rz('tonball',4,['ton',1],HAND);rz('ton',1,['tonball',4],HAND);rz('backstein',1,['ziegelI',4]);rz('netherz',4,['netherrack',4,'kohle',1],OFEN);rz('rotnetherz',4,['netherz',4,'pilzKarmin',1]);
rz('schnee',4,['eis',1],HAND);rz('packeis',1,['eis',4]);rz('blaueis',1,['packeis',4]);rz('magma',1,['magmacreme',4]);rz('seelenerde',1,['seelensand',1],HAND);rz('knochen',1,['mehl',9]);rz(QUARZ,1,['quarz',4]);
rz('bett',1,[WO,3,H,3]);rz('regal',1,[H,6,'buch',3]);rz('papier',3,['rohr',3],HAND);rz('buch',1,['papier',3,'leder',1],HAND);rz('leiter',3,['stock',7]);rz('tnt',1,['pulver',5,'sand',4]);rz('tuer',2,[H,6]);rz('eisentuer',2,['eisen',6]);rz('fass',1,[H,7]);rz('topf',1,['ziegelI',3]);rz('schleimb',1,['schleimball',9]);rz('schleimball',9,['schleimb',1],HAND);rz('honig',1,['wabe',4]);rz('gitter',8,['eisen',3]);rz('kette',2,['eisen',1]);rz('netz',1,['faden',5]);
rz('altar',1,['perle',2,'rute',2,'obsidian',4,'diamant',2],AMB);rz('leuchtfeuer',1,['stern',1,'glas',5,'obsidian',3],AMB);rz('strohdach',4,['weizen',4]);rz('ziegeldach',4,['ziegelI',4]);rz('schieferdach',4,['schiefer',4]);rz('holzdach',4,[H,4]);
rz('laternenk',1,['kuerbis',1,'fackel',1],HAND);rz('laterne',1,['eisen',1,'fackel',1]);rz('seelenfackel',4,['kohle',1,'stock',1,'seelensand',1],HAND);rz('seelenlaterne',1,['eisen',1,'seelenfackel',1]);rz('feuer',1,['stock',3,'kohle',1,L,3]);rz('leuchtstein',1,['glutstaub',4]);rz('seelampe',2,['prismarin',4,'leuchtstein',1]);rz('froschA',1,['schleimball',1,'leuchtstein',1]);rz('froschG',1,['froschA',1,'hochgras',1]);rz('froschP',1,['froschA',1,'magmacreme',1]);rz('endstab',4,['rute',1,'endstein',1]);rz('redlampe',1,['redstone',4,'leuchtstein',1]);
rz('dunkelglas',2,['glas',4,'amethyst',4]);rz('weinobsidian',1,['obsidian',1,'perle',1]);rz('purpur',4,['endstein',4,ID.farbe+13,1]);rz('purpurs',2,['purpur',2]);rz('endz',4,['endstein_p',4]);rz('mosaik',4,['prismarin',2,'marmor',2]);rz('schachbrett',4,['marmor',2,'schwarzstein',2]);rz('papierwand',4,['papier',4,'stock',4]);rz('bambus',2,['rohr',6]);rz('kork',4,[STAMM[1],2]);
rz('schieferp',4,['schiefer',4]);rz('steinp',4,['stein',4]);

/* ---------- Tiere und Monster ----------
   hp Leben, w/h halbe Breite und Höhe, v Tempo, dmg Schaden, art Bewegung, feind 1 immer, 2 nur gereizt, wo Ort, bi Landschaften (leer: überall), d Beute [was, höchstens], g Gewicht beim Auswürfeln, m Nummer in der Sammlung */
const MOB={};let mobNr=0;const mob=(k,s,o)=>{MOB[k]=setzN({w:.38,h:.9,v:2.2,dmg:0,art:'lauf',g:3,m:o.gesch?-1:mobNr++,...o},s)};
const WIESE=[0,1,2,3,4,16,17],KALT=[10,11,12];
mob('schleim','Schleimwürfel|Slime',{hp:3,h:.72,v:3.1,dmg:1,art:'huepf',feind:1,wo:'hoehle',g:6,d:['schleimball',2,'kohle',1]});
mob('schaf','Schaf|Sheep',{hp:4,h:.95,v:1.4,wo:'wiese',bi:WIESE,g:5,d:['wolle',2,'fleisch',1]});mob('kuh','Kuh|Cow',{hp:5,w:.5,h:1.1,v:1.3,wo:'wiese',bi:[...WIESE,7],g:4,d:['leder',2,'fleisch',2]});mob('schwein','Schwein|Pig',{hp:4,h:.8,v:1.5,wo:'wiese',bi:[...WIESE,5],g:4,d:['fleisch',3]});mob('huhn','Huhn|Chicken',{hp:2,w:.25,h:.65,v:1.6,wo:'wiese',bi:[...WIESE,5,6],g:4,d:['feder',2,'fleisch',1]});
mob('hase','Hase|Rabbit',{hp:2,w:.22,h:.5,v:3.4,art:'huepf',wo:'wiese',bi:[0,1,8,10,11,17],d:['leder',1,'fleisch',1]});mob('fuchs','Fuchs|Fox',{hp:4,h:.6,v:3,wo:'wiese',bi:[0,10,11],g:2,d:['beere',2]});mob('ziege','Bergziege|Mountain Goat',{hp:5,h:1.1,v:2.4,wo:'wiese',bi:[12],g:5,d:['leder',1,'fleisch',2]});mob('kamel','Kamel|Camel',{hp:8,w:.6,h:1.7,v:1.6,wo:'wiese',bi:[8,9],g:3,d:['leder',3]});
mob('panda','Panda|Panda',{hp:8,w:.5,h:.95,v:1,wo:'wiese',bi:[5],g:4,d:['rohr',3]});mob('frosch','Frosch|Frog',{hp:3,w:.25,h:.45,v:3,art:'huepf',wo:'wiese',bi:[6],g:5,d:['schleimball',1]});mob('biene','Biene|Bee',{hp:3,w:.25,h:.45,v:2,dmg:1,art:'flug',feind:2,wo:'wiese',bi:[1,4,17],g:3,d:['wabe',2]});mob('pilzkuh','Pilzkuh|Mooshroom',{hp:6,w:.5,h:1.1,v:1.2,wo:'wiese',bi:[13],g:8,d:['pilzRot',2,'leder',1,'fleisch',2]});
mob('fledermaus','Fledermaus|Bat',{hp:1,w:.25,h:.4,v:2.6,art:'flug',wo:'hoehle',g:3,d:[]});mob('kabeljau','Kabeljau|Cod',{hp:2,w:.3,h:.35,v:1.8,art:'schwimm',wo:'wasser',g:6,d:['fisch',1]});mob('tintenfisch','Tintenfisch|Squid',{hp:4,h:.8,v:1.2,art:'schwimm',wo:'wasser',g:3,d:['tinte',3]});
mob('wolf','Wolf|Wolf',{hp:6,h:.85,v:4,dmg:1.5,feind:2,wo:'wiese',bi:[0,3,10],g:2,d:['knochenI',2]});mob('eisbaer','Eisbär|Polar Bear',{hp:14,w:.6,h:1.3,v:3.2,dmg:2.5,feind:2,wo:'wiese',bi:[11,15],g:4,d:['fisch',3]});mob('enderman','Enderman|Enderman',{hp:16,w:.3,h:2.7,v:5,dmg:2.5,feind:2,wo:'nacht',g:1,d:['perle',1]});
mob('zombie','Zombie|Zombie',{hp:8,w:.3,h:1.8,v:2.1,dmg:1.5,feind:1,wo:'nacht',g:6,d:['fleisch',1,'eisen',1]});mob('wuestenzombie','Wüstenzombie|Husk',{hp:9,w:.3,h:1.8,v:2.3,dmg:2,feind:1,wo:'nacht',bi:[8,9],g:7,d:['fleisch',1,'gold',1]});mob('skelett','Skelett|Skeleton',{hp:6,w:.28,h:1.8,v:2,dmg:1,feind:1,schuss:'pfeil',wo:'nacht',g:4,d:['knochenI',3]});mob('spinne','Spinne|Spider',{hp:6,w:.55,h:.7,v:3.4,dmg:1,feind:1,klettert:1,wo:'nacht',g:4,d:['faden',3]});
mob('creeper','Creeper|Creeper',{hp:7,w:.3,h:1.6,v:2.2,feind:1,knall:1,wo:'nacht',g:3,d:['pulver',3]});mob('hexe','Hexe|Witch',{hp:10,w:.3,h:1.9,v:1.7,dmg:1,feind:1,schuss:'trank',wo:'nacht',g:1,d:['redstone',3,'glutstaub',2,'buch',1]});mob('ertrunkener','Ertrunkener|Drowned',{hp:8,w:.3,h:1.8,v:2,dmg:1.5,art:'schwimm',feind:1,wo:'wasser',dunkel:1,g:4,d:['kupfer',2,'fleisch',1]});
mob('magmawuerfel','Magmawürfel|Magma Cube',{hp:6,w:.45,h:.85,v:3.4,dmg:1.5,art:'huepf',feind:1,wo:'glut',g:5,d:['magmacreme',2]});mob('lohe','Lohe|Blaze',{hp:9,w:.35,h:1.6,v:1.8,dmg:1.5,art:'flug',feind:1,schuss:'feuerball',wo:'glut',g:3,d:['rute',1]});mob('ghast','Ghast|Ghast',{hp:8,w:.9,h:1.8,v:1.2,dmg:2,art:'flug',feind:1,schuss:'feuerball',wo:'glut',g:2,d:['pulver',2]});mob('witherskelett','Witherskelett|Wither Skeleton',{hp:12,w:.32,h:2.2,v:2.8,dmg:2.5,feind:1,wo:'glut',g:3,d:['kohle',2,'knochenI',2]});
mob('waechter','Wächter|Warden',{hp:140,w:.7,h:2.8,v:2.9,dmg:3.5,feind:1,schuss:'schall',boss:1,wo:'nie',d:['stern',1,'diamant',6,'netherit',1]});
for(const[k,s,v,dmg]of[['pfeil','Pfeil|Arrow',11,1.5],['trank','Trank|Potion',7,1.5],['feuerball','Feuerball|Fireball',6,2],['schall','Schallwelle|Sonic Boom',9,3]])mob(k,s,{hp:1,w:.12,h:.24,v,dmg,gesch:1,wo:'nie',d:[]});
for(const m of Object.values(MOB)){const l=[];for(let i=0;i<m.d.length;i+=2)l.push([ID[m.d[i]],m.d[i+1]]);m.d=l}

/* ---------- Landschaften ----------
   o oberste Schicht, u darunter, baum Hölzer, dicht Bäume, pf Pflanzen mit Gewicht, pd wie viele, fern Farben der Hügel hinten und vorn */
const BIOM=[],bio=(s,o,u,baum,dicht,pd,pf,fern,mehr)=>{const l=[];for(let i=0;i<pf.length;i+=2)for(let j=0;j<pf[i+1];j++)l.push(ID[pf[i]]);BIOM.push(setzN({o:ID[o],u:ID[u],baum,dicht,pd,pf:l,fern,...mehr},s))};
bio('Herbstwald|Autumn Forest','laubboden','erde',[0],.5,.3,['trockengras',5,'pilzBraun',2,'pilzRot',1,'kuerbis',1,'farn',2],['#d98a4a','#b5622d']);
bio('Grasland|Plains','gras','erde',[1],.08,.55,['hochgras',9,'mohn',1,'loewenzahn',2,'kornblume',1,'margerite',2,'sonnenblume',1],['#8fbf6a','#5f9a45']);
bio('Eichenwald|Oak Forest','gras','erde',[1,1,2],.6,.4,['hochgras',6,'farn',3,'maigloeckchen',1,'rosenstrauch',1,'flieder',1,'pilzBraun',1],['#7fb060','#4c8238']);
bio('Dunkler Wald|Dark Forest','podsol','erde',[6],.8,.35,['pilzRot',2,'pilzBraun',3,'farn',4,'schattenrose',1],['#4f7048','#2f4a2c'],{gpilz:.12});
bio('Kirschhain|Cherry Grove','gras','erde',[7],.45,.6,['hochgras',4,'tulpeRosa',3,'pfingstrose',2,'zierlauch',1,'maigloeckchen',1],['#eab6cc','#b8809c']);
bio('Dschungel|Jungle','dschungelgras','erde',[4],.85,.7,['hochgras',5,'farn',6,'melone',1,'orchidee',2,'beeren',1],['#4fa04a','#2c7030']);
bio('Mangrovensumpf|Mangrove Swamp','schlamm','schlamm',[8],.55,.4,['hochgras',4,'orchidee',2,'pilzBraun',2,'rohr',3],['#6f8a5c','#465f3c']);
bio('Savanne|Savanna','savannengras','erde',[5],.2,.6,['trockengras',10,'busch',1,'tulpeOrange',1,'sonnenblume',1],['#cbb268','#9a8440']);
bio('Wüste|Desert','sand','sand',[],0,.16,['kaktus',5,'busch',5,'trockengras',1],['#e8cf94','#cfae68'],{tiefU:'sandstein'});
bio('Tafelberge|Badlands','rotsand','terrakotta',[],0,.12,['kaktus',3,'busch',5],['#d08050','#a85530'],{bunt:1});
bio('Taiga|Taiga','podsol','erde',[3],.65,.4,['farn',8,'beeren',3,'pilzBraun',1,'lavendel',1],['#7f9f8c','#4a6c58']);
bio('Schneeland|Snowy Plains','schneegras','erde',[3],.16,.05,['busch',2,'beeren',1],['#d4e4ee','#a4bccc'],{kalt:1});
bio('Gebirge|Mountains','stein','stein',[3],.1,.1,['enzian',3,'margerite',2,'hochgras',3],['#9aa2ac','#6c747e'],{berg:1});
bio('Pilzland|Mushroom Fields','myzel','erde',[],0,.25,['pilzRot',4,'pilzBraun',4],['#a08a9c','#74606e'],{gpilz:.6});
bio('Strand|Beach','sand','sand',[9],.22,.05,['busch',1,'rohr',2],['#7fc0d8','#4a94b8']);
bio('Eismeer|Frozen Ocean','kies','kies',[],0,.1,['seegras',1],['#c8dcec','#94b4d0'],{see:1,kalt:1});
bio('Birkenwald|Birch Forest','gras','erde',[2],.6,.4,['hochgras',6,'maigloeckchen',2,'loewenzahn',1,'flieder',1],['#a4c878','#6f9a50']);
bio('Blumenwiese|Flower Meadow','gras','erde',[1,7],.05,.92,['mohn',2,'loewenzahn',2,'kornblume',3,'zierlauch',2,'margerite',2,'tulpeRot',2,'tulpeOrange',2,'tulpeWeiss',2,'tulpeRosa',2,'lavendel',3,'hochgras',3],['#9ac470','#6a9a4a']);
bio('Ozean|Ocean','sand','kies',[],0,.45,['seegras',6,'tang',4],['#5aa0cc','#3a7cb0'],{see:1});
bio('Korallenmeer|Coral Reef','sand','sand',[],0,.8,['seegras',3,'faecher1',2,'faecher2',2,'faecher3',2,'faecher4',2,'faecher5',2,'koralle1',1,'koralle2',1,'koralle3',1,'koralle4',1,'koralle5',1],['#5ac4d8','#3aa0c0'],{see:1});
bio('Unterwelt|Underworld','netherrack','netherrack',[],0,0,[],['#5a1a1a','#38100f']);
const MILD=[0,1,1,2,16,3,4,17,13],WARM=[8,8,9,7,7,5,5,6],KALTL=[10,10,11,11,2],HOELLE=20;

/* ---------- Rauschen ---------- */
let g=null; // die Welt, mit der gerade gerechnet wird
const misch=(s,x,y=0)=>{let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1442695041);h=Math.imul(h^h>>>15,2246822519);h=Math.imul(h^h>>>13,3266489917);return((h^h>>>16)>>>0)/4294967296},weich=u=>u*u*(3-2*u);
const n1=(s,x)=>{const i=Math.floor(x),a=misch(s,i);return(a+(misch(s,i+1)-a)*weich(x-i))*2-1};
const n2=(s,x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=weich(x-i),v=weich(y-j),a=misch(s,i,j),c=misch(s,i,j+1),p=a+(misch(s,i+1,j)-a)*u,q=c+(misch(s,i+1,j+1)-c)*u;return(p+(q-p)*v)*2-1};
/* Ein Los aus einer Liste */
const los=(l,z)=>l[Math.min(l.length-1,Math.floor(z*l.length))];

/* ---------- Oberfläche ---------- */
/* Höhe des Bodens. Am Start und an einer alten Karte (g.alt) geht die Landschaft sanft über. */
function hoehe(x){
  const A=g.alt,s=g.s;let d,z=BODEN;if(A){const e=A.x+A.top.length-1;if(x>=A.x&&x<=e)return A.top[x-A.x];d=x<A.x?A.x-x:x-e;z=A.top[x<A.x?0:A.top.length-1]}else d=x<-3?-3-x:x>10?x-10:0;
  const k=n1(s+3,x/190),q=n1(s+4,x/330),r=n1(s+5,x/37),f=n1(s+6,x/11);let h=BODEN-k*9-r*4-f*1.2;if(k<-.32)h+=(-.32-k)*52;if(q>.3)h-=(q-.3)*64*(.75+.25*r);
  if(d<48)h=z+(h-z)*weich(d/48);return clamp(Math.round(h),12,TIEF-4)}
const altHier=x=>g.alt&&x>=g.alt.x-20&&x<g.alt.x+g.alt.top.length+20;
function biomBei(x,h){
  const s=g.s,u=x/150,i=Math.floor(u),c=u-i<misch(s+9,i)*.4?i-1:i,t=n1(s+1,c*.37),kalt=t<-.22;
  if(h>SEE+1)return kalt?15:t>.3?19:18;if(Math.abs(x)<64||altHier(x))return 0;if(h>SEE-2)return kalt?11:14;if(h<41)return 12;
  return los(kalt?KALTL:t>.22?WARM:MILD,misch(s+2,c))}

/* ---------- Bauwerke ---------- */
const SW=192,UW=80,UH=34;
/* Was in Abschnitt j an der Oberfläche steht: [Art, linke Spalte, Breite] oder null */
function bauwerk(j){
  const z=misch(g.s+40,j);if(z>.62)return null;const x=j*SW+30+Math.floor(misch(g.s+41,j)*90);if(Math.abs(x)<140||g.alt&&x>g.alt.x-90&&x<g.alt.x+g.alt.top.length+40)return null;
  const h=hoehe(x+10),bi=biomBei(x+10,h);if(BIOM[bi].see)return[z<.35?'wrack':'tempel',x,22,bi];if(bi===8&&z<.3)return['pyramide',x,31,bi];if([12,5,6].includes(bi))return z<.35?['ruine',x,14,bi]:null;return z<.42?['dorf',x,58,bi]:['ruine',x,14,bi]}
const DORF={8:['sandstein','sandstein_z','sandstein_p',5],9:['terrakotta','backstein','ziegeldach',5],11:['fichte','','schieferdach',3],10:['fichte','','holzdach',3],7:['akazie','','strohdach',5],13:['eiche','','pilzr',1]};
function bauen(w,put){
  const[art,x,n,bi]=w,s=g.s,Z=i=>misch(s+42,x,i),fuss=(X,y,m)=>{for(let Y=y;Y<=hoehe(X)&&Y<y+14;Y++)put(X,Y,m)};
  if(art==='dorf'){
    const D=DORF[bi],hz=D?D[3]:los([1,1,2,0],Z(0)),wand=D&&B[ID[D[0]]]?ID[D[0]]:BRETT[hz],eck=D&&D[1]?ID[D[1]]:SCHAEL[hz],dach=D?ID[D[2]]:los([ID.ziegeldach,ID.strohdach,ID.holzdach],Z(1));
    for(let i=0;i<4;i++){const br=7+(Z(10+i)*3|0),X=x+i*14,sp=[];for(let q=0;q<br;q++)sp.push(hoehe(X+q));const y=Math.min(...sp)-1; // Bodenhöhe des Hauses
      for(let q=0;q<br;q++){const rand=q===0||q===br-1;fuss(X+q,y+1,ID.bruch);for(let h=0;h<5;h++)put(X+q,y-h,h===4?eck:rand?(h<2?ID.tuer:wand):0);for(let r=0;r<3;r++)if(q>=r&&q<br-r)put(X+q,y-5-r,dach);for(let h=8;h<13;h++)put(X+q,y-h,0)}
      put(X-1,y-5,dach);put(X+br,y-5,dach);put(X+(br>>1),y-3,ID.laterne);const m=X+2;put(m,y,[ID.werkbank,ID.ofen,ID.regal,ID.fass][i]);put(m+1,y,i===2?ID.truhe:i===1?ID.amboss:ID.topf);put(X+br-3,y,ID.bett);if(i===3)for(let q=X+br+1;q<X+br+5;q++){const h=hoehe(q);put(q,h-1,ID.weizenReif);for(let r=0;r<3;r++)put(q,h+r,2)}}} // Erde darunter, auch wo sonst eine Höhle offen läge
  if(art==='pyramide'){const y=hoehe(x+15)+2;for(let r=0;r<15;r++)for(let q=r;q<31-r;q++)put(x+q,y-r,q===r||q===30-r?ID.sandstein_z:ID.sandstein);
    for(let q=11;q<20;q++)for(let h=1;h<5;h++)put(x+q,y-h,0);for(let h=5;h<11;h++)put(x+15,y-h,h===8?ID.sandstein_g:0);for(let q=20;q<31;q++)for(let h=1;h<3;h++)put(x+q,y-h,0);put(x+13,y-1,ID.truhe);put(x+17,y-1,ID.truhe);put(x+15,y-1,ID.goldb);put(x+11,y-2,ID.fackel);put(x+11,y-1,ID.sandstein_s);put(x+19,y-4,ID.kette);for(let q=0;q<31;q++)fuss(x+q,y+1,ID.sandstein)}
  if(art==='ruine'){const y=Math.min(hoehe(x),hoehe(x+13));for(let q=0;q<14;q++){fuss(x+q,y,ID.moosbruch);const h=q===0||q===13?4+(Z(q)*2|0):q%4===0?1+(Z(q)*4|0):0;for(let k=1;k<=h;k++)put(x+q,y-k,los([ID.steinz,ID.moosz,ID.rissz,ID.moosbruch],Z(q*7+k)));if(!h&&Z(q+60)<.3)put(x+q,y-1,ID.farn)}put(x+6,y-1,ID.truhe);put(x+9,y-1,Z(99)<.5?ID.netz:ID.kerze)}
  if(art==='tempel'){const y=hoehe(x+11);for(let q=0;q<22;q++){fuss(x+q,y,ID.prismarin_z);for(let k=1;k<8;k++){const wand=q<2||q>19?k<7:q%5===1?1:k===7;put(x+q,y-k,k===7&&q>1&&q<20?ID.prismarin:wand?(q%5===1?ID.prismarin_s:ID.prismarin_p):ID.wasser)}}for(const q of[0,21])for(const k of[1,2,3])put(x+q+(q?-1:1),y-k,ID.wasser),put(x+q,y-k,ID.wasser);put(x+9,y-6,ID.seelampe);put(x+13,y-6,ID.seelampe);put(x+8,y-1,ID.truhe);put(x+13,y-1,ID.truhe);put(x+10,y-1,ID.goldb)}
  if(art==='wrack'){const y=hoehe(x+11)+1,hz=los([1,3,6],Z(0));for(let q=0;q<22;q++){const t=q<3?3-q:q>18?q-18:0;for(let k=t;k<6;k++){if(Z(q*9+k)<.12)continue;put(x+q,y-5+(t?k-t:k),k===5||q<3||q>18?STAMM[hz]:k===0?BRETT[hz]:ID.wasser)}}for(let k=0;k<7;k++)if(Z(200+k)>.2)put(x+10,y-6-k,STAMM[hz]);put(x+15,y-1,ID.truhe);put(x+6,y-1,ID.truhe)}}
/* Unter der Erde: Kerker, Minen, Geoden und in der Unterwelt Festungen */
function untergrund(i,j,put){
  const s=g.s,z=misch(s+50,i,j);if(z>.46)return;const x=i*UW+Math.floor(misch(s+51,i,j)*30),y=96+j*UH+Math.floor(misch(s+52,i,j)*14),Z=(a,c=0)=>misch(s+53,x+a,y+c);if(y>232)return;
  if(y>=GLUT-4){if(y<GLUT+6)return;for(let q=0;q<30;q++)for(let h=0;h<8;h++){const rand=h===0||h===7||q%10===0;put(x+q,y-h,rand?q%10===0&&h>0&&h<4?0:Z(q,h)<.2?ID.rotnetherz:ID.netherz:0)}for(const q of[4,15,24])put(x+q,y-1,q===15?ID.truhe:ID.seelenlaterne);put(x+26,y-1,ID.truhe);return}
  if(z<.16){for(let q=0;q<9;q++)for(let h=0;h<6;h++)put(x+q,y-h,q===0||q===8||h===0||h===5?(Z(q,h)<.4?ID.moosbruch:ID.bruch):0);put(x+2,y-1,ID.truhe);put(x+6,y-1,Z(1)<.5?ID.truhe:ID.netz);put(x+7,y-4,ID.netz);return}
  if(z<.34){const n=44;for(let q=0;q<n;q++){const st=q%7===3;for(let h=1;h<4;h++)put(x+q,y-h,st&&h<3?ZAUN[1]:st?BRETT[1]:Z(q,h)<.06?ID.netz:0);put(x+q,y,BRETT[1],1);if(q%14===6)put(x+q,y-2,ID.laterne)}put(x+(Z(7)*n|0),y-1,ID.truhe);if(Z(8)<.5)put(x+(Z(9)*n|0),y-1,ID.tnt);return}
  if(z<.46)for(let q=-6;q<=6;q++)for(let h=-6;h<=6;h++){const d=q*q+h*h;if(d<40)put(x+q,y+h,d>28?ID.basalt_p:d>20?ID.kalkstein:d>13?ID.amethystb:d>8&&h>0&&Z(q,h)<.7?ID.knospe:0)}}

/* ---------- Bäume ---------- */
function baum(hz,x,y,z,put){
  const st=STAMM[hz],lb=LAUB[hz],w=HOLZ[hz][6],n={rund:4,hoch:6,kegel:6,riese:9,schirm:5,breit:5,wurzel:5,palme:6,pilz:6}[w]+Math.floor(z*3),l=(X,Y)=>put(x+X,Y,lb,1),reihe=(Y,r,ab=0)=>{for(let X=-r;X<=r;X++)if(!(ab&&Math.abs(X)===r&&misch(g.s+61,x+X,Y)<ab))l(X,Y)},o=y-n;
  if(w==='kegel'){l(0,o-1);for(let k=0;k<n-1;k++)reihe(o+k,k%3===0?1:k%3===1?2:k>4?3:1)}else if(w==='schirm'){reihe(o-1,2);reihe(o,4,.3);put(x+1,o+1,st,1);put(x+2,o,st,1)}
  else if(w==='palme'){for(const[X,Y]of[[0,-1],[1,-1],[-1,-1],[2,-1],[-2,-1],[3,0],[-3,0],[4,1],[-4,1],[1,0],[-1,0]])l(X,o+Y)}
  else if(w==='pilz'){reihe(o-1,2);reihe(o,3);l(-3,o+1);l(3,o+1);l(-3,o+2);put(x+1,o+1,ID.leuchtpilz,1)}else{const R={riese:4,breit:4,wurzel:3}[w]||2;reihe(o-2,R-1);reihe(o-1,R,.4);reihe(o,R,.2);reihe(o+1,R,.5);if(R>3)reihe(o+2,R-1,.6)}
  for(let k=1;k<=n;k++)put(x,y-k,st);if(w==='wurzel')for(const X of[-2,2]){put(x+X,y-1,st,1);put(x+X/2,y-2,st,1)}}
function riesenpilz(x,y,z,put){const n=4+Math.floor(z*3),h=z<.5?ID.pilzr:ID.pilzb;for(let k=1;k<=n;k++)put(x,y-k,ID.pilzs);for(let X=-3;X<=3;X++){put(x+X,y-n-1,h,1);if(Math.abs(X)<2)put(x+X,y-n-2,h,1)}put(x-3,y-n,h,1);put(x+3,y-n,h,1)}

/* ---------- Ein Stück Landschaft, 32 Spalten breit ---------- */
const GESTEIN=[ID.granit,ID.diorit,ID.andesit,ID.tuff,ID.marmor,ID.kalkstein,ID.kies,ID.erde],BAND=[ID.terrakotta,ID.terra+6,ID.terrakotta,ID.terra+7,ID.terra+4,ID.terra,ID.terrakotta,ID.terra+5,ID.terra+1];
/* Adern: Block in Stein, in Schiefer, Gewicht, von, bis */
const ADER=[[ID.kohleerz,ID.kohleerzT,9,62,150],[ID.eisenerz,ID.eisenerzT,7,68,170],[ID.kupfererz,ID.kupfererzT,5,64,125],[ID.golderz,ID.golderzT,2.4,108,194],[ID.redstoneerz,ID.redstoneerzT,3,125,194],[ID.lapiserz,ID.lapiserzT,2,90,165],[ID.smaragderz,ID.smaragderzT,.7,30,190],[ID.diamanterz,ID.diamanterzT,1.6,142,195],[0,ID.kristall,3.4,TIEF,194],[ID.ton,ID.ton,1.2,62,96]];
const offen=x=>n1(g.s+14,x/23)>.58; // hier dürfen Höhlen bis an die Oberfläche
function erzeuge(cx){
  const s=g.s,x0=cx*CW,m=new Uint16Array(CW*WY),top=new Int16Array(CW),bi=new Uint8Array(CW);
  const put=(x,y,n,frei)=>{x-=x0;if(x<0||x>=CW||y<1||y>=WY-2)return;const k=y*CW+x;if(!frei||!m[k]||B[m[k]].soft&&!B[m[k]].fl)m[k]=n},hol=(x,y)=>m[y*CW+x-x0];
  for(let i=0;i<CW;i++){
    const x=x0+i,h=top[i]=hoehe(x),q=bi[i]=biomBei(x,h),Q=BIOM[q],alt=altHier(x),dick=4+Math.floor(misch(s+7,x>>2)*2),tg=TIEF+Math.floor(n1(s+8,x/15)*4),gl=GLUT+Math.floor(n1(s+16,x/12)*3),spalt=offen(x)&&h<SEE-1&&!alt&&Math.abs(x)>24,O=Q.berg?(h<34?ID.schnee:h<38?ID.kies:ID.stein):Q.o;
    if(h>SEE)for(let y=SEE;y<h;y++)m[y*CW+i]=y===SEE&&Q.kalt?ID.eis:ID.wasser;
    for(let y=h;y<WY;y++){
      const d=y-h,k=y*CW+i;if(y>=WY-2){m[k]=12;continue}
      /* Höhlen: schmale Gänge, große Hallen, in der Unterwelt weite Räume */
      if(d>(h>=SEE-1?9:spalt?-1:6)&&y<WY-3){
        if(y>gl+3){if(n2(s+13,x/34,y/15)>-.12+(y>248?.4:0)){m[k]=y>=238?ID.lava:0;continue}}
        else if(y<gl-3){const a=n2(s+10,x/19,y/11);if(a*a<.0045+y*.00005&&n2(s+12,x/60,y/50)>-.3||n2(s+11,x/47,y/21)>.62-y*.0009){m[k]=0;continue}}}
      let n;if(d===0)n=O;else if(d<dick)n=Q.u;else if(Q.tiefU&&d<dick+8)n=ID[Q.tiefU];else if(Q.bunt&&d<34)n=BAND[Math.floor(y/2)%BAND.length];else if(y>=gl)n=y<gl+3?ID.schwarzstein:ID.netherrack;else n=y<tg?3:4;
      if(n===3||n===4){const v=n2(s+20,x/13,y/8);if(v>.56||v<-.62)n=y>TIEF+20&&v>0?ID.basalt:los(GESTEIN,misch(s+21,x>>5,y>>4))}
      else if(n===ID.netherrack){const v=n2(s+22,x/11,y/7);if(y>239&&v>.3)n=ID.obsidian;else if(v>.6)n=los([ID.basalt,ID.seelensand,ID.magma,ID.schwarzstein],misch(s+23,x>>4,y>>4));else if(v<-.72)n=ID.endstein}
      m[k]=n}}
  /* Adern auf einem Raster von 8 mal 8, auch die der Nachbarn ragen herein */
  for(let a=(x0>>3)-1;a<=(x0+CW>>3);a++)for(let c=7;c<31;c++){
    const z=misch(s+30,a,c);let x=a*8+Math.floor(misch(s+31,a,c)*8),y=c*8+Math.floor(misch(s+32,a,c)*8),A=null,B2;
    if(y>=GLUT){if(z>.2)continue;A=z<.1?ID.quarzerz:z<.15?ID.nethergold:z<.185?ID.leuchtstein:ID.schrott;B2=[ID.netherrack,ID.basalt,ID.schwarzstein]}
    else{if(z>.42)continue;let G=0;for(const e of ADER)if(y>=e[3]&&y<=e[4])G+=e[2];let r=misch(s+33,a,c)*G;for(const e of ADER)if(y>=e[3]&&y<=e[4]&&(r-=e[2])<0){A=e;break}if(!A)continue}
    const n=A===ID.schrott?1:Array.isArray(A)&&A[1]===ID.diamanterzT||Array.isArray(A)&&A[1]===ID.smaragderzT?2:3+Math.floor(misch(s+34,a,c)*4);
    for(let j=0;j<n;j++){if(x>=x0&&x<x0+CW&&y<WY-3){const o=hol(x,y);if(B2?B2.includes(o):o===3||o===4||o===ID.basalt||o===ID.tuff||o===ID.granit){const v=B2?A:A[o===4||o===ID.basalt||y>=TIEF+4?1:0]||A[1];if(!(v===ID.kristall&&o!==4))m[y*CW+x-x0]=v}}
      const w=Math.floor(misch(s+35,x*3+j,y)*4);if(w===0)x++;else if(w===1)x--;else if(w===2)y++;else y--}}
  /* Höhlen schmücken */
  for(let i=0;i<CW;i++){const x=x0+i;for(let y=top[i]+3;y<WY-3;y++){const k=y*CW+i;if(m[k])continue;const z=misch(s+36,x,y),u=m[k+CW],o=m[k-CW],ub=u&&!B[u].soft,ob=o&&!B[o].soft;if(!ub&&!ob)continue;
    if(y>GLUT+3){const w=n1(s+37,x/40);if(ub&&u===ID.netherrack&&Math.abs(w)>.3){m[k+CW]=w>0?ID.karmin:ID.wirrn;if(z<.3)m[k]=w>0?(z<.1?ID.pilzKarmin:ID.wurzel):(z<.1?ID.pilzWirr:ID.wirrwurzel)}continue}
    const h=n2(s+38,x/60,y/40);
    if(h>.38){if(ub&&(u===3||u===4)){m[k+CW]=ID.moos;if(z<.3)m[k]=z<.12?ID.farn:z<.2?ID.zierlauch:ID.hochgras}else if(ob&&z<.16)m[k]=ID.leuchtbeere}
    else if(h<-.42){if(ub&&z<.22)m[k]=ID.stalagmit}else if(y>150&&h>.12&&h<.24){if(ub&&(u===3||u===4))m[k+CW]=ID.sculk}
    else if(BIOM[bi[i]].kalt&&y<96){if(ub&&(u===3||u===4)&&z<.6)m[k+CW]=z<.3?ID.packeis:ID.blaueis;else if(ob&&z<.2)m[k]=ID.eiszapfen}
    else if(ub&&z<.035)m[k]=z<.012?ID.pilzRot:ID.pilzBraun;else if(ob&&z>.982)m[k]=ID.flechte}}
  for(let j=0;j<4;j++)for(let i=Math.floor(x0/UW)-1;i<=Math.floor((x0+CW)/UW);i++)if(Math.abs(i*UW)>=UW||j>1)untergrund(i,j,put);
  /* Riesenpilze der Unterwelt */
  for(let a=Math.floor((x0-5)/9);a<=Math.floor((x0+CW+5)/9);a++){const x=a*9+Math.floor(misch(s+45,a)*6),w=n1(s+37,x/40);if(Math.abs(w)<=.3||x<x0||x>=x0+CW)continue;for(let y=GLUT+12;y<236;y++)if((hol(x,y)===ID.karmin||hol(x,y)===ID.wirrn)&&!hol(x,y-1)&&!hol(x,y-6)){baum(w>0?10:11,x,y,0,put);break}}
  /* Pflanzen, dann Bäume und Bauwerke davor */
  for(let i=0;i<CW;i++){const x=x0+i,y=top[i],Q=BIOM[bi[i]],k=y*CW+i;if(altHier(x)||m[k]!==Q.o&&!(Q.berg&&m[k]))continue;if(!g.alt&&x>-4&&x<12)continue;if(misch(s+46,x)>=Q.pd||!Q.pf.length)continue;const p=los(Q.pf,misch(s+47,x)),hoch=p===ID.kaktus||p===ID.rohr||p===ID.tang?1+Math.floor(misch(s+48,x)*3):1;
    for(let q=1;q<=hoch;q++){const o=m[k-q*CW];if(Q.see?o===ID.wasser&&y-q>SEE:!o)m[k-q*CW]=p}}
  if(!g.alt||x0>g.alt.x+g.alt.top.length||x0+CW<g.alt.x)for(let i=0;i<CW;i++)if(BIOM[bi[i]].o===ID.schlamm&&top[i]===SEE-2&&misch(s+49,x0+i)<.25){put(x0+i,top[i],ID.wasser);if(misch(s+44,x0+i)<.3)put(x0+i,top[i]-1,ID.seerose)}
  for(let a=Math.floor((x0-7)/5);a<=Math.floor((x0+CW+7)/5);a++){
    const x=a*5+Math.floor(misch(s+55,a)*4),h=hoehe(x),Q=BIOM[biomBei(x,h)],z=misch(s+56,a);if(Q.see||altHier(x)||!g.alt&&x>-6&&x<14||offen(x)&&h<SEE-1||Q.berg&&h<40)continue;const w=bauwerk(Math.floor(x/SW));if(w&&x>w[1]-5&&x<w[1]+w[2]+5)continue;
    if(z<(Q.gpilz||0))riesenpilz(x,h,misch(s+57,a),put);else if(Q.baum.length&&z<Q.dicht)baum(los(Q.baum,misch(s+58,a)),x,h,misch(s+59,a),put)}
  for(let j=Math.floor((x0-70)/SW);j<=Math.floor((x0+CW)/SW);j++){const w=bauwerk(j);if(w&&w[1]<x0+CW+2&&w[1]+w[2]+8>x0)bauen(w,put)}
  if(!g.alt&&cx>=0&&cx<1)haus(put);
  const e=g.e.get(cx);if(e)for(const[k,n]of e)m[k]=n;
  const c={m,top,bi,dach:new Int16Array(CW),t:0};for(let i=0;i<CW;i++)dachNeu(c,i);return c}
/* Das Starthaus, wie es schon immer da stand */
function haus(put){const y=hoehe(0);for(let X=2;X<=8;X++)for(let Y=1;Y<=5;Y++){const e=X===2||X===8;put(X,y-Y,Y===5?5:Y===4?7:e?(X===2&&Y<3?0:7):0)}put(4,y-3,11);put(8,y-2,0);for(let X=1;X<=9;X++)put(X,y-5,5)}
/* dach: oberster Block einer Spalte, der kein Licht durchlässt */
const dicht=n=>n>0&&!B[n].soft&&!B[n].klar&&!B[n].halb&&!B[n].tor;
function dachNeu(c,i){let y=0,kr=false;for(;y<WY;y++){const n=c.m[y*CW+i],q=n&&B[n];if(q&&q.stamm&&kr)continue;if(n&&dicht(n)&&!q.kappe)break;kr=!!(q&&(q.halb||q.kappe))}c.dach[i]=y}

/* ---------- Zugriff ---------- */
let zx=NaN,zc=null,zg=null; // zuletzt benutztes Stück
function stueck(cx){
  if(cx===zx&&zg===g)return zc;let c=g.ch.get(cx);if(!c){if(g.warte&&!g.warte(cx))return null;c=erzeuge(cx);g.ch.set(cx,c)}
  c.t=++g.nr;zx=cx;zc=c;zg=g;return c}
/* Nur so viele Stücke im Speicher behalten. Was gebaut wurde, steht in g.e und geht dabei nicht verloren. */
function raeume(max){if(g.ch.size<=max)return;const l=[...g.ch].sort((a,b)=>a[1].t-b[1].t);for(const[cx]of l.slice(0,g.ch.size-max)){g.ch.delete(cx)}zg=null}
const cxVon=x=>Math.floor(x/CW),at=(x,y)=>{if(y>=WY)return 12;if(y<0)return 0;const cx=Math.floor(x/CW),c=stueck(cx);return c?c.m[y*CW+x-cx*CW]:12};
const set=(x,y,n)=>{if(y<0||y>=WY-2)return;const cx=cxVon(x),c=stueck(cx),i=x-cx*CW,k=y*CW+i;let e=g.e.get(cx);if(!e)g.e.set(cx,e=new Map());if(!e.has(k))g.en++;e.set(k,n);g.dirty=true;g.relight=true;if(c){c.m[k]=n;dachNeu(c,i)}};
const oben=x=>{const cx=cxVon(x),c=stueck(cx);return c?c.top[x-cx*CW]:BODEN},dach=x=>{const cx=cxVon(x),c=stueck(cx);return c?c.dach[x-cx*CW]:BODEN};
/* In welcher Landschaft ist man? Tief unten ist es immer die Unterwelt. */
const biom=(x,y=0)=>{if(y>GLUT)return HOELLE;const cx=cxVon(x),c=stueck(cx);return c?c.bi[x-cx*CW]:0};
/* An lebenden Bäumen läuft man vorbei. Ein Stamm ohne Laub darüber ist eine Wand wie jede andere. */
const krone=(x,y)=>{for(let i=1;i<24;i++){const q=B[at(x,y-i)];if(!q||!q.stamm)return!!(q&&(q.halb||q.kappe))}return false};
const fest=(x,y,tier)=>{const n=at(x,y);if(!n)return false;const q=B[n];return!q.soft&&!q.halb&&(!q.tor||!!tier)&&!(q.stamm&&krone(x,y))},solid=(x,y)=>{const n=at(x,y);return n>0&&!B[n].soft};
const fluessig=(x,y)=>{const q=B[at(x,y)];return q&&(q.fl?at(x,y):q.nass?ID.wasser:0)||0};

/* ---------- Welt anlegen, sichern, laden ---------- */
const neueWelt=(mode,s)=>({s:s|0,mode,alt:null,e:new Map(),en:0,ch:new Map(),nr:0,day:.2,crit:[],relight:true});
/* Geändertes reist und liegt als Text: je Block vier Zeichen, 13 Bit Stelle und 11 Bit Nummer */
const Z64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+-',R64=new Map([...Z64].map((c,i)=>[c,i]));
const pack=e=>{let t='';if(e)for(const[k,n]of e){const v=k*2048+n;t+=Z64[v>>18]+Z64[v>>12&63]+Z64[v>>6&63]+Z64[v&63]}return t};
function entpack(t){const e=new Map();if(typeof t!=='string'||t.length>CW*WY*4)return e;for(let i=0;i+3<t.length;i+=4){let v=0;for(let j=0;j<4;j++){const z=R64.get(t[i+j]);if(z===undefined)return e;v=v*64+z}const n=v&2047,k=v>>11;if(k<CW*(WY-2)&&n<ANZ)e.set(k,n)}return e}
const alsText=()=>{const o={};for(const[cx,e]of g.e)if(e.size)o[cx]=pack(e);return o};
function ausText(o){g.e=new Map();g.en=0;if(o&&typeof o==='object')for(const k of Object.keys(o)){const cx=+k;if(Number.isInteger(cx)&&Math.abs(cx)<=WEIT/CW){const e=entpack(o[k]);if(e.size){g.e.set(cx,e);g.en+=e.size}}}}
const alteWelt=a=>a&&Number.isInteger(a.x)&&Array.isArray(a.top)&&a.top.length>10&&a.top.length<=400&&a.top.every(y=>Number.isInteger(y)&&y>=0&&y<TIEF)?{x:a.x,top:a.top.slice()}:null;
const altText=t=>Uint8Array.from(t,c=>c.charCodeAt(0)-65);
/* Eine Karte aus der alten Fassung (br Spalten, 58 hoch) in die neue Landschaft einsetzen. Ihr Start liegt wieder bei 0. */
function uebernimm(m,top,br){const x0=-(br>>1);g.alt={x:x0,top:top.map(y=>clamp(Math.round(y)+ALTY,1,TIEF-4))};for(let x=0;x<br;x++)for(let y=0;y<56;y++){const n=m[y*br+x];if(n<13&&n!==12&&n!==at(x+x0,y+ALTY))set(x+x0,y+ALTY,n)}}

/* ---------- Licht ---------- */
/* Himmel und Lampen für einen Ausschnitt */
function licht(x0,y0,w,h){
  const S=new Uint8Array(w*h),L=new Uint8Array(w*h),D=new Uint8Array(w*h),q=[],u=[];
  for(let i=0;i<w;i++){const o=dach(x0+i);for(let j=0;j<h;j++){const y=y0+j,k=j*w+i,n=y<0?0:at(x0+i,y),b=n&&B[n];D[k]=!n||b.soft?1:b.klar||b.halb||b.tor?2:4;if(b&&b.l){L[k]=b.l;u.push(k)}if(y<o){S[k]=15;if(y>=o-1||j===h-1||i===0||i===w-1||y<dach(x0+i-1)!==y<dach(x0+i+1)||y>=dach(x0+i+1)||y>=dach(x0+i-1))q.push(k)}}}
  for(const[A,Q]of[[S,q],[L,u]])for(let i=0;i<Q.length;i++){const k=Q[i],v=A[k],x=k%w;if(v<2)continue;for(let r=0;r<4;r++){if(r===0&&x===w-1||r===1&&!x)continue;const n=k+(r===0?1:r===1?-1:r===2?w:-w);if(n<0||n>=w*h)continue;const nv=v-D[n];if(nv>A[n]){A[n]=nv;Q.push(n)}}}
  return{x0,y0,w,h,S,L}}
const sun=()=>clamp(Math.sin(g.day*TAU)*2.2+.75,.16,1);
const lum=(x,y)=>{const f=g.li,i=f?x-f.x0:-1,j=f?y-f.y0:-1;if(y<0)return sun();if(i<0||j<0||i>=f.w||j>=f.h)return y<dach(x)?sun():0;const k=j*f.w+i;return Math.max(f.S[k]/15*sun(),f.L[k]/15)};
/* Helligkeit an einer Stelle, auch ohne vorbereiteten Ausschnitt */
const hell=(x,y)=>{if(y<0)return sun();const f=licht(x-14,y-14,29,29),k=14*29+14;return Math.max(f.S[k]/15*sun(),f.L[k]/15)};

/* ---------- Körper ---------- */
const hits=(x,y,W=.3,H=1.75,tier)=>{for(let Y=Math.floor(y-H);Y<=Math.floor(y-.001);Y++)for(let X=Math.floor(x-W);X<=Math.floor(x+W-.001);X++)if(fest(X,Y,tier))return true;return false};
/* Auf Laub kann man stehen, aber auch hindurchlaufen. Zählt nur der oberste Block. */
const trag=(X,Y)=>{const a=B[at(X,Y)],c=B[at(X,Y-1)];return a&&a.halb&&!(c&&(c.halb||!c.soft))};
function body(p,dt,W,H,tier,runter){
  const alt=Math.floor(p.y-.001);p.y+=p.vy*dt;p.gr=false;if(hits(p.x,p.y,W,H,tier)){if(p.vy>0){p.y=Math.floor(p.y-.001);for(let i=0;i<3&&hits(p.x,p.y,W,H,tier);i++)p.y--;p.gr=true}else{p.y=Math.ceil(p.y-H)+H+.001}p.fall=p.vy;p.vy=0}
  else if(p.vy>0&&!runter){const Y=Math.floor(p.y-.001);if(Y>alt)for(let X=Math.floor(p.x-W);X<=Math.floor(p.x+W-.001);X++)if(trag(X,Y)){p.y=Y;p.fall=p.vy;p.vy=0;p.gr=true;break}}
  const ox=p.x;p.x=clamp(p.x+p.vx*dt,-WEIT,WEIT);if(hits(p.x,p.y,W,H,tier)){p.x=ox;p.wall=true}else p.wall=false}
const steht=(p,x,y)=>x+1>p.x-.3&&x<p.x+.3&&y+1>p.y-1.75&&y<p.y;
/* Online bleibt das Starthaus stehen */
const tabu=(x,y)=>{const q=hoehe(0);return x>=-1&&x<=9&&y>=q-6&&y<=q};

/* ---------- Abbauen und Setzen ---------- */
const um={setze:set}; // online setzt der Server und sagt es allen
const dauer=(n,st)=>{const K=B[n];return K.h/(K.w==='p'?SP[st]:K.w?1+st*.7:1+st*.35)};
const passt=(x,y,n)=>{const a=at(x,y),q=B[a];if(a&&!(q.soft&&(q.fl||q.boden&&a!==ID.fackel)))return false;if(y<1||y>=WY-2)return false;if(n&&B[n]&&B[n].boden&&!B[n].nass&&n!==ID.fackel&&!solid(x,y+1))return false;return[[1,0],[-1,0],[0,1],[0,-1]].some(([u,v])=>{const z=at(x+u,y+v);return z>0&&(!B[z].soft||z===ID.leiter||z===ID.kette)})};
/* Nimmt den Block weg und räumt auf: Pflanzen darüber fallen, Sand rutscht nach, Wasser läuft hinein. Liefert die Beute.
   shortcut: Wasser und Lava fließen nur nach unten nach, nicht zur Seite; eigener Fluss-Takt, falls jemand Kanäle bauen will */
function abbau(x,y){
  const n=at(x,y),l=beute(n);um.setze(x,y,B[n].nass?ID.wasser:0);let Y=y;
  while(Y>0&&B[at(x,Y-1)]&&B[at(x,Y-1)].rutsch){um.setze(x,Y,at(x,Y-1));um.setze(x,Y-1,0);Y--}
  for(let q=Y-1;q>0;q--){const a=at(x,q);if(a&&B[a].boden&&(q===Y-1||a===n||a===at(x,q+1)||!at(x,q+1))){l.push(...beute(a));um.setze(x,q,B[a].nass?ID.wasser:0)}else break}
  if(!at(x,Y)){let f=0;for(const[u,v]of[[0,-1],[1,0],[-1,0]]){const a=fluessig(x+u,Y+v);if(a)f=a}for(let q=Y;f&&q<Y+48&&!at(x,q);q++)um.setze(x,q,f)}
  return l}
/* Ein Knall reißt Blöcke heraus. Liefert, was dabei zerstört wurde. */
function sprenge(x,y,r){let n=0;for(let X=-r;X<=r;X++)for(let Y=-r;Y<=r;Y++){if(X*X+Y*Y>r*r+.5)continue;const a=at(x+X,y+Y),q=B[a];if(!a||q.h>3||q.fl||a===ID.truhe)continue;um.setze(x+X,y+Y,0);n++}return n}
/* Setzlinge und Weizen wachsen: je Spieler ab und zu eine Spalte in der Nähe ansehen */
function wachse(dt,ps){for(const p of ps)if(Math.random()<dt*2){const x=Math.floor(p.x+rnd(-30,30)),y=dach(x)-1;reif(x,y,.35)}}
function reif(x,y,chance=1){const n=at(x,y),hz=KEIM.indexOf(n);if(n===ID.weizenJung&&Math.random()<chance){um.setze(x,y,ID.weizenReif);return true}if(hz<0||Math.random()>chance)return false;um.setze(x,y,0);baum(hz,x,y+1,Math.random(),(X,Y,m,frei)=>{if(!frei||!at(X,Y))if(!solid(X,Y)||B[at(X,Y)].halb)um.setze(X,Y,m)});g.gewachsen=(g.gewachsen||0)+1;return true}

/* ---------- Tiere und Monster ---------- */
const neuTier=(typ,x,y)=>({id:g.cn=(g.cn||0)+1,typ,x,y,vx:0,vy:0,hp:MOB[typ].hp,j:rnd(.4,1.4),p:rnd(0,9),f:Math.random()<.5?-1:1,hit:0,zorn:0,alter:0});
/* Sucht für einen Spieler eine Stelle, die er gerade nicht ansieht, und ein Tier, das dort hinpasst */
function erscheine(p){
  const nahe=g.crit.filter(e=>Math.abs(e.x-p.x)<44&&!MOB[e.typ].gesch),x=Math.floor(p.x+(Math.random()<.5?-1:1)*rnd(13,30)),frei=g.mode==='kreativ',tief=p.y>dach(Math.floor(p.x))+2;let y,wo;
  if(!stueck(cxVon(x)))return;
  if(tief){y=Math.floor(p.y+rnd(-9,9));for(let i=0;i<8&&!solid(x,y+1);i++)y++;if(y>=WY-3||at(x,y)||!solid(x,y+1))return;wo=y>GLUT+3?'glut':y>dach(x)?'hoehle':null}else{y=dach(x)-1;wo=fluessig(x,y)===ID.wasser?'wasser':at(x,y)&&!B[at(x,y)].soft?null:'wiese';if(wo==='wasser'){while(y>1&&fluessig(x,y-1))y--;y+=Math.floor(Math.random()*(dach(x)-y))}}
  if(!wo||y<2)return;const l=hell(x,y),nacht=l<.3;if(wo==='wiese'&&nacht)wo='nacht';
  const q=biom(x,y),böse=nahe.filter(e=>MOB[e.typ].feind===1).length,liebe=nahe.length-böse,L=[];
  for(const k in MOB){const M=MOB[k];if(M.wo==='nie'||M.bi&&!M.bi.includes(q))continue;if(M.feind===1?frei||böse>=6:liebe>=6)continue;
    if(M.wo===wo&&(wo!=='hoehle'||nacht)&&(!M.dunkel||nacht)||M.wo==='nacht'&&wo==='hoehle'&&nacht&&k!=='enderman'&&!M.bi)for(let i=0;i<M.g;i++)L.push(k)}
  if(!L.length)return;const typ=pick(L),M=MOB[typ];if(hits(x+.5,y+.99,M.w,M.h,1))return;const n=M.feind||M.bi===undefined?1:1+Math.floor(Math.random()*3);for(let i=0;i<n;i++)if(!hits(x+.5+i*.3,y+.99,M.w,M.h,1))g.crit.push(neuTier(typ,x+.5+i*.3,y+.99))}
/* ps sind alle Spieler der Welt, online rechnet das der Server. sagt(was, …): knall x y r, wenn ein Creeper hochgeht */
function critters(dt,ps,sagt){
  for(const p of ps)if(Math.random()<dt*.7)erscheine(p);
  const neu=[];
  for(const e of g.crit){
    const M=MOB[e.typ],p=ps.reduce((a,c)=>dist(c,e)<dist(a,e)?c:a);e.p+=dt;e.hit-=dt;e.alter+=dt;e.kb=(e.kb||0)-dt;e.zorn-=dt;const dx=p.x-e.x,dy=p.y-1-(e.y-M.h/2),d=Math.hypot(dx,dy);
    if(M.gesch){if(e.typ!=='schall')e.vy+=(e.typ==='feuerball'?0:e.typ==='trank'?9:5)*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(solid(Math.floor(e.x),Math.floor(e.y-.1))&&!B[at(Math.floor(e.x),Math.floor(e.y-.1))].halb||e.alter>4)e.weg=1;continue}
    const boese=g.mode!=='kreativ'&&(M.feind===1||e.zorn>0)&&d<(M.boss?40:e.zorn>0?22:13),nass=fluessig(Math.floor(e.x),Math.floor(e.y-.3)),flucht=!M.feind&&e.zorn>0;if(boese||flucht)e.f=(dx>0)===boese?1:-1;
    e.b=boese?1:0;if((e.j-=dt)<=0&&!boese){e.j=rnd(1.2,4);e.r=pick([-1,0,0,1]);if(e.r)e.f=e.r}const w=boese||flucht?e.f:e.r||0,schnell=flucht?1.7:boese?1:.6;
    if(M.art==='flug'){const zy=boese?p.y-(M.schuss?4:1.4):e.y+Math.sin(e.p*2)*1.2;e.vx=lerp(e.vx,(M.schuss&&boese&&Math.abs(dx)<5?-w*.4:w||e.f*.6)*M.v,dt*3);if(e.kb<=0)e.vy=lerp(e.vy,clamp((zy-e.y)*1.5,-3,3)+(solid(Math.floor(e.x),Math.floor(e.y+.6))?-2:0),dt*3);if(e.wall)e.f=e.r=-e.f}
    else if(M.art==='schwimm'){if(nass){e.vx=lerp(e.vx,w*M.v*schnell||e.f*.5,dt*3);e.vy=lerp(e.vy,boese?clamp(dy,-2,2):Math.sin(e.p)*.5,dt*3);if(!fluessig(Math.floor(e.x),Math.floor(e.y-M.h))&&e.vy<0)e.vy=.6;if(e.wall)e.r=e.f=-e.f}else{e.vy=Math.min(16,e.vy+26*dt);if(e.gr&&Math.random()<dt*3){e.vy=-4;e.vx=rnd(-2,2)}}}
    else{e.vy=Math.min(16,e.vy+26*dt);if(nass)e.vy=Math.max(-2.4,e.vy-44*dt);
      if(e.kb<=0){if(M.art==='huepf'){if(e.gr){e.vx*=.8;if((e.sp2=(e.sp2||.5)-dt)<=0&&(w||M.feind)){e.sp2=rnd(.6,1.3);e.vy=-7.4;e.vx=(w||pick([-1,1]))*M.v}}}
        else{e.vx=lerp(e.vx,(e.zu>0?0:w)*M.v*schnell,Math.min(1,dt*8));if(e.wall&&w){if(M.klettert&&boese)e.vy=-4;else if(e.gr)e.vy=-8.6;else if(!boese&&Math.random()<dt*2)e.f=e.r=-e.f}
          /* Friedliche laufen nicht über Kanten */
          if(!boese&&e.gr&&w&&!solid(Math.floor(e.x+w*.7),Math.floor(e.y+.5))&&!solid(Math.floor(e.x+w*.7),Math.floor(e.y+1.5))&&!solid(Math.floor(e.x+w*.7),Math.floor(e.y+2.5))){e.vx=0;e.r=e.f=-e.f}}}
      if(e.typ==='enderman'&&boese&&d>6&&Math.random()<dt*.5){const X=Math.floor(p.x+rnd(-4,4)),Y=dach(X);if(Math.abs(Y-p.y)<8&&!hits(X+.5,Y-.01,M.w,M.h,1)){e.x=X+.5;e.y=Y-.01}}}
    if(M.schuss&&boese&&d<14&&(e.s=(e.s===undefined?1.2:e.s)-dt)<=0){e.s=M.boss?3.2:rnd(1.8,2.8);const G=MOB[M.schuss],q=neuTier(M.schuss,e.x+Math.sign(dx)*.3,e.y-M.h*.7),L=Math.hypot(dx,p.y-1-q.y)||1;q.vx=dx/L*G.v;q.vy=(p.y-1-q.y)/L*G.v-(M.schuss==='pfeil'?.6*L/4:M.schuss==='trank'?L*.6:0);neu.push(q)}
    if(M.knall&&boese){if(d<2.4&&!(e.zu>0))e.zu=1.3;if(e.zu>0){e.zu-=dt;if(d>4.5)e.zu=0;else if(e.zu<=0){e.weg=1;if(sagt)sagt('knall',e.x,e.y-.8,2)}}}
    if(M.boss&&boese&&e.gr&&Math.random()<dt*.4)e.vy=-11;
    if(fluessig(Math.floor(e.x),Math.floor(e.y-.3))===ID.lava&&!['magmawuerfel','lohe','ghast','witherskelett','waechter'].includes(e.typ))e.weg=1;
    body(e,dt,M.w,M.h,M.art!=='flug')}
  g.crit.push(...neu);
  /* Weg ist, wer weit weg ist. Monster der Nacht verschwinden im Hellen. */
  g.crit=g.crit.filter(e=>{const M=MOB[e.typ];return!e.weg&&e.y<WY+4&&ps.some(p=>Math.abs(e.x-p.x)<(M.boss?90:46)&&Math.abs(e.y-p.y)<60)&&!(M.feind===1&&!M.boss&&M.wo!=='glut'&&M.wo!=='wasser'&&Math.random()<dt*.5&&hell(Math.floor(e.x),Math.max(0,Math.floor(e.y-.5)))>.75)})}
/* st: Stufe des Schwerts. Wahr, wenn das Tier besiegt ist */
function treffer(e,p,st){const M=MOB[e.typ];e.hp-=HAUT[st];e.hit=.15;e.zorn=M.feind?12:5;if(!M.boss){e.vx=Math.sign(e.x-p.x)*6;e.vy=-4.5;e.kb=.25}if(e.typ==='wolf')for(const o of g.crit)if(o.typ==='wolf')o.zorn=12;if(e.hp>0)return false;g.crit=g.crit.filter(q=>q!==e);return true}
const tierBeute=typ=>MOB[typ].d.map(([n,max])=>[n,MOB[typ].boss?max:Math.floor(Math.random()*(max+1))]).filter(q=>q[1]>0);
/* Der Altar ruft den Wächter, aber nur in der Unterwelt und nur einen */
const rufe=(x,y)=>{if(y<GLUT||g.crit.some(e=>e.typ==='waechter'))return false;const e=neuTier('waechter',x+.5,y+.99);for(let i=0;i<6&&hits(e.x,e.y,.7,2.8,1);i++)e.y--;g.crit.push(e);return true};
const setzbar=n=>n>0&&n<ANZ&&!B[n].nie;

/* ---------- Zählen für Erfolge und Bestenliste, auf der Seite und auf dem Server gleich ---------- */
const SORTE={[ID.kohle]:'kohle',[ID.eisenerz]:'eisen',[ID.kristall]:'kristall',[ID.diamant]:'diamant'};for(const n of STAMM)SORTE[n]='holz';
const zneu=()=>({abgebaut:0,gebaut:0,holz:0,kohle:0,eisen:0,kristall:0,diamant:0,schleim:0,besiegt:0,tiere:0,waechter:0,truhen:0,tiefe:0,weg:0,bio:0,arten:0,werk:0,ernte:0});
const zBlock=(z,n,l)=>{z.abgebaut++;if(n===ID.truhe)z.truhen++;if(n===ID.weizenReif)z.ernte++;for(const[d,k]of l)if(SORTE[d])z[SORTE[d]]+=k};
const zTier=(z,typ)=>{const M=MOB[typ];z.tiere|=1<<M.m;if(M.feind===1)z.besiegt++;if(typ==='schleim')z.schleim++;if(M.boss)z.waechter++};

if(typeof SPRACHE!=='undefined'){for(const x of[...B,...Object.values(GR),...Object.values(MOB),...BIOM])if(x)SPRACHE.dazu(x.n,x.e);for(const r of REZ)if(r.w)SPRACHE.dazu(r.name,r.en)}
return{TAG,CW,WY,SEE,BODEN,TIEF,GLUT,REACH,WEIT,ALTY,B,ID,ANZ,IT,FARBE,HOLZ,STAMM,LAUB,BRETT,KEIM,ZAUN,GR,REZ,WZ,SP,wzName,MOB,BIOM,HOELLE,misch,hoehe,biom,biomBei,bauwerk,neueWelt,stueck,raeume,cxVon,at,set,solid,fest,fluessig,oben,dach,pack,entpack,alsText,ausText,alteWelt,altText,uebernimm,licht,lum,hell,sun,hits,body,steht,tabu,um,dauer,passt,abbau,sprenge,wachse,reif,neuTier,critters,treffer,tierBeute,beute,rufe,setzbar,zneu,zBlock,zTier,get g(){return g},set g(v){g=v;zg=null}}})();
