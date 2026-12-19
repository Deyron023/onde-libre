// Ce serveur de recette ne quitte jamais la boucle locale. Il n'utilise aucun compte réel.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.join(__dirname,'..');
const types={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
const port=Number(process.env.PORT)||4403;
const base='http://127.0.0.1:'+port+'/';
const fichiers=new Set(["index.html","admin.css","style.css","tournee.css","remix.css","onde.svg",'materiel-exekut-sub.svg','materiel-exekut-top.svg','materiel-mhb46.svg','materiel-mth46.svg','materiel-tms4.svg',"jeu.js","scene.js","son.js","carriere.js","mix.js","tournee.js","sauvegarde.js","profils.js","app.js","remix.js","effets.js","midi.js","salon.js","web.css","coop.js","cloud.js"]);
const fixtures={
  a:[['playlist','Techno des bois','p1'],['playlist','Radio des dunes','p2'],['album','Le premier soir','cd1']],
  b:[['album','Le deuxième soir','cd2']],
  vide:[]
};
// Notes de test synthétisées en mémoire, sans fichier musical ni accès au salon.
function sonTest(piste){
  const rate=16000, taille=rate*10;
  const wav=Buffer.alloc(44+taille*2);
  wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(taille*2,40);
  for(let i=0;i<taille;i++){
    const t=i/rate,k=Math.floor(t*2)%4;
    const f=[220,294,330][piste]*[1,1.25,1.5,2][k];
    wav.writeInt16LE(Math.round(1800*Math.sin(2*Math.PI*f*t)*Math.exp(-7*(t%.5))),44+2*i)
  }
  return wav
}
const tickets=new Map(),ecoutes=new Map(),parties=new Map();
const server=http.createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'; media-src 'self' blob:; img-src 'self' blob:");
  const url=new URL(req.url,base);
  if(url.pathname==='/'){
    const account=/\bessai=(a|b|vide)\b/.exec(req.headers.cookie||'')?.[1];
    if(url.searchParams.has('fm-social')){
      let body='';
      req.on('data',x=>{if(body.length<4096)body+=x});
      req.on('end',()=>{
        const {op,track,csrf,ticket}=Object.fromEntries(new URLSearchParams(body));
        const repondre=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
        if(!account||req.method!=='POST'||csrf!=='test-local'||!/^test-[012]$/.test(track))return repondre(403,{});
        if(op==='listen_start'){
          const cle=require('node:crypto').randomUUID();
          tickets.set(cle,{account,track,t:Date.now()});return repondre(200,{ticket:cle})
        }
        const demande=tickets.get(ticket);
        if(op!=='listen_end'||!demande||demande.track!==track||demande.account!==account)return repondre(422,{});
        if(Date.now()-demande.t<20000)return repondre(425,{retry:true});
        tickets.delete(ticket);
        const plays=(ecoutes.get(track)||0)+1;ecoutes.set(track,plays);
        console.log('Écoute locale validée',track,plays);repondre(200,{plays})
      });return
    }
    const choix=url.searchParams.get('essai');
    if(['a','b','vide','aucun'].includes(choix)){
      res.writeHead(303,{'set-cookie':'essai='+choix+'; PATH=/; HttpOnly; SameSite=Lax',Location:'/'});res.end();return
    }
    res.setHeader('Content-Type','text/html; charset=utf-8');
    const controls='<nav><a href="/?essai=a">Compte A</a> · <a href="/?essai=b">Compte B</a> · <a href="/?essai=vide">Compte vide</a> · <a href="/?essai=aucun">Déconnexion</a></nav>';
    const selection=fixtures[account]?.find(([kind,titre,id])=>url.searchParams.get(kind)===id);
    if(url.searchParams.has('piste')){
      const i=Number(url.searchParams.get('piste'));
      if(!selection||![0,1,2].includes(i)){res.writeHead(403);res.end();return}
      const wav=sonTest(i);
      res.writeHead(200,{'Content-Type':'audio/wav','Content-Length':wav.length});res.end(wav);return
    }
    const tracks=selection?['Lueur','Horizon','Reflets'].map((titre,i)=>
      '<article><button class="track" data-fm-track="test-'+i+'" data-title="'+titre+'" data-audio="?'+selection[0]+'='+selection[2]+'&amp;piste='+i+'">Écouter</button></article>'
    ).join(''):'';
    const html=account?'<audio data-fm-social="test-local" data-fm-seconds="20"></audio>'+tracks+fixtures[account].map(([kind,titre,id])=>'<p><a href="?'+kind+'='+id+'">'+titre+'</a></p>').join('')+
      '<a href="./?playlist=cachee" hidden>Invisible</a><a href="https://example.org/?album=x">Site externe</a>':
      '<section id="connexion">Session fermée</section><section id="inscription"></section>';
    res.end('<!doctype html><html lang="fr"><title>Salon de test local</title><h1>Salon de test local</h1>'+controls+
      '<main id="fm-page" data-fm-session="'+(account?'exemple':'')+'">'+html+'</main><p><a href="/onde-libre-beta/">Retour au jeu</a></p><p>Écoutes locales validées · '+[...ecoutes.values()].reduce((a,b)=>a+b,0)+'</p></html>');return
  }
  let file=url.pathname.replace(/^\/onde-libre-beta\//,'')||'index.html';
  if(file==='progression.php'){
    res.setHeader('Content-Type','application/json');
    const id=/\bessai=(a|b)\b/.exec(req.headers.cookie||'')?.[1];
    if(!id){res.end(JSON.stringify({profil:null}));return}
    const profil=id.repeat(32);
    if(!parties.has(profil))parties.set(profil,{profil,carriere:null,rapide:null});
    const p=parties.get(profil);
    if(req.method!=='POST'){res.end(JSON.stringify(p));return}
    let body='';
    req.on('data',x=>{if(body.length<65536)body+=x});
    req.on('end',()=>{
      try{
        const q=JSON.parse(body);
        if(q.profil!==profil||!['carriere','rapide'].includes(q.mode))throw Error();
        if((p[q.mode]?.revision||0)!==q.base){
          res.writeHead(409);res.end(JSON.stringify({courante:p[q.mode]}));return
        }
        p[q.mode]={revision:q.base+1,date:Date.now(),partie:q.partie};
        res.end(JSON.stringify(p[q.mode]))
      }catch{res.writeHead(400);res.end('{}')}
    });
    return
  }
  if(file==='acces.php'){
    const ok=/\bessai=a\b/.test(req.headers.cookie||'');
    if(url.searchParams.get('module')==='1'){
      if(!ok){res.writeHead(403);res.end();return}
      res.setHeader('Content-Type','text/javascript');
      res.end(fs.readFileSync(path.join(root,'acces.php'),'utf8').split('?>')[1]);return
    }
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify({autorise:ok}));return
  }
  if(!fichiers.has(file)){res.writeHead(404);res.end();return}
  let source=fs.readFileSync(path.join(root,file),'utf8');
  if(file==='cloud.js')source=source.replace('https://sound.fmtribe.fr/',base);
  res.setHeader('Content-Type',types[file.split('.').at(-1)]+'; charset=utf-8');res.end(source)
});
server.listen(port,'127.0.0.1',()=>console.log(base+'onde-libre-beta/'));
setTimeout(()=>server.close(),15*60*1000).unref();
