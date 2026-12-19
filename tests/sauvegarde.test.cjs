'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../sauvegarde.js'),C=require('../carriere.js');
const key='onde-libre.tournee.v1';
function navigateur(){
  const m=new Map(),storage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
  const ouvrir=()=>S.ouvrir(key,C.init,C.restaurer,()=>storage);
  return {m,storage,ouvrir}
}
test('Ouverture sans écriture et compatibilité avec la carrière existante',()=>{
  const {m,ouvrir}=navigateur();
  assert.equal(ouvrir().existe,false);assert.equal(m.size,0);
  const c=C.init();c.xp=237;c.scores[0]=84;c.garage.push(1);c.truck=1;
  const ancien=JSON.stringify(c);
  m.set(key,ancien);
  const s=ouvrir();assert.equal(s.debut.truck,1);assert.equal(m.get(key),ancien);
  assert.equal(m.size,1);assert.equal(s.ecrire(c,'manuel'),true);
  assert.ok(ouvrir().date);assert.deepEqual(ouvrir().debut,c);
  assert.equal(ouvrir().copies()[0].manuel,true)
});
test('Copie manuelle indépendante et quatre copies automatiques au maximum',()=>{
  const {ouvrir}=navigateur();
  const s=ouvrir(),c=s.debut;c.xp=50;
  assert.ok(s.ecrire(c,'manuel'));
  for(let i=1;i<=9;i++){c.xp+=50;assert.ok(s.ecrire(c,'etape'))}
  const autres=ouvrir();
  assert.equal(autres.debut.xp,500);assert.deepEqual(autres.copies().map(x=>x.partie.xp),[50,450,400,350,300]);
  assert.ok(autres.ecrire(autres.copies()[0].partie,'restaurer'));
  assert.equal(ouvrir().debut.xp,50);assert.equal(ouvrir().copies()[1].partie.xp,500)
});
test('Deux onglets · une ancienne page ne peut pas écraser la nouvelle',()=>{
  const {ouvrir}=navigateur(),a=ouvrir(),b=ouvrir();
  assert.ok(a.ecrire({...a.debut,xp:700}));
  for(const mode of ['auto','manuel','restaurer'])assert.equal(b.ecrire(b.debut,mode),false);
  assert.match(b.erreur,/autre onglet/);assert.equal(ouvrir().debut.xp,700)
});
test('Fichier tronqué ou manquant · la copie valide prend le relais',()=>{
  const {ouvrir,m}=navigateur(),c=C.init();c.xp=541;
  assert.ok(ouvrir().ecrire(c));m.delete(key);assert.equal(ouvrir().debut.xp,541);
  m.set(key,'{"x');const s=ouvrir();assert.equal(s.debut.xp,541);assert.match(s.statut(),/récupérée/);
  assert.equal(m.get(key),'{"x');assert.ok(s.ecrire(c,'manuel'));assert.equal(m.get(key+'.illisible'),'{"x');
  assert.equal(ouvrir().debut.xp,541)
});
test('Valeur illisible sans autre copie · seule une restauration explicite peut la remplacer',()=>{
  const {ouvrir,m}=navigateur();m.set(key,'{"version":45}');
  const s=ouvrir();assert.ok(s.erreur);assert.equal(s.ecrire(s.debut),false);
  assert.equal(s.ecrire(s.debut,'manuel'),false);assert.equal(m.get(key),'{"version":45}');
  assert.ok(s.ecrire({...s.debut,xp:239},'restaurer'));
  assert.equal(ouvrir().debut.xp,239);assert.equal(m.get(key+'.illisible'),'{"version":45}')
});
test('Stockage bloqué ou saturé · avertir sans annoncer un succès',()=>{
  const absent=S.ouvrir(key,C.init,C.restaurer,()=>{throw Error('refus')});
  assert.equal(absent.ecrire(C.init()),false);assert.match(absent.statut(),/indisponible/);
  const {ouvrir,storage}=navigateur(),s=ouvrir();
  assert.ok(s.ecrire({...s.debut,xp:200}));
  const possible=storage.setItem;storage.setItem=()=>{throw Error('quota')};
  assert.equal(s.ecrire(C.init()),false);assert.equal(ouvrir().debut.xp,200);
  storage.setItem=possible;assert.equal(s.ecrire({...s.debut,xp:300}),true);assert.equal(s.erreur,'')
});
test('La sauvegarde refuse les câbles et missions hors limites',()=>{
  const {ouvrir}=navigateur(),s=ouvrir();
  for(const preparation of [{cables:5,revision:0,mission:2},{cables:0,revision:3,mission:1},{cables:0,revision:0,mission:240}]){
    assert.equal(s.ecrire({...s.debut,preparation}),false)
  }
  assert.equal(ouvrir().existe,false)
});
test('Ancienne soirée invalide · proposer les concerts acquis sans effacer le fichier',()=>{
  const {ouvrir,m}=navigateur(),c=C.init();c.xp=1299;c.scores[0]=96;c.actif={phase:'live',id:-1};
  const brut=JSON.stringify(c);m.set(key,brut);
  const s=ouvrir(),partie=s.recuperable();assert.equal(partie.xp,1299);
  assert.equal(partie.actif,null);assert.equal(partie.scores[0],96);assert.equal(m.get(key),brut);
  assert.ok(s.ecrire(partie,'restaurer'));assert.equal(m.get(key+'.illisible'),brut);
  assert.equal(ouvrir().debut.xp,1299);assert.equal(ouvrir().recuperable(),null);
  c.scores[0]=155;m.set(key,JSON.stringify(c));m.delete(key+'.copies');assert.equal(ouvrir().recuperable(),null)
});
test('La copie avant remise à zéro résiste aux sauvegardes suivantes et respecte la copie manuelle',()=>{
  const {ouvrir}=navigateur(),s=ouvrir();
  assert.ok(s.ecrire({...C.init(),xp:120},'manuel'));
  const ancienne={...C.init(),xp:700};
  assert.ok(s.ecrire(ancienne));
  assert.ok(s.ecrire(C.init(),'reinitialiser',ancienne));
  assert.ok(s.ecrire(C.init(),'reinitialiser',C.init()));
  for(let i=1;i<=8;i++)assert.ok(s.ecrire({...C.init(),xp:i},'etape'));
  const copies=ouvrir().copies();
  assert.equal(copies.find(x=>x.avantReset).partie.xp,700);
  assert.equal(copies.find(x=>x.manuel).partie.xp,120);
  assert.equal(ouvrir().debut.xp,8)
});

