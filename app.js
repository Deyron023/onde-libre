'use strict';
(async()=>{
const $=sel=>document.querySelector(sel);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const paths={
 mountain:'M2 19 9 5l4 7 3-5 6 12ZM6 11l3 2 2-3',
 box:'M12 2 2 7v10l10 5 10-5V7ZM2 7l10 5 10-5M12 12v10M7 5l10 5',
 disc:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 12q1-6 7-7m0 14q6-1 7-7',
 flag:'M5 22V4q4-3 8-1t7 0v11q-3 2-7 0t-8 1',
 settings:'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h6m4 0h8M8 4a2 2 0 1 0 .1 0M16 10a2 2 0 1 0 .1 0M11 16a2 2 0 1 0 .1 0',
 volume:'M3 9h4l5-4v14l-5-4H3Zm13-1q4 4 0 8m3-11q6 7 0 14',
 muted:'M3 9h4l5-4v14l-5-4H3Zm13 0 6 6m0-6-6 6',
 cloud:'M6 19a5 5 0 0 1 0-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1-1 9Z',
 out:'M6 18 18 6M7 6h11v11',close:'M5 5l14 14m0-14L5 19',arrow:'M3 12h17m-7-7 7 7-7 7',
 prev:'M5 5v14M19 5 8 12l11 7Z',next:'M19 5v14M5 5l11 7-11 7Z',play:'M6 4v16l14-8Z',pause:'M6 5h4v14H6zm8 0h4v14h-4z',
 check:'M4 13l5 5L21 6',pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 transport:'M2 17V6h12v11H9M2 17h2m10-8h4l4 5v3h-2m-6 0h2M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 sono:'M5 2h14v20H5Zm11 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0M13 6a1 1 0 1 1-2 0 1 1 2 0',
 radio:'M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 8q-4 4 0 8m8-8q4 4 0 8M5 5q-7 7 0 14m14-14q7 7 0 14',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 people:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a7 5 0 0 1 14 0v2M16 4q6 4 0 8m2 3q5 1 4 6',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2'
};
const ico=(id,n=19)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="${['play','pause','next','prev'].includes(id)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(n=>n.outerHTML=ico(n.dataset.icon));
const action=(go,label,cls='',attrs='')=>`<button data-go="${go}" class="${cls}" ${attrs}>${label}</button>`;
const mini=(go,icon,title,cls='')=>action(go,ico(icon),cls,`title="${title}" aria-label="${title}"`);
const principal=(go,label,disabled=false)=>action(go,label+ico('arrow'),'primary',disabled?'disabled':'');
const titre=n=>String(n).padStart(2,'0'), fmt=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2});
const {lieux,missions,vehicules,etat}=Jeu;
const dialog=$('#panel'),content=$('#content'),inscrire=$('#toast'),paint=paysage($('#scene'));
const key='onde-libre.beta.v1';
let flashTimer,screen='',musicPage='studio',live=null,reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let fold=false;
function flash(txt){inscrire.textContent=txt;inscrire.classList.add('visible');clearTimeout(flashTimer);flashTimer=setTimeout(()=>inscrire.classList.remove('visible'),3800)}
function validate(o){
  const limits={etape:[0,9],xp:[0,1e9],nuits:[0,1e7],record:[0,400],spot:[0,3],premier:[-1,3],camion:[-1,2],sub:[2,8],top:[2,4],groupe:[0,2],lumiere:[0,2],gain:[0,100]};
  const fresh=Jeu.init();
  for(let [k,[a,b]] of Object.entries(limits)){
    if(!Number.isInteger(o[k])||o[k]<a||o[k]>b)throw Error('Valeur de partie invalide');
    fresh[k]=o[k]
  }
  if(!Array.isArray(o.cables)||o.cables.length!==3||!o.cables.every(x=>typeof x==='boolean')||o.sub%2||o.top%2)throw Error('Kit illisible');
  if((o.etape>=2&&o.camion<0)||vehicules[o.camion]?.mission>o.etape||
    [0,0,5,8][o.spot]>o.etape||[0,5,8][o.groupe]>o.etape||[0,3,7][o.lumiere]>o.etape||
    (o.top>2&&o.etape<7)||(o.sub>2&&o.etape<6)||(o.sub>4&&o.etape<8))
    throw Error('Matériel incompatible avec la progression');
  fresh.cables=o.cables;
  for(let k of ['source','debut'])fresh[k]=typeof o[k]==='string'?o[k].slice(0,120):'';
  fresh.historique=(Array.isArray(o.historique)?o.historique:[]).filter(b=>b&&lieux.some(l=>l.nom===b.lieu)&&Number.isInteger(b.public)&&Number.isInteger(b.ambiance)).slice(0,10).map(({lieu,public:p,ambiance})=>({lieu,public:p,ambiance}));
  return fresh
}
function contenuCompte(mode){
  const x=profils.afficher(mode);
  return `<span role="status" class="${x.alerte?'warn':''}">${esc(x.message)}</span>${x.detail?'<span class="fm-detail">'+esc(x.detail)+'</span>':''}${x.boutons.map(([id,n])=>'<button type="button" data-sync="'+id+'">'+esc(n)+'</button>').join('')}`
}
function cadreCompte(mode){
  return '<div class="fm-progression" data-partie="'+mode+'">'+contenuCompte(mode)+'</div>'
}
function actualiserCompte(){
  document.querySelectorAll('[data-partie]').forEach(x=>{x.innerHTML=contenuCompte(x.dataset.partie)})
}
const attenteProfil=document.createElement('div');
attenteProfil.id='fm-attente';attenteProfil.setAttribute('role','status');
attenteProfil.textContent='Onde Libre · Recherche de ta sauvegarde…';document.body.append(attenteProfil);
const profils=await ProfilsFM.demarrer({actif:Club.surSite,notifier:()=>queueMicrotask(actualiserCompte)});
const memoireRapide=profils.ouvrir('rapide',key,Jeu.init,validate);
attenteProfil.remove();
let s=memoireRapide.debut;
let attente='';
function sauvegarde(){return JSON.stringify(attente&&!s.source?{...s,source:attente}:s)}
function save(mode='auto'){
  const ok=memoireRapide.ecrire(JSON.parse(sauvegarde()),mode);
  if(!ok)flash(memoireRapide.erreur);
  return ok
}
function chargerRapide(partie){
  if(!memoireRapide.ecrire(partie,'restaurer'))return flash(memoireRapide.erreur);
  appliquerRapide(partie);flash('Partie rapide chargée.')
}
function appliquerRapide(partie){
  arret();attente='';s=partie;historiqueAdmin.rapide.length=0;
  selected=s.source||sources()[0].id;ensureMusic();Remix.direct();Remix.preparer(song());close();render()
}
let regie=null,tour=null,collection=[];
const sources=()=>[...collection,...Son.motifs.slice(0,3+Math.floor((tour?.avance||0)/20)).map((m,i)=>({...m,id:'studio-'+i,index:i,kind:'studio'})),...Son.fichiers];
let selected=s.source||sources()[0].id,pending=false;

const song=()=>sources().find(a=>a.id===selected)||sources()[0];
function ensureMusic(){
  attente='';
  if(s.source&&!sources().some(x=>x.id===s.source)&&!Remix.retrouver(s.source)){
    if(/^(local|playlist|album)-/.test(s.source))attente=s.source;
    s.source='';selected=sources()[0].id
  }
}
function indexe(){
  if(!attente||s.source)return;
  const piste=Remix.retrouver(attente);
  if(!piste)return;
  s.source=piste.id;attente='';
  if(!Son.id&&!pending&&!regie.enCours&&selected===sources()[0].id){
    choose(piste.id);musicPage='file';Remix.liste()
  }
  render();
  if(screen==='start')depart();
  if(screen==='musique')musique()
}
function openPanel(type,pre,title,html,wide=false){
  const scroll=screen===type?content.scrollTop:0;
  screen=type;$('#kicker').textContent=pre;$('#modalName').textContent=title;
  dialog.classList.toggle('wide',wide);content.innerHTML=html;
  if(!dialog.open)dialog.showModal();
  content.scrollTop=scroll
}
function suspendre(){
  if(pending)arret();
  else{if(Son.media)Son.media.loop=true;Son.suspend()}
}
function close(){if(screen==='musique')suspendre();dialog.close();screen=''}
dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.x||e.clientX>b.right||e.clientY<b.y||e.clientY>b.bottom)close()}});

function objectif(){
  const m=missions[s.etape]||['À toi la vallée','Tous les lieux et le matériel sont disponibles. Essaie de battre ton record.','Préparer une nuit','Tout débloqué','spot'];
  if(s.etape===8&&s.spot===3)return [...m.slice(0,2),s.lumiere===2?'Lancer la nuit':'Activer les lasers',m[3],s.lumiere===2?'start':'sono'];
  if([6,7].includes(s.etape)&&s.spot===s.premier)return [...m.slice(0,2),'Changer de spot',m[3],'spot'];
  if(s.etape===7&&!etat(s).grand)return [...m.slice(0,2),'Régler la sono',m[3],'sono'];
  if(s.etape===7&&s.source&&s.source!==s.debut)return [...m.slice(0,2),'Lancer la nuit',m[3],'start'];
  return m
}
const controls=[['spot','pin','Spot'],['transport','transport','Transport'],['sono','sono','Sono'],['musique','disc','Set']];
function render(){
  const e=etat(s),l=lieux[s.spot],m=objectif();
  $('#niveau').innerHTML=`<span class="hex">${1+Math.floor(s.xp/150)}</span><span class="xp"><b>Niveau ${1+Math.floor(s.xp/150)}</b>${s.xp} XP<em><i></i></em></span>`;
  $('#niveau .xp i').style.width=s.xp%150/1.5+'%';
  $('#weather').innerHTML=`<span>${ico('pin',17)} ${l.nom}</span><b>${ico(l.meteo==='Clair'?'sun':'cloud',17)} ${l.meteo}</b> <b>${ico('clock',16)} ${live?['22:00','00:00','03:00','05:30'][live.tour]:'19:30'}</b>`;
  document.body.classList.toggle('perform',!!live);
  $('#mission').classList.toggle('fold',fold);
  $('#mission').innerHTML=`<div class="row cap"><small>${ico('flag',15)} ${s.etape===9?'MODE LIBRE':'MISSION '+titre(s.etape+1)+' / 09'}</small>${action('fold',fold?'+':'−','compact',`aria-label="${fold?'Développer':'Réduire'} la mission"`)}</div>
  <h1>${m[0]}</h1><p>${m[1]}</p><div class="reward">${ico(s.etape===9?'people':'box',17)} ${s.etape===9?'Record de '+s.record+' personnes':m[3]+' <b>+50 XP</b>'}</div>
  ${principal(m[4],m[2])}`;
  const ok=[s.etape>=1,s.camion>=0&&!e.erreurs.some(x=>x[0]==='transport'),s.etape>=3&&!e.erreurs.some(x=>x[0]==='sono'),!!s.source];
  $('#dock').innerHTML=controls.map(([id,ic,n],i)=>action(id,ico(ic,22)+`<span>${n}</span>${ok[i]?ico('check',14):''}`,(id===m[4]?'focus ':'')+(ok[i]?'ok':''))).join('')+action('start',ico('play',16)+'<span>Lancer la nuit</span>','launch '+(e.pret&&s.etape>=4?' ready':'')); 
  $('#sceneTags').innerHTML=`${action('transport',ico('transport',16)+(s.camion<0?'Transport':vehicules[s.camion].nom),'tag van')}${action('sono',ico('sono',16)+'Mur de son','tag rig')}${action('musique',ico('disc',16)+'Régie','tag mix')}`;
  const zone=$('#mix-rapide');
  if(!live){zone.hidden=true;zone.innerHTML=''}
  else if(zone.hidden){zone.hidden=false;zone.innerHTML=Remix.compact('rapide')}
}
function progression(type){
  const stage=s.etape;
  Jeu.preparer(s,type);save();render();
  if(s.etape!==stage&&!memoireRapide.erreur)flash('Mission réussie · +50 XP · '+missions[stage][3]);
}
function avancer(type){
  const stage=s.etape;progression(type);
  if(s.etape===stage&&type==='spot'&&s.etape===5){$('#kicker').textContent='Choisis un autre lieu pour cette mission.';return}
  close()
}
function spots(){
  openPanel('spot','Repérage · Massif des échos','Où poser le son ?',`<div class="grid spots">${lieux.map((l,i)=>{
    const lock=[0,0,5,8][i]>s.etape;
    return action('spot-'+i,`<div class="poster p${i}"><i></i><small>${l.altitude}</small>${lock?ico('lock'):s.spot===i?ico('check'):''}</div><div class="in"><h3>${l.nom}</h3>
      <p>${l.note}</p><small>${lock?'Après la mission '+[0,0,5,8][i]:l.cap+' places · gain max '+l.seuil+' %'}</small></div>`,'card '+(s.spot===i?'on':''),lock?'disabled':'')
  }).join('')}</div>`,true)
}
const meter=(name,n,max,unit)=>`<div class="meter ${n>max?'warn':''}"><div class="row"><b>${name}</b><span>${fmt(n)} / ${fmt(max)} ${unit}</span></div><progress max="${max}" value="${n}"></progress></div>`;
function transport(){
  if(!s.etape)return openPanel('transport','Transport','La tournée se prépare',`<p>Réserve ton premier terrain pour que le collectif te confie le fourgon.</p>${principal('spot','Voir les spots')}`);
  const e=etat(s);
  openPanel('transport','Logistique · prêt gratuit','Choisis ton véhicule',`<p>Chargement actuel · <b>${e.kilos} kg</b> et <b>${fmt(e.volume)} m³</b>. Groupe, câbles et régie compris.</p>${vehicules.map((v,i)=>{
    const lock=s.etape<v.mission,no=e.kilos>v.poids||e.volume>v.volume;
    return action('camion-'+i,`${ico('transport',30)}<span><strong>${v.nom}</strong>${v.poids} kg · ${v.volume} m³</span><small>${lock?'Mission '+v.mission+' '+ico('lock',14):no?'Charge trop grande':s.camion===i?'À bord':'Choisir '+ico('arrow',14)}</small>`,'line '+(s.camion===i?'on':''),lock||no?'disabled':'')
  }).join('')}${s.camion!==-1?principal('sono','Voir la sono'):''}`)
}
function sono(){
  if(s.etape<2)return openPanel('sono','Matériel','Kit stéréo',`<p>Deux subs, deux têtes et un groupe de 2 kW attendent le fourgon. Choisis ton moyen de transport pour commencer.</p>${principal('transport','Voir le transport')}`);
  const e=etat(s), v=vehicules[s.camion],too=e.erreurs.some(x=>x[0]==='transport');
  const stepper=(key,label,max,mini=0,step=1)=>`<div class="row param"><span>${label}</span>${action('minus-'+key,'−','square',`aria-label="Retirer · ${label}" ${s[key]<=mini?'disabled':''}`)}<b>${s[key]}</b>${action('add-'+key,'+','square',`aria-label="Ajouter · ${label}" ${s[key]>=max?'disabled':''}`)}</div>`;
  const segment=(key,values,req)=>`<div class="seg">${values.map((t,i)=>action('set-'+key+'-'+i,t+(req[i]>s.etape?' '+ico('lock',13):''),s[key]===i?'on':'',s.etape<req[i]?'disabled title="Mission '+req[i]+'"':'')).join('')}</div>`;
  openPanel('sono','Atelier · '+v.nom,'Ton mur de son',`<div class="grid"><div>
    <h3>Enceintes par paire</h3>
    ${stepper('sub','Subs',s.etape>=8?8:s.etape>=6?4:2,2,2)}
    ${stepper('top','Têtes',s.etape>=7?4:2,2,2)}
    <p class="tiny">${s.etape<6?'La deuxième paire de subs arrive après la mission 6.':'Chaque paire de subs ajoute 146 kg et 1 040 W.'}</p>
    <h3>Groupe</h3>${segment('groupe',['2 kW','4,5 kW','7,5 kW'],[0,5,8])}
    <h3>Éclairage</h3>${segment('lumiere',['Éteint','Ambre','Lasers'],[0,3,7])}
    </div><div><h3>Branche les trois câbles</h3>
    ${['Groupe → Régie','Régie → Ampli','Ampli → Mur'].map((t,i)=>action('cable-'+i,`<i></i><b>${t}</b>${s.cables[i]?ico('check',16):'Relier'}`,'wire '+(s.cables[i]?'on':''),'aria-pressed="'+s.cables[i]+'"')).join('')}
    ${meter('Puissance',e.watts,e.max,'W')}${meter('Poids',e.kilos,v.poids,'kg')}${meter('Volume',e.volume,v.volume,'m³')}
    </div></div>${too?principal('transport','Changer de véhicule'):principal('valider','Valider le mur',!s.cables.every(Boolean)||e.watts>e.max)}
    ${e.watts>e.max?'<p class="warn">Augmente la puissance du groupe ou réduis le nombre d’enceintes.</p>':''}`,true)
}


const salon=creerSalon(Club);
const isCloud=a=>a.kind==='playlist'||a.kind==='album';
const titreActuel=()=>isCloud(song())&&salon.nom?salon.nom:song().nom;
let compte=Club.integre?'attente':'absent',controle=null,minuteur,relance=0;
let Administration=null,verif=0,commandeEnCours=false;
function retirerAcces(){
  Administration=null;historiqueAdmin.carriere.length=historiqueAdmin.rapide.length=0;
  if(screen==='admin')close();
  $('header .a-open').hidden=true;tour?.acces()
}
async function verifierAcces(){
  const numero=++verif;
  if(compte!=='membre'){retirerAcces();return false}
  try{
    const r=await fetch('acces.php',{cache:'no-store',credentials:'same-origin',mode:'same-origin',redirect:'error',signal:AbortSignal.timeout(7000)});
    if(!r.ok||(await r.json()).autorise!==true)throw Error();
    const module=Administration||(await import('./acces.php?module=1')).default;
    if(numero!==verif||compte!=='membre')return false;
    Administration=module;$('header .a-open').hidden=false;tour.acces();return true
  }catch{if(numero===verif)retirerAcces();return false}
}
async function demanderAdmin(type){
  if(!Administration||commandeEnCours)return;
  if(tour.enCoop)return flash('Quitte l’écran Coop pour utiliser les commandes solo.');
  commandeEnCours=true;
  const mode=tour.ouverte,vue=screen;
  if(mode)tour.pauseAdmin();
  try{
    if(!await verifierAcces()){actualiser(true);return flash('Commande indisponible. Vérifie ta session FM Tribe.')}
    if(type.startsWith('reset-'))await profils.verifier(true);
    if(Administration&&mode===tour.ouverte&&vue===screen&&!tour.enCoop)administrer(type)
  }finally{commandeEnCours=false}
}
function identite(etat,items){
  const precedent=compte,change=etat!==compte||JSON.stringify(items)!==JSON.stringify(collection);
  profils.verifier(etat==='invite'&&!!profils.profil||etat==='membre'&&!profils.profil);
  compte=etat;
  if(etat==='membre')relance=0;
  if(etat!=='membre'||!commandeEnCours)verifierAcces();
  if(!change)return;
  const retirer=isCloud(song())&&(!items.some(x=>x.id===selected)||etat!=='membre');
  collection=items;
  if(retirer){arret();selected='studio-0';Remix.preparer(song())}
  regie?.verifier();
  if(s.source&&/^(album|playlist)-/.test(s.source)&&!collection.some(x=>x.id===s.source)){
    if(etat==='absent')attente=s.source;
    s.source=''
  }
  if(etat==='membre'&&attente&&!s.source&&collection.some(x=>x.id===attente)){
    s.source=attente;attente='';
    if(!pending&&!Son.active&&!live&&!regie.enCours)choose(s.source)
  }
  if(etat==='invite'&&/^(playlist|album)-/.test(attente))attente='';
  render();
  if(screen==='musique'){
    if(precedent!=='membre'&&etat==='membre'&&collection.length)musicPage=collection[0].kind;
    musique()
  }else if(screen==='start')depart();
}
async function actualiser(force=false){
  if(!Club.integre||document.hidden&&!force||controle&&!force)return;
  controle?.abort();clearTimeout(minuteur);
  const req=controle=new AbortController(),limite=setTimeout(()=>req.abort(),12000);
  try{
    const items=await Club.catalogue(req.signal);
    if(req===controle)identite(items===null?'invite':'membre',items||[])
  }catch{
    if(req===controle)identite('absent',[])
  }finally{
    clearTimeout(limite);
    if(req===controle){
      controle=null;minuteur=setTimeout(()=>actualiser(),Date.now()<relance?5000:60000)
    }
  }
}
function musique(){
  const tabs=[['playlist','Radios'],['album','CD'],['studio','Studio'],['file','Récents']];
  const items=sources().filter(a=>a.kind===musicPage),cloud=['album','playlist'].includes(musicPage);
  if(musicPage==='file')items.reverse();
  const a=song(),actuel=musicPage===a.kind,direct=tour.pretEcoute;
  const membre=compte==='membre';
  const accueil=membre?'FM Tribe · '+collection.filter(x=>x.kind==='playlist').length+' radios et '+collection.filter(x=>x.kind==='album').length+' CD':
    compte==='attente'?'Recherche du salon…':compte==='invite'?'Connecte-toi pour retrouver tes playlists et tes albums.':'Salon indisponible · Le studio reste accessible.';
  const outils=compte==='invite'?action('connexion','Connexion FM Tribe','soft'):action('retry','Actualiser','soft');
  const choix=actuel&&cloud&&salon.liste.length?`<div class="fm-pistes">${mini('precedent','prev','Piste précédente')}<select id="pistes" aria-label="Morceau du salon">${salon.liste.map((t,i)=>'<option value="'+i+'" '+(i===salon.index?'selected':'')+'>'+(i+1)+' · '+esc(t.nom)+'</option>').join('')}</select>${mini('suivant','next','Piste suivante')}</div>`:'';
  openPanel('musique','Programmation · FM Tribe',direct?'Lancer le set':'Compose ton set',`
    <div class="fm-etat"><b>${accueil}</b>${outils}</div>
    <div class="seg tabs">${tabs.map(([k,t])=>action('tab-'+k,t,musicPage===k?'on':'')).join('')}</div>
    <p>${direct?'Choisis un son pour lancer le set. La foule réagit au son. Joue à Rythme pour raccourcir le set.':cloud?'Lance un titre, puis ouvre Remix pour le mixer en boucle.':'Les pads agissent directement sur le morceau en cours.'}</p>
    <div class="library">${items.map((m,i)=>`<div class="song ${selected===m.id?'on':''}">${action('pick-'+m.id,`<i class="art a${i%6}">${ico(m.kind==='playlist'?'radio':'disc',25)}</i><span><strong>${esc(m.nom)}</strong>${m.bpm?m.bpm+' BPM':cloud?(m.count?m.count+' titres':'FM Tribe'):'Audio local'}</span>${selected===m.id?ico('check',15):''}`,'pick')}${mini('hear-'+m.id,selected===m.id&&Son.active?'pause':'play',direct?'Lancer le set avec '+esc(m.nom):'Écouter ou mettre en pause','sample')}</div>`).join('')||'<p>'+(cloud?membre?'Aucune sélection dans cette catégorie.':'Le studio est jouable sans compte.':'Ajoute un fichier audio dans Remix pour le retrouver ici.')+'</p>'}</div>
    <div class="sticky">${choix}${pending?'<p role="status">Chargement du morceau…</p>':''}${actuel?principal('choix',(direct?'Démarrer · ':'Jouer avec ')+esc(titreActuel())):''}${action('remix','Ouvrir Remix','line')}</div>`,true)
}
let generationSon=0;
function arret(){
  generationSon++;pending=false;salon.vider();Son.stop()
}
function choose(id){
  if(id===selected||!sources().some(x=>x.id===id))return;
  arret();selected=id;Remix.direct();Remix.preparer(song())
}
function enLecture(){
  const m=Son.media;
  return !!(Son.active&&Remix.input?.context.state==='running'&&(!m||(!m.paused&&!m.ended&&!m.seeking&&m.readyState>=2)))
}
async function jouerSelection(n){
  if(!tour.pretEcoute)return listen(n);
  if(pending)return;
  if((!Son.active||Number.isInteger(n))&&!await listen(n))return;
  if(screen!=='musique'||!dialog.open||!tour.pretEcoute)return;
  if(document.hidden||!tour.lancerEcoute()){
    suspendre();musique();return
  }
  if(Son.media)Son.media.loop=true;
  // La fermeture habituelle coupe la préécoute. Ici, le même lecteur continue le set.
  dialog.close();screen=''
}
async function listen(n){
  if(pending)return;
  regie?.stop();
  const a=song(),id=++generationSon;
  if(Son.active&&!Number.isInteger(n)){Son.suspend();if(screen==='musique')musique();return}
  pending=true;if(screen==='musique')musique();
  try{
    let piste=a;
    if(isCloud(a)){
      if(Number.isInteger(n))Son.stop();
      const [,titre]=await Promise.all([Remix.open(),salon.choisir(a,n)]);
      if(id!==generationSon||a.id!==selected||compte!=='membre')return;
      piste=titre
    }
    await Son.play(piste);
    if(id!==generationSon)return;
    if(isCloud(a)&&Son.media){
      const media=Son.media;
      media.loop=screen!=='musique'||tour.pretEcoute;
      if(Son.active)Club.suivre(media,salon.liste[salon.index],()=>Remix.audible&&((media===Son.media&&Son.active)||regie.audible(media)),
        total=>{if(media===Son.media)flash('FM Tribe · Écoute validée · '+total+' écoute'+(total>1?'s':''))});
      media.onended=()=>{if(media===Son.media&&screen==='musique')listen(salon.index+1)}
    }
    return Son.active
  }catch(e){
    if(id!==generationSon||e.name==='AbortError')return;
    arret();const msg=e.utilisateur||'Lecture impossible. Vérifie la sélection ou utilise le studio.';
    if(screen==='musique')flash(msg);else Remix.info(msg);
    if(isCloud(a))actualiser(true)
  }finally{if(id===generationSon){pending=false;if(screen==='musique')musique()}else if(!pending&&screen==='musique')musique()}
}
function journal(){
  openPanel('missions','Carnet du collectif · '+s.xp+' XP','Missions',`<p>Chaque mission rapporte 50 XP et débloque du matériel ou un lieu. Les nuits ajoutent un bonus de public et de rythme.</p>${missions.map(([name,desc,t,prix,id],i)=>action(i===s.etape?objectif()[4]:'',`<em>${i<s.etape?ico('check'):titre(i+1)}</em><span><strong>${name}</strong>${i===s.etape?desc+'<br>':''}${prix}</span>${i>s.etape?ico('lock',15):i===s.etape?ico('arrow'):''}`,'line '+(s.etape===i?'on':''),i!==s.etape?'disabled':'')).join('')}
  <h3>${s.nuits} nuit(s) · Record de ${s.record} personnes</h3>
  ${s.historique.map(h=>`<p class="row">${h.lieu}<b>${h.public} pers. · ${h.ambiance} %</b></p>`).join('')}`)
}
function options(){
  openPanel('options','Onde Libre · Bêta Remix · MIT','Réglages',`<h3>Partie rapide · ${s.xp} XP</h3><p role="status">${esc(memoireRapide.statut())}</p>
    ${cadreCompte('rapide')}
    <p>Retrouve ta carrière dans le Carnet. Les copies de secours restent dans ce navigateur.</p>
    ${action('sauver','Sauvegarder la partie rapide','line')}
    ${memoireRapide.copies().map((x,i)=>action('copie-'+i,'Restaurer · '+(x.avantReset?'Avant remise à zéro':x.manuel?'Manuelle':'Auto')+' · '+esc(Sauvegarde.date(x.date))+' · '+x.partie.xp+' XP','line')).join('')}
    ${action('motion',reduce?'Rétablir les animations':'Réduire les animations','line')}
    ${action('export','Exporter la sauvegarde','line')}${action('import','Charger une sauvegarde','line')}
    ${action('reset','Nouvelle partie','line')}
    <h3>Remix</h3><p>Les effets sont calculés dans ton navigateur. Les fichiers que tu ajoutes restent sur ton appareil.</p>`)
}
function depart(){
  const e=etat(s),m=objectif();
  const errs=e.erreurs.slice();
  if(s.etape<4&&!errs.some(a=>a[0]===m[4]))errs.unshift([m[4],m[2]]);
  const a=s.source?song():null;
  openPanel('start','Nuit '+titre(s.nuits+1)+' · '+lieux[s.spot].nom,errs.length?'Avant de partir':'Le collectif est prêt',`
    <p>${e.kilos} kg · ${fmt(e.volume)} m³ · ${fmt(e.watts)} W · ${a?esc(a.nom):'Set à choisir'}</p>
    ${errs.map(([id,n])=>action(id,n+ico('arrow'),'line')).join('')}
    ${errs.length?'':`<p>Quatre moments pour faire danser le public. Règle le gain, puis frappe le pad demandé quand le curseur passe au centre.</p>
    ${s.etape>4&&m[4]!=='start'&&s.etape<9?`<p class="warn">Cette soirée ne validera pas « ${m[0]} ». Tu peux jouer pour l’XP ou modifier ta préparation.</p>${action(m[4],m[2],'soft')}`:''}
    ${principal('go','Démarrer le live')}`}`)
}

let beatStart=0,marker=null,fxFrame=-1;
function cycle(time){
  if(Son.active||regie.enCours)return ((Remix.phase+2)%4+4)%4/4;
  return (time-beatStart)*Remix.bpm/240000%1
}
function concert(){
  render(); const n=live,i=n.tour,[nom,txt]=Jeu.moments[i],c=Jeu.cible(s,i);
  const el=$('#live'),pads=['Kick','Reverse','Drop','Écho'];
  el.hidden=false;
  el.innerHTML=`<div class="row cap"><small><i class="led"></i> LIVE · ${i+1}/4</small><span>${ico('people')} ${n.foule} · Énergie ${n.energie} %</span>${action('leave','Quitter','compact')}</div>
    <h2>${nom}</h2><p>${txt} Vise <b>${c} %</b> puis joue <b>${pads[i]}</b> au centre.</p>
    <label class="row">Gain <input id="gain" type="range" min="0" max="100" step="1" value="${s.gain}"><output id="gainout">${s.gain} %</output></label>
    <div class="trackbar"><i id="marker"></i></div>
    <div class="pads">${pads.map((p,j)=>action('pad-'+j,p,j===i?'on':'')).join('')}</div>
    <div class="feed" aria-live="polite">${n.log.length?feedback(n.log.at(-1)):'Le gain agit sur la foule. La zone de mix contrôle le son.'}</div>`;
  beatStart=performance.now();marker=$('#marker')
}
function feedback(r){return `${r.score} % · ${r.texte} ${r.adapte?'Bon pad.':'Autre pad attendu.'} ${r.juste?'En rythme !':''}`}
function souvenir(n){
  return `<canvas id="souvenir" role="img" aria-label="Fin de soirée · ${n} personnes devant la scène"></canvas>`
}
function hit(i){
  if(!live||live.termine||dialog.open)return;
  const juste=reduce||Math.abs(cycle(performance.now())-.5)<.115;
  const duree=Remix.jouer(['kick','reverse','drop','echo'][i]);
  const r=Jeu.jouer(s,live,i,juste);
  if(live.tour<4)return concert();
  const result=Jeu.finir(s,live);
  // Laisse entendre le dernier pad avant de quitter la table de mixage.
  marker=null;save();
  const soiree=live;
  $('#live').innerHTML=`<h2>Fin du set</h2><p>${feedback(r)}</p>`;
  setTimeout(()=>{
    if(soiree!==live)return;
    Son.suspend();live=null;$('#live').hidden=true;render();
    openPanel('bilan','Fin de la nuit · '+result.lieu,'Le jour se lève',`${souvenir(result.public)}<div class="stats"><b>${result.public}<small>Personnes</small></b><b>${result.ambiance} %<small>Ambiance</small></b><b>+${result.xp}<small>XP</small></b></div>
    <p>${feedback(r)} · ${result.combos}/4 passages en rythme.</p><h3>${result.bonus?'Débloqué · '+result.bonus:'Objectif · '+objectif()[0]}</h3>
    <p>${objectif()[1]}</p>${principal('close','Retour au terrain')}${action('start','Rejouer au même endroit','soft')}`)
  },duree||0)
}
// Historiques en mémoire, effacés à la perte de l’accès propriétaire.
const historiqueAdmin={carriere:[],rapide:[]};
function administrer(type){
  const carriere=tour.ouverte,mode=carriere?'carriere':'rapide';
  const historique=historiqueAdmin[mode];
  const libelleReset=carriere?'Réinitialiser la carrière':'Réinitialiser la partie rapide';
  if(live?.termine)return;
  const instant=carriere?tour.instantane():Administration.copie({s,live,choix:song().id,attente});
  const actionAdmin=(k,nom,description,visuel='second',off=false)=>`<button class="a-btn ${visuel}" data-admin="${k}" ${off?'disabled':''}><span><b>${nom}</b><small>${description}</small></span><i aria-hidden="true">${visuel==='principal'?'▶▶':'→'}</i></button>`;
  if(type==='menu'){
    if(dialog.open)close();
    if(carriere)tour.pauseAdmin();
    const c=instant.c,a=c?.actif,f=carriere?Carriere.fiche(instant.id):null;
    const verrou=carriere&&!a&&!Carriere.ouvert(c,instant.id);
    const titreMode=carriere?'Carrière':'Jeu rapide';
    const statut=carriere?(a?(a.mode==='essai'?'Essai':a.mode==='defi'?'Défi du jour':'Concert '+(a.id+1))+' · '+a.passages+'/'+a.total+' séquences':(instant.id+1)+'/240 · '+f.nom):live?'En scène · '+(live.tour+1)+'/4':s.etape===9?'Mode libre':'Mission '+(s.etape+1)+'/9';
    const lieu=carriere?f.lieu:lieux[s.spot].nom;
    const fin=carriere?'Terminer la soirée':'Terminer la nuit';
    const precision=verrou?'Débloque ce concert avec le sélecteur.':carriere?'Valider le set et le tri, puis voir le bilan.':'Jouer les passages restants et afficher le résultat.';
    const intro=`<div class="a-label"><span>${titreMode} · ${statut}</span><b>${esc(lieu)}</b></div>`;
    const premiere=actionAdmin('fin',fin,precision,'principal',verrou);
    const outils=carriere?`<div class="a-actions">
      ${actionAdmin('sequence','Valider 15 s','Passer une séquence.','second',verrou||a?.phase==='tri')}
      ${actionAdmin('tri','Aller au tri','Garder le ramassage.','second',verrou||a?.phase==='tri')}
      ${actionAdmin('kit','Équiper le collectif','Mur, véhicule et équipe au maximum.','second',!!a)}
      ${actionAdmin('tous','Valider les 240 concerts','Terminer toute la tournée.','second',!!a)}
      </div>
      ${a?'<p class="a-help">Termine la soirée en cours pour choisir un autre concert.</p>':`<div class="a-jump">
       <label for="a-num">Concert <span>1 à 240</span></label>
       <input id="a-num" type="number" value="${instant.id+1}" min="1" max="240" step="1">
       <button data-admin="aller">Aller au concert</button>
       <div id="a-lieu">${esc(f.lieu+' · '+f.nom)}</div>
       <small>Valide les concerts précédents et équipe le collectif.</small></div>`}`:
      `<div class="a-actions">${actionAdmin('mission','Valider la mission','Passer à l’objectif suivant.','second',!!live||s.etape===9)}
      ${actionAdmin('libre','Mode libre','Terminer les 9 missions et équiper le grand kit.','second',!!live)}</div>`;
    const annuler=`<div class="a-retour"><button data-admin="undo" ${historique.length?'':'disabled'}>↶  Annuler le dernier saut</button><span>${historique.length?'Restaure aussi la progression à cet instant.':'Aucun saut dans cette session.'}</span></div>`;
    openPanel('admin','Mode administrateur · FM Tribe','Avance rapide',`<section class="a-body">${intro}${premiere}${outils}
      <p class="a-erreur" id="a-erreur" role="alert"></p>${annuler}
      <div class="a-reset"><button class="a-danger" data-admin="reset">${libelleReset}</button></div>
      <div class="a-note">Onde Libre · Bêta · F8 menu · F9 terminer</div></section>`,true);
    return
  }
  if(type==='reset'){
    if(screen!=='admin'||!dialog.open)return;
    const chiffres=carriere?Carriere.nb(instant.c)+' / 240 concerts · '+instant.c.xp+' XP':s.etape+' / 9 missions · '+s.xp+' XP';
    const detail=carriere?
      'La tournée repart au premier concert avec 18 pièces et le matériel de départ. Le collectif, les scores et la soirée en cours sont réinitialisés. Ta partie rapide est conservée.':
      'Le jeu rapide repart à la première mission avec son matériel de départ. Les nuits, les scores et la mission en cours sont réinitialisés. Ta carrière est conservée.';
    openPanel('admin','Onde Libre · Bêta',libelleReset+' ?',`<section class="a-body" id="a-reset">
      <div class="a-label"><b>${chiffres}</b></div>
      <p class="a-detail">${detail}</p>
      <p class="a-detail">La nouvelle progression du jeu sera synchronisée sur tes appareils. <strong>Ton compte FM Tribe, tes playlists, tes albums et tes écoutes restent intacts.</strong></p>
      <p class="a-detail">Tu retrouveras la copie « Avant remise à zéro » dans ${carriere?'le Carnet':'les Réglages du jeu rapide'} sur ce navigateur, jusqu’à la prochaine remise à zéro de ce mode.</p>
      ${cadreCompte(mode)}
      <p class="a-erreur" id="a-erreur" role="alert"></p>
      <div class="a-reset"><button class="a-garde" data-go="close">Garder ma partie</button>
        <button class="a-danger" data-admin="reset-${mode}">Confirmer la remise à zéro</button></div>
    </section>`,true);
    content.scrollTop=0;$('#a-reset .a-garde').focus({preventScroll:true});
    return
  }
  if(type.startsWith('reset-')){
    if(type!=='reset-'+mode||screen!=='admin'||!dialog.open||!$('#a-reset'))return;
    const etat=profils.afficher(mode);
    if(!profils.profil||etat.alerte||etat.boutons.length){
      $('#a-erreur').textContent='Remise à zéro suspendue. Vérifie la sauvegarde du jeu dans '+(carriere?'le Carnet.':'les Réglages.');
      return
    }
    const ok=carriere?tour.reinitialiser():memoireRapide.ecrire(Jeu.init(),'reinitialiser',JSON.parse(sauvegarde()));
    if(!ok){
      $('#a-erreur').textContent=(carriere?tour.erreurSauvegarde:memoireRapide.erreur)||'Copie de secours impossible. La progression est conservée.';
      return
    }
    if(carriere){
      arret();regie.verifier();
      if(!sources().some(x=>x.id===selected))selected=sources()[0].id;
      Remix.preparer(song());close();render()
    }else{
      live=marker=null;$('#live').hidden=true;appliquerRapide(Jeu.init())
    }
    flash(carriere?'Carrière remise à zéro.':'Partie rapide remise à zéro.');
    return
  }
  try{
    if(type==='undo'&&!historique.length)return;
    const numero=type==='aller'?Number($('#a-num')?.value):null;
    const resultat=type==='undo'?historique.at(-1):carriere?Administration.carriere(Carriere,instant,type,numero):Administration.rapide(Jeu,instant,type);
    if(!carriere)validate(resultat.s);
    if(dialog.open)close();
    if(carriere){
      tour.appliquer(resultat);
      if(!sources().some(x=>x.id===selected)){arret();selected=sources()[0].id;Remix.preparer(song())}
      render()
    }else{
      arret();marker=null;live=resultat.live||null;$('#live').hidden=!live;
      s=resultat.s;attente=resultat.attente||'';
      selected=resultat.choix||s.source||instant.choix;
      if(!sources().some(x=>x.id===selected))selected=sources()[0].id;
      Remix.direct();Remix.preparer(song());save();render();
      if(live)concert();
      if(type==='fin'){
        const r=resultat.resultat.at(-1);
        openPanel('bilan','Administrateur · '+r.lieu,'Le jour se lève',`${souvenir(r.public)}<div class="stats"><b>${r.public}<small>Personnes</small></b><b>${r.ambiance} %<small>Ambiance</small></b><b>+${r.xp}<small>XP</small></b></div>
        <h3>${r.bonus?'Débloqué · '+r.bonus:'Objectif · '+objectif()[0]}</h3>${principal('close','Retour au terrain')}`)
      }
    }
    if(type==='undo')historique.pop();
    else{
      historique.push(instant);if(historique.length>8)historique.shift()
    }
    const erreur=carriere?tour.erreurSauvegarde:memoireRapide.erreur;
    if(!dialog.open)flash(erreur||(type==='undo'?'Progression restaurée.':type==='aller'?'Concert '+numero+' prêt.':'Avance rapide · partie enregistrée dans ce navigateur.'))
  }catch(e){
    if(screen==='admin'&&$('#a-erreur'))$('#a-erreur').textContent=e.message;
    else flash(e.message)
  }
}
function exportSave(){
  const url=URL.createObjectURL(new Blob([sauvegarde()],{type:'application/json'}));
  const a=document.createElement('a');a.download='onde-libre-beta-partie.json';a.href=url;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function soir(){
  if(!etat(s).pret||s.etape<4)return depart();
  close();s.source=song().id;live=Jeu.lancer(s);concert();
  if(!Son.active)listen()
}
const actions={
  tour:()=>tour.ouvrir('carte'),mix:()=>tour.ouvrir('mix'),
  terrain:close,close,spot:spots,transport,sono,materiel:sono,missions:journal,
  musique:()=>{musicPage=isCloud(song())?song().kind:collection[0]?.kind||'playlist';musique();actualiser()},options,
  connexion:()=>{relance=Date.now()+120000;Club.connexion();actualiser(true)},
  retry:()=>actualiser(true),suivant:()=>jouerSelection(salon.index+1),precedent:()=>jouerSelection(salon.index-1),
  remix:()=>{
    const depuisMusique=screen==='musique',source=song();
    const joue=depuisMusique&&Son.active;
    const transfert=joue?Son.confier():null;
    const liste=salon.liste,index=salon.index;
    if(dialog.open)close();
    tour.ouvrir('remix');
    if(joue)regie.chargerA(source,transfert,liste,transfert&&isCloud(source)?index:0);
    else if(depuisMusique)regie.selectionnerA(source)
  },
  fold:()=>{fold=!fold;render()},
  valider:()=>avancer('sono'),
  choix:()=>{if(tour.pretEcoute)return jouerSelection();attente='';s.source=song().id;avancer('musique')},
  start:depart,go:soir,play:listen,
  leave:()=>openPanel('leave','Live en cours','Quitter cette nuit ?',`<p>Tu gardes ton matériel et tes missions. Cette nuit ne rapportera aucun point.</p>${principal('close','Continuer le live')}${action('abandon','Quitter le live','soft')}`),
  abandon:()=>{live=null;marker=null;$('#live').hidden=true;arret();close();render()},
  motion:()=>{reduce=!reduce;options()},
  sauver:()=>{const ok=save('manuel');options();if(ok)flash('Copie manuelle enregistrée.')},
  export:exportSave,import:()=>$('#resume').click(),
  reset:()=>openPanel('reset','Nouvelle partie','Recommencer ?',`<p>Seule ta partie rapide sera remplacée, y compris sur tes appareils synchronisés. Ta carrière et tes musiques seront conservées.</p>${action('export','Exporter la sauvegarde','line')}${principal('close','Garder ma partie')}${action('confirm','Recommencer à zéro','soft')}`),
  confirm:()=>chargerRapide(Jeu.init())
};
document.addEventListener('click',e=>{
  const bouton=e.target.closest('button[data-sync]');
  if(bouton){
    const type=bouton.dataset.sync,mode=bouton.closest('[data-partie]').dataset.partie;
    if(type==='connexion')return actions.connexion();
    if(type==='retry')return profils.verifier(true);
    const question={importer:'Cette partie locale est bien la tienne ? Elle sera associée au compte FM Tribe actuellement connecté.',
      distant:'Reprendre la sauvegarde FM Tribe et remplacer la partie de cet appareil ? Une copie locale sera conservée.',
      local:'Remplacer la sauvegarde du compte FM Tribe par celle de cet appareil ?'}[type];
    if(question&&window.confirm(question))profils.choix(mode,type);
    return
  }
  const raccourci=e.target.closest('button[data-admin]');
  if(raccourci?.dataset.admin&&!raccourci.disabled)return demanderAdmin(raccourci.dataset.admin);
  const btn=e.target.closest('button[data-go]');
  if(!btn||btn.disabled)return;
  const id=btn.dataset.go,[verb,k,v]=id.split('-'),n=Number(k);
  if(live&&!['pad','leave','abandon','close'].includes(verb))return flash('Finis le live pour modifier la préparation.');
  if(actions[id])return actions[id]();
  if(verb==='copie'){
    const copie=memoireRapide.copies()[Number(k)];
    if(copie&&window.confirm('Restaurer la partie rapide de '+copie.partie.xp+' XP ?'))chargerRapide(copie.partie);
    return
  }
  if(verb==='spot'){s.spot=n;avancer('spot')}
  if(verb==='camion'){s.camion=n;avancer('transport')}
  if(['add','minus','set','cable'].includes(verb)){
    if(verb==='cable')s.cables[n]=!s.cables[n];
    else if(verb==='set')s[k]=Number(v);
    else s[k]+=verb==='add'?2:-2;
    save();render();sono();
    const next=content.querySelector('[data-go="'+id+'"]');if(next&&!next.disabled)next.focus({preventScroll:true})
  }
  if(verb==='tab'){musicPage=k;musique()}
  if(verb==='pick'||verb==='hear'){
    choose(id.slice(5));
    if(tour.pretEcoute)return jouerSelection();
    musique();if(verb==='hear')listen()
  }
  if(verb==='pad')hit(n)
});
$('#resume').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  e.target.value='';
  try{
    if(file.size>50000)throw Error();
    const incoming=validate(JSON.parse(await file.text()));
    if(window.confirm('Restaurer la partie rapide de '+incoming.xp+' XP ?'))chargerRapide(incoming)
  }catch{ $('#kicker').textContent='Ce fichier ne contient pas une partie valide.' }
};
document.addEventListener('input',e=>{
  if(e.target.id==='a-num'){
    const n=Number(e.target.value),ok=Number.isInteger(n)&&n>=1&&n<=240;
    const f=ok?Carriere.fiche(n-1):null;
    $('#a-lieu').textContent=ok?f.lieu+' · '+f.nom:'Saisis un numéro de 1 à 240.';
    $('[data-admin="aller"]').disabled=!ok
  }
  if(e.target.id==='gain'){s.gain=Number(e.target.value);$('#gainout').textContent=s.gain+' %'}
});
document.addEventListener('change',e=>{
  if(e.target.id==='gain')save();
  if(e.target.id==='pistes'&&screen==='musique')jouerSelection(Number(e.target.value))
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    if(live||screen==='musique')suspendre();
    if(screen==='admin')close()
  }else actualiser(true)
});
document.addEventListener('keydown',e=>{
  if(Administration&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&['F8','F9'].includes(e.key)){
    e.preventDefault();
    if(e.key==='F8')return screen==='admin'?close():demanderAdmin('menu');
    if(!dialog.open||screen==='admin'&&!$('#a-reset'))demanderAdmin('fin');
    return
  }
  if(live&&!dialog.open&&!e.repeat&&/^[1-4]$/.test(e.key))hit(Number(e.key)-1)
});
let plateauActuel,dessinerPlateau;
function animate(t){
  if(!document.hidden){
    tour.tick(t);
    if(t-fxFrame>38){Remix.tick();fxFrame=t}
    const photo=screen==='bilan'&&dialog.open&&s.dernier&&$('#souvenir');
    const visuel=photo?{terrain:{...s,vue:'public'},public:{tour:4,foule:s.dernier.public,jauge:lieux[s.spot].cap,ambiance:s.dernier.ambiance}}:tour.image();
    const plateau=photo||(visuel&&$('#t-scene'));
    if(plateau!==plateauActuel){
      plateauActuel=plateau;
      dessinerPlateau=plateau?paysage(plateau):null
    }
    const joue=Son.active||regie.enCours,phase=joue?Remix.phase:null;
    const surPiste=visuel?.concert||visuel?.repetition||(!tour.ouverte&&live);
    const danse=!reduce&&!photo&&surPiste?Remix.reaction():null;
    if(dessinerPlateau)dessinerPlateau(visuel.terrain,visuel.public,joue,t/1000,reduce,phase,danse);
    if(!tour.ouverte&&!photo){
      const publicRapide=live?{tour:live.tour,foule:live.foule,jauge:lieux[s.spot].cap,ambiance:live.ambiance/Math.max(1,live.tour)}:null;
      paint(s,publicRapide,joue,t/1000,reduce,phase,danse)
    }
    if(marker)marker.style.left=(reduce?50:cycle(t)*100)+'%'
  }
  requestAnimationFrame(animate)
}
regie=creerMix(sources,arret,esc,flash);
tour=creerTournee({esc,ico,mix:regie,flash,render,enLecture,
  memoire:(...args)=>profils.ouvrir('carriere',...args),
  compte:()=>cadreCompte('carriere'),
  rapide:()=>s.xp>0?'Jeu rapide · '+s.xp+' XP':'',
  oublierSauts:()=>{historiqueAdmin.carriere.length=0},
  admin:()=>!!Administration,titre:()=>regie.enCours?'Mix A / B':titreActuel(),
  musique:()=>actions.musique(),
  suspend:page=>{
    suspendre();regie.stop();
    if((page==='mix'||page==='remix')&&!Son.id)Remix.preparer(song())
  },
  ecouter:()=>{if(!Son.active)listen()}
});
ensureMusic();
musicPage=song().kind;
render();requestAnimationFrame(animate);
Remix.config({song,titre:titreActuel,esc,flash,indexe,mix:regie,enCours:()=>Son.active||regie.enCours,
  play:listen,
  choisir:a=>{
    if(pending)return flash('Chargement en cours.');
    selected=a.id;musicPage='file';regie.actualiser();regie.chargerA(a)
  }
});
tour.ouvrir('carte');
window.addEventListener('pagehide',profils.vider);
document.addEventListener('visibilitychange',()=>document.hidden?profils.vider():profils.verifier(true));
if(Club.integre){
  window.addEventListener('focus',()=>{if(!document.hidden&&!controle)actualiser()});
  window.addEventListener('online',()=>{profils.verifier(true);actualiser(true)});
  window.addEventListener('pageshow',e=>{if(e.persisted){profils.verifier(true);actualiser(true)}});
  actualiser()
}
})();
