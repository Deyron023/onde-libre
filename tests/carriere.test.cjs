const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../carriere.js');
function reponses(a,n=5){
  return C.partition(a).actions.map((x,i)=>({id:i<n?x.sol:(x.sol+1)%4,juste:i===1}))
}
function terminer(c){
  assert.ok(C.route(c,0));
  const n=c.actif.total;
  for(let i=0;i<n;i++)assert.ok(C.validerMesure(c,reponses(c.actif,3)).ok);
  for(let i=0;i<6;i++)assert.ok(C.ranger(c,C.tri(c.actif).bac));
  return C.finir(c)
}
test('Les 240 concerts se terminent en solo sans compte, sans défi et sans rejouer une date',()=>{
  let c=C.init();const lieux=new Set(),styles=new Set();let mesures=0;
  for(let id=0;id<240;id++){
    const f=C.fiche(id);lieux.add(f.lieu);
    assert.ok(C.ouvert(c,id));
    if(id===3)assert.ok(C.fabriquer(c,'cab',1));
    if(id===7){assert.ok(C.fabriquer(c,'truck',1));assert.ok(C.fabriquer(c,'amp',1));c.paires=2;assert.ok(C.fabriquer(c,'groupe',1))}
    if(id===16){assert.ok(C.fabriquer(c,'truck',2));assert.ok(C.fabriquer(c,'amp',2))}
    if(id===19){assert.ok(C.fabriquer(c,'cab',2));c.paires=3;assert.ok(C.fabriquer(c,'groupe',2))}
    c.branche=true;
    if(c.etat[c.truck]<18)c.etat[c.truck]=100;
    assert.deepEqual(C.options(c,f).fautes,[],'Concert '+id);
    assert.ok(C.depart(c,id));
    styles.add(C.partition(c.actif).style);
    mesures+=c.actif.total;
    assert.ok(terminer(c).premiere);
    c=C.restaurer(JSON.parse(JSON.stringify(c)));
    assert.equal(C.nb(c),id+1)
  }
  assert.equal(lieux.size,48);assert.equal(styles.size,9);
  assert.equal(C.duree(c),3112);assert.equal(mesures,12448);assert.equal(c.temps,3112*60);
  assert.ok(c.temps>=50*3600);assert.equal(c.bonus,0)
});
test('Les portes de progression et les limites physiques sont appliquées',()=>{
  const c=C.init();assert.ok(!C.ouvert(c,20));assert.ok(!C.ouvert(c,1));
  assert.ok(!C.depart(c,0));assert.ok(!C.fabriquer(c,'cab',3));
  c.branche=true;c.paires=4;
  assert.equal(C.options(c,C.fiche(0)).fautes.length,3);
  assert.ok(!C.depart(c,0));
  C.affecter(c,0,2);assert.deepEqual(c.equipe,[2,1,0,3])
});
test('Échecs, inactivité et rechargements conservent le temps réel',()=>{
  const c=C.init();c.branche=true;
  assert.ok(C.depart(c,0));assert.ok(C.route(c,1));
  assert.equal(C.validerMesure(c,Array(5).fill(null)).bons,0);
  assert.equal(c.temps,15);assert.equal(c.actif.passages,1);
  assert.equal(C.validerMesure(c,reponses(c.actif,2)).bons,2);
  assert.equal(c.actif.passages,2);
  assert.equal(C.validerMesure(c,reponses(c.actif,3)).ok,true);
  const copie=C.restaurer(JSON.parse(JSON.stringify(c)));
  assert.equal(copie.actif.passages,3);assert.deepEqual(C.partition(copie.actif),C.partition(c.actif));
  assert.throws(()=>C.finir(c));
  copie.actif.total=1;assert.throws(()=>C.restaurer(copie))
});
test('Le défi quotidien ne compte pas comme un concert et sa récompense est unique',()=>{
  const c=C.init();
  for(let i=0;i<2;i++){
    assert.ok(C.depart(c,210,'defi',123,'2026-12-19'));
    const res=terminer(c);assert.equal(res.fer,i===0?9:0)
  }
  assert.equal(C.nb(c),0);assert.equal(c.bonus,1)
});
test('Les douze exercices régionaux proposent toujours quatre réponses et une solution valide',()=>{
  const exos=new Set();
  for(let id=0;id<240;id++){
    for(let passages=3;passages<C.fiche(id).minutes*4;passages+=4){
      const p=C.partition({id,passages,seed:1234});
      exos.add(p.style);assert.equal(p.actions.length,5);
      for(const x of p.actions){
        assert.equal(new Set(x.b).size,4);assert.ok(x.b[x.sol]);assert.ok(x.p)
      }
    }
  }
  assert.equal(exos.size,12)
});
test('Un appel rapporte une seule fois de l’ambiance et ne déplace jamais le chrono',()=>{
  const c=C.init();C.depart(c,0,'essai');C.route(c,0);
  const a=c.actif;
  C.avancerEcoute(c,1550);
  assert.ok(C.repondre(a,true,true)>0);
  assert.equal(C.repondre(a,true,true),0);assert.equal(C.restant(a),28.45);
  const copie=C.restaurer(structuredClone(c));
  assert.equal(C.repondre(copie.actif,true,true),0);
  assert.equal(C.ambiance(copie.actif),C.ambiance(a));
  for(const appels of [[null],[9,null,null,null,null],[null,null,null,null,1]]){
    const invalide=structuredClone(c);invalide.actif.appels=appels;
    assert.throws(()=>C.restaurer(invalide))
  }
});
test('Poste DJ · la console augmente le score des réponses correctes et laisse l’écoute libre inchangée',()=>{
  function points(i,actif){
    const c=C.init();c.scores.fill(95);c.branche=true;c.fer=500;
    assert.ok(C.fabriquer(c,'mixeur',i));assert.ok(C.depart(c,0,'carriere',99));C.route(c,0);
    for(let n=0;n<3;n++){
      if(actif)C.repondre(c.actif,true,false,'rythme');
      C.avancerEcoute(c,3000)
    }
    return C.ambiance(c.actif)
  }
  assert.equal(points(3,false),points(0,false));
  assert.ok(points(3,true)>points(0,true))
});

test('Poste DJ · paliers, achats définitifs par catégorie et reprise sans frais',()=>{
  let c=C.init();const f=C.fiche(0);
  c.fer=2000;
  for(let i=1;i<=3;i++){
    const seuil=[0,4,16,48][i];
    c.scores.fill(95,0,seuil-1);
    for(const k of ['platine','mixeur'])assert.equal(C.fabriquer(c,k,i),false);
    c.scores[seuil-1]=95;
    const avant=c.fer;
    for(const k of ['platine','mixeur']){
      c.fer=0;assert.equal(C.fabriquer(c,k,i),false);c.fer=avant;
    }
    assert.ok(C.fabriquer(c,'platine',i));assert.equal(c.parc.mixeur,i-1);
    assert.ok(C.fabriquer(c,'mixeur',i));assert.equal(c.parc.platine,i);
    assert.equal(c.fer,avant-C.platines[i][4]-C.mixeurs[i][4]);
    const solde=c.fer;
    for(const k of ['platine','mixeur'])for(const j of [0,i])assert.ok(C.fabriquer(c,k,j));
    c=C.restaurer(structuredClone(c));assert.equal(c.fer,solde);
    assert.equal(C.zoneVerte(c),420+30*i);
    assert.equal(C.options(c,f).bonus,C.options(C.init(),f).bonus+i*2)
  }
  assert.equal(C.options(c,f).puissance,1680);assert.equal(C.options(c,f).masse,366);
  c.branche=true;assert.ok(C.depart(c,0));
  for(const k of ['platine','mixeur'])assert.equal(C.fabriquer(c,k,0),false);
  const copie=structuredClone(c);copie.parc.platines=[0];assert.throws(()=>C.restaurer(copie));
  const ancien=structuredClone(c);
  for(const k of ['platine','platines','mixeur','mixeurs'])delete ancien.parc[k];
  const reprise=C.restaurer(ancien);assert.equal(reprise.fer,c.fer);
  assert.deepEqual(reprise.parc.mixeurs,[0]);assert.deepEqual(reprise.parc.platines,[0]);
  assert.deepEqual(reprise.actif,c.actif)
});

test('À durée identique les bonnes réponses attirent plus de public et le vert récompense la précision',()=>{
  const fin=[];
  for(const type of ['silence','faux','bon','vert']){
    const c=C.init();C.depart(c,0,'essai',17);C.route(c,0);
    for(let i=0;i<10;i++){
      if(type!=='silence')C.repondre(c.actif,type!=='faux',type==='vert');
      C.avancerEcoute(c,3000)
    }
    assert.equal(c.temps,30);assert.equal(c.actif.phase,'tri');
    fin.push(C.affluence(c.actif).foule)
  }
  assert.equal(fin[0],fin[1]);assert.ok(fin[2]>fin[1]);assert.ok(fin[3]>fin[2])
});
test('Une longue période sans action conserve le public gagné et va au bout du set',()=>{
  const c=C.init();c.branche=true;C.depart(c,0);C.route(c,1);
  C.validerMesure(c,reponses(c.actif));
  const avant=C.affluence(c.actif).foule;
  C.avancerEcoute(c,164999);
  assert.equal(C.restant(c.actif),.001);assert.ok(C.affluence(c.actif).foule>avant);
  C.avancerEcoute(c,50000);assert.equal(c.temps,180);
  assert.equal(c.actif.phase,'tri');assert.equal(c.actif.passages,12)
});
test('Les sauvegardes incohérentes ne doivent pas invalider la carrière au bilan suivant',()=>{
  const c=C.init();c.branche=true;C.depart(c,0);C.route(c,0);
  const valide=()=>reponses(c.actif).map(x=>({...x,juste:true}));
  while(c.actif.phase==='live')C.validerMesure(c,valide());
  for(let i=0;i<6;i++)C.ranger(c,C.tri(c.actif).bac);
  const copie=C.restaurer(structuredClone(c));assert.equal(C.finir(copie).score,100);
  assert.doesNotThrow(()=>C.restaurer(copie));
  for(const changement of [{points:1201},{essais:0},{choix:-1},{phase:'route'},{utilises:10}]){
    const invalide=structuredClone(c);Object.assign(invalide.actif,changement);
    assert.throws(()=>C.restaurer(invalide))
  }
});
test('Vieille sauvegarde sans bonus de temps et reprise sur la route',()=>{
  const c=C.init();C.depart(c,0,'essai');
  for(const cle of ['serie','verts','gagnes','utilises','accelere'])delete c.actif[cle];
  const d=C.restaurer(c);assert.deepEqual(d.actif.appels,Array(5).fill(null));assert.ok(C.route(d,1));
  assert.equal(C.restaurer(d).actif.phase,'live')
});
test('Les consignes affichées correspondent aux solutions des 22 exercices dans les 48 lieux',()=>{
  const roles={'Un micro accroche':0,'File à l’entrée':1,'Un projecteur s’éteint':2,'Le câble manque':3,
    'La basse sature':0,'Des arrivants cherchent le point d’eau':1,'L’artiste veut un noir plateau':2,'La bâche se détache':3,
    'Le retour du DJ se coupe':0,'Le coin repos est plein':1,'Le ciel s’éclaircit, coupe les faisceaux':2,'Le camion doit repartir':3};
  const vus=new Set();
  for(let id=0;id<240;id++)for(let passages=0;passages<C.fiche(id).minutes*4;passages++){
    const q=C.partition({id,passages,seed:8899+id});
    vus.add(q.style);
    for(const [j,{p,b,sol}] of q.actions.entries()){
      const [x,y]=(p.match(/\d+/g)||[]).map(Number);
      const n=parseInt(b[sol]);let attendu;
      switch(q.style){
        case 0:case 5:case 21:assert.ok(p.endsWith(b[sol]));continue;
        case 1:attendu=y-x;break;
        case 2:assert.equal(sol,x<80?0:x<300?1:x<3000?2:3);continue;
        case 3:assert.equal(q.apercu.split(' · ')[j],b[sol]);continue;
        case 4:assert.equal(roles[p],sol);continue;
        case 6:assert.equal(b[sol],({'A seul':'A','Avant-plan A':'A +','Avant-plan B':'B +','B seul':'B'})[p.split(' · ')[0]]);continue;
        case 7:attendu=x;break;
        case 8:attendu=x-y;break;
        case 9:attendu=2+(p.match(/long/gi)||[]).length;break;
        case 10:attendu=4*x;break;
        case 11:assert.equal(b[(sol+2)%4],p.split(' ').at(-1));continue;
        case 12:attendu=x%4+1;break;
        case 13:assert.equal(b[sol],({'Vert + rouge':'Jaune','Bleu + vert':'Cyan','Rouge + bleu':'Magenta','Rouge + vert + bleu':'Blanc'})[p]);continue;
        case 14:assert.equal(p.split(' · ').filter(k=>k===b[sol]).length,2);continue;
        case 15:attendu=Math.ceil(x/3);break;
        case 16:attendu=x/2;break;
        case 17:assert.ok(p.includes(' '+b[(sol+3)%4]+' ?'));continue;
        case 18:attendu=Math.min(...b.map(v=>parseInt(v)));break;
        case 19:attendu=(x+1)%4+1;break;
        case 20:attendu=y-x;break;
        default:assert.fail('Exercice inconnu')
      }
      assert.equal(n,attendu,p)
    }
  }
  assert.equal(vus.size,22)
});
test('Écoute seule · concert entier à vitesse réelle, même avec une ancienne sauvegarde',()=>{
  for(const accelere of [true,false]){
    let c=C.init();c.branche=true;assert.ok(C.depart(c,0));C.route(c,0);
    c.actif.accelere=accelere;
    const duree=C.fiche(0).minutes*60;
    C.avancerEcoute(c,1001);c=C.restaurer(JSON.parse(JSON.stringify(c)));
    C.avancerEcoute(c,duree*1000-1002);
    assert.equal(C.restant(c.actif),.001);assert.equal(c.actif.phase,'live');
    C.avancerEcoute(c,2000);assert.equal(c.temps,duree);assert.equal(c.actif.phase,'tri');
    assert.equal(c.actif.points,c.actif.total*40);assert.ok(!('accelere' in c.actif));
    for(let i=0;i<6;i++)C.ranger(c,C.tri(c.actif).bac);
    assert.ok(C.finir(c).premiere);assert.equal(C.nb(c),1)
  }
});
test('Reprise des anciennes sauvegardes et contrôle des fractions de mesure',()=>{
  const c=C.init();C.depart(c,0,'essai');C.route(c,0);delete c.actif.ecouteMs;
  assert.equal(C.restaurer(c).actif.ecouteMs,0);
  for(const ms of [-1,0.5,15000,'12',null]){
    c.actif.ecouteMs=ms;assert.throws(()=>C.restaurer(c))
  }
});
test('Une ancienne avance acquise est convertie une fois sans perdre la progression',()=>{
  const c=C.init();C.depart(c,0,'essai');C.route(c,0);
  Object.assign(c.actif,{passages:1,essais:1,points:80,accelere:true,gagnes:10});
  const reprise=C.restaurer(c);assert.equal(C.restant(reprise.actif),5);
  const bis=C.restaurer(structuredClone(reprise));
  C.avancerEcoute(bis,4999);assert.equal(bis.actif.phase,'live');
  C.avancerEcoute(bis,1);assert.equal(bis.actif.phase,'tri');
  assert.equal(bis.temps,5);assert.equal(bis.actif.points,120)
});
test('Les 240 jauges respectent le public affiché, les réussites et le calcul du bilan',()=>{
  for(let id=0;id<240;id++)for(const actif of [true,false]){
    const c=C.init(),f=C.fiche(id);C.depart(c,id,'essai');C.route(c,1);
    const a=c.actif;
    let avant=C.affluence(a).foule;
    for(let i=0;i<10;i++){
      if(actif&&i<6)C.repondre(a,true,i%2===1);
      C.avancerEcoute(c,i===9?2999:3000);
      const apres=C.affluence(a).foule;assert.ok(apres>=avant&&apres<=f.jauge);avant=apres
    }
    C.avancerEcoute(c,1);assert.equal(C.affluence(a).foule,avant);
    const fin=C.affluence(a).foule;
    const attendu=Math.round(f.jauge*(.25+.75*Math.round(a.points/a.passages)/100));
    assert.equal(fin,attendu);
    for(let i=0;i<6;i++)C.ranger(c,C.tri(a).bac);
    assert.equal(C.finir(c).publicN,attendu)
  }
});
test('Rythme · une réponse par appel, trios mixtes, série inter-mesures, avance persistante',()=>{
  let c=C.init();C.depart(c,0,'defi');C.route(c,0);
  for(const [i,vert] of [true,false,true,true,true,true].entries()){
    const a=c.actif;
    const reste=C.restant(a);
    C.repondre(a,true,vert,'rythme');C.repondre(a,true,true,'rythme');
    assert.equal(C.restant(a),reste-(i===2?10:i===5?30:0));
    C.avancerEcoute(c,3000);c=C.restaurer(structuredClone(c))
  }
  assert.equal(c.temps,18);assert.equal(c.actif.rythme.avanceMs,40000);
  assert.equal(C.restant(c.actif),62);
  for(const modif of [{bons:3},{verts:1},{avanceMs:40001},{avanceMs:70000}]){
    const copie=structuredClone(c);Object.assign(copie.actif.rythme,modif);
    assert.throws(()=>C.restaurer(copie))
  }
  C.avancerEcoute(c,61999);const foule=C.affluence(c.actif).foule;
  C.avancerEcoute(c,1);assert.equal(c.actif.phase,'tri');assert.equal(c.temps,80);
  assert.equal(C.affluence(c.actif).foule,foule)
});
test('Les sauvegardes sans série et les commandes Admin acceptent une dernière mesure courte',()=>{
  let c=C.init();C.depart(c,0,'essai');C.route(c,0);delete c.actif.rythme;
  c=C.restaurer(c);assert.equal(c.actif.rythme.avanceMs,0);
  for(let i=0;i<3;i++){C.repondre(c.actif,true,false,'rythme');C.avancerEcoute(c,3000)}
  while(c.actif.phase==='live')C.validerMesure(c,reponses(c.actif));
  assert.equal(C.restaurer(structuredClone(c)).actif.phase,'tri');
  assert.equal(c.temps,20);assert.equal(c.actif.rythme.avanceMs,10000)
});
test('Hangar · achats indépendants, limites de transport et puissance',()=>{
  let c=C.init();const f=C.fiche(0);
  assert.equal(C.fabriquer(c,'top',1),false);
  c.fer=2000;
  assert.ok(C.fabriquer(c,'top',3));const solde=c.fer;
  assert.equal(solde,1760);assert.ok(C.fabriquer(c,'top',0));assert.ok(C.fabriquer(c,'top',3));
  assert.equal(c.fer,solde);assert.equal(c.paires,1);c.parc.nombre=4;c.scores.fill(95,0,48);
  assert.ok(C.fabriquer(c,'groupe',3));
  for(const i of [1,2,3])assert.ok(C.fabriquer(c,'lum',i));
  c.branche=true;
  const petit=C.options(c,f);assert.ok(petit.masse>petit.capacite&&petit.audio>petit.ampli);
  assert.equal(petit.attrait,15);assert.equal(petit.eclairage,1200);
  assert.equal(C.depart(c,0),false);
  c.scores.fill(95);for(const t of ['truck','cab','amp'])assert.ok(C.fabriquer(c,t,3));
  c.paires=4;c.deco=5;c.amenagement=2;c.branche=true;
  const o=C.options(c,C.fiche(239));assert.deepEqual(o.fautes,[]);
  assert.equal(o.puissance,11525);assert.equal(o.audio,9840);
  assert.ok(C.fabriquer(c,'groupe',2));assert.equal(C.depart(c,0),false);
  assert.ok(C.fabriquer(c,'groupe',3));
  c=C.restaurer(JSON.parse(JSON.stringify(c)));assert.ok(C.depart(c,239));
  assert.equal(C.fabriquer(c,'lum',1),false);
  assert.equal(c.actif.attrait,15);assert.equal(terminer(c).fer,8)
});
test('La migration garde les têtes, le solde et le set en cours des anciennes carrières',()=>{
  for(const n of [1,2,3,4]){
    const c=C.init();c.paires=n;c.cab=3;c.stock.push(3);c.branche=true;
    C.depart(c,0,'essai');C.route(c,0);C.avancerEcoute(c,4212);
    delete c.parc;delete c.actif.attrait;
    const relu=C.restaurer(c),o=C.options(relu,C.fiche(0));
    assert.equal(relu.parc.nombre,n>2?4:2);assert.ok(o.puissance<=o.watts);
    assert.equal(relu.fer,18);assert.equal(relu.actif.attrait,0);assert.equal(relu.actif.ecouteMs,4212);
    assert.deepEqual(C.restaurer(relu),relu)
  }
});
test('Écoute libre · gains de carrière et affluence des lumières au bilan',()=>{
  function jouer(avec){
    const c=C.init();c.fer=1000;c.scores.fill(80,5,9);assert.ok(C.fabriquer(c,'groupe',1));c.branche=true;
    for(const n of [1,2,3])C.fabriquer(c,'lum',n);
    const solde=c.fer;
    if(!avec)for(const n of [1,2,3])C.fabriquer(c,'lum',n);
    assert.equal(c.fer,solde);assert.ok(C.depart(c,0));C.route(c,0);
    while(c.actif.phase==='live')C.avancerEcoute(c,15000);
    const fin=C.affluence(c.actif);
    for(let i=0;i<6;i++)C.ranger(c,C.tri(c.actif).bac);
    const bilan=C.finir(c);assert.equal(fin.foule,bilan.publicN);
    assert.equal(bilan.fer,19+Math.floor(bilan.score/15));assert.equal(bilan.avanceMs,0);
    return bilan
  }
  const a=jouer(false),b=jouer(true);assert.equal(a.score,b.score);
  assert.ok(Math.abs((b.publicN-a.publicN)-.15*C.fiche(0).jauge)<=1)
});
test('Régie et groupe · aucun achat automatique, mêmes paliers que le camion, équipement gratuit après achat',()=>{
  let c=C.init();c.fer=1500;
  for(let i=1;i<=3;i++){
    const seuil=C.vehicules[i][4];
    c.scores.fill(75,0,seuil-1);
    const avant=c.fer;
    for(const type of ['regie','groupe'])assert.equal(C.fabriquer(c,type,i),false);
    c.scores[seuil-1]=75;
    assert.equal(c.parc.regie,i-1);assert.equal(c.parc.groupe,i-1);
    assert.ok(C.fabriquer(c,'groupe',i));assert.ok(C.fabriquer(c,'regie',i));
    assert.equal(c.fer,avant-C.groupes[i][4]-C.regies[i][3]);
    const solde=c.fer;
    for(const type of ['regie','groupe'])for(const j of [0,i])assert.ok(C.fabriquer(c,type,j));
    c=C.restaurer(structuredClone(c));assert.equal(c.fer,solde);
    assert.equal(C.options(c,C.fiche(0)).puissance,1630-30*i)
  }
  assert.equal(c.amp,0);assert.ok(C.fabriquer(c,'amp',1));assert.equal(c.parc.regie,3);
  c.branche=true;assert.equal(C.depart(c,0),false); // Le groupe de 15 kW dépasse la charge du fourgon.
  assert.ok(C.fabriquer(c,'truck',1));assert.ok(C.depart(c,0));assert.equal(C.fabriquer(c,'regie',0),false);
  assert.ok(C.route(c,1));assert.equal(c.forme[0],99);
});
test('Reprise des tentes déjà obtenues avec les anciens amplis, sans modifier le solde',()=>{
  const c=C.init();c.amplis=[0,1,3];c.amp=1;
  delete c.parc.regie;delete c.parc.regies;
  for(const x of [c,{...c,parc:undefined}]){
    const relu=C.restaurer(structuredClone(x));
    assert.deepEqual(relu.parc.regies,[0,1,3]);assert.equal(relu.parc.regie,1);
    assert.ok(C.fabriquer(relu,'regie',3));assert.equal(relu.fer,c.fer);
    assert.equal(C.fabriquer(relu,'groupe',3),false);
    relu.parc.regie=2;assert.throws(()=>C.restaurer(relu))
  }
});


