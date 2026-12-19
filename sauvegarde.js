'use strict';
// On garde les clés et le format du jeu initial. Le journal est indépendant
// pour qu'une lecture impossible ne provoque jamais une remise à zéro.
const Sauvegarde=(()=>{
 const date=ms=>ms?new Date(ms).toLocaleString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'ancienne version';
 const indisponible='Stockage indisponible. Exporte ta partie avant de fermer cet onglet.';
 const conflit='La sauvegarde a changé dans un autre onglet. Exporte ta partie puis recharge la page.';
 const invalide='La sauvegarde est illisible. Elle reste intacte. Restaure un fichier ou une copie de secours.';
 function ouvrir(cle,initialiser,verifier,stock=()=>localStorage){
   const journal=cle+'.copies';
   let brut=null,archive=null,actuelle=null,manuelle=null,avantReset=null,historique=[];
   let lue=false,erreur='',secours=false,original=null;
   function lire(texte){
     try{return verifier(JSON.parse(texte))}catch{return null}
   }
   function valide(x){
     return x&&typeof x.json==='string'&&Number.isSafeInteger(x.date)&&x.date>=0&&lire(x.json)
   }
   try{
     brut=stock().getItem(cle);
     archive=stock().getItem(journal);
     lue=true;
     let j;
     try{j=JSON.parse(archive)}catch{}
     if(valide(j?.manuelle))manuelle=j.manuelle;
     if(valide(j?.avantReset))avantReset=j.avantReset;
     if(Array.isArray(j?.historique))historique=j.historique.slice(0,4).filter(valide);
     const bonne=lire(brut);
     if(bonne){
       actuelle={json:brut,date:j?.actuelle?.json===brut&&valide(j.actuelle)?j.actuelle.date:0};
       if(valide(j?.actuelle)&&j.actuelle.json!==brut)historique=[j.actuelle,...historique].slice(0,4)
     }else{
       actuelle=[j?.actuelle,manuelle,avantReset,...historique].filter(valide).sort((a,b)=>b.date-a.date)[0]||null;
       if(brut!==null)original=brut;
       if(actuelle)secours=true;
       else if(brut!==null||archive!==null)erreur=invalide
     }
   }catch{erreur=indisponible}
   const debut=actuelle?lire(actuelle.json):initialiser();
   function aJour(){
     if(!lue)return false;
     try{
       if(stock().getItem(cle)!==brut||stock().getItem(journal)!==archive){erreur=conflit;return false}
       return true
     }catch{erreur=indisponible;return false}
   }
   function ecrire(partie,mode='auto',avant){
     const remplace=mode==='restaurer',manuel=mode==='manuel';
     if(!aJour()||erreur===invalide&&!remplace)return false;
     const json=JSON.stringify(partie);
     if(!lire(json)){erreur='État du jeu invalide. La dernière sauvegarde valide est conservée.';return false}
     if(mode==='auto'&&brut===json&&!erreur&&archive)return true;
     const nouvelle={json,date:Date.now()};
     // Cette copie locale est indépendante de la sauvegarde manuelle et
     // des quatre copies tournantes. Seule la nouvelle partie sera envoyée.
     let reserve=avantReset;
     if(mode==='reinitialiser'){
       const ancien=JSON.stringify(avant);
       if(!ancien||!lire(ancien)){erreur='Impossible de conserver la partie actuelle.';return false}
       if(ancien!==json)reserve={json:ancien,date:nouvelle.date}
     }
     const sauvegarderAvant=actuelle&&actuelle.json!==json&&(
       remplace||manuel||mode==='etape'||!historique.length||nouvelle.date-historique[0].date>=120000);
     const liste=sauvegarderAvant?[actuelle,...historique.filter(x=>x.json!==actuelle.json)].slice(0,4):historique;
     const copie=manuel?nouvelle:manuelle;
     const suivant=JSON.stringify({actuelle:nouvelle,manuelle:copie,avantReset:reserve,historique:liste});
     try{
       const local=stock();
       if(original!==null){
         // Si l'espace manque, maintenir l'original à sa place.
         const k=cle+'.illisible';
         if(local.getItem(k)!==original)local.setItem(local.getItem(k)===null?k:k+'.'+Date.now(),original);
         original=null
       }
       if(archive!==null&&!actuelle&&remplace)local.setItem(journal+'.illisible.'+Date.now(),archive);
       if(archive!==suivant)local.setItem(journal,suivant);
       archive=suivant;
       if(brut!==json)local.setItem(cle,json);
       brut=json;
       if(!aJour())return false;
       actuelle=nouvelle;manuelle=copie;avantReset=reserve;historique=liste;erreur='';
       if(remplace||manuel)secours=false;
       return true
     }catch{erreur=indisponible;return false}
   }
   function copies(){
     const liste=[],vues=new Set();
     for(const x of [avantReset,manuelle,...historique]){
       if(!x||vues.has(x.json)||x!==manuelle&&x.json===actuelle?.json)continue;
       liste.push({date:x.date,partie:lire(x.json),manuel:x===manuelle,avantReset:x===avantReset});
       vues.add(x.json)
     }
     return liste
   }
   // La récupération partielle reste une proposition. Elle n'écrit jamais
   // tant que le joueur n'a pas choisi de restaurer la partie.
   function recuperable(){
     if(actuelle||original===null)return null;
     try{
       const p=JSON.parse(original);
       if(p?.version!==1||!p.actif&&!p.preparation)return null;
       delete p.preparation;
       try{return verifier(p)}catch{
         if(!p.actif)return null;
         return verifier({...p,actif:null})
       }
     }catch{return null}
   }
   function statut(){
     if(erreur)return erreur;
     if(secours)return 'Copie de secours récupérée · '+date(actuelle.date);
     if(!actuelle)return 'Nouvelle partie · sauvegarde automatique';
     return actuelle.date?'Sauvegardé le '+date(actuelle.date):'Sauvegarde précédente chargée'
   }
   return {debut,ecrire,copies,statut,aJour,recuperable,get erreur(){return erreur},get existe(){return !!actuelle},get date(){return actuelle?.date||0}}
 }
 return {ouvrir,date}
})();
if(typeof module!=='undefined')module.exports=Sauvegarde;
