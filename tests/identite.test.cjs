'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {randomBytes,createHash}=require('node:crypto'),{execFileSync}=require('node:child_process');

// Le salon décide seul de son stockage et de l'identité. Le jeu ne doit pas
// reconstruire le chemin des sessions, ni utiliser le nom affiché ou le HTML.
const salonFictif=`<?php
declare(strict_types=1);
function identity(array $d): ?string {
    $id=$_SESSION['id']??'';
    $u=$d['users'][$id]??null;
    return $u && $u['active'] && $u['rev']===($_SESSION['rev']??-1) && empty($u['refus']) ? $id : null;
}
function state():array {
    global $private;
    return json_decode(file_get_contents($private.'/etat.json'),true,512,JSON_THROW_ON_ERROR);
}
if($_GET || $_POST || $_FILES || $_REQUEST || ($_SERVER['QUERY_STRING']??'')!=='' || $_SERVER['REQUEST_URI']!=='/')exit('parametres-interdits');
$private=dirname(__DIR__).'/hors-site';
session_save_path($private.'/stockage');
session_name('deyron_salon');
session_start(['use_strict_mode'=>1,'use_only_cookies'=>1,'cookie_secure'=>1,'cookie_httponly'=>1,'cookie_samesite'=>'Lax']);
$db=state();
$id=identity($db);
$me=$db['users'][$id]??null;
$_SESSION['marqueur']='a-ne-pas-enregistrer';
echo '<main>'.str_repeat('donnee-privee',2600).'</main>';
if(!empty($db['sortie']))exit('sortie-salon');
if(!empty($db['erreur']))throw new RuntimeException('erreur-salon');
`;

test('Session FM Tribe contrôlée par le salon, propriétaire exact, révision, suspension et refus explicite',()=>{
  const base=fs.mkdtempSync(path.join(os.tmpdir(),'onde-identite-'));
  const racine=path.join(__dirname,'..'),site=path.join(base,'site'),jeu=path.join(site,'onde-libre-beta');
  const prive=path.join(base,'hors-site'),sessions=path.join(prive,'stockage');
  fs.mkdirSync(jeu,{recursive:true});fs.mkdirSync(sessions,{recursive:true});
  const owner='compte-test',empreinte=createHash('sha256').update(owner).digest('hex');
  const exemple=fs.readFileSync(path.join(racine,'autorisation.exemple.php'),'utf8');
  const version=exemple.replace('0'.repeat(64),empreinte);
  const config=path.join(jeu,'autorisation.php'),page=path.join(site,'index.php');
  fs.copyFileSync(path.join(racine,'acces.php'),path.join(jeu,'acces.php'));
  fs.writeFileSync(config,version);
  const php=process.env.PHP||'php';
  const lancer=(script,...args)=>execFileSync(php,['-n','-r',script,...args],{cwd:jeu,encoding:'utf8'});
  const sid=randomBytes(16).toString('hex');
  const session=(id,rev)=>lancer('session_save_path($argv[1]);session_id($argv[2]);session_start();$_SESSION=["id"=>$argv[3],"rev"=>(int)$argv[4]];session_write_close();',sessions,sid,id,String(rev));
  const controle=(cookie=sid,mode='statut')=>lancer(`
    $_SERVER['REQUEST_METHOD']='GET';$_SERVER['HTTP_SEC_FETCH_SITE']='same-origin';
    $_COOKIE['deyron_salon']=$argv[1];
    if($argv[2]==='module')$_GET['module']='1';
    if($argv[2]==='injection')$_GET['view']='admin';
    if($argv[2]==='direct'){require 'autorisation.php';exit;}
    require 'acces.php';`,cookie,mode);
  const acces=()=>JSON.parse(controle()).autorise;
  const etat=(params={},options={})=>fs.writeFileSync(path.join(prive,'etat.json'),JSON.stringify({
    users:{[owner]:{admin:true,active:true,rev:1,...params},autre:{name:owner,active:true,rev:1,admin:true}},...options
  }));
  try{
    etat();session(owner,1);
    assert.equal(acces(),false);
    fs.writeFileSync(page,salonFictif);
    assert.equal(controle(sid,'direct'),'');
    assert.equal(controle(sid,'injection'),'');
    assert.equal(JSON.parse(controle('')).autorise,false);
    session('autre',1);assert.equal(acces(),false);assert.equal(controle(sid,'module'),'');
    session(owner,1);
    const avant=fs.readFileSync(path.join(sessions,'sess_'+sid));
    assert.equal(acces(),true);
    const module=controle(sid,'module');
    assert.match(module,/export default Administration/);
    assert.doesNotMatch(module,/donnee-privee|sortie-salon/);
    for(const etatPartiel of [{active:false},{rev:2},{admin:false},{refus:true}]){
      etat(etatPartiel);assert.equal(acces(),false);assert.equal(controle(sid,'module'),'')
    }
    assert.deepEqual(fs.readFileSync(path.join(sessions,'sess_'+sid)),avant);
    etat({rev:2});session(owner,2);assert.equal(acces(),true);
    fs.writeFileSync(config,exemple);assert.equal(acces(),false);fs.writeFileSync(config,version);
    etat({rev:2},{erreur:true});assert.equal(acces(),false);assert.equal(controle(sid,'module'),'');
    fs.writeFileSync(path.join(prive,'etat.json'),'{');assert.equal(acces(),false);
    etat({rev:2},{sortie:true});assert.equal(controle(sid,'module'),'');
    assert.deepEqual(fs.readdirSync(sessions),['sess_'+sid])
  }finally{
    for(const f of [path.join(jeu,'acces.php'),config,page,path.join(prive,'etat.json'),path.join(sessions,'sess_'+sid)])if(fs.existsSync(f))fs.unlinkSync(f);
    for(const d of [jeu,site,sessions,prive,base])fs.rmdirSync(d)
  }
});
