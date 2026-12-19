'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {setTimeout:pause}=require('node:timers/promises');
const {fichiers,racine,local}=require('./serveurs-coop.cjs');
async function envoyer(p,op,params={},attendu=200,serveur=p?.index||0){
  const rep=await local(serveur,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({code:p?.code,id:p?.id,cle:p?.cle,...params,op})});
  const data=await rep.json();
  if(attendu!==null)assert.equal(rep.status,attendu,op+' · '+(data.erreur||rep.status));
  if(data.salle){
    assert.ok(!JSON.stringify(data.salle).includes('preuve'));
    for(const [id,m] of Object.entries(data.salle.joueurs)){
      assert.equal('cible' in m,id===data.id);
      if(id!==data.id)assert.equal('concertTermine' in m,false);
      else if(data.salle.phase==='fin')assert.equal(m.concertTermine,data.salle.concert);
      for(const k of ['jeu','vu','cle'])assert.equal(k in m,false)
    }
  }
  return {...data,statut:rep.status}
}
const session=({id,code,cle},index)=>({id,code,cle,index});
async function creer(n,spot=0,nom='Équipe locale'){
  const chef=session(await envoyer(null,'creer',{pseudo:'Sacha',spot,nom}),0);
  const suite=await Promise.all(['Lou','Jo','Noé'].slice(0,n-1).map(async(pseudo,i)=>
    session(await envoyer({code:chef.code},'entrer',{pseudo},200,i+1),i+1)));
  return [chef,...suite]
}
async function vues(equipe){
  const etats=await Promise.all(equipe.map(async p=>(await envoyer(p,'lire')).salle));
  const publicSeulement=({maj,joueurs,...commun})=>({...commun,joueurs:Object.entries(joueurs).map(([id,{cible,concertTermine,...p}])=>[id,p])});
  for(const s of etats.slice(1))assert.deepEqual(publicSeulement(s),publicSeulement(etats[0]));
  return etats
}
async function depart(equipe,modules=equipe.map((_,i)=>i)){
  await Promise.all(equipe.map((p,i)=>envoyer(p,'preparer',{module:modules[i],pret:true})));
  return (await envoyer(equipe[0],'lancer')).salle
}
const pad=(p,s,bon=true)=>({round:s.round,concert:s.concert,pad:(s.joueurs[p.id].cible+(bon?0:1))%4});
async function fermer(equipe){
  for(const p of equipe)await envoyer(p,'quitter');
  await envoyer(equipe[0],'lire',{},404)
}
// Le seul changement artificiel est l'âge des événements, dans une salle de test au repos.
function vieillir(equipe,champ,secondes){
  const f=fichiers().find(x=>JSON.parse(fs.readFileSync(x,'utf8')).joueurs[equipe[0].id]);
  assert.ok(f,'Salon de test isolé');
  const s=JSON.parse(fs.readFileSync(f,'utf8'));
  if(champ==='vu')s.joueurs[equipe[0].id].vu-=secondes;
  else if(['depuis','maj'].includes(champ))s[champ]-=secondes;
  else assert.fail('Horodatage inconnu');
  fs.writeFileSync(f,JSON.stringify(s))
}
for(const n of [2,3,4])test(n+' joueurs en parallèle · préparation, 12 manches et deuxième concert',async()=>{
  const equipe=await creer(n,47),[a,b]=equipe;
  await envoyer(b,'lancer',{},403);await envoyer(a,'lancer',{},409);
  await envoyer(b,'preparer',{module:2,pret:true});
  await envoyer(a,'spot',{spot:25});
  assert.ok(Object.values((await vues(equipe))[0].joueurs).every(p=>!p.pret));
  const debut=await depart(equipe);
  assert.equal(new Set(Object.values(debut.joueurs).map(p=>p.role)).size,n);
  assert.equal(debut.spot,25);
  await envoyer({code:a.code},'entrer',{pseudo:'Retard'},409);
  for(let round=1;round<=12;round++){
    const jeux=await vues(equipe);
    assert.equal(jeux[0].round,round);
    await Promise.all(equipe.map((p,i)=>envoyer(p,'jouer',pad(p,jeux[i]))))
  }
  const [s]=await vues(equipe);
  assert.equal(s.phase,'fin');assert.equal(s.public,n*20+480);
  assert.ok(Object.values(s.joueurs).every(p=>p.points===12));
  await envoyer(b,'reouvrir',{},403);await envoyer(a,'reouvrir');
  const deux=await depart(equipe,equipe.map(()=>0));assert.equal(deux.public,20);
  assert.equal(deux.concert,2);assert.equal(deux.round,1);
  assert.ok(Object.values(deux.joueurs).every(p=>!p.points&&!p.joue));
  await envoyer(a,'jouer',pad(a,debut),409);
  for(let i=1;i<=12;i++){
    const jeux=await vues(equipe);
    await Promise.all(equipe.map((p,k)=>envoyer(p,'jouer',pad(p,jeux[k],(i+k)%n===0))))
  }
  const [fin]=await vues(equipe);
  assert.equal(fin.phase,'fin');assert.equal(fin.public,20+12*Math.round(30/n));
  for(const p of Object.values(fin.joueurs))assert.equal(p.points,12/n);
  await fermer(equipe)
});
test('Deux demandes simultanées pour la dernière place, un seul siège attribué',async()=>{
  const equipe=await creer(3);
  const rec=await Promise.all([0,1].map(i=>envoyer({code:equipe[0].code},'entrer',{pseudo:'Invité '+i},null,i)));
  assert.deepEqual(rec.map(r=>r.statut).sort(),[200,409]);
  equipe.push(session(rec.find(r=>r.statut===200),3));
  assert.equal(Object.keys((await vues(equipe))[0].joueurs).length,4);
  await fermer(equipe)
});
test('Double clic sur deux serveurs, réponse tardive, délai de 25 secondes et score partiel',async()=>{
  const equipe=await creer(3),[a,b,c]=equipe;
  const s=await depart(equipe);
  const reponses=await Promise.all([0,1].map(i=>envoyer(a,'jouer',pad(a,s),null,i)));
  assert.deepEqual(reponses.map(x=>x.statut).sort(),[200,409]);
  await envoyer(b,'jouer',pad(b,(await envoyer(b,'lire')).salle));
  const fermerManche={round:1,concert:1};
  await envoyer(b,'passer',fermerManche,403);
  await envoyer(a,'passer',fermerManche,409);
  vieillir(equipe,'depuis',26);
  const suite=(await envoyer(a,'passer',fermerManche)).salle;
  assert.equal(suite.dernier,'2 / 3');assert.equal(suite.public,80);assert.equal(suite.round,2);
  assert.equal(suite.joueurs[c.id].points,0);
  await envoyer(c,'jouer',{...fermerManche,pad:0},409);
  await fermer(equipe)
});
test('Départ en plein live, relais de la régie, interruption en solo et retour à deux',async()=>{
  const equipe=await creer(3),[a,b,c]=equipe;await depart(equipe);
  const v=await vues(equipe);
  for(const [i,p] of [b,c].entries())await envoyer(p,'jouer',pad(p,v[i+1]));
  await envoyer(a,'quitter');
  const s=(await vues([b,c]))[0];
  assert.ok([b.id,c.id].includes(s.host));assert.equal(s.phase,'live');assert.equal(s.round,2);
  const h=s.host===b.id?b:c,autre=h===b?c:b;
  await envoyer(h,'quitter');const solo=(await envoyer(autre,'lire')).salle;
  assert.equal(solo.phase,'studio');assert.equal(solo.host,autre.id);
  await envoyer(autre,'lancer',{},409);
  const nouveau=session(await envoyer({code:a.code},'entrer',{pseudo:'Relève'}),1);
  assert.equal((await depart([autre,nouveau])).concert,2);await fermer([autre,nouveau])
});
test('Absence de 3 minutes, remplacement dans un groupe plein et expiration du salon',async()=>{
  const equipe=await creer(4);vieillir(equipe,'vu',181);
  const recrue=session(await envoyer({code:equipe[0].code},'entrer',{pseudo:'Mina'}),0);
  await envoyer(equipe[0],'lire',{},403);
  const groupe=[...equipe.slice(1),recrue];
  const [s]=await vues(groupe);assert.equal(Object.keys(s.joueurs).length,4);
  assert.ok(groupe.some(p=>p.id===s.host));
  vieillir(groupe,'maj',7201);await envoyer(recrue,'lire',{},404)
});
test('Deux concerts simultanés restent séparés sur les quatre processus',async()=>{
  const [a,b]=await Promise.all([creer(4,0,'Équipe A'),creer(4,47,'Équipe B')]);
  assert.notEqual(a[0].code,b[0].code);
  await Promise.all([depart(a),depart(b)]);
  for(let j=1;j<=12;j++){
    await Promise.all([a,b].map(async groupe=>{
      const v=await vues(groupe);
      await Promise.all(groupe.map((p,i)=>envoyer(p,'jouer',pad(p,v[i],groupe===a))))
    }))
  }
  const [x]=(await vues(a)),[y]=(await vues(b));
  assert.equal(x.nom,'Équipe A');assert.equal(x.public,560);assert.equal(y.nom,'Équipe B');assert.equal(y.public,80);
  await Promise.all([fermer(a),fermer(b)])
});

// Une instance du véritable client par joueur. Le DOM, l'audio, le délai de
// rafraîchissement et le stockage de session sont propres à chaque instance.
const programme=new vm.Script(fs.readFileSync(path.join(racine,'coop.js'),'utf8')+'\ncreerGroupe');
const consignes=[
  ['Marque le premier temps','Lance la ligne TB','Fais résonner la fin','Coupe le rythme'],
  ['Coucher de soleil','Nuit marine','Forêt','Aurore rose'],
  ['Remplis les gourdes','Ouvre le coin calme','Oriente les arrivants','Rejoins le floor'],
  ['Relie les amplis','Range le matériel','Alimente la régie','Couvre la table']
];
function poste(index){
  const mem=new Map(),sessionStorage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
  const champs={'t-pseudo':{value:'DJ '+index},'t-nom':{value:'Club des tests'},'t-code':{value:''},'equipe-serveur':{}};
  const joueur={points:0,sons:0,pads:0,html:'',index};
  let client,minuteur,panne=false;
  const btn=(k,v,c,off)=>'<button data-t="'+k+'" '+(off?'disabled':'')+'>'+v+'</button>';
  function dessiner(){joueur.html=client.html()}
  function ouvrir(){
    const fabrique=programme.runInNewContext({
      Carriere:require('../carriere.js'),Remix:{jouer(){joueur.pads++}},AbortSignal,
      document:{getElementById:k=>champs[k],querySelector:()=>null},sessionStorage,
      location:{protocol:'http:'},setTimeout:f=>{minuteur=f;return 1},clearTimeout:()=>{minuteur=null},
      fetch:async(url,init)=>{
        if(url!=='collectif.php')throw Error('Adresse inattendue');
        if(panne){panne=false;throw Error('Coupure simulée')}
        return local(index,init)
      }
    });
    client=fabrique({btn,main:(k,v,off)=>btn(k,v,'',off),tag:x=>x,esc:String,opts:()=>'',flash(){},
      ui:{ecouter(){joueur.sons++}},nom:()=>'Club des tests',spot:()=>0,change:dessiner,gagne:()=>joueur.points++});
    dessiner()
  }
  ouvrir();
  return Object.assign(joueur,{
    ouvrir,clic:(k,i)=>client.clic(k,i),coupure:()=>{panne=true},
    rejoindre:code=>{champs['t-code'].value=code.toUpperCase();return client.clic('entrer')},
    lire:async()=>{assert.equal(typeof minuteur,'function');await minuteur()},
    jouer:async n=>{
      assert.match(joueur.html,new RegExp('Manche '+n+' / 12'));
      const reponses=consignes.flatMap(r=>r.map((label,i)=>({label,i}))).filter(x=>joueur.html.includes('<p>'+x.label+'</p>'));
      assert.equal(reponses.length,1,'Une seule consigne affichée par joueur');
      await client.clic('pad',reponses[0].i)
    }
  })
}
async function monter(n){
  const equipe=Array.from({length:n},(_,i)=>poste(i)),[a,...suite]=equipe;
  await a.clic('creer');
  const code=a.html.match(/Code · ([a-f0-9]{12})/)?.[1];assert.ok(code);
  await Promise.all(suite.map(p=>p.rejoindre(code)));
  await Promise.all(equipe.map(p=>p.clic('pret')));
  await a.lire();assert.ok(a.html.includes(n+'/4 · Équipe'));
  await a.clic('lancer');await Promise.all(suite.map(p=>p.lire()));
  assert.ok(equipe.every(p=>p.sons===1));
  return equipe
}
test('Quatre clients JS lisent leurs consignes, reprennent après coupure et valident un seul bilan',async()=>{
  const equipe=await monter(4),[a,b,c]=equipe;
  for(let n=1;n<=12;n++){
    if(n===4){
      b.coupure();await b.lire();assert.match(b.html,/Coupure simulée/);
      await b.lire();assert.doesNotMatch(b.html,/Coupure simulée/)
    }
    if(n===7){
      c.ouvrir();assert.match(c.html,/Reprendre la session/);await c.lire()
    }
    await Promise.all(equipe.map(p=>p.jouer(n)));
    await Promise.all(equipe.map(p=>p.lire()))
  }
  for(const p of equipe){
    assert.match(p.html,/560 personnes/);assert.match(p.html,/12 sur 12/);
    assert.equal(p.pads,12);assert.equal(p.points,1)
  }
  a.ouvrir();await a.lire();assert.equal(a.points,1);
  for(const p of equipe)await p.clic('quitter')
});
test('Un invité conserve son concert si la régie rouvre la salle avant son prochain rafraîchissement',async()=>{
  const [a,b]=await monter(2);
  for(let n=1;n<=12;n++){
    await b.jouer(n);await a.jouer(n);
    if(n<12)await b.lire()
  }
  assert.equal(a.points,1);assert.equal(b.points,0);
  await a.clic('reouvrir');await b.lire();await b.lire();
  assert.ok(b.html.includes('La préparation'));
  assert.equal(b.points,1,'Concert oublié sur le poste invité');
  b.ouvrir();await b.lire();assert.equal(b.points,1);
  const c=poste(2);await c.rejoindre(a.html.match(/Code · ([a-f0-9]{12})/)[1]);
  await c.lire();assert.equal(c.points,0,'Un nouveau membre ne gagne pas le précédent concert');
  await c.clic('quitter');await b.clic('quitter');await a.clic('quitter')
});

// Dernier contrôle à travers les boutons de la tournée et son vrai carnet.
// Les deux sauvegardes restent dans deux Map distinctes et ne quittent pas ce test.
function ecran(index){
  const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
  const champs={'t-pseudo':{value:'Test '+index},'t-nom':{value:'Onde test'},'t-code':{value:''},'equipe-serveur':{}};
  const root={innerHTML:'',addEventListener(k,fn){this[k]=fn},querySelector:n=>n==='.t-content'?{scrollTop:0}:null};
  const document={querySelector:n=>n==='#tour'?root:null,getElementById:k=>champs[k],addEventListener(){},
    documentElement:{hasAttribute:()=>false},body:{classList:{add(){},remove(){},toggle(){}}}};
  let poll,action,erreur;
  const ui={admin:()=>false,esc:String,ico:()=>'',mix:{},ecouter(){},flash:m=>{erreur=m}};
  const ctx=vm.createContext({document,window:{addEventListener(){}},ui,Remix:{jouer(){}},Carriere:require('../carriere.js'),
    location:{protocol:'http:'},matchMedia:()=>({matches:false}),AbortSignal,
    localStorage:storage,sessionStorage:storage,setTimeout:f=>{poll=f;return 1},clearTimeout:()=>{poll=null},
    fetch:(url,init)=>{
      assert.equal(url,'collectif.php');assert.equal(init.credentials,'omit');
      action=local(index,init);return action
    }});
  for(const file of ['coop.js','sauvegarde.js','tournee.js'])vm.runInContext(fs.readFileSync(path.join(racine,file),'utf8'),ctx,{filename:file});
  vm.runInContext("creerTournee(ui).ouvrir('coop')",ctx);
  async function clic(t){
    const tag=root.innerHTML.match(new RegExp('<button data-t="'+t+'"[^>]*>'))?.[0];
    assert.ok(tag&&!tag.includes('disabled'),'Commande indisponible '+t);
    action=null;root.click({target:{closest:()=>({dataset:{t}})}});
    if(action){
      await action;
      const termine=()=>t==='g-quitter'?root.innerHTML.includes('data-t="g-creer"'):!!poll;
      for(let n=0;n<300&&!termine();n++)await pause(2);
      assert.ok(termine(),'Aucun rafraîchissement après '+t)
    }
    assert.ok(!erreur)
  }
  return {clic,champs,texte:()=>root.innerHTML,actualiser:()=>poll(),
    sauvegarde:()=>JSON.parse(storage.getItem('onde-libre.tournee.v1'))}
}
test('Deux écrans du jeu avec sauvegardes indépendantes · victoire inscrite dans les deux carnets',async()=>{
  const a=ecran(0),b=ecran(1);
  await a.clic('g-creer');
  b.champs['t-code'].value=a.texte().match(/Code · ([a-f0-9]{12})/)[1];
  await b.clic('g-entrer');
  await Promise.all([a.clic('g-pret'),b.clic('g-pret')]);await a.actualiser();
  await a.clic('g-lancer');await b.actualiser();
  for(let i=1;i<=12;i++){
    for(const [role,p] of [[1,b],[0,a]]){
      const choix=consignes[role].findIndex(x=>p.texte().includes('<p>'+x+'</p>'));
      assert.ok(choix>=0,'Consigne à la manche '+i);
      await p.clic('g-pad-'+choix)
    }
    if(i!==12)await b.actualiser()
  }
  assert.ok(a.texte().includes('520 personnes'));
  await a.clic('g-reouvrir');await b.actualiser();
  for(const p of [a,b]){
    await p.clic('carnet');
    assert.match(p.texte(),/Coop<\/small><b>1 soirée/);
    const c=p.sauvegarde();assert.equal(c.coop,1);assert.equal(c.scores.filter(Boolean).length,0);
    await p.clic('coop');await p.clic('g-quitter')
  }
});
