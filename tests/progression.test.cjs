'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {setTimeout:attendre}=require('node:timers/promises');
const C=require('../carriere.js'),J=require('../jeu.js');
// Salon fictif, uniquement dans le dossier temporaire du serveur de test.
const salon=`<?php
$private=dirname(__DIR__).'/hors-site';
if ($_POST||$_FILES||($_SERVER['REQUEST_METHOD']??'')!=='GET') exit;
session_save_path($private.'/sessions');
session_name('deyron_salon');
session_start(['use_strict_mode'=>1,'use_only_cookies'=>1,'cookie_httponly'=>1,'cookie_samesite'=>'Lax']);
function identity(array $d): ?string {
 $i=$_SESSION['id']??'';
 return !empty($d['users'][$i]['active'])&&$d['users'][$i]['rev']===($_SESSION['rev']??null)&&$i!=='refuse'?$i:null;
}
$db=['users'=>[]];
foreach(['alice','bob','refuse','inactif'] as $nom)$db['users'][$nom]=['active'=>$nom!=='inactif','rev'=>1,'admin'=>false];
if(isset($_GET['test'])){
 $test=$_GET['test'];session_regenerate_id(true);
 $_SESSION=$test==='sortir'?[]:['id'=>$test==='expire'?'alice':$test,'rev'=>$test==='expire'?0:1];
 header('Location: /onde-libre-beta/');exit;
}
$id=identity($db);
?><!doctype html><meta charset="utf-8"><title>Salon local fictif</title>
<h1>Essai · profils fictifs</h1>
<a href="?test=alice">Joueuse A</a> · <a href="?test=bob">Joueur B</a> · <a href="?test=sortir">Déconnexion</a>
<main id="fm-page" data-fm-session="<?= $id?'simulation':'' ?>"><?php if($id){ ?><article>Salon local de test</article><?php }else{ ?><section id="connexion">Connexion</section><?php } ?></main>`;
async function portLibre(){
 const s=net.createServer().listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();await once(s,'close');return p
}
async function serveur(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'onde-compte-'));
 const publicDir=path.join(tmp,'htdocs'),site=path.join(publicDir,'onde-libre-beta'),prive=path.join(tmp,'hors-site');
 fs.mkdirSync(site,{recursive:true});fs.mkdirSync(path.join(prive,'sessions'),{recursive:true});
 const port=await portLibre(),url='http://127.0.0.1:'+port+'/';
 fs.writeFileSync(path.join(publicDir,'index.php'),salon);
 const root=path.resolve(__dirname,'..');
 for(const f of fs.readdirSync(root).filter(n=>/\.(css|js|svg)$/.test(n)||['index.html','progression.php','acces.php'].includes(n))){
   let contenu=fs.readFileSync(path.join(root,f));
   if(f==='cloud.js')contenu=contenu.toString().replace('https://sound.fmtribe.fr/',url);
   fs.writeFileSync(path.join(site,f),contenu)
 }
 const enfant=spawn(process.env.PHP||'php',['-n','-S','127.0.0.1:'+port,'-t',publicDir],{stdio:'ignore',windowsHide:true});
 const fin=once(enfant,'exit');
 const fermer=async()=>{if(enfant.exitCode===null)enfant.kill();await fin;
   if(path.dirname(tmp)===os.tmpdir()&&path.basename(tmp).startsWith('onde-compte-'))fs.rmSync(tmp,{recursive:true,force:true,maxRetries:3})};
 for(let i=0;i<60;i++){
   try{if((await fetch(url)).ok)return {url,prive,fermer}}catch{}
   await attendre(50)
 }
 await fermer();throw Error('Serveur PHP indisponible')
}
if(process.env.ONDE_UI==='simulation'){
 serveur().then(({url,fermer})=>{console.log(url);const timer=setTimeout(fermer,900000);process.on('SIGINT',()=>{clearTimeout(timer);fermer()})})
}else test('Sauvegarde PHP · deux appareils, profils distincts, session, conflit, filtrage et dossier privé',async t=>{
 const {url,prive,fermer}=await serveur();t.after(fermer);
 const api=url+'onde-libre-beta/progression.php';
 const compte=async id=>(await fetch(url+'?test='+id,{redirect:'manual'})).headers.getSetCookie().at(-1).split(';')[0];
 const appel=async(cookie,q,autres={})=>{
   const r=await fetch(api,{method:q?'POST':'GET',headers:{'X-Onde-Libre':'progression-v1','Sec-Fetch-Site':'same-origin',
    'Content-Type':'application/json',Origin:new URL(url).origin,...(cookie?{Cookie:cookie}:{}),...autres},body:q?JSON.stringify(q):undefined});
   assert.match(r.headers.get('cache-control'),/no-store/);assert.equal(r.headers.get('set-cookie'),null);
   const texte=await r.text();assert.doesNotMatch(texte,/alice|bob|deyron_salon|hors-site|session|<html/i);
   return {status:r.status,...JSON.parse(texte)}
 };
 for(const session of ['',await compte('refuse'),await compte('expire'),await compte('inactif')]){
   assert.deepEqual(await appel(session),{status:200,profil:null})
 }
 const a=await compte('alice'),a2=await compte('alice'),b=await compte('bob');
 const joueur=await appel(a);assert.equal(joueur.status,200);assert.equal(joueur.carriere,null);
 assert.equal((await appel(a2)).profil,joueur.profil);assert.notEqual((await appel(b)).profil,joueur.profil);
 const c=C.init();c.fer=600;c.scores.fill(80,0,4);assert.ok(C.fabriquer(c,'regie',1));
 assert.ok(C.fabriquer(c,'platine',1));assert.ok(C.fabriquer(c,'mixeur',1));
 C.fabriquer(c,'top',1);C.fabriquer(c,'lum',2);C.fabriquer(c,'groupe',1);
 c.branche=true;assert.ok(C.depart(c,0));C.route(c,2);C.avancerEcoute(c,7354);C.repondre(c.actif,true,true,'rythme');
 const q={profil:joueur.profil,mode:'carriere',base:0,partie:c};
 assert.equal((await appel('',q)).status,401);
 assert.equal((await appel(b,q)).status,409);
 for(const h of [{'Sec-Fetch-Site':'cross-site'},{Origin:'https://example.invalid'},{'X-Onde-Libre':''}]){
   assert.equal((await appel(a,q,h)).status,403)
 }
 assert.equal((await appel(a,q,{'Content-Type':'text/plain'})).status,415);
 assert.equal((await appel(a,{...q,mode:'autre'})).status,422);
 assert.equal((await appel(a,{...q,partie:{...c,audio:'prive'}})).status,422);
 assert.equal((await appel(a,{...q,partie:{...c,nom:'x'.repeat(17000)}})).status,413);
 for(const patch of [{allumes:[3]},{nombre:3},{top:2},{groupes:[0,1,1]},{regie:3},{regies:[0,1,1]},{regies:null},{platines:[]},{mixeur:3},{mixeurs:[0,1,1]},{platine:null}]){
   assert.equal((await appel(a,{...q,partie:{...c,parc:{...c.parc,...patch}}})).status,422)
 }
 assert.equal((await appel(a,q)).revision,1);
 const ancien=JSON.parse(JSON.stringify(c));delete ancien.parc;delete ancien.actif.attrait;
 assert.equal((await appel(a,{...q,partie:ancien,base:1})).status,409);
 assert.deepEqual(C.restaurer((await appel(a2)).carriere.partie),c);
 assert.equal((await appel(b)).carriere,null);
 const v20=structuredClone(c);
 for(const k of ['platine','platines','mixeur','mixeurs'])delete v20.parc[k];
 assert.equal((await appel(a,{...q,partie:v20,base:1})).status,409);
 const v18=structuredClone(v20);delete v18.parc.regie;delete v18.parc.regies;
 assert.equal((await appel(a,{...q,partie:v18,base:1})).status,409);
 const concurrent=await Promise.all([a,a2].map((x,i)=>appel(x,{...q,base:1,partie:{...c,xp:5+i}})));
 assert.deepEqual(concurrent.map(x=>x.status).sort(),[200,409]);
 assert.equal(concurrent.find(x=>x.status===409).courante.revision,2);
 const rapide={...J.init(),xp:450,source:'studio-0'};
 assert.equal((await appel(a2,{...q,mode:'rapide',partie:rapide})).revision,1);
 const relu=await appel(a);assert.deepEqual(relu.rapide.partie,rapide);assert.equal(relu.carriere.revision,2);
 assert.equal(relu.precedente,undefined);assert.equal((await appel(b)).rapide,null);
 assert.equal(fs.readdirSync(path.join(prive,'onde-libre-beta')).filter(f=>f.endsWith('.json')).length,2);
 for(const mode of ['defi','essai']){
   const p=C.init();C.depart(p,238,mode,4294967295,'2026-12-19');
   q.base=(await appel(a)).carriere.revision;
   assert.equal((await appel(a,{...q,partie:p})).status,200)
 }
});
