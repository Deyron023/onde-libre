'use strict';
function creerTournee(ui){
 const C=Carriere,root=document.querySelector('#tour'),key='onde-libre.tournee.v1';
 const {esc,ico,mix,flash}=ui;
 const $=sel=>root.querySelector(sel);
 const btn=(id,label,cls='',off=false)=>`<button data-t="${id}" class="${cls}" ${off?'disabled':''}>${label}</button>`;
 const main=(id,label,off=false)=>btn(id,label+ico('arrow',17),'t-go',off);
 const tag=(txt,ok=false)=>`<span class="t-tag ${ok?'good':''}">${txt}</span>`;
 const opts=(list,index)=>list.map((x,i)=>`<option value="${i}" ${i===index?'selected':''}>${esc(x)}</option>`).join('');
 const formatPieces=new Intl.NumberFormat('fr-FR');
 const unitePieces=n=>n>1?'pièces':'pièce';
 const pieces=n=>formatPieces.format(n)+' '+unitePieces(n);
 const concerts=n=>n+(n>1?' concerts':' concert');
 function solde(){
   const nombre=formatPieces.format(c.fer),unite=unitePieces(c.fer);
   return `<span class="t-solde" title="Solde de la carrière · ${nombre} ${unite}">
     <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none">
       <circle cx="12" cy="12.8" r="10.6" fill="#a96323"/>
       <circle cx="12" cy="11.4" r="10" fill="#fcb94e" stroke="#ffe096" stroke-width="1.5"/>
       <circle cx="12" cy="11.4" r="7.5" stroke="#d48631"/>
       <path d="M7.5 10.4v2m3-5.7v9.4m3-7.5v5.6m3-4v2.4" stroke="#79401d" stroke-width="1.9" stroke-linecap="round"/>
     </svg>
     <b>${nombre}</b><span>${unite}</span>
   </span>`
 }
 const clock=n=>Math.floor(n/60)+' min '+String(Math.floor(n%60)).padStart(2,'0')+' s';
 const secondesGagnees=ms=>(ms/1000).toLocaleString('fr-FR',{maximumFractionDigits:1})+' s';
 const serie=r=>'Série · '+r.bons+'/3 · '+r.verts+' dans le vert';
 const heures=m=>Math.floor(m/60)+' h '+String(Math.floor(m%60)).padStart(2,'0');
 const memoire=(ui.memoire||Sauvegarde.ouvrir)(key,C.init,C.restaurer);
 const cleActive=memoire.cle||key;
 const serieOrdre=n=>Array.from({length:n||0},(_,i)=>i);
 const mission=p=>p.actif?.id??p.preparation?.mission??Math.max(0,p.scores.findIndex(x=>!x));
 let c=memoire.debut,id=mission(c);
 let page='',cables=serieOrdre(c.preparation?.cables),repa=serieOrdre(c.preparation?.revision),veille=null,jeu=null,precedent=0,dernier=null,lastTick=0;
 let message='',feedback='',decoFlash=-1,reduit=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const groupe=creerGroupe({btn,main,tag,esc,opts,flash,ui,nom:()=>c.nom,spot:()=>Math.floor(id/5),change:()=>{if(page==='coop')afficher(false)},gagne:()=>{c.coop++;save()}});
 function preparatifs(){
   c.preparation={mission:id,cables:c.branche?0:cables.length,revision:repa.length}
 }
 function signaler(){
   const zone=$('#t-stockage');
   if(zone){zone.hidden=!memoire.erreur;zone.textContent=memoire.erreur}
   const statut=$('#t-statut');if(statut)statut.textContent=memoire.statut()
 }
 function save(mode='auto'){
   preparatifs();
   const avant=memoire.erreur,ok=memoire.ecrire(c,mode);
   if(!ok&&avant!==memoire.erreur)flash(memoire.erreur);
   if(!ok||avant||mode==='manuel')signaler();
   return ok
 }
 window.addEventListener('storage',e=>{
   if((!e.key||e.key===cleActive||e.key===cleActive+'.copies')&&!memoire.aJour())signaler()
 });
 function resume(p){
   const actif=p.actif;
   return C.nb(p)+' / 240 concerts · '+p.xp+' XP'+(actif?' · '+C.fiche(actif.id).lieu+
     (actif.phase==='tri'?' · tri '+actif.nettoye+'/6':' · '+clock(Math.ceil(C.restant(actif)))):'')
 }
 function restaurer(p){
   const info=memoire.existe?'La partie actuelle sera conservée dans les copies de secours.':'Les données illisibles éventuelles seront gardées à part.';
   if(!window.confirm('Restaurer cette carrière ?\n'+resume(p)+'\n'+info))return;
   if(!memoire.ecrire(p,'restaurer')){signaler();return avertir(memoire.erreur)}
   chargerCarriere(p);
   avertir('Carrière restaurée · '+resume(c))
 }
 function chargerCarriere(p){
   finVeille();jeu=null;
   c=p;id=mission(c);cables=serieOrdre(c.preparation?.cables);repa=serieOrdre(c.preparation?.revision);
   dernier=null;feedback='';decoFlash=-1;ui.oublierSauts?.();
   setPage('carte')
 }
 function reinitialiser(){
   if(!ui.admin()||!page||page==='coop'||jeu)return false;
   const debut=C.init();
   if(!memoire.ecrire(debut,'reinitialiser',c)){signaler();return false}
   rayon='sub';essaiDJ=null;
   chargerCarriere(debut);
   return true
 }
 function coffre(){
   const liste=memoire.copies(),ancienne=memoire.recuperable();
   return `<section class="t-coffre">
     <div class="t-head"><h3>Ma sauvegarde</h3>${btn('sauver','Sauvegarder','t-enregistrer')}</div>
     <p id="t-statut">${esc(memoire.statut())}</p>
     ${ancienne?'<p>'+esc(resume(ancienne))+' · Les préparatifs ou la soirée endommagés seront écartés.</p>'+btn('sauvetage','Récupérer la carrière précédente','t-enregistrer'):''}
     ${ui.compte?.()||''}
     <p class="tiny">Sur un autre appareil, connecte-toi au même compte FM Tribe puis ouvre la bêta. Les copies de secours et les fichiers audio restent sur cet appareil.</p>
     <div class="t-wrap">${btn('export','Exporter la carrière')+btn('import','Restaurer une carrière')}</div>
     <input type="file" id="t-import" accept="application/json,.json" hidden>
     ${liste.length?`<h3>Copies de secours</h3>${liste.map((x,i)=>btn('copie-'+i,'<span><b>'+(x.avantReset?'Avant remise à zéro':x.manuel?'Manuelle':'Automatique')+' · '+esc(Sauvegarde.date(x.date))+'</b><small>'+esc(resume(x.partie))+'</small></span><strong>Restaurer</strong>','t-copie')).join('')}`:'<p class="tiny">Une copie manuelle reste disponible jusqu’à ta prochaine sauvegarde manuelle.</p>'}
   </section>`
 }
 function couleur(i){return C.couleurs[i]}
 const vues={site:'Ensemble',mur:'Mur',dj:'DJ',regie:'Régie',camion:'Véhicule'};
 let vue='site';
 const tetes=()=>c.parc.nombre;
 function plateau(){
   const mur=c.paires*2+' × '+C.cabinets[c.cab][0]+' · '+tetes()+' × '+C.tops[c.parc.top][0];
   const ampli='Ampli '+C.amplis[c.amp][0]+' · '+c.hz+' Hz';
   const vehicule=C.vehicules[c.truck][0]+' · '+C.equipements[c.amenagement];
   const poste=nomPoste(c.parc);
   const legende=[mur,ampli,poste,C.regies[c.parc.regie][0],vehicule,C.decos[c.deco]].join(' · ');
   const signal=c.branche?'Signal OK':cables.length+'/5 câbles';
   if(page==='sono'){
     if(rayonDJ()){
       const modele=nomPoste(posteVisible());
       return `<figure class="t-plateau h-plateau">
         <canvas id="t-scene" role="img" aria-label="Poste DJ · ${modele}"></canvas>
         <figcaption><b>${modele}</b><span>${essaiDJ!==null?'Aperçu sans achat · équipé actuellement · '+poste:'Matériel équipé · deux platines et une table de mixage'}</span></figcaption></figure>`
     }
     const eclairage=c.parc.allumes.map(i=>C.lumieres[i][0]).join(' · ')||'Lumières éteintes';
     return `<figure class="t-plateau h-plateau">
       <canvas id="t-scene" role="img" aria-label="Hangar · ${esc(mur+' · '+eclairage+' · '+C.decos[c.deco])}"></canvas>
       <figcaption><b>${mur}</b><span>${eclairage}</span></figcaption></figure>`
   }
   const publicVisible=page==='show'||page==='bilan';
   const angles=publicVisible?{site:'Ensemble',public:'Public',mur:'Mur',dj:'DJ',regie:'Régie',camion:'Véhicule'}:vues;
   return `<figure class="t-plateau${publicVisible?' avec-public':''}">
     ${publicVisible?`<div class="t-public">${ico('people',16)}<span id="t-public">${page==='bilan'?dernier.publicN:C.affluence(c.actif).foule}</span> personnes</div>`:''}
     <canvas id="t-scene" role="img" aria-label="${esc(legende)}"></canvas>
     <figcaption>
       <div class="t-angles" role="group" aria-label="Cadrage de la scène">${Object.entries(angles).map(([v,nom])=>`<button data-t="vue-${v}" aria-pressed="${v===vue}">${nom}</button>`).join('')}</div>
       <div class="t-legende">
        <b>${mur}</b><span>${ampli}</span><b class="h-poste">${poste}</b>
        <span>${vehicule} · ${C.groupes[c.parc.groupe][0]}</span><span>${C.regies[c.parc.regie][0]} · ${C.decos[c.deco]} · ${signal}</span>
       </div>
     </figcaption>
   </figure>`
 }
 function repetition(){
   return `<figure class="t-plateau avec-public t-repetition">
     <div class="t-public">${ico('people',16)} Répétition</div>
     <canvas id="t-scene" role="img" aria-label="Le public réagit au son des platines"></canvas>
   </figure>`
 }
 function atelier(titre,sousTitre,contenu){
   return lead(titre,sousTitre)+`<div class="t-montage">
     <div class="t-apercu">${plateau()}<div class="t-bilan-kit">${barAtelier()}${page==='equipe'?'':bilanKit()}</div></div>
     ${contenu}</div>`
 }
 function setPage(p){
   if(p!==page){
     essaiDJ=null;
     vue=['bilan','mix','remix'].includes(p)?'public':p==='garage'?'camion':['sono','equipe'].includes(p)?'mur':'site';
     if(page==='show'&&jeu)pause();
     else if(page==='mix'||page==='remix'){
       if(p!=='mix'&&p!=='remix'){ui.suspend?.(page);mix.ranger?.()}
     }else if(page==='coop'||page==='show')ui.suspend?.(page)
   }
   page=p;message='';
   if(!page){
     root.hidden=true;root.innerHTML='';document.body.classList.remove('en-tour','en-scene');
     const rapide=document.querySelector('#solde-rapide');
     if(rapide)rapide.innerHTML=solde();
     ui.render();return
   }
   if(page==='carte'&&c.actif)id=c.actif.id;
   root.hidden=false;document.body.classList.add('en-tour');
   afficher()
 }
 const nav=[['carte','pin','Tournée'],['garage','transport','Garage'],['sono','sono','Atelier'],['equipe','people','Équipe'],['mix','disc','Platines'],['remix','radio','Remix'],['coop','radio','Coop'],['carnet','flag','Carnet']];
 const lead=(t,sub='')=>`<div class="t-head"><div><small>${sub}</small><h2>${esc(t)}</h2></div>${btn('carte','Carte','t-ghost')}</div>`;
 function afficher(haut=true){
   if(!page)return;
   const ancien=$('.t-content')?.scrollTop||0;
   const on=page==='show'&&c.actif?.phase==='live';
   document.body.classList.toggle('en-scene',on);
   const v={carte,garage,sono,equipe,carnet,depart,show,tri,bilan,mix:()=>mix.html(repetition(),c.parc),remix:()=>Remix.html(repetition(),c.parc),coop:groupe.html}[page];
   root.innerHTML=`<div class="t-top">${btn('fermer','<img src="onde.svg" width="32" height="32" alt=""> ONDE <em>LIBRE</em>','t-logo')}
    <div class="t-menu">${nav.map(([p,i,n])=>btn(p,ico(i,17)+n,page===p?'t-on':'')).join('')}</div>
    <div class="t-perso">${solde()}<button data-t="musique" class="fm-compte">FM Tribe</button>${ui.admin()?'<button class="a-open" data-admin="menu" title="Avance rapide · F8">Admin</button>':''}${tag(C.nb(c)+'/240',true)} ${btn('fermer',ico('close',18)+'<span>Jeu rapide</span>','t-exit')}</div></div>
    <div class="t-content"><div class="t-inner"><p id="t-stockage" role="alert" class="warn" ${memoire.erreur?'':'hidden'}>${esc(memoire.erreur)}</p>${c.actif&&!['show','carte','tri'].includes(page)?'<div class="t-band"><b>'+C.fiche(c.actif.id).lieu+'</b>'+main('reprendre','Reprendre la soirée')+'</div>':''}${on?plateau():''}${v()}<div class="t-message" role="status">${esc(message)}</div></div></div>`;
   if(!haut)$('.t-content').scrollTop=ancien;
   if(page==='remix')Remix.liste();
   if(page==='mix'||page==='remix')mix.tick();
   if(page==='coop')groupe.suivre();
 }
 function carteFrance(reg){
   const shape='M63 122 120 144 157 137 151 97 195 119 213 99 242 86 244 49 281 36 306 61 325 84 346 78 365 106 397 104 421 116 462 121 446 166 432 202 402 210 386 242 352 274 378 271 394 289 389 315 408 339 396 360 438 391 402 415 376 433 326 411 288 427 272 459 251 442 226 448 189 427 162 429 127 402 145 336 149 291 165 294 139 257 141 227 113 198 65 177 35 159 50 151 32 139Z';
   const pts=C.regions.map(r=>r[1]+','+r[2]).join(' ');
   return `<svg class="t-atlas" viewBox="0 0 510 489" role="group" aria-label="Carte schématique de la tournée en France">
    <defs><pattern id="quadrille" width="33" height="33" patternUnits="userSpaceOnUse"><path d="M33 0H0V33" fill="none" stroke="#9586b3" stroke-opacity=".14"/></pattern>
    <linearGradient id="plaine" x2=".6" y2="1"><stop stop-color="#54425e"/><stop offset="1" stop-color="#292439"/></linearGradient></defs>
    <path d="${shape} M453 438 467 423 473 454 462 478 450 465Z" stroke="#8e7191" stroke-width="2" fill="url(#plaine)"/>
    <path d="M150 133Q240 167 250 161T336 221 M140 229Q193 252 211 229T294 257 M341 262Q316 338 349 398 M156 365Q205 363 242 398" fill="none" stroke="#948ac1" opacity=".34" stroke-width="3"/>
    <path d="M0 0H510V489H0Z" fill="url(#quadrille)"/>
    <text x="29" y="302" transform="rotate(-73 29 302)" class="t-ocean">ATLANTIQUE</text>
    <text x="311" y="474" class="t-ocean">MÉDITERRANÉE</text>
    <polyline points="${pts}" stroke="#c3a9d8" stroke-dasharray="4 6" stroke-width="2" fill="none"/>
    ${C.regions.map(([nom,x,y],i)=>{
     const fini=c.scores.slice(i*20,i*20+20).every(Boolean),libre=C.ouvert(c,i*20);
     return `<g data-t="region-${i}" tabindex="0" role="button" aria-label="${nom}" transform="translate(${x} ${y})" class="t-region ${reg===i?'sel':''}">
      <title>${nom}</title><circle r="${reg===i?26:20}" fill="${reg===i?'#ff9367':fini?'#78e1be':libre?'#714943':'#211f32'}" stroke="${libre?'#ffce99':'#9289ad'}"/>
      <text y="5" text-anchor="middle" fill="${reg===i||fini?'#201627':'#fff4e8'}">${fini?'✓':String(i+1).padStart(2,0)}</text></g>`
    }).join('')}</svg>`
 }
 function carte(){
   const f=C.fiche(id),r=C.regions[f.region],deb=f.region*20,done=C.nb(c),n=c.scores.slice(deb,deb+20).filter(Boolean).length;
   const actif=!!c.actif;
   const prochain=c.scores.findIndex(s=>!s);
   return `<div class="t-head"><div><small>Carrière · ${esc(c.nom)} · ${c.xp} XP</small><h2>La grande tournée</h2></div>
    <div class="t-wrap">${btn('defi','Défi du jour','',actif)+btn('essai','Essai · 30 s','',actif)}</div></div>
    <div class="t-memoire"><span id="t-statut">${esc(memoire.statut())}</span><div class="t-wrap">${ui.rapide?.()?btn('fermer',esc(ui.rapide())):''}${btn('sauver','Sauvegarder','t-enregistrer')}${btn('carnet','Mes sauvegardes')}</div></div>
    ${ui.compte?.()||''}
    ${memoire.recuperable()?'<p class="warn">Progression récupérable · '+esc(resume(memoire.recuperable()))+'</p>'+btn('carnet','Voir la récupération'):''}
    ${actif?`<div class="t-band">${ico('flag')}<b>${C.fiche(c.actif.id).lieu} · ${c.actif.phase==='tri'?'Tri en cours':c.actif.phase==='bilan'?'Bilan disponible':clock(Math.ceil(C.restant(c.actif)))+' restantes'}</b>${main('reprendre','Reprendre')}${btn('abandon','Abandonner')}</div>`:''}
    <div class="t-grid atlas"><section class="t-card t-map">
      <div class="t-head"><small>France · 48 spots</small>${tag(heures(C.duree(c))+' / 51 h 52',true)}</div>
      ${carteFrance(f.region)}
      <div class="t-head"><b>${done} / 240 concerts</b>${btn('prochain',prochain<0?'Rejouer':'Prochaine mission')}</div><progress max="240" value="${done}"></progress>
    </section>
    <section class="t-card t-etape">
      <div class="t-head">${btn('region-'+((f.region+11)%12),'‹')}<small>Étape ${f.region+1} / 12 · ${n} concerts réussis</small>${btn('region-'+((f.region+1)%12),'›')}</div>
      <h2>${r[0]}</h2><h3>${r[3]}</h3><p>${r[4]}</p><p class="tiny">${C.specialites[f.region][0]} · ${n===20?'Dans le studio':'À débloquer après 20 concerts ici'} · « ${Son.motifs[f.region+3].nom} »</p>
      <div class="t-sites">${r[5].split('|').map((l,i)=>btn('lieu-'+(deb/5+i),ico('pin',17)+'<span>'+l+'</span><b>'+c.scores.slice(deb+5*i,deb+5*i+5).filter(Boolean).length+'/5</b>',f.spot%4===i?'t-on':'')).join('')}</div>
      <div class="t-head"><h3>${f.lieu}</h3>${tag(f.style+' · '+f.bpm+' BPM')}</div>
      <div class="t-missions">${C.formats.map((m,i)=>{
        const x=f.spot*5+i;
        return btn('mission-'+x,(c.scores[x]?ico('check',15):C.ouvert(c,x)?ico('play',13):ico('lock',14))+'<span>'+m[0]+'</span><b>'+(c.scores[x]?c.scores[x]+' % · ':'')+C.fiche(x).minutes+' min</b>',x===id?'t-on':'')
      }).join('')}</div>
      <p class="tiny">${C.formats[f.type][1]} ${!C.ouvert(c,id)?(C.ouvert(c,deb)?'Termine le concert précédent sur ce spot.':'Termine les vingt concerts de la région précédente.'):'Décor conseillé · '+C.decos[f.deco]}</p>
      ${main(actif?'reprendre':'depart',actif?'Reprendre la soirée':c.scores[id]?'Rejouer ce concert':'Préparer la soirée',!actif&&!C.ouvert(c,id))}
    </section></div>`
 }
 function boutique(type,table,stock,prix){
   return (type==='cab'?[0,5,1,2,3,4,6]:table.map((_,i)=>i)).map(i=>{
     const v=table[i];
     const ok=c[stock].includes(i),lock=C.nb(c)<v[prix+1];
     const cout=ok?(c[type]===i?'Équipé':'Équiper'):lock?v[prix+1]+' concerts':v[prix]+' pièces';
     const desc=type==='truck'?v[1]+' kg · '+v[2]+' m³':type==='cab'?v[1]+' kg · '+v[2]+' W · portée '+v[3]:v[1]+' W';
     const visuel=type==='cab'&&i>=4?'<img class="h-modele" src="materiel-'+(i===6?'exekut-sub':i===5?'mhb46':'mth46')+'.svg" alt="">':ico(type==='truck'?'transport':'sono',22);
     return btn('fab-'+type+'-'+i,visuel+'<span><b>'+v[0]+'</b><small>'+desc+'</small></span><strong>'+cout+'</strong>','t-item '+(c[type]===i?'t-on':''),!ok&&(lock||v[prix]>c.fer))
   }).join('')
 }
 function bilanKit(){
   const f=C.fiche(id),o=C.options(c,f);
   return `<div class="t-stats">${[['Poids',o.masse,o.capacite,'kg'],['Volume',o.volume.toFixed(1),o.place,'m³'],['Ampli',o.audio,o.ampli,'W'],['Groupe',o.puissance,o.watts,'W'],['Portée',o.portee,f.charge,'pers.'],['Lumières',o.eclairage,1200,'W']].map(([n,x,max,u],i)=>`<div class="${(i===4?x<max:x>max)?'warn':''}"><small>${n}</small><b>${x} / ${max} ${u}</b><progress value="${x}" max="${max}"></progress></div>`).join('')}</div>
    ${o.fautes.map(([p,m])=>btn(p,m+ico('arrow',15),'t-fault')).join('')}`
 }
 function barAtelier(){
   return `<div class="t-band">${tag(pieces(c.fer)+' · '+concerts(C.nb(c)),true)}<span>Les pièces se gagnent en jouant.</span>${main(c.actif?'reprendre':'depart',c.actif?'Reprendre':'Préparer la soirée')}</div>`
 }
 function garage(){
   const v=c.truck,h=c.etat[v];
   return atelier('Garage du collectif','Transport · Peinture · Entretien',`<div class="t-grid two">
     <div class="t-card"><h3>Parc de véhicules</h3><p>Échange tes pièces contre les véhicules débloqués. Le fourgon est fourni.</p>${boutique('truck',C.vehicules,'garage',3)}
     </div><div class="t-card">
     <h3>Peinture et aménagement</h3>
     <div class="t-wrap">${C.couleurs.map((x,i)=>btn('couleur-'+i,`<svg width="26" height="26" aria-label="Peinture ${i+1}"><circle cx="13" cy="13" r="12" fill="${x}"/></svg>`,c.peinture===i?'t-on':'')).join('')}</div>
     <label>Aménagement<select data-regle="amenagement">${opts(C.equipements,c.amenagement)}</select></label>
     <p>${['+40 kg de charge utile','+2 m³ de rangement','5 points d’usure économisés par trajet'][c.amenagement]}</p>
     <h3>État du véhicule · ${h} %</h3><progress max="100" value="${h}"></progress>
     <p>Révision gratuite. Effectue les trois opérations dans cet ordre · inspection, réparation, contrôle.</p>
     <div class="t-wrap">${[1,2,0].map(i=>btn('repa-'+i,['Inspection','Réparation','Contrôle'][i],repa.includes(i)?'t-on':'',h===100)).join('')}</div>
     </div></div>`)
 }
 let rayon='sub',essaiDJ=null;
 const rayonDJ=()=>rayon==='platine'||rayon==='mixeur';
 const posteVisible=()=>page==='sono'&&rayonDJ()&&essaiDJ!==null?{...c.parc,[rayon]:essaiDJ}:c.parc;
 const nomPoste=p=>'2 × '+C.platines[p.platine][0]+' · '+C.mixeurs[p.mixeur][0];
 function rayonSon(type,table){
   const p=c.parc,o=C.options(c,C.fiche(id)),lum=type==='lum';
   const stock=p[C.stockParc(type)],dj=type==='platine'||type==='mixeur';
   const sigle={top:'T',groupe:'G',regie:'R',platine:'P',mixeur:'M'}[type];
   return table.map((modele,i)=>{
     const [nom,kg,w,extra]=modele,prix=modele.at(-1),seuil=C.seuilParc(type,i);
     const [,conso,economie]=type==='regie'?modele:[];
     const bloque=C.nb(c)<seuil;
     const possede=stock.includes(i),actif=lum?p.allumes.includes(i):p[type]===i;
     const libelle=!possede?prix+' pièces':lum?actif?'Éteindre':'Allumer':actif?'Équipé':'Équiper';
     const fonctions=type==='platine'?(1<<i)+' CUE par platine':['A / B','A / B + kick','A / B + kick et clap','A / B + kick, clap, synthé et samples'][i];
     const desc=dj?fonctions+' · '+(i?'+'+kg+' kg · +'+w+' W · '+(type==='platine'?'marge +'+extra+' ms':'ambiance +'+extra):'modèle de départ'):
       type==='regie'?conso+' W · '+(economie?'fatigue −'+economie+' pt'+(economie>1?'s':'')+' par trajet':'modèle de départ'):
       type==='top'?kg+' kg · '+w+' W par tête · portée +'+extra:
       lum?w+' W · '+kg+' kg · '+(extra?'jusqu’à +'+Math.round(C.fiche(id).jauge*extra/100)+' pers.':'éclairage de base'):
       kg+' kg · '+String(extra).replace('.',',')+' m³ · '+(w>=o.puissance?'réserve '+(w-o.puissance)+' W':'manque '+(o.puissance-w)+' W');
     const ref=lum?['AM','RV','LY','LX'][i]:sigle+(i+1);
     const visuel=type==='top'&&i>=4?'<img class="h-modele" src="materiel-'+(i===5?'exekut-top':'tms4')+'.svg" alt="">':'<i class="h-ref h-'+type+'-'+i+'">'+ref+'</i>';
     const achat=btn('fab-'+type+'-'+i,visuel+'<span><b>'+nom+'</b><small>'+desc+(!possede&&bloque?' · dès '+seuil+' concerts':'')+'</small></span><strong>'+libelle+'</strong>','t-item h-achat '+(actif?'t-on':''),!!c.actif||!possede&&(bloque||c.fer<prix)||actif&&!lum)
     if(!dj)return achat;
     const apercu=rayon===type&&essaiDJ===i;
     return '<div class="h-ligne">'+achat+`<button data-t="essayer-${type}-${i}" aria-label="Aperçu · ${nom}" aria-pressed="${apercu}" class="h-voir">${apercu?'Retour':'Voir'}</button></div>`
   }).join('')
 }
 function sono(){
   const f=C.fiche(id),o=C.options(c,f),p=c.parc;
   const parties=[
     ['sub','Subs','Caissons de basses',`${boutique('cab',C.cabinets,'stock',4)}
       <label>Paires de caissons<select data-regle="paires">${opts(['1 paire','2 paires','3 paires','4 paires'],c.paires-1)}</select></label>
       <label>Filtre · ${c.hz} Hz · cible ${f.hz} Hz<input data-regle="hz" type="range" min="60" max="110" step="5" value="${c.hz}"></label>
       <p class="tiny">Écart de ${o.ecart} Hz. Le réglage optimal rapporte 10 points d’ambiance par séquence.</p>`],
     ['top','Tops','Têtes de diffusion',`<p class="tiny">Un achat débloque le modèle pour deux ou quatre têtes. Changer de modèle ou de quantité demande de refaire les branchements.</p>
       ${rayonSon('top',C.tops)}
       <label>Nombre de tops<select data-regle="nombre">${opts(['2 têtes · une paire','4 têtes · deux paires'],p.nombre/2-1)}</select></label>`],
     ['lum','Lumières','Jeux de lumière',`<p class="tiny">Combine les appareils. Chaque achat allume le lot. Une fois sur scène, le faisceau suit le son.</p>
       ${rayonSon('lum',C.lumieres)}
       <div class="h-impact"><b>${o.eclairage} W</b><span>Jusqu’à +${Math.round(f.jauge*o.attrait/100)} personnes à ${f.lieu} · jauge ${f.jauge}</span></div>`],
     ['groupe','Groupes','Groupes électrogènes',`<p class="tiny">Le groupe alimente le son, les lumières et la régie. Consommation actuelle · ${o.puissance} W.</p>
       ${rayonSon('groupe',C.groupes)}
       ${btn('apercu-camion','Voir le groupe sur scène','t-ghost')}`],
     ['regie','Régie','Tentes de régie',`<p class="tiny">L’abri de toile est fourni. Une meilleure régie consomme moins et ménage l’équipe pendant les trajets. Tu gardes chaque modèle acheté.</p>
       ${rayonSon('regie',C.regies)}
       ${btn('apercu-regie','Voir la régie sur scène','t-ghost')}`],
     ['platine','Platines','Paires de platines',`<p class="tiny">Chaque paire élargit la zone verte de Rythme. La marge indiquée vaut de chaque côté du temps. Les repères CUE sont disponibles dans Platines et Remix.</p>
       ${rayonSon('platine',C.platines)}
       ${btn('apercu-dj','Voir le matériel équipé sur scène','t-ghost')}`],
     ['mixeur','Mixage','Tables de mixage',`<p class="tiny">Les voies se règlent dans Platines et Remix. Cinq bonnes réponses de Rythme donnent le bonus d’ambiance complet, dans la limite de 100 %.</p>
       ${rayonSon('mixeur',C.mixeurs)}
       ${btn('apercu-dj','Voir le matériel équipé sur scène','t-ghost')}`],
     ['amp','Amplis','Amplification',`${boutique('amp',C.amplis,'amplis',2)}
       <p class="tiny">L’ampli alimente les subs et les tops. La régie s’équipe séparément.</p>`]
   ];
   return atelier('Le hangar','Atelier du son · '+esc(c.nom),`<div class="t-grid two h-panneau"><div class="t-card">
     <div class="h-nav" role="group" aria-label="Matériel du hangar">${parties.map(([type,n])=>`<button data-t="rayon-${type}" aria-pressed="${rayon===type}">${n}</button>`).join('')}</div>
     ${parties.map(([type,n,titre,html])=>`<section ${type===rayon?'':'hidden'}><h3>${titre}</h3>${html}</section>`).join('')}
     ${c.actif?'<p class="tiny">Matériel verrouillé pendant une soirée.</p>':''}</div>
     <div class="t-card h-fil"><div class="t-head"><h3>Chaîne du signal</h3>${tag(c.branche?'Signal OK':cables.length+' / 5',c.branche)}</div>
     <p class="tiny">${C.cables.join(' → ')}</p><div class="t-wrap">
     ${C.shuffle([0,1,2,3,4],f.seed).map(i=>btn('fil-'+i,C.cables[i],c.branche||cables.includes(i)?'t-on':'',c.branche||cables.includes(i)||!!c.actif)).join('')}</div></div></div>`)
 }
 function equipe(){
   return atelier('Collectif et déco','Rotation · Renforts · Scénographie',`<div class="t-grid two">
     <section class="t-card"><h3>${esc(c.nom)} · ${C.options(c,C.fiche(id)).force} % de forme</h3>
     <p>Les deux membres de réserve récupèrent 35 points à chaque trajet. Le rôle préféré vaut 15 points de forme.</p>
     ${C.roles.map((r,j)=>`<label>${r}<select data-regle="role-${j}">${opts(C.noms.map((x,i)=>x+' · '+c.forme[i]+' % · '+C.roles[i%4]),c.equipe[j])}</select></label>`).join('')}
     <p>Réserve · ${C.noms.filter((_,i)=>!c.equipe.includes(i)).join(' et ')}</p>
     <label>Nom du sound system<input type="text" data-regle="nom" maxlength="24" value="${esc(c.nom)}"></label></section>
     <section class="t-card"><h3>Décor de la scène</h3><p>Le public de ${C.fiche(id).lieu} préfère « ${C.decos[C.fiche(id).deco]} ».</p>
     <div class="t-sites">${C.decos.map((d,i)=>btn('deco-'+i,`<svg viewBox="0 0 76 40" width="64" height="42" aria-hidden="true"><path d="M1 4L38 ${18+i*4} 75 4" stroke="${couleur(i)}" fill="none"/>${Array.from({length:5},(_,j)=>`<circle cx="${10+j*14}" cy="${7+(i+3)*(2-Math.abs(2-j))}" r="${2+i*.45}" fill="${couleur(i)}"/>`).join('')}</svg>${d}`,c.deco===i?'t-on':'')).join('')}</div>
     <p>Un décor accordé au spot ajoute 5 points par séquence et modifie les lumières du concert.</p></section></div>`)
 }
 function carnet(){
   const heuresJouees=heures(c.temps/60);
   return lead('Carnet de route','Sauvegarde automatique · Cet appareil')+`<div class="t-grid two"><section class="t-card">
    <h3>${esc(c.nom)}</h3><p>${concerts(C.nb(c))} · ${c.xp} XP · ${pieces(c.fer)}</p>
    <div class="t-summary">${[['Programme validé',heures(C.duree(c))],['Temps joué',heuresJouees],['Record',c.record+' pers.'],['Défis',c.bonus],['Coop',c.coop+' soirées'],['Or',c.scores.filter(n=>n>=90).length]].map(([l,x])=>`<span><small>${l}</small><b>${x}</b></span>`).join('')}</div>
    <p>Le temps joué cumule la lecture des concerts et des essais. Chaque série réussie en Rythme raccourcit le set. Le programme validé indique la durée prévue avant les gains.</p>
    ${coffre()}
    <p>La partie rapide possède sa propre sauvegarde. Les musiques et les codes d’invitation restent séparés de la carrière.</p>
    ${btn('aide',reduit?'Mode guidé activé':'Activer le mode guidé',reduit?'t-on':'')}
    <p>Ce mode laisse le motif visible et surligne le pad à utiliser. Il conserve la durée des concerts.</p>
    ${document.documentElement.hasAttribute('data-sources')?'<p>Onde Libre · Licence MIT</p><a style="color:var(--mint)" href="Onde-Libre-Beta-Open-Source.zip" download>Télécharger le code source complet</a>':''}
    </section><div class="t-card"><h3>Les douze étapes</h3>
    ${C.regions.map((r,i)=>btn('region-'+i,`<span>${i+1} · ${r[0]}</span><b>${c.scores.slice(i*20,i*20+20).filter(Boolean).length}/20</b>`,'t-regionline')).join('')}</div></div>`
 }
 function depart(){
   const f=C.fiche(id),o=C.options(c,f);
   return lead(f.lieu,'Mission '+(id+1)+' · '+f.nom)+`<div class="t-grid two"><section class="t-card"><small>${C.regions[f.region][0]} · ${f.style}</small>
   <h2>${f.minutes} minutes de live</h2><p>${C.formats[f.type][1]} Jauge de ${f.jauge} personnes. Joue avec la foule ou profite du set en écoute libre.</p>
   <div class="t-wrap">${tag('Cible · '+f.hz+' Hz')+tag(f.bpm+' BPM')+tag('Bonus +'+o.bonus,true)}</div>
   ${bilanKit()}${!C.ouvert(c,id)?'<p class="warn">Ce concert est encore verrouillé.</p>':''}
   ${main('go','Prendre la route',!!c.actif||!!o.fautes.length||!C.ouvert(c,id))}</section>
   <div class="t-card"><h3>Préparatifs</h3>${[['garage','Transport',C.vehicules[c.truck][0]+' · état '+c.etat[c.truck]+' %'],['sono','Sonorisation',c.paires*2+' × '+C.cabinets[c.cab][0]+' · '+C.amplis[c.amp][0]],['rayon-groupe','Groupe électrogène',C.groupes[c.parc.groupe][0]+' · '+o.puissance+' W utilisés'],['rayon-regie','Régie',C.regies[c.parc.regie][0]],['rayon-platine','Poste DJ',nomPoste(c.parc)],['equipe','Décor conseillé · '+C.decos[f.deco],C.decos[c.deco]+' · équipe à '+o.force+' %'],['musique','Programmation',ui.titre()],['mix','Mix sur deux platines',mix.enCours?'Mix en cours':'Préparer un mix']].map(([p,t,d])=>btn(p,'<span><b>'+t+'</b><small>'+esc(d)+'</small></span>'+ico('arrow'),'t-item')).join('')}
   <p class="tiny">Gagne des pièces en terminant les concerts. Le studio permet de jouer sans connexion.</p></div></div>`
 }
 function show(){
   const a=c.actif,f=C.fiche(a.id);
   if(a.phase==='route')return lead(f.lieu,'En convoi · '+C.meteo[a.meteo])+`<p>Le collectif recommande « ${C.routes[a.meteo%3][0]} » pour cette météo. Suivre ce conseil vaut 5 points d’ambiance en plus.</p>
   <div class="t-grid trois">${C.routes.map(([n,d,h,k,b],i)=>`<div class="t-card"><small>Trajet 0${i+1}</small><h2>${n}</h2><p>${d}</p>
   <p>${a.mode==='carriere'?'Usure '+Math.max(1,h+(a.meteo>1?4:0)-(c.amenagement===2?5:0))+' % · fatigue '+C.fatigue(c,i)+' %':'Matériel de prêt'} · +${b+(i===a.meteo%3?5:0)} points</p>
   ${main('route-'+i,'Choisir ce trajet')}</div>`).join('')}</div>`;
   if(a.phase!=='live')return '';
   const mode=jeu?.mode;
   const choix=[['libre','Écoute libre'],['lecture','Rythme']];
   const modes=`<div class="t-modes" role="group" aria-label="Mode du set">${choix.map(([k,label])=>
     `<button data-t="${k}" aria-pressed="${mode===k}">${label}</button>`).join('')}</div>`;
   return `<section class="t-card t-live t-ecoute">
    <div class="t-head"><small>${f.lieu} · ${C.meteo[a.meteo]}</small>${btn('pause',jeu?'Pause':'Carte')}</div>
    <div class="t-head"><b id="t-etat" role="status">${!jeu?'Durée restante':jeu.enLecture?'Set en cours':'En attente de lecture'}</b><span id="t-time">${clock(Math.ceil(C.restant(a)))}</span></div>
    <progress id="chrono-progres" aria-label="Progression du set" max="${a.total*15}" value="${a.total*15-C.restant(a)}"></progress>
    ${!jeu?(ui.compte?.()||''):''}
    ${!jeu?`<h2>${a.passages||a.ecouteMs?'Reprendre le set':'Lancer le set'}</h2>
      <p>Choisis un morceau ou démarre directement avec le son sélectionné.</p>
      ${main('musique','Musique')}
      <p><b>Deux façons de jouer</b></p>
      ${modes}
      <p>En écoute libre, la foule danse sur ta musique. En Rythme, réponds avec les touches 1 à 4.</p>
      <p><b>Rythme</b> retire 10 s du décompte toutes les 3 bonnes réponses, ou 30 s si les 3 sont dans le vert. En écoute libre, le décompte reste normal.</p>
      ${feedback?'<p>'+esc(feedback)+'</p>':''}
      <div class="t-wrap">${btn('aide',reduit?'Guidage activé':'Mode guidé',reduit?'t-on':'')+btn('mix','Platines')}</div>`:
      `${modes}
       <div class="t-head t-vibe"><b id="t-ambiance">Ambiance · ${C.affluence(a).score} %</b>${btn('musique','Musique')}</div>
       ${mode==='lecture'?`<div class="t-bonus"><div class="t-head"><b id="t-serie">${serie(a.rythme)}</b><span id="t-gagne">${secondesGagnees(a.rythme.avanceMs)} gagnées</span></div>
        <span>3 bonnes réponses · −10 s &nbsp; / &nbsp; 3 dans le vert · −30 s</span></div>`:''}
       ${mode==='libre'?'<p>La foule suit les basses et les montées du morceau. Passe en Rythme pour gagner du temps.</p>':
       `<div id="appel"></div><div class="t-beat h-zone-${c.parc.platine}"><i id="curseur"></i></div>
        <div id="t-pads"></div>
        <div class="t-note" id="t-feedback" role="status"></div>
        <p id="t-aide"></p>`}
       <div class="t-regle">Le set continue même si tu passes ton tour.</div>`}
   </section>${jeu?'<div class="fx-live">'+Remix.compact(mode)+'</div>':''}`
 }
 function tri(){
   const a=c.actif;
   return lead('Rendre le spot propre',C.fiche(a.id).lieu+' · Fin du set')+`<section class="t-card t-tri"><small>Tour de ramassage · ${a.nettoye+1} / 6</small><h2>${C.tri(a).nom}</h2>
   ${a.rythme.avanceMs?'<p class="t-gain-fin">Rythme · '+secondesGagnees(a.rythme.avanceMs)+' gagnées sur le set</p>':''}
   <p>Choisis le bac du collectif. Les objets consignés repartent avec le stand.</p>
   <div class="t-sites">${C.bacs.map((n,i)=>btn('tri-'+i,ico('box',26)+n)).join('')}</div><progress max="6" value="${a.nettoye}"></progress></section>`
 }
 function bilan(){
   const x=dernier,f=C.fiche(x.id);
   return lead(x.score>=90?'Disque d’or':x.score>=75?'Disque d’argent':'Concert réussi',f.lieu+' · '+f.nom)+`<div class="t-fin-public">${plateau()}<div class="t-card t-tri">
     <div class="t-summary">${[['Ambiance',x.score+' %'],['Public',x.publicN+' pers.'],['Collectif','+'+x.fer+' pièces'],['Expérience','+'+x.xp+' XP']].map(([l,v])=>`<span><small>${l}</small><b>${v}</b></span>`).join('')}</div>
     <h3>${C.nb(c)===240?'Tournée terminée · 240 concerts':x.mode==='essai'?'Essai terminé':x.mode==='defi'?'Défi du jour terminé':x.premiere?'Nouveau concert accessible':'Record de la scène · '+c.scores[x.id]+' %'}</h3>
     ${x.avanceMs?'<p class="t-gain-fin">Temps gagné en Rythme · '+secondesGagnees(x.avanceMs)+'</p>':''}
     <p>${x.mode==='essai'?'Cet entraînement ne valide aucun concert de carrière. Choisis « Préparer la soirée » sur la carte pour avancer. ':''}${C.nb(c)} / 240 concerts validés. ${x.mode==='carriere'&&x.premiere&&[3,4,12,13,16,36,48].includes(C.nb(c))?'Un nouveau plan est disponible dans les ateliers.':''}</p>
     ${x.premiere&&C.nb(c)%20===0?'<h3>Nouvelle boucle du studio · « '+Son.motifs[f.region+3].nom+' »</h3>'+btn('mix','Essayer sur les platines'):''}
     ${ui.compte?.()||''}
     ${main('prochain','Continuer la tournée')}</div></div>`
 }
 function pause(){
   finVeille();
   if(jeu){
     jeu=null;decoFlash=-1;ui.suspend?.(page);
     feedback='Pause · Temps de lecture et ambiance conservés.';
     save()
   }
   if(page==='show'&&c.actif?.phase==='live')afficher(false)
 }
 function pretEcoute(){return page==='show'&&c.actif?.phase==='live'&&!jeu}
 function lancerEcoute(){
   if(!pretEcoute()||document.hidden||!ui.enLecture())return false;
   changerMode('libre');return true
 }
 function changerMode(mode){
   if(page!=='show'||c.actif?.phase!=='live'||mode===jeu?.mode)return;
   if(!jeu){
     if(!ui.enLecture())ui.ecouter();
     precedent=performance.now();
     jeu={enLecture:ui.enLecture()};
     feedback=''
   }else{
     // Les trois modes partagent le lecteur, l'appel en cours et la même horloge.
     decoFlash=-1;
     save()
   }
   jeu.mode=mode;jeu.index=-1;jeu.mesure=-1;
   afficher(false);appel()
 }
 function appel(){
   const a=c.actif,i=Math.floor(a.ecouteMs/3000);
   if(jeu.mode==='libre')return;
   if(jeu.index!==i||jeu.mesure!==a.passages){
     if(jeu.mesure!==a.passages)jeu.partition=C.partition(a);
     jeu.mesure=a.passages;jeu.index=i;
     const p=jeu.partition,x=p.actions[i],deja=a.appels[i]!==null;
     const haut=`<div class="t-head"><small>${p.titre}</small><span>Appel ${i+1}/5</span></div>`;
     {
       $('#appel').innerHTML=haut+'<h2>'+x.p+'</h2>'+(p.apercu&&(reduit||i===0)?'<b>'+p.apercu+'</b>':'');
       $('#t-pads').innerHTML=x.b.map((label,j)=>btn('pad-'+j,`<small>${j+1}</small>${label}`,reduit&&x.sol===j?'t-on':'',deja)).join('');
       $('#t-aide').textContent=p.aide+' · Touches 1 à 4'
     }
     $('#t-feedback').textContent=deja?'Réponse enregistrée.':''
   }
   $('#curseur').style.left=((a.ecouteMs%3000)/30)+'%'
 }
 function avancer(t){
   if(!jeu||t<precedent)return;
   const a=c.actif,ms=Math.floor(t)-Math.floor(precedent),joue=ui.enLecture();
   precedent=t;
   const bloc=Math.floor(a.ecouteMs/5000);
   const mesure=joue&&jeu.enLecture&&C.avancerEcoute(c,ms);
   if(mesure||Math.floor(a.ecouteMs/5000)!==bloc)save();
   if(a.phase==='tri'){finVeille();jeu=null;return setPage('tri')}
   if(joue!==jeu.enLecture){
     jeu.enLecture=joue;
     $('#t-etat').textContent=joue?'Set en cours':'Chrono en pause';
     if(!joue)save()
   }
   if(document.hidden)return;
   const reste=C.restant(a),heure=clock(Math.ceil(reste));
   if($('#t-time').textContent!==heure)$('#t-time').textContent=heure;
   $('#chrono-progres').value=a.total*15-reste;
   appel()
 }
 function noter(ok,juste,texte){
   const a=c.actif,r=a.rythme,avant=r.avanceMs;
   const rythme=jeu.mode==='lecture';
   const gain=C.repondre(a,ok,juste,'rythme');
   const economie=r.avanceMs-avant;
   if(rythme){
     $('#t-serie').textContent=serie(r);
     $('#t-gagne').textContent=secondesGagnees(r.avanceMs)+' gagnées';
     if(economie){
       $('#t-time').textContent=clock(Math.ceil(C.restant(a)));
       $('#chrono-progres').value=a.total*15-C.restant(a);
       texte=(economie===30000?'Trois dans le vert !':'Série réussie !')+' −'+secondesGagnees(economie)
     }
   }
   $('#t-feedback').textContent=texte+(gain?' · +'+gain+' points sur cette séquence':'');
   $('#t-ambiance').textContent='Ambiance · '+C.affluence(c.actif).score+' %';
   save()
 }
 function pad(i){
   if(jeu?.mode!=='lecture'||!jeu.enLecture||!ui.enLecture())return;
   const n=jeu.index,p=jeu.partition,x=p.actions[n],delta=c.actif.ecouteMs%3000;
   if(c.actif.appels[n]!==null)return;
   const juste=Math.abs(delta-1500)<C.zoneVerte(c),ok=i===x.sol;
   $('#t-pads').children[i].classList.add(ok?'t-yes':'t-no');
   noter(ok,juste,ok?(juste?'Calé sur le temps !':'Bonne réponse'):'Attendu · '+x.b[x.sol]);
   if(p.style===6&&mix.enCours)mix.fondu([0,30,70,100][i]);
   if(p.style===5)decoFlash=i;
   Remix.pad(p.style,i)
 }
 function reprise(){
   if(!c.actif)return setPage('carte');
   id=c.actif.id;
   if(c.actif.phase==='bilan'){dernier=C.finir(c);if(dernier.premiere)id=Math.max(0,c.scores.findIndex(x=>!x));save('etape');return setPage('bilan')}
   setPage(c.actif.phase==='tri'?'tri':'show')
 }
 function avertir(txt){message=txt;const el=$('.t-message');if(el)el.textContent=txt;flash(txt)}
 function backup(){
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(c)],{type:'application/json'}));
   a.href=url;a.download='onde-libre-beta-carriere.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 function clic(code){
   const [k,v,w]=code.split('-'),n=Number(v);
   if(k==='vue'&&(Object.hasOwn(vues,v)||v==='public'&&(page==='show'||page==='bilan'))){
     vue=v;
     root.querySelectorAll('.t-angles button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===code)));
     return
   }
   if(k==='essayer'&&rayonDJ()&&rayon===v){essaiDJ=essaiDJ===+w?null:+w;return afficher(false)}
   if(k==='rayon'){essaiDJ=null;rayon=v;return page==='sono'?afficher(false):setPage('sono')}
   if(k==='apercu'){setPage('equipe');return clic('vue-'+v)}
   if(k==='pad')return pad(n);
   if(k==='g')return groupe.clic(v,Number(w));

   if(k==='fermer')return setPage('');
   if(k==='pause')return jeu?pause():setPage('carte');
   if(k==='reprendre')return reprise();
   if(k==='musique'){pause();return ui.musique()}
   if(k==='sauver'){
     const ok=save('manuel');
     if(page==='carnet'||page==='carte')afficher(false);
     return avertir(ok?'Copie manuelle enregistrée sur cet appareil.':memoire.erreur)
   }
   if(k==='sauvetage'){const p=memoire.recuperable();if(p)return restaurer(p);return}
   if(k==='copie'){const x=memoire.copies()[n];if(x)return restaurer(x.partie);return}
   if(k==='export'){preparatifs();return backup()}
   if(k==='import')return $('#t-import').click();
   if(['libre','lecture'].includes(k))return changerMode(k);
   if(k==='abandon'){
     $('.t-band').innerHTML='Quitter cette soirée et perdre ses séquences en cours ?'+btn('reprendre','Continuer')+btn('perdre','Abandonner la soirée','t-fault');return
   }
   if(k==='perdre'){c.actif=null;feedback='';save('etape');return setPage('carte')}
   if(k==='aide'){reduit=!reduit;return afficher(false)}
   if(nav.some(x=>x[0]===k)||k==='depart')return setPage(k);
   if(k==='prochain'){id=Math.max(0,c.scores.findIndex(x=>!x));save();return setPage('carte')}
   if(k==='region'||k==='lieu'||k==='mission'){
     const debut=k==='region'?n*20:k==='lieu'?n*5:n;
     const next=c.scores.slice(debut,debut+(k==='region'?20:k==='lieu'?5:1)).findIndex(x=>!x);
     id=debut+Math.max(0,next);if(!c.actif)save();return page==='carte'?afficher(false):setPage('carte')
   }
   if(k==='route'){if(C.route(c,n)){save();reprise()}return}
   if(k==='tri'){
      if(!C.ranger(c,n))return avertir('Essaie le bac '+C.bacs[C.tri(c.actif).bac]+'.');
      save();return reprise()
   }
   if(['go','essai','defi'].includes(k)){
     const date=new Date().toISOString().slice(0,10);
     const seed=C.rng(Number(date.replaceAll('-','')));
     const ok=k==='defi'?C.depart(c,seed%240,'defi',seed,date):C.depart(c,id,k==='go'?'carriere':'essai');
     if(!ok)return avertir('Vérifie les préparatifs ou reprends la soirée en cours.');
     feedback=k==='defi'?'Défi du jour · 2 minutes. Une récompense par jour.':'';
     save();return reprise()
   }
   if(c.actif)return avertir('Le convoi est parti. Termine ou abandonne la soirée avant de changer le matériel.');
   message='';
   if(k==='couleur'){c.peinture=n;vue='camion'}
   if(k==='deco'){c.deco=n;vue='mur'}
   if(k==='fab'){
     const solde=c.fer;
     if(!C.fabriquer(c,v,+w))return;
     essaiDJ=null;
     if(v==='truck')repa=[];
     if(['cab','amp','top'].includes(v))cables=[];
     vue=v==='truck'?'camion':'mur';
     if(c.fer!==solde)flash('Achat effectué · '+pieces(solde-c.fer)+' · solde '+pieces(c.fer))
   }
   if(k==='fil'){
     vue='regie';
     if(n!==cables.length){cables=[];message='Vérifie l’ordre du signal. Repars de la source.'}
     else cables.push(n);
     if(cables.length===5){c.branche=true;cables=[]}
   }
   if(k==='repa'){
     if(n===repa.length)repa.push(n);
     else{repa=[];message='Recommence par l’inspection.'}
     if(repa.length===3){c.etat[c.truck]=100;repa=[];message='Véhicule remis à neuf.'}
   }
   save();afficher(false)
 }
 root.addEventListener('click',e=>{
   const el=e.target.closest('[data-t],button[data-dj]');if(!el||el.disabled)return;
   if(el.dataset.dj)return mix.handle(el);
   clic(el.dataset.t)
 });
 root.addEventListener('input',e=>{if(e.target.type==='range'&&e.target.dataset.dj)mix.handle(e.target)});
 root.addEventListener('change',async e=>{
   const el=e.target;
   if(el.id==='t-import'){
     const f=el.files[0];if(!f)return;
     try{
       if(f.size>30000)throw Error();
       const nouvelle=C.restaurer(JSON.parse(await f.text()));
       el.value='';
       if(page==='carnet')restaurer(nouvelle)
     }catch{avertir('Fichier de carrière invalide. Ta progression reste intacte.')}
     return
   }
   if(el.dataset.coop)return groupe.regler(el);
   if(el.dataset.dj&&el.type!=='range')return mix.handle(el);

   if(!el.dataset.regle)return;
   if(c.actif){afficher(false);return avertir('Réglages verrouillés pendant la soirée.')}
   const [k,v]=el.dataset.regle.split('-');
   if(k==='nom')c.nom=el.value.trim().slice(0,24)||'Les Ondes';
   if(k==='role')C.affecter(c,+v,+el.value);
   if(k==='nombre'){c.parc.nombre=2*(1+Number(el.value));c.branche=false;cables=[]}
   if(k==='paires'){vue='mur';c.paires=+el.value+1;c.branche=false;cables=[]}
   if(k==='hz'||k==='amenagement'){c[k]=+el.value;vue=k==='hz'?'regie':'camion'}
   save();afficher(false)
 });
 window.addEventListener('keydown',e=>{
   if(!page||document.querySelector('#panel').open||e.repeat)return;
   if(e.key==='Escape'){e.preventDefault();return jeu?pause():setPage('')}
   if(e.key==='Enter'&&e.target.classList?.contains('t-region'))return clic(e.target.dataset.t);
   if(jeu?.mode==='lecture'&&/^(Digit|Numpad)[1-4]$/.test(e.code)){e.preventDefault();pad(+e.code.slice(-1)-1)}
 });
 function finVeille(){if(veille!==null){window.clearInterval(veille);veille=null}}
 document.addEventListener('visibilitychange',()=>{
   finVeille();
   if(jeu){
     avancer(performance.now());
     if(document.hidden&&jeu){
       save();
       veille=window.setInterval(()=>avancer(performance.now()),1000)
     }
   }else if(document.hidden&&(page==='remix'||page==='mix'))ui.suspend?.(page)
 });
 window.addEventListener('pagehide',()=>{if(jeu)pause()});
 function image(){
   const a=c.actif;
   const live=page==='show'&&a?.phase==='live';
   const fin=page==='bilan'&&dernier;
   const studio=page==='mix'||page==='remix';
   if(!live&&!fin&&!studio&&!['garage','sono','equipe'].includes(page))return null;
   const f=C.fiche(live?a.id:fin?fin.id:id);
   // Une répétition a son propre public et ne modifie jamais la soirée en cours.
   let publicScene=studio?{tour:0,foule:80,jauge:120,ambiance:70}:null;
   if(live||fin){
     const stats=fin?{foule:fin.publicN,score:fin.score}:C.affluence(a,f.jauge);
     if(jeu){
       const el=$('#t-ambiance'),label='Ambiance · '+stats.score+' %';
       if(el&&el.textContent!==label)el.textContent=label
     }
     publicScene={tour:fin?1:a.passages,foule:stats.foule,jauge:f.jauge,ambiance:stats.score};
     const compteur=$('#t-public');
     if(compteur&&compteur.textContent!==String(stats.foule))compteur.textContent=String(stats.foule)
   }
   const poste=posteVisible();
   return {terrain:{vue:page==='sono'?(rayonDJ()?'dj':'mur'):vue,platine:poste.platine,mixeur:poste.mixeur,nom:c.nom,spot:f.ambiance,camion:c.truck,amenagement:c.amenagement,etape:8,
     cab:c.cab,amp:c.amp,hz:c.hz,raccord:c.branche?5:cables.length,
     hangar:page==='sono',modeleTop:c.parc.top,regie:c.parc.regie,groupe:c.parc.groupe,feux:c.parc.allumes,
     sub:2*c.paires,top:tetes(),lumiere:c.parc.allumes.includes(3)?2:c.parc.allumes.length?1:0,peinture:couleur(c.peinture),
     decor:couleur(live&&decoFlash>=0?decoFlash:c.deco),meteo:live?a.meteo:0,deco:c.deco},
     public:publicScene,repetition:studio,concert:live}
 }
 function instantane(){
   const prochain=c.scores.findIndex(n=>!n);
   const cible=c.actif?.id??(page==='bilan'&&prochain>=0?prochain:id);
   return JSON.parse(JSON.stringify({c,id:cible,page:c.actif?(c.actif.phase==='tri'?'tri':'show'):'carte'}))
 }
 function appliquer(etat){
   const partie=C.restaurer(etat.c);
   if(jeu){finVeille();jeu=null;ui.suspend?.('show')}
   c=partie;id=etat.id;dernier=etat.dernier||null;
   cables=serieOrdre(c.preparation?.cables);repa=serieOrdre(c.preparation?.revision);feedback='';decoFlash=-1;save('etape');
   setPage(etat.page)
 }
 function acces(){
   const zone=$('.t-perso');if(!zone)return;
   const ancien=zone.querySelector('[data-admin]');
   if(!ui.admin()){ancien?.remove();return}
   if(!ancien)zone.querySelector('.fm-compte').insertAdjacentHTML('afterend','<button class="a-open" data-admin="menu" title="Avance rapide · F8">Admin</button>')
 }
 return {ouvrir:setPage,get erreurSauvegarde(){return memoire.erreur},lancerEcoute,get pretEcoute(){return pretEcoute()},instantane,appliquer,reinitialiser,acces,get enCoop(){return page==='coop'},pauseAdmin:()=>{if(jeu)pause()},get ouverte(){return !!page},image,
   tick(t){if(jeu)avancer(t);if(t-lastTick>70){if(page==='mix'||page==='remix'||mix.enCours)mix.tick();lastTick=t}},
   get avance(){return C.nb(c)},get reprise(){return !!c.actif}
 }
}
