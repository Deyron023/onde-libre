'use strict';
// Une sauvegarde de compte et une file d'envoi par mode. Une copie non
// synchronisée est comparée à sa dernière version commune au prochain démarrage.
const ProfilsFM=(()=>{
 const noms={carriere:'Carrière',rapide:'Jeu rapide'};
 const copie=x=>JSON.parse(JSON.stringify(x));
 const message=e=>Object.assign(new Error('Synchronisation indisponible'),e);
 async function api(q){
   const r=await fetch('progression.php',{
     method:q?'POST':'GET',credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',
     headers:{'X-Onde-Libre':'progression-v1',...(q?{'Content-Type':'application/json'}:{})},
     body:q?JSON.stringify(q):undefined,keepalive:!!q,signal:AbortSignal.timeout(8500)
   });
   const data=await r.json();
   if(!r.ok)throw message({status:r.status,data});
   return data
 }
 function etat(x){
   if(x?.profil===null)return x;
   if(!/^[a-f0-9]{32}$/.test(x?.profil)||!Object.hasOwn(x,'carriere')||!Object.hasOwn(x,'rapide'))throw message({});
   return x
 }
 function resume(mode,p){
   if(!p)return 'Aucune partie';
   if(mode==='rapide')return p.etape+' / 9 missions · '+p.xp+' XP';
   const a=p.actif;
   return p.scores.filter(Boolean).length+' / 240 concerts · '+p.xp+' XP · '+Math.floor(p.temps/60)+' min'+
     (a?' · soirée '+(a.id+1)+(a.phase==='tri'?' · tri '+a.nettoye+'/6':' en cours'):'')+(p.coop?' · '+p.coop+' en coop':'')
 }
 async function demarrer({actif=true,appel=api,stock=()=>localStorage,changer=()=>location.reload(),
                           notifier=()=>{},horloge=()=>Date.now(),delai=5000}={}){
   let depart=null,connecte=false,termine=false,verif=null,derniereLecture=horloge(),numero=0;
   const parties=new Map();
   if(actif)try{depart=etat(await appel());connecte=true}catch{}
   const profil=depart?.profil;
   function basculer(){
     if(termine)return;
     termine=true;
     for(const p of parties.values())p.stop();
     changer()
   }
   function ouvrir(mode,nom,init,verifier){
     const invite=Sauvegarde.ouvrir(nom,init,verifier,stock);
     if(!profil)return invite;
     const cle=nom+'.fm.'+profil,repere=cle+'.commun',liaison=nom+'.rattachee';
     const local=Sauvegarde.ouvrir(cle,init,verifier,stock);
     // Filtrer avant d'envoyer. Une sélection audio locale n'a aucun sens
     // sur un autre appareil. Les références du studio et du salon sont portables.
     function normaliser(p){
       const x=verifier(copie(p));
       if(mode==='rapide'){
         for(const k of ['source','debut'])if(!/^(?:album|playlist|studio)-[a-z0-9_-]{1,80}$/i.test(x[k]))x[k]='';
       }else if(x.actif){
         for(const k of Object.keys(x.actif))if(!'id mode date seed attrait rythme ecouteMs appels meteo phase passages essais points choix bonus nettoye total'.split(' ').includes(k))delete x.actif[k];
         const {bons,verts,avanceMs}=x.actif.rythme;x.actif.rythme={bons,verts,avanceMs}
       }
       return JSON.stringify(x)
     }
     function lire(x){
       if(x===null)return {revision:0,date:0,json:null};
       if(!Number.isSafeInteger(x?.revision)||x.revision<1||!Number.isSafeInteger(x.date)||x.date<1)throw message({});
       return {revision:x.revision,date:x.date,json:normaliser(x.partie)}
     }
     let base=null,conflit=null,erreur='',envoi=null,minuteur=null,prochain=0,urgent=false;
     let debut=local.debut,texte=local.existe?normaliser(debut):null,ancienne=null;
     const ouvertSansStockage=!!local.erreur&&!local.existe&&local.erreur.startsWith('Stockage indisponible');
     try{
       const sauve=JSON.parse(stock().getItem(repere));
       if(sauve&&Number.isSafeInteger(sauve.revision)&&typeof sauve.json==='string'){
         // La copie locale et le serveur passent par restaurer(). Migrer aussi
         // leur dernière version commune avant de détecter les changements.
         if(mode==='carriere')sauve.json=normaliser(JSON.parse(sauve.json));
         base=sauve
       }
     }catch{}
     function commun(x){
       base=x;erreur='';conflit=null;
       try{if(local.aJour())stock().setItem(repere,JSON.stringify(x))}catch{}
     }
     function charger(x){
       const p=JSON.parse(x.json);
       if(!local.ecrire(p,'restaurer')&&!ouvertSansStockage){erreur=local.erreur;return false}
       debut=p;texte=x.json;ancienne=null;commun(x);return true
     }
     const sale=()=>texte!==null&&texte!==base?.json;
     function comparer(x,initial=false){
       if(x.json===texte){commun(x);return}
       if(x.json!==null&&(texte===null||!sale())){
         if(initial)charger(x);
         else if(!base||x.revision!==base.revision)conflit=x;
         return
       }
       if(x.revision===(base?.revision||0)){base=x;return}
       conflit=x
     }
     try{
       const premiere=lire(depart[mode]);
       comparer(premiere,true);
       if(!texte&&!premiere.json&&invite.existe&&normaliser(invite.debut)!==normaliser(init())){
         let deja=false;
         try{deja=stock().getItem(liaison)===String(invite.date)}catch{}
         if(!deja)ancienne=invite.debut
       }
     }catch{erreur='La sauvegarde FM Tribe est illisible. Aucun remplacement automatique.'}
     function stop(){clearTimeout(minuteur);minuteur=null}
     function planifier(force=false){
       if(termine||conflit||erreur||!sale()||!connecte)return;
       if(envoi){urgent=urgent||force;return}
       if(minuteur!==null&&!force)return;
       stop();
       const ms=force?0:Math.max(0,prochain-horloge());
       if(ms)minuteur=setTimeout(()=>{minuteur=null;envoyer()},ms);
       else envoyer()
     }
     function envoyer(){
       if(termine||!connecte||conflit||erreur||envoi||!sale())return;
       if(!ouvertSansStockage&&!local.aJour()){erreur=local.erreur;notifier();return}
       const json=texte,q={mode,profil,base:base?.revision||0,partie:JSON.parse(json)};
       numero++;prochain=horloge()+delai;
       envoi=(async()=>{
         try{
           const reponse=await appel(q);
           if(termine)return;
           const x=lire(reponse);
           if(x.revision!==q.base+1||x.json!==json)throw message({});
           commun(x);connecte=true
         }catch(e){
           if(e.status===401||e.data?.actualiser){basculer();return}
           if(e.status===409){
             try{
               const x=lire(e.data.courante);
               if(x.json===json||x.json===texte)commun(x);
               else conflit=x
             }catch{erreur='Conflit de sauvegardes. Recharge la page.'}
           }else if(e.status===422||e.status===413)erreur='Format refusé par FM Tribe. Exporte la partie avant de quitter.';
           else connecte=false
         }finally{
           envoi=null;numero++;const force=urgent;urgent=false;
           planifier(force);notifier()
         }
       })()
     }
     function ecrire(p,raison='auto',avant){
       const reset=raison==='reinitialiser';
       if(reset&&(termine||conflit||erreur||!connecte||ancienne))return false;
       const ok=local.ecrire(p,raison,avant);
       if(raison==='manuel'&&!connecte)queueMicrotask(()=>verifier(true));
       if(!ok&&(reset||!ouvertSansStockage))return false;
       try{
         texte=normaliser(p);ancienne=null;
         planifier(raison!=='auto');notifier()
       }catch{erreur='Cette partie ne peut pas être synchronisée.';notifier()}
       return ok
     }
     function choix(action){
       if(termine||envoi||erreur)return;
       if(action==='importer'&&ancienne){
         if(!invite.aJour()){erreur=invite.erreur;notifier();return}
         if(!local.ecrire(ancienne,'restaurer')){erreur=local.erreur;notifier();return}
         try{stock().setItem(liaison,String(invite.date))}catch{}
         // La prochaine ouverture reprend la copie locale en attente et la compare
         // à nouveau au compte courant, même si la session a changé entre-temps.
         return basculer()
       }
       if(!conflit)return;
       if(action==='distant'&&conflit.json){
         if(charger(conflit))basculer()
       }else if(action==='local'&&texte){
         commun(conflit);planifier(true);notifier()
       }
     }
     function statut(){
       if(erreur)return erreur;
       if(conflit)return 'Deux versions disponibles · choisis celle à garder';
       if(!connecte)return sale()?'FM Tribe indisponible · envoi en attente':'FM Tribe indisponible · copie locale';
       if(envoi||sale())return 'Synchronisation avec FM Tribe…';
       return base?.date?'FM Tribe · synchronisé le '+Sauvegarde.date(base.date):'FM Tribe · sauvegarde automatique activée'
     }
     function afficher(){
       const donnees={message:statut(),alerte:!!(erreur||conflit||!connecte),boutons:[]};
       if(conflit){
         donnees.detail='Ici · '+resume(mode,texte?JSON.parse(texte):null)+' / FM Tribe · '+resume(mode,conflit.json?JSON.parse(conflit.json):null)+' · '+Sauvegarde.date(conflit.date);
         if(conflit.json)donnees.boutons.push(['distant','Reprendre FM Tribe']);
         if(texte)donnees.boutons.push(['local','Garder cet appareil'])
       }else if(ancienne){
         donnees.detail='Ancienne partie de ce navigateur · '+resume(mode,ancienne)+'. Rattache-la avant de commencer une nouvelle partie.';
         donnees.boutons.push(['importer','Reprendre ma partie locale'])
       }
       return donnees
     }
     const dossier={stop,choix,afficher,planifier,get envoi(){return envoi},
       actualiser(objet){
         if(envoi||termine||erreur)return;
         try{comparer(lire(objet));planifier(true)}catch{erreur='Sauvegarde FM Tribe illisible.'}
       }};
     parties.set(mode,dossier);
     planifier();
     return {debut,ecrire,cle,copies:local.copies,statut:local.statut,aJour:local.aJour,recuperable:local.recuperable,
       get existe(){return local.existe},get erreur(){return local.erreur}}
   }
   async function verifier(force=false){
     if(!actif||termine||verif||!force&&connecte&&horloge()-derniereLecture<30000)return;
     derniereLecture=horloge();
     const ancien=numero;
     verif=(async()=>{
       try{
         const x=etat(await appel());
         if(termine)return;
         if(x.profil!==(profil||null))return basculer();
         connecte=true;
         if(ancien===numero)for(const [mode,d] of parties)d.actualiser(x[mode])
       }catch{connecte=false}
       finally{verif=null;notifier()}
     })();
     return verif
   }
   function afficher(mode){
     const x=parties.get(mode)?.afficher()||{message:!actif?'Sauvegarde locale':connecte?'Connecte-toi à FM Tribe pour retrouver ta progression sur tous tes appareils.':'FM Tribe indisponible · partie locale uniquement',boutons:[],alerte:actif&&!connecte};
     if(actif&&!connecte)x.boutons.push(['retry','Réessayer']);
     if(actif&&connecte&&!profil)x.boutons.push(['connexion','Connexion FM Tribe']);
     return x
   }
   return {ouvrir,verifier,afficher,profil,choix:(m,a)=>parties.get(m)?.choix(a),
     vider:()=>{for(const d of parties.values())d.planifier(true)},
     attendre:()=>Promise.all([...parties.values()].map(d=>d.envoi)),
     get actif(){return actif},get noms(){return noms}}
 }
 return {demarrer}
})();
if(typeof module!=='undefined')module.exports=ProfilsFM;
