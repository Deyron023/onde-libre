const test=require('node:test'),assert=require('node:assert/strict');
const j=require('../jeu.js');
function set(){
  const s=j.init();
  j.preparer(s,'spot');s.camion=0;j.preparer(s,'transport');
  s.cables.fill(true);j.preparer(s,'sono');s.source='studio-0';j.preparer(s,'musique');
  return s
}
function nuit(s,timing=true){
  const n=j.lancer(s);
  for(let i=0;i<4;i++){s.gain=j.cible(s,i);j.jouer(s,n,i,timing)}
  const b=j.finir(s,n);assert.throws(()=>j.finir(s,n));return b
}
test('Le camp initial est incomplet, et un câble manquant empêche le départ',()=>{
  const s=j.init();assert.equal(j.etat(s).kilos,309);assert.equal(j.etat(s).watts,1590);
  assert.throws(()=>j.lancer(s));
  const ready=set();assert.equal(ready.etape,4);assert.ok(j.etat(ready).pret);
  ready.cables[1]=false;assert.throws(()=>j.lancer(ready))
});
test('Les 9 missions sont réalisables hors ligne, même sans les bonus de rythme',()=>{
  const s=set();assert.equal(s.xp,200);
  j.preparer(s,'musique');assert.equal(s.xp,200);
  nuit(s,false);assert.equal(s.etape,5);
  j.preparer(s,'spot');assert.equal(s.etape,5);
  s.spot=2;j.preparer(s,'spot');assert.equal(s.etape,6);
  s.sub=4;assert.equal(j.etat(s).erreurs.length,2);
  j.preparer(s,'sono');assert.equal(s.etape,6);
  s.camion=1;s.groupe=1;j.preparer(s,'sono');assert.equal(s.etape,7);
  nuit(s);assert.equal(s.etape,7);
  s.source='studio-1';nuit(s,false);assert.equal(s.etape,8);
  s.spot=3;s.lumiere=2;
  const b=nuit(s,false);assert.ok(b.public>=180);assert.equal(s.etape,9);
  for(let n=0;n<12;n++)nuit(s);
  assert.equal(s.historique.length,10);assert.equal(s.etape,9);
});
test('Un excès de gain et des pads mal choisis réduisent la fréquentation',()=>{
  const s=set();s.spot=1;const n=j.lancer(s);s.gain=100;
  for(let i=0;i<4;i++)j.jouer(s,n,(i+1)%4,false);
  const a=j.finir(s,n);assert.ok(a.public<nuit(s).public);
  assert.throws(()=>j.jouer(s,n,0,true))
});
test('Le plus grand kit reste transportable et alimenté',()=>{
  const s=set();Object.assign(s,{sub:8,top:4,lumiere:2,groupe:2,camion:2});
  assert.ok(j.etat(s).pret)
});
