'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const creerSalon=require('../salon.js');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('CD et radios, navigation et retour au premier morceau',async()=>{
  let lectures=0;
  const s=creerSalon({pistes:async a=>{lectures++;return [{nom:a.id+'a',url:'a'},{nom:a.id+'b',url:'b'}]}});
  const pl={id:'playlist-x'},cd={id:'album-1'};
  assert.equal((await s.choisir(pl)).nom,'playlist-xa');
  assert.equal((await s.choisir(pl,-1)).nom,'playlist-xb');
  assert.equal((await s.choisir(pl,2)).nom,'playlist-xa');
  assert.equal(lectures,1);
  assert.equal((await s.choisir(cd)).nom,'album-1a');
  assert.equal(lectures,2);
  s.vider();assert.equal(s.liste.length,0);assert.equal(s.nom,'')
});
test('Un chargement tardif ne réactive pas la radio après déconnexion',async()=>{
  let terminer;
  const s=creerSalon({pistes:()=>new Promise(r=>terminer=r)});
  const attente=s.choisir({id:'playlist-x'});
  s.vider();terminer([{nom:'piste',url:'a'}]);
  await assert.rejects(attente,{name:'AbortError'});
  assert.equal(s.liste.length,0)
});
test('Les sauvegardes de la bêta gardent leurs noms et le mix reste seul',()=>{
  assert.match(read('app.js'),/onde-libre\.beta\.v1/);
  assert.match(read('tournee.js'),/onde-libre\.tournee\.v1/);
  assert.doesNotMatch(read('index.html'),/src="admin\.js|<footer|lecteur\.js/);
  assert.match(read('index.html'),/class="a-open"[^>]+hidden/);
  assert.match(read('app.js'),/await verifierAcces\(\)/)
});
test('Le contrôleur PHP refuse par défaut, exige true et recontrôle chaque demande',()=>{
  const php=process.env.PHP||'php',tmp=fs.mkdtempSync(path.join(os.tmpdir(),'onde-auth-'));
  const conf=path.join(tmp,'autorisation.php'),acces=path.join(tmp,'acces.php');
  fs.copyFileSync(path.join(root,'acces.php'),acces);
  const executer=(module=false,site='same-origin')=>execFileSync(php,['-n','-r',
    '$_SERVER["REQUEST_METHOD"]="GET";$_SERVER["HTTP_SEC_FETCH_SITE"]="'+site+'";'+
    (module?'$_GET["module"]="1";':'')+'require "acces.php";'],{cwd:tmp,encoding:'utf8'});
  try{
    assert.equal(JSON.parse(executer()).autorise,false);
    assert.equal(executer(true),'');
    for(const expr of ['false','1','"1"','null','throw new Exception()']){
      fs.writeFileSync(conf,'<?php return '+expr+';');
      assert.equal(JSON.parse(executer()).autorise,false);assert.equal(executer(true),'')
    }
    fs.writeFileSync(conf,'<?php return true;');
    assert.equal(JSON.parse(executer()).autorise,true);
    assert.match(executer(true),/export default Administration/);
    assert.equal(executer(true,'cross-site'),'');
    fs.writeFileSync(conf,'<?php return false;');
    assert.equal(executer(true),'')
  }finally{if(fs.existsSync(conf))fs.unlinkSync(conf);fs.unlinkSync(acces);fs.rmdirSync(tmp)}
});
