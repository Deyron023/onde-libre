'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const types = {html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'};
const statiques = new Set(['index.html', 'admin.css', 'style.css', 'tournee.css', 'remix.css', 'web.css', 'onde.svg', 'materiel-exekut-sub.svg', 'materiel-exekut-top.svg', 'materiel-mhb46.svg', 'materiel-mth46.svg', 'materiel-tms4.svg', 'jeu.js', 'scene.js', 'son.js', 'carriere.js', 'mix.js', 'sauvegarde.js', 'profils.js', 'tournee.js', 'app.js', 'remix.js', 'effets.js', 'midi.js', 'salon.js', 'coop.js', 'cloud.js', 'explorateur-des-sonos.html']);
function creerServeur(){
  return http.createServer(async (req,res)=>{
    const repondre=(status, mime, body)=>{
      res.writeHead(status,{'Content-Type':mime+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      res.end(req.method==='HEAD'?undefined:body);
    };
    if (!['GET','HEAD'].includes(req.method)) return repondre(405,'application/json','{"erreur":"Version locale"}');
    let url;
    try { url = new URL(req.url,'http://127.0.0.1'); } catch { return repondre(400,'text/plain','Requete incorrecte'); }
    const f=url.pathname==='/'?'index.html':url.pathname.slice(1);
    if(f==='acces.php') return repondre(200,'application/json','{"autorise":false}');
    if(f==='progression.php') return repondre(200,'application/json','{"profil":null}');
    if(!statiques.has(f)) return repondre(404,'text/plain','Introuvable');
    try { repondre(200,types[f.split('.').pop()],await fs.readFile(path.join(__dirname,f))); }
    catch { repondre(404,'text/plain','Introuvable'); }
  });
}
if(require.main===module){
  const port=Number(process.argv[2]||8788);
  const srv=creerServeur();
  srv.on('error',e=>{console.error('Impossible de lancer Onde Libre : '+e.message);process.exitCode=1;});
  srv.listen(port,'127.0.0.1',()=>console.log('Onde Libre est pret : http://127.0.0.1:'+port+'/'));
}
module.exports=creerServeur;
