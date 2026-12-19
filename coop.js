'use strict';
function creerGroupe({btn,main,tag,esc,opts,flash,ui,nom,spot,change,gagne}){
 const stockage='onde-libre.coop.session',C=Carriere;
 let session=null,s=null,timer,erreur='',busy=false,derniere='',lastWin='',generation=0;
 try{session=JSON.parse(sessionStorage.getItem(stockage))}catch{}
 const modules=['Subs','Têtes','Projection','Régie'];
 const ateliers=['Son','Lumière','Accueil','Logistique'];
 const reponses=[['Kick','Acide','Écho','Break'],['Ambre','Bleu','Vert','Rose'],['Eau','Repos','Infos','Danse'],['Câbles','Caisse','Énergie','Bâche']];
 const consignes=[
   ['Marque le premier temps','Lance la ligne TB','Fais résonner la fin','Coupe le rythme'],
   ['Coucher de soleil','Nuit marine','Forêt','Aurore rose'],
   ['Remplis les gourdes','Ouvre le coin calme','Oriente les arrivants','Rejoins le floor'],
   ['Relie les amplis','Range le matériel','Alimente la régie','Couvre la table']
 ];
 function vider(){
   session=null;s=null;derniere='';generation++;clearTimeout(timer);
   try{sessionStorage.removeItem(stockage)}catch{}
 }
 function suivre(){
   clearTimeout(timer);
   if(session)timer=setTimeout(()=>envoi('lire'),s?.phase==='live'?1150:2300)
 }
 async function envoi(op,props={}){
   if(busy&&op==='lire')return suivre();
   if(busy&&busy!=='lire')return;
   const seq=++generation;busy=op;clearTimeout(timer);
   try{
     if(!['http:','https:'].includes(location.protocol))throw Error('La coopération nécessite la version hébergée avec PHP.');
     const res=await fetch('collectif.php',{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000),
       headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...session,...props})});
     if(seq!==generation)return;
     if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Le serveur de coopération nécessite PHP 8.1 ou plus.');
     const data=await res.json();if(seq!==generation)return;
     if(!res.ok){
       if(op==='lire'&&[403,404].includes(res.status))vider();
       throw Error(data.erreur||'Soirée indisponible.')
     }
     if(op==='quitter'){vider();erreur='';change();return}
     if(data.cle){
       session={id:data.id,code:data.code,cle:data.cle};
       try{sessionStorage.setItem(stockage,JSON.stringify(session))}catch{}
     }
     const ancien=s?.phase;
     s=data.salle;
     if(s.phase==='live'&&ancien!=='live'&&document.getElementById('equipe-serveur'))ui.ecouter();
     const termine=s.joueurs[session.id]?.concertTermine??(s.phase==='fin'?s.concert:0);
     if(termine&&lastWin!==session.code+termine){
       lastWin=session.code+termine;
       let dejaCompte=false;
       try{
         dejaCompte=sessionStorage.getItem('tour.coop.last')===lastWin;
         if(!dejaCompte)sessionStorage.setItem('tour.coop.last',lastWin)
       }catch{}
       if(!dejaCompte)gagne()
     }
     const signature=JSON.stringify({...s,maj:0,depuis:0});
     const refresh=erreur||signature!==derniere||op!=='lire'||(s.phase==='live'&&s.maj-s.depuis>=25&&!document.querySelector('[data-t="g-passer"]'));
     derniere=signature;erreur='';if(refresh)change()
   }catch(e){
     if(seq!==generation)return;
     erreur=e.name==='TimeoutError'?'Le serveur tarde à répondre.':e.message;
     if(session)change();else{const el=document.querySelector('#t-warning');if(el)el.textContent=erreur;else change()}
   }finally{
     if(generation===seq||!session){busy=false;suivre()}
   }
 }
 function html(){
   const intro=`<div class="t-head"><div><small>Multijoueur · 2 à 4 personnes</small><h2>${s?esc(s.nom):'Créer un sound system'}</h2></div>${s?btn('g-quitter','Quitter le groupe'):''}</div>`;
   if(!s||!session)return intro+`<p>Réunis tes amis avec un code. Préparez le matériel puis coordonnez vos rôles sur douze manches. Chacun garde sa musique dans son navigateur.</p>
    <div class="t-grid two"><section class="t-card"><h3>Ta place dans le collectif</h3>
      <label>Pseudo<input id="t-pseudo" autocomplete="off" maxlength="18" value="DJ ${100+Math.floor(Math.random()*900)}"></label>
      <label>Nom du collectif<input id="t-nom" maxlength="24" value="${esc(nom())}"></label>
      ${main('g-creer','Créer une soirée')}</section>
      <section class="t-card"><h3>Rejoindre une soirée</h3><label>Code reçu<input autocomplete="off" id="t-code" placeholder="12 caractères" maxlength="12"></label>
      ${main('g-entrer','Rejoindre avec mon pseudo')}<p class="tiny">Garde le code dans ton groupe. Une salle vide se ferme et une salle inactive expire au bout de deux heures.</p></section></div>
      ${session?btn('g-reprendre','Reprendre la session')+btn('g-oublier','Oublier la session'):''}<p id="t-warning" role="alert" class="warn">${esc(erreur)}</p>`;
   const host=s.host===session.id,me=s.joueurs[session.id],list=Object.entries(s.joueurs),launch=list.length>1&&list.every(([,p])=>p.pret);
   const accueil=`<div class="t-band" id="equipe-serveur"><b>${C.fiche(s.spot*5).lieu}</b>${tag('Code · '+session.code,true)}${btn('g-copier','Copier le code')}${btn('musique','Musique')}</div>`;
   const equipe=`<section class="t-card"><h3>${list.length}/4 · Équipe</h3>
    ${list.map(([id,p])=>`<div class="t-item t-person"><span><b>${esc(p.pseudo)}${id===session.id?' · toi':''}${id===s.host?' ★':''}</b><small>${ateliers[p.role]} · ${modules[p.module]}</small></span>
       ${tag(s.phase==='studio'?(p.pret?'Prêt':'Prépare'):(p.joue?'✓ ':'')+p.points+' pts',p.joue||p.pret)}</div>`).join('')}
    <p>Chaque type de matériel différent amène 20 personnes. Un accord parfait en amène 40 supplémentaires par manche.</p>
    ${btn('g-lire','Actualiser')}</section>`;
   let jeu;
   if(s.phase==='studio')jeu=`<h3>La préparation</h3>${host?`<label>Lieu<select data-coop="spot">${opts(Array.from({length:48},(_,i)=>C.fiche(i*5).lieu),s.spot)}</select></label>`:'<p>La régie choisit le spot.</p>'}
    <p>Ton poste · <b>${ateliers[me.role]}</b>. Choisis le matériel que tu apportes.</p>
    <div class="t-sites">${modules.map((m,i)=>btn('g-module-'+i,m,me.module===i?'t-on':'')).join('')}</div>
    ${btn('g-pret',me.pret?'Modifier ma préparation':'Je suis prêt','t-ready')}
    ${host?main('g-lancer','Lancer le live',!launch):'<p>La régie lance la soirée une fois tout le monde prêt.</p>'}`;
   if(s.phase==='live')jeu=`<small>${ateliers[me.role]} · Manche ${s.round} / 12</small><h2>${s.public} personnes</h2>
    <progress max="12" value="${s.round}"></progress><p>${me.joue?'Action envoyée. Attends les autres membres.':consignes[me.role][me.cible]}</p>
    <div class="t-sites">${reponses[me.role].map((rep,i)=>btn('g-pad-'+i,rep,'',me.joue)).join('')}</div>
    <p>Dernier accord · ${s.dernier||'en attente'}</p>${host&&s.maj-s.depuis>=25?btn('g-passer','Clore la manche'):''}`;
   if(s.phase==='fin')jeu=`<small>Lever du soleil · 12 / 12</small><h2>${s.public} personnes</h2><p>${esc(s.nom)} a terminé la soirée. Tes bonnes actions · ${me.points} sur 12.</p>
   ${host?main('g-reouvrir','Organiser une autre soirée'):'La régie peut lancer une autre soirée.'}`;
   return intro+accueil+`<div class="t-grid two">${equipe}<section class="t-card">${jeu}</section></div><p class="warn" role="alert">${esc(erreur)}</p>`
 }
 function clic(op,i){
   const el=id=>document.getElementById(id)?.value.trim();
   if(op==='oublier'){vider();busy=false;return change()}
   if(op==='reprendre')return envoi('lire');
   if(op==='creer')return envoi('creer',{pseudo:el('t-pseudo'),nom:el('t-nom'),spot:spot()});
   if(op==='entrer')return envoi('entrer',{pseudo:el('t-pseudo'),code:el('t-code').toLowerCase()});
   if(!s)return;
   const me=s.joueurs[session.id];
   if(op==='copier')return navigator.clipboard?.writeText(session.code).then(()=>flash('Code copié.')).catch(()=>flash('Code · '+session.code));
   if(op==='module')return envoi('preparer',{module:i,pret:false});
   if(op==='pret')return envoi('preparer',{module:me.module,pret:!me.pret});
   if(op==='pad'||op==='passer'){if(op==='pad')Remix.jouer(['kick','acid','echo','break'][i]||'kick');return envoi(op==='pad'?'jouer':op,{round:s.round,concert:s.concert,pad:i||0})}
   return envoi(op)
 }
 if(session)setTimeout(()=>envoi('lire'),50);
 return {clic,html,suivre,regler:el=>envoi('spot',{spot:+el.value})}
}
