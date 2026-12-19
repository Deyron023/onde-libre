'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const C=require('../carriere.js'),J=require('../jeu.js'),S=require('../sauvegarde.js');
const root=path.join(__dirname,'..'),code=f=>fs.readFileSync(path.join(root,f),'utf8');
const P=vm.runInNewContext(code('profils.js')+'\nProfilsFM',{Sauvegarde:S,setTimeout,clearTimeout,queueMicrotask});
const valider=vm.runInNewContext(code('app.js').split('function validate(o){')[1].split('function contenuCompte')[0].replace(/^/,'function validate(o){')+'\nvalidate',{Jeu:J,vehicules:J.vehicules,lieux:J.lieux});
const key='onde-libre.tournee.v1';
function appareil(){
 const m=new Map();
 return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}
}
function service(){
 const db=new Map(),session={id:'a',reseau:true,reponses:0,changements:0,perte:false};
 const appel=async q=>{
   if(!session.reseau)throw Error('réseau');
   if(!session.id)return {profil:null};
   const profil=session.id.repeat(32);
   if(!db.has(profil))db.set(profil,{profil,carriere:null,rapide:null});
   const d=db.get(profil);
   if(!q)return structuredClone(d);
   if(q.profil!==profil)throw {status:409,data:{actualiser:true}};
   if((d[q.mode]?.revision||0)!==q.base)throw {status:409,data:{courante:structuredClone(d[q.mode])}};
   session.reponses++;
   d[q.mode]={revision:q.base+1,date:Date.now(),partie:structuredClone(q.partie)};
   if(session.perte){session.perte=false;throw Error('accusé perdu')}
   return structuredClone(d[q.mode])
 };
 const ouvrir=async(stock=appareil(),options={})=>{
   const lien=await P.demarrer({appel,stock:()=>stock,delai:0,changer:()=>session.changements++,...options});
   const carriere=lien.ouvrir('carriere',key,C.init,C.restaurer);
   const rapide=lien.ouvrir('rapide','rapide',J.init,valider);
   return {lien,carriere,rapide,stock,attendre:async()=>{await lien.attendre();await lien.attendre()}}
 };
 return {db,session,appel,ouvrir}
}
test('PC vers tablette · le même profil retrouve le chrono, la série, le matériel et la partie rapide',async()=>{
 const {ouvrir,session}=service(),pc=await ouvrir();assert.equal(session.reponses,0);
 const c=C.init();c.branche=true;c.garage.push(1);c.truck=1;
 c.fer=170;c.scores.fill(95,0,4);assert.ok(C.fabriquer(c,'platine',1));assert.ok(C.fabriquer(c,'mixeur',1));assert.ok(C.fabriquer(c,'regie',1));assert.ok(C.fabriquer(c,'groupe',1));
 C.depart(c,0);C.route(c,0);
 C.avancerEcoute(c,4250);C.repondre(c.actif,true,true,'rythme');
 pc.carriere.ecrire(c);pc.rapide.ecrire({...J.init(),xp:123,source:'local-42'});await pc.attendre();
 const tablette=await ouvrir();assert.equal(tablette.carriere.debut.actif.ecouteMs,4250);
 assert.equal(tablette.carriere.debut.actif.rythme.verts,1);assert.equal(tablette.carriere.debut.truck,1);
 assert.deepEqual(structuredClone(tablette.carriere.debut.parc),c.parc);assert.equal(tablette.carriere.debut.fer,20);
 assert.equal(tablette.rapide.debut.xp,123);assert.equal(tablette.rapide.debut.source,'');
 assert.equal(session.reponses,2);assert.match(tablette.lien.afficher('carriere').message,/synchronisé/);
 tablette.carriere.ecrire({...c,xp:305});await tablette.attendre();
 const retour=await ouvrir(pc.stock);assert.equal(retour.carriere.debut.xp,305);
 assert.equal(retour.carriere.copies()[0].partie.xp,0)
});
test('Coupure réseau puis fermeture et relance · réessai sans perdre la progression',async()=>{
 const {ouvrir,session}=service(),pc=await ouvrir();
 pc.carriere.ecrire({...C.init(),xp:10});await pc.attendre();
 session.reseau=false;pc.carriere.ecrire({...C.init(),xp:298});await pc.attendre();
 assert.match(pc.lien.afficher('carriere').message,/attente/);
 session.reseau=true;const apres=await ouvrir(pc.stock);await apres.attendre();
 assert.equal((await ouvrir()).carriere.debut.xp,298);
 session.perte=true;apres.carriere.ecrire({...C.init(),xp:800});await apres.attendre();
 await apres.lien.verifier(true);await apres.attendre();
 assert.equal(session.reponses,3);assert.equal((await ouvrir()).carriere.debut.xp,800);
 assert.match(apres.lien.afficher('carriere').message,/synchronisé/)
});
for(const choix of ['local','distant'])test('Conflit entre appareils · conserver le choix '+choix,async()=>{
 const {ouvrir,session}=service(),a=await ouvrir();
 a.carriere.ecrire({...C.init(),xp:5});await a.attendre();
 const b=await ouvrir();
 a.carriere.ecrire({...C.init(),xp:400});await a.attendre();
 b.carriere.ecrire({...C.init(),xp:500});await b.attendre();
 assert.match(b.lien.afficher('carriere').detail,/500 XP.*400 XP/);
 assert.equal(session.reponses,2);assert.equal((await ouvrir()).carriere.debut.xp,400);
 const nouveau=await ouvrir(b.stock);assert.equal(nouveau.lien.afficher('carriere').boutons.length,2);
 nouveau.lien.choix('carriere',choix);await nouveau.attendre();
 assert.equal((await ouvrir()).carriere.debut.xp,choix==='local'?500:400);
 assert.equal((await ouvrir(b.stock)).carriere.debut.xp,choix==='local'?500:400)
});
test('Même navigateur · changement de compte, déconnexion et préservation de la partie invitée',async()=>{
 const {ouvrir,session}=service(),stock=appareil();
 stock.setItem(key,JSON.stringify({...C.init(),xp:140}));
 const a=await ouvrir(stock);assert.equal(a.carriere.debut.xp,0);
 assert.equal(session.reponses,0);assert.match(a.lien.afficher('carriere').detail,/140 XP/);
 a.lien.choix('carriere','importer');await a.attendre();
 const suite=await ouvrir(stock);await suite.attendre();assert.equal(suite.carriere.debut.xp,140);
 session.id='b';suite.carriere.ecrire({...C.init(),xp:241});await suite.attendre();
 assert.equal(session.reponses,1);assert.equal(session.changements,2);
 const b=await ouvrir(stock);assert.equal(b.carriere.debut.xp,0);assert.equal(b.lien.afficher('carriere').detail,undefined);
 b.carriere.ecrire({...C.init(),xp:19});await b.attendre();
 assert.equal((await ouvrir()).carriere.debut.xp,19);
 session.id=null;await b.lien.verifier(true);assert.equal(session.changements,3);
 assert.equal((await ouvrir(stock)).carriere.debut.xp,140);
 session.id='a';assert.equal((await ouvrir()).carriere.debut.xp,140);
 const reprise=await ouvrir(stock);await reprise.attendre();
 assert.equal((await ouvrir()).carriere.debut.xp,241)
});
test('Réponse tardive · la dernière action part après la première',async()=>{
 const {ouvrir,appel,session}=service();let suite;
 const a=await ouvrir(appareil(),{appel:q=>q&&q.base===0?new Promise(r=>{suite=()=>r(appel(q))}):appel(q)});
 a.carriere.ecrire({...C.init(),xp:10});a.carriere.ecrire({...C.init(),xp:100});a.carriere.ecrire({...C.init(),xp:470});
 suite();await a.attendre();assert.equal(session.reponses,2);assert.equal((await ouvrir()).carriere.debut.xp,470)
});
test('Une version distante invalide ne peut pas être remplacée par une nouvelle partie',async()=>{
 const {ouvrir,appel,session}=service();const etat=await appel();
 const a=await ouvrir(appareil(),{appel:async q=>q?appel(q):{...etat,carriere:{revision:1,date:1,partie:{}}}});
 a.carriere.ecrire(C.init());await a.attendre();assert.equal(session.reponses,0);
 assert.match(a.lien.afficher('carriere').message,/illisible/)
});
for(const horsLigne of [false,true])test('Régie · changement de format et autre appareil, modifications locales '+horsLigne,async()=>{
 const {ouvrir,session}=service(),pc=await ouvrir();
 const ancienne={...C.init(),amp:1,amplis:[0,1],xp:50};
 pc.carriere.ecrire(ancienne);await pc.attendre();
 const cle=pc.carriere.cle+'.commun',base=JSON.parse(pc.stock.getItem(cle));
 const avant=JSON.parse(base.json);delete avant.parc.regie;delete avant.parc.regies;
 for(const k of ['platine','platines','mixeur','mixeurs'])delete avant.parc[k];
 base.json=JSON.stringify(avant);pc.stock.setItem(cle,JSON.stringify(base));
 const tablette=await ouvrir();
 tablette.carriere.ecrire({...ancienne,xp:101});await tablette.attendre();
 const memo=S.ouvrir(pc.carriere.cle,C.init,C.restaurer,()=>pc.stock);
 assert.ok(memo.ecrire({...avant,xp:horsLigne?60:50}))
 const relu=await ouvrir(pc.stock);await relu.attendre();
 assert.equal(relu.lien.afficher('carriere').boutons.length,horsLigne?2:0);
 assert.equal(relu.carriere.debut.xp,horsLigne?60:101);
 if(!horsLigne)assert.equal(relu.carriere.copies()[0].partie.xp,50);
 assert.equal(session.reponses,2)
});
test('Admin · réinitialiser un mode ne remplace ni le second mode ni la progression d’un autre compte',async()=>{
 const {session,ouvrir}=service(),pc=await ouvrir();
 const ancienne={...C.init(),xp:780,fer:340};ancienne.scores[0]=96;
 ancienne.stock.push(6);ancienne.cab=6;ancienne.parc.tops.push(5);ancienne.parc.top=5;
 const rapide={...J.init(),xp:888};
 pc.carriere.ecrire(ancienne);pc.rapide.ecrire(rapide);await pc.attendre();
 session.id='b';const autre=await ouvrir(pc.stock);
 autre.carriere.ecrire({...C.init(),xp:123});await autre.attendre();
 session.id='a';
 assert.ok(pc.carriere.ecrire(C.init(),'reinitialiser',ancienne));await pc.attendre();
 const distant=await ouvrir();
 assert.deepEqual(structuredClone(distant.carriere.debut),C.init());assert.equal(distant.rapide.debut.xp,888);
 assert.equal(distant.carriere.copies().length,0);
 const ici=await ouvrir(pc.stock),copie=ici.carriere.copies().find(x=>x.avantReset);
 assert.deepEqual(copie.partie,ancienne);
 assert.ok(ici.carriere.ecrire(copie.partie,'restaurer'));await ici.attendre();
 assert.ok(ici.rapide.ecrire(J.init(),'reinitialiser',rapide));await ici.attendre();
 const retour=await ouvrir();
 assert.equal(retour.rapide.debut.xp,0);assert.equal(retour.carriere.debut.xp,780);
 assert.equal(retour.carriere.debut.cab,6);assert.equal(retour.carriere.debut.parc.top,5);
 assert.equal(ici.rapide.copies().find(x=>x.avantReset).partie.xp,888);
 session.id='b';assert.equal((await ouvrir()).carriere.debut.xp,123)
});

test('Admin · sans copie locale ou en conflit, aucune remise à zéro ne part au serveur',async()=>{
 const {ouvrir,session}=service(),pc=await ouvrir(),ancienne={...C.init(),xp:300};
 pc.carriere.ecrire(ancienne);await pc.attendre();
 const sansStockage=await ouvrir({getItem(){throw Error()},setItem(){throw Error()}});
 assert.equal(sansStockage.carriere.ecrire(C.init(),'reinitialiser',ancienne),false);
 await sansStockage.attendre();assert.equal(session.reponses,1);
 const distant=await ouvrir();distant.carriere.ecrire({...ancienne,xp:900});await distant.attendre();
 await pc.lien.verifier(true);assert.ok(pc.lien.afficher('carriere').alerte);
 assert.equal(pc.carriere.ecrire(C.init(),'reinitialiser',ancienne),false);
 await pc.attendre();assert.equal(session.reponses,2);assert.equal((await ouvrir()).carriere.debut.xp,900)
});

