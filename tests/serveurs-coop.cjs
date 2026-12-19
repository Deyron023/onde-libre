'use strict';
// Quatre serveurs PHP distincts traitent les requêtes des joueurs en parallèle.
// Un dossier éphémère ne contient que le contrôleur étudié et les salons fictifs.
const {before,after}=require('node:test');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),net=require('node:net');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {setTimeout:pause}=require('node:timers/promises');
const racine=path.resolve(__dirname,'..');
const binaire=path.join(racine,'build','php-recette','php.exe');
const php=process.env.PHP||(fs.existsSync(binaire)?binaire:'php');
const serveurs=[],urls=[];
let temp,site,stock,appels=0;
async function demarrer(){
  const prise=net.createServer();
  prise.listen(0,'127.0.0.1');await once(prise,'listening');
  const port=prise.address().port;
  await new Promise(resolve=>prise.close(resolve));
  const local='127.0.0.1:'+port;
  const enfant=spawn(php,['-n','-d','sys_temp_dir='+stock,'-S',local,'-t',site],{windowsHide:true,stdio:'ignore'});
  serveurs.push(enfant);
  let echec;enfant.on('error',e=>echec=e);
  const url='http://'+local+'/collectif.php';
  for(let n=0;n<100;n++){
    if(echec)throw echec;
    if(enfant.exitCode!==null)break;
    try{
      const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(600)});
      if(r.status===405&&(await r.json()).erreur==='POST requis.'){urls.push(url);return}
    }catch{}
    await pause(40)
  }
  throw Error('PHP 8.1+ indisponible sur la boucle locale')
}
before(async()=>{
  temp=fs.mkdtempSync(path.join(os.tmpdir(),'onde-coop-'));
  site=path.join(temp,'site');stock=path.join(temp,'sessions');
  fs.mkdirSync(site);fs.mkdirSync(stock);
  fs.copyFileSync(path.join(racine,'collectif.php'),path.join(site,'collectif.php'));
  for(let n=0;n<4;n++)await demarrer()
});
function fichiers(){
  return fs.readdirSync(stock,{withFileTypes:true}).filter(d=>d.isDirectory()&&/^onde-libre-[0-9a-f]{16}$/.test(d.name))
    .flatMap(d=>fs.readdirSync(path.join(stock,d.name)).filter(x=>/^[0-9a-f]{64}\.room$/.test(x)).map(x=>path.join(stock,d.name,x)))
}
after(async()=>{
  await Promise.all(serveurs.map(async p=>{
    if(!p.pid||p.exitCode!==null||p.signalCode!==null)return;
    const fin=once(p,'close');p.kill();await fin
  }));
  if(!temp||!stock||!fs.existsSync(stock))return;
  for(const f of fichiers())fs.unlinkSync(f);
  for(const d of fs.readdirSync(stock))if(/^onde-libre-[0-9a-f]{16}$/.test(d))fs.rmdirSync(path.join(stock,d));
  fs.rmdirSync(stock);fs.unlinkSync(path.join(site,'collectif.php'));fs.rmdirSync(site);fs.rmdirSync(temp);
  console.log(appels+' requêtes sur 127.0.0.1 · quatre processus PHP fermés')
});
async function local(index,init){
  appels++;
  return fetch(urls[index%4],{...init,redirect:'error',signal:AbortSignal.timeout(8000)})
}
module.exports={fichiers,racine,local};
