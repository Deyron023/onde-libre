'use strict';
// Durées en minutes. Chaque mesure de jeu dure 15 s, découpées en cinq appels.
const Carriere=(()=>{
 const regions=[
 ['Bretagne',85,167,'Le relais des phares','Le premier fourgon arrive de nuit. Les quatre équipes du littoral se prêtent les clés du hangar.','Dunes de Keravel|Landes de granit|Quai des marées|Phare des ajoncs'],
 ['Normandie',186,126,'Les bâtisseurs','Une ancienne scierie donne ses chutes de bois. Équipe les scènes de la côte et récupère les premiers amplis.','Prairie des pommiers|Halle des filets|Clos de craie|Cale du sémaphore'],
 ['Hauts-de-France',267,69,'Lignes de basse','Les corons vibrent. Il faut composer avec le vent et les retours du grand terril.','Terril des lucioles|Dépôt des machines|Bassin du canal|Plaine du beffroi'],
 ['Île-de-France',263,161,'Entre deux trains','Un crew de danse réclame des breaks nets dans les entrepôts de la ceinture.','Atelier des verriers|Arches de la boucle|Canal du couchant|Manufacture des îles'],
 ['Grand Est',388,159,'Le côté du soleil','Quatre équipes frontalières rassemblent leurs machines pour un lever du jour en forêt.','Clairière du lynx|Verrerie du levant|Vignes des trois pays|Crête des sapins'],
 ['Bourgogne-Franche-Comté',350,237,'Les murs de pierre','Les réverbérations des carrières changent tout. Passe de la pierre au bois, sans perdre le tempo.','Combe des renards|Carrière des orgues|Lac des horloges|Doline aux étoiles'],
 ['Centre-Val de Loire',232,223,'L’onde du fleuve','Une péniche transporte les platines. Chaque rive propose un autre ordre de passage.','Grève des moulins|Prairie des saules|Bief du héron|Île des forges'],
 ['Pays de la Loire',147,212,'La fabrique à sons','De la fonderie au marais, les équipes de déco transforment le métal en lumière.','Marais de cuivre|Sablière de l’ouest|Chantier des grues|Fonderie des pluies'],
 ['Nouvelle-Aquitaine',163,317,'La caravane','Le convoi traverse les pins et les dunes. Surveille la charge et la fatigue des équipes.','Pinède aux échos|Palombière des brumes|Dune des résiniers|Hangar des embruns'],
 ['Auvergne-Rhône-Alpes',335,316,'La chambre des volcans','Une scène à flanc de montagne, des murs en basalte et des rafales à chaque montée.','Puy de cendre|Tunnel des métiers|Plateau du givre|Col de basalte'],
 ['Occitanie',242,409,'L’arc du sud','Les crews de la plaine et des causses se partagent les régies pour quatre nuits de rencontres.','Causse du milan|Arène des vignes|Salins roses|Cirque du tonnerre'],
 ['Provence & Corse',400,402,'Le dernier passage','La tournée s’achève entre les lavandes et le maquis. Réunis tous les savoir-faire du collectif.','Champ des cigales|Rocher de l’aube|Calanque du mistral|Maquis de la lune']
 ];
 const formats=[
 ['Balances','Règle les niveaux et trouve la couleur du lieu.',6,[1,0,2,6,5]],
 ['Relève','Donne le départ aux équipes et mémorise les passages.',10,[3,4,0,7,5]],
 ['Face B','Enchaîne les styles et dose les transitions entre platines.',12,[6,2,7,0,8]],
 ['Sous tension','Équilibre la charge et interviens sur les incidents.',16,[8,1,4,3,2]],
 ['Du crépuscule à l’aube','Coordonne le plateau complet jusqu’au dernier rappel.',21,[0,4,6,3,5,8,7,2,1]]
 ];
 const styles=['Tribe','Acid','Dub','Hardcore','Psytrance','Breakbeat','Techno','Hardtek','Jungle','Électro','Bass music','Trance'];
 const meteo=['Ciel dégagé','Brume','Pluie','Vent du large','Orage au loin','Gel'];
 const vehicules=[
 ['Fourgon',550,4,0,0],['Camion atelier',1100,8,40,4],['Porteur',1680,13,95,16],['Semi du collectif',2450,19,175,48]
 ];
 const cabinets=[['Bass-reflex',62,410,85,0,0],['Pavillon',86,530,115,22,3],['Double 18″',135,820,178,65,12],['Mur hybride',155,980,226,125,36],['MTH-46',92,760,184,190,48],['MHB-46',77,480,105,14,2],['EXEKUT · Double grave',163,1080,244,490,180]];
 const amplis=[['A2',2100,0,0],['A4',4200,24,3],['A8',8200,65,13],['A12',12000,135,36]];
 // Valeurs d'équilibrage du jeu. Un modèle de top s'achète une fois.
 // Nom, kg par tête, watts par tête, portée, prix.
 const tops=[['Compact 10″',19,175,55,0],['Coaxial 12″',24,260,83,45],['Pavillon 15″',31,360,122,115],['Double 12″',39,500,165,240],['Turbosound TMS-4',75,450,172,285],['EXEKUT · Tête à pavillons',85,650,208,410]];
 // Nom, kg, watts, points de jauge et prix du lot.
 const lumieres=[['Spots ambre',8,100,0,0],['Barres LED RVB',14,220,3,35],['Lyres mobiles',40,500,5,85],['Lasers croisés',28,380,7,160]];
 // Nom, kg, puissance, volume et prix du groupe.
 const groupes=[['Nomade 2 kW',45,2000,.35,0],['Relais 4,5 kW',95,4500,.72,45],['Convoi 10 kW',205,10000,1.3,90],['Centrale 15 kW',315,15000,1.9,220]];
 // Nom, puissance de la régie, points de fatigue évités et prix.
 const regies=[['Abri de toile',360,0,0],['Barnum',330,1,35],['Chapiteau',300,2,95],['Régie renforcée',270,3,180]];
 // Le poids et la puissance indiquent le supplément par rapport au kit fourni.
 // Les platines sont vendues par paire. La marge de rythme est en millisecondes.
 const platines=[['Vinyle 33',0,0,0,0],['Quartz 45',2,10,30,40],['Pulse numérique',4,20,60,100],['Orbit hybride',6,30,90,195]];
 const mixeurs=[['Duo 2 voies',0,0,0,0],['Dub 3 voies',1,5,2,30],['Spectrum 4 voies',2,10,4,85],['Matrix 6 voies',4,20,6,175]];
 const materiel={top:tops,lum:lumieres,regie:regies,groupe:groupes,platine:platines,mixeur:mixeurs};
 const stockParc=type=>type==='lum'?'lumieres':type+'s';
 const seuilParc=(type,i)=>type==='top'?(i===4?72:i===5?180:0):['regie','groupe','platine','mixeur'].includes(type)?vehicules[i][4]:0;
 const zoneVerte=c=>420+platines[c.parc.platine][3];
 const posteInitial=()=>({platine:0,platines:[0],mixeur:0,mixeurs:[0]});
 const parcInitial=()=>({top:0,nombre:2,tops:[0],groupe:0,groupes:[0],lumieres:[0],allumes:[0],regie:0,regies:[0],...posteInitial()});
 const noms=['Lou','Sam','Nour','Jo','Alix','Mika'];
 const roles=['Régie','Accueil','Lumière','Logistique'];
 const equipements=['Rack léger','Rangement vertical','Atelier mobile'];
 const decos=['Guirlandes','Toiles tendues','Prismes','Canopée','Néons','Forêt UV'];
 const couleurs=['#ff9367','#75e5c4','#9dbfff','#ff8cc4','#ffd261','#b190ff'];
 const cables=['Source','Console','Filtre','Ampli','Caissons'];
 const inRange=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
 const rng=x=>{x=(Math.imul(x^x>>>16,0x45d9f3b));x=Math.imul(x^x>>>16,0x45d9f3b);return (x^x>>>16)>>>0};
 const shuffle=(a,x)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rng(x+i)%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
 const init=()=>({version:1,parc:parcInitial(),scores:Array(240).fill(0),fer:18,nom:'Les Ondes',xp:0,truck:0,garage:[0],etat:[100,100,100,100],peinture:0,amenagement:0,
 cab:0,stock:[0],amp:0,amplis:[0],paires:1,hz:85,branche:false,equipe:[0,1,2,3],forme:[100,100,100,100,100,100],deco:0,actif:null,quotidien:'',bonus:0,record:0,temps:0,coop:0});
 const nb=c=>c.scores.filter(Boolean).length;
 function fiche(id){
   const spot=Math.floor(id/5),region=Math.floor(spot/4),type=id%5,seed=rng(id+318);
   const lieu=regions[region][5].split('|')[spot%4];
   const minutes=id===0?3:id===1?5:formats[type][2];
   return {id,spot,region,type,lieu,seed,nom:formats[type][0],minutes,style:styles[(spot*5+type*7)%styles.length],
     jauge:110+region*55+type*28+seed%42,hz:60+(seed%11)*5,deco:seed%6,ambiance:(spot+region)%4,
     charge:Math.min(900,120+region*54+type*30+(spot%4)*15),bpm:132+(seed%26)*2}
 }
 function ouvert(c,id){
   if(!inRange(id,0,239))return false;
   const f=fiche(id);
   return (f.region===0||c.scores.slice(0,f.region*20).every(Boolean))&&(!f.type||c.scores[id-1]>0)
 }
 function options(c,f){
   const v=vehicules[c.truck],ca=cabinets[c.cab],amp=amplis[c.amp];
   const p=c.parc,t=tops[p.top],generateur=groupes[p.groupe];
   const lum=p.allumes.map(i=>lumieres[i]);
   const somme=i=>lum.reduce((n,x)=>n+x[i],0);
   const attrait=somme(3),eclairage=somme(2);
   const paire=platines[p.platine],consoleDJ=mixeurs[p.mixeur];
   const masse=141+paire[1]+consoleDJ[1]+c.paires*ca[1]*2+p.nombre*t[1]+generateur[1]+somme(1)+c.amp*24+(c.amenagement===2?40:0);
   const volume=1+c.paires*ca[1]/95+p.nombre*(.18+p.top*.035)+generateur[3]+somme(1)*.008;
   const audio=c.paires*ca[2]*2+p.nombre*t[2];
   const puissance=regies[p.regie][1]+paire[2]+consoleDJ[2]+audio+c.deco*25+eclairage;
   const capacite=v[1]+(c.amenagement===0?40:0);
   const place=v[2]+(c.amenagement===1?2:0);
   const portee=c.paires*ca[3]*2+t[3]+(p.nombre===4?45:0)+20*c.amp;
   const fautes=[];
   if(masse>capacite||volume>place)fautes.push(['garage','Charge excessive. Change de véhicule ou réduis le mur.']);
   if(audio>amp[1])fautes.push(['sono','L’ampli sature. Réduis le mur ou change d’ampli.']);
   if(puissance>generateur[2])fautes.push(['sono','Groupe trop faible. Retire du matériel ou choisis un groupe plus puissant.']);
   if(c.etat[c.truck]<18)fautes.push(['garage','Répare le véhicule avant le départ.']);
   if(!c.branche)fautes.push(['sono','Relie les cinq éléments du signal.']);
   if(portee<f.charge)fautes.push(['sono','Portée insuffisante. Ajoute des paires ou construis des caissons.']);
   const ecart=Math.abs(f.hz-c.hz);
   const force=Math.round(c.equipe.reduce((sum,id,i)=>sum+c.forme[id]+(id%4===i?15:0),0)/4);
   const bonus=consoleDJ[3]+Math.max(0,10-Math.round(ecart*.55))+(c.deco===f.deco?5:0)+Math.floor(force/17);
   return {masse,capacite,volume,place,puissance,watts:generateur[2],audio,ampli:amp[1],attrait,eclairage,portee,ecart,force,bonus,fautes}
 }
 function fabriquer(c,type,i){
   if(!inRange(i,0,type==='cab'?cabinets.length-1:type==='top'?tops.length-1:3)||c.actif)return false;
   if(Object.hasOwn(materiel,type)){
     const p=c.parc,inventaire=p[stockParc(type)],prix=materiel[type][i].at(-1);
     if(!inventaire.includes(i)){
       if(c.fer<prix||nb(c)<seuilParc(type,i))return false;
       c.fer-=prix;inventaire.push(i)
     }
     if(type==='lum'){
       if(p.allumes.includes(i))p.allumes=p.allumes.filter(n=>n!==i);
       else p.allumes.push(i)
     }else{
       if(type==='top'&&p.top!==i)c.branche=false;
       p[type]=i
     }
     return true
   }
   const specs={truck:[vehicules,'garage',3],cab:[cabinets,'stock',4],amp:[amplis,'amplis',2]};
   if(!Object.hasOwn(specs,type))return false;
   const [liste,champs,j]=specs[type],piece=liste[i];if(!piece)return false;
   if(!c[champs].includes(i)){
     if(c.fer<piece[j]||nb(c)<piece[j+1])return false;
     c.fer-=piece[j];c[champs].push(i)
   }
   if(type!=='truck'&&c[type]!==i)c.branche=false;
   c[type]=i;return true
 }
 function affecter(c,role,membre){
   const ancien=c.equipe.indexOf(membre);
   if(ancien!==-1)c.equipe[ancien]=c.equipe[role];
   c.equipe[role]=membre
 }
 function rythmeInitial(){return {bons:0,verts:0,avanceMs:0}}
 function depart(c,id,mode='carriere',seed=rng(Date.now()),date=''){
   if(c.actif||!inRange(id,0,239)||!['carriere','defi','essai'].includes(mode))return false;
   const f=fiche(id),o=options(c,f);
   if(mode==='carriere'&&(!ouvert(c,id)||o.fautes.length))return false;
   c.actif={id,mode,date,seed,attrait:o.attrait,rythme:rythmeInitial(),ecouteMs:0,appels:Array(5).fill(null),meteo:rng(seed)%meteo.length,phase:'route',passages:0,essais:0,points:0,choix:-1,
     bonus:mode==='carriere'?o.bonus:10,nettoye:0,total:mode==='carriere'?f.minutes*4:mode==='defi'?8:2};
   return true
 }
 const routes=[
   ['Détour par les crêtes','Route sèche et vue panoramique. Prends soin du camion.',5,11,2],
   ['Accès direct','Le chemin est court et accidenté. Garde des forces pour la nuit.',14,4,3],
   ['Convoi solidaire','Prête une équipe au collectif voisin. Son renfort arrive pour le live.',9,13,7]
 ];
 const fatigue=(c,i)=>Math.max(1,routes[i][3]-regies[c.parc.regie][2]);
 function route(c,i){
   const a=c.actif;if(!a||a.phase!=='route'||!inRange(i,0,2))return false;
   const r=routes[i],temps=a.meteo;
   a.choix=i;a.phase='live';
   a.bonus+=r[4]+(i===temps%3?5:0);
   if(a.mode==='carriere'){
     c.etat[c.truck]=Math.max(0,c.etat[c.truck]-Math.max(1,r[2]+(temps>1?4:0)-(c.amenagement===2?5:0)));
     const perte=fatigue(c,i);
     c.forme=c.forme.map((v,id)=>c.equipe.includes(id)?Math.max(10,v-perte):Math.min(100,v+35))
   }
   return true
 }
 const incidents=[
   ['Un micro accroche','Régie'],['File à l’entrée','Accueil'],['Un projecteur s’éteint','Lumière'],['Le câble manque','Logistique'],
   ['La basse sature','Régie'],['Des arrivants cherchent le point d’eau','Accueil'],['L’artiste veut un noir plateau','Lumière'],['La bâche se détache','Logistique'],
   ['Le retour du DJ se coupe','Régie'],['Le coin repos est plein','Accueil'],['Le ciel s’éclaircit, coupe les faisceaux','Lumière'],['Le camion doit repartir','Logistique']
 ];
 const pads=['Kick','Clap','Acide','Écho'];
 const teintes=['Ambre','Menthe','Bleu','Rose'];
 const familles=['Rythme','Niveaux','Égalisation','Mémoire','Régie de scène','Éclairage','Transition DJ','Boucles','Distribution'];
 // À chaque chapitre son exercice. Les rappels mélangent les étapes déjà visitées.
 const specialites=[
   ['Signaux du phare','Court vaut un point, long en vaut deux. Additionne les deux éclats.',(r,i)=>{
     const x=1+r%2,y=1+(r>>3&1);return [['1','2','3','4'],(x===1?'Court':'Long')+' + '+(y===1?'court':'long'),x+y-1]
   }],
   ['Atelier de la scierie','Pour chaque caisson il faut deux flancs et deux faces. Compte les planches.',(r,i,j)=>[['4','8','12','16'],(j+1)+' × caisson',j]],
   ['Vent du terril','Place la toile du côté opposé au vent.',(r,i,j)=>{
     const b=['Nord','Est','Sud','Ouest'];return [b,'Vent du '+b[(j+2)%4],j]
   }],
   ['Métro de nuit','Déclenche sur le prochain temps de la boucle à quatre temps. Après 4, reviens au 1.',(r,i,j)=>[['1','2','3','4'],'Après le '+(j||4),j]],
   ['Verrière','Deux projecteurs se superposent. Retrouve la couleur de la lumière.',(r,i,j)=>[['Jaune','Cyan','Magenta','Blanc'],['Vert + rouge','Bleu + vert','Rouge + bleu','Rouge + vert + bleu'][j],j]],
   ['Échos de la carrière','Coupe le retour qui répète deux fois le même son.',(r,i,j)=>{
     const sons=shuffle(pads,r);return [sons,sons[j]+' · '+sons[(j+1)%4]+' · '+sons[j],j]
   }],
   ['Traversée','Un bac transporte trois caisses à la fois. Choisis le nombre de voyages.',(r,i,j)=>[['1','2','3','4'],(3*j+1+r%3)+' caisse(s)',j]],
   ['Fonderie','Répartis la réserve à parts égales entre deux scènes.',(r,i,j)=>[['1 kW','2 kW','3 kW','4 kW'],(2*j+2)+' kW à partager',j]],
   ['Entre les pins','Replace les équipes dans le bon ordre. Lou, Sam, Nour, Jo puis Lou.',(r,i,j)=>{
     const b=noms.slice(0,4);return [b,'Qui prend la suite de '+b[(j+3)%4]+' ?',j]
   }],
   ['Pression du volcan','Ouvre le canal le moins chargé.',(r,i,j)=>{
     const b=shuffle([1,2,3,4],r).map(n=>(n*15+r%15)+' %');return [b,'La charge minimale',b.findIndex(x=>parseInt(x)<30)]
   }],
   ['Arc du sud','Envoie les percussions deux crans plus loin sur une boucle de quatre pads.',(r,i,j)=>[['1','2','3','4'],'Départ · pad '+((j+2)%4+1),j]],
   ['Dernier lever','Complète la mesure de huit temps avec le bon nombre de kicks.',(r,i,j)=>[['1','2','3','4'],(7-j)+' temps joués sur 8',j]]
 ];
 function partition(a){
   const f=fiche(a.id),n=a.passages,k=rng(a.seed+19*n+f.seed),table=formats[f.type][3];
   const escale=f.type===4&&n%8===7?k%(f.region+1):f.region;
   const style=n%8===1?21:n%4===3?9+escale:n%7===6?4:n%11===10?(k%9):table[(n+Math.floor(n/table.length)+a.id)%table.length];
   const motif=Array.from({length:5},(_,i)=>rng(k+i*5+19)%4);
   const actions=motif.map((cible,i)=>{
     let b,p,sol=cible;
     const r=rng(k+91*i+1);
     if(style===0){b=pads;p='Lance le pad '+b[sol]}
     if(style===1){const ref=42+r%38;b=[-8,-4,4,8].map(t=>(t>0?'+':'')+t);p='De '+ref+' à '+(ref+[-8,-4,4,8][sol])+' %'}
     if(style===2){b=['Sub','Bas','Médium','Aigu'];p='Isole '+[40,140,900,7400][sol]+' Hz'}
     if(style===3){b=pads;p='Rejoue le motif · note '+(i+1)}
     if(style===4){const x=incidents[r%incidents.length];b=roles;p=x[0];sol=b.indexOf(x[1])}
     if(style===5){b=teintes;p=['Éclaire en ','Contre-jour ','Stroboscope simulé · ','Bord de scène ','Régie '][i]+b[sol]}
     if(style===6){b=['A','A +','B +','B'];p=['A seul','Avant-plan A','Avant-plan B','B seul'][sol]+' · fondu'}
     if(style===7){b=['1 temps','2 temps','4 temps','8 temps'];p='Boucle de '+[1,2,4,8][sol]+' temps'}
     if(style===8){b=['1 kW','2 kW','3 kW','4 kW'];const part=1+r%4;p='Réserve · '+(part+sol+1)+' kW moins '+part+' kW'}
     if(style===21){b=['Kick','Reverse','Scratch','Drop'];p='Joue le pad '+b[sol]}
     else if(style>=9)[b,p,sol]=specialites[escale][2](r,i,sol);
     return {b,p,sol}
   });
   const apercu=style===3?motif.map(i=>pads[i]).join(' · '):'';
   if(style===21)return {style,actions,apercu,titre:'Remix live',aide:'Les quatre pads transforment le son en cours. Vise le centre pour faire danser le public.'};
   if(style>=9)return {style,actions,apercu,titre:specialites[escale][0],aide:specialites[escale][1]};
   return {style,actions,apercu,titre:familles[style],aide:[
     'Frappe près du centre pour faire monter l’ambiance.','Choisis l’écart entre le niveau actuel et la cible.',
     'Sub < 80 Hz · Bas < 300 Hz · Médium < 3 kHz · Aigu au-delà.','Mémorise cinq pads. La séquence disparaît après le premier appel.',
     'Envoie le bon membre du collectif.','Éclaire la scène dans la couleur demandée.',
     'A et B isolent une platine. Le + indique la dominante.','Choisis la durée de la boucle demandée.',
     'Calcule la puissance encore disponible.'][style]}
 }
 // L'avance raccourcit le set, sans changer l'horloge audio ni les appels de 3 s.
 function restantMs(a){return Math.max(0,(a.total-a.passages)*15000-a.ecouteMs-a.rythme.avanceMs)}
 function restant(a){return restantMs(a)/1000}
 function ambiance(a){
   const bons=a.appels.filter(Boolean).length;
   const precis=a.appels.filter(x=>x===2).length;
   return Math.min(100,40+7*bons+2*precis+Math.round(bons*a.bonus/5))
 }
 function repondre(a,ok,juste,mode){
   if(a.phase!=='live')return 0;
   const i=Math.floor(a.ecouteMs/3000);
   if(a.appels[i]!==null)return 0;
   const avant=ambiance(a);
   a.appels[i]=ok?(juste?2:1):0;
   if(mode==='rythme'&&ok){
     const r=a.rythme;
     r.bons++;if(juste)r.verts++;
     if(r.bons===3){
       r.avanceMs+=Math.min(restantMs(a),r.verts===3?30000:10000);
       r.bons=0;r.verts=0;
       if(!restantMs(a))a.phase='tri'
     }
   }
   return ambiance(a)-avant
 }
 function avancerEcoute(c,ms){
   const a=c.actif;
   if(!a||a.phase!=='live'||!Number.isSafeInteger(ms)||ms<=0)return false;
   const avant=a.ecouteMs,ecoule=avant+Math.min(ms,restantMs(a));
   c.temps+=Math.floor(ecoule/1000)-Math.floor(avant/1000);
   const mesures=Math.floor(ecoule/15000);
   a.ecouteMs=ecoule%15000;
   if(mesures){
     a.points+=ambiance(a)+40*(mesures-1);
     a.appels.fill(null);
     a.passages+=mesures;a.essais+=mesures
   }
   if(!restantMs(a))a.phase='tri';
   return mesures>0||a.phase==='tri'
 }
 function affluence(a,jauge=fiche(a.id).jauge){
   const live=a.phase==='live';
   // Si le bonus termine le set au milieu d'une mesure, compter seulement
   // les appels réellement proposés et conserver la dernière bonne réponse.
   const avance=a.rythme.avanceMs;
   const appelsFin=!live&&avance?Math.max(Math.ceil(a.ecouteMs/3000),a.appels.findLastIndex(x=>x!==null)+1):0;
   const bonus=live||appelsFin?ambiance(a)-40:0;
   const portion=live?a.ecouteMs/15000:appelsFin/5;
   const enCours=live?(40+bonus)*portion:40*portion+Math.min(60*portion,bonus);
   const score=(a.passages+portion)>0?Math.round((a.points+enCours)/(a.passages+portion)):40+bonus;
   const spectateurs=note=>Math.min(jauge,Math.round(jauge*(.25+.75*note/100+(a.attrait||0)/100)));
   const publicN=spectateurs(score);
   if(!live)return {score,publicN,foule:publicN};
   // Les arrivées naturelles continuent même après une série parfaite.
   // La foule rejoint la scène selon le temps restant et l'ambiance.
   const progression=1-restantMs(a)/(15000*a.total);
   const debut=Math.round(.12*jauge);
   const duree=Math.max(1,Math.ceil((a.total*15000-avance)/3000))/5;
   const gain=a.points-40*a.passages+Math.min(bonus,60*(duree-a.passages));
   const base=spectateurs(40);
   const arrivees=Math.round((base-debut)*(1-(1-progression)**1.55));
   const cible=spectateurs(Math.min(100,Math.round(40+gain/duree)));
   const foule=Math.max(0,Math.min(jauge,debut+arrivees+cible-base));
   return {score,publicN,foule}
 }
 // Simulation d'une mesure pour les commandes Admin et les tests de carrière.
 function validerMesure(c,reponses){
   const a=c.actif;
   if(!a||a.phase!=='live'||reponses.length!==5)throw Error('Mesure incomplète');
   const p=partition(a);
   const fin=Math.min(5,Math.ceil((a.ecouteMs+restantMs(a))/3000));
   for(let i=Math.floor(a.ecouteMs/3000);i<fin;i++){
     if(a.appels[i]!==null)continue;
     const r=reponses[i];
     a.appels[i]=r?.id===p.actions[i].sol?(r.juste?2:1):0
   }
   const bons=a.appels.filter(Boolean).length;
   avancerEcoute(c,15000-a.ecouteMs);
   return {ok:true,bons}
 }
 const dechets=['Canette','Carton','Bouteille','Mégot','Gobelet consigné','Bocal','Sac en papier','Emballage souillé','Verre consigné'];
 const bacs=['Recyclage','Verre','Déchets','Consigne'];
 function tri(a){
   const id=shuffle([0,1,2,3,4,5,6,7,8],a.seed)[a.nettoye];
   return {nom:dechets[id],bac:[0,0,1,2,3,1,0,2,3][id]}
 }
 function ranger(c,i){
   const a=c.actif;
   if(!a||a.phase!=='tri'||tri(a).bac!==i)return false;
   a.nettoye++;
   if(a.nettoye>=6)a.phase='bilan';
   return true
 }
 function finir(c){
   const a=c.actif;if(!a||a.phase!=='bilan')throw Error('Nuit inachevée');
   const f=fiche(a.id),{score,publicN}=affluence(a);
   const premiere=a.mode==='carriere'&&!c.scores[a.id];
   let fer=0,xp=0;
   if(a.mode==='carriere'){
     c.scores[a.id]=Math.max(c.scores[a.id],score);
     fer=premiere?19+f.type+Math.floor(score/15):8;
     xp=score+(premiere?50:0);
     c.record=Math.max(c.record,publicN)
   }
   if(a.mode==='defi'&&c.quotidien!==a.date){c.quotidien=a.date;c.bonus++;fer=9;xp=50}
   c.fer+=fer;c.xp+=xp;c.actif=null;
   return {score,publicN,fer,xp,premiere,id:a.id,mode:a.mode,avanceMs:a.rythme.avanceMs}
 }
 function restaurer(x){
   const c=init(),valide=cond=>{if(!cond)throw Error('Sauvegarde de carrière invalide')};
   valide(x&&x.version===1);
   const plage=(v,n,m)=>Array.isArray(v)&&v.length===n&&v.every(i=>inRange(i,0,m));
   valide(plage(x.scores,240,100)&&plage(x.etat,4,100)&&plage(x.forme,6,100)&&plage(x.equipe,4,5)&&new Set(x.equipe).size===4);
   for(const k of ['garage','amplis','stock']){
     const n=k==='stock'?cabinets.length:4;
     valide(Array.isArray(x[k])&&x[k].length<=n&&x[k].includes(0)&&x[k].every(i=>inRange(i,0,n-1)));
   }
   for(const [k,min,max] of [['truck',0,3],['cab',0,cabinets.length-1],['amp',0,3],['paires',1,4],['hz',60,110],['peinture',0,5],['amenagement',0,2],['deco',0,5]])valide(inRange(x[k],min,max));
   valide(x.garage.includes(x.truck)&&x.stock.includes(x.cab)&&x.amplis.includes(x.amp));
   for(const k of ['xp','fer','bonus','record','temps','coop'])valide(inRange(x[k],0,1e9));
   valide(typeof x.branche==='boolean'&&typeof x.nom==='string'&&x.nom.length<=30&&typeof x.quotidien==='string'&&x.quotidien.length<=10);
   for(const k of Object.keys(c))c[k]=x[k];
   // Avant la régie indépendante, chaque ampli acquis donnait sa tente.
   const anciennesTentes=x.parc===undefined||(x.parc?.regie===undefined&&x.parc?.regies===undefined);
   const repriseRegie=()=>({regie:c.amp,regies:[...new Set(c.amplis)]});
   if(x.parc===undefined){
     // Les anciennes tournées avaient deux ou quatre têtes automatiques.
     c.parc={...parcInitial(),...repriseRegie()};c.parc.nombre=c.paires>=3?4:2;
     const charge=options(c,fiche(0)).puissance;
     const groupe=groupes.findIndex(g=>g[2]>=charge);
     if(groupe>0){c.parc.groupe=groupe;c.parc.groupes.push(groupe)}
   }else{
     const p={...x.parc,...(anciennesTentes?repriseRegie():{})};
     const poste=posteInitial();
     if(Object.keys(poste).every(k=>!Object.hasOwn(p,k)))Object.assign(p,poste);
     valide(p&&[2,4].includes(p.nombre));
     for(const k of ['tops','groupes','lumieres','allumes','regies','platines','mixeurs']){
       const l=p[k],n=k==='tops'?tops.length:4;
       valide(Array.isArray(l)&&l.length<=n&&new Set(l).size===l.length&&l.every(i=>inRange(i,0,n-1))&&(k==='allumes'||l.includes(0)))
     }
     valide(p.platines.includes(p.platine)&&p.mixeurs.includes(p.mixeur));
     valide(p.regies.includes(p.regie)&&p.tops.includes(p.top)&&p.groupes.includes(p.groupe)&&p.allumes.every(i=>p.lumieres.includes(i)));
     c.parc=parcInitial();
     for(const k of Object.keys(c.parc))c.parc[k]=p[k]
   }
   if(x.preparation){
     const {cables,revision,mission}=x.preparation;
     valide(inRange(cables,0,4)&&inRange(revision,0,2)&&inRange(mission,0,239));
     c.preparation={cables,revision,mission}
   }
   if(x.actif){
     const a={rythme:rythmeInitial(),serie:0,verts:0,gagnes:0,utilises:0,ecouteMs:0,accelere:false,appels:Array(5).fill(null),...x.actif};
     c.actif=a;
     if(a.attrait===undefined)a.attrait=0;
     valide(inRange(a.attrait,0,15));
     valide(inRange(a.serie,0,2)&&inRange(a.verts,0,a.serie)&&typeof a.accelere==='boolean');
     valide(inRange(a.gagnes,0,Math.floor(a.passages*5/3)*30)&&inRange(a.utilises,0,a.gagnes)&&a.gagnes%10===0&&a.utilises%10===0);
     valide(inRange(a.id,0,239)&&['carriere','defi','essai'].includes(a.mode)&&['route','live','tri','bilan'].includes(a.phase));
     valide(a.total===(a.mode==='carriere'?fiche(a.id).minutes*4:a.mode==='defi'?8:2));
     valide(inRange(a.seed,0,0xffffffff)&&inRange(a.passages,0,a.total)&&inRange(a.nettoye,0,6)&&inRange(a.meteo,0,5)&&inRange(a.points,0,a.passages*100)&&inRange(a.bonus,0,60)&&inRange(a.essais,a.passages,1e8));
     valide(typeof a.date==='string'&&a.date.length<=10&&inRange(a.choix,-1,2));
     valide((a.phase==='route')===(a.choix===-1));
     valide(inRange(a.ecouteMs,0,14999));
     if(a.phase==='route')valide(!a.essais&&!a.ecouteMs);
     if(a.phase==='route'||a.phase==='live')valide(!a.nettoye);
     const r=a.rythme;
     valide(r&&inRange(r.bons,0,2)&&inRange(r.verts,0,r.bons)&&inRange(r.avanceMs,0,a.total*15000));
     valide(Array.isArray(a.appels)&&a.appels.length===5&&a.appels.every((v,i)=>
       v===null||((a.phase==='live'||r.avanceMs>0)&&i<=Math.floor(a.ecouteMs/3000)&&inRange(v,0,2))));
     const maxBons=a.passages*5+a.appels.filter(Boolean).length;
     valide(r.bons<=maxBons&&r.avanceMs<=Math.floor((maxBons-r.bons)/3)*30000);
     valide(r.avanceMs<=15000*(a.total-a.passages)-a.ecouteMs);
     if(a.phase==='live')valide(r.avanceMs%10000===0);
     // Convertir une seule fois les secondes déjà déduites par les anciennes versions.
     if(a.accelere){
       valide(!a.utilises&&!r.avanceMs);
       const acquis=Math.min(a.total*15000,a.passages*15000+a.ecouteMs+a.gagnes*1000);
       const mesures=Math.floor(acquis/15000);
       if(a.passages)a.points=Math.round(a.points*mesures/a.passages);
       a.essais+=mesures-a.passages;a.passages=mesures;a.ecouteMs=acquis%15000
     }
     for(const cle of ['serie','verts','gagnes','utilises','accelere'])delete a[cle];
     valide((a.phase==='tri'||a.phase==='bilan')===(restant(a)===0)&&((a.phase==='bilan')===(a.nettoye===6)));
   }else c.actif=null;
   return c
 }
 const duree=c=>c.scores.reduce((m,s,i)=>m+(s?fiche(i).minutes:0),0);
 return {init,restaurer,fiche,nb,duree,ouvert,options,fabriquer,affecter,depart,route,partition,ambiance,repondre,restant,affluence,avancerEcoute,validerMesure,tri,ranger,finir,
   regions,formats,styles,specialites,meteo,vehicules,cabinets,amplis,tops,groupes,lumieres,regies,platines,mixeurs,stockParc,zoneVerte,seuilParc,fatigue,noms,roles,equipements,decos,couleurs,cables,routes,bacs,rng,shuffle,pads};
})();
if(typeof module!=='undefined')module.exports=Carriere;
